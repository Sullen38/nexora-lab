/* ============================================================================
 * tools/garden/bio_check.js — БІОСФЕРА: ПЕРЕВІРКА МЕРЕЖІ СТЕЖОК БЕЗ БРАУЗЕРА
 * ----------------------------------------------------------------------------
 *   node tools/garden/bio_check.js [--map]
 * Завантажує модель світу (js/garden/bio_world.js, bio_species.js, bio_layout.js) і перевіряє правило власника «спершу
 * стежки, Nexi дістається всюди»: з острова сакури стежками досяжні кожен експонат, кожне оглядове й робоче місце,
 * кожен причал і Брама гостей; видів рівно 42 і кожен має грядку; стежки не вужчі за 2 клітинки; до кожного сектора є
 * щонайменше два шляхи (прибираємо по черзі кожні сходи й міст — усе має лишатися досяжним).
 * --map друкує карту світу літерами. Має бути рядок «BIOSPHERE OK».
 * ========================================================================== */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { NX: {}, Math, console }; vm.createContext(ctx);
for (const f of ['bio_world', 'bio_species', 'bio_layout']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../../js/garden', f + '.js'), 'utf8'), ctx);
const B = ctx.NX.bio, SP = ctx.NX.bioSpecies, K = B.K, bad = [];
if (process.argv.includes('--map')) { for (let r = 0; r < B.ROWS; r++) { let s = ''; for (let c = 0; c < B.COLS; c++) s += '.·=#H~≈|^▓▒o+x'[B.at(c, r)] || '?'; console.log(String(r).padStart(2), s); } }
const targets = () => [...B.stops.map(s => [s.kind + ':' + s.id, s.c, s.r]), ...B.docks.map(d => ['dock:' + d.id, d.c, d.r]), ['gate', ...B.guestEntry]];
const check = label => { const seen = B.reach(...B.entry), miss = targets().filter(([, c, r]) => B.walkable(c, r) && !seen[B.idx(c, r)]).map(t => t[0]); if (miss.length) bad.push(label + ': недосяжні ' + miss.join(', ')); return seen; };
const seen = check('мережа'); for (const [n, c, r] of targets()) if (!B.walkable(c, r)) bad.push('місце не на стежці: ' + n);
if (SP.LIST.length !== 42) bad.push('видів ' + SP.LIST.length + ', а не 42');
for (const s of SP.LIST) { const n = B.beds.filter(b => b.id === s.id).length; if (n !== 1) bad.push('вид ' + s.id + ': грядок ' + n); const b = B.beds.find(x => x.id === s.id); if (b && b.sec !== s.sec) bad.push('вид ' + s.id + ' не у своєму секторі'); }
for (const b of B.beds) if (!SP.get(b.id)) bad.push('грядка без виду: ' + b.id);
// ширина: кожна прохідна клітинка входить хоч в один прохідний квадрат 2×2
let thin = 0, walk = 0;
for (let r = 0; r < B.ROWS; r++) for (let c = 0; c < B.COLS; c++) if (B.walkable(c, r)) { walk++;
  const sq = (a, b) => B.walkable(a, b) && B.walkable(a + 1, b) && B.walkable(a, b + 1) && B.walkable(a + 1, b + 1);
  if (!(sq(c, r) || sq(c - 1, r) || sq(c, r - 1) || sq(c - 1, r - 1))) { thin++; if (thin < 6) bad.push('вузьке місце: ' + c + ',' + r); } }
// два шляхи: без будь-якої однієї групи сходів чи одного мосту все лишається досяжним
const groups = {}; for (let r = 0; r < B.ROWS; r++) for (let c = 0; c < B.COLS; c++) { const k = B.at(c, r); if (k === K.STAIRS || k === K.BRIDGE) { const key = (k === K.STAIRS ? 'сходи' : 'міст') + ' ' + (k === K.STAIRS ? (r < 30 ? 'верх' : r < 45 ? 'середина' : 'низ') + (c < 10 ? ' зовні-ліворуч' : c < 30 ? ' ліворуч' : c < 50 ? ' праворуч' : ' зовні-праворуч') : (r < 35 ? 'острів' + (c < 30 ? ' лівий' : ' правий') : r < 50 ? 'Місячний' : 'кладка')); (groups[key] = groups[key] || []).push([c, r, k]); } }
for (const [name, cells] of Object.entries(groups)) { if (/острів/.test(name)) continue;                           // острів тримається на двох містках: без одного є другий — перевіряється нижче разом
  cells.forEach(([c, r]) => { B.kind[B.idx(c, r)] = K.CLIFF; }); check('без «' + name + '»'); cells.forEach(([c, r, k]) => { B.kind[B.idx(c, r)] = k; }); }
for (const name of ['міст острів лівий', 'міст острів правий']) { const cells = groups[name]; cells.forEach(([c, r]) => { B.kind[B.idx(c, r)] = K.WATER; }); check('без «' + name + '»'); cells.forEach(([c, r, k]) => { B.kind[B.idx(c, r)] = k; }); }
let cnt = 0; for (let n = 0; n < seen.length; n++) cnt += seen[n];
console.log(`світ ${B.COLS}×${B.ROWS} клітинок (${B.W}×${B.H} од.), модулів ${B.modules.length}, прохідних клітинок ${walk} (досяжних ${cnt}), експонатів ${B.beds.length}, видів ${SP.LIST.length}, місць зупинки ${B.stops.length}, причалів ${B.docks.length}, вузлів систем ${B.nodes.length}, предметів ${B.things.length}`);
console.log(bad.length ? 'BIOSPHERE FAIL\n - ' + bad.join('\n - ') : 'BIOSPHERE OK');
process.exit(bad.length ? 1 : 0);
