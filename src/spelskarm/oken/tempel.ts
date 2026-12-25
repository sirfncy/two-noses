import * as THREE from 'three';
import { PYRAMID } from '../../varldar/oknen';
import { brada, farga, glsl, ihop, kantad, ladan, lyktor, pa, svarv } from '../former';
import { snitt, type Snitt } from '../kontor/snitt';
import { F, varmt } from './farg';
import { klam, P, type G, type V3 } from './form';

/**
 * Pyramidens sten: huggna block med målade band på väggarna och blanka plattor med en inlagd gång på golvet. Allt målas i skuggaren, så att en hel vägg är en enda låda.
 * Ljuset inne i pyramiden är det som hundarna tar med sig: `sken` är ljus som färgar stenen runt sig, och `lyktor` i `former.ts` lättar mörkret för allt annat runt de tre första.
 */
const GOLV = PYRAMID.golv.toFixed(1);
export const sken = { ljus: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4(0, -99, 0, 0)) } };
/** Målningen. `W` är platsen i världen. Resultatet läggs i `diffuseColor`, och det som är guld lyser lite av sig självt. */
export const sten = (ute: boolean, W: string) => `
vec3 W=${W},Nn=normalize(cross(dFdx(W),dFdy(W)));
float ty=W.y-${GOLV},b1=n3(W*vec3(1.1,1.9,1.1)),b2=n3(W*4.3),blank=0.;vec3 tf;
if(abs(Nn.y)<.6){
float a=abs(Nn.z)>.5?W.x:W.z+3.;
float rad=floor(ty/1.55),fy=fract(ty/1.55),ax=(a+rad*1.37+h3(vec3(rad,3.,1.))*.9)/2.9,ko=floor(ax),fx=fract(ax),ka=min(min(fx,1.-fx)*2.9,min(fy,1.-fy)*1.55)+(b2-.5)*.07,to=h3(vec3(ko,rad,7.));
tf=mix(${glsl(ute ? '#eec48f' : '#c08a58')},${glsl(ute ? '#fdeacb' : '#e6b47c')},to*.55+b1*.45);
tf*=.9+.2*b2;
tf=mix(tf*vec3(.6,.5,.55),tf,smoothstep(.012,.075,ka));
tf=mix(tf,tf*1.15,smoothstep(.17,.085,ka)*smoothstep(.07,.09,ka)*step(.5,fy));
${ute ? 'tf*=mix(vec3(.94,.86,.84),vec3(1.),smoothstep(-9.,1.,ty));' : `// Målade band längs golvet, slitna av tiden.
float sl=smoothstep(.36,.5,n3(vec3(a*.7,ty*.9,4.))*.75+b2*.25),t=abs(fract(a/.84)-.5)*2.;vec3 bf=tf;
if(ty<.58)bf=mix(${glsl('#27418f')},${glsl('#3b5cb8')},b1);
else if(ty<.7||(ty>1.16&&ty<1.27))bf=${glsl('#f6b93c')};
else if(ty<1.16)bf=t<1.-(ty-.7)/.46?mix(${glsl('#e2603f')},${glsl('#ef8059')},b2):mix(${glsl('#2aa8a4')},${glsl('#57cfc2')},b2);
tf=mix(tf,bf*(.88+.24*b2),sl*step(ty,1.27));
glod+=vec3(.2,.13,.04)*sl*(step(.58,ty)*step(ty,.7)+step(1.16,ty)*step(ty,1.27));
// Uppåt försvinner väggen in i mörkret.
tf*=mix(vec3(1.),vec3(.2,.15,.36),smoothstep(5.5,13.5,ty+(b1-.5)*2.));`}
}else{
vec2 p=W.xz/vec2(1.86,1.86);float rad=floor(p.y);p.x+=.5*mod(rad,2.);vec2 id=floor(p),fr=fract(p);float ka=min(min(fr.x,1.-fr.x),min(fr.y,1.-fr.y))*1.86+(b2-.5)*.05,to=h3(vec3(id,5.));
tf=mix(${glsl(ute ? '#e3c9a6' : '#a87a55')},${glsl(ute ? '#f8e6ca' : '#cf9f6c')},to*.6+b1*.4)*(.93+.14*b2);
tf=mix(tf*vec3(.62,.52,.58),tf,smoothstep(.015,.07,ka));
${ute ? '' : `// Gången i mitten: lapis och turkos i ett mönster av spetsar, med guld på sidorna.
float ab=abs(W.x),g=1.-smoothstep(2.02,2.06,ab+(b2-.5)*.05),sp=fract((W.z+ab*.9)/1.5),sl=smoothstep(.3,.42,n3(vec3(W.x*.8,2.,W.z*.8))*.7+b2*.3);
vec3 gf=sp<.46?mix(${glsl('#2c4aa0')},${glsl('#4167c4')},b1):sp<.54?${glsl('#f2b33a')}:mix(${glsl('#1f8f92')},${glsl('#3fb9b4')},b1);
if(ab>1.76)gf=${glsl('#f2b33a')};
float guld=g*sl*(step(1.76,ab)+step(.46,sp)*step(sp,.54));
tf=mix(tf,gf*(.86+.28*b2),g*sl*.92);glod+=vec3(.2,.13,.04)*min(guld,1.);blank=1.;`}
// Sand som har blåst in ligger längs väggarna.
float sa=smoothstep(.52,.66,n3(vec3(W.x*.3,8.,W.z*.34))*.72+b2*.14+smoothstep(9.,14.,abs(W.x))*.3);
tf=mix(tf,mix(${glsl(ute ? '#efb67d' : '#c98f5c')},${glsl(ute ? '#fbd59a' : '#e8b57c')},b1),sa);blank*=1.-sa;
}
diffuseColor.rgb*=tf;`;
/** Ljuset från solbollen och gnistorna. På det blanka golvet syns det också som en spegling. */
export const LJUS = (W: string) => `
{vec3 lj=vec3(0.);for(int i=0;i<5;i++){vec3 d=sken[i].xyz-${W};float r=dot(d,d);lj+=vec3(1.,.76,.36)*sken[i].w*(1./(1.+r*.09))*(.35+.65*max(0.,dot(normalize(d+vec3(0.,.001,0.)),Nn)));
vec3 s=reflect(normalize(${W}-cameraPosition),Nn);lj+=vec3(1.,.86,.5)*blank*sken[i].w*pow(max(0.,dot(s,normalize(d))),38.)*.9;}
outgoingLight+=lj*(diffuseColor.rgb*.8+.1);}`;
export const LJUSHUVUD = 'uniform vec4 sken[5];';

/** Golv och sidoväggar, som aldrig skymmer någon. */
export const tempelfarg = varmt('okentempel', sten(false, 'vQ'), { huvud: LJUSHUVUD, uniformer: { sken: sken.ljus } }, LJUS('vQ'));
/** Stenen på toppen: som ute i solen, men elden i faten och ljuset från dörren syns på den. */
export const takfarg = varmt('okentak', sten(true, 'vQ'), { huvud: LJUSHUVUD, uniformer: { sken: sken.ljus } }, LJUS('vQ'));
/** Samma sten ute i solen. */
export const terrassfarg = varmt('okenterrass', sten(true, 'vQ'));
/** En vägg med titthål. `ute` är den ljusa stenen i solen. */
export function tempelvagg(ute = false): Snitt {
  const q = snitt(`vec3 glod=vec3(0.);${sten(ute, 'vV')}`, ute ? 'okenfasad' : 'okenvagg'), m = q.material as THREE.MeshToonMaterial, fore = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    fore.call(m, s, r);
    s.uniforms.sken = sken.ljus;
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${LJUSHUVUD}\nvoid main() {`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glod;').replace('#include <opaque_fragment>', `${ute ? '' : LJUS('vV')}\n#include <opaque_fragment>`);
  };
  return q;
}
/** Öppnar en vägg helt när hundarna har gått igenom den. `inne` går från 0 till 1. */
export function oppna(q: Snitt, inne: number, x: number, y: number, z: number, r = 17) {
  q.iris.value.set(x, y, z, inne > 0.01 ? r * inne * inne * (3 - 2 * inne) : 0);
}

/** Ett ljus i mörkret: 0 är det stora, 1 och 2 hundarnas gnistor och 3 och 4 elden i faten, som bara färgar stenen. */
export function lys(n: number, x: number, y: number, z: number, styrka: number, radie = 0) {
  sken.ljus.value[n].set(x, y, z, styrka);
  if (n < 3) lyktor.ljus.value[n].set(x, z, radie, klam(styrka * 1.3));
}
/** Hur mörkt det är inne i pyramiden. 0 är inte mörkt alls. */
export function morker(styrka: number, fran: number, till: number) {
  ladan.value.set(0, fran, 60, styrka);
  lyktor.slut.value = till;
  lyktor.mjuk.value = 1.6;
}

/** En hög pelare av knippad papyrus. Färgerna ligger i egna ringar, så att den är lätt att rita. */
export function tempelpelare(h: number, r: number, f: readonly [string, string, string] = [F.lapis, F.turkos, F.korall]): G {
  const rader: [number, number, string][] = [];
  const band = (y0: number, y1: number, r0: number, r1: number, farg: string) => { rader.push([r0, y0, farg], [r1, y1, farg]); };
  band(0, 0.34, r * 1.26, r * 1.22, '#b07a4c'); band(0.34, 0.42, r * 1.22, r * 0.98, '#d9a467'); band(0.42, 0.74, r * 0.98, r * 0.97, f[0]); band(0.74, 0.86, r * 1.0, r * 1.0, F.guld); band(0.86, 1.06, r * 0.96, r * 0.955, f[2]);
  band(1.06, h * 0.5, r * 0.95, r * 0.9, '#cf9a62'); band(h * 0.5, h - 2.5, r * 0.9, r * 0.84, '#c08a56');
  band(h - 2.5, h - 2.36, r * 0.88, r * 0.88, F.guld); band(h - 2.36, h - 2.0, r * 0.84, r * 0.84, f[1]); band(h - 2.0, h - 1.88, r * 0.88, r * 0.88, F.guld);
  band(h - 1.88, h - 1.3, r * 0.84, r * 1.16, f[0]); band(h - 1.3, h - 0.62, r * 1.16, r * 1.3, f[1]); band(h - 0.62, h - 0.4, r * 1.3, r * 1.08, '#8a5f46'); band(h - 0.4, h - 0.4, r * 1.08, 0.01, '#8a5f46');
  const g = svarv(rader.map(([a, b]) => [a, b]), (_x, y) => (rader.find(([, b], i) => i % 2 && y <= b + 1e-4)?.[2] ?? '#8a5f46'), 18);
  return ihop([kantad(g), kantad(pa(farga(brada(r * 2.3, 0.42, r * 2.3, '#fff'), '#b98452'), 0, h - 0.2, 0))]);
}
/** En lång rak vägg eller ett golv: bara en låda, för mönstret ligger i färgen. */
export const block = (b: number, h: number, d: number): G => farga(new THREE.BoxGeometry(b, h, d).translate(0, h / 2, 0), '#ffffff');
/** Ramen runt en öppning: två stolpar och ett överstycke med guldlist, och solen med vingar ovanför. */
export function portram(b: number, h: number, d: number, f: readonly [string, string] = [F.lapis, F.guld]): G[] {
  const s = 0.95;
  return [
    ...[-1, 1].flatMap((k) => [kantad(pa(farga(brada(s, h + 0.2, d, '#fff'), f[0]), k * (b / 2 + s / 2), h / 2 + 0.1, 0)), kantad(pa(farga(brada(0.16, h, d + 0.12, '#fff'), f[1]), k * (b / 2 + 0.1), h / 2, 0), 0.6), kantad(pa(farga(brada(0.13, h, d + 0.12, '#fff'), f[1]), k * (b / 2 + s - 0.1), h / 2, 0), 0.6)]),
    kantad(pa(farga(brada(b + s * 2 + 0.5, 1.15, d + 0.2, '#fff'), f[0]), 0, h + 0.55, 0)), kantad(pa(farga(brada(b + s * 2 + 0.7, 0.2, d + 0.36, '#fff'), f[1]), 0, h + 1.2, 0), 0.6), kantad(pa(farga(brada(b + s * 2, 0.13, d + 0.32, '#fff'), f[1]), 0, h + 0.08, 0), 0.6),
  ];
}
/** Solen med vingar, som sitter över portarna. */
export function vingsol(s: number): G[] {
  const ut: G[] = [];
  for (const k of [-1, 1]) for (let rad = 0; rad < 3; rad++) for (let i = 0; i < 6 - rad; i++) {
    const l = 0.62 - rad * 0.1, x = 0.62 + i * 0.36, y = 0.26 - rad * 0.24 - i * i * 0.012;
    ut.push(kantad(pa(farga(new THREE.CapsuleGeometry(0.15, l, 3, 7), [F.lapisljus, F.turkos, F.korall][rad]), k * x * s, y * s, 0.05 * rad, [0, 0, k * (P / 2 - 0.22 - i * 0.05)] as V3, [s, s, s * 0.42]), 0.45));
  }
  ut.push(kantad(pa(farga(new THREE.CylinderGeometry(0.52, 0.52, 0.24, 26).rotateX(P / 2), F.guld), 0, 0.08 * s, 0.12, [0, 0, 0], [s, s, s])), kantad(pa(farga(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 24).rotateX(P / 2), F.guldljus), 0, 0.08 * s, 0.12 + 0.13 * s, [0, 0, 0], [s, s, s]), 0.5));
  return ut;
}
