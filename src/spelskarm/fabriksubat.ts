import * as THREE from 'three';
import { BLACK, boll, cyl, farga, glsl, ihop, malatMaterial, pa, ring, ror, sak, svarv, utanSkugga } from './former';
import { glaset, P, type G, type P3 } from './fabriksform';
import { mala, nat, smalt } from './mjuk';

/**
 * Ubåten från Korallrevet (`ubat.ts`) när den ligger vid ytan: samma färger, fönster och lampa, men med urgröpta öppningar som hundarna kan hoppa ner i.
 * Rälsen som lampan åker på ligger ner som en reling. Fören är åt +z.
 */
export interface Ubat {
  /** Vattenlinjen ligger i y = 0. */
  g: THREE.Group;
  /** Kupolernas mitt längs båten, den främre först, och hur högt upp kanten på öppningarna sitter. */
  luckor: readonly [number, number];
  kant: number;
  /** Fäller undan en av kupolerna: 0 är stängd och 1 helt öppen. */
  oppna(i: number, f: number): void;
  /** Propellern och periskopet, i radianer. */
  snurra(propeller: number, periskop: number): void;
}
/** Skrovets halva bredd, höjd och längd, och mitten i höjdled. Ovansidan är lite plattare än undersidan. */
export const SKROV = { b: 1.2, h: 1, l: 2.5, y: 0.5, platt: 0.86 } as const;
/** Kupolerna: bredd och höjd. De är högre än en halv boll, så att ett huvud med öron får plats. */
export const KUPOL = { r: 0.7, h: 1.02 } as const;
const GUL = '#ffc933', ORANGE = '#e0701c', VIT = '#fff6dc', MASSING = '#d98f1f';
/** Relingen: halva bredden, halva längden och höjden över vattnet. */
const RALS = { b: 1.46, l: 2.8, y: 0.36 };
/** Lacken: orange köl, en vit rand längs vattnet och tunna fogar mellan plåtarna. */
const skrovfarg = malatMaterial('ubatens-skrov', `
diffuseColor.rgb=mix(mix(${glsl(ORANGE)},${glsl(VIT)},smoothstep(.12,.135,vQ.y)),diffuseColor.rgb,smoothstep(.255,.27,vQ.y));
float fog=min(abs(vQ.z-.0),min(abs(vQ.z-1.98),abs(vQ.z+1.72)));
diffuseColor.rgb*=1.-.22*(1.-smoothstep(.008,.022,fog))*step(vQ.y,1.2);`);

/** Kupolernas mitt längs båten, den främre först, och hur högt kanten på öppningarna sitter. */
const LUCKOR = [0.76, -0.86] as const, KANT = 1.44;
/** Avståndet till skrovets yta, minus är inne i båten. Skrovet och halsarna runt öppningarna är en enda mjuk form. */
export function skrovet(x: number, y: number, z: number) {
  const hy = y > SKROV.y ? SKROV.platt : SKROV.h, qx = x / SKROV.b, qy = (y - SKROV.y) / hy, qz = Math.abs(z / SKROV.l) ** (z > 0 ? 1.35 : 1.08), k = Math.hypot(qx, qy, qz);
  let d = (k * (k - 1)) / Math.max(0.2, Math.hypot(qx / SKROV.b, qy / hy, qz / SKROV.l));
  for (const q of LUCKOR) d = smalt(d, Math.max(Math.hypot(x, z - q) - 0.75, y - KANT + 0.02, 0.6 - y), 0.42);
  return d;
}

export function byggUbat(): Ubat {
  const g = new THREE.Group(), luckor = LUCKOR, kant = KANT;
  // Urgröpt där hundarna sitter.
  const falt = (x: number, y: number, z: number) => luckor.reduce((d, q) => Math.max(d, -Math.max(Math.hypot(x, z - q) - 0.65, 1 - y)), skrovet(x, y, z));
  g.add(sak(mala(nat(falt, [[-1.4, -0.75, -2.8], [1.4, 1.7, 2.8]], 0.088), () => GUL), 0.05, skrovfarg));
  const delar: G[] = luckor.map((z) => pa(ring(0.72, 0.09, ORANGE, 2 * P, [10, 40]), 0, kant - 0.02, z, [P / 2, 0, 0]));
  // Tre runda fönster med mässing om på var sida, och fenorna baktill.
  for (const s of [-1, 1]) {
    for (const [x, z, v] of [[0.983, 1.55, 1.233], [1.17, 0.2, 1.55], [1.036, -1.15, 1.81]] as const) delar.push(pa(ring(0.21, 0.06, '#ffe08a'), s * x, 0.7, z, [0, s * v, 0]), pa(cyl(0.2, 0.2, 0.06, '#143a52', 20).rotateX(P / 2), s * x, 0.7, z, [0, s * v, 0]));
    delar.push(pa(boll(0.5, ORANGE, 14), s * 0.88, 0.46, -1.76, [0, s * 0.5, 0], [1, 0.12, 0.6]));
  }
  delar.push(pa(boll(0.5, ORANGE, 14), 0, 1.06, -2.12, [0.35, 0, 0], [0.13, 0.95, 0.6]), pa(ring(0.5, 0.065, ORANGE), 0, SKROV.y, -2.62), ...[0, P / 2].map((v) => pa(cyl(0.035, 0.035, 0.98, ORANGE, 6), 0, SKROV.y, -2.62, [0, 0, v])));
  // Relingen med sina fästen, och lampan i fören.
  const reling = (a: number): P3 => [Math.sin(a) * RALS.b, RALS.y, Math.cos(a) * RALS.l];
  delar.push(farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => new THREE.Vector3(...reling((i / 40) * 2 * P))), true), 80, 0.05, 8, true), MASSING));
  for (const s of [-1, 1]) for (const [a, x, z] of [[0.9, 0.86, 1.5], [P / 2, 1.12, 0.05], [2.2, 0.9, -1.42]]) delar.push(ror([reling(s * a), [(reling(s * a)[0] + s * x) / 2, RALS.y + 0.05, (reling(a)[2] + z) / 2], [s * x, RALS.y + 0.08, z]], 0.045, MASSING, 4, 6));
  delar.push(ror([reling(0), [0, RALS.y + 0.06, 2.55], [0, RALS.y + 0.1, 2.3]], 0.045, MASSING, 4, 6), pa(svarv([[0, -0.22], [0.11, -0.21], [0.17, -0.1], [0.25, 0.14], [0.27, 0.2]], (_x, y) => new THREE.Color(y > 0.1 ? VIT : ORANGE), 18), 0, RALS.y + 0.02, RALS.l + 0.16, [P / 2, 0, 0]), pa(boll(0.235, '#fff3b8', 14), 0, RALS.y + 0.02, RALS.l + 0.35, [0, 0, 0], [1, 1, 0.42]));
  g.add(sak(ihop(delar), 0.05));
  // Mörkret nere i båten. Det ligger strax under kanten, så att hundarna sticker upp ur det.
  for (const z of luckor) g.add(new THREE.Mesh(farga(new THREE.CircleGeometry(0.7, 28).rotateX(-P / 2).translate(0, 1.3, z), '#3a2430'), new THREE.MeshBasicMaterial({ vertexColors: true })));
  // Kupolerna rullar undan bakåt ner i skrovet, som ett visir.
  const kupoler = luckor.map((z) => {
    const m = new THREE.Mesh(farga(new THREE.SphereGeometry(1, 32, 14, 0, 2 * P, 0, P / 2), '#d8f4ff'), glaset);
    m.scale.set(KUPOL.r, KUPOL.h, KUPOL.r);
    m.position.set(0, kant - 0.02, z);
    m.renderOrder = 2;
    g.add(m);
    return m;
  });
  const propeller = utanSkugga(sak(ihop([pa(cyl(0.1, 0.13, 0.26, VIT, 12), 0, 0, 0, [P / 2, 0, 0]), ...[0, 1, 2].map((i) => pa(boll(0.22, VIT, 10), Math.sin(i * 2.094) * 0.24, Math.cos(i * 2.094) * 0.24, 0, [0.5, 0, -i * 2.094], [0.62, 1, 0.22]))]), 0.03));
  propeller.position.set(0, SKROV.y, -2.62);
  const periskop = sak(ihop([ror([[0, 0, 0], [0, 0.9, 0], [0, 1.32, 0.03], [0, 1.46, 0.2], [0, 1.47, 0.34]], 0.1, ORANGE, 18, 10), pa(cyl(0.16, 0.12, 0.2, ORANGE, 14), 0, 1.47, 0.4, [P / 2, 0, 0]), pa(boll(0.13, '#8fdcf0', 12), 0, 1.47, 0.49, [0, 0, 0], [1, 1, 0.5]), pa(boll(0.05, '#ffffff', 8), -0.04, 1.52, 0.55), pa(ring(0.13, 0.04, BLACK), 0, 0.06, 0, [P / 2, 0, 0])]), 0.04);
  periskop.position.set(0, 1.08, -1.98);
  g.add(propeller, periskop);
  return {
    g, luckor, kant,
    oppna: (i, f) => (kupoler[i].rotation.x = -f * P),
    snurra: (a, b) => ((propeller.rotation.z = a), (periskop.rotation.y = b)),
  };
}
