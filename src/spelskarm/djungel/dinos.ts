import * as THREE from 'three';
import type { Klot } from '../../karaktarer/typ';
import { brus } from '../../karaktarer/pals';
import { boll, cyl, farga, ihop, kantad, pa, ring, ror, svarv } from '../former';
import type { Samling } from '../kontor/samling';
import { mjukdjur, P, klam, type G, type V3 } from '../oken/form';
import { Slang } from '../slang';

/**
 * Dinosaurierna: runda, snälla och lite klumpiga, med stora ögon och målade mönster. Alla tittar åt +z i sitt eget rum och har marken i y = 0.
 * Benen räknas ut ur var foten ska stå. Halsar och svansar är mjuka slangar.
 */
export interface Skinn { ljus: string; mellan: string; mork: string; mage: string; kind: string }
export const SKINN = {
  mamma: { ljus: '#7fc6b4', mellan: '#5aa9a0', mork: '#2f7a86', mage: '#f6ecc6', kind: '#f59a8c' },
  jatte: { ljus: '#8fcf72', mellan: '#6bb25c', mork: '#3b8250', mage: '#f8f0be', kind: '#ff9f7c' },
  unglang: { ljus: '#6fd0de', mellan: '#48b0cc', mork: '#2a7fae', mage: '#fdf3cf', kind: '#ff9fb0' },
  trehorn: { ljus: '#ffb765', mellan: '#f3964a', mork: '#cf6636', mage: '#fff0cd', kind: '#ff7f74' },
  rex: { ljus: '#e2604a', mellan: '#c4433f', mork: '#6d2238', mage: '#f6d5a4', kind: '#ff9d80' },
  unge: { ljus: '#ffe07a', mellan: '#ffc84a', mork: '#e9973a', mage: '#fff8dc', kind: '#ff9a86' },
  pansar: { ljus: '#8fb8a0', mellan: '#6f9d92', mork: '#4d7480', mage: '#f6e6c2', kind: '#ff9a86' },
  rov: { ljus: '#6fd3cb', mellan: '#3fb0ae', mork: '#f08a4b', mage: '#fff3d2', kind: '#ff9a86' },
  rov2: { ljus: '#ffa6b4', mellan: '#ef7d93', mork: '#8a4fa8', mage: '#fff3df', kind: '#ff7f8c' },
  rov3: { ljus: '#9fb4f5', mellan: '#7390e6', mork: '#ffc13d', mage: '#fff6de', kind: '#ffa0a8' },
  sma: { ljus: '#b7e06a', mellan: '#8cc84c', mork: '#4f9a48', mage: '#fff6cf', kind: '#ffa08c' },
  sma2: { ljus: '#d9a2ea', mellan: '#bd7fd8', mork: '#8650b0', mage: '#fff0e0', kind: '#ff9ab4' },
  sma3: { ljus: '#ffc06a', mellan: '#f79f4a', mork: '#cf6a3a', mage: '#fff4d2', kind: '#ff8a7a' },
} satisfies Record<string, Skinn>;
const c = new THREE.Color(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), NER = new THREE.Vector3(0, -1, 0);
/** Mönstret på en kropp: ljus mage, fläckar på sidorna och mörkare rygg. `s` är hur stor kroppen är. */
export const fackig = (p: Skinn, s = 1, mage = -0.3, rygg = 0.55) => (x: number, y: number, z: number) => {
  const n = brus((x / s) * 2.6 + 3, (y / s) * 2.6, (z / s) * 2.6);
  if (y / s < mage + (n - 0.5) * 0.2) return p.mage;
  if (n > 0.63) return p.mork;
  return y / s > rygg + (n - 0.5) * 0.5 ? p.mellan : p.ljus;
};
/** Ett stort öga med glans, och ett lock att blunda med. */
export const oga = (x: number, y: number, z: number, r: number, ut: number, upp = 0, [a, b] = [14, 12]): G[] => {
  const d = new THREE.Vector3(Math.sin(ut) * Math.cos(upp), Math.sin(upp), Math.cos(ut) * Math.cos(upp)), q = (k: number): V3 => [x + d.x * r * k, y + d.y * r * k, z + d.z * r * k];
  return [kantad(pa(boll(r, '#fffdf4', a), x, y, z), 0.6), kantad(pa(boll(r * 0.66, '#23151f', b), ...q(0.46)), 0), kantad(pa(boll(r * 0.2, '#fffdf4', 6), q(0.98)[0] - r * 0.16, q(0.98)[1] + r * 0.26, q(0.98)[2]), 0)];
};
export const ogonlock = (r: number, f: string): G => kantad(farga(new THREE.SphereGeometry(r * 1.12, 12, 6, 0, P * 2, 0, P / 2), f), 0.6);
/** En tass med tre runda klor. */
const tass = (r: number, l: number, f: string, klo: string, n = 12): G[] => [kantad(pa(boll(r, f, n), 0, r * 0.62, l * 0.12, [0, 0, 0], [1, 0.78, 1.15])), ...[-1, 0, 1].map((k) => kantad(pa(boll(r * 0.3, klo, n < 10 ? 5 : 7), k * r * 0.56, r * 0.26, l * 0.12 + r * (1.05 - Math.abs(k) * 0.14)), 0.7))];

/** Ett ben i två delar. Höften sitter på kroppen, och foten ställs där den ska vara. */
export interface Ben { lar: THREE.Object3D; under: THREE.Object3D; fot: THREE.Object3D; hoft: V3; l1: number; l2: number; kna: 1 | -1; fram: boolean; v: boolean }
/** Ställer benet: `fot` i djurets rum och hur mycket tårna pekar ner. */
export function stallben(b: Ben, kropp: THREE.Object3D, x: number, y: number, z: number, ta = 0, utat = 0) {
  const h = v0.set(...b.hoft).applyQuaternion(kropp.quaternion).add(kropp.position), ank = b.l2 * 0.0 + 0.12;
  const mal = v1.set(x, y + ank, z), d = v2.subVectors(mal, h), L = klam(d.length(), 0.05, (b.l1 + b.l2) * 0.998);
  d.normalize();
  const a = (b.l1 ** 2 - b.l2 ** 2 + L * L) / (2 * L), ut = Math.sqrt(Math.max(0, b.l1 ** 2 - a * a)), pol = v3.set(utat * Math.sign(b.hoft[0]), 0, b.kna);
  pol.addScaledVector(d, -pol.dot(d)).normalize();
  b.lar.position.copy(h);
  b.under.position.copy(h).addScaledVector(d, a).addScaledVector(pol, ut);
  b.lar.quaternion.setFromUnitVectors(NER, pol.copy(b.under.position).sub(h).normalize());
  b.under.quaternion.setFromUnitVectors(NER, pol.copy(h).addScaledVector(d, L).sub(b.under.position).normalize());
  b.fot.position.copy(h).addScaledVector(d, L);
  b.fot.position.y -= ank;
  b.fot.rotation.set(ta, 0, 0);
}
export interface Dino { g: THREE.Group; kropp: THREE.Object3D; huvud: THREE.Object3D; kake: THREE.Object3D; lock: THREE.Object3D[]; ben: Ben[]; hals?: Slang; svans?: Slang; armar?: THREE.Object3D[]; p: Skinn }
const lemmar = (s: Samling, g: THREE.Object3D, p: Skinn, hoft: V3, fram: boolean, kna: 1 | -1, [l1, l2]: [number, number], [r1, r2, r3]: [number, number, number], fotr: number, klo = '#fff6df', n = 12): Ben => {
  const del = (l: number, a: number, b: number, f: Skinn) => kantad(farga(new THREE.CylinderGeometry(a, b, l, n, 2).translate(0, -l / 2, 0), (_x, _y, z) => (z < -0.4 * a ? f.mellan : f.ljus)), 1);
  const lar = s.sak([del(l1, r1, r2, p), kantad(pa(boll(r1, p.ljus, n), 0, 0, 0)), kantad(pa(boll(r2, p.ljus, n - 2), 0, -l1, 0))]), under = s.sak([del(l2, r2, r3, p)]), fot = s.sak(tass(fotr, fotr, p.mellan, klo, n));
  g.add(lar, under, fot);
  return { lar, under, fot, hoft, l1, l2, kna, fram, v: hoft[0] < 0 };
};
/** Halsens och svansens färg: ljus undertill, med band av fläckar längs ovansidan. */
export const slangfarg = (p: Skinn, m: number, fro = 0) => (i: number, j: number) => {
  const u = Math.cos((j / m) * P * 2), q = brus(i * 0.55 + fro, Math.sin((j / m) * P * 2) * 1.4 + 2, u * 1.4);
  return c.set(u < -0.45 ? p.mage : q > 0.6 ? p.mork : u > 0.5 ? p.mellan : p.ljus).clone();
};
/** Långhalsens huvud. Nacken är i origo, `r` är hur brett det är, och toppen är platt nog att stå på. */
export function langhuvud(s: Samling, p: Skinn, r: number, steg = 0.16): { huvud: THREE.Object3D; kake: THREE.Object3D; lock: THREE.Object3D[] } {
  const klot: Klot[] = [[[0, 0, 0], [0, 0.02, 0.35], 0.62, 0.66, 0.25], [[0, -0.12, 0.8], [0, -0.16, 1.3], 0.56, 0.5, 0.3], [[0.2, 0.18, 1.35], [0.2, 0.18, 1.4], 0.2, 0.2, 0.12]];
  const kl = klot.map(([a, b, r1, r2, k]): Klot => [a.map((q) => q * r) as V3, b.map((q) => q * r) as V3, r1 * r, r2 * r, k * r]);
  const huvud = s.sak([
    mjukdjur(kl, steg * r, (x, y, z) => { const n = brus((x / r) * 3 + 5, (y / r) * 3, (z / r) * 3); return y / r < -0.3 + (n - 0.5) * 0.15 ? p.mage : z / r < 0.5 && n > 0.62 ? p.mork : p.ljus; }),
    ...[-1, 1].flatMap((k) => [
      ...oga(k * 0.5 * r, 0.3 * r, 0.52 * r, 0.24 * r, k * 0.75, 0.05), kantad(pa(boll(0.05 * r, p.mork, 6), k * 0.2 * r, 0.33 * r, 1.5 * r), 0),
      kantad(pa(boll(0.13 * r, p.kind, 8), k * 0.5 * r, -0.12 * r, 0.9 * r, [0, k * 0.9, 0], [1, 0.7, 0.35]), 0),
      kantad(pa(cyl(0.06 * r, 0.09 * r, 0.3 * r, p.mellan, 8), k * 0.27 * r, 0.7 * r, -0.12 * r, [-0.3, 0, -k * 0.25]), 0.7), kantad(pa(boll(0.11 * r, p.mork, 9), k * 0.31 * r, 0.88 * r, -0.17 * r), 0.7),
    ]),
    // Ett snällt leende.
    kantad(ror([[-0.46 * r, -0.2 * r, 0.95 * r], [-0.38 * r, -0.36 * r, 1.42 * r], [0, -0.4 * r, 1.76 * r], [0.38 * r, -0.36 * r, 1.42 * r], [0.46 * r, -0.2 * r, 0.95 * r]], 0.025 * r, p.mork, 14, 5), 0),
  ]);
  const kake = s.sak([mjukdjur([[[0, 0, 0], [0, -0.04 * r, 0.62 * r], 0.36 * r, 0.33 * r, 0.1 * r]], steg * r * 1.1, () => p.mage), kantad(pa(boll(0.24 * r, '#f58a94', 9), 0, 0.2 * r, 0.42 * r, [0, 0, 0], [0.9, 0.4, 1.3]), 0)]);
  kake.position.set(0, -0.36 * r, 0.72 * r);
  const lock = [-1, 1].map((k) => { const l = s.sak(ogonlock(0.24 * r, p.mellan)); l.rotation.order = 'YXZ'; l.position.set(k * 0.5 * r, 0.3 * r, 0.52 * r); l.rotation.y = k * 0.75; return l; });
  huvud.add(kake, ...lock);
  return { huvud, kake, lock };
}
/** Den unga långhalsen som den lilla rider på. Man sitter 2,3 m upp. */
export function unglang(s: Samling, p: Skinn = SKINN.unglang): Dino {
  const g = new THREE.Group(), kropp = s.sak([mjukdjur([
    [[0, 0, -0.62], [0, 0.04, 0.55], 0.84, 0.76, 0.3], [[0.34, -0.18, -0.72], [0.34, -0.24, -0.66], 0.52, 0.48, 0.2], [[0.32, -0.16, 0.6], [0.32, -0.22, 0.6], 0.46, 0.42, 0.2],
    [[0, 0.22, 0.92], [0, 0.52, 1.24], 0.5, 0.4, 0.25], [[0, 0.06, -1.2], [0, 0.02, -1.62], 0.5, 0.36, 0.25],
  ], 0.19, fackig(p, 0.9))]);
  kropp.position.y = 1.46;
  const { huvud, kake, lock } = langhuvud(s, p, 0.52), hals = new Slang(12, 12, slangfarg(p, 12, 1), 0.045), svans = new Slang(10, 10, slangfarg(p, 10, 4), 0.045);
  const ben = ([[-0.46, 0.66], [0.46, 0.66], [-0.5, -0.74], [0.5, -0.74]] as const).map(([x, z]) => lemmar(s, g, p, [x, -0.32, z], z > 0, z > 0 ? -1 : 1, [0.62, 0.62], [0.32, 0.24, 0.22], 0.3));
  g.add(kropp, huvud, hals.g, svans.g);
  return { g, kropp, huvud, kake, lock, ben, hals, svans, p };
}
/** Trehorningen som den stora rider på: låg, bred och stark, med en krage som en sol. */
export function trehorn(s: Samling, p: Skinn = SKINN.trehorn): Dino {
  const g = new THREE.Group(), kropp = s.sak([mjukdjur([
    [[0, 0, -0.75], [0, -0.02, 0.62], 0.92, 0.84, 0.3], [[0.42, -0.22, -0.85], [0.42, -0.28, -0.8], 0.52, 0.48, 0.2], [[0.4, -0.2, 0.66], [0.4, -0.26, 0.66], 0.46, 0.42, 0.2], [[0, -0.06, -1.5], [0, -0.16, -1.8], 0.44, 0.3, 0.25],
  ], 0.2, fackig(p, 1))]);
  kropp.position.y = 1.16;
  // Kragen är ett svängt fat med en rand av runda knoppar.
  const krage = farga(new THREE.SphereGeometry(1.12, 22, 10).scale(1, 1, 0.13).rotateX(-0.42), (x, y, z) => { const q = Math.hypot(x, y); return q > 0.86 ? p.mork : brus(x * 3, y * 3, z * 3) > 0.6 ? '#ffd873' : p.ljus; });
  const huvud = s.sak([
    mjukdjur([[[0, 0, 0.1], [0, -0.02, 0.5], 0.6, 0.56, 0.2], [[0, -0.14, 0.85], [0, -0.24, 1.18], 0.42, 0.3, 0.22]], 0.13, (_x, y, z) => (z > 1.12 ? p.mork : y < -0.3 ? p.mage : p.ljus)),
    kantad(pa(krage, 0, 0.4, -0.12)), ...Array.from({ length: 9 }, (_, i) => { const a = -0.35 + (i / 8) * (P + 0.7); return kantad(pa(boll(0.15, i % 2 ? '#ffd873' : '#fff6df', 8), Math.cos(a) * 1.05, 0.4 + Math.sin(a) * 0.98, -0.12 - Math.sin(a) * 0.42), 0.8); }),
    // Tre horn: två långa i pannan och ett litet på nosen. Spetsarna är runda.
    ...[-1, 1].flatMap((k) => [kantad(svarvhorn(0.15, 0.85, [k * 0.34, 0.42, 0.42], [1.05, 0, -k * 0.24])), ...oga(k * 0.47, 0.12, 0.42, 0.19, k * 0.85, 0.05), kantad(pa(boll(0.12, p.kind, 8), k * 0.44, -0.16, 0.72, [0, k * 0.9, 0], [1, 0.7, 0.35]), 0), kantad(pa(boll(0.04, p.mork, 6), k * 0.15, 0.02, 1.2), 0)]),
    kantad(svarvhorn(0.12, 0.34, [0, 0.12, 0.98], [0.5, 0, 0])),
    kantad(ror([[-0.34, -0.28, 0.7], [-0.2, -0.36, 1.05], [0, -0.38, 1.2], [0.2, -0.36, 1.05], [0.34, -0.28, 0.7]], 0.018, p.mork, 12, 5), 0),
  ]);
  const kake = s.sak(mjukdjur([[[0, 0, 0], [0, 0, 0.44], 0.24, 0.17, 0.08]], 0.12, () => p.mage));
  kake.position.set(0, -0.34, 0.5);
  const lock = [-1, 1].map((k) => { const l = s.sak(ogonlock(0.19, p.mellan)); l.rotation.order = 'YXZ'; l.position.set(k * 0.47, 0.12, 0.42); l.rotation.y = k * 0.85; return l; });
  huvud.add(kake, ...lock);
  huvud.position.set(0, 0.06, 1.12);
  kropp.add(huvud);
  const svans = new Slang(8, 10, slangfarg(p, 10, 2), 0.045), ben = ([[-0.5, 0.72], [0.5, 0.72], [-0.54, -0.86], [0.54, -0.86]] as const).map(([x, z]) => lemmar(s, g, p, [x, -0.3, z], z > 0, z > 0 ? -1 : 1, [0.46, 0.46], [0.33, 0.27, 0.25], 0.32));
  g.add(kropp, svans.g);
  return { g, kropp, huvud, kake, lock, ben, svans, p };
}
const svarvhorn = (r: number, l: number, [x, y, z]: V3, rot: V3): G => pa(svarv([[r, 0], [r * 0.86, l * 0.3], [r * 0.62, l * 0.62], [r * 0.34, l * 0.9], [0, l]], (_x, h) => (h > l * 0.75 ? '#fffdf0' : '#f7e3b8'), 10), x, y, z, rot);
/** Pansarödlan: låg och bred som en sköldpadda, med knölar i rader på ryggen, taggar längs sidorna och en klubba längst ut på svansen. */
export function pansarodla(s: Samling, p: Skinn = SKINN.pansar): Dino & { klubba: THREE.Object3D } {
  const g = new THREE.Group(), kropp = s.sak([mjukdjur([
    [[0, 0, -0.8], [0, 0.02, 0.8], 1.12, 1.05, 0.35], [[0.5, -0.12, -0.7], [0.5, -0.12, 0.7], 0.85, 0.78, 0.3], [[0, 0.02, 1.2], [0, 0.02, 1.55], 0.6, 0.5, 0.25], [[0, -0.02, -1.4], [0, -0.06, -1.85], 0.62, 0.42, 0.25],
  ], 0.22, (x, y, z) => { const n = brus(x * 2 + 3, y * 2, z * 2); return y < -0.35 + (n - 0.5) * 0.2 ? p.mage : y > 0.5 ? p.mellan : n > 0.62 ? p.mork : p.ljus; }),
    // Knölarna ligger i rader som takpannor, störst längs mitten.
    ...[-1.45, -0.75, -0.05, 0.65, 1.25].flatMap((z, i) => [-2, -1, 0, 1, 2].map((k) => { const x = (k + (i % 2 ? 0.25 : -0.25)) * 0.48, r = (0.27 - Math.abs(k) * 0.03) * (z > 1 || z < -1.2 ? 0.75 : 1), y = Math.sqrt(Math.max(0.05, 1.15 - (x * x) / 1.6 - Math.max(0, Math.abs(z) - 0.7) ** 2 * 0.9)); return kantad(pa(boll(r, (i + k) % 2 ? '#f3dca6' : '#e2bf83', 10), x, y, z, [z * 0.25, 0, -x * 0.7], [1, 0.62, 1.12]), 0.8); })),
    ...[-1, 1].flatMap((k) => [-1.3, -0.65, 0, 0.65, 1.2].map((z, i) => kantad(pa(farga(new THREE.ConeGeometry(0.21, 0.62 - Math.abs(i - 2) * 0.06, 8), '#fff1cf'), k * (1.42 - Math.abs(z) * 0.16), -0.02, z, [0, 0, -k * 1.45]), 0.8))),
  ]);
  kropp.position.y = 1.02;
  const huvud = s.sak([
    mjukdjur([[[0, 0, 0], [0, 0, 0.42], 0.56, 0.52, 0.2], [[0, -0.1, 0.72], [0, -0.14, 0.96], 0.4, 0.32, 0.2]], 0.13, (_x, y, z) => (z > 1.02 ? p.mork : y < -0.24 ? p.mage : p.ljus)),
    ...[-1, 1].flatMap((k) => [...oga(k * 0.42, 0.14, 0.44, 0.2, k * 0.7, 0.08), kantad(pa(boll(0.13, p.kind, 8), k * 0.42, -0.14, 0.66, [0, k * 0.9, 0], [1, 0.7, 0.35]), 0), kantad(pa(boll(0.045, '#35545c', 6), k * 0.13, -0.02, 1.24), 0), kantad(pa(farga(new THREE.ConeGeometry(0.17, 0.4, 7), '#fff1cf'), k * 0.52, 0.32, -0.1, [-0.5, 0, -k * 0.9]), 0.7)]),
    ...[-1, 0, 1].map((k) => kantad(pa(boll(0.15, k ? '#e2bf83' : '#f3dca6', 9), k * 0.24, 0.46, 0.2 - Math.abs(k) * 0.1, [0.2, 0, -k * 0.4], [1, 0.6, 1.2]), 0.7)),
  ]);
  const kake = s.sak(mjukdjur([[[0, 0, 0], [0, 0, 0.42], 0.28, 0.2, 0.08]], 0.12, () => p.mage));
  kake.position.set(0, -0.3, 0.44);
  const lock = [-1, 1].map((k) => { const l = s.sak(ogonlock(0.2, p.mellan)); l.rotation.order = 'YXZ'; l.position.set(k * 0.42, 0.14, 0.44); l.rotation.y = k * 0.7; return l; });
  huvud.add(kake, ...lock);
  huvud.position.set(0, 0.06, 1.78);
  kropp.add(huvud);
  const klubba = s.sak([mjukdjur([[[0.34, 0, 0], [0.34, 0, 0.1], 0.5, 0.5, 0.2], [[0, 0, -0.4], [0, 0, -0.2], 0.34, 0.4, 0.2]], 0.16, (_x, y) => (y > 0.1 ? '#e2bf83' : '#b98a5c')), ...[-1, 1].flatMap((k) => [0.35, -0.2].map((z) => kantad(pa(boll(0.16, '#fff1cf', 8), k * 0.62, 0.2, z, [0, 0, 0], [1, 0.8, 1]), 0.7)))]);
  const svans = new Slang(14, 10, slangfarg(p, 10, 3), 0.05), ben = ([[-0.78, 0.92], [0.78, 0.92], [-0.82, -0.98], [0.82, -0.98]] as const).map(([x, z]) => lemmar(s, g, p, [x, -0.3, z], z > 0, z > 0 ? -1 : 1, [0.42, 0.42], [0.36, 0.3, 0.28], 0.34));
  g.add(kropp);
  return { g, kropp, huvud, kake, lock, ben, svans, klubba, p };
}
/** En liten tvåbent dinosaurie, knappt en meter hög: flocken, tjuvarna och ungen. `rund` 1 är ungen, med stort huvud och kort kropp. */
export function smadino(s: Samling, p: Skinn, rund = 0): Dino {
  const g = new THREE.Group(), k = 1 - rund * 0.12, kropp = s.sak([mjukdjur([
    [[0, 0, -0.04], [0, 0.03, 0.08], 0.25 + rund * 0.05, 0.23 + rund * 0.04, 0.1], [[0, 0.12, 0.14], [0, 0.3, 0.2], 0.14, 0.12, 0.1], [[0, 0.0, -0.24], [0, 0.03, -0.42], 0.15, 0.1, 0.12], [[0, 0.03, -0.42], [0, 0.1, -0.68 + rund * 0.12], 0.1, 0.045, 0.06],
  ], 0.1, fackig(p, 0.3, -0.35, 0.5)), ...[-1, 1].map((q) => kantad(ror([[q * 0.17, 0.1, 0.18], [q * 0.22, 0.02, 0.28], [q * 0.17, -0.02, 0.36]], 0.035, p.mellan, 4, 5), 0.7))]);
  kropp.position.y = 0.52 * k;
  const h = 1 + rund * 0.28, huvud = s.sak([
    mjukdjur([[[0, 0.02, 0], [0, 0.03, 0.06], 0.19 * h, 0.19 * h, 0.05], [[0, -0.05 * h, 0.16 * h], [0, -0.06 * h, 0.27 * h], 0.12 * h, 0.1 * h, 0.08]], 0.085 * h, (_x, y, z) => (y < -0.08 * h ? p.mage : z < -0.02 && y > 0.08 ? p.mork : p.ljus)),
    ...[-1, 1].flatMap((q) => [...oga(q * 0.135 * h, 0.07 * h, 0.1 * h, 0.088 * h, q * 0.6, 0.05, [9, 8]), kantad(pa(boll(0.045 * h, p.kind, 7), q * 0.14 * h, -0.06 * h, 0.17 * h, [0, q * 0.9, 0], [1, 0.7, 0.4]), 0)]),
    ...[0, 1, 2].map((i) => kantad(pa(farga(new THREE.ConeGeometry(0.035, 0.13, 6), p.mork), 0, (0.21 - i * 0.045) * h, (-0.03 - i * 0.075) * h, [-0.5 - i * 0.4, 0, 0]), 0.6)),
  ]);
  const kake = s.sak(mjukdjur([[[0, 0, 0], [0, -0.01, 0.15 * h], 0.075 * h, 0.06 * h, 0.03]], 0.075, () => p.mage));
  kake.position.set(0, -0.09 * h, 0.12 * h);
  huvud.add(kake);
  huvud.position.set(0, 0.42, 0.24);
  kropp.add(huvud);
  const ben = [-1, 1].map((q) => lemmar(s, g, p, [q * 0.14, -0.06, -0.02], false, 1, [0.22 * k, 0.22 * k], [0.105, 0.075, 0.06], 0.1, '#fff6df', 8));
  g.add(kropp);
  return { g, kropp, huvud, kake, lock: [], ben, p };
}
/** Tyrannosaurien: stor och bred, med lång nos, två rader tänder och kam längs ryggen. Tungan ligger i underkäken och följer med den. `bryn` är ögonbrynen (se `argt`), och resten styrs i `rexvy.ts`. */
/** `bula` är det som åker ner i halsen när den sväljer. Den syns bara då. */
export function rexen(s: Samling, p: Skinn = SKINN.rex): Dino & { bryn: THREE.Object3D[]; bula: THREE.Object3D } {
  const g = new THREE.Group(), MUN = '#7d2038', TAND = '#fff6dc', rand = (x: number, y: number, z: number, k: number) => Math.sin(k + brus(x * 0.8 + 3, y * 0.8, z * 0.8) * 4.4);
  const horn = (r: number, h: number, x: number, y: number, z: number, rot: V3, f: string = p.mork): G => kantad(pa(farga(new THREE.ConeGeometry(r, h, 7), f), x, y, z, rot, [0.6, 1, 1]), 0.8);
  const kropp = s.sak([mjukdjur([
    [[0, -0.3, -0.5], [0, 0.4, 0.05], 1.6, 1.52, 0.6], [[0, 0.95, 0.4], [0, 1.6, 0.75], 1.42, 1.18, 0.6], [[0, 2.1, 0.75], [0, 2.95, 0.95], 0.98, 0.84, 0.5],
    [[0.82, -0.6, -0.1], [0.95, -0.78, 0.15], 1.0, 0.92, 0.4], [[0, -0.6, -1.5], [0, -0.85, -2.3], 1.12, 0.8, 0.5],
  ], 0.36, (x, y, z) => { const n = brus(x * 0.9 + 3, y * 0.9, z * 0.9); return z > 0.95 + Math.abs(x) * 0.9 - Math.max(0, -y) * 0.35 + (n - 0.5) * 0.3 && y > -1.7 && y < 2.6 ? p.mage : z < 0.75 && rand(x, y, z, y * 3 - z * 1.6) > 0.5 ? p.mork : n > 0.62 ? p.mellan : p.ljus; }),
    // Kammen längs ryggen.
    ...([[3.25, 0.12, -0.75], [2.55, -0.28, -1.05], [1.85, -0.72, -1.2], [1.05, -1.2, -1.3], [0.2, -1.72, -1.45], [-0.3, -2.35, -1.0]] as const).map(([y, z, v], i) => horn(0.34 - Math.abs(i - 2) * 0.03, 0.78 - Math.abs(i - 2) * 0.08, 0, y, z, [v, 0, 0])),
    // Axlarna, så att armarna sitter ihop med kroppen.
    ...[-1, 1].map((k) => kantad(pa(boll(0.44, p.ljus, 10), k * 0.98, 1.42, 1.12, [0, 0, 0], [0.9, 1.1, 1]))),
  ]);
  const huvud = s.sak([
    mjukdjur([
      [[0, 0.1, -0.1], [0, 0.16, 0.6], 1.0, 0.96, 0.35], [[0.28, 0.02, 1.15], [0.27, -0.06, 2.7], 0.62, 0.44, 0.4], [[0.5, -0.36, 0.3], [0.55, -0.32, 0.8], 0.56, 0.5, 0.3], [[0.3, 0.3, 2.66], [0.3, 0.28, 2.78], 0.22, 0.2, 0.2],
    ], 0.2, (x, y, z) => { const n = brus(x * 1.3 + 7, y * 1.3, z * 1.3); return y < -0.34 && z > 0.75 && Math.abs(x) < 0.66 - Math.max(0, z - 1.5) * 0.12 ? MUN : y < -0.42 && z < 0.9 ? p.mage : z < 1.9 && y > 0.05 && rand(x, y, z, z * 4.6) > 0.55 ? p.mork : n > 0.66 ? p.mellan : p.ljus; }),
    ...[-1, 1].flatMap((k) => [
      // Gula ögon med en smal pupill, djupt under brynen.
      kantad(pa(boll(0.35, '#ffd65c', 14), k * 0.62, 0.6, 1.06), 0.7), kantad(pa(boll(0.18, '#2a1118', 10), k * 0.68, 0.6, 1.3, [0, k * 0.3, 0], [0.62, 1.15, 0.7]), 0), kantad(pa(boll(0.06, '#fffdf4', 6), k * 0.63, 0.72, 1.41), 0),
      kantad(pa(boll(0.085, '#35111c', 7), k * 0.3, 0.36, 2.98, [0, 0, 0], [0.8, 1, 0.6]), 0),
      // Överkäkens tänder: längst mitt på, och de sitter i kanten på läppen.
      ...Array.from({ length: 7 }, (_, i) => { const u = i / 6, h = 0.3 + Math.sin(u * P) * 0.2; return kantad(pa(farga(new THREE.ConeGeometry(0.115, h, 6), TAND), k * (0.8 - u * 0.18 - u * u * 0.1), -0.34 - h / 2, 1.0 + i * 0.31, [P, 0, k * 0.1]), 0.6); }),
      kantad(pa(farga(new THREE.ConeGeometry(0.1, 0.3, 6), TAND), k * 0.16, -0.46, 3.04, [P - 0.1, 0, 0]), 0.6),
    ]),
    ...[0, 1, 2].map((i) => horn(0.24, 0.52 - i * 0.05, 0, 1.12 - i * 0.18, 0.12 - i * 0.46, [-0.35 - i * 0.4, 0, 0])),
  ]);
  const kake = s.sak([
    mjukdjur([[[0.24, 0, 0.1], [0.22, 0, 1.95], 0.42, 0.33, 0.3]], 0.17, (x, y, z) => (y > 0.14 && Math.abs(x) < 0.5 && z < 2.05 ? MUN : y < -0.16 ? p.mage : p.mellan)),
    // Tungan: platt, med en fåra i mitten, och lite uppböjd längst fram.
    mjukdjur([[[0.13, 0.27, 0.45], [0.13, 0.3, 1.2], 0.2, 0.19, 0.12], [[0.1, 0.32, 1.35], [0.07, 0.42, 1.66], 0.17, 0.12, 0.12]], 0.09, (x) => (Math.abs(x) < 0.045 ? '#c94c63' : '#ef7c8d')),
    ...[-1, 1].flatMap((k) => [...Array.from({ length: 6 }, (_, i) => { const u = i / 5, h = 0.22 + Math.sin(u * P) * 0.12; return kantad(pa(farga(new THREE.ConeGeometry(0.095, h, 6), TAND), k * (0.54 - u * 0.12), 0.26 + h / 2, 0.75 + i * 0.27, [0, 0, -k * 0.12]), 0.6); }), kantad(pa(farga(new THREE.ConeGeometry(0.08, 0.22, 6), TAND), k * 0.13, 0.36, 2.2, [0.1, 0, 0]), 0.6)]),
  ]);
  kake.position.set(0, -0.56, 0.5);
  const lock = [-1, 1].map((k) => { const l = s.sak([ogonlock(0.35, p.mellan)]); l.rotation.order = 'YXZ'; l.position.set(k * 0.62, 0.6, 1.06); l.rotation.y = k * 0.3; return l; });
  const bryn = [-1, 1].map((k) => { const l = s.sak(kantad(ror([[-0.34 * k, 0, 0.24], [0, 0.05, 0.26], [0.36 * k, 0.02, 0.02]], 0.13, p.mork, 9, 8))); l.rotation.order = 'YXZ'; l.position.set(k * 0.6, 0.9, 1.1); return l; });
  huvud.add(kake, ...lock, ...bryn);
  huvud.position.set(0, 3.15, 1.15);
  kropp.add(huvud);
  // Små armar med armbåge och två klor.
  const armar = [-1, 1].map((k) => { const a = s.sak([kantad(ror([[0, 0, 0], [k * 0.16, -0.42, 0.12], [k * 0.08, -0.46, 0.4], [-k * 0.02, -0.3, 0.68]], 0.16, p.ljus, 9, 8)), ...[-1, 1].map((q) => kantad(pa(farga(new THREE.ConeGeometry(0.07, 0.24, 6), '#fff1cf'), -k * 0.02 + q * 0.085, -0.3, 0.86, [P / 2 + 0.35, 0, 0]), 0.7))]); a.position.set(k * 1.12, 1.4, 1.4); kropp.add(a); return a; });
  const ben = [-1, 1].map((q) => lemmar(s, g, p, [q * 1.12, -0.75, 0.15], false, 1, [2.05, 2.05], [1.0, 0.62, 0.46], 0.95, '#3a2230')), svans = new Slang(14, 14, slangfarg(p, 14, 6), 0.06);
  const bula = s.sak(kantad(boll(0.72, p.mage, 14)));
  bula.visible = false;
  kropp.add(bula);
  g.add(kropp, svans.g);
  return { g, kropp, huvud, kake, lock, bryn, bula, ben, armar, svans, p };
}
/** Hur arg den ser ut: 0 är lugn och 1 är rasande, med brynen långt ner över ögonen. Under noll blir den ledsen eller häpen, och `glad` lyfter båda brynen rakt upp. */
export const argt = (bryn: THREE.Object3D[], hur: number, glad = 0) => bryn.forEach((l, i) => { const k = i ? 1 : -1; l.rotation.z = k * ((-0.12 + hur * 0.55) * (1 - glad) - 0.2 * glad); l.position.y = 0.99 - hur * 0.14 * (1 - glad) + 0.07 * glad; });
/** Blundar: 0 är vidöppet och 1 helt stängt. */
export const blunda = (q: Dino | { lock: THREE.Object3D[] }, hur: number) => q.lock.forEach((l) => { l.rotation.x = -1.15 + hur * 1.45; });
/** Blinkar då och då. Lägger till ett sömnigt eller glatt lock med `mer`. */
export const blink = (t: number, fro = 0, mer = 0.12) => { const f = (t * 0.27 + fro) % 1; return Math.max(mer, f < 0.035 ? Math.sin((f / 0.035) * P) : 0); };

const punkter = Array.from({ length: 24 }, () => new THREE.Vector3());
const [b0, b1, b2, b3] = [0, 1, 2, 3].map(() => new THREE.Vector3());
/** En mjuk båge från a till b: `ua` och `ub` är vart den vill i början och i slutet, med längden som hur mycket. */
export function bage(s: Slang, a: V3, ua: V3, b: V3, ub: V3, r: (t: number) => number) {
  b0.set(...a); b1.set(...ua).add(b0); b3.set(...b); b2.set(...ub).add(b3);
  const n = s.n, u = punkter.slice(0, n);
  u.forEach((q, i) => { const t = i / (n - 1), k = 1 - t; q.set(0, 0, 0).addScaledVector(b0, k * k * k).addScaledVector(b1, 3 * k * k * t).addScaledVector(b2, 3 * k * t * t).addScaledVector(b3, t * t * t); });
  s.satt(u, (i) => r(i / (n - 1)));
}
/** Fyra ben som går eller galopperar. `fas` är varv, och `lyft` hur högt fötterna kommer. */
export function gang(q: Dino, fas: number, langd: number, lyft: number, galopp = 0) {
  for (const b of q.ben) {
    const f = fas * P * 2 + (galopp ? (b.fram ? 0 : P * 0.9) + (b.v ? 0.5 : 0) : (b.v ? 0 : P) + (b.fram ? 0 : P * 0.55)), u = Math.sin(f), l = Math.max(0, Math.cos(f));
    stallben(b, q.kropp, b.hoft[0] * 1.02, l * lyft, b.hoft[2] + u * langd * 0.5, l * 0.5 * Math.min(1, lyft * 2), 0.2);
  }
}
export { cyl, ring, ihop };
