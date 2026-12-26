import * as THREE from 'three';
import { INST } from '../installningar';
import { brus } from '../karaktarer/pals';
import type { Fjallet } from '../regler/fjallet';
import { GONDOLMATT, iGondolen, type Gondolen, type Gondolpose } from '../regler/gondolen';
import type { Handelse } from '../regler/varld';
import { type Kallpensel, varmtsken } from './fjall';
import { isfargen, kallt, SNO } from './fjallfarg';
import { Narflock, type Klumpar } from './fjallflock';
import type { Fjallhundar } from './fjallhund';
import { driva, istapp, svarva } from './fjallvaxt';
import { boll, brada, cyl, dimma, farga, hud, ihop, kantad, pa, ror, sak, slump, tiden } from './former';
import type { P3 } from './mjuk';
import { Visare } from './pilar';
import { isform } from './repvy';
import type { Ring } from './ringar';
import { Slang } from './slang';
import { snonat, studs } from './snovy';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';
import { stock } from './vinschvy';

type G = THREE.BufferGeometry;
const V3 = THREE.Vector3, P = Math.PI, M = GONDOLMATT;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); }, mot = (a: number, b: number, f: number) => a + (b - a) * f;
const bland = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), klam(t));
const ROD = '#cf5642', SLITEN = '#e39a80', ROST = '#8c5340', GRADDE = '#f3e5cd', TRA = '#a8764d', JARN = '#4f587a';
/** Lyktan i gondolen, räknat från golvets mitt. Den lyser upp plåten och den stora hunden. */
const LYKTA: P3 = [-1.24, 1.4, -0.42];
/** Linan som den stora drar i går in över kanten till vänster och ut mitt fram, ovanför ryggen. */
const IN: P3 = [-1.22, 1.56, 0.62], UT: P3 = [0.04, 1.62, -1.42];
/** Så högt upp på pålen sitter draglinans knut. */
const LINKNUT = 1.12;
/** Så långt före det bortre fästet som vajern är nött. */
const NOTT = 1.35;

/** Den gamla målade plåten. Där lyktan lyser är den varm. */
const platen = kallt('gondol', `float lj=exp(-dot(vQ-vec3(${LYKTA.map((q) => q.toFixed(2)).join(',')}),vQ-vec3(${LYKTA.map((q) => q.toFixed(2)).join(',')}))*.55);
glod=diffuseColor.rgb*(vec3(.12,.12,.15)+vec3(1.15,.62,.24)*lj*1.25)+diffuseColor.rgb*smoothstep(.72,.8,diffuseColor.r-diffuseColor.b)*1.6;`);
/** Färg som har flagnat: rost längst ner och slitna fläckar här och där. */
const slitage = (bas: string, y0: number) => (x: number, y: number, z: number) => {
  const a = brus(x * 2.6 + 3, y * 3.4, z * 2.6), b = brus(x * 6 + 9, y * 6, z * 6);
  return b * 0.5 + (y0 - y) * 2.6 > 0.3 ? bland(ROST, bas, 0.15 + a * 0.3) : a > 0.63 ? bland(bas, SLITEN, (a - 0.6) * 5) : bland(bas, '#7d3a44', 0.24 - a * 0.4);
};
/** Plåt som är böjd runt gondolen: ett tvärsnitt av punkter, avstånd och höjd, som dras från en vinkel till en annan. Öppningen är vid noll, åt +z. */
function bojd(snitt: [number, number][], a0: number, a1: number, n: number, f: (x: number, y: number, z: number) => string | THREE.Color): G {
  const mitt = snitt.reduce(([r, y], [R, Y]): [number, number] => [r + R / snitt.length, y + Y / snitt.length], [0, 0]), rad = (a: number, s: [number, number][]) => s.map(([r, y]): P3 => { const bula = (brus(Math.sin(a) * 2 + 4, y * 1.7, Math.cos(a) * 2 + 4) - 0.5) * 0.09; return [Math.sin(a) * (r + bula), y, Math.cos(a) * (r + bula)]; });
  const rader = [rad(a0, snitt.map(() => mitt)), ...Array.from({ length: n + 1 }, (_, i) => rad(a0 + ((a1 - a0) * i) / n, snitt)), rad(a1, snitt.map(() => mitt))];
  return farga(hud(rader, true, false), f);
}

/** Korgen: golvplankor, en bucklig plåtkant, fyra stolpar, ett plåttak med snö på och bygeln upp till hjulen. */
function korgen(): G {
  const ga: G[] = [], till = (g: G, k = 1) => ga.push(kantad(g, k));
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.395, l = 2 * Math.sqrt(1.43 ** 2 - (Math.abs(x) - (i === 3 ? 0 : 0.12)) ** 2) * (i % 6 ? 1 : 0.92); till(pa(brada(0.375, 0.1, l, (_x, _y, z) => bland(i % 3 ? TRA : '#96653f', '#c99a68', brus(i * 3, z * 3, 1) * 0.8)), x, -0.055 - slump(i, 4) * 0.015, 0), 0.6); }
  till(bojd([[1.36, -0.2], [1.5, -0.18], [1.5, -0.02], [1.36, -0.02]], -P, P, 36, () => bland(JARN, '#7b86ab', 0.25)), 0.8);
  // Kanten är öppen bakåt, där man hoppar i.
  const [a0, a1] = [0.74, 2 * P - 0.74];
  till(bojd([[1.44, -0.12], [1.5, 0.05], [1.52, 0.4], [1.49, 0.7], [1.43, 0.7], [1.45, 0.4], [1.43, 0.05]], a0, a1, 44, (x, y, z) => (y > 0.44 && y < 0.62 ? slitage(ROD, -1)(x, y, z) : slitage(GRADDE, 0.12)(x, y, z))));
  till(ror(Array.from({ length: 19 }, (_, i): P3 => { const a = a0 + ((a1 - a0) * i) / 18; return [Math.sin(a) * 1.475, 0.74, Math.cos(a) * 1.475]; }), 0.062, (x, y, z) => bland(TRA, '#cf9f6c', brus(x * 4, y, z * 4)), 40, 8));
  for (const a of [a0 + 0.02, 2.3, 2 * P - 2.3, a1 - 0.02]) till(stock([Math.sin(a) * 1.45, 0.1, Math.cos(a) * 1.45], [Math.sin(a) * 1.36, 1.86, Math.cos(a) * 1.36], 0.058, TRA), 0.9);
  // Taket: plåt i åtta fält, med en skarv mellan varje.
  till(svarva([[0.001, 2.005], [0.5, 2.0], [1, 1.985], [1.3, 1.95], [1.56, 1.87], [1.66, 1.8], [1.64, 1.75], [1.52, 1.77], [1.2, 1.85], [0.6, 1.89], [0.001, 1.9]], (x, y, z) => (y < 1.895 && Math.hypot(x, z) < 1.55 ? bland('#7d4a46', ROD, 0.3) : slitage(ROD, 1.72)(x, y, z)), 48));
  for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * P + 0.2, s = Math.sin(a), c = Math.cos(a); till(ror([[s * 0.2, 2.01, c * 0.2], [s * 1, 1.995, c * 1], [s * 1.36, 1.945, c * 1.36], [s * 1.63, 1.83, c * 1.63]], 0.026, '#b2453a', 9, 6), 0.45); }
  // Snö som har legat kvar längs kanten, och istappar.
  const sno = (klot: Parameters<typeof snonat>[0], box: [P3, P3]) => { const g = snonat(klot, box, 0.1).toNonIndexed(); g.deleteAttribute('kontur'); till(g, 0.9); };
  sno([[[-1.1, 1.93, -0.75], [-1.32, 1.86, -0.2], 0.24, 0.2, 0.2], [[-0.62, 1.95, -1.14], [-1.1, 1.93, -0.75], 0.19, 0.24, 0.2]], [[-1.75, 1.6, -1.6], [-0.3, 2.3, 0.2]]);
  sno([[[1.18, 1.92, -0.74], [0.72, 1.95, -1.12], 0.25, 0.19, 0.2], [[1.36, 1.86, -0.3], [1.18, 1.92, -0.74], 0.15, 0.25, 0.2]], [[0.3, 1.6, -1.6], [1.75, 2.3, 0.1]]);
  sno([[[0.95, 1.94, 0.92], [1.22, 1.9, 0.6], 0.17, 0.13, 0.16]], [[0.6, 1.65, 0.3], [1.55, 2.25, 1.25]]);
  for (const [a, l] of [[1.05, 0.3], [1.3, 0.44], [1.52, 0.24], [2.2, 0.3], [2.45, 0.42], [3.9, 0.34], [4.15, 0.24], [4.6, 0.42], [4.85, 0.27], [5.1, 0.34]]) till(pa(istapp(l, 0.052, Math.round(a * 10)), Math.sin(a) * 1.6, 1.77, Math.cos(a) * 1.6), 0.55);
  // Bygeln: två ben från taket som möts under hjulen, och plåtarna som hjulen sitter i.
  for (const s of [-1, 1]) {
    till(stock([s * 1.02, 1.94, -0.62], [s * 0.16, 3.34, -0.08], 0.05, JARN), 0.8);
    till(pa(boll(0.1, JARN, 10), s * 1.02, 1.97, -0.62, [0, 0, 0], [1.2, 0.6, 1.2]), 0.7);
    till(pa(boll(1, (x, y, z) => slitage(ROD, 3.2)(x, y, z), 16), s * 0.135, M.lina - 0.06, 0, [0, 0, 0], [0.04, 0.34, 0.46]), 0.8);
    for (const z of [-0.29, 0.29]) till(pa(boll(0.055, '#8f9ac0', 9), s * 0.18, M.lina + 0.2, z, [0, 0, 0], [0.6, 1, 1]), 0.6);
  }
  till(stock([-0.42, 2.93, -0.24], [0.42, 2.93, -0.24], 0.036, JARN), 0.7);
  till(pa(cyl(0.05, 0.05, 0.42, JARN, 9), 0, 3.4, -0.05, [0, 0, P / 2]), 0.7);
  // Lyktan hänger i en krok under takkanten.
  const [lx, ly, lz] = LYKTA;
  till(ror([[lx * 1.05, 1.8, lz * 1.05], [lx, 1.72, lz], [lx, ly + 0.2, lz]], 0.018, JARN, 5, 5), 0.5);
  till(pa(svarva([[0.001, 0.26], [0.05, 0.22], [0.15, 0.13], [0.15, 0.1], [0.001, 0.1]], JARN, 12), lx, ly, lz), 0.7);
  till(pa(svarva([[0.001, -0.13], [0.1, -0.12], [0.125, 0], [0.105, 0.1], [0.001, 0.11]], '#ffc83a', 12), lx, ly, lz), 0.6);
  till(pa(svarva([[0.001, -0.19], [0.13, -0.18], [0.13, -0.12], [0.001, -0.11]], JARN, 12), lx, ly, lz), 0.7);
  return ihop(ga);
}
/** Ett hjul som rullar på vajern, med ett spår och fem ekrar. Axeln ligger längs x. */
const hjulet = () => pa(svarva([[0.03, -0.075], [0.2, -0.07], [0.205, -0.045], [0.165, -0.01], [0.165, 0.01], [0.205, 0.045], [0.2, 0.07], [0.03, 0.075]], (x, _y, z) => (Math.hypot(x, z) > 0.17 ? '#a9b4d6' : Math.sin(Math.atan2(z, x) * 5) > 0.2 ? '#343a56' : '#77819f'), 20), 0, 0, 0, [0, 0, P / 2]);
/** En isklump runt vajern, med istappar under. */
const klumpen = () => ihop([
  isform([[[0, 0, -0.1], [0, 0.02, 0.12], 0.21, 0.19, 0.12], [[0.08, 0.1, 0.02], [0.06, 0.14, 0], 0.16, 0.12, 0.1], [[-0.09, -0.08, 0.03], [-0.07, -0.16, 0], 0.15, 0.1, 0.1]], [[-0.45, -0.45, -0.5], [0.45, 0.45, 0.5]], 0.09),
  ...([[0, 0.5, 0, 0.09], [-0.1, 0.34, 0.12, 0.06], [0.09, 0.36, -0.12, 0.065], [0.03, 0.27, 0.2, 0.05]] as const).map(([x, l, z, r], i) => pa(istapp(l, r, i + 40), x, -0.1, z)),
].map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('kontur'); return kantad(q); }));
/** En tråd i vajern som har gått av: den rullar ihop sig som en fjäder. */
const traden = () => kantad(ror(Array.from({ length: 13 }, (_, i): P3 => { const f = i / 12, a = f * 7.5, r = 0.2 * f; return [Math.sin(a) * r * 0.6, f * 0.42 + Math.cos(a) * r - r * 0.4, 0.62 * f * (1 - f * 0.45)]; }), 0.022, (_x, y) => bland('#6a75a0', '#eef4ff', y * 2.4), 26, 5), 0.7);

/** Vita streck som far tvärs över gapet när det kommer en vindby. `vind` är hur hårt och åt vilket håll. */
function byarna(u: { mitt: { value: THREE.Vector3 }; vind: { value: number } }): THREE.Mesh {
  const led: number[] = [], fro: number[] = [], I: number[] = [], antal = 34, delar = 14;
  for (let n = 0; n < antal; n++) {
    const bas = led.length / 2;
    for (let i = 0; i <= delar; i++) for (const s of [-1, 1]) led.push(i / delar, s), fro.push(slump(n, 1), slump(n, 2), slump(n, 3), slump(n, 4));
    for (let i = 0; i < delar; i++) { const a = bas + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  }
  const g = new THREE.BufferGeometry().setAttribute('led', new THREE.Float32BufferAttribute(led, 2)).setAttribute('fro', new THREE.Float32BufferAttribute(fro, 4)).setIndex(I);
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((led.length / 2) * 3), 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden, ...u, dn: dimma.nara, dl: dimma.langt },
    vertexShader: `attribute vec4 fro;attribute vec2 led;uniform float tid,vind;uniform vec3 mitt;varying vec2 vL;varying float vA,vZ;
vec3 vag(float s){return mitt+vec3((s-.5)*26.*sign(vind),-2.6+7.4*fro.y+sin(s*7.+fro.w*30.)*.35,-6.+11.*fro.z+sin(s*5.+fro.x*20.)*.5);}
void main(){float t=fract(tid/(.8+fro.w*.5)+fro.x*9.),l=.16+.12*fro.w,s=t*(1.+l)-led.x*l;vec4 m=viewMatrix*vec4(vag(s),1.),n=viewMatrix*vec4(vag(s+.01),1.);
vec2 d=normalize(n.xy-m.xy+vec2(1e-5,0.));m.xy+=vec2(-d.y,d.x)*led.y*.075*pow(max(0.,sin(3.1416*led.x)),.6);
vL=led;vZ=-m.z;vA=smoothstep(.0,.9,abs(vind))*step(fro.x,.25+abs(vind))*smoothstep(0.,.12,s)*(1.-smoothstep(.8,1.,s))*(.5+.5*fro.z);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform float dn,dl;varying vec2 vL;varying float vA,vZ;
void main(){float k=abs(vL.y),karna=1.-smoothstep(.4,.62,k),a=vA*mix(.4*(1.-smoothstep(.7,1.,k)),.95,karna)*(1.-smoothstep(dn,dl,vZ)*.6);if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.36,.52,.86),vec3(1.),karna),a);
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 6;
  return m;
}

/** Den gamla linbanan: gondolen, vajern med isen på, linan den stora drar i, vindbyarna, trådarna som går av och turen ner för backen. */
export class Gondolvy {
  private q: Gondolen;
  private g = new THREE.Group();
  private hjul: Narflock;
  private isar: Narflock;
  private tradar: Narflock;
  private vajer: Slang;
  private stump: Slang;
  private lina: Slang;
  private sken = varmtsken(1);
  private u = { mitt: { value: new V3() }, vind: { value: 0 } };
  private streck;
  private ring: Ring;
  private skall = new Handlingsknapp('skall', 0.62, 60);
  private drag = new Handlingsknapp('klibb', 0.66, 60);
  private hopp: Handlingsknapp[];
  private pilar = [new Visare('skall'), new Visare('klibb')];
  /** Hur mycket varje isklump skakar, och hur länge sedan varje tråd gick av. */
  private skak: number[];
  private gick: number[];
  private rull = 0;
  private forrgatt = 0;
  /** Var svansen håller i linan, i meter längs den. */
  private tag = 0;
  private hall = new V3();
  private sedan = { brast: 9, duns: 9, tipp: 9 };
  /** Så här hänger den, och så här är den vänd i bilden. */
  pose: Gondolpose;

  constructor(private vy: Varldsvy, kall: Kallpensel, private klumpar: Klumpar, private hundarna: Fjallhundar) {
    const q = (this.q = (vy.v.egna as Fjallet).gondolen), { d } = q, [a, b] = d.master, golv = d.fran[1];
    this.pose = q.pose;
    // ---------- Det som står still: en gammal stolpe av stockar, och på andra sidan två med en vajer emellan ----------
    const vid = [a[0] - 2.25, a[2]], mark = d.kana[2][1], topp = b[1] + 1.1;
    kall.lagg(a[2],
      stock([vid[0], golv - 0.3, vid[1]], [vid[0] + 0.1, a[1] + 0.75, vid[1]], 0.15), stock([vid[0] - 0.35, a[1] + 0.28, vid[1]], [a[0] + 0.3, a[1] + 0.3, a[2]], 0.11), stock([vid[0] + 0.06, a[1] - 0.95, vid[1]], [vid[0] + 1.2, a[1] + 0.24, a[2]], 0.075), stock([vid[0] + 0.1, a[1] + 0.68, vid[1]], [a[0] + 0.05, a[1] + 0.42, a[2]], 0.035, JARN),
      pa(boll(0.17, JARN, 12), a[0], a[1] + 0.13, a[2], [0, 0, 0], [0.7, 1, 1.5]), ror([[vid[0] + 0.08, a[1] + 0.5, vid[1]], [vid[0] - 1, golv + 1.7, vid[1] + 1.1], [vid[0] - 1.7, golv + 0.1, vid[1] + 1.9]], 0.035, '#8b93b8', 10, 6),
      pa(driva(0.24, 0.2, 0.24, 5), vid[0] + 0.1, a[1] + 0.86, vid[1]), pa(driva(0.5, 0.16, 0.2, 6), a[0] - 0.8, a[1] + 0.38, a[2]), pa(driva(0.7, 0.36, 0.6, 7), vid[0], golv, vid[1]), pa(driva(0.4, 0.3, 0.36, 8), vid[0] - 1.7, golv, vid[1] + 1.9));
    // Vajern hänger ner mot hjulet, som sitter i ett järn under den.
    for (const [x, z] of d.stolpar) {
      // Marken sluttar bakåt, så staget går längre ner än stolpen.
      const s = Math.sign(x), bag = [0, 0.25, 0.5, 0.75, 1].map((f): P3 => [x + (b[0] - x) * f, topp - 0.65 * (1 - (1 - f) ** 2), z + (b[2] - z) * f]);
      kall.lagg(z,
        stock([x, mark - 0.8, z], [x + s * 0.12, topp + 0.35, z], 0.17), ror(bag, 0.05, '#4a5376', 16, 6), pa(boll(0.13, JARN, 10), x - s * 0.12, topp, z),
        ror([[x + s * 0.1, topp, z], [x + s * 1.1, mark + 3.4, z - 1.2], [x + s * 1.9, mark - 1.3, z - 2.1]], 0.035, '#8b93b8', 10, 6),
        pa(driva(0.27, 0.22, 0.27, 9 + s), x + s * 0.12, topp + 0.45, z), pa(driva(0.9, 0.4, 0.8, 11 + s), x, mark, z + 0.1));
    }
    kall.lagg(b[2], pa(boll(0.19, JARN, 12), b[0], b[1] + 0.1, b[2], [0, 0, 0], [0.7, 1, 1.5]), stock([b[0], b[1] + 0.1, b[2]], [b[0], topp - 0.62, b[2]], 0.05, JARN), pa(driva(0.2, 0.1, 0.16, 10), b[0], topp - 0.58, b[2]));
    // Pålen som draglinan är knuten i, med två varv runt.
    const [lx, ly, lz] = d.linpale;
    kall.lagg(lz, stock([lx, ly - 0.4, lz], [lx + 0.05, ly + 1.4, lz], 0.12), stock([lx + 0.75, ly - 0.2, lz - 0.75], [lx + 0.05, ly + 0.95, lz - 0.02], 0.065),
      ...[0, 1].map((k) => pa(farga(new THREE.TorusGeometry(0.135, 0.038, 6, 14), () => '#d8b97a'), lx + 0.03, ly + LINKNUT + k * 0.075, lz, [P / 2, 0, 0])), pa(driva(0.2, 0.15, 0.2, 13), lx + 0.05, ly + 1.44, lz), pa(driva(0.5, 0.24, 0.44, 14), lx, ly, lz));
    // Drivan där den kör in nosen.
    const [sx, sy, sz] = d.kana.at(-1)!;
    kall.lagg(sz, pa(farga(snonat([[[-0.2, 0.2, 0], [-1.5, 0.3, 0.2], 1, 1.25, 0.5], [[-0.9, 0.2, -1.2], [-0.9, 0.3, 1.4], 1, 0.85, 0.5], [[-1.7, 0.7, -0.3], [-1.7, 0.7, -0.3], 0.95, 0.95, 0.5]], [[-3.6, -0.15, -2.8], [1.3, 2.1, 2.7]], 0.2).toNonIndexed(), (x, y, z) => bland(SNO.mellan, '#ffffff', y * 0.7 + 0.12 + (brus(x, y, z) - 0.5) * 0.4)), sx, sy, sz));

    // ---------- Gondolen ----------
    this.g.add(sak(korgen(), 0.034, platen));
    vy.lagg(this.g, 0, 0, 0);
    Object.assign(vy.bitar.at(-1)!, { z: (d.fran[2] + d.kana.at(-1)![2]) / 2, d: 26 });
    this.hjul = new Narflock(vy, [{ g: hjulet(), kant: 0.022 }], 2);
    vy.rot.add(this.sken);
    const stal = [new THREE.Color('#59638c'), new THREE.Color('#aab5d8'), new THREE.Color('#7782ab')], rep = [new THREE.Color('#ecd9a6'), new THREE.Color('#cfae6e'), new THREE.Color('#b98f55')];
    this.vajer = new Slang(20, 7, (i, j) => stal[(i + j) % 3], 0.02);
    this.stump = new Slang(7, 7, (i, j) => stal[(i + j) % 3], 0.02);
    this.lina = new Slang(16, 7, (i, j) => rep[(i * 2 + j) % 3], 0.02);
    for (const s of [this.vajer, this.stump, this.lina]) vy.rot.add(s.g);
    this.isar = new Narflock(vy, [{ g: klumpen(), kant: 0.034, material: isfargen }], d.klumpar.length);
    this.tradar = new Narflock(vy, [{ g: traden(), kant: 0.018 }], d.tradar.length);
    this.skak = d.klumpar.map(() => 0);
    this.gick = d.tradar.map(() => (q.lage === 'framme' ? 99 : -1));
    if (q.lage === 'framme') this.sedan.brast = 99;
    this.streck = byarna(this.u);
    vy.rot.add(this.streck);
    // ---------- Så här gör man ----------
    this.ring = vy.ring(0.66, 'skall', 'klick', 0, 0, 0);
    Object.assign(vy.bitar.at(-1)!, { z: (d.fran[2] + d.till[2]) / 2, d: 20 });
    const { ramp } = (vy.v.egna as Fjallet).bjornen.d;
    this.hopp = [new Handlingsknapp('skall', 0.7, 60), new Handlingsknapp('klibb', 0.74, 60)];
    this.hopp[0].g.position.set((ramp.x[0] + ramp.x[1]) / 2 - 0.2, golv + ramp.h + 1.9, ramp.z[1] - 0.6);
    this.hopp[1].g.position.set(d.fran[0] - 0.5, golv + 2.3, d.fran[2] + 2.6);
    vy.rot.add(this.skall.g, this.drag.g, ...this.hopp.map((k) => k.g), ...this.pilar.map((k) => k.g));
    vy.grepp.set('draglinan', () => ({ p: [this.hall.x, this.hall.y, this.hall.z], r: 0.05, ut: 0.25 }));
  }

  handelse(h: Handelse) {
    const { q } = this, { d } = q, { rok } = this.hundarna, p = this.pose;
    const flisor = (n: number, [x, y, z]: P3, u: number, r: number, fart = 0) => { for (let k = 0; k < n; k++) { const a = slump(k, 1) * 2 * P, w = u * (0.4 + slump(k, 2)); this.klumpar.kasta([x + Math.sin(a) * 0.12, y, z + Math.cos(a) * 0.12], [x + Math.sin(a) * w, y - 2.6 - slump(k, 3) * 1.6, z + Math.cos(a) * w + fart], 0.45 + slump(k, 4) * 0.4, 0.55 + slump(k, 5) * 0.25, r * (0.6 + slump(k, 6) * 0.8), 0, true, undefined, true); } };
    if (h.typ === 'fjall:isen') { flisor(13, [h.x, h.y, h.z], 1.1, 0.12); for (let k = 0; k < 6; k++) rok.puff([h.x, h.y, h.z], [(slump(k, 1) - 0.5) * 2.4, 0.6, (slump(k, 2) - 0.5) * 2], 0.22, 0.6, 0.6, 2.2); }
    if (h.typ === 'fjall:klirrar') this.skak[h.nr ?? 0] = 1;
    if (h.typ === 'fjall:hjulet') { this.skak[h.nr ?? 0] = 1.3; flisor(4, [h.x, h.y, h.z + 0.2], 0.6, 0.07, 0.4); }
    if (h.typ === 'fjall:trad') {
      const n = (h.nr ?? 1) - 1, [x, y, z] = this.nott();
      this.gick[n] = 0;
      for (let k = 0; k < 5; k++) rok.puff([x, y, z], [(slump(k, n) - 0.5) * 2, 0.9, (slump(k, n + 3) - 0.5) * 2], 0.12, 0.45, 0.7, 2);
    }
    if (h.typ === 'fjall:brister') { this.sedan.brast = 0; const [x, y, z] = this.nott(); for (let k = 0; k < 9; k++) rok.puff([x, y, z], [(slump(k, 1) - 0.5) * 4, 1.2, (slump(k, 2) - 0.5) * 3], 0.2, 0.6, 0.7, 2.2); }
    if (h.typ === 'fjall:dunsar') { this.sedan.duns = 0; for (let k = 0; k < 26; k++) { const a = (k / 26) * 2 * P, u = 2.2 + slump(k, 1) * 2; rok.puff([h.x + Math.sin(a) * 1.4, h.y + 0.1, h.z + Math.cos(a) * 1.4], [Math.sin(a) * u, 0.9 + slump(k, 2), Math.cos(a) * u], 0.42, 0.9, 0.65, 2.4); if (k % 2) this.klumpar.kasta([h.x + Math.sin(a) * 1.3, h.y + 0.1, h.z + Math.cos(a) * 1.3], [h.x + Math.sin(a) * (2 + slump(k, 3)), h.y - 0.1, h.z + Math.cos(a) * (2 + slump(k, 3))], 0.7, 0.5, 0.1 + slump(k, 4) * 0.1); } }
    if (h.typ === 'fjall:tippar') {
      this.sedan.tipp = 0;
      for (let k = 0; k < 30; k++) { const a = -P / 2 + (slump(k, 1) - 0.5) * 2.6, u = 1.5 + slump(k, 2) * 3; rok.puff([h.x - 1 + slump(k, 3), h.y + 0.6, h.z + (slump(k, 4) - 0.5) * 2], [Math.sin(a) * u, 1.6 + slump(k, 5) * 1.6, Math.cos(a) * u], 0.5, 1.1, 0.7, 2.6); if (k % 2) this.klumpar.kasta([h.x - 0.8, h.y + 0.8, h.z], [h.x - 0.8 + Math.sin(a) * u * 0.8, h.y + 0.1, h.z + Math.cos(a) * u * 0.8], 1 + slump(k, 6), 0.7, 0.14 + slump(k, 7) * 0.16); }
    }
    if (h.typ === 'fjall:ombord') for (let k = 0; k < (h.nr ? 9 : 4); k++) { const a = slump(k, 1) * 2 * P, t = iGondolen(p, [Math.sin(a) * 1.5, 1.75, Math.cos(a) * 1.5]); this.klumpar.kasta(t, [t[0] + Math.sin(a) * 0.5, d.fran[1] - 3, t[2] + Math.cos(a) * 0.5], 0.15, 0.7, 0.06 + slump(k, 2) * 0.07); }
  }
  /** Där vajern är nött: en bit före det bortre fästet. */
  private nott(): P3 {
    const { q } = this, [a, b] = q.d.master, l = Math.hypot(b[1] - a[1], b[2] - a[2]), f = 1 - NOTT / l;
    return [mot(a[0], b[0], f), mot(a[1], b[1], f), mot(a[2], b[2], f)];
  }

  rita(t: number, dt: number) {
    const { q, vy } = this, { d } = q, { andel, film } = vy, a = q.forr, b = q.pose, pose = (this.pose = { p: [0, 1, 2].map((k) => mot(a.p[k], b.p[k], andel)) as P3, vrid: mot(a.vrid, b.vrid, andel), stig: mot(a.stig, b.stig, andel), lut: mot(a.lut, b.lut, andel) });
    for (const k of ['brast', 'duns', 'tipp'] as const) this.sedan[k] += dt;
    // Tom och ledig gungar den lite i vinden, runt hjulen.
    if (q.lage === 'vantar' && !q.med.some(Boolean)) { const s = Math.sin(t * 1.3) * 0.028; pose.lut += s; pose.p = [pose.p[0] + Math.sin(s) * M.lina, pose.p[1] + (1 - Math.cos(s)) * M.lina, pose.p[2]]; }
    const [x, y, z] = pose.p, nara = z > Narflock.bak + 6 && z < Narflock.fram + 6, i = (p: P3) => new V3(...iGondolen(pose, p)), uppe = q.lage === 'vantar' || q.lage === 'rullar' || q.lage === 'drar', L = vy.v.med('skall'), S = vy.v.med('klibb'), stor = vy.v.hundar[S];
    this.g.visible = nara;
    this.g.position.set(x, y, z);
    // Efter dunsen skakar plåten till.
    const skak = this.sedan.duns < 0.6 ? Math.sin(this.sedan.duns * 42) * 0.035 * (1 - this.sedan.duns / 0.6) : q.lage === 'aker' ? Math.sin(t * 31) * 0.012 : 0;
    this.g.rotation.set(0, 0, 0).setFromQuaternion(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), pose.vrid).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), pose.stig)).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), pose.lut + skak)));
    this.g.updateMatrixWorld();
    const ljus = i(LYKTA);
    this.sken.setMatrixAt(0, new THREE.Matrix4().makeScale(3, 3, 3).setPosition(ljus));
    this.sken.instanceMatrix.needsUpdate = true;
    this.sken.visible = nara;

    // Hjulen rullar på vajern.
    this.rull -= (q.gatt - this.forrgatt) / 0.17;
    this.forrgatt = q.gatt;
    this.hjul.borja();
    for (const u of [-0.29, 0.29]) this.hjul.lagg(z, new THREE.Matrix4().makeRotationX(this.rull).setPosition(0, M.lina + 0.21, u).premultiply(this.g.matrixWorld));
    this.hjul.klar();

    this.vajrarna(t, dt, uppe, nara, i);

    // Isen på vajern. Den som inte går av skakar till.
    this.isar.borja();
    d.klumpar.forEach((at, n) => {
      this.skak[n] = Math.max(0, this.skak[n] - dt * 2);
      if (q.borta[n]) return;
      const p = q.punkt(at), s = this.skak[n];
      this.isar.lagg(p[2], new THREE.Matrix4().compose(new V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 34) * 0.14 * s, n * 2.3, Math.sin(t * 40) * 0.24 * s)), new V3(1, 1, 1).multiplyScalar(1.1 + (slump(n, 9) - 0.5) * 0.25)));
    });
    this.isar.klar();

    // Vindbyn: några streck först, och sedan full storm från sidan.
    const { by } = INST.fjall.gondol, vind = q.vind(), varnar = q.by && !q.by.klar && q.by.tid < by.varsel + 0.4 ? d.byar[q.by.nr].sida * 0.32 * mjukt(q.by.tid / 0.5) : 0, m = Math.abs(vind) > Math.abs(varnar) ? vind : varnar;
    this.u.vind.value += (m - this.u.vind.value) * Math.min(1, dt * 7);
    this.u.mitt.value.set(x, y + 1, z);
    this.streck.visible = Math.abs(this.u.vind.value) > 0.02 && nara;

    // Nedför backen sprutar snön om kanten.
    if (q.lage === 'aker' && Math.floor(t * 60) % 2 === 0) for (const s of [-1, 1]) { const w = i([s * 1.3, 0, 0.5]), k = Math.floor(t * 60) % 89, bak = i([s * 1.9, 0.4, 2.4]).sub(w); this.hundarna.rok.puff([w.x, w.y + 0.1, w.z], [bak.x * 1.3, 1.3 + slump(k, s + 2), bak.z * 1.3], 0.42, 0.75, 0.6, 2.4); if (k % 4 === 0) this.klumpar.kasta([w.x, w.y + 0.1, w.z], [w.x + bak.x * 0.8, w.y - 0.2, w.z + bak.z * 0.8], 0.6, 0.45, 0.08 + slump(k, 5) * 0.09); }

    // ---------- Så här gör man ----------
    const n = q.klumpen(), bort = n < 0 ? 99 : d.klumpar[n] - q.gatt, { skall, hjul } = INST.fjall.gondol, drar = q.lage === 'drar' && !film, visa = drar && bort < skall + 1.6, nu = bort < skall;
    if (n >= 0) {
      this.ring.g.position.set(...q.punkt(d.klumpar[n]));
      // Är nästa klump nära glider knappen dit. Annars bleknar den där den är.
      const dit = new V3(...q.punkt(d.klumpar[n])).add(new V3(-0.95, 0.85, 0.2));
      if (!this.skall.g.visible) this.skall.g.position.copy(dit);
      else if (visa && nu) this.skall.g.position.lerp(dit, Math.min(1, dt * 14));
    }
    this.ring.g.rotation.x = 1.12;
    this.ring.rita(t, dt, { visa, nara: nu });
    this.skall.rita(t, dt, visa && nu, nu);
    this.drag.g.position.set(x + 2.15, y + 1.2, z + 0.9);
    this.drag.rita(t, dt, drar && !q.tag && !q.ryck && !q.hanger() && bort > hjul + 0.3, true);
    const at = q.motvikt(), hall = at > 0 ? -P / 2 : P / 2, aker = q.lage === 'aker', snett = (drar || (aker && !film)) && at !== 0;
    this.pilar[0].g.position.set(vy.v.hundar[L].x + at * 1.35, y + 3, z - 0.2);
    this.pilar[1].g.position.set(stor.x + at * 1.55, y + 0.95, z + 1);
    // I backen svänger gondolen, så där sitter pilarna ovanför hundarna.
    if (aker) this.pilar[0].g.position.copy(i([0, M.tak + 1.75, 0])).x -= 1.1, this.pilar[1].g.position.copy(i([0, 0.95, 0])).add(new V3(-1.7, 0, 0.9));
    this.pilar[0].rita(t, dt, snett && q.sidor[L] * at < 0.7, hall);
    this.pilar[1].rita(t, dt, snett && q.sidor[S] * at < 0.7, hall);
    const { bjornen } = vy.v.egna as Fjallet;
    ([L, S] as const).forEach((k, m_) => { const h = vy.v.hundar[k], bort_ = Math.hypot(h.x - this.hopp[m_].g.position.x, h.z - this.hopp[m_].g.position.z); this.hopp[m_].rita(t, dt, !film && q.lage === 'vantar' && bjornen.forbi() && !q.med[k] && !h.ombord && bort_ < 11, q.natt(h)); });
  }

  /** Vajern bär gondolen, linan går genom den, och till sist brister allt. */
  private vajrarna(t: number, dt: number, uppe: boolean, nara: boolean, i: (p: P3) => THREE.Vector3) {
    const { q } = this, { d } = q, [A, B] = d.master.map((p) => new V3(...p)), nott = new V3(...this.nott()), brast = this.sedan.brast, syns = nara || d.fran[2] > Narflock.bak + 4 && d.fran[2] < Narflock.fram + 16;
    for (const s of [this.vajer, this.stump, this.lina]) s.g.visible = syns && (uppe || s === this.stump || brast < 4);
    if (!syns) return;
    const bak = i([0, M.lina, 0.29]), fram = i([0, M.lina, -0.29]), tunn = 1 - 0.13 * q.trasiga, spets = new V3();
    if (uppe) {
      // Före hjulet, över hjulet och fram till det nötta stället.
      this.vajer.satt(Array.from({ length: 20 }, (_, k) => { const f = k / 19; if (f < 0.3) return A.clone().lerp(bak, f / 0.3); if (f < 0.42) return bak.clone().lerp(fram, (f - 0.3) / 0.12); const u = (f - 0.42) / 0.58, p = fram.clone().lerp(nott, u); p.y -= 0.05 * Math.sin(u * P) * (1 + 0.4 * Math.sin(t * 9)) ; return p; }), (k) => 0.048 * (k === 19 ? tunn : 1));
      this.stump.satt(Array.from({ length: 7 }, (_, k) => nott.clone().lerp(B, k / 6)), (k) => 0.048 * (k < 2 ? tunn : 1));
    } else {
      // Den ena änden svingar ner i gapet och den andra piskar till och blir hängande från stolpen.
      const vinkel = (tid: number, takt: number) => mot(0.335, -P / 2, studs(tid, takt)), l = A.distanceTo(nott), v = vinkel(brast * 0.9, 2.4), w = Math.PI - 0.335 - (P / 2 - 0.335) * studs(brast * 1.6, 6);
      this.vajer.satt(Array.from({ length: 20 }, (_, k) => { const f = k / 19, b = v + (1 - f) * 0.35 * Math.exp(-brast * 2) + Math.sin(f * 7 - brast * 12) * 0.1 * Math.exp(-brast * 1.5); return new V3(A.x + Math.sin(f * 5 + brast * 5) * 0.2 * f * Math.exp(-brast), A.y + Math.sin(b) * l * f, A.z - Math.cos(b) * l * f); }), () => 0.048);
      const hanger = (f: number) => new V3(B.x + Math.sin(f * 4) * 0.12 * f, B.y - Math.sin(w) * NOTT * f * 1.05, B.z - Math.cos(w) * NOTT * f * 1.05);
      this.stump.satt(Array.from({ length: 7 }, (_, k) => hanger(1 - k / 6)), () => 0.045);
      spets.copy(hanger(1));
    }
    // Trådarna som har gått av krullar ihop sig runt det nötta stället.
    this.tradar.borja();
    this.gick.forEach((s, n) => {
      if (s < 0 || (!uppe && brast > 0.8 && s < 99 && n % 2)) return;
      this.gick[n] = s += dt;
      const k = studs(s, 16), slut = uppe ? nott : spets;
      this.tradar.lagg(slut.z, new THREE.Matrix4().compose(slut.clone().add(new V3(0, 0, uppe ? (n % 2 ? 0.12 : -0.1) * (n + 1) * 0.5 : 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(n % 2 ? 0 : P, 0, (n / 5) * 2 * P + 0.5 + Math.sin(t * 4 + n) * 0.08, 'ZYX')), new V3(k, k, k)));
    });
    this.tradar.klar();

    // Linan går från stolpen, in över kanten, förbi den storas svans och vidare till nästa stolpe.
    const start = new V3(A.x - 2.18, d.fran[1] + 1.62, A.z), slut = new V3(d.linpale[0] - 0.06, d.linpale[1] + LINKNUT, d.linpale[2] + 0.1), in_ = i(IN), ut = i(UT), stor = this.vy.v.hundar[this.vy.v.med('klibb')];
    // Svansen håller på samma ställe i linan medan gondolen dras dit, och tar sedan ett nytt tag längre fram.
    const drag = klam(q.tag / 0.75), langs = q.tag ? mot(1.28, 0.42, mjukt(drag)) + 0.86 * mjukt((q.tag - 0.75) / 0.25) : 1.28;
    this.tag += (langs - this.tag) * Math.min(1, dt * 30);
    this.hall.copy(i([mot(IN[0], UT[0], 0.5) + 0.12, mot(IN[1], UT[1], 0.7), -this.tag]));
    const haller = stor.fast === 'draglinan', punkter = [start, in_, haller ? this.hall : i([-0.4, 1.58, -0.6]), ut, slut], langd = [0, 0.22, 0.34, 0.46, 1];
    if (uppe) this.lina.satt(Array.from({ length: 16 }, (_, k) => {
      const f = k / 15, n = Math.min(3, langd.findIndex((l_, m) => m > 0 && f <= l_ + 1e-6) - 1), u = (f - langd[n]) / (langd[n + 1] - langd[n]), p = punkter[n].clone().lerp(punkter[n + 1], u), hang = n === 0 ? 0.16 : n === 3 ? 0.5 * (1 - q.gatt / q.langd) + 0.1 : 0;
      p.y -= 4 * hang * u * (1 - u);
      return p;
    }), () => 0.034);
    else {
      const f0 = mjukt(brast / 0.9);
      // Den fallna linan sitter kvar i pålen, ligger ut till kanten och hänger ner utför stupet.
      const [px, py, pz] = d.linpale, vila = new THREE.CatmullRomCurve3([[px - 0.35, py - 3.2, pz + 1.22], [px - 0.3, py - 1.4, pz + 1.18], [px - 0.28, py + 0.02, pz + 1.04], [px - 0.2, py + 0.06, pz + 0.6], slut.toArray()].map((p) => new V3(...(p as P3))));
      this.lina.satt(Array.from({ length: 16 }, (_, k) => start.clone().lerp(slut, k / 15).lerp(vila.getPoint(k / 15), f0)), () => 0.034);
    }
  }
}
