// Fotograferar korten på skärmen där man väljer kapitel, ur själva spelet: npm run kapitelbilder [-- id]
// Bilderna hamnar i src/spelskarm/kapitel/ och checkas in. Kör om när ett kapitel har fått nya former.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';

/** Skål och lösta pussel, var hundarna står (x, y, z och vinkel, 0 = mot kameran), kamerans plats, vart den tittar och hur vid bilden är. gor körs i spelet innan bilden tas. */
const BILDER = {
  tradgarden: { skal: 0, losta: [], hundar: [[-1.05, 0, -24.1, 0.35], [0.5, 0, -24.3, 0.05]], kam: [0.35, 1.5, -19.2], mot: [0.3, 1.2, -25], fov: 33 },
  // Den ena sitter vid ratten och den andra väntar bredvid, framför ladugården. Kortet visar bara mitten, och playknappen täcker hörnet nere till höger. Mitt i ett platsbyte syns inga pilar.
  storbygget: {
    skal: 0, losta: [], hundar: [[0, 0, 0, 0], [-7.35, 0, -15.6, 0.3]], kam: [-3.4, 3, -8.6], mot: [-7.3, 1.75, -21], fov: 35, vanta: 4300,
    gor: (v) => {
      const q = v.maskin('traktorn');
      Object.assign(q, { x: -7.4, z: -20.8, vinkel: 0.98, igang: true, kopplad: true, byter: 0.001 });
      Object.assign(q.forr, { x: q.x, z: q.z, vinkel: q.vinkel });
      const [x, y, z] = q.plats(0);
      Object.assign(v.hundar[0], { x: x + 0.15, y: y + 0.12, z: z + 0.1, vinkel: 0.35, ombord: 'traktorn' });
    },
  },
};
const ut = new URL('../../src/spelskarm/kapitel/', import.meta.url).pathname, valda = process.argv.slice(2).filter((a) => a in BILDER);
mkdirSync(ut, { recursive: true });
const server = await createServer({ server: { port: 4190, strictPort: true, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] });
await Promise.all((valda.length ? valda : Object.keys(BILDER)).map(async (bana) => {
  const b = BILDER[bana], s = await (await chrome.newContext({ viewport: { width: 880, height: 400 }, deviceScaleFactor: 2 })).newPage();
  await s.addInitScript(([bana, { skal, losta }]) => localStorage.setItem('tva-nosar-spar', JSON.stringify({ v: 2, bana, skal, losta, godis: Array.from({ length: 100 }, (_, i) => i), ben: [], klar: false })), [bana, b]);
  await s.goto('http://127.0.0.1:4190/');
  await s.waitForSelector('#fortsatt:visible', { timeout: 30000 });
  await s.click('#fortsatt');
  await s.click('#vidare');
  await s.waitForFunction(() => document.getElementById('rubrik').hidden && !document.getElementById('start') && window.tvaNosar.lage === 'spel', undefined, { timeout: 30000 });
  await s.addStyleTag({ content: 'body > :not(#duk):not(#papper):not(#stamning) { visibility: hidden !important; }' });
  await s.evaluate(({ gor, ...b }) => {
    const { varld: v, vy } = window.tvaNosar, rita = vy.r.render.bind(vy.r);
    // Reglerna står still, och bilden tas från en egen kamera nära marken.
    v.steg = () => {};
    b.hundar.forEach(([x, y, z, vinkel], i) => Object.assign(v.hundar[i], { x, y, z, vinkel, vx: 0, vy: 0, vz: 0, paMarken: true, bubbla: 0 }));
    if (gor) new Function('v', `(${gor})(v)`)(v);
    vy.r.render = (scen, kam) => {
      kam.position.set(...b.kam);
      kam.fov = b.fov;
      kam.clearViewOffset();
      kam.lookAt(...b.mot);
      kam.updateProjectionMatrix();
      rita(scen, kam);
    };
  }, { ...b, gor: b.gor?.toString() });
  await s.waitForTimeout(b.vanta ?? 2500);
  await s.screenshot({ path: `${ut}${bana}.jpg`, type: 'jpeg', quality: 84, scale: 'css' });
  console.log(`${bana}.jpg`);
}));
await chrome.close();
await server.close();
