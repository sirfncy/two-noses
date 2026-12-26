import type { Block } from '../regler/bana';
import { iSkogen } from '../regler/skogen';
import type { Varld } from '../regler/varld';
import { SKOGEN } from '../varldar/bokskogen';
import { liggandeKronan } from './broarna';
import { HOJD } from './hackar';
import { VAGGHOJD } from './irrgangsvy';
import type { Skymmare } from './sikten';
import type { Varldsvy } from './varldsvy';

/** En lång vall eller häck som en rad runda stolpar. */
const rad = (q: Pick<Block, 'x' | 'z' | 'b' | 'd'> & { vrid?: number }, topp: number): Skymmare[] => {
  const langs = q.b >= q.d, l = langs ? q.b : q.d, r = Math.min(q.b, q.d) / 2, n = Math.max(1, Math.round(l / 0.7)), a = q.vrid ?? 0, [ux, uz] = langs ? [Math.cos(a), -Math.sin(a)] : [Math.sin(a), Math.cos(a)];
  return Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n - 0.5; return { x: q.x + ux * t * l, z: q.z + uz * t * l, r: Math.max(r, l / n / 2), botten: 0, topp }; });
};
const kronan = new WeakMap<object, Skymmare[]>();
/** Allt i skogen som kan gömma en hund, utöver det som står i banan. Bara det som är i närheten av hundarna. */
export function skogsskymmare(v: Varld): Skymmare[] {
  const { d, uggla: u, lab, irr, trad, boj } = iSkogen(v), z = Math.min(v.hundar[0].z, v.hundar[1].z) - 4, till = Math.max(v.hundar[0].z, v.hundar[1].z) + 14, nara = (q: { z: number }) => q.z > z && q.z < till, ut: Skymmare[] = [];
  // Klippan med vattenfallet.
  for (const b of SKOGEN.KLIPPA) ut.push(...rad(b, b.topp).filter(nara));
  // När jätteträdet har vaknat står kameran på andra sidan stammen, som då inte ritas.
  const tradet = (topp: number) => trad.fas === 'klar' && topp > 8;
  for (const [x, fz, r, topp] of d.foremal) if (topp > 0.7 && !tradet(topp) && nara({ z: fz })) ut.push({ x, z: fz, r, botten: 0, topp });
  // Lövkronan på det böjda trädet, när den stora håller ner den framför den lilla.
  if (boj.landat) {
    if (!kronan.has(boj)) kronan.set(boj, liggandeKronan(boj.d));
    ut.push(...kronan.get(boj)!.filter(nara));
  }
  if (u.lage !== 'hemma' && u.lage !== 'flyger' && nara({ z: d.uggla.z + 4 })) ut.push({ x: d.uggla.x, z: d.uggla.z, r: d.uggla.r * 0.9, botten: 0, topp: 7 });
  if (z < irr.d.r[0] + 4 && till > irr.d.r[4] - 3) for (const b of irr.vaggar) ut.push(...rad(b, VAGGHOJD).filter(nara));
  if (z < lab.d.fran && till > lab.d.till) for (const { x, z: bz, b = 0, d: tjock = 0, vrid } of lab.vaggar()) if (b) ut.push(...rad({ x, z: bz, b, d: tjock, vrid }, HOJD).filter(nara));
  return ut;
}
/** Titthålet i skogen är samma som på gården, se `sikten.ts`. Häckarna och portarna flyttar sig, så listan görs om i varje bild. */
export const skogssikten = (vy: Varldsvy) => void vy.uppdatera.push(() => void vy.skymmare.splice(0, vy.skymmare.length, ...skogsskymmare(vy.v)));
