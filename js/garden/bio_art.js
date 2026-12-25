/* ============================================================================
 * garden/bio_art.js — БІОСФЕРА: ПІКСЕЛЬ-АРТ СВІТУ КОДОМ (NX.bioArt) — рельєф, вода, стежки, мости, споруди, спрайти
 * ----------------------------------------------------------------------------
 * Нічого не вирізано з картинок (docs/RULES.md): усе малюється прямокутниками в растр. Еталон стилю — кімнати Nexora:
 * темний фон, неон (фіолет, бірюза, маджента), темний контур, теплі акценти ліхтарів. Референс власника — лише ідея
 * простору; форми тут свої.
 *   S, TP                 — растр світу: S пікселів на одиницю (2 — як картинка кімнати), TP — клітинка в пікселях (32).
 *   paint(c, c0, r0, c1, r1) — НЕРУХОМЕ: клітинки прямокутника (земля секторів, стежки з бордюром і неоновим пунктиром,
 *                           сходи, вода з берегом, урвища, скеля з дверима сховища й лабораторії, грядки-експонати з
 *                           ґрунтом свого типу, технічні майданчики, труби систем, настили мостів, край купола).
 *                           Викликається раз на шматок світу (garden/bio_scene.js збирає растри шматками).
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
    ['#102b34', '#14363f', '#0c232c', '#1f5a50', '#2f7d5f'], ['#141a30', '#1a2340', '#0f1426', '#3a2f66', '#5a4a96'], ['#14302e', '#183a36', '#0f2624', '#2a6456', '#3b8468'],
    ['#2a2e22', '#33382a', '#22261c', '#6b6238', '#8f8448'], ['#10362a', '#144232', '#0c2a20', '#2a7a4e', '#44a866'], ['#1c3024', '#22392b', '#16271d', '#3a7448', '#58985a'],
    ['#143a22', '#18462a', '#0f2e1a', '#2f8a44', '#52b45e'], ['#5e5038', '#6a5c40', '#50442f', '#84724c', '#9c8a5c'], ['#0c2e22', '#10392a', '#08241a', '#1f7046', '#35a05e'],
  ];
  const ROCKP = ['#2b2752', '#332f60', '#3b3670', '#252148'], NEON = { water: ['#17607a', '#58d8f0', '#0c3a4c', '#8aeaff'], power: ['#5a2470', '#ff7ae0', '#34123f', '#ffb0f0'] };
  const land = k => k !== K.WATER && k !== K.FALL && k !== K.BRIDGE && k !== K.VOID;

  // ---------- клітинки ----------
  function ground(c, col, row, x, y) {
    const p = GR[B.secAt(col, row)] || GR[0], dry = B.secAt(col, row) === 7;
    R(c, x, y, TP, TP, p[0]);
    for (let n = 0; n < 6; n++) { const u = hh(col * 7 + n, row * 3 + n * 5), v = hh(col + n * 11, row * 9 + n); R(c, x + u * 28, y + v * 28, n % 2 ? 4 : 6, 2, n % 3 ? p[1] : p[2]); }
    for (let n = 0; n < 2; n++) { const u = hh(col * 5 + n * 3, row * 13 + n), v = hh(col * 17 + n, row + n * 7); if (u < .25 && !dry) continue; const tx = x + 3 + u * 24, ty = y + 5 + v * 22;
      if (dry) { R(c, tx, ty, 4, 3, '#463c2a'); R(c, tx, ty, 3, 1, '#8a7a56'); } else { R(c, tx, ty, 2, 4, p[3]); R(c, tx + 2, ty - 2, 2, 6, p[4]); R(c, tx + 4, ty + 1, 2, 3, p[3]); } }
  }
  function pathCell(c, col, row, x, y, plaza) {
    R(c, x, y, TP, TP, plaza ? '#383466' : '#322e5a');
    for (let j = 0; j < 2; j++) { const yy = y + j * 16, off = ((row * 2 + j) % 2 ? 6 : 22) + Math.floor(hh(col, row * 2 + j) * 6) - 3;
      if (hh(col * 3 + j, row * 5) > .6) R(c, x, yy, off, 16, plaza ? '#3f3b72' : '#383463'); if (hh(col * 9 + j, row * 2) > .75) R(c, x + off, yy, TP - off, 16, '#2d2952');
      R(c, x, yy, TP, 2, '#231f45'); R(c, x, yy + 2, TP, 1, '#454080'); R(c, x + off, yy, 2, 16, '#231f45'); }
    if (plaza) return;
    const E = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    E.forEach(([dc, dr], n) => { if (B.walkable(col + dc, row + dr)) return; const hz = n < 2, ex = n === 3 ? x + TP - 4 : x, ey = n === 1 ? y + TP - 4 : y;   // бордюр і неоновий пунктир по краю
      R(c, ex, ey, hz ? TP : 4, hz ? 4 : TP, '#5a5596'); R(c, n === 3 ? ex + 3 : ex, n === 1 ? ey + 3 : ey, hz ? TP : 1, hz ? 1 : TP, '#1d1a3a');
      if (col < 18 || col > 41) return;                                             // неоновий пунктир — лише на головних алеях і набережних, стежки секторів спокійні
      A(c, .7); for (let d = 4; d < TP; d += 16) R(c, hz ? x + d : (n === 3 ? ex : ex + 2), hz ? (n === 1 ? ey : ey + 2) : y + d, hz ? 9 : 2, hz ? 2 : 9, '#3be8ff'); A(c, 1); });
    if ((col === 19 || col === 40) && row % 4 === 0) { A(c, .8); R(c, x + 13, y + 10, 6, 12, '#3be8ff'); R(c, x + 10, y + 13, 12, 6, '#3be8ff'); R(c, x + 13, y + 13, 6, 6, '#c8f8ff'); A(c, 1); }   // навігаційні ромби алей
  }
  function stairs(c, col, row, x, y) {
    const ramp = B.tagAt(col, row) === 1;
    for (let j = 0; j < 4; j++) { R(c, x, y + j * 8, TP, 5, ramp ? '#55508c' : '#5f5a9c'); R(c, x, y + j * 8, TP, 1, '#8480c4'); R(c, x, y + j * 8 + 5, TP, 3, '#262350'); }
    for (const d of [-1, 1]) if (B.at(col + d, row) !== K.STAIRS) { const ex = d < 0 ? x : x + TP - 5; R(c, ex, y, 5, TP, '#1c1938'); R(c, ex + (d < 0 ? 3 : 0), y, 2, TP, ramp ? '#ffb46a' : '#b48cff'); }
  }
  /** Скельна стіна: ряди нерівних брил; розкладка брил — від світових координат, тож сусідні клітинки сходяться. */
  function rock(c, x, y, w, h, dark) {
    R(c, x, y, w, h, dark ? '#1d1a3c' : '#2a2650');
    for (let j = Math.floor(y / 12); j * 12 < y + h; j++) { let bx = -Math.floor(hh(j, 3) * 30);
      for (let n = 0; bx < x + w; n++) { const bw = 18 + Math.floor(hh(j * 5 + n, n * 3 + j) * 26);
        if (bx + bw > x) { const x0 = Math.max(x, bx), x1 = Math.min(x + w, bx + bw), y0 = Math.max(y, j * 12), y1 = Math.min(y + h, j * 12 + 12);
          if (x1 > x0 && y1 > y0) { R(c, x0, y0, x1 - x0, y1 - y0, ROCKP[Math.floor(hh(j * 7 + n, n + j * 13) * 4)]); if (j * 12 >= y) R(c, x0, y0, x1 - x0, 1, '#4a4588'); if (bx + bw <= x + w) R(c, bx + bw - 1, y0, 1, y1 - y0, '#17142e'); if (j * 12 + 11 < y + h) R(c, x0, y1 - 1, x1 - x0, 1, '#17142e');
            if (hh(j * 3 + n, n * 9) > .86 && y0 === j * 12) { R(c, x0 + 2, y0, Math.min(8, x1 - x0 - 2), 2, '#2f7d5f'); R(c, x0 + 4, y0 + 2, 2, 3, '#1f5a50'); } } }
        bx += bw; } }
    if (dark) { A(c, .35); R(c, x, y, w, h, '#06081c'); A(c, 1); }
  }
  function cliff(c, col, row, x, y) {
    const top = B.at(col, row - 1) !== K.CLIFF;
    rock(c, x, y, TP, TP);
    if (top) { const p = GR[B.secAt(col, row - 1)] || GR[0]; R(c, x, y, TP, 5, p[0]); R(c, x, y + 4, TP, 2, p[4]); for (let n = 0; n < 3; n++) R(c, x + 2 + hh(col * 3 + n, row) * 26, y + 6, 2, 2 + hh(col, n) * 5, p[3]); A(c, .4); R(c, x, y + 9, TP, 1, '#b48cff'); A(c, 1); }
    else { A(c, .5); R(c, x, y + TP - 10, TP, 10, '#06081c'); A(c, 1); }
  }
  function water(c, col, row, x, y) {
    let d = 3; for (let a = 1; a <= 2 && d === 3; a++) for (const [dc, dr] of [[a, 0], [-a, 0], [0, a], [0, -a]]) if (land(B.at(col + dc, row + dr))) d = Math.min(d, a);
    const warm = row >= 54;
    R(c, x, y, TP, TP, d === 1 ? (warm ? '#15587f' : '#13498a') : d === 2 ? (warm ? '#124f78' : '#114282') : (warm ? '#104870' : '#0f3c7a'));
    if (d < 3) for (let n = 0; n < 5; n++) R(c, x + hh(col * 13 + n, row) * 28, y + hh(col, row * 11 + n) * 28, 4, 2, d === 1 ? (warm ? '#124f78' : '#114282') : (warm ? '#104870' : '#0f3c7a'));
    for (let n = 0; n < 3; n++) R(c, x + hh(col * 3 + n, row * 7) * 24, y + 4 + hh(col + n * 5, row * 3) * 24, 6, 1, '#2f7fd0');
    if (land(B.at(col, row - 1))) { R(c, x, y, TP, 5, '#081a40'); A(c, .55); R(c, x, y + 5, TP, 2, '#7fdcff'); A(c, 1); }
    if (land(B.at(col, row + 1))) { A(c, .5); R(c, x, y + TP - 2, TP, 2, '#7fdcff'); A(c, 1); }
    for (const d2 of [-1, 1]) if (land(B.at(col + d2, row))) { A(c, .45); R(c, d2 < 0 ? x : x + TP - 2, y, 2, TP, '#7fdcff'); A(c, 1); }
  }
  function fall(c, col, row, x, y) {
    R(c, x, y, TP, TP, '#16407e');
    for (let n = 0; n < 5; n++) { const u = hh(col * 11 + n, 5); R(c, x + u * 28, y, 2 + (n % 2) * 2, TP, n % 2 ? '#2f7fd0' : '#4fa4ea'); }
    if (B.at(col - 1, row) !== K.FALL) R(c, x, y, 3, TP, '#17142e'); if (B.at(col + 1, row) !== K.FALL) R(c, x + TP - 3, y, 3, TP, '#17142e');
  }
  function rim(c, col, row, x, y) {
    if (B.tagAt(col, row) === 2) { rock(c, x, y, TP, TP, true); return; }
    const j = row - 70;
    if (j === 0) { R(c, x, y, TP, TP, '#1e1c40'); R(c, x, y, TP, 4, '#4a4690'); R(c, x, y + 4, TP, 2, '#0e0c22'); A(c, .8); R(c, x, y + 12, TP, 2, '#3be8ff'); A(c, 1); if (col % 2) R(c, x + TP - 2, y + 6, 2, TP - 6, '#131129'); R(c, x + 6, y + 20, 3, 3, '#5a5596'); }
    else if (j === 1) { R(c, x, y, TP, TP, '#161434'); if (col % 2) R(c, x + TP - 2, y, 2, TP, '#0e0c22'); A(c, .35); R(c, x, y + 20, TP, 1, '#b48cff'); A(c, 1); }
    else if (j === 2) { R(c, x, y, TP, 14, '#100e28'); A(c, .5); R(c, x, y + 14, TP, 6, '#0a0920'); A(c, 1); }
  }
  function pad(c, col, row, x, y) {
    const t = B.tagAt(col, row), n = t === 2 ? '#58d8f0' : t === 3 ? '#ff9a4a' : '#ff5ad6';
    R(c, x, y, TP, TP, '#262448'); R(c, x + 2, y + 2, TP - 4, TP - 4, '#302d5a'); R(c, x + 2, y + 2, TP - 4, 1, '#4a4690');
    for (const [a, b] of [[4, 4], [TP - 6, 4], [4, TP - 6], [TP - 6, TP - 6]]) R(c, x + a, y + b, 2, 2, '#6a65a8');
    A(c, .8); if (B.at(col - 1, row) !== K.PAD && B.at(col, row - 1) !== K.PAD) { R(c, x, y, 10, 2, n); R(c, x, y, 2, 10, n); } if (B.at(col + 1, row) !== K.PAD && B.at(col, row + 1) !== K.PAD) { R(c, x + TP - 10, y + TP - 2, 10, 2, n); R(c, x + TP - 2, y + TP - 10, 2, 10, n); } A(c, 1);
  }
  function deck(c, col, row, x, y) {
    const t = B.tagAt(col, row), u = B.underAt(col, row);
    if (u === K.WATER) water(c, col, row, x, y); else ground(c, col, row, x, y);
    if (t === 2) return;                                                              // Місячний міст — окремою спорудою (дуга)
    if (t === 1) { R(c, x, y + 2, TP, TP - 4, '#4a4682'); R(c, x, y + 2, TP, 2, '#6a65a8'); R(c, x + TP - 2, y + 2, 2, TP - 4, '#2f2b5c'); R(c, x + 8, y + 10, 16, 12, '#423e78'); }
    else { R(c, x, y, TP, TP, '#4c3e60'); for (let n = 0; n < 4; n++) { R(c, x + n * 8, y, 1, TP, '#33294a'); R(c, x + n * 8 + 1, y, 1, TP, '#5e4e76'); } }
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([dc, dr], n) => { if (B.walkable(col + dc, row + dr)) return; const hz = n < 2, ex = n === 3 ? x + TP - 3 : x, ey = n === 1 ? y + TP - 3 : y;
      R(c, ex, ey, hz ? TP : 3, hz ? 3 : TP, '#1d1a3a'); A(c, .75); R(c, n === 3 ? ex : ex + (hz ? 0 : 1), n === 1 ? ey : ey + (hz ? 1 : 0), hz ? TP : 2, hz ? 2 : TP, t === 1 ? '#3be8ff' : '#ffb46a'); A(c, 1);
      if (n === 1) { A(c, .4); R(c, x, y + TP, TP, 4, '#04061a'); A(c, 1); } });
  }

  // ---------- грядки-експонати ----------
  const SOIL = {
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
  function bed(c, b) {
    const x = b.c * TP + 2, y = b.r * TP + 2, w = b.w * TP - 4, h = b.h * TP - 4, F = 9;
    A(c, .45); R(c, x + 3, y + h, w, 4, '#04061a'); A(c, 1);                           // тінь на землі
    R(c, x, y, w, h, '#4a4688'); R(c, x, y, w, 3, '#8480c4'); R(c, x, y, 3, h - F, '#6a65a8');
    R(c, x, y + h - F, w, F, '#24214a'); R(c, x, y + h - F, w, 1, '#6a65a8'); A(c, .55); R(c, x + 6, y + h - 4, w - 12, 1, B.sector(b.sec).col); A(c, 1);   // передня стінка з ниткою кольору сектора
    (SOIL[b.soil] || SOIL.earth)(c, x + 4, y + 4, w - 8, h - F - 6);
    R(c, x + 4, y + 4, w - 8, 2, 'rgba(4,6,26,.45)');
  }

  // ---------- магістралі систем ----------
  function pipe(c, p) {
    const col = NEON[p.sys], x = Math.round(p.pts[0][0] * TP), r0 = Math.min(p.pts[0][1], p.pts[1][1]), r1 = Math.max(p.pts[0][1], p.pts[1][1]), cc = Math.floor(p.pts[0][0]);
    for (let r = r0; r <= r1; r++) { const y = r * TP, k = B.at(cc, r);
      if (B.walkable(cc, r)) { R(c, x - 5, y + 4, 10, TP - 8, '#14122b'); for (let j = 7; j < TP - 6; j += 5) R(c, x - 4, y + j, 8, 2, '#3a3668'); continue; }   // під стежкою — решітка лотка
      if (k === K.WATER || k === K.FALL) continue;
      R(c, x - 4, y, 8, TP, '#0a0920'); R(c, x - 3, y, 6, TP, col[0]); R(c, x - 3, y, 2, TP, col[1]); R(c, x + 2, y, 1, TP, col[2]);
      R(c, x - 4, y + 14, 8, 4, col[3]); R(c, x - 4, y + 17, 8, 1, col[2]); }
  }

  // ---------- споруди, що лежать на землі ----------
  /** Підйом настилу Місячного мосту над берегом у точці x (одиниці): дуга між колонками 25 і 35. */
  const rise = x => { const u = (x / B.T - 25) / 10; return u <= 0 || u >= 1 ? 0 : 13 * Math.sin(Math.PI * u); };
  function moonDeck(c) {
    const x0 = 25 * TP, w = 10 * TP, y0 = 44 * TP, h = 2 * TP;
    for (let i = 0; i < w; i += 4) { const up = Math.round(rise((x0 + i) / S) * S), y = y0 - up;
      A(c, .35); R(c, x0 + i, y0 + h + up * .4, 4, 5, '#04061a'); A(c, 1);            // тінь дуги на воді
      R(c, x0 + i, y + h, 4, up + 6, i % 32 < 4 ? '#17142e' : '#2f2b5c');             // бічна грань арки
      R(c, x0 + i, y, 4, h, (i >> 2) % 4 ? '#5a5596' : '#4a4686'); R(c, x0 + i, y, 4, 2, '#8480c4'); R(c, x0 + i, y + h - 3, 4, 3, '#3a3670');
      if (i % 16 === 0) R(c, x0 + i, y + 2, 1, h - 5, '#3a3670');
      A(c, .8); R(c, x0 + i, y - 2, 4, 2, '#b48cff'); A(c, 1); }                       // задній поручень — неонова нитка
    for (let i = 8; i < w; i += 32) { const up = Math.round(rise((x0 + i) / S) * S); R(c, x0 + i, y0 - up - 12, 3, 12, '#2a2748'); R(c, x0 + i - 1, y0 - up - 14, 5, 3, '#6a65a8'); }
  }
  function ring(c, cx, cy, rx, ry, col, a) { A(c, a); for (let n = 0; n < 72; n++) { if (n % 3 === 2) continue; const an = n / 72 * Math.PI * 2; R(c, cx + Math.cos(an) * rx - 1, cy + Math.sin(an) * ry - 1, 3, 2, col); } A(c, 1); }
  function door(c, th) {
    const cx = (th.c + .5) * TP, by = (th.r + 1) * TP, w = 84, h = 60, x = cx - w / 2, y = by - h;
    R(c, x - 4, y - 6, w + 8, h + 6, '#17142e'); R(c, x, y, w, h, '#4c4888'); R(c, x, y, w, 3, '#8480c4'); R(c, x + 6, y + 8, w - 12, h - 8, '#0e0c22');
    R(c, cx - 1, y + 8, 2, h - 8, '#2a2750'); for (let j = 16; j < h - 6; j += 10) { R(c, x + 12, y + j, w / 2 - 18, 2, '#1c1a3c'); R(c, cx + 6, y + j, w / 2 - 18, 2, '#1c1a3c'); }
    A(c, .9); R(c, x + 6, y + 6, w - 12, 2, th.col); R(c, x + 4, y + 8, 2, h - 8, th.col); R(c, x + w - 6, y + 8, 2, h - 8, th.col); A(c, 1);
    R(c, cx - 14, y - 14, 28, 10, '#120f2c'); A(c, .9); R(c, cx - 12, y - 12, 24, 1, th.col); R(c, cx - 10, y - 9, 14, 2, th.col); A(c, 1);
  }
  /** НЕРУХОМЕ в прямокутнику клітинок c0..c1 × r0..r1. */
  function paint(c, c0, r0, c1, r1) {
    c0 = Math.max(0, c0); r0 = Math.max(0, r0); c1 = Math.min(B.COLS - 1, c1); r1 = Math.min(B.ROWS - 1, r1);
    for (let r = r0; r <= r1; r++) for (let col = c0; col <= c1; col++) { const k = B.at(col, r), x = col * TP, y = r * TP;
      if (k === K.GROUND || k === K.BED) ground(c, col, r, x, y); else if (k === K.PATH) pathCell(c, col, r, x, y); else if (k === K.PLAZA) pathCell(c, col, r, x, y, true);
      else if (k === K.STAIRS) stairs(c, col, r, x, y); else if (k === K.WATER) water(c, col, r, x, y); else if (k === K.FALL) fall(c, col, r, x, y); else if (k === K.CLIFF) cliff(c, col, r, x, y);
      else if (k === K.ROCK) rock(c, x, y, TP, TP, r < 2); else if (k === K.PAD) pad(c, col, r, x, y); else if (k === K.BRIDGE) deck(c, col, r, x, y); else if (k === K.RIM) rim(c, col, r, x, y); }
    if (r0 <= 0) for (let col = c0; col <= c1; col++) for (let n = 0; n < 2; n++) { const cut = 6 + Math.floor(hh(col * 2 + n, 99) * 34) + (col > 26 && col < 33 ? 30 : 0); c.clearRect(col * TP + n * 16, 0, 16, cut); R(c, col * TP + n * 16, cut, 16, 2, '#5a5596'); }   // зубчастий гребінь скелі — крізь нього видно космос
    for (let col = c0; col <= c1; col++) if (r0 <= 5 && r1 >= 5 && B.at(col, 5) === K.ROCK) { A(c, .55); R(c, col * TP, 6 * TP - 12, TP, 12, '#06081c'); A(c, 1); }
    for (const p of B.pipes) pipe(c, p);
    for (const b of B.beds) if (b.c + b.w >= c0 && b.c <= c1 && b.r + b.h >= r0 && b.r <= r1) bed(c, b);
    ring(c, 30 * TP, 29 * TP, 2.5 * TP, 2.5 * TP, '#ff86c4', .8); ring(c, 30 * TP, 29 * TP, 1.5 * TP, 1.5 * TP, '#3be8ff', .6);     // острів: кола ліфта
    ring(c, 30 * TP, 66.5 * TP, 3.4 * TP, 1.1 * TP, '#b48cff', .7);                                                                // майданчик брами
    moonDeck(c);
    for (const th of B.things) if (th.type === 'door') door(c, th);
  }

  // ---------- спрайти високих предметів ----------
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
    filters() { const [cv, c] = mk(56, 48); R(c, 0, 40, 56, 8, '#1c1938'); R(c, 0, 40, 56, 2, '#4a4690'); for (let n = 0; n < 3; n++) { const x = 4 + n * 17; R(c, x, 8, 14, 34, '#1c7a8a'); R(c, x, 8, 4, 34, '#58d8f0'); R(c, x + 11, 8, 3, 34, '#0c3a4c'); R(c, x - 1, 4, 16, 5, '#8aeaff'); R(c, x - 1, 22, 16, 3, '#0c3a4c'); R(c, x + 5, 28, 4, 4, ['#7aff9a', '#ffe27a', '#b48cff'][n]); } R(c, 2, 0, 52, 4, '#17607a'); return { cv, ox: 28, oy: 46, glow: ['#58d8f0', 0, -22, 30, .25] }; },
    geo() { const [cv, c] = mk(56, 52); R(c, 0, 44, 56, 8, '#1c1938'); R(c, 4, 16, 48, 30, '#3a2a4a'); R(c, 4, 16, 48, 3, '#6a4a7a'); R(c, 48, 16, 4, 30, '#24182e'); for (let n = 0; n < 4; n++) { R(c, 10 + n * 10, 24, 6, 14, '#1a0f1c'); R(c, 11 + n * 10, 26, 4, 10, n % 2 ? '#ff9a4a' : '#ffd27a'); } R(c, 36, 0, 10, 18, '#4a3a5a'); R(c, 36, 0, 3, 18, '#7a5a8a'); R(c, 34, 0, 14, 3, '#ff9a4a'); return { cv, ox: 28, oy: 50, glow: ['#ff9a4a', 0, -22, 36, .4] }; },
    tank() { const [cv, c] = mk(60, 34); R(c, 6, 26, 6, 8, '#2a2748'); R(c, 48, 26, 6, 8, '#2a2748'); R(c, 2, 6, 56, 22, '#1c6f8a'); R(c, 2, 6, 56, 5, '#58d8f0'); R(c, 2, 22, 56, 6, '#0c3a4c'); R(c, 0, 9, 3, 16, '#17607a'); R(c, 57, 9, 3, 16, '#0c3a4c'); for (const x of [16, 30, 44]) R(c, x, 6, 2, 22, '#0c3a4c'); R(c, 22, 13, 6, 8, '#0a0920'); R(c, 23, 16, 4, 4, '#7aff9a'); return { cv, ox: 30, oy: 34 }; },
    rock(th) { const [cv, c] = mk(30, 20); R(c, 2, 8, 16, 12, '#4a4670'); R(c, 2, 8, 16, 3, '#6f6b9c'); R(c, 14, 10, 4, 10, '#33305a'); R(c, 14, 4, 14, 16, '#5c588a'); R(c, 14, 4, 14, 3, '#8480b0'); R(c, 25, 7, 3, 13, '#33305a'); if (th.v > .07) R(c, 6, 6, 6, 3, '#2f7d5f'); return { cv, ox: 15, oy: 19 }; },
    fern(th) { const [cv, c] = mk(26, 18), g = ['#1f7046', '#35a05e', '#2a8a52']; for (let n = 0; n < 7; n++) { const dx = (n - 3) * 3.4; for (let j = 0; j < 7; j++) R(c, 12 + dx * (j / 6) * 1.1, 16 - j * 2 + Math.abs(dx) * j * .12, 2, 2, g[(n + j) % 3]); } if (th.v * 100 % 1 > .6) { R(c, 11, 2, 3, 3, '#ff86c4'); R(c, 12, 3, 1, 1, '#ffe27a'); } return { cv, ox: 13, oy: 18 }; },
    bamboo() { const [cv, c] = mk(26, 64); for (const [x, h] of [[5, 56], [12, 64], [19, 48]]) { R(c, x, 64 - h, 3, h, '#3a9a5a'); R(c, x, 64 - h, 1, h, '#6ad08a'); for (let j = 64 - h + 8; j < 64; j += 10) R(c, x, j, 3, 1, '#1c5a34'); for (let j = 64 - h + 4; j < 64 - 14; j += 12) { R(c, x + 3, j, 5, 2, '#2a8a52'); R(c, x - 5, j + 5, 5, 2, '#35a05e'); } } return { cv, ox: 13, oy: 64 }; },
    'sakura-s'(th) { const [cv, c] = mk(52, 58); R(c, 24, 30, 5, 28, '#5a3426'); R(c, 24, 30, 2, 28, '#7a4a34'); R(c, 18, 32, 8, 3, '#5a3426'); R(c, 28, 28, 9, 3, '#5a3426'); canopy(c, 16, 22, 12, th.v * 50); canopy(c, 36, 18, 13, th.v * 70); canopy(c, 26, 12, 11, th.v * 90); return { cv, ox: 26, oy: 57 }; },
    sakura() { const [cv, c] = mk(150, 150);
      for (let j = 0; j < 64; j += 2) { const u = j / 64, w = 14 - u * 7, x = 70 + Math.sin(u * 2.6) * 9; R(c, x - w / 2, 148 - j, w, 2, '#5a3426'); R(c, x - w / 2, 148 - j, 3, 2, '#7a4a34'); R(c, x + w / 2 - 2, 148 - j, 2, 2, '#3a2016'); }
      for (const [x0, y0, x1, y1] of [[72, 96, 36, 70], [76, 92, 116, 64], [74, 86, 70, 48], [60, 84, 24, 86], [84, 88, 128, 92]]) for (let n = 0; n <= 14; n++) R(c, x0 + (x1 - x0) * n / 14 - 2, y0 + (y1 - y0) * n / 14 - 2, 5, 4, n % 5 ? '#5a3426' : '#7a4a34');
      for (const [x, y, r] of [[30, 66, 22], [118, 60, 24], [70, 40, 28], [24, 88, 15], [128, 90, 16], [48, 46, 20], [96, 40, 21], [74, 66, 18]]) canopy(c, x, y, r, x);
      R(c, 52, 142, 40, 8, '#33305a'); R(c, 52, 142, 40, 2, '#5c588a'); for (let n = 0; n < 9; n++) R(c, 44 + hh(n, 31) * 60, 138 + hh(n, 32) * 8, 3, 2, '#ffa6d6');
      return { cv, ox: 74, oy: 146, glow: ['#ff86c4', 0, -84, 90, .22] }; },
    pavilion() { const [cv, c] = mk(200, 150), cx = 100;
      for (const [x, y] of [[62, 100], [134, 100]]) { R(c, x, 62, 5, y - 62, '#2a1f44'); R(c, x, 62, 1, y - 62, '#5a4a86'); }                 // задні стовпи
      roof(c, cx, 18, 150, 44, '#4a2468', '#6a3690'); roof(c, cx, 2, 76, 20, '#5a2a7a', '#7a44a0');
      R(c, cx - 70, 62, 140, 5, '#17142e'); A(c, .85); R(c, cx - 66, 66, 132, 1, '#ffd98a'); A(c, 1);
      for (const x of [48, 148]) { R(c, x, 64, 6, 78, '#3a2a5a'); R(c, x, 64, 2, 78, '#6a5a96'); R(c, x - 2, 138, 10, 6, '#1c1938'); }       // передні стовпи
      R(c, cx - 5, 66, 10, 4, '#17142e'); R(c, cx - 6, 70, 12, 14, '#8a3a6a'); R(c, cx - 4, 72, 8, 10, '#ffd98a'); R(c, cx - 2, 74, 4, 6, '#fff4c8'); R(c, cx - 1, 84, 2, 6, '#ff5ad6');
      for (let x = 54; x < 148; x += 4) { R(c, x, 118, 4, 3, '#4a4686'); if (x % 16 === 2) R(c, x, 118, 3, 20, '#2a2748'); } A(c, .85); R(c, 54, 117, 94, 1, '#b48cff'); A(c, 1);   // поручень альтанки
      return { cv, ox: 100, oy: 142, glow: ['#ffcf7a', 0, -66, 60, .45] }; },
    moonrail() { const w = 10 * TP, [cv, c] = mk(w, 60);                                                     // передній поручень Місячного мосту (персонаж іде ЗА ним)
      for (let i = 0; i < w; i += 4) { const up = Math.round(rise((25 * TP + i) / S) * S), y = 44 - up; R(c, i, y, 4, 3, '#4a4686'); A(c, .85); R(c, i, y - 1, 4, 1, '#b48cff'); A(c, 1); if (i % 24 === 8) { R(c, i, y + 3, 3, 13, '#2a2748'); R(c, i, y + 3, 1, 13, '#5a5596'); } else if (i % 8 === 0) R(c, i + 1, y + 8, 2, 2, '#3a3670'); }
      return { cv, ox: w / 2, oy: 60 }; },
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
    dock(th) { const [cv, c] = mk(44, 50); for (const x of [2, 36]) { R(c, x, 8, 6, 40, '#2a2748'); R(c, x, 8, 2, 40, '#5a5596'); R(c, x - 1, 46, 8, 4, '#1c1938'); R(c, x + 1, 2, 4, 6, '#3be8ff'); } for (let x = 8; x < 36; x += 8) R(c, x, 10, 5, 2, '#3be8ff'); R(c, 20, 20, 4, 14, '#3be8ff'); R(c, 15, 25, 14, 4, '#3be8ff'); R(c, 21, 26, 2, 2, '#c8f8ff'); return { cv, ox: 22, oy: 48, glow: ['#3be8ff', 0, -24, 26, .3] }; },
  };
  const cache = {};
  /** Вивіска сектора: номер і назва мовою сайту (тексти — js/i18n, garden.bio.sec.<id>); перемальовується при зміні мови. */
  function sign(th) {
    const s = B.sector(th.sec), txt = s.n + ' · ' + String(NX.t('garden.bio.sec.' + s.id)).toUpperCase(), key = 'sign:' + th.sec + ':' + NX.i18n.lang; if (cache[key]) return cache[key];
    const F = '14px "Press Start 2P", monospace', [, mc] = mk(4, 4); mc.font = F; const tw = Math.ceil(mc.measureText(txt).width), w = tw + 28, [cv, c] = mk(w, 46);
    R(c, 12, 28, 4, 18, '#2a2748'); R(c, w - 16, 28, 4, 18, '#2a2748'); R(c, 0, 0, w, 30, s.col); R(c, 3, 3, w - 6, 24, '#120f2c'); R(c, 3, 3, w - 6, 1, '#2a2650');
    c.font = F; c.textBaseline = 'top'; c.fillStyle = s.col; c.fillText(txt, 14, 9);
    const sp = { cv, ox: w / 2, oy: 46, glow: [s.col, 0, -30, 70, .2] }; if (!document.fonts || document.fonts.check(F)) cache[key] = sp;   // шрифт ще вантажиться — не запам'ятовувати
    return sp;
  }
  function sprite(th) {
    if (th.type === 'sign') return sign(th);
    if (th.type === 'door') return null;
    const key = th.type + (th.warm ? 'w' : '') + (th.v != null ? ':' + Math.floor(th.v * 40) : ''); return cache[key] || (cache[key] = DRAW[th.type] ? DRAW[th.type](th) : null);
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
  return { S, TP, paint, sprite, glowSprite, planet, sky, rise, hh };
})();
