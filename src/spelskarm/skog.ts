import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { boll, farga, hud, ror, slump } from './former';
import type { Pensel } from './varldsvy';

/** Bokar: släta grå stammar med rötter som greppar om marken, och ett tak av löv. */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI;

/** En bokstam, h hög och r tjock, med n som slump. Barken har mörkare ränder och mossa längst ner. `fin` är hur noga den är formad: 1 nära, mindre längre bort. */
export function bokstam(h: number, r: number, n: number, ton = '#9fadaa', fin = 1): G[] {
  const c = new THREE.Color(), V = Math.round(20 * fin), L = Math.round(12 * fin), lutx = (slump(n, 1) - 0.5) * 0.12 * h, lutz = (slump(n, 2) - 0.5) * 0.06 * h;
  const mitt = (t: number): [number, number] => [lutx * t * t + 0.18 * r * Math.sin(t * 5 + n), lutz * t * t];
  const yta = farga(hud(Array.from({ length: V }, (_, i) => { const a = (i / V) * 2 * P; return Array.from({ length: L }, (_, k): P3 => {
    const t = (k / (L - 1)) ** 1.5, [mx, mz] = mitt(t), fot = 1 + 0.95 * Math.exp(-t * h * 0.95) * (0.75 + 0.45 * Math.cos(a * 5 + n)), rr = r * (1 - 0.42 * t) * fot * (1 + 0.05 * Math.sin(a * 3 + t * 6 + n));
    return [mx + Math.sin(a) * rr, t * h - 0.1, mz + Math.cos(a) * rr];
  }); })), (x, y, z) => {
    const f = brus(x * 1.8 + n, y * 0.6, z * 1.8), rand = brus(x * 1.2, y * 3.6 + n, z * 1.2);
    if (y < 1.1 && f > 0.44 + y * 0.12) return c.set(f > 0.58 ? '#8fb85a' : '#6f9a48');
    return c.set(ton).multiplyScalar(rand > 0.64 ? 0.78 : f > 0.6 ? 1.12 : f < 0.4 ? 0.9 : 1);
  });
  const antal = fin < 0.8 ? 4 : 6, rotter = Array.from({ length: antal }, (_, k) => { const a = (k / antal) * 2 * P + slump(n, k) * 0.7, l = r * (1.9 + slump(n, k + 4) * 1.5), v = (slump(n, k + 8) - 0.5) * 1.1; return ror([0.7, 1.25, 1.9, 2.6].map((u, i): P3 => { const d = (u / 2.6) * l + r * 0.5, w = a + v * (i / 3) ** 2; return [Math.sin(w) * d, [0.5, 0.24, 0.1, -0.12][i] * r, Math.cos(w) * d]; }), r * 0.17, (_x: number, y: number) => c.set(ton).multiplyScalar(y > r * 0.12 ? 0.98 : 0.8), fin < 0.8 ? 5 : 7, 6); });
  return [yta, ...rotter];
}
/** En lövklunga av mjuka bollar. */
export function lovverk(R: number, n: number, farg: readonly string[], fin = 14): G[] {
  return Array.from({ length: 5 }, (_, k) => { const a = (k / 5) * 2 * P + n, s = R * (0.62 + slump(n, k) * 0.36), g = boll(s, (_x, y) => farg[y > s * 0.35 ? 2 : y > -s * 0.3 ? 1 : 0], fin); return g.scale(1.15, 0.72, 1).translate(Math.sin(a) * R * 0.72, (slump(n, k + 7) - 0.4) * R * 0.5, Math.cos(a) * R * 0.5); });
}
/** En lövklunga med tuvig kant, som penseldrag av löv: mörk undertill och ljus i toppen. */
export function lovtuva(r: number, n: number, [mork, mitt, ljus]: readonly string[], hojd = 0.86, fin = 3): G {
  const g = new THREE.IcosahedronGeometry(r, fin), p = g.attributes.position, nr = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 1 + 0.26 * (brus((x / r) * 2.7 + n * 5, (y / r) * 2.7, (z / r) * 2.7) - 0.5) + 0.2 * (brus((x / r) * 6.5, (y / r) * 6.5 + n, (z / r) * 6.5) - 0.5);
    p.setXYZ(i, x * k, y * k * hojd, z * k);
    nr.setXYZ(i, ...v.set(x, y / hojd, z).normalize().toArray());
  }
  return farga(g, (x, y, z) => { const q = y / (r * hojd) + (brus((x / r) * 3.4 + n, (y / r) * 3.4, (z / r) * 3.4) - 0.5) * 1.1; return c.set(q > 0.42 ? ljus : q > -0.2 ? mitt : mork); });
}
/** Skogskanten i slutet av Traktoråkern. Träden blir tätare bortåt, och mitt i gapar en öppning. Runt `fri` flyttas de utåt, så att pumpan får plats. */
export function skogskanten({ stort }: Pensel, z0: number, z1: number, H: number, fri?: [x: number, z: number, r: number]) {
  const LOV = ['#3f7d45', '#5c9c4e', '#8abb58'], lagg = (z: number, x: number, g: G[]) => stort(z, ...g.map((q) => q.translate(x, 0, z)));
  for (let z = z0, n = 0; z > z1 - 22; z -= 3.7, n++) for (const s of [-1, 1]) for (const rad of [0, 1]) {
    const bakom = z < z1 - 3, x0 = s * (bakom ? 3.4 + slump(n, s + rad) * 3.2 + rad * 5.4 : H + 1.4 + slump(n, s) * 1.8 + rad * 5.2), r = 0.62 + slump(n, s + 2 + rad) * 0.42, h = 11 + slump(n, 5 + rad) * 4, pz = z - rad * 1.7, tatt = !!fri && Math.abs(pz - fri[1]) < fri[2] + 0.8 && x0 > 0, x = tatt ? Math.max(x0, fri[0] + fri[2] + 0.7 + rad * 4) : x0;
    lagg(pz, x, bokstam(h, r, n * 4 + s + rad * 2, undefined, rad ? 0.65 : 0.9));
    lagg(pz, x + s, lovverk(3.1 + slump(n, rad + 3), n + rad + s, LOV, rad ? 9 : 11).map((g) => g.translate(0, h - 1.2, 0)));
  }
}
