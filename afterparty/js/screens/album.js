/* Shared album grid, photo viewer, privacy, download, report, and the reveal moment. */
(function () {
  const { icon } = UI;
  const esc = U.esc;
  const Tabs = window.Tabs;
  let filter = 'all';

  /* ---------------- Reveal ---------------- */
  const Reveal = {
    play(evtId, done) {
      const fx = document.getElementById('fx-layer');
      const evt = Store.event(evtId);
      fx.innerHTML = '<div class="story-overlay" role="dialog" aria-modal="true" aria-label="Album reveal"><div class="bars" aria-hidden="true"><i></i><i></i><i></i></div>' +
        '<div class="big-ring"><div id="rv-emoji">🔒</div></div><h1 id="rv-title">Unlocking…</h1><p id="rv-sub" style="opacity:.8">' + esc(evt.name) + '</p></div>';
      const ov = fx.firstChild;
      const fast = U.reducedMotion();
      setTimeout(() => {
        ov.classList.add('opened');
        document.getElementById('rv-emoji').textContent = evt.cover.emoji;
        document.getElementById('rv-title').textContent = 'The album is open!';
        document.getElementById('rv-sub').textContent = U.plural(Store.visiblePhotos(evtId).length, 'photo') + ' from ' + new Set(Store.allPhotos(evtId).map(p => p.by)).size + ' guests';
        UI.confetti();
      }, fast ? 200 : 1800);
      setTimeout(() => { fx.innerHTML = ''; done && done(); }, fast ? 1400 : 3400);
    }
  };
  window.Reveal = Reveal;

  function revealBlock(evt, host) {
    const at = evt.reveal.at;
    const c = U.countdown(at);
    const seen = Store.state.revealSeen[evt.id + ':' + Store.viewerId()];
    const moved = !host && seen && seen !== at;
    return '<div class="reveal-lock">' +
      '<div class="lock-ring"><div>' + icon('lock') + '</div></div>' +
      '<h2>The album unlocks soon</h2><p class="muted small">Everyone sees every photo at the same moment. Keep posting until then.</p>' +
      (moved ? '<div class="banner warn" role="status" style="width:100%">' + icon('clock') + '<span class="grow">Heads up: the host moved the reveal to <b>' + U.fmtDateTime(at) + '</b>.</span></div>' : '') +
      '<div class="card stack"><div class="countdown" id="rv-count" role="timer" aria-label="Time until reveal">' +
      [['d', 'days'], ['h', 'hrs'], ['m', 'min'], ['s', 'sec']].map(([k, l]) => '<div><b data-k="' + k + '">' + U.pad(c[k]) + '</b><span>' + l + '</span></div>').join('') + '</div>' +
      '<p class="small muted">Reveal: ' + U.fmtDateTime(at) + '</p>' +
      (host ? '<div class="row"><button class="btn grow" data-action="rv-now" data-id="' + evt.id + '">' + icon('unlock') + 'Reveal now</button><button class="btn secondary" data-action="rv-set" data-id="' + evt.id + '">Change</button></div>'
        : '<a class="btn block" href="#/event/' + evt.id + '/camera">' + icon('camera') + 'Keep posting</a>') +
      '</div></div>';
  }

  function setRevealSheet(evt) {
    const r = evt.reveal;
    const opts = [['30s', 'In 30 seconds', 'Quick demo of the unlock'], ['1h', 'In 1 hour', ''], ['end', 'When the party ends', U.fmtDateTime(evt.date + 4 * 3600e3)], ['tomorrow', 'Tomorrow, 10 AM', 'Give everyone time to post']];
    return '<div class="sheet-head"><h2>' + (r.enabled ? 'Change reveal time' : 'Set up a reveal') + '</h2><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div>' +
      '<p class="muted mb-3">Photos stay blurred for guests until the reveal, then everyone sees them together.</p>' +
      '<div class="action-list">' + opts.map(([k, l, sub]) => '<button data-action="rv-pick" data-id="' + evt.id + '" data-v="' + k + '">' + icon('clock') + '<span>' + l + (sub ? '<small>' + sub + '</small>' : '') + '</span></button>').join('') + '</div>' +
      '<div class="field mt-3"><label for="rv-custom">Or pick a time</label><div class="row"><input id="rv-custom" class="input grow" type="datetime-local" value="' + U.toLocalInput(Date.now() + 2 * 3600e3) + '"><button class="btn sm" data-action="rv-pick" data-id="' + evt.id + '" data-v="custom">Set</button></div></div>' +
      (r.enabled ? '<button class="btn ghost block mt-3" data-action="rv-off" data-id="' + evt.id + '">Turn off reveal</button>' : '');
  }
  Actions['rv-set'] = el => UI.sheet(setRevealSheet(Store.event(el.dataset.id)), { label: 'Reveal time' });
  Actions['rv-pick'] = async el => {
    const evt = Store.event(el.dataset.id);
    const v = el.dataset.v;
    const now = Date.now();
    let at = { '30s': now + 30e3, '1h': now + 3600e3, end: evt.date + 4 * 3600e3, tomorrow: new Date(now + 864e5).setHours(10, 0, 0, 0) }[v];
    if (v === 'custom') at = new Date(document.getElementById('rv-custom').value).getTime();
    if (!at || at <= now) { UI.toast('Pick a time in the future', { type: 'error' }); return; }
    if (Store.revealLocked(evt)) {
      const ok = await UI.confirm({ title: 'Move the reveal?', text: 'Guests have already seen a countdown to ' + U.fmtDateTime(evt.reveal.at) + '. We\'ll show them a heads-up with the new time.', ok: 'Move it' });
      if (!ok) return;
    }
    UI.closeSheet();
    Store.set(() => { evt.reveal = { enabled: true, at, changedAt: Date.now() }; });
    UI.toast('Reveal set for ' + U.fmtDateTime(at), { type: 'success', icon: 'lock' });
    Router.refresh();
  };
  Actions['rv-off'] = el => {
    const evt = Store.event(el.dataset.id);
    UI.closeSheet();
    Store.set(() => { evt.reveal = { enabled: false, at: null, changedAt: Date.now() }; });
    UI.toast('Reveal is off. Photos show as soon as they\'re posted.');
    Router.refresh();
  };
  Actions['rv-now'] = async el => {
    const evt = Store.event(el.dataset.id);
    const ok = await UI.confirm({ emoji: '🔓', title: 'Reveal the album now?', text: 'Every guest sees all the photos straight away. This can\'t be undone.', ok: 'Reveal now' });
    if (!ok) return;
    Store.set(() => { evt.reveal.at = Date.now() - 1000; });
    Reveal.play(evt.id, () => Router.refresh());
  };

  /* ---------------- Album tab ---------------- */
  function tile(p, evtId) {
    const v = Store.viewerId();
    return '<button class="tile" data-action="open-photo" data-ev="' + evtId + '" data-id="' + p.id + '" aria-label="' + (p.kind === 'video' ? 'Video' : 'Photo') + ' by ' + esc(Store.person(p.by).name) + (p.private ? ', only you can see this' : '') + (p.favBy.includes(v) ? ', favourite' : '') + '">' +
      UI.photo(p) +
      '<span class="badges"><span>' + (p.private ? '<span class="badge" title="Only me">' + icon('lock') + '</span>' : '') + '</span><span>' + (p.favBy.includes(v) ? '<span class="badge fav">' + icon('heartFill') + '</span>' : '') + '</span></span>' +
      (p.kind === 'video' ? '<span class="dur">' + icon('play') + U.dur(p.duration) + '</span>' : '') + '</button>';
  }

  Tabs.album = {
    render(evt, q) {
      const host = Store.isHost(evt);
      const v = Store.viewerId();
      const all = Store.visiblePhotos(evt.id, 'all');
      const counts = { all: all.length, mine: Store.visiblePhotos(evt.id, 'mine').length, favs: Store.visiblePhotos(evt.id, 'favs').length };
      const list = Store.visiblePhotos(evt.id, filter);
      const locked = Store.revealLocked(evt);
      const myPrivate = all.filter(p => p.private && p.by === v).length;
      const asGuest = Store.state.proto.viewAs === 'guest';
      const ownerIsMe = evt.hostId === 'u_me';

      let head = '<div class="pad stack" style="padding-bottom:8px">';
      if (asGuest) head += '<div class="banner info">' + icon('eye') + '<span class="grow">Viewing as <b>Ishita (guest)</b>. You only see shared photos and Ishita\'s own private ones.</span><button class="btn sm secondary" data-action="al-viewas" data-v="me">Exit</button></div>';
      else if (ownerIsMe) head += '<div class="row-between"><span class="small muted">' + (evt.reveal.enabled && !locked ? 'Revealed ' + U.relDays(evt.reveal.at).toLowerCase() : 'Shared with all guests') + '</span><div class="row" style="gap:4px"><button class="btn sm ghost" data-action="al-viewas" data-v="guest">' + icon('eye') + 'View as guest</button>' + (!locked ? '<button class="btn sm ghost" data-action="rv-set" data-id="' + evt.id + '">' + icon('lock') + (evt.reveal.enabled ? 'Reveal' : 'Set reveal') + '</button>' : '') + '</div></div>';
      head += '<div class="seg" role="tablist" aria-label="Filter photos">' + [['all', 'All'], ['mine', 'Mine'], ['favs', 'Favourites']].map(([k, l]) => '<button role="tab" data-action="al-filter" data-v="' + k + '" aria-selected="' + (filter === k) + '">' + l + ' ' + (counts[k] ? '<span class="faint">' + counts[k] + '</span>' : '') + '</button>').join('') + '</div>';
      if (myPrivate && !locked) head += '<p class="xs muted row" style="gap:6px">' + icon('lock', 'style="width:14px;height:14px"') + U.plural(myPrivate, 'photo') + ' marked “Only me”. Nobody else can see ' + (myPrivate === 1 ? 'it' : 'them') + '.</p>';
      head += '</div>';

      let body;
      if (locked) {
        const fake = Store.allPhotos(evt.id).slice(0, 15);
        body = '<div class="reveal-wrap" style="min-height:560px">' + revealBlock(evt, host) + '<div class="grid blurred" aria-hidden="true">' + (fake.length ? fake : Array.from({ length: 12 }, (x, i) => ({ h1: i * 30, h2: i * 30 + 50, emoji: '' }))).map(p => '<div class="tile">' + UI.photo(Object.assign({}, p, { broken: false })) + '</div>').join('') + '</div></div>';
      } else if (!list.length) {
        body = filter === 'all' ? UI.empty({ emoji: '📸', title: 'Be the first to post', text: 'Nobody has added photos yet. Start the album!', cta: { label: 'Add photos', href: '#/event/' + evt.id + '/camera', icon: 'camera' } })
          : filter === 'mine' ? UI.empty({ emoji: '🤳', title: 'You haven\'t posted yet', text: 'Your photos will show up here.', cta: { label: 'Add photos', href: '#/event/' + evt.id + '/camera', icon: 'camera' } })
            : UI.empty({ emoji: '💖', title: 'No favourites yet', text: 'Double-tap any photo to save it here.' });
      } else {
        body = '<div class="grid">' + list.map(p => tile(p, evt.id)).join('') + '</div>';
      }
      return head + body + (!locked && list.length ? '<a class="fab" style="bottom:calc(var(--nav-h) + 18px)" href="#/event/' + evt.id + '/camera">' + icon('camera') + 'Add</a>' : '');
    },
    mount(root, evt) {
      const wasLocked = Store.revealLocked(evt);
      if (wasLocked) Store.state.revealSeen[evt.id + ':' + Store.viewerId()] = evt.reveal.at;
      this._off = Bus.on('tick', () => {
        const el = document.getElementById('rv-count');
        if (!el) return;
        if (!Store.revealLocked(evt)) { this._off(); Reveal.play(evt.id, () => Router.refresh()); return; }
        const c = U.countdown(evt.reveal.at);
        el.querySelectorAll('b').forEach(b => { b.textContent = U.pad(c[b.dataset.k]); });
      });
    },
    unmount() { this._off && this._off(); }
  };
  Actions['al-filter'] = el => { filter = el.dataset.v; Router.refresh(); };
  Actions['al-viewas'] = el => { Store.set(s => { s.proto.viewAs = el.dataset.v; }); filter = 'all'; Router.refresh(); Bus.emit('proto'); };
  Actions['open-photo'] = el => Router.go('/event/' + el.dataset.ev + '/photo/' + el.dataset.id + '?f=' + filter);

  /* ---------------- Viewer ---------------- */
  let vctx = null;
  function viewerList(evtId, f) { return Store.visiblePhotos(evtId, f || 'all'); }

  Screens.viewer = {
    title: 'Photo',
    render(p, q) {
      const evt = Store.event(p.id);
      const photo = Store.state.photos[p.pid];
      const v = Store.viewerId();
      if (!evt || !photo || (photo.private && photo.by !== v)) {
        return '<div class="viewer">' + '<div class="v-top"><a class="icon-btn glass" href="#/event/' + p.id + '/album" aria-label="Close">' + icon('close') + '</a></div>' +
          '<div class="stage-ph" style="padding:24px">' + UI.empty({ emoji: '🙈', title: 'This photo isn\'t available', text: 'It may be private or deleted by the person who posted it.', cta: { label: 'Back to album', href: '#/event/' + p.id + '/album' } }) + '</div></div>';
      }
      if (Store.revealLocked(evt)) { setTimeout(() => Router.go('/event/' + evt.id + '/album', true)); return ''; }
      const list = viewerList(evt.id, q.f);
      const idx = list.findIndex(x => x.id === photo.id);
      vctx = { evtId: evt.id, list: list.map(x => x.id), idx, f: q.f || 'all' };
      const by = Store.person(photo.by);
      const mine = photo.by === v;
      const fav = photo.favBy.includes(v);
      return '<div class="viewer" role="region" aria-label="Photo viewer">' +
        '<div class="v-top"><a class="icon-btn glass" href="#/event/' + evt.id + '/album" aria-label="Close viewer">' + icon('close') + '</a>' +
        UI.avatar(by, 34) + '<div class="grow"><b class="small">' + esc(mine ? 'You' : by.name) + '</b><div class="xs" style="opacity:.75">' + U.fmtTime(photo.ts) + ' · ' + (idx + 1) + ' of ' + list.length + '</div></div>' +
        (photo.private ? '<span class="sticker ghost">' + icon('lock', 'style="width:12px;height:12px"') + ' Only me</span>' : '') +
        '<button class="icon-btn glass" data-action="ph-more" aria-label="More actions">' + icon('more') + '</button></div>' +
        '<div class="stage-ph" id="v-stage">' +
        (photo.broken ? '<div class="ph broken" style="width:100%">' + icon('imageOff') + '<span>This photo didn\'t load</span><button class="btn sm secondary mt-3" data-action="ph-retry-load">' + icon('refresh') + 'Try again</button></div>'
          : UI.photo(photo, { size: 110 }).replace('class="ph"', 'class="ph" id="v-photo"') + (photo.kind === 'video' ? '<span class="icon-btn glass" style="position:absolute;width:72px;height:72px" aria-hidden="true">' + icon('play') + '</span><span class="sticker ghost" style="position:absolute;bottom:14px;right:14px">' + U.dur(photo.duration) + '</span>' : '')) +
        (idx > 0 ? '<button class="icon-btn glass nav-arrow prev" data-action="ph-nav" data-d="-1" aria-label="Previous photo">' + icon('back') + '</button>' : '') +
        (idx < list.length - 1 ? '<button class="icon-btn glass nav-arrow next" data-action="ph-nav" data-d="1" aria-label="Next photo">' + icon('chev') + '</button>' : '') +
        '</div>' +
        '<div class="v-bottom"><div class="react-bar grow">' +
        '<button data-action="ph-fav" aria-pressed="' + fav + '" aria-label="' + (fav ? 'Remove from favourites' : 'Favourite') + '">' + (fav ? '❤️' : '🤍') + '<span>' + (photo.likes + (fav ? 1 : 0)) + '</span></button>' +
        Object.keys(photo.reactions).map(e => '<button data-action="ph-react" data-e="' + e + '" aria-label="React ' + e + '">' + e + '<span>' + photo.reactions[e] + '</span></button>').join('') + '</div>' +
        (mine ? '<button class="icon-btn glass" data-action="ph-privacy" aria-label="' + (photo.private ? 'Make shared with guests' : 'Make only visible to me') + '">' + icon(photo.private ? 'lock' : 'users') + '</button>' : '') +
        '<button class="icon-btn glass" data-action="ph-download" aria-label="Download">' + icon('download') + '</button></div>' +
        '<p class="xs center" style="background:#000;color:#a69484;padding:0 0 12px;margin:0">Double-tap to favourite · hold for options · swipe to browse</p></div>';
    },
    mount(root) {
      const stage = root.querySelector('#v-stage');
      if (!stage || !vctx) return;
      let lastTap = 0, sx = null, sy = 0;
      stage.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
      stage.addEventListener('pointerup', e => {
        if (sx == null) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        sx = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { navPhoto(dx < 0 ? 1 : -1); return; }
        if (e.target.closest('button')) return;
        const now = Date.now();
        if (now - lastTap < 320) {
          const r = stage.getBoundingClientRect();
          const appR = document.querySelector('.app-body').getBoundingClientRect();
          UI.heartBurst(document.querySelector('.app-body'), e.clientX - appR.left, e.clientY - appR.top);
          toggleFav(true);
          lastTap = 0;
        } else lastTap = now;
      });
      UI.longPress(stage, () => Actions['ph-more']());
      this._key = e => {
        if (UI.sheetOpen() || document.getElementById('modal-layer').hidden === false) return;
        if (e.target.matches && e.target.matches('input, textarea, select')) return;
        if (e.key === 'ArrowRight') navPhoto(1);
        if (e.key === 'ArrowLeft') navPhoto(-1);
        if (e.key === 'Escape') Router.go('/event/' + vctx.evtId + '/album');
        if (e.key.toLowerCase() === 'f') toggleFav();
      };
      document.addEventListener('keydown', this._key);
    },
    unmount() { document.removeEventListener('keydown', this._key); }
  };
  Router.add('/event/:id/photo/:pid', Screens.viewer);

  function cur() { return Store.state.photos[vctx.list[vctx.idx]]; }
  function navPhoto(d) {
    const i = vctx.idx + d;
    if (i < 0 || i >= vctx.list.length) { UI.toast(d > 0 ? 'That\'s the last one' : 'That\'s the first one', { ms: 1200 }); return; }
    Router.go('/event/' + vctx.evtId + '/photo/' + vctx.list[i] + '?f=' + vctx.f, true);
  }
  Actions['ph-nav'] = el => navPhoto(+el.dataset.d);

  function toggleFav(forceOn) {
    const p = cur(); const v = Store.viewerId();
    const has = p.favBy.includes(v);
    if (forceOn && has) return;
    Store.set(() => { if (has) p.favBy = p.favBy.filter(x => x !== v); else p.favBy.push(v); });
    Router.refresh();
    if (!has) UI.toast('Added to favourites', { icon: 'heart', ms: 1400 });
  }
  Actions['ph-fav'] = el => {
    const r = el.getBoundingClientRect(), a = document.querySelector('.app-body').getBoundingClientRect();
    if (!cur().favBy.includes(Store.viewerId())) UI.heartBurst(document.querySelector('.app-body'), r.left - a.left + 20, r.top - a.top - 30);
    toggleFav();
  };
  Actions['ph-react'] = el => {
    const p = cur(); const e = el.dataset.e;
    Store.set(() => { p.reactions[e]++; });
    const r = el.getBoundingClientRect(), a = document.querySelector('.app-body').getBoundingClientRect();
    UI.emojiFly(document.querySelector('.app-body'), r.left - a.left + 6, r.top - a.top - 20, e);
    el.querySelector('span').textContent = p.reactions[e];
  };
  Actions['ph-retry-load'] = async el => {
    UI.setLoading(el, true);
    await U.latency();
    if (Store.state.proto.offline) { UI.setLoading(el, false); UI.toast('Still offline. Try again when you\'re connected.', { type: 'offline' }); return; }
    Store.set(() => { cur().broken = false; });
    Router.refresh();
  };

  Actions['ph-more'] = () => {
    const p = cur(); const v = Store.viewerId();
    const mine = p.by === v;
    const fav = p.favBy.includes(v);
    const evt = Store.event(vctx.evtId);
    const host = Store.isHost(evt);
    UI.sheet('<div class="action-list">' +
      '<button data-action="pa-fav">' + icon(fav ? 'heartFill' : 'heart') + '<span>' + (fav ? 'Remove from favourites' : 'Favourite') + '</span></button>' +
      '<button data-action="pa-dl" data-v="compressed">' + icon('download') + '<span>Download<small>' + (Store.isPaid(evt) ? 'Original quality' : 'Compressed (2048 px) on the free plan') + '</small></span></button>' +
      (!Store.isPaid(evt) ? '<button data-action="pa-dl" data-v="original">' + icon('crown') + '<span>Download original<small>Full resolution · paid plans</small></span></button>' : '') +
      (mine ? '<button data-action="pa-privacy">' + icon(p.private ? 'users' : 'lock') + '<span>' + (p.private ? 'Share with guests' : 'Make private (only me)') + '<small>' + (p.private ? 'Everyone at the event will see it' : 'Hidden from everyone else, including the host') + '</small></span></button>' : '') +
      (!mine ? '<button data-action="pa-report">' + icon('flag') + '<span>Report photo</span></button>' : '') +
      (mine || host ? '<button class="danger" data-action="pa-delete">' + icon('trash') + '<span>Delete' + (mine ? '' : ' (host)') + '</span></button>' : '') +
      '</div>', { label: 'Photo options' });
  };
  Actions['pa-fav'] = () => { UI.closeSheet('', true); toggleFav(); };
  Actions['ph-privacy'] = () => togglePrivacy();
  Actions['pa-privacy'] = () => { UI.closeSheet('', true); togglePrivacy(); };
  function togglePrivacy() {
    const p = cur();
    Store.set(() => { p.private = !p.private; });
    Router.refresh();
    UI.toast(p.private ? '🔒 Only you can see this now' : '👀 Shared with guests', { type: 'success' });
  }

  Actions['ph-download'] = () => {
    const evt = Store.event(vctx.evtId);
    if (Store.isPaid(evt)) return download('original');
    UI.sheet('<div class="sheet-head"><h2>Download</h2><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div><div class="action-list">' +
      '<button data-action="pa-dl" data-v="compressed">' + icon('download') + '<span>Compressed copy<small>2048 px · great for sharing · free</small></span></button>' +
      '<button data-action="pa-dl" data-v="original">' + icon('crown') + '<span>Original quality<small>Full resolution · unlock with a pass</small></span></button></div>', { label: 'Download' });
  };
  Actions['pa-dl'] = el => {
    UI.closeSheet('', true);
    const evt = Store.event(vctx.evtId);
    if (el.dataset.v === 'original' && !Store.isPaid(evt)) {
      return Paywall.open({ eventId: evt.id, reason: 'originals', onSuccess: () => download('original') });
    }
    download(Store.isPaid(evt) ? 'original' : 'compressed');
  };
  async function download(kind) {
    if (Store.state.proto.offline) { UI.toast('You\'re offline. Downloads need a connection.', { type: 'offline' }); return; }
    const p = cur();
    UI.toast(kind === 'original' ? 'Saving original (' + p.sizeMb + ' MB)…' : 'Saving compressed copy…', { icon: 'download', ms: 1200 });
    await U.latency(500, 900);
    UI.toast(kind === 'original' ? 'Original saved to your photos ✨' : 'Saved to your photos (compressed). Want full quality? Get a pass.', { type: 'success', ms: 3200 });
  }

  let reportReason = null;
  Actions['pa-report'] = () => {
    reportReason = null;
    UI.updateSheet(reportHtml());
  };
  function reportHtml() {
    const reasons = ['It\'s inappropriate', 'I\'m in it and want it removed', 'Shared without consent', 'Spam or not from this event', 'Something else'];
    return '<div class="sheet-head"><h2>Report photo</h2><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div>' +
      '<p class="muted mb-3">The host reviews reports. The person who posted won\'t see who reported it.</p>' +
      '<div class="stack" role="radiogroup" aria-label="Reason">' + reasons.map(r => '<button class="pay-opt" role="radio" aria-checked="' + (reportReason === r) + '" data-action="rp-pick" data-v="' + esc(r) + '"><span class="radio"></span><span>' + esc(r) + '</span></button>').join('') + '</div>' +
      '<button class="btn danger block mt-4" data-action="rp-send"' + (reportReason ? '' : ' disabled') + '>Send report</button>';
  }
  Actions['rp-pick'] = el => { reportReason = el.dataset.v; UI.updateSheet(reportHtml()); };
  Actions['rp-send'] = async el => {
    UI.setLoading(el, true);
    await U.latency();
    const p = cur();
    Store.set(() => { p.reported = reportReason; });
    UI.updateSheet('<div class="center stack pad"><div style="font-size:48px">🛡️</div><h2>Thanks for telling us</h2><p class="muted">We\'ve sent it to the host. If it breaks our rules, it comes down.</p><button class="btn block" data-action="sheet-close">Done</button></div>');
  };
  Actions['pa-delete'] = async () => {
    UI.closeSheet('', true);
    const ok = await UI.confirm({ title: 'Delete this photo?', text: 'It\'ll be removed from the album for everyone. This can\'t be undone.', ok: 'Delete', danger: true });
    if (!ok) return;
    const p = cur();
    const next = vctx.list[vctx.idx + 1] || vctx.list[vctx.idx - 1];
    Store.set(s => { delete s.photos[p.id]; });
    UI.toast('Photo deleted', { icon: 'trash' });
    Router.go(next ? '/event/' + vctx.evtId + '/photo/' + next + '?f=' + vctx.f : '/event/' + vctx.evtId + '/album', true);
  };
})();
