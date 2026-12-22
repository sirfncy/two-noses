import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { farga, glsl, hud, ihop, lada, malatMaterial, pa, ring, slump, stra } from './former';

/** Halm och hö: balar som är runda eller fyrkantiga, med varje strå målat. */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, STRA = ['#e3b149', '#f0c868', '#d09a35'], TOPP = new THREE.Color('#fff0bb');

/** Varje hörn vet var det ligger i meter längs stråna och tvärs över dem. Det som inte är halm behåller sin färg. */
export const halmfarg = malatMaterial('halm', `
if(vH.y>-50.){
float a=n3(vec3(vH.x*1.1,vH.y*9.,1.)),b=n3(vec3(vH.x*2.3+4.,vH.y*24.,5.)),c=n3(vec3(vH.x*.45,vH.y*2.2,9.)),d=n3(vec3(vH.x*1.7,vH.y*15.,13.));
vec3 h=mix(${glsl('#d8a03c')},${glsl('#f4cd6b')},smoothstep(.3,.66,a*.55+c*.45));
h=mix(h,${glsl('#9c6a22')},smoothstep(.62,.7,d)*.62);
h=mix(h,${glsl('#ffedb4')},smoothstep(.6,.68,b)*.85);
diffuseColor.rgb*=h;}`, { huvud: 'varying vec2 vH;\n', horn: ['attribute vec2 halm;varying vec2 vH;\n', 'vH=halm;'] });

/** Lägger strån på en form. `at` ger platsen i meter längs strået och tvärs över, där v är vinkeln runt formen utan hopp. */
function stran(g: G, at: (p: P3, n: P3, v: number) => [number, number], vinkel: (p: P3) => number = ([x, , z]) => Math.atan2(x, z)): G {
  const u = farga(g, '#fff'), p = u.attributes.position, h = new Float32Array(p.count * 2), tri = new THREE.Triangle(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    const v0 = vinkel([p.getX(i), p.getY(i), p.getZ(i)]);
    // Hela triangeln får samma riktning, så att gränsen mellan två sidor blir rak.
    tri.setFromAttributeAndIndices(p, i, i + 1, i + 2).getNormal(n);
    for (let k = i; k < i + 3; k++) {
      const q: P3 = [p.getX(k), p.getY(k), p.getZ(k)], v = vinkel(q);
      h.set(at(q, [n.x, n.y, n.z], v0 + Math.atan2(Math.sin(v - v0), Math.cos(v - v0))), k * 2);
    }
  }
  return u.setAttribute('halm', new THREE.BufferAttribute(h, 2));
}
/** Något annat i samma form, som en stock under en flotte. */
export const intehalm = (g: G): G => { g.deleteAttribute('vaj'); return g.setAttribute('halm', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2).fill(-99), 2)); };

/** En rund bal som står på högkant: radien R och höjden H. Halmen ligger i varv runt den och i en spiral ovanpå, och med `hel` också undertill. */
export function rundbal(R: number, H: number, n: number, V = 54, hel = false): G {
  const ut = (a: number, y: number, r: number): P3 => { const k = r * (1 + 0.015 * Math.sin(a * 3 + n) + 0.035 * (brus(Math.sin(a) * 2 + n, y * 2, Math.cos(a) * 2) - 0.5)); return [Math.sin(a) * k, y, Math.cos(a) * k]; };
  // En bal som ligger ner syns bara på håll och behöver inte lika många varv.
  const profil: [number, number][] = hel ? [[0.9, 0], [0.985, 0.06], [1.02, 0.5], [0.985, 0.94], [0.9, 1], [0.45, 1.006]] : [[0.6, 0.02], [0.9, 0], [0.985, 0.06], [1.01, 0.2], [1.02, 0.5], [1.01, 0.8], [0.985, 0.94], [0.93, 0.99], [0.84, 1], [0.6, 1.004], [0.36, 1.008], [0.14, 1.012]];
  return stran(hud(Array.from({ length: V }, (_, i) => { const a = (i / V) * 2 * P; return [...(hel ? [[0, 0.03 * H, 0] as P3] : []), ...profil.map(([r, y]) => ut(a, y * H, r * R)), [0, H * 1.012, 0] as P3]; })), ([x, y, z], [, ny], v) => {
    const r = Math.hypot(x, z);
    return Math.abs(ny) > 0.62 ? [v * 1.3, r * 0.8 + v * 0.05 + 20] : [v * R, y];
  });
}
/** Snöret runt en rund bal. */
export const snoren = (R: number, H: number, f = '#fff6dc', fin?: [number, number]) => [0.26, 0.5, 0.74].map((h) => pa(ring(R * 1.012, 0.028, f, P * 2, fin), 0, H * h, 0, [P / 2, 0, 0]));

/** En fyrkantig bal med mitten i origo. Stråna går längs z. */
export function fyrbal(b: number, h: number, d: number, n: number): G {
  const g = new THREE.BoxGeometry(b, h, d, 7, 5, Math.max(6, Math.round(d * 6))), p = g.attributes.position;
  // Rundade, lite buckliga kanter. Ovansidan är plan.
  for (let k = 0; k < p.count; k++) {
    const [x, y, z] = [p.getX(k) / (b / 2), p.getY(k) / (h / 2), p.getZ(k) / (d / 2)], rund = (u: number, v: number, w: number) => 1 - 0.05 * (u * u * v * v + u * u * w * w), buk = 0.035 * (brus(x * 2 + n, y * 2, z * 3) - 0.5);
    p.setXYZ(k, p.getX(k) * (rund(x, y, z) + buk), p.getY(k) * (y > 0.99 ? 1 - 0.03 * (x ** 4 * z ** 4) : 1 - 0.05 * x * x * z * z), p.getZ(k) * (rund(z, x, y) + buk * 0.6));
  }
  g.computeVertexNormals();
  return stran(g, ([x, y, z], [nx, ny, nz]) => (Math.abs(nz) > 0.7 ? [x * 5 + n, y * 0.9 + 30] : Math.abs(ny) > 0.7 ? [z + n * 3, x + 40] : [z + n, y + (nx > 0 ? 3 : 9)]));
}
/** En hög med löst hö. Stråna rinner ner från toppen i några buktiga lager. */
export function hohog(R: number, h: number, n: number): G {
  const V = 34, N = 10, rader = Array.from({ length: V }, (_, i) => {
    const a = (i / V) * 2 * P, ut = 1 + 0.07 * Math.sin(a * 3 + n) + 0.05 * Math.sin(a * 5 + n * 2);
    return [...Array.from({ length: N }, (_, k): P3 => {
      const u = k / N, r = R * ut * (1 - u ** 1.7) * (1 + 0.07 * Math.sin(u * 13 + a * 2 + n));
      return [Math.sin(a) * r, h * u ** 0.85 * (0.92 + 0.16 * brus(Math.sin(a) * 2 + n, u * 3, Math.cos(a) * 2)) - 0.03, Math.cos(a) * r];
    }), [0, h, 0] as P3];
  });
  return stran(hud(rader), ([x, y, z], _, v) => [Math.hypot(x, z) + (h - y), v * R * 0.8 + 0.25 * Math.sin(y * 5 + v * 3)]);
}
/** De röda snörena runt en fyrkantig bal. */
export const band = (b: number, h: number, d: number, f = '#c8503a') => [-0.27, 0.27].map((k) => pa(lada(b + 0.03, h + 0.012, 0.055, f, 0.02), 0, 0, k * d));

/** Lösa strån som sticker ut runt foten och ur sidorna. */
export const losa = (R: number, topp: number, n: number, antal = 26): G[] => Array.from({ length: antal }, (_, k) => {
  const a = slump(n, k + 40) * 2 * P, fot = k % 3 > 0, l = 0.24 + slump(k, n) * 0.3, r = R * (fot ? 1.03 + slump(k, 5) * 0.12 : 0.985), y = fot ? 0.02 : topp * (0.2 + 0.7 * slump(k, 7)), lut = fot ? 1.1 + slump(k, 3) * 0.4 : 1.25, g = stra(l, 0.08, STRA[k % 3], 0.028, TOPP);
  g.deleteAttribute('vaj');
  return pa(g, Math.cos(a) * r, y, Math.sin(a) * r, [Math.sin(a) * lut, 0, -Math.cos(a) * lut]);
});
/** En rund bal som ligger ner och kan rulla längs x, med mitten i origo. */
export const liggande = (R: number, B: number, n: number, snore = true): G => ihop([rundbal(R, B, n, 28, true), ...(snore ? snoren(R, B, undefined, [3, 20]).map(intehalm) : [])]).translate(0, -B / 2, 0).rotateZ(P / 2);
