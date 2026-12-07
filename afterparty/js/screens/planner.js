/* Planner Pro dashboard: client events, add client event, trial / expiry states. */
(function () {
  const { icon } = UI;
  const esc = U.esc;
  let form = {};

  function clientEvents() { return Store.myEvents().filter(e => e.isClient).sort((a, b) => a.date - b.date); }

  function banner() {
    const p = Store.state.planner;
    if (p.status === 'trial' && p.daysLeft <= 3) {
      return '<div class="banner warn" role="status">' + icon('clock') + '<span class="grow"><b>Your trial ends in ' + U.plural(p.daysLeft, 'day') + '.</b> Keep your client events and branding.</span><button class="btn sm sun" data-action="pl-subscribe">Subscribe</button></div>';
    }
    if (p.status === 'trial') return '<div class="banner info">' + icon('sparkle') + '<span class="grow">Free trial · ' + U.plural(p.daysLeft, 'day') + ' left</span></div>';
    if (p.status === 'expired') return '<div class="banner danger" role="alert">' + icon('lock') + '<span class="grow"><b>Your trial has ended.</b> Client events are read-only until you subscribe.</span><button class="btn sm" data-action="pl-subscribe">Subscribe</button></div>';
    return '<div class="banner success">' + icon('crown') + '<span class="grow">Planner Pro is active · renews in ' + U.plural(p.daysLeft, 'day') + '</span></div>';
  }

  Screens.planner = {
    nav: 'home', title: 'Planner dashboard',
    skeleton() { return UI.skScreen('Planner'); },
    render() {
      const p = Store.state.planner;
      const top = UI.topbar({ backHref: '#/home', title: 'Planner dashboard', sub: 'Planner Pro' });
      if (p.status === 'none') {
        return top + '<div class="pad stack-lg center"><div style="font-size:64px">🗂️</div><h1>Run every client event from one place</h1><p class="muted">Planner Pro gives you a client dashboard, your branding on invites, and everything in Wedding Pass for each event.</p>' +
          '<ul class="stack" style="text-align:left">' + MOCK.PLANS[2].features.map(f => '<li class="row">' + icon('check', 'style="width:20px;height:20px;color:var(--mint)"') + f + '</li>').join('') + '</ul>' +
          '</div><div class="dock"><button class="btn block" data-action="pl-trial">Start 14-day free trial</button><p class="center xs faint mt-2">Then ₹2,999/month. Cancel anytime.</p></div>';
      }
      const list = clientEvents();
      const now = Date.now();
      const upcoming = list.filter(e => e.date > now);
      const soon = upcoming.filter(e => e.date < now + 30 * 864e5);
      const guests = list.reduce((n, e) => n + e.guests.length, 0);
      const next = upcoming[0];
      const readOnly = p.status === 'expired';
      return top + '<div class="pad stack">' + banner() +
        '<div class="row" style="gap:8px"><div class="stat"><b>' + list.length + '</b><span>client events</span></div><div class="stat"><b>' + soon.length + '</b><span>in next 30 days</span></div><div class="stat"><b>' + guests + '</b><span>guests total</span></div></div>' +
        (next ? '<div class="card tint"><p class="small muted bold">Next up</p><h3 class="mt-2">' + esc(next.name) + '</h3><p class="small muted">' + esc(next.clientName || '') + ' · ' + U.relDays(next.date) + ' · ' + U.fmtDate(next.date) + '</p>' +
          '<div class="row mt-3"><a class="btn sm" href="#/event/' + next.id + '/schedule">Open plan</a><a class="btn sm secondary" href="#/event/' + next.id + '/guests">Guests</a></div></div>' : '') +
        '<h2 class="section-title" style="margin:16px 0 0">Client events <span class="count">' + list.length + '</span></h2>' +
        (list.length ? list.map(e => '<a class="card card-link row" href="#/event/' + e.id + '/schedule">' +
          '<div class="ph" style="--h1:' + e.cover.h1 + ';--h2:' + e.cover.h2 + ';width:56px;height:56px;border-radius:14px;flex:none;font-size:24px">' + e.cover.emoji + '</div>' +
          '<div class="grow" style="min-width:0"><b class="ellipsis" style="display:block">' + esc(e.name) + '</b><span class="small muted">' + esc(e.clientName || 'Client') + ' · ' + U.fmtDate(e.date) + '</span><br><span class="xs faint">' + e.guests.length + ' guests · ' + (e.checklist ? e.checklist.filter(t => t.done).length + '/' + e.checklist.length + ' tasks' : 'plan not started') + '</span></div>' + icon('chev', 'style="width:20px;height:20px;color:var(--text-3)"') + '</a>').join('')
          : UI.empty({ emoji: '📋', title: 'No client events yet', text: 'Add your first one to start planning.' })) +
        '</div><div class="dock"><button class="btn block" data-action="pl-add"' + (readOnly ? ' disabled' : '') + '>' + icon('plus') + 'Add client event</button>' + (readOnly ? '<p class="center xs muted mt-2">Subscribe to add events</p>' : '') + '</div>';
    }
  };
  Router.add('/planner', Screens.planner);

  Actions['pl-trial'] = async el => {
    UI.setLoading(el, true);
    await U.latency();
    Store.set(s => { s.planner = { status: 'trial', daysLeft: 14 }; });
    UI.confetti();
    Router.refresh();
  };
  Actions['pl-subscribe'] = () => Paywall.open({ reason: 'planner', onSuccess: () => Router.refresh() });

  function sheetHtml() {
    const e = form.err || {};
    const err = k => e[k] ? '<p class="error-text" role="alert">' + icon('alert') + e[k] + '</p>' : '';
    return '<div class="sheet-head"><h2>New client event</h2><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div><div class="stack">' +
      '<div class="field"><label for="pf-client">Client name</label><input id="pf-client" class="input" placeholder="e.g. Kavya Iyer" value="' + esc(form.client || '') + '" data-input="pf" data-k="client"' + (e.client ? ' aria-invalid="true"' : '') + ' autofocus>' + err('client') + '</div>' +
      '<div class="field"><label for="pf-name">Event name</label><input id="pf-name" class="input" placeholder="e.g. Iyer–Rao Reception" value="' + esc(form.name || '') + '" data-input="pf" data-k="name"' + (e.name ? ' aria-invalid="true"' : '') + '>' + err('name') + '</div>' +
      '<div class="row"><div class="field grow"><label for="pf-type">Type</label><select id="pf-type" class="select input" data-change="pf" data-k="type">' + [['wedding', 'Wedding'], ['birthday', 'Birthday'], ['party', 'House party'], ['other', 'Other']].map(([v, l]) => '<option value="' + v + '"' + (form.type === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></div>' +
      '<div class="field grow"><label for="pf-date">Date</label><input id="pf-date" type="date" class="input" value="' + esc(form.date || '') + '" data-input="pf" data-k="date"' + (e.date ? ' aria-invalid="true"' : '') + '>' + err('date') + '</div></div>' +
      '<button class="btn block" data-action="pf-save">Add event</button></div>';
  }
  Actions['pl-add'] = () => { form = { type: 'wedding', client: '', name: '', date: '' }; UI.sheet(sheetHtml(), { label: 'New client event' }); };
  Actions.pf = el => { form[el.dataset.k] = el.value; };
  Actions['pf-save'] = async el => {
    const err = {};
    if (!form.client.trim()) err.client = 'Who is the client?';
    if (!form.name.trim()) err.name = 'Name the event.';
    if (!form.date) err.date = 'Pick a date.';
    if (Object.keys(err).length) { form.err = err; UI.updateSheet(sheetHtml()); return; }
    UI.setLoading(el, true);
    await U.latency();
    const id = 'evt_' + Math.random().toString(36).slice(2, 7);
    const h1 = Math.floor(Math.random() * 360);
    Store.set(s => {
      s.events[id] = { id, type: form.type, name: form.name.trim(), clientName: form.client.trim(), hostId: 'u_me', date: new Date(form.date + 'T19:00').getTime(), venue: null, theme: null,
        cover: { h1, h2: (h1 + 50) % 360, emoji: U.typeEmoji(form.type) }, plan: 'wedding', archived: false, guests: [], invite: { template: 'minimal', title: form.name.trim(), message: 'You\'re invited!', sent: 0 },
        reveal: { enabled: false, at: null, changedAt: null }, menu: null, timeline: [], checklist: null, isClient: true };
      s.eventOrder.push(id);
    });
    UI.closeSheet();
    UI.toast('Client event added', { type: 'success' });
    Router.refresh();
  };
})();
