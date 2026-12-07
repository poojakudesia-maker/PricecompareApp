/* Event dashboard shell (tabs) + Overview and Guests tabs. Album/Recap/Plan tabs live in their own files. */
(function () {
  const { icon } = UI;
  const esc = U.esc;
  const Tabs = window.Tabs = window.Tabs || {};
  // Hosts get two separate spaces: planning the event, and the after-party memories (album, recap, reel)
  const PLAN_TABS = [['overview', 'Overview'], ['guests', 'Guests'], ['schedule', 'Schedule'], ['menu', 'Food & drinks'], ['games', 'Games'], ['gifts', 'Gifts'], ['decor', 'Decor'], ['prep', 'To-dos']];
  const AFTER_TABS = [['album', 'Album'], ['recap', 'Recap & reel']];
  const HOST_TABS = PLAN_TABS.concat(AFTER_TABS);
  const GUEST_TABS = [['overview', 'Details'], ['album', 'Album'], ['recap', 'Recap']];

  function fmtPhone(p) { return p ? '+91 ' + p.slice(0, 5) + ' ' + p.slice(5) : ''; }
  window.fmtPhone = fmtPhone;

  /* ---------- RSVP update simulation (after invites go out) ---------- */
  function simulateRsvps(evtId, count) {
    const replies = [['going', 'is going 🎉'], ['going', 'is in! 🥳'], ['maybe', 'said maybe 🤔'], ['no', 'can\'t make it 😢']];
    let n = 0;
    const timer = setInterval(() => {
      const evt = Store.event(evtId);
      const pending = evt ? evt.guests.filter(g => !g.rsvp && g.id !== 'u_me') : [];
      if (!evt || !pending.length || n >= (count || 3)) { clearInterval(timer); return; }
      const g = pending[0];
      const [rsvp, text] = replies[n % replies.length];
      n++;
      Store.set(() => {
        g.rsvp = rsvp;
        evt.activity = evt.activity || [];
        evt.activity.unshift({ who: g.id, text, ts: Date.now() });
      });
      UI.toast('<b>' + esc(U.firstName(Store.person(g.id).name)) + '</b> ' + text, { icon: 'bell' });
      Bus.emit('rsvp-update', evtId);
    }, 2600);
  }
  window.simulateRsvps = simulateRsvps;

  /* ---------- Dashboard shell ---------- */
  let unsub = [];
  Screens.event = {
    nav: 'album',
    title: p => (Store.event(p.id) || { name: 'Event' }).name,
    skeleton(p) { return UI.skScreen((Store.event(p.id) || {}).name); },
    render(p, q) {
      const evt = Store.event(p.id);
      if (!evt) return Screens.notFound.render({}, { what: 'event' });
      const host = Store.isHost(evt);
      if (!host && !Store.myGuest(evt)) { setTimeout(() => Router.go('/join/' + evt.id, true)); return ''; }
      if (p.tab === 'plan') { setTimeout(() => Router.go('/event/' + evt.id + '/' + (q.p === 'prep' ? 'prep' : q.p || 'schedule'), true)); return ''; }
      const all = host ? HOST_TABS : GUEST_TABS;
      const tab = all.find(t => t[0] === p.tab) ? p.tab : 'overview';
      const group = AFTER_TABS.some(t => t[0] === tab) ? 'after' : 'plan';
      const tabs = host ? (group === 'after' ? AFTER_TABS : PLAN_TABS) : GUEST_TABS;
      if (Store.state.lastEventId !== evt.id) Store.state.lastEventId = evt.id;
      const actions = host
        ? '<a class="icon-btn" href="#/event/' + evt.id + '/invite" aria-label="Invite guests">' + icon('share') + '</a>'
        : '<a class="icon-btn" href="#/event/' + evt.id + '/camera" aria-label="Add photos">' + icon('camera') + '</a>';
      return UI.topbar({ backHref: '#/home', title: esc(evt.name), sub: U.fmtDateTime(evt.date) + (Store.state.proto.viewAs === 'guest' ? ' · viewing as guest' : ''), actions }) +
        (host ? '<div class="px" style="padding-bottom:8px"><nav class="seg" aria-label="Event spaces">' +
          '<a class="seg-link" href="#/event/' + evt.id + '/overview"' + (group === 'plan' ? ' aria-current="page"' : '') + '>🗓️ Plan the event</a>' +
          '<a class="seg-link" href="#/event/' + evt.id + '/album"' + (group === 'after' ? ' aria-current="page"' : '') + '>📸 After party</a></nav></div>' : '') +
        '<nav class="tabs" aria-label="' + (host ? (group === 'plan' ? 'Planning sections' : 'After party sections') : 'Event sections') + '">' + tabs.map(([k, l]) => '<a href="#/event/' + evt.id + '/' + k + '"' + (k === tab ? ' aria-current="page"' : '') + '>' + l + '</a>').join('') + '</nav>' +
        '<div id="tab-body">' + Tabs[tab].render(evt, q) + '</div>';
    },
    mount(root, p, q) {
      const evt = Store.event(p.id);
      if (!evt) return;
      const tab = (Store.isHost(evt) ? HOST_TABS : GUEST_TABS).find(t => t[0] === p.tab) ? p.tab : 'overview';
      App.setNav(tab === 'album' ? 'album' : 'home');
      this._tab = Tabs[tab];
      if (this._tab.mount) this._tab.mount(root, evt, q);
      unsub.push(Bus.on('rsvp-update', id => { if (id === evt.id && (tab === 'overview' || tab === 'guests')) Router.refresh(); }));
    },
    unmount() {
      unsub.forEach(f => f()); unsub = [];
      if (this._tab && this._tab.unmount) this._tab.unmount();
      this._tab = null;
    }
  };
  Router.add('/event/:id/:tab', Screens.event);
  Router.add('/event/:id', { render(p) { setTimeout(() => Router.go('/event/' + p.id + '/overview', true)); return ''; } });

  /* ---------- Overview ---------- */
  function countdownBlock(evt) {
    const st = Store.status(evt);
    if (st === 'live') return '<div class="card tint"><h3>It\'s happening! 🎉</h3><p class="muted mt-2">Photos are rolling in. Remind people to post.</p><a class="btn sm mt-3" href="#/event/' + evt.id + '/camera">' + icon('camera') + 'Add photos</a></div>';
    if (st === 'past') return '<div class="card sun"><h3>That was a night 🌙</h3><p class="muted mt-2">Wrapped ' + U.relDays(evt.date).toLowerCase() + '. The recap is ready.</p><a class="btn sm mt-3" href="#/event/' + evt.id + '/recap">See the recap</a></div>';
    const c = U.countdown(evt.date);
    return '<div class="card"><p class="small muted bold mb-3">Party starts in</p><div class="countdown" id="ov-count" role="timer" aria-label="Countdown to the event">' +
      [['d', 'days'], ['h', 'hrs'], ['m', 'min'], ['s', 'sec']].map(([k, l]) => '<div><b data-k="' + k + '">' + U.pad(c[k]) + '</b><span>' + l + '</span></div>').join('') + '</div></div>';
  }

  function rsvpBar(c, total) {
    if (!total) return '';
    const seg = (n, color) => n ? '<i style="flex:' + n + ';background:' + color + '"></i>' : '';
    return '<div style="display:flex;height:10px;border-radius:6px;overflow:hidden;gap:2px" aria-hidden="true">' + seg(c.going, 'var(--mint)') + seg(c.maybe, 'var(--sun)') + seg(c.no, 'var(--danger)') + seg(c.none, 'var(--surface-3)') + '</div>';
  }

  function inviteCard(evt) {
    const d = evt.invite.design;
    const archived = evt.archived;
    const open = inviteSharingOpen(evt);
    const pill = archived ? '<span class="pill no">Expired</span>' : !open ? '<span class="pill none">Closed</span>' : d ? '<span class="pill going">Ready</span>' : '<span class="pill maybe">Needs a design</span>';
    let h = '<div class="card"><div class="row-between"><h3>Invite</h3>' + pill + '</div>';
    if (archived) h += '<div class="banner danger mt-3">' + icon('alert') + '<span class="grow">This link expired when the event was archived. New guests can\'t join.</span></div>';
    if (!d && open) {
      return h + '<p class="small muted mt-2">Choose how your invite looks. You\'ll preview it before anything is shared.</p>' +
        '<div class="opt-grid mt-3"><a class="opt" style="text-decoration:none" href="#/event/' + evt.id + '/invite/design?m=ai"><span class="e">✨</span><b>Design with AI</b><span class="xs muted">4 designs made for this event</span></a>' +
        '<a class="opt" style="text-decoration:none" href="#/event/' + evt.id + '/invite/design?m=upload"><span class="e">🖼️</span><b>Upload my own</b><span class="xs muted">JPG or PNG from your phone</span></a></div></div>';
    }
    if (d) {
      h += '<div class="row mt-3"><div class="tpl" style="width:64px;pointer-events:none;--mh:80px">' + InviteDesign.mini(d) + '</div><div class="grow"><b class="small">' + esc(d.source === 'ai' ? '✨ ' + d.name : 'Your uploaded design') + '</b><p class="xs muted">' + (evt.invite.sent ? 'Sent to ' + U.plural(evt.invite.sent, 'chat') : 'Not sent yet') + '</p>' +
        (open ? '<a class="link-btn" style="padding-left:0" href="#/event/' + evt.id + '/invite/design">Change design</a>' : '') + '</div></div>';
    }
    if (open) {
      h += '<div class="linkbox mt-3"><code>' + U.inviteLink(evt) + '</code><button class="icon-btn" data-action="ov-copy" data-id="' + evt.id + '" aria-label="Copy invite link">' + icon('copy') + '</button></div>' +
        '<p class="xs muted mt-2">' + icon('clock', 'style="width:12px;height:12px;display:inline;vertical-align:-1px"') + ' You can share until the party starts (' + U.fmtDateTime(evt.date) + ').</p>' +
        '<div class="row mt-3"><a class="btn grow" href="#/event/' + evt.id + '/invite">' + icon('whatsapp') + 'Share invite</a><button class="btn secondary" data-action="ov-qr" data-id="' + evt.id + '" aria-label="Show QR code">' + icon('qr') + 'QR</button></div>';
    } else if (!archived) {
      h += '<div class="banner warn mt-3">' + icon('clock') + '<span class="grow">Invites closed when the party started. Guests at the venue can still scan the QR to join the album.</span></div>' +
        '<button class="btn secondary block mt-3" data-action="ov-qr" data-id="' + evt.id + '">' + icon('qr') + 'Show album QR</button>';
    }
    return h + '</div>';
  }

  Tabs.overview = {
    render(evt) {
      const host = Store.isHost(evt);
      const c = Store.rsvpCounts(evt);
      const total = evt.guests.length;
      const hero = '<div class="cover-hero">' + '<div class="ph" style="position:absolute;inset:0;--h1:' + evt.cover.h1 + ';--h2:' + evt.cover.h2 + ';--emoji:72px"><span class="em">' + evt.cover.emoji + '</span></div><div class="ov"></div>' +
        '<div style="position:absolute;left:16px;bottom:12px;display:flex;gap:6px;flex-wrap:wrap"><span class="sticker tilt">' + U.typeEmoji(evt.type) + ' ' + U.typeLabel(evt.type) + '</span>' +
        (evt.theme ? '<span class="sticker line">' + U.themeLabel(evt.theme) + '</span>' : '') + (Store.isPaid(evt) ? '<span class="sticker brand">' + icon('crown', 'style="width:12px;height:12px"') + ' ' + ({ party: 'Party Pass', wedding: 'Wedding Pass', planner: 'Planner Pro' })[evt.plan] + '</span>' : '') + '</div></div>';
      const details = '<div class="list">' +
        '<div class="list-item">' + icon('calendar') + '<div class="meta"><b>' + U.fmtDate(evt.date) + '</b><span>' + U.fmtTime(evt.date) + ' · ' + U.relDays(evt.date) + '</span></div></div>' +
        '<div class="list-item">' + icon('pin') + '<div class="meta"><b>' + (evt.venue ? esc(evt.venue.name) : 'Venue TBA') + '</b><span>' + (evt.venue ? esc(evt.venue.area) : 'The host will share it soon') + '</span></div></div>' +
        (host ? '' : '<div class="list-item">' + UI.avatar(Store.person(evt.hostId), 36) + '<div class="meta"><b>Hosted by ' + esc(Store.person(evt.hostId).name) + '</b><span>' + c.going + ' going · ' + total + ' invited</span></div></div>') +
        '</div>';

      if (!host) {
        const me = Store.myGuest(evt);
        return hero + '<div class="pad stack">' + countdownBlock(evt) + details +
          '<div class="card"><div class="row-between"><div><p class="small muted">Your RSVP</p><p class="bold mt-2">' + UI.pill(me && me.rsvp) + '</p></div><a class="btn secondary sm" href="#/join/' + evt.id + '">Change</a></div></div>' +
          '</div><div class="dock"><a class="btn block" href="#/event/' + evt.id + '/album">' + icon('album') + 'Open the album</a></div>';
      }

      const act = (evt.activity || []).slice(0, 4);
      return hero + '<div class="pad stack">' + countdownBlock(evt) +
        inviteCard(evt) +
        '<div class="card"><div class="row-between mb-3"><h3>Guests</h3><a class="link-btn" href="#/event/' + evt.id + '/guests">Manage</a></div>' +
        (total ? rsvpBar(c, total) + '<div class="row mt-3" style="gap:8px">' +
          [['going', 'Going', c.going], ['maybe', 'Maybe', c.maybe], ['no', 'Not going', c.no], ['none', 'No reply', c.none]].map(([k, l, n]) => '<div class="stat"><b>' + n + '</b><span>' + l + '</span></div>').join('') + '</div>'
          : '<p class="muted">No guests yet. Share the invite or add people manually.</p>') +
        (act.length ? '<div class="mt-4" aria-live="polite"><p class="small bold mb-2">Latest RSVPs</p>' + act.map(a => '<div class="row small" style="padding:4px 0">' + UI.avatar(Store.person(a.who), 26) + '<span class="grow"><b>' + esc(U.firstName(Store.person(a.who).name)) + '</b> ' + a.text + '</span><span class="faint xs">just now</span></div>').join('') + '</div>' : '') +
        '</div>' + details +
        (!Store.isPaid(evt) ? '<div class="card tint"><div class="row-between"><div><b>Free plan</b><p class="small muted">' + total + ' of ' + MOCK.LIMITS.guests + ' guests · compressed downloads · watermark</p></div><button class="btn sm sun" data-action="ov-upgrade" data-id="' + evt.id + '">Upgrade</button></div>' +
          '<div class="progress mt-3" aria-hidden="true"><i style="width:' + Math.min(100, total / MOCK.LIMITS.guests * 100) + '%"></i></div></div>' : '') +
        '<div class="row" style="gap:8px"><a class="card card-link grow center" href="#/event/' + evt.id + '/schedule"><div style="font-size:26px">🗓️</div><b class="small">Schedule</b></a><a class="card card-link grow center" href="#/event/' + evt.id + '/menu"><div style="font-size:26px">🍽️</div><b class="small">Food & drinks</b></a><a class="card card-link grow center" href="#/join/' + evt.id + '"><div style="font-size:26px">👀</div><b class="small">Guest view</b></a></div>' +
        '</div>';
    },
    mount(root, evt) {
      this._off = Bus.on('tick', () => {
        const el = document.getElementById('ov-count');
        if (!el) return;
        const c = U.countdown(evt.date);
        el.querySelectorAll('b').forEach(b => { b.textContent = U.pad(c[b.dataset.k]); });
      });
    },
    unmount() { this._off && this._off(); }
  };
  Actions['ov-copy'] = el => {
    const evt = Store.event(el.dataset.id);
    try { navigator.clipboard && navigator.clipboard.writeText('https://' + U.inviteLink(evt)).catch(() => {}); } catch (e) { /* clipboard is optional */ }
    UI.toast('Link copied. Paste it anywhere.', { type: 'success', icon: 'copy' });
  };
  Actions['ov-qr'] = el => {
    const evt = Store.event(el.dataset.id);
    UI.sheet('<div class="sheet-head"><h2>Scan to join</h2><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div>' +
      '<div class="center stack"><div style="display:grid;place-items:center">' + UI.qr(evt.id).replace('width: 172px', '') + '</div><p class="muted">Print it on table cards or put it on the screen. Guests scan, RSVP and start posting.</p>' +
      (evt.archived ? '<div class="banner danger">' + icon('alert') + '<span>This QR points to an expired link.</span></div>' : '') +
      '<button class="btn block" data-action="ov-qr-save">' + icon('download') + 'Save QR (mock)</button></div>', { label: 'QR code' });
  };
  Actions['ov-qr-save'] = async el => { UI.setLoading(el, true); await U.latency(); UI.closeSheet(); UI.toast('QR saved to your photos', { type: 'success' }); };
  Actions['ov-upgrade'] = el => Paywall.open({ eventId: el.dataset.id, reason: 'general' });

  /* ---------- Guests ---------- */
  let gq = '', gf = 'all';
  const FILTERS = [['all', 'All'], ['going', 'Going'], ['maybe', 'Maybe'], ['no', 'Not going'], ['none', 'No reply']];

  function guestRows(evt) {
    const q = gq.toLowerCase();
    const list = evt.guests.filter(g => {
      const p = Store.person(g.id);
      if (gf !== 'all' && (g.rsvp || 'none') !== gf) return false;
      return !q || (p.name || '').toLowerCase().includes(q) || (p.phone || '').includes(q.replace(/\D/g, '') || '~');
    });
    if (!evt.guests.length) return UI.empty({ emoji: '💌', title: 'No guests yet', text: 'Share your invite on WhatsApp or add people one by one.', cta: { label: 'Share invite', href: '#/event/' + evt.id + '/invite', icon: 'whatsapp' } });
    if (!list.length) return UI.empty({ emoji: '🔎', title: 'No one matches', text: gq ? 'Nobody called “' + esc(gq) + '” here.' : 'No guests in this group yet.' });
    return '<div class="list">' + list.map(g => {
      const p = Store.person(g.id);
      return '<div class="list-item">' + UI.avatar(p.name ? p : null, 40) + '<div class="meta"><b>' + (p.name ? esc(p.name) : '<span class="faint">Unnamed guest</span>') + (g.id === 'u_me' ? ' (you)' : '') + '</b><span>' + fmtPhone(p.phone) + '</span></div>' + UI.pill(g.rsvp) +
        (g.id !== 'u_me' ? '<button class="icon-btn" data-action="g-remove" data-ev="' + evt.id + '" data-id="' + g.id + '" aria-label="Remove ' + esc(p.name || 'guest') + '">' + icon('trash', 'style="width:18px;height:18px"') + '</button>' : '') + '</div>';
    }).join('') + '</div>';
  }

  Tabs.guests = {
    render(evt) {
      const c = Store.rsvpCounts(evt);
      const counts = { all: evt.guests.length, going: c.going, maybe: c.maybe, no: c.no, none: c.none };
      const paid = Store.isPaid(evt);
      return '<div class="pad stack">' +
        '<div class="row"><button class="btn sm grow" data-action="g-add" data-ev="' + evt.id + '">' + icon('plus') + 'Add guest</button><button class="btn secondary sm grow" data-action="g-import" data-ev="' + evt.id + '">' + icon('contacts') + 'From contacts</button></div>' +
        '<div class="input-wrap"><span class="lead">' + icon('search') + '</span><input class="input" type="search" placeholder="Search name or number" aria-label="Search guests" value="' + esc(gq) + '" data-input="g-search" data-ev="' + evt.id + '"></div>' +
        '<div class="chips scroll" role="group" aria-label="Filter by RSVP">' + FILTERS.map(([k, l]) => '<button class="chip" data-action="g-filter" data-v="' + k + '" aria-pressed="' + (gf === k) + '">' + l + ' · ' + counts[k] + '</button>').join('') + '</div>' +
        (!paid ? '<p class="small muted">' + evt.guests.length + ' of ' + MOCK.LIMITS.guests + ' guests on the free plan</p>' : '') +
        '<div id="g-list">' + guestRows(evt) + '</div></div>';
    }
  };
  Actions['g-search'] = el => { gq = el.value; document.getElementById('g-list').innerHTML = guestRows(Store.event(el.dataset.ev)); };
  Actions['g-filter'] = el => { gf = el.dataset.v; Router.refresh(); };
  Actions['g-remove'] = async el => {
    const evt = Store.event(el.dataset.ev);
    const p = Store.person(el.dataset.id);
    const ok = await UI.confirm({ title: 'Remove ' + (p.name ? U.firstName(p.name) : 'this guest') + '?', text: 'They won\'t be able to see the album or post photos. Photos they already posted stay.', ok: 'Remove', danger: true });
    if (!ok) return;
    const idx = evt.guests.findIndex(g => g.id === el.dataset.id);
    const removed = evt.guests[idx];
    Store.set(() => { evt.guests.splice(idx, 1); });
    Router.refresh();
    UI.toast((p.name ? esc(U.firstName(p.name)) : 'Guest') + ' removed', { actionLabel: 'Undo', onAction: () => { Store.set(() => evt.guests.splice(idx, 0, removed)); Router.refresh(); } });
  };

  function atLimit(evt, adding) { return !Store.isPaid(evt) && evt.guests.length + (adding || 1) > MOCK.LIMITS.guests; }
  function limitPaywall(evt, extra) {
    Paywall.open(Object.assign({ eventId: evt.id, reason: 'guests' }, extra || {}));
  }

  /* Add guest manually */
  let addForm = { name: '', phone: '', err: {}, noNameOk: false };
  function addSheet(evtId) {
    const e = addForm.err;
    return '<div class="sheet-head"><h2>Add a guest</h2><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div>' +
      '<div class="stack"><div class="field"><label for="ag-name">Name</label><input id="ag-name" class="input" placeholder="e.g. Ishaan Kapoor" value="' + esc(addForm.name) + '" data-input="ag-name" autofocus></div>' +
      (e.noName ? '<div class="banner warn" role="alert">' + icon('info') + '<span class="grow">No name? We\'ll show their number until they join and add one.</span></div>' : '') +
      '<div class="field"><label for="ag-phone">WhatsApp number</label><div class="phone-input"><select class="select" aria-label="Country code"><option>+91 🇮🇳</option></select>' +
      '<input id="ag-phone" class="input" type="tel" inputmode="numeric" maxlength="10" placeholder="98765 43210" value="' + esc(addForm.phone) + '" data-input="ag-phone" data-enter="ag-save" data-ev="' + evtId + '"' + (e.phone ? ' aria-invalid="true"' : '') + '></div>' +
      (e.phone ? '<p class="error-text" role="alert">' + icon('alert') + e.phone + '</p>' : '<p class="hint">They\'ll get the invite on WhatsApp.</p>') + '</div>' +
      '<button class="btn block" data-action="ag-save" data-ev="' + evtId + '">' + (e.noName ? 'Add without a name' : 'Add guest') + '</button></div>';
  }
  Actions['g-add'] = el => {
    const evt = Store.event(el.dataset.ev);
    if (atLimit(evt)) return limitPaywall(evt);
    addForm = { name: '', phone: '', err: {}, noNameOk: false };
    UI.sheet(addSheet(evt.id), { label: 'Add a guest' });
  };
  Actions['ag-name'] = el => { addForm.name = el.value; };
  Actions['ag-phone'] = el => { addForm.phone = el.value.replace(/\D/g, '').slice(0, 10); el.value = addForm.phone; };
  Actions['ag-save'] = async el => {
    const evt = Store.event(el.dataset.ev);
    const ph = addForm.phone;
    const err = {};
    const dupe = evt.guests.map(g => Store.person(g.id)).find(p => p.phone === ph);
    if (!ph) err.phone = 'Add a number so we can send the invite.';
    else if (!/^[6-9]\d{9}$/.test(ph)) err.phone = 'Indian mobile numbers have 10 digits and start with 6–9.';
    else if (dupe) err.phone = (dupe.name || 'Someone') + ' is already on your list with this number.';
    if (!err.phone && !addForm.name.trim() && !addForm.err.noName) err.noName = true;
    if (err.phone || err.noName) { addForm.err = err; UI.updateSheet(addSheet(evt.id)); if (err.phone) UI.shake(document.getElementById('ag-phone')); return; }
    UI.setLoading(el, true);
    await U.latency();
    const id = U.uid('p');
    Store.set(s => {
      s.people[id] = { id, name: addForm.name.trim(), phone: ph, hue: Math.floor(Math.random() * 360) };
      evt.guests.unshift({ id, rsvp: null, addedAt: Date.now() });
    });
    UI.closeSheet();
    UI.toast((addForm.name.trim() ? esc(addForm.name.trim()) : 'Guest') + ' added. Invite sent on WhatsApp.', { type: 'success' });
    Router.refresh();
  };

  /* Import from contacts */
  let imp = { sel: new Set(), q: '' };
  function importSheet(evt) {
    const existing = new Set(evt.guests.map(g => Store.person(g.id).phone));
    const q = imp.q.toLowerCase();
    const list = Store.state.contacts.filter(c => !q || (c.name || '').toLowerCase().includes(q) || c.phone.includes(q));
    const free = Store.isPaid(evt) ? Infinity : MOCK.LIMITS.guests - evt.guests.length;
    const n = imp.sel.size;
    return '<div class="sheet-head"><h2>Your contacts</h2><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div>' +
      '<div class="input-wrap mb-3"><span class="lead">' + icon('search') + '</span><input class="input" id="imp-q" type="search" placeholder="Search contacts" aria-label="Search contacts" value="' + esc(imp.q) + '" data-input="imp-q" data-ev="' + evt.id + '"></div>' +
      '<div class="row-between mb-2"><span class="small muted">' + (free === Infinity ? 'No guest limit on your plan' : free + ' spots left on the free plan') + '</span><button class="link-btn" data-action="imp-all" data-ev="' + evt.id + '">Select all</button></div>' +
      '<div class="list" id="imp-list" style="max-height:330px;overflow-y:auto">' + list.map(c => {
        const dupe = existing.has(c.phone);
        const on = imp.sel.has(c.id);
        return '<button class="list-item" data-action="imp-toggle" data-id="' + c.id + '" data-ev="' + evt.id + '" aria-pressed="' + on + '"' + (dupe ? ' disabled style="opacity:.55"' : '') + '>' +
          '<span class="check">' + icon('check') + '</span>' + UI.avatar(c.name ? { name: c.name, hue: (c.phone.charCodeAt(5) * 37) % 360 } : null, 36) +
          '<span class="meta"><b>' + (c.name ? esc(c.name) : '<span class="faint">No name saved</span>') + '</b><span>' + fmtPhone(c.phone) + (dupe ? ' · already on your list' : '') + '</span></span></button>';
      }).join('') + '</div>' +
      '<button class="btn block mt-4" data-action="imp-add" data-ev="' + evt.id + '"' + (n ? '' : ' disabled') + '>' + (n ? 'Add ' + U.plural(n, 'guest') : 'Pick people to invite') + '</button>';
  }
  Actions['g-import'] = async el => {
    const evt = Store.event(el.dataset.ev);
    const ok = await UI.confirm({ emoji: '📇', title: '“AfterParty” wants to access your contacts', text: 'So you can pick guests quickly. We only read names and numbers, and never message anyone without you.', ok: 'Allow', cancel: 'Don\'t allow' });
    if (!ok) { UI.toast('No problem. You can still add guests one by one.', { type: 'info' }); return; }
    imp = { sel: new Set(), q: '' };
    UI.sheet('<div class="center pad"><div class="sk circle" style="width:48px;height:48px;margin:0 auto"></div><p class="muted mt-3">Loading contacts…</p></div>', { label: 'Contacts' });
    await U.latency();
    UI.updateSheet(importSheet(evt));
  };
  Actions['imp-q'] = el => {
    imp.q = el.value;
    const evt = Store.event(el.dataset.ev);
    const tmp = document.createElement('div'); tmp.innerHTML = importSheet(evt);
    document.getElementById('imp-list').innerHTML = tmp.querySelector('#imp-list').innerHTML;
  };
  Actions['imp-toggle'] = el => {
    const id = el.dataset.id;
    imp.sel.has(id) ? imp.sel.delete(id) : imp.sel.add(id);
    el.setAttribute('aria-pressed', imp.sel.has(id));
    const btn = document.querySelector('[data-action="imp-add"]');
    const n = imp.sel.size;
    btn.disabled = !n; btn.textContent = n ? 'Add ' + U.plural(n, 'guest') : 'Pick people to invite';
  };
  Actions['imp-all'] = el => {
    const evt = Store.event(el.dataset.ev);
    const existing = new Set(evt.guests.map(g => Store.person(g.id).phone));
    Store.state.contacts.forEach(c => { if (!existing.has(c.phone)) imp.sel.add(c.id); });
    const keepQ = imp.q; UI.updateSheet(importSheet(evt)); imp.q = keepQ;
  };
  async function addContacts(evt, ids) {
    Store.set(s => {
      ids.forEach(cid => {
        const c = s.contacts.find(x => x.id === cid);
        let pid = c.personId;
        if (!pid) { pid = U.uid('p'); s.people[pid] = { id: pid, name: c.name, phone: c.phone, hue: Math.floor(Math.random() * 360) }; }
        evt.guests.push({ id: pid, rsvp: null, addedAt: Date.now() });
      });
    });
    UI.toast(U.plural(ids.length, 'guest') + ' added 🎉', { type: 'success' });
    Router.refresh();
  }
  Actions['imp-add'] = async el => {
    const evt = Store.event(el.dataset.ev);
    const ids = [...imp.sel];
    const room = MOCK.LIMITS.guests - evt.guests.length;
    if (atLimit(evt, ids.length)) {
      UI.closeSheet('limit', true);
      return limitPaywall(evt, {
        detail: 'You picked ' + ids.length + ', but the free plan fits ' + Math.max(0, room) + ' more guests.',
        alt: room > 0 ? { label: 'Add the first ' + room + ' only', run: () => addContacts(evt, ids.slice(0, room)) } : null,
        onSuccess: () => addContacts(evt, ids)
      });
    }
    UI.setLoading(el, true);
    await U.latency();
    UI.closeSheet();
    addContacts(evt, ids);
  };
})();
