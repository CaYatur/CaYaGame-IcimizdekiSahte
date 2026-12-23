'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
require('../js/kit/core.js'); require('../js/words.js'); require('../js/ink.js'); require('../js/bots.js'); const FS = require('../js/round.js');
const ROOT = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), tr = JSON.parse(read('locales/tr.json')), en = JSON.parse(read('locales/en.json')), m = JSON.parse(read('cayagame.json')), app = read('js/app.js'), html = read('index.html'), code = app + read('js/ekran.js') + read('js/elden.js') + read('js/duvar.js');

test('iki dilde aynı anahtarlar ve aynı yer tutucular var, boş metin yok', () => { assert.deepEqual(Object.keys(tr).sort(), Object.keys(en).sort()); const yer = (s) => (s.match(/\{\w+\}/g) || []).sort().join(); for (const k in tr) { assert.ok(tr[k].trim() && en[k].trim(), k); assert.equal(yer(tr[k]), yer(en[k]), k); } });

test('kodun istediği metinler dosyada, dosyada kullanılmayan metin yok', () => {
  const keys = new Set(), ek = (p, L) => L.forEach((x) => keys.add(p + x)); for (const x of code.matchAll(/'([a-z]+(?:\.[\w-]+)+|you|guest|bot|back|close|signIn|title|tagline)'/g)) if (x[1] in tr || /\b(?:t|yaz)\($/.test(code.slice(x.index - 6, x.index))) keys.add(x[1]);
  for (const x of html.matchAll(/data-i18n="([\w.]+)"/g)) keys.add(x[1]); for (const x of html.matchAll(/data-i18n-attr="([^"]+)"/g)) x[1].split(';').forEach((q) => keys.add(q.split(':')[1]));
  for (const k in FS.OPT) { keys.add('opt.' + k); if (!['tur', 'bot', 'sure', 'konu'].includes(k)) ek(`opt.${k}.`, FS.OPT[k]); } ek('opt.mod.', FS.MODES.map((x) => x + '.desc')); ek('opt.sahte.', ['2.desc', 'surpriz.desc']); ek('cat.', FS.OPT.konu); ek('ph.', ['rol', 'ciz', 'sira', 'sira2', 'sergi', 'tartis', 'oy', 'acilis', 'tahmin', 'puan', 'son']); ek('rol.', ['kagit', 'tuval', 'benzer', 'sahte.kagit', 'sahte.tuval']);
  for (let i = 0; i < 8; i++) ek('', [`soz.${i}`, `renk.${i}`, `look.${i}`]); ek('soz.', ['0.sen', '1.sen', '3.sen', '5.sen']); for (let i = 0; i < 5; i++) keys.add('damga.' + i); ek('odul.', ['kac', 'bul', 'beg']); ek('look.need.', ['tur', 'bul', 'kac', 'beg', 'gal']); ek('arac.', ['geri', 'sil', 'silgi', 'ince', 'kalin', 'bak', 'hazir']); ek('sonuc.', ['kurtuldu', 'bildi', 'yakalandi']); ek('menu.', [...app.match(/const TILES = \{(.*)\};/)[1].matchAll(/(\w+): \(\)/g)].map((x) => x[1]));
  for (const x of app.matchAll(/\['(goal|modes|fake|points|keys)', (\d)\]/g)) { keys.add('help.' + x[1]); for (let i = 1; i <= +x[2]; i++) keys.add(`help.${x[1]}.${i}`); } m.achievements.forEach((a) => ek('ach.', [a.id, a.id + '.desc'])); m.leaderboards.forEach((b) => keys.add('lb.' + b.id));
  assert.ok(keys.size > 200); assert.deepEqual([...keys].filter((k) => !(k in tr)), []); assert.deepEqual(Object.keys(tr).filter((k) => !keys.has(k)), []);
});

test('cayagame.json kod ve dosyalarla uyumlu', () => {
  for (const f of [m.entry, m.media.icon, m.media.cover, ...m.media.screenshots, m.identity.defaultAvatar, m.descriptionFiles.tr, m.descriptionFiles.en, 'assets/img/tizemi.webp', 'assets/img/kovaru.webp']) assert.ok(fs.existsSync(path.join(ROOT, f)), f); for (let i = 0; i < 8; i++) for (const h of 'ngp') assert.ok(fs.existsSync(path.join(ROOT, `assets/img/yuz/${i}-${h}.webp`)));
  for (const x of html.matchAll(/(?:src|href)="((?:js|css|assets)\/[^"]+)"/g)) assert.ok(fs.existsSync(path.join(ROOT, x[1])), x[1]); assert.deepEqual(m.achievements.map((a) => a.id), [...app.match(/ACH = \[(.*?)\]/)[1].matchAll(/'([\w-]+)'/g)].map((x) => x[1])); for (const a of m.achievements) { assert.ok(code.includes(`unlock('${a.id}')`), a.id); assert.equal(a.name.tr, tr['ach.' + a.id]); assert.equal(a.description.en, en[`ach.${a.id}.desc`]); }
  for (const b of m.leaderboards) assert.ok(app.includes(`['${b.id}', '`), b.id); assert.ok(m.summary.tr.length <= 200 && m.summary.en.length <= 200 && m.tags.length <= 8);
});

test('sitenin denetleyicisinden (varsa) geçer', { skip: !process.env.GAMECAYADEV_PATH && 'GAMECAYADEV_PATH verilmedi' }, () => {
  const { validate } = require(path.join(process.env.GAMECAYADEV_PATH, 'src/games/manifest.js')), files = new Set();
  (function walk(d) { for (const f of fs.readdirSync(d)) { if (f === '.git' || f === 'node_modules') continue; const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else files.add(path.relative(ROOT, p).split(path.sep).join('/')); } })(ROOT);
  const r = validate(m, { hasFile: (p) => files.has(p) }); assert.deepEqual(r.errors, []); assert.deepEqual(r.warnings, []);
});
