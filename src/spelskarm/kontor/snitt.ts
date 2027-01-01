import * as THREE from 'three';
import { BRUS, dimma, ihop, konturform, malatMaterial, sak, tiden, BLACK } from '../former';
import type { Varldsvy } from '../varldsvy';
import type { G } from './form';
import { klippt } from './klipp';

/**
 * Titthål. Väggar och bordsskivor får inte gömma hundarna, så det som står mellan kameran och en hund tunnas ut i ett runt titthål med mjuk kant.
 * Öppningen följer hunden. `iris` är en större öppning som går att öppna helt, till exempel när de går in under ett bord.
 */
/** Är platsen `p` inte närmare kameran än hunden vid `d`, så räknas den inte som i vägen. Det mäts längs golvet, åt det håll kameran tittar. */
export const framfor = (d: string, p: string) => `dot(${p}.xz-${d}.xz,normalize(vec2(viewMatrix[0][2],viewMatrix[2][2])))<.25`;
const s0 = { value: new THREE.Vector3(0, -99, 0) }, s1 = { value: new THREE.Vector3(0, -99, 0) };
const HUVUD = 'uniform vec3 s0,s1;uniform vec4 iris;varying vec3 vV;\n';
// Bara det som är högre än hundens tassar kan skymma den. Lådan den står på ska inte få något hål.
// Hålet går så långt in som till hunden, mätt längs golvet. Mäts det längs kamerans blick skärs väggen av på snedden framför den som står tätt bakom den.
const HAL = `float hal(vec3 D,float R,float b){if(vV.y<D.y-R*.34||${framfor('D', 'vV')})return 9.;vec3 a=D-cameraPosition,q=vV-cameraPosition;float t=dot(q,a)/dot(a,a);return t>1.02?9.:length(q-a*t)/(R*(.5+.5*t))+b;}
// Ett jämnt mönster av små prickar, så att kanten bleknar i stället för att klippas av.
float pr2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
float prickar(vec2 a){return pr2(a*.25)*.0625+pr2(a*.5)*.25+pr2(a);}
`;
const OPPET = `float oppet=min(hal(s0,1.45,0.),hal(s1,1.75,0.));if(iris.w>.01)oppet=min(oppet,1.+(hal(iris.xyz,iris.w,0.)-1.)*3.);
if(oppet<.72+.36*prickar(gl_FragCoord.xy))discard;
`;
/** Samma titthål i ett eget genomskinligt material, som vattnet i ett akvarium. `vV` är platsen i världen. */
export const titthal = { huvud: `${BRUS}${HUVUD}${HAL}`, oppet: OPPET, uniformer: () => ({ s0, s1, iris: { value: new THREE.Vector4(0, 0, 0, 0) } }) };
/** En kopia av ett vanligt material som också får titthål, som barnets teckning på tavlan. */
export function medTitthal<M extends THREE.Material>(m: M): M {
  const q = m.clone() as M;
  q.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, titthal.uniformer());
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vV;').replace('#include <project_vertex>', '#include <project_vertex>\nvV=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${titthal.huvud}`).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${titthal.oppet}`);
  };
  q.customProgramCacheKey = () => 'titthal';
  return q;
}
/** Hur nära en punkt är att skymma någon av hundarna, sett från kameran: 0 mitt framför, 1 och uppåt helt fri. */
const [sa, sq] = [new THREE.Vector3(), new THREE.Vector3()];
export function skymmer(p: THREE.Vector3, kam: THREE.Vector3): number {
  let m = 9;
  for (const [s, r] of [[s0, 1.45], [s1, 1.75]] as const) { sa.copy(s.value).sub(kam); sq.copy(p).sub(kam); const t = sq.dot(sa) / sa.lengthSq(); if (t < 0.965) m = Math.min(m, sq.addScaledVector(sa, -t).length() / (r * (0.5 + 0.5 * t))); }
  return m;
}
export interface Snitt { material: THREE.Material; kontur: (bredd: number) => THREE.Material; iris: { value: THREE.Vector4 } }
/**
 * Hål rakt igenom något som är tjockt, som Kung Katt: en för varje hund, med platsen och radien. Allt innanför cirkeln försvinner, även det som är bakom hunden, så att insidan aldrig syns.
 * Den som ritar öppnar dem själv, och bara när hunden verkligen är skymd. Annars blir det hål bakom den som står framför.
 */
export interface Genomsnitt extends Snitt { hal: [THREE.Vector4, THREE.Vector4] }
export function genomsnitt(namn: string): Genomsnitt {
  const hal: [THREE.Vector4, THREE.Vector4] = [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)], rund = (n: number) => `if(k${n}.w>.02){vec3 a=k${n}.xyz-cameraPosition,q=vV-cameraPosition;float t=max(.05,dot(q,a)/dot(a,a));oppet=min(oppet,length(q-a*t)/(k${n}.w*t));}`;
  return { ...snitt('', namn, { oppet: `float oppet=9.;${rund(0)}${rund(1)}\nif(oppet<.78+.3*prickar(gl_FragCoord.xy))discard;\n`, huvud: 'uniform vec4 k0,k1;\n', uniformer: { k0: { value: hal[0] }, k1: { value: hal[1] } } }), hal };
}
/** Ett eget par av material, med en egen stor öppning. De flesta väggar delar på `VAGG`. En tom `Vector4` har w = 1, därför skrivs nollorna ut: annars är öppningen aldrig riktigt stängd. */
interface Eget { oppet: string; huvud: string; uniformer: Record<string, { value: unknown }> }
export function snitt(extra = '', namn = 'snitt', eget: Eget = { oppet: OPPET, huvud: '', uniformer: {} }): Snitt {
  const iris = { value: new THREE.Vector4(0, 0, 0, 0) }, linjer = new Map<number, THREE.Material>();
  const material = malatMaterial(namn, `${extra}
${eget.oppet}`, { huvud: HUVUD + eget.huvud + HAL, uniformer: { s0, s1, iris, ...eget.uniformer }, horn: ['varying vec3 vV;\n', '\n#ifdef USE_SKINNING\nvV=(boneMatX*vec4(position,1.)).xyz;\n#else\nvV=(modelMatrix*vec4(position,1.)).xyz;\n#endif\n'] });
  // Insidan syns i hålet.
  material.side = THREE.DoubleSide;
  return { material, iris, kontur: (bredd) => {
    let m = linjer.get(bredd);
    if (!m) linjer.set(bredd, (m = new THREE.ShaderMaterial({
      side: THREE.BackSide, shadowSide: THREE.BackSide,
      uniforms: { tid: tiden, df: dimma.farg, dn: dimma.nara, dl: dimma.langt, s0, s1, iris, ...eget.uniformer, kbredd: { value: bredd }, kfarg: { value: new THREE.Color(BLACK) } },
      vertexShader: `${BRUS}
#include <skinning_pars_vertex>
uniform float kbredd;attribute vec3 kontur;varying float vD;varying vec3 vV;
void main(){vec4 p=vec4(position+kontur*kbredd*(.45+1.1*n3(position*4.)),1.);
#ifdef USE_SKINNING
vV=(getBoneMatrix(skinIndex.x)*p).xyz;
#else
vV=(modelMatrix*p).xyz;
#endif
vec4 mv=viewMatrix*vec4(vV,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `${BRUS}uniform vec3 df,kfarg;uniform float dn,dl;varying float vD;${HUVUD}${eget.huvud}${HAL}
void main(){${eget.oppet}gl_FragColor=vec4(mix(kfarg,df,smoothstep(dn,dl,vD)),1.);
#include <colorspace_fragment>
}`,
    })));
    return m;
  } };
}
export const VAGG = snitt();
/** En vägg eller något annat stort som hundarna kan hamna bakom. */
export function skarm(vy: Varldsvy, z: number, d: number, delar: G[], kant = 0.05, q: Snitt = VAGG): THREE.Group {
  const g = snittsak(ihop(delar), kant, q);
  vy.rot.add(g);
  vy.bitar.push({ g, z, d, klipp: klippt(g.children[0] as THREE.Mesh, z, d, new THREE.Box3().setFromObject(g).max.y) });
  return g;
}
export function snittsak(form: G, kant = 0.05, q: Snitt = VAGG): THREE.Group {
  const g = sak(form, 0, q.material);
  if (kant) {
    const k = new THREE.Mesh(konturform(form), q.kontur(kant));
    k.userData.kontur = true;
    g.add(k);
  }
  return g;
}
/** Var hundarna är just nu, mitt på kroppen. */
export function titta(a: THREE.Vector3, b: THREE.Vector3) {
  s0.value.copy(a);
  s1.value.copy(b);
}
