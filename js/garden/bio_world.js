/* ============================================================================
 * garden/bio_world.js — БІОСФЕРА: МОДЕЛЬ СВІТУ (NX.bio) — сітка клітинок, рівні, стежки, експонати, системи
 * ----------------------------------------------------------------------------
 * Власник (25.12): ботанічний сад перероблюємо повністю — «BIOSPHERE»: виставковий центр порятунку 42 їстівних видів
 * (не ферма), відкритий світ, який росте модулями; «спершу стежки», Nexi (а згодом і герої) ходить усюди; усе продумано
 * «до гвинтика»: вода, світло, клімат, запилення, сканери — у всього буде опис.
 *
 * Це файл ЛОГІКИ СВІТУ без малювання (його читає і перевірка tools/garden/bio_check.js без браузера):
 *   T                    — клітинка, 16 од. (ті самі одиниці, що в кімнаті: Nexi тут свого звичного розміру).
 *   COLS × ROWS          — сітка світу; вид — «згори під кутом»: тераси йдуть угору екраном, між ними — смуга урвища
 *                          (2 рядки), якою спускаються сходи й водоспади. Рівень висоти клітинки — lvl (0 — низ, 3 — верх).
 *   K                    — типи клітинок: GROUND земля, PATH стежка, PLAZA майданчик, STAIRS сходи, BRIDGE міст (ходять
 *                          усі чотири), WATER вода, FALL водоспад, CLIFF урвище, ROCK скеля, BED грядка-експонат,
 *                          PAD технічний майданчик, RIM край купола (не ходять).
 *   fill / set / at      — запис і читання клітинок; sec — номер сектора клітинки (0 — спільна територія).
 *   SECTORS              — 8 кліматичних секторів (id, колір неону, t °C, h % вологості, світло, ґрунт).
 *   beds                 — місця експонатів: { id виду, sec, c, r, w, h, soil, stop: клітинка стежки, звідки дивляться }.
 *   stops                — де можна стати: 'view' (оглядові), 'work' (робочі місця біля техніки — на майбутнє героям),
 *                          'bed' (біля експоната).
 *   nodes, pipes         — вузли й магістралі систем (вода, енергія, дані, клімат) — закладені разом зі стежками.
 *   things               — високі предмети (ліхтарі, таблички, брама, сакура…): їх малює garden/bio_art.js окремими
 *                          спрайтами й сортує за глибиною разом із персонажами.
 *   docks                — причали: куди чіпляється новий сектор без перебудови старого (addModule).
 *   walkable / reach     — прохідність і пошук «куди можна дійти» (перевірка: з острова досяжне все).
 * Світ збирає garden/bio_layout.js; новий модуль = один виклик NX.bio.addModule({ id, build(B) }).
 * ========================================================================== */
NX.bio = (() => {
  const T = 16, COLS = 60, ROWS = 74;
  const K = { VOID: 0, GROUND: 1, PATH: 2, PLAZA: 3, STAIRS: 4, BRIDGE: 5, WATER: 6, FALL: 7, CLIFF: 8, ROCK: 9, BED: 10, PAD: 11, RIM: 12 };
  const WALK = new Set([K.PATH, K.PLAZA, K.STAIRS, K.BRIDGE]);
  const N = COLS * ROWS, kind = new Uint8Array(N), lvl = new Int8Array(N), sec = new Uint8Array(N), under = new Uint8Array(N), tag = new Uint8Array(N);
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
  const beds = [], stops = [], nodes = [], pipes = [], things = [], docks = [], modules = [];
  const i = (c, r) => r * COLS + c, inb = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
  const B = {
    T, COLS, ROWS, W: COLS * T, H: ROWS * T, K, SECTORS, kind, lvl, sec, under, tag, beds, stops, nodes, pipes, things, docks, modules,
    at: (c, r) => (inb(c, r) ? kind[i(c, r)] : K.VOID),
    lvlAt: (c, r) => (inb(c, r) ? lvl[i(c, r)] : 0),
    secAt: (c, r) => (inb(c, r) ? sec[i(c, r)] : 0),
    underAt: (c, r) => (inb(c, r) ? under[i(c, r)] : 0),
    tagAt: (c, r) => (inb(c, r) ? tag[i(c, r)] : 0),
    walkable: (c, r) => inb(c, r) && WALK.has(kind[i(c, r)]),
    sector: id => SECTORS.find(s => s.id === id),
    /** Одна клітинка: тип k; o.lvl — рівень, o.sec — сектор, o.tag — варіант малювання. Міст пам'ятає, що під ним. */
    set(c, r, k, o) {
      if (!inb(c, r)) return; const n = i(c, r);
      if (k === K.BRIDGE && kind[n] !== K.BRIDGE) under[n] = kind[n];
      kind[n] = k; if (o) { if (o.lvl != null) lvl[n] = o.lvl; if (o.sec != null) sec[n] = o.sec; if (o.tag != null) tag[n] = o.tag; }
    },
    /** Прямокутник клітинок c0..c1 × r0..r1 (включно). */
    fill(c0, r0, c1, r1, k, o) { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) B.set(c, r, k, o); },
    /** Експонат: грядка w×h клітинок під один вид; stop — клітинка стежки, звідки на нього дивляться (під грядкою). */
    bed(id, s, c, r, w, h, soil) {
      B.fill(c, r, c + w - 1, r + h - 1, K.BED, { sec: s.n, tag: beds.length + 1 });
      const b = { id, sec: s.id, c, r, w, h, soil, stop: [c + (w >> 1), r + h + (h < 3 ? 1 : 0)] };
      beds.push(b); stops.push({ kind: 'bed', id, sec: s.id, c: b.stop[0], r: b.stop[1] }); return b;
    },
    stop(kindOf, id, c, r, s) { stops.push({ kind: kindOf, id, sec: s || null, c, r }); },
    node(sys, id, c, r, s) { nodes.push({ sys, id, sec: s || null, c, r }); },
    pipe(sys, pts) { pipes.push({ sys, pts }); },
    thing(type, c, r, o) { const th = Object.assign({ type, c, r }, o); things.push(th); return th; },
    dock(id, c, r, side) { docks.push({ id, c, r, side, free: true }); },
    /** Новий модуль світу: його build(B) дописує клітинки, експонати, вузли. Старі модулі не перебудовуються. */
    addModule(m) { modules.push(m); m.build(B); return m; },
    /** Куди можна дійти з клітинки (c, r) стежками, сходами й мостами — обхід у ширину, 4 напрямки. */
    reach(c, r) {
      const seen = new Uint8Array(N), q = [i(c, r)]; if (!B.walkable(c, r)) return seen; seen[q[0]] = 1;
      for (let h = 0; h < q.length; h++) { const n = q[h], cc = n % COLS, rr = (n / COLS) | 0;
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c2 = cc + dc, r2 = rr + dr; if (B.walkable(c2, r2) && !seen[i(c2, r2)]) { seen[i(c2, r2)] = 1; q.push(i(c2, r2)); } } }
      return seen;
    },
    idx: i,
  };
  return B;
})();
