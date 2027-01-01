import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { brus } from '../../karaktarer/pals';
import { GROTTA } from '../../varldar/oknen';
import { glsl, ihop, slump } from '../former';
import { snitt, type Snitt } from '../kontor/snitt';
import { grottmalning } from './grottmalning';
import { varmt } from './farg';
import { klam, skev, type G } from './form';

/**
 * Bergsryggen och grottan genom den: sandsten i böljande lager, glödande orange där facklan når och nästan svart annars.
 * Facklan är ett riktigt ljus i stenens skuggare. Hundarna är några klot som står i vägen för det, och därför far deras skuggor stora och fladdriga över väggarna.
 */
const { galler: GA, z0: Z0 } = GROTTA, B = brus;
/** Bjälken tvärs över det sista rummet, där fladdermössen sover: undersidan och mitten. */
export const BJALKE = { y: 5.35, z: GROTTA.fat[3][1] - 1.9 };
export const berg = {
  /** Lågans plats, och hur starkt den lyser. */
  fackla: { value: new THREE.Vector4(0, -50, 0, 0) },
  klot: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, -90, 0, 0.1)) },
  /** Hur tydlig den okända skuggan är. */
  okand: { value: 0 },
  /** Väggarna tonar ut bakom den som är sist, så att de aldrig står mellan kameran och hundarna. */
  bak: { value: 1e5 },
  /** Där rummet börjar som den sista är i. Rummen de har lämnat försvinner helt, men i det egna rummet är väggarna kvar, svarta som mörkret runt om. */
  dar: { value: 1e5 },
  /** Hur mycket av de rummen som är borta, från 0 till 1. De tunnas ut i prickar, medan öppningen växer i väggen de har gått igenom. */
  borta: { value: 0 },
};
const UNI = { fackla: berg.fackla, klot: berg.klot, okand: berg.okand, bak: berg.bak, dar: berg.dar, borta: berg.borta };
const HUVUD = 'uniform vec4 fackla,klot[12];uniform float okand,bak,dar,borta;';
/** Det som hänger i taket glider upp ur bilden när hundarna har gått förbi, så att det aldrig hänger framför kameran. Färgen säger att det hänger (r) och var (g). */
const HANGER = '\n#ifdef USE_COLOR\nif(color.r>1.5)transformed.y+=7.*smoothstep(.2,3.6,color.g-bak);\n#endif\n';
/** Märker en droppsten som hängande vid z. */
export function hangande(g: G, z: number): G {
  const c = g.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < c.count; i++) c.setXYZ(i, 2, z, 0);
  return g;
}
/** Målningen på en vägg: var den sitter (x, y, bredd och höjd) och vilken av bilderna det är. Den har två lägen, och i eldskenet ser det ut som att djuren rör sig. */
const MALAD = `
if(malruta.z>.1){vec2 mp=(W.xy-malruta.xy)/malruta.zw;if(mp.x>0.&&mp.x<1.&&mp.y>0.&&mp.y<1.){vec2 mu=vec2(mp.x*.5,(malrad+mp.y)/3.);float mb=smoothstep(.3,.7,abs(fract(tid*.8+mp.x*.35)-.5)*2.);
vec3 ma=smoothstep(.4,.6,mix(texture2D(malning,mu).rgb,texture2D(malning,mu+vec2(.5,0.)).rgb,mb)+(bn-.5)*.5+(n3(W*9.)-.5)*.3);
bc=mix(bc,mix(bc,${glsl('#ffd9a0')},.5),smoothstep(.02,.4,max(max(ma.r,ma.g),ma.b))*.55);bc=mix(bc,${glsl('#8e2413')},ma.r*.96);bc=mix(bc,${glsl('#fff3d6')},ma.b*.97);bc=mix(bc,${glsl('#24101d')},ma.g*.94);}}`;
/** Lagren i stenen. `W` är platsen i världen. Golvet är sand som har runnit in. */
const STENEN = (W: string, sand = false, efter = '') => `
vec3 W=${W},bN=normalize(cross(dFdx(W),dFdy(W)));
float bn=n3(W*3.1),bu=(n3(W*vec3(.13,.2,.13))-.5)*4.4+(n3(W*vec3(.42,.34,.42)+7.)-.5)*1.3,by=(W.y+bu)*1.5,bi=floor(by),bf=fract(by),bt=mix(h3(vec3(bi,3.,7.)),h3(vec3(bi+1.,3.,7.)),smoothstep(.5,1.,bf));
vec3 bc=mix(${glsl('#8f4c4a')},${glsl('#cf6f48')},smoothstep(0.,.4,bt));bc=mix(bc,${glsl('#f0a266')},smoothstep(.42,.78,bt));bc=mix(bc,${glsl('#ffdcaa')},smoothstep(.84,.97,bt));
bc*=(.9+.2*bn)*(.95+.06*sin((W.y+bu)*25.+bn*4.));bc*=mix(vec3(.7,.6,.72),vec3(1.),smoothstep(.0,.1,min(bf,1.-bf)));
float go=${sand ? '1.' : 'smoothstep(.66,.88,abs(bN.y))'};
if(go>.001){float gv=n3(vec3(W.x*.3,2.,W.z*.34)),gr=sin((W.z*1.5+W.x*.5+n3(vec3(W.x*.3,4.,W.z*.3))*5.)*3.1416);
vec3 gs=mix(${glsl('#c98a62')},${glsl('#f4c68e')},gv*.75+bn*.25);gs*=1.-.07*smoothstep(.2,.95,gr)*step(.45,gv);bc=mix(bc,gs,go);}${efter}
diffuseColor.rgb*=bc;`;
/** Ljuset från facklan och eldfaten: hur ytan är vänd, skuggorna, och ränderna genom gallret. */
const LJUS = (W: string) => `
if(fackla.w>.002&&${W}.z<${(Z0 + 0.4).toFixed(2)}){vec3 gN=inverseTransformDirection(normal,viewMatrix),gd=fackla.xyz-${W};float gl=length(gd),gk=.42+.78*smoothstep(-.15,.8,dot(gd/gl,gN)),sk=1.,vv=max(dot(gd,gd),.01);
for(int i=0;i<12;i++){vec3 c=klot[i].xyz-fackla.xyz;float t=-dot(c,gd)/vv,dd=length(c+gd*clamp(t,0.,1.)),R=klot[i].w;sk=min(sk,1.-(i<5?.74:i<8?.3:okand)*step(.03,t)*step(t,.985)*(1.-smoothstep(R*.8,R*1.16+.05*gl,dd)));}
if(${W}.x<${(GA.x + 0.05).toFixed(2)}&&${W}.z<${(GA.z0 + 0.7).toFixed(2)}&&${W}.z>${(GA.z1 - 0.7).toFixed(2)}&&fackla.x>${GA.x.toFixed(2)}){float bx=${W}.x-fackla.x,zi=fackla.z-gd.z*(${GA.x.toFixed(2)}-fackla.x)/min(bx,-.05),lu=abs(gd.z/bx);
sk*=mix(.05,1.25,smoothstep(.95,.5,abs(fract((zi-(${GA.z0.toFixed(2)}))/.64)-.5)*2.+lu*.72));}
float wt=fackla.w*(1.-smoothstep(.3,1.,length(gd.xz)/max(lyktor[0].z,.01))),wf=.02,sf=.02;
for(int i=1;i<3;i++){vec3 fd=vec3(lyktor[i].x,1.5,lyktor[i].y)-${W};float w=lyktor[i].w*(1.-smoothstep(.3,1.,length(fd.xz)/max(lyktor[i].z,.01)));wf+=w;sf+=w*(.42+.78*smoothstep(-.15,.8,dot(normalize(fd),gN)));}
outgoingLight*=(wt*gk*sk+sf)/(wt+wf);
outgoingLight+=diffuseColor.rgb*vec3(1.5,.62,.16)*wt*gk*sk*exp(-gl*gl*.16);}
`;
/** Bakom den som är sist tonar berget ut i samma färg som mörkret, sist av allt. Klippan utanför gör det aldrig, men väggarna inne i gången (`vQ`) ända ut i munnen. */
const BAKOM = (W: string) => `#include <fog_fragment>
#ifdef USE_FOG
// Långt från facklan ligger en låg blå dimma som driver sakta över golvet.
if(${W}.z<${(Z0 - 2).toFixed(1)}&&${W}.y<2.4&&${W}.y>-1.){float md=smoothstep(4.2,10.,distance(${W}.xz,fackla.xz))*(1.-smoothstep(.1,2.3,${W}.y))*smoothstep(.02,.35,fackla.w);
if(md>.002){float mn=n3(vec3(${W}.x*.2+tid*.09,${W}.y*.7,${W}.z*.36-tid*.05)),mf=n3(vec3(${W}.x*.7-tid*.12,${W}.y*1.6+tid*.05,${W}.z*1.1));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.25,.25,.47),md*smoothstep(.34,.74,mn*.75+mf*.25)*.62);}}
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(bak+2.6,bak+5.4,${W}.z+n3(${W}*3.1)*.8)*step(${W}.z,${(W === 'vQ' ? Z0 + 0.6 : Z0 - 0.6).toFixed(2)}));
// Långt uppe når ljuset inte. Annars syns det att väggarna tar slut, när hundarna är långt isär och kameran står högt.
// Bjälken som fladdermössen hänger i sitter ändå så högt upp. Den syns nertill och tonar ut uppåt och mot ändarna, annars är den en svart kloss med rak kant framför väggen.
float hojden=${W}.y;${W === 'vV' ? `if(abs(vV.z-(${BJALKE.z.toFixed(2)}))<1.&&hojden>${(BJALKE.y - 0.2).toFixed(2)})hojden=2.6+(hojden-${BJALKE.y.toFixed(2)})*3.+2.6*smoothstep(1.4,3.9,abs(vV.x));` : ''}
if(${W}.z<${(Z0 - 2).toFixed(1)})gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(2.7,5.,hojden+n3(${W}*1.3)*.7-.35)*(1.-smoothstep(.02,.2,fogColor.r)));
// De två sista rummen är smalare än det förra. Där tonar den första biten ut, annars syns kanten på golvet och väggarna.
if(dar<-142.&&dar>-1e4)gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,min(1.,borta)*smoothstep(max(bak+.6,dar-2.2),max(bak+1.6,dar-.3),${W}.z+n3(${W}*2.3)*.7-.35));
#endif
`;
const bakom = (m: THREE.Material, W: string) => {
  const fore = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { fore.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', BAKOM(W)); };
  return m;
};
/** Det som ligger kvar när rummet försvinner, som golvet, är märkt med lite mer blått än vitt. */
const KVAR = 1.004;
export function kvar(g: G): G {
  const c = g.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < c.count; i++) c.setZ(i, KVAR);
  return g;
}
const PRICKAR = 'float bpr2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}\n';
const BORTA = (W: string) => `if(borta>0.&&(vColor.b<1.002||borta>1.9)&&${W}.z>dar-.4&&${W}.z<${(Z0 - 1.6).toFixed(2)}&&bpr2(gl_FragCoord.xy*.25)*.0625+bpr2(gl_FragCoord.xy*.5)*.25+bpr2(gl_FragCoord.xy)<borta)discard;`;

/** Golv, sidoväggar och stenar. */
export const bergfarg = bakom(varmt('okenberg', `if(vColor.r>1.5)diffuseColor.rgb=vec3(1.);${BORTA('vQ')}${STENEN('vQ')}`, { huvud: HUVUD + PRICKAR, uniformer: UNI, horn: ['uniform float bak;\n', HANGER] }, LJUS('vQ')), 'vQ');
/** Sanden i högarna som har rasat ner i gången. */
export const hogfarg = varmt('okenhog', `vec3 hW=vec3(vRum.x,vQ.y*1.6,vRum.y);${STENEN('hW', true)}`, { huvud: HUVUD, uniformer: UNI }, LJUS('hW'));
/** Kristaller som gnistrar till när ljuset från facklan sveper förbi. */
export const kristallfarg = varmt('okenkristall', `vec3 kd=fackla.xyz-vQ;float kl=fackla.w*exp(-dot(kd,kd)*.035)+max(lyktor[1].w*(1.-smoothstep(.3,1.,distance(vQ.xz,lyktor[1].xy)/max(lyktor[1].z,.01))),0.)*.6;
vec3 kn=normalize(cross(dFdx(vQ),dFdy(vQ)));float kg=pow(.5+.5*sin(dot(kn,vec3(41.,27.,33.))+dot(fackla.xyz,vec3(3.1,2.,2.7))),18.);
if(borta>1.9)discard;diffuseColor.rgb*=.8+.35*kn.y;glod=diffuseColor.rgb*(.1+.55*kl)+vec3(1.,.93,.8)*kg*kl*1.5;`, { huvud: 'uniform vec4 fackla;uniform float bak,dar,borta;', uniformer: { fackla: berg.fackla, bak: berg.bak, dar: berg.dar, borta: berg.borta } });
{
  // De tonar ut i mörkret tillsammans med golvet som de växer ur, annars hänger de kvar i luften bakom hundarna.
  const fore = kristallfarg.onBeforeCompile;
  kristallfarg.onBeforeCompile = (s, r) => { fore.call(kristallfarg, s, r); s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', `#include <fog_fragment>
#ifdef USE_FOG
if(vQ.z<${(Z0 - 0.6).toFixed(2)})gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,max(smoothstep(bak+2.6,bak+5.4,vQ.z),dar<-142.&&dar>-1e4?min(1.,borta)*smoothstep(max(bak+.6,dar-2.2),max(bak+1.6,dar-.3),vQ.z):0.));
#endif
`); };
}
/** Samma sak för benen: så mycket syns av det som ligger vid `z`. */
export const benlage = (z: number) => {
  const { bak: { value: bak }, dar: { value: dar }, borta: { value: borta } } = berg, tona = (a: number, b: number) => { const f = Math.max(0, Math.min(1, (z - a) / (b - a))); return f * f * (3 - 2 * f); };
  return z > Z0 - 0.6 ? 1 : 1 - Math.max(tona(bak + 2.6, bak + 5.4), dar < -142 && dar > -1e4 ? Math.min(1, borta) * tona(Math.max(bak + 0.6, dar - 2.2), Math.max(bak + 1.6, dar - 0.3)) : 0);
};
/** En klunga kristaller som växer ut från en vägg eller ur golvet. */
export function kristaller(fro: number, farg: string): G {
  const ut: G[] = [];
  for (let k = 0; k < 5; k++) {
    const h = 0.34 + 0.5 * slump(k, fro), r = 0.07 + 0.06 * slump(k, fro + 3), v = k * 2.4 + fro, g = ihop([new THREE.CylinderGeometry(r, r * 0.8, h, 6, 1, true).translate(0, h / 2, 0), new THREE.ConeGeometry(r, r * 1.7, 6, 1, true).translate(0, h + r * 0.85, 0)]).toNonIndexed();
    g.computeVertexNormals();
    ut.push(g.rotateX(0.25 + 0.5 * slump(k, fro + 7)).rotateY(v).translate(Math.sin(v) * 0.16, -0.04, Math.cos(v) * 0.16));
  }
  const g = ihop(ut), c = new THREE.Color(farg), l = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < l.length; i += 3) c.toArray(l, i);
  return g.setAttribute('color', new THREE.BufferAttribute(l, 3));
}
/** En vägg tvärs över, med titthål. Var och en har sin egen stora öppning, och kanske en målning: x, y, bredd, höjd och vilken bild. */
export function bergvagg(malning?: [number, number, number, number, number]): Snitt {
  const egen = { malruta: { value: new THREE.Vector4(...(malning?.slice(0, 4) ?? [])) }, malrad: { value: malning?.[4] ?? 0 }, malning: { value: malning ? grottmalning() : null } };
  if (!malning) egen.malruta.value.set(0, 0, 0, 0);
  const q = snitt(STENEN('vV', false, MALAD), 'okenbergvagg'), m = q.material as THREE.MeshToonMaterial, fore = m.onBeforeCompile;
  m.side = THREE.FrontSide;
  m.onBeforeCompile = (s, r) => {
    fore.call(m, s, r);
    Object.assign(s.uniforms, UNI, egen);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${HUVUD}uniform sampler2D malning;uniform vec4 malruta;uniform float malrad;\nvoid main() {`).replace('outgoingLight*=mix(vec3(1.),vec3(.5,.47,.7),morkt', `${LJUS('vV')}\noutgoingLight*=mix(vec3(1.),vec3(.5,.47,.7),morkt`);
  };
  bakom(m, 'vV');
  return q;
}

// ---------- Formerna ----------
/** Ett nät av hörn i rader. `at` ger hörnets plats, och `vand` byter vilken sida som är framsidan. */
function natet(rader: number, bredd: number, at: (r: number, k: number) => [number, number, number], vand = false, hoppa?: (r: number, k: number) => boolean): G {
  const p = new Float32Array(rader * bredd * 3), i: number[] = [];
  for (let r = 0; r < rader; r++) for (let k = 0; k < bredd; k++) {
    p.set(at(r, k), (r * bredd + k) * 3);
    if (r === rader - 1 || k === bredd - 1 || hoppa?.(r, k)) continue;
    const a = r * bredd + k, b = a + 1, c = a + bredd, d = c + 1;
    i.push(...(vand ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)).setIndex(i);
  g.computeVertexNormals();
  return g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.length).fill(1), 3));
}
const HOJDER = [-0.5, 0, 0.35, 0.8, 1.3, 1.9, 2.6, 3.3, 4.1, 5, 6, 7.2, 8.6];
/** En sidovägg från z0 till z1, vid x. Nere vid golvet buktar den bara utåt, så att ingen hund hamnar inne i den. Högre upp lutar den sig in över dem. */
export function sidvagg(z0: number, z1: number, x: number, s: -1 | 1): G {
  const n = Math.ceil((z0 - z1) / 0.5);
  return natet(n + 1, HOJDER.length, (r, k) => {
    const z = z0 + ((z1 - z0) * r) / n, y = HOJDER[k], u = klam((y - 2.4) / 6), ut = 0.06 + 0.62 * B(z * 0.36 + s * 9, y * 0.5, s * 4) * (1 - u) + 0.22 * B(z * 1.1, y * 1.3, 7) - u ** 1.2 * (0.5 + 1.3 * B(z * 0.21, 2, s * 6 + 9));
    return [x + s * ut, y, z];
  }, s < 0);
}
export interface Valv { x: number; z: number; d: number; b: number; h: number }
/** Punkterna längs en öppning, från golvet på vänstra sidan över valvet och ner till höger. `ut` gör den större. */
export function valvet({ x, b, h }: Valv, u: number, ut = 0): [number, number] {
  const half = b / 2 + ut, rak = Math.max(0.3, h - half * 0.8), bage = Math.PI * half * 0.9, l = rak * 2 + bage, s = u * l;
  if (s < rak) return [x - half, s];
  if (s > rak + bage) return [x + half, l - s];
  const a = Math.PI * (1 - (s - rak) / bage);
  return [x + Math.cos(a) * half, rak + Math.sin(a) * (h + ut - rak)];
}
/** En vägg tvärs över, från x0 till x1 och upp till `hojd`, med en rund öppning. Bara framsidan och insidan av valvet finns, resten ser ingen. */
export function tvarvagg(v: Valv, x0: number, x1: number, hojd: number, fro = 0, buk = 0.55): G {
  const n = 34, ringar = 10, fram = v.z + v.d / 2;
  return natet(ringar + 3, n + 1, (r, k) => {
    const u = k / n;
    // Först insidan av valvet, från den bortre kanten.
    if (r < 2) { const [x, y] = valvet(v, u, 0.03 + 0.12 * B(k * 0.6, r, fro)); return [x, y - 0.02, r ? fram - 0.34 : v.z - v.d / 2 - 0.1]; }
    const f = ((r - 2) / ringar) ** 1.5, [ix, iy] = valvet(v, u, 0.1 + 0.12 * B(k * 0.6, 1, fro));
    // Ytterkanten: upp längs vänstra sidan, över och ner.
    const o = klam((u - 0.24) / 0.52), ux = x0 + (x1 - x0) * o, uy = u < 0.24 ? (u / 0.24) * hojd : u > 0.76 ? ((1 - u) / 0.24) * hojd : hojd;
    const x = ix + (ux - ix) * f, y = iy + (uy - iy) * f, h = klam((y - 2.2) / 3);
    const dz = r === 2 ? -0.1 : -0.05 - 0.3 * B(x * 0.5 + fro, y * 0.6, fro) * (1 - h) + buk * h * (0.35 + B(x * 0.3 + fro, y * 0.4, 5)) + 0.16 * B(x * 1.4, y * 1.4, fro + 3) * h;
    return [x, y - 0.02, fram + dz];
  });
}
/** Golvet i ett rum, med bäckens fåra tvärs över om den ligger där. Utanför väggarna går det upp en bit, så att det aldrig syns någon springa. */
export function golv(z0: number, z1: number, x0: number, x1: number): G {
  const { bro } = GROTTA, zs: number[] = [], n = Math.ceil((z0 - z1) / 0.62), m = Math.ceil((x1 - x0 + 2) / 0.62), ibro = (z: number) => z < bro.z0 && z > bro.z1;
  for (let i = 0; i <= n; i++) zs.push(z0 + ((z1 - z0) * i) / n);
  for (const k of [bro.z0, bro.z1]) if (k < z0 && k > z1) zs.push(k + 0.01, k - 0.01);
  zs.sort((a, b) => b - a);
  return kvar(natet(zs.length, m + 1, (r, k) => {
    const x = x0 - 1 + ((x1 - x0 + 2) * k) / m, z = zs[r], kant = Math.max(0, x0 + 0.1 - x, x - x1 + 0.1);
    return [x, (ibro(z) ? -2.1 : -0.03 + 0.03 * B(x * 0.7, 3, z * 0.7)) + kant * 0.35, z];
  }));
}
/** Bergsryggen sedd utifrån: en hög klippa tvärs över öknen med munnen i mitten. Åt sidorna kommer den närmare, och längst ut sluttar den ner i sanden. */
export function klippan(v: Valv, bredd: number, hojd: number): G {
  const n = 64, m = 13, fram = v.z + v.d / 2, xs = Array.from({ length: n + 1 }, (_, k) => { const q = (k / n) * 2 - 1; return Math.sign(q) * bredd * (0.4 * Math.abs(q) + 0.6 * Math.abs(q) ** 2.2); });
  return natet(m + 1, n + 1, (r, k) => {
    const x = xs[k], y = (r / m) * hojd - 0.4, ut = klam((Math.abs(x) - 13.6) / 12), slut = klam((bredd - Math.abs(x)) / 13), topp = (hojd + 0.6 - 3.4 * B(x * 0.13, 1, 4) - 1.6 * B(x * 0.5, 2, 9)) * slut ** 0.75 - 0.6;
    // Varje lager sticker ut lite olika långt.
    const hylla = 0.7 * B(1, Math.floor(y * 0.75 + 1.4 * B(x * 0.12, 3, 3)), 6), h = klam((y - 2) / 3);
    return [x, Math.min(y, topp), fram - 0.1 - 0.25 * B(x * 0.5, y * 0.5, 2) - y * 0.05 + h * hylla * 1.3 + ut * ut * (3 - 2 * ut) * 7 + 0.8 * h * B(x * 0.28, y * 0.3, 8)];
  }, false, (r, k) => Math.abs((xs[k] + xs[k + 1]) / 2 - v.x) < 5.4 && ((r + 0.5) / m) * hojd < 6.6);
}
/** En droppsten: smal upptill, med tjocka ringar där vattnet har runnit. Hänger den i taket är den vänd upp och ner. */
export function droppsten(r: number, h: number, fro = 0, hanger = false): G {
  const n = 9, g = natet(n + 1, 15, (i, k) => {
    const f = i / n, a = (k / 14) * Math.PI * 2, rr = r * ((1 - f) ** 0.62 * 0.92 + 0.08) * (1 + 0.11 * Math.sin(f * 17 + fro)) * (0.88 + 0.24 * B(Math.sin(a) * 1.3 + fro, f * 3, Math.cos(a) * 1.3)) * (i === n ? 0.12 : 1);
    return [Math.sin(a) * rr, f * h, Math.cos(a) * rr];
  });
  return hanger ? g.rotateX(Math.PI) : g;
}
/** Ett rundat stycke berg, till stolpar och överliggare. Mitten ligger i botten. */
export function klump(b: number, h: number, d: number, fro = 0): G {
  const g = skev(new RoundedBoxGeometry(b, h, d, 3, Math.min(b, h, d) * 0.34), Math.min(b, h, d) * 0.12, fro);
  g.deleteAttribute('uv');
  return g.translate(0, h / 2, 0).setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
}
/** En sandhög som fyller en öppning: bred och trind, och lite ojämn. Höjden är 1, så att den går att sänka. */
export function hogform(b: number, d: number, fro = 0): G {
  const n = 22, m = 16;
  return natet(n + 1, m + 1, (r, k) => {
    const u = (r / n) * 2 - 1, w = (k / m) * 2 - 1, l = Math.min(1, Math.hypot(u * 0.94, w)), y = Math.max(0, 1 - l ** 2.6) ** 0.8;
    return [w * b * 0.5 * 1.16, y * (0.9 + 0.2 * B(w * 1.7 + fro, 2, u * 1.7)) - 0.03, u * d * 0.5 * 1.7];
  }, true);
}
/** Alla formerna i en: utan delade hörn och utan egna linjer, så att de går att slå ihop. */
export function berget(delar: G[]): G {
  const g = ihop(delar.map((q) => {
    const u = q.index ? q.toNonIndexed() : q;
    for (const namn of Object.keys(u.attributes)) if (!['position', 'normal', 'color'].includes(namn)) u.deleteAttribute(namn);
    return u;
  }));
  delar.length = 0;
  return g;
}
