import * as THREE from 'three';
import { iSkogen, mjukt } from '../regler/skogen';
import { SKOGEN } from '../varldar/bokskogen';
import { boll, pa, slump } from './former';
import { Klunga, LJUS, lys, ihopLys, type Plats, type Sken } from './skogsljus';
import { BARK, boklov, LOV, rotform, tjocktlov, tvasidig, type P3 } from './skogsform';
import { mjukVag, Strangar } from './strangar';
import type { Pensel, Varldsvy } from './varldsvy';

/** Porten i gläntan: en ridå av lianer i en båge av rötter. Lianen löper över en gren fram till svampen, och den som hänger i den drar ridån åt sidan. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** Tofsen i ändan av allt som svansen kan hålla i: gula bär som lyser och två blad. Kåda känner igen den överallt. */
export const tofsform = () => ihopLys([
  ...([[0, 0.02, 0.02, 0.17], [-0.13, 0.1, 0.03, 0.13], [0.13, 0.12, 0.02, 0.14], [0.02, 0.2, 0.07, 0.12], [0.02, -0.14, 0.03, 0.11]] as const).map(([x, y, z, r]) => lys(boll(r, (_x, q) => (q > r * 0.3 ? '#ffe08a' : LJUS.kada), 12).translate(x, y, z), 1.7)),
  ...[-1, 1].map((s) => pa(tjocktlov(0.46, '#4fae7c', 0.16), s * 0.2, 0.34, 0, [0.5, s * 1.2, s * 0.7])),
]);
/** Alla tofsar i skogen. `plats` säger var den hänger just nu, och `lockar` när den ska gunga till. */
export function tofsar(vy: Varldsvy, ljus: Sken, alla: { plats: () => readonly [number, number, number]; lockar: () => boolean; tand: () => boolean }[]) {
  const platser: Plats[] = alla.map(() => ({ x: 0, y: 0, z: 0, s: 1, vaken: 0 })), klunga = new Klunga(vy, tofsform(), platser, 0.05), kallor = alla.map(() => ljus.ny({ x: 0, y: 0, z: 0, r: 1, gloria: 1.15, bak: true, farg: LJUS.kada }));
  vy.uppdatera.push((t, dt) => {
    alla.forEach((q, i) => {
      const [x, y, z] = q.plats(), p = platser[i], v = q.tand() ? 0.9 : 0.35, l = q.lockar();
      p.vaken += (v - p.vaken) * Math.min(1, dt * 5);
      Object.assign(p, { x, y, z, rull: Math.sin(t * (l ? 5 : 1.6) + i) * (l ? 0.22 : 0.07), s: 1 + (l ? 0.08 * Math.max(0, Math.sin(t * 5)) : 0) });
      Object.assign(kallor[i], { x, y, z, styrka: p.vaken * 0.95 });
    });
    klunga.rita((vy.v.hundar[0].z + vy.v.hundar[1].z) / 2);
  });
}

/** Bågen som ridån hänger i: höjden på avståndet x från mitten. */
const bage = (x: number) => 2.55 + 1.35 * Math.sqrt(Math.max(0, 1 - (x / 2.75) ** 2));
export function lianporten(vy: Varldsvy, { stort, smatt }: Pensel) {
  const s = iSkogen(vy.v), { lian } = s, { z } = SKOGEN.PORT, { x: hx, z: hz } = lian.h, N = 15, R = 13, BLAD = 8;
  stort(z, rotform([[-3.05, -0.3, z + 0.25], [-2.8, 1.2, z + 0.1], [-2.35, 2.9, z], [-1.2, 3.85, z + 0.05], [0, 4.1, z], [1.2, 3.85, z - 0.05], [2.35, 2.9, z], [2.8, 1.2, z + 0.1], [3.05, -0.3, z + 0.3]], (t) => 0.42 - 0.2 * Math.sin(t * P), { n: 40, sidor: 10, fro: 77, mossa: 0.5 }), rotform([[-2.6, -0.3, z - 0.3], [-2.85, 1.6, z + 0.35], [-1.8, 3.6, z + 0.25], [0.2, 3.85, z + 0.3], [2, 3.3, z + 0.3], [2.6, 1.9, z + 0.35], [3.1, 0.6, z - 0.1]], (t) => 0.2 - 0.07 * t, { n: 34, sidor: 7, fro: 78 }));
  for (let i = 0; i < 9; i++) { const x = -2.3 + i * 0.57; smatt(z, pa(boll(0.3 + slump(i, 4) * 0.12, (_x, y) => (y > 0.1 ? '#8fd0ae' : '#3f8f72'), 10), x, bage(x) + 0.2, z + 0.05, [0, i, -x * 0.25], [1.4, 0.42, 1])); }
  // Grenen från trädet till höger, som lianen löper över.
  stort(hz, rotform([[11.3, 4.1, -12.6], [9.3, 5.1, -13.4], [6.8, 5.35, -14.6], [hx - 0.1, 5.3, hz - 0.1], [3.1, 5.05, -17.2], [2.5, 4.75, -18.9]], (t) => 0.34 - 0.24 * t, { n: 26, sidor: 9, fro: 80, ton: BARK, mossa: 0.4 }));
  for (const [x, y, zz, v] of [[8.2, 5.35, -13.9, 0.4], [6, 5.45, -15, -0.5], [3.5, 5.2, -16.8, 0.6], [2.6, 4.8, -18.9, -0.3]] as const) smatt(hz, ...[-1, 0, 1].map((k) => tvasidig(boklov(0.62, LOV[(k + 4) % 3], 0.18)).rotateX(0.5).rotateY(v + k * 1.1).translate(x + k * 0.22, y + 0.02, zz + 0.2)));

  // Ridån: varje liana hänger i bågen, och dras åt sidan med ett band på mitten.
  const gron = ['#5d8f7c', '#79ad8f', '#4c7a72'].map((f) => new THREE.Color(f)), brun = new THREE.Color('#8f8f86'), ridan = new Strangar(vy, N + 1, R * 3, 6, (k, i, j) => (k === N ? ((i + j) % 4 ? gron[1] : gron[0]) : i > R * 2.6 ? brun : gron[(k + (j > 3 ? 1 : 0)) % 3]), { kant: 0.035 });
  vy.bitar.push({ g: ridan.g, z: z + 3, d: 8 });
  const blad: Plats[] = Array.from({ length: N * BLAD }, (_, i) => ({ x: 0, y: 0, z: 0, s: 0.85 + slump(i, 5) * 0.45, vaken: 0, farg: new THREE.Color(['#ffffff', '#d5f5d8', '#b8dcc8'][i % 3]) })), lov = new Klunga(vy, lys(tjocktlov(0.46, '#57b083', 0.2, 0.36).rotateX(P / 2 - 0.35), 0), blad, 0.022, { skugga: true });
  const punkter = Array.from({ length: R * 3 }, () => [0, 0, 0] as P3);
  let ritad = -1, o = lian.oppen, fart = 0;
  const rita = (t: number, bris: number) => {
    for (let k = 0; k < N; k++) {
      const u = (k / (N - 1)) * 2 - 1, sida = u < 0 || (u === 0 && k % 2) ? -1 : 1, a = Math.abs(u), x0 = u * 2.25, f = mjukt(klam(o * 1.35 - (1 - a) * 0.3)), x1 = sida * (1.55 + 0.72 * a), y0 = bage(x0) - 0.1, y1 = bage(x1) - 0.1, zz = z + (k % 2 ? 0.16 : -0.12);
      for (let i = 0; i < R * 3; i++) {
        const v = i / (R * 3 - 1), topp = y0 + (y1 - y0) * f, y = topp + (0.07 - topp) * v, band = Math.exp(-(((v - 0.62) / 0.16) ** 2)), sidan = sida * (2.32 + 0.1 * a), oppen = x1 + (sidan - x1) * Math.min(1, v * 1.7) + sida * 0.5 * (a - 0.5) * (1 - band) * v;
        const p = punkter[i];
        p[0] = x0 + 0.07 * Math.sin(v * 7 + k * 2) + (oppen - x0) * f + Math.sin(t * 1.5 + k * 0.8 + v * 2) * bris * v;
        p[1] = y;
        p[2] = zz + 0.09 * Math.sin(v * 6 + k) * (1 - f * 0.4) + f * (a - 0.5) * 0.35 + Math.sin(t * 1.1 + k) * bris * v * 0.7;
      }
      ridan.satt(k, punkter, (i) => 0.085 * (1 - 0.35 * (i / (R * 3))) * (0.85 + 0.3 * slump(k, 7)));
      for (let b = 0; b < BLAD; b++) {
        const p = punkter[Math.min(R * 3 - 2, 2 + Math.round(((b + slump(k, b) * 0.7) / BLAD) * (R * 3 - 4)))], q = blad[k * BLAD + b], h = b % 2 ? 1 : -1;
        Object.assign(q, { x: p[0] + h * 0.1, y: p[1], z: p[2] + 0.13, vrid: h * 0.5 + (slump(k, b + 3) - 0.5), rull: h * (0.5 + 0.3 * f) + Math.sin(t * 1.7 + k + b) * (0.06 + bris) });
      }
    }
  };
  // Lianen: från bågen, över grenen och ner till svampen. Hänger hunden i den gungar ändan med.
  const ande: P3 = [hx, lian.y, hz], lina = () => {
    const h = vy.v.hundar[vy.v.med('klibb')], hanger = h.fast === 'lianen';
    ande[0] += ((hanger ? hx + (h.x - hx) * 0.9 : hx) - ande[0]) * 0.35;
    ande[1] = lian.y;
    mjukVag([[1.5, bage(1.5) + 0.12, z + 0.15], [2.1, 4.35, z + 0.9], [2.75, 4.98, -18.3], [3.6, 5.34, -16.8], [hx - 0.06, 5.62, hz + 0.06], [hx + 0.16, 5.3, hz + 0.24], [hx + (ande[0] - hx) * 0.25, 4.9, hz + 0.16], [hx + (ande[0] - hx) * 0.7, (4.9 + ande[1]) / 2, hz + 0.05], [ande[0], ande[1] + 0.12, hz]], R * 3).forEach((p, i) => (punkter[i] = p));
    ridan.satt(N, punkter, () => 0.075);
  };
  vy.grepp.set('lianen', () => ({ p: [ande[0], ande[1] + 0.28, ande[2]], r: 0.1, ut: 0.42 }));
  vy.uppdatera.push((t, dt) => {
    const nara = Math.abs((vy.v.hundar[0].z + vy.v.hundar[1].z) / 2 - z) < 45;
    if (!nara && ritad >= 0) return lov.rita((vy.v.hundar[0].z + vy.v.hundar[1].z) / 2);
    // Ridån är tung: den släpar efter och svänger lite när den är framme.
    fart += ((lian.oppen - o) * 90 - fart * 9) * Math.min(dt, 0.03);
    o = klam(o + fart * Math.min(dt, 0.03), 0, 1.06);
    ritad = 1;
    rita(t, 0.02 + Math.min(0.12, Math.abs(fart) * 0.05));
    lina();
    ridan.klart();
    lov.rita((vy.v.hundar[0].z + vy.v.hundar[1].z) / 2);
  });
  return { plats: () => [ande[0], ande[1], ande[2] + 0.02] as const, lockar: () => !lian.klar && lian.tid < 0 && s.narLianen(vy.v.hundar[vy.v.med('klibb')]), tand: () => !lian.klar };
}
