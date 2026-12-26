import * as THREE from 'three';
import { KABIN } from '../../regler/oken/tidsmaskin';
import { boll, brada, BRUS, cyl, farga, glsl, ihop, kantad, kontur, pa, piller, ring, ror, sak, svarv, tiden, type Farg } from '../former';
import { Samling } from '../kontor/samling';
import type { Snitt } from '../kontor/snitt';
import { VEMFARG } from '../ringar';
import { klam } from './del';
import { F, varmt } from './farg';
import { P, tecken, type G, type V3 } from './form';

/**
 * Tidsmaskinen: en rund kabin av mässing, trä och glas med blått tak. Inne står ett stort timglas med en tavla ovanpå, där tiden har bilder i stället för siffror.
 * Den sover under statyn på pyramidens topp och flyger hundarna till nästa kapitel. Origo är mitten av golvet i markens höjd, och dörren sitter åt +z.
 * Veven till höger är den storas och knappen till vänster den lillas. Båda sitter ihop med timglaset, så att det syns vad de gör.
 */
const { sin, cos } = Math, R = KABIN.r, G0 = KABIN.golv, VAGG = KABIN.vagg;
/** De runda fönstren: höjden och radien. */
export const RUTA = { y: 1.75, r: 0.6 } as const;
/** Timglasets mitt, veven och knappen. */
export const INNE = { timglas: [0, -0.6], vev: [1.24, 1.08, -0.6], arm: 0.36, knapp: [-1.16, 0.42] } as const;
export const VAL = '#9a5a35', VALLJUS = '#c67f4b', MASSING = '#f3b545', MASSINGLJUS = '#ffdf8c', MASSINGMORK = '#b9782a';

/** Vad en del är gjord av: vanlig färg, trä, mässing, något som lyser och takets fjäll. */
type Amne = 0 | 1 | 2 | 3 | 4;
export const av = (amne: Amne, g: G, hur = 1): G => { const k = kantad(g, hur); return k.setAttribute('amne', new THREE.BufferAttribute(new Float32Array(k.attributes.position.count).fill(amne), 1)); };
/** Hur starkt lamporna i kabinen lyser. */
export const kabinljus = { value: 0 };
export const kabinfarg = varmt('kabin', `
float k1=n3(vQ*vec3(2.1,3.4,2.1)),k2=n3(vQ*5.3),rr=length(vQ.xz);
if(vA>3.5){
// Fjäll av glaserat lergods i blått och turkost.
float a=(atan(vQ.x,vQ.z)/6.2832+.5)*34.,rad=((2.44-rr)*.82+(vQ.y-3.02)*.66)/.2,rn=floor(rad);a+=.5*mod(rn,2.);
float fx=fract(a)-.5,fy=fract(rad),id=h3(vec3(floor(a),rn,3.)),bag=.36*(1.-cos(fx*3.1416));
vec3 f=mix(${glsl('#2b52b0')},${glsl('#3f6fd0')},id);f=mix(f,${glsl('#2fb3ad')},step(.62,id));
diffuseColor.rgb=mix(f*.5,f*(.88+.3*fy+.1*k2),smoothstep(bag-.04,bag+.12,fy));
}else if(vA>2.5){
glod=diffuseColor.rgb*(.12+.95*lampa);diffuseColor.rgb*=.5+.5*lampa;
}else if(vA>1.5){
diffuseColor.rgb*=.88+.26*k1;glod=diffuseColor.rgb*vec3(.3,.23,.1);
}else if(vA>.5){
// Trä i smala bräder: på väggarna står de upp, och på golvet går de från dörren och in.
vec3 Nn=normalize(cross(dFdx(vQ),dFdy(vQ)));bool platt=abs(Nn.y)>.6;
float a=platt?vQ.x:atan(vQ.x,vQ.z)*2.3,q=a/.268,id=floor(q),fr=fract(q),ka=min(fr,1.-fr)*.268,adr=n3(vec3(a*10.,(platt?vQ.z:vQ.y)*1.2,id*3.));
diffuseColor.rgb*=(.8+.2*h3(vec3(id,2.,5.))+.26*adr)*mix(.52,1.,smoothstep(.004,.026,ka));
}
// Lamporna inne färgar allt därinne varmt.
if(vA<1.5)glod+=diffuseColor.rgb*vec3(.86,.64,.38)*lampa*step(rr,2.27)*step(.25,vQ.y)*step(vQ.y,2.99);
// Lyktorna vid dörren lyser upp framsidan, och skenet ur rutorna kanten runt dem.
if(rr>2.2){vec3 ly=vec3(abs(vQ.x),vQ.yz)-vec3(.96,2.42,2.32);glod+=diffuseColor.rgb*vec3(1.05,.68,.3)*lampa/(1.+1.7*dot(ly,ly));}`, {
  huvud: 'varying float vA;uniform float lampa;', uniformer: { lampa: kabinljus }, horn: ['attribute float amne;varying float vA;\n', 'vA=amne;\n'],
}, `
if(vA>1.5&&vA<2.5){vec3 hv=normalize(normalize(vViewPosition)+normalize(vec3(-.35,.8,.5)));outgoingLight+=vec3(1.,.86,.5)*pow(max(dot(normal,hv),0.),24.)*.6;}`);
const KABINSNITT: Snitt = { material: kabinfarg, kontur: (b) => kontur(b), iris: { value: new THREE.Vector4() } };

/** En böjd skiva med ett runt hål, på båda sidor om väggen. Runt hålet ligger rutnätet i ringar som växer ut till en ruta. */
export function skiva(mitt: number, halv: number, y0: number, y1: number, r1: number, r0: number, hy: number, hr: number, f: Farg, inne: Farg): G[] {
  const horn = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => Math.atan2(b > 0 ? y1 - hy : y0 - hy, a * halv * R)), v = [...Array.from({ length: 36 }, (_, i) => (i / 36) * P * 2 - P), ...horn].sort((a, b) => a - b), n = v.length, M = 3;
  const sida = (r: number, ut: boolean): G => {
    const p: number[] = [], i: number[] = [];
    for (const a of v) for (let m = 0; m <= M; m++) {
      const c = cos(a), s = sin(a), t = Math.min((halv * R) / Math.max(1e-6, Math.abs(c)), (s > 0 ? y1 - hy : hy - y0) / Math.max(1e-6, Math.abs(s))), l = hr + (t - hr) * (m / M), u = mitt + (c * l) / R;
      p.push(sin(u) * r, hy + s * l, cos(u) * r);
    }
    for (let k = 0; k < n; k++) for (let m = 0; m < M; m++) { const a = k * (M + 1) + m, b = ((k + 1) % n) * (M + 1) + m; if (ut) i.push(a, a + 1, b + 1, a, b + 1, b); else i.push(a, b + 1, a + 1, a, b, b + 1); }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    return farga(g, ut ? f : inne);
  };
  return [sida(r1, true), sida(r0, false)];
}
/** En ring av mässing runt ett fönster, böjd som väggen. */
export const fonsterring = (mitt: number, r: number, hy: number, hr: number, tjock: number): G => farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * P * 2, u = mitt + (cos(a) * hr) / R; return new THREE.Vector3(sin(u) * r, hy + sin(a) * hr, cos(u) * r); }), true), 34, tjock, 7, true), MASSING);
/** En glasruta, böjd som väggen. `uv` är platsen i rutan. */
function ruta(mitt: number, r: number, hy: number, hr: number): G {
  const p: number[] = [sin(mitt) * r, hy, cos(mitt) * r], uv: number[] = [0, 0], i: number[] = [], n = 26;
  for (let k = 0; k < n; k++) { const a = (k / n) * P * 2, u = mitt + (cos(a) * hr) / R; p.push(sin(u) * r, hy + sin(a) * hr, cos(u) * r); uv.push(cos(a), sin(a)); i.push(0, k + 1, ((k + 1) % n) + 1); }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setIndex(i);
}
/** Ett kugghjul som ligger mot väggen, med navet i origo och framsidan åt +z. */
export function kugg(r: number, n: number, f: string): G {
  const d: G[] = [ring(r * 0.8, r * 0.15, f, P * 2, [6, 26]), pa(cyl(r * 0.24, r * 0.24, 0.16, MASSINGLJUS, 14), 0, 0, 0, [P / 2, 0, 0])];
  for (let i = 0; i < n; i++) { const a = (i / n) * P * 2; d.push(pa(brada(r * 0.2, r * 0.24, 0.12, f), sin(a) * r, cos(a) * r, 0, [0, 0, -a])); }
  for (let i = 0; i < 4; i++) d.push(pa(brada(r * 0.13, r * 1.5, 0.07, f), 0, 0, 0, [0, 0, (i / 4) * P + 0.2]));
  return ihop(d.map((g) => kantad(g, 0.7)));
}
/** De fyra bilderna på tavlan, som runda platta figurer: kamelen, borgen, mammuten och dinosaurien. */
const streck = (l: [number, number, number, number, number][], f: string): G[] => l.map(([x0, y0, x1, y1, r]) => { const d = Math.hypot(x1 - x0, y1 - y0); return pa(piller(r, d, f), (x0 + x1) / 2, (y0 + y1) / 2, 0, [0, 0, Math.atan2(x0 - x1, y1 - y0)], [1, 1, 0.4]); });
const TIDER: G[][] = [
  streck([[-0.17, 0, 0.13, 0, 0.115], [-0.03, 0.12, 0.01, 0.13, 0.1], [0.19, 0.02, 0.3, 0.23, 0.05], [0.3, 0.25, 0.39, 0.23, 0.055], [-0.2, -0.08, -0.2, -0.3, 0.034], [-0.08, -0.08, -0.08, -0.3, 0.034], [0.06, -0.08, 0.06, -0.3, 0.034], [0.17, -0.08, 0.17, -0.3, 0.034]], '#c9783a'),
  [pa(brada(0.44, 0.3, 0.08, '#8f83b8'), 0, -0.13, 0), ...[-0.24, 0.24].map((x) => pa(brada(0.16, 0.46, 0.1, '#a79bd0'), x, -0.05, 0)), ...[-0.29, -0.19, 0.19, 0.29, -0.1, 0, 0.1].map((x) => pa(brada(0.055, 0.08, 0.09, '#a79bd0'), x, Math.abs(x) > 0.15 ? 0.21 : 0.05, 0)), pa(cyl(0.075, 0.075, 0.1, '#3b2e5a', 12), 0, -0.2, 0.02, [P / 2, 0, 0]), pa(brada(0.15, 0.1, 0.1, '#3b2e5a'), 0, -0.25, 0.02)],
  [...streck([[-0.12, 0, 0.06, 0.03, 0.19], [0.22, 0.1, 0.23, 0.11, 0.135], [0.34, 0.06, 0.38, -0.12, 0.042], [0.38, -0.12, 0.33, -0.22, 0.036], [-0.2, -0.12, -0.2, -0.27, 0.06], [-0.03, -0.12, -0.03, -0.27, 0.06], [0.11, -0.1, 0.11, -0.27, 0.055]], '#96603f'), ...streck([[0.27, -0.02, 0.44, -0.03, 0.024]], '#fff6e2').map((g) => pa(g, 0, 0, 0.05))],
  streck([[-0.08, -0.04, 0.06, -0.04, 0.135], [0.13, 0.02, 0.23, 0.25, 0.05], [0.24, 0.27, 0.33, 0.25, 0.055], [-0.19, -0.05, -0.4, -0.15, 0.045], [-0.12, -0.13, -0.12, -0.29, 0.05], [0.08, -0.13, 0.08, -0.29, 0.05]], '#4f9a55'),
];
/** Vinkeln för bild n på tavlan, från rakt upp och åt höger. */
const tavelvinkel = (n: number) => (n - 1.5) * 0.74;
/** Timglasets form: bukarna och midjan. */
const BUK: [number, number][] = [[0.05, 0], [0.3, 0.05], [0.44, 0.2], [0.47, 0.38], [0.4, 0.56], [0.2, 0.72], [0.06, 0.82], [0.2, 0.92], [0.4, 1.08], [0.47, 1.26], [0.44, 1.44], [0.3, 1.59], [0.05, 1.64]];
const TIMY = G0 + 0.16;

const GLAS = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { varm: { value: 0 }, syns: { value: 1 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float varm,syns;varying vec2 vU;void main(){float s=vU.x*.7+vU.y,st=smoothstep(.12,.16,s)*smoothstep(.42,.38,s)+.6*smoothstep(.5,.53,s)*smoothstep(.62,.59,s),r=length(vU);
vec3 c=mix(vec3(.62,.86,.95),mix(vec3(1.,.84,.5),vec3(1.,.63,.27),r*.8),varm);float a=.13+.7*varm*(1.-.25*r)+.3*st*(1.-.5*varm);gl_FragColor=vec4(mix(c,vec3(1.,.98,.92),st*.6),a*syns);
#include <colorspace_fragment>
}`,
});
/** Glaset i timglaset: tydligast i kanten. */
const KUPA = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: {}, vertexShader: 'varying vec3 vN,vV;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader: `varying vec3 vN,vV;void main(){float k=1.-abs(dot(normalize(vN),normalize(vV))),g=smoothstep(.93,.99,dot(normalize(vN),normalize(vec3(-.5,.35,.8))));gl_FragColor=vec4(mix(vec3(.75,.93,1.),vec3(1.),g),.12+.6*k*k+.75*g);
#include <colorspace_fragment>
}`,
});
/** Sanden i timglaset. Den är avskuren i jämn höjd, och baksidan av formen syns då som sandens yta. */
const sanden = () => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { tid: tiden, niva: { value: new THREE.Vector2(0.5, 0.2) }, strom: { value: 0 } }, vertexShader: 'varying vec3 vP;varying vec3 vN;void main(){vP=position;vN=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `${BRUS}uniform float tid,strom;uniform vec2 niva;varying vec3 vP;varying vec3 vN;void main(){float r=length(vP.xz),n=n3(vP*vec3(16.,16.,16.));vec3 c;
if(r<.041&&vP.y>.1&&vP.y<1.54){float s=n3(vec3(vP.x*30.,vP.y*7.+tid*strom*9.,2.));if(abs(strom)<.05||s<.3)discard;c=mix(vec3(1.,.74,.3),vec3(1.,.93,.62),s);}
else{float topp=vP.y<.82?niva.x:.82+niva.y;topp-=r*.22*(vP.y<.82?1.:-1.);if(vP.y>topp)discard;c=gl_FrontFacing?mix(vec3(.87,.5,.17),vec3(1.,.74,.32),smoothstep(-.4,.9,normalize(vN).y+.5*n)):vec3(1.,.84,.45);c*=.88+.2*n;}
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
});

export class Kabin {
  readonly g = new THREE.Group();
  /** Framsidan. Den går att gömma, så att man ser in. */
  readonly fram = new THREE.Group();
  /** Dörren, från stängd (0) till öppen (1). */
  dorr = 0;
  /** Dörren göms när man ser rakt in. */
  dorrsyns = true;
  /** Vart visaren pekar: 0 är kamelen, 1 borgen, 2 mammuten och 3 dinosaurien. */
  tid = 0;
  /** Vevens vinkel, och hur långt ner knappen är. */
  vev = 0;
  knapp = 0;
  /** Hur fort kuggarna går, hur mycket sand det är i den nedre buken (0 till 1) och åt vilket håll den rinner: 1 är neråt och -1 uppåt. */
  fart = 0;
  sand = 0.75;
  strom = 0;
  /** Hur varma fönstren ser ut utifrån. */
  readonly varm = { value: 0 };
  private varv = 0;
  private del: { dorr: THREE.Object3D; ring: THREE.Object3D; kugg: { o: THREE.Object3D; n: number }[]; vev: THREE.Object3D; knapp: THREE.Object3D; visare: THREE.Object3D; axel: THREE.Object3D };
  private sandu;
  /** Handtaget på veven i kabinens egna mått. */
  readonly grepp = new THREE.Vector3();

  constructor() {
    const bak: G[] = [], fram: G[] = [], till = (k: number) => (Math.abs(k) <= 1 ? fram : bak);
    // ---------- Skalet ----------
    bak.push(av(2, svarv([[R - 0.14, 0], [R + 0.12, 0], [R + 0.12, 0.16], [R + 0.04, 0.22], [R + 0.03, G0 + 0.03], [R - 0.12, G0 + 0.03]], (_x, y) => (y > 0.18 ? MASSINGLJUS : MASSINGMORK), 44)), av(1, pa(farga(new THREE.CircleGeometry(R - 0.06, 40).rotateX(-P / 2), VALLJUS), 0, G0, 0), 0));
    for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * P * 2; bak.push(av(2, pa(boll(0.036, MASSINGLJUS, 7), sin(a) * (R + 0.12), 0.085, cos(a) * (R + 0.12)), 0.35)); }
    for (let k = -3; k <= 4; k++) {
      const a = (k * P) / 4, ut = till(k);
      if (k) {
        for (const g of skiva(a, 0.362, G0 - 0.02, VAGG, R, R - 0.1, RUTA.y, RUTA.r, k % 2 ? VAL : '#a8653a', '#c98a55')) ut.push(av(1, g, 0));
        ut.push(av(2, fonsterring(a, R - 0.05, RUTA.y, RUTA.r + 0.02, 0.085)));
        // En list under rutan, i blått och guld.
        for (const [y, h, f] of [[0.52, 0.05, MASSING], [0.98, 0.05, MASSING]] as const) ut.push(av(2, pa(farga(new THREE.CylinderGeometry(R + 0.02, R + 0.02, h, 8, 1, true, a - 0.34, 0.68), f), 0, y, 0), 0.3));
      }
      // Stolpen till höger om fältet.
      const b = a + P / 8, x = sin(b) * (R - 0.02), z = cos(b) * (R - 0.02), stolpe = Math.abs(k + 0.5) < 1.1 ? fram : bak;
      stolpe.push(av(2, pa(cyl(0.085, 0.095, VAGG - G0, MASSING, 10), x, (VAGG + G0) / 2, z)), ...[G0 + 0.09, 1.12, VAGG - 0.12].map((y) => av(2, pa(farga(new THREE.SphereGeometry(0.125, 10, 7), MASSINGLJUS), x, y, z, [0, 0, 0], [1, 0.62, 1]), 0.7)));
    }
    // Taket: listen, fjällen, spröten och plattan där statyn sitter.
    bak.push(av(2, svarv([[R - 0.14, VAGG - 0.06], [R + 0.08, VAGG - 0.06], [R + 0.2, VAGG + 0.03], [R + 0.2, VAGG + 0.09], [R + 0.08, VAGG + 0.12], [R - 0.14, VAGG + 0.1]], (_x, y) => (y > VAGG + 0.05 ? MASSINGLJUS : MASSING), 44)));
    const kupol: [number, number][] = [[R + 0.12, 3.03], [R + 0.03, 3.16], [2.06, 3.38], [1.72, 3.55], [1.36, 3.68], [1.12, 3.75]];
    bak.push(av(4, svarv(kupol, '#3a66c9', 44), 0.6), av(1, svarv([[0.02, 2.99], [R - 0.12, 2.97]], VALLJUS, 30), 0));
    // Innertaket är av bräder, med spröt av mässing som möts i en rosett över timglaset.
    for (let k = 0; k < 8; k++) { const a = ((k + 0.5) * P) / 4; bak.push(av(2, ror([[sin(a) * 0.3, 2.955, cos(a) * 0.3], [sin(a) * (R - 0.16), 2.93, cos(a) * (R - 0.16)]], 0.04, MASSING, 2, 6), 0.6)); }
    bak.push(av(2, svarv([[0.01, 2.86], [0.16, 2.88], [0.32, 2.93], [0.36, 2.98]], (_x, y) => (y < 2.9 ? MASSINGLJUS : MASSING), 24), 0.6), ...[0.95, 1.6].map((r) => av(2, pa(ring(r, 0.03, MASSINGMORK, P * 2, [5, 40]), 0, 2.95, 0, [P / 2, 0, 0]), 0.5)));
    for (let k = 0; k < 8; k++) { const a = ((k + 0.5) * P) / 4; bak.push(av(2, ror(kupol.map(([r, y]): V3 => [sin(a) * (r + 0.02), y + 0.02, cos(a) * (r + 0.02)]), 0.05, MASSING, 12, 6), 0.7)); }
    bak.push(av(2, svarv([[1.1, 3.72], [1.18, 3.74], [1.18, KABIN.topp - 0.04], [1.12, KABIN.topp], [0.01, KABIN.topp]], (_x, y) => (y > 3.86 ? MASSINGLJUS : MASSING), 30)));
    // Lyktorna vid dörren.
    for (const s of [-1, 1]) {
      const b = (s * P) / 8, x = sin(b) * (R + 0.2), z = cos(b) * (R + 0.2);
      fram.push(av(3, pa(boll(0.125, '#ffd98a', 12), x, 2.42, z)), av(2, pa(cyl(0.03, 0.15, 0.1, MASSING, 12), x, 2.57, z), 0.7), av(2, pa(cyl(0.11, 0.05, 0.08, MASSING, 12), x, 2.28, z), 0.7), av(2, ror([[sin(b) * (R + 0.02), 2.66, cos(b) * (R + 0.02)], [x, 2.74, z], [x, 2.62, z]], 0.025, MASSING, 8, 5), 0.6));
    }
    // ---------- Inne ----------
    const [tx, tz] = INNE.timglas;
    bak.push(av(2, pa(svarv([[0.62, 0], [0.7, 0.02], [0.7, 0.1], [0.6, 0.15], [0.01, 0.15]], (_x, y) => (y > 0.08 ? MASSINGLJUS : MASSING), 28), tx, G0, tz)), av(2, pa(svarv([[0.01, 0], [0.6, 0], [0.7, 0.05], [0.7, 0.12], [0.62, 0.16], [0.01, 0.16]], MASSING, 28), tx, TIMY + 1.64, tz)));
    const pelaren = new THREE.SplineCurve(([[0.045, 0], [0.075, 0.2], [0.05, 0.5], [0.085, 0.82], [0.05, 1.14], [0.075, 1.44], [0.045, 1.64]] as const).map(([r, y]) => new THREE.Vector2(r, y))).getPoints(24).map((p): [number, number] => [p.x, p.y]);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * P * 2 + P; bak.push(av(1, pa(svarv(pelaren, VALLJUS, 12), tx + sin(a) * 0.58, TIMY, tz + cos(a) * 0.58))); }
    // Tavlan med bilder på timglaset, som en halv sol. Bakom den en krans av strålar.
    const ty = TIMY + 1.78, tavla = (r: number, h: number, f: string): G => farga(new THREE.ExtrudeGeometry(new THREE.Shape().moveTo(-r, 0).absarc(0, 0, r, P, 0, true).lineTo(-r, 0), { depth: h, bevelEnabled: false, curveSegments: 26 }), f), vid = (g: G, x = 0, y = 0, z = 0): G => pa(pa(g, x, y, z), tx, ty, tz + 0.06, [-0.12, 0, 0], [1.16, 1.16, 1.16]);
    bak.push(av(2, vid(tavla(0.74, 0.1, MASSING))), av(0, vid(tavla(0.67, 0.02, '#fff3d6'), 0, 0.02, 0.1), 0.3), av(2, vid(pa(cyl(0.1, 0.1, 0.14, MASSINGLJUS, 14), 0, 0, 0, [P / 2, 0, 0]), 0, 0.03, 0.12), 0.6));
    TIDER.forEach((q, n) => { const a = tavelvinkel(n); for (const g of q) bak.push(av(0, vid(pa(g, 0, 0, 0, [0, 0, 0], [0.42, 0.42, 0.42]), sin(a) * 0.49, 0.03 + cos(a) * 0.49, 0.14), 0.25)); });
    // Veven till höger: en stolpe med ett stort hjul, och en axel från hjulet ner till timglaset.
    const [vx, vy, vz] = INNE.vev;
    bak.push(av(1, pa(svarv([[0.2, 0], [0.2, 0.08], [0.1, 0.16], [0.085, vy - G0 - 0.12], [0.12, vy - G0 - 0.02], [0.01, vy - G0]], VAL, 14), vx, G0, vz - 0.06)), av(2, ror([[vx, G0 + 0.36, vz - 0.02], [vx - 0.3, G0 + 0.36, vz], [tx + 0.6, G0 + 0.12, tz]], 0.05, MASSING, 12, 7), 0.7), av(2, pa(cyl(0.12, 0.12, 0.16, MASSINGLJUS, 12), vx, G0 + 0.36, vz - 0.04, [P / 2, 0, 0]), 0.7));
    // Knappen till vänster, med ett rör till timglaset.
    const [kx, kz] = INNE.knapp;
    bak.push(av(2, pa(svarv([[0.54, 0], [0.58, 0.02], [0.58, 0.1], [0.5, 0.17], [0.01, 0.17]], (_x, y) => (y > 0.08 ? MASSINGLJUS : MASSING), 26), kx, G0, kz)), av(2, ror([[kx + 0.35, G0 + 0.07, kz - 0.3], [kx + 0.6, G0 + 0.07, kz - 0.75], [tx - 0.52, G0 + 0.07, tz + 0.02]], 0.055, MASSING, 12, 7), 0.7));
    // En bänk längs väggen, och lampor som hänger mellan rutorna.
    for (const s of [-1, 1]) { const a = s * 2.72; bak.push(av(1, pa(farga(new THREE.CylinderGeometry(R - 0.14, R - 0.14, 0.09, 12, 1, false, a - 0.33, 0.66), VALLJUS), 0, G0 + 0.52, 0), 0)); }
    for (const s of [-1, 1]) { const a = s * P * 0.625, x = sin(a) * (R - 0.3), z = cos(a) * (R - 0.3); bak.push(av(3, pa(boll(0.11, '#ffd98a', 10), x, 2.5, z)), av(2, pa(cyl(0.02, 0.14, 0.09, MASSING, 10), x, 2.63, z), 0.7), av(2, ror([[sin(a) * (R - 0.1), 2.7, cos(a) * (R - 0.1)], [x, 2.78, z], [x, 2.66, z]], 0.02, MASSING, 6, 5), 0.5)); }

    // ---------- Det som rör sig ----------
    const S = new Samling(0.04), led = (g: G[], x: number, y: number, z: number) => { const o = S.sak(g); o.position.set(x, y, z); this.g.add(o); return o; };
    const lucka = RUTA.y + 0.16, dorrdelar: G[] = [...skiva(0, 0.385, G0 + 0.02, VAGG - 0.1, R + 0.1, R + 0.04, lucka, 0.42, '#b86f3f', VAL).map((g) => av(1, g, 0)), av(2, fonsterring(0, R + 0.08, lucka, 0.44, 0.07)),
      ...([[G0 + 0.07, 0.1], [VAGG - 0.14, 0.1], [1.32, 0.06]] as const).map(([y, h]) => av(2, pa(farga(new THREE.CylinderGeometry(R + 0.12, R + 0.12, h, 10, 1, true, -0.385, 0.77), MASSING), 0, y, 0), 0.4)),
      ...[-1, 1].map((s) => av(2, ror([[sin(s * 0.385) * (R + 0.08), G0 + 0.03, cos(0.385) * (R + 0.08)], [sin(s * 0.385) * (R + 0.08), VAGG - 0.1, cos(0.385) * (R + 0.08)]], 0.045, MASSING, 3, 6), 0.7)), av(2, pa(tecken.tass(MASSINGLJUS), 0, 0.84, R + 0.09, [0, 0, 0], [1.05, 1.05, 1]), 0.5)];
    const kuggar: { o: THREE.Object3D; n: number }[] = [];
    for (const [a, y, r, n] of [[-0.98, 0.7, 0.36, 12], [-0.66, 0.42, 0.2, 8], [-1.42, 0.72, 0.3, 10], [-1.7, 0.5, 0.2, 8], [1.44, 0.66, 0.36, 12], [1.74, 0.5, 0.2, 8]]) { const o = led([av(2, kugg(r, n, r > 0.25 ? MASSING : '#e58f4d'))], sin(a) * (R + 0.09), y, cos(a) * (R + 0.09)); o.rotation.y = a; o.rotation.order = 'YXZ'; kuggar.push({ o, n }); }
    this.del = {
      dorr: led(dorrdelar, 0, 0, 0), kugg: kuggar,
      // Kransen med tolv timmar, som snurrar runt taket.
      ring: led([av(2, pa(ring(R + 0.17, 0.05, MASSINGLJUS, P * 2, [6, 48]), 0, 0, 0, [P / 2, 0, 0]), 0.6), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 6) * P; return av(i % 3 ? 2 : 0, pa(i % 3 ? cyl(0.05, 0.05, 0.2, MASSING, 8) : boll(0.1, F.korall, 10), sin(a) * (R + 0.17), 0.1, cos(a) * (R + 0.17)), 0.6); })], 0, VAGG + 0.13, 0),
      vev: led([av(1, ring(INNE.arm, 0.05, VALLJUS, P * 2, [7, 28])), av(2, cyl(0.1, 0.1, 0.18, MASSINGLJUS, 12).rotateX(P / 2)), ...[0, 1, 2].map((i) => av(2, pa(brada(0.05, INNE.arm * 2, 0.05, MASSING), 0, 0, 0, [0, 0, (i / 3) * P]), 0.6)), av(0, pa(piller(0.075, 0.2, VEMFARG.klibb), 0, INNE.arm, 0.15, [P / 2, 0, 0]))], vx, vy, vz + 0.12),
      knapp: led([av(0, svarv([[0.42, 0], [0.45, 0.04], [0.44, 0.16], [0.36, 0.23], [0.2, 0.26], [0.01, 0.265]], VEMFARG.skall, 26)), av(0, pa(tecken.tass('#fffaf0'), 0, 0.262, 0.02, [-P / 2, 0, 0], [0.9, 0.9, 0.5]), 0.3)], kx, G0 + 0.16, kz),
      visare: led([av(0, pa(brada(0.055, 0.46, 0.035, F.rod), 0, 0.23, 0), 0.5), av(0, pa(farga(new THREE.ConeGeometry(0.075, 0.15, 3), F.rod), 0, 0.5, 0, [0, 0, 0], [1, 1, 0.4]), 0.5), av(2, pa(cyl(0.075, 0.075, 0.07, MASSINGLJUS, 12), 0, 0, 0, [P / 2, 0, 0]), 0.5)], tx, ty + 0.05, tz + 0.37),
      axel: led([av(2, kugg(0.24, 9, MASSING))], vx, G0 + 0.36, vz + 0.06),
    };
    this.del.visare.scale.setScalar(1.1);
    S.bygg({ rot: this.g, bitar: [] } as never, 0, 6, KABINSNITT);

    // ---------- Glaset och sanden ----------
    const glas = GLAS(), rutor = (l: number[]) => { const m = new THREE.Mesh(ihop(l.map((k) => ruta((k * P) / 4, R - 0.05, RUTA.y, RUTA.r))), glas); m.renderOrder = 6; return m; };
    glas.uniforms.varm = this.varm;
    this.fram.add(sak(ihop(fram), 0.04, kabinfarg), rutor([-1, 1]));
    const kupa = new THREE.Mesh(new THREE.LatheGeometry(BUK.map(([r, y]) => new THREE.Vector2(r, y)), 26), KUPA), mat = sanden(), sand = new THREE.Mesh(ihop([new THREE.LatheGeometry(BUK.map(([r, y]) => new THREE.Vector2(r * 0.93, 0.02 + y * 0.975)), 24), new THREE.CylinderGeometry(0.03, 0.03, 1.5, 7).translate(0, 0.82, 0).toNonIndexed()].map((q) => kantad(q))), mat);
    this.sandu = mat.uniforms;
    kupa.position.set(tx, TIMY, tz);
    sand.position.copy(kupa.position);
    kupa.renderOrder = 5;
    this.g.add(sak(ihop(bak), 0.04, kabinfarg), this.fram, rutor([-3, -2, 2, 3, 4]), sand, kupa);
  }
  /** Ställer allt som rör sig. Kallas en gång i varje bild. */
  rita(dt: number) {
    const { dorr, ring: krans, kugg: kuggar, vev, knapp, visare, axel } = this.del;
    this.varv += this.fart * dt;
    dorr.rotation.y = this.dorr * 0.8;
    dorr.visible = this.dorrsyns;
    krans.rotation.y = -this.varv * 0.35;
    kuggar.forEach(({ o, n }, i) => { o.rotation.z = ((i % 2 ? -1 : 1) * this.varv * 9) / n + (i % 2 ? P / n : 0); });
    vev.rotation.z = -this.vev;
    axel.rotation.z = this.vev * 1.5;
    this.grepp.set(INNE.vev[0] + sin(this.vev) * INNE.arm, INNE.vev[1] + cos(this.vev) * INNE.arm, INNE.vev[2] + 0.3);
    knapp.position.y = G0 + 0.16 - 0.13 * this.knapp;
    visare.rotation.z = -tavelvinkel(this.tid);
    const s = klam(this.sand);
    this.sandu.niva.value.set(0.06 + 0.6 * s, 0.06 + 0.6 * (1 - s));
    this.sandu.strom.value = this.strom;
  }
}
