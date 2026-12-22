import * as THREE from 'three';
import { BLACK, glsl, ihop, kontur, konturform, malatMaterial, remsa } from './former';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;

/** Solljuset som bryts i ytan och ritar ett nät av ljus på allt under vattnet. */
export const LJUSNAT = `float nat(vec3 q){vec2 p=q.xz+q.y*.35;float a=n3(vec3(p*.42+vec2(tid*.16,tid*.07),tid*.12)),b=n3(vec3(p*.5-vec2(tid*.09,-tid*.13)+7.,tid*.14+4.));
float r=1.-abs(a*2.-1.),s=1.-abs(b*2.-1.),k=max(pow(r,7.),pow(s,7.))*.55+pow(r*s,3.)*.9;return clamp(k,0.,1.4);}
`;
/**
 * Fönstret: det som står mellan kameran och hundarna tonas bort i streck, så att de alltid syns bakom höga rev.
 * xy är mitten i bilden, zw hur stort det är, alla i bildpunkter. djup är hur långt bort hundarna är.
 */
export const fonster = { ruta: { value: new THREE.Vector4(0, 0, 1, 1) }, djup: { value: 0 } };
const BORT = `float bort(float d){vec2 q=(gl_FragCoord.xy-ruta.xy)/ruta.zw;
float k=(1.-smoothstep(.62,1.,length(q)))*smoothstep(djup-2.,djup-3.2,d);
return max(k,1.-smoothstep(3.6,6.2,d));}
bool borta(float d){float k=bort(d);return k>.02&&k>.5+.46*sin((gl_FragCoord.x-gl_FragCoord.y)*.55);}
`;
const uniformer = { ruta: fonster.ruta, djup: fonster.djup };
/** Allt målat under vattnet: som vanligt, men med ljusnätet ovanpå, och det bleknar bort i stället för att skymma hundarna. */
export const havsfarg = malatMaterial('hav', `if(borta(-vHav.z))discard;diffuseColor.rgb*=.94+.42*nat(vQ);`, {
  huvud: `uniform vec4 ruta;uniform float djup;varying vec3 vHav;\n${BORT}${LJUSNAT}`, uniformer,
  horn: ['varying vec3 vHav;\n', 'vec4 hv=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nhv=instanceMatrix*hv;\n#endif\nvHav=(modelViewMatrix*hv).xyz;'],
});
const linjer = new Map<string, THREE.ShaderMaterial>();
/** Konturen till det som målas med `havsfarg`: den bleknar bort likadant. */
export function havskontur(bredd: number, farg = BLACK) {
  const nyckel = bredd + farg;
  let m = linjer.get(nyckel);
  if (!m) {
    const k = kontur(bredd, farg);
    m = new THREE.ShaderMaterial({
      side: k.side, shadowSide: k.shadowSide, uniforms: { ...k.uniforms, ...uniformer }, vertexShader: k.vertexShader,
      fragmentShader: k.fragmentShader.replace('void main(){', `uniform vec4 ruta;uniform float djup;\n${BORT}void main(){if(borta(vD-1.7*step(5.5,vD)))discard;`),
    });
    linjer.set(nyckel, m);
  }
  return m;
}
/** Ett föremål under vattnet: målat med ljusnätet och med en kontur som kan blekna. Ger tillbaka samma grupp. */
export function ihav<T extends THREE.Object3D>(g: T, bredd = 0.05): T {
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.material = o.userData.kontur ? havskontur(bredd) : havsfarg;
  });
  return g;
}

/** Slår ihop delar som är gjorda på olika sätt. Har någon av dem sin egen linjetjocklek, från `kantad`, får alla värdet. */
export function samman(g: G[]) {
  const egen = g.some((q) => q.attributes.kontur);
  return ihop(g.map((q) => {
    const r = egen ? konturform(q) : q, ut = r.index ? r.toNonIndexed() : r;
    for (const n of Object.keys(ut.attributes)) if (!['position', 'normal', 'color', 'kontur', 'vaj'].includes(n)) ut.deleteAttribute(n);
    return ut;
  }));
}

/** Många likadana saker som rör sig var för sig, i två ritanrop. Sätt deras lägen i `m` och ropa sedan på `klar`. */
export class Flock {
  readonly g = new THREE.Group();
  readonly m: THREE.InstancedMesh;
  constructor(form: G, readonly antal: number, kant = 0.04, farger?: readonly string[]) {
    this.m = new THREE.InstancedMesh(form, havsfarg, antal);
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
    for (const q of g) rad.push({ z, g: q });
  }
  stort = (z: number, ...g: G[]) => this.till(this.stora, z, g);
  smatt = (z: number, ...g: G[]) => this.till(this.sma, z, g);
  klar(vy: Varldsvy) {
    for (const [vart, kant] of [[this.stora, 0.05], [this.sma, 0]] as const) vart.forEach((delar, n) => {
      const r = remsa(delar, (n + 1) * BIT, kant, havsfarg);
      if (kant) (r.g.children[1] as THREE.Mesh).material = havskontur(kant);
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
diffuseColor.rgb=sand*(.86+.5*nat(vQ));`, { huvud: LJUSNAT });
