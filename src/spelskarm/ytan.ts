import * as THREE from 'three';
import type { Havet } from '../regler/havet';
import { BANK, YTAN } from '../varldar/korallrevet';
import { boll, BRUS, cyl, dimma, farga, glsl, ihop, kantad, lada, malat, malatMaterial, pa, piller, ring, ror, sak, slump, stra, svarv, tiden, vajande, vattenmaterial } from './former';
import { fonster, LJUSNAT, samman } from './havsfarg';
import { sten } from './klippor';
import { sjostjarna } from './korall';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, { sin, cos } = Math;
const mjuk = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };

/** Sandbankens mitt och storlek. Strandlinjen är en ojämn oval, och bilden av vattnet räknar ut samma linje. */
const MITT = (BANK.z0 + BANK.z1) / 2, RX = 13.6, RZ = 11.4;
const vag = (a: number) => 1 + 0.05 * sin(a * 3 + 1) + 0.03 * sin(a * 5 + 2.4) + 0.012 * sin(a * 9);
const STRAND = `float strand(vec2 p){vec2 q=vec2(p.x/${RX.toFixed(2)},(p.y-(${MITT.toFixed(2)}))/${RZ.toFixed(2)});float a=atan(q.y,q.x);return(length(q)/(1.+.05*sin(a*3.+1.)+.03*sin(a*5.+2.4)+.012*sin(a*9.))-1.)*${((RX + RZ) / 2).toFixed(2)};}\n`;

/** Banken: torr sand överst, våt vid vattnet och en klippa av korall som går rakt ner i djupet. */
function banken(): THREE.Mesh {
  const rader: [number, number][] = [[0, 0.02], [0.3, 0.03], [0.55, 0.02], [0.75, 0], [0.87, -0.03], [0.94, -0.14], [0.98, -0.32], [1.02, -0.56], [1.04, -1], [1.04, -2.1], [1.0, -4.4], [0.93, -9], [0.92, -18], [1.05, -34], [1.2, -46]], N = 84;
  const lage: number[] = [], index: number[] = [];
  rader.forEach(([f, y], k) => { for (let i = 0; i <= N; i++) { const a = (i / N) * 2 * P, kn = k > 8 ? 1 + 0.05 * sin(a * 7 + k) + 0.04 * sin(a * 13 + k * 2) : 1, r = f * vag(a) * kn; lage.push(cos(a) * r * RX, BANK.topp + y, MITT + sin(a) * r * RZ); } });
  for (let k = 0; k < rader.length - 1; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i, b = a + N + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lage, 3)).setIndex(index);
  g.computeVertexNormals();
  const m = new THREE.Mesh(farga(g, '#fbd98c'), malatMaterial('bank', `
float korn=n3(vec3(vQ.x*5.,1.,vQ.z*5.)),bred=n3(vec3(vQ.xz*.3,2.)),as=sin(vQ.z*2.4+sin(vQ.x*.7+n3(vec3(vQ.xz*.4,1.))*5.)*1.2);
vec3 sand=mix(${glsl('#f3c878')},${glsl('#ffe7ad')},smoothstep(.25,.75,bred*.7+korn*.3));
sand=mix(sand,${glsl('#d9a45c')},smoothstep(.1,-.7,as)*.4*smoothstep(.35,.6,n3(vec3(vQ.xz*.17,9.))));
float h=vQ.y-${YTAN.toFixed(2)},vat=.12*sin(tid*.9+n3(vec3(vQ.xz*.5,4.))*4.);
sand=mix(sand,${glsl('#c08f4f')},smoothstep(.34,.2,h+vat*.5));
vec3 klippa=mix(${glsl('#5a62a6')},${glsl('#8f7fc4')},smoothstep(.3,.7,n3(vQ*.6)));
klippa=mix(klippa,${glsl('#5fb7ae')},smoothstep(.55,.7,n3(vQ*.5+7.))*.7);klippa=mix(klippa,${glsl('#1f6f9e')},smoothstep(-3.,-20.,h));
diffuseColor.rgb=mix(sand,klippa,smoothstep(-.5,-1.8,h))*mix(1.,.86+.5*nat(vQ),under);`, { huvud: 'uniform float under;' + LJUSNAT, uniformer: { under: fonster.under } }));
  m.receiveShadow = true;
  return m;
}

/** Mattes paraply: orange med vita prickar. Det ligger uppfällt på sanden, med kanten och handtaget mot marken. */
export function paraplyet(): THREE.Group {
  const R = 1.02, H = 0.56, N = 64, M = 14, c = new THREE.Color(), lage: number[] = [], index: number[] = [];
  // Duken buktar mellan åtta spröt, och kanten hänger i bågar.
  const punkt = (a: number, f: number, in_ = 0): P3 => { const k = Math.abs(sin(a * 4)), r = R * sin(f * P * 0.5) * (1 - 0.05 * k * f) - in_ * 0.02; return [cos(a) * r, H * cos(f * P * 0.5) + 0.05 * k * f * f - in_ * 0.045, sin(a) * r]; };
  for (const in_ of [0, 1]) for (let k = 0; k <= M; k++) for (let i = 0; i <= N; i++) lage.push(...punkt((i / N) * 2 * P, in_ ? 1 - k / M : k / M, in_));
  for (let k = 0; k < 2 * M + 1; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i, b = a + N + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  const duk = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lage, 3)).setIndex(index);
  duk.computeVertexNormals();
  const TYG = '#f07a1c', MORK = '#d85f12', TRA = '#a9693a', prickar: G[] = [];
    // Prickarna ligger på duken, i ringar.
  for (const [f, n, r] of [[0.3, 4, 0.1], [0.58, 8, 0.115], [0.85, 12, 0.12]] as const) for (let i = 0; i < n; i++) {
    const a = ((i + (n === 8 ? 0.5 : 0.25)) / n) * 2 * P, p = new THREE.Vector3(...punkt(a, f)), u = new THREE.Vector3(...punkt(a, f + 0.03)).sub(p), v = new THREE.Vector3(...punkt(a + 0.03, f)).sub(p), ut = v.cross(u).normalize();
    if (ut.y < 0) ut.negate();
    const g = farga(new THREE.SphereGeometry(r, 14, 8).scale(1, 1, 0.16), '#fffaf0');
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), ut)).translate(p.x, p.y, p.z);
    prickar.push(kantad(g, 0));
  }
  const delar = [farga(duk, (x, _y, z) => c.set(Math.abs(sin(Math.atan2(z, x) * 4)) < 0.12 ? MORK : TYG)), ...prickar, pa(svarv([[0.05, 0], [0.06, 0.05], [0.03, 0.16], [0, 0.19]], TRA, 10), 0, H - 0.02, 0), pa(piller(0.028, 1.2, '#e9edf2'), 0, -0.06, 0),
    ror([[0, -0.62, 0], [0, -0.86, 0], [0.02, -1.02, 0], [0.13, -1.1, 0], [0.24, -1.02, 0], [0.25, -0.9, 0]], 0.05, TRA, 18, 9), pa(ring(0.052, 0.018, '#ffc933'), 0, -0.64, 0, [P / 2, 0, 0]),
    ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * P + P / 8 * 0; return kantad(ror([[0, 0.02, 0], [cos(a) * 0.4, 0.2, sin(a) * 0.4], [...punkt(a, 0.72, 1.4)] as P3], 0.012, '#c3ccd6', 5, 4), 0); })];
  const g = new THREE.Group(), h = sak(samman(delar), 0.028);
  // Kant och handtag mot sanden.
  h.rotation.set(0, 0, -1.02);
  h.position.set(-0.42, 0.86, 0);
  g.add(h);
  return g;
}

/** Fabriken på andra sidan viken: mintgrön, med godisröda tak och en skorsten som puffar rosa moln. */
function fabriken(): THREE.Group {
  const MINT = '#a5e6c8', MORK = '#7fcfae', ROTT = '#ff5f70', VITT = '#fff6ee', c = new THREE.Color(), g = new THREE.Group();
  const hus = (x: number, b: number, h: number, d: number, z = 0) => pa(lada(b, h, d, (_x, y) => c.set(MINT).lerp(new THREE.Color(MORK), Math.max(0, -y / h) * 0.9), 0.5), x, h / 2, z);
  // Taken är randiga karameller, delade på mitten.
  const tak = (x: number, y: number, r: number, l: number, z = 0) => pa(farga(new THREE.CapsuleGeometry(r, l, 10, 48), (_x, yy, _z) => (yy > l / 2 && ((Math.atan2(_z, _x) / P) * 4 + Math.hypot(_x, _z) * 0.7 + 20) % 2 < 0.55 ? VITT : ROTT)), x, y, z, [P / 2, 0, 0], [1, 1, 0.72]);
  const fonstret = (x: number, y: number, z: number, r = 0.62) => [pa(boll(r, '#ffe9a0', 14), x, y, z, [0, 0, 0], [1, 1, 0.2]), pa(ring(r, 0.13, VITT), x, y, z + 0.1)];
  const skorsten = svarv([[1.9, 0], [1.5, 3], [1.28, 9], [1.2, 15], [1.62, 15.3], [1.62, 16.3], [1.2, 16.4], [1.1, 15.6], [0, 15.5]], (x, y, z) => ((y * 0.62 + Math.atan2(z, x) / (2 * P) * 1 + 20) % 1 < 0.5 ? ROTT : VITT), 30);
  g.add(sak(samman([
    hus(-7.2, 8, 6.4, 8), hus(0.4, 7.6, 8.6, 9, -0.6), hus(8.2, 8.2, 5.6, 8), ...[-9.2, -5.2].map((x) => tak(x, 6.5, 2.1, 5)), ...[-1.5, 2.3].map((x) => tak(x, 8.7, 2, 6, -0.6)), ...[6.2, 10.2].map((x) => tak(x, 5.7, 2.1, 5)),
    skorsten.translate(5, 0, -3.4), ...[[-9.2, 3.9], [-6.8, 3.9], [-4.4, 3.9], [6.2, 3.4], [8.4, 3.4], [10.6, 3.4]].flatMap(([x, y]) => fonstret(x, y, 4)), ...[[-1.7, 6], [0.4, 6], [2.5, 6]].flatMap(([x, y]) => fonstret(x, y, 3.9, 0.7)),
    pa(svarv([[0, 0], [1.5, 0], [1.5, 2.4], [1.2, 3.2], [0, 3.7]], ROTT, 20), 0.4, 0, 3.9, [0, 0, 0], [1, 1, 0.24]), pa(ror([[-1.7, 0, 0], [-1.7, 2.4, 0], [-1.2, 3.5, 0], [0, 4, 0], [1.2, 3.5, 0], [1.7, 2.4, 0], [1.7, 0, 0]], 0.2, VITT, 20, 8), 0.4, 0, 4.1),
    // En rutschkana och två stora klubbor i backen.
    ror([[12, 4.4, 0], [14, 4.2, 2], [15.4, 3, 3], [15.6, 1.4, 4], [17, 0.4, 5]], 0.55, '#ff9db5', 20, 10), ...[[-14.4, 4.6, '#ffd23f'], [-17, 3.2, '#ff8fb8']].flatMap(([x, h, f]) => [pa(cyl(0.16, 0.16, h as number, VITT, 8), x as number, (h as number) / 2, 2), pa(boll(1.35, (a, b) => ((Math.atan2(b, a) * 0.8 + Math.hypot(a, b) * 2.4 + 20) % 1.25 < 0.62 ? (f as string) : VITT), 18), x as number, (h as number) + 1, 2, [0, 0, 0], [1, 1, 0.32])]),
  ]), 0.16));
  return g;
}

/** Himlen över viken, kullarna på andra sidan och molnen: målade papperslager långt bort. */
function fjarran(): THREE.Group {
  const g = new THREE.Group(), c = new THREE.Color(), lager: G[] = [], platt = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const himmel = new THREE.Mesh(new THREE.SphereGeometry(230, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${BRUS}varying vec3 vP;void main(){vec3 d=normalize(vP);float pensel=n3(d*vec3(5.,16.,5.))-.5;
vec3 f=mix(${glsl('#fff0d2')},${glsl('#a9e6f2')},smoothstep(-.01,.16,d.y+pensel*.05));f=mix(f,${glsl('#5cc0ea')},smoothstep(.12,.62,d.y+pensel*.09));
float sol=dot(d,normalize(vec3(-.52,.36,-.78)));f=mix(f,vec3(1.,.95,.78),smoothstep(.8,1.,sol+pensel*.02)*.7);f=mix(f,vec3(1.,.985,.9),smoothstep(.9905,.9925,sol));
gl_FragColor=vec4(f,1.);
#include <colorspace_fragment>
}`,
  }));
  himmel.renderOrder = -1;
  const ko = (z: number, farg: string, ner: string, hojd: (x: number) => number) => {
    const s = new THREE.Shape([new THREE.Vector2(-190, -3), ...Array.from({ length: 191 }, (_, i) => new THREE.Vector2(i * 2 - 190, hojd(i * 2 - 190))), new THREE.Vector2(190, -3)]);
    lager.push(pa(farga(new THREE.ShapeGeometry(s), (_x, y) => c.set(ner).lerp(new THREE.Color(farg), Math.max(0, Math.min(1, y / 9)))), 0, 0, z));
  };
  ko(-150, '#c4eedd', '#e8f7e6', (x) => 9 + sin(x * 0.035) * 5 + sin(x * 0.09 + 1) * 1.6);
  ko(-140, '#f9c4c9', '#fbe3dc', (x) => 5.4 + sin(x * 0.045 + 2.2) * 3.4 + sin(x * 0.12) * 0.9);
  ko(-131, '#8fdcb8', '#c2efd2', (x) => 1.6 + 2.2 * Math.exp(-(((x - 18) / 34) ** 2)) + sin(x * 0.07 + 4) * 0.8);
  for (let i = 0; i < 7; i++) for (let k = 0; k < 5; k++) { const r = 3.4 + slump(i, k + 60) * 3 - Math.abs(k - 2) * 0.7; lager.push(pa(farga(new THREE.CircleGeometry(r, 26), (_x, y) => (y > -r * 0.2 ? '#ffffff' : '#d9f1f6')), (i - 3) * 40 + k * 4.4 - 6, 34 + slump(i, 69) * 24 + slump(i, k + 64) * 1.8, -165 + k * 0.05 + i * 0.3, [0, 0, 0], [1, 0.6, 1])); }
  g.add(himmel, new THREE.Mesh(ihop(lager), platt));
  return g;
}

/** Ubåten och roddbåten i vattnet: plats, riktning och halva längden. */
const flyter = { value: [new THREE.Vector4(0, -200, 0, 2.7), new THREE.Vector4(0, -200, 0, 2.9)] };
/** Vattnet i viken, sett uppifrån: turkost, ljusare in mot banken och med skum som andas i strandkanten. */
const vik = (sten_: [number, number, number][]) => vattenmaterial('viken', `
float sd=strand(vQ.xz)+(n3(vec3(vQ.xz*.9,tid*.25))-.5)*.5;
vec3 bas=mix(${glsl('#1fb6c9')},${glsl('#3fd3cf')},smoothstep(.3,.7,a));bas=mix(bas,${glsl('#1597bb')},smoothstep(16.,60.,sd));
bas=mix(bas,${glsl('#8ff0dc')},smoothstep(7.,1.2,sd)*.8);bas=mix(bas,${glsl('#e9f3c9')},smoothstep(1.4,.1,sd)*.75);
bas=mix(bas,${glsl('#c4f7ee')},smoothstep(.6,.72,b+c*.12)*.5);bas=mix(bas,vec3(1.,.99,.9),smoothstep(.5,.56,glitter)*.9);
float skum=0.;
// Skummet runt ubåten och roddbåten följer deras form.
for(int i=0;i<2;i++){vec2 d=vQ.xz-flyter[i].xy,l=vec2(sin(flyter[i].z),cos(flyter[i].z))*(flyter[i].w-.9);float q=length(d-l*clamp(dot(d,l)/dot(l,l),-1.,1.))-(i==0?1.12:1.)-.12*sin(tid*1.5+float(i)*2.);q+=(n3(vec3(vQ.xz*2.,tid*.5))-.5)*.4;skum=max(skum,max(smoothstep(.2,.06,abs(q)),smoothstep(.12,.03,abs(q-.75-.25*sin(tid*1.1)))*.5));}
for(int i=0;i<${sten_.length};i++){float q=length(vQ.xz-stenar[i].xy)-stenar[i].z-.12-.1*sin(tid*1.3+float(i));skum=max(skum,smoothstep(.16,.06,abs(q+(n3(vec3(vQ.xz*2.2,tid*.4))-.5)*.35)));}
// Två skumränder som rullar in mot stranden, efter varandra.
for(int i=0;i<2;i++){float f=fract(tid*.11+float(i)*.5),q=mix(3.4,-.1,f);skum=max(skum,smoothstep(.2+.16*f,.05,abs(sd-q))*smoothstep(0.,.25,f)*(1.-smoothstep(.9,1.,f))*smoothstep(.34,.5,n3(vec3(vQ.xz*1.1,float(i)*4.+tid*.15))));}
skum=max(skum,smoothstep(.34,.12,abs(sd-.12)));
diffuseColor.rgb=mix(bas,vec3(1.,.99,.96),skum);
diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#c9f0e6')},smoothstep(70.,150.,length(vQ.xz-cameraPosition.xz))*.8);`, { huvud: `uniform vec3 stenar[${sten_.length}];uniform vec4 flyter[2];\n${STRAND}`, uniformer: { flyter, stenar: { value: sten_.map((q) => new THREE.Vector3(...q)) } } });

/** Ytan underifrån: ett skimrande tak som blir ljusare ju närmare man kommer. */
const undersidan = () => new THREE.ShaderMaterial({
  // Den skriver djup, så att glas och bubblor som har kommit upp ovanför inte syns genom den.
  transparent: true, side: THREE.DoubleSide, uniforms: { tid: tiden, df: dimma.farg },
  vertexShader: 'varying vec3 vQ;void main(){vec4 w=modelMatrix*vec4(position,1.);vQ=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `${BRUS}uniform float tid;uniform vec3 df;varying vec3 vQ;${LJUSNAT}
void main(){float d=length(vQ-cameraPosition),k=nat(vec3(vQ.x*.55,0.,vQ.z*.8)),m=n3(vec3(vQ.xz*.5+k,tid*.3));
vec3 f=mix(${glsl('#4fb4d8')},${glsl('#8fdcee')},smoothstep(.35,.7,m));f=mix(f,${glsl('#eafcff')},clamp(k*1.2,0.,1.));
float nara=1.-smoothstep(16.,44.,d);f=mix(df*1.12,f,nara);gl_FragColor=vec4(f,.95*(1.-smoothstep(38.,60.,d)));
#include <colorspace_fragment>
}`,
});

/** Skummet som sköljer över bilden när den går genom ytan. Bakom det byts vattnet mot det som finns på andra sidan. */
const skoljet = () => new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, uniforms: { tid: tiden, f: { value: 0 }, form: { value: 1.78 }, ner: { value: 0 } },
  vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `${BRUS}uniform float tid,f,form,ner;varying vec2 vU;
// f går från 0 till 1 medan skummet stiger, och från 1 till 2 medan det rinner av, eller bubblar bort uppåt om bilden är på väg ner.
void main(){vec2 p=vec2(vU.x*form,vU.y);float n=n3(vec3(p*3.2,tid*.7))*.6+n3(vec3(p*8.,tid*1.1+3.))*.4,topp=f<1.?-.35+f*1.75+(n-.5)*.45:9.,yy=mix(vU.y,1.-vU.y,ner);
float under=smoothstep(topp,topp-.03,vU.y),rinn=f>1.?(f-1.)*2.1-.25-.17*sqrt(abs(sin(p.x*4.6+sin(p.x*1.9+1.)*1.2)))-.06*sqrt(abs(sin(p.x*13.+sin(p.x*4.)*1.5-tid*.5))):-9.;
float kvar=under*smoothstep(1.-rinn-.02,1.-rinn-.06,yy);
if(kvar<.01)discard;
float bubb=0.;for(int i=0;i<2;i++){vec2 q=p*(i==0?9.:17.)+vec2(0.,tid*(i==0?1.2:.8)*(f<1.||ner>.5?-1.:1.));vec2 c=floor(q),u=fract(q)-.5;float s=h3(vec3(c,float(i)*7.));u+=(vec2(h3(vec3(c,3.)),h3(vec3(c,5.)))-.5)*.4;bubb=max(bubb,smoothstep(.045,.0,abs(length(u)-.1-.2*s))*step(.4,s));}
vec3 farg=mix(${glsl('#bff3f0')},vec3(1.),smoothstep(.3,.65,n));farg=mix(farg,${glsl('#7fdfe6')},bubb*.55);
// En mörkare rand ytterst, som linjen runt allt annat.
float kant=f<1.?smoothstep(topp-.05,topp-.012,vU.y):smoothstep(1.-rinn-.085,1.-rinn-.06,yy);farg=mix(farg,${glsl('#3fbfd0')},kant*.8);
gl_FragColor=vec4(farg,kvar);
#include <colorspace_fragment>
}`,
});
/** Skölj över bilden: börja, låt det stiga, byt det som finns bakom när det täcker och låt det försvinna igen. */
export class Skolj {
  readonly m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skoljet());
  /** 0 till 1 medan skummet stiger och 1 till 2,2 medan det försvinner. */
  f = 9;
  /** ner är sant när bilden är på väg ner under ytan. */
  constructor(ner = false) {
    this.m.frustumCulled = false;
    this.m.renderOrder = 50;
    this.m.visible = false;
    this.m.material.uniforms.ner.value = +ner;
  }
  /** form är hur bred bilden är mot sin höjd. Svarar sant när skummet har täckt hela bilden. */
  rita(dt: number, form: number) {
    if (this.f <= 2.2) this.f += dt / (this.f < 1 ? 0.3 : 0.85);
    this.m.visible = this.f < 2.2;
    this.m.material.uniforms.f.value = this.f;
    this.m.material.uniforms.form.value = form;
    return this.f >= 1;
  }
}

/** Viken ovanför ytan. Den syns först när ubåten har brutit igenom, eller när man börjar vid den sista skålen. */
export class Ytan {
  /** 1 när bilden är ovanför vattnet. */
  ovan = 0;
  private g = new THREE.Group();
  private under: THREE.Mesh;
  private bank = banken();
  private fjarran = fjarran();
  private fabrik = fabriken();
  private puffar: THREE.InstancedMesh;
  private skolj = new Skolj();
  private bat: THREE.Object3D;
  private dis = new THREE.Color();
  private solfarg: { sol: THREE.Color; styrka: number; himmel: THREE.Color; mark: THREE.Color; luft: number } | null = null;

  constructor(vy: Varldsvy, private hav: Havet, bat: THREE.Object3D) {
    const stenar: [number, number, number][] = [[-9.4, -288.4, 1.25], [-11.6, -290.6, 0.8], [11.2, -300.2, 1.5], [13.4, -297.6, 0.9], [-8.6, -305.8, 1.15], [8.6, -287, 0.7]];
    // Banken syns både underifrån och ovanifrån.
    vy.rot.add(this.bank);
    const vatten = new THREE.Mesh(new THREE.PlaneGeometry(420, 320, 1, 1).rotateX(-P / 2), vik(stenar.map(([x, z, r]) => [x, z, r * 0.96])));
    vatten.position.set(0, YTAN, MITT - 60);
    this.under = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-P / 2), undersidan());
    this.under.renderOrder = 1;
    vy.rot.add(this.under);
    this.fjarran.position.set(0, YTAN - 0.4, MITT + 8);
    this.fabrik.position.set(17, YTAN + 2.6, MITT - 112);
    this.fabrik.rotation.y = -0.16;
    this.puffar = new THREE.InstancedMesh(boll(1, (_x, y) => (y > -0.2 ? '#ffc4d6' : '#f59bb8'), 16), malat, 9);
    this.puffar.frustumCulled = false;
    const smatt: G[] = [
      ...stenar.map(([x, z, r], i) => pa(sten(r, i + 40, ['#a9a6c4', '#b9b3a6', '#c9a48f'][i % 3]), x, YTAN + 0.1, z, [0, i * 1.7, 0], [1, 0.82, 1])),
      ...[[-10.2, -297.6, 7], [-9.4, -299, 5], [10.4, -292.4, 6], [3.4, -305.2, 7], [2.2, -305.9, 4]].flatMap(([x, z, n], k) => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + k, r = 0.1 + i * 0.05, h = 0.7 + slump(i, k) * 0.7; return vajande(pa(stra(h, 0.35 + slump(k, i) * 0.4, i % 2 ? '#7fae5a' : '#9cc46a', 0.045, undefined, [5, 5]), x + cos(a) * r, BANK.topp - 0.05, z + sin(a) * r, [0, a, 0]), h, 0.1); })),
      pa(sjostjarna(0.42, '#ff8a6b'), 4.8, BANK.topp + 0.02, -292.6, [0, 0.4, 0]), pa(sjostjarna(0.3, '#b48cf2'), -6.6, BANK.topp + 0.02, -302, [0, 1.4, 0]),
      ...[[6.8, -303, 0.3], [-3.8, -304.6, 0.24], [-7.8, -293.2, 0.26]].map(([x, z, r]) => pa(svarv([[0, 0], [r, 0.02], [r * 0.95, r * 0.5], [r * 0.5, r * 0.85], [0, r * 0.95]], (a, _y, b) => (sin(Math.atan2(b, a) * 9) > 0 ? '#ffd9c2' : '#ff9fae'), 27), x, BANK.topp - 0.02, z, [0.3, x, 0.2])),
    ];
    // Vingen: några måsar av två penseldrag långt borta.
    const mas = [[-16, 14, -60], [-11, 16.5, -66], [-21, 17, -70]].map(([x, y, z], i) => kantad(pa(ror([[-1.3, 0.35, 0], [-0.6, 0.5, 0], [0, 0, 0], [0.6, 0.5, 0], [1.3, 0.35, 0]], 0.09, '#ffffff', 14, 5), x, YTAN + y, MITT + z, [0, 0.2 * i, 0]), 0.5));
    this.g.add(vatten, this.fjarran, this.fabrik, this.puffar, sak(samman([...smatt, ...mas]), 0.045));
    this.bat = bat;
    this.g.add(bat);
    vy.rot.add(this.g);
    vy.rot.add(this.skolj.m);
    if (hav.ubat!.framme) this.ovan = 1;
    this.g.visible = this.ovan > 0;
  }
  rita(bild: { scen: THREE.Scene; kam: THREE.PerspectiveCamera; sol: THREE.DirectionalLight; luft: THREE.HemisphereLight }, t: number, dt: number) {
    const u = this.hav.ubat!, { kam, scen, sol, luft } = bild, uppe = u.fas === 'ytan' || u.fas === 'strand' || u.fas === 'klar';
    if (uppe && !this.ovan && this.skolj.f > 2) this.skolj.f = 0;
    if (this.skolj.rita(dt, kam.aspect) && uppe) this.ovan = 1;
    this.g.visible = this.ovan > 0;
    fonster.under.value = 1 - this.ovan;
    this.under.visible = !this.ovan && kam.position.y > 7;
    // På långt håll är banken bara en låda i dimman.
    this.bank.visible = this.ovan > 0 || kam.position.z < BANK.z0 + 75;
    this.under.position.set(kam.position.x, YTAN, kam.position.z - 20);
    this.solfarg ??= { sol: sol.color.clone(), styrka: sol.intensity, himmel: luft.color.clone(), mark: luft.groundColor.clone(), luft: luft.intensity };
    const f = this.solfarg;
    if (this.ovan) {
      const dis = scen.fog as THREE.Fog;
      dimma.nara.value = dis.near = 80;
      dimma.langt.value = dis.far = 300;
      dis.color.copy(this.dis.set('#cdf3ea'));
      dimma.farg.value.copy(this.dis);
      sol.color.set('#fff0cf');
      sol.intensity = 2.5;
      luft.color.set('#d5f4ff');
      luft.groundColor.set('#d9b98a');
      luft.intensity = 1.35;
      // De rosa molnen ur skorstenen: de växer, stiger och driver åt sidan.
      const o = new THREE.Object3D(), topp = new THREE.Vector3(5, 16.6, -3.4).applyEuler(this.fabrik.rotation).add(this.fabrik.position);
      for (let i = 0; i < 9; i++) { const q = (t * 0.075 + i / 9) % 1, s = 0.7 + q * 3; o.position.set(topp.x - q * 13 + sin(i * 2.4 + t * 0.3) * q * 1.4, topp.y + q * 9.5 + Math.sqrt(q) * 2, topp.z); o.scale.set(s, s * 0.86, s).multiplyScalar(mjuk(q * 9) * (1 - mjuk((q - 0.8) / 0.2))); o.updateMatrix(); this.puffar.setMatrixAt(i, o.matrix); }
      this.puffar.instanceMatrix.needsUpdate = true;
      this.bat.position.y = YTAN + 0.02 + sin(t * 1.15 + 1) * 0.08;
      this.bat.rotation.z = sin(t * 0.95) * 0.06;
      this.bat.rotation.x = sin(t * 0.8 + 2) * 0.04;
      flyter.value[0].set(u.pos.x, u.pos.z, u.kurs, 2.7);
      flyter.value[1].set(this.bat.position.x, this.bat.position.z, this.bat.rotation.y + P / 2, 2.9);
    } else {
      sol.color.copy(f.sol);
      sol.intensity = f.styrka;
      luft.color.copy(f.himmel);
      luft.groundColor.copy(f.mark);
      luft.intensity = f.luft;
    }
  }
}
