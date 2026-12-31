import * as THREE from 'three';
import { brus } from '../../karaktarer/pals';
import { AVSATS, DAMM, DRIVA, GROTTA, LOS, OKEN, SJO } from '../../varldar/oknen';
import { tillSanden } from '../../regler/oken/sandkant';
import type { Varldsvy } from '../varldsvy';
import { klam, mjuk } from './del';
import { dynfarg, sandfarg } from './farg';

/**
 * Öknens mark: en enda mjuk yta av sand, med stenläggning, gräs och het sand målade i samma skuggare.
 * Där hundarna kan gå är den precis så hög som i reglerna. Utanför reser sig dynerna, med en skarp rygg och en mjuk sida.
 */
const KANT = 13.9, { x: VX, z: VZ } = OKEN.solur.visare, O = OKEN.solur.o, K = OKEN.kameler, KORG = OKEN.orm.korg;
/** Hur långt en punkt ligger från en rak ruta, minus när den är inne i den. */
const ruta = (x: number, z: number, x0: number, x1: number, z0: number, z1: number) => Math.max(x0 - x, x - x1, z0 - z, z - z1);
/** En dynrygg: jämnt upp på ena sidan och brant på den andra. */
const rygg = (n: number) => { const f = n - Math.floor(n); return f < 0.68 ? (f / 0.68) ** 1.4 : ((1 - f) / 0.32) ** 1.7; };
/** Vid den lösa sanden går dynernas fot i vikar, så att den lösa sanden rinner in emellan dem. */
const vik = (x: number, z: number) => mjuk(Math.min(LOS.z0 + 1.5 - z, z - LOS.z1 + 1.5), 0, 3.4) * (0.3 + 4.2 * brus(z * 0.17, Math.sign(x) * 3 + 9, 5));
/** Dynerna på sidorna, som aldrig är likadana. */
function dyner(x: number, z: number) {
  const s = Math.sign(x), u = Math.abs(x) - KANT - vik(x, z);
  if (u <= 0) return 0;
  const vag = brus(z * 0.045 + s * 7, 3, s * 5), stor = 2.6 + vag * 5.6, r = rygg(u * 0.055 + z * 0.021 * s + brus(z * 0.03, 8, s) * 1.7 + 0.2);
  // Vid pyramiden är det slätt, så att dess fot syns.
  const lugn = 1 - 0.65 * mjuk(z, -368, -384);
  return mjuk(u, 0, 8.5) * (stor * (0.45 + 0.55 * r) + u * 0.12) * lugn + mjuk(u, 0, 1.6) * 0.22;
}
/** Den största dynen, bakom starten: där kommer stjärnan ner i scenen dit. Den börjar först bakom kameran och är nästan femtio meter hög. */
const bakom = (x: number, z: number) => (z < 13 ? 0 : 46 * mjuk(z, 15, 135) * (1 - 0.3 * mjuk(z, 140, 200)) * (1 - mjuk(Math.abs(x), 22 + (z - 15) * 0.2, 60 + (z - 15) * 0.9)) + mjuk(z, 15, 40) * mjuk(Math.abs(x), 9, 20) * 2.4 * brus(x * 0.06, 1, z * 0.05));
/** Hur djupt sjön är: 0 på stranden och 1 på botten. */
const isjon = (x: number, z: number) => 1 - mjuk(Math.hypot((x - SJO.x) / SJO.rx, (z - SJO.z) / SJO.rz), 0.9, 1.01);
/** Drivan mot den gamla muren: 1 där den är som högst. */
const drivan = (x: number, z: number) => (z > DRIVA.fot || z < DRIVA.kron - 0.8 ? 0 : (x > DRIVA.x0 ? 1 : x < DRIVA.kant ? 0 : (1 - Math.cos(((x - DRIVA.kant) / (DRIVA.x0 - DRIVA.kant)) * Math.PI)) / 2) * klam((DRIVA.fot - z) / (DRIVA.fot - DRIVA.kron)));
/** Den lösa sanden ritas för sig, i `lossand.ts`. Där går den vanliga marken ner under den, i en ojämn kant. */
const losin = (x: number, z: number) => Math.min(LOS.z0 - z, z - LOS.z1) - 0.2 + (brus(x * 0.34, 4, z * 0.5) - 0.5) * 1.1 + (brus(x * 1.1, 7, 2) - 0.5) * 0.5;
const losa = (x: number, z: number) => mjuk(losin(x, z), -0.4, 0.4) * (1 - mjuk(Math.abs(x) - vik(x, z), 14.1, 14.7));
/** Så mycket av den lösa sandens egen färg som syns: 0 vid kanten, där den ser ut som marken bredvid, och 1 en bit in. */
export const loston = (x: number, z: number) => mjuk(Math.min(losin(x, z), KANT - 0.2 - Math.abs(x) + vik(x, z)), -0.3, 1.3);
/** Marken i en punkt. */
export function yta(x: number, z: number) {
  if (ruta(x, z, DAMM.x0, DAMM.x1, DAMM.z1, DAMM.z0) < -0.004) return -1.7;
  const vagor = (brus(x * 0.5, 2, z * 0.6) - 0.5) * 0.05;
  return dyner(x, z) * (1 - 0.85 * mjuk(Math.abs(x), 60, 140)) + bakom(x, z) - isjon(x, z) * SJO.djup + drivan(x, z) * DRIVA.topp - losa(x, z) * 0.62 + (Math.abs(x) < KANT ? vagor * 0.6 : vagor * 3);
}

/** Hur varm, stenlagd och grön marken är, och hur djupt i skugga den ligger. Se `sandfarg`. */
function slag(x: number, z: number): [number, number, number, number] {
  const n = brus(x * 0.4, 6, z * 0.4) - 0.5, falt = OKEN.hetta.falt, r = (cx: number, cz: number) => Math.hypot(x - cx, z - cz);
  let het = 0;
  for (const y of falt) het = Math.max(het, 1 - mjuk(tillSanden(y, x, z), -0.45, 0.45));
  // Dynerna utanför är varma i färgen men darrar inte.
  het *= 1 - mjuk(Math.abs(x), 14.5, 19);
  // Stenläggningen: runt soluret, vid solporten, runt ormens korg och vid pyramidens fot.
  const plats = (d: number, mjukt = 0.9) => 1 - mjuk(d + n * 1.4, -mjukt, mjukt);
  let sten = Math.max(plats(r(VX, VZ) - 5.6), plats(ruta(x, z, -1.6, 1.8, -9, 10) + (z > 6 ? (z - 6) * 0.5 : 0)), plats(ruta(x, z, -8.4, 8.4, -50.2, -40.6)), plats(ruta(x, z, -2.6, 2.6, -240, -50)) * (z < -53 ? 0 : 1), plats(r(KORG[0], KORG[1]) - 8.4), plats(ruta(x, z, -2.1, 2.1, GROTTA.z0 - 2, GROTTA.z0 + 9.5) + (z > GROTTA.z0 + 5 ? (z - GROTTA.z0 - 5) * 0.4 : 0)), plats(ruta(x, z, -2.2, 2.2, GROTTA.z1 - 7, GROTTA.z1 + 2) + (z < GROTTA.z1 - 4 ? (GROTTA.z1 - 4 - z) * 0.4 : 0)), plats(ruta(x, z, -14, 14, AVSATS.z - 1, -378)));
  sten = Math.max(sten, plats(r(O[0], O[1]) - 2.6, 0.4) * 0);
  // Gräset: tätt runt sjön och glest vid palmerna.
  const e = Math.hypot((x - SJO.x) / (SJO.rx + 1.5), (z - SJO.z) / (SJO.rz + 1.5)), bana = Math.hypot((x - K.mitt[0]) / K.rx, (z - K.mitt[1]) / K.rz);
  let gras = (1 - mjuk(e + n * 0.3, 0.9, 1.12)) * (1 - isjon(x, z));
  const ute = mjuk(bana + n * 0.1, 1.24, 1.4) * mjuk(z, -246, -255) * (1 - mjuk(z, -293, -301)) * (0.62 + n * 1.5) * (1 - mjuk(Math.abs(x), 15, 21));
  gras = Math.max(gras, ute);
  const bada = 1 - Math.max(sten, 0);
  return [het * bada, sten, gras * bada, klam(isjon(x, z) * 0.7 + (Math.abs(x) > KANT ? klam(1 - dyner(x, z) / 5) * 0.35 * mjuk(Math.abs(x), 14, 20) : 0))];
}

/** Raderna där marken ska ha hörn: jämnt fördelade, och precis på var sida om en skarp kant. */
function steg(fran: number, till: number, langd: number, kanter: number[]) {
  const ut: number[] = [], n = Math.ceil((till - fran) / langd);
  for (let i = 0; i <= n; i++) { const q = fran + ((till - fran) * i) / n; if (!kanter.some((k) => Math.abs(k - q) < langd * 0.45)) ut.push(q); }
  for (const k of kanter) if (k > fran && k < till) ut.push(k - 0.005, k + 0.005);
  return ut.sort((a, b) => a - b);
}
const UTE = [15.2, 16.6, 18.2, 20, 22, 24.4, 27, 30, 33.4, 37.4, 42, 48];
const BIT = 24;
/** Ett stycke mark mellan z0 och z1. */
function stycke(z0: number, z1: number, grova?: number[]) {
  const xs = grova ?? [...UTE.map((x) => -x).reverse(), ...steg(-14, 14, 0.62, [DAMM.x0, DAMM.x1]), ...UTE], zs = steg(z0, z1, grova ? 2.4 : 0.62, [DAMM.z0, DAMM.z1, DRIVA.kron - 0.8].filter((k) => k > z0 && k < z1)), nx = xs.length, nz = zs.length;
  const p = new Float32Array(nx * nz * 3), n = new Float32Array(nx * nz * 3), s = new Float32Array(nx * nz * 4), f = new Float32Array(nx * nz * 3).fill(1), i: number[] = [];
  zs.forEach((z, b) => xs.forEach((x, a) => {
    const q = b * nx + a, y = yta(x, z), e = 0.35, skarp = ruta(x, z, DAMM.x0, DAMM.x1, DAMM.z1, DAMM.z0) > -0.5 && ruta(x, z, DAMM.x0, DAMM.x1, DAMM.z1, DAMM.z0) < 0.5;
    p.set([x, y, z], q * 3);
    const dx = skarp ? 0 : (yta(x - e, z) - yta(x + e, z)) / (2 * e), dz = skarp ? 0 : (yta(x, z - e) - yta(x, z + e)) / (2 * e), l = Math.hypot(dx, 1, dz);
    n.set([dx / l, 1 / l, dz / l], q * 3);
    s.set(slag(x, z), q * 4);
    if (a < nx - 1 && b < nz - 1) i.push(q, q + nx, q + 1, q + 1, q + nx, q + nx + 1);
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('color', new THREE.BufferAttribute(f, 3));
  g.setAttribute('slag', new THREE.BufferAttribute(s, 4));
  g.setIndex(i);
  return g;
}
/** Hela markens yta, i stycken som bara ritas där de syns. Sanden kastar aldrig skugga: skuggorna i kapitlet är vägen, och de ska bara komma från det som reglerna vet om. */
export const mynning = { g: null as THREE.Mesh | null };
export function marken(vy: Varldsvy) {
  const lagg = (z0: number, z1: number, grova?: number[]) => {
    const m = new THREE.Mesh(stycke(z0, z1, grova), sandfarg);
    m.receiveShadow = true;
    vy.rot.add(m);
    vy.bitar.push({ g: m, z: (z0 + z1) / 2, d: z1 - z0 });
  };
  // Den stora dynen bakom starten syns bara i scenen dit, så den är grövre och mycket bredare.
  const breda = [...UTE, 56, 66, 78, 92, 110, 132, 160].filter((x) => x > 16), grova = [...breda.map((x) => -x).reverse(), ...steg(-14, 14, 2.2, []), ...breda];
  for (let z = 47.6; z < 215; z += 28) lagg(z, z + 28, grova);
  // När hundarna har kommit ut är grottans väggar borta. Då ligger det sand där de nyss gick, så att marken inte tar slut bakom dem. Den ligger lite lägre än grottans golv.
  const m = new THREE.Mesh(stycke(GROTTA.z1 + 0.3, GROTTA.z1 + 16), sandfarg);
  m.position.y = -0.03;
  m.receiveShadow = true;
  m.visible = false;
  vy.rot.add((mynning.g = m));
  // Bergsryggen och grottan har sin egen sten, så där finns ingen sand.
  for (const [fran, till] of [[48, GROTTA.z0 - 0.7], [GROTTA.z1 + 0.9, AVSATS.z - 9]]) for (let z = fran; z > till; z -= BIT) {
    const z1 = Math.max(z - BIT, till), m = new THREE.Mesh(stycke(z1, z), z1 < DRIVA.fot && z > DRIVA.kron ? dynfarg : sandfarg);
    m.receiveShadow = true;
    vy.rot.add(m);
    vy.bitar.push({ g: m, z: (z + z1) / 2, d: z - z1 });
  }
}
