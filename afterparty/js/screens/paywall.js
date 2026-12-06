/* Paywall sheet, mock checkout (UPI / card), success / failure / pending / cancel. Also the full pricing page. */
(function () {
  const { icon } = UI;
  const esc = U.esc;
  const REASONS = {
    originals: ['Get the originals 📸', 'Full-resolution downloads are part of every pass.'],
    watermark: ['Lose the watermark 🎬', 'Export full-length reels with no watermark.'],
    guests: ['Room for everyone 💌', 'The free plan fits ' + MOCK.LIMITS.guests + ' guests per event.'],
    uploads: ['Keep the photos coming 📷', 'The free plan allows ' + MOCK.LIMITS.uploadsPerGuest + ' photos per guest.'],
    planner: ['Planner Pro 🗂️', 'Run every client event from one dashboard.'],
    general: ['Upgrade your party ✨', 'Originals, no watermark, bigger guest lists and photobooks.']
  };
  let C = null; // checkout context

  function plansHtml() {
    return '<div class="stack" role="radiogroup" aria-label="Choose a plan">' + MOCK.PLANS.map(p => '<button class="plan-card" role="radio" aria-pressed="' + (C.plan === p.id) + '" aria-checked="' + (C.plan === p.id) + '" data-action="pw-plan" data-v="' + p.id + '">' +
      (p.popular ? '<span class="sticker hot tilt">Most loved</span>' : '') +
      '<div class="row-between"><b class="display" style="font-size:18px">' + p.emoji + ' ' + p.name + '</b><span class="price">' + U.money(p.price) + ' <small>' + p.per + '</small></span></div>' +
      '<ul>' + p.features.map(f => '<li>' + icon('check') + esc(f) + '</li>').join('') + '</ul></button>').join('') + '</div>';
  }

  function stepPlans() {
    const [t, sub] = REASONS[C.reason] || REASONS.general;
    const plan = MOCK.PLANS.find(p => p.id === C.plan);
    return '<div class="sheet-head"><h2>' + t + '</h2><button class="icon-btn" data-action="pw-cancel" aria-label="Close">' + icon('close') + '</button></div>' +
      '<p class="muted mb-3">' + esc(C.detail || sub) + '</p>' + plansHtml() +
      '<button class="btn block mt-4" data-action="pw-continue">Continue · ' + U.money(plan.price) + '</button>' +
      (C.alt ? '<button class="btn ghost block mt-2" data-action="pw-alt">' + esc(C.alt.label) + '</button>' : '<button class="btn ghost block mt-2" data-action="pw-cancel">Not now</button>');
  }

  function stepCheckout() {
    const plan = MOCK.PLANS.find(p => p.id === C.plan);
    const evt = Store.event(C.eventId);
    return '<div class="sheet-head"><button class="icon-btn" data-action="pw-back" aria-label="Back to plans">' + icon('back') + '</button><h2>Checkout</h2><button class="icon-btn" data-action="pw-cancel" aria-label="Cancel checkout">' + icon('close') + '</button></div>' +
      '<div class="card flat row-between mb-4"><div><b>' + plan.emoji + ' ' + plan.name + '</b><p class="small muted">' + (evt && plan.id !== 'planner' ? 'For ' + esc(evt.name) : 'Billed monthly · cancel anytime') + '</p></div><b class="display" style="font-size:20px">' + U.money(plan.price) + '</b></div>' +
      '<div class="stack" role="radiogroup" aria-label="Payment method">' +
      '<button class="pay-opt" role="radio" aria-checked="' + (C.method === 'upi') + '" data-action="pw-method" data-v="upi"><span class="radio"></span><span class="logo">UPI</span><span class="grow"><b>UPI</b><br><span class="small muted">GPay, PhonePe, Paytm</span></span></button>' +
      (C.method === 'upi' ? '<div class="field"><label for="upi-id">UPI ID</label><input id="upi-id" class="input" value="riya@okaxis" autocomplete="off"></div>' : '') +
      '<button class="pay-opt" role="radio" aria-checked="' + (C.method === 'card') + '" data-action="pw-method" data-v="card"><span class="radio"></span><span class="logo">💳</span><span class="grow"><b>Card</b><br><span class="small muted">Visa, Mastercard, RuPay</span></span></button>' +
      (C.method === 'card' ? '<div class="field"><label for="cc-num">Card number</label><input id="cc-num" class="input" inputmode="numeric" value="4111 1111 1111 1111"></div><div class="row"><div class="field grow"><label for="cc-exp">Expiry</label><input id="cc-exp" class="input" value="08/29"></div><div class="field grow"><label for="cc-cvv">CVV</label><input id="cc-cvv" class="input" inputmode="numeric" value="123" type="password"></div></div>' : '') +
      '</div><p class="xs faint mt-3 row" style="gap:6px">' + icon('lock', 'style="width:14px;height:14px"') + 'Prototype only. No real payment is taken.</p>' +
      '<button class="btn block mt-3" data-action="pw-pay">Pay ' + U.money(plan.price) + '</button>';
  }

  function stepProcessing(text) {
    return '<div class="center stack pad"><div class="lock-ring" style="width:84px;height:84px;margin:0 auto;border-radius:50%;padding:4px;background:var(--ring);animation:ring-spin 1.2s linear infinite"><div style="width:100%;height:100%;border-radius:50%;background:var(--surface);display:grid;place-items:center;font-size:30px">' + (C.method === 'upi' ? '📲' : '💳') + '</div></div>' +
      '<h2>' + text + '</h2><p class="muted">' + (C.method === 'upi' ? 'Approve the request in your UPI app.' : 'Talking to your bank.') + ' Don\'t close the app.</p>' +
      '<button class="btn ghost" data-action="pw-cancel">Cancel payment</button></div>';
  }

  const Paywall = {
    /** opts: { eventId, reason, detail?, onSuccess?, alt?: {label, run} } */
    open(opts) {
      const evt = Store.event(opts.eventId);
      const rec = opts.reason === 'planner' ? 'planner' : (evt && evt.type === 'wedding' ? 'wedding' : (opts.reason === 'guests' ? 'wedding' : 'party'));
      C = Object.assign({ plan: rec, method: 'upi', step: 'plans', paying: false }, opts);
      UI.sheet(stepPlans(), { label: 'Upgrade', onClose: r => { if (r === 'dismiss') cancel(); } });
    }
  };
  window.Paywall = Paywall;

  function cancel() {
    const was = C && (C.step === 'checkout' || C.paying);
    if (C) C.cancelled = true;
    UI.closeSheet('x', true);
    if (was) UI.toast('Checkout cancelled. ' + (C && C.plan === 'planner' ? 'Nothing was charged.' : 'This event stays on the Free plan.'), { type: 'info', ms: 3400 });
  }

  Actions['pw-plan'] = el => { C.plan = el.dataset.v; UI.updateSheet(stepPlans()); const b = document.querySelector('[data-action="pw-plan"][data-v="' + C.plan + '"]'); b && b.focus(); };
  Actions['pw-continue'] = () => { C.step = 'checkout'; UI.updateSheet(stepCheckout()); };
  Actions['pw-back'] = () => { C.step = 'plans'; UI.updateSheet(stepPlans()); };
  Actions['pw-method'] = el => { C.method = el.dataset.v; UI.updateSheet(stepCheckout()); };
  Actions['pw-cancel'] = () => cancel();
  Actions['pw-alt'] = () => { const run = C.alt.run; UI.closeSheet('alt', true); run(); };

  Actions['pw-pay'] = async () => {
    if (Store.state.proto.offline) { UI.toast('You\'re offline. Connect to pay.', { type: 'offline' }); return; }
    C.paying = true; C.cancelled = false;
    const ctx = C;
    UI.updateSheet(stepProcessing(C.method === 'upi' ? 'Waiting for UPI approval…' : 'Processing payment…'));
    await U.latency(900, 1500);
    if (ctx.cancelled || C !== ctx) return;
    const outcome = Store.state.proto.payOutcome;
    if (outcome === 'fail') {
      C.paying = false;
      UI.updateSheet('<div class="center stack pad"><div style="font-size:48px">😬</div><h2>Payment didn\'t go through</h2><p class="muted">Your bank declined it or the request timed out. You haven\'t been charged.</p>' +
        '<button class="btn block" data-action="pw-pay">' + icon('refresh') + 'Try again</button><button class="btn secondary block" data-action="pw-continue">Use another method</button><button class="btn ghost block" data-action="pw-cancel">Cancel</button></div>');
      return;
    }
    if (outcome === 'pending') {
      UI.updateSheet('<div class="center stack pad"><div style="font-size:48px;animation:pulse 1.2s infinite">⏳</div><h2>Payment pending</h2><p class="muted">Your bank hasn\'t confirmed yet. This usually takes a few seconds. We\'ll unlock everything the moment it clears.</p><p class="small faint">You can close this. We\'ll notify you.</p><button class="btn secondary block" data-action="pw-pending-close">Close</button></div>');
      setTimeout(() => { if (!ctx.cancelled) succeed(ctx); }, 4000);
      return;
    }
    succeed(ctx);
  };
  Actions['pw-pending-close'] = () => { C.background = true; UI.closeSheet('x', true); UI.toast('Payment pending. We\'ll let you know.', { icon: 'clock' }); };

  function succeed(ctx) {
    const plan = MOCK.PLANS.find(p => p.id === ctx.plan);
    Store.set(s => {
      if (ctx.plan === 'planner') { s.planner = { status: 'active', daysLeft: 30 }; }
      const evt = s.events[ctx.eventId];
      if (evt) evt.plan = ctx.plan === 'planner' ? 'wedding' : ctx.plan;
    });
    ctx.paying = false;
    UI.confetti();
    if (ctx.background || !UI.sheetOpen()) {
      UI.toast('Payment confirmed! ' + plan.name + ' is active 🎉', { type: 'success', ms: 4000 });
      ctx.onSuccess ? ctx.onSuccess() : Router.refresh();
      return;
    }
    UI.updateSheet('<div class="center stack pad"><div style="font-size:60px;animation:pop .6s var(--ease-spring)">🎉</div><h2>You\'re on ' + plan.name + '!</h2><p class="muted">' + plan.features.slice(0, 3).join(' · ') + '</p><button class="btn block" data-action="pw-done">' + (ctx.onSuccess ? ({ originals: 'Download the original', watermark: 'Back to my reel', guests: 'Add the guests' })[ctx.reason] || 'Continue' : 'Done') + '</button></div>');
  }
  Actions['pw-done'] = () => {
    const ctx = C;
    UI.closeSheet('done', true);
    if (ctx.onSuccess) ctx.onSuccess(); else Router.refresh();
  };

  /* ---------- Pricing page ---------- */
  Screens.pricing = {
    nav: 'profile', title: 'Pricing',
    render(p, q) {
      const evtId = q.event || Store.currentEventId();
      const evt = Store.event(evtId);
      return UI.topbar({ title: 'Plans & pricing', sub: evt ? 'For ' + esc(evt.name) : '' }) +
        '<div class="pad stack"><div class="card"><div class="row-between"><div><b>Free</b><p class="small muted">' + MOCK.LIMITS.guests + ' guests · ' + MOCK.LIMITS.uploadsPerGuest + ' photos per guest · compressed downloads · watermarked 15-sec reel</p></div><span class="price display bold">₹0</span></div>' +
        (evt ? '<p class="small mt-2">' + (Store.isPaid(evt) ? '<span class="pill going">This event is on ' + ({ party: 'Party Pass', wedding: 'Wedding Pass', planner: 'Planner Pro' })[evt.plan] + '</span>' : '<span class="pill none">This event is on Free</span>') + '</p>' : '') + '</div>' +
        MOCK.PLANS.map(pl => '<div class="plan-card">' + (pl.popular ? '<span class="sticker hot tilt">Most loved</span>' : '') + '<div class="row-between"><b class="display" style="font-size:18px">' + pl.emoji + ' ' + pl.name + '</b><span class="price">' + U.money(pl.price) + ' <small>' + pl.per + '</small></span></div><ul>' + pl.features.map(f => '<li>' + icon('check') + esc(f) + '</li>').join('') + '</ul>' +
          '<button class="btn sm block mt-3" data-action="pr-buy" data-v="' + pl.id + '" data-ev="' + (evt ? evt.id : '') + '">Choose ' + pl.name + '</button></div>').join('') +
        '<div class="card tint row"><span style="font-size:30px">📖</span><div class="grow"><b>Printed photobook</b><p class="small muted">Pick 40 favourites, we print and ship. From ₹1,999 (₹999 off with Wedding Pass).</p></div></div></div>';
    }
  };
  Actions['pr-buy'] = el => {
    Paywall.open({ eventId: el.dataset.ev, reason: el.dataset.v === 'planner' ? 'planner' : 'general' });
    C.plan = el.dataset.v; C.step = 'checkout'; UI.updateSheet(stepCheckout());
  };
  Router.add('/pricing', Screens.pricing);
})();
