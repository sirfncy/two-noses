import * as THREE from 'three';
import { INST } from '../installningar';
import { brus } from '../karaktarer/pals';
import type { Fjallet } from '../regler/fjallet';
import { HALS, rullar, vallhojd, type Kulbana, type Rullage } from '../regler/kulan';
import type { Handelse } from '../regler/varld';
import { FJALL } from '../varldar/norrskensfjallet';
import type { Kallpensel } from './fjall';
import { IS, kallt, SNO } from './fjallfarg';
import { Narflock, type Klumpar } from './fjallflock';
import type { Snorok } from './fjallhund';
import { Golvtass } from './fjalltecken';
import { driva, slata, svarva } from './fjallvaxt';
import { boll, farga, ihop, kantad, pa, prick, ror, sak, slump } from './former';
import type { P3 } from './mjuk';
import { avsno, snonat } from './snovy';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, V3 = THREE.Vector3, KOL = '#2b3352', KVIST = '#6b4a34', K = INST.fjall.kula;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); }, mot = (a: number, b: number, f: number) => a + (b - a) * f;
const bland = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), klam(t));

/** I scenen dit står reglerna still. Då säger scenen vad klockan är, och huvudet ramlar av precis så att det är där det ska vara när kapitlet börjar. */
export const kulfilm: { tid: number | null } = { tid: null };

/** Huvudet: en knölig snöboll. */
function snoboll(r: number): G {
  const g = new THREE.SphereGeometry(1, 38, 26).toNonIndexed().deleteAttribute('uv'), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = (0.955 + brus(x * 2.1 + 3, y * 2.1, z * 2.1) * 0.07 + brus(x * 5 + 9, y * 5, z * 5) * 0.02) * r; p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals();
  // Ingen skugga målas in, för den snurrar med. Bara fläckar av packad snö, så att man ser att den rullar.
  return farga(slata(g), (x, y, z) => { const n = brus((x / r) * 2.6 + 5, (y / r) * 2.6, (z / r) * 2.6); return n > 0.64 ? SNO.skugga : n > 0.54 ? SNO.mellan : '#ffffff'; });
}
/** En punkt på huvudet: så långt åt sidan och uppåt från mitten av ansiktet. */
const vid = (x: number, y: number, r: number) => { const l = Math.hypot(x, y), a = l / K.r, s = l ? Math.sin(a) / l : 0; return new V3(x * s, y * s, Math.cos(a)).multiplyScalar(r); };
/** Ansiktet: en lång krokig morot, kolbitar och tre kvistar till lugg. `yr` har spiraler till ögon och en mun som går i vågor. */
function ansikte(yr: boolean): G {
  const g: G[] = [], r = K.r * 0.99, kol = (x: number, y: number, s: number, platt = 0.7) => { const p = vid(x, y, r); return pa(boll(1, KOL, 12), 0, 0, 0, [0, 0, 0], [s, s * 1.12, s * platt]).applyMatrix4(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), p.clone().normalize()), new V3(1, 1, 1))); };
  const nasa = vid(0.02, -0.02, r * 0.96), morot = svarva([[0.001, 1.08], [0.05, 0.98], [0.1, 0.74], [0.155, 0.42], [0.21, 0.12], [0.2, 0], [0.001, 0]], (_x, y) => (Math.sin(y * 21) > 0.86 ? '#d8651f' : y > 0.8 ? '#f79a4a' : '#f07f2e'), 14), mp = morot.attributes.position;
  for (let i = 0; i < mp.count; i++) { const y = mp.getY(i); mp.setX(i, mp.getX(i) + 0.1 * y * y); }
  morot.computeVertexNormals();
  g.push(morot.applyMatrix4(new THREE.Matrix4().compose(nasa, new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), nasa.clone().normalize()), new V3(1.12, 1.05, 1.12))));
  for (const s of [-1, 1]) {
    if (yr) {
      // En spiral av kol.
      const varv = Array.from({ length: 22 }, (_, i) => { const a = i * 0.62 * s, q = 0.035 + i * 0.0135; return vid(s * 0.52 + Math.sin(a) * q, 0.44 + Math.cos(a) * q, r + 0.03).toArray() as P3; });
      g.push(ror(varv, 0.036, KOL, 60, 6));
    } else g.push(kol(s * 0.5, 0.44, 0.2), pa(boll(0.05, '#ffffff', 8), ...(vid(s * 0.5 - 0.06, 0.53, r + 0.13).toArray() as P3)));
    // Ögonbrynen är två kvistar: förskräckta när det snurrar och glada annars.
    const bryn = yr ? [[0.28, 1.0], [0.52, 0.94], [0.76, 0.76]] : [[0.24, 0.8], [0.5, 0.95], [0.78, 0.82]];
    g.push(ror(bryn.map(([x, y]) => vid(x * s, y, r + 0.03).toArray() as P3), 0.05, KVIST, 8, 6));
    // Röda kinder.
    const kind = vid(s * 0.86, -0.12, r * 0.985);
    g.push(prick(kind, kind.clone().normalize(), 0.2, '#ffc2cb', 14));
  }
  const mun = yr ? [-0.42, -0.21, 0, 0.21, 0.42].map((x, i): [number, number] => [x, -0.62 + (i % 2 ? 0.09 : -0.05)]) : [-0.5, -0.34, -0.17, 0, 0.17, 0.34, 0.5].map((x): [number, number] => [x, -0.72 + x * x * 1.05]);
  for (const [x, y] of mun) g.push(kol(x, y, 0.092, 0.75));
  // Luggen.
  for (const [x, l, lut] of [[-0.16, 0.42, -0.5], [0.04, 0.56, 0.05], [0.22, 0.4, 0.55]]) { const p = new V3(x, Math.sqrt(1 - (x / K.r) ** 2) * K.r - 0.08, 0.1); g.push(ror([[p.x, p.y, p.z], [p.x + lut * l * 0.35, p.y + l * 0.6, p.z + 0.03], [p.x + lut * l, p.y + l, p.z]], 0.045, KVIST, 7, 6)); }
  return ihop(g.map((q) => { const u = q.index ? q.toNonIndexed() : q; u.deleteAttribute('uv'); return kantad(u, 1); }));
}
/** En arm: en gren med tre fingrar. Den växer åt höger från axeln. */
function arm(s: number): G {
  const m = (p: P3[]) => p.map(([x, y, z]): P3 => [x * s, y, z]), farg = (x: number) => bland('#543a2e', '#8a6248', Math.abs(x) * 0.35 + 0.1);
  return ihop([ror(m([[-0.3, -0.12, 0], [0.45, 0.16, 0.05], [1.05, 0.62, 0.02], [1.75, 1.02, 0.12], [2.1, 1.5, 0.1]]), 0.085, farg, 18, 7), ror(m([[1.62, 0.95, 0.1], [2.05, 1.08, 0.2], [2.4, 1.3, 0.2]]), 0.055, farg, 7, 6), ror(m([[1.82, 1.14, 0.12], [1.8, 1.5, 0.06], [1.68, 1.82, 0.08]]), 0.05, farg, 7, 6), ror(m([[0.86, 0.46, 0.03], [1.0, 0.86, -0.08], [1.24, 1.08, -0.12]]), 0.042, farg, 6, 6)].map((q) => kantad(q, 0.9)));
}

/** Repor i isen där huvudet rullar fram och tillbaka, vitast i mitten. */
const reporna = kallt('kulspar', `
float w=abs(vP_.z-(${FJALL.kula.z.toFixed(2)})),ut=smoothstep(1.25,.25,w+(n3(vP_*1.4)-.5)*.5);
float r1=n3(vec3(vP_.x*.22,2.,vP_.z*7.)),r2=n3(vec3(vP_.x*.3+9.,5.,vP_.z*15.)),sn=n3(vec3(vP_.x*1.3,8.,vP_.z*2.4));
float a=smoothstep(.56,.66,r1)*.75+smoothstep(.6,.7,r2)*.55+smoothstep(.5,.72,sn)*.5+.16;
diffuseColor.rgb=mix(${`vec3(.93,.975,1.)`},vec3(1.),smoothstep(.5,.7,sn));diffuseColor.a=clamp(a,0.,.92)*ut;
glod=vec3(.09,.11,.13);`, { huvud: 'varying vec3 vP_;', horn: ['varying vec3 vP_;\n', 'vP_=(modelMatrix*vec4(position,1.)).xyz;'] });
reporna.transparent = true;
reporna.depthWrite = false;

/** Vallens krona ligger så här långt från mitten. */
const kronan = (d: Kulbana) => d.platt + K.vall * Math.sin(1.36);
/** Så högt ligger snön i en vall, räknat från isen. `x` är avståndet från mitten, `w` hur långt från huvudets väg det är och `s` vilken sida. */
function vallsno(d: Kulbana, s: number, x: number, w: number) {
  const krona = kronan(d), inne = vallhojd(d, x, d.z + w), ute = klam((x - krona) / 3.4), falloff = 1 - mjukt((Math.abs(w) - 3.6) / 2.6), oj = (brus(x * 0.5 + 7, 2, w * 0.45 + s * 3) - 0.5) * 0.9 + (brus(x * 1.4, 6, w * 1.2) - 0.5) * 0.24;
  // Där huvudet rullar är det slätt. Runt om är kronan ojämn.
  const lugn = klam((Math.abs(w) - 1.7) / 1.6) * klam((x - d.platt) / 2.4);
  const topp = x > krona ? mot(vallhojd(d, krona, d.z + w), 1.5 * falloff, mjukt(ute)) + 0.34 * Math.sin(Math.min(1, ute * 3) * P) * falloff : inne;
  return topp + oj * falloff * Math.max(lugn, klam(ute * 3));
}
/** Snön som renarna springer på när de tar vägen över en vall. Utanför vallarna är svaret långt under marken. */
export const vallyta = (d: Kulbana, x: number, z: number) => (Math.abs(x) < d.platt + 0.4 || Math.abs(x) > 14.5 || Math.abs(z - d.z) > 6.4 ? -99 : d.y + vallsno(d, Math.sign(x), Math.abs(x), z - d.z));

/** En snövall: rullad som insidan av ett rör, med en mjuk krona och en lång sluttning ut mot fjällväggen. */
function vall(d: Kulbana, s: number): G {
  const NX = 40, NZ = 34, x0 = d.platt + 0.2, x1 = 14.6, halv = 6.6, T: number[] = [], I: number[] = [], C: number[] = [], krona = kronan(d);
  for (let i = 0; i <= NX; i++) for (let k = 0; k <= NZ; k++) {
    // Tätare där det svänger som mest.
    const f = i / NX, x = x0 + (x1 - x0) * (f < 0.62 ? (f / 0.62) * 0.46 : 0.46 + ((f - 0.62) / 0.38) * 0.54), w = -halv + (2 * halv * k) / NZ, h = vallsno(d, s, x, w), kant = Math.min(1, (halv - Math.abs(w)) / 0.7, (x - x0) / 0.35);
    // Kanten ner mot isen buktar, så att den inte blir ett streck.
    const bukt = (0.04 + 0.2 * brus(2.5, 4 + s, w * 0.75)) * (1 - klam((x - d.platt - 0.3) / 1.9));
    T.push(s * x, d.y + h - bukt - 0.12 * (1 - mjukt(kant)) - (h < 0.03 ? 0.05 : 0), d.z + w);
    const spar = (1 - mjukt((Math.abs(w) - 0.5) / 1.3)) * klam((krona + 0.2 - x) / 0.6), rep = brus(x * 0.6, 3, w * 7), c = bland(SNO.mellan, '#ffffff', 0.35 + h * 0.24 + (brus(x * 0.9, 1, w * 0.9) - 0.5) * 0.6);
    c.lerp(rep > 0.56 ? new THREE.Color('#ffffff') : bland(IS.ljus, IS.mellan, 0.55 + (rep - 0.4) * 1.6), spar * 0.72);
    C.push(c.r, c.g, c.b);
    if (i < NX && k < NZ) { const a = i * (NZ + 1) + k, b = a + NZ + 1; s > 0 ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(T, 3)).setAttribute('color', new THREE.Float32BufferAttribute(C, 3)).setIndex(I);
  g.computeVertexNormals();
  return g;
}

/** Isplätten i bild: huvudet som rullar, kroppen som famlar efter det, vallarna och tassarna där hundarna ska stå. */
export class Kulvy {
  private f: Fjallet;
  private d = FJALL.kula;
  private huvud = new THREE.Group();
  private yr: THREE.Object3D;
  private glad: THREE.Object3D;
  private armar: { g: THREE.Group; s: number }[];
  private tassar: Golvtass[];
  private vanta = 0;
  private skakar = 0;
  /** När huvudet sitter på kroppen kan det gömma en hund. Medan det rullar är det förbi så fort att inget titthål behövs. */
  private skymmer = { x: 0, z: 0, r: K.r * 0.9, botten: 0, topp: 0 };
  private forr = new V3();

  constructor(private vy: Varldsvy, kall: Kallpensel, private klumpar: Klumpar, private rok: Snorok) {
    this.f = vy.v.egna as Fjallet;
    const { d } = this, { x: bx, z: bz, r: br, h: bh } = d.kropp, y = d.y;
    this.yr = sak(ansikte(true), 0.034);
    this.glad = sak(ansikte(false), 0.034);
    this.huvud.add(avsno(snoboll(K.r), 0.05), this.yr, this.glad);
    vy.rot.add(this.huvud);
    vy.skymmare.push(this.skymmer, { x: bx, z: bz, r: br * 0.92, botten: y, topp: y + bh });
    // Kroppen är en stor boll som har sjunkit ner i snön till axlarna.
    const kropp = snonat([[[0, bh - br * 1.02, 0], [0, bh - br, 0.05], br * 1.02, br, 0.3], [[-br * 0.62, bh * 0.4, 0.1], [br * 0.62, bh * 0.4, 0.1], 0.95, 0.95, 0.5]], [[-br - 0.6, -0.5, -br - 0.6], [br + 0.6, bh + 0.4, br + 0.6]], 0.16);
    kall.lagg(bz, pa(kropp, bx, y, bz), ...[[-1.7, 1.5, 1.2, 0.5], [1.5, 1.8, 1.5, 0.42], [0.1, 2.3, 1.7, 0.36], [-2.4, 0.3, 1.1, 0.5], [2.5, 0.2, 1.1, 0.46]].map(([dx, dz, b, h], i) => pa(driva(b, h, b * 0.8, i + 21), bx + dx, y, bz + dz)));
    const knapp = (a: number): G => { const n = new V3(0, Math.sin(a), Math.cos(a)); return prick(new V3(bx, y + bh - br, bz).addScaledVector(n, br * 1.015), n, 0.19, KOL, 14); };
    vy.lagg(sak(ihop([knapp(0.62), knapp(0.94)].map((q) => kantad(q, 1))), 0.03), 0, 0, 0);
    Object.assign(vy.bitar.at(-1)!, { z: bz, d: 6 });
    this.armar = [-1, 1].map((s) => { const g = new THREE.Group(); g.add(sak(arm(s), 0.036)); g.position.set(bx + s * br * 0.74, y + 0.72, bz + 0.5); vy.rot.add(g); return { g, s }; });
    for (const s of [-1, 1]) kall.lagg(d.z, vall(d, s));
    // Den låga drivan vid kanten av klyftan.
    // Den är ihopblåst av några högar, olika stora, och hänger ut lite över kanten.
    const { x: [x0, x1], z: [z0, z1], h } = d.driva, zm = (z0 + z1) / 2, hogar: [number, number, number, number][] = [[0.02, 0.62, 0.05, 0.55], [0.13, 0.86, 0, 0.78], [0.24, 0.6, 0.1, 0.55], [0.36, 0.72, -0.04, 0.62], [0.47, 1.02, 0.02, 0.9], [0.58, 0.8, 0.12, 0.66], [0.7, 0.62, 0, 0.56], [0.82, 0.9, -0.05, 0.8], [0.94, 0.66, 0.08, 0.58]];
    kall.lagg(zm, snonat(hogar.map(([f, upp, dz, r]) => [[mot(x0 + 0.3, x1 - 0.3, f) - r * 0.55, y + h * upp - r * 0.86, zm + dz], [mot(x0 + 0.3, x1 - 0.3, f) + r * 0.6, y + h * upp - r * 0.92, zm + dz - 0.04], r * 0.92, r * 0.86, 0.3]), [[x0 - 0.8, y - 0.35, z1 - 0.9], [x1 + 0.8, y + h + 0.5, z0 + 0.9]], 0.17));
    // Reporna i isen.
    const spar = new THREE.Mesh(farga(new THREE.PlaneGeometry(2 * d.platt + 1.1, 2.9, 1, 1).rotateX(-P / 2), '#ffffff'), reporna);
    spar.receiveShadow = true;
    spar.renderOrder = -0.5;
    vy.lagg(spar, d.is.x, y + 0.042, d.z);
    const [liten, stor] = d.spar;
    this.tassar = [new Golvtass(vy, 'skall', liten, y, d.hit + 1.5, 1.3), new Golvtass(vy, 'klibb', stor, y, d.hit + 1.5, 1.5)];
    this.forr.set(...HALS(d));
  }
  handelse(h: Handelse) {
    const { rok, klumpar, vy } = this;
    if (h.typ === 'fjall:traff') {
      this.skakar = 1;
      for (let k = 0; k < 16; k++) { const a = (k / 16) * 2 * P; rok.puff([h.x, h.y, h.z], [Math.sin(a) * 2.6, 1.2 + slump(k, 1) * 1.6, Math.cos(a) * 2.2 + 1], 0.42, 0.8 + slump(k, 2) * 0.4, 0.75, 2.2); }
      for (let k = 0; k < 9; k++) { const a = slump(k, 5) * 6.3, r = 1.4 + slump(k, 6) * 1.8; klumpar.kasta([h.x, h.y, h.z], [h.x + Math.sin(a) * r, this.d.y + 0.05, h.z + Math.cos(a) * r], 1 + slump(k, 7), 0.6 + slump(k, 8) * 0.3, 0.12 + slump(k, 9) * 0.14); }
      vy.puff(h.x, h.y, h.z, '#ffffff', 18, 5);
    }
    if (h.typ === 'fjall:rycks') for (let k = 0; k < 8; k++) rok.puff([h.x + (slump(k, 3) - 0.5) * 0.8, h.y - 0.4, h.z], [(slump(k, 4) - 0.5) * 2, 0.8 + slump(k, 5), 3 + slump(k, 6) * 1.6], 0.2, 0.7, 0.6, 2.2, 1.4);
    if (h.typ === 'fjall:kulvander') for (let k = 0; k < 9; k++) klumpar.kasta([h.x + (slump(k, 1) - 0.5) * 0.6, h.y + 0.3, h.z + (slump(k, 2) - 0.5) * 2], [h.x - Math.sign(h.x) * (1.2 + slump(k, 3) * 2.6), this.d.y + 0.1, h.z + (slump(k, 4) - 0.5) * 3.4], 0.5 + slump(k, 5) * 0.7, 0.6 + slump(k, 6) * 0.3, 0.1 + slump(k, 7) * 0.16);
    if (h.typ === 'fjall:hemma') {
      this.skakar = 1.4;
      for (let k = 0; k < 14; k++) { const a = (k / 14) * 2 * P; rok.puff([h.x + Math.sin(a) * 1.3, h.y - 1.2, h.z + Math.cos(a) * 1.3], [Math.sin(a) * 2.4, 0.6 + slump(k, 1), Math.cos(a) * 2.4], 0.4, 0.9, 0.7, 2.2); }
    }
  }
  rita(t: number, dt: number) {
    const { d, huvud, forr } = this, q = this.f.kulan, film = kulfilm.tid !== null, tid = kulfilm.tid ?? q.tid, hemma = film ? tid < -K.faller : q.hemma, flyger = !film && q.lost && !q.hemma;
    const l: Rullage = film ? rullar(d, tid) : q.nu();
    huvud.position.set(l.x, l.y, l.z);
    Object.assign(this.skymmer, { x: l.x, z: l.z, botten: l.y - K.r, topp: hemma ? l.y + K.r * 0.85 : -99 });
    huvud.visible = l.z > Narflock.bak - 2 && l.z < Narflock.fram + 2;
    this.skakar = Math.max(0, this.skakar - dt * 1.6);
    // Innan det ramlar av vickar det på halsen, mer och mer. När det har kommit hem nickar det och tittar efter hundarna.
    const vicka = film && hemma ? klam((tid + K.faller + 0.9) / 0.9) : 0, h = this.vy.v.hundar, titt = hemma && !film ? klam(((h[0].x + h[1].x) / 2 - l.x) * 0.05, -0.1, 0.5) : 0;
    huvud.quaternion.setFromEuler(new THREE.Euler(-0.3 + (hemma ? 0.12 + Math.sin(t * 1.6) * 0.03 : 0), titt, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), l.vrid + Math.sin(t * 13) * 0.16 * vicka + Math.sin(t * 27) * 0.05 * this.skakar + (hemma && !film ? Math.sin(t * 1.1) * 0.04 : 0)));
    if (vicka) (huvud.position.x += Math.sin(t * 13) * 0.14 * vicka), (huvud.position.y += Math.abs(Math.sin(t * 13)) * 0.1 * vicka);
    // Studsar till på halsen när det landar.
    const s = q.lost && !film ? klam((q.hem - K.hem) / 0.5) : 1, tryck = s < 1 && hemma ? Math.sin(s * P * 2) * (1 - s) * 0.12 : 0;
    huvud.scale.set(1 + tryck * 0.6, 1 - tryck, 1 + tryck * 0.6);
    this.yr.visible = !hemma && !(flyger && q.hem > K.hem * 0.6);
    this.glad.visible = !this.yr.visible;
    this.famla(l, hemma, t, dt);

    // Snön yr runt huvudet, mest i vallarna.
    const fart = dt ? Math.hypot(l.x - forr.x, l.y - forr.y) / dt : 0, vall_ = klam((Math.abs(l.x) - d.platt) / 1.2);
    forr.set(l.x, l.y, l.z);
    this.vanta -= dt;
    if (tid >= 0 && !hemma && !flyger && fart > 1 && fart < 20 && this.vanta < 0) {
      this.vanta = 0.05;
      const a = vall_ ? Math.asin(klam((Math.abs(l.x) - d.platt) / (K.vall - K.r))) * Math.sign(l.x) : 0, kx = l.x + Math.sin(a) * K.r, ky = l.y - Math.cos(a) * K.r;
      for (const n of [0, 1]) this.rok.puff([kx - l.dir * 0.5, ky + 0.12, l.z + (n - 0.5) * 1.5 + (Math.random() - 0.5) * 0.5], [-l.dir * (0.6 + Math.random()), 0.7 + Math.random() * 0.8 + vall_, (n - 0.5) * 2.2], mot(0.13, 0.26, vall_), mot(0.45, 0.8, vall_), mot(0.4, 0.62, vall_), 2.4, 1.8);
    }
    // Ställ er här, båda två. Har det gått snett några gånger hoppar tassarna till när det är fritt.
    const visa = !film && !this.vy.film && !q.lost && h.every((o) => o.z > d.hit - 0.3 || o.ombord), lage = q.traffar + q.ryckta > 1 && visa && q.fritt(d.spar[0], d.hit + 1.5, 0.15) && q.fritt(d.spar[1], d.hit + 1.5, 0.15);
    this.tassar.forEach((m, i) => { m.rita(t, dt, visa); m.m.scale.multiplyScalar(lage ? 1.22 + 0.06 * Math.sin(t * 12 + i) : 1); });
  }
  /** Kroppen sträcker sig efter huvudet när det rullar förbi. När det är hemma igen rättar den till det och vinkar. */
  private famla(l: Rullage, hemma: boolean, t: number, dt: number) {
    const q = this.f.kulan, bx = this.d.kropp.x, langt = Math.hypot(l.x - bx, l.z - this.d.kropp.z), nara = 1 - klam((langt - 10) / 9), sedan = q.lost ? q.hem - K.hem : 0;
    for (const { g, s } of this.armar) {
      if (!(g.visible = g.position.z > Narflock.bak - 2 && g.position.z < Narflock.fram + 2)) continue;
      // Vridningen utåt och uppåt, och hur mycket armen pekar mot huvudet.
      let upp = 0.05 + Math.sin(t * 2.3 + s) * 0.22, fram = 0.5 + Math.sin(t * 1.7 + s * 2) * 0.35;
      if (!hemma) (upp += nara * (0.35 + Math.sin(t * 9 + s) * 0.16)), (fram += nara * 0.35);
      else if (sedan < 1.5) (upp = 0.95 + Math.sin(sedan * 16) * 0.08), (fram = 0.1);
      else (upp = s > 0 ? 0.62 + Math.sin(t * 7) * 0.3 * klam((9 - sedan) / 2) : 0.1 + Math.sin(t * 1.5) * 0.06), (fram = 0.25);
      g.rotation.z += (s * upp - g.rotation.z) * Math.min(1, dt * 9);
      g.rotation.y += (-s * fram - g.rotation.y) * Math.min(1, dt * 7);
    }
  }
}
