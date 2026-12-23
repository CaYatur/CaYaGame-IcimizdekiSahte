/* Mürekkep: çizgi biçimi, sıkıştırma, çizdirme ve dokunmatik kâğıt. Çizgi: { c renk, w kalınlık, p [[x, y], ...] }, kâğıt 1000 × 750. */
(function (root) {
  'use strict';
  const FS = root.FS || (root.FS = {}), W = 1000, H = 750, MAX = 14000, SIL = 8;
  const RENK = ['#17181d', '#dc2626', '#2563eb', '#15803d', '#e08a00', '#8a4b1f', '#9333ea', '#6b7280'], KALIN = [5, 9, 18, 34];
  const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', NO = {}; for (let i = 0; i < 64; i++) NO[AB[i]] = i;
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v);

  /** Bir çizgiyi yazar: renk, kalınlık, ilk nokta 4 harf, sonrası nokta başına 2 harf. */
  function encStroke(s) {
    let o = AB[s.c] + AB[s.w], x = 0, y = 0; s.p.forEach((q, i) => {
      let a = cl(Math.round(q[0]), 0, W), b = cl(Math.round(q[1]), 0, H); if (!i) { o += AB[a >> 6] + AB[a & 63] + AB[b >> 6] + AB[b & 63]; x = a; y = b; return; }
      let dx = a - x, dy = b - y; const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 31)); for (let k = 1; k <= n; k++) { const ux = Math.round(dx * k / n) - Math.round(dx * (k - 1) / n), uy = Math.round(dy * k / n) - Math.round(dy * (k - 1) / n); o += AB[ux + 32] + AB[uy + 32]; } x = a; y = b;
    }); return o;
  }
  const encode = (L) => L.map(encStroke).join('.');
  /** Gelen veri başkasından gelir: bozuk ya da uzun olan sessizce kırpılır. */
  function decode(t) {
    const out = []; if (typeof t !== 'string') return out; for (const s of t.slice(0, MAX + 400).split('.')) { if (s.length < 6 || /[^A-Za-z0-9_-]/.test(s)) continue; const c = NO[s[0]], w = NO[s[1]]; if (c > SIL || w > 3) continue; let x = NO[s[2]] * 64 + NO[s[3]], y = NO[s[4]] * 64 + NO[s[5]]; const p = [[cl(x, 0, W), cl(y, 0, H)]]; for (let i = 6; i + 1 < s.length; i += 2) { x = cl(x + NO[s[i]] - 32, 0, W); y = cl(y + NO[s[i + 1]] - 32, 0, H); p.push([x, y]); } out.push({ c, w, p }); } return out;
  }
  /** Gereksiz noktaları atar (Douglas-Peucker). */
  function simplify(p, e = 1.4) { if (p.length < 3) return p; const keep = new Uint8Array(p.length), st = [[0, p.length - 1]]; keep[0] = keep[p.length - 1] = 1; while (st.length) { const [a, b] = st.pop(), A = p[a], B = p[b], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy); let m = 0, k = -1; for (let i = a + 1; i < b; i++) { const d = l < 1e-6 ? Math.hypot(p[i][0] - A[0], p[i][1] - A[1]) : Math.abs(dy * (p[i][0] - A[0]) - dx * (p[i][1] - A[1])) / l; if (d > m) { m = d; k = i; } } if (m > e) { keep[k] = 1; st.push([a, k], [k, b]); } } return p.filter((_, i) => keep[i]); }

  /** Keçeli kalem: hızlı yerde incelir, uçları yuvarlaktır. upto: kaç nokta çizilsin. */
  function drawStroke(g, s, upto) {
    const p = s.p, n = upto === undefined ? p.length : Math.min(p.length, Math.ceil(upto)); if (!n) return; const w = KALIN[s.w]; g.save(); g.lineCap = g.lineJoin = 'round'; if (s.c === SIL) g.globalCompositeOperation = 'destination-out'; g.strokeStyle = g.fillStyle = RENK[s.c] || '#000';
    if (n === 1) { g.beginPath(); g.arc(p[0][0], p[0][1], w * 0.62, 0, 7); g.fill(); g.restore(); return; }
    let lw = w, lx = p[0][0], ly = p[0][1]; for (let i = 1; i < n; i++) { const a = p[i - 1], b = p[i], last = i === n - 1, mx = last ? b[0] : (a[0] + b[0]) / 2 + (b[0] - a[0]) * 0, my = last ? b[1] : (a[1] + b[1]) / 2, d = Math.hypot(b[0] - a[0], b[1] - a[1]), hedef = s.c === SIL ? w : w * (1.12 - Math.min(0.34, d / 260)); lw += (hedef - lw) * 0.35; g.lineWidth = lw; g.beginPath(); g.moveTo(lx, ly); g.quadraticCurveTo(a[0], a[1], mx, my); if (last) g.lineTo(b[0], b[1]); g.stroke(); lx = mx; ly = my; }
    g.restore();
  }
  const count = (L) => L.reduce((a, s) => a + s.p.length + 6, 0);
  /** Bütün resmi çizer; k 0-1 arası ise baştan o kadarını (hızlı tekrar). */
  function render(cv, L, k = 1) { const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); let left = k >= 1 ? Infinity : count(L) * k; for (const s of L) { if (left <= 0) break; drawStroke(g, s, left === Infinity ? undefined : left); left -= s.p.length + 6; } }
  function canvas(L, w = 480, cls = '') { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * 0.75); c.className = 'ink ' + cls; render(c, L); return c; }

  /** Üzerine çizilen kâğıt. on: { change(strokes), live(stroke), full() }. one: tek çizgi (sıralı tuval). */
  class Pad {
    constructor(box, on, o = {}) {
      this.on = on; this.o = o; this.L = []; this.undoN = 0; this.c = 0; this.w = 1; this.cur = null; this.off = false; this.back = []; this.pid = null; const mk = (n) => { const c = document.createElement('canvas'); c.className = 'ink ' + n; box.appendChild(c); return c; }; this.base = mk('base'); this.top = mk('top'); this.box = box; const t = this.top; t.style.touchAction = 'none';
      const at = (e) => { const r = t.getBoundingClientRect(); return [cl((e.clientX - r.left) / r.width * W, 0, W), cl((e.clientY - r.top) / r.height * H, 0, H)]; };
      t.addEventListener('pointerdown', (e) => { if (this.off || this.pid !== null || e.button > 0) return; e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); if (this.ink() <= 0) { if (on.full) on.full(); return; } this.pid = e.pointerId; try { t.setPointerCapture(e.pointerId); } catch (x) { /* */ } this.cur = { c: this.c, w: this.w, p: [at(e)] }; this.paint(); if (on.down) on.down(this.cur); });
      t.addEventListener('pointermove', (e) => { if (e.pointerId !== this.pid || !this.cur) return; const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const q of ev.length ? ev : [e]) { const p = at(q), l = this.cur.p[this.cur.p.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) >= 3) { this.cur.p.push([l[0] + (p[0] - l[0]) * 0.82, l[1] + (p[1] - l[1]) * 0.82]); } } if (this.used() + this.cur.p.length * 2 > MAX) { if (on.full) on.full(); this.end(); return; } this.paint(); if (on.live) on.live(this.cur); });
      const up = (e) => { if (e.pointerId === this.pid) this.end(); }; t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up); this.ro = new ResizeObserver(() => this.size()); this.ro.observe(box); this.size();
    }
    size() { const r = this.box.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), w = Math.max(2, Math.round(r.width * d)); for (const c of [this.base, this.top]) if (c.width !== w) { c.width = w; c.height = Math.round(w * 0.75); } this.redraw(); }
    used() { return this.L.reduce((a, s) => a + s.p.length * 2 + 7, 0); } ink() { return cl(1 - this.used() / MAX, 0, 1); }
    redraw() { render(this.base, this.back.concat(this.L)); this.paint(); }
    paint() { if (this.cur && this.cur.c === SIL) { render(this.top, []); const g = this.base.getContext('2d'); g.setTransform(this.base.width / W, 0, 0, this.base.height / H, 0, 0); drawStroke(g, this.cur); } else render(this.top, this.cur ? [this.cur] : []); }
    end() { const s = this.cur; this.cur = null; this.pid = null; if (!s) return; s.p = simplify(s.p); this.L.push(s); const g = this.base.getContext('2d'); g.setTransform(this.base.width / W, 0, 0, this.base.height / H, 0, 0); if (s.c !== SIL) drawStroke(g, s); this.paint(); if (this.on.change) this.on.change(this.L, s); }
    undo() { if (this.cur || !this.L.length) return false; this.L.pop(); this.redraw(); if (this.on.change) this.on.change(this.L); return true; }
    wipe() { if (!this.L.length) return; this.L = []; this.redraw(); if (this.on.change) this.on.change(this.L); }
    stop() { this.off = true; if (this.cur) this.end(); }
    dispose() { this.ro.disconnect(); }
  }
  Object.assign(FS, { cl, W, H, MAX, SIL, RENK, KALIN, encode, decode, encStroke, simplify, drawStroke, render, canvas, Pad, inkCount: count });
  if (typeof module === 'object' && module.exports) module.exports = FS;
})(typeof window !== 'undefined' ? window : globalThis);
