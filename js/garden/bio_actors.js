/* ============================================================================
 * garden/bio_actors.js — БІОСФЕРА: ТІ, ХТО ХОДИТЬ СВІТОМ (NX.bioActors) — хода стежками для Nexi й для будь-кого
 * ----------------------------------------------------------------------------
 * ЕТАП B (власник 25.12): «один тап — це переміщення Nexi»; «наші герої в майбутньому теж будуть бачити та ходити цим
 * садом» — тому хода написана НЕ для Nexi, а для «будь-кого»: Actor — це точка у світі, шлях і спосіб себе намалювати.
 * Nexi — перший такий персонаж; герої згодом додадуться одним рядком (add) зі своїм малюнком, без змін у саду.
 *   Actor                 — { x, y (одиниці світу), dir ±1, back (іде від нас — видно спину), moving }.
 *     goTo(x, y)          — прокласти шлях стежками (NX.bio.route: персонаж завширшки 2 клітинки, сходи й мости) і піти;
 *                           повертає false, якщо туди не дійти. Довгий шлях — бігом.
 *     update(dt)          — крок уздовж шляху; lift() — на скільки піднятий над землею (дуга Місячного мосту).
 *                           У ліфті між терасами (клітинка STAIRS; з 29.12 — голографічний ліфт замість ескалатора) персонаж не йде, а ЇДЕ: стоїть, і його везе зі швидкістю ESC
 *                           (riding, down — щоб сцена знала, куди крутити сходинки). Власник 27.12.
 *     draw(c, t)          — намалювати себе в растрі світу (ноги в точці x, y), з тінню.
 *   nexi()                — створити Nexi: малюється ТИМ САМИМ спрайтом, що в кімнаті (actors/nexi/sprite.js: renderBot,
 *                           poseFor; скін — NX.nexi.look), тож вигляд і скін ті самі; файли чату «Nexi» не змінено.
 *                           Масштаб — 1 піксель спрайта = 1 одиниця світу (чіткі пікселі; зріст ≈ 3,5 клітинки).
 *   Вільний час: довго без тапів — Nexi сам обходить експонати й зупиняється перед ними (він тут господар і ботанік).
 * Сцена (garden/bio_scene.js) сортує персонажів за глибиною разом із високими предметами.
 * ========================================================================== */
NX.bioActors = (() => {
  const B = NX.bio, T = B.T, list = [], ESC = 22;   /* ескалатор везе неквапно, повільніше за ходу (власник 28.12: «не такий швидкий») */
  class Actor {
    constructor(o) { Object.assign(this, { x: 0, y: 0, dir: 1, back: false, moving: false, path: null, seg: 0, speed: 0, idle: 0, look: 0, id: 'actor' }, o); }
    /** Піти стежками до точки (x, y) в одиницях світу. */
    goTo(x, y) {
      const p = B.route(this.x / T, this.y / T, x / T, y / T); if (!p || p.length < 2) return false;
      let len = 0; for (let n = 1; n < p.length; n++) len += Math.hypot(p[n][0] - p[n - 1][0], p[n][1] - p[n - 1][1]);
      this.path = p.map(q => [q[0] * T, q[1] * T]); this.path[0] = [this.x, this.y]; this.seg = 1; this.run = len * T > NX.cfg.RUN_FROM; this.speed = this.run ? NX.cfg.RUN_SPEED : NX.cfg.WALK_SPEED; this.moving = true; this.idle = 0; this.look = 0; return true;
    }
    /** Куди він іде зараз (кінець шляху) — або null. */
    target() { return this.path ? this.path[this.path.length - 1] : null; }
    update(dt) {
      if (!this.path) { this.moving = false; this.riding = false; this.idle += dt; return; }
      this.riding = B.at(Math.floor(this.x / T), Math.floor(this.y / T)) === B.K.STAIRS;
      let step = (this.riding ? ESC : this.speed) * dt;
      while (step > 0 && this.path) { const q = this.path[this.seg], dx = q[0] - this.x, dy = q[1] - this.y, d = Math.hypot(dx, dy);
        if (d > .01) { if (Math.abs(dx) > .5) this.dir = dx > 0 ? 1 : -1; this.back = dy < -Math.abs(dx) * .7; this.down = dy > 0; }
        if (d <= step) { this.x = q[0]; this.y = q[1]; step -= d; if (++this.seg >= this.path.length) { this.path = null; this.moving = false; this.back = false; if (this.arrive) this.arrive(this); } }
        else { this.x += dx / d * step; this.y += dy / d * step; step = 0; } }
    }
    /** На скільки одиниць персонаж піднятий над своєю точкою (він на дузі Місячного мосту). */
    lift() { const c = Math.floor(this.x / T), r = Math.floor(this.y / T); if (B.at(c, r) !== B.K.BRIDGE) return 0; const s = B.strokes[B.tagAt(c, r) - 1]; return s && s.bridge === 2 ? NX.bioArt.rise(this.x) : 0; }
  }
  /** Nexi для Біосфери: той самий спрайт і скін, що в кімнаті. */
  function nexi(x, y) {
    const cv = document.createElement('canvas'), S = NX.bioArt.S;
    const a = new Actor({ id: 'nexi', x, y, hero: true,
      draw(c, t) {
        const mv = this.moving && !this.riding, p = poseFor(mv ? (this.run ? 'run' : 'walk') : 'stand', t, mv); if (this.back || (!this.moving && t < this.look)) p.back = 1;
        p.antX = mv ? -this.dir * 1.5 : Math.sin(t * 2) * .6; p.antY = 0; p.vel = mv ? this.dir * (this.run ? .9 : .4) : 0; p.thrust = 0;
        renderBot(NX.nexi.look, p, t, cv);
        const X = Math.round(this.x * S), Y = Math.round((this.y - this.lift()) * S - (this.hop || 0)) /* hop — на скільки пікселів піднятий разом з острівцем-ліфтом */, w = SW * S, h = SH * S;
        c.save(); c.globalAlpha = .45; c.fillStyle = '#000'; c.beginPath(); c.ellipse(X, Y + 2, 20, 5, 0, 0, 7); c.fill(); c.globalAlpha = 1; c.imageSmoothingEnabled = false;
        c.translate(X, Y); c.scale(this.dir < 0 ? -1 : 1, 1); c.drawImage(cv, -w / 2, -FOOT * S, w, h); c.restore();
      },
      /** Портрет для кнопки «до Nexi». */
      face() { return cv; } });
    return a;
  }
  /** Вільний час: довго без команд — підійти до випадкового експоната й постояти перед ним спиною до нас. */
  function life(a, t) {
    if (a.moving || a.idle < (a.wait || 14)) return; const st = B.stops.filter(s => s.kind === 'bed' || s.kind === 'view'), s = st[Math.floor(Math.random() * st.length)];
    a.wait = 12 + Math.random() * 10; a.auto = true; if (a.goTo((s.c + .5) * T, (s.r + .5) * T)) { a.run = false; a.speed = NX.cfg.WALK_SPEED; a.arrive = q => { if (s.kind === 'bed') q.look = NX.time + 3.5; q.arrive = null; }; } else a.idle = 0;
  }
  return { Actor, list, nexi, life, ESC, add(a) { list.push(a); return a; }, clear() { list.length = 0; } };
})();
