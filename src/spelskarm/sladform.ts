import * as THREE from 'three';
import { svarva } from './fjallvaxt';
import { boll, cyl, farga, ihop, kantad, lada, pa, ring, ror, slump } from './former';

type G = THREE.BufferGeometry;
type V = [number, number, number];
const TRA = ['#c98146', '#d8935a', '#c07a40'], ROD = '#d8352a';

/** Släden: röda medar som rullar upp sig framtill, ett däck av brädor, en blå låda att sitta på och ett räcke längst bak. Nosen pekar mot minus z. */
export function sladform(): G {
  const g: G[] = [];
  for (const s of [-1, 1]) {
    const med: V[] = [[0.52, 0.07, 1.62], [0.53, 0.06, 1.1], [0.53, 0.06, 0], [0.53, 0.06, -1.1], [0.52, 0.14, -1.62], [0.5, 0.42, -2.02], [0.47, 0.76, -1.96], [0.45, 0.84, -1.7], [0.45, 0.68, -1.58]];
    g.push(ror(med.map(([x, y, z]) => [x * s, y, z] as V), 0.066, ROD, 34, 8), pa(boll(0.09, '#ef5a48', 10), 0.45 * s, 0.68, -1.58));
    for (const z of [-0.95, -0.1, 0.75]) g.push(ror([[0.53 * s, 0.06, z], [0.5 * s, 0.2, z - 0.05], [0.42 * s, 0.32, z]], 0.045, '#9a5a30', 5, 7));
    // Räcket: två böjda käppar och en tvärslå att hålla tassarna på.
    g.push(ror([[0.43 * s, 0.32, 0.62], [0.45 * s, 0.7, 0.5], [0.43 * s, 1.02, 0.36]], 0.042, '#b56f3b', 8, 7));
  }
  g.push(ror([[-0.47, 0.76, -1.95], [0, 0.83, -2.02], [0.47, 0.76, -1.95]], 0.05, ROD, 10, 7), ror([[-0.47, 1, 0.36], [0, 1.06, 0.34], [0.47, 1, 0.36]], 0.052, '#b56f3b', 10, 7));
  // Bjällror på bågen fram.
  for (const x of [-0.22, 0, 0.22]) g.push(pa(boll(0.07, '#f6c043', 9), x, 0.72 - Math.abs(x) * 0.12, -2.0), pa(boll(0.024, '#8a5a1c', 6), x, 0.66 - Math.abs(x) * 0.12, -2.03));
  // Däcket: runda brädor, inte riktigt lika långa.
  for (let i = 0; i < 4; i++) g.push(pa(lada(0.235, 0.075, 2.5 + slump(i, 3) * 0.24, (_x, _y, z) => new THREE.Color(TRA[i % 3]).multiplyScalar(0.94 + 0.12 * Math.sin(z * 9 + i * 2)), 0.05), (i - 1.5) * 0.25, 0.335 + slump(i, 5) * 0.012, 0.12 + slump(i, 4) * 0.08));
  g.push(pa(lada(1, 0.06, 0.13, '#a9632f', 0.03), 0, 0.28, -0.9), pa(lada(1, 0.06, 0.13, '#a9632f', 0.03), 0, 0.28, 0.95));
  // Lådan som den lilla sitter på, med en vit dyna och ett rött rep runt.
  g.push(pa(lada(0.82, 0.36, 0.78, (_x, y) => new THREE.Color(y > 0.05 ? '#5a97f2' : '#3f7fe0'), 0.14), 0, 0.56, -0.66), pa(lada(0.74, 0.1, 0.7, '#fffaf0', 0.09), 0, 0.755, -0.66));
  for (const z of [-0.86, -0.46]) g.push(pa(lada(0.86, 0.38, 0.055, '#e63f52', 0.05), 0, 0.56, z));
  // Käppen med lyktan.
  g.push(ror([[0.4, 0.34, -1.02], [0.5, 0.8, -1.2], [0.54, 1.26, -1.5], [0.5, 1.4, -1.82], [0.46, 1.34, -1.98]], 0.036, '#8a5230', 14, 7));
  return ihop(g.map((q) => kantad(q)));
}
/** Där lyktans glas hänger, räknat från slädens mitt. */
export const SLADLYKTA: V = [0.46, 1.08, -1.98];
export function sladlykta(): G {
  const g = [svarva([[0.001, 0.2], [0.05, 0.19], [0.13, 0.11], [0.13, 0.08], [0.001, 0.08]], '#4a4f6d', 12), svarva([[0.001, -0.14], [0.11, -0.14], [0.12, -0.1], [0.001, -0.08]], '#4a4f6d', 12), pa(ring(0.045, 0.014, '#3a3f55'), 0, 0.24, 0)];
  for (let i = 0; i < 4; i++) g.push(pa(cyl(0.012, 0.012, 0.2, '#4a4f6d', 5), Math.cos((i + 0.5) * P2) * 0.105, 0, Math.sin((i + 0.5) * P2) * 0.105));
  return ihop(g.map((q) => kantad(q)));
}
const P2 = Math.PI / 2;

/** En snögubbe med morot, stenögon och två pinnar till armar. Den står på marken och är 1,7 meter hög. */
export function gubbform(): G {
  const vit = (f: number) => (_x: number, y: number) => new THREE.Color('#fbfdff').lerp(new THREE.Color('#a9c4ec'), Math.max(0, Math.min(1, 0.45 - y / f))), g: G[] = [pa(boll(0.56, vit(0.7), 16), 0, 0.46, 0, [0, 0, 0], [1.08, 0.92, 1.05]), pa(boll(0.4, vit(0.55), 14), 0.02, 1.08, 0, [0, 0, 0], [1.05, 0.95, 1]), pa(boll(0.29, vit(0.4), 14), 0, 1.56, 0)];
  g.push(pa(svarva([[0.001, 0.34], [0.03, 0.26], [0.065, 0.03], [0.05, 0], [0.001, 0]], '#f07f2e', 8), 0.02, 1.55, 0.26, [P2 * 1.05, 0, 0]));
  for (const s of [-1, 1]) {
    g.push(pa(boll(0.04, '#2b3352', 7), 0.11 * s, 1.65, 0.245), ror([[0.36 * s, 1.14, 0], [0.62 * s, 1.36, 0.06], [0.82 * s, 1.66, 0.04]], 0.028, '#6b4a34', 7, 5), ror([[0.68 * s, 1.44, 0.05], [0.86 * s, 1.46, 0.08]], 0.02, '#6b4a34', 3, 5));
  }
  for (const [x, y] of [[-0.09, 1.44], [-0.03, 1.415], [0.04, 1.415], [0.1, 1.44]]) g.push(pa(boll(0.021, '#2b3352', 5), x, y, 0.265));
  for (const y of [0.98, 1.14]) g.push(pa(boll(0.035, '#2b3352', 6), 0.02, y, 0.39));
  // En hink på sned till hatt.
  g.push(pa(farga(new THREE.CylinderGeometry(0.15, 0.22, 0.26, 14), '#e23b4e'), -0.05, 1.88, -0.01, [0.05, 0, 0.2]), pa(ring(0.225, 0.02, '#fffaf0'), -0.03, 1.77, -0.01, [P2 + 0.05, 0.2, 0]));
  return ihop(g.map((q) => kantad(q)));
}
