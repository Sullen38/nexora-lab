/* ============================================================================
 * garden/bio_scene.js — БІОСФЕРА: СЦЕНА (NX.bioScene) — растри світу шматками, камера з трьома відстанями, дотики, живе
 * ----------------------------------------------------------------------------
 * ЕТАПИ A–B (власник 25.12 «починай», «продовжити»): рельєф, струмок, стежки, мости, острів, сектори, Брама гостей,
 * космос за куполом; Nexi ходить світом. Рослин ще немає (етап C). Старий сад (garden/garden.js) працює,
 * як працював: Біосфера поки відкривається лише окремо — адресою з ?bio=1 чи #bio (попередній перегляд у гілці) або
 * NX.bioScene.open(). Тільки телефон і планшет (власник 25.12): керування — лише дотик.
 *
 * РАСТРИ: нерухоме (NX.bioArt.paint) збирається раз шматками CW×CR клітинок — генератором, щоб не підвішувати сторінку;
 *   щокадру малюються лише шматки, що в кадрі. Високі предмети (NX.bio.things + таблички експонатів) — окремі спрайти,
 *   відсортовані за глибиною: на етапі B між ними стане Nexi.
 * КАМЕРА (cam.x, cam.y — центр кадру в одиницях світу; cam.k — пікселів на одиницю): три відстані —
 *   0 «огляд» (уся Біосфера), 1 «прогулянка» (масштаб кімнати, Nexi великий), 2 «зблизька» (сектор на весь екран).
 * ДОТИКИ: ОДИН ТАП — Nexi йде туди стежками (рушає одразу, камера їде за ним); перетягування — рух камери (тоді з'являється
 *   кнопка «до Nexi»); щипок — наближення; ДВА ТАПИ по сектору — зблизька до нього, ще два тапи — назад. Миші й наведення
 *   немає навмисно. ПЕРСОНАЖІ (garden/bio_actors.js) малюються за глибиною між високими предметами.
 * КАРТКА ВИДУ: тап по рослині, чаші чи табличці — знизу виїжджає картка (портрет, № у колекції, назва, латина, родина, клімат
 *   сектора, походження, життєвий цикл, запилення, спосіб збереження, зимівля) мовою сайту з даних NX.bioSpecies; Nexi йде до
 *   рослини й дивиться на неї. Картку змахують у будь-який бік або закривають тапом повз неї.
 * ТЕХНІКА: тап по лампі, вузлу клімату чи вивісці сектора, фільтрах, резервуару, геостанції, вулику, базі дронів чи
 *   дрону, дверях сховища й лабораторії, брамі, причалу — картка з описом і живими показниками з моделі NX.bioSim.
 *   Лампи сектора гаснуть за його добою (ніч сектора видно); бджоли з вулика літають до квіток і назад (foragers).
 * ЖИТТЯ (care): дрони догляду літають від ложа до ложа й сканують; сектори по черзі поливаються; у плесах риба; світляки.
 * ЖИВЕ щокадру (лише у видимій частині): відблиски води, струмені й піна водоспадів, світло ліхтарів і неону, клімат
 *   секторів (напівтемрява й туман грибів, тепле світло сухої зони…), пелюстки сакури, сон брами, мерехтіння зір.
 * ВХІД І ВИХІД: сакура-ліфт у кімнаті (garden/garden.js: enter) кличе open({ leave }); тап по сакурі на острові — Nexi йде
 *   до неї, екран гасне, close() і leave() — у кімнаті ліфт піднімає його назад. Адреса з ?bio=1 відкриває сад одразу.
 * МІСТОК ДО КІМНАТИ: як у старого саду — поки сцена відкрита, кадр малює вона (NX.loop.frame), дотики йдуть сюди;
 *   файли ядра не змінено. Закрилась — усе як було.
 * ========================================================================== */
NX.bioScene = (() => {
  const B = NX.bio, AR = NX.bioArt, AC = NX.bioActors, SIM = NX.bioSim, K = B.K, S = AR.S, TP = AR.TP, CW = 15, CR = 10, hh = AR.hh;
  /* де в горщику стоїть рослина: майже в центрі ґрунту (власник 28.12: «по центру горщика»); було .5 — ближче до переднього борту */
  const PLANT_Y = .12;
  const SAK = B.things.find(q => q.type === 'sakura') || { c: B.COLS / 2, r: 0 };   /* сакура на острові — де б не стояв острів */
  const G = { on: false, ready: false, level: 1, cam: { x: 480, y: 460, k: 1, to: null, free: false }, nexi: null, mark: null, fade: 0, out: 0, leave: null, card: null, ride: null, air: 0, bob: 0, bobV: 0, rip: -9, fx: [] };
  const chunks = [], sprites = [], waterCells = [], falls = [], wetStones = [];
  let warm = null;
  const bake = { cv: null, key: '', want: '', t: 0 };   /* запасне полотно предметів для загального огляду (див. frame) */

  // ---------- збірка растрів ----------
  function* buildG() {
    const nx = Math.ceil(B.COLS / CW), ny = Math.ceil(B.ROWS / CR);
    for (let cy = 0; cy < ny; cy++) for (let cx = 0; cx < nx; cx++) {
      const cv = document.createElement('canvas'); cv.width = CW * TP; cv.height = CR * TP; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
      c.translate(-cx * CW * TP, -cy * CR * TP); AR.paint(c, cx * CW - 4, cy * CR - 4, cx * CW + CW + 3, cy * CR + CR + 3);
      chunks.push({ cv, x: cx * CW * TP, y: cy * CR * TP }); yield (cy * nx + cx + 1) / (nx * ny);
    }
    for (const th of B.things) if (th.type !== 'door' && th.type !== 'sakura') sprites.push({ th, x: th.c * TP, y: th.r * TP });
    for (const b of B.beds) if (b.soil !== 'wild') sprites.push({ th: { type: 'probe', sec: b.sec }, bed: b, x: (b.x - b.rx * .82) * TP, y: (b.y + b.ry * .72) * TP + 16 });
    for (const b of B.beds) sprites.push({ th: { type: 'plaque', bed: b.id }, x: (b.x + b.rx * .78) * TP, y: (b.y + b.ry * .72) * TP + 16 });
    for (const b of B.beds) if (NX.bioFlora.has(b.id)) sprites.push({ th: { type: 'flora', id: b.id }, sec: b.sec, x: b.x * TP, y: (b.y + b.ry * (NX.bioFlora.front(b.id) ? .5 : PLANT_Y)) * TP, ph: b.x * 7 });   // рослина стоїть у своєму ложі
    for (const d of B.domes) { sprites.push({ th: { type: 'dome-back', d }, x: d.cx * TP, y: (d.cy - d.ry) * TP }); if (!d.open) sprites.push({ th: { type: 'dome-front', d }, x: d.cx * TP, y: (d.cy + d.ry) * TP + 6 }); }
    sprites.push({ th: { type: 'isle' }, fn: isleTree, x: IX, y: IY });                                                    /* сакура острівця-ліфта — за глибиною серед предметів */
    sprites.sort((a, b) => a.y - b.y);
    for (let r = 0; r < B.ROWS; r++) for (let c = 0; c < B.COLS; c++) { const k = B.at(c, r);
      if (k === K.WATER && B.at(c - 1, r) === K.WATER && B.at(c + 1, r) === K.WATER && B.at(c, r - 1) !== K.GROUND && B.at(c, r + 1) !== K.GROUND && AR.wetAt((c + .5) * TP, (r + .5) * TP) > .8) waterCells.push([c, r, B.waters.some(w => w.type === 'pond' && w.inside(c + .5, r + .5))]);
 }
    /* каміння, що лежить краєм у воді: від нього розходяться хвильки (тінь і піна — у самому спрайті, bio_art.js: stone) */
    for (const sp of sprites) if (sp.th.type === 'rock' || sp.th.type === 'srock') { const im = AR.sprite(sp.th); if (im && im.wet) wetStones.push([sp.x + im.wet[0], sp.x + im.wet[1], sp.y, (sp.x * .37) % 1]); }
    /* водоспади — рівно там, де їх намальовано (bio_art.js: fallSpans): відрізки по ~1 клітинці — [x, верх, висота, номер] */
    B.edges.forEach((e, en) => { for (const [xa, xb] of AR.fallSpans(e)) { const n = Math.max(1, Math.round((xb - xa) / TP)), w = (xb - xa) / n; for (let k = 0; k < n; k++) { const x = Math.round(xa + k * w); falls.push([x, Math.round(e.f((x + w / 2) / TP) * TP), B.WALL * TP + 6, en * 20 + k]); } } });
    if (B.topFall) { const xa = (B.topFall.x - B.topFall.w / 2) * TP, n = Math.round(B.topFall.w), w = B.topFall.w * TP / n; for (let k = 0; k < n; k++) { const x = Math.round(xa + k * w), y0 = Math.max(AR.mountain.fallTop(x + 4), AR.mountain.fallTop(x + w / 2), AR.mountain.fallTop(x + w - 4)); falls.push([x, y0, 6 * TP + 6 - y0, 90 + k]); } }   /* верхній водоспад — живий на всю висоту: від сідла гори до плеса (власник 29.12) */
    G.ready = true;
  }
  function ensure() { if (G.ready) return; warm = warm || buildG(); while (!warm.next().done); }

  // ---------- камера ----------
  const L = () => NX.loop;
  function levels() { const vw = L().vw, vh = L().vh, walk = vh / 618; return [Math.min(vw / (B.W + 24), vh / (B.H + 200)), walk, walk * 2]; }
  /** Четверта, найближча відстань — «одна грядка на екран» (Д5): масштаб, за якого рослина стоїть великою над своєю карткою. */
  function bedK(b) { const Lp = L(), lv = levels(), im = b && NX.bioFlora.sprite(b.id), w = im ? im.cv.width / S : 40, h = im ? im.cv.height / S : 40; return Math.max(lv[1], Math.min(Lp.vw / 84, lv[1] * 3.2, Lp.vw / (w + 14), Lp.vh * .43 / (h + 16))); }
  function clampCam(cm) {
    const vw = L().vw / cm.k, vh = L().vh / cm.k, x0 = -12, x1 = B.W + 12, y0 = -(AR.mountain.h - 4) /* верх гори за садом: вище камера не йде, неба над скелею не видно (власник 29.12) */, y1 = B.H + 16 + (G.card && !G.card.out ? vh * .49 : 0);   // з карткою можна прокрутити нижче: нижні сектори не ховаються під нею
    cm.x = vw >= x1 - x0 ? (x0 + x1) / 2 : Math.max(x0 + vw / 2, Math.min(x1 - vw / 2, cm.x));
    cm.y = vh >= y1 - y0 ? y0 + vh / 2 /* екран вищий за сад (загальний огляд на телефоні): верх екрана — на верху гори, порожнє лишається внизу */ : Math.max(y0 + vh / 2, Math.min(y1 - vh / 2, cm.y));
  }
  /** Плавно перевести камеру: центр (x, y) в одиницях світу, k — масштаб (або номер відстані 0 | 1 | 2). */
  function look(x, y, k, now) {
    const lv = levels(), kk = k == null ? G.cam.k : k <= 2 && Number.isInteger(k) ? lv[k] : k, to = { x, y, k: kk }; clampCam(to);
    if (Number.isInteger(k) && k <= 2) G.level = k;
    if (now) { Object.assign(G.cam, to); G.cam.to = null; } else G.cam.to = to;
  }
  const toWorld = (sx, sy) => [G.cam.x + (sx - L().vw / 2) / G.cam.k, G.cam.y + (sy - L().vh / 2) / G.cam.k];
  /** Сектор у точці світу (одиниці) — або null (спільна територія). */
  function sectorAt(x, y) { const n = B.secAt(Math.floor(x / B.T), Math.floor(y / B.T)); return n ? B.SECTORS[n - 1] : null; }
  function sectorBox(s) { const g = B.secGeo.find(q => q.sec === s.id); return { x: (g.cx - 9.6) * B.T, y: (g.cy - 8.2) * B.T, w: 19.2 * B.T, h: 16.4 * B.T }; }

  /** Показати сектор за id: k — відстань (1 прогулянка, 2 зблизька — увесь сектор у кадрі). */
  function focus(id, k, now) { const s = B.sector(id), b = sectorBox(s), lv = levels(); look(b.x + b.w / 2, b.y + b.h / 2, k === 2 ? Math.max(lv[1] * 1.15, Math.min(lv[2], L().vw / (b.w + 8))) : lv[1], now); G.level = k === 2 ? 2 : 1; G.focusId = id; }

  // ---------- дотики ----------
  const pts = new Map(); let drag = null, pinch = null, lastTap = null;
  function onDown(e) { if (!G.on || e.target !== L().canvas) return; e.stopPropagation();
    if (G.card && !G.card.out) { const r = cardRect(); if (e.clientY >= r[1]) { G.card.grab = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; } }   // картку тягнуть — змахнути в будь-який бік
    pts.set(e.pointerId, [e.clientX, e.clientY]); G.cam.to = null;
    if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), moved: false };
    else if (pts.size === 2) { const a = [...pts.values()]; pinch = { d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), k: G.cam.k }; drag = null; } }
  function onMove(e) { const k = G.card; if (G.on && k && k.grab && k.grab.id === e.pointerId) { e.stopPropagation(); k.dx = e.clientX - k.grab.x; k.dy = e.clientY - k.grab.y; return; }
    if (!G.on || !pts.has(e.pointerId)) return; e.stopPropagation(); pts.set(e.pointerId, [e.clientX, e.clientY]); const cm = G.cam;
    if (pinch && pts.size >= 2) { const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), lv = levels(), mx = (a[0][0] + a[1][0]) / 2, my = (a[0][1] + a[1][1]) / 2, w = toWorld(mx, my);
      cm.k = Math.max(lv[0] * .9, Math.min(Math.max(lv[2] * 1.25, bedK()), pinch.k * d / Math.max(1, pinch.d))); cm.x = w[0] - (mx - L().vw / 2) / cm.k; cm.y = w[1] - (my - L().vh / 2) / cm.k; clampCam(cm);
      G.level = cm.k < (lv[0] + lv[1]) / 2 ? 0 : cm.k < (lv[1] + lv[2]) / 2 ? 1 : 2; return; }
    if (drag) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 8) drag.moved = true;
      if (drag.moved) { cm.x -= (e.clientX - drag.x) / cm.k; cm.y -= (e.clientY - drag.y) / cm.k; clampCam(cm); cm.free = true; } drag.x = e.clientX; drag.y = e.clientY; } }
  function onUp(e) { const k = G.card; if (k && k.grab && k.grab.id === e.pointerId) { if (G.on) e.stopPropagation(); k.grab = null; if (Math.hypot(k.dx, k.dy) > 46) { k.out = .001; k.vx = k.dx; k.vy = k.dy; } else if (Math.hypot(k.dx, k.dy) < 6) { k.dx = k.dy = 0; } else k.back = true; return; }
    if (!pts.has(e.pointerId)) return; if (G.on) e.stopPropagation(); pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
    if (drag && !drag.moved && performance.now() - drag.t < 320 && e.type === 'pointerup') { const now = performance.now();
      if (lastTap && now - lastTap.t < 340 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 36) { doubleTap(e.clientX, e.clientY); lastTap = null; } else { lastTap = { t: now, x: e.clientX, y: e.clientY }; tap(e.clientX, e.clientY); } }
    if (!pts.size) drag = null; }
  const btn = () => { const Lp = L(); return [Lp.vw - 62, Lp.vh - 76, 50, 50]; };                            // кнопка «до Nexi» (є, коли камеру відвели або його не видно)
  const lost = () => { const n = G.nexi, Lp = L(), cm = G.cam; if (!n) return false; const sx = Lp.vw / 2 + (n.x - cm.x) * cm.k, sy = Lp.vh / 2 + (n.y - 28 - cm.y) * cm.k; return cm.free || sx < 10 || sx > Lp.vw - 10 || sy < 30 || sy > Lp.vh - 20; };
  /** Один тап: Nexi йде туди стежками (рушає одразу). Тап по кнопці — камера повертається до нього. */
  function tap(sx, sy) {
    if (G.ride) return;                                                                                                   /* острівець летить — чекаємо */
    const n = G.nexi; if (!n) return; const b = btn();
    if (lost() && !G.card && sx >= b[0] && sx <= b[0] + b[2] && sy >= b[1] && sy <= b[1] + b[3]) { G.cam.free = false; const lv = levels(); look(n.x, n.y - 26, Math.max(G.cam.k, lv[1] * .8)); return; }
    const [x, y] = toWorld(sx, sy);
    if (G.card && !G.card.out) { G.card.out = .001; G.card.vx = 0; G.card.vy = 60; }                              // тап повз картку — закрити її
    const hit = plantAt(x, y), tc = techAt(x, y);
    if (tc && (!hit || tc.d < Math.abs(x - hit.x * B.T) + Math.abs(y - (hit.y + hit.ry * PLANT_Y) * B.T) * .3)) { openTech(tc); return; }
    if (hit) { G.card = { bed: hit, t0: NX.time, dx: 0, dy: 0, out: 0 }; n.auto = false; n.arrive = q => { q.look = NX.time + 6; q.arrive = null; }; if (!(hit.stop && n.goTo((hit.stop[0] + 1) * B.T, (hit.stop[1] + 1) * B.T))) n.arrive = null; G.mark = null;
      const im = NX.bioFlora.sprite(hit.id), kk = Math.max(G.cam.k, levels()[1]), top = (im ? im.oy / S : 20); G.cam.free = true; look(hit.x * B.T, hit.y * B.T - top / 2 + L().vh * .235 / kk, kk); return; }   // камера ставить рослину над карткою   // тап по рослині чи її табличці — картка виду, Nexi йде до неї
    if (G.leave && !G.out && Math.abs(x - SAK.c * B.T) < 34 && y > SAK.r * B.T - 72 && y < SAK.r * B.T + 4) { n.auto = false; const go = () => { G.ride = { dir: -1, q: 0 }; n.dir = 1; n.back = false; burst(14); };   /* острівець здіймається з Nexi — так само, як привіз */ if (!n.goTo((B.entry[0] + 1) * B.T, (B.entry[1] + 1) * B.T)) go(); else n.arrive = () => { n.arrive = null; go(); }; return; }   // тап по сакурі на острові — Nexi йде до ліфта й повертається в кімнату
    const q = B.nearest(x / B.T, y / B.T, 3.5); if (!q) return;
    n.auto = false; n.arrive = null; if (n.goTo(q[0] * B.T, q[1] * B.T)) { G.mark = { x: q[0] * B.T, y: q[1] * B.T, t: NX.time }; if (G.cam.k >= levels()[1] * .7) G.cam.free = false; }
  }
  /** Яке ложе під точкою світу (одиниці): сама чаша, табличка або рослина над нею. */
  function plantAt(x, y) {
    let best = null, bd = 1e9; for (const b of B.beds) { const im = NX.bioFlora.sprite(b.id), bx = b.x * B.T, by = (b.y + b.ry * PLANT_Y) * B.T, hw = Math.max(b.rx * B.T, im ? im.cv.width / S / 2 * .8 : 0) + 3, top = by - (im ? im.oy / S : 10) - 2, bot = (b.y + b.ry) * B.T + 12;
      if (x < bx - hw || x > bx + hw || y < top || y > bot) continue; const d = Math.abs(x - bx) + Math.abs(y - by) * .3; if (d < bd) { bd = d; best = b; } }
    return best;
  }
  // ---------- техніка: що можна торкнути, крім рослин ----------
  const TECH = { mast: 'console', cam: 'console', sprinkler: 'console', valve: 'console', growlamp: 'growlamp', console: 'console', sign: 'console', filters: 'filters', tank: 'tank', geo: 'geo', hive: 'hive', dronebase: 'dronebase', gate: 'gate', dock: 'dock', mchill: 'chiller', msoak: 'soak', mpanel: 'mpanel' };
  /** Яка техніка під точкою світу (одиниці): спрайт пристрою, двері сховища чи лабораторії в скелі, дрон у польоті. */
  function techAt(x, y) {
    let best = null, bd = 1e9; const X = x * S, Y = y * S, put = (d, o) => { if (d < bd) { bd = d; best = o; o.d = d; } };
    for (const sp of sprites) { const kd = TECH[sp.th.type]; if (!kd) continue; const im = AR.sprite(sp.th); if (!im) continue; const pad = Math.max(8, (44 - im.cv.width) / 2), x0 = sp.x - im.ox - pad;
      if (X < x0 || X > x0 + im.cv.width + pad * 2 || Y < sp.y - im.oy - 8 || Y > sp.y + 10) continue;
      const th = sp.th.type !== 'console' && TECH[sp.th.type] === 'console' ? B.things.find(q => q.type === 'console' && q.sec === sp.th.sec) || sp.th : sp.th;
      put((Math.abs(X - sp.x) + Math.abs(Y - (sp.y - im.oy / 2)) * .3) / S, { kind: kd, sec: sp.th.sec || (kd === 'hive' ? 'orchard' : null), x: sp.x / S, y: sp.y / S, top: im.oy / S, th }); }
    for (const th of B.things) { if (th.type !== 'door') continue; const cx = th.c * B.T, by = th.r * B.T; if (Math.abs(x - cx) < 24 && y > by - 34 && y < by + 5) put(Math.abs(x - cx) / 2, { kind: th.id, sec: null, x: cx, y: by, top: 30, th }); }
    for (const d of B.domes) { if (!d.open || d.sec !== 'mush') continue; const gr = AR.domeGear(d), [fx, fy] = gr.fan;                                   // комунікації на самому куполі: форсунки туману на ребрах і витяжка у верхівці
      for (const [nx, ny] of gr.noz) { const dd = Math.hypot(X - nx, Y - ny - 4); if (dd < 20) put(dd / S, { kind: 'fogger', sec: d.sec, x: nx / S, y: (ny + 12) / S, top: 12, th: { type: 'mfog' } }); }
      if (Math.abs(X - fx) < 32 && Y > fy - 30 && Y < fy + 16) put(Math.abs(X - fx) / S / 2, { kind: 'mvent', sec: d.sec, x: fx / S, y: (fy + 14) / S, top: 22, th: { type: 'mvent' } }); }
    for (const d of drones) if (Math.abs(X - d.x) < 22 && Math.abs(Y - d.y) < 18) put(0, { kind: 'dronebase', sec: null, x: d.x / S, y: d.y / S + 30, top: 34, th: B.things.find(q => q.type === 'dronebase') });
    return best;
  }
  /** Тап по техніці: картка з описом і живими показниками; Nexi підходить ближче, камера ставить пристрій над карткою. */
  function openTech(tc) {
    const n = G.nexi; G.card = { tech: tc, t0: NX.time, dx: 0, dy: 0, out: 0 }; G.mark = null;
    const q = B.nearest(tc.x / B.T, tc.y / B.T + .8, 6); n.auto = false; n.arrive = null; if (q && n.goTo(q[0] * B.T, q[1] * B.T)) n.arrive = a => { a.look = NX.time + 6; a.arrive = null; };
    const kk = Math.max(G.cam.k, levels()[1]); G.cam.free = true; look(tc.x, tc.y - tc.top / 2 + L().vh * .2 / kk, kk);
  }
  /** Портрет пристрою для картки: його спрайт; для дверей у скелі — шматок намальованого світу. */
  function techImg(tc) {
    if (tc.img) return tc.img; const th = tc.th;
    if (th && th.type !== 'door') { const im = AR.sprite(th); return (tc.img = im ? im.cv : null); }
    const cv = document.createElement('canvas'); cv.width = 104; cv.height = 96; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    c.translate(-(th.c * TP - 52), -(th.r * TP - 84)); AR.paint(c, Math.floor(th.c) - 6, Math.floor(th.r) - 7, Math.floor(th.c) + 6, Math.floor(th.r) + 4); return (tc.img = cv);
  }
  /** Вміст картки техніки: портрет, назва, сектор, як це працює, і показники з моделі саду (NX.bioSim) — живі, оновлюються щокадру. */
  function techBody(c, k, t, X, Y, W, H, u, sec) {
    const tc = k.tech, TT = (key, v) => NX.t('garden.bio.tech.' + key, v), pw = 76 * u, ph = 84 * u, px = X + 12 * u, py = Y + 18 * u;
    c.fillStyle = '#14112e'; c.fillRect(px, py, pw, ph); c.fillStyle = '#1c1940'; c.fillRect(px, py + ph - 12 * u, pw, 12 * u);
    const im = techImg(tc); if (im) { const sc = Math.min((pw - 8 * u) / im.width, (ph - 8 * u) / im.height, 2 * u), w = im.width * sc, h = im.height * sc; c.imageSmoothingEnabled = false; c.drawImage(im, px + (pw - w) / 2, py + ph - 4 * u - h, w, h); }
    const tx = px + pw + 12 * u, tw = X + W - 12 * u - tx; c.textBaseline = 'top'; c.textAlign = 'left';
    c.fillStyle = '#ffffff'; c.font = `${11 * u}px "Press Start 2P", monospace`; let yy = py + 4 * u; yy += wrap(c, String(TT('name.' + tc.kind)).toUpperCase(), tx, yy, tw, 16 * u, 3) + 6 * u;
    c.fillStyle = sec.col; c.font = `${11 * u}px system-ui, sans-serif`; wrap(c, tc.sec ? sec.n + ' · ' + NX.t('garden.bio.sec.' + tc.sec) : NX.t('garden.bio.title'), tx, yy, tw, 14 * u, 2);
    c.fillStyle = '#c8c4f0'; c.font = `${12.5 * u}px system-ui, sans-serif`; let ry = py + ph + 10 * u; ry += wrap(c, TT('desc.' + tc.kind), X + 14 * u, ry, W - 28 * u, 16 * u, 5) + 8 * u;
    const rows = SIM.read(tc.kind, { sec: tc.sec, busy: drones.filter(d => d.bed).length, all: tc.kind === 'hive' ? fora.length : drones.length, out: fora.filter(f => f.st).length }, t), lw = 150 * u;
    for (const [lab, val] of rows) { if (ry > Y + H - 20 * u) break; c.fillStyle = '#231f45'; c.fillRect(X + 14 * u, ry - 4 * u, W - 28 * u, u); c.fillStyle = '#8a86b8'; c.font = `${11 * u}px system-ui, sans-serif`; wrap(c, TT('read.' + lab), X + 14 * u, ry, lw - 6 * u, 13 * u, 2); c.fillStyle = sec.col; c.fillRect(X + 14 * u + lw - 10 * u, ry + 4 * u, 4 * u, 4 * u); c.fillStyle = '#f0eeff'; c.font = `${12.5 * u}px system-ui, sans-serif`; const hgt = wrap(c, val, X + 14 * u + lw, ry - u, W - 28 * u - lw, 15 * u, 2); ry += Math.max(hgt, 14 * u) + 8 * u; }
  }
  const cardRect = () => { const Lp = L(), h = G.card && G.card.tech ? Math.min(244, Lp.vh * .36) : Math.min(356, Lp.vh * .46); return [10, Lp.vh - h - 10, Lp.vw - 20, h]; };
  function wrap(c, txt, x, y, w, lh, max = 3) { const words = String(txt).split(' '); let line = '', n = 0; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (c.measureText(t).width > w && line) { c.fillText(line, x, y + n * lh); line = wd; if (++n >= max) return n * lh; } else line = t; } if (line) { c.fillText(line, x, y + n * lh); n++; } return n * lh; }
  /** Картка виду: портрет, номер у колекції, назва, латина й родина, коротка розповідь (garden.bio.story), далі — рядки фактів із даних (NX.bioSpecies) мовою сайту. */
  function drawCard(c, t, dt, dpr) {
    const k = G.card; if (!k) return; const b = k.bed, sp = b && NX.bioSpecies.get(b.id), sec = b ? B.sector(b.sec) : k.tech.sec ? B.sector(k.tech.sec) : { col: '#3be8ff' }, r = cardRect(), T = (key, v) => NX.t('garden.bio.card.' + key, v);
    if (k.out) { k.out += dt / .25; k.dx += k.vx * dt * 8; k.dy += k.vy * dt * 8; if (k.out >= 1) { G.card = null; look(G.cam.x, G.cam.y, G.cam.k); return; } } else if (k.back) { k.dx *= Math.pow(.001, dt); k.dy *= Math.pow(.001, dt); if (Math.hypot(k.dx, k.dy) < 1) { k.dx = k.dy = 0; k.back = false; } }
    const inn = Math.min(1, (t - k.t0) / .22), ease = 1 - (1 - inn) * (1 - inn), X = (r[0] + k.dx) * dpr, Y = (r[1] + k.dy + (1 - ease) * 60) * dpr, W = r[2] * dpr, H = r[3] * dpr, u = dpr;
    c.globalAlpha = ease * (k.out ? 1 - k.out : 1); c.fillStyle = '#05041a'; c.fillRect(X - 3 * u, Y - 3 * u, W + 6 * u, H + 6 * u); c.fillStyle = sec.col; c.fillRect(X - u, Y - u, W + 2 * u, H + 2 * u); c.fillStyle = '#0d0b24'; c.fillRect(X + u, Y + u, W - 2 * u, H - 2 * u);
    c.fillStyle = sec.col; c.fillRect(X + W / 2 - 18 * u, Y + 6 * u, 36 * u, 3 * u);                                  // ручка: картку можна змахнути
    if (k.tech) { techBody(c, k, t, X, Y, W, H, u, sec); c.globalAlpha = 1; return; }
    const pw = 92 * u, ph = 112 * u, px = X + 12 * u, py = Y + 18 * u; c.fillStyle = '#14112e'; c.fillRect(px, py, pw, ph); c.fillStyle = '#1c1940'; c.fillRect(px, py + ph - 14 * u, pw, 14 * u);
    const im = NX.bioFlora.sprite(b.id); if (im) { const sc = Math.min((pw - 8 * u) / im.cv.width, (ph - 8 * u) / im.cv.height, 2 * u), w = im.cv.width * sc, h = im.cv.height * sc; c.imageSmoothingEnabled = false; c.drawImage(im.cv, px + (pw - w) / 2, py + ph - 4 * u - h, w, h); }
    const tx = px + pw + 12 * u, tw = X + W - 12 * u - tx; c.textBaseline = 'top'; c.textAlign = 'left';
    c.fillStyle = sec.col; c.font = `${11 * u}px system-ui, sans-serif`; c.fillText(T('no', { n: sp.no }), tx, py);
    c.fillStyle = '#ffffff'; c.font = `${11 * u}px "Press Start 2P", monospace`; let yy = py + 18 * u; yy += wrap(c, String(NX.t('garden.crop.' + b.id)).toUpperCase(), tx, yy, tw, 16 * u, 2) + 4 * u;
    c.fillStyle = '#c8c4f0'; c.font = `italic ${13 * u}px Georgia, serif`; yy += wrap(c, sp.latin, tx, yy, tw, 16 * u, 2) + 2 * u;
    c.fillStyle = '#8a86b8'; c.font = `${11 * u}px system-ui, sans-serif`; c.fillText(sp.family, tx, yy); yy += 16 * u;
    c.fillStyle = sec.col; c.font = `${11 * u}px system-ui, sans-serif`; wrap(c, sec.n + ' · ' + NX.t('garden.bio.sec.' + sec.id) + ' · ' + T('clim', { t: sec.t, h: sec.h }), tx, yy, tw, 14 * u, 2);
    const rows = [sp.king === 'fungi' ? [T('lab.king'), T('fungi')] : null, [T('lab.origin'), T('origin.' + sp.origin)], [T('lab.life'), T('life.' + sp.life)], sp.king === 'fungi' ? null : [T('lab.poll'), T('poll.' + sp.poll)], [T('lab.keep'), T('keep.' + sp.keep)], sp.chill ? [T('lab.chill'), T('chill')] : null].filter(Boolean);
    let ry = py + ph + 10 * u; const lw = 104 * u;
    c.fillStyle = '#c8c4f0'; c.font = `${12.5 * u}px system-ui, sans-serif`; ry += wrap(c, NX.t('garden.bio.story.' + b.id), X + 14 * u, ry, W - 28 * u, 16 * u, 5) + 10 * u;   // коротка розповідь про вид
    for (const [lab, val] of rows) { if (ry > Y + H - 20 * u) break; c.fillStyle = '#8a86b8'; c.font = `${11 * u}px system-ui, sans-serif`; wrap(c, lab, X + 14 * u, ry, lw - 6 * u, 13 * u, 2); c.fillStyle = '#f0eeff'; c.font = `${12.5 * u}px system-ui, sans-serif`; const hgt = wrap(c, val, X + 14 * u + lw, ry - u, W - 28 * u - lw, 15 * u, 2); c.fillStyle = '#231f45'; c.fillRect(X + 14 * u, ry + Math.max(hgt, 14 * u) + 3 * u, W - 28 * u, u); ry += Math.max(hgt, 14 * u) + 8 * u; }
    c.globalAlpha = 1;
  }
  /** Два тапи: по рослині — «одна грядка на екран» (рослина велика над карткою; ще раз — назад до прогулянки);
   *  по сектору — зблизька до нього (весь сектор у кадрі); уже зблизька — назад до прогулянки. */
  function doubleTap(sx, sy) {
    const [x, y] = toWorld(sx, sy), lv = levels(), bed = G.card && !G.card.out && G.card.bed;
    if (bed) { const kk = bedK(bed), im = NX.bioFlora.sprite(bed.id), top = im ? im.oy / S : 20;                         // перший тап пари вже відкрив картку цього виду
      if (G.cam.k > kk * .9) { look(bed.x * B.T, bed.y * B.T - top / 2 + L().vh * .235 / lv[1], 1); return; }
      G.cam.free = true; G.level = 2; look(bed.x * B.T, bed.y * B.T - top / 2 + 5 + L().vh * .225 / kk, kk); return; }
    if (G.cam.k > (lv[1] + lv[2]) / 2) { look(x, y, 1); return; }
    const s = sectorAt(x, y); if (s) focus(s.id, 2); else look(x, y, 2);
  }

  // ---------- кадр ----------
  function frame(Lp) {
    const now = performance.now() / 1000, dt = Math.min(.1, now - Lp.last); Lp.last = now; NX.time += dt; Lp.frames++;
    SIM.step(dt, NX.time);
    const t = NX.time, c = Lp.c, cm = G.cam, W = Lp.canvas.width, H = Lp.canvas.height, dpr = Lp.dpr;
    for (const a of AC.list) a.update(dt); rideStep(dt, t); if (G.nexi) { AC.life(G.nexi, t); const n = G.nexi; if (n.moving && !cm.free && !cm.to && !pts.size) { const a = 1 - Math.exp(-dt * 4), to = { x: n.x, y: n.y - 26, k: cm.k }; clampCam(to); cm.x += (to.x - cm.x) * a; cm.y += (to.y - cm.y) * a; } }
    if (cm.to) { const a = 1 - Math.exp(-dt * 6); cm.x += (cm.to.x - cm.x) * a; cm.y += (cm.to.y - cm.y) * a; cm.k += (cm.to.k - cm.k) * a; if (Math.abs(cm.to.k - cm.k) < .002 && Math.hypot(cm.to.x - cm.x, cm.to.y - cm.y) < .3) { Object.assign(cm, cm.to); cm.to = null; } }
    const s = cm.k * dpr / S, ox = W / 2 - cm.x * S * s, oy = H / 2 - cm.y * S * s;                     // растр світу (S px на од.) → пікселі полотна
    const vx0 = (0 - ox) / s, vy0 = (0 - oy) / s, vx1 = (W - ox) / s, vy1 = (H - oy) / s;              // видимий прямокутник у пікселях растру
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false;
    c.drawImage(AR.sky(W, H), 0, 0);
    for (let n = 0; n < 14; n++) { const a = .5 + .5 * Math.sin(t * (1 + hh(n, 61) * 2) + n); c.globalAlpha = a * .8; c.fillStyle = '#ffffff'; c.fillRect(Math.floor(hh(n, 62) * W), Math.floor(hh(n, 63) * H * .6), dpr * 2, dpr * 2); }
    c.globalAlpha = 1;
    const pl = AR.planet(), ps = cm.k * dpr * 2.3, ppx = W / 2 + (690 - cm.x * .85 - 70) * cm.k * dpr - pl.width * ps / 2, ppy = H / 2 + (-300 - cm.y * .93) * cm.k * dpr - pl.height * ps / 2;   /* планета сходить із-за гори (гора за садом закрила її старе місце, 29.12) */
    c.drawImage(pl, Math.round(ppx), Math.round(ppy), Math.round(pl.width * ps), Math.round(pl.height * ps));   // планета за куполом — повільніший паралакс
    { const mt = AR.mountain(), mx0 = Math.round(ox), mx1 = Math.round(mt.width * s + ox), my1 = Math.round(oy), my0 = Math.round(oy - mt.height * s); if (my1 > 0 && mx1 > 0 && mx0 < W) c.drawImage(mt, mx0, my0, mx1 - mx0, my1 - my0); }   // гора за садом: задня скеля йде вгору й тане в небі (власник 29.12)
    for (const ch of chunks) { if (ch.x > vx1 || ch.y > vy1 || ch.x + ch.cv.width < vx0 || ch.y + ch.cv.height < vy0) continue;
      const x0 = Math.round(ch.x * s + ox), y0 = Math.round(ch.y * s + oy), x1 = Math.round((ch.x + ch.cv.width) * s + ox), y1 = Math.round((ch.y + ch.cv.height) * s + oy); c.drawImage(ch.cv, x0, y0, x1 - x0, y1 - y0); }
    c.setTransform(s, 0, 0, s, ox, oy);
    live(c, t, vx0, vy0, vx1, vy1, s);
    isleBack(c, t, dt, vy0);
    if (G.mark) { const m = G.mark, q = (t - m.t) % 1.2 / 1.2, n = G.nexi; if (!n || !n.moving || n.auto) G.mark = null; else { c.globalAlpha = .9 * (1 - q); c.fillStyle = '#3be8ff'; const r = 6 + q * 14, X = m.x * S, Y = m.y * S; c.fillRect(X - r, Y - 1, r * 2, 2); c.fillRect(X - 1, Y - r * .5, 2, r); c.globalAlpha = 1; c.fillStyle = '#c8f8ff'; c.fillRect(X - 3, Y - 2, 6, 4); } }   // куди йде Nexi
    /* ЗАГАЛЬНИЙ ОГЛЯД: здалеку (s < .45) предмети не гойдаються, тож тіні й усі предмети малюються один раз у запасне полотно
     * й далі кладуться одним шматком, доки камера стоїть (оновлення раз на 3 с — рослини ростуть). Без цього великий сад
     * (1300+ предметів у кадрі) на огляді давав 33 кадри/с замість 60. Персонажі здалеку малюються поверх предметів. */
    const acts = AC.list.slice().sort((a, b) => a.y - b.y); let ai = 0;
    const far = s < .45 && !cm.to && !pts.size && !G.ride && !G.bob, key = far ? W + ',' + H + ',' + s.toFixed(5) + ',' + ox.toFixed(1) + ',' + oy.toFixed(1) : '';
    const statics = (q, withActors) => { shadows(q, vx0, vy0, vx1, vy1);
      for (const sp of sprites) { if (withActors) while (ai < acts.length && acts[ai].y * S <= sp.y) acts[ai++].draw(q, t);                 // персонажі — за глибиною між предметами
        if (sp.fn) { sp.fn(q, t); continue; } if (sp.y < vy0 - 10 || sp.y > vy1 + 330 || sp.x < vx0 - 200 || sp.x > vx1 + 200) continue; const im = AR.sprite(sp.th); if (!im) continue; const X = Math.round(sp.x - im.ox), Y = Math.round(sp.y - im.oy);
        if (!im.sway || s < .45) { q.drawImage(im.cv, X, Y); continue; }                                                                  // здалеку гойдання не видно — малюємо цілим
        const w = im.cv.width, ph = sp.x * .05 + sp.y * .03, a1 = Math.sin(t * 1.3 + ph) * im.sway, a2 = Math.sin(t * 2.9 + ph * 1.7) * im.sway * .35;
        for (let y0 = 0; y0 < im.cv.height; y0 += 12) { const bh = Math.min(12, im.cv.height - y0), h = Math.max(0, (im.oy - y0 - bh / 2) / im.oy); q.drawImage(im.cv, 0, y0, w, bh, X + Math.round((a1 + a2) * h * h), Y + y0, w, bh); } } };   // рослина гойдається смугами: низ стоїть, верхівка ходить
    if (far && key === bake.want) {
      if (bake.key !== key || t - bake.t > 3) { if (!bake.cv) bake.cv = document.createElement('canvas'); const bc = bake.cv; if (bc.width !== W || bc.height !== H) { bc.width = W; bc.height = H; } const q = bc.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, W, H); q.imageSmoothingEnabled = false; q.setTransform(s, 0, 0, s, ox, oy); statics(q, false); bake.key = key; bake.t = t; }
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bake.cv, 0, 0); c.setTransform(s, 0, 0, s, ox, oy);
    } else statics(c, true);
    bake.want = key;
    while (ai < acts.length) acts[ai++].draw(c, t);
    isleFx(c, t, dt);
    bees(c, t, vx0, vy0, vx1, vy1); foragers(c, t, dt, vx0, vy0, vx1, vy1); care(c, t, dt, vx0, vy0, vx1, vy1);
    light(c, t, vx0, vy0, vx1, vy1);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (G.fade > 0 || G.out > 0) { if (G.out > 0) G.out += dt / .7; else G.fade = Math.max(0, G.fade - dt / .8); c.globalAlpha = Math.min(1, G.out > 0 ? G.out : G.fade); c.fillStyle = '#05041a'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; if (G.out >= 1) { const f = G.leave; close(); if (f) f(); requestAnimationFrame(() => Lp.frame()); return; } }   // плавний вхід і вихід
    drawCard(c, t, dt, dpr);
    if (lost() && !G.card) { const b = btn().map(v => Math.round(v * dpr)), f = G.nexi.face(); c.fillStyle = '#0a0920'; c.fillRect(b[0] - 3 * dpr, b[1] - 3 * dpr, b[2] + 6 * dpr, b[3] + 6 * dpr); c.fillStyle = '#3be8ff'; c.fillRect(b[0] - dpr, b[1] - dpr, b[2] + 2 * dpr, b[3] + 2 * dpr); c.fillStyle = '#120f2c'; c.fillRect(b[0] + dpr, b[1] + dpr, b[2] - 2 * dpr, b[3] - 2 * dpr);
      if (f.width) c.drawImage(f, 6, 4, 36, 30, b[0] + 4 * dpr, b[1] + 6 * dpr, b[2] - 8 * dpr, (b[2] - 8 * dpr) * 30 / 36); }                  // кнопка «до Nexi»: його портрет
    requestAnimationFrame(() => Lp.frame());
  }
  // ---------- ОСТРІВ САКУРИ: ТОЙ САМИЙ ОСТРІВЕЦЬ-ЛІФТ, ЩО В КІМНАТІ (власник 28.12) ----------
  /* Диск і сакуру малює сам ліфт кімнати (garden/sakura_lift.js: view → drawBack / drawTree) — мох, ставок із коропами, ліхтар, бамбук,
   * пелюстки, метелик; тут — лише політ. ПРИЇЗД: острівець із Nexi спускається згори в рожевому промені, довкола вихор пелюсток, на воді
   * росте тінь і світиться місце посадки; сів — пружинить, по озеру йдуть кола, пелюстки врозліт. ВІД'ЇЗД (тап по сакурі): те саме вгору,
   * наприкінці екран гасне й ліфт піднімає Nexi в кімнату. */
  const ISLE = B.plazas.find(p => p.id === 'island'), IX = ISLE.cx * TP, IY = ISLE.cy * TP, RIDE = { H: 620, down: 3.6, up: 2.6 }, LF = () => NX.objects && NX.objects.sakura;
  /* tree — сакура в саду в півтора раза більша, ніж у кімнаті (власник 28.12: «сакуру більшу») */
  const isleV = () => ({ x: IX, y: IY, U: 1, B: B.ISLE.B, up: G.air, bob: G.bob, tree: B.ISLE.TREE });
  const PET = ['#ffaed8', '#ffd4ec', '#ff84c2'];
  function burst(n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 60 + Math.random() * 150; G.fx.push({ x: IX + Math.cos(a) * 40, y: IY - 70 - Math.random() * 50 - G.air, vx: Math.cos(a) * v, vy: -60 - Math.random() * 120, t: 0, c: i % 3 }); } }
  function rideStep(dt, t) {
    const n = G.nexi, r = G.ride;
    if (r) { r.q = Math.min(1, r.q + dt / (r.dir > 0 ? RIDE.down : RIDE.up)); const e = r.q < .5 ? 2 * r.q * r.q : 1 - 2 * (1 - r.q) * (1 - r.q); G.air = RIDE.H * (r.dir > 0 ? 1 - e : e); if (n) n.idle = 0;
      if (r.dir > 0 && r.q >= 1) { G.ride = null; G.air = 0; G.bobV = 70; G.rip = t; burst(26); const lf = LF(); if (lf) lf.shakeT = t; }      /* сів: пружина, кола на воді, пелюстки, крона здригається */
      else if (r.dir < 0 && r.q > .62 && !G.out) G.out = .001; }
    if (G.bob || G.bobV) { G.bobV += (-190 * G.bob - 11 * G.bobV) * dt; G.bob += G.bobV * dt; if (Math.abs(G.bob) < .05 && Math.abs(G.bobV) < 1) G.bob = G.bobV = 0; }
    if (n) n.hop = Math.abs(n.x * S - IX) < 176 && Math.abs(n.y * S - IY) < B.ISLE.B + 6 ? G.air - G.bob : 0;                                  /* хто стоїть на острівці — рухається разом із ним */
  }
  /** Під усіма: місце посадки на воді, промінь, сам диск, кола на воді після посадки. */
  function isleBack(c, t, dt, vy0) {
    const lf = LF(), RX = 172, RY = B.ISLE.B, u = Math.min(1, G.air / RIDE.H);
    if (G.air > 1) {
      c.globalAlpha = .34 * (1 - u * .7); c.fillStyle = '#04061a'; c.beginPath(); c.ellipse(IX, IY + 8, RX * (1 - u * .45), RY * (1 - u * .45), 0, 0, 7); c.fill();          // тінь острівця на воді росте, що нижче він
      c.globalAlpha = .5 + .3 * Math.sin(t * 6); c.strokeStyle = '#ff86c4'; c.lineWidth = 3; c.setLineDash([14, 10]); c.lineDashOffset = -t * 40; c.beginPath(); c.ellipse(IX, IY + 4, RX + 6, RY + 6, 0, 0, 7); c.stroke(); c.setLineDash([]);   // місце посадки
      c.globalAlpha = 1; c.save(); c.globalCompositeOperation = 'lighter'; const y0 = Math.min(vy0, IY - G.air - 400), g = c.createLinearGradient(0, y0, 0, IY); g.addColorStop(0, 'rgba(255,150,210,.42)'); g.addColorStop(1, 'rgba(255,150,210,.05)');
      c.fillStyle = g; c.beginPath(); c.moveTo(IX - RX * .45, y0); c.lineTo(IX + RX * .45, y0); c.lineTo(IX + RX, IY); c.lineTo(IX - RX, IY); c.closePath(); c.fill(); c.restore();   // промінь ліфта
    }
    c.globalAlpha = 1;
    const q = (t - G.rip) / 1.8; if (q >= 0 && q < 1) for (let i = 0; i < 3; i++) { const w = q - i * .16; if (w <= 0) continue; c.globalAlpha = (1 - q) * .8; c.strokeStyle = '#bfeaff'; c.lineWidth = 3; c.beginPath(); c.ellipse(IX, IY + 6, RX + 10 + w * 190, RY + 8 + w * 90, 0, 0, 7); c.stroke(); }   // кола по озеру
    c.globalAlpha = 1;
    if (lf && lf.view) { lf.koiPh += dt; lf.view(isleV(), L => L.drawBack(c, t)); }
  }
  /** Сакура острівця (стоїть серед предметів за глибиною) і вихор пелюсток, поки він летить. */
  function isleTree(c, t) {
    const lf = LF(); if (lf && lf.view) lf.view(isleV(), L => L.drawTree(c, t));
    if (G.air > 1) { const v = Math.min(1, G.air / 60) * Math.min(1, (RIDE.H - G.air) / 60 + .4); c.globalAlpha = v;
      for (let i = 0; i < 34; i++) { const a = t * (3.2 + (i % 3)) + i * 1.7, rr = .5 + .55 * ((i * .381) % 1), hh2 = ((i * .137 + t * .4) % 1) * 150, px = IX + Math.cos(a) * 172 * rr, py = IY - G.air + Math.sin(a) * B.ISLE.B * rr - hh2 + 20;
        c.fillStyle = PET[i % 3]; c.fillRect(Math.round(px), Math.round(py), 4, 2); c.fillStyle = '#dc56a4'; c.fillRect(Math.round(px) + (Math.sin(a * 3) > 0 ? 2 : 0), Math.round(py) + 2, 2, 2); }
      c.globalAlpha = 1; }
  }
  /** Поверх усіх: пелюстки, що розлетілись при посадці чи зльоті. */
  function isleFx(c, t, dt) {
    for (let i = G.fx.length - 1; i >= 0; i--) { const p = G.fx[i]; p.t += dt; if (p.t > 1.6) { G.fx.splice(i, 1); continue; } p.vy += 260 * dt; p.vx *= 1 - dt * 1.4; p.x += p.vx * dt; p.y += p.vy * dt;
      c.globalAlpha = Math.min(1, (1.6 - p.t) * 2); c.fillStyle = PET[p.c]; c.fillRect(Math.round(p.x + Math.sin(p.t * 9 + i) * 4), Math.round(p.y), 4, 2); }
    c.globalAlpha = 1;
  }
  /** Тіні на землі під усім, що стоїть: світло падає згори ліворуч, тож тінь лягає трохи праворуч — це дає світу об'єм. */
  const SHW = { mast: .9,   sprinkler: .9, palm: .45,  flora: .62, tree: .5, utree: .5, pine: .5, bush: .75, 'sakura-s': .5, sakura: .5, bamboo: .5, lantern: 1.3, growlamp: .6, hive: .9, dronebase: .9, sign: .8, console: .9, filters: .9, geo: .9, tank: .8, gate: .7 };
  let shCv = null;
  function shadows(c, vx0, vy0, vx1, vy1) {
    if (!shCv) { shCv = document.createElement('canvas'); shCv.width = 64; shCv.height = 24; const q = shCv.getContext('2d'); q.fillStyle = '#04061a'; for (let j = 0; j < 24; j++) { const hw = Math.round(32 * Math.sqrt(Math.max(0, 1 - Math.pow((j - 11.5) / 12, 2)))); q.fillRect(32 - hw, j, hw * 2, 1); } }
    c.globalAlpha = .3;
    for (const sp of sprites) { const k = SHW[sp.th.type]; if (!k || sp.x < vx0 - 120 || sp.x > vx1 + 120 || sp.y < vy0 - 30 || sp.y > vy1 + 30) continue; const im = AR.sprite(sp.th); if (!im) continue;
      const w = Math.min(im.cv.width, 150) * k, h = Math.max(6, w * .28); c.drawImage(shCv, Math.round(sp.x - w * .38), Math.round(sp.y - h * .45), Math.round(w), Math.round(h)); }
    c.globalAlpha = 1;
  }
  /** Вода й водоспади: відблиски течії, струмені, піна. */
  function live(c, t, vx0, vy0, vx1, vy1, s) {
    const far = s < .5;
    // ГОЛОГРАФІЧНІ ЛІФТИ (власник 29.12): шахтою біжать кільця світла кольору зони, диск-платформа везе того, хто їде (нерухоме — bio_art.js: stairsAll);
    // без пасажира диск чекає там, де його лишили (спершу — внизу), і ледь погойдується
    for (const st of B.stairs) { const g = AR.stairBox(st); if (g.x > vx1 || g.y0 > vy1 || g.x + g.w < vx0 || g.y1 < vy0) continue; const H = g.y1 - g.y0, col = st.col || '#3be8ff', cx = g.x + g.w / 2, dtt = Math.min(.1, t - (st.pt === undefined ? t : st.pt)); st.pt = t;
      const rider = AC.list.find(a => a.riding && Math.abs(a.x * S - cx) < g.w && a.y * S > g.y0 - 24 && a.y * S < g.y1 + 24); st.ph = ((st.ph || 0) + (rider ? (rider.down ? 1 : -1) * AC.ESC * S : -9) * dtt) % H;
      if (rider) st.park = Math.max(g.y0 - 2, Math.min(g.y1 + 2, rider.y * S)); const py = Math.round(st.park === undefined ? g.y1 + 2 : st.park) + (rider ? 0 : Math.round(Math.sin(t * 2 + st.n) * 1.5));
      for (let k = 0; k * 26 < H; k++) { const y = g.y0 + Math.floor(((k * 26 + st.ph) % H + H) % H); if (y > g.y1 - 6) continue; const a = Math.min(1, (y - g.y0 + 2) / 20, (g.y1 - 4 - y) / 20) * (rider ? 1 : .6);
        c.fillStyle = col; c.globalAlpha = .5 * a; c.fillRect(g.x + 12, y, g.w - 24, 1); c.fillRect(g.x + 12, y + 5, g.w - 24, 1); c.globalAlpha = .75 * a; c.fillRect(g.x + 2, y + 1, 10, 1); c.fillRect(g.x + g.w - 12, y + 1, 10, 1); c.fillRect(g.x + 2, y + 4, 10, 1); c.fillRect(g.x + g.w - 12, y + 4, 10, 1); c.fillRect(g.x, y + 2, 3, 2); c.fillRect(g.x + g.w - 3, y + 2, 3, 2);
        c.globalAlpha = .1 * a; c.fillRect(g.x + 2, y + 1, g.w - 4, 4); }
      if (!far) for (let k = 0; k < 6; k++) { const v = (t * .35 + k * .37 + st.n * .21) % 1, x = g.x + 6 + AR.hh(k, st.n) * (g.w - 12), y = g.y1 - v * H; c.globalAlpha = .8 * Math.sin(v * Math.PI); c.fillStyle = k % 2 ? '#ffffff' : col; c.fillRect(Math.round(x), Math.round(y), 2, 2); }
      /* диск-платформа */
      if (rider) { c.globalAlpha = .13; c.fillStyle = col; c.fillRect(g.x + 6, py - 84, g.w - 12, 84); c.globalAlpha = .1; c.fillRect(g.x + 16, py - 84, g.w - 32, 84); }
      c.globalAlpha = .25; c.fillStyle = col; c.beginPath(); c.ellipse(cx, py + 5, g.w / 2 + 4, 9, 0, 0, 7); c.fill();
      c.globalAlpha = .7; c.beginPath(); c.ellipse(cx, py, g.w / 2 - 2, 7, 0, 0, 7); c.fill();
      c.globalAlpha = .9; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.ellipse(cx, py, g.w / 2 - 2, 7, 0, 0, 7); c.stroke(); c.globalAlpha = .55; c.lineWidth = 1; c.beginPath(); c.ellipse(cx, py, g.w / 2 - 14, 4, 0, 0, 7); c.stroke();
      c.globalAlpha = 1; }
    /* Місячний міст-голограма: хвиля світла біжить настилом, доріжкою пливуть вогники (нерухоме — bio_art.js: moonDeck) */
    { const m = AR.moonBox(); if (!(m.x0 > vx1 || m.x0 + m.w < vx0 || m.y0 - 60 > vy1 || m.y0 + m.h < vy0)) { const q = (t * .28) % 1.5;
        if (q < 1) for (let k = 0; k < 9; k++) { const X = Math.round((m.x0 + q * m.w + k * 2) / 2) * 2; if (X >= m.x0 + m.w) break; const up = Math.round(AR.rise(X / S) * S); c.globalAlpha = .34 * (1 - k / 9); c.fillStyle = '#ffffff'; c.fillRect(X, m.y0 - up, 2, m.h); }
        c.fillStyle = '#ffffff'; for (let k = 0; k < 6; k++) { const u = (t * .12 + k / 6) % 1, X = Math.round(m.x0 + u * m.w), up = Math.round(AR.rise(X / S) * S); c.globalAlpha = .85 * Math.sin(u * Math.PI); c.fillRect(X, m.y0 - up + Math.round(m.h * .5) - 1, 4, 2); }
        c.globalAlpha = 1; } }
    if (!far) { c.fillStyle = '#e8fbff'; for (const [xa, xb, y, ph] of wetStones) { if (xb < vx0 - 20 || xa > vx1 + 20 || y < vy0 - 10 || y > vy1 + 20) continue;
        for (let k = 0; k < 2; k++) { const u = (t * .45 + k * .5 + ph) % 1, w = xb - xa + 4 + u * 12, x0 = xa - 2 - u * 6, yy = Math.round(y + 2 + u * 8); c.globalAlpha = .5 * (1 - u); c.fillRect(Math.round(x0), yy, Math.round(w * .38), 2); c.fillRect(Math.round(x0 + w * .62), yy, Math.round(w * .38), 2); } } c.globalAlpha = 1; }
    /* ВОДА — ОДИН ЕФЕКТ НА ВЕСЬ САД (власник 28.12: «всюди однаковий ефект води»): відблиски повільно пливуть за течією, дрібна брижа, рідкі іскри */
    for (const [col, r] of waterCells) { const x = col * TP, y = r * TP; if (x > vx1 || y > vy1 || x + TP < vx0 || y + TP < vy0) continue;
      const u = (hh(col, r) + t * 7 / TP) % 1, v = hh(col * 3, r * 7), w = .5 + .5 * Math.sin(t * 1.6 + col * 1.3 + r * .9);
      c.fillStyle = '#9adcff'; c.globalAlpha = .16 + .26 * w; c.fillRect(Math.round(x + v * 20), Math.round(y + u * TP), 10, 2); c.globalAlpha = (.16 + .26 * w) * .6; c.fillRect(Math.round(x + v * 20) + 3, Math.round(y + u * TP) + 2, 6, 1);
      if (!far) { c.globalAlpha = .18 + .14 * (1 - w); c.fillRect(Math.round(x + ((u * 1.7 + v) % 1) * 24), Math.round(y + ((v * 3 + u * .5) % 1) * 28), 5, 1);
        const sp = hh(col * 9, r * 3); if (sp > .72) { const k = Math.pow(Math.max(0, Math.sin(t * 1.3 + sp * 40)), 10); if (k > .05) { const sx = Math.round(x + hh(col, r * 5) * 26), sy = Math.round(y + hh(col * 5, r) * 26); c.fillStyle = '#ffffff'; c.globalAlpha = k * .9; c.fillRect(sx, sy - 2, 2, 6); c.fillRect(sx - 2, sy, 6, 2); } } } }
    /* ВОДОСПАДИ (власник 28.12: «ефектніше»): швидкі струмені різної довжини, блиск на гребені, піна, бризки дугами, туман і хвилі від підніжжя */
    for (const [x, y0, hgt, col] of falls) { const r0 = col + 3, r1 = col + 5, yb = y0 + hgt; if (x > vx1 || y0 - 20 > vy1 || x + TP < vx0 || yb + 60 < vy0) continue;
      const tall = hgt > 400, N = tall ? Math.round(hgt / 20) : 8, slow = tall ? 420 / hgt : 1, m = tall ? 2 : 1;   /* високий водоспад (з гори): струменів більше, летять довше й розганяються */
      if (tall) for (let n = 0; n < 5; n++) { const u = (hh(col * 5 + n, 71) + t * (.16 + hh(n, col + 70) * .1)) % 1, hv = 90 + hh(n, col + 72) * 150, yy = y0 + u * (hgt + hv) - hv, ya = Math.max(y0, yy), yz = Math.min(yb, yy + hv); if (yz - ya < 4 || ya > vy1 || yz < vy0) continue;
        c.globalAlpha = .1 * Math.sin(u * Math.PI); c.fillStyle = n % 2 ? '#ffffff' : '#bfeaff'; c.fillRect(x, Math.round(ya), TP, Math.round(yz - ya)); }   /* хвилі завіси: світліші пасма повільно сповзають донизу */
      for (let n = 0; n < N; n++) { const sp = (1.1 + hh(n, col) * .9) * slow, u = (hh(col * 7 + n, r0) + t * sp) % 1, L = (10 + hh(n * 3, col) * 22) * (tall ? 1 + u * 1.8 : 1), yy = Math.round(y0 + (tall ? Math.pow(u, 1.5) : u * u) * (hgt - L)); if (yy > vy1 || yy + L < vy0) continue;
        c.globalAlpha = (.5 + .4 * hh(n, r0)) * (1 - u * .35); c.fillStyle = n % 3 ? '#d8f4ff' : '#ffffff'; c.fillRect(x + Math.round(hh(col + n * 3, 9) * 15) * 2, yy, 2, L); }
      c.fillStyle = '#ffffff'; for (let n = 0; n < 3; n++) { c.globalAlpha = .35 + .5 * Math.max(0, Math.sin(t * 4 + n * 2.1 + col * 1.7)); c.fillRect(x + n * 11 + Math.round(Math.sin(t * 2 + n + col) * 3), y0 - 2, 7, 2); }
      /* ПРИЗЕМЛЕННЯ (власник 29.12: «внизу теж, коли приземляється»): хмара водяного пилу, кипляча піна, бризки дугами, пара, що здіймається, і хвилі від підніжжя */
      if (!far) { c.globalAlpha = (.16 + .05 * Math.sin(t * 1.4 + col)) * (tall ? 1.5 : 1); c.drawImage(AR.glowSprite('#dff4ff'), x - 34 * m, yb - 34 * m - (tall ? 8 : 0), 100 * m, 56 * m); }
      c.fillStyle = '#f2fcff'; for (let n = 0; n < 5 * m; n++) { const ph = t * 6 + n * 1.7 + col * 2.3; c.globalAlpha = .6 + .35 * Math.sin(ph); c.fillRect(x + (n % 5) * 7 + Math.round(Math.sin(ph) * 3), yb - 5 - (n > 4 ? 6 : 0) + Math.round(Math.cos(ph * 1.3) * 3), 8, 5); }
      if (!far) { for (let n = 0; n < 4 * m + 2; n++) { const u = (hh(col * 3 + n, r1) + t * (.8 + hh(n, col * 2) * .5)) % 1, dx = (hh(n, col * 5) - .5) * 44 * m; c.globalAlpha = .9 * (1 - u); c.fillRect(Math.round(x + 16 + dx * u), Math.round(yb - 4 - Math.sin(u * Math.PI) * (14 + hh(n, col) * 16) * m + u * 8), 2, 2); }
        for (let n = 0; n < 3 * m; n++) { const u = (hh(col * 9 + n, 77) + t * (.22 + hh(n, col + 78) * .12)) % 1, s2 = 6 + Math.round(u * 10 * m); c.globalAlpha = .2 * (1 - u) * Math.min(1, u * 6); c.fillRect(Math.round(x + hh(n, col + 79) * TP - s2 / 2 + Math.sin(t + n) * 4), Math.round(yb - 10 - u * 46 * m), s2, s2 >> 1); } }
      c.fillStyle = '#bfeaff'; for (let k = 0; k < 3; k++) { const u = (t * .45 + k / 3 + hh(col, 5) * .2) % 1; c.globalAlpha = .34 * (1 - u); c.fillRect(x - 2 + Math.round(hh(col, k) * 8), Math.round(yb + 6 + u * 44), TP - 6, 2); } }
    c.globalAlpha = 1;
  }
  /** Запилювачі біля квіток: джмелі (томат, перець, баклажан — запилення вібрацією) і бджоли — кружляють, сідають, летять далі. */
  function bees(c, t, vx0, vy0, vx1, vy1) {
    for (const sp of sprites) { if (sp.th.type !== 'flora' || SIM.state(sp.sec).day < .5 || sp.x < vx0 - 80 || sp.x > vx1 + 80 || sp.y < vy0 - 20 || sp.y > vy1 + 200) continue; const im = AR.sprite(sp.th); if (!im || !im.bees || !im.bees.length) continue;
      for (let n = 0; n < 2; n++) { const ph = t * .22 + sp.ph + n * .5, k = Math.floor(ph), u = ph - k, f0 = im.bees[(k + n * 2) % im.bees.length], f1 = im.bees[(k + 1 + n * 2) % im.bees.length], mv = Math.min(1, u * 2.2), e = mv * mv * (3 - 2 * mv);
        const sit = u > .55, x = sp.x - im.ox + f0[0] + (f1[0] - f0[0]) * e + (sit ? 0 : Math.sin(t * 9 + n) * 3), y = sp.y - im.oy + f0[1] + (f1[1] - f0[1]) * e - 5 + (sit ? 2 + (im.bee === 'bumble' ? Math.sin(t * 60) * .6 : 0) : Math.cos(t * 7 + n * 2) * 3), big = im.bee === 'bumble';
        c.fillStyle = '#1a1420'; c.fillRect(Math.round(x) - 2, Math.round(y) - 1, big ? 6 : 5, big ? 4 : 3); c.fillStyle = '#ffd23a'; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 1, big ? 4 : 3); c.fillRect(Math.round(x) + 1, Math.round(y) - 1, 1, big ? 4 : 3); if (big) { c.fillStyle = '#f4f4f4'; c.fillRect(Math.round(x) + 3, Math.round(y), 1, 2); }
        if (!sit || Math.sin(t * 40) > 0) { c.globalAlpha = .7; c.fillStyle = '#dff4ff'; c.fillRect(Math.round(x) - 1, Math.round(y) - 3, 3, 2); c.globalAlpha = 1; } } }
  }
  // ---------- життя саду: бджоли-збирачки, дрони догляду, полив, риба, світляки ----------
  const drones = [], fish = [], fora = [], hist = {}; let histT = -9;
  /** Бджоли з вулика: вилітають, поки в саду день, летять до квітки, сидять на ній, перелітають на іншу й несуть узяток додому; лампи саду згасли — усі повертаються. */
  function foragers(c, t, dt, vx0, vy0, vx1, vy1) {
    if (!B.hive) return; const hx = B.hive[0] * TP, hy = B.hive[1] * TP - 20, day = SIM.state('orchard').day > .5;
    if (!fora.length) { const fl = sprites.filter(sp => { const im = sp.th.type === 'flora' && AR.sprite(sp.th); return im && im.bee === 'honey' && im.bees && im.bees.length; }).sort((a, b) => Math.hypot(a.x - hx, a.y - hy) - Math.hypot(b.x - hx, b.y - hy)).slice(0, 9);
      if (!fl.length) return; for (let n = 0; n < 12; n++) fora.push({ x: hx, y: hy, st: 0, wait: 1 + n * 1.3, fl, n }); }
    const pick = f => { const sp = f.fl[Math.floor(Math.random() * Math.min(f.fl.length, 3 + f.n % 7))], im = AR.sprite(sp.th), p = im.bees[Math.floor(Math.random() * im.bees.length)]; f.tx = sp.x - im.ox + p[0]; f.ty = sp.y - im.oy + p[1] - 5; };
    for (const f of fora) {
      if (f.st === 0) { f.wait -= dt; if (f.wait <= 0 && day) { pick(f); f.st = 1; f.hops = 1 + (Math.random() < .5 ? 1 : 0); } continue; }
      if (!day && f.st !== 3) { f.st = 3; f.tx = hx; f.ty = hy; }
      if (f.st === 2) { f.wait -= dt; if (f.wait <= 0) { if (f.hops-- > 0) { pick(f); f.st = 1; } else { f.st = 3; f.tx = hx; f.ty = hy; } } }
      else { const dx = f.tx - f.x, dy = f.ty - f.y, D = Math.hypot(dx, dy), sp = 105 * dt; if (D <= sp) { f.x = f.tx; f.y = f.ty; if (f.st === 3) { f.st = 0; f.wait = 2 + Math.random() * 6; continue; } f.st = 2; f.wait = 2.5 + Math.random() * 2.5; } else { f.x += dx / D * sp; f.y += dy / D * sp; } }
      const sit = f.st === 2, x = Math.round(f.x + (sit ? 0 : Math.sin(t * 9 + f.n) * 3)), y = Math.round(f.y + (sit ? 2 : Math.cos(t * 7 + f.n * 2) * 3 - 6)); if (x < vx0 - 10 || x > vx1 + 10 || y < vy0 - 10 || y > vy1 + 10) continue;
      c.fillStyle = '#1a1420'; c.fillRect(x - 2, y - 1, 5, 3); c.fillStyle = f.st === 3 ? '#ffb020' : '#ffd23a'; c.fillRect(x - 1, y - 1, 1, 3); c.fillRect(x + 1, y - 1, 1, 3);
      if (!sit || Math.sin(t * 40) > 0) { c.globalAlpha = .7; c.fillStyle = '#dff4ff'; c.fillRect(x - 1, y - 3, 3, 2); c.globalAlpha = 1; } }
  }
  function lifeInit() {
    if (drones.length || !B.droneBase) return; const hb = [B.droneBase[0] * TP, B.droneBase[1] * TP - 30];
    for (let n = 0; n < 4; n++) drones.push({ x: hb[0] + (n - 1.5) * 18, y: hb[1], tx: hb[0], ty: hb[1], bed: null, wait: 2 + n * 3, scan: 0, n });
    for (const w of B.waters) if (w.type === 'pond' && w.id !== 'pool' && !(w.id === 'pond' && B.REEF)) for (let n = 0; n < 4; n++) fish.push({ w, ph: n * 1.7 + w.cx, r: .35 + n * .13, sp: (n % 2 ? 1 : -1) * (.16 + n * .03), col: n % 3 });
    /* морська лагуна оазису (власник 29.12): зграйка рифових рибок кружляє довкола коралового рифу — п'ять кольорів, різні кола й швидкості */
    if (B.REEF) { const Q = B.REEF, w = { cx: Q.x, cy: Q.y, rx: Q.rx * 1.2, ry: Q.ry * 1.25 }; for (let n = 0; n < 14; n++) fish.push({ w, ph: n * 2.4 + 1, r: .28 + (n * .37 % 1) * .72, sp: (n % 3 ? 1 : -1) * (.2 + (n % 5) * .045), col: n % 5 }); }
  }
  /** Дрони літають від ложа до ложа й сканують рослину; раз на кілька хвилин сектор поливає туманом; у плесах плаває риба; у гаях — світляки. */
  /* Цифри 3×5 для екранчиків техніки (пульт грибної зони, охолоджувач): число малюється праворуч до xr. */
  const DG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
  function digits(c, xr, y, n, col) { const str = String(Math.max(0, Math.round(n))); c.fillStyle = col; let x = xr - str.length * 4 + 1; for (const ch of str) { const g = DG[+ch]; for (let i = 0; i < 15; i++) if (g[i] === '1') c.fillRect(x + i % 3, y + (i / 3 | 0), 1, 1); x += 4; } }
  /** ЖИВІ КОМУНІКАЦІЇ ГРИБНОГО КУПОЛА (02.01, крок 2) — усе з моделі NX.bioSim.mush, нічого випадкового:
   *  туман висить низько й густішає з вологістю; коли форсунки ввімкнені — з кожної б'є факел туману; вентилятор витяжки крутиться тихо, а
   *  коли CO₂ забагато — швидко, з дашка йде повітря, вогник фільтра жовтий; з повітровода охолоджувача на пляшки енокі стікає холод (густіше,
   *  коли працює компресор); у купіль тече цівка води; на пульті — справжні числа вологості, температури й CO₂. */
  function mushGear(c, t, dt, vx0, vy0, vx1, vy1) {
    const M = SIM.mush, fogS = AR.glowSprite('#dff4ff');
    for (const d of B.domes) { if (!d.open || d.sec !== 'mush') continue; const cx = d.cx * TP, cy = d.cy * TP, rx = d.rx * TP, ry = d.ry * TP; if (cx + rx < vx0 || cx - rx > vx1 || cy + ry < vy0 - 40 || cy - (d.h || 4.3) * TP - 70 > vy1) continue;
      const gr = AR.domeGear(d), lm = Math.max(0, Math.min(1, (SIM.state('mush').H - 85) / 9));
      for (let n = 0; n < 6; n++) { const mx = cx + (hh(n, 91) - .5) * rx * 1.5 + Math.sin(t * .3 + n * 2) * 24, my = cy + (hh(n, 92) - .45) * ry * 1.2; c.globalAlpha = .07 + .11 * lm; c.drawImage(fogS, mx - 80, my - 22, 160, 44); }   // низький туман: що вологіше, то густіший
      if (M.fogK > .03) gr.noz.forEach(([x, y], n) => { for (let k = 0; k < 4; k++) { const q = (t * .7 + hh(n, 5) + k / 4) % 1; c.globalAlpha = .55 * M.fogK * (1 - q); c.drawImage(fogS, x - 10 - q * 20 + Math.sin(t + n + k) * 3, y + 6 + q * 58, 20 + q * 40, 14 + q * 22); }
        c.fillStyle = '#e8fcff'; for (let k = 0; k < 6; k++) { const q = (t * 1.5 + hh(n, 6) + k / 6) % 1; c.globalAlpha = .85 * M.fogK * (1 - q); c.fillRect(Math.round(x + (hh(n * 7 + k, 2) - .5) * (2 + q * 16)), Math.round(y + 8 + q * 24), 1, 2); } });   // факели туману з форсунок
      c.globalAlpha = 1; const [fx, fy] = gr.fan; G.fanA = (G.fanA || 0) + dt * (2 + M.fan * 22);
      c.fillStyle = '#c8c4f0'; for (const b of [0, 1.571]) { const a = G.fanA + b, dx = Math.cos(a) * 4, dy = Math.sin(a) * 3; for (const i of [-1, -.5, .5, 1]) c.fillRect(Math.round(fx + dx * i - .5), Math.round(fy - 1 + dy * i), 1, 1); } c.fillStyle = '#8aeaff'; c.fillRect(fx - 1, fy - 2, 2, 2);   // лопаті вентилятора
      c.fillStyle = M.vent ? '#ffd23a' : '#7aff9a'; c.fillRect(gr.led[0], gr.led[1], 2, 2); c.globalAlpha = .35; c.fillRect(gr.led[0] - 1, gr.led[1] - 1, 4, 4);
      if (M.fan > .3) { const gs = AR.glowSprite('#e8e0f0'); for (let k = 0; k < 4; k++) { const u = (t * .5 + k / 4) % 1; c.globalAlpha = .26 * (M.fan - .3) / .7 * (1 - u); c.drawImage(gs, fx - 10 + Math.sin(t + k) * 5 - u * 6, fy - 36 - u * 40, 20 + u * 20, 14 + u * 10); } }   // з дашка виходить застояне повітря
      c.globalAlpha = 1; }
    for (const sp of sprites) { const ty = sp.th.type; if ((ty !== 'mchill' && ty !== 'msoak' && ty !== 'mpanel') || sp.x < vx0 - 80 || sp.x > vx1 + 80 || sp.y < vy0 - 10 || sp.y > vy1 + 80) continue; const X = Math.round(sp.x), Y = Math.round(sp.y);
      if (ty === 'mchill') { const ox = X - 20, oy = Y - 61; digits(c, ox + 19, oy + 46, M.cold, '#8aeaff'); c.fillStyle = '#8aeaff'; c.fillRect(ox + 20, oy + 46, 2, 2);
        c.fillStyle = M.cool ? '#5ad8ff' : '#3a4478'; c.fillRect(ox + 28, oy + 46, 3, 3); if (M.cool) { c.globalAlpha = .35; c.fillRect(ox + 27, oy + 45, 5, 5); c.globalAlpha = 1; }
        { const a = t * (M.cool ? 10 : 2.5); c.fillStyle = '#9a96d0'; for (const b of [0, 2.094, 4.189]) c.fillRect(Math.round(ox + 19.5 + Math.cos(a + b) * 4.5), Math.round(oy + 31.5 + Math.sin(a + b) * 4.5), 2, 2); }
        const gs = AR.glowSprite('#bfeaff'); for (let k = 0; k < 7; k++) { const q = (t * .4 + k / 7) % 1; c.globalAlpha = (M.cool ? .5 : .24) * (1 - q); c.drawImage(gs, ox + 34 + q * q * 50 - q * 8, oy + 15 + q * 34, 16 + q * 20, 9 + q * 6); }
        c.fillStyle = '#e8fcff'; for (let k = 0; k < 5; k++) { const q = (t * .9 + k / 5) % 1; c.globalAlpha = (M.cool ? .9 : .4) * (1 - q); c.fillRect(Math.round(ox + 39 + hh(k, 8) * 6 + q * q * 30), Math.round(oy + 19 + q * 30), 1, 2); } c.globalAlpha = 1; }   // холодне повітря стікає на пляшки енокі
      else if (ty === 'msoak') { const ox = X - 32, oy = Y - 41; c.fillStyle = '#bfeaff'; for (let k = 0; k < 3; k++) { const q = (t * 2 + k / 3) % 1; c.globalAlpha = .85; c.fillRect(ox + 18, oy + 10 + Math.round(q * 7), 2, 3); }
        { const q = (t * 1.5) % 1, w = 2 + Math.round(q * 5); c.globalAlpha = .6 * (1 - q); c.fillRect(ox + 19 - w, oy + 20, w * 2, 1); }                                   // цівка з крана й кола від неї
        c.fillStyle = '#8fd6ff'; for (let n = 0; n < 4; n++) { if (Math.sin(t * 1.7 + n * 1.9) < .2) continue; c.globalAlpha = .7; c.fillRect(ox + 15 + n * 10 + Math.round(Math.sin(t * .6 + n) * 2), oy + 25 + (n % 2), 4, 1); }   // відблиски на воді
        c.fillStyle = '#e8fcff'; for (let n = 0; n < 3; n++) { const q = (t * .7 + n * .37) % 1; c.globalAlpha = 1 - q; c.fillRect(ox + 24 + n * 8, oy + 24 - Math.round(q * 3), 1, 1); } c.globalAlpha = 1; }   // бульбашки з кори: колода вбирає воду
      else { const ox = X - 18, oy = Y - 59; digits(c, ox + 31, oy + 7, SIM.state('mush').H, '#8aeaff'); digits(c, ox + 31, oy + 15, SIM.state('mush').T, '#ffb0e0'); digits(c, ox + 31, oy + 23, M.co2, M.co2 > 850 ? '#ffd23a' : '#7aff9a');
        c.globalAlpha = .1; c.fillStyle = '#ffffff'; c.fillRect(ox + 4, oy + 5 + Math.floor((t * 9) % 24), 28, 1); c.globalAlpha = 1; } }
  }
  function care(c, t, dt, vx0, vy0, vx1, vy1) {
    lifeInit();
    for (const f of fish) { const a = t * f.sp + f.ph, w = f.w, x = (w.cx + Math.cos(a) * w.rx * f.r) * TP, y = (w.cy + Math.sin(a) * w.ry * f.r + Math.sin(a * 3) * .2) * TP; if (x < vx0 - 20 || x > vx1 + 20 || y < vy0 - 20 || y > vy1 + 20) continue;   // риба ходить колами під водою
      if (B.at(Math.floor(x / TP), Math.floor(y / TP)) !== K.WATER) continue; const dx = -Math.sin(a) * Math.sign(f.sp), dy = Math.cos(a) * Math.sign(f.sp), wig = Math.sin(t * 7 + f.ph) * 2;
      c.globalAlpha = .85; c.fillStyle = ['#ff8a3a', '#f4f4f4', '#ffcf5a', '#3a7aff', '#ff5ad6'][f.col]; c.fillRect(Math.round(x - 5 * dx) - 2, Math.round(y - 5 * dy) - 2, 5, 4); c.fillRect(Math.round(x) - 3, Math.round(y) - 2, 6, 5); c.fillRect(Math.round(x + 5 * dx) - 2, Math.round(y + 5 * dy) - 2, 4, 4);
      c.fillStyle = f.col === 1 ? '#ff8a3a' : f.col === 3 ? '#ffe040' : '#f4f4f4'; c.fillRect(Math.round(x - 9 * dx + wig * dy) - 1, Math.round(y - 9 * dy - wig * dx) - 1, 3, 3); c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2); c.globalAlpha = 1; }
    const wet = B.secGeo[Math.floor(t / 26) % B.secGeo.length], wk = (t % 26) / 26;                                     // полив: сектори по черзі, 7 секунд із 26
    const irr = wk < .27 ? (AR.DRIP[wet.sec] ? 'drip' : wet.sec === 'grain' || wet.sec === 'orchard' ? 'spr' : wet.sec === 'dry' ? 'sub' : 'mist') : '';
    if (irr === 'drip') for (const b of B.beds) { if (b.sec !== wet.sec) continue; const rx = b.rx * TP + 2, ry = b.ry * TP + 2, cx = b.x * TP, cy = b.y * TP + 4; if (cx < vx0 - 80 || cx > vx1 + 80 || cy < vy0 - 60 || cy > vy1 + 60) continue;
      AR.EMIT.forEach((a, k) => { const x = cx + Math.cos(a * Math.PI) * rx, y = cy + Math.sin(a * Math.PI) * ry, u = (t * 1.8 + k * .37 + b.x) % 1; c.globalAlpha = 1 - u * .6; c.fillStyle = '#bfeaff'; c.fillRect(Math.round(x), Math.round(y + 3 + u * 9), 2, 3); if (u > .8) { c.globalAlpha = .6; c.fillRect(Math.round(x) - 3, Math.round(y + 13), 8, 1); } }); }   // крапельниці: крапля падає в ґрунт і розходиться
    if (irr === 'spr') for (const sp of sprites) { if (sp.th.type !== 'sprinkler' || sp.th.sec !== wet.sec || sp.x < vx0 - 120 || sp.x > vx1 + 120 || sp.y < vy0 - 80 || sp.y > vy1 + 120) continue; const ox = sp.x, oy = sp.y - 36, rot = t * 2.4 + sp.x;
      c.fillStyle = '#d8f4ff'; for (let arm = 0; arm < 4; arm++) { const an = rot + arm * 1.571; for (let i = 1; i <= 12; i++) { const d = i * 12, u = i / 12, px = Math.round(ox + Math.cos(an - u * .6) * d), py = Math.round(oy + Math.sin(an - u * .6) * d * .45 - Math.sin(u * Math.PI) * 18 + u * 34); c.globalAlpha = 1 - u * .5; c.fillRect(px, py, 3, 3); c.globalAlpha = .35; c.fillRect(px - 1, py + 3, 5, 2); } }
      c.globalAlpha = .1; c.drawImage(AR.glowSprite('#bfeaff'), ox - 90, oy - 20, 180, 80); }                                                                    // дощувалка крутиться й кидає три дуги води
    if (irr === 'sub') for (const b of B.beds) { if (b.sec !== 'dry') continue; const cx = b.x * TP, cy = b.y * TP; if (cx < vx0 - 80 || cx > vx1 + 80 || cy < vy0 - 60 || cy > vy1 + 60) continue; const a = Math.sin(wk / .27 * Math.PI);
      c.fillStyle = '#3a2c18'; for (let n = 0; n < 16; n++) { const an = n / 16 * 6.283; c.globalAlpha = .45 * a * (.5 + hh(n, b.x)); c.fillRect(Math.round(cx + Math.cos(an) * b.rx * TP * .7) - 3, Math.round(cy + Math.sin(an) * b.ry * TP * .6) - 1, 7, 3); }
      c.globalAlpha = a; c.fillStyle = '#8aeaff'; c.fillRect(Math.round((b.x - b.rx * .95) * TP) - 2, Math.round((b.y + b.ry * .2) * TP) - 13 + Math.round((t * 6) % 3), 4, 2); }   // сухий клімат: вода йде під землею — пісок біля коренів темніє, у лійці булькає
    c.globalAlpha = 1;
    { const dm = B.domes.find(d => d.sec === wet.sec); if (irr === 'mist' && dm && !dm.open) { const a = Math.sin(wk / .27 * Math.PI); for (let n = 0; n < 8; n++) { const mx = (dm.cx + (hh(n, 91) - .5) * dm.rx * 1.5) * TP + Math.sin(t * .5 + n) * 20, my = (dm.cy + (hh(n, 92) - .6) * dm.ry * 1.3) * TP - t * 6 % 20; c.globalAlpha = .2 * a; c.drawImage(AR.glowSprite('#dff4ff'), mx - 70, my - 26, 140, 52); } c.globalAlpha = 1; } }   // під куполами замість крапель — туман
    for (const d of B.domes) { if (!d.open) continue; const cx = d.cx * TP, cy = d.cy * TP, rx = d.rx * TP + 5, ry = d.ry * TP + 4; if (cx + rx < vx0 || cx - rx > vx1 || cy + ry < vy0 - 40 || cy - 40 > vy1) continue;   /* ПОВІТРЯНА ЗАВІСА відкритого купола (02.01): із сопел переднього цоколя вгору йдуть тонкі струмені — тримають вологу й холод усередині */
      c.fillStyle = '#c8f0ff'; AR.domeJets(d).forEach((a, n) => { const x = Math.round(cx + Math.cos(a) * rx), y0 = cy + Math.sin(a) * ry - 3; for (let k = 0; k < 3; k++) { const p = (t * .55 + hh(n, 7) + k / 3) % 1; c.globalAlpha = .3 * (1 - p) * (1 - p); c.fillRect(x - 1 + Math.round(Math.sin(t * 2 + n + k) * 1.2), Math.round(y0 - p * 34), 2, 5); } }); c.globalAlpha = 1; }
    mushGear(c, t, dt, vx0, vy0, vx1, vy1);
    if (B.PIPES !== false) for (const p of B.pipes) { if (!p.len) { p.len = 0; p.cum = [0]; for (let n = 1; n < p.poly.length; n++) { p.len += Math.hypot(p.poly[n][0] - p.poly[n - 1][0], p.poly[n][1] - p.poly[n - 1][1]); p.cum.push(p.len); } }
      const water = p.sys === 'water', on = p.sec ? (water ? SIM.watering(p.sec, t) : SIM.state(p.sec).day > .5) : true; if (!on) continue; const gap = water ? 2.2 : 3.4, sp = water ? (p.sec ? 3 : 1.6) : 4.5, dirUp = !p.sec && water;
      for (let k = 0; k * gap < p.len; k++) { let u = (k * gap + t * sp) % p.len; if (dirUp) u = p.len - u; let n = 1; while (n < p.cum.length - 1 && p.cum[n] < u) n++; const f = (u - p.cum[n - 1]) / Math.max(.001, p.cum[n] - p.cum[n - 1]), x = (p.poly[n - 1][0] + (p.poly[n][0] - p.poly[n - 1][0]) * f) * TP, y = (p.poly[n - 1][1] + (p.poly[n][1] - p.poly[n - 1][1]) * f) * TP; if (x < vx0 - 8 || x > vx1 + 8 || y < vy0 - 8 || y > vy1 + 8) continue;
        const kd = B.at(Math.floor(x / TP), Math.floor(y / TP)); if (kd === K.PATH || kd === K.PLAZA || B.pipeHidden(x / TP, y / TP, !p.sec)) continue; c.globalAlpha = .9; c.fillStyle = water ? '#e8fcff' : '#ffe0fa'; c.fillRect(Math.round(x) - 2, Math.round(y) - 1, 4, 2); c.globalAlpha = .35; c.fillRect(Math.round(x) - 4, Math.round(y) - 2, 8, 4); } }   // вода й струм біжать трубами: до сектора — лише коли він поливається чи в ньому день
    c.globalAlpha = 1;
    for (const sp of sprites) { const ty = sp.th.type; if ((ty !== 'tank' && ty !== 'geo' && ty !== 'filters') || sp.x < vx0 - 80 || sp.x > vx1 + 80 || sp.y < vy0 - 20 || sp.y > vy1 + 120) continue; const X = Math.round(sp.x), Y = Math.round(sp.y);
      if (ty === 'tank') { const lv = Math.round(36 * SIM.sys.level / 100); c.globalAlpha = .75; c.fillStyle = '#2470b4'; c.fillRect(X - 49, Y - 17 - lv, 98, lv); c.globalAlpha = .9; c.fillStyle = '#bfeaff'; for (let i = 0; i < 98; i += 4) c.fillRect(X - 49 + i, Y - 18 - lv + Math.round(Math.sin(t * 2 + i * .3)), 4, 1); c.globalAlpha = 1; }   // рівень води в резервуарі — з моделі: під час поливу падає
      else if (ty === 'geo') { const n = B.SECTORS.filter(q => SIM.state(q.id).day > .5).length, bars = Math.max(1, Math.round(n / 8 * 5)); for (let i = 0; i < 5; i++) { if (i >= bars) continue; c.fillStyle = i < 3 ? '#ffd27a' : '#ff9a4a'; c.fillRect(X - 38 + i * 10, Y - 37, 5, 18); } for (let k = 0; k < 5; k++) { const u = (t * .25 + k * .2) % 1; c.globalAlpha = .28 * (1 - u); c.drawImage(AR.glowSprite('#e8e0f0'), X + 14 + Math.sin(t + k) * 6 - 14 - u * 10, Y - 66 - u * 70, 30 + u * 30, 20 + u * 16); } c.globalAlpha = 1; }   // потужність — скільки секторів освітлено; з градирні йде пара
      else { c.fillStyle = '#dff8ff'; for (let n = 0; n < 3; n++) for (let k = 0; k < 4; k++) { const u = (t * (.5 + SIM.sys.flow / 40) + k * .25 + n * .13) % 1; c.globalAlpha = .8 * (1 - u); c.fillRect(X - 6 + n * 19 + Math.round(Math.sin(t * 3 + k * 2 + n) * 3), Y - 18 - Math.round(u * 46), 2, 2); } c.globalAlpha = 1; } }   // бульбашки у фільтрах: що більший потік, то швидше
    for (const sp of sprites) { const ty = sp.th.type; if ((ty !== 'tfall' && ty !== 'windmill') || sp.x < vx0 - 60 || sp.x > vx1 + 60 || sp.y < vy0 - 20 || sp.y > vy1 + 100) continue; const X = Math.round(sp.x), Y = Math.round(sp.y);
      if (ty === 'tfall') { for (let n = 0; n < 5; n++) { const u = (hh(n, 9) + t * (.8 + n * .13)) % 1; c.globalAlpha = .8 * (1 - u * .4); c.fillStyle = n % 2 ? '#d8f4ff' : '#8fd6ff'; c.fillRect(X - 5 + n * 2 + (n % 2), Y - 70 + Math.round(u * 52), 2, 9); } c.fillStyle = '#eafaff'; for (let n = 0; n < 4; n++) { const ph = t * 5 + n * 1.7; c.globalAlpha = .6 + .3 * Math.sin(ph); c.fillRect(X - 8 + n * 5 + Math.round(Math.sin(ph) * 2), Y - 13 + Math.round(Math.cos(ph * 1.3)), 4, 3); } c.globalAlpha = .12; c.drawImage(AR.glowSprite('#dff4ff'), X - 40, Y - 34, 80, 36); c.globalAlpha = 1; }   // струмені, піна й водяний пил
      else { const a0 = t * 1.6 + sp.x; c.fillStyle = '#e8dcc0'; for (let k = 0; k < 4; k++) { const an = a0 + k * 1.5708, dx = Math.cos(an), dy = Math.sin(an); for (let i = 3; i < 20; i++) { c.fillRect(Math.round(X + dx * i), Math.round(Y - 54 + dy * i), 2, 2); if (i > 7) c.fillRect(Math.round(X + dx * i - dy * 3), Math.round(Y - 54 + dy * i + dx * 3), 2, 2); } } c.fillStyle = '#5a4228'; c.fillRect(X - 2, Y - 56, 4, 4); } }   // крила млинка
    // живі дрібниці техніки: лампочки щупів, анемометри, камери, що стежать за Nexi, голографічні графіки над вузлами клімату
    if (t - histT > 1.5) { histT = t; for (const q of B.SECTORS) { const hq = hist[q.id] || (hist[q.id] = []); hq.push(SIM.state(q.id).T); if (hq.length > 16) hq.shift(); } }
    for (const sp of sprites) { const ty = sp.th.type; if ((ty !== 'probe' && ty !== 'mast' && ty !== 'cam' && ty !== 'console') || sp.x < vx0 - 30 || sp.x > vx1 + 30 || sp.y < vy0 - 10 || sp.y > vy1 + 80) continue; const X = Math.round(sp.x), Y = Math.round(sp.y);
      if (ty === 'probe') { const so = SIM.state(sp.th.sec).soil; c.fillStyle = so > 55 ? '#7aff9a' : so > 45 ? '#ffd23a' : '#ff5a5a'; c.fillRect(X + 2, Y - 14, 2, 2); c.globalAlpha = .35; c.fillRect(X + 1, Y - 15, 4, 4); c.globalAlpha = 1; }
      else if (ty === 'mast') { const a = t * 5 + sp.x, w = Math.round(Math.cos(a) * 7); c.fillStyle = '#b0b0c4'; c.fillRect(X - Math.abs(w), Y - 52, Math.abs(w) * 2 + 1, 1); c.fillStyle = '#ff7ae0'; c.fillRect(X + w - 1, Y - 54, 3, 3); c.fillRect(X - w - 1, Y - 54, 3, 3); c.fillStyle = '#b0b0c4'; c.fillRect(X, Y - 54, 1, 5); }
      else if (ty === 'cam') { const n = G.nexi, d = n && n.x * S < sp.x ? -1 : 1; c.fillStyle = '#1a1838'; c.fillRect(X - 5, Y - 37, 10, 6); c.fillStyle = '#c8d0f0'; c.fillRect(X - 4, Y - 36, 8, 4); c.fillStyle = '#3be8ff'; c.fillRect(X + (d > 0 ? 2 : -4), Y - 35, 2, 2); if (Math.sin(t * 4 + sp.x) > 0) { c.fillStyle = '#ff5a5a'; c.fillRect(X + (d > 0 ? -3 : 2), Y - 36, 1, 1); } }
      else { const hq = hist[sp.th.sec], q = B.sector(sp.th.sec); if (!hq || hq.length < 2) continue; const gx = X - 14, gy = Y - 52, lo = q.t - 10, hi = q.t + 2; c.globalAlpha = .6; c.fillStyle = '#0a0920'; c.fillRect(gx - 2, gy - 2, 32, 18); c.globalAlpha = .9; c.fillStyle = q.col; c.fillRect(gx - 2, gy - 2, 32, 1); c.fillRect(gx - 2, gy + 15, 32, 1);
        hq.forEach((v, n) => { const yy = gy + 12 - Math.round(Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * 11); c.fillRect(gx + n * 2 - (16 - hq.length) * 0 , yy, 2, 2); }); c.globalAlpha = .5; c.fillRect(X - 1, gy + 16, 2, 6); c.globalAlpha = 1; } }
    for (const d of drones) {                                                                                           // дрон: летить до ложа, зависає й сканує променем, летить далі; інколи повертається на базу
      if (d.wait > 0) { d.wait -= dt; if (d.wait <= 0) { if (Math.random() < .18) { d.bed = null; d.tx = B.droneBase[0] * TP + (d.n - 1.5) * 18; d.ty = B.droneBase[1] * TP - 30; } else { const b = B.beds[Math.floor(Math.random() * B.beds.length)]; d.bed = b; d.tx = b.x * TP; d.ty = b.y * TP - (NX.bioFlora.sprite(b.id) ? NX.bioFlora.sprite(b.id).oy * .75 + 26 : 70); } } }
      else { const dx = d.tx - d.x, dy = d.ty - d.y, L = Math.hypot(dx, dy), sp = 150 * dt; if (L <= sp) { d.x = d.tx; d.y = d.ty; d.wait = d.bed ? 3.2 : 5 + Math.random() * 4; d.scan = d.bed ? 3.2 : 0; } else { d.x += dx / L * sp; d.y += dy / L * sp; } }
      if (d.scan > 0) d.scan -= dt; const X = Math.round(d.x), Y = Math.round(d.y + Math.sin(t * 3 + d.n) * 3); if (X < vx0 - 40 || X > vx1 + 40 || Y < vy0 - 40 || Y > vy1 + 120) continue;
      if (d.scan > 0 && d.bed) { const sw = Math.sin(t * 5) * 14; c.globalAlpha = .28; c.fillStyle = '#3be8ff'; c.beginPath(); c.moveTo(X, Y + 5); c.lineTo(X + sw - 12, Y + 60); c.lineTo(X + sw + 12, Y + 60); c.fill(); c.globalAlpha = .9; c.fillRect(X + sw - 12, Y + 60, 24, 1); c.globalAlpha = 1; }
      c.globalAlpha = .3; c.fillStyle = '#000'; c.fillRect(X - 8, Y + 70, 16, 3); c.globalAlpha = 1;
      c.fillStyle = '#0a0f2e'; c.fillRect(X - 9, Y - 4, 18, 10); c.fillStyle = '#c8d0f0'; c.fillRect(X - 7, Y - 2, 14, 6); c.fillStyle = '#6a74a8'; c.fillRect(X - 7, Y + 2, 14, 2); c.fillStyle = d.scan > 0 ? '#3be8ff' : '#ff5ad6'; c.fillRect(X - 2, Y, 4, 3);
      c.fillStyle = '#0a0f2e'; c.fillRect(X - 15, Y - 7, 9, 3); c.fillRect(X + 6, Y - 7, 9, 3); c.globalAlpha = .55; c.fillStyle = '#dff4ff'; const rw = 6 + Math.abs(Math.sin(t * 40 + d.n)) * 7; c.fillRect(X - 10 - rw / 2, Y - 8, rw, 1); c.fillRect(X + 10 - rw / 2, Y - 8, rw, 1); c.globalAlpha = 1; }
    for (const w of B.waters) { if (w.type !== 'pond') continue; for (let n = 0; n < 3; n++) { const ph = t * .22 + hh(n, w.cx) * 9, u = ph % 1, kk = Math.floor(ph), a0 = hh(kk, n + w.cx) * 6.283, d0 = hh(kk + 7, n) * .7, px = (w.cx + Math.cos(a0) * w.rx * d0) * TP, py = (w.cy + Math.sin(a0) * w.ry * d0) * TP; if (px < vx0 - 40 || px > vx1 + 40 || py < vy0 - 30 || py > vy1 + 30 || B.at(Math.floor(px / TP), Math.floor(py / TP)) !== K.WATER) continue;
        const r = 3 + u * 20; c.globalAlpha = (1 - u) * .5; c.fillStyle = '#c8f0ff'; for (let q = 0; q < 14; q++) { const an = q / 14 * 6.283; c.fillRect(Math.round(px + Math.cos(an) * r), Math.round(py + Math.sin(an) * r * .45), 2, 1); } } }   // кола на воді: риба торкнулася поверхні
    for (let n = 0; n < 30; n++) { const sp = .6 + hh(n, 401) * .8, u = (hh(n, 402) + t * .035 * sp) % 1, x = (hh(n, 403) * 1.2 - .1) * B.W * S + u * 260 + Math.sin(t * 1.1 * sp + n) * 22, y = (B.ROCK_Y + 1) * TP + u * (B.RIM_Y - B.ROCK_Y - 2) * TP; if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue;
      const fl = Math.sin(t * 4 * sp + n * 2) > 0; c.globalAlpha = Math.min(1, Math.sin(u * Math.PI) * 4) * .85; c.fillStyle = n % 4 === 0 ? '#e0c050' : n % 4 === 1 ? '#8ad880' : '#3fa052'; c.fillRect(Math.round(x), Math.round(y), fl ? 4 : 2, fl ? 2 : 4); c.fillStyle = '#14502a'; c.fillRect(Math.round(x) + (fl ? 3 : 0), Math.round(y) + (fl ? 0 : 3), 1, 1); }   // листя, що його несе повітря від вентиляторів
    c.globalAlpha = 1;
    c.fillStyle = '#d8ff8a'; for (let n = 0; n < 46; n++) { const x = hh(n, 301) * B.W * S + Math.sin(t * .4 + n) * 26, y = (B.ROCK_Y + 2 + hh(n, 302) * (B.RIM_Y - B.ROCK_Y - 4)) * TP + Math.cos(t * .3 + n * 2) * 18; if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue; const a = Math.max(0, Math.sin(t * 1.7 + n * 2.3)); if (a < .1) continue; c.globalAlpha = a * .9; c.fillRect(Math.round(x), Math.round(y), 2, 2); c.globalAlpha = a * .25; c.fillRect(Math.round(x) - 2, Math.round(y) - 2, 6, 6); }   // світляки
    c.globalAlpha = 1;
  }
  /** Світло й клімат: напівтемрява та туман секторів, ліхтарі, неон вивісок, сон брами, пелюстки. */
  function light(c, t, vx0, vy0, vx1, vy1) {
    for (const s of B.SECTORS) { const b = sectorBox(s), x = b.x * S, y = b.y * S, w = b.w * S, h = b.h * S; if (x > vx1 || y > vy1 || x + w < vx0 || y + h < vy0) continue;
      /* темного овалу довкола центру зони більше немає (власник 27.12: «щоб не було тускніше») — ні напівтемряви грибів, ні «ночі сектора»; ніч видно з ламп, що гаснуть */
      if (s.id === 'mush') { c.globalCompositeOperation = 'lighter'; for (let n = 0; n < 7; n++) { const mx = x + ((hh(n, 71) + t * .012 * (n % 2 ? 1 : -1)) % 1 + 1) % 1 * w, my = y + 70 + hh(n, 72) * (h - 150); c.globalAlpha = .1; c.drawImage(AR.glowSprite('#b8a8ff'), mx - 90, my - 34, 180, 68); } }   // туман
      else if (s.id === 'tropic') { c.globalCompositeOperation = 'lighter'; for (let n = 0; n < 5; n++) { const mx = x + ((hh(n, 73) + t * .009) % 1) * w, my = y + 60 + hh(n, 74) * (h - 130); c.globalAlpha = .07; c.drawImage(AR.glowSprite('#a8ffc8'), mx - 100, my - 30, 200, 60); } }
      const dk = SIM.state(s.id).day;
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = (s.light === 'dim' ? .05 : s.light === 'hot' ? .16 : s.light === 'bright' ? .13 : .09) * (.2 + .8 * dk);                                                  // світло ламп сектора — свого кольору
      c.drawImage(AR.glowSprite(s.col), x - w * .15, y - h * .2, w * 1.3, h * 1.4); }
    c.globalCompositeOperation = 'lighter';
    for (const sp of sprites) { const im = AR.sprite(sp.th); if (!im || !im.glow) continue; const [col, gx, gy, r, a0] = im.glow, x = sp.x + gx, y = sp.y + gy, lk = sp.th.type === 'growlamp' ? SIM.state(sp.th.sec).day : 1, a = a0 * lk; if (lk < .03 || x + r < vx0 || x - r > vx1 || y + r < vy0 || y - r > vy1) continue;
      c.globalAlpha = a * (im.pulse ? .6 + .4 * Math.sin(t * .8) : .88 + .12 * Math.sin(t * 3 + sp.x)); c.drawImage(AR.glowSprite(col), x - r, y - r, r * 2, r * 2);
      if (im.cone) { c.globalAlpha = .13 * lk; c.drawImage(AR.glowSprite(im.cone[0]), sp.x + im.cone[1] - 60, sp.y + im.cone[2] - 70, 120, 150); } }                       // конус світла від лампи досвічування
    c.globalCompositeOperation = 'source-over';
    const ix = 30 * TP, iy = 32 * TP;                                                                 // пелюстки сакури над островом
    if (ix > vx0 - 300 && ix < vx1 + 300 && iy > vy0 - 300 && iy < vy1 + 300) for (let n = 0; n < 12; n++) { const u = (hh(n, 81) + t * (.05 + hh(n, 82) * .05)) % 1; c.globalAlpha = Math.sin(u * Math.PI) * .9; c.fillStyle = n % 3 ? '#ffb3dc' : '#ffe0f0'; c.fillRect(ix - 120 + hh(n, 83) * 240 + Math.sin(t + n) * 14 + u * 30, iy - 110 + u * 230, 3, 2); }
    c.globalAlpha = 1;
  }

  // ---------- місток до кімнати ----------
  let bridged = false, hidden = null;
  function bridge() {
    if (bridged) return; bridged = true; const Lp = L(), f0 = Lp.frame, r0 = Lp.resize;
    Lp.frame = function () { return G.on ? frame(this) : f0.call(this); };
    Lp.resize = function () { r0.call(this); if (G.on) { const lv = levels(); look(G.cam.x, G.cam.y, lv[G.level], true); } };
    for (const [ev, fn] of [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp]]) addEventListener(ev, fn, true);
  }
  /** Відкрити Біосферу (поки що — попередній перегляд етапу A). */
  function open(o) {
    bridge(); ensure(); G.on = true; G.leave = (o && o.leave) || null; G.fade = 1; G.out = 0; G.cam.to = null; G.ride = { dir: 1, q: 0 }; G.air = RIDE.H; G.bob = G.bobV = 0; G.fx.length = 0;   /* Nexi приїжджає на острівці-ліфті згори */
    hidden = [...document.body.children].filter(el => el !== L().canvas && el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE').map(el => [el, el.style.visibility]); hidden.forEach(([el]) => { el.style.visibility = 'hidden'; });   // інтерфейс кімнати тут зайвий
    AC.clear(); G.nexi = AC.add(AC.nexi((B.entry[0] + 1) * B.T, (B.entry[1] + 1) * B.T)); G.cam.free = false;
    look(G.nexi.x, G.nexi.y - 40, 1, true);
  }
  function close() { G.on = false; G.out = 0; G.ride = null; G.air = 0; if (G.nexi) G.nexi.hop = 0; G.card = null; pts.clear(); drag = pinch = null; if (hidden) hidden.forEach(([el, v]) => { el.style.visibility = v; }); hidden = null; }
  // перегляд: #bio або ?bio=1 (знак питання переживає вхід у Vercel і пересилання посилання, решітка — не завжди)
  if (/(^|[#&-])bio\b/.test(location.hash) || /[?&]bio\b/.test(location.search)) { const wait = () => (NX.boot && NX.boot.done ? open() : setTimeout(wait, 120)); addEventListener('load', wait); }
  return Object.assign(G, { open, close, look, focus, tap, plantAt, levels, bedK, sectorAt, sectorBox, toWorld, doubleTap });
})();
