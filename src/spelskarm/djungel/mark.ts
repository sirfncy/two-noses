import * as THREE from 'three';
import { brus } from '../../karaktarer/pals';
import { DJUNGEL, HYLLOR, KLIPPA, OAR, SIDOHYLLA } from '../../varldar/djungeln';
import { bortom } from '../../regler/djungel/stenarna';
import { utanSkugga } from '../former';
import type { Varldsvy } from '../varldsvy';
import { gyttjefarg, lavafarg, markfarg, vattenfarg } from './farg';
import { klam, mjuk } from './del';

/**
 * Djungelns mark: en enda yta med branter, raviner, gyttja och vulkanens trappa, precis så hög som i reglerna där hundarna kan gå.
 * Utanför reser sig mossiga slänter där träden växer.
 */
const KANT = 13.8, DJUPT = -2.1, R = DJUNGEL.ritt, L = DJUNGEL.lian, G = DJUNGEL.agg;
/** Raviner i ritten: mitten, halva bredden och vilken sida de finns på: 1 är trehorningens, -1 långhalsens och 0 båda. */
export const RAVINER = [
  ...R.hinder.flatMap((h) => (h.typ === 'sten' ? [] : [{ z: h.ravin, d: 2, sida: h.typ === 'lagg' ? 1 : -1 }])),
  ...R.galopp.hinder.flatMap((h) => (h.typ === 'ravin' ? [{ z: h.z - 0.4, d: 1.35, sida: 0 }] : [])),
];
/** Gropen dit den första stenen rullar. */
const GROP = R.hinder.flatMap((h) => (h.typ === 'sten' ? [[R.spar[0], h.grop] as const] : []))[0];
/** Krokodilfloden: vattnet mellan stränderna står högre än annat vatten, så att ryggarna precis sticker upp. */
export const FLODEN = DJUNGEL.krok.strander.slice(0, 3).map((s, n): [number, number] => [s[1], DJUNGEL.krok.strander[n + 1][0]]), FLODYTA = -0.34;
/** Ravinen som de flyger genom: mycket djupare än allt annat, med en fors längst ner. */
export const RAVIN: [number, number] = [-468, -624], RAVINDJUP = -9;
export const VATTEN: [number, number][] = [...FLODEN, RAVIN, [KLIPPA.a, KLIPPA.b0], [KLIPPA.b1, KLIPPA.c0], [KLIPPA.c1, KLIPPA.d], ...DJUNGEL.sten.rum.map((r): [number, number] => [r.kant, bortom(r)]), [G.stockar.z0, G.land]];
const GYTTJA: [number, number] = [L.plan[0].z1, L.plan[3].z0], LAVA0 = OAR[0][1];
export const LAVAYTA = -0.5;
/** Höjden längs banan där det är lika högt tvärs över. */
const NIVA: [z0: number, z1: number, y: number][] = [[KLIPPA.b0, KLIPPA.b1, KLIPPA.b], [KLIPPA.c0, KLIPPA.c1, KLIPPA.c], ...VATTEN.map(([a, b]): [number, number, number] => [a, b, a === RAVIN[0] ? RAVINDJUP : DJUPT])];
const HYLLKANT = HYLLOR.map((_, n) => (n ? 6 : 10));
/** Raderna där marken har en skarp kant. */
const KANTZ = [...NIVA.flatMap(([a, b]) => [a, b]), GYTTJA[0], GYTTJA[1], ...L.plan.slice(1, 3).flatMap((p) => [p.z0, p.z1]), LAVA0, ...HYLLOR.flatMap((h) => [h.z0, h.z1])];
const KANTX = (z: number) => (z < HYLLOR[0].z0 + 1 ? [-10, -6, 6, 10] : z < LAVA0 + 6 && z > OAR.at(-1)![1] - 6 ? [-6, 6] : z < GYTTJA[0] + 1 && z > GYTTJA[1] - 1 ? [-7, -5, 5, 7] : []);
/** En fyrkant med runda hörn: minus inuti. */
const rund = (x: number, z: number, halv: number, z0: number, z1: number, r = 1.1) => { const dx = Math.abs(x) - halv + r, dz = Math.abs(z - (z0 + z1) / 2) - (z0 - z1) / 2 + r; return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0) - r; };

/** Höjden på det man går på, innanför banans kanter. */
export function golvet(x: number, z: number) {
  for (const [a, b, y] of NIVA) if (z <= a && z >= b) return y;
  if (z < GYTTJA[0] && z > GYTTJA[1]) return L.plan.slice(1, 3).some((p, n) => rund(x, z, n ? 5 : 7, p.z0, p.z1) <= 0.02) ? 0 : DJUPT;
  if (z < LAVA0 && z > HYLLOR[0].z0) return OAR.slice(1).some(([a, b]) => rund(x, z, 6, a, b, 1.3) <= 0.02) ? 0 : DJUPT;
  if (z <= HYLLOR[0].z0) { const n = HYLLOR.findIndex((h) => z <= h.z0 && z >= h.z1); return n < 0 || Math.abs(x) > HYLLKANT[n] ? DJUPT - 4 : HYLLOR[n].topp; }
  let y = 0;
  for (const r of RAVINER) if (Math.abs(z - r.z) < r.d + 1) y = Math.min(y, -1.9 * mjuk(r.d + 0.35 - Math.abs(z - r.z), 0, 0.7) * (r.sida ? mjuk(x * r.sida, 0.4, 1.4) : 1));
  const g = Math.hypot((x - GROP[0]) / 1.9, (z - GROP[1]) / 1.5);
  return Math.min(y, -1.15 * (1 - mjuk(g, 0.72, 1.05)));
}
/** Slänterna utanför banan. Vid vatten och lava börjar de längre ut. */
function slant(x: number, z: number) {
  const s = Math.sign(x), a = Math.abs(x), vatten = VATTEN.some(([p, q]) => z < p - 0.2 && z > q + 0.2) || (z < GYTTJA[0] && z > GYTTJA[1]), lava = mjuk(z, LAVA0 + 12, LAVA0 - 4), bort = KANT + (vatten ? 11 : 0) + lava * 12, u = a - bort - brus(z * 0.07, s * 3, 4) * 1.6;
  if (u <= 0) return 0;
  const h = 1.5 + 4.4 * brus(z * 0.05 + s * 9, 3, s * 5);
  return (mjuk(u, 0, 7) * h + u * 0.16) * (1 + lava * 0.9) + (vatten ? mjuk(u, 0, 2.2) * 2.4 : 0);
}
/** Marken i en punkt. Grenarna ut från kapitlets vy läser den, så att inget växer i luften. */
export function yta(x: number, z: number) {
  const ute = Math.abs(x) - KANT, vagor = (brus(x * 0.5, 2, z * 0.6) - 0.5) * 0.06;
  // Bakom starten reser sig djungeln, och där landar de i scenen dit.
  const bakom = z > 14 ? mjuk(z, 15, 60) * 9 * mjuk(Math.abs(x), 3, 16) : 0;
  return golvet(klam(x, -KANT, KANT), z) + slant(x, z) + bakom + (ute < 0 ? vagor * 0.6 : vagor * 3) - (ute > 0 && z < LAVA0 && z > HYLLOR[0].z0 ? 0 : 0);
}
/** Stigen, gyttjan, askan och skuggan i en punkt. */
function slag(x: number, z: number): [number, number, number, number] {
  const n = brus(x * 0.4, 6, z * 0.4) - 0.5, a = Math.abs(x), aska = mjuk(z, -803, -825);
  // Stigen ringlar fram dit man ska. I ritten är den två hjulspår av dinosauriefötter.
  let mitt = Math.sin(z * 0.09) * 1.6, bredd = 2.5;
  if (z < -176 && z > -365) (mitt = 5), (bredd = 1.9);
  else if (z < -375 && z > -400) { const v = G.vag; let i = 0; while (i < v.length - 2 && z < v[i + 1][1]) i++; const [p, q] = [v[i], v[i + 1]]; mitt = p[0] + ((q[0] - p[0]) * klam((p[1] - z) / (p[1] - q[1]))); }
  else if (z < -832 && z > LAVA0) (mitt = -2.2), (bredd = 3.6);
  const dit = z < -176 && z > -365 ? Math.abs(a - mitt) : Math.abs(x - mitt), stig = 1 - mjuk(dit + n * 1.6, bredd - 0.9, bredd + 0.9);
  const strand = VATTEN.some(([p, q]) => (z > p && z < p + 1.4) || (z < q && z > q - 1.4)) || (z < GYTTJA[0] + 1.6 && z > GYTTJA[1] - 1.6) ? 0.75 : 0;
  const djup = golvet(klam(x, -KANT, KANT), z);
  return [Math.max(stig, strand * 0.8) * (djup > -0.5 ? 1 : 0.4), djup < -0.6 ? 0.9 : z < GYTTJA[0] + 1 && z > GYTTJA[1] - 1.2 ? 0.55 : 0, aska, klam((djup < -0.6 ? 0.35 : 0) + (a > KANT ? mjuk(a, 15, 26) * 0.55 : 0))];
}
function steg(fran: number, till: number, langd: number, kanter: number[]) {
  const ut: number[] = [], n = Math.ceil((till - fran) / langd);
  for (let i = 0; i <= n; i++) { const q = fran + ((till - fran) * i) / n; if (!kanter.some((k) => Math.abs(k - q) < langd * 0.45)) ut.push(q); }
  for (const k of new Set(kanter)) if (k > fran && k < till) ut.push(k - 0.004, k + 0.004);
  return ut.sort((a, b) => a - b);
}
const UTE = [15, 16.4, 18, 20, 22.4, 25, 28, 32, 38, 46], BIT = 24;
function stycke(z0: number, z1: number) {
  const xs = [...UTE.map((x) => -x).reverse(), ...steg(-14, 14, 0.74, KANTX((z0 + z1) / 2)), ...UTE], zs = steg(z1, z0, 0.7, KANTZ.filter((k) => k > z1 && k < z0)), nx = xs.length, nz = zs.length;
  const p = new Float32Array(nx * nz * 3), s = new Float32Array(nx * nz * 4), i: number[] = [];
  zs.forEach((z, b) => xs.forEach((x, a) => {
    const q = b * nx + a;
    p.set([x, yta(x, z), z], q * 3);
    s.set(slag(x, z), q * 4);
    if (a < nx - 1 && b < nz - 1) i.push(q, q + nx, q + 1, q + 1, q + nx, q + nx + 1);
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('slag', new THREE.BufferAttribute(s, 4));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nx * nz * 3).fill(1), 3));
  g.setIndex(i);
  // Branterna får egna hörn, så att kanten är skarp och ytan uppe på är jämnt belyst.
  const r = g.toNonIndexed(), lage = r.attributes.position as THREE.BufferAttribute, nr = new Float32Array(lage.count * 3), [A, B, C] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e = 0.3;
  for (let k = 0; k < lage.count; k += 3) {
    A.fromBufferAttribute(lage, k); B.fromBufferAttribute(lage, k + 1); C.fromBufferAttribute(lage, k + 2);
    const v = [A, B, C], platt = B.clone().sub(A).cross(C.clone().sub(A)).normalize();
    v.forEach((q, j) => {
      if (platt.y > 0.6) { const f = (y: number) => klam(y, q.y - 0.4, q.y + 0.4); platt.clone().set(f(yta(q.x - e, q.z)) - f(yta(q.x + e, q.z)), 2 * e, f(yta(q.x, q.z - e)) - f(yta(q.x, q.z + e))).normalize().toArray(nr, (k + j) * 3); }
      else platt.toArray(nr, (k + j) * 3);
    });
  }
  r.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
  return r;
}
const plan = (vy: Varldsvy, m: THREE.Material, z0: number, z1: number, y: number, halv = 34) => {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(halv * 2, z0 - z1).rotateX(-Math.PI / 2), m);
  g.position.set(0, y, (z0 + z1) / 2);
  vy.rot.add(g);
  vy.bitar.push({ g, z: (z0 + z1) / 2, d: z0 - z1 });
  return g;
};
/** Lavan: den lugna nere vid öarna, och den som stiger uppför vulkanen. */
export let lavan: THREE.Mesh;
export function marken(vy: Varldsvy) {
  for (let z = 72; z > HYLLOR.at(-1)!.z1 - 2; z -= BIT) {
    const m = new THREE.Mesh(stycke(z, z - BIT), markfarg);
    m.receiveShadow = true;
    vy.rot.add(m);
    vy.bitar.push({ g: m, z: z - BIT / 2, d: BIT });
  }
  for (const [a, b] of VATTEN) plan(vy, vattenfarg, a + 0.1, b - 0.1, a === RAVIN[0] ? RAVINDJUP + 1.2 : FLODEN.some((q) => q[0] === a) ? FLODYTA : -1.15);
  const annars = vy.vattenyta;
  vy.vattenyta = (x, z) => (FLODEN.some(([a, b]) => z < a + 0.4 && z > b - 0.4) ? FLODYTA : annars(x, z));
  for (const r of RAVINER) plan(vy, vattenfarg, r.z + r.d + 0.6, r.z - r.d - 0.6, -1.3, 20);
  plan(vy, gyttjefarg, GYTTJA[0] + 0.1, GYTTJA[1] - 0.1, -1.05);
  plan(vy, lavafarg, LAVA0 + 0.1, HYLLOR[0].z0 + 0.5, LAVAYTA, 44);
  lavan = plan(vy, lavafarg, HYLLOR[0].z0 + 6, HYLLOR.at(-1)!.z1 - 26, LAVAYTA, 44);
  utanSkugga(lavan);
}
export { SIDOHYLLA };
