import * as THREE from 'three';
import { boll, cyl, farga, ihop, pa, piller, prick } from '../former';
import { K, P, type G } from './form';

/** Ett märke för varje kapitel, som ett klistermärke: blomman, pumpan, svampen, fisken, karamellen, snöflingan, månen, pyramiden, bladet och hjärtat. Det är vänt mot kameran, med mitten i origo och ungefär en meter brett. */
const { sin, cos } = Math;
const platt = (rita: (s: THREE.Shape) => void, f: string, z = 0.03, d = 0.05): G => {
  const s = new THREE.Shape();
  rita(s);
  return farga(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 14 }).translate(0, 0, z), f);
};
const oga = (x: number, y: number, z = 0.1): G => prick(new THREE.Vector3(x, y, z), new THREE.Vector3(0, 0, 1), 0.055, K.mork, 10);
export const KAPITELFARG = ['#5faf5e', '#ff9440', '#3fb3ad', '#3f7fc4', '#ff86aa', '#7f86d0', '#ffc933', '#e2a45c', '#2f8a63', '#e63f52'] as const;

export const MARKEN: (() => G[])[] = [
  () => [...[0, 1, 2, 3, 4, 5].map((i) => pa(boll(0.24, i % 2 ? '#2f8fe0' : '#5fa8ea', 12), sin(i * 1.047) * 0.34, cos(i * 1.047) * 0.34, 0.05, [0, 0, 0], [1, 1, 0.3])), pa(boll(0.2, K.gul, 12), 0, 0, 0.1, [0, 0, 0], [1, 1, 0.5])],
  () => [...[-0.27, 0.27, 0].map((x, i) => pa(boll(0.4, i === 2 ? '#ffa24e' : '#ee7f22', 14), x, -0.06, 0.03 + (i === 2 ? 0.04 : 0), [0, 0, 0], [0.72, 1, 0.24])), pa(piller(0.07, 0.16, '#5f9a4e'), 0.03, 0.42, 0.06, [0, 0, -0.25])],
  () => [pa(piller(0.13, 0.36, '#fff2dc'), 0, -0.24, 0.05, [0, 0, 0], [1, 1, 0.5]), platt((s) => { s.moveTo(-0.52, -0.02); s.bezierCurveTo(-0.5, 0.62, 0.5, 0.62, 0.52, -0.02); s.bezierCurveTo(0.3, -0.12, -0.3, -0.12, -0.52, -0.02); }, '#45cfc4', 0.06), ...[[-0.24, 0.16, 0.08], [0.1, 0.28, 0.09], [0.28, 0.08, 0.06]].map(([x, y, r]) => pa(cyl(r, r, 0.03, '#e2fff9', 14), x, y, 0.15, [P / 2, 0, 0]))],
  () => [platt((s) => s.absellipse(0.08, 0, 0.42, 0.28, 0, 7), '#ff9a54'), platt((s) => { s.moveTo(-0.26, 0); s.lineTo(-0.58, 0.28); s.quadraticCurveTo(-0.48, 0, -0.58, -0.28); s.closePath(); }, '#ff8a3c'), platt((s) => { s.moveTo(0.02, 0.26); s.quadraticCurveTo(-0.04, 0.46, -0.24, 0.42); s.lineTo(-0.14, 0.2); s.closePath(); }, '#ff8a3c', 0.01), oga(0.3, 0.07)],
  () => [pa(boll(0.31, '#ff7fa8', 16), 0, 0, 0.04, [0, 0, 0], [1, 1, 0.34]), ...[-1, 1].map((s) => platt((q) => { q.moveTo(s * 0.26, 0); q.lineTo(s * 0.56, 0.22); q.quadraticCurveTo(s * 0.47, 0, s * 0.56, -0.22); q.closePath(); }, '#fff0f4')), ...[-0.13, 0.09].map((x) => pa(piller(0.035, 0.34, '#fff6fa'), x, 0, 0.13, [0, 0, -0.5]))],
  () => [0, 1, 2].flatMap((i) => { const a = (i * P) / 3; return [pa(piller(0.055, 0.86, '#eaf6ff'), 0, 0, 0.06, [0, 0, a]), ...[-1, 1].flatMap((s) => [-1, 1].map((q) => pa(piller(0.042, 0.16, '#eaf6ff'), -sin(a) * s * 0.33 + cos(a) * q * 0.09, cos(a) * s * 0.33 + sin(a) * q * 0.09, 0.06, [0, 0, a - s * q * 0.85])))]; }),
  () => [platt((s) => { s.absarc(0, 0, 0.5, 0.75, 5.1, false); s.absarc(0.22, 0.12, 0.38, 4.75, 1.15, true); s.closePath(); }, '#fff0b8', 0.04), ...[[0.32, 0.3, 0.075], [0.46, 0, 0.055], [0.3, -0.2, 0.05]].map(([x, y, r]) => pa(boll(r, '#fffbe4', 8), x, y, 0.07))],
  () => [platt((s) => { s.moveTo(-0.56, -0.34); s.lineTo(0, 0.4); s.lineTo(0.56, -0.34); s.closePath(); }, '#ffca6b'), platt((s) => { s.moveTo(0.06, -0.34); s.lineTo(0, 0.4); s.lineTo(0.56, -0.34); s.closePath(); }, '#d98a45', 0.05), pa(boll(0.13, '#ff7a4c', 12), -0.4, 0.3, 0.05, [0, 0, 0], [1, 1, 0.4])],
  () => [platt((s) => { s.moveTo(-0.5, -0.4); s.quadraticCurveTo(-0.52, 0.38, 0.46, 0.42); s.quadraticCurveTo(0.5, -0.42, -0.5, -0.4); }, '#4fb86f'), pa(piller(0.035, 1, '#e4f7c8'), -0.06, -0.03, 0.1, [0, 0, -0.84]), ...[-0.2, 0.02, 0.24].flatMap((q) => [pa(piller(0.026, 0.26, '#e4f7c8'), q - 0.1, q + 0.05, 0.1, [0, 0, -0.1]), pa(piller(0.026, 0.26, '#e4f7c8'), q + 0.05, q - 0.08, 0.1, [0, 0, -1.47])])],
  () => [platt((s) => { s.moveTo(0, -0.46); s.bezierCurveTo(-0.62, -0.05, -0.56, 0.42, -0.26, 0.42); s.bezierCurveTo(-0.1, 0.42, 0, 0.3, 0, 0.2); s.bezierCurveTo(0, 0.3, 0.1, 0.42, 0.26, 0.42); s.bezierCurveTo(0.56, 0.42, 0.62, -0.05, 0, -0.46); }, '#ff5f72', 0.03, 0.1)],
];
/** Märket på en rund vit lapp. */
export const klister = (nr: number, r = 0.78): G => ihop([pa(cyl(r, r, 0.05, '#fffaf0', 30), 0, 0, 0.01, [P / 2, 0, 0]), ...MARKEN[nr]().map((g) => pa(g, 0, 0, 0.02, [0, 0, 0], [r * 1.25, r * 1.25, 1]))]);
