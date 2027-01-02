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
 *   y: 0–6 скеля з водоспадом (сховище насіння, лабораторія) · тераса 3 (гриби | сад і ягідник) · стіна ≈23 ·
 *      тераса 2 (коренеплоди | зелень; озеро з островом) · стіна ≈43 · тераса 1 (плодові овочі | зернові; Місячний міст) ·
 *      стіна ≈62 · тераса 0 — ОАЗИС (власник 29.12): суха зона | тропіки як одне ціле, морська лагуна з кораловим рифом · 82–86 край купола
 * Закритий клімат (гриби, суха зона, тропіки) — під скляними куполами: серцевину видно крізь скло, обходять кільцем.
 * Новий сектор згодом — addModule біля вільного причалу (B.docks) + raster(), без перебудови цих.
 * ========================================================================== */
(() => {
  const B = NX.bio, S = B.SECTORS, sin = Math.sin;
  /* «ВЕЛИКИЙ САД» (власник 28.12): ділянка більша в Z разів по ширині й довжині — зони зі скелями, озера, річка.
   * НЕ збільшуються: рослини, горщики, Nexi, ширина бруківки, ескалатори, купол, острів, брама, вузли — вони лише стоять далі одне від одного.
   * Усі координати плану нижче записані в «старих» клітинках (світ 60×86) і множаться на Z через z() / zp(). */
  const Z = 1.4, CW = B.COLS, MID = CW / 2, z = v => v * Z, zp = pts => pts.map(([x, y]) => [x * Z, y * Z]);
  const E = [x => Z * (23 + 1.1 * sin(x / Z * .21 + 1)), x => Z * (43 + 1.1 * sin(x / Z * .18 + 2.2)), x => Z * (62 + sin(x / Z * .2 + .5))];   // краї терас (згори вниз)
  const CY = [14.5, 34.5, 54, 73.5].map(z);                              // середина тераси 3, 2, 1, 0
  const M = p => p.map(([x, y]) => [CW - x, y]);                         // дзеркало для правого берега
  const PW = 3;                                                        /* ширина всіх стежок і алей — однакова всюди й алеї більше не ширші за стежки зон (власник 28.12) */
  const hsh = n => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // ---------- рельєф і вода ----------
  B.addModule({ id: 'base', build() {
    E.forEach((f, n) => B.edge(3 - n, f));
    B.topFall = { x: MID, w: 3.6 * Z };
    B.pond('pool', MID, z(9.3), z(4.5), z(2.9), 2);   /* чаша вужча: між нею й алеєю лишається бережок (власник 28.12) */
    B.stream('s3', [[MID, B.ROCK_Y], ...zp([[30, 10], [29.6, 13.5], [30.2, 16.5], [30, 18.4], [30, 20.4], [30, 24], [30, 27.5]])], 3.6 * Z);   /* під Місячним мостом (угорі з 29.12) струмок іде рівно посередині — міст починається з обох берегів однаково */   /* вигини пологі: без гострих кутів берега (власник 28.12) */
    B.pond('lake', MID, z(34.4), z(9.4), z(6.5), 5);
    /* річка під Місячним мостом іде рівно посередині (MID): міст заходить на обидва береги однаково (власник 28.12); вигини пологі */
    B.stream('s2', zp([[30, 40], [30.1, 43], [30.6, 47], [30.8, 50.5], [30, 55], [29.4, 59.5], [30, 63], [30, 67]]), 4.4 * Z);
    B.pond('pond', MID, z(71.2), z(10.6), z(5.4), 9, true);   /* лагуна трохи коротша: між її бережком і набережною внизу лишається смуга піску (власник 29.12: «бруківка не має бути близько до води») */
  } });

  // ---------- головні стежки: дві звивисті алеї, сходи, мости, набережна ----------
  /* БРУКІВКИ МЕНШЕ (власник 29.12): «ліфт один і з краю… де ліфта нема, там і бруківки не потрібно… бруківка тільки по краях, навколо і там, де
   * переходимо через міст». Алей уздовж води й ескалаторів біля води більше немає: між терасами — лише крайові ескалатори (so*), від кільця зони
   * бруківка йде тільки до мосту своєї води. Угорі лишився короткий відтинок до дверей сховища й лабораторії та до містка з колод; унизу —
   * набережна оазису, що з'єднує два береги ПІД лагуною, не ближче ніж клітинка-півтори від її бережка. Вільна земля між зоною й водою — під нове. */
  /* верхня стежка — ОДНА плавна крива без виступів (власник 29.12: «незрозумілі виступи й випуклості… більш закруглене»): від дверей у скелі повз
   * вхід зони й заокругленим поворотом просто на місток із колод. Окремих відгалужень (до чаші водоспаду, кутів) більше немає. */
  const ALLEY = [[22.7, (B.ROCK_Y + .6) / Z], [22.7, 8.4], [22.3, 10.2], [20.9, 12.3], [20, 14.5], [19.9, 16.8], [20.7, 18.6], [22.6, 19.4], [26.4, 19.4]].map(([x, y]) => [x * Z, y * Z]);
  const PROM = [[13.4, 76.3], [16.2, 78.5], [21, 79.6], [30, 79.6]].map(([x, y]) => [x * Z, y * Z]);
  B.addModule({ id: 'paths', build() {
    B.stroke('alley-l', ALLEY, PW, { main: true }); B.stroke('alley-r', M(ALLEY), PW, { main: true });
    B.stroke('prom-l', PROM, PW); B.stroke('prom-r', M(PROM), PW);
    const pair = (id, pts, w, o) => { B.stroke(id + '-l', pts, w, o); B.stroke(id + '-r', M(pts), w, o); };
    pair('isle', zp([[18, 34.5], [20.6, 34.5], [24, 34.3], [27.6, 34.3]]), PW, { bridge: 1 });   /* починається на суші: настил сам знаходить берег і лягає понад бережком */                // острівні містки
    /* ГОЛОГРАФІЧНИЙ МІСЯЧНИЙ МІСТ — НА САМОМУ ВЕРСІ (власник 29.12): стоїть замість містка з колод нижче чаші водоспаду, рівно посередині; верхня стежка
     * з обох берегів приходить просто на нього. На старому місці (тераса плодових овочів і зернових) поки нічого — власник ще думає. */
    const MY = z(19.4);
    B.stroke('moon', [[z(26.4), MY], [MID - 5, MY], [MID + 5, MY], [CW - z(26.4), MY]], PW, { bridge: 2 });    // Місячний міст
    /* бруківки до старого місця мосту (moonway) більше немає */                                 // бруківка від алей до Місячного мосту (сам міст — настил, не бруківка)
    /* власник 29.12: дерев'яну кладку над ставом поки прибрано («дуже довга… напевно, там щось інше зробимо посередині») — стежка лишилась у записі */
    if (B.ZIG) B.stroke('zig', zp([[19.9, 71.4], [23, 70.2], [25.6, 68.7], [30, 68.1], [34.4, 68.7], [37, 70.2], [40.1, 71.4]]), PW, { bridge: 3 });   // кладка над ставом
    /* місток із колод нижче чаші водоспаду — четверта вода теж має свій міст (власник 28.12: «на всіх 4 поверхах… через озера йдуть мости») */
    /* містка з колод більше немає — на його місці Місячний міст (малюнок LG у bio_art.js лишився) */
    B.stop('view', 'moon', MID - .5, MY - .4); if (B.ZIG) B.stop('view', 'zigzag', MID - .5, z(68.1) - .3);
  } });

  // ---------- сектори ----------
  // ложа: [вид, місце, розмір, ґрунт]; місце — 'i' + номер усередині кільця або кут довкола кільця в градусах (для лівого берега)
  /* НОРМИ РОЗСТАНОВКИ (власник 28.12: «відцентровано, на рівномірній дистанції, нічого не влазить на бруківку»):
   *  • кільце — рівний еліпс із центром у центрі зони; усі горщики стоять симетрично відносно його вертикальної осі;
   *  • усередині кільця — рівна сітка з кроком GX × GY (один крок для всіх зон), сітка відцентрована по центру кільця;
   *  • довкола кільця — на спільному зовнішньому еліпсі, під кутами ±55° / ±125° / ±90° (дзеркальні пари);
   *  • від краю горщика до бруківки — щонайменше CLEAR клітинки (перевіряє tools/garden/bio_check.js).
   * Під куполом три ложа стоять тісніше — купол є спорудою й не росте разом із зоною. */
  const GX = 4.2, GY = 3.8, RINGX = 6.6 * Z, RINGY = 5.2 /* кільце росте вшир; увись — лише трохи, щоб Nexi з кільця діставав поглядом до середнього горщика */, OUTX = RINGX + 2.6, OUTY = RINGY + 2.9;
  B.NORM = { CLEAR: .5, GX, GY };
  const inner = (n, r, dome) => { const two = Math.max(GX / 2, r * 1.15 + .95);
    return n === 1 ? [[0, 0]] : n === 2 ? [[-two, 0], [two, 0]] : n === 3 ? (dome ? [[-3, .2], [0, -.4], [3, .2]] : [[-GX, 0], [0, 0], [GX, 0]])
      : n === 4 ? [[-GX / 2, -GY / 2], [GX / 2, -GY / 2], [-GX / 2, GY / 2], [GX / 2, GY / 2]] : [[-GX, -GY / 2], [0, -GY / 2], [GX, -GY / 2], [-GX, GY / 2], [0, GY / 2], [GX, GY / 2]]; };
  function sector(sn, tier, right, list, dome) {
    const s = S[sn - 1], cy = CY[3 - tier], cx = right ? CW - z(9) : z(9), X = x => (right ? CW - z(x) : z(x)), P = pts => (right ? M(zp(pts)) : zp(pts)), yz = cy / Z;
    return { id: 's' + sn, sector: s, build() {
      B.sectorGeo(s, cx, cy, right);
      const ring = []; for (let n = 0; n < 16; n++) { const a = n / 16 * Math.PI * 2; ring.push([cx + Math.cos(a) * RINGX, cy + Math.sin(a) * RINGY]); }
      B.stroke('ring' + sn, ring, PW, { closed: true });                                      // кільцева стежка сектора — рівний еліпс
      B.stroke('in' + sn, P(tier === 0 ? [[15.7, yz], [17.9, yz]] : [[15.7, yz], [17.5, yz], [tier === 3 ? 20 : 20.4, yz]]), PW);   /* унизу мосту немає — лише підхід до вузла клімату */                         // вхід з алеї
      /* окремої стежки до причалу немає: вона стирчала всередину кільця й ішла в нікуди (власник 28.12) — причал стоїть біля самого кільця */
      if (tier > 0) { const e = 3 - tier, ex = 2, ey = E[e](right ? CW - ex : ex), ME = pts => (right ? M(pts) : pts);   // сходи вниз край світу — другий шлях між терасами
        B.stroke('out' + sn, ME([[z(9) - RINGX, cy + .6], [ex, cy + 4], [ex, ey + 1], [ex, ey + B.WALL + 1.4], [z(9) - RINGX, CY[3 - tier + 1] - .6]]), PW); B.stair('so' + sn, e, right ? CW - ex : ex, 4, { ramp: true, col: s.col, sec: s.id });   /* голографічний ліфт кольору своєї зони (власник 29.12) */ }
      const ins = list.filter(l => l[1] === 'i'), slots = dome && dome.slots || inner(ins.length, ins.length ? ins[0][2] : 1, dome); let k = 0;
      for (const [id, at, r, soil] of list) {
        if (at === 'i') { const p = slots[k++]; B.bed(id, s, cx + (right ? -p[0] : p[0]), cy + p[1], r, soil); }
        else { /* горщик довкола кільця стоїть РІВНО ПОСЕРЕДИНІ між бруківкою кільця й скелею позаду (або краєм тераси спереду) — власник 28.12: «щоб відстань між стіною і бруківкою була однакова, щоб не були ближче до бруківки» */
          const a = at * Math.PI / 180, dx = Math.cos(a) * OUTX, bx = cx + (right ? -1 : 1) * dx, q = Math.abs(dx) < RINGX ? RINGY * Math.sqrt(1 - dx * dx / (RINGX * RINGX)) : 0, HALF = 1;
          const up = tier === 3 ? B.ROCK_Y + 1 : E[2 - tier](bx) + B.WALL, low = tier === 0 ? z(81) : E[3 - tier](bx) - 1;
          B.bed(id, s, bx, at < 0 ? (up + cy - q - HALF) / 2 : (low + cy + q + HALF) / 2, r, soil); }
      }
      if (dome) { if (dome.col) B.dome(s, cx, cy, dome.rx, dome.ry, dome.col, { h: dome.h, open: dome.open, gear: dome.gear, flip: right }); else B.dome(s, cx, cy, 5, 3, dome); }
      B.dock('d' + sn, right ? CW - 4 : 3, Math.round(cy), right ? 'E' : 'W');
      B.thing('sign', X(17.4), cy - 1.5, { sec: s.id });                                       // вивіска сектора біля входу з алеї
      B.thing('console', X(16.6), cy + 1.9, { sec: s.id }); B.node('climate', s.id, X(16.6), cy + 1.9, s.id); B.stop('work', s.id + '-node', X(17.4), cy + .2, s.id);
    } };
  }
  /* ПЕРЕСТАНОВКА ЗОН (власник 29.12): угорі — гриби | сад і ягідник («по стилю підходять більше»), нижче — коренеплоди | зелень і трави,
   * ще нижче — плодові овочі | зернові й насіння, унизу — оазис. Усередині зон усе як було; стежки, ескалатори, мости й вода — на своїх місцях. */
  /* ЗОНА ГРИБІВ (власник 01.01): купол розтягнуто до внутрішнього краю бруківки кільця, верхівка не вища за верхній край бруківки; скляна лише
   * задня половина, перед відкритий. Під куполом 6 культурних грибів сіткою 3×2 (як 6 грядок зелені); поза куполом — дикі просто на землі
   * (ґрунт 'wild' — без горщика): мікоризні підберезник, лисичка й білий гриб — угорі, біля дерев гаю; опеньок на пні — унизу. */
  B.addModule(sector(1, 3, false, [['champignon', 'i', .8, 'compost'], ['oyster', 'i', .8, 'straw'], ['shiitake', 'i', .8, 'logs'], ['enoki', 'i', .8, 'sawdust'], ['hericium', 'i', .8, 'sawdust'], ['eryngii', 'i', .8, 'sawdust'],
    ['birchbolete', -125, .9, 'wild'], ['chanterelle', -90, .9, 'wild'], ['porcini', -55, .9, 'wild'], ['honeyfungus', 125, .95, 'wild']], { col: '#b48cff', rx: RINGX - PW / 2 - .3, ry: RINGY - PW / 2 - .25, h: 5.6, open: true,
    slots: [[-3.5, -1.8], [0, -1.8], [3.5, -1.8], [-3.5, 1.05], [0, 1.05], [3.5, 1.05]],
    /* КОМУНІКАЦІЇ КУПОЛА (02.01, крок 2): труб на землі немає — вода й холод ідуть у цоколі та ребрах. Охолоджувач стоїть ліворуч від енокі
     * (єдиний гриб, якому треба 5–10 °C), купіль — праворуч від колод шиїтаке (їх замочують у холодній воді), пульт — спереду між ложами. */
    gear: [['mchill', -5.55, 1.5], ['msoak', 5.4, -1.4], ['mpanel', -1.75, 2.62]] }));   /* 02.01 (власник: «не мають виходити за межі радіуса купола»): ложа менші (.95 → .8) і зібрані тісніше — кожне цілком на підлозі купола */
  B.addModule(sector(2, 2, false, [['carrot', 'i', 1.05, 'earth'], ['beet', 'i', 1.05, 'earth'], ['radish', 'i', 1.05, 'earth'], ['onion', 'i', 1.05, 'earth'], ['potato', -55, 1.2, 'ridge'], ['garlic', -125, 1.05, 'earth']]));
  B.addModule(sector(3, 1, true, [['wheat', 'i', 1.1, 'dry'], ['buckwheat', 'i', 1.1, 'dry'], ['barley', 'i', 1.1, 'dry'], ['maize', -125, 1.1, 'dry'], ['sunflower', -55, 1.15, 'dry'], ['pea', -90, 1.05, 'dry'], ['rice', 55, 1.35, 'paddy']]));
  B.addModule(sector(4, 2, true, [['lettuce', 'i', .9, 'lush'], ['spinach', 'i', .9, 'lush'], ['kale', 'i', .9, 'lush'], ['arugula', 'i', .9, 'lush'], ['parsley', 'i', .9, 'lush'], ['basil', 'i', .9, 'lush'], ['mint', -125, 1.05, 'lush'], ['dill', -55, 1.05, 'lush'], ['lavender', 55, 1.15, 'gravel']]));
  B.addModule(sector(5, 1, false, [['pepper', 'i', 1.1, 'coco'], ['eggplant', 'i', 1.1, 'coco'], ['chili', 'i', 1.1, 'coco'], ['tomato', -125, 1.05, 'coco'], ['cucumber', -55, 1.1, 'coco'], ['melon', 55, 1.35, 'warm']]));   // високі (томат на шнурі, огірок на сітці) — позаду кільця, кущі — в серцевині: ніхто нікого не затуляє
  B.addModule(sector(6, 3, true, [['apple', 'i', 1.6, 'grass'], ['pear', 'i', 1.6, 'grass'], ['grape', -125, 1.1, 'grass'], ['strawberry', -55, 1.1, 'mulch'], ['blueberry', 55, 1.2, 'acid']]));
  B.addModule(sector(7, 0, false, [['fig', 'i', 1.3, 'sand'], ['date', 'i', 1.3, 'sand'], ['pomegranate', 'i', 1.3, 'sand']], '#ffc94d'));
  B.addModule(sector(8, 0, true, [['cacao', 'i', 1.3, 'humus'], ['banana', 'i', 1.3, 'humus'], ['coffee', 'i', 1.3, 'humus']], '#7aff9a'));

  // ---------- серце світу: острів, брама, вузли систем ----------
  B.addModule({ id: 'core', build() {
    /* ОСТРІВ САКУРИ — ТОЙ САМИЙ ОСТРІВЕЦЬ-ЛІФТ, ЩО В КІМНАТІ (власник 28.12): диск 344 × 2·ISLE.B пікселів растра світу (garden/sakura_lift.js: view),
     * тут — лише його слід для ходи; малює його сцена (bio_scene.js), у растр землі він не потрапляє, бо злітає й сідає. */
    B.ISLE = { B: 60, TREE: 1.5 };
    B.plaza('island', MID, z(34.4), 5.3, B.ISLE.B / 32 - .05, 3);
    B.thing('sakura', MID, z(34.4) - .2, {}); B.stop('view', 'island', MID - 2.5, z(34.4) + .6); B.entry = [MID + 1, Math.round(z(34.4))];   /* Nexi стає праворуч від сакури й трохи спереду — як на камені в кімнаті */
    /* острівці на воді — у кожної води свої (малює bio_art.js: islet) */
    /* власник 28.12: «поприбирай поки все каміння, яке є в воді… пізніше зробимо» — острівців і каменів на воді зараз немає (спрайт islet лишився) */
    B.ISLETS = false;
    if (B.ISLETS) for (const [kind, x, y] of [['moss', 40.2, 14.7], ['lotus', 34.6, 43.8], ['lotus', 48.5, 54.2], ['cairn', 43.4, 72.4], ['cairn', 41.2, 81.2], ['cairn', 42.6, 24.6], ['sand', 35.6, 104.2], ['sand', 48.8, 103.6]]) B.thing('islet', x, y, { kind, big: kind !== 'cairn', v: (x * 7.3 + y) % 1 });
    /* ОАЗИС (власник 29.12): уся нижня тераса — один оазис із МОРСЬКОЮ лагуною; Браму гостей із причалом і майданчиком прибрано («по стилю туди
     * не підходить») — спрайт і тексти брами лишились, вимкнено B.GATE. Місце, де згодом зайдуть герої (guestEntry), — на набережній, без споруди.
     * Посеред лагуни — кораловий риф під водою (малює bio_art.js: reef; рибки довкола — bio_scene.js). */
    const GY0 = z(79.6); B.GATE = false;
    if (B.GATE) { B.solid('pier', MID, GY0 - 3, 3.2, 1.4); B.plaza('gate', MID, GY0, 4.6, 1.8, 6); B.thing('gate', MID, GY0 - 1.6, {}); B.stop('view', 'gate', MID - .5, GY0); }
    B.guestEntry = [MID - 1, Math.round(GY0 - .6)];
    B.REEF = { x: MID, y: z(71.6), rx: 6.2, ry: 3.2 }; B.stop('view', 'reef', MID - .5, GY0);
    B.thing('leanpalm', MID - z(10.6) * .86 - .9, z(71.2) + 3.9, {});   /* пальма, що звисає над лагуною (власник 29.12) */
    { const my = B.strokes.find(q => q.id === 'moon').pts[1][1]; B.thing('pavilion', MID, my + .5, {}); B.thing('moonrail', MID, my + 1.3, {}); }
    const RY = B.ROCK_Y, DX = z(22.7); B.thing('door', DX, RY, { id: 'vault', col: '#3be8ff' }); B.thing('door', CW - DX, RY, { id: 'lab', col: '#ff5ad6' });   // сховище насіння й лабораторія в скелі
    B.node('keep', 'vault', DX, RY); B.node('data', 'lab', CW - DX, RY); B.stop('work', 'vault', DX - .5, RY + 1.2); B.stop('work', 'lab', CW - DX - .5, RY + 1.2);
    // вода: став → насос і фільтри → магістраль уздовж лівого берега вгору → резервуар на скелі → сектори → дренаж у струмок
    B.thing('filters', z(22.4), z(67.4), {}); B.node('water', 'filters', z(22.4), z(67.4));   /* бруківки сюди більше немає — Nexi сюди не ходить, картка за тапом працює */
    B.thing('tank', z(26), RY - .2, {}); B.node('water', 'reservoir', z(26), RY - 1);
    /* власник 28.12: «труби поки прибираємо повністю, лиш комунікації» — труби в моделі є (полив, показники), але не малюються; вузли, вентилі, насоси стоять */
    B.PIPES = false;
    B.pipe('water', [...zp([[22.6, 67], [22.2, 60], [23.4, 52], [22.4, 44], [23.6, 36.5], [22.2, 30], [22.6, 22], [23.2, 14]]), [z(25.4), RY + 1.4], [z(26), RY]]);
    // енергія й дані: геотермальна станція → кабель-канал уздовж правого берега
    B.thing('geo', z(37.6), z(67.4), {}); B.node('power', 'geo', z(37.6), z(67.4));
    B.pipe('power', [...zp([[37.4, 67], [37.8, 60], [36.6, 52], [37.6, 44], [36.4, 36.5], [37.8, 30], [37.4, 22], [36.8, 14]]), [CW - DX, RY + 1.4]]);
    // відводи від магістралей до вузла клімату кожного сектора (власник 27.12: «комунікацій не видно»): вода — з лівого берега,
    // живлення — з правого; до секторів на другому березі труба й кабель переходять струмок по естакаді
    { const at = (sys, y) => { const m = B.pipes.find(q => q.sys === sys && !q.sec).pts; for (let n = 1; n < m.length; n++) { const a = m[n - 1], b = m[n]; if ((y - a[1]) * (y - b[1]) <= 0) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] || 1); } return m[0][0]; };
      for (const th of B.things) { if (th.type !== 'console') continue; const yw = th.r - .3, ye = th.r + .12, wide = y => { let n = 0; for (let x = z(20); x <= z(40); x += .5) if (B.waters.some(q => q.type === 'pond' && q.inside(x, y))) n++; return n; };
        // навпроти озера й ставу (і на нижній терасі, куди магістралі не доходять) відвід іде ПІД ЗЕМЛЕЮ й виходить з-під алеї біля самого вузла —
        // жодних естакад через плесо й попід стіною (власник 27.12: труби зі стін прибираємо, краще ховати); деінде — від магістралі, через струмок естакадою
        const under = wide(yw) > 3 || wide(ye) > 3 || th.r > B.pipes[0].pts[0][1], line = (sys, y) => (under ? [[th.c + (th.c < MID ? 3 : -3), y], [th.c, y]] : [[at(sys, y), y], [th.c, y]]);
        B.pipe('water', line('water', yw), { sec: th.sec }); B.pipe('power', line('power', ye), { sec: th.sec }); B.thing('valve', th.c + (th.c < MID ? .95 : -.95), th.r - .1, { sec: th.sec }); } }
  } });

  B.raster();

  // ---------- декор: ліхтарі, причали, зелень (лише фон — їстівне стоїть на ложах) ----------
  B.addModule({ id: 'decor', build() {
    const N0 = B.things.length;
    const K = B.K, free = (c, r) => B.at(c, r) === K.GROUND, near = (c, r, d, f) => { for (let b = -d; b <= d; b++) for (let a = -d; a <= d; a++) if (f(c + a, r + b)) return true; return false; };
    // ліхтарів уздовж алей немає (власник 27.12: «прибери взагалі всі фонарики») — світять лише лампи секторів і неон
    // техніка: щогли з лампами довкола відкритих секторів (кожен сектор — своє світло), вулик у саду, база дронів біля лабораторії
    const spot = (x, y) => { let best = null, bd = 9; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const c = Math.floor(x) + a, r = Math.floor(y) + b; if (!free(c, r) || B.walkable(c, r + 1) || near(c, r, 1, (p, q) => B.at(p, q) === K.BED) || B.at(c, r - 1) === K.CLIFF) continue; const d = Math.hypot(c + .5 - x, r + .5 - y); if (d < bd) { bd = d; best = [c + .5, r + .8]; } } return best; };
    for (const g of B.secGeo) { if (B.domes.some(d => d.sec === g.sec)) continue; for (const a of [-2.5, -.64, 2.62, .52]) { const p = spot(g.cx + Math.cos(a) * 9.2 * Z, g.cy + Math.sin(a) * 6.6 * Z); if (p) B.thing('growlamp', p[0], p[1], { sec: g.sec, flip: Math.cos(a) > 0 }); } }
    for (const g of B.secGeo) { const open = !B.domes.some(d => d.sec === g.sec), sd = g.right ? 1 : -1;                                             // полив, погода, камери: у кожної зони своє
      if (g.sec === 'grain' || g.sec === 'orchard') for (const an of [2.25, 1.57, .2, 3.0]) { const q = spot(g.cx + Math.cos(an) * 9.6 * Z, g.cy + Math.sin(an) * 7 * Z); if (q) B.thing('sprinkler', q[0], q[1], { sec: g.sec }); }
      if (open) { const q = spot(g.cx + sd * 7.4 * Z, g.cy - 5.4 * Z); if (q) B.thing('mast', q[0], q[1], { sec: g.sec }); }
      const k = spot(g.cx - sd * 8.2 * Z, g.cy - 4.6 * Z) || spot(g.cx - sd * 8.2 * Z, g.cy + 4.6 * Z); if (k) B.thing('cam', k[0], k[1], { sec: g.sec }); }
    { const ZS = { mush: [['shroomrack', -1, -1], ['shroomrack', 1, -1]], orchard: [['pergola', -1, -1]], dry: [['awning', -1, -1], ['dune', 1, -1], ['dune', -1, 1], ['well', 1, 1]], tropic: [['tfall', -1, -1]], greens: [['spiral', 1, 1]], grain: [['windmill', 1, -1], ['scarebot', -1, 1]] };   // споруди зон по кутах сектора (поза кільцем стежки)
      for (const g of B.secGeo) for (const [ty, dx, dy] of ZS[g.sec] || []) { const q = spot(g.cx + dx * 7.8 * Z, g.cy + dy * 5.7 * Z); if (q) B.thing(ty, q[0], q[1], { sec: g.sec, v: (g.cx * 7 + dx * 3 + dy) % 1 }); } }
    for (const b of B.beds) if (b.sec === 'fruitveg') B.thing('hoop', b.x, b.y + b.ry * .12 - .12, { w: Math.round(b.rx * 64) + 12, h: 150 });
    for (const b of B.beds) if (b.sec === 'dry') B.thing('funnel', b.x - b.rx * .95, b.y + b.ry * .2, { sec: 'dry' });
    const og = B.secGeo.find(g => g.sec === 'orchard'), hv = spot(og.cx + (og.right ? 1 : -1) * z(6), og.cy - z(6));   /* вулик стоїть у саду, де б сад не був */ if (hv) { B.thing('hive', hv[0], hv[1], {}); B.hive = hv; B.node('pollination', 'hive', hv[0], hv[1], 'orchard'); }
    const db = spot(z(33.5), z(8.2)) || spot(z(34), z(12)); if (db) { B.thing('dronebase', db[0], db[1], {}); B.droneBase = db; B.node('care', 'drones', db[0], db[1]); }
    for (const d of B.docks) B.thing('dock', d.side === 'W' ? 1 : CW - 1, d.r - .9, { side: d.side, id: d.id });
    /* РОСЛИНИ НА ВІЛЬНІЙ ЗЕМЛІ (власник 28.12: «місце досаджувати ще рослини й дерева», «все має бути різне на кожній із зон»): куртинами по три —
     * вища посередині, дві нижчі обабіч; у кожної зони свій набір (PL), сусідні куртини різні. Смуга за кільцем (між горщиками) — вищі; перед кільцем —
     * лише низькі, щоб не затуляти бруківку; ще куртини між алеєю й водою. Це фон клімату зони, у колекцію 42 видів не входить. */
    const occ = new Set(), wetAt = (a, b) => B.at(a, b) === K.WATER || B.at(a, b) === K.FALL;
    const PL = { mush: { tall: ['foxglove', 'bigfern'], low: ['mossmound', 'glowshroom', 'fern'] }, roots: { tall: ['rhubarb'], low: ['marigold', 'rhubarb'] }, grain: { tall: ['pampas', 'poppies'], low: ['poppies', 'sheaf'] },
      greens: { tall: ['topiary', 'rosemary'], low: ['chamomile', 'rosemary', 'flowers'] }, fruitveg: { tall: ['citrus'], low: ['nasturtium', 'marigold'] }, orchard: { tall: ['rosebush', 'currant'], low: ['rosebush', 'chamomile', 'currant'] },
      dry: { tall: ['cactus', 'opuntia'], low: ['aloe', 'opuntia', 'agave'] }, tropic: { tall: ['treefern', 'heliconia'], low: ['hibiscus', 'bigfern', 'monstera'] } };
    const plant = (ty, x, y, v) => { let best = null, bd = 9; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const c = Math.floor(x) + a, r = Math.floor(y) + b; if (!free(c, r) || occ.has(c + ',' + r) || near(c, r, 1, (p, q) => B.walkable(p, q) || B.at(p, q) === K.BED || B.at(p, q) === K.PAD || wetAt(p, q) || B.at(p, q) === K.CLIFF)) continue; const d = Math.hypot(c + .5 - x, r + .5 - y); if (d < bd) { bd = d; best = [c, r]; } }
      if (!best) return; B.thing(ty, best[0] + .5, best[1] + .9, { v }); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) occ.add((best[0] + a) + ',' + (best[1] + b)); };
    /* дерева-господарі диких грибів (власник 01.01: «все має відповідати дійсності»): підберезник росте лише під березою, білий гриб — під ялиною; садимо їх першими й один раз, решта дерев і розсип тримають від них відстань */
    for (const b of B.beds) { if (b.id === 'birchbolete') B.thing('utree', b.x + 2.4, b.y - .9, { kind: 'leaf', birch: true, pal: 2, seed: 41.7, v: .5 }); if (b.id === 'porcini') B.thing('utree', b.x - 2.4, b.y - .9, { kind: 'fir', pal: 2, seed: 17.3, v: .5 }); }
    for (const th of B.things) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) occ.add((Math.floor(th.c) + a) + ',' + (Math.floor(th.r) + b));          /* де вже стоїть техніка чи споруда — не садимо */
    for (const g of B.secGeo) { const P = PL[g.sec]; if (!P) continue; const sd = g.right ? -1 : 1; let k = 0;
      const grp = (dx, dy, tall) => { const L = tall ? P.tall : P.low, x = g.cx + sd * dx, y = g.cy + dy; plant(L[k % L.length], x, y, hsh(x * 3.1 + y * 7.7)); plant(P.low[(k + 1) % P.low.length], x - 1.8, y + 1, hsh(x + y * 1.3)); plant(P.low[(k + 2) % P.low.length], x + 1.8, y + 1.2, hsh(x * 2.2 + y)); k++; };
      for (const dx of [-10.4, -3.4, 3.4, 10.4]) grp(dx, -(RINGY + 3.6), true);
      for (const dx of [-10.4, -3.4, 0, 3.4, 10.4]) grp(dx, RINGY + 3.8, false);
      { const P0 = P.tall, P1 = P.low; if (g.sec === 'dry' || g.sec === 'tropic') { P.tall = ['heliconia', 'opuntia']; P.low = ['hibiscus', 'aloe', 'agave', 'bigfern']; }   /* біля лагуни обидва береги оазису садимо одним набором */
        for (const [dx, dy] of [[17.6, -8.5], [18.2, -3], [17.6, 4], [18.6, 9], [21.4, -6], [21.8, 6.5], [24.5, 0]]) grp(dx, dy, dy < 0); P.tall = P0; P.low = P1; } }
    const GROVE = B.ROCK_Y + 7;   /* смуга під задньою скелею, де дерева садить «гай» (див. нижче), а не розсип */
    for (let r = B.ROCK_Y; r < B.RIM_Y; r++) for (let c = 0; c < CW; c++) {
      const v = hsh(c * 37.1 + r * 91.7), v2 = hsh(c * 11.3 + r * 5.9 + 3), k = B.at(c, r);
      /* дерева верхнього поверху нижче гаю — теж кожне своє ('utree', власник 29.12: «всі дерева у нас різні»); два дерева впритул не садимо, щоб крони не зливалися */
      const utr = (kind, x, y, vv) => { if (B.things.some(q => q.type === 'utree' && Math.abs(q.c - x) < 2.7 && Math.abs(q.r - y) < 2.3)) return; const near2 = B.things.filter(q => q.kind === kind && Math.abs(q.c - x) < 5.2 && Math.abs(q.r - y) < 6), NP = kind === 'sakura' ? 4 : 5; let pal; { const p0 = Math.floor(vv * NP); for (let q = 0; q < NP; q++) { pal = (p0 + q) % NP; if (!near2.some(t => t.pal === pal)) break; } } B.thing('utree', x, y, { kind, pal, seed: 1 + hsh(x * 5.3 + y * 9.1) * 97, v: vv }); };
      if (k === K.WATER) { const calm = B.waters.some(w => w.type === 'pond' && w.id !== 'pond' /* у морській лагуні латаття не росте */ && w.inside(c + .5, r + .5)), open = !near(c, r, 1, (a, b) => B.at(a, b) !== K.WATER);
        if (open && calm && v < .1) B.thing('lotus', c + .2 + v2 * .6, r + .4 + v2 * .4, { v: v2 }); continue; }
      if (k !== K.GROUND || occ.has(c + ',' + r)) continue;   /* де посаджено куртину — дрібниць не розсипаємо */
      const grove = sin(c * .37 + 1.3) * sin(r * .29 + .7) + sin(c * .13 + r * .17) * .6 + (c < 3 || c > CW - 4 ? .7 : 0) + (near(c, r, 1, (a, b) => B.at(a, b) === K.CLIFF && b < r) ? .35 : 0);   // де густіше: гаї, краї світу, підніжжя стін
      const blocked = (() => { for (let b = 1; b <= 6; b++) for (let a = -2; a <= 2; a++) { const q = B.at(c + a, r - b); if (q === K.PATH || q === K.PLAZA || q === K.STAIRS || q === K.BRIDGE || q === K.BED || q === K.PAD) return true; } return false; })();   // високе не ставимо перед стежкою й ложем — не затуляти
      const tight = near(c, r, 1, (a, b) => B.walkable(a, b) || B.at(a, b) === K.BED), wetK = (a, b) => B.at(a, b) === K.WATER || B.at(a, b) === K.FALL, bank = near(c, r, 1, wetK), nearW = bank || near(c, r, 2, wetK);
      /* «великий сад»: у серцевині зони (core) дерев немає й дрібниць мало — це вільна земля, куди власник досаджуватиме рослини */
      const zn = B.zoneAt(c, r), core = B.secAt(c, r) > 0;   // зона — уся половина тераси; core — серцевина сектора довкола кільця (там речей густіше)
      const oas = zn === 7 || zn === 8;
      /* очерет — лише біля прісної води помірних зон; в оазисі (морська лагуна, тропіки й пустеля) його немає: там валуни й рідкі пальми над водою (власник 29.12) */
      if (bank) { if (oas) { if (v < .15) B.thing('rock', c + .5, r + .9, { v: v2 }); else if (v < .21 && !tight && !blocked) B.thing('palm', c + .5, r + .9, { v: v2 }); } else if (v < .34) B.thing(v2 < .7 ? 'reed' : 'rock', c + .5, r + .9, { v: v2 }); continue; }                         // на самому березі — лише очерет і валуни (у сухій зоні — саме каміння)
      /* ОАЗИС — одна зона на всю нижню терасу (власник 29.12: «щоб не було сильного переходу»): пальми всюди; зліва більше пустельного
       * (валуни, агави, сухі кущики, глеки), праворуч більше тропічного (папороті, монстери, квіти, бамбук) — частка міняється плавно. */
      if (oas) { const tr = Math.max(0, Math.min(1, (c / CW - .1) / .8)), trop = hsh(c * 3.7 + r * 1.9 + 5) < tr;
        const hide = (() => { for (let b = 1; b <= 7; b++) for (let a = -3; a <= 3; a++) if (B.at(c + a, r - b) === K.BED) return true; return false; })();
        if (!hide && !blocked && !tight && !nearW && !core && v < .1 + .2 * tr && !B.things.some(q => q.type === 'tfall' && Math.abs(q.c - c) < 4 && r - q.r > -1 && r - q.r < 9)) B.thing(trop && v2 > .8 ? 'bamboo' : 'palm', c + .5, r + .9, { v: v2 });
        else if (!tight && v < (core ? .1 : .28)) B.thing(trop ? (v2 < .45 ? 'bigfern' : v2 < .8 ? 'monstera' : 'flowers') : (v2 < .3 ? 'srock' : v2 < .55 ? 'agave' : v2 < .85 ? 'drybush' : 'jar'), c + .5, r + .9, { v: v2 });
        else if (tight && v < .2 && !B.walkable(c, r + 1)) B.thing(trop ? 'bigfern' : 'agave', c + .5, r + .9, { v: v2 });
        continue; }
      const ZD = (core ? { 2: ['crate', 'wheelbarrow', 'compost', 'crate', 'rock'], 3: ['sheaf', 'haystack', 'sack', 'sheaf', 'sheaf'], 4: ['pot', 'hedge', 'flowers', 'pot', 'hedge'], 5: ['crate', 'seedtray', 'can', 'seedtray', 'crate'] } : { 2: ['rock', 'crate', 'compost', 'rock', 'wheelbarrow'], 3: ['sheaf', 'haystack', 'sheaf', 'haystack', 'sack'], 4: ['hedge', 'flowers', 'bush', 'flowers', 'hedge'], 5: ['rock', 'crate', 'seedtray', 'rock', 'can'] })[zn];   // поза серцевиною сектора — рідше й простіше
      if (ZD) { if (!tight && v < (core ? .11 : zn === 4 ? .1 : .07)) B.thing(ZD[Math.floor(v2 * 5)], c + .5, r + .9, { v: v2 }); else if (tight && zn === 4 && v < .25 && !B.walkable(c, r + 1)) B.thing(v2 < .5 ? 'hedge' : 'pot', c + .5, r + .9, { v: v2 }); continue; }   // город, поле, аптекарський городик, теплиця: свої речі, жодних дерев
      if (zn === 1 && (blocked || tight || core || v >= .3)) { if (!tight && v < (core ? .12 : .5)) B.thing(v2 < .22 ? 'log' : v2 < .4 ? 'stump' : v2 < .62 ? 'bigfern' : v2 < .8 ? 'glowshroom' : 'rock', c + .5, r + .9, { v: v2 }); else if (tight && v < .3 && !B.walkable(c, r + 1)) B.thing(v2 < .5 ? 'glowshroom' : 'fern', c + .5, r + .9, { v: v2 }); continue; }   // гриби: колоди з трутовиками, пеньки, папороть, гриби-світлячки
      if (zn === 1 && !blocked && !tight && !nearW) { if (r >= GROVE) utr(hsh(c * 7.9 + r * 3.1) < .6 ? 'fir' : 'leaf', c + .5, r + .9, v2); continue; }   /* під задньою скелею (r < GROVE) дерева садить «гай» нижче */
      if (zn === 6 && (blocked || tight || core || grove <= .1 || v >= .4)) { if (!tight && v < .16) B.thing(v2 < .3 ? 'basket' : v2 < .42 ? 'barrel' : v2 < .75 ? 'flowers' : 'bush', c + .5, r + .9, { v: v2 }); else if (tight && v < .24 && !B.walkable(c, r + 1)) B.thing('flowers', c + .5, r + .9, { v: v2 }); continue; }   // сад: кошики з урожаєм, діжки, квіти
      // сад (zn 6): лише листяні дерева й квітучі вишні — жодних сосен чи бамбука; інших зон тут уже немає (кожна має свої рослини вище)
      if (!blocked && !tight && !nearW && grove > .1 && v < .4) { if (r >= GROVE) utr(v2 < .3 ? 'sakura' : v2 < .42 ? 'maple' : 'leaf', c + .5, r + .9, v2); }
      else if (!tight && v < .26) B.thing(v2 < .5 ? 'bush' : 'flowers', c + .5, r + .9, { v: v2 });
      else if (tight && v < .24 && !B.walkable(c, r + 1)) B.thing('flowers', c + .5, r + .9, { v: v2 });
    }
    /* ГАЙ ПІД ЗАДНЬОЮ СКЕЛЕЮ (власник 29.12: «прибери звідти всі дерева і пересади знову… з лівої сторони йолочки, як вони є; з правої — більше
     * китайський стиль, більше сакур… щоб кожне дерево було унікальне… сакура зливається з зеленим деревом — такого бути не має, одне спереду,
     * друге позаду, посади грамотно»). Дерева стоять РЯДАМИ В ГЛИБИНУ: задній ряд під скелею, далі ряди ближче; у сусідніх рядах дерева зсунуті
     * на пів кроку, тож жодне не стоїть рівно перед іншим, а в одному ряду крони не торкаються. Ліворуч (гриби) — густий ліс: ялини різних порід
     * упереміш із листяними. Праворуч (сад) — рідкий китайський сад: переважно сакури, між ними червоний клен, сосна «хмарами» й бамбук.
     * Кожне дерево — 'utree' зі своїм зерном (малює bio_art.js: utree), двох однакових немає. Перед дверима, стежками й спорудами не садимо. */
    { const RY = B.ROCK_Y, tall = [], hides = (c, r) => { for (let b = 0; b <= 6; b++) for (let a = -2; a <= 2; a++) { const q = B.at(Math.floor(c) + a, Math.floor(r) - b); if (q === K.PATH || q === K.PLAZA || q === K.STAIRS || q === K.BRIDGE || q === K.BED || q === K.PAD) return true; } return false; };
      const built = B.things.slice(0, N0).filter(q => q.r < GROVE + 2);
      const put = (kind, c, r, gapSame, gapAny, o) => { const cc = Math.floor(c), rr = Math.floor(r); if (c < 1.6 || c > CW - 1.6 || B.at(cc, rr) !== K.GROUND || hides(c, r)) return false;
        if (near(cc, rr, 2, (a, b) => B.at(a, b) === K.WATER || B.at(a, b) === K.FALL) || near(cc, rr, 1, (a, b) => B.walkable(a, b))) return false;
        if (built.some(q => Math.abs(q.c - c) < 2.5 && q.r > r - 5 && q.r < r + 1.2)) return false;                                           /* не затуляти двері, вулик, перголу, техніку */
        if (tall.some(q => { const dr = Math.abs(q.r - r); return Math.abs(q.c - c) < (dr < .95 ? gapSame : dr < 2.4 ? gapAny : .7); })) return false;   /* через ряд дерево вже далеко позаду — там досить не стояти точно одне за одним */                                   /* в одному ряду крони не торкаються; у різних — дерева не стоять одне перед одним */
        if (o.pal == null) { const nb = tall.filter(q => q.kind === kind && Math.abs(q.c - c) < 5.2 && Math.abs(q.r - r) < 6), p0 = Math.floor(hsh(c * 6.1 + r * 2.9) * 5); for (let q = 0; q < 5; q++) { o.pal = (p0 + q) % 5; if (!nb.some(t => t.pal === o.pal)) break; } }   /* сусідні дерева одного роду — різних відтінків, щоб крони не зливалися в одну пляму (власник 29.12) */
        const th = B.thing(kind === 'bamboo' ? 'bamboo' : 'utree', c, r, Object.assign({ kind, seed: 1 + hsh(c * 5.3 + r * 9.1) * 97, v: hsh(c * 2.1 + r) }, o)); tall.push(th); return true; };
      for (let n = B.things.length - 1; n >= N0; n--) { const th = B.things[n]; if (th.r < GROVE + .9 && (th.type === 'tree' || th.type === 'pine' || th.type === 'sakura-s' || th.type === 'bamboo')) B.things.splice(n, 1); }   /* старі дерева смуги — геть */
      const left = B.zoneAt(4, RY + 3) === 1 ? 1 : 0;   /* з якого боку ліс (гриби) */
      const side = (forest, x0, x1) => { /* власник 29.12 (другий раз): «засади ту частину ще більше деревами… там буде зона для посадки дерев перед скалою» — рядів більше, крок менший */
        const rows = forest ? [[RY + 1.3, 3.4, 0], [RY + 2.9, 3.6, 2], [RY + 4.5, 3.8, .9], [RY + 6.1, 4.2, 3]] : [[RY + 1.3, 4.2, 0], [RY + 3.3, 4.4, 2.3], [RY + 5.3, 4.8, .8]];
        /* кожен ряд засаджуємо щільно: йдемо вздовж ряду дрібним кроком і ставимо дерево всюди, де воно стає за правилами (stp тут — найменша відстань у ряду) */
        const ga = forest ? 1.3 : 1.8;
        rows.forEach(([r0, stp, off], ri) => { let i = 0; for (let x = x0 + 1.2 + off * .3; x < x1 - 1; x += .6) { const j = hsh(x * 3.3 + r0 * 7.7), c = x, r = r0 + (hsh(x * 1.9 + r0) - .5) * .5;
          const kind = forest ? ((i + ri) % 2 ? (j < .75 ? 'fir' : 'leaf') : (j < .3 ? 'fir' : 'leaf')) : [['sakura', 'cpine', 'sakura', 'maple', 'sakura', 'bamboo'], ['sakura', 'sakura', 'maple', 'sakura', 'cpine'], ['sakura', 'maple', 'sakura', 'sakura']][ri][i % [6, 5, 4][ri]];
          /* дві сакури поруч не мають зливатися в одну пляму: сусідні сакури — різних відтінків (pal), а зовсім упритул замість сакури стає клен чи сосна «хмарами» */
          const nb = kind === 'sakura' ? tall.filter(q => q.kind === 'sakura' && Math.abs(q.c - c) < 4.4 && Math.abs(q.r - r) < 5.2) : [], close = nb.some(q => Math.abs(q.c - c) < 2.3), k2 = close ? (i % 2 ? 'maple' : 'cpine') : kind;
          let pal; if (k2 === 'sakura') { const p0 = Math.floor(j * 4); for (let q = 0; q < 4; q++) { pal = (p0 + q) % 4; if (!nb.some(t => t.pal === pal)) break; } }
          if (put(k2, c, r, stp, ga, { pal })) { i++; x += stp - .7; } } }); };
      side(left === 1, 0, MID); side(left !== 1, MID, CW);
      /* ТРАВА ПІД СКЕЛЕЮ: рівна смужка жмутків уздовж підніжжя задньої скелі (і рідший другий рядок), щоб скеля не починалась одразу з землі;
       * перед дверима, вікнами, стежкою й водоспадом трави немає. Ліворуч — темна лісова, праворуч — світла лугова з квітками. */
      for (const [r0, stp, off] of [[RY + .45, 1.15, 0], [RY + 1.05, 2.3, .6]]) for (let x = 1 + off; x < CW - 1; x += stp) { const c = x + (hsh(x * 4.1 + r0) - .5) * .4, r = r0 + (hsh(x * 2.3 + r0 * 3) - .5) * .3, cc = Math.floor(c), rr = Math.floor(r);
        if (B.at(cc, rr) !== K.GROUND || near(cc, rr, 1, (a, b) => B.walkable(a, b) || B.at(a, b) === K.WATER || B.at(a, b) === K.FALL) || built.some(q => Math.abs(q.c - c) < 2.6 && q.r < RY + 2)) continue;
        B.thing('tgrass', c, r, { v: hsh(x * 7.7 + r0 * 1.3), warm: (c < MID) !== (left === 1) }); } }
    /* КРАЙ СКЕЛІ ВІЛЬНИЙ (власник 29.12: «не мають дерева чи щось знаходити на перила зі скали»): нічого з декору не стоїть у смузі поручня —
     * ближче ніж 1,2 клітинки над краєм тераси (і на самій скелі). Широкі предмети (дерева, колоди) — ще на пів клітинки далі. */
    /* біля майданчиків ліфта (вгорі й унизу шахти) нічого не стоїть — щоб техніка й рослини не лізли на диск і рамку (29.12) */
    for (const st of B.stairs) { const ey = B.edges[st.e].f(st.x); for (let n = B.things.length - 1; n >= N0; n--) { const th = B.things[n]; if (Math.abs(th.c - st.x) < 3.4 && ((th.r > ey - 2.6 && th.r < ey + .6) || (th.r > ey + B.WALL - .6 && th.r < ey + B.WALL + (th.type === 'growlamp' ? 7 : 3.2)))) B.things.splice(n, 1); } }
    { const WIDE = { tree: 1, utree: 1, pine: 1, 'sakura-s': 1, palm: 1, log: 1, bamboo: 1, treefern: 1, haystack: 1, hedge: 1, pampas: 1, bigfern: 1 };
      for (let n = B.things.length - 1; n >= N0; n--) { const th = B.things[n]; if (th.type === 'hoop') continue; const m = WIDE[th.type] ? 2.4 : 1.9;   /* гребінь скелі вищий (29.12) — смуга ширша */
        if (B.edges.some(e => { const ey = Math.min(e.f(th.c - .8), e.f(th.c), e.f(th.c + .8)); return th.r > ey - m && th.r < Math.max(e.f(th.c - .8), e.f(th.c), e.f(th.c + .8)) + .4; })) B.things.splice(n, 1); } }
    /* НІЩО НІ З ЧИМ НЕ ЗЛИВАЄТЬСЯ (власник 29.12): два предмети декору не стоять упритул і не затуляють один одного. Кожен має «слід» — пів ширини
     * й висоту в клітинках (FP); якщо сліди двох предметів перекриваються, менш важливий прибирається (дерева й споруди лишаються, дрібниці
     * поступаються). Дерево з деревом — окрема мірка: крони не торкаються (3,1 клітинки вбік, 4,4 у глибину). Смужка трави під скелею — виняток. */
    { const FP = { log: [1, .8], stump: [.55, .9], bush: [.75, .9], bigfern: [.85, .9], fern: [.5, .6], flowers: [.5, .5], glowshroom: [.45, .5], basket: [.5, .6], barrel: [.45, .9], rosebush: [.9, 1.3], currant: [.85, 1.3], foxglove: [.6, 2], mossmound: [.85, .8], chamomile: [.8, .7], marigold: [.8, .7], reed: [.5, 1.2], lotus: [.35, .3], rock: [.8, .9], srock: [.6, .6],
        rhubarb: [1, 1.2], rosemary: [.6, 1.5], topiary: [.7, 2.2], wheelbarrow: [.7, .8], crate: [.5, .7], pot: [.4, .8], hedge: [.65, .6], haystack: [.9, 1.2], sheaf: [.5, 1.1], pampas: [1.3, 3], compost: [.8, .8], poppies: [.9, 1.4], citrus: [.9, 3], nasturtium: [.9, .9], can: [.45, .6], sack: [.4, .8], agave: [.7, .9], aloe: [.8, 1.4], drybush: [.6, .8], opuntia: [.9, 1.6], cactus: [.9, 3], hibiscus: [.95, 1.6], heliconia: [1.3, 3], monstera: [.8, 1.1] }, TREE = { utree: 1, tree: 1, pine: 1, 'sakura-s': 1, palm: 1, leanpalm: 1, bamboo: 1, treefern: 1, citrus: 1 };
      const fp = th => TREE[th.type] ? [.5, 1.4] : FP[th.type] || [.6, .9], rank = th => TREE[th.type] ? 3 : th.u == null && !FP[th.type] ? 2 : (fp(th)[0] > .7 ? 1 : 0);
      const hit = (a, b) => { if (a.type === 'tgrass' || b.type === 'tgrass' || a.type === 'hoop' || b.type === 'hoop') return false; if (TREE[a.type] && TREE[b.type]) return a.type !== 'bamboo' && b.type !== 'bamboo' && !(a.kind && b.kind && a.r < GROVE && b.r < GROVE) && Math.abs(a.c - b.c) < 3.1 && Math.abs(a.r - b.r) < 4.4;
        if ((a.type === 'lotus') !== (b.type === 'lotus')) return false; const fa = fp(a), fb = fp(b), front = a.r >= b.r ? a : b, ff = a.r >= b.r ? fa : fb; return Math.abs(a.c - b.c) < (fa[0] + fb[0]) * .92 && Math.abs(a.r - b.r) < Math.max(.55, ff[1] * .8); };
      const keep = B.things.slice(0, N0).filter(q => q.type !== 'flora' && q.type !== 'sign'), dec = B.things.slice(N0).map((th, n) => [th, n]).sort((x, y) => rank(y[0]) - rank(x[0]) || (x[0].r < GROVE && x[0].kind ? -1 : 0) - (y[0].r < GROVE && y[0].kind ? -1 : 0) || x[1] - y[1]), drop = new Set();
      for (const [th] of dec) if (!TREE[th.type] && !FP[th.type]) keep.push(th);   /* споруди й техніка (вулик, стелаж, пергола, лампи…) стоять завжди — поступаються лише рослини й дрібниці */
      for (const [th] of dec) { if (!TREE[th.type] && !FP[th.type]) continue; if (keep.some(q => hit(th, q))) drop.add(th); else keep.push(th); }
      for (let n = B.things.length - 1; n >= N0; n--) if (drop.has(B.things[n])) B.things.splice(n, 1); }
    /* ЖОДНОГО ОДНАКОВОГО ПРЕДМЕТА (власник 29.12: «дрова, які лежать, кущики — нічого не має повторюватись, кожен елемент має бути унікальним…
     * почнемо з верхнього поверху, а потім далі»): кожна дрібниця дістає власне зерно `u` — за ним bio_art.js (UNI) складає їй свою картинку.
     * Зроблено: поверх 4 (гриби й сад), поверх 3 (коренеплоди й зелень), поверх 2 (зернові й плодові овочі), оазис — тобто весь сад (додати зону в UZ і генератори в UNI). */
    { const UT = { log: 1, stump: 1, bush: 1, bigfern: 1, fern: 1, flowers: 1, glowshroom: 1, basket: 1, barrel: 1, tgrass: 1, foxglove: 1, mossmound: 1, rosebush: 1, chamomile: 1, currant: 1, reed: 1, lotus: 1, rhubarb: 1, marigold: 1, rosemary: 1, topiary: 1, wheelbarrow: 1, crate: 1, pot: 1, hedge: 1, poppies: 1, pampas: 1, sheaf: 1, citrus: 1, nasturtium: 1, can: 1, haystack: 1, sack: 1, agave: 1, aloe: 1, drybush: 1, opuntia: 1, cactus: 1, hibiscus: 1, heliconia: 1, monstera: 1, treefern: 1, palm: 1 }, UZ = { 1: 1, 6: 1, 2: 1, 4: 1, 3: 1, 5: 1, 7: 1, 8: 1 };
      for (let n = N0; n < B.things.length; n++) { const th = B.things[n], zn = B.zoneAt(Math.floor(th.c), Math.floor(th.r)); if (UT[th.type] && (UZ[zn] || th.type === 'tgrass')) th.u = 1 + hsh(th.c * 13.7 + th.r * 29.3 + n * .01) * 97; } }
  } });

  /* Техніка куполів (охолоджувач, купіль, пульт грибної зони) — на своїх місцях УСЕРЕДИНІ купола (місця — у списку gear сектора).
   * Окремим ОСТАННІМ модулем: зерна «кожен предмет єдиний» у декорі залежать від порядку предметів, тож нове додаємо лише в кінець. */
  B.addModule({ id: 'domegear', build() { for (const d of B.domes) for (const [ty, dx, dy] of d.gear || []) B.thing(ty, d.cx + (d.flip ? -dx : dx), d.cy + dy, { sec: d.sec }); } });
})();
