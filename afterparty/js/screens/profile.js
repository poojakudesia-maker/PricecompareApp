/* Profile & settings, delete account, and global states (404, generic error). */
(function () {
  const { icon } = UI;
  const esc = U.esc;

  function toggleRow(key, label, sub) {
    const on = Store.me.notif[key];
    return '<div class="list-item"><div class="meta"><b>' + label + '</b><span>' + sub + '</span></div><label class="switch"><input type="checkbox" role="switch" data-change="pf-notif" data-k="' + key + '"' + (on ? ' checked' : '') + ' aria-label="' + label + '"><span></span></label></div>';
  }

  Screens.profile = {
    nav: 'profile', title: 'Profile',
    skeleton() { return UI.skScreen('Profile'); },
    render() {
      const me = Store.me;
      const hosted = Store.hostedEvents().length;
      const myPhotos = Object.values(Store.state.photos).filter(p => p.by === 'u_me').length;
      return UI.topbar({ back: false, title: 'Profile' }) +
        '<div class="pad stack-lg">' +
        '<div class="row"><div style="position:relative">' + UI.avatar(me, 76) + '<button class="icon-btn filled" style="position:absolute;right:-8px;bottom:-8px;width:36px;height:36px" data-action="pf-avatar" aria-label="Change avatar">' + icon('camera', 'style="width:18px;height:18px"') + '</button></div>' +
        '<div class="grow"><h1 style="font-size:24px">' + esc(me.name) + '</h1><p class="muted small">' + fmtPhone(me.phone) + '</p></div><button class="btn sm secondary" data-action="pf-edit">' + icon('edit') + 'Edit</button></div>' +
        '<div class="row" style="gap:8px"><div class="stat"><b>' + hosted + '</b><span>hosted</span></div><div class="stat"><b>' + (Store.myEvents().length - hosted) + '</b><span>invited to</span></div><div class="stat"><b>' + myPhotos + '</b><span>photos posted</span></div></div>' +

        '<section><h3 class="mb-2">New uploads are</h3><div class="seg" role="radiogroup" aria-label="Default privacy for new uploads">' +
        [['shared', '👀 Shared with guests'], ['private', '🔒 Only me']].map(([k, l]) => '<button role="radio" data-action="pf-privacy" data-v="' + k + '" aria-pressed="' + (me.defaultPrivacy === k) + '" aria-checked="' + (me.defaultPrivacy === k) + '">' + l + '</button>').join('') +
        '</div><p class="hint">You can change any single photo later.</p></section>' +

        '<section><h3 class="mb-2">Appearance</h3><div class="seg" role="radiogroup" aria-label="Theme">' +
        [['dark', '🌙 Dark'], ['light', '☀️ Light']].map(([k, l]) => '<button role="radio" data-action="pf-theme" data-v="' + k + '" aria-pressed="' + (Store.state.theme === k) + '" aria-checked="' + (Store.state.theme === k) + '">' + l + '</button>').join('') + '</div></section>' +

        '<section><h3 class="mb-2">Notifications</h3><div class="list">' +
        toggleRow('rsvp', 'RSVPs', 'When guests reply to your invite') + toggleRow('uploads', 'New photos', 'A daily nudge, not one per photo') +
        toggleRow('reveal', 'Reveals', 'When an album you\'re in unlocks') + toggleRow('tips', 'Party tips', 'Occasional ideas for games and decor') + '</div></section>' +

        '<section><h3 class="mb-2">Account</h3><div class="list">' +
        '<a class="list-item" href="#/pricing">' + icon('crown') + '<span class="meta"><b>Plans & pricing</b><span>Party Pass, Wedding Pass, Planner Pro</span></span>' + icon('chev') + '</a>' +
        '<a class="list-item" href="#/planner">' + icon('briefcase') + '<span class="meta"><b>Planner dashboard</b><span>' + ({ trial: 'Trial · ' + Store.state.planner.daysLeft + ' days left', active: 'Active', expired: 'Trial ended', none: 'For event planners' })[Store.state.planner.status] + '</span></span>' + icon('chev') + '</a>' +
        '<button class="list-item" data-action="pf-export">' + icon('download') + '<span class="meta"><b>Export my data</b><span>Your photos and event info as a ZIP</span></span>' + icon('chev') + '</button>' +
        '<button class="list-item" data-action="pf-logout">' + icon('logout') + '<span class="meta"><b>Log out</b></span></button>' +
        '<a class="list-item" href="#/profile/delete" style="color:var(--danger)">' + icon('trash') + '<span class="meta"><b>Delete account</b></span></a>' +
        '</div></section><p class="center xs faint">AfterParty prototype · v0.3</p></div>';
    }
  };
  Router.add('/profile', Screens.profile);

  Actions['pf-notif'] = el => { Store.set(s => { s.me.notif[el.dataset.k] = el.checked; }); UI.toast(el.checked ? 'Turned on' : 'Turned off', { icon: 'bell', ms: 1100 }); };
  Actions['pf-privacy'] = el => {
    Store.set(s => { s.me.defaultPrivacy = el.dataset.v; });
    Router.refresh();
    UI.toast(el.dataset.v === 'private' ? 'New uploads will be private until you share them' : 'New uploads will be shared with guests', { type: 'success' });
  };
  Actions['pf-theme'] = el => { Store.set(s => { s.theme = el.dataset.v; }); Router.refresh(); Bus.emit('proto'); };
  Actions['pf-avatar'] = () => UI.toast('Camera opens here (mock). Avatars use your initials for now.', { icon: 'camera' });
  Actions['pf-edit'] = () => {
    UI.sheet('<div class="sheet-head"><h2>Edit profile</h2><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div>' +
      '<div class="field"><label for="pf-name-in">Your name</label><input id="pf-name-in" class="input" value="' + esc(Store.me.name) + '" data-enter="pf-save-name" autofocus></div><p class="error-text hidden" id="pf-name-err">' + icon('alert') + 'Add your name so guests know who posted.</p>' +
      '<button class="btn block mt-4" data-action="pf-save-name">Save</button>', { label: 'Edit profile' });
  };
  Actions['pf-save-name'] = async el => {
    const v = document.getElementById('pf-name-in').value.trim();
    if (!v) { document.getElementById('pf-name-err').classList.remove('hidden'); UI.shake(document.getElementById('pf-name-in')); return; }
    UI.setLoading(el, true);
    await U.latency();
    Store.set(s => { s.me.name = v; s.people.u_me = s.me; });
    UI.closeSheet();
    Router.refresh();
    UI.toast('Saved', { type: 'success' });
  };
  Actions['pf-export'] = async () => {
    UI.sheet('<div class="center stack pad"><div style="font-size:44px">📦</div><h2>Preparing your export</h2><div class="progress"><i id="exp-bar"></i></div><p class="small muted">Photos, events and RSVPs</p></div>', { label: 'Data export' });
    for (let p = 0; p <= 100; p += 10) { await U.wait(120); const b = document.getElementById('exp-bar'); if (!b) return; b.style.width = p + '%'; }
    const n = Object.values(Store.state.photos).filter(p => p.by === 'u_me').length;
    UI.updateSheet('<div class="center stack pad"><div style="font-size:44px">✅</div><h2>Your export is ready</h2><p class="muted">' + U.plural(n, 'photo') + ', ' + U.plural(Store.myEvents().length, 'event') + '. We also emailed you a link that works for 7 days.</p><button class="btn block" data-action="pf-export-dl">' + icon('download') + 'Download ZIP (mock)</button></div>');
  };
  Actions['pf-export-dl'] = () => { UI.closeSheet(); UI.toast('afterparty-export.zip saved (mock)', { type: 'success' }); };
  Actions['pf-logout'] = async () => {
    const ok = await UI.confirm({ title: 'Log out?', text: 'Your events and photos stay safe. Log back in with your number any time.', ok: 'Log out' });
    if (!ok) return;
    Store.set(s => { s.session.loggedIn = false; s.proto.viewAs = 'me'; });
    Login.reset();
    UI.toast('Logged out. See you soon 👋');
    Router.go('/login', true);
  };

  /* ---------- Delete account ---------- */
  Screens.deleteAccount = {
    title: 'Delete account',
    render() {
      return UI.topbar({ backHref: '#/profile', title: 'Delete account' }) +
        '<div class="pad stack-lg"><div class="card danger stack"><h2>This can\'t be undone</h2><ul class="stack small">' +
        ['Events you host will be archived and their invite links will stop working.', 'Photos you posted will be removed from every album.', 'Any active pass is cancelled without a refund.'].map(t => '<li class="row" style="align-items:flex-start">' + icon('alert', 'style="width:18px;height:18px;flex:none;margin-top:2px;color:var(--danger)"') + t + '</li>').join('') +
        '</ul></div><button class="btn secondary block" data-action="pf-export">' + icon('download') + 'Export my data first</button>' +
        '<div class="field"><label for="del-in">Type <b>DELETE</b> to confirm</label><input id="del-in" class="input" autocomplete="off" autocapitalize="characters" data-input="del-type" placeholder="DELETE"></div></div>' +
        '<div class="dock"><button class="btn danger block" id="del-btn" data-action="del-go" disabled>Delete my account</button></div>';
    }
  };
  Router.add('/profile/delete', Screens.deleteAccount);
  Actions['del-type'] = el => { document.getElementById('del-btn').disabled = el.value.trim() !== 'DELETE'; };
  Actions['del-go'] = async el => {
    UI.setLoading(el, true);
    await U.latency();
    Store.reset();
    Store.set(s => { s.events = {}; s.eventOrder = []; s.photos = {}; s.onboarded = false; s.session.loggedIn = false; });
    Login.reset();
    UI.toast('Your account is deleted. Thanks for partying with us.');
    Router.go('/welcome', true);
  };

  /* ---------- Global states ---------- */
  Screens.notFound = {
    public: true, title: 'Not found',
    render() {
      const home = Store.state.session.loggedIn ? '#/home' : '#/';
      return '<div style="padding-top:60px">' + UI.empty({ emoji: '🛸', title: 'This page left the party', text: 'The link is broken or the page moved. Let\'s get you back.', cta: { label: 'Go home', href: home } }) + '<p class="center xs faint">Error 404</p></div>';
    }
  };
  Router.add('/404', Screens.notFound);

  Screens.error = {
    public: true, title: 'Something went wrong',
    render() {
      return '<div style="padding-top:60px">' + UI.empty({ emoji: '🫠', title: 'Something went wrong', text: 'That\'s on us, not you. Try again, and if it keeps happening, let us know.', cta: { label: 'Try again', action: 'err-retry', icon: 'refresh' }, extra: '<a class="btn ghost" href="#/home">Go home</a>' }) + '<p class="center xs faint">Error 500 · ref AP-7F3K</p></div>';
    }
  };
  Router.add('/error', Screens.error);
  Actions['err-retry'] = async el => {
    UI.setLoading(el, true);
    await U.latency();
    UI.setLoading(el, false);
    if (Store.state.proto.offline) { UI.toast('Still offline. Check your connection.', { type: 'offline' }); return; }
    Router.go('/home');
  };
})();
