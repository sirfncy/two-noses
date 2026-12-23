import * as THREE from 'three';
import { boll, brada, cyl, farga, ihop, kantad, kontur, malat, pa, piller, ring, ror, sak, slump, stra, svarv, glsl, tiden, utanSkugga, vattenmaterial } from '../former';
import { appeltrad } from '../bondgard';
import { byggTraktor } from '../fordon';
import { far } from '../gardsdjur';
import { klam, mjuk, type P3 } from '../kameravag';
import { VEMFARG } from '../ringar';
import { lovtuva } from '../skog';
import { svampform } from '../svampar';
import { kloss, P, type G } from './form';
import { polkapinne, virvel } from '../fabriksform';
import { fabriksform, gondolform, PIPAN, ubatsform } from './riktiga';
import { iEnForm } from './vaskan';

/**
 * Platserna ur spelet i vanlig storlek, i den ordning man passerar dem på väg hem: staden, fjället, godisfabriken, havet, bokskogen, åkern och till sist huset.
 * De ligger bakom vägen, som går längs x. Bilen kör åt −x. Måtten är människornas.
 */
const { sin, cos, max, min, abs, exp, hypot, floor } = Math;
/** Var varje plats har sin mitt längs vägen. */
export const PLATS = { stad: 14, fjall: -26, fabrik: -54, hav: -84, skog: -112, aker: -139, hemma: -168 } as const;
/** Dörren till hallen, från utsidan: mitten på tröskeln, och det runda fönstret som kameran åker in genom. */
export const HEMDORR: P3 = [PLATS.hemma, 0.3, -11.6];
export const RUTAN: P3 = [HEMDORR[0], HEMDORR[1] + 3.65, HEMDORR[2] + 0.1];
export const VAGBREDD = 3.7;

const rad = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
const c = new THREE.Color(), c2 = new THREE.Color();
/** En liten tulpan med ett blad. */
const tulpan = (h: number, f: string): G[] => [pa(cyl(0.045, 0.055, h, '#5a9a4c', 5), 0, h / 2, 0), pa(svarv([[0.03, 0], [0.21, 0.12], [0.24, 0.3], [0.15, 0.5], [0.02, 0.4]], f, 8), 0, h - 0.04, 0), pa(boll(0.2, '#6fae5c', 6), 0.14, h * 0.36, 0, [0, 0, -0.45], [0.35, 1.5, 0.7])];
/** Där en plats övergår i nästa, och hur mjukt. */
const GRANS = [-6, -40, -69, -98.5, -125, -152];
/** Hur mycket varje plats bestämmer över marken vid x. */
function vikter(x: number, z: number): number[] {
  const u = x + 3.2 * sin(z * 0.17 + 1) + 1.6 * sin(z * 0.41), s = GRANS.map((g) => mjuk(-u, -g - 3.2, -g + 3.2));
  return [1 - s[0], ...GRANS.map((_, i) => s[i] - (s[i + 1] ?? 0))];
}
/** Markens höjd: platt vid vägen, kullar längre in, och vid havet sluttar den ner i vattnet. */
export function markhojd(x: number, z: number): number {
  // Kullarna reser sig mjukt bortåt, men aldrig intill havet: där ska horisonten synas.
  const v = vikter(x, z), bort = max(0, -z - 7.5), kulle = mjuk(bort, 5, 46) * mjuk(abs(x - PLATS.hav), 17, 46);
  const bas = (3.2 + 2.4 * sin(x * 0.11 + 0.6) + 1.6 * sin(x * 0.23 + z * 0.09)) * kulle + 0.16 * sin(x * 0.7) * cos(z * 0.6) * mjuk(bort, 0, 3);
  // Gräskanten framför vägen är lite högre, så att man ser den fara förbi.
  const fram = 0.34 * mjuk(z, 5, 9);
  return bas * (1 - v[3]) + fram - v[3] * 3.4 * mjuk(-z, 7.6, 12.5) + v[1] * kulle * 2.5;
}
const MARK: [string, string, string][] = [
  ['#b7a7cf', '#c5b6d8', '#a894c4'], ['#f1f3ff', '#dfe5fb', '#ffffff'], ['#ffd3de', '#ffe3e6', '#f9bccd'], ['#f7dcae', '#ffe9c4', '#eecb95'], ['#4f9a86', '#66b391', '#3f8577'], ['#ecbd5c', '#d9a044', '#f4cf78'], ['#86b957', '#9bcb62', '#74a84e'],
];
function marken(): THREE.Mesh {
  const X0 = 62, X1 = -214, NX = 150, zs = [15, 11, 8.6, 6.6, 5, 3.9, ...rad(34, (i) => 2 - i * 1.25 - (i / 33) ** 2 * 52)], p: number[] = [], f: number[] = [], index: number[] = [], n = zs.length;
  for (let i = 0; i <= NX; i++) for (let k = 0; k < n; k++) {
    const x = X0 + ((X1 - X0) * i) / NX, z = zs[k], v = vikter(x, z), brus = 0.5 + 0.5 * sin(x * 0.31 + sin(z * 0.27) * 2.2) * cos(z * 0.36 + x * 0.12);
    p.push(x, markhojd(x, z), z);
    c.setRGB(0, 0, 0);
    v.forEach((w, q) => {
      if (w <= 0) return;
      // Åkern är plöjd i ränder som följer kullen.
      const r = q === 5 ? +(sin(z * 1.5 + x * 0.18 + 0.8 * sin(x * 0.13)) > 0) : brus;
      c2.set(MARK[q][0]).lerp(new THREE.Color(MARK[q][r > 0.55 ? 1 : 2]), r > 0.55 ? min(1, (r - 0.55) * 4) : min(1, (0.55 - r) * 1.6));
      c.r += c2.r * w; c.g += c2.g * w; c.b += c2.b * w;
    });
    f.push(c.r, c.g, c.b);
    if (i < NX && k < n - 1) { const a = i * n + k; index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(f, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, malat);
  m.receiveShadow = true;
  return m;
}
/** Vägen är samma ljusa stig som hundarna har följt hela resan, med två hjulspår i. */
function vagen(): G[] {
  const band = (z0: number, z1: number, y: number, f: string[], fro: number): G => {
    const g = new THREE.PlaneGeometry(276, 1, 138, 1).rotateX(-P / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) - 76, s = p.getZ(i) > 0; p.setXYZ(i, x, y, (s ? z1 : z0) + 0.16 * sin(x * 0.9 + fro + (s ? 2 : 0)) + 0.1 * sin(x * 2.1 + fro)); }
    return farga(g, (x) => f[floor(abs(sin(x * 0.7 + fro)) * f.length) % f.length]) as G;
  };
  return [band(-VAGBREDD, VAGBREDD, 0.035, ['#f0dcb4', '#f6e6c4'], 1), band(1.05, 2.35, 0.05, ['#dfc394', '#d8ba8a'], 3), band(-2.35, -1.05, 0.05, ['#dfc394', '#d8ba8a'], 5)];
}

// ---------- Det som växer ----------
const LOV = { gron: ['#5a9a45', '#83bd52', '#b2dc6c'], rosa: ['#e58fb0', '#f7b4cc', '#ffd7e2'], skog: ['#2a7f94', '#43a9a4', '#83dcb4'], varm: ['#c98a3c', '#eaae4c', '#ffd27a'] } as const;
/** Ett träd: en liten böjd stam och en krona av tuvor. */
const trad = (h: number, r: number, n: number, lov: readonly string[], stam = '#7f6250'): G[] => [
  ror([[0, -0.3, 0], [0.12 * r, h * 0.35, 0], [-0.06 * r, h * 0.75, 0], [0, h, 0]], r * 0.15, stam, 5, 7),
  ...([[0, 0.45, 0, 1], [0.72, -0.05, 0.25, 0.72], [-0.74, 0.02, 0.1, 0.76], [0.1, 0.05, 0.66, 0.66]] as const).map(([x, y, z, q], i) => pa(lovtuva(r * q, n + i, lov, 0.88, 2), x * r, h + y * r, z * r)),
];
const buske = (r: number, n: number, lov: readonly string[]): G[] => [pa(lovtuva(r, n, lov, 0.8, 2), 0, r * 0.45, 0), pa(lovtuva(r * 0.68, n + 3, lov, 0.8, 2), r * 0.85, r * 0.25, 0.1)];
const gran = (h: number, sno: boolean): G[] => [pa(cyl(h * 0.035, h * 0.045, h * 0.24, '#7a5a4e', 7), 0, h * 0.1, 0), ...[0, 1, 2, 3].map((i) => pa(farga(new THREE.ConeGeometry(h * (0.27 - i * 0.055), h * 0.36, 10, 2), (_x, y) => (sno && y > h * 0.02 ? '#eef3ff' : i % 2 ? '#4a7f86' : '#3f6f7c')), 0, h * (0.32 + i * 0.19), 0, [0, i, 0]))];
const taket = (b: number, h: number, d: number, f: string, ut = 0.22): G => farga(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-b / 2, 0), new THREE.Vector2(b / 2, 0), new THREE.Vector2(0, h)]), { depth: d, bevelEnabled: true, bevelSize: ut, bevelThickness: ut, bevelSegments: 2 }).translate(0, 0, -d / 2), f) as G;
/** Allt i en enda form, med bara det som ritaren behöver. */
const samla = (g: G[], ...mer: string[]): G => ihop(g.map((q) => { const n = q.index ? q.toNonIndexed() as G : q; for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'color', ...mer].includes(a)) n.deleteAttribute(a); return n; }));
const medKant = (g: G[]): G => samla(g.map((q) => kantad(q)), 'kontur');
const flytt = (g: G[], x: number, z: number, y = 0, v = 0, s = 1): G[] => g.map((q) => pa(q, x, markhojd(x, z) + y, z, [0, v, 0], [s, s, s]));

/** Det som ligger på en plats: fast, sådant som lyser av sig självt, och ljusets glans med plats, storlek och färg. */
interface Plats { x: number; halv: number; fast: G[]; lyser: G[]; glans: [P3, number, string][] }
const LAMPA = '#ffdf8a';

function staden(): Plats {
  const fast: G[] = [], lyser: G[] = [], X = PLATS.stad;
  for (let i = 0; i < 15; i++) {
    const x = X + 40 - i * 5.2, rad2 = i % 2, z = -26 - rad2 * 13 - slump(i, 2) * 5, h = 9 + slump(i, 1) * 9 + rad2 * 5, b = 5.4 + slump(i, 3) * 2, f = ['#9c86c0', '#b79acb', '#8a78b6'][i % 3];
    fast.push(...flytt([pa(kloss(b, h, 5, f, 0.3), 0, h / 2, 0), i % 3 === 1 ? pa(taket(b + 0.4, 3.2, 5, '#77619a'), 0, h, 0) : pa(kloss(b + 0.5, 0.5, 5.4, '#77619a', 0.15), 0, h + 0.1, 0)], x, z));
    for (let k = 0; k < 14; k++) if (slump(i * 14 + k, 5) > 0.42) lyser.push(...flytt([pa(brada(0.7, 1, 0.1, LAMPA), ((k % 3) - 1) * b * 0.29, h - 1.7 - floor(k / 3) * 1.9, 2.56)], x, z));
  }
  return { x: X, halv: 44, fast, lyser, glans: [] };
}

/** En bergstopp med snö. */
function toppen(r: number, h: number, n: number): G {
  const g = new THREE.ConeGeometry(r, h, 22, 9, true).translate(0, h / 2, 0).toNonIndexed() as G, p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], a = Math.atan2(z, x), k = 1 + (1 - y / h) * (0.16 * sin(a * 5 + n) + 0.1 * sin(a * 9 + n * 2 + y * 0.2)); p.setXYZ(i, x * k, y + 0.6 * sin(a * 7 + y), z * k); }
  g.computeVertexNormals();
  return farga(g, (x, y, z) => (y > h * (0.46 + 0.13 * sin(Math.atan2(z, x) * 6 + n) + 0.05 * sin(Math.atan2(z, x) * 13)) ? '#ffffff' : (y * 0.5 + x * 0.2) % 3 > 1.6 ? '#8583b8' : '#9a98c9'));
}
/** Linan från stolpen vid vägen till fjällets topp, som sackar lite. 0 är nere och 1 är uppe. */
const LINAN: [P3, P3] = [[PLATS.fjall + 15, 9.4, -9.6], [PLATS.fjall - 6, 33, -66]], KORGAR = 5;
const langsLinan = (f: number): P3 => { const [a, b] = LINAN; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - 3 * f * (1 - f), a[2] + (b[2] - a[2]) * f]; };
const LINVINKEL = Math.atan2(LINAN[0][0] - LINAN[1][0], LINAN[0][2] - LINAN[1][2]);
function fjallet(): Plats {
  const X = PLATS.fjall, fast: G[] = [pa(toppen(25, 40, 1), X - 5, -2, -68), pa(toppen(20, 29, 4), X + 17, -2, -62), pa(toppen(18, 25, 7), X - 24, -2, -60)], lyser: G[] = [], glans: Plats['glans'] = [];
  for (let i = 0; i < 17; i++) { const x = X + 17 - i * 2.1 + (slump(i, 1) - 0.5) * 2, z = -11.5 - slump(i, 2) * 17, h = 5.4 + slump(i, 3) * 4; if (hypot(x - X + 2, z + 17) > 7) fast.push(...flytt(gran(h, i % 4 !== 1), x, z)); }
  const stuga: G[] = [pa(kloss(7.4, 4.2, 5.4, '#a8674a', 0.2), 0, 2.1, 0), ...rad(4, (i) => pa(kloss(7.5, 0.1, 5.5, '#8c5138', 0.03), 0, 0.7 + i * 0.95, 0)), pa(taket(9.2, 3.6, 6.4, '#f7f8ff', 0.3), 0, 4.1, 0), pa(kloss(1.1, 2.4, 1.1, '#8f8dbd', 0.1), 2, 6.7, -0.6), pa(kloss(1.5, 0.4, 1.5, '#ffffff', 0.12), 2, 7.95, -0.6), pa(kloss(1.5, 2.9, 0.2, '#5b7fb8', 0.1), 0, 1.45, 2.75), ...[-2.4, 2.4].map((x) => pa(kloss(1.7, 1.6, 0.16, '#fffaf0', 0.08), x, 2.3, 2.72)), pa(boll(4.4, '#ffffff', 16), 0, -0.4, 1.4, [0, 0, 0], [1.3, 0.2, 1])];
  fast.push(...flytt(stuga, X - 2, -17));
  // Snögubben vinkar vid vägen.
  fast.push(...flytt([pa(boll(1.05, '#ffffff', 16), 0, 0.8, 0), pa(boll(0.78, '#ffffff', 16), 0, 2.15, 0), pa(boll(0.55, '#ffffff', 16), 0, 3.18, 0), pa(farga(new THREE.ConeGeometry(0.1, 0.55, 8), '#ff8a3c'), 0, 3.15, 0.75, [P / 2, 0, 0]), ...[-1, 1].flatMap((s) => [pa(boll(0.07, '#2b1c29', 8), s * 0.2, 3.35, 0.49), pa(ror([[s * 0.6, 2.3, 0], [s * 1.2, 2.7, 0.1], [s * 1.6, 3.2, 0.15]], 0.05, '#7a5a4e', 6, 5)  , 0, 0, 0)]), ...[2, 2.35].map((y) => pa(boll(0.08, '#2b1c29', 8), 0, y, 0.76))], X - 12.5, -8.2, 0, 0.3));
  for (const x of [-2.4, 2.4]) lyser.push(...flytt([pa(brada(1.3, 1.2, 0.05, LAMPA), x, 2.3, 2.83)], X - 2, -17));
  // Linbanans stolpe är en polkagris, precis som i kapitlet.
  const [[lx, ly, lz]] = LINAN;
  fast.push(ror(rad(9, (i) => [...langsLinan(i / 8)] as [number, number, number]), 0.07, '#4a3b57', 24, 6), pa(polkapinne(ly + 1.6, 0.26, { sidor: 10, steg: 0.6 }), lx, -0.6, lz), pa(virvel(1.5, 0.4, { n: 6 }), lx, ly + 0.3, lz, [P / 2, 0, 0]), pa(boll(0.42, '#fff3c0', 12), lx, ly + 1, lz));
  glans.push([[X - 4.4, markhojd(X - 2, -17) + 2.3, -14], 4, '#ffb85a'], [[X + 0.4, markhojd(X - 2, -17) + 2.3, -14], 4, '#ffb85a']);
  return { x: X, halv: 40, fast, lyser, glans };
}

/** Hur stor fabriken är, var det stora huset står och var skorstenen slutar. */
const FABRIK = { s: 0.68, x: PLATS.fabrik + 2.5, z: -19.5 } as const;
export const FABRIKSPIPA: P3 = [FABRIK.x + PIPAN[0] * FABRIK.s, PIPAN[1] * FABRIK.s, FABRIK.z + PIPAN[2] * FABRIK.s];
function fabriken(): Plats {
  const X = PLATS.fabrik, { s, x, z } = FABRIK, hus = fabriksform(0.3), y = markhojd(x, z) - 0.2, satt = (g: G) => pa(g, x, y, z, [0, 0, 0], [s, s, s]);
  // Geléhallon och marshmallows längs vägen.
  const fast: G[] = [satt(hus.fast), ...rad(9, (i) => flytt([pa(svarv([[0.8, 0], [0.86, 0.2], [0.6, 0.95], [0.25, 1.25], [0, 1.3]], ['#ff7f9e', '#8fe0c4', '#ffd257', '#c9a2f5'][i % 4], 14), 0, 0, 0)], X + 15 - i * 3.6, -7.4 - slump(i, 3) * 2.4, 0, 0, 0.8 + slump(i, 4) * 0.5)).flat()];
  return { x: X, halv: 26, fast, lyser: [satt(hus.lyser)], glans: [[[x, y + 3.4, z + 6.4], 8, '#ff9f8a'], [[x - 8.3, y + 4.6, z + 5.4], 4.4, '#ff9f8a'], [[x + 7.9, y + 3.2, z + 5.8], 4, '#ff9f8a']] };
}

function havet(): Plats {
  const X = PLATS.hav, fast: G[] = [], korall = (f: string, n: number): G[] => rad(6, (i) => { const a = i * 1.05 + n, h = 1.9 + slump(i, n) * 1.5; return pa(piller(0.24, h, f), sin(a) * 0.72, h * 0.36, cos(a) * 0.6, [cos(a) * 0.4, 0, -sin(a) * 0.4]); });
  for (const [x, z, f, n] of [[8.5, -10.4, '#ff8f8a', 1], [-9.8, -11, '#ffb35c', 3], [3.8, -14.5, '#ff9fd0', 5], [-4, -10, '#ff8f8a', 2]] as const) fast.push(...korall(f, n).map((q) => pa(q, X + x, -1.5, z)));
  // Bryggan ut i vattnet.
  for (let i = 0; i < 9; i++) fast.push(pa(kloss(1.02, 0.2, 3, i % 2 ? '#c99a6c' : '#b98a5e', 0.05), X + 12.5, 0.36, -8.4 - i * 1.12, [0, P / 2, 0]), ...(i % 3 === 2 ? [-1, 1].map((s) => pa(cyl(0.14, 0.14, 3.2, '#7f5c4c', 7), X + 12.5 + s * 1.3, -0.7, -8.4 - i * 1.12)) : []));
  for (const [x, z, r] of [[-14.5, -10.5, 1.3], [16.4, -12, 1.6], [-12, -17, 1.2], [6, -24, 2]] as const) fast.push(pa(boll(r, '#a893b8', 11), X + x, -0.8, z, [0, x, 0], [1.4, 0.8, 1]));
  // Palmer finns det inte, men snäckor och en badboll.
  fast.push(pa(farga(new THREE.SphereGeometry(0.85, 24, 14), (x, _y, z) => ['#ee5a78', '#fffaf0', '#ffc933', '#fffaf0', '#5aa9e6', '#fffaf0'][floor(((Math.atan2(x, z) / (2 * P)) + 0.5) * 5.999)]), X + 3.4, 0.86, -7.2, [0.5, 0.4, 0.3]));
  return { x: X, halv: 24, fast, lyser: [], glans: [[[X + 12.5, 2.1, -17.4], 3, '#ffcf7a']] };
}

function skogen(): Plats {
  const X = PLATS.skog, fast: G[] = [], lyser: G[] = [], glans: Plats['glans'] = [];
  for (let i = 0; i < 15; i++) {
    const x = X + 13 - (i % 8) * 3.7 + slump(i, 1) * 1.6, z = i < 8 ? -9.6 - slump(i, 2) * 3 : -17 - slump(i, 2) * 7, h = 10 + slump(i, 3) * 3, r = 0.5 + slump(i, 4) * 0.25;
    fast.push(...flytt([ror([[0, -0.4, 0], [0.16, h * 0.3, 0], [-0.1, h * 0.7, 0], [0.2, h, 0]], r, i % 2 ? '#8fa3a6' : '#7c939a', 6, 9), pa(farga(new THREE.ConeGeometry(r * 2.1, 1.5, 9), '#7c939a'), 0, 0.3, 0), ...[[0, 0.4, 3], [2.1, -0.6, 2.1], [-2.1, -0.4, 2.2]].map(([dx, dy, q], k) => pa(lovtuva(q, i * 3 + k, LOV.skog, 0.7, 2), dx, h + dy, k * 0.4 - 0.4))], x, z));
  }
  const TURKOS: [string, string, string] = ['#c9fff6', '#66f5e2', '#33cfc6'], GULD: [string, string, string] = ['#fff3c0', '#ffce5c', '#f29a35'];
  for (const [i, [x, z, s]] of ([[9.5, -8.2, 0.8], [4.9, -9.8, 1.35], [1.2, -8, 0.6], [-2.6, -9.5, 1.1], [-6.4, -8.3, 0.75], [-10.2, -9.4, 1.25], [7.4, -13.4, 1.5], [-8.2, -14, 1.4], [-0.6, -13.6, 1.7]] as const).entries()) {
    const f = i % 3 === 1 ? GULD : TURKOS, y = markhojd(X + x, z);
    lyser.push(pa(svampform(s, { ton: f, kupol: 0.62, platt: 2.2, langd: 1.9, stam: [0.15, 0.24], varv: 16, prickar: 5, fro: i + 1 }), X + x, y + 2.15 * s, z));
    glans.push([[X + x, y + 1.9 * s, z - 0.4], 3.6 * s, i % 3 === 1 ? '#ffae3c' : '#2fd6c4']);
  }
  // Ugglan på sin gren.
  const y = markhojd(X - 3.4, -8.6) + 6;
  fast.push(pa(ror([[-3.4, -0.4, -1.6], [-1.6, 0, 0], [0.4, 0.1, 0.2], [2.2, 0.5, 0.2]], 0.2, '#7c939a', 8, 7), X - 3.4, y, -8.6), pa(boll(0.85, '#8a6a9e', 18), X - 3.4, y + 0.98, -8.5, [0, 0, 0], [1, 1.16, 0.9]), pa(boll(0.7, '#d9c4e4', 16), X - 3.4, y + 0.82, -8.1, [0, 0, 0], [0.9, 1, 0.7]), ...[-1, 1].flatMap((s) => [pa(boll(0.62, '#7a5a90', 12), X - 3.4 + s * 0.72, y + 0.9, -8.6, [0, 0, s * 0.25], [0.4, 1.05, 0.8]), pa(boll(0.34, '#fff3c4', 14), X - 3.4 + s * 0.3, y + 1.42, -7.86, [0, 0, 0], [1, 1, 0.5]), pa(boll(0.17, '#2b1c29', 12), X - 3.4 + s * 0.28, y + 1.4, -7.68, [0, 0, 0], [1, 1, 0.5]), pa(farga(new THREE.ConeGeometry(0.17, 0.5, 7), '#7a5a90'), X - 3.4 + s * 0.45, y + 2.02, -8.4, [0, 0, -s * 0.35])]), pa(farga(new THREE.ConeGeometry(0.12, 0.3, 7), '#ffb53e'), X - 3.4, y + 1.22, -7.66, [P * 0.85, 0, 0]));
  return { x: X, halv: 24, fast, lyser, glans };
}

/** Halva jättepumpan, med gult kött och kärnor. */
const halvpumpa = (r: number): G[] => { const g: G[] = []; for (let i = 0; i < 5; i++) { const a = P * (0.1 + i * 0.2); g.push(pa(boll(r * 0.5, i % 2 ? '#ff9a3c' : '#f28529', 12), cos(a) * r * 0.56, r * 0.72, -sin(a) * r * 0.56, [0, a, 0], [1, 1.42, 0.82])); } return [...g, pa(cyl(r * 0.98, r * 0.98, 0.16, '#f28529', 28), 0, r * 0.72, 0, [P / 2, 0, 0], [1, 1, 0.78]), pa(cyl(r * 0.86, r * 0.86, 0.2, '#ffcf6a', 28), 0, r * 0.72, 0.02, [P / 2, 0, 0], [1, 1, 0.78]), ...rad(8, (i) => pa(boll(0.13, '#fff3cf', 8), sin(i * 0.8) * r * 0.45, r * 0.72 + cos(i * 0.8) * r * 0.36, 0.14, [0, 0, -i * 0.8], [0.6, 1.1, 0.5]))]; };
function akern(): Plats {
  const X = PLATS.aker, lyser: G[] = [], ladan: G[] = [pa(kloss(9.4, 5.4, 7, '#cf4a45', 0.2), 0, 2.7, 0), pa(taket(11, 4.2, 8, '#6b4a56', 0.25), 0, 5.2, 0), pa(kloss(3.8, 3.9, 0.24, '#a83a3c', 0.08), 0, 1.95, 3.55), ...[-1, 1].map((s) => pa(brada(0.28, 5.05, 0.12, '#fffaf0'), 0, 1.95, 3.74, [0, 0, s * 0.76])), pa(kloss(4.2, 0.32, 0.3, '#fffaf0', 0.06), 0, 4, 3.65), ...[-1, 1].map((s) => pa(kloss(0.32, 4, 0.3, '#fffaf0', 0.06), s * 2, 2, 3.65)), pa(kloss(1.6, 1.6, 0.2, '#fffaf0', 0.08), 0, 6.7, 4.12), pa(cyl(1.6, 1.6, 9, '#dcd6e4', 18), 7.4, 4.5, -0.6), ...[2, 4, 6, 8].map((y) => pa(ring(1.62, 0.06, '#b9b3cc', P * 2, [5, 24]), 7.4, y, -0.6, [P / 2, 0, 0])), pa(boll(1.64, '#b9b3cc', 16), 7.4, 9, -0.6, [0, 0, 0], [1, 0.7, 1])];
  // Traktorn med tända ögon, som en enda form. Ljuskäglorna följer inte med.
  const tr = byggTraktor().g as THREE.Object3D, bort: THREE.Object3D[] = [];
  tr.traverse((o) => { if (!(o instanceof THREE.Mesh) || o.userData.kontur) return; if (o.material instanceof THREE.ShaderMaterial) bort.push(o); else if (!o.geometry.attributes.color) o.geometry = farga(o.geometry.clone(), '#fff2c4'); });
  bort.forEach((o) => o.removeFromParent());
  const fast: G[] = [...flytt(ladan, X + 5.4, -21), pa(iEnForm(tr, 0.12), X - 6.4, markhojd(X - 6.4, -11.5), -11.5, [0, -0.95, 0], [1.05, 1.05, 1.05]),
    ...flytt(halvpumpa(2), X + 0.2, -10.2, 0, 0.35), ...flytt(halvpumpa(2), X + 4.6, -11.4, -0.1, -0.6),
    ...([[-11.2, -17], [-14, -14], [10.6, -10.5], [13, -13.4]] as const).flatMap(([x, z], i) => flytt([pa(cyl(1.15, 1.15, 1.7, '#f0c763', 20), 0, 1.15, 0, [P / 2, 0, 0]), ...[-1, 1].flatMap((s) => [0.85, 0.5].map((r) => pa(ring(r, 0.05, '#d9a748', P * 2, [4, 14]), 0, 1.15, s * 0.86)))], X + x, z, 0, i * 0.5)),
    // Gärdsgården mot vägen.
    ...rad(14, (i) => flytt([pa(cyl(0.12, 0.15, 1.5, '#8f7355', 7), 0, 0.7, 0), ...(i < 13 ? [0.55, 1.1].map((y) => pa(cyl(0.07, 0.07, 2.2, '#a58763', 6), -1, y, 0, [0, 0, P / 2 + 0.05 * (i % 3 - 1)])) : [])], X + 13.5 - i * 2, -6.4)).flat()];
  lyser.push(...flytt([pa(brada(1.1, 1.1, 0.06, LAMPA), 0, 6.7, 4.26)], X + 5.4, -21));
  return { x: X, halv: 24, fast, lyser, glans: [[[X + 5.4, markhojd(X + 5.4, -21) + 6.7, -16.4], 3.4, '#ffb85a']] };
}

/** Huset där allt började, från framsidan. Dörren är den från hallen: röd med ett runt fönster och en gul lucka. */
function hemma(): Plats {
  const X = PLATS.hemma, [dx, dy, dz] = HEMDORR, LIST = '#1f7f8c', VIT = '#fffaf0', lyser: G[] = [];
  const hus: G[] = [
    pa(kloss(17, 6.7, 9, '#ffe9bd', 0.2), 0, 3.35, -4.7), pa(kloss(17.4, 0.8, 9.3, '#c9a58a', 0.15), 0, 0.2, -4.7), ...rad(6, (i) => pa(kloss(17.08, 0.05, 9.08, '#f2d6a2', 0.02), 0, 1.2 + i * 0.95, -4.7)),
    pa(taket(10.6, 5.2, 18.4, '#d9534a', 0.28), 0, 6.5, -4.7, [0, P / 2, 0]), ...rad(4, (i) => pa(kloss(18.7, 0.1, 0.16, '#b8403c', 0.04), 0, 7.35 + i * 1.12, 0.22 - i * 1.13, [0.8, 0, 0])), pa(kloss(1.5, 3.6, 1.5, '#e8d3bd', 0.1), 5.2, 11, -5.6), pa(kloss(1.9, 0.4, 1.9, '#c9a58a', 0.1), 5.2, 12.8, -5.6),
    // Kupan med ett litet fönster över dörren.
    pa(kloss(3.4, 2.7, 3, '#ffe9bd', 0.12), 0, 8.1, -1.7), pa(taket(4.4, 2, 3.7, '#d9534a', 0.18), 0, 9.2, -1.6), pa(kloss(1.8, 1.6, 0.2, VIT, 0.1), 0, 8.1, -0.16),
    // Dörrkarmen, dörren, fönstret och luckan med tassen.
    ...[-1.38, 1.38].map((x) => pa(kloss(0.36, 4.9, 0.3, LIST, 0.06), x, 2.4, 0)), pa(kloss(3.2, 0.36, 0.36, LIST, 0.06), 0, 4.8, 0), pa(kloss(2.4, 4.6, 0.16, '#d8452f', 0.05), 0, 2.3, 0),
    ...[pa(kloss(1.3, 0.62, 0.2, '#f0745b', 0.04), 0, 2.6, 0.02), pa(ring(0.5, 0.085, '#ffc933', P * 2, [10, 44]), 0, 3.65, 0.1), pa(boll(0.14, '#ffc933', 14), -0.95, 2.3, 0.16), pa(kloss(1.62, 1.92, 0.12, '#ffc933', 0.05), 0, 1.02, 0.08)].map((q) => kantad(q, 0.35)),
    ...[pa(boll(0.2, '#d8892b', 14), 0, 0.92, 0.15, [0, 0, 0], [1.25, 1, 0.14]), ...[[-0.3, 0.2], [-0.11, 0.36], [0.11, 0.36], [0.3, 0.2]].map(([x, y]) => pa(boll(0.1, '#d8892b', 10), x, 0.92 + y, 0.15, [0, 0, 0], [1, 1.15, 0.2]))].map((q) => kantad(q, 0)),
    // Trappan, mattan och en liten lampa.
    pa(kloss(4.4, 0.3, 2.3, '#d8c8b4', 0.08), 0, -0.15, 1.15), pa(kloss(5.2, 0.24, 1.2, '#c9b7a2', 0.08), 0, -0.32, 2.6), pa(kloss(2, 0.06, 1, '#8a62b8', 0.03), 0, 0.03, 0.9), pa(ror([[1.9, 3.5, 0.1], [1.9, 3.9, 0.4], [1.9, 3.75, 0.7]], 0.05, '#3a3540', 6, 6), 0, 0, 0), pa(svarv([[0.3, 0], [0.32, 0.04], [0.12, 0.26], [0, 0.28]], LIST, 18), 1.9, 3.5, 0.7),
    // Fönstren med blomlådor.
    ...[-5.2, 5.2].flatMap((x, n) => [pa(kloss(3, 2.7, 0.2, VIT, 0.1), x, 3.5, -0.14), pa(kloss(3.2, 0.55, 0.62, '#a5763f', 0.08), x, 1.85, 0.16), ...rad(6, (i) => pa(boll(0.24, [VEMFARG.skall, '#ff9fc0', VEMFARG.klibb][(i + n) % 3], 9), x - 1.25 + i * 0.5, 2.36 + (i % 2) * 0.14, 0.2)), ...rad(7, (i) => pa(boll(0.22, i % 2 ? '#6fae5c' : '#5a9a4c', 8), x - 1.4 + i * 0.47, 2.12, 0.24)), ...[-1, 1].map((s) => pa(kloss(0.9, 2.9, 0.12, LIST, 0.06), x + s * 2, 3.5, -0.12))]),
  ];
  const fast: G[] = hus.map((q) => pa(q, dx, dy, dz));
  // Gången fram till dörren, och staketet med en öppning.
  fast.push(...rad(6, (i) => pa(svarv([[0.98 - (i % 2) * 0.12, 0], [0.9, 0.07], [0, 0.09]], i % 2 ? '#e7dac6' : '#d8c8b4', 12), X + (i % 2 ? 0.28 : -0.22), 0.02, -4.9 - i * 1.02, [0, i, 0], [1.25, 1, 0.55])));
  for (let i = 0; i < 27; i++) { const x = X + 12.4 - i * 0.95; if (abs(x - X) > 1.6) fast.push(...flytt([pa(kloss(0.56, 1.35, 0.14, VIT, 0.06), 0, 0.72, 0), pa(boll(0.27, VIT, 10), 0, 1.42, 0, [0, 0, 0], [1, 0.8, 0.26])], x, -5.1)); }
  for (const s of [-1, 1]) fast.push(...[0.45, 1.05].map((y) => pa(kloss(10.8, 0.16, 0.1, VIT, 0.04), X + s * 7.1 + 0.05, y, -5.2)), pa(kloss(0.4, 1.9, 0.4, VIT, 0.08), X + s * 1.7, 0.95, -5.15), pa(boll(0.32, '#ffc933', 14), X + s * 1.7, 2.1, -5.15));
  // Tulpanerna i hundarnas färger, buskarna och äppelträdet.
  for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, x = X + s * (2.6 + floor(i / 2) * 0.86 + slump(i, 1) * 0.3), z = -6.2 - slump(i, 2) * 1.3; fast.push(...flytt(tulpan(0.85 + slump(i, 3) * 0.45, i % 3 ? VEMFARG.klibb : VEMFARG.skall), x, z, 0, i)); }
  for (const [x, z, r, n] of [[-9.6, -9.6, 1.5, 1], [9.4, -9.2, 1.35, 2], [-3.1, -10.9, 0.9, 3], [3.2, -10.9, 0.85, 4]] as const) fast.push(...flytt(buske(r, n, LOV.gron), X + x, z));
  fast.push(...flytt(appeltrad(), X + 14.2, -11, 0, 0.4, 1.25), ...flytt(trad(6.4, 3, 5, LOV.gron), X - 14.5, -13), ...flytt(trad(8, 3.6, 8, LOV.gron), X + 13, -25), ...flytt(trad(7.6, 3.4, 11, LOV.rosa), X - 11, -26), ...flytt(trad(8.4, 3.4, 14, LOV.gron), X - 20, -20), ...flytt(trad(7, 3, 17, LOV.gron), X - 27, -12));
  const [b, h] = [2.5, 2.2];
  for (const x of [-5.2, 5.2]) for (const [i, k] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) lyser.push(pa(brada(b / 2 - 0.08, h / 2 - 0.08, 0.06, LAMPA), dx + x + (i * b) / 4, dy + 2.95 + (k * h) / 2, dz + 0.0));
  lyser.push(pa(brada(1.3, 1.1, 0.06, LAMPA), dx, dy + 8.1, dz - 0.02), pa(boll(0.17, '#fff3c4', 12), dx + 1.9, dy + 3.52, dz + 0.7), pa(cyl(0.44, 0.44, 0.06, '#fff0c4', 28), dx, dy + 3.65, dz + 0.08, [P / 2, 0, 0]));
  return { x: X, halv: 32, fast, lyser, glans: [[[dx + 1.9, dy + 3.4, dz + 0.9], 3.6, '#ffb85a'], [[dx - 5.2, dy + 3.5, dz + 0.5], 4.4, '#ffa94d'], [[dx + 5.2, dy + 3.5, dz + 0.5], 4.4, '#ffa94d']] };
}
/** Träd och buskar mellan platserna, så att man åker förbi något hela tiden. */
function mellan(): G[] {
  const ut: G[] = [];
  for (const [i, [x, z, h, l]] of ([[-8.5, -11, 5.6, 'varm'], [2, -13, 6.4, 'rosa'], [-41.5, -10, 5.2, 'rosa'], [-70, -10.5, 5.4, 'varm'], [-98.6, -10.6, 6, 'skog'], [-123.6, -9.6, 6.2, 'gron'], [-126, -17, 7, 'gron'], [-151.6, -10.6, 5.6, 'gron'], [-155.5, -21, 7.4, 'gron']] as const).entries()) ut.push(...flytt(trad(h, h * 0.42, i * 5, LOV[l]), x, z));
  return ut;
}

/** Spelets vatten i kvällsljus. */
const kvallsvatten = vattenmaterial('kvallsvatten', `float lj=dot(diffuseColor.rgb,vec3(.25,.5,.25));diffuseColor.rgb=mix(mix(${glsl('#5b6fb4')},${glsl('#a98fc6')},smoothstep(.45,.72,lj)),${glsl('#ffd9b0')},smoothstep(.72,.98,lj));`);
const GLANSFORM = 'varying vec2 vU;varying vec3 vF;';
export interface Landet {
  g: THREE.Group;
  /** Fönster och lampor: vit är tända, och de dämpas när det blir dag. */
  lampor: THREE.MeshBasicMaterial;
  glans: { value: number };
  /** Puffar av rök och damm: plats, storlek och färg för var och en. */
  puff(i: number, x: number, y: number, z: number, s: number): void;
  readonly puffar: THREE.InstancedMesh;
  ubat: THREE.Object3D;
  /** `x` är var kameran tittar. Bara det som är nära ritas. */
  rita(t: number, x: number): void;
}
export const PUFFAR = 44;
export function landet(): Landet {
  const g = new THREE.Group(), lampor = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }), glans = { value: 1 };
  const platser = [staden(), fjallet(), fabriken(), havet(), skogen(), akern(), hemma()].map((p) => {
    const q = new THREE.Group();
    q.add(sak(medKant(p.fast), 0.055));
    // Det som lyser ritas sist, ovanpå nattens slöja.
    if (p.lyser.length) { const m = new THREE.Mesh(samla(p.lyser), lampor); m.renderOrder = 12; q.add(m); }
    g.add(q);
    return { q, x: p.x, halv: p.halv, glans: p.glans };
  });
  const mark = marken(), vag = new THREE.Mesh(ihop(vagen()), malat), trad2 = sak(medKant(mellan()), 0.055);
  vag.receiveShadow = true;
  g.add(mark, vag, trad2);
  // Havet, med samma vatten som i spelet.
  const hav = new THREE.Mesh(new THREE.PlaneGeometry(64, 110, 1, 1).rotateX(-P / 2), kvallsvatten);
  hav.position.set(PLATS.hav, -0.75, -62);
  g.add(hav);
  // Den gula ubåten vinkar med periskopet.
  const bat = ubatsform(0.06), ubat = sak(bat.fast, 0.035) as THREE.Group;
  ubat.add(...bat.glas);
  ubat.scale.setScalar(1.5);
  // Linbanan upp till fjällets topp. Gondolerna glider uppåt hela tiden.
  const korg = gondolform(0.02), korgar = [new THREE.InstancedMesh(korg, malat, KORGAR), new THREE.InstancedMesh(korg, kontur(0.05), KORGAR)];
  korgar[1].instanceMatrix = korgar[0].instanceMatrix;
  korgar.forEach((m) => (m.frustumCulled = false));
  g.add(...korgar);
  g.add(ubat);
  // Fåren hoppar till när bilen tutar förbi.
  const F = 5, art = far(), form = medKant([art.kropp, pa(art.huvud!, ...art.nacke!)]), flock = [new THREE.InstancedMesh(form, malat, F), new THREE.InstancedMesh(form, kontur(0.04), F)];
  flock[1].instanceMatrix = flock[0].instanceMatrix;
  flock[0].castShadow = true;
  flock.forEach((m) => (m.frustumCulled = false));
  g.add(...flock);
  // Gräset i förgrunden: det far förbi alldeles nära kameran.
  const T = 150, tuvform = ihop([...rad(7, (i) => pa(stra(0.42 + slump(i, 1) * 0.34, (i - 3) * 0.1, '#e9efec', 0.085, undefined, [3, 3]), (i - 3) * 0.13, 0, (i % 2) * 0.12, [0, i, 0]))]), tuvor = new THREE.InstancedMesh(tuvform, malat, T), o = new THREE.Object3D();
  const TUVFARG = ['#a58fd6', '#dfe8ff', '#ff9dba', '#e6c98a', '#3f9f8a', '#e8b84a', '#7fbf4f'];
  for (let i = 0; i < T; i++) {
    const x = 40 - i * 1.65 + slump(i, 1) * 1.6, z = i % 2 ? 4.4 + slump(i, 2) * 5 : -4.3 - slump(i, 2) * 1.6, v = vikter(x, z);
    o.position.set(x, markhojd(x, z) - 0.04, z); o.rotation.set(0, i * 2.1, 0); o.scale.setScalar(0.8 + slump(i, 3) * 0.7); o.updateMatrix();
    tuvor.setMatrixAt(i, o.matrix);
    tuvor.setColorAt(i, c.set(TUVFARG[v.indexOf(max(...v))]));
  }
  tuvor.frustumCulled = false;
  g.add(utanSkugga(tuvor));
  // Glansen runt lampor och svampar: mjuka ljusfläckar som alltid är vända mot vägen.
  const gl: G[] = platser.flatMap((p) => p.glans).map(([[x, y, z], r, f]) => farga(new THREE.PlaneGeometry(r * 2, r * 2), f).translate(x, y, z) as G);
  const skenet = new THREE.Mesh(ihop(gl), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { glans, tid: tiden }, vertexShader: `attribute vec3 color;${GLANSFORM}void main(){vU=uv*2.-1.;vF=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `uniform float glans;${GLANSFORM}void main(){float r=length(vU);gl_FragColor=vec4(vF*pow(max(0.,1.-r),2.)*.75*glans,1.);
#include <colorspace_fragment>
}` }));
  skenet.renderOrder = 13;
  g.add(skenet);
  const puffar = new THREE.InstancedMesh(farga(new THREE.IcosahedronGeometry(1, 2), '#ffffff'), malat, PUFFAR);
  puffar.frustumCulled = false;
  g.add(utanSkugga(puffar));
  mark.frustumCulled = vag.frustumCulled = false;

  return {
    g, lampor, glans, puffar, ubat,
    puff(i, x, y, z, s) { o.position.set(x, y, z); o.rotation.set(i, i * 2, 0); o.scale.setScalar(max(0.0001, s)); o.updateMatrix(); puffar.setMatrixAt(i, o.matrix); puffar.instanceMatrix.needsUpdate = true; },
    rita(t, x) {
      for (const p of platser) p.q.visible = abs(p.x - x) < p.halv + 21;
      hav.visible = ubat.visible = abs(PLATS.hav - x) < 48;
      ubat.position.set(PLATS.hav - 1.5, -0.2 + 0.14 * sin(t * 1.7), -16.5);
      ubat.rotation.set(0.05 * sin(t * 1.5 + 1), -0.95, 0.04 * sin(t * 1.3));
      const uppe = abs(PLATS.fjall - x) < 58;
      korgar.forEach((m) => (m.visible = uppe));
      if (uppe) {
        for (let i = 0; i < KORGAR; i++) {
          const f = (i + t * 0.16) / KORGAR % 1, [px, py, pz] = langsLinan(f);
          o.position.set(px, py, pz); o.rotation.set(0.05 * sin(t * 1.4 + i * 2), LINVINKEL, 0.05 * sin(t * 1.7 + i)); o.scale.setScalar(1.05); o.updateMatrix(); korgar[0].setMatrixAt(i, o.matrix);
        }
        korgar[0].instanceMatrix.needsUpdate = true;
      }
      const syns = abs(PLATS.aker - x) < 44;
      flock.forEach((m) => (m.visible = syns));
      if (syns) for (let i = 0; i < F; i++) {
        const px = PLATS.aker + 9 - i * 4.7, z = -7.9 - (i % 2) * 1.1, hopp = abs(sin(t * 5.2 + i * 1.1)) * 0.5 * exp(-(((x - px + 6) / 11) ** 2));
        o.position.set(px, markhojd(px, z) + hopp, z); o.rotation.set(0, -0.5 + i * 0.35 + klam((px - x) / 30, -1, 1) * 0.5, 0); o.scale.setScalar(1.25); o.updateMatrix();
        flock[0].setMatrixAt(i, o.matrix);
      }
      flock[0].instanceMatrix.needsUpdate = true;
    },
  };
}
