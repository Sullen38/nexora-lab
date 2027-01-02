/* ============================================================================
 * garden/bio_art.js — БІОСФЕРА: ПІКСЕЛЬ-АРТ СВІТУ КОДОМ (NX.bioArt) — рельєф, вода, стежки, мости, споруди, спрайти
 * ----------------------------------------------------------------------------
 * Нічого не вирізано з картинок (docs/RULES.md): усе малюється прямокутниками в растр. Еталон стилю — кімнати Nexora:
 * темний фон, неон (фіолет, бірюза, маджента), темний контур, теплі акценти ліхтарів. Референс власника — лише ідея
 * простору; форми тут свої.
 *   S, TP                 — растр світу: S пікселів на одиницю (2 — як картинка кімнати), TP — клітинка в пікселях (32).
 *   paint(c, c0, r0, c1, r1) — НЕРУХОМЕ, з ЖИВИХ ФОРМ світу (NX.bio: криві стежок, русло й плеса, хвилясті краї терас,
 *                           овальні ложа): земля з плямами секторів, труби систем, вода з берегом і мілиною, підпірні
 *                           стіни з поручнями, водоспади, скеля з дверима сховища й лабораторії, стежки з бордюром
 *                           (на алеях — неоновий пунктир), сходи, майданчики, настили мостів, ложа з ґрунтом свого
 *                           типу, основи скляних куполів. Викликається раз на шматок світу (garden/bio_scene.js).
 *   sprite(th)            — ВИСОКЕ: спрайт предмета (ліхтар, табличка, вивіска сектора, сакура, альтанка, Брама гостей,
 *                           фільтри, геостанція, причал, зелень берегів) — { cv, ox, oy }; сцена сортує їх за глибиною
 *                           разом із персонажами.
 *   glowSprite(col)       — м'яке світіння одним готовим растром (швидше за градієнт щокадру).
 *   planet()              — планета за куполом (растр), drawSky малює космос у координатах екрана.
 *   rise(x)               — на скільки одиниць піднятий настил Місячного мосту в точці x (дуга) — для ходи на етапі B.
 * Живе (вода, водоспади, світло, пелюстки) — у garden/bio_scene.js, щокадру лише у видимій частині.
 * ========================================================================== */
NX.bioArt = (() => {
  const B = NX.bio, K = B.K, S = 2, TP = B.T * S;
  const hh = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7 + 74.7) * 43758.5453; return v - Math.floor(v); };
  const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const A = (c, a) => { c.globalAlpha = a; };
  const mk = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.ceil(w); cv.height = Math.ceil(h); const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; return [cv, c]; };
  // ---------- палітри ----------
  const GR = [   // земля: [основа, світліша пляма, темніша пляма, трава 1, трава 2] — 0 спільна територія, далі сектори 1…8
    ['#102b34', '#14363f', '#0c232c', '#1f5a50', '#2f7d5f'], ['#161f1c', '#1c2a23', '#101714', '#2a5a3a', '#3f8050'], ['#2a1f1a', '#33261f', '#211813', '#6a5a3a', '#8a7648'],
    ['#4a4028', '#554a30', '#3e3520', '#a89448', '#c8b060'], ['#14402a', '#1a4e32', '#0f3422', '#2f8a52', '#4ab068'], ['#4c4c56', '#585862', '#404049', '#6e6e7a', '#868692'],
    ['#143a22', '#18462a', '#0f2e1a', '#2f8a44', '#52b45e'], ['#dcc084', '#e6cc92', '#ccae70', '#eed8a0', '#f6e4b4'], ['#dcc084', '#e6cc92', '#ccae70', '#eed8a0', '#f6e4b4'],   /* 7 і 8 — ОАЗИС: один СВІТЛИЙ яскравий пісок на всю нижню терасу (власник 29.12: «яскравий і світленький, а не темний і тусклий») */
  ];
  const ROCKP = ['#2b2752', '#332f60', '#3b3670', '#252148'], NEON = { water: ['#17607a', '#58d8f0', '#0c3a4c', '#8aeaff'], power: ['#5a2470', '#ff7ae0', '#34123f', '#ffb0f0'] };

  // ---------- ґрунти лож ----------
  const SOIL = {
    sawdust(c, x, y, w, h) { R(c, x, y, w, h, '#8a6c44'); for (let n = 0; n < w * h / 26; n++) R(c, x + hh(n, 5) * (w - 3), y + hh(n, 6) * (h - 2), 3, 1, n % 4 === 0 ? '#f0e8d8' : n % 2 ? '#a88858' : '#6a5030'); },   // тирса, пронизана білим міцелієм (енокі, їжовик, ерінгі)
    compost(c, x, y, w, h) { R(c, x, y, w, h, '#2a1f1c'); for (let n = 0; n < w * h / 40; n++) R(c, x + hh(n, 1) * (w - 2), y + hh(n, 2) * (h - 2), 2, 2, n % 3 ? '#3b2c26' : '#d8d0c0'); },
    straw(c, x, y, w, h) { R(c, x, y, w, h, '#1c1a2c'); for (let n = 0; n < 3; n++) { const bx = x + 4 + n * (w - 8) / 3, bw = (w - 8) / 3 - 4; R(c, bx, y + 6, bw, h - 12, '#b89a4a'); R(c, bx, y + 6, bw, 2, '#dcc070'); for (let j = 10; j < h - 8; j += 5) R(c, bx, y + j, bw, 1, '#8a6f2e'); R(c, bx + bw - 2, y + 6, 2, h - 12, '#8a6f2e'); } },
    logs(c, x, y, w, h) { R(c, x, y, w, h, '#1f2a24'); for (let n = 0; n < 3; n++) { const ly = y + 6 + n * (h - 10) / 3, lh = (h - 10) / 3 - 4; R(c, x + 4, ly, w - 8, lh, '#5a3c26'); R(c, x + 4, ly, w - 8, 2, '#7a5636'); R(c, x + 4, ly + lh - 2, w - 8, 2, '#3a2416'); for (let j = 12; j < w - 10; j += 9) R(c, x + j, ly + 2, 1, lh - 4, '#3a2416'); R(c, x + w - 10, ly, 6, lh, '#c8a070'); R(c, x + w - 8, ly + 2, 2, lh - 4, '#8a6a44'); } },
    earth(c, x, y, w, h) { R(c, x, y, w, h, '#3f2c20'); for (let j = 5; j < h; j += 8) R(c, x, y + j, w, 2, '#2c1e16'); for (let n = 0; n < w * h / 60; n++) R(c, x + hh(n, 3) * (w - 2), y + hh(n, 4) * (h - 2), 2, 2, n % 2 ? '#553c2a' : '#6a4c34'); },
    ridge(c, x, y, w, h) { SOIL.earth(c, x, y, w, h); for (let j = 4; j < h - 8; j += 16) { R(c, x + 2, y + j, w - 4, 8, '#553c2a'); R(c, x + 2, y + j, w - 4, 2, '#6a4c34'); } },
    dry(c, x, y, w, h) { R(c, x, y, w, h, '#5d5032'); for (let n = 0; n < w * h / 50; n++) R(c, x + hh(n, 5) * (w - 3), y + hh(n, 6) * (h - 2), 3, 1, n % 2 ? '#77683e' : '#463c26'); },
    paddy(c, x, y, w, h) { R(c, x, y, w, h, '#4a3a28'); R(c, x + 4, y + 4, w - 8, h - 8, '#1b5a7a'); R(c, x + 4, y + 4, w - 8, 2, '#0f3c56'); for (let n = 0; n < 8; n++) R(c, x + 8 + hh(n, 7) * (w - 22), y + 8 + hh(n, 8) * (h - 18), 6, 1, '#5fb8d8'); },
    lush(c, x, y, w, h) { R(c, x, y, w, h, '#2a2418'); for (let n = 0; n < w * h / 50; n++) R(c, x + hh(n, 9) * (w - 2), y + hh(n, 10) * (h - 2), 2, 2, n % 2 ? '#3a3020' : '#1c1810'); },
    gravel(c, x, y, w, h) { R(c, x, y, w, h, '#5c5a68'); for (let n = 0; n < w * h / 26; n++) R(c, x + hh(n, 11) * (w - 3), y + hh(n, 12) * (h - 3), 3, 2, ['#8a8896', '#4e4c5a', '#a6a4b4'][n % 3]); },
    coco(c, x, y, w, h) { R(c, x, y, w, h, '#5c3826'); for (let j = 2; j < h; j += 4) R(c, x, y + j, w, 1, j % 8 ? '#3e2418' : '#7a4c34'); R(c, x + 3, y + h / 2 - 1, w - 6, 2, '#1a1a1a'); },
    warm(c, x, y, w, h) { R(c, x, y, w, h, '#463022'); for (let n = 0; n < w * h / 60; n++) R(c, x + hh(n, 13) * (w - 2), y + hh(n, 14) * (h - 2), 2, 2, '#5e422e'); R(c, x + w / 2 - 12, y + h / 2 - 6, 24, 12, '#7a6a4a'); R(c, x + w / 2 - 12, y + h / 2 - 6, 24, 2, '#a08c64'); },
    grass(c, x, y, w, h) { R(c, x, y, w, h, '#1f5a30'); for (let n = 0; n < w * h / 40; n++) R(c, x + hh(n, 15) * (w - 2), y + hh(n, 16) * (h - 4), 2, 4, n % 2 ? '#2f8a44' : '#17462a'); const r = 14; for (let j = -r; j <= r; j += 2) { const hw = Math.round(Math.sqrt(r * r - j * j) / 2) * 2; R(c, x + w / 2 - hw, y + h / 2 + j + 8, hw * 2, 2, j < -8 ? '#5e4430' : '#4a3424'); } },
    mulch(c, x, y, w, h) { R(c, x, y, w, h, '#4a3424'); for (let n = 0; n < w * h / 30; n++) R(c, x + hh(n, 17) * (w - 4), y + hh(n, 18) * (h - 2), 4, 2, ['#6a4c34', '#34241a', '#c8a84a'][n % 3 === 2 && n % 4 ? 0 : n % 3]); },
    acid(c, x, y, w, h) { R(c, x, y, w, h, '#33241e'); for (let n = 0; n < w * h / 30; n++) R(c, x + hh(n, 19) * (w - 5), y + hh(n, 20) * (h - 2), n % 2 ? 5 : 1, n % 2 ? 1 : 4, n % 3 ? '#6a4a2a' : '#22160f'); },
    sand(c, x, y, w, h) { R(c, x, y, w, h, '#a88c56'); for (let j = 4; j < h; j += 7) for (let i = 0; i < w; i += 12) R(c, x + i + (j % 14 ? 0 : 6), y + j, 8, 1, '#c2a66c'); for (let n = 0; n < 5; n++) { const rx = x + 3 + hh(n, 21) * (w - 14), ry = y + 3 + hh(n, 22) * (h - 12); R(c, rx, ry, 9, 6, '#5c588a'); R(c, rx, ry, 9, 2, '#8480b0'); R(c, rx + 7, ry + 2, 2, 4, '#33305a'); } },
    humus(c, x, y, w, h) { R(c, x, y, w, h, '#221a14'); for (let n = 0; n < w * h / 34; n++) R(c, x + hh(n, 23) * (w - 5), y + hh(n, 24) * (h - 3), 5, 2, ['#4a5a2a', '#35281c', '#6a4a22'][n % 3]); },
  };
  // ---------- форми світу → контури для полотна ----------
  const P2 = (poly, close) => { const p = new Path2D(); poly.forEach(([x, y], n) => (n ? p.lineTo(x * TP, y * TP) : p.moveTo(x * TP, y * TP))); if (close) p.closePath(); return p; };
  const pathOf = o => o._p || (o._p = P2(o.poly, o.type === 'pond' || !o.pts));
  let pats = null;
  /** Візерунки-плитки: бруківка стежки, плити майданчика, дошки кладки, камінь містка. */
  function patterns(c) {
    if (pats) return pats; pats = {};
    const tile = (w, h, fn) => { const [cv, x] = mk(w, h); fn(x); return c.createPattern(cv, 'repeat'); };
    pats.path = tile(64, 32, x => { R(x, 0, 0, 64, 32, '#2b2850'); for (let j = 0; j < 2; j++) for (let n = 0; n < 3; n++) { const w = [22, 26, 16][(n + j) % 3], bx = [0, 22, 48][n] + j * 9; R(x, bx % 64, j * 16, w, 16, ['#2e2b56', '#29264c', '#333060'][(n * 2 + j) % 3]); R(x, bx % 64, j * 16, 2, 16, '#1f1c3e'); } R(x, 0, 0, 64, 2, '#1f1c3e'); R(x, 0, 16, 64, 2, '#1f1c3e'); R(x, 0, 2, 64, 1, '#3c386e'); R(x, 0, 18, 64, 1, '#3c386e'); R(x, 9, 7, 3, 2, '#1f5a50'); R(x, 44, 24, 2, 2, '#1f5a50'); R(x, 30, 10, 4, 1, '#3c386e'); });
    pats.plaza = tile(64, 64, x => { R(x, 0, 0, 64, 64, '#383466'); for (let j = 0; j < 2; j++) for (let n = 0; n < 2; n++) { R(x, n * 32, j * 32, 32, 32, (n + j) % 2 ? '#3d3970' : '#35315f'); R(x, n * 32, j * 32, 32, 2, '#252148'); R(x, n * 32, j * 32, 2, 32, '#252148'); R(x, n * 32 + 2, j * 32 + 2, 30, 1, '#4a4688'); } });
    pats.plank = tile(16, 16, x => { R(x, 0, 0, 16, 16, '#4c3e60'); R(x, 0, 0, 1, 16, '#33294a'); R(x, 1, 0, 1, 16, '#5e4e76'); R(x, 8, 0, 1, 16, '#33294a'); R(x, 9, 0, 1, 16, '#5e4e76'); R(x, 3, 5, 2, 1, '#33294a'); R(x, 12, 11, 2, 1, '#33294a'); });
    pats.stone = tile(32, 32, x => { R(x, 0, 0, 32, 32, '#4a4682'); R(x, 0, 0, 32, 2, '#2f2b5c'); R(x, 0, 0, 2, 32, '#2f2b5c'); R(x, 2, 2, 30, 1, '#6a65a8'); R(x, 9, 11, 14, 10, '#423e78'); });
    return pats;
  }
  const lineS = (c, p, w, col, a) => { c.lineWidth = w; c.strokeStyle = col; c.globalAlpha = a == null ? 1 : a; c.stroke(p); c.globalAlpha = 1; };

  // ---------- земля ----------
  /** СПОКІЙНА ЗЕМЛЯ (власник 02.01, зона грибів: «прибрати всі дрібні елементи… зливається, наляписто… суцільна текстура землі»):
   *  жодних дрібних цяток — лише основа й великі пологі плями двох сусідніх відтінків (ширина 45–110 пікселів), що дають глибину.
   *  Плями рахуються від світових координат клітинки, кожна клітинка домальовує свою частку сусідських — швів між шматками растра немає. */
  function calm(c, col, row, x, y, p) {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -3; dc <= 3; dc++) { const cc = col + dc, rr = row + dr; if (hh(cc * 7.3 + 1, rr * 3.1 + 2) > .3) continue;
      const rx = 22 + hh(cc + 5, rr * 9) * 34, ry = 7 + hh(cc * 3, rr + 7) * 9, px = cc * TP + hh(cc, rr * 5) * TP, py = rr * TP + hh(cc * 11, rr) * TP, tint = hh(cc * 2, rr * 13) > .5 ? p[1] : p[2];
      for (let yy = Math.ceil(Math.max(y, py - ry) / 2) * 2; yy < Math.min(y + TP, py + ry); yy += 2) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - Math.pow((yy + 1 - py) / ry, 2))) / 2) * 2, x0 = Math.max(x, Math.round((px - hw) / 2) * 2), x1 = Math.min(x + TP, Math.round((px + hw) / 2) * 2); if (x1 > x0) R(c, x0, yy, x1 - x0, 2, tint); } }
  }
  function ground(c, col, row, x, y, p, dry) {
    if (dry === 3) return calm(c, col, row, x, y, p);
    for (let n = 0; n < 6; n++) { const u = hh(col * 7 + n, row * 3 + n * 5), v = hh(col + n * 11, row * 9 + n); R(c, x + u * 28, y + v * 28, n % 2 ? 4 : 6, 2, n % 3 ? p[1] : p[2]); }
    if (dry === 1) for (let j = 0; j < 3; j++) { const yy = y + 5 + j * 10 + hh(col, row + j) * 4; for (let i = 0; i < 32; i += 4) R(c, x + i, yy + Math.round(Math.sin((col * 32 + i) * .09 + row + j) * 2), 4, 1, j % 2 ? p[2] : p[4]); }   // сухий клімат: брижі піску від вітру
    for (let n = 0; n < 3; n++) { const u = hh(col * 5 + n * 3, row * 13 + n), v = hh(col * 17 + n, row + n * 7); if (u < .2 && !dry) continue; const tx = x + 3 + u * 24, ty = y + 5 + v * 22;
      if (dry === 1) { R(c, tx, ty, 4, 3, '#4e4230'); R(c, tx, ty, 3, 1, '#b09a68'); }                                                                    // камінці
      else if (dry === 2) { if (u < .45) { R(c, tx, ty, 5, 2, n % 2 ? '#3f8a48' : '#b8a040'); R(c, tx + 1, ty - 1, 3, 1, n % 2 ? '#5ab060' : '#d8c060'); } else if (u > .85) { R(c, tx, ty, 3, 2, '#e8e0d0'); R(c, tx, ty + 2, 3, 1, '#6a5e48'); } }   // тропіки: опале листя й мушлі на піску
      else if (dry === 5) { if (n === 0) for (let j = 4; j < 32; j += 8) { R(c, x, y + j, 32, 2, p[2]); R(c, x, y + j + 2, 32, 1, p[1]); } if (u > .6) { R(c, tx, ty, 6, 1, p[3]); R(c, tx + 2, ty + 2, 5, 1, p[4]); } else if (u < .3) R(c, tx, ty, 3, 2, p[1]); }   // коренеплоди: рілля борознами, де-не-де солома-мульча
      else if (dry === 6) { R(c, tx, ty, 1, 4, p[3]); R(c, tx + 3, ty + 1, 1, 3, p[4]); R(c, tx + 6, ty - 1, 1, 5, p[3]); if (u > .7) R(c, tx + 9, ty + 2, 4, 1, p[4]); }                                                     // зернові: стерня — короткі золотаві пеньки соломи
      else if (dry === 8) { R(c, tx, ty, 3, 2, p[4]); R(c, tx, ty + 2, 3, 1, p[2]); R(c, tx + 7, ty + 4, 2, 2, p[3]); if (u > .8) R(c, tx + 12, ty - 2, 2, 2, '#b8b8c4'); }                                                   // плодові овочі: світлий гравій, жодної трави
      else if (dry === 3) { if (u < .5) { const mw = 5 + Math.floor(hh(col * 3 + n, row * 7) * 7), mh = 3 + Math.floor(hh(col * 9 + n, row * 2) * 4), sx = Math.floor(hh(col + n * 5, row * 11) * 3); R(c, tx - 2, ty, mw, mh, p[3]); R(c, tx - 1 + sx, ty - 1, Math.max(2, mw - 3 - sx), 2, p[4]); R(c, tx - 1, ty + mh - 1, Math.max(2, mw - 4), 2, '#1f4430'); if (v > .6) R(c, tx + mw - 3, ty + 1, 3, mh - 2, p[4]); }   /* подушки моху — кожна свого розміру (власник 29.12: «трапляються однакові кущі») */ else if (u < .8) { R(c, tx, ty, 4, 2, n % 2 ? '#8a5a2a' : '#6a4424'); R(c, tx + 1, ty, 2, 1, '#b07a3a'); } else { R(c, tx, ty, 1, 4, '#3a2a1e'); R(c, tx + 3, ty + 1, 1, 3, '#3a2a1e'); } }   // гриби: подушки моху, опале листя, хвоя — трави немає
      else { for (let q = 0, nb = 2 + Math.floor(hh(col * 3 + n, row * 7) * 3); q < nb; q++) { const bh = 2 + Math.floor(hh(col * 5 + n + q * 3, row * 9 + q) * 6); R(c, tx + q * 2, ty + 4 - bh, 2, bh, (q + n) % 2 ? p[4] : p[3]); }   /* жмуток трави: 2–4 стеблини різного зросту — двох однакових поруч немає */ if (dry === 4 && v > .55) { const fl = v > .85 ? '#ffffff' : v > .7 ? '#ffd83a' : '#ff9ad0'; R(c, tx + 8, ty + 2, 2, 2, fl); R(c, tx + 8, ty + 4, 1, 3, p[4]); if (v > .92) { R(c, tx + 12, ty + 6, 3, 3, '#d83a3a'); R(c, tx + 12, ty + 6, 1, 1, '#ff9a8a'); } } } }   // сад: лугові квіти, подекуди опале яблуко
  }
  /** Скельна стіна: ряди нерівних брил; розкладка брил — від світових координат, тож шматки сходяться. */
  /* СТІНИ ЗОН — СКЕЛІ (власник 28.12: «стіни робимо у вигляді скель, не цегляні; кожна — скеля під клімат своєї зони»).
   * Скеля — за зоною НИЖНЬОЇ тераси (стоячи в зоні, бачимо її позаду — власник 27.12); у грибів і коренеплодів позаду верхня скеля.
   * Два роди породи: 'c' — брили й стовпи (вертикальні розколини, блоки різної висоти, зрізані кути), 's' — шари осадової породи
   * (хвилясті горизонтальні пласти без вертикальних швів). Жодних рівних рядів — щоб не читалося як кладка.
   * [основа, 4 кольори породи, світла грань, тріщина, мох | null, висота блока/пласта, ширина брили від, розкид ширини, рід] */
  const WALLP = [null,
    ['#141c18', ['#2a3630', '#24302a', '#313e36', '#202a26'], '#4a5e50', '#0c110f', '#3f8050', 15, 20, 26, 'c'],     // гриби: темна сира скеля в моху
    ['#231c18', ['#6a625a', '#5c544c', '#766e64', '#544c46'], '#948a7e', '#1c1613', null, 13, 16, 22, 'c'],          // коренеплоди: сірий граніт
    ['#5a4628', ['#b08e56', '#a4824c', '#ba9860', '#9a7a46'], '#d4b47a', '#5e4826', null, 9, 0, 0, 's'],             // зернові: лесовий яр — жовті пласти
    ['#4a4a44', ['#a8a698', '#9c9a8c', '#b2b0a2', '#94928a'], '#d0cec0', '#55544c', '#3fa860', 17, 26, 30, 'c'],     // зелень: світлий вапняк із плющем
    ['#4a2212', ['#a85a36', '#9c5030', '#b26440', '#94482a'], '#d08458', '#4e2410', null, 11, 0, 0, 's'],            // плодові овочі: червона глиняста скеля
    ['#22221c', ['#8a8a92', '#7e8088', '#96969c', '#74767e'], '#c0c0c8', '#1c1c18', '#52b45e', 14, 18, 24, 'c'],     // сад: сірі валуни з мохом
    ['#6a5430', ['#c0a268', '#b0925a', '#ccae76', '#a4844e'], '#e0c68c', '#7a6238', null, 7, 0, 0, 's'],             // сухий клімат: каньйон із пісковику
    ['#6a5430', ['#c0a268', '#b0925a', '#ccae76', '#a4844e'], '#e0c68c', '#7a6238', '#6ad07a', 7, 0, 0, 's']];       // тропіки — той самий каньйон оазису, лише з мохом (власник 29.12: без сильного переходу)
  const ROCK0 = ['#2a2650', ROCKP, '#4a4588', '#17142e', '#2f7d5f', 12, 18, 26];
  function rock(c, x, y, w, h, dark, P) {
    if (P) { const [base, cols, top, seam, moss, bh, bw0, bwr, mode] = P; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); R(c, x, y, w, h, base);
      if (mode === 's') {                                                                        // пласти: межа кожного хвиляста, тріщини рідкі й короткі
        const yb = (j, X) => j * bh + Math.round(3 * Math.sin(X / 41 + j * 1.7) + 2 * Math.sin(X / 13 + j * .9));
        for (let X = Math.floor(x / 4) * 4; X < x + w; X += 4) for (let j = Math.floor(y / bh) - 1; j * bh < y + h + 6; j++) { const y0 = yb(j, X), y1 = yb(j + 1, X), thin = hh(j, 11) > .6;
          R(c, X, y0, 4, y1 - y0, cols[Math.floor(hh(j, 5) * 4)]); R(c, X, y0, 4, thin ? 1 : 2, top); R(c, X, y1 - 1, 4, 1, seam);
          if (hh(X, j * 7) > .9) R(c, X + 1, y0 + 2, 2, Math.max(1, y1 - y0 - 4), cols[Math.floor(hh(j, 5) * 4 + 1) % 4]);                                  // вкраплення в пласті
          if (hh(Math.floor(X / 4), j * 3) > .955) R(c, X, y0, 1, y1 - y0, seam);                                                                    // коротка тріщина
          if (moss && hh(X, j) > .93) R(c, X, y0, 4, 2, moss); }
      } else {                                                                                   // брили: спершу вертикальні розколини, у кожному стовпі блоки своєї висоти
        let bx = -30;
        for (let n = 0; bx < x + w; n++) { const bw = bw0 + Math.floor(hh(n * 5, n * 3 + 1) * bwr), off = Math.floor(hh(n, 17) * bh);
          if (bx + bw > x) { let j0 = Math.floor((y - off) / bh) - 4; while (j0 * bh + off < y + h) { let j1 = j0 + 1; while (j1 - j0 < 4 && hh(n * 9 + j1, j1 * 5 + n) < .55) j1++;   // блок — 1–4 «ряди» заввишки
              const y0 = j0 * bh + off, y1 = j1 * bh + off, k = Math.floor(hh(n * 7 + j0, j0 * 13 + n) * 4), in1 = Math.floor(hh(n, j0) * 6), in2 = Math.floor(hh(j0, n * 3) * 5), xa = bx + in1, xb = bx + bw - in2;   // краї брили гуляють — між брилами темні щілини
              if (y1 > y) { R(c, xa, y0, xb - xa, y1 - y0, cols[k]); R(c, xa, y0 + Math.floor((y1 - y0) * .62), xb - xa, Math.ceil((y1 - y0) * .38), cols[(k + 3) % 4]);   // грань: низ темніший
                R(c, xa, y0, xb - xa, 2, top); R(c, xa, y0, 1, y1 - y0, top); R(c, xb - 1, y0, 1, y1 - y0, seam); R(c, xa, y1 - 1, xb - xa, 1, seam);
                for (const [qx, qy, qw, qh] of [[xa, y0, 4, 2], [xa, y0, 2, 4], [xb - 5, y0, 5, 2], [xb - 2, y0, 2, 5], [xa, y1 - 2, 4, 2], [xa, y1 - 5, 2, 5], [xb - 5, y1 - 3, 5, 3], [xb - 3, y1 - 6, 3, 6]]) R(c, qx, qy, qw, qh, base);   // зрізані кути — брила, а не цеглина
                if (hh(n + j0, j0 * 3) > .6) R(c, xa + 3 + Math.floor(hh(j0, n) * Math.max(1, xb - xa - 8)), y0 + 4, 1, Math.max(2, (y1 - y0) * .5), seam);                                             // волосяна тріщина
                if (moss && hh(j0 * 3 + n, n * 9) > .55) { R(c, xa + 2, y0, Math.min(12, xb - xa - 4), 3, moss); R(c, xa + 4, y0 + 3, 2, 3 + hh(n, j0) * 7, moss); } }
              j0 = j1; } }
          bx += bw; } }
      if (dark) { A(c, .4); R(c, x, y, w, h, '#06081c'); A(c, 1); }
      c.restore(); return; }
    R(c, x, y, w, h, dark ? '#1d1a3c' : '#2a2650');
    for (let j = Math.floor(y / 12); j * 12 < y + h; j++) { let bx = -Math.floor(hh(j, 3) * 30);
      for (let n = 0; bx < x + w; n++) { const bw = 18 + Math.floor(hh(j * 5 + n, n * 3 + j) * 26);
        if (bx + bw > x) { const x0 = Math.max(x, bx), x1 = Math.min(x + w, bx + bw), y0 = Math.max(y, j * 12), y1 = Math.min(y + h, j * 12 + 12);
          if (x1 > x0 && y1 > y0) { R(c, x0, y0, x1 - x0, y1 - y0, ROCKP[Math.floor(hh(j * 7 + n, n + j * 13) * 4)]); if (j * 12 >= y) R(c, x0, y0, x1 - x0, 1, '#4a4588'); if (bx + bw <= x + w) R(c, bx + bw - 1, y0, 1, y1 - y0, '#17142e'); if (j * 12 + 11 < y + h) R(c, x0, y1 - 1, x1 - x0, 1, '#17142e');
            if (hh(j * 3 + n, n * 9) > .8 && y0 === j * 12) { R(c, x0 + 2, y0, Math.min(8, x1 - x0 - 2), 2, '#2f7d5f'); R(c, x0 + 4, y0 + 2, 2, 3 + hh(n, j) * 5, '#1f5a50'); } } }
        bx += bw; } }
    if (dark) { A(c, .35); R(c, x, y, w, h, '#06081c'); A(c, 1); }
  }
  function wallPath(e, dy0, dy1) { const p = new Path2D(); for (let x = -8; x <= B.W * S + 8; x += 8) p[x < 0 ? 'moveTo' : 'lineTo'](x, e.f(x / TP) * TP + dy0); for (let x = B.W * S + 8; x >= -8; x -= 8) p.lineTo(x, e.f(x / TP) * TP + dy1); p.closePath(); return p; }
  /** Глибока тінь підпірної стіни на нижній терасі — три смуги, що слабшають; лягає й на стежки (малюється після них). */
  function wallShade(c, X0, Y0, X1, Y1) {
    const WH = B.WALL * TP;
    for (const e of B.edges) { const ym = e.f(B.COLS / 2) * TP; if (ym + WH + 120 < Y0 || ym - 120 > Y1) continue;
      for (let x = Math.floor(X0 / 4) * 4; x < X1; x += 4) { const y = Math.round(e.f((x + 2) / TP) * TP) + WH, k = B.at(Math.floor(x / TP), Math.floor((y + 6) / TP)); if (k === K.STAIRS || k === K.FALL || k === K.CLIFF || k === K.ROCK || k === K.WATER) continue;
        A(c, .3); R(c, x, y, 4, 10, '#04061a'); A(c, .18); R(c, x, y + 10, 4, 12, '#04061a'); A(c, .08); R(c, x, y + 22, 4, 12, '#04061a'); A(c, 1); } }
  }
  /* ============ СКЕЛЯ ЯК СКЕЛЯ (власник 29.12: «щоб виглядали прям як скали… верхівка якась опукла, треба щоб більш на камінь було схоже») ============
   * Стіна — не кладка з блоків і не круглі «шапки» зверху, а розколота порода: стовпи різної ширини, між ними похилі розколини; у кожного стовпа
   * свої уступи (світла полиця зверху, тінь під нею), освітлена ліва грань і темна права. Той самий стовп виходить НАД край тераси гострим уламком
   * зі скошеною маківкою (видно її верхню площину — дивимось трохи зверху), тож гребінь — продовження стіни, а не окрема смужка. Для порід-пластів
   * ('s': лес, глина, пісковик) — шари, зсунуті в кожному стовпі, як у розломі. Малюється раз у растр, по 2 пікселі: числа → ImageData → drawImage. */
  const _rgb = {}, rgb = h => _rgb[h] || (_rgb[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const tri = v => { const f = v - Math.floor(v); return f < .5 ? f * 4 - 1 : 3 - f * 4; };
  const _crag = {};
  /** Стовпи породи вздовж стіни n: межі, висота уламка над краєм, нахил маківки, зсув уступів. pal(x) — порода в точці x. */
  function cragPillars(n, pal, yref) {
    if (_crag[n]) return _crag[n];
    const W = B.W * S, list = [], idx = new Int16Array(Math.ceil((W + 160) / 2)); let bx = -60;
    for (let i = 0; bx < W + 60; i++) { const P = pal(Math.max(0, Math.min(W - 1, bx + 20))), st = P[8] === 's', bw = Math.round((st ? 44 + hh(i, n * 3 + 1) * 64 : 22 + hh(i, n * 3 + 1) * 44) / 2) * 2, low = hh(i, n + 9) < .28;
      list.push({ xa: bx, xb: bx + bw, hgt: low ? 6 + hh(i, n + 2) * 8 : 16 + hh(i, n + 2) * 38, slope: (hh(i, n + 3) - .5) * (st ? .3 : .7), off: Math.floor(hh(i, n + 4) * 90), shade: (hh(i, n + 5) - .5) * .16, facet: .18 + hh(i, n + 6) * .34, tf: 4 + Math.floor(hh(i, n + 7) * 4) * 2, chip: hh(i, n + 8), yref: yref((bx + bw / 2)) });
      bx += bw; }
    for (let k = 0, i = 0; k < idx.length; k++) { const x = k * 2 - 60; while (i < list.length - 1 && x >= list[i].xb) i++; idx[k] = i; }
    return (_crag[n] = { list, idx });
  }
  /** Намалювати смугу скелі X0…X1: ytop(x) — лінія краю (верх лицьової грані), H — висота грані, crest(x) — чи можна тут здіймати уламок над краєм;
   *  rise — на скільки пікселів порода здіймається НАД лінією краю суцільною стіною (гора за садом).
   *  ПОРОДА БЕЗ «ЦЕГЛИНОК» (власник 29.12: «скали не подобаються так, як вони йдуть кирпичиками»): жодних рівних рядів і стовпчиків. Камінь —
   *  зламані грані різного розміру й нахилу (вигнута сітка Вороного: кожна грань має свій тон і світлішає до лівого верхнього боку), рідкі тріщини
   *  лише по частині стиків, великі ребра й жолоби на всю висоту та поодинокі криві полиці. Породи-пласти ('s') — суцільні хвилясті шари різної
   *  товщини через усю стіну з промоїнами згори вниз. Над краєм — гострі уламки (стовпи cragPillars), як і раніше. */
  function crag(c, n, X0, X1, Y0, Y1, ytop, H, pal, crest, dark, rise) {
    const CR = rise || 58, pl = cragPillars(n, pal, ytop); let ya = 1e9, yb = -1e9; for (let x = X0; x <= X1; x += 16) { const y = ytop(x); ya = Math.min(ya, y); yb = Math.max(yb, y); }
    ya = Math.max(Y0, Math.floor((ya - CR - 4) / 2) * 2); yb = Math.min(Y1, Math.ceil((yb + H + 4) / 2) * 2); const w = (X1 - X0) >> 1, h = (yb - ya) >> 1; if (w <= 0 || h <= 0) return;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h), D = im.data;
    /* вузли граней: сітка GX×GY, у кожній клітинці — одна точка зі своїм зсувом (рахуємо раз на смугу) */
    const GX = 40, GY = 92, I0 = Math.floor((X0 - 40) / GX) - 2, J0 = Math.floor((ya - 40) / GY) - 2, NI = Math.ceil((X1 + 40) / GX) + 3 - I0, NJ = Math.ceil((yb + 40) / GY) + 3 - J0, PT = new Float32Array(NI * NJ * 3);
    for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) { const q = (j * NI + i) * 3, a = i + I0, b = j + J0; PT[q] = hh(a * 1.31 + n * 17.7, b * 2.17 + 3.1); PT[q + 1] = hh(a * 3.7 + 5.3, b * 1.9 + n * 11.3); PT[q + 2] = hh(a * 7.3 + n, b * 3.1 + 9); }
    for (let px = 0; px < w; px++) { const x = X0 + px * 2, yt = Math.round(ytop(x + 1) / 2) * 2, P = pal(x), cols = P[1], st = P[8] === 's', bh = P[5], okc = crest && crest(x);
      const cT = rgb(P[2]), cS = rgb(P[3]), cM = P[4] ? rgb(P[4]) : null, C0 = rgb(cols[0]), C1 = rgb(cols[1]), C2 = rgb(cols[2]), C3 = rgb(cols[3]);
      for (let py = 0; py < h; py++) { const y = ya + py * 2, v = y - yt; if (v >= H || v < -CR) continue;
        const xs = x + Math.round(5 * tri(y / 92 + x / 310 + n * .37) + 2 * tri(y / 41 - x / 170)), p = pl.list[pl.idx[Math.max(0, Math.min(pl.idx.length - 1, (xs + 60) >> 1))]], pw = p.xb - p.xa, lx = xs - p.xa, du = Math.min(lx, p.xb - xs);
        let top = 0; if (okc) { top = p.hgt + p.slope * (lx - pw / 2); if (p.chip > .55 && lx < 8) top -= 8; else if (p.chip < .3 && p.xb - xs < 8) top -= 6; top = Math.max(2, Math.round(top / 2) * 2); }
        if (!rise && v < -top) continue;
        const d = v + top; let col, f = 1;
        if (okc && d < p.tf && v < 0) { col = cT; f = d < 2 ? 1.1 : 1; if (cM && hh(xs >> 2, p.xa) > .6) { col = cM; f = d < 2 ? 1.05 : .85; } }                 /* верхня площина уламка: світла, подекуди мох */
        else if (v < 0 && !rise && du < 2) { col = cS; }                                                                                                       /* щілина між уламками над краєм */
        else if (st) {                                                                                                                                         /* ПЛАСТИ: суцільні хвилясті шари */
          const vw = y + 2000 + Math.round(9 * tri(x / 260 + n * .6) + 4 * tri(x / 71 + n) + 2 * tri(x / 23)), j = Math.floor(vw / bh); let j0 = j, j1 = j + 1; while (j0 > j - 2 && hh(j0, n + 61) < .5) j0--; while (j1 < j + 3 && hh(j1, n + 61) < .5) j1++;
          const k = Math.floor(hh(j0, n + 5) * 4), dt = vw - j0 * bh, db = j1 * bh - vw, hard = hh(j0, n + 67); col = k === 0 ? C0 : k === 1 ? C1 : k === 2 ? C2 : C3;
          if (dt < 2 && hard > .4) col = cT; else if (db <= 2 && hard > .55) { col = cS; f = 1.3; } else if (hard < .3) f *= .88;                              /* м'який шар вивітрився — у ніші, темніший */
          const gul = du < 2 + (hh(p.xa, Math.floor(y / 46)) > .5 ? 2 : 0) && hh(p.xa * 3.3, Math.floor((y + p.off) / 74)) > .42; if (gul) { col = cS; f = 1.15; }   /* промоїни згори вниз — уривчасті */
          else { if (du < 6) f *= .9; f *= 1 + p.shade * .8; if (cM && dt < 4 && hh(xs >> 2, j0) > .86) col = cM; }
        } else {                                                                                                                                               /* ЗЛАМАНІ ГРАНІ */
          const xw = x + 14 * tri(y / 150 + x / 520 + n * .4), yw = y + 22 * tri(x / 190 + n * .7) + 9 * tri(x / 57), u = xw / GX, t = yw / GY, gi = Math.floor(u), gj = Math.floor(t);
          let d1 = 9, d2 = 9, bx = 0, by = 0, bs = 0;
          for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = ((gj + b - J0) * NI + (gi + a - I0)) * 3, dx = u - (gi + a + PT[q]), dy = t - (gj + b + PT[q + 1]), dd = dx * dx + dy * dy; if (dd < d1) { d2 = d1; d1 = dd; bx = dx; by = dy; bs = PT[q + 2]; } else if (dd < d2) d2 = dd; }
          const e = Math.sqrt(d2) - Math.sqrt(d1), lit = -(bx * .9 + by * .8), sh = (bs - .5) * .8 + lit * 1.15 + .35 * Math.sin(x / 97 + n * 2.1 + 1.3 * Math.sin(y / 141 + n));
          if (e < .045 && bs > .58) { col = cS; }                                                                                                               /* тріщина — лише по частині стиків */
          else { col = sh > .42 ? C2 : sh > -.08 ? C0 : sh > -.5 ? C1 : C3; if (e < .11 && lit > .26 && bs > .3) { col = cT; f = .96; } else if (e < .1 && lit < -.2) f *= .86;   /* освітлене ребро грані / затінений низ */
            if (cM && e < .14 && lit > .1 && hh(x >> 2, y >> 2) > .86) col = cM; else if (cM && hh(x >> 1, (y >> 3) + bs * 99) > .992) col = cM; }
          /* поодинокі криві полиці */
          const kL = Math.floor((y + 4000) / 180), yl = kL * 180 - 4000 + 90 + 46 * tri(x / 340 + kL * 1.7 + n) + 12 * tri(x / 77 + kL), dl = y - yl; if (dl >= 0 && dl < 16 && hh(Math.floor(x / 230 + kL * 3.1), kL + n) > .5) { if (dl < 3) { col = cT; f = 1; } else f *= .74 + dl * .014; }
        }
        /* великі форми: ребра й жолоби на всю висоту */
        const rib = Math.sin(x / 74 + .5 * Math.sin(y / 260 + n) + n * 1.9) + .5 * Math.sin(x / 31 + n); f *= 1 + .07 * rib;
        const tx = hh(x >> 1, y >> 1); if (tx > .985) f *= 1.1; else if (tx < .05) f *= .92;
        if (!rise && v > H - 44) f *= 1 - .4 * (v - (H - 44)) / 44; if (dark && y < dark) f *= .62 + .38 * y / dark;
        const q = (py * w + px) * 4; D[q] = Math.min(255, col[0] * f); D[q + 1] = Math.min(255, col[1] * f); D[q + 2] = Math.min(255, col[2] * f); D[q + 3] = 255; } }
    g.putImageData(im, 0, 0); const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(cv, X0, ya, w * 2, h * 2); c.imageSmoothingEnabled = sm;
  }
  /* порода стіни — за зоною, що стоїть на цьому місці (місце 1…8 → номер сектора; зони переставлено 29.12) */
  const zpos = p => (B.zmap && B.zmap[p]) || p;
  /** Скелі між терасами: порода зони, що стоїть ПІД стіною; уламки над краєм, осип біля підніжжя, тінь на нижній терасі. */
  function walls(c, X0, Y0, X1, Y1) {
    const WH = B.WALL * TP, mid = B.W * S / 2; X0 = Math.max(0, Math.floor(X0 / 2) * 2); X1 = Math.min(B.W * S, X1);
    B.edges.forEach((e, n) => { const ym = e.f(B.COLS / 2) * TP; if (ym + WH + 160 < Y0 || ym - 200 > Y1) return; const fs = fallSpans(e), yt = x => e.f(x / TP) * TP;
      const pal = x => WALLP[zpos((x < mid ? 3 : 4) + n * 2)];
      /* над ліфтом, водоспадом і стежкою уламків немає — там край рівний */
      const crest = x => { const k = B.at(Math.floor(x / TP), Math.floor(yt(x) / TP)); return !(k === K.STAIRS || k === K.FALL || k === K.PATH || fs.some(([xa, xb]) => x >= xa - 8 && x < xb + 8)); };
      crag(c, n, X0, X1, Y0, Y1, yt, WH, pal, crest, 0);
      for (let x = Math.floor(X0 / 4) * 4; x < X1; x += 4) { const y = Math.round(yt(x + 2));
        A(c, .35); R(c, x, y + WH, 4, 7, '#04061a'); A(c, 1);                                                                                                           // тінь стіни на нижній терасі
        if (!crest(x)) continue; const WP = pal(x);
        const ft = Math.round(hh(Math.floor(x / 16), n + 41) * 13 * (hh(Math.floor(x / 48), n + 43) > .35 ? 1 : 0) + hh(Math.floor(x / 4), n + 45) * 2); if (ft > 2) { R(c, x, y + WH - 2, 4, ft, WP[1][Math.floor(hh(Math.floor(x / 16), n + 47) * 4)]); R(c, x, y + WH - 2, 4, 1, WP[2]); R(c, x, y + WH - 3 + ft, 4, 1, WP[3]); } }   /* осип біля підніжжя */
    });
  }
  // ---------- вода ----------
  /** БЕРЕГ (етап 2 запуску графіки): між водою й травою — смуга мокрого піску й гальки нерівної ширини, без лінії-обвідки.
   *  Маска води → для кожного клаптика 4×4 шукаємо воду поруч; що ближче до води, то мокріший пісок; де-не-де камінці. */
  function shore(c, c0, r0, c1, r1) {
    const w = (c1 - c0 + 1) * TP, h = (r1 - r0 + 1) * TP, X0 = c0 * TP, Y0 = r0 * TP, wet = (x, y) => wetAt(x, y) >= .5;
    const DIR = [[1, 0], [.7, .7], [0, 1], [-.7, .7], [-1, 0], [-.7, -.7], [0, -1], [.7, -.7]];
    for (let y = Y0; y < Y0 + h; y += 4) for (let x = X0; x < X0 + w; x += 4) { if (y < B.ROCK_Y * TP || y >= B.RIM_Y * TP || wet(x + 2, y + 2)) continue;
      let dist = 0; for (const r of [5, 9, 13, 17, 22, 27, 32, 38, 44, 50]) { if (DIR.some(([a, b]) => wet(x + 2 + a * r, y + 2 + b * r))) { dist = r; break; } } if (!dist) continue;
      const bw = 34 + 8 * Math.sin(x * .045 + y * .02) + 6 * Math.sin(y * .06 - x * .025) + hh(x, y) * 4; if (dist > bw || (dist > bw - 10 && hh(x + 3, y + 7) < .45)) continue;   /* бережок усюди довкола води (власник 27.12): ширший, зовнішній край — розсипом, а не лінією */
      /* ПЛЯЖ (власник 28.12: «пісочок світліший, більш тропічний… щоб хотілося заходити в ту воду»): біля води — мокрий золотавий пісок,
       * далі — світлий сухий; де-не-де мушлі й світлі камінці, сірого немає */
      const v = hh(x >> 2, y >> 2); R(c, x, y, 4, 4, dist <= 5 ? (v < .5 ? '#d8bc84' : '#dfc48c') : dist <= 13 ? (v < .5 ? '#ecd6a0' : '#f0dca8') : v < .4 ? '#f6e6b8' : v < .8 ? '#f2e0b0' : '#faeec8');
      if (v > .95) { R(c, x, y + 1, 4, 3, '#fff4e4'); R(c, x + 1, y + 1, 1, 3, '#ffb8c8'); R(c, x + 3, y + 1, 1, 3, '#ffb8c8'); R(c, x, y + 3, 4, 1, '#d8b890'); } else if (v < .04) { R(c, x + 1, y + 1, 3, 2, '#e8d8c0'); R(c, x + 1, y + 1, 2, 1, '#fffaf0'); R(c, x + 1, y + 3, 3, 1, '#c8a878'); } else if (v > .5 && v < .53 && dist > 9) R(c, x, y + 2, 4, 1, '#e4cc98'); }
  }
  /** ГЛАДКИЙ БЕРЕГ (власник 28.12: «прибрати гострі кути в бережках… щоб виглядало природно»). Усю воду світу (русла й плеса) раз
   *  малюємо в маленьку маску (1 : 4) і розмиваємо: виходить поле WF.F — «наскільки тут вода» (0…1). Берег — там, де F = 0,5:
   *  розмиття заокруглює і гострі виступи, і гострі затоки (де русло входить у плесо чи круто повертає). Друге, сильніше розмите
   *  поле WF.G — глибина: з нього смуги мілини, середини й глибини, однакові для всієї води. wetAt(x, y) — F у точці растра. */
  let WF = null;
  function field() {
    if (WF) return WF; const q = 4, w = Math.ceil(B.W * S / q) + 2, h = Math.ceil(B.H * S / q) + 2, [cv, m] = mk(w, h); m.scale(1 / q, 1 / q); m.lineJoin = m.lineCap = 'round';
    for (const o of B.waters) { const p = pathOf(o); if (o.type === 'stream') lineS(m, p, o.w * TP, '#fff'); else { m.fillStyle = '#fff'; m.fill(p); } }
    if (B.topFall) { m.fillStyle = '#fff'; m.fillRect((B.topFall.x - B.topFall.w / 2) * TP, 0, B.topFall.w * TP, (B.ROCK_Y + 1) * TP); }
    const d = m.getImageData(0, 0, w, h).data; let a = new Float32Array(w * h); for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3] / 255;
    const box = (src, r) => { const t = new Float32Array(w * h), o = new Float32Array(w * h), n = 2 * r + 1;
      for (let y = 0; y < h; y++) { let sum = 0; for (let k = -r; k <= r; k++) sum += src[y * w + Math.max(0, Math.min(w - 1, k))]; for (let x = 0; x < w; x++) { t[y * w + x] = sum / n; sum += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)]; } }
      for (let x = 0; x < w; x++) { let sum = 0; for (let k = -r; k <= r; k++) sum += t[Math.max(0, Math.min(h - 1, k)) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = sum / n; sum += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
      return o; };
    for (let n = 0; n < 3; n++) a = box(a, 5); let g = a; for (let n = 0; n < 3; n++) g = box(g, 9);
    return (WF = { q, w, h, F: a, G: g });
  }
  const samp = (A, x, y) => { const f = WF || field(), fx = Math.max(0, Math.min(f.w - 1.001, x / f.q - .5)), fy = Math.max(0, Math.min(f.h - 1.001, y / f.q - .5)), x0 = fx | 0, y0 = fy | 0, u = fx - x0, v = fy - y0, i = y0 * f.w + x0;
    return (A[i] * (1 - u) + A[i + 1] * u) * (1 - v) + (A[i + f.w] * (1 - u) + A[i + f.w + 1] * u) * v; };
  const wetAt = (x, y) => samp(field().F, x, y);
  /** ВОДА — ОДНА НА ВЕСЬ САД (власник 27.12: «вода цільна»; 28.12: «воду зроби всюди однакового відтінку»). Одна палітра для русел,
   *  озера, чаші й ставу: світла смужка прибою при березі → мілина (видно дно) → середина → глибина; межі смуг — м'яким розсипом. */
  /* лагуна: при березі світла бірюза (видно піщане дно), далі — глибша синь */
  const WCOL = ['#a8f0e8', '#4fd0dc', '#2aa4d0', '#1f7cbc', '#195fa4'];
  function waterAll(c, X0, Y0, X1, Y1) {
    const f = field(); X0 = Math.floor(X0 / 2) * 2; Y0 = Math.floor(Y0 / 2) * 2;
    for (let y = Y0; y < Y1; y += 2) { let run = -1, rx = 0;
      for (let x = X0; x <= X1; x += 2) { let b = -1;
        if (x < X1) { const F = samp(f.F, x + 1, y + 1); if (F >= .5) { const g = samp(f.G, x + 1, y + 1) + ((((x >> 1) + (y >> 1)) & 1) ? .018 : -.018) + (hh(x >> 2, y >> 2) - .5) * .03; b = F < .57 ? 0 : g < .7 ? 1 : g < .82 ? 2 : g < .91 ? 3 : 4; } }
        if (b !== run) { if (run >= 0) { c.fillStyle = WCOL[run]; c.fillRect(rx, y, x - rx, 2); } run = b; rx = x; } } }
    /* дно на мілині: рідкі темніші й світліші камінці-плями під водою */
    for (let y = Math.floor(Y0 / 8) * 8; y < Y1; y += 8) for (let x = Math.floor(X0 / 8) * 8; x < X1; x += 8) { const v = hh(x >> 3, (y >> 3) + 40); if (v > .16) continue; const px = x + hh(x, y) * 5, py = y + hh(y, x) * 5, F = samp(f.F, px, py), g = samp(f.G, px, py); if (F < .6 || g > .72) continue; A(c, .35); R(c, px, py, 4, 2, v < .08 ? '#2596b8' : '#c8f8f0'); A(c, 1); }
  }
  /** КОРАЛОВИЙ РИФ посеред морської лагуни оазису (власник 29.12: «щось морське… кораловий риф по центру, і щоб було видно рибок під водою»).
   *  Усе під водою й видно «трохи зверху»: світла піщана мілина, підводні скелі, корали шести родів (мозок, оленячі роги, віяло, трубчасті губки,
   *  столовий корал, актинії), морські зірки й трава; зверху — легкий шар води й світлові брижі. Місце й розмір — B.REEF (bio_layout.js).
   *  Рибок довкола рифу малює сцена (bio_scene.js: care). */
  function reef(c, X0, Y0, X1, Y1) {
    const Q = B.REEF; if (!Q) return; const cx = Q.x * TP, cy = Q.y * TP, rx = Q.rx * TP, ry = Q.ry * TP;
    if (cx + rx + 8 < X0 || cx - rx - 8 > X1 || cy + ry + 8 < Y0 || cy - ry - 40 > Y1) return;
    const edge = (x, y) => { const a = Math.atan2(y / ry, x / rx); return Math.hypot(x / rx, y / ry) + .07 * Math.sin(a * 5 + 1) + .05 * Math.sin(a * 9); };
    for (let y = -ry; y < ry; y += 2) for (let x = -rx; x < rx; x += 2) { const d = edge(x, y) + (hh(x >> 2, y >> 2) - .5) * .09; if (d > 1) continue;
      R(c, cx + x, cy + y, 2, 2, d < .5 ? (hh(x >> 1, y >> 1) < .5 ? '#c8f4e4' : '#bcefe0') : d < .78 ? '#8fe6dc' : '#62d8dc'); }
    /* підводні скелі: основа рифу */
    for (let n = 0; n < 11; n++) { const an = n / 11 * 6.283 + hh(n, 311), k = .25 + hh(n, 312) * .45, x = cx + Math.cos(an) * rx * k, y = cy + Math.sin(an) * ry * k, r = 12 + hh(n, 313) * 12;
      for (let q = 0; q < 3; q++) { const ox = (hh(n, 314 + q) - .5) * r * 1.5, oy = (hh(n, 317 + q) - .5) * r * .7, rq = r * (.42 + hh(n, 320 + q) * .25); blob(c, x + ox + 2, y + oy + 4, rq, '#2a5f78'); blob(c, x + ox, y + oy, rq, '#5d8f94'); R(c, x + ox - rq * .5, y + oy - rq * .6, rq, 2, '#8fbcb4'); R(c, x + ox - rq * .2, y + oy + rq * .2, rq * .7, 1, '#3f7484'); } }   /* нерівні брили, не кулі */
    const KIND = [
      (x, y, k) => { blob(c, x + 1, y + 3, 7 * k, '#b83a70'); blob(c, x, y, 7 * k, '#ff7aa8'); blob(c, x - 2 * k, y - 2 * k, 3.4 * k, '#ffa6c4'); for (let j = -4; j <= 4; j += 2) for (let i = -5; i <= 5; i += 3) if (Math.hypot(i, j) < 5.5) R(c, x + i * k + (j & 2), y + j * k, 2, 1, '#ffd0de'); },                                          // корал-мозок
      (x, y, k) => { for (let b = 0; b < 6; b++) { const a = -1.57 + (b - 2.5) * .42, L = (9 + hh(b, x) * 7) * k; for (let i = 0; i < L; i++) { const px = x + Math.cos(a) * i + Math.sin(i * .5 + b) * 1.2, py = y + Math.sin(a) * i * .8; R(c, px + 1, py + 1, 2, 2, '#b84a14'); R(c, px, py, 2, 2, i > L - 3 ? '#ffe4a8' : '#ff8a3a'); if (i === Math.round(L * .55)) { R(c, px + 3, py - 2, 2, 2, '#ff8a3a'); R(c, px + 5, py - 4, 2, 2, '#ffe4a8'); } } } },   // оленячі роги
      (x, y, k) => { for (let a = -2.7; a <= -.44; a += .14) for (let i = 2; i < 14 * k; i += 2) R(c, x + Math.cos(a) * i, y + Math.sin(a) * i * .85, 2, 2, (Math.round(i / 2) % 3 === 0) ? '#d8b0ff' : '#9a5cf0'); for (let a = -2.7; a <= -.44; a += .07) R(c, x + Math.cos(a) * 14 * k, y + Math.sin(a) * 14 * k * .85, 2, 2, '#ecd8ff'); R(c, x - 1, y - 1, 4, 4, '#5a2aa8'); },                // віяло-горгонарія
      (x, y, k) => { for (let i = 0; i < 3; i++) { const h = (9 + ((i * 5 + Math.round(x)) % 3) * 4) * k, tx = x - 7 * k + i * 5 * k, w = Math.max(4, 4 * k); R(c, tx, y - h, w, h + 2, '#ffd84a'); R(c, tx, y - h, 1, h + 2, '#fff2a8'); R(c, tx + w - 1, y - h, 1, h + 2, '#c8961e'); R(c, tx, y - h - 1, w, 2, '#fff2a8'); R(c, tx + 1, y - h, w - 2, 2, '#6a4a0c'); } },   // трубчасті губки
      (x, y, k) => { R(c, x - 2, y + 2, 4, 6, '#157a62'); for (let j = -4; j <= 4; j++) { const hw = Math.round(Math.sqrt(16 - j * j) * 3.2 * k); R(c, x - hw, y + j - 3, hw * 2, 1, j > 2 ? '#1a9a7a' : '#2fd0a4'); } for (let i = 0; i < 9; i++) R(c, x - 9 * k + hh(i, x) * 18 * k, y - 6 + hh(i, y) * 5, 2, 1, '#9af8dc'); },   // столовий корал
      (x, y, k) => { blob(c, x, y + 1, 4 * k, '#a0247e'); for (let i = 0; i < 7; i++) { const tx = x - 6 * k + i * 2 * k, h = (7 - Math.abs(i - 3) * 1.2) * k; R(c, tx, y - h, 2, h, '#ff5ad6'); R(c, tx, y - h - 1, 2, 2, '#fff0fa'); } },                                                              // актинія
    ];
    const items = []; for (let n = 0; n < 46; n++) { const an = hh(n, 301) * 6.283, rr = .12 + Math.sqrt(hh(n, 302)) * .7; items.push([cx + Math.cos(an) * rx * rr, cy + Math.sin(an) * ry * rr, n]); } items.sort((a, b) => a[1] - b[1]);
    for (const [x, y, n] of items) KIND[Math.floor(hh(n, 305) * 6)](Math.round(x), Math.round(y), 1 + hh(n, 303) * .9);
    for (let n = 0; n < 16; n++) { const an = hh(n, 321) * 6.283, rr = .72 + hh(n, 322) * .2, x = Math.round(cx + Math.cos(an) * rx * rr), y = Math.round(cy + Math.sin(an) * ry * rr);                // морські зірки й трава на мілині
      if (n % 3 === 0) { const col = n % 2 ? '#ff8a3a' : '#ff5a6a'; R(c, x - 3, y, 7, 1, col); R(c, x, y - 3, 1, 7, col); R(c, x - 1, y - 1, 3, 3, col); R(c, x, y, 1, 1, '#ffe4a8'); }
      else for (let i = 0; i < 4; i++) { const h = 5 + hh(i, n) * 6; R(c, x + i * 3, y - h, 2, h, i % 2 ? '#2fae6a' : '#58d088'); } }
    c.save(); c.beginPath(); c.ellipse(cx, cy, rx * 1.02, ry * 1.04, 0, 0, 6.3); c.fillStyle = 'rgba(42,164,208,.2)'; c.fill(); c.restore();                                                             // шар води над рифом
    for (let n = 0; n < 60; n++) { const x = (hh(n, 331) * 2 - 1) * rx, y = (hh(n, 332) * 2 - 1) * ry; if (edge(x, y) > .92) continue; A(c, .32); R(c, cx + x, cy + y, 5 + hh(n, 333) * 8, 1, '#f0fffa'); R(c, cx + x + 3, cy + y + 2, 4, 1, '#f0fffa'); A(c, 1); }   // світлові брижі
  }
  /** ВОДОСПАД (власник 28.12: «зроби падіння води більш ефектніше»): завіса зі струменів різної яскравості, світлий гребінь там, де вода
   *  перевалює через край, темна тінь під гребенем, піна внизу, краї в тіні (об'єм). Тут нерухоме; струмені, бризки, туман — bio_scene.js: live. */
  const FALLC = ['#195fa4', '#1f7cbc', '#2a94c8', '#3cb4d8', '#6fd8e8', '#b8f4f8'];
  const FALLA = .66;   /* завіса напівпрозора: крізь воду видно скелю (власник 29.12) */
  function fallCol(c, x, yt, yb, edge, noTop, noFoot) {
    const v = hh(x >> 1, 7), k = hh(x >> 3, 9) * .55 + hh(x >> 2, 11) * .25 + v * .2, H = yb - yt;
    A(c, edge ? FALLA * .8 : FALLA * (.82 + .3 * k)); R(c, x, yt, 2, H, edge ? FALLC[0] : FALLC[k < .3 ? 1 : k < .52 ? 2 : k < .74 ? 3 : k < .9 ? 4 : 5]); A(c, 1);
    if (!edge) for (let j = 0, n = Math.max(3, Math.round(H / 60)); j < n; j++) if (hh(x, j * 5 + 2) > .62) { A(c, .5); R(c, x, yt + 8 + hh(x, j + 3) * (H - 34), 2, 8 + hh(x, j + 5) * 18, j % 2 ? '#d8f4ff' : '#9adcff'); A(c, 1); }
    if (!noTop) { R(c, x, yt - 3, 2, 3, '#e8fbff'); R(c, x, yt, 2, 4, '#8fd0f4'); A(c, .4); R(c, x, yt + 4, 2, 6, '#0b1d48'); A(c, 1); }
    if (!noFoot) { A(c, .5); R(c, x, yb - 14 + v * 4, 2, 8, '#bfeaff'); A(c, .9); R(c, x, yb - 7 + (v > .5 ? 2 : 0), 2, 7, '#f2fcff'); A(c, 1); }
  }
  function fallRect(c, x, y, w, h, noTop, noFoot) { x = Math.round(x / 2) * 2; for (let i = 0; i < w; i += 2) fallCol(c, x + i, Math.round(y), Math.round(y + h), i < 4 || i >= w - 4, noTop, noFoot); }
  /** Де русло перетинає стіну edges[n]: [x0, x1] у пікселях растра (для водоспаду й для поручня — над водоспадом поручня немає). */
  const fallSpans = e => { const ey = e.f(B.COLS / 2), out = []; for (const w of B.waters) { if (w.type !== 'stream') continue; const hit = w.poly.find(p => p[1] >= ey && p[1] <= ey + B.WALL); if (hit) out.push([Math.round((hit[0] - w.w / 2) * TP / 2) * 2, Math.round((hit[0] + w.w / 2) * TP / 2) * 2]); } return out; };
  /** Водоспади: де русло перетинає стіну (і верхній — зі скелі). Завіса йде точно за хвилястим краєм тераси. */
  function fallsAll(c) {
    const WH = B.WALL * TP;
    B.edges.forEach(e => { for (const [xa, xb] of fallSpans(e)) for (let x = xa; x < xb; x += 2) { const yt = Math.round(e.f((x + 1) / TP) * TP); fallCol(c, x, yt, yt + WH + 6, x < xa + 4 || x >= xb - 4); } });
  }
  // ---------- стежки, сходи, майданчики, мости ----------
  /** БРУКІВКА БЕЗ ОБВІДКИ (власник 27.12: «контур — сама плиточка»). Стежку складено з окремих каменів: спершу малюємо
   *  маску, де пролягають стежки й майданчики, а тоді кладемо плити рядами «врозбіж» — плита лягає, лише якщо її середина
   *  в масці, тож край стежки утворюють самі камені (цілі й половинки), а не лінія. У кожної плити світла верхня грань і
   *  темний шов знизу й праворуч; подекуди тріщина, мох, щербина. Алеї й майданчики — великі плити станції, стежки
   *  секторів — дрібніша бруківка. */
  function paving(c, c0, r0, c1, r1) {
    const w = (c1 - c0 + 1) * TP, h = (r1 - r0 + 1) * TP, X0 = c0 * TP, Y0 = r0 * TP, [mcv, m] = mk(w, h); m.translate(-X0, -Y0); m.lineJoin = m.lineCap = 'round';
    /* бруківка однакової ширини всюди — алеї такі самі, як стежки зон, і вужчі, ніж були (власник 28.12) */
    const width = s => (s.w - 1.25) * TP + 4;
    for (const pass of [0, 1]) for (const s of B.strokes) { if (s.bridge || !!s.main !== !!pass) continue; lineS(m, pathOf(s), width(s), pass ? '#00ff00' : '#ff0000'); }
    for (const p of B.plazas) { const q = pathOf(p); m.fillStyle = '#0000ff'; m.fill(q); }
    const d = m.getImageData(0, 0, w, h).data, at = (x, y) => { x = Math.round(x - X0); y = Math.round(y - Y0); if (x < 0 || y < 0 || x >= w || y >= h) return 0; const i = (y * w + x) * 4; return d[i + 2] > 127 ? 3 : d[i + 1] > 127 ? 2 : d[i] > 127 ? 1 : 0; };
    c.lineJoin = c.lineCap = 'round';
    c.lineJoin = c.lineCap = 'miter';
    const KIND = [null, { col: ['#3f3b70', '#373365', '#47437c', '#3b376a'], hi: '#5c5796', lo: '#191735' }, { tw: 32, th: 16, col: ['#4b4786', '#444080', '#524e90', '#48447f'], hi: '#6d68b2', lo: '#24214a' }, { col: ['#8c8a9a', '#7e7c8e', '#9896a6', '#868494'], hi: '#bcbaca', lo: '#4a4858' }];   /* 3 — світлий сірий камінь острова й майданчика брами */
    const stone = (x, y, tw, th, k, seed) => { const q = KIND[k], v = hh(seed, 7), col = v > .96 ? q.lo : q.col[Math.floor(hh(seed, 3) * 4)]; R(c, x + 1, y + 1, tw - 2, th - 2, col); R(c, x + 1, y + 1, tw - 2, 2, q.hi); R(c, x + 1, y + 1, 1, th - 2, q.hi); R(c, x + 1, y + th - 3, tw - 2, 2, q.lo); R(c, x + tw - 2, y + 2, 1, th - 3, q.lo);
      if (tw < 14) return;
      if (v < .07) { for (let i = 0; i < Math.min(tw, th) - 5; i += 2) R(c, x + 3 + i * (tw - 6) / th, y + 3 + i, 2, 1, q.lo); }                                                    // тріщина
      else if (v < .15 && ![3, 5, 7].includes(B.zoneAt(Math.floor(x / TP), Math.floor(y / TP)))) { R(c, x + 1, y + th - 5, 5, 4, '#1f5a50'); R(c, x + 2, y + th - 6, 3, 1, '#2f7a64'); R(c, x + 5, y + th - 3, 3, 2, '#1f5a50'); }                         // мох у кутку
      else if (v < .2) { R(c, x + tw - 5, y + 1, 4, 3, q.lo); R(c, x + tw - 6, y + 2, 1, 1, q.hi); }                                                                         // щербина
      else if (v > .9) R(c, x + 4 + hh(seed, 9) * (tw - 10), y + 4, 3, 1, q.hi); };
    // алеї: великі плити рядами врозбіж; край складають чверті плит, тож на вигинах він дрібно-зубчастий, а не східцями
    const slabs = (k, test) => { const { tw, th } = KIND[2], qw = tw / 4, j0 = Math.floor(Y0 / th), j1 = Math.ceil((Y0 + h) / th);
      for (let j = j0; j < j1; j++) { const off = (j % 2 ? tw / 2 : 0) + Math.floor(hh(j, 41) * 3) * 2, y = j * th, i0 = Math.floor((X0 - off) / tw) - 1, i1 = Math.ceil((X0 + w - off) / tw) + 1;
        for (let i = i0; i < i1; i++) { const x = i * tw + off, seed = i * 131 + j * 17 + k, f = [0, 1, 2, 3].map(n => test(x + qw * (n + .5), y + th * .5)); if (hh(seed, 5) < .16 && f[1] && f[2]) f.cut = 2;
          for (let n = 0; n < 4; n++) { if (!f[n]) continue; let e = n; while (e < 3 && f[e + 1] && e + 1 !== f.cut) e++; stone(x + n * qw, y, (e - n + 1) * qw, th, k, seed + n); n = e; } } } };
    // фіолетових плит на алеях більше немає (власник 27.12): алея в кожній зоні — тією самою стежкою, що й у секторі
    /* БРУКІВКА НЕ ЗАХОДИТЬ НА БЕРЕЖОК (власник 29.12): ближче ніж ≈40 пікселів до води каменів не кладемо — там пісок; через бережок веде лише настил моста */
    const on = (x, y) => { const v = at(x, y); return (v === 1 || v === 2) && wetAt(x, y) < .03; };
    // стежки секторів: дрібний круглястий камінь у нерівній сітці — такий край іде за вигином стежки
    { const gw = 12, gh = 10, j0 = Math.floor(Y0 / gh), j1 = Math.ceil((Y0 + h) / gh), i0 = Math.floor(X0 / gw) - 1, i1 = Math.ceil((X0 + w) / gw) + 1, q = KIND[1];
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const seed = i * 57 + j * 113, x = i * gw + (j % 2 ? 6 : 0) + Math.round((hh(seed, 1) - .5) * 4), y = j * gh + Math.round((hh(seed, 2) - .5) * 3); if (!on(x + 5, y + 4)) continue; const sn = B.zoneAt(Math.floor((x + 5) / TP), Math.floor((y + 4) / TP)); if (sn) continue;
        const sw = 9 + Math.round(hh(seed, 3) * 3), sh = 7 + Math.round(hh(seed, 4) * 2), col = q.col[Math.floor(hh(seed, 5) * 4)], v = hh(seed, 6);
        R(c, x + 1, y, sw - 2, sh, col); R(c, x, y + 1, sw, sh - 2, col); R(c, x + 1, y, sw - 2, 1, q.hi); R(c, x, y + 1, 1, sh - 3, q.hi); R(c, x + 1, y + sh - 1, sw - 2, 1, q.lo); R(c, x + sw - 1, y + 2, 1, sh - 3, q.lo);
        if (v < .1) { R(c, x + 2, y + sh - 3, 4, 2, '#1f5a50'); R(c, x + 3, y + sh - 4, 2, 1, '#2f7a64'); } else if (v > .92) R(c, x + 3, y + 2, 2, 1, q.hi); } }
    const SECP = (x, y, n) => on(x, y) && B.zoneAt(Math.floor(x / TP), Math.floor(y / TP)) === n;
    // коренеплоди: плоский сірий плитняк неправильної форми, у широких швах земля й трава
    { const gw = 21, gh = 16, FS = ['#7a7a84', '#6c6c76', '#86868e', '#72727c'];
      for (let j = Math.floor(Y0 / gh) - 1; j < Math.ceil((Y0 + h) / gh); j++) for (let i = Math.floor(X0 / gw) - 2; i < Math.ceil((X0 + w) / gw) + 1; i++) { const seed = i * 41 + j * 73, x = i * gw + (j % 2 ? 10 : 0) + Math.round((hh(seed, 1) - .5) * 5), y = j * gh + Math.round((hh(seed, 2) - .5) * 4); if (!SECP(x + 10, y + 8, 2)) continue;
        R(c, x - 1, y - 1, gw + 2, gh + 2, '#2a1f1a'); const sw = 14 + Math.round(hh(seed, 3) * 5), sh = 10 + Math.round(hh(seed, 4) * 4), col = FS[Math.floor(hh(seed, 5) * 4)], k = 2 + Math.round(hh(seed, 6) * 2);
        R(c, x + k, y, sw - k * 2, sh, col); R(c, x, y + k, sw, sh - k * 2, col); R(c, x + 1, y + 1, sw - 2, sh - 2, col); R(c, x + k, y, sw - k * 2, 1, '#a4a4ae'); R(c, x, y + k, 1, sh - k * 2, '#a4a4ae'); R(c, x + k, y + sh - 1, sw - k * 2, 1, '#44444e'); R(c, x + sw - 1, y + k, 1, sh - k * 2, '#44444e');
        if (hh(seed, 7) < .3) { R(c, x + sw, y + sh - 2, 2, 3, '#2f8a52'); R(c, x + sw + 1, y + sh - 4, 1, 3, '#4ab068'); } } }
    // зернові: утоптана глина з дрібною галькою — без плит, край нерівний
    { const g = 8, CL = ['#8a6e4a', '#84683f', '#90744e', '#7e6240'];
      for (let j = Math.floor(Y0 / g) - 1; j < Math.ceil((Y0 + h) / g); j++) for (let i = Math.floor(X0 / g) - 1; i < Math.ceil((X0 + w) / g) + 1; i++) { const seed = i * 53 + j * 97, x = i * g + Math.round((hh(seed, 1) - .5) * 3), y = j * g + Math.round((hh(seed, 2) - .5) * 3); if (!SECP(x + 4, y + 4, 3)) continue;
        R(c, x - 1, y - 1, g + 2, g + 2, CL[Math.floor(hh(seed, 3) * 4)]); const v = hh(seed, 4); if (v < .12) { R(c, x + 2, y + 3, 3, 2, '#b8a888'); R(c, x + 2, y + 5, 3, 1, '#5a4630'); } else if (v > .93) R(c, x + 1, y + 2, 6, 1, '#5a4630'); else if (v > .86) R(c, x + 3, y + 1, 1, 5, '#a89448'); } }
    // зелень: дрібна світла плитка «ялинкою»
    { const g = 7, HB = ['#9a9488', '#8c867a', '#a6a094'];
      for (let j = Math.floor(Y0 / g) - 2; j < Math.ceil((Y0 + h) / g) + 1; j++) for (let i = Math.floor(X0 / g) - 2; i < Math.ceil((X0 + w) / g) + 1; i++) { const m = (((i - j) % 4) + 4) % 4, x = i * g, y = j * g; if (m !== 0 && m !== 3) continue; const hz = m === 0, tw = hz ? g * 2 : g, th = hz ? g : g * 2;
        if (!SECP(x + tw / 2, y + th / 2, 4)) continue; const col = HB[Math.floor(hh(i * 3 + j, 5) * 3)]; R(c, x, y, tw, th, '#4e4a42'); R(c, x + 1, y + 1, tw - 1, th - 1, col); R(c, x + 1, y + 1, tw - 1, 1, '#bcb6aa'); R(c, x + 1, y + th - 1, tw - 1, 1, '#6e685e'); if (hh(i, j * 7) < .06) R(c, x + 2, y + 2, 3, 2, '#2f8a52'); } }
    // плодові овочі: рівні теракотові плити з вузькими швами
    { const gw = 24, gh = 16, TC = ['#a85a36', '#9c5030', '#b26440', '#a45634'];
      for (let j = Math.floor(Y0 / gh) - 1; j < Math.ceil((Y0 + h) / gh); j++) for (let i = Math.floor(X0 / gw) - 2; i < Math.ceil((X0 + w) / gw) + 1; i++) { const x = i * gw + (j % 2 ? 12 : 0), y = j * gh, seed = i * 61 + j * 89;
        for (const hx of [0, 12]) { if (!SECP(x + hx + 6, y + 8, 5)) continue; R(c, x + hx, y, 12, gh, TC[Math.floor(hh(seed, 1) * 4)]); R(c, x + hx, y, 12, 1, '#5e2c14'); R(c, x + hx, y + 1, 12, 1, '#d08458'); R(c, x + hx, y + gh - 1, 12, 1, '#7a3c1e'); if (hx === 0) { R(c, x, y, 1, gh, '#5e2c14'); R(c, x + 1, y + 1, 1, gh - 2, '#d08458'); } else if (!SECP(x + 6, y + 8, 5)) R(c, x + hx, y, 1, gh, '#5e2c14'); if (hh(seed + hx, 2) < .08) R(c, x + hx + 3, y + 5, 5, 1, '#7a3c1e'); } } }
    /* ГРИБИ: ДОРІЖКА ЗІ СПИЛІВ (власник 02.01: «бруківку зробити якісніше, щоб виглядала завершеною»; бордюру не треба).
     * 1) об'єм — у кожного спила бік із кори й коротка тінь на землі; 2) щільна кладка — великі спили рядами врозбіж, а проміжки й край стежки
     * заповнюють малі (стають лише там, де не зачіпають великих), тож стежка — суцільна стрічка з тонкими швами землі; 3) край рівний — іде за
     * вигином стежки; 4) дерево чотирьох відтінків, річні кільця, подекуди тріщина. Без підкладки, моху й цяток. Усе рахується від світових
     * координат, тому шматки растра сходяться. */
    { const gw = 20, gh = 13, fg = 8, WD = [['#9a7652', '#c29c72', '#6e5038'], ['#a8845c', '#cea97a', '#7a5a3e'], ['#8c6a4a', '#b38c64', '#624632'], ['#b08e66', '#d6b48a', '#82623f']], Z1 = (x, y) => on(x, y) && B.zoneAt(Math.floor(x / TP), Math.floor(y / TP)) === 1;
      const big = (i, j) => { const seed = i * 37 + j * 83, cx = i * gw + (((j % 2) + 2) % 2 ? gw / 2 : 0) + Math.round((hh(seed, 1) - .5) * 3), cy = j * gh + Math.round((hh(seed, 2) - .5) * 2), rx = 8 + Math.round(hh(seed, 3) * 2), ry = Math.round(rx * .7); return Z1(cx, cy) && Z1(cx - rx * .7, cy) && Z1(cx + rx * .7, cy) ? { cx, cy, rx, ry, seed, big: 1 } : null; };
      const row = (cx, cy, rx, ry, dy, col, al) => { if (al) A(c, al); for (let q = -ry; q <= ry; q++) { const hw = Math.round(rx * Math.sqrt(1 - q * q / (ry * ry + .01))); R(c, cx - hw, cy + q + dy, hw * 2 + 1, 1, col); } if (al) A(c, 1); };
      const ringE = (cx, cy, rx, ry, col) => { for (let a = 0; a < 6.283; a += .9 / Math.max(rx, 2)) R(c, cx + Math.round(Math.cos(a) * rx), cy + Math.round(Math.sin(a) * ry), 1, 1, col); };
      const log = o => { const { cx, cy, rx, ry, seed } = o, W = WD[Math.floor(hh(seed, 5) * 4)], T = o.big ? 3 : 2;
        row(cx + 1, cy, rx, ry, T + 2, '#04060a', .45);                                                                       // тінь на землі
        row(cx, cy, rx, ry, T, '#24160e'); row(cx, cy, rx, ry, T - 1, '#3e2a1c');                                            // бік спила — кора
        row(cx, cy, rx, ry, 0, '#4a3220'); row(cx, cy, rx - 1, ry - 1, 0, W[0]);                                             // кора обідком і торець
        for (let a = 3.5; a < 5.2; a += .7 / rx) R(c, cx + Math.round(Math.cos(a) * (rx - 2)), cy + Math.round(Math.sin(a) * (ry - 2)), 1, 1, W[1]);   // світло згори-зліва
        if (o.big) { ringE(cx, cy, rx * .68, ry * .68, W[2]); ringE(cx, cy, rx * .38, ry * .38, W[2]); } else if (rx > 3) ringE(cx, cy, rx * .5, ry * .5, W[2]);   // річні кільця
        R(c, cx, cy, 1, 1, '#4a3220'); if (o.big) R(c, cx - 1, cy, 2, 1, '#4a3220');                                          // серцевина
        if (o.big && hh(seed, 6) < .25) { const an = hh(seed, 7) * 6.283; for (let k = 1; k < rx - 1; k++) R(c, cx + Math.round(Math.cos(an) * k), cy + Math.round(Math.sin(an) * k * ry / rx), 1, 1, '#3e2a1c'); } };   // тріщина від серцевини
      const items = [], J0 = Math.floor(Y0 / gh) - 2, J1 = Math.ceil((Y0 + h) / gh) + 2, I0 = Math.floor(X0 / gw) - 2, I1 = Math.ceil((X0 + w) / gw) + 2;
      for (let j = J0; j <= J1; j++) for (let i = I0; i <= I1; i++) { const o = big(i, j); if (o) items.push(o); }
      for (let j = Math.floor(Y0 / fg) - 2; j <= Math.ceil((Y0 + h) / fg) + 2; j++) for (let i = Math.floor(X0 / fg) - 2; i <= Math.ceil((X0 + w) / fg) + 2; i++) { const seed = i * 53 + j * 131, cx = i * fg + (((j % 2) + 2) % 2 ? fg / 2 : 0) + Math.round((hh(seed, 1) - .5) * 2), cy = j * fg + Math.round((hh(seed, 2) - .5) * 2), rx = 3 + Math.round(hh(seed, 3)), ry = rx - 1;
        if (!Z1(cx, cy) || !Z1(cx - rx, cy) || !Z1(cx + rx, cy)) continue; let free = true; const bj = Math.round(cy / gh), bi = Math.round(cx / gw);
        for (let dj = -2; dj <= 2 && free; dj++) for (let di = -2; di <= 2; di++) { const o = big(bi + di, bj + dj); if (o && Math.pow((cx - o.cx) / (o.rx + rx + 1), 2) + Math.pow((cy - o.cy) / (o.ry + ry + 1), 2) < 1) { free = false; break; } }
        if (free) items.push({ cx, cy, rx, ry, seed }); }
      items.sort((p, q) => p.cy - q.cy || p.cx - q.cx).forEach(log); }
    // сад: круглі річкові камінці різних кольорів мозаїкою
    { const gw = 9, gh = 8, j0 = Math.floor(Y0 / gh) - 1, j1 = Math.ceil((Y0 + h) / gh), PB = [['#8a8a92', '#b4b4bc', '#5a5a64'], ['#a09484', '#c8bca8', '#6e6456'], ['#7a6a5e', '#a08e80', '#4e4038'], ['#c4c0b4', '#e8e4d8', '#8a867a'], ['#6a7a8a', '#92a2b2', '#44505e'], ['#9a7a62', '#c09e84', '#64492f']];
      for (let j = j0; j < j1; j++) for (let i = Math.floor(X0 / gw) - 2; i < Math.ceil((X0 + w) / gw) + 1; i++) { const seed = i * 29 + j * 67, x = i * gw + (j % 2 ? 4 : 0) + Math.round((hh(seed, 1) - .5) * 3), y = j * gh + Math.round((hh(seed, 2) - .5) * 3); if (!on(x + 4, y + 4) || B.zoneAt(Math.floor((x + 4) / TP), Math.floor((y + 4) / TP)) !== 6) continue;
        R(c, x - 1, y - 1, gw + 2, gh + 2, '#22301f'); const q = PB[Math.floor(hh(seed, 3) * 6)], sw = 6 + Math.round(hh(seed, 4) * 2), sh = 5 + Math.round(hh(seed, 5) * 2); R(c, x + 1, y, sw - 2, sh, q[0]); R(c, x, y + 1, sw, sh - 2, q[0]); R(c, x + 1, y, sw - 3, 1, q[1]); R(c, x, y + 1, 1, sh - 3, q[1]); R(c, x + 1, y + sh - 1, sw - 2, 1, q[2]); R(c, x + sw - 1, y + 2, 1, sh - 3, q[2]); } }
    // тропіки: дощатий настил — короткі дошки рядами врозбіж, теплі, з цвяхами; під ним вологий темний пісок
    { const gw = 26, gh = 8, j0 = Math.floor(Y0 / gh) - 1, j1 = Math.ceil((Y0 + h) / gh), WDC = ['#8a6a4e', '#7a5c44', '#94745a', '#826248'];
      for (let j = j0; j < j1; j++) for (let i = Math.floor(X0 / gw) - 2; i < Math.ceil((X0 + w) / gw) + 1; i++) { const x = i * gw + (j % 3) * 9 + Math.floor(hh(j, 77) * 3) * 2, y = j * gh, seed = i * 31 + j * 91;
        for (const hx of [0, gw / 2]) { if (!on(x + hx + gw / 4, y + 4) || B.zoneAt(Math.floor((x + hx + gw / 4) / TP), Math.floor((y + 4) / TP)) !== -8) continue;   /* дощатого настилу в тропіках більше немає: бруківка оазису одна (власник 29.12) */
          R(c, x + hx, y, gw / 2, gh, '#3a2c22'); R(c, x + hx, y + 1, gw / 2, gh - 2, WDC[Math.floor(hh(seed, 1) * 4)]); R(c, x + hx, y + 1, gw / 2, 1, '#b08e6c'); R(c, x + hx, y + gh - 2, gw / 2, 1, '#5a4232'); if (hx === 0) { R(c, x, y, 1, gh, '#3a2c22'); R(c, x + 3, y + 3, 1, 1, '#2e2018'); } else R(c, x + gw - 4, y + 3, 1, 1, '#2e2018'); if (hh(seed + hx, 2) < .1) R(c, x + hx + 4, y + 3, 5, 2, '#5a4232'); } } }
    // оазис (сухий клімат і тропіки): плити жовтого пісковику неправильної форми, наполовину занесені піском
    { const gw = 22, gh = 15, j0 = Math.floor(Y0 / gh) - 1, j1 = Math.ceil((Y0 + h) / gh), SS = ['#c0a268', '#b0925a', '#ccae76', '#b89a60'];
      for (let j = j0; j < j1; j++) for (let i = Math.floor(X0 / gw) - 2; i < Math.ceil((X0 + w) / gw) + 1; i++) { const seed = i * 43 + j * 71, x = i * gw + (j % 2 ? 11 : 0) + Math.round((hh(seed, 1) - .5) * 4), y = j * gh + Math.round((hh(seed, 2) - .5) * 3); { const zz = B.zoneAt(Math.floor((x + 10) / TP), Math.floor((y + 7) / TP)); if (!on(x + 10, y + 7) || (zz !== 7 && zz !== 8)) continue; }   /* ОАЗИС: та сама бруківка в сухій зоні й тропіках */
        R(c, x - 1, y - 1, gw + 2, gh + 2, GR[7][0]); if (hh(seed, 8) < .13) continue; /* подекуди плити немає — лише пісок */ const sw = 17 + Math.round(hh(seed, 3) * 4), sh = 11 + Math.round(hh(seed, 4) * 3); R(c, x + 2, y + 1, sw - 2, sh, SS[Math.floor(hh(seed, 5) * 4)]); R(c, x + 1, y + 2, sw, sh - 2, SS[Math.floor(hh(seed, 5) * 4)]); R(c, x + 2, y + 1, sw - 2, 2, '#e0c68c'); R(c, x + 1, y + 2, 1, sh - 3, '#e0c68c'); R(c, x + 2, y + sh - 1, sw - 2, 2, '#8a7044'); R(c, x + sw, y + 3, 1, sh - 4, '#8a7044');
        const v = hh(seed, 6); if (v < .42) { R(c, x + (v < .15 ? 1 : sw - 8), y + sh - 5, 9, 5, GR[7][1]); R(c, x + (v < .15 ? 3 : sw - 6), y + sh - 7, 5, 2, GR[7][1]); } else if (v > .9) for (let q = 0; q < 6; q += 2) R(c, x + 5 + q, y + 3 + q, 2, 1, '#7a6238'); } }
    // ОСТРОВИ (власник 27.12: «пропрацюй острівці»): острів сакури й майданчик брами — справжні острівці з товщиною: кам'яний
    // бік, що йде у воду, з піною біля води; по краю — смуга гальки й великі бордюрні камені; всередині — світлі сірі плити
    for (const p of B.plazas) { if (p.id === 'island') continue; /* острів сакури малює сцена — це острівець-ліфт із кімнати */ const qp = pathOf(p), inner = P2(p.poly.map(([x, y]) => [p.cx + (x - p.cx) * .86, p.cy + (y - p.cy) * .82]), true);
      c.save(); c.translate(0, 12); c.fillStyle = '#bfeaff'; c.globalAlpha = .5; c.fill(qp); c.globalAlpha = 1; c.translate(0, -2); c.fillStyle = '#2c2a3a'; c.fill(qp); c.translate(0, -5); c.fillStyle = '#4a4858'; c.fill(qp); c.restore();   // бік острова у воді
      c.fillStyle = '#847a64'; c.fill(qp); c.save(); c.clip(qp);
      for (let n = 0; n < 220; n++) { const an = hh(n, 61) * 6.283, rr = .86 + hh(n, 62) * .14, x = (p.cx + Math.cos(an) * p.rx * rr) * TP, y = (p.cy + Math.sin(an) * p.ry * rr) * TP, v = hh(n, 63); R(c, x, y, v < .3 ? 5 : 3, v < .3 ? 3 : 2, v < .3 ? '#b4aca0' : v < .65 ? '#5c5850' : '#9e9474'); if (v < .3) R(c, x, y + 3, 5, 1, '#4a4658'); }   // галька по краю
      c.restore(); c.save(); c.clip(inner); c.fillStyle = '#4a4858'; c.fill(inner); slabs(3, () => true); c.restore();
      c.setLineDash([13, 2]); lineS(c, inner, 5, '#bcbaca'); c.setLineDash([]); c.save(); c.translate(0, 3); c.setLineDash([13, 2]); lineS(c, inner, 2, '#4a4858', .8); c.setLineDash([]); c.restore(); }
  }
  /** Трава й мох наповзають на краї стежок секторів — щоб край не був під лінійку. */
  function edgesGrass(c, c0, r0, c1, r1) {
    for (const s of B.strokes) { if (s.main || s.bridge) continue; const W = (s.w - 1.05) * TP / 2; let acc = 0;
      for (let n = 1; n < s.poly.length; n++) { const a = s.poly[n - 1], b = s.poly[n], d = Math.hypot(b[0] - a[0], b[1] - a[1]); acc += d; if (acc < .55 || !d) continue; acc = 0; if (b[0] < c0 - 2 || b[0] > c1 + 2 || b[1] < r0 - 2 || b[1] > r1 + 2) continue;
        const nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; for (const sd of [1, -1]) { const v = hh(n * 3 + sd, s.n); if (v < .45) continue; const x = b[0] * TP + nx * sd * (W + 2 - v * 7), y = b[1] * TP + ny * sd * (W + 2 - v * 7), cc = Math.floor(x / TP), rr = Math.floor(y / TP); if (!B.walkable(cc, rr) && B.at(cc, rr) !== K.GROUND) continue;
          if (B.zoneAt(cc, rr) === 1) continue;   /* зона грибів: жодних дрібних елементів на землі (власник 02.01) */
          const g = GR[B.zoneAt(cc, rr)] || GR[0]; R(c, x - 3, y - 1, 7, 3, g[0]); R(c, x - 2, y - 3, 2, 4, g[3]); R(c, x, y - 5, 2, 6, g[4]); R(c, x + 2, y - 2, 2, 3, g[3]); if (v > .9 && (g === GR[4] || g === GR[6])) { R(c, x - 5, y, 3, 2, '#ff86c4'); R(c, x - 4, y, 1, 1, '#ffe27a'); } } } }
  }
  function marks(c) { for (const s of B.strokes) { if (!s.main) continue; let acc = 0; for (let n = 1; n < s.poly.length; n++) { const a = s.poly[n - 1], b = s.poly[n]; acc += Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc < 4) continue; acc = 0; const x = b[0] * TP, y = b[1] * TP; if (!B.walkable(Math.floor(b[0]), Math.floor(b[1])) || B.at(Math.floor(b[0]), Math.floor(b[1])) === K.STAIRS) continue; A(c, .8); R(c, x - 3, y - 6, 6, 12, '#3be8ff'); R(c, x - 6, y - 3, 12, 6, '#3be8ff'); R(c, x - 3, y - 3, 6, 6, '#c8f8ff'); A(c, 1); } } }
  /** ГОЛОГРАФІЧНІ ЛІФТИ (власник 29.12: «ескалатор прибираємо, там тепер ліфт голографічний футуристичний; у кожної зони свій колір ліфту»).
   *  Між терасами з краю світу — шахта, вирізана в скелі: темна ніша, голограма-сітка на задній стінці, дві напрямні з неоном, унизу й угорі —
   *  майданчики-диски з неоновим кільцем і легка голографічна рамка. Колір — колір зони, з якої ліфт спускається (s.col). Тут — нерухоме;
   *  кільця світла, що біжать шахтою, і диск-платформа, яка везе персонажа, — garden/bio_scene.js (live); хода — garden/bio_actors.js. */
  const stairBox = s => { const e = B.edges[s.e], w = (s.w - 1.5) * TP; return { x: Math.round(s.x * TP - w / 2), w, y0: Math.round(e.f(s.x) * TP) - 10, y1: Math.round((e.f(s.x) + B.WALL) * TP) + 10 }; };
  function stairsAll(c, X0, Y0, X1, Y1) {
    const disc = (cx, cy, rx, ry, col) => { for (let j = -ry; j <= ry; j++) { const hw = Math.round(rx * Math.sqrt(1 - j * j / (ry * ry + .01))); R(c, cx - hw, cy + j, hw * 2, 1, j > ry - 3 ? '#05060f' : '#14152a'); if (j < ry - 2) { R(c, cx - hw, cy + j, 3, 1, col); R(c, cx + hw - 3, cy + j, 3, 1, col); } }
      for (let j = -ry + 3; j <= ry - 5; j++) { const hw = Math.round((rx - 9) * Math.sqrt(1 - j * j / ((ry - 4) * (ry - 4) + .01))); A(c, .3); R(c, cx - hw, cy + j, hw * 2, 1, col); A(c, 1); }
      R(c, cx - rx + 8, cy - ry, rx * 2 - 16, 1, col); R(c, cx - rx + 8, cy + ry - 3, rx * 2 - 16, 1, col); R(c, cx - 8, cy - 1, 16, 1, '#ffffff'); A(c, .25); R(c, cx - rx - 2, cy + ry, rx * 2 + 4, 2, col); A(c, 1); };
    for (const s of B.stairs) { const { x, w, y0, y1 } = stairBox(s), H = y1 - y0, col = s.col || '#3be8ff', cx = x + w / 2;
      if (x - 40 > X1 || x + w + 40 < X0 || y0 - 60 > Y1 || y1 + 30 < Y0) continue;
      /* бруківка стежки лягла й на стіну шахти — повертаємо туди скелю (без уламків над краєм): ліфт іде вздовж голої породи */
      { const e = B.edges[s.e], xa = Math.floor(s.x - s.w / 2) * TP, xb = xa + Math.ceil(s.w) * TP, mid = B.W * S / 2; crag(c, s.e, xa, xb, -1e9, 1e9, q => e.f(q / TP) * TP, B.WALL * TP, q => WALLP[zpos((q < mid ? 3 : 4) + s.e * 2)], null, 0); }
      /* шахта в скелі: темна ніша з глибшими краями */
      A(c, .62); R(c, x - 8, y0 + 8, w + 16, H - 16, '#05060f'); A(c, .4); R(c, x - 14, y0 + 8, 6, H - 16, '#05060f'); R(c, x + w + 8, y0 + 8, 6, H - 16, '#05060f'); A(c, 1);
      /* голограма на задній стінці: сітка кольору зони й стрілки */
      A(c, .1); R(c, x, y0 + 10, w, H - 20, col); A(c, .2); for (let yy = y0 + 18; yy < y1 - 12; yy += 10) R(c, x + 4, yy, w - 8, 1, col); for (const k of [.25, .5, .75]) R(c, x + w * k, y0 + 12, 1, H - 24, col);
      A(c, .45); for (let yy = y0 + 34; yy < y1 - 30; yy += 40) for (let i = 0; i < 7; i++) { R(c, cx - 1 - i * 2, yy + i, 2, 2, col); R(c, cx - 1 + i * 2, yy + i, 2, 2, col); } A(c, 1);
      /* напрямні: темний метал, світла грань, неонова нитка, хомути */
      for (const ex of [x - 8, x + w + 2]) { R(c, ex, y0 + 2, 6, H - 4, '#0a0a16'); R(c, ex + 1, y0 + 2, 4, H - 4, '#2a2c44'); R(c, ex + 1, y0 + 2, 1, H - 4, '#6a6f8c'); R(c, ex + 3, y0 + 6, 1, H - 12, col); A(c, .25); R(c, ex + 2, y0 + 6, 3, H - 12, col); A(c, 1); for (let yy = y0 + 14; yy < y1 - 8; yy += 26) { R(c, ex - 1, yy, 8, 3, '#14152a'); R(c, ex - 1, yy, 8, 1, '#6a6f8c'); } }
      /* майданчики й голографічні рамки зверху та знизу */
      for (const yy of [y0 - 4, y1 + 4]) { disc(cx, yy, w / 2 + 14, 9, col);
        for (const sx of [-1, 1]) { const px = cx + sx * (w / 2 + 10) - 1; R(c, px - 1, yy - 34, 4, 34, '#0a0a16'); R(c, px, yy - 34, 2, 34, '#2a2c44'); R(c, px, yy - 30, 1, 26, col); R(c, px - 2, yy - 38, 6, 4, col); R(c, px - 1, yy - 37, 4, 1, '#ffffff'); A(c, .28); R(c, px - 4, yy - 40, 10, 8, col); A(c, 1); }
        A(c, .5); R(c, cx - w / 2 - 8, yy - 37, w + 16, 1, col); A(c, .14); R(c, cx - w / 2 - 8, yy - 36, w + 16, 5, col); A(c, 1); } }
  }
  function ring(c, cx, cy, rx, ry, col, a) { A(c, a); for (let n = 0; n < 72; n++) { if (n % 3 === 2) continue; const an = n / 72 * Math.PI * 2; R(c, cx + Math.cos(an) * rx - 1, cy + Math.sin(an) * ry - 1, 3, 2, col); } A(c, 1); }
  /** Настили над водою: кам'яні острівні містки (1) і дощата кладка (3); Місячний міст (2) — дугою, окремо. */
  /** МОСТИ (власник 27.12: «мости треба пропрацювати»). Міст — споруда з товщиною, а не смужка: тінь на воді, палі у воді
   *  з піною довкола, бічна грань під настилом, настил із дощок чи плит упоперек ходу, задній поручень зі стовпчиками,
   *  спереду низький борт (високий передній поручень затуляв би того, хто йде). Острівні містки — кам'яні, кладка над
   *  ставом — дерев'яна. */
  function bridgesAll(c) {
    const WD = { deck: ['#7c5e4c', '#6e5242'], seam: '#3a2a22', hi: '#a88462', side: ['#54392c', '#2e2018'], rail: '#b08a64', post: '#5a4030', step: 8 };
    /* ЧОТИРИ ВОДИ — ЧОТИРИ РІЗНІ МОСТИ (власник 28.12: «мости мають бути унікальні»): 1 — світловий місток до острівця-ліфта (скло й неон на
     * поплавцях, у тон диску острівця), 4 — місток із колод із мохом і мотузяними поручнями (ліс і чаша водоспаду), 3 — дощата кладка над теплим
     * ставом, 2 — кам'яна арка Місячного мосту з альтанкою (moonDeck). */
    const GL = { glass: true, deck: ['#3f8fc4', '#3784b8'], seam: '#9aeaff', hi: '#c8f8ff', side: ['#2a3a6a', '#141c3c'], rail: '#ff86c4', post: '#3be8ff', step: 22 }, LG = { log: true, deck: ['#6e4c36', '#5e402e'], seam: '#2a1c14', hi: '#94704c', side: ['#4a3224', '#2a1c14'], rail: '#d8c49a', post: '#5a4030', step: 10 };
    for (const s of B.strokes) { if (!s.bridge || s.bridge === 2) continue; let over = s.poly.map(p => { const k = B.at(Math.floor(p[0]), Math.floor(p[1])); return k === K.BRIDGE || k === K.WATER; }), a = over.indexOf(true), b = over.lastIndexOf(true); if (a < 0) continue;
      const M = s.bridge === 1 ? GL : s.bridge === 4 ? LG : WD, W = Math.round((s.w - .9) * TP), T0 = M.glass ? 5 : 9;
      /* МІСТОК ПОЧИНАЄТЬСЯ ТАМ, ДЕ ПОЧИНАЄТЬСЯ ВОДА (власник 28.12): кінець настилу — точний берег (пошук поділом навпіл) плюс опора END клітинки на суші; однаково на всіх берегах і островах */
      const GAP = .45 /* зазор між кінцем містка й острівцем-ліфтом: острівцю є куди сісти (власник 29.12) */, END = 1.7 /* настил лягає ПОНАД бережком: бруківка починається вже за піском, на бережок не заходить (власник 29.12) */, wetP = (x, y) => !B.plazas.some(q => q.inside(x, y)) && wetAt(x * TP, y * TP) >= .5;   /* вода — точно та, що намальована (поле берега), тож містки з обох боків однакові */
      const shoreP = (wp, dp) => { if (!dp) return wp; let a = wp, b = dp; for (let k = 0; k < 14; k++) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (wetP(m[0], m[1])) a = m; else b = m; } const d = Math.hypot(dp[0] - wp[0], dp[1] - wp[1]) || 1; const E2 = B.plazas.some(q => q.id === 'island' && q.inside(b[0] + (dp[0] - wp[0]) / d * .3, b[1] + (dp[1] - wp[1]) / d * .3)) ? -GAP : END; return [b[0] + (dp[0] - wp[0]) / d * E2, b[1] + (dp[1] - wp[1]) / d * E2]; };
      /* де міст над водою — рахуємо з ФОРМИ води, а не з клітинок: лівий і правий містки виходять однакові (власник 29.12: «з одної сторони і з другої міст однаковий») */
      over = s.poly.map(p => wetP(p[0], p[1])); a = over.indexOf(true); b = over.lastIndexOf(true); if (a < 0) continue;
      const seg = (from, to) => { const pts = [shoreP(s.poly[from], s.poly[from - 1]), ...s.poly.slice(from, to + 1), shoreP(s.poly[to], s.poly[to + 1])].map(([x, y]) => [x * TP, y * TP]); if (pts[0][0] > pts[pts.length - 1][0]) pts.reverse();
        const col = []; for (let n = 1; n < pts.length; n++) { const [x0, y0] = pts[n - 1], [x1, y1] = pts[n]; for (let x = Math.ceil(x0 / 2) * 2; x < x1; x += 2) col.push([x, Math.round(y0 + (y1 - y0) * (x - x0) / Math.max(1, x1 - x0))]); } if (!col.length) return;
        const xa = col[0][0], wet = (x, y) => B.at(Math.floor(x / TP), Math.floor(y / TP)) === K.WATER;
        if (M.glass) {                                                                                                                        // СВІТЛОВИЙ МІСТОК: скляний настил, неонові борти, поплавці з вогнем
          A(c, .26); for (const [x, y] of col) R(c, x + 4, y + W / 2 + T0 + 4, 2, 6, '#04061a'); A(c, 1);
          for (const [x, y] of col) { if ((x - xa) % 66 !== 32) continue; for (const py of [y + W / 2 + T0 - 4, y - W / 2 - 5]) { R(c, x - 9, py + 2, 20, 9, M.side[1]); R(c, x - 11, py + 4, 24, 5, M.side[1]); R(c, x - 9, py + 2, 20, 3, M.side[0]); R(c, x - 3, py + 4, 8, 2, M.post); R(c, x - 1, py + 4, 4, 1, '#e8fcff'); R(c, x - 12, py + 10, 26, 1, '#bfeaff'); } }   // поплавці
          for (const [x, y] of col) { R(c, x, y + W / 2, 2, T0, M.side[0]); R(c, x, y + W / 2 + T0 - 2, 2, 2, M.side[1]); R(c, x, y + W / 2 + 1, 2, 1, M.post); }
          for (const [x, y] of col) { const n = Math.floor((x - xa) / M.step), u = (x - xa) % M.step; A(c, .8); R(c, x, y - W / 2, 2, W, M.deck[n % 2]); A(c, 1);
            if (u === 0) { A(c, .7); R(c, x, y - W / 2 + 4, 1, W - 8, M.seam); A(c, 1); } else if (u === 2) { A(c, .35); R(c, x, y - W / 2 + 4, 1, W - 8, M.hi); A(c, 1); }
            if (u >= 8 && u < 14) { A(c, .3); R(c, x, y - W / 2 + 8 + (u - 8) * 3, 2, 5, '#e8fcff'); A(c, 1); }                                                    // відблиск на склі навскіс
            R(c, x, y - W / 2, 2, 3, M.rail); R(c, x, y - W / 2 + 3, 2, 1, '#ffd4ec'); R(c, x, y + W / 2 - 4, 2, 3, M.post); R(c, x, y + W / 2 - 5, 2, 1, '#c8f8ff'); R(c, x, y + W / 2 - 1, 2, 1, M.side[1]); }   // неон: позаду рожевий, спереду блакитний
          for (const [x, y] of col) { const ry = y - W / 2 - 11; A(c, .85); R(c, x, ry, 2, 2, M.rail); A(c, .25); R(c, x, ry + 2, 2, 9, M.rail); A(c, 1); if ((x - xa) % 44 === 0) { R(c, x - 1, ry - 3, 4, 14, M.side[0]); R(c, x, ry - 5, 2, 3, '#ffd4ec'); } }   // задній борт — світлова завіса
          return; }
        if (M.log) {                                                                                                                          // МІСТОК ІЗ КОЛОД: кругляки впоперек, мох, мотузяні поручні
          A(c, .32); for (const [x, y] of col) R(c, x + 4, y + W / 2 + T0 + 3, 2, 7, '#04061a'); A(c, 1);
          for (const [x, y] of col) { if ((x - xa) % 50 !== 24) continue; for (const py of [y + W / 2 + T0 - 2, y - W / 2 - 2]) { if (!wet(x, py + 12)) continue; R(c, x - 5, py - 4, 11, 22, M.side[1]); R(c, x - 5, py - 4, 4, 22, M.side[0]); R(c, x - 5, py - 6, 11, 3, M.hi); R(c, x - 7, py + 17, 15, 2, '#bfeaff'); } }   // палі-стовбури
          for (const [x, y] of col) { const n = Math.floor((x - xa) / M.step), u = (x - xa) % M.step, v = hh(n, s.n + 3), w2 = W + Math.round(v * 8) - 4, top = y - W / 2 - Math.round(hh(n, 9) * 4);
            R(c, x, top, 2, w2, M.deck[n % 2]); if (u === 0) R(c, x, top, 1, w2, M.seam); else if (u === 2) R(c, x, top, 2, w2, M.hi); else if (u === 8) R(c, x, top, 1, w2, M.side[0]);
            if (v > .45 && u >= 2 && u < 8) R(c, x, top + 6 + hh(n, 4) * (w2 - 22), 2, 6 + hh(n, 6) * 8, v > .8 ? '#5ab85a' : '#3f8a3a');                           // мох на колодах
            if (v < .2 && u === 4) R(c, x, top + 10 + hh(n, 7) * (w2 - 24), 2, 2, M.seam);                                                                    // сучок
            R(c, x, top + w2, 2, 7, u < 2 || u >= 8 ? '#8a6a48' : '#c8a070'); if (u === 4) R(c, x, top + w2 + 2, 2, 3, '#8a6a48'); R(c, x, top + w2 + 7, 2, 2, M.side[1]); }   // торці колод спереду — світлі зрізи з серцевиною
          for (const [x, y] of col) { const u = (x - xa) % 40, ry = y - W / 2 - 16 + Math.round(5 * Math.sin(Math.PI * u / 40)); R(c, x, ry, 2, 2, M.rail); R(c, x, ry + 2, 2, 1, '#8a7650'); if (u === 0) { R(c, x - 2, y - W / 2 - 22, 6, 24, M.post); R(c, x - 2, y - W / 2 - 22, 2, 24, M.hi); R(c, x - 3, y - W / 2 - 24, 8, 3, M.hi); } }   // мотузка провисає між стовпцями
          return; }
        A(c, .32); for (const [x, y] of col) R(c, x + 4, y + W / 2 + T0 + 3, 2, 7, '#04061a'); A(c, 1);                                                              // тінь на воді
        for (const [x, y] of col) { if ((x - xa) % 56 !== 28) continue; for (const py of [y + W / 2 + T0 - 2, y - W / 2 - 2]) { if (!wet(x, py + 12)) continue; R(c, x - 4, py, 9, 16, M.side[1]); R(c, x - 4, py, 3, 16, M.side[0]); R(c, x - 6, py + 15, 13, 2, '#bfeaff'); R(c, x - 4, py + 17, 9, 1, '#7fdcff'); } }   // палі у воді, довкола — піна
        for (const [x, y] of col) { R(c, x, y + W / 2, 2, T0, M.side[0]); R(c, x, y + W / 2 + T0 - 3, 2, 3, M.side[1]); if ((x - xa) % 28 === 0) R(c, x, y + W / 2 + 1, 2, T0 - 1, M.side[1]); }     // бічна грань під настилом
        for (const [x, y] of col) { const n = Math.floor((x - xa) / M.step); R(c, x, y - W / 2, 2, W, M.deck[n % 2]); if ((x - xa) % M.step === 0) R(c, x, y - W / 2, 1, W, M.seam); else if ((x - xa) % M.step === 2) R(c, x, y - W / 2, 1, W, M.hi);
          if (hh(n, s.n) > .7 && (x - xa) % M.step === 4) R(c, x, y - W / 2 + 6 + hh(n, 5) * (W - 16), 2, 1, M.seam);                                               // цвях чи сучок
          R(c, x, y - W / 2, 2, 2, M.seam); R(c, x, y + W / 2 - 4, 2, 4, M.hi); R(c, x, y + W / 2 - 1, 2, 1, M.seam); }                                               // настил упоперек ходу; спереду — низький борт
        for (const [x, y] of col) { const ry = y - W / 2 - 13; R(c, x, ry, 2, 2, M.rail); R(c, x, ry + 2, 2, 1, M.post); R(c, x, ry + 7, 2, 1, M.post); if ((x - xa) % 28 === 0) { R(c, x - 1, ry - 2, 4, 15, M.post); R(c, x - 1, ry - 2, 1, 15, M.rail); R(c, x - 2, ry - 4, 6, 2, M.rail); } } };
      let from = -1; for (let n = a; n <= b + 1; n++) { if (over[n] && from < 0) from = n; if ((!over[n] || n > b) && from >= 0) { seg(from, n - 1); from = -1; } } }
  }
  /** Підйом настилу Місячного мосту над берегом у точці x (одиниці): дуга завдовжки 10 клітинок посеред річки. */
  /* де стоїть міст — береться зі стежки 'moon' (її друга точка — лівий край дуги), а не з чисел: сад може рости */
  const moonAt = () => { const m = B.strokes.find(q => q.id === 'moon'); return m ? m.pts[1] : [25, 55]; };
  const rise = x => { const u = (x / B.T - moonAt()[0]) / 10; return u <= 0 || u >= 1 ? 0 : 20 * Math.sin(Math.PI * u); };
  /** МІСЯЧНИЙ МІСТ — ГОЛОГРАФІЧНИЙ, У КИТАЙСЬКОМУ СТИЛІ (власник 28.12: «зроби цей міст повністю футуристичним, голографічним… і в китайському
   *  стилі хай так і буде»). Силует — китайський арковий міст із круглим «місячним» вічком і альтанкою, але зі світла: настил — напівпрозоре
   *  блакитне скло (крізь нього видно воду) з рожевою доріжкою-меандром; бік — темна глянцева арка з неоновим кільцем довкола вічка; поручні —
   *  світлові нитки з китайською решіткою; по кутах — темні тумби з голограмами ліхтарів. Задній поручень і тумби тут, передній — спрайт
   *  moonrail (персонаж іде за ним), альтанка — спрайт pavilion; хвиля світла по настилу — garden/bio_scene.js (live), геометрія — moonBox. */
  const MOON = { cy: '#3be8ff', cyL: '#c8f8ff', cyD: '#1a8fb0', pk: '#ff86c4', pkL: '#ffd0ea', vi: '#b48cff', fr: '#17142e', fr2: '#2a2c44', fr3: '#5c6178' };
  const moonBox = () => ({ x0: moonAt()[0] * TP, w: 10 * TP, y0: Math.round((moonAt()[1] - 1.3) * TP), h: Math.round(2.6 * TP) });
  /* один стовпчик (2 пікселі) світлового поручня: y — верх поручня, настил на 16 нижче. Решітка — китайський «меандр». */
  function moonRail(c, X, y, i, noPost) { const M = MOON, k = i % 16;
    A(c, .22); R(c, X, y - 2, 2, 18, M.cy); A(c, .8); if (k === 0 || k === 8) R(c, X, y + 3, 2, 11, M.cy); if (k < 8) R(c, X, y + 6, 2, 1, M.cyL); else R(c, X, y + 10, 2, 1, M.cyL);
    A(c, 1); R(c, X, y, 2, 2, M.cyL); R(c, X, y + 2, 2, 1, M.cy); A(c, .9); R(c, X, y + 14, 2, 1, M.pk); A(c, 1);
    if (i % 40 === 20 && !noPost) { R(c, X - 1, y - 4, 4, 20, M.fr); R(c, X, y - 4, 1, 20, M.fr3); R(c, X - 1, y + 6, 4, 1, M.cy); A(c, .35); R(c, X - 4, y - 13, 10, 10, M.pk); A(c, 1); R(c, X - 2, y - 11, 6, 7, M.pk); R(c, X - 1, y - 10, 4, 5, M.pkL); R(c, X, y - 9, 2, 3, '#ffffff'); R(c, X - 3, y - 12, 8, 1, M.cyL); R(c, X - 3, y - 4, 8, 1, M.cyL); R(c, X, y - 15, 2, 3, M.cyL); } }   /* стовпчик із ліхтариком-голограмою */
  /** СТОВП АЛЬТАНКИ — ЧАСТИНА ПОРУЧНЯ (власник 29.12: «зроби стовпці прикольні»; «стовпці мають входити в перила і починатися з краю моста…
   *  об'єднай стовпці з перилами, і спереду, і ззаду»). Стоїть на самому краї настилу в лінії поручня — на місці його стовпчика (MCOL — відстань
   *  від середини мосту): поручень входить просто в базу. Задні стовпи малює moonDeck (у задньому поручні), передні — спрайт moonrail (у передньому).
   *  Східчаста темна база з неоновим кільцем, колона зі світла, рожева стрічка-спіраль, кільця-перехвати, нагорі — кронштейн із трьох полиць.
   *  m — вісь стовпа, y1 — низ бази, y0 — верх. */
  const MCOL = 60, MCOLH = 118;
  function moonCol(c, m, y1, y0, a) { const M = MOON;
        A(c, .2 * a); R(c, m - 8, y0, 16, y1 - y0 - 6, M.cy); A(c, .9 * a); R(c, m - 4, y0, 8, y1 - y0 - 6, M.cyD); R(c, m - 3, y0, 6, y1 - y0 - 6, M.cy); A(c, a); R(c, m - 1, y0, 2, y1 - y0 - 6, '#ffffff'); R(c, m - 3, y0, 1, y1 - y0 - 6, M.cyL);
        for (let y = y0 + 10; y < y1 - 12; y += 2) { const ph = (y - y0) * .26, sx = Math.round(Math.sin(ph) * 5), fr = Math.cos(ph) > 0; if (!fr) continue; A(c, a); R(c, m + sx - 2, y, 4, 2, M.pk); R(c, m + sx - 1, y, 2, 2, M.pkL); }
        A(c, a); for (let y = y0 + 30; y < y1 - 22; y += 30) { R(c, m - 5, y, 10, 2, M.cyL); R(c, m - 4, y + 2, 8, 1, M.pk); }
        R(c, m - 5, y0 + 8, 10, 2, M.cyL); R(c, m - 8, y0 + 4, 16, 2, M.cy); R(c, m - 11, y0, 22, 2, M.cyL); R(c, m - 12, y0 + 1, 2, 3, M.pk); R(c, m + 10, y0 + 1, 2, 3, M.pk); R(c, m - 9, y0 + 5, 2, 2, M.pkL); R(c, m + 7, y0 + 5, 2, 2, M.pkL);
        A(c, 1); R(c, m - 9, y1 - 4, 18, 5, M.fr); R(c, m - 9, y1 - 4, 18, 1, M.fr3); R(c, m - 7, y1 - 9, 14, 5, M.fr2); R(c, m - 7, y1 - 9, 14, 1, M.fr3); R(c, m - 5, y1 - 13, 10, 4, M.fr); R(c, m - 5, y1 - 13, 10, 1, M.fr3);
        R(c, m - 6, y1 - 6, 12, 2, M.cy); R(c, m - 2, y1 - 6, 4, 2, M.cyL); R(c, m - 8, y1 - 2, 2, 1, M.pk); R(c, m + 6, y1 - 2, 2, 1, M.pk); A(c, .25 * a); R(c, m - 11, y1 + 1, 22, 2, M.cy); A(c, 1); }
  /* темна тумба-проектор із голограмою ліхтаря над нею; yb — низ тумби */
  function moonPost(c, x, yb) { const M = MOON; A(c, .3); R(c, x + 2, yb, 14, 3, '#04061a'); A(c, 1); R(c, x - 1, yb - 3, 14, 3, M.fr); R(c, x, yb - 14, 12, 12, M.fr2); R(c, x, yb - 14, 12, 1, M.fr3); R(c, x, yb - 14, 1, 12, M.fr3); R(c, x + 9, yb - 12, 3, 10, M.fr);
    R(c, x + 2, yb - 9, 8, 2, M.cy); R(c, x + 3, yb - 15, 6, 1, M.cyL);
    A(c, .25); R(c, x + 1, yb - 34, 10, 19, M.pk); A(c, .55); R(c, x + 2, yb - 31, 8, 12, M.pk); A(c, 1); R(c, x + 4, yb - 29, 4, 8, M.pkL); R(c, x + 5, yb - 28, 2, 6, '#ffffff');
    R(c, x, yb - 33, 12, 1, M.cyL); R(c, x - 2, yb - 32, 2, 1, M.cyL); R(c, x + 12, yb - 32, 2, 1, M.cyL); R(c, x + 2, yb - 18, 8, 1, M.cyL); R(c, x + 5, yb - 36, 2, 3, M.cyL); }
  function moonDeck(c) {
    const M = MOON, { x0, w, y0, h } = moonBox(), wl = y0 + h + 10, Hc = Math.round(rise((x0 + w / 2) / S) * S) - 4;
    const r0 = Math.round(h * .4), r1 = Math.round(h * .6);
    for (let i = 0; i < w; i += 2) { const X = x0 + i, u = i / w, up = Math.round(rise(X / S) * S), y = y0 - up, fb = y + h, e = (u - .5) / .3, oh = Math.abs(e) < 1 ? Math.round(Hc * Math.sqrt(1 - e * e)) : 0;
      /* смуги тіні й відсвіту на воді під мостом немає (власник 29.12: «ту полоску під голографічним мостом треба прибрати») */
      R(c, X, fb, 2, wl - fb - oh, M.fr); if (wl - fb - oh > 8) { R(c, X, fb + 6, 2, wl - fb - oh - 6, M.fr2); if (i % 20 === 0) R(c, X, fb + 6, 1, wl - fb - oh - 6, M.fr); if (wl - fb - oh > 18) { const k = i % 20; A(c, .7); if (k === 6 || k === 14) R(c, X, fb + 9, 2, 8, M.cy); else if (k > 6 && k < 14) { R(c, X, fb + 9, 2, 1, M.cy); R(c, X, fb + 16, 2, 1, M.cy); if (k === 10) R(c, X, fb + 12, 2, 2, M.pkL); } } else { A(c, .5); if (i % 20 === 10) R(c, X, fb + 9, 2, 2, M.vi); } A(c, 1); }   /* бік: темна глянцева арка */
      if (oh > 1) { A(c, .14); R(c, X, wl - oh - 11, 2, 18, M.cy); A(c, .3); R(c, X, wl - oh - 6, 2, 9, M.cy); A(c, 1); R(c, X, wl - oh - 3, 2, 3, M.cyL); R(c, X, wl - oh - 5, 2, 2, M.pk); for (let yy = 0; yy < oh; yy += 2) { const f = 1 - yy / oh; A(c, .34 * f * f); R(c, X, wl - oh + yy, 2, 2, '#0b1d48'); } A(c, 1); }   /* тінь під аркою тане донизу — рівної межі на воді немає */   /* вічко: неонове «місячне» кільце, під мостом — вода в тіні */
      A(c, .5); R(c, X, y, 2, h, '#58d8ff'); A(c, .16); R(c, X, y, 2, h, '#ffffff');                                               /* настил: напівпрозоре скло */
      A(c, .75); if (i % 14 === 0) R(c, X, y, 2, h, M.cyL); else if (i % 14 === 6 && (i / 14 | 0) % 2) { R(c, X, y + 6, 2, 3, M.cyL); R(c, X, y + h - 10, 2, 3, M.cyL); }   /* сходинки-ребра світла */
      A(c, .5); R(c, X, y + r0, 2, r1 - r0, M.pk); A(c, 1); R(c, X, y + r0, 2, 1, M.pkL); R(c, X, y + r1 - 1, 2, 1, M.pkL);            /* рожева доріжка з меандром */
      { const k = i % 16, m0 = y + r0 + 4, mh = r1 - r0 - 8; if (k === 2 || k === 12) R(c, X, m0, 2, mh, M.pkL); else if (k > 2 && k < 12) { R(c, X, m0, 2, 1, M.pkL); if (k > 5) R(c, X, m0 + mh - 1, 2, 1, M.pkL); if (k === 6) R(c, X, m0 + 3, 2, mh - 3, M.pkL); } }
      A(c, .55); R(c, X, y + 5, 2, 1, M.cyL); R(c, X, fb - 7, 2, 1, M.cyL); if (i % 14 === 6) { R(c, X, y + 8, 2, r0 - 12, '#ffffff'); R(c, X, y + r1 + 4, 2, h - r1 - 12, '#ffffff'); } A(c, 1);   /* внутрішні бордюри й світлі ребра сходинок */
      R(c, X, y, 2, 2, M.cyL); R(c, X, fb - 2, 2, 2, M.cyL); R(c, X, fb, 2, 2, M.cy); A(c, .9); R(c, X, fb + 3, 2, 1, M.pk); A(c, .35); R(c, X, fb + 4, 2, 2, M.cy); A(c, 1);   /* неонові краї настилу */
      moonRail(c, X, y - 16, i, Math.abs(Math.abs(i - w / 2) - MCOL) < 2); }
    for (const px of [x0 + Math.round(w * .2) - 14, x0 + Math.round(w * .8) + 2]) { R(c, px, wl - 8, 12, 8, M.fr); R(c, px, wl - 8, 12, 1, M.fr3); R(c, px + 2, wl - 5, 8, 2, M.cy); }   /* підпори вічка у воді */
    moonPost(c, x0 + 2, y0 + 2); moonPost(c, x0 + w - 14, y0 + 2);
    for (const sg of [-1, 1]) { const X = x0 + w / 2 + sg * MCOL, yb = y0 - Math.round(rise(X / S) * S) + 2; moonCol(c, X, yb, yb - MCOLH, .85); }   /* задні стовпи альтанки — у задньому поручні, на краї настилу */
  }
  /** ГОРЩИК ЕКСПОНАТА — У КОЖНІЙ ЗОНІ СВІЙ (власник 28.12: «горщики — свої в кожній зоні… все має бути різне на кожній із зон»).
   *  Спільне в усіх — технічна основа: темний цоколь у світінні кольору сектора, неонова смуга, три вогники стану (це одна система
   *  догляду). Корпус і борт — із матеріалу своєї зони (POTS): гриби — кільце замшілої колоди; коренеплоди — дощатий ящик з окуттям;
   *  зернові — плетений із соломи кіш; зелень — біла кераміка із зеленим орнаментом; плодові овочі — теракота; сад — дубова діжка
   *  з обручами; сухий клімат — різьблений пісковик; тропіки — бамбук, перев'язаний мотузкою. */
  const POTS = {
    mush:     { rim: ['#2a1c14', '#8a6a48', '#5a4030'], body: '#5a4030', pat(c, x, y, w, h, v, arc) { for (let i = x; i < x + w; i += 5) { R(c, i, y, 1, h, '#33221a'); R(c, i + 2, y, 1, h, '#7a5a40'); } for (let n = 0; n < 9; n++) R(c, x + hh(n, v + 2) * w, y + 4 + hh(n, v + 3) * (h - 8), 5 + hh(n, 4) * 8, 3, n % 2 ? '#3f8a3a' : '#5ab85a'); for (const u of [.3, .68]) { const mx = x + w * u, my = y + h - 13; R(c, mx + 2, my + 2, 1, 4, '#c8f8e8'); R(c, mx, my, 5, 2, '#58e8c0'); R(c, mx + 1, my - 1, 3, 1, '#b8fff0'); } } },
    roots:    { rim: ['#3a2a20', '#b08a5c', '#7a5a3c'], body: '#946e48', pat(c, x, y, w, h, v, arc) { for (const d of [5, 11]) arc(d, 1, '#5a4030'); for (const d of [6, 12]) arc(d, 1, '#b89468'); for (const u of [.2, .5, .8]) { R(c, x + w * u - 3, y, 6, h, '#4a4658'); R(c, x + w * u - 3, y, 2, h, '#7c7a8e'); for (let j = y + 4; j < y + h; j += 7) R(c, x + w * u, j, 1, 1, '#d0cada'); } } },
    grain:    { rim: ['#7a5a20', '#f0d890', '#c8a048'], body: '#d4b05a', pat(c, x, y, w, h) { for (let j = y, r = 0; j < y + h; j += 4, r++) for (let i = x + (r % 2 ? 4 : 0); i < x + w; i += 8) { R(c, i, j, 4, 3, '#a88432'); R(c, i, j, 4, 1, '#f4e0a0'); } } },
    greens:   { rim: ['#6c8a7c', '#ffffff', '#c8dcd4'], body: '#eef2f4', pat(c, x, y, w, h, v, arc) { A(c, .5); R(c, x + w * .62, y, w * .38, h, '#b8c8cc'); A(c, 1); arc(4, 2, '#2f8a52'); arc(13, 2, '#2f8a52'); arc(8, 1, '#9ad0b0'); arc(9, 1, '#9ad0b0'); } },
    fruitveg: { rim: ['#6a2e18', '#e89468', '#b85c34'], body: '#c8683c', pat(c, x, y, w, h, v, arc) { A(c, .5); R(c, x + w * .16, y, w * .14, h, '#f0a880'); A(c, 1); A(c, .45); R(c, x + w * .7, y, w * .3, h, '#8a3e20'); A(c, 1); arc(4, 3, '#a04e2a'); arc(6, 1, '#e89468'); for (let n = 0; n < 12; n++) R(c, x + hh(n, v + 5) * w, y + hh(n, v + 6) * h, 2, 1, '#a04e2a'); } },
    orchard:  { rim: ['#33221a', '#a07850', '#6e4c34'], body: '#7a5238', pat(c, x, y, w, h, v, arc) { for (let i = x + 4; i < x + w; i += 9) { R(c, i, y, 1, h, '#4a3020'); R(c, i + 1, y, 1, h, '#946a48'); } for (const d of [4, 12]) { arc(d, 3, '#5c5a6c'); arc(d - 1, 1, '#bcbaca'); } } },
    dry:      { rim: ['#6e5a38', '#f0dcae', '#c4a874'], body: '#d4b884', pat(c, x, y, w, h, v, arc) { A(c, .4); R(c, x + w * .68, y, w * .32, h, '#8a7044'); A(c, 1); arc(3, 1, '#8a7044'); arc(14, 1, '#8a7044'); for (let i = x + 3, k = 0; i < x + w; i += 6, k++) { const u = (i - x) / w, yy = y + (h - 25) + Math.sqrt(Math.max(0, 1 - Math.pow(u * 2 - 1, 2))) * 22 - 6; R(c, i, yy + (k % 2 ? 0 : 3), 3, 2, '#8a7044'); R(c, i + 3, yy + (k % 2 ? 3 : 0), 3, 2, '#8a7044'); } } },
    tropic:   { rim: ['#3a5a1e', '#d0e888', '#8ab04a'], body: '#8ab04a', pat(c, x, y, w, h, v, arc) { for (let i = x + 2, k = 0; i < x + w; i += 7, k++) { R(c, i, y, 1, h, '#4a7a2a'); R(c, i + 2, y, 2, h, '#c8e078'); for (let j = y + 3 + (k % 3) * 4; j < y + h; j += 12) { R(c, i + 1, j, 6, 1, '#4a7a2a'); R(c, i + 1, j + 1, 6, 1, '#d8f098'); } } arc(8, 3, '#d8c49a'); arc(10, 1, '#8a7650'); } },
  };
  function bed(c, b) {
    const F = 18, NC = B.sector(b.sec).col, PT = POTS[b.sec] || POTS.greens, cx = b.x * TP, cy = b.y * TP, rx = b.rx * TP - 3, ry = b.ry * TP - 3, el = (dx, dy, ax, ay) => { const p = new Path2D(); p.ellipse(cx + dx, cy + dy, ax, ay, 0, 0, Math.PI * 2); return p; };
    const arc = (d, lw, col) => { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.ellipse(cx, cy + d, rx, ry, 0, 0, Math.PI); c.stroke(); };           /* обруч чи пасок, що огинає корпус */
    if (b.soil === 'wild') { c.fillStyle = 'rgba(4,6,26,.35)'; c.fill(el(2, 5, rx + 2, ry)); c.fillStyle = '#16321e'; c.fill(el(0, 2, rx, ry - 2)); c.save(); c.clip(el(0, 2, rx, ry - 2)); for (let n = 0; n < rx * ry / 5; n++) R(c, cx - rx + hh(n, b.x) * rx * 2, cy - ry + hh(n, b.y + 2) * ry * 2, n % 3 ? 4 : 2, 2, ['#25602c', '#3f8a3a', '#1c4a24', '#5a3a20'][n % 4]); c.restore(); return; }   /* дикий гриб: без горщика — латка моху й лісової підстилки (власник 01.01) */
    c.fillStyle = 'rgba(4,6,26,.5)'; c.fill(el(4, F + 7, rx + 2, ry));                                       // тінь на землі
    c.globalAlpha = .28; c.fillStyle = NC; c.fill(el(0, F + 5, rx + 5, ry + 2)); c.globalAlpha = 1;            // світіння під горщиком
    c.fillStyle = '#15152a'; c.fill(el(0, F + 3, rx - 3, ry - 1));                                             // темний технічний цоколь
    c.fillStyle = PT.rim[0]; c.fill(el(0, F - 3, rx + 1, ry + 1)); c.fillStyle = PT.body; c.fill(el(0, F - 3, rx, ry));
    c.save(); c.clip(el(0, F - 3, rx, ry)); PT.pat(c, cx - rx, cy, rx * 2, ry + F - 3, b.x * 3.7 + b.y, arc); A(c, .35); R(c, cx - rx, cy + ry + F - 9, rx * 2, 6, '#04061a'); A(c, 1); c.restore();   // корпус із матеріалу зони, знизу тінь
    c.save(); c.clip(el(0, F + 3, rx - 3, ry - 1)); R(c, cx - rx, cy + ry + F - 2, rx * 2, 2, NC); c.restore();                                              // неонова смуга на цоколі
    for (let k = -1; k <= 1; k++) { R(c, cx + k * 6 - 1, cy + ry + F - 8, 3, 3, '#15152a'); R(c, cx + k * 6, cy + ry + F - 7, 1, 1, k ? '#7aff9a' : '#3be8ff'); }   // вогники стану
    c.fillStyle = PT.rim[0]; c.fill(el(0, 0, rx + 1, ry + 1)); c.fillStyle = PT.rim[1]; c.fill(el(0, 0, rx, ry));
    c.save(); c.clip(el(0, 0, rx, ry)); R(c, cx - rx, cy + ry * .3, rx * 2, ry, PT.rim[2]); c.restore();                                                     // борт: світлий зверху
    c.fillStyle = '#15152a'; c.fill(el(0, 1, rx - 4, ry - 3));
    const q = el(0, 1, rx - 5, ry - 4); c.save(); c.clip(q); (SOIL[b.soil] || SOIL.earth)(c, Math.floor(cx - rx), Math.floor(cy - ry), Math.ceil(rx * 2), Math.ceil(ry * 2)); R(c, cx - rx, cy - ry, rx * 2, 6, 'rgba(4,6,26,.4)'); c.restore();
    if (DRIP[b.sec]) { const rx = b.rx * TP + 2, ry = b.ry * TP + 2, cx = b.x * TP, cy = b.y * TP + 4; for (let a = .12; a <= .88; a += .012) R(c, cx + Math.cos(a * Math.PI) * rx, cy + Math.sin(a * Math.PI) * ry, 2, 2, '#0a0a14'); for (const a of EMIT) { const x = cx + Math.cos(a * Math.PI) * rx, y = cy + Math.sin(a * Math.PI) * ry; R(c, x - 1, y - 1, 4, 4, '#2a8aa8'); R(c, x - 1, y - 1, 2, 1, '#8aeaff'); } }   // крапельна трубка довкола ложа з крапельницями
  }
  /** Основа скляного купола на землі: кільце фундаменту й підсвічена підлога (сам купол — спрайти dome-back і dome-front). */
  function domeBase(c, d) {
    const cx = d.cx * TP, cy = d.cy * TP, rx = d.rx * TP, ry = d.ry * TP, el = (ax, ay) => { const p = new Path2D(); p.ellipse(cx, cy, ax, ay, 0, 0, Math.PI * 2); return p; };
    if (d.open) return domeFloor(c, d, cx, cy, rx, ry);
    c.fillStyle = '#17142e'; c.fill(el(rx + 4, ry + 4)); c.fillStyle = '#4a4686'; c.fill(el(rx + 1, ry + 1)); c.fillStyle = d.sec === 'dry' ? '#6a5a40' : d.sec === 'mush' ? '#141a30' : '#0c2e22'; c.fill(el(rx - 6, ry - 5));
    c.save(); c.clip(el(rx - 6, ry - 5)); const g = GR[B.sector(d.sec).n]; for (let n = 0; n < 160; n++) R(c, cx - rx + hh(n, d.cx) * rx * 2, cy - ry + hh(n, d.cy + 3) * ry * 2, n % 2 ? 5 : 3, 2, g[1 + n % 4]); c.restore();
    A(c, .7); c.lineWidth = 2; c.strokeStyle = d.col; c.setLineDash([8, 6]); c.stroke(el(rx - 3, ry - 2)); c.setLineDash([]); A(c, 1);
  }

  /** ВІДКРИТИЙ КУПОЛ ГРИБІВ — ОСНОВА (власник 02.01: «пропрацювати куполку, бо вона не дороблена»). Усе, що лежить на землі:
   *  литий цоколь-кільце з болтами й неоновою ниткою; підлоги немає — усередині та сама трава, що в усій зоні (власник 02.01); лінійна
   *  решітка стоку впоперек купола між рядами лож (конденсат і туман мають кудись стікати); тьмяне синє світло (грибам сонце не потрібне);
   *  по передньому, відкритому боці цоколя — сопла повітряної завіси (сам потік малює сцена: bio_scene.js, care). */
  function domeFloor(c, d, cx, cy, rx, ry) {
    const el = (ax, ay, dy = 0) => { const p = new Path2D(); p.ellipse(cx, cy + dy, ax, ay, 0, 0, Math.PI * 2); return p; }, col = d.col;
    /* ПІДЛОГИ НЕМАЄ (власник 02.01: «має бути така трава, як у цій зоні»): усередині купола — та сама земля з травою, що й довкола; цоколь
     * малюється кільцем із діркою, тож намальована раніше земля зони лишається видною. */
    const ring = (ax, ay, dy, col, al = 1) => { const p = new Path2D(); p.ellipse(cx, cy + dy, ax, ay, 0, 0, Math.PI * 2); p.ellipse(cx, cy + 2, rx - 4, ry - 3, 0, 0, Math.PI * 2); A(c, al); c.fillStyle = col; c.fill(p, 'evenodd'); A(c, 1); };
    ring(rx + 11, ry + 9, 7, '#04061a', .45);                                                                               // тінь цоколя на землі
    ring(rx + 8, ry + 7, 5, '#14122a'); ring(rx + 8, ry + 7, 2, '#2a2748');                                                  // бік цоколя (видно спереду)
    ring(rx + 8, ry + 7, 0, '#4a4686'); ring(rx + 6, ry + 5, -1, '#6a65a8'); ring(rx + 3, ry + 3, 0, '#4a4686');             // верх цоколя: світла фаска ззовні
    ring(rx - 1, ry - 1, 1, '#17142e');                                                                                     // внутрішня стінка цоколя
    c.save(); c.clip(el(rx - 4, ry - 3, 2)); A(c, .3); c.lineWidth = 8; c.strokeStyle = '#04061a'; c.beginPath(); c.ellipse(cx, cy + 2, rx - 4, ry - 3, 0, 0, Math.PI * 2); c.stroke(); A(c, 1); c.restore();   // легка тінь цоколя на траві всередині
    const inb = B.beds.filter(b => b.sec === d.sec && Math.pow((b.x - d.cx) / d.rx, 2) + Math.pow((b.y - d.cy) / d.ry, 2) < 1), ys = [...new Set(inb.map(b => b.y))].sort((a, b) => a - b);
    for (let n = 1; n < ys.length; n++) { const y = Math.round(((ys[n - 1] + ys[n]) / 2 + .32) * TP), hw = (rx - 6) * Math.sqrt(Math.max(0, 1 - Math.pow((y - cy - 2) / (ry - 6), 2)));   // лінійний стік між рядами лож
      R(c, cx - hw, y - 4, hw * 2, 8, '#070a1a'); R(c, cx - hw, y - 4, hw * 2, 1, '#3a4478'); R(c, cx - hw, y + 3, hw * 2, 1, '#1c2448'); for (let x = cx - hw + 3; x < cx + hw - 3; x += 5) R(c, x, y - 2, 2, 4, '#2c3560');
      for (let x = cx - hw + 30; x < cx + hw - 20; x += 64) { R(c, x, y - 1, 3, 2, col); } }
    A(c, .9); c.lineWidth = 1.5; c.strokeStyle = col; c.stroke(el(rx + 1, ry + 1)); A(c, 1);                                  // неонова нитка по цоколю
    for (let n = 0; n < 28; n++) { const a = n / 28 * 6.283 + .11; R(c, cx + Math.cos(a) * (rx + 6) - 1, cy - 1 + Math.sin(a) * (ry + 5) - 1, 3, 3, '#17142e'); R(c, cx + Math.cos(a) * (rx + 6) - 1, cy - 1 + Math.sin(a) * (ry + 5) - 1, 2, 1, '#a8a4e0'); }   // болти цоколя
    for (const a of domeJets(d)) { const x = cx + Math.cos(a) * (rx + 5), y = cy + Math.sin(a) * (ry + 4); R(c, x - 4, y - 2, 8, 5, '#15152a'); R(c, x - 3, y - 2, 6, 1, '#6a65a8'); R(c, x - 2, y, 4, 1, '#8aeaff'); }   // сопла повітряної завіси
  }
  /** Кути сопел повітряної завіси на передньому боці цоколя відкритого купола (ті самі місця бере сцена для потоку). */
  function domeJets(d) { const o = []; for (let n = 0; n < 23; n++) o.push(Math.PI * (.05 + .9 * n / 22)); return o; }
  /** КОМУНІКАЦІЇ ВІДКРИТОГО КУПОЛА (02.01, крок 2: «подумати, які потрібні комунікації»). Труб на землі немає: вода для туману йде тонкою
   *  лінією в ребрах каркаса, повітря виходить через верхівку. Тут — де що висить (одиниці спрайтів світу), щоб і малюнок купола, і живі
   *  ефекти сцени (bio_scene.js, care), і тап по речі брали ТІ САМІ місця:
   *    noz  — 8 форсунок туману на ребрах (на всіх п'яти — нижче середнього пояса, на трьох — ще й під верхнім);
   *    fan  — центр вентилятора витяжки на верхівці арки; led — вогник стану касети фільтра під нею. */
  const DOME_F = [30, 60, 90, 120, 150].map(v => v * Math.PI / 180);
  function domeGear(d) {
    const rx = d.rx * TP, ry = d.ry * TP, Hd = (d.h || 4.3) * TP, X = d.cx * TP, Y = d.cy * TP, noz = [];
    const P = (f, h) => { const q = Math.sqrt(Math.max(0, 1 - h * h)); return [X + rx * q * Math.cos(f), Y - Hd * h - ry * q * Math.sin(f)]; };
    DOME_F.forEach((f, i) => { noz.push(P(f, .53)); if (i % 2 === 0) noz.push(P(f, .8)); });
    return { noz, fan: [X, Y - Hd - 1], led: [X + 13, Y - Hd + 8] };
  }
  /** Витяжка з фільтром на верхівці купола: дашок у китайському дусі (як був), під ним корпус із жалюзі та вікном вентилятора (лопаті крутить
   *  сцена), нижче — касета фільтра спор зі складками. (ax, ay) — верхівка арки. */
  function ventArt(c, ax, ay) {
    roof(c, ax, ay - 25, 54, 16, '#4a2468', '#6a3690');
    R(c, ax - 17, ay - 6, 34, 12, '#17142e'); R(c, ax - 16, ay - 6, 32, 11, '#3a3868'); R(c, ax - 16, ay - 6, 32, 1, '#8480c4'); R(c, ax - 16, ay + 4, 32, 1, '#24214a');
    for (const sx of [-14, 8]) for (let j = 0; j < 3; j++) { R(c, ax + sx, ay - 4 + j * 3, 6, 1, '#14122a'); R(c, ax + sx, ay - 3 + j * 3, 6, 1, '#6a65a8'); }   // жалюзі обабіч
    R(c, ax - 6, ay - 5, 12, 9, '#6a65a8'); R(c, ax - 5, ay - 4, 10, 7, '#0a0920'); for (const [x, y] of [[-5, -4], [4, -4], [-5, 2], [4, 2]]) R(c, ax + x, ay + y, 1, 1, '#6a65a8');   // кругле вікно вентилятора
    R(c, ax - 18, ay + 6, 36, 7, '#17142e'); R(c, ax - 17, ay + 7, 34, 5, '#d8d4f0'); for (let x = -16; x < 12; x += 3) R(c, ax + x, ay + 7, 1, 5, '#8480c4'); R(c, ax - 17, ay + 11, 34, 1, '#a8a4d0');   // касета фільтра: білі складки
    R(c, ax + 11, ay + 7, 6, 5, '#24214a'); R(c, ax + 13, ay + 8, 2, 2, '#7aff9a');                                                                    // вогник стану фільтра (живий — у сцені)
  }

  // ---------- магістралі систем ----------
  /** КОМУНІКАЦІЇ (етап 6 запуску графіки): труби води й кабелі живлення — помітні споруди, а не тонкі лінії. Магістраль —
   *  товста труба на низьких опорах із фланцями; відвід до сектора — тонша труба, що над струмком іде естакадою на палях.
   *  Малюється після стін і води, але до бруківки: під алеєю труба ховається в землю й виходить з іншого боку.
   *  НА ПІДПІРНИХ СТІНАХ ТРУБ НЕМАЄ (власник 27.12): перед краєм тераси труба пірнає в бетонний колодязь і виходить із
   *  такого самого на нижній терасі (B.pipeHidden — те саме правило для вогників у сцені). */
  const DRIP = { roots: 1, greens: 1, fruitveg: 1 }, EMIT = [.2, .35, .5, .65, .8];
  const PIPE = { water: ['#2a8aa8', '#8aeaff', '#0c3a4c'], power: ['#9a3ab0', '#ffb0f0', '#34123f'] };
  function pipesAll(c) {
    if (B.PIPES === false) return;   /* власник 28.12: труби поки прибрано повністю */
    for (const p of B.pipes) { const [col, hi, lo] = PIPE[p.sys], th = p.sec ? 6 : 10, pts = p.poly.map(([x, y]) => [x * TP, y * TP]); let acc = 0, sup = 0, hid = null;
      const well = (x, y) => { R(c, x - th / 2 - 6, y - 5, th + 12, 11, '#17142e'); R(c, x - th / 2 - 5, y - 4, th + 10, 8, '#3a3670'); R(c, x - th / 2 - 5, y - 4, th + 10, 1, '#6d68b2'); R(c, x - th / 2 - 5, y + 3, th + 10, 1, '#24214a'); R(c, x - th / 2 - 2, y - 2, th + 4, 5, '#06081c'); R(c, x - th / 2 - 1, y - 2, th + 2, 1, lo); };   // колодязь: бетонне кільце й темний отвір
      for (let n = 1; n < pts.length; n++) { const [x0, y0] = pts[n - 1], [x1, y1] = pts[n], L = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 2)), horiz = Math.abs(x1 - x0) > Math.abs(y1 - y0);
        for (let i = 0; i < L; i++) { const x = Math.round(x0 + (x1 - x0) * i / L), y = Math.round(y0 + (y1 - y0) * i / L), wet = B.at(Math.floor(x / TP), Math.floor(y / TP)) === K.WATER, h2 = B.pipeHidden(x / TP, y / TP, !p.sec); if (hid !== null && h2 !== hid) well(x, y); hid = h2; if (h2) continue; acc += 2; sup += 2;
          if (sup >= (wet ? 30 : 44)) { sup = 0; if (horiz) { R(c, x - 2, y + th / 2, 5, wet ? 16 : 7, '#1a1838'); R(c, x - 2, y + th / 2, 2, wet ? 16 : 7, '#4a4686'); if (wet) R(c, x - 4, y + th / 2 + 15, 9, 2, '#bfeaff'); else R(c, x - 4, y + th / 2 + 6, 9, 2, '#1a1838'); } else { R(c, x - th / 2 - 3, y - 2, th + 6, 5, '#1a1838'); R(c, x - th / 2 - 3, y - 2, th + 6, 2, '#4a4686'); } }   // опори; над водою — палі естакади
          if (horiz) { A(c, .3); R(c, x, y + th / 2 + 2, 2, 3, '#04061a'); A(c, 1); R(c, x, y - th / 2, 2, th, col); R(c, x, y - th / 2, 2, 2, hi); R(c, x, y + th / 2 - 2, 2, 2, lo); }
          else { A(c, .3); R(c, x + th / 2 + 1, y, 3, 2, '#04061a'); A(c, 1); R(c, x - th / 2, y, th, 2, col); R(c, x - th / 2, y, 2, 2, hi); R(c, x + th / 2 - 2, y, 2, 2, lo); }
          if (acc >= 38) { acc = 0; if (horiz) { R(c, x - 1, y - th / 2 - 2, 4, th + 4, hi); R(c, x + 2, y - th / 2 - 2, 1, th + 4, lo); } else { R(c, x - th / 2 - 2, y - 1, th + 4, 4, hi); R(c, x - th / 2 - 2, y + 2, th + 4, 1, lo); } } } } }   // фланці
  }
  function door(c, th) {
    const cx = th.c * TP, by = th.r * TP, w = 84, h = 60, x = cx - w / 2, y = by - h;
    R(c, x - 4, y - 6, w + 8, h + 6, '#17142e'); R(c, x, y, w, h, '#4c4888'); R(c, x, y, w, 3, '#8480c4'); R(c, x + 6, y + 8, w - 12, h - 8, '#0e0c22');
    R(c, cx - 1, y + 8, 2, h - 8, '#2a2750'); for (let j = 16; j < h - 6; j += 10) { R(c, x + 12, y + j, w / 2 - 18, 2, '#1c1a3c'); R(c, cx + 6, y + j, w / 2 - 18, 2, '#1c1a3c'); }
    A(c, .9); R(c, x + 6, y + 6, w - 12, 2, th.col); R(c, x + 4, y + 8, 2, h - 8, th.col); R(c, x + w - 6, y + 8, 2, h - 8, th.col); A(c, 1);
    R(c, cx - 14, y - 14, 28, 10, '#120f2c'); A(c, .9); R(c, cx - 12, y - 12, 24, 1, th.col); R(c, cx - 10, y - 9, 14, 2, th.col); A(c, 1);
    for (const d of [-1, 1]) { const wx = cx + d * 74 - 19, wy = y + 12; R(c, wx - 3, wy - 3, 44, 34, '#17142e'); R(c, wx, wy, 38, 28, th.id === 'vault' ? '#12344a' : '#3a1a40'); A(c, .5); R(c, wx, wy, 38, 28, th.col); A(c, 1);                    // освітлені вікна обабіч дверей: за склом видно стелажі
      for (const sy of [8, 17, 26]) { R(c, wx, wy + sy, 38, 2, '#17142e'); for (let k = 0; k < 6; k++) { const hgt = 4 + (k * 3 + sy) % 3; R(c, wx + 3 + k * 6, wy + sy - hgt, 4, hgt, th.id === 'vault' ? ['#e8dcb0', '#c8a868', '#f0f0e0'][(k + sy) % 3] : ['#7aff9a', '#b8fff0', '#ffd0f8'][(k + sy) % 3]); if (th.id !== 'vault') R(c, wx + 4 + k * 6, wy + sy - hgt - 1, 2, 1, '#ffffff'); } }
      R(c, wx + 18, wy, 2, 28, '#17142e'); A(c, .25); R(c, wx + 2, wy + 2, 8, 24, '#ffffff'); A(c, 1); R(c, wx - 3, wy + 28, 44, 3, '#8480c4'); }
  }
  function rim(c, col, row, x, y) {
    const j = row - B.RIM_Y;
    if (j === 0) { R(c, x, y, TP, TP, '#1e1c40'); R(c, x, y, TP, 4, '#4a4690'); R(c, x, y + 4, TP, 2, '#0e0c22'); A(c, .8); R(c, x, y + 12, TP, 2, '#3be8ff'); A(c, 1); if (col % 2) R(c, x + TP - 2, y + 6, 2, TP - 6, '#131129'); R(c, x + 6, y + 20, 3, 3, '#5a5596'); }
    else if (j === 1) { R(c, x, y, TP, TP, '#161434'); if (col % 2) R(c, x + TP - 2, y, 2, TP, '#0e0c22'); A(c, .35); R(c, x, y + 20, TP, 1, '#b48cff'); A(c, 1); }
    else if (j === 2) { R(c, x, y, TP, 14, '#100e28'); A(c, .5); R(c, x, y + 14, TP, 6, '#0a0920'); A(c, 1); }
  }
  /** НЕРУХОМЕ в прямокутнику клітинок c0..c1 × r0..r1 (усі форми світу; полотно саме відсікає зайве). */
  function paint(c, c0, r0, c1, r1) {
    c0 = Math.max(0, c0); r0 = Math.max(0, r0); c1 = Math.min(B.COLS - 1, c1); r1 = Math.min(B.ROWS - 1, r1);
    const X0 = c0 * TP, Y0 = r0 * TP, X1 = (c1 + 1) * TP, Y1 = (r1 + 1) * TP;
    if (r1 >= B.ROCK_Y && r0 < B.RIM_Y) { R(c, X0, Math.max(Y0, B.ROCK_Y * TP), X1 - X0, Math.min(Y1, B.RIM_Y * TP) - Math.max(Y0, B.ROCK_Y * TP), GR[0][0]);
      c.save(); c.beginPath(); c.rect(0, B.ROCK_Y * TP, B.W * S, (B.RIM_Y - B.ROCK_Y) * TP); c.clip();
      // КЛІМАТИЧНІ ЗОНИ (власник 27.12): уся половина тераси від краю світу до води — земля свого сектора, без спільної трави
      const half = (side, col, q) => { c.save(); c.beginPath(); c.rect(side ? B.W * S / 2 : 0, B.ROCK_Y * TP, B.W * S / 2, (B.RIM_Y - B.ROCK_Y) * TP); c.clip(); c.fillStyle = col; if (q) c.fill(q); else c.fillRect(X0, Y0, X1 - X0, Y1 - Y0); c.restore(); };
      half(0, GR[zpos(1)][0]); half(1, GR[zpos(2)][0]);
      B.edges.forEach((e, n) => { const q = new Path2D(); for (let x = -8; x <= B.W * S + 8; x += 8) q[x < 0 ? 'moveTo' : 'lineTo'](x, e.f(x / TP) * TP); q.lineTo(B.W * S + 8, B.RIM_Y * TP); q.lineTo(-8, B.RIM_Y * TP); q.closePath(); half(0, GR[zpos(3 + n * 2)][0], q); half(1, GR[zpos(4 + n * 2)][0], q); });
      for (let n = 0; n < 260; n++) { const x = hh(n, 201) * B.W * S, y = hh(n, 202) * B.H * S; if (x < X0 - 120 || x > X1 + 120 || y < Y0 - 80 || y > Y1 + 80) continue; c.fillStyle = n % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.09)'; c.beginPath(); c.ellipse(x, y, 50 + hh(n, 203) * 70, 26 + hh(n, 204) * 40, 0, 0, 6.3); c.fill(); }   // великі світліші й темніші плями — земля не однотонна (без кольору: лягають на будь-яку зону)
      c.restore();
      /* КРАЙ СКЕЛІ (власник 29.12: «зверху скали чомусь ґрунт нижньої зони… край — тільки цільна скала, а зверху вже інша зона»): клітинка, крізь яку
       * проходить край тераси, вся вкривається землею ВЕРХНЬОЇ зони — нижче від краю її однаково закриває скеля. Раніше така клітинка бралась за
       * нижню зону, і над скелею лишалась смужка чужого ґрунту. */
      const topZone = (col, r) => { for (const e of B.edges) { const a = e.f(col), b = e.f(col + .5), d = e.f(col + 1), hi = Math.max(a, b, d), lo = Math.min(a, b, d); if (r < hi && r + 1 > lo) return B.zoneOf(col + .5, lo - .05) || B.zoneAt(col, r); } return B.zoneAt(col, r); };
      for (let r = Math.max(r0, B.ROCK_Y); r <= Math.min(r1, B.RIM_Y - 1); r++) for (let col = c0; col <= c1; col++) { const sn = topZone(col, r); if (!sn) continue; ground(c, col, r, col * TP, r * TP, GR[sn], sn === 7 || sn === 8 ? (hh(col * 3.1 + 9, r * 1.7) < (col / B.COLS - .1) / .8 ? 2 : 1) /* оазис: брижі піску зліва плавно переходять у тропічний пісок праворуч */ : sn === 1 ? 3 : sn === 6 ? 4 : sn === 2 ? 5 : sn === 3 ? 6 : sn === 5 ? 8 : 0); } }
    shore(c, c0, r0, c1, r1);
    waterAll(c, X0, Y0, X1, Y1); reef(c, X0, Y0, X1, Y1);
    walls(c, X0, Y0, X1, Y1);
    fallsAll(c);
    /* задня скеля — та сама розколота порода, що й стіни терас (crag), угорі темніша */
    if (r0 < B.ROCK_Y) crag(c, 7, Math.max(0, Math.floor(X0 / 2) * 2), Math.min(B.W * S, X1), Math.max(0, Y0), Math.min(B.ROCK_Y * TP, Y1), () => 0, B.ROCK_Y * TP, x => WALLP[zpos(x < B.W * S / 2 ? 1 : 2)], null, 0);
    for (let r = Math.max(r0, B.RIM_Y); r <= r1; r++) for (let col = c0; col <= c1; col++) rim(c, col, r, col * TP, r * TP);
    /* зубчастого гребеня вгорі більше немає: скеля йде вгору, у гору за садом (mountain) */
    if (r0 <= B.ROCK_Y) { A(c, .55); R(c, X0, B.ROCK_Y * TP - 14, X1 - X0, 14, '#06081c'); A(c, 1); if (B.topFall) fallRect(c, (B.topFall.x - B.topFall.w / 2) * TP, 0, B.topFall.w * TP, 6 * TP + 8, true); A(c, .35); R(c, X0, B.ROCK_Y * TP, X1 - X0, 8, '#04061a'); A(c, 1); }
    for (const s of B.solids) { const q = pathOf(s); c.fillStyle = '#17142e'; c.fill(q); c.save(); c.clip(q); rock(c, (s.cx - s.rx - 1) * TP, (s.cy - s.ry - 1) * TP, (s.rx * 2 + 2) * TP, (s.ry * 2 + 2) * TP, true); c.restore(); }
    for (const d of B.domes) domeBase(c, d);
    pipesAll(c);
    paving(c, c0, r0, c1, r1); edgesGrass(c, c0, r0, c1, r1); marks(c); stairsAll(c, X0, Y0, X1, Y1); wallShade(c, X0, Y0, X1, Y1); bridgesAll(c); moonDeck(c);
    const isl = B.plazas.find(p => p.id === 'island'), gt = B.plazas.find(p => p.id === 'gate');
    if (gt) ring(c, gt.cx * TP, gt.cy * TP, 3.6 * TP, 1.2 * TP, '#b48cff', .7);
    for (const b of B.beds) if (b.x + b.rx + 1 >= c0 && b.x - b.rx - 1 <= c1 + 1 && b.y + b.ry + 2 >= r0 && b.y - b.ry - 1 <= r1 + 1) bed(c, b);
    for (const th of B.things) if (th.type === 'door') door(c, th);
  }

  // ---------- спрайти високих предметів ----------
  /* помічники рослин зон: тінь на землі, листок-смуга (ширшає й вужчає), розсип цяток */
  const _sh = (c, x, y, w) => { A(c, .32); R(c, x - w / 2, y - 3, w, 3, '#04061a'); A(c, 1); };
  const _lv = (c, x, y, a, L, w, col, hi) => { for (let i = 0; i < L; i++) { const ww = Math.max(1, w * Math.sin(Math.PI * Math.min(1, i / L * 1.15))); R(c, x + Math.cos(a) * i - ww / 2, y + Math.sin(a) * i, ww, 1.6, i > L * .55 ? hi : col); } };
  const _dots = (c, n, x, y, w, h, cols, seed) => { for (let i = 0; i < n; i++) R(c, x + hh(i, seed) * w, y + hh(i, seed + 1) * h, 2, 2, cols[i % cols.length]); };
  function blob(c, cx, cy, r, col) { for (let j = -r; j <= r; j += 2) { const hw = Math.round(Math.sqrt(r * r - j * j) / 2) * 2; R(c, cx - hw, cy + j, hw * 2, 2, col); } }
  function canopy(c, cx, cy, r, v) { blob(c, cx + 3, cy + 4, r, '#8a2f6a'); blob(c, cx, cy, r, '#e86ab0'); blob(c, cx - r * .25, cy - r * .3, r * .62, '#ffa6d6'); for (let n = 0; n < r; n++) { const an = hh(n, v) * 6.28, d = hh(n, v + 1) * r * .9; R(c, cx + Math.cos(an) * d, cy + Math.sin(an) * d, 2, 2, n % 3 ? '#ffd0ea' : '#c44a96'); } }
  /** Вигнутий дах у китайському дусі: два яруси черепиці, піднесені кути, неон по звису й гребеню. */
  function roof(c, cx, y, w, h, c1, c2) {
    for (let j = 0; j < h; j += 2) { const u = j / h, hw = (w / 2) * (.28 + .72 * u * u), lift = u > .7 ? Math.round((u - .7) * 22) : 0;
      R(c, cx - hw, y + j, hw * 2, 2, j % 6 < 2 ? c2 : c1); if (lift) { R(c, cx - hw - lift, y + j - lift, lift + 2, 3, c2); R(c, cx + hw - 2, y + j - lift, lift + 2, 3, c2); } }
    R(c, cx - w / 2 - 6, y + h, w + 12, 3, '#17142e'); A(c, .9); R(c, cx - w / 2 - 4, y + h - 1, w + 8, 2, '#ff5ad6'); R(c, cx - w * .14, y, w * .28, 2, '#3be8ff'); A(c, 1);
    R(c, cx - 2, y - 8, 4, 8, c2); R(c, cx - 4, y - 10, 8, 3, '#ffd98a');
  }
  const DRAW = {
    lantern(th) { const [cv, c] = mk(18, 44); R(c, 7, 16, 4, 26, '#2a2748'); R(c, 8, 16, 1, 26, '#4a4690'); R(c, 4, 40, 10, 4, '#1c1938'); R(c, 3, 6, 12, 11, th.warm ? '#5a2a4a' : '#3a3566'); R(c, 5, 8, 8, 7, '#ffd98a'); R(c, 7, 9, 4, 4, '#fff4c8'); R(c, 1, 3, 16, 3, th.warm ? '#8a3a6a' : '#6a3a8a'); R(c, 0, 2, 3, 2, '#b48cff'); R(c, 15, 2, 3, 2, '#b48cff'); R(c, 7, 0, 4, 3, '#6a65a8'); return { cv, ox: 9, oy: 44, glow: ['#ffcf7a', 0, -32, 34, .5] }; },
    plaque() { const [cv, c] = mk(14, 20); R(c, 6, 9, 2, 11, '#2a2748'); R(c, 4, 18, 6, 2, '#1c1938'); R(c, 0, 0, 14, 10, '#3be8ff'); R(c, 1, 1, 12, 8, '#0e2a3a'); R(c, 3, 3, 8, 1, '#8aeaff'); R(c, 3, 5, 5, 1, '#58d8f0'); return { cv, ox: 7, oy: 20 }; },
    console() { const [cv, c] = mk(16, 26); R(c, 6, 12, 4, 12, '#2a2748'); R(c, 3, 22, 10, 4, '#1c1938'); R(c, 0, 0, 16, 13, '#6a65a8'); R(c, 1, 1, 14, 11, '#1a0f2c'); R(c, 3, 3, 6, 1, '#ff5ad6'); R(c, 3, 5, 10, 1, '#ff9ae6'); R(c, 3, 7, 4, 1, '#3be8ff'); R(c, 11, 8, 2, 2, '#7aff9a'); return { cv, ox: 8, oy: 26, glow: ['#ff5ad6', 0, -20, 18, .3] }; },
    filters() { const [cv, c] = mk(96, 80); A(c, .4); R(c, 4, 76, 90, 4, '#04061a'); A(c, 1); R(c, 0, 66, 96, 11, '#2a2748'); R(c, 0, 66, 96, 2, '#6d68b2'); R(c, 0, 75, 96, 2, '#17142e');                                       // насосна станція на плиті
      R(c, 4, 40, 28, 27, '#3a5a6a'); R(c, 4, 40, 28, 3, '#6a9ab0'); R(c, 28, 43, 4, 24, '#22404e'); for (let y = 46; y < 64; y += 4) R(c, 8, y, 16, 2, '#22404e'); blob(c, 18, 34, 8, '#4a7a8a'); blob(c, 17, 33, 5, '#7ab0c0'); R(c, 16, 32, 3, 3, '#1a1838'); R(c, 6, 28, 6, 6, '#1a1838'); R(c, 7, 29, 4, 4, '#e8f4f0'); R(c, 9, 30, 1, 2, '#d83a4a');   // насос із мотором і манометром
      for (let n = 0; n < 3; n++) { const x = 38 + n * 19; R(c, x - 1, 8, 16, 4, '#8aeaff'); R(c, x - 1, 62, 16, 5, '#0c3a4c'); R(c, x, 12, 14, 50, '#12506a'); A(c, .55); R(c, x, 12, 14, 50, ['#3a6a52', '#2a8aa8', '#7a5ac8'][n]); A(c, 1); R(c, x, 12, 3, 50, '#b8f4ff'); R(c, x + 12, 12, 2, 50, '#0c3a4c'); R(c, x, 36, 14, 2, '#0c3a4c'); R(c, x + 5, 68, 4, 4, ['#7aff9a', '#ffe27a', '#b48cff'][n]); }   // три прозорі колони: механічний, біологічний, ультрафіолет
      R(c, 30, 4, 62, 4, '#2a8aa8'); R(c, 30, 4, 62, 1, '#8aeaff'); R(c, 30, 4, 4, 38, '#2a8aa8'); R(c, 88, 4, 4, 20, '#2a8aa8'); return { cv, ox: 48, oy: 77, glow: ['#58d8f0', 10, -34, 44, .22] }; },
    geo() { const [cv, c] = mk(96, 92); A(c, .4); R(c, 4, 88, 90, 4, '#04061a'); A(c, 1); R(c, 0, 78, 96, 11, '#2a2748'); R(c, 0, 78, 96, 2, '#6d68b2'); R(c, 4, 40, 58, 40, '#3a2a4a'); R(c, 4, 40, 58, 3, '#6a4a7a'); R(c, 58, 43, 4, 37, '#24182e');                    // геотермальна станція: машинний зал
      for (let n = 0; n < 5; n++) { R(c, 9 + n * 10, 50, 7, 22, '#1a0f1c'); }                                                                                                                                         // п'ять смужок індикатора потужності (світить сцена)
      for (let j = 0; j < 52; j++) { const w = 13 - 4 * Math.sin((j / 52) * 3.1416); R(c, 78 - w, 28 + j, w * 2, 1, j % 9 ? '#5a4a6a' : '#4a3a5a'); R(c, 78 - w, 28 + j, 3, 1, '#8a7a9a'); R(c, 78 + w - 3, 28 + j, 3, 1, '#34283e'); } R(c, 66, 26, 24, 3, '#ff9a4a');   // градирня
      R(c, 20, 26, 8, 16, '#4a3a5a'); R(c, 20, 26, 2, 16, '#7a5a8a'); R(c, 18, 24, 12, 3, '#ff9a4a'); R(c, 40, 62, 16, 16, '#17142e'); R(c, 42, 64, 12, 12, '#2a1a30'); R(c, 46, 68, 4, 4, '#ffd27a'); return { cv, ox: 48, oy: 89, glow: ['#ff9a4a', -14, -30, 46, .3] }; },
    tank() { const [cv, c] = mk(104, 64); A(c, .4); R(c, 6, 60, 94, 4, '#04061a'); A(c, 1); for (const x of [12, 46, 82]) { R(c, x, 46, 8, 16, '#2a2748'); R(c, x, 46, 2, 16, '#6d68b2'); } R(c, 2, 6, 100, 42, '#0c2a3c'); R(c, 2, 6, 100, 3, '#8aeaff'); R(c, 2, 45, 100, 3, '#0c3a4c'); R(c, 0, 9, 3, 36, '#2a8aa8'); R(c, 101, 9, 3, 36, '#0c3a4c');   // великий прозорий резервуар; рівень води малює сцена
      for (const x of [26, 52, 78]) R(c, x, 6, 2, 42, '#2a8aa8'); for (let y = 12; y < 44; y += 8) R(c, 96, y, 4, 1, '#8aeaff'); R(c, 44, 0, 16, 7, '#2a8aa8'); R(c, 44, 0, 16, 2, '#8aeaff'); return { cv, ox: 52, oy: 62, glow: ['#58d8f0', 0, -30, 50, .18] }; },
    /* РОСЛИНИ НА ВІЛЬНІЙ ЗЕМЛІ — У КОЖНОЇ ЗОНИ СВОЇ (власник 28.12: «треба місце досаджувати ще рослини й дерева», «все має бути різне на кожній
     * із зон»). Це фон свого клімату, у колекцію 42 видів не входять. Гриби: моховий горбок із мухоморами, наперстянка. Коренеплоди: ревінь,
     * чорнобривці. Зернові: маки з волошками, пампасна трава. Зелень: розмарин, стрижене деревце, ромашка. Плодові овочі: настурція, цитрус
     * у діжці. Сад: троянди, порічки. Сухий клімат: кактус-сагуаро, опунція, алое. Тропіки: геліконія, гібіскус, деревна папороть. */
    mossmound(th) { const [cv, c] = mk(54, 32); _sh(c, 27, 31, 46); blob(c, 26, 24, 16, '#17482e'); blob(c, 20, 22, 10, '#216036'); blob(c, 34, 20, 12, '#2f7c40'); blob(c, 26, 16, 8, '#45a04e'); _dots(c, 16, 10, 10, 34, 14, ['#6ac864', '#45a04e'], th.v * 9);
      for (const [x, y] of [[13, 15], [37, 10], [44, 19]]) { R(c, x + 2, y + 3, 2, 6, '#f0e8d8'); R(c, x, y, 6, 3, '#d83a3a'); R(c, x + 1, y - 1, 4, 1, '#f06a5a'); R(c, x + 1, y + 1, 1, 1, '#ffffff'); R(c, x + 4, y, 1, 1, '#ffffff'); } return { cv, ox: 27, oy: 30 }; },
    foxglove(th) { const [cv, c] = mk(42, 74); _sh(c, 21, 73, 30); for (let n = 0; n < 7; n++) _lv(c, 21, 70, -Math.PI * (n + .5) / 7, 12, 5, '#216036', '#45a04e'); for (const [x, hgt, k] of [[12, 44, 0], [21, 62, 1], [30, 50, 2]]) { R(c, x, 70 - hgt, 2, hgt, '#2f7c40'); for (let j = 0; j < hgt * .62; j += 5) { const sd = (j / 5 + k) % 2 ? -4 : 2, yy = 72 - hgt + j; R(c, x + sd, yy, 4, 4, k === 1 ? '#c86ad8' : '#e88ae0'); R(c, x + sd + 1, yy + 2, 2, 2, '#ffd4f4'); R(c, x + sd, yy + 3, 4, 1, '#8a3a9a'); } } return { cv, ox: 21, oy: 72, sway: .7 }; },
    rhubarb(th) { const [cv, c] = mk(64, 46); _sh(c, 32, 45, 50); for (let n = 0; n < 7; n++) { const a = -Math.PI * (n + .7) / 8.4, L = 20 + hh(n, th.v * 30) * 8, ex = 32 + Math.cos(a) * L, ey = 42 + Math.sin(a) * L * .9; for (let i = 0; i < L; i++) R(c, 32 + Math.cos(a) * i, 42 + Math.sin(a) * i * .9, 2, 2, i % 2 ? '#c83a4a' : '#e8586a'); blob(c, ex, ey, 9, n % 2 ? '#216036' : '#17482e'); blob(c, ex - 2, ey - 2, 6, '#2f7c40'); R(c, ex - 6, ey, 12, 1, '#6ac864'); R(c, ex, ey - 5, 1, 10, '#6ac864'); } return { cv, ox: 32, oy: 44 }; },
    marigold(th) { const [cv, c] = mk(42, 28); _sh(c, 21, 27, 34); blob(c, 21, 19, 12, '#17482e'); blob(c, 14, 20, 8, '#216036'); blob(c, 29, 19, 9, '#2f7c40'); for (const [x, y] of [[8, 14], [17, 9], [27, 11], [33, 17], [20, 18], [12, 21], [28, 22]]) { R(c, x, y, 6, 5, '#ff8a1a'); R(c, x + 1, y - 1, 4, 1, '#ffb84a'); R(c, x + 2, y + 1, 2, 2, '#ffe27a'); R(c, x, y + 4, 6, 1, '#c85a10'); } return { cv, ox: 21, oy: 26 }; },
    poppies(th) { const [cv, c] = mk(52, 48); _sh(c, 26, 47, 38); for (let n = 0; n < 16; n++) { const bx = 8 + n * 2.3, L = 14 + hh(n, th.v * 20) * 14, ln = (n - 8) * .05; for (let j = 0; j < L; j++) R(c, bx + ln * j, 45 - j, 1, 1, n % 2 ? '#8ab04a' : '#5a8a34'); }
      for (const [x, y, k] of [[10, 16, 0], [22, 8, 0], [36, 14, 0], [42, 24, 0], [16, 26, 1], [30, 22, 1], [26, 30, 0]]) { R(c, x + 2, y + 4, 1, 44 - y - 4, '#5a8a34'); if (k) { R(c, x, y, 5, 4, '#4a7aff'); R(c, x + 1, y - 1, 3, 1, '#8ab0ff'); R(c, x + 2, y + 1, 1, 2, '#1c2a8a'); } else { R(c, x - 1, y, 7, 5, '#e8382a'); R(c, x, y - 1, 5, 1, '#ff6a4a'); R(c, x + 2, y + 2, 2, 2, '#1a0a14'); R(c, x - 1, y + 4, 7, 1, '#a01c1a'); } } return { cv, ox: 26, oy: 46, sway: .8 }; },
    pampas(th) { const [cv, c] = mk(60, 88); _sh(c, 30, 87, 44); for (let n = 0; n < 18; n++) { const dir = n % 2 ? 1 : -1, sp = .3 + hh(n, th.v * 12) * .9, L = 30 + hh(n, 5) * 16; let x = 30, y = 84; for (let i = 0; i < L; i++) { x += dir * sp * (.3 + i / L * 1.4) * .6; y -= 1 - i / L * .9; R(c, x, y, 2, 1, i > L * .6 ? '#c8d078' : n % 3 ? '#7a9a44' : '#5a7a34'); } }
      for (const [x, hgt] of [[18, 62], [26, 76], [33, 82], [41, 70], [47, 58]]) { R(c, x, 84 - hgt + 16, 1, hgt - 16, '#a89a5a'); for (let j = 0; j < 20; j++) { const w = 2 + 4 * Math.sin(Math.PI * j / 20); R(c, x - w / 2 + (x - 30) * .012 * (20 - j), 84 - hgt + j, w, 1, j % 3 ? '#f4e8c8' : '#d8c49a'); } } return { cv, ox: 30, oy: 86, sway: 1 }; },
    rosemary(th) { const [cv, c] = mk(38, 52); _sh(c, 19, 51, 28); for (let n = 0; n < 15; n++) { const bx = 6 + n * 1.8, L = 26 + hh(n, th.v * 15) * 20, ln = (n - 7) * .035; for (let j = 0; j < L; j++) { R(c, bx + ln * j, 49 - j, 2, 1, n % 2 ? '#3a6a5a' : '#2a5248'); if (j % 3 === 0) R(c, bx + ln * j + (j % 2 ? 2 : -1), 49 - j, 1, 1, '#7ab0a0'); } if (n % 3 === 0) { R(c, bx + ln * L, 48 - L, 3, 3, '#8a9aff'); R(c, bx + ln * L + 1, 49 - L, 1, 1, '#e0e4ff'); } } return { cv, ox: 19, oy: 50, sway: .4 }; },
    topiary(th) { const [cv, c] = mk(44, 78), two = th.v > .5; _sh(c, 22, 77, 30); R(c, 13, 64, 18, 12, '#d8dce8'); R(c, 13, 64, 18, 2, '#ffffff'); R(c, 27, 66, 4, 10, '#9a9eb4'); R(c, 15, 69, 14, 1, '#2f8a52'); R(c, 21, 24, 3, 42, '#5a4030'); R(c, 21, 24, 1, 42, '#8a6a48');
      for (const [y, r] of two ? [[46, 10], [20, 14]] : [[26, 18]]) { blob(c, 24, y + 2, r, '#0c3a2e'); blob(c, 22, y, r, '#166048'); blob(c, 19, y - 3, r * .6, '#2a8a60'); _dots(c, r, 22 - r * .7, y - r * .7, r * 1.2, r * 1.2, ['#52b880', '#2a8a60'], th.v * 7 + y); } return { cv, ox: 22, oy: 76 }; },
    chamomile(th) { const [cv, c] = mk(46, 26); _sh(c, 23, 25, 38); blob(c, 23, 19, 10, '#216036'); blob(c, 12, 20, 7, '#2f7c40'); blob(c, 34, 20, 8, '#2f7c40'); for (let n = 0; n < 11; n++) { const x = 4 + hh(n, th.v * 9 + 1) * 36, y = 6 + hh(n, th.v * 9 + 2) * 14; R(c, x + 1, y + 3, 1, 5, '#45a04e'); R(c, x - 1, y, 5, 3, '#ffffff'); R(c, x, y - 1, 3, 5, '#ffffff'); R(c, x, y, 3, 3, '#ffd24a'); } return { cv, ox: 23, oy: 24 }; },
    nasturtium(th) { const [cv, c] = mk(52, 30); _sh(c, 26, 29, 44); for (let n = 0; n < 15; n++) { const x = 6 + hh(n, th.v * 8 + 3) * 40, y = 8 + hh(n, th.v * 8 + 4) * 15; blob(c, x, y + 1, 5, '#216036'); blob(c, x, y, 4, n % 2 ? '#45a04e' : '#3a8a44'); R(c, x, y, 1, 1, '#c8f0a0'); }
      for (const [x, y, k] of [[10, 10, 0], [24, 6, 1], [38, 12, 0], [30, 20, 1], [16, 20, 0]]) { R(c, x, y, 6, 5, k ? '#ff5a2a' : '#ffa82a'); R(c, x + 1, y - 1, 4, 1, k ? '#ff8a5a' : '#ffd26a'); R(c, x + 2, y + 1, 2, 2, '#8a1a10'); } return { cv, ox: 26, oy: 28 }; },
    citrus(th) { const [cv, c] = mk(48, 80); _sh(c, 24, 79, 34); R(c, 12, 62, 24, 16, '#c8683c'); R(c, 10, 60, 28, 4, '#e89468'); R(c, 30, 64, 6, 14, '#8a3e20'); R(c, 12, 74, 24, 2, '#15152a'); R(c, 23, 36, 3, 26, '#5a4030'); R(c, 23, 36, 1, 26, '#8a6a48'); blob(c, 26, 24, 20, '#0c3a2e'); blob(c, 23, 22, 19, '#166048'); blob(c, 18, 16, 11, '#2a8a60'); _dots(c, 18, 8, 6, 30, 30, ['#52b880', '#2a8a60'], th.v * 11);
      for (const [x, y] of [[10, 20], [22, 10], [34, 18], [16, 32], [30, 30], [38, 28]]) { R(c, x, y, 5, 5, th.v > .5 ? '#ff9a2a' : '#ffd83a'); R(c, x + 1, y, 2, 2, '#fff0a0'); R(c, x, y + 4, 5, 1, th.v > .5 ? '#c85a10' : '#c8a010'); } return { cv, ox: 24, oy: 78 }; },
    rosebush(th) { const [cv, c] = mk(56, 50), col = th.v > .5 ? ['#ff5a8a', '#ffb0c8', '#a01c4a'] : ['#fff0f0', '#ffffff', '#d8a0b0']; _sh(c, 28, 49, 46); blob(c, 28, 34, 16, '#0c3a2e'); blob(c, 17, 30, 12, '#166048'); blob(c, 38, 28, 14, '#166048'); blob(c, 27, 20, 12, '#2a8a60'); _dots(c, 20, 8, 12, 40, 30, ['#52b880', '#0c3a2e'], th.v * 13);
      for (const [x, y] of [[10, 24], [20, 14], [32, 12], [42, 22], [26, 28], [36, 34], [14, 36], [46, 34]]) { R(c, x, y, 6, 6, col[0]); R(c, x + 1, y - 1, 4, 1, col[1]); R(c, x + 1, y + 1, 3, 2, col[1]); R(c, x + 2, y + 2, 2, 2, col[2]); R(c, x, y + 5, 6, 1, col[2]); } return { cv, ox: 28, oy: 48 }; },
    currant(th) { const [cv, c] = mk(52, 48), bc = th.v > .5 ? ['#e8283a', '#ff8a8a'] : ['#2a1c4a', '#6a5a9a']; _sh(c, 26, 47, 42); for (let n = 0; n < 9; n++) { const a = -Math.PI * (n + .5) / 9, L = 22 + hh(n, th.v * 17) * 12; for (let i = 0; i < L; i++) R(c, 26 + Math.cos(a) * i * .8, 44 + Math.sin(a) * i, 1, 1, '#6e4c34'); const ex = 26 + Math.cos(a) * L * .8, ey = 44 + Math.sin(a) * L; blob(c, ex, ey, 7, n % 2 ? '#3a8a44' : '#2f7c40'); blob(c, ex - 1, ey - 2, 4, '#6ac864'); for (let j = 0; j < 4; j++) { R(c, ex - 2 + (n % 3), ey + 4 + j * 3, 3, 3, bc[0]); R(c, ex - 2 + (n % 3), ey + 4 + j * 3, 1, 1, bc[1]); } } return { cv, ox: 26, oy: 46 }; },
    cactus(th) { const [cv, c] = mk(48, 88), g = ['#2a5a3a', '#3f8a52', '#6ab878', '#b8e8b0'], col = (x, y, w, h) => { R(c, x + 2, y, w - 4, h, g[1]); R(c, x, y + 3, w, h - 3, g[1]); R(c, x + 1, y + 1, w - 2, 3, g[1]); R(c, x + 2, y + 2, 2, h - 2, g[2]); R(c, x + w - 3, y + 3, 3, h - 3, g[0]); for (let j = y + 5; j < y + h; j += 5) { R(c, x + w / 2, j, 1, 1, g[3]); R(c, x - 1, j + 2, 1, 1, '#f0f0d8'); R(c, x + w, j, 1, 1, '#f0f0d8'); } };
      _sh(c, 24, 87, 30); col(18, 10, 12, 76); R(c, 6, 50, 14, 8, g[1]); R(c, 6, 56, 14, 2, g[0]); col(4, 28 + th.v * 8, 8, 28 - th.v * 8); R(c, 28, 38, 14, 8, g[1]); R(c, 28, 44, 14, 2, g[0]); col(36, 16 + th.v * 10, 8, 28 - th.v * 10);
      R(c, 21, 6, 6, 5, '#ffffff'); R(c, 23, 8, 2, 2, '#ffd24a'); R(c, 37, 13 + th.v * 10, 4, 4, '#ff86c4'); return { cv, ox: 24, oy: 86 }; },
    opuntia(th) { const [cv, c] = mk(54, 52), pad = (x, y, r) => { blob(c, x + 1, y + 1, r, '#2a5a3a'); blob(c, x, y, r - 1, '#4a9a5a'); blob(c, x - 2, y - 2, r * .5, '#7ac888'); for (let n = 0; n < 6; n++) R(c, x - r * .6 + hh(n, x) * r * 1.2, y - r * .6 + hh(n, y) * r * 1.2, 1, 1, '#f0f0d8'); };
      _sh(c, 27, 51, 40); pad(26, 38, 11); pad(13, 26, 9); pad(38, 24, 10); pad(22, 14, 8); pad(45, 11, 6); for (const [x, y] of [[9, 15], [20, 4], [36, 12], [47, 3]]) { R(c, x, y, 5, 5, '#e83a7a'); R(c, x + 1, y, 2, 2, '#ff9ac0'); } return { cv, ox: 27, oy: 50 }; },
    aloe(th) { const [cv, c] = mk(48, 56); _sh(c, 24, 55, 38); for (let n = 0; n < 11; n++) { const a = -Math.PI * (n + .5) / 11, L = 17 + (n % 2) * 5; for (let i = 0; i < L; i++) { const w = Math.max(1, 6 * (1 - i / L)); R(c, 24 + Math.cos(a) * i - w / 2, 52 + Math.sin(a) * i * .9, w, 2, Math.cos(a) > .3 ? '#2f6a5a' : Math.cos(a) < -.2 ? '#6ab8a0' : '#4a9480'); if (i % 4 === 0) R(c, 24 + Math.cos(a) * i - w / 2, 52 + Math.sin(a) * i * .9, 1, 1, '#d8f8e8'); } }
      R(c, 23, 14, 2, 30, '#8a6a48'); for (let j = 0; j < 14; j += 2) { R(c, 21 + (j % 4 ? 0 : 3), 8 + j, 4, 3, '#ff8a3a'); R(c, 22 + (j % 4 ? 0 : 3), 8 + j, 2, 1, '#ffd26a'); } return { cv, ox: 24, oy: 54 }; },
    heliconia(th) { const [cv, c] = mk(60, 88); _sh(c, 30, 87, 40); for (const [a, L, w] of [[-2.2, 56, 11], [-1.75, 70, 12], [-1.2, 60, 11], [-.85, 44, 9], [-2.6, 40, 9]]) { for (let i = 0; i < L; i++) { const ww = Math.max(2, w * Math.sin(Math.PI * Math.min(1, i / L * 1.1))), x = 30 + Math.cos(a) * i + Math.cos(a) * i * i * .004, y = 84 + Math.sin(a) * i + i * i * .003; R(c, x - ww / 2, y, ww, 2, i % 9 === 0 ? '#145a30' : Math.cos(a) > 0 ? '#238046' : '#45a85a'); R(c, x, y, 1, 2, '#a0e088'); } }
      for (const [x, y0] of [[24, 30], [38, 40]]) { R(c, x + 3, y0, 2, 86 - y0 - 6, '#5a8a34'); for (let j = 0; j < 6; j++) { const sd = j % 2 ? -7 : 3, yy = y0 + j * 6; R(c, x + sd, yy, 9, 4, '#e8282a'); R(c, x + sd + (j % 2 ? 0 : 6), yy - 1, 3, 3, '#ffd83a'); R(c, x + sd, yy + 3, 9, 1, '#8a1414'); } } return { cv, ox: 30, oy: 86, sway: .6 }; },
    hibiscus(th) { const [cv, c] = mk(58, 58), fc = th.v > .5 ? ['#e8283a', '#ff7a8a', '#8a1420'] : ['#ff8a3a', '#ffc08a', '#a04a10']; _sh(c, 29, 57, 46); blob(c, 29, 40, 18, '#0c3a2e'); blob(c, 17, 34, 13, '#166048'); blob(c, 41, 32, 15, '#166048'); blob(c, 28, 22, 14, '#2a8a60'); _dots(c, 22, 8, 12, 42, 36, ['#52b880', '#0c3a2e'], th.v * 19);
      for (const [x, y] of [[10, 26], [24, 12], [40, 18], [32, 34], [16, 42], [46, 38]]) { R(c, x + 1, y, 7, 9, fc[0]); R(c, x, y + 2, 9, 5, fc[0]); R(c, x + 2, y + 1, 4, 2, fc[1]); R(c, x + 3, y + 3, 3, 3, fc[2]); R(c, x + 4, y + 4, 1, 6, '#ffe27a'); R(c, x + 3, y + 9, 3, 2, '#ffe27a'); } return { cv, ox: 29, oy: 56 }; },
    treefern(th) { const [cv, c] = mk(84, 96), g = ['#145a34', '#22804a', '#44a862', '#9ae0a0']; _sh(c, 42, 95, 40); for (let j = 0; j < 50; j++) { R(c, 38 + Math.sin(j * .12) * 1.5, 44 + j, 8, 1, j % 3 ? '#4a3224' : '#33221a'); R(c, 39 + Math.sin(j * .12) * 1.5, 44 + j, 2, 1, '#6e4c34'); if (j % 5 === 0) R(c, 36 + (j % 2) * 10, 44 + j, 2, 2, '#6e4c34'); }
      for (let n = 0; n < 11; n++) { const a = -Math.PI * (n + .5) / 11, L = 30 + hh(n, th.v * 40) * 8; let x = 42, y = 44; for (let i = 0; i < L; i++) { const an = a + (Math.cos(a) >= 0 ? 1 : -1) * 1.5 * (i / L) * (i / L); x += Math.cos(an); y += Math.sin(an) * .85; R(c, x, y, 2, 1.5, g[1]); if (i % 2 === 0 && i > 3) { const sl = 7 * Math.sin(i / L * 3.14) + 1; for (const d of [1.25, -1.25]) for (let k = 1; k < sl; k++) R(c, x + Math.cos(an + d) * k, y + Math.sin(an + d) * k, 1.4, 1.4, k > sl * .6 ? g[3] : n % 2 ? g[2] : g[0]); } } }
      for (const dx of [-3, 4]) { R(c, 41 + dx, 36, 2, 8, '#8a6a48'); R(c, 40 + dx, 33, 4, 4, '#a8c860'); } return { cv, ox: 42, oy: 94, sway: .7 }; },
    /* ОСТРІВЦІ НА ВОДІ (власник 28.12: «острівки в озері зроби пропрацьованими») — у кожної води свій: чаша водоспаду — замшілі брили з
     * папороттю й світними грибами; озеро сакури — плаский камінь із лотосами й очеретом; річка — складені камені на галечній косі;
     * теплий став — піщана коса з мушлями, корчем і черепахою. Стоять у воді, з піною по краю. */
    islet(th) { const [cv, c] = mk(92, 64), k = th.kind, foam = (x0, x1, y) => { for (let x = x0; x < x1; x += 6) if (hh(x, y + th.v * 9) > .3) R(c, x, y + (hh(x, 3) > .5 ? 1 : 0), 4, 1, '#bfeaff'); };
      const hump = (x, y, w, h, top, mid, dark) => { R(c, x + 2, y, w - 4, h, mid); R(c, x, y + 2, w, h - 2, mid); R(c, x + 2, y, w - 4, 3, top); R(c, x, y + 2, 2, h - 4, top); R(c, x + w - 4, y + 3, 4, h - 3, dark); R(c, x + 2, y + h - 3, w - 4, 3, dark); };
      if (k === 'moss') { hump(8, 34, 40, 24, '#6f6b9c', '#4a4670', '#2c2a4a'); hump(40, 24, 38, 34, '#8480b0', '#5c588a', '#33305a'); hump(26, 44, 24, 14, '#6f6b9c', '#4a4670', '#2c2a4a');
        for (let n = 0; n < 26; n++) { const x = 10 + hh(n, 5 + th.v) * 64, y = 26 + hh(n, 6) * 14 + (x < 40 ? 9 : 0); R(c, x, y, 3 + hh(n, 7) * 5, 2, n % 3 ? '#3f8a3a' : '#5ab85a'); }
        for (const [fx, fy] of [[20, 34], [58, 24], [70, 30]]) for (let n = 0; n < 7; n++) { const a = -Math.PI * (n + .5) / 7; for (let i = 0; i < 11; i++) R(c, fx + Math.cos(a) * i, fy + Math.sin(a) * i * .9 + i * i * .04, 2, 1, i > 7 ? '#9ae0a0' : n % 2 ? '#44a862' : '#22804a'); }
        for (const [x, y, w] of [[34, 38, 5], [48, 22, 6], [12, 40, 4]]) { R(c, x + (w >> 1), y + 2, 1, 5, '#c8f8e8'); R(c, x, y, w, 2, '#58e8c0'); R(c, x + 1, y - 1, w - 2, 1, '#b8fff0'); }
        foam(6, 80, 59); return { cv, ox: 46, oy: 58, glow: ['#58e8c0', 0, -24, 30, .35], pulse: true }; }
      if (k === 'lotus') { hump(22, 40, 48, 16, '#b4acbc', '#8c8a9a', '#5c5a6c'); R(c, 30, 43, 30, 2, '#d0cada'); R(c, 40, 47, 14, 1, '#5c5a6c');
        for (let n = 0; n < 8; n++) { const bx = 26 + n * 2.4, L = 18 + hh(n, th.v * 30) * 16, lean = (n - 4) * .06; for (let j = 0; j < L; j++) R(c, bx + lean * j, 42 - j, j < L * .6 ? 2 : 1, 1, ['#1f5a3a', '#2f8a52', '#5ab070'][(n + (j > L * .5 ? 1 : 0)) % 3]); if (n % 3 === 0) R(c, bx + lean * L - 1, 42 - L - 4, 3, 6, '#6a4a34'); }
        for (const [x, y, w, fl] of [[4, 48, 16, 1], [70, 44, 18, 0], [62, 54, 14, 1], [16, 56, 12, 0], [78, 54, 10, 0]]) { R(c, x + 2, y, w - 4, 6, '#2f8a52'); R(c, x, y + 1, w, 4, '#2f8a52'); R(c, x + 2, y, w - 6, 2, '#5ab070'); R(c, x + (w >> 1), y + 2, w >> 1, 1, '#1f5a3a');
          if (fl) { R(c, x + 4, y - 4, 8, 5, '#ff84c2'); R(c, x + 5, y - 6, 6, 3, '#ffd4ec'); R(c, x + 7, y - 3, 2, 2, '#ffe27a'); R(c, x + 3, y - 2, 2, 3, '#dc56a4'); R(c, x + 11, y - 2, 2, 3, '#dc56a4'); } }
        foam(20, 72, 57); return { cv, ox: 46, oy: 56 }; }
      if (k === 'cairn') { R(c, 10, 50, 72, 8, '#7a7260'); R(c, 16, 47, 60, 4, '#948a6c'); for (let n = 0; n < 34; n++) { const x = 12 + hh(n, 2 + th.v) * 66, y = 47 + hh(n, 3) * 9; R(c, x, y, 3 + hh(n, 4) * 3, 2, ['#b4aca0', '#5c5850', '#9e9474'][n % 3]); }
        let y = 47; for (const [w, h, col, hi] of [[30, 11, '#6c6880', '#8c88a4'], [24, 9, '#8a8498', '#aaa4ba'], [18, 8, '#5c588a', '#8480b0'], [12, 6, '#9a94a8', '#c0bace'], [7, 5, '#6c6880', '#9c98b4']]) { y -= h; hump(46 - w / 2 + (hh(w, th.v) - .5) * 4, y, w, h, hi, col, '#33305a'); }
        for (let n = 0; n < 6; n++) { const bx = 16 + n * 2.2, L = 8 + hh(n, 12) * 8; for (let j = 0; j < L; j++) R(c, bx + (n - 3) * .08 * j, 49 - j, 1, 1, n % 2 ? '#5ab070' : '#2f8a52'); } R(c, 66, 44, 9, 5, '#4a4670'); R(c, 66, 44, 9, 2, '#6f6b9c');
        foam(8, 84, 58); return { cv, ox: 46, oy: 57 }; }
      R(c, 8, 48, 76, 10, '#c4a874'); R(c, 16, 44, 60, 5, '#d8bc88'); R(c, 24, 42, 40, 3, '#e8d09c'); R(c, 12, 55, 68, 3, '#a88c5c');                              // 'sand' — піщана коса теплого ставу
      for (let n = 0; n < 22; n++) R(c, 14 + hh(n, 3 + th.v) * 62, 45 + hh(n, 4) * 9, 2, 1, n % 2 ? '#a88c5c' : '#f4e4b8');
      for (let i = 0; i < 30; i++) { const u = i / 30; R(c, 20 + i * 1.3, 44 - Math.sin(u * 3.1) * 14 - u * 6, 3, 3, i % 5 ? '#8a6a48' : '#6e5238'); } R(c, 40, 22, 2, 8, '#6e5238'); R(c, 50, 26, 8, 2, '#8a6a48'); R(c, 28, 30, 2, 6, '#6e5238');                 // корч
      for (const [x, y] of [[60, 48], [26, 50], [70, 52]]) { R(c, x, y, 5, 3, '#ffd4ec'); R(c, x + 1, y - 1, 3, 1, '#fff2f9'); R(c, x + 2, y, 1, 3, '#dc8aa8'); }                                                                                     // мушлі
      R(c, 62, 40, 12, 6, '#3f7a4a'); R(c, 64, 38, 8, 3, '#5aa060'); R(c, 65, 40, 2, 2, '#2a5a34'); R(c, 69, 41, 2, 2, '#2a5a34'); R(c, 74, 42, 4, 3, '#7ab070'); R(c, 76, 42, 1, 1, '#12082a'); R(c, 61, 45, 3, 2, '#7ab070'); R(c, 70, 45, 3, 2, '#7ab070');     // черепаха гріється
      for (let n = 0; n < 5; n++) { const bx = 12 + n * 2.4, L = 9 + hh(n, 15) * 7; for (let j = 0; j < L; j++) R(c, bx + (n - 2) * .1 * j, 47 - j, 1, 1, n % 2 ? '#8ab060' : '#5a8a44'); }
      foam(6, 86, 58); return { cv, ox: 46, oy: 57 }; },
    rock(th) { const [cv, c] = mk(30, 20); R(c, 2, 8, 16, 12, '#4a4670'); R(c, 2, 8, 16, 3, '#6f6b9c'); R(c, 14, 10, 4, 10, '#33305a'); R(c, 14, 4, 14, 16, '#5c588a'); R(c, 14, 4, 14, 3, '#8480b0'); R(c, 25, 7, 3, 13, '#33305a'); if (th.v > .07) R(c, 6, 6, 6, 3, '#2f7d5f'); return { cv, ox: 15, oy: 19 }; },
    /* пальма, що звисає над водою (власник 29.12: «як в тропіках»): стовбур від берега дугою йде над лагуною, крона — на кінці */
    leanpalm() { const [cv, c] = mk(150, 92), P = ['#145a30', '#238046', '#45a85a', '#a0e088'], top = [112, 40];
      A(c, .35); R(c, 4, 86, 26, 3, '#04061a'); A(c, 1);
      for (let i = 0; i <= 120; i++) { const u = i / 120, x = 14 + 98 * u, y = 86 - 46 * (1 - (1 - u) * (1 - u)), w = 7.5 - u * 3; R(c, x - w / 2, y - w / 2, w, w, i % 7 < 1 ? '#5a4630' : '#8a7050'); R(c, x - w / 2, y - w / 2, w, 1.5, '#b09870'); R(c, x - w / 2, y + w / 2 - 1.5, w, 1.5, '#4a3826'); }
      const fr = (a, L, droop) => { const sg = Math.cos(a) >= 0 ? 1 : -1; let x = top[0], y = top[1]; for (let i = 0; i < L; i++) { const u = i / L, an = a + droop * u * u * sg; x += Math.cos(an); y += Math.sin(an); if (i > 3 && i % 2 === 0) { const sl = 8 * Math.sin(Math.min(1, u * 1.3) * 3.14) + 2; for (const d of [1, -1]) for (let j = 1; j < sl; j++) R(c, x + Math.cos(an + d * 1.1) * j, y + Math.sin(an + d * 1.1) * j + j * j * .03, 1.4, 1.2, j > sl * .65 ? P[3] : Math.sin(an + d) < 0 ? P[2] : P[1]); } R(c, x, y, 2, 1.4, '#c8d088'); } };
      [[-3.0, 30, 1.2], [.26, 32, 1.3], [-2.5, 32, 1], [-.3, 34, 1], [-2.0, 30, .6], [-.9, 32, .6], [-1.4, 26, .1], [.8, 26, 1]].forEach(q => fr(...q));
      for (const [dx, dy] of [[-4, 3], [2, 5], [-1, 7]]) { R(c, top[0] + dx, top[1] + dy, 5, 5, '#5a3a22'); R(c, top[0] + dx, top[1] + dy, 3, 2, '#8a5e38'); }
      return { cv, ox: 14, oy: 88 }; },
    palm(th) { const [cv, c] = mk(76, 100), bx = 38, lean = (th.v - .5) * 22, P = ['#145a30', '#238046', '#45a85a', '#a0e088'], top = [bx + lean, 30];
      A(c, .4); R(c, bx - 12, 96, 30, 3, '#04061a'); A(c, 1);
      for (let i = 0; i < 68; i++) { const u = i / 68, x = bx + lean * u * u, w = 7 - u * 2.5; R(c, x - w / 2, 98 - i, w, 1, i % 6 < 1 ? '#5a4630' : '#8a7050'); R(c, x - w / 2, 98 - i, 2, 1, '#b09870'); R(c, x + w / 2 - 1.5, 98 - i, 1.5, 1, '#4a3826'); }   // тонкий вигнутий стовбур у кільцях
      const fr = (a, L, droop, Q) => { const sg = Math.cos(a) >= 0 ? 1 : -1; let x = top[0], y = top[1]; for (let i = 0; i < L; i++) { const u = i / L, an = a + droop * u * u * sg; x += Math.cos(an); y += Math.sin(an); if (i > 3 && i % 2 === 0) { const sl = 8 * Math.sin(Math.min(1, u * 1.3) * 3.14) + 2; for (const d of [1, -1]) for (let j = 1; j < sl; j++) R(c, x + Math.cos(an + d * 1.1) * j, y + Math.sin(an + d * 1.1) * j + j * j * .03, 1.4, 1.2, j > sl * .65 ? Q[3] : Math.sin(an + d) < 0 ? Q[2] : Q[1]); } R(c, x, y, 2, 1.4, '#c8d088'); } };
      [[-3.2, 30, 1.2], [.06, 30, 1.2], [-2.6, 34, 1], [-.54, 34, 1], [-2.1, 32, .6], [-1.04, 32, .6], [-1.57, 26, .1]].forEach(q => fr(...q, P));
      for (const [dx, dy] of [[-3, 3], [2, 4], [-1, 7]]) { blob(c, top[0] + dx, top[1] + dy, 3, '#5a3c22'); R(c, top[0] + dx - 2, top[1] + dy - 2, 2, 2, '#8a6038'); }                              // кокоси під кроною
      return { cv, ox: bx, oy: 98 }; },
    bigfern(th) { const [cv, c] = mk(48, 34), g = ['#145a34', '#22804a', '#44a862', '#9ae0a0']; for (let n = 0; n < 9; n++) { const a = -Math.PI * (n + .5) / 9, L = 17 + hh(n, th.v * 40) * 8; let x = 24, y = 31; for (let i = 0; i < L; i++) { const an = a + (Math.cos(a) >= 0 ? 1 : -1) * 1.1 * (i / L) * (i / L); x += Math.cos(an); y += Math.sin(an) * .9; R(c, x, y, 1.5, 1.2, g[1]); if (i % 2 === 0 && i > 2) { const sl = 5 * Math.sin(i / L * 3.14) + 1; for (const d of [1.2, -1.2]) for (let j = 1; j < sl; j++) R(c, x + Math.cos(an + d) * j, y + Math.sin(an + d) * j, 1.2, 1.2, j > sl * .6 ? g[3] : n % 2 ? g[2] : g[0]); } } }
      return { cv, ox: 24, oy: 32 }; },
    monstera(th) { const [cv, c] = mk(44, 36), g = ['#0f4a2a', '#1a7040', '#2f9a56', '#8ad890']; const lf = (x, y, r, flip) => { for (let j = -r; j <= r; j++) { const hw = Math.round(Math.sqrt(r * r - j * j) * 1.15); for (let i = -hw; i <= hw; i++) { if ((Math.abs(i) > hw * .35 && (j + r) % 5 === 3) || (i === 0 && j < -r * .5)) continue; R(c, x + i * flip, y + j, 1, 1, j < -r * .2 ? g[2] : i * flip < 0 ? g[1] : g[0]); } } R(c, x, y - r + 2, 1, r * 2 - 2, g[3]); R(c, x - flip, y + r, 2, 5, '#2a6a3a'); };   // велике розрізане листя з дірками
      A(c, .4); R(c, 6, 33, 32, 3, '#04061a'); A(c, 1); lf(12, 18, 9, 1); lf(31, 15, 10, -1); lf(22, 24, 8, 1); return { cv, ox: 22, oy: 34 }; },
    agave(th) { const [cv, c] = mk(40, 28), g = ['#3a5a5a', '#5a8482', '#84b0a8', '#c8e8d8']; A(c, .35); R(c, 6, 25, 28, 3, '#04061a'); A(c, 1); for (let n = 0; n < 9; n++) { const a = -Math.PI * (n + .5) / 9, L = 13 + (n % 2) * 4; for (let i = 0; i < L; i++) { const w = Math.max(1, 5 * (1 - i / L)); R(c, 20 + Math.cos(a) * i - w / 2, 25 + Math.sin(a) * i * .9, w, 1.5, i > L - 2 ? '#6a2a2a' : Math.cos(a) < -.2 ? g[2] : Math.cos(a) > .3 ? g[0] : g[1]); } R(c, 20 + Math.cos(a) * 3, 25 + Math.sin(a) * 3, 1, 1, g[3]); }   // розетка товстих сизих листків із шипом на кінці
      return { cv, ox: 20, oy: 26 }; },
    drybush(th) { const [cv, c] = mk(34, 24); A(c, .3); R(c, 5, 21, 24, 3, '#04061a'); A(c, 1); for (let n = 0; n < 11; n++) { const a = -Math.PI * (n + .5) / 11, L = 10 + hh(n, th.v * 30) * 9; let x = 17, y = 22; for (let i = 0; i < L; i++) { x += Math.cos(a + (hh(n, i) - .5) * .8); y += Math.sin(a) * .95; R(c, x, y, 1.3, 1.3, i > L * .6 ? '#b8a070' : '#7a6444'); if (i === Math.round(L * .6)) R(c, x + (n % 2 ? 2 : -2), y - 1, 2, 1, '#9a8458'); } if (n % 3 === 0) R(c, x - 1, y - 1, 2, 2, '#8a9a5a'); }   // сухий гіллястий кущик, зрідка листочок
      return { cv, ox: 17, oy: 23 }; },
    srock(th) { const [cv, c] = mk(40, 26), b = th.v > .5; A(c, .35); R(c, 3, 23, 34, 3, '#04061a'); A(c, 1); R(c, 3, 10, 22, 14, '#9a8052'); R(c, 3, 10, 22, 4, '#c4a874'); R(c, 20, 13, 5, 11, '#6e5a38'); R(c, 16, b ? 3 : 7, 20, b ? 21 : 17, '#a88c5c'); R(c, 16, b ? 3 : 7, 20, 4, '#d4b884'); R(c, 32, b ? 7 : 10, 4, b ? 17 : 14, '#6e5a38'); R(c, 20, b ? 12 : 14, 8, 1, '#7a6440'); return { cv, ox: 20, oy: 24 }; },   // пісковиковий валун
    jar(th) { const [cv, c] = mk(18, 26); A(c, .35); R(c, 2, 23, 14, 3, '#04061a'); A(c, 1); for (let j = 0; j < 18; j++) { const w = 3 + 4.5 * Math.sin((j + 2) / 20 * 3.14); R(c, 9 - w, 6 + j, w * 2, 1, '#a8562e'); R(c, 9 - w, 6 + j, Math.max(1, w * .6), 1, '#d07a48'); R(c, 9 + w - 1.5, 6 + j, 1.5, 1, '#6e3418'); } R(c, 5, 3, 8, 3, '#8a4424'); R(c, 5, 3, 8, 1, '#d07a48'); R(c, 4, 13, 10, 1, '#6e3418'); return { cv, ox: 9, oy: 24 }; },   // глиняний глек
    log(th) { const [cv, c] = mk(62, 30), f = th.v > .5; A(c, .4); R(c, 4, 26, 54, 3, '#04061a'); A(c, 1); R(c, 4, 12, 50, 14, '#4a3222'); R(c, 4, 12, 50, 3, '#6e4c32'); R(c, 4, 23, 50, 3, '#2c1c12'); for (let x = 10; x < 50; x += 7) R(c, x, 15, 1, 8, '#2c1c12');
      for (let j = 0; j < 14; j++) { const w = Math.round(Math.sqrt(49 - (j - 7) * (j - 7)) * .55); R(c, 54 - w, 12 + j, w * 2, 1, '#c8a070'); } R(c, 53, 17, 2, 4, '#8a6a44'); R(c, 54, 18, 1, 2, '#5a4030');                                                      // торець із кільцями
      R(c, 8, 10, 18, 4, '#2f6a44'); R(c, 10, 9, 10, 2, '#44905a'); R(c, 30, 11, 9, 2, '#2f6a44');                                                                                                                                   // мох зверху
      for (const [x, y, w] of f ? [[14, 18, 9], [20, 21, 7], [36, 17, 10]] : [[28, 19, 9], [40, 21, 7]]) { R(c, x, y, w, 3, '#d8c8a8'); R(c, x + 1, y - 1, w - 2, 1, '#f0e4c8'); R(c, x, y + 2, w, 1, '#8a6a4a'); }                       // трутовики поличками
      return { cv, ox: 30, oy: 27 }; },
    stump(th) { const [cv, c] = mk(30, 26); A(c, .4); R(c, 3, 23, 24, 3, '#04061a'); A(c, 1); R(c, 6, 10, 18, 14, '#4a3222'); R(c, 6, 10, 3, 14, '#6e4c32'); R(c, 21, 10, 3, 14, '#2c1c12'); R(c, 3, 21, 6, 3, '#4a3222'); R(c, 21, 21, 6, 3, '#3a2618'); for (let j = 0; j < 7; j++) { const w = Math.round(Math.sqrt(12.25 - (j - 3.5) * (j - 3.5)) * 2.7); R(c, 15 - w, 6 + j, w * 2, 1, '#c8a070'); } R(c, 12, 8, 6, 1, '#8a6a44'); R(c, 14, 9, 2, 1, '#5a4030'); R(c, 7, 14, 6, 3, '#2f6a44'); if (th.v > .5) { R(c, 20, 3, 5, 3, '#e8dcc0'); R(c, 22, 6, 1, 3, '#c8b898'); }
      return { cv, ox: 15, oy: 24 }; },
    glowshroom(th) { const [cv, c] = mk(22, 16); for (const [x, y, w] of [[3, 8, 5], [10, 5, 7], [16, 10, 4]]) { R(c, x + (w >> 1), y + 2, 1, 14 - y - 2, '#c8f8e8'); R(c, x, y, w, 2, '#58e8c0'); R(c, x + 1, y - 1, w - 2, 1, '#b8fff0'); R(c, x, y + 2, w, 1, '#1f8a70'); } return { cv, ox: 11, oy: 14, glow: ['#58e8c0', 0, -6, 22, .5], pulse: true }; },   // дрібні гриби, що світяться в темряві
    basket(th) { const [cv, c] = mk(22, 20), fr = th.v > .5 ? ['#d83a3a', '#ff8a7a'] : ['#e8c83a', '#fff0a0']; A(c, .35); R(c, 2, 17, 18, 3, '#04061a'); A(c, 1); for (const [x, y] of [[5, 5], [10, 3], [14, 6], [8, 7]]) { R(c, x, y, 4, 4, fr[0]); R(c, x, y, 2, 1, fr[1]); } R(c, 3, 9, 16, 9, '#a07a48'); R(c, 3, 9, 16, 2, '#c8a068'); for (let x = 5; x < 18; x += 3) R(c, x, 11, 1, 6, '#6e5030'); R(c, 4, 13, 14, 1, '#6e5030'); R(c, 4, 17, 14, 1, '#5a4024'); return { cv, ox: 11, oy: 18 }; },   // кошик з урожаєм
    barrel(th) { const [cv, c] = mk(22, 28); A(c, .35); R(c, 2, 25, 18, 3, '#04061a'); A(c, 1); for (let j = 0; j < 20; j++) { const w = 7 + 2 * Math.sin((j + 1) / 21 * 3.14); R(c, 11 - w, 5 + j, w * 2, 1, '#7a5638'); R(c, 11 - w, 5 + j, 2, 1, '#a87a52'); R(c, 11 + w - 2, 5 + j, 2, 1, '#4a321e'); } for (const y of [8, 21]) { R(c, 2, y, 18, 2, '#6a6a7a'); R(c, 2, y, 18, 1, '#9a9aae'); } R(c, 5, 4, 12, 2, '#2470b4'); R(c, 6, 4, 6, 1, '#7fdcff'); return { cv, ox: 11, oy: 26 }; },   // діжка з дощовою водою
    crate(th) { const [cv, c] = mk(26, 22), col = th.v > .66 ? ['#e8782a', '#ffb060'] : th.v > .33 ? ['#8a2a5a', '#c85a8a'] : ['#c8b070', '#f0e0a0']; A(c, .35); R(c, 2, 19, 22, 3, '#04061a'); A(c, 1); for (const [x, y] of [[5, 5], [10, 4], [15, 5], [8, 7], [13, 7]]) { R(c, x, y, 5, 4, col[0]); R(c, x, y, 3, 1, col[1]); R(c, x + 2, y - 2, 1, 2, '#3f9a4a'); } R(c, 3, 9, 20, 11, '#8a6a44'); R(c, 3, 9, 20, 2, '#b08a5c'); R(c, 3, 13, 20, 1, '#5e4428'); R(c, 3, 17, 20, 1, '#5e4428'); R(c, 3, 9, 2, 11, '#6e5234'); R(c, 21, 9, 2, 11, '#5e4428'); return { cv, ox: 13, oy: 20 }; },   // ящик з урожаєм
    wheelbarrow(th) { const [cv, c] = mk(40, 26); A(c, .35); R(c, 4, 23, 30, 3, '#04061a'); A(c, 1); R(c, 8, 8, 22, 9, '#4a7a8a'); R(c, 8, 8, 22, 2, '#7ab0c0'); R(c, 10, 17, 18, 2, '#2e5260'); R(c, 10, 5, 18, 4, '#3a2a1e'); R(c, 13, 4, 8, 2, '#5a4030'); R(c, 28, 11, 11, 2, '#8a6a44'); R(c, 20, 19, 2, 5, '#3a3a44'); blob(c, 9, 20, 4, '#22222c'); R(c, 8, 19, 2, 2, '#9a9aa8'); return { cv, ox: 18, oy: 24 }; },   // тачка із землею
    compost(th) { const [cv, c] = mk(38, 26); A(c, .35); R(c, 3, 23, 32, 3, '#04061a'); A(c, 1); for (let j = 0; j < 14; j++) { const w = 4 + j * 1.1; R(c, 19 - w, 9 + j, w * 2, 1, j % 3 ? '#3a2a1e' : '#4a3626'); } for (const [x, y, col] of [[14, 12, '#6a8a3a'], [22, 15, '#b8903a'], [17, 18, '#8a5a2a'], [25, 20, '#6a8a3a'], [11, 20, '#c8c0a8']]) R(c, x, y, 3, 2, col); for (const x of [3, 33]) { R(c, x, 8, 2, 16, '#6e5234'); R(c, x, 8, 1, 16, '#a07a50'); } R(c, 3, 14, 32, 1, '#6e5234'); R(c, 3, 20, 32, 1, '#5e4428'); A(c, .3); R(c, 17, 3, 2, 5, '#dff4ff'); R(c, 21, 5, 2, 4, '#dff4ff'); A(c, 1); return { cv, ox: 19, oy: 24 }; },   // компостна купа парує
    sheaf(th) { const [cv, c] = mk(24, 34); A(c, .35); R(c, 2, 31, 20, 3, '#04061a'); A(c, 1); for (let n = 0; n < 9; n++) { const dx = (n - 4) * 1.1; for (let j = 0; j < 26; j++) R(c, 11 + dx * (j < 12 ? 1 - j / 14 : (j - 10) / 8) * 1.6, 31 - j, 2, 1, (n + (j > 18)) % 2 ? '#c8a848' : '#a88a36'); R(c, 9 + dx * 2.6, 2 + (n % 3), 3, 5, '#e8cc68'); } R(c, 7, 17, 10, 2, '#7a5a2a'); return { cv, ox: 12, oy: 32 }; },   // сніп
    haystack(th) { const [cv, c] = mk(44, 36); A(c, .35); R(c, 3, 33, 38, 3, '#04061a'); A(c, 1); for (let j = 0; j < 28; j++) { const w = 6 + 14 * Math.sin(Math.min(1, (j + 2) / 22) * 1.57); R(c, 22 - w, 5 + j, w * 2, 1, j % 4 ? '#b89a44' : '#9a7e32'); R(c, 22 - w, 5 + j, 3, 1, '#dcc070'); R(c, 22 + w - 3, 5 + j, 3, 1, '#7a6226'); } for (let n = 0; n < 14; n++) R(c, 8 + hh(n, 3) * 28, 9 + hh(n, 4) * 22, 1, 4, '#e8d488'); return { cv, ox: 22, oy: 34 }; },   // копиця
    sack(th) { const [cv, c] = mk(20, 24); A(c, .35); R(c, 2, 21, 16, 3, '#04061a'); A(c, 1); for (let j = 0; j < 16; j++) { const w = 5 + 3 * Math.sin((j + 3) / 19 * 3.14); R(c, 10 - w, 6 + j, w * 2, 1, '#a89468'); R(c, 10 - w, 6 + j, 2, 1, '#c8b88a'); R(c, 10 + w - 2, 6 + j, 2, 1, '#6e5e3e'); } R(c, 7, 3, 6, 3, '#a89468'); R(c, 6, 6, 8, 1, '#5e4428'); R(c, 7, 12, 6, 4, '#7a6a48'); return { cv, ox: 10, oy: 22 }; },   // мішок із зерном
    pot(th) { const [cv, c] = mk(22, 26), g = th.v > .5 ? ['#2f8a52', '#5cc070'] : ['#6a5aa8', '#a898e0']; A(c, .35); R(c, 3, 23, 16, 3, '#04061a'); A(c, 1); for (let n = 0; n < 7; n++) { const a = -Math.PI * (n + .5) / 7; for (let i = 0; i < 9; i++) R(c, 11 + Math.cos(a) * i, 13 + Math.sin(a) * i, 2, 2, i > 5 ? g[1] : g[0]); } R(c, 5, 13, 12, 3, '#b0603a'); R(c, 5, 13, 12, 1, '#d88a5c'); for (let j = 0; j < 8; j++) R(c, 6 + j * .3, 16 + j, 10 - j * .6, 1, j % 5 ? '#a05430' : '#8a4424'); R(c, 6, 16, 2, 8, '#c8744a'); return { cv, ox: 11, oy: 24 }; },   // глиняний горщик із травами
    hedge(th) { const [cv, c] = mk(34, 18), g = ['#0f3a24', '#1a5a34', '#2a7a46', '#4aa060']; A(c, .35); R(c, 2, 15, 30, 3, '#04061a'); A(c, 1); R(c, 2, 5, 30, 11, g[1]); R(c, 3, 4, 28, 2, g[2]); R(c, 2, 13, 30, 3, g[0]); for (let n = 0; n < 16; n++) R(c, 3 + hh(n, th.v * 9) * 27, 5 + hh(n, 5) * 8, 2, 2, n % 3 ? g[2] : g[3]); return { cv, ox: 17, oy: 16 }; },   // низький стрижений живопліт
    seedtray(th) { const [cv, c] = mk(34, 34); A(c, .35); R(c, 2, 31, 30, 3, '#04061a'); A(c, 1); for (const x of [3, 29]) { R(c, x, 4, 2, 28, '#6a6a7a'); R(c, x, 4, 1, 28, '#9a9aae'); } for (const y of [9, 19, 29]) { R(c, 3, y, 28, 2, '#5a5a6a'); R(c, 5, y - 3, 24, 3, '#2a2a34'); for (let x = 6; x < 28; x += 4) { R(c, x + 1, y - 6, 1, 3, '#3f9a4a'); R(c, x, y - 7, 3, 1, '#6ad070'); } } return { cv, ox: 17, oy: 32 }; },   // стелаж із розсадою в касетах
    can(th) { const [cv, c] = mk(22, 18); A(c, .35); R(c, 2, 15, 18, 3, '#04061a'); A(c, 1); R(c, 6, 5, 9, 11, '#4a8a7a'); R(c, 6, 5, 2, 11, '#7ac0b0'); R(c, 13, 5, 2, 11, '#2e5e52'); R(c, 6, 5, 9, 1, '#2e5e52'); for (let i = 0; i < 7; i++) R(c, 15 + i, 10 - i, 2, 2, '#4a8a7a'); R(c, 20, 2, 2, 3, '#7ac0b0'); R(c, 2, 7, 4, 2, '#2e5e52'); R(c, 2, 7, 2, 6, '#2e5e52'); return { cv, ox: 10, oy: 16 }; },   // лійка
    valve(th) { const [cv, c] = mk(26, 30); A(c, .35); R(c, 3, 27, 20, 3, '#04061a'); A(c, 1); R(c, 4, 18, 18, 9, '#2a8aa8'); R(c, 4, 18, 18, 2, '#8aeaff'); R(c, 4, 25, 18, 2, '#0c3a4c'); R(c, 11, 10, 4, 9, '#3a3670'); R(c, 11, 10, 1, 9, '#6d68b2'); R(c, 6, 6, 14, 5, '#d83a4a'); R(c, 6, 6, 14, 1, '#ff8a92'); R(c, 6, 10, 14, 1, '#7a1a26'); R(c, 12, 7, 2, 3, '#7a1a26');
      R(c, 17, 12, 8, 8, '#1a1838'); R(c, 18, 13, 6, 6, '#e8f4f0'); R(c, 21, 14, 1, 3, '#d83a4a'); R(c, 20, 16, 2, 1, '#1a1838');                                                                // манометр
      R(c, 1, 14, 6, 11, '#34123f'); R(c, 1, 14, 6, 1, '#ffb0f0'); R(c, 2, 16, 1, 1, '#7aff9a'); R(c, 4, 16, 1, 1, '#ffd23a'); R(c, 2, 19, 3, 1, '#9a3ab0');                                         // розподільна коробка живлення з лампочками стану
      return { cv, ox: 13, oy: 28 }; },   // вентиль із маховиком і манометром на відводі сектора
    probe() { const [cv, c] = mk(12, 18); R(c, 5, 8, 2, 9, '#9a9aae'); R(c, 5, 8, 1, 9, '#d0d0e0'); R(c, 4, 16, 4, 1, '#1a1838'); R(c, 1, 1, 10, 8, '#1a1838'); R(c, 2, 2, 8, 6, '#2a2748'); R(c, 3, 3, 4, 3, '#3be8ff'); R(c, 3, 3, 4, 1, '#c8f8ff'); return { cv, ox: 6, oy: 17 }; },   // щуп вологості ґрунту біля ложа: екранчик і лампочка стану (лампочку малює сцена)
    sprinkler() { const [cv, c] = mk(22, 44); A(c, .35); R(c, 3, 41, 16, 3, '#04061a'); A(c, 1); R(c, 10, 10, 2, 30, '#6a6a7a'); R(c, 10, 10, 1, 30, '#b0b0c4'); for (const d of [-1, 1]) for (let i = 0; i < 8; i++) R(c, 10 + d * i, 34 + i, 2, 1, '#4a4a5a'); R(c, 6, 5, 10, 6, '#2a8aa8'); R(c, 6, 5, 10, 2, '#8aeaff'); R(c, 6, 9, 10, 2, '#0c3a4c'); R(c, 2, 6, 4, 2, '#8aeaff'); R(c, 16, 6, 4, 2, '#8aeaff'); R(c, 9, 2, 4, 3, '#1a1838'); return { cv, ox: 11, oy: 42 }; },   // дощувалка на стійці
    mast() { const [cv, c] = mk(24, 62); A(c, .35); R(c, 4, 59, 16, 3, '#04061a'); A(c, 1); R(c, 11, 10, 2, 50, '#6a6a7a'); R(c, 11, 10, 1, 50, '#b0b0c4'); R(c, 4, 18, 16, 2, '#4a4a5a'); R(c, 3, 20, 5, 6, '#e8e8f0'); R(c, 3, 20, 5, 1, '#ffffff'); R(c, 3, 22, 5, 1, '#9a9aae'); R(c, 3, 24, 5, 1, '#9a9aae'); R(c, 16, 20, 5, 5, '#1a1838'); R(c, 17, 21, 3, 2, '#ffd23a'); R(c, 8, 34, 8, 8, '#1a1838'); R(c, 9, 35, 6, 4, '#3be8ff'); R(c, 9, 40, 2, 1, '#7aff9a'); return { cv, ox: 12, oy: 60 }; },   // метеостійка: анемометр (крутиться — малює сцена), датчик світла, екранована будка
    cam() { const [cv, c] = mk(14, 40); A(c, .35); R(c, 2, 37, 10, 3, '#04061a'); A(c, 1); R(c, 6, 8, 2, 30, '#3a3670'); R(c, 6, 8, 1, 30, '#6d68b2'); R(c, 4, 36, 6, 2, '#1a1838'); R(c, 5, 6, 4, 3, '#1a1838'); return { cv, ox: 7, oy: 38 }; },   // камера на стовпчику (голову, що стежить за Nexi, малює сцена)
    funnel() { const [cv, c] = mk(14, 16); R(c, 5, 6, 4, 9, '#a07a50'); R(c, 5, 6, 1, 9, '#c8a070'); R(c, 2, 2, 10, 4, '#b08a5c'); R(c, 2, 2, 10, 1, '#dcc088'); R(c, 4, 3, 6, 2, '#2a1f14'); return { cv, ox: 7, oy: 15 }; },   // лійка-заливка підґрунтового поливу
    hoop(th) { const w = th.w, h = th.h, [cv, c] = mk(w + 4, h + 4); for (let a = 0; a <= 1.001; a += .004) { const x = 2 + w / 2 - Math.cos(a * Math.PI) * w / 2, y = 2 + h * .32 - Math.sin(a * Math.PI) * h * .3; R(c, x, y, 2, 2, a < .5 ? '#e8e8f4' : '#9a9aae'); } R(c, 2, h * .32, 2, h * .68, '#e8e8f4'); R(c, w, h * .32, 2, h * .68, '#9a9aae'); for (const u of [.3, .5, .7]) for (let y = h * .32 - Math.sin(u * Math.PI) * h * .3 + 4; y < h - 8; y += 3) R(c, 2 + w * u, y, 1, 2, '#c8c0a8'); A(c, .12); R(c, 4, h * .1, w - 4, 2, '#ffffff'); A(c, 1); return { cv, ox: w / 2 + 2, oy: h + 2 }; },   // дуга каркаса теплиці над ложем і шнури, по яких в'ються рослини
    pergola() { const [cv, c] = mk(72, 78), G2 = ['#1a5a30', '#2f8a48', '#5ab860']; A(c, .35); R(c, 4, 74, 64, 4, '#04061a'); A(c, 1); for (const x of [8, 60]) { R(c, x, 18, 4, 58, '#6e5234'); R(c, x, 18, 1, 58, '#a07a50'); } for (const x of [20, 48]) { R(c, x, 12, 3, 50, '#5a4228'); R(c, x, 12, 1, 50, '#8a6a44'); }
      R(c, 2, 14, 68, 4, '#7a5a38'); R(c, 2, 14, 68, 1, '#b08a5c'); R(c, 14, 8, 44, 4, '#6e5234'); R(c, 14, 8, 44, 1, '#a07a50'); for (let x = 6; x < 68; x += 8) R(c, x, 10, 2, 9, '#5a4228');
      for (let n = 0; n < 26; n++) { const x = 4 + hh(n, 1) * 62, y = 4 + hh(n, 2) * 16; R(c, x, y, 5, 4, G2[n % 3]); R(c, x + 1, y - 1, 3, 1, G2[2]); } for (const [x, y] of [[16, 22], [30, 20], [44, 23], [56, 21]]) for (let j = 0; j < 5; j++) { const w = 4 - j * .7; R(c, x - w, y + j * 2, w * 2, 2, j % 2 ? '#6a3a9a' : '#8a5ac0'); R(c, x - w, y + j * 2, 1, 1, '#c8a8f0'); }
      return { cv, ox: 36, oy: 75 }; },   // пергола з виноградом
    /* ---- КОМУНІКАЦІЇ ГРИБНОГО КУПОЛА (02.01, крок 2). Стоять усередині купола (bio_layout.js, gear); живе — у сцені (care). ---- */
    /** Охолоджувач енокі: шафка з вентилятором і екранчиком, угорі — обмерзлий повітровід, що вигинається до пляшок і ллє на них холод. */
    mchill() { const [cv, c] = mk(48, 63); A(c, .35); R(c, 4, 58, 34, 4, '#04061a'); A(c, 1);
      R(c, 6, 54, 28, 5, '#14122a'); R(c, 7, 54, 26, 1, '#6a65a8');
      R(c, 5, 20, 30, 35, '#14122a'); R(c, 6, 21, 28, 33, '#3a3868'); R(c, 6, 21, 3, 33, '#6a65a8'); R(c, 30, 21, 4, 33, '#2a2748');
      R(c, 4, 17, 32, 4, '#14122a'); R(c, 5, 17, 30, 1, '#c8c4f0'); R(c, 5, 18, 30, 2, '#4a4686');
      for (let j = -9; j <= 9; j++) { const hw = Math.round(Math.sqrt(81 - j * j)); R(c, 20 - hw, 32 + j, hw * 2, 1, '#14122a'); }
      for (let j = -7; j <= 7; j++) { const hw = Math.round(Math.sqrt(56 - j * j)); R(c, 20 - hw, 32 + j, hw * 2, 1, j % 3 ? '#0a0920' : '#4a4686'); }   // решітка вентилятора
      R(c, 18, 30, 4, 4, '#2a2748'); R(c, 19, 31, 2, 2, '#8aeaff');
      R(c, 8, 44, 16, 8, '#14122a'); R(c, 9, 45, 14, 6, '#0a0920'); R(c, 27, 45, 5, 5, '#14122a');                                                           // екранчик температури й вогник компресора (живі — у сцені)
      A(c, .85); R(c, 6, 53, 28, 1, '#8aeaff'); A(c, 1);
      R(c, 15, 6, 10, 12, '#14122a'); R(c, 16, 7, 8, 11, '#9a96d0'); R(c, 16, 7, 2, 11, '#e8e4ff'); R(c, 16, 11, 8, 1, '#6a65a8'); R(c, 16, 15, 8, 1, '#6a65a8');
      R(c, 15, 3, 27, 9, '#14122a'); R(c, 16, 4, 25, 7, '#9a96d0'); R(c, 16, 4, 25, 2, '#e8e4ff'); for (const x of [23, 29, 35]) R(c, x, 4, 1, 7, '#6a65a8');
      R(c, 37, 3, 10, 16, '#14122a'); R(c, 38, 4, 8, 14, '#6a65a8'); R(c, 38, 4, 2, 14, '#a8a4e0'); R(c, 38, 15, 8, 3, '#0a0920'); R(c, 39, 17, 6, 1, '#8aeaff');
      for (const [x, w] of [[18, 3], [25, 2], [31, 4], [40, 3]]) R(c, x, 3, w, 1, '#ffffff'); for (const [x, h] of [[20, 3], [27, 2], [33, 4]]) R(c, x, 12, 1, h, '#dff4ff');   // іній та бурульки на повітроводі
      return { cv, ox: 20, oy: 61, glow: ['#8aeaff', 10, -30, 26, .2] }; },
    /** Купіль для колод шиїтаке: овальна ванна з холодною водою, у ній лежить колода (видно зріз і молоді грибочки на корі), кран і термометр. */
    msoak() { const [cv, c] = mk(64, 46), pe = (x0, y0, a, b, col) => { for (let j = -b; j <= b; j++) { const hw = Math.round(a * Math.sqrt(Math.max(0, 1 - j * j / (b * b)))); if (hw > 0) R(c, x0 - hw, y0 + j, hw * 2, 1, col); } };
      A(c, .35); pe(32, 39, 31, 6, '#04061a'); A(c, 1);
      pe(32, 35, 29, 9, '#14122a'); R(c, 3, 21, 58, 14, '#14122a'); pe(32, 34, 28, 8, '#2a2748'); R(c, 4, 21, 56, 13, '#2a2748'); R(c, 4, 21, 3, 13, '#4a4686'); R(c, 54, 21, 6, 13, '#1c1938');
      for (const x of [14, 26, 38, 50]) R(c, x, 26, 1, 14, '#1c1938'); A(c, .85); R(c, 4, 31, 56, 1, '#b48cff'); A(c, 1);                                        // клепки ванни й неонова нитка
      pe(32, 21, 29, 9, '#14122a'); pe(32, 21, 28, 8, '#8480c4'); pe(32, 20, 27, 7, '#c8c4f0'); pe(32, 21, 26, 7, '#14122a'); pe(32, 22, 25, 6, '#1c5a9a'); pe(32, 22, 23, 5, '#2c7cc4');
      R(c, 15, 16, 31, 8, '#14122a'); R(c, 16, 17, 29, 6, '#6a4a2c'); R(c, 16, 17, 29, 1, '#9a744a'); for (const [x, y, w] of [[21, 19, 3], [29, 20, 4], [37, 18, 2], [33, 19, 2]]) R(c, x, y, w, 1, '#4a3018');   // колода
      R(c, 44, 16, 4, 8, '#14122a'); R(c, 44, 17, 3, 6, '#d8b888'); R(c, 45, 19, 1, 2, '#9a744a');                                                           // зріз
      for (const [x, w] of [[22, 4], [33, 5]]) { R(c, x, 13, w, 3, '#14122a'); R(c, x, 13, w, 2, '#8a5a34'); R(c, x + 1, 13, w - 2, 1, '#b8845a'); R(c, x + 1, 15, 2, 2, '#e8dcc0'); }   // молоді шиїтаке на корі
      A(c, .6); R(c, 16, 21, 29, 3, '#2c7cc4'); A(c, .7); R(c, 14, 21, 33, 1, '#bfeaff'); A(c, 1);                                                           // низ колоди під водою, пінка по ватерлінії
      R(c, 7, 3, 4, 17, '#14122a'); R(c, 8, 4, 1, 16, '#9a96d0'); R(c, 7, 2, 14, 5, '#14122a'); R(c, 8, 3, 12, 2, '#9a96d0'); R(c, 8, 3, 12, 1, '#e8e4ff'); R(c, 17, 6, 4, 4, '#14122a'); R(c, 18, 8, 2, 1, '#8aeaff');   // кран
      R(c, 53, 7, 5, 15, '#14122a'); R(c, 54, 8, 3, 11, '#e8e4ff'); R(c, 55, 13, 1, 6, '#5ad8ff'); R(c, 54, 19, 3, 2, '#5ad8ff');                                    // термометр
      return { cv, ox: 32, oy: 41, glow: ['#5ab8f0', 0, -18, 28, .16] }; },
    /** Пульт грибної зони: стійка з екраном; три рядки — вологість (крапля), температура (термометр), вуглекислий газ (хмарка). Числа малює сцена. */
    mpanel() { const [cv, c] = mk(36, 61), col = '#b48cff'; A(c, .35); R(c, 8, 57, 20, 3, '#04061a'); A(c, 1);
      R(c, 10, 54, 16, 4, '#14122a'); R(c, 11, 54, 14, 1, '#6a65a8'); R(c, 16, 31, 4, 24, '#14122a'); R(c, 17, 31, 1, 24, '#8480c4');
      R(c, 2, 2, 32, 30, '#14122a'); R(c, 3, 3, 30, 28, '#6a65a8'); R(c, 4, 4, 28, 26, '#120d28'); R(c, 4, 4, 28, 1, col); R(c, 3, 3, 4, 1, '#e8e4ff'); R(c, 3, 3, 1, 4, '#e8e4ff');
      R(c, 5, 13, 26, 1, '#2a2552'); R(c, 5, 21, 26, 1, '#2a2552');
      R(c, 7, 6, 1, 2, '#8aeaff'); R(c, 6, 8, 3, 3, '#8aeaff'); R(c, 7, 11, 1, 1, '#8aeaff'); R(c, 6, 9, 1, 1, '#e8fcff');                                       // крапля
      R(c, 7, 15, 1, 3, '#ffb0e0'); R(c, 6, 18, 3, 2, '#ff5ad6');                                                                                           // термометр
      R(c, 7, 23, 2, 1, '#7aff9a'); R(c, 6, 24, 4, 3, '#7aff9a'); R(c, 9, 25, 2, 2, '#7aff9a');                                                               // хмарка газу
      return { cv, ox: 18, oy: 59, glow: [col, 0, -42, 24, .22] }; },
    /** Портрети для карток: форсунка туману зблизька (шматок ребра, корпус, факел туману) і витяжка з фільтром. */
    mfog() { const [cv, c] = mk(56, 56); for (let i = 0; i < 56; i++) { const y = 30 - Math.round(i * .42); R(c, i, y, 1, 7, '#2a2748'); R(c, i, y + 1, 1, 2, '#c8c4f0'); R(c, i, y + 6, 1, 1, '#7adfff'); }
      R(c, 19, 22, 18, 12, '#17142e'); R(c, 20, 23, 16, 10, '#9a96d0'); R(c, 20, 23, 16, 2, '#e8e4ff'); R(c, 32, 25, 3, 8, '#6a65a8'); R(c, 24, 34, 8, 6, '#17142e'); R(c, 25, 34, 6, 5, '#6a65a8'); R(c, 26, 39, 4, 2, '#8aeaff');
      for (let n = 0; n < 46; n++) { const u = hh(n, 3), y = 42 + u * 13, x = 28 + (hh(n, 4) - .5) * (4 + u * 34); A(c, .85 - u * .6); R(c, x, y, u > .6 ? 2 : 1, 1, '#e8fcff'); } A(c, 1);
      return { cv, ox: 28, oy: 56 }; },
    mvent() { const [cv, c] = mk(72, 50); for (let x = 0; x < 72; x++) { const y = 34 + Math.round(Math.pow((x - 36) / 36, 2) * 12); R(c, x, y - 4, 1, 9, '#2a2748'); R(c, x, y - 2, 1, 3, '#8480c4'); } ventArt(c, 36, 34); return { cv, ox: 36, oy: 50 }; },
    shroomrack() { const [cv, c] = mk(52, 70); A(c, .35); R(c, 3, 66, 46, 4, '#04061a'); A(c, 1); for (const x of [4, 45]) { R(c, x, 6, 3, 62, '#4a4a5a'); R(c, x, 6, 1, 62, '#8a8a9e'); } R(c, 4, 4, 44, 3, '#6a6a7a');
      [[18, ['#f0ece0', '#c8c0b0']], [36, ['#a8b4c8', '#7a88a0']], [54, ['#8a5a3a', '#5a3a22']]].forEach(([y, col], k) => { R(c, 4, y, 44, 3, '#5a5a6a'); R(c, 4, y, 44, 1, '#9a9aae'); R(c, 7, y - 5, 38, 5, k === 2 ? '#5a3c26' : '#2a1f1c'); for (let n = 0; n < 7; n++) { const x = 9 + n * 5 + (k % 2) * 2, hgt = 3 + (n * 7 + k) % 4; R(c, x + 1, y - 5 - hgt, 2, hgt, '#e8e0d0'); R(c, x - 1, y - 7 - hgt, 6, 3, col[0]); R(c, x - 1, y - 5 - hgt, 6, 1, col[1]); } });
      R(c, 22, 7, 8, 2, '#2a8aa8'); R(c, 25, 9, 2, 2, '#8aeaff'); return { cv, ox: 26, oy: 67 }; },   // стелаж грибниці: печериця, глива, шиїтаке ярусами, зверху туманний форсунок
    dune(th) { const [cv, c] = mk(84, 34), P = ['#b89a62', '#9a8050', '#d4b87e', '#7a6440']; for (let j = 0; j < 30; j++) { const u = j / 30, w = 40 * Math.sqrt(Math.max(0, 1 - Math.pow(1 - u, 2.2))); R(c, 42 - w, 3 + j, w * 2, 1, P[0]); R(c, 42 - w, 3 + j, w * .9 + (th.v > .5 ? 6 : -4) + Math.sin(j * .5) * 3, 1, P[2]); R(c, 42 + w - 5, 3 + j, 5, 1, P[1]); } for (let j = 8; j < 30; j += 5) for (let x = 12; x < 70; x += 3) R(c, x, j + Math.round(Math.sin(x * .2 + j) * 1.5), 2, 1, P[3]); return { cv, ox: 42, oy: 32 }; },   // дюна: навітряний бік світлий, брижі
    well() { const [cv, c] = mk(44, 52); A(c, .35); R(c, 4, 48, 36, 4, '#04061a'); A(c, 1); for (const x of [6, 34]) { R(c, x, 6, 4, 34, '#6e5234'); R(c, x, 6, 1, 34, '#a07a50'); } R(c, 3, 3, 38, 5, '#8a4a2a'); R(c, 3, 3, 38, 1, '#c87a4a'); R(c, 10, 14, 24, 3, '#5a4228'); R(c, 21, 17, 1, 12, '#c8b888'); R(c, 18, 28, 8, 7, '#6a6a7a'); R(c, 18, 28, 8, 1, '#b0b0c4');
      for (let j = 0; j < 14; j++) { R(c, 4, 36 + j, 36, 1, j % 5 ? '#b0925a' : '#7a6238'); } R(c, 4, 36, 36, 2, '#e0c68c'); for (let x = 8; x < 40; x += 9) R(c, x, 38, 1, 12, '#7a6238'); R(c, 8, 33, 28, 4, '#12506a'); R(c, 10, 34, 10, 1, '#8aeaff'); return { cv, ox: 22, oy: 49 }; },   // колодязь оази
    awning() { const [cv, c] = mk(72, 58); A(c, .4); R(c, 6, 50, 60, 6, '#04061a'); A(c, 1); for (const x of [6, 62]) { R(c, x, 14, 3, 42, '#6e5234'); R(c, x, 14, 1, 42, '#a07a50'); } for (const x of [18, 50]) R(c, x, 8, 2, 36, '#5a4228'); for (let x = 4; x < 68; x += 2) { const sag = Math.round(Math.sin((x - 4) / 64 * 3.1416) * 5), col = ((x - 4) >> 3) % 2 ? '#d8c8a0' : '#c05a3a'; R(c, x, 8 + sag, 2, 9, col); R(c, x, 8 + sag, 2, 1, '#f0e4c0'); R(c, x, 16 + sag, 2, 1, '#7a3a22'); } return { cv, ox: 36, oy: 55 }; },   // смугастий навіс, що дає тінь
    tfall() { const [cv, c] = mk(64, 84), RK = ['#3a4a44', '#4e625a', '#6a8276', '#2a3632']; A(c, .35); R(c, 4, 80, 56, 4, '#04061a'); A(c, 1); for (let j = 0; j < 62; j++) { const w = 14 + 12 * Math.sin(Math.min(1, j / 40) * 1.57) + (hh(j >> 3, 4) - .5) * 6; R(c, 32 - w, 6 + j, w * 2, 1, RK[(j >> 3) % 2]); R(c, 32 - w, 6 + j, 4, 1, RK[2]); R(c, 32 + w - 4, 6 + j, 4, 1, RK[3]); if (j % 8 === 0) R(c, 32 - w + 4, 6 + j, w * 2 - 8, 1, RK[3]); }
      for (const [x, y] of [[12, 30], [44, 22], [50, 46], [16, 50]]) { R(c, x, y, 8, 4, '#2f7a4a'); R(c, x + 1, y - 1, 5, 1, '#5ab070'); } R(c, 24, 6, 16, 4, '#2470b4'); R(c, 24, 6, 16, 1, '#8aeaff'); R(c, 26, 10, 12, 58, '#1c5a9a');                    // уступ, з якого падає вода (струмені малює сцена)
      for (let j = 0; j < 12; j++) { const w = 26 - Math.abs(j - 5) * 1.2; R(c, 32 - w, 68 + j, w * 2, 1, j < 3 ? '#5a7268' : '#17608c'); } R(c, 10, 70, 44, 2, '#2a86a8'); return { cv, ox: 32, oy: 81 }; },   // скеля з водоспадом і теплим плесом
    spiral() { const [cv, c] = mk(64, 46), ST = ['#7a7a84', '#a4a4ae', '#4e4e58'], HB = ['#2f8a52', '#5cc070', '#6a5aa8', '#a898e0', '#3a9a6a']; A(c, .35); R(c, 4, 42, 56, 4, '#04061a'); A(c, 1);
      [[30, 28, 30], [24, 22, 18], [16, 14, 8]].forEach(([w, rx, y], k) => { for (let j = 0; j < 12; j++) { const hw = w * Math.sqrt(Math.max(0, 1 - Math.pow((j - 2) / 10, 2))) ; R(c, 32 - hw + k * 3, y + j, hw * 2, 1, j < 3 ? '#3a2a1e' : ST[0]); if (j >= 3) { R(c, 32 - hw + k * 3, y + j, 3, 1, ST[1]); if (j % 4 === 3) R(c, 32 - hw + k * 3, y + j, hw * 2, 1, ST[2]); } } for (let n = 0; n < 6 - k; n++) { const x = 32 + k * 3 - w + 5 + n * (w * 2 - 10) / (5 - k), col = HB[(n + k * 2) % 5]; R(c, x, y - 4, 4, 6, col); R(c, x + 1, y - 6, 2, 2, HB[(n + k * 2 + 1) % 5]); } });
      return { cv, ox: 32, oy: 43 }; },   // кам'яна спіраль для трав: нагорі сухо й сонячно, внизу волого
    windmill() { const [cv, c] = mk(44, 76); A(c, .35); R(c, 6, 72, 32, 4, '#04061a'); A(c, 1); for (let j = 0; j < 52; j++) { const w = 6 + j * .14; R(c, 22 - w, 22 + j, w * 2, 1, j % 6 ? '#8a6a44' : '#6e5234'); R(c, 22 - w, 22 + j, 2, 1, '#b08a5c'); R(c, 22 + w - 2, 22 + j, 2, 1, '#5a4228'); } for (let j = 0; j < 8; j++) R(c, 22 - 8 + j, 14 + j, 16 - j * 2 + 2 * j, 1, '#8a4a2a'); R(c, 12, 14, 20, 9, '#a85a36'); R(c, 12, 14, 20, 2, '#d08458'); R(c, 18, 56, 8, 18, '#3a2a1e'); R(c, 19, 40, 6, 6, '#1a1838'); R(c, 20, 41, 4, 4, '#ffd27a'); return { cv, ox: 22, oy: 73 }; },   // млинок-вітрячок (крила крутить сцена)
    scarebot() { const [cv, c] = mk(30, 50); A(c, .35); R(c, 4, 46, 22, 4, '#04061a'); A(c, 1); R(c, 14, 14, 2, 34, '#6e5234'); R(c, 2, 20, 26, 2, '#6e5234'); R(c, 6, 18, 18, 14, '#7a5a8a'); R(c, 6, 18, 18, 2, '#a888b8'); R(c, 6, 30, 18, 2, '#4a3458'); for (const x of [2, 24]) R(c, x, 22, 4, 6, '#c8a848'); R(c, 9, 4, 12, 12, '#9a9aae'); R(c, 9, 4, 12, 2, '#d0d0e0'); R(c, 7, 2, 16, 3, '#c8a848'); R(c, 11, 8, 3, 3, '#3be8ff'); R(c, 16, 8, 3, 3, '#3be8ff'); R(c, 12, 13, 6, 1, '#1a1838'); return { cv, ox: 15, oy: 47, glow: ['#3be8ff', 0, -38, 12, .3] }; },   // опудало-робот
    /* жмуток високої трави під задньою скелею (власник 29.12: «під скалу трошки травички насади, щоб там не починалися прямо»); th.warm — лугова, світліша (сад) */
    tgrass(th) { const [cv, c] = mk(44, 40), g = th.warm ? ['#1c5a2c', '#2f8a44', '#58b85a', '#8ad870'] : ['#123e30', '#1c5e46', '#2f8a62', '#52b888'], n = 9 + Math.floor(th.v * 6);
      A(c, .35); R(c, 8, 36, 28, 3, '#04061a'); A(c, 1);
      for (let i = 0; i < n; i++) { const bx = 8 + i * 28 / n + hh(i, th.v * 50) * 3, L = 14 + hh(i, 3 + th.v * 9) * 20, lean = ((i + .5) / n - .5) * .9 + (hh(i, 8 + th.v * 7) - .5) * .5, k = Math.floor(hh(i, th.v * 31) * 3);
        for (let j = 0; j < L; j += 2) R(c, Math.round((bx + lean * j * (.4 + j / L * .9)) / 2) * 2, 36 - j, 2, 2, g[j > L * .7 ? Math.min(3, k + 1) : k]); }
      if (th.warm && th.v * 100 % 1 > .55) { const fx = 12 + Math.round(th.v * 9) * 2; R(c, fx, 10, 4, 4, th.v > .5 ? '#ffe27a' : '#ffa6d6'); R(c, fx + 1, 11, 2, 2, '#ffffff'); }
      return { cv, ox: 22, oy: 38 }; },
    reed(th) { const [cv, c] = mk(30, 44), g = ['#1f5a3a', '#2f8a52', '#5ab070']; for (let n = 0; n < 9; n++) { const bx = 4 + n * 2.6 + hh(n, th.v * 50) * 2, L = 22 + hh(n, 3 + th.v * 9) * 16, lean = (n - 4) * .05 + (hh(n, 8) - .5) * .12; for (let j = 0; j < L; j++) R(c, bx + lean * j * j * .08 + lean * j, 43 - j, j < L * .6 ? 2 : 1, 1, g[(n + (j > L * .5 ? 1 : 0)) % 3]);
        if (n % 3 === 1) { const tx = bx + lean * L * L * .08 + lean * L; R(c, tx - 1, 43 - L - 8, 3, 9, '#5a3a22'); R(c, tx - 1, 43 - L - 8, 1, 9, '#8a5e38'); R(c, tx, 43 - L - 11, 1, 3, '#c8b070'); } }   // очерет і рогіз: вузькі листки, бурі качалки
      return { cv, ox: 15, oy: 43 }; },
    fern(th) { const [cv, c] = mk(26, 18), g = ['#1f7046', '#35a05e', '#2a8a52']; for (let n = 0; n < 7; n++) { const dx = (n - 3) * 3.4; for (let j = 0; j < 7; j++) R(c, 12 + dx * (j / 6) * 1.1, 16 - j * 2 + Math.abs(dx) * j * .12, 2, 2, g[(n + j) % 3]); } if (th.v * 100 % 1 > .6) { R(c, 11, 2, 3, 3, '#ff86c4'); R(c, 12, 3, 1, 1, '#ffe27a'); } return { cv, ox: 13, oy: 18 }; },
    bamboo() { const [cv, c] = mk(26, 64); for (const [x, h] of [[5, 56], [12, 64], [19, 48]]) { R(c, x, 64 - h, 3, h, '#3a9a5a'); R(c, x, 64 - h, 1, h, '#6ad08a'); for (let j = 64 - h + 8; j < 64; j += 10) R(c, x, j, 3, 1, '#1c5a34'); for (let j = 64 - h + 4; j < 64 - 14; j += 12) { R(c, x + 3, j, 5, 2, '#2a8a52'); R(c, x - 5, j + 5, 5, 2, '#35a05e'); } } return { cv, ox: 13, oy: 64 }; },
    'sakura-s'(th) { const [cv, c] = mk(52, 58); R(c, 24, 30, 5, 28, '#5a3426'); R(c, 24, 30, 2, 28, '#7a4a34'); R(c, 18, 32, 8, 3, '#5a3426'); R(c, 28, 28, 9, 3, '#5a3426'); canopy(c, 16, 22, 12, th.v * 50); canopy(c, 36, 18, 13, th.v * 70); canopy(c, 26, 12, 11, th.v * 90); return { cv, ox: 26, oy: 57 }; },
    sakura() { const k = 1.3, q = v => Math.round(v * k), [cv, c] = mk(q(150), q(150));                               // сакура-ліфт на острові — головне дерево саду, вища за дерева-фон
      for (let j = 0; j < q(64); j += 2) { const u = j / q(64), w = q(14) - u * q(7), x = q(70) + Math.sin(u * 2.6) * q(9); R(c, x - w / 2, q(148) - j, w, 2, '#5a3426'); R(c, x - w / 2, q(148) - j, 4, 2, '#7a4a34'); R(c, x + w / 2 - 3, q(148) - j, 3, 2, '#3a2016'); if (j % 14 === 6) R(c, x - w / 4, q(148) - j, w / 2, 1, '#3a2016'); }
      for (const [x0, y0, x1, y1] of [[72, 96, 36, 70], [76, 92, 116, 64], [74, 86, 70, 48], [60, 84, 24, 86], [84, 88, 128, 92], [50, 78, 44, 52], [96, 76, 100, 50]]) for (let n = 0; n <= 18; n++) R(c, q(x0 + (x1 - x0) * n / 18) - 3, q(y0 + (y1 - y0) * n / 18) - 2, 6, 5, n % 5 ? '#5a3426' : '#7a4a34');
      for (const [x, y, r] of [[30, 66, 22], [118, 60, 24], [70, 40, 28], [24, 88, 15], [128, 90, 16], [48, 46, 20], [96, 40, 21], [74, 66, 18], [104, 78, 13], [44, 76, 12], [70, 22, 14]]) canopy(c, q(x), q(y), q(r), x);
      for (let n = 0; n < 40; n++) { const a = hh(n, 77) * 6.283, d = hh(n, 78) * q(56); R(c, q(74) + Math.cos(a) * d, q(56) + Math.sin(a) * d * .7, 3, 2, n % 2 ? '#fff0f8' : '#ffc0e0'); }
      R(c, q(52), q(142), q(40), q(8), '#33305a'); R(c, q(52), q(142), q(40), 2, '#5c588a'); for (let n = 0; n < 12; n++) R(c, q(44) + hh(n, 31) * q(60), q(138) + hh(n, 32) * q(8), 3, 2, '#ffa6d6');
      return { cv, ox: q(74), oy: q(146), glow: ['#ff86c4', 0, -q(84), q(90), .22], sway: 1.2 }; },
    /* АЛЬТАНКА НА МІСЯЧНОМУ МОСТУ — голограма китайської альтанки, ВИДНА ТРОХИ ЗВЕРХУ, як і сам міст (власник 29.12: «мост ми бачимо зверху,
     * а вежа рівна і плоска… башенку теж має бути видно трохи зверху»). Стоїть на всю глибину настилу: передні стовпи на передньому краї, задні —
     * на задньому (на 70 пікселів вище на екрані). Дах — справжня об'ємна піраміда у два яруси: видно верхні площини — великий передній схил,
     * два бічні, вузьку смужку заднього; ребра схилів світяться, кути загнуті догори. Усе напівпрозоре: крізь дах видно задні стовпи й воду. */
    pavilion() { const [cv, c] = mk(220, 284), cx = 110, M = MOON, FY = 262, BY = FY - 70, PH = 116, EF = FY - PH + 8, EB = BY - PH - 8, XL = 14, XR = 206;   /* EF, EB — передній і задній край даху на екрані */
      const poly = (pts, col, a) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); c.globalAlpha = 1; };
      const ln = (x0, y0, x1, y1, col, a, w) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 2; A(c, a == null ? 1 : a); for (let k = 0; k <= n; k++) R(c, Math.round((x0 + (x1 - x0) * k / n) / 2) * 2, Math.round((y0 + (y1 - y0) * k / n) / 2) * 2, w || 2, 2, col); A(c, 1); };
      /* стовпів тут немає: вони стоять у поручнях мосту (moonCol) — задні малює moonDeck, передні — спрайт moonrail */
      /* ярус даху: прямокутник краю (xl…xr, задній yb, передній yf) і менший прямокутник верху (піднятий); h = 0 → верх сходиться в точку */
      const tier = (xl, xr, yb, yf, il, ir, ib, iff, a) => {
        poly([[xl, yb], [xr, yb], [ir, ib], [il, ib]], '#12688c', .5 * a); for (let k = 1; k < 3; k++) { const u = k / 3; ln(xl + (il - xl) * u, yb + (ib - yb) * u, xr + (ir - xr) * u, yb + (ib - yb) * u, M.cy, .35 * a); }                                                 /* задній схил — вузька смужка */
        poly([[xl, yb], [xl, yf], [il, iff], [il, ib]], '#2aa4d0', .5 * a); poly([[xr, yb], [xr, yf], [ir, iff], [ir, ib]], '#1a7fb4', .5 * a);   /* бічні схили */
        poly([[xl, yf], [xr, yf], [ir, iff], [il, iff]], '#7ff0ff', .66 * a);                                                    /* передній схил — найбільший і найсвітліший */
        for (let y = yf - 6; y > iff + 2; y -= 6) { const u = (yf - y) / (yf - iff); ln(xl + (il - xl) * u + 2, y, xr + (ir - xr) * u - 2, y, M.cyL, .5 * a); }             /* ряди черепиці на передньому схилі */
        for (let k = 1; k < 5; k++) { const u = k / 5; ln(xl + (il - xl) * u, yb + (ib - yb) * u, xl + (il - xl) * u, yf + (iff - yf) * u, M.cyL, .3 * a); ln(xr + (ir - xr) * u, yb + (ib - yb) * u, xr + (ir - xr) * u, yf + (iff - yf) * u, M.cyL, .3 * a); }   /* ряди на бічних */
        ln(xl, yf, il, iff, M.cyL, 1, 3); ln(xr, yf, ir, iff, M.cyL, 1, 3); ln(xl, yb, il, ib, M.cyL, .8); ln(xr, yb, ir, ib, M.cyL, .8);
        for (let k = 1; k < 6; k++) { const u = k / 6; for (const [ax, ay, bx, by] of [[xl, yf, il, iff], [xr, yf, ir, iff]]) R(c, Math.round(ax + (bx - ax) * u) - 1, Math.round(ay + (by - ay) * u) - 2, 3, 3, '#ffffff'); }   /* намистини на передніх ребрах */                         /* ребра схилів світяться */
        ln(xl, yb, xr, yb, M.cy, .7); ln(xl, yb, xl, yf, M.cyL, .9); ln(xr, yb, xr, yf, M.cyL, .9);                                                             /* задній і бічні краї */
        ln(xl - 2, yf, xr + 2, yf, M.pk, 1, 3); ln(xl, yf + 2, xr, yf + 2, M.pkL, 1); for (let x = xl + 6; x < xr - 4; x += 10) R(c, x, yf + 4, 4, 2, M.cyL);     /* передній край: рожевий неон і кінці черепиці */
        for (const [x, y, sx] of [[xl, yf, -1], [xr, yf, 1], [xl, yb, -1], [xr, yb, 1]]) { ln(x, y, x + sx * 8, y - 6, M.cyL, 1, 3); ln(x + sx * 8, y - 6, x + sx * 10, y - 12, M.pkL, 1); if (y === yf) { const bx = x + sx * 8; R(c, bx, y - 4, 1, 6, M.cyL); A(c, .4); R(c, bx - 3, y + 2, 7, 9, M.pk); A(c, 1); R(c, bx - 2, y + 3, 5, 6, M.pk); R(c, bx - 1, y + 4, 3, 4, M.pkL); R(c, bx, y + 9, 1, 3, M.pkL); } } };   /* загнуті кути; на передніх — дзвоники-ліхтарики */   /* загнуті догори кути */
      const cyG = (EF + EB) / 2;                                                                             /* середина альтанки на рівні краю даху */
      /* ДИВИМОСЬ ЗВЕРХУ (власник 29.12: «все одно рівна… має бути видно зверху, має бути видно верхній кут»): дах пологий, тож його вершина лежить
       * не над верхнім краєм, а всередині обрису даху — видно всі чотири схили, що сходяться до неї: задній, два бічні й передній. */
      tier(XL, XR, EB, EF, 60, 160, cyG - 18 - 10, cyG + 18 - 10, 1);                                        /* нижній ярус: низька зрізана піраміда */
      tier(46, 174, cyG - 26 - 14, cyG + 26 - 14, cx, cx, cyG - 22, cyG - 22, 1.15);                         /* верхній ярус: чотири схили сходяться у вершину посередині */
      A(c, .5); R(c, cx - 5, cyG - 25, 10, 6, M.pk); A(c, 1); R(c, cx - 3, cyG - 24, 6, 4, M.pkL); R(c, cx - 1, cyG - 23, 2, 2, '#ffffff'); R(c, cx - 1, cyG - 34, 2, 10, M.pkL);   /* вершина: світна куля й короткий шпиль */
      for (let x = 60; x < 164; x += 16) { R(c, x, EF + 4, 8, 1, M.cyL); R(c, x + 2, EF + 5, 4, 2, M.cy); R(c, x + 3, EF + 7, 2, 1, M.cyL); }   /* ряд кронштейнів під краєм даху */
      A(c, .3); R(c, 40, EF + 8, 140, 8, M.vi); A(c, 1); for (let x = 44, k = 0; x < 172; x += 12, k++) { R(c, x, EF + 10, 8, 1, M.pkL); R(c, x + (k % 2 ? 0 : 7), EF + 10, 1, 4, M.pkL); R(c, x, EF + 13, 8, 1, M.pkL); }   /* передня балка з меандром */
      for (const x of [78, 134]) { R(c, x + 3, EF + 16, 1, 8, M.cyL); A(c, .3); R(c, x - 2, EF + 22, 12, 18, M.pk); A(c, .7); R(c, x, EF + 24, 8, 13, M.pk); A(c, 1); R(c, x + 2, EF + 26, 4, 9, M.pkL); R(c, x + 3, EF + 27, 2, 7, '#ffffff'); R(c, x, EF + 23, 8, 1, M.cyL); R(c, x, EF + 37, 8, 1, M.cyL); R(c, x + 3, EF + 38, 2, 5, M.pk); }   /* голограми ліхтарів */
      return { cv, ox: cx, oy: FY + 22, glow: [M.cy, 0, -150, 100, .2] }; },
    moonrail() { const w = 10 * TP, UP = 96, [cv, c] = mk(w + 28, 84 + UP);                                  // передній поручень Місячного мосту з тумбами й передніми стовпами альтанки (персонаж іде ЗА ним)
      for (let i = 0; i < w; i += 2) moonRail(c, 14 + i, UP + 54 - Math.round(rise((moonAt()[0] * TP + i) / S) * S), i, Math.abs(Math.abs(i - w / 2) - MCOL) < 2);
      moonPost(c, 16, UP + 76); moonPost(c, w, UP + 76);
      for (const sg of [-1, 1]) { const i = w / 2 + sg * MCOL, yb = UP + 72 - Math.round(rise((moonAt()[0] * TP + i) / S) * S); moonCol(c, 14 + i, yb, yb - MCOLH, 1); }   /* передні стовпи — у передньому поручні, на краї настилу */
      return { cv, ox: w / 2 + 14, oy: UP + 70 }; },
    gate() { const [cv, c] = mk(230, 200), cx = 115, cy = 122;
      for (let j = 0; j < 124; j += 12) for (let i = 0; i < 170; i += 22) { const x = 30 + i + (j % 24 ? 8 : 0); R(c, Math.max(30, x), 70 + j, Math.min(22, 200 - x), 12, ROCKP[Math.floor(hh(i, j) * 4)]); R(c, Math.max(30, x), 70 + j, Math.min(22, 200 - x), 1, '#4a4588'); R(c, Math.min(199, x + 21), 70 + j, 1, 12, '#17142e'); }
      blob(c, cx, cy, 58, '#6a65a8'); blob(c, cx, cy, 54, '#4a4686'); for (let n = 0; n < 24; n++) { const an = n / 24 * 6.283; R(c, cx + Math.cos(an) * 50 - 1, cy + Math.sin(an) * 50 - 1, 3, 3, '#2f2b5c'); }
      blob(c, cx, cy, 44, '#b48cff'); blob(c, cx, cy, 42, '#0a0818'); blob(c, cx - 4, cy - 4, 30, '#100c26');                                  // портал спить
      for (let n = 0; n < 16; n++) { const an = hh(n, 41) * 6.283, d = 8 + hh(n, 42) * 30; R(c, cx + Math.cos(an) * d, cy + Math.sin(an) * d, 2, 2, n % 2 ? '#3a2f66' : '#2a5a7a'); }
      roof(c, cx, 26, 184, 46, '#4a2468', '#6a3690'); roof(c, cx, 8, 90, 20, '#5a2a7a', '#7a44a0');
      R(c, 24, 186, 182, 14, '#24214a'); R(c, 24, 186, 182, 3, '#6a65a8'); R(c, 60, 178, 110, 10, '#322e5a'); R(c, 60, 178, 110, 2, '#8480c4');
      return { cv, ox: cx, oy: 190, glow: ['#b48cff', 0, -70, 70, .22], pulse: true }; },
    lotus(th) { const [cv, c] = mk(20, 12); R(c, 2, 4, 14, 6, '#1f7046'); R(c, 4, 2, 10, 10, '#2a8a52'); R(c, 4, 3, 10, 2, '#44a866'); R(c, 9, 6, 6, 2, '#0f3c7a'); if (th.v > .55) { R(c, 5, 3, 6, 5, '#ff86c4'); R(c, 6, 2, 4, 3, '#ffd0ea'); R(c, 7, 4, 2, 2, '#ffe27a'); } return { cv, ox: 10, oy: 8 }; },
    wrock(th) { const [cv, c] = mk(24, 16); R(c, 3, 4, 16, 9, '#4a4670'); R(c, 3, 4, 16, 3, '#7a76a8'); R(c, 16, 6, 3, 7, '#2f2b5c'); if (th.v > .5) R(c, 6, 2, 7, 3, '#2f7d5f'); R(c, 1, 12, 20, 2, '#bfeaff'); R(c, 4, 14, 14, 1, '#7fdcff'); return { cv, ox: 11, oy: 13 }; },
    tree(th) { const [cv, c] = mk(64, 84), g = th.v > .45 ? ['#0c3a2e', '#145a44', '#1f7a58', '#3aa878'] : ['#0e3340', '#16505a', '#1f7078', '#3a9aa0'];
      R(c, 29, 46, 6, 36, '#3a2a26'); R(c, 29, 46, 2, 36, '#5a4034'); A(c, .4); R(c, 22, 79, 20, 3, '#04061a'); R(c, 25, 78, 14, 5, '#04061a'); A(c, 1);
      for (const [x, y, r] of [[22, 44, 16], [42, 42, 17], [32, 30, 20], [20, 28, 12], [46, 26, 12], [32, 16, 14]]) { blob(c, x + 2, y + 3, r, g[0]); blob(c, x, y, r, g[1]); blob(c, x - r * .25, y - r * .3, r * .6, g[2]); }
      for (let n = 0; n < 26; n++) { const an = hh(n, th.v * 9) * 6.28, d = hh(n, th.v * 7 + 1) * 24; R(c, 32 + Math.cos(an) * d, 30 + Math.sin(an) * d * .9, 2, 2, n % 3 ? g[3] : g[0]); } return { cv, ox: 32, oy: 82 }; },
    pine(th) { const [cv, c] = mk(48, 92), g = ['#0a2a2e', '#124048', '#1c5a5e', '#2f8a80']; R(c, 21, 70, 6, 20, '#3a2a26'); R(c, 21, 70, 2, 20, '#5a4034'); A(c, .4); R(c, 14, 88, 20, 3, '#04061a'); R(c, 17, 87, 14, 5, '#04061a'); A(c, 1);
      for (let t = 0; t < 5; t++) { const y0 = 4 + t * 14, hw0 = 8 + t * 4; for (let j = 0; j < 22; j += 2) { const hw = hw0 * (j / 22) + 2; R(c, 24 - hw, y0 + j, hw * 2, 2, j > 16 ? g[0] : g[1]); R(c, 24 - hw, y0 + j, hw * .7, 2, g[2]); if ((j + t) % 6 === 0) R(c, 24 - hw * .6, y0 + j, 2, 2, g[3]); } } return { cv, ox: 24, oy: 90 }; },
    bush(th) { const [cv, c] = mk(34, 26), g = th.v > .2 ? ['#0c3a2e', '#166048', '#2a8a60', '#52b880'] : ['#122a4a', '#1c4470', '#2a6a96', '#58a8c8']; A(c, .4); R(c, 4, 22, 26, 3, '#04061a'); A(c, 1);
      for (const [x, y, r] of [[11, 15, 9], [22, 14, 10], [17, 9, 8]]) { blob(c, x + 1, y + 2, r, g[0]); blob(c, x, y, r, g[1]); blob(c, x - 2, y - 2, r * .55, g[2]); } for (let n = 0; n < 8; n++) R(c, 5 + hh(n, th.v) * 24, 4 + hh(n, th.v + 2) * 16, 2, 2, g[3]); return { cv, ox: 17, oy: 24 }; },
    flowers(th) { const [cv, c] = mk(28, 16), f = [['#ff86c4', '#ffd0ea'], ['#b48cff', '#e0d0ff'], ['#ffe27a', '#fff4c8'], ['#3be8ff', '#c8f8ff']][Math.floor(th.v * 3.99)];
      for (let n = 0; n < 7; n++) { const x = 2 + hh(n, th.v * 5) * 22, y = 3 + hh(n, th.v * 3 + 1) * 8; R(c, x + 1, y + 2, 1, 5, '#1f7046'); R(c, x - 1, y + 4, 2, 1, '#2a8a52'); R(c, x, y, 3, 3, f[0]); R(c, x + 1, y, 1, 1, f[1]); } return { cv, ox: 14, oy: 14 }; },
    'dome-back'(th) { return domeSprite(th.d, false); }, 'dome-front'(th) { return domeSprite(th.d, true); },
    growlamp(th) { const col = B.sector(th.sec).col, [cv, c] = mk(44, 124), f = th.flip ? -1 : 1, px = th.flip ? 34 : 8;   // щогла з лампою досвічування: світить кольором свого сектора
      R(c, px, 22, 4, 100, '#2a2748'); R(c, px, 22, 1, 100, '#6a65a8'); R(c, px - 3, 118, 10, 6, '#1c1938'); R(c, px - 1, 60, 6, 3, '#4a4686');
      for (let i = 0; i < 20; i++) { const u = i / 20; R(c, px + f * i * 1.2, 22 - Math.sin(u * 1.57) * 14, 3, 3, '#3a3670'); }
      const hx = px + f * 24 - (f > 0 ? 0 : 16); R(c, hx - 2, 6, 20, 6, '#17142e'); R(c, hx, 7, 16, 2, '#6a65a8'); R(c, hx, 11, 16, 3, col); R(c, hx + 2, 12, 12, 1, '#ffffff');
      return { cv, ox: px + 2, oy: 122, glow: [col, (hx + 8) - (px + 2), -106, 30, .5], cone: [col, (hx + 8) - (px + 2), -50] }; },
    hive() { const [cv, c] = mk(60, 76); R(c, 14, 62, 4, 12, '#2a2748'); R(c, 42, 62, 4, 12, '#2a2748'); R(c, 8, 58, 44, 5, '#4a4686'); R(c, 8, 58, 44, 1, '#8480c4');     // вулик: корпуси один на одному, льоток і прилітна дошка
      for (let k = 0; k < 3; k++) { const y = 44 - k * 13; R(c, 12, y, 36, 13, '#c89a4a'); R(c, 12, y, 36, 2, '#f0c878'); R(c, 44, y, 4, 13, '#8a6a2e'); R(c, 12, y + 12, 36, 1, '#6a4a1e'); R(c, 16, y + 5, 28, 1, '#a87a32'); }
      R(c, 22, 52, 16, 3, '#1a1420'); R(c, 16, 56, 28, 2, '#8a6a2e'); roof(c, 30, 4, 50, 14, '#4a2468', '#6a3690'); R(c, 26, 26, 8, 6, '#120f2c'); R(c, 27, 27, 6, 1, '#ffd23a'); R(c, 27, 29, 4, 1, '#3be8ff');
      return { cv, ox: 30, oy: 74, glow: ['#ffcf7a', 0, -30, 34, .25] }; },
    dronebase() { const [cv, c] = mk(64, 40); R(c, 4, 22, 56, 14, '#24214a'); R(c, 4, 22, 56, 2, '#6a65a8'); R(c, 56, 22, 4, 14, '#17142e'); for (const x of [14, 32, 50]) { R(c, x - 7, 16, 14, 7, '#302d5a'); R(c, x - 7, 16, 14, 1, '#8480c4'); R(c, x - 2, 18, 4, 2, '#3be8ff'); }   // база дронів: три зарядні гнізда
      R(c, 28, 2, 2, 14, '#6a65a8'); R(c, 26, 0, 6, 3, '#ff5ad6'); return { cv, ox: 32, oy: 38, glow: ['#3be8ff', 0, -16, 30, .25] }; },
    dock(th) { const [cv, c] = mk(44, 50); for (const x of [2, 36]) { R(c, x, 8, 6, 40, '#2a2748'); R(c, x, 8, 2, 40, '#5a5596'); R(c, x - 1, 46, 8, 4, '#1c1938'); R(c, x + 1, 2, 4, 6, '#3be8ff'); } for (let x = 8; x < 36; x += 8) R(c, x, 10, 5, 2, '#3be8ff'); R(c, 20, 20, 4, 14, '#3be8ff'); R(c, 15, 25, 14, 4, '#3be8ff'); R(c, 21, 26, 2, 2, '#c8f8ff'); return { cv, ox: 22, oy: 48, glow: ['#3be8ff', 0, -24, 26, .3] }; },
  };
  /** Скляний купол закритого клімату: задня половина (за експонатами) і передня (перед ними) — між ними видно серцевину. */
  function domeSprite(d, front) {
    const rx = d.rx * TP, ry = d.ry * TP, Hd = (d.h || 4.3) * TP, W = rx * 2 + 24, yc = Hd + (d.open ? 24 + Math.ceil(Math.hypot(Hd, ry) - Hd) : 34), [cv, c] = mk(W, yc + ry + 14), cx = W / 2, col = d.col;
    const sil = new Path2D(); sil.ellipse(cx, yc, rx, Hd, 0, Math.PI, Math.PI * 2); sil.ellipse(cx, yc, rx, ry, 0, 0, Math.PI);
    const arc = (ax, ay, a0, a1, w, st, al, dy = 0) => { c.beginPath(); c.ellipse(cx, yc + dy, ax, ay, 0, a0, a1); c.lineWidth = w; c.strokeStyle = st; c.globalAlpha = al; c.stroke(); c.globalAlpha = 1; };
    if (!front && d.open) {                                                                                 /* ВІДКРИТИЙ КУПОЛ (власник 01.01): скляна лише задня половина — чверть кулі за грядками, спереду відкрита арка */
      /* Геометрія чесна (02.01): це чверть кулі, на яку дивимось трохи зверху, тож спина купола видна й НАД передньою аркою. Точка скла з
       * азимутом f (0…π, позаду) і висотою h: x = rx·q·cos f, y = Hd·h + ry·q·sin f, q = √(1 − h²). Ребра-меридіани сходяться у верхівці
       * й СТАЮТЬ НА ЗАДНІЙ ЦОКОЛЬ (раніше впиралися в середину підлоги); пояси — горизонтальні кільця; вузли — точно на перетинах. */
      const P = (f, h) => { const q = Math.sqrt(Math.max(0, 1 - h * h)); return [cx + rx * q * Math.cos(f), yc - Hd * h - ry * q * Math.sin(f)]; };
      const top = x => { let m = 0; for (let i = 0; i <= 40; i++) { const f = Math.PI / 2 * i / 40, cf = Math.cos(f), q = cf > 1e-6 ? Math.abs(x) / (rx * cf) : (x ? 2 : 0); if (q > 1) break; m = Math.max(m, Hd * Math.sqrt(1 - q * q) + ry * q * Math.sin(f)); } return m; };
      const back = new Path2D(); back.moveTo(cx - rx, yc); for (let x = -rx; x <= rx; x += 2) back.lineTo(cx + x, yc - top(x)); back.lineTo(cx + rx, yc); back.ellipse(cx, yc, rx, ry, 0, 0, Math.PI, true); back.closePath();   // від заднього краю підлоги до обрису спини купола
      const ev = 'nonzero', poly = (pts, w, st, al) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineWidth = w; c.strokeStyle = st; c.globalAlpha = al; c.stroke(); c.globalAlpha = 1; };
      c.globalAlpha = .24; c.fillStyle = col; c.fill(back, ev); c.globalAlpha = 1;
      c.save(); c.clip(back, ev); c.globalAlpha = .06; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(cx - rx * .62, yc); c.lineTo(cx - rx * .3, yc - Hd - ry); c.lineTo(cx - rx * .1, yc - Hd - ry); c.lineTo(cx - rx * .42, yc); c.fill(); c.globalAlpha = 1; c.restore();
      c.save(); c.clip(back, ev);                                                                                                                         // конденсат на склі: краплі й доріжки від тих, що стекли (унизу густіше)
      for (let n = 0; n < 170; n++) { const u = hh(n, 41) * 2 - 1, v = Math.pow(hh(n, 42), 1.6), x = cx + u * rx * .97, y = yc - ry * .3 - v * (Hd + ry * .6) * .9, k = hh(n, 43); c.globalAlpha = k > .8 ? .2 : .5; R(c, x, y, 1, k > .8 ? 5 + k * 6 : 2, '#e8f4ff'); if (k > .8) { c.globalAlpha = .6; R(c, x, y + 5 + k * 6, 2, 2, '#f4fbff'); } }
      c.globalAlpha = 1; c.restore();
      { const o = []; for (let x = -rx; x <= rx; x += 2) o.push([cx + x, yc - top(x)]); poly(o, 3, '#2a2748', .6); poly(o, 1.5, '#c8c4f0', .55); }               // обрис спини купола
      const FS = [30, 60, 90, 120, 150].map(v => v * Math.PI / 180), HS = [.38, .68, .9];
      for (const f of FS) { const o = []; for (let i = 0; i <= 30; i++) o.push(P(f, Math.sin(i / 30 * Math.PI / 2))); poly(o, 4, '#2a2748', .5); poly(o, 1.5, '#c8c4f0', .6); }      // ребра каркаса: темний профіль і світла кромка
      for (const h of HS) { const o = []; for (let i = 0; i <= 36; i++) o.push(P(i / 36 * Math.PI, h)); poly(o, 4, '#2a2748', .5); poly(o, 1.5, '#c8c4f0', .6); }                   // пояси — задні половини кілець
      for (const f of FS) for (const h of HS) { const [x, y] = P(f, h); R(c, x - 3, y - 3, 6, 6, '#2a2748'); R(c, x - 2, y - 2, 4, 4, '#8480c4'); R(c, x - 2, y - 2, 2, 1, '#e8e4ff'); }   // вузли на перетинах
      for (const f of FS) { const o = []; for (let i = 0; i <= 26; i++) { const q = P(f, Math.sin(i / 30 * Math.PI / 2)); o.push([q[0] + 2, q[1] + 1]); } poly(o, 1, '#7adfff', .5); }   // вода для туману — тонка лінія вздовж кожного ребра (труб на землі немає)
      for (const [wx, wy] of domeGear(d).noz) { const x = Math.round(wx - d.cx * TP + cx), y = Math.round(wy - d.cy * TP + yc);                                         // форсунки туману: корпус на ребрі, сопло дивиться вниз
        R(c, x - 4, y - 1, 8, 6, '#17142e'); R(c, x - 3, y, 6, 4, '#9a96d0'); R(c, x - 3, y, 6, 1, '#e8e4ff'); R(c, x - 2, y + 5, 4, 3, '#17142e'); R(c, x - 1, y + 5, 2, 2, '#8aeaff'); }
      for (const f of FS) { const [x, y] = P(f, 0); R(c, x - 4, y - 5, 8, 7, '#2a2748'); R(c, x - 4, y - 5, 8, 1, '#8480c4'); }                                       // башмаки ребер на задньому цоколі
      for (const k of [-.55, 0, .55]) { const x = cx + rx * k, y = yc - Hd * Math.sqrt(1 - k * k) + 5; R(c, x - 1, y, 2, 9, '#2a2748'); R(c, x - 6, y + 9, 12, 4, '#24214a'); R(c, x - 6, y + 9, 12, 1, '#6a65a8'); R(c, x - 4, y + 13, 8, 2, '#7aa8ff'); R(c, x - 2, y + 13, 3, 1, '#dfeaff'); }   // три тьмяні сині світильники на арці
      arc(rx, ry, Math.PI, Math.PI * 2, 6, '#2a2748', 1); arc(rx, ry, Math.PI, Math.PI * 2, 3, '#6a65a8', 1);                                            // задній цоколь
      arc(rx, Hd, Math.PI, Math.PI * 2, 9, '#17142e', 1); arc(rx, Hd, Math.PI, Math.PI * 2, 7, '#2a2748', 1); arc(rx, Hd, Math.PI, Math.PI * 2, 4, '#8480c4', 1); arc(rx - 1, Hd - 1, Math.PI, Math.PI * 2, 1.5, col, .9); arc(rx - 3, Hd - 3, Math.PI * 1.08, Math.PI * 1.4, 2, '#ffffff', .45);   // передня арка-рама з неоновою ниткою
      for (let n = 1; n < 16; n++) { const a = Math.PI + n / 16 * Math.PI, x = cx + Math.cos(a) * rx, y = yc + Math.sin(a) * Hd; R(c, x - 3, y - 3, 6, 6, '#2a2748'); R(c, x - 2, y - 2, 4, 3, '#a8a4e0'); }   // стики секцій арки
      for (const s of [-1, 1]) { const x = cx + s * rx; R(c, x - 9, yc - 2, 18, 14, '#17142e'); R(c, x - 8, yc - 8, 16, 18, '#2a2748'); R(c, x - 8, yc - 8, 16, 2, '#8480c4'); R(c, x - 8, yc - 8, 2, 18, '#4a4686'); R(c, x - 3, yc - 3, 6, 3, col); R(c, x - 5, yc + 5, 2, 2, '#a8a4e0'); R(c, x + 3, yc + 5, 2, 2, '#a8a4e0'); }   // п'яти арки — анкерні блоки
      ventArt(c, cx, yc - Hd);                                                                                                                            // витяжка з фільтром спор на верхівці (02.01, крок 2)
      return { cv, ox: cx, oy: yc - ry, glow: ['#6a8cff', 0, ry - Hd * .4, rx * .9, .15] }; }
    if (!front) { c.globalAlpha = .13; c.fillStyle = col; c.fill(sil); c.globalAlpha = 1; arc(rx, ry, Math.PI, Math.PI * 2, 4, '#4a4686', 1); for (const k of [.3, .62, .86]) arc(rx * k, Hd, Math.PI, Math.PI * 2, 2, '#8480c4', .28); }
    else { c.save(); c.clip(sil); c.globalAlpha = .07; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(cx - rx * .7, yc + ry); c.lineTo(cx - rx * .25, yc - Hd); c.lineTo(cx - rx * .02, yc - Hd); c.lineTo(cx - rx * .45, yc + ry); c.fill(); c.globalAlpha = 1; c.restore();
      for (const k of [.3, .62, .86]) arc(rx * k, Hd, Math.PI, Math.PI * 2, 2, '#c8c4f0', .4);
      for (const h of [.34, .62, .84]) { const q = Math.sqrt(1 - h * h); arc(rx * q, ry * q, 0, Math.PI, 2, '#c8c4f0', .36, -Hd * h); }
      arc(rx, Hd, Math.PI, Math.PI * 2, 4, '#2a2748', 1); arc(rx, Hd, Math.PI, Math.PI * 2, 2, '#8480c4', 1); arc(rx - 2, Hd - 2, Math.PI * 1.08, Math.PI * 1.45, 2, '#ffffff', .5);
      arc(rx, ry, 0, Math.PI, 7, '#2a2748', 1); arc(rx, ry, 0, Math.PI, 4, '#6a65a8', 1); arc(rx, ry, 0, Math.PI, 1.5, col, .95, 3);
      roof(c, cx, yc - Hd - 22, 54, 16, '#4a2468', '#6a3690'); R(c, cx - 6, yc - Hd - 6, 12, 8, '#2a2748'); }
    return front ? { cv, ox: cx, oy: yc + ry + 6, glow: [col, 0, -Hd * .5 - ry, rx * 1.1, .16] } : { cv, ox: cx, oy: yc - ry };
  }
  /* ============ ДЕРЕВА ГАЮ ПІД ЗАДНЬОЮ СКЕЛЕЮ — КОЖНЕ ЄДИНЕ (власник 29.12: «щоб дерева не повторювалися, щоб кожне дерево було унікальне») ============
   * Тип 'utree': дерево складається зі свого зерна (th.seed) — висота, нахил, крона, порода кольору в кожного свої. th.kind:
   * 'fir' ялина · 'leaf' листяне (зрідка береза) · 'sakura' вишня · 'maple' червоний клен · 'cpine' сосна «хмарами» (китайський сад праворуч).
   * Садить garden/bio_layout.js (decor, «гай під задньою скелею»); спрайт запам'ятовується за місцем дерева, тож двох однакових немає. */
  const eblob = (c, cx, cy, rx, ry, col) => { cx = Math.round(cx); cy = Math.round(cy / 2) * 2; ry = Math.max(2, Math.round(ry / 2) * 2); for (let j = -ry; j <= ry; j += 2) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - j * j / (ry * ry))) / 2) * 2; if (hw > 0) R(c, cx - hw, cy + j, hw * 2, 2, col); } };
  const FIRP = [['#0a2a2e', '#124048', '#1c5a5e', '#2f8a80'], ['#0c2438', '#143a52', '#1f566e', '#3a8aa0'], ['#0a2a1c', '#12442a', '#1c6038', '#34904c'], ['#16301c', '#22482a', '#346238', '#5a9050'], ['#0e2c30', '#184a44', '#267058', '#48a078']],
    LEAFP = [['#0c3a2e', '#145a44', '#1f7a58', '#3aa878'], ['#0e3340', '#16505a', '#1f7078', '#3a9aa0'], ['#143a1c', '#1f5a28', '#2f7a36', '#58a84e'], ['#28401a', '#3c5e22', '#56802e', '#86b04a'], ['#0e3a34', '#186050', '#26866a', '#4cb890']],
    MAPLEP = [['#5a1420', '#96242a', '#c8402e', '#f07a3a'], ['#5e2a12', '#a04a18', '#d07420', '#f0a83a'], ['#4a1030', '#801a44', '#b02c50', '#e05a6a']],
    SAKP = [['#8a2f6a', '#e86ab0', '#ffa6d6', '#ffd0ea', '#c44a96'], ['#a85a8a', '#f4a8cc', '#ffd2e6', '#fff0f6', '#d880b0'], ['#6a1f58', '#d04a9a', '#f07ac0', '#ffb0dc', '#a03880'], ['#b088a8', '#f2d0e2', '#fff0f8', '#ffffff', '#dca0c4']];
  function utree(th) {
    const sd = th.seed, h1 = n => hh(sd * 7.13 + n, sd * 1.7 + n * 3.7), [cv, c] = mk(150, 196), bx = 74, by = 190, F = Math.floor, RD = Math.round;
    const shadow = w => { A(c, .4); R(c, bx - w, by - 2, w * 2, 4, '#04061a'); R(c, bx - w + 4, by - 4, w * 2 - 8, 8, '#04061a'); A(c, 1); };
    const crown = (bl, g) => { bl.sort((a, b) => a[1] - b[1]); for (const b of bl) eblob(c, b[0] + 3, b[1] + 4, b[2], b[3] || b[2], g[0]); for (const b of bl) eblob(c, b[0], b[1], b[2], b[3] || b[2], g[1]); for (const b of bl) eblob(c, b[0] - b[2] * .25, b[1] - (b[3] || b[2]) * .3, b[2] * .6, (b[3] || b[2]) * .6, g[2]); };
    if (th.kind === 'fir') { const g = FIRP[th.pal != null ? th.pal % FIRP.length : F(h1(1) * FIRP.length)], H = 112 + RD(h1(2) * 60), n = 5 + F(h1(3) * 4), bw = 22 + h1(4) * 15, tr = 8 + RD(h1(5) * 24), lean = (h1(6) - .5) * 12, top = by - H, step = (H - tr - 10) / n, tH = step + 10;
      shadow(14); R(c, bx - 4, by - tr - 10, 8, tr + 10, '#3a2a26'); R(c, bx - 4, by - tr - 10, 2, tr + 10, '#5a4034');
      for (let t = 0; t < n; t++) { const y0 = top + t * step, hw0 = bw * (t + 1.3) / (n + .3), al = .78 + h1(20 + t) * .44, ar = .78 + h1(40 + t) * .44;
        for (let j = 0; j < tH; j += 2) { const yy = RD((y0 + j) / 2) * 2, cx = bx + RD(lean * (1 - (yy - top) / H)), k = j / tH, hl = Math.max(1, RD(hw0 * k * al + 2 + (hh(sd + t, j) - .5) * 4)), hr = Math.max(1, RD(hw0 * k * ar + 2 + (hh(sd + t + 9, j) - .5) * 4));
          R(c, cx - hl, yy, hl + hr, 2, k > .8 ? g[0] : g[1]); R(c, cx - hl, yy, RD(hl * .7), 2, k > .8 ? g[1] : g[2]); if (hh(sd * 3 + t, j) > .8) R(c, cx - RD(hl * .5), yy, 2, 2, g[3]); } }
      R(c, bx + RD(lean) - 1, top - 6, 2, 8, g[1]);
    } else if (th.kind === 'cpine') { const g = FIRP[F(h1(1) * 3) + 2], H = 96 + RD(h1(2) * 36), dir = h1(3) > .5 ? 1 : -1, ph = h1(4) * 1.5, xs = j => bx + RD(Math.sin(j / H * 3.3 + ph) * 13 * dir - Math.sin(ph) * 13 * dir);
      shadow(13); for (let j = 0; j < H; j += 2) { const x = xs(j), w = j > H * .6 ? 6 : 8; R(c, x - 4, by - j - 2, w, 2, '#4a3028'); R(c, x - 4, by - j - 2, 2, 2, '#7a5440'); }
      const n = 3 + F(h1(5) * 2), bl = []; for (let i = 0; i < n; i++) { const fr = .5 + .5 * (i + 1) / n, j = H * fr, sdx = i === n - 1 ? 0 : (i % 2 ? 1 : -1) * dir * (17 + h1(30 + i) * 9), x = xs(j) + sdx, y = by - j - 6; if (sdx) for (let q = 0; q < Math.abs(sdx); q += 2) R(c, xs(j) + Math.sign(sdx) * q, y + 8 - RD(q * .3), 4, 2, '#4a3028'); bl.push([x, y, 20 + h1(50 + i) * 10, 8 + RD(h1(60 + i) * 3)]); }
      crown(bl, g); for (const b of bl) for (let q = 0; q < 8; q++) R(c, RD(b[0] + (hh(sd + q, b[1]) - .5) * b[2] * 1.5), RD(b[1] + (hh(sd + q + 5, b[1]) - .5) * 8), 2, 2, g[3]);
    } else if (th.kind === 'sakura') { const g = SAKP[th.pal != null ? th.pal : F(h1(1) * SAKP.length)], H = 64 + RD(h1(2) * 36), dir = h1(3) > .5 ? 1 : -1, bend = 6 + h1(4) * 15, xs = j => bx + RD(dir * bend * Math.sin(j / H * 1.6));
      shadow(14); for (let j = 0; j < H; j += 2) { const w = j > H * .6 ? 6 : 8; R(c, xs(j) - 4, by - j - 2, w, 2, '#5a3426'); R(c, xs(j) - 4, by - j - 2, 2, 2, '#7a4a34'); }
      for (const sg of [-1, 1]) { const j0 = H * (.55 + h1(10 + sg) * .2), L = 16 + h1(13 + sg) * 14; for (let q = 0; q < L; q += 2) R(c, xs(j0) + sg * q, by - j0 - RD(q * .7), 4, 2, '#5a3426'); }
      const n = 4 + F(h1(5) * 4), cx0 = xs(H), cy0 = by - H - 12, bl = [[cx0, cy0, 17 + h1(6) * 6]]; for (let i = 0; i < n; i++) { const an = h1(50 + i) * 6.28, d = .5 + .5 * h1(70 + i); bl.push([cx0 + Math.cos(an) * 28 * d, cy0 + 6 + Math.sin(an) * 16 * d, 13 + h1(90 + i) * 9]); }
      crown(bl, g); for (let q = 0; q < 46; q++) { const an = hh(q, sd) * 6.28, d = hh(q, sd + 1); R(c, RD(cx0 + Math.cos(an) * 38 * d), RD(cy0 + 4 + Math.sin(an) * 25 * d), 2, 2, q % 3 ? g[3] : g[4]); }
    } else { const maple = th.kind === 'maple', P = maple ? MAPLEP : LEAFP, g = P[th.pal != null ? th.pal % P.length : F(h1(1) * P.length)], birch = !maple && (th.birch || h1(2) > .8), tr = 46 + RD(h1(3) * 26), lean = RD((h1(4) - .5) * 18), shape = F(h1(5) * 3), rx = [27, 21, 34][shape] + h1(6) * 7, ry = [24, 33, 18][shape] + h1(7) * 6, cx0 = bx + lean, cy0 = by - tr - ry * .6;
      shadow(15); for (let j = 0; j < tr + 8; j += 2) { const x = bx + RD(lean * j / (tr + 8)); R(c, x - 4, by - j - 2, 8, 2, birch ? '#c8c8c0' : maple ? '#4a2a26' : '#3a2a26'); R(c, x - 4, by - j - 2, 2, 2, birch ? '#f0f0e8' : '#5a4034'); if (birch && hh(sd, j) > .78) R(c, x - 1, by - j - 2, 4, 2, '#2a2a30'); }
      const n = 6 + F(h1(8) * 4), bl = [[cx0, cy0, Math.min(rx, ry) * .8]]; for (let i = 0; i < n; i++) { const an = h1(50 + i) * 6.28, d = Math.sqrt(h1(70 + i)); bl.push([cx0 + Math.cos(an) * rx * d * .75, cy0 + Math.sin(an) * ry * d * .7, 12 + h1(90 + i) * 10]); }
      crown(bl, g); for (let q = 0; q < 40; q++) { const an = hh(q, sd * 9) * 6.28, d = hh(q, sd * 7 + 1); R(c, RD(cx0 + Math.cos(an) * rx * d), RD(cy0 + Math.sin(an) * ry * d), 2, 2, q % 3 ? g[3] : g[0]); }
    }
    return { cv, ox: bx, oy: by - 2 };
  }
  /* ============ ЖОДНОГО ОДНАКОВОГО ПРЕДМЕТА (власник 29.12: «дрова, які лежать, або кущики — нічого не має повторюватись, кожен елемент
   * має бути унікальним») ============ Дрібниці складаються з власного зерна th.u (дає bio_layout.js, модуль decor): колода (довжина, товщина,
   * порода, мох, трутовики, сучок або друга колода зверху), пеньок, кущ (форма, відтінок, ягоди чи цвіт), папороть, квіти, гриби-світлячки,
   * кошик і діжка. Картинка запам'ятовується за місцем предмета (sprite). Поки що — верхній поверх (гриби й сад), далі інші поверхи. */
  const UNI = (() => {
    const WOOD = [['#4a3222', '#6e4c32', '#2c1c12', '#c8a070', '#8a6a44'], ['#3e3a34', '#5e5a50', '#24221e', '#b8b09a', '#7a7466'], ['#5a2e1e', '#84462c', '#341810', '#d8a878', '#9a6a48'], ['#b8b8b0', '#e8e8e0', '#7a7a74', '#e8d8b0', '#a89870'], ['#33291e', '#4e4030', '#1c160e', '#a89068', '#6e5a40']];
    const GRN = [['#0c3a2e', '#166048', '#2a8a60', '#52b880'], ['#122a4a', '#1c4470', '#2a6a96', '#58a8c8'], ['#143a1c', '#1f5a28', '#2f7a36', '#58a84e'], ['#28401a', '#3c5e22', '#56802e', '#86b04a'], ['#0e3a34', '#186050', '#26866a', '#4cb890'], ['#3a2a1c', '#6a3e22', '#a05a2a', '#d88a44']];
    const BER = [['#ff5a6a', '#ffc0c8'], ['#5a8aff', '#c0d8ff'], ['#ffe27a', '#fff4c8'], ['#ffffff', '#ffd0ea'], ['#b48cff', '#e0d0ff'], ['#ff9a4a', '#ffe0b0'], ['#ff86c4', '#ffd0ea'], ['#3be8ff', '#c8f8ff']];
    const H = th => n => hh(th.u * 7.13 + n, th.u * 1.7 + n * 3.7), F = Math.floor, flip = (cv, c, on) => { if (on) { c.translate(cv.width, 0); c.scale(-1, 1); } };
    const fernU = (th, sc) => { const h = H(th), g = [['#145a34', '#22804a', '#44a862', '#9ae0a0'], ['#1f7046', '#35a05e', '#2a8a52', '#b8f0a8'], ['#0e4a44', '#1a7468', '#30a08a', '#8ae0d0'], ['#2a5a1c', '#44802a', '#6aa83e', '#c0e080']][F(h(1) * 4)], n = 6 + F(h(2) * 6), [cv, c] = mk(60, 42), x0 = 30, y0 = 38;
      for (let k = 0; k < n; k++) { const a = -Math.PI * (k + .5 + (h(5 + k) - .5) * .7) / n, L = (12 + h(20 + k) * 14) * sc, curl = .7 + h(40 + k) * .9; let x = x0, y = y0;
        for (let i = 0; i < L; i++) { const an = a + (Math.cos(a) >= 0 ? 1 : -1) * curl * (i / L) * (i / L); x += Math.cos(an); y += Math.sin(an) * .9; R(c, x, y, 1.5, 1.2, g[1]);
          if (i % 2 === 0 && i > 2) { const sl = (4 + h(60 + k) * 2.5) * sc * Math.sin(i / L * 3.14) + 1; for (const d of [1.2, -1.2]) for (let j = 1; j < sl; j++) R(c, x + Math.cos(an + d) * j, y + Math.sin(an + d) * j, 1.2, 1.2, j > sl * .6 ? g[3] : k % 2 ? g[2] : g[0]); } } }
      if (h(3) > .7) { const f = BER[F(h(4) * BER.length)]; R(c, x0 - 1, y0 - 12 * sc - 3, 3, 3, f[0]); R(c, x0, y0 - 12 * sc - 2, 1, 1, f[1]); R(c, x0, y0 - 12 * sc, 1, 12 * sc, g[1]); }
      return { cv, ox: 30, oy: 39 }; };
    const moundU = (th, kind) => { const h = H(th), [cv, c] = mk(58, 34), g = kind === 0 ? [['#17482e', '#216036', '#2f7c40', '#45a04e', '#6ac864'], ['#1c4a3a', '#2a6a50', '#3a8a66', '#58b088', '#8ad8b0'], ['#2a4a1e', '#3c6a2a', '#52883a', '#78b050', '#a8d870']][F(h(1) * 3)] : ['#17482e', '#216036', '#2f7c40', '#45a04e', '#6ac864'], n = 2 + F(h(2) * 3), bl = [[29 + (h(3) - .5) * 6, 23, kind === 1 ? 9 : 11]]; _sh(c, 29, 33, 40);
      for (let i = 0; i < n; i++) bl.push([13 + h(4 + i) * 32, 25 - h(9 + i) * (kind === 0 ? 8 : 5), 5 + F(h(14 + i) * (kind === 0 ? 7 : 4))]);
      bl.sort((a, b) => a[1] - b[1]); for (const [x, y, r] of bl) { blob(c, x + 1, y + 1, r, g[0]); } for (const [x, y, r] of bl) blob(c, x, y - 1, r * .85, g[1 + (Math.round(x) % 2)]); for (const [x, y, r] of bl) blob(c, x - 1, y - r * .4, r * .45, g[3]);
      c.clearRect(0, 31, 58, 3); _sh(c, 29, 33, 40);
      if (kind === 0) { for (let q = 0; q < 12; q++) R(c, 10 + h(30 + q) * 38, 12 + h(50 + q) * 14, 2, 2, q % 2 ? g[4] : g[3]); if (h(20) > .6) for (let q = 0; q < 3; q++) { const x = 14 + h(70 + q) * 30, y = 14 + h(75 + q) * 8; R(c, x, y, 1, 4, '#e8dcc0'); R(c, x - 1, y - 1, 3, 2, ['#e86a4a', '#e8dcc0', '#b48cff'][F(h(21) * 3)]); } }
      else for (let q = 0, m = kind === 2 ? 3 + F(h(20) * 5) : 5 + F(h(20) * 8); q < m; q++) { const b = bl[q % bl.length], x = Math.round(b[0] + (h(30 + q) - .5) * b[2] * 1.7), y = Math.round(b[1] - 3 + (h(50 + q) - .6) * b[2] * 1.3);
        if (kind === 1) { R(c, x + 1, y + 3, 1, 4, '#45a04e'); R(c, x - 1, y, 5, 3, '#ffffff'); R(c, x, y - 1, 3, 5, '#ffffff'); R(c, x, y, 3, 3, '#ffd24a'); }
        else { const o = h(21) > .5 ? ['#ff8a1a', '#ffb84a', '#ffe27a', '#c85a10'] : ['#ffc81a', '#ffe06a', '#fff4b0', '#c8901a']; R(c, x - 2, y, 6, 5, o[0]); R(c, x - 1, y - 1, 4, 1, o[1]); R(c, x, y + 1, 2, 2, o[2]); R(c, x - 2, y + 4, 6, 1, o[3]); } }
      return { cv, ox: 29, oy: 32 }; };
    return {
      /* колода: довжина й товщина свої, порода з п'яти, торець ліворуч або праворуч; зверху мох і сучок або друга колода; на боці трутовики */
      log(th) { const h = H(th), L = 30 + F(h(1) * 26), T = 10 + F(h(2) * 4) * 2, two = h(3) > .74, W = L + 14, [cv, c] = mk(W, 44), g = WOOD[F(h(4) * WOOD.length)], y0 = 40 - T; flip(cv, c, h(5) > .5);
        A(c, .4); R(c, 3, 39, L + 8, 3, '#04061a'); A(c, 1);
        const one = (x, y, L, T, g, sd) => { R(c, x, y, L, T, g[0]); R(c, x, y, L, 3, g[1]); R(c, x, y + T - 3, L, 3, g[2]);
          for (let q = x + 4 + h(sd) * 5; q < x + L - 5; q += 4 + h(sd + q) * 8) R(c, q, y + 3 + h(q) * 2, 1, T - 7 - h(q + 1) * 2, g[2]);
          const r = T / 2; for (let j = 0; j < T; j++) { const w = Math.round(Math.sqrt(r * r - (j - r + .5) * (j - r + .5)) * .55); R(c, x + L - w, y + j, w * 2, 1, g[3]); } R(c, x + L - 1, y + r - 2, 2, 4, g[4]); R(c, x + L, y + r - 1, 1, 2, g[2]); };
        one(4, y0, L, T, g, 10);
        if (two) one(7 + F(h(8) * 5), y0 - T + 5, L - 8 - F(h(7) * 8), T - 2, WOOD[F(h(6) * WOOD.length)], 30);
        else { if (h(9) > .5) { const bx = 10 + h(11) * (L - 22); R(c, bx, y0 - 5, 3, 6, g[0]); R(c, bx, y0 - 5, 1, 6, g[1]); R(c, bx - 1, y0 - 6, 5, 2, g[3]); }
          for (let i = 0, nm = F(h(12) * 4); i < nm; i++) { const mx = 6 + h(13 + i) * (L - 20), mw = 6 + h(17 + i) * 12; R(c, mx, y0 - 1, mw, 4, '#2f6a44'); R(c, mx + 2, y0 - 2, mw - 4, 2, '#44905a'); } }
        const fc = [['#d8c8a8', '#f0e4c8', '#8a6a4a'], ['#e89a4a', '#ffc880', '#9a5a22'], ['#c8d8e8', '#eef6ff', '#7a8a9a'], ['#d86a5a', '#ffa898', '#8a3428']][F(h(20) * 4)];
        for (let i = 0, nf = F(h(21) * 4); i < nf; i++) { const x = 8 + h(22 + i) * (L - 18), y = y0 + 4 + h(26 + i) * (T - 9), w = 5 + F(h(30 + i) * 6); R(c, x, y, w, 3, fc[0]); R(c, x + 1, y - 1, w - 2, 1, fc[1]); R(c, x, y + 2, w, 1, fc[2]); }
        return { cv, ox: W / 2, oy: 41 }; },
      /* пеньок: ширина, висота, порода, корені; буває зі сколом, із мохом, із грибом зверху або з паростком */
      stump(th) { const h = H(th), w = 7 + F(h(1) * 6), ht = 8 + F(h(2) * 10), g = WOOD[F(h(3) * WOOD.length)], [cv, c] = mk(40, 38), cx = 20, by = 33, ty = by - ht; flip(cv, c, h(4) > .5);
        A(c, .4); R(c, cx - w - 3, by - 1, w * 2 + 6, 3, '#04061a'); A(c, 1);
        R(c, cx - w, ty, w * 2, ht, g[0]); R(c, cx - w, ty, 3, ht, g[1]); R(c, cx + w - 3, ty, 3, ht, g[2]);
        R(c, cx - w - 2 - F(h(5) * 3), by - 3, 6, 3, g[0]); R(c, cx + w - 3, by - 3, 5 + F(h(6) * 3), 3, g[2]); if (h(7) > .5) R(c, cx - 2, by - 2, 4, 3, g[0]);
        for (let q = cx - w + 4; q < cx + w - 3; q += 3 + F(h(q) * 3)) R(c, q, ty + 4, 1, ht - 6, g[2]);
        const ry = w > 10 ? 4 : 3; for (let j = -ry; j <= ry; j++) { const hw = Math.round(Math.sqrt(1 - j * j / ((ry + .5) * (ry + .5))) * w); R(c, cx - hw, ty + j, hw * 2, 1, g[3]); } R(c, cx - w * .45, ty - 1, w * .9, 1, g[4]); R(c, cx - 1, ty, 2, 1, g[2]);
        if (h(8) > .62) { const s = 4 + F(h(9) * 5); R(c, cx + w - 5, ty - s, 3, s + 2, g[0]); R(c, cx + w - 5, ty - s, 1, s, g[1]); R(c, cx + w - 4, ty - s - 1, 1, 1, g[3]); }
        const k = h(10); if (k < .3) { R(c, cx - w + 1, ty + 4, 5 + F(h(11) * 5), 3, '#2f6a44'); R(c, cx - w + 2, ty + 3, 4, 1, '#44905a'); }
        else if (k < .55) { const m = [['#e8dcc0', '#c8b898'], ['#e86a4a', '#f0e4d0'], ['#b48cff', '#e0d0ff']][F(h(12) * 3)], mx = cx - 4 + F(h(13) * 6); R(c, mx, ty - 6, 5, 3, m[0]); R(c, mx + 1, ty - 7, 3, 1, m[0]); R(c, mx + 2, ty - 3, 1, 3, m[1]); }
        else if (k < .78) { const sx = cx - 3 + F(h(14) * 6); R(c, sx, ty - 7, 1, 7, '#2a8a52'); R(c, sx - 3, ty - 8, 3, 2, '#58b85a'); R(c, sx + 1, ty - 6, 3, 2, '#44a862'); }
        return { cv, ox: 20, oy: 34 }; },
      /* кущ: 3–6 куп листя кожен раз по-своєму, шість відтінків; половина — з ягодами чи цвітом */
      bush(th) { const h = H(th), g = GRN[F(h(1) * (th.warm ? 6 : 5))], n = 2 + F(h(2) * 4), [cv, c] = mk(48, 36), bl = [[24 + (h(3) - .5) * 6, 21, 8]]; A(c, .4); R(c, 9, 30, 30, 3, '#04061a'); A(c, 1);
        for (let i = 0; i < n; i++) bl.push([13 + h(4 + i) * 22, 21 - h(9 + i) * 10, 6 + F(h(14 + i) * 5)]);
        bl.sort((a, b) => a[1] - b[1]); for (const [x, y, r] of bl) blob(c, x + 1, y + 2, r, g[0]); for (const [x, y, r] of bl) blob(c, x, y, r, g[1]); for (const [x, y, r] of bl) blob(c, x - 2, y - 2, r * .55, g[2]);
        const bc = h(20) > .45 ? BER[F(h(21) * BER.length)] : null; for (let q = 0; q < 12; q++) { const b = bl[q % bl.length], an = h(30 + q) * 6.28, d = h(45 + q) * b[2] * .8, x = b[0] + Math.cos(an) * d, y = b[1] + Math.sin(an) * d; if (bc && q % 2) { R(c, x, y, 2, 2, bc[0]); R(c, x, y, 1, 1, bc[1]); } else R(c, x, y, 2, 2, g[3]); }
        return { cv, ox: 24, oy: 32 }; },
      bigfern(th) { return fernU(th, 1); },
      fern(th) { return fernU(th, .62); },
      /* квіти: колір, число, висота стебел і форма голівки (ромашка, тюльпан, дзвоники) — свої в кожної куртинки */
      flowers(th) { const h = H(th), [cv, c] = mk(36, 24), mix = h(1) > .72, f0 = BER[F(h(2) * BER.length)], n = 4 + F(h(3) * 6), kind = F(h(4) * 3);
        for (let i = 0; i < n; i++) { const f = mix ? BER[F(h(40 + i) * BER.length)] : f0, x = F(3 + h(5 + i) * 28), st = 4 + F(h(15 + i) * 9), by = 18 + F(h(25 + i) * 4), y = by - st; R(c, x + 1, y, 1, st, '#1f7046'); R(c, x - 1 + (i % 2) * 3, by - F(st * .4), 2, 1, '#2a8a52');
          if (kind === 0) { R(c, x, y - 2, 3, 3, f[0]); R(c, x + 1, y - 1, 1, 1, f[1]); } else if (kind === 1) { R(c, x, y - 3, 3, 4, f[0]); R(c, x, y - 4, 1, 1, f[0]); R(c, x + 2, y - 4, 1, 1, f[0]); R(c, x + 1, y - 3, 1, 2, f[1]); } else { R(c, x, y - 1, 2, 2, f[0]); R(c, x + 1, y + 2, 2, 2, f[0]); R(c, x, y - 1, 1, 1, f[1]); } }
        return { cv, ox: 18, oy: 21 }; },
      /* гриби-світлячки: 2–5 грибів різного зросту, п'ять кольорів сяйва */
      glowshroom(th) { const h = H(th), col = [['#58e8c0', '#b8fff0', '#1f8a70'], ['#5ab8ff', '#c8ecff', '#2060a0'], ['#b48cff', '#e8dcff', '#5a3aa0'], ['#8af07a', '#dcffd0', '#2f8a34'], ['#ff8ad0', '#ffe0f2', '#a03a78']][F(h(1) * 5)], n = 2 + F(h(2) * 4), [cv, c] = mk(32, 24);
        for (let i = 0; i < n; i++) { const w = 3 + F(h(3 + i) * 6), x = F(2 + h(8 + i) * (27 - w)), st = 4 + F(h(13 + i) * 9), by = 20 + F(h(18 + i) * 3), y = by - st; R(c, x + (w >> 1), y + 2, 1, st - 2, '#c8f8e8'); R(c, x, y, w, 2, col[0]); R(c, x + 1, y - 1, w - 2, 1, col[1]); R(c, x, y + 2, w, 1, col[2]); }
        return { cv, ox: 16, oy: 22, glow: [col[0], 0, -6, 22, .5], pulse: true }; },
      /* кошик: шість видів плодів, різна ширина, лоза, з ручкою чи без, буває плід на землі */
      basket(th) { const h = H(th), fr = [['#d83a3a', '#ff8a7a'], ['#e8c83a', '#fff0a0'], ['#8a4ad0', '#c8a0ff'], ['#ff8a3a', '#ffd0a0'], ['#7ac83a', '#d0f0a0'], ['#c82a5a', '#ff8aa8']][F(h(1) * 6)], w = 7 + F(h(2) * 4), bh = 7 + F(h(3) * 4), wv = [['#a07a48', '#c8a068', '#6e5030'], ['#8a6238', '#b08650', '#5a3e20'], ['#b89a68', '#dcc090', '#80683c']][F(h(4) * 3)], [cv, c] = mk(34, 28), cx = 16, by = 24, ty = by - bh; flip(cv, c, h(9) > .5);
        A(c, .35); R(c, cx - w - 1, by - 1, w * 2 + 2, 3, '#04061a'); A(c, 1);
        if (h(5) > .55) { for (let j = 0; j < 8; j++) { const hw = Math.round(Math.sqrt(1 - (j - 7.5) * (j - 7.5) / 64) * (w - 1)); R(c, cx - hw - 1, ty - 9 + j, 2, 1, wv[2]); R(c, cx + hw - 1, ty - 9 + j, 2, 1, wv[2]); } R(c, cx - 3, ty - 10, 6, 1, wv[2]); }
        for (let i = 0, n = 3 + F(h(6) * 4); i < n; i++) { const x = cx - w + 1 + h(10 + i) * (w * 2 - 6), y = ty - 5 + h(16 + i) * 4; R(c, x, y, 4, 4, fr[0]); R(c, x, y, 2, 1, fr[1]); }
        R(c, cx - w, ty, w * 2, bh, wv[0]); R(c, cx - w, ty, w * 2, 2, wv[1]); for (let x = cx - w + 2; x < cx + w - 1; x += 3) R(c, x, ty + 2, 1, bh - 3, wv[2]); R(c, cx - w + 1, ty + F(bh / 2), w * 2 - 2, 1, wv[2]); R(c, cx - w + 1, by - 1, w * 2 - 2, 1, wv[2]);
        if (h(7) > .6) { R(c, cx + w + 2, by - 3, 4, 4, fr[0]); R(c, cx + w + 2, by - 3, 2, 1, fr[1]); }
        return { cv, ox: 17, oy: 25 }; },
      /* трояндовий кущ: купи листя й троянди розкладені по-своєму, п'ять кольорів цвіту */
      rosebush(th) { const h = H(th), [cv, c] = mk(60, 52), col = [['#ff5a8a', '#ffb0c8', '#a01c4a'], ['#fff0f0', '#ffffff', '#d8a0b0'], ['#e8283a', '#ff8a8a', '#8a1420'], ['#ffd84a', '#fff4b0', '#b08a1c'], ['#ffa07a', '#ffd8c4', '#b05a3a']][F(h(1) * 5)], n = 2 + F(h(2) * 3), bl = [[30, 35, 15]]; _sh(c, 30, 51, 46);
        for (let i = 0; i < n; i++) bl.push([16 + h(3 + i) * 28, 32 - h(8 + i) * 14, 9 + F(h(13 + i) * 6)]);
        bl.sort((a, b) => a[1] - b[1]); for (const [x, y, r] of bl) blob(c, x + 1, y + 2, r, '#0c3a2e'); for (const [x, y, r] of bl) blob(c, x, y, r, '#166048'); for (const [x, y, r] of bl) blob(c, x - 2, y - 3, r * .55, '#2a8a60');
        _dots(c, 16, 10, 12, 40, 30, ['#52b880', '#0c3a2e'], th.u);
        for (let i = 0, m = 5 + F(h(20) * 8); i < m; i++) { const b = bl[i % bl.length], an = h(30 + i) * 6.28, d = h(50 + i) * b[2] * .8, x = Math.round(b[0] + Math.cos(an) * d), y = Math.round(b[1] + Math.sin(an) * d * .9); R(c, x - 2, y - 2, 4, 4, col[0]); R(c, x - 1, y - 2, 2, 1, col[1]); R(c, x - 2, y + 1, 4, 1, col[2]); R(c, x, y - 1, 1, 1, col[2]); }
        return { cv, ox: 30, oy: 49 }; },
      /* смородина: число й довжина гілок свої, ягоди чотирьох кольорів, грона різної довжини */
      currant(th) { const h = H(th), [cv, c] = mk(56, 50), bc = [['#e8283a', '#ff8a8a'], ['#2a1c4a', '#6a5a9a'], ['#f0e8b0', '#ffffff'], ['#ff7ab0', '#ffd0e4']][F(h(1) * 4)], n = 6 + F(h(2) * 5); _sh(c, 28, 49, 42);
        for (let k = 0; k < n; k++) { const a = -Math.PI * (k + .5 + (h(5 + k) - .5) * .6) / n, L = 18 + h(20 + k) * 17; for (let i = 0; i < L; i++) R(c, 28 + Math.cos(a) * i * .8, 46 + Math.sin(a) * i, 1, 1, '#6e4c34');
          const ex = 28 + Math.cos(a) * L * .8, ey = 46 + Math.sin(a) * L, r = 5 + F(h(40 + k) * 4); blob(c, ex, ey, r, k % 2 ? '#3a8a44' : '#2f7c40'); blob(c, ex - 1, ey - 2, r * .55, '#6ac864');
          for (let j = 0, m = 1 + F(h(60 + k) * 5); j < m; j++) { R(c, ex - 2 + (k % 3), ey + 4 + j * 3, 3, 3, bc[0]); R(c, ex - 2 + (k % 3), ey + 4 + j * 3, 1, 1, bc[1]); } }
        return { cv, ox: 28, oy: 48 }; },
      /* наперстянка: 2–4 стебла різного зросту, чотири кольори дзвоників */
      foxglove(th) { const h = H(th), [cv, c] = mk(46, 78), col = [['#c86ad8', '#ffd4f4', '#8a3a9a'], ['#e88ae0', '#fff0fa', '#a04a98'], ['#f4f0e8', '#ffffff', '#b8a8a0'], ['#ffe27a', '#fff8d0', '#b89a2a']][F(h(1) * 4)], n = 2 + F(h(2) * 3); _sh(c, 23, 77, 30);
        for (let k = 0, m = 5 + F(h(3) * 4); k < m; k++) _lv(c, 23, 74, -Math.PI * (k + .5) / m, 9 + h(10 + k) * 6, 5, '#216036', '#45a04e');
        for (let k = 0; k < n; k++) { const x = F(8 + (k + .5) * 30 / n + (h(20 + k) - .5) * 5), hgt = 34 + F(h(30 + k) * 34); R(c, x, 74 - hgt, 2, hgt, '#2f7c40');
          for (let j = 0; j < hgt * (.5 + h(40 + k) * .25); j += 5) { const sd = (j / 5 + k) % 2 ? -4 : 2, yy = 76 - hgt + j; R(c, x + sd, yy, 4, 4, col[0]); R(c, x + sd + 1, yy + 2, 2, 2, col[1]); R(c, x + sd, yy + 3, 4, 1, col[2]); } }
        return { cv, ox: 23, oy: 76, sway: .7 }; },
      /* латаття: лист свого розміру з вирізом у свій бік; квітка рожева, біла чи жовта, пуп'янок або без квітки */
      lotus(th) { const h = H(th), [cv, c] = mk(24, 14), w = 5 + F(h(1) * 4), g = [['#1f7046', '#2a8a52', '#44a866'], ['#1a6a52', '#249070', '#48b890'], ['#2a6a2e', '#3c8a3a', '#62b050']][F(h(2) * 3)], cx = 12, k = h(3), f = [['#ff86c4', '#ffd0ea'], ['#f4f4ff', '#ffffff'], ['#ffe27a', '#fff4c8'], ['#c8a0ff', '#ece0ff']][F(h(4) * 4)]; flip(cv, c, h(5) > .5);
        R(c, cx - w, 5, w * 2, 6, g[0]); R(c, cx - w + 2, 3, w * 2 - 4, 10, g[1]); R(c, cx - w + 2, 4, w * 2 - 4, 2, g[2]); R(c, cx + F(h(6) * 3), 7 + F(h(7) * 2), w - 1, 2, '#0f3c7a'); if (h(8) > .5) R(c, cx - w + 3, 8, 2, 1, g[0]);
        if (k > .7) { R(c, cx - 5, 3, 6, 5, f[0]); R(c, cx - 4, 2, 4, 3, f[1]); R(c, cx - 3, 4, 2, 2, '#ffe27a'); } else if (k > .5) { R(c, cx - 3, 3, 3, 4, f[0]); R(c, cx - 2, 2, 1, 2, f[1]); }
        return { cv, ox: 12, oy: 9 }; },
      /* низькі купини (моховий горбок, ромашка, чорнобривці): купи листя кожен раз свої; цвіт — за видом, число й місця квіток свої */
      mossmound(th) { return moundU(th, 0); }, chamomile(th) { return moundU(th, 1); }, marigold(th) { return moundU(th, 2); },
      /* очерет: число стебел, зріст і нахил свої; буває з качалками */
      reed(th) { const h = H(th), [cv, c] = mk(34, 48), g = [['#1f5a3a', '#2f8a52', '#5ab070'], ['#2a5a2a', '#44863a', '#7ab45a'], ['#1c5448', '#2a8068', '#58b090']][F(h(1) * 3)], n = 5 + F(h(2) * 7), cat = h(3) > .5;
        for (let k = 0; k < n; k++) { const bx = 5 + k * 24 / n + h(10 + k) * 2, L = 18 + h(20 + k) * 24, lean = ((k + .5) / n - .5) * .5 + (h(30 + k) - .5) * .25; for (let j = 0; j < L; j++) R(c, bx + lean * j * j * .03 + lean * j * .4, 46 - j, j < L * .4 ? 2 : 1, 1, g[j > L * .7 ? 2 : (k + j) % 5 ? 1 : 0]);
          if (cat && h(40 + k) > .55) { const tx = bx + lean * L * L * .03 + lean * L * .4; R(c, tx - 1, 46 - L - 1, 3, 7, '#6a4428'); R(c, tx - 1, 46 - L - 1, 1, 7, '#9a6a40'); R(c, tx, 46 - L - 4, 1, 3, g[2]); } }
        return { cv, ox: 17, oy: 46, sway: .8 }; },
      /* ревінь: число черешків, довжина, розмір листа свої; черешки червоні, рожеві або зеленуваті */
      rhubarb(th) { const h = H(th), [cv, c] = mk(68, 50), st = [['#c83a4a', '#e8586a'], ['#e06a8a', '#ffa0b8'], ['#a8b04a', '#d0d870'], ['#a02a3a', '#c84858']][F(h(1) * 4)], n = 4 + F(h(2) * 5); _sh(c, 34, 49, 50);
        for (let k = 0; k < n; k++) { const a = -Math.PI * (k + .6 + (h(5 + k) - .5) * .5) / (n + .2), L = 15 + h(20 + k) * 15, ex = 34 + Math.cos(a) * L, ey = 46 + Math.sin(a) * L * .9, r = 6 + F(h(40 + k) * 5); for (let i = 0; i < L; i++) R(c, 34 + Math.cos(a) * i, 46 + Math.sin(a) * i * .9, 2, 2, i % 2 ? st[0] : st[1]);
          blob(c, ex, ey, r, k % 2 ? '#216036' : '#17482e'); blob(c, ex - 2, ey - 2, r * .65, '#2f7c40'); R(c, ex - r * .7, ey, r * 1.4, 1, '#6ac864'); R(c, ex, ey - r * .6, 1, r * 1.2, '#6ac864'); }
        return { cv, ox: 34, oy: 48 }; },
      /* розмарин: число стебел і зріст свої, цвіт блакитний, бузковий, білий або рожевий */
      rosemary(th) { const h = H(th), [cv, c] = mk(42, 56), f = [['#8a9aff', '#e0e4ff'], ['#b48cff', '#e8dcff'], ['#f0f0ff', '#ffffff'], ['#ff9ad0', '#ffe0f0']][F(h(1) * 4)], n = 9 + F(h(2) * 8), g = h(3) > .5 ? ['#3a6a5a', '#2a5248', '#7ab0a0'] : ['#4a7a4a', '#32583a', '#8ac08a']; _sh(c, 21, 55, 28);
        for (let k = 0; k < n; k++) { const bx = 8 + k * 26 / n, L = 20 + h(10 + k) * 28, ln = ((k + .5) / n - .5) * .5 + (h(30 + k) - .5) * .12; for (let j = 0; j < L; j++) { R(c, bx + ln * j, 53 - j, 2, 1, g[k % 2]); if (j % 3 === 0) R(c, bx + ln * j + (j % 2 ? 2 : -1), 53 - j, 1, 1, g[2]); }
          if (h(50 + k) > .6) { R(c, bx + ln * L, 52 - L, 3, 3, f[0]); R(c, bx + ln * L + 1, 53 - L, 1, 1, f[1]); } }
        return { cv, ox: 21, oy: 54, sway: .4 }; },
      /* топіарій: куля, дві кулі, три кулі ярусами або широка «хмара»; діжка й відтінок листя свої */
      topiary(th) { const h = H(th), [cv, c] = mk(48, 84), g = GRN[[0, 2, 4][F(h(1) * 3)]], pc = [['#d8dce8', '#ffffff', '#9a9eb4'], ['#b0603a', '#d88a5c', '#8a4424'], ['#3a3a5a', '#5a5a8a', '#22223a'], ['#8a6a44', '#b08a5c', '#5e4428']][F(h(2) * 4)], sh = F(h(3) * 4), cx = 24, by = 80, pw = 8 + F(h(4) * 3), ph = 10 + F(h(5) * 4), tr = 20 + F(h(6) * 14); _sh(c, cx, 83, 30);
        R(c, cx - pw, by - ph, pw * 2, ph, pc[0]); R(c, cx - pw, by - ph, pw * 2, 2, pc[1]); R(c, cx + pw - 4, by - ph + 2, 4, ph - 2, pc[2]); R(c, cx - pw + 2, by - ph + 5, pw * 2 - 4, 1, pc[2]);
        const ty = by - ph - tr; R(c, cx - 1, ty, 3, tr, '#5a4030'); R(c, cx - 1, ty, 1, tr, '#8a6a48');
        const ball = (y, r) => { blob(c, cx + 1, y + 2, r, g[0]); blob(c, cx, y, r, g[1]); blob(c, cx - r * .25, y - r * .3, r * .6, g[2]); for (let q = 0; q < r; q++) R(c, cx + (h(60 + q + y) - .5) * r * 1.5, y + (h(80 + q + y) - .5) * r * 1.4, 2, 2, g[3]); };
        if (sh === 0) ball(ty - 4, 12 + F(h(7) * 4)); else if (sh === 1) { ball(ty + 2, 11 + F(h(7) * 3)); R(c, cx - 1, ty - 18, 3, 10, '#5a4030'); ball(ty - 22, 7 + F(h(8) * 3)); }
        else if (sh === 2) { ball(ty + 3, 11 + F(h(7) * 2)); R(c, cx - 1, ty - 14, 3, 8, '#5a4030'); ball(ty - 16, 8 + F(h(8) * 2)); R(c, cx - 1, ty - 28, 3, 6, '#5a4030'); ball(ty - 30, 5); }
        else { const r = 12 + F(h(7) * 3); eblob(c, cx + 1, ty - 1, r + 6, r - 2, g[0]); eblob(c, cx, ty - 3, r + 5, r - 3, g[1]); eblob(c, cx - 4, ty - 6, r, r * .45, g[2]); for (let q = 0; q < 12; q++) R(c, cx + (h(60 + q) - .5) * r * 2.4, ty - 3 + (h(80 + q) - .5) * r, 2, 2, g[3]); }
        return { cv, ox: 24, oy: 82 }; },
      /* тачка: колір кузова й вантаж (земля, сіно, гарбузи, розсада) свої; дивиться ліворуч або праворуч */
      wheelbarrow(th) { const h = H(th), [cv, c] = mk(44, 30), bc = [['#4a7a8a', '#7ab0c0', '#2e5260'], ['#8a4a3a', '#c07a60', '#5a2e22'], ['#5a7a3a', '#8ab060', '#3a5224'], ['#7a6a9a', '#a89ad0', '#4a3e68'], ['#8a7a3a', '#c0b060', '#5a5022']][F(h(1) * 5)], ld = F(h(2) * 4); flip(cv, c, h(3) > .5);
        A(c, .35); R(c, 5, 26, 30, 3, '#04061a'); A(c, 1); R(c, 9, 11, 22, 9, bc[0]); R(c, 9, 11, 22, 2, bc[1]); R(c, 11, 20, 18, 2, bc[2]);
        if (ld === 0) { R(c, 11, 8, 18, 4, '#3a2a1e'); R(c, 14, 6, 8 + F(h(4) * 5), 3, '#5a4030'); } else if (ld === 1) { R(c, 10, 6, 20, 6, '#d8b848'); R(c, 13, 4, 12, 3, '#f0d870'); for (let q = 0; q < 6; q++) R(c, 10 + h(10 + q) * 19, 4 + h(20 + q) * 6, 3, 1, '#a88a28'); }
        else if (ld === 2) { for (let q = 0, m = 2 + F(h(4) * 2); q < m; q++) { const x = 11 + q * 6 + h(10 + q) * 2; blob(c, x + 3, 8, 3 + (q % 2), '#e8782a'); R(c, x + 2, 5, 2, 1, '#ffb060'); R(c, x + 3, 3, 1, 2, '#3f9a4a'); } }
        else { R(c, 11, 9, 18, 3, '#3a2a1e'); for (let q = 0; q < 5; q++) { const x = 12 + q * 3.5; R(c, x, 5 - (q % 2) * 2, 1, 5 + (q % 2) * 2, '#3f9a4a'); R(c, x - 1, 4 - (q % 2) * 2, 3, 2, '#6ac864'); } }
        R(c, 29, 14, 11, 2, '#8a6a44'); R(c, 21, 22, 2, 5, '#3a3a44'); blob(c, 10, 23, 4, '#22222c'); R(c, 9, 22, 2, 2, '#9a9aa8');
        return { cv, ox: 20, oy: 27 }; },
      /* ящик з урожаєм: шість видів плодів, ширина й висота, дошки свої; буває плід поруч на землі */
      crate(th) { const h = H(th), [cv, c] = mk(34, 26), col = [['#e8782a', '#ffb060'], ['#8a2a5a', '#c85a8a'], ['#c8b070', '#f0e0a0'], ['#d83a3a', '#ff8a7a'], ['#f0f0e0', '#ffffff'], ['#7a4ad0', '#b898ff']][F(h(1) * 6)], w = 9 + F(h(2) * 4), bh = 9 + F(h(3) * 4), wd = [['#8a6a44', '#b08a5c', '#5e4428', '#6e5234'], ['#7a5a3a', '#a07a50', '#4e3820', '#5e442a'], ['#a08a60', '#c8b080', '#6e5c38', '#84704a']][F(h(4) * 3)], cx = 15, by = 23, ty = by - bh; flip(cv, c, h(5) > .5);
        A(c, .35); R(c, cx - w - 1, by - 1, w * 2 + 2, 3, '#04061a'); A(c, 1);
        for (let q = 0, m = 3 + F(h(6) * 4); q < m; q++) { const x = cx - w + 1 + h(10 + q) * (w * 2 - 7), y = ty - 5 + h(20 + q) * 3; R(c, x, y, 5, 4, col[0]); R(c, x, y, 3, 1, col[1]); if (h(30 + q) > .4) R(c, x + 2, y - 2, 1, 2, '#3f9a4a'); }
        R(c, cx - w, ty, w * 2, bh, wd[0]); R(c, cx - w, ty, w * 2, 2, wd[1]); for (let y = ty + 4; y < by - 1; y += 4) R(c, cx - w, y, w * 2, 1, wd[2]); R(c, cx - w, ty, 2, bh, wd[3]); R(c, cx + w - 2, ty, 2, bh, wd[2]);
        if (h(7) > .65) { R(c, cx + w + 2, by - 4, 5, 4, col[0]); R(c, cx + w + 2, by - 4, 3, 1, col[1]); }
        return { cv, ox: 16, oy: 24 }; },
      /* горщик із травами: глина чотирьох відтінків, форма й зелень свої, буває з цвітом */
      pot(th) { const h = H(th), [cv, c] = mk(26, 30), g = [['#2f8a52', '#5cc070'], ['#6a5aa8', '#a898e0'], ['#3a7a6a', '#7ac0a8'], ['#6a8a2a', '#b0d060']][F(h(1) * 4)], pc = [['#b0603a', '#d88a5c', '#a05430', '#8a4424'], ['#8a8a94', '#b8b8c4', '#70707a', '#54545e'], ['#c89a5a', '#e8c080', '#b08444', '#8a6430'], ['#3a5a8a', '#6a8ac0', '#2e4a74', '#203454']][F(h(2) * 4)], w = 5 + F(h(3) * 3), ph = 7 + F(h(4) * 4), n = 5 + F(h(5) * 5), L = 7 + F(h(6) * 5), cx = 13, by = 27, ty = by - ph;
        A(c, .35); R(c, cx - w - 2, by - 1, w * 2 + 4, 3, '#04061a'); A(c, 1);
        for (let k = 0; k < n; k++) { const a = -Math.PI * (k + .5 + (h(10 + k) - .5) * .5) / n, l = L * (.7 + h(20 + k) * .5); for (let i = 0; i < l; i++) R(c, cx + Math.cos(a) * i, ty - 2 + Math.sin(a) * i, 2, 2, i > l * .6 ? g[1] : g[0]); if (h(30 + k) > .75) { const f = BER[F(h(7) * BER.length)]; R(c, cx + Math.cos(a) * l - 1, ty - 3 + Math.sin(a) * l, 3, 3, f[0]); R(c, cx + Math.cos(a) * l, ty - 3 + Math.sin(a) * l, 1, 1, f[1]); } }
        R(c, cx - w - 1, ty - 2, w * 2 + 2, 3, pc[0]); R(c, cx - w - 1, ty - 2, w * 2 + 2, 1, pc[1]); for (let j = 0; j < ph; j++) { const ww = w - j * (h(8) > .5 ? .3 : .15); R(c, cx - ww, ty + 1 + j, ww * 2, 1, j % 5 ? pc[2] : pc[3]); } R(c, cx - w + 1, ty + 1, 2, ph - 1, pc[1]);
        return { cv, ox: 13, oy: 28 }; },
      /* живопліт: довжина, висота й верх (рівний, заокруглений, хвилею) свої; буває з цвітом */
      hedge(th) { const h = H(th), [cv, c] = mk(42, 24), g = GRN[[0, 2, 3, 4][F(h(1) * 4)]], w = 11 + F(h(2) * 8), ht = 8 + F(h(3) * 6), top = F(h(4) * 3), cx = 21, by = 21, fl = h(5) > .6 ? BER[F(h(6) * BER.length)] : null;
        A(c, .35); R(c, cx - w - 1, by - 1, w * 2 + 2, 3, '#04061a'); A(c, 1);
        for (let x = -w; x < w; x += 2) { const k = x / w, d = top === 0 ? 0 : top === 1 ? Math.round((1 - Math.sqrt(1 - k * k)) * ht * .7) : Math.round((1 + Math.sin(x * .55 + h(7) * 6)) * 1.5); R(c, cx + x, by - ht + d, 2, ht - d, g[1]); R(c, cx + x, by - ht + d, 2, 2, g[2]); R(c, cx + x, by - 3, 2, 3, g[0]); }
        for (let q = 0; q < 14; q++) { const x = cx - w + 1 + h(10 + q) * (w * 2 - 4), y = by - ht + 4 + h(30 + q) * (ht - 8); if (fl && q % 3 === 0) { R(c, x, y, 2, 2, fl[0]); R(c, x, y, 1, 1, fl[1]); } else R(c, x, y, 2, 2, q % 3 ? g[2] : g[3]); }
        return { cv, ox: 21, oy: 22 }; },
      /* маки: число стебел і зріст свої; червоні, рожеві, білі, помаранчеві або мішані з волошками; буває з коробочками насіння */
      poppies(th) { const h = H(th), [cv, c] = mk(56, 52), col = [['#e8283a', '#ff7a6a', '#7a1420'], ['#ff7ab0', '#ffc0d8', '#a03a68'], ['#f4f0e8', '#ffffff', '#b0a8a0'], ['#ff8a2a', '#ffc070', '#a04a10']][F(h(1) * 4)], n = 9 + F(h(2) * 9), blue = h(3) > .6; _sh(c, 28, 51, 38);
        for (let k = 0; k < n; k++) { const bx = 9 + k * 38 / n + (h(10 + k) - .5) * 3, L = 12 + h(20 + k) * 20, ln = ((k + .5) / n - .5) * .7 + (h(30 + k) - .5) * .2, tx = bx + ln * L, ty = 49 - L, kd = h(40 + k); for (let j = 0; j < L; j++) R(c, bx + ln * j, 49 - j, 1, 1, k % 2 ? '#8ab04a' : '#5a8a34');
          if (kd < .5) { R(c, tx - 2, ty - 2, 5, 4, col[0]); R(c, tx - 1, ty - 3, 3, 1, col[1]); R(c, tx, ty - 1, 1, 2, '#1a1a22'); R(c, tx - 2, ty + 1, 5, 1, col[2]); } else if (kd < .68) { R(c, tx - 1, ty - 2, 3, 3, '#7a9a54'); R(c, tx - 1, ty - 3, 3, 1, '#4a6a30'); } else if (blue && kd < .88) { R(c, tx - 1, ty - 2, 3, 3, '#4a7aff'); R(c, tx, ty - 1, 1, 1, '#c0d4ff'); } else R(c, tx, ty - 2, 2, 3, '#6a9a3a'); }
        return { cv, ox: 28, oy: 50, sway: .6 }; },
      /* пампасна трава: густина, розкид і число волотей свої; волоті кремові, рожевуваті або сріблясті */
      pampas(th) { const h = H(th), [cv, c] = mk(64, 92), pl = [['#f0e4c0', '#fff6dc', '#c8b888'], ['#f0c8c8', '#ffe4e0', '#c89a98'], ['#dce0e8', '#f8faff', '#a8b0c0']][F(h(1) * 3)], n = 12 + F(h(2) * 10), m = 3 + F(h(3) * 5); _sh(c, 32, 91, 44);
        for (let k = 0; k < n; k++) { const dir = k % 2 ? 1 : -1, sp = .3 + h(10 + k) * .9, L = 26 + h(40 + k) * 22; let x = 32, y = 88; for (let i = 0; i < L; i++) { x += dir * sp * (.3 + i / L * 1.4) * .6; y -= 1 - i / L * .9; R(c, x, y, 2, 1, i > L * .6 ? '#c8d078' : k % 3 ? '#7a9a44' : '#5a7a34'); } }
        for (let k = 0; k < m; k++) { const bx = 32 + ((k + .5) / m - .5) * 26 + (h(70 + k) - .5) * 4, L = 46 + h(75 + k) * 30, ln = ((k + .5) / m - .5) * .3, ph = 14 + F(h(80 + k) * 12); for (let j = 0; j < L; j++) R(c, bx + ln * j, 88 - j, 1, 1, '#a8a060'); for (let j = 0; j < ph; j++) { const w = Math.max(1, Math.round(3.2 * Math.sin((j + 1) / (ph + 1) * 3.14))), yy = 88 - L - ph + j + 4, xx = bx + ln * (L + ph - j); R(c, xx - w, yy, w * 2, 1, pl[0]); R(c, xx - w, yy, 1, 1, pl[1]); if (j % 3 === 0) R(c, xx + w - 1, yy, 1, 1, pl[2]); } }
        return { cv, ox: 32, oy: 90 }; },
      /* сніп: товщина, зріст, розпушеність колосся свої; перевесло соломою або мотузкою; стоїть рівно чи трохи похилений */
      sheaf(th) { const h = H(th), [cv, c] = mk(30, 40), g = [['#c8a848', '#a88a36', '#e8cc68'], ['#d8b860', '#b89a44', '#f0dc88'], ['#b89438', '#96782a', '#dcc058']][F(h(1) * 3)], n = 6 + F(h(2) * 6), Hh = 22 + F(h(3) * 10), lean = (h(4) - .5) * .25, tie = h(5) > .5 ? '#7a5a2a' : '#c8643a', wst = F(Hh * .45);
        A(c, .35); R(c, 4, 37, 22, 3, '#04061a'); A(c, 1);
        for (let k = 0; k < n; k++) { const dx = (k - (n - 1) / 2) * 1.2; for (let j = 0; j < Hh; j++) R(c, 15 + lean * j + dx * (j < wst ? 1 - j / (wst + 3) : (j - wst + 2) / 7) * 1.5, 37 - j, 2, 1, (k + (j > Hh * .7 ? 1 : 0)) % 2 ? g[0] : g[1]); const ex = 15 + lean * Hh + dx * (Hh - wst + 2) / 7 * 1.5; R(c, ex - 1, 37 - Hh - 4 + (k % 3), 3, 5 + F(h(20 + k) * 2), g[2]); R(c, ex, 37 - Hh - 6 + (k % 3), 1, 2, g[2]); }
        R(c, 15 + lean * wst - 5, 37 - wst - 1, 10, 2, tie);
        return { cv, ox: 15, oy: 38 }; },
      /* цитрус у діжці: крона (куля, дві купи або розлога), плоди — апельсини, лимони, лайми чи мандарини, їх число й колір діжки свої */
      citrus(th) { const h = H(th), [cv, c] = mk(52, 84), fr = [['#ff9a2a', '#ffd070'], ['#ffe04a', '#fff4a0'], ['#9ad83a', '#d8f08a'], ['#ff6a2a', '#ffb070']][F(h(1) * 4)], pc = [['#c8683c', '#e89468', '#8a3e20'], ['#8a8a9a', '#b8b8c8', '#5a5a6a'], ['#3a5a8a', '#6a8ac0', '#203454'], ['#a08050', '#c8a878', '#6e5430']][F(h(2) * 4)], cx = 26, by = 80, tr = 20 + F(h(3) * 10), sh = F(h(4) * 3), pw = 11 + F(h(5) * 3), bl = []; _sh(c, cx, 83, 34);
        R(c, cx - pw, by - 16, pw * 2, 16, pc[0]); R(c, cx - pw - 2, by - 18, pw * 2 + 4, 4, pc[1]); R(c, cx + pw - 6, by - 14, 6, 14, pc[2]); R(c, cx - pw, by - 4, pw * 2, 2, '#15152a');
        const ty = by - 18 - tr; R(c, cx - 1, ty, 3, tr, '#5a4030'); R(c, cx - 1, ty, 1, tr, '#8a6a48');
        if (sh === 0) bl.push([cx, ty - 10, 18 + F(h(6) * 3)]); else if (sh === 1) bl.push([cx - 7, ty - 6, 12], [cx + 7, ty - 9, 12], [cx, ty - 18, 10 + F(h(6) * 3)]); else bl.push([cx - 10, ty - 6, 10], [cx + 10, ty - 6, 10], [cx, ty - 10, 13], [cx + (h(6) - .5) * 8, ty - 20, 8]);
        for (const [x, y, r] of bl) blob(c, x + 2, y + 2, r, '#0c3a2e'); for (const [x, y, r] of bl) blob(c, x, y, r - 1, '#166048'); for (const [x, y, r] of bl) blob(c, x - r * .3, y - r * .35, r * .55, '#2a8a60');
        for (let q = 0; q < 14; q++) { const b = bl[q % bl.length]; R(c, b[0] + (h(40 + q) - .5) * b[2] * 1.5, b[1] + (h(60 + q) - .5) * b[2] * 1.4, 2, 2, '#52b880'); }
        for (let q = 0, m = 4 + F(h(7) * 7); q < m; q++) { const b = bl[q % bl.length], x = Math.round(b[0] + (h(80 + q) - .5) * b[2] * 1.4), y = Math.round(b[1] + (h(100 + q) - .4) * b[2] * 1.2); R(c, x - 2, y - 2, 4, 4, fr[0]); R(c, x - 2, y - 2, 2, 2, fr[1]); }
        return { cv, ox: 26, oy: 82 }; },
      /* настурція: листя-щитки розкладені по-своєму, цвіт жовтий, помаранчевий, червоний або мішаний, число квіток своє */
      nasturtium(th) { const h = H(th), [cv, c] = mk(56, 34), cols = [['#ff8a1a', '#ffe27a'], ['#ffd21a', '#fff4b0'], ['#e83a2a', '#ffb07a'], ['#ff5a8a', '#ffd0e0']], c0 = F(h(1) * 4), mix = h(2) > .6, n = 9 + F(h(3) * 8), w = 30 + F(h(4) * 16), top = 8 + F(h(5) * 5), lv = []; _sh(c, 28, 33, w + 6);
        for (let k = 0; k < n; k++) lv.push([28 + (h(10 + k) - .5) * w, top + h(30 + k) * (24 - top), 3 + F(h(50 + k) * 3)]);
        lv.sort((a, b) => a[1] - b[1]); for (const [x, y, r] of lv) { blob(c, x, y + 1, r + 1, '#216036'); blob(c, x, y, r, Math.round(x) % 2 ? '#45a04e' : '#3a8a44'); R(c, x, y, 1, 1, '#c8f0a0'); }
        for (let q = 0, m = 3 + F(h(6) * 6); q < m; q++) { const l = lv[F(h(70 + q) * lv.length)], f = cols[mix ? F(h(90 + q) * 4) : c0], x = Math.round(l[0] + (h(80 + q) - .5) * 6), y = Math.round(l[1] - 3); R(c, x - 2, y - 1, 5, 4, f[0]); R(c, x - 1, y, 2, 2, f[1]); R(c, x - 2, y + 2, 5, 1, '#a04a10'); }
        return { cv, ox: 28, oy: 32 }; },
      /* лійка: колір, розмір і бік носика свої; буває з краплями */
      can(th) { const h = H(th), [cv, c] = mk(26, 22), g = [['#4a8a7a', '#7ac0b0', '#2e5e52'], ['#8a8a9a', '#c0c0d0', '#5a5a6a'], ['#c8683c', '#f09a70', '#8a3e20'], ['#4a6ab0', '#8aa8e8', '#2a3e74'], ['#c8a83a', '#f0d870', '#8a7020']][F(h(1) * 5)], w = 8 + F(h(2) * 4), bh = 9 + F(h(3) * 4), x0 = 7, by = 19, ty = by - bh; flip(cv, c, h(4) > .5);
        A(c, .35); R(c, 3, by - 1, w + 12, 3, '#04061a'); A(c, 1);
        R(c, x0, ty, w, bh, g[0]); R(c, x0, ty, 2, bh, g[1]); R(c, x0 + w - 2, ty, 2, bh, g[2]); R(c, x0, ty, w, 1, g[2]); if (h(5) > .5) R(c, x0 + 2, ty + F(bh / 2), w - 4, 1, g[1]);
        for (let i = 0; i < 7; i++) R(c, x0 + w + i, ty + 5 - i, 2, 2, g[0]); R(c, x0 + w + 6, ty - 3, 3, 3, g[1]); R(c, x0 - 4, ty + 2, 4, 2, g[2]); R(c, x0 - 4, ty + 2, 2, bh - 4, g[2]); R(c, x0 - 4, by - 4, 4, 2, g[2]);
        if (h(6) > .6) { R(c, x0 + w + 8, ty + 2, 1, 2, '#7fdcff'); R(c, x0 + w + 9, ty + 6, 1, 2, '#7fdcff'); }
        return { cv, ox: 13, oy: 20 }; },
      /* копиця: ширина, висота й верхівка (кругла, гостра з жердиною, пласка) свої; буває з вилами чи пташкою */
      haystack(th) { const h = H(th), [cv, c] = mk(48, 44), g = [['#b89a44', '#9a7e32', '#dcc070', '#7a6226', '#e8d488'], ['#c8aa58', '#a88c40', '#e8d088', '#86702e', '#f4e4a0'], ['#a88a3a', '#8a7028', '#c8ae60', '#6a561e', '#dcc878']][F(h(1) * 3)], w0 = 12 + F(h(2) * 7), Hh = 20 + F(h(3) * 12), top = F(h(4) * 3), cx = 24, by = 41;
        A(c, .35); R(c, cx - w0 - 3, by - 1, w0 * 2 + 6, 3, '#04061a'); A(c, 1);
        for (let j = 0; j < Hh; j++) { const k = (j + 1) / Hh, w = Math.max(2, Math.round(top === 1 ? w0 * Math.pow(k, .8) : top === 2 ? w0 * Math.min(1, .55 + k * .7) : w0 * Math.sin(Math.min(1, k * 1.25) * 1.57))), y = by - Hh + j; R(c, cx - w, y, w * 2, 1, j % 4 ? g[0] : g[1]); R(c, cx - w, y, 3, 1, g[2]); R(c, cx + w - 3, y, 3, 1, g[3]); }
        for (let q = 0; q < 14; q++) R(c, cx - w0 * .6 + h(20 + q) * w0 * 1.2, by - Hh * .8 + h(40 + q) * Hh * .7, 1, 3 + F(h(60 + q) * 3), g[4]);
        if (top === 1) { R(c, cx, by - Hh - 6, 1, 8, '#5e4428'); } const ex = h(5); if (ex < .25) { R(c, cx + w0 - 2, by - 16, 1, 16, '#6e5234'); R(c, cx + w0 - 4, by - 20, 5, 1, '#9a9aa8'); for (const d of [-2, 0, 2]) R(c, cx + w0 - 2 + d, by - 20, 1, 4, '#9a9aa8'); } else if (ex < .45) { R(c, cx - 2, by - Hh - 3, 4, 3, '#5a4a6a'); R(c, cx + 2, by - Hh - 2, 2, 1, '#ffb84a'); R(c, cx - 3, by - Hh - 2, 1, 1, '#3a2e4a'); }
        return { cv, ox: 24, oy: 42 }; },
      /* мішок: пузатість, зріст, полотно й латка або напис свої; буває розв'язаний, із зерном нагорі */
      sack(th) { const h = H(th), [cv, c] = mk(24, 28), g = [['#a89468', '#c8b88a', '#6e5e3e'], ['#b8a888', '#dcd0b0', '#7e7258'], ['#9a8050', '#c0a674', '#62502e']][F(h(1) * 3)], w0 = 5 + F(h(2) * 3), Hh = 13 + F(h(3) * 6), cx = 12, by = 25, ty = by - Hh, open = h(4) > .6; flip(cv, c, h(5) > .5);
        A(c, .35); R(c, cx - w0 - 3, by - 1, w0 * 2 + 6, 3, '#04061a'); A(c, 1);
        for (let j = 0; j < Hh; j++) { const w = w0 + Math.round(3 * Math.sin((j + 3) / (Hh + 3) * 3.14)); R(c, cx - w, ty + j, w * 2, 1, g[0]); R(c, cx - w, ty + j, 2, 1, g[1]); R(c, cx + w - 2, ty + j, 2, 1, g[2]); }
        if (open) { R(c, cx - w0, ty - 2, w0 * 2, 3, g[1]); R(c, cx - w0 + 1, ty - 2, w0 * 2 - 2, 2, '#e8cc68'); R(c, cx - 1, ty - 3, 3, 1, '#f0dc88'); } else { R(c, cx - 3, ty - 3, 6, 3, g[0]); R(c, cx - 4, ty, 8, 1, '#5e4428'); R(c, cx + 3, ty - 4, 2, 2, g[1]); }
        const k = h(6); if (k < .4) R(c, cx - 3, ty + F(Hh * .4), 6, 4, g[2]); else if (k < .7) { R(c, cx - 3, ty + F(Hh * .45), 6, 1, '#8a3a2a'); R(c, cx - 2, ty + F(Hh * .45) + 2, 4, 1, '#8a3a2a'); }
        return { cv, ox: 12, oy: 26 }; },
      /* ---- оазис ---- */
      /* агава: число й довжина листків свої, три відтінки (сиза, зелена, з жовтою облямівкою), буває з квітконосом */
      agave(th) { const h = H(th), [cv, c] = mk(48, 44), g = [['#3a5a5a', '#5a8482', '#84b0a8', '#c8e8d8'], ['#2f5a3a', '#4a8452', '#78b07a', '#c8e8b8'], ['#4a5a3a', '#6e8448', '#d8d078', '#f0f0c0']][F(h(1) * 3)], n = 7 + F(h(2) * 5), cx = 24, by = 40; A(c, .35); R(c, 8, by, 32, 3, '#04061a'); A(c, 1);
        if (h(3) > .72) { const L = 18 + F(h(4) * 8); R(c, cx, by - 8 - L, 2, L, '#8a9a5a'); for (let q = 0; q < 4; q++) R(c, cx - 3 + (q % 2) * 4, by - 8 - L + q * 3, 4, 2, '#e8dc7a'); }
        for (let k = 0; k < n; k++) { const a = -Math.PI * (k + .5 + (h(10 + k) - .5) * .5) / n, L = 10 + h(30 + k) * 10, w0 = 4 + h(50 + k) * 2.5; for (let i = 0; i < L; i++) { const w = Math.max(1, w0 * (1 - i / L)); R(c, cx + Math.cos(a) * i - w / 2, by + Math.sin(a) * i * .9, w, 1.5, i > L - 2 ? '#6a2a2a' : Math.cos(a) < -.2 ? g[2] : Math.cos(a) > .3 ? g[0] : g[1]); } R(c, cx + Math.cos(a) * 3, by + Math.sin(a) * 3, 1, 1, g[3]); }
        return { cv, ox: 24, oy: 41 }; },
      /* алое: число й довжина листків свої, два відтінки, буває з цвітом-свічкою (помаранчевим, червоним або жовтим) */
      aloe(th) { const h = H(th), [cv, c] = mk(54, 64), g = h(1) > .5 ? ['#2f6a5a', '#4a9480', '#6ab8a0', '#d8f8e8'] : ['#3a6a3a', '#5a9458', '#84bc78', '#e8f8c8'], n = 8 + F(h(2) * 6), cx = 27, by = 60; _sh(c, cx, 63, 38);
        for (let q = 0, m = h(3) > .55 ? 1 + F(h(4) * 2) : 0; q < m; q++) { const x = cx - 4 + q * 8, L = 26 + F(h(5 + q) * 14), f = [['#ff8a3a', '#ffd070'], ['#e8483a', '#ff9a7a'], ['#ffd84a', '#fff4b0']][F(h(8) * 3)]; R(c, x, by - 14 - L, 1, L, '#6a9a6a'); for (let j = 0; j < 9; j++) { R(c, x - 1 - (j > 3 ? 1 : 0), by - 14 - L + j, 3 + (j > 3 ? 2 : 0), 1, j % 2 ? f[0] : f[1]); } }
        for (let k = 0; k < n; k++) { const a = -Math.PI * (k + .5 + (h(10 + k) - .5) * .5) / n, L = 14 + h(30 + k) * 11, w0 = 5 + h(50 + k) * 2; for (let i = 0; i < L; i++) { const w = Math.max(1, w0 * (1 - i / L)), x = cx + Math.cos(a) * i - w / 2, y = by + Math.sin(a) * i * .9; R(c, x, y, w, 2, Math.cos(a) > .3 ? g[0] : Math.cos(a) < -.2 ? g[2] : g[1]); if (i % 4 === k % 4) R(c, x, y, 1, 1, g[3]); } }
        return { cv, ox: 27, oy: 62 }; },
      /* сухий кущик: число гілок, розлогість свої; буває з листочками, з дрібним цвітом або зовсім голий */
      drybush(th) { const h = H(th), [cv, c] = mk(40, 30), g = [['#7a6444', '#b8a070', '#9a8458'], ['#6a5a4a', '#a89880', '#8a7a64'], ['#8a6a3a', '#c8a868', '#a88a4a']][F(h(1) * 3)], n = 7 + F(h(2) * 7), ex = F(h(3) * 3), fc = BER[F(h(4) * BER.length)]; A(c, .3); R(c, 7, 27, 26, 3, '#04061a'); A(c, 1);
        for (let k = 0; k < n; k++) { const a = -Math.PI * (k + .5 + (h(10 + k) - .5) * .6) / n, L = 8 + h(30 + k) * 13; let x = 20, y = 28; for (let i = 0; i < L; i++) { x += Math.cos(a + (h(50 + k + i * 7) - .5) * .9); y += Math.sin(a) * .95; R(c, x, y, 1.3, 1.3, i > L * .6 ? g[1] : g[0]); if (i === Math.round(L * .55)) R(c, x + (k % 2 ? 2 : -2), y - 1, 2, 1, g[2]); }
          if (ex === 1 && k % 2) R(c, x - 1, y - 1, 2, 2, '#8a9a5a'); else if (ex === 2 && h(70 + k) > .5) { R(c, x - 1, y - 1, 2, 2, fc[0]); R(c, x - 1, y - 1, 1, 1, fc[1]); } }
        return { cv, ox: 20, oy: 28 }; },
      /* опунція: 3–7 «коржів» складаються по-своєму; плоди рожеві, цвіт жовтий чи червоний, або без них */
      opuntia(th) { const h = H(th), [cv, c] = mk(60, 60), g = h(1) > .5 ? ['#2a5a3a', '#4a9a5a', '#7ac888'] : ['#2a5a52', '#4a9484', '#80c8b4'], fr = [null, ['#ff5a8a', '#ffb0c8'], ['#ffd84a', '#fff4b0'], ['#e8483a', '#ff9a7a']][F(h(2) * 4)], pads = [[30, 46, 9 + F(h(3) * 3)]], n = 2 + F(h(4) * 5); _sh(c, 30, 59, 40);
        for (let k = 0; k < n; k++) { const b = pads[F(h(10 + k) * pads.length)], a = -1.57 + (h(20 + k) - .5) * 2.2, r = Math.max(5, b[2] - 1 - F(h(30 + k) * 3)), x = b[0] + Math.cos(a) * (b[2] + r) * .8, y = b[1] + Math.sin(a) * (b[2] + r) * .8; if (y - r > 3 && x - r > 3 && x + r < 57) pads.push([x, y, r]); }
        pads.forEach(([x, y, r], k) => { blob(c, x + 1, y + 1, r, g[0]); blob(c, x, y, r - 1, g[1]); blob(c, x - 2, y - 2, r * .5, g[2]); for (let q = 0; q < 6; q++) R(c, x - r * .6 + h(40 + k * 7 + q) * r * 1.2, y - r * .6 + h(90 + k * 7 + q) * r * 1.2, 1, 1, '#f0f0d8'); });
        if (fr) pads.forEach(([x, y, r], k) => { if (k && h(140 + k) > .35) { const fx = x + (h(150 + k) - .5) * r; R(c, fx - 1, y - r - 3, 4, 4, fr[0]); R(c, fx, y - r - 3, 2, 1, fr[1]); } });
        return { cv, ox: 30, oy: 58 }; },
      /* кактус-свічка: зріст, товщина, число й місця «рук» свої; цвіт на маківці білий, рожевий, жовтий або без нього */
      cactus(th) { const h = H(th), [cv, c] = mk(52, 88), g = h(1) > .5 ? ['#2a5a3a', '#3f8a52', '#6ab878', '#b8e8b0'] : ['#2a5a4e', '#3f8a78', '#6ab8a4', '#b8e8dc'], Hh = 38 + F(h(2) * 34), w = 9 + F(h(3) * 2) * 2, cx = 26, by = 84, fl = [null, ['#ffffff', '#ffe27a'], ['#ff86c4', '#ffd0ea'], ['#ffd84a', '#fff4b0']][F(h(4) * 4)]; _sh(c, cx, 87, 30);
        const col = (x, y, w, hh2) => { R(c, x + 2, y, w - 4, hh2, g[1]); R(c, x, y + 3, w, hh2 - 3, g[1]); R(c, x + 1, y + 1, w - 2, 3, g[1]); R(c, x + 2, y + 2, 2, hh2 - 2, g[2]); R(c, x + w - 3, y + 3, 3, hh2 - 3, g[0]); for (let j = y + 5; j < y + hh2; j += 5) { R(c, x + w / 2, j, 1, 1, g[3]); R(c, x - 1, j + 2, 1, 1, '#f0f0d8'); R(c, x + w, j, 1, 1, '#f0f0d8'); } };
        for (let k = 0, n = F(h(5) * 4); k < n; k++) { const sd = (k + (h(6) > .5 ? 1 : 0)) % 2 ? 1 : -1, ay = by - Hh * (.3 + h(10 + k) * .4), al = 8 + F(h(20 + k) * 16), ax = cx + sd * (w / 2 + 7); R(c, Math.min(cx, ax), ay, Math.abs(ax - cx), 6, g[1]); R(c, Math.min(cx, ax), ay + 4, Math.abs(ax - cx), 2, g[0]); col(ax - 3, ay - al, 7, al + 5); if (fl && h(30 + k) > .5) { R(c, ax - 2, ay - al - 3, 4, 3, fl[0]); R(c, ax - 1, ay - al - 2, 2, 1, fl[1]); } }
        col(cx - w / 2, by - Hh, w, Hh); if (fl) { R(c, cx - 3, by - Hh - 4, 6, 4, fl[0]); R(c, cx - 1, by - Hh - 3, 2, 2, fl[1]); }
        return { cv, ox: 26, oy: 86 }; },
      /* гібіскус: купи листя свої; цвіт червоний, помаранчевий, рожевий, жовтий чи білий; число й місця квітів свої */
      hibiscus(th) { const h = H(th), [cv, c] = mk(62, 62), fc = [['#e8283a', '#ff7a8a', '#8a1420'], ['#ff8a3a', '#ffc08a', '#a04a10'], ['#ff5aa0', '#ffb0d0', '#a02a60'], ['#ffd84a', '#fff4b0', '#b08a1c'], ['#f8f0f0', '#ffffff', '#d07a8a']][F(h(1) * 5)], n = 2 + F(h(2) * 3), bl = [[31, 42, 17]]; _sh(c, 31, 61, 46);
        for (let i = 0; i < n; i++) bl.push([16 + h(3 + i) * 30, 36 - h(8 + i) * 18, 10 + F(h(13 + i) * 6)]);
        bl.sort((a, b) => a[1] - b[1]); for (const [x, y, r] of bl) blob(c, x + 1, y + 2, r, '#0c3a2e'); for (const [x, y, r] of bl) blob(c, x, y, r - 1, '#166048'); for (const [x, y, r] of bl) blob(c, x - 2, y - 3, r * .55, '#2a8a60');
        for (let q = 0; q < 16; q++) { const b = bl[q % bl.length]; R(c, b[0] + (h(20 + q) - .5) * b[2] * 1.5, b[1] + (h(40 + q) - .5) * b[2] * 1.4, 2, 2, q % 3 ? '#52b880' : '#0c3a2e'); }
        for (let q = 0, m = 3 + F(h(60) * 5); q < m; q++) { const b = bl[q % bl.length], x = Math.round(b[0] + (h(61 + q) - .5) * b[2] * 1.3), y = Math.round(b[1] + (h(71 + q) - .5) * b[2] * 1.1); R(c, x - 3, y - 2, 7, 5, fc[0]); R(c, x - 2, y - 3, 5, 7, fc[0]); R(c, x - 2, y - 2, 3, 2, fc[1]); R(c, x - 3, y + 2, 7, 1, fc[2]); R(c, x, y, 1, 1, fc[2]); R(c, x + 1, y - 1, 2, 1, '#ffe27a'); }
        return { cv, ox: 31, oy: 60 }; },
      /* геліконія: число, нахил і довжина листків свої; суцвіття-«клешні» червоні, помаранчеві, рожеві чи жовті, 1–3 стебла */
      heliconia(th) { const h = H(th), [cv, c] = mk(64, 92), br = [['#e8283a', '#ffd84a'], ['#ff7a2a', '#ffe27a'], ['#ff5aa0', '#ffe0a0'], ['#ffd21a', '#7ac83a']][F(h(1) * 4)], n = 4 + F(h(2) * 3), cx = 32, by = 88; _sh(c, cx, 91, 40);
        for (let k = 0; k < n; k++) { const a = -Math.PI * (k + .6 + (h(10 + k) - .5) * .5) / (n + .2), L = 40 + h(20 + k) * 32, w = 8 + h(30 + k) * 5; for (let i = 0; i < L; i++) { const ww = Math.max(2, w * Math.sin(Math.PI * Math.min(1, i / L * 1.1))), x = cx + Math.cos(a) * i + Math.cos(a) * i * i * .004, y = by - 4 + Math.sin(a) * i + i * i * .003; R(c, x - ww / 2, y, ww, 2, i % 9 === 0 ? '#145a30' : Math.cos(a) > 0 ? '#238046' : '#45a85a'); R(c, x, y, 1, 2, '#a0e088'); } }
        for (let q = 0, m = 1 + F(h(3) * 3); q < m; q++) { const x0 = cx - 8 + q * 9 + (h(40 + q) - .5) * 4, L = 34 + F(h(45 + q) * 26), nb = 4 + F(h(50 + q) * 4); R(c, x0, by - L, 2, L, '#2a8a52'); for (let j = 0; j < nb; j++) { const sd = (j + q) % 2 ? 1 : -1, y = by - L + j * 6; for (let i = 0; i < 8; i++) R(c, x0 + sd * i - (sd < 0 ? 1 : 0), y + (i >> 1) - 3, 2, 3 - (i > 5 ? 1 : 0), i > 5 ? br[1] : br[0]); } }
        return { cv, ox: 32, oy: 90 }; },
      /* монстера: 3–6 розрізаних листків свого розміру й нахилу, два відтінки */
      monstera(th) { const h = H(th), [cv, c] = mk(52, 42), g = h(1) > .5 ? ['#0f4a2a', '#1a7040', '#2f9a56', '#8ad890'] : ['#0f4a40', '#1a7060', '#2f9a84', '#8ad8c4'], n = 3 + F(h(2) * 4), lv = []; A(c, .35); R(c, 8, 39, 36, 3, '#04061a'); A(c, 1);
        const lf = (x, y, r, fl) => { for (let j = -r; j <= r; j++) { const hw = Math.round(Math.sqrt(r * r - j * j) * 1.15); for (let i = -hw; i <= hw; i++) { if ((Math.abs(i) > hw * .35 && (j + r) % 5 === 3) || (i === 0 && j < -r * .5)) continue; R(c, x + i * fl, y + j, 1, 1, j < -r * .2 ? g[2] : i * fl < 0 ? g[1] : g[0]); } } R(c, x, y - r + 2, 1, r * 2 - 2, g[3]); for (let j = y + r; j < 39; j++) R(c, x + (26 - x) * (j - y - r) / Math.max(1, 39 - y - r), j, 2, 1, '#2a6a3a'); };
        for (let k = 0; k < n; k++) lv.push([10 + (k + .5) * 32 / n + (h(10 + k) - .5) * 4, 12 + h(20 + k) * 14, 6 + F(h(30 + k) * 5), h(40 + k) > .5 ? 1 : -1]);
        lv.sort((a, b) => a[1] - b[1]).forEach(q => lf(Math.round(q[0]), Math.round(q[1]), q[2], q[3]));
        return { cv, ox: 26, oy: 40 }; },
      /* деревовидна папороть: зріст стовбура, число й довжина вай свої */
      treefern(th) { const h = H(th), [cv, c] = mk(88, 100), g = h(1) > .5 ? ['#145a34', '#22804a', '#44a862', '#9ae0a0'] : ['#0e4a44', '#1a7468', '#30a08a', '#8ae0d0'], Hh = 34 + F(h(2) * 26), n = 7 + F(h(3) * 5), cx = 44, by = 96, ty = by - Hh, bend = (h(4) - .5) * 8; _sh(c, cx, 99, 40);
        for (let j = 0; j < Hh; j++) { const x = cx - 4 + bend * Math.pow(1 - j / Hh, 2) + Math.sin(j * .12) * 1.5; R(c, x, ty + j, 8, 1, j % 3 ? '#4a3224' : '#33221a'); R(c, x + 1, ty + j, 2, 1, '#6e4c34'); if (j % 5 === 0) R(c, x - 2 + (j % 2) * 10, ty + j, 2, 2, '#6e4c34'); }
        for (let k = 0; k < n; k++) { const a = -Math.PI * (k + .5 + (h(10 + k) - .5) * .5) / n, L = 24 + h(30 + k) * 16, cu = .9 + h(50 + k) * .8; let x = cx + bend, y = ty + 2; for (let i = 0; i < L; i++) { const an = a + (Math.cos(a) >= 0 ? 1 : -1) * cu * (i / L) * (i / L); x += Math.cos(an); y += Math.sin(an) * .9; R(c, x, y, 2, 1.4, g[1]); if (i % 2 === 0 && i > 2) { const sl = 7 * Math.sin(i / L * 3.14) + 1; for (const d of [1.2, -1.2]) for (let j = 1; j < sl; j++) R(c, x + Math.cos(an + d) * j, y + Math.sin(an + d) * j, 1.3, 1.3, j > sl * .6 ? g[3] : k % 2 ? g[2] : g[0]); } } }
        return { cv, ox: 44, oy: 98 }; },
      /* пальма: зріст і вигин стовбура, число й розмах листя, відтінок свої; кокосів 0–4 */
      palm(th) { const h = H(th), [cv, c] = mk(84, 104), bx = 42, lean = (h(1) - .5) * 30, Hh = 54 + F(h(2) * 22), P = [['#145a30', '#238046', '#45a85a', '#a0e088'], ['#1a5a20', '#308a34', '#5ab04a', '#b8e880'], ['#3a5a14', '#5a8424', '#86ac3e', '#d0e888']][F(h(3) * 3)], top = [bx + lean, 100 - Hh], n = 6 + F(h(4) * 4);
        A(c, .4); R(c, bx - 12, 100, 30, 3, '#04061a'); A(c, 1);
        for (let i = 0; i < Hh; i++) { const u = i / Hh, x = bx + lean * u * u, w = 7 - u * 2.5; R(c, x - w / 2, 102 - i, w, 1, i % 6 < 1 ? '#5a4630' : '#8a7050'); R(c, x - w / 2, 102 - i, 2, 1, '#b09870'); R(c, x + w / 2 - 1.5, 102 - i, 1.5, 1, '#4a3826'); }
        const fr = (a, L, droop) => { const sg = Math.cos(a) >= 0 ? 1 : -1; let x = top[0], y = top[1]; for (let i = 0; i < L; i++) { const u = i / L, an = a + droop * u * u * sg; x += Math.cos(an); y += Math.sin(an); if (i > 3 && i % 2 === 0) { const sl = 8 * Math.sin(Math.min(1, u * 1.3) * 3.14) + 2; for (const d of [1, -1]) for (let j = 1; j < sl; j++) R(c, x + Math.cos(an + d * 1.1) * j, y + Math.sin(an + d * 1.1) * j + j * j * .03, 1.4, 1.2, j > sl * .65 ? P[3] : Math.sin(an + d) < 0 ? P[2] : P[1]); } R(c, x, y, 2, 1.4, '#c8d088'); } };
        for (let k = 0; k < n; k++) { const a = -Math.PI * 1.06 + Math.PI * 1.12 * (k + .5 + (h(10 + k) - .5) * .5) / n, side = Math.abs(Math.cos(a)); fr(a, 24 + h(30 + k) * 12, .1 + side * (.8 + h(50 + k) * .6)); }
        for (let q = 0, m = F(h(5) * 5); q < m; q++) { const dx = -4 + q * 3 - (q > 2 ? 7 : 0), dy = 3 + (q % 2) * 3 + (q > 2 ? 3 : 0); blob(c, top[0] + dx, top[1] + dy, 3, '#5a3c22'); R(c, top[0] + dx - 2, top[1] + dy - 2, 2, 2, '#8a6038'); }
        return { cv, ox: bx, oy: 102 }; },
      /* діжка: висота, пузатість, дерево й обручі свої; з водою, з кришкою або з ковшем */
      barrel(th) { const h = H(th), bh = 16 + F(h(1) * 8), w0 = 6 + F(h(2) * 3), wd = [['#7a5638', '#a87a52', '#4a321e'], ['#6a4a30', '#94704a', '#3e2a18'], ['#8a6a48', '#b89468', '#5a4028'], ['#5a4a40', '#80706a', '#342a24']][F(h(3) * 4)], hp = h(4) > .5 ? ['#6a6a7a', '#9a9aae'] : ['#8a6a2a', '#c8a050'], [cv, c] = mk(28, 38), cx = 14, by = 34, ty = by - bh;
        A(c, .35); R(c, cx - w0 - 3, by - 1, w0 * 2 + 6, 3, '#04061a'); A(c, 1);
        for (let j = 0; j < bh; j++) { const w = w0 + Math.round(2.4 * Math.sin((j + 1) / (bh + 1) * 3.14)); R(c, cx - w, ty + j, w * 2, 1, wd[0]); R(c, cx - w, ty + j, 2, 1, wd[1]); R(c, cx + w - 2, ty + j, 2, 1, wd[2]); if (j > 1 && j < bh - 1) for (let q = -w + 4; q < w - 2; q += 4) R(c, cx + q, ty + j, 1, 1, wd[2]); }
        for (const y of h(5) > .6 ? [ty + 3, ty + F(bh / 2), by - 5] : [ty + 3, by - 5]) { R(c, cx - w0 - 2, y, w0 * 2 + 4, 2, hp[0]); R(c, cx - w0 - 2, y, w0 * 2 + 4, 1, hp[1]); }
        const k = h(6); if (k < .45) { R(c, cx - w0 + 1, ty - 1, w0 * 2 - 2, 2, '#2470b4'); R(c, cx - w0 + 2, ty - 1, w0, 1, '#7fdcff'); } else if (k < .75) { R(c, cx - w0, ty - 2, w0 * 2, 3, wd[1]); R(c, cx - w0, ty, w0 * 2, 1, wd[2]); R(c, cx - 1, ty - 3, 3, 1, hp[1]); } else { R(c, cx - w0 + 1, ty - 1, w0 * 2 - 2, 2, '#2470b4'); R(c, cx + 2, ty - 9, 1, 9, wd[1]); R(c, cx, ty - 10, 5, 2, hp[1]); }
        return { cv, ox: 14, oy: 35 }; }
    };
  })();
  /* ============ ГОРА ЗА САДОМ (власник 29.12: «щоб скали там йшли вже до самої гори і не було видно кінця скал») ============
   * Задня скеля не закінчується зубчастим гребенем: над світом вона здіймається ще на 25 клітинок тією самою породою (crag),
   * що вище, то більше тоне в нічній імлі. ВЕРШИНИ ВИДНО (власник 29.12, пізніше: «має бути видна вершина гір… теперішня висота — це
   * найвища точка»): гребінь із вершин і сідловин, найвища — на верху полотна; камера вище гори не піднімається (bio_scene.js: clampCam):
   * «не має бути видно, що за скелями… камера має зупинятися на якомусь краю вверху скали». Верхній водоспад спадає з гори.
   * Одне полотно, малюється раз; кладе його garden/bio_scene.js перед растром світу (між планетою й садом). */
  let _mt = null, _rg = null; const MTH = 800;
  /* Гребінь гори: вершини [частка ширини, верх у пікселях від найвищої точки, крутість схилу]; між ними сідловини. Посередині — сідло,
   * з якого спадає водоспад. back — другий, дальній хребет (темний силует за першим). */
  const MPK = [[.04, 250, .9], [.14, 96, 1.25], [.25, 200, 1.0], [.345, 60, 1.4], [.435, 0, 1.55], [.565, 26, 1.55], [.66, 160, 1.1], [.76, 74, 1.3], [.87, 215, .95], [.965, 128, 1.15]];
  const vn = (x, p, sd) => { const i = Math.floor(x / p), f = x / p - i, a = hh(i, sd), b = hh(i + 1, sd); return a + (b - a) * f * f * (3 - 2 * f); };
  function ridges() { if (_rg) return _rg; const W = B.W * S, n = W >> 1, fr = new Float32Array(n), bk = new Float32Array(n), fx0 = B.topFall ? (B.topFall.x - B.topFall.w / 2) * TP : -1, fx1 = B.topFall ? (B.topFall.x + B.topFall.w / 2) * TP : -1;
    let m = 1e9; for (let q = 0; q < n; q++) { const x = q * 2; let y = 1e9, yb = 1e9; for (const [f, py, sl] of MPK) { y = Math.min(y, py + Math.abs(x - f * W) * sl); yb = Math.min(yb, py * .7 + 90 + Math.abs(x - (f + .052) * W) * sl * .75); }
      y += (vn(x, 46, 21) - .5) * 40 + (vn(x, 13, 23) - .5) * 12; yb += (vn(x, 60, 31) - .5) * 50 + (vn(x, 17, 33) - .5) * 10;
      if (x >= fx0 - 26 && x < fx1 + 26) { const d = Math.max(0, Math.max(fx0 - x, x - fx1)) / 26; y = y * d + (150 + (vn(x, 22, 27) - .5) * 6) * (1 - d); }   /* сідло водоспаду: рівний поріг */
      fr[q] = Math.min(400, y); bk[q] = Math.min(470, yb); m = Math.min(m, fr[q]); }
    for (let q = 0; q < n; q++) { fr[q] = Math.round((fr[q] - m) / 2) * 2; bk[q] = Math.max(24, Math.round(bk[q] / 2) * 2); }   /* найвища вершина — рівно на верху полотна: вище гори немає */
    return (_rg = { fr, bk }); }
  function mountain() { if (_mt) return _mt; const W = B.W * S, [cv, c] = mk(W, MTH), { fr, bk } = ridges();
    c.translate(0, MTH); crag(c, 7, 0, W, -MTH, 0, () => 0, B.ROCK_Y * TP, x => WALLP[zpos(x < W / 2 ? 1 : 2)], null, 0, MTH); c.setTransform(1, 0, 0, 1, 0, 0);
    for (let q = 0; q < fr.length; q++) c.clearRect(q * 2, 0, 2, fr[q]);                                                                  /* над гребенем — небо */
    c.globalCompositeOperation = 'source-atop'; for (let y = 0; y < MTH; y += 8) { const u = 1 - y / MTH; A(c, Math.min(.5, u * .58)); R(c, 0, y, W, 8, '#0e0c2c'); }   /* імла: що вище, то темніше й синіше */
    /* гребінь читається на нічному небі: освітлене ребро (схил, повернутий ліворуч, — світліший), сніг на найвищих вершинах */
    for (let q = 0; q < fr.length; q++) { const x = q * 2, y = fr[q], up = fr[Math.min(fr.length - 1, q + 3)] < y, sn = Math.max(0, (118 - y) * .5 + (vn(x, 9, 41) - .5) * 14);
      A(c, up ? .5 : .22); R(c, x, y, 2, up ? 6 : 4, up ? '#cfd8ff' : '#8a94c8'); A(c, .16); R(c, x, y + 6, 2, 10, up ? '#cfd8ff' : '#0a0a22');
      if (sn > 2) { A(c, .92); R(c, x, y, 2, sn, up ? '#f4f8ff' : '#c4d0f0'); A(c, .5); R(c, x, y + sn, 2, 4, '#9aa8d8'); } }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (B.topFall) { const xa = Math.round((B.topFall.x - B.topFall.w / 2) * TP / 2) * 2, w = B.topFall.w * TP; for (let i = 0; i < w; i += 2) fallCol(c, xa + i, fr[(xa + i) >> 1] + 4, MTH, i < 4 || i >= w - 4, false, true); }   /* водоспад — від сідла до самого низу */
    /* дальній хребет — темний силует позаду, у просвітах між вершинами */
    c.globalCompositeOperation = 'destination-over'; for (let q = 0; q < bk.length; q++) { const x = q * 2, y = bk[q]; if (y >= fr[q]) continue; R(c, x, y, 2, fr[q] - y, '#1c1a44'); R(c, x, y, 2, 4, '#3a3c78'); if (y < 110) R(c, x, y, 2, (110 - y) * .3, '#7078b0'); }
    c.globalCompositeOperation = 'source-over'; return (_mt = cv); }
  /** Звідки починається верхній водоспад над стовпчиком x (пікселі растра; від'ємне — над світом, на горі). */
  mountain.fallTop = x => ridges().fr[Math.max(0, Math.min(ridges().fr.length - 1, Math.round(x) >> 1))] + 4 - MTH;
  mountain.h = MTH / S;   /* висота гори в одиницях світу — вище камера не піднімається */
  const cache = {}, BIG = { palm: 2, leanpalm: 2, tree: 2, pine: 1.4, 'sakura-s': 2, bamboo: 2.4, treefern: 1.2, heliconia: 1, pampas: 1.6 }, BIG2 = { cactus: 1, citrus: 1, topiary: 1 };   /* BIG2 — теж удвічі більші, але не гойдаються */
  /** Вивіска сектора: номер і назва мовою сайту (тексти — js/i18n, garden.bio.sec.<id>); перемальовується при зміні мови. */
  function sign(th) {
    const s = B.sector(th.sec), txt = s.n + ' · ' + String(NX.t('garden.bio.sec.' + s.id)).toUpperCase(), key = 'sign:' + th.sec + ':' + NX.i18n.lang; if (cache[key]) return cache[key];
    const F = '14px "Press Start 2P", monospace', [, mc] = mk(4, 4); mc.font = F; const tw = Math.ceil(mc.measureText(txt).width), w = tw + 28, [cv, c] = mk(w, 46);
    R(c, 12, 28, 4, 18, '#2a2748'); R(c, w - 16, 28, 4, 18, '#2a2748'); R(c, 0, 0, w, 30, s.col); R(c, 3, 3, w - 6, 24, '#120f2c'); R(c, 3, 3, w - 6, 1, '#2a2650');
    c.font = F; c.textBaseline = 'top'; c.fillStyle = s.col; c.fillText(txt, 14, 9);
    const sp = { cv, ox: w / 2, oy: 46, glow: [s.col, 0, -30, 70, .2] }; if (!document.fonts || document.fonts.check(F)) cache[key] = sp;   // шрифт ще вантажиться — не запам'ятовувати
    return sp;
  }
  /** КАМІНЦІ — ЖОДНОГО ОДНАКОВОГО (власник 28.12: «щоб кожен камінчик у ботанічному саду був не схожий на іншого… якісь більші, якісь менші,
   *  різних форм»). Камінь не має готової картинки: кожен будується зі свого місця в саду (зерно — його координати), тож двох однакових не буває.
   *  Різне в кожного: рід (круглий валун, плаский, високий гострий, пара, купка з трьох), розмір, нерівний контур, грані світла й тіні, тріщина,
   *  цятки, мох чи травинки. Порода — за кліматом зони (STONEP): темний замшілий у грибах, пісковик у сухій, базальт у тропіках тощо. */
  const STONEP = { 1: ['#10181a', '#2c4040', '#47625e', '#6c8c82', '#a2c0b0', '#4aa84a'], 2: ['#1c1614', '#4a3e3a', '#6e5e56', '#96867a', '#c4b6a8', null], 3: ['#3a2a10', '#7a6030', '#a08446', '#c8aa64', '#f0d890', null],
    4: ['#26323c', '#66808e', '#8ea6b2', '#bacdd4', '#e8f2f4', '#4aa85a'], 5: ['#2e140c', '#7a3a24', '#a45434', '#cc7a50', '#f0a67a', null], 6: ['#201e30', '#4c4a6c', '#6e6c92', '#9896b8', '#c8c6e0', '#5ab85a'],
    7: ['#4a3818', '#946e3c', '#b88e54', '#dcb474', '#fadc9c', null], 8: ['#4a3818', '#946e3c', '#b88e54', '#dcb474', '#fadc9c', '#2f9c5a'] };   /* оазис: порода одна, праворуч із мохом */
  function stone(th) {
    /* Камінь — огранена брила, а не пляма (власник 29.12: «деякі виглядають як комки пилу… зроби, щоб камінчики були красиві»): чіткий гранчастий
     * контур, кілька великих рівних граней (світла маківка, середні боки, темний низ), світлі ребра між гранями, блік, темна підошва. Без «шуму». */
    const sd = th.c * 13.37 + th.r * 7.91 + 1, h1 = n => hh(sd + n * 3.1, n * 1.7 + sd * .37), zn = B.zoneAt(Math.floor(th.c), Math.floor(th.r)) || 6, P = STONEP[zn] || STONEP[6];
    const GW = 36, GH = 28, base = GH - 3, kind = Math.floor(h1(1) * 5), rx = 5.5 + h1(2) * 7.5, ry = Math.min(18, rx * (kind === 1 ? .42 + h1(3) * .2 : kind === 2 ? 1.1 + h1(3) * .5 : .66 + h1(3) * .36)), mx = GW / 2 + (h1(4) - .5) * 3;
    const lobe = (x, r1, r2, n) => { const sides = 5 + Math.floor(h1(n + 8) * 4), rot = h1(n + 4) * 6.3, F = [[-.28 + (h1(n + 1) - .5) * .3, -.5, 4]];   /* грані: маківка, боки, низ */
      const nf = 2 + Math.floor(h1(n + 2) * 3); for (let k = 0; k < nf; k++) { const fx = -.75 + 1.5 * (k + .5 + (h1(n + 12 + k) - .5) * .6) / nf; F.push([fx, .12 + (h1(n + 20 + k) - .5) * .3, fx < -.2 ? 3 : fx < .35 ? 2 : 1]); }
      F.push([.1, .95, 1]); return { x, y: base - r2 * (.6 + h1(n) * .18), rx: r1, ry: r2, sides, rot, jag: .05 + h1(n + 3) * .08, p: h1(n + 5) * 6.3, F }; };
    const L = [lobe(mx, rx, ry, 10)];
    if (kind >= 3) { const sgn = h1(5) > .5 ? 1 : -1, k = .45 + h1(6) * .25; L.push(lobe(mx + sgn * rx * (.8 + h1(7) * .25), Math.max(3.5, rx * k), Math.max(3, ry * k * (.75 + h1(8) * .4)), 30)); if (kind === 4) { const k2 = .34 + h1(9) * .2; L.push(lobe(mx - sgn * rx * (.85 + h1(11) * .25), Math.max(3, rx * k2), Math.max(2.6, ry * k2), 50)); } }
    const g = new Int8Array(GW * GH).fill(-1), tn = new Int8Array(GW * GH), fc = new Int8Array(GW * GH);
    L.forEach((o, n) => { for (let y = 0; y < base; y++) for (let x = 0; x < GW; x++) { const dx = (x + .5 - o.x) / o.rx, dy = (y + .5 - o.y) / o.ry, st = 6.2832 / o.sides, a = Math.atan2(dy, dx) - o.rot, a2 = a - Math.round(a / st) * st;
        const k = Math.cos(st / 2) / Math.cos(a2) * (1 + o.jag * Math.sin(3 * (a + o.rot) + o.p)) * 1.08; if (Math.sqrt(dx * dx + dy * dy) > k) continue;                     /* багатокутник зі скругленням-хвилею */
        let bf = 0, bd = 9; o.F.forEach((f, q) => { const d = (dx - f[0]) * (dx - f[0]) + (dy - f[1]) * (dy - f[1]) * 1.6; if (d < bd) { bd = d; bf = q; } });
        g[y * GW + x] = n; fc[y * GW + x] = n * 8 + bf; tn[y * GW + x] = o.F[bf][2]; } });
    const [cv, c] = mk(GW * 2, GH * 2), at = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH ? -1 : g[y * GW + x]), F = (x, y) => fc[y * GW + x], T = (x, y) => tn[y * GW + x], px = (x, y, col) => R(c, x * 2, y * 2, 2, 2, col);
    for (let y = 0; y < base; y++) for (let x = 0; x < GW; x++) { const n = at(x, y); if (n < 0) continue; const t = T(x, y), edge = at(x - 1, y) < 0 || at(x + 1, y) < 0 || at(x, y - 1) < 0;
        let col = P[t];
        if (edge) col = P[0];
        else if (y === base - 1 || at(x + 1, y) > n || at(x - 1, y) > n) col = P[1];                                                   /* підошва й стик із сусідньою брилою */
        else if (at(x, y + 1) >= 0 && F(x, y + 1) !== F(x, y) && T(x, y + 1) < t) col = P[Math.min(4, t + 1)];                              /* світле ребро над темнішою гранню */
        else if (at(x + 1, y) >= 0 && F(x + 1, y) !== F(x, y) && T(x + 1, y) < t) col = P[Math.min(4, t + 1)];
        else if ((zn === 7 || zn === 8) && t > 1 && (y + Math.floor(h1(12) * 4)) % 4 === 0) col = P[t - 1];                                               /* пісковик — пласти */
        px(x, y, col);
        if (!edge && t === 4 && at(x - 1, y - 1) >= 0 && (at(x - 2, y - 1) < 0 || at(x - 1, y - 2) < 0)) { A(c, .55); px(x, y, '#ffffff'); A(c, 1); }   /* блік на маківці */
        if (P[5] && !edge && at(x, y - 1) >= 0 && at(x, y - 2) < 0 && h1(13) > .45 && hh(Math.floor(x / 3) + sd, 3) < .55) px(x, y, P[5]); }                 /* мох на маківці — лише в деяких */
    if (h1(14) > .6) { let x = Math.round(mx + (h1(15) - .3) * rx * .8), y = Math.round(L[0].y - ry * .25); for (let n = 0; n < 3 + h1(16) * 4; n++) { if (at(x, y) >= 0 && at(x, y - 1) >= 0 && at(x - 1, y) >= 0 && at(x + 1, y) >= 0 && y < base - 1) px(x, y, P[0]); y++; if (n % 2) x += h1(17) > .5 ? 1 : -1; } }   /* тріщина — рідко */
    if (P[5] && h1(18) > .5) for (let n = 0; n < 2 + h1(19) * 2; n++) { const sgn = n % 2 ? 1 : -1; let x = Math.round(mx + sgn * (rx + 1 + h1(60 + n) * 2)); if (kind >= 3) x += sgn * 4; if (x < 1 || x >= GW - 1 || at(x, base - 1) >= 0) continue; px(x, base - 1, P[5]); px(x, base - 2, P[5]); if (h1(70 + n) > .5) px(x + sgn, base - 3, P[5]); }   /* травинки при землі */
    /* КАМІНЬ І ЗЕМЛЯ / ВОДА (власник 29.12: «якщо воно вже в воду заходить, то має бути видно, що воно в воді лежить… зроби легеньку тінь по краях»).
     * Для кожного стовпчика каменя дивимось, що під ним — суша чи вода (wetAt). На суші — легка тінь-дотик під підошвою й тонка з тіньового боку.
     * У воді — низ каменя під водою (синіє, що нижче, то сильніше), на рівні води — смужка піни довкола, під нею темний відбиток у воді. */
    const X0 = th.c * TP - mx * 2, YB = th.r * TP + 2, wetC = x => wetAt(X0 + x * 2 + 1, YB) >= .5, col0 = x => { for (let y = base - 1; y >= 0; y--) if (at(x, y) >= 0) return true; return false; }, WL = base - 4;
    let wa = 99, wb = -1;
    for (let x = 0; x < GW; x++) { const has = at(x, base - 1) >= 0 || at(x, base - 2) >= 0, w = wetC(x);
      if (has && w) { wa = Math.min(wa, x); wb = Math.max(wb, x);
        for (let y = WL + 1; y < base; y++) if (at(x, y) >= 0) { A(c, .42 + .14 * (y - WL)); px(x, y, y === base - 1 ? '#1f7cbc' : '#3cb4d8'); A(c, 1); }             /* під водою */
        if (at(x, WL) >= 0 && (x + Math.floor(sd)) % 4 !== 0) { A(c, .9); px(x, WL, '#f2fcff'); A(c, 1); }                                                        /* піна на рівні води */
        A(c, .3); px(x, base, '#134888'); A(c, .16); px(x, base + 1, '#134888'); A(c, 1); }                                                                         /* відбиток у воді */
      else if (has) { A(c, .3); px(x, base, '#04061a'); A(c, .13); px(x, base + 1, '#04061a'); A(c, 1); }                                                            /* тінь-дотик на землі */
      else if (!w && (at(x - 1, base - 1) >= 0 || at(x + 1, base - 1) >= 0)) { A(c, .16); px(x, base, '#04061a'); px(x, base - 1, '#04061a'); A(c, 1); }
      else if (w && (at(x - 1, WL) >= 0 || at(x + 1, WL) >= 0) && wetC(x - 1 < 0 ? 0 : x - 1) && at(x, WL) < 0) { A(c, .85); px(x, WL, '#f2fcff'); A(c, .5); px(x, WL + 1, '#bfeaff'); A(c, 1); } }   /* піна обіймає камінь з боків */
    for (let y = Math.round(L[0].y); y < base - 1; y++) for (let x = GW - 2; x > 0; x--) if (at(x, y) >= 0) { if (at(x + 1, y) < 0 && !wetC(x + 1)) { A(c, .14); px(x + 1, y, '#04061a'); A(c, 1); } break; }   /* тонка тінь із тіньового (правого) боку */
    return { cv, ox: Math.round(mx * 2), oy: base * 2 + 1, wet: wb >= 0 ? [(wa - mx) * 2, (wb + 1 - mx) * 2] : null };
  }
  function sprite(th) {
    if (th.type === 'rock' || th.type === 'srock') { const key = 'stone:' + th.c + ':' + th.r; return cache[key] || (cache[key] = stone(th)); }
    if (th.u) { const key = 'u:' + th.type + ':' + th.c + ':' + th.r; if (cache[key]) return cache[key]; let q = UNI[th.type] ? UNI[th.type](th) : DRAW[th.type](Object.assign({}, th, { v: (th.u * .618) % 1 }));   /* предмет зі своїм зерном — своя картинка (UNI) */
      if (BIG[th.type] || BIG2[th.type]) { const [cv, c] = mk(q.cv.width * 2, q.cv.height * 2); c.drawImage(q.cv, 0, 0, cv.width, cv.height); q = { cv, ox: q.ox * 2, oy: q.oy * 2, sway: BIG[th.type] || 0 }; } return (cache[key] = q); }
    if (th.type === 'sign') return sign(th);
    if (th.type === 'door') return null;
    if (th.type === 'flora') return NX.bioFlora.sprite(th.id);
    if (th.type === 'islet') { const key = 'islet:' + th.kind + (th.big ? 'B' : '') + ':' + Math.floor(th.v * 12); if (cache[key]) return cache[key]; const q = DRAW.islet(th); if (!th.big) return (cache[key] = q);
      const [cv, c] = mk(q.cv.width * 2, q.cv.height * 2); c.drawImage(q.cv, 0, 0, cv.width, cv.height); return (cache[key] = Object.assign({}, q, { cv, ox: q.ox * 2, oy: q.oy * 2, glow: q.glow && [q.glow[0], 0, q.glow[2] * 2, q.glow[3] * 2, q.glow[4]] })); }   /* великі острівці — піксель як у Nexi; дрібні (каміння на річці) — як є */
    if (th.type === 'utree') { const key = 'utree:' + th.c + ':' + th.r; if (cache[key]) return cache[key]; const q = utree(th), [cv, c] = mk(q.cv.width * 2, q.cv.height * 2); c.drawImage(q.cv, 0, 0, cv.width, cv.height); return (cache[key] = { cv, ox: q.ox * 2, oy: q.oy * 2, sway: th.kind === 'fir' ? 1.4 : 2 }); }   /* дерева гаю під задньою скелею — кожне своє */
    if (BIG[th.type] || BIG2[th.type]) { const key = th.type + ':' + Math.floor(th.v * 12); if (cache[key]) return cache[key]; const q = DRAW[th.type](th), [cv, c] = mk(q.cv.width * 2, q.cv.height * 2); c.drawImage(q.cv, 0, 0, cv.width, cv.height); return (cache[key] = { cv, ox: q.ox * 2, oy: q.oy * 2, sway: BIG[th.type] || 0 }); }   // дерева-фон — удвічі більші: вони мають бути вищі за Nexi
    const key = th.type + (th.warm ? 'w' : '') + (th.sec && th.type === 'growlamp' ? ':' + th.sec + (th.flip ? 'f' : '') : '') + (th.d ? ':' + th.d.sec : '') + (th.v != null ? ':' + Math.floor(th.v * 12) : ''); return cache[key] || (cache[key] = DRAW[th.type] ? DRAW[th.type](th) : null);
  }
  const glows = {};
  function glowSprite(col) {
    if (glows[col]) return glows[col]; const [cv, c] = mk(64, 64), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(.4, col + '66'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return (glows[col] = cv);
  }
  // ---------- космос за куполом ----------
  let planetCv = null;
  function planet() {
    if (planetCv) return planetCv; const r = 70, [cv, c] = mk(r * 2 + 8, r * 2 + 8), cx = r + 4;
    const bands = ['#3a2a7a', '#4a3a9a', '#5a4ab0', '#3a5ab0', '#2a3a8a', '#6a4aa8', '#4a2a8a'];
    for (let j = -r; j <= r; j++) { const hw = Math.floor(Math.sqrt(r * r - j * j)); for (let i = -hw; i <= hw; i += 2) { const u = i / r, v = j / r, b = bands[Math.floor((v * 3.2 + Math.sin(u * 3 + v * 5) * .35 + 4) * 1.7) % 7], sh = u * .7 + v * .55;   // смуги й тінь: світло падає згори ліворуч
        c.fillStyle = sh > .62 ? '#0a0a26' : sh > .34 ? '#1a1650' : b; c.fillRect(cx + i, cx + j, 2, 1); } }
    for (const [x, y, rr] of [[-26, -18, 9], [14, -34, 6], [-8, 20, 12], [30, 4, 5]]) { blob(c, cx + x, cx + y, rr, 'rgba(20,16,70,.55)'); blob(c, cx + x - 1, cx + y - 1, rr - 3, 'rgba(120,110,220,.25)'); }
    c.globalCompositeOperation = 'destination-over'; const g = c.createRadialGradient(cx, cx, r - 4, cx, cx, r + 4); g.addColorStop(0, 'rgba(140,120,255,.5)'); g.addColorStop(1, 'rgba(140,120,255,0)'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
    return (planetCv = cv);
  }
  let skyCv = null, skyKey = '';
  /** Космос у координатах екрана (W×H пікселів полотна): туманності й зорі — готовим растром; мерехтіння — у сцені. */
  function sky(W, H) {
    const key = W + 'x' + H; if (skyKey === key) return skyCv; skyKey = key; const [cv, c] = mk(W, H); skyCv = cv;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#03041a'); g.addColorStop(.55, '#0a0a2e'); g.addColorStop(1, '#170f44'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    for (const [u, v, r, col] of [[.2, .18, .5, '#2a1466'], [.8, .3, .45, '#0e2a6a'], [.5, .7, .6, '#3a1058'], [.1, .85, .4, '#0e3a5a']]) { const gg = c.createRadialGradient(u * W, v * H, 0, u * W, v * H, r * W); gg.addColorStop(0, col); gg.addColorStop(1, '#000000'); c.globalAlpha = .55; c.fillStyle = gg; c.fillRect(0, 0, W, H); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; const px = Math.max(1, Math.round(W / 390));
    for (let n = 0; n < 220; n++) { const b = hh(n, 51); c.fillStyle = b > .9 ? '#ffffff' : b > .6 ? '#b8c8ff' : '#5a64a8'; c.fillRect(Math.floor(hh(n, 52) * W), Math.floor(hh(n, 53) * H), b > .93 ? px * 2 : px, b > .93 ? px * 2 : px); }
    return cv;
  }
  return { DRIP, EMIT, S, TP, paint, sprite, glowSprite, planet, sky, mountain, rise, hh, stairBox, wetAt, fallSpans, moonBox, domeJets, domeGear };
})();
