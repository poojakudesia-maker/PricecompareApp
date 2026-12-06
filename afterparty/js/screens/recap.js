/* Recap summary (tab) and the reel generator. */
(function () {
  const { icon } = UI;
  const esc = U.esc;
  const Tabs = window.Tabs;

  Tabs.recap = {
    render(evt) {
      const v = Store.viewerId();
      if (Store.revealLocked(evt)) {
        return UI.empty({ emoji: '🔒', title: 'Recap unlocks at the reveal', text: 'We\'ll build it the moment the album opens on ' + U.fmtDateTime(evt.reveal.at) + '.' });
      }
      const photos = Store.visiblePhotos(evt.id, 'all');
      const all = Store.allPhotos(evt.id);
      const videos = all.filter(p => p.kind === 'video').length;
      const by = {};
      all.forEach(p => { by[p.by] = (by[p.by] || 0) + 1; });
      const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const mine = Store.visiblePhotos(evt.id, 'mine');
      const favs = all.reduce((n, p) => n + p.likes + p.favBy.length, 0);
      if (!all.length) {
        return UI.empty({ emoji: '🎞️', title: 'Nothing to recap yet', text: 'Once photos land in the album, we\'ll pull together the highlights and a reel.', cta: { label: 'Add the first photo', href: '#/event/' + evt.id + '/camera', icon: 'camera' } });
      }
      return '<div class="pad stack">' +
        '<div class="card" style="background:linear-gradient(160deg,hsl(' + evt.cover.h1 + ' 80% 55%),hsl(' + evt.cover.h2 + ' 75% 30%));color:#fff;border:0;padding:22px">' +
        '<span class="sticker tilt">Recap ✨</span><h1 class="mt-3" style="font-size:30px">' + esc(evt.name) + '</h1><p style="opacity:.9" class="mt-2">' + U.fmtDate(evt.date) + '</p>' +
        '<div class="row mt-4" style="gap:8px">' +
        [[all.length - videos, 'photos'], [videos, 'videos'], [Object.keys(by).length, 'guests posted'], [favs, 'hearts']].map(([n, l]) => '<div class="stat" style="background:rgba(0,0,0,.25);color:#fff"><b>' + n + '</b><span style="color:#fff;opacity:.85">' + l + '</span></div>').join('') + '</div></div>' +
        '<div class="card"><h3 class="mb-3">Top photographers 🏆</h3>' + top.map(([id, n], i) => '<div class="row" style="padding:6px 0"><span style="font-size:22px;width:28px">' + ['🥇', '🥈', '🥉'][i] + '</span>' + UI.avatar(Store.person(id), 36) + '<b class="grow">' + esc(id === v ? 'You' : Store.person(id).name) + '</b><span class="muted small">' + U.plural(n, 'photo') + '</span></div>').join('') + '</div>' +
        '<div class="card"><div class="row-between mb-3"><h3>Photos you took</h3><span class="muted small">' + mine.length + '</span></div>' +
        (mine.length ? '<div class="grid" style="border-radius:12px;overflow:hidden">' + mine.slice(0, 6).map(p => '<a class="tile" href="#/event/' + evt.id + '/photo/' + p.id + '?f=mine">' + UI.photo(p) + '</a>').join('') + '</div>' : '<p class="muted small">You haven\'t posted any. There\'s still time!</p>') + '</div>' +
        '<div class="card row" aria-disabled="true" style="opacity:.75"><span style="font-size:30px">🧑‍🤝‍🧑</span><div class="grow"><b>Tagged in</b><p class="small muted">Find every photo you\'re in, automatically.</p></div><span class="sticker">Coming soon</span></div>' +
        '<a class="card card-link row tint" href="#/event/' + evt.id + '/reel"><span style="font-size:34px">🎬</span><div class="grow"><b>Make a reel</b><p class="small muted">9:16, beat-synced, with hashtags. Ready for Instagram.</p></div>' + icon('chev') + '</a>' +
        '</div>';
    }
  };

  /* ---------------- Reel generator ---------------- */
  const LAYOUTS = [
    { id: 'flash', name: 'Beat cuts', emoji: '⚡' },
    { id: 'zoom', name: 'Slow zoom', emoji: '🔍' },
    { id: 'slide', name: 'Swipe', emoji: '👉' },
    { id: 'split', name: 'Split reveal', emoji: '🪟' }
  ];
  let R = null;
  let frameTimer = null;

  function initReel(evt) {
    if (R && R.evtId === evt.id) return;
    const tags = MOCK.HASHTAGS[evt.type] || MOCK.HASHTAGS.other;
    R = { evtId: evt.id, layout: 'flash', music: 'm1', tags: tags.map((t, i) => ({ t, on: i < 4 })), custom: '' };
  }

  Screens.reel = {
    title: 'Reel',
    render(p) {
      const evt = Store.event(p.id);
      if (!evt) return Screens.notFound.render({}, {});
      initReel(evt);
      const photos = Store.visiblePhotos(evt.id, 'all').filter(x => !x.broken);
      const paid = Store.isPaid(evt);
      const top = UI.topbar({ backHref: '#/event/' + evt.id + '/recap', title: 'Make a reel', sub: esc(evt.name) });
      if (Store.revealLocked(evt)) return top + UI.empty({ emoji: '🔒', title: 'Reels unlock at the reveal', text: 'Come back on ' + U.fmtDateTime(evt.reveal.at) + '.' });
      if (!photos.length) return top + UI.empty({ emoji: '🎬', title: 'No photos to make a reel', text: 'A reel needs at least one photo. Add some, then come back.', cta: { label: 'Add photos', href: '#/event/' + evt.id + '/camera', icon: 'camera' } });
      const frames = photos.slice(0, 12);
      const secs = Math.min(paid ? 60 : 15, Math.max(3, Math.round(photos.length * 1.2)));
      const music = MOCK.MUSIC.find(m => m.id === R.music);
      return top + '<div class="pad stack-lg">' +
        (photos.length < 5 ? '<div class="banner warn" role="status">' + icon('alert') + '<span class="grow">Only ' + U.plural(photos.length, 'photo') + '. Your reel will be short (about ' + secs + ' sec). Add more for a better one.</span></div>' : '') +
        '<div class="reel-wrap"><div class="reel l-' + R.layout + '" id="reel" role="img" aria-label="Reel preview, 9 by 16">' +
        frames.map((ph, i) => '<div class="frame' + (i === 0 ? ' on' : '') + '">' + UI.photo(ph, { size: 70 }) + '</div>').join('') +
        '<div class="beat" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
        (!paid ? '<span class="wm">afterparty.app</span>' : '') +
        '<div class="cap">' + esc(evt.name) + '<div style="font-size:11px;font-family:var(--font-body);font-weight:600;opacity:.9">♪ ' + esc(music.title) + '</div></div></div>' +
        '<p class="small muted mt-2">' + secs + ' sec · 9:16 · ' + music.bpm + ' BPM' + (paid ? '' : ' · watermark') + '</p>' +
        (!paid ? '<button class="btn sm ghost brand" data-action="reel-wm" data-id="' + evt.id + '">' + icon('crown') + 'Remove watermark</button>' : '') + '</div>' +
        '<section><h3 class="mb-3">Layout</h3><div class="chips scroll" role="group" aria-label="Layout">' + LAYOUTS.map(l => '<button class="layout-opt" data-action="reel-layout" data-v="' + l.id + '" aria-pressed="' + (R.layout === l.id) + '"><span class="mini">' + l.emoji + '</span>' + l.name + '</button>').join('') + '</div></section>' +
        '<section><h3 class="mb-3">Music</h3><div class="stack" role="radiogroup" aria-label="Music">' + MOCK.MUSIC.map(m => '<button class="pay-opt" role="radio" aria-checked="' + (R.music === m.id) + '" data-action="reel-music" data-v="' + m.id + '"><span class="radio"></span><span class="grow"><b>' + esc(m.title) + '</b><br><span class="small muted">' + esc(m.artist) + ' · ' + m.bpm + ' BPM</span></span>' + icon('music', 'style="width:20px;height:20px"') + '</button>').join('') + '</div></section>' +
        '<section><h3 class="mb-2">Hashtags</h3><p class="small muted mb-3">Tap to add or remove. They\'ll be copied with your reel.</p><div class="chips" id="tag-chips">' + tagChips() + '</div>' +
        '<div class="row mt-3"><input class="input grow" id="tag-in" placeholder="#AddYourOwn" aria-label="Add a hashtag" data-enter="reel-tag-add"><button class="btn secondary sm" data-action="reel-tag-add">Add</button></div></section>' +
        '</div><div class="dock"><button class="btn block" data-action="reel-export" data-id="' + evt.id + '">' + icon('sparkle') + 'Export reel</button></div>';
    },
    mount() {
      let i = 0;
      clearInterval(frameTimer);
      frameTimer = setInterval(() => {
        const frames = document.querySelectorAll('#reel .frame');
        if (!frames.length) return clearInterval(frameTimer);
        frames[i % frames.length].classList.remove('on');
        i++;
        frames[i % frames.length].classList.add('on');
      }, U.reducedMotion() ? 2500 : 900);
    },
    unmount() { clearInterval(frameTimer); }
  };
  Router.add('/event/:id/reel', Screens.reel);

  function tagChips() { return R.tags.map((t, i) => '<button class="chip" data-action="reel-tag" data-i="' + i + '" aria-pressed="' + t.on + '">' + esc(t.t) + (t.on ? ' <span class="x" aria-hidden="true">✕</span>' : ' <span class="x" aria-hidden="true">+</span>') + '</button>').join(''); }
  Actions['reel-layout'] = el => { R.layout = el.dataset.v; Router.refresh(); };
  Actions['reel-music'] = el => { R.music = el.dataset.v; Router.refresh(); UI.toast('♪ Previewing ' + MOCK.MUSIC.find(m => m.id === R.music).title + ' (mock)', { icon: 'music', ms: 1500 }); };
  Actions['reel-tag'] = el => { const t = R.tags[+el.dataset.i]; t.on = !t.on; document.getElementById('tag-chips').innerHTML = tagChips(); document.querySelector('[data-action="reel-tag"][data-i="' + el.dataset.i + '"]').focus(); };
  Actions['reel-tag-add'] = () => {
    const inp = document.getElementById('tag-in');
    let v = (inp.value || '').trim().replace(/\s+/g, '');
    if (!v) return;
    if (v[0] !== '#') v = '#' + v;
    if (!R.tags.find(t => t.t.toLowerCase() === v.toLowerCase())) R.tags.push({ t: v, on: true });
    inp.value = '';
    document.getElementById('tag-chips').innerHTML = tagChips();
  };
  Actions['reel-wm'] = el => Paywall.open({ eventId: el.dataset.id, reason: 'watermark', onSuccess: () => Router.refresh() });

  Actions['reel-export'] = el => {
    const evt = Store.event(el.dataset.id);
    runExport(evt);
  };
  async function runExport(evt) {
    const steps = ['Picking the best shots…', 'Syncing cuts to the beat…', 'Rendering 9:16…', 'Adding the finishing touches…'];
    const paid = Store.isPaid(evt);
    UI.sheet('<div class="stack pad center"><div style="font-size:44px" aria-hidden="true">🎬</div><h2 id="ex-step">' + steps[0] + '</h2><div class="progress" role="progressbar" aria-label="Export progress" aria-valuemin="0" aria-valuemax="100"><i id="ex-bar"></i></div><p class="small muted" id="ex-pc">0%</p><button class="btn ghost" data-action="sheet-close">Cancel</button></div>',
      { label: 'Exporting reel', onClose: r => { if (r !== 'done') exportCancelled = true; } });
    exportCancelled = false;
    const fail = Store.state.proto.forceFail || Store.state.proto.offline;
    for (let p = 0; p <= 100; p += 4) {
      await U.wait(70);
      if (exportCancelled) { UI.toast('Export cancelled'); return; }
      const bar = document.getElementById('ex-bar'); if (!bar) return;
      bar.style.width = p + '%';
      document.getElementById('ex-pc').textContent = p + '%';
      document.getElementById('ex-step').textContent = steps[Math.min(3, Math.floor(p / 26))];
      if (fail && p >= 64) {
        UI.updateSheet('<div class="stack pad center"><div style="font-size:44px">😵</div><h2>Export failed</h2><p class="muted">' + (Store.state.proto.offline ? 'You\'re offline. Reels render on our servers, so you\'ll need a connection.' : 'Something went wrong while rendering. Your settings are saved.') + '</p><button class="btn block" data-action="reel-retry" data-id="' + evt.id + '">' + icon('refresh') + 'Try again</button><button class="btn ghost block" data-action="sheet-close">Close</button></div>');
        return;
      }
    }
    const tags = R.tags.filter(t => t.on).map(t => t.t).join(' ');
    UI.updateSheet('<div class="stack pad center"><div style="font-size:52px;animation:pop .6s var(--ease-spring)">🎉</div><h2>Your reel is ready</h2><p class="muted">Saved to your phone' + (paid ? '.' : ' with a small watermark. Free reels are capped at 15 sec.') + '</p>' +
      '<div class="card flat small" style="text-align:left">' + esc(tags || 'No hashtags selected') + '</div>' +
      '<button class="btn block" data-action="reel-share">' + icon('share') + 'Share to Instagram</button>' +
      '<button class="btn secondary block" data-action="reel-copy-tags">' + icon('copy') + 'Copy hashtags</button>' +
      (!paid ? '<button class="btn ghost brand block" data-action="reel-wm" data-id="' + evt.id + '">' + icon('crown') + 'Remove watermark & get full length</button>' : '') + '</div>');
    UI.confetti();
  }
  let exportCancelled = false;
  Actions['reel-retry'] = el => runExport(Store.event(el.dataset.id));
  Actions['reel-share'] = () => { UI.closeSheet('done'); UI.toast('Opening Instagram… (mock)', { icon: 'share' }); };
  Actions['reel-copy-tags'] = () => UI.toast('Hashtags copied', { type: 'success', icon: 'copy' });
})();
