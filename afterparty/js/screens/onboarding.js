/* Splash, onboarding cards, phone + OTP login (also usable inline inside a sheet). */
(function () {
  const { icon } = UI;
  const esc = U.esc;
  const VALID_OTP = '123456';
  const EXPIRED_OTP = '000000';
  const MAX_TRIES = 5;

  /* ---------------- Splash ---------------- */
  let splashTimer = null;
  Screens.splash = {
    public: true, title: 'Welcome',
    render() {
      return '<div class="splash"><div class="center"><div class="logo">after<span>party</span></div><p class="muted mt-2">Every guest\'s photos. One album.</p></div></div>';
    },
    mount() {
      splashTimer = setTimeout(() => {
        const s = Store.state;
        Router.go(s.session.loggedIn ? '/home' : (s.onboarded ? '/login' : '/welcome'), true);
      }, 1100);
    },
    unmount() { clearTimeout(splashTimer); }
  };
  Router.add('/', Screens.splash);

  /* ---------------- Onboarding ---------------- */
  const CARDS = [
    { title: 'Plan the party', text: 'Menu, games, decor and a to-do list that actually gets done.', bg: 'linear-gradient(160deg,#FF6B3D,#B3261E)', art: ['🎉', '🥂', '🪩', '📝'] },
    { title: 'Invite in one tap', text: 'Send a WhatsApp link or flash a QR. Guests are in within seconds.', bg: 'linear-gradient(160deg,#25D366,#0B6E46)', art: ['💬', '📲', '🔗', '✨'] },
    { title: 'Collect every memory', text: 'Everyone\'s photos land in one shared album. Then we make the reel.', bg: 'linear-gradient(160deg,#FF5C93,#7A1F5C)', art: ['📸', '💖', '🎬', '🌟'] }
  ];
  let onbIndex = 0;

  function onbArt(c, i) {
    const pos = [['18%', '18%', '64px'], ['68%', '14%', '44px'], ['14%', '68%', '40px'], ['66%', '64%', '58px']];
    return '<div class="art" style="background:' + c.bg + '" aria-hidden="true">' +
      c.art.map((e, k) => '<span class="float" style="left:' + pos[k][0] + ';top:' + pos[k][1] + ';font-size:' + pos[k][2] + ';animation-delay:' + (k * .4) + 's">' + e + '</span>').join('') +
      '<div style="position:absolute;bottom:18px;left:18px" class="sticker tilt">' + ['Step 1', 'Step 2', 'Step 3'][i] + '</div></div>';
  }

  Screens.welcome = {
    public: true, title: 'Welcome',
    render() {
      onbIndex = 0;
      return '<div class="onb">' +
        '<div class="row-between px" style="padding-top:8px"><span class="brandmark">after<span>party</span></span><button class="btn ghost sm" data-action="onb-skip">Skip</button></div>' +
        '<div class="onb-track" id="onb-track" aria-roledescription="carousel">' +
        CARDS.map((c, i) => '<section class="onb-card" aria-roledescription="slide" aria-label="' + (i + 1) + ' of 3">' + onbArt(c, i) + '<h1>' + c.title + '</h1><p>' + c.text + '</p></section>').join('') +
        '</div>' +
        '<div class="dots" role="tablist" aria-label="Choose slide">' + CARDS.map((c, i) => '<button role="tab" data-action="onb-dot" data-i="' + i + '" aria-label="Slide ' + (i + 1) + '"' + (i === 0 ? ' aria-current="true"' : '') + '></button>').join('') + '</div>' +
        '<div class="dock"><button class="btn block" id="onb-next" data-action="onb-next">Next</button></div></div>';
    },
    mount(root) {
      const track = root.querySelector('#onb-track');
      track.addEventListener('scroll', () => {
        const i = Math.round(track.scrollLeft / track.clientWidth);
        if (i !== onbIndex) { onbIndex = i; syncOnb(root); }
      }, { passive: true });
      track.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') goOnb(Math.min(2, onbIndex + 1));
        if (e.key === 'ArrowLeft') goOnb(Math.max(0, onbIndex - 1));
      });
    }
  };
  function syncOnb(root) {
    root.querySelectorAll('.dots button').forEach((b, i) => b.setAttribute('aria-current', i === onbIndex ? 'true' : 'false'));
    const btn = root.querySelector('#onb-next');
    btn.textContent = onbIndex === 2 ? 'Get started' : 'Next';
  }
  function goOnb(i) {
    const track = document.getElementById('onb-track');
    if (!track) return;
    onbIndex = i;
    track.scrollTo({ left: i * track.clientWidth, behavior: U.reducedMotion() ? 'auto' : 'smooth' });
    syncOnb(document.getElementById('screen'));
  }
  Actions['onb-dot'] = el => goOnb(+el.dataset.i);
  Actions['onb-next'] = () => { if (onbIndex < 2) goOnb(onbIndex + 1); else finishOnb(); };
  Actions['onb-skip'] = () => finishOnb();
  function finishOnb() { Store.set(s => { s.onboarded = true; }); Router.go('/login'); }
  Router.add('/welcome', Screens.welcome);

  /* ---------------- Login component ---------------- */
  const L = {
    step: 'phone', cc: '+91', phone: '', error: '', otp: ['', '', '', '', '', ''], otpError: '',
    tries: 0, lockedUntil: 0, resendAt: 0, busy: false, mode: 'screen', context: null, onSuccess: null
  };
  function resetLogin(mode) {
    Object.assign(L, { step: 'phone', phone: '', error: '', otp: ['', '', '', '', '', ''], otpError: '', tries: 0, lockedUntil: 0, resendAt: 0, busy: false, mode: mode || 'screen' });
  }

  function fmtPhone() {
    const p = L.phone;
    return L.cc + ' ' + (p.length === 10 ? p.slice(0, 5) + ' ' + p.slice(5) : p);
  }

  function phoneView() {
    const ctx = L.context ? '<div class="banner info mb-3">' + icon('sparkle') + '<span class="grow">Log in to RSVP and join <b>' + esc(L.context) + '</b>. Takes 10 seconds.</span></div>' : '';
    return '<div class="stack-lg">' + ctx +
      '<div><h1 id="login-h">What\'s your number?</h1><p class="muted mt-2">We\'ll text you a 6-digit code. No passwords, ever.</p></div>' +
      '<div class="field"><label for="phone-in">Mobile number</label>' +
      '<div class="phone-input"><select class="select" aria-label="Country code" data-change="login-cc">' +
      ['+91 🇮🇳', '+1 🇺🇸', '+44 🇬🇧', '+971 🇦🇪', '+65 🇸🇬'].map(o => { const v = o.split(' ')[0]; return '<option value="' + v + '"' + (v === L.cc ? ' selected' : '') + '>' + o + '</option>'; }).join('') +
      '</select><input id="phone-in" class="input" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="98765 43210" maxlength="12" value="' + esc(L.phone) + '" data-input="login-phone" data-enter="login-send"' +
      (L.error ? ' aria-invalid="true" aria-describedby="phone-err"' : '') + ' autofocus></div>' +
      (L.error ? '<p class="error-text" id="phone-err" role="alert">' + icon('alert') + L.error + '</p>' : '<p class="hint">Prototype: any 10-digit number starting with 6–9 works.</p>') +
      '</div>' +
      '<button class="btn block' + (L.busy ? ' is-loading' : '') + '" data-action="login-send">Send OTP</button>' +
      '<p class="xs faint center">By continuing you agree to our Terms and Privacy Policy.</p></div>';
  }

  function otpView() {
    const locked = L.lockedUntil > Date.now();
    const resendIn = Math.max(0, Math.ceil((L.resendAt - Date.now()) / 1000));
    return '<div class="stack-lg">' +
      '<div><h1 id="login-h">Enter the code</h1><p class="muted mt-2">Sent to <b>' + esc(fmtPhone()) + '</b> <button class="link-btn" data-action="login-edit">Edit</button></p></div>' +
      '<div class="otp' + (L.otpError ? ' error' : '') + (locked ? ' locked' : '') + '" id="otp-boxes" role="group" aria-label="6-digit code">' +
      L.otp.map((d, i) => '<input inputmode="numeric" autocomplete="' + (i === 0 ? 'one-time-code' : 'off') + '" maxlength="6" aria-label="Digit ' + (i + 1) + '" data-i="' + i + '" data-input="otp-in" value="' + d + '"' + (d ? ' class="filled"' : '') + (locked || L.busy ? ' disabled' : '') + (i === firstEmpty() ? ' autofocus' : '') + '>').join('') +
      '</div>' +
      (locked ? '<p class="error-text" role="alert">' + icon('lock') + '<span>Too many tries. Try again in <b id="lock-left">' + U.dur(Math.ceil((L.lockedUntil - Date.now()) / 1000)) + '</b></span></p>'
        : L.otpError ? '<p class="error-text" role="alert">' + icon('alert') + L.otpError + '</p>'
          : L.busy ? '<p class="hint" role="status">Checking…</p>' : '<p class="hint">Prototype: <b>123456</b> works. <b>000000</b> acts like an expired code.</p>') +
      '<div class="row-between"><span class="small muted" id="resend-wrap">' +
      (resendIn > 0 ? 'Resend code in <b id="resend-left">' + U.dur(resendIn) + '</b>' : 'Didn\'t get it?') + '</span>' +
      '<button class="link-btn" data-action="login-resend"' + (resendIn > 0 || locked ? ' disabled' : '') + '>Resend code</button></div>' +
      '<button class="btn block' + (L.busy ? ' is-loading' : '') + '" data-action="login-verify"' + (locked ? ' disabled' : '') + '>Verify</button>' +
      '</div>';
  }
  function firstEmpty() { const i = L.otp.findIndex(d => !d); return i === -1 ? 5 : i; }

  const Login = {
    view() { return '<div data-login-root class="' + (L.mode === 'screen' ? 'pad' : '') + '">' + (L.step === 'phone' ? phoneView() : otpView()) + '</div>'; },
    redraw() {
      const root = document.querySelector('[data-login-root]');
      if (!root) return;
      root.outerHTML = Login.view();
      UI._focusFirst(document.querySelector('[data-login-root]'));
    },
    /** Open login inside a bottom sheet; calls onSuccess once verified. */
    openSheet(contextName, onSuccess) {
      resetLogin('sheet');
      L.context = contextName; L.onSuccess = onSuccess;
      UI.sheet('<div class="sheet-head"><h2>Quick login</h2><button class="icon-btn" data-action="sheet-close" aria-label="Close">' + icon('close') + '</button></div>' + Login.view(), { label: 'Log in' });
    }
  };
  Login.reset = resetLogin;
  window.Login = Login;

  Actions['login-cc'] = el => { L.cc = el.value; };
  Actions['login-phone'] = el => { L.phone = el.value.replace(/\D/g, '').slice(0, 10); if (el.value !== L.phone) el.value = L.phone; };
  Actions['login-send'] = async () => {
    const p = L.phone;
    const ok = L.cc === '+91' ? /^[6-9]\d{9}$/.test(p) : /^\d{7,12}$/.test(p);
    if (!p) L.error = 'Enter your mobile number to continue.';
    else if (!ok) L.error = L.cc === '+91' ? 'That doesn\'t look right. Indian numbers have 10 digits and start with 6, 7, 8 or 9.' : 'Check the number and try again.';
    else L.error = '';
    if (L.error) { Login.redraw(); UI.shake(document.getElementById('phone-in')); return; }
    if (Store.state.proto.offline) { L.error = 'You\'re offline. Connect to the internet to get your code.'; Login.redraw(); return; }
    L.busy = true; Login.redraw();
    await U.latency();
    L.busy = false; L.step = 'otp'; L.otp = ['', '', '', '', '', '']; L.otpError = ''; L.resendAt = Date.now() + 30000;
    Login.redraw();
    UI.toast('Code sent to ' + fmtPhone(), { type: 'success' });
  };
  Actions['login-edit'] = () => { L.step = 'phone'; Login.redraw(); };
  Actions['login-resend'] = async el => {
    UI.setLoading(el, true);
    await U.latency();
    L.resendAt = Date.now() + 30000; L.otp = ['', '', '', '', '', '']; L.otpError = '';
    Login.redraw();
    UI.toast('New code sent', { type: 'success' });
  };

  function setDigits(start, str) {
    const digits = str.replace(/\D/g, '').split('');
    if (!digits.length) return;
    // A full code pasted or autofilled into any box fills from the first box
    const from = digits.length >= 6 ? 0 : start;
    digits.slice(0, 6 - from).forEach((d, k) => { L.otp[from + k] = d; });
    L.otpError = '';
    const boxes = document.querySelectorAll('#otp-boxes input');
    boxes.forEach((b, i) => { b.value = L.otp[i]; b.classList.toggle('filled', !!L.otp[i]); });
    document.getElementById('otp-boxes').classList.remove('error');
    const next = Math.min(5, from + digits.length);
    if (L.otp.every(Boolean)) Actions['login-verify']();
    else boxes[next] && boxes[next].focus();
  }
  Actions['otp-in'] = (el, e) => {
    const i = +el.dataset.i;
    let v = el.value.replace(/\D/g, '');
    if (v.length === 2 && L.otp[i]) v = v.replace(L.otp[i], '') || v.slice(-1); // typed over a filled box
    if (!v) { L.otp[i] = ''; el.value = ''; el.classList.remove('filled'); return; }
    if (v.length > 1) { setDigits(i, v); return; }
    setDigits(i, v);
  };
  document.addEventListener('keydown', e => {
    const el = e.target;
    if (!el.matches || !el.matches('#otp-boxes input')) return;
    const i = +el.dataset.i;
    const boxes = document.querySelectorAll('#otp-boxes input');
    if (e.key === 'Backspace' && !el.value && i > 0) { e.preventDefault(); L.otp[i - 1] = ''; boxes[i - 1].value = ''; boxes[i - 1].classList.remove('filled'); boxes[i - 1].focus(); }
    if (e.key === 'ArrowLeft' && i > 0) boxes[i - 1].focus();
    if (e.key === 'ArrowRight' && i < 5) boxes[i + 1].focus();
  });
  document.addEventListener('paste', e => {
    const el = e.target;
    if (!el.matches || !el.matches('#otp-boxes input')) return;
    e.preventDefault();
    setDigits(+el.dataset.i, (e.clipboardData || window.clipboardData).getData('text'));
  });

  Actions['login-verify'] = async () => {
    if (L.busy || L.lockedUntil > Date.now()) return;
    const code = L.otp.join('');
    if (code.length < 6) { L.otpError = 'Enter all 6 digits.'; Login.redraw(); UI.shake(document.getElementById('otp-boxes')); return; }
    L.busy = true; Login.redraw();
    await U.latency();
    L.busy = false;
    if (code === EXPIRED_OTP) {
      L.otpError = 'This code has expired. Tap “Resend code” to get a fresh one.';
      L.otp = ['', '', '', '', '', '']; L.resendAt = 0;
    } else if (code !== VALID_OTP) {
      L.tries++;
      L.otp = ['', '', '', '', '', ''];
      if (L.tries >= MAX_TRIES) { L.lockedUntil = Date.now() + 30000; L.tries = 0; L.otpError = ''; }
      else L.otpError = 'That code didn\'t match. ' + U.plural(MAX_TRIES - L.tries, 'try', 'tries') + ' left.';
    } else {
      Store.set(s => { s.session.loggedIn = true; s.onboarded = true; s.me.phone = L.phone; });
      UI.toast('You\'re in! 🎉', { type: 'success' });
      if (L.mode === 'sheet') {
        const cb = L.onSuccess; UI.closeSheet('done', true); resetLogin(); cb && cb();
      } else {
        const ret = Store.state.returnTo;
        Store.set(s => { s.returnTo = null; });
        Router.go(ret && ret !== '/login' ? ret : '/home', true);
      }
      return;
    }
    Login.redraw();
    UI.shake(document.getElementById('otp-boxes'));
  };

  Bus.on('tick', () => {
    if (L.step !== 'otp' || !document.querySelector('[data-login-root]')) return;
    const now = Date.now();
    const lockEl = document.getElementById('lock-left');
    if (L.lockedUntil) {
      if (L.lockedUntil <= now) { L.lockedUntil = 0; L.otpError = ''; Login.redraw(); return; }
      if (lockEl) lockEl.textContent = U.dur(Math.ceil((L.lockedUntil - now) / 1000));
    }
    const r = document.getElementById('resend-left');
    if (r) {
      const left = Math.ceil((L.resendAt - now) / 1000);
      if (left <= 0) Login.redraw(); else r.textContent = U.dur(left);
    }
  });

  Screens.login = {
    public: true, title: 'Log in',
    render() {
      if (L.mode !== 'screen') resetLogin('screen');
      const ret = Store.state.returnTo || '';
      const m = ret.match(/^\/join\/([^/?]+)/);
      const evt = m && Store.event(m[1]);
      L.context = evt ? evt.name : null;
      return '<div style="min-height:100%;display:flex;flex-direction:column;background:var(--glow)">' +
        '<div class="row" style="padding:8px 8px 0"><span class="brandmark" style="padding-left:8px">after<span>party</span></span></div>' +
        '<div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;padding-bottom:12px">' + Login.view() + '</div></div>';
    },
    mount() { if (Store.state.session.loggedIn) Router.go('/home', true); }
  };
  Router.add('/login', Screens.login);
})();
