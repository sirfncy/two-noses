import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Målad bilderbok: former, färger och de gemensamma materialen. */
export const BLACK = '#2b1c29';
const ramp = new THREE.DataTexture(new Uint8Array([120, 205, 255].flatMap((v) => [v, v, v, 255])), 3, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;
export const ton = (color: string) => new THREE.MeshToonMaterial({ color, gradientMap: ramp });

// ---------- Material ----------
export const BRUS = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
/** En färg som tal i skuggspråket. */
export const glsl = (f: string) => `vec3(${new THREE.Color(f).toArray().map((v) => v.toFixed(4)).join(',')})`;
const STRECK = (1.05 / Math.min(2, globalThis.devicePixelRatio || 1)).toFixed(3);

/** Öppningens hall: `morkt` är hur mycket lamporna har dimmats, `dorr` hur mycket dagsljus som faller in genom dörren. Båda är 0 överallt annars. */
export const kvall = { morkt: { value: 0 }, dorr: { value: 0 } };
/** Färgen ligger i hörnen, så att mycket kan slås ihop till ett ritanrop. Akvarellen och de streckade skuggorna läggs på här. */
export function malatMaterial(namn = 'malat', extra = '') {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
  m.onBeforeCompile = (s) => {
    s.uniforms.morkt = kvall.morkt;
    s.uniforms.dorr = kvall.dorr;
    s.vertexShader = 'varying vec3 vQ;varying vec2 vRum;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;vRum=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader = BRUS + 'uniform float morkt,dorr;varying vec3 vQ;varying vec2 vRum;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
${extra}
float akv=n3(vQ*2.3)*.6+n3(vQ*7.)*.4;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.93,.78),(.1+.16*akv)*smoothstep(-.05,.45,dot(diffuseColor.rgb,vec3(.333))));
diffuseColor.rgb*=.84+.3*akv;`)
      .replace('#include <opaque_fragment>', `float lit=dot(reflectedLight.directDiffuse,vec3(.333))/max(dot(diffuseColor.rgb,vec3(.333)),.02);
float streck=sin((gl_FragCoord.x+gl_FragCoord.y+n3(vQ*4.)*9.)*${STRECK});
outgoingLight=mix(outgoingLight,outgoingLight*vec3(.62,.6,.8),(1.-smoothstep(.3,.42,lit))*smoothstep(.1,.6,streck));
outgoingLight*=mix(vec3(1.),vec3(.5,.47,.7),morkt*smoothstep(-4.9,-4.1,vRum.y)*(1.-.85*dorr*(1.-smoothstep(.8,5.5,length(vRum-vec2(0.,-3.9))))));
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => namn;
  return m;
}
export const malat = malatMaterial();
/** Marken: gräs i breda penseldrag, en upptrampad stig i mitten och jordrader i grönsakslandet. */
export const markfarg = malatMaterial('mark', `
float drag=n3(vec3(vQ.x*.35+vQ.z*.12,3.,vQ.z*1.5))*.6+n3(vec3(vQ.x*1.1,7.,vQ.z*3.6))*.4;
vec3 gras=mix(${glsl('#79bf48')},${glsl('#a3dc66')},smoothstep(.2,.8,n3(vec3(vQ.xz*.17,5.).xzy)*.6+drag*.4));
float d=abs(vQ.x-sin(vQ.z*.2)*.7);
float land=(1.-smoothstep(-54.,-51.5,vQ.z))*smoothstep(-112.,-109.,vQ.z);
float rad=smoothstep(-.25,.35,sin(vQ.x*2.1+n3(vQ*.8)*1.2))*smoothstep(4.4,5.4,d)*(1.-smoothstep(12.2,13.4,abs(vQ.x)));
gras=mix(gras,${glsl('#a8794a')},land*rad*.75);
float stig=1.-smoothstep(-.3,.45,d-1.35-(n3(vec3(vQ.xz*.9,1.).xzy)-.5)*1.5);
diffuseColor.rgb=mix(gras,mix(${glsl('#e6cf9c')},${glsl('#f3e2ba')},drag),stig);`);

export const tiden = { value: 0 };
/** Vattnet: långa ljusa och mörka penseldrag som sakta glider. */
export const vattenfarg = new THREE.MeshBasicMaterial({ color: '#66c9ec' });
vattenfarg.onBeforeCompile = (s) => {
  s.uniforms.tid = tiden;
  s.vertexShader = 'varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = BRUS + 'uniform float tid;varying vec3 vQ;\n' + s.fragmentShader.replace('#include <color_fragment>', `
float a=n3(vec3(vQ.x*.16,tid*.05,vQ.z*.4)),b=n3(vec3(vQ.x*.42+a*2.,tid*.16+4.,vQ.z*1.9)),c=n3(vec3(vQ.x*3.,2.,vQ.z*7.));
diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#4bafd9')},smoothstep(.45,.8,a)*.7);
diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#b9ecf8')},smoothstep(.6,.72,b+c*.12)*.6);
diffuseColor.rgb*=.95+.1*c;`);
};

/** Konturerna bleknar med avståndet, som blek akvarell. Scenen sätter var det börjar. */
export const dimma = { farg: { value: new THREE.Color('#a6e3f2') }, nara: { value: 1e5 }, langt: { value: 2e5 } };
const linjer = new Map<number, THREE.ShaderMaterial>();
/** En mörk, lite ojämn kontur. Bredden är i formens egna mått. */
export function kontur(bredd: number) {
  let m = linjer.get(bredd);
  if (!m) {
    m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { df: dimma.farg, dn: dimma.nara, dl: dimma.langt },
      vertexShader: `${BRUS}attribute vec3 kontur;varying float vD;
void main(){vec4 p=vec4(position+kontur*${bredd.toFixed(4)}*(.45+1.1*n3(position*4.)),1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
vec4 mv=modelViewMatrix*p;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform vec3 df;uniform float dn,dl;varying float vD;
void main(){gl_FragColor=vec4(mix(${glsl(BLACK)},df,smoothstep(dn,dl,vD)),1.);
#include <colorspace_fragment>
}`,
    });
    linjer.set(bredd, m);
  }
  return m;
}
/** Samma riktning i hörn som delas, så att konturen inte spricker. */
export function konturform(g: G) {
  if (g.attributes.kontur) return g;
  const p = g.attributes.position, n = g.attributes.normal, summa = new Map<number, [number, number, number]>(), a = new Float32Array(p.count * 3);
  const h = (v: number, plus: number) => Math.round(v * 400) + plus;
  const nyckel = (i: number) => (h(p.getX(i), 4e4) * 3e5 + h(p.getZ(i), 15e4)) * 4e4 + h(p.getY(i), 1e4);
  const nycklar = Array.from({ length: p.count }, (_, i) => nyckel(i));
  nycklar.forEach((k, i) => {
    const s = summa.get(k) ?? [0, 0, 0];
    s[0] += n.getX(i);
    s[1] += n.getY(i);
    s[2] += n.getZ(i);
    summa.set(k, s);
  });
  nycklar.forEach((k, i) => {
    const s = summa.get(k)!, l = Math.hypot(...s) || 1;
    a.set([s[0] / l, s[1] / l, s[2] / l], i * 3);
  });
  return g.setAttribute('kontur', new THREE.BufferAttribute(a, 3));
}

// ---------- Former ----------
type G = THREE.BufferGeometry;
export type Farg = string | ((x: number, y: number, z: number) => string | THREE.Color);
export function farga(g: G, farg: Farg): G {
  const u = g.index ? g.toNonIndexed() : g;
  u.deleteAttribute('uv');
  const p = u.attributes.position, c = new THREE.Color(), a = new Float32Array(p.count * 3);
  if (typeof farg === 'string') c.set(farg);
  for (let i = 0; i < p.count; i++) {
    if (typeof farg !== 'string') c.set(farg(p.getX(i), p.getY(i), p.getZ(i)));
    c.toArray(a, i * 3);
  }
  return u.setAttribute('color', new THREE.BufferAttribute(a, 3));
}
type V = [number, number, number];
export const pa = (g: G, x: number, y: number, z: number, rot: V = [0, 0, 0], s: V = [1, 1, 1]) =>
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...s)));
/** En låda med mjuka hörn. */
export const lada = (b: number, h: number, d: number, f: Farg, hornradie = 0.1) => farga(new RoundedBoxGeometry(b, h, d, 2, Math.min(hornradie, Math.min(b, h, d) * 0.3)), f);
export const boll = (r: number, f: Farg, n = 18) => farga(new THREE.SphereGeometry(r, n, Math.round(n * 0.7)), f);
export const cyl = (r1: number, r2: number, h: number, f: Farg, n = 22) => farga(new THREE.CylinderGeometry(r1, r2, h, n), f);
export const piller = (r: number, l: number, f: Farg) => farga(new THREE.CapsuleGeometry(r, l, 6, 14), f);
export const ring = (R: number, r: number, f: Farg, b = Math.PI * 2) => farga(new THREE.TorusGeometry(R, r, 10, 36, b), f);
/** En svarvad form: krukor och morötter. */
export const svarv = (p: [number, number][], f: Farg, n = 26) => farga(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), f);
export const ror = (p: V[], r: number, f: Farg, n = 12) => farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), n, r, 8), f);
export const ihop = (g: G[]) => mergeGeometries(g);
const SOLTOPP = new THREE.Color('#c9ec7a');
/** Ett böjt grässtrå som ljusnar mot toppen. */
export function stra(h: number, boj: number, f: string, r = 0.3) {
  const g = new THREE.ConeGeometry(r, h, 5, 4, true).translate(0, h / 2, 0), p = g.attributes.position, bas = new THREE.Color(f), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const q = p.getY(i) / h;
    p.setX(i, p.getX(i) * 1.4 + boj * q * q);
    p.setY(i, p.getY(i) - Math.abs(boj) * q * q * 0.25);
  }
  g.computeVertexNormals();
  return farga(g, (_, y) => c.copy(bas).lerp(SOLTOPP, Math.max(0, Math.min(1, y / h)) * 0.45));
}
/** En blomma på stjälk, h hög och s stor. Många smala blad blir en solros. */
export function blomform(h: number, s: number, f: string, mitt = '#ffc933', n = 9) {
  const k = n > 9 ? 1.35 : 1;
  return ihop([
    ror([[0, 0, 0], [0.12 * s, h * 0.5, 0], [0, h, 0]], 0.07 * s, '#3f9a3c', 8),
    ...[0.3, 0.5].map((q, i) => pa(boll(0.4 * s, '#5cb548', 10), (i ? -1 : 1) * 0.38 * s, h * q, 0, [0, 0, i ? -0.5 : 0.5], [1.3, 0.2, 0.6])),
    ...Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return pa(boll(0.25 * s, f, 10), Math.cos(a) * 0.38 * s * k, h + Math.sin(a) * 0.38 * s * k, 0.05 * s, [0, 0, a], [1.15, n > 9 ? 0.36 : 0.55, 0.3]);
    }),
    pa(boll(0.27 * s * k, mitt, 14), 0, h, 0.12 * s, [0, 0, 0], [1, 1, 0.5]),
  ]);
}

/** Ett målat föremål med tecknad kontur. Med kant 0 blir det bara målat. */
export function sak(g: G, kant = 0.05, material: THREE.Material = malat) {
  const grupp = new THREE.Group(), m = new THREE.Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  grupp.add(m);
  if (kant) {
    const k = new THREE.Mesh(konturform(g), kontur(kant));
    k.userData.kontur = true;
    grupp.add(k);
  }
  return grupp;
}
/** Konturen för platt mark: alla sidor utom ovansidan, vars smala trianglar annars syns som svarta streck i gräset. */
export function markkontur(g: G, bredd: number) {
  const n = konturform(g), normal = n.attributes.normal, behall: number[] = [];
  for (let i = 0; i < normal.count; i += 3) if (normal.getY(i) < 0.9) behall.push(i, i + 1, i + 2);
  const ut = new THREE.BufferGeometry();
  for (const namn of ['position', 'kontur']) {
    const a = n.attributes[namn];
    ut.setAttribute(namn, new THREE.BufferAttribute(new Float32Array(behall.flatMap((i) => [a.getX(i), a.getY(i), a.getZ(i)])), 3));
  }
  const m = new THREE.Mesh(ut, kontur(bredd));
  m.userData.kontur = true;
  return m;
}
/** Ett litet hundben. */
export const benform = (f: string) =>
  ihop([pa(piller(0.07, 0.3, f), 0, 0, 0, [0, 0, Math.PI / 2]), ...[[-0.2, 0.08], [-0.2, -0.08], [0.2, 0.08], [0.2, -0.08]].map(([x, y]) => pa(boll(0.1, f, 10), x, y, 0))]);
/** Alltid samma "slump", så att världen ser likadan ut varje gång. */
export const slump = (a: number, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
