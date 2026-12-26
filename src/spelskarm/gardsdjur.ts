import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Klot } from '../karaktarer/typ';
import { boll, cyl, farga, ihop, kantad, kontur, konturform, malat, pa, piller, ror, slump, utanSkugga } from './former';
import { ljud } from './ljud';
import { klotfalt, mala, nat, ruta, type Falt, type P3 } from './mjuk';
import type { Varldsvy } from './varldsvy';

/** Djuren på gården: fåren i hagen och hönsen på planen. De är bara för ögat och styrs helt av bilden, aldrig av reglerna. */
type G = THREE.BufferGeometry;
export type Ruta = [x0: number, x1: number, z0: number, z1: number];
const P = Math.PI, klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), narmare = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));

/** Alla delar av ett djur i samma form. Det lilla, som ögonen, får ingen kontur. */
export const rena = (g: G, kant = true) => kantad(g, kant ? 1 : 0);
const speglad = (lista: Klot[]): Falt => { const q = klotfalt(lista); return (x, y, z) => q(Math.abs(x), y, z); };
export const kropp = (lista: Klot[], steg: number, farg: (x: number, y: number, z: number) => string) => mala(nat(speglad(lista), ruta(lista, true), steg), farg);
export const ogonen = (x: number, y: number, z: number, r: number) => [-1, 1].flatMap((s) => [pa(boll(r, '#fffdf4', 7), s * x, y, z, [0, s * 0.5, 0], [0.8, 1.1, 0.7]), pa(boll(r * 0.62, '#1b161c', 6), s * (x + r * 0.12), y, z + r * 0.5, [0, s * 0.5, 0], [0.8, 1.1, 0.6]), pa(boll(r * 0.22, '#ffffff', 4), s * x + r * 0.3, y + r * 0.4, z + r * 0.95)]).map((g) => rena(g, false));

interface Art {
  kropp: G;
  /** Huvudet har origo i nacken, där det vrids. Utan eget huvud lutar hela djuret sig fram och äter. */
  huvud?: G;
  nacke?: P3;
  /** Hur långt fram huvudet böjs när djuret äter. */
  ater: number;
  kant: number;
  ga: number;
  spring: number;
  /** Så nära får en hund komma innan djuret flyr. */
  skygg: number;
  /** Så stort djuret är runt om, och hur högt det hoppar när någon skäller. */
  r: number;
  hopp: number;
  lat: (storlek: number) => void;
}

/** Ett ben till ett får, med origo i höften. Fåren som vallas springer på riktigt och behöver lösa ben. */
export const farben = () => ihop([rena(pa(piller(0.095, 0.36, '#4c3b44'), 0, -0.23, 0)), rena(pa(cyl(0.105, 0.12, 0.13, '#2d2229', 8), 0, -0.485, 0.01))]);
/** Ett får: ull som ett moln, mörkt ansikte och korta ben. Tittar åt +z. */
export function far(medBen = true): Art {
  const bas: Klot[] = [[[0, 0.94, -0.42], [0, 0.98, 0.36], 0.47, 0.44, 0.2]], djup = klotfalt(bas), ull: Klot[] = [];
  for (let i = 0; i < 30; i++) {
    // Ulltofsarna ligger jämnt spridda över ena halvan och speglas till den andra.
    const y = 1 - ((i + 0.5) / 30) * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, x = Math.cos(a) * r;
    if (x < -0.12) continue;
    ull.push([[Math.max(0, x) * 0.43, 0.96 + y * 0.42, Math.sin(a) * r * 0.86 - 0.03], [Math.max(0, x) * 0.43, 0.96 + y * 0.42, Math.sin(a) * r * 0.86 - 0.03], 0.2 + slump(i, 2) * 0.05, 0.2, 0.05]);
  }
  const lista: Klot[] = [...bas, ...ull, [[0, 1.02, -0.95], [0, 0.94, -1.06], 0.13, 0.1, 0.06]];
  const g = kropp(lista, 0.135, (x, y, z) => {
    const d = djup(x, y, z);
    return y < 0.6 ? '#cdb99c' : d < 0.075 ? '#dfcfb4' : d > 0.15 && y > 0.9 ? '#fffaf0' : '#f5ebd8';
  });
  const ben = medBen ? [-1, 1].flatMap((s) => [-0.42, 0.34].map((z) => farben().translate(s * 0.24, 0.55, z))) : [];
  // Ansiktet: långt och mörkt, med en ulltofs i pannan och öronen rakt ut.
  const nos: Klot[] = [[[0, 0.1, 0.12], [0, -0.03, 0.46], 0.2, 0.145, 0.08], [[0.07, 0.27, 0.06], [0.07, 0.27, 0.06], 0.16, 0.16, 0.05], [[0, 0.3, 0.17], [0, 0.3, 0.17], 0.13, 0.13, 0.05], [[0.12, 0.17, -0.04], [0.12, 0.17, -0.04], 0.19, 0.19, 0.05]];
  const huvud = kropp(nos, 0.09, (_x, y, z) => (y > 0.21 - Math.max(0, z - 0.1) * 0.1 && z < 0.29 ? (y > 0.36 ? '#fffaf0' : '#f1e6d2') : z < 0.02 ? '#efe3cd' : z > 0.5 ? '#6b525c' : '#4c3b44'));
  const oron = [-1, 1].flatMap((s) => [rena(pa(boll(0.15, '#4c3b44', 9), s * 0.3, 0.13, 0.08, [0, 0, -s * 0.35], [1.25, 0.42, 0.75])), rena(pa(boll(0.09, '#c98f8c', 7), s * 0.33, 0.13, 0.13, [0, 0, -s * 0.35], [1.2, 0.4, 0.6]), false)]);
  const mun = [rena(ror([[-0.07, -0.08, 0.57], [0, -0.115, 0.585], [0.07, -0.08, 0.57]], 0.014, '#e6b3ad', 6, 5), false), ...[-1, 1].map((s) => rena(pa(boll(0.018, '#2d2229', 5), s * 0.045, 0.005, 0.6), false))];
  return { kropp: ihop([g, ...ben]), huvud: ihop([huvud, ...oron, ...mun, ...ogonen(0.135, 0.13, 0.31, 0.066)]), nacke: [0, 1.12, 0.62], ater: 1.12, kant: 0.035, ga: 0.75, spring: 3.6, skygg: 0, r: 0.95, hopp: 0.55, lat: (s) => ljud.ba(1.45 - s * 0.45) };
}

/** En gris: rund och skär, med tryne, knorr och lera på magen. */
function gris(): Art {
  const lista: Klot[] = [[[0, 0.62, -0.42], [0, 0.64, 0.38], 0.4, 0.39, 0.2], [[0.12, 0.62, -0.56], [0.12, 0.62, -0.56], 0.31, 0.31, 0.15], [[0, 0.5, -0.1], [0, 0.5, 0.12], 0.4, 0.38, 0.2], [[0.2, 0.42, 0.4], [0.2, 0.2, 0.4], 0.16, 0.12, 0.1], [[0.2, 0.42, -0.5], [0.2, 0.2, -0.5], 0.17, 0.12, 0.1]];
  const g = kropp(lista, 0.1, (x, y, z) => (y < 0.42 + (brus(x * 3 + 5, y * 3, z * 3) - 0.5) * 0.7 ? '#94683f' : brus(x * 2.4, y * 2.4, z * 2.4 + 7) > 0.66 ? '#f2a096' : '#f8bcb0'));
  const knorr = rena(ror(Array.from({ length: 13 }, (_, i): P3 => { const a = (i / 12) * 3.4 * P; return [Math.sin(a) * 0.075, 0.8 + Math.cos(a) * 0.075, -0.86 - i * 0.016]; }), 0.028, '#ef9a90', 26, 6));
  const klovar = [-1, 1].flatMap((s) => [-0.5, 0.4].map((z) => rena(pa(cyl(0.1, 0.115, 0.11, '#5b3f3a', 8), s * 0.2, 0.055, z))));
  const nos: Klot[] = [[[0, 0.03, 0.08], [0, -0.03, 0.34], 0.27, 0.2, 0.1], [[0.13, -0.06, 0.22], [0.13, -0.06, 0.22], 0.15, 0.15, 0.08], [[0, -0.04, 0.44], [0, -0.05, 0.54], 0.135, 0.135, 0.06]];
  const huvud = kropp(nos, 0.07, (_x, _y, z) => (z > 0.6 ? '#ee8f88' : '#f8bcb0'));
  const smatt = [...[-1, 1].flatMap((s) => [rena(pa(boll(0.032, '#a3524c', 6), s * 0.05, -0.04, 0.665, [0, 0, 0], [0.8, 1.2, 0.5]), false), rena(pa(farga(new THREE.ConeGeometry(0.14, 0.27, 9), '#f0a298'), s * 0.19, 0.27, 0.12, [0.75, 0, -s * 0.5], [1, 1, 0.4]))]), rena(ror([[-0.11, -0.17, 0.44], [0, -0.215, 0.47], [0.11, -0.17, 0.44]], 0.014, '#a3524c', 6, 5), false)];
  return { kropp: ihop([g, knorr, ...klovar]), huvud: ihop([huvud, ...smatt, ...ogonen(0.135, 0.12, 0.3, 0.05)]), nacke: [0, 0.72, 0.5], ater: 0.62, kant: 0.033, ga: 0.85, spring: 3.4, skygg: 0, r: 0.75, hopp: 0.4, lat: (s) => ljud.noff(1.5 - s * 0.5) };
}

/** En rödbrokig ko med skälla runt halsen. */
function ko(): Art {
  const lista: Klot[] = [[[0, 1.24, -0.8], [0, 1.22, 0.6], 0.54, 0.55, 0.2], [[0.24, 1.5, -0.9], [0.24, 1.5, -0.9], 0.25, 0.25, 0.16], [[0.2, 1.32, 0.55], [0.2, 1.32, 0.55], 0.4, 0.4, 0.2], [[0, 1, -0.25], [0, 1, 0.25], 0.52, 0.5, 0.2], [[0, 1.42, 0.8], [0, 1.6, 1.08], 0.36, 0.27, 0.2], ...[-0.85, 0.55].flatMap((z): Klot[] => [[[0.3, 0.95, z], [0.3, 0.2, z], 0.2, 0.125, 0.14]])];
  const flack = (x: number, y: number, z: number) => brus(x * 1.15 + 9, y * 1.3, z * 1.25 + 3) > 0.52;
  const g = kropp(lista, 0.14, (x, y, z) => (y > 0.5 && flack(x, y, z) ? '#a8562f' : y < 0.7 ? '#efe3d0' : '#fffaf0'));
  const smatt = [
    ...[-1, 1].flatMap((s) => [-0.85, 0.55].map((z) => rena(pa(cyl(0.13, 0.155, 0.16, '#4a3a42', 9), s * 0.3, 0.08, z)))), rena(pa(boll(0.25, '#f3b3a6', 10), 0, 0.66, -0.42, [0, 0, 0], [1.1, 0.8, 1])), ...[-1, 1].map((s) => rena(pa(cyl(0.04, 0.03, 0.12, '#e89a90', 6), s * 0.1, 0.45, -0.42), false)),
    rena(ror([[0, 1.68, -1.3], [0, 1.6, -1.5], [0.04, 1.1, -1.56], [0.1, 0.72, -1.5]], 0.045, '#fffaf0', 10, 6)), rena(pa(boll(0.11, '#8a4425', 7), 0.11, 0.66, -1.5, [0, 0, 0], [0.8, 1.6, 0.8])),
    rena(pa(farga(new THREE.TorusGeometry(0.37, 0.045, 6, 22), '#3f6fb0'), 0, 1.42, 0.88, [-0.6, 0, 0])), rena(pa(cyl(0.07, 0.14, 0.2, '#f2b632', 10), 0, 1, 1.08)),
  ];
  const nos: Klot[] = [[[0, 0.06, 0.06], [0, -0.1, 0.46], 0.25, 0.18, 0.1], [[0.07, -0.15, 0.56], [0.07, -0.15, 0.56], 0.17, 0.17, 0.1]];
  const huvud = kropp(nos, 0.085, (x, y, z) => (z > 0.47 ? '#f3b9ac' : Math.abs(x) < 0.075 + Math.max(0, z - 0.2) * 0.2 && y > -0.02 ? '#fffaf0' : '#a8562f'));
  const del = [-1, 1].flatMap((s) => [rena(pa(boll(0.16, '#a8562f', 9), s * 0.36, 0.1, 0, [0, 0, -s * 0.25], [1.25, 0.5, 0.7])), rena(ror([[s * 0.13, 0.26, 0.02], [s * 0.25, 0.38, 0.03], [s * 0.25, 0.5, 0.06]], 0.045, '#f1e2bd', 6, 6)), rena(pa(boll(0.035, '#b5615a', 6), s * 0.09, -0.11, 0.73, [0, 0, 0], [1, 1.2, 0.5]), false)]);
  return { kropp: ihop([g, ...smatt]), huvud: ihop([huvud, ...del, ...ogonen(0.18, 0.1, 0.27, 0.062)]), nacke: [0, 1.66, 1.12], ater: 1.25, kant: 0.04, ga: 0.6, spring: 2.4, skygg: 0, r: 1.35, hopp: 0.22, lat: (s) => ljud.mu(1.6 - s * 0.6) };
}

/** En höna: rund kropp, stjärten i vädret och röd kam. Tittar åt +z och pickar med hela kroppen. */
function hona(): Art {
  const lista: Klot[] = [[[0, 0.36, -0.06], [0, 0.4, 0.08], 0.23, 0.2, 0.12], [[0, 0.5, 0.2], [0, 0.66, 0.24], 0.12, 0.1, 0.1], [[0, 0.5, -0.24], [0, 0.66, -0.36], 0.13, 0.06, 0.1], [[0.17, 0.4, 0], [0.19, 0.38, -0.16], 0.09, 0.06, 0.03]];
  const g = kropp(lista, 0.07, (x, y, z) => (z < -0.3 && y > 0.56 ? '#d8c3a4' : Math.abs(x) > 0.2 && z < 0.02 ? '#eadac0' : brus(x * 9, y * 9, z * 9) > 0.62 ? '#efe2cb' : '#fffaf0'));
  const rod = '#e23b2e', gul = '#f5a623';
  const smatt = [
    ...[[0.1, 0.77, 0.17], [0.075, 0.79, 0.25], [0.06, 0.76, 0.32]].map(([r, y, z]) => rena(pa(boll(r * 0.62, rod, 8), 0, y, z, [0, 0, 0], [0.5, 1.15, 1]))), rena(pa(boll(0.045, rod, 7), 0, 0.55, 0.35, [0, 0, 0], [0.7, 1.3, 0.8]), false),
    rena(pa(farga(new THREE.ConeGeometry(0.045, 0.13, 7), gul), 0, 0.655, 0.39, [P / 2, 0, 0])),
    ...[-1, 1].flatMap((s) => [rena(ror([[s * 0.08, 0.2, 0], [s * 0.08, 0.02, 0.01]], 0.022, gul, 2, 5), false), ...[-0.5, 0, 0.5].map((v) => rena(ror([[s * 0.08, 0.02, 0.01], [s * 0.08 + Math.sin(v) * 0.11, 0.015, 0.01 + Math.cos(v) * 0.11]], 0.018, gul, 2, 4), false))]),
  ];
  return { kropp: ihop([g, ...smatt, ...ogonen(0.082, 0.69, 0.29, 0.028)]), ater: 0.95, kant: 0.024, ga: 1.1, spring: 4.6, skygg: 2.8, r: 0.42, hopp: 0.55, lat: () => ljud.kackel() };
}
/** En kyckling: en gul boll med näbb. */
const kyckling = () => ihop([rena(boll(0.12, '#ffd84a', 10).translate(0, 0.14, 0)), rena(boll(0.085, '#ffe06a', 9).translate(0, 0.29, 0.06)), rena(pa(farga(new THREE.ConeGeometry(0.028, 0.07, 6), '#f08a24'), 0, 0.28, 0.16, [P / 2, 0, 0]), false), ...[-1, 1].flatMap((s) => [rena(boll(0.016, '#1b161c', 5).translate(s * 0.045, 0.31, 0.13), false), rena(ror([[s * 0.04, 0.05, 0], [s * 0.04, 0, 0.02]], 0.012, '#f08a24', 1, 4), false)])]);

/** Många likadana djur på två ritanrop och en skugga. */
export function manga(vy: Varldsvy, g: G, antal: number, kant: number, farger?: string[]) {
  const m = new THREE.InstancedMesh(g, malat, antal), k = new THREE.InstancedMesh(konturform(g), kontur(kant), antal);
  k.instanceMatrix = m.instanceMatrix;
  m.castShadow = m.receiveShadow = true;
  if (farger) for (let i = 0; i < antal; i++) m.setColorAt(i, new THREE.Color(farger[i % farger.length]));
  return { m, k, vy };
}

interface Djur { x: number; z: number; v: number; s: number; mal: [number, number] | null; vanta: number; fas: number; hopp: number; radd: number; bradska: boolean; huvud: number; vrid: number }

/** En flock som betar i sin ruta. De tittar upp när en hund kommer, och ett skall får dem att hoppa till och springa undan en bit. */
function flock(vy: Varldsvy, art: Art, ruta: Ruta, storlekar: number[], farger?: string[], hinder: [x: number, z: number, r: number][] = []) {
  const { v } = vy, [x0, x1, z0, z1] = ruta, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, antal = storlekar.length, skallare = v.hundar[v.med('skall')];
  const djur: Djur[] = storlekar.map((s, i) => ({ x: x0 + (x1 - x0) * (0.15 + 0.7 * slump(i, 1)), z: z0 + (z1 - z0) * (0.12 + (0.76 * (i + 0.5)) / antal), v: slump(i, 3) * 6, s, mal: null, vanta: 1 + slump(i, 4) * 6, fas: 0, hopp: 0, radd: 0, bradska: false, huvud: 1, vrid: 0 }));
  const g = new THREE.Group(), k = manga(vy, art.kropp, antal, art.kant, farger), h = art.huvud ? manga(vy, art.huvud, antal, art.kant) : null, klot = new THREE.Sphere(new THREE.Vector3(mx, 0.8, mz), Math.hypot(x1 - x0, z1 - z0) / 2 + 1);
  for (const q of [k, h]) if (q) {
    q.m.boundingSphere = q.k.boundingSphere = klot;
    g.add(q.m, q.k);
  }
  vy.rot.add(g);
  vy.bitar.push({ g, z: mz, d: z1 - z0 + 2 });
  const o = new THREE.Object3D(), hals = new THREE.Object3D();
  o.rotation.order = 'YXZ';
  hals.rotation.order = 'YXZ';
  if (art.nacke) hals.position.set(...art.nacke);
  o.add(hals);
  let sett = skallare.antalFormaga, tyst = 0;
  vy.uppdatera.push((t, dt) => {
    const skall = skallare.antalFormaga !== sett;
    sett = skallare.antalFormaga;
    if (!g.visible) return;
    // Står de utanför bilden når inte heller deras skuggor in i den.
    k.m.castShadow = vy.syns(klot, 3);
    if (h) h.m.castShadow = k.m.castShadow;
    tyst -= dt;
    djur.forEach((d, i) => {
      const nara = v.hundar.reduce((a, b) => (Math.hypot(a.x - d.x, a.z - d.z) < Math.hypot(b.x - d.x, b.z - d.z) ? a : b)), avst = Math.hypot(nara.x - d.x, nara.z - d.z);
      if (skall && Math.hypot(skallare.x - d.x, skallare.z - d.z) < 14) d.radd = 0.04 + slump(i, sett) * 0.28;
      const flyr = art.skygg > 0 && avst < art.skygg && !d.bradska;
      if (flyr || (d.radd > 0 && (d.radd -= dt) <= 0)) {
        // Bort från hunden, men hellre in mot de andra än ut i ett hörn.
        const vagx = d.x - nara.x, vagz = d.z - nara.z, l = Math.hypot(vagx, vagz) || 1, bort = art.r * 3 + 1.5;
        d.radd = 0;
        d.hopp = 1;
        d.bradska = true;
        d.mal = [klam(d.x + (vagx / l) * bort + (mx - d.x) * 0.35, x0, x1), klam(d.z + (vagz / l) * bort + (mz - d.z) * 0.35, z0, z1)];
        if (tyst <= 0) {
          tyst = 0.18 + Math.random() * 0.2;
          art.lat(d.s);
        }
        if (art.skygg) for (let j = 0; j < 4; j++) vy.puff(d.x, 0.4, d.z, '#fffaf0', 1, 2);
      }
      d.vanta -= dt;
      if (!d.mal && d.vanta < 0) {
        // Var tredje är nyfiken och följer med längs staketet. De andra letar upp en ny tuva.
        const folj = i % 3 === 0 && avst < 13 && !art.skygg, a = Math.random() * 2 * P, l = 1 + Math.random() * 3;
        d.mal = folj ? [klam(nara.x, x0, x1), klam(nara.z + (i % 2 ? 1.6 : -1), z0, z1)] : [klam(d.x + Math.cos(a) * l, x0, x1), klam(d.z + Math.sin(a) * l, z0, z1)];
        d.vanta = folj ? 1 + Math.random() : 3 + Math.random() * 6;
      }
      let gar = 0;
      if (d.mal) {
        const dx = d.mal[0] - d.x, dz = d.mal[1] - d.z, l = Math.hypot(dx, dz), snett = narmare(Math.atan2(dx, dz) - d.v);
        if (l < 0.2) (d.mal = null), (d.bradska = false);
        else {
          d.v += klam(snett, -1, 1) * Math.min(1, dt * (d.bradska ? 11 : 4));
          gar = (d.bradska ? art.spring : art.ga) * Math.max(0, Math.cos(snett)) * (d.hopp > 0.4 ? 0.4 : 1);
          d.x += Math.sin(d.v) * gar * dt;
          d.z += Math.cos(d.v) * gar * dt;
        }
      }
      // De går inte in i varandra.
      djur.forEach((q, j) => {
        const dx = d.x - q.x, dz = d.z - q.z, l = Math.hypot(dx, dz), mellan = art.r * (d.s + q.s);
        if (j === i || l > mellan || !l) return;
        d.x = klam(d.x + (dx / l) * (mellan - l) * Math.min(1, dt * 4), x0, x1);
        d.z = klam(d.z + (dz / l) * (mellan - l) * Math.min(1, dt * 4), z0, z1);
      });
      for (const [hx, hz, hr] of hinder) {
        const dx = d.x - hx, dz = d.z - hz, l = Math.hypot(dx, dz) || 1, luft = hr + art.r * d.s;
        if (l < luft) (d.x = hx + (dx / l) * luft), (d.z = hz + (dz / l) * luft);
      }
      d.fas += gar * dt * (d.bradska ? 3.2 : 5) / d.s;
      d.hopp = Math.max(0, d.hopp - dt * 2.4);
      const vaken = avst < (art.skygg ? 4.5 : 9) || d.bradska, mumsa = Math.sin(t * 1.3 + i * 2.1) > -0.35;
      const mal = vaken ? -0.08 : gar ? 0.35 : mumsa ? 1 : 0.15, tid = Math.min(1, dt * (art.huvud ? 5 : 14));
      const nafs = art.huvud ? (mal === 1 ? Math.sin(t * 9 + i) * 0.05 : 0) : mal === 1 ? Math.max(0, Math.sin(t * 8 + i * 3)) : 0;
      d.huvud += ((art.huvud ? mal : nafs) - d.huvud) * tid;
      const titta = vaken && !d.bradska ? klam(narmare(Math.atan2(nara.x - d.x, nara.z - d.z) - d.v), -1.1, 1.1) : 0;
      d.vrid += (titta - d.vrid) * Math.min(1, dt * 5);
      const steg = Math.abs(Math.sin(d.fas)), luft = Math.sin(d.hopp * P);
      o.position.set(d.x, (steg * (d.bradska ? 0.16 : 0.045) + luft * art.hopp) * d.s, d.z);
      o.rotation.set((art.huvud ? 0 : d.huvud * art.ater) - luft * 0.18 + (d.bradska ? Math.sin(d.fas * 2) * 0.07 : 0), d.v + (art.huvud ? 0 : d.vrid * 0.6), Math.sin(d.fas) * 0.05);
      o.scale.set(d.s * (1 - luft * 0.06), d.s * (1 + luft * 0.1), d.s);
      if (art.huvud) hals.rotation.set(d.huvud * art.ater + nafs, d.vrid, 0);
      o.updateMatrixWorld();
      k.m.setMatrixAt(i, o.matrixWorld);
      h?.m.setMatrixAt(i, hals.matrixWorld);
    });
    k.m.instanceMatrix.needsUpdate = true;
    if (h) h.m.instanceMatrix.needsUpdate = true;
  });
  return djur;
}

const ARTER = { far, gris, ko };
/** Djuren i en hage. De två sista är ungar. */
export const djuren = (vy: Varldsvy, art: keyof typeof ARTER, ruta: Ruta, antal: number, hinder: [number, number, number][]) => flock(vy, ARTER[art](), ruta, Array.from({ length: antal }, (_, i) => (i >= antal - (art === 'ko' ? 1 : 2) ? 0.6 : 0.94 + slump(i, 7) * 0.16)), undefined, hinder);

/** Hönsen på gårdsplanen. Den första har fyra kycklingar efter sig. */
export function honsen(vy: Varldsvy, ruta: Ruta, antal: number, hinder: [number, number, number][]) {
  const hons = flock(vy, hona(), ruta, Array.from({ length: antal }, (_, i) => 1.25 + slump(i, 5) * 0.2), ['#ffffff', '#d98e54', '#ffffff', '#8a5a44', '#f0cf9a'], hinder), n = 4;
  const { m, k } = manga(vy, kyckling(), n, 0.02), g = utanSkugga(new THREE.Group().add(m, k)), o = new THREE.Object3D(), unge = Array.from({ length: n }, (_, i) => ({ x: hons[0].x - 0.3 * i, z: hons[0].z - 0.4, v: 0, fas: i }));
  m.boundingSphere = k.boundingSphere = new THREE.Sphere(new THREE.Vector3((ruta[0] + ruta[1]) / 2, 0.2, (ruta[2] + ruta[3]) / 2), 6);
  vy.rot.add(g);
  vy.bitar.push({ g, z: (ruta[2] + ruta[3]) / 2, d: ruta[3] - ruta[2] });
  vy.uppdatera.push((t, dt) => {
    if (!g.visible) return;
    unge.forEach((q, i) => {
      // De springer i rad efter sin mamma och stannar när de är ikapp.
      const fore = i ? unge[i - 1] : hons[0], dx = fore.x - q.x, dz = fore.z - q.z, l = Math.hypot(dx, dz), lagom = i ? 0.34 : 0.6;
      if (l > lagom) {
        const fart = Math.min(4.5, (l - lagom) * 5);
        q.v += narmare(Math.atan2(dx, dz) - q.v) * Math.min(1, dt * 10);
        q.x += (dx / l) * fart * dt;
        q.z += (dz / l) * fart * dt;
        q.fas += dt * (6 + fart * 5);
      }
      o.position.set(q.x, Math.abs(Math.sin(q.fas)) * (l > lagom + 0.04 ? 0.07 : 0), q.z);
      o.rotation.set(l > lagom + 0.04 ? 0 : Math.max(0, Math.sin(t * 6 + i * 2)) ** 3 * 0.7, q.v, 0, 'YXZ');
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
}
