// Riktig Chrome, riktiga tjänster: en spelskärm och telefoner som ansluter på samma sätt som i vardagsrummet.
// Oberoende delar. npm run test:e2e kör dem, se kor.mjs. En del för sig: node tester/e2e/telefoner.mjs styrning [adress]
// Miljövariabeln PORTAR flyttar alla portar, så att flera arbetskopior kan testas samtidigt. TALAMOD=5 gör alla väntetider fem gånger längre, för en dator som går på sparlåga.
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';

const bilder = new URL('./bilder/', import.meta.url).pathname;
mkdirSync(bilder, { recursive: true });
const DEL = process.argv[2], TALAMOD = +(process.env.TALAMOD ?? 1);
let bas = process.argv[3], server;
if (!bas) {
  server = await preview({ preview: { port: +(process.env.PORTAR ?? 4190) + 1 + ['styrning', 'avbrott', 'reserv', 'matning', 'tidig', 'dator', 'oppning', 'varld1', 'varld2', 'varld3', 'varld4', 'varld5', 'varld6', 'varld7', 'varld8', 'varld9', 'varld10', 'pek', 'platta'].indexOf(DEL), strictPort: true, host: '127.0.0.1' } });
  bas = server.resolvedUrls.local[0];
}
const chrome = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=user-gesture-required'] });
let fel = 0;
const kolla = (namn, ok, extra = '') => {
  console.log(`${ok ? 'OK ' : 'FEL'} ${namn} ${extra}`);
  if (!ok) fel++;
};
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
/** Väntar tills f svarar ja. Somnar datorn mitt i räknas inte den tiden. */
async function tills(f, ms = 20000) {
  const t = Date.now();
  for (let kvar = ms * TALAMOD, sist = t; kvar > 0; ) {
    if (await f()) return Date.now() - t;
    await vanta(50);
    kvar -= Math.min(2000, Date.now() - sist);
    sist = Date.now();
  }
  return null;
}
const konsol = [];
const lyssna = (sida, namn) => sida.on('pageerror', (e) => konsol.push(`${namn}: ${e.message}`));

/** Starta nytt leder till kapitlen, Fortsätt och den tomma ytan direkt till telefonerna. Spelet börjar först efter #vidare, eller av sig självt när båda hundarna har en telefon. */
async function tryckStart(s, knapp = '#nytt', koppla, kapitel = 0, sjalv = false) {
  await s.waitForSelector('#nytt:visible');
  s.fortsattSyntes = await s.locator('#fortsatt').isVisible();
  await s.click(knapp);
  await s.waitForSelector('#kapitel:visible, #vidare:visible');
  if (await s.locator('#kapitel').isVisible()) await s.locator('#kapitel .kort > *').nth(kapitel).click();
  await s.waitForSelector('#vidare:visible');
  await koppla?.();
  if (!sjalv) await s.click('#vidare');
  await s.waitForFunction(() => !document.querySelector('#start'), undefined, { timeout: 8000 * TALAMOD });
}
async function skarm(forbered, sok = '?bana=yta', koppla, kapitel) {
  const c = await chrome.newContext({ viewport: { width: 1920, height: 1080 } });
  c.setDefaultTimeout(30000 * TALAMOD);
  const s = await c.newPage();
  lyssna(s, 'skärm');
  await forbered?.(s);
  await s.goto(`${bas}${sok}`);
  await tryckStart(s, '#nytt', koppla && (() => koppla(s)), kapitel);
  return s;
}
async function telefon(forbered, liggande = true) {
  const c = await chrome.newContext({ viewport: liggande ? { width: 750, height: 342 } : { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const s = await c.newPage();
  lyssna(s, 'telefon');
  await forbered?.(s);
  return s;
}
async function surfplatta() {
  const c = await chrome.newContext({ viewport: { width: 1180, height: 820 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  c.setDefaultTimeout(30000 * TALAMOD);
  const s = await c.newPage();
  lyssna(s, 'surfplatta');
  return s;
}
/** Räknar hundens skall i telefonens högtalare, och hur lång tid det gick från att fingret landade. */
const lyssnaSkall = (p) => p.addInitScript(() => {
  let ner = 0;
  window.skallen = [];
  addEventListener('pointerdown', () => (ner = performance.now()), { capture: true });
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...q) { window.skallen.push([performance.now() - ner, this.buffer.duration, this.context.state]); return start.apply(this, q); };
});
const skallen = (t) => t.evaluate(() => window.skallen.splice(0));
const hund = (s, i) => s.evaluate((i) => ({ ...window.tvaNosar.varld.hundar[i], status: window.tvaNosar.vard.status(i), info: window.tvaNosar.vard.info(i) }), i);
async function anslut(t, adress, i) {
  await t.goto(adress);
  await t.click(`[data-hund="${i}"]`, { timeout: 40000 });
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

/** Skärm med två anslutna telefoner: A har Echo och B har Kåda. */
async function tva({ forA, forB, tatt = false } = {}) {
  const s = await skarm();
  const adress = await s.evaluate(() => window.tvaNosar.adress);
  if (!tatt) await vanta(1000);
  const a = await telefon(forA), b = await telefon(forB);
  const t0 = Date.now();
  await Promise.all([anslut(a, adress, 0), anslut(b, adress, 1)]);
  const ok = await tills(async () => (await hund(s, 0)).status === 'ansluten' && (await hund(s, 1)).status === 'ansluten');
  return { s, a, b, adress, ok, tid: (Date.now() - t0) / 1000 };
}
/** Spelar ett helt kapitel i det riktiga spelet: datorn har Echo och testet Kåda. Varje moment fotograferas. */
async function spelaKapitel(s, nr, hogst = 200) {
  await s.evaluate(() => {
    const { varld: v, Kompis } = window.tvaNosar, jag = new Kompis(true), steg = v.steg.bind(v);
    v.steg = ([dator]) => {
      v.auto[1] = true;
      let q = jag.las(v, 1);
      const m = v.moment(), h = v.hundar[1];
      if (m && !q.x && !q.z && !q.formaga && !q.hallerFormaga && !h.ombord && h.z > m.z + 6) q = { ...q, z: -1, x: Math.max(-1, Math.min(1, -h.x * 0.4)) };
      steg([dator, q]);
    };
  });
  const r = { sist: '', lagst: 999, flest: 0, tungast: 0, vid: [0, 0] }, t0 = Date.now();
  let n = 0;
  const rakna = (q) => {
    if (q.calls > r.flest) (r.flest = q.calls), (r.vid[0] = q.z ?? 0);
    if (q.triangles > r.tungast) (r.tungast = q.triangles), (r.vid[1] = q.z ?? 0);
  };
  const klar = await tills(async () => {
    const q = await s.evaluate(() => ({ m: window.tvaNosar.varld.moment()?.id, klar: window.tvaNosar.varld.klar, z: Math.round(window.tvaNosar.varld.hundar[1].z), ...window.tvaNosar.info() }));
    if (q.fps) r.lagst = Math.min(r.lagst, q.fps);
    rakna(q);
    if (q.m && q.m !== r.sist) {
      r.sist = q.m;
      await vanta(900);
      await s.screenshot({ path: `${bilder}${nr}-${String(n++).padStart(2, '0')}-${q.m}.png` });
    }
    return q.klar;
  }, hogst * 1000);
  return Object.assign(r, { klar: klar !== null, rakna, text: () => `${((Date.now() - t0) / 1000).toFixed(0)} s, sist ${r.sist}, lägst ${r.lagst} bilder/s, flest ${r.flest} ritanrop (z ${r.vid[0]}), tyngst ${r.tungast} trianglar (z ${r.vid[1]})` });
}
/** Ingen knapp hoppar över en scen (beslutat 23 december 2026). Testet själv går vidare med spelets egen krok. */
const hoppaOver = (s) => s.evaluate(() => window.tvaNosar.hoppaOver());
async function ingenKnappHoppar(s, vad) {
  // Scenen får gå så långt som klockan har gått, men inte mer.
  const tid = () => s.evaluate(() => [(window.tvaNosar.resa ?? window.tvaNosar.oppning)?.t ?? null, performance.now() / 1000]), [t0, k0] = await tid();
  for (const k of ['Space', 'Enter', 'KeyE', 'ArrowUp', 'Backspace']) await s.keyboard.press(k);
  await vanta(600);
  const [t1, k1] = await tid();
  kolla(`ingen knapp hoppar över ${vad}`, t0 !== null && t1 !== null && t1 > t0 && t1 < t0 + (k1 - k0) + 1, `${t0?.toFixed(1)} s och sedan ${t1?.toFixed(1)} s`);
}
/** Kapitlet från kortet till slutskärmen, med en spelare och datorn. Bilderna börjar på 40 i kapitel 2, 50 i kapitel 3 och så vidare. */
async function helaKapitlet(nr) {
  const s = await skarm(undefined, '', undefined, nr - 1), bild = 20 + nr * 10, spelar = (n) => s.evaluate((n) => window.tvaNosar.lage === 'spel' && !window.tvaNosar.resa && window.tvaNosar.varld.bana.nr === `Kapitel ${n}`, n);
  kolla(`kortet för kapitel ${nr} börjar med scenen`, (await tills(() => s.evaluate(() => window.tvaNosar.resa?.t > 1.5), 15000)) !== null);
  await ingenKnappHoppar(s, `scenen till kapitel ${nr}`);
  await hoppaOver(s);
  kolla('scenen leder in i kapitlet', (await tills(() => spelar(nr), 25000)) !== null);
  await s.locator('#rubrik').waitFor({ state: 'hidden' });
  await s.keyboard.press('ArrowLeft');
  // De tre sista kapitlen är längst. Två datorhundar får ta 330 sekunder på sig i Kontoret, och här spelar en av dem långsammare.
  const r = await spelaKapitel(s, bild, nr >= 4 ? 420 : 300);
  kolla(`datorn och en spelare klarar hela kapitel ${nr}`, r.klar, r.text());
  if (nr === 10) return slutet(s, bild, r);
  // På månen drar stjärnan ut bron först, och i öknen kommer tidsmaskinen upp.
  kolla('slutskärmen visas', (await tills(() => s.locator('#slut').isVisible(), nr === 7 || nr === 8 ? 12000 : 6000)) !== null);
  await vanta(5200);
  await s.screenshot({ path: `${bilder}${bild + 1}-slut.png` });
  // Är nästa kapitel byggt börjar scenen dit av sig själv. Annars är det slut, och då finns inget att fortsätta på.
  const vidare = (await s.locator('#slut .matare').getAttribute('aria-label')).startsWith('Nästa');
  if (vidare) kolla('scenen till nästa kapitel börjar', (await tills(() => s.evaluate(() => window.tvaNosar.resa?.t > 1), 15000)) !== null);
  else kolla('spelet kommer tillbaka till startskärmen', (await tills(() => s.locator('#nytt').isVisible().catch(() => false), 25000)) !== null && !(await s.locator('#fortsatt').isVisible()));
  kolla('bilden är lätt nog att rita', r.flest <= 200 && r.tungast <= 800000, r.text());
}
/** Finalen slutar inte på den vanliga skärmen. Bakom den sista dörren spelas slutet, segerskärmen räknar godiset från alla kapitel, och sedan bär det av hem. */
async function slutet(s, bild, r) {
  const resa = () => s.evaluate(() => { const { resa: q, info } = window.tvaNosar; return { ...info(), del: q?.del, t: q?.t, antal: q?.segern?.antal, landade: q?.segern?.landade }; });
  const i = async (del, ms) => (await tills(async () => { const q = await resa(); r.rakna(q); return q.del === del; }, ms)) !== null, bilden = (n, namn) => s.screenshot({ path: `${bilder}${bild + n}-${namn}.png` });
  await s.evaluate(() => localStorage.setItem('tva-nosar-rekord', JSON.stringify({ ...JSON.parse(localStorage.getItem('tva-nosar-rekord') ?? '{}'), tradgarden: 80, storbygget: 60 })));
  kolla('slutet börjar när den sista dörren går upp', await i('rummet', 8000));
  await tills(async () => { const q = await resa(); r.rakna(q); return q.t > 8.6; }, 15000);
  await bilden(1, 'kramen');
  await hoppaOver(s);
  kolla('segerskärmen kommer', await i('segern', 3000));
  await vanta(2600);
  for (let n = 0; n < 8; n++) await s.keyboard.press('Space');
  await bilden(2, 'godisregnet');
  kolla('allt godis från alla kapitel räknas', (await tills(async () => { const q = await resa(); r.rakna(q); return q.antal > 140 && q.landade === q.antal && +(await s.locator('.segern .tal span').textContent()) === q.antal; }, 15000)) !== null, `${(await resa()).antal} ben`);
  await bilden(3, 'segern');
  kolla('sedan åker de hem', await i('hemat', 12000));
  await vanta(4500);
  await bilden(4, 'hemresan');
  kolla('och det blir morgon', await i('morgonen', 20000));
  await vanta(16500);
  await bilden(5, 'morgonen');
  kolla('spelet kommer tillbaka till startskärmen', (await tills(() => s.locator('#nytt').isVisible().catch(() => false), 25000)) !== null && !(await s.locator('#fortsatt').isVisible()));
  kolla('bilden är lätt nog att rita', r.flest <= 200 && r.tungast <= 800000, r.text());
}
const DELAR = {
  async styrning() {
    // Vart tionde paket från telefon A tappas.
    const tappa = (p) => p.addInitScript(() => {
      let n = 0;
      const send = RTCDataChannel.prototype.send;
      RTCDataChannel.prototype.send = function (d) { if (this.label === 'snabb' && ++n % 10 === 0) return; return send.call(this, d); };
    });
    const { s, a, b, ok, tid } = await tva({ forA: async (p) => (await tappa(p), await lyssnaSkall(p)), forB: lyssnaSkall });
    const tj = [(await hund(s, 0)).info.tjanst, (await hund(s, 1)).info.tjanst];
    kolla('två telefoner ansluter på under 15 s', ok !== null && tid < 15, `${tid.toFixed(1)} s, ${tj.join(' och ')}`);
    kolla('PeerJS är första vägen', tj.every((t) => t === 'PeerJS'));
    await vanta(1200);
    const hej = [await skallen(a), await skallen(b)];
    kolla('hunden hälsar ur sin telefon när den har valts', hej.every((q) => q.length === 1 && q[0][2] === 'running') && hej[0][0][1] < hej[1][0][1], JSON.stringify(hej));
    await Promise.all([s.screenshot({ path: `${bilder}3-spel.png` }), a.screenshot({ path: `${bilder}4-echo.png` }), b.screenshot({ path: `${bilder}5-kada.png` })]);
    kolla('båda telefonerna har en hoppknapp och en handlingsknapp, och en liten knapp tillbaka till vattenskålen', (await Promise.all([a, b].map(async (t) => (await t.locator('.falt.hopp').count()) === 1 && (await t.locator('.falt.formaga').count()) === 1 && (await t.locator('button').count()) === 1 && (await t.locator('button.hem').count()) === 1))).every(Boolean));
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
    const hoppet = await b.locator('.falt.hopp').boundingBox(), handling = await a.locator('.falt.formaga').boundingBox();
    const hopp0 = (await hund(s, 1)).antalHopp, f0 = (await hund(s, 0)).antalFormaga;
    await Promise.all([
      (async () => { for (let i = 0; i < 5; i++) { await fb.ner(2, hoppet.x + hoppet.width / 2, hoppet.y + hoppet.height / 2); await vanta(60); await fb.upp(2); await vanta(640); } })(),
      (async () => { for (let i = 0; i < 5; i++) { await fa.ner(2, handling.x + handling.width / 2, handling.y + handling.height / 2); await vanta(50); await fa.upp(2); await vanta(900); } })(),
    ]);
    const hopp = (await hund(s, 1)).antalHopp - hopp0, f = (await hund(s, 0)).antalFormaga - f0;
    kolla('fem hopptryck med spaken nere ger fem hopp', hopp === 5, `${hopp}`);
    kolla('fem förmågetryck med tappade paket ger fem skall', f === 5, `${f}, ${(await hund(s, 0)).info.tappade} paket tappade`);
    const ur = [await skallen(a), await skallen(b)];
    kolla('skallen hörs ur den hundens telefon, inte ur vännens, och snart efter trycket', ur[0].length >= 4 && ur[0].length <= 5 && !ur[1].length && ur[0].every((q) => q[0] < 250), `${ur.map((q) => q.length).join(' och ')}, efter ${ur[0].map((q) => Math.round(q[0])).join(', ')} ms`);
    await fb.upp(1);
    await vanta(250);
    // En iPhone glömmer ibland att säga att en tumme har lyfts. Då får spaken inte sitta kvar framåt.
    const fart = async (i) => { const h = await hund(s, i); return [h.vx, h.vz]; };
    await b.evaluate(() => window.addEventListener('pointerup', (e) => e.stopImmediatePropagation(), { capture: true }));
    await b.evaluate(() => window.addEventListener('lostpointercapture', (e) => e.stopImmediatePropagation(), { capture: true }));
    await fb.ner(1, 150, 180);
    await fb.dra(1, 150, 120);
    await vanta(250);
    const [, framat] = await fart(1);
    await fb.upp(1);
    await vanta(350);
    kolla('spaken släpper även när telefonen glömmer säga till', framat < -1 && Math.hypot(...(await fart(1))) < 0.1, `${framat.toFixed(1)} m/s innan`);
    // Tummen har glidit långt förbi spaken. Då räcker det att dra tillbaka lite för att hunden ska vända.
    await fb.ner(3, 150, 300);
    await fb.dra(3, 150, 100);
    await vanta(150);
    await fb.dra(3, 150, 190);
    await vanta(350);
    kolla('spaken följer med tummen, så att hunden vänder direkt', (await fart(1))[1] > 1, `${(await fart(1))[1].toFixed(1)} m/s`);
    await fb.upp(3);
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
    kolla('med två telefoner börjar spelet utan att någon trycker på Fortsätt', await tryckStart(s, '#nytt', undefined, 0, true).then(() => true, () => false));
    kolla('ingen QR-kod under spelet när båda har en telefon', !(await s.locator('#panel').isVisible()));

    // Telefon b försvinner igen. Då går det att släppa hunden på spelskärmen, och b får veta det när den vaknar.
    kolla('ingen telefonknapp under spelet', (await s.getByText('Telefoner', { exact: true }).count()) === 0);
    const b2cdp = await kb.newCDPSession(b2);
    await b2cdp.send('Debugger.enable');
    await b2cdp.send('Debugger.pause');
    await s.locator('#avbrott .tappad').waitFor({ timeout: 10000 });
    // Den tredje telefonen, som väntade, får nu välja den tappade hunden direkt.
    await c.click('[data-hund="1"]', { timeout: 20000 });
    kolla('en ny telefon tar över den tappade hunden', (await tills(async () => (await hund(s, 1)).status === 'ansluten')) !== null);
    kolla('och spelet går vidare', (await tills(() => s.locator('#avbrott').isHidden(), 4000)) !== null);
    await b2cdp.send('Debugger.disable');
    kolla('den gamla telefonen får veta att den har blivit ersatt', (await tills(() => b2.getByText(/Hunden är ledig|Båda hundarna är tagna/).isVisible())) !== null);
    // Går man vidare utan telefon tar datorn hunden. Den gamla telefonen stängs först: står den och väntar får den annars tillbaka sin hund, och det är rätt.
    await b2.close();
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
    kolla('utan telefon har tangenterna Kåda och datorn Echo från början', (await s.evaluate(() => window.tvaNosar.dator)) === 0);
    const x0 = (await hund(s, 0)).x;
    await s.keyboard.down('KeyA');
    await vanta(500);
    await s.keyboard.up('KeyA');
    kolla('de gamla tangenterna flyttar inte Echo', Math.abs((await hund(s, 0)).x - x0) < 0.3);
    const k0 = (await hund(s, 1)).x;
    await s.keyboard.down('ArrowLeft');
    await tills(async () => (await hund(s, 1)).x < k0 - 6, 5000);
    await s.keyboard.up('ArrowLeft');
    await vanta(900);
    let [e, k] = [await hund(s, 0), await hund(s, 1)];
    kolla('datorns hund följer den som styrs med tangenterna', k.x < k0 - 6 && Math.hypot(e.x - k.x, e.z - k.z) < 3.4, `${(k0 - k.x).toFixed(1)} m bort och ${Math.hypot(e.x - k.x, e.z - k.z).toFixed(1)} m isär`);
    // Den som spelar själv har koden uppe till vänster, så att en till kan hoppa in.
    const ruta = s.locator('#panel'), r = await ruta.boundingBox();
    kolla('en liten QR-kod uppe till vänster när man spelar själv', (await ruta.isVisible()) && r.x < 60 && r.y < 60 && r.width < 240, `${Math.round(r.width)} px bred`);
    await s.screenshot({ path: `${bilder}11-dator.png` });
    kolla('inga bilder eller namn på hundarna', (await s.locator('.robot, .hund').count()) === 0);
    // En telefon tar datorns hund: datorn släpper den, eftersom tangenterna har Kåda.
    const t = await telefon();
    await anslut(t, await s.evaluate(() => window.tvaNosar.adress), 0, 'stor');
    kolla('en telefon går före datorn', (await tills(async () => (await s.evaluate(() => window.tvaNosar.dator)) === null && (await hund(s, 0)).status === 'ansluten')) !== null);
    const gron = (await ruta.getAttribute('class')).includes('ja');
    kolla('QR-koden blir grön när någon hoppar in, och försvinner sedan', gron && (await tills(() => ruta.isHidden(), 5000)) !== null);
    // En ensam telefon kopplas på skärmen före spelet. Datorn tar den andra hunden, och spelet börjar utan att vänta på fler.
    // Räknar låsen som håller skärmen vaken: den som styr med telefonen rör aldrig spelskärmen.
    const s2 = await skarm((s) => s.addInitScript(() => {
      window.vakna = 0;
      Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => (window.vakna++, { released: false, release: async () => window.vakna-- }) } });
    }), '', async (s) => {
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
      // Safari säger bara ja precis efter ett tryck. Därför hålls skärmen vaken redan från det första trycket i menyn.
      kolla('skärmen hålls vaken redan i menyn', (await s.evaluate(() => window.vakna)) === 1);
    });
    kolla('skärmen hålls vaken när spelet har börjat', (await tills(() => s2.evaluate(() => window.vakna === 1))) !== null);
    kolla('datorn tar den lediga hunden', (await tills(() => s2.evaluate(() => window.tvaNosar.dator === 0))) !== null);
    kolla('öppningen börjar efter Fortsätt', (await tills(() => s2.evaluate(() => window.tvaNosar.oppning?.t > 1))) !== null);
    await hoppaOver(s2);
    kolla('en telefon räcker för att spela', (await tills(() => s2.evaluate(() => window.tvaNosar.lage === 'spel' && window.tvaNosar.dator === 0))) !== null);
    kolla('och QR-koden finns kvar för den som vill vara Echo', (await tills(() => s2.locator('#panel').isVisible(), 8000)) !== null);
  },

  // Öppningsscenen, rubriken, sparningen och menyerna.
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
    const stor = () => s.locator('#panel').getAttribute('class').then((k) => k.includes('stor'));
    kolla('QR-koden kommer fram när skylten är borta, och blir stor om ingen spelar', (await tills(() => s.locator('#panel').isVisible(), 2000)) !== null && !(await stor()) && (await tills(stor, 12000)) !== null);
    await s.keyboard.press('ArrowLeft');
    kolla('och liten igen när någon gör det', (await tills(async () => !(await stor()), 2000)) !== null && (await s.locator('#panel').isVisible()));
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
    await s.keyboard.press('ArrowLeft');
    kolla('Fortsätt tar vid utan öppning', (await tills(async () => (await lage()) === 'spel')) !== null && skal > 0 && (await tills(() => s.evaluate((n) => window.tvaNosar.varld.skal === n, skal), 5000)) !== null, `skål ${skal}`);
    await s.reload();
    await tryckStart(s);
    kolla('Starta nytt spelar öppningen även med en sparning', (await lage()) === 'oppning');
    await tills(() => s.evaluate(() => window.tvaNosar.oppning?.t > 1));
    await ingenKnappHoppar(s, 'öppningen');
    await hoppaOver(s);
    kolla('spelet börjar om från början', (await tills(() => s.evaluate(() => !window.tvaNosar.oppning && window.tvaNosar.varld.skal === 0), 3000)) !== null);
    // Ett tryck räknas som en spelare. Därför kommer det här efter kollen av QR-koden.
    await s.locator('#rubrik').waitFor();
    const plats = () => s.evaluate(() => window.tvaNosar.varld.hundar.map((h) => [h.x, h.z]));
    const p0 = await plats();
    await s.keyboard.down('ArrowUp');
    await vanta(900);
    const p1 = await plats(), skylt = await s.locator('#rubrik').isVisible();
    await s.keyboard.up('ArrowUp');
    kolla('hundarna väntar tills skylten är borta', skylt && p0.every(([x, z], i) => Math.hypot(x - p1[i][0], z - p1[i][1]) < 0.05));
    // Esc pausar och frågar. Samma tangent igen spelar vidare, och Avsluta leder till startskärmen.
    const steg = () => s.evaluate(() => window.tvaNosar.varld.stegNr), ruta = s.locator('#avsluta');
    await s.keyboard.press('Escape');
    await ruta.waitFor({ timeout: 3000 });
    const n0 = await steg();
    await vanta(500);
    await s.screenshot({ path: `${bilder}24-avsluta.png` });
    const stod = (await steg()) === n0;
    await s.keyboard.press('Escape');
    kolla('Esc pausar spelet, och Esc igen spelar vidare', stod && (await tills(async () => (await ruta.isHidden()) && (await steg()) > n0, 3000)) !== null);
    // Utan tangentbord: den som rör skärmen får fram bakåtknappen en stund.
    const knapp = s.locator('#ut'), dold = await knapp.isHidden();
    await s.mouse.click(900, 500);
    await knapp.click();
    await ruta.waitFor({ timeout: 3000 });
    await s.click('#stanna');
    await s.keyboard.press('Space');
    const vidare = await ruta.isHidden();
    await s.mouse.move(700, 400);
    kolla('den som rör skärmen får fram bakåtknappen, och den försvinner igen', dold && vidare && (await knapp.isVisible()) && (await tills(() => knapp.isHidden(), 6000)) !== null);
    await s.keyboard.press('Escape');
    await s.keyboard.press('ArrowRight');
    await s.keyboard.press('Enter');
    kolla('Avsluta leder till startskärmen', (await tills(() => s.locator('#nytt').isVisible().catch(() => false), 15000)) !== null);
    // Varje kapitel har ett kort, även de som inte är byggda än. Bakåtknappen och Esc går ett steg åt gången.
    await s.click('#nytt');
    await s.waitForSelector('#kapitel:visible');
    await vanta(900);
    await s.screenshot({ path: `${bilder}25-kapitel.png` });
    const kort = await s.evaluate(() => ({
      alla: document.querySelectorAll('#kapitel .kort > *').length,
      las: document.querySelectorAll('#kapitel .last').length,
      titlar: [...document.querySelectorAll('#kapitel .kort b')].filter((b) => b.textContent && b.scrollWidth <= b.clientWidth).length,
      bilder: [...document.querySelectorAll('#kapitel .kort button')].map((b) => b.querySelector('img').naturalWidth),
      minst: Math.min(...[...document.querySelectorAll('#kapitel h2, #kapitel b, #kapitel .nr')].map((e) => parseFloat(getComputedStyle(e).fontSize))),
    }));
    kolla('ett kort med titel för varje kapitel, med hänglås på dem som inte är klara', kort.alla === 10 && kort.titlar === 10 && kort.bilder.length + kort.las === 10 && kort.bilder.every((b) => b > 0) && kort.minst >= 40, JSON.stringify(kort));
    await s.locator('#kapitel .kort button').first().click();
    await s.waitForSelector('#vidare:visible');
    await s.click('#tillbaka');
    const kapitlen = await s.locator('#kapitel').isVisible();
    await s.keyboard.press('Escape');
    kolla('bakåtknappen och Esc går ett steg tillbaka', kapitlen && (await s.locator('#nytt').isVisible()) && !(await s.locator('#tillbaka').isVisible()));
    await tryckStart(s);
    kolla('kortet startar kapitlet med sin scen', (await tills(() => s.evaluate(() => window.tvaNosar.oppning?.t > 0.5), 8000)) !== null);
    const s2 = await skarm(undefined, '');
    kolla('utan sparning finns bara Starta nytt', s2.fortsattSyntes === false);
  },

  // Hela trädgården i det riktiga spelet: datorn har Echo, testet spelar Kåda.
  async varld1() {
    const s = await skarm(undefined, '');
    await tills(() => s.evaluate(() => window.tvaNosar.oppning?.t > 1));
    await hoppaOver(s);
    await tills(() => s.evaluate(() => window.tvaNosar.lage === 'spel' && !window.tvaNosar.oppning));
    await s.keyboard.press('ArrowLeft');
    await s.locator('#rubrik').waitFor({ state: 'hidden' });
    const r = await spelaKapitel(s, 30), { rakna } = r;
    kolla('datorn och en spelare klarar hela trädgården', r.klar, r.text());
    // Först räknas benen, sedan går spelet vidare av sig självt.
    kolla('slutskärmen visas i trädgården', (await tills(() => s.locator('#slut').isVisible(), 6000)) !== null && !(await s.evaluate(() => window.tvaNosar.resa)));
    const rutan = () => s.evaluate(() => {
      const [r, h, m] = ['#slut > div', '#slut h2', '#slut .vidare'].map((q) => document.querySelector(q).getBoundingClientRect());
      return { hojd: r.height, mitt: r.top + r.height / 2 - innerHeight / 2, rubrik: h.top, matare: m.height, syns: +getComputedStyle(document.querySelector('#slut .vidare')).opacity, antal: +document.querySelector('#slut .tal span').textContent };
    });
    await vanta(1300);
    const raknar = await rutan();
    await s.screenshot({ path: `${bilder}30a-raknar.png` });
    await tills(async () => (await rutan()).syns === 1, 6000);
    await vanta(700);
    const framme = await rutan();
    kolla('mätaren kommer fram först när godiset är räknat', raknar.syns === 0 && raknar.matare < 1 && framme.matare > 20 && framme.hojd > raknar.hojd + 40, JSON.stringify([raknar, framme]));
    kolla('rutan växer nedåt och hamnar mitt i bilden', Math.abs(raknar.rubrik - framme.rubrik) < 2 && Math.abs(framme.mitt) < 2);
    await s.screenshot({ path: `${bilder}30b-slut.png` });
    const ben = await s.evaluate(() => ({ antal: +document.querySelector('#slut .tal span').textContent, av: window.tvaNosar.varld.samlat, lyser: document.querySelectorAll('#slut .fick').length, knappar: document.querySelectorAll('#slut button').length }));
    kolla('slutskärmen räknar rätt och har ingen knapp', ben.antal === ben.av && ben.lyser === [30, 60, 90].filter((q) => ben.av >= q).length && !ben.knappar, JSON.stringify(ben));
    kolla('resan till nästa kapitel börjar efter ylet', (await tills(() => s.evaluate(() => window.tvaNosar.resa?.t > 1), 12000)) !== null);
    await s.screenshot({ path: `${bilder}31-resan.png` });
    await tills(async () => (rakna(await s.evaluate(() => window.tvaNosar.info())), s.evaluate(() => window.tvaNosar.resa.t > 13)), 20000);
    await s.screenshot({ path: `${bilder}32-traktorn.png` });
    await hoppaOver(s);
    kolla('nästa kapitels skylt landar', (await tills(() => s.locator('#rubrik').isVisible(), 5000)) !== null, await s.locator('#rubrik').innerText());
    await vanta(900);
    await s.screenshot({ path: `${bilder}33-skylten.png` });
    rakna(await s.evaluate(() => window.tvaNosar.info()));
    kolla('kapitel 2 börjar av sig självt', (await tills(() => s.evaluate(() => window.tvaNosar?.lage === 'spel' && !window.tvaNosar.resa && window.tvaNosar.varld.bana.nr === 'Kapitel 2'), 25000)) !== null);
    kolla('bilden är lätt nog att rita', r.flest <= 200 && r.tungast <= 800000, r.text());
  },

  // Hela kapitlet från kortet: scenen först, sedan allt fram till slutskärmen.
  varld2: () => helaKapitlet(2),
  varld3: () => helaKapitlet(3),
  varld4: () => helaKapitlet(4),
  varld5: () => helaKapitlet(5),
  varld6: () => helaKapitlet(6),
  varld7: () => helaKapitlet(7),
  varld8: () => helaKapitlet(8),
  varld9: () => helaKapitlet(9),
  varld10: () => helaKapitlet(10),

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

  // Spelet öppnat på en telefon: spaken och knapparna ligger på spelskärmen, och en vän kan ta den andra hunden med sin telefon.
  async pek() {
    const s = await telefon(), fram = () => s.evaluate(() => document.getElementById('pek', 'platta').classList.contains('fram')), styr = () => s.evaluate(() => ({ ...window.tvaNosar.pek.styr, hund: window.tvaNosar.pek.hund, dator: window.tvaNosar.dator })), en = (i) => s.locator('#koppla .en').nth(i);
    await s.goto(bas);
    await s.tap('#nytt');
    await s.locator('#kapitel .kort > *').nth(0).tap();
    await s.waitForSelector('#vidare:visible');
    kolla('den som spelar på telefonen har den stora hunden från början', (await en(1).innerText()).includes('Du spelar') && (await en(0).innerText()).includes('Byt till'));
    await en(0).tap();
    kolla('ett tryck på den andra hunden byter', (await tills(async () => (await en(0).innerText()).includes('Du spelar') && (await styr()).dator === 1, 3000)) !== null);
    await s.screenshot({ path: `${bilder}14-pek-valj.png` });
    // Vännen tar just den hund som var vald. Då får den som spelar på skärmen den andra.
    const van = await telefon();
    await anslut(van, await s.evaluate(() => window.tvaNosar.adress), 0);
    kolla('tar vännen samma hund får man den andra', (await tills(async () => (await en(1).innerText()).includes('Du spelar') && (await en(0).innerText()).includes('Telefon kopplad'), 15000)) !== null);
    await s.tap('#vidare');
    await tills(() => s.evaluate(() => !!window.tvaNosar.oppning), 15000);
    await vanta(1500);
    kolla('inga knappar syns i en scen', !(await fram()));
    await hoppaOver(s);
    await tills(fram, 25000);
    await s.locator('#rubrik').waitFor({ state: 'hidden' });
    kolla('båda hundarna har en spelare', (await styr()).dator === null);
    const f = await fingrar(s), v = await fingrar(van), fore = [await hund(s, 0), await hund(s, 1)];
    await Promise.all([f.ner(1, 120, 250), v.ner(1, 150, 180)]);
    await Promise.all([f.dra(1, 120, 190), v.dra(1, 150, 120)]);
    await vanta(700);
    const efter = [await hund(s, 0), await hund(s, 1)];
    kolla('båda styr var sin hund samtidigt', fore[0].z - efter[0].z > 1 && fore[1].z - efter[1].z > 1, `${(fore[0].z - efter[0].z).toFixed(1)} och ${(fore[1].z - efter[1].z).toFixed(1)} m`);
    await v.upp(1);
    // Hoppet går medan spaken hålls, och släpps för sig.
    await f.ner(2, 690, 240);
    const hojd = await tills(async () => (await hund(s, 1)).y > efter[1].y + 0.4, 1500);
    await s.screenshot({ path: `${bilder}15-pek-spel.png` });
    await f.upp(2);
    const kvar = await styr();
    kolla('hoppet går med spaken framåt, och spaken är kvar när hoppknappen släpps', hojd !== null && !kvar.hallerHopp && kvar.z < -0.9, JSON.stringify(kvar));
    // Vrids telefonen medan tummen ligger kvar väntar spelet och hunden stannar.
    await s.setViewportSize({ width: 342, height: 750 });
    await vanta(400);
    const vriden = await hund(s, 1);
    await vanta(400);
    kolla('en stående telefon visar hur man vrider den, och då väntar spelet', (await s.locator('#vrid').isVisible()) && !(await fram()) && (await styr()).z === 0 && Math.abs((await hund(s, 1)).z - vriden.z) < 0.01);
    await f.upp(1);
    await s.setViewportSize({ width: 750, height: 342 });
    kolla('och sedan går det vidare', (await tills(fram, 3000)) !== null && !(await s.locator('#vrid').isVisible()));
    const a = await s.evaluate(() => { const q = (e) => document.querySelector(e).getBoundingClientRect(), u = q('#ut'), h = q('#pek .hem'), n = q('#skatt'); return { ut: [u.x, u.right, u.width], hem: [h.x, h.width], skatt: n.right }; });
    kolla('de små knapparna ligger bredvid varandra och är stora nog för en tumme', a.ut[1] < a.hem[0] && a.ut[2] >= 40 && a.hem[1] >= 40 && a.skatt <= 750, JSON.stringify(a));
    // En hund bakom en knapp syns genom den.
    const vajer = () => s.evaluate(() => document.querySelector('#pek .hopp').classList.contains('vajer')), innan = await vajer();
    await s.evaluate(() => { const { vy } = window.tvaNosar, q = document.querySelector('#pek .hopp').getBoundingClientRect(); vy.riktig = vy.iBild; vy.iBild = () => [q.x + 30, q.y + 30]; });
    await vanta(400);
    kolla('knappen blir genomskinlig när en hund hamnar under den', !innan && (await vajer()));
    await s.evaluate(() => { const { vy } = window.tvaNosar; vy.iBild = vy.riktig; });
    // Vännens telefon försvinner: samma skärm som på tv:n, och sedan tar datorn hunden.
    await van.context().close();
    kolla('försvinner vännen frågar spelet', (await tills(() => s.locator('#avbrott #vidare').isVisible(), 20000)) !== null && !(await fram()));
    await vanta(500);
    await s.screenshot({ path: `${bilder}16-pek-avbrott.png` });
    await s.tap('#vidare');
    kolla('och går vidare med datorn', (await tills(async () => (await fram()) && (await styr()).dator === 0, 5000)) !== null);
    // Läggs sidan på hemskärmen väljer telefonen själv bland ikonerna. Alla ska vara hundarna, fyrkantiga och utan genomskinliga hörn.
    for (const sida of ['', 'kontroll.html']) {
      await s.goto(new URL(sida, bas).href);
      const ikoner = await s.evaluate(() => Promise.all([...document.querySelectorAll('link[rel*=icon]')].map(async (l) => {
        const b = new Image(), c = document.createElement('canvas'), g = c.getContext('2d');
        b.src = l.href;
        await b.decode();
        c.width = c.height = b.naturalWidth;
        g.drawImage(b, 0, 0);
        return { rel: l.rel, png: /\.png$/.test(l.href), b: b.naturalWidth, h: b.naturalHeight, sagd: l.sizes.value, tat: g.getImageData(0, 0, c.width, c.height).data.every((q, n) => n % 4 !== 3 || q === 255) };
      })));
      kolla(`${sida || 'spelet'} har hundarna som ikon överallt`, ikoner.length === 3 && ikoner.every((q) => q.png && q.tat && q.b === q.h && q.sagd === `${q.b}x${q.h}`) && ikoner.some((q) => q.rel === 'apple-touch-icon' && q.b >= 180), JSON.stringify(ikoner));
    }
    // En dator får aldrig knappar på skärmen.
    const d = await skarm();
    kolla('en dator har inga knappar på skärmen', await d.evaluate(() => !window.tvaNosar.pek && !document.getElementById('pek', 'platta') && !document.documentElement.classList.contains('telefon')));
  },
  // Spelet på en surfplatta: den som rör skärmen spelar där, men den kan också bara vara skärm.
  async platta() {
    const s = await surfplatta(), fram = () => s.evaluate(() => document.getElementById('pek').classList.contains('fram')), laget = () => s.evaluate(() => ({ hund: window.tvaNosar.pek.hund, vald: window.tvaNosar.pek.vald, dator: window.tvaNosar.dator })), en = (i) => s.locator('#koppla .en').nth(i);
    const tillVal = async () => { await s.goto(bas); await s.tap('#nytt'); await s.locator('#kapitel .kort > *').nth(0).tap(); await s.waitForSelector('#vidare:visible'); };
    const iSpel = async () => { await s.tap('#vidare'); await tills(() => s.evaluate(() => !!window.tvaNosar.oppning), 15000); await hoppaOver(s); await tills(() => s.evaluate(() => window.tvaNosar.lage === 'spel' && !window.tvaNosar.oppning), 25000); await s.locator('#rubrik').waitFor({ state: 'hidden' }); await vanta(400); };
    await tillVal();
    kolla('den som spelar ensam på surfplattan har den stora hunden', (await en(1).innerText()).includes('Du spelar') && (await en(0).innerText()).includes('Byt till'));
    await s.screenshot({ path: `${bilder}17-platta-valj.png` });
    await iSpel();
    kolla('spaken och knapparna ligger framme på surfplattan', await fram());
    const f = await fingrar(s), fore = await hund(s, 1);
    await f.ner(1, 170, 600);
    await f.dra(1, 170, 520);
    await f.ner(2, 1060, 620);
    const hojd = await tills(async () => (await hund(s, 1)).y > fore.y + 0.4, 1500);
    await vanta(500);
    await s.screenshot({ path: `${bilder}18-platta-spel.png` });
    const efter = await hund(s, 1);
    await f.upp(2);
    await f.upp(1);
    kolla('hunden springer och hoppar samtidigt', fore.z - efter.z > 1 && hojd !== null, `${(fore.z - efter.z).toFixed(1)} m`);
    const lador = await s.evaluate(() => ['#panel', '#ut', '#pek .hem', '#skatt', '#pek .spak', '#pek .hopp', '#pek .formaga'].map((e) => { const q = document.querySelector(e).getBoundingClientRect(); return [e, q.x, q.y, q.right, q.bottom].map((v) => (typeof v === 'number' ? Math.round(v) : v)); }));
    const krockar = lador.flatMap((a, n) => lador.slice(n + 1).filter((b) => !(a[0].includes('hopp') && b[0].includes('formaga')) && a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4]).map((b) => `${a[0]} och ${b[0]}`));
    kolla('inget ligger på något annat, och allt ryms', !krockar.length && lador.every((q) => q[1] >= 0 && q[2] >= 0 && q[3] <= 1180 && q[4] <= 820), krockar.join() || JSON.stringify(lador));
    // Nu står surfplattan på bordet, och en telefon styr.
    await tillVal();
    const van = await telefon();
    await anslut(van, await s.evaluate(() => window.tvaNosar.adress), 1);
    kolla('en telefon tar den stora, och den lilla är ledig att spela på skärmen', (await tills(async () => (await en(1).innerText()).includes('Telefon kopplad') && (await en(0).innerText()).includes('Spela på skärmen'), 15000)) !== null);
    await iSpel();
    kolla('rör ingen surfplattan är den bara skärm, och datorn har den andra hunden', !(await fram()) && (await laget()).dator === 0, JSON.stringify(await laget()));
    await s.screenshot({ path: `${bilder}19-platta-skarm.png` });
    await s.touchscreen.tap(600, 500);
    kolla('ett tryck på skärmen ger den lediga hunden', (await tills(async () => (await fram()) && (await laget()).dator === null, 3000)) !== null, JSON.stringify(await laget()));
    await s.evaluate(() => (window.tvaNosar.pek.still = 60));
    kolla('och datorn tar över igen när ingen har rört den på länge', (await tills(async () => !(await fram()) && (await laget()).dator === 0, 3000)) !== null, JSON.stringify(await laget()));
    const van2 = await telefon();
    await anslut(van2, await s.evaluate(() => window.tvaNosar.adress), 0);
    kolla('med två telefoner finns inga knappar på surfplattan', (await tills(async () => (await laget()).dator === null, 15000)) !== null && !(await fram()));
    await s.touchscreen.tap(600, 500);
    await vanta(300);
    kolla('inte ens när någon rör den', !(await fram()));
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
