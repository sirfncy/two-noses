import * as THREE from 'three';
import type { Block } from '../../regler/bana';
import { jamntKanten } from '../../regler/strand';
import { ihop, kantad, pa, slump } from '../former';
import { sten, type G } from '../oken/form';
import { BERG } from './farg';
import { lov } from './vaxter';

/** Djungelns buktiga kanter i bild: ovansidan på öarna, och stenarna och mossan som följer kanten runt öar, klippor och hyllor. Formen kommer från blocken, samma som kropparna. */
export interface Kant { x: number; z: number; nx: number; nz: number; s: number }
/** Hela kanten på en ö. */
export const runt = (b: Block): Kant[] => jamntKanten(b, 0.4);
/** En kant tvärs över banan, från vänster till höger. `z` ger var den går. */
export function tvars(halv: number, z: (x: number) => number): Kant[] {
  let s = 0;
  return Array.from({ length: Math.round(halv * 4) + 1 }, (_, i) => {
    const x = -halv + i / 2, lutar = z(x + 0.1) - z(x - 0.1), l = Math.hypot(0.2, lutar);
    if (i) s += Math.hypot(0.5, z(x) - z(x - 0.5));
    return { x, z: z(x), nx: -lutar / l, nz: 0.2 / l, s };
  });
}

/** Ovansidan på en ö, i markens färger: från mitten ut till kanten, och en skål ner under vattnet eller lavan. */
export function ovansida(b: Block, slag: (x: number, z: number) => readonly number[]): G {
  const kant = jamntKanten(b, 0.55), n = kant.length, rygg = Math.max(0, (b.b - b.d) / 2) * 0.9, langs = Math.max(0, (b.d - b.b) / 2) * 0.9;
  const mitt = (k: Kant) => [b.x + Math.max(-rygg, Math.min(rygg, k.x - b.x)), b.z + Math.max(-langs, Math.min(langs, k.z - b.z))];
  const rader: ((k: Kant) => [x: number, y: number, z: number])[] = [
    ...[0, 0.3, 0.58, 0.82].map((u) => (k: Kant): [number, number, number] => { const [x, z] = mitt(k); return [x + (k.x - x) * u, b.topp, z + (k.z - z) * u]; }),
    ...([[0.22, 0], [0.04, -0.06], [0.1, -2.2 - b.topp]] as const).map(([in_, y]) => (k: Kant): [number, number, number] => [k.x - k.nx * in_, b.topp + y, k.z - k.nz * in_]),
  ];
  const lage: number[] = [], nr: number[] = [], s: number[] = [], hor = (r: number, i: number) => {
    const k = kant[i % n], p = rader[r](k);
    lage.push(...p);
    s.push(...slag(p[0], p[2]));
    if (r < 5) nr.push(0, 1, 0); else nr.push(k.nx * 0.99, 0.12, k.nz * 0.99);
  };
  for (let r = 0; r < rader.length - 1; r++) for (let i = 0; i < n; i++) {
    hor(r + 1, i), hor(r, i), hor(r + 1, i + 1);
    hor(r + 1, i + 1), hor(r, i), hor(r, i + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(lage, 3));
  g.setAttribute('slag', new THREE.Float32BufferAttribute(s, 4));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(lage.length).fill(1), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3));
  return g;
}

const vid = (kant: Kant[], s: number) => { const i = kant.findIndex((k) => k.s >= s); return kant[i < 0 ? kant.length - 1 : i]; };
/** Platsen på kanten, vriden så att det som läggs där vetter utåt. (x, z) räknas från `z0`. */
const dit = (g: G, k: Kant, y: number, ut: number, z0: number) => pa(g, k.x + k.nx * ut, y, k.z + k.nz * ut - z0, [0, Math.atan2(k.nx, k.nz), 0]);
/** Stenar i rader längs kanten, från `fot` upp till `topp`, bara där `med` säger. `grov` ger större och färre stenar. */
export function stenlangs(kant: Kant[], fot: number, topp: number, z0: number, fro: number, f: readonly [string, string, string] = [BERG.mork, BERG.mellan, BERG.mossa], med: (k: Kant) => boolean = (k) => k.nz > -0.25, grov = 1): G {
  const d: G[] = [], rader = Math.max(1, Math.round((topp - fot) / (1.35 * grov))), h = (topp - fot) / rader, hela = kant[kant.length - 1].s;
  for (let r = 0; r < rader; r++) for (let i = 0, s = -slump(r, fro) * 0.8; s < hela; i++) {
    const w = (1.5 + slump(i, r + fro) * 1.5) * grov, k = vid(kant, s + w / 2);
    s += w * 0.97;
    if (med(k)) d.push(kantad(dit(sten(w, h * 1.08, 1.1, i + r * 7 + fro, r === rader - 1 ? [f[1], f[1]] : [f[1], f[0]], 0.3, 1), k, fot + r * h - 0.04, -0.46 + (slump(i, r + 3) - 0.5) * 0.2, z0)));
  }
  return ihop(d);
}
/** Mossa som hänger över kanten, som en ojämn list av lövtuvor. */
export function mossalangs(kant: Kant[], topp: number, z0: number, fro: number, f: readonly string[] = ['#4b8b45', '#74b04b', '#b2d862']): G {
  const hela = kant[kant.length - 1].s, n = Math.round(hela / 1.15), d: G[] = [];
  for (let i = 0; i < n; i++) { const k = vid(kant, ((i + 0.5) / n) * hela); if (k.nz > -0.25) d.push(dit(lov(0.62 + slump(i, fro) * 0.3, i + fro, 0.42, f, 1), k, topp - 0.1 - slump(i, fro + 5) * 0.12, -0.04, z0)); }
  return ihop(d);
}
