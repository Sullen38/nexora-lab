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
      q.T += (tT - q.T) * a; q.H += (tH - q.H) * a; q.day += ((on ? 1 : 0) - q.day) * (1 - Math.exp(-dt / 2.5)); q.soil = watering(s.id, t) ? Math.min(88, q.soil + dt * 9) : Math.max(38, q.soil - dt * .22); }
    const w = watering(wetNow(t), t);
    sys.flow += ((w ? 38 : 12) - sys.flow) * (1 - Math.exp(-dt / 1.5)); sys.level = w ? Math.max(40, sys.level - dt * 1.1) : Math.min(96, sys.level + dt * .42);
  }
  const T = (k, v) => NX.t('garden.bio.tech.read.' + k, v), n1 = v => NX.num(v, 1), n0 = v => String(Math.round(v));
  function read(kind, o, t) {
    const s = o && o.sec ? st[o.sec] : null, id = o && o.sec;
    if (kind === 'growlamp') return [['light', lit(id, t) ? T('on', { h: HOURS[id] }) : T('off')], ['hour', T('hourV', { h: hour(id, t) })], ['temp', T('c', { v: n1(s.T) })]];
    if (kind === 'console') return [['temp', T('c', { v: n1(s.T) })], ['hum', T('pct', { v: n0(s.H) })], ['soil', T('pct', { v: n0(s.soil) }) + (watering(id, t) ? ' · ' + T(domed(id) ? 'mist' : 'water') : '')]];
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
  return { DAY, HOURS, lit, hour, watering, step, state: id => st[id], read, domed, sys };
})();
