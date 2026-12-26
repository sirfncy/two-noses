import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { fabrik } from '../src/regler/fabriken';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { godisfabriken as bana, data } from '../src/varldar/godisfabriken';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), E = 0, K = 1, D = data.ballong, F = INST.fabrik.ballong, TRYCK: Styrning = { ...STILLA, formaga: 1 }, HALLER: Styrning = { ...STILLA, hallerFormaga: true }, SPAK = data.reglage.find((r) => r.id === 's-ballong')!;
async function framfor() {
  const v = await skapa(vidSkal(1, [...lostaFore(bana, 1), 'lak1', 'lak2', 'klon', 'pressen']));
  stall(v, E, -3, D.z + 7), stall(v, K, 2.6, D.z + 7);
  return { v, B: fabrik(v).ballongen };
}
function kor(v: Varld, sek: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) {
  let n = 0;
  for (; n < sek / INST.steg && !till?.(); n++) v.steg(styr(n));
  return n * INST.steg;
}
const tva = (v: Varld, vem: readonly (0 | 1)[] = [0, 1]) => { const k = [new Kompis(true), new Kompis(true)]; return (): [Styrning, Styrning] => [vem.includes(0) ? k[0].las(v, 0) : STILLA, vem.includes(1) ? k[1].las(v, 1) : STILLA]; };
/** Den lilla sitter på bubblan och den stora står vid spaken. */
async function uppe(x: number = D.start[0], y = 0) {
  const q = await framfor(), { v, B } = q;
  B.platta = x > D.start[1] - 1 ? 1 : 0;
  B.x = D.start[B.platta];
  stall(v, E, B.x, D.z + 1.2), stall(v, K, SPAK.x, SPAK.z + 1.4);
  kor(v, 1, () => [STILLA, STILLA]);
  kor(v, 0.6, (n) => [n ? STILLA : TRYCK, STILLA]);
  Object.assign(B, { x, y });
  return q;
}

test('två hundar tar sig igenom utan att spräcka bubblan och kommer båda förbi muren', async () => {
  const { v, B } = await framfor();
  const tid = kor(v, 60, tva(v), () => v.hundar.every((h) => h.z < D.grind.z - 0.8 && h.y < 0.3));
  expect({ klar: B.klar, missar: B.missar, snabbt: tid < 21 || tid }).toEqual({ klar: true, missar: 0, snabbt: true });
  expect(v.egna.losta!()).toContain('ballongen');
});
test('ingen kommer förbi på egen hand', async () => {
  for (const i of [0, 1] as const) {
    const { v, B } = await framfor();
    kor(v, 20, tva(v, [i]));
    expect({ i, klar: B.klar, z: v.hundar[i].z > D.grind.z }).toEqual({ i, klar: false, z: true });
  }
});
test('bubblan stiger när den stora håller i och sjunker när hon släpper, och kugghjulen spräcker den', async () => {
  const { v, B } = await uppe();
  kor(v, 1.6, () => [STILLA, HALLER]);
  const hogt = B.y;
  expect({ hogt: hogt > 1.6, ombord: v.hundar[E].ombord }).toEqual({ hogt: true, ombord: 'ballongen' });
  kor(v, 1.6, () => [STILLA, STILLA]);
  expect(B.y).toBeLessThan(hogt - 0.6);
  kor(v, 3, () => [{ ...STILLA, x: 1 }, STILLA], () => B.vem === null);
  expect({ vem: B.vem, missar: B.missar, platta: B.platta }).toEqual({ vem: null, missar: 1, platta: 0 });
  kor(v, 1.4, () => [STILLA, STILLA]);
  const h = v.hundar[E];
  expect({ y: Math.abs(h.y) < 0.1, nara: Math.abs(h.x - D.start[0]) < 2, fylld: B.fylld }).toEqual({ y: true, nara: true, fylld: 1 });
});
test('ett skall får kugghjulen att gå isär. Blåser den stora vidare spricker bubblan, men en halv sekund går bra', async () => {
  for (const [blaser, haller] of [[0.55, true], [1, false]] as const) {
    const { v, B } = await uppe(2.4, 2.6);
    kor(v, 0.3, () => [STILLA, HALLER]);
    kor(v, 1.1, (n) => [n ? STILLA : TRYCK, n * INST.steg < blaser ? HALLER : STILLA]);
    expect({ blaser, uppe: B.vem === E, missar: B.missar }).toEqual({ blaser, uppe: haller, missar: +!haller });
    if (haller) expect(B.par).toBe(1);
    else expect(B.platta).toBe(1);
  }
});
test('det blir lättare för varje miss', async () => {
  const { B } = await framfor(), fore = [B.frist, B.mindre];
  B.missar = 2;
  expect([B.frist > fore[0], B.mindre > fore[1]]).toEqual([true, true]);
  B.missar = 9;
  expect(B.frist).toBeCloseTo(F.frist + 9 * F.latt.frist);
});
test('efter två missar studsar bubblan mot kugghjulen i stället för att spricka, och studsarna räknas också', async () => {
  const { v, B } = await uppe(2.4, 2.6);
  B.missar = F.latt.studs;
  kor(v, 2.5, (n) => [{ ...STILLA, x: 1 }, n % 30 < 15 ? HALLER : STILLA]);
  expect({ uppe: B.vem, missar: B.missar > F.latt.studs && B.missar < F.latt.studs + 4, kvar: B.x < D.par.x }).toEqual({ uppe: E, missar: true, kvar: true });
});
test('benen vid kugghjulen går att ta från bubblan', async () => {
  const ben = bana.godis.flatMap((g, i) => (g.z === D.z ? [{ g, i }] : []));
  expect(ben.length).toBe(3);
  const { v } = await framfor();
  kor(v, 60, tva(v), () => fabrik(v).ballongen.klar);
  expect(ben.filter(({ i }) => !v.godis.has(i)).map(({ g }) => [g.x, g.y])).toEqual([]);
});
test('en spelare med datorns hund klarar båda rollerna, även när spelaren är sen med att släppa', async () => {
  for (const jag of [0, 1] as const) {
    const { v, B } = await framfor(), van = new Kompis(), min = new Kompis(true), ko: Styrning[] = [];
    const tid = kor(v, 90, () => {
      const s: [Styrning, Styrning] = [STILLA, STILLA];
      // Spelaren trycker, släpper och styr bubblan en tredjedels sekund för sent.
      const nu = min.las(v, jag);
      ko.push(nu);
      const sent = ko.length > 20 ? ko.shift()! : STILLA;
      s[jag] = v.hundar[jag].ombord ? sent : { ...nu, formaga: sent.formaga, hallerFormaga: sent.hallerFormaga };
      s[1 - jag] = van.las(v, (1 - jag) as 0 | 1);
      return s;
    }, () => v.hundar.every((h) => h.z < D.grind.z - 0.8));
    expect({ jag, klar: B.klar, tid: tid < 60 || tid }).toEqual({ jag, klar: true, tid: true });
  }
});
