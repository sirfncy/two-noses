import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { angsblomma, boll, cyl, farga, hud, ihop, kantad, lada, pa, ring, ror, slump, storblad, stra, vajande } from './former';
import { band, fyrbal, liggande, losa, rundbal, snoren } from './halm';
import { sten, type Delar } from './klippor';
import { lovtuva } from './skog';

/** Det man hoppar upp på eller kör runt i Traktoråkern: halmbalar, åkerholmar, kabeltrummor, trälådor, rör och pumpor. Ovansidan är plan på höjden `topp`, precis där hundarna landar. */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, GRON = ['#7fa83c', '#98b94a', '#6b9636'];
const utanVaj = (g: G) => (g.deleteAttribute('vaj'), g);

/** En rund höbal som står på högkant. */
export const balen = (b: number, topp: number, n: number): Delar => ({ stort: [], halm: [rundbal(b / 2, topp, n)], smatt: [...snoren(b / 2, topp), ...losa(b / 2, topp, n)] });
/** Fyrkantiga balar i tre lager, varannan åt andra hållet. */
export function balstapel(b: number, topp: number, n: number): Delar {
  const L = 3, h = topp / L, halm: G[] = [], smatt = losa(b * 0.54, topp, n, 34);
  for (let i = 0; i < L; i++) for (const s of [-1, 1]) {
    const nr = n * 3 + i * 2 + s, bb = b / 2 - 0.04, d = b - 0.06, lagg = (g: G) => pa(g, i % 2 ? 0 : (s * b) / 4, (i + 0.5) * h, i % 2 ? (s * b) / 4 : 0, [0, (i % 2 ? P / 2 : 0) + (slump(nr, 1) - 0.5) * 0.06, 0]);
    halm.push(lagg(fyrbal(bb, h - 0.02, d, nr)));
    smatt.push(...band(bb, h - 0.02, d).map(lagg));
  }
  return { stort: [], halm, smatt };
}

/** En rund bal som ligger ner, som maskinen har släppt den. */
export const rulle = (b: number, topp: number, n: number): Delar => ({ stort: [], halm: [liggande(topp / 2, b, n).translate(0, topp / 2 - 0.05, 0)], smatt: losa(topp * 0.42, topp, n, 22) });

type Trad = Pick<Delar, 'stort' | 'smatt'>;
/** En stam som smalnar av uppåt, från y0 till y1, med färgen ur `farg`. */
function stam(y0: number, y1: number, r: number, boj: number, n: number, farg: (x: number, y: number, z: number) => THREE.Color): G {
  const V = 14, L = 11;
  return farga(hud(Array.from({ length: V }, (_, i) => { const a = (i / V) * 2 * P; return Array.from({ length: L }, (_, k): P3 => {
    const t = k / (L - 1), fot = 1 + 0.9 * Math.exp(-t * 9) * (0.8 + 0.3 * Math.cos(a * 4 + n)), rr = r * (1 - 0.62 * t) * fot;
    return [boj * t * t + Math.sin(a) * rr, y0 + (y1 - y0) * t, 0.12 * Math.sin(t * 4 + n) + Math.cos(a) * rr];
  }); })), farg);
}
/** Björken: vit stam med svarta näverfläckar och en gles, ljus krona där de yttersta kvistarna hänger. */
function bjork(y: number, n: number): Trad {
  const c = new THREE.Color(), LOV = ['#86b548', '#aed35c', '#d8ec8c'], KRONA: [number, number, number, number][] = [[0.42, 5, 0.05, 0.72], [-0.35, 4.35, 0.3, 0.8], [1.05, 4.2, 0.1, 0.78], [0.3, 4.1, -0.7, 0.8], [-1, 3.45, -0.1, 0.72], [0.35, 3.45, 0.95, 0.8], [1.5, 3.3, -0.25, 0.7], [-0.45, 3.1, -0.95, 0.66]];
  const naver = stam(y - 0.2, y + 4.7, 0.2, 0.42, n, (x, h, z) => {
    // Näverns mörka streck ligger på tvären, och nertill spricker den upp.
    const a = Math.atan2(z, x - 0.42 * Math.max(0, (h - y + 0.2) / 4.9) ** 2), streck = brus(a * 0.9 + n, h * 7.5, 2), grov = brus(a * 2.2, h * 3 + n, 5), nere = Math.max(0, 1 - (h - y) / 0.9);
    return c.set(streck > 0.63 - nere * 0.1 || grov > 0.74 - nere * 0.2 ? '#4b4149' : streck < 0.38 ? '#e2dcd1' : '#fffaf0');
  });
  const grenar = KRONA.slice(1).map(([x, h, z]) => ror([[0.16, h - 1.15, 0], [x * 0.5, h - 0.55, z * 0.5], [x, h - 0.1, z]].map(([p, q, r]) => [p, y + q, r] as P3), 0.04, '#e9e1d4', 6, 5));
  const krona = KRONA.map(([x, h, z, r], k) => lovtuva(r, n + k, LOV, 0.92, 2).translate(x, y + h, z));
  // De hängande kvistarna är för tunna för en kontur.
  const hangen = Array.from({ length: 26 }, (_, k) => { const [x, h, z, R] = KRONA[k % 8], a = slump(n, k) * 2 * P, r = R * (0.72 + slump(k, n) * 0.3); return pa(utanVaj(stra(0.75 + slump(n, k + 9) * 0.6, 0.08, LOV[k % 3], 0.085, new THREE.Color(LOV[1]), [3, 3])), x + Math.cos(a) * r, y + h - R * 0.2, z + Math.sin(a) * r, [P, a, 0]); });
  return { stort: [vajande(ihop([naver, ...grenar, ...krona].map((g) => kantad(g))), y + 5.4, 0.045)], smatt: [vajande(ihop(hangen), y + 5.4, 0.045)] };
}
/** Rönnen: en rund, mörkare krona full av röda bärklasar. Bären är för små för kontur och skugga. */
function ronn(y: number, n: number): Trad {
  const c = new THREE.Color(), LOV = ['#3b7a38', '#5c9d43', '#90bf54'], KRONA: [number, number, number, number][] = [[0.1, 4.3, 0, 1.15], [-1.05, 3.45, 0.3, 1.02], [1.1, 3.4, 0.2, 1.05], [0, 3.35, -1, 1], [0.1, 3.1, 1.05, 0.98]];
  const bark = stam(y - 0.2, y + 3.4, 0.23, 0.15, n, (x, h, z) => { const f = brus(x * 6 + n, h * 1.6, z * 6); return c.set(f > 0.6 ? '#7a6658' : f < 0.4 ? '#a8937f' : '#927d6b'); });
  const grenar = KRONA.slice(1).map(([x, h, z]) => ror([[0.05, h - 1.6, 0], [x * 0.5, h - 0.8, z * 0.5], [x, h - 0.2, z]].map(([p, q, r]) => [p, y + q, r] as P3), 0.07, '#927d6b', 6, 6));
  const krona = KRONA.map(([x, h, z, r], k) => lovtuva(r, n + k, LOV, 0.82).translate(x, y + h, z));
  // Klasarna sitter på kronans utsida, mest på den sida som vetter mot kameran.
  const bar = Array.from({ length: 21 }, (_, k) => {
    const [x, h, z, R] = KRONA[k % 5], a = (k % 3 ? 0.25 + slump(n, k + 3) * (P - 0.5) : slump(n, k + 3) * 2 * P), l = -0.35 + slump(k, n + 2) * 0.95, q = R * 1.04 * Math.cos(l);
    return ihop([[0, 0, 0], [0.13, 0.03, 0.05], [-0.12, -0.02, 0.06], [0.03, -0.13, 0.08], [0.02, 0.09, 0.09]].map(([u, v, w], j) => boll(0.088, j % 2 ? '#ff6a3c' : '#e23b2e', 6).translate(u, v, w))).rotateY(P / 2 - a).translate(x + Math.cos(a) * q, y + h + Math.sin(l) * R * 0.82, z + Math.sin(a) * q);
  });
  return { stort: [vajande(ihop([bark, ...grenar, ...krona].map((g) => kantad(g))), y + 4.6, 0.035)], smatt: [vajande(ihop(bar), y + 4.6, 0.035)] };
}
/** En åkerholme: en gräskulle med stenar i kanten och ett träd mitt på. Den har bonden alltid plöjt runt. */
const holme = (trad: (y: number, n: number) => Trad) => (b: number, topp: number, n: number): Delar => {
  const R = b / 2, c = new THREE.Color(), V = 54, ut = (a: number, y: number, k: number): P3 => { const r = R * k * (1 + 0.045 * Math.sin(a * 2 + n) + 0.03 * Math.sin(a * 5 + n * 2)); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  const kulle = farga(hud(Array.from({ length: V }, (_, i) => { const a = (-i / V) * 2 * P; return [ut(a, -0.08, 1.14), ut(a, topp * 0.22, 1.06), ut(a, topp * 0.6, 1), ut(a, topp * 0.88, 0.95), ut(a, topp, 0.86), ut(a, topp + 0.012, 0.5), [0, topp + 0.015, 0] as P3]; })), (x, y, z) => {
    const f = brus(x * 1.5 + n, y * 2, z * 1.5);
    if (y > topp - 0.05) return c.set(f > 0.58 ? '#b5dc6c' : f < 0.4 ? '#83bd4b' : '#9bd05b');
    return c.set(y < 0.12 ? '#8a9a45' : f > 0.55 ? '#8bb84a' : '#6f9f3f');
  });
  // Stenarna som har plockats upp ur åkern i hundra år ligger runt kanten, de största nertill.
  const stenar = Array.from({ length: 15 }, (_, k) => { const a = (k / 15) * 2 * P + (slump(n, k) - 0.5) * 0.3, r = 0.24 + slump(n, k + 20) ** 1.4 * 0.5, h = k % 3 ? r * 0.35 : topp * (0.35 + slump(k, n) * 0.4), [x, , z] = ut(a, 0, k % 3 ? 1.08 : 0.99); return pa(sten(r, n + k, ['#c3bbac', '#aca496', '#a7a9ad', '#cdbfa6'][k % 4]), x, h, z, [0, k, 0], [1.2, 0.85, 1]); });
  const t = trad(topp, n);
  return {
    stort: [kulle, ...stenar, ...t.stort],
    smatt: [
      ...t.smatt,
      ...Array.from({ length: 9 }, (_, k) => { const a = slump(n, k + 50) * 2 * P, r = R * (0.3 + slump(k, n + 3) * 0.5); return pa(angsblomma(0.24 + slump(n, k) * 0.2, ['#fffdf4', '#ffd94a', '#ff8fa3', '#8fb0ff'][k % 4]), Math.cos(a) * r, topp, Math.sin(a) * r, [0, k, 0]); }),
      ...Array.from({ length: 13 }, (_, k) => k).flatMap((k) => { const a = (k / 13) * 2 * P, [x, , z] = ut(a, 0, k % 2 ? 1.12 : 0.86); return [-1, 0, 1].map((i) => pa(stra(0.36 + slump(k, i + n) * 0.4, i * 0.16, GRON[(k + i + 3) % 3], 0.06, undefined, [3, 3]), x + i * 0.09, k % 2 ? -0.02 : topp - 0.04, z, [0, a, 0])); }),
    ],
  };
};

const plank = (n: number) => ['#d9a566', '#c98d52', '#e0b073', '#cf9a5c'][Math.floor(slump(n, 3) * 4)];
/** En stor kabeltrumma av trä som ligger ner, med den orange kabeln kvar runt mitten. */
export function kabeltrumma(b: number, topp: number, n: number): Delar {
  const R = b / 2, del: G[] = [];
  for (const y of [0.1, topp - 0.1]) {
    const c = new THREE.Color();
    del.push(pa(farga(new THREE.CylinderGeometry(R, R, 0.2, 48, 1), (x, _y, z) => { const i = Math.floor((x + 9) / 0.42), f = ((x + 9) / 0.42) % 1; return c.set(plank(i + n)).multiplyScalar(f < 0.1 || f > 0.92 ? 0.62 : 0.92 + 0.16 * brus(x * 3, 1, z * 0.8 + i)); }), 0, y, 0), pa(ring(R - 0.01, 0.045, '#8a8f9c'), 0, y + 0.06, 0, [P / 2, 0, 0]), pa(ring(R - 0.01, 0.045, '#8a8f9c'), 0, y - 0.06, 0, [P / 2, 0, 0]));
  }
  // Kabeln ligger i varv, och en bit hänger löst.
  for (let i = 0; i < 6; i++) del.push(pa(ring(R * 0.66 + (i % 2) * 0.05, 0.105, i % 2 ? '#ff7a1f' : '#ff8f3a'), 0, 0.31 + (i * (topp - 0.62)) / 5, 0, [P / 2, 0, 0]));
  const a = 0.7 + n;
  del.push(cyl(R * 0.62, R * 0.62, topp - 0.4, '#b5551a', 26).translate(0, topp / 2, 0), pa(cyl(0.24, 0.24, 0.02, '#5b3a22', 18), 0, topp + 0.002, 0));
  for (let i = 0; i < 6; i++) del.push(pa(cyl(0.07, 0.07, 0.05, '#6c717d', 8), Math.cos(i * 1.047) * R * 0.55, topp + 0.01, Math.sin(i * 1.047) * R * 0.55));
  del.push(ror([[Math.cos(a) * R * 0.7, 0.5, Math.sin(a) * R * 0.7], [Math.cos(a) * R * 1.02, 0.3, Math.sin(a) * R * 1.02], [Math.cos(a + 0.2) * R * 1.22, 0.1, Math.sin(a + 0.2) * R * 1.22], [Math.cos(a + 0.5) * R * 1.3, 0.09, Math.sin(a + 0.5) * R * 1.3]], 0.1, '#ff8f3a', 14));
  return { stort: del, smatt: [] };
}
/** Trälådor på varandra, lite snett ställda. */
export function lador(b: number, topp: number, n: number): Delar {
  const antal = Math.max(1, Math.round(topp / 1.4)), h = topp / antal, del: G[] = [];
  for (let i = 0; i < antal; i++) {
    const B = b * (i === antal - 1 ? 0.97 : 1), lad: G[] = [lada(B - 0.16, h - 0.1, B - 0.16, '#a8713f', 0.03)], k = 0.2;
    for (let v = 0; v < 4; v++) {
      const sida: G[] = [];
      for (let r = 0; r < 3; r++) sida.push(pa(lada(B - 0.1, (h - 0.1) / 3 - 0.05, 0.1, plank(n + i * 5 + v * 3 + r), 0.03), 0, ((r - 1) * (h - 0.1)) / 3, B / 2 - 0.09));
      for (const s of [-1, 1]) sida.push(pa(lada(k, h, 0.12, '#e6bb82', 0.03), s * (B / 2 - k / 2), 0, B / 2 - 0.05), pa(lada(B - k * 2, k * 0.9, 0.12, '#e6bb82', 0.03), 0, s * (h / 2 - k * 0.45), B / 2 - 0.05));
      sida.push(pa(lada(Math.hypot(B - k * 2, h - k * 2) - 0.1, k * 0.8, 0.1, '#ddb076', 0.03), 0, 0, B / 2 - 0.045, [0, 0, (v % 2 ? 1 : -1) * Math.atan2(h - k * 2, B - k * 2)]));
      lad.push(...sida.map((g) => g.rotateY((v * P) / 2)));
    }
    for (let r = 0; r < 5; r++) lad.push(pa(lada(B / 5 - 0.04, 0.1, B, plank(n + r + i * 7), 0.03), ((r + 0.5) / 5 - 0.5) * B, h / 2 - 0.045, 0));
    del.push(...lad.map((g) => pa(g, 0, (i + 0.5) * h, 0, [0, (slump(n, i + 3) - 0.5) * (i ? 0.3 : 0.08), 0])));
  }
  return { stort: del, smatt: [] };
}
/** Två stora betongrör med en lastpall ovanpå. Öppningarna vetter mot kameran. */
export function rorhog(b: number, topp: number, n: number): Delar {
  const r = Math.min(b / 4, (topp - 0.16) / 2), del: G[] = [];
  for (const s of [-1, 1]) {
    const x = s * (b / 4), hal = ihop([farga(new THREE.CylinderGeometry(r, r, b, 34, 1, true), '#aeb3bd'), farga(new THREE.CylinderGeometry(r - 0.13, r - 0.13, b, 34, 1, true).scale(-1, 1, 1), '#4a4452'), ...[-1, 1].map((k) => pa(farga(new THREE.TorusGeometry(r - 0.065, 0.075, 10, 34), '#c8ccd5'), 0, (k * b) / 2, 0, [P / 2, 0, 0])), ...[-0.3, 0.3].map((k) => pa(ring(r + 0.01, 0.04, '#8b909c'), 0, k * b, 0, [P / 2, 0, 0]))]);
    del.push(pa(hal, x, r, 0, [P / 2, 0, 0]));
  }
  for (let i = 0; i < 6; i++) del.push(pa(lada(b / 6 - 0.05, 0.1, b, plank(n + i), 0.03), ((i + 0.5) / 6 - 0.5) * b, topp - 0.05, 0));
  for (const z of [-0.36, 0, 0.36]) del.push(pa(lada(b, 0.09, 0.22, '#a8713f', 0.03), 0, topp - 0.13, z * b));
  for (const s of [-1, 1]) del.push(pa(lada(0.34, 0.3, 0.5, '#8a5a34', 0.06), s * (b / 2 + 0.02), 0.13, b * 0.3, [0, 0, s * 0.5]), pa(lada(0.34, 0.3, 0.5, '#8a5a34', 0.06), s * (b / 2 + 0.02), 0.13, -b * 0.3, [0, 0, s * 0.5]));
  return { stort: del, smatt: [] };
}

/** En pumpa med djupa skåror. Med `platt` är den plan upptill, så att det går att stå på den. */
export function pumpform(R: number, h: number, n: number, platt = false, [V, varv] = [66, 16]): G {
  const c = new THREE.Color(), RIBB = 11, profil = Array.from({ length: varv + 1 }, (_, i) => i / varv);
  return farga(hud(Array.from({ length: V }, (_, i) => {
    const a = (-i / V) * 2 * P, rib = Math.abs(Math.sin((a * RIBB) / 2)) ** 0.62;
    return [...profil.map((u): P3 => {
      const v = u * P, ute = Math.sin(v) ** 0.72, djup = 1 - 0.13 * (1 - rib) * Math.min(1, ute * 1.4), r = R * ute * djup * (1 + 0.02 * Math.sin(a * 2 + n)), y = h * (0.5 - 0.5 * Math.cos(v)) * (1 - 0.07 * (1 - rib) * Math.sin(v * 0.5));
      return [Math.cos(a) * r, platt ? Math.min(y, h - 0.02 * (1 - rib)) : y - (u > 0.8 ? (u - 0.8) * h * 0.55 : 0), Math.sin(a) * r];
    })];
  })), (x, y, z) => {
    const a = Math.atan2(z, x), rib = Math.abs(Math.sin((a * RIBB) / 2)), f = brus(x * 1.4 + n, y * 0.7, z * 1.4);
    return c.set(rib < 0.28 ? '#d9641a' : f > 0.58 ? '#ffae4a' : f < 0.42 ? '#f08a22' : '#ff9a2e').lerp(new THREE.Color('#e8761c'), Math.max(0, 0.35 - y / h) * 1.2);
  });
}
const skaft = (s: number): G => ihop([ror([[0, -0.1, 0], [0.02, 0.22, 0], [0.12, 0.42, 0.04], [0.34, 0.52, 0.06]].map(([x, y, z]) => [x * s, y * s, z * s] as P3), 0.13 * s, '#5f9440', 8, 7), pa(cyl(0.12 * s, 0.32 * s, 0.16 * s, '#4d8a35', 9), 0, 0, 0)]);
/** Bladen och rankan runt en pumpa på marken. */
const ranka = (R: number, n: number, fin?: [number, number]): Delar => ({
  stort: Array.from({ length: 5 }, (_, k) => { const a = slump(n, k + 4) * 2 * P; return pa(utanVaj(storblad(0.75 + slump(k, n) * 0.35, 0.5, k % 2 ? '#5f9a34' : '#79b044', fin)), Math.cos(a) * R * 0.96, 0, Math.sin(a) * R * 0.96, [0, P / 2 - a, 0]); }),
  smatt: Array.from({ length: 12 }, (_, k) => { const a = slump(n, k + 20) * 2 * P; return pa(stra(0.34 + slump(n, k) * 0.3, 0.14, GRON[k % 3], 0.055), Math.cos(a) * R * 1.06, -0.02, Math.sin(a) * R * 1.06, [0, a, 0]); }),
});
/** En pumpa som är platt upptill, med skaftet på sniskan i kanten. */
export function pumpsteg(b: number, topp: number, n: number): Delar {
  const R = b / 2 + 0.12, r = ranka(R, n), a = -P / 2 - 0.5 + n;
  return { stort: [pumpform(R, topp, n, true), pa(skaft(0.9), Math.cos(a) * R * 0.62, topp - 0.03, Math.sin(a) * R * 0.62, [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]), ...r.stort], smatt: r.smatt };
}
/** En vanlig pumpa, som ligger på åkern. */
export function pumpa(R: number, n: number): Delar {
  const r = ranka(R, n, [7, 5]);
  return { stort: [pumpform(R, R * 1.45, n, false, [33, 8]), pa(skaft(R * 0.75), 0, R * 1.16, 0, [0.1, n, 0.15]), ...r.stort.slice(0, 3)], smatt: r.smatt.slice(0, 7) };
}
export const AVSATS = { bal: balen, balar: balstapel, rulle, bjork: holme(bjork), ronn: holme(ronn), trumma: kabeltrumma, lador, ror: rorhog, pumpa: pumpsteg };
