/* Camera-first upload: simulated camera, gallery multi-select, upload queue with progress, retry, cancel, offline queueing. */
(function () {
  const { icon } = UI;
  const esc = U.esc;
  let tray = [];          // items picked/captured but not yet uploading
  let trayEvent = null;
  let flipped = false;
  let pickSel = new Set();
  const SCENES = ['🪔', '💃', '🥂', '🎂', '🌸', '🎉'];

  function limitLeft(evt) {
    if (Store.isPaid(evt)) return Infinity;
    const used = Store.uploadsBy(evt.id, Store.viewerId());
    const inFlight = Store.state.uploads.filter(u => u.eventId === evt.id && ['uploading', 'waiting', 'queued', 'failed'].includes(u.status)).length;
    return Math.max(0, MOCK.LIMITS.uploadsPerGuest - used - inFlight - tray.length);
  }

  function limitPaywall(evt) {
    Paywall.open({ eventId: evt.id, reason: 'uploads', detail: 'Free guests can post ' + MOCK.LIMITS.uploadsPerGuest + ' photos per event. The host can upgrade so everyone posts without limits.' });
  }

  /* ---------------- Camera ---------------- */
  Screens.camera = {
    title: 'Camera',
    render(p) {
      const evt = Store.event(p.id);
      if (!evt) return Screens.notFound.render({}, {});
      if (trayEvent !== evt.id) { tray = []; trayEvent = evt.id; }
      const last = Store.state.gallery[0];
      const left = limitLeft(evt);
      return '<div class="camera" role="region" aria-label="Camera">' +
        '<div class="viewfinder"><div class="scene' + (flipped ? ' flipped' : '') + '" id="cam-scene" aria-hidden="true">' + (evt.cover.emoji || SCENES[0]) + '</div><div class="grid-lines" aria-hidden="true"></div><div class="flash" id="cam-flash"></div>' +
        '<div class="cam-top"><a class="icon-btn glass" href="#/event/' + evt.id + '/album" aria-label="Close camera">' + icon('close') + '</a>' +
        '<span class="sticker ghost">Posting to ' + esc(evt.name) + '</span>' +
        '<button class="icon-btn glass" data-action="cam-flash-toggle" aria-label="Flash">⚡</button></div>' +
        (left !== Infinity && left <= 10 ? '<div style="position:absolute;left:12px;right:12px;bottom:12px"><div class="banner warn" style="background:rgba(0,0,0,.6);color:#fff">' + icon('info') + '<span class="grow">' + (left ? U.plural(left, 'photo') + ' left on the free plan' : 'You\'ve hit the free limit') + '</span>' + (left ? '' : '<button class="btn sm sun" data-action="cam-limit" data-id="' + evt.id + '">Upgrade</button>') + '</div></div>' : '') +
        '</div>' +
        '<div class="tray" id="cam-tray" aria-live="polite">' + trayHtml(evt) + '</div>' +
        '<div class="cam-mode" aria-hidden="true"><span>VIDEO</span><span class="on">PHOTO</span><span>BOOMERANG</span></div>' +
        '<div class="cam-controls">' +
        '<button class="cam-thumb" data-action="cam-gallery" data-id="' + evt.id + '" aria-label="Pick from gallery">' + UI.photo(last, { label: 'Gallery' }) + '</button>' +
        '<button class="shutter" data-action="cam-shoot" data-id="' + evt.id + '" aria-label="Take photo"></button>' +
        '<button class="icon-btn glass" style="width:52px;height:52px" data-action="cam-flip" aria-label="Flip camera">' + icon('flip') + '</button></div></div>';
    }
  };
  function trayHtml(evt) {
    if (!tray.length) return '<p class="small" style="color:rgba(255,255,255,.7);margin:auto">Tap the shutter or pick from your gallery</p>';
    return tray.map(t => '<div class="ph" style="--h1:' + t.h1 + ';--h2:' + t.h2 + '">' + t.emoji + '</div>').join('') +
      '<button class="btn sm" style="margin-left:auto;flex:none" data-action="cam-upload" data-id="' + evt.id + '">' + icon('upload') + 'Upload ' + tray.length + '</button>';
  }
  Router.add('/event/:id/camera', Screens.camera);

  Actions['cam-flash-toggle'] = el => { el.textContent = el.textContent === '⚡' ? '🚫' : '⚡'; UI.toast(el.textContent === '⚡' ? 'Flash on' : 'Flash off', { icon: 'sun', ms: 1200 }); };
  Actions['cam-flip'] = () => {
    flipped = !flipped;
    const s = document.getElementById('cam-scene');
    if (s) { s.classList.toggle('flipped', flipped); s.textContent = flipped ? '🤳' : (Store.event(trayEvent) || {}).cover.emoji; }
  };
  Actions['cam-limit'] = el => limitPaywall(Store.event(el.dataset.id));
  Actions['cam-shoot'] = el => {
    const evt = Store.event(el.dataset.id);
    if (limitLeft(evt) <= 0) return limitPaywall(evt);
    const f = document.getElementById('cam-flash');
    f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    const h1 = Math.floor(Math.random() * 360);
    tray.push({ src: 'camera', h1, h2: (h1 + 60) % 360, emoji: flipped ? '🤳' : MOCK.EMOJI[Math.floor(Math.random() * MOCK.EMOJI.length)], kind: 'photo', ext: 'JPG', sizeMb: 3.2 });
    document.getElementById('cam-tray').innerHTML = trayHtml(evt);
  };

  /* ---------------- Gallery picker ---------------- */
  function pickerHtml(evt) {
    const left = limitLeft(evt);
    const n = pickSel.size;
    return '<div class="sheet-head"><h2>Recents</h2><span class="sticker brand" aria-live="polite">' + n + ' selected</span><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div>' +
      (left !== Infinity ? '<p class="small muted mb-3">Free plan: ' + U.plural(Math.max(0, left - n), 'more photo') + ' you can add to this event.</p>' : '') +
      '<div class="pick-grid" style="max-height:420px;overflow-y:auto;border-radius:14px">' + Store.state.gallery.map(g => {
        const idx = [...pickSel].indexOf(g.id);
        const tag = g.kind === 'video' ? '▶ ' + U.dur(g.duration) : (g.ext === 'HEIC' ? 'HEIC' : (g.sizeMb > 20 ? g.sizeMb + ' MB' : ''));
        return '<button class="pick" data-action="pick-toggle" data-id="' + g.id + '" data-ev="' + evt.id + '" aria-pressed="' + (idx > -1) + '" aria-label="' + (g.kind === 'video' ? 'Video' : 'Photo') + ' ' + g.id.slice(2) + (tag ? ', ' + tag : '') + '">' +
          '<div class="ph" style="--h1:' + g.h1 + ';--h2:' + g.h2 + '">' + g.emoji + '</div><span class="sel">' + (idx > -1 ? idx + 1 : '') + '</span>' + (tag ? '<span class="tag">' + tag + '</span>' : '') + '</button>';
      }).join('') + '</div>' +
      '<button class="btn block mt-4" id="pick-done" data-action="pick-done" data-ev="' + evt.id + '"' + (n ? '' : ' disabled') + '>' + (n ? 'Add ' + n : 'Select photos') + '</button>';
  }
  Actions['cam-gallery'] = el => {
    const evt = Store.event(el.dataset.id);
    pickSel = new Set();
    UI.sheet(pickerHtml(evt), { label: 'Pick from gallery' });
  };
  Actions['pick-toggle'] = el => {
    const evt = Store.event(el.dataset.ev);
    const id = el.dataset.id;
    if (pickSel.has(id)) pickSel.delete(id);
    else {
      if (pickSel.size >= limitLeft(evt)) {
        UI.toast('Free plan limit reached for this event', { type: 'info', actionLabel: 'Upgrade', onAction: () => { UI.closeSheet('limit', true); limitPaywall(evt); } });
        return;
      }
      pickSel.add(id);
    }
    const sc = document.querySelector('#sheet-layer .pick-grid').scrollTop;
    UI.updateSheet(pickerHtml(evt));
    const grid = document.querySelector('#sheet-layer .pick-grid'); grid.scrollTop = sc;
    const again = document.querySelector('[data-action="pick-toggle"][data-id="' + id + '"]'); again && again.focus({ preventScroll: true });
  };
  Actions['pick-done'] = el => {
    const evt = Store.event(el.dataset.ev);
    [...pickSel].forEach(id => { const g = Store.state.gallery.find(x => x.id === id); tray.push(Object.assign({ src: 'gallery' }, g)); });
    UI.closeSheet();
    const t = document.getElementById('cam-tray'); if (t) t.innerHTML = trayHtml(evt);
  };

  /* ---------------- Queue engine ---------------- */
  Actions['cam-upload'] = el => {
    const evt = Store.event(el.dataset.id);
    const fail = Store.state.proto.forceFail;
    const failAt = Math.min(4, tray.length - 1);
    const batch = 'b_' + Date.now();
    Store.set(s => {
      tray.forEach((t, i) => {
        const notes = [];
        if (t.ext === 'HEIC') notes.push('Converted from HEIC to JPG so everyone can see it');
        if (t.kind !== 'video' && t.sizeMb > 20) notes.push('Big file. Compressed from ' + t.sizeMb + ' MB to 4.1 MB');
        if (t.kind === 'video') notes.push(U.dur(t.duration) + ' video');
        s.uploads.push({
          id: U.uid('up'), batch, eventId: evt.id, h1: t.h1, h2: t.h2, emoji: t.emoji, kind: t.kind, duration: t.duration || 0,
          name: (t.kind === 'video' ? 'VID_' : 'IMG_') + (2400 + Math.floor(Math.random() * 7000)) + (t.kind === 'video' ? '.MP4' : '.JPG'),
          notes, progress: 0, status: s.proto.offline ? 'queued' : 'waiting', willFail: fail && i === failAt
        });
      });
      s.currentBatch = batch;
    });
    tray = [];
    Router.go('/event/' + evt.id + '/uploads');
  };

  const CONCURRENCY = 3;
  let celebrated = {};
  function engineTick() {
    const s = Store.state;
    if (!s || !s.uploads.length) return;
    let statusChanged = false;
    if (s.proto.offline) {
      s.uploads.forEach(u => { if (u.status === 'uploading' || u.status === 'waiting') { u.status = 'queued'; statusChanged = true; } });
    } else {
      s.uploads.forEach(u => { if (u.status === 'queued') { u.status = 'waiting'; statusChanged = true; } });
      let active = s.uploads.filter(u => u.status === 'uploading').length;
      s.uploads.forEach(u => { if (u.status === 'waiting' && active < CONCURRENCY) { u.status = 'uploading'; active++; statusChanged = true; } });
      s.uploads.forEach(u => {
        if (u.status !== 'uploading') return;
        u.progress = Math.min(100, u.progress + 4 + Math.random() * (u.kind === 'video' ? 5 : 12));
        if (u.willFail && u.progress >= 60) { u.status = 'failed'; u.willFail = false; statusChanged = true; return; }
        if (u.progress >= 100) { u.status = 'done'; statusChanged = true; finishUpload(u); return; }
        const bar = document.querySelector('[data-up="' + u.id + '"] .progress > i');
        if (bar) bar.style.width = u.progress + '%';
        const pc = document.querySelector('[data-up="' + u.id + '"] [data-pc]');
        if (pc) pc.textContent = Math.round(u.progress) + '%';
      });
    }
    if (statusChanged) {
      Store.save();
      Bus.emit('uploads-changed');
    }
  }
  function finishUpload(u) {
    const s = Store.state;
    const pid = U.uid('ph');
    s.photos[pid] = {
      id: pid, eventId: u.eventId, by: Store.viewerId(), h1: u.h1, h2: u.h2, emoji: u.emoji, kind: u.kind, duration: u.duration,
      private: s.me.defaultPrivacy === 'private', favBy: [], likes: 0, reactions: { '🔥': 0, '😂': 0, '😍': 0 }, broken: false, ts: Date.now(), sizeMb: 3.4
    };
    u.photoId = pid;
  }
  setInterval(engineTick, 160);
  Bus.on('network', online => {
    if (!online) return;
    const queued = Store.state.uploads.filter(u => u.status === 'queued').length;
    if (queued) UI.toast('Back online. Uploading ' + U.plural(queued, 'photo') + '…', { icon: 'wifi' });
  });

  /* ---------------- Upload progress screen ---------------- */
  function itemHtml(u) {
    const thumb = '<div class="thumb"><div class="ph" style="--h1:' + u.h1 + ';--h2:' + u.h2 + '">' + u.emoji + '</div>' + (u.status === 'uploading' || u.status === 'waiting' ? '<div class="shimmer-over"></div>' : '') +
      (u.kind === 'video' ? '<span class="sticker ghost" style="position:absolute;bottom:3px;right:3px;padding:0 4px;font-size:9px">▶ ' + U.dur(u.duration) + '</span>' : '') + '</div>';
    let line = '', btn = '';
    switch (u.status) {
      case 'waiting': line = 'Waiting…'; btn = cancelBtn(u); break;
      case 'uploading': line = '<span data-pc>' + Math.round(u.progress) + '%</span>' + (u.notes.length ? ' · ' + esc(u.notes[0]) : ''); btn = cancelBtn(u); break;
      case 'queued': line = 'Will upload when you\'re back online'; btn = cancelBtn(u); break;
      case 'failed': line = 'Upload failed. Check your connection and retry.'; btn = '<button class="btn sm secondary" data-action="up-retry" data-id="' + u.id + '">' + icon('refresh') + 'Retry</button>'; break;
      case 'cancelled': line = 'Cancelled'; btn = '<button class="link-btn" data-action="up-restore" data-id="' + u.id + '">Undo</button>'; break;
      case 'done': line = 'Posted' + (u.notes.length ? ' · ' + esc(u.notes[0]) : ''); btn = '<span class="text-mint" aria-hidden="true">' + icon('check', 'style="width:22px;height:22px"') + '</span>'; break;
    }
    return '<div class="up-item ' + u.status + '" data-up="' + u.id + '">' + thumb + '<div class="meta"><b>' + esc(u.name) + '</b><span>' + line + '</span>' +
      (['uploading', 'waiting', 'queued'].includes(u.status) ? '<div class="progress" role="progressbar" aria-label="Upload progress ' + esc(u.name) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(u.progress) + '"><i style="width:' + u.progress + '%"></i></div>' : '') +
      '</div>' + btn + '</div>';
  }
  function cancelBtn(u) { return '<button class="icon-btn" data-action="up-cancel" data-id="' + u.id + '" aria-label="Cancel upload of ' + esc(u.name) + '">' + icon('close') + '</button>'; }

  Screens.uploads = {
    title: 'Uploading',
    render(p) {
      const evt = Store.event(p.id);
      if (!evt) return Screens.notFound.render({}, {});
      const batch = Store.state.currentBatch;
      const items = Store.state.uploads.filter(u => u.eventId === evt.id && (!batch || u.batch === batch));
      if (!items.length) {
        return UI.topbar({ backHref: '#/event/' + evt.id + '/album', title: 'Uploads' }) + UI.empty({ emoji: '📤', title: 'Nothing uploading', text: 'Photos you add will show up here while they upload.', cta: { label: 'Open camera', href: '#/event/' + evt.id + '/camera', icon: 'camera' } });
      }
      const done = items.filter(u => u.status === 'done').length;
      const failed = items.filter(u => u.status === 'failed').length;
      const queued = items.filter(u => u.status === 'queued').length;
      const busy = items.filter(u => ['uploading', 'waiting', 'queued'].includes(u.status)).length;
      const total = items.filter(u => u.status !== 'cancelled').length;
      const finished = !busy && done > 0;
      const notes = [...new Set(items.flatMap(u => u.notes.filter(n => !/video/.test(n))))];
      let head;
      if (finished && !failed) {
        head = '<div class="card tint center" style="padding:26px"><div style="font-size:52px;animation:pop .6s var(--ease-spring)">📸</div><h1 class="mt-2">Your photos are in!</h1><p class="muted mt-2">' + U.plural(done, 'photo') + ' added to ' + esc(evt.name) + '.' + (Store.revealLocked(evt) ? ' They\'ll show for everyone at the reveal.' : '') + '</p></div>';
      } else if (finished && failed) {
        head = '<div class="card sun"><h2>' + done + ' of ' + total + ' are in</h2><p class="muted mt-2">' + U.plural(failed, 'upload') + ' didn\'t make it. Tap retry.</p></div>';
      } else {
        head = '<div class="card"><div class="row-between"><h2>' + (queued ? 'Waiting for internet' : 'Uploading…') + '</h2><span class="bold">' + done + '/' + total + '</span></div><div class="progress mt-3"><i style="width:' + (total ? done / total * 100 : 0) + '%"></i></div>' +
          (queued ? '<div class="banner warn mt-3">' + icon('wifiOff') + '<span class="grow">You\'re offline. ' + U.plural(queued, 'photo') + ' will upload when you\'re back online. Keep the app open or come back later.</span></div>' : '<p class="small muted mt-2">You can leave this screen. We\'ll keep going.</p>') + '</div>';
      }
      return UI.topbar({ backHref: '#/event/' + evt.id + '/album', title: 'Uploads', sub: esc(evt.name) }) +
        '<div class="pad stack">' + head +
        (notes.length ? '<div class="banner info">' + icon('info') + '<span class="grow">' + notes.map(esc).join('<br>') + '</span></div>' : '') +
        '<div class="card" style="padding:4px 14px">' + items.map(itemHtml).join('') + '</div>' +
        (failed > 1 ? '<button class="btn secondary block" data-action="up-retry-all">' + icon('refresh') + 'Retry all</button>' : '') +
        '</div>' +
        '<div class="dock row"><a class="btn secondary" href="#/event/' + evt.id + '/camera" aria-label="Add more photos">' + icon('plus') + '</a><a class="btn grow" href="#/event/' + evt.id + '/album">' + (finished ? 'See the album' : 'Go to album') + '</a></div>';
    },
    mount(root, p) {
      const batch = Store.state.currentBatch;
      const check = () => {
        const items = Store.state.uploads.filter(u => u.eventId === p.id && u.batch === batch);
        const busy = items.some(u => ['uploading', 'waiting', 'queued'].includes(u.status));
        const done = items.filter(u => u.status === 'done').length;
        if (!busy && done && !items.some(u => u.status === 'failed') && !celebrated[batch]) { celebrated[batch] = true; UI.confetti(); }
      };
      this._off = Bus.on('uploads-changed', () => { Router.refresh(); });
      this._off2 = Bus.on('uploads-changed', check);
      check();
    },
    unmount() { this._off && this._off(); this._off2 && this._off2(); }
  };
  Router.add('/event/:id/uploads', Screens.uploads);

  function upd(id, fn) { const u = Store.state.uploads.find(x => x.id === id); if (u) { Store.set(() => fn(u)); Bus.emit('uploads-changed'); } }
  Actions['up-cancel'] = el => upd(el.dataset.id, u => { u.status = 'cancelled'; });
  Actions['up-restore'] = el => upd(el.dataset.id, u => { u.status = Store.state.proto.offline ? 'queued' : 'waiting'; u.progress = 0; });
  Actions['up-retry'] = el => upd(el.dataset.id, u => { u.status = Store.state.proto.offline ? 'queued' : 'waiting'; u.progress = 0; });
  Actions['up-retry-all'] = () => { Store.set(s => s.uploads.forEach(u => { if (u.status === 'failed') { u.status = s.proto.offline ? 'queued' : 'waiting'; u.progress = 0; } })); Bus.emit('uploads-changed'); };
})();
