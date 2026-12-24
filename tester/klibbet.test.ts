import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { fabrik } from '../src/regler/fabriken';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { godisfabriken as bana } from '../src/varldar/godisfabriken';
import { mot, spelare, stall } from './spela';

/** Sockerklibbet: pölen vid klon och floden efter rutschkanan. */
const { skapa, vidSkal, spela } = spelare(bana), F = INST.fabrik.klibb, [E, K] = [0, 1] as const;
const tryck = (s: Partial<Styrning>): Styrning => ({ ...STILLA, ...s }), FRAM = tryck({ z: -1 }), HALL = tryck({ hallerFormaga: true });
/** I degrummet, nere vid floden, med det som ska vara löst innan. */
async function vidFloden(x: [number, number] = [-1.2, 1.2], z: [number, number] = [-181.2, -181.2]) {
  const v = await skapa(vidSkal(1, lostaFore(bana, 2).filter((q) => q !== 'klibbet'))), f = fabrik(v), { flod } = f.klibbet.d;
  stall(v, E, x[0], z[0]);
  stall(v, K, x[1], z[1]);
  return { v, f, flod, kl: f.klibbet, e: v.hundar[E], k: v.hundar[K] };
}
/** Kör en stund, eller tills något har hänt. Svarar med tiden i sekunder. */
function kor(v: Varld, sek: number, styr: (n: number) => [Styrning, Styrning] = () => [STILLA, STILLA], till?: () => boolean) {
  for (let n = 0; n < sek * 60; n++) {
    if (till?.()) return n / 60;
    v.steg(styr(n));
  }
  return till?.() ? sek : -1;
}
/** Ett skall var n:e steg. */
const skaller = (n: number, var_ = 50): Styrning => tryck({ formaga: +(n % var_ === 0) });
const handelser = (v: Varld) => v.handelser.splice(0).map((h) => h.typ).filter((t) => t.startsWith('fabrik:'));

test('ingen kommer över floden själv, inte ens i fullt hopp', async () => {
  for (const i of [E, K] as const) for (const hopp of [false, true]) {
    const { v, flod } = await vidFloden(), h = v.hundar[i];
    stall(v, i ? E : K, 5, -164, 3);
    let langst = 0;
    kor(v, 25, (n) => { langst = Math.min(langst, h.z); const s = tryck({ z: -1, hopp: +(hopp && n % 40 < 3) }); return i ? [STILLA, s] : [s, STILLA]; });
    expect({ i, hopp, over: langst < flod.till - 0.2, klar: fabrik(v).klibbet.klar }).toEqual({ i, hopp, over: false, klar: false });
  }
});
test('den stora fastnar nästan på en gång, och den lilla kommer en bit till', async () => {
  const { v, kl, flod } = await vidFloden();
  kor(v, 3, () => [FRAM, FRAM], () => kl.hund.every((q) => q.fast));
  const langt = kl.hund.map((q) => flod.fran - q.z);
  expect(langt[K]).toBeLessThan(1.2);
  expect(langt[E]).toBeGreaterThan(2);
  expect(langt[E]).toBeLessThan(3.2);
});
test('ett skall räcker inte hela vägen, men två gör det, och skäller vännen i takt stannar hon aldrig', async () => {
  const forst = await vidFloden();
  kor(forst.v, 2, () => [STILLA, FRAM], () => forst.kl.hund[K].fast);
  expect(forst.kl.hund[K].fast).toBe(true);
  kor(forst.v, 4, (n) => [skaller(n, 9999), FRAM], () => forst.kl.hund[K].fast && forst.k.z < -184);
  expect({ fast: forst.kl.hund[K].fast, kvar: forst.k.z > forst.flod.till }).toEqual({ fast: true, kvar: true });
  // Vännen måste gå med en bit ut för att nå henne den andra gången.
  expect(Math.hypot(forst.k.x - forst.e.x, forst.k.z - forst.e.z)).toBeGreaterThan(INST.forma.radie);
  kor(forst.v, 1, () => [FRAM, FRAM]);
  kor(forst.v, 3, (n) => [skaller(n, 9999), FRAM], () => forst.k.z < forst.flod.till - 0.2);
  expect(forst.k.z).toBeLessThan(forst.flod.till);
  // I takt: skallet kommer precis innan skorna går sönder.
  const takt = await vidFloden();
  let satt = 0;
  kor(takt.v, 1, () => [STILLA, FRAM], () => takt.kl.hund[K].inne);
  const tid = kor(takt.v, 5, (n) => { satt += +takt.kl.hund[K].fast; return [tryck({ z: takt.e.z > takt.k.z + 4 ? -1 : 0, formaga: +(n % 66 < 2) }), FRAM]; }, () => takt.k.z < takt.flod.till - 0.2);
  expect(satt).toBe(0);
  expect(tid).toBeGreaterThan(1);
  expect(tid).toBeLessThan(3);
});
test('den lilla skäller loss vännen fast han själv sitter, men den stora kan inte dra så länge hon sitter fast', async () => {
  const { v, kl, k, e } = await vidFloden();
  kor(v, 3, () => [FRAM, FRAM], () => kl.hund.every((q) => q.fast));
  kor(v, 0.5, () => [STILLA, HALL]);
  expect({ fast: k.fast, drag: kl.hund[E].drag }).toEqual({ fast: '', drag: 0 });
  handelser(v);
  kor(v, 0.3, (n) => [skaller(n), STILLA]);
  expect({ E: kl.hund[E].fast, K: kl.hund[K].fast, typer: handelser(v) }).toEqual({ E: true, K: false, typer: ['fabrik:karamell'] });
  // När hon är över drar hon loss honom, och han landar bredvid henne på golvet.
  const over = kor(v, 6, (n) => [skaller(n), tryck({ z: k.z > -190.2 ? -1 : 0 })], () => k.z < -190 && k.paMarken);
  expect(over).toBeGreaterThan(0);
  const tid = kor(v, 3, () => [STILLA, HALL], () => !kl.hund[E].fast);
  expect(tid).toBeGreaterThan(0.4);
  expect(tid).toBeLessThan(1.5);
  kor(v, 1.2, () => [STILLA, STILLA]);
  expect({ e: e.paMarken && e.z < -189.4, nara: Math.hypot(e.x - k.x, e.z - k.z) < 2.6, klar: kl.klar }).toEqual({ e: true, nara: true, klar: true });
  expect(handelser(v)).toContain('fabrik:stelnar');
});
test('hjälper ingen smälter det av sig självt, snabbare om båda sitter, och det kostar bara vägen tillbaka', async () => {
  // Långt ifrån varandra kan ingen hjälpa: då går det fort.
  const isar = await vidFloden([-7, 7]);
  kor(isar.v, 3, () => [FRAM, FRAM], () => isar.kl.hund.every((q) => q.fast));
  const bada = kor(isar.v, 9, undefined, () => isar.kl.hund.every((q) => !q.fast));
  expect(bada).toBeGreaterThan(1.5);
  expect(bada).toBeLessThan(F.tva[0] + 1.5);
  kor(isar.v, 1);
  for (const h of isar.v.hundar) expect({ z: h.z > isar.flod.fran - 0.1 && h.z < -180, mark: h.paMarken }).toEqual({ z: true, mark: true });
  // Ensam sitter man lite längre, men aldrig tio sekunder.
  const ensam = await vidFloden();
  stall(ensam.v, K, 5, -164, 3);
  kor(ensam.v, 3, () => [FRAM, STILLA], () => ensam.kl.hund[E].fast);
  const tid = kor(ensam.v, 12, undefined, () => !ensam.kl.hund[E].fast);
  expect(tid).toBeGreaterThan(4);
  expect(tid).toBeLessThan(7);
});
test('floden stelnar för alltid när båda är över, och pölen är kvar', async () => {
  const { v, kl, flod } = await vidFloden([-1, 1], [-190.5, -190.5]);
  kor(v, 0.5);
  expect({ klar: kl.klar, vid: kl.vid(0, -185) }).toEqual({ klar: true, vid: null });
  // Nu går det att springa rakt över i full fart, åt båda hållen.
  const tid = kor(v, 4, () => [tryck({ z: 1 }), STILLA], () => v.hundar[E].z > flod.fran + 0.2);
  expect(tid).toBeLessThan(1.6);
  expect(v.sparning().losta).toContain('klibbet');
  const senare = await skapa(vidSkal(2, lostaFore(bana, 2)));
  expect({ klar: fabrik(senare).klibbet.klar, pol: !!fabrik(senare).klibbet.vid(4.6, -123.4) }).toEqual({ klar: true, pol: true });
});
test('i pölen vid klon landar den lilla och sitter fast tills vännen drar loss honom', async () => {
  const v = await skapa(vidSkal(1, lostaFore(bana, 2).filter((q) => q !== 'klibbet' && q !== 'spritsen'))), kl = fabrik(v).klibbet, [pol] = kl.d.polar, e = v.hundar[E], k = v.hundar[K];
  stall(v, E, pol.x, pol.z, 2.2);
  e.paMarken = false;
  stall(v, K, pol.x - 5, pol.z);
  kor(v, 1.5, undefined, () => kl.hund[E].fast);
  expect(kl.hund[E].fast).toBe(true);
  // Hopp och spak töjer trådarna, men han kommer inte loss.
  kor(v, 3, (n) => [tryck({ x: -1, hopp: +(n % 30 < 2) }), STILLA]);
  expect({ fast: kl.hund[E].fast, nara: Math.hypot(e.x - pol.x, e.z - pol.z) < pol.r }).toEqual({ fast: true, nara: true });
  kor(v, 2, () => [STILLA, HALL], () => !kl.hund[E].fast);
  kor(v, 1.2);
  expect({ fast: kl.hund[E].fast, ute: Math.hypot(e.x - pol.x, e.z - pol.z) > pol.r, vannen: Math.hypot(e.x - k.x, e.z - k.z) < 2.6, mark: e.paMarken }).toEqual({ fast: false, ute: true, vannen: true, mark: true });
});
test('datorns hund hjälper åt båda håll, fast spelaren bara springer rakt fram', async () => {
  for (const dator of [E, K] as const) {
    const { v, kl, flod } = await vidFloden(), hjarna = new Kompis(), jag = dator ? E : K;
    const tid = kor(v, 25, (n) => {
      const h = v.hundar[jag], van = v.hundar[dator], q = kl.hund[dator];
      // Spelaren springer framåt, och går till den som sitter fast för att hjälpa.
      const nara = Math.hypot(h.x - van.x, h.z - van.z) < 5.6, over = h.z < flod.till - 1.2;
      const s = q.fast && nara ? (jag ? HALL : skaller(n)) : q.fast && over ? mot(v, jag, van.x, van.z) : over ? STILLA : FRAM, d = hjarna.las(v, dator);
      return dator ? [s, d] : [d, s];
    }, () => kl.klar);
    expect({ dator, over: tid > 0 }).toEqual({ dator, over: true });
    expect(tid).toBeLessThan(10);
  }
});
test('står hon själv mitt i floden när hon drar flyger han förbi henne till golvet, aldrig ner i klibbet igen', async () => {
  const { v, kl, e, flod } = await vidFloden();
  kor(v, 3, () => [FRAM, FRAM], () => kl.hund.every((q) => q.fast));
  kor(v, 0.3, (n) => [skaller(n), STILLA]);
  kor(v, 0.5, () => [STILLA, FRAM]);
  expect(kl.hund[E].fast && kl.hund[K].inne).toBe(true);
  kor(v, 2, (n) => [skaller(n), HALL], () => !kl.hund[E].fast);
  expect(kor(v, 1.5, undefined, () => e.paMarken)).toBeGreaterThan(0);
  expect({ over: e.z < flod.till - 0.3, inne: kl.hund[E].inne }).toEqual({ over: true, inne: false });
});
test('når hon inte ända fram visar en tass var hon ska stå, och därifrån når hon', async () => {
  for (const [x, z] of [[1.2, -196], [9, -191], [-9, -190.2], [3, -176]]) {
    const { v, kl, k, e, flod } = await vidFloden();
    stall(v, K, 9, -181);
    kor(v, 3, () => [FRAM, STILLA], () => kl.hund[E].fast);
    stall(v, K, x, z);
    const p = kl.standplats()!;
    expect({ x, z, nar: Math.hypot(p.x - e.x, p.z - e.z) < INST.forma.radie - 0.1, golv: p.z > flod.fran || p.z < flod.till }).toEqual({ x, z, nar: true, golv: true });
    stall(v, K, p.x, p.z);
    expect(kl.standplats()).toBe(null);
    kor(v, 2, () => [STILLA, HALL], () => !kl.hund[E].fast);
    expect({ x, z, loss: !kl.hund[E].fast, k: k.paMarken }).toEqual({ x, z, loss: true, k: true });
  }
});
test('datorns hundar går runt pölen när de inte behöver gå i den', async () => {
  const v = await skapa(vidSkal(1, lostaFore(bana, 2).filter((q) => q !== 'klibbet' && q !== 'spritsen'))), kl = fabrik(v).klibbet, [pol] = kl.d.polar, d = [new Kompis(true), new Kompis(true)];
  stall(v, E, pol.x, pol.z + 3.4);
  stall(v, K, pol.x + 1, pol.z + 4.2);
  let inne = 0;
  kor(v, 5, () => { inne += +kl.hund.some((q) => q.inne); return [d[0].las(v, 0), d[1].las(v, 1)]; });
  expect(inne).toBe(0);
  expect(v.hundar.every((h) => h.z < pol.z)).toBe(true);
});
test('floden klaras från skålen före, varje gång lika', async () => {
  const kor_ = async () => { let t = 0; const r = await spela({ sparat: vidSkal(1, lostaFore(bana, 1)), sekunder: 90, till: (w) => (t = w.stegNr, fabrik(w).klibbet.klar) }); return { t, klar: fabrik(r.v).klibbet.klar }; };
  const [a, b] = [await kor_(), await kor_()];
  expect(a).toEqual(b);
  expect(a.klar).toBe(true);
});
