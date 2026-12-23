/* Oyunun kuralları: roller, süreler, sıra, oylama ve puan. Yalnız oda sahibinde (ya da tek cihazda) çalışır; dışarıya yayınlanan durumda sır yoktur. */
(function (root) {
  'use strict';
  const FS = root.FS, K = root.K, { cl } = FS;
  const MODES = ['kagit', 'tuval', 'benzer'], OPT = { mod: MODES, tur: [3, 5, 8], sure: [30, 60, 90], sahte: ['1', '2', 'surpriz'], konu: ['hepsi'].concat(FS.CATS), bot: [0, 1, 2, 3, 4, 5], bak: ['acik', 'kapali'] };
  const DEF = { mod: 'kagit', tur: 3, sure: 60, sahte: '1', konu: 'hepsi', bot: 3, bak: 'acik' };
  const normalize = (c) => { const o = {}; for (const k in DEF) o[k] = c && OPT[k].includes(c[k]) ? c[k] : DEF[k]; return o; };
  const T = { rol: 12, sira: 14, sergi: 7.5, tartis: 45, oy: 20, tahmin: 22, puan: 14 };

  class Game {
    /** o: { cfg, seed, pub(state), send(pid, msg), all(msg), old (önceki yayın, oda devri), elden (tek telefon) } */
    constructor(o) { this.o = o; this.cfg = normalize(o.cfg); this.R = new K.Rng(o.seed || (Date.now() & 0x7fffffff) || 1); this.ps = []; this.n = 0; this.used = []; this.ph = 'bekle'; this.left = 0; this.dirty = false; this.album = []; if (o.old) { this.n = o.old.ph === 'puan' ? o.old.n : Math.max(0, o.old.n - 1); this.used = (o.old.used || []).slice(); this.taken = o.old.ps || []; } }
    get humans() { return this.ps.filter((p) => !p.bot && !p.off); }
    get live() { return this.ps.filter((p) => !p.off && !p.wait); }
    by(id) { return this.ps.find((p) => p.id === id); }
    add(q) {
      const e = this.by(q.id); if (e) { e.off = false; e.name = q.name || e.name; e.skin = q.skin | 0; this.resend(e); this.push(); return e; }
      const old = (this.taken || []).find((p) => p.id === q.id), p = { id: q.id, name: q.name || '', skin: q.skin | 0, bot: Boolean(q.bot), off: false, pt: old ? old.pt : 0, st: old && old.st ? old.st : { kac: 0, bul: 0, beg: 0 }, wait: !['bekle', 'puan', 'son'].includes(this.ph), ok: false, d: '', bak: 3 };
      if (!q.bot) { const b = this.ps.findIndex((x) => x.bot); if (b >= 0 && this.ps.length >= 10) this.ps.splice(b, 1); } this.ps.push(p); this.resend(p); this.push(); return p;
    }
    drop(id) { const p = this.by(id); if (!p || p.off) return; p.off = true; p.ok = true; if (this.fakes && this.fakes.includes(id) && ['rol', 'ciz', 'sira'].includes(this.ph)) { this.res = this.result(null, 'kacti'); this.go('puan'); return; } if (this.ph === 'sira' && this.order[this.turn] === id) this.nextTurn(); this.check(); this.push(); }
    fill(n) { const taken = new Set(this.ps.map((p) => p.name)), names = this.R.shuffle(K.BOT_NAMES).filter((x) => !taken.has(x)), sk = new Set(this.ps.map((p) => p.skin)); let i = 0; const free = this.R.shuffle([6, 7, 1, 2, 3, 4, 5, 0]).sort((a, b) => (b > 5) - (a > 5)); while (this.ps.filter((p) => p.bot).length < n && this.ps.length < 10) { const es = (this.taken || []).find((q) => q.bot && !q.off && !this.by(q.id)); if (es) { this.add({ id: es.id, name: es.name, skin: es.skin, bot: true }); sk.add(es.skin); taken.add(es.name); continue; } const s = free.find((x) => !sk.has(x)); sk.add(s); this.add({ id: 'b' + (++i) + '-' + this.R.int(9999), name: s === 6 ? 'Tizemi' : s === 7 ? 'Kovaru' : names[i], skin: s === undefined ? this.R.int(6) : s, bot: true }); } }
    start() { this.fill(this.cfg.bot); if (this.ps.length < 3) this.fill(3 - this.humans.length); this.round(); }
    push() { this.dirty = true; }

    // ---------------------------------------------------------------- tur
    word() {
      const bots = this.ps.some((p) => p.bot && !p.off); let L = FS.WORDS.filter((w) => (this.cfg.konu === 'hepsi' || w.cat === this.cfg.konu) && !this.used.includes(w.id)); if (bots) L = L.filter((w) => FS.ART[w.id]); if (!L.length) { this.used = []; return this.word(); } return this.R.pick(L);
    }
    pair() { const bots = this.ps.some((p) => p.bot && !p.off), ok = (id) => (this.cfg.konu === 'hepsi' || FS.BY[id].cat === this.cfg.konu) && !this.used.includes(id) && (!bots || FS.ART[id]); let L = FS.PAIRS.filter((q) => ok(q[0]) && ok(q[1])); if (!L.length) { if (bots || this.used.length < 4) { const w = this.word(), o = FS.artIn(w.cat).filter((k) => k !== w.id); return [w.id, this.R.pick(o)]; } this.used = []; return this.pair(); } const q = this.R.pick(L); return this.R.next() < 0.5 ? q : [q[1], q[0]]; }
    round() {
      this.n++; const R = this.R, L = this.ps.filter((p) => !p.off); this.ps = L; L.forEach((p) => Object.assign(p, { wait: false, ok: false, d: '', bak: this.cfg.bak === 'acik' ? 3 : 0, vote: null, like: null, pin: null, ai: null, dmg: 0, kot: p.bot ? (R.next() < 0.42 ? R.range(0.16, 0.42) : R.range(0, 0.08)) : 0 }));
      const m = this.cfg.mod, two = L.length >= 6; let k = this.cfg.sahte === '2' && two ? 2 : 1; if (this.cfg.sahte === 'surpriz') { const r = R.next(); k = r < 0.2 ? 0 : two && r > 0.72 ? 2 : 1; }
      if (m === 'benzer') { const [a, b] = this.pair(); this.w = FS.BY[a]; this.fw = FS.BY[b]; this.used.push(a, b); } else { this.w = this.word(); this.fw = null; this.used.push(this.w.id); }
      // Üst üste aynı kişi sahte olmasın diye, uzun süredir olmayanın şansı artar
      const pool = R.shuffle(L).sort((a, b) => (a.son || 0) - (b.son || 0) + (R.next() - 0.5) * 3.2); this.fakes = pool.slice(0, k).map((p) => p.id); L.forEach((p) => { if (this.fakes.includes(p.id)) p.son = this.n; });
      this.order = R.shuffle(L.map((p) => p.id)); if (m === 'tuval' && this.fakes.includes(this.order[0])) this.order.push(this.order.shift()); this.turn = 0; this.lap = 0; this.idx = 0; this.lines = []; this.res = null; this.looks = 0; this.go('rol');
    }
    roleOf(p) { const f = this.fakes.includes(p.id), m = this.cfg.mod; return m === 'benzer' ? { k: 'rol', n: this.n, w: (f ? this.fw : this.w).id } : { k: 'rol', n: this.n, f: f ? 1 : 0, w: f ? null : this.w.id, dost: f && this.fakes.length > 1 ? this.fakes.filter((x) => x !== p.id) : undefined }; }
    resend(p) { if (p.bot || !this.fakes || p.wait || this.ph === 'bekle') return; this.o.send(p.id, this.roleOf(p)); if (this.cfg.mod === 'tuval') this.o.send(p.id, { k: 'tuval', n: this.n, l: this.lines }); else { if (p.d) this.o.send(p.id, { k: 'benim', n: this.n, d: p.d }); if (['sergi', 'tartis', 'oy', 'acilis', 'tahmin', 'puan'].includes(this.ph)) for (const q of this.ps) this.o.send(p.id, { k: 'resim', n: this.n, id: q.id, d: q.d }); } if (this.ph === 'tahmin' && this.out === p.id) this.o.send(p.id, { k: 'sec', n: this.n, l: this.opts }); }
    go(ph) {
      const m = this.cfg.mod, L = this.live; this.ph = ph; L.forEach((p) => { p.ok = false; });
      if (ph === 'rol') { this.left = T.rol; L.forEach((p) => { if (!p.bot) this.o.send(p.id, this.roleOf(p)); }); }
      else if (ph === 'ciz') { this.left = this.cfg.sure; }
      else if (ph === 'sira') { this.left = T.sira; }
      else if (ph === 'sergi') { this.idx = 0; this.show = this.order.filter((id) => this.by(id) && !this.by(id).wait); this.show.forEach((id) => this.o.all({ k: 'resim', n: this.n, id, d: this.by(id).d })); this.left = T.sergi; }
      else if (ph === 'tartis') { this.left = T.tartis; L.forEach((p) => { p.pin = null; }); }
      else if (ph === 'oy') { this.left = T.oy; }
      else if (ph === 'acilis') { this.count(); this.left = 4.5 + Math.min(8, L.length) * 0.55; }
      else if (ph === 'tahmin') { const cat = this.w.cat, o = this.R.shuffle(FS.WORDS.filter((w) => w.cat === cat && w.id !== this.w.id && (!this.fw || w.id !== this.fw.id))).slice(0, 7).map((w) => w.id); this.opts = this.R.shuffle(o.concat(this.w.id)); this.left = T.tahmin; this.o.send(this.out, { k: 'sec', n: this.n, l: this.opts }); }
      else if (ph === 'puan') { this.score(); this.left = T.puan; }
      else if (ph === 'son') { this.left = 0; }
      this.dur = this.left; L.forEach((p) => { if (p.bot) this.plan(p); }); void m; this.push();
    }
    after() { const m = this.cfg.mod; switch (this.ph) { case 'rol': return this.go(m === 'tuval' ? 'sira' : 'ciz'); case 'ciz': return this.go('sergi'); case 'sira': return this.nextTurn(); case 'sergi': this.idx++; if (this.idx < this.show.length) { this.left = this.dur = T.sergi; this.live.forEach((p) => { p.ok = false; }); return this.push(); } return this.go('tartis'); case 'tartis': return this.go('oy'); case 'oy': return this.go('acilis'); case 'acilis': return this.go(this.out && this.fakes.includes(this.out) && !this.by(this.out).off ? 'tahmin' : 'puan'); case 'tahmin': return this.go('puan'); case 'puan': if (this.n >= this.cfg.tur) return this.go('son'); if (this.humans.length && this.ps.filter((p) => !p.off).length < 3) this.fill(3 - this.humans.length); return this.round(); default: } }
    nextTurn() { do { this.turn++; if (this.turn >= this.order.length) { this.turn = 0; this.lap++; } } while (this.lap < 2 && (!this.by(this.order[this.turn]) || this.by(this.order[this.turn]).off)); if (this.lap >= 2) return this.go('tartis'); this.left = this.dur = T.sira; const p = this.by(this.order[this.turn]); if (p.bot) this.plan(p); this.push(); }
    /** Herkes hazırsa beklenmez. */
    check() { if (['rol', 'ciz', 'sergi', 'tartis', 'oy', 'puan'].includes(this.ph)) { const L = this.live; if (this.humans.length && L.every((p) => p.ok || (p.bot && this.ph !== 'ciz' && this.ph !== 'oy'))) this.left = Math.min(this.left, 0.6); } }
    tick(dt) { if (this.ph === 'bekle' || this.ph === 'son') return this.flush(); this.left -= dt; for (const p of this.live) if (p.bot && p.ai) this.act(p, dt); if (this.left <= 0) this.after(); this.flush(); }
    flush() { if (!this.dirty) return; this.dirty = false; this.o.pub(this.state()); }
    state() {
      const L = ['sergi', 'tartis', 'oy', 'acilis', 'tahmin', 'puan', 'son'].includes(this.ph), s = { n: this.n, N: this.cfg.tur, ph: this.ph, left: Math.max(0, Math.round(this.left * 10) / 10), dur: this.dur, mod: this.cfg.mod, bak: this.cfg.bak, sur: this.cfg.sahte === 'surpriz' ? 1 : 0, two: this.cfg.sahte === '2' && this.live.length >= 6 ? 1 : 0, cat: this.cfg.mod === 'benzer' || !this.w ? '' : this.w.cat, ps: this.ps.map((p) => ({ id: p.id, name: p.name, skin: p.skin, bot: p.bot ? 1 : 0, off: p.off ? 1 : 0, wait: p.wait ? 1 : 0, ok: p.ok ? 1 : 0, pt: p.pt, st: p.st, pin: this.ph === 'tartis' || this.ph === 'oy' ? p.pin || 0 : 0 })), used: this.used.slice(-60) };
      if (this.ph === 'sira') Object.assign(s, { ord: this.order, turn: this.turn, lap: this.lap }); if (this.cfg.mod === 'tuval') s.ord = this.order; if (this.ph === 'sergi') Object.assign(s, { show: this.show[this.idx], idx: this.idx, cnt: this.show.length }); if (L) s.looks = this.looks; if (this.ph === 'acilis') s.oy = this.tally; if (this.ph === 'tahmin') Object.assign(s, { oy: this.tally, out: this.out }); if (this.ph === 'puan' || this.ph === 'son') s.res = this.res; return s;
    }

    // ---------------------------------------------------------------- oyuncudan gelen
    msg(id, m) {
      const p = this.by(id); if (!p || p.wait || !m || m.n !== this.n) return; const ph = this.ph;
      if (m.k === 'ok') { if (ph === 'ciz' || ph === 'rol' || ph === 'sergi' || ph === 'tartis' || ph === 'puan') { p.ok = m.v !== 0; this.check(); this.push(); } }
      else if (m.k === 'resim' && this.cfg.mod !== 'tuval' && (ph === 'ciz' || (ph === 'sergi' && this.idx === 0 && this.dur - this.left < 1.2)) && typeof m.d === 'string' && m.d.length <= FS.MAX + 400) { p.d = m.d; if (!p.t0 && m.d) p.t0 = this.dur - this.left; if (ph === 'sergi') this.o.all({ k: 'resim', n: this.n, id, d: p.d }); }
      else if (m.k === 'cizgi' && ph === 'sira' && this.order[this.turn] === id && typeof m.d === 'string' && m.d.length < 5000) { const s = FS.decode(m.d)[0]; if (s && s.c !== FS.SIL) this.line(id, FS.encStroke(s)); }
      else if (m.k === 'canli' && ph === 'sira' && this.order[this.turn] === id && typeof m.d === 'string' && m.d.length < 5000) this.o.all({ k: 'canli', n: this.n, id, d: m.d });
      else if (m.k === 'bak' && ph === 'ciz' && p.bak > 0) this.peek(p);
      else if (m.k === 'damga' && (ph === 'sergi' || ph === 'tartis') && m.i >= 0 && m.i < 5 && p.dmg < 40) { p.dmg++; const to = ph === 'sergi' ? this.show[this.idx] : m.to; if (this.by(to) || m.to === 'tuval') this.o.all({ k: 'damga', n: this.n, id, i: m.i | 0, to: this.by(to) ? to : 'tuval', x: cl(+m.x || 0, 0, 1), y: cl(+m.y || 0, 0, 1) }); }
      else if (m.k === 'pin' && ph === 'tartis' && (m.id === 0 || (m.id !== id && this.by(m.id)))) { p.pin = m.id || null; this.push(); }
      else if (m.k === 'soz' && ['sergi', 'tartis', 'oy'].includes(ph) && m.i >= 0 && m.i < 8 && p.dmg < 60) { p.dmg++; this.say(p, m.i | 0, m.to); }
      else if (m.k === 'oy' && ph === 'oy') { if (m.id !== undefined && m.id !== id && (this.by(m.id) || (m.id === 'yok' && this.cfg.sahte === 'surpriz'))) p.vote = m.id; if (m.beg !== undefined && m.beg !== id && this.by(m.beg)) p.like = m.beg; p.ok = Boolean(p.vote); this.check(); this.push(); }
      else if (m.k === 'tahmin' && ph === 'tahmin' && id === this.out && this.opts.includes(m.w)) { this.guess = m.w; this.after(); }
    }
    /** Hazır söz: herkes kendi dilinde okur. */
    say(p, i, to) { const q = this.by(to); if ([0, 1, 3, 5].includes(i) && (!q || q === p)) return; this.o.all({ k: 'soz', n: this.n, id: p.id, i, to: q ? q.id : 0 }); }
    line(id, d) { this.lines.push([id, d]); this.o.all({ k: 'cizgi', n: this.n, id, d }); this.nextTurn(); }
    peek(p, quiet) { const L = this.live.filter((q) => q !== p && q.d), q = L.length ? this.R.pick(L) : null; if (!q) { if (!p.bot) this.o.send(p.id, { k: 'bak', n: this.n, d: '', left: p.bak }); return null; } p.bak--; this.looks++; if (!p.bot) this.o.send(p.id, { k: 'bak', n: this.n, d: q.d, left: p.bak }); if (!q.bot && !quiet) this.o.send(q.id, { k: 'bakildi', n: this.n }); return q.d; }

    // ---------------------------------------------------------------- sonuç
    count() { const c = {}; this.live.forEach((p) => { if (p.vote) c[p.vote] = (c[p.vote] || 0) + 1; }); const L = Object.entries(c).sort((a, b) => b[1] - a[1]); this.out = L.length && (L.length < 2 || L[0][1] > L[1][1]) ? L[0][0] : null; this.guess = null; if (this.out === 'yok') this.none = true; else this.none = false; if (this.out === 'yok') this.out = null; this.tally = { v: this.live.filter((p) => p.vote).map((p) => [p.id, p.vote]), out: this.none ? 'yok' : this.out, dogru: this.out ? (this.fakes.includes(this.out) ? 1 : 0) : this.none && !this.fakes.length ? 1 : 0 }; }
    result(why, kacti) { return { why: kacti || why, w: this.w.id, fw: this.fw ? this.fw.id : null, f: this.fakes.slice(), out: this.none ? 'yok' : this.out || null, g: this.guess || null, d: {}, beg: {}, oy: this.tally ? this.tally.v : [] }; }
    score() {
      const kac = this.res && this.res.why === 'kacti', r = this.res = kac ? this.res : this.result('oy'), add = (p, v) => { if (!p || !v) return; r.d[p.id] = (r.d[p.id] || 0) + v; p.pt += v; }; if (kac) { this.live.forEach((p) => add(p, 1)); r.oy = []; return; } const F = this.fakes, L = this.live, hit = Boolean(this.out && F.includes(this.out)), good = Boolean(this.guess && this.guess === this.w.id);
      for (const p of L) { if (F.includes(p.id)) { if (p.id !== this.out) { add(p, 3); p.st.kac++; } else if (good) add(p, 2); continue; } if (F.length ? F.includes(p.vote) : p.vote === 'yok') { add(p, good ? 1 : 2); p.st.bul++; } else if (hit && !good) add(p, 1); }
      const lk = {}; L.forEach((p) => { if (p.like) lk[p.like] = (lk[p.like] || 0) + 1; }); for (const id in lk) { const p = this.by(id); if (p) p.st.beg += lk[id]; } const top = Object.entries(lk).sort((a, b) => b[1] - a[1]); if (top.length && (top.length < 2 || top[0][1] > top[1][1]) && this.cfg.mod !== 'tuval') { r.star = top[0][0]; add(this.by(top[0][0]), 1); } r.beg = lk;
    }

    // ---------------------------------------------------------------- botlar
    plan(p) {
      const R = this.R, f = this.fakes && this.fakes.includes(p.id), ph = this.ph, m = this.cfg.mod; p.ai = { t: 0 }; const a = p.ai; if (ph === 'ciz') { a.wait = f && m !== 'benzer' ? this.cfg.sure * R.range(0.18, 0.36) : R.range(1.5, 5); a.end = this.cfg.sure * R.range(0.55, 0.86); a.L = null; a.f = f && m !== 'benzer'; a.w = f && m === 'benzer' ? this.fw : this.w; }
      else if (ph === 'sira') a.wait = this.order[this.turn] === p.id ? R.range(1.8, 5) : 1e9; else if (ph === 'tartis') { a.wait = R.range(6, 24); a.again = R.next() < 0.5; } else if (ph === 'oy') a.wait = R.range(3, 11); else if (ph === 'tahmin') a.wait = this.out === p.id ? R.range(5, 11) : 1e9; else a.wait = 1e9;
      if (ph === 'sergi') a.wait = R.range(2, 6);
    }
    suspicion(p) {
      const R = this.R, f = this.fakes.includes(p.id), m = this.cfg.mod, my = m === 'benzer' && f ? this.fw : this.w; return this.live.filter((q) => q !== p && !(f && this.fakes.includes(q.id) && m !== 'benzer')).map((q) => { let s; if (f && m !== 'benzer') s = R.next() * 0.5; else if (m === 'tuval') { const L = this.lines.filter((x) => x[0] === q.id).map((x) => FS.doubtStroke(FS.decode(x[1])[0], my)); s = L.length ? Math.max(...L) * 0.6 + L.reduce((x, y) => x + y, 0) / L.length * 0.4 : 0.6; } else { s = FS.doubt(FS.decode(q.d), my); if (q.t0 > this.cfg.sure * 0.25) s += 0.12; } const pins = this.live.filter((x) => x !== p && x.pin === q.id).length; return [q.id, s + (q.kot || 0) * 0.9 + pins * 0.05 + R.range(-0.2, 0.2)]; }).sort((a, b) => b[1] - a[1]);
    }
    act(p, dt) {
      const a = p.ai, R = this.R; a.t += dt; if (this.ph === 'ciz') {
        if (!a.L) { if (a.t < a.wait) return; let L; if (a.f) { let seen = null; if (this.cfg.bak === 'acik' && p.bak > 0) { const d = this.peek(p); seen = d ? FS.decode(d) : null; } if (!seen && a.t < this.cfg.sure * 0.5 && this.cfg.bak === 'acik') return; L = FS.fakeArt(this.w.cat, seen, R); } else L = FS.know(a.w, R, p.kot); a.L = L.map((s) => FS.encStroke(s)); a.s = Math.max(0.35, (Math.max(a.end, a.t + 5) - a.t) / a.L.length); a.nx = a.t + a.s; a.i = 0; p.t0 = a.t; return; }
        if (a.i < a.L.length) { if (a.t >= a.nx) { a.i++; a.nx += a.s; p.d = a.L.slice(0, a.i).join('.'); } } else if (!p.ok) { p.ok = true; this.check(); this.push(); } return;
      }
      if (a.t < a.wait) return; a.wait = 1e9; if (this.ph === 'sira') { if (this.order[this.turn] === p.id) { const f = this.fakes.includes(p.id), T0 = FS.artOf(this.w.id); let s; if (f || !T0) { const L = this.lines.length ? this.lines.map((x) => FS.decode(x[1])[0]) : null; s = L && R.next() < 0.5 ? FS.hand([R.pick(L)], R, 1.5, 0.9)[0] : FS.hand([R.pick(FS.artOf(R.pick(FS.artIn(this.w.cat))))], R, 1.2, 0.5)[0]; } else { const k = this.lines.filter((x) => x[2] !== undefined).map((x) => x[2]), i = T0.findIndex((_, j) => !k.includes(j)); const j = i < 0 ? R.int(T0.length) : i; s = FS.hand([T0[j]], R, 1, 0)[0]; this.nextJ = j; } s.c = this.order.indexOf(p.id) % 8; const d = FS.encStroke(s); if (this.nextJ !== undefined) { this.lines.push([p.id, d, this.nextJ]); this.nextJ = undefined; this.o.all({ k: 'cizgi', n: this.n, id: p.id, d }); this.nextTurn(); } else this.line(p.id, d); } }
      else if (this.ph === 'tartis') { const S = this.suspicion(p); if (this.live.filter((x) => x.pin === p.id).length > 1 && R.next() < 0.7) this.say(p, 2); else if (S.length && S[0][1] > 0.35) { if (p.pin !== S[0][0]) { p.pin = S[0][0]; this.push(); this.say(p, R.pick([0, 1, 1, 5]), S[0][0]); } else if (R.next() < 0.5) this.say(p, 3, S[S.length - 1][0]); } else this.say(p, 4); if (a.again) { a.again = false; a.wait = a.t + R.range(6, 12); } }
      else if (this.ph === 'oy') { const S = this.suspicion(p), none = this.cfg.sahte === 'surpriz' && S.length && S[0][1] < 0.42; p.vote = none ? 'yok' : S.length ? S[0][0] : null; const L = this.live.filter((q) => q !== p); if (this.cfg.mod !== 'tuval' && L.length) p.like = S.length && R.next() < 0.7 ? S[S.length - 1][0] : R.pick(L).id; p.ok = true; this.check(); this.push(); }
      else if (this.ph === 'tahmin') { this.guess = R.next() < 0.4 ? this.w.id : R.pick(this.opts); this.after(); }
      else if (this.ph === 'sergi') { const to = this.show[this.idx]; if (to !== p.id && R.next() < 0.4) this.o.all({ k: 'damga', n: this.n, id: p.id, i: R.int(5), to, x: R.range(0.12, 0.88), y: R.range(0.15, 0.85) }); a.wait = a.t + T.sergi * R.range(0.8, 1.6); }
    }
  }
  Object.assign(FS, { Game, OPT, DEF, normalize, MODES, SURE: T });
  if (typeof module === 'object' && module.exports) module.exports = FS;
})(typeof window !== 'undefined' ? window : globalThis);
