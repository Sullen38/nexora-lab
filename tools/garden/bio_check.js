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
const near = (seen, c, r) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (c + a >= 0 && r + b >= 0 && c + a < B.COLS && r + b < B.ROWS && seen[B.idx(c + a, r + b)]) return true; return false; };
const check = label => { const seen = B.reach(...B.entry), miss = targets().filter(([, c, r]) => B.walkable(c, r) && !near(seen, c, r)).map(t => t[0]); if (miss.length) bad.push(label + ': недосяжні ' + miss.join(', ')); return seen; };
const seen = check('мережа'); for (const [n, c, r] of targets()) if (!B.walkable(c, r)) bad.push('місце не на стежці: ' + n + ' (' + c + ',' + r + ')');
if (SP.LIST.length !== 42) bad.push('видів ' + SP.LIST.length + ', а не 42');
for (const s of SP.LIST) { const n = B.beds.filter(b => b.id === s.id).length; if (n !== 1) bad.push('вид ' + s.id + ': лож ' + n); const b = B.beds.find(x => x.id === s.id); if (b && b.sec !== s.sec) bad.push('вид ' + s.id + ' не у своєму секторі'); }
// норми розстановки (власник 28.12): горщик не заходить на бруківку (запас B.NORM.CLEAR клітинки), горщики не ближче .8 клітинки один до одного,
// у кожній зоні розставлені дзеркально відносно вертикальної осі кільця
{ const N = B.NORM || { CLEAR: .5 }, half = s => (s.w - 1.25) / 2 + .125;
  for (const b of B.beds) { let worst = 9; for (const s of B.strokes) { if (s.bridge) continue; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, d = B.geo.dist(s.poly, b.x + Math.cos(a) * b.rx, b.y + Math.sin(a) * b.ry) - half(s); if (d < worst) worst = d; } }
    if (worst < N.CLEAR) bad.push('горщик ' + b.id + ' заблизько до бруківки: ' + worst.toFixed(2)); }
  for (let i = 0; i < B.beds.length; i++) for (let j = i + 1; j < B.beds.length; j++) { const p = B.beds[i], q = B.beds[j]; if (p.sec !== q.sec) continue; const dx = Math.abs(p.x - q.x) - p.rx - q.rx, dy = Math.abs(p.y - q.y) - p.ry - q.ry; if (dx < .8 && dy < .8 && !B.domes.some(d => d.sec === p.sec)) bad.push('горщики ' + p.id + ' і ' + q.id + ' заблизько: ' + Math.max(dx, dy).toFixed(2)); }
  for (const g of B.secGeo) { const bs = B.beds.filter(b => b.sec === g.sec), inRing = bs.filter(b => Math.abs(b.y - g.cy) < 3 && Math.abs(b.x - g.cx) < 7), mx = inRing.reduce((a, b) => a + b.x, 0) / (inRing.length || 1); if (inRing.length && Math.abs(mx - g.cx) > .05) bad.push('зона ' + g.sec + ': горщики в кільці не відцентровані (' + (mx - g.cx).toFixed(2) + ')'); } }
B.beds.forEach((b, n) => { if (!SP.get(b.id)) bad.push('ложе без виду: ' + b.id); if (!b.stop) bad.push('до ложа ' + b.id + ' немає підходу'); else if (b.stopDist > 4.9) bad.push('ложе ' + b.id + ' задалеко від стежки: ' + b.stopDist.toFixed(1));
  let cells = 0, lost = 0; for (let r = Math.floor(b.y - b.ry); r <= b.y + b.ry; r++) for (let c = Math.floor(b.x - b.rx); c <= b.x + b.rx; c++) { const dx = (c + .5 - b.x) / b.rx, dy = (r + .5 - b.y) / b.ry; if (dx * dx + dy * dy <= 1) { cells++; if (B.at(c, r) !== K.BED || B.tagAt(c, r) !== n + 1) lost++; } } if (lost) bad.push('ложе ' + b.id + ': ' + lost + ' з ' + cells + ' клітинок зайнято іншим (стежка, вода, стіна чи сусіднє ложе)'); });
let walk = 0, thin = 0, cnt = 0; for (let r = 0; r < B.ROWS; r++) for (let c = 0; c < B.COLS; c++) if (B.walkable(c, r)) { walk++; if (!B.wide(c, r)) thin++; if (seen[B.idx(c, r)]) cnt++; }
// два шляхи: без будь-яких одних сходів чи одного мосту все лишається досяжним
const groups = {}; for (let r = 0; r < B.ROWS; r++) for (let c = 0; c < B.COLS; c++) { const k = B.at(c, r); if (k === K.STAIRS || k === K.BRIDGE) { const key = (k === K.STAIRS ? 'сходи ' + B.stairs[B.tagAt(c, r) - 1].id : 'міст ' + B.strokes[B.tagAt(c, r) - 1].id); (groups[key] = groups[key] || []).push([c, r, k]); } }
for (const [name, cells] of Object.entries(groups)) { cells.forEach(([c, r]) => { B.kind[B.idx(c, r)] = K.CLIFF; }); check('без «' + name + '»'); cells.forEach(([c, r, k]) => { B.kind[B.idx(c, r)] = k; }); }
// хода: від острова є шлях до кожного експоната, і від брами гостей теж
let rl = 0; for (const b of B.beds) { if (!b.stop) continue; const p = B.route(B.entry[0], B.entry[1], b.stop[0] + .5, b.stop[1] + .5), q = B.route(B.guestEntry[0], B.guestEntry[1], b.stop[0] + .5, b.stop[1] + .5); if (!p) bad.push('немає шляху від острова до ' + b.id); if (!q) bad.push('немає шляху від брами до ' + b.id); if (p) rl += p.length; }
console.log(`світ ${B.COLS}×${B.ROWS} клітинок (${B.W}×${B.H} од.), модулів ${B.modules.length}, стежок-кривих ${B.strokes.length}, сходів ${B.stairs.length}, прохідних клітинок ${walk} (досяжних персонажу завширшки 2 клітинки: ${cnt}; вузьких крайових: ${thin}), експонатів ${B.beds.length}, видів ${SP.LIST.length}, місць зупинки ${B.stops.length}, причалів ${B.docks.length}, вузлів систем ${B.nodes.length}, предметів ${B.things.length}`);
console.log(bad.length ? 'BIOSPHERE FAIL\n - ' + bad.join('\n - ') : 'BIOSPHERE OK');
process.exit(bad.length ? 1 : 0);
