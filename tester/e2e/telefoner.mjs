// Riktig Chrome, riktiga tjänster: en spelskärm och telefoner som ansluter på samma sätt som i vardagsrummet.
// Oberoende delar. npm run test:e2e kör dem, se kor.mjs. En del för sig: node tester/e2e/telefoner.mjs styrning [adress]
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';

const bilder = new URL('./bilder/', import.meta.url).pathname;
mkdirSync(bilder, { recursive: true });
const DEL = process.argv[2];
let bas = process.argv[3], server;
if (!bas) {
  server = await preview({ preview: { port: { styrning: 4191, avbrott: 4192, reserv: 4193, matning: 4194, tidig: 4195, dator: 4196, oppning: 4197, varld1: 4198 }[DEL], strictPort: true, host: '127.0.0.1' } });
  bas = server.resolvedUrls.local[0];
}
const chrome = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=user-gesture-required'] });
let fel = 0;
const kolla = (namn, ok, extra = '') => {
  console.log(`${ok ? 'OK ' : 'FEL'} ${namn} ${extra}`);
  if (!ok) fel++;
};
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
async function tills(f, ms = 20000) {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (await f()) return Date.now() - t;
    await vanta(50);
  }
  return null;
}
const konsol = [];
const lyssna = (sida, namn) => sida.on('pageerror', (e) => konsol.push(`${namn}: ${e.message}`));

/** Spelet börjar först när någon trycker på Starta nytt, eller Fortsätt om det finns en sparning. */
async function tryckStart(s, knapp = '#nytt', koppla) {
  await s.waitForSelector('#nytt:visible');
  s.fortsattSyntes = await s.locator('#fortsatt').isVisible();
  await s.click(knapp);
  await s.waitForSelector('#vidare:visible');
  await koppla?.();
  await s.click('#vidare');
  await s.waitForFunction(() => !document.querySelector('#start'));
}
async function skarm(forbered, sok = '?bana=yta', koppla) {
  const c = await chrome.newContext({ viewport: { width: 1920, height: 1080 } });
  const s = await c.newPage();
  lyssna(s, 'skärm');
  await forbered?.(s);
  await s.goto(`${bas}${sok}`);
  await tryckStart(s, '#nytt', koppla && (() => koppla(s)));
  return s;
}
async function telefon(forbered, liggande = true) {
  const c = await chrome.newContext({ viewport: liggande ? { width: 750, height: 342 } : { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const s = await c.newPage();
  lyssna(s, 'telefon');
  await forbered?.(s);
  return s;
}
const hund = (s, i) => s.evaluate((i) => ({ ...window.tvaNosar.varld.hundar[i], status: window.tvaNosar.vard.status(i), info: window.tvaNosar.vard.info(i) }), i);
async function anslut(t, adress, i, niva) {
  await t.goto(adress);
  await t.click(`[data-hund="${i}"]`, { timeout: 40000 });
  await t.click(`[data-niva="${niva}"]`);
  await t.waitForSelector('.kontroll');
}
/** Riktiga fingertryck via DevTools, flera samtidigt. */
async function fingrar(t) {
  const cdp = await t.context().newCDPSession(t);
  const punkter = new Map();
  const skicka = (type, bara) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...punkter].filter(([id]) => !bara || id === bara).map(([id, [x, y]]) => ({ id, x, y })) });
  return {
    cdp,
    ner: (id, x, y) => (punkter.set(id, [x, y]), skicka('touchStart')),
    dra: (id, x, y) => (punkter.set(id, [x, y]), skicka('touchMove')),
    // touchEnd ska innehålla de fingrar som lyfts, inte de som ligger kvar.
    upp: async (id) => { await skicka('touchEnd', id); punkter.delete(id); },
  };
}

/** Skärm med två anslutna telefoner: A har Echo och Liten tass, B har Kåda och Stor tass. */
async function tva({ forA, forB, tatt = false } = {}) {
  const s = await skarm();
  const adress = await s.evaluate(() => window.tvaNosar.adress);
  if (!tatt) await vanta(1000);
  const a = await telefon(forA), b = await telefon(forB);
  const t0 = Date.now();
  await Promise.all([anslut(a, adress, 0, 'liten'), anslut(b, adress, 1, 'stor')]);
  const ok = await tills(async () => (await hund(s, 0)).status === 'ansluten' && (await hund(s, 1)).status === 'ansluten');
  return { s, a, b, adress, ok, tid: (Date.now() - t0) / 1000 };
}
const DELAR = {
  async styrning() {
    // Vart tionde paket från telefon A tappas.
    const tappa = (p) => p.addInitScript(() => {
      let n = 0;
      const send = RTCDataChannel.prototype.send;
      RTCDataChannel.prototype.send = function (d) { if (this.label === 'snabb' && ++n % 10 === 0) return; return send.call(this, d); };
    });
    const { s, a, b, ok, tid } = await tva({ forA: tappa });
    const tj = [(await hund(s, 0)).info.tjanst, (await hund(s, 1)).info.tjanst];
    kolla('två telefoner ansluter på under 15 s', ok !== null && tid < 15, `${tid.toFixed(1)} s, ${tj.join(' och ')}`);
    kolla('PeerJS är första vägen', tj.every((t) => t === 'PeerJS'));
    await vanta(1200);
    await Promise.all([s.screenshot({ path: `${bilder}3-spel.png` }), a.screenshot({ path: `${bilder}4-liten.png` }), b.screenshot({ path: `${bilder}5-stor.png` })]);
    const fa = await fingrar(a), fb = await fingrar(b);
    const x0 = (await hund(s, 0)).x, z0 = (await hund(s, 1)).z;
    await fa.ner(1, 150, 180);
    await fa.dra(1, 90, 180);
    await fb.ner(1, 150, 180);
    await fb.dra(1, 150, 330); // långt utanför spaken
    await vanta(500);
    const [h0, h1] = [await hund(s, 0), await hund(s, 1)];
    kolla('var sin telefon styr var sin hund', h0.x < x0 - 1 && h1.z > z0 + 1, `Echo ${(h0.x - x0).toFixed(1)} m, Kåda ${(h1.z - z0).toFixed(1)} m`);
    await b.screenshot({ path: `${bilder}6-spak.png` });
    await fa.upp(1);
    await fb.upp(1);
    await vanta(250);
    kolla('hunden stannar när fingret lyfts', Math.hypot((await hund(s, 0)).vx, (await hund(s, 1)).vz) < 0.1);
    // Två fingrar samtidigt på B. Samtidigt förmågan på A.
    await fb.ner(1, 150, 180);
    await fb.dra(1, 150, 120);
    const hoppet = await b.locator('.falt.hopp').boundingBox();
    const hopp0 = (await hund(s, 1)).antalHopp, f0 = (await hund(s, 0)).antalFormaga;
    await Promise.all([
      (async () => { for (let i = 0; i < 5; i++) { await fb.ner(2, hoppet.x + hoppet.width / 2, hoppet.y + hoppet.height / 2); await vanta(60); await fb.upp(2); await vanta(640); } })(),
      (async () => { for (let i = 0; i < 5; i++) { await fa.ner(2, 560, 180); await vanta(50); await fa.upp(2); await vanta(900); } })(),
    ]);
    const hopp = (await hund(s, 1)).antalHopp - hopp0, f = (await hund(s, 0)).antalFormaga - f0;
    kolla('fem hopptryck med spaken nere ger fem hopp', hopp === 5, `${hopp}`);
    kolla('fem förmågetryck med tappade paket ger fem skall', f === 5, `${f}, ${(await hund(s, 0)).info.tappade} paket tappade`);
    await s.keyboard.press('Digit0');
    await vanta(800);
    await s.screenshot({ path: `${bilder}9-info.png` });
    console.log((await s.locator('#info').textContent()).replace(/^/gm, '    '));
  },

  // Telefonen som tappas, återkommer, byts ut och till sist lämnas.
  async avbrott() {
    const { s, b, adress } = await tva();
    const c = await telefon(undefined, false);
    await c.goto(adress);
    await c.waitForSelector('.vrid');
    kolla('stående går det bara att vrida telefonen', !(await c.locator('button').count()));
    await c.screenshot({ path: `${bilder}2-vrid.png` });
    await c.setViewportSize({ width: 750, height: 342 });
    kolla('telefonen går vidare av sig själv när den vrids', (await tills(async () => !(await c.locator('.vrid').count()), 3000)) !== null);
    kolla('en tredje telefon får beskedet att det är fullt', (await tills(() => c.getByText('Båda hundarna är tagna').isVisible())) !== null);
    await c.screenshot({ path: `${bilder}7-fullt.png` });

    // Telefonen fryser i 5 sekunder med spaken intryckt, som när den låses.
    const fb = await fingrar(b);
    await fb.ner(1, 150, 180);
    await fb.dra(1, 150, 120);
    await vanta(150);
    await fb.cdp.send('Debugger.enable');
    await fb.cdp.send('Debugger.pause');
    await vanta(900);
    const p1 = (await hund(s, 1)).z;
    await vanta(4100);
    const las = await hund(s, 1);
    kolla('fryst telefon: hunden stannar och spelet pausar', Math.abs(las.z - p1) < 0.01 && las.status === 'borta' && (await s.locator('#avbrott #koppla').isVisible()), `${las.status}, ${(las.z - p1).toFixed(2)} m`);
    const text = (i) => s.locator('#koppla .en p').nth(i).textContent();
    kolla('skärmen visar vilken telefon som tappade kontakten', (await text(0)) === 'Telefon kopplad' && (await text(1)) === 'Tappade kontakten');
    await s.screenshot({ path: `${bilder}8-paus.png` });
    await fb.cdp.send('Debugger.disable');
    const vaknade = Date.now();
    await tills(async () => (await hund(s, 1)).status === 'ansluten');
    // Statusen ska hålla i sig, inte bara blinka till av gamla paket i kön.
    await vanta(1500);
    let ms = await tills(async () => (await hund(s, 1)).status === 'ansluten');
    if (ms !== null) ms = Date.now() - vaknade - 1500;
    kolla('väckt telefon får tillbaka sin hund', ms !== null, `${ms} ms`);
    kolla('spelet går vidare av sig själv', (await tills(() => s.locator('#avbrott').isHidden(), 3000)) !== null);

    // Stängd flik, ny flik i samma telefon
    const kb = b.context();
    await b.close();
    const borta = await tills(async () => (await hund(s, 1)).status === 'borta', 5000);
    const b2 = await kb.newPage();
    lyssna(b2, 'telefon b2');
    let t0 = Date.now();
    await b2.goto(adress);
    ms = await tills(async () => (await hund(s, 1)).status === 'ansluten');
    await b2.waitForSelector('.kontroll');
    kolla('stängd telefon som skannar igen får samma hund', borta !== null && ms !== null && (await b2.locator('.falt.hopp').count()) === 1, `${Date.now() - t0} ms`);

    t0 = Date.now();
    await s.reload();
    await s.waitForFunction(() => window.tvaNosar);
    ms = await tills(async () => (await hund(s, 0)).status === 'ansluten' && (await hund(s, 1)).status === 'ansluten', 40000);
    kolla('omladdad spelskärm får tillbaka båda telefonerna', ms !== null, `${Date.now() - t0} ms`);
    await tryckStart(s);

    // Telefon b försvinner igen. Då går det att släppa hunden på spelskärmen, och b får veta det när den vaknar.
    kolla('ingen telefonknapp under spelet', (await s.getByText('Telefoner', { exact: true }).count()) === 0);
    const b2cdp = await kb.newCDPSession(b2);
    await b2cdp.send('Debugger.enable');
    await b2cdp.send('Debugger.pause');
    await s.locator('#avbrott .tappad').waitFor({ timeout: 10000 });
    // Den tredje telefonen, som väntade, får nu välja den tappade hunden direkt.
    await c.click('[data-hund="1"]', { timeout: 20000 });
    await c.click('[data-niva="stor"]');
    kolla('en ny telefon tar över den tappade hunden', (await tills(async () => (await hund(s, 1)).status === 'ansluten')) !== null);
    kolla('och spelet går vidare', (await tills(() => s.locator('#avbrott').isHidden(), 4000)) !== null);
    await b2cdp.send('Debugger.disable');
    kolla('den gamla telefonen får veta att den har blivit ersatt', (await tills(() => b2.getByText(/Hunden är ledig|Båda hundarna är tagna/).isVisible())) !== null);
    // Går man vidare utan telefon tar datorn hunden.
    await c.close();
    await s.locator('#avbrott .tappad').waitFor({ timeout: 10000 });
    await s.click('#vidare');
    kolla('Fortsätt utan telefon: datorn tar hunden', (await tills(() => s.evaluate(() => window.tvaNosar.dator === 1), 3000)) !== null && (await s.locator('#avbrott').isHidden()));
  },

  async reserv() {
    const nere = async (p) => {
      await p.routeWebSocket(/peerjs\.com/, (ws) => ws.close());
      await p.route(/peerjs\.com/, (r) => r.abort());
    };
    const s = await skarm(nere);
    await s.screenshot({ path: `${bilder}1-start.png` });
    const r = [await telefon(nere), await telefon(nere)];
    const adress = await s.evaluate(() => window.tvaNosar.adress);
    const t0 = Date.now();
    await Promise.all(r.map((p, i) => anslut(p, adress, i, 'stor')));
    const ms = await tills(async () => (await hund(s, 0)).status === 'ansluten' && (await hund(s, 1)).status === 'ansluten');
    const tid = (Date.now() - t0) / 1000;
    kolla('Trystero ansluter båda på under 15 s när PeerJS är nere', ms !== null && tid < 15 && (await hund(s, 0)).info.tjanst === 'Trystero', `${tid.toFixed(1)} s`);
    const f = await fingrar(r[0]);
    const x = (await hund(s, 0)).x;
    await f.ner(1, 150, 180);
    await f.dra(1, 80, 180);
    await vanta(400);
    kolla('styrningen fungerar genom reserven', (await hund(s, 0)).x < x - 1);
  },

  async dator() {
    const s = await skarm();
    await s.keyboard.down('KeyA');
    await vanta(1300);
    await s.keyboard.up('KeyA');
    await vanta(900);
    let [e, k] = [await hund(s, 0), await hund(s, 1)];
    kolla('datorns hund följer den som styrs med tangenterna', e.x < -6 && Math.hypot(e.x - k.x, e.z - k.z) < 3.4, `${Math.hypot(e.x - k.x, e.z - k.z).toFixed(1)} m isär`);
    kolla('QR-koden är borta när man spelar själv', !(await s.locator('#panel').isVisible()));
    await s.screenshot({ path: `${bilder}11-dator.png` });
    kolla('inga bilder eller namn på hundarna', (await s.locator('.robot, .hund').count()) === 0);
    // En telefon tar datorns hund: datorn släpper den, eftersom tangenterna har Echo.
    const t = await telefon();
    await anslut(t, await s.evaluate(() => window.tvaNosar.adress), 1, 'stor');
    kolla('en telefon går före datorn', (await tills(async () => (await s.evaluate(() => window.tvaNosar.dator)) === null && (await hund(s, 1)).status === 'ansluten')) !== null);
    // En ensam telefon kopplas på skärmen före spelet. Datorn tar den andra hunden, och spelet börjar utan att vänta på fler.
    const s2 = await skarm(undefined, '', async (s) => {
      const text = (i) => s.locator('#koppla .en p').nth(i).textContent();
      await s.waitForTimeout(900);
      await s.screenshot({ path: `${bilder}13-koppla-utan.png` });
      kolla('båda hundarna saknar telefon från början', (await text(0)) === 'Ingen telefon' && (await text(1)) === 'Ingen telefon');
      const t2 = await telefon();
      await anslut(t2, await s.evaluate(() => window.tvaNosar.adress), 1, 'stor');
      kolla('skärmen visar vem som har en telefon', (await tills(async () => (await text(1)) === 'Telefon kopplad')) !== null && (await text(0)) === 'Ingen telefon');
      await s.waitForTimeout(1200);
      await s.screenshot({ path: `${bilder}14-koppla-en.png` });
      kolla('inget börjar förrän någon trycker på Fortsätt', (await s.evaluate(() => window.tvaNosar.lage)) === 'start');
    });
    kolla('datorn tar den lediga hunden', (await tills(() => s2.evaluate(() => window.tvaNosar.dator === 0))) !== null);
    kolla('öppningen börjar efter Fortsätt', (await tills(() => s2.evaluate(() => window.tvaNosar.oppning?.t > 1))) !== null);
    await s2.keyboard.press('Space');
    kolla('en telefon räcker för att spela', (await tills(() => s2.evaluate(() => window.tvaNosar.lage === 'spel' && window.tvaNosar.dator === 0))) !== null);
  },

  // Öppningsscenen, rubriken, sparningen och att det går att hoppa över.
  async oppning() {
    const s = await skarm(undefined, '');
    const lage = () => s.evaluate(() => window.tvaNosar.lage);
    kolla('öppningen börjar direkt', (await lage()) === 'oppning');
    kolla('inga knappar eller texter i öppningen', !(await s.locator('button:visible').count()));
    for (const t of [2.5, 5, 7.6, 9.6, 10.6, 12.4, 14.5, 15.8, 17.2, 20.5, 23, 23.5, 24.3, 25.2]) {
      await s.waitForFunction((t) => !window.tvaNosar.oppning || window.tvaNosar.oppning.t >= t, t, { timeout: 40000 });
      await s.screenshot({ path: `${bilder}21-oppning-${String(t).padStart(4, '0')}.png` });
    }
    kolla('spelet börjar direkt efter öppningen, även utan telefon', (await tills(async () => (await lage()) === 'spel')) !== null && !(await s.locator('#panel').isVisible()));
    await vanta(700);
    await s.screenshot({ path: `${bilder}22-rubrik.png` });
    kolla('rubriken försvinner', (await tills(() => s.locator('#rubrik').isHidden(), 8000)) !== null);
    kolla('QR-koden kommer fram om ingen spelar', (await tills(() => s.locator('#panel').isVisible(), 12000)) !== null);
    await s.keyboard.press('KeyA');
    kolla('och försvinner när någon gör det', (await tills(() => s.locator('#panel').isHidden(), 2000)) !== null);
    // Hoppa till en senare scen, spara, ladda om: då börjar man där, utan öppning.
    await s.keyboard.press('Digit0');
    await s.locator('#scener button').nth(2).click();
    await vanta(800);
    await s.evaluate(() => { const v = window.tvaNosar.varld; v.handelser.push({ typ: 'skal', x: 0, y: 0, z: v.hundar[0].z }); });
    await vanta(500);
    const skal = await s.evaluate(() => window.tvaNosar.varld.skal);
    await s.reload();
    await s.waitForSelector('#fortsatt:visible');
    await vanta(500);
    await s.screenshot({ path: `${bilder}23-fortsatt.png` });
    await tryckStart(s, '#fortsatt');
    await s.keyboard.press('KeyA');
    kolla('Fortsätt tar vid utan öppning', (await tills(async () => (await lage()) === 'spel')) !== null && skal > 0 && (await tills(() => s.evaluate((n) => window.tvaNosar.varld.skal === n, skal), 5000)) !== null, `skål ${skal}`);
    await s.reload();
    await tryckStart(s);
    kolla('Starta nytt spelar öppningen även med en sparning', (await lage()) === 'oppning');
    await tills(() => s.evaluate(() => window.tvaNosar.oppning?.t > 1));
    await s.keyboard.press('Space');
    kolla('öppningen går att hoppa över med en knapp', (await tills(async () => (await lage()) === 'spel', 3000)) !== null);
    kolla('och spelet börjar om från början', (await tills(() => s.evaluate(() => !window.tvaNosar.oppning && window.tvaNosar.varld.skal === 0), 3000)) !== null);
    // Ett tryck räknas som en spelare. Därför kommer det här efter kollen av QR-koden.
    await s.locator('#rubrik').waitFor();
    const plats = () => s.evaluate(() => window.tvaNosar.varld.hundar.map((h) => [h.x, h.z]));
    const p0 = await plats();
    await s.keyboard.down('ArrowUp');
    await vanta(900);
    const p1 = await plats(), skylt = await s.locator('#rubrik').isVisible();
    await s.keyboard.up('ArrowUp');
    kolla('hundarna väntar tills skylten är borta', skylt && p0.every(([x, z], i) => Math.hypot(x - p1[i][0], z - p1[i][1]) < 0.05));
    const s2 = await skarm(undefined, '');
    kolla('utan sparning finns bara Starta nytt', s2.fortsattSyntes === false);
  },

  // Hela trädgården i det riktiga spelet: datorn har Kåda, testet spelar Echo.
  async varld1() {
    const s = await skarm(undefined, '');
    await tills(() => s.evaluate(() => window.tvaNosar.oppning?.t > 1));
    await s.keyboard.press('Space');
    await tills(() => s.evaluate(() => window.tvaNosar.lage === 'spel' && !window.tvaNosar.oppning));
    await s.keyboard.press('KeyA');
    await s.locator('#rubrik').waitFor({ state: 'hidden' });
    await s.evaluate(() => {
      const { varld: v, Kompis } = window.tvaNosar, jag = new Kompis(true), steg = v.steg.bind(v);
      v.steg = ([, dator]) => {
        v.auto[0] = true;
        let q = jag.las(v, 0);
        const m = v.moment();
        if (m && !q.x && !q.z && !q.formaga && !q.hallerFormaga && !v.humla.flyger && v.hundar[0].z > m.z + 6) q = { ...q, z: -1, x: Math.max(-1, Math.min(1, -v.hundar[0].x * 0.4)) };
        steg([q, dator]);
      };
    });
    let sist = '', lagst = 999, flest = 0, tungast = 0, n = 0;
    const rakna = (q) => ((flest = Math.max(flest, q.calls)), (tungast = Math.max(tungast, q.triangles)));
    const t0 = Date.now(), klar = await tills(async () => {
      const q = await s.evaluate(() => ({ m: window.tvaNosar.varld.moment()?.id, klar: window.tvaNosar.varld.klar, ...window.tvaNosar.info() }));
      if (q.fps) lagst = Math.min(lagst, q.fps);
      rakna(q);
      if (q.m && q.m !== sist) {
        sist = q.m;
        await vanta(900);
        await s.screenshot({ path: `${bilder}30-${String(n++).padStart(2, '0')}-${q.m}.png` });
      }
      return q.klar;
    }, 170000);
    kolla('datorn och en spelare klarar hela trädgården', klar !== null, `${((Date.now() - t0) / 1000).toFixed(0)} s, sist ${sist}, lägst ${lagst} bilder/s, flest ${flest} ritanrop`);
    // Först räknas benen, sedan går spelet vidare av sig självt. Resan går att hoppa över med en knapp.
    kolla('slutskärmen visas i trädgården', (await tills(() => s.locator('#slut').isVisible(), 6000)) !== null && !(await s.evaluate(() => window.tvaNosar.resa)));
    await vanta(4000);
    await s.screenshot({ path: `${bilder}30b-slut.png` });
    const ben = await s.evaluate(() => ({ antal: +document.querySelector('#slut .tal span').textContent, av: window.tvaNosar.varld.godis.size, lyser: document.querySelectorAll('#slut .fick').length, knappar: document.querySelectorAll('#slut button').length }));
    kolla('slutskärmen räknar rätt och har ingen knapp', ben.antal === ben.av && ben.lyser === [30, 60, 90].filter((q) => ben.av >= q).length && !ben.knappar, JSON.stringify(ben));
    kolla('resan till nästa kapitel börjar efter ylet', (await tills(() => s.evaluate(() => window.tvaNosar.resa?.t > 1), 12000)) !== null);
    await s.screenshot({ path: `${bilder}31-resan.png` });
    await tills(async () => (rakna(await s.evaluate(() => window.tvaNosar.info())), s.evaluate(() => window.tvaNosar.resa.t > 13)), 20000);
    await s.screenshot({ path: `${bilder}32-traktorn.png` });
    await s.keyboard.press('Space');
    kolla('nästa kapitels skylt landar', (await tills(() => s.locator('#rubrik').isVisible(), 5000)) !== null, await s.locator('#rubrik').innerText());
    await vanta(900);
    await s.screenshot({ path: `${bilder}33-skylten.png` });
    rakna(await s.evaluate(() => window.tvaNosar.info()));
    kolla('spelet kommer tillbaka till startskärmen', (await tills(() => s.locator('#nytt').isVisible().catch(() => false), 25000)) !== null && !(await s.locator('#fortsatt').isVisible()));
    kolla('bilden är lätt nog att rita', flest <= 200 && tungast <= 800000, `${flest} ritanrop, ${tungast} trianglar`);
  },

  // Telefonen skannar innan spelskärmen är framme, till exempel medan datorn laddar om sidan.
  async tidig() {
    const s = await skarm();
    const adress = await s.evaluate(() => window.tvaNosar.adress);
    await s.goto('about:blank');
    const a = await telefon();
    await a.goto(adress);
    await vanta(3000);
    const t0 = Date.now();
    await s.goto(`${bas}?bana=yta`);
    await s.waitForFunction(() => window.tvaNosar);
    await a.click('[data-hund="0"]', { timeout: 20000 });
    const tid = (Date.now() - t0) / 1000;
    kolla('en telefon som var först ansluter snabbt när skärmen kommer', tid < 5, `${tid.toFixed(1)} s`);
  },

  // Från fingertryck till att reglerna har flyttat hunden, allt på samma dator. Körs ensam.
  async matning() {
    const { s, b } = await tva();
    const fb = await fingrar(b), tider = [];
    for (let i = 0; i < 12; i++) {
      const start = (await hund(s, 1)).x, hall = i % 2 ? 1 : -1;
      await fb.ner(1, 150, 180);
      const klar = s.evaluate((start) => new Promise((ok) => { const f = () => (Math.abs(window.tvaNosar.varld.hundar[1].x - start) > 0.002 ? ok(performance.timeOrigin + performance.now()) : setTimeout(f, 1)); f(); }), start);
      await vanta(60);
      const t = Date.now();
      await fb.dra(1, 150 + hall * 60, 180);
      tider.push((await klar) - t);
      await vanta(150);
      await fb.upp(1);
      await vanta(250);
    }
    tider.sort((x, y) => x - y);
    kolla('rörelsen börjar inom 50 ms', tider[10] <= 50, `${tider.map((t) => Math.round(t)).join(' ')} ms`);
  },
};

try {
  await DELAR[DEL]();
} catch (e) {
  kolla('testet kunde köras klart', false, e.message);
}
kolla('inga fel i webbläsaren', !konsol.length, konsol.join(' | '));
await chrome.close();
await server?.close();
process.exit(fel ? 1 : 0);
