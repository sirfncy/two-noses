import * as THREE from 'three';
import { BLACK, dela, glsl, ihop, kontur, konturform, malatMaterial, remsa } from './former';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;

/** Solljuset som bryts i ytan och ritar ett nät av ljus på allt under vattnet. */
export const LJUSNAT = `float nat(vec3 q){vec2 p=q.xz+q.y*.35;float a=n3(vec3(p*.42+vec2(tid*.16,tid*.07),tid*.12)),b=n3(vec3(p*.5-vec2(tid*.09,-tid*.13)+7.,tid*.14+4.));
float r=1.-abs(a*2.-1.),s=1.-abs(b*2.-1.),k=max(pow(r,7.),pow(s,7.))*.55+pow(r*s,3.)*.9;return clamp(k,0.,1.4);}
`;
/** Ljuset från pärlorna som hundarna bär: var det är, och hur starkt. Det är ett enda ljus för alla tre, och det lyser upp allt målat runt om. */
export const parlljus = { parl: { value: new THREE.Vector4(0, -99, 0, 0) } };
/** Pärlornas sken på en punkt i världen, och mörkret nere i ravinen, som skenet lyser upp. Uppe på klipporna utanför är det mörkast, så att man ser vägen och inget annat. */
const SKENET = `uniform float djupt;uniform vec4 parl;float parlsken(vec3 q){float d=max(0.,1.-length(q-parl.xyz)/7.5);return parl.w*d*sqrt(d);}
vec3 idjupet(float p,vec3 q){return (mix(vec3(1.),vec3(.27,.4,.68),djupt*(1.-min(1.,p*1.5)))+vec3(1.,.74,.68)*p*(.42+.5*djupt))*(1.-djupt*vec3(.9,.86,.7)*max(smoothstep(8.4,14.,abs(q.x)),smoothstep(4.6,8.,q.y)*smoothstep(6.6,8.4,abs(q.x))));}
`;
/** Vattnet runt bilden. under är 1 under ytan och 0 ovanför, och djupt är hur mörkt och blått det är: 0 i lagunen och 1 nere i ravinen. */
export const vattnet = { under: { value: 1 }, djupt: { value: 0 } };
/** Ubåtens lampa: var ljuset kommer ifrån, riktningen och styrkan. sken är det mjuka ljuset runt båten, och morker hur mörkt det är i vraket. */
export const lampljus = { lampan: { value: new THREE.Vector4() }, sken: { value: new THREE.Vector3() }, morker: { value: 0 } };

/** Raderna i `malatMaterial` som streckar skuggorna. I vatten som rör sig kryper strecken, så där är skuggan mjuk och blå i stället. */
const STRECK = 'float streck=sin((gl_FragCoord.x+gl_FragCoord.y+n3(vQ*4.)*9.)*1.05/tathet);', STRECKAD = 'outgoingLight=mix(outgoingLight,outgoingLight*vec3(.62,.6,.8),(1.-smoothstep(.3,.42,lit))*smoothstep(.1,.6,streck));';
/** Den mjuka skuggan, och ljuset längs kanten som är vänd uppåt. Kanten är samma som på allt annat i spelet. */
const MJUK = `outgoingLight=mix(outgoingLight,outgoingLight*mix(vec3(.72,.7,.86),vec3(.66,.62,.84),under),1.-smoothstep(.1,.52,lit));
float rand=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.)*smoothstep(-.1,.7,normal.y);outgoingLight+=(outgoingLight*.5+vec3(.03,.05,.05))*rand;`;
/** Målat som resten av spelet, men med mjuka skuggor. Saknas raderna som byts ut har stilen ändrats, och då ska det synas direkt. */
function mjuktMaterial(...a: Parameters<typeof malatMaterial>) {
  const m = malatMaterial(...a), mala = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    mala.call(m, s, r);
    if (!s.fragmentShader.includes(STRECK) || !s.fragmentShader.includes(STRECKAD)) throw new Error('Skuggornas streck i former.ts har ändrats. Se MJUK i havsfarg.ts.');
    s.fragmentShader = s.fragmentShader.replace(STRECK, '').replace(STRECKAD, MJUK);
  };
  return m;
}
/** Allt målat under vattnet: som vanligt, men med ljusnätet ovanpå. */
export const havsmaterial = (namn: string, extra: string, huvud = '', egna: Record<string, { value: unknown }> = {}, horn: [string, string] = ['', '']) => mjuktMaterial(namn, extra, {
  huvud: `uniform float under;varying vec3 vVarld;${LJUSNAT}${SKENET}${huvud}\n`, uniformer: { under: vattnet.under, djupt: vattnet.djupt, ...parlljus, ...egna },
  horn: [`varying vec3 vVarld;\n${horn[0]}\n`, `vec4 hv=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nhv=instanceMatrix*hv;\n#endif\nvVarld=(modelMatrix*hv).xyz;${horn[1]}`],
});
/** Ljusnätet, mörkret och pärlornas sken, som sista rad i ett eget material. */
export const LJUS = 'diffuseColor.rgb*=mix(vec3(1.),(.94+.4*nat(vVarld)*(1.-.6*djupt))*idjupet(parlsken(vVarld),vVarld),under);';
export const havsfarg = havsmaterial('hav', LJUS);
/**
 * Sanden: breda penseldrag i varmt guld, en ljusare väg i mitten som viker av lite hit och dit, och låga åsar efter dyningen.
 * Bankerna bakom reven målas med samma sand, så ingen gräns syns där de når botten.
 */
const SANDEN = `vec3 sanden(vec3 q){float drag=n3(vec3(q.x*.32+q.z*.1,3.,q.z*1.3))*.6+n3(vec3(q.x*1.05,7.,q.z*3.2))*.4,bred=n3(vec3(q.xz*.12,2.).xzy),dutt=n3(vec3(q.x*2.7+q.z*.4,2.,q.z*1.2));
vec3 s=mix(${glsl('#e3ab62')},${glsl('#f6cd86')},smoothstep(.25,.75,bred*.55+drag*.45));
s=mix(s,${glsl('#cc8f51')},smoothstep(.68,.75,dutt)*.34);
s=mix(s,${glsl('#ffe4ad')},(1.-smoothstep(.2,.27,dutt))*.5);
float d=abs(q.x-sin(q.z*.13)*1.5-sin(q.z*.31)*.5),stig=1.-smoothstep(-.4,.7,d-2.5-(n3(vec3(q.xz*.7,1.).xzy)-.5)*2.2);
s=mix(s,mix(${glsl('#fbdf9f')},${glsl('#fff0c9')},drag),stig*.85);
s*=1.-.42*stig*(1.-stig);
float as=sin(q.z*2.3+sin(q.x*.5+bred*7.)*1.3+drag*3.4);
return mix(s,${glsl('#c58a4e')},smoothstep(.25,.8,as)*.34*smoothstep(.45,.7,bred)*(1.-stig));}
// Långt ut åt sidorna blir den blågrön.
vec3 langtut(vec3 s,vec3 q){return mix(s,${glsl('#5fa39a')},smoothstep(12.5,24.,abs(q.x)+(n3(q*.3)-.5)*5.)*.8);}
`;
/**
 * Revet. `yta` i hörnen säger vad det är: 0 är koraller som de är, 1 är berg, 2 är mattan av alger ovanpå och 3 är sand. Mellan 2 och 3 glesnar mattan i flikar.
 * Berget har vågräta penseldrag och fläckar av korallskorpa, och mattan har ljusa och mörka duttar, som gräset i trädgården.
 */
export const revfarg = havsmaterial('rev', `if(vYta>1.5){
float dutt=n3(vec3(vQ.x*2.5+vQ.z*.6,4.,vQ.z*1.5)),bred=n3(vec3(vQ.xz*.3,2.).xzy);
diffuseColor.rgb*=mix(vec3(.84,.92,.98),vec3(1.1,1.06,.94),smoothstep(.3,.7,bred));
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.6,.78,.82),smoothstep(.64,.7,dutt)*.6);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,1.16,.92)+.04,(1.-smoothstep(.25,.31,dutt))*.7);
float sandig=smoothstep(2.42,2.58,vYta+(n3(vec3(vQ.x*.9,1.,vQ.z*.9))-.5)*.75);
if(sandig>.0)diffuseColor.rgb=mix(diffuseColor.rgb,langtut(sanden(vQ),vQ)*(1.-.3*sandig*(1.-sandig)*4.*.6),sandig);
}else if(vYta>.5){
float drag=n3(vec3(vQ.x*.8+vQ.z*.5,vQ.y*3.4+n3(vQ*.55)*3.,vQ.z*.8-vQ.x*.4)),skorpa=n3(vec3(vQ.x*.85,vQ.y*1.25,vQ.z*.85)+vec3(31.,7.,3.))*.8+n3(vQ*3.6)*.2;
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.2+vec3(.035,.035,.05),smoothstep(.6,.66,drag)*.65);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.7,.72,.84),(1.-smoothstep(.3,.36,drag))*.65);
diffuseColor.rgb=mix(diffuseColor.rgb,mix(${glsl('#ef8fb6')},${glsl('#f7b07e')},step(.55,n3(vQ*.31+9.)))*(.8+.34*drag),smoothstep(.71,.735,skorpa)*.5+smoothstep(.77,.79,skorpa)*.2);
}
${LJUS}`, 'varying float vYta;' + SANDEN, {}, ['attribute float yta;varying float vYta;', 'vYta=yta;']);
/** Konturen till det som målas med `havsfarg`: samma linje som i resten av spelet. */
export const havskontur = (bredd: number, farg = BLACK) => kontur(bredd, farg);
/** Ett föremål under vattnet: målat med ljusnätet. Ger tillbaka samma grupp. */
export function ihav<T extends THREE.Object3D>(g: T, _bredd = 0.05, farg: THREE.Material = havsfarg): T {
  g.traverse((o) => void (o instanceof THREE.Mesh && !o.userData.kontur && (o.material = farg)));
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
    for (const q of g) {
      if (vart === this.stora && !q.attributes.yta) q.setAttribute('yta', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count), 1));
      for (const d of dela(q, z, vart === this.stora)) {
        const n = Math.floor(d.z / BIT), rad = vart.get(n) ?? [];
        vart.set(n, rad);
        rad.push(d);
      }
    }
  }
  stort = (z: number, ...g: G[]) => this.till(this.stora, z, g);
  smatt = (z: number, ...g: G[]) => this.till(this.sma, z, g);
  klar(vy: Varldsvy) {
    for (const [vart, kant] of [[this.stora, 0.05], [this.sma, 0]] as const) vart.forEach((delar, n) => {
      const r = remsa(delar, (n + 1) * BIT, kant, kant ? revfarg : havsfarg);
      vy.rot.add(r.g);
      vy.bitar.push({ ...r, z: (n + 0.5) * BIT, d: BIT });
      delar.length = 0;
    });
  }
}

/** Bottnen: sanden, och hörnens färg som en ton ovanpå, där vitt är sanden som den är. Längre ut och längre ner blir den blågrön, och i avgrunden försvinner klippan i det mörkblå. */
export const sandfarg = mjuktMaterial('sand', `vec3 sand=langtut(sanden(vQ),vQ);
// Ner i avgrunden.
float ner=smoothstep(-.3,-9.,vQ.y+n3(vQ*.6)*2.4);
sand=mix(sand,${glsl('#2f7f9c')},smoothstep(-.1,-2.6,vQ.y+n3(vQ*.8)*1.6-.8)*.8);
sand=mix(sand,${glsl('#0f3f66')},ner);
diffuseColor.rgb=sand*vColor.rgb*mix(vec3(1.),(.88+.44*nat(vQ)*(1.-ner)*(1.-.6*djupt))*idjupet(parlsken(vQ),vQ),under)*mix(vec3(1.),vec3(.5,.66,.8),morker);`, { huvud: 'uniform float under,morker;' + LJUSNAT + SKENET + SANDEN, uniformer: { under: vattnet.under, djupt: vattnet.djupt, ...parlljus, morker: lampljus.morker } });
