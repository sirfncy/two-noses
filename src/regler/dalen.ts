import { klam, mjuk } from './rymdtal';

/**
 * Dalen som månbilen kör genom: en bred sänka med mjuka kullar och kratrar tvärs över vägen, och en djup krater sist.
 * Bara bilen kör här, så marken är en formel och inga kroppar. Reglerna, hjulen och den målade marken läser samma höjd.
 * En hund som hamnar här till fots singlar ner och bärs upp igen, som i alla kratrar.
 */
export interface Grop {
  /** Mitten av kratern, halva längden framåt, djupet och hur hög kanten är. */
  z: number;
  halv: number;
  djup: number;
  kant: number;
}
export interface Daldata {
  /** Kanten där bilen kör ut, var golvet tar slut vid den djupa kratern, och kanten på andra sidan. */
  fram: number;
  slut: number;
  bak: number;
  /** Höjden på golvet. */
  golv: number;
  /** Kullar tvärs över vägen: krönet, höjden och halva längden. */
  kullar: [z: number, hojd: number, halv: number][];
  gropar: Grop[];
}
/** Så långt ut åt sidorna går kratrarna, och så smal är botten av dalen. */
const BRED = 9.4, SIDA = 8.4;

/** Så långt fram ligger den nära kanten av en krater, x meter från mitten. Den är rundad. */
export const lappen = (g: Grop, x: number) => g.z + g.halv * Math.sqrt(1 - Math.min(0.9, (x / BRED) ** 2));
/** Hur långt från en kraters kant en punkt är, i meter. Inne i kratern är det plus. */
export const inat = (g: Grop, x: number, z: number) => (1 - Math.hypot(x / BRED, (z - g.z) / g.halv)) * g.halv;
/** Dalens mark, räknat från markens vanliga höjd. */
export function daly(d: Daldata, x: number, z: number): number {
  const ut = Math.abs(x), platt = 1 - mjuk((ut - 7) / 5);
  let y = 0;
  for (const [zk, h, halv] of d.kullar) {
    const f = 1 - Math.abs(z - zk - 0.5 * Math.sin(x * 0.4 + zk)) / halv;
    if (f > 0) y += h * mjuk(f);
  }
  for (const g of d.gropar) {
    if (Math.abs(z - g.z) > g.halv + 4) continue;
    const q = inat(g, x, z);
    y += g.kant * Math.exp(-(((q + 0.5) / 0.95) ** 2)) - g.djup * mjuk(q / (g.halv * 0.62));
  }
  return d.golv + y * platt - d.golv * mjuk((ut - SIDA) / 7.5);
}
/** Lutningen framåt, mot lägre z: minus är nedför. */
export const lutar = (y: (z: number) => number, z: number) => (y(z - 0.35) - y(z + 0.35)) / 0.7;
export { klam };
