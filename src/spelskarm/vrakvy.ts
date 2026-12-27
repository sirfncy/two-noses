import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { KISTA, LUCKOR, VRAK, type Ubat } from '../regler/vraket';
import { boll, cyl, farga, kantad, lada, pa, piller, ring, ror, sak, slump, svarv, vajande } from './former';
import { bjalke, MASSING, MORKMASSING, TRA } from './virke';
import { Flock, havsmaterial, ihav, lampljus, samman } from './havsfarg';
import { anemon, KORALL, rorsvamp, sjogras } from './korall';

/**
 * Vraket, som ett dockhus i genomskärning: två däck med tre rum var. Allt räknas i vrakets egna mått, u åt höger och v uppåt från kölen, och hela vraket vrids runt kölen.
 * Där inne är det mörkt. Bara det som lampan träffar, och det närmaste runt ubåten, syns ordentligt.
 */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, { sin, cos } = Math, mjuk = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
/** Bakväggen, och kanten där sidan har rasat. */
const BAK = -3.4, FRAM = 1.7;

export const vrakfarg = havsmaterial('vrak', `
vec2 ld=vVarld.xy-lampan.xy;float lr=length(ld),lv=atan(ld.y,ld.x)-lampan.z;lv=abs(atan(sin(lv),cos(lv)));
float kagla=(1.-smoothstep(.26,.4,lv+.05*n3(vec3(vVarld.xy*.8,tid*.4))))*(1.-smoothstep(8.,14.,lr))*smoothstep(.0,.8,lr)*lampan.w;
float nara=(1.-smoothstep(1.4,5.4,length(vVarld.xy-sken.xy)))*sken.z;
vec3 egen=diffuseColor.rgb;float gra=dot(egen,vec3(.3,.55,.15)),guld=smoothstep(.42,.6,min(egen.r,egen.g*1.7)-egen.b);
float ljus=min(1.,nara*.8+kagla+guld*.55);
vec3 natt=mix(egen,egen*vec3(.1,.27,.5)+vec3(.012,.115,.27)*(.34+gra),morker);
diffuseColor.rgb=mix(natt,egen*vec3(1.04,1.,.9),ljus)+egen*vec3(.3,.22,.06)*kagla;`, 'uniform vec4 lampan;uniform vec3 sken;uniform float morker;', lampljus);
const vrak = (g: G, kant = 0.045) => ihav(sak(g, kant) as THREE.Group, kant, vrakfarg);

const KNUT = (x: number, y: number) => (Math.hypot(x, y) % 0.1 < 0.035 ? '#b57a48' : '#d9a56c');
/** En avsågad bjälke sedd från änden, med årsringar. */
const ande = (u: number, v: number, w: number, r: number) => pa(cyl(r, r, 0.5, (x, y, z) => (y > 0.2 ? KNUT(x, z) : '#7a5236'), 11), u, v, w, [P / 2, 0, slump(u, v) * 3]);
/** Ett golv från a till b, med plankor längs med och bjälkändar under. */
function golv(a: number, b: number, v: number): G[] {
  const n = Math.round((b - a) / 1.7), ut: G[] = [];
  for (let i = 0; i < 6; i++) { const w = BAK + 0.42 + i * 0.86, in_ = i === 5 ? 0.12 + slump(a, i) * 0.3 : 0; ut.push(pa(farga(new THREE.CapsuleGeometry(0.2, b - a - 0.4 - in_, 3, 8), (x, y, z) => TRA(x + i * 4, y, z)), (a + b) / 2, v, w, [0, 0, P / 2], [0.86, 1, 2.2])); }
  for (let i = 0; i <= n; i++) { const u = a + 0.35 + ((b - a - 0.7) * i) / n; ut.push(ande(u, v - 0.3, FRAM - 0.1, 0.19)); }
  return ut;
}
const tunna = (r: number, h: number) => svarv([[0, 0], [r * 0.8, 0], [r * 0.98, h * 0.3], [r, h * 0.5], [r * 0.98, h * 0.7], [r * 0.8, h], [r * 0.7, h], [r * 0.68, h - 0.06], [0, h - 0.06]], (x, y, z) => (Math.abs(y - h * 0.2) < 0.05 || Math.abs(y - h * 0.8) < 0.05 ? '#5b6786' : TRA(x * 2, y, z * 2)), 14);
/** En tavla med guldram på bakväggen. */
const tavla = (u: number, v: number, b: number, h: number, lut: number, bild: (x: number, y: number) => string): G[] => [pa(farga(new THREE.SphereGeometry(0.5, 18, 12), (x, y) => bild(x * 2, y * 2)), u, v, BAK + 0.36, [0, 0, lut], [b, h, 0.12]), pa(farga(new THREE.TorusGeometry(0.5, 0.075, 7, 22), MASSING), u, v, BAK + 0.4, [0, 0, lut], [b, h, 1])];

/** Så långt upp och ner från mitten är karmarna mellan rummen öppna mot kameran, i radianer. */
const KARM = 1.05;

/** Skrovet och allt i rummen som sitter fast. */
function fast(): G {
  const c = new THREE.Color(), ut: G[] = [], H = VRAK.halv, lagg = (...g: G[]) => ut.push(...g);
  // Bakväggen buktar som ett skrov, planka för planka. Den är skeppets andra sida, sedd inifrån.
  for (let i = 0; i < 15; i++) {
    const v = 0.35 + i * 0.8, l = 15.6 + Math.min(3.4, i * 0.24), in_ = 0.55 * (1 - Math.min(1, i / 4)) ** 2, ton = slump(i, 2);
    lagg(kantad(pa(farga(new THREE.CapsuleGeometry(0.41, l + H - 0.6, 3, 7), (x, y, z) => c.set(TRA(x * 0.7 + i * 5, y * 0.6, z)).multiplyScalar(0.86 + ton * 0.24)), (l - H) / 2 + 0.2, v, BAK + in_, [0, 0, P / 2], [1, 1, 0.5]), 0.6));
  }
  // Köl, förstäv och akterstäv: tjocka bjälkar som ramar in alltihop.
  lagg(bjalke([-H - 0.5, -0.25, 0.4], [12, -0.3, 0.4], 0.62), ror([[11, -0.3, 0.4], [14.6, 0.3, 0.3], [17.4, 3.4, 0.1], [19, 8, -0.2], [20.4, 13, -0.4]], 0.62, TRA, 18, 10), ror([[-H - 0.4, -0.4, 0.4], [-H - 0.55, 3, 0.4], [-H - 0.5, 6.4, 0.4]], 0.5, TRA, 8, 10), ror([[-H - 0.5, 10.8, 0.4], [-H - 0.8, 12.6, 0.2], [-H - 1.2, 14.6, 0]], 0.5, TRA, 8, 10));
  // Skrovets sida framtill, planka för planka upp mot stäven.
  for (let i = 0; i < 12; i++) { const v = 0.8 + i * 0.98, u0 = 15.1 + Math.min(1, i * 0.1), u1 = 15.6 + 3.2 * mjuk(i / 9) + i * 0.06; lagg(pa(farga(new THREE.CapsuleGeometry(0.46, Math.max(0.1, u1 - u0), 3, 8), (x, y, z) => TRA(x + i * 3, y, z)), (u0 + u1) / 2, v, -0.6, [0, 0, P / 2 + 0.05], [1, 1, 2.9])); }
  lagg(...golv(-H + 0.1, 15.2, 0.2), ...golv(-H + 0.1, 7.75, 5.8), ...golv(13.85, 16, 5.8), ...golv(-H + 0.1, 16.8, 11.45));
  // Spant: revbenen som är kvar av sidan som har rasat. De är avbrutna och låga, så att de inte skymmer.
  for (const [u, h] of [[-14.6, 0.9], [-11.2, 0.5], [-7.4, 1.1], [-3, 0.6], [1.2, 0.9], [6.4, 0.5], [9.6, 0.8], [13.4, 1.3]]) lagg(ror([[u, -0.5, 1], [u + 0.05, 0, 1.75], [u + 0.1, 0.2 + h * 0.5, 2.05], [u + 0.1, 0.2 + h, 2.1]], 0.2, TRA, 7, 8));
  for (const u of [-15.2, -10.5, 0, 9.7, 14.9]) lagg(ror([[u, 0.4, BAK + 0.6], [u, 3, BAK + 0.32], [u, 7, BAK + 0.3], [u, 11.3, BAK + 0.3]], 0.17, '#7a5236', 10, 7));
  // Väggarna mellan rummen: en stolpe upptill och nedtill, och en rund karm runt öppningen.
  for (const u of VRAK.vagg) for (const [n, t, m] of [[0.4, 5.6, 3.1], [6, 11.2, 8.5]] as const) {
    // Karmen är avsågad framtill som resten av skrovet, annars står den som en stolpe framför hundarna när ubåten far igenom.
    const f = u > 0 ? '#a86f42' : MORKMASSING;
    lagg(pa(ring(1, 0.1, f, 2 * (P - KARM), [8, 30]).rotateZ(KARM - P), u, m, -0.75, [0, P / 2, 0], [2.3, 2.2, 2]));
    for (const s of [-1, 1]) lagg(pa(boll(0.21, f, 10), u, m + s * 2.2 * sin(KARM), -0.75 + 2.3 * cos(KARM), [0, 0, 0], [0.95, 0.5, 1]));
    for (const [a, b] of [[n, m - 2.05], [m + 2.05, t]]) lagg(lada(0.42, b - a + 0.2, FRAM - BAK - 0.3, TRA, 0.1).translate(u, (a + b) / 2, (FRAM + BAK) / 2 - 0.1));
    lagg(ande(u, n + 0.25, FRAM - 0.1, 0.24), ande(u, t - 0.2, FRAM - 0.1, 0.24));
  }
  // Aktern: karmen runt det stora fönstret.
  lagg(pa(ring(1, 0.11, MASSING, 2 * P, [8, 30]), -H - 0.35, 8.6, -0.5, [0, P / 2, 0], [2.3, 2.1, 2.4]));
  // Runda gluggar mot havet utanför.
  for (const [u, v] of [[-13, 3.7], [-9, 3.7], [-3.6, 3.9], [3.4, 3.9], [7.6, 3.7], [13, 3.7], [6.8, 9.3], [14, 9.3], [-9.2, 9.6]]) lagg(kantad(pa(boll(0.6, '#8fe6ff', 14), u, v, BAK + 0.3, [0, 0, 0], [1, 1, 0.22]), 0), pa(ring(0.62, 0.12, MASSING), u, v, BAK + 0.42), pa(bjalke([-0.6, 0, 0], [0.6, 0, 0], 0.05, MORKMASSING), u, v, BAK + 0.45), pa(bjalke([0, -0.6, 0], [0, 0.6, 0], 0.05, MORKMASSING), u, v, BAK + 0.45));

  // Lastrummet där ubåten sitter: tunnor och en låda.
  lagg(pa(tunna(0.62, 1.5), -14.7, 0.5, -2.2), pa(tunna(0.62, 1.5), -13.3, 0.5, -2.5), pa(tunna(0.6, 1.45), -14, 2, -2.4), pa(tunna(0.6, 1.4), -7.6, 1.05, -2.4, [0, 0.4, P / 2]), pa(lada(1.4, 1.3, 1.2, TRA, 0.14), -9.4, 1.15, -2.6, [0, 0.25, 0.03]));
  // Kabyssen: en spis med rör, en hylla med burkar och en tallrik som sitter fast av gammal vana.
  lagg(pa(svarv([[0, 0], [0.75, 0], [0.8, 0.9], [0.9, 1], [0.9, 1.12], [0, 1.14]], (_x, y) => (y > 0.98 ? '#8593b0' : '#4a5270'), 16), -4.4, 0.45, -2.3), ror([[-4.4, 1.5, -2.8], [-4.4, 3.4, -3], [-4.1, 4.4, -3], [-4.1, 5.6, -3]], 0.17, '#5b6786', 10, 8), pa(svarv([[0, 0], [0.36, 0], [0.42, 0.36], [0.46, 0.4], [0, 0.42]], '#e0701c', 14), -4.25, 1.58, -2.2));
  lagg(pa(piller(0.09, 2.6, '#7a5236'), 0.4, 2.35, BAK + 0.75, [0, 0, P / 2], [1, 1, 3.4]), ...[-0.7, -0.1, 0.55, 1.2].map((a, i) => pa(svarv([[0, 0], [0.2, 0], [0.23, 0.3], [0.13, 0.42], [0.15, 0.52], [0, 0.54]], [KORALL[4], '#ffb3dc', '#ffd84d', '#b48cf2'][i], 11), 0.4 + a, 2.46, BAK + 0.8)));
  // Kanonrummet, med kanonen, kulorna och en rulle rep.
  lagg(pa(svarv([[0, -0.1], [0.42, 0], [0.46, 0.3], [0.38, 0.9], [0.3, 1.9], [0.38, 2.05], [0.36, 2.2], [0.2, 2.2], [0.18, 1.9], [0, 1.88]], (_x, y) => (y > 2.02 || Math.abs(y - 0.9) < 0.08 ? MORKMASSING : '#4a5270'), 16), 14.4, 1.35, -2.3, [0, 0, P / 2 + 0.06]), lada(1.5, 0.5, 0.9, TRA, 0.14).translate(13.7, 0.95, -2.3), ...[-0.5, 0.5].flatMap((a) => [pa(ring(0.24, 0.1, '#5f3d26'), 13.7 + a, 0.72, -1.8)]), ...[[0, 0], [0.42, 0], [0.84, 0], [0.21, 0.36], [0.63, 0.36], [0.42, 0.72]].map(([a, b]) => pa(boll(0.22, '#3b4058', 10), 6.4 + a, 0.75 + b, -2.5)));
  for (let i = 0; i < 4; i++) lagg(pa(ring(0.5 - i * 0.03, 0.11, '#d9b27a', 2 * P, [6, 20]), 9, 0.6 + i * 0.18, -2.5, [P / 2, 0, 0]));
  lagg(pa(ring(0.62, 0.17, '#5f3d26', 2 * P, [6, 11]), 6.2, 5.38, -0.5, [P / 2, 0, 0]), kantad(pa(cyl(0.6, 0.6, 0.1, '#1a1022', 14), 6.2, 5.4, -0.5), 0));
  // Kaptenens hytt: skrivbord med jordglob, sjökort och en matta.
  lagg(pa(lada(1.9, 0.16, 1.1, '#a86f42', 0.07), -8.6, 7.5, -2.5), ...[-0.75, 0.75].map((a) => pa(cyl(0.1, 0.13, 1.4, '#7a5236', 9), -8.6 + a, 6.75, -2.5)), pa(boll(0.42, (x, y, z) => (brus(x * 4, y * 4, z * 4) > 0.52 ? '#66c98a' : '#3f9fe0'), 16), -8.9, 8.15, -2.5), pa(ring(0.5, 0.04, MASSING), -8.9, 8.15, -2.5, [0, 0.4, 0.4]), pa(cyl(0.1, 0.26, 0.12, MASSING, 12), -8.9, 7.65, -2.5));
  lagg(...tavla(-11.4, 9.5, 1.7, 1.3, 0.08, (x, y) => (Math.abs(x * 0.9 - y) < 0.09 || Math.abs(x + y - 0.5) < 0.1 ? '#e0301c' : brus(x * 2, y * 2, 3) > 0.5 ? '#f4ead2' : '#d9c08a')));
  // Salongen: tavlor på kaptenens släktingar, fiskar allihop.
  const fisk = (f: string) => (x: number, y: number) => { const k = Math.hypot(x * 1.25 + 0.12, y * 2); return Math.hypot(x + 0.35, y - 0.1) < 0.09 ? '#15131a' : k < 0.72 || (x > 0.42 && Math.abs(y) < (x - 0.42) * 1.5 && x < 0.75) ? f : '#31527a'; };
  lagg(...tavla(-3.2, 9, 1.35, 1.6, -0.1, fisk('#ff8a3c')), ...tavla(-0.4, 9.4, 1.5, 1.25, 0.14, fisk('#ffd23f')), ...tavla(2.6, 9, 1.35, 1.6, -0.05, fisk('#ff8fc0')));
  // På däck: relingen, masten med sin korg, rår, vant och några som har flyttat in.
  for (let u = -15.6; u < 17; u += 1.55) lagg(pa(svarv([[0.11, 0], [0.16, 0.2], [0.09, 0.45], [0.15, 0.75], [0.1, 1], [0, 1.02]], '#b57a48', 9), u, 11.75, FRAM - 0.4));
  lagg(bjalke([-15.9, 12.85, FRAM - 0.4], [1.6, 12.8, FRAM - 0.4], 0.15), bjalke([3.6, 12.8, FRAM - 0.4], [17.4, 13, FRAM - 0.6], 0.15));
  lagg(ror([[-1, 11.4, -1], [-0.9, 15, -1], [-0.6, 19, -1], [-0.3, 21.6, -1]], 0.42, TRA, 12, 11), svarv([[0.3, 0], [0.95, 0.1], [1.15, 0.9], [1.02, 0.92], [0.85, 0.2], [0, 0.2]], TRA, 16).translate(-0.55, 18.8, -1), bjalke([-4.6, 16.2, -0.5], [3.4, 17.4, -0.6], 0.2), ror([[8.6, 11.4, -1], [8.9, 13, -1], [9.5, 14.4, -1]], 0.38, TRA, 8, 11), bjalke([10.4, 12.1, -0.4], [17.6, 13.8, -1], 0.32), bjalke([19.8, 12.4, -0.4], [25, 15.6, -0.4], 0.26));
  for (const [a, b] of [[-8.4, -1.4], [-6.9, -1.2], [-5.4, -1]]) lagg(kantad(ror([[a, 12.8, FRAM - 0.4], [(a + b) / 2, 15.4, 0.1], [b, 18.6, -0.8]], 0.05, '#d9b27a', 8, 5), 0.6));
  for (let i = 1; i < 6; i++) { const f = i / 6.5, y = 12.8 + 5.8 * f; lagg(kantad(bjalke([-8.4 + 7 * f, y, FRAM - 0.4 - 2.5 * f], [-5.4 + 4.4 * f, y, FRAM - 0.4 - 2.5 * f], 0.04, '#d9b27a'), 0.6)); }
  lagg(...[[-12.6, 11.75, 0.6, 1], [4.4, 11.75, 0.2, 3], [12.6, 11.75, 0.7, 0]].flatMap(([u, v, w, f]) => [pa(rorsvamp(0.85, KORALL[f], f + 2), u, v, w), pa(anemon(0.3, KORALL[(f + 2) % 6], f), u + 0.9, v, w + 0.3)]), ...[[-10, 12], [7, 12], [15, 12]].flatMap(([u, v]) => sjogras(0.9, u, 5).map((g) => pa(g, u, v - 0.2, 0.7))));
  // Galjonsfiguren: en förgylld sjöhäst.
  lagg(ror([[20.9, 11, -0.4], [21.5, 9.8, -0.4], [21.1, 8.6, -0.4], [20.3, 8.2, -0.4], [20, 8.7, -0.4], [20.4, 9, -0.4]], 0.24, MASSING, 16, 9), pa(boll(0.46, MASSING, 12), 21, 11.3, -0.4), pa(boll(0.3, MASSING, 10), 21.6, 11.2, -0.4, [0, 0, -0.2], [1.7, 0.8, 0.8]), ...[0, 1, 2, 3].map((i) => pa(boll(0.13, MORKMASSING, 7), 20.6 + i * 0.02, 11.7 - i * 0.42, -0.4)), kantad(pa(boll(0.09, '#15131a', 7), 21.2, 11.42, 0.02), 0));
  return samman(ut);
}
/** Seglet: trasigt nertill, och det böljar i strömmen. Flaggan har ett hundben i stället för dödskalle. */
function tyg(): G {
  const n = 22, m = 12, segel = new THREE.PlaneGeometry(1, 1, n, m), p = segel.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i) + 0.5, b = 0.5 - p.getY(i), trasa = b * (1 - 0.38 * Math.abs(sin(a * 9.4)) * b - 0.16 * slump(Math.round(a * n), 4) * b); p.setXYZ(i, -4.3 + a * 7.4 + trasa * 0.7, 16.1 + a * 1.15 - trasa * 4.4, -0.3 + sin(a * P) * sin(Math.min(1, b * 1.2) * P * 0.8) * 1.2); }
  segel.computeVertexNormals();
  const c = new THREE.Color(), flagga = new THREE.PlaneGeometry(2.3, 1.4, 16, 9);
  return samman([vajande(farga(segel, (x, y) => (Math.abs(((x * 1.35 + y * 0.2) % 1.4) - 0.2) < 0.05 ? '#cdbb98' : brus(x * 1.6, y * 1.6, 4) > 0.64 ? '#d8c8a4' : '#f4ead2')), 5, 0.02), vajande(farga(flagga, (x, y) => { const q = x + 0.1; return c.set(Math.min(Math.hypot(Math.abs(q) - 0.52, Math.abs(y) - 0.13) - 0.17, Math.max(Math.abs(q) - 0.52, Math.abs(y) - 0.1)) < 0.02 ? '#fff6e2' : '#2f2a4a'); }).translate(1.25, 0, 0), 2, 0.05).translate(-0.3, 21, -1)]);
}

/** Vraket med allt som rör sig i det. `g` vrids runt kölen. */
export class Vrakvy {
  readonly g = new THREE.Group();
  /** Allt i rummen. På långt håll syns bara skrovet, som en skugga i diset. */
  readonly inne = new THREE.Group();
  /** Konturen runt skrovet. Den syns inte långt bort i diset. */
  readonly linjen: THREE.Object3D;
  private dorrar: Flock;
  private luckan: Flock;
  private fonstret: Flock;
  private lyktor: Flock;
  private kista: THREE.Group;
  private hangmatta: Flock;
  private krona: THREE.Group;
  private skrammel = 0;
  /** Hur mycket dörren till kaptenens hytt står på glänt medan bläckfisken håller i den. */
  glant = 0;
  private sving: { v: number; fart: number }[] = Array.from({ length: 7 }, () => ({ v: 0, fart: 0 }));

  constructor(rot: THREE.Object3D, private u: Ubat) {
    const c = new THREE.Color(), del = (g: THREE.Object3D) => (this.g.add(g), g);
    rot.add(this.g);
    this.g.add(this.inne);
    // Vraket är öppet mot oss. Däcken ska inte lägga rummen i skugga, det mörka görs av `morker`.
    const skrov = del(vrak(fast()));
    this.linjen = skrov.children[1];
    skrov.traverse((o) => (o.castShadow = false));
    const duk = vrak(tyg(), 0.03);
    (duk.children[0] as THREE.Mesh).material = vrakdubbel;
    duk.traverse((o) => (o.castShadow = false));
    del(duk);
    // Dörrarna är runda och tunga, med ett öga av glas i mitten. Gångjärnen sitter i bakkanten.
    this.dorrar = new Flock(samman([pa(svarv([[0, -0.12], [0.94, -0.12], [1, 0], [0.94, 0.12], [0, 0.12]], (x, y, z) => (Math.hypot(x, z) > 0.86 ? MASSING : TRA(x * 2, y, z * 5)), 26), 0, 0, 1.75, [0, 0, P / 2], [2, 1, 1.75]), ...[-0.95, 0.95].map((y) => pa(piller(0.09, 2.3, MORKMASSING), 0.16, y, 1.75, [P / 2, 0, 0])), pa(boll(0.4, '#8fe6ff', 12), 0, 0, 1.75, [0, 0, 0], [0.42, 1, 1]), pa(ring(0.42, 0.1, MASSING), 0, 0, 1.75, [0, P / 2, 0], [1, 1, 2.4]), ...[-1, 1].map((s) => pa(cyl(0.14, 0.14, 0.7, '#8593b0', 9), 0, s * 1.1, 0.12))]), 2, 0.04, undefined, vrakfarg);
    // Lastluckan i två halvor, med mässingsband och nitar.
    this.luckan = new Flock(samman([...[0, 1, 2, 3, 4].map((i) => pa(farga(new THREE.CapsuleGeometry(0.29, 2.5, 3, 8), (x, y, z) => TRA(x + i * 7, y, z)), 1.5, 0, BAK + 0.95 + i * 0.86, [0, 0, P / 2], [0.55, 1, 1.5])), ...[0.6, 2.4].map((x) => pa(piller(0.1, 4, MORKMASSING), x, 0.17, -0.85, [P / 2, 0, 0], [1.6, 1, 0.8])), pa(ring(0.22, 0.06, MASSING), 2.6, 0.24, FRAM - 0.9, [P / 2, 0, 0])]), 2, 0.04, undefined, vrakfarg);
    // Akterfönstret öppnar sig som en mun: en halva uppåt och en neråt.
    this.fonstret = new Flock(samman([pa(farga(new THREE.TorusGeometry(1, 0.1, 7, 22, P), MASSING), 0, -2, 0, [0, P / 2, 0], [2.1, 2, 1.6]), pa(piller(0.1, 3.9, MASSING), 0, -1.98, 0, [P / 2, 0, 0]), ...[-1, 0, 1].map((k) => pa(piller(0.055, 1.7 - Math.abs(k) * 0.25, MORKMASSING), 0, -1.15, k * 1.05)), kantad(pa(farga(new THREE.SphereGeometry(1, 18, 8, 0, 2 * P, 0, P / 2), (_x, y) => c.set(y > 0.5 ? '#c9f4ff' : '#8fe6ff')), 0, -2, 0, [0, 0, 0], [0.05, 1.9, 2]), 0)]), 2, 0.035, undefined, vrakfarg);
    // Lyktor i kedjor från taket.
    this.lyktor = new Flock(samman([ror([[0, 0, 0], [0, -0.4, 0], [0, -0.85, 0]], 0.035, '#8593b0', 3, 5), svarv([[0, -1.62], [0.24, -1.6], [0.26, -1.52], [0.2, -1.48]], MORKMASSING, 12), svarv([[0.17, -1.5], [0.23, -1.28], [0.17, -1.06]], '#ffe9a0', 12), svarv([[0.2, -1.06], [0.25, -1.02], [0.1, -0.86], [0, -0.84]], MORKMASSING, 12)]), 4, 0.03, undefined, vrakfarg);
    this.hangmatta = new Flock(samman([pa(farga(new THREE.SphereGeometry(1, 18, 8, 0, 2 * P, P / 2, P / 2), (x) => (Math.floor((x + 1) * 5) % 2 ? '#f4ead2' : '#ff7d73')), 0, -1.3, 0, [0, 0, 0], [1.35, 0.55, 0.6]), ...[-1, 1].flatMap((s) => [-0.3, 0, 0.3].map((d) => kantad(ror([[s * 1.3, -1.28, d], [s * 1.5, -0.8, d * 0.5], [s * 1.62, 0, 0]], 0.03, '#d9b27a', 5, 5), 0.6)))]), 2, 0.035, undefined, vrakfarg);
    // Ljuskronan i salongen.
    this.krona = del(vrak(samman([ror([[0, 0, 0], [0, -0.5, 0], [0, -0.95, 0]], 0.04, '#8593b0', 3, 5), pa(ring(0.85, 0.07, MASSING, 2 * P, [7, 26]), 0, -1.15, 0, [P / 2, 0, 0]), pa(boll(0.18, MASSING, 10), 0, -1, 0), ...[0, 1, 2, 3, 4, 5].flatMap((i) => { const a = (i / 6) * 2 * P, x = cos(a) * 0.85, z = sin(a) * 0.85; return [bjalke([0, -1, 0], [x, -1.15, z], 0.03, MASSING), pa(piller(0.07, 0.2, '#fffaf0'), x, -0.98, z), kantad(pa(boll(0.085, '#ffd84d', 7), x, -0.76, z, [0, 0, 0], [0.8, 1.5, 0.8]), 0)]; })]), 0.03)) as THREE.Group;
    this.krona.position.set(-0.6, 11.15, -1.9);
    // Kistan med guldet. Locket står på glänt.
    const B = 1.25;
    this.kista = del(vrak(samman([
      lada(2 * B, 0.95, 1.7, TRA, 0.14).translate(0, 0.52, 0), pa(farga(new THREE.CylinderGeometry(0.85, 0.85, 2 * B, 14, 1, false, 0, P), (x, y, z) => TRA(x + 3, y, z)), 0, 1.12, -0.62, [0.75, 0, P / 2], [0.8, 1, 1]), ...[-0.8, 0, 0.8].map((x) => lada(0.2, 1, 1.78, MASSING, 0.05).translate(x, 0.52, 0)),
      ...Array.from({ length: 26 }, (_, i) => pa(cyl(0.15, 0.15, 0.05, i % 5 ? MASSING : '#ffe9a0', 9), (slump(i, 1) - 0.5) * 2.1, 1.02 + slump(i, 2) * 0.2, (slump(i, 3) - 0.4) * 1.1, [slump(i, 4) * 1.4, 0, slump(i, 5) * 1.2])), pa(ring(0.16, 0.06, MORKMASSING), 0, 0.62, 0.9),
    ]))) as THREE.Group;
    this.kista.position.set(0, KISTA.topp - 1.65, -0.3);
    this.inne.add(this.dorrar.g, this.luckan.g, this.fonstret.g, this.lyktor.g, this.hangmatta.g, this.krona, this.kista);
  }

  rita(_t: number, dt: number) {
    const { u, g } = this, o = new THREE.Object3D();
    g.position.set(VRAK.x + u.glid.x, VRAK.y + u.glid.y, VRAK.z);
    g.rotation.z = u.rull;
    g.visible = u.glid.y > -33;
    if (!g.visible) return;
    this.skrammel = Math.max(0, this.skrammel - dt);
    // Det som hänger i taket pekar neråt vart än vraket lutar, med lite eftersläng.
    this.sving.forEach((s, i) => { const h = Math.min(dt, 0.04); s.fart += ((-u.rull - s.v) * (20 + i * 3) - s.fart * 1.3) * h; s.v += s.fart * h; });
    const dorr = [mjuk(u.luckor[0].oppen), Math.max(this.glant, mjuk(u.luckor[2].oppen))];
    dorr.forEach((v, i) => { const l = LUCKOR[i * 2], sv = v * 1.62 + Math.sin(v * P) * 0.12; o.position.set(l.u, l.v, BAK + 1); o.rotation.set(0, i ? -sv : sv, 0); o.scale.setScalar(1); o.updateMatrix(); this.dorrar.m.setMatrixAt(i, o.matrix); });
    this.dorrar.klar();
    // Takluckan slår upp. Vänstra halvan lägger sig platt på däcket, för ubåten ska över den. Den högra lutar sig mot skrovet.
    const lo = mjuk(u.luckor[1].oppen), studs = Math.sin(Math.min(1, Math.max(0, u.luckor[1].oppen - 0.72) / 0.28) * P) * 0.1;
    [0, 1].forEach((i) => { o.position.set(i ? 13.8 : 7.8, 5.85, 0); o.rotation.set(0, i ? P : 0, lo * (i ? 1.95 : 2.92) - studs); o.updateMatrix(); this.luckan.m.setMatrixAt(i, o.matrix); });
    this.luckan.klar();
    const fv = mjuk(u.luckor[3].oppen) * 2.1;
    [0, 1].forEach((i) => { o.position.set(-VRAK.halv - 0.35, 8.6 + (i ? -2 : 2), -0.5); o.rotation.set(i ? P : 0, 0, (i ? 1 : -1) * fv); o.updateMatrix(); this.fonstret.m.setMatrixAt(i, o.matrix); });
    this.fonstret.klar();
    ([[-11, 5.5, -1.9], [2.6, 5.5, -1.9], [8.6, 11.1, -1.7], [-10.4, 11.1, -1.7]] as P3[]).forEach((p, i) => { o.position.set(...p); o.rotation.set(0, 0, this.sving[i].v); o.updateMatrix(); this.lyktor.m.setMatrixAt(i, o.matrix); });
    this.lyktor.klar();
    ([[7.6, 10.2, -2.3], [12.4, 9.9, -2.3]] as P3[]).forEach((p, i) => { o.position.set(...p); o.rotation.set(0, 0, this.sving[4 + i].v * 0.6); o.updateMatrix(); this.hangmatta.m.setMatrixAt(i, o.matrix); });
    this.hangmatta.klar();
    this.krona.rotation.z = this.sving[6].v;
    this.kista.position.x = u.kista.u;
    this.kista.rotation.z = -u.kista.fart * 0.03;
  }
}
const vrakdubbel = vrakfarg.clone();
vrakdubbel.onBeforeCompile = vrakfarg.onBeforeCompile;
vrakdubbel.customProgramCacheKey = () => 'vrakdubbel';
vrakdubbel.side = THREE.DoubleSide;
