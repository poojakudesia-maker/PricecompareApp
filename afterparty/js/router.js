/* Hash router. Every screen has its own URL (e.g. #/event/evt_01/album) so the back button works.
   A screen is { render(params, query) -> html, mount?(root, params, query), unmount?(), skeleton?(params) -> html,
                 nav?: 'home'|'camera'|'album'|'profile', public?: true, title?: string } */
(function () {
  const Router = {
    routes: [],
    cur: null,
    _token: 0,

    add(pattern, screen) {
      const keys = [];
      const re = new RegExp('^' + pattern.replace(/\//g, '\\/').replace(/:(\w+)/g, (m, k) => { keys.push(k); return '([^/]+)'; }) + '\\/?$');
      this.routes.push({ pattern, re, keys, screen });
    },

    parse() {
      const raw = (location.hash || '#/').slice(1) || '/';
      const [path, qs] = raw.split('?');
      const query = {};
      (qs || '').split('&').filter(Boolean).forEach(kv => { const [k, v] = kv.split('='); query[decodeURIComponent(k)] = decodeURIComponent(v || ''); });
      return { path: path || '/', query, raw };
    },

    /** Most specific route wins: literal segments beat :params (so /event/:id/camera beats /event/:id/:tab). */
    match(path) {
      let best = null;
      for (const r of this.routes) {
        const m = path.match(r.re);
        if (!m) continue;
        const score = r.pattern.split('/').filter(seg => seg && seg[0] !== ':').length;
        if (!best || score > best.score) {
          const params = {}; r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
          best = { route: r, params, score };
        }
      }
      return best;
    },

    go(path, replace) {
      const h = '#' + path;
      if (replace) location.replace(h); else location.hash = h;
    },

    refresh() { this.render(true); },

    async render(isRefresh) {
      const { path, query, raw } = this.parse();
      const screenEl = document.getElementById('screen');
      let m = this.match(path);
      if (!m) m = this.match('/404');
      const scr = m.route.screen;
      const st = Store.state;

      // Guards: new visitors see onboarding, logged-out users log in and come back
      if (!scr.public && !st.session.loggedIn) {
        Store.set(s => { s.returnTo = raw; });
        return this.go(st.onboarded ? '/login' : '/welcome', true);
      }

      const sameRoute = this.cur && this.cur.raw === raw;
      const refresh = isRefresh || sameRoute;
      if (!refresh && UI.sheetOpen()) UI.closeSheet('route', true);
      if (this.cur && this.cur.screen.unmount && (!refresh || this.cur.screen !== scr)) this.cur.screen.unmount();
      if (refresh && this.cur && this.cur.screen === scr && scr.unmount) scr.unmount();

      const prevPath = this.cur && this.cur.path;
      this.cur = { path, query, raw, params: m.params, screen: scr };
      const token = ++this._token;

      document.title = 'AfterParty · ' + (typeof scr.title === 'function' ? scr.title(m.params) : (scr.title || 'Prototype'));
      App.setNav(scr.nav || null);
      screenEl.classList.toggle('has-nav', !!scr.nav);

      const scrollTop = screenEl.scrollTop;
      // Loading skeletons on first visit to a list screen, using simulated latency
      if (!refresh && scr.skeleton && prevPath !== path) {
        screenEl.innerHTML = scr.skeleton(m.params, query);
        screenEl.scrollTop = 0;
        await U.latency(300, 700);
        if (token !== this._token) return;
      }

      let html;
      try {
        html = scr.render(m.params, query);
      } catch (err) {
        console.warn('[prototype] render failed, showing error page', err);
        html = Screens.error.render({}, {});
      }
      screenEl.innerHTML = html;
      if (!refresh) {
        screenEl.scrollTop = 0;
        screenEl.classList.remove('screen-enter'); void screenEl.offsetWidth; screenEl.classList.add('screen-enter');
        if (document.activeElement && document.activeElement !== document.body && !screenEl.contains(document.activeElement) && !document.querySelector('.proto-panel')?.contains(document.activeElement)) {
          screenEl.focus({ preventScroll: true });
        }
      } else {
        screenEl.scrollTop = scrollTop;
      }
      if (scr.mount) scr.mount(screenEl, m.params, query);
      Bus.emit('routed', this.cur);
    },

    start() {
      window.addEventListener('hashchange', () => this.render(false));
      this.render(false);
    }
  };

  window.Router = Router;
  window.Screens = window.Screens || {};
})();
