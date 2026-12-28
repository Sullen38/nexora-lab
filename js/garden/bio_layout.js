/* ============================================================================
 * garden/bio_layout.js — БІОСФЕРА: РОЗКЛАДКА СВІТУ (модулі NX.bio) — файл даних
 * ----------------------------------------------------------------------------
 * Схему підтвердив власник 25.12: віссю світу тече КАСКАДНИЙ СТРУМОК — зі скелі вгорі, повз острів із сакурою-ліфтом,
 * у теплий став унизу; вісім секторів стоять терасами на двох берегах (зверху прохолодні, донизу тепліші); три мости;
 * унизу біля ставу — Брама гостей (окремий вхід героям, «спить» до розділу після вечірки й супергероїв).
 * Після першого показу власник: «воно ж не буде таке рівне» — тому тут усе ЖИВИМИ ФОРМАМИ (одиниці — клітинки, дробові):
 * хвилясті краї терас, звивисті алеї, сектор — кільцева стежка довкола серцевини, овальні ложа експонатів усередині
 * кільця й довкола нього. СПЕРШУ СТЕЖКИ: модуль спершу кладе стежки, тоді ложа — до кожного є підхід.
 *
 *   x: 0–1 причали · 3–16 лівий сектор · ≈19–21 ліва алея · 25–35 вода · ≈39–41 права алея · 44–57 правий сектор
 *   y: 0–6 скеля з водоспадом (сховище насіння, лабораторія) · тераса 3 (гриби | коренеплоди) · стіна ≈23 ·
 *      тераса 2 (зернові | зелень; озеро з островом) · стіна ≈43 · тераса 1 (плодові овочі | сад; Місячний міст) ·
 *      стіна ≈62 · тераса 0 (суха зона | тропіки; теплий став, кладка, Брама гостей) · 82–86 край купола
 * Закритий клімат (гриби, суха зона, тропіки) — під скляними куполами: серцевину видно крізь скло, обходять кільцем.
 * Новий сектор згодом — addModule біля вільного причалу (B.docks) + raster(), без перебудови цих.
 * ========================================================================== */
(() => {
  const B = NX.bio, S = B.SECTORS, sin = Math.sin;
  const E = [x => 23 + 1.1 * sin(x * .21 + 1), x => 43 + 1.1 * sin(x * .18 + 2.2), x => 62 + sin(x * .2 + .5)];   // краї терас (згори вниз)
  const CY = [14.5, 34.5, 54, 73.5];                                     // середина тераси 3, 2, 1, 0
  const M = p => p.map(([x, y]) => [60 - x, y]);                         // дзеркало для правого берега
  const PW = 3;                                                        /* ширина всіх стежок і алей — однакова всюди й алеї більше не ширші за стежки зон (власник 28.12) */
  const hsh = n => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // ---------- рельєф і вода ----------
  B.addModule({ id: 'base', build() {
    E.forEach((f, n) => B.edge(3 - n, f));
    B.topFall = { x: 30, w: 3.6 };
    B.pond('pool', 30, 9.3, 4.5, 2.9, 2);   /* чаша вужча: між нею й алеєю лишається бережок (власник 28.12) */
    B.stream('s3', [[30, 6], [30, 10], [29.2, 13.5], [31.3, 17.5], [30.2, 21.5], [30, 24], [30, 27.5]], 3.6);
    B.pond('lake', 30, 34.4, 9.4, 6.5, 5);
    B.stream('s2', [[30, 40], [30.2, 42], [30.2, 47], [31.5, 50.5], [28.7, 55.5], [30, 59.5], [30, 62], [30, 67]], 4.4);
    B.pond('pond', 30, 71.6, 10.6, 5.9, 9, true);
  } });

  // ---------- головні стежки: дві звивисті алеї, сходи, мости, набережна ----------
  const ALLEY = [[22.4, 9.8], [20.4, 10.8], [19.4, 14.5], [19, 19.5], [19, 22], [19, 27.8], [19.8, 31], [20.6, 34.5], [19.6, 38.5], [19.2, 41.5], [19.2, 47.8], [20, 51], [21.2, 54.7], [20.2, 58], [19.6, 60.5], [19.6, 66.8], [19.6, 70], [20.8, 74.8], [24, 78.9], [30, 79.7]];
  B.addModule({ id: 'paths', build() {
    B.stroke('alley-l', ALLEY, PW, { main: true }); B.stroke('alley-r', M(ALLEY), PW, { main: true });
    [[19, 0], [19.2, 1], [19.6, 2]].forEach(([x, e]) => { B.stair('st-l' + e, e, x, 4); B.stair('st-r' + e, e, 60 - x, 4); });
    const pair = (id, pts, w, o) => { B.stroke(id + '-l', pts, w, o); B.stroke(id + '-r', M(pts), w, o); };
    pair('door', [[22.4, 9.8], [22.7, 8], [22.7, 6.6]], PW);                                  // до сховища насіння й лабораторії в скелі
    pair('pool', [[21.5, 10.2], [23, 10.3]], PW);                                             // оглядові місця біля чаші водоспаду
    pair('isle', [[20.6, 34.5], [24, 34.3], [27.6, 34.3]], PW, { bridge: 1 });                // острівні містки
    B.stroke('moon', [[21.2, 54.9], [25, 55], [35, 55], [38.8, 54.9]], PW, { bridge: 2 });    // Місячний міст
    B.stroke('zig', [[19.9, 71.4], [23, 70.2], [25.6, 68.7], [30, 68.1], [34.4, 68.7], [37, 70.2], [40.1, 71.4]], PW, { bridge: 3 });   // кладка над ставом
    B.stop('view', 'pool-l', 22.5, 10.2); B.stop('view', 'pool-r', 37, 10.2); B.stop('view', 'moon', 29.5, 54.6); B.stop('view', 'zigzag', 29.5, 67.8);
  } });

  // ---------- сектори ----------
  // ложа: [вид, місце, розмір, ґрунт]; місце — 'i' + номер усередині кільця або кут довкола кільця в градусах (для лівого берега)
  const INNER = { 1: [[0, 0]], 2: [[-2.5, 0], [2.5, 0]], 3: [[-3, .2], [0, -.4], [3, .2]], 4: [[-1.8, -1.2], [1.8, -1.2], [-1.8, 1.2], [1.8, 1.2]], 6: [[-2.4, -1.25], [0, -1.35], [2.4, -1.25], [-2.4, 1.3], [0, 1.4], [2.4, 1.3]] };
  function sector(sn, tier, right, list, dome) {
    const s = S[sn - 1], cy = CY[3 - tier], cx = right ? 51 : 9, X = x => (right ? 60 - x : x), P = pts => (right ? M(pts) : pts);
    return { id: 's' + sn, sector: s, build() {
      B.sectorGeo(s, cx, cy, right);
      const ring = []; for (let n = 0; n < 10; n++) { const a = n / 10 * Math.PI * 2, k = 1 + .05 * sin(a * 3 + sn); ring.push([cx + Math.cos(a) * 6.6 * k, cy + Math.sin(a) * 4.6 * k]); }
      B.stroke('ring' + sn, ring, PW, { closed: true });                                      // кільцева стежка сектора
      B.stroke('in' + sn, P([[15.7, cy], [17.5, cy + .2], [20.4, cy]]), PW);                    // вхід з алеї
      /* окремої стежки до причалу немає: вона стирчала всередину кільця й ішла в нікуди (власник 28.12) — причал стоїть біля самого кільця */
      if (tier > 0) { const e = 3 - tier, ex = 1.7, ey = E[e](right ? 60 - ex : ex);           // сходи вниз край світу — другий шлях між терасами
        B.stroke('out' + sn, P([[2.4, cy + .6], [ex, cy + 3], [ex, ey + 1], [ex, ey + B.WALL + 1.4], [2.4, CY[3 - tier + 1] - .6]]), PW); B.stair('so' + sn, e, X(ex), 4, { ramp: true }); }
      const inner = list.filter(l => l[1] === 'i'), slots = INNER[inner.length] || []; let k = 0;
      for (const [id, at, r, soil] of list) {
        if (at === 'i') { const p = slots[k++]; B.bed(id, s, cx + (right ? -p[0] : p[0]), cy + p[1], r, soil); }
        else { const a = at * Math.PI / 180; B.bed(id, s, cx + (right ? -1 : 1) * Math.cos(a) * 9.5, cy + Math.sin(a) * 7.2, r, soil); }
      }
      if (dome) B.dome(s, cx, cy, 5, 3, dome);
      B.dock('d' + sn, right ? 57 : 2, Math.round(cy), right ? 'E' : 'W');
      B.thing('sign', X(17.4), cy - 1.5, { sec: s.id });                                       // вивіска сектора біля входу з алеї
      B.thing('console', X(16.6), cy + 1.9, { sec: s.id }); B.node('climate', s.id, X(16.6), cy + 1.9, s.id); B.stop('work', s.id + '-node', X(17.4), cy + .2, s.id);
    } };
  }
  B.addModule(sector(1, 3, false, [['champignon', 'i', 1.15, 'compost'], ['oyster', 'i', 1.15, 'straw'], ['shiitake', 'i', 1.15, 'logs']], '#b48cff'));
  B.addModule(sector(2, 3, true, [['carrot', 'i', 1.05, 'earth'], ['beet', 'i', 1.05, 'earth'], ['radish', 'i', 1.05, 'earth'], ['onion', 'i', 1.05, 'earth'], ['potato', -55, 1.2, 'ridge'], ['garlic', -118, 1.05, 'earth']]));
  B.addModule(sector(3, 2, false, [['wheat', 'i', 1.1, 'dry'], ['buckwheat', 'i', 1.1, 'dry'], ['barley', 'i', 1.1, 'dry'], ['maize', -118, 1.1, 'dry'], ['sunflower', -55, 1.15, 'dry'], ['pea', -90, 1.05, 'dry'], ['rice', 52, 1.35, 'paddy']]));
  B.addModule(sector(4, 2, true, [['lettuce', 'i', .9, 'lush'], ['spinach', 'i', .9, 'lush'], ['kale', 'i', .9, 'lush'], ['arugula', 'i', .9, 'lush'], ['parsley', 'i', .9, 'lush'], ['basil', 'i', .9, 'lush'], ['mint', -118, 1.05, 'lush'], ['dill', -55, 1.05, 'lush'], ['lavender', 52, 1.15, 'gravel']]));
  B.addModule(sector(5, 1, false, [['pepper', 'i', 1.1, 'coco'], ['eggplant', 'i', 1.1, 'coco'], ['chili', 'i', 1.1, 'coco'], ['tomato', -118, 1.05, 'coco'], ['cucumber', -55, 1.1, 'coco'], ['melon', 52, 1.35, 'warm']]));   // високі (томат на шнурі, огірок на сітці) — позаду кільця, кущі — в серцевині: ніхто нікого не затуляє
  B.addModule(sector(6, 1, true, [['apple', 'i', 1.6, 'grass'], ['pear', 'i', 1.6, 'grass'], ['grape', -118, 1.1, 'grass'], ['strawberry', -55, 1.1, 'mulch'], ['blueberry', 52, 1.2, 'acid']]));
  B.addModule(sector(7, 0, false, [['fig', 'i', 1.3, 'sand'], ['date', 'i', 1.3, 'sand'], ['pomegranate', 'i', 1.3, 'sand']], '#ffc94d'));
  B.addModule(sector(8, 0, true, [['cacao', 'i', 1.3, 'humus'], ['banana', 'i', 1.3, 'humus'], ['coffee', 'i', 1.3, 'humus']], '#7aff9a'));

  // ---------- серце світу: острів, брама, вузли систем ----------
  B.addModule({ id: 'core', build() {
    B.plaza('island', 30, 34.4, 3.5, 2.8, 3);                            // острів сакури — сюди Nexi приїжджає ліфтом
    B.thing('sakura', 30, 33.7, {}); B.stop('view', 'island', 29.5, 35.4); B.entry = [29, 35];
    B.solid('pier', 30, 76.6, 3.2, 1.4);                                 // кам'яний причіл брами над ставом: вона стоїть лицем до нас
    B.plaza('gate', 30, 79.6, 4.6, 1.8, 6);                              // майданчик, куди виходять гості
    B.thing('gate', 30, 78, {}); B.stop('view', 'gate', 29.5, 79.6); B.guestEntry = [29, 79];
    B.thing('pavilion', 30, 55.5, {}); B.thing('moonrail', 30, 56.3, {});
    B.thing('door', 22.7, 6, { id: 'vault', col: '#3be8ff' }); B.thing('door', 37.3, 6, { id: 'lab', col: '#ff5ad6' });   // сховище насіння й лабораторія в скелі
    B.node('keep', 'vault', 22.7, 6); B.node('data', 'lab', 37.3, 6); B.stop('work', 'vault', 22.2, 7.2); B.stop('work', 'lab', 36.8, 7.2);
    // вода: став → насос і фільтри → магістраль уздовж лівого берега вгору → резервуар на скелі → сектори → дренаж у струмок
    B.thing('filters', 22.4, 67.4, {}); B.node('water', 'filters', 22.4, 67.4); B.stop('work', 'filters', 20.4, 68);
    B.thing('tank', 26, 5.8, {}); B.node('water', 'reservoir', 26, 5);
    B.pipe('water', [[22.6, 67], [22.2, 60], [23.4, 52], [22.4, 44], [23.6, 36.5], [22.2, 30], [22.6, 22], [23.2, 14], [25.4, 7.4], [26, 6]]);
    // енергія й дані: геотермальна станція → кабель-канал уздовж правого берега
    B.thing('geo', 37.6, 67.4, {}); B.node('power', 'geo', 37.6, 67.4); B.stop('work', 'geo', 39.6, 68);
    B.pipe('power', [[37.4, 67], [37.8, 60], [36.6, 52], [37.6, 44], [36.4, 36.5], [37.8, 30], [37.4, 22], [36.8, 14], [37.3, 7.4]]);
    // відводи від магістралей до вузла клімату кожного сектора (власник 27.12: «комунікацій не видно»): вода — з лівого берега,
    // живлення — з правого; до секторів на другому березі труба й кабель переходять струмок по естакаді
    { const at = (sys, y) => { const m = B.pipes.find(q => q.sys === sys && !q.sec).pts; for (let n = 1; n < m.length; n++) { const a = m[n - 1], b = m[n]; if ((y - a[1]) * (y - b[1]) <= 0) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] || 1); } return m[0][0]; };
      for (const th of B.things) { if (th.type !== 'console') continue; const yw = th.r - .3, ye = th.r + .12, wide = y => { let n = 0; for (let x = 20; x <= 40; x += .5) if (B.waters.some(q => q.type === 'pond' && q.inside(x, y))) n++; return n; };
        // навпроти озера й ставу (і на нижній терасі, куди магістралі не доходять) відвід іде ПІД ЗЕМЛЕЮ й виходить з-під алеї біля самого вузла —
        // жодних естакад через плесо й попід стіною (власник 27.12: труби зі стін прибираємо, краще ховати); деінде — від магістралі, через струмок естакадою
        const under = wide(yw) > 3 || wide(ye) > 3 || th.r > B.pipes[0].pts[0][1], line = (sys, y) => (under ? [[th.c + (th.c < 30 ? 3 : -3), y], [th.c, y]] : [[at(sys, y), y], [th.c, y]]);
        B.pipe('water', line('water', yw), { sec: th.sec }); B.pipe('power', line('power', ye), { sec: th.sec }); B.thing('valve', th.c + (th.c < 30 ? .95 : -.95), th.r - .1, { sec: th.sec }); } }
  } });

  B.raster();

  // ---------- декор: ліхтарі, причали, зелень (лише фон — їстівне стоїть на ложах) ----------
  B.addModule({ id: 'decor', build() {
    const K = B.K, free = (c, r) => B.at(c, r) === K.GROUND, near = (c, r, d, f) => { for (let b = -d; b <= d; b++) for (let a = -d; a <= d; a++) if (f(c + a, r + b)) return true; return false; };
    // ліхтарів уздовж алей немає (власник 27.12: «прибери взагалі всі фонарики») — світять лише лампи секторів і неон
    // техніка: щогли з лампами довкола відкритих секторів (кожен сектор — своє світло), вулик у саду, база дронів біля лабораторії
    const spot = (x, y) => { let best = null, bd = 9; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const c = Math.floor(x) + a, r = Math.floor(y) + b; if (!free(c, r) || B.walkable(c, r + 1) || near(c, r, 1, (p, q) => B.at(p, q) === K.BED) || B.at(c, r - 1) === K.CLIFF) continue; const d = Math.hypot(c + .5 - x, r + .5 - y); if (d < bd) { bd = d; best = [c + .5, r + .8]; } } return best; };
    for (const g of B.secGeo) { if (B.domes.some(d => d.sec === g.sec)) continue; for (const a of [-2.5, -.64, 2.62, .52]) { const p = spot(g.cx + Math.cos(a) * 9.2, g.cy + Math.sin(a) * 6.6); if (p) B.thing('growlamp', p[0], p[1], { sec: g.sec, flip: Math.cos(a) > 0 }); } }
    for (const g of B.secGeo) { const open = !B.domes.some(d => d.sec === g.sec), sd = g.right ? 1 : -1;                                             // полив, погода, камери: у кожної зони своє
      if (g.sec === 'grain' || g.sec === 'orchard') for (const an of [2.25, 1.57, .2, 3.0]) { const q = spot(g.cx + Math.cos(an) * 9.6, g.cy + Math.sin(an) * 7); if (q) B.thing('sprinkler', q[0], q[1], { sec: g.sec }); }
      if (open) { const q = spot(g.cx + sd * 7.4, g.cy - 5.4); if (q) B.thing('mast', q[0], q[1], { sec: g.sec }); }
      const k = spot(g.cx - sd * 8.2, g.cy - 4.6) || spot(g.cx - sd * 8.2, g.cy + 4.6); if (k) B.thing('cam', k[0], k[1], { sec: g.sec }); }
    { const ZS = { mush: [['shroomrack', -1, -1], ['shroomrack', 1, -1]], orchard: [['pergola', -1, -1]], dry: [['awning', -1, -1], ['dune', 1, -1], ['dune', -1, 1], ['well', 1, 1]], tropic: [['tfall', -1, -1]], greens: [['spiral', 1, 1]], grain: [['windmill', 1, -1], ['scarebot', -1, 1]] };   // споруди зон по кутах сектора (поза кільцем стежки)
      for (const g of B.secGeo) for (const [ty, dx, dy] of ZS[g.sec] || []) { const q = spot(g.cx + dx * 7.8, g.cy + dy * 5.7); if (q) B.thing(ty, q[0], q[1], { sec: g.sec, v: (g.cx * 7 + dx * 3 + dy) % 1 }); } }
    for (const b of B.beds) if (b.sec === 'fruitveg') B.thing('hoop', b.x, b.y + b.ry * .12 - .12, { w: Math.round(b.rx * 64) + 12, h: 150 });
    for (const b of B.beds) if (b.sec === 'dry') B.thing('funnel', b.x - b.rx * .95, b.y + b.ry * .2, { sec: 'dry' });
    const hv = spot(57, 48.5); if (hv) { B.thing('hive', hv[0], hv[1], {}); B.hive = hv; B.node('pollination', 'hive', hv[0], hv[1], 'orchard'); }
    const db = spot(33.5, 8.2) || spot(34, 12); if (db) { B.thing('dronebase', db[0], db[1], {}); B.droneBase = db; B.node('care', 'drones', db[0], db[1]); }
    for (const d of B.docks) B.thing('dock', d.side === 'W' ? 1 : 59, d.r - .9, { side: d.side, id: d.id });
    for (let r = 6; r < B.RIM_Y; r++) for (let c = 0; c < 60; c++) {
      const v = hsh(c * 37.1 + r * 91.7), v2 = hsh(c * 11.3 + r * 5.9 + 3), k = B.at(c, r);
      if (k === K.WATER) { const calm = B.waters.some(w => w.type === 'pond' && w.inside(c + .5, r + .5)), open = !near(c, r, 1, (a, b) => B.at(a, b) !== K.WATER);
        if (open && (calm ? v < .1 : v < .06)) B.thing(calm ? 'lotus' : 'wrock', c + .2 + v2 * .6, r + .4 + v2 * .4, { v: v2 }); continue; }
      if (k !== K.GROUND) continue;
      const grove = sin(c * .37 + 1.3) * sin(r * .29 + .7) + sin(c * .13 + r * .17) * .6 + (c < 3 || c > 56 ? .7 : 0) + (near(c, r, 1, (a, b) => B.at(a, b) === K.CLIFF && b < r) ? .35 : 0);   // де густіше: гаї, краї світу, підніжжя стін
      const blocked = (() => { for (let b = 1; b <= 6; b++) for (let a = -2; a <= 2; a++) { const q = B.at(c + a, r - b); if (q === K.PATH || q === K.PLAZA || q === K.STAIRS || q === K.BRIDGE || q === K.BED || q === K.PAD) return true; } return false; })();   // високе не ставимо перед стежкою й ложем — не затуляти
      const tight = near(c, r, 1, (a, b) => B.walkable(a, b) || B.at(a, b) === K.BED), wetK = (a, b) => B.at(a, b) === K.WATER || B.at(a, b) === K.FALL, bank = near(c, r, 1, wetK), nearW = bank || near(c, r, 2, wetK);
      const zn = B.zoneAt(c, r), core = B.secAt(c, r) > 0;   // зона — уся половина тераси; core — серцевина сектора довкола кільця (там речей густіше)
      if (bank) { if (v < .34) B.thing(v2 < .7 && zn !== 7 ? 'reed' : 'rock', c + .5, r + .9, { v: v2 }); continue; }                         // на самому березі — лише очерет і валуни (у сухій зоні — саме каміння)
      if (zn === 8) { const hide = (() => { for (let b = 1; b <= 7; b++) for (let a = -3; a <= 3; a++) if (B.at(c + a, r - b) === K.BED) return true; return false; })(); if (!hide && !tight && !nearW && v < .66 && !B.things.some(q => q.type === 'tfall' && Math.abs(q.c - c) < 4 && r - q.r > -1 && r - q.r < 9)) B.thing(v2 < .78 ? 'palm' : 'bamboo', c + .5, r + .9, { v: v2 }); else if (!tight && v < .62) B.thing(v2 < .45 ? 'bigfern' : v2 < .8 ? 'monstera' : 'flowers', c + .5, r + .9, { v: v2 }); else if (tight && v < .3 && !B.walkable(c, r + 1)) B.thing('bigfern', c + .5, r + .9, { v: v2 }); continue; }   // тропіки: пальми, великі папороті, монстери
      if (zn === 7) { if (!tight && v < .5) B.thing(v2 < .3 ? 'srock' : v2 < .55 ? 'agave' : v2 < .85 ? 'drybush' : 'jar', c + .5, r + .9, { v: v2 }); else if (tight && v < .16 && !B.walkable(c, r + 1)) B.thing(v2 < .5 ? 'agave' : 'drybush', c + .5, r + .9, { v: v2 }); continue; }                     // сухий клімат: валуни, агави, сухі кущики, глеки — жодної трави й дерев
      const ZD = (core ? { 2: ['crate', 'wheelbarrow', 'compost', 'crate', 'rock'], 3: ['sheaf', 'haystack', 'sack', 'sheaf', 'sheaf'], 4: ['pot', 'hedge', 'flowers', 'pot', 'hedge'], 5: ['crate', 'seedtray', 'can', 'seedtray', 'crate'] } : { 2: ['rock', 'crate', 'compost', 'rock', 'wheelbarrow'], 3: ['sheaf', 'haystack', 'sheaf', 'haystack', 'sack'], 4: ['hedge', 'flowers', 'bush', 'flowers', 'hedge'], 5: ['rock', 'crate', 'seedtray', 'rock', 'can'] })[zn];   // поза серцевиною сектора — рідше й простіше
      if (ZD) { if (!tight && v < (core ? .32 : zn === 4 ? .22 : .13)) B.thing(ZD[Math.floor(v2 * 5)], c + .5, r + .9, { v: v2 }); else if (tight && zn === 4 && v < .25 && !B.walkable(c, r + 1)) B.thing(v2 < .5 ? 'hedge' : 'pot', c + .5, r + .9, { v: v2 }); continue; }   // город, поле, аптекарський городик, теплиця: свої речі, жодних дерев
      if (zn === 1 && (blocked || tight || v >= .3)) { if (!tight && v < .7) B.thing(v2 < .22 ? 'log' : v2 < .4 ? 'stump' : v2 < .62 ? 'bigfern' : v2 < .8 ? 'glowshroom' : 'rock', c + .5, r + .9, { v: v2 }); else if (tight && v < .3 && !B.walkable(c, r + 1)) B.thing(v2 < .5 ? 'glowshroom' : 'fern', c + .5, r + .9, { v: v2 }); continue; }   // гриби: колоди з трутовиками, пеньки, папороть, гриби-світлячки
      if (zn === 1 && !blocked && !tight && !nearW) { B.thing(v2 < .5 ? 'pine' : 'tree', c + .5, r + .9, { v: v2 }); continue; }
      if (zn === 6 && (blocked || tight || grove <= .1 || v >= .55)) { if (!tight && v < .3) B.thing(v2 < .3 ? 'basket' : v2 < .42 ? 'barrel' : v2 < .75 ? 'flowers' : 'bush', c + .5, r + .9, { v: v2 }); else if (tight && v < .24 && !B.walkable(c, r + 1)) B.thing('flowers', c + .5, r + .9, { v: v2 }); continue; }   // сад: кошики з урожаєм, діжки, квіти
      // сад (zn 6): лише листяні дерева й квітучі вишні — жодних сосен чи бамбука; інших зон тут уже немає (кожна має свої рослини вище)
      if (!blocked && !tight && !nearW && grove > .1 && v < .55) B.thing(v2 < .28 ? 'sakura-s' : 'tree', c + .5, r + .9, { v: v2 });
      else if (!tight && v < .26) B.thing(v2 < .5 ? 'bush' : 'flowers', c + .5, r + .9, { v: v2 });
      else if (tight && v < .24 && !B.walkable(c, r + 1)) B.thing('flowers', c + .5, r + .9, { v: v2 });
    }
  } });
})();
