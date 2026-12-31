import * as THREE from 'three';
import { brus } from '../../karaktarer/pals';
import type { Block } from '../../regler/bana';
import { bortom } from '../../regler/djungel/stenarna';
import { inne, kantlinje } from '../../regler/strand';
import { DJUNGEL, djungeln, HYLLOR, KLIPPA, SIDOHYLLA, STRANDEN, SVAMPARNA, RAVIN } from '../../varldar/djungeln';
import { ihop, utanSkugga } from '../former';
import type { Varldsvy } from '../varldsvy';
import { gyttjefarg, lavafarg, LAVASLUT, markfarg, vattenfarg } from './farg';
import { klam, mjuk } from './del';
import { ovansida } from './oform';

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
export const FLODEN = DJUNGEL.krok.strander.slice(0, 2).map((s, n): [number, number] => [s[1], DJUNGEL.krok.strander[n + 1][0]]), FLODYTA = -0.34;
/** Ravinen som de flyger genom: mycket djupare än allt annat, med en fors längst ner. */
export { RAVIN };
export const RAVINDJUP = -9;
export const VATTEN: [number, number][] = [...FLODEN, RAVIN, [KLIPPA.a, KLIPPA.b0], [KLIPPA.c1, KLIPPA.d], ...DJUNGEL.sten.rum.map((r): [number, number] => [r.kant, bortom(r)]), [G.stockar.z0, G.land]];
/** Gyttjan under lianerna och under svamparna. */
export const GYTTJOR: [number, number][] = [[L.plan[0].z1, L.plan[3].z0], [SVAMPARNA[0][1], SVAMPARNA[2][0]]];
const GYTTJEYTA = [-1.05, -1.15];
/** Ytan på gyttjan under svamparna. Den ligger så att ringen under en hund i luften syns på den. */
export const SVAMPYTA = GYTTJEYTA[1];
/** Är z ute i gyttjan? Med `luft` också så långt innanför kanterna. */
export const iGyttja = (z: number, luft = 0) => GYTTJOR.some(([a, b]) => z < a - luft && z > b + luft);
const LAVA0 = STRANDEN[1];
export const LAVAYTA = -0.5;
/** Höjden längs banan där det är lika högt tvärs över. */
const NIVA: [z0: number, z1: number, y: number][] = [[KLIPPA.b0, KLIPPA.c1, KLIPPA.b], ...VATTEN.map(([a, b]): [number, number, number] => [a, b, a === RAVIN[0] ? RAVINDJUP : DJUPT])];
/** Raderna där marken har en skarp kant. */
const KANTZ = [...new Set([...NIVA.flatMap(([a, b]) => [a, b]), ...GYTTJOR.flat(), LAVA0])].sort((a, b) => b - a);
/** Öarna med egen form: kullarna i gyttjan och hyllorna uppför vulkanen. De ritas för sig (`oform.ts`), och marken under dem är botten. */
export const OARNA: Block[] = djungeln.block.filter((b) => b.strand && b.b < 26);

// ---------- Uddarna och vikarna ----------
/** Hur långt kanten vid z = k har flyttats vid x. Formen står på blocken, så bilden och kropparna är alltid lika. */
const KUST = KANTZ.map((k, n) => {
  const nara = (a: number) => Math.abs(a - k) < 0.01, b = djungeln.block.find((q) => q.strand && q.b >= 26 && (nara(q.z + q.d / 2) || nara(q.z - q.d / 2)));
  return { k, W: Math.min(5, ...[KANTZ[n - 1], KANTZ[n + 1]].filter((q) => q !== undefined).map((q) => Math.abs(q - k) / 2)), b, sida: b && nara(b.z + b.d / 2) ? ('fram' as const) : ('bak' as const) };
});
export function avstand(k: number, x: number) {
  const q = KUST.find((a) => Math.abs(a.k - k) < 0.01);
  return q?.b ? kantlinje(q.b, q.sida, klam(x, -KANT, KANT)) - q.k : 0;
}
/** Marken räknas ut som om alla kanter vore raka och böjs sedan, mest vid kanten. Från den raka banan till den böjda och tillbaka. */
function bojd(x: number, u: number) {
  const q = KUST.find((a) => Math.abs(u - a.k) < a.W);
  return q ? u + avstand(q.k, x) * (1 - Math.abs(u - q.k) / q.W) : u;
}
export function rakt(x: number, z: number) {
  for (const { k, W, b } of KUST) {
    if (!b || Math.abs(z - k) >= W) continue;
    const d = avstand(k, x), v = z - k - d;
    return k + v / (1 + (v >= 0 ? -d : d) / W);
  }
  return z;
}

/** Höjden på det man går på, innanför banans kanter. */
export function golvet(x: number, z: number) {
  const o = z < GYTTJOR[0][0] ? OARNA.filter((b) => inne(b, x, z) > -0.02) : [];
  return o.length ? Math.max(...o.map((b) => b.topp)) : botten(x, rakt(x, z));
}
/** Marken utan öarna, räknad på den raka banan. */
function botten(x: number, z: number) {
  for (const [a, b, y] of NIVA) if (z <= a && z >= b) return y;
  if (iGyttja(z)) return DJUPT;
  if (z < LAVA0) return z > HYLLOR[0].z0 ? DJUPT : DJUPT - 4;
  let y = 0;
  for (const r of RAVINER) if (Math.abs(z - r.z) < r.d + 1) y = Math.min(y, -1.9 * mjuk(r.d + 0.35 - Math.abs(z - r.z), 0, 0.7) * (r.sida ? mjuk(x * r.sida, 0.4, 1.4) : 1));
  const g = Math.hypot((x - GROP[0]) / 1.9, (z - GROP[1]) / 1.5);
  return Math.min(y, -1.15 * (1 - mjuk(g, 0.72, 1.05)));
}
/** Slänterna utanför banan. Vid vatten och lava börjar de längre ut. */
function slant(x: number, z: number) {
  const s = Math.sign(x), a = Math.abs(x), vatten = VATTEN.some(([p, q]) => z < p - 0.2 && z > q + 0.2) || iGyttja(z), lava = mjuk(z, LAVA0 + 12, LAVA0 - 4), bort = KANT + (vatten ? 11 : 0) + lava * 12, u = a - bort - brus(z * 0.07, s * 3, 4) * 1.6;
  if (u <= 0) return 0;
  const h = 1.5 + 4.4 * brus(z * 0.05 + s * 9, 3, s * 5);
  return (mjuk(u, 0, 7) * h + u * 0.16) * (1 + lava * 0.9) + (vatten ? mjuk(u, 0, 2.2) * 2.4 : 0);
}
/** Marken i en punkt. Grenarna ut från kapitlets vy läser den, så att inget växer i luften. */
export const yta = (x: number, z: number) => golvet(klam(x, -KANT, KANT), z) + kullar(x, rakt(x, z), z);
/** Det som ligger ovanpå golvet: slänterna, vågorna och backen bakom starten. u är platsen på den raka banan. */
function kullar(x: number, u: number, z: number) {
  const ute = Math.abs(x) - KANT, vagor = (brus(x * 0.5, 2, z * 0.6) - 0.5) * 0.06;
  // Bakom starten reser sig djungeln, och där landar de i scenen dit.
  const bakom = z > 14 ? mjuk(z, 15, 60) * 9 * mjuk(Math.abs(x), 3, 16) : 0;
  return slant(x, u) + bakom + (ute < 0 ? vagor * 0.6 : vagor * 3);
}
/** Stigen, gyttjan, askan och skuggan i en punkt. */
function slag(x: number, z: number, djup = botten(klam(x, -KANT, KANT), z)): [number, number, number, number] {
  const n = brus(x * 0.4, 6, z * 0.4) - 0.5, a = Math.abs(x), aska = mjuk(z, -803, -825);
  // Stigen ringlar fram dit man ska. I ritten är den två hjulspår av dinosauriefötter.
  let mitt = Math.sin(z * 0.09) * 1.6, bredd = 2.5;
  if (z < -176 && z > -365) (mitt = 5), (bredd = 1.9);
  else if (z < -375 && z > -400) { const v = G.vag; let i = 0; while (i < v.length - 2 && z < v[i + 1][1]) i++; const [p, q] = [v[i], v[i + 1]]; mitt = p[0] + ((q[0] - p[0]) * klam((p[1] - z) / (p[1] - q[1]))); }
  else if (z < -832 && z > -1112) (mitt = -2.2), (bredd = 3.6);
  // Hos rovödlorna är gräset nertrampat i en ljus glänta, så att hundarna syns var de än står.
  else if (z < -634 && z > -662) (bredd = 2.5 + 7 * mjuk(z, -636, -640) * (1 - mjuk(z, -657, -661))), (mitt *= 1 - (bredd - 2.5) / 7);
  const dit = z < -176 && z > -365 ? Math.abs(a - mitt) : Math.abs(x - mitt), stig = 1 - mjuk(dit + n * 1.6, bredd - 0.9, bredd + 0.9);
  // Flockens stigar är upptrampade tvärs över hela vägen och in i grönskan.
  const tvart = Math.max(0, ...DJUNGEL.flock.stigar.map((q) => 1 - mjuk(Math.abs(z - q.z) + n * 0.7, q.halv - 0.25, q.halv + 0.45)));
  const strand = VATTEN.some(([p, q]) => (z > p && z < p + 1.4) || (z < q && z > q - 1.4)) || iGyttja(z, -1.6) ? 0.75 : 0;
  return [Math.max(stig, strand * 0.8, tvart) * (djup > -0.5 ? 1 : 0.4), djup < -0.6 ? 0.9 : iGyttja(z, -1.1) ? 0.55 : 0, aska, klam((djup < -0.6 ? 0.35 : 0) + (a > KANT ? mjuk(a, 15, 26) * 0.55 : 0))];
}
function steg(fran: number, till: number, langd: number, kanter: number[]) {
  const ut: number[] = [], n = Math.ceil((till - fran) / langd);
  for (let i = 0; i <= n; i++) { const q = fran + ((till - fran) * i) / n; if (!kanter.some((k) => Math.abs(k - q) < langd * 0.45)) ut.push(q); }
  for (const k of new Set(kanter)) if (k >= fran && k <= till) ut.push(k - 0.004, k + 0.004);
  return ut.sort((a, b) => a - b);
}
const UTE = [15, 16.4, 18, 20, 22.4, 25, 28, 32, 38, 46], BIT = 24;
function stycke(z0: number, z1: number) {
  const xs = [...UTE.map((x) => -x).reverse(), ...(z0 < LAVA0 ? [-14, -7, 0, 7, 14] : steg(-14, 14, 0.74, [])), ...UTE], zs = steg(z1, z0, 0.7, KANTZ.filter((k) => k >= z1 && k <= z0)), nx = xs.length, nz = zs.length;
  const p = new Float32Array(nx * nz * 3), s = new Float32Array(nx * nz * 4), i: number[] = [];
  zs.forEach((z, b) => xs.forEach((x, a) => {
    const q = b * nx + a;
    const Z = bojd(x, z);
    p.set([x, botten(klam(x, -KANT, KANT), z) + kullar(x, z, Z), Z], q * 3);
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
  return ihop([r, ...OARNA.filter((b) => b.z <= z0 && b.z > z1).map((b) => ovansida(b, (u, v) => slag(u, v, 0)))]);
}
const plan = (vy: Varldsvy, m: THREE.Material, z0: number, z1: number, y: number, halv = 34) => {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(halv * 2, z0 - z1).rotateX(-Math.PI / 2), m);
  g.position.set(0, y, (z0 + z1) / 2);
  vy.rot.add(g);
  vy.bitar.push({ g, z: (z0 + z1) / 2, d: z0 - z1 });
  return g;
};
/** Lavan: forsen, och den som stiger uppför vulkanen. */
export let lavan: THREE.Mesh;
export function marken(vy: Varldsvy) {
  for (let z = 72; z > HYLLOR.at(-1)!.z1 - 2; z -= BIT) {
    const m = new THREE.Mesh(stycke(z, z - BIT), markfarg);
    m.receiveShadow = true;
    vy.rot.add(m);
    vy.bitar.push({ g: m, z: z - BIT / 2, d: BIT });
  }
  // Vattnet, gyttjan och lavan når in under uddarna och ut i vikarna.
  for (const [a, b] of VATTEN) plan(vy, vattenfarg, a + 2, b - 2, a === RAVIN[0] ? RAVINDJUP + 1.2 : FLODEN.some((q) => q[0] === a) ? FLODYTA : -1.15);
  const annars = vy.vattenyta;
  vy.vattenyta = (x, z) => (FLODEN.some(([a, b]) => z < a + 2 && z > b - 2) ? FLODYTA : z < GYTTJOR[0][0] + 1 && z > GYTTJOR[0][1] - 1 ? -1.05 : annars(x, z));
  vy.gyttja = (z) => iGyttja(z, -2);
  for (const r of RAVINER) plan(vy, vattenfarg, r.z + r.d + 0.6, r.z - r.d - 0.6, -1.3, 20);
  GYTTJOR.forEach(([a, b], n) => plan(vy, gyttjefarg, a + 2, b - 2, GYTTJEYTA[n]));
  plan(vy, lavafarg, LAVA0 + 2, HYLLOR[0].z0 + 0.5, LAVAYTA, 44);
  lavan = plan(vy, lavafarg, HYLLOR[0].z0 + 6, LAVASLUT, LAVAYTA, 44);
  // Bredare längst bort, så att den fyller hela bilden ända in i diset.
  const p = lavan.geometry.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) p.setX(i, p.getX(i) * 2.4);
  utanSkugga(lavan);
}
export { SIDOHYLLA };
