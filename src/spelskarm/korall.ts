import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Block } from '../regler/bana';
import type { Rev } from '../varldar/korallrevet';
import { boll, farga, hud, ihop, pa, ror, slump, stra, vajande } from './former';
import type { Havspensel } from './havsfarg';
import { bottenhojd } from './havsbotten';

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
  const ljus = new THREE.Color(f).lerp(new THREE.Color('#fff6e8'), 0.55), bas = new THREE.Color(f), c = new THREE.Color(), delar: G[] = [], ton = (_x: number, y: number) => c.copy(bas).multiplyScalar(0.72 + 0.28 * Math.min(1, y / (h * 0.5))).lerp(ljus, mjuk(h * 0.55, h, y) * 0.5);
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
/** Solfjäderskorall: en tunn bred skiva med ådror, som vajar i dyningen. */
export function solfjader(h: number, f: string, n: number): G {
  const g = new THREE.SphereGeometry(0.5, 16, 8), p = g.attributes.position, bas = new THREE.Color(f), adra = bas.clone().multiplyScalar(0.6), ljus = bas.clone().lerp(new THREE.Color('#fff'), 0.45), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getY(i) + 0.42), k = 1 + 0.1 * sin(a * 11 + n) + 0.06 * sin(a * 5 + n * 2);
    p.setXYZ(i, p.getX(i) * 1.35 * h * k, (p.getY(i) + 0.5) * h * k + 0.06 * h, p.getZ(i) * 0.13 * h + (p.getX(i) ** 2) * 0.5 * h);
  }
  g.computeVertexNormals();
  return vajande(ihop([
    farga(g, (x, y) => { const a = Math.atan2(x, y + 0.02), r = Math.hypot(x, y) / h; return c.copy(bas).lerp(adra, mjuk(0.55, 0.9, Math.abs(sin(a * 13 + 0.7 * sin(r * 9)))) * 0.75).lerp(ljus, mjuk(0.8, 1.08, r) * 0.6); }),
    ror([[0, -0.1, 0], [0, h * 0.12, 0], [0, h * 0.3, 0]], h * 0.045, '#8d4a63', 3, 6),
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
/** En havsanemon: korta mjuka armar som böljar. */
export function anemon(r: number, f: string, n: number): G {
  const topp = new THREE.Color(f).lerp(new THREE.Color('#fff'), 0.7);
  return ihop([pa(boll(r * 0.62, new THREE.Color(f).multiplyScalar(0.7).getStyle(), 9), 0, r * 0.2, 0, [0, 0, 0], [1, 0.6, 1]),
    ...Array.from({ length: 11 }, (_, k) => { const a = k * 2.4 + n, ut = 0.15 + 0.85 * Math.sqrt(k / 11); return pa(vajande(stra(r * (1.05 - ut * 0.2), 0.1 + ut * 0.25, f, r * 0.15, topp, [4, 2]), r, 0.12), cos(a) * r * 0.5 * ut, r * 0.3, sin(a) * r * 0.5 * ut, [0, -a, 0]); })]);
}
/** En tuva sjögräs. */
export const sjogras = (h: number, n: number, antal = 7): G[] => Array.from({ length: antal }, (_, k) => { const a = slump(n, k) * 6.3, l = h * (0.55 + slump(n, k + 20) * 0.6); return pa(vajande(stra(l, (slump(n, k + 8) - 0.3) * 0.5 * h, TANG[k % 3], 0.06 + 0.02 * h, new THREE.Color('#c4f2b0'), [3, 3]), l, 0.16), cos(a) * 0.09 * antal ** 0.6, -0.03, sin(a) * 0.09 * antal ** 0.6, [0, a, 0]); });
/** Högt band av kelp med blad på båda sidor. Växer där ingen går. */
export function kelp(h: number, n: number): G {
  const f = TANG[Math.floor(slump(n, 1) * 3)], mork = new THREE.Color(f).multiplyScalar(0.62), ljus = new THREE.Color('#b9ea8a'), bas = new THREE.Color(f), c = new THREE.Color(), blad = Math.round(h * 1.3), vid = (y: number): P3 => [sin(y * 0.55 + n) * 0.34, y, cos(y * 0.4 + n * 2) * 0.24];
  return vajande(ihop([
    ror(Array.from({ length: 6 }, (_, i) => vid((h * i) / 5)), 0.055, '#3f8a5c', 8, 4),
    ...Array.from({ length: blad }, (_, i) => {
      const y = 0.5 + ((h - 0.4) * i) / (blad - 1), s = i % 2 ? 1 : -1, l = 0.95 - 0.45 * (i / blad) + slump(n, i) * 0.3, g = new THREE.SphereGeometry(0.5, 5, 5).scale(0.32, l, 0.06).translate(0, l / 2, 0), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const q = p.getY(k) / l; p.setZ(k, p.getZ(k) + sin(q * 6 + n) * 0.07); p.setX(k, p.getX(k) + q * q * 0.25 * s); }
      g.computeVertexNormals();
      const [x, , z] = vid(y);
      return pa(farga(g, (_x, yy) => c.copy(mork).lerp(bas, mjuk(0, 0.4, yy / l)).lerp(ljus, mjuk(0.5, 1, yy / l) * 0.45)), x, y, z, [slump(n, i + 40) * 0.7 - 0.2, slump(n, i + 60) * 1.6 - 0.8, -s * (0.85 + slump(n, i + 80) * 0.4)]);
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

// ---------- Stenarna ----------
/** Ett klot av revet: knöligt, mörkt vid foten och överväxt upptill. Ovansidan är plan på höjden topp, precis där hundarna landar. */
function revsten(r: number, topp: number, n: number, mur: boolean): G {
  const V = mur ? 21 : 24, skikt = mur ? 4 : topp > 3 ? 3 : topp > 1.5 ? 2 : 1, L = topp / skikt, bas = new THREE.Color(BERG[Math.floor(slump(n, 3) * 4)]), mork = bas.clone().multiplyScalar(0.52), ljus = bas.clone().lerp(new THREE.Color('#e6e2ff'), 0.35), c = new THREE.Color(), skorpa = [new THREE.Color(KORALL[Math.floor(slump(n, 11) * 5)]), new THREE.Color(KORALL[Math.floor(slump(n, 13) * 5)])], alg = new THREE.Color('#8fd6b0');
  const ut = (a: number, y: number, k: number, s: number): P3 => {
    const q = r * k * (1 + 0.05 * sin(a * 3 + n * 1.3 + s * 2) + 0.03 * sin(a * 5 + n * 2.1 + s * 3)), x = cos(a) * q, z = sin(a) * q, knol = 1 + (brus(x * 0.9 + n * 5, y * 1.1, z * 0.9 + n) - 0.5) * 0.22;
    return [x * knol, y, z * knol];
  };
  // Varje skikt buktar ut och möter nästa i en skåra. Foten breder ut sig i sanden.
  const g = hud(varv(V, (a) => [
    ...Array.from({ length: skikt }, (_, s): P3[] => {
      const y = s * L, k = 1.04 - (s / skikt) * (mur ? 0.05 : 0.1) + (slump(n, s + 30) - 0.5) * 0.07, fot = s ? 0.93 : 1.14, sist = s === skikt - 1;
      return [ut(a, y - (s ? 0 : 0.25), k * fot, s), ut(a, y + L * 0.22, k * (s ? 1.0 : 1.05), s), ut(a, y + L * 0.55, k * 1.04, s), ut(a, y + L * 0.84, k * (sist ? 0.99 : 0.98), s)];
    }).flat(),
    ut(a, topp - 0.09, 0.9, 9), ut(a, topp - 0.005, 0.74, 9), ut(a, topp, 0.4, 9), [0, topp, 0] as P3,
  ]));
  return farga(g, (x, y, z) => {
    const f = brus(x * 0.8 + n, y * 0.9, z * 0.8), flack = brus(x * 1.25 + n * 3, y * 1.25 + 4, z * 1.25), upp = mjuk(topp - 0.5, topp - 0.02, y);
    c.copy(mork).lerp(bas, mjuk(-0.1, Math.min(2.2, topp * 0.6), y)).lerp(ljus, mjuk(0.5, 0.75, f) * 0.6);
    if (flack > 0.6) c.lerp(skorpa[0], mjuk(0.6, 0.66, flack) * 0.75);
    else if (flack < 0.34) c.lerp(skorpa[1], mjuk(0.34, 0.28, flack) * 0.6);
    return c.lerp(alg, upp * 0.62);
  });
}

/** Ett block av revet med sina koraller. De växer längs kanten och på sidan som vetter mot kameran, aldrig där hundarna landar. */
export function revblock(q: Rev, n: number, pensel: Havspensel) {
  const r = q.b / 2, { topp } = q, dit = (g: G) => g.translate(q.x, 0, q.z), f = (k: number) => KORALL[Math.floor(slump(n, k) * KORALL.length)];
  if (q.slag === 'bord') {
    pensel.stort(q.z, dit(bordkorall(r, topp, n, ['#ff6f61', '#b06cf0', '#ff9a3c'][n % 3])));
    return;
  }
  const mur = q.slag === 'mur';
  pensel.stort(q.z, dit(revsten(mur ? r * 1.07 : r, topp, n, mur)));
  const fram = (k: number, y: number, ut = 0.96): [P3, number] => { const a = P / 2 + (slump(n, k + 50) - 0.5) * 2.5; return [[cos(a) * r * ut, y, sin(a) * r * ut], a]; };
  const satt = (g: G, [x, y, z]: P3, rot: P3 = [0, 0, 0]) => dit(pa(g, x, y, z, rot));
  // Uppe på kanten längst bak och åt sidorna: grenkoraller, solfjädrar och rör som bryter siluetten.
  const uppe = mur ? 3 : topp > 1 ? 2 : 1;
  for (let k = 0; k < uppe; k++) {
    const a = mur ? -0.4 - k * 1.1 - slump(n, k) * 0.5 : -0.5 - k * 1.5 - slump(n, k) * 0.7, d = r * 0.76, h = (mur ? 1 : 0.62) * (0.75 + slump(n, k + 70) * 0.6), typ = Math.floor(slump(n, k + 80) * 4), p: P3 = [cos(a) * d, topp - 0.08, sin(a) * d];
    pensel.stort(q.z, satt([grenkorall, solfjader, rorsvamp, (h_: number, f_: string, n_: number) => hjarnkorall(h_ * 0.55, f_, n_)][typ](h, f(k + 90), n * 7 + k), p, [0, slump(n, k) * 1.2 - 0.6, 0]));
  }
  // På sidan: fler ju högre stenen är.
  const antal = mur ? 5 : Math.round(topp * 0.9);
  for (let k = 0; k < antal; k++) {
    const [p, a] = fram(k, mur ? 0.8 + k * 1.35 : 0.3 + (k / antal) * topp * 0.75), h = 0.55 + slump(n, k + 120) * 0.5, typ = Math.floor(slump(n, k + 130) * 4);
    const lut: P3 = [0.75, P / 2 - a, 0], g = typ === 0 ? solfjader(h * 1.35, f(k + 140), n + k) : typ === 1 ? rorsvamp(h, f(k + 140), n + k) : typ === 2 ? hjarnkorall(h * 0.5, f(k + 140), n + k) : anemon(h * 0.55, f(k + 140), n + k);
    // Vriden så att den växer utåt från stenen.
    g.applyMatrix4(new THREE.Matrix4().makeRotationX(lut[0]));
    (typ === 3 ? pensel.smatt : pensel.stort)(q.z, satt(g, p, [0, lut[1], 0]));
  }
}

/** Det som växer längs hela vägen: på sanden nära reven, och de stora korallerna och kelpen i sluttningarna där ingen kommer åt. fri(x, z) är sant där sanden ska vara tom. */
export function vaxtlighet(pensel: Havspensel, fran: number, till: number, halv: number, block: readonly Block[], fri: (x: number, z: number) => boolean) {
  const rev = block.filter((q) => q.typ === 'hylla'), istenen = (x: number, z: number, m: number) => rev.some((q) => Math.hypot(q.x - x, q.z - z) < q.b / 2 + m);
  for (let z = fran, n = 0; z > till; z -= 1.55, n++) for (const s of [-1, 1]) {
    // Nära vägen: bara sådant som är lågt eller mjukt, så att ingen fastnar.
    for (let k = 0; k < 2; k++) {
      const x = s * (k ? 1.5 + slump(n, s + 60) * 6 : 5.6 + slump(n, s + 2) * 7.4), zz = z + slump(n, s + 5 + k * 40) * 1.4, typ = slump(n, s + 9 + k * 40), m = n * 3 + s + k;
      if (istenen(x, zz, 0.35) || fri(x, zz) || (k && typ > 0.75) || bottenhojd(x, zz, halv) < -0.1) continue;
      if (typ < 0.4) pensel.smatt(zz, ...sjogras(0.5 + slump(m, s) * 0.55, m, 7).map((g) => g.translate(x, 0, zz)));
      else if (typ < 0.52) for (const [dx, dz] of [[0, 0], [0.7, 0.35], [-0.55, 0.5]]) pensel.smatt(zz, ...sjogras(0.6 + slump(m, dx) * 0.7, m + dx * 9, 5).map((g) => g.translate(x + dx, 0, zz + dz)));
      else if (typ < 0.68) pensel.smatt(zz, pa(sjostjarna(0.32 + slump(m, s) * 0.16, KORALL[Math.floor(slump(m, 1) * 4)]), x, 0, zz, [0, m, 0]));
      else if (typ < 0.84) pensel.smatt(zz, anemon(0.34, KORALL[(m + 8) % 4], m).translate(x, -0.02, zz));
      else pensel.stort(zz, pa(hjarnkorall(0.2 + slump(m, s) * 0.16, KORALL[(m + 6) % 6], m), x, -0.03, zz));
    }
    // Utanför vägen reser sig botten. Där är allt stort.
    if (n % 3 === 0) {
      const X = s * (halv + 2.6 + slump(n, s + 20) * 7), Y = bottenhojd(X, z, halv) - 0.15, t = slump(n, s + 24);
      if (Y < -0.6) continue;
      if (t < 0.42) pensel.stort(z, kelp(4.4 + slump(n, s + 26) * 3.6, n * 5 + s).translate(X, Y, z));
      else {
        const h = 1.5 + slump(n, s + 28) * 1.3, f = KORALL[Math.floor(slump(n, s + 30) * 6)];
        pensel.stort(z, pa(t < 0.62 ? grenkorall(h, f, n) : t < 0.78 ? solfjader(h * 1.3, f, n) : t < 0.9 ? rorsvamp(h, f, n) : hjarnkorall(h * 0.8, f, n), X, Y, z, [0, slump(n, s) * 2, 0]));
      }
    }
  }
}
