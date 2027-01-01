/* ============================================================================
 * garden/bio_world.js — БІОСФЕРА: МОДЕЛЬ СВІТУ (NX.bio) — живі форми → сітка клітинок, рівні, стежки, експонати, системи
 * ----------------------------------------------------------------------------
 * Власник (25.12): ботанічний сад перероблюємо повністю — «BIOSPHERE»: виставковий центр порятунку 42 їстівних видів
 * (не ферма), відкритий світ, який росте модулями; «спершу стежки», Nexi (а згодом і герої) ходить усюди; усе продумано
 * «до гвинтика». Після першого показу: «воно ж не буде таке рівне» — тому світ описано НЕ клітинками, а ЖИВИМИ ФОРМАМИ:
 * стежки — плавні криві з шириною, вода — русло-крива й округлі плеса, тераси — хвилясті краї з підпірною стіною,
 * експонати — овальні кам'яні ложа. Сітка клітинок (для ходи, зіткнень і перевірки) ВИВОДИТЬСЯ з цих форм (raster):
 * малюнок (garden/bio_art.js) і прохідність беруться з одних і тих самих даних, тож не розходяться.
 *
 * Це файл ЛОГІКИ без малювання (його читає і перевірка tools/garden/bio_check.js без браузера):
 *   T, COLS × ROWS        — клітинка 16 од. (одиниці кімнати: Nexi тут свого звичного розміру) і розмір світу.
 *   geo                   — геометрія: spline (крива через точки), dist (відстань до ламаної), blob (округла пляма).
 *   K                     — типи клітинок: GROUND, PATH, PLAZA, STAIRS, BRIDGE (ходять), WATER, FALL, CLIFF (підпірна
 *                           стіна), ROCK, BED, PAD, RIM (не ходять).
 *   edges                 — краї терас: y = f(x), під кожним стіна заввишки WALL клітинок; lvlAt — рівень висоти точки.
 *   stroke / water / plaza / stair / bed / dome — додати форму; raster() — перерахувати сітку з усіх форм.
 *   SECTORS, secGeo       — 8 кліматичних секторів і їхні плями на землі (sec — серцевина сектора, для логіки).
 *   zone, zoneAt          — КЛІМАТИЧНА ЗОНА кожної клітинки (власник 27.12: «кожна зона — повністю свій клімат»): уся
 *                           половина тераси від краю світу до води належить своєму сектору — земля, зелень, дерева.
 *   pipeHidden            — де труба йде під землею: на підпірних стінах труб немає (власник 27.12).
 *   beds, stops, nodes, pipes, things, docks — експонати, місця зупинки ('view' оглядові, 'work' робочі — на майбутнє
 *                           героям, 'bed' біля експоната), вузли й магістралі систем, високі предмети, причали.
 *   walkable / wide / reach — прохідність; wide — клітинка, де проходить персонаж завширшки 2 клітинки; reach — куди
 *                           такий персонаж дійде.
 *   nearest / los / route — хода: найближче місце, де можна стати; пряма видимість; шлях A* зі спрямленням.
 * Світ збирає garden/bio_layout.js; новий модуль = NX.bio.addModule({ id, build(B) }) + raster().
 * ========================================================================== */
NX.bio = (() => {
  const T = 16, COLS = 84, ROWS = 119, WALL = 5 /* скелі між терасами вищі (власник 29.12; було 3) */;   /* «великий сад» (власник 28.12): ділянка 84×119 замість 60×86 — у 1,4 раза ширша й довша */
  const K = { VOID: 0, GROUND: 1, PATH: 2, PLAZA: 3, STAIRS: 4, BRIDGE: 5, WATER: 6, FALL: 7, CLIFF: 8, ROCK: 9, BED: 10, PAD: 11, RIM: 12 };
  const WALK = new Set([K.PATH, K.PLAZA, K.STAIRS, K.BRIDGE]);
  const N = COLS * ROWS, kind = new Uint8Array(N), lvl = new Int8Array(N), sec = new Uint8Array(N), tag = new Uint8Array(N), zone = new Uint8Array(N);
  const SECTORS = [
    { id: 'mush', n: 1, col: '#b48cff', t: 14, h: 92, light: 'dim', soil: 'moss' },       // гриби: прохолодно, темно, туман
    { id: 'roots', n: 2, col: '#ffb46a', t: 15, h: 60, light: 'cool', soil: 'earth' },    // коренеплоди й цибулини: пухкий ґрунт
    { id: 'grain', n: 3, col: '#ffe27a', t: 20, h: 45, light: 'bright', soil: 'dry' },    // зернові й насіння: сухо, багато світла
    { id: 'greens', n: 4, col: '#3bff8a', t: 19, h: 65, light: 'soft', soil: 'lush' },    // зелень і трави: м'яке світло
    { id: 'fruitveg', n: 5, col: '#ff6a5a', t: 25, h: 68, light: 'warm', soil: 'warm' },  // плодові овочі: тепло, шпалери
    { id: 'orchard', n: 6, col: '#ff86c4', t: 21, h: 58, light: 'warm', soil: 'grass' },  // сад і ягідник
    { id: 'dry', n: 7, col: '#ffc94d', t: 33, h: 22, light: 'hot', soil: 'sand' },        // сухий клімат: пісок і каміння
    { id: 'tropic', n: 8, col: '#7aff9a', t: 28, h: 88, light: 'shade', soil: 'humus' },  // тропіки: волого, напівтінь
  ];
  // ---------- геометрія (одиниці — клітинки, дробові) ----------
  const geo = {
    /** Плавна крива через точки (Катмулл — Ром) → густа ламана; closed — замкнене кільце. */
    spline(p, closed) {
      const n = p.length, out = [], g = i => (closed ? p[(i % n + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
      for (let i = 0; i < (closed ? n : n - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
        for (let s = 0; s < 8; s++) { const t = s / 8, t2 = t * t, t3 = t2 * t;
          out.push([.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t3),
            .5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3)]); } }
      out.push(closed ? out[0].slice() : p[n - 1].slice()); return out;
    },
    /** Відстань від точки до ламаної. */
    dist(poly, x, y) {
      let best = 1e9; for (let i = 0; i < poly.length - 1; i++) { const ax = poly[i][0], ay = poly[i][1], dx = poly[i + 1][0] - ax, dy = poly[i + 1][1] - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0, ex = ax + dx * t - x, ey = ay + dy * t - y, d = ex * ex + ey * ey; if (d < best) best = d; }
      return Math.sqrt(best);
    },
    /** Округла пляма з живим краєм: центр, півосі, зерно хвилі, сила хвилі. */
    blob(cx, cy, rx, ry, seed = 0, amp = .08) {
      const k = th => 1 + amp * Math.sin(3 * th + seed) + amp * .6 * Math.sin(5 * th + seed * 2.3), poly = [];
      for (let i = 0; i <= 48; i++) { const th = i / 48 * Math.PI * 2; poly.push([cx + Math.cos(th) * rx * k(th), cy + Math.sin(th) * ry * k(th)]); }
      return { cx, cy, rx, ry, poly, inside(x, y) { const dx = (x - cx) / rx, dy = (y - cy) / ry, th = Math.atan2(dy, dx), r = k(th); return dx * dx + dy * dy <= r * r; } };
    },
  };
  const beds = [], stops = [], nodes = [], pipes = [], things = [], docks = [], modules = [];
  const strokes = [], waters = [], plazas = [], stairs = [], edges = [], secGeo = [], domes = [], solids = [];
  const i = (c, r) => r * COLS + c, inb = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
  const B = {
    T, COLS, ROWS, WALL, W: COLS * T, H: ROWS * T, K, SECTORS, geo, kind, lvl, sec, tag,
    beds, stops, nodes, pipes, things, docks, modules, strokes, waters, plazas, stairs, edges, secGeo, domes, solids,
    ROCK_Y: 6, RIM_Y: 115,
    at: (c, r) => (inb(c, r) ? kind[i(c, r)] : K.VOID),
    secAt: (c, r) => (inb(c, r) ? sec[i(c, r)] : 0),
    /** Кліматична зона клітинки (1…8; 0 — скеля й край купола): тераса визначає пару секторів, берег — який із двох. */
    zoneAt: (c, r) => (inb(c, r) ? zone[i(c, r)] : 0),
    /* зона — це СЕКТОР, який стоїть на цій половині тераси (власник 29.12 переставив зони між поверхами): місце шукаємо за центром плями сектора */
    zoneOf(x, y) { if (y < B.ROCK_Y || y >= B.RIM_Y) return 0; const pos = (px, py) => (edges.length - B.relief(px, py).lvl) * 2 + (px < COLS / 2 ? 1 : 2), p = pos(x, y);
      if (!B.zmap || B.zmap.n !== secGeo.length) { B.zmap = { n: secGeo.length }; for (const g of secGeo) B.zmap[pos(g.cx, g.cy)] = B.sector(g.sec).n; }
      return B.zmap[p] || p; },
    /** Чи схована труба в точці (клітинки). На стіні труб немає: магістраль (main) пірнає в землю трохи перед краєм
     *  тераси й виходить на нижній терасі трохи нижче стіни; відвід — лише якщо сам потрапив на стіну. */
    pipeHidden(x, y, main) { const m = main ? .75 : 0; for (const e of edges) { const ey = e.f(x); if (y > ey - m && y < ey + WALL + m) return true; } return false; },
    tagAt: (c, r) => (inb(c, r) ? tag[i(c, r)] : 0),
    walkable: (c, r) => inb(c, r) && WALK.has(kind[i(c, r)]),
    sector: id => SECTORS.find(s => s.id === id),
    /** Край тераси: під лінією y = f(x) стоїть підпірна стіна заввишки WALL клітинок; lvl — рівень землі над краєм. */
    edge(level, f) { edges.push({ lvl: level, f }); edges.sort((a, b) => a.f(COLS / 2) - b.f(COLS / 2)); },
    /** Що в точці за висотою: { lvl, wall } — рівень землі й чи це стіна. */
    relief(x, y) { let l = edges.length; for (const e of edges) { const ey = e.f(x); if (y < ey) return { lvl: l, wall: false }; if (y < ey + WALL) return { lvl: l - 1, wall: true }; l--; } return { lvl: 0, wall: false }; },
    /** Стежка: крива через точки pts, ширина w клітинок. o.bridge — як малювати настил над водою (1 кам'яний, 2 Місячний, 3 кладка). */
    stroke(id, pts, w, o) { const s = Object.assign({ id, pts, w, poly: geo.spline(pts, o && o.closed), n: strokes.length + 1 }, o); strokes.push(s); return s; },
    /** Вода: русло (крива з шириною) або плесо (пляма). */
    stream(id, pts, w) { const s = { id, type: 'stream', pts, w, poly: geo.spline(pts) }; waters.push(s); return s; },
    pond(id, cx, cy, rx, ry, seed, warm) { const s = Object.assign({ id, type: 'pond', warm }, geo.blob(cx, cy, rx, ry, seed, .06)); waters.push(s); return s; },
    plaza(id, cx, cy, rx, ry, seed) { const s = Object.assign({ id }, geo.blob(cx, cy, rx, ry, seed, .04)); plazas.push(s); return s; },
    /** Непрохідна кам'яна пляма (причіл брами). */
    solid(id, cx, cy, rx, ry) { const s = Object.assign({ id }, geo.blob(cx, cy, rx, ry, 1, .03)); solids.push(s); return s; },
    /** Сходи крізь стіну edges[e]: центр x, ширина w клітинок (прямі, згори вниз). */
    stair(id, e, x, w, o) { const s = Object.assign({ id, e, x, w, n: stairs.length + 1 }, o); stairs.push(s); return s; },
    /** Експонат: овальне кам'яне ложе під один вид (центр x, y; r — розмір у клітинках). */
    bed(id, s, x, y, r, soil) { const b = { id, sec: s.id, x, y, rx: r * 1.15, ry: r * .85, r, soil, stop: null }; beds.push(b); return b; },
    /** Скляний купол над серцевиною сектора (закритий клімат). */
    /* o.h — висота скла в клітинках; o.open — скляна лише задня половина, перед відкритий (грибна зона, власник 01.01) */
    dome(s, cx, cy, rx, ry, col, o) { domes.push(Object.assign({ sec: s.id, cx, cy, rx, ry, col }, o)); },
    sectorGeo(s, cx, cy, right) { const g = Object.assign({ sec: s.id, right }, geo.blob(cx, cy, 10.2 * 1.4, 7.9 * 1.4, s.n * 1.7, .07)); secGeo.push(g); return g; },
    stop(kindOf, id, c, r, s) { stops.push({ kind: kindOf, id, sec: s || null, c: Math.round(c), r: Math.round(r) }); },
    node(sys, id, x, y, s) { nodes.push({ sys, id, sec: s || null, x, y }); },
    pipe(sys, pts, o) { pipes.push(Object.assign({ sys, pts, poly: o && o.sec ? pts : geo.spline(pts) }, o)); },
    thing(type, c, r, o) { const th = Object.assign({ type, c, r }, o); things.push(th); return th; },
    dock(id, c, r, side) { docks.push({ id, c, r, side, free: true }); },
    addModule(m) { modules.push(m); m.build(B); return m; },
    /** Форми → сітка клітинок. Порядок важливий: рельєф, вода, ложа, стежки (над водою — міст, крізь стіну — лише сходи), майданчики. */
    raster() {
      kind.fill(0); lvl.fill(0); sec.fill(0); tag.fill(0); zone.fill(0);
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const x = c + .5, y = r + .5, n = i(c, r);
        if (y < B.ROCK_Y) { kind[n] = K.ROCK; lvl[n] = 4; continue; } if (y >= B.RIM_Y) { kind[n] = K.RIM; continue; }
        const rf = B.relief(x, y); lvl[n] = rf.lvl; kind[n] = rf.wall ? K.CLIFF : K.GROUND; zone[n] = B.zoneOf(x, y);
        for (const g of secGeo) if (g.inside(x, y)) { sec[n] = B.sector(g.sec).n; break; }
        let wet = false; for (const w of waters) if (w.type === 'pond' ? w.inside(x, y) : geo.dist(w.poly, x, y) <= w.w / 2) { wet = true; break; }
        if (wet) kind[n] = rf.wall ? K.FALL : K.WATER;
      }
      if (B.topFall) for (let r = 2; r < B.ROCK_Y; r++) for (let c = 0; c < COLS; c++) if (Math.abs(c + .5 - B.topFall.x) <= B.topFall.w / 2) kind[i(c, r)] = K.FALL;   // верхній водоспад зі скелі
      for (const s of solids) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (s.inside(c + .5, r + .5)) kind[i(c, r)] = K.RIM;
      beds.forEach((b, bi) => { for (let r = Math.floor(b.y - b.ry); r <= b.y + b.ry; r++) for (let c = Math.floor(b.x - b.rx); c <= b.x + b.rx; c++) { const dx = (c + .5 - b.x) / b.rx, dy = (r + .5 - b.y) / b.ry; if (inb(c, r) && dx * dx + dy * dy <= 1) { kind[i(c, r)] = K.BED; tag[i(c, r)] = bi + 1; } } });
      for (const d of domes) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const dx = (c + .5 - d.cx) / d.rx, dy = (r + .5 - d.cy) / d.ry; if (dx * dx + dy * dy <= 1 && kind[i(c, r)] === K.GROUND) kind[i(c, r)] = K.PAD; }   // під куполом не ходять
      for (const s of strokes) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of s.poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
        for (let r = Math.max(0, Math.floor(y0 - s.w)); r <= Math.min(ROWS - 1, y1 + s.w); r++) for (let c = Math.max(0, Math.floor(x0 - s.w)); c <= Math.min(COLS - 1, x1 + s.w); c++) {
          if (geo.dist(s.poly, c + .5, r + .5) > s.w / 2) continue; const n = i(c, r), k = kind[n];
          if (k === K.WATER) { kind[n] = K.BRIDGE; tag[n] = s.n; } else if (k === K.GROUND || k === K.PAD) kind[n] = K.PATH; } }
      for (const s of stairs) { const e = edges[s.e]; for (let c = Math.floor(s.x - s.w / 2); c < s.x + s.w / 2; c++) for (let r = Math.floor(e.f(s.x)) - 1; r <= e.f(s.x) + WALL + 1; r++) { if (!inb(c, r)) continue; const n = i(c, r); if (kind[n] === K.CLIFF) { kind[n] = K.STAIRS; tag[n] = s.n; } else if (kind[n] === K.GROUND) kind[n] = K.PATH; } }
      for (const p of plazas) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (p.inside(c + .5, r + .5) && kind[i(c, r)] !== K.RIM) kind[i(c, r)] = K.PLAZA;
      // місце, звідки дивляться на експонат: найближча клітинка, де проходить персонаж
      for (let n = stops.length - 1; n >= 0; n--) if (stops[n].kind === 'bed') stops.splice(n, 1);
      for (const b of beds) { let best = null, bd = 1e9; for (let r = Math.floor(b.y - 5); r <= b.y + 5; r++) for (let c = Math.floor(b.x - 5); c <= b.x + 5; c++) if (B.wide(c, r)) { const d = Math.hypot(c + .5 - b.x, (r + .5 - b.y) * 1.2) - (r + .5 > b.y ? .4 : 0); if (d < bd) { bd = d; best = [c, r]; } }
        b.stop = best; b.stopDist = bd; if (best) stops.push({ kind: 'bed', id: b.id, sec: b.sec, c: best[0], r: best[1] }); }
    },
    /** Клітинка, де проходить персонаж завширшки 2 клітинки: вона входить у прохідний квадрат 2×2. */
    wide(c, r) { const q = (a, b) => B.walkable(a, b) && B.walkable(a + 1, b) && B.walkable(a, b + 1) && B.walkable(a + 1, b + 1); return q(c, r) || q(c - 1, r) || q(c, r - 1) || q(c - 1, r - 1); },
    /** Куди дійде персонаж завширшки 2 клітинки з (c, r): вузли обходу — квадрати 2×2. Повертає позначки клітинок. */
    reach(c, r) {
      const q = (a, b) => B.walkable(a, b) && B.walkable(a + 1, b) && B.walkable(a, b + 1) && B.walkable(a + 1, b + 1), seenQ = new Uint8Array(N), seen = new Uint8Array(N), list = [];
      for (const [a, b] of [[c, r], [c - 1, r], [c, r - 1], [c - 1, r - 1]]) if (q(a, b) && !seenQ[i(a, b)]) { seenQ[i(a, b)] = 1; list.push([a, b]); }
      for (let h = 0; h < list.length; h++) { const [a, b] = list[h]; seen[i(a, b)] = seen[i(a + 1, b)] = seen[i(a, b + 1)] = seen[i(a + 1, b + 1)] = 1;
        for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a2 = a + da, b2 = b + db; if (inb(a2, b2) && q(a2, b2) && !seenQ[i(a2, b2)]) { seenQ[i(a2, b2)] = 1; list.push([a2, b2]); } } }
      return seen;
    },
    // ---------- хода: пошук шляху для персонажа завширшки 2 клітинки (для Nexi й для будь-кого) ----------
    /** Чи стоїть персонаж у точці (x, y) клітинок: під ним прохідний квадрат 2×2. */
    blockOk(a, b) { return B.walkable(a, b) && B.walkable(a + 1, b) && B.walkable(a, b + 1) && B.walkable(a + 1, b + 1); },
    stand(x, y) { return B.blockOk(Math.round(x - 1), Math.round(y - 1)); },
    /** Найближче місце, де можна стати, до точки (x, y) — у межах rad клітинок; [x, y] або null. */
    nearest(x, y, rad = 4) {
      let best = null, bd = 1e9; for (let b = Math.floor(y - 1 - rad); b <= y - 1 + rad; b++) for (let a = Math.floor(x - 1 - rad); a <= x - 1 + rad; a++) if (inb(a, b) && B.blockOk(a, b)) { const d = Math.hypot(a + 1 - x, b + 1 - y); if (d < bd) { bd = d; best = [a + 1, b + 1]; } }
      return bd <= rad ? best : null;
    },
    /** Пряма видимість між двома місцями: увесь відрізок можна пройти. */
    los(p, q) { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 3); for (let k = 0; k <= n; k++) if (!B.stand(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n)) return false; return true; },
    /** Шлях від (x0, y0) до (x1, y1) у клітинках: A* по квадратах 2×2 у 8 напрямках, далі спрямлення. Масив точок або null. */
    route(x0, y0, x1, y1) {
      const s = B.nearest(x0, y0, 3), g = B.nearest(x1, y1); if (!s || !g) return null;
      const W = COLS, id = (a, b) => b * W + a, sa = s[0] - 1, sb = s[1] - 1, ga = g[0] - 1, gb = g[1] - 1, cost = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), heap = [], done = new Uint8Array(N);
      const push = (n, f) => { heap.push([f, n]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = k * 2 + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top[1]; };
      cost[id(sa, sb)] = 0; push(id(sa, sb), 0);
      while (heap.length) { const n = pop(); if (done[n]) continue; done[n] = 1; const a = n % W, b = (n / W) | 0; if (a === ga && b === gb) break;
        for (let db = -1; db <= 1; db++) for (let da = -1; da <= 1; da++) { if (!da && !db) continue; const a2 = a + da, b2 = b + db; if (!inb(a2, b2) || !B.blockOk(a2, b2)) continue; if (da && db && (!B.blockOk(a + da, b) || !B.blockOk(a, b + db))) continue;
          const c2 = cost[n] + (da && db ? 1.414 : 1), m = id(a2, b2); if (c2 < cost[m]) { cost[m] = c2; from[m] = n; push(m, c2 + Math.hypot(ga - a2, gb - b2)); } } }
      if (cost[id(ga, gb)] > 1e8) return null;
      const raw = []; for (let n = id(ga, gb); n >= 0; n = from[n]) raw.push([n % W + 1, ((n / W) | 0) + 1]); raw.reverse();
      const out = [raw[0]]; for (let k = 0; k < raw.length - 1;) { let j = raw.length - 1; while (j > k + 1 && !B.los(raw[k], raw[j])) j--; out.push(raw[j]); k = j; }
      return out;
    },
    idx: i,
  };
  return B;
})();
