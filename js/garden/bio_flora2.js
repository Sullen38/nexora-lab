/* ============================================================================
 * garden/bio_flora2.js — БІОСФЕРА: РОСЛИНИ КОЛЕКЦІЇ, ДРУГА ЧАСТИНА (гриби, зернові, сад, суха зона, тропіки)
 * ----------------------------------------------------------------------------
 * Продовження garden/bio_flora.js (ті самі помічники — NX.bioFlora.kit; види дописуються через NX.bioFlora.add).
 * Власник (25.12): «має вразити найпедантичнішого ботаніка» — тому тут теж не «дерево взагалі», а ознаки виду:
 *   Сектор 1 «Гриби» (окреме царство, не рослини): champignon — на компості з покривним шаром, молоді закриті й дорослі
 *     з рожево-бурими пластинками; oyster — уступами-«полицями» з отворів солом'яного блока, ніжка збоку; shiitake — на
 *     дубових колодах, шапинка в тріщинах і світлих лусочках.
 *   Сектор 3 «Зернові й насіння»: wheat (прямий колос, короткі ості), barley (пониклий колос із довгими остями),
 *     buckwheat (червоні стебла, серцеподібне листя, біло-рожеві китиці), pea (вусики на кінці листка, боби), maize
 *     (качани в пазухах листків, волоть зверху), sunflower (один великий кошик), rice (кущі у воді, пониклі волоті).
 *   Сектор 6 «Сад і ягідник»: apple і pear — щеплені деревця (видно місце щеплення), на одній гілці — другий сорт
 *     (самі себе вони не запилюють); grape — на арці, грона звисають; strawberry — трійчасте листя, ягоди на квітконосах,
 *     вус із дочірньою розеткою; blueberry — два кущі (потрібен сусід), ягоди з восковим нальотом і «короною».
 *   Сектор 7 «Сухий клімат»: date (жіноча пальма: грона під кроною), fig (пальчасте листя, фіги в пазухах), pomegranate
 *     (червоні квітки-дзвоники й плоди з «короною»).
 *   Сектор 8 «Тропіки»: banana (несправжнє стебло з піхов листків, одне гроно, фіолетова «квітка», паросток збоку),
 *     cacao (плоди ростуть ПРЯМО ЗІ СТОВБУРА й товстих гілок), coffee (ягоди вздовж гілок у пазухах супротивних листків).
 * ========================================================================== */
(() => {
  const F = NX.bioFlora, { mk, R, hh, line, blob, ball, dome, leaf, frond, flower, stake, cut, glass, roots, OUT, G } = F.kit;
  const BR = ['#3a2416', '#5a3a26', '#7a5236', '#9a6e4a'];                                   // кора: тінь, основа, світло, відблиск
  /** Стовбур чи гілка: ламана зі звуженням; світло ліворуч. */
  function limb(c, pts, w0, w1, P = BR) { for (let n = 1; n < pts.length; n++) { const [x0, y0] = pts[n - 1], [x1, y1] = pts[n], L = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= L; i++) { const u = (n - 1 + i / L) / (pts.length - 1), w = w0 + (w1 - w0) * u, x = x0 + (x1 - x0) * i / L, y = y0 + (y1 - y0) * i / L; R(c, x - w / 2, y, w, 1.6, P[1]); R(c, x - w / 2, y, Math.max(1, w * .3), 1.6, P[2]); if (w > 3) R(c, x + w / 2 - 1.5, y, 1.5, 1.6, P[0]); } } }
  /** Пучок листя крони: темний низ, основа, світлий верх, окремі листочки по краю. */
  function clump(c, x, y, r, P, seed = 1) { blob(c, x + 1, y + 2, r, P[0]); blob(c, x, y, r - 1, P[1]); blob(c, x - Math.round(r * .25), y - Math.round(r * .3), Math.round(r * .55), P[2]); for (let n = 0; n < r * 1.6; n++) { const a = hh(n, seed) * 6.283, d = hh(n, seed + 3) * r * .95; R(c, x + Math.cos(a) * d - 1, y + Math.sin(a) * d * .9, 3, 2, Math.sin(a) < -.1 ? P[3] : n % 3 ? P[0] : P[2]); } }
  /** Лісова підстилка під дикими грибами (без горщика): кущик моху й опад того дерева, з яким гриб живе. kind: needle хвоя · birch листя берези · moss мох · leaf бурий лист. */
  function litter(c, cx, by, w, kind) { for (let j = 0; j < 7; j++) { const hw = Math.round(w * Math.sqrt(1 - Math.pow((j - 2.5) / 4.2, 2))); for (let i = -hw; i < hw; i++) { const n = hh(i + 80, j + w); R(c, cx + i, by - 2 + j, 1, 1, n > .82 ? '#5ab85a' : n < .18 ? '#143a20' : j < 2 ? '#3f8a3a' : '#25602c'); } }
    for (let n = 0; n < w * .9; n++) { const x = cx - w + 3 + hh(n, w) * (w * 2 - 8), y = by - 1 + hh(n, w + 2) * 4;
      if (kind === 'needle') { R(c, x, y, 3, 1, n % 2 ? '#8a5a2a' : '#b07a3a'); }
      else if (kind === 'birch' && n % 3 === 0) { R(c, x, y, 3, 2, n % 2 ? '#e8c030' : '#c89820'); R(c, x + 1, y, 1, 1, '#fff08a'); }
      else if (kind === 'leaf' && n % 2) { R(c, x, y, 3, 2, n % 3 ? '#8a4a1e' : '#b8702a'); }
      else if (kind === 'moss' && n % 2) { R(c, x, y - 1, 1, 2, '#7ad86a'); } }
    if (kind === 'birch') { R(c, cx + w - 12, by + 1, 9, 3, '#f0f0e8'); R(c, cx + w - 10, by + 2, 2, 1, '#1a1a1a'); R(c, cx + w - 6, by + 1, 1, 1, '#1a1a1a'); } }
  const fruit = (c, x, y, r, col) => { blob(c, x, y, r, col[0]); blob(c, x - 1, y - 1, r - 1, col[1]); R(c, x - Math.max(1, r - 2), y - Math.max(1, r - 2), Math.max(1, r * .5), 1, col[2]); };
  const DL = ['#0c3a22', '#16602e', '#2f9044', '#7ad070'], OL = ['#2a4a2a', '#4a7a3a', '#74a850', '#b8d888'];

  F.add({
    // ===== сектор 1 · гриби (Д5, 29.12 — зблизька: об'єм шапинок, пластинки, кільця, субстрат) =====
    champignon() { const [cv, c] = mk(56, 44), by = 34, W = ['#a89c88', '#dcd4c4', '#f4efe4', '#ffffff'];
      for (let x = 7; x < 49; x++) { const h = 2 + Math.round(Math.sin((x - 7) / 42 * Math.PI) * 2 + hh(x, 5) * 1.4); for (let j = 0; j < h; j++) R(c, x, by + 4 - j, 1, 1, j === h - 1 ? '#6a584c' : hh(x, j) > .8 ? '#33282a' : '#483a36'); }   // покривний шар торфу горбком
      for (let n = 0; n < 12; n++) { const x = 9 + hh(n, 1) * 36, y = by + 1 + hh(n, 2) * 4; R(c, x, y, 2 + (n % 2), 1, '#d8d4cc'); if (n % 3 === 0) R(c, x + 1, y + 1, 1, 1, '#a8a49c'); }                                        // нитки міцелію
      for (const x of [10, 19, 28, 38, 46]) { R(c, x, by - 2, 2, 2, '#f4efe4'); R(c, x, by - 2, 1, 1, '#ffffff'); R(c, x, by, 1, 1, '#c8c0b0'); }                                                                               // зачатки-«шпильки»
      const mush = (x, r, st) => {                                                                                                                                    // st: 0 — закрита кулька, 1 — покривало натягнулось, 2 — розкритий
        const sh = Math.round(r * (st === 2 ? 1 : st === 1 ? .75 : .4)), sw = Math.max(3, Math.round(r * .52)), ty = by + 1 - sh, rx = r * (st === 2 ? 1.3 : st === 1 ? 1.08 : 1), ry = r * (st === 2 ? .58 : st === 1 ? .82 : .9);
        for (let j = 0; j < sh; j++) { const w = sw + (j > sh - 3 ? 2 : 0), x0 = Math.round(x - w / 2); for (let i = 0; i < w; i++) R(c, x0 + i, ty + j, 1, 1, i < w * .3 ? '#fffdf6' : i >= w - 1 ? '#b0a490' : '#e8e0d0'); }    // ніжка з потовщенням унизу
        if (st === 2) { for (let k = 0; k < 3; k++) { const hw = Math.round(rx * (.94 - k * .2)); for (let i = -hw; i < hw; i++) R(c, x + i, ty + k, 1, 1, (i + 100) % 2 ? '#8e5a4a' : k ? '#b07c68' : '#c89480'); }     // рожево-бурі пластинки
          R(c, x - sw / 2 - 1, ty + 5, sw + 2, 1, '#f4efe4'); R(c, x - sw / 2 - 1, ty + 6, sw + 2, 1, '#b8ac98'); R(c, x - sw / 2 - 2, ty + 6, 1, 1, '#dcd4c4'); }                                                                   // кільце — рештки покривала
        if (st === 1) { const hw = Math.round(rx * .82); R(c, x - hw, ty, hw * 2, 1, '#e8dfd0'); R(c, x - hw + 1, ty + 1, hw * 2 - 2, 1, '#cfc4b2'); }                                                                          // покривало ще ціле
        if (st === 0) for (let k = 0; k < Math.round(r * .4); k++) { const hw = Math.round(rx * Math.sqrt(1 - Math.pow((k + 1) / (r * .5), 2) * .8)); R(c, x - hw, ty + k, hw * 2, 1, '#cfc4b2'); R(c, x - hw, ty + k, Math.max(1, hw * .6), 1, '#e8dfd0'); }
        dome(c, x, ty, rx, ry, W);
        for (let n = 0; n < r / 3; n++) R(c, x - rx * .5 + hh(n, x) * rx, ty - ry * (.35 + hh(n, r) * .45), 2, 1, '#e0d0b0'); };                                              // лусочки на шапинці
      [[14, 3, 0], [22, 4, 0], [34, 4, 0], [43, 3, 0], [18, 6, 1], [39, 6, 1], [28, 9, 2]].forEach(q => mush(...q));   /* 02.01: увесь кущ — у межах ложа (власник: «виходять за межі») */
      return { cv, ox: 28, oy: by + 2 }; },
    oyster() { const [cv, c] = mk(56, 66), bx = 28, by = 58, PA = ['#4e5c74', '#7f8fa8', '#aab8cc', '#e0e8f2'], PB = ['#66666e', '#9a9aa4', '#c4c4cc', '#f0f0f2'], PC = ['#3e4a66', '#66789a', '#8ea0be', '#cfdaea'];
      for (let j = 0; j < 44; j++) for (let i = 0; i < 20; i++) { const n = hh(i * 3 + 1, j * 7 + 2), m = hh(i >> 1, j >> 2); R(c, bx - 10 + i, by - 42 + j, 1, 1, n > .95 ? '#efe6cc' : i < 3 ? '#d8bc70' : i > 16 ? '#7a6230' : n < .07 ? '#8a6c2e' : m > .72 ? '#bc9c50' : '#a88c44'); }   // блок: січена солома, пронизана білим міцелієм
      for (const [x, y, r] of [[bx - 3, by - 32, 2], [bx + 4, by - 19, 2], [bx - 5, by - 8, 2], [bx + 2, by - 38, 2]]) { blob(c, x, y, r, '#e4dcc8'); blob(c, x, y - 1, r - 1, '#f6f0e2'); }
      c.globalAlpha = .28; R(c, bx - 6, by - 42, 2, 44, '#ffffff'); R(c, bx + 6, by - 42, 1, 44, '#ffffff'); c.globalAlpha = 1;                                                   // відблиск плівки рукава
      R(c, bx - 12, by - 46, 24, 5, '#3a3566'); R(c, bx - 12, by - 46, 24, 1, '#8480c4'); R(c, bx - 3, by - 44, 6, 1, '#b48cff'); R(c, bx - 12, by - 1, 24, 3, '#2a2650'); R(c, bx - 12, by - 1, 24, 1, '#5a56a0');   // тримач угорі й піддон
      const fan = (x, y, r, d, P) => { const ry = r * .55, gh = Math.max(3, Math.round(r * .4)), px = i => x + d * i - (d < 0 ? 1 : 0);                                           // шапинка-«вухо»: ніжка збоку, пластинки збігають на неї
        for (let j = 1; j <= gh; j++) for (let i = 0; i < r * (1 - j / (gh + 1)) - 1; i++) R(c, px(i), y + j, 1, 1, i < 2 ? '#fbf6ea' : (i + j) % 3 === 0 ? '#c4b8a2' : '#f4eedf');
        for (let j = 0; j < ry; j++) { const hw = Math.round(r * Math.sqrt(1 - Math.pow(j / ry, 2))); for (let i = 0; i < hw; i++) R(c, px(i), y - j, 1, 1, i >= hw - 1 && j < ry - 1 ? P[3] : j >= ry * .55 ? P[2] : i < r * .22 && j < ry * .3 ? P[0] : P[1]); }
        for (let i = Math.round(r * .3); i < r; i++) R(c, px(i), y, 1, 1, P[3]); };                                                                                                  // світлий край шапинки
      [[1, by - 33, 7, PC], [-1, by - 31, 9, PA], [1, by - 25, 10, PA], [-1, by - 21, 11, PB], [1, by - 15, 11, PB], [-1, by - 9, 11, PA], [1, by - 5, 9, PC]].forEach(([d, y, r, P]) => fan(bx + d * 9, y, r, d, P));
      return { cv, ox: bx, oy: by + 2 }; },
    shiitake() { const [cv, c] = mk(60, 64), by = 56, BK = ['#2c1a0c', '#553822', '#785434', '#9a7248'];
      const log = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / L, dy = (y1 - y0) / L, nx = -dy, ny = dx;                                         // дубова колода: борозниста кора, мох, пробки з міцелієм під воском
        for (let i = 0; i <= L; i++) for (let k = -5.5; k <= 5.5; k += .5) { const l = -(nx * k * .6 + ny * k * .75) / 5.5, f = hh(Math.floor(i / 6) + 3, Math.round(k) + 9); R(c, x0 + dx * i + nx * k, y0 + dy * i + ny * k, 1.5, 1.5, l > .78 && hh(i >> 1, 4) > .62 ? '#4a8a3a' : f > .8 ? BK[0] : l > .45 ? (f < .2 ? BK[3] : BK[2]) : l > -.4 ? BK[1] : BK[0]); }
        for (let i = 9; i < L - 6; i += 10) { const px = x0 + dx * i + nx * ((i / 10 | 0) % 2 ? 2 : -2), py = y0 + dy * i + ny * ((i / 10 | 0) % 2 ? 2 : -2); R(c, px - 1, py - 1, 2, 2, '#e8dcc0'); R(c, px, py, 1, 1, '#b8a888'); }
        blob(c, x1, y1, 5, '#6a4a2c'); blob(c, x1, y1, 4, '#d0a878'); blob(c, x1, y1, 2, '#a8804c'); R(c, x1 - 1, y1 - 1, 2, 2, '#7a5636'); R(c, x1 - 3, y1 - 2, 2, 1, '#e8c898'); };   // на зрізі — річні кільця
      log(17, by, 36, 12); log(43, by, 24, 14);
      const cap = (x, y, r, tilt = 0) => { for (let j = 0; j < r * .85; j++) { R(c, x - 2 + tilt * j * .25, y + j, 4, 1, '#eadcc0'); R(c, x - 2 + tilt * j * .25, y + j, 1, 1, '#fff8e8'); R(c, x + 1 + tilt * j * .25, y + j, 1, 1, '#b8a480'); }   // волокниста ніжка
        for (let i = -r + 1; i < r - 1; i++) { R(c, x + i, y, 1, 1, (i + 100) % 2 ? '#f4e8d0' : '#d0c0a0'); if (Math.abs(i) < r - 3) R(c, x + i, y + 1, 1, 1, (i + 100) % 2 ? '#d8c8a8' : '#b0a080'); }                                    // кремові пластинки
        dome(c, x, y, r, r * .64, ['#3a2010', '#67401f', '#8e5e34', '#b88a5c']);
        for (let n = 0; n < r * 1.4; n++) { const u = hh(n, x) * 2 - 1, v = hh(n, y + r) * .8 + .15; if (u * u + v * v < .8) R(c, x + u * r, y - v * r * .64, hh(n, 7) > .5 ? 2 : 1, 1, n % 3 ? '#f0e2c4' : '#2c1608'); }           // тріщини «донко» й світлі лусочки
        for (let i = -r + 1; i < r; i += 2) R(c, x + i, y - 1, 1, 1, '#f4ead4'); };                                                                                                 // пухнастий підгорнутий край
      [[25, by - 37, 5, 1], [35, by - 39, 5, -1], [26, by - 27, 6, 1], [35, by - 22, 6, -1], [20, by - 12, 6, 1], [40, by - 13, 6, -1], [22, by - 2, 4, 0], [38, by - 2, 4, 0]].forEach(q => cap(...q));
      return { cv, ox: 30, oy: by + 2 }; },
    // --- 01.01: ще три культурні гриби під куполом (власник: «щоб теж 6 вмістилося») — кожен на своєму справжньому субстраті ---
    enoki() { const [cv, c] = mk(56, 64), by = 56;
      // енокі вирощують у пляшках із тирсою, у холоді й темряві; паперовий комір тримає пучок щільним і збирає вуглекислий газ — тому ніжки довгі й тонкі, а шапинки крихітні
      const bottle = (x, h, n) => { for (let j = 0; j < 18; j++) { const w = j < 3 ? 5 : 6; R(c, x - w, by - 18 + j, w * 2, 1, j > 4 ? (hh(x, j) > .7 ? '#c8a878' : '#a88858') : '#b8d0e0'); R(c, x - w, by - 18 + j, 2, 1, '#e8f4ff'); R(c, x + w - 2, by - 18 + j, 2, 1, j > 4 ? '#7a6038' : '#7a98b0'); }
        for (let n2 = 0; n2 < 4; n2++) R(c, x - 4 + hh(n2, x) * 7, by - 12 + hh(n2, x + 1) * 10, 2, 1, '#f0ece0'); R(c, x - 6, by, 12, 2, '#3a3566');                       // тирса, пронизана білим міцелієм
        for (let j = 0; j < 11; j++) { const w = 5 + j * .25; R(c, x - w, by - 19 - j, w * 2, 1, '#5aa8d8'); R(c, x - w, by - 19 - j, 2, 1, '#a8dcff'); R(c, x + w - 2, by - 19 - j, 2, 1, '#2f78a8'); }   // комір
        for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : .5, sx = x - 6 + u * 12, top = by - 30 - h + Math.abs(u - .5) * 9 + hh(i, x) * 3, lean = (u - .5) * 3;
          for (let y = by - 30; y > top; y--) R(c, sx + lean * (by - 30 - y) / h, y, 1, 1, i % 3 === 0 ? '#d8cfb8' : i % 3 === 1 ? '#fffdf4' : '#f0e8d4');
          const tx = sx + lean; R(c, tx - 1, top - 1, 3, 2, '#fff8e4'); R(c, tx - 1, top - 1, 1, 1, '#ffffff'); R(c, tx + 1, top, 1, 1, '#d8c898'); } };
      bottle(16, 15, 7); bottle(40, 14, 7); bottle(28, 20, 8);   /* 02.01: три пляшки щільно, середня попереду — усе в межах ложа */
      return { cv, ox: 28, oy: by + 2 }; },
    hericium() { const [cv, c] = mk(56, 64), bx = 28, by = 56, W = ['#b0a490', '#e0d8c8', '#f8f4ea', '#ffffff'];
      for (let j = 0; j < 34; j++) for (let i = 0; i < 20; i++) { const n = hh(i * 3 + 5, j * 7 + 1); R(c, bx - 10 + i, by - 34 + j, 1, 1, n > .9 ? '#f0e8d8' : i < 3 ? '#c8a070' : i > 16 ? '#6a4a28' : n < .1 ? '#7a5630' : '#9a7444'); }   // блок букової тирси в рукаві
      c.globalAlpha = .28; R(c, bx - 6, by - 34, 2, 34, '#ffffff'); c.globalAlpha = 1; R(c, bx - 12, by - 38, 24, 5, '#3a3566'); R(c, bx - 12, by - 38, 24, 1, '#8480c4'); R(c, bx - 12, by - 1, 24, 3, '#2a2650'); R(c, bx - 12, by - 1, 24, 1, '#5a56a0');
      // плодове тіло без шапинки й пластинок: куля, з якої звисають довгі м'які шипи — на них і дозрівають спори
      const pom = (x, y, r) => { ball(c, x, y, r, r * .85, W); for (let i = -r + 1; i < r; i++) { const u = i / r, y0 = y - r * .45 + (1 - u * u) * r * .2, L = Math.round((r * 1.05) * Math.sqrt(1 - u * u) + hh(i, x) * 3); for (let k = 0; k < L; k++) R(c, x + i, y0 + r * .45 + k, 1, 1, (i + 50) % 3 === 0 ? W[0] : k > L - 2 ? '#d8cbb0' : (i + 50) % 3 === 1 ? W[2] : W[3]); }
        for (let n = 0; n < r; n++) { const a = -2.6 + hh(n, x) * 2, d = hh(n, y) * r * .7; R(c, x + Math.cos(a) * d, y + Math.sin(a) * d * .8, 1, 2, W[1]); } };
      pom(bx + 11, by - 29, 7); pom(bx - 11, by - 19, 9); pom(bx + 11, by - 10, 6);
      return { cv, ox: bx, oy: by + 2 }; },
    eryngii() { const [cv, c] = mk(56, 60), by = 52, CP = ['#553a22', '#86633e', '#ad8a5e', '#d4b688'];
      // ерінгі (степова глива): головне в ній — товста м'ясиста ніжка; шапинка мала, пластинки далеко збігають на ніжку. Росте з горла пляшки з тирсою
      const jar = x => { for (let j = 0; j < 16; j++) { const w = j < 3 ? 4 : 6; R(c, x - w, by - 16 + j, w * 2, 1, j > 3 ? (hh(x, j) > .7 ? '#c0a070' : '#a08050') : '#b8d0e0'); R(c, x - w, by - 16 + j, 2, 1, '#e8f4ff'); R(c, x + w - 2, by - 16 + j, 2, 1, j > 3 ? '#705830' : '#7a98b0'); } R(c, x - 6, by, 12, 2, '#3a3566'); };
      const shroom = (x, h, w, r, lean) => { const base = by - 16; for (let j = 0; j < h; j++) { const t = j / h, hw = w * (.78 + Math.sin(t * 2.6 + .3) * .3), cx = x + lean * t * t, x0 = Math.round(cx - hw), n = Math.round(hw * 2); for (let i = 0; i < n; i++) R(c, x0 + i, base - j, 1, 1, i < n * .28 ? '#ffffff' : i >= n * .75 ? '#c0b49c' : '#f2ecde'); }
        const tx = x + lean, ty = base - h; for (let k = 0; k < 4; k++) { const hw = Math.round(w * .8 + (3 - k) * (r - w * .8) / 3); for (let i = -hw; i < hw; i++) R(c, tx + i, ty + k, 1, 1, (i + 60) % 2 ? '#efe4cc' : '#c8b898'); }   // пластинки, що збігають на ніжку
        dome(c, tx, ty, r, r * .5, CP); R(c, tx - r + 1, ty - 1, r * 2 - 2, 1, CP[1]); R(c, tx - 2, ty - r * .5 + 1, 3, 1, CP[0]); };                                            // шапинка з увігнутим центром
      jar(16); jar(28); jar(40);
      shroom(14, 16, 3, 5, -1); shroom(20, 11, 2.6, 4, 1); shroom(28, 21, 3.8, 7, 0); shroom(38, 13, 2.8, 5, -1); shroom(43, 17, 3.2, 5, 0);
      return { cv, ox: 28, oy: by + 2 }; },
    // --- 01.01: дикі гриби на землі поза куполом (власник: «гриби можуть рости просто на землі») — без горщика, на лісовій підстилці ---
    porcini() { const [cv, c] = mk(76, 58), bx = 38, by = 50, CP = ['#452409', '#74441c', '#9c6630', '#c89458'];
      litter(c, bx, by, 34, 'needle');
      // білий гриб: бочкувата ніжка зі світлою сіточкою вгорі, бура оксамитова шапинка зі світлим краєм, під нею — губка з трубочок, а не пластинки
      const bol = (x, r, h) => { for (let j = 0; j < h; j++) { const t = j / h, hw = r * (.42 + Math.sin(Math.min(1, t * 1.25) * 1.9) * .34), x0 = Math.round(x - hw), n = Math.round(hw * 2); for (let i = 0; i < n; i++) R(c, x0 + i, by - j, 1, 1, i < n * .3 ? '#fff6e0' : i >= n * .74 ? '#b89a70' : j > h * .55 && (i + j) % 2 ? '#d8c29a' : '#ecdcb8'); }
        const ty = by - h; R(c, x - r + 2, ty, r * 2 - 4, 2, '#e4dc9c'); R(c, x - r + 3, ty + 2, r * 2 - 6, 1, '#b8b070'); dome(c, x, ty, r, r * .62, CP); R(c, x - r + 1, ty - 1, r * 2 - 2, 1, '#e0b47c'); };
      bol(bx + 14, 7, 11); bol(bx - 8, 12, 18); bol(bx + 4, 5, 7);
      R(c, bx - 26, by - 2, 7, 4, '#6a4a2a'); for (let k = 0; k < 3; k++) R(c, bx - 26 + k * 2, by - 2 + (k % 2), 2, 1, '#9a744a');                                                   // ялинова шишка: білий гриб живе лише в парі з деревом
      return { cv, ox: bx, oy: by }; },
    birchbolete() { const [cv, c] = mk(68, 64), bx = 34, by = 56, CP = ['#3a2a1e', '#67503c', '#8c7156', '#b6987a'];
      litter(c, bx, by, 30, 'birch');
      // підберезник: висока струнка ніжка в темних лусочках, наче кора берези, з якою він нерозлучний; шапинка сіро-бура, губка білувата
      const lec = (x, r, h, lean) => { for (let j = 0; j < h; j++) { const t = j / h, hw = 2.8 - t * .9, cx = x + lean * t * t; for (let i = -Math.round(hw); i <= Math.round(hw); i++) R(c, cx + i, by - j, 1, 1, i < -hw * .3 ? '#ffffff' : i > hw * .5 ? '#b8b0a4' : '#ece8e0'); if (j % 2 === 0) R(c, cx - 1 + (j % 4 ? 2 : 0), by - j, 1, 1, '#3a302a'); if (j % 3 === 1) R(c, cx + (j % 2 ? -2 : 1), by - j, 1, 1, '#6a5c50'); }
        const tx = x + lean, ty = by - h; R(c, tx - r + 2, ty, r * 2 - 4, 2, '#d8d0c0'); R(c, tx - r + 3, ty + 2, r * 2 - 6, 1, '#a89c8c'); dome(c, tx, ty, r, r * .6, CP); };
      lec(bx - 9, 10, 26, -2); lec(bx + 10, 8, 19, 3); lec(bx + 1, 5, 10, 0);
      return { cv, ox: bx, oy: by }; },
    chanterelle() { const [cv, c] = mk(72, 46), bx = 36, by = 38, Y = ['#b0620c', '#e4941c', '#ffbe2c', '#ffe47a'];
      litter(c, bx, by, 32, 'moss');
      // лисичка: лійка з хвилястим краєм; замість пластинок — тупі розгалужені складки, що збігають далеко на ніжку
      const ch = (x, r, h) => { for (let j = 0; j < h; j++) { const t = j / h, hw = 1.6 + (r - 1.6) * Math.pow(t, 1.6), x0 = Math.round(x - hw), n = Math.max(2, Math.round(hw * 2)); for (let i = 0; i < n; i++) R(c, x0 + i, by - j, 1, 1, i >= n * .78 ? Y[0] : (i + (j >> 2)) % 3 === 0 ? Y[0] : i < n * .3 ? Y[3] : Y[1]); }
        const ty = by - h; for (let i = -r; i <= r; i++) { const u = i / r, wv = Math.round(Math.sin(i * 1.3 + x) * 1.1); R(c, x + i, ty - 2 + wv + Math.round(u * u * 2), 1, 3, Math.abs(u) > .75 ? Y[3] : Y[2]); } R(c, x - r * .45, ty, r * .9, 2, Y[1]); R(c, x - r * .2, ty + 1, r * .4, 1, Y[0]); };
      ch(bx - 20, 5, 7); ch(bx + 19, 6, 9); ch(bx - 7, 8, 13); ch(bx + 7, 7, 10); ch(bx + 1, 4, 5); ch(bx - 14, 4, 5);
      return { cv, ox: bx, oy: by }; },
    honeyfungus() { const [cv, c] = mk(80, 68), bx = 40, by = 60, H = ['#6a4216', '#a6722a', '#d09a46', '#f2cc7e'];
      litter(c, bx, by, 34, 'leaf');
      for (let j = 0; j < 24; j++) for (let i = -15; i <= 15; i++) { const w = 15 + (j > 19 ? (j - 19) * 1.2 : 0); if (Math.abs(i) > w) continue; const f = hh(Math.round(i / 2) + 20, Math.floor(j / 5)); R(c, bx + i, by - 23 + j, 1, 1, f > .78 ? '#2a1a0e' : i < -8 ? '#8a6a48' : i > 8 ? '#3a2616' : '#5e4228'); }   // старий пень
      for (let j = 0; j < 7; j++) { const hw = Math.round(15 * Math.sqrt(1 - Math.pow((j - 3) / 3.6, 2))); R(c, bx - hw, by - 29 + j, hw * 2, 1, j < 2 ? '#d8b888' : '#c09a68'); } for (const r of [11, 7, 3]) for (let i = -r; i <= r; i += 1) R(c, bx + i, by - 26 + Math.round(Math.sqrt(Math.max(0, 1 - i * i / (r * r))) * r * .22), 1, 1, '#8a6a40');   // зріз із річними кільцями
      for (const [x, y] of [[-12, -29], [-6, -31], [9, -30]]) { R(c, bx + x, by + y, 5, 2, '#3f8a3a'); R(c, bx + x + 1, by + y - 1, 3, 1, '#5ab85a'); }
      for (let i = 0; i < 26; i++) R(c, bx - 26 + i * 1.1, by + 1 + Math.sin(i * .6) * 1.2, 2, 1, '#14100c');                                                                       // чорні «шнурки»-ризоморфи: ними опеньок повзе від пня до пня
      // осінній опеньок: росте тісними пучками з однієї основи; медова шапинка з темним центром і лусочками, на ніжці — біле кільце
      const hf = (x, y, r, h, lean) => { for (let j = 0; j < h; j++) { const cx = Math.round(x - lean * (1 - j / h) * (1 - j / h)); R(c, cx - 1, y - j, 3, 1, j > h * .55 ? '#f0dcb0' : '#b88848'); R(c, cx - 1, y - j, 1, 1, j > h * .55 ? '#fff4dc' : '#d8a868'); R(c, cx + 1, y - j, 1, 1, '#8a6434'); } R(c, x - 2, y - h + 2, 5, 1, '#e8d4a8');
        dome(c, x, y - h, r, r * .7, H); R(c, x - 1, y - h - Math.round(r * .7) + 1, 2, 1, H[0]); R(c, x - Math.round(r * .5), y - h - 2, 1, 1, H[0]); R(c, x + Math.round(r * .4), y - h - 2, 1, 1, H[0]); R(c, x - r + 1, y - h, r * 2 - 2, 1, '#f4e6c0'); };
      [[-24, 0, 5, 6, 2], [-18, -1, 6, 10, 2], [-21, -6, 4, 12, 3], [-12, 1, 5, 5, 0], [18, 0, 6, 9, -2], [24, 1, 5, 5, -2], [21, -6, 4, 12, -3], [12, 1, 5, 5, 0], [-3, 2, 5, 5, 0], [5, 2, 4, 4, 0], [7, -30, 4, 3, 0], [-5, -31, 5, 4, 0]].forEach(([x, y, r, h, l]) => hf(bx + x, by + y, r, h, l));
      return { cv, ox: bx, oy: by }; },

    // ===== сектор 3 · зернові й насіння =====
    wheat() { return cereal(['#8a8a3a', '#c8b84a', '#f0dc78'], (c, x, y, a) => { for (let i = 0; i < 14; i++) { const px = x + Math.cos(a) * i, py = y + Math.sin(a) * i; R(c, px - 2, py, 5, 1, i % 2 ? '#d8b848' : '#b8962e'); R(c, px - 2, py, 1, 1, '#f8e890'); } for (const d of [-2, 2]) line(c, x + Math.cos(a) * 13 + d, y + Math.sin(a) * 13, x + Math.cos(a) * 19 + d * 1.4, y + Math.sin(a) * 19, '#f0dc78', 1); }, 0); },   // прямий щільний колос, ості короткі
    barley() { return cereal(['#7a8a3a', '#b8b848', '#e8dc80'], (c, x, y, a) => { const sg = Math.cos(a) >= 0 ? 1 : -1; let px = x, py = y; for (let i = 0; i < 14; i++) { const an = a + i * .1 * sg; px += Math.cos(an); py += Math.sin(an); if (i % 4 === 1) for (const d of [-1, 1]) { const aa = an + d * .22, L = 17 - i * .3; for (let k = 0; k < L; k++) R(c, px + d * 2 + Math.cos(aa) * k, py + Math.sin(aa) * k, 1, 1, k % 5 === 4 ? '#c8b860' : '#f4e8a0'); }
        R(c, px - 2, py, 5, 1, i % 2 ? '#d0c058' : '#a89a38'); R(c, px - 2 + (i % 2) * 3, py, 2, 1, '#f0e088'); } }, .35); },   // пониклий дворядний колос; довгі ості віялом — за ними ячмінь упізнають здалеку
    buckwheat() { const [cv, c] = mk(64, 76), bx = 32, by = 70, bees = [], P = ['#1a5a34', '#2f8a4a', '#58b868', '#a8e8a0'];
      [[-10, 44, -8], [0, 56, 1], [9, 48, 8], [-4, 36, -12], [5, 34, 13]].forEach(([dx, h, lean], n) => { for (let i = 0; i < h; i++) R(c, bx + dx * .3 + lean * i / h, by - i, 2, 1, i % 9 < 7 ? '#b83a4a' : '#7a2030');                                    // червонуваті колінчасті стебла
        for (const u of [.3, .55, .8]) { const x = bx + dx * .3 + lean * u, y = by - h * u, d = (n + Math.round(u * 10)) % 2 ? 1 : -1; line(c, x, y, x + d * 6, y - 2, '#b83a4a', 1); const lx = x + d * 9, ly = y - 3; for (let j = 0; j < 9; j++) { const hw = j < 3 ? 2 + j * 1.6 : 6.5 - (j - 3) * 1.1; R(c, lx - hw, ly - 4 + j, hw * 2, 1, j < 4 ? P[2] : P[1]); } R(c, lx, ly - 4, 1, 8, P[3]); R(c, lx - 1, ly - 5, 2, 2, OUT); }   // серцеподібно-трикутний лист
        const x = bx + dx * .3 + lean, y = by - h; for (let k = 0; k < 7; k++) { const fx = x + (hh(k, n) - .5) * 9, fy = y - hh(k, n + 4) * 7; R(c, fx, fy, 2, 2, k % 3 ? '#ffffff' : '#ffc8d8'); R(c, fx, fy + 2, 1, 1, '#f0a0b8'); } bees.push([x, y - 3]); });   // китиці дрібних біло-рожевих квіток
      return { cv, ox: bx, oy: by, bees, bee: 'honey' }; },
    pea() { const [cv, c] = mk(72, 96), bx = 36, by = 90, bees = [], P = ['#1f6a3a', '#3a9a52', '#6cc878', '#b8f0b0'];
      for (const x of [12, 36, 60]) { R(c, x, 10, 2, by - 10, '#8a6f4a'); R(c, x, 10, 1, by - 10, '#b89a6a'); } for (let y = 18; y < by - 6; y += 14) R(c, 12, y, 50, 1, '#6a5a8a');                                              // опора: кілки з натягнутим шпагатом
      [[-12, 64, 4], [2, 74, -3], [14, 60, 6]].forEach(([dx, h, lean], n) => { const sx = i => bx + dx + lean * Math.sin(i * .09 + n); for (let i = 0; i < h; i++) R(c, sx(i), by - i, 1.6, 1, '#4aa858');
        for (let k = 1; k < h / 13; k++) { const y = by - k * 13, x = sx(k * 13), d = (k + n) % 2 ? 1 : -1; line(c, x, y, x + d * 13, y - 4, '#4aa858', 1); for (const u of [.35, .7]) { leaf(c, x + d * 13 * u, y - 4 * u, d > 0 ? -1.2 : -1.94, 6, 5, P, .5); leaf(c, x + d * 13 * u, y - 4 * u, d > 0 ? .9 : 2.24, 6, 5, P, .5); }
          for (let i = 0; i < 9; i++) R(c, x + d * (13 + i * .7) + Math.sin(i * 1.1) * 2, y - 4 - i * .6 + Math.cos(i * 1.1) * 2, 1, 1, '#a8e8a0');                                                                         // лист закінчується вусиком
          if (k % 2) { const px = x - d * 4, py = y + 1; line(c, x, y, px, py, '#4aa858', 1); for (let i = 0; i < 13; i++) { const w = i < 2 || i > 10 ? 1.5 : 2.6; R(c, px - w, py + i, w * 2, 1, '#3a9a52'); R(c, px - w, py + i, 1, 1, '#8ad888'); if (i % 3 === 1 && i > 1 && i < 11) R(c, px, py + i, 1, 1, '#b8f0b0'); } }   // плаский біб звисає, горошини проступають
          else if (k > 2) { flower(c, x - d * 5, y - 2, '#ffffff', '#f0d0e8', 3); R(c, x - d * 5 - 1, y - 6, 3, 3, '#ffffff'); bees.push([x - d * 5, y - 2]); } } });   // квітка-«метелик»
      return { cv, ox: bx, oy: by, bees, bee: 'bumble' }; },
    maize() { const [cv, c] = mk(96, 164), bx = 48, by = 158, P = ['#1a5a2a', '#2f8a3e', '#5ab858', '#a8e890'];
      for (let i = 0; i < 132; i++) { const w = i < 100 ? 5 : 3; R(c, bx - w / 2, by - i, w, 1, '#4a9a4a'); R(c, bx - w / 2, by - i, 1, 1, '#8ad080'); if (i % 16 === 8) R(c, bx - w / 2 - 1, by - i, w + 2, 2, '#2a6a32'); }   // товсте стебло з вузлами
      const blade = (y, d, L) => { let x = bx, py = by - y; for (let i = 0; i < L; i++) { const u = i / L, a = (d > 0 ? -.75 : -2.39) + d * u * u * 2.1, w = 5 * Math.sin(Math.min(1, u * 1.5 + .15) * 3.1416 * .75) + 1; x += Math.cos(a); py += Math.sin(a); R(c, x - w / 2, py, w, 1.6, P[1]); R(c, x - w / 2, py, 1.2, 1.6, d > 0 ? P[2] : P[0]); R(c, x, py, 1, 1, P[3]); } };   // довгий стрічкоподібний лист дугою, з центральною жилкою
      [[24, 1, 38], [40, -1, 42], [56, 1, 44], [72, -1, 42], [88, 1, 38], [104, -1, 32], [116, 1, 24]].forEach(q => blade(...q));
      for (const [y, d] of [[60, 1], [76, -1]]) { const x = bx + d * 6, py = by - y; for (let j = 0; j < 22; j++) { const w = 4 * Math.sin((j + 2) / 25 * 3.1416) + 1.5; R(c, x + d * j * .12 - w, py - j, w * 2, 1, '#6ab050'); R(c, x + d * j * .12 - w, py - j, 1.5, 1, '#a8e080'); if (j % 4 === 2) R(c, x + d * j * .12, py - j, 1, 1, '#3a7a32'); } for (let k = 0; k < 6; k++) line(c, x + d * 3, py - 22, x + d * (4 + k * 1.3), py - 28 + k * 2.2, k % 2 ? '#c87848' : '#8a3a28', 1); }   // качани в пазухах листків: обгортка й «волосся»
      for (let k = 0; k < 8; k++) { const a = -2.5 + k * .27; line(c, bx, by - 132, bx + Math.cos(a) * 16, by - 132 + Math.sin(a) * 18, '#d8c070', 1); for (let i = 4; i < 16; i += 3) R(c, bx + Math.cos(a) * i - 1, by - 132 + Math.sin(a) * i * 1.1, 2, 2, '#f0e098'); }   // волоть — чоловіче суцвіття на верхівці
      return { cv, ox: bx, oy: by }; },
    sunflower() { const [cv, c] = mk(104, 152), bx = 52, by = 146, bees = [], P = ['#1a5a2a', '#2f8a3e', '#5ab858', '#a8e890'];
      const sx = i => bx + Math.sin(i * .025) * 3; for (let i = 0; i < 108; i++) { R(c, sx(i) - 2, by - i, 4, 1, '#4a9a4a'); R(c, sx(i) - 2, by - i, 1, 1, '#8ad080'); if (i % 5 === 0) R(c, sx(i) + 2, by - i, 1, 1, '#c8e8b0'); }   // шорстке стебло
      [[18, 1, 24], [33, -1, 27], [48, 1, 26], [63, -1, 23], [77, 1, 19], [90, -1, 15], [100, 1, 11]].forEach(([y, d, L]) => { const x = sx(y), py = by - y, a = d > 0 ? .42 : Math.PI - .42, lx = x + d * 9, ly = py - 1; line(c, x, py, lx, ly, '#4a9a4a', 2);
        for (const q of [1, -1]) leaf(c, lx + Math.cos(a) * 2, ly + Math.sin(a) * 2, a + q * 2.2, L * .3, L * .34, P, .5);                                                                 // серцеподібна основа — дві лопаті назад
        leaf(c, lx, ly, a, L, L * .78, P, .3, 1); for (let i = 2; i < L - 2; i++) R(c, lx + Math.cos(a) * i, ly + Math.sin(a) * i, 1, 1, P[3]); for (let i = 4; i < L * .6; i += 4) for (const q of [1, -1]) line(c, lx + Math.cos(a) * i, ly + Math.sin(a) * i, lx + Math.cos(a) * (i + L * .22) + Math.cos(a + q * 1.57) * L * .24, ly + Math.sin(a) * (i + L * .22) + Math.sin(a + q * 1.57) * L * .24, q * d > 0 ? P[0] : P[3], 1); });   // велике шорстке листя по черзі, жилки дугами до зубчастого краю
      const hx = bx + 5, hy = by - 124; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; leaf(c, hx + Math.cos(a) * 14, hy + Math.sin(a) * 13, a, 6, 5, P, .4); }                                                       // обгортка кошика
      for (let k = 0; k < 22; k++) { const a = k / 22 * 6.283, r0 = 11; for (let i = 0; i < 11; i++) { const w = i < 7 ? 2.2 : 1.2; R(c, hx + Math.cos(a) * (r0 + i) - w / 2, hy + Math.sin(a) * (r0 + i) * .95 - w / 2, w + 1, w + 1, i < 3 ? '#e8a010' : k % 2 ? '#ffd020' : '#ffe860'); } }   // язичкові квітки по краю
      blob(c, hx, hy, 12, '#4a2a10'); blob(c, hx, hy, 9, '#6a3e18'); for (let n = 0; n < 40; n++) { const a = n * 2.39996, r = Math.sqrt(n) * 1.6; R(c, hx + Math.cos(a) * r, hy + Math.sin(a) * r, 1.5, 1.5, n % 3 ? '#8a5a20' : '#c89040'); }   // трубчасті квітки диска — по спіралі
      bees.push([hx, hy], [hx + 4, hy - 3]); return { cv, ox: bx, oy: by, bees, bee: 'honey' }; },
    rice() { const [cv, c] = mk(104, 76), by = 64, P = ['#2a7a3a', '#4aa858', '#8ad878'];
      for (const cx of [22, 52, 82]) { for (let n = 0; n < 13; n++) { const a = -2.35 + n * .13 + (hh(n, cx) - .5) * .1, L = 34 + hh(n, cx + 2) * 14; let x = cx, y = by; for (let i = 0; i < L; i++) { const an = a + (i / L) * (Math.cos(a) > 0 ? .5 : -.5) * (n % 3 === 0 ? 1.6 : .4); x += Math.cos(an); y += Math.sin(an); R(c, x, y, i < L * .7 ? 1.6 : 1, 1, P[(n + (i > L * .5)) % 3]); }
          if (n % 3 === 0) for (let k = 0; k < 9; k++) { x += Math.cos(a) > 0 ? .9 : -.9; y += .9 + k * .12; R(c, x - 1, y, 3, 2, k % 2 ? '#e8c858' : '#c8a030'); R(c, x, y, 1, 1, '#fff0a0'); } }   // кущ пагонів; дозріла волоть никне під вагою зерна
        for (let k = 0; k < 3; k++) R(c, cx - 12 + k * 9, by + 2 + k % 2 * 2, 7, 1, '#8fd6ff'); }                                                                                          // рис стоїть у воді — кола на поверхні
      return { cv, ox: 52, oy: by + 2 }; },

    // ===== сектор 6 · сад і ягідник =====
    apple() { return pome(DL, [['#8a0e1a', '#c81e2c', '#ee4450', '#ffb8b0'], ['#9a8418', '#d4c038', '#f0e060', '#fffac0']], 0); },
    pear() { return pome(['#143a22', '#1f6234', '#3a9450', '#8ad888'], [['#7a8a1a', '#b4c038', '#d8e060', '#f8fcb0'], ['#8a4420', '#c07038', '#e09a58', '#fad0a0']], 1); },
    grape() { const [cv, c] = mk(104, 136), bx = 52, by = 130, P = ['#1a4a26', '#2f7a3a', '#56a856', '#a0e090'];
      for (const x of [14, 88]) { R(c, x, 30, 4, by - 30, '#3a3670'); R(c, x, 30, 1, by - 30, '#8480c4'); } for (let i = 0; i <= 74; i += 2) { const u = i / 74, y = 30 - Math.sin(u * 3.1416) * 20; R(c, 14 + i, y, 4, 3, '#4a4686'); R(c, 14 + i, y, 4, 1, '#8480c4'); if (i % 12 === 0) R(c, 15 + i, y + 3, 1, 10, '#3a3670'); }   // арка-опора
      limb(c, [[bx - 30, by], [bx - 33, by - 40], [bx - 28, by - 84], [bx - 16, by - 108], [bx + 6, by - 116], [bx + 26, by - 106], [bx + 34, by - 84]], 7, 3);                                 // старий перекручений стовбур лози лягає на арку
      const vleaf = (x, y, s) => { blob(c, x, y, Math.round(s * .6), P[1]); for (const a of [-1.57, -.45, -2.69, .7, 2.44]) { const ex = Math.cos(a), ey = Math.sin(a); for (let i = 0; i < s; i++) { const hw = (1 - i / s) * s * .55; for (let j = -hw; j <= hw; j++) R(c, x + ex * i - ey * j, y + ey * i + ex * j, 1.6, 1.6, i > s * .7 && Math.abs(j) < 1 ? P[0] : P[1]); } } blob(c, x - 2, y - 2, Math.round(s * .35), P[2]); for (const a of [-1.57, -.45, -2.69]) line(c, x, y + 2, x + Math.cos(a) * s * .8, y + 2 + Math.sin(a) * s * .8, P[3], 1); };   // лопатевий зубчастий лист
      const bunch = (x, y, n) => { line(c, x, y - 6, x, y, '#6a8a3a', 1); for (let r = 0; r < n; r++) { const k = Math.max(1, Math.round((n - r) * .62)); for (let i = 0; i < k; i++) { const gx = x + (i - (k - 1) / 2) * 5 + (r % 2), gy = y + r * 4.4; fruit(c, gx, gy, 3, ['#3a1a5a', '#6a3a9a', '#c8b0f0']); } } };   // конічне гроно з восковим нальотом
      bunch(bx - 22, by - 78, 7); bunch(bx - 4, by - 96, 8); bunch(bx + 16, by - 92, 7); bunch(bx + 30, by - 70, 6);
      [[bx - 30, by - 96, 12], [bx - 12, by - 116, 13], [bx + 8, by - 122, 12], [bx + 28, by - 112, 13], [bx + 40, by - 90, 11], [bx - 38, by - 70, 10], [bx + 4, by - 106, 10]].forEach(q => vleaf(...q));
      for (const [tx, ty, d] of [[bx + 40, by - 74, 1], [bx - 40, by - 58, -1], [bx + 10, by - 100, 1]]) for (let i = 0; i < 14; i++) R(c, tx + d * (i * .6 + Math.cos(i * .9) * (3.4 - i * .18)), ty + i * .8 + Math.sin(i * .9) * (3.4 - i * .18), 1, 1, i < 4 ? '#6aa858' : '#a0e090');   // Д5: вусики спіраллю — ними лоза тримається за опору
      return { cv, ox: bx, oy: by }; },
    strawberry() { const [cv, c] = mk(92, 52), by = 40, bees = [], P = ['#1a5a2a', '#2f8a3e', '#5ab858', '#b0f0a0'];
      const plant = (x, s) => { for (const a of [-2.7, -2.1, -1.57, -1.05, -.45]) { const L = 12 * s, ex = x + Math.cos(a) * L, ey = by - 2 + Math.sin(a) * L; line(c, x, by - 2, ex, ey, '#58a858', 1); for (const d of [-.8, 0, .8]) leaf(c, ex, ey, a + d, 7 * s, 6 * s, P, .55, .7); }   // трійчастий зубчастий лист на довгому черешку
        for (const [d, l, col] of [[-1, 11, ['#980e20', '#d82838', '#f64a58', '#ffb8c0']], [1, 9, ['#980e20', '#d82838', '#f64a58', '#ffb8c0']], [1, 14, ['#98a848', '#d0dc80', '#e8f0a8', '#ffffff']]]) { const fx = x + d * l * s, fy = by - 1 + (l % 3), Q = col.length > 3 ? col : [col[0], col[1], col[1], col[2]]; line(c, x, by - 4, fx, fy - 5, '#8ab060', 1);
          [3, 4, 4.4, 4, 3.2, 2.3, 1.4, .6].forEach((w, j) => { const x0 = Math.round(fx - w), n = Math.max(1, Math.round(w * 2)); for (let i = 0; i < n; i++) R(c, x0 + i, fy - 3 + j, 1, 1, i >= n * .7 ? Q[0] : i < n * .3 && j < 5 ? Q[2] : Q[1]); if (j % 2 === 1 && j < 6) for (let i = 1 + ((j >> 1) % 2) * 2; i < n - 1; i += 4) R(c, x0 + i, fy - 3 + j, 1, 1, '#ffe890'); }); R(c, fx - 2, fy - 2, 1, 2, Q[3]);
          R(c, fx - 3, fy - 4, 7, 1, '#2f8a3e'); R(c, fx - 1, fy - 5, 3, 1, '#5ab858'); R(c, fx - 4, fy - 3, 2, 1, '#2f8a3e'); R(c, fx + 3, fy - 3, 2, 1, '#2f8a3e'); R(c, fx, fy - 3, 1, 1, '#5ab858'); }   // ягоди на квітконосах нижче листя, сім'янки зовні
        flower(c, x - 3 * s, by - 13 * s, '#ffffff', '#ffd23a', 2); bees.push([x - 3 * s, by - 13 * s]); };
      plant(22, 1); plant(52, 1.1);
      for (let i = 0; i < 20; i++) R(c, 60 + i, by - 1 - Math.sin(i / 20 * 3.14) * 4, 1, 1, '#c86a5a'); for (const a of [-2.3, -1.57, -.85]) { const ex = 81 + Math.cos(a) * 6, ey = by - 2 + Math.sin(a) * 6; line(c, 81, by - 1, ex, ey, '#58a858', 1); for (const d of [-.8, 0, .8]) leaf(c, ex, ey, a + d, 4, 3.5, P, .55); }   // вус і дочірня розетка на його кінці
      return { cv, ox: 46, oy: by, bees, bee: 'honey' }; },
    blueberry() { const [cv, c] = mk(112, 96), by = 88, P = ['#173f30', '#25704e', '#44a070', '#a0e0c0'], RD = ['#6a2030', '#a83a48', '#d86a70', '#f0a0a0'], CN = ['#4a2a2a', '#7a4a3a', '#a86a50', '#c88a70'];
      const BLU = ['#16245e', '#3450a8', '#8ea4ec'], PNK = ['#8a3a5a', '#c86a8a', '#f0b0c8'], GRN = ['#4a7a4a', '#7ab878', '#d0f0c8'];
      // кущ із кількох прямих пагонів від землі; листя дрібне, овальне, сидить ПО ЧЕРЗІ; ягоди китицями на кінцях торішніх гілочок
      const bushB = (x, h, k) => { [[-15, .7], [-9, .92], [-3, 1], [4, .96], [10, .84], [15, .62]].forEach(([dx, hk], n) => { const H = h * hk * (.92 + hh(n, k) * .16), top = [x + dx * 1.5, by - H], mid = [x + dx * .75, by - H * .55]; limb(c, [[x + dx * .3, by], mid, top], 2, 1, CN);
          let side = n % 2 ? 1 : -1; for (let u = .3; u <= 1.02; u += .12) { const px = u < .55 ? x + dx * (.3 + .45 * u / .55) : mid[0] + (top[0] - mid[0]) * (u - .55) / .45, py = by - H * u; side = -side; leaf(c, px, py, (side > 0 ? -.45 : -2.69) + (hh(n * 9 + k, u * 50) - .5) * .7, 9, 5, hh(n + k * 3, u * 31) < .13 ? RD : P, .5); }
          if (n === 2 - k || n === 4) { for (const o of [-2, 2]) { R(c, top[0] + o, top[1] - 3, 2, 3, '#ffffff'); R(c, top[0] + o, top[1], 2, 1, '#f0b0c8'); } return; }                         // білі квітки-глечики донизу
          const cx0 = top[0] + (dx < 0 ? -3 : 3), cy0 = top[1] + 5; [[0, 0], [-3, 2], [3, 2], [-1, 5], [2, 6], [0, 9]].forEach(([ox, oy], i) => { const col = i === 5 && n % 2 ? GRN : i === 4 && n % 3 === 0 ? PNK : BLU; fruit(c, cx0 + ox, cy0 + oy, 2, col); if (col === BLU) { R(c, cx0 + ox - 1, cy0 + oy - 2, 2, 1, '#c8d4ff'); R(c, cx0 + ox, cy0 + oy + 1, 1, 1, '#0c1640'); } }); }); };   // сизий восковий наліт згори, «коронка» чашечки знизу; достигають не водночас
      bushB(32, 58, 0); bushB(80, 48, 1);                                                                                                                                                 // два кущі різних сортів: самотній кущ родить погано
      return { cv, ox: 56, oy: by }; },

    // ===== сектор 7 · сухий клімат =====
    date() { const [cv, c] = mk(184, 186), bx = 92, by = 180, ty = by - 100, P = ['#28523a', '#3a7850', '#62a070', '#a8d0a0'], PD = ['#1c3e2c', '#2a5a3c', '#467a54', '#6a9a70'];
      for (let i = 0; i < 100; i++) { const w = 14 - i * .03 + (i < 8 ? (8 - i) * .6 : 0), x = bx + Math.sin(i * .02) * 2; R(c, x - w / 2, by - i, w, 1, '#6a4a2e'); R(c, x - w / 2, by - i, 3, 1, '#9a6e46'); R(c, x + w / 2 - 3, by - i, 3, 1, '#3a2616'); const row = i / 5 | 0, ph = i % 5; for (let k = -2; k <= 2; k++) { const px = x + k * 5 + (row % 2) * 2.5; if (Math.abs(px - x) < w / 2 - 2) R(c, px - (2 - ph) * .5, by - i, ph < 2 ? 3 - ph : 1, 1, ph < 2 ? '#3a2616' : '#8a6040'); } }   // стовбур у ромбах: основи старого листя, зрізаного садівником
      for (let j = 0; j < 9; j++) { const w = 9 + Math.sin(j / 8 * 3.14) * 3; R(c, bx - w, ty - 2 + j, w * 2, 1, j % 3 ? '#a87838' : '#7a5226'); R(c, bx - w, ty - 2 + j, 3, 1, '#d0a050'); }                              // «шишка» під кроною — волокнисті піхви листків
      // периста вайя: жорстка вісь дугою, обабіч — вузькі загострені листочки, складені жолобком; нижні вайї старші й провисають
      const fr = (a, L, droop, Q) => { const sg = Math.cos(a) >= 0 ? 1 : -1; let x = bx + sg * 2, y = ty; for (let i = 0; i < L; i++) { const u = i / L, an = a + droop * u * u * sg; x += Math.cos(an); y += Math.sin(an);
          if (i > 7 && i % 3 !== 2) { const sl = 12 * Math.pow(Math.sin(Math.min(1, u * 1.2) * 3.1416), .6) + 3; for (const d of [1, -1]) { const pa = an + d * (.95 - u * .35); for (let j = 1; j < sl; j++) R(c, x + Math.cos(pa) * j, y + Math.sin(pa) * j + j * j * .012, 1.5, 1.3, j > sl * .7 ? Q[3] : (i % 2 ? (Math.sin(pa) < 0 ? Q[2] : Q[1]) : (Math.sin(pa) < 0 ? Q[1] : Q[0]))); } }
          R(c, x, y, 2, 1.6, '#c8c078'); } };
      [[-3.3, 56, 1.0], [.16, 56, 1.0], [-2.75, 62, 1.15], [-.4, 62, 1.15]].forEach(q => fr(...q, PD));
      // грона на яскравих жовтогарячих плодоніжках: від жовтих (халаль) до бурштинових і темних зрілих (тамр)
      [[-1, ['#b88a10', '#f0c838', '#fff0a0']], [1, ['#a85a10', '#e89028', '#ffd090']], [-.25, ['#4a2410', '#8a4a20', '#d08a50']]].forEach(([d, col], n) => { let x = bx + d * 4, y = ty + 3; for (let i = 0; i < 22; i++) { x += d * (1 - i / 30); y += i < 6 ? -.3 : i / 16; R(c, x, y, 2, 2, '#f0a030'); }
        for (let k = -3; k <= 3; k++) { const sx = x + k * 2.6, L = 20 - Math.abs(k) * 2 + n * 2; for (let i = 0; i < L; i++) { const px = sx + k * i * .09, py = y + i; R(c, px, py, 1, 1, '#e8a030'); if (i > 3 && (i + k * 2) % 4 === 0) { R(c, px - 1, py, 3, 4, col[0]); R(c, px - 1, py, 2, 3, col[1]); R(c, px - 1, py, 1, 1, col[2]); } } } });
      [[-2.28, 64, .85], [-.86, 64, .85], [-1.95, 60, .5], [-1.2, 60, .5], [-1.6, 52, .12]].forEach(q => fr(...q, P));
      return { cv, ox: bx, oy: by }; },
    fig() { const [cv, c] = mk(120, 112), bx = 60, by = 106, P = ['#1a4a2a', '#2a7240', '#4a9e5a', '#a8e0a0'];
      limb(c, [[bx - 4, by], [bx - 8, by - 26], [bx - 26, by - 52], [bx - 36, by - 70]], 7, 2, ['#6a6a78', '#9a9aa8', '#c4c4d0', '#e0e0ea']); limb(c, [[bx + 3, by], [bx + 6, by - 30], [bx + 24, by - 54], [bx + 38, by - 66]], 6, 2, ['#6a6a78', '#9a9aa8', '#c4c4d0', '#e0e0ea']); limb(c, [[bx - 1, by - 22], [bx, by - 60], [bx + 4, by - 82]], 4, 2, ['#6a6a78', '#9a9aa8', '#c4c4d0', '#e0e0ea']);   // гладка сіра кора, розлога крона з кількох стовбурів
      const fl = (x, y, s) => { blob(c, x, y + 2, Math.round(s * .5), P[1]); for (const [a, l] of [[-1.57, 1], [-.75, .9], [-2.39, .9], [.1, .7], [3.04, .7]]) { const ex = Math.cos(a), ey = Math.sin(a); for (let i = 0; i < s * l; i++) { const u = i / (s * l), hw = s * .2 * (u < .6 ? .7 + u * .7 : 1.12 * (1 - u) * 2.5); for (let j = -hw; j <= hw; j++) R(c, x + ex * i - ey * j, y + ey * i + ex * j, 1.6, 1.6, ey < -.5 || j * ex > 0 ? P[2] : P[1]); } line(c, x, y, x + ex * s * l * .85, y + ey * s * l * .85, P[3], 1); } };   // велике листя з трьох — п'яти «пальців»
      for (const [x, y] of [[bx - 22, by - 44], [bx - 30, by - 58], [bx + 20, by - 48], [bx + 30, by - 58], [bx + 2, by - 66], [bx - 12, by - 34]]) { fruit(c, x, y, 4, x % 2 ? ['#4a2a5a', '#7a4a8a', '#c8a0d8'] : ['#4a7a3a', '#7ab060', '#c8f0a8']); R(c, x - 1, y - 6, 2, 3, '#4a7a3a'); R(c, x - 2, y + 3, 4, 2, x % 2 ? '#4a2a5a' : '#4a7a3a'); }   // фіги сидять у пазухах листків: зелені й стиглі фіолетові
      [[bx - 38, by - 76, 15], [bx - 20, by - 66, 14], [bx - 44, by - 56, 12], [bx + 40, by - 72, 15], [bx + 22, by - 64, 14], [bx + 46, by - 52, 12], [bx + 4, by - 90, 15], [bx - 10, by - 80, 12], [bx + 16, by - 82, 12], [bx - 28, by - 86, 11], [bx + 30, by - 86, 11]].forEach(q => fl(...q));
      return { cv, ox: bx, oy: by }; },
    pomegranate() { const [cv, c] = mk(112, 112), bx = 56, by = 106, bees = [], P = ['#1a5230', '#2f7e44', '#58ac60', '#b0ec9c'];
      limb(c, [[bx - 3, by], [bx - 6, by - 30], [bx - 24, by - 56], [bx - 32, by - 74]], 5, 2); limb(c, [[bx + 2, by], [bx + 8, by - 32], [bx + 22, by - 58], [bx + 34, by - 72]], 5, 2); limb(c, [[bx, by - 26], [bx + 2, by - 64], [bx - 2, by - 86]], 3, 1.5); limb(c, [[bx - 6, by - 30], [bx - 30, by - 40]], 2, 1); limb(c, [[bx + 8, by - 32], [bx + 34, by - 44]], 2, 1);
      for (let n = 0; n < 90; n++) { const a = hh(n, 5) * 6.283, d = Math.sqrt(hh(n, 8)) * 38, x = bx + Math.cos(a) * d, y = by - 62 + Math.sin(a) * d * .72; leaf(c, x, y, a + (hh(n, 2) - .5), 8, 3.5, n % 7 === 0 ? ['#7a3a20', '#b86a38', '#e09a60', '#f8c890'] : P, .5); if (n % 9 === 0) R(c, x + 2, y - 1, 2, 1, '#e0ffd0'); }   // дрібне вузьке блискуче листя; молоді пагони мідні
      for (const [x, y] of [[bx - 26, by - 46], [bx + 24, by - 50], [bx - 6, by - 72], [bx + 12, by - 34], [bx - 34, by - 68]]) { line(c, x, y - 10, x, y - 6, '#5a3a26', 1); fruit(c, x, y, 6, ['#8a1420', '#d83038', '#ff9a90']); R(c, x - 2, y + 5, 5, 3, '#a81c28'); R(c, x - 3, y + 7, 2, 2, '#d83038'); R(c, x + 2, y + 7, 2, 2, '#d83038'); }   // плід зі шкірястою шкіркою й «короною» з чашолистків
      for (const [x, y] of [[bx + 32, by - 66], [bx - 16, by - 86], [bx + 6, by - 56], [bx - 38, by - 52]]) { R(c, x - 2, y - 2, 5, 5, '#f04a20'); R(c, x - 3, y + 2, 7, 3, '#ff7a30'); R(c, x - 1, y - 4, 3, 3, '#c82a18'); R(c, x, y + 1, 1, 2, '#ffd23a'); bees.push([x, y]); }   // оранжево-червоні квітки-дзвоники
      return { cv, ox: bx, oy: by, bees, bee: 'honey' }; },

    // ===== сектор 8 · тропіки =====
    banana() { const [cv, c] = mk(176, 182), bx = 88, by = 176, P = ['#14502a', '#237a3c', '#3fa052', '#8ad880'], U = ['#0e3a22', '#185a30', '#2a7a40', '#5aa860'], ty = by - 86;
      for (let i = 0; i < 86; i++) { const w = 16 - i * .07, x = bx + Math.sin(i * .03) * 2; R(c, x - w / 2, by - i, w, 1, i % 14 < 2 ? '#5a6a3a' : '#7a9a4a'); R(c, x - w / 2, by - i, 4, 1, '#a8c868'); R(c, x + w / 2 - 4, by - i, 4, 1, '#4a5a2a'); if (i % 14 === 7) R(c, x - w / 2 + 3, by - i, w - 6, 1, '#8a6a3a'); }   // несправжнє стебло — туго згорнуті піхви листків
      // лист-весло: черешок, широка пластинка з товстою світлою жилкою й бічними жилками впоперек; старе листя провисає, і вітер рве його до жилки на смуги
      const pad = (a, L, W, droop, tears) => { const sg = Math.cos(a) >= 0 ? 1 : -1; let x = bx + sg * 3, y = ty; for (let i = 0; i < 12; i++) { x += Math.cos(a); y += Math.sin(a); R(c, x - 1, y - 1, 3, 3, '#9ab858'); R(c, x - 1, y - 1, 3, 1, '#c8e890'); }
        for (let i = 0; i < L; i++) { const u = i / L, an = a + droop * u * u * sg, hw = W * Math.pow(Math.min(1, u / .14), .6) * (u > .84 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - .84) / .16, 2))) : 1); x += Math.cos(an); y += Math.sin(an); const nx = -Math.sin(an), ny = Math.cos(an), down = Math.sin(an) > .35, Q = down ? U : P, tear = tears && tears.some(t => Math.abs(i - t * L) < 1.6);
          for (let j = -Math.round(hw); j <= Math.round(hw); j++) { if (tear && Math.abs(j) > 2 && (j > 0) === (Math.round(u * 37) % 2 === 0)) continue; const lit = j * ny < 0 || (Math.abs(ny) < .3 && j * nx * sg < 0); R(c, x + nx * j, y + ny * j, 1.8, 1.8, Math.abs(j) >= Math.round(hw) ? Q[0] : i % 5 === 0 ? (lit ? Q[1] : Q[0]) : lit ? Q[2] : Q[1]); }
          R(c, x - 1, y - 1, 2, 2, down ? '#a8c878' : '#d8f0a0'); } };
      pad(-2.98, 58, 11, 1.25, [.4, .62, .8]); pad(-.16, 58, 11, 1.25, [.5, .74]);                                  // найстаріше листя — низько й порване
      pad(-2.42, 70, 12, .95, [.58, .8]); pad(-.72, 70, 12, .95, [.68]);
      pad(-1.92, 66, 11, .35); pad(-1.2, 62, 11, .4, [.85]);                                                       // молоде — майже прямовисне, ціле
      for (let i = 0; i < 44; i++) { const w = 1.2 + 2.4 * Math.sin(Math.min(1, i / 40) * 3.1416), x = bx + 1 + i * .06; R(c, x - w, ty - 4 - i, w * 2, 1, '#6ac860'); R(c, x - w, ty - 4 - i, Math.max(1, w * .7), 1, '#a8f090'); if (i % 6 === 3) R(c, x - w, ty - 4 - i, w * 2, 1, '#3a9048'); }   // «сигара»: новий лист виходить із серцевини згорнутим у трубку
      let sx = bx + 5, sy = by - 84; for (let i = 0; i < 40; i++) { sx += .55; sy += i < 10 ? -.2 : 1; R(c, sx, sy, 3, 2, '#7a9a4a'); if (i > 12 && i < 34 && i % 7 === 0) for (let k = 0; k < 5; k++) { const fx = sx - 8 + k * 4, fy = sy; for (let j = 0; j < 9; j++) R(c, fx - j * .25 + (k - 2) * j * .08, fy - j, 3, 1, i > 26 ? '#9ac848' : '#e8d040'); R(c, fx - 2, fy - 9, 2, 2, '#4a3a1a'); R(c, fx, fy - 6, 1, 4, i > 26 ? '#d0f090' : '#fff4a0'); } }   // одне гроно: «руки» бананів загинаються вгору
      for (let j = 0; j < 12; j++) { const w = 5 * Math.sin((j + 1) / 13 * 3.14) + 1; R(c, sx - w + 1, sy + 2 + j, w * 2, 1, '#6a2a5a'); R(c, sx - w + 1, sy + 2 + j, 2, 1, '#a04a8a'); }                                                         // фіолетова «квітка» на кінці осі
      for (let i = 0; i < 26; i++) { R(c, bx - 24 + Math.sin(i * .1) * 1.5, by - i, 5 - i * .08, 1, '#7a9a4a'); } leaf(c, bx - 23, by - 26, -1.9, 24, 10, P, .5); leaf(c, bx - 23, by - 26, -1.2, 20, 9, P, .5);                                 // паросток збоку — він змінить материнську рослину після плодоношення
      return { cv, ox: bx, oy: by }; },
    cacao() { const [cv, c] = mk(112, 116), bx = 56, by = 110, P = ['#143a24', '#1f6238', '#3a9050', '#90d890'];
      limb(c, [[bx, by], [bx - 1, by - 46], [bx + 1, by - 60]], 9, 6); limb(c, [[bx, by - 54], [bx - 28, by - 72], [bx - 40, by - 76]], 5, 2); limb(c, [[bx, by - 56], [bx + 26, by - 74], [bx + 40, by - 74]], 5, 2); limb(c, [[bx, by - 58], [bx - 4, by - 86]], 4, 2);
      const lf = (x, y, a, young) => leaf(c, x, y, a, 20, 8, young ? ['#7a2a30', '#b04a48', '#e07a6a', '#f8b8a0'] : P, .45);                                                                                  // довге звисле листя; молодий приріст червонуватий
      [[bx - 40, by - 76, 2.3], [bx - 40, by - 76, 1.5], [bx - 28, by - 72, 1.9], [bx - 20, by - 68, 1.2], [bx + 40, by - 74, .8], [bx + 40, by - 74, 1.6], [bx + 26, by - 74, 1.2], [bx + 16, by - 68, 1.9], [bx - 4, by - 86, 2.6], [bx - 4, by - 86, .5], [bx - 4, by - 86, 1.57], [bx - 34, by - 74, -2.6], [bx + 34, by - 74, -.5], [bx - 4, by - 88, -1.57]].forEach(([x, y, a], n) => lf(x, y, a, n === 10 || n === 13));
      const pod = (x, y, col, d) => { R(c, x - d * 3, y - 1, 4, 2, '#3a2416'); for (let j = 0; j < 17; j++) { const w = 4.5 * Math.sin((j + 1.5) / 19 * 3.1416) + .8; R(c, x - w, y + j, w * 2, 1, col[0]); R(c, x - w, y + j, Math.max(1, w * .8), 1, col[1]); R(c, x, y + j, 1, 1, col[0]); } R(c, x - 3, y + 3, 1, 9, col[2]); R(c, x, y + 17, 1, 2, col[0]); };   // ребристий плід на короткій ніжці — прямо на корі
      pod(bx - 8, by - 44, ['#b86a10', '#f0a828', '#ffe090'], -1); pod(bx + 8, by - 34, ['#7a1a2a', '#b83a48', '#f09a98'], 1); pod(bx - 7, by - 22, ['#4a7a2a', '#7ab048', '#c8f098'], -1); pod(bx - 22, by - 66, ['#b86a10', '#f0a828', '#ffe090'], -1); pod(bx + 20, by - 68, ['#7a1a2a', '#b83a48', '#f09a98'], 1);
      for (const [x, y] of [[bx + 5, by - 50], [bx - 5, by - 14], [bx + 5, by - 12]]) { R(c, x, y, 2, 2, '#ffe8f0'); R(c, x, y + 2, 1, 1, '#f0a0b8'); }                                                           // дрібні квітки теж на стовбурі
      return { cv, ox: bx, oy: by, bees: [[bx + 6, by - 49], [bx - 4, by - 13]], bee: 'midge' }; },
    coffee() { const [cv, c] = mk(128, 118), bx = 64, by = 112, P = ['#0b3320', '#145a30', '#2a8a48', '#9ae8a0'], PD = ['#082818', '#0f4826', '#1f6e3a', '#5ab070'];
      limb(c, [[bx, by], [bx - 1, by - 42], [bx + 1, by - 86]], 4, 2);                                                 // один прямий стовбурець
      const RED = ['#8a1420', '#e02838', '#ff9a98'], GRN = ['#2a6a2a', '#5aa048', '#b8e8a0'], YEL = ['#b8901a', '#f0c838', '#fff0a0'];
      // бічні гілки ростуть супротивними парами майже горизонтально й провисають під вагою ягід; листя теж супротивне — пара в кожному вузлі
      [[14, 30, .011], [25, 39, .009], [37, 43, .007], [49, 40, .004], [60, 33, .002], [70, 24, -.002], [78, 14, -.006]].forEach(([h, len, dr], k) => { for (const d of [-1, 1]) { const L = len * (.84 + hh(k, d + 5) * .3), y0 = by - h, at = u => [bx + d * L * u, y0 + dr * L * L * u * u - 2.5 * Math.sin(u * 3.1416)];
          for (let i = 0; i <= L; i++) { const [x, y] = at(i / L); R(c, x, y, 2, 1.6, i < L * .5 ? '#5a4226' : '#4a7a3a'); }
          [.27, .5, .73, .96].forEach((u, n) => { if (u * L < 7) return; const [px, py] = at(u), j1 = (hh(k * 7 + n, d) - .5) * .5, j2 = (hh(k * 5 + n, d + 2) - .5) * .5;
            leaf(c, px, py + 1, (d > 0 ? .85 : 2.29) + j2, 15, 7, PD, .42);                                              // нижній лист пари — у тіні
            const load = k < 5 && (k + n) % 3 !== 0, bloom = k === 5 && n < 3;
            if (load) for (let i = 0; i < 5; i++) fruit(c, px - 4 + i * 2 + (i % 2), py + 3 + (i % 2) * 2, 2, hh(k * 3 + n, i + d) < (k < 2 ? .6 : k < 4 ? .25 : .05) ? RED : hh(k + n, i) < .07 ? YEL : GRN);   // кістянки щільними купками в пазухах; достигають нерівномірно — знизу вже червоні, вгорі зелені
            if (bloom) for (const o of [-3, 2]) flower(c, px + o, py + 2, '#ffffff', '#f8f0c0', 2);                     // білі зірчасті квітки, схожі на жасмин
            leaf(c, px, py, (d > 0 ? -.55 : -2.59) + j1, 16, 7.5, P, .42); R(c, px + d * 4, py - 4, 3, 1, '#d8ffe0'); });   // верхній лист — блискучий, із хвилястим краєм
        } });
      for (const [h, a] of [[22, 1.9], [34, 1.2], [46, 1.85], [57, 1.3], [67, 1.7]]) { leaf(c, bx, by - h, a, 13, 7, P, .42); R(c, bx - 1, by - h + 3, 1, 5, '#9ae8a0'); }   // листя з ближнього боку прикриває стовбурець
      leaf(c, bx + 1, by - 86, -2.0, 12, 5.5, P, .45); leaf(c, bx + 1, by - 86, -1.15, 12, 5.5, P, .45); R(c, bx, by - 90, 2, 4, '#9ae8a0');
      return { cv, ox: bx, oy: by, bees: [[bx - 20, by - 68], [bx + 18, by - 68], [bx + 10, by - 69]], bee: 'honey' }; },
  });

  /** Злаки (пшениця, ячмінь): кущ соломин із вузькими листками; ear(c, x, y, кут) малює колос, nod — наскільки хилиться соломина. */
  function cereal(P, ear, nod) {
    const [cv, c] = mk(112, 104), bx = 56, by = 98;
    for (let n = 0; n < 13; n++) { const a = -1.57 + (n - 6) * .075 + (hh(n, 3) - .5) * .05, L = 54 + hh(n, 5) * 16; let x = bx + (n - 6) * 1.6, y = by, an = a; for (let i = 0; i < L; i++) { an = a + (i / L) * (i / L) * nod * (n < 6 ? -1 : 1); x += Math.cos(an); y += Math.sin(an); R(c, x, y, i < L * .5 ? 1.6 : 1, 1.2, P[(n + (i > L * .6)) % 2 + (i > L * .85 ? 1 : 0)]); if (i === Math.round(L * .45)) R(c, x - 1, y, 3, 1, P[0]); }
      ear(c, x, y, an);
      if (n % 2) { let lx = bx + (n - 6) * 1.6 + Math.cos(a) * 18, ly = by + Math.sin(a) * 18; for (let i = 0; i < 20; i++) { const la = a + (n < 6 ? -1 : 1) * (.5 + i * .07); lx += Math.cos(la); ly += Math.sin(la); R(c, lx, ly, 2, 1, i % 5 ? '#4a9a48' : '#7ac870'); } } }   // вузький лист відходить від вузла соломини
    return { cv, ox: bx, oy: by };
  }
  /** Зерняткові (яблуня, груша): щеплене деревце з відкритою кроною; на правій гілці — другий сорт із міткою. shape 0 кругла крона, 1 пірамідальна. */
  function pome(P, cols, shape) {
    const [cv, c] = mk(140, 164), bx = 70, by = 158, bees = [], pear = shape === 1;
    limb(c, [[bx, by], [bx - 1, by - 30], [bx + 1, by - 66]], 10, 6); R(c, bx - 7, by - 16, 14, 4, BR[0]); R(c, bx - 7, by - 17, 14, 2, BR[3]);                                                                    // потовщення на стовбурі — місце щеплення на підщепу
    const lim = pear ? [[[bx, by - 56], [bx - 20, by - 82], [bx - 24, by - 108]], [[bx, by - 60], [bx + 20, by - 84], [bx + 24, by - 106]], [[bx + 1, by - 64], [bx, by - 100], [bx, by - 132]]] : [[[bx, by - 52], [bx - 28, by - 72], [bx - 44, by - 90]], [[bx, by - 56], [bx + 28, by - 74], [bx + 44, by - 88]], [[bx + 1, by - 64], [bx - 4, by - 96], [bx - 2, by - 116]], [[bx, by - 60], [bx + 16, by - 96]]];
    lim.forEach(l => limb(c, l, 5, 2));
    const cl = pear ? [[bx - 24, by - 100, 16], [bx + 24, by - 98, 16], [bx, by - 122, 16], [bx - 14, by - 80, 15], [bx + 14, by - 82, 15], [bx, by - 142, 11], [bx - 6, by - 104, 15], [bx + 8, by - 110, 14]] : [[bx - 44, by - 94, 18], [bx + 44, by - 92, 18], [bx - 4, by - 122, 19], [bx - 24, by - 108, 18], [bx + 24, by - 108, 18], [bx - 30, by - 78, 14], [bx + 30, by - 78, 14], [bx, by - 96, 17], [bx + 14, by - 128, 13], [bx - 20, by - 128, 13]];
    cl.forEach(([x, y, r], n) => clump(c, x, y, r, P, n + shape * 9));
    const fr = (x, y, col) => { line(c, x, y - 8, x + 1, y - 3, BR[1], 1); leaf(c, x + 1, y - 7, -.5, 6, 4, P, .5);                                                                                         // Д5: плід з об'ємом — на плодоніжці, з листком при ній
      if (pear) { ball(c, x, y - 1, 2.8, 3.6, col); ball(c, x, y + 3, 4.6, 4.6, col); R(c, x - 1, y + 7, 2, 1, BR[0]); R(c, x + 1, y + 1, 1, 1, col[0]); R(c, x - 3, y + 5, 1, 1, col[0]); }                         // груша: шийка й черевце, сочевички, суха чашечка знизу
      else { ball(c, x, y, 5.2, 4.8, col); R(c, x - 1, y - 5, 3, 1, col[0]); R(c, x, y - 4, 1, 1, col[0]); R(c, x - 1, y + 4, 2, 1, BR[0]); for (const [dx, dy] of [[2, -2], [3, 1], [-1, 2]]) R(c, x + dx, y + dy, 1, 1, col[2]); } };   // яблуко: ямка біля плодоніжки, штрихи рум'янцю, чашечка
    cl.forEach(([x, y, r], n) => { const second = x > bx + 10 && y > by - 104; for (let k = 0; k < (r > 14 ? 2 : 1); k++) fr(x + (k ? 8 : -7) + (n % 3) * 2, y + r * .45 + k * 3, cols[second ? 1 : 0]); });                           // плоди висять під гілками; праворуч унизу — гілка другого сорту
    R(c, bx + 26, by - 70, 7, 5, '#120f2c'); R(c, bx + 26, by - 70, 7, 1, '#3be8ff'); R(c, bx + 28, by - 68, 3, 1, '#8aeaff'); line(c, bx + 29, by - 74, bx + 29, by - 70, '#aab4d8', 1);                                        // мітка щепленої гілки
    return { cv, ox: bx, oy: by, bees, bee: 'honey' };
  }
})();
