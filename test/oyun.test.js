'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
require('../js/kit/core.js'); require('../js/words.js'); require('../js/ink.js'); require('../js/bots.js'); const FS = require('../js/round.js');
/** Masa: gönderilen her şeyi kişi kişi saklar. */
const masa = (cfg, seed, ids, old) => { const M = { kutu: {}, S: null, hepsi: [] }; M.G = new FS.Game({ cfg, seed, old, pub: (s) => { M.S = JSON.parse(JSON.stringify(s)); }, send: (id, m) => { (M.kutu[id] = M.kutu[id] || []).push(m); }, all: (m) => M.hepsi.push(m) }); ids.forEach((id, i) => M.G.add({ id, name: id, skin: i })); M.G.start(); M.G.flush(); M.kadar = (ph, sn = 900) => { for (let t = 0; t < sn && M.G.ph !== ph; t += 0.1) M.G.tick(0.1); M.G.flush(); return M.G.ph === ph; }; M.son = (id, k) => (M.kutu[id] || []).filter((m) => m.k === k).pop(); return M; };
const D = (p, c = 0) => FS.encode([{ c, w: 1, p }]);

test('mürekkep: çizgi yazılıp okununca aynı kalır, bozuk veri oyunu düşürmez', () => {
  const L = [{ c: 2, w: 3, p: [[10, 20], [400, 300], [999, 749]] }, { c: FS.SIL, w: 0, p: [[5, 5], [6, 9]] }], b = FS.decode(FS.encode(L)); assert.equal(b.length, 2); assert.equal(b[0].c, 2); assert.equal(b[1].c, FS.SIL); for (const q of L[0].p) assert.ok(b[0].p.some((r) => r[0] === q[0] && r[1] === q[1]), 'uzun adım ara noktalara bölünür, köşeler yerinde kalır'); assert.deepEqual(b[0].p.at(-1), [999, 749]);
  for (const x of ['', '!!', 'a'.repeat(500), '\u0000;;;', null, undefined, '{"x":1}']) assert.doesNotThrow(() => FS.decode(x || ''));
});

test('kelime listesi: tekrar yok, benzer çiftler ve bot resimleri gerçek kelimelere bağlı', () => {
  assert.equal(new Set(FS.WORDS.map((w) => w.id)).size, FS.WORDS.length); for (const w of FS.WORDS) assert.ok(w.tr && w.en && FS.CATS.includes(w.cat), w.id); for (const [a, b] of FS.PAIRS) assert.ok(FS.BY[a] && FS.BY[b] && a !== b, a + b); for (const k in FS.ART) assert.ok(FS.BY[k], k); for (const c of FS.CATS) assert.ok(FS.WORDS.filter((w) => w.cat === c).length >= 8, c);
});

test('sır saklanır: kelime ve sahte, tur bitene kadar yayınlanan durumda yok', () => {
  for (const mod of FS.MODES) for (let s = 1; s < 5; s++) { const M = masa({ mod, bot: 3, tur: 3 }, s * 13, ['a', 'b']); const w = M.G.w.id, eski = M.G.o.pub; let bak = 0; M.G.o.pub = (S) => { eski(S); if (S.ph !== 'puan' && S.ph !== 'son' && S.ph !== 'acilis' && S.ph !== 'tahmin') { bak++; const { used, ...x } = S; assert.ok(!JSON.stringify(x).includes(`"${w}"`), mod + S.ph); assert.equal(S.res, undefined); assert.equal(S.f, undefined); } }; assert.ok(M.kadar('puan')); assert.ok(bak > 3); if (mod !== 'benzer') for (const id of ['a', 'b']) { const r = M.son(id, 'rol'); if (r.f) assert.ok(!r.w || r.w !== w); else assert.equal(r.w, w); } else for (const id of ['a', 'b']) assert.ok(!M.son(id, 'rol').f, 'benzer kelimede kimse uyarılmaz'); }
});

test('puan: sahteyi bulan 2, kaçan sahte 3, kelimeyi bilen sahte 2 alır', () => {
  const hazirla = (seed) => { const M = masa({ mod: 'kagit', bot: 0 }, seed, ['a', 'b', 'c', 'd']); M.kadar('ciz'); for (const id of ['a', 'b', 'c', 'd']) M.G.msg(id, { k: 'resim', n: 1, d: D([[100, 100], [500, 500]]) }); M.kadar('oy'); return { M, f: M.G.fakes[0], L: ['a', 'b', 'c', 'd'].filter((x) => x !== M.G.fakes[0]) }; };
  let { M, f, L } = hazirla(3); L.forEach((x) => M.G.msg(x, { k: 'oy', n: 1, id: f })); M.G.msg(f, { k: 'oy', n: 1, id: L[0], beg: L[1] }); assert.ok(M.kadar('tahmin')); assert.equal(M.son(f, 'sec').l.length, 8); M.G.msg(L[0], { k: 'tahmin', n: 1, w: M.G.w.id }); assert.equal(M.G.ph, 'tahmin', 'başkası tahmin edemez'); M.G.msg(f, { k: 'tahmin', n: 1, w: M.G.w.id }); M.G.flush(); assert.equal(M.S.res.d[f], 2); assert.equal(M.S.res.d[L[0]], 1); assert.equal(M.S.res.d[L[1]], 2, '1 yakalama, 1 beğeni');
  ({ M, f, L } = hazirla(9)); L.forEach((x, i) => M.G.msg(x, { k: 'oy', n: 1, id: L[(i + 1) % 3] })); M.G.msg(f, { k: 'oy', n: 1, id: L[0] }); assert.ok(M.kadar('puan')); assert.equal(M.S.res.d[f], 3);
});

test('hile mesajları işlemez: kendine oy, eski tur, sırasız çizgi, dev veri', () => {
  let M = masa({ mod: 'kagit', bot: 0 }, 5, ['a', 'b', 'c']); M.kadar('ciz'); M.G.msg('a', { k: 'resim', n: 0, d: D([[1, 1], [9, 9]]) }); assert.equal(M.G.by('a').d, ''); M.G.msg('a', { k: 'resim', n: 1, d: 'x'.repeat(60000) }); assert.ok(M.G.by('a').d.length <= FS.MAX); for (const x of [null, 5, 'x', { k: 'resim' }, { k: 'oy', n: 1, id: {} }, { k: 'damga', n: 1, i: 99 }]) assert.doesNotThrow(() => M.G.msg('b', x)); M.kadar('oy'); M.G.msg('a', { k: 'oy', n: 1, id: 'a' }); M.G.msg('b', { k: 'oy', n: 1, id: 'yok' }); assert.ok(!M.G.by('a').vote && !M.G.by('b').vote); assert.doesNotThrow(() => M.G.msg('yabanci', { k: 'oy', n: 1, id: 'a' }));
  M = masa({ mod: 'tuval', bot: 0 }, 5, ['a', 'b', 'c']); M.kadar('sira'); const sirada = M.G.order[M.G.turn], baska = ['a', 'b', 'c'].find((x) => x !== sirada), d = FS.encStroke({ c: 0, w: 1, p: [[10, 10], [300, 300]] }); M.G.msg(baska, { k: 'cizgi', n: 1, d }); assert.equal(M.G.lines.length, 0); M.G.msg(sirada, { k: 'cizgi', n: 1, d }); assert.equal(M.G.lines.length, 1);
});

test('göz atma: üç hak, bakılan kişiye haber gider ama adı verilmez', () => {
  const M = masa({ mod: 'kagit', bot: 0 }, 5, ['a', 'b', 'c']); M.kadar('ciz'); M.G.msg('b', { k: 'resim', n: 1, d: D([[1, 1], [900, 700]]) }); for (let i = 0; i < 5; i++) { M.G.msg('a', { k: 'bak', n: 1 }); M.G.tick(1.2); } const L = M.kutu.a.filter((m) => m.k === 'bak' && m.d); assert.equal(L.length, 3); const h = M.kutu.b.filter((m) => m.k === 'bakildi'); assert.equal(h.length, 3); assert.ok(!('id' in h[0]));
});

test('sahte oyundan çıkarsa tur biter, sonradan gelen bekler ve sonra oynar', () => {
  const M = masa({ mod: 'kagit', bot: 0, tur: 3 }, 5, ['a', 'b', 'c', 'd']); M.kadar('ciz'); M.G.add({ id: 'e', name: 'e', skin: 0 }); M.G.flush(); assert.ok(M.S.ps.find((p) => p.id === 'e').wait); M.G.drop(M.G.fakes[0]); M.G.flush(); assert.equal(M.S.ph, 'puan'); assert.equal(M.S.res.why, 'kacti'); assert.ok(M.kadar('rol')); assert.ok(!M.S.ps.find((p) => p.id === 'e').wait); assert.ok(M.son('e', 'rol'));
});

test('oda sahibi değişince puanlar kalır, tur baştan dağıtılır', () => {
  const M = masa({ mod: 'kagit', bot: 2, tur: 5 }, 5, ['a', 'b', 'c']); assert.ok(M.kadar('puan')); assert.ok(M.kadar('rol')); assert.ok(M.kadar('ciz')); const eski = JSON.parse(JSON.stringify(M.S)), N = masa({ mod: 'kagit', bot: 2, tur: 5 }, 8, ['b', 'c'], eski); assert.equal(N.S.n, 2); for (const p of N.S.ps) { const q = eski.ps.find((x) => x.id === p.id); assert.ok(q, p.id); assert.equal(p.pt, q.pt); assert.equal(p.name, q.name); }
});

test('botlarla oyun sonuna kadar gider, sahte ne hep yakalanır ne hep kaçar', () => {
  for (const mod of FS.MODES) { let y = 0, n = 0; for (let s = 1; s <= 9; s++) { const M = masa({ mod, bot: 5, tur: 3 }, s * 17, ['a']); let goruldu = 0; const eski = M.G.o.pub; M.G.o.pub = (S) => { eski(S); assert.ok(JSON.stringify(S).length < 6000); if (S.ph === 'puan' && S.n !== goruldu) { goruldu = S.n; n++; if (S.res.f.includes(S.res.out)) y++; } }; assert.ok(M.kadar('son', 1500), mod); assert.equal(goruldu, 3); } assert.ok(y / n > 0.1 && y / n < 0.9, `${mod} ${y}/${n}`); }
});
test('disabled yalnız doğru değerde yazılır: oylama kartları 0 yüzünden kapanmaz', () => {
  const eski = globalThis.document; globalThis.document = { createElement: () => ({ a: {}, setAttribute(k, v) { this.a[k] = v; } }) };
  try { const { el } = require('../js/kit/core.js'); for (const v of [0, false, undefined, '']) assert.ok(!('disabled' in el('button', { disabled: v }).a)); assert.ok('disabled' in el('button', { disabled: true }).a); } finally { globalThis.document = eski; }
});
