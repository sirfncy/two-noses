import * as THREE from 'three';
import { ihop, kantad, kontur, malat, remsa, utanSkugga } from '../former';
import { klippt } from '../kontor/klipp';
import { snittsak, type Snitt } from '../kontor/snitt';
import type { Varldsvy } from '../varldsvy';
import { guldfarg } from './farg';
import type { G, V3 } from './form';

const klam = THREE.MathUtils.clamp;
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), m3 = new THREE.Matrix3(), v = new THREE.Vector3();
/** Ställer en form på sin plats. Till skillnad från `pa` vrids också konturens riktning med, så att en form med egna linjer kan vridas i efterhand. */
export function flytta(g: G, x: number, y: number, z: number, vrid: number | V3 = 0, s: number | V3 = 1): G {
  q4.setFromEuler(new THREE.Euler(...(typeof vrid === 'number' ? ([0, vrid, 0] as V3) : vrid)));
  g.applyMatrix4(m4.compose(new THREE.Vector3(x, y, z), q4, typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)));
  const k = g.attributes.kontur as THREE.BufferAttribute | undefined;
  if (k) {
    m3.setFromMatrix4(m4.makeRotationFromQuaternion(q4));
    for (let i = 0; i < k.count; i++) v.fromBufferAttribute(k, i).applyMatrix3(m3).toArray(k.array as Float32Array, i * 3);
  }
  return g;
}
const BIT = 24, LANGT = 9, SKIVA = 4;
/**
 * Var formen är på riktigt längs banan, i skivor om den är lång. Det som inte syns släcks efter den platsen.
 * Säger någon fel plats, eller är en stock så lång att ena änden syns när mitten är förbi, skulle den annars försvinna mitt i bilden.
 */
function skivor(g: G, z: number): { z: number; g: G }[] {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  if (max.z - min.z <= LANGT) return [{ z: klam(z, min.z, max.z), g }];
  const av = new Map<number, number[]>(), tre = (g.index ? g.toNonIndexed() : g), q = tre.attributes.position;
  for (let i = 0; i < q.count; i += 3) {
    const a = q.getZ(i), b = q.getZ(i + 1), c = q.getZ(i + 2), n = Math.floor((Math.min(a, b, c) + Math.min(SKIVA, Math.max(a, b, c) - Math.min(a, b, c)) / 2) / SKIVA);
    av.get(n)?.push(i) ?? av.set(n, [i]);
  }
  return [...av].map(([n, fran]) => {
    const ut = new THREE.BufferGeometry();
    for (const [namn, a] of Object.entries(tre.attributes) as [string, THREE.BufferAttribute][]) {
      const m = a.itemSize, ny = new (a.array.constructor as Float32ArrayConstructor)(fran.length * 3 * m);
      fran.forEach((i, k) => ny.set((a.array as Float32Array).subarray(i * m, (i + 3) * m), k * 3 * m));
      ut.setAttribute(namn, new THREE.BufferAttribute(ny, m, a.normalized));
    }
    return { z: (n + 0.5) * SKIVA, g: ut };
  });
}
/** Allt i ett material som står stilla. Det slås ihop i stycken längs banan, och bara stycket som syns ritas. */
export class Stilla {
  private delar: { z: number; g: G }[] = [];
  constructor(private material: THREE.Material = malat, private kant = 0.05, private skugga = true) {}
  lagg(g: G, x: number, y: number, z: number, vrid: number | V3 = 0, s: number | V3 = 1): this {
    // `remsa` läser hörnen i ordning, tre och tre. En form där flera trianglar delar på samma hörn får därför egna.
    const egna = g.index && g.index.count !== g.attributes.position.count ? kantad(g).toNonIndexed() : g;
    this.delar.push(...skivor(flytta(kantad(egna), x, y, z, vrid, s), z));
    return this;
  }
  bygg(vy: Varldsvy) {
    const bitar = new Map<number, { z: number; g: G }[]>();
    for (const d of this.delar) bitar.set(Math.floor(d.z / BIT), [...(bitar.get(Math.floor(d.z / BIT)) ?? []), d]);
    this.delar.length = 0;
    for (const [n, delar] of bitar) {
      const r = remsa(delar, (n + 1) * BIT, this.kant, this.material);
      if (!this.skugga) r.g.traverse((o) => (o.castShadow = false));
      // Utan bredd på linjen, längst bort i diset, ritas ingen linje alls.
      if (!this.kant) r.g.children.filter((o) => o.userData.kontur).forEach((o) => o.removeFromParent());
      vy.rot.add(r.g);
      vy.bitar.push({ ...r, z: (n + 0.5) * BIT, d: BIT + 6 });
      delar.length = 0;
    }
  }
}
/** En skärm med titthål, som i `snitt.ts`. Delarna får blanda form med och utan egna linjer. Pyramidens höga väggar kastar ingen skugga, för den skulle lägga sig som ett streck tvärs över golvet. */
export function skarm(vy: Varldsvy, z: number, d: number, delar: G[], kant = 0.05, q?: Snitt, skugga = true) {
  const g = snittsak(ihop(delar.map((f) => kantad(f))), kant, q);
  if (!skugga) utanSkugga(g);
  vy.rot.add(g);
  vy.bitar.push({ g, z, d, klipp: klippt(g.children[0] as THREE.Mesh, z, d) });
  return g;
}
/** Det senast byggda stycket kastar ingen skugga, som målningarna på en vägg. */
export function skugglos(vy: Varldsvy) {
  const b = vy.bitar[vy.bitar.length - 1];
  utanSkugga(b.g);
  b.klipp = undefined;
}
/** Guldet som rör sig, till en `Samling`. */
export const GULDSNITT: Snitt = { material: guldfarg, kontur: (b) => kontur(b), iris: { value: new THREE.Vector4() } };
