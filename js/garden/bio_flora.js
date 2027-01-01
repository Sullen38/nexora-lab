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
 *   Сектор 2 «Коренеплоди й цибулини»: carrot, beet, radish, onion, garlic, potato — над землею бадилля, а в СКЛЯНОМУ ЗРІЗІ
 *              ҐРУНТУ в передній стінці ложа видно те, що росте під землею (корінь, цибулину, бульби на столонах).
 *   Сектор 4 «Зелень і трави»: lettuce, spinach, kale, arugula, parsley, basil, mint (у горщику), dill (зонтики), lavender.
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
        blob(c, x, y + 3, Math.round(s * .8), P[1]);
        for (const [a, l, w] of [[-1.57, .98, 1.7], [-.6, .93, 1.6], [-2.54, .93, 1.6], [.45, .86, 1.5], [2.69, .86, 1.5]]) { const ex = Math.cos(a), ey = Math.sin(a); for (let i = 0; i <= s * l; i++) { const hw = (1 - i / (s * l)) * s * .55 * w; for (let j = -hw; j <= hw; j++) R(c, x + ex * i - ey * j, y + 3 + ey * i + ex * j, 1.6, 1.6, P[1]); } }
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
  // ---------- помічники для коренеплодів і зелені ----------
  /** Пір'ястий лист (морква, кріп): тонка вісь із дрібними бічними часточками; a — кут, bend — вигин до кінця. */
  function frond(c, x, y, a, len, p, bend = 0, den = 2) { for (let i = 0; i < len; i++) { const t = i / len, an = a + bend * t; x += Math.cos(an); y += Math.sin(an); R(c, x, y, 1, 1, p[1]); if (i % den || i < 3) continue; const sl = (1 - t) * 5 + 1.5; for (const d of [1.15, -1.15]) for (let j = 1; j <= sl; j++) R(c, x + Math.cos(an + d) * j, y + Math.sin(an + d) * j, 1, 1, j > sl * .55 ? p[2] : p[1]); } }
  /** Скляний зріз ґрунту в передній стінці ложа: видно те, що росте під землею. Після малювання коренів — glass().
   *  Шари: темний перегній угорі, далі бурий ґрунт, унизу світліший підґрунт із камінцями. */
  function cut(c, cx, y, w, h) { const x0 = Math.round(cx - w / 2); R(c, x0 - 2, y - 1, w + 4, h + 3, '#17142e');
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const t = j / h, n = hh(i * 1.7 + w, j * 2.3 + h), wave = Math.sin(i * .35 + w) * 1.2; let col = j < 4 + wave ? '#1e140f' : j > h * .68 + wave ? '#3a281b' : '#2c1d14';
      if (n > .93) col = j < 5 ? '#4a3a22' : '#4a3424'; else if (n < .08) col = '#170f0b'; else if (n > .86 && t > .6) col = '#463222'; R(c, x0 + i, y + j, 1, 1, col); }
    for (let n = 0; n < w * h / 170; n++) { const px = x0 + 2 + Math.floor(hh(n, w) * (w - 6)), py = y + Math.floor(h * (.5 + hh(n, h) * .42)), big = hh(n, 9) > .5; R(c, px, py, big ? 3 : 2, 2, '#5e5866'); R(c, px, py, big ? 2 : 1, 1, '#8c8696'); }
    R(c, x0, y, w, 1, '#5a4028'); for (let i = 1; i < w; i += 3) if (hh(i, w + 3) > .45) R(c, x0 + i, y, 2, 1, '#7a5a38'); }
  /** Куля чи еліпсоїд з об'ємом: світло згори ліворуч. P = [тінь, основа, світло, відблиск]. */
  function ball(c, cx, cy, rx, ry, P) { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry, d = u * u + v * v; if (d > 1) continue; const l = -(u * .6 + v * .7) + (1 - d) * .3; R(c, x, y, 1, 1, l > .82 ? P[3] : l > .36 ? P[2] : l > -.3 ? P[1] : P[0]); } }
  /** Баня (верхня половина еліпсоїда) — шапинка гриба: by — нижній край. */
  function dome(c, cx, by, rx, ry, P) { for (let y = Math.floor(by - ry); y < by; y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const u = (x + .5 - cx) / rx, v = (y + .5 - by) / ry; if (u * u + v * v > 1) continue; const l = -(u * .55 + v * .85); R(c, x, y, 1, 1, l > .93 ? P[3] : l > .55 ? P[2] : l > .16 ? P[1] : P[0]); } }
  function glass(c, cx, y, w, h) { c.globalAlpha = .13; for (let i = 0; i < h; i++) R(c, cx - w / 2 + 4 + (h - i) * .6, y + i, 7, 1, '#ffffff'); c.globalAlpha = .85; R(c, cx - w / 2 - 1, y + h, w + 2, 1, '#3be8ff'); R(c, cx - w / 2 - 1, y - 1, 3, 1, '#3be8ff'); R(c, cx + w / 2 - 2, y - 1, 3, 1, '#3be8ff'); c.globalAlpha = 1; }
  const roots = (c, x, y, n, len, col = '#d8cfc0') => { for (let k = 0; k < n; k++) { const dx = (k - (n - 1) / 2) * 1.6; for (let i = 0; i < len - Math.abs(dx) * .6; i++) R(c, x + dx * (.4 + i / len) + Math.sin(i * .9 + k) * .6, y + i, 1, 1, col); } };
  const BG = ['#12403a', '#1f6a5a', '#3a9a80', '#9ad8c0'], LG = ['#1f6a30', '#3a9a48', '#5cc060', '#b0f098'], DG = ['#0c3a22', '#16602e', '#2f9044', '#7ad070'];

  Object.assign(DRAW, {
    // ===== сектор 2 · коренеплоди й цибулини: над землею — бадилля, у скляному зрізі — те, заради чого рослину вирощують =====
    // Д5 (29.12) — зблизька: об'єм (світло згори ліворуч), будова кореня й бадилля; у зрізі — шари ґрунту
    carrot() { const [cv, c] = mk(72, 92), bx = 36, by = 60, P = ['#145a2a', '#2a8a40', '#6ad070'];
      cut(c, bx, by + 3, 46, 26);
      const root = (x, l, W) => {                                                                                   // конічний корінь: зеленуваті плечі, поперечні «сочевички», бічні корінці, хвостик
        for (let j = 0; j < l; j++) { const t = j / l, w = W * (j < 2 ? .72 + j * .14 : Math.pow(1 - t, .7)) + .5, x0 = Math.round(x - w), n = Math.max(1, Math.round(w * 2));
          for (let i = 0; i < n; i++) R(c, x0 + i, by + 1 + j, 1, 1, i < n * .3 ? '#ffb858' : i >= n * .72 ? '#c25a10' : '#f08624');
          if (j % 4 === 2 && n > 3) R(c, x0 + (j % 8 === 2 ? 1 : Math.round(n * .45)), by + 1 + j, Math.max(2, n * .45), 1, '#b04c0c');
          if (j % 5 === 3 && t < .8) { const s = j % 10 === 3 ? -1 : 1; R(c, x + s * (w + 1) - (s < 0 ? 1 : 0), by + 1 + j, 2, 1, '#d8b898'); R(c, x + s * (w + 3) - (s < 0 ? 1 : 0), by + 2 + j, 1, 1, '#b89878'); } }
        for (let i = 0; i < 5; i++) R(c, x + Math.sin(i * 1.1) * .8, by + 1 + l + i, 1, 1, '#e8a868');
        R(c, x - W + 1, by, W * 2 - 1, 2, '#8aa838'); R(c, x - W + 1, by, 2, 1, '#b8d058'); R(c, x - 2, by - 2, 4, 3, '#4aa04a'); R(c, x - 2, by - 2, 1, 3, '#8ad870'); };
      root(22, 21, 5.5); root(37, 13, 3.4); root(51, 19, 5);
      glass(c, bx, by + 3, 46, 26);
      for (const [x, as, L] of [[22, [-2.6, -2.15, -1.75, -1.35, -.95], 27], [37, [-2.2, -1.57, -.95], 17], [51, [-2.3, -1.85, -1.45, -1.05, -.6], 25]]) as.forEach((a, n) => { line(c, x, by - 1, x + Math.cos(a) * 5, by - 1 + Math.sin(a) * 5, '#6ad070', 1); frond(c, x, by, a, L + (n % 2) * 6, P, (a < -1.57 ? -.5 : .5)); });   // розетка тонко розсіченого листя на світлих черешках
      return { cv, ox: bx, oy: by }; },
    beet() { const [cv, c] = mk(72, 92), bx = 36, by = 60, P = ['#143a26', '#24623a', '#3f8a4e', '#d0305a'];
      cut(c, bx, by + 3, 46, 26);
      for (const [x, r] of [[24, 9], [48, 8]]) { for (let i = 0; i < 11; i++) R(c, x + Math.sin(i * .7) * 1.1, by + 7 + r + i, i < 4 ? 2 : 1, 1, i < 4 ? '#8a1438' : '#b05a70'); roots(c, x - 4, by + 6 + r, 2, 5, '#a86a78'); roots(c, x + 4, by + 5 + r, 2, 4, '#a86a78');
        ball(c, x, by + 8, r, r + .5, ['#4a0a22', '#7e1238', '#a81e4c', '#e06a8c']);                                 // куляста «голова» плечима над ґрунтом
        for (const d of [-3, 3]) R(c, x + d, by + 13, 2, 1, '#5e0c2a');
        R(c, x - 4, by - 2, 8, 3, '#6a3030'); R(c, x - 4, by - 2, 8, 1, '#9a5a4a'); R(c, x - 3, by, 2, 1, '#3e1a1a'); R(c, x + 1, by, 2, 1, '#3e1a1a'); }   // шийка в рубцях від старого листя
      glass(c, bx, by + 3, 46, 26);
      const lf = (x, a, l) => { const ex = x + Math.cos(a) * 9, ey = by - 1 + Math.sin(a) * 9; line(c, x, by - 1, ex, ey, '#d0305a', 2); R(c, ex - 1, ey - 1, 1, 1, '#ff7a98'); leaf(c, ex, ey, a, l, l * .64, P, .45, .7);
        for (const u of [.3, .5, .7]) { const px = ex + Math.cos(a) * l * u, py = ey + Math.sin(a) * l * u, sl = l * .2 * (1 - Math.abs(u - .45)); for (const s of [-1, 1]) line(c, px, py, px + Math.cos(a + s * .95) * sl, py + Math.sin(a + s * .95) * sl, '#b02850', 1); }
        R(c, ex + Math.cos(a) * l * .45 + Math.sin(a) * 2, ey + Math.sin(a) * l * .45 - Math.abs(Math.cos(a)) * 2 - 1, 2, 1, '#7ac07a'); };   // блискучий хвилястий лист: червоний черешок, середня й бічні жилки
      for (const [x, k] of [[24, 1], [48, .92]]) [[-2.7, 12], [-2.15, 17], [-1.6, 21], [-1.1, 18], [-.5, 13]].forEach(([a, l]) => lf(x, a, l * k));
      return { cv, ox: bx, oy: by }; },
    radish() { const [cv, c] = mk(72, 82), bx = 36, by = 52, P = ['#1a5a2a', '#2f8a3e', '#58b858', '#a0e090'];
      cut(c, bx, by + 3, 46, 22);
      for (const [x, r] of [[21, 6], [36, 7], [51, 6]]) { for (let i = 0; i < 8; i++) R(c, x + Math.sin(i) * .8, by + 7 + r + i, 1, 1, '#e8d0d4'); R(c, x - 2, by + 9 + r, 1, 1, '#d8c0c4'); R(c, x + 2, by + 10 + r, 1, 1, '#d8c0c4');
        ball(c, x, by + 6, r, r + .5, ['#8a0e28', '#c81a3c', '#f0486a', '#ffb0c4']);                                // червона кулька, плечі над ґрунтом
        for (let j = 0; j < 4; j++) { const w = (r - 1) * (1 - j * .27); R(c, x - w, by + 4 + r + j, w * 2, 1, j ? '#f8ecee' : '#f4a8b8'); R(c, x - w, by + 4 + r + j, 1, 1, '#ffffff'); }   // білий кінчик
        R(c, x - 2, by - 2, 4, 2, '#7ac060'); }
      glass(c, bx, by + 3, 46, 22);
      for (const [x, k] of [[21, .95], [36, 1.1], [51, 1]]) [[-2.6, 11], [-2.05, 15], [-1.57, 13], [-1.15, 15], [-.6, 12]].forEach(([a, l], n) => { const ex = x + Math.cos(a) * 5, ey = by - 2 + Math.sin(a) * 5; line(c, x, by - 2, ex, ey, n % 2 ? '#8ad070' : '#58b858', 1); leaf(c, ex, ey, a, l * k, l * k * .62, P, .64, .9); R(c, ex + Math.cos(a + .5) * 2, ey + Math.sin(a + .5) * 2, 2, 1, P[1]); R(c, ex + Math.cos(a - .5) * 2, ey + Math.sin(a - .5) * 2, 2, 1, P[2]); });   // ліроподібний лист: велика верхня лопать, дрібні — біля черешка
      return { cv, ox: bx, oy: by }; },
    onion() { const [cv, c] = mk(72, 96), bx = 36, by = 64;
      cut(c, bx, by + 3, 46, 24);
      for (const x of [24, 48]) { roots(c, x, by + 11, 7, 12); R(c, x - 3, by + 10, 6, 2, '#8a6a48');
        ball(c, x, by + 2, 9, 9.5, ['#7a4210', '#b8741e', '#dc9c3c', '#f8d890']);                                    // цибулина наполовину над землею: суха золотиста луска
        for (const d of [-5, -1, 4]) for (let j = -7; j < 9; j++) R(c, x + d * (1 - j * j / 110), by + 2 + j, 1, 1, d > 2 ? '#6a380c' : d < -2 ? '#c88a2c' : '#9a5c14');   // поздовжні жилки луски
        R(c, x + 8, by - 2, 2, 3, '#e8c880'); R(c, x + 9, by + 1, 1, 2, '#c89848');                                                // відстала лусочка
        R(c, x - 3, by - 10, 6, 5, '#c8a868'); R(c, x - 3, by - 10, 2, 5, '#e8d098'); R(c, x + 2, by - 10, 1, 5, '#9a7a40'); }                                         // суха шийка
      glass(c, bx, by + 3, 46, 24);
      const pen = (x, dx, h, lean, fold) => { let px = x + dx, py = by - 8; for (let i = 0; i < h; i++) { const t = i / h, w = t > .85 ? 1 : t > .6 ? 2 : 3; if (fold && t > fold) { px += .8; py += .9; } else { px = x + dx + lean * t * t; py = by - 8 - i; }
          R(c, px, py, w, 1, '#2f8a6a'); R(c, px, py, 1, 1, '#9ae0c0'); if (w > 2) R(c, px + 2, py, 1, 1, '#1a5a48'); if (i % 7 === 3 && w > 1) R(c, px + 1, py, 1, 1, '#58b090'); } };   // порожнисте трубчасте перо із сизим нальотом
      for (const x of [24, 48]) { pen(x, -6, 26, -7); pen(x, -4, 38, 2); pen(x, -1, 47, -1); pen(x, 2, 42, 3); pen(x, 5, 34, 6, x === 24 ? 0 : .62); }      // одне перо правої цибулини вже надломилося — ознака достигання
      return { cv, ox: bx, oy: by }; },
    garlic() { const [cv, c] = mk(72, 100), bx = 36, by = 66, P = ['#2a6a4a', '#48946a', '#7ac098', '#c0f0d8'], W = ['#a898a8', '#d4ccc4', '#f2ece2', '#ffffff'];
      cut(c, bx, by + 3, 46, 26);
      for (const x of [24, 48]) { roots(c, x, by + 18, 8, 9); R(c, x - 4, by + 17, 8, 2, '#a89078');                                                                    // денце й мичкуваті корені
        ball(c, x - 4, by + 11, 4.6, 7, W); ball(c, x + 4, by + 11, 4.6, 7, W); ball(c, x, by + 12, 4.6, 7, W);                                                       // головка з окремих зубків у спільній сорочці
        for (const [d, col] of [[-4, '#c8a8c8'], [4, '#9a789a']]) for (let j = -4; j < 6; j++) R(c, x + d * (1 - j * j / 70), by + 11 + j, 1, 1, col);   // бузкові жилки сорочки
        R(c, x - 2, by, 4, 6, '#e0d8c8'); R(c, x - 2, by, 1, 6, '#ffffff'); R(c, x + 1, by, 1, 6, '#b0a498'); }
      glass(c, bx, by + 3, 46, 26);
      for (const x of [24, 48]) { [[-2.3, 33], [-2.0, 40], [-1.74, 45], [-1.4, 44], [-1.15, 39], [-.85, 33]].forEach(([a, l], n) => { leaf(c, x, by, a, l, 5, P, .3); R(c, x + Math.cos(a) * l * .96, by + Math.sin(a) * l * .96, 1, 2, '#c8b878'); });   // плоскі кілюваті листки віялом; кінчики вже жовтіють
        if (x === 48) { let px = x, py = by - 30; for (let i = 0; i < 30; i++) { const a = -1.57 + i * .22; px += Math.cos(a) * 1.2; py += Math.sin(a) * 1.2; R(c, px, py, 2, 1, '#7ac098'); R(c, px, py, 1, 1, '#c0f0d8'); } ball(c, px + 1, py + 1, 2.6, 3, ['#b8b090', '#e0d8b8', '#f4f0d8', '#ffffff']); R(c, px + 3, py - 3, 1, 3, '#c0f0d8'); R(c, px + 4, py - 5, 1, 2, '#9ad8b8'); } }   // квіткова стрілка закручується кільцем, на кінці — обгортка суцвіття з дзьобиком
      return { cv, ox: bx, oy: by }; },
    potato() { const [cv, c] = mk(92, 112), bx = 46, by = 70, bees = [], P = ['#124a26', '#1f7438', '#3aa850', '#8ae080'], T = ['#8a6a38', '#b89050', '#dcc080', '#f4e2b0'];
      cut(c, bx, by + 3, 62, 30);
      roots(c, bx, by + 6, 5, 22, '#a89070'); roots(c, bx - 6, by + 8, 3, 12, '#8a7458'); roots(c, bx + 7, by + 8, 3, 13, '#8a7458');
      ball(c, bx, by + 10, 5.5, 4, ['#2e2016', '#4a3826', '#5e4a34', '#6e5a40']); R(c, bx - 3, by + 9, 2, 1, '#2e2016'); R(c, bx + 1, by + 11, 3, 1, '#2e2016');     // стара материнська бульба: темна й зморщена
      for (const [tx, ty, r] of [[23, 18, 5], [35, 24, 6], [51, 21, 5], [63, 24, 6], [70, 14, 4], [21, 11, 2], [73, 25, 2]]) { const X = bx - 46 + tx, Y = by + ty, sx = bx + (tx < 46 ? -2 : 2);
        line(c, sx, by + 6, (sx + X) / 2, by + 9 + (ty - 10) * .3, '#e8e0d0', 1); line(c, (sx + X) / 2, by + 9 + (ty - 10) * .3, X, Y - r + 1, '#e8e0d0', 1);                // столон — підземний пагін: бульба на його кінці, а не на корені
        ball(c, X, Y, r * 1.35, r, T); if (r > 3) { R(c, X - 3, Y - 1, 2, 1, '#7a5a30'); R(c, X - 3, Y - 2, 2, 1, '#f4e2b0'); R(c, X + 3, Y + 1, 2, 1, '#7a5a30'); R(c, X + 1, Y - r + 2, 1, 1, '#7a5a30'); R(c, X - 5, Y + 2, 1, 1, '#6a4c28'); } }   // вічка з «брівками»
      glass(c, bx, by + 3, 62, 30);
      for (let j = 0; j < 6; j++) { R(c, bx - 26 + j * 2, by - j, 52 - j * 4, 1, j < 2 ? '#553c2a' : '#6a4c34'); R(c, bx - 26 + j * 2, by - j, 6, 1, '#7e5c40'); if (j % 2) R(c, bx + 2 + j * 2, by - j, 3, 1, '#3e2a1c'); }   // підгорнутий гребінь
      const stem = (dx, h) => { for (let i = 0; i < h; i++) { R(c, bx + dx * i / h, by - 5 - i, 2, 1, '#2f7a3a'); R(c, bx + dx * i / h, by - 5 - i, 1, 1, '#62b060'); } return [bx + dx, by - 5 - h]; };
      const cl = (x, y, d, sz) => { const a = d > 0 ? -.25 : Math.PI + .25, L = 15 * sz; line(c, x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, '#2f7a3a', 1); for (const u of [.4, .75]) { const px = x + Math.cos(a) * L * u, py = y + Math.sin(a) * L * u; leaf(c, px, py, a - d * 1.2, 7 * sz, 6 * sz, P, .5); leaf(c, px, py, a + d * 1.2, 7 * sz, 6 * sz, P, .5); } leaf(c, x + Math.cos(a) * L, y + Math.sin(a) * L, a, 9 * sz, 7.5 * sz, P, .5); };   // перистий лист із округлими листочками
      const tops = [stem(-12, 30), stem(0, 38), stem(13, 32)];
      [[-12, 30], [0, 38], [13, 32]].forEach(([dx, h], n) => { for (const u of [.35, .6, .85]) { const y = by - 5 - h * u, x = bx + dx * u; cl(x, y, n === 0 ? -1 : n === 2 ? 1 : (u > .5 ? 1 : -1), 1 - u * .2); cl(x, y - 4, n === 0 ? 1 : n === 2 ? -1 : (u > .5 ? -1 : 1), .8 - u * .2); } });
      for (const [x, y] of tops) { for (const [dx, dy] of [[-4, -3], [3, -5], [0, -8]]) { flower(c, x + dx, y + dy, '#e8dcff', '#ffd23a', 3); R(c, x + dx - 3, y + dy - 1, 1, 1, '#b8a0e8'); bees.push([x + dx, y + dy]); } }                // білувато-бузкові зірки з жовтим конусом пиляків
      for (const [dx, dy] of [[-17, -22], [9, -27]]) { ball(c, bx + dx, by + dy, 2, 2, ['#1f5a2a', '#3a8a40', '#6ab860', '#a8e890']); }                               // зелені ягоди після цвітіння (отруйні — не бульби!)
      return { cv, ox: bx, oy: by, bees, bee: 'bumble' }; },

    // ===== сектор 4 · зелень і трави: низькі розетки й кущики — кожен зі своїм листком =====
    lettuce() { const [cv, c] = mk(60, 44), bx = 30, by = 36, O = ['#164c24', LG[0], LG[1], LG[2]], I = [LG[0], LG[1], LG[2], '#c8f8a8'];
      // Д5: маслянистий качанний салат — широке хвилясте листя чашею довкола щільного світлого серця; на кожному листку жилка й оборка по краю
      const lf = (dx, dy, rx, ry, Q) => { const x = bx + dx, y = by - 8 + dy; ball(c, x, y, rx, ry, Q); line(c, bx + dx * .25, by - 4, x - dx * .08, y - ry * .35, Q[3], 1);
        for (let k = 0; k <= rx * 2.4; k++) { const t = Math.PI + k / (rx * 2.4) * Math.PI; R(c, x + Math.cos(t) * rx, y + Math.sin(t) * ry, 1, 1, k % 3 === 0 ? Q[0] : k % 3 === 1 ? Q[3] : Q[2]); } };
      lf(-18, 3, 9, 6, O); lf(18, 3, 9, 6, O); lf(-11, -3, 9, 7, O); lf(11, -3, 9, 7, O); lf(-6, -9, 8, 7, I); lf(6, -9, 8, 7, I);
      ball(c, bx, by - 15, 7, 7, [LG[1], LG[2], '#a8ee90', '#e4ffd0']); for (const d of [-1, 1]) for (let j = 0; j < 8; j++) R(c, bx + d * (2 + Math.sin(j / 8 * 3.14) * 3), by - 20 + j, 1, 1, LG[1]);   // серце: листки щільно загорнуті один в один
      lf(-7, 5, 8, 5, I); lf(8, 5, 8, 5, I); lf(0, 6, 7, 4, [LG[0], LG[1], LG[2], '#c8f8a8']);
      return { cv, ox: bx, oy: by }; },
    spinach() { const [cv, c] = mk(76, 62), bx = 38, by = 54, PD = ['#082c1a', '#104a26', '#1f7038', '#4aa058'];
      // розетка: лист-стріла на довгому черешку — найширший біля основи, з двома лопатями назад; пластинка зморшкувата. Зовнішнє листя лежить, молоде стоїть
      const lf = (a, pl, l, Q) => { const ex = bx + Math.cos(a) * pl, ey = by - 3 + Math.sin(a) * pl * .8; line(c, bx, by - 3, ex, ey, '#6ab868', 2); for (const d of [1, -1]) leaf(c, ex + Math.cos(a) * 3, ey + Math.sin(a) * 3, a + d * 2.3, l * .34, l * .3, Q, .5);
        leaf(c, ex, ey, a, l, l * .62, Q, .26); for (let i = 3; i < l - 3; i += 1) R(c, ex + Math.cos(a) * i, ey + Math.sin(a) * i, 1, 1, '#8ad080'); for (let i = 4; i < l - 4; i += 4) for (const d of [1, -1]) R(c, ex + Math.cos(a) * i + Math.cos(a + d * 1.57) * l * .16, ey + Math.sin(a) * i + Math.sin(a + d * 1.57) * l * .16, 2, 1, d * Math.cos(a) < 0 || Math.sin(a + d * 1.57) < 0 ? Q[3] : Q[0]); };
      [[-3.25, 12, 17], [.1, 12, 17], [-2.8, 11, 19], [-.34, 11, 19]].forEach(q => lf(...q, PD)); [[-2.35, 9, 20], [-.8, 9, 20], [-1.95, 7, 19], [-1.2, 7, 19], [-1.57, 5, 17]].forEach(q => lf(...q, DG));
      return { cv, ox: bx, oy: by }; },
    kale() { const [cv, c] = mk(104, 92), bx = 52, by = 86;
      for (let i = 0; i < 26; i++) { R(c, bx - 2, by - i, 5, 1, '#9ab8a8'); R(c, bx - 2, by - i, 1, 1, '#c8e0d0'); if (i % 6 === 2) R(c, bx - 2, by - i, 5, 1, '#6a8a7a'); }                    // оголене знизу стебло зі слідами знятого листя
      // лист кейлу: довгий світлий черешок, вузька пластинка дугою, край увесь у дрібних оборках; старе листя знизу відхиляється й провисає
      const fr = (h, a, L, droop) => { const sg = Math.cos(a) >= 0 ? 1 : -1, pts = []; let x = bx, y = by - h; for (let i = 0; i < L; i++) { const u = i / L, an = a + droop * u * u * sg; x += Math.cos(an); y += Math.sin(an); pts.push([x, y, -Math.sin(an), Math.cos(an), i > 7 ? L * .13 * Math.pow(Math.sin(Math.min(1, (i - 7) / (L - 7)) * 3.1416), .55) + 1 : 0]); }
        for (const [x, y, nx, ny, hw] of pts) if (hw) for (let j = -Math.round(hw) - 3; j <= Math.round(hw) + 3; j++) R(c, x + nx * j, y + ny * j, 2, 2, '#0a2622');                                    // темна підкладка: сусідні листки не зливаються
        pts.forEach(([x, y, nx, ny, hw], i) => { if (hw) { for (let j = -Math.round(hw); j <= Math.round(hw); j++) R(c, x + nx * j, y + ny * j, 1.7, 1.7, j * ny < 0 ? BG[1] : BG[0]);
            if (i % 3 === 0) for (const d of [1, -1]) { const px = x + nx * d * (hw + 1), py = y + ny * d * (hw + 1), lit = (i / 3 | 0) % 2 === (d > 0 ? 0 : 1); blob(c, px, py, 2, lit ? BG[2] : BG[1]); R(c, px - 1, py - 2, 2, 1, lit ? BG[3] : BG[2]); } }
          R(c, x - 1, y, 2, 1.7, '#c8e0d0'); }); };
      [[40, -1.57, 26, 0], [38, -2.2, 34, .25], [38, -.94, 34, .25], [34, -2.75, 38, .6], [34, -.4, 38, .6], [30, -3.2, 34, .9], [30, .06, 34, .9], [40, -1.88, 28, .1], [40, -1.26, 28, .1]].forEach(q => fr(...q));
      return { cv, ox: bx, oy: by }; },
    arugula() { const [cv, c] = mk(60, 46), bx = 30, by = 38;
      [[-2.9, 16], [-2.5, 19], [-2.1, 21], [-1.7, 22], [-1.3, 22], [-.95, 20], [-.6, 18], [-.2, 15]].forEach(([a, l]) => { line(c, bx, by - 2, bx + Math.cos(a) * l, by - 2 + Math.sin(a) * l, LG[2], 1); for (const u of [.35, .55, .75]) for (const d of [1.25, -1.25]) leaf(c, bx + Math.cos(a) * l * u, by - 2 + Math.sin(a) * l * u, a + d, 4 + u * 2, 3, LG, .5); leaf(c, bx + Math.cos(a) * l * .8, by - 2 + Math.sin(a) * l * .8, a, 8, 6, LG, .55);
        for (let i = 2; i < l + 5; i++) R(c, bx + Math.cos(a) * i, by - 2 + Math.sin(a) * i, 1, 1, i % 4 === 3 ? LG[2] : '#d0f8b8'); });   // глибоко розсічений лист: вузькі бічні лопаті й більша верхівкова, світла середня жилка
      for (let i = 0; i < 30; i++) R(c, bx + 2 + Math.sin(i * .2) * 1.5, by - 6 - i, 1, 1, '#7ab868');                                                 // Д5: стрілка — рукола швидко «йде в цвіт»
      for (const [dx, dy] of [[2, -37], [-3, -31], [6, -29]]) { R(c, bx + dx - 2, by + dy, 5, 1, '#f8f4d8'); R(c, bx + dx, by + dy - 2, 1, 5, '#f8f4d8'); R(c, bx + dx, by + dy, 1, 1, '#8a5a3a'); R(c, bx + dx - 2, by + dy, 1, 1, '#d8d0a8'); }   // кремові квітки хрестом із темними жилками — родина капустяних
      return { cv, ox: bx, oy: by }; },
    parsley() { const [cv, c] = mk(60, 50), bx = 30, by = 42, PB = ['#0e4a1c', '#1c7a2c', '#34a044', '#6ad060'], PF = ['#156a26', '#2a9a3a', '#4cc054', '#b0f898'];
      // Д5: кучерява петрушка — на кожному довгому черешку трійчастий лист із зубчастих часточок; задні листки темніші, передні світлі
      [[9, 19, 9, PB, '#2f8a3a', 5], [8, 12, 7, PF, '#4aa850', 5], [7, 5, 6, PF, '#58b858', 4.4]].forEach(([N, l0, dl, Q, sc, sz], tier) => { for (let n = 0; n < N; n++) { const a = -2.9 + (n + (tier % 2) * .5) * 2.66 / (N - 1 + (tier % 2)), l = l0 + hh(n, 7 + tier) * dl, ex = bx + Math.cos(a) * l, ey = by - 2 + Math.sin(a) * l * 1.1; line(c, bx + (n - N / 2) * .5, by - 2, ex, ey, sc, 1);
          for (const d of [-1, 1, 0]) { const lx = ex + Math.cos(a + d) * 1.5, ly = ey + Math.sin(a + d) * 1.5; leaf(c, lx, ly, a + d, sz, sz, Q, .55, .8); R(c, lx + Math.cos(a + d) * (sz - 1), ly + Math.sin(a + d) * (sz - 1), 1, 1, Q[3]); } } });
      return { cv, ox: bx, oy: by }; },
    basil() { const [cv, c] = mk(76, 74), bx = 38, by = 68, bees = [], P = ['#0f4a24', '#1c7a34', '#3aae4c', '#a8f0a0'], PD = ['#0a3a1c', '#146028', '#2a8a3c', '#6ac870'];
      // кущик із трьох чотиригранних стебел; листя супротивними парами, кожна пара навхрест до попередньої, пластинка опукла й блискуча
      const stem = (x0, lean, H, spike) => { const at = i => [x0 + lean * (i / H) * (i / H), by - i]; for (let i = 0; i < H; i++) { const [x, y] = at(i); R(c, x - 1, y, 2, 1, '#3a8a3a'); R(c, x - 1, y, 1, 1, '#6ac060'); }
        for (let k = 0, h = 9; h < H; k++, h += 9 - k * .5) { const [x, y] = at(h), sz = 1.2 - h / H * .45; if (k % 2 === 0) { leaf(c, x, y, Math.PI + .3, 14 * sz, 10 * sz, P, .42); leaf(c, x, y, -.3, 14 * sz, 10 * sz, P, .42); R(c, x - 8 * sz, y - 4 * sz, 2, 1, '#d8ffd0'); R(c, x + 6 * sz, y - 4 * sz, 2, 1, '#d8ffd0'); }
          else { leaf(c, x - 1, y, 2.0, 9 * sz, 9 * sz, PD, .5); leaf(c, x + 1, y, 1.15, 9 * sz, 9 * sz, P, .5); R(c, x, y + 2, 1, 5 * sz, '#a8f0a0'); } }
        const [tx, ty] = at(H); if (spike) { for (let i = 0; i < 5; i++) { R(c, tx - 3, ty - 2 - i * 3, 6, 1, '#3a8a3a'); R(c, tx - 4, ty - 3 - i * 3, 2, 2, '#ffffff'); R(c, tx + 2, ty - 3 - i * 3, 2, 2, '#f0f0ff'); } bees.push([tx - 3, ty - 9], [tx + 3, ty - 6]); }   // колос дрібних білих квіток кільцями
        else { leaf(c, tx, ty, -2.1, 8, 6, P, .45); leaf(c, tx, ty, -1.05, 8, 6, P, .45); } };
      stem(bx - 8, -12, 34, false); stem(bx + 8, 12, 36, false); stem(bx, 0, 44, true);
      return { cv, ox: bx, oy: by, bees, bee: 'honey' }; },
    mint() { const [cv, c] = mk(72, 70), bx = 36, by = 58, bees = [], P = ['#0f4a30', '#1c7a48', '#3aae6a', '#a8f0c8'];
      R(c, bx - 17, by - 12, 34, 4, '#6a65a8'); R(c, bx - 17, by - 12, 34, 1, '#b0acd8'); for (let j = 0; j < 10; j++) { R(c, bx - 15 + j * .5, by - 8 + j, 30 - j, 1, '#3a3566'); R(c, bx - 15 + j * .5, by - 8 + j, 4, 1, '#5a5596'); } R(c, bx - 14, by - 4, 28, 1, '#3be8ff');   // горщик: м'ята розповзається кореневищами, тому росте окремо
      [[-12, 30, -10], [-6, 40, -4], [0, 46, 1], [7, 38, 7], [12, 28, 12]].forEach(([dx, h, lean], n) => { for (let i = 0; i < h; i++) R(c, bx + dx + lean * i / h, by - 12 - i, 1, 1, '#6a4a6a');
        for (let k = 1; k <= Math.floor((h - 4) / 9); k++) { const q = k * 9 - (n * 4) % 7, y = by - 12 - q, x = bx + dx + lean * q / h, sz = .95 - k * .09, tl = (n - 2) * .12; leaf(c, x, y, Math.PI + .5 + tl, 8 * sz, 5.5 * sz, P, .4, .8); leaf(c, x, y, -.5 + tl, 8 * sz, 5.5 * sz, P, .4, .8); }
        if (n % 2) { const x = bx + dx + lean, y = by - 12 - h; for (let i = 0; i < 9; i++) { R(c, x - 2 + (i % 2), y - i, 4 - (i > 6), 1, i % 2 ? '#b48cff' : '#d8c0ff'); } bees.push([x, y - 6]); } });   // зубчасте листя парами, бузкові колоски
      return { cv, ox: bx, oy: by, bees, bee: 'honey' }; },
    dill() { const [cv, c] = mk(72, 118), bx = 36, by = 112, bees = [], P = ['#2a7a3a', '#4aa858', '#8ad888'];
      const umb = (x, y, r) => { for (let k = 0; k < 11; k++) { const a = -2.75 + k * .236, ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r * .7; line(c, x, y, ex, ey, '#6ab860', 1); R(c, ex - 2, ey - 2, 4, 3, '#e8d83a'); R(c, ex - 1, ey - 3, 2, 1, '#fff48a'); R(c, ex - 2, ey + 1, 1, 1, '#b8a020'); } bees.push([x, y - r * .6]); };   // складний зонтик: промені, на кожному — жовтий зонтичок
      [[-9, 72, -8], [0, 96, 0], [10, 80, 9]].forEach(([dx, h, lean], n) => { for (let i = 0; i < h; i++) { R(c, bx + dx * .2 + lean * i / h, by - i, i < 30 ? 2 : 1, 1, '#4aa858'); if (i % 22 === 10) R(c, bx + dx * .2 + lean * i / h - 1, by - i, 4, 1, '#2a7a3a'); }
        for (const u of [.25, .45, .65]) { const x = bx + dx * .2 + lean * u, y = by - h * u; frond(c, x, y, n === 0 ? -2.7 : n === 2 ? -.45 : (u > .4 ? -.5 : -2.65), 20 - u * 6, P, n === 0 ? -.4 : .4, 2); }
        umb(bx + dx * .2 + lean, by - h, n === 1 ? 14 : 10); });
      return { cv, ox: bx, oy: by, bees, bee: 'honey' }; },
    lavender() { const [cv, c] = mk(78, 70), bx = 39, by = 60, bees = [], P = ['#4a6a5c', '#6a8e7c', '#9ab8a6'];
      for (let n = 0; n < 60; n++) { const a = -2.9 + hh(n, 3) * 2.65, l = 10 + hh(n, 5) * 12, x0 = bx + (hh(n, 9) - .5) * 30; for (let i = 0; i < l; i++) R(c, x0 + Math.cos(a) * i, by - 2 + Math.sin(a) * i, 1, 1, P[(n + (i > l * .6)) % 3]); }   // сизо-зелена подушка з вузького листя
      for (let n = 0; n < 13; n++) { const a = -2.35 + n * .13 + (hh(n, 2) - .5) * .12, l = 30 + hh(n, 4) * 14, x0 = bx + (n - 6) * 2.2; let x = x0, y = by - 12; for (let i = 0; i < l; i++) { x = x0 + Math.cos(a) * i; y = by - 12 + Math.sin(a) * i; R(c, x, y, 1, 1, '#7a9a88'); }
        for (let i = 0; i < 9; i++) { const px = x + Math.cos(a) * (i - 8), py = y + Math.sin(a) * (i - 8); R(c, px - 1, py, 3, 1, i % 3 === 0 ? '#5a3aa8' : i % 3 === 1 ? '#8a5ad0' : '#b48cff'); if (i > 6) R(c, px, py, 1, 1, '#e0d0ff'); } if (n % 4 === 1) bees.push([x, y + 4]); }   // довгі безлисті квітконоси з фіолетовими колосками
      return { cv, ox: bx, oy: by, bees, bee: 'honey' }; },
  });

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
  const SWAY = { champignon: 0, oyster: 0, shiitake: 0, enoki: 0, hericium: 0, eryngii: 0, porcini: 0, birchbolete: 0, chanterelle: 0, honeyfungus: 0, cucumber: .8, pea: .8, grape: .8, date: 1, fig: 1, pomegranate: 1, banana: 1, cacao: .8, coffee: .8, melon: .6, lettuce: .6, strawberry: .8 };   // на скільки пікселів гойдається верхівка: під куполом вітру майже немає, опора не хитається
  function sprite(id) { if (id in cache) return cache[id]; if (!DRAW[id]) return (cache[id] = null); const s = DRAW[id](); outline(s.cv); s.sway = id in SWAY ? SWAY[id] : 2.4; return (cache[id] = s); }
  /** kit — помічники малювання для сусідніх файлів рослин (garden/bio_flora2.js); add — дописати види. */
  /* front(id) — вид зі скляним зрізом ґрунту в передній стінці горщика (коренеплоди): його спрайт прив'язаний до переднього борту */
  return { sprite, front: id => { const s = sprite(id); return !!s && s.cv.height - s.oy > 14; }, has: id => !!DRAW[id], list: () => Object.keys(DRAW), add: o => Object.assign(DRAW, o), kit: { mk, R, hh, line, blob, ball, dome, leaf, frond, flower, stake, cut, glass, roots, OUT, G } };
})();
