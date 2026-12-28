import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Rev } from '../varldar/korallrevet';
import { boll, farga, hud, ihop, pa, ror, slump, stra, vajande } from './former';
import type { Havspensel } from './havsfarg';
import { stenform } from './revform';

/** Revet: stenarna med sina koraller, svampdjuren, tången och allt annat som växer på botten. Inget är det andra likt. */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, { sin, cos } = Math;
export const KORALL = ['#ff7d73', '#ffb03b', '#ff8fc0', '#b48cf2', '#7fe0c4', '#ffd84d'];
export const BERG = ['#7f7cb8', '#6d74ac', '#8b7bb0', '#6b80ad'];
const TANG = ['#3fae7a', '#66c98a', '#2f9a78'];
const varv = <T>(n: number, f: (a: number) => T) => Array.from({ length: n }, (_, i) => f(-(i / n) * 2 * P));
const mjuk = (a: number, b: number, v: number) => { const q = Math.max(0, Math.min(1, (v - a) / (b - a))); return q * q * (3 - 2 * q); };

// ---------- Korallerna, h höga och med foten i origo ----------
/** Grenkorall: tjocka grenar som delar sig, med runda ljusa toppar. */
export function grenkorall(h: number, f: string, n: number): G {
  const ljus = new THREE.Color(f).lerp(new THREE.Color('#fff0c8'), 0.42), bas = new THREE.Color(f), c = new THREE.Color(), delar: G[] = [], ton = (_x: number, y: number) => c.copy(bas).multiplyScalar(0.72 + 0.28 * Math.min(1, y / (h * 0.5))).lerp(ljus, mjuk(h * 0.55, h, y) * 0.5);
  const gren = (fran: P3, a: number, ut: number, l: number, r: number, djup: number) => {
    const till: P3 = [fran[0] + cos(a) * ut * l, fran[1] + l * (1 - ut * 0.35), fran[2] + sin(a) * ut * l], mitt: P3 = [(fran[0] + till[0]) / 2 + cos(a) * l * 0.1, (fran[1] + till[1]) / 2 - l * 0.05, (fran[2] + till[2]) / 2 + sin(a) * l * 0.1];
    delar.push(ror([fran, mitt, till], r, ton, 3, 5), pa(boll(r * (djup ? 1.08 : 1.5), djup ? ton : () => ljus, djup ? 5 : 6), ...till));
    if (djup) for (let k = 0; k < 2; k++) gren(till, a + (k ? 0.75 : -0.65) + (slump(n, k + djup * 3) - 0.5) * 0.6, 0.35 + slump(n, k + djup) * 0.35, l * (0.62 + slump(n, k + 9) * 0.2), r * 0.82, djup - 1);
  };
  const antal = 3;
  for (let k = 0; k < antal; k++) gren([0, -0.04, 0], (k / antal) * 2 * P + slump(n, k) * 0.8, k ? 0.42 : 0.08, h * (k ? 0.45 : 0.56), h * 0.085, 1);
  return ihop(delar);
}
/** Hjärnkorall: ett klot med slingrande fåror. */
export function hjarnkorall(r: number, f: string, n: number): G {
  const bas = new THREE.Color(f), mork = bas.clone().multiplyScalar(0.62), ljus = bas.clone().lerp(new THREE.Color('#fff2dc'), 0.35), c = new THREE.Color(), g = new THREE.SphereGeometry(r, 15, 8, 0, 2 * P, 0, P * 0.62), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + (brus(p.getX(i) / r * 1.6 + n, p.getY(i) / r * 1.6, p.getZ(i) / r * 1.6) - 0.5) * 0.2; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.82, p.getZ(i) * k); }
  g.computeVertexNormals();
  return farga(g, (x, y, z) => { const v = Math.abs(sin((x / r) * 9 + 4 * brus((x / r) * 2 + n, (y / r) * 2, (z / r) * 2)) * cos((z / r) * 8 + 5 * brus((z / r) * 2, n, (x / r) * 2))); return c.copy(v < 0.3 ? mork : v > 0.62 ? ljus : bas); });
}
/** Rörsvampar: en klunga rör som är öppna upptill. */
export function rorsvamp(h: number, f: string, n: number): G {
  const bas = new THREE.Color(f), mork = bas.clone().multiplyScalar(0.4), ljus = bas.clone().lerp(new THREE.Color('#fff6e8'), 0.4), c = new THREE.Color(), antal = 3 + Math.floor(slump(n, 4) * 3);
  return ihop(Array.from({ length: antal }, (_, k) => {
    const l = h * (k ? 0.5 + slump(n, k) * 0.4 : 1), r = h * (0.13 + slump(n, k + 7) * 0.04), a = slump(n, k + 3) * 6.3, ut = k ? r * 1.7 : 0;
    const g = farga(hud(varv(8, (v): P3[] => ([[0.8, 0], [0.92, 0.4], [1.05, 0.8], [1.28, 0.97], [1.22, 1.02], [0.86, 0.98], [0.7, 0.7]] as const).map(([q, y]): P3 => [cos(v) * r * q, y * l, sin(v) * r * q]))), (x, y, z) => c.copy(Math.hypot(x, z) < r * 0.88 && y > l * 0.6 ? mork : bas).lerp(ljus, y > l * 0.93 && Math.hypot(x, z) > r * 0.9 ? 0.8 : 0.35 * (y / l)));
    return pa(g, cos(a) * ut, 0, sin(a) * ut, [sin(a) * 0.22 * (k ? 1 : 0), 0, -cos(a) * 0.22 * (k ? 1 : 0)]);
  }));
}
/** Solfjäderskorall: en bred skiva med ådror och flikig kant, som vajar i dyningen. */
export function solfjader(h: number, f: string, n: number): G {
  const N = 26, R = 5, bas = new THREE.Color(f), adra = bas.clone().multiplyScalar(0.62), ljus = bas.clone().lerp(new THREE.Color('#fff4e2'), 0.5), c = new THREE.Color(), HALV = 1.18;
  const rand = (a: number) => h * (0.97 - 0.16 * (a / HALV) ** 2 + 0.05 * sin(a * 9 + n) + 0.035 * sin(a * 21 + n * 2)), punkt = (a: number, v: number, sida: number): P3 => { const r = 0.1 * h + (rand(a) - 0.1 * h) * v, x = sin(a) * r * 1.06, y = 0.1 * h + cos(a) * r; return [x, y, 0.32 * x * x / h + 0.05 * h * sin(a * 3 + n) * v + sida * 0.045 * h * Math.sqrt(Math.max(0, 1 - v ** 6)) + sida * 0.012]; };
  // Framsidan ut till kanten och baksidan tillbaka, rad för rad från ena sidan till den andra.
  const rader = Array.from({ length: N + 1 }, (_, i) => { const a = -HALV + (2 * HALV * i) / N, k = i === 0 || i === N ? 0.25 : 1; return [...Array.from({ length: R + 1 }, (_, j) => punkt(a, j / R, k)), ...Array.from({ length: R + 1 }, (_, j) => punkt(a, 1 - j / R, -k))]; });
  return vajande(ihop([
    farga(hud(rader, true, false), (x, y) => { const a = Math.atan2(x, y - 0.1 * h), r = Math.hypot(x, y - 0.1 * h) / h; return c.copy(bas).lerp(adra, mjuk(0.35, 0.8, Math.abs(sin(a * 11 + 0.5 * sin(r * 8 + n)))) * 0.7).lerp(ljus, mjuk(0.72, 0.98, r) * 0.65); }),
    ror([[0, -0.1, 0], [0, h * 0.1, 0], [0, h * 0.26, 0]], h * 0.05, adra.getStyle(), 3, 6),
  ]), h, 0.03);
}
/** Bordskorall: en tjock stam som breder ut sig till en stor flikig skiva, där hundarna kan stå. Små hyllor växer på stammen. */
export function bordkorall(r: number, topp: number, n: number, f: string): G {
  const bas = new THREE.Color(f), ljus = bas.clone().lerp(new THREE.Color('#fff4e0'), 0.6), mork = bas.clone().multiplyScalar(0.5), knopp = bas.clone().lerp(new THREE.Color('#ffe08a'), 0.55), c = new THREE.Color();
  const flik = (a: number, m: number) => 1 + m * (0.07 * sin(a * 5 + n) + 0.04 * sin(a * 8 + n * 2) + 0.014 * sin(a * 13 + 1)), T = Math.min(0.5, topp * 0.3);
  const g = hud(varv(Math.round(40 + r * 14), (a): P3[] => {
    const q = (k: number, y: number, m: number): P3 => { const R = r * k * flik(a, m) * (1 + (1 - m) * 0.06 * sin(a * 11 + n)); return [cos(a) * R, y, sin(a) * R]; };
    return [q(0.86, -0.2, 0), q(0.72, topp * 0.16, 0), q(0.62, topp * 0.45, 0), q(0.7, topp * 0.68, 0.2), q(0.9, topp - T * 0.8, 0.7), q(1.02, topp - T * 0.42, 1), q(1.045, topp - T * 0.2, 1), q(1.01, topp - 0.03, 1), q(0.9, topp, 0.9), q(0.5, topp, 0.4), q(0.001, topp, 0)];
  }));
  const hatt = farga(g, (x, y, z) => {
    const d = Math.hypot(x, z) / r, a = Math.atan2(z, x);
    // Undersidan har lameller, ovansidan ljusa knoppar och kanten är nästan vit.
    if (y < topp - T * 0.3) return c.copy(mork).lerp(bas, mjuk(0, topp, y) * 0.75 + (sin(a * 26 + n) > 0.2 ? 0.25 : 0));
    return c.copy(bas).lerp(ljus, mjuk(0.86, 1, d) * 0.95).lerp(knopp, d < 0.86 && brus(x * 3.1 + n, 2, z * 3.1) > 0.6 ? 0.75 : 0);
  });
  const hyllor = topp < 2 ? [] : Array.from({ length: 4 }, (_, k) => {
    const a = 0.5 + k * 1.25 + slump(n, k) * 0.5, y = topp * (0.22 + 0.13 * k), R = r * (0.42 - k * 0.03), h = new THREE.SphereGeometry(1, 16, 8), p = h.attributes.position;
    for (let i = 0; i < p.count; i++) { const b = Math.atan2(p.getZ(i), p.getX(i)), m = 1 + 0.08 * sin(b * 6 + k) + 0.05 * sin(b * 11 + n); p.setXYZ(i, p.getX(i) * R * m, p.getY(i) * 0.17 + Math.hypot(p.getX(i), p.getZ(i)) ** 2 * 0.16, p.getZ(i) * R * m); }
    h.computeVertexNormals();
    return pa(farga(h, (x, yy, z) => c.copy(yy < 0.06 ? mork : bas).lerp(ljus, mjuk(0.75, 1.02, Math.hypot(x, z) / R) * 0.9)), cos(a) * r * 0.74, y, sin(a) * r * 0.74);
  });
  return ihop([hatt, ...hyllor]);
}
/** En havsanemon: en rund fot med en krans av tjocka armar med ljusa knoppar, som böljar. */
export function anemon(r: number, f: string, n: number): G {
  const bas = new THREE.Color(f), fot = bas.clone().multiplyScalar(0.66), ljus = bas.clone().lerp(new THREE.Color('#fff4e2'), 0.72), c = new THREE.Color();
  const arm = (a: number, ut: number, l: number): G => {
    // Fem ringar: smal vid foten, tjockast i knoppen och rund i toppen.
    const vid = (q: number): P3 => [cos(a) * r * (0.24 + ut * q * q), r * 0.36 + l * (q - 0.22 * ut * q * q), sin(a) * r * (0.24 + ut * q * q)];
    const g = hud(([[0, 0.095], [0.42, 0.082], [0.78, 0.1], [0.93, 0.105], [1.02, 0.004]] as const).map(([q, t]) => { const [x, y, z] = vid(q); return Array.from({ length: 5 }, (_, i): P3 => { const v = -(i / 5) * 2 * P; return [x + cos(v) * t * r * 1.5, y, z + sin(v) * t * r * 1.5]; }); }), true, true);
    return farga(g, (_x, y) => c.copy(bas).lerp(ljus, mjuk(0.55, 0.85, (y - r * 0.36) / l)));
  };
  return vajande(ihop([
    farga(new THREE.SphereGeometry(r * 0.52, 9, 6).scale(1, 0.82, 1).translate(0, r * 0.12, 0), (_x, y) => c.copy(fot).lerp(bas, mjuk(0, r * 0.5, y))),
    ...Array.from({ length: 6 }, (_, k) => arm((k / 6) * 2 * P + n, 0.62 + 0.12 * (k % 2), r * (0.86 + slump(n, k) * 0.2))), ...Array.from({ length: 4 }, (_, k) => arm((k / 4) * 2 * P + n + 0.4, 0.2, r * (1.12 + slump(n, k + 9) * 0.2))),
  ]), r * 1.6, 0.05);
}
/** En tuva sjögräs. */
export const sjogras = (h: number, n: number, antal = 7): G[] => Array.from({ length: antal }, (_, k) => { const a = slump(n, k) * 6.3, l = h * (0.55 + slump(n, k + 20) * 0.6); return pa(vajande(stra(l, (slump(n, k + 8) - 0.3) * 0.5 * h, TANG[k % 3], 0.06 + 0.02 * h, new THREE.Color('#c4f2b0'), [3, 3]), l, 0.16), cos(a) * 0.09 * antal ** 0.6, -0.03, sin(a) * 0.09 * antal ** 0.6, [0, a, 0]); });
/** Högt band av kelp med blad på båda sidor. Växer där ingen går. */
export function kelp(h: number, n: number): G {
  const f = TANG[Math.floor(slump(n, 1) * 3)], mork = new THREE.Color(f).multiplyScalar(0.62), ljus = new THREE.Color('#b9ea8a'), bas = new THREE.Color(f), c = new THREE.Color(), blad = Math.round(h * 1.3), vid = (y: number): P3 => [sin(y * 0.55 + n) * 0.34, y, cos(y * 0.4 + n * 2) * 0.24];
  // Stjälken smalnar av, och det sista bladet växer rakt upp ur spetsen. Annars ser den avklippt ut med ett löst blad ovanför.
  const stjalk = ror(Array.from({ length: 6 }, (_, i) => vid((h * i) / 5)), 0.055, '#3f8a5c', 8, 4), sp = stjalk.attributes.position;
  for (let i = 0; i < sp.count; i++) { const y = Math.min(h, Math.max(0, sp.getY(i))), [x, , z] = vid(y), k = 1 - 0.65 * mjuk(0.3, 1, y / h); sp.setX(i, x + (sp.getX(i) - x) * k), sp.setZ(i, z + (sp.getZ(i) - z) * k); }
  return vajande(ihop([
    stjalk,
    ...Array.from({ length: blad }, (_, i) => {
      const sist = i === blad - 1, y = 0.5 + ((h - 0.58) * i) / (blad - 1), s = i % 2 ? 1 : -1, l = 0.95 - 0.45 * (i / blad) + slump(n, i) * 0.3, g = new THREE.SphereGeometry(0.5, 5, 5).scale(0.32, l, 0.06).translate(0, l / 2, 0), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const q = p.getY(k) / l; p.setZ(k, p.getZ(k) + sin(q * 6 + n) * 0.07); p.setX(k, p.getX(k) + q * q * 0.25 * s); }
      g.computeVertexNormals();
      const [x, , z] = vid(y);
      return pa(farga(g, (_x, yy) => c.copy(mork).lerp(bas, mjuk(0, 0.4, yy / l)).lerp(ljus, mjuk(0.5, 1, yy / l) * 0.45)), x, y, z, sist ? [0.1, slump(n, 60) * 3, -s * 0.2] : [slump(n, i + 40) * 0.7 - 0.2, slump(n, i + 60) * 1.6 - 0.8, -s * (0.85 + slump(n, i + 80) * 0.4)]);
    }),
  ]), h, 0.075);
}
/** En sjöstjärna med fem runda armar. */
export function sjostjarna(r: number, f: string): G {
  const ljus = new THREE.Color(f).lerp(new THREE.Color('#fff2dc'), 0.6), bas = new THREE.Color(f), c = new THREE.Color(), g = farga(new THREE.CylinderGeometry(r, r * 1.02, 1, 30, 2), '#fff'), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z) / r, a = Math.atan2(z, x), arm = 0.4 + 0.6 * Math.max(0, cos(a * 5 * 0.5) ** 2) ** 1.5;
    p.setXYZ(i, x * arm, (p.getY(i) > 0 ? 0.09 + 0.17 * (1 - d * 0.75) : 0) * r * 1.4, z * arm);
  }
  g.computeVertexNormals();
  return farga(g, (x, y, z) => { const a = Math.atan2(z, x), d = Math.hypot(x, z) / r; return c.copy(bas).lerp(ljus, y > 0.05 * r && Math.abs(sin(a * 2.5)) < 0.16 && Math.floor(d * 9) % 2 ? 0.95 : 0); });
}

// ---------- Reven ----------
/** En bukett: en stor korall i mitten och några mindre runt om, med tång emellan. Allt ryms i kroppen. */
function bukett(q: Rev, n: number, pensel: Havspensel) {
  const r = q.b / 2, h = q.h - 0.3, y = q.topp - h - 0.06, f = (k: number) => KORALL[Math.floor(slump(n, k) * KORALL.length)], dit = (g: G, x = 0, z = 0) => g.translate(q.x + x, y, q.z + z);
  const stor = [grenkorall, rorsvamp, solfjader, grenkorall][Math.floor(slump(n, 1) * 4)];
  pensel.stort(q.z, dit(pa(stor(h, f(2), n), 0, 0, 0, [0, slump(n, 3) * 1.4 - 0.7, 0]), 0, -r * 0.2));
  for (let k = 0; k < 3; k++) {
    const a = 0.35 + k * 1.15 + slump(n, k + 4) * 0.5, l = r * 0.66, x = cos(a) * l, z = sin(a) * l, s = h * (0.42 + slump(n, k + 7) * 0.2);
    pensel.stort(q.z, dit([(): G => hjarnkorall(Math.min(r * 0.46, s * 0.62), f(k + 10), n + k), (): G => rorsvamp(s, f(k + 10), n + k), (): G => grenkorall(s * 1.1, f(k + 10), n + k)][(n + k) % 3](), x, z));
  }
  pensel.smatt(q.z, ...sjogras(0.5 + h * 0.3, n, 6).map((g) => dit(g, r * 0.7, -r * 0.35)), ...sjogras(0.4 + h * 0.3, n + 50, 5).map((g) => dit(g, -r * 0.72, -r * 0.2)));
}
/** Ett fristående block av revet, med samma kropp som i reglerna. */
export function revblock(q: Rev, n: number, pensel: Havspensel) {
  if (q.slag === 'bukett') return bukett(q, n, pensel);
  if (q.slag === 'bord') return pensel.stort(q.z, bordkorall(q.b / 2, q.topp, n, ['#ff6f61', '#b06cf0', '#ff9a3c'][n % 3]).translate(q.x, 0, q.z));
  pensel.stort(q.z, stenform(q.x, q.z, q.b / 2, q.topp, q));
}

/** Det som växer längs hela vägen: på sanden, uppe på reven, och de stora korallerna och kelpen i sluttningarna där ingen kommer åt. fri(x, z) är sant där det ska vara tomt och hojd(x, z) är hur hög marken är. */
export function vaxtlighet(pensel: Havspensel, fran: number, till: number, halv: number, hojd: (x: number, z: number) => number | null, fri: (x: number, z: number) => boolean) {
  for (let z = fran, n = 0; z > till; z -= 1.55, n++) for (const s of [-1, 1]) {
    // Där hundarna går: bara sådant som är lågt eller mjukt, så att ingen fastnar.
    for (let k = 0; k < 2; k++) {
      const x = s * (k ? 3.4 + slump(n, s + 60) * 5 : 6.4 + slump(n, s + 2) * 6.6), zz = z + slump(n, s + 5 + k * 40) * 1.4, typ = slump(n, s + 9 + k * 40), m = n * 3 + s + k, y = hojd(x, zz);
      if (y === null || fri(x, zz) || (k && typ > 0.75)) continue;
      if (typ < 0.46) pensel.smatt(zz, ...sjogras(0.5 + slump(m, s) * 0.55, m, 7).map((g) => g.translate(x, y, zz)));
      else if (typ < 0.6) for (const [dx, dz] of [[0, 0], [0.7, 0.35], [-0.55, 0.5]]) pensel.smatt(zz, ...sjogras(0.6 + slump(m, dx) * 0.7, m + dx * 9, 5).map((g) => g.translate(x + dx, y, zz + dz)));
      else if (typ < 0.74 && y < 0.05) pensel.smatt(zz, pa(sjostjarna(0.32 + slump(m, s) * 0.16, KORALL[Math.floor(slump(m, 1) * 4)]), x, 0, zz, [0, m, 0]));
      else if (typ < 0.9) pensel.smatt(zz, anemon(0.34, KORALL[(m + 8) % 4], m).translate(x, y - 0.02, zz));
      // Aldrig gula: då syns bara linjen mot sanden.
      else pensel.stort(zz, pa(hjarnkorall(0.2 + slump(m, s) * 0.09, KORALL[[0, 2, 3, 4][(m + 8) % 4]], m), x, y + 0.06, zz));
    }
    // Utanför banan är allt stort.
    if (n % 3 === 0) {
      const X = s * (halv + 1.6 + slump(n, s + 20) * 6.4), Y = hojd(X, z), t = slump(n, s + 24);
      if (Y === null) continue;
      if (t < 0.46) pensel.stort(z, kelp(3.4 + slump(n, s + 26) * 2.6, n * 5 + s).translate(X, Y - 0.15, z));
      else {
        const h = 1.2 + slump(n, s + 28) * 1.1, f = KORALL[Math.floor(slump(n, s + 30) * 6)];
        pensel.stort(z, pa(t < 0.66 ? grenkorall(h, f, n) : t < 0.8 ? solfjader(h * 1.2, f, n) : t < 0.92 ? rorsvamp(h, f, n) : hjarnkorall(h * 0.7, f, n), X, Y - 0.12, z, [0, slump(n, s) * 2, 0]));
      }
    }
  }
}
