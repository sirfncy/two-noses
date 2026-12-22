import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { SKOGEN } from '../varldar/bokskogen';
import { boll, hud, pa, slump } from './former';
import { sten } from './klippor';
import { bark, BARK, barkoga, boklov, fargaMed, LOV, MOSSA, nattstam, ormbunke, rotform, tvasidig, type G, type P3 } from './skogsform';
import type { Pensel } from './varldsvy';

/** Allt av trä och sten som hundarna klättrar på, kryper under och hoppar över. Rötterna är samma sort som på stammarna, men var och en har sin egen form. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mjuk = (t: number) => { const k = klam(t); return k * k * (3 - 2 * k); };

// ---------- Snåret ----------
/** Ett trassel av rötter som stänger vägen mellan x0 och x1. Högst ut mot kanten. */
export function snaret(z: number, x0: number, x1: number, n: number, { stort, smatt }: Pensel) {
  const v = x1 - x0, s = Math.sign(x0 + x1);
  for (let i = 0; i < v / 1.25; i++) { const x = x0 + 0.6 + i * 1.25, h = 1.05 + slump(n, i) * 0.35; stort(z, pa(boll(1, (_x, y) => (y > 0.55 ? MOSSA[1] : y > 0 ? MOSSA[0] : MOSSA[2]), 12), x, 0.6, z - 0.2, [0, i, 0], [1.05, h * 1.15, 0.7])); }
  for (let i = 0; i < v / 0.95; i++) {
    const a = x0 + 0.1 + i * 0.95 + slump(n, i + 9) * 0.4, b = klam(a + (slump(n, i + 3) < 0.5 ? -1 : 1) * (1.3 + slump(n, i + 5) * 1.9), x0 + 0.1, x1 + 1), h = 1.9 + slump(n, i + 7) * 0.95 + (s * a - 2.4) * 0.05, fram = 0.62 - slump(n, i + 11) * 0.7;
    stort(z, rotform([[a, -0.25, z + fram], [a + (b - a) * 0.08, h * 0.55, z + fram * 0.7], [a + (b - a) * 0.36, h * 0.97, z + fram * 0.2], [a + (b - a) * 0.72, h * 0.86, z - 0.15], [b, h * 0.3, z - 0.1], [b + (b - a) * 0.06, -0.25, z + 0.1]], (t) => (0.25 - 0.1 * t) * (0.8 + slump(n, i) * 0.5), { fro: n + i, mossa: 0.45, sken: (_x, y) => 0.3 * Math.exp(-y * 1.3) }));
  }
  // Tunna rötter som letar sig fram över marken framför.
  for (let i = 0; i < v / 1.7; i++) { const a = x0 + 0.8 + i * 1.7 + slump(n, i + 20) * 0.8, d = slump(n, i + 21) - 0.5; stort(z, rotform([[a, 0.5, z + 0.35], [a + d * 0.5, 0.2, z + 0.75], [a + d * 1.3, 0.07, z + 1.2], [a + d * 1.9, -0.12, z + 1.65]], (t) => 0.13 - 0.08 * t, { n: 8, sidor: 6, fro: n * 3 + i })); }
  for (let i = 0; i < v * 1.1; i++) { const x = x0 + slump(n, i + 30) * v, y = 1.5 + slump(n, i + 31) * 1.2; smatt(z, tvasidig(boklov(0.5 + slump(n, i + 32) * 0.3, LOV[i % 3], 0.2)).rotateX(0.7 + slump(n, i + 33) * 0.6).rotateY((slump(n, i + 34) - 0.5) * 2.4).translate(x, y, z + 0.35 + slump(n, i) * 0.3)); }
}

// ---------- Rötterna tvärs över ----------
/** Jätteroten i mossen: tre rötter som har tvinnat sig om varandra. Den översta böjer sig upp i ett valv där den lilla simmar in under. */
function jatteroten({ stort, smatt }: Pensel) {
  const { z, topp, hal } = SKOGEN.ROTEN, mitt = (hal[0] + hal[1]) / 2, valv = (x: number) => Math.exp(-(((x - mitt) / 1.05) ** 4));
  const xs = Array.from({ length: 27 }, (_, i) => -26 + i * 2), tata = [...xs.filter((x) => Math.abs(x - mitt) > 2.6), ...[-2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1].map((d) => mitt + d)].sort((a, b) => a - b);
  stort(z, rotform(tata.map((x): P3 => [x, topp - 0.56 + valv(x) * 0.98 + (Math.abs(x) > 14 ? 0.25 * Math.sin(x) : 0.04 * Math.sin(x * 1.3)), z + 0.2 * Math.sin(x * 0.55) + 0.08 * Math.sin(x * 1.7)]), (t) => (0.56 - 0.23 * valv(-26 + t * 52)) * (1 + 0.1 * Math.sin(t * 37)), { n: 120, sidor: 12, fro: 4, mossa: 0.5, platt: 1 }));
  for (const [x0, x1, fro] of [[-26, hal[0] - 0.15, 6], [hal[1] + 0.15, 26, 9]] as const) for (const k of [0, 1]) {
    const L = x1 - x0, slut = fro === 6 ? 1 : 0;
    stort(z, rotform(Array.from({ length: 13 }, (_, i): P3 => { const t = i / 12, vid = slut ? 1 - t : t; return [x0 + L * t, (k ? -0.75 : 0.05) - 1.1 * Math.exp(-vid * L * 0.9) + 0.16 * Math.sin(t * L * 0.9 + k * 2), z + (k ? -0.12 : 0.22) + 0.16 * Math.cos(t * L * 0.8 + k * 3)]; }), () => (k ? 0.62 : 0.5), { n: 60, sidor: 9, fro: fro + k, mossa: 0.55 }));
  }
  // Rottrådar som hänger ner i vattnet på framsidan.
  for (let i = 0; i < 9; i++) { const x = -13 + i * 3.1 + slump(i, 3) * 1.9; if (Math.abs(x - mitt) < 1.5) continue; stort(z, rotform([[x, 0.75, z + 0.42], [x + 0.1, 0.1, z + 0.78], [x + (slump(i) - 0.5) * 0.7, -0.7, z + 0.95], [x + (slump(i) - 0.5), -1.4, z + 1.05]], (t) => 0.12 - 0.06 * t, { n: 8, sidor: 6, fro: i, mossa: 0.4 })); }
  // Mossan där den stora landar.
  for (const [x, s] of [[2, 1], [5.5, 0.7], [-7, 0.8], [10.4, 0.9]] as const) smatt(z, pa(boll(0.6 * s, (_x, y) => (y > 0.3 ? '#8fd0ae' : MOSSA[1]), 14), x, topp - 0.17, z, [0, x, 0], [1.6, 0.34, 0.95]));
}

/** De låga rötterna tvärs över vägen: ett valv för varje tunnel. */
function lagrotter({ stort, smatt }: Pensel) {
  SKOGEN.ROTTER.forEach(({ z, x0, x1, hal }, nr) => {
    const valv = (x: number) => hal.reduce((s, h) => Math.max(s, Math.exp(-(((x - h) / 0.78) ** 4))), 0), n = Math.round((x1 - x0 + 5) * 3.2), L = x1 - x0 + 5.4, bort = (x: number) => mjuk((x - x1 + 0.9) / 1.6);
    const vag = Array.from({ length: n }, (_, i): P3 => { const x = x0 - 4 + (i / (n - 1)) * L; return [x, 0.5 + valv(x) * 0.56 - bort(x) * 0.95 + 0.05 * Math.sin(x * 1.9), z + 0.13 * Math.sin(x * 0.8 + nr * 2) + bort(x) * 0.5]; });
    stort(z, rotform(vag, (t) => { const x = x0 - 4 + t * L; return 0.52 - 0.25 * valv(x) - 0.2 * bort(x); }, { n: n * 2, sidor: 10, fro: nr * 5 + 2, mossa: 0.46, sken: (_x, y) => 0.22 * Math.exp(-Math.max(0, y) * 2) }));
    // Valvens ben är grenar av samma rot som går ner i marken.
    for (const h of hal) for (const s of [-1, 1]) stort(z, rotform([[h + s * 0.55, 0.98, z], [h + s * 0.82, 0.7, z + 0.12], [h + s * 0.95, 0.3, z + 0.34], [h + s * 1.12, -0.16, z + 0.62]], (t) => 0.23 - 0.08 * t, { n: 8, sidor: 7, fro: h + s }), rotform([[h + s * 0.6, 0.95, z - 0.1], [h + s * 0.86, 0.6, z - 0.25], [h + s * 0.98, -0.16, z - 0.5]], (t) => 0.2 - 0.07 * t, { n: 6, sidor: 6, fro: h - s }));
    for (let i = 0; i < n / 4; i++) { const x = x0 + 0.5 + slump(nr, i) * (x1 - x0 - 1.4); if (valv(x) > 0.05) continue; smatt(z, pa(boll(0.3 + slump(i, nr) * 0.2, (_x, y) => (y > 0.12 ? MOSSA[1] : MOSSA[0]), 11), x, 0.94, z, [0, i, 0], [1.5, 0.36, 1])); if (i % 2) smatt(z, tvasidig(ormbunke(0.5, i + nr, 5)).translate(x + 0.4, 0.9, z)); }
  });
}

// ---------- Stammarna man klättrar på ----------
/** Rotbågen: en gren tjock som en stam som växer längs klyftan, med rötter som hänger ner i marken. */
function rotbagen({ stort, smatt }: Pensel) {
  const { STAM2: { grepp }, BEN, DAMM: { z1, z2 } } = SKOGEN, bak = 0.98, [tx, tz] = [-8.9, -159.7];
  stort(tz, ...nattstam(14, 1.28, 41, { fin: 1.3, ljus: 0.8, rotter: 7, luta: 0.3 }).map((g) => g.translate(tx, 0, tz)), ...barkoga(tx - 0.5, 4.4, tz + 1, 0.24));
  // Själva grenen: ut ur stammen, i en mjuk våg till höger, och upp bland kronorna.
  const vag: P3[] = [[tx, 1.4, tz - 0.4], [tx + 0.7, 2.5, tz + 0.15], ...grepp.slice(2).map(([x, y, z], i): P3 => [x, y + 0.05 + (i % 2 ? 0.08 : -0.02), z - bak]), [12.6, 5.5, -160.1], [16.5, 7.2, -161]];
  stort(tz, rotform(vag, (t) => 0.8 - 0.3 * t, { n: 54, sidor: 12, fro: 12, mossa: 0.4, ton: BARK }));
  for (const [i, x] of BEN.entries()) {
    const y = 4.45 + (i % 2) * 0.2, zm = (z1 + z2) / 2;
    // En pelare som delar sig i fyra ben. Mellan dem är det lagom högt för den lilla.
    stort(tz, rotform([[x + 0.1, y, z1 - 1.1], [x - 0.08, 3.4, zm + 0.5], [x + 0.05, 2.3, zm + 0.2], [x, 1.5, zm]], (t) => 0.36 - 0.06 * t, { fro: i * 7, n: 12, mossa: 0.4 }));
    for (const [k, [dx, dz]] of ([[-0.24, 1.65], [0.26, 1.5], [0.2, -1.6], [-0.22, -1.5]] as const).entries()) stort(tz, rotform([[x, 1.9, zm + dz * 0.1], [x + dx * 0.5, 1.32, zm + dz * 0.42], [x + dx, 0.75, zm + dz * 0.82], [x + dx * 1.3, -0.2, zm + dz * 1.02]], (t) => 0.23 - 0.09 * t, { n: 10, sidor: 7, fro: i * 5 + k, mossa: 0.5, sken: (_x, yy) => 0.3 * Math.exp(-yy * 1.6) }));
    // En ribba på tvären, precis för lågt för den stora.
    stort(tz, rotform([[x - 0.1, 1.25, z1 - 0.1], [x + 0.05, 1.12, zm + 0.9], [x, 1.18, zm], [x + 0.05, 1.1, zm - 0.9], [x - 0.05, 1.2, z2 + 0.1]], () => 0.13, { n: 12, sidor: 7, fro: i + 30 }));
  }
  for (const [x, l] of [[-5.6, 1.2], [-1.6, 0.9], [2.4, 1.4], [4.4, 0.8], [8.2, 1.1]] as const) stort(tz, rotform([[x, 4.2, z1 - 0.9], [x + 0.1, 4.2 - l * 0.5, z1 - 0.75], [x - 0.05, 4.2 - l, z1 - 0.8]], (t) => 0.09 - 0.06 * t, { n: 7, sidor: 5, fro: x }));
  for (const [x, y] of [[-3, 5.05], [0.8, 5.35], [5, 5.25], [8.4, 5.3]] as const) { smatt(tz, pa(boll(0.42, (_x, yy) => (yy > 0.18 ? '#8fd0ae' : MOSSA[1]), 11), x, y, z1 - 1.05, [0, x, 0], [1.7, 0.4, 1])); smatt(tz, tvasidig(ormbunke(0.6, x * 3 + 20, 5)).translate(x + 0.3, y + 0.05, z1 - 1.1)); }
}
/** Stammen med bärnsten i barken, vid den första klyftan. */
function klatterstam({ stort }: Pensel) {
  const x = SKOGEN.STAM1.grepp[0][0] + 0.2, z = -118.4;
  stort(z, ...nattstam(14, 0.92, 33, { fin: 1.3, ljus: 0.8, rotter: 6, luta: 0.12 }).map((g) => g.translate(x, 0, z)), ...barkoga(x + 0.45, 3.1, z + 0.78, 0.17));
}

/** Den ihåliga boken: en jättestam som har brutits av. Den lilla går in genom hålet i roten, och ljuset syns i hackspetthålen. */
export const BOKENS = { topp: 6.75, inre: 1.62 } as const;
/** Bokens yta: avståndet från mitten åt hållet a på höjden y. */
export const bokradie = (y: number, a: number) => (2.62 - 0.115 * y) * (1 + 0.03 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 5 + y * 0.6)) + 0.75 * Math.exp(-Math.max(0, y) * 1.7) * (0.55 + 0.45 * Math.cos(a * 6 + 0.4));
function hansbok({ stort, smatt }: Pensel) {
  const { BOKEN: { x, mitt: [, zm] } } = SKOGEN, dorr = 0.33, V = 60, B = 10, { inre } = BOKENS, vinkel = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const kron = (a: number) => BOKENS.topp - 0.62 * Math.cos(a) + 0.22 * Math.sin(a * 4 + 1) + 0.5 * Math.max(0, Math.sin(a * 5 + 0.6)) ** 5, valv = (a: number) => 0.55 + 0.62 * Math.sqrt(Math.max(0, 1 - (a / dorr) ** 2));
  const steg: [number, number][] = [...Array.from({ length: V + 1 }, (_, i): [number, number] => [dorr + (i / V) * 2 * (P - dorr), -0.14]), ...Array.from({ length: B + 1 }, (_, i): [number, number] => { const a = -dorr + (i / B) * 2 * dorr; return [a, valv(a)]; })];
  const punkt = (r: number, a: number, y: number): P3 => [x + Math.sin(a) * r, y, zm + Math.cos(a) * r];
  stort(zm, fargaMed(hud(steg.map(([a0, y0]) => {
    const a = vinkel(a0), h = kron(a), ut = Array.from({ length: 15 }, (_, k) => { const y = y0 + (h - y0) * (k / 14) ** 1.25; return punkt(bokradie(y, a), a, y); });
    return [...ut, punkt(bokradie(h, a) - 0.13, a, h + 0.06), punkt(inre + 0.12, a, h - 0.02), punkt(inre, a, h - 0.5), punkt(inre, a, 3), punkt(inre - 0.05, a, y0)];
  }), true), (px, y, pz, _nx, ny) => {
    const dx = px - x, dz = pz - zm, a = Math.atan2(dx, dz), r = Math.hypot(dx, dz);
    if (y > kron(a) - 0.1) return r > bokradie(y, a) - 0.12 ? '#8b9aa0' : '#e9d7b4';
    if (r < inre + 0.1) return y < 1 ? '#7d6a5c' : '#a98f74';
    return bark(px, y, pz, ny, 21, BARK, klam(0.62 - y * 0.2, 0.12), 0.35 * Math.exp(-y * 0.8));
  }));
  for (const [k, a0] of [0.72, 1.3, 1.95, 2.7, 3.5, 4.3, 4.95, 5.6].entries()) { const l = 1.5 + slump(k, 5) * 1.2, v = (slump(k, 6) - 0.5) * 0.7; stort(zm, rotform([[2.3, 0.95], [2.9, 0.5], [2.9 + l * 0.5, 0.16], [2.9 + l, -0.22]].map(([r, y], i): P3 => { const a = a0 + v * (i / 3) ** 2; return punkt(r, a, y); }), (t) => 0.46 - 0.34 * t, { n: 10, fro: k + 50, mossa: 0.5, sken: 0.15 })); }
  // Blå blommor runt hålet, för in kommer bara den blå hunden.
  for (let i = 1; i < 12; i++) { const u = i / 12, a = -dorr * 1.32 + u * dorr * 2.64, y = 0.3 + 1.03 * Math.sin(u * P) ** 0.75, r = bokradie(y, a) + 0.03; blomma(smatt, zm, ...punkt(r, a, y), 0.12 + (i % 3) * 0.02, i, a); }
  // Tickor som trappsteg upp längs barken, fast för små för en tass.
  for (const [a, y, r] of [[0.62, 2.1, 0.32], [0.8, 2.75, 0.24], [0.52, 3.4, 0.27], [0.95, 4.6, 0.2]] as const) stort(zm, pa(boll(r, (_x, q) => (q > 0.02 ? '#d9b48c' : '#fff1d8'), 13), ...punkt(bokradie(y, a), a, y), [0, a, 0], [1.3, 0.4, 1]));
  smatt(zm, ...[2.4, 3.6, 4.4].map((a, i) => tvasidig(ormbunke(0.9, i + 60, 6)).translate(...punkt(1.9, a, kron(a) - 0.1))));
}
const BLA = ['#5aa9f0', '#2f8fe0', '#8cc4ff'];
/** En liten blå blomma mot en vägg som är vänd åt hållet a. */
function blomma(smatt: Pensel['smatt'], z0: number, x: number, y: number, z: number, r: number, n: number, a: number) {
  const g = [...Array.from({ length: 5 }, (_, k) => { const v = (k / 5) * 2 * P + n; return pa(boll(r * 0.6, BLA[n % 3], 6), Math.cos(v) * r * 0.75, Math.sin(v) * r * 0.75, 0, [0, 0, v], [1.1, 0.8, 0.45]); }), pa(boll(r * 0.4, '#ffe06a', 6), 0, 0, r * 0.3)];
  smatt(z0, ...g.map((q) => q.rotateY(a).translate(x, y, z)));
}
/** Korgen av rötter: de växer upp ur marken i en ring och böjer sig ihop där lyktan hänger. In kommer man bara på framsidan. */
function rotkorgen({ stort, smatt }: Pensel) {
  const { HIDET: { x, z } } = SKOGEN, zm = z + 1.8 - 2.05, N = 17;
  for (let i = 0; i < N; i++) {
    const a = 0.42 + (i / (N - 1)) * (2 * P - 0.84), v = (slump(i, 40) - 0.5) * 0.5, h = 2.35 + slump(i, 41) * 0.3, kant = i === 0 || i === N - 1;
    stort(zm, rotform([[2.75, -0.2], [2.28, 0.3], [2.16, 1], [1.95, 1.7], [1.25, h], [0.5, h + 0.22]].map(([r, y], k): P3 => { const w = a + v * (k / 5) ** 2 * (kant ? 0.3 : 1); return [x + Math.sin(w) * r, y, zm + Math.cos(w) * r]; }), (t) => (kant ? 0.27 : 0.22) * (1 - 0.62 * t), { fro: i + 70, mossa: 0.5, sken: (_x, y) => 0.25 * Math.exp(-y) }));
  }
  // En rot som binder ihop dem, som på en korg, och valvet över hålet.
  for (const [y, r, n] of [[0.75, 2.24, 3], [1.5, 2.08, 5]] as const) stort(zm, rotform(Array.from({ length: 22 }, (_, i): P3 => { const a = 0.4 + (i / 21) * (2 * P - 0.8); return [x + Math.sin(a) * (r + 0.1 * Math.sin(a * 9)), y + 0.12 * Math.sin(a * 4 + n), zm + Math.cos(a) * (r + 0.1 * Math.sin(a * 9))]; }), () => 0.11, { n: 60, sidor: 6, fro: n + 90 }));
  stort(zm, rotform([[x - 0.98, 0.5, zm + 2.12], [x - 0.6, 1.16, zm + 2.2], [x, 1.42, zm + 2.22], [x + 0.6, 1.16, zm + 2.2], [x + 0.98, 0.5, zm + 2.12]], () => 0.15, { n: 16, fro: 99 }));
  for (let i = 1; i < 11; i++) { const u = i / 11, a = -0.46 + u * 0.92; blomma(smatt, zm, x + Math.sin(a) * 2.3 * 1.05, 0.42 + 0.98 * Math.sin(u * P) ** 0.8, zm + 2.34, 0.11 + (i % 3) * 0.02, i, a * 0.6); }
  for (let i = 0; i < 9; i++) { const a = 0.8 + i * 0.62; smatt(zm, tvasidig(boklov(0.55, LOV[i % 3], 0.2)).rotateX(0.9).rotateY(a).translate(x + Math.sin(a) * 1.7, 2.1, zm + Math.cos(a) * 1.7)); }
}

/** Rotvältan: ett träd som har blåst omkull. Rötterna står upp som en vägg och har vuxit runt en liten ficka, med en öppning åt sidan. */
function rotvaltan({ stort, smatt }: Pensel) {
  const { FICKAN: { x, z, dorr } } = SKOGEN, bak = z - 2.7;
  // Rotplattan bakom, full av jord, och stammen som ligger ut i mörkret.
  stort(z, pa(boll(1, (px, y, pz) => (brus(px * 5, y * 5, pz * 5) > 0.55 ? '#7a6a63' : '#5b4f50'), 20), x - 0.9, 1.25, bak - 0.3, [0, 0.1, 0], [3.6, 1.75, 0.62]));
  for (let i = 0; i < 15; i++) {
    const a = -0.35 + (i / 14) * (P + 0.7), r = 1.5 + slump(i, 50) * 0.5, l = 2.6 + slump(i, 51) * 1.1, cx = x - 0.9, cy = 1.1, b = (slump(i, 52) - 0.5) * 0.7;
    stort(z, rotform([[cx + Math.cos(a) * 0.8, cy + Math.sin(a) * 0.5, bak + 0.1], [cx + Math.cos(a) * r * 1.35, cy + Math.sin(a) * r * 0.66, bak + 0.35], [cx + Math.cos(a + b * 0.5) * l * 1.2, cy + Math.sin(a + b * 0.5) * l * 0.62, bak + 0.45 + slump(i, 53) * 0.5], [cx + Math.cos(a + b) * l * 1.42, Math.max(-0.2, cy + Math.sin(a + b) * l * 0.7), bak + 0.6 + slump(i, 54)]], (t) => 0.3 - 0.22 * t, { fro: i + 110, mossa: 0.35 }));
  }
  // Långa rötter fram och runt fickan.
  const runt: P3[][] = [
    [[-14.6, 0.5, z + 2.9], [-12.6, 1.55, z + 2.75], [-10.2, 1.9, z + 2.7], [-8, 1.6, z + 2.65], [-6.9, 0.9, z + 2.2], [-6.7, -0.2, z + 1.6]],
    [[-14.4, 1.5, z + 2.5], [-11.4, 0.75, z + 2.9], [-8.8, 1.05, z + 2.95], [-7.1, 1.7, z + 2.3], [-6.75, 1.6, z + 1.2], [-6.8, 1.35, z + 0.4], [-6.75, 1.45, z - 0.6], [-6.9, 1.1, z - 1.6], [-7.3, 0.2, z - 2.4], [-7.6, -0.3, z - 2.8]],
    [[-13.6, -0.2, z + 3.2], [-12.4, 1.1, z + 2.9], [-9.8, 1.35, z + 2.6], [-8.2, 0.55, z + 3], [-7.4, -0.2, z + 3.3]],
    [[-9.4, -0.2, z + 3.3], [-8.3, 1.0, z + 2.85], [-7.2, 1.25, z + 2], [-6.6, 0.45, z + 1.25], [-6.5, -0.2, z + 0.95]],
    [[-7.4, 1.9, z - 2.6], [-6.8, 1.75, z - 1.8], [-6.6, 0.8, z - 1.1], [-6.5, -0.2, z - 0.85]],
  ];
  runt.forEach((p, i) => stort(z, rotform(p, (t) => 0.34 - 0.13 * Math.abs(t - 0.4), { n: 22, sidor: 9, fro: i + 140, mossa: 0.48, sken: (_x, y) => 0.25 * Math.exp(-Math.max(0, y) * 1.2) })));
  // Mossa och ormbunkar tätar mellan rötterna.
  for (let i = 0; i < 9; i++) { const px = -13.7 + i * 0.86; stort(z, pa(boll(0.75, (_x, y) => (y > 0.35 ? MOSSA[1] : MOSSA[i % 2 ? 0 : 2]), 11), px, 0.42, z + 2.72, [0, i, 0], [1, 1.25, 0.72])); }
  for (const [px, pz] of [[-6.95, z + 1.75], [-7.05, z - 1.75]] as const) stort(z, pa(boll(0.62, (_x, y) => (y > 0.3 ? MOSSA[1] : MOSSA[0]), 11), px, 0.4, pz, [0, 1, 0], [0.8, 1.35, 1]));
  for (let i = 1; i < 10; i++) { const u = i / 10; blomma(smatt, z, dorr + 0.42, 0.35 + 0.95 * Math.sin(u * P) ** 0.8, z + 1.02 - u * 2.04, 0.11 + (i % 3) * 0.02, i, P / 2 - 0.35); }
  for (let i = 0; i < 6; i++) smatt(z, tvasidig(ormbunke(0.7 + slump(i, 60) * 0.4, i + 170, 6)).translate(-13.4 + i * 1.15, 1.2 + slump(i, 61) * 0.4, z + 2.9));
}

// ---------- Stenarna ----------
const varv = <T>(n: number, f: (a: number) => T) => Array.from({ length: n }, (_, i) => f(-(i / n) * 2 * P));
/** Ett flyttblock med mossa på ryggen och plan ovansida. b och d är måtten i marken. */
export function flyttblock(b: number, d: number, topp: number, n: number, ton = '#8d9aa6'): G {
  const c = new THREE.Color(), rund = (a: number) => ((Math.abs(Math.cos(a)) / (b / 2 + 0.12)) ** 3 + (Math.abs(Math.sin(a)) / (d / 2 + 0.12)) ** 3) ** (-1 / 3);
  const ut = (a: number, y: number, k: number): P3 => { const r = rund(a) * k * (1 + 0.05 * Math.sin(a * 3 + n + y * 0.7) + 0.03 * Math.sin(a * 5 + n * 2 - y)), knol = 1 + (brus(Math.cos(a) * 2 + n, y * 1.1, Math.sin(a) * 2) - 0.5) * 0.16 * (y < topp - 0.1 ? 1 : 0.3); return [Math.cos(a) * r * knol, y, Math.sin(a) * r * knol]; };
  return fargaMed(hud(varv(44, (a) => [ut(a, -0.15, 1.02), ut(a, topp * 0.14, 1.05), ut(a, topp * 0.34, 1.04), ut(a, topp * 0.55, 1.07), ut(a, topp * 0.74, 1.03), ut(a, topp * 0.88, 0.99), ut(a, topp * 0.96, 0.92), ut(a, topp, 0.8), ut(a, topp + 0.015, 0.45), [0, topp + 0.02, 0] as P3])), (x, y, z, _nx, ny) => {
    const f = brus(x * 1.3 + n, y * 1.9, z * 1.3), m = brus(x * 1.6 + 7, y * 0.8, z * 1.6 + n), sprick = Math.abs(brus(x * 0.7 + n, y * 0.8 + 3, z * 0.7) - 0.5) < 0.014;
    if (y > topp - 0.2 - Math.max(0, m - 0.35) * topp * 0.75 || ny > 0.75) return c.set(f > 0.55 ? '#7cc4a2' : f < 0.38 ? MOSSA[0] : MOSSA[1]);
    return c.set(ton).multiplyScalar(sprick ? 0.66 : f > 0.6 ? 1.12 : f < 0.4 ? 0.84 : 1);
  });
}
/** Hällen med lyktan ovanför: den stora hoppar upp, den lilla når inte. */
function hallen({ stort, smatt }: Pensel) {
  const { x, z, topp, b } = SKOGEN.HALL;
  stort(z, flyttblock(b - 0.1, b - 0.3, topp, 3).translate(x, 0, z), pa(sten(0.55, 5, '#8d9aa6'), x - 2.2, 0.16, z + 1.1, [0, 1, 0], [1.2, 0.8, 1]), pa(sten(0.34, 6, '#7f8d9b'), x - 1.6, 0.08, z + 1.75, [0, 2, 0], [1.2, 0.8, 1]));
  for (let i = 0; i < 7; i++) { const a = 0.4 + i * 0.42; smatt(z, tvasidig(ormbunke(0.6 + slump(i, 70) * 0.3, i + 180, 5)).translate(x + Math.cos(a) * 2, 0, z + Math.sin(a) * 1.95)); }
}
/** Klippan runt grottan: tre block som lutar sig mot varandra, med en håla bakom vattnet. */
function klippan({ stort, smatt }: Pensel) {
  const { fall: { x, z } } = SKOGEN;
  stort(z, flyttblock(2.5, 5.3, 4, 11).translate(x - 2.55, 0, z - 2.75), flyttblock(2.2, 5.2, 3.75, 14, '#8494a2').translate(x + 2.36, 0, z - 2.75), flyttblock(5.4, 2, 4.4, 17, '#7e8d9b').translate(x, 0, z - 4.75));
  // Taket är en platt häll som sticker ut, och där rinner bäcken fram.
  stort(z, flyttblock(5.6, 4.4, 1.05, 21, '#97a5b0').translate(x, 3.05, z - 2.3));
  // Golvet i hålan glittrar svagt.
  for (let i = 0; i < 6; i++) stort(z, pa(sten(0.2 + slump(i, 80) * 0.22, i + 8, i % 2 ? '#8fa3b2' : '#7a8b9b'), x + (i % 2 ? 1.12 : -1.12) + (slump(i, 81) - 0.5) * 0.2, 0.08, z - 0.6 - i * 0.42, [0, i, 0], [1.2, 0.8, 1]));
  for (const [px, pz, r] of [[-3.4, 0.7, 0.5], [-2.2, 0.75, 0.34], [2.3, 0.6, 0.42], [3.3, 0.1, 0.55]] as const) stort(z, pa(sten(r, px + 9, '#8d9aa6'), x + px, r * 0.25, z + pz, [0, px, 0], [1.3, 0.8, 1]));
  for (let i = 0; i < 12; i++) { const px = -2.9 + i * 0.53 + slump(i, 82) * 0.2; if (Math.abs(px) < 1.2) continue; smatt(z, tvasidig(ormbunke(0.6 + slump(i, 83) * 0.4, i + 190, 6)).translate(x + px, 3.95 + slump(i, 84) * 0.1, z - 0.4 - slump(i, 85) * 1.4)); }
}
/** En bok som har fallit mot en annan. Översidan följer trappstegen i reglerna, så att tassarna står på barken. */
function rampen({ stort, smatt }: Pensel) {
  const { fran: [x0, z0], till: [x1, z1], topp } = SKOGEN.RAMP, dx = x1 - x0, dz = z1 - z0, vid = (t: number, ned: number): P3 => [x0 + dx * t, topp * t + 0.12 - ned, z0 + dz * t], r = 0.62;
  stort(z0, rotform([vid(-0.14, 0.5), vid(0.05, r - 0.02), vid(0.3, r), vid(0.6, r), vid(1, r), vid(1.35, r + 0.05), vid(1.8, r + 0.1), vid(2.4, r)], (t) => r * (0.94 - 0.16 * t), { n: 34, sidor: 14, fro: 200, ton: BARK, mossa: 0.42 }));
  // Rötterna i ändan, och en stam som den lutar sig mot.
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * P, v = Math.atan2(dx, dz); stort(z0, rotform([[0, 0], [0.7, 0.4], [1.2, 0.9]].map(([d, u], k): P3 => [x0 - Math.sin(v) * (0.35 + u * 0.6) + Math.cos(v) * Math.cos(a) * d * 0.7, 0.05 + Math.max(-0.15, Math.sin(a) * d * 0.75 + 0.1) - k * 0.02, z0 - Math.cos(v) * (0.35 + u * 0.6) - Math.sin(v) * Math.cos(a) * d * 0.7]), (t) => 0.24 - 0.17 * t, { n: 7, sidor: 6, fro: 210 + i })); }
  for (const [t, s, k] of [[0.35, 1, 0.3], [0.52, 1, 0.24], [0.7, 1, 0.28], [0.44, -1, 0.26]] as const) { const [px, py, pz] = vid(t, r * 0.95), l = Math.hypot(dx, dz); stort(z0, pa(boll(k, (_x, q) => (q > 0.02 ? '#d9b48c' : '#fff1d8'), 12), px - (dz / l) * s * -r * 0.98, py, pz + (dx / l) * s * r * 0.98, [0, Math.atan2(dx, dz), 0], [1.1, 0.42, 1.2])); }
  for (let i = 0; i < 8; i++) { const [px, py, pz] = vid(0.1 + i * 0.115, 0); smatt(z0, pa(boll(0.34, (_x, y) => (y > 0.12 ? '#7cc4a2' : MOSSA[1]), 10), px + (slump(i, 90) - 0.5) * 0.4, py - 0.12, pz + (slump(i, 91) - 0.5) * 0.3, [0, i, 0], [1.5, 0.4, 1.1])); }
}

/** Allt som står still. */
export function rotterna(pensel: Pensel) {
  for (const s of [-1, 1]) snaret(SKOGEN.PORT.z, s < 0 ? -15 : 2.75, s < 0 ? -2.75 : 15, 3 + s, pensel);
  jatteroten(pensel);
  lagrotter(pensel);
  rotbagen(pensel);
  klatterstam(pensel);
  hansbok(pensel);
  rotkorgen(pensel);
  rotvaltan(pensel);
  hallen(pensel);
  klippan(pensel);
  rampen(pensel);
}
