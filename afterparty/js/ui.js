/* Shared UI building blocks: icons, components, sheets, modals, toasts, confetti, action dispatch. */
(function () {
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
    album: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    chev: '<path d="M9 18l6-6-6-6"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    share: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v.01M14 21h3M21 18v3h-1"/>',
    heart: '<path d="M12 20s-7-4.4-9.2-8.6C1.2 8.2 3 4.5 6.6 4.5c2.1 0 3.5 1.2 4.4 2.6.9-1.4 2.3-2.6 4.4-2.6 3.6 0 5.4 3.7 3.8 6.9C19 15.6 12 20 12 20z"/>',
    heartFill: '<path fill="currentColor" d="M12 20s-7-4.4-9.2-8.6C1.2 8.2 3 4.5 6.6 4.5c2.1 0 3.5 1.2 4.4 2.6.9-1.4 2.3-2.6 4.4-2.6 3.6 0 5.4 3.7 3.8 6.9C19 15.6 12 20 12 20z"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 19h14"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
    more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    flip: '<path d="M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4"/><path d="M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4"/>',
    gallery: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 8"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    wifiOff: '<path d="M2 2l20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5-2.7M19 13a10 10 0 0 0-2-1.5M2 9.5a15 15 0 0 1 4.5-2.8M22 9.5a15 15 0 0 0-11-3.9"/><circle cx="12" cy="20" r="1" fill="currentColor"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 17l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.5 3.5 5.2"/>',
    gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8c-2-4-6-4-6-1.5S10 8 12 8zM12 8c2-4 6-4 6-1.5S14 8 12 8z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4a1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 1.2 14H1a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 4.6V4.5a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
    play: '<path fill="currentColor" d="M7 4.5v15l13-7.5z"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    whatsapp: '<path d="M3.5 20.5l1.3-4.3A8.5 8.5 0 1 1 8 19.3z"/><path d="M9 8.5c0 3.5 2.5 6.5 6.5 6.5l1-1.5-2-1-1 .8c-1-.4-2.2-1.6-2.6-2.6l.8-1-1-2z"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H4"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M5 20h14"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    imageOff: '<path d="M2 2l20 20"/><path d="M21 15V5a2 2 0 0 0-2-2H9M3 7v12a2 2 0 0 0 2 2h12"/><path d="m14 14-3-3-6 6"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    contacts: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7.5 17c1-2 2.5-3 4.5-3s3.5 1 4.5 3"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    chef: '<path d="M6 13a4 4 0 0 1 1-7.9A5 5 0 0 1 17 5a4 4 0 0 1 1 8v7H6z"/><path d="M6 17h12"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.3" fill="currentColor"/><circle cx="16" cy="16" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.3-1-1.6-1-2.8 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.4 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10" cy="7" r="1.2" fill="currentColor"/><circle cx="15" cy="7" r="1.2" fill="currentColor"/>',
    checklist: '<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6h9M11 12h9M11 18h9"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>',
    wifi: '<path d="M2 9.5a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M8.5 16.5a5 5 0 0 1 7 0"/><circle cx="12" cy="20" r="1" fill="currentColor"/>',
    battery: '<rect x="2" y="7" width="18" height="10" rx="2"/><rect x="4" y="9" width="12" height="6" rx="1" fill="currentColor"/><path d="M22 11v2"/>',
    signal: '<path d="M4 18v-2M9 18v-5M14 18V9M19 18V5"/>'
  };

  function icon(name, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra ? ' ' + extra : '') + '>' + (P[name] || P.info) + '</svg>';
  }

  const esc = U.esc;

  const UI = {
    icon,

    avatar(person, size) {
      const s = size || 40;
      if (!person || !person.name) return '<span class="avatar anon" style="--s:' + s + 'px" aria-hidden="true">?</span>';
      return '<span class="avatar" style="--s:' + s + 'px;--h:' + (person.hue || 20) + '" aria-hidden="true">' + esc(U.initials(person.name)) + '</span>';
    },

    photo(p, opts) {
      const o = opts || {};
      if (p.broken) {
        return '<div class="ph broken" role="img" aria-label="Photo failed to load">' + icon('imageOff') + '<span>Couldn\'t load</span></div>';
      }
      const label = o.label || ('Photo by ' + Store.person(p.by).name);
      return '<div class="ph" role="img" aria-label="' + esc(label) + '" style="--h1:' + p.h1 + ';--h2:' + p.h2 + (o.size ? ';--emoji:' + o.size + 'px' : '') + '"><span class="em">' + (p.emoji || '📸') + '</span></div>';
    },

    cover(evt, cls) {
      const c = evt.cover || { h1: 20, h2: 340, emoji: '🎉' };
      return '<div class="ph ' + (cls || '') + '" style="--h1:' + c.h1 + ';--h2:' + c.h2 + '"><span class="em">' + c.emoji + '</span></div>';
    },

    topbar(o) {
      const back = o.back === false ? '' :
        (o.backHref ? '<a class="icon-btn" href="' + o.backHref + '" aria-label="Back">' + icon('back') + '</a>'
          : '<button class="icon-btn" data-action="back" aria-label="Back">' + icon('back') + '</button>');
      return '<header class="topbar">' + back +
        '<h1 class="title">' + (o.title || '') + (o.sub ? '<small>' + o.sub + '</small>' : '') + '</h1>' +
        (o.actions || '') + '</header>';
    },

    empty(o) {
      let cta = '';
      if (o.cta) {
        cta = o.cta.href
          ? '<a class="btn" href="' + o.cta.href + '">' + (o.cta.icon ? icon(o.cta.icon) : '') + esc(o.cta.label) + '</a>'
          : '<button class="btn" data-action="' + o.cta.action + '"' + (o.cta.data || '') + '>' + (o.cta.icon ? icon(o.cta.icon) : '') + esc(o.cta.label) + '</button>';
      }
      return '<div class="empty">' + (o.art || '<div class="emoji-art" aria-hidden="true">' + (o.emoji || '✨') + '</div>') +
        '<h2>' + esc(o.title) + '</h2>' + (o.text ? '<p>' + o.text + '</p>' : '') + cta + (o.extra || '') + '</div>';
    },

    pill(rsvp) {
      const map = { going: ['going', 'Going'], maybe: ['maybe', 'Maybe'], no: ['no', 'Not going'] };
      const m = map[rsvp] || ['none', 'No reply'];
      return '<span class="pill ' + m[0] + '">' + m[1] + '</span>';
    },

    skList(n) {
      let h = '<div class="list" aria-busy="true" aria-label="Loading">';
      for (let i = 0; i < (n || 6); i++) h += '<div class="list-item"><span class="sk circle" style="width:40px;height:40px"></span><div class="meta"><div class="sk line" style="width:' + (50 + (i * 13) % 40) + '%"></div><div class="sk line mt-2" style="width:30%;height:10px"></div></div></div>';
      return h + '</div>';
    },
    skGrid(n) {
      let h = '<div class="grid" aria-busy="true" aria-label="Loading photos">';
      for (let i = 0; i < (n || 12); i++) h += '<div class="tile"><div class="sk" style="width:100%;height:100%;border-radius:0"></div></div>';
      return h + '</div>';
    },
    skCards(n) {
      let h = '<div class="stack px" aria-busy="true" aria-label="Loading">';
      for (let i = 0; i < (n || 3); i++) h += '<div class="card flat" style="padding:0;overflow:hidden"><div class="sk" style="height:128px;border-radius:0"></div><div class="pad"><div class="sk line" style="width:60%;height:18px"></div><div class="sk line mt-2" style="width:40%"></div></div></div>';
      return h + '</div>';
    },
    skScreen(title) {
      return UI.topbar({ title: title || '' }) + '<div class="pad stack"><div class="sk" style="height:140px"></div><div class="sk line" style="width:70%"></div><div class="sk line" style="width:50%"></div></div>' + UI.skList(5);
    },

    /** A QR-looking SVG. Not a scannable code: it's a mock. */
    qr(seed) {
      const n = 25; let h = 0; for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const r = () => (h = (h * 1103515245 + 12345) >>> 0) / 4294967296;
      let rects = '';
      const finder = (x, y) => '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="#000"/><rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="#000"/>';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const inF = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
        if (!inF && r() > 0.52) rects += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
      }
      return '<div class="qr" role="img" aria-label="QR code for the invite link (mock)"><svg viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" fill="#000">' + rects + finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7) + '</svg></div>';
    },

    /* ---------- Sheets ---------- */
    _sheet: null,
    sheet(html, opts) {
      const o = opts || {};
      UI.closeSheet('replace', true);
      const layer = document.getElementById('sheet-layer');
      layer.hidden = false;
      layer.innerHTML = '<div class="backdrop" data-action="sheet-dismiss"></div>' +
        '<div class="sheet ' + (o.cls || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.label || 'Sheet') + '"><div class="grabber" aria-hidden="true"></div><div class="sheet-content">' + html + '</div></div>';
      UI._sheet = { onClose: o.onClose, prevFocus: document.activeElement, dismissable: o.dismissable !== false };
      UI._focusFirst(layer.querySelector('.sheet'));
      if (o.onMount) o.onMount(layer.querySelector('.sheet'));
    },
    updateSheet(html) {
      const c = document.querySelector('#sheet-layer .sheet-content');
      if (c) { c.innerHTML = html; UI._focusFirst(c); }
    },
    sheetOpen() { return !!UI._sheet; },
    closeSheet(reason, silent) {
      const s = UI._sheet; if (!s) return;
      UI._sheet = null;
      const layer = document.getElementById('sheet-layer');
      layer.hidden = true; layer.innerHTML = '';
      if (!silent && s.onClose) s.onClose(reason || 'close');
      if (!silent && s.prevFocus && document.body.contains(s.prevFocus)) s.prevFocus.focus();
    },
    _focusFirst(root) {
      if (!root) return;
      const el = root.querySelector('[autofocus]') || root.querySelector('button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])');
      if (el) setTimeout(() => el.focus({ preventScroll: true }), 30);
    },

    /* ---------- Confirm modal ---------- */
    confirm(o) {
      return new Promise(resolve => {
        const layer = document.getElementById('modal-layer');
        const prev = document.activeElement;
        layer.hidden = false;
        layer.innerHTML = '<div class="backdrop" data-modal="no"></div><div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="mdl-t" aria-describedby="mdl-d">' +
          (o.emoji ? '<div style="font-size:40px;margin-bottom:6px" aria-hidden="true">' + o.emoji + '</div>' : '') +
          '<h2 id="mdl-t">' + esc(o.title) + '</h2><p id="mdl-d" class="muted">' + (o.text || '') + '</p>' +
          '<div class="actions"><button class="btn secondary" data-modal="no">' + esc(o.cancel || 'Cancel') + '</button>' +
          '<button class="btn ' + (o.danger ? 'danger' : '') + '" data-modal="yes" autofocus>' + esc(o.ok || 'OK') + '</button></div></div>';
        const done = v => { layer.hidden = true; layer.innerHTML = ''; document.removeEventListener('keydown', onKey, true); if (prev && document.body.contains(prev)) prev.focus(); resolve(v); };
        const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } };
        document.addEventListener('keydown', onKey, true);
        layer.onclick = e => { const b = e.target.closest('[data-modal]'); if (b) done(b.dataset.modal === 'yes'); };
        UI._focusFirst(layer.querySelector('.modal'));
      });
    },

    /* ---------- Toasts ---------- */
    toast(msg, o) {
      const opts = o || {};
      const wrap = document.getElementById('toasts');
      const el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      const ic = opts.icon || ({ success: 'check', error: 'alert', offline: 'wifiOff', info: 'info' })[opts.type] || 'sparkle';
      el.innerHTML = icon(ic) + '<span class="grow">' + msg + '</span>' + (opts.actionLabel ? '<button type="button">' + esc(opts.actionLabel) + '</button>' : '');
      if (opts.actionLabel) el.querySelector('button').onclick = () => { opts.onAction && opts.onAction(); remove(); };
      wrap.appendChild(el);
      while (wrap.children.length > 3) wrap.firstChild.remove();
      const remove = () => { el.classList.add('leaving'); setTimeout(() => el.remove(), 250); };
      setTimeout(remove, opts.ms || 2800);
    },

    /* ---------- Micro-interactions ---------- */
    shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); },

    heartBurst(container, x, y) {
      if (!container) return;
      const h = document.createElement('div');
      h.className = 'heart-burst';
      h.style.left = x + 'px'; h.style.top = y + 'px';
      h.innerHTML = icon('heartFill');
      container.appendChild(h);
      setTimeout(() => h.remove(), 950);
      if (!U.reducedMotion()) {
        ['💖', '✨', '💕'].forEach((e, i) => {
          const f = document.createElement('div');
          f.className = 'emoji-fly'; f.textContent = e;
          f.style.left = (x - 40 + i * 35) + 'px'; f.style.top = (y - 10) + 'px';
          container.appendChild(f); setTimeout(() => f.remove(), 1000);
        });
      }
    },

    emojiFly(container, x, y, emoji) {
      if (!container) return;
      const f = document.createElement('div');
      f.className = 'emoji-fly'; f.textContent = emoji;
      f.style.left = x + 'px'; f.style.top = y + 'px';
      container.appendChild(f); setTimeout(() => f.remove(), 1000);
    },

    confetti() {
      const phone = document.querySelector('.phone');
      if (U.reducedMotion()) { UI.toast('🎉 🎊 🥳', { icon: 'sparkle', ms: 1500 }); return; }
      const c = document.createElement('canvas');
      c.setAttribute('aria-hidden', 'true');
      c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:120';
      phone.appendChild(c);
      const W = c.width = phone.clientWidth * 2, Hh = c.height = phone.clientHeight * 2;
      const ctx = c.getContext('2d');
      const colors = ['#FFC93C', '#FF6B3D', '#FF5C93', '#3DDC97', '#5CC8F0', '#FFFFFF'];
      const parts = Array.from({ length: 160 }, () => ({
        x: W / 2 + (Math.random() - .5) * W * .3, y: Hh * .35, vx: (Math.random() - .5) * 26, vy: -Math.random() * 30 - 8,
        w: 10 + Math.random() * 10, h: 6 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: colors[Math.floor(Math.random() * colors.length)]
      }));
      const t0 = performance.now();
      (function frame(t) {
        const el = t - t0;
        ctx.clearRect(0, 0, W, Hh);
        parts.forEach(p => {
          p.vy += .9; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.max(0, 1 - el / 2400);
          ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
        });
        if (el < 2400) requestAnimationFrame(frame); else c.remove();
      })(t0);
    },

    longPress(el, fn, ms) {
      let t = null, sx = 0, sy = 0, fired = false;
      el.addEventListener('pointerdown', e => {
        fired = false; sx = e.clientX; sy = e.clientY;
        t = setTimeout(() => { fired = true; fn(e); }, ms || 480);
      });
      const cancel = () => { clearTimeout(t); };
      el.addEventListener('pointerup', cancel);
      el.addEventListener('pointerleave', cancel);
      el.addEventListener('pointermove', e => { if (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10) cancel(); });
      el.addEventListener('contextmenu', e => e.preventDefault());
      el.addEventListener('click', e => { if (fired) { e.preventDefault(); e.stopPropagation(); fired = false; } }, true);
    },

    setLoading(btn, on) {
      if (!btn) return;
      btn.classList.toggle('is-loading', !!on);
      btn.setAttribute('aria-busy', on ? 'true' : 'false');
    }
  };

  /* ---------- Delegated actions ----------
     Elements declare data-action="name"; screens register Actions.name = (el, event) => {...}.
     data-input / data-change / data-enter work the same way for form fields. */
  const Actions = {};
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    const fn = Actions[el.dataset.action];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('input', e => {
    const el = e.target.closest('[data-input]');
    if (el && Actions[el.dataset.input]) Actions[el.dataset.input](el, e);
  });
  document.addEventListener('change', e => {
    const el = e.target.closest('[data-change]');
    if (el && Actions[el.dataset.change]) Actions[el.dataset.change](el, e);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && UI._sheet && UI._sheet.dismissable) { UI.closeSheet('dismiss'); return; }
    if (e.key === 'Enter') {
      const el = e.target.closest('[data-enter]');
      if (el && Actions[el.dataset.enter]) { e.preventDefault(); Actions[el.dataset.enter](el, e); }
    }
  });

  Actions['sheet-dismiss'] = () => { if (UI._sheet && UI._sheet.dismissable) UI.closeSheet('dismiss'); };
  Actions['sheet-close'] = () => UI.closeSheet('close');
  Actions.back = () => { if (history.length > 1) history.back(); else location.hash = '#/home'; };

  window.UI = UI;
  window.Actions = Actions;
})();
