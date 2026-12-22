import * as THREE from 'three';
import { BLACK, glsl, ihop, kontur, konturform, malatMaterial, remsa } from './former';
import type { Varldsvy } from './varldsvy';
import { PLATS } from '../varldar/korallrevet';

type G = THREE.BufferGeometry;

/** Solljuset som bryts i ytan och ritar ett nät av ljus på allt under vattnet. */
export const LJUSNAT = `float nat(vec3 q){vec2 p=q.xz+q.y*.35;float a=n3(vec3(p*.42+vec2(tid*.16,tid*.07),tid*.12)),b=n3(vec3(p*.5-vec2(tid*.09,-tid*.13)+7.,tid*.14+4.));
float r=1.-abs(a*2.-1.),s=1.-abs(b*2.-1.),k=max(pow(r,7.),pow(s,7.))*.55+pow(r*s,3.)*.9;return clamp(k,0.,1.4);}
`;
/**
 * Fönstret: det som står mellan kameran och hundarna blir genomskinligt, så att de alltid syns bakom höga rev.
 * xy är mitten i bilden, zw hur stort det är, alla i bildpunkter. djup är hur långt bort hundarna är. under är 1 under vattnet och 0 ovanför. nara är hur nära kameran saker börjar blekna, och var de är helt borta. linje är hur långt före ytan linjerna runt sakerna har bleknat. kammen är hur mycket av det sista revet som är borta: det bleknar i ett stycke, så att man aldrig ser in i det.
 * prov är hur många prov bilden har i varje bildpunkt. Kortet släcker lika stor del av dem som saken är borta, och då syns det som är bakom på riktigt.
 */
export const fonster = { ruta: { value: new THREE.Vector4(0, 0, 1, 1) }, djup: { value: 0 }, under: { value: 1 }, nara: { value: new THREE.Vector2(6.2, 3.6) }, linje: { value: 1 }, kammen: { value: 0 }, prov: { value: 1 } };
/** Ubåtens lampa: var ljuset kommer ifrån, riktningen och styrkan. sken är det mjuka ljuset runt båten, och morker hur mörkt det är i vraket. */
export const lampljus = { lampan: { value: new THREE.Vector4() }, sken: { value: new THREE.Vector3() }, morker: { value: 0 } };
/** Hur mycket som är borta, 0 till 1, när ytan är d bort från kameran. Linjerna är alltid helt borta innan ytan de sitter runt börjar blekna, annars syns de som svarta streck igenom den. */
const bort = (linje: boolean) => `uniform vec4 ruta;uniform vec2 nara;uniform float djup,kammen,prov;
float bort(float d,vec3 w){vec2 q=(gl_FragCoord.xy-ruta.xy)/ruta.zw;
${linje ? 'float k=(1.-smoothstep(1.02,1.25,length(q)))*(1.-smoothstep(djup-2.,djup-2.+linje,d)),s=1.-smoothstep(nara.x,nara.x+1.5*linje,d);'
    : 'float k=(1.-smoothstep(.8,1.,length(q)))*(1.-smoothstep(djup-3.2,djup-2.,d)),s=1.-smoothstep(nara.y,nara.x,d);'}
float h=kammen*step(abs(w.z-(${PLATS.kam.toFixed(1)})),3.4);
#ifdef HEL
h=max(h,hel);
#endif
return min(1.,max(max(k,s),${linje ? 'smoothstep(0.,.15,h)' : 'h'}));}
// Så stor del av bildpunkten som är kvar. Ett finkornigt brus döljer stegen mellan proven, och finns det bara ett prov blir det brus av alltihop.
float kvar(float k){if(k<.004)return 1.;float b=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
return prov>1.?clamp(1.-k+(b-.5)/prov*min(1.,6.*min(k,1.-k)),0.,1.):step(b,1.-k);}
`;
/** Kortet blandar proven av sig självt. Bildens egen genomskinlighet rörs aldrig, för då skulle sidan bakom lysa igenom. */
const BLANDAS = { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
const uniformer = { ruta: fonster.ruta, djup: fonster.djup, under: fonster.under, nara: fonster.nara, kammen: fonster.kammen, prov: fonster.prov };
/** Allt målat under vattnet: som vanligt, men med ljusnätet ovanpå, och det bleknar bort i stället för att skymma hundarna. */
export const havsmaterial = (namn: string, extra: string, huvud = '', egna: Record<string, { value: unknown }> = {}) => Object.assign(malatMaterial(namn, `diffuseColor.a=kvar(bort(-vHav.z,vVarld));if(diffuseColor.a<.01)discard;${extra}`, {
  huvud: `uniform float under;varying vec3 vHav,vVarld;\n${huvud.includes('HEL') ? huvud : ''}${bort(false)}${LJUSNAT}${huvud.includes('HEL') ? '' : huvud}\n`, uniformer: { ...uniformer, ...egna },
  horn: ['varying vec3 vHav,vVarld;\n', 'vec4 hv=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nhv=instanceMatrix*hv;\n#endif\nvHav=(modelViewMatrix*hv).xyz;vVarld=(modelMatrix*hv).xyz;'],
}), BLANDAS);
const LJUS = 'diffuseColor.rgb*=mix(1.,.94+.42*nat(vQ),under);';
export const havsfarg = havsmaterial('hav', LJUS);
/** En sak som kan blekna i ett stycke. hel är hur mycket av den som är borta. */
export const blekfarg = (namn: string, hel: { value: number }) => havsmaterial(namn, LJUS, '#define HEL\nuniform float hel;\n', { hel });
const linjer = new Map<string, THREE.ShaderMaterial>();
/**
 * Konturen till det som målas med `havsfarg`. Linjen är en lite större kopia av saken, sedd inifrån, så den bortre väggen ligger som en svart yta bakom sakens framsida.
 * Därför bleknar den efter var framsidan är (f längre fram). Reven vet själva var deras framsida är (`fram`), och för allt annat räknas det ut ur hur mycket ytan buktar.
 */
export function havskontur(bredd: number, farg = BLACK, hel?: { value: number }, fram = false) {
  const nyckel = bredd + farg + (hel ? 'hel' : '') + (fram ? 'fram' : '');
  let m = linjer.get(nyckel);
  if (!m) {
    const k = kontur(bredd, farg), delat = `varying vec3 vW,vN,vV;\n${hel ? '#define HEL\nuniform float hel;\n' : ''}`;
    m = new THREE.ShaderMaterial({
      side: k.side, shadowSide: k.shadowSide, uniforms: { ...k.uniforms, ...uniformer, linje: fonster.linje, ...(hel ? { hel } : {}) },
      vertexShader: (fram ? 'attribute vec2 fram;varying vec2 vF;\n' : '') + k.vertexShader.replace('void main(){', `${delat}void main(){vec3 nn=kontur;\n#ifdef USE_INSTANCING\nnn=mat3(instanceMatrix)*nn;\n#endif\nvN=mat3(modelViewMatrix)*nn;${fram ? 'vF=fram;' : ''}`).replace('vD=-mv.z;', 'vD=-mv.z;vV=mv.xyz;vW=(modelMatrix*p).xyz;'),
      fragmentShader: k.fragmentShader.replace('void main(){', `uniform float linje;${delat}${fram ? 'varying vec2 vF;\n' : ''}${bort(true)}void main(){${fram
        ? 'vec3 r=vW-cameraPosition;float f=vD*(1.-clamp(max((vF.x-cameraPosition.z)/min(r.z,-.01),cameraPosition.y>vF.y?(vF.y-cameraPosition.y)/min(r.y,-.01):0.),0.,1.));'
        : 'vec3 n=normalize(vN+1e-5);float f=linje*clamp(2.6*length(fwidth(vV))/max(length(fwidth(n)),1e-4)*dot(n,normalize(vV)),0.,6.);'}float a=kvar(bort(vD-f,vW));if(a<.01)discard;`).replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\ngl_FragColor.a=a;'),
      ...BLANDAS,
    });
    linjer.set(nyckel, m);
  }
  return m;
}
/** Ett föremål under vattnet: målat med ljusnätet och med en kontur som kan blekna. Ger tillbaka samma grupp. */
export function ihav<T extends THREE.Object3D>(g: T, bredd = 0.05, farg: THREE.Material = havsfarg): T {
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.material = o.userData.kontur ? havskontur(bredd) : farg;
  });
  return g;
}

/** Slår ihop delar som är gjorda på olika sätt. Har någon av dem sin egen linjetjocklek, från `kantad`, får alla värdet. */
export function samman(g: G[]) {
  const egen = g.some((q) => q.attributes.kontur);
  return ihop(g.map((q) => {
    const r = egen ? konturform(q) : q, ut = r.index ? r.toNonIndexed() : r;
    for (const n of Object.keys(ut.attributes)) if (!['position', 'normal', 'color', 'kontur', 'vaj'].includes(n)) ut.deleteAttribute(n);
    // Där en rund form möter sig själv ska punkterna vara exakt lika, annars lyser det igenom en prickad linje.
    const p = ut.attributes.position.array;
    for (let i = 0; i < p.length; i++) p[i] = Math.round(p[i] * 1e5) / 1e5;
    return ut;
  }));
}

/** Många likadana saker som rör sig var för sig, i två ritanrop. Sätt deras lägen i `m` och ropa sedan på `klar`. */
export class Flock {
  readonly g = new THREE.Group();
  readonly m: THREE.InstancedMesh;
  constructor(form: G, readonly antal: number, kant = 0.04, farger?: readonly string[], farg: THREE.Material = havsfarg) {
    this.m = new THREE.InstancedMesh(form, farg, antal);
    this.m.castShadow = true;
    this.m.frustumCulled = false;
    this.g.add(this.m);
    if (kant) {
      const k = new THREE.InstancedMesh(konturform(form), havskontur(kant), antal);
      k.instanceMatrix = this.m.instanceMatrix;
      k.frustumCulled = false;
      k.userData.kontur = true;
      this.g.add(k);
    }
    if (farger) for (let i = 0; i < antal; i++) this.m.setColorAt(i, new THREE.Color(farger[i % farger.length]));
  }
  klar(n = this.antal) {
    this.m.count = n;
    if (this.g.children[1]) (this.g.children[1] as THREE.InstancedMesh).count = n;
    this.g.visible = n > 0;
    this.m.instanceMatrix.needsUpdate = true;
  }
}

const BIT = 40;
/** Som banornas vanliga pensel, men med havets färg: `stort` får kontur och skugga, `smatt` bara färg. */
export class Havspensel {
  private stora = new Map<number, { z: number; g: G }[]>();
  private sma = new Map<number, { z: number; g: G }[]>();
  private till(vart: Map<number, { z: number; g: G }[]>, z: number, g: G[]) {
    const n = Math.floor(z / BIT), rad = vart.get(n) ?? [];
    vart.set(n, rad);
    for (const q of g) {
      // Hur nära och hur högt delen når, så att dess linjer vet var framsidan är.
      if (vart === this.stora) {
        q.computeBoundingBox();
        const { z: fram, y: topp } = q.boundingBox!.max;
        q.setAttribute('fram', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2).map((_, i) => (i % 2 ? topp : fram)), 2));
      }
      rad.push({ z, g: q });
    }
  }
  stort = (z: number, ...g: G[]) => this.till(this.stora, z, g);
  smatt = (z: number, ...g: G[]) => this.till(this.sma, z, g);
  klar(vy: Varldsvy) {
    for (const [vart, kant] of [[this.stora, 0.05], [this.sma, 0]] as const) vart.forEach((delar, n) => {
      const r = remsa(delar, (n + 1) * BIT, kant, havsfarg);
      if (kant) (r.g.children[1] as THREE.Mesh).material = havskontur(kant, undefined, undefined, true);
      vy.rot.add(r.g);
      vy.bitar.push({ ...r, z: (n + 0.5) * BIT, d: BIT });
    });
  }
}

/** Sanden: vågiga åsar från dyningen, ljusa och mörka fläckar och ljusnätet. */
export const sandfarg = malatMaterial('sand', `
float bred=n3(vec3(vQ.xz*.11,2.).xzy),as=vQ.z*2.1+sin(vQ.x*.55+n3(vec3(vQ.xz*.35,1.).xzy)*5.)*1.1+n3(vec3(vQ.xz*.9,3.).xzy)*2.2;
float vag=sin(as),korn=n3(vec3(vQ.x*5.,1.,vQ.z*5.));
vec3 sand=mix(${glsl('#e8b765')},${glsl('#fbd98c')},smoothstep(.25,.75,bred*.7+korn*.3));
float var_=smoothstep(.3,.6,n3(vec3(vQ.xz*.13,9.).xzy));
sand=mix(sand,${glsl('#b98243')},smoothstep(.0,-.7,vag)*.55*var_);
sand=mix(sand,${glsl('#ffeebb')},smoothstep(.5,.9,vag)*.6*var_);
// Längre ut åt sidorna övergår sanden i blågrön skugga.
sand=mix(sand,${glsl('#5fa39a')},smoothstep(12.,26.,abs(vQ.x)+n3(vQ*.3)*5.)*.75);
// Ner i avgrunden: klippan blir mörkblå och försvinner i djupet.
float ner=smoothstep(-.3,-9.,vQ.y+n3(vQ*.6)*2.4);
sand=mix(sand,${glsl('#2f7f9c')},smoothstep(-.1,-2.6,vQ.y+n3(vQ*.8)*1.6-.8)*.8);
sand=mix(sand,${glsl('#0f3f66')},ner);
diffuseColor.rgb=sand*mix(1.,.86+.5*nat(vQ)*(1.-ner),under)*mix(vec3(1.),vec3(.5,.66,.8),morker);`, { huvud: 'uniform float under,morker;' + LJUSNAT, uniformer: { under: fonster.under, morker: lampljus.morker } });
