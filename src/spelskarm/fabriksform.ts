import * as THREE from 'three';
import { boll, cyl, dimma, farga, hud, ihop, kontur, konturform, malat, pa, slump, svarv } from './former';
import type { Varldsvy } from './varldsvy';

/** Fabrikens färger och former: polkagrisar, karameller, skumgodis, kex och glas. Allt i Godisfabriken byggs av det här. */
export type G = THREE.BufferGeometry;
export type P3 = [x: number, y: number, z: number];
export const P = Math.PI;
export const TON = {
  gradde: '#fffaf0', rosa: '#ffb3c6', rosamork: '#f2839f', rod: '#e63f52', rodmork: '#b92c44', mint: '#8fdcc0', mintljus: '#c9f1e0', mintmork: '#4fb596',
  plommon: '#4b4553', plommonljus: '#6d6478', gron: '#7fd257', gronmork: '#5aa83c', himmel: '#6fc7dd', himmelmork: '#4aa3bd', lila: '#b48cf2', citron: '#ffe27a',
  kex: '#c98146', kexljus: '#e0a467', choklad: '#5b3524', chokladljus: '#8a5636', deg: '#fff0cf', degskugga: '#ecd3a0', lakrits: '#3a2f3f', varmt: '#ffe9a0',
} as const;
export const v3 = ([x, y, z]: readonly [number, number, number]) => new THREE.Vector3(x, y, z);
export const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Mjukt från 0 till 1 mellan a och b. */
export const mjuk = (v: number, a = 0, b = 1) => { const f = klam((v - a) / (b - a)); return f * f * (3 - 2 * f); };
/** Skjuter lite över målet och fjädrar tillbaka. */
export const fjader = (f: number) => (f <= 0 ? 0 : f >= 1 ? 1 : 1 - Math.cos(f * P * 2.5) * (1 - f) ** 2);

/** En form av egna hörn, med färg och riktning i varje. */
function form(p: number[], n: number[], f: number[]): G {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  return g.setAttribute('color', new THREE.Float32BufferAttribute(f, 3));
}
/** En yta där varje ruta har en enda färg, så att ränderna får skarpa kanter. punkt ger plats och riktning. */
function randig(rader: number, runt: number, punkt: (i: number, j: number) => [THREE.Vector3, THREE.Vector3], farg: (j: number, i: number) => string): G {
  const p: number[] = [], n: number[] = [], f: number[] = [], c = new THREE.Color();
  const rutnat = Array.from({ length: rader + 1 }, (_, i) => Array.from({ length: runt + 1 }, (_, j) => punkt(i, j)));
  for (let i = 0; i < rader; i++) for (let j = 0; j < runt; j++) {
    c.set(farg(j, i));
    const h = [rutnat[i][j], rutnat[i + 1][j], rutnat[i][j + 1], rutnat[i + 1][j + 1]];
    for (const k of [0, 2, 1, 1, 2, 3]) (p.push(...h[k][0].toArray()), n.push(...h[k][1].toArray()), f.push(c.r, c.g, c.b));
  }
  return form(p, n, f);
}

const ROD_VIT: readonly string[] = [TON.rod, TON.gradde];
/** Ett rör med ränder som vrider sig, som en polkagris. `rander` är hur många av varje färg som går runt, och `varv` hur många varv de vrider sig på en meter. */
export function polkaror(vag: P3[], r: number | ((f: number) => number), { farger = ROD_VIT, rander = 2, varv = 0.42, sidor = 12, steg = 0.22, andar = true }: { farger?: readonly string[]; rander?: number; varv?: number; sidor?: number; steg?: number; andar?: boolean } = {}): G {
  const kurva = vag.length > 2 ? new THREE.CatmullRomCurve3(vag.map(v3)) : new THREE.LineCurve3(v3(vag[0]), v3(vag[1])), L = kurva.getLength(), n = Math.max(2, Math.ceil(L / steg)), ram = kurva.computeFrenetFrames(n, false), tjock = typeof r === 'number' ? () => r : r;
  const mitt = Array.from({ length: n + 1 }, (_, i) => kurva.getPointAt(i / n)), bit = (rander * farger.length) / sidor;
  const g = randig(n, sidor, (i, j) => {
    const a = (j / sidor) * 2 * P + (i / n) * L * varv * 2 * P, ut = new THREE.Vector3().addScaledVector(ram.normals[i], Math.cos(a)).addScaledVector(ram.binormals[i], Math.sin(a));
    return [mitt[i].clone().addScaledVector(ut, tjock(i / n)), ut];
  }, (j) => farger[Math.floor(j * bit + 1e-6) % farger.length]);
  if (!andar) return g;
  return ihop([g, ...[0, 1].map((f) => pa(boll(tjock(f) * 1.02, farger[1 % farger.length], 10), ...(mitt[f ? n : 0].toArray() as P3)))]);
}
/** Rundar av hörnen i en profil, så att det svarvade blir mjukt. Ändarna ligger kvar. */
export const avrunda = (p: readonly (readonly [number, number])[], varv = 1): [number, number][] => {
  if (varv < 1) return p.map(([x, y]) => [x, y]);
  const mellan = (a: readonly [number, number], b: readonly [number, number], f: number): [number, number] => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  return avrunda([p[0], ...p.slice(1).flatMap((b, i) => [mellan(p[i], b, 0.25), mellan(p[i], b, 0.75)]), p[p.length - 1]], varv - 1);
};
/** En svarvad form med skarpa ränder, som en karamellskål. Profilen går nerifrån och upp på utsidan. */
export function randsvarv(profil: readonly (readonly [number, number])[], { farger = ROD_VIT, rander = 7, vrid = 0, sidor = rander * farger.length * 4 }: { farger?: readonly string[]; rander?: number; vrid?: number; sidor?: number } = {}): G {
  const n = profil.length - 1, bit = (rander * farger.length) / sidor;
  const ut = profil.map((_, i) => { const a = profil[Math.max(0, i - 1)], b = profil[Math.min(n, i + 1)]; return new THREE.Vector2(b[1] - a[1], a[0] - b[0]).normalize(); });
  return randig(n, sidor, (i, j) => {
    const a = (j / sidor) * 2 * P + vrid * profil[i][1], c = Math.cos(a), s = -Math.sin(a), [r, y] = profil[i];
    return [new THREE.Vector3(c * r, y, s * r), new THREE.Vector3(c * ut[i].x, ut[i].y, s * ut[i].x)];
  }, (j) => farger[Math.floor(j * bit + 1e-6) % farger.length]);
}
/** En rak polkagris som står upp från origo. */
export const polkapinne = (h: number, r: number, o: Parameters<typeof polkaror>[2] = {}) => polkaror([[0, 0, 0], [0, h, 0]], r, o);
/** En rund karamell med ränder som snurrar ut från mitten. Tittar åt +z. Med lika tjocklek som bredd blir den ett klot. */
export function virvel(r: number, tjock: number, { farger = ROD_VIT, rander = 4, vrid = 1.1, n = 8, sidor = rander * farger.length * 3 }: { farger?: readonly string[]; rander?: number; vrid?: number; n?: number; sidor?: number } = {}): G {
  const t = tjock / 2, bit = (rander * farger.length) / sidor;
  return randig(n, sidor, (i, j) => {
    const f = (i / n) * P, ro = Math.sin(f), a = -(j / sidor) * 2 * P - vrid * (f < P / 2 ? ro : 2 - ro);
    return [new THREE.Vector3(Math.cos(a) * ro * r, Math.sin(a) * ro * r, Math.cos(f) * t), new THREE.Vector3((Math.cos(a) * ro) / r, (Math.sin(a) * ro) / r, Math.cos(f) / t).normalize()];
  }, (j) => farger[Math.floor(j * bit + 1e-6) % farger.length]);
}
/** En inslagen karamell: ett randigt klot med två strutar av papper. Ligger längs x. En `stor` har fler ränder och mjuka veck i pappret. */
export function karamell(r: number, farger: readonly string[] = [TON.rosamork, '#ffd3df'], stor = false): G {
  const N = stor ? 36 : 14, veck = stor ? 9 : 7, kant = stor ? [[0.16, 0.9, 0], [0.44, 1.32, 0.03], [0.74, 1.62, 0.08], [0.77, 1.69, 0.08], [0.66, 1.65, 0.08], [0.1, 1.2, 0]] : [[0.16, 0.92, 0], [0.34, 1.25, 0.03], [0.7, 1.62, 0.13], [0.62, 1.58, 0.13], [0.1, 1.2, 0]];
  const strut = (s: number) => farga(hud(kant.map(([ro, x, vag]) => Array.from({ length: N }, (_, i): P3 => { const a = (i / N) * 2 * P, v = Math.cos(a * veck) * vag, q = r * ro * (stor ? 1 + v : 1); return [s * r * (x - v), Math.cos(a) * q, -s * Math.sin(a) * q]; })), true, false), (x) => (Math.abs(x) > r * 1.5 ? farger[1] : farger[0]));
  return ihop([virvel(r, r * 2, stor ? { farger, rander: 5, vrid: 1.5, n: 12, sidor: 50 } : { farger, rander: 3, vrid: 0.8, n: 8, sidor: 18 }).rotateY(P / 2), strut(1), strut(-1)]);
}
/** En klubba på pinne, h hög. Skivan tittar åt +z. */
export const klubba = (r: number, h: number, farger: readonly string[] = ROD_VIT, rander = 4) => ihop([pa(cyl(r * 0.1, r * 0.1, h, TON.gradde, 8), 0, h / 2, 0), pa(virvel(r, r * 0.46, { farger, rander, vrid: 2.4, n: 9 }), 0, h + r * 0.75, 0)]);
/** En bit skumgodis: en tjock, mjuk puck med rosa topp. Står i origo. */
export const skumform = (r: number, h: number, topp: string = TON.rosa, sidor = 18) => svarv([[0, 0], [r * 0.8, 0], [r * 0.96, h * 0.1], [r * 1.02, h * 0.3], [r, h * 0.55], [r * 1.02, h * 0.74], [r * 0.95, h * 0.92], [r * 0.78, h], [0, h * 1.01]], (_x, y) => (y > h * 0.6 ? topp : TON.gradde), sidor);
/** En gelébit med socker: rund i kanterna och lite genomlyst i toppen. */
export const gele = (r: number, h: number, f: string, sidor = 16) => { const c = new THREE.Color(), bas = new THREE.Color(f), vit = new THREE.Color('#ffffff'); return svarv([[0, 0], [r * 0.9, 0], [r, h * 0.12], [r * 0.9, h * 0.6], [r * 0.7, h * 0.88], [r * 0.4, h * 0.99], [0, h]], (_x, y) => c.copy(bas).multiplyScalar(0.82 + 0.18 * (y / h)).lerp(vit, Math.max(0, y / h - 0.55) * 0.5), sidor); };
/** Ett runt kex med chokladbitar. Ligger ner med mitten i origo på undersidan. */
export function kexform(r: number, h: number, nr = 0, bitar = 13, sidor = 34): G {
  const g = new THREE.LatheGeometry([[0, 0], [r * 0.9, 0], [r, h * 0.3], [r * 0.99, h * 0.62], [r * 0.9, h * 0.92], [r * 0.6, h * 1.03], [0.001, h * 1.06]].map(([x, y]) => new THREE.Vector2(x, y)), sidor), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), u = 1 + 0.025 * Math.sin(a * 5 + nr) + 0.02 * Math.sin(a * 9 + nr * 3);
    p.setXYZ(i, x * u, p.getY(i) * (1 + 0.05 * Math.sin(x * 4 + nr) * Math.sin(z * 5)), z * u);
  }
  g.computeVertexNormals();
  const strossel = Array.from({ length: bitar }, (_, i) => { const a = i * 2.4 + nr, q = r * 0.86 * Math.sqrt((i + 0.6) / bitar), s = 0.1 + slump(i, nr) * 0.05; return pa(boll(r * s, i % 4 ? TON.choklad : TON.chokladljus, 8), Math.cos(a) * q, h * (1.05 - (q / r) ** 4 * 0.12), Math.sin(a) * q, [0, i, 0], [1.15, 0.62, 0.95]); });
  return ihop([farga(g, (x, y, z) => (y < h * 0.45 ? TON.kex : slump(Math.round(x * 5) + nr, Math.round(z * 5)) > 0.62 ? '#d99a5b' : TON.kexljus)), ...strossel]);
}
/** Ett rör med kragar där bitarna möts. */
export function kragror(vag: P3[], r: number, f: string, krage: string, { n = 0, sidor = 12, var_ = 2.6 }: { n?: number; sidor?: number; var_?: number } = {}): G {
  const kurva = new THREE.CatmullRomCurve3(vag.map(v3), false, 'catmullrom', 0.35), L = kurva.getLength(), antal = Math.max(1, Math.round(L / var_));
  return ihop([farga(new THREE.TubeGeometry(kurva, n || Math.max(4, Math.ceil(L / 0.35)), r, sidor), f), ...Array.from({ length: antal + 1 }, (_, i) => {
    const t = klam((i + (i === 0 ? 0.05 : i === antal ? -0.05 : 0)) / antal), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), kurva.getTangentAt(t));
    return cyl(r * 1.28, r * 1.28, r * 0.62, krage, sidor + 2).applyMatrix4(new THREE.Matrix4().compose(kurva.getPointAt(t), q, new THREE.Vector3(1, 1, 1)));
  })]);
}
/** Ett runt fönster med varmt ljus och kryss. Tittar åt +z. */
export const fonster = (r: number, karm: string = TON.gradde): G => ihop([pa(cyl(r, r, 0.06, TON.varmt, 24), 0, 0, 0.02, [P / 2, 0, 0]), pa(farga(new THREE.CircleGeometry(r * 0.55, 20), '#fff6d0'), -r * 0.2, r * 0.22, 0.056), farga(new THREE.TorusGeometry(r, r * 0.17, 8, 28), karm), pa(cyl(r * 0.07, r * 0.07, r * 2, karm, 6), 0, 0, 0.05), pa(cyl(r * 0.07, r * 0.07, r * 2, karm, 6), 0, 0, 0.05, [0, 0, P / 2])]);
/** En hjärt-, stjärn-, blom- eller benformad figur av gelé, 1 stor. Tittar åt +z. */
export function figurform(vad: 'ben' | 'stjarna' | 'hjarta' | 'blomma', ut = 0): THREE.Shape {
  const s = new THREE.Shape();
  if (vad === 'hjarta') {
    const k = 1 + ut * 1.1;
    s.moveTo(0, -0.92 * k).bezierCurveTo(-0.55 * k, -0.5 * k, -1.08 * k, -0.05 * k, -0.98 * k, 0.42 * k).bezierCurveTo(-0.88 * k, 0.9 * k, -0.22 * k, 0.98 * k, 0, 0.5 * k).bezierCurveTo(0.22 * k, 0.98 * k, 0.88 * k, 0.9 * k, 0.98 * k, 0.42 * k).bezierCurveTo(1.08 * k, -0.05 * k, 0.55 * k, -0.5 * k, 0, -0.92 * k);
    return s;
  }
  const N = 60, radie = (a: number) => (vad === 'stjarna' ? 0.74 + 0.27 * Math.cos(a * 5) ** 1 + 0.05 * Math.cos(a * 10) : 0.78 + 0.2 * Math.cos(a * 6));
  if (vad !== 'ben') {
    for (let i = 0; i < N; i++) { const a = (i / N) * 2 * P, r = radie(a) + ut; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
    return s;
  }
  // Benet: två kulor i var ände och ett smalt mellanstycke.
  const r = 0.36 + ut, h = 0.21 + ut;
  s.moveTo(-0.62, -h).lineTo(0.62, -h).absarc(0.7, -0.27, r, -P * 0.75, P * 0.2, false).absarc(0.7, 0.27, r, -P * 0.2, P * 0.75, false).lineTo(-0.62, h).absarc(-0.7, 0.27, r, P * 0.25, P * 1.2, false).absarc(-0.7, -0.27, r, P * 0.8, P * 1.75, false);
  return s;
}
export const FIGURFARG = { ben: '#ffc933', stjarna: '#7fd257', hjarta: '#ff5f8d', blomma: '#b48cf2' } as const;
export type Figur = keyof typeof FIGURFARG;
/** Figuren som en tjock gelébit. */
export const geleform = (vad: Figur, s = 1, tjock = 0.3): G => { const c = new THREE.Color(), bas = new THREE.Color(FIGURFARG[vad]), vit = new THREE.Color('#fff'); return farga(new THREE.ExtrudeGeometry(figurform(vad, -0.08), { depth: tjock, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -tjock / 2), (_x, y, z) => c.copy(bas).lerp(vit, z > tjock * 0.4 && y > 0.25 ? 0.28 : 0)).scale(s, s, s); };

// ---------- Glas ----------
/** Tunt glas: nästan osynligt i mitten, ljust i kanten och med två blänk. */
export const glaset = (() => {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { df: dimma.farg, dn: dimma.nara, dl: dimma.langt },
    vertexShader: `varying vec3 vN,vV;varying vec3 vC;varying float vD;attribute vec3 color;
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
vec4 mv=modelViewMatrix*p;vC=color;vN=normalize(normalMatrix*n);vV=normalize(-mv.xyz);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 df;uniform float dn,dl;varying vec3 vN,vV,vC;varying float vD;
void main(){vec3 n=normalize(vN);float k=1.-abs(dot(n,normalize(vV)));
float kant=smoothstep(.4,.95,k),b1=smoothstep(.93,.955,dot(n,normalize(vec3(-.5,.62,.6)))),b2=smoothstep(.975,.985,dot(n,normalize(vec3(.62,-.1,.78))))*.6;
float a=clamp(.13+kant*.66+b1*.75+b2,0.,.92);
gl_FragColor=vec4(mix(mix(vC,vec3(1.),max(b1,kant*.55)),df,smoothstep(dn,dl,vD)),a*(1.-.5*smoothstep(dn,dl,vD)));
#include <colorspace_fragment>
}`,
  });
  return m;
})();
export const glasklot = (r: number, f = '#d8f4ff', n = 28) => { const m = new THREE.Mesh(boll(r, f, n), glaset); m.renderOrder = 2; return m; };

// ---------- Många likadana saker ----------
const O = new THREE.Object3D(), FARG = new THREE.Color();
O.rotation.order = 'YXZ';
/** Många likadana saker som rör sig: ett ritanrop, ett för konturen och ett för skuggan. I varje bild läggs bara de som syns dit. */
export class Skara {
  readonly g = new THREE.Group();
  private m;
  private k: THREE.InstancedMesh | null = null;
  private n = 0;
  constructor(vy: { rot: THREE.Object3D }, f: G, readonly max: number, { kant = 0.04, skugga = true, material = malat, farger = false }: { kant?: number; skugga?: boolean; material?: THREE.Material; farger?: boolean } = {}) {
    if (kant) konturform(f);
    this.m = new THREE.InstancedMesh(f, material, max);
    this.m.receiveShadow = true;
    this.m.castShadow = skugga;
    this.g.add(this.m);
    if (farger) this.m.setColorAt(0, FARG.set('#fff'));
    if (kant) {
      this.k = new THREE.InstancedMesh(f, kontur(kant), max);
      this.k.instanceMatrix = this.m.instanceMatrix;
      this.k.userData.kontur = true;
      this.g.add(this.k);
    }
    this.m.frustumCulled = false;
    if (this.k) this.k.frustumCulled = false;
    // Syns först när någon har lagt ut dem. Annars ligger alla i en hög mitt i banan.
    this.g.visible = false;
    vy.rot.add(this.g);
  }
  borja() {
    this.n = 0;
  }
  /** rx lutar framåt och bakåt, ry vrider och rz lutar åt sidan. */
  satt(x: number, y: number, z: number, [rx, ry, rz]: readonly [number, number, number] = [0, 0, 0], s: number | readonly [number, number, number] = 1, farg?: THREE.Color | string) {
    O.position.set(x, y, z);
    O.rotation.set(rx, ry, rz);
    if (typeof s === 'number') O.scale.setScalar(s);
    else O.scale.set(...s);
    O.updateMatrix();
    this.matris(O.matrix, farg);
  }
  matris(m: THREE.Matrix4, farg?: THREE.Color | string) {
    if (this.n >= this.max) return;
    this.m.setMatrixAt(this.n, m);
    if (farg) this.m.setColorAt(this.n, typeof farg === 'string' ? FARG.set(farg) : farg);
    this.n++;
  }
  klar() {
    this.g.visible = this.n > 0;
    this.m.count = this.n;
    if (this.k) this.k.count = this.n;
    this.m.instanceMatrix.needsUpdate = true;
    if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
  }
}
/** Är något vid z så nära att det kan synas? `bak` räknas från den som är sist: är de långt isär står kameran högt och ser långt bakom mitten. */
export const synsVid = (vy: Varldsvy, z: number, fram = 52, bak = 16) => { const [a, b] = vy.v.hundar; return z < Math.max(a.z, b.z) + bak && z > (a.z + b.z) / 2 - fram; };
/** En grupp som bara ritas när den är i närheten. d är hur lång den är längs banan. */
export function grupp(vy: Varldsvy, x: number, y: number, z: number, d = 4) {
  const g = vy.lagg(new THREE.Group(), x, y, z);
  vy.bitar.at(-1)!.d = d;
  return g;
}
/** En grupp för det som placeras i världens egna mått. Den ritas när z är i närheten. */
export function vitt(vy: Varldsvy, z: number, d: number) {
  const g = grupp(vy, 0, 0, z, d);
  g.position.z = 0;
  return g;
}
