import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { IS, SNO } from './fjallfarg';
import { boll, cyl, farga, hud, ihop, pa, piller, ring, slump, svarv } from './former';

/** Det som växer och står på fjället: snötyngda granar, stenar, drivor och lyktor. Allt är format för hand av mjuka, runda kroppar. */
type G = THREE.BufferGeometry;
type V = [number, number, number];
const VARV = Math.PI * 2;
const bland = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));

/** En svarvad form, oavsett om punkterna går uppifrån och ner eller tvärtom. */
export const svarva = (p: [number, number][], f: Parameters<typeof svarv>[1], n = 18): G => svarv(p[0][1] > p.at(-1)![1] ? [...p].reverse() : p, f, n);
/** Ett varv grenar som hänger ner: från toppen y1 och ut till kanten R vid y0. `flik` är hur djupa flikarna i kanten är. */
function kjol(y0: number, y1: number, R: number, nr: number, { flik = 0.2, till = 1, ut = 0, n = 20, under = 0.5 } = {}): G {
  const antal = 6 + (nr % 3), fas = slump(nr, 1) * 6, H = y1 - y0, rader: V[][] = [];
  const rad = (t: number, krymp = 1, ner = 0): V[] => Array.from({ length: n }, (_, k) => {
    const a = (k / n) * VARV, lob = 0.5 + 0.5 * Math.cos(a * antal + fas + Math.sin(a * 2 + fas) * 0.5), oj = 1 + (slump(nr, k * 3) - 0.5) * 0.07;
    const r = (R * t ** 0.82 * (1 + flik * (lob - 0.6) * t * t) * oj + ut * (0.4 + 0.6 * t)) * krymp;
    return [Math.sin(a) * r, y1 - H * t ** 1.2 - flik * 0.55 * R * lob * t ** 3 + ut * 1.1 * (1 - t * 0.55) + ner, Math.cos(a) * r];
  });
  for (const t of [0.02, 0.2, 0.42, 0.64, 0.84, 1]) rader.push(rad(t * till));
  // Kanten rullar in under grenarna.
  rader.push(rad(till * 0.97, 0.93, -0.05 - ut * 0.5), rad(till * 0.8, 0.9 * under + 0.3, 0.02));
  return hud(rader, true, false);
}
/** Snön på en gran, lager för lager, för sig: den rasar när någon skäller. */
export function gransno(h: number, nr: number, lager = 4): G {
  const del: G[] = [];
  for (let i = 0; i < lager; i++) {
    const f = i / lager, y0 = h * (0.17 + f * 0.72), y1 = y0 + h * (0.4 - f * 0.1), R = h * (0.33 - f * 0.22);
    del.push(farga(kjol(y0, Math.min(h * 1.0, y1), R, nr * 7 + i, { till: 0.8 + slump(nr, i) * 0.12, ut: 0.045 + h * 0.012, flik: 0.24 }), (_x, y) => bland(SNO.mellan, '#ffffff', (y - y0 + 0.1 * h) / (h * 0.2))));
  }
  del.push(pa(boll(h * 0.035, '#ffffff', 8), h * 0.012, h * 1.0, 0, [0, 0, 0.3], [1, 1.5, 1]));
  return ihop(del.map((g) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')));
}
export function granbarr(h: number, nr: number, lager = 4): G {
  const del: G[] = [farga(cyl(h * 0.035, h * 0.055, h * 0.36, '#6b4a3c', 9).translate(0, h * 0.14, 0), (_x, y) => bland('#4d3738', '#8a6250', y / (h * 0.3)))];
  for (let i = 0; i < lager; i++) {
    const f = i / lager, y0 = h * (0.17 + f * 0.72), y1 = Math.min(h * 0.99, y0 + h * (0.4 - f * 0.1)), R = h * (0.33 - f * 0.22);
    del.push(farga(kjol(y0, y1, R, nr * 7 + i), (x, y, z) => bland('#1d5058', '#3f9683', (Math.hypot(x, z) / R) * 0.9 - (y - y0) / h)));
  }
  return ihop(del.map((g) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')));
}
/** En hel gran med snö: varje varv grenar är vitt upptill och grönt längst ut. `grov` är för dem som står långt bort. */
export function gran(h: number, nr: number, lager = 4, grov = false): G[] {
  const n = grov ? 9 : 14, del: G[] = [farga(cyl(h * 0.035, h * 0.055, h * 0.36, '#6b4a3c', grov ? 5 : 7).translate(0, h * 0.14, 0), (_x, y) => bland('#4d3738', '#8a6250', y / (h * 0.3)))];
  for (let i = 0; i < lager; i++) {
    const f = i / lager, y0 = h * (0.17 + f * 0.72), y1 = Math.min(h * 0.99, y0 + h * (0.4 - f * 0.1)), R = h * (0.33 - f * 0.22), H = y1 - y0, antal = 5 + ((nr + i) % 3), fas = slump(nr * 7 + i, 1) * 6, snon = 0.76 + slump(nr, i) * 0.12, tjock = 0.04 + h * 0.011, rader: V[][] = [], farger: THREE.Color[] = [];
    const rad = (t: number, ut: number, krymp: number, ner: number, farg: THREE.Color) => {
      rader.push(Array.from({ length: n }, (_, k): V => {
        const a = (k / n) * VARV, lob = 0.5 + 0.5 * Math.cos(a * antal + fas), r = (R * t ** 0.82 * (1 + 0.2 * (lob - 0.6) * t * t) * (1 + (slump(nr + i, k * 3) - 0.5) * 0.08) + ut) * krymp;
        return [Math.sin(a) * r, y1 - H * t ** 1.2 - 0.11 * R * lob * t ** 3 + ut * (1.2 - t * 0.6) + ner, Math.cos(a) * r];
      }));
      farger.push(farg);
    };
    for (const t of grov ? [0.02, 0.45, snon] : [0.02, 0.3, 0.58, snon]) rad(t, tjock * (0.5 + 0.5 * t), 1, 0, bland('#ffffff', SNO.mellan, (t - 0.35) * 1.1));
    rad(snon * 0.99, 0, 1, 0, bland('#1d5058', '#3f9683', 0.55));
    rad(1, 0, 1, 0, bland('#1d5058', '#3f9683', 0.9));
    rad(0.8, 0, 0.7, 0.03, new THREE.Color('#1a464f'));
    // Varje rad har sin egen färg, och gränsen mellan snön och barren är skarp.
    const g = hud(rader, true, false), I = g.index!.array, u = g.toNonIndexed(), a = new Float32Array(u.attributes.position.count * 3);
    for (let k = 0; k < I.length; k += 3) { const r = Math.min(...[0, 1, 2].map((q) => Math.floor(I[k + q] / n))); for (let q = 0; q < 3; q++) (r === rader.length - 4 ? farger[r] : farger[Math.floor(I[k + q] / n)]).toArray(a, (k + q) * 3); }
    del.push(u.setAttribute('color', new THREE.BufferAttribute(a, 3)));
  }
  return [ihop(del.map((g) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')))];
}

/** En sten eller ett isblock som sticker upp ur snön, med en mössa av snö. */
export function klump(b: number, h: number, d: number, nr: number, is = false): G {
  const g = new THREE.SphereGeometry(1, 16, 12).toNonIndexed().deleteAttribute('uv'), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 0.78 + brus(x * 1.6 + nr * 3.1, y * 1.6, z * 1.6) * 0.44, plan = y > 0.45 ? 0.45 + (y - 0.45) * 0.55 : y;
    p.setXYZ(i, x * k * b, plan * k * h, z * k * d);
  }
  g.computeVertexNormals();
  slata(g);
  const [ljus, mork] = is ? [IS.mellan, IS.mork] : ['#93a9cf', '#5a72a6'];
  return farga(g, (x, y, z) => { const t = y / h + (brus(x * 2 + nr, 1, z * 2) - 0.5) * 0.35; return t > 0.36 ? bland(SNO.mellan, '#ffffff', (t - 0.36) * 5) : bland(mork, ljus, 0.5 + t * 0.7 + (brus(x * 4, y * 4, z * 4) - 0.5) * 0.6); });
}
/** Hörn på samma plats får samma riktning, så att ytan blir slät. */
export function slata(g: G) {
  const p = g.attributes.position, n = g.attributes.normal, m = new Map<string, THREE.Vector3>(), nyckel = (i: number) => `${Math.round(p.getX(i) * 400)},${Math.round(p.getY(i) * 400)},${Math.round(p.getZ(i) * 400)}`;
  for (let i = 0; i < p.count; i++) { const k = nyckel(i), v = m.get(k) ?? new THREE.Vector3(); m.set(k, v.add(new THREE.Vector3().fromBufferAttribute(n, i))); }
  for (let i = 0; i < p.count; i++) { const v = m.get(nyckel(i))!.clone().normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
/** En mjuk snödriva. */
export const driva = (b: number, h: number, d: number, nr: number): G => {
  const g = new THREE.SphereGeometry(1, 18, 8, 0, VARV, 0, Math.PI * 0.55), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 0.85 + brus(x * 1.3 + nr * 5, y, z * 1.3) * 0.3; p.setXYZ(i, x * k * b, y * k * h - 0.04, z * k * d); }
  g.computeVertexNormals();
  return farga(g, (_x, y) => bland(SNO.mellan, '#ffffff', (y / h) * 1.3 - 0.1));
};
/** Mjuka drivor i botten av klyftorna, där den som tappar taget landar: x, z, bredd, höjd, djup och formens nummer. */
export const MJUKA: [number, number, number, number, number, number][] = [[1.5, -23.5, 2.9, 0.32, 2.2, 1], [-0.6, -29.8, 2, 0.3, 1.6, 2], [3.2, -20.1, 1.5, 0.24, 1.1, 3], [2.2, -70.6, 2.6, 0.3, 2, 4], [10.4, -66, 2, 0.4, 1.7, 5], [-11.5, -31.4, 1.8, 0.5, 1.3, 6]];
/** Så högt når de mjuka drivorna här. */
export const mjukhojd = (x: number, z: number) => Math.max(0, ...MJUKA.map(([dx, dz, b, h, d]) => h * 1.16 * Math.sqrt(Math.max(0, 1 - ((x - dx) / b) ** 2 - ((z - dz) / d) ** 2))));
/** En lykta på en krokig stolpe. Glaset lyser varmt och ritas för sig. Lyktan hänger i `LYKTA` från stolpens fot. */
export const LYKTA: V = [0.52, 1.72, 0.06];
export function lyktstolpe(nr: number): G[] {
  const tra = (y: number) => bland('#5b3a33', '#a8714c', 0.3 + y * 0.3 + slump(nr, 3) * 0.2), s: G[] = [];
  const stam: V[] = [[0, -0.2, 0], [-0.04, 0.6, 0], [0.02, 1.3, 0], [0.1, 1.86, 0], [0.3, 2.1, 0.02], [0.52, 2.08, 0.06]];
  s.push(farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stam.map((q) => new THREE.Vector3(...q))), 16, 0.075, 8), (_x, y) => tra(y)));
  s.push(pa(boll(0.13, '#ffffff', 12), 0.16, 2.08, 0.01, [0, 0, -0.55], [1.5, 0.62, 1]), pa(boll(0.09, '#f4f9ff', 10), 0.5, 2.15, 0.06, [0, 0, 0], [1.1, 0.6, 1]));
  // Lyktan: tak och botten av mörk plåt, en ögla och snö på taket.
  const [x, y, z] = LYKTA;
  s.push(pa(ring(0.05, 0.016, '#3a3f55'), x, y + 0.29, z), pa(svarva([[0.001, 0.24], [0.07, 0.22], [0.2, 0.1], [0.21, 0.07], [0.001, 0.06]], '#4a4f6d', 14), x, y, z), pa(svarva([[0.001, 0.27], [0.08, 0.25], [0.18, 0.15], [0.15, 0.13], [0.001, 0.2]], '#ffffff', 14), x, y, z));
  s.push(pa(svarva([[0.001, -0.19], [0.17, -0.19], [0.18, -0.15], [0.14, -0.12], [0.001, -0.12]], '#4a4f6d', 14), x, y, z));
  for (let k = 0; k < 4; k++) { const a = (k / 4) * VARV + 0.785; s.push(pa(piller(0.013, 0.2, '#4a4f6d'), x + Math.sin(a) * 0.135, y - 0.02, z + Math.cos(a) * 0.135)); }
  return s;
}
export const lyktglas = (): G => svarva([[0.001, -0.13], [0.11, -0.12], [0.135, -0.02], [0.115, 0.08], [0.001, 0.09]], '#ffd98a', 14);
/** En istapp som hänger ner från y = 0. */
export const istapp = (l: number, r: number, nr = 0): G => farga(svarva(([[0.001, 0.02], [r, 0], [r * 0.86, -l * 0.18], [r * 0.6, -l * 0.42], [r * 0.4, -l * 0.66], [r * 0.16, -l * 0.9], [0.001, -l]] as [number, number][]).map(([x, y], i) => [x * (1 + (slump(nr, i) - 0.5) * 0.24), y]), IS.ljus, 9), (_x, y) => bland(IS.ljus, IS.mellan, -y / l));
