/* ============================================================================
 * garden/bio_flora.js — БІОСФЕРА: РОСЛИНИ КОЛЕКЦІЇ ПІКСЕЛЬ-АРТОМ (NX.bioFlora) — кожен вид зі своєю справжньою будовою
 * ----------------------------------------------------------------------------
 * ЕТАП C (власник 25.12): 42 види, «це має вразити навіть найпедантичнішого ботаніка»; рослини малюються з розрахунком
 * на БЛИЗЬКУ відстань (два тапи — «бачити кожен вид близько»). Тому вид — не «кущик узагалі», а його ознаки: як росте
 * стебло, яке листя, де й як висять плоди, які квітки, яка опора.
 *   sprite(id)   — спрайт виду { cv, ox, oy, bees } у растрі світу (2 пікселі на одиницю) з темним контуром, як у Nexi
 *                  й меблів кімнати; ox, oy — точка, якою рослина стоїть у своєму ложі. bees — де квітки, біля яких
 *                  кружляють запилювачі (сцена малює їх живими). null — вид іще не намальовано.
 *   has(id)      — чи вид уже намальовано.
 * ЗРОБЛЕНО — сектор 5 «Плодові овочі» (зразок якості):
 *   tomato   — індетермінантний кущ на шнурі: непарноперисте листя, китиці плодів знизу вгору (стиглі → бурі → зелені →
 *              жовті квітки на верхівці), нижнє листя під першою китицею зняте — як у справжній теплиці;
 *   cucumber — ліана на сітці: кутасте п'ятилопатеве листя, вусики, жовті квітки двох видів (чоловічі на ніжці, жіночі —
 *              із зав'яззю-огірочком), плоди звисають;
 *   pepper   — кущ на кілочку: блискуче яйцеподібне листя, білі квітки, кубоподібні плоди звисають (зелений → жовтий → червоний);
 *   chili    — Capsicum chinense: розлогий кущ, зморшкуваті плоди-ліхтарики звисають гронами;
 *   eggplant — кущ на кілочку: велике сизо-зелене виїмчасте листя, фіолетові квітки-зірки з жовтою серединою, темні
 *              глянцеві плоди звисають із колючої чашечки;
 *   melon    — батіг стелеться по ґрунту: округле лопатеве листя, жовті квітки, сітчастий плід лежить на підставці.
 * Додати вид = одна функція в DRAW (у власній сітці пікселів) — ложе, табличка й місце в саду вже є (NX.bio.beds).
 * ========================================================================== */
NX.bioFlora = (() => {
  const OUT = '#0a0f2e';
  const mk = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; return [cv, c]; };
  const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const hh = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7 + 74.7) * 43758.5453; return v - Math.floor(v); };
  /** Лінія завтовшки th пікселів. */
  function line(c, x0, y0, x1, y1, col, th = 2) { const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) R(c, x0 + (x1 - x0) * i / n - (th >> 1), y0 + (y1 - y0) * i / n - (th >> 1), th, th, col); }
  /** Кругла пляма (плід, грудка). */
  function blob(c, cx, cy, r, col) { for (let j = -r; j <= r; j++) { const hw = Math.round(Math.sqrt(r * r - j * j)); R(c, cx - hw, cy + j, hw * 2 + 1, 1, col); } }
  /** Листок: від основи (x, y) під кутом a завдовжки len, найширше місце w на частці fat (0..1); p = [тінь, основа, світло, жилка].
   *  jag — зубчастий край. Світло падає згори ліворуч — верхня половина світліша. */
  function leaf(c, x, y, a, len, w, p, fat = .4, jag = 0) {
    const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, up = ny < 0 ? 1 : -1;
    for (let i = 0; i <= len; i++) { const u = i / len, k = u < fat ? Math.sin(u / fat * Math.PI / 2) : Math.cos((u - fat) / (1 - fat) * Math.PI / 2), hw = Math.max(.5, w / 2 * Math.pow(k, .8) - (jag && i % 3 === 0 ? jag : 0));
      for (let j = -Math.round(hw); j <= Math.round(hw); j++) R(c, x + dx * i + nx * j, y + dy * i + ny * j, 1.6, 1.6, j * up > hw * .25 ? p[2] : j * up < -hw * .45 ? p[0] : p[1]); }
    line(c, x, y, x + dx * len * .85, y + dy * len * .85, p[3], 1);
  }
  /** Темний контур довкола всього намальованого — як у спрайта Nexi. */
  function outline(cv) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, id = c.getImageData(0, 0, W, H), d = id.data, op = new Uint8Array(W * H), o = [parseInt(OUT.slice(1, 3), 16), parseInt(OUT.slice(3, 5), 16), parseInt(OUT.slice(5, 7), 16)];
    for (let i = 0; i < W * H; i++) op[i] = d[i * 4 + 3] > 60 ? 1 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (op[i]) continue; if ((x > 0 && op[i - 1]) || (x < W - 1 && op[i + 1]) || (y > 0 && op[i - W]) || (y < H - 1 && op[i + W])) { d[i * 4] = o[0]; d[i * 4 + 1] = o[1]; d[i * 4 + 2] = o[2]; d[i * 4 + 3] = 255; } }
    c.putImageData(id, 0, 0);
  }
  const G = ['#0f3d2a', '#1c6a3c', '#35a052', '#7ad87a'];                 // листя: тінь, основа, світло, жилка
  /** П'ятипелюсткова квітка-зірочка. */
  function flower(c, x, y, col, mid, r = 2) { R(c, x - r, y - 1, r * 2 + 1, 2, col); R(c, x - 1, y - r, 2, r * 2 + 1, col); R(c, x - r + 1, y - r + 1, r * 2 - 1, r * 2 - 1, col); R(c, x - 1, y - 1, 2, 2, mid); }
  /** Кілочок-опора з підв'язками. */
  function stake(c, x, y0, y1) { R(c, x, y0, 2, y1 - y0, '#8a6f4a'); R(c, x, y0, 1, y1 - y0, '#b89a6a'); R(c, x - 1, y0, 4, 2, '#3be8ff'); }

  const DRAW = {
    tomato() { const [cv, c] = mk(84, 156), bx = 42, by = 150, bees = [];
      R(c, bx - 12, 2, 24, 2, '#4a4686'); R(c, bx - 1, 1, 3, 4, '#3be8ff'); R(c, bx, 5, 1, by - 8, '#aab4d8');                    // дріт зверху й шнур, довкола якого обвитий кущ
      const sx = y => bx + Math.round(Math.sin(y * .085) * 2.5);
      for (let y = 12; y < by; y++) { R(c, sx(y) - 1, y, 3, 1, '#2f7a3a'); R(c, sx(y) - 1, y, 1, 1, '#62b060'); if (y % 9 === 0) R(c, sx(y) + 1, y, 2, 1, '#1c5a2c'); }   // стебло з міжвузлями
      R(c, bx - 2, by - 3, 6, 3, '#1c5a2c');
      const cleaf = (y, d, s) => { const x0 = sx(y), L = 24 * s, a = d > 0 ? .28 : Math.PI - .28; line(c, x0, y, x0 + Math.cos(a) * L, y + Math.sin(a) * L, '#2f7a3a', 1);            // непарноперистий лист: рахіс, пари листочків, верхівковий
        for (const u of [.32, .6, .86]) { const px = x0 + Math.cos(a) * L * u, py = y + Math.sin(a) * L * u, ls = (9 - u * 3) * s; leaf(c, px, py, a - d * 1.05, ls, ls * .62, G, .4, .6); leaf(c, px, py, a + d * 1.05, ls, ls * .62, G, .4, .6); }
        leaf(c, x0 + Math.cos(a) * L, y + Math.sin(a) * L, a + d * .1, 10 * s, 6.5 * s, G, .4, .6); };
      const truss = (y, d, n, stage) => { const x0 = sx(y), cols = [['#c81e2c', '#ff4a48', '#ffb0a0'], ['#c86a1e', '#f09a3a', '#ffd89a'], ['#3a8a3a', '#62b858', '#b8f090']][stage], r = stage === 2 ? 3 : 4; line(c, x0, y, x0 + d * 6, y + 3, '#3a8a3a', 1);   // китиця: плодоніжка вбік і вниз
        for (let k = 0; k < n; k++) { const fx = x0 + d * (7 + (k % 2) * 6 + (k >> 1) * 1), fy = y + 6 + (k >> 1) * 7 + (k % 2) * 3; line(c, x0 + d * 6, y + 3 + (k >> 1) * 6, fx, fy - r, '#3a8a3a', 1);
          blob(c, fx, fy, r, cols[0]); blob(c, fx - 1, fy - 1, r - 1, cols[1]); R(c, fx - 2, fy - 2, 2, 1, cols[2]); R(c, fx - 2, fy - r - 1, 5, 1, '#2f7a3a'); R(c, fx, fy - r - 2, 1, 2, '#2f7a3a'); } };
      truss(118, 1, 5, 0); truss(96, -1, 5, 0); truss(74, 1, 4, 1); truss(54, -1, 4, 2);                                          // знизу стиглі, вище бурі, ще вище зелені
      cleaf(104, -1, 1.05); cleaf(86, 1, 1.05); cleaf(66, -1, 1); cleaf(46, 1, .95); cleaf(30, -1, .85); cleaf(20, 1, .7);        // нижче першої китиці листя зняте
      for (const [fx, fy] of [[sx(34) + 6, 34], [sx(34) + 10, 37], [sx(26) - 6, 27], [sx(16) + 3, 14]]) { line(c, sx(fy), fy - 2, fx, fy, '#3a8a3a', 1); flower(c, fx, fy, '#ffe04a', '#ffb020'); bees.push([fx, fy]); }
      leaf(c, sx(12), 13, -1.9, 7, 4, G, .4); leaf(c, sx(12), 13, -1.2, 7, 4, G, .4);
      return { cv, ox: bx, oy: by, bees, bee: 'bumble' }; },
    cucumber() { const [cv, c] = mk(96, 156), bx = 48, by = 150, bees = [];
      for (const x of [8, 86]) { R(c, x, 6, 3, by - 6, '#3a3670'); R(c, x, 6, 1, by - 6, '#6a65a8'); } R(c, 8, 6, 81, 2, '#6a65a8'); R(c, 8, 8, 81, 1, '#2a2748');   // шпалера: стовпчики й сітка
      c.globalAlpha = .5; for (let k = -150; k < 96; k += 13) for (let i = 0; i < 150; i += 2) { const x = k + i, y = 9 + i; if (x > 11 && x < 86 && y < by - 4) R(c, x, y, 1, 1, '#8a93b8'); const x2 = 96 - k - i; if (x2 > 11 && x2 < 86 && y < by - 4) R(c, x2, y, 1, 1, '#8a93b8'); } c.globalAlpha = 1;
      const vx = y => bx + Math.round(Math.sin(y * .05 + 1) * 13);
      for (let y = 12; y < by; y++) { R(c, vx(y) - 1, y, 2, 1, '#3a8a3a'); R(c, vx(y) - 1, y, 1, 1, '#6ab860'); }
      const P = ['#124a26', '#1f7438', '#3aa850', '#86dc7a'];
      const cleaf = (x, y, s, d) => { line(c, vx(y), y, x, y, '#3a8a3a', 1);                                                    // кутастий лист із п'ятьма лопатями й жилками від черешка
        blob(c, x, y + 3, Math.round(s * .66), P[1]);
        for (const [a, l, w] of [[-1.57, 1, 1.25], [-.55, .92, 1.2], [-2.59, .92, 1.2], [.5, .8, 1.15], [2.64, .8, 1.15]]) { const ex = Math.cos(a), ey = Math.sin(a); for (let i = 0; i <= s * l; i++) { const hw = (1 - i / (s * l)) * s * .55 * w; for (let j = -hw; j <= hw; j++) R(c, x + ex * i - ey * j, y + 3 + ey * i + ex * j, 1.6, 1.6, P[1]); } }
        blob(c, x - Math.round(s * .22), y + 3 - Math.round(s * .25), Math.round(s * .42), P[2]); for (let i = 0; i < s * .7; i++) R(c, x + s * .3 + i * .4, y + 3 + s * .25 + i * .5, 2, 1, P[0]); R(c, x - 1, y + 3 + s * .55, 3, s * .35, OUT);
        for (const a of [-1.57, -.5, -2.64, .45, 2.7]) line(c, x, y + 3, x + Math.cos(a) * s * .8, y + 3 + Math.sin(a) * s * .8, P[3], 1); R(c, x - 1, y + 2, 2, 2, P[3]); };
      const tend = (x, y, d) => { for (let i = 0; i < 12; i++) { const a = i * .9, r = 5 - i * .35; R(c, x + d * (i * .9) + Math.cos(a) * r * .5, y - i * .4 + Math.sin(a) * r, 1, 1, '#8ee07a'); } };   // вусик — закручена спіраль, чіпляється за сітку
      const fruit = (x, y, l) => { line(c, x, y - 4, x, y, '#3a8a3a', 1); for (let i = 0; i < l; i++) { const w = i < 3 ? 2 + i * .5 : i > l - 4 ? 1.5 + (l - i) * .5 : 3.2; R(c, x - w, y + i, w * 2, 1, '#1f7a3a'); R(c, x - w, y + i, Math.max(1, w * .7), 1, '#4aa858'); if (i % 4 === 1) R(c, x - 1, y + i, 1, 1, '#7ad87a'); if (i % 5 === 3) R(c, x + 1, y + i, 1, 1, '#0f3d22'); } R(c, x - 1, y + l, 2, 2, '#b8a04a'); };   // огірок звисає, на кінчику — засохла квітка
      cleaf(vx(126) - 16, 122, 14, -1); cleaf(vx(104) + 17, 98, 15, 1); cleaf(vx(84) - 17, 80, 15, -1); cleaf(vx(62) + 17, 58, 14, 1); cleaf(vx(42) - 16, 38, 13, -1); cleaf(vx(24) + 13, 22, 11, 1);
      tend(vx(112) + 2, 110, 1); tend(vx(70) - 2, 68, -1); tend(vx(34) + 2, 30, 1);
      fruit(vx(112) + 7, 112, 24); fruit(vx(92) - 9, 92, 20); fruit(vx(70) + 9, 70, 16); fruit(vx(48) - 8, 46, 10);   // плоди — поверх листя: від найбільшого внизу до зав'язі вгорі
      for (const [x, y, fem] of [[vx(90) + 8, 88, 0], [vx(52) - 9, 48, 0], [vx(30) - 8, 26, 1], [vx(18) + 5, 14, 0], [vx(60) - 12, 62, 1]]) { if (fem) { R(c, x - 1, y + 2, 3, 6, '#2f8a48'); R(c, x - 1, y + 2, 1, 6, '#6ab860'); } else line(c, x, y, x, y + 5, '#3a8a3a', 1); flower(c, x, y, '#ffe04a', '#f09a20', 3); bees.push([x, y]); }
      return { cv, ox: bx, oy: by, bees, bee: 'honey' }; },
    pepper() { return bush(['#0f3d2a', '#1a6a3a', '#32a050', '#8ae080'], (c, add, bees) => {
      const bell = (x, y, col) => { line(c, x, y - 7, x, y - 3, '#3a8a3a', 2); R(c, x - 3, y - 4, 7, 2, '#2f7a3a'); for (let j = 0; j < 13; j++) { const w = j < 2 ? 4 : j > 10 ? 3.5 - (j - 10) : 5; R(c, x - w, y - 2 + j, w * 2 + 1, 1, col[0]); R(c, x - w, y - 2 + j, w * .9, 1, col[1]); } R(c, x - 1, y - 1, 1, 10, col[0]); R(c, x + 2, y, 1, 9, col[0]); R(c, x - 4, y, 2, 3, col[2]); R(c, x - 2, y + 10, 2, 1, col[0]); };   // кубоподібний плід із борозенками звисає
      add(() => { bell(22, 52, ['#2f8a3a', '#58b858', '#b8f090']); bell(48, 56, ['#c81e2c', '#ff4a48', '#ffb0a0']); bell(36, 62, ['#d8a010', '#ffd040', '#fff0a0']); });
      for (const [x, y] of [[30, 26], [44, 34], [18, 38]]) { flower(c, x, y, '#ffffff', '#c8d8a0'); bees.push([x, y]); } }, { leafLen: 13, leafW: 7, glossy: true }); },
    chili() { return bush(['#0f3d2a', '#1c6a3c', '#35a052', '#8ae080'], (c, add, bees) => {
      const lantern = (x, y, col) => { line(c, x, y - 6, x, y - 2, '#3a8a3a', 1); R(c, x - 2, y - 3, 5, 2, '#2f7a3a'); for (let j = 0; j < 10; j++) { const w = j < 2 ? 2.5 : j < 6 ? 3.6 - (j % 2) * .7 : 3 - (j - 6) * .7; R(c, x - w, y - 1 + j, w * 2 + 1, 1, col[0]); R(c, x - w, y - 1 + j, Math.max(1, w * .8), 1, col[1]); } R(c, x - 2, y, 1, 2, col[2]); R(c, x, y + 9, 1, 2, col[0]); };   // зморшкуватий «ліхтарик» Capsicum chinense — звисає
      add(() => { lantern(18, 50, ['#c84a10', '#ff8a28', '#ffd0a0']); lantern(27, 56, ['#c81e2c', '#ff4a48', '#ffb0a0']); lantern(40, 52, ['#c84a10', '#ff8a28', '#ffd0a0']); lantern(50, 58, ['#2f8a3a', '#58b858', '#b8f090']); lantern(34, 64, ['#c81e2c', '#ff4a48', '#ffb0a0']); lantern(56, 46, ['#c84a10', '#ff8a28', '#ffd0a0']); });
      for (const [x, y] of [[24, 28], [46, 30], [36, 22]]) { flower(c, x, y, '#f4f4e0', '#a8c890'); bees.push([x, y]); } }, { leafLen: 11, leafW: 6, wide: 1.12 }); },
    eggplant() { return bush(['#1a3d36', '#2a6a56', '#4a9a78', '#a0d8b0'], (c, add, bees) => {
      const egg = (x, y, l) => { line(c, x, y - 8, x, y - 3, '#5a3a6a', 2); for (const d of [-3, 0, 3]) { R(c, x + d - 1, y - 4, 3, 4, '#3a6a4a'); R(c, x + d, y, 1, 2, '#3a6a4a'); } for (let j = 0; j < l; j++) { const u = j / l, w = 3 + Math.sin(Math.min(1, u * 1.25) * Math.PI * .62) * 4.2; R(c, x - w, y + j, w * 2 + 1, 1, '#2a1040'); R(c, x - w + 1, y + j, w * .9, 1, '#4a2070'); } R(c, x - 3, y + 3, 2, l * .5, '#9a70d0'); R(c, x - 2, y + 2, 1, 2, '#e0d0ff'); };   // глянцевий темний плід під колючою чашечкою
      add(() => { egg(20, 46, 22); egg(46, 50, 19); egg(34, 60, 12); });
      for (const [x, y] of [[28, 26], [50, 34], [14, 36]]) { flower(c, x, y, '#b48cff', '#ffe04a', 3); R(c, x - 3, y - 3, 1, 1, '#b48cff'); R(c, x + 3, y - 3, 1, 1, '#b48cff'); bees.push([x, y]); } }, { leafLen: 16, leafW: 11, lobed: true, tall: 8 }); },
    melon() { const [cv, c] = mk(120, 64), bx = 60, by = 56, bees = [], P = ['#124a26', '#1f7438', '#3aa850', '#86dc7a'];
      const pts = [[60, 50], [48, 44], [34, 46], [22, 40], [10, 44]], pts2 = [[60, 50], [74, 46], [88, 48], [100, 42], [112, 46]];                                    // батоги стеляться по ґрунту в обидва боки
      for (const q of [pts, pts2]) for (let n = 1; n < q.length; n++) line(c, q[n - 1][0], q[n - 1][1], q[n][0], q[n][1], '#3a8a3a', 2);
      const rleaf = (x, y, r) => { line(c, x, y + r, x, y + r + 4, '#3a8a3a', 1); blob(c, x, y, r, P[1]); for (const a of [-2.5, -1.57, -.6, .4, 2.7]) blob(c, x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7, r * .5, P[1]); blob(c, x - r * .3, y - r * .35, r * .55, P[2]); R(c, x - 1, y + r - 2, 2, 3, OUT);   // округлий лист із неглибокими лопатями й вирізом біля черешка
        for (const a of [-2.4, -1.57, -.7]) line(c, x, y + r * .5, x + Math.cos(a) * r * .8, y + Math.sin(a) * r * .8, P[3], 1); };
      R(c, 62, 46, 30, 3, '#b89a6a'); R(c, 62, 49, 30, 2, '#8a6f4a'); for (const x of [64, 76, 88]) R(c, x, 50, 2, 5, '#8a6f4a');                                      // підставка: плід не лежить на вогкому ґрунті
      const fx = 77, fy = 32, r = 14; blob(c, fx, fy, r, '#8a7a3a'); blob(c, fx - 1, fy - 1, r - 1, '#c8b464'); blob(c, fx - 4, fy - 5, r - 7, '#e0d090');
      for (let j = -r + 2; j < r - 1; j += 4) for (let i = -r + 2; i < r - 1; i += 4) { if (i * i + j * j > (r - 2) * (r - 2)) continue; R(c, fx + i + ((j >> 2) & 1) * 2, fy + j, 3, 1, '#f0e8c0'); R(c, fx + i + ((j >> 2) & 1) * 2, fy + j, 1, 3, '#f0e8c0'); }   // сітка на шкірці
      line(c, fx, fy - r - 3, fx, fy - r, '#3a8a3a', 2); R(c, fx - 2, fy - r - 1, 5, 2, '#3a8a3a');
      blob(c, 30, 40, 5, '#2f8a48'); blob(c, 29, 39, 3, '#58b858');                                                                                                  // молода зав'язь
      rleaf(46, 34, 9); rleaf(22, 30, 8); rleaf(10, 36, 6); rleaf(102, 32, 9); rleaf(112, 38, 6); rleaf(60, 38, 7);
      for (const [x, y] of [[36, 36], [92, 38], [16, 42]]) { flower(c, x, y, '#ffe04a', '#f09a20', 3); bees.push([x, y]); }
      return { cv, ox: bx, oy: by, bees, bee: 'honey' }; },
  };
  /** Спільна основа куща на кілочку (перець, чилі, баклажан): стебло, розгалуження, листя шарами; плоди — між шарами листя. */
  function bush(P, extra, o) {
    const W = 68, H = 92 + (o.tall || 0), [cv, c] = mk(W, H), bx = 34, by = H - 6, bees = [], top = 14, k = o.wide || 1; let fruits = null;
    stake(c, bx + 5, 8, by);
    for (let y = by; y > by - 34; y--) { R(c, bx - 1, y, 3, 1, '#2f6a3a'); R(c, bx - 1, y, 1, 1, '#58a05a'); }
    const forks = [[bx, by - 34, bx - 14 * k, by - 54], [bx, by - 34, bx + 15 * k, by - 52], [bx - 14 * k, by - 54, bx - 20 * k, by - 68], [bx - 14 * k, by - 54, bx - 4, by - 70], [bx + 15 * k, by - 52, bx + 22 * k, by - 66], [bx + 15 * k, by - 52, bx + 6, by - 72]];
    for (const f of forks) line(c, f[0], f[1], f[2], f[3], '#2f6a3a', 2);
    R(c, bx + 2, by - 36, 5, 2, '#3be8ff');                                                                       // підв'язка до кілочка
    const lf = (x, y, a, s = 1) => { if (o.lobed) { leaf(c, x, y, a, o.leafLen * s, o.leafW * s, P, .42, 1.2); } else leaf(c, x, y, a, o.leafLen * s, o.leafW * s, P, .38); if (o.glossy) R(c, x + Math.cos(a) * o.leafLen * s * .4 - 1, y + Math.sin(a) * o.leafLen * s * .4 - 2, 2, 1, '#d8ffd0'); };
    const back = [[bx - 20 * k, by - 68, -2.5], [bx - 4, by - 70, -1.9], [bx + 6, by - 72, -1.1], [bx + 22 * k, by - 66, -.5], [bx - 14 * k, by - 54, 2.9], [bx + 15 * k, by - 52, .2]];
    for (const [x, y, a] of back) lf(x, y, a, .95);
    extra(c, fn => { fruits = fn; }, bees); if (fruits) fruits();
    const front = [[bx - 18 * k, by - 62, 2.5], [bx - 9, by - 64, -2.2], [bx + 2, by - 66, -.8], [bx + 18 * k, by - 60, .6], [bx - 6, by - 50, 2.2], [bx + 8, by - 48, .9], [bx - 22 * k, by - 70, -1.8], [bx + 24 * k, by - 68, -1.2], [bx, by - 74, -1.57]];
    for (const [x, y, a] of front) lf(x, y, a);
    return { cv, ox: bx, oy: by, bees, bee: 'bumble' };
  }
  const cache = {};
  function sprite(id) { if (id in cache) return cache[id]; if (!DRAW[id]) return (cache[id] = null); const s = DRAW[id](); outline(s.cv); return (cache[id] = s); }
  return { sprite, has: id => !!DRAW[id], list: () => Object.keys(DRAW) };
})();
