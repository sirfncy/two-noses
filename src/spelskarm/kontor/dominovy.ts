import * as THREE from 'three';
import { BRADA, BRICKA, BRICKOR, LADMUR } from '../../regler/kontor/dominon';
import { TRAVE } from '../../regler/kontor/gomt';
import { INST } from '../../installningar';
import { MOBLER } from '../../varldar/kontoret';
import { boll, brada, cyl, ihop, lada, pa, piller, prick, ring } from '../former';
import { VEMFARG } from '../ringar';
import { darr, klam, nara, Tassplats, type Del, type Scen } from './del';
import { bok, K, kartong, mugg, P, stall, vaxt, type G } from './form';
import { KAPITELFARG, klister } from './marken';
import { skarm, VAGG } from './snitt';
import { Stel } from './stel';

/** Korridoren efter hissen: åtta pärmar som faller som dominobrickor, en för varje kapitel, linjalen som blir en backe, muren av flyttlådor och pärmtraven med guldbenet. */
const { sin, cos } = Math, LUTAR = 1.24, D = INST.kontor.domino;
const mork = (f: string, k = 0.7) => '#' + new THREE.Color(f).multiplyScalar(k).getHexString();

/** En pärm på högkant med omslaget mot kameran: ryggen till vänster, papper emellan och kapitlets märke på en rund lapp. Den står med mitten i origo, på golvet. */
function bricka(nr: number): G {
  const { b, h, d } = BRICKA, f = KAPITELFARG[nr];
  return ihop([
    pa(lada(b, h, 0.13, f, 0.06), 0, h / 2, d / 2 - 0.065), pa(lada(b, h, 0.13, f, 0.06), 0, h / 2, -d / 2 + 0.065), pa(lada(0.15, h, d, mork(f, 0.82), 0.06), -b / 2 + 0.075, h / 2, 0),
    pa(brada(b - 0.34, h - 0.22, d - 0.2, '#fff6e2'), 0.06, h / 2, 0), pa(lada(0.09, h * 0.95, 0.05, mork(f), 0.02), -b * 0.35, h / 2, d / 2 + 0.008),
    pa(klister(nr, 0.86), 0.14, h * 0.63, d / 2 + 0.02),
  ]);
}
/** Banden på den första: ett för var och en, för den går bara att välta ihop. */
const band = (y: number, f: string): G[] => [pa(lada(BRICKA.b + 0.08, 0.46, BRICKA.d + 0.1, '#fff6e2', 0.06), 0, y, 0), pa(lada(BRICKA.b + 0.12, 0.34, BRICKA.d + 0.14, f, 0.06), 0, y, 0),
  ...Array.from({ length: 6 }, (_, i) => prick(new THREE.Vector3((i / 5 - 0.5) * BRICKA.b * 0.84, y, BRICKA.d / 2 + 0.085), new THREE.Vector3(0, 0, 1), 0.075, '#fff6e2'))];
/** En stor linjal av trä med streck längs ena kanten. Den står på högkant och framsidan blir ovansida när den har fallit. */
function linjal(): G {
  const { b, langd: l } = BRADA, t = 0.17;
  return ihop([
    pa(lada(b, l, t, '#efc988', 0.06), 0, l / 2, 0), pa(lada(0.2, l - 0.02, t + 0.05, '#b9c4d0', 0.05), -b / 2 + 0.1, l / 2, 0), pa(cyl(0.26, 0.26, t + 0.02, '#6b4a34', 20), -0.15, l - 0.62, 0, [P / 2, 0, 0]), pa(ring(0.27, 0.05, '#d9a55f', P * 2, [6, 22]), -0.15, l - 0.62, t / 2 + 0.01),
    ...Array.from({ length: 27 }, (_, i) => { const lang = i % 10 === 0 ? 0.95 : i % 5 === 0 ? 0.7 : 0.42; return pa(brada(lang, 0.045, 0.02, '#5b4636'), b / 2 - 0.05 - lang / 2, 0.33 + i * 0.2, t / 2 + 0.006); }),
  ]);
}
/** En pärm som ligger ner med ryggen mot kameran: en vit etikett till vänster och ett fingerhål till höger. */
export function liggparm(b: number, h: number, d: number, f: string, hal: G[] | null = null): G {
  const zF = d / 2, lh = h * 0.6;
  return ihop([
    pa(lada(b, 0.14, d, f, 0.06), 0, 0.07, 0), pa(lada(b, 0.14, d, f, 0.06), 0, h - 0.07, 0), pa(lada(b, h, 0.18, f, 0.08), 0, h / 2, zF - 0.09), pa(brada(b - 0.16, h - 0.26, d - 0.3, '#fff6e2'), 0, h / 2, -0.05),
    pa(lada(b * 0.4, lh, 0.05, K.vit, 0.04), -b * 0.2, h / 2, zF + 0.012), ...[0.24, 0, -0.24].map((y, i) => pa(brada(b * (i === 2 ? 0.18 : 0.3), 0.05, 0.02, '#c9c2d0'), -b * (i === 2 ? 0.26 : 0.2), h / 2 + y * lh, zF + 0.04)),
    ...(hal ?? [pa(cyl(h * 0.24, h * 0.24, 0.05, '#2b2430', 18), b * 0.3, h / 2, zF + 0.005, [P / 2, 0, 0]), pa(ring(h * 0.25, 0.045, K.metall, P * 2, [6, 22]), b * 0.3, h / 2, zF + 0.03)]),
  ]);
}

/** Så många pärmar står i raden. Linjalen kommer efter dem. */
const B = BRICKOR.length;
const [M, N] = [new THREE.Matrix4(), new THREE.Matrix4()];
/** Något som står på golvet och välter över sin nederkant, bort från kameran när vinkeln är plus. */
export function valter(x: number, z: number, vrid: number, d: number, v: number) {
  const kant = v >= 0 ? -d / 2 : d / 2;
  return M.makeTranslation(x, 0, z).multiply(N.makeRotationY(vrid)).multiply(N.makeTranslation(0, 0, kant)).multiply(N.makeRotationX(-v)).multiply(N.makeTranslation(0, 0, -kant));
}

export function dominon({ vy, pensel, k, stor }: Scen): Del {
  const q = k.domino, T = TRAVE;
  // ---------- Allt som rör sig: brickorna, linjalen och traven ----------
  const ringen = [pa(cyl(0.2, 0.2, 0.06, '#2b2430', 16), 1.35, 0.6, T.d / 2 + 0.005, [P / 2, 0, 0]), pa(ring(0.4, 0.105, VEMFARG.klibb, P * 2, [8, 28]), 1.35, 0.4, T.d / 2 + 0.14, [0.14, 0, 0]), pa(piller(0.06, 0.3, K.metall), 1.35, 0.78, T.d / 2 + 0.1, [0.5, 0, 0]),
    ...Array.from({ length: 8 }, (_, i) => prick(new THREE.Vector3(1.35 + sin(i * 0.785) * 0.4, 0.4 + cos(i * 0.785) * 0.4, T.d / 2 + 0.245), new THREE.Vector3(0, 0, 1), 0.04, '#fff6e2'))];
  // Böckerna i den understa. De ligger kvar när den dras ut, och de andra pärmarna vilar på dem.
  const bocker = ([['#ffc933', 2.72, 0, 0.012], ['#5fc2a8', 2.6, 0.04, -0.02], ['#ff9fb8', 2.68, -0.02, 0.015]] as const).map(([f, b, x, v], n) => pa(bok(b, 0.36, 2.76, f), T.stod.x - T.x + 0.55 + x, n * 0.36 - 1.095, 0, [0, v, 0]));
  const alla = [
    ihop([bricka(0), ...band(0.72, VEMFARG.skall), ...band(1.24, VEMFARG.klibb)]), ...BRICKOR.slice(1).map((_, n) => bricka(n + 1)), linjal(),
    liggparm(T.b, 1.1, T.d, '#3f7fc4', ringen), ihop([liggparm(T.b, 1.08, T.d, '#e8604c'), ...bocker]), liggparm(T.b - 0.5, 1.08, T.d - 0.7, '#3f9a7a'),
  ], stel = new Stel(vy, alla, (BRICKOR[0].z + BRADA.z) / 2 - 3, 26, 0.045, VAGG);
  T.steg.forEach((_, n) => stel.stall(B + 1 + n, [T.x - n * 0.55, 1.1 * n, T.z - Math.max(0, n - 1) * 0.35], [0, [0, 0.035, -0.05][n], 0]));
  let ut = 0;
  vy.grepp.set('parmringen', () => ({ p: [T.x + 1.35 + ut * T.ut, 0.32, T.z + T.d / 2 + 0.2], r: 0.3, ut: 0.45 }));
  const tassR = new Tassplats(vy, 'klibb', T.ring[0] + 0.6, 0, T.ring[1] - 0.2, 'hall', 0.95);
  const B0 = BRICKOR[0], [rx, rz] = [sin(B0.vinkel), cos(B0.vinkel)], tassar = ([['skall', -0.72, 0.32], ['klibb', 0.72, 0.45]] as const).map(([vem, s, r]) => { const bak = BRICKA.d / 2 + r + 0.5; return new Tassplats(vy, vem, B0.x - rx * bak - rz * s, 0, B0.z - rz * bak + rx * s, null, 0.8, 1.05); });

  // ---------- Muren av flyttlådor ----------
  const L = LADMUR, mur: G[] = [], lador = (x0: number, bredder: number[], hojder: number[][], fro: number) => {
    let x = x0;
    bredder.forEach((b, i) => {
      let y = 0;
      hojder[i].forEach((h, j) => { mur.push(stall(kartong(b - 0.12 - j * 0.3, h, L.d - 0.1 - j * 0.25, i + j + fro, j === hojder[i].length - 1 && (i + fro) % 3 === 0), x + b / 2 + (j ? sin(i * 7 + fro) * 0.16 : 0), y, L.z, j ? sin(i * 3.1 + fro) * 0.09 : 0)); y += h; });
      x += b;
    });
  };
  lador(-14.4, [2.9, 2.7, 3.1, 2.6, 3, 2.8], [[2, 1.7, 1.2], [1.8, 1.9], [2.2, 1.2], [1.7, 1.5], [2, 1.15], [1.8, 1.3]], 0);
  lador(L.x + L.b / 2, [2.7, 2.6, 2.6], [[1.9, 1.3], [2.1, 1.6], [1.8, 1.7, 1.1]], 4);
  mur.push(stall(kartong(L.b - 0.06, L.topp, L.d, 1, false), L.x, 0, L.z), pa(lada(1.5, 0.05, 1.1, '#ff9fb8', 0.02), L.x - 0.9, 0.95, L.z + L.d / 2 + 0.02, [P / 2, 0, 0.1]));
  // Det som sticker upp: en nalle, en växt och några rullade ritningar.
  const nx = -9.1, ny = 3.3, nz = L.z + 0.1, NALLE = '#b9783f';
  mur.push(pa(boll(0.62, NALLE, 16), nx, ny + 0.42, nz), ...[-1, 1].flatMap((s) => [pa(boll(0.24, NALLE, 12), nx + s * 0.46, ny + 0.92, nz), pa(boll(0.13, '#f0c9a0', 10), nx + s * 0.46, ny + 0.92, nz + 0.16), pa(boll(0.075, K.mork, 8), nx + s * 0.22, ny + 0.52, nz + 0.57), pa(boll(0.22, NALLE, 10), nx + s * 0.62, ny - 0.05, nz + 0.62, [0, 0, 0], [1, 0.8, 1.2])]), pa(boll(0.27, '#f0c9a0', 12), nx, ny + 0.32, nz + 0.45, [0, 0, 0], [1, 0.8, 0.7]), pa(boll(0.09, K.mork, 8), nx, ny + 0.42, nz + 0.68),
    ...[[-12.4, 4.7, 1.9, 0.12, '#a9d8ee'], [-12.9, 4.7, 1.5, -0.14, '#fff6e2'], [-12.1, 4.7, 1.3, 0.3, '#ff9fb8']].map(([x, y, l, v, f]) => pa(cyl(0.17, 0.17, l as number, f as string, 14), x as number, (y as number) + 0.3, L.z, [0, 0, v as number])),
    stall(vaxt(0.55, 2, 6, '#ffc933', undefined, 3), 13.1, 4.4, L.z, 0.4));
  skarm(vy, L.z, L.d, mur, 0.05);

  // ---------- En hög böcker och en mugg, som gömmer en godisbit ----------
  const s = MOBLER.bokstapel;
  pensel.stort(s.z, ...[['#3f7fc4', 2.5, 0.12], ['#ffc933', 2.2, -0.3], ['#e8604c', 2.35, 0.22], ['#3f9a7a', 1.9, -0.1]].map(([f, b, v], i) => stall(bok(b as number, 0.5, (b as number) * 0.74, f as string), s.x, i * 0.5, s.z, v as number)), stall(mugg(0.42, 0.8, '#fffaf0', '#7a4a2b', K.rosa), s.x + 0.2, 2, s.z + 0.1, 0.6));

  return {
    rita(_bild, t, dt) {
      if (!nara(vy, -380, -406, 34, 14)) return;
      const tid = q.tid;
      BRICKOR.forEach((b, n) => {
        const f = q.fallit(n), sedan = tid < 0 || tid > 90 ? -1 : tid - (n * D.mellan + D.faller), lut = n ? 0 : q.lut * 0.15;
        // Den som står bredvid en som faller darrar till innan det är dess tur.
        const v = f > 0 ? Math.max(lut, f * LUTAR) - (sedan > 0 ? Math.abs(darr(sedan, 15, 6)) * 0.07 : 0) : lut + (n === 0 && q.trycker.some(Boolean) ? sin(t * 34) * 0.008 : 0);
        stel.satt(n, valter(b.x, b.z, b.vinkel + P, BRICKA.d, v));
      });
      const f = q.fallit(B), sedan = tid < 0 || tid > 90 ? -1 : tid - (B * D.mellan + D.bradan), slut = Math.atan2(BRADA.z - L.z - L.d / 2, L.topp);
      stel.satt(B, valter(BRADA.x, BRADA.z, 0, 0.17, f * slut - (sedan > 0 ? Math.abs(darr(sedan, 17, 5)) * 0.09 : 0)));
      // Den nedersta pärmen dras ut och blir ett trappsteg.
      ut = k.gomt.utdragen;
      stel.stall(B + 1, [T.x + ut * T.ut, 0, T.z]);
      stel.klart();
      const drar = vy.v.hundar[stor].fast === 'parmringen';
      tassR.rita(t, dt, !vy.v.ben.has(2) && vy.v.hundar.some((h) => Math.abs(h.z - T.z) < 11), vy.lockar(T.ring[0] + 0.6, T.ring[1] - 0.2, 1.5), drar);
      const nog = q.tid < 0 && vy.v.hundar.some((h) => h.z < B0.z + 11);
      tassar.forEach((m, i) => m.rita(t, dt, nog && !q.trycker[i], q.trycker[i]));
    },
    handelse(sc, h) {
      if (h.typ !== 'kontor:domino') return;
      const nr = h.nr ?? -1;
      if (nr < 0) return;
      const sist = nr === B;
      sc.stot(sist ? 0.55 : 0.1 + nr * 0.02);
      sc.varld?.puff(h.x, 0.25, h.z, '#e9dcc6', sist ? 16 : 7, sist ? 3.4 : 2.2);
      for (let i = 0; i < (sist ? 9 : 3); i++) sc.varld?.kasta(h.x + sin(i * 2.4) * 0.8, sist ? 2.4 : 0.8, h.z + cos(i * 2.4) * 0.8, sin(i * 2.4 + nr) * 2.2, 3 + (i % 3), cos(i * 2.4 + nr) * 2, sist ? '#fffaf0' : KAPITELFARG[klam(nr, 0, B - 1)], 0.09);
    },
  };
}
