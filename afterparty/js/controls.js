/* Prototype controls: jump to any screen, flip edge-case switches, reset demo data. Not part of the product. */
(function () {
  const esc = U.esc;
  const SCREENS = [
    ['Start', [['/', 'Splash'], ['/welcome', 'Onboarding cards'], ['/login', 'Phone login + OTP'], ['/home', 'Home · My events'], ['/create', 'Create event wizard']]],
    ['Host · Riya & Kabir\'s Wedding', [['/event/evt_01/overview', 'Overview'], ['/event/evt_01/guests', 'Guests'], ['/event/evt_01/album', 'Album'], ['/event/evt_01/recap', 'Recap'], ['/event/evt_01/schedule', 'Plan · Place, time & schedule'], ['/event/evt_01/menu', 'Plan · Food & drinks'], ['/event/evt_01/games', 'Plan · Games'], ['/event/evt_01/gifts', 'Plan · Gifts'], ['/event/evt_01/decor', 'Plan · Decor'], ['/event/evt_01/prep', 'Plan · To-dos'], ['/event/evt_01/invite/design', 'Invite design (AI / upload)'], ['/event/evt_01/invite', 'Invite & share'], ['/event/evt_01/reel', 'Reel generator']]],
    ['Guest · Diwali Night (live)', [['/join/evt_03', 'Guest join (no RSVP yet)'], ['/event/evt_03/album', 'Album'], ['/event/evt_03/camera', 'Camera'], ['/event/evt_03/uploads', 'Upload progress'], ['/event/evt_03/photo/ph_050', 'Photo viewer'], ['/event/evt_03/photo/ph_068', 'Viewer · broken photo'], ['/event/evt_03/recap', 'Recap']]],
    ['Guest · other links', [['/join/evt_04', 'Join · already RSVPd'], ['/event/evt_04/album', 'Album · reveal locked'], ['/join/evt_02', 'Join · expired link'], ['/join/nope', 'Join · event not found']]],
    ['Past · Aanya turns 25', [['/event/evt_02/recap', 'Recap'], ['/event/evt_02/reel', 'Reel (paid, no watermark)'], ['/event/evt_02/invite', 'Invite · expired (archived)']]],
    ['Planner Pro', [['/planner', 'Planner dashboard'], ['/event/evt_05/decor', 'Decor · no theme yet'], ['/event/evt_05/reel', 'Reel · fewer than 5 photos']]],
    ['Account & global', [['/pricing', 'Pricing & plans'], ['/profile', 'Profile & settings'], ['/profile/delete', 'Delete account'], ['/404', '404 page'], ['/error', 'Error page']]]
  ];
  const SCENARIOS = [
    ['1 · Host: wedding, guests, WhatsApp invite, RSVPs', '/event/evt_01/guests'],
    ['2 · Guest: RSVP, join, upload 12 (1 fails)', '/join/evt_03', { forceFail: true }],
    ['3 · Guest: private, favourite, download', '/event/evt_03/album'],
    ['4 · Guest: original → paywall → Wedding Pass', '/event/evt_03/photo/ph_050'],
    ['5 · Host: reveal + reel + remove watermark', '/event/evt_01/album'],
    ['6 · Planner: client events, menu, games', '/planner'],
    ['7 · Offline guest upload, then reconnect', '/event/evt_03/camera', { offline: true }],
    ['8 · Logged-out guest opens private link', '/join/evt_03', { logout: true }]
  ];

  function segBtns(name, value, opts) {
    return '<div class="seg" role="group" aria-label="' + esc(name) + '">' + opts.map(([v, l]) => '<button data-ctl="' + name + '" data-v="' + v + '" aria-pressed="' + (value === v) + '">' + l + '</button>').join('') + '</div>';
  }
  function sw(name, on, label) {
    return '<div class="ctl"><span>' + label + '</span><label class="switch"><input type="checkbox" role="switch" data-ctl="' + name + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(label) + '"><span></span></label></div>';
  }

  function curEvt() { return Store.event(Store.currentEventId()); }

  function render() {
    const s = Store.state;
    const evt = curEvt();
    const paid = Object.values(s.events).some(e => e.plan !== 'free') && Object.values(s.events).every(e => e.plan !== 'free');
    const revealState = evt ? (Store.revealLocked(evt) ? 'locked' : 'unlocked') : 'unlocked';
    const panel = document.getElementById('proto-panel');
    panel.innerHTML =
      '<div class="row-between"><h2>Prototype controls</h2><button class="icon-btn" data-ctl="close" aria-label="Close controls" style="color:#fbf3ec">' + UI.icon('close') + '</button></div>' +
      '<p class="note">Not part of the app. Use these to jump around and trigger edge cases.</p>' +
      '<h3>Jump to screen</h3><select data-ctl="jump" aria-label="Jump to screen"><option value="">Choose a screen…</option>' +
      SCREENS.map(([g, items]) => '<optgroup label="' + esc(g) + '">' + items.map(([r, l]) => '<option value="' + esc(r) + '">' + esc(l) + '</option>').join('') + '</optgroup>').join('') + '</select>' +
      '<h3>Scenarios</h3><div class="stack" style="--sp:4px">' + SCENARIOS.map((sc, i) => '<button class="pbtn" data-ctl="scenario" data-i="' + i + '">' + esc(sc[0]) + '</button>').join('') + '</div>' +
      '<h3>Network</h3>' + sw('offline', s.proto.offline, 'Offline mode') + sw('forceFail', s.proto.forceFail, 'Force upload / export failure') +
      '<h3>Payments</h3><p class="note mb-2">Next payment will…</p>' + segBtns('pay', s.proto.payOutcome, [['success', 'Succeed'], ['fail', 'Fail'], ['pending', 'Be pending']]) +
      '<h3>Plan</h3>' + segBtns('plan', paid ? 'paid' : 'free', [['free', 'Free'], ['paid', 'Paid (all events)']]) +
      '<h3>Reveal · ' + esc(evt ? evt.name : '—') + '</h3>' + segBtns('reveal', revealState, [['locked', 'Locked 2h'], ['soon', 'Unlock in 20s'], ['unlocked', 'Unlocked']]) +
      '<div class="btn-row mt-2"><button class="pbtn" data-ctl="reveal-move">Host moves reveal +1h</button><button class="pbtn" data-ctl="reveal-off">Reveal off</button></div>' +
      '<h3>Album viewer</h3>' + segBtns('viewAs', s.proto.viewAs, [['me', 'Host (Riya)'], ['guest', 'Guest (Ishita)']]) +
      '<h3>Planner Pro</h3>' + segBtns('planner', s.planner.status, [['trial', 'Trial 3d'], ['active', 'Active'], ['expired', 'Expired'], ['none', 'None']]) +
      '<h3>Session & look</h3>' + sw('loggedIn', s.session.loggedIn, 'Logged in') + segBtns('theme', s.theme, [['dark', '🌙 Dark'], ['light', '☀️ Light']]) +
      '<button class="pbtn mt-2" data-ctl="start-now">Start current event now (closes invites)</button>' +
      '<div class="btn-row mt-2"><button class="pbtn" data-ctl="empty">New user (no events)</button><button class="pbtn" data-ctl="emptyAlbum">Empty album event</button></div>' +
      '<h3>Data</h3>' + sw('persist', s.proto.persist, 'Remember state (localStorage)') +
      '<button class="pbtn mt-2" data-ctl="reset" style="background:#FF6B3D;color:#1A0B05;border:0;font-weight:800">Reset demo data</button>' +
      '<p class="note mt-3">OTP: 123456 works · 000000 = expired · 5 wrong tries locks for 30s.</p>';
  }

  function setOpen(open) {
    const panel = document.getElementById('proto-panel');
    const btn = document.getElementById('proto-toggle');
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', open);
    btn.classList.toggle('docked', open);
    if (open) render();
  }

  function act(name, v, el) {
    const s = Store.state;
    const evt = curEvt();
    switch (name) {
      case 'close': setOpen(false); document.getElementById('proto-toggle').focus(); return;
      case 'jump': if (v) { UI.closeSheet('jump', true); Router.go(v); } return;
      case 'scenario': {
        const sc = SCENARIOS[+el.dataset.i];
        const o = sc[2] || {};
        Store.set(st => {
          if (o.forceFail) st.proto.forceFail = true;
          if (o.offline) st.proto.offline = true;
          if (o.logout) st.session.loggedIn = false;
          if (!o.logout && !st.session.loggedIn) { st.session.loggedIn = true; st.onboarded = true; }
        });
        UI.closeSheet('jump', true);
        Router.go(sc[1]);
        UI.toast('Scenario ' + sc[0].split(' · ')[0] + ' ready', { icon: 'sparkle' });
        break;
      }
      case 'offline': Store.set(st => { st.proto.offline = el.checked; }); break;
      case 'forceFail': Store.set(st => { st.proto.forceFail = el.checked; }); break;
      case 'pay': Store.set(st => { st.proto.payOutcome = v; }); break;
      case 'plan': Store.set(st => { Object.values(st.events).forEach(e => { e.plan = v === 'paid' ? (e.type === 'wedding' ? 'wedding' : 'party') : 'free'; }); }); Router.refresh(); break;
      case 'reveal':
        if (!evt) return;
        Store.set(() => {
          if (v === 'locked') evt.reveal = { enabled: true, at: Date.now() + 2 * 3600e3, changedAt: null };
          if (v === 'soon') evt.reveal = { enabled: true, at: Date.now() + 20e3, changedAt: null };
          if (v === 'unlocked') evt.reveal = { enabled: true, at: Date.now() - 60e3, changedAt: null };
        });
        Router.refresh(); break;
      case 'reveal-move':
        if (!evt || !Store.revealLocked(evt)) { UI.toast('Lock the reveal first'); return; }
        Store.set(() => { evt.reveal.at += 3600e3; evt.reveal.changedAt = Date.now(); });
        UI.toast('Host moved the reveal to ' + U.fmtDateTime(evt.reveal.at)); Router.refresh(); break;
      case 'reveal-off': if (evt) { Store.set(() => { evt.reveal = { enabled: false, at: null, changedAt: Date.now() }; }); Router.refresh(); } break;
      case 'viewAs': Store.set(st => { st.proto.viewAs = v; }); Router.refresh(); break;
      case 'planner': Store.set(st => { st.planner = { status: v, daysLeft: v === 'trial' ? 3 : 30 }; }); Router.refresh(); break;
      case 'loggedIn': Store.set(st => { st.session.loggedIn = el.checked; st.onboarded = true; }); if (!el.checked) Login.reset(); Router.refresh(); break;
      case 'theme': Store.set(st => { st.theme = v; }); Router.refresh(); break;
      case 'empty': Store.set(st => { st.eventOrder = []; st.events = {}; st.photos = {}; st.session.loggedIn = true; st.onboarded = true; }); Router.go('/home'); Router.refresh(); break;
      case 'emptyAlbum': {
        const id = 'evt_new';
        Store.set(st => {
          st.events[id] = { id, type: 'party', name: 'Housewarming 🏡', hostId: 'u_me', date: Date.now() + 2 * 864e5, venue: null, theme: null, cover: { h1: 140, h2: 190, emoji: '🏡' }, plan: 'free', archived: false, guests: [], invite: { template: 'minimal', title: 'Housewarming', message: 'Come see the new place!', sent: 0 }, reveal: { enabled: false, at: null, changedAt: null }, menu: null, timeline: [], checklist: null };
          if (!st.eventOrder.includes(id)) st.eventOrder.unshift(id);
          st.lastEventId = id; st.session.loggedIn = true;
        });
        Router.go('/event/' + id + '/album'); break;
      }
      case 'start-now':
        if (!evt) return;
        Store.set(() => { evt.date = Date.now() - 10 * 60e3; });
        UI.toast(evt.name + ' has started. Invite sharing is closed.'); Router.refresh(); break;
      case 'persist': Store.set(st => { st.proto.persist = el.checked; }); break;
      case 'reset': Store.reset(); UI.toast('Demo data reset', { icon: 'refresh' }); break;
    }
    render();
  }

  const Controls = {
    init() {
      const panel = document.getElementById('proto-panel');
      const btn = document.getElementById('proto-toggle');
      btn.addEventListener('click', () => setOpen(panel.hidden));
      panel.addEventListener('click', e => {
        const el = e.target.closest('button[data-ctl]');
        if (el) act(el.dataset.ctl, el.dataset.v, el);
      });
      panel.addEventListener('change', e => {
        const el = e.target.closest('[data-ctl]');
        if (!el) return;
        if (el.tagName === 'SELECT') { act(el.dataset.ctl, el.value, el); el.value = ''; }
        else act(el.dataset.ctl, null, el);
      });
      panel.addEventListener('keydown', e => { if (e.key === 'Escape' && window.innerWidth < 1100) setOpen(false); });
      Bus.on('change', () => { if (!panel.hidden && !panel.contains(document.activeElement)) render(); });
      Bus.on('proto', () => { if (!panel.hidden) render(); });
      Bus.on('routed', () => { if (!panel.hidden && !panel.contains(document.activeElement)) render(); });
      setOpen(window.innerWidth >= 1100);
    }
  };
  window.Controls = Controls;
})();
