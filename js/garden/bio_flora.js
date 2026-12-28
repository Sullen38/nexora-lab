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
  /** Скляний зріз ґрунту в передній стінці ложа: видно те, що росте під землею. Після малювання коренів — glass(). */
  function cut(c, cx, y, w, h) { R(c, cx - w / 2 - 2, y - 1, w + 4, h + 3, '#17142e'); R(c, cx - w / 2, y, w, h, '#2a1c14'); for (let n = 0; n < w * h / 22; n++) R(c, cx - w / 2 + hh(n, w) * (w - 2), y + 2 + hh(n, h) * (h - 3), 2, 1, n % 3 ? '#3a281c' : '#6a6070'); R(c, cx - w / 2, y, w, 2, '#4a3424'); }
  function glass(c, cx, y, w, h) { c.globalAlpha = .13; for (let i = 0; i < h; i++) R(c, cx - w / 2 + 4 + (h - i) * .6, y + i, 7, 1, '#ffffff'); c.globalAlpha = .85; R(c, cx - w / 2 - 1, y + h, w + 2, 1, '#3be8ff'); R(c, cx - w / 2 - 1, y - 1, 3, 1, '#3be8ff'); R(c, cx + w / 2 - 2, y - 1, 3, 1, '#3be8ff'); c.globalAlpha = 1; }
  const roots = (c, x, y, n, len, col = '#d8cfc0') => { for (let k = 0; k < n; k++) { const dx = (k - (n - 1) / 2) * 1.6; for (let i = 0; i < len - Math.abs(dx) * .6; i++) R(c, x + dx * (.4 + i / len) + Math.sin(i * .9 + k) * .6, y + i, 1, 1, col); } };
  const BG = ['#12403a', '#1f6a5a', '#3a9a80', '#9ad8c0'], LG = ['#1f6a30', '#3a9a48', '#5cc060', '#b0f098'], DG = ['#0c3a22', '#16602e', '#2f9044', '#7ad070'];

  Object.assign(DRAW, {
    // ===== сектор 2 · коренеплоди й цибулини: над землею — бадилля, у скляному зрізі — те, заради чого рослину вирощують =====
    carrot() { const [cv, c] = mk(72, 92), bx = 36, by = 60, P = ['#145a2a', '#2a8a40', '#6ad070'];
      cut(c, bx, by + 3, 46, 26);
      for (const [x, l] of [[26, 22], [46, 19]]) { for (let j = 0; j < l; j++) { const w = 4.5 * (1 - j / l) + .6; R(c, x - w, by + 2 + j, w * 2, 1, '#e8781e'); R(c, x - w, by + 2 + j, Math.max(1, w * .6), 1, '#ffa848'); if (j % 4 === 2) R(c, x - w + 1, by + 2 + j, w * 1.2, 1, '#b85210'); } R(c, x, by + 2 + l, 1, 4, '#e8a060'); roots(c, x + 3, by + 10, 2, 5, '#c8a888'); R(c, x - 3, by, 6, 2, '#2a8a40'); }   // конічний корінь із кільцями й хвостиком; плечі — біля самої поверхні
      glass(c, bx, by + 3, 46, 26);
      for (const [x, as] of [[26, [-2.5, -2, -1.6, -1.2, -.8]], [46, [-2.3, -1.8, -1.4, -1, -.6]]]) as.forEach((a, n) => frond(c, x, by, a, 26 + (n % 2) * 6, P, (a < -1.57 ? -.5 : .5)));   // розетка тонко розсіченого листя
      return { cv, ox: bx, oy: by }; },
    beet() { const [cv, c] = mk(72, 92), bx = 36, by = 60, P = ['#143a26', '#24623a', '#3f8a4e', '#d0305a'];
      cut(c, bx, by + 3, 46, 26);
      for (const x of [25, 47]) { blob(c, x, by + 9, 8, '#6a0e2e'); blob(c, x - 1, by + 8, 6, '#a01c48'); R(c, x - 4, by + 4, 3, 2, '#d85a80'); for (let i = 0; i < 9; i++) R(c, x + Math.sin(i * .7) * .8, by + 17 + i, i < 4 ? 2 : 1, 1, '#8a1438'); roots(c, x - 4, by + 15, 2, 5, '#a86a78'); R(c, x - 4, by, 8, 3, '#7a1030'); }   // куляста коренеплідна «голова» трохи виступає над ґрунтом
      glass(c, bx, by + 3, 46, 26);
      for (const x of [25, 47]) [[-2.6, 13], [-2.05, 17], [-1.57, 20], [-1.1, 17], [-.55, 13]].forEach(([a, l]) => { const ex = x + Math.cos(a) * 9, ey = by + Math.sin(a) * 9; line(c, x, by, ex, ey, '#d0305a', 2); leaf(c, ex, ey, a, l, l * .62, P, .45); });   // червоні черешки й жилки
      return { cv, ox: bx, oy: by }; },
    radish() { const [cv, c] = mk(72, 82), bx = 36, by = 52, P = ['#1a5a2a', '#2f8a3e', '#58b858', '#a0e090'];
      cut(c, bx, by + 3, 46, 22);
      for (const x of [22, 36, 50]) { blob(c, x, by + 7, 6, '#c01838'); blob(c, x - 1, by + 6, 4, '#f04060'); R(c, x - 3, by + 3, 2, 2, '#ff98b0'); R(c, x - 3, by + 11, 7, 2, '#f8e8ec'); R(c, x - 1, by + 13, 3, 1, '#f8e8ec'); for (let i = 0; i < 7; i++) R(c, x + Math.sin(i) * .7, by + 14 + i, 1, 1, '#e8d0d4'); R(c, x - 3, by - 1, 6, 3, '#c01838'); }   // червона кулька з білим кінчиком і тонким хвостиком
      glass(c, bx, by + 3, 46, 22);
      for (const x of [22, 36, 50]) [[-2.5, 12], [-1.95, 15], [-1.25, 15], [-.65, 12]].forEach(([a, l]) => { line(c, x, by - 1, x + Math.cos(a) * 5, by - 1 + Math.sin(a) * 5, '#58b858', 1); leaf(c, x + Math.cos(a) * 5, by - 1 + Math.sin(a) * 5, a, l, l * .6, P, .62, .9); });   // ліроподібний лист: найширший біля верхівки
      return { cv, ox: bx, oy: by }; },
    onion() { const [cv, c] = mk(72, 96), bx = 36, by = 64;
      cut(c, bx, by + 3, 46, 24);
      for (const x of [24, 48]) { roots(c, x, by + 10, 7, 12); blob(c, x, by + 2, 9, '#a86a1c'); blob(c, x - 1, by + 1, 7, '#d8983a'); for (const d of [-5, -2, 2, 5]) for (let j = -6; j < 8; j++) R(c, x + d * (1 - j * j / 110), by + 2 + j, 1, 1, '#8a5210'); R(c, x - 4, by - 3, 3, 3, '#f8d488'); R(c, x - 3, by - 8, 6, 4, '#c8b070'); }   // цибулина наполовину над землею: суха золотиста луска, знизу — мичкуваті корені
      glass(c, bx, by + 3, 46, 24);
      c.clearRect(0, 0, 0, 0);
      for (const x of [24, 48]) [[-4, -38, 2], [-1, -46, -1], [2, -42, 3], [5, -34, 6], [-6, -28, -7]].forEach(([dx, h, lean], n) => { for (let i = 0; i < -h; i++) { const t = i / -h, w = t > .85 ? 1 : 3, px = x + dx + lean * t * t; R(c, px, by - 6 - i, w, 1, '#2f8a6a'); R(c, px, by - 6 - i, 1, 1, '#8ad8b0'); if (w > 1) R(c, px + 2, by - 6 - i, 1, 1, '#1a5a48'); } });   // порожнисті трубчасті пера сизо-зеленого кольору
      return { cv, ox: bx, oy: by }; },
    garlic() { const [cv, c] = mk(72, 100), bx = 36, by = 66, P = ['#2a6a4a', '#48946a', '#7ac098', '#c0f0d8'];
      cut(c, bx, by + 3, 46, 26);
      for (const x of [24, 48]) { roots(c, x, by + 17, 7, 9); blob(c, x, by + 11, 8, '#b8a898'); blob(c, x - 1, by + 10, 6, '#f0e8dc'); for (const d of [-4, 0, 4]) for (let j = -5; j < 7; j++) R(c, x + d * (1 - j * j / 90), by + 11 + j, 1, 1, '#a890a8'); R(c, x - 2, by + 1, 4, 5, '#e0d8c8'); R(c, x - 4, by + 7, 2, 2, '#ffffff'); }   // головка із зубків повністю під землею
      glass(c, bx, by + 3, 46, 26);
      for (const x of [24, 48]) { [[-2.25, 34], [-1.95, 40], [-1.72, 44], [-1.42, 44], [-1.2, 40], [-.9, 34]].forEach(([a, l]) => leaf(c, x, by, a, l, 5, P, .3));   // плоскі кілюваті листки віялом в одній площині
        if (x === 48) { let px = x, py = by - 30; for (let i = 0; i < 30; i++) { const a = -1.57 + i * .22; px += Math.cos(a) * 1.2; py += Math.sin(a) * 1.2; R(c, px, py, 2, 1, '#7ac098'); } R(c, px - 1, py - 1, 4, 4, '#e8e0c0'); R(c, px + 2, py - 3, 1, 3, '#c0f0d8'); } }   // квіткова стрілка закручується кільцем
      return { cv, ox: bx, oy: by }; },
    potato() { const [cv, c] = mk(92, 112), bx = 46, by = 70, bees = [], P = ['#124a26', '#1f7438', '#3aa850', '#8ae080'];
      cut(c, bx, by + 3, 62, 30);
      for (const [tx, ty, r] of [[24, 18, 5], [36, 23, 6], [50, 20, 5], [62, 24, 6], [70, 14, 4]]) { const X = bx - 46 + tx, Y = by + ty; line(c, bx + (tx < 46 ? -2 : 2), by + 5, X, Y - r + 2, '#e8e0d0', 1); for (let j = -r + 1; j < r; j++) { const hw = Math.sqrt(r * r - j * j) * 1.35; R(c, X - hw, Y + j, hw * 2, 1, '#b08a50'); R(c, X - hw, Y + j, hw * 1.1, 1, '#dcc080'); } R(c, X - 2, Y - 1, 1, 1, '#7a5a30'); R(c, X + 3, Y + 1, 1, 1, '#7a5a30'); }   // бульби ростуть на столонах — підземних пагонах від стебла, а не на коренях
      roots(c, bx, by + 6, 5, 22, '#a89070'); glass(c, bx, by + 3, 62, 30);
      for (let j = 0; j < 6; j++) R(c, bx - 26 + j * 2, by - j, 52 - j * 4, 1, j < 2 ? '#553c2a' : '#6a4c34');                                                    // підгорнутий гребінь
      const stem = (dx, h) => { for (let i = 0; i < h; i++) { R(c, bx + dx * i / h, by - 5 - i, 2, 1, '#2f7a3a'); } return [bx + dx, by - 5 - h]; };
      const cl = (x, y, d, sz) => { const a = d > 0 ? -.25 : Math.PI + .25, L = 15 * sz; line(c, x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, '#2f7a3a', 1); for (const u of [.4, .75]) { const px = x + Math.cos(a) * L * u, py = y + Math.sin(a) * L * u; leaf(c, px, py, a - d * 1.2, 7 * sz, 6 * sz, P, .5); leaf(c, px, py, a + d * 1.2, 7 * sz, 6 * sz, P, .5); } leaf(c, x + Math.cos(a) * L, y + Math.sin(a) * L, a, 9 * sz, 7.5 * sz, P, .5); };   // перистий лист із округлими листочками
      const tops = [stem(-12, 30), stem(0, 38), stem(13, 32)];
      [[-12, 30], [0, 38], [13, 32]].forEach(([dx, h], n) => { for (const u of [.35, .6, .85]) { const y = by - 5 - h * u, x = bx + dx * u; cl(x, y, n === 0 ? -1 : n === 2 ? 1 : (u > .5 ? 1 : -1), 1 - u * .2); cl(x, y - 4, n === 0 ? 1 : n === 2 ? -1 : (u > .5 ? -1 : 1), .8 - u * .2); } });
      for (const [x, y] of tops) { for (const [dx, dy] of [[-4, -3], [3, -5], [0, -8]]) { flower(c, x + dx, y + dy, '#e8dcff', '#ffd23a', 3); bees.push([x + dx, y + dy]); } }                // білувато-бузкові зірки з жовтим конусом пиляків
      return { cv, ox: bx, oy: by, bees, bee: 'bumble' }; },

    // ===== сектор 4 · зелень і трави: низькі розетки й кущики — кожен зі своїм листком =====
    lettuce() { const [cv, c] = mk(60, 44), bx = 30, by = 36;
      for (const [rx, ry, r, col, n] of [[21, 7, 8, LG[0], 9], [15, 6, 7, LG[1], 8], [9, 5, 6, LG[2], 6]]) for (let k = 0; k < n; k++) { const a = k / n * 6.283 + rx, x = bx + Math.cos(a) * rx, y = by - 9 + Math.sin(a) * ry - (21 - rx) * .5; blob(c, x, y, r, col); for (let j = 0; j < 5; j++) R(c, x - r + 1 + j * (r * .45), y - r + (j % 2) * 2, 2, 1, LG[3]); R(c, x - 1, y + r - 3, 3, 1, LG[0]); }   // головка: хвилясте листя шарами — від темнішого зовнішнього до світлого серця
      blob(c, bx, by - 17, 6, '#a8ee90'); R(c, bx - 4, by - 21, 5, 2, '#d8ffc0'); R(c, bx - 6, by - 14, 12, 1, LG[1]);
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
      [[-2.9, 16], [-2.5, 19], [-2.1, 21], [-1.7, 22], [-1.3, 22], [-.95, 20], [-.6, 18], [-.2, 15]].forEach(([a, l]) => { line(c, bx, by - 2, bx + Math.cos(a) * l, by - 2 + Math.sin(a) * l, LG[2], 1); for (const u of [.35, .55, .75]) for (const d of [1.25, -1.25]) leaf(c, bx + Math.cos(a) * l * u, by - 2 + Math.sin(a) * l * u, a + d, 4 + u * 2, 3, LG, .5); leaf(c, bx + Math.cos(a) * l * .8, by - 2 + Math.sin(a) * l * .8, a, 8, 6, LG, .55); });   // глибоко розсічений лист: вузькі бічні лопаті й більша верхівкова
      return { cv, ox: bx, oy: by }; },
    parsley() { const [cv, c] = mk(60, 50), bx = 30, by = 42, P = ['#156a26', '#2a9a3a', '#5ad060'];
      for (let n = 0; n < 17; n++) { const a = -2.95 + n * .172 + (n % 2) * .05, l = 14 + hh(n, 7) * 14, ex = bx + Math.cos(a) * l, ey = by - 2 + Math.sin(a) * l * 1.15; line(c, bx, by - 2, ex, ey, '#3aa848', 1); for (const [dx, dy] of [[-3, 1], [3, 1], [0, -3]]) { blob(c, ex + dx, ey + dy, 3, P[(n + dx + 3) % 2]); R(c, ex + dx - 1, ey + dy - 3, 1, 1, P[2]); R(c, ex + dx + 1, ey + dy - 3, 1, 1, P[2]); R(c, ex + dx, ey + dy + 1, 1, 2, P[0]); } }   // густа купина: на кожному черешку — трійчастий зубчастий листочок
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
  const SWAY = { champignon: 0, oyster: 0, shiitake: 0, cucumber: .8, pea: .8, grape: .8, date: 1, fig: 1, pomegranate: 1, banana: 1, cacao: .8, coffee: .8, melon: .6, lettuce: .6, strawberry: .8 };   // на скільки пікселів гойдається верхівка: під куполом вітру майже немає, опора не хитається
  function sprite(id) { if (id in cache) return cache[id]; if (!DRAW[id]) return (cache[id] = null); const s = DRAW[id](); outline(s.cv); s.sway = id in SWAY ? SWAY[id] : 2.4; return (cache[id] = s); }
  /** kit — помічники малювання для сусідніх файлів рослин (garden/bio_flora2.js); add — дописати види. */
  /* front(id) — вид зі скляним зрізом ґрунту в передній стінці горщика (коренеплоди): його спрайт прив'язаний до переднього борту */
  return { sprite, front: id => { const s = sprite(id); return !!s && s.cv.height - s.oy > 14; }, has: id => !!DRAW[id], list: () => Object.keys(DRAW), add: o => Object.assign(DRAW, o), kit: { mk, R, hh, line, blob, leaf, frond, flower, stake, cut, glass, roots, OUT, G } };
})();
