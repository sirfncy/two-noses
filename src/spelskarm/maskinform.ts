import * as THREE from 'three';
import { bage, lyktform, munform, traktorplat } from './fordon';
import { LASTSATE, PLOGBREDD } from '../regler/maskiner';
import { boll, cyl, farga, hud, ihop, lada, pa, ring, ror } from './former';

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

/** Så högt sitter kulan som plogen hänger i. */
export const DRAG = 1.16;
const TRAKTOR = { x: 0.62, y: 2.95, z: 2.62, s: 1 }, LASTARE = { x: 0.6, y: 2.05, z: 2.24, s: 0.96 }, GRAVARE = { x: 1.12, y: 2.2, z: 1.5, s: 1.08 };
/** Var armarna sitter fast. */
export const LASTARM: P3 = [0, 2.25, 0.4], BOM: P3 = [0, 2.55, 1.25];
/** Grävarmens två delar. */
export const BOMMEN = 5, STICKAN = 4.1;

/** Nitade plåtkanter: en smal ljus list längs överkanten. */
const list = (b: number, d: number, x: number, y: number, z: number) => pa(lada(b, 0.1, d, LJUSGUL, 0.04), x, y, z);
/** Sätet, med ryggen `rygg` högt. Där kameran ser föraren bakifrån är den låg, annars skymmer den hunden. */
const sate = (x: number, y: number, z: number, rygg = 0.85): G[] => [pa(lada(1.25, 0.4, 1.3, LADER, 0.14), x, y - 0.2, z), pa(lada(1.25, rygg, 0.24, LADER, Math.min(0.14, rygg * 0.4)), x, y - 0.125 + rygg / 2, z - 0.74, [-0.15, 0, 0])];

export const BYGGE: Record<'traktor' | 'lastare' | 'gravare', Bygge> = {
  traktor: {
    plat: () => ihop([
      traktorplat(), ...ogonhus(TRAKTOR, ROD), pa(munform(), 0, 1.55, 3), pa(cyl(0.16, 0.16, 0.05, '#58505f', 12), 0.52, 4.1, 0.9, [-0.5, 0, 0]),
      // Draget där bak: en kula som redskapet hänger i och kan svänga kring.
      ...[-1, 1].map((s) => pa(lada(0.14, 0.18, 0.75, MORK, 0.05), s * 0.2, 1.22, -2.7, [0, s * 0.42, 0])), pa(cyl(0.07, 0.07, 0.2, MORK, 10), 0, 1.04, -3.05), pa(boll(0.13, STAL, 14), 0, DRAG, -3.05),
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
      ...sate(0, LASTSATE, -1.55, 0.36), pa(lada(1.05, LASTSATE - 2.8, 1, MORK, 0.08), 0, (LASTSATE + 2.3) / 2, -1.55), ror([[0, 2.5, -0.35], [0, 3.15, -0.42], [0, 3.62, -0.55]], 0.06, MORK, 6), pa(ring(0.36, 0.065, MORK), 0, 3.68, -0.58, [-0.95, 0, 0]),
      // En låg båge bakom sätet, så att den som kör syns över den. Varningsljuset sitter på en egen stolpe vid sidan.
      ror([[-0.88, 2.5, -2.45], [-0.88, 3.05, -2.52], [-0.72, 3.36, -2.54], [0, 3.44, -2.54], [0.72, 3.36, -2.54], [0.88, 3.05, -2.52], [0.88, 2.5, -2.45]], 0.09, GUL, 30), pa(cyl(0.06, 0.07, 1.1, MORK, 10), 0.84, 3.05, -2.05), pa(cyl(0.2, 0.22, 0.1, MORK, 14), 0.84, 3.62, -2.05), pa(boll(0.19, '#ff8a2a', 14), 0.84, 3.72, -2.05, [0, 0, 0], [1, 1.1, 1]),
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
      pa(lada(1.5, 0.75, 1.9, GUL, 0.24), -0.95, 2.95, 0.15), ...sate(-0.95, 3.5, 0.15, 0.4), ...[-1, 1].flatMap((s) => [ror([[-0.95 + s * 0.5, 3.2, 0.95], [-0.95 + s * 0.5, 3.75, 0.98]], 0.045, MORK, 4), pa(boll(0.1, ROD, 10), -0.95 + s * 0.5, 3.8, 0.98)]),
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
/** Gruset i skopan, eller jorden vid pumpan. */
export const lassform = (jord = false) => ihop([pa(boll(1, jord ? '#80522e' : '#a59a8a', 16), 0, 0, 0, [0, 0, 0], [1.3, 0.46, 0.56]), ...Array.from({ length: 12 }, (_, i) => pa(farga(new THREE.DodecahedronGeometry(0.14 + (i % 3) * 0.04, 0), (jord ? ['#9a6a3e', '#6f4527', '#8a5a34'] : ['#b8ac98', '#8f8a96', '#c9bda8'])[i % 3]), -1.05 + (i * 0.61) % 2.1, 0.26 + 0.16 * Math.sin(i * 2.1), 0.2 * Math.cos(i * 1.7), [i, i * 2, 0]))]);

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

/**
 * Plogen som gräver kanalen: två blanka vingar som möts i en spets och välter upp jorden åt båda håll, precis så breda som kanalen.
 * Origo är på marken rakt under kulan i draget, och plogen ligger bakåt längs -z.
 */
export function plogform(): G {
  const H = PLOGBREDD / 2, FRAM = -0.62, BAK = -2.2;
  // Varje vinge är en skålad plåt: smal nere i kanalen, bredast vid marken och böjd utåt upptill.
  const profil: [ut: number, y: number][] = [[-0.27, -0.33], [-0.13, -0.17], [-0.02, 0.02], [0.02, 0.2], [0.01, 0.38], [-0.05, 0.53]];
  const vinge = (s: number) => {
    const rad = (u: number, tjock: number): P3[] => {
      const z = FRAM + (BAK - FRAM) * u, w = H * Math.sin((u * P) / 2) ** 0.85, inre = Math.min(1, u * 2.4), punkt = ([ut, y]: [number, number], t: number): P3 => [s * Math.max(0.012, w + ut * inre - t), y - (1 - u) * (y > 0.1 ? 0.22 : 0), z - (y + 0.33) * 0.16 * (1 - u)];
      return [...profil.map((p) => punkt(p, 0)), ...[...profil].reverse().map((p) => punkt(p, tjock))];
    };
    const n = 11, rader = [rad(0, 0.012), ...Array.from({ length: n }, (_, i) => rad(i / (n - 1), 0.075)), rad(1, 0)];
    // I vänstra vingen går raderna bakifrån, så att utsidan alltid är ut.
    return farga(hud(s > 0 ? rader : rader.reverse(), true, false), (_x, y) => (y > 0.36 ? ROD : y > 0.02 ? '#c6cedb' : '#f3f6fa'));
  };
  return ihop([
    vinge(1), vinge(-1), pa(farga(new THREE.ConeGeometry(0.15, 0.62, 8), '#f3f6fa'), 0, -0.14, FRAM + 0.02, [P / 2 + 0.42, 0, 0], [1, 1, 0.8]),
    // Ramen: en balk på längden, en tvärbalk fram och en bak, och stag ner till vingarna.
    pa(lada(0.2, 0.2, 1.6, ROD, 0.06), 0, 0.82, -1.45), pa(lada(1.24, 0.18, 0.2, ROD, 0.06), 0, 0.84, -0.92), pa(lada(1.5, 0.18, 0.2, ROD, 0.06), 0, 0.84, -2.06),
    ...[-1, 1].flatMap((s) => [pa(lada(0.12, 0.62, 0.14, MORK, 0.04), s * 0.66, 0.56, -2.02, [0, 0, s * 0.18]), pa(lada(0.12, 0.5, 0.14, MORK, 0.04), s * 0.36, 0.6, -1.12, [0, 0, s * 0.1])]),
    // Bryggan av plank med en båge att hålla sig i.
    ...[-0.45, -0.15, 0.15, 0.45].map((x, i) => pa(lada(0.29, 0.1, 1.22, i % 2 ? '#c98d52' : '#dba468', 0.03), x, 0.98, -1.5)),
    ror([[-0.56, 0.9, -0.92], [-0.56, 1.52, -0.9], [-0.38, 1.76, -0.88], [0.38, 1.76, -0.88], [0.56, 1.52, -0.9], [0.56, 0.9, -0.92]], 0.06, GUL, 26), pa(cyl(0.05, 0.05, 1.1, GUL, 10), 0, 1.36, -0.91, [0, 0, P / 2]),
    // Gaffeln till stödhjulet framför spetsen.
    ...[-1, 1].map((s) => pa(lada(0.05, 0.5, 0.09, MORK, 0.02), s * 0.17, 0.52, -0.42, [-0.25, 0, 0])), pa(lada(0.4, 0.09, 0.12, MORK, 0.03), 0, 0.76, -0.48),
  ]);
}
/** Dragstången mellan kulan och ramen: två armar som går isär. En meter lång längs -z, och den sträcks när plogen höjs. */
export const dragform = () => ihop([
  ...[-1, 1].map((s) => pa(lada(0.11, 0.13, 1.06, ROD, 0.04), s * 0.23, 0, -0.5, [0, s * 0.42, 0])), pa(ring(0.17, 0.065, MORK, P * 2, [8, 20]), 0, 0, 0, [P / 2, 0, 0]),
]);
/** En krok i draget, för traktorn som bara ska dra. */
export const krokform = () => ihop([pa(cyl(0.07, 0.07, 0.3, STAL, 10), 0, 0, -0.12, [P / 2, 0, 0]), pa(ring(0.2, 0.065, STAL, P * 1.5, [8, 24]), 0, 0, -0.42, [0, P / 2, 0.6])]);
