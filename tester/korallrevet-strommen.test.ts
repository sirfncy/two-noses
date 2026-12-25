import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { havet } from '../src/regler/havet';
import { Kompis } from '../src/regler/kompis';
import type { H2 } from '../src/regler/simning';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { FORSEN, korallrevet as b, SIDOR } from '../src/varldar/korallrevet';
import { sidkant } from '../src/varldar/revvallar';
import { spelare, stall } from './spela';

globalThis.addEventListener ??= (() => {}) as typeof addEventListener;

const { skapa, vidSkal } = spelare(b), F = INST.hav.fors, fors = (v: Varld) => havet(v)!.revet.fors!;
const redo = async () => { const v = await skapa(vidSkal(2, [...lostaFore(b, 2), 'krabban'])); stall(v, 0, -1, FORSEN.z0 + 2), stall(v, 1, 1, FORSEN.z0 + 2); return v; };
type Spelare = (v: Varld, i: H2) => Partial<Styrning>;
/** Åker hela vägen. Svarar tiden, händelserna och hur nära klippan de kom. */
async function ak(spelar: [Spelare, Spelare], varje?: (v: Varld) => void) {
  const v = await redo();
  let n = 0, kant = 9, sist = 0;
  for (; n < 60 * 40 && fors(v).fas !== 'klar'; n++) {
    v.steg([0, 1].map((i) => ({ ...STILLA, z: -1, ...spelar[i](v, i as H2) })) as [Styrning, Styrning]);
    if (fors(v).fas === 'aker') for (const h of v.hundar) kant = Math.min(kant, sidkant(SIDOR, h.x < 0 ? -1 : 1, h.z) - Math.abs(h.x));
    sist = Math.max(sist, fors(v).fart);
    varje?.(v);
  }
  return { v, tid: n / 60, kant, fart: sist, ringar: fors(v).tagna.filter((t) => t >= 0).length };
}
const dator = (): Spelare => { const k = new Kompis(true); return (v, i) => k.las(v, i); };
const inget: Spelare = () => ({});

test('två som styr ihop tar varje ring och varje ben i strömmen', async () => {
  const r = await ak([dator(), dator()]);
  expect(r.ringar).toBe(FORSEN.ringar.length);
  expect(r.v.ben.has(FORSEN.ben)).toBe(true);
  const iStrommen = b.godis.flatMap((g, n) => (g.z < FORSEN.z0 && g.z > FORSEN.z1 ? [n] : []));
  expect(iStrommen).toHaveLength(8);
  expect(iStrommen.filter((n) => !r.v.godis.has(n))).toEqual([]);
  expect(r.tid).toBeGreaterThan(12), expect(r.tid).toBeLessThan(18);
  // Mer än dubbelt så fort som de simmar.
  expect(r.fart).toBeGreaterThan(INST.hav.fart * 2.2);
  expect(r.kant).toBeGreaterThan(0.75);
});
test('ensam svänger man bara lite, och fram kommer man ändå utan att göra något', async () => {
  const tyst = await ak([inget, inget]);
  expect(fors(tyst.v).fas).toBe('klar');
  expect(tyst.tid).toBeLessThan(24);
  for (const jag of [0, 1] as const) {
    const r = await ak([jag ? inget : dator(), jag ? dator() : inget]);
    expect(fors(r.v).fas).toBe('klar');
    expect(r.ringar).toBeLessThan(FORSEN.ringar.length - 2);
  }
});
test('vart de än styr skär de aldrig i klippan, stenarna eller varandra', async () => {
  const D = FORSEN.delat;
  for (const [a, c] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    let sten = 9, isar = 9, rygg = 9;
    const r = await ak([() => ({ x: a }), () => ({ x: c })], (v) => {
      if (fors(v).fas !== 'aker' || fors(v).tid < F.in) return;
      for (const h of v.hundar) { for (const q of FORSEN.stenar) sten = Math.min(sten, Math.hypot(h.x - q.x, h.z - q.z) - q.r); if (h.z < D.z0 && h.z > D.z1) rygg = Math.min(rygg, Math.abs(h.x)); }
      isar = Math.min(isar, Math.abs(v.hundar[0].x - v.hundar[1].x));
    });
    expect({ a, c, kant: r.kant > 0.7, sten: sten > 0.4, isar: isar > 1.8, rygg: rygg > 1.5 }).toEqual({ a, c, kant: true, sten: true, isar: true, rygg: true });
  }
});
test('var och en öppnar luckan åt den andra, och en stängd lucka bromsar men stoppar ingen', async () => {
  for (const jag of [0, 1] as const) {
    const van = (1 - jag) as H2, trycker: Spelare = (v, i) => ({ formaga: fors(v).kan(i) ? 1 : 0 });
    let min = -1, vannens = -1;
    const r = await ak([jag ? inget : trycker, jag ? trycker : inget], (v) => { const q = fors(v); if (vannens < 0 && q.mitt.z < FORSEN.delat.lucka + 1) (vannens = q.lucka[van]), (min = q.lucka[jag]); });
    expect({ jag, vannens, min: min < 0.1 }).toEqual({ jag, vannens: 1, min: true });
    expect(fors(r.v).fas).toBe('klar');
  }
});
test('datorns hund styr åt samma håll som spelaren och trycker på sin spak', async () => {
  for (const jag of [0, 1] as const) {
    const van = (1 - jag) as H2, k = new Kompis(false), hog: Spelare = (v) => ({ x: v.hundar[jag].z > FORSEN.z0 - 30 ? 1 : 0 });
    let langst = 0;
    const kompis: Spelare = (v, i) => k.las(v, i), r = await ak([jag ? kompis : hog, jag ? hog : kompis], (v) => { if (fors(v).mitt.z > FORSEN.z0 - 28) langst = Math.max(langst, fors(v).mitt.x); });
    expect({ jag, langst: langst > 3, slagen: fors(r.v).slagen[van] }).toEqual({ jag, langst: true, slagen: true });
  }
});
test('ingen kommer in i strömmen igen från andra hållet', async () => {
  const r = await ak([dator(), dator()]);
  for (let n = 0; n < 60 * 6; n++) r.v.steg([{ ...STILLA, z: 1 }, { ...STILLA, z: 1 }]);
  r.v.hundar.forEach((h) => expect(h.z).toBeLessThan(FORSEN.z1 + 1));
});
