/* Invite: design (AI-generated or uploaded), text, preview, then WhatsApp / copy / QR. Sharing closes when the event starts. */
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

  /* ---------- Invite designs (AI-generated or uploaded) ---------- */
  function designStyle(d) { return d && d.source === 'ai' && d.hue ? 'filter:hue-rotate(' + d.hue + 'deg);' : ''; }
  function designCard(d, evt, title, message, id) {
    const meta = '<p class="small bold" style="opacity:.9">' + U.fmtDateTime(evt.date) + (evt.venue ? ' · ' + esc(evt.venue.name) : ' · Venue TBA') + '</p>';
    const t = '<h2 data-p="title">' + (esc(title) || '<span style="opacity:.5">Your title</span>') + '</h2>';
    const m = '<p data-p="message">' + (esc(message) || '<span style="opacity:.5">Your message</span>') + '</p>';
    const idA = id ? ' id="' + id + '"' : '';
    if (d.source === 'upload' && d.img) {
      return '<div' + idA + '><div class="invite-card" style="padding:0;aspect-ratio:4/5;min-height:0;background:#000"><img src="' + d.img + '" alt="Your uploaded invite design" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"><span class="sticker ghost" style="position:absolute;left:12px;top:12px">Your design</span></div>' +
        '<div class="card flat mt-3"><p class="xs muted mb-2">Message sent with it</p><b data-p="title">' + (esc(title) || '<span class="faint">Your title</span>') + '</b><p class="small muted mt-2" data-p="message">' + (esc(message) || '<span class="faint">Your message</span>') + '</p></div></div>';
    }
    if (d.source === 'upload') {
      return '<div class="invite-card"' + idA + ' style="background:radial-gradient(60% 50% at 30% 25%,rgba(255,255,255,.35),transparent 70%),linear-gradient(160deg,hsl(' + d.h1 + ' 80% 55%),hsl(' + d.h2 + ' 75% 32%))"><span class="sticker ghost" style="position:absolute;left:12px;top:12px">Your design</span><div class="em" aria-hidden="true">' + d.emoji + '</div>' + t + m + meta + '</div>';
    }
    return '<div class="invite-card t-' + d.tpl + '"' + idA + ' style="' + designStyle(d) + '"><span class="sticker ghost" style="position:absolute;left:12px;top:12px">✨ AI · ' + esc(d.name) + '</span><div class="em" aria-hidden="true">' + d.emoji + '</div>' + t + m + meta +
      '<div style="margin-top:6px"><span class="sticker">RSVP & join the album →</span></div></div>';
  }
  function designMini(d) {
    if (d.source === 'upload' && d.img) return '<div class="mini" style="background:#000 url(' + d.img + ') center/cover"></div>';
    if (d.source === 'upload') return '<div class="mini" style="background:linear-gradient(160deg,hsl(' + d.h1 + ' 80% 55%),hsl(' + d.h2 + ' 75% 32%))">' + d.emoji + '</div>';
    return '<div class="mini t-' + d.tpl + '" style="' + designStyle(d) + '">' + d.emoji + '</div>';
  }
  window.InviteDesign = { card: designCard, mini: designMini };

  /** Invites can be shared until the event starts. */
  function sharingOpen(evt) { return !evt.archived && Store.status(evt) === 'upcoming'; }
  window.inviteSharingOpen = sharingOpen;

  function preview() {
    const evt = Store.event(draft.evtId);
    return designCard(evt.invite.design, evt, draft.title, draft.message, 'inv-preview');
  }

  function canShare() { return draft.title.trim() && draft.message.trim(); }

  Screens.invite = {
    title: 'Invite',
    render(p) {
      const evt = Store.event(p.id);
      if (!evt) return Screens.notFound.render({}, {});
      if (!evt.invite.design) { setTimeout(() => Router.go('/event/' + evt.id + '/invite/design', true)); return ''; }
      if (!draft || draft.evtId !== evt.id) draft = { evtId: evt.id, title: evt.invite.title, message: evt.invite.message, touched: false };
      const archived = evt.archived;
      const missing = !canShare();
      const started = !archived && !sharingOpen(evt);
      const d = evt.invite.design;
      return UI.topbar({ backHref: '#/event/' + evt.id + '/overview', title: 'Invite guests', sub: esc(evt.name) }) +
        '<div class="pad stack-lg">' +
        (archived ? '<div class="banner danger" role="alert">' + icon('alert') + '<span class="grow"><b>This invite link has expired.</b> The event was archived, so new guests can\'t join.</span><button class="btn sm secondary" data-action="inv-reactivate" data-id="' + evt.id + '">Reactivate</button></div>' : '') +
        (started ? '<div class="banner warn" role="status">' + icon('clock') + '<span class="grow"><b>Invites are closed.</b> Sharing stops once the party starts. Guests at the venue can still scan the QR to join the album.</span></div>' : '') +
        '<section><h3 class="mb-3">1. Your design</h3><div class="row"><div class="tpl" style="pointer-events:none">' + designMini(d) + '</div><div class="grow"><b>' + esc(d.source === 'ai' ? '✨ ' + d.name : 'Your uploaded design') + '</b><p class="small muted">' + (d.source === 'ai' ? 'Made with AI for this event' : 'Uploaded by you') + '</p>' +
        (started ? '' : '<a class="btn sm secondary mt-2" href="#/event/' + evt.id + '/invite/design">' + icon('edit') + 'Change design</a>') + '</div></div></section>' +
        '<section class="stack"><h3>2. Say something</h3>' +
        '<div class="field"><label for="inv-title">Title</label><input id="inv-title" class="input" maxlength="60" value="' + esc(draft.title) + '" data-input="inv-text" data-k="title"' + (draft.touched && !draft.title.trim() ? ' aria-invalid="true"' : '') + '></div>' +
        '<div class="field"><label for="inv-msg">Message</label><textarea id="inv-msg" class="textarea" maxlength="240" data-input="inv-text" data-k="message"' + (draft.touched && !draft.message.trim() ? ' aria-invalid="true"' : '') + '>' + esc(draft.message) + '</textarea></div>' +
        '</section>' +
        '<section><h3 class="mb-3">3. Preview</h3>' + preview() + '</section>' +
        '<section class="card"><p class="small bold mb-2">Or share the link yourself</p><div class="linkbox"><code>' + U.inviteLink(evt) + '</code><button class="icon-btn" data-action="ov-copy" data-id="' + evt.id + '" aria-label="Copy link"' + (archived ? ' disabled' : '') + '>' + icon('copy') + '</button><button class="icon-btn" data-action="ov-qr" data-id="' + evt.id + '" aria-label="Show QR">' + icon('qr') + '</button></div></section>' +
        '</div>' +
        '<div class="dock"><p class="error-text center' + (missing ? '' : ' hidden') + '" id="inv-missing" style="justify-content:center;margin:0 0 8px">' + icon('info') + 'Add a title and message to share</p>' +
        '<button class="btn wa block" id="inv-share" data-action="inv-wa" data-id="' + evt.id + '"' + (missing || archived || started ? ' disabled' : '') + '>' + icon('whatsapp') + 'Share on WhatsApp</button></div>';
    }
  };
  Router.add('/event/:id/invite', Screens.invite);

  Actions['inv-text'] = el => {
    draft[el.dataset.k] = el.value; draft.touched = true;
    const pv = document.querySelector('#inv-preview [data-p="' + el.dataset.k + '"]');
    if (pv) pv.innerHTML = esc(el.value) || '<span style="opacity:.5">Your ' + el.dataset.k + '</span>';
    el.setAttribute('aria-invalid', el.value.trim() ? 'false' : 'true');
    const evt = Store.event(draft.evtId);
    const ok = canShare();
    document.getElementById('inv-share').disabled = !ok || !sharingOpen(evt);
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
    if (!sharingOpen(evt)) return;
    Store.set(() => { evt.invite.title = draft.title; evt.invite.message = draft.message; });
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

  /* ---------- Choose the invite design: AI or upload ---------- */
  const AI_NAMES = { marigold: ['Marigold glow', 'Haldi sunshine', 'Genda garland'], neon: ['Neon night', 'Disco after dark', 'Midnight glow'], y2k: ['Y2K sparkle', 'Bubblegum chrome', 'Butterfly clip'], minimal: ['Minimal ivory', 'Quiet linen', 'Clean card'] };
  const THEME_TPL = { boho: 'minimal', bollywood: 'neon', y2k: 'y2k', minimal: 'minimal', 'desi-glam': 'marigold', beach: 'y2k' };
  const EMOJI_SETS = { wedding: ['💍', '🌼', '💃', '🫶'], birthday: ['🎂', '🎈', '🥳', '✨'], party: ['🪩', '🥂', '🎉', '🪔'], other: ['✨', '🎊', '🥂', '🌟'] };
  let dz = null;
  function dzFor(evt) {
    if (!dz || dz.evtId !== evt.id) dz = { evtId: evt.id, mode: 'ai', prompt: '', gen: [], round: 0, generating: false, upload: null, uploadErr: '', pick: null };
    return dz;
  }
  function generate(evt) {
    dz.round++;
    const first = THEME_TPL[evt.theme] || ({ wedding: 'marigold', birthday: 'y2k', party: 'neon' })[evt.type] || 'minimal';
    const order = [first].concat(['marigold', 'neon', 'y2k', 'minimal'].filter(t => t !== first));
    const em = EMOJI_SETS[evt.type] || EMOJI_SETS.other;
    dz.gen = order.map((tpl, i) => ({ id: 'ai_' + dz.round + '_' + i, source: 'ai', tpl, emoji: em[(i + dz.round) % em.length], name: AI_NAMES[tpl][(dz.round - 1) % 3], hue: dz.round > 1 ? ((dz.round * 37 + i * 23) % 60) - 30 : 0, prompt: dz.prompt }));
  }

  Screens.inviteDesign = {
    title: 'Invite design',
    render(p, q) {
      const evt = Store.event(p.id);
      if (!evt) return Screens.notFound.render({}, {});
      const z = dzFor(evt);
      if (q.m && !z.touchedMode) { z.mode = q.m === 'upload' ? 'upload' : 'ai'; }
      const top = UI.topbar({ backHref: '#/event/' + evt.id + '/overview', title: 'Invite design', sub: esc(evt.name) });
      if (!sharingOpen(evt)) {
        return top + UI.empty({ emoji: '⏰', title: 'Invites are closed', text: evt.archived ? 'This event is archived.' : 'The party has started, so the invite can\'t be changed or shared any more.', cta: { label: 'Back to event', href: '#/event/' + evt.id + '/overview' } });
      }
      let body;
      if (z.mode === 'ai') {
        const ph = { wedding: 'e.g. Gold and marigold, a bit royal, Udaipur vibes', birthday: 'e.g. Glittery Y2K with butterflies', party: 'e.g. Neon disco with diyas' }[evt.type] || 'e.g. Bright, fun, lots of colour';
        body = '<div class="field"><label for="dz-prompt">Describe the vibe <span class="faint">(optional)</span></label><textarea id="dz-prompt" class="textarea" style="min-height:76px" maxlength="160" placeholder="' + esc(ph) + '" data-input="dz-prompt">' + esc(z.prompt) + '</textarea>' +
          '<p class="hint">We use your event name, date' + (evt.theme ? ', ' + esc(U.themeLabel(evt.theme)) + ' theme' : '') + ' and venue.</p></div>' +
          '<button class="btn block' + (z.generating ? ' is-loading' : '') + '" data-action="dz-gen" data-id="' + evt.id + '">' + icon('sparkle') + (z.gen.length ? 'Make 4 new ones' : 'Generate 4 designs') + '</button>' +
          (z.generating ? '<div class="opt-grid mt-4" aria-busy="true" aria-label="Generating designs">' + '<div class="sk" style="aspect-ratio:4/5"></div>'.repeat(4) + '</div>'
            : z.gen.length ? '<p class="small muted mt-4 mb-2">Tap a design to preview it.</p><div class="opt-grid">' + z.gen.map(d => '<button class="tpl" style="width:auto;--mh:180px" data-action="dz-preview" data-id="' + evt.id + '" data-d="' + d.id + '" aria-label="Preview ' + esc(d.name) + '">' + designMini(d) + esc(d.name) + '</button>').join('') + '</div>'
              : '<div class="empty" style="padding:26px 10px"><div class="emoji-art" aria-hidden="true">✨</div><p>We\'ll design four invites for <b>' + esc(evt.name) + '</b>. Pick one, or make more.</p></div>');
      } else {
        body = '<label class="card center stack" for="dz-file" style="border:2px dashed var(--line);cursor:pointer;padding:28px;display:block"><div style="font-size:40px" aria-hidden="true">🖼️</div><b>Choose your invite image</b><p class="small muted">JPG or PNG, up to 10 MB. Portrait (4:5) looks best on WhatsApp.</p><span class="btn sm secondary" aria-hidden="true">' + icon('upload') + 'Browse files</span></label>' +
          '<input id="dz-file" type="file" accept="image/*" class="sr-only" data-change="dz-file" data-id="' + evt.id + '">' +
          (z.uploadErr ? '<p class="error-text" role="alert">' + icon('alert') + esc(z.uploadErr) + '</p>' : '') +
          (z.uploading ? '<div class="card mt-3"><p class="small bold">Uploading…</p><div class="progress mt-2"><i style="width:70%"></i></div></div>' : '') +
          (z.upload ? '<div class="row mt-3"><div class="tpl" style="pointer-events:none">' + designMini(z.upload) + '</div><div class="grow"><b>' + esc(z.upload.fileName || 'Sample design') + '</b><p class="small muted">Ready to preview</p><button class="btn sm mt-2" data-action="dz-preview" data-id="' + evt.id + '" data-d="upload">' + icon('eye') + 'Preview</button></div></div>' : '') +
          '<button class="btn ghost brand block mt-3" data-action="dz-sample" data-id="' + evt.id + '">No file handy? Use a sample design</button>';
      }
      return top + '<div class="pad stack-lg"><div><h1 style="font-size:26px">How should your invite look?</h1><p class="muted mt-2">Pick a design and preview it. Sharing unlocks once you choose one.</p></div>' +
        '<div class="seg" role="tablist" aria-label="Design source"><button role="tab" data-action="dz-mode" data-v="ai" aria-selected="' + (z.mode === 'ai') + '">✨ Design with AI</button><button role="tab" data-action="dz-mode" data-v="upload" aria-selected="' + (z.mode === 'upload') + '">🖼️ Upload my own</button></div>' +
        '<div>' + body + '</div></div>';
    }
  };
  Router.add('/event/:id/invite/design', Screens.inviteDesign);

  Actions['dz-mode'] = el => { dz.mode = el.dataset.v; dz.touchedMode = true; Router.refresh(); };
  Actions['dz-prompt'] = el => { dz.prompt = el.value; };
  Actions['dz-gen'] = async el => {
    if (Store.state.proto.offline) { UI.toast('You\'re offline. AI designs need a connection.', { type: 'offline' }); return; }
    const evt = Store.event(el.dataset.id);
    dz.generating = true; Router.refresh();
    await U.latency(900, 1600);
    dz.generating = false;
    if (Store.state.proto.forceFail) { Router.refresh(); UI.toast('Couldn\'t generate designs. Try again.', { type: 'error', actionLabel: 'Retry', onAction: () => { const b = document.querySelector('[data-action="dz-gen"]'); b && b.click(); } }); return; }
    generate(evt);
    Router.refresh();
  };
  function useCheck(file) {
    if (!file.type.startsWith('image/')) return 'That file isn\'t an image. Use a JPG or PNG.';
    if (/heic|heif/i.test(file.type) || /\.hei[cf]$/i.test(file.name)) return 'HEIC images don\'t open on every phone. Save it as JPG or PNG and try again.';
    if (file.size > 10 * 1024 * 1024) return 'That image is ' + (file.size / 1048576).toFixed(1) + ' MB. The limit is 10 MB.';
    return '';
  }
  Actions['dz-file'] = async el => {
    const file = el.files && el.files[0];
    if (!file) return;
    const err = useCheck(file);
    dz.uploadErr = err;
    if (err) { dz.upload = null; Router.refresh(); return; }
    dz.uploading = true; Router.refresh();
    await U.latency();
    dz.uploading = false;
    dz.upload = { source: 'upload', img: URL.createObjectURL(file), fileName: file.name, h1: 20, h2: 340, emoji: '🖼️' };
    Router.refresh();
  };
  Actions['dz-sample'] = async el => {
    const evt = Store.event(el.dataset.id);
    UI.setLoading(el, true);
    await U.latency();
    dz.uploadErr = '';
    dz.upload = { source: 'upload', sample: true, fileName: 'my-invite.jpg (sample)', h1: (evt.cover.h1 + 40) % 360, h2: evt.cover.h2, emoji: evt.cover.emoji };
    Router.refresh();
  };
  Actions['dz-preview'] = el => {
    const evt = Store.event(el.dataset.id);
    const d = el.dataset.d === 'upload' ? dz.upload : dz.gen.find(x => x.id === el.dataset.d);
    if (!d) return;
    dz.pick = d;
    UI.sheet('<div class="sheet-head"><h2>Preview</h2><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div>' +
      designCard(d, evt, evt.invite.title, evt.invite.message) +
      '<p class="small muted mt-3">This is what guests see on WhatsApp. You can edit the words on the next screen.</p>' +
      '<div class="row mt-4"><button class="btn secondary" data-action="sheet-close">Keep looking</button><button class="btn grow" data-action="dz-use" data-id="' + evt.id + '">' + icon('check') + 'Use this design</button></div>', { label: 'Invite preview' });
  };
  Actions['dz-use'] = async el => {
    const evt = Store.event(el.dataset.id);
    UI.setLoading(el, true);
    await U.latency(300, 600);
    const d = Object.assign({}, dz.pick);
    delete d.id;
    Store.set(() => { evt.invite.design = d; if (d.tpl) evt.invite.template = d.tpl; });
    UI.closeSheet('done', true);
    draft = null;
    UI.toast('Invite ready! You can share it now.', { type: 'success' });
    Router.go('/event/' + evt.id + '/overview');
  };
})();
