import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { kant } from '../src/regler/kusten';
import { iSkogen } from '../src/regler/skogen';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import type { P2 } from '../src/regler/skogsvag';
import { bokskogen, SKOGEN } from '../src/varldar/bokskogen';
import { spelare, stall } from './spela';

/** Ingen får bli fast i bokskogen, hur tokigt det än har gått. Hundarna ställs där slumpen har satt dem, och sedan ska det gå att spela vidare. */
const { skapa, vidSkal } = spelare(bokskogen);
const [LITEN, STOR] = [0, 1] as const, S = INST.skog, { VAGEN, LED, STRAND, ROTEN } = SKOGEN;
/** Allt är löst fram till momentet, och hundarna börjar vid skålen. bron: kådan har redan runnit och stelnat. */
async function vid(id: string, skal: number, bron = false) {
  const p = bokskogen.egna!.pussel, m = bokskogen.moment.find((q) => q.id === id)!, nr = (q: string) => bokskogen.moment.findIndex((k) => k.id === q);
  const gjort = p.map((q) => q.id).filter((q) => (nr(q) < 0 ? p.find((k) => k.id === q)!.z > m.z : nr(q) < nr(id) || (bron && q === id)));
  return { v: await skapa(vidSkal(skal, [...new Set([...lostaFore(bokskogen, skal), ...gjort])])), m };
}
/** Kör tills det är klart. Svaret är hur många sekunder det tog och hur många gånger någon ramlade i. */
function kor(v: Varld, klar: () => boolean, styr: () => [Styrning, Styrning], sekunder = 40) {
  let t = 0, plums = 0;
  for (; t < sekunder && !klar(); t += INST.steg) {
    v.steg(styr());
    plums += v.handelser.splice(0).filter((h) => h.typ === 'plums').length;
  }
  return { t, plums, klar: klar() };
}
const tva = (v: Varld, k = [new Kompis(true), new Kompis(true)]) => (): [Styrning, Styrning] => [k[0].las(v, 0), k[1].las(v, 1)];
/** Den här hunden är datorns, och den andra spelar någon som vet vad som ska göras. */
const medDatorn = (v: Varld, dator: 0 | 1) => tva(v, dator ? [new Kompis(true), new Kompis()] : [new Kompis(), new Kompis(true)]);
/** Hunden är över vattnet, men stod torrt på platsen före. */
const ramlaI = (v: Varld, i: 0 | 1, x: number, z: number) => { const q = (v as unknown as { inre: { trygg: number[] }[] }).inre[i], trygg = [...q.trygg]; stall(v, i, x, z, 0.5); q.trygg = trygg; };

test('den som håller spaken framåt i bubblan landar på stranden, inte i vattnet igen', async () => {
  for (const i of [LITEN, STOR]) {
    const { v } = await vid('leden', 0), x = i ? 9 : -1.6, h = v.hundar[i];
    stall(v, i ? LITEN : STOR, -6, -60);
    stall(v, i, x, ROTEN.kant + 0.8);
    v.steg([STILLA, STILLA]);
    ramlaI(v, i, x, ROTEN.kant - kant(bokskogen, ROTEN.kant, x) - 0.6);
    const fram = { ...STILLA, z: -1 };
    let sett = false;
    const s = kor(v, () => (sett ||= h.bubbla > 0) && !h.bubbla && h.paMarken, () => (i ? [STILLA, fram] : [fram, STILLA]), 12);
    expect({ i, klar: s.klar, plums: s.plums, torr: Math.abs(h.y) < 0.05 && h.z > ROTEN.kant }).toEqual({ i, klar: true, plums: 1, torr: true });
  }
});

test('den som ramlar från stigen kommer tillbaka till svampen den stod på, och ljuset i bubblan håller vännen torr', async () => {
  for (const i of [LITEN, STOR]) {
    const { v } = await vid('leden', 0), q = iSkogen(v), hattar = q.stigar[1].hattar, van = i ? LITEN : STOR;
    q.ljus = true;
    // Kåda är ett steg före, som när man går över.
    for (let n = 0; n < 90; n++) {
      if (n < 30) stall(v, LITEN, ...VAGEN[3], 0.8), stall(v, STOR, ...VAGEN[4], 0.8);
      v.steg([STILLA, STILLA]);
    }
    const [x, z] = VAGEN[i ? 4 : 3], h = v.hundar[i];
    expect({ i, star: v.hundar.map((b) => b.paMarken && b.y > -0.2) }).toEqual({ i, star: [true, true] });
    v.handelser.length = 0;
    ramlaI(v, i, x + 2.6, z + 0.4);
    let sett = false;
    const s = kor(v, () => (sett ||= h.bubbla > 0) && !h.bubbla && h.paMarken, () => [STILLA, STILLA], 12);
    expect({ i, klar: s.klar, plums: s.plums, van: v.hundar[van].paMarken && v.hundar[van].z < STRAND.kant }).toEqual({ i, klar: true, plums: 1, van: true });
    expect(Math.min(...hattar.filter((k) => k.niva > 0.9).map((k) => Math.hypot(k.h.x - h.x, k.h.z - h.z)))).toBeLessThan(1.3);
    expect(Math.hypot(h.x - x, h.z - z)).toBeLessThan(S.bars);
  }
});

// Ytterst på stranden och bredvid bron är det vatten framför, men vägen över börjar någon annanstans.
test.each([
  ['stigen', 0, 1, [-4.8, -34.5], [4.5, -36.7]], ['stigen', 0, 1, [-5, -34.7], [1.7, -33]],
  ['stam1', 1, 1, [1.19, -119.67], [3.2, -118.6]], ['stam2', 1, 1, [7.4, -161.6], [8, -162.2]],
] as const)('%s: de hittar dit där man kommer över', async (id, skal, ljus, a, b) => {
  const { v, m } = await vid(id, skal, id !== 'stigen');
  if (id === 'stigen') iSkogen(v).ljus = !!ljus;
  stall(v, LITEN, a[0], a[1]);
  stall(v, STOR, b[0], b[1], id === 'stigen' ? 1.4 : 0);
  expect(kor(v, () => m.klar(v), tva(v))).toMatchObject({ klar: true });
});

// Roten går bara att komma förbi på sitt eget led, så den som står fel måste först tillbaka, och vännen måste lysa för den.
test.each([['den lilla framför roten', LED.klibb[4], LED.klibb.find(([, z]) => z < -80)!], ['den lilla bakom roten', LED.klibb.find(([, z]) => z < -80)!, LED.klibb.find(([, z]) => z < -82)!], ['den stora framför roten', LED.skall.find(([, z]) => z < -77)!, LED.skall.find(([, z]) => z < -75)!], ['den stora bakom roten', LED.skall.find(([, z]) => z < -78)!, LED.skall.find(([, z]) => z < -81)!]] as [string, P2, P2][])('leden: %s på den andras svampar', async (_, a, b) => {
  const { v } = await vid('leden', 0);
  iSkogen(v).ljus = true;
  for (let n = 0; n < 80; n++) {
    if (n < 40) stall(v, LITEN, ...a, 0.8), stall(v, STOR, ...b, 0.8);
    v.steg([STILLA, STILLA]);
  }
  expect(v.hundar.map((h, i) => h.paMarken && h.y > 0 && Math.hypot(h.x - (i ? b : a)[0], h.z - (i ? b : a)[1]) < 0.5)).toEqual([true, true]);
  expect(kor(v, () => v.hundar.every((h) => h.z < ROTEN.over), tva(v), 20)).toMatchObject({ klar: true });
});

test('var spelaren än står och väntar kommer datorns hund igång med sin del', async () => {
  for (const m of bokskogen.moment.filter((q) => !q.extra && !['flyget', 'skivan', 'skilda', 'mossan', 'ylet'].includes(q.id))) for (const dator of [LITEN, STOR]) {
    const { v } = await vid(m.id, bokskogen.skalar.reduce((b, s, n) => (s.z > m.z ? n : b), 0)), jag = dator ? LITEN : STOR;
    // Spelaren har gått dit den ska, och datorns hund har följt med.
    for (let n = 0; n < 3; n++) {
      const mal = (jag ? m.klibb : m.skall)(v, jag);
      if (mal) stall(v, jag, mal.x, mal.z), stall(v, dator, m.id === 'leden' ? 0 : mal.x + (mal.x > 0 ? -1.4 : 1.4), m.id === 'leden' ? ROTEN.kant + 1.5 : mal.z + 0.9);
    }
    expect({ id: m.id, dator, ...kor(v, () => m.klar(v), medDatorn(v, dator), 60) }).toMatchObject({ id: m.id, dator, klar: true });
  }
});

test('datorns Kåda hoppar ner ur den ihåliga boken när spelaren har gått vidare', async () => {
  const { v, m } = await vid('stam2', 1), q = iSkogen(v).stam('boken'), styr = medDatorn(v, STOR);
  stall(v, STOR, ...q.s.fot);
  stall(v, LITEN, ...SKOGEN.BOKEN.mitt);
  v.steg([STILLA, { ...STILLA, formaga: 1 }]);
  kor(v, () => q.fas === 'sitter', () => [STILLA, { ...STILLA, hallerFormaga: true }]);
  // Rotlabyrinten är löst, och spelaren väntar på andra sidan.
  Object.values(iSkogen(v).irr.port).forEach((p) => p.satt());
  stall(v, LITEN, -5, -153);
  expect(kor(v, () => m.klar(v), styr)).toMatchObject({ klar: true });
});

test('den som har glidit ner klättrar fortare upp dit den redan har varit', async () => {
  const { v } = await vid('stam1', 1), q = iSkogen(v).stam('stam1'), dra = { ...STILLA, hallerFormaga: true };
  stall(v, STOR, ...q.s.fot);
  stall(v, LITEN, ...q.s.under[0]);
  q.tanda = 4;
  v.steg([STILLA, { ...STILLA, formaga: 1 }]);
  const upp = () => kor(v, () => q.fas === 'sitter' && q.pa === 3, () => [STILLA, dra]).t, forst = upp();
  v.steg([STILLA, { ...STILLA, hopp: 1 }]);
  expect(kor(v, () => !q.fas, () => [STILLA, STILLA])).toMatchObject({ klar: true });
  v.steg([STILLA, { ...STILLA, formaga: 1 }]);
  expect(upp()).toBeLessThan(forst * 0.65);
});
test('den som står högst upp på den ihåliga boken får stå där, och den som har kört fast nere i den hämtas', async () => {
  const { v } = await vid('stam2', 1), { bok } = iSkogen(v), h = v.hundar[STOR];
  stall(v, STOR, ...SKOGEN.boken.stam.ned);
  bok.gang.stall(STOR, 1);
  kor(v, () => h.bubbla > 0, () => [STILLA, STILLA], 8);
  expect([h.bubbla, !!bok.gang.pa[STOR]]).toEqual([0, true]);
});

test('datorns hund smyger lite i taget fast spelaren springer fram och tillbaka så länge ugglan sover, och hon ser dem aldrig', async () => {
  for (const dator of [LITEN, STOR]) {
    const { v } = await vid('smyga', 3), u = iSkogen(v).uggla, jag = dator ? LITEN : STOR, k = new Kompis();
    // Spelaren har gått förbi sina märken och springer fram och tillbaka. Den stannar bara när hon rör på sig.
    stall(v, jag, jag ? 3 : -3, -302.2);
    stall(v, dator, dator ? 2.4 : -2.4, -278.6);
    let sedd = false;
    // Hela den mittersta biten, där hon hör om båda rör sig samtidigt.
    const klar = () => ((sedd ||= u.lage === 'hoar'), u.tur >= SKOGEN.uggla.delar[1]);
    const s = kor(v, klar, () => { const a = [STILLA, STILLA] as [Styrning, Styrning]; a[dator] = k.las(v, dator); a[jag] = u.lage === 'sover' ? { ...STILLA, x: Math.floor(v.stegNr / 50) % 2 ? 1 : -1 } : STILLA; return a; }, 60);
    expect({ dator, klar: s.klar, sedd }).toEqual({ dator, klar: true, sedd: false });
  }
});

test('den som skäller hela tiden kommer ändå fram till ugglan', async () => {
  const { v, m } = await vid('smyga', 3), styr = tva(v);
  expect(kor(v, () => m.klar(v), () => { const [a, b] = styr(); return [{ ...a, formaga: v.stegNr % 20 ? a.formaga : 1 }, b]; })).toMatchObject({ klar: true });
});

test('står de i vägen för varandra vid mössan ylar de ändå', async () => {
  const v = await skapa(vidSkal(4, bokskogen.egna!.pussel.map((q) => q.id))), k = tva(v), { x, z } = SKOGEN.MOSSA;
  stall(v, LITEN, x + 8.7, z - 5.6);
  stall(v, STOR, x + 5.5, z - 4.4);
  expect(kor(v, () => v.klar, k, 20)).toMatchObject({ klar: true });
});

test('Vid mossarnas kanter och bland tonsvamparna tar datorns hund sig alltid därifrån', async () => {
  // Längst ut på stranden vid två mossar, och en plats mitt på ön.
  for (const [x, z, skal, losta, van] of [[5.6, ROTEN.over + kant(bokskogen, ROTEN.over, 5.6) - 0.1, 0, ['lianen', 'stigen'], -93], [13.4, ROTEN.kant - kant(bokskogen, ROTEN.kant, 13.4) + 0.1, 0, ['lianen', 'stigen'], -64], [12.3, -214.9, 2, ['lianen', 'stigen', 'leden', 'stam1', 'stam2', 'lyktor1'], -222]] as const)
    for (const i of [LITEN, STOR]) for (const s of [-3, 3]) {
      const v = await skapa(vidSkal(skal, [...losta])), dator = new Kompis(), jag = i ? LITEN : STOR;
      v.ensam = jag;
      v.auto[jag] = false;
      stall(v, i, x, z);
      stall(v, jag, s, van);
      let t = 0;
      for (; t < 10 && Math.hypot(v.hundar[i].x - x, v.hundar[i].z - z) < 3; t += INST.steg) { const q = dator.las(v, i); v.steg(i ? [STILLA, q] : [q, STILLA]); }
      expect(t, `${i ? 'den stora' : 'den lilla'} vid ${x}, ${z}`).toBeLessThan(10);
      v.frigor();
    }
});

test('står datorns hund snett bakom öppningen vid eldflugorna, så långt från spelaren som det går, tar den steget bakåt och går igenom', async () => {
  // Den stod still för alltid: vägen till öppningen går först en bit bort från vännen.
  for (const [dator, x, van] of [[STOR, -1.9, -4.7], [STOR, -1.9, -2.6], [STOR, -1.9, 0], [LITEN, 1.9, 0], [LITEN, 1.9, 3.2], [LITEN, 1.9, 6]] as const) {
    const { v } = await vid('lyktor2', 2), jag = dator ? LITEN : STOR, ai = new Kompis(), z = -204.9, bort = z - Math.sqrt((INST.isarMax + 0.05) ** 2 - (van - x) ** 2), h = v.hundar[dator];
    v.ensam = jag;
    v.auto[jag] = false;
    let bad = 0;
    const kompis = (): [Styrning, Styrning] => { const s = ai.las(v, dator); bad += +!!s.hamtas; return dator ? [STILLA, s] : [s, STILLA]; };
    // De har börjat med lyktorna, och sedan har datorns hund hamnat på fel sida om porten.
    stall(v, jag, van, bort);
    stall(v, dator, x, -215);
    for (let n = 0; n < 180; n++) v.steg(kompis());
    stall(v, jag, van, bort);
    stall(v, dator, x, z);
    const s = kor(v, () => h.z < -209, kompis, 10);
    expect({ dator, van, klar: s.klar, bad }, `${h.x.toFixed(1)}, ${h.z.toFixed(1)}`).toEqual({ dator, van, klar: true, bad: 0 });
    v.frigor();
  }
});
