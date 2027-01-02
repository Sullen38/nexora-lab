/* ============================================================================
 * garden/bio_sim.js — БІОСФЕРА: ПРОСТА МОДЕЛЬ ЖИТТЯ САДУ (NX.bioSim) — доба секторів, клімат, полив, показники техніки
 * ----------------------------------------------------------------------------
 * Власник (25.12): «у всього має бути опис, що як працює… температури, процеси»; показники в картках — НЕ випадкові
 * числа, а з простої моделі, і те, що вона рахує, ВИДНО в саду: лампи сектора гаснуть — у секторі ніч, температура
 * повільно сповзає, бджоли повертаються у вулик.
 *   DAY                — доба саду в секундах (сонця немає: «день» — це коли горять лампи сектора).
 *   HOURS              — скільки годин на добу світять лампи кожного сектора (своя тривалість дня; фази зсунуті, тож
 *                        у різних секторах день і ніч не збігаються).
 *   lit(id, t)         — чи зараз день у секторі; hour(id, t) — година його доби.
 *   watering(id, t)    — чи сектор зараз поливається (сектори по черзі; під куполами — туман, без крапель).
 *   step(dt, t)        — крок моделі: температура й вологість повітря тягнуться до цілі з запізненням, ґрунт
 *                        зволожується поливом і поволі сохне.
 *   state(id)          — { T °C, H %, soil %, day 0…1 (плавно: 1 — лампи горять) } сектора зараз; вода: потік
 *                        магістралі росте під час поливу, рівень резервуара тоді падає й потім відновлюється.
 *   mush               — мікроклімат грибного купола (02.01, «комунікації»): усе вмикається САМЕ, за числами, як у справжній
 *                        грибній камері. Туман: вологість поволі падає, нижче 88 % форсунки вмикаються й женуть її до 94 %.
 *                        Витяжка: гриби видихають CO₂, він росте; понад 900 ppm вентилятор провітрює до 600 (і трохи сушить).
 *                        Холод енокі: компресор тримає 6–8 °C біля пляшок. Купіль шиїтаке: холодна вода ~11 °C, колода в ній добу.
 *                        { co2 ppm, fog, fogK 0…1 (плавно), vent, fan 0…1, cold °C, cool, bath °C } — це ж малює сцена.
 *   read(kind, o, t)   — рядки показників для картки: [[ключ підпису, готовий текст], …] (тексти — js/i18n,
 *                        garden.bio.tech.read.*).
 * ========================================================================== */
NX.bioSim = (() => {
  const B = NX.bio, DAY = 240, HOURS = { mush: 2, roots: 12, grain: 14, greens: 12, fruitveg: 16, orchard: 14, dry: 13, tropic: 12 }, st = {};
  const ph = (id, t) => ((t / DAY + B.sector(id).n * .04) % 1 + 1) % 1;
  const lit = (id, t) => ph(id, t) < HOURS[id] / 24, hour = (id, t) => Math.floor(ph(id, t) * 24);
  const domed = id => B.domes.some(d => d.sec === id);
  const watering = (id, t) => { const g = B.secGeo[Math.floor(t / 26) % B.secGeo.length]; return g.sec === id && (t % 26) / 26 < .27; };
  for (const s of B.SECTORS) st[s.id] = { T: s.t, H: s.h, soil: 62, day: 1 };
  const sys = { level: 78, flow: 12 };
  const wetNow = t => B.secGeo[Math.floor(t / 26) % B.secGeo.length].sec;
  function step(dt, t) {
    for (const s of B.SECTORS) { const q = st[s.id], on = lit(s.id, t), tT = on ? s.t : s.t - (s.id === 'dry' ? 9 : s.id === 'mush' ? 1 : 4), tH = Math.min(98, on ? s.h : s.h + 7), a = 1 - Math.exp(-dt / 22);
      q.T += (tT - q.T) * a; if (s.id !== 'mush') q.H += (tH - q.H) * a; q.day += ((on ? 1 : 0) - q.day) * (1 - Math.exp(-dt / 2.5)); q.soil = watering(s.id, t) ? Math.min(88, q.soil + dt * 9) : Math.max(38, q.soil - dt * .22); }
    stepMush(dt, t);
    const w = watering(wetNow(t), t);
    sys.flow += ((w ? 38 : 12) - sys.flow) * (1 - Math.exp(-dt / 1.5)); sys.level = w ? Math.max(40, sys.level - dt * 1.1) : Math.min(96, sys.level + dt * .42);
  }
  const mush = { co2: 640, fog: false, fogK: 0, vent: false, fan: .18, cold: 7, cool: false, bath: 11 };
  function stepMush(dt, t) { const q = st.mush, m = mush, ease = k => 1 - Math.exp(-dt / k); dt = Math.min(dt, .5);
    if (q.H < 88) m.fog = true; else if (q.H > 94) m.fog = false;
    q.H = Math.max(80, Math.min(97, q.H + (m.fog ? 1.3 : -.22 - (m.vent ? .25 : 0)) * dt)); m.fogK += ((m.fog ? 1 : 0) - m.fogK) * ease(.8);
    if (m.co2 > 900) m.vent = true; else if (m.co2 < 600) m.vent = false;
    m.co2 = Math.max(450, Math.min(1100, m.co2 + (m.vent ? -38 : 5.5) * dt)); m.fan += ((m.vent ? 1 : .18) - m.fan) * ease(1.2);
    if (m.cold > 8) m.cool = true; else if (m.cold < 6) m.cool = false;
    m.cold += (m.cool ? -.12 : .05) * dt; m.bath = 11 + .4 * Math.sin(t / 37); }
  const T = (k, v) => NX.t('garden.bio.tech.read.' + k, v), n1 = v => NX.num(v, 1), n0 = v => String(Math.round(v));
  function read(kind, o, t) {
    const s = o && o.sec ? st[o.sec] : null, id = o && o.sec;
    if (kind === 'growlamp') return [['light', lit(id, t) ? T('on', { h: HOURS[id] }) : T('off')], ['hour', T('hourV', { h: hour(id, t) })], ['temp', T('c', { v: n1(s.T) })]];
    if (kind === 'console') return [['temp', T('c', { v: n1(s.T) })], ['hum', T('pct', { v: n0(s.H) })], ['soil', T('pct', { v: n0(s.soil) }) + ((id === 'mush' ? mush.fog : watering(id, t)) ? ' · ' + T(domed(id) ? 'mist' : 'water') : '')]];
    if (kind === 'fogger') return [['hum', T('pct', { v: n0(st.mush.H) })], ['status', T(mush.fog ? 'fogOn' : 'fogWait')]];
    if (kind === 'mvent') return [['co2', T('ppm', { v: n0(mush.co2) })], ['fan', T(mush.vent ? 'fanOn' : 'fanIdle')]];
    if (kind === 'chiller') return [['coldT', T('c', { v: n1(mush.cold) })], ['status', T(mush.cool ? 'cooling' : 'holding')]];
    if (kind === 'soak') return [['water', T('c', { v: n1(mush.bath) })], ['soakH', T('hourOf', { h: hour('mush', t), m: 24 })]];
    if (kind === 'mpanel') return [['hum', T('pct', { v: n0(st.mush.H) })], ['temp', T('c', { v: n1(st.mush.T) })], ['co2', T('ppm', { v: n0(mush.co2) })]];
    if (kind === 'filters') return [['flow', T('lmin', { v: n0(sys.flow) })], ['ph', n1(6.2 + .15 * Math.sin(t / 31))], ['uv', T('onShort')]];
    if (kind === 'tank') return [['level', T('pct', { v: n0(sys.level) })], ['flow', T('lmin', { v: n0(sys.flow) })]];
    if (kind === 'geo') { const n = B.SECTORS.filter(q => lit(q.id, t)).length; return [['power', T('kw', { v: n0(60 + n * 22 + sys.flow * .8) })], ['lamps', T('of', { n, m: B.SECTORS.length })]]; }
    if (kind === 'hive') return [['bees', o.out ? T('of', { n: o.out, m: o.all }) : T('home')], ['light', lit('orchard', t) ? T('day') : T('off')], ['temp', T('c', { v: n1(34.5 + (st.orchard.T - B.sector('orchard').t) * .05) })]];
    if (kind === 'dronebase') return [['drones', T('of', { n: o.busy || 0, m: o.all || 4 })]];
    if (kind === 'vault') return [['seeds', T('species', { n: NX.bioSpecies.LIST.filter(q => q.keep === 'seed').length })], ['store', T('c', { v: '−18' })]];
    if (kind === 'lab') return [['cultures', T('species', { n: NX.bioSpecies.LIST.filter(q => q.keep === 'vitro' || q.keep === 'spawn').length })], ['live', T('species', { n: NX.bioSpecies.LIST.filter(q => q.keep === 'live').length })]];
    if (kind === 'gate') return [['status', T('sleep')]];
    if (kind === 'dock') return [['status', T('free')]];
    return [];
  }
  return { DAY, HOURS, lit, hour, watering, step, state: id => st[id], read, domed, sys, mush };
})();
