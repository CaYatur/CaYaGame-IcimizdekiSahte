/* Menünün arkasındaki atölye duvarı: kâğıtlar canlı canlı çizilir, arada birine SAHTE damgası vurulur. */
(function (root) {
  'use strict';
  const FS = root.FS, K = root.K, { el, clear, clamp } = K, R = new K.Rng(Date.now() & 0xffffff);
  const YER = [[36, 4, 19, -3], [57.500, 7, 20, 2], [79.500, 3, 19, -1.500], [31, 37, 19, 2.500], [79, 35, 20, 2], [34, 69, 19, -2], [56.500, 71, 19, 1.500], [78.500, 68, 20, -2.500]];
  class Duvar {
    constructor(k, app) { this.k = clear(k); this.app = app; this.L = YER.map((y, i) => this.yeni(y, i)); for (const [skin, x, y, r] of [[6, 52.500, 33, -3], [7, 65.500, 36, 3.500]]) this.k.append(el('div', { class: 'foto duvarda', style: { left: x + '%', top: y + '%', '--e': r + 'deg' } }, [el('img', { src: `assets/img/${skin === 6 ? 'tizemi' : 'kovaru'}.webp`, alt: '' }), el('span', { class: 'bant' })])); this.canli = true; }
    yeni(y, i) { const c = document.createElement('canvas'); c.width = 480; c.height = 360; c.className = 'ink'; const n = el('div', { class: 'kagit asili', style: { left: y[0] + '%', top: y[1] + '%', width: y[2] + '%', '--e': y[3] + 'deg' } }, [el('span', { class: 'yuzey' }, [c]), el('span', { class: 'bant' })]); this.k.append(n); const q = { n, c, i }; this.sec(q, i * -1.3 + 2); return q; }
    sec(q, t0) { const id = R.pick(Object.keys(FS.ART)), sahte = R.next() < 0.22; q.L = sahte ? FS.fakeArt(FS.BY[id].cat, FS.artOf(id), R) : FS.know(FS.BY[id], R); q.t = t0; q.sure = R.range(4, 7); q.kal = R.range(5, 12); q.sahte = sahte; q.damgali = false; const m = q.n.querySelector('.muhur'); if (m) m.remove(); q.n.classList.remove('cik'); FS.render(q.c, []); }
    tik(dt) { if (!this.canli) return; const az = this.app.settings.reduced; for (const q of this.L) { const once = q.t; q.t += dt; if (az) { if (!q.sabit) { q.sabit = true; FS.render(q.c, q.L); } continue; } if (q.t > 0 && once < q.sure) FS.render(q.c, q.L, clamp(q.t / q.sure, 0, 1)); if (q.sahte && !q.damgali && q.t > q.sure + 1.200) { q.damgali = true; q.n.append(el('span', { class: 'muhur', text: this.app.t('muhur.sahte') })); } if (q.t > q.sure + q.kal && !q.n.classList.contains('cik')) q.n.classList.add('cik'); if (q.t > q.sure + q.kal + 0.600) this.sec(q, -R.range(0.300, 1.500)); } }
  }
  FS.Duvar = Duvar;
})(window);
