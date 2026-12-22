import * as THREE from 'three';
import type { Klot } from '../karaktarer/typ';

/** Mjuka kroppar: avlånga klot som smälter ihop till en enda yta. Hundarna och människorna byggs så. */
export type P3 = [number, number, number];
export type Falt = (x: number, y: number, z: number) => number;
export const smalt = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
/** Avståndet till ytan av alla klot, hopsmälta. */
export const klotfalt = (lista: Klot[]): Falt => (x, y, z) => {
  let d = 1e9;
  for (const [a, b, r1, r2, mjuk] of lista) {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1)));
    d = smalt(d, Math.hypot(px - bx * t, py - by * t, pz - bz * t) - r1 - (r2 - r1) * t, mjuk);
  }
  return d;
};
export function ruta(lista: Klot[], speglad: boolean): [P3, P3] {
  const lo: P3 = [9, 9, 9], hi: P3 = [-9, -9, -9];
  for (const [a, b, r1, r2] of lista) for (const [p, r] of [[a, r1], [b, r2]] as const) for (let i = 0; i < 3; i++) {
    lo[i] = Math.min(lo[i], p[i] - r - 0.12);
    hi[i] = Math.max(hi[i], p[i] + r + 0.12);
  }
  return speglad ? [[-hi[0], lo[1], lo[2]], hi] : [lo, hi];
}

/** Gör ett nät av ytan där fältet är noll ("surface nets"). */
export function nat(f: Falt, [lo, hi]: [P3, P3], s = 0.036) {
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / s) + 1), id = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k);
  const F = new Float32Array(n[0] * n[1] * n[2]), vid = new Int32Array(F.length).fill(-1), P: number[] = [], I: number[] = [], N: number[] = [];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) F[id(i, j, k)] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    for (let q = 0; q < 8; q++) c[q] = F[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
    let x = 0, y = 0, z = 0, m = 0;
    for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) {
      const t = c[a] / (c[a] - c[b]);
      x += (a & 1) + ((b & 1) - (a & 1)) * t;
      y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
      z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
      m++;
    }
    if (m) {
      vid[id(i, j, k)] = P.length / 3;
      P.push(lo[0] + (i + x / m) * s, lo[1] + (j + y / m) * s, lo[2] + (k + z / m) * s);
    }
  }
  const fyr = (a: number, b: number, c: number, d: number, vand: boolean) => (vand ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d));
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const a = F[id(i, j, k)] < 0;
    if (a !== F[id(i + 1, j, k)] < 0) fyr(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], !a);
    if (a !== F[id(i, j + 1, k)] < 0) fyr(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], !a);
    if (a !== F[id(i, j, k + 1)] < 0) fyr(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], !a);
  }
  const h = 0.01, v = new THREE.Vector3();
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = [P[i], P[i + 1], P[i + 2]];
    v.set(f(x + h, y, z) - f(x - h, y, z), f(x, y + h, z) - f(x, y - h, z), f(x, y, z + h) - f(x, y, z - h)).normalize();
    N.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g.setIndex(I);
}
export function mala(g: THREE.BufferGeometry, farg: (x: number, y: number, z: number) => string) {
  const p = g.attributes.position, a = new Float32Array(p.count * 3), sedda = new Map<string, THREE.Color>();
  for (let i = 0; i < p.count; i++) {
    const f = farg(p.getX(i), p.getY(i), p.getZ(i));
    if (!sedda.has(f)) sedda.set(f, new THREE.Color(f));
    sedda.get(f)!.toArray(a, i * 3);
  }
  // Ytan är slät, så konturen kan följa ytans egna riktningar.
  return g.setAttribute('color', new THREE.BufferAttribute(a, 3)).setAttribute('kontur', g.attributes.normal);
}
/** Går från utsidan in mot mitten på höjden y och ger punkten där ytan börjar, med riktningen utåt. */
export function yttersta(f: Falt, vinkel: number, y: number, x0 = 0) {
  const sx = Math.sin(vinkel), sz = Math.cos(vinkel);
  let r = 1.5;
  while (r > 0 && f(x0 + sx * r, y, sz * r) > 0) r -= 0.01;
  const x = x0 + sx * r, z = sz * r, h = 0.01;
  return { p: new THREE.Vector3(x, y, z), n: new THREE.Vector3(f(x + h, y, z) - f(x - h, y, z), f(x, y + h, z) - f(x, y - h, z), f(x, y, z + h) - f(x, y, z - h)).normalize() };
}
