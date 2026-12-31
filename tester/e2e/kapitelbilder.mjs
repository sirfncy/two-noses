// Fotograferar korten på skärmen där man väljer kapitel, ur själva spelet: npm run kapitelbilder [-- id]
// Bilderna hamnar i src/spelskarm/kapitel/ och checkas in. Kör om när ett kapitel har fått nya former.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';

/** Skål och lösta pussel, var hundarna står (x, y, z och vinkel, 0 = mot kameran), kamerans plats, vart den tittar och hur vid bilden är. gor körs i spelet innan bilden tas. */
const BILDER = {
  tradgarden: { skal: 0, losta: [], hundar: [[-1.05, 0, -24.1, 0.35], [0.5, 0, -24.3, 0.05]], kam: [0.35, 1.5, -19.2], mot: [0.3, 1.2, -25], fov: 33 },
  // Båda på traktorn, som i slutet av scenen. Kortet visar bara mitten: skylten täcker hörnet uppe till vänster och playknappen hörnet nere till höger.
  storbygget: {
    skal: 0, losta: [], hundar: [[0, 0, 0, 0], [0, 0, 0, 0]], kam: [-6.6, 4.4, -8.2], mot: [-4.9, 2.9, -18], fov: 37, vanta: 4300,
    gor: (v) => {
      const q = v.maskin('traktorn'), vinkel = 0.8, s = Math.sin(vinkel), c = Math.cos(vinkel);
      Object.assign(q, { x: -5, z: -18, vinkel, plogvinkel: vinkel, igang: true });
      q.minns();
      [[-0.24, 3.03, 1.42], [0, 2.86, -1.42]].forEach(([x, y, z], i) => Object.assign(v.hundar[i], { x: q.x + x * c + z * s, y, z: q.z - x * s + z * c, vinkel: 0.35, ombord: 'traktorn' }));
    },
  },
  // På stigen av svampar över mossen, när alla är tända.
  bokskogen: {
    skal: 0, losta: ['lianen', 'stigen'], hundar: [[2.15, 0.08, -44, -0.32], [0.1, 0.08, -44.5, 0.3]], kam: [1.5, 1.75, -39.4], mot: [1.3, 1.02, -45], fov: 34,
    gor: (v) => {
      v.egna.stigar[1].hattar.forEach((h) => Object.assign(h, { kvar: 4, niva: 0.66, y: 0.08 }));
      // Utan ringarna under hundarna, skenet från den stora och benen som svävar i vägen.
      v.under = () => -9;
      v.bana.godis.forEach((q, n) => q.z > -62 && q.z < -36 && v.godis.add(n));
    },
  },
  // Framför sköldpaddan som sitter fast i ankaret. Kameran står långt bort, för det som är nära bleknar under vattnet.
  korallrevet: {
    skal: 0, losta: ['proppen'], hundar: [[-3.1, 1.85, -61.6, 0.5], [-0.5, 2.3, -61.9, 0.1]], kam: [0.2, 5.6, -54], mot: [-1.1, 3.5, -64], fov: 31, vanta: 3000,
    gor: (v) => v.egna.simning.sim.forEach((q) => (q.botten = false)),
  },
  godisfabriken: {
    skal: 3, losta: ['band1', 'upp1', 'ner1', 'upp2', 'ner2', 'skopor', 'klon', 'pressen', 'spritsen', 'kexet0', 'kexet1', 'flotten', 'snodden', 'degen'],
    hundar: [[0.9, 0, -424.4, 0.1], [-0.75, 0, -425.3, 0.3]], kam: [1.7, 1.5, -417.6], mot: [0.4, 3.35, -438], fov: 37, vanta: 1500,
  },
  // På bron av norrsken, med hela himlen bakom sig.
  norrskensfjallet: {
    skal: 2, losta: ['snobron', 'slungan', 'proppen', 'stoppet', 'kroken', 'stora', 'lilla', 'blasten', 'bage1'], hundar: [[-0.92, 17.03, -238, -0.3], [0.5, 17.06, -238.6, 0.12]], kam: [0.3, 17.42, -233.3], mot: [0.1, 18.02, -240], fov: 32,
    gor: (v) => {
      // Benen på bågen skymmer hundarna så här nära. Bakom kameran får de hundarna att titta hit.
      v.bana.godis.forEach((q) => q.z > -244 && q.z < -232 && Object.assign(q, { x: 0.3, y: 17.5, z: -231.6 }));
      // Lite varmare ljus framifrån än i spelet, så att ansiktena syns på det lilla kortet.
      const { scen } = window.tvaNosar.vy, sol = scen.children.find((o) => o.isDirectionalLight), luft = scen.children.find((o) => o.isHemisphereLight);
      scen.onBeforeRender = () => {
        sol.position.set(-6, 29, -222);
        sol.target.position.set(0, 17, -239);
        [sol, sol.target].forEach((o) => o.updateMatrixWorld());
        sol.color.set('#fff0dc');
        sol.intensity = 2.3;
        luft.intensity = 1.45;
      };
    },
  },
  // Båda svävar i ett långsamt hopp framför den gamla månlandaren, med parabolen och jorden till vänster.
  manen: {
    skal: 0, losta: [], hundar: [[-1.9, 0.75, 450.8, 0.35], [-0.2, 1.15, 449.6, -0.1]], kam: [-1.3, 1, 458.4], mot: [-0.75, 2.05, 448], fov: 30,
    gor: (v) => {
      v.hundar.forEach((h) => Object.assign(h, { paMarken: false, vy: 2.6 }));
      v.egna.simmar[0] = v.egna.simmar[1] = true;
    },
  },
  // På den flygande mattan högt över öknen, i kvällssolen ovanför pyramiden.
  oken: {
    skal: 5, losta: ['solporten', 'grottan', 'kamelryggar', 'ormen', 'solsalen', 'timglaset'], hundar: [[0, 0, 0, 0], [0, 0, 0, 0]], kam: [8.4, 54.5, -532.6], mot: [3.5, 54.3, -538.9], fov: 32,
    gor: (v) => {
      const m = v.egna.matta;
      Object.assign(m, { lage: 'flyger', tid: 9, rull: 1, s: m.vag.upp + 48, sida: 0, lut: 0.1, vikt: 0, fart: 12 });
      m.forr = { s: m.s, sida: 0, lut: 0.1, vikt: 0 };
      v.hundar.forEach((h, i) => { const [x, y, z] = m.sits(i); Object.assign(h, { x, y, z, vinkel: m.nu().vinkel, ombord: 'matta', paMarken: false }); });
    },
  },
  // I galopp på var sin dinosaurie, mot kameran.
  djungeln: {
    skal: 1, losta: [], hundar: [[-1.9, 2.3, -199, 3.14], [2, 2.05, -197.6, 3.14]], kam: [3.4, 3.1, -209.2], mot: [-0.35, 3.05, -197.5], fov: 34,
    gor: (v) => {
      const r = v.egna.ritt;
      Object.assign(r, { lage: 'galopp', s: 6, fart: 12, tid: 1 });
      r.pa[0] = r.pa[1] = true;
      r.klart.fill(1);
      [[-199, 3.1], [-197.6, -3]].forEach(([z, sida], n) => { Object.assign(r.djur[n], { z, sida, fart: 12 }); });
      v.hundar.forEach((h) => Object.assign(h, { ombord: 'dino', paMarken: false }));
    },
  },
  // På var sin kontorsstol, i full fart mot kameran.
  kontoret: {
    skal: 1, losta: ['svangdorren', 'sparrarna', 'glasdorrarna'], hundar: [[-1.3, 0.95, -83.4, 0.14], [1.0, 0.95, -84.2, 0]], kam: [0.1, 1.9, -76.9], mot: [-0.02, 1.52, -85], fov: 31,
    gor: (v) => {
      const { stolar } = v.egna.stolar;
      [[4, 0.32], [1, -0.18]].forEach(([nr, vinkel], i) => Object.assign(stolar[nr], { x: v.hundar[i].x, z: v.hundar[i].z, vinkel }));
      v.hundar.forEach((h) => (h.ombord = 'stolen'));
    },
  },
};
const ut = new URL('../../src/spelskarm/kapitel/', import.meta.url).pathname, valda = process.argv.slice(2).filter((a) => a in BILDER);
mkdirSync(ut, { recursive: true });
const PORT = +(process.env.PORTAR ?? 4190), TALAMOD = +(process.env.TALAMOD ?? 1);
const server = await createServer({ server: { port: PORT, strictPort: true, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const chrome = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] });
const tagna = await Promise.all((valda.length ? valda : Object.keys(BILDER)).map(async (bana) => {
  const b = BILDER[bana], s = await (await chrome.newContext({ viewport: { width: 880, height: 400 }, deviceScaleFactor: 2 })).newPage();
  s.setDefaultTimeout(30000 * TALAMOD);
  await s.addInitScript(([bana, { skal, losta }]) => localStorage.setItem('tva-nosar-spar', JSON.stringify({ v: 2, bana, skal, losta, godis: Array.from({ length: 100 }, (_, i) => i), ben: [0, 1, 2], klar: false })), [bana, b]);
  await s.goto(`http://127.0.0.1:${PORT}/`);
  await s.waitForSelector('#fortsatt:visible', { timeout: 30000 * TALAMOD });
  await s.click('#fortsatt');
  await s.click('#vidare');
  await s.waitForFunction(() => document.getElementById('rubrik').hidden && !document.getElementById('start') && window.tvaNosar.lage === 'spel', undefined, { timeout: 30000 * TALAMOD });
  await s.addStyleTag({ content: 'body > :not(#duk):not(#papper):not(#stamning) { visibility: hidden !important; }' });
  await s.evaluate(({ gor, ...b }) => {
    const { varld: v, vy } = window.tvaNosar, rita = vy.r.render.bind(vy.r);
    // Reglerna står still, inga ringar eller pilar syns, och bilden tas från en egen kamera nära marken.
    v.steg = () => {};
    vy.varld.film = true;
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
  return [`${bana}.jpg`, await s.screenshot({ type: 'jpeg', quality: 84, scale: 'css' })];
}));
// De sparas när alla är tagna. Annars laddar servern om sidorna mitt i, för bilderna är en del av spelet.
for (const [namn, bild] of tagna) {
  writeFileSync(ut + namn, bild);
  console.log(namn);
}
await chrome.close();
await server.close();
