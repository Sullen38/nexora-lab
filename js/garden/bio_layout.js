/* ============================================================================
 * garden/bio_layout.js — БІОСФЕРА: РОЗКЛАДКА СВІТУ (модулі NX.bio) — файл даних
 * ----------------------------------------------------------------------------
 * Схему підтвердив власник 25.12: віссю світу тече КАСКАДНИЙ СТРУМОК — зі скелі вгорі, повз острів із сакурою-ліфтом,
 * у теплий став унизу; вісім секторів стоять терасами на двох берегах (зверху прохолодні, донизу тепліші); три мости;
 * унизу біля ставу — Брама гостей (окремий вхід героям, «спить» до розділу після вечірки й супергероїв).
 * СПЕРШУ СТЕЖКИ: кожен модуль спочатку кладе стежки, тоді експонати — до кожного є підхід.
 *
 *   колонки:  0–1 причали · 2–17 лівий сектор · 18–20 ліва алея · 21–22 берег (вузли систем) · 23–36 вода ·
 *             37–38 берег · 39–41 права алея · 42–57 правий сектор · 58–59 причали
 *   рядки:    0–5 скеля з водоспадом (сховище насіння й лабораторія) · 6–19 тераса 3 (гриби | коренеплоди) ·
 *             20–21 урвище · 22–35 тераса 2 (зернові | зелень; озеро з островом) · 36–37 урвище ·
 *             38–51 тераса 1 (плодові овочі | сад; Місячний міст) · 52–53 урвище ·
 *             54–69 тераса 0 (суха зона | тропіки; теплий став, кладка, Брама гостей) · 70–73 край купола
 * Модулі: base (рельєф і вода), paths (алеї, сходи, мости), сектори s1…s8, core (острів, брама, вузли систем), decor.
 * Новий сектор згодом — addModule біля вільного причалу (B.docks), без перебудови цих.
 * ========================================================================== */
(() => {
  const B = NX.bio, K = B.K, S = B.SECTORS;
  const TIER = [{ r0: 54, r1: 69, lvl: 0 }, { r0: 38, r1: 51, lvl: 1 }, { r0: 22, r1: 35, lvl: 2 }, { r0: 6, r1: 19, lvl: 3 }];
  const CLIFF = [[52, 53, 0], [36, 37, 1], [20, 21, 2]];                 // рядки урвища й рівень під ним
  const mir = (c, w = 1) => 59 - c - (w - 1);                            // дзеркало колонки для правого берега
  B.TIER = TIER;

  // ---------- рельєф і вода ----------
  B.addModule({ id: 'base', build() {
    B.fill(0, 0, 59, 5, K.ROCK, { lvl: 4 });
    for (const t of TIER) B.fill(0, t.r0, 59, t.r1, K.GROUND, { lvl: t.lvl });
    for (const [a, b, l] of CLIFF) B.fill(0, a, 59, b, K.CLIFF, { lvl: l });
    B.fill(0, 70, 59, 73, K.RIM, { lvl: 0 });
    B.fill(28, 2, 31, 5, K.FALL, { tag: 1 });                            // верхній водоспад зі скелі
    B.fill(25, 6, 34, 10, K.WATER); B.fill(28, 11, 31, 19, K.WATER);     // чаша під водоспадом і струмок
    B.fill(28, 20, 31, 21, K.FALL); B.fill(28, 22, 31, 22, K.WATER);
    B.fill(23, 23, 36, 34, K.WATER);                                     // озеро з островом
    B.fill(28, 35, 31, 35, K.WATER); B.fill(28, 36, 31, 37, K.FALL);
    B.fill(27, 38, 32, 51, K.WATER); B.fill(27, 52, 32, 53, K.FALL);     // ширший струмок і нижній водоспад
    B.fill(23, 54, 36, 64, K.WATER);                                     // теплий став
    const soft = (c, r, dc, dr, n, lvl) => { for (let a = 0; a < n; a++) for (let b = 0; a + b < n; b++) B.set(c + a * dc, r + b * dr, K.GROUND, { lvl }); };   // округлити кут водойми
    soft(23, 23, 1, 1, 3, 2); soft(36, 23, -1, 1, 3, 2); soft(23, 34, 1, -1, 3, 2); soft(36, 34, -1, -1, 3, 2);
    soft(23, 64, 1, -1, 3, 0); soft(36, 64, -1, -1, 3, 0); soft(25, 10, 1, -1, 2, 3); soft(34, 10, -1, -1, 2, 3); soft(25, 6, 1, 1, 1, 3); soft(34, 6, -1, 1, 1, 3);
  } });

  // ---------- стежки: алеї, сходи, мости ----------
  B.addModule({ id: 'paths', build() {
    for (const t of TIER) for (const c0 of [18, 39]) B.fill(c0, t.lvl === 3 ? 7 : t.r0, c0 + 2, Math.min(t.r1, 66), K.PATH);          // дві алеї вздовж берегів
    for (const [a, b] of CLIFF) for (const c0 of [18, 39]) B.fill(c0, a, c0 + 2, b, K.STAIRS);                       // сходи алей
    for (const [a, b] of CLIFF) { B.fill(2, a, 3, b, K.STAIRS, { tag: 1 }); B.fill(56, a, 57, b, K.STAIRS, { tag: 1 }); }   // зовнішні пандуси — другий шлях
    // острівні містки (тераса 2)
    B.fill(21, 28, 22, 29, K.PATH); B.fill(37, 28, 38, 29, K.PATH);
    B.fill(23, 28, 26, 29, K.BRIDGE, { tag: 1 }); B.fill(33, 28, 36, 29, K.BRIDGE, { tag: 1 });
    // Місячний міст (тераса 1)
    B.fill(21, 44, 24, 45, K.PATH); B.fill(35, 44, 38, 45, K.PATH);
    B.fill(25, 44, 34, 45, K.BRIDGE, { tag: 2 });
    // зигзагоподібна кладка над ставом (тераса 0)
    B.fill(21, 60, 22, 61, K.PATH); B.fill(37, 60, 38, 61, K.PATH);
    B.fill(23, 60, 26, 61, K.BRIDGE, { tag: 3 }); B.fill(25, 57, 26, 59, K.BRIDGE, { tag: 3 }); B.fill(25, 57, 34, 58, K.BRIDGE, { tag: 3 });
    B.fill(33, 57, 34, 61, K.BRIDGE, { tag: 3 }); B.fill(33, 60, 36, 61, K.BRIDGE, { tag: 3 });
    // верхній променад: оглядові майданчики біля чаші, підхід до сховища насіння й лабораторії
    B.fill(21, 7, 24, 8, K.PATH); B.fill(35, 7, 38, 8, K.PATH); B.fill(22, 6, 24, 6, K.PATH); B.fill(35, 6, 37, 6, K.PATH);
    // низ: набережна повз Браму гостей
    B.fill(21, 65, 38, 66, K.PATH);
    B.stop('view', 'pool-l', 24, 8); B.stop('view', 'pool-r', 35, 8); B.stop('view', 'moon', 29, 44); B.stop('view', 'zigzag', 29, 57);
  } });

  // ---------- сектори ----------
  // spots: [вид, смуга 'A' (верхня) | 'B' (нижня), колонка лівого берега, ширина, ґрунт]
  function sector(sn, tier, right, spots) {
    const s = S[sn - 1], t = TIER[tier], r0 = t.r0, X = (c, w) => (right ? mir(c, w) : c);
    const row = (a, b, c0, c1) => B.fill(Math.min(X(c0), X(c1)), r0 + a, Math.max(X(c0), X(c1)), r0 + b, K.PATH);
    return { id: 's' + sn, sector: s, build() {
      B.fill(right ? 42 : 0, r0, right ? 59 : 17, Math.min(t.r1, r0 + 13), K.GROUND, { sec: s.n });
      row(tier === 3 ? 1 : 0, tier === 0 ? 12 : 13, 2, 3);                // зовнішня стежка сектора — до пандусів на урвищах
      row(1, 2, 2, 17); row(11, 12, 2, 17);                              // верхня й нижня — разом з алеєю це кільце довкола експонатів
      row(6, 7, 0, 17);                                                  // середня — до причалу на краю світу
      for (const [id, strip, c, w, soil] of spots) {
        const h = w >= 3 ? 3 : 2, r = r0 + (strip === 'A' ? 3 : 8);
        B.bed(id, s, X(c, w), r, w, h, soil);
      }
      B.dock('d' + sn, right ? 59 : 0, r0 + 6, right ? 'E' : 'W');
      B.fill(Math.min(X(21), X(22)), r0 + 3, Math.max(X(21), X(22)), r0 + 4, K.PAD, { sec: s.n });   // вузол клімату сектора на березі
      B.node('climate', s.id, X(21), r0 + 3, s.id); B.stop('work', s.id + '-node', X(20), r0 + 4, s.id);
      B.thing('sign', X(10), r0 + 1, { sec: s.id });                     // вивіска сектора над верхньою стежкою
      B.thing('console', right ? 38 : 22, r0 + 4.9, { sec: s.id });
    } };
  }
  B.addModule(sector(1, 3, false, [['champignon', 'A', 4, 3, 'compost'], ['oyster', 'A', 9, 3, 'straw'], ['shiitake', 'A', 14, 3, 'logs']]));
  B.addModule(sector(2, 3, true, [['carrot', 'A', 4, 2, 'earth'], ['beet', 'A', 9, 2, 'earth'], ['radish', 'A', 14, 2, 'earth'],
    ['potato', 'B', 4, 2, 'ridge'], ['onion', 'B', 9, 2, 'earth'], ['garlic', 'B', 14, 2, 'earth']]));
  B.addModule(sector(3, 2, false, [['wheat', 'A', 4, 2, 'dry'], ['barley', 'A', 7, 2, 'dry'], ['buckwheat', 'A', 10, 2, 'dry'], ['maize', 'A', 13, 2, 'dry'],
    ['pea', 'B', 4, 2, 'dry'], ['sunflower', 'B', 7, 2, 'dry'], ['rice', 'B', 12, 3, 'paddy']]));
  B.addModule(sector(4, 2, true, [['lettuce', 'A', 4, 2, 'lush'], ['spinach', 'A', 7, 2, 'lush'], ['kale', 'A', 10, 2, 'lush'], ['arugula', 'A', 13, 2, 'lush'], ['basil', 'A', 16, 2, 'lush'],
    ['mint', 'B', 4, 2, 'lush'], ['dill', 'B', 7, 2, 'lush'], ['parsley', 'B', 10, 2, 'lush'], ['lavender', 'B', 15, 2, 'gravel']]));
  B.addModule(sector(5, 1, false, [['tomato', 'A', 4, 2, 'coco'], ['cucumber', 'A', 9, 2, 'coco'], ['pepper', 'A', 14, 2, 'coco'],
    ['chili', 'B', 4, 2, 'coco'], ['eggplant', 'B', 9, 2, 'coco'], ['melon', 'B', 13, 3, 'warm']]));
  B.addModule(sector(6, 1, true, [['apple', 'A', 4, 3, 'grass'], ['pear', 'A', 9, 3, 'grass'], ['grape', 'A', 14, 3, 'grass'],
    ['strawberry', 'B', 5, 2, 'mulch'], ['blueberry', 'B', 11, 2, 'acid']]));
  B.addModule(sector(7, 0, false, [['date', 'A', 5, 3, 'sand'], ['fig', 'A', 12, 3, 'sand'], ['pomegranate', 'B', 8, 3, 'sand']]));
  B.addModule(sector(8, 0, true, [['banana', 'A', 5, 3, 'humus'], ['cacao', 'A', 12, 3, 'humus'], ['coffee', 'B', 8, 3, 'humus']]));

  // ---------- серце світу: острів, брама, вузли систем ----------
  B.addModule({ id: 'core', build() {
    B.fill(27, 26, 32, 31, K.PLAZA, { lvl: 2, tag: 1 });                 // острів сакури — сюди Nexi приїжджає ліфтом
    B.thing('sakura', 30, 28.4, {}); B.stop('view', 'island', 29, 30);
    B.entry = [29, 30];                                                  // звідки починає Nexi
    B.fill(26, 65, 33, 67, K.PLAZA, { tag: 2 });                         // майданчик Брами гостей
    B.fill(27, 63, 32, 64, K.RIM, { tag: 2 });                           // кам'яний причіл брами над ставом: вона стоїть лицем до нас, гості виходять на майданчик
    B.thing('gate', 30, 65, {}); B.stop('view', 'gate', 29, 66); B.guestEntry = [29, 65];
    B.thing('pavilion', 30, 45.2, {}); B.thing('moonrail', 30, 46, {});  // альтанка й передній поручень Місячного мосту
    B.thing('door', 23, 5, { id: 'vault', col: '#3be8ff' }); B.thing('door', 36, 5, { id: 'lab', col: '#ff5ad6' });   // сховище насіння й лабораторія в скелі
    B.node('keep', 'vault', 23, 5); B.node('data', 'lab', 36, 5);
    B.stop('work', 'vault', 23, 6); B.stop('work', 'lab', 36, 6);
    // вода: став → насос і фільтри → магістраль уздовж лівого берега вгору → резервуар на скелі → сектори → дренаж у струмок
    B.fill(21, 55, 22, 58, K.PAD, { tag: 2 }); B.node('water', 'filters', 21, 56); B.thing('filters', 22, 57.2, {}); B.stop('work', 'filters', 20, 57);
    B.node('water', 'reservoir', 26, 4); B.thing('tank', 26, 5.7, {});
    B.pipe('water', [[22.6, 58], [22.6, 6]]);
    // енергія й дані: геотермальна станція в скелі → кабель-канал уздовж правого берега вниз
    B.fill(37, 55, 38, 58, K.PAD, { tag: 3 }); B.node('power', 'geo', 37, 56); B.thing('geo', 38, 57.2, {}); B.stop('work', 'geo', 39, 57);
    B.pipe('power', [[37.4, 6], [37.4, 58]]);
  } });

  // ---------- декор: ліхтарі, причали, зелень берегів (лише фон — їстівне стоїть на грядках) ----------
  B.addModule({ id: 'decor', build() {
    const h = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    for (const t of TIER) for (const d of t.lvl ? (t.lvl === 3 ? [11] : [1, 11]) : []) { B.thing('lantern', 21.5, t.r0 + d + .8, {}); B.thing('lantern', 38.5, t.r0 + d + .8, {}); }   // ліхтарі вздовж алей, на березі
    for (const [c, r] of [[22.5, 27.9], [22.5, 30.8], [37.5, 27.9], [37.5, 30.8], [24.5, 43.9], [24.5, 46.8], [35.5, 43.9], [35.5, 46.8], [22.4, 64.8], [37.6, 64.8], [25.6, 68.6], [34.4, 68.6]]) B.thing('lantern', c, r, { warm: true });
    for (const d of B.docks) B.thing('dock', d.side === 'W' ? 1 : 59, d.r + .1, { side: d.side, id: d.id });
    let n = 0;
    for (let r = 6; r <= 69; r++) for (let c = 0; c < 60; c++) {
      if (B.at(c, r) !== K.GROUND) continue; n++;
      const edge = c < 2 || c > 57, bank = (c >= 21 && c <= 26) || (c >= 33 && c <= 38), top = TIER.some(t => r === t.r0), v = h(n * 3.7 + c * 13 + r * 7);
      if (B.walkable(c, r + 1) && v > .5) continue;                      // не затуляти підхід до стежки знизу
      if (bank && v < .13) B.thing(v < .022 ? 'sakura-s' : v < .07 ? 'rock' : 'fern', c + .5, r + .9, { v });
      else if (edge && v < .3) B.thing(v < .12 ? 'bamboo' : 'fern', c + .5, r + .9, { v });
      else if (top && !bank && v < .1) B.thing(v < .05 ? 'rock' : 'fern', c + .5, r + .9, { v });
    }
    for (let r = 6; r <= 64; r++) for (let c = 23; c <= 36; c++) {            // вода: лотоси на тихій воді, камені в течії
      if (B.at(c, r) !== K.WATER || B.at(c, r - 1) !== K.WATER || B.at(c, r + 1) !== K.WATER) continue; const v = h(c * 31 + r * 17), still = r >= 54 || (r >= 23 && r <= 34);
      if (still ? v < .09 : v < .05) B.thing(still ? 'lotus' : 'wrock', c + .2 + h(c + r) * .6, r + .5 + h(c * r) * .4, { v: h(c * 7 + r) });
    }
  } });
})();
