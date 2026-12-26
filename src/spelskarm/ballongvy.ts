import * as THREE from 'three';
import type { Fabriken } from '../regler/fabriken';
import { hoppain } from './fabriksband';
import { kexmur } from './fabrikshall';
import { klam, mjuk, P, polkaror, Skara, synsVid, TON, vitt, type G } from './fabriksform';
import { boll, cyl, ihop, lada, pa, ring, ror, svarv } from './former';
import { grindstolpar, polkagrind } from './lakritsvy';
import { tassmarke, VEMFARG } from './ringar';
import { Slang } from './slang';
import type { Pensel, Varldsvy } from './varldsvy';

/** Tuggummiballongen i bild: automaten med spaken, bubblan i sin långa tråd, kugghjulen på sina stänger, hyllan med knappen och grinden. */
const BLA = VEMFARG.skall, TUGG = '#ff8fb4', V3 = THREE.Vector3, N = 26;
/** Ett kugghjul av godis med radien 1, vänt mot kameran. */
export function hjulform(farg: string, ljus: string): G {
  const kuggar = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 2 * P; return pa(lada(0.22, 0.2, 0.26, farg, 0.05), Math.cos(a) * 0.93, Math.sin(a) * 0.93, 0, [0, 0, a - P / 2]); });
  return ihop([pa(cyl(0.88, 0.88, 0.26, farg, 34), 0, 0, 0, [P / 2, 0, 0]), pa(cyl(0.68, 0.68, 0.06, ljus, 30), 0, 0, 0.14, [P / 2, 0, 0]), ...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * 2 * P; return pa(boll(0.12, farg, 10), Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0.16, [0, 0, 0], [1, 1, 0.5]); }), pa(boll(0.2, TON.citron, 14), 0, 0, 0.18, [0, 0, 0], [1, 1, 0.6]), ...kuggar]);
}
/** Tuggummiautomaten: en fot, en glob full av kulor och en pip bakåt som tråden kommer ur. */
const automat = (r: number): G[] => [
  svarv([[0, 0], [r, 0], [r + 0.02, 0.1], [r - 0.12, 0.2], [r - 0.2, 0.75], [r - 0.06, 0.86], [0, 0.86]], (_x, y) => (y > 0.76 ? TON.gradde : y < 0.12 ? TON.gradde : '#f0628e'), 28),
  pa(boll(0.74, (x, y, z) => { const a = Math.sin(x * 11 + Math.sin(y * 9) * 1.3) * Math.sin(y * 11.5) * Math.sin(z * 11 + 1); return a > 0.24 ? '#ffd257' : a < -0.24 ? '#7dbdf5' : Math.abs(a) < 0.05 ? '#8edb9a' : '#ff9fc0'; }, 28), 0, 1.36, 0, [0, 0, 0], [1, 0.86, 1]),
  pa(svarv([[0, 0], [0.4, 0], [0.42, 0.1], [0.2, 0.24], [0, 0.26]], '#f0628e', 22), 0, 1.92, 0), pa(boll(0.12, TON.citron, 12), 0, 2.24, 0),
  ror([[0, 0.55, -r + 0.25], [0, 0.6, -r - 0.05], [0, 0.95, -r - 0.22], [0, 1.3, -r - 0.25]], 0.13, TON.gradde, 14, 10), pa(ring(0.16, 0.06, '#f0628e'), 0, 1.3, -r - 0.25, [P / 2, 0, 0]),
];
export function ballongvy(vy: Varldsvy, f: Fabriken, { stort }: Pensel) {
  const { v } = vy, B = f.ballongen, { z, start, maskin: m, hjul, par, hylla, grind: g } = B.d, FARG = ['#9fd8f5', '#e2f5ff'] as const, H = hylla.topp;
  stort(m.z, ...automat(m.r).map((q) => q.translate(m.x, 0, m.z)));
  stort(g.z, ...kexmur(-13.6, -g.b - 0.4, g.z, 2, 71, FARG), ...kexmur(g.b + 0.4, 13.6, g.z, 2, 78, FARG), ...grindstolpar(0, 0, g.z, g.b));
  // Stängerna bakom kugghjulen sitter i var sin fot.
  for (const x of [hjul[0].x, hjul[1].x, par.x]) stort(z, pa(svarv([[0, 0], [0.36, 0], [0.35, 0.06], [0.2, 0.08], [0, 0.08]], TON.gradde, 20), x, 0, z - 0.95));
  // Plattorna där bubblan väntar, och hyllan av kex med glasyr.
  start.forEach((x) => stort(z, pa(svarv([[0, 0], [0.95, 0], [0.93, 0.05], [0.78, 0.07], [0, 0.07]], (a, _y, c) => (Math.hypot(a, c) > 0.8 ? BLA : TON.gradde), 32), x, 0, z)));
  stort(z, ...[0, 1, 2].map((i) => pa(lada(hylla.b - i * 0.06, H / 3 - 0.03, 2 - i * 0.05, i % 2 ? '#dba765' : '#e8ba78', 0.12), hylla.x, (i + 0.5) * (H / 3), z)), pa(lada(hylla.b + 0.12, 0.2, 2.1, '#ffd6e0', 0.1), hylla.x, H - 0.1, z),
    pa(svarv([[0, 0], [0.82, 0], [0.8, 0.07], [0.7, 0.08], [0, 0.08]], TON.gradde, 30), hylla.x, H, z),
    // Röret från knappen till grinden: ner på baksidan av hyllan och längs muren.
    ror([[hylla.x - 0.7, H + 0.05, z - 0.4], [hylla.x - 1.05, H + 0.06, z - 0.7], [hylla.x - 1.36, H - 0.3, z - 0.85], [hylla.x - 1.4, 0.4, z - 0.95], [hylla.x - 1.9, 0.12, z - 1.15], [g.b + 1.2, 0.12, g.z + 0.72], [g.b + 0.5, 0.16, g.z + 0.5], [g.b + 0.3, 0.6, g.z + 0.26]], 0.1, BLA, 60, 9), ...[6.8, 4.6, 2.9].map((x) => pa(cyl(0.16, 0.16, 0.16, TON.gradde, 12), x, 0.12, g.z + 0.78, [0, 0, P / 2])));

  // ---------- Det som rör sig ----------
  const rosa = new Skara(vy, hjulform('#ff86ae', '#ffe1ec'), 2), gula = new Skara(vy, hjulform('#ffbf4a', '#fff1cc'), 2), stanger = new Skara(vy, ihop([polkaror([[0, 0, 0], [0, 1, 0]], 0.13, { sidor: 10, steg: 0.12 })]), 4), axlar = new Skara(vy, pa(cyl(0.11, 0.11, 1, TON.gradde, 10), 0, 0, -0.5, [P / 2, 0, 0]), 4, { skugga: false });
  const bubbla = new Skara(vy, boll(1, (x, y) => (Math.hypot(x + 0.42, y - 0.5) < 0.24 ? '#ffffff' : '#ffd9e8'), 30), 1, { farger: true }), klick = new Skara(vy, boll(0.13, TUGG, 8), 14, { kant: 0.02, skugga: false }), knapp = new Skara(vy, ihop([pa(cyl(0.66, 0.68, 0.14, '#7dbdf5', 28), 0, 0.02, 0), tassmarke('skall', 1.3).translate(0, 0.095, 0)]), 1), grind = new Skara(vy, polkagrind(g.b), 1);
  // Kugghjulen sitter i var sin springa i golvet. Där åker de ner när grinden har gått upp, och sedan går springorna ihop.
  const springor = new Skara(vy, ihop([pa(lada(1.09, 0.08, 0.8, TON.gradde, 0.03), 0, 0.02, 0), pa(lada(1, 0.08, 0.46, TON.plommon, 0.02), 0, 0.034, 0)]), 3, { kant: 0.035, skugga: false });
  const rosafarg = new THREE.Color(TUGG), trad = new Slang(N, 7, () => rosafarg, 0.025), allt = vitt(vy, z + 1, 10), punkter = Array.from({ length: N }, () => new V3()), farg = new THREE.Color(), VIT = new THREE.Color('#ffffff'), ROSA = new THREE.Color('#ff9dc0');
  allt.add(trad.g);
  hoppain(vy, 'skall', 0, z, 'ballongen', () => (!B.klar && !B.knapp && B.vem === null && B.fylld >= 1 && v.hundar[B.E].z < z + 13 && v.hundar[B.E].z > g.z ? [start[B.platta], z + 0.9] : null), 6);
  let sank = B.klar ? 1 : 0, ihopa = sank, snurr = 0, tryckt = 0;

  vy.uppdatera.push((t, dt) => {
    const alla = [springor, rosa, gula, stanger, axlar, bubbla, klick, knapp, grind], syns = synsVid(vy, z, 46, 14);
    for (const s of alla) s.borja();
    trad.g.visible = syns && !B.knapp;
    if (syns) {
      // När grinden är uppe fälls hjulen ner i golvet, så att de inte skymmer.
      sank = Math.min(1, sank + (B.klar ? dt / 1.1 : 0));
      ihopa = Math.min(1, ihopa + (sank < 1 ? 0 : dt / 0.6));
      snurr += dt * 0.9;
      if (ihopa < 1) for (const { x, r } of [hjul[0], hjul[1], par]) springor.satt(x, 0, z, [0, 0, 0], [2 * r + 0.5, 1, 1 - mjuk(ihopa)]);
      const ner = sank * sank * 7.4, bak = z - 0.95;
      const rita = (form: Skara, x: number, y: number, r: number, vrid: number) => {
        if (y - ner < -r) return;
        form.satt(x, y - ner, z, [0, 0, vrid], [r, r, 1]);
        axlar.satt(x, y - ner, z - 0.1, [0, 0, 0], [1, 1, 0.85]);
      }, krymp = B.mindre * 0.9, [y0, y1] = B.parY;
      if (sank < 1) {
        rita(rosa, hjul[0].x, hjul[0].y, hjul[0].r - krymp, snurr);
        rita(gula, hjul[1].x, hjul[1].y, hjul[1].r - krymp, -snurr);
        // De två sista hakar i varandra, så de går åt var sitt håll.
        const skak = B.par > 0 && B.par < 1 ? Math.sin(t * 40) * 0.04 : 0;
        rita(rosa, par.x + skak, y0, par.r - krymp, snurr * 0.8);
        rita(gula, par.x - skak, y1, par.r - krymp, -snurr * 0.8 + P / 11);
        for (const [x, y] of [[hjul[0].x, hjul[0].y], [hjul[1].x, hjul[1].y], [par.x, y1]]) { const h = y + 0.25 - ner; if (h > 0.05) stanger.satt(x, 0, bak, [0, 0, 0], [1, h, 1]); }
      }
      // ---------- Bubblan ----------
      const r = Math.max(0.02, B.r), dall = B.dallrar > 0 ? Math.sin(t * 34) * 0.09 : 0, andas = B.blaser ? Math.sin(t * 15) * 0.025 : Math.sin(t * 2.4) * 0.02, lut = klam(B.vx / 3, -1, 1) * 0.18, by = B.y + r + 0.06;
      if (!B.knapp || B.fylld > 0.05) bubbla.satt(B.x, by, z, [0, 0, -lut], [r * (1 + dall - andas), r * (1 - dall + andas), r * (1 + dall)], B.dallrar > 0 ? farg.copy(ROSA).lerp(VIT, 0.35 + 0.3 * Math.sin(t * 16)) : ROSA);
      // Tråden: ur pipen, i en slak båge medan bubblan är låg och rak när den är uppe.
      const fx = m.x, fy = 1.32, fz = m.z - m.r - 0.25, slak = klam(1 - B.y / 2.6), ty = by - r * 0.95;
      punkter.forEach((q, i) => { const u = i / (N - 1); q.set(fx + (B.x - fx) * u, Math.max(0.1, fy + (ty - fy) * u + Math.sin(u * P) * (0.35 - slak * 1.5) + (B.dallrar > 0 ? Math.sin(u * 22 - t * 30) * 0.05 * Math.sin(u * P) : 0)), fz + (z - fz) * u); });
      // Luften syns som en puckel som vandrar längs tråden medan den stora blåser.
      trad.satt(punkter, (i) => { const u = i / (N - 1); return 0.075 + (B.blaser ? Math.max(0, Math.sin((u * 3 - t * 2.6) * P * 2)) ** 3 * 0.07 : 0); });
      if (B.small.t < 0.8) for (let i = 0; i < 14; i++) { const a = i * 2.4, u = B.small.t; klick.satt(B.small.x + Math.cos(a) * u * (2.2 + (i % 3)), Math.max(0.1, B.small.y + Math.sin(a) * u * 3 - u * u * 7), z + 0.3 + ((i % 4) - 1.5) * u, [0, 0, 0], 1.1 - u); }
      tryckt += (+B.knapp - tryckt) * Math.min(1, dt * 14);
      knapp.satt(hylla.x, H + 0.13 - tryckt * 0.1, z);
      const h = 1.9 * (1 - mjuk(B.ute, 0, 1)) + 0.04;
      if (B.ute < 1) grind.satt(0, -0.12 * mjuk(B.ute, 0.85, 1), g.z, [0, 0, 0], [1, h, 1]);
    }
    for (const s of alla) s.klar();
  });
}
