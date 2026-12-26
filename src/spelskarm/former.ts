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
/** Hur många bildpunkter som ritas för varje punkt på skärmen, i sidled. Det som räknas i bildpunkter, som strecken i skuggorna, läser värdet här (se `skarpa.ts`). */
export const tathet = { value: Math.min(2, globalThis.devicePixelRatio || 1) };

export const tiden = { value: 0 };
/** Var kameran är. Det som målas framför allt annat göms inte av dimman, utan får själv se efter hur långt bort det är. */
export const ogat = new THREE.Vector3();
/** Draget från humlans vingar: x, z och styrka. Gräset viker sig bort från den. */
export const vinddrag = { value: new THREE.Vector3() };
/** Vinden: `vaj` säger hur många meter varje hörn får gunga. Det som saknar värdet står stilla. */
const VIND = `uniform float tid;uniform vec3 drag;attribute float vaj;
vec3 vind(vec3 p){vec2 ifran=p.xz-drag.xy;float d=length(ifran)+.01,k=drag.z*exp(-d*d*.018);
return vaj*k*(5.+2.5*sin(tid*31.+p.x*2.+p.z*3.))*vec3(ifran.x/d,-.25,ifran.y/d)+vaj*vec3(sin(tid*1.3+p.x*.35+p.z*.22)+.4*sin(tid*2.7+p.x*1.3+p.z),0.,.5*cos(tid*1.1+p.z*.4+p.x*.2));}
`;
/** Öppningens hall: `morkt` är hur mycket lamporna har dimmats, `dorr` hur mycket dagsljus som faller in genom dörren. Båda är 0 överallt annars. */
export const kvall = { morkt: { value: 0 }, dorr: { value: 0 } };
/** Mörkret inne i traktorns lada: mitten i sidled, dörrens z, halva bredden och hur mörkt det är. Styrkan är 0 överallt annars. */
export const ladan = { value: new THREE.Vector4() };
/** Mörkret kan ta slut igen längre bort, vid `slut` (z), och lyktor lyser upp det: x, z, radie och styrka. `mjuk` är hur långsamt det mörknar, där 1 är en skarp kant. */
export const lyktor = { slut: { value: -1e5 }, mjuk: { value: 1 }, ljus: { value: [0, 1, 2].map(() => new THREE.Vector4()) } };
/** Eget skuggspråk till ett material: deklarationer för bildpunkterna, värden utifrån, och deklarationer och kod för hörnen. */
interface Tillagg { nyckel?: string; huvud?: string; uniformer?: Record<string, { value: unknown }>; horn?: [deklarationer: string, kod: string] }
/** Hur ett målat material är gjort, så att det går att göra om med något mer i. */
interface Recept { namn: string; extra: string; tillagg: Tillagg }
export const recepten = new WeakMap<THREE.Material, Recept>();
/** Färgen ligger i hörnen, så att mycket kan slås ihop till ett ritanrop. Akvarellen och de streckade skuggorna läggs på här. */
export function malatMaterial(namn = 'malat', extra = '', tillagg: Tillagg = {}) {
  const { nyckel = namn, huvud = '', uniformer = {}, horn = ['', ''] } = tillagg, m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
  recepten.set(m, { namn, extra, tillagg });
  m.onBeforeCompile = (s) => {
    s.uniforms.tid = tiden;
    s.uniforms.tathet = tathet;
    s.uniforms.drag = vinddrag;
    s.uniforms.morkt = kvall.morkt;
    s.uniforms.dorr = kvall.dorr;
    s.uniforms.ladan = ladan;
    s.uniforms.morkslut = lyktor.slut;
    s.uniforms.morkmjuk = lyktor.mjuk;
    s.uniforms.lyktor = lyktor.ljus;
    Object.assign(s.uniforms, uniformer);
    s.vertexShader = VIND + 'varying vec3 vQ;varying vec2 vRum;\n' + horn[0] + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + horn[1] + 'transformed+=vind(position);vQ=position;\n#ifdef USE_SKINNING\nvRum=(boneMatX*vec4(position,1.)).xz;\n#else\nvRum=(modelMatrix*vec4(position,1.)).xz;\n#endif\n');
    s.fragmentShader = BRUS + 'uniform float tid,tathet,morkt,dorr,morkslut,morkmjuk;uniform vec4 ladan,lyktor[3];varying vec3 vQ;varying vec2 vRum;\n' + huvud + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
${extra}
float akv=n3(vQ*2.3)*.6+n3(vQ*7.)*.4;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.93,.78),(.1+.16*akv)*smoothstep(-.05,.45,dot(diffuseColor.rgb,vec3(.333))));
diffuseColor.rgb*=.84+.3*akv;`)
      .replace('#include <opaque_fragment>', `float lit=dot(reflectedLight.directDiffuse,vec3(.333))/max(dot(diffuseColor.rgb,vec3(.333)),.02);
float streck=sin((gl_FragCoord.x+gl_FragCoord.y+n3(vQ*4.)*9.)*1.05/tathet);
outgoingLight=mix(outgoingLight,outgoingLight*vec3(.62,.6,.8),(1.-smoothstep(.3,.42,lit))*smoothstep(.1,.6,streck));
${namn === 'malat' ? 'float rand=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.)*smoothstep(-.1,.7,normal.y);outgoingLight+=(outgoingLight*.55+vec3(.05,.045,.02))*rand;' : ''}
outgoingLight*=mix(vec3(1.),vec3(.5,.47,.7),morkt*smoothstep(-4.9,-4.1,vRum.y)*(1.-.85*dorr*(1.-smoothstep(.8,5.5,length(vRum-vec2(0.,-3.9))))));
if(ladan.w>.001){float sv=ladan.w*(1.-smoothstep(ladan.y-.7*morkmjuk,ladan.y+.9*morkmjuk,vRum.y))*(1.-step(ladan.z,abs(vRum.x-ladan.x)))*smoothstep(morkslut-.9,morkslut+.7,vRum.y),ly=0.;
for(int i=0;i<3;i++)ly=max(ly,lyktor[i].w*(1.-smoothstep(.3,1.,length(vRum-lyktor[i].xy)/max(lyktor[i].z,.01))));
outgoingLight*=mix(mix(vec3(1.),vec3(.06,.045,.11),sv),vec3(1.2,1.04,.78),ly*smoothstep(0.,.2,sv));}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => nyckel;
  return m;
}
export const malat = malatMaterial();
/** Marken: gräs i breda penseldrag, en upptrampad stig i mitten och jordrader i grönsakslandet. */
export const markfarg = malatMaterial('mark', `
float drag=n3(vec3(vQ.x*.35+vQ.z*.12,3.,vQ.z*1.5))*.6+n3(vec3(vQ.x*1.1,7.,vQ.z*3.6))*.4;
vec3 gras=mix(${glsl('#76bd48')},${glsl('#a9de68')},smoothstep(.2,.8,n3(vec3(vQ.xz*.17,5.).xzy)*.6+drag*.4));
float dutt=n3(vec3(vQ.x*3.4+vQ.z*.5,2.,vQ.z*1.3));
gras=mix(gras,${glsl('#57a03c')},smoothstep(.66,.74,dutt)*.28);
gras=mix(gras,${glsl('#cdee86')},(1.-smoothstep(.22,.3,dutt))*.45);
float d=abs(vQ.x-sin(vQ.z*.2)*.7);
float land=(1.-smoothstep(-54.,-51.5,vQ.z))*smoothstep(-112.,-109.,vQ.z);
float rad=smoothstep(-.25,.35,sin(vQ.x*2.1+n3(vQ*.8)*1.2))*smoothstep(4.4,5.4,d)*(1.-smoothstep(12.2,13.4,abs(vQ.x)));
gras=mix(gras,${glsl('#a8794a')},land*rad*.75);
float stig=1.-smoothstep(-.3,.45,d-1.35-(n3(vec3(vQ.xz*.9,1.).xzy)-.5)*1.5);
diffuseColor.rgb=mix(gras,mix(${glsl('#e6cf9c')},${glsl('#f3e2ba')},drag),stig);
diffuseColor.rgb*=1.-.55*stig*(1.-stig);
float moln=smoothstep(.46,.66,n3(vec3(vQ.x*.06+tid*.03,8.,vQ.z*.06+tid*.018))*.8+n3(vec3(vQ.x*.21+tid*.03,3.,vQ.z*.21))*.2);
diffuseColor.rgb*=mix(vec3(1.12,1.08,.96),vec3(.86,.93,.97),moln);`);

/** Vattnet: långa ljusa och mörka penseldrag som sakta glider. `extra` kan rita mer ovanpå. */
export function vattenmaterial(namn = 'vatten', extra = '', { huvud = '', uniformer = {}, horn = ['', ''] }: Tillagg = {}) {
  const m = new THREE.MeshBasicMaterial({ color: '#66c9ec' });
  m.onBeforeCompile = (s) => {
    s.uniforms.tid = tiden;
    Object.assign(s.uniforms, uniformer);
    s.vertexShader = 'varying vec3 vQ;\n' + horn[0] + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${horn[1]}vQ=(modelMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = BRUS + 'uniform float tid;varying vec3 vQ;\n' + huvud + s.fragmentShader.replace('#include <color_fragment>', `
float a=n3(vec3(vQ.x*.16,tid*.05,vQ.z*.4)),b=n3(vec3(vQ.x*.42+a*2.,tid*.16+4.,vQ.z*1.9)),c=n3(vec3(vQ.x*3.,2.,vQ.z*7.));
diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#4bafd9')},smoothstep(.45,.8,a)*.7);
diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#b9ecf8')},smoothstep(.6,.72,b+c*.12)*.6);
diffuseColor.rgb*=.95+.1*c;
float glitter=n3(vec3(vQ.x*2.6,tid*.9,vQ.z*6.))*n3(vec3(vQ.x*.3+tid*.1,5.,vQ.z*.5));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.98,.86),smoothstep(.5,.56,glitter)*.9);
${extra}`);
  };
  m.customProgramCacheKey = () => namn;
  return m;
}
export const vattenfarg = vattenmaterial();

/** Skummet vid stranden: bubblor som sakta öppnar och stänger sig. */
export function skummaterial(namn = 'skum', extra = '', { huvud = '', uniformer = {} }: Tillagg = {}) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.tid = tiden;
    Object.assign(s.uniforms, uniformer);
    s.vertexShader = 'varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;');
    s.fragmentShader = BRUS + 'uniform float tid;varying vec3 vQ;\n' + huvud + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
${extra}
diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#7fd2ee')},smoothstep(.56,.62,n3(vec3(vQ.x*1.7,tid*.35,vQ.z*1.7+tid*.12)))*.75);`);
  };
  m.customProgramCacheKey = () => namn;
  return m;
}
export const skumfarg = skummaterial();

/** Konturerna bleknar med avståndet, som blek akvarell. Scenen sätter var det börjar. */
export const dimma = { farg: { value: new THREE.Color('#a6e3f2') }, nara: { value: 1e5 }, langt: { value: 2e5 } };
const linjer = new Map<string, THREE.ShaderMaterial>();
/** En mörk, lite ojämn kontur. Bredden är i formens egna mått. Vatten får en blå linje. Bredden och färgen är värden utifrån, så att alla konturer delar på samma program i grafikkortet. */
export function kontur(bredd: number, farg: string = BLACK) {
  const nyckel = bredd + farg;
  let m = linjer.get(nyckel);
  if (!m) {
    m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      shadowSide: THREE.BackSide,
      uniforms: { tid: tiden, drag: vinddrag, df: dimma.farg, dn: dimma.nara, dl: dimma.langt, kbredd: { value: bredd }, kfarg: { value: new THREE.Color(farg) } },
      vertexShader: `${BRUS}${VIND}
#include <skinning_pars_vertex>
uniform float kbredd;attribute vec3 kontur;varying float vD;
void main(){vec4 p=vec4(position+kontur*kbredd*(.45+1.1*n3(position*4.))+vind(position),1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
#ifdef USE_SKINNING
vec4 mv=viewMatrix*(getBoneMatrix(skinIndex.x)*p);
#else
vec4 mv=modelViewMatrix*p;
#endif
vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform vec3 df,kfarg;uniform float dn,dl;varying float vD;
void main(){gl_FragColor=vec4(mix(kfarg,df,smoothstep(dn,dl,vD)),1.);
#include <colorspace_fragment>
}`,
    });
    m.userData.linje = true;
    linjer.set(nyckel, m);
  }
  return m;
}
/** Samma riktning i hörn som delas, så att konturen inte spricker. */
export function konturform(g: G) {
  if (g.attributes.kontur) return g;
  const p = g.attributes.position, n = g.attributes.normal, antal = p.count, platser = new Map<number, number>(), vilken = new Int32Array(antal), summa = new Float64Array(antal * 3), a = new Float32Array(antal * 3);
  const h = (v: number, plus: number) => Math.round(v * 400) + plus;
  for (let i = 0; i < antal; i++) {
    const nyckel = (h(p.getX(i), 4e4) * 3e5 + h(p.getZ(i), 15e4)) * 4e4 + h(p.getY(i), 1e4);
    let s = platser.get(nyckel);
    if (s === undefined) platser.set(nyckel, (s = platser.size * 3));
    vilken[i] = s;
    summa[s] += n.getX(i);
    summa[s + 1] += n.getY(i);
    summa[s + 2] += n.getZ(i);
  }
  for (let i = 0; i < antal; i++) {
    const s = vilken[i], l = Math.hypot(summa[s], summa[s + 1], summa[s + 2]) || 1;
    for (let k = 0; k < 3; k++) a[i * 3 + k] = summa[s + k] / l;
  }
  return g.setAttribute('kontur', new THREE.BufferAttribute(a, 3));
}

/** Gör en del redo att slås ihop med andra under en gemensam kontur. `hur` är hur tjock just den här delens linje ska vara: 1 som de andra, 0 ingen alls. */
export function kantad(g: G, hur = 1): G {
  konturform(g);
  if (hur !== 1) {
    const a = g.attributes.kontur.clone();
    (a.array as Float32Array).forEach((v, i, alla) => (alla[i] = v * hur));
    g.setAttribute('kontur', a);
  }
  return g.index ? g : g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
}

// ---------- Former ----------
type G = THREE.BufferGeometry;
export type Farg = string | ((x: number, y: number, z: number) => string | THREE.Color);
export function farga(g: G, farg: Farg): G {
  const u = g.index ? g.toNonIndexed() : g;
  u.deleteAttribute('uv');
  const p = u.attributes.position, c = new THREE.Color(), a = new Float32Array(p.count * 3);
  let sist: string | THREE.Color = '';
  if (typeof farg === 'string') c.set(farg);
  for (let i = 0; i < a.length; i += 3) {
    if (typeof farg !== 'string') {
      const q = farg(p.getX(i / 3), p.getY(i / 3), p.getZ(i / 3));
      if (q !== sist || typeof q !== 'string') c.set((sist = q));
    }
    a[i] = c.r;
    a[i + 1] = c.g;
    a[i + 2] = c.b;
  }
  return u.setAttribute('color', new THREE.BufferAttribute(a, 3));
}
type V = [number, number, number];
export const pa = (g: G, x: number, y: number, z: number, rot: V = [0, 0, 0], s: V = [1, 1, 1]) =>
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...s)));
/** En låda med mjuka hörn. */
/** Tunna och små saker får färre trianglar: runda hörn syns ändå inte på dem. */
export const lada = (b: number, h: number, d: number, f: Farg, hornradie = 0.1) => { const tunnast = Math.min(b, h, d); return farga(new RoundedBoxGeometry(b, h, d, tunnast < 0.25 ? 1 : 2, Math.min(hornradie, tunnast * 0.3)), f); };
/** En rak bräda utan rundade kanter, för långa staket och annat som det finns många av. */
export const brada = (b: number, h: number, d: number, f: Farg) => farga(new THREE.BoxGeometry(b, h, d), f);
export const boll = (r: number, f: Farg, n = 18) => farga(new THREE.SphereGeometry(r, n, Math.round(n * 0.7)), f);
/** En platt prick som ligger an mot ytan i punkten p, där n pekar rakt ut. */
export const prick = (p: THREE.Vector3, n: THREE.Vector3, r: number, f: Farg, sidor = 8) => boll(r, f, sidor).applyMatrix4(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), new THREE.Vector3(1, 0.35, 1)));
export const cyl = (r1: number, r2: number, h: number, f: Farg, n = 22) => farga(new THREE.CylinderGeometry(r1, r2, h, n), f);
export const piller = (r: number, l: number, f: Farg) => farga(new THREE.CapsuleGeometry(r, l, r < 0.12 ? 3 : 6, r < 0.12 ? 10 : 14), f);
export const ring = (R: number, r: number, f: Farg, b = Math.PI * 2, [tjock, runt] = r < 0.07 ? [6, 32] : [10, 36]) => farga(new THREE.TorusGeometry(R, r, tjock, runt, b), f);
/** En svarvad form: krukor och morötter. */
export const svarv = (p: [number, number][], f: Farg, n = 26) => farga(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), f);
export const ror = (p: V[], r: number, f: Farg, n = 12, sidor = 8) => farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), n, r, sidor), f);
/** En mjuk yta genom rader av punkter. Sista raden möter den första. Med `sluten` möter också sista punkten i raden den första. */
export function hud(rader: V[][], sluten = false, varv = true): G {
  const n = rader[0].length, R = rader.length, index: number[] = [], g = new THREE.BufferGeometry();
  for (let i = 0; i < (varv ? R : R - 1); i++) for (let k = 0; k < (sluten ? n : n - 1); k++) {
    const a = i * n + k, b = ((i + 1) % R) * n + k, c = i * n + ((k + 1) % n), d = ((i + 1) % R) * n + ((k + 1) % n);
    index.push(a, b, c, c, b, d);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(rader.flat(2), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
export function ihop(g: G[]) {
  // Rör sig en del i vinden måste alla ha värdet, annars går de inte att slå ihop.
  if (g.some((q) => q.attributes.vaj)) for (const q of g) if (!q.attributes.vaj) q.setAttribute('vaj', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count), 1));
  return mergeGeometries(g);
}
/** Låter formen gunga i vinden: stilla vid marken och mest vid höjden h. */
export function vajande(g: G, h: number, styrka = 0.035) {
  const p = g.attributes.position;
  return g.setAttribute('vaj', new THREE.BufferAttribute(Float32Array.from({ length: p.count }, (_, i) => Math.max(0, Math.min(1.2, p.getY(i) / h)) ** 2 * h * styrka), 1));
}
const SOLTOPP = new THREE.Color('#c9ec7a');
/** Ett böjt grässtrå som ljusnar mot toppen. `sidor` och `leder` säger hur fint det är format. */
export function stra(h: number, boj: number, f: string, r = 0.3, topp: THREE.Color = SOLTOPP, [sidor, leder] = [5, 4]) {
  const g = new THREE.ConeGeometry(r, h, sidor, leder, true).translate(0, h / 2, 0), p = g.attributes.position, bas = new THREE.Color(f), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const q = p.getY(i) / h;
    p.setX(i, p.getX(i) * 1.4 + boj * q * q);
    p.setY(i, p.getY(i) - Math.abs(boj) * q * q * 0.25);
  }
  g.computeVertexNormals();
  // Mörkt nere vid roten och ljust där solen når.
  return vajande(farga(g, (_, y) => c.copy(bas).multiplyScalar(0.66 + 0.34 * Math.min(1, Math.max(0, y / h) * 2.6)).lerp(topp, Math.max(0, Math.min(1, y / h)) ** 1.5 * 0.6)), h);
}
/** En blomma på stjälk, h hög och s stor. Många smala blad blir en solros. */
export function blomform(h: number, s: number, f: string, mitt = '#ffc933', n = 9) {
  // En solros har så många blad att varje blad får vara enkelt.
  const k = n > 9 ? 1.35 : 1, sidor = n === 9 ? 10 : 7;
  return vajande(ihop([
    ror([[0, 0, 0], [0.12 * s, h * 0.5, 0], [0, h, 0]], 0.07 * s, '#3f9a3c', 8),
    ...[0.3, 0.5].map((q, i) => pa(boll(0.4 * s, '#5cb548', n < 9 ? 7 : 10), (i ? -1 : 1) * 0.38 * s, h * q, 0, [0, 0, i ? -0.5 : 0.5], [1.3, 0.2, 0.6])),
    ...Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return pa(boll(0.25 * s, f, sidor), Math.cos(a) * 0.38 * s * k, h + Math.sin(a) * 0.38 * s * k, 0.05 * s, [0, 0, a], [1.15, n > 9 ? 0.36 : 0.55, 0.3]);
    }),
    pa(boll(0.27 * s * k, mitt, n < 9 ? 10 : 14), 0, h, 0.12 * s, [0, 0, 0], [1, 1, 0.5]),
  ]), h, 0.02);
}
/** Ett brett blad som böjer sig utåt, med ljus mittnerv. */
export function storblad(h: number, boj: number, f: string, [runt, upp] = [10, 8]) {
  const g = new THREE.SphereGeometry(0.5, runt, upp).scale(0.62 * h, h, 0.1 * h).translate(0, h / 2, 0), bas = new THREE.Color(f), c = new THREE.Color(), nerv = new THREE.Color('#d3ee8e');
  const u = farga(g, (x, y) => c.copy(bas).multiplyScalar(0.7 + 0.3 * Math.min(1, (y / h) * 2)).lerp(nerv, Math.abs(x) < 0.03 * h ? 0.5 : (y / h) * 0.18)), q = u.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const t = q.getY(i) / h;
    q.setZ(i, q.getZ(i) + boj * h * t * t);
    q.setY(i, q.getY(i) * (1 - Math.abs(boj) * 0.4 * t));
  }
  u.computeVertexNormals();
  return vajande(u, h, 0.03);
}
/** En liten ängsblomma på marken. Få trianglar, för de är många. */
export const angsblomma = (h: number, f: string) => {
  const blad = new THREE.CircleGeometry(0.17, 10).rotateX(0.5 - Math.PI / 2), a = blad.attributes.position;
  for (let i = 2; i < a.count; i += 2) a.setXYZ(i, a.getX(i) * 0.5, a.getY(i) * 0.5, a.getZ(i) * 0.5);
  return vajande(ihop([pa(cyl(0.015, 0.02, h, '#4da63a', 3), 0, h / 2, 0), pa(farga(blad, f), 0, h, 0), pa(boll(0.055, f === '#ffd94a' ? '#f0a020' : '#ffc933', 5), 0, h + 0.02, 0.01)]), h, 0.12);
};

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
/** Lågt eller smått: skuggan skulle knappt synas, och bilden går fortare att rita utan den. */
export const utanSkugga = <T extends THREE.Object3D>(g: T): T => {
  g.traverse((o) => (o.castShadow = false));
  return g;
};
const LANGT = 9, SKIVA = 4;
/**
 * Var formen är på riktigt längs banan, i skivor om den är lång. Det som inte syns släcks efter den platsen.
 * Säger någon fel plats, eller är en stock så lång att ena änden syns när mitten är förbi, skulle den annars försvinna mitt i bilden.
 * Det som med flit ska försvinna tidigare, för att det annars skymmer hundarna, har `userData.slapps` och följer platsen det fick.
 * `linje` är sant för det som ska ha en kontur. Den räknas ut för hela formen, så att den inte spricker mellan skivorna.
 */
export function dela(g: G, z: number, linje = false): { z: number; g: G }[] {
  if (g.userData.slapps) return [{ z, g }];
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  if (max.z - min.z <= LANGT) return [{ z: THREE.MathUtils.clamp(z, min.z, max.z), g }];
  if (linje) konturform(g);
  const av = new Map<number, number[]>(), tre = (g.index ? g.toNonIndexed() : g), q = tre.attributes.position;
  for (let i = 0; i < q.count; i += 3) {
    const a = q.getZ(i), b = q.getZ(i + 1), c = q.getZ(i + 2), n = Math.floor((Math.min(a, b, c) + Math.min(SKIVA, Math.max(a, b, c) - Math.min(a, b, c)) / 2) / SKIVA);
    av.get(n)?.push(i) ?? av.set(n, [i]);
  }
  return [...av].map(([n, fran]) => {
    const ut = new THREE.BufferGeometry();
    for (const [namn, a] of Object.entries(tre.attributes) as [string, THREE.BufferAttribute][]) {
      const m = a.itemSize, ny = new (a.array.constructor as Float32ArrayConstructor)(fran.length * 3 * m);
      fran.forEach((i, k) => ny.set((a.array as Float32Array).subarray(i * m, (i + 3) * m), k * 3 * m));
      ut.setAttribute(namn, new THREE.BufferAttribute(ny, m, a.normalized));
    }
    return { z: (n + 0.5) * SKIVA, g: ut };
  });
}
/** Hur mycket av en remsa som syns: från det närmaste z till det bortersta. Konturerna bleknar bort tidigare, och skuggorna når inte lika långt. */
export type Klipp = (fran: number, till: number, kontur: number, skugga: number, syns?: number) => void;
/** Mycket som står i rad längs banan, som ett enda ritanrop. Bara den del som syns ritas, för delarna ligger i ordning bortåt från z0. */
export function remsa(delar: { z: number; g: G }[], z0: number, kant: number, material: THREE.Material = malat): { g: THREE.Object3D; klipp: Klipp } {
  const ordning = [...delar].sort((a, b) => b.z - a.z), start: number[] = [];
  let horn = 0;
  // Har någon del sin egen linjetjocklek, från `kantad`, måste alla ha värdet.
  if (ordning.some((d) => d.g.attributes.kontur)) for (const d of ordning) konturform(d.g).setIndex(null);
  // start[m] är det första hörnet som ligger minst m meter in.
  for (const d of ordning) {
    while (start.length <= Math.floor(z0 - d.z)) start.push(horn);
    horn += d.g.attributes.position.count;
  }
  const vid = (m: number) => start[Math.max(0, m)] ?? horn, hel = ihop(ordning.map((d) => d.g));
  // Är spannet tomt blir det -1. Då hoppar grafikmotorn över ritanropet, i stället för att skicka ett utan trianglar.
  const spann = (g: G, fran: number, till: number) => { const a = vid(Math.floor(z0 - fran)), antal = vid(Math.ceil(z0 - till)) - a; g.setDrawRange(a, antal > 0 ? antal : -1); };
  if (!kant) {
    const m = new THREE.Mesh(hel, material);
    m.receiveShadow = true;
    return { g: m, klipp: (fran, till, _kontur, _skugga, syns = fran) => spann(hel, syns, till) };
  }
  const g = sak(hel, kant, material), rand = new THREE.BufferGeometry();
  // Konturen delar hörn med formen, men får sitt eget spann.
  for (const [namn, a] of Object.entries(hel.attributes)) rand.setAttribute(namn, a);
  (g.children[1] as THREE.Mesh).geometry = rand;
  const m = g.children[0] as THREE.Mesh, nu = { fran: 0, syns: 0, till: 0, skugga: 0 };
  m.onBeforeShadow = () => spann(hel, nu.fran, nu.skugga);
  m.onAfterShadow = () => spann(hel, nu.syns, nu.till);
  return { g, klipp: (fran, till, kontur, skugga, syns = fran) => {
    Object.assign(nu, { fran, syns, till, skugga: Math.max(till, skugga) });
    spann(hel, syns, till);
    spann(rand, syns, Math.max(till, kontur));
  } };
}
/** Konturen för platt mark: alla sidor utom ovansidan, vars smala trianglar annars syns som svarta streck i gräset. */
export function markkontur(g: G, bredd: number, material: THREE.Material = kontur(bredd)) {
  const n = konturform(g), normal = n.attributes.normal, behall: number[] = [];
  for (let i = 0; i < normal.count; i += 3) if (normal.getY(i) < 0.9) behall.push(i, i + 1, i + 2);
  const ut = new THREE.BufferGeometry();
  for (const namn of ['position', 'kontur']) {
    const a = n.attributes[namn];
    ut.setAttribute(namn, new THREE.BufferAttribute(new Float32Array(behall.flatMap((i) => [a.getX(i), a.getY(i), a.getZ(i)])), 3));
  }
  const m = new THREE.Mesh(ut, material);
  m.userData.kontur = true;
  return m;
}
/** Ett litet hundben. */
export const benform = (f: string) =>
  ihop([pa(farga(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 9, 1, true), f), 0, 0, 0, [0, 0, Math.PI / 2]), ...[[-0.2, 0.08], [-0.2, -0.08], [0.2, 0.08], [0.2, -0.08]].map(([x, y]) => pa(boll(0.1, f, 9), x, y, 0))]);
/** Alltid samma "slump", så att världen ser likadan ut varje gång. */
export const slump = (a: number, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const TOM = new THREE.BufferGeometry();
/** Lämnar tillbaka minnet för en värld eller en scen som är slut. Formen byts mot en tom, så att de stora listorna släpps även om någon fil minns saken. */
export function slapp(rot: THREE.Object3D) {
  rot.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    // Platserna för allt som är likadant ligger i egna listor på grafikkortet.
    if (o instanceof THREE.InstancedMesh) o.dispose();
    // En figur med leder har en egen tabell över dem där.
    if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose();
    o.geometry = TOM;
    // En lång remsa minns hela sin form här.
    o.onBeforeRender = o.onAfterRender = o.onBeforeShadow = o.onAfterShadow = () => {};
  });
}
