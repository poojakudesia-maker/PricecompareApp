/* Single in-memory store + tiny event bus + helpers shared by every screen. */
(function () {
  const PERSIST_KEY = 'afterparty.state.v3';
  const PERSIST_FLAG = 'afterparty.persist';

  const Bus = {
    _h: {},
    on(evt, fn) { (this._h[evt] = this._h[evt] || []).push(fn); return () => this.off(evt, fn); },
    off(evt, fn) { this._h[evt] = (this._h[evt] || []).filter(f => f !== fn); },
    emit(evt, data) { (this._h[evt] || []).slice().forEach(fn => fn(data)); }
  };

  const Store = {
    state: null,

    init() {
      let loaded = null;
      try {
        if (localStorage.getItem(PERSIST_FLAG) === '1') loaded = JSON.parse(localStorage.getItem(PERSIST_KEY) || 'null');
      } catch (e) { loaded = null; }
      this.state = (loaded && loaded.v === 3) ? loaded : MOCK.build();
      if (loaded) this.state.proto.persist = true;
      this.state.uploads = (this.state.uploads || []).filter(u => u.status !== 'uploading');
    },

    reset() {
      const keep = { theme: this.state.theme, persist: this.state.proto.persist };
      this.state = MOCK.build();
      this.state.theme = keep.theme;
      this.state.proto.persist = keep.persist;
      this.save();
      Bus.emit('reset');
      Bus.emit('change');
    },

    save() {
      try {
        if (this.state.proto.persist) {
          localStorage.setItem(PERSIST_FLAG, '1');
          localStorage.setItem(PERSIST_KEY, JSON.stringify(this.state));
        } else {
          localStorage.removeItem(PERSIST_FLAG);
          localStorage.removeItem(PERSIST_KEY);
        }
      } catch (e) { /* storage may be blocked on file:// in some browsers; in-memory still works */ }
    },

    /** Mutate state, persist if enabled, notify listeners. */
    set(fn) {
      fn(this.state);
      this.save();
      Bus.emit('change');
    },

    /* ---------- Selectors ---------- */
    get me() { return this.state.me; },
    person(id) { return id === 'u_me' ? this.state.me : (this.state.people[id] || { id, name: 'Guest', hue: 200 }); },
    viewerId() { return this.state.proto.viewAs === 'guest' ? 'p_2' : 'u_me'; },
    event(id) { return this.state.events[id] || null; },
    isHost(evt) { return !!evt && evt.hostId === this.viewerId(); },
    isPaid(evt) { return !!evt && evt.plan !== 'free'; },
    myGuest(evt) { return evt.guests.find(g => g.id === this.viewerId()) || null; },

    status(evt) {
      if (evt.archived) return 'past';
      const now = Date.now();
      if (evt.date < now - 10 * 3600e3) return 'past';
      if (evt.date <= now + 1800e3) return 'live';
      return 'upcoming';
    },

    rsvpCounts(evt) {
      const c = { going: 0, maybe: 0, no: 0, none: 0 };
      evt.guests.forEach(g => { c[g.rsvp || 'none']++; });
      return c;
    },

    allPhotos(evtId) {
      return Object.values(this.state.photos).filter(p => p.eventId === evtId).sort((a, b) => b.ts - a.ts);
    },

    /** Photos the current viewer may see. Private photos are visible only to the person who posted them. */
    visiblePhotos(evtId, filter) {
      const v = this.viewerId();
      return this.allPhotos(evtId).filter(p => {
        if (p.private && p.by !== v) return false;
        if (filter === 'mine') return p.by === v;
        if (filter === 'favs') return p.favBy.includes(v);
        return true;
      });
    },

    uploadsBy(evtId, who) { return this.allPhotos(evtId).filter(p => p.by === who).length; },

    revealLocked(evt) {
      return !!(evt && evt.reveal && evt.reveal.enabled && evt.reveal.at && Date.now() < evt.reveal.at);
    },

    hostedEvents() { return this.state.eventOrder.map(id => this.state.events[id]).filter(e => e && e.hostId === 'u_me'); },
    myEvents() { return this.state.eventOrder.map(id => this.state.events[id]).filter(Boolean); },

    currentEventId() {
      const id = this.state.lastEventId;
      if (id && this.state.events[id]) return id;
      return this.state.eventOrder.find(i => this.state.events[i]) || null;
    }
  };

  /* ---------- Helpers ---------- */
  const U = {
    esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    uid(prefix) { return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 8); },
    /** Simulated network latency between 300 and 900 ms (or a fixed value). */
    latency(min, max) {
      const lo = min == null ? 300 : min, hi = max == null ? 900 : max;
      return new Promise(res => setTimeout(res, lo + Math.random() * (hi - lo)));
    },
    wait(ms) { return new Promise(res => setTimeout(res, ms)); },
    reducedMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; },
    plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); },
    initials(name) {
      if (!name) return '?';
      return name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    },
    firstName(name) { return (name || 'Guest').split(' ')[0]; },
    fmtDate(ts) {
      return new Date(ts).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    },
    fmtTime(ts) {
      return new Date(ts).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s?([ap])\.?m\.?/i, (m, a) => ' ' + a.toUpperCase() + 'M');
    },
    fmtDateTime(ts) { return U.fmtDate(ts) + ' · ' + U.fmtTime(ts); },
    relDays(ts) {
      const d = Math.round((new Date(ts).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
      if (d === 0) return 'Today';
      if (d === 1) return 'Tomorrow';
      if (d === -1) return 'Yesterday';
      if (d > 0) return 'In ' + d + ' days';
      if (d > -60) return Math.abs(d) + ' days ago';
      return Math.round(Math.abs(d) / 30) + ' months ago';
    },
    countdown(ts) {
      let s = Math.max(0, Math.floor((ts - Date.now()) / 1000));
      const d = Math.floor(s / 86400); s -= d * 86400;
      const h = Math.floor(s / 3600); s -= h * 3600;
      const m = Math.floor(s / 60); s -= m * 60;
      return { d, h, m, s };
    },
    pad(n) { return String(n).padStart(2, '0'); },
    dur(sec) { return Math.floor(sec / 60) + ':' + U.pad(sec % 60); },
    toLocalInput(ts) {
      const d = new Date(ts);
      return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate()) + 'T' + U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
    },
    typeLabel(t) { return ({ wedding: 'Wedding', birthday: 'Birthday', party: 'House party', other: 'Other' })[t] || 'Event'; },
    typeEmoji(t) { return ({ wedding: '💍', birthday: '🎂', party: '🪩', other: '✨' })[t] || '✨'; },
    themeLabel(id) { const t = MOCK.THEMES.find(x => x.id === id); return t ? t.label : 'No theme'; },
    money(n) { return '₹' + n.toLocaleString('en-IN'); },
    inviteLink(evt) { return 'afterparty.app/i/' + evt.id.replace('evt_', '') + 'x' + (evt.name.length * 37).toString(36); }
  };

  window.Bus = Bus;
  window.Store = Store;
  window.U = U;
})();
