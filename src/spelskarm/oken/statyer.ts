import * as THREE from 'three';
import { boll, cyl, farga, ihop, kantad, pa, ring, ror, type Farg } from '../former';
import type { Klot } from '../../karaktarer/typ';
import { F, STEN } from './farg';
import { mjukdjur, P, sten, tona, type G, type V3 } from './form';

/**
 * Hundstatyer som sitter raka i ryggen, som i en gammal saga. Den lilla har hängande öron och den stora vikta, precis som de som spelar.
 * Mitten ligger i marken mellan tassarna, nosen pekar åt +z, och den är ungefär 2,4 hög.
 */
export type Vilken = 'liten' | 'stor';
const KROPP: Klot[] = [
  [[0, 0.52, -0.5], [0, 1.2, 0.02], 0.52, 0.41, 0.24], [[0, 1.12, 0.16], [0, 1.5, 0.22], 0.4, 0.3, 0.2],
  [[0.36, 0.44, -0.36], [0.4, 0.5, -0.12], 0.34, 0.28, 0.16], [[0.42, 0.13, 0.02], [0.42, 0.12, 0.26], 0.15, 0.15, 0.1],
  [[0.2, 1.02, 0.36], [0.2, 0.2, 0.44], 0.17, 0.14, 0.12], [[0.2, 0.13, 0.52], [0.2, 0.12, 0.6], 0.155, 0.15, 0.08],
  [[0.1, 0.16, -0.98], [0.52, 0.14, -0.72], 0.13, 0.12, 0.08], [[0.52, 0.14, -0.72], [0.64, 0.13, -0.3], 0.12, 0.09, 0.08],
];
const HUVUD: Klot[] = [[[0, 1.96, 0.36], [0, 1.98, 0.36], 0.42, 0.41, 0.14], [[0.2, 1.83, 0.42], [0.2, 1.83, 0.42], 0.25, 0.25, 0.14], [[0, 1.83, 0.68], [0, 1.8, 0.92], 0.19, 0.155, 0.12]];
const ORA: Record<Vilken, Klot[]> = {
  liten: [[[0.3, 2.26, 0.3], [0.52, 2.16, 0.33], 0.12, 0.12, 0.06], [[0.52, 2.16, 0.33], [0.58, 1.82, 0.42], 0.115, 0.08, 0.07]],
  stor: [[[0.25, 2.28, 0.3], [0.4, 2.52, 0.3], 0.15, 0.115, 0.07], [[0.4, 2.52, 0.3], [0.53, 2.33, 0.46], 0.11, 0.07, 0.06]],
};
/** Hela hunden. `farg` är stenen eller guldet, och `mark` färgen på halsbandet och ögonen. */
export function hundstaty(vem: Vilken, { ned = STEN.mellan as string, upp = STEN.ljus as string, mark = F.lapis as string, guld = F.guld as string, steg = 0.085 } = {}): G {
  const farg = tona(ned, upp, 0, 2.3) as (x: number, y: number, z: number) => THREE.Color, som = (x: number, y: number, z: number) => `#${farg(x, y, z).getHexString()}`, ut: G[] = [];
  ut.push(kantad(mjukdjur([...KROPP, ...HUVUD, ...ORA[vem]], steg, som)));
  // Den breda kragen: guld, färg och guld igen.
  for (const [r, y, z, t, f] of [[0.43, 1.42, 0.2, 0.085, guld], [0.38, 1.5, 0.22, 0.09, mark], [0.335, 1.585, 0.245, 0.065, guld]] as [number, number, number, number, Farg][]) ut.push(kantad(pa(ring(r, t, f, P * 2, [7, 26]), 0, y, z, [P / 2 + 0.28, 0, 0], [1, 1.02, 1]), 0.6));
  ut.push(kantad(pa(cyl(0.13, 0.13, 0.06, guld, 14), 0, 1.24, 0.6, [P / 2 - 0.2, 0, 0]), 0.6), kantad(pa(cyl(0.085, 0.085, 0.05, mark, 12), 0, 1.24, 0.64, [P / 2 - 0.2, 0, 0]), 0.4));
  // Nosen och de målade ögonen.
  ut.push(kantad(pa(boll(0.085, '#4a3040', 9), 0, 1.86, 1.06, [0, 0, 0], [1.15, 0.8, 0.8]), 0.5));
  for (const s of [-1, 1]) {
    ut.push(kantad(pa(boll(0.092, '#fff6e2', 9), s * 0.185, 2.0, 0.71, [0, s * 0.32, 0], [1.15, 0.9, 0.55]), 0.3), kantad(pa(boll(0.056, '#33233a', 8), s * 0.19, 2.0, 0.76, [0, s * 0.32, 0], [1, 1, 0.55]), 0));
    ut.push(kantad(ror([[s * 0.06, 2.0, 0.76], [s * 0.17, 2.095, 0.75], [s * 0.3, 2.03, 0.68], [s * 0.42, 2.02, 0.56]], 0.024, mark, 10, 5), 0.2));
  }
  return ihop(ut);
}
/** Statyn på en sockel med guldlist, vänd åt `vrid`. */
export const paSockel = (g: G | null, b: number, h: number, d: number, f: string = F.lapis): G => {
  const steg = (y: number, k: number, hh: number, fro: number): G => kantad(pa(sten(b * k, hh, d * k, fro, [STEN.ljus, STEN.mellan], 0.12), 0, y, 0)), list = (y: number, k: number, hh: number, ff: string): G => kantad(pa(farga(new THREE.BoxGeometry(b * k, hh, d * k), ff), 0, y, 0), 0.5);
  return ihop([steg(0, 1.08, h * 0.28, 2), steg(h * 0.26, 0.98, h * 0.74, 4), list(h * 0.42, 1.0, 0.1, F.guld), list(h * 0.56, 1.0, 0.22, f), list(h * 0.7, 1.0, 0.1, F.guld), ...(g ? [g] : [])]);
};
export type { V3 };
