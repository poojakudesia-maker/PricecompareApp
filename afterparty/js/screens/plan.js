/* Plan tab: Menu builder, Games (with timeline), Decor by theme, Props & prep checklist. */
(function () {
  const { icon } = UI;
  const esc = U.esc;
  const Tabs = window.Tabs;
  const SECTIONS = [['snacks', 'Snacks', '🥟'], ['mains', 'Mains', '🍛'], ['desserts', 'Desserts', '🍮'], ['drinks', 'Drinks', '🍹']];
  const DIETS = [['veg', 'Veg'], ['jain', 'Jain'], ['vegan', 'Vegan'], ['nuts', 'Contains nuts']];
  const PHASES = [['before', 'Before'], ['during', 'During'], ['after', 'After']];
  let sub = 'menu', gameCat = 'icebreakers';
  const newItem = {};

  function ensure(evt) {
    if (!evt.menu) {
      evt.menu = {};
      Object.keys(MOCK.MENU_STARTER).forEach(k => { evt.menu[k] = MOCK.MENU_STARTER[k].map(it => ({ id: U.uid('m'), name: it.name, tags: it.tags.slice() })); });
    }
    if (!evt.checklist) evt.checklist = MOCK.checklistStarter(evt.date).map(t => Object.assign({ id: U.uid('t') }, t));
    if (!evt.timeline) evt.timeline = [];
  }

  function menuView(evt) {
    const all = Object.values(evt.menu).flat();
    const count = k => all.filter(i => i.tags.includes(k)).length;
    return '<div class="banner info">' + icon('chef') + '<span class="grow">' + U.plural(all.length, 'dish', 'dishes') + ' · ' + DIETS.map(([k, l]) => count(k) + ' ' + l.toLowerCase()).join(' · ') + '</span></div>' +
      SECTIONS.map(([k, l, e]) => {
        const items = evt.menu[k] || [];
        const ni = newItem[k] || { name: '', tags: [] };
        return '<div class="card"><h3 class="mb-2">' + e + ' ' + l + ' <span class="faint small">' + items.length + '</span></h3>' +
          (items.length ? items.map(it => '<div class="menu-item"><span class="grow">' + esc(it.name) + '</span>' + it.tags.map(t => '<span class="diet ' + t + '">' + (DIETS.find(d => d[0] === t) || [t, t])[1] + '</span>').join('') +
            '<button class="icon-btn" data-action="mn-del" data-ev="' + evt.id + '" data-s="' + k + '" data-id="' + it.id + '" aria-label="Remove ' + esc(it.name) + '">' + icon('close', 'style="width:18px;height:18px"') + '</button></div>').join('') : '<p class="small muted">Nothing here yet.</p>') +
          '<div class="mt-3"><div class="row"><input class="input grow" placeholder="Add to ' + l.toLowerCase() + '" aria-label="New ' + l + ' item" value="' + esc(ni.name) + '" data-input="mn-name" data-s="' + k + '" data-enter="mn-add" data-ev="' + evt.id + '"><button class="btn sm" data-action="mn-add" data-ev="' + evt.id + '" data-s="' + k + '" aria-label="Add item to ' + l + '">' + icon('plus') + '</button></div>' +
          '<div class="chips mt-2" role="group" aria-label="Dietary tags for new item">' + DIETS.map(([d, dl]) => '<button class="chip" style="min-height:36px;padding:0 12px" data-action="mn-tag" data-s="' + k + '" data-v="' + d + '" aria-pressed="' + ni.tags.includes(d) + '">' + dl + '</button>').join('') + '</div></div></div>';
      }).join('');
  }

  function gamesView(evt) {
    const games = MOCK.GAMES[gameCat];
    const inTl = id => evt.timeline.some(t => t.gameId === id);
    const tl = evt.timeline.slice().sort((a, b) => a.at - b.at);
    return '<div class="card"><h3 class="mb-2">Event timeline</h3>' + (tl.length ? '<ul class="timeline">' + tl.map(t => '<li class="row-between"><span><b class="small">' + U.fmtTime(t.at) + '</b> · ' + esc(t.title) + ' <span class="faint xs">' + t.mins + ' min</span></span><button class="icon-btn" data-action="gm-remove" data-ev="' + evt.id + '" data-id="' + t.gameId + '" aria-label="Remove ' + esc(t.title) + ' from timeline">' + icon('close', 'style="width:18px;height:18px"') + '</button></li>').join('') + '</ul>' : '<p class="small muted">Add games below and we\'ll slot them into the night.</p>') + '</div>' +
      '<div class="chips scroll" role="group" aria-label="Game category">' + MOCK.GAME_CATS.map(c => '<button class="chip" data-action="gm-cat" data-v="' + c.id + '" aria-pressed="' + (gameCat === c.id) + '">' + c.emoji + ' ' + c.label + '</button>').join('') + '</div>' +
      games.map(g => '<div class="card"><div class="row-between"><h3>' + esc(g.name) + '</h3><span class="sticker line">' + g.mins + ' min</span></div><p class="small muted mt-2">' + esc(g.text) + '</p>' +
        (inTl(g.id) ? '<button class="btn sm secondary mt-3" data-action="gm-remove" data-ev="' + evt.id + '" data-id="' + g.id + '">' + icon('check') + 'Added to timeline</button>' : '<button class="btn sm mt-3" data-action="gm-add" data-ev="' + evt.id + '" data-id="' + g.id + '">' + icon('plus') + 'Add to timeline</button>') + '</div>').join('');
  }

  function decorView(evt) {
    if (!evt.theme) {
      return '<div class="card sun center stack" style="padding:24px"><div style="font-size:40px">🎨</div><h3>Pick a theme to see decor ideas</h3><p class="small muted">We\'ll suggest colours, setups and photo spots that match.</p>' +
        '<div class="chips" style="justify-content:center">' + MOCK.THEMES.map(t => '<button class="chip" data-action="dc-theme" data-ev="' + evt.id + '" data-v="' + t.id + '">' + t.emoji + ' ' + t.label + '</button>').join('') + '</div></div>';
    }
    return '<div class="chips scroll" role="group" aria-label="Theme">' + MOCK.THEMES.map(t => '<button class="chip" data-action="dc-theme" data-ev="' + evt.id + '" data-v="' + t.id + '" aria-pressed="' + (evt.theme === t.id) + '">' + t.emoji + ' ' + t.label + '</button>').join('') + '</div>' +
      MOCK.DECOR[evt.theme].map(d => '<div class="card"><div class="row-between"><h3>' + esc(d.title) + '</h3><div class="swatches" aria-label="Colours: ' + d.sw.join(', ') + '">' + d.sw.map(c => '<i style="background:' + c + '"></i>').join('') + '</div></div><p class="small muted mt-2">' + esc(d.text) + '</p>' +
        '<button class="btn sm ghost brand mt-2" data-action="dc-save" data-t="' + esc(d.title) + '" data-ev="' + evt.id + '">' + icon('plus') + 'Add to prep list</button></div>').join('');
  }

  function prepView(evt) {
    const now = Date.now();
    const done = evt.checklist.filter(t => t.done).length;
    const overdue = evt.checklist.filter(t => !t.done && t.due < now).length;
    return '<div class="card"><div class="row-between"><b>' + done + ' of ' + evt.checklist.length + ' done</b>' + (overdue ? '<span class="pill no">' + overdue + ' overdue</span>' : '') + '</div><div class="progress mt-3"><i style="width:' + (done / Math.max(1, evt.checklist.length) * 100) + '%"></i></div></div>' +
      PHASES.map(([k, l]) => {
        const items = evt.checklist.filter(t => t.phase === k);
        return '<div class="card"><h3 class="mb-2">' + l + ' the party</h3>' + (items.length ? items.map(t => {
          const late = !t.done && t.due < now;
          return '<div class="todo' + (t.done ? ' done' : '') + '"><button class="chk-btn" data-action="pp-toggle" data-ev="' + evt.id + '" data-id="' + t.id + '" aria-pressed="' + t.done + '" aria-label="' + (t.done ? 'Mark not done: ' : 'Mark done: ') + esc(t.title) + '"><span class="check">' + icon('check') + '</span></button>' +
            '<div class="grow"><div class="t bold small">' + esc(t.title) + '</div><div class="xs muted row" style="gap:6px;margin-top:4px">' + UI.avatar({ name: t.assignee, hue: t.assignee.length * 40 }, 20) + esc(t.assignee) + ' · ' +
            (late ? '<span class="text-danger bold">Overdue · was due ' + U.relDays(t.due).toLowerCase() + '</span>' : 'Due ' + U.fmtDate(t.due) + ', ' + U.fmtTime(t.due)) + '</div></div></div>';
        }).join('') : '<p class="small muted">Nothing yet.</p>') + '</div>';
      }).join('') +
      '<button class="btn secondary block" data-action="pp-new" data-ev="' + evt.id + '">' + icon('plus') + 'Add a task</button>';
  }

  Tabs.plan = {
    render(evt, q) {
      ensure(evt);
      if (q && q.p) sub = q.p;
      const views = { menu: menuView, games: gamesView, decor: decorView, prep: prepView };
      return '<div class="pad stack">' +
        '<div class="seg" role="tablist" aria-label="Plan sections">' + [['menu', 'Menu'], ['games', 'Games'], ['decor', 'Decor'], ['prep', 'Prep']].map(([k, l]) => '<button role="tab" data-action="pl-sub" data-v="' + k + '" aria-selected="' + (sub === k) + '">' + l + '</button>').join('') + '</div>' +
        views[sub](evt) + '</div>';
    }
  };
  Actions['pl-sub'] = el => { sub = el.dataset.v; const p = Router.cur; location.replace('#' + p.path + '?p=' + sub); };

  /* Menu */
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
    if (!ni || !ni.name.trim()) { const inp = el.closest('.row').querySelector('input'); UI.shake(inp); inp.focus(); UI.toast('Type a dish name first', { type: 'info', ms: 1500 }); return; }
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

  /* Games */
  Actions['gm-cat'] = el => { gameCat = el.dataset.v; Router.refresh(); };
  Actions['gm-add'] = el => {
    const evt = Store.event(el.dataset.ev);
    const g = Object.values(MOCK.GAMES).flat().find(x => x.id === el.dataset.id);
    const last = evt.timeline.reduce((m, t) => Math.max(m, t.at + t.mins * 60e3), evt.date + 30 * 60e3);
    Store.set(() => { evt.timeline.push({ gameId: g.id, title: g.name, mins: g.mins, at: last }); });
    Router.refresh();
    UI.toast(esc(g.name) + ' at ' + U.fmtTime(last), { type: 'success', icon: 'calendar' });
  };
  Actions['gm-remove'] = el => {
    const evt = Store.event(el.dataset.ev);
    Store.set(() => { evt.timeline = evt.timeline.filter(t => t.gameId !== el.dataset.id); });
    Router.refresh();
  };

  /* Decor */
  Actions['dc-theme'] = el => { const evt = Store.event(el.dataset.ev); Store.set(() => { evt.theme = el.dataset.v; }); Router.refresh(); };
  Actions['dc-save'] = el => {
    const evt = Store.event(el.dataset.ev);
    Store.set(() => { evt.checklist.push({ id: U.uid('t'), phase: 'before', title: 'Decor: ' + el.dataset.t, assignee: U.firstName(Store.me.name), due: evt.date - 864e5, done: false }); });
    UI.toast('Added to your prep list', { type: 'success', icon: 'checklist' });
  };

  /* Prep */
  Actions['pp-toggle'] = el => {
    const evt = Store.event(el.dataset.ev);
    const t = evt.checklist.find(x => x.id === el.dataset.id);
    Store.set(() => { t.done = !t.done; });
    Router.refresh();
    const again = document.querySelector('[data-action="pp-toggle"][data-id="' + t.id + '"]'); again && again.focus();
  };
  let task = {};
  function taskSheet(evtId) {
    return '<div class="sheet-head"><h2>New task</h2><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div><div class="stack">' +
      '<div class="field"><label for="tk-title">What needs doing?</label><input id="tk-title" class="input" placeholder="e.g. Pick up the cake" value="' + esc(task.title || '') + '" data-input="tk-field" data-k="title"' + (task.err ? ' aria-invalid="true"' : '') + ' autofocus>' + (task.err ? '<p class="error-text" role="alert">' + icon('alert') + task.err + '</p>' : '') + '</div>' +
      '<div class="field"><span class="label">When</span><div class="seg">' + PHASES.map(([k, l]) => '<button data-action="tk-phase" data-v="' + k + '" aria-pressed="' + (task.phase === k) + '">' + l + '</button>').join('') + '</div></div>' +
      '<div class="row"><div class="field grow"><label for="tk-who">Assignee</label><input id="tk-who" class="input" value="' + esc(task.assignee || '') + '" data-input="tk-field" data-k="assignee"></div>' +
      '<div class="field grow"><label for="tk-due">Due</label><input id="tk-due" type="datetime-local" class="input" value="' + esc(task.due || '') + '" data-input="tk-field" data-k="due"></div></div>' +
      '<button class="btn block" data-action="tk-save" data-ev="' + evtId + '">Add task</button></div>';
  }
  Actions['pp-new'] = el => {
    const evt = Store.event(el.dataset.ev);
    task = { title: '', phase: 'before', assignee: U.firstName(Store.me.name), due: U.toLocalInput(Date.now() + 2 * 864e5) };
    UI.sheet(taskSheet(evt.id), { label: 'New task' });
  };
  Actions['tk-field'] = el => { task[el.dataset.k] = el.value; };
  Actions['tk-phase'] = el => { task.phase = el.dataset.v; document.querySelectorAll('[data-action="tk-phase"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === task.phase)); };
  Actions['tk-save'] = el => {
    const evt = Store.event(el.dataset.ev);
    if (!task.title.trim()) { task.err = 'Give the task a name.'; UI.updateSheet(taskSheet(evt.id)); return; }
    Store.set(() => { evt.checklist.push({ id: U.uid('t'), phase: task.phase, title: task.title.trim(), assignee: task.assignee || 'Unassigned', due: new Date(task.due).getTime() || Date.now() + 864e5, done: false }); });
    task = {};
    UI.closeSheet();
    Router.refresh();
    UI.toast('Task added', { type: 'success' });
  };
})();
