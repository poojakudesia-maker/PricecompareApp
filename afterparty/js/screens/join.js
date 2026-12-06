/* Guest join flow: what a guest sees after tapping the invite link. Public route. */
(function () {
  const { icon } = UI;
  const esc = U.esc;
  const LABEL = { going: 'Going', maybe: 'Maybe', no: 'Can\'t make it' };

  Screens.join = {
    public: true,
    title: p => (Store.event(p.id) || { name: 'Invite' }).name,
    skeleton() { return '<div class="sk" style="height:220px;border-radius:0"></div><div class="pad stack"><div class="sk line" style="width:60%;height:26px"></div><div class="sk line" style="width:40%"></div><div class="sk" style="height:120px"></div></div>'; },
    render(p) {
      const evt = Store.event(p.id);
      const loggedIn = Store.state.session.loggedIn;
      if (!evt) {
        return '<div style="padding-top:40px">' + UI.empty({ emoji: '🕵️', title: 'We couldn\'t find this party', text: 'The link might be mistyped, or the host deleted the event. Check the link with whoever sent it.', cta: { label: loggedIn ? 'Go home' : 'Open AfterParty', href: loggedIn ? '#/home' : '#/' } }) + '<p class="center xs faint">Error 404 · invite not found</p></div>';
      }
      if (evt.archived) {
        return '<div style="padding-top:40px">' + UI.empty({ emoji: '⌛', title: 'This invite has expired', text: '<b>' + esc(evt.name) + '</b> was archived by ' + esc(Store.person(evt.hostId).name) + '. Ask them for a fresh link if you still want to see the album.', cta: { label: 'Ask the host', action: 'join-ask' }, extra: '<a class="btn ghost" href="' + (loggedIn ? '#/home' : '#/') + '">Go home</a>' }) + '</div>';
      }
      const host = Store.person(evt.hostId);
      const isHost = evt.hostId === 'u_me' && Store.state.proto.viewAs !== 'guest';
      const me = loggedIn ? evt.guests.find(g => g.id === Store.viewerId()) : null;
      const c = Store.rsvpCounts(evt);
      const going = evt.guests.filter(g => g.rsvp === 'going').slice(0, 5).map(g => UI.avatar(Store.person(g.id), 30)).join('');
      const rsvpBtns = ['going', 'maybe', 'no'].map(k => '<button class="opt" style="min-height:76px;align-items:center;justify-content:center;text-align:center" data-action="join-rsvp" data-id="' + evt.id + '" data-v="' + k + '" aria-pressed="' + (me && me.rsvp === k) + '"' + (isHost ? ' disabled' : '') + '><span class="e" style="font-size:24px">' + ({ going: '🥳', maybe: '🤔', no: '😢' })[k] + '</span><b class="small">' + LABEL[k] + '</b></button>').join('');
      return '<div class="cover-hero" style="height:230px"><div class="ph" style="position:absolute;inset:0;--h1:' + evt.cover.h1 + ';--h2:' + evt.cover.h2 + ';--emoji:84px"><span class="em">' + evt.cover.emoji + '</span></div><div class="ov"></div>' +
        '<div class="top">' + (loggedIn ? '<a class="icon-btn glass" href="#/home" aria-label="Home">' + icon('back') + '</a>' : '<span class="brandmark" style="color:#fff;padding:8px">after<span>party</span></span>') + '</div></div>' +
        '<div class="px stack" style="margin-top:-30px;position:relative">' +
        (isHost ? '<div class="banner info">' + icon('eye') + '<span class="grow">This is what guests see when they open your link.</span></div>' : '') +
        '<div class="row">' + UI.avatar(host, 44) + '<p class="small"><b>' + esc(host.name) + '</b> invited you</p></div>' +
        '<h1 style="font-size:30px">' + esc(evt.name) + '</h1>' +
        '<div class="list">' +
        '<div class="list-item">' + icon('calendar') + '<div class="meta"><b>' + U.fmtDate(evt.date) + ' · ' + U.fmtTime(evt.date) + '</b><span>' + U.relDays(evt.date) + '</span></div></div>' +
        '<div class="list-item">' + icon('pin') + '<div class="meta"><b>' + (evt.venue ? esc(evt.venue.name) : 'Venue TBA') + '</b><span>' + (evt.venue ? esc(evt.venue.area) : '') + '</span></div></div>' +
        '<div class="list-item">' + icon('users') + '<div class="meta"><b>' + c.going + ' going</b><span>' + c.maybe + ' maybe · ' + evt.guests.length + ' invited</span></div><div class="avatar-stack">' + going + '</div></div></div>' +
        '<p class="muted">' + esc(evt.invite.message) + '</p>' +
        '<section><h3 class="mb-3">' + (me && me.rsvp ? 'You said: <span class="text-brand">' + LABEL[me.rsvp] + '</span>' : 'Are you coming?') + '</h3>' +
        '<div class="opt-grid" style="grid-template-columns:repeat(3,1fr)" role="group" aria-label="RSVP">' + rsvpBtns + '</div>' +
        (me && me.rsvp ? '<p class="hint">Plans changed? Tap another option any time.</p>' : '') + '</section>' +
        '<div class="banner info">' + icon('album') + '<span class="grow">Everyone\'s photos go in one shared album. You can keep any of yours private.</span></div>' +
        '</div>' +
        '<div class="dock">' + (isHost ? '<a class="btn block" href="#/event/' + evt.id + '/overview">Back to dashboard</a>' :
          '<button class="btn block" data-action="join-album" data-id="' + evt.id + '">' + icon('camera') + (loggedIn ? 'Join the album' : 'Join the album · log in') + '</button>') + '</div>';
    }
  };
  Router.add('/join/:id', Screens.join);

  function ensureGuest(evt) {
    const vid = Store.viewerId();
    let g = evt.guests.find(x => x.id === vid);
    if (!g) { g = { id: vid, rsvp: null, addedAt: Date.now() }; evt.guests.push(g); }
    return g;
  }

  function needLogin(evt, then) {
    if (Store.state.session.loggedIn) return then();
    Login.openSheet(evt.name, () => { Router.refresh(); then(); });
  }

  Actions['join-rsvp'] = el => {
    const evt = Store.event(el.dataset.id);
    const v = el.dataset.v;
    needLogin(evt, async () => {
      const prev = (evt.guests.find(g => g.id === Store.viewerId()) || {}).rsvp;
      if (prev === v) return;
      UI.setLoading(el, true);
      await U.latency(300, 600);
      Store.set(s => { ensureGuest(evt).rsvp = v; s.lastEventId = evt.id; });
      Router.refresh();
      const msg = { going: 'See you there! 🥳', maybe: 'Got it. We\'ll remind you closer to the day.', no: 'We\'ll miss you. You can still see the album.' }[v];
      UI.toast(prev ? 'RSVP changed to ' + LABEL[v] + '. ' + msg : msg, { type: 'success' });
      if (v === 'going' && !prev) UI.confetti();
    });
  };

  Actions['join-album'] = el => {
    const evt = Store.event(el.dataset.id);
    needLogin(evt, async () => {
      UI.setLoading(el, true);
      await U.latency(300, 600);
      Store.set(s => { ensureGuest(evt); s.lastEventId = evt.id; });
      UI.toast('You\'re in the album 📸', { type: 'success' });
      Router.go('/event/' + evt.id + '/album');
    });
  };

  Actions['join-ask'] = async el => {
    UI.setLoading(el, true);
    await U.latency();
    UI.setLoading(el, false);
    UI.toast('We\'ve asked the host for a new link', { type: 'success' });
  };
})();
