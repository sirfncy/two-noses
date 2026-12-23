import * as THREE from 'three';
import { kant, kanter, type Bana } from '../regler/bana';
import { angsblomma, blomform, boll, cyl, farga, glsl, ihop, kontur, malat, malatMaterial, markkontur, pa, sak, skumfarg, skummaterial, slump, stra, utanSkugga, vajande, vattenfarg, vattenmaterial, type Farg } from './former';
import { DIKE, kanalkarta, KARTAN, UTLOPP, utlopp } from './kanal';
import { sten } from './klippor';
import type { Pensel, Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, GUL = new THREE.Color('#ffe28c');
const MAJSBLAD = ['#5f9a34', '#79b044', '#4f8a2f'], HALM = ['#c48a2c', '#d9a93c', '#b87d28'], GRON = ['#7fa83c', '#98b94a', '#6b9636'], ANG = ['#e8432f', '#3f7fe0', '#fffdf4', '#e8432f'];
/** Så långt åt sidorna marken målas. Längre bort är allt dis. */
const BRETT = 70;
/** Bilden över vägen: från den här platsen och så här många meter bort. */
const FRAN = 42, LANGD = 512, PUNKTER = 1024;

// ---------- Vägen ----------
/** Grusvägens mitt längs banan. Den går fram till vattentanken och börjar igen på andra sidan diket. Däremellan är det bara åker. */
const VAG: [z: number, x: number][] = [
  [45, 0], [8, 0], [3, -0.7], [-1, -2.4], [-5, -5.2], [-9, -8.2], [-12, -9.4], [-54, -3], [-66, -3],
  [-78, -1], [-90, 1.5], [-104, 0], [-120, 0], [-131, 1.8], [-144, 0], [-157, 2.6], [-166, 4.5], [-179, 4.5], [-190, 0.6], [-205, 0], [-216, -1.4], [-228, 0], [-246, 0], [-274, 0], [-368, 0], [-390, 0], [-399, -0.8], [-407, -4.2], [-416, -7.2], [-440, -10], [-470, -12],
];
/** Vägens mitt och hur mycket den lutar åt sidan, x per meter z. */
export function vagen(z: number): [mitt: number, lut: number] {
  const n = Math.max(0, Math.min(VAG.length - 2, VAG.findIndex(([q]) => q <= z) - 1)), lut = (i: number) => { const a = VAG[Math.max(0, i - 1)], b = VAG[Math.min(VAG.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
  const [z0, x0] = VAG[n], [z1, x1] = VAG[n + 1], h = z1 - z0, t = Math.max(0, Math.min(1, (z - z0) / h)), m0 = lut(n) * h, m1 = lut(n + 1) * h;
  return [(2 * t ** 3 - 3 * t * t + 1) * x0 + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * x1 + (t ** 3 - t * t) * m1, ((6 * t * t - 6 * t) * x0 + (3 * t * t - 4 * t + 1) * m0 + (6 * t - 6 * t * t) * x1 + (3 * t * t - 2 * t) * m1) / h];
}
/** Där maskinerna står är vägen en gårdsplan. */
const PLANER: [z: number, bredd: number][] = [[-80, 3], [-101, 2.4], [-163, 3.4], [-252, 4]];
const AKERN = [-9.5, -58] as const;
const halvbredd = (z: number) => 1.7 + PLANER.reduce((s, [q, b]) => s + b * Math.exp(-((z - q) ** 2) / 14), 0) - 5 * Math.max(0, Math.min(1, (AKERN[0] - z) / 5, (z - AKERN[1]) / 5));

/** Allt som skuggspråket behöver veta om marken på varje z: vägens mitt, lutning och halva bredd, och hur långt det är till närmaste dike. */
function vagbild(kanterna: number[]) {
  const d = new Uint16Array(PUNKTER * 4), h = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < PUNKTER; i++) {
    const z = FRAN - ((i + 0.5) / PUNKTER) * LANGD, [mitt, lut] = vagen(z);
    d.set([h(mitt), h(1 / Math.hypot(1, lut)), h(halvbredd(z)), h(Math.min(8, ...kanterna.map((k) => Math.abs(k - z))))], i * 4);
  }
  const t = new THREE.DataTexture(d, PUNKTER, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Marken i fem delar: stubbåkern, bygget, trädan, pumplandet och skogskanten. */
const vagbilden = { value: null as THREE.Texture | null };
const akerfarg = malatMaterial('aker', `
vec4 vg=texture2D(vagbild,vec2((${FRAN}.-vQ.z)/${LANGD}.,.5));
float ax=abs(vQ.x),bygg=(1.-smoothstep(-60.,-58.,vQ.z))*smoothstep(-113.,-111.,vQ.z),trada=(1.-smoothstep(-113.,-111.,vQ.z))*smoothstep(-239.,-237.,vQ.z),land=(1.-smoothstep(-239.,-237.,vQ.z))*smoothstep(-320.,-300.,vQ.z),skog=1.-smoothstep(-320.,-300.,vQ.z),aker=1.-max(max(bygg,trada),max(land,skog));
float drag=n3(vec3(vQ.x*.35+vQ.z*.12,3.,vQ.z*1.5))*.6+n3(vec3(vQ.x*1.1,7.,vQ.z*3.6))*.4,stor=smoothstep(.2,.8,n3(vec3(vQ.xz*.17,5.).xzy)*.6+drag*.4),dutt=n3(vec3(vQ.x*3.4+vQ.z*.5,2.,vQ.z*1.3));
vec3 m=mix(${glsl('#d3a050')},${glsl('#ecc67c')},stor);
m=mix(m,mix(${glsl('#cda673')},${glsl('#e3c79a')},stor),bygg);
m=mix(m,mix(${glsl('#b3b04e')},${glsl('#d8cf78')},stor),trada);
m=mix(m,mix(${glsl('#8f5c33')},${glsl('#b07d47')},stor),land);
m=mix(m,mix(${glsl('#7ba84a')},${glsl('#a9c763')},stor),skog);
// Raderna efter tröskan, och i pumplandet jordens fåror.
float rad=sin(vQ.x*2.9+sin(vQ.z*.11)*1.5+n3(vec3(vQ.xz*.6,2.))*1.1);
m=mix(m,mix(${glsl('#b27b3b')},${glsl('#6f4526')},land),smoothstep(.15,.8,rad)*(aker*.5+land*.6));
m=mix(m,${glsl('#fae3a6')},(1.-smoothstep(-.98,-.55,rad))*aker*.55);
m=mix(m,mix(${glsl('#b98a55')},${glsl('#87963a')},trada),smoothstep(.66,.74,dutt)*(.3*bygg+.34*trada+.25*skog));
m=mix(m,${glsl('#f1e6a2')},(1.-smoothstep(.22,.3,dutt))*.4*max(trada,skog));
// Grus i olika grå och bruna korn.
float korn=n3(vec3(vQ.xz*7.,1.).xzy);
m=mix(m,${glsl('#a79a88')},smoothstep(.7,.76,korn)*bygg*.6);
// Hur långt det är till vägens kant.
float d=(vQ.x-vg.x)*vg.y,da=abs(d)-(n3(vec3(vQ.xz*.9,1.).xzy)-.5)*.8;
// Gräs i dikeskanterna, fram till vägen, och under vetet. Det sticker ut i tungor och fläckar, så att det aldrig blir en rak kant.
float kantgras=smoothstep(.3,.66,(1.-smoothstep(.2,3.4,vg.a+(drag-.5)*2.4+(n3(vec3(vQ.x*.42,11.,vQ.z*.3))-.5)*4.2+(dutt-.5)*1.5)))*smoothstep(.1,.7,da-vg.z+(dutt-.5)*1.1);
m=mix(m,mix(${glsl('#8fae48')},${glsl('#b8c866')},stor),max(kantgras,smoothstep(12.2,14.6,ax+(drag-.5)*2.4)*.8*(1.-land))*.85);
// Vägen: ljust grus med två mörkare hjulspår och lite gräs i mitten.
float vag=1.-smoothstep(-.3,.35,da-vg.z);
vec3 grus=mix(${glsl('#ead6ae')},${glsl('#fff3d6')},drag);
float spar=1.-smoothstep(.16,.44,abs(abs(d)-.98)+(drag-.5)*.3);
grus=mix(grus,${glsl('#b98f5a')},spar*.7);
grus=mix(grus,mix(${glsl('#93a847')},${glsl('#bccb6c')},drag),(1.-smoothstep(.2,.46,abs(d)+(drag-.5)*.6))*.75*(1.-bygg));
grus=mix(grus,${glsl('#b8a78d')},smoothstep(.72,.78,korn)*.5);
m=mix(m,grus,vag);
// En mörkare kant ritar upp vägen mot stubben.
float kantlinje=smoothstep(-.42,-.08,da-vg.z)*(1.-smoothstep(.0,.42,da-vg.z));
m=mix(m,${glsl('#8f6533')},kantlinje*(.5+.35*drag)*(1.-land*.5));
// Kanten mot diket är nästan lodrät. Där målas gräs som hänger över, eller vägens grus, utan korn som annars dras ut till streck.
float brant=1.-smoothstep(.45,.8,abs(normalize(cross(dFdx(vQ),dFdy(vQ))).y));
m=mix(m,mix(mix(${glsl('#86a441')},${glsl('#a9bb58')},stor),${glsl('#d9c194')},1.-smoothstep(-.5,.3,abs(d)-vg.z)),brant*.9);
// Kanalen: marken öppnar sig där det är grävt, och jorden runt den är mörk och uppvänd.
vec3 ka=kanalen(vQ.xz);float kb=kanalbredd(ka.g),ks=ka.g+spets(ka.r,ka.g);
if(ka.r<kb&&oppen(ks)>.02)discard;
m=mix(m,mix(${glsl('#7a4c2b')},${glsl('#9a6a40')},drag),(1.-smoothstep(kb+.35,kb+.95,ka.r+(drag-.5)*.5+smoothstep(-3.,-.6,ka.g-kslut)*.9))*smoothstep(0.,1.2,fram-ka.g)*.85);
// Spetsen har samma mörka linje som kanalens sidor.
if(ka.r<kb+.05&&oppen(ks)<.02&&oppen(ks-.09)>.02)m=${glsl('#3a2115')};
diffuseColor.rgb=m;
float moln=smoothstep(.46,.66,n3(vec3(vQ.x*.06+tid*.03,8.,vQ.z*.06+tid*.018))*.8+n3(vec3(vQ.x*.21+tid*.03,3.,vQ.z*.21))*.2);
diffuseColor.rgb*=mix(vec3(1.06,1.04,.98),vec3(.88,.87,.92),moln);`, { huvud: `uniform sampler2D vagbild;${KARTAN}`, uniformer: { vagbild: vagbilden, ...kanalkarta } });
/** Jorden under gräset, som också öppnar sig där kanalen är som djupast. */
const underfarg = malatMaterial('under', 'vec3 ka=kanalen(vQ.xz);if(ka.r<kanalbredd(ka.g)&&ka.g>kslut-3.6&&oppen(ka.g)>.02)discard;', { huvud: KARTAN, uniformer: kanalkarta });

/** Markens svarta kant, med ett uppehåll där kanalen mynnar i diket. */
const strandlinje = kontur(0.09).clone();
strandlinje.uniforms = { ...kontur(0.09).uniforms, ...kanalkarta };
strandlinje.vertexShader = strandlinje.vertexShader.replace('varying float vD;', 'varying float vD;varying vec2 vXZ;').replaceAll('vec4 mv=', 'vXZ=(modelMatrix*p).xz;vec4 mv=');
strandlinje.fragmentShader = `varying vec2 vXZ;${KARTAN}${strandlinje.fragmentShader.replace('void main(){', `void main(){
vec3 ka=kanalen(vXZ);if(ka.r<kanalbredd(ka.g)+.02&&oppen(ka.g)>.3)discard;
`)}`;
/** Vattnet i diket som kanalen rinner ut i: strömmen breder ut sig från mynningen. */
const strommen = vattenmaterial('strommen', `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.96,1.),utlopp(vQ.xz));`, { huvud: UTLOPP, uniformer: utlopp });
/** Skummet längs stranden viker av runt hörnen, in i kanalen, i stället för att gå rakt över. */
const strandskum = skummaterial('strandskum', `vec3 ka=kanalen(vQ.xz);float inne=kanalbredd(ka.g)-ka.r;
if(inne>0.&&oppen(ka.g)>.3&&(ka.b>0.?length(vec2(ka.b,inne)):inne)>(vQ.y>-1.12?.2:.5)*smoothstep(-2.2,-.2,ka.g-kslut)+.1*sin((vQ.x+vQ.z)*1.9)*smoothstep(-1.4,0.,ka.g-kslut))discard;`, { huvud: KARTAN, uniformer: kanalkarta });

/** Botten i ett torrt dike: ljus lera som har spruckit i rutor. Den mörknar när vattnet kommer. */
const blott = { value: 0 };
const torrfarg = malatMaterial('torr', `
vec2 tp=vQ.xz*vec2(.62,.8),ti=floor(tp),tf=fract(tp);float ta=9.,tb=9.,tn=0.;
for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),o=vec2(h3(vec3(ti+g,1.)),h3(vec3(ti+g,7.)));float d=length(g+o*.86-tf);if(d<ta){tb=ta;ta=d;tn=o.x;}else if(d<tb)tb=d;}
float glip=tb-ta+(n3(vec3(vQ.xz*3.,2.).xzy)-.5)*.05,spricka=1.-smoothstep(.03,.085,glip);
vec3 m=mix(${glsl('#c79d66')},${glsl('#e4c592')},tn*.7+.3*n3(vec3(vQ.xz*1.4,4.).xzy));
m=mix(m,${glsl('#f0d8ab')},smoothstep(.1,.2,glip)*(1.-smoothstep(.2,.34,glip))*.5);
m=mix(m,${glsl('#6f4627')},spricka*.92);
diffuseColor.rgb=mix(m,m*vec3(.55,.5,.5),blott);`, { huvud: 'uniform float blott;\n', uniformer: { blott } });

/** Leran: blöt och mörk, med pölar som speglar himlen. */
const lerfarg = malatMaterial('lera', `
float drag=n3(vec3(vQ.x*.4,3.,vQ.z*1.2))*.6+n3(vec3(vQ.x*1.6,7.,vQ.z*3.2))*.4,stor=n3(vec3(vQ.xz*.16,5.).xzy)*.65+drag*.35,pol=smoothstep(.56,.6,n3(vec3(vQ.x*.24,9.,vQ.z*.42))*.8+drag*.2);
vec3 m=mix(${glsl('#6a4125')},${glsl('#8f5f39')},smoothstep(.25,.75,stor));
m=mix(m,${glsl('#a9764a')},smoothstep(.62,.7,drag)*.5);
m=mix(m,${glsl('#5a3620')},(1.-pol)*pol*4.*.8);
vec3 spegel=mix(${glsl('#c9ab84')},${glsl('#f4ddb0')},smoothstep(.4,.6,n3(vec3(vQ.x*.5+tid*.05,2.,vQ.z*3.))));
diffuseColor.rgb=mix(m,spegel,pol*.8);`);

// ---------- Det som växer ----------
/** En tuva vete med ax. Få trianglar, för tuvorna är många. */
export function vetetuva() {
  return ihop([0, 1, 2, 3, 4].map((k) => {
    const h = 1.5 + slump(k, 1) * 0.5, l = (slump(k, 2) - 0.5) * 0.7;
    const blad = farga(ihop([0, P].map((v) => new THREE.PlaneGeometry(0.1, h, 1, 2).translate(0, h / 2, 0).rotateY(v))), (_x, y) => (y < h * 0.4 ? '#a87a28' : '#d9a93c')), ax = farga(new THREE.OctahedronGeometry(0.11).scale(1, 2.2, 1).translate(0, h, 0), '#f0c552'), p = blad.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + l * (p.getY(i) / h) ** 2);
    return vajande(ihop([blad, ax.translate(l, 0, 0)]), h).translate((k - 2) * 0.26, 0, (slump(k, 3) - 0.5) * 0.5);
  }));
}
/** Ett grovt vetestrå med ax, för raden närmast, som ritas med kontur. */
const vetestra = (h: number, boj: number, n: number): G => ihop([stra(h, boj, HALM[n % 3], 0.09, GUL, [4, 3]), vajande(pa(farga(new THREE.OctahedronGeometry(0.15).scale(1, 2.5, 1), n % 2 ? '#f5cd5c' : '#ffdc7a'), boj, h * (1 - Math.abs(boj / h) * 0.25), 0, [0, 0, -boj / h]), h)]);
/** En majsplanta: stjälk, långa böjda blad, kolvar och en vippa i toppen. */
export function majs(h: number, n: number): G {
  const del: G[] = [cyl(0.05, 0.08, h * 0.92, '#7ea33e', 5).translate(0, h * 0.46, 0)], kolv = (i: number) => farga(new THREE.CapsuleGeometry(0.1, h * 0.09, 2, 7), i ? '#ffd75c' : '#ffcf45');
  for (let i = 0; i < 6; i++) del.push(pa(stra(h * (0.5 - i * 0.03), h * 0.34, MAJSBLAD[(i + n) % 3], 0.13, undefined, [3, 4]), 0, h * (0.1 + i * 0.13), 0, [0, i * 2.4 + n, 0.25]));
  for (let i = 0; i < 2; i++) del.push(pa(kolv(i), 0.13 * Math.cos(i * 2.6 + n), h * (0.42 + i * 0.14), 0.13 * Math.sin(i * 2.6 + n), [0, -(i * 2.6 + n), -0.35]), pa(stra(h * 0.16, 0.06, '#a9cc62', 0.1, undefined, [4, 2]), 0.1 * Math.cos(i * 2.6 + n), h * (0.34 + i * 0.14), 0.1 * Math.sin(i * 2.6 + n), [0, -(i * 2.6 + n), 0]));
  for (const k of [-1, 0, 1]) del.push(pa(stra(h * 0.18, k * 0.16, '#e0b458', 0.03, GUL, [3, 2]), 0, h * 0.88, 0, [0, n, 0]));
  return vajande(ihop(del.map((g) => (g.deleteAttribute('vaj'), g))), h, 0.03);
}
/** Majsen längre bort, utan kontur och med få trianglar, för plantorna är många. */
function majstuva(h: number) {
  const del: G[] = [cyl(0.05, 0.08, h * 0.92, '#7ea33e', 3).translate(0, h * 0.46, 0)];
  for (let i = 0; i < 6; i++) del.push(pa(stra(h * (0.52 - i * 0.03), h * 0.34, MAJSBLAD[i % 3], 0.15, undefined, [3, 2]), 0, h * (0.1 + i * 0.13), 0, [0, i * 2.4, 0.25]));
  for (let i = 0; i < 2; i++) del.push(pa(farga(new THREE.OctahedronGeometry(0.12).scale(1, 2.4, 1), '#ffcf45'), 0.13 * Math.cos(i * 2.6), h * (0.42 + i * 0.14), 0.13 * Math.sin(i * 2.6), [0, -i * 2.6, -0.35]));
  del.push(pa(stra(h * 0.18, 0.1, '#e0b458', 0.07, GUL, [3, 1]), 0, h * 0.88, 0));
  return vajande(ihop(del.map((g) => (g.deleteAttribute('vaj'), g))), h, 0.03);
}
/** Många likadana plantor i bitar om 20 meter, ett ritanrop för varje bit. */
function utplanterat(vy: Varldsvy, form: G, platser: { x: number; z: number; s: number }[]) {
  const bitar = new Map<number, typeof platser>(), o = new THREE.Object3D();
  for (const p of platser) { const n = Math.floor(p.z / 20); bitar.set(n, [...(bitar.get(n) ?? []), p]); }
  bitar.forEach((lista, n) => {
    lista.sort((p, q) => q.z - p.z);
    const m = new THREE.InstancedMesh(form, malat, lista.length);
    lista.forEach(({ x, z, s }, i) => {
      o.position.set(x, 0, z);
      o.rotation.y = slump(x, z) * 6;
      o.scale.setScalar(s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.receiveShadow = true;
    m.computeBoundingSphere();
    vy.rot.add(m);
    // De bortersta plantorna i biten försvinner i dimman och ritas inte.
    vy.bitar.push({ g: m, z: (n + 0.5) * 20, d: 20, klipp: (_fran, till) => { const forsta = lista.findIndex((p) => p.z < till); m.count = forsta < 0 ? lista.length : forsta; } });
  });
}

// ---------- Marken ----------
/** Hela åkern: marken mellan dikena, vattnet i dem, leran, vetet och allt smått. */
export function aker(vy: Varldsvy, b: Bana, pensel: Pensel) {
  const { stort, smatt } = pensel, marker = b.block.filter((q) => q.typ === 'mark').sort((p, q) => q.z - p.z), sista = marker.at(-1)!;
  const kanterna = marker.map((q) => ({ q, fri: kanter(b, q), z0: q === marker[0] ? 110 : q.z + q.d / 2, z1: q === sista ? q.z - q.d / 2 - 70 : q.z - q.d / 2 }));
  vagbilden.value = vagbild(kanterna.flatMap(({ z0, z1 }) => [z0, z1]));
  const vete: { x: number; z: number; s: number }[] = [], majsen: typeof vete = [];
  // Inget växer där kanalen ska gå, vid röret eller på gården.
  const ror = b.maskiner.flatMap((m) => m.delar.flatMap((d) => (d.gor === 'plog' ? [[d.vag[0][0] - 7.4, d.vag[0][0] + 1, d.vag[0][1] - 1.9, d.vag[0][1] + 1.6]] : [])));
  const gard = b.gard, ute = [...ror, ...(gard ? [gard.plan, ...gard.hagar.map((h) => h.ruta)] : []), ...b.vallningar.map((q) => [q.hage[0], q.hage[1] + 1, q.hage[2], q.hage[3] + 4.5])], ledigt = (x: number, z: number) => ute.every(([x0, x1, z0, z1]) => x < x0 - 1 || x > x1 + 1 || z < z0 - 1 || z > z1 + 1) && (!gard || Math.hypot(x - gard.ladugard[0], z - gard.ladugard[1]) > 7.6);
  const faror = vy.v.maskiner.flatMap((q) => q.kanal?.punkter ?? []), hinder = b.maskiner.flatMap((m) => m.hinder ?? []), fritt = (x: number, z: number) => faror.every(([fx, fz]) => Math.hypot(fx - x, fz - z) > 1.9) && hinder.every((h) => Math.hypot(h.x - x, h.z - z) > h.r + 0.2);
  for (const m of kanterna) {
    const { q, z0, z1 } = m, fri = { fram: m.fri.fram && q !== marker[0], bak: m.fri.bak && q !== sista };
    const kontur = (ut: number) => {
      const xs = [...Array.from({ length: 27 }, (_, i) => -BRETT + i * 2), ...Array.from({ length: 65 }, (_, i) => -16 + i * 0.5), ...Array.from({ length: 27 }, (_, i) => 18 + i * 2)];
      return [...xs.map((x) => [x, z0 + (fri.fram ? kant(z0, x) + ut : 0)]), ...xs.reverse().map((x) => [x, z1 - (fri.bak ? kant(z1, x) + ut : 0)])] as [number, number][];
    };
    const lager = (ut: number, y: number, h: number, farg: Farg) => pa(farga(new THREE.ExtrudeGeometry(new THREE.Shape(kontur(ut).map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false }), farg), 0, y, 0, [-P / 2, 0, 0]);
    const g = new THREE.Group(), matta = lager(0, q.topp - 0.4, 0.4, '#d9ab5c');
    g.add(utanSkugga(sak(matta, 0, akerfarg)), markkontur(matta, 0.09, strandlinje), utanSkugga(sak(lager(-0.15, q.topp - q.h, q.h - 0.4, (_x, _y, z) => (z > 0.5 ? '#a8713f' : '#6b4226')), 0, underfarg)));
    vy.rot.add(g);
    vy.bitar.push({ g, z: (z0 + z1) / 2, d: z0 - z1 });
    const start = Math.min(z0, 14), nr = marker.indexOf(q);
    vaxtlighet(nr, start, Math.max(z1, b.zMin - 24), m, fri);
    // Bakom starten fortsätter vetet. Det syns när traktorn kommer körande i scenen.
    if (!nr) vaxtlighet(20, 78, start, m, fri);
  }
  utplanterat(vy, vetetuva(), vete);
  utplanterat(vy, majstuva(2.9), majsen);
  for (let i = 0; i < kanterna.length - 1; i++) {
    const fran = kanterna[i].z1, till = kanterna[i + 1].z0;
    if (fran - till > 40) leran(fran, till);
    else diket(fran, till);
  }

  function vaxtlighet(nr: number, start: number, slut: number, { z0, z1 }: (typeof kanterna)[number], fri: { fram: boolean; bak: boolean }) {
    const d = start - slut, H = b.bredd / 2;
    // Kanten på sidorna slingrar sig lite, så att vetet inte står i en rak rad.
    const kantx = (z: number, s: number) => H + 0.7 + 0.8 * Math.sin(z * 0.34 + s) + 0.4 * Math.sin(z * 0.83 + s * 2);
    const slag = (z: number) => (z > -110 ? 'vete' : z > -240 ? 'majs' : z > -300 ? 'pumpa' : 'skog');
    for (let z = start - 0.4, n = 0; z > slut; z -= 0.6, n++) for (const s of [-1, 1]) {
      const x = kantx(z, s), typ = slag(z);
      if (!ledigt(s * x, z)) continue;
      if (typ === 'vete') for (const r of [0, 1]) stort(z, pa(vetestra(1.6 + slump(n, r + s) * 0.9, (slump(n, 3 + r) - 0.5) * 0.9, n + r), s * (x + r * 0.55 + slump(n, r) * 0.4), -0.05, z + slump(n, r + 6) * 0.3, [0, slump(n, 5) * 6, 0]));
      else if (typ === 'majs' && n % 2 === 0) stort(z, pa(majs(2.5 + slump(n, s) * 1.1, n), s * (x + 0.4), -0.05, z));
    }
    // Bakom raden fortsätter fältet, glesare ju längre bort.
    for (let x0 = 0, k = 0; x0 < 24; x0 += 1.15 + x0 * 0.05, k++) for (let z = start - 0.3; z > slut; z -= 1.15 + x0 * 0.035) for (const s of [-1, 1]) {
      const typ = slag(z), x = s * (kantx(z, s) + 1.3 + x0 + slump(z, k + s) * 0.7), pz = z + slump(k, z) * 0.6;
      if (!ledigt(x, pz)) continue;
      if (typ === 'vete') vete.push({ x, z: pz, s: 1 + slump(z, k) * 0.35 + Math.min(0.35, x0 * 0.02) });
      else if (typ === 'majs' && (k + Math.round(z)) % 2) majsen.push({ x, z: pz, s: 0.95 + slump(z, k) * 0.35 });
    }
    // Tuvor av torrt gräs, vallmo och blåklint i klungor, och småsten längs vägen.
    const langs = (z: number, s: number, ut: number) => vagen(z)[0] + s * (halvbredd(z) + ut) * Math.hypot(1, vagen(z)[1]);
    for (let n = 0; n < d * 0.9; n++) {
      const z = slut + slump(n, nr) * d, s = slump(n, 9 + nr) < 0.5 ? -1 : 1, x = n % 3 ? s * (H - 0.4 - slump(n, 8) ** 2 * 4) : langs(z, s, 0.2 + slump(n, 7) * 0.5), farg = n % 3 && z < -110 ? GRON : n % 4 ? HALM : GRON;
      if (fritt(x, z) && (n % 3 || halvbredd(z) > 1)) smatt(z, ...[-1, 0, 1, 2].map((k) => pa(stra(0.4 + slump(n, k + 20) * 0.42, k * 0.15, farg[(n + k + 3) % 3], 0.055, GUL, [3, 3]), x + k * 0.1, -0.02, z + slump(k, n) * 0.16, [0, slump(n, 3), 0])));
    }
    for (let n = 0; n < d * 0.42; n++) {
      const z = slut + 1 + slump(n, nr + 30) * (d - 2), s = slump(n, nr + 31) < 0.5 ? -1 : 1, x = s * (H - 0.6 - slump(n, nr + 32) ** 2 * 5), f = ANG[Math.floor(slump(n, nr + 33) * 4)];
      if (fritt(x, z)) for (let k = 0; k < 4; k++) smatt(z, pa(angsblomma(0.3 + slump(n, k) * 0.3, f), x + (slump(k, n) - 0.5) * 1.6, 0, z + (slump(k, n + 9) - 0.5) * 1.3, [0, slump(n, k) * 6, 0]));
    }
    for (let n = 0; n < d * 0.6; n++) {
      const z = slut + 1 + slump(n, nr + 40) * (d - 2), s = n % 2 ? 1 : -1, st = 0.06 + slump(n, nr + 41) * 0.12;
      if (halvbredd(z) > 1 && fritt(langs(z, s, slump(n, 42) * 0.7), z)) smatt(z, pa(boll(st, n % 3 ? '#cbbca3' : '#a99a86', 7), langs(z, s, slump(n, 42) * 0.7), 0, z, [0, n, 0], [1.3, 0.6, 1]));
    }
    // Höga blommor i vetets kant.
    for (let n = 0; n < d / 5; n++) {
      const z = slut + (n + 0.5) * 5, s = n % 2 ? 1 : -1, h = 1.7 + slump(n, nr + 5) * 0.8;
      if (z < start && slag(z) !== 'skog' && ledigt(s * kantx(z, s), z)) stort(z, pa(blomform(h, 0.85 + slump(n, 3) * 0.4, ANG[(n + nr) % 4], n % 4 === 1 ? '#22356e' : '#3a2230', 7), s * (kantx(z, s) - 0.35), 0, z, [0, -s * 0.3, 0]));
    }
    // Dikeskanterna: högt gräs och kaveldun, men inte mitt på där hundarna går över.
    for (const [ja, z, rikt] of [[fri.fram, z0, 1], [fri.bak && nr < 20, z1, -1]] as const) if (ja) for (let k = 0; k < 46; k++) {
      const s = k % 2 ? 1 : -1, x = s * (7 + slump(k, z) * 26), zk = z + rikt * (kant(z, x) - 0.25 - slump(k, z + 3) * 0.7), h = 0.9 + slump(k, z + 6) * 0.9;
      stort(z - rikt, ...[-1, 0, 1].map((i) => pa(stra(h * (0.8 + slump(k, i) * 0.4), i * 0.3, GRON[(k + i + 3) % 3], 0.08, GUL, [4, 3]), x + i * 0.16, -0.1, zk, [0, slump(k, 2) * 2, 0])));
      if (k % 5 === 0) stort(z - rikt, vajande(ihop([pa(cyl(0.03, 0.045, h * 1.9, '#6f9a3f', 5), 0, h * 0.95, 0), pa(farga(new THREE.CapsuleGeometry(0.1, 0.36, 2, 8), '#8a5a34'), 0, h * 1.9, 0)]), h * 1.9, 0.03).translate(x + 0.4, -0.9, zk + rikt * 0.9));
    }
  }

  /** Ett dike tvärs över åkern, med vatten i botten. Det första är torrt tills kanalen fyller det. */
  function diket(fran: number, till: number) {
    const mitt = (fran + till) / 2, g = new THREE.Group(), bredd = fran - till + 4, fyller = vy.v.maskiner.find((q) => q.m.vatten && Math.abs((q.m.bro?.z ?? 0) - mitt) < 3);
    const vatten = new THREE.Mesh(new THREE.PlaneGeometry(BRETT * 2, bredd).rotateX(-P / 2), fyller ? strommen : vattenfarg);
    vatten.position.y = -1.15;
    // Skummet följer dikets båda kanter.
    const rand = (z: number, rikt: number, ut: number, y: number, f: string) => {
      const x = Array.from({ length: 65 }, (_, i) => -32 + i), s = new THREE.Shape([...x.map((q) => new THREE.Vector2(q, -(z - rikt * (kant(z, q) + ut + 0.1 * Math.sin(q * 1.9))))), ...x.reverse().map((q) => new THREE.Vector2(q, -(z + rikt * 1.5)))]);
      return farga(new THREE.ShapeGeometry(s).rotateX(-P / 2).translate(0, y, 0), f);
    };
    const skum = new THREE.Mesh(ihop([rand(fran, 1, 0.5, -1.13, '#8fdaf0'), rand(till, -1, 0.5, -1.13, '#8fdaf0'), rand(fran, 1, 0.2, -1.11, '#e4f9fd'), rand(till, -1, 0.2, -1.11, '#e4f9fd')]), fyller ? strandskum : skumfarg);
    const djup = fyller ? DIKE.botten : -1.75, botten = new THREE.Mesh(farga(new THREE.PlaneGeometry(BRETT * 2, bredd).rotateX(-P / 2).translate(0, djup, mitt), '#6b4226'), fyller ? torrfarg : lerfarg);
    botten.receiveShadow = true;
    vatten.position.z = mitt;
    g.add(vatten, skum);
    vy.rot.add(g, botten);
    vy.bitar.push({ g, z: mitt, d: bredd }, { g: botten, z: mitt, d: bredd });
    if (!fyller) return;
    // Stenar och torr vass på botten. De hamnar under vattnet när diket fylls.
    for (let n = 0; n < 26; n++) {
      const x = (n % 2 ? 1 : -1) * (1.5 + slump(n, 61) * 17), z = mitt + (slump(n, 62) - 0.5) * (fran - till - 2.6), nara = Math.abs(x - fyller.m.bro!.x) < fyller.m.bro!.b / 2 + 0.9;
      if (nara) continue;
      if (n % 3) smatt(mitt, ...[-1, 0, 1].map((k) => pa(stra(0.5 + slump(n, k + 64) * 0.5, k * 0.2, HALM[(n + k + 3) % 3], 0.06, GUL, [3, 3]), x + k * 0.13, djup, z, [0, slump(n, 65) * 3, 0])));
      else stort(mitt, pa(sten(0.28 + slump(n, 66) * 0.34, n, '#b5a690'), x, djup + 0.08, z, [0, n, 0], [1.2, 0.75, 1]));
    }
    vy.uppdatera.push(() => {
      // Ytan stiger från under botten till strax under kanten.
      g.position.y = DIKE.torrt + (DIKE.fullt - DIKE.torrt) * fyller.dike + 1.15;
      g.visible &&= fyller.dike > 0.01;
      blott.value = Math.min(1, fyller.dike * 6);
    });
  }

  /** Lerfältet: blött och mjukt. Bara pumpan tar sig över. */
  function leran(fran: number, till: number) {
    const m = new THREE.Mesh(farga(new THREE.PlaneGeometry(BRETT * 2, fran - till + 3).rotateX(-P / 2), '#7a4c2c'), lerfarg);
    m.geometry.translate(0, -0.1, (fran + till) / 2);
    m.receiveShadow = true;
    vy.rot.add(m);
    vy.bitar.push({ g: m, z: (fran + till) / 2, d: fran - till });
  }
}
