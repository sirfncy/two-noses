// Startar varje kapitel från sitt kort och spolar igenom scenen dit i det färdiga bygget: npm run build && npm run scener
// Går på en minut. Säger till om något går sönder i webbläsaren, om scenen inte leder in i spelet, om kameran inte är hos hundarna när spelet börjar eller om en bild är för tung.
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const ANROP = 200, TRIANGLAR = 800_000, SAMTIDIGT = 3, LANGST = 30; // m från kameran till hundarna när spelet börjar
const server = await preview({ preview: { port: 4390 }, logLevel: 'error' }), adress = server.resolvedUrls.local[0];
const webb = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] });
let fel = 0;

async function prova(nr) {
  const sida = await webb.newPage({ viewport: { width: 960, height: 540 } }), klagomal = [];
  sida.on('pageerror', (e) => klagomal.push((e.stack ?? e.message).split('\n').slice(0, 3).join(' ')));
  // Klockan går för hand så snart scenen har börjat, så att den kan spolas.
  await sida.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    let ko = [], t = 0, forHand = false;
    window.requestAnimationFrame = (f) => (forHand ? ko.push(f) : raf((nu) => ((t = nu), forHand ? ko.push(f) : f(nu))));
    window.stanna = () => (forHand = true);
    window.bilder = (n) => {
      let mest = 0, tyngst = 0;
      for (let i = 0; i < n; i++) {
        t += 1000 / 60;
        const nu = ko;
        ko = [];
        nu.forEach((f) => f(t));
        const q = window.tvaNosar.info();
        (mest = Math.max(mest, q.calls)), (tyngst = Math.max(tyngst, q.triangles));
      }
      return [mest, tyngst, window.tvaNosar.lage === 'spel' && !window.tvaNosar.resa];
    };
    // Hur långt kameran är från hundarna som längst under de här bilderna.
    window.avstandet = (n) => {
      let langst = 0;
      for (let i = 0; i < n; i++) {
        window.bilder(1);
        const { x, y, z } = window.tvaNosar.vy.kam.position, h = window.tvaNosar.varld.hundar;
        langst = Math.max(langst, Math.hypot(x - (h[0].x + h[1].x) / 2, y - (h[0].y + h[1].y) / 2, z - (h[0].z + h[1].z) / 2));
      }
      return langst;
    };
  });
  let mest = 0, tyngst = 0, framme = false, sekunder = 0, borta = 0;
  try {
    await sida.goto(adress);
    await sida.waitForSelector('#nytt:visible', { timeout: 60000 });
    await sida.click('#nytt');
    await sida.locator('#kapitel .kort > button').nth(nr - 1).click();
    await sida.click('#vidare');
    // Kapitel 1 börjar i hallen, som inte är en resa.
    await sida.waitForFunction((n) => (n === 1 ? window.tvaNosar.lage !== 'meny' : window.tvaNosar.resa?.t > 0.02), nr, { timeout: 60000 });
    await sida.evaluate(() => window.stanna());
    await sida.waitForTimeout(300);
    for (; sekunder < 120 && !framme && !klagomal.length; sekunder++) {
      const [a, b, c] = await sida.evaluate(() => window.bilder(60));
      (mest = Math.max(mest, a)), (tyngst = Math.max(tyngst, b)), (framme = c);
      await sida.waitForTimeout(5);
    }
    if (framme) borta = await sida.evaluate(() => window.avstandet(120));
  } catch (e) {
    klagomal.push(e.message.split('\n')[0]);
  }
  if (!framme && !klagomal.length) klagomal.push('scenen tar aldrig slut');
  if (borta > LANGST) klagomal.push('kameran är inte hos hundarna när spelet börjar');
  if (mest > ANROP || tyngst > TRIANGLAR) klagomal.push('bilden är för tung');
  if (klagomal.length) fel++;
  console.log(`${klagomal.length ? 'FEL' : 'OK '} kapitel ${nr}: ${sekunder} s, ${mest} ritanrop, ${tyngst} trianglar, kameran ${borta.toFixed(0)} m bort ${klagomal.join(' | ')}`);
  await sida.close();
}

const ko = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
await Promise.all(Array.from({ length: SAMTIDIGT }, async () => { for (let nr; (nr = ko.shift()); ) await prova(nr); }));
await webb.close();
await server.close();
process.exit(fel ? 1 : 0);
