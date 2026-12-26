import * as THREE from 'three';
import { INST } from '../installningar';
import { LAMPOR } from '../regler/landaren';
import { BENEN, FOTEN, LANDAREN, LANDFLAGGAN, START } from '../varldar/manen';
import { boll, cyl, dimma, farga, glsl, hud, ihop, kantad, kontur, malat, malatMaterial, pa, piller, prick, ror, sak, slump, svarv } from './former';
import { Uppstig, Visare } from './pilar';
import { Ring, tassmarke, VEMFARG } from './ringar';
import { Jamn, klam, MAN, mellan, mjuk, mot, skenet, tick, VITT, type Man, type P3 } from './rymdform';
import { Rep } from './slang';
import type { Gammalt } from './stoft';
import { Ljusringar } from './svavvy';
import { Handlingsknapp } from './symbol';
import { Tamp } from './tamp';

/**
 * Den gamla månlandaren, parabolen på sin mast, kabeln mellan dem, flaggan som står stel i sitt stag och den lilla satelliten.
 * Landaren har stått där länge: dammet ligger tjockt på allt som är platt. Fönstret och luckan är riktiga hål, så att Echo syns där inne.
 */
type G = THREE.BufferGeometry;
const { sin, cos, PI, abs, max, min, hypot, sqrt, floor } = Math, I = INST.rymd.landare;
export const KRAM = '#f3ecdd', KORALL = '#ee6b5b', GULD = '#efae38', STAL = '#8f93ad', MORK = '#4b4866';
const MINT = new THREE.Color('#8af0d2');
const V = () => new THREE.Vector3();
/** En plats runt landaren: riktningen, hur långt ut och hur högt. Och en som är flyttad åt sidan, åt höger sett utifrån. */
const kring = (v: number, ut: number, y: number, sida = 0): P3 => [sin(v) * ut + cos(v) * sida, y, cos(v) * ut - sin(v) * sida];
/** Vänder en form så att det som pekade uppåt pekar utåt från landaren. */
const utat = (g: G, v: number, ut: number, y: number, sida = 0) => pa(pa(g, 0, 0, 0, [PI / 2, 0, 0]), ...kring(v, ut, y, sida), [0, v, 0]);
/** Dammet lägger sig på allt som vetter uppåt. */
const DAMM = new THREE.Color('#a6a8c0');
function dammig(g: G, hur = 0.85): G {
  const { normal: n, color: c, position: p } = g.attributes, f = new THREE.Color();
  for (let i = 0; i < n.count; i++) f.fromBufferAttribute(c, i).lerp(DAMM, hur * mjuk((n.getY(i) - 0.35 + (slump(floor(p.getX(i) * 4), floor(p.getZ(i) * 4)) - 0.5) * 0.4) / 0.45)).toArray(c.array, i * 3);
  return g;
}

/** Fönstret och luckan: höjden på mitten och hur stora de är. */
const FONSTER = { y: 3.24, r: 0.8 }, LUCKA = { y: 3.02, r: 0.58 };
/** Kroppens radie på varje höjd. */
const PROFIL = new THREE.SplineCurve([[1.3, 2.28], [1.72, 2.36], [2.02, 2.7], [2.13, 3.25], [2.08, 3.82], [1.9, 4.35], [1.55, 4.82], [1.05, 5.12], [0.5, 5.26], [0, 5.28]].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(46);
const hal = (v: number, y: number, r: number) => `if(dot(vQ.xz,vec2(${sin(v).toFixed(4)},${cos(v).toFixed(4)}))>0.&&length(vec2(vQ.x*${cos(v).toFixed(4)}-vQ.z*${sin(v).toFixed(4)},vQ.y-${y.toFixed(3)}))<${r.toFixed(3)})discard;`;
/** Garaget i magen, bakom rampen. */
const PORT = { b: 0.72, ner: 1.1, upp: 2.2 };

function kroppen(damm: { value: number }) {
  const material = malatMaterial('landare', `${hal(LANDAREN.fonster, FONSTER.y, FONSTER.r + 0.03)}${hal(LANDAREN.stegen, LUCKA.y, LUCKA.r + 0.03)}
float rad=step(4.02,vQ.y),antal=mix(1.4324,1.1141,rad),k=(atan(vQ.x,vQ.z)+3.1416)*antal+rad*.37,skarv=min(min(fract(k),1.-fract(k))/antal*1.9,abs(vQ.y-4.02));
vec3 f=mix(${glsl('#e2d8c6')},${glsl('#fbf5e8')},h3(vec3(floor(k)+rad*11.,2.,5.))*.7+n3(vQ*1.7)*.4);
f=mix(f,${glsl(KORALL)}*(.88+.24*n3(vQ*5.)),smoothstep(.02,.0,abs(vQ.y-4.5)-.13)*smoothstep(.3,.42,n3(vQ*3.7)+.14));
f=mix(f,${glsl('#a39a9c')},smoothstep(.024,.008,skarv)*.75);
f=mix(f,${glsl('#c9bfb4')},smoothstep(.62,.8,n3(vec3(vQ.x*4.,vQ.y*.9,vQ.z*4.)))*.5*smoothstep(4.2,2.6,vQ.y));
f=mix(f,${glsl('#a6a8c0')},.9*damm*smoothstep(.32,.62,smoothstep(4.3,5.15,vQ.y)*.8+smoothstep(2.75,2.4,vQ.y)*.35+n3(vQ*2.3)*.42-.1));
diffuseColor.rgb=f;`, { huvud: 'uniform float damm;\n', uniformer: { damm } });
  return sak(svarv(PROFIL.map((p) => [p.x, p.y]), KRAM, 64), 0.055, material);
}
/** Magen är inslagen i guldfolie, skrynklig och glansig. */
function magen(damm: { value: number }) {
  const g = svarv(new THREE.SplineCurve([[0, 0.95], [1.5, 0.95], [2.05, 1.04], [2.32, 1.3], [2.36, 1.75], [2.26, 2.12], [1.98, 2.34], [1.2, 2.4]].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(26).map((p) => [p.x, p.y]), GULD, 72), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], a = Math.atan2(x, z), r = 1 + 0.018 * cos(a * 8) + 0.03 * (slump(floor(a * 9 + y * 3), floor(y * 5)) - 0.5); if (hypot(x, z) > 1.4) p.setXYZ(i, x * r, y, z * r); }
  const v = LANDAREN.ramp, material = malatMaterial('landarfolie', `if(dot(vQ.xz,vec2(${sin(v).toFixed(4)},${cos(v).toFixed(4)}))>0.&&max(abs(vQ.x*${cos(v).toFixed(4)}-vQ.z*${sin(v).toFixed(4)})-${(PORT.b - 0.18).toFixed(2)},abs(vQ.y-${((PORT.ner + PORT.upp) / 2).toFixed(3)})-${((PORT.upp - PORT.ner) / 2 - 0.18).toFixed(3)})<.18)discard;
vec3 q=vQ*vec3(3.3,4.,3.3)+(n3(vQ*2.)-.5)*.8,c0=floor(q-.5);float n1=9.,n2=9.,id=0.;
for(int i=0;i<8;i++){vec3 c=c0+vec3(i&1,(i>>1)&1,(i>>2)&1),o=c+.5+(vec3(h3(c),h3(c+7.3),h3(c+13.7))-.5)*.86;float e=dot(q-o,q-o);if(e<n1){n2=n1;n1=e;id=h3(c+3.1);}else if(e<n2)n2=e;}
float s=id*.72+.28*n3(vQ*5.),veck=smoothstep(.16,.02,sqrt(n2)-sqrt(n1));
vec3 f=mix(${glsl('#b06a1e')},${glsl('#e8a02f')},smoothstep(.12,.3,s));f=mix(f,${glsl('#ffca57')},smoothstep(.42,.56,s));f=mix(f,${glsl('#ffefb4')},smoothstep(.72,.8,s));f=mix(f,f*.72,veck*.6);
f=mix(f,${glsl('#a6a8c0')},.8*damm*smoothstep(2.12,2.32,vQ.y));
diffuseColor.rgb=f;totalEmissiveRadiance+=f*smoothstep(.7,.82,s)*.25;`, { huvud: 'uniform float damm;\n', uniformer: { damm } });
  g.setAttribute('kontur', g.attributes.normal);
  return sak(g, 0.055, material);
}
/** Rummet där inne: varma väggar med runda mätare, och garaget under golvet. */
function insidan(varm: { value: number }) {
  const v = LANDAREN.fonster, matare = [[-0.72, 3.3, 0.2], [-0.2, 3.56, 0.15], [0.3, 3.36, 0.25], [0.84, 3.62, 0.16], [0.86, 3.08, 0.17]].map(([x, y, r], i) => `f=matare(f,vec2(s,vQ.y)-vec2(${x.toFixed(2)},${y.toFixed(2)}),${r.toFixed(2)},${(i * 1.7).toFixed(1)});`).join('');
  const material = malatMaterial('landarinne', `if(vQ.y>2.44){${hal(LANDAREN.fonster, FONSTER.y, FONSTER.r + 0.05)}${hal(LANDAREN.stegen, LUCKA.y, LUCKA.r + 0.05)}}else ${hal(LANDAREN.ramp, 1.6, 1.1)}
float rum=step(2.43,vQ.y),s=vQ.x*${cos(v).toFixed(4)}-vQ.z*${sin(v).toFixed(4)};
vec3 f=mix(${glsl('#8a5f58')},${glsl('#e8b27a')},smoothstep(2.45,4.4,vQ.y+n3(vQ*2.)*.5));f=mix(f,f*.78,smoothstep(.05,.02,abs(fract(vQ.y*1.6)-.5)-.0)*.6);
if(dot(vQ.xz,vec2(${sin(v).toFixed(4)},${cos(v).toFixed(4)}))<0.){${matare}}
f=mix(${glsl('#2b2440')},f,rum);
diffuseColor.rgb=f;totalEmissiveRadiance+=f*rum*(.1+.8*varm);`, {
    huvud: `uniform float varm;
vec3 matare(vec3 f,vec2 p,float r,float n){float d=length(p);if(d>r*1.25)return f;vec3 g=mix(${glsl('#fff4d6')},${glsl('#5b4038')},smoothstep(r*.98,r*1.04,d));float a=-2.2+1.6*varm+.25*sin(tid*1.7+n);vec2 v=vec2(sin(a),cos(a));float l=clamp(dot(p,v),0.,r*.72);g=mix(g,${glsl(KORALL)},smoothstep(r*.14,r*.08,length(p-v*l)));return mix(g,g*.35,(1.-varm)*.5);}
`, uniformer: { varm },
  });
  material.side = THREE.DoubleSide;
  const golv = svarv([[0, 2.45], [2, 2.45]], KRAM, 40), m = new THREE.Mesh(ihop([svarv(PROFIL.map((p) => [max(0, p.x - 0.09), p.y - 0.04]), KRAM, 48), golv, svarv([[0, 1.02], [2.1, 1.08], [2.2, 1.7], [2.05, 2.3], [0, 2.34]], MORK, 32)]), material);
  return m;
}
/** En rund platta: bredd, höjd och tjocklek, med mycket runda hörn. */
function platta(b: number, h: number, t: number, f: string, rund = 5): G {
  const n = 44, rader = ([[0.001, 1], [0.5, 1], [0.92, 1], [1, 0.45], [1, -0.45], [0.92, -1], [0.5, -1], [0.001, -1]] as const).map(([s, ut]) => Array.from({ length: n }, (_, k): P3 => { const a = (k / n) * 2 * PI, c = cos(a), q = sin(a), e = 2 / rund; return [(Math.sign(c) * abs(c) ** e * b * s) / 2, (Math.sign(q) * abs(q) ** e * h * s) / 2, (ut * t) / 2]; }));
  return farga(hud(rader, true, false), f);
}

/** Allt runt kroppen: benen, stegen, verandan, kragarna, luckan, styrraketerna och antennen. */
function utanpa([ner, topp]: [P3, P3]): G[] {
  const alla: G[] = [], till = (g: G, k = 1) => alla.push(kantad(g, k)), { stegen: s, fonster: f } = LANDAREN;
  BENEN.forEach((v) => {
    till(ror([kring(v, 1.9, 2.02), kring(v, 2.7, 1.28), kring(v, FOTEN, 0.24)], 0.1, STAL, 14, 10));
    till(ror([kring(v, 1.95, 1.98), kring(v, 2.4, 1.6), kring(v, 2.82, 1.14)], 0.185, (x, y, z) => (slump(floor(y * 9), floor((x + z) * 7)) > 0.5 ? '#ffd069' : GULD), 14, 12));
    till(boll(0.2, STAL, 14).translate(...kring(v, 2.84, 1.1)));
    for (const q of [-1, 1]) till(ror([kring(v + q * 0.5, 2.2, 1.2), kring(v + q * 0.2, 2.6, 0.98), kring(v, 3.02, 0.84)], 0.062, STAL, 8, 7), 0.8);
    // Foten är en rund skål som har sjunkit ner lite i stoftet.
    till(dammig(pa(svarv([[0, -0.08], [0.34, -0.06], [0.58, 0.05], [0.66, 0.2], [0.61, 0.25], [0.36, 0.15], [0, 0.13]], GULD, 26), ...kring(v, FOTEN, 0))));
    till(boll(0.17, STAL, 12).translate(...kring(v, FOTEN, 0.22)));
  });
  // Den branta stegen från det främre benets fot upp till verandan. Pinnarna sitter så tätt att en liten tass alltid når nästa.
  const langs = (f: number, in_ = 0): P3 => [ner[0] + (topp[0] - ner[0]) * f - sin(s) * in_, ner[1] + (topp[1] - ner[1]) * f, ner[2] + (topp[2] - ner[2]) * f - cos(s) * in_], sidled = (p: P3, q: number): P3 => [p[0] + cos(s) * q, p[1], p[2] - sin(s) * q];
  for (const q of [-0.46, 0.46]) till(ror([sidled(langs(-0.02, 0.06), q), sidled(langs(0.5, 0.06), q), sidled(langs(1, 0.06), q), kring(s, 2.84, 2.53, q), kring(s, 2.7, 2.44, q)], 0.055, STAL, 20, 8), 0.8);
  for (let k = 0; k < 7; k++) till(dammig(pa(piller(0.05, 0.86, KRAM), ...langs(0.1 + k * 0.133, 0.06), [0, s, PI / 2]), 0.5));
  till(dammig(pa(cyl(0.66, 0.62, 0.1, KRAM, 30), ...kring(s, 2.36, 2.4), [0, s, 0], [1.12, 1, 0.82]), 0.6));
  for (const q of [-1, 1]) till(ror([kring(s, 2.18, 2.42, q * 0.68), kring(s, 2.24, 2.94, q * 0.72), kring(s, 2.62, 3, q * 0.7), kring(s, 2.78, 2.42, q * 0.5)], 0.04, KORALL, 16, 7), 0.7);
  // Kragen runt fönstret och bågen med fem lampor över det.
  const krage = (r: number, t: number, h: number, farg: string) => svarv([[r + t, 0], [r + t * 0.95, h * 0.72], [r + t * 0.65, h], [r + t * 0.25, h], [r, h * 0.75], [r, 0]], farg, 44);
  till(utat(krage(FONSTER.r, 0.17, 0.44, KORALL), f, 1.78, FONSTER.y));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI + 0.2; alla.push(kantad(utat(boll(0.035, '#ffd9c2', 8), f, 2.215, FONSTER.y + cos(a) * (FONSTER.r + 0.085), sin(a) * (FONSTER.r + 0.085)), 0)); }
  till(ror([-1.55, -1.36, -0.9, -0.45, 0, 0.45, 0.9, 1.36, 1.55].map((a) => kring(f, abs(a) > 1.5 ? 1.66 : 2.0, FONSTER.y + cos(a) * BAGE, sin(a) * BAGE)), 0.06, STAL, 40, 8), 0.8);
  // Luckan står öppen: en rund dörr på sitt gångjärn, med ratten utåt.
  till(utat(krage(LUCKA.r, 0.13, 0.3, GULD), s, 1.9, LUCKA.y));
  const dorr = ihop([kantad(svarv([[0, -0.05], [0.5, -0.05], [0.62, 0], [0.6, 0.07], [0.42, 0.13], [0, 0.15]], KRAM, 34)), kantad(farga(new THREE.TorusGeometry(0.22, 0.032, 8, 24).rotateX(PI / 2).translate(0, 0.25, 0), KORALL), 0.6), kantad(cyl(0.05, 0.07, 0.14, STAL, 10).translate(0, 0.19, 0), 0.5), kantad(farga(new THREE.TorusGeometry(0.4, 0.035, 8, 34).rotateX(PI / 2).translate(0, -0.05, 0), GULD), 0.6), kantad(pa(piller(0.035, 0.34, STAL), 0, -0.1, 0, [0, 0, PI / 2]), 0.7)]), gang = 0.72, oppen = -2.62;
  // Vinkeln räknas från stängd, utåt.
  alla.push(utat(pa(pa(dorr, -gang, 0, 0), 0, 0, 0, [0, 0, oppen]), s, 2.16, LUCKA.y, gang));
  till(utat(piller(0.06, 0.5, STAL).rotateX(PI / 2), s, 2.12, LUCKA.y, gang), 0.7);
  // Styrraketerna: fyra små trattar åt var sitt håll.
  for (const v of [f - 1.42, f + 2.05, f + 3.5]) {
    till(utat(piller(0.07, 0.4, STAL), v, 2.2, 3.62), 0.8);
    till(boll(0.15, KRAM, 14).translate(...kring(v, 2.5, 3.62)));
    for (let k = 0; k < 4; k++) { const [a, b] = [[0, 1], [0, -1], [1, 0], [-1, 0]][k], tratt = pa(cyl(0.13, 0.05, 0.2, MORK, 14), 0, 0, 0, [0, 0, a ? (-a * PI) / 2 : b > 0 ? 0 : PI]); till(pa(tratt, ...kring(v, 2.5, 3.62 + b * 0.22, a * 0.22), [0, v, 0]), 0.8); }
  }
  // Tankarna som buktar ut på sidorna.
  for (const [v, r] of [[f - 1.55, 0.74], [f + 2.75, 0.82]]) till(dammig(boll(r, (_x, y) => (abs(y) < 0.07 ? KORALL : '#ddd3c2'), 26).translate(...kring(v, 1.72, 2.98)), 0.7));
  // Dockningsringen på taket och en antenn som har blivit lite sned.
  till(dammig(svarv([[0.66, 5.02], [0.7, 5.26], [0.62, 5.42], [0.5, 5.42], [0.46, 5.24], [0, 5.2]], STAL, 30)));
  till(ror([[-0.85, 4.95, 0.1], [-0.92, 5.6, 0.08], [-1.02, 6.2, 0.06], [-1.25, 6.75, 0.02]], 0.045, STAL, 16, 8), 0.8);
  till(cyl(0.12, 0.17, 0.2, KORALL, 14).translate(-0.85, 5.02, 0.1));
  // Motorn hänger under magen.
  till(svarv([[0.62, 0.4], [0.5, 0.62], [0.36, 0.82], [0.3, 1.02]], MORK, 26));
  // Karmen runt garaget.
  const v = LANDAREN.ramp, karm: P3[] = [];
  for (let i = 0; i <= 28; i++) { const a = (i / 28) * 2 * PI, c = cos(a), q = sin(a); karm.push(kring(v, sqrt(2.4 ** 2 - (abs(c) ** 0.45 * PORT.b) ** 2) + 0.02, (PORT.ner + PORT.upp) / 2 + (Math.sign(q) * abs(q) ** 0.45 * (PORT.upp - PORT.ner)) / 2, Math.sign(c) * abs(c) ** 0.45 * PORT.b)); }
  till(ror(karm, 0.07, KORALL, 60, 8), 0.8);
  return alla;
}
/** Så långt från fönstrets mitt sitter lamporna. */
const BAGE = 1.16;
const lampplats = (k: number): P3 => kring(LANDAREN.fonster, 2.12, FONSTER.y + cos((k - 2) * 0.5) * BAGE, sin((k - 2) * 0.5) * BAGE);

/** Rampen: en bred planka med ribbor som tassar och hjul får fäste på. Den fälls ner runt sin nederkant. */
const RAMP = { l: 2.9, y: 1.02, ut: 2.42 };
function rampform(): G {
  return ihop([kantad(dammig(platta(1.62, RAMP.l, 0.1, KRAM, 7).translate(0, RAMP.l / 2, 0), 0.2)), ...Array.from({ length: 9 }, (_, i) => kantad(pa(piller(0.035, 1.24, KORALL), 0, 0.3 + i * 0.29, -0.06, [0, 0, PI / 2]), 0.6)), kantad(pa(piller(0.09, 1.5, STAL), 0, 0, 0, [0, 0, PI / 2]), 0.8)]);
}

// ---------- Parabolen ----------
const TALLRIK = { y: 3.02, r: 1.38 };
function mastform(): G {
  const ben = [0.5, 2.6, 4.7].flatMap((a) => [kantad(ror([[0, 1.15, 0], [sin(a) * 0.5, 0.62, cos(a) * 0.5], [sin(a) * 0.95, 0.1, cos(a) * 0.95]], 0.075, STAL, 12, 8), 0.8), kantad(dammig(pa(boll(0.24, KORALL, 16), sin(a) * 0.95, 0.06, cos(a) * 0.95, [0, 0, 0], [1.1, 0.5, 1.1])))]);
  return ihop([...ben, kantad(svarv([[0.3, 0.02], [0.28, 0.24], [0.17, 0.4], [0.15, 1.7], [0.24, 1.78], [0.24, 1.9], [0, 1.9]], KRAM, 24))]);
}
/** Kragen som vrider sig, med armen som Kåda håller i. */
function vridform(arm: number): G {
  const kuggar = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * PI; return kantad(pa(piller(0.055, 0.1, GULD), sin(a) * 0.46, 2.02, cos(a) * 0.46), 0.6); });
  const arma: P3[] = [[0, 2.1, 0.1], [0, 2.02, 0.62], [0, 1.46, 1.24], [0, 0.82, arm - 0.5], [0, 0.7, arm + 0.12]];
  return ihop([
    kantad(cyl(0.44, 0.44, 0.16, '#d98a1c', 28).translate(0, 2.02, 0)), ...kuggar, kantad(cyl(0.16, 0.2, 0.62, KRAM, 20).translate(0, 2.36, 0)),
    ...[-1, 1].map((q) => kantad(ror([[0, 2.56, 0], [q * 0.3, 2.66, 0], [q * 0.36, TALLRIK.y, 0]], 0.07, STAL, 12, 8), 0.8)), kantad(pa(piller(0.075, 0.78, STAL), 0, TALLRIK.y, 0, [0, 0, PI / 2]), 0.8),
    kantad(ror(arma, 0.085, STAL, 26, 10)), kantad(boll(0.17, MAN.vit, 16).translate(0, 0.7, arm + 0.2)),
    // Bandet med prickar, där repet är knutet.
    kantad(pa(cyl(0.125, 0.125, 0.36, VEMFARG.klibb, 18), 0, 0.735, arm - 0.14, [PI / 2 + 0.17, 0, 0]), 0.8),
    ...[-1, 0, 1].flatMap((k) => [0, 1, 2, 3, 4].map((i) => { const a = i * 1.2566 + k, n = new THREE.Vector3(sin(a), cos(a), 0); return kantad(prick(n.clone().multiplyScalar(0.125).add(new THREE.Vector3(0, 0.735 - k * 0.02, arm - 0.14 + k * 0.11)), n, 0.032, MAN.vit), 0); })),
  ]);
}
/** Själva skålen. Den öppnar sig rakt ut från mitten, åt −z. */
function skalform(): G {
  const R = TALLRIK.r, skal = svarv([[0, -0.1], [0.5, -0.04], [0.98, 0.16], [R * 0.97, 0.47], [R, 0.55], [R * 0.96, 0.57], [0.95, 0.26], [0.5, 0.07], [0, 0.02]], (x, y, z) => { const r = hypot(x, z); return y > 0.03 + r * r * 0.2 && r < R * 0.96 ? (abs(r - 0.92) < 0.1 ? KORALL : KRAM) : r > R * 0.95 ? KORALL : abs(r - 0.72) < 0.07 ? KORALL : '#dcdbe6'; }, 48), ribbor = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * PI + 0.2; return kantad(ror([[sin(a) * 0.2, -0.12, cos(a) * 0.2], [sin(a) * 0.7, 0, cos(a) * 0.7], [sin(a) * 1.22, 0.32, cos(a) * 1.22]], 0.035, STAL, 10, 6), 0.6); });
  const stag = [0.4, 2.5, 4.6].map((a) => kantad(ror([[sin(a) * 0.9, 0.24, cos(a) * 0.9], [sin(a) * 0.5, 0.78, cos(a) * 0.5], [0, 1.16, 0]], 0.032, STAL, 10, 6), 0.7));
  return pa(ihop([kantad(skal), ...ribbor, ...stag, kantad(svarv([[0, 0.98], [0.13, 1], [0.17, 1.14], [0.1, 1.28], [0, 1.3]], GULD, 18)), kantad(cyl(0.3, 0.24, 0.26, MORK, 20).translate(0, -0.16, 0))]), 0, 0, 0, [-PI / 2, 0, 0]);
}
/** En liten rund satellit med två blad av solceller och ett öga på antennen. */
function satellitform(): G {
  const blad = [-1, 1].flatMap((q) => [kantad(pa(platta(1.05, 0.62, 0.05, '#3f74d6', 3.4), q * 1.12, 0, 0)), ...[-1, 0, 1].map((k) => kantad(pa(piller(0.016, 0.46, '#bcd6ff'), q * 1.12 + k * 0.27, 0, 0.035), 0)), kantad(pa(piller(0.016, 0.9, '#bcd6ff'), q * 1.12, 0, 0.035, [0, 0, PI / 2]), 0), kantad(pa(piller(0.05, 0.3, STAL), q * 0.5, 0, 0, [0, 0, PI / 2]), 0.7)]);
  return ihop([kantad(boll(0.44, (_x, y) => (abs(y + 0.02) < 0.09 ? KORALL : KRAM), 24)), ...blad, kantad(ror([[0.1, 0.36, 0], [0.16, 0.66, 0], [0.3, 0.9, 0]], 0.03, STAL, 10, 6), 0.7), kantad(pa(svarv([[0, -0.02], [0.16, 0.05], [0.24, 0.16], [0.2, 0.17], [0, 0.06]], KRAM, 18), 0, -0.4, 0.12, [2.6, 0, 0]), 0.8)]);
}

/** Flaggan är styv: ett stag håller den utsträckt, och vecken har stelnat. Mönstret är en sol över vågor. */
function flaggform() {
  const B = 1.7, H = 1.08, duk = new THREE.PlaneGeometry(B, H, 26, 12), p = duk.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + B / 2, y = p.getY(i); p.setXYZ(i, -x, y - 0.03 * sin(x * 5.2) * (0.5 - y), 0.07 * sin(x * 4.4 + y * 1.3) * min(1, x * 3) + 0.05 * sin(x * 9 - y * 2.6) * (0.55 - y)); }
  duk.computeVertexNormals();
  const material = malatMaterial('landarflagga', `vec2 p=vec2(-vQ.x-.85,vQ.y);float r=length(p-vec2(-.05,.1)),a=atan(p.x+.05,p.y-.1);
vec3 f=${glsl('#ffd2a6')};f=mix(f,${glsl('#fff3d8')},step(.5,fract(a*1.9099))*step(r,.9));
f=mix(f,${glsl(KORALL)},smoothstep(.29,.275,r));f=mix(f,${glsl('#ffb347')},smoothstep(.17,.155,r));
float v=p.y+.24+.055*sin(p.x*9.);f=mix(f,${glsl('#4fbfb0')},smoothstep(.01,-.01,v));f=mix(f,${glsl('#2c7f95')},smoothstep(.01,-.01,v+.15+.03*sin(p.x*9.+1.4)));
f=mix(f,${glsl('#a6a8c0')},.5*smoothstep(.45,.75,n3(vQ*3.)+smoothstep(.3,.55,vQ.y)*.3));diffuseColor.rgb=f;`);
  material.side = THREE.DoubleSide;
  const g = farga(duk, KRAM), rot = new THREE.Group(), tyg = new THREE.Mesh(g, material);
  tyg.castShadow = true;
  tyg.position.y = 2.72;
  // En smal ram runt tyget ger samma linje som allt annat har.
  const kant: P3[] = [], hojd = (x: number, y: number): P3 => [-x, 2.72 + y - 0.03 * sin(x * 5.2) * (0.5 - y), 0.07 * sin(x * 4.4 + y * 1.3) * min(1, x * 3) + 0.05 * sin(x * 9 - y * 2.6) * (0.55 - y)];
  for (let i = 0; i <= 20; i++) kant.push(hojd((i / 20) * B, -H / 2));
  for (let i = 1; i <= 10; i++) kant.push(hojd(B, -H / 2 + (i / 10) * H));
  rot.add(tyg, sak(ihop([kantad(ror([[0, -0.3, 0], [0.01, 1.6, 0], [-0.02, 3.36, 0]], 0.045, STAL, 20, 8), 0.8), kantad(ror([[0.05, 3.28, 0], [-B / 2, 3.29, 0.02], [-B - 0.08, 3.27, 0.02]], 0.032, STAL, 16, 7), 0.8), kantad(boll(0.09, GULD, 14).translate(-0.02, 3.4, 0)), kantad(ror(kant, 0.012, '#3a2a3a', 60, 5), 0)]), 0.045));
  return rot;
}
/** Spåren efter den som var här för länge sedan: långa kliv från raketens plats, ett skutt över kratern och fram till stegen. Sedan till flaggan, och till parabolen. */
export function stovelspar(mark: { yta(x: number, z: number): number | null }): Gammalt[] {
  const alla: Gammalt[] = [], { x: lx, z: lz, stegen: s, mast: [mx, mz] } = LANDAREN, fot: [number, number] = [lx + sin(s) * 4.5, lz + cos(s) * 4.5];
  const ga = (punkter: [number, number][], kliv: number) => {
    const k = new THREE.CatmullRomCurve3(punkter.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.round(k.getLength() / kliv);
    for (let i = 0; i <= n; i++) { const p = k.getPointAt(i / n), t = k.getTangentAt(i / n), q = i % 2 ? 1 : -1; alla.push([p.x - t.z * 0.2 * q, p.z + t.x * 0.2 * q, Math.atan2(t.x, t.z), 0.36, q]); }
  };
  const [fram, bak] = [START - 13, START - 17.4];
  ga([[4.6, START + 1.6], [3.4, START - 3.4], [1.2, START - 8.4], [1.7, fram + 0.75]], 1.02);
  // Båda fötterna bredvid varandra i avstampet och i landningen.
  for (const [z, v] of [[fram + 0.55, 0.06], [bak - 0.75, -0.05]]) for (const q of [-1, 1]) alla.push([1.75 + q * 0.27, z, PI + v * q, 0.36, q]);
  ga([[1.9, bak - 1.7], [3.2, bak - 5.4], [6.6, bak - 9.6], fot], 1.02);
  ga([[fot[0] + 0.7, fot[1] - 0.3], [LANDFLAGGAN.x + 0.2, LANDFLAGGAN.z + 1.5], [LANDFLAGGAN.x + 0.1, LANDFLAGGAN.z + 0.7]], 0.8);
  ga([[fot[0] - 0.9, fot[1] + 0.5], [lx - 1.6, lz + 5.3], [mx + 3.4, mz + 3.2], [mx + 1.2, mz + 1.5]], 0.98);
  return alla.filter(([x, z]) => mark.yta(x, z) !== null);
}

export function landaren(m: Man) {
  const { vy, r, gnistor, stoft, mark } = m, l = r.landaren, { d } = l, inne = l.lage === 'klar' || l.lage === 'vaknar';
  const damm = { value: inne ? 0.5 : 1 }, varm = { value: inne ? 1 : 0 }, puls = { value: 0 }, lyser = { value: inne ? 1 : 0 };
  const g = new THREE.Group(), jamn = new Jamn(r, () => [l.a, l.mal]);
  g.add(kroppen(damm), magen(damm), insidan(varm), sak(ihop(utanpa(d.pinnar)), 0.05));
  // Glaset: bara några sneda strimmor av ljus.
  const glas = new THREE.Mesh(new THREE.CircleGeometry(FONSTER.r, 40), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { dn: dimma.nara, dl: dimma.langt }, vertexShader: 'varying vec2 vU;varying float vD;void main(){vU=uv*2.-1.;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `uniform float dn,dl;varying vec2 vU;varying float vD;void main(){float r=length(vU),s=vU.x*.8-vU.y*.6,a=.1+.3*smoothstep(.72,1.,r)+.34*(smoothstep(.1,.13,s)-smoothstep(.3,.33,s))+.24*(smoothstep(.38,.41,s)-smoothstep(.46,.49,s));gl_FragColor=vec4(${glsl('#dff1ff')},a*(1.-smoothstep(.97,1.,r))*(1.-smoothstep(dn,dl,vD)));
#include <colorspace_fragment>
}`,
  }));
  glas.position.set(...kring(LANDAREN.fonster, 2.08, FONSTER.y));
  glas.rotation.y = LANDAREN.fonster;
  glas.renderOrder = 3;
  // Lamporna över fönstret, och åtta till runt magen som tänds när den vaknar.
  const N = LAMPOR + 9, glob = new THREE.Color(), lampor = new THREE.InstancedMesh(farga(new THREE.SphereGeometry(1, 20, 14), (x, y, z) => glob.setScalar(0.62 + 0.38 * mjuk((y - x * 0.5 + z * 0.4 + 0.75) / 1.1) + (hypot(x + 0.34, y - 0.52, z - 0.76) < 0.24 ? 0.6 : 0))), new THREE.MeshBasicMaterial({ vertexColors: true }), N), M = new THREE.Matrix4(), c = new THREE.Color(), SLACKT = new THREE.Color('#6b6886');
  const platser = Array.from({ length: N }, (_, k): P3 => (k < LAMPOR ? lampplats(k) : kring(LANDAREN.ramp + 0.62 + ((k - LAMPOR) / 8) * (2 * PI - 1.24), 2.06, 2.36)));
  platser.forEach((p, k) => lampor.setMatrixAt(k, M.makeScale(...((k < LAMPOR ? [0.19, 0.19, 0.19] : [0.09, 0.09, 0.09]) as P3)).setPosition(...p)));
  for (let k = 0; k < N; k++) lampor.setColorAt(k, SLACKT);
  lampor.frustumCulled = false;
  const hylsor = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), kontur(0.05), N);
  platser.forEach((p, k) => hylsor.setMatrixAt(k, M.makeScale(...((k < LAMPOR ? [0.19, 0.19, 0.19] : [0.09, 0.09, 0.09]) as P3)).setPosition(...p)));
  hylsor.frustumCulled = false;
  const ramp = new THREE.Group();
  ramp.add(sak(rampform(), 0.05));
  ramp.position.set(...kring(LANDAREN.ramp, RAMP.ut, RAMP.y));
  ramp.rotation.order = 'YXZ';
  ramp.rotation.y = LANDAREN.ramp;
  const NERE = PI / 2 + Math.asin((RAMP.y - 0.07) / RAMP.l);
  g.add(glas, lampor, hylsor, ramp);
  vy.lagg(g, d.x, 0, d.z);
  vy.lagg(flaggform(), LANDFLAGGAN.x, mark.under(LANDFLAGGAN.x, LANDFLAGGAN.z), LANDFLAGGAN.z).rotation.y = -0.25;

  // Parabolen. Kabeln går längs marken från mastens fot in under landarens mage.
  const [mx, mz] = d.mast, mast = new THREE.Group(), vrid = new THREE.Group(), tallrik = new THREE.Group();
  mast.add(sak(mastform(), 0.05), vrid);
  tallrik.add(sak(skalform(), 0.05));
  tallrik.position.y = TALLRIK.y;
  vrid.add(sak(vridform(d.arm), 0.05), tallrik);
  vy.lagg(mast, mx, mark.under(mx, mz), mz);
  const VAG: [number, number][] = [[mx + 0.12, mz + 0.05], [mx + 1.1, mz + 0.7], [mx + 2.9, mz + 2.3], [mx + 5, mz + 2.5], [d.x - 2.9, d.z + 1.1], [d.x - 1.5, d.z + 1.2], [d.x - 0.7, d.z + 0.9]];
  const kabel = sak(ihop([kantad(ror([[VAG[0][0], 0.34, VAG[0][1]], ...VAG.slice(1, -1).map(([x, z]): P3 => [x, mark.under(x, z) + 0.035, z]), [VAG[6][0], 0.2, VAG[6][1]], [VAG[6][0] + 0.1, 1.1, VAG[6][1]]], 0.095, MORK, 90, 9), 0.8)]), 0.045, malatMaterial('landarkabel', `float s=vQ.x-(${mx.toFixed(2)}),gang=exp(-pow((s-puls)*1.5,2.));
diffuseColor.rgb=mix(mix(${glsl('#4b4866')},${glsl('#6c6990')},smoothstep(.4,.6,sin(s*13.)*.5+.5)),${glsl('#a6a8c0')},smoothstep(.55,.8,n3(vQ*2.6))*.7);
vec3 ljus=${glsl('#8af0d2')};diffuseColor.rgb=mix(diffuseColor.rgb,ljus,clamp(gang*1.2+lyser*.55,0.,1.));totalEmissiveRadiance+=ljus*(gang*.9+lyser*.35);`, { huvud: 'uniform float puls,lyser;\n', uniformer: { puls, lyser } }));
  vy.rot.add(kabel);
  // Vågorna ut från parabolen, satelliten och glansen runt jorden.
  let sander = 0;
  const vagor = new Ljusringar(6, ['#2fa58c', '#8af0d2', '#f4fffb']), satellit = new THREE.Group(), glans = skenet('#8af0d2', 3.4, 0), glansu = (glans.material as THREE.ShaderMaterial).uniforms.styrka, jordglans = new Ljusringar(3, ['#2fa58c', '#8af0d2', '#f4fffb']);
  satellit.add(sak(satellitform(), 0.06), glans);
  satellit.scale.setScalar(1.35);
  vy.rot.add(vagor.m, satellit);
  vy.fjarran.add(jordglans.m);

  // Tecknen: stegen för Echo, armen för Kåda och knappen när alla lampor lyser.
  const stegen = new Uppstig(vy.rot, 'skall'), knapp = new Handlingsknapp('skall', 1.1, 60), hall = new Ring(0.95, 'klibb', 'hall'), tass = new THREE.Mesh(tassmarke('klibb', 1.5), malat), pil = new Visare('klibb');
  tass.receiveShadow = true;
  // Den som börjar längre fram har inget här att göra.
  tass.visible = hall.g.visible = false;
  vy.rot.add(knapp.g, hall.g, tass, pil.g);
  // Repet i armens ände, som Kåda tar i munnen. Änden följer med på marken när armen svänger.
  const vila: [number, number, number] = [0, 0, 0], armen = V(), tampen = new Tamp(vy, 'klibb', vila), anden = (a = l.a) => { const [x, z] = l.pa(d.arm + I.rep[0], a); vila[0] = x; vila[1] = mark.under(x, z); vila[2] = z; };
  anden();
  // Snöret från taket innanför fönstret, med en knopp som Echo biter i.
  const [nx, ny, nz] = d.snore, snore = new Rep(0.026, 9), tak = new THREE.Vector3(d.x + nx * 0.82, 4.3, d.z + nz * 0.82), hanger = new THREE.Vector3(d.x + nx, ny, d.z + nz), nu = hanger.clone();
  const knopp = sak(ihop([kantad(boll(0.115, VEMFARG.skall, 18)), ...Array.from({ length: 6 }, (_, i) => { const n = new THREE.Vector3(sin(i * 1.05), i % 2 ? 0.4 : -0.4, cos(i * 1.05)).normalize(); return kantad(prick(n.clone().multiplyScalar(0.115), n, 0.028, '#fff6e2'), 0); })]), 0.03);
  vy.rot.add(snore.g, knopp);
  const [fx, , fz] = kring(LANDAREN.fonster, 1, 0), p = V(), ut = V();
  let lut = l.lage === 'sover' ? -0.5 : 0.2, tand = Array<number>(N).fill(0), fall = inne ? 1 : 0, uppe = 0, tryckt = 9, visad = 0, trog = l.a;
  m.efter.push(({ hundar }, t, dt) => {
    const h = r.v.hundar, e = h[r.echo], k = h[r.kada], langt = min(...h.map((q) => abs(q.z - d.z))), { lage } = l;
    if (langt > 75) return void ((satellit.visible = false), knapp.rita(t, dt, false), pil.rita(t, dt, false));
    const [a, mal] = jamn.lage(vy.andel), vaken = lage === 'vaknar' || lage === 'klar', inuti = e.ombord === d.id, vid = e.ombord === d.id && !l.kliver;
    // Skålen hänger och sover tills Echo är inne.
    trog = mot(trog, a, dt, 26);
    vrid.rotation.y = -trog;
    lut = mot(lut, lage === 'sover' ? (l.halls ? -0.3 : -0.5) : 0.13 + (l.hittat && !vaken ? 0.14 : 0) + 0.02 * sin(t * 0.9), dt, 2.4);
    tallrik.rotation.x = lut;
    // Lamporna: en för varje steg närmare, och alla i takt när signalen har gått fram.
    const klang = l.ping < I.paus && l.hittat > 0;
    for (let n = 0; n < N; n++) {
      const uppe_ = n < LAMPOR, vill = vaken ? (lage === 'vaknar' ? 0.55 + 0.45 * sin(l.t * 5.2 - (uppe_ ? 0 : n) * 0.8) : 0.72 + 0.1 * sin(t * 1.6 + n)) : !uppe_ ? 0 : klang ? klam(1.4 - abs((l.ping * 3.2) % 4 - abs(n - 2) * 0.8)) : n < l.lampor ? 1 : 0;
      tand[n] = mot(tand[n], vill, dt, 16);
      const alla = l.lampor === LAMPOR || klang || vaken;
      lampor.setColorAt(n, c.copy(SLACKT).lerp(alla ? MINT : LAMPLJUS, tand[n]).multiplyScalar(1 + tand[n] * 0.35));
      const q = platser[n];
      if (tand[n] > 0.05) gnistor.lagg(d.x + q[0] * 1.03, q[1], d.z + q[2] * 1.03, uppe_ ? 1.5 : 0.55, alla ? MINT : LAMPLJUS, tand[n] * 0.6);
    }
    lampor.instanceColor!.needsUpdate = true;
    // Ljuset där inne växer med lamporna. När den vaknar blinkar det mjukt två gånger.
    varm.value = mot(varm.value, vaken ? (lage === 'vaknar' && l.t < 2.2 ? 0.62 + 0.38 * cos(l.t * 5.7) : 1) : inuti ? 0.42 + l.lampor * 0.06 + (klang ? 0.3 : 0) : lage === 'soker' ? 0.3 : 0.04, dt, 7);
    damm.value = mot(damm.value, vaken && (lage === 'klar' || l.t > 0.4) ? 0.45 : 1, dt, 2.2);
    if (inuti || vaken) m.lampa.vid([d.x + fx * 0.7, 3.75, d.z + fz * 0.7], inuti ? 0.3 + varm.value * 0.3 : 0.24);
    // Kabeln: en ljuspuls ut till parabolen för varje tänd lampa, och en rejäl tillbaka när det är rätt.
    const lang = d.x - mx;
    lyser.value = mot(lyser.value, vaken ? 0.75 : l.lampor / LAMPOR * 0.5, dt, 6);
    puls.value = lage === 'sover' ? -9 : klang ? lang * klam(l.ping / 0.8) : lang * (1 - ((t * 0.55) % 1.4));
    // Vågorna visar åt vilket håll den pekar. Ju fler lampor, desto tydligare.
    // När landaren är vaken har den fått svar, och då tonar de ut.
    sander = mot(sander, lage === 'soker' && inuti ? 1 : 0, dt, vaken ? 0.7 : 9);
    if (sander > 0.02) {
      ut.set(sin(trog) * cos(lut), sin(lut), -cos(trog) * cos(lut));
      const tat = sander * (vaken ? 0.5 : klang ? 0.95 : 0.24 + l.lampor * 0.13);
      for (let i = 0; i < 6; i++) { const f = (t * (klang ? 0.8 : 0.42) + i / 6) % 1; p.set(mx, TALLRIK.y, mz).addScaledVector(ut, 1.3 + f * 11); vagor.lagg(p, ut, 0.3 + f * 1.5, tat * (1 - f) * min(1, f * 9)); }
    }
    vagor.klart();
    // Den första signalen går till jorden: mjuka ringar runt den tills den har svarat.
    if ((lage === 'sover' || lage === 'soker') && l.hittat === 0 && langt < 14) for (let i = 0; i < 3; i++) { const f = (t * 0.3 + i / 3) % 1; p.set(-54, 12.5, -150); jordglans.lagg(p, FRAM, 9.6 + f * 4.5, (1 - f) * min(1, f * 6) * (inuti ? 0.85 : 0.4)); }
    jordglans.klart();
    // Satelliten stiger upp bakom bergen efter första svaret, och när landaren vaknar far den vidare.
    uppe = mot(uppe, l.hittat > 0 && !vaken ? 1 : 0, dt, 1.5);
    satellit.visible = uppe > 0.02 || (lage === 'vaknar' && visad > 0.02);
    if (satellit.visible) {
      visad = mot(visad, uppe > 0.02 ? mal : visad, dt, 5);
      const bort = lage === 'vaknar' ? l.t : 0, R = 19 + bort * bort * 2, forr = satellit.position.x;
      satellit.position.set(mx + sin(visad) * R, mellan(-3, 8.4, vaken ? 1 : uppe) + 0.35 * sin(t * 1.3) + bort * bort * 1.6, mz - cos(visad) * R);
      satellit.rotation.set(0.15 + 0.1 * sin(t * 0.7), 0.25 * sin(t * 0.5), klam((forr - satellit.position.x) / max(dt, 0.004) / 22, -0.5, 0.5));
      satellit.scale.setScalar(1.35 * (vaken ? klam(1.6 - l.t * 0.5) : 1));
      const traff = l.lampor === LAMPOR;
      glansu.value = mot(glansu.value, traff ? 0.75 : 0.28, dt, 9);
      if (tick(t, dt) && floor(t * 60) % 3 === 0) gnistor.skicka([satellit.position.x, satellit.position.y, satellit.position.z], [0, -0.2, 0], 0.3, traff ? MINT : VITT, 1.5);
      gnistor.lagg(satellit.position.x + 0.4, satellit.position.y + 1.2, satellit.position.z, 0.9, MINT, 0.45 + 0.45 * sin(t * 6));
    }
    // Rampen faller med en studs, och dammet yr.
    const forr = fall, tid = lage === 'klar' ? 9 : lage === 'vaknar' ? l.t - I.ramp : -1;
    fall = tid < 0 ? 0 : tid < I.fall ? (tid / I.fall) ** 2.4 : 1 - 0.09 * abs(sin((tid - I.fall) * 9)) * Math.exp(-(tid - I.fall) * 5);
    ramp.rotation.x = mellan(-0.02, NERE, fall);
    if (forr < 0.97 && fall >= 0.97 && lage === 'vaknar' && tid < 0.9) { const [x, , z] = kring(LANDAREN.ramp, RAMP.ut + RAMP.l * 0.94, 0); stoft.krans(d.x + x, 0, d.z + z, 14, 0.7, 2.4, 0.4, 1.4); }
    if (lage === 'vaknar' && l.t < 1.4 && tick(t, dt) && floor(t * 60) % 3 === 0) { const n = floor(t * 60), v = slump(n, 1) * 2 * PI; stoft.puff(p.set(d.x + sin(v) * 1.5, 4.6 + slump(n, 2) * 0.6, d.z + cos(v) * 1.5), [sin(v) * 1.3, 0.1, cos(v) * 1.3], 0.26, 1.1, '#b9bbd0'); }
    if (inuti) {
      // Han står vid fönstret och tittar efter det de söker.
      const q = hundar[r.echo];
      q.ring.g.visible = q.m.visible = false;
    }
    // Biter Echo i snöret följer knoppen med i munnen ett ögonblick. Sedan pendlar den hem.
    snore.g.visible = knopp.visible = langt < 40;
    if (min(l.blip, l.ping) < 0.02 && tryckt > 0.2) tryckt = 0;
    tryckt += dt;
    const drar = vid && tryckt > 0.09 && tryckt < 0.36, gunga = tryckt < 3 ? Math.exp(-(tryckt - 0.36) * 1.9) * 0.16 : 0;
    p.copy(hanger);
    if (drar) p.copy(vy.munnar[r.echo]);
    else if (tryckt >= 0.36) p.x += sin((tryckt - 0.36) * 8) * gunga, p.y -= gunga * 0.3, p.z += cos((tryckt - 0.36) * 8) * gunga * 0.5;
    if (vid && l.redo) p.y += 0.02 * sin(t * 9);
    nu.lerp(p, 1 - Math.exp(-dt * (drar ? 34 : 16)));
    knopp.position.copy(nu);
    snore.satt(tak, nu, 0);
    // Repet i armen.
    anden(a);
    armen.set(mx - sin(trog) * (d.arm - 0.1), mark.under(mx, mz) + 0.74, mz + cos(trog) * (d.arm - 0.1));
    tampen.rita(t, dt, armen, l.halls ? r.kada : null);
    // Tecknen syns bara när de behövs.
    const kan = !vy.film && (lage === 'sover' || lage === 'soker'), [sx, , sz] = d.stege, [ax, az] = l.vidArmen(a), nara = hypot(k.x - ax, k.z - az) < 1.4;
    stegen.rita(t, dt, kan && !inuti && e.z < d.z + 13 ? [d.x + sx, d.z + sz] : null, hypot(e.x - d.x - sx, e.z - d.z - sz) < 1.6);
    hall.g.position.set(ax, mark.under(ax, az) + 0.07, az);
    hall.rita(t, dt, { visa: kan && k.z < d.z + 13 && k.z > d.z - 12, nara, haller: l.halls });
    tass.visible = kan && !l.halls && k.z < d.z + 16;
    tass.position.set(ax, mark.under(ax, az) + 0.05, az);
    tass.rotation.y = -a;
    const fel = l.mal - l.a, hall_ = Math.sign(fel);
    // Pilen hjälper bara första gången, och när det har tagit lång tid.
    pil.g.position.set(k.x - cos(l.a) * hall_ * 1.5, k.y + 1.1, k.z - sin(l.a) * hall_ * 1.5);
    pil.rita(t, dt, kan && l.halls && vid && !klang && l.lampor < 4 && l.hittat === 0, Math.atan2(cos(l.a) * hall_, sin(l.a) * hall_));
    knapp.g.position.set(d.x + fx * 2.3, FONSTER.y + 2.45, d.z + fz * 2.3);
    knapp.rita(t, dt, !vy.film && l.redo);
  });
}
const LAMPLJUS = new THREE.Color('#ffd98a'), FRAM = new THREE.Vector3(0, 0, 1);
