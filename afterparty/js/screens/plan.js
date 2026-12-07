/* Host-only planning space: Schedule (place, time, run of show), Food & drinks, Games, Gifts, Decor, To-dos.
   Kept separate from the after-party space (album, recap, reel). */
(function () {
  const { icon } = UI;
  const esc = U.esc;
  const Tabs = window.Tabs;
  const FOOD = [['snacks', 'Snacks', '🥟'], ['mains', 'Mains', '🍛'], ['desserts', 'Desserts', '🍮']];
  const DRINKS = [['mocktails', 'Mocktails', '🍹'], ['bar', 'Bar', '🍸'], ['hot', 'Hot drinks', '☕']];
  const FOOD_TAGS = [['veg', 'Veg'], ['jain', 'Jain'], ['vegan', 'Vegan'], ['nuts', 'Contains nuts']];
  const DRINK_TAGS = [['na', 'Non-alcoholic'], ['alc', 'Alcoholic'], ['vegan', 'Vegan']];
  const ALL_TAGS = FOOD_TAGS.concat(DRINK_TAGS);
  const PHASES = [['before', 'Before'], ['during', 'During'], ['after', 'After']];
  let menuSide = 'food', gameCat = 'icebreakers';
  const newItem = {};

  function ensure(evt) {
    if (!evt.menu) evt.menu = {};
    Object.keys(MOCK.MENU_STARTER).forEach(k => {
      if (!evt.menu[k]) evt.menu[k] = MOCK.MENU_STARTER[k].map(it => ({ id: U.uid('m'), name: it.name, tags: it.tags.slice() }));
    });
    if (!evt.checklist) evt.checklist = MOCK.checklistStarter(evt.date).map(t => Object.assign({ id: U.uid('t') }, t));
    if (!evt.timeline) evt.timeline = [];
    if (!evt.scheduleSeeded) {
      evt.scheduleSeeded = true;
      (MOCK.SCHEDULE_STARTER[evt.type] || MOCK.SCHEDULE_STARTER.other).forEach(([m, title]) => evt.timeline.push({ id: U.uid('s'), at: evt.date + m * 60e3, title, mins: 0 }));
    }
    if (!evt.endAt) evt.endAt = evt.date + 5 * 3600e3;
    if (!evt.gifts) evt.gifts = {
      returns: MOCK.GIFT_STARTER.returns.map(g => Object.assign({ id: U.uid('g') }, g)),
      received: evt.type === 'wedding' ? MOCK.GIFT_STARTER.received.map(g => Object.assign({ id: U.uid('g') }, g)) : []
    };
  }

  function wrap(evt, html) { ensure(evt); return '<div class="pad stack">' + html + '</div>'; }
  function delBtn(action, evt, id, label, extra) {
    return '<button class="icon-btn" data-action="' + action + '" data-ev="' + evt.id + '" data-id="' + id + '"' + (extra || '') + ' aria-label="Remove ' + esc(label) + '">' + icon('close', 'style="width:18px;height:18px"') + '</button>';
  }

  /* ---------------- Schedule: place, time and run of show ---------------- */
  Tabs.schedule = {
    render(evt) {
      ensure(evt);
      const tl = evt.timeline.slice().sort((a, b) => a.at - b.at);
      return wrap(evt,
        '<div class="card"><div class="row-between mb-2"><h3>Place & time</h3><button class="btn sm secondary" data-action="sc-edit" data-ev="' + evt.id + '">' + icon('edit') + 'Edit</button></div>' +
        '<div class="list" style="border:0">' +
        '<div class="list-item" style="padding-left:0">' + icon('calendar') + '<div class="meta"><b>' + U.fmtDate(evt.date) + '</b><span>' + U.fmtTime(evt.date) + ' to ' + U.fmtTime(evt.endAt) + '</span></div></div>' +
        '<div class="list-item" style="padding-left:0">' + icon('pin') + '<div class="meta"><b>' + (evt.venue ? esc(evt.venue.name) : 'Venue not decided yet') + '</b><span>' + (evt.venue ? esc(evt.venue.area) : 'Add it when you\'ve booked') + '</span></div></div>' +
        (evt.theme ? '<div class="list-item" style="padding-left:0">' + icon('palette') + '<div class="meta"><b>' + U.themeLabel(evt.theme) + ' theme</b><span>See Decor for ideas</span></div></div>' : '') +
        '</div></div>' +
        '<div class="card"><div class="row-between mb-2"><h3>How the night unfolds</h3><span class="small muted">' + U.plural(tl.length, 'moment') + '</span></div>' +
        (tl.length ? '<ul class="timeline">' + tl.map(t => '<li class="row-between"><span><b class="small">' + U.fmtTime(t.at) + '</b> · ' + esc(t.title) + (t.mins ? ' <span class="faint xs">' + t.mins + ' min</span>' : '') + (t.gameId ? ' <span class="sticker line" style="font-size:10px;padding:1px 6px">game</span>' : '') + '</span>' + delBtn('sc-del', evt, t.id, t.title) + '</li>').join('') + '</ul>'
          : '<p class="small muted">Nothing planned yet. Add the first moment below.</p>') +
        '<div class="row mt-3"><input id="sc-time" type="time" class="input" style="width:118px" aria-label="Time" value="' + U.toLocalInput(evt.date).slice(11) + '">' +
        '<input id="sc-title" class="input grow" placeholder="e.g. Cake cutting" aria-label="What happens" data-enter="sc-add" data-ev="' + evt.id + '"></div>' +
        '<button class="btn sm block mt-2" data-action="sc-add" data-ev="' + evt.id + '">' + icon('plus') + 'Add to schedule</button>' +
        '<p class="xs muted mt-2">Games you add in the Games tab show up here too.</p></div>');
    }
  };
  Actions['sc-add'] = el => {
    const evt = Store.event(el.dataset.ev);
    const title = document.getElementById('sc-title').value.trim();
    const time = document.getElementById('sc-time').value || '19:00';
    if (!title) { UI.shake(document.getElementById('sc-title')); document.getElementById('sc-title').focus(); UI.toast('Say what happens at that time', { type: 'info', ms: 1500 }); return; }
    const [h, m] = time.split(':').map(Number);
    let at = new Date(evt.date); at.setHours(h, m, 0, 0); at = at.getTime();
    if (at < evt.date - 6 * 3600e3) at += 864e5; // after midnight belongs to the same night
    Store.set(() => { evt.timeline.push({ id: U.uid('s'), at, title, mins: 0 }); });
    Router.refresh();
    UI.toast(esc(title) + ' at ' + U.fmtTime(at), { type: 'success', icon: 'calendar' });
  };
  Actions['sc-del'] = el => {
    const evt = Store.event(el.dataset.ev);
    const idx = evt.timeline.findIndex(t => t.id === el.dataset.id);
    const item = evt.timeline[idx];
    Store.set(() => { evt.timeline.splice(idx, 1); });
    Router.refresh();
    UI.toast(esc(item.title) + ' removed', { actionLabel: 'Undo', onAction: () => { Store.set(() => evt.timeline.splice(idx, 0, item)); Router.refresh(); } });
  };
  Actions['sc-edit'] = el => {
    const evt = Store.event(el.dataset.ev);
    UI.sheet('<div class="sheet-head"><h2>Place & time</h2><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div><div class="stack">' +
      '<div class="row"><div class="field grow"><label for="pt-date">Date</label><input id="pt-date" type="date" class="input" value="' + U.toLocalInput(evt.date).slice(0, 10) + '"></div></div>' +
      '<div class="row"><div class="field grow"><label for="pt-start">Starts</label><input id="pt-start" type="time" class="input" value="' + U.toLocalInput(evt.date).slice(11) + '"></div>' +
      '<div class="field grow"><label for="pt-end">Ends</label><input id="pt-end" type="time" class="input" value="' + U.toLocalInput(evt.endAt).slice(11) + '"></div></div>' +
      '<div class="field"><label for="pt-venue">Venue</label><input id="pt-venue" class="input" placeholder="Venue not decided yet" value="' + esc(evt.venue ? evt.venue.name : '') + '"></div>' +
      '<div class="field"><label for="pt-area">Area / address</label><input id="pt-area" class="input" value="' + esc(evt.venue ? evt.venue.area : '') + '"></div>' +
      '<p class="error-text hidden" id="pt-err">' + icon('alert') + 'Pick a date and start time.</p>' +
      '<button class="btn block" data-action="pt-save" data-ev="' + evt.id + '">Save</button></div>', { label: 'Place and time' });
  };
  Actions['pt-save'] = async el => {
    const evt = Store.event(el.dataset.ev);
    const date = document.getElementById('pt-date').value, start = document.getElementById('pt-start').value, end = document.getElementById('pt-end').value;
    if (!date || !start) { document.getElementById('pt-err').classList.remove('hidden'); return; }
    const venue = document.getElementById('pt-venue').value.trim(), area = document.getElementById('pt-area').value.trim();
    UI.setLoading(el, true);
    await U.latency();
    const newStart = new Date(date + 'T' + start).getTime();
    let newEnd = new Date(date + 'T' + (end || start)).getTime();
    if (newEnd <= newStart) newEnd += 864e5; // ends after midnight
    const shift = newStart - evt.date;
    Store.set(() => {
      evt.timeline.forEach(t => { t.at += shift; }); // the run of show moves with the start time
      evt.date = newStart; evt.endAt = newEnd;
      evt.venue = venue ? { name: venue, area: area || '' } : null;
    });
    UI.closeSheet();
    Router.refresh();
    UI.toast(shift ? 'Saved. The schedule moved with the new start time.' : 'Saved', { type: 'success' });
  };

  /* ---------------- Food & drinks ---------------- */
  Tabs.menu = {
    render(evt) {
      ensure(evt);
      const sections = menuSide === 'food' ? FOOD : DRINKS;
      const tags = menuSide === 'food' ? FOOD_TAGS : DRINK_TAGS;
      const items = sections.flatMap(([k]) => evt.menu[k] || []);
      const count = k => items.filter(i => i.tags.includes(k)).length;
      return wrap(evt,
        '<div class="seg" role="tablist" aria-label="Menu"><button role="tab" data-action="mn-side" data-v="food" aria-selected="' + (menuSide === 'food') + '">🍛 Food menu</button><button role="tab" data-action="mn-side" data-v="drinks" aria-selected="' + (menuSide === 'drinks') + '">🍹 Drinks menu</button></div>' +
        '<div class="banner info">' + icon(menuSide === 'food' ? 'chef' : 'sparkle') + '<span class="grow">' + U.plural(items.length, menuSide === 'food' ? 'dish' : 'drink', menuSide === 'food' ? 'dishes' : 'drinks') + ' · ' + tags.map(([k, l]) => count(k) + ' ' + l.toLowerCase()).join(' · ') + '</span></div>' +
        sections.map(([k, l, e]) => {
          const list = evt.menu[k] || [];
          const ni = newItem[k] || { name: '', tags: [] };
          return '<div class="card"><h3 class="mb-2">' + e + ' ' + l + ' <span class="faint small">' + list.length + '</span></h3>' +
            (list.length ? list.map(it => '<div class="menu-item"><span class="grow">' + esc(it.name) + '</span>' + it.tags.map(t => '<span class="diet ' + t + '">' + (ALL_TAGS.find(d => d[0] === t) || [t, t])[1] + '</span>').join('') +
              delBtn('mn-del', evt, it.id, it.name, ' data-s="' + k + '"') + '</div>').join('') : '<p class="small muted">Nothing here yet.</p>') +
            '<div class="mt-3"><div class="row"><input class="input grow" placeholder="Add to ' + l.toLowerCase() + '" aria-label="New ' + l + ' item" value="' + esc(ni.name) + '" data-input="mn-name" data-s="' + k + '" data-enter="mn-add" data-ev="' + evt.id + '"><button class="btn sm" data-action="mn-add" data-ev="' + evt.id + '" data-s="' + k + '" aria-label="Add item to ' + l + '">' + icon('plus') + '</button></div>' +
            '<div class="chips mt-2" role="group" aria-label="Tags for new item">' + tags.map(([d, dl]) => '<button class="chip" style="min-height:36px;padding:0 12px" data-action="mn-tag" data-s="' + k + '" data-v="' + d + '" aria-pressed="' + ni.tags.includes(d) + '">' + dl + '</button>').join('') + '</div></div></div>';
        }).join(''));
    }
  };
  Actions['mn-side'] = el => { menuSide = el.dataset.v; Router.refresh(); };
  Actions['mn-name'] = el => { const k = el.dataset.s; newItem[k] = newItem[k] || { name: '', tags: [] }; newItem[k].name = el.value; };
  Actions['mn-tag'] = el => {
    const k = el.dataset.s; newItem[k] = newItem[k] || { name: '', tags: [] };
    const t = newItem[k].tags; const v = el.dataset.v;
    const i = t.indexOf(v); i > -1 ? t.splice(i, 1) : t.push(v);
    el.setAttribute('aria-pressed', i === -1);
  };
  Actions['mn-add'] = el => {
    const evt = Store.event(el.dataset.ev); const k = el.dataset.s;
    const ni = newItem[k];
    if (!ni || !ni.name.trim()) { const inp = el.closest('.row').querySelector('input'); UI.shake(inp); inp.focus(); UI.toast('Type a name first', { type: 'info', ms: 1500 }); return; }
    Store.set(() => { evt.menu[k].push({ id: U.uid('m'), name: ni.name.trim(), tags: ni.tags.slice() }); });
    newItem[k] = { name: '', tags: [] };
    Router.refresh();
    UI.toast('Added to the menu', { type: 'success', ms: 1300 });
  };
  Actions['mn-del'] = el => {
    const evt = Store.event(el.dataset.ev); const k = el.dataset.s;
    const idx = evt.menu[k].findIndex(i => i.id === el.dataset.id);
    const item = evt.menu[k][idx];
    Store.set(() => { evt.menu[k].splice(idx, 1); });
    Router.refresh();
    UI.toast(esc(item.name) + ' removed', { actionLabel: 'Undo', onAction: () => { Store.set(() => evt.menu[k].splice(idx, 0, item)); Router.refresh(); } });
  };

  /* ---------------- Games ---------------- */
  Tabs.games = {
    render(evt) {
      ensure(evt);
      const inTl = id => evt.timeline.some(t => t.gameId === id);
      const added = evt.timeline.filter(t => t.gameId).length;
      return wrap(evt,
        '<div class="banner info">' + icon('calendar') + '<span class="grow">' + (added ? U.plural(added, 'game') + ' on your schedule.' : 'Add games and we\'ll slot them into your schedule.') + '</span><a class="btn sm secondary" href="#/event/' + evt.id + '/schedule">Schedule</a></div>' +
        '<div class="chips scroll" role="group" aria-label="Game category">' + MOCK.GAME_CATS.map(c => '<button class="chip" data-action="gm-cat" data-v="' + c.id + '" aria-pressed="' + (gameCat === c.id) + '">' + c.emoji + ' ' + c.label + '</button>').join('') + '</div>' +
        MOCK.GAMES[gameCat].map(g => '<div class="card"><div class="row-between"><h3>' + esc(g.name) + '</h3><span class="sticker line">' + g.mins + ' min</span></div><p class="small muted mt-2">' + esc(g.text) + '</p>' +
          (inTl(g.id) ? '<button class="btn sm secondary mt-3" data-action="gm-remove" data-ev="' + evt.id + '" data-id="' + g.id + '">' + icon('check') + 'On the schedule</button>' : '<button class="btn sm mt-3" data-action="gm-add" data-ev="' + evt.id + '" data-id="' + g.id + '">' + icon('plus') + 'Add to schedule</button>') + '</div>').join(''));
    }
  };
  Actions['gm-cat'] = el => { gameCat = el.dataset.v; Router.refresh(); };
  Actions['gm-add'] = el => {
    const evt = Store.event(el.dataset.ev);
    const g = Object.values(MOCK.GAMES).flat().find(x => x.id === el.dataset.id);
    const games = evt.timeline.filter(t => t.gameId);
    const at = games.reduce((m, t) => Math.max(m, t.at + t.mins * 60e3), evt.date + 30 * 60e3);
    Store.set(() => { evt.timeline.push({ id: U.uid('s'), gameId: g.id, title: g.name, mins: g.mins, at }); });
    Router.refresh();
    UI.toast(esc(g.name) + ' added at ' + U.fmtTime(at), { type: 'success', icon: 'calendar' });
  };
  Actions['gm-remove'] = el => {
    const evt = Store.event(el.dataset.ev);
    Store.set(() => { evt.timeline = evt.timeline.filter(t => t.gameId !== el.dataset.id); });
    Router.refresh();
  };

  /* ---------------- Gifts ---------------- */
  Tabs.gifts = {
    render(evt) {
      ensure(evt);
      const r = evt.gifts.returns, rc = evt.gifts.received;
      const budget = r.reduce((n, g) => n + g.qty * g.cost, 0);
      const owed = rc.filter(g => !g.thanked).length;
      return wrap(evt,
        '<div class="card"><div class="row-between mb-2"><h3>🎁 Return gifts</h3><span class="small muted">Budget ' + U.money(budget) + '</span></div>' +
        (r.length ? r.map(g => '<div class="menu-item"><span class="grow"><b class="small">' + esc(g.name) + '</b><br><span class="xs muted">' + g.qty + ' × ' + U.money(g.cost) + ' = ' + U.money(g.qty * g.cost) + '</span></span>' + delBtn('gf-del', evt, g.id, g.name, ' data-l="returns"') + '</div>').join('') : '<p class="small muted">No return gifts yet.</p>') +
        '<div class="row mt-3"><input id="gr-name" class="input grow" placeholder="e.g. Scented candle" aria-label="Return gift"><input id="gr-qty" class="input" style="width:70px" inputmode="numeric" placeholder="Qty" aria-label="Quantity" value="' + Math.max(10, evt.guests.length) + '"><input id="gr-cost" class="input" style="width:80px" inputmode="numeric" placeholder="₹ each" aria-label="Cost each in rupees"></div>' +
        '<p class="error-text hidden" id="gr-err">' + icon('alert') + 'Add a name, quantity and cost.</p>' +
        '<button class="btn sm block mt-2" data-action="gr-add" data-ev="' + evt.id + '">' + icon('plus') + 'Add return gift</button></div>' +
        '<div class="card"><div class="row-between mb-2"><h3>💌 Gifts received</h3>' + (owed ? '<span class="pill maybe">' + owed + ' thank-you' + (owed > 1 ? 's' : '') + ' to send</span>' : (rc.length ? '<span class="pill going">All thanked</span>' : '')) + '</div>' +
        (rc.length ? rc.map(g => '<div class="todo' + (g.thanked ? ' done' : '') + '"><button class="chk-btn" data-action="gv-thank" data-ev="' + evt.id + '" data-id="' + g.id + '" aria-pressed="' + g.thanked + '" aria-label="Thank-you sent to ' + esc(g.from) + '"><span class="check">' + icon('check') + '</span></button>' +
          '<div class="grow"><div class="bold small">' + esc(g.item) + '</div><div class="xs muted">From ' + esc(g.from) + ' · ' + (g.thanked ? 'thank-you sent' : 'thank-you not sent yet') + '</div></div>' + delBtn('gf-del', evt, g.id, g.item, ' data-l="received"') + '</div>').join('') : '<p class="small muted">Keep track of who gave what, so thank-yous are easy.</p>') +
        '<div class="row mt-3"><input id="gv-from" class="input grow" placeholder="From" aria-label="Gift from"><input id="gv-item" class="input grow" placeholder="Gift" aria-label="Gift"></div>' +
        '<p class="error-text hidden" id="gv-err">' + icon('alert') + 'Add who it\'s from and what it is.</p>' +
        '<button class="btn sm secondary block mt-2" data-action="gv-add" data-ev="' + evt.id + '">' + icon('plus') + 'Log a gift</button></div>');
    }
  };
  Actions['gr-add'] = el => {
    const evt = Store.event(el.dataset.ev);
    const name = document.getElementById('gr-name').value.trim(), qty = parseInt(document.getElementById('gr-qty').value, 10), cost = parseInt(document.getElementById('gr-cost').value, 10);
    if (!name || !(qty > 0) || !(cost >= 0)) { document.getElementById('gr-err').classList.remove('hidden'); return; }
    Store.set(() => { evt.gifts.returns.push({ id: U.uid('g'), name, qty, cost }); });
    Router.refresh();
    UI.toast('Return gift added', { type: 'success' });
  };
  Actions['gv-add'] = el => {
    const evt = Store.event(el.dataset.ev);
    const from = document.getElementById('gv-from').value.trim(), item = document.getElementById('gv-item').value.trim();
    if (!from || !item) { document.getElementById('gv-err').classList.remove('hidden'); return; }
    Store.set(() => { evt.gifts.received.push({ id: U.uid('g'), from, item, thanked: false }); });
    Router.refresh();
    UI.toast('Gift logged', { type: 'success' });
  };
  Actions['gv-thank'] = el => {
    const evt = Store.event(el.dataset.ev);
    const g = evt.gifts.received.find(x => x.id === el.dataset.id);
    Store.set(() => { g.thanked = !g.thanked; });
    Router.refresh();
  };
  Actions['gf-del'] = el => {
    const evt = Store.event(el.dataset.ev);
    const list = evt.gifts[el.dataset.l];
    const idx = list.findIndex(x => x.id === el.dataset.id);
    const item = list[idx];
    Store.set(() => { list.splice(idx, 1); });
    Router.refresh();
    UI.toast('Removed', { actionLabel: 'Undo', onAction: () => { Store.set(() => list.splice(idx, 0, item)); Router.refresh(); } });
  };

  /* ---------------- Decor ---------------- */
  Tabs.decor = {
    render(evt) {
      ensure(evt);
      if (!evt.theme) {
        return wrap(evt, '<div class="card sun center stack" style="padding:24px"><div style="font-size:40px">🎨</div><h3>Pick a theme to see decor ideas</h3><p class="small muted">We\'ll suggest colours, setups and photo spots that match.</p>' +
          '<div class="chips" style="justify-content:center">' + MOCK.THEMES.map(t => '<button class="chip" data-action="dc-theme" data-ev="' + evt.id + '" data-v="' + t.id + '">' + t.emoji + ' ' + t.label + '</button>').join('') + '</div></div>');
      }
      return wrap(evt, '<div class="chips scroll" role="group" aria-label="Theme">' + MOCK.THEMES.map(t => '<button class="chip" data-action="dc-theme" data-ev="' + evt.id + '" data-v="' + t.id + '" aria-pressed="' + (evt.theme === t.id) + '">' + t.emoji + ' ' + t.label + '</button>').join('') + '</div>' +
        MOCK.DECOR[evt.theme].map(d => '<div class="card"><div class="row-between"><h3>' + esc(d.title) + '</h3><div class="swatches" aria-label="Colours: ' + d.sw.join(', ') + '">' + d.sw.map(c => '<i style="background:' + c + '"></i>').join('') + '</div></div><p class="small muted mt-2">' + esc(d.text) + '</p>' +
          '<button class="btn sm ghost brand mt-2" data-action="dc-save" data-t="' + esc(d.title) + '" data-ev="' + evt.id + '">' + icon('plus') + 'Add to to-dos</button></div>').join(''));
    }
  };
  Actions['dc-theme'] = el => { const evt = Store.event(el.dataset.ev); Store.set(() => { evt.theme = el.dataset.v; }); Router.refresh(); };
  Actions['dc-save'] = el => {
    const evt = Store.event(el.dataset.ev);
    Store.set(() => { evt.checklist.push({ id: U.uid('t'), phase: 'before', title: 'Decor: ' + el.dataset.t, assignee: U.firstName(Store.me.name), due: evt.date - 864e5, done: false }); });
    UI.toast('Added to your to-dos', { type: 'success', icon: 'checklist' });
  };

  /* ---------------- To-dos (props & prep) ---------------- */
  Tabs.prep = {
    render(evt) {
      ensure(evt);
      const now = Date.now();
      const done = evt.checklist.filter(t => t.done).length;
      const overdue = evt.checklist.filter(t => !t.done && t.due < now).length;
      return wrap(evt, '<div class="card"><div class="row-between"><b>' + done + ' of ' + evt.checklist.length + ' done</b>' + (overdue ? '<span class="pill no">' + overdue + ' overdue</span>' : '') + '</div><div class="progress mt-3"><i style="width:' + (done / Math.max(1, evt.checklist.length) * 100) + '%"></i></div></div>' +
        PHASES.map(([k, l]) => {
          const items = evt.checklist.filter(t => t.phase === k);
          return '<div class="card"><h3 class="mb-2">' + l + ' the party</h3>' + (items.length ? items.map(t => {
            const late = !t.done && t.due < now;
            return '<div class="todo' + (t.done ? ' done' : '') + '"><button class="chk-btn" data-action="pp-toggle" data-ev="' + evt.id + '" data-id="' + t.id + '" aria-pressed="' + t.done + '" aria-label="' + (t.done ? 'Mark not done: ' : 'Mark done: ') + esc(t.title) + '"><span class="check">' + icon('check') + '</span></button>' +
              '<div class="grow"><div class="t bold small">' + esc(t.title) + '</div><div class="xs muted row" style="gap:6px;margin-top:4px">' + UI.avatar({ name: t.assignee, hue: t.assignee.length * 40 }, 20) + esc(t.assignee) + ' · ' +
              (late ? '<span class="text-danger bold">Overdue · was due ' + U.relDays(t.due).toLowerCase() + '</span>' : 'Due ' + U.fmtDate(t.due) + ', ' + U.fmtTime(t.due)) + '</div></div></div>';
          }).join('') : '<p class="small muted">Nothing yet.</p>') + '</div>';
        }).join('') +
        '<button class="btn secondary block" data-action="pp-new" data-ev="' + evt.id + '">' + icon('plus') + 'Add a to-do</button>');
    }
  };
  Actions['pp-toggle'] = el => {
    const evt = Store.event(el.dataset.ev);
    const t = evt.checklist.find(x => x.id === el.dataset.id);
    Store.set(() => { t.done = !t.done; });
    Router.refresh();
    const again = document.querySelector('[data-action="pp-toggle"][data-id="' + t.id + '"]'); again && again.focus();
  };
  let task = {};
  function taskSheet(evtId) {
    return '<div class="sheet-head"><h2>New to-do</h2><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div><div class="stack">' +
      '<div class="field"><label for="tk-title">What needs doing?</label><input id="tk-title" class="input" placeholder="e.g. Pick up the cake" value="' + esc(task.title || '') + '" data-input="tk-field" data-k="title"' + (task.err ? ' aria-invalid="true"' : '') + ' autofocus>' + (task.err ? '<p class="error-text" role="alert">' + icon('alert') + task.err + '</p>' : '') + '</div>' +
      '<div class="field"><span class="label">When</span><div class="seg">' + PHASES.map(([k, l]) => '<button data-action="tk-phase" data-v="' + k + '" aria-pressed="' + (task.phase === k) + '">' + l + '</button>').join('') + '</div></div>' +
      '<div class="row"><div class="field grow"><label for="tk-who">Assignee</label><input id="tk-who" class="input" value="' + esc(task.assignee || '') + '" data-input="tk-field" data-k="assignee"></div>' +
      '<div class="field grow"><label for="tk-due">Due</label><input id="tk-due" type="datetime-local" class="input" value="' + esc(task.due || '') + '" data-input="tk-field" data-k="due"></div></div>' +
      '<button class="btn block" data-action="tk-save" data-ev="' + evtId + '">Add to-do</button></div>';
  }
  Actions['pp-new'] = el => {
    const evt = Store.event(el.dataset.ev);
    task = { title: '', phase: 'before', assignee: U.firstName(Store.me.name), due: U.toLocalInput(Date.now() + 2 * 864e5) };
    UI.sheet(taskSheet(evt.id), { label: 'New to-do' });
  };
  Actions['tk-field'] = el => { task[el.dataset.k] = el.value; };
  Actions['tk-phase'] = el => { task.phase = el.dataset.v; document.querySelectorAll('[data-action="tk-phase"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === task.phase)); };
  Actions['tk-save'] = el => {
    const evt = Store.event(el.dataset.ev);
    if (!task.title.trim()) { task.err = 'Give the to-do a name.'; UI.updateSheet(taskSheet(evt.id)); return; }
    Store.set(() => { evt.checklist.push({ id: U.uid('t'), phase: task.phase, title: task.title.trim(), assignee: task.assignee || 'Unassigned', due: new Date(task.due).getTime() || Date.now() + 864e5, done: false }); });
    task = {};
    UI.closeSheet();
    Router.refresh();
    UI.toast('To-do added', { type: 'success' });
  };
})();
