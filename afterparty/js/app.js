/* App shell: bottom nav, offline banner, theme, global clock tick, boot. */
(function () {
  const App = {
    navKey: null,

    applyTheme() {
      document.documentElement.setAttribute('data-theme', Store.state.theme);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', Store.state.theme === 'dark' ? '#14100D' : '#FFF7F0');
    },

    setNav(key) {
      this.navKey = key;
      const nav = document.getElementById('nav');
      if (!key) { nav.hidden = true; nav.innerHTML = ''; return; }
      nav.hidden = false;
      const ev = Store.currentEventId();
      const items = [
        ['home', '#/home', 'home', 'Home'],
        ['camera', ev ? '#/event/' + ev + '/camera' : '#/home', 'camera', 'Camera'],
        ['album', ev ? '#/event/' + ev + '/album' : '#/home', 'album', 'Album'],
        ['profile', '#/profile', 'user', 'Profile']
      ];
      nav.innerHTML = items.map(([k, href, ic, label]) =>
        '<a href="' + href + '"' + (k === 'camera' ? ' class="cam-tab"' : '') + (k === key ? ' aria-current="page"' : '') + '>' +
        (k === 'camera' ? '<span class="cam">' + UI.icon(ic) + '</span><span class="sr-only">' + label + '</span>' : UI.icon(ic) + '<span>' + label + '</span>') + '</a>').join('');
    },

    renderOffline() {
      const b = document.getElementById('offline-banner');
      if (Store.state.proto.offline) {
        b.hidden = false;
        b.innerHTML = '<div class="banner offline" role="status">' + UI.icon('wifiOff') + '<span class="grow">You\'re offline. We\'ll sync as soon as you\'re back.</span></div>';
      } else { b.hidden = true; b.innerHTML = ''; }
    },

    refresh() { Router.refresh(); },

    boot() {
      Store.init();
      this.applyTheme();
      this.renderOffline();
      document.querySelector('.statusbar .time').textContent = U.fmtTime(Date.now()).replace(/ [AP]M/, '');

      let lastOffline = Store.state.proto.offline;
      Bus.on('change', () => {
        this.applyTheme();
        if (lastOffline !== Store.state.proto.offline) {
          lastOffline = Store.state.proto.offline;
          this.renderOffline();
          Bus.emit('network', !lastOffline);
        }
      });
      Bus.on('reset', () => { UI.closeSheet('reset', true); Router.go('/', true); Router.render(); });

      // One shared 1-second clock for countdowns, resend timers and reveal unlocks
      setInterval(() => Bus.emit('tick', Date.now()), 1000);

      Controls.init();
      Router.start();
    }
  };

  window.App = App;
  document.addEventListener('DOMContentLoaded', () => App.boot());
})();
