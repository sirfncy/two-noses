import { describe, expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import type { Rymd } from '../src/regler/rymd';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { HundLage, Varld } from '../src/regler/varld';
import { LANDAREN, manen, RAVINEN } from '../src/varldar/manen';
import { spelare, stall } from './spela';

/** Det som minns en hund ska släppa den också när det inte går som tänkt: hunden hämtas av en bubbla, går sin väg eller hoppar mitt i. */
const { skapa, vidSkal } = spelare(manen);
const R = (v: Varld) => v.egna as Rymd;
const alla = lostaFore(manen, manen.skalar.length - 1);
const borja = async (id: string, skal: number) => {
  const v = await skapa(vidSkal(skal, alla.slice(0, alla.indexOf(id))));
  v.auto[0] = v.auto[1] = false;
  return v;
};
const kor = (v: Varld, sek: number, s: () => [Styrning, Styrning] = () => [STILLA, STILLA], klar?: () => unknown) => {
  for (let n = 0; n < sek / INST.steg; n++) { v.steg(s()); if (klar?.()) return true; }
  return false;
};
type Inre = { hamtaTill(h: HundLage, i: number, narmast?: number): boolean };

describe('den som hämtas av en bubbla mitt i något är fri när den spricker', () => {
  const fall: [string, 0 | 1, string, number, (v: Varld) => () => unknown][] = [
    ['virveln', 0, 'landaren', 0, (v) => { const [nara, bort] = R(v).d.kratrar[0]; stall(v, 1, 1, nara + 3); stall(v, 0, 0, (nara + bort) / 2, -1.2); v.hundar[0].paMarken = false; return () => R(v).virvel[0]; }],
    ['blåset', 1, 'lyktan', 1, (v) => { const { blas } = R(v).d; stall(v, 0, blas.x + 6, blas.z + 6); stall(v, 1, blas.x, blas.z); kor(v, 0.2); (R(v) as unknown as { skram(n: number, nara: boolean): void }).skram(blas.varelse, true); return () => R(v).bars[1] && v.hundar[1].y > 1; }],
    ['stenen som inte orkar bära Kåda', 1, 'hoppbanan', 2, (v) => { const q = R(v).hopp.stenar[0]; stall(v, 0, 2, RAVINEN.fram + 8); q.upp = 1; stall(v, 1, q.x, q.z, q.y + 0.1); return () => (R(v).hopp as unknown as { bar: unknown }).bar; }],
    ['planeten', 1, 'planeten', 3, (v) => { stall(v, 0, -2, manen.skalar[3].z + 2); (R(v).planet.pa as [boolean, boolean])[1] = true; return () => R(v).planet.pa[1]; }],
  ];
  for (const [namn, i, id, skal, gor] of fall)
    test(namn, async () => {
      const v = await borja(id, skal), mitt = gor(v), h = v.hundar[i], van = v.hundar[i ? 0 : 1];
      expect(kor(v, 3, undefined, mitt), 'hunden är mitt i det').toBe(true);
      kor(v, 0.2);
      expect((v as unknown as Inre).hamtaTill(h, i, 0)).toBe(true);
      expect(kor(v, 6, undefined, () => !h.bubbla), 'bubblan spricker').toBe(true);
      const fran = [h.x, h.z];
      kor(v, 3);
      expect(Math.hypot(h.x - van.x, h.z - van.z)).toBeLessThan(3.5);
      expect(Math.hypot(h.x - fran[0], h.z - fran[1]), 'ingenting drar den tillbaka').toBeLessThan(1.5);
      expect(h.paMarken).toBe(true);
      v.frigor();
    });
});
test('datorns hund hittar ut från landarens ben, var den än har hamnat där', async () => {
  for (const i of [0, 1] as const)
    for (const [dx, dz] of [[2.7, -1.1], [2.6, 1], [-2.7, -0.6], [0.2, 3], [-1.8, -2.2]]) {
      const v = await skapa(vidSkal(0, ['landaren'])), k = [new Kompis(true), new Kompis(true)], h = v.hundar[i];
      stall(v, i ? 0 : 1, -2.7, 438.7);
      stall(v, i, LANDAREN.x + dx, LANDAREN.z + dz);
      expect(kor(v, 12, () => [k[0].las(v, 0), k[1].las(v, 1)], () => h.ombord === 'bilen'), `${i} ${dx} ${dz}: ${h.x.toFixed(1)} ${h.z.toFixed(1)}`).toBe(true);
      v.frigor();
    }
});
test('hoppbanan: landar Echo på en udde vid sidan om på andra sidan rullar vagnen ändå fram', async () => {
  for (const dator of [0, 1] as const) {
    const v = await skapa(vidSkal(2, alla.slice(0, alla.indexOf('hoppbanan')))), hopp = R(v).hopp, k = [new Kompis(true), new Kompis(true)];
    expect(kor(v, 90, () => [k[0].las(v, 0), k[1].las(v, 1)], () => hopp.natt === hopp.antal - 1)).toBe(true);
    if (!dator) k[0] = new Kompis();
    stall(v, 0, -13, RAVINEN.bak + 1.4);
    // Den som spelar Echo själv går inte in från kanten. Datorns Echo gör det.
    expect(kor(v, 12, () => [dator ? STILLA : k[0].las(v, 0), k[1].las(v, 1)], () => hopp.klar)).toBe(true);
    v.frigor();
  }
});
