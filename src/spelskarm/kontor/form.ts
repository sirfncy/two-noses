import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { boll, brada, BRUS, cyl, farga, glsl, ihop, lada, pa, piller, prick, ring, ror, slump, storblad, svarv, tiden, type Farg } from '../former';

/** Kontorets färger och saker: allt som står i raderna längs väggarna, stort som hus sett med hundögon. Allt byggs med mitten i origo, på golvet, och framsidan mot kameran. */
export type G = THREE.BufferGeometry;
export type V3 = [number, number, number];
export const P = Math.PI;
export const K = {
  bla: '#2f6fb0', himmel: '#a9d8ee', lapp: '#ffe45c', rosa: '#ff9fc0', mint: '#8fe0b0', rod: '#e63f52', gul: '#ffc933', gron: '#3f9a7a', tra: '#e0ab72', tramork: '#b9783f', vit: '#fffaf0', gra: '#b9c4d0', mork: '#3a3540', metall: '#9aa3b3', orange: '#ff8a3c', kartong: '#d8a873', blad: '#4da06a',
} as const;
/** Som `lada()`, men med en tredjedel av trianglarna, för allt som det finns många av. */
export const kloss = (b: number, h: number, d: number, f: Farg, hornradie = 0.1): G => farga(new RoundedBoxGeometry(b, h, d, 1, Math.min(hornradie, Math.min(b, h, d) * 0.3)), f);
export const PARMFARG = [K.rod, K.gul, K.gron, K.bla, '#8a62b8', K.orange] as const;
const { sin, cos } = Math;

/** Flyttar, vrider och skalar en färdig sak dit den ska stå. */
export const stall = (g: G, x: number, y: number, z: number, v = 0, s = 1) => pa(g, x, y, z, [0, v, 0], [s, s, s]);

/** En rund skiva med mjuk kant, som en matta eller en knapp. */
export const skiva = (r: number, h: number, f: Farg, n = 32) => svarv([[r, 0], [r, h * 0.3], [r - h * 0.15, h * 0.75], [r - h * 0.6, h], [0, h]], f, n);

/** En blyertspenna som ligger längs x, med spetsen åt höger. */
export function penna(l: number, r: number, f: string): G {
  const hex = (r1: number, r2: number, h: number, q: Farg) => farga(new THREE.CylinderGeometry(r1, r2, h, 6), q);
  return pa(ihop([
    pa(hex(r, r, l * 0.76, f), 0, 0, 0), pa(hex(r * 0.32, r, l * 0.12, '#f3d9ae'), 0, l * 0.44, 0), pa(hex(0.02, r * 0.32, l * 0.05, K.mork), 0, l * 0.525, 0),
    pa(cyl(r * 1.02, r * 1.02, l * 0.05, K.metall, 12), 0, -l * 0.4, 0), pa(cyl(r * 0.92, r, l * 0.07, '#ff8fa8', 12), 0, -l * 0.455, 0),
  ]), 0, r * 0.88, 0, [0, 0, -P / 2]);
}
/** En tejprulle som står på högkant, med en bit tejp som släpper. */
export function tejprulle(r: number, b: number, f = '#f6e3b0'): G {
  const kant = r * 0.2, tejp = new THREE.LatheGeometry([[r * 0.62, -b / 2], [r - kant * 0.2, -b / 2], [r, -b / 2 + kant * 0.4], [r, b / 2 - kant * 0.4], [r - kant * 0.2, b / 2], [r * 0.62, b / 2], [r * 0.62, -b / 2]].map(([x, y]) => new THREE.Vector2(x, y)), 34);
  const karna = new THREE.LatheGeometry([[r * 0.5, -b * 0.46], [r * 0.63, -b * 0.46], [r * 0.63, b * 0.46], [r * 0.5, b * 0.46], [r * 0.5, -b * 0.46]].map(([x, y]) => new THREE.Vector2(x, y)), 30);
  return pa(ihop([farga(tejp, f), farga(karna, K.bla)]), 0, r, 0, [P / 2, 0, 0]);
}
/** En pärm med ryggen mot kameran: en vit etikett och ett runt fingerhål. */
export function parm(b: number, h: number, d: number, f: string, medHal = true): G {
  const mork = '#' + new THREE.Color(f).multiplyScalar(0.72).getHexString(), del = [lada(b, h, d, f, 0.16), pa(lada(b * 0.86, h * 0.95, 0.06, '#fff6e2', 0.02), 0, 0, -d / 2 - 0.01), pa(lada(b * 0.62, h * 0.3, 0.05, K.vit, 0.05), 0, h * 0.2, d / 2 + 0.02)];
  for (const y of [0.29, 0.21, 0.13]) del.push(pa(brada(b * 0.42 * (y === 0.13 ? 0.6 : 1), h * 0.022, 0.03, '#c9c2d0'), y === 0.13 ? -b * 0.08 : 0, h * y, d / 2 + 0.045));
  if (medHal) del.push(pa(cyl(b * 0.2, b * 0.2, 0.05, '#2b2430', 18), 0, -h * 0.26, d / 2 + 0.01, [P / 2, 0, 0]), pa(ring(b * 0.21, b * 0.045, K.metall), 0, -h * 0.26, d / 2 + 0.03));
  void mork;
  return pa(ihop(del), 0, h / 2, 0);
}
/** En liggande bok med gräddvita sidor. */
export function bok(b: number, h: number, d: number, f: string): G {
  const t = Math.min(0.14, h * 0.22);
  return ihop([pa(lada(b, t, d, f, 0.05), 0, t / 2, 0), pa(lada(b, t, d, f, 0.05), 0, h - t / 2, 0), pa(lada(t, h, d, f, 0.05), -b / 2 + t / 2, h / 2, 0), pa(brada(b - t * 1.4, h - t * 1.8, d - 0.18, '#fff3d8'), t * 0.2, h / 2, 0), ...[0.36, 0.52, 0.68].map((y) => pa(brada(b - t * 1.6, 0.02, d - 0.15, '#e2cfa6'), t * 0.2, h * y, 0))]);
}
/** En mugg med öra och ångande dryck. */
export function mugg(r: number, h: number, f: string, dryck = '#7a4a2b', prick?: string): G {
  const del = [svarv([[0, 0], [r * 0.82, 0], [r * 0.92, h * 0.06], [r, h * 0.3], [r, h * 0.94], [r * 0.97, h], [r * 0.88, h * 0.98], [r * 0.86, h * 0.86], [0, h * 0.86]], (x, y) => (y > h * 0.85 && Math.hypot(x) < r * 0.87 ? K.vit : f), 30), pa(cyl(r * 0.87, r * 0.87, 0.04, dryck, 26), 0, h * 0.885, 0), pa(ring(h * 0.27, h * 0.075, f, P * 1.1, [8, 18]), r * 0.94, h * 0.52, 0, [0, 0, -P * 0.55])];
  if (prick) for (let i = 0; i < 9; i++) { const a = -1.2 + (i % 5) * 0.6 + (i > 4 ? 0.3 : 0), y = i > 4 ? 0.34 : 0.68; del.push(pa(cyl(r * 0.11, r * 0.11, 0.03, prick, 12), sin(a) * r, h * y, cos(a) * r, [P / 2, 0, -a], [1, 1, 1]).applyMatrix4(new THREE.Matrix4())); }
  return ihop(del);
}
/** Ett gem, platt på golvet. */
export function gem(s: number, f: string): G {
  const b = 0.28, p: V3[] = [];
  const bage = (cx: number, z: number, r: number, fran: number, till: number) => { for (let i = 0; i <= 6; i++) { const a = fran + ((till - fran) * i) / 6; p.push([cx + cos(a) * r, 0, z + sin(a) * r]); } };
  p.push([-b, 0, 0.55]);
  bage(0, -0.62, b, P, P * 2);
  bage(0.045, 0.62, b - 0.045, 0, P);
  bage(0.02, -0.36, b - 0.07, P, P * 2);
  p.push([b - 0.05, 0, 0.36]);
  return pa(ror(p, 0.055, f, 70, 7), 0, 0.06 * s, 0, [0, 0, 0], [s, s, s]);
}
/** En klisterlapp som krullar sig i ena kanten. */
export function lapp(s: number, f: string): G {
  const g = new THREE.PlaneGeometry(s, s, 1, 6).rotateX(-P / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = Math.max(0, p.getZ(i) / s + 0.1); p.setY(i, 0.03 + t * t * s * 0.6); p.setZ(i, p.getZ(i) - t * t * s * 0.12); }
  g.computeVertexNormals();
  const ljus = new THREE.Color(f), c = new THREE.Color();
  return ihop([farga(g.clone(), (_x, y) => c.copy(ljus).multiplyScalar(1 - Math.min(0.12, y * 0.3))), farga(vand(g), '#d8c26a')]);
}
/** Samma yta sedd från baksidan. */
export function vand(g: G): G {
  const u = g.index ? g.toNonIndexed() : g.clone();
  for (const namn of ['position', 'normal'] as const) {
    const a = u.attributes[namn].array as Float32Array;
    for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; }
    if (namn === 'normal') for (let i = 0; i < a.length; i++) a[i] = -a[i];
  }
  return u;
}
/** En flyttkartong med tejp och två flikar som står upp lite. */
export function kartong(b: number, h: number, d: number, n = 0, flikar = true): G {
  const f = ['#d8a873', '#cf9d66', '#e0b585'][n % 3], del = [pa(lada(b, h, d, f, 0.1), 0, h / 2, 0), pa(brada(b * 0.16, 0.03, d + 0.03, '#f3dfb4'), 0, h, 0), pa(brada(b * 0.16, h * 0.3, 0.03, '#f3dfb4'), 0, h * 0.86, d / 2 + 0.012), pa(lada(b * 0.28, h * 0.12, 0.05, '#a87444', 0.05), 0, h * 0.62, d / 2 + 0.005)];
  if (flikar) for (const s of [-1, 1]) del.push(pa(brada(b * 0.46, 0.05, d * 0.94, '#c8935c'), s * b * 0.69, h + b * 0.09, 0, [0, 0, s * 0.42]));
  return ihop(del);
}
/** En växt i kruka: breda blad runt om, mörkast nere. */
export function vaxt(r: number, h: number, n: number, kruka: string = K.vit, blad = ['#4da06a', '#6cb877', '#3f8f6a'], fro = 0): G {
  const kh = r * 1.35;
  return ihop([
    svarv([[0, 0], [r * 0.66, 0], [r * 0.74, 0.05], [r * 0.95, kh * 0.86], [r, kh * 0.88], [r, kh], [r * 0.86, kh], [r * 0.82, kh * 0.9], [0, kh * 0.9]], (x, y, z) => (y > kh * 0.88 && Math.hypot(x, z) < r * 0.84 ? '#6b4a34' : kruka), 26),
    ...Array.from({ length: n }, (_, i) => { const a = (i / n) * P * 2 + slump(i, fro) * 0.7, q = i % 2; return pa(storblad(h * (0.72 + slump(i, fro + 1) * 0.34), 0.42 + slump(i, fro + 2) * 0.3, blad[i % blad.length], [8, 6]), sin(a) * r * 0.24, kh * 0.86, cos(a) * r * 0.24, [q ? 0.14 : 0.42, a, 0, ] as V3); }),
  ]);
}
/** En hylla av blad som hänger ner, till krukor högt upp. */
/** Hurts med tre lådor, runda handtag och små hjul. */
export function hurts(b: number, h: number, d: number, f: string = '#f4efe6'): G {
  const del = [pa(lada(b, h - 0.3, d, f, 0.16), 0, h / 2 + 0.15, 0)], lh = (h - 0.7) / 3;
  for (let i = 0; i < 3; i++) del.push(pa(lada(b * 0.88, lh * 0.9, 0.12, i % 2 ? '#e9e2d4' : '#fbf6ec', 0.08), 0, 0.5 + lh * (i + 0.5), d / 2 + 0.03), pa(piller(b * 0.035, b * 0.22, K.bla), 0, 0.5 + lh * (i + 0.62), d / 2 + 0.2, [0, 0, P / 2]));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) del.push(pa(boll(0.2, K.mork, 10), x * b * 0.4, 0.18, z * d * 0.38));
  return ihop(del);
}
/** En pappershög, lite sned för varje bunt. */
export function pappershog(b: number, h: number, d: number, fro = 0): G {
  const n = Math.max(2, Math.round(h / 0.34)), t = h / n;
  return ihop([...Array.from({ length: n }, (_, i) => pa(lada(b, t * 0.94, d, i % 3 ? '#fffaf0' : '#eef2f6', 0.05), (slump(i, fro) - 0.5) * 0.22, t * (i + 0.5), (slump(i, fro + 3) - 0.5) * 0.2, [0, (slump(i, fro + 5) - 0.5) * 0.16, 0]))]);
}
/** Ett suddgummi: halva rött och halva blått, med rundade hörn. */
export const suddgummi = (s: number): G => ihop([pa(lada(s, s * 0.44, s * 0.56, '#ff8fa8', 0.2), -s * 0.42, s * 0.22, 0), pa(lada(s, s * 0.44, s * 0.56, '#5f9be0', 0.2), s * 0.42, s * 0.22, 0), pa(brada(s * 0.3, s * 0.46, s * 0.58, K.vit), 0, s * 0.22, 0)]);
/** En kanelbulle med pärlsocker. */
export function bulle(r: number): G {
  const p: V3[] = Array.from({ length: 40 }, (_, i) => { const t = i / 39, a = t * P * 5.2, q = r * (0.12 + 0.74 * t); return [cos(a) * q, r * (0.62 - t * 0.2), sin(a) * q]; });
  return ihop([ror(p, r * 0.19, '#c8813f', 80, 7), pa(cyl(r * 0.86, r * 0.95, r * 0.36, '#e3b06d', 24), 0, r * 0.2, 0), ...Array.from({ length: 14 }, (_, i) => pa(brada(r * 0.09, r * 0.09, r * 0.09, '#fffdf6'), sin(i * 2.4) * r * (0.2 + (i % 5) * 0.15), r * 0.82 - (i % 5) * r * 0.05, cos(i * 2.4) * r * (0.2 + (i % 5) * 0.15), [i, i * 2, 0]))]);
}
/** En sladd som ringlar längs golvet. */
export const sladd = (p: V3[], r: number, f: string, n = p.length * 7): G => ror(p, r, f, n, 6);

/** Ett kontorsfönster som står på golvet, med vit båge och mjuka hörn. Rutan ritas för sig, se `rum.ts`. */
export function fonsterbage(b: number, h: number, delar = 2): G {
  const t = 0.26, del = [pa(lada(b, t, 0.42, K.vit, 0.1), 0, t / 2 + 0.3, 0), pa(lada(b, t, 0.42, K.vit, 0.1), 0, h, 0)];
  for (let i = 0; i <= delar; i++) del.push(pa(lada(t, h - 0.3, 0.38, K.vit, 0.1), (i / delar - 0.5) * (b - t), h / 2 + 0.15, 0));
  del.push(pa(lada(b, 0.12, 0.2, '#f0ead9', 0.05), 0, h * 0.62, 0));
  return ihop(del);
}
/** Ett kontorsbordsben med tvärslå, för borden som är höga som hus. */
export const bordsben = (h: number, r = 0.55): G => ihop([pa(cyl(r, r * 0.86, h, K.vit, 20), 0, h / 2, 0), pa(cyl(r * 1.5, r * 1.6, 0.24, K.metall, 20), 0, 0.12, 0), pa(cyl(r * 1.3, r * 1.3, 0.3, K.metall, 20), 0, h - 0.15, 0)]);

/** Bandet på det som går att putta: hundens färg med ljusa kanter och prickar, runt en rund sak med axeln rakt upp. */
export const prickband = (r: number, y: number, h: number, f: string, prickar = 14): G[] => [
  svarv([[r - 0.03, y - h / 2 - 0.05], [r + 0.03, y - h / 2 - 0.05], [r + 0.03, y - h / 2], [r + 0.04, y - h / 2], [r + 0.04, y + h / 2], [r + 0.03, y + h / 2], [r + 0.03, y + h / 2 + 0.05], [r - 0.03, y + h / 2 + 0.05]], (_x, yy) => (Math.abs(yy - y) < h / 2 + 0.004 ? f : '#fff6e2'), 36),
  ...Array.from({ length: prickar }, (_, i) => { const a = (i / prickar) * P * 2, n = new THREE.Vector3(sin(a), 0, cos(a)); return prick(n.clone().multiplyScalar(r + 0.045).setY(y), n, h * 0.2, '#fff6e2'); }),
];
/** Samma band på en rak stång längs z. */
export const rakband = (l: number, h: number, t: number, f: string, prickar = 7): G[] => [
  lada(t, h + 0.1, l, '#fff6e2', 0.05), lada(t + 0.04, h, l - 0.08, f, 0.05),
  ...Array.from({ length: prickar * 2 }, (_, i) => { const s = i % 2 ? 1 : -1; return prick(new THREE.Vector3(s * (t / 2 + 0.03), 0, ((Math.floor(i / 2) + 0.5) / prickar - 0.5) * l), new THREE.Vector3(s, 0, 0), h * 0.2, '#fff6e2'); }),
];
/** Glas: nästan osynligt, med breda ljusa speglingar på snedden. */
export const glas = (styrka = 1, ton = '#cdeaf7') => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden },
  vertexShader: 'varying vec3 vV;void main(){vV=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vV,1.);}',
  fragmentShader: `${BRUS}varying vec3 vV;uniform float tid;
void main(){float s=(vV.x+vV.z*.9+vV.y*.95)*.23+n3(vV*.6)*.12-cameraPosition.x*.05,k=fract(s),b=smoothstep(.0,.02,k)*(1.-smoothstep(.2,.22,k))+smoothstep(.27,.285,k)*(1.-smoothstep(.33,.345,k));
gl_FragColor=vec4(mix(${glsl(ton)},vec3(1.),b),(.13+.17*b)*${styrka.toFixed(2)});
#include <colorspace_fragment>
}`,
});
export const GLAS = glas();
/** En skärm av glas i en vit ram, b bred och h hög, med framsidan mot kameran. Ramen är en form och rutan en egen. */
export const glasram = (b: number, h: number, delar = 1, t = 0.16): { ram: G; ruta: G } => ({
  ram: ihop([pa(lada(b, 0.34, 0.3, K.vit, 0.08), 0, 0.17, 0), pa(lada(b, t, 0.24, K.vit, 0.06), 0, h - t / 2, 0), ...Array.from({ length: delar + 1 }, (_, i) => pa(lada(t, h, 0.24, K.vit, 0.06), (i / delar - 0.5) * (b - t), h / 2, 0))]),
  ruta: new THREE.PlaneGeometry(b - t, h - 0.4).translate(0, h / 2 + 0.1, 0),
});
/** En rund knapp på en stolpe, lutad mot kameran. Själva knappen är en egen form, så att den kan tryckas in. */
export const knappform = (r: number, f: string): G => svarv([[r, 0], [r * 0.93, 0.13], [r * 0.7, 0.22], [0, 0.24]], f, 28);
/** Dammtussar, hopknycklade papper och annat litet: en ojämn boll. */
export function pappersboll(r: number, fro: number, f = '#fbf8f1'): G {
  const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.78 + slump(Math.round(p.getX(i) * 50) + Math.round(p.getZ(i) * 90), fro + Math.round(p.getY(i) * 70)) * 0.34; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  g.computeVertexNormals();
  return farga(g, f);
}
