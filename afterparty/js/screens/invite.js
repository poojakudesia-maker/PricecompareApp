/* Invite builder: template, text, preview, then WhatsApp / copy / QR. */
(function () {
  const { icon } = UI;
  const esc = U.esc;
  const TEMPLATES = [
    { id: 'marigold', name: 'Marigold', emoji: '🌼' },
    { id: 'neon', name: 'Neon night', emoji: '🪩' },
    { id: 'y2k', name: 'Y2K', emoji: '💿' },
    { id: 'minimal', name: 'Minimal', emoji: '🤍' }
  ];
  const CHATS = [
    { id: 'fam', name: 'Sharma Family 👨‍👩‍👧', sub: '42 members', hue: 30 },
    { id: 'col', name: 'College Gang 🎓', sub: '18 members', hue: 200 },
    { id: 'off', name: 'Office Lunch Crew', sub: '11 members', hue: 120 },
    { id: 'kab', name: 'Kabir Malhotra', sub: 'online', hue: 320 },
    { id: 'ish', name: 'Ishita Rao', sub: 'last seen today', hue: 280 }
  ];
  let draft = null;
  let waSel = new Set();

  function preview() {
    const tpl = TEMPLATES.find(t => t.id === draft.template) || TEMPLATES[0];
    const evt = Store.event(draft.evtId);
    return '<div class="invite-card t-' + tpl.id + '" id="inv-preview" aria-label="Invite preview">' +
      '<div class="em" aria-hidden="true">' + (evt.cover.emoji || tpl.emoji) + '</div>' +
      '<h2 data-p="title">' + (esc(draft.title) || '<span style="opacity:.5">Your title</span>') + '</h2>' +
      '<p data-p="message">' + (esc(draft.message) || '<span style="opacity:.5">Your message</span>') + '</p>' +
      '<p class="small bold" style="opacity:.9">' + U.fmtDateTime(evt.date) + (evt.venue ? ' · ' + esc(evt.venue.name) : ' · Venue TBA') + '</p>' +
      '<div style="margin-top:6px"><span class="sticker">RSVP & join the album →</span></div></div>';
  }

  function canShare() { return draft.title.trim() && draft.message.trim(); }

  Screens.invite = {
    title: 'Invite',
    render(p) {
      const evt = Store.event(p.id);
      if (!evt) return Screens.notFound.render({}, {});
      if (!draft || draft.evtId !== evt.id) draft = { evtId: evt.id, template: evt.invite.template, title: evt.invite.title, message: evt.invite.message, touched: false };
      const archived = evt.archived;
      const missing = !canShare();
      return UI.topbar({ backHref: '#/event/' + evt.id + '/overview', title: 'Invite guests', sub: esc(evt.name) }) +
        '<div class="pad stack-lg">' +
        (archived ? '<div class="banner danger" role="alert">' + icon('alert') + '<span class="grow"><b>This invite link has expired.</b> The event was archived, so new guests can\'t join.</span><button class="btn sm secondary" data-action="inv-reactivate" data-id="' + evt.id + '">Reactivate</button></div>' : '') +
        '<section><h3 class="mb-3">1. Pick a design</h3><div class="tpl-row" role="group" aria-label="Invite design">' +
        TEMPLATES.map(t => '<button class="tpl" data-action="inv-tpl" data-v="' + t.id + '" aria-pressed="' + (draft.template === t.id) + '"><div class="mini t-' + t.id + '" aria-hidden="true">' + t.emoji + '</div>' + t.name + '</button>').join('') + '</div></section>' +
        '<section class="stack"><h3>2. Say something</h3>' +
        '<div class="field"><label for="inv-title">Title</label><input id="inv-title" class="input" maxlength="60" value="' + esc(draft.title) + '" data-input="inv-text" data-k="title"' + (draft.touched && !draft.title.trim() ? ' aria-invalid="true"' : '') + '></div>' +
        '<div class="field"><label for="inv-msg">Message</label><textarea id="inv-msg" class="textarea" maxlength="240" data-input="inv-text" data-k="message"' + (draft.touched && !draft.message.trim() ? ' aria-invalid="true"' : '') + '>' + esc(draft.message) + '</textarea></div>' +
        '</section>' +
        '<section><h3 class="mb-3">3. Preview</h3>' + preview() + '</section>' +
        '<section class="card"><p class="small bold mb-2">Or share the link yourself</p><div class="linkbox"><code>' + U.inviteLink(evt) + '</code><button class="icon-btn" data-action="ov-copy" data-id="' + evt.id + '" aria-label="Copy link"' + (archived ? ' disabled' : '') + '>' + icon('copy') + '</button><button class="icon-btn" data-action="ov-qr" data-id="' + evt.id + '" aria-label="Show QR">' + icon('qr') + '</button></div></section>' +
        '</div>' +
        '<div class="dock"><p class="error-text center' + (missing ? '' : ' hidden') + '" id="inv-missing" style="justify-content:center;margin:0 0 8px">' + icon('info') + 'Add a title and message to share</p>' +
        '<button class="btn wa block" id="inv-share" data-action="inv-wa" data-id="' + evt.id + '"' + (missing || archived ? ' disabled' : '') + '>' + icon('whatsapp') + 'Share on WhatsApp</button></div>';
    }
  };
  Router.add('/event/:id/invite', Screens.invite);

  Actions['inv-tpl'] = el => { draft.template = el.dataset.v; Router.refresh(); };
  Actions['inv-text'] = el => {
    draft[el.dataset.k] = el.value; draft.touched = true;
    const pv = document.querySelector('#inv-preview [data-p="' + el.dataset.k + '"]');
    if (pv) pv.innerHTML = esc(el.value) || '<span style="opacity:.5">Your ' + el.dataset.k + '</span>';
    el.setAttribute('aria-invalid', el.value.trim() ? 'false' : 'true');
    const evt = Store.event(draft.evtId);
    const ok = canShare();
    document.getElementById('inv-share').disabled = !ok || evt.archived;
    document.getElementById('inv-missing').classList.toggle('hidden', ok);
  };
  Actions['inv-reactivate'] = async el => {
    const evt = Store.event(el.dataset.id);
    const ok = await UI.confirm({ title: 'Reactivate the invite link?', text: 'Anyone with the link can join and post again until you archive the event.', ok: 'Reactivate' });
    if (!ok) return;
    Store.set(() => { evt.archived = false; });
    UI.toast('Link is active again', { type: 'success' });
    Router.refresh();
  };

  function waSheet(evt) {
    return '<div class="wa-sheet"><div class="wa-head">' + icon('whatsapp') + '<b>Send to…</b><button class="icon-btn" style="color:#fff" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div>' +
      '<div class="wa-bubble mb-4"><b>' + esc(draft.title) + '</b><br>' + esc(draft.message) + '<br><span class="lnk">https://' + U.inviteLink(evt) + '</span></div>' +
      '<div class="list">' + CHATS.map(c => '<button class="list-item" data-action="wa-pick" data-id="' + c.id + '" aria-pressed="' + waSel.has(c.id) + '"><span class="check">' + icon('check') + '</span>' + UI.avatar({ name: c.name, hue: c.hue }, 40) + '<span class="meta"><b>' + c.name + '</b><span>' + c.sub + '</span></span></button>').join('') + '</div>' +
      '<button class="btn wa block mt-4" id="wa-send" data-action="wa-send" data-id="' + evt.id + '"' + (waSel.size ? '' : ' disabled') + '>' + (waSel.size ? 'Send to ' + U.plural(waSel.size, 'chat') : 'Pick a chat') + '</button></div>';
  }
  Actions['inv-wa'] = async el => {
    const evt = Store.event(el.dataset.id);
    if (!canShare()) return;
    UI.setLoading(el, true);
    Store.set(() => { evt.invite.template = draft.template; evt.invite.title = draft.title; evt.invite.message = draft.message; });
    await U.latency(300, 600);
    UI.setLoading(el, false);
    waSel = new Set();
    UI.sheet(waSheet(evt), { label: 'Share on WhatsApp' });
  };
  Actions['wa-pick'] = el => {
    const id = el.dataset.id;
    waSel.has(id) ? waSel.delete(id) : waSel.add(id);
    el.setAttribute('aria-pressed', waSel.has(id));
    const b = document.getElementById('wa-send');
    b.disabled = !waSel.size; b.textContent = waSel.size ? 'Send to ' + U.plural(waSel.size, 'chat') : 'Pick a chat';
  };
  Actions['wa-send'] = async el => {
    const evt = Store.event(el.dataset.id);
    if (Store.state.proto.offline) { UI.toast('You\'re offline. WhatsApp will send it when you\'re back.', { type: 'offline' }); return; }
    UI.setLoading(el, true);
    await U.latency();
    const n = waSel.size;
    Store.set(() => { evt.invite.sent += n; });
    UI.updateSheet('<div class="center stack pad"><div style="font-size:56px;animation:pop .5s var(--ease-spring)">✅</div><h2>Sent to ' + U.plural(n, 'chat') + '</h2><p class="muted">We\'ll ping you as RSVPs come in.</p><a class="btn block" href="#/event/' + evt.id + '/overview">Watch RSVPs</a></div>');
    simulateRsvps(evt.id, 4);
  };
})();
