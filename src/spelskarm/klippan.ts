import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { BANK } from '../varldar/korallrevet';
import { farga, slump } from './former';
import type { Havspensel } from './havsfarg';
import { anemon, BERG, grenkorall, hjarnkorall, KORALL, rorsvamp, solfjader } from './korall';

type P3 = [number, number, number];
const P = Math.PI, { sin, cos } = Math;
const mjuk = (a: number, b: number, v: number) => { const q = Math.max(0, Math.min(1, (v - a) / (b - a))); return q * q * (3 - 2 * q); };

/** Ovalen som klippan följer, samma som sandbankens, och hur högt och djupt den går. */
const MITT = (BANK.z0 + BANK.z1) / 2, RX = 13.6, RZ = 11.4, TOPP = BANK.topp - 1.7, DJUP = -14, FRAN = -1, TILL = P + 1, MEDEL = (RX + RZ) / 2;
/** Bumlingarna som klippan är hopvuxen av: läget längs väggen och i höjdled, hur stora de är och hur långt de sticker ut. */
const BUMLINGAR = Array.from({ length: 11 }, (_, rad) => Array.from({ length: 16 }, (_, k) => {
  const n = rad * 16 + k;
  return { n, s: ((TILL - FRAN) * MEDEL * (k + (rad % 2) * 0.5 + (slump(n, 1) - 0.5) * 0.5)) / 15.5, y: 20.6 - rad * 3.3 + (slump(n, 2) - 0.5) * 1.4, r: 2.5 + slump(n, 3) * 1.3, ut: 1 + slump(n, 4) * 1.1 };
})).flat();

/** Hur långt väggen buktar ut här, vilken bumling det är och hur långt ner i en skreva det är. */
function bukt(a: number, y: number) {
  const s = (a - FRAN) * MEDEL;
  let ut = 0, n = 0, skreva = 1;
  for (const q of BUMLINGAR) {
    const d = ((s - q.s) / q.r) ** 2 + ((y - q.y) / (q.r * 0.8)) ** 2;
    if (d >= 1) continue;
    const h = q.ut * (1 - d) ** 0.6;
    if (h > ut) (ut = h), (n = q.n), (skreva = 1 - (1 - d) ** 0.6);
  }
  // Överst är den slät, för där ska ubåten få plats.
  return { ut: ut * (0.12 + 0.88 * mjuk(TOPP, TOPP - 4.5, y)), n, skreva };
}
function punkt(a: number, y: number): P3 {
  const { ut } = bukt(a, y), knol = (brus(cos(a) * 9, y * 0.8, sin(a) * 9) - 0.5) * 0.7, bas = 1.0 - 0.13 * mjuk(TOPP - 0.8, TOPP, y) - 0.05 * mjuk(20, 8, y) + 0.2 * mjuk(4, DJUP, y);
  const vag = 1 + 0.05 * sin(a * 3 + 1) + 0.03 * sin(a * 5 + 2.4), rx = RX * bas * vag + ut + knol, rz = RZ * bas * vag + ut + knol;
  return [cos(a) * rx, y, MITT + sin(a) * rz];
}

/** Klippan under sandbanken, som ubåten stiger längs: ett enda stycke av runda bumlingar, med koraller i skrevorna. */
export function klippan(pensel: Havspensel) {
  const N = 132, R = 56, lage: number[] = [], index: number[] = [], bas = BERG.map((f) => new THREE.Color(f)), skorpa = KORALL.map((f) => new THREE.Color(f)), alg = new THREE.Color('#8fd6b0'), djup = new THREE.Color('#1f4f86'), ljus = new THREE.Color('#e6e2ff'), c = new THREE.Color();
  for (let k = 0; k <= R; k++) for (let i = 0; i <= N; i++) lage.push(...punkt(FRAN + ((TILL - FRAN) * i) / N, TOPP + (DJUP - TOPP) * (k / R)));
  for (let k = 0; k < R; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i, b = a + N + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lage, 3)).setIndex(index);
  g.computeVertexNormals();
  // Färgen räknas i samma punkter som formen: mörkt i skrevorna, alger där det ligger platt och skorpa av korall i fläckar.
  const norm = g.attributes.normal, farger: THREE.Color[] = [];
  for (let k = 0; k <= R; k++) for (let i = 0; i <= N; i++) {
    const j = k * (N + 1) + i, a = FRAN + ((TILL - FRAN) * i) / N, [x, y, z] = [lage[j * 3], lage[j * 3 + 1], lage[j * 3 + 2]], { n, skreva } = bukt(a, y), f = brus(x * 0.7 + 3, y * 0.8, z * 0.7), flack = brus(x * 0.9 + n, y * 0.9 + 4, z * 0.9);
    c.copy(bas[n % 4]).lerp(ljus, mjuk(0.5, 0.75, f) * 0.5);
    if (flack > 0.58) c.lerp(skorpa[n % 5], mjuk(0.58, 0.68, flack) * 0.7);
    c.lerp(alg, mjuk(0.2, 0.62, norm.getY(j)) * 0.7).multiplyScalar(1 - 0.5 * mjuk(0.55, 1, skreva));
    farger.push(c.clone().lerp(djup, mjuk(12, -10, y) * 0.8));
  }
  const nyckel = new Map(farger.map((f, j) => [`${lage[j * 3].toFixed(3)},${lage[j * 3 + 1].toFixed(3)},${lage[j * 3 + 2].toFixed(3)}`, f]));
  const form = farga(g, (x, y, z) => nyckel.get(`${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`) ?? bas[0]), q = form.attributes.position;
  // Den är så stor att den inte kan blekna i ett stycke. Varje punkt är sin egen framsida.
  form.setAttribute('fram', new THREE.BufferAttribute(Float32Array.from({ length: q.count * 2 }, (_, i) => (i % 2 ? q.getY(i >> 1) : q.getZ(i >> 1))), 2));
  pensel.stort(BANK.z0, form);
  // Koraller, störst högst upp där ljuset når. De växer utåt och uppåt.
  const upp = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < 34; k++) {
    const a = 0.3 + (P - 0.6) * ((k * 0.618 + 0.2) % 1), y = 21 - 23 * ((k + 0.5) / 34), h = 0.02, [p, u, v] = [punkt(a, y), punkt(a + h, y), punkt(a, y - h)].map((q) => new THREE.Vector3(...q));
    const ut = u.sub(p).cross(v.sub(p)).normalize(), f = KORALL[Math.floor(slump(k, 21) * 6)], s = (1.35 - 0.5 * (k / 34)) * (0.8 + slump(k, 22) * 0.5), typ = k % 5;
    const form = typ === 0 ? solfjader(s * 1.3, f, k) : typ === 1 ? rorsvamp(s, f, k) : typ === 2 ? hjarnkorall(s * 0.6, f, k) : typ === 3 ? grenkorall(s * 1.1, f, k) : anemon(s * 0.5, f, k);
    form.applyMatrix4(new THREE.Matrix4().compose(p.addScaledVector(ut, -0.1), new THREE.Quaternion().setFromUnitVectors(upp, ut.multiplyScalar(0.75).add(upp).normalize()), new THREE.Vector3(1, 1, 1)));
    (typ === 4 ? pensel.smatt : pensel.stort)(p.z, form);
  }
}
