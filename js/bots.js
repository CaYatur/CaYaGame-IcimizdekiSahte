/* Botlar: bildikleri şeyi kendi elleriyle çizer, bilmeyince başkasının kâğıdına bakar, şüphelendiğine oy verir. */
(function (root) {
  'use strict';
  const FS = root.FS, { W, H } = FS;
  const box = (L) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const s of L) if (s.c !== FS.SIL) for (const [x, y] of s.p) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return a > c ? null : [a, b, c, d]; };
  /** Çizgileri başka bir elden çıkmış gibi bozar. el: titreme, kay: yer ve boy farkı. */
  function hand(L, R, el = 1, kay = 1) {
    const cx = W / 2, cy = H / 2, sc = 1 + R.range(-0.17, 0.10) * kay, sx = sc * (1 + R.range(-0.07, 0.07) * kay), dx = R.range(-60, 60) * kay, dy = R.range(-34, 34) * kay, a = R.range(-0.07, 0.07) * kay, fl = kay && R.next() < 0.4 ? -1 : 1, ca = Math.cos(a), sa = Math.sin(a);
    return L.map((s) => { const f1 = R.range(0.010, 0.022), f2 = R.range(0.03, 0.05), p1 = R.range(0, 6), p2 = R.range(0, 6), ox = R.range(-7, 7) * el, oy = R.range(-7, 7) * el; let u = 0; return { c: s.c, w: s.w, p: s.p.map((q, i) => { if (i) u += Math.hypot(q[0] - s.p[i - 1][0], q[1] - s.p[i - 1][1]); const x = (q[0] - cx) * sx * fl, y = (q[1] - cy) * sc, n = (Math.sin(u * f1 + p1) * 5 + Math.sin(u * f2 + p2) * 2.2) * el, m = (Math.cos(u * f1 + p2) * 5 + Math.sin(u * f2 + p1) * 2.2) * el; return [Math.round(FS.cl(cx + x * ca - y * sa + dx + ox + n, 12, W - 12)), Math.round(FS.cl(cy + x * sa + y * ca + dy + oy + m, 12, H - 12))]; }) }; });
  }
  const artIn = (cat) => Object.keys(FS.ART).filter((k) => FS.BY[k].cat === cat);
  /** Bilen botun resmi: bir iki ayrıntıyı atlar, bazen tek renk kalem kullanır. */
  function know(word, R, kot = 0) { let L = FS.artOf(word.id); if (!L) return fake(word.cat, null, R); const drop = (L.length > 6 ? R.int(3) : 0) + (L.length > 5 ? Math.round(kot * 5) : 0); for (let i = 0; i < drop && L.length > 4; i++) L.splice(3 + R.int(L.length - 3), 1); if (R.next() < 0.3) { const c = R.pick([0, 0, 2, 1]); L.forEach((s) => { s.c = c; }); } return hand(L, R, 1 + kot * 5, 1 + kot); }
  /** Bilmeyen botun resmi: gördüğünün kaba halini çizer, eksiğini konudan uydurur. */
  function fake(cat, seen, R) {
    const own = FS.artOf(R.pick(artIn(cat))) || []; let L; if (seen && seen.length) { const n = Math.max(2, Math.ceil(seen.length * R.range(0.45, 0.8))); L = hand(seen.slice().sort((a, b) => b.p.length - a.p.length).slice(0, n), R, 2.4, 1.2); if (R.next() < 0.75) L.push(...hand([R.pick(own)], R, 1.5, 1)); } else L = hand(own.slice(0, 3 + R.int(4)), R, 1.6, 1); if (R.next() < 0.6) { const c = R.pick([0, 0, 7, 2]); L.forEach((s) => { s.c = c; }); } return L;
  }

  // ------------------------------------------------------------------ benzerlik: resim o şeye ne kadar benziyor (0 aynı, 1 alakasız)
  function pts(L, n = 90) { const all = []; for (const s of L) { if (s.c === FS.SIL) continue; for (let i = 0; i < s.p.length; i++) { const a = s.p[i], b = s.p[i + 1]; all.push(a); if (b) { const m = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 22); for (let k = 1; k <= m; k++) all.push([a[0] + (b[0] - a[0]) * k / (m + 1), a[1] + (b[1] - a[1]) * k / (m + 1)]); } } } if (all.length <= n) return all; const o = []; for (let i = 0; i < n; i++) o.push(all[Math.floor(i * all.length / n)]); return o; }
  const norm = (P) => { let x = 0, y = 0; P.forEach((q) => { x += q[0]; y += q[1]; }); x /= P.length; y /= P.length; let r = 0; P.forEach((q) => { r += Math.hypot(q[0] - x, q[1] - y); }); r = r / P.length || 1; return P.map((q) => [(q[0] - x) / r, (q[1] - y) / r]); };
  const one = (A, B) => { let t = 0; for (const a of A) { let m = 9; for (const b of B) { const d = (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]); if (d < m) m = d; } t += Math.sqrt(m); } return t / A.length; };
  const memo = {}, art = (id) => memo[id] || (memo[id] = norm(pts(FS.artOf(id))));
  function far(L, id) { const P = pts(L); if (P.length < 8) return 1; const A = norm(P), B = art(id), M = A.map((q) => [-q[0], q[1]]); return Math.min(1, Math.min(one(A, B) + one(B, A), one(M, B) + one(B, M)) * 0.9); }
  /** Bir resmin şüphesi: doğru şeye uzaklığı ve konudaki başka şeylere daha çok benzemesi. */
  function doubt(L, word) { if (!FS.ART[word.id]) return 0.5; const d = far(L, word.id); let better = 0, n = 0; for (const k of artIn(word.cat)) if (k !== word.id) { n++; if (far(L, k) < d) better++; } return Math.min(1, d * 0.75 + (n ? better / n : 0) * 0.55); }
  /** Ortak tuvalde tek çizginin şüphesi: biçimce hiçbir parçaya uymuyorsa artar. */
  function doubtStroke(s, word) { const T = FS.artOf(word.id); if (!T || s.p.length < 2) return 0.5; const A = pts([s], 24), na = A.length > 3 ? norm(A) : null; let m = 1; for (const t of T) { const B = pts([t], 40), pos = one(A, B) / 260; let shape = 1; if (na && B.length > 3) shape = Math.min(1, one(na, norm(B)) * 1.6); m = Math.min(m, Math.min(1, pos) * 0.6 + shape * 0.4); } return m; }
  Object.assign(FS, { hand, know, fakeArt: fake, doubt, doubtStroke, artIn, box });
  if (typeof module === 'object' && module.exports) module.exports = FS;
})(typeof window !== 'undefined' ? window : globalThis);
