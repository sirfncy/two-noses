import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { BO } from '../regler/bana';
import { angsblomma, boll, farga, hud, ihop, pa, ror, slump, storblad, stra } from './former';

/** Klipporna, stenarna och stubbarna att hoppa upp på, och stubben som är ett bo. Framvuxna former: inga raka kanter, och ingen är den andra lik. */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, GRON = ['#4da63a', '#6fc045', '#3f9a3c'], BLOM = ['#5aa9f0', '#2f8fe0', '#8cc4ff'];

/** En rundad fyrkant uppifrån: avståndet ut till kanten åt hållet a. */
const rundad = (b: number, d: number, a: number, p = 4) => (Math.abs(Math.cos(a) / b) ** p + Math.abs(Math.sin(a) / d) ** p) ** (-1 / p);

/** En knölig sten. */
export function sten(r: number, n: number, f = '#b9b3a6'): G {
  const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, mork = new THREE.Color(f).multiplyScalar(0.82), ljus = new THREE.Color(f), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r], s = 0.78 + 0.5 * brus(x * 1.6 + n * 3, y * 1.6 + 9, z * 1.6 + n);
    p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s);
  }
  // Ikosaedern har egna hörn för varje triangel. Riktningen ut från mitten ger den mjuka ytan.
  const nr = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) nr.setXYZ(i, ...v.fromBufferAttribute(p, i).normalize().toArray());
  return farga(g, (_x, y) => c.copy(mork).lerp(ljus, Math.max(0, Math.min(1, y / r + 0.6))));
}

/** Det som får kontur och skugga, det små som bara målas, och det som är av halm (se `halm.ts`). */
export interface Delar { stort: G[]; smatt: G[]; halm?: G[] }
export const flytta = ({ stort, smatt, halm }: Delar, x: number, z: number): Delar => ({ stort: stort.map((g) => g.translate(x, 0, z)), smatt: smatt.map((g) => g.translate(x, 0, z)), halm: halm?.map((g) => g.translate(x, 0, z)) });

/** En klippa i skikt med gräs som hänger över kanten. Ovansidan är plan på höjden `topp`, precis där hundarna landar. */
export function klippa(b: number, d: number, topp: number, n: number): Delar {
  const V = 36, skikt = topp < 2 ? 2 : 3, L = topp / skikt, varv = <T>(f: (a: number) => T) => Array.from({ length: V }, (_, i) => f(-(i / V) * 2 * P));
  const kant = (a: number, s: number) => rundad(b / 2 + 0.12, d / 2 + 0.12, a) * (1 + 0.028 * Math.sin(a * 3 + n * 1.3 + s) + 0.022 * Math.sin(a * 5 + n * 2.1 + s * 4) + 0.012 * Math.sin(a * 9 + n + s * 7));
  const ut = (a: number, y: number, k: number, s: number): P3 => {
    const r = kant(a, s) * k, x = Math.cos(a) * r, z = Math.sin(a) * r, knol = 1 + (brus(x * 1.5 + n * 5, y * 1.8, z * 1.5 + n) - 0.5) * 0.13;
    return [x * knol + (slump(n, s) - 0.5) * 0.1, y, z * knol + (slump(n, s + 5) - 0.5) * 0.1];
  };
  // Varje skikt buktar ut lite och möter nästa i en skåra. Foten går en bit ut i gräset.
  const berg = hud(varv((a) => Array.from({ length: skikt }, (_, s): P3[] => {
    const y = s * L, fot = s ? 1 : 1.07, sist = s === skikt - 1;
    return [ut(a, y - (s ? -0.03 : 0.1), fot * (s ? 0.985 : 1.02), s), ut(a, y + L * 0.2, fot * 1.03, s), ut(a, y + L * 0.55, 1.045, s), ut(a, y + L * 0.86, sist ? 1.02 : 1.025, s), ut(a, y + L * (sist ? 0.97 : 0.985), sist ? 0.95 : 0.955, s)];
  }).flat())), c = new THREE.Color(), mossa = new THREE.Color('#86a85c');
  const sida = farga(berg, (x, y, z) => {
    const f = brus(x * 0.9 + n, y * 3.4, z * 0.9), skara = Math.abs((((y / L) % 1) + 1) % 1 - 0.98) < 0.07 ? 0.72 : 1;
    return c.set(f > 0.62 ? '#cdc5b6' : f < 0.36 ? '#a59d90' : '#b9b1a3').lerp(mossa, y < 0.35 && brus(x * 2, 3, z * 2 + n) > 0.45 ? 0.55 : 0).multiplyScalar(skara);
  });
  const flik = (a: number) => Math.max(0.1, 0.24 + 0.12 * Math.sin(a * 6 + n) + 0.1 * Math.sin(a * 11 + n * 2) + 0.05 * Math.sin(a * 17 + n * 3)), s = skikt - 1;
  const gras = farga(hud(varv((a): P3[] => [
    ut(a, topp - flik(a) + 0.05, 1.0, s), ut(a, topp - flik(a), 1.075, s), ut(a, topp - flik(a) * 0.45, 1.09, s), ut(a, topp - 0.04, 1.045, s), ut(a, topp + 0.012, 0.95, s), ut(a, topp + 0.015, 0.55, s), [0, topp + 0.02, 0],
  ])), (x, y, z) => (y < topp - 0.14 ? '#69ad3f' : brus(x * 1.7 + n, 2, z * 1.7) > 0.55 ? '#a4da66' : '#8fcf55'));
  // Runt foten, mest på sidorna och framtill där det syns.
  const runt = (k: number, r: number): [number, number, number] => { const a = 0.35 + slump(n, k + 20) * 2.5 + (k % 2 ? 0 : 0.2); return [Math.cos(a) * kant(a, 0) * r, Math.sin(a) * kant(a, 0) * r, P / 2 - a]; };
  return {
    stort: [
      sida, gras,
      ...[0, 1, 2, 3, 4].map((k) => { const [x, z] = runt(k, 1.1), r = 0.2 + slump(n, k + 30) * 0.26; return pa(sten(r, n + k, k % 2 ? '#c3bbac' : '#aca496'), x, r * 0.28, z, [0, k, 0], [1.25, 0.8, 1]); }),
    ],
    smatt: [
      ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => { const a = slump(n, k + 40) * 2 * P, q = kant(a, s); return [-1, 0, 1, 2].map((i) => pa(stra(0.28 + slump(k, i + n) * 0.32, i * 0.12, GRON[(k + i + 3) % 3], 0.055), Math.cos(a) * q * 0.9 + i * 0.08, topp - 0.02, Math.sin(a) * q * 0.9, [0, k, 0])); }),
      ...[0, 1, 2, 3].map((k) => { const a = slump(n, k + 60) * 2 * P; return pa(angsblomma(0.24 + slump(n, k) * 0.14, ['#fffdf4', '#ffd94a', '#c9b3ff'][(k + Math.round(n)) % 3]), Math.cos(a) * b * 0.4, topp, Math.sin(a) * d * 0.4); }),
      // Ormbunkar vid foten: blad som spretar ut från samma punkt.
      ...[7, 8, 9].flatMap((k) => { const [x, z, a] = runt(k, 1.04); return [-1.3, -0.65, 0, 0.65, 1.3].map((v, i) => pa(stra(0.55 + slump(n, k * 3 + i) * 0.35, 0.42, GRON[(k + i) % 3], 0.1), x, -0.04, z, [0, a - P / 2 + v, 0])); }),
    ],
  };
}

const varv = <T>(n: number, f: (a: number) => T) => Array.from({ length: n }, (_, i) => f(-(i / n) * 2 * P));
/** Grässtrån, ormbunkar och småsten runt foten på något runt med radien r. */
function runtFoten(r: number, n: number, antal = 6): Delar {
  const plats = (k: number, ut: number): [number, number, number] => { const a = 0.2 + ((k + slump(n, k) * 0.7) / antal) * (P + 0.5); return [Math.cos(a) * r * ut, Math.sin(a) * r * ut, a]; };
  return {
    stort: [0, 2, 4].map((k) => { const [x, z] = plats(k, 1.12), s = 0.17 + slump(n, k + 30) * 0.2; return pa(sten(s, n + k, k % 4 ? '#c3bbac' : '#aca496'), x, s * 0.3, z, [0, k, 0], [1.25, 0.8, 1]); }),
    smatt: Array.from({ length: antal }, (_, k) => k).flatMap((k) => { const [x, z, a] = plats(k, 1.05); return [-1, 0, 1, 2].map((i) => pa(stra(0.34 + slump(k, i + n) * 0.4, i * 0.16, GRON[(k + i + 3) % 3], 0.07), x + i * 0.09, -0.03, z, [0, P / 2 - a, 0])); }),
  };
}

/** En avsågad stubbe med årsringar. Ovansidan är plan på höjden `topp`. */
export function avsagad(b: number, topp: number, n: number): Delar {
  const R = b / 2 + 0.06, c = new THREE.Color(), ljus = new THREE.Color(), mossa = new THREE.Color('#7fa64a');
  const as = (a: number) => Math.min(1, Math.abs(Math.sin(a * 9 + n + 0.6 * Math.sin(a * 4 + n))) * 1.6), bark = (a: number, y: number) => R * (1 + 0.02 * Math.sin(a * 3 + n)) - 0.09 * (1 - as(a)) + 0.34 * Math.max(0, 1 - y / 0.6) ** 2 * (0.6 + 0.4 * Math.sin(a * 5 + n));
  const punkt = (a: number, r: number, y: number): P3 => [Math.cos(a) * r, y, Math.sin(a) * r], RINGAR = 14;
  // Barken, en smal ljus kant och sedan ring efter ring in till mitten.
  const stam = farga(hud(varv(72, (a): P3[] => [
    ...[-0.06, 0.12, 0.3, 0.55].map((y) => punkt(a, bark(a, y), y)), punkt(a, bark(a, 1), topp * 0.75), punkt(a, bark(a, 1) + 0.03, topp - 0.12), punkt(a, bark(a, 1) - 0.02, topp),
    ...Array.from({ length: RINGAR }, (_, i) => punkt(a, (R - 0.17) * (1 - i / RINGAR) * (1 + 0.03 * Math.sin(a * 3 + n)), topp + 0.012)), [0, topp + 0.012, 0],
  ])), (x, y, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    if (y > topp - 0.01) {
      if (r > R - 0.13) return c.set('#8a5932');
      const i = Math.round((1 - r / ((R - 0.17) * (1 + 0.03 * Math.sin(a * 3 + n)))) * RINGAR);
      return c.set(i % 2 ? '#d9a868' : '#f3d6a2').lerp(ljus.set('#c98f52'), i > 9 ? 0.3 : 0);
    }
    return c.set('#5f3d24').lerp(ljus.set('#9c6a3e'), as(a) ** 1.5).lerp(mossa, y < 0.75 && brus(a * 3 + n, 1, y * 2) > 0.5 ? 0.6 : 0);
  });
  const fot = runtFoten(R + 0.2, n), sida = (a: number) => [Math.cos(a) * bark(a, 1), Math.sin(a) * bark(a, 1)] as const;
  return {
    stort: [
      stam, ...fot.stort,
      // Tickor på barken och mossa som hänger över kanten.
      ...[0.9, 1.25, 2.1].map((a, k) => { const [x, z] = sida(a); return pa(boll(0.24 - k * 0.03, (_x, q) => (q > 0 ? '#f0b46a' : '#fff1d8'), 12), x, topp * (0.42 + k * 0.17), z, [0, P / 2 - a, 0], [1.3, 0.42, 1]); }),
      ...[1.6, 2.7, 3.9, 5.4].map((a, k) => { const [x, z] = sida(a + slump(n, k) * 0.4); return pa(boll(0.26 + slump(n, k) * 0.12, k % 2 ? '#8cc152' : '#6fae43', 10), x * 0.98, topp - 0.03, z * 0.98, [0, P / 2 - a, 0], [1.6, 0.5, 0.9]); }),
    ],
    // Ett par nya skott, som på en riktig stubbe.
    smatt: [...fot.smatt, ...[4.4, 4.9].flatMap((a, k) => [-0.5, 0.4].map((v) => pa(storblad(0.5 + k * 0.12, 0.5, GRON[k + 1]), Math.cos(a) * R * 0.92, topp - 0.05, Math.sin(a) * R * 0.92, [0, P / 2 - a + v, 0])))],
  };
}

/** En rund, mossig sten med plan ovansida på höjden `topp`. */
export function rundsten(b: number, topp: number, n: number): Delar {
  const R = b / 2 + 0.05, c = new THREE.Color(), ton = ['#b9b1a3', '#a9a9a6', '#bfae9d'][n % 3];
  const ut = (a: number, y: number, k: number): P3 => {
    // Buktar ut olika mycket åt varje håll och är som bredast en bit upp, så att den ser framrullad ut och inte svarvad.
    const x = Math.cos(a), z = Math.sin(a), h = Math.max(0, Math.min(1, y / topp)), mage = Math.sin(h * P) * (0.07 + 0.07 * Math.sin(a * 2 + n * 1.7) + 0.05 * Math.sin(a * 3 + n * 2.9 + h * 2));
    const r = R * k * (1 + mage + (brus(x * 1.3 + n * 4, y * 1.1, z * 1.3) - 0.5) * 0.24 * (1 - h * h * 0.7));
    return [x * r, y, z * r];
  };
  const V = 48, hojder = Array.from({ length: 13 }, (_, i) => i / 12);
  const yta = farga(hud(varv(V, (a): P3[] => [ut(a, -0.08, 0.86), ...hojder.map((u) => ut(a, topp * 0.93 * u, 0.9 + 0.13 * Math.sin(Math.min(1, u * 1.5) * P * 0.5) - 0.1 * Math.max(0, u - 0.62) ** 1.5 * 4)), ut(a, topp - 0.02, 0.84), ut(a, topp + 0.01, 0.72), ut(a, topp + 0.015, 0.4), [0, topp + 0.02, 0]])), (x, y, z) => {
    const f = brus(x * 1.7 + n, y * 2.2, z * 1.7), m = brus(x * 1.9 + 7, 1, z * 1.9 + n), spricka = Math.abs(brus(x * 0.9 + n, y * 0.9 + 3, z * 0.9) - 0.5) < 0.018;
    // Mossan ligger som en mössa med flikar som hänger ner på sidorna.
    if (y > topp - 0.13 - Math.max(0, m - 0.36) * 1.5) return c.set(f > 0.56 ? '#a4da66' : f < 0.4 ? '#7dbb48' : '#8fcf55');
    return c.set(ton).multiplyScalar(spricka ? 0.72 : f > 0.6 ? 1.1 : f < 0.4 ? 0.88 : 1);
  }), fot = runtFoten(R + 0.05, n);
  return {
    stort: [yta, ...fot.stort],
    smatt: [...fot.smatt, ...[0, 1, 2, 3].map((k) => { const a = slump(n, k + 60) * 2 * P; return pa(angsblomma(0.2 + slump(n, k) * 0.14, ['#fffdf4', '#ffd94a', '#c9b3ff'][(k + n) % 3]), Math.cos(a) * R * 0.55, topp, Math.sin(a) * R * 0.55); })],
  };
}

/** Ett torn av platta, runda stenar som någon har staplat. Den översta är plan på höjden `topp`. */
export function stentorn(b: number, topp: number, n: number): Delar {
  const R = b / 2, lager = [[1.12, 0.25], [0.84, 0.17], [0.98, 0.2], [0.74, 0.16], [1.02, 0.22]] as const, FARG = ['#a9a39a', '#c9b9a6', '#9aa7ad', '#d6cdbf', '#b3aaa0'], c = new THREE.Color();
  let y = -0.06;
  const stenar = lager.map(([k, del], i) => {
    const sist = i === lager.length - 1, h = sist ? topp - y : del * topp, y0 = y, r0 = R * k + (sist ? 0.06 : 0), snett = sist ? 0 : (slump(n, i) - 0.5) * 0.22, dx = sist ? 0 : (slump(n, i + 9) - 0.5) * 0.2, dz = sist ? 0 : (slump(n, i + 5) - 0.5) * 0.16;
    y += h - 0.05;
    // Rund kant, nästan platt på båda sidor, och aldrig helt jämn.
    const profil: [number, number][] = [[0.3, 0], [0.72, 0.03], [0.92, 0.16], [1, 0.42], [0.985, 0.66], [0.9, 0.88], [0.74, 0.985], [0.3, 1]];
    return farga(hud(varv(34, (a): P3[] => profil.map(([u, v]): P3 => { const r = r0 * u * (1 + 0.05 * Math.sin(a * 2 + i * 2 + n) + 0.025 * Math.sin(a * 3 + i)), x = Math.cos(a) * r; return [x + dx, y0 + h * v + (v > 0.95 && sist ? 0.01 : x * snett * 0.4), Math.sin(a) * r + dz]; }).concat([[dx, y0 + h, dz]]))), (x, yy, z) => {
      const f = brus(x * 1.6 + i * 7, yy * 5, z * 1.6), band = Math.abs(brus(x * 0.8 + i, yy * 2.6 + i * 3, z * 0.8) - 0.5) < 0.035;
      return c.set(FARG[(i + n) % 5]).multiplyScalar(band ? 1.22 : f > 0.6 ? 1.07 : f < 0.4 ? 0.9 : 1);
    });
  }), fot = runtFoten(R * 1.16, n);
  return { stort: [...stenar, ...fot.stort], smatt: fot.smatt };
}

/** En ihålig stubbe med ett hål i roten, precis lagom för den lilla hunden. Mitten ligger i origo och hålet vetter mot kameran. */
export function stubbe(n: number): Delar {
  const inre = BO.r - BO.tjock / 2, yttre = BO.r + BO.tjock / 2, dorr = Math.asin(0.63 / BO.r), V = 66, B = 10, c = new THREE.Color(), ljus = new THREE.Color(), mossa = new THREE.Color('#7fa64a');
  // Barken har djupa fåror: 0 i botten av en fåra, 1 på åsen.
  const as = (a: number) => Math.min(1, Math.abs(Math.sin(a * 8 + n + 0.7 * Math.sin(a * 3 + n * 2))) * 1.5);
  const bark = (a: number) => yttre * (1 + 0.02 * Math.sin(a * 3 + n)) - 0.13 * (1 - as(a));
  // Lägst framtill, så att det syns vad som finns där inne, och flisig som en stubbe där trädet har brutits av.
  const topp = (a: number) => 1.96 - 0.2 * Math.cos(a) + 0.08 * Math.sin(a * 4 + n) * (1 - Math.cos(a)) + 0.04 * Math.sin(a * 9 + 1) + 0.24 * Math.max(0, Math.sin(a * 5 + n * 1.7)) ** 7 * Math.min(1, Math.abs(a));
  const valv = (a: number) => 0.6 + 0.5 * Math.sqrt(Math.max(0, 1 - (a / dorr) ** 2));
  // Runt stammen, och sedan över valvet tillbaka till början.
  const steg: [a: number, botten: number][] = [
    ...Array.from({ length: V + 1 }, (_, i): [number, number] => [dorr + (i / V) * 2 * (P - dorr), -0.12]),
    ...Array.from({ length: B + 1 }, (_, i): [number, number] => { const a = -dorr + (i / B) * 2 * dorr; return [a, valv(a)]; }),
  ];
  const vinkel = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), punkt = (r: number, a: number, y: number): P3 => [Math.sin(a) * r, y, Math.cos(a) * r];
  const stam = farga(hud(steg.map(([a0, y0]) => {
    const a = vinkel(a0), h = topp(a), u = (k: number) => y0 + (h - y0) * k, ra = bark(a), fot = y0 < 0 ? 0.3 * as(a) : 0;
    return [punkt(ra + fot, a, y0), punkt(ra + fot * 0.35, a, u(0.18)), punkt(ra, a, u(0.5)), punkt(ra + 0.02, a, u(0.92)), punkt(ra - 0.07, a, h), punkt(inre + 0.08, a, h - 0.03), punkt(inre, a, u(0.92)), punkt(inre, a, u(0.45)), punkt(inre - 0.02, a, y0)];
  }), true), (x, y, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(x, z);
    // Brottytan är ljus ved med mörk bark ytterst. Insidan är mjuk och barken går i strimmor.
    if (y > topp(a) - 0.045) return c.set(r > bark(a) - 0.1 ? '#b98a55' : '#f0d09a');
    if (r < BO.r - 0.05) return c.set(y < 0.5 ? '#8a5f38' : '#c0905a');
    return c.set('#5f3d24').lerp(ljus.set('#9c6a3e'), as(a) ** 1.5).lerp(mossa, y < 0.6 && brus(a * 3 + n, 1, y * 2) > 0.52 ? 0.55 : 0);
  });
  // Rötterna smalnar av och går ner i marken.
  const rotter = [0.78, 1.35, 1.95, 2.6, 3.4, 4.05, 4.75, 5.45].map((a0, k) => {
    const a = a0 + (slump(n, k) - 0.5) * 0.16, l = 0.7 + slump(n, k + 9) * 0.5, vrid = (slump(n, k + 4) - 0.5) * 0.9;
    const rader = Array.from({ length: 7 }, (_, i): P3[] => {
      const t = i / 6, ut = yttre - 0.22 + t * (l + 0.2), v = a + vrid * t * t * 0.3, y = 0.6 * (1 - t) ** 2 - 0.1 * t, r = 0.26 * (1 - t) + 0.06;
      return Array.from({ length: 7 }, (_, j): P3 => { const w = (-j / 7) * 2 * P, s = Math.cos(w) * r, h = Math.sin(w) * r; return [Math.sin(v) * ut + Math.cos(v) * s, y + h, Math.cos(v) * ut - Math.sin(v) * s]; });
    });
    return farga(hud(rader, true, false), k % 2 ? '#8a5932' : '#7a4c2a');
  });
  // Blå blommor runt hålet och en våg ovanför: in kommer bara den som har samma märke.
  const krans = Array.from({ length: 13 }, (_, i): P3 => { const u = i / 12, a = -dorr * 1.24 + u * dorr * 2.48, y = i === 0 || i === 12 ? 0.02 : 0.42 + 0.78 * Math.sin(u * P) ** 0.7; return punkt(yttre + 0.03, a, y); });
  const blommor = krans.slice(1, -1).flatMap(([x, y, z], i) => {
    const a = Math.atan2(x, z), r = 0.085 + (i % 3) * 0.016, blad = Array.from({ length: 5 }, (_, k) => { const v = (k / 5) * 2 * P + i; return pa(boll(r * 0.62, BLOM[i % 3], 6), Math.cos(v) * r * 0.75, Math.sin(v) * r * 0.75, 0, [0, 0, v], [1.1, 0.8, 0.45]); });
    return [pa(ihop([...blad, pa(boll(r * 0.42, '#ffd94a', 6), 0, 0, r * 0.3)]), x + Math.sin(a) * 0.06, y, z + Math.cos(a) * 0.06, [0, a, i * 0.4]), pa(boll(0.12, GRON[i % 3], 6), x + Math.sin(a) * 0.01 + (i % 2 ? 0.1 : -0.1), y + (i % 2 ? 0.05 : -0.06), z, [0, a, i], [1.3, 0.5, 0.35])];
  });
  const vag = (r: number, f: string, ut: number) => ror(Array.from({ length: 17 }, (_, i): P3 => { const x = -0.44 + i * 0.055; return [x, 1.5 + Math.sin((i / 16) * P * 4) * 0.075, Math.sqrt(yttre ** 2 - x * x) + ut]; }), r, f, 30);
  return {
    stort: [
      stam, ...rotter, ror(krans, 0.04, '#4f9f3c', 40), vag(0.085, '#fff3d6', 0.0), vag(0.05, '#2f8fe0', 0.06),
      // Mossa på kanten och tickor på barken.
      ...[1.1, 2.3, 3.3, 4.3, 5.4].map((a, k) => pa(boll(0.24 + slump(n, k) * 0.1, k % 2 ? '#8cc152' : '#6fae43', 9), Math.sin(a) * BO.r, topp(vinkel(a)) - 0.03, Math.cos(a) * BO.r, [0, a, 0], [1.5, 0.42, 1])),
      ...([[0.86, 0.95, 0.25], [1.02, 1.28, 0.19], [-0.95, 1.1, 0.23], [-1.12, 0.75, 0.17]] as const).map(([a, y, r]) => pa(boll(r, (_x, q) => (q > 0 ? '#f0b46a' : '#fff1d8'), 12), Math.sin(a) * bark(a), y, Math.cos(a) * bark(a), [0, a, 0], [1.25, 0.42, 1])),
      ...[2.9, 3.75].flatMap((a, k) => [-1, 1].map((i) => pa(storblad(0.55 + k * 0.15, 0.5, GRON[k + 1]), Math.sin(a) * BO.r, topp(vinkel(a)) - 0.06, Math.cos(a) * BO.r, [0, a + i * 1.1, 0]))),
    ],
    smatt: [
      ...blommor,
      ...[0.62, -0.62, 1.7, -1.8].flatMap((a, k) => [-1, 0, 1, 2].map((i) => pa(stra(0.45 + slump(n, k + i + 3) * 0.4, i * 0.16, GRON[(k + i + 3) % 3], 0.07), Math.sin(a) * (yttre + 0.36) + i * 0.1, -0.03, Math.cos(a) * (yttre + 0.36)))),
    ],
  };
}
