/* ============================================================================
 * tools/garden/bio_shot.js — ЗНІМОК БІОСФЕРИ (скриншот + fps + помилки консолі)
 * ----------------------------------------------------------------------------
 *   node tools/garden/bio_shot.js [файл=bio.png] [ширина=390] [висота=844] [dpr=2] [js-після-відкриття] [чекати_мс=1200]
 * Відкриває dist/nexora-lab.html#bio (попередній перегляд Біосфери), чекає, поки сцена збере растри, виконує рядок JS
 * (напр. "NX.bioScene.look(480,600,0,true)" — огляд; третій аргумент look: 0 огляд, 1 прогулянка, 2 зблизька) і знімає
 * екран. Друкує fps і помилки консолі. Перед запуском: python3 tools/build.py
 * ========================================================================== */
const { chromium } = require('playwright');
(async () => {
  const [out = 'bio.png', W = '390', H = '844', dpr = '2', js = '', wait = '1200'] = process.argv.slice(2);
  const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}).catch(() => chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }));
  const p = await (await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +dpr, hasTouch: true, isMobile: true })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_TUNNEL|ERR_/.test(m.text())) errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../../dist/nexora-lab.html') + '#bio' + (process.env.LANG_NX ? '-lang-' + process.env.LANG_NX : ''));
  await p.waitForFunction(() => window.NX && NX.bioScene && NX.bioScene.on && NX.bioScene.ready, null, { timeout: 120000 }).catch(() => errs.push('Біосфера не відкрилась'));
  if (js) await p.evaluate(js);
  await p.waitForTimeout(+wait);
  await p.screenshot({ path: out });
  const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r((n / 2).toFixed(0)); }; requestAnimationFrame(f); }));
  console.log(out, '| fps', fps, '|', errs.join(' ; ') || 'no errors'); await b.close();
})();
