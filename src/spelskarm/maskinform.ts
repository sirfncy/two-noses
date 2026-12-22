import * as THREE from 'three';
import { bage, lyktform, munform, traktorplat } from './fordon';
import { boll, cyl, farga, ihop, lada, pa, piller, ring, ror } from './former';

/** Formerna till de tre maskinerna. Nosen pekar åt +z och marken är y = 0, precis som i reglerna. */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, ROD = '#d8352a', GUL = '#ffc21f', LJUSGUL = '#ffd65c', MORKGUL = '#e0a010', MORK = '#3a3540', STAL = '#aab3c2', LADER = '#5b3a22';

/** Vad en maskin är gjord av, utöver plåten. Hjul, ögon och kolvar delas av alla maskiner. */
export interface Bygge {
  plat: () => G;
  /** x, z, radie och bredd. De främre hjulen svänger. */
  hjul: { x: number; z: number; r: number; b: number; styr?: boolean }[];
  ogon: { x: number; y: number; z: number; s: number };
  lock: string;
  avgas: P3;
}
const ogonhus = (o: Bygge['ogon'], farg: string) => [-1, 1].map((s) => pa(lyktform(farg), s * o.x, o.y, o.z, [0, s * 0.12, 0], [o.s, o.s, o.s]));

const TRAKTOR = { x: 0.62, y: 2.95, z: 2.62, s: 1 }, LASTARE = { x: 0.6, y: 2.05, z: 2.24, s: 0.96 }, GRAVARE = { x: 1.12, y: 2.2, z: 1.5, s: 1.08 };
/** Var armarna sitter fast. */
export const LASTARM: P3 = [0, 2.25, 0.4], BOM: P3 = [0, 2.55, 1.25];
/** Grävarmens två delar. */
export const BOMMEN = 5, STICKAN = 4.1;

/** Nitade plåtkanter: en smal ljus list längs överkanten. */
const list = (b: number, d: number, x: number, y: number, z: number) => pa(lada(b, 0.1, d, LJUSGUL, 0.04), x, y, z);
const sate = (x: number, y: number, z: number): G[] => [pa(lada(1.25, 0.4, 1.3, LADER, 0.14), x, y - 0.2, z), pa(lada(1.25, 0.85, 0.24, LADER, 0.14), x, y + 0.3, z - 0.74, [-0.15, 0, 0])];

export const BYGGE: Record<'traktor' | 'lastare' | 'gravare', Bygge> = {
  traktor: {
    plat: () => ihop([
      traktorplat(), ...ogonhus(TRAKTOR, ROD), pa(munform(), 0, 1.55, 3), pa(cyl(0.16, 0.16, 0.05, '#58505f', 12), 0.52, 4.1, 0.9, [-0.5, 0, 0]),
      // Fästet där bak som redskapet hakar i.
      ...[-1, 1].map((s) => pa(lada(0.12, 0.16, 0.9, MORK, 0.04), s * 0.36, 1.35, -2.75, [0.25, 0, 0])), pa(cyl(0.09, 0.09, 0.95, STAL, 10), 0, 1.24, -3.05, [0, 0, P / 2]),
    ]),
    hjul: [{ x: 1.42, z: -1.25, r: 1.42, b: 0.86 }, { x: 1.3, z: 2.2, r: 0.92, b: 0.58, styr: true }],
    ogon: TRAKTOR, lock: '#e8493c', avgas: [0.52, 4.2, 0.95],
  },
  lastare: {
    plat: () => ihop([
      // Motorn bak med galler, midjan och den breda nosen.
      pa(lada(2.05, 1.3, 2.7, GUL, 0.4), 0, 1.9, -1.55), list(1.8, 2.3, 0, 2.55, -1.5), pa(lada(2.2, 0.6, 0.5, MORK, 0.2), 0, 1.45, -2.86), ...[-2, -1, 0, 1, 2].map((i) => pa(lada(0.1, 0.55, 0.1, MORK, 0.03), i * 0.28, 2.1, -2.9)),
      pa(lada(1.1, 1, 1.4, MORK, 0.2), 0, 1.45, 0), pa(lada(1.95, 1.3, 1.75, GUL, 0.36), 0, 1.72, 1.28), list(1.7, 1.4, 0, 2.36, 1.25), pa(lada(1.3, 0.4, 0.9, MORK, 0.1), 0, 2.35, 1.1),
      ...[-1, 1].flatMap((s) => [pa(farga(bage(1.13, 1.29, 0.82), GUL), s * 1.38 - 0.41, 1.05, -1.75), pa(cyl(0.12, 0.12, 1, MORK, 10), s * 0.95, 1.05, 1.6, [0, 0, P / 2]), pa(cyl(0.12, 0.12, 1, MORK, 10), s * 0.95, 1.05, -1.75, [0, 0, P / 2]), pa(lada(0.5, 0.12, 0.8, MORK, 0.05), s * 1.05, 1.5, -0.1),
        // Tornen som armarna sitter i.
        pa(lada(0.34, 1.3, 0.8, MORKGUL, 0.12), s * 1.1, 1.95, 0.42)]),
      ...sate(0, 3.02, -1.55), ror([[0, 2.5, -0.35], [0, 3, -0.42], [0, 3.4, -0.55]], 0.06, MORK, 6), pa(ring(0.36, 0.065, MORK), 0, 3.46, -0.58, [-0.95, 0, 0]),
      // En smal båge bakom sätet, med ett runt varningsljus högst upp.
      ror([[-0.88, 2.5, -2.45], [-0.88, 3.7, -2.6], [-0.7, 4.35, -2.62], [0, 4.55, -2.62], [0.7, 4.35, -2.62], [0.88, 3.7, -2.6], [0.88, 2.5, -2.45]], 0.09, GUL, 30), pa(cyl(0.2, 0.22, 0.1, MORK, 14), 0, 4.68, -2.62), pa(boll(0.19, '#ff8a2a', 14), 0, 4.78, -2.62, [0, 0, 0], [1, 1.1, 1]),
      pa(cyl(0.09, 0.09, 0.9, MORK, 12), -0.62, 2.95, -2.2), pa(cyl(0.14, 0.14, 0.45, '#58505f', 12), -0.62, 2.85, -2.2),
      ...ogonhus(LASTARE, GUL), pa(munform(0.5), 0, 1.35, 2.2),
    ]),
    hjul: [{ x: 1.38, z: -1.75, r: 1.05, b: 0.74 }, { x: 1.38, z: 1.6, r: 1.05, b: 0.74, styr: true }],
    ogon: LASTARE, lock: LJUSGUL, avgas: [-0.62, 3.5, -2.2],
  },
  gravare: {
    plat: () => ihop([
      pa(lada(3.6, 1.15, 3.3, GUL, 0.42), 0, 2.05, -0.35), list(3.2, 2.8, 0, 2.63, -0.35), pa(lada(3.3, 1, 0.7, MORK, 0.3), 0, 2, -2.05), ...[-2, -1, 0, 1, 2].map((i) => pa(lada(0.12, 0.6, 0.12, '#58505f', 0.03), i * 0.36, 2, -2.42)),
      // Hytten utan tak till vänster, med säte och två spakar.
      pa(lada(1.5, 0.75, 1.9, GUL, 0.24), -0.95, 2.95, 0.15), ...sate(-0.95, 3.5, 0.15), ...[-1, 1].flatMap((s) => [ror([[-0.95 + s * 0.5, 3.2, 0.95], [-0.95 + s * 0.5, 3.75, 0.98]], 0.045, MORK, 4), pa(boll(0.1, ROD, 10), -0.95 + s * 0.5, 3.8, 0.98)]),
      // Fästet för bommen, mellan ögonen.
      ...[-1, 1].map((s) => pa(lada(0.16, 1.1, 1, MORKGUL, 0.1), s * 0.38, 2.5, 1.2)), pa(cyl(0.16, 0.16, 1, STAL, 12), BOM[0], BOM[1], BOM[2], [0, 0, P / 2]),
      pa(cyl(0.1, 0.1, 0.7, MORK, 12), 0.95, 3.05, -1.75), pa(cyl(0.15, 0.15, 0.4, '#58505f', 12), 0.95, 2.95, -1.75),
      ...ogonhus(GRAVARE, GUL), pa(munform(0.5), 0, 1.7, 1.36),
    ]),
    hjul: [], ogon: GRAVARE, lock: LJUSGUL, avgas: [0.95, 3.5, -1.75],
  },
};

/** Grävmaskinens larvband och mitten som den svänger på. */
export const larvform = () => ihop([
  ...[-1, 1].flatMap((s) => [
    pa(lada(0.92, 1.05, 4.3, '#2f2b33', 0.5), s * 1.34, 0.55, 0), ...[-1.55, -0.78, 0, 0.78, 1.55].map((z) => pa(cyl(0.3, 0.3, 0.98, GUL, 16), s * 1.34, 0.5, z, [0, 0, P / 2])), ...[-1.55, -0.78, 0, 0.78, 1.55].map((z) => pa(cyl(0.12, 0.12, 1.04, MORK, 10), s * 1.34, 0.5, z, [0, 0, P / 2])),
    ...Array.from({ length: 9 }, (_, i) => pa(lada(1, 0.1, 0.24, '#1f1b24', 0.03), s * 1.34, 1.08, (i - 4) * 0.42)), ...[-1, 1].flatMap((k) => [0.25, 0.6].map((v) => pa(lada(1, 0.1, 0.24, '#1f1b24', 0.03), s * 1.34, 0.52 + Math.sin(v * 1.2) * 0.45, k * (1.72 + Math.cos(v * 1.2) * 0.42), [k * (P / 2 - v), 0, 0]))),
  ]),
  pa(lada(2.2, 0.55, 2, MORK, 0.15), 0, 0.8, 0), pa(cyl(1.1, 1.2, 0.42, MORK, 28), 0, 1.3, 0),
]);

/** En skopa som är öppen framåt och uppåt, b bred. Den undre kanten har tänder. */
export function skopform(b: number, r: number, tander: number): G {
  const a0 = P * 0.62, a1 = P * 1.72, lapp: G[] = [];
  const sida = new THREE.Shape();
  sida.absarc(0, 0, r, a0, a1, false);
  sida.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
  for (const s of [-1, 1]) lapp.push(pa(farga(new THREE.ExtrudeGeometry(sida, { depth: 0.08, bevelEnabled: false, curveSegments: 18 }).rotateY(-P / 2).translate(0.04, 0, 0), '#c98a08'), (s * b) / 2, 0, 0));
  // Tänderna sticker ut från den undre kanten.
  const [tz, ty] = [Math.cos(a1) * r, Math.sin(a1) * r];
  return ihop([
    pa(farga(bage(r - 0.1, r, b, a0, a1), (_x, y) => (y < -r * 0.55 ? '#c98a08' : MORKGUL)), -b / 2, 0, 0), ...lapp, pa(lada(b + 0.06, 0.14, 0.22, STAL, 0.04), 0, ty, tz - 0.02, [-0.55, 0, 0]),
    ...Array.from({ length: tander }, (_, i) => pa(farga(new THREE.ConeGeometry(0.1, 0.36, 6), '#f4f0e6'), ((i + 0.5) / tander - 0.5) * (b - 0.1), ty - 0.08, tz + 0.16, [P / 2 + 0.45, 0, 0], [1.1, 1, 0.7])),
    pa(lada(b * 0.6, 0.22, 0.24, MORK, 0.06), 0, Math.sin(P * 0.95) * r + 0.1, Math.cos(P * 0.95) * r - 0.06),
  ]);
}
/** Lastarens två böjda armar med en tvärstång. Räknat från fästet i nosen. */
export const lastarmform = () => ihop([
  ...[-1, 1].flatMap((s) => [ror([[s * 1.34, 0, 0], [s * 1.36, 0.16, 0.9], [s * 1.36, 0.02, 2], [s * 1.34, -0.75, 2.8], [s * 1.3, -1.6, 3.15]], 0.17, MORKGUL, 26), pa(cyl(0.2, 0.2, 0.5, STAL, 14), s * 1.3, 0, 0, [0, 0, P / 2]), pa(cyl(0.17, 0.17, 0.42, STAL, 12), s * 1.28, -1.62, 3.16, [0, 0, P / 2])]),
  pa(cyl(0.13, 0.13, 2.6, MORK, 12), 0, -0.62, 2.7, [0, 0, P / 2]),
]);
/** Där skopan sitter i armarna. */
export const SKOPLED: P3 = [0, -1.62, 3.16];
/** Gruset i skopan. */
export const lassform = () => ihop([pa(boll(1, '#a59a8a', 16), 0, 0, 0, [0, 0, 0], [1.3, 0.46, 0.56]), ...Array.from({ length: 12 }, (_, i) => pa(farga(new THREE.DodecahedronGeometry(0.14 + (i % 3) * 0.04, 0), ['#b8ac98', '#8f8a96', '#c9bda8'][i % 3]), -1.05 + (i * 0.61) % 2.1, 0.26 + 0.16 * Math.sin(i * 2.1), 0.2 * Math.cos(i * 1.7), [i, i * 2, 0]))]);

const plan = (p: [number, number][], djup: number, f: string) => {
  const s = new THREE.Shape();
  s.moveTo(...p[0]);
  s.splineThru(p.slice(1).map((q) => new THREE.Vector2(...q)));
  return farga(new THREE.ExtrudeGeometry(s, { depth: djup, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 20 }).rotateY(-P / 2).translate(djup / 2, 0, 0), f);
};
/** Grävarmens bom: böjd som en gåshals. Den ligger längs +z från fästet. */
export const bomform = () => ihop([
  plan([[-0.25, 0.28], [1.2, 0.95], [2.5, 1.12], [3.8, 0.72], [5.15, 0.22], [5.2, -0.16], [3.7, 0.16], [2.4, 0.5], [1.2, 0.28], [-0.2, -0.32], [-0.25, 0.28]], 0.5, GUL),
  ...[-1, 1].map((s) => pa(lada(0.05, 0.16, 2.4, MORKGUL, 0.02), s * 0.31, 0.78, 2.4)), pa(cyl(0.2, 0.2, 0.78, STAL, 14), 0, 0, BOMMEN, [0, 0, P / 2]),
]);
export const stickform = () => ihop([
  plan([[-0.85, 0.42], [0, 0.46], [2, 0.32], [4.15, 0.16], [4.2, -0.16], [2, -0.22], [0, -0.3], [-0.8, 0.02], [-0.85, 0.42]], 0.42, GUL), pa(cyl(0.15, 0.15, 0.66, STAL, 12), 0, 0, STICKAN, [0, 0, P / 2]), pa(cyl(0.13, 0.13, 0.62, STAL, 12), 0, 0.22, -0.78, [0, 0, P / 2]),
]);
/** En hydraulkolv längs +z, en meter lång. Den sträcks till rätt längd. */
export const kolvform = () => ihop([pa(cyl(0.075, 0.075, 1, '#dfe6f0', 10), 0, 0, 0.5, [P / 2, 0, 0]), pa(cyl(0.125, 0.125, 0.56, MORK, 12), 0, 0, 0.28, [P / 2, 0, 0])]);
/** Plattan där den som sköter redskapet står. */
export const plattform = () => ihop([pa(lada(1.5, 0.12, 1.3, GUL, 0.05), 0, -0.06, 0), pa(lada(1.3, 0.05, 1.1, MORK, 0.02), 0, 0.005, 0), ...[-2, -1, 0, 1, 2].map((i) => pa(lada(1.12, 0.03, 0.07, '#6a6272', 0.01), 0, 0.035, i * 0.2)), pa(lada(1, 0.5, 0.8, '#2f2b33', 0.1), 0, -0.36, 0)]);

/** Plogen: en ram med tre blanka skär och en brygga av plank. Den ligger bakom traktorn och hakar i fästet vid z = -3. */
export function plogform(): G {
  const skar = [-0.78, 0, 0.78].flatMap((x, i) => {
    const z = -3.75 - i * 0.42;
    // Skäret är en skålad plåt som vänder upp jorden åt sidan.
    return [pa(farga(bage(0.62, 0.7, 0.5, P * 1.05, P * 1.62), (_x, y) => (y < -0.52 ? '#eef2f8' : STAL)), x - 0.2, 0.72, z, [0, 0.5, 0]), pa(lada(0.12, 0.75, 0.2, ROD, 0.04), x, 0.62, z - 0.12, [0.2, 0, 0]), pa(farga(new THREE.ConeGeometry(0.1, 0.4, 6), '#eef2f8'), x, 0.06, z + 0.12, [P / 2 + 0.5, 0, 0])];
  });
  return ihop([
    ...skar, pa(lada(0.2, 0.2, 2.3, ROD, 0.06), 0, 0.86, -3.95), pa(lada(2.2, 0.18, 0.2, ROD, 0.05), 0, 0.86, -3.15, [0, 0, 0]), pa(lada(2.2, 0.18, 0.2, ROD, 0.05), 0, 0.86, -4.45), ...[-1, 1].map((s) => pa(lada(0.16, 0.16, 1.35, ROD, 0.05), s * 0.92, 0.86, -3.8)),
    // Bryggan med en båge att hålla i, och ett litet stödhjul.
    ...[-0.58, -0.19, 0.19, 0.58].map((x, i) => pa(lada(0.37, 0.1, 1.35, i % 2 ? '#c98d52' : '#d99f63', 0.03), x, 1, -3.55)), ror([[-0.72, 0.95, -2.95], [-0.72, 1.6, -2.9], [-0.5, 1.82, -2.88], [0.5, 1.82, -2.88], [0.72, 1.6, -2.9], [0.72, 0.95, -2.95]], 0.055, GUL, 26),
    pa(lada(0.1, 0.5, 0.12, MORK, 0.03), 1.12, 0.66, -4.35), ...[-1, 1].map((s) => pa(lada(0.09, 0.09, 0.95, MORK, 0.03), s * 0.2, 1.02, -2.95, [0.5, s * 0.25, 0])),
  ]);
}
/** Kådan som håller fast redskapet: en seg klump med ett par droppar. */
export const klibbform = () => ihop([pa(boll(0.3, '#f2a91e', 14), 0, 0, 0, [0, 0, 0], [1.2, 0.85, 1]), pa(boll(0.13, '#ffcf62', 10), -0.1, 0.14, 0.12), pa(piller(0.07, 0.2, '#f2a91e'), 0.2, -0.22, 0.02), pa(boll(0.1, '#f2a91e', 8), 0.2, -0.4, 0.02), pa(piller(0.055, 0.1, '#e8981a'), -0.18, -0.2, 0.06)]);
