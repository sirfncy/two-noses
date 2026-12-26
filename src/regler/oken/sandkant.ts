import type { Yta } from '../bana';

/**
 * Kanten runt den heta sanden. Den är inte rak: den svala sanden når in i vikar som är olika vid varje kant, och mot sidorna rundas fältet av.
 * Vikarna gör bara det heta mindre, så allt som var svalt i de raka måtten är det fortfarande. Reglerna och bilden läser samma kant.
 */
const { abs, max, min, sin } = Math;
const mjuk = (t: number) => { const f = max(0, min(1, t)); return f * f * (3 - 2 * f); };
/** Banan slutar 14 meter ut. Längre ut finns ingen hund, och där rinner fältet ut i dynerna. */
const SIDA = 13.9;
/** Vid soluret är vikarna grunda: där räcker en meter för att någon ska hinna till skuggan utan sin vän. */
const SOLURET = -45, DJUPT = { vik: 1.7, sida: 2.6 }, GRUNT = { vik: 0.7, sida: 0.5 };
/** Så långt går den svala sanden in vid x, räknat från den raka kanten vid z. */
export const viken = (x: number, z: number) => {
  const { vik, sida } = z > SOLURET ? GRUNT : DJUPT;
  return vik * mjuk(0.5 + 0.55 * sin(x * 0.47 + z * 0.9) + 0.3 * sin(x * 1.03 - z * 1.7)) + sida * mjuk((abs(x) - 9.5) / 4.5) * (0.55 + 0.45 * sin(z * 2.3 + (x < 0 ? 0 : 2)));
};
/** Så långt utanför det heta är platsen. Minus är inne i det. */
export function tillSanden([x0, x1, z0, z1]: Yta, x: number, z: number) {
  const ut = (sida: number) => 2.4 * (0.5 + 0.5 * sin(z * 0.41 + sida * 2) + 0.3 * sin(z * 1.1 + sida));
  return max(x0 < -SIDA ? x0 - ut(-1) - x : x0 - x, x1 > SIDA ? x - x1 - ut(1) : x - x1, z0 + viken(x, z0) - z, z - z1 + viken(x, z1));
}
/** Är platsen på sand som blir het? `marg` räknar med lite till utanför, eller lite mindre. */
export const paSanden = (y: Yta, p: { x: number; z: number }, marg = 0) => tillSanden(y, p.x, p.z) < marg;
