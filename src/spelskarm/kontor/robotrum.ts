import * as THREE from 'three';
import { GANGEN, JORDEN, KRUKA, KRUKOR, LADDARE, SKAPET, VAGEN, VAGGAR } from '../../regler/kontor/roboten';
import { boll, brada, cyl, farga, ihop, lada, pa, piller, prick, ring, ror, slump, storblad, svarv } from '../former';
import { manga } from '../gardsdjur';
import { tassmarke, VEMFARG } from '../ringar';
import { darr, klam, knappover, mot, nara, type Del, type Scen } from './del';
import { GLAS, glasram, K, P, sladd, type G, type V3 } from './form';
import { Samling } from './samling';
import { skarm } from './snitt';

/** Robotens tre rum i den sista korridoren: skärmväggarna, vågen med sina fyra lampor och jalusin, gången med grindarna och kassaskåpet, krukorna, laddarna och svängdörrarna. */
const { sin, cos, hypot } = Math, H = 2.15;
/** Mitten av lådan som jalusin rullas upp i. */
const BOX = 2.5;
const JORD = '#6b4a34', BLA = VEMFARG.skall, KABEL = '#fff3c4';

/** Roboten sedd rakt uppifrån, som ett märke: här behövs den. Ligger platt med nosen framåt i bilden. */
const robotmarke = (s: number): G => ihop([
  pa(cyl(0.66, 0.66, 0.02, '#fffaf0', 30), 0, 0, 0), pa(cyl(0.58, 0.58, 0.02, '#3f7fc4', 30), 0, 0.006, 0), pa(cyl(0.5, 0.5, 0.02, '#fffaf0', 30), 0, 0.012, 0),
  pa(lada(0.66, 0.024, 0.26, '#2b2638', 0.1), 0, 0.024, 0.2), ...[-1, 1].flatMap((x) => [pa(cyl(0.065, 0.065, 0.02, '#a6f3ff', 14), x * 0.17, 0.034, 0.2), pa(cyl(0.12, 0.12, 0.02, K.gul, 14), x * 0.42, 0.002, 0.5)]),
]).scale(s, 1, s);

/** En rad kontorsskärmar i tyg med vita ramar, från x0 till x1. */
function skarmar(z: number, x0: number, x1: number, farg: string, fro: number): G[] {
  const n = Math.max(1, Math.round((x1 - x0) / 3)), b = (x1 - x0) / n, ut: G[] = [];
  const mork = '#' + new THREE.Color(farg).multiplyScalar(0.72).getHexString();
  for (let i = 0; i <= n; i++) ut.push(pa(lada(0.24, H + 0.08, 0.42, K.vit, 0.1), x0 + i * b, H / 2 + 0.04, z), pa(boll(0.15, K.vit, 12), x0 + i * b, H + 0.13, z));
  for (let i = 0; i < n; i++) {
    const m = x0 + (i + 0.5) * b, w = b - 0.22;
    ut.push(pa(lada(w, H - 0.5, 0.3, farg, 0.14), m, H / 2 + 0.06, z), pa(lada(w, 0.2, 0.4, K.vit, 0.07), m, 0.16, z), pa(lada(w, 0.16, 0.38, K.vit, 0.07), m, H - 0.06, z));
    // Vadderat tyg med knappar, och här och där något uppsatt med en nål.
    for (let j = 0; j < 6; j++) ut.push(prick(new THREE.Vector3(m + ((j % 3) - 1) * w * 0.3, j < 3 ? 0.75 : 1.5, z + 0.15), new THREE.Vector3(0, 0, 1), 0.055, mork));
    if (slump(i, fro) > 0.42) { const x = m + (slump(i, fro + 1) - 0.5) * w * 0.4, y = 1.08 + slump(i, fro + 2) * 0.35, v = (slump(i, fro + 3) - 0.5) * 0.3, s = 0.42 + slump(i, fro + 4) * 0.3; ut.push(pa(lada(s, s * (slump(i, fro + 5) > 0.5 ? 1.3 : 0.9), 0.05, ['#ffe45c', '#ff9fc0', '#8fe0b0', '#fffaf0'][Math.floor(slump(i, fro + 6) * 4)], 0.03), x, y, z + 0.18, [0, 0, v]), pa(boll(0.06, K.rod, 8), x, y + s * 0.36, z + 0.22)); }
  }
  return ut;
}

export function robotrummen({ vy, pensel, k, liten, stor }: Scen): Del {
  const q = k.robot, HH = vy.v.hundar, Z0 = -421, Z1 = -467, MITT = (Z0 + Z1) / 2, LANGD = Z0 - Z1;
  const grupp = (z: number, d: number, ...m: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...m); vy.rot.add(g); vy.bitar.push({ g, z, d }); return g; };

  // ---------- Väggarna ----------
  const [r, h] = [KRUKA.r, KRUKA.topp];
  const blad = (n: number, fro: number): G[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * P * 2 + slump(i, fro), l = 1.3 + slump(i, fro + 1) * 0.9; return pa(storblad(l, 0.5 + slump(i, fro + 2) * 0.35, ['#4da06a', '#6cb877', '#3f8f6a'][i % 3], [8, 6]), sin(a) * 0.16, h - 0.16, cos(a) * 0.16, [0.3 + slump(i, fro + 3) * 0.35, a, 0]); });
  const TYG = ['#6fa893', '#e09a72', '#a08cc4'] as const, XH = 13.98;
  VAGGAR.forEach(({ z, x, b }, n) => {
    const v = x - b / 2, h = x + b / 2, sving = n === 2;
    // Växterna i de två krukorna hör ihop med den första väggen, så att de får titthål utan att kosta något ritanrop: den stora gräver bakom dem.
    const [f, b1] = n ? [z + 0.6, z - 0.6] : [KRUKOR[0].z + 2, KRUKOR[1].z - 2];
    skarm(vy, (f + b1) / 2, f - b1, [
      ...(n ? [] : KRUKOR.map((p, i) => pa(ihop(blad(9, 30 + i * 7)), p.x + 0.42, 0, p.z - 0.24))),
      ...skarmar(z, -XH, v - 0.12, TYG[n], n * 10), ...skarmar(z, h + 0.12, XH, TYG[n], n * 10 + 5),
      // Karmen runt öppningen, och lådan som jalusin rullas upp i.
      ...[v - 0.14, h + 0.14].map((px) => pa(lada(0.34, sving ? 2.86 : BOX, 0.56, K.vit, 0.12), px, (sving ? 2.86 : BOX) / 2, z)),
      ...(sving ? [pa(lada(b + 0.9, 0.4, 0.6, K.vit, 0.14), x, 2.86, z)] : [pa(lada(b + 0.8, 0.74, 0.86, '#cfd9e2', 0.24), x, BOX, z), pa(cyl(0.3, 0.3, 0.5, '#8d94a8', 18), h + 0.62, BOX, z, [0, 0, P / 2]), pa(cyl(0.16, 0.16, 0.12, '#3a3540', 14), h + 0.92, BOX, z, [0, 0, P / 2])]),
    ]);
  });

  // ---------- Jalusierna ----------
  const SL = 10, JAL = [VAGGAR[0], VAGGAR[1]], sp = manga(vy, lada(1, 0.205, 0.1, '#ffffff', 0.045), SL * 2, 0.03, Array.from({ length: SL * 2 }, (_, i) => (i % SL === 0 ? '#ff8a5c' : i % 2 ? '#eef3f7' : '#dbe4ec')));
  sp.m.frustumCulled = sp.k.frustumCulled = false;
  grupp((JAL[0].z + JAL[1].z) / 2, JAL[0].z - JAL[1].z, sp.m, sp.k);

  // ---------- Lamporna: fyra på vågen, fyra över jalusin, en över dörren bakom skåpet och en på varje laddare ----------
  const lampplats: V3[] = [
    ...[-0.63, -0.21, 0.21, 0.63].map((a): V3 => [VAGEN.x + sin(a) * 1.78, 0.09, VAGEN.z + cos(a) * 1.78]), ...[-1.5, -0.5, 0.5, 1.5].map((x): V3 => [VAGGAR[0].x + x, BOX, VAGGAR[0].z + 0.46]),
    [VAGGAR[1].x, BOX, VAGGAR[1].z + 0.46], ...LADDARE.map((l): V3 => [l.x - Math.sign(l.x) * 0.36, 1.28, l.z]),
  ];
  const lampor = new THREE.InstancedMesh(farga(new THREE.SphereGeometry(0.15, 16, 12), '#ffffff'), new THREE.MeshBasicMaterial({ vertexColors: true }), lampplats.length), o = new THREE.Object3D(), c = new THREE.Color(), c1 = new THREE.Color(), lyser = lampplats.map(() => 0);
  lampplats.forEach((p, i) => { o.position.set(...p); o.scale.setScalar(i > 3 && i < 9 ? 1.2 : 1); o.updateMatrix(); lampor.setMatrixAt(i, o.matrix); lampor.setColorAt(i, c.set('#6a6286')); });
  o.scale.setScalar(1);
  lampor.frustumCulled = false;
  grupp(MITT, LANGD, lampor);
  for (const [i, p] of lampplats.entries()) if (i < 9) pensel.smatt(p[2], i < 4 ? pa(svarv([[0.24, 0], [0.24, 0.05], [0.17, 0.09], [0, 0.09]], '#8d94a8', 16), p[0], 0, p[2]) : pa(cyl(0.25, 0.25, 0.07, '#8d94a8', 18), p[0], p[1], p[2] - 0.05, [P / 2, 0, 0]));

  // ---------- Vågen ----------
  const S = new Samling(0.04), W = VAGEN;
  pensel.stort(W.z, pa(svarv([[1.62, 0], [1.6, 0.045], [1.44, 0.05], [1.42, 0.012], [0, 0.012]], (_x, y) => (y < 0.02 ? '#4a4460' : '#9aa3b3'), 44), W.x, 0, W.z), ...Array.from({ length: 10 }, (_, i) => pa(cyl(0.05, 0.05, 0.02, '#6d7590', 8), W.x + sin((i / 10) * P * 2) * 1.52, 0.055, W.z + cos((i / 10) * P * 2) * 1.52)));
  const plattan = S.lagg(vy, ihop([pa(cyl(1.38, 1.4, 0.05, '#c9d3dd', 44), 0, 0, 0), pa(ring(1.2, 0.025, '#8d94a8', P * 2, [4, 44]), 0, 0.025, 0, [P / 2, 0, 0]), pa(robotmarke(1.45), 0, 0.034, 0)]), W.x, 0.045, W.z, 0.025);
  // Kabeln går från vågen till motorn som rullar upp jalusin.
  const hx = VAGGAR[0].x + VAGGAR[0].b / 2 + 0.92;
  pensel.smatt(W.z - 2.4, sladd([[W.x + 1.5, 0.05, W.z - 0.5], [W.x + 2.6, 0.06, W.z - 1.2], [hx + 0.4, 0.06, W.z - 2.6], [hx + 0.1, 0.06, VAGGAR[0].z + 0.62], [hx, 0.5, VAGGAR[0].z + 0.36], [hx, 1.4, VAGGAR[0].z + 0.3], [hx, BOX - 0.25, VAGGAR[0].z + 0.26]], 0.055, KABEL, 44));

  // ---------- Krukorna ----------
  const kruka = (f: string): G => svarv([[0, 0], [r * 0.66, 0], [r * 0.72, 0.05], [r * 0.93, h - 0.34], [r, h - 0.32], [r + 0.02, h - 0.02], [r - 0.06, h], [r - 0.15, h - 0.03], [r - 0.18, h - 0.2], [0, h - 0.14]], (x, y) => (Math.abs(x) < r - 0.17 && y > h - 0.23 ? JORD : y > h - 0.33 ? f : y > h * 0.42 && y < h * 0.6 ? '#fff0d8' : '#d9805a'), 36);
  KRUKOR.forEach((p, n) => {
    pensel.stort(p.z, pa(kruka(n ? '#e8a06c' : '#c96a48'), p.x, 0, p.z), ...Array.from({ length: 7 }, (_, i) => pa(boll(0.1 + slump(i, n) * 0.08, JORD, 8), p.x + sin(i * 2.4 + n) * 0.6, h - 0.13, p.z + cos(i * 2.4 + n) * 0.6, [0, 0, 0], [1, 0.6, 1])));
  });
  // Den tredje har vält. Jorden har runnit ut över golvet, och växten ligger på sidan.
  const [vx, vz] = JORDEN.kruka, J = JORDEN;
  pensel.stort(J.z, pa(kruka('#c96a48'), vx - 0.55, r - 0.05, vz, [0, -0.16, -P / 2 + 0.06]), svarv([[1.75, 0], [1.6, 0.05], [1.2, 0.09], [0.6, 0.12], [0, 0.13]], (x, _y, z) => (sin(x * 5 + 1) * cos(z * 4.4) > 0.3 ? '#7a563c' : JORD), 34).translate(J.x, 0, J.z), pa(svarv([[1, 0], [0.86, 0.12], [0.5, 0.28], [0, 0.34]], JORD, 24), vx + 1.1, 0, vz - 0.05, [0, 0, 0], [1.3, 1, 1]),
    ...Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, l = 0.7 + slump(i, 4) * 1.35; return pa(boll(0.07 + slump(i, 5) * 0.1, i % 3 ? JORD : '#7a563c', 7), J.x + sin(a) * l, 0.09, J.z + cos(a) * l, [0, 0, 0], [1, 0.7, 1]); }),
    ...[[0.4, 1.9, 0.5], [1.3, 1.5, 2], [-0.3, 2.1, 1.1]].map(([x, z, v]) => pa(farga(new THREE.CylinderGeometry(0.2, 0.26, 0.07, 3), '#d9805a'), vx + x, 0.05, vz + z * 0.9, [0, v, 0])));
  pensel.vaxt(J.z, { stort: [pa(ihop(blad(8, 61)), vx + 1.2, 0.22, vz - 0.2, [0, 0, -P / 2 + 0.35], [0.8, 0.8, 0.8])], smatt: [] });

  // ---------- Laddarna: en vagga mot väggen med en blixt, och en sladd upp till uttaget ----------
  for (const l of LADDARE) {
    const s = Math.sign(l.x), bl: G = ihop([[0.05, 0.13, -0.35], [-0.05, -0.13, -0.35]].map(([x, y, v]) => pa(brada(0.1, 0.32, 0.03, K.gul), x, y, 0, [0, 0, v])));
    pensel.stort(l.z, pa(lada(0.82, 1.5, 1.8, '#eef2f6', 0.26), l.x, 0.75, l.z), pa(lada(0.2, 0.5, 1.3, '#2b2638', 0.09), l.x - s * 0.36, 0.42, l.z), pa(lada(0.7, 0.07, 1.6, '#c3ccd6', 0.04), l.x - s * 0.5, 0.035, l.z), pa(bl, l.x - s * 0.425, 0.95, l.z, [0, (-s * P) / 2, 0]), pa(lada(0.12, 0.5, 0.5, K.vit, 0.08), s * 13.9, 2.7, l.z + 0.9), ...[-1, 1].map((d) => pa(cyl(0.05, 0.05, 0.06, '#3a3540', 8), s * 13.82, 2.7, l.z + 0.9 + d * 0.1, [0, 0, P / 2])));
    pensel.smatt(l.z, sladd([[l.x + s * 0.2, 1.42, l.z + 0.4], [l.x + s * 0.24, 1.9, l.z + 0.62], [s * 13.76, 2.2, l.z + 1.1], [s * 13.78, 2.62, l.z + 0.92]], 0.045, '#3a3540', 22));
  }

  // ---------- Gången: glaset, grindarna och tramporna ----------
  const G = GANGEN, GZ = G.z, ZF = GZ + G.halv + 0.1, ZB = GZ - G.halv - 0.12, TOPP = 4.75, bredd = G.fran - G.till, mx = (G.fran + G.till) / 2, { ram, ruta } = glasram(bredd, 2.3, 5);
  pensel.stort(ZF, pa(ram, mx, 0, ZF));
  const glaset = new THREE.Mesh(ruta, GLAS);
  glaset.position.set(mx, 0, ZF);
  glaset.renderOrder = 4;
  grupp(ZF, 1, glaset);
  const trampor: THREE.Object3D[] = [], rep: THREE.Object3D[] = [], grindar: THREE.Object3D[] = [];
  G.grindar.forEach((g, n) => {
    const [tx, tz] = G.trampor[n], mitt = GZ;
    // Portalen som grinden åker upp i, med trissor för linan.
    pensel.stort(GZ, ...[ZF, ZB].map((z) => pa(lada(0.26, TOPP, 0.26, K.vit, 0.08), g, TOPP / 2, z)), pa(lada(0.34, 0.3, ZF - ZB + 0.5, K.vit, 0.1), g, TOPP + 0.05, GZ));
    for (const z of [ZF + 0.26, mitt]) pensel.smatt(GZ, pa(ring(0.15, 0.06, '#8d94a8', P * 2, [6, 18]), g, TOPP - 0.24, z, [0, P / 2, 0]), pa(cyl(0.05, 0.05, 0.2, '#3a3540', 8), g, TOPP - 0.24, z, [0, 0, P / 2]));
    // Trampans lina: längs golvet, upp längs stolpen, över trissorna och ner till grinden.
    pensel.smatt(GZ + 1, ror([[tx, 0.05, tz - 0.86], [tx + (g - tx) * 0.45, 0.05, tz - 1.02], [g, 0.06, ZF + 0.42], [g, 0.3, ZF + 0.4], [g, 2.4, ZF + 0.41], [g, TOPP - 0.3, ZF + 0.41]], 0.05, BLA, 40, 7), ror([[g, TOPP - 0.2, ZF + 0.4], [g, TOPP - 0.09, ZF + 0.24], [g, TOPP - 0.1, mitt + 0.3], [g, TOPP - 0.12, mitt + 0.1], [g, TOPP - 0.26, mitt - 0.02]], 0.05, BLA, 24, 7), pa(ring(0.1, 0.035, '#8d94a8', P * 2, [5, 14]), g, 0.12, ZF + 0.42, [P / 2, 0, 0]));
    // Grinden hänger i sin överkant, så att den kan svänga ut.
    const L = ZF - ZB - 0.3, stang: G[] = [pa(lada(0.24, 0.24, L, '#ff5f5a', 0.09), 0, -0.12, 0), pa(lada(0.26, 0.26, L, '#ff5f5a', 0.1), 0, -G.grind + 0.14, 0), pa(lada(0.16, 0.12, L - 0.1, '#3a3540', 0.05), 0, -G.grind + 0.05, 0), pa(ring(0.11, 0.045, '#8d94a8', P * 2, [6, 14]), 0, 0.06, 0, [0, P / 2, 0])];
    for (let i = 0; i < 8; i++) stang.push(pa(piller(0.075, G.grind - 0.62, i % 2 ? '#ff5f5a' : K.vit), 0, -G.grind / 2, -L / 2 + 0.24 + (i * (L - 0.48)) / 7));
    grindar.push(S.lagg(vy, stang, g, G.grind, GZ));
    rep.push(S.lagg(vy, cyl(0.05, 0.05, 1, BLA, 7).translate(0, -0.5, 0), g, TOPP - 0.26, mitt, 0.02));
    // Trampan i den lillas färg, i sin infattning.
    pensel.smatt(tz, pa(svarv([[1.02, 0], [1, 0.04], [0.9, 0.045], [0.88, 0.01]], '#9aa3b3', 34), tx, 0, tz));
    trampor.push(S.lagg(vy, ihop([pa(svarv([[0.86, -0.03], [0.86, 0.04], [0.8, 0.07], [0, 0.075]], BLA, 34), 0, 0, 0), pa(tassmarke('skall', 1.25), 0, 0.085, 0.02)]), tx, 0.02, tz, 0.025));
  });

  // ---------- Kassaskåpet på sin skena, plattan det ska fram till och kabeln till dörren ----------
  const SX = SKAPET.till;
  pensel.smatt(GZ, ...[-1, 1].map((s) => pa(brada(SKAPET.x + 1.3 - (SX - 1.2), 0.06, 0.12, '#8d94a8'), (SKAPET.x + 1.3 + SX - 1.2) / 2, 0.03, GZ + s * 0.95)), ...Array.from({ length: 12 }, (_, i) => pa(brada(0.2, 0.03, 2.5, '#7d4f30'), SX - 0.9 + i * 0.83, 0.015, GZ)),
    pa(lada(0.3, 0.5, 2.6, '#ff5f5a', 0.1), SX - 1.45, 0.25, GZ),
    // Pilar på golvet: dit ska det.
    ...[0, 1, 2].flatMap((i) => [-1, 1].map((s) => pa(brada(0.62, 0.016, 0.2, '#fff6e2'), SKAPET.x - 2.6 - i * 1.15, 0.04, GZ + s * 0.2, [0, s * 0.75, 0]))),
    pa(lada(2.3, 0.05, 1.5, '#ffd257', 0.03), SX, 0.045, GZ),
    sladd([[SX, 0.06, GZ - 0.8], [SX, 0.06, GZ - 1.7], [SX + 0.8, 0.07, VAGGAR[1].z + 0.6], [VAGGAR[1].x - 2.6, 0.07, VAGGAR[1].z + 0.5], [VAGGAR[1].x - 2.62, 0.6, VAGGAR[1].z + 0.34], [VAGGAR[1].x - 2.62, 1.9, VAGGAR[1].z + 0.32], [VAGGAR[1].x - 2.3, BOX - 0.06, VAGGAR[1].z + 0.4]], 0.055, KABEL, 50));
  const b = SKAPET.b, d = SKAPET.d, y0 = 0.14, hs = SKAPET.topp - y0;
  const skapet = S.lagg(vy, [
    pa(lada(b, hs, d, '#4f8a7a', 0.16), 0, y0 + hs / 2, 0), pa(lada(b - 0.34, hs - 0.24, 0.1, '#6aa996', 0.08), 0, y0 + hs / 2, d / 2 + 0.02), pa(cyl(0.24, 0.27, 0.1, '#e9b44c', 24), -0.42, 0.68, d / 2 + 0.1, [P / 2, 0, 0]), pa(cyl(0.1, 0.1, 0.1, '#3a3540', 14), -0.42, 0.68, d / 2 + 0.16, [P / 2, 0, 0]),
    pa(ring(0.22, 0.045, '#e9b44c', P * 2, [6, 22]), 0.45, 0.68, d / 2 + 0.18), ...[0, 1, 2].map((i) => pa(piller(0.035, 0.42, '#e9b44c'), 0.45, 0.68, d / 2 + 0.17, [0, 0, (i * P) / 3])),
    ...[-1, 1].flatMap((sx) => [-1, 1].flatMap((sz) => [pa(boll(0.13, '#e9b44c', 10), sx * (b / 2 - 0.05), SKAPET.topp - 0.1, sz * (d / 2 - 0.05)), pa(cyl(0.17, 0.17, 0.16, '#3a3540', 16), sx * 0.7, 0.17, sz * 0.95, [P / 2, 0, 0])])),
    pa(lada(0.1, 0.6, 1.9, '#ffd257', 0.05), b / 2 + 0.02, 0.62, 0), ...[-0.6, 0, 0.6].map((z) => prick(new THREE.Vector3(b / 2 + 0.08, 0.62, z), new THREE.Vector3(1, 0, 0), 0.09, '#3a3540')),
  ], q.skap, 0, GZ);

  // ---------- Svängdörrarna, som är så tunga att bara roboten orkar ----------
  const D = VAGGAR[2], dorrar = [-1, 1].map((s) => {
    const g: G[] = [pa(lada(2.92, 2.46, 0.24, '#e2a068', 0.16), -s * 1.47, 1.34, 0), pa(lada(2.5, 0.62, 0.3, '#b7c1cc', 0.08), -s * 1.47, 0.5, 0)];
    for (const f of [-1, 1]) g.push(pa(cyl(0.5, 0.5, 0.05, '#fffaf0', 28), -s * 1.47, 1.72, f * 0.13, [P / 2, 0, 0]), pa(cyl(0.38, 0.38, 0.05, '#7fb6d6', 26), -s * 1.47, 1.72, f * 0.15, [P / 2, 0, 0]), pa(brada(0.1, 0.5, 0.02, '#e6f6ff'), -s * 1.47 - 0.1, 1.76, f * 0.18, [0, 0, -0.5]));
    // Tjocka fjädrar håller dem stängda.
    for (const y of [0.95, 2.2]) g.push(ror(Array.from({ length: 30 }, (_, i): V3 => [-s * (0.1 + i * 0.034), y + sin(i * 1.5) * 0.11, 0.24 + cos(i * 1.5) * 0.11]), 0.032, '#6d7590', 70, 6));
    if (s > 0) g.push(pa(robotmarke(0.62).rotateX(P / 2), -2.96, 0.98, 0.19));
    return S.lagg(vy, g, D.x + (s * D.b) / 2, 0, D.z);
  });
  S.bygg(vy, MITT, LANGD);

  // ---------- Vad man ska göra: gräva i krukorna och stå på tramporna ----------
  const grav = [KRUKOR[0], KRUKOR[1]].map((p) => knappover(vy, 'klibb', p.x - 0.9, 2.3, p.z + 0.9, 0.78)), jorden = [knappover(vy, 'skall', J.x + 0.75, 1.5, J.z - 0.7, 0.72), knappover(vy, 'klibb', J.x - 0.75, 1.7, J.z + 0.5, 0.78)];
  // Tassen finns redan på trampan, så här räcker ringen.
  const platser = G.trampor.map(([x, z]) => vy.ring(1.18, 'skall', 'hall', x, 0.03, z));

  let forst = true, sving = 0, svangt = 9, duns = 9;
  const ned = [0, 0], tryckt = [0, 0], gr = [0, 0];
  return {
    rita(_bild, t, dt) {
      if (!nara(vy, Z0, Z1, 40, 16)) return;
      svangt += dt;
      duns += dt;
      // Jalusierna: spjälorna åker upp i sin låda, och darrar när motorn går.
      JAL.forEach((v, n) => {
        const upp = q.dorr[n], gar = upp > 0.01 && upp < 0.99;
        for (let i = 0; i < SL; i++) {
          const y = 0.12 + i * 0.222 + upp * (BOX - 0.2);
          o.position.set(v.x + (gar ? sin(t * 40 + i) * 0.008 : 0), y, v.z);
          o.rotation.set(0, 0, 0);
          o.scale.set(v.b - 0.04, 1, 1).multiplyScalar(y > BOX - 0.2 ? 0 : 1);
          o.updateMatrix();
          sp.m.setMatrixAt(n * SL + i, o.matrix);
        }
      });
      sp.m.instanceMatrix.needsUpdate = true;
      // Lamporna tänds en i taget. När alla fyra lyser blir de gröna.
      lampplats.forEach((_, i) => {
        const pa_ = i < 8 ? +(q.vikt > i % 4) : i === 8 ? q.dorr[1] : +(q.lage === (i === 9 ? 'sover' : 'klar')) * (0.65 + 0.35 * sin(t * 2.2));
        lyser[i] = forst ? pa_ : mot(lyser[i], pa_, 12, dt);
        lampor.setColorAt(i, c.set('#6a6286').lerp(c1.set(i >= 8 || q.vikt === 4 ? '#8dffb0' : '#ffd867'), klam(lyser[i])));
      });
      lampor.instanceColor!.needsUpdate = true;
      const tyngd = q.vikt === 0 ? 0 : Math.min(3, q.vikt) / 3;
      ned[0] = mot(ned[0], tyngd, 16, dt);
      plattan.position.y = 0.045 - ned[0] * 0.022;

      // Tramporna, linorna och grindarna.
      G.grindar.forEach((g, n) => {
        tryckt[n] = mot(tryckt[n], +q.trampad[n], 20, dt);
        trampor[n].position.y = 0.02 - tryckt[n] * 0.045;
        gr[n] = forst ? q.grind[n] : mot(gr[n], q.grind[n], 30, dt);
        const y = G.grind + gr[n] * G.grind;
        grindar[n].position.set(g, y + (q.klamd[n] ? Math.abs(darr(duns, 24, 6)) * 0.12 : 0), GZ);
        grindar[n].rotation.z = q.sving[n] * 1.2 + (q.klamd[n] ? sin(t * 26) * 0.01 : 0);
        rep[n].scale.y = Math.max(0.05, TOPP - 0.26 - y - 0.1);
        platser[n].rita(t, dt, { visa: !q.oppna[1] && q.oppna[0] && !q.trampad[n], nara: hypot(HH[liten].x - G.trampor[n][0], HH[liten].z - G.trampor[n][1]) < 0.95, haller: false, fyllt: 0 });
      });
      skapet.position.x = q.skap;
      skapet.rotation.z = q.lage === 'knuffar' ? sin(t * 37) * 0.004 : 0;

      // Svängdörrarna smäller upp, och gungar in sig.
      sving = forst ? q.dorr[2] : mot(sving, q.dorr[2], 14, dt);
      dorrar.forEach((g, i) => (g.rotation.y = (i ? -1 : 1) * (sving * 1.95 + darr(svangt, 7, 1.5) * 0.3)));

      // Knapparna väntar tills lamporna har tänts.
      const vaken = k.final.ylat && k.final.sedanYl > 3.6 && q.lage !== 'aker', smutsig = q.smuts[stor] > 0.12;
      grav.forEach((p, n) => p.rita(t, dt, vaken && q.rum === n && !smutsig && q.lage !== 'tvattar', hypot(HH[stor].x - KRUKOR[n].x, HH[stor].z - KRUKOR[n].z) < KRUKA.r + 1.1));
      jorden.forEach((p, i) => { const vem = i ? stor : liten; p.rita(t, dt, vaken && q.rum === 2 && q.lage !== 'yr' && q.smuts[vem] <= 0.1, hypot(HH[vem].x - J.x, HH[vem].z - J.z) < J.r + 0.7); });
      forst = false;
    },
    handelse(sc, h) {
      if (h.typ === 'kontor:smack') svangt = 0;
      if (h.typ === 'kontor:bonk') duns = 0;
      if (h.typ === 'kontor:jalusin') sc.varld?.puff(h.x, 2.6, h.z + 0.5, h.nr ? '#8dffb0' : '#ffe28a', 10, 2.6);
      if (h.typ === 'kontor:trampan' && h.nr) sc.varld?.puff(h.x, 0.15, h.z, '#a9d6fb', 5, 1.4);
    },
  };
}
