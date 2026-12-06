/* Home (My events) and the Create event wizard. */
(function () {
  const { icon } = UI;
  const esc = U.esc;

  const EMPTY_ART = '<svg class="art" viewBox="0 0 160 160" aria-hidden="true">' +
    '<circle cx="80" cy="84" r="62" fill="var(--brand-soft)"/>' +
    '<rect x="38" y="66" width="84" height="58" rx="14" fill="var(--brand)"/>' +
    '<rect x="62" y="56" width="36" height="16" rx="6" fill="var(--brand)"/>' +
    '<circle cx="80" cy="95" r="19" fill="var(--bg)"/><circle cx="80" cy="95" r="11" fill="var(--sun)"/>' +
    '<path d="M64 56 80 18l16 38z" fill="var(--hot)"/><circle cx="80" cy="16" r="6" fill="var(--sun)"/>' +
    '<path d="M70 44h20M73 34h14" stroke="var(--sun)" stroke-width="4" stroke-linecap="round"/>' +
    '<rect x="20" y="40" width="8" height="8" rx="2" fill="var(--sun)" transform="rotate(20 24 44)"/>' +
    '<rect x="132" y="50" width="8" height="8" rx="2" fill="var(--hot)" transform="rotate(-20 136 54)"/>' +
    '<circle cx="128" cy="118" r="5" fill="var(--mint)"/><circle cx="30" cy="112" r="4" fill="var(--sky)"/></svg>';

  function eventCard(evt) {
    const status = Store.status(evt);
    const host = evt.hostId === 'u_me';
    const mine = evt.guests.find(g => g.id === 'u_me');
    const c = Store.rsvpCounts(evt);
    const going = evt.guests.filter(g => g.rsvp === 'going').slice(0, 4).map(g => UI.avatar(Store.person(g.id), 30)).join('');
    const stickers = [];
    if (!host) stickers.push('<span class="sticker tilt">💌 You\'re invited</span>');
    else if (evt.isClient) stickers.push('<span class="sticker tilt line">🗂️ Client: ' + esc(evt.clientName) + '</span>');
    else stickers.push('<span class="sticker line">👑 Hosting</span>');
    if (status === 'live') stickers.push('<span class="sticker hot">● Live</span>');
    if (Store.revealLocked(evt)) stickers.push('<span class="sticker ghost">🔒 Reveal ' + U.relDays(evt.reveal.at).toLowerCase() + '</span>');
    if (evt.archived) stickers.push('<span class="sticker ghost">Archived</span>');
    const href = host ? '#/event/' + evt.id + '/overview' : (mine && mine.rsvp ? '#/event/' + evt.id + '/album' : '#/join/' + evt.id);
    return '<a class="event-card' + (status === 'past' ? ' past' : '') + '" href="' + href + '">' +
      '<div class="cover"><div class="ph" style="position:absolute;inset:0;--emoji:52px;--h1:' + evt.cover.h1 + ';--h2:' + evt.cover.h2 + '"><span class="em">' + evt.cover.emoji + '</span></div>' +
      '<div class="badge-row">' + stickers.join('') + '</div></div>' +
      '<div class="body"><h3>' + esc(evt.name) + '</h3>' +
      '<p class="small muted mt-2">' + U.relDays(evt.date) + ' · ' + U.fmtDateTime(evt.date) + '</p>' +
      '<p class="small muted">' + (evt.venue ? esc(evt.venue.name) + ', ' + esc(evt.venue.area) : 'Venue to be decided') + '</p>' +
      '<div class="row-between mt-3"><div class="avatar-stack">' + going + '</div><span class="small muted">' +
      (host ? c.going + ' going · ' + Store.allPhotos(evt.id).length + ' photos' : (mine && mine.rsvp ? 'You: ' + ({ going: 'Going', maybe: 'Maybe', no: 'Can\'t make it' })[mine.rsvp] : 'Tap to RSVP')) +
      '</span></div></div></a>';
  }
  window.EventCard = eventCard;

  function storyRow(events) {
    const live = events.filter(e => !e.archived && (Store.status(e) === 'live' || Store.revealLocked(e) || Store.allPhotos(e.id).length));
    return '<div class="stories" aria-label="Albums">' +
      '<a class="story" href="#/create"><span class="ring seen"><div style="background:var(--surface-2)">' + icon('plus', 'style="width:26px;height:26px"') + '</div></span><small>New event</small></a>' +
      live.slice(0, 6).map(e => {
        const locked = Store.revealLocked(e);
        const cls = locked ? 'locked' : (Store.status(e) === 'live' ? 'live' : (Store.status(e) === 'past' ? 'seen' : ''));
        return '<a class="story" href="#/event/' + e.id + '/album" aria-label="' + esc(e.name) + (locked ? ', reveal locked' : '') + ' album"><span class="ring ' + cls + '"><div style="background:linear-gradient(160deg,hsl(' + e.cover.h1 + ' 80% 60%),hsl(' + e.cover.h2 + ' 75% 40%))">' + (locked ? '🔒' : e.cover.emoji) + '</div></span><small>' + esc(e.name.split(/['’ ]/)[0]) + '</small></a>';
      }).join('') + '</div>';
  }

  Screens.home = {
    nav: 'home', title: 'Home',
    skeleton() { return UI.topbar({ back: false, title: '<span class="brandmark">after<span>party</span></span>' }) + '<div class="stories">' + '<div class="sk circle" style="width:70px;height:70px;flex:none"></div>'.repeat(4) + '</div>' + UI.skCards(2); },
    render() {
      const events = Store.myEvents();
      const top = UI.topbar({
        back: false, title: '<span class="brandmark">after<span>party</span></span>',
        actions: (Store.state.planner.status !== 'none' ? '<a class="icon-btn" href="#/planner" aria-label="Planner dashboard">' + icon('briefcase') + '</a>' : '') +
          '<a class="icon-btn" href="#/profile" aria-label="Profile">' + UI.avatar(Store.me, 32) + '</a>'
      });
      if (!events.length) {
        return top + UI.empty({
          art: EMPTY_ART, title: 'Your first party starts here',
          text: 'Create an event, invite your people, and every photo lands in one album.',
          cta: { label: 'Create an event', href: '#/create', icon: 'plus' },
          extra: '<button class="btn ghost brand" data-action="home-paste-link">' + icon('link') + 'Got an invite link?</button>'
        });
      }
      const upcoming = events.filter(e => Store.status(e) !== 'past').sort((a, b) => a.date - b.date);
      const past = events.filter(e => Store.status(e) === 'past');
      return top +
        '<div class="px"><h1 style="font-size:26px">Hey ' + esc(U.firstName(Store.me.name)) + ' 👋</h1><p class="muted">' + (upcoming.length ? 'You\'ve got ' + U.plural(upcoming.length, 'party', 'parties') + ' coming up.' : 'Nothing planned yet. Fix that?') + '</p></div>' +
        '<div class="mt-3">' + storyRow(events) + '</div>' +
        (upcoming.length ? '<h2 class="section-title">Coming up <span class="count">' + upcoming.length + '</span></h2><div class="stack px">' + upcoming.map(eventCard).join('') + '</div>' : '') +
        (past.length ? '<h2 class="section-title">Past <span class="count">' + past.length + '</span></h2><div class="stack px">' + past.map(eventCard).join('') + '</div>' : '') +
        '<div style="height:70px"></div>' +
        '<a class="fab" href="#/create">' + icon('plus') + 'Create event</a>';
    }
  };
  Actions['home-paste-link'] = () => {
    UI.sheet('<div class="sheet-head"><h2>Open an invite</h2><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div>' +
      '<p class="muted mb-3">Paste the link your host sent you.</p><div class="field"><label for="paste-in">Invite link</label><input id="paste-in" class="input" value="afterparty.app/i/03" data-enter="home-open-link"></div>' +
      '<button class="btn block mt-4" data-action="home-open-link">Open</button>', { label: 'Open invite link' });
  };
  Actions['home-open-link'] = () => {
    const v = (document.getElementById('paste-in').value || '').trim();
    const m = v.match(/i\/(\d+)/);
    UI.closeSheet();
    Router.go('/join/' + (m ? 'evt_' + m[1].padStart(2, '0').slice(0, 2) : 'unknown'));
  };
  Router.add('/home', Screens.home);

  /* ---------------- Create event wizard ---------------- */
  const STEPS = ['Type', 'Name', 'When', 'Where', 'Vibe'];
  function draft() {
    if (!Store.state.draft) Store.state.draft = { step: 1, type: null, name: '', date: '', time: '19:00', venue: null, venueTbd: false, venueQuery: '', theme: null, cover: 0, coverUploaded: false, errors: {} };
    return Store.state.draft;
  }
  const COVERS = [{ h1: 20, h2: 340, emoji: '🎉' }, { h1: 340, h2: 20, emoji: '💍' }, { h1: 190, h2: 300, emoji: '🎂' }, { h1: 40, h2: 10, emoji: '🪔' }, { h1: 280, h2: 330, emoji: '🪩' }, { h1: 160, h2: 200, emoji: '🌴' }];

  function errorText(msg) { return msg ? '<p class="error-text" role="alert">' + icon('alert') + msg + '</p>' : ''; }

  function stepBody(d) {
    const e = d.errors || {};
    switch (d.step) {
      case 1:
        return '<h1>What are we celebrating?</h1><p class="muted mt-2 mb-4">This sets up your planning tips.</p>' +
          '<div class="opt-grid" role="group" aria-label="Event type">' +
          [['wedding', '💍', 'Wedding'], ['birthday', '🎂', 'Birthday'], ['party', '🪩', 'House party'], ['other', '✨', 'Other']].map(([v, em, l]) =>
            '<button class="opt" data-action="cr-type" data-v="' + v + '" aria-pressed="' + (d.type === v) + '"><span class="e">' + em + '</span><b>' + l + '</b></button>').join('') +
          '</div>' + errorText(e.type);
      case 2: {
        const ph = { wedding: 'Riya & Kabir\'s Wedding', birthday: 'Aanya turns 25', party: 'Diwali at mine', other: 'Farewell for Sam' }[d.type] || 'Name your event';
        return '<h1>Give it a name</h1><p class="muted mt-2 mb-4">Guests see this on the invite.</p>' +
          '<div class="field"><label for="cr-name">Event name</label><input id="cr-name" class="input" maxlength="48" placeholder="' + esc(ph) + '" value="' + esc(d.name) + '" data-input="cr-name" data-enter="cr-next"' + (e.name ? ' aria-invalid="true"' : '') + ' autofocus>' +
          errorText(e.name) + '<p class="hint"><span id="cr-name-count">' + d.name.length + '</span>/48</p></div>';
      }
      case 3: {
        const ts = d.date ? new Date(d.date + 'T' + (d.time || '00:00')).getTime() : null;
        const past = ts && ts < Date.now();
        return '<h1>When is it?</h1><p class="muted mt-2 mb-4">We\'ll count down with your guests.</p>' +
          '<div class="row" style="align-items:flex-start"><div class="field grow"><label for="cr-date">Date</label><input id="cr-date" type="date" class="input" value="' + esc(d.date) + '" data-change="cr-date"' + (e.date ? ' aria-invalid="true"' : '') + '></div>' +
          '<div class="field" style="width:130px"><label for="cr-time">Time</label><input id="cr-time" type="time" class="input" value="' + esc(d.time) + '" data-change="cr-time"></div></div>' +
          errorText(e.date) +
          (past ? '<div class="banner warn mt-3" role="status">' + icon('clock') + '<span class="grow">This date is in the past. That\'s fine if you\'re collecting photos from a party that already happened.</span></div>' : '') +
          '<div class="chips mt-4">' + [['This Saturday', 6], ['Next Friday', 12], ['In a month', 30]].map(([l, n]) => '<button class="chip" data-action="cr-quickdate" data-n="' + n + '">' + l + '</button>').join('') + '</div>';
      }
      case 4: {
        const q = (d.venueQuery || '').toLowerCase();
        const list = MOCK.VENUES.filter(v => !q || (v.name + ' ' + v.area).toLowerCase().includes(q));
        return '<h1>Where\'s the party?</h1><p class="muted mt-2 mb-4">Search, or decide later.</p>' +
          '<div class="input-wrap"><span class="lead">' + icon('search') + '</span><input class="input" id="cr-venue-q" placeholder="Search venues" aria-label="Search venues" value="' + esc(d.venueQuery) + '" data-input="cr-venue-q"' + (d.venueTbd ? ' disabled' : '') + '></div>' +
          '<div class="list mt-3" id="cr-venues" role="listbox" aria-label="Venues">' + venueList(d, list) + '</div>' +
          '<button class="list-item card flat mt-3" style="border-radius:16px" data-action="cr-tbd" aria-pressed="' + d.venueTbd + '"><span class="check">' + icon('check') + '</span><span class="meta"><b>Venue not decided yet</b><span>You can add it later. Invites will say “Venue TBA”.</span></span></button>' +
          errorText(e.venue);
      }
      case 5:
        return '<h1>Pick the vibe</h1><p class="muted mt-2 mb-4">Themes power your decor ideas. Optional.</p>' +
          '<div class="chips" role="group" aria-label="Theme">' + MOCK.THEMES.map(t => '<button class="chip" data-action="cr-theme" data-v="' + t.id + '" aria-pressed="' + (d.theme === t.id) + '">' + t.emoji + ' ' + t.label + '</button>').join('') + '</div>' +
          '<h3 class="mt-6 mb-3">Cover photo</h3><div class="opt-grid" style="grid-template-columns:repeat(3,1fr)">' +
          COVERS.map((c, i) => '<button class="opt" style="padding:0;overflow:hidden;min-height:88px" data-action="cr-cover" data-i="' + i + '" aria-pressed="' + (!d.coverUploaded && d.cover === i) + '" aria-label="Cover ' + (i + 1) + '"><div class="ph" style="--h1:' + c.h1 + ';--h2:' + c.h2 + ';width:100%;height:88px;font-size:30px">' + c.emoji + '</div></button>').join('') +
          '</div><button class="btn secondary block mt-3" data-action="cr-upload-cover">' + icon('image') + (d.coverUploaded ? 'Cover uploaded ✓ · Change' : 'Upload your own') + '</button>';
    }
    return '';
  }

  function venueList(d, list) {
    if (!list.length) {
      return '<button class="list-item" data-action="cr-venue-custom">' + icon('plus') + '<span class="meta"><b>Use “' + esc(d.venueQuery) + '”</b><span>Not on the list? Add it as typed.</span></span></button>';
    }
    return list.map(v => {
      const sel = d.venue && d.venue.name === v.name;
      return '<button class="list-item" role="option" aria-selected="' + !!sel + '" data-action="cr-venue" data-name="' + esc(v.name) + '" data-area="' + esc(v.area) + '"' + (d.venueTbd ? ' disabled' : '') + '>' + icon('pin') + '<span class="meta"><b>' + esc(v.name) + '</b><span>' + esc(v.area) + '</span></span>' + (sel ? '<span class="text-brand">' + icon('check') + '</span>' : '') + '</button>';
    }).join('');
  }

  Screens.create = {
    title: 'Create event',
    render() {
      const d = draft();
      return UI.topbar({ title: 'New event', sub: 'Step ' + d.step + ' of 5 · ' + STEPS[d.step - 1], actions: '<button class="icon-btn" data-action="cr-cancel" aria-label="Close">' + icon('close') + '</button>' }).replace('data-action="back"', 'data-action="cr-back"') +
        '<div class="steps" aria-hidden="true">' + STEPS.map((s, i) => '<i class="' + (i < d.step ? 'on' : '') + '"></i>').join('') + '</div>' +
        '<div class="pad" style="min-height:calc(100% - 180px)">' + stepBody(d) + '</div>' +
        '<div class="dock">' + (d.step < 5 ? '<button class="btn block" data-action="cr-next">Continue</button>' : '<button class="btn block" data-action="cr-create" id="cr-create">' + icon('sparkle') + 'Create event</button>') + '</div>';
    }
  };
  Router.add('/create', Screens.create);

  function setD(fn, redraw) { fn(draft()); if (redraw !== false) Router.refresh(); }
  Actions['cr-type'] = el => setD(d => { d.type = el.dataset.v; d.errors = {}; if (!d.cover) d.cover = { wedding: 1, birthday: 2, party: 3, other: 0 }[d.type]; });
  Actions['cr-name'] = el => { draft().name = el.value; const c = document.getElementById('cr-name-count'); if (c) c.textContent = el.value.length; };
  Actions['cr-date'] = el => setD(d => { d.date = el.value; d.errors = {}; });
  Actions['cr-time'] = el => setD(d => { d.time = el.value; });
  Actions['cr-quickdate'] = el => setD(d => { const t = new Date(Date.now() + (+el.dataset.n) * 864e5); d.date = U.toLocalInput(t).slice(0, 10); d.errors = {}; });
  Actions['cr-venue-q'] = el => {
    const d = draft(); d.venueQuery = el.value;
    const q = el.value.toLowerCase();
    document.getElementById('cr-venues').innerHTML = venueList(d, MOCK.VENUES.filter(v => !q || (v.name + ' ' + v.area).toLowerCase().includes(q)));
  };
  Actions['cr-venue'] = el => setD(d => { d.venue = { name: el.dataset.name, area: el.dataset.area }; d.errors = {}; });
  Actions['cr-venue-custom'] = () => setD(d => { d.venue = { name: d.venueQuery.trim(), area: 'Added by you' }; d.errors = {}; });
  Actions['cr-tbd'] = () => setD(d => { d.venueTbd = !d.venueTbd; if (d.venueTbd) d.venue = null; d.errors = {}; });
  Actions['cr-theme'] = el => setD(d => { d.theme = d.theme === el.dataset.v ? null : el.dataset.v; });
  Actions['cr-cover'] = el => setD(d => { d.cover = +el.dataset.i; d.coverUploaded = false; });
  Actions['cr-upload-cover'] = async el => {
    UI.setLoading(el, true);
    await U.latency();
    setD(d => { d.coverUploaded = true; });
    UI.toast('Cover added (mock upload)', { type: 'success' });
  };

  function validate(d) {
    const e = {};
    if (d.step === 1 && !d.type) e.type = 'Pick a type to continue.';
    if (d.step === 2) {
      if (!d.name.trim()) e.name = 'Your event needs a name.';
      else if (d.name.trim().length < 3) e.name = 'Make it at least 3 characters.';
    }
    if (d.step === 3 && !d.date) e.date = 'Pick a date. You can change it later.';
    if (d.step === 4 && !d.venue && !d.venueTbd) e.venue = 'Choose a venue, or tick “Venue not decided yet”.';
    return e;
  }
  Actions['cr-next'] = () => {
    const d = draft();
    d.errors = validate(d);
    if (Object.keys(d.errors).length) { Router.refresh(); const er = document.querySelector('[aria-invalid="true"], .opt-grid, #cr-venues'); UI.shake(er); return; }
    d.step++; Router.refresh(); document.getElementById('screen').scrollTop = 0;
  };
  Actions['cr-back'] = () => { const d = draft(); if (d.step > 1) { d.step--; d.errors = {}; Router.refresh(); } else Actions['cr-cancel'](); };
  Actions['cr-cancel'] = async () => {
    const d = draft();
    if (d.type || d.name) {
      const ok = await UI.confirm({ title: 'Discard this event?', text: 'You\'ll lose what you\'ve filled in so far.', ok: 'Discard', cancel: 'Keep editing', danger: true });
      if (!ok) return;
    }
    Store.state.draft = null;
    Router.go('/home');
  };
  Actions['cr-create'] = async el => {
    const d = draft();
    UI.setLoading(el, true);
    await U.latency();
    const id = 'evt_' + Math.random().toString(36).slice(2, 7);
    const date = new Date(d.date + 'T' + (d.time || '19:00')).getTime();
    const cover = d.coverUploaded ? { h1: 25, h2: 300, emoji: '📷' } : COVERS[d.cover || 0];
    Store.set(s => {
      s.events[id] = {
        id, type: d.type, name: d.name.trim(), hostId: 'u_me', date, venue: d.venueTbd ? null : d.venue, theme: d.theme, cover,
        plan: 'free', archived: false, guests: [], invite: { template: 'marigold', title: d.name.trim(), message: 'You\'re invited! Tap the link to RSVP and join the photo album.', sent: 0 },
        reveal: { enabled: false, at: null, changedAt: null }, menu: null, timeline: [], checklist: null
      };
      s.eventOrder.unshift(id);
      s.lastEventId = id;
      s.draft = null;
    });
    UI.confetti();
    UI.toast('Your event is live! Invite people next.', { type: 'success' });
    Router.go('/event/' + id + '/overview', true);
  };
})();
