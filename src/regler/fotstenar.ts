import type { Block } from './bana';
import { tal } from './hogar';

/**
 * Stenarna runt foten av klippor, stubbar och åkerholmar.
 * Vid klipporna är de så platta att hundarna springer rakt över dem. Vore de högre skulle den lilla ta sig upp på klippan därifrån, och den ska den bara nå från vännens rygg.
 * Runt åkerholmarna är de stora. Där får de en kropp i reglerna, från samma lista som bilden ritar.
 */
export interface Fotsten { x: number; z: number; r: number; /** Så långt ovanför marken ligger mitten. */ y: number; nr: number; /** Hur bred, hög och djup den är jämfört med radien. */ form: [number, number, number] }
const P = Math.PI, STOR: Fotsten['form'] = [1.35, 0.74, 1.15], PLATT: Fotsten['form'] = [1.4, 0.4, 1.15];
/** En rundad fyrkant uppifrån: avståndet ut till kanten åt hållet a. */
export const rundad = (b: number, d: number, a: number, p = 4) => (Math.abs(Math.cos(a) / b) ** p + Math.abs(Math.sin(a) / d) ** p) ** (-1 / p);
const platt = (a: number, ut: number, r: number, nr: number): Fotsten => ({ x: Math.cos(a) * ut, z: Math.sin(a) * ut, r, y: 0, nr, form: PLATT });

/** Runt en klippa, mest på sidorna och framtill där det syns. b och d är klippans mått, n dess nummer i banan. */
export const klippstenar = (b: number, d: number, n: number) => [0, 1, 2, 3, 4].map((k) => {
  const a = 0.35 + tal(n, k + 20) * 2.5 + (k % 2 ? 0 : 0.2), r = 0.15 + tal(n, k + 30) * 0.12;
  return platt(a, rundad(b / 2, d / 2, a) + r * 1.3, r, k);
});
/** Runt något runt: en stubbe, en stor sten eller ett stentorn. */
export const rundstenar = (b: number, n: number) => [0, 2, 4].map((k) => {
  const a = 0.2 + ((k + tal(n, k) * 0.7) / 6) * (P + 0.5), r = 0.14 + tal(n, k + 30) * 0.12;
  return platt(a, b / 2 + r * 1.3, r, k);
});
/** Runt en åkerholme: stenar som har plockats upp ur åkern i hundra år. Var tredje sitter en bit upp i slänten. */
export const holmstenar = (b: number, topp: number, n: number) => Array.from({ length: 15 }, (_, k): Fotsten => {
  const a = (k / 15) * 2 * P + (tal(n, k) - 0.5) * 0.3, r = 0.2 + tal(n, k + 20) ** 1.4 * 0.28, uppe = k % 3 === 0, ut = b / 2 + (uppe ? -0.05 : r * 0.85);
  return { x: Math.cos(a) * ut, z: Math.sin(a) * ut, r, y: uppe ? topp * (0.35 + tal(k, n) * 0.4) : r * 0.3, nr: k, form: STOR };
});
/** Kropparna runt en åkerholme, på sin plats i världen: mitten, överkanten och radien. */
export const holmkroppar = (b: Block, n: number) =>
  (b.form === 'bjork' || b.form === 'ronn' ? holmstenar(b.b, b.topp, n) : []).map((q) => ({ x: b.x + q.x, z: b.z + q.z, topp: b.topp - b.h + 0.5 + q.y + q.r * STOR[1], r: q.r * 1.18 }));
