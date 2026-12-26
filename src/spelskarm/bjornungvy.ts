import * as THREE from 'three';
import { INST } from '../installningar';
import type { Fjallet } from '../regler/fjallet';
import type { Handelse } from '../regler/varld';
import type { Kallpensel } from './fjall';
import { kallt } from './fjallfarg';
import { type Klumpar, Narflock } from './fjallflock';
import type { Snorok } from './fjallhund';
import { bagskymd } from './fjallsikt';
import { Golvtass, paSno } from './fjalltecken';
import { driva, gran, istapp, klump } from './fjallvaxt';
import { farga, glsl, ihop, kantad, lada, pa, piller, prick, ror, sak, slump } from './former';
import type { Hund } from './hund';
import type { P3 } from './mjuk';
import { VEMFARG } from './ringar';
import { avsno, snonat } from './snovy';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const V3 = THREE.Vector3, P = Math.PI, U = INST.fjall.unge;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); };
const bland = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), klam(t));
const TRA = '#a8714c', MORK = '#6e4531', BLA = VEMFARG.skall;
/** Hur många punkter kartan över isen har åt varje håll. */
const KARTA = 96;
const sjoisen = { karta: { value: null as THREE.Texture | null }, rutor: { value: null as THREE.Texture | null }, hor: { value: new THREE.Vector4() }, flakat: { value: 0 } };

/** Sjöns is: vit och tjock till vänster, blå och tunn till höger och nästan svart i rännan. Sprickorna växer där någon står, och där den har brustit syns vattnet. */
const sjofarg = kallt('fjallsjo', `
vec2 uv_=(vec2(vP_.x,-vP_.z)-hor.xy)/hor.zw;
vec4 k_=texture2D(karta,uv_),r_=texture2D(rutor,uv_);
float n1=n3(vec3(vP_.x*1.4,2.,vP_.z*1.4)),n2=n3(vec3(vP_.x*4.2,5.,vP_.z*4.2));
float djup=n3(vec3(vP_.x*.5,1.,vP_.z*.5))*.6+n1*.4;
vec3 b_=mix(${glsl('#8fd2f4')},${glsl('#3f97d8')},smoothstep(.3,.72,djup));
float st=fract(((vP_.x-cameraPosition.x*.3)*.82-vP_.z*.57+(n2-.5)*.25)*.21),bred=smoothstep(.0,.03,st)*smoothstep(.2,.17,st)+smoothstep(.26,.28,st)*smoothstep(.34,.32,st);
b_=mix(b_,vec3(.93,.99,1.),bred*.34);
float ra=smoothstep(.5,.4,k_.g+(n1-.5)*.12),fore=step(flakat,k_.b);
float bit=smoothstep(.5,.56,n3(vec3(vP_.x*2.3,8.,vP_.z*2.3)));
b_=mix(b_,mix(mix(${glsl('#6fb6e2')},${glsl('#e3f4ff')},bit),mix(${glsl('#1f4a8c')},${glsl('#2f69ad')},n1),fore),ra);
b_=mix(b_,vec3(.9,.97,1.),smoothstep(.05,.0,abs(k_.g+(n1-.5)*.12-.46))*.8);
float sp=r_.r,l1=smoothstep(.035,.008,abs(n3(vec3(vP_.x*1.25,3.,vP_.z*1.25))-.5)),l2=smoothstep(.04,.01,abs(n3(vec3(vP_.x*2.9+4.,7.,vP_.z*2.9))-.5));
b_=mix(b_,vec3(1.),clamp(l1*smoothstep(.06,.3,sp)+l2*smoothstep(.4,.75,sp),0.,1.)*.95);
b_=mix(b_,vec3(.86,.95,1.),smoothstep(.35,1.,sp)*.35);
float h_=r_.g+(n1-.5)*.5+(n2-.5)*.16,vatten=smoothstep(.5,.53,h_),is_=smoothstep(.6,.66,n3(vec3(vP_.x*2.1,tid*.12,vP_.z*2.1)));
b_=mix(b_,vec3(.97,1.,1.),smoothstep(.4,.5,h_));
b_=mix(b_,mix(mix(${glsl('#143a78')},${glsl('#2a62a8')},smoothstep(.4,.7,n3(vec3(vP_.x*1.2,tid*.5,vP_.z*3.)))),vec3(.8,.93,1.),is_),vatten);
float tj=max(smoothstep(.47,.53,k_.r+(n1-.5)*.05),smoothstep(.42,.56,r_.b+(n1-.5)*.3)*(1.-vatten));
b_=mix(b_,${glsl('#6f9fd8')},smoothstep(.06,.02,abs(k_.r+(n1-.5)*.05-.47))*.75);
b_=mix(b_,mix(${glsl('#dcebfb')},vec3(1.),smoothstep(.35,.7,n1)),tj);
diffuseColor.rgb=b_;
glod=b_*mix(.13,.2,tj)+vec3(.2,.5,.55)*vag_(vP_)*.5;`, {
  huvud: 'uniform sampler2D karta,rutor;uniform vec4 hor;uniform float flakat;varying vec3 vP_;',
  uniformer: sjoisen,
  horn: ['varying vec3 vP_;\n', 'vP_=(modelMatrix*vec4(position,1.)).xyz;'],
});

const kall = (g: G): G => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv');
/** En stock med Echos blå band, som står på sin ände. */
const stocken = (l: number, r: number) => {
  const g = new THREE.CylinderGeometry(r * 0.94, r, l, 14, 26).translate(0, l / 2, 0);
  return ihop([farga(g, (x, y, z) => (Math.abs(y - l * 0.62) < 0.2 || Math.abs(y - l * 0.36) < 0.2 ? BLA : y > l - 0.02 || y < 0.02 ? '#e6bf8d' : bland(MORK, TRA, 0.5 + (x / r) * 0.3 + Math.sin(y * 8 + z * 20) * 0.12))), pa(driva(0.34, 0.24, 0.3, 4), 0, l - 0.04, 0)].map(kall));
};

/** Sjön, flaket, vägen hem och muren. Ungen och mamman ritas i `bjornvy.ts`. */
export class Bjornungvy {
  private rutor: THREE.DataTexture;
  private is: THREE.Mesh;
  private flak = new THREE.Group();
  private bitar: Narflock;
  private lass: THREE.Object3D[] = [];
  private stock = new THREE.Group();
  private tapp: THREE.Object3D;
  private vallborta: number[];
  private murborta = 0;
  private slagen = 9;
  private lossad = 0;
  /** Snön på valven som den syns. */
  private snon: number[];
  private gungar = 9;
  private oro = 0;
  private stampringar;
  private lyftring;
  private stockring;
  private hemtass: Golvtass;
  private knappar = { skall: new Handlingsknapp('skall', 0.62, 40), klibb: new Handlingsknapp('klibb', 0.72, 40) };

  constructor(private vy: Varldsvy, pensel: Kallpensel, private klumpar: Klumpar, private rok: Snorok) {
    const { q } = this, { d } = q, { sjo, y, strand: [z0, z1], halv, kant, stock } = d;
    this.vallborta = q.slag.map((s) => (s >= U.slag ? 9 : 0));
    this.murborta = q.klar ? 9 : 0;
    this.snon = [...q.sno];
    this.lossad = q.stock ? 9 : 0;

    // ---------- Isen ----------
    const langd = q.rutor.length ? z0 - q.rutor.at(-1)!.z + U.ruta / 2 : z0 - z1, kol = Math.round((halv * 2) / U.ruta), rad = Math.round(langd / U.ruta), bred = kol * U.ruta, data = new Uint8Array(KARTA * KARTA * 4);
    const punkter = Array.from({ length: 60 }, (_, i) => q.punkt((i / 59) * q.langd));
    for (let j = 0; j < KARTA; j++) for (let i = 0; i < KARTA; i++) {
      const x = -halv + ((i + 0.5) / KARTA) * bred, z = z0 - ((j + 0.5) / KARTA) * langd, l = punkter.map(([px, , pz]) => Math.hypot(px - x, pz - z)), n = l.indexOf(Math.min(...l));
      data.set([klam(0.5 + q.tjockt(x, z) * 0.35) * 255, klam(l[n] / 2.3) * 255, (n / 59) * 255, 255], (j * KARTA + i) * 4);
    }
    const karta = new THREE.DataTexture(data, KARTA, KARTA);
    karta.magFilter = karta.minFilter = THREE.LinearFilter;
    karta.needsUpdate = true;
    this.rutor = new THREE.DataTexture(new Uint8Array(kol * rad * 4), kol, rad);
    this.rutor.magFilter = this.rutor.minFilter = THREE.LinearFilter;
    this.rutor.needsUpdate = true;
    sjoisen.karta.value = karta;
    sjoisen.rutor.value = this.rutor;
    sjoisen.hor.value.set(-halv, -z0, bred, langd);
    const plan = new THREE.PlaneGeometry(halv * 2, z0 - z1 + 0.5, 1, 1).rotateX(-P / 2);
    this.is = new THREE.Mesh(farga(plan, () => '#ffffff'), sjofarg);
    this.is.receiveShadow = true;
    this.is.position.set(0, sjo + 0.02, (z0 + z1) / 2);
    vy.rot.add(this.is);
    vy.bitar.push({ g: this.is, z: (z0 + z1) / 2, d: z0 - z1 + 2 });

    // ---------- Flaket ----------
    const skiva = snonat([[[0, -0.08, 0], [0, 0.02, 0], U.flak * 1.02, U.flak * 0.34, 0.2], [[0.35, -0.08, 0.3], [0.4, 0, 0.35], 0.62, 0.32, 0.2], [[-0.42, -0.08, -0.28], [-0.4, 0, -0.3], 0.6, 0.33, 0.2]], [[-1.3, -0.4, -1.3], [1.3, 0.42, 1.3]], 0.09);
    this.flak.add(avsno(skiva));
    this.flak.add(sak(ihop([0, 1, 2, 3, 4, 5].map((k) => kall(pa(klump(0.34, 0.24, 0.3, k + 3, true), Math.sin(k * 1.05) * 0.92, -0.08, Math.cos(k * 1.05) * 0.92)))), 0.03));
    // Bandet med prickar, i färgen på den som orkar knuffa det.
    const ut = U.flak * 1.34, bandet = (r: number, h: number, f: string) => farga(new THREE.LatheGeometry([[r - 0.16, -h], [r, -h], [r + 0.02, 0], [r, h], [r - 0.16, h], [r - 0.16, -h]].map(([x, y]) => new THREE.Vector2(x, y)), 40).toNonIndexed(), () => f);
    this.flak.add(sak(ihop([kantad(bandet(ut, 0.17, '#ffffff')), kantad(bandet(ut + 0.02, 0.11, BLA), 0), ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * P, n = new V3(Math.sin(a), 0, Math.cos(a)); return kantad(prick(n.clone().multiplyScalar(ut + 0.045), n, 0.06, '#ffffff', 9), 0); })].map(kall)), 0.025));
    vy.lagg(this.flak, q.flak.x, sjo + 0.1, q.flak.z);
    this.flakbit = vy.bitar.at(-1)!;

    // ---------- Vallarna, muren och det som flyger när de går sönder ----------
    this.bitar = new Narflock(vy, [{ g: klump(0.9, 0.86, 0.72, 3, true), kant: 0.045 }], 64);

    // ---------- Stocken på kanten, och isen som håller den ----------
    this.stock.add(sak(stocken(stock.langd + 0.25, 0.3), 0.035));
    this.stock.rotation.order = 'YXZ';
    vy.lagg(this.stock, stock.x, y + kant.h - 0.06, kant.z[0] - 0.25);
    vy.bitar.at(-1)!.d = 5;
    this.tapp = sak(ihop([0, 1, 2, 3, 4].map((k) => kall(pa(klump(0.24 + slump(k, 2) * 0.12, 0.3, 0.24, k + 20, true), Math.sin(k * 1.26 + 0.4) * 0.34, 0.12, Math.cos(k * 1.26 + 0.4) * 0.34)))), 0.03);
    vy.lagg(this.tapp, stock.x, y + kant.h, kant.z[0] - 0.42);

    // ---------- Valven ----------
    d.valv.forEach((z, n) => {
      const h = 2.2, w = d.oppning, bage = ror(Array.from({ length: 9 }, (_, i): P3 => { const a = P - (i / 8) * P; return [Math.cos(a) * (w + 0.55), h - 0.25 + Math.sin(a) * 0.95, 0]; }), 0.42, (_x, y_) => bland('#7fbbe8', '#e8f6ff', y_ * 0.7), 18, 9);
      pensel.lagg(z, pa(kall(bage), 0, y, z), ...[-1, 1].flatMap((s) => [pa(kall(klump(1.1, 1.3, 1, n * 4 + (s > 0 ? 1 : 0), true)), s * (w + 0.75), y + 0.55, z + 0.15), pa(driva(1.5, 0.5, 1.2, n + 40 + s), s * (w + 1.5), y + h - 0.05, z)]));
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) pensel.lagg(z, pa(kall(istapp(0.35 + slump(k, n) * 0.3, 0.07, k)), s * (w * (0.35 + k * 0.28)), y + h + 0.32 - k * 0.12, z + 0.36));
      const lass = avsno(snonat([[[-1.2, 0.1, 0], [1.2, 0.1, 0], 0.62, 0.55, 0.3], [[-0.5, 0.35, 0.1], [0.6, 0.4, 0.05], 0.66, 0.5, 0.3], [[-1.5, -0.15, 0.25], [-1.2, 0.1, 0.2], 0.42, 0.4, 0.2], [[1.1, -0.2, 0.3], [1.3, 0.1, 0.2], 0.44, 0.42, 0.2], [[0, -0.12, 0.35], [0.2, 0.1, 0.3], 0.46, 0.42, 0.2]], [[-2.2, -0.75, -0.9], [2.2, 1.1, 1]], 0.13));
      vy.lagg(lass, 0, y + h + 1.15, z);
      // Den som går under bågen skyms av den och av snön på den, för kameran ser snett uppifrån.
      vy.skymmare.push(...bagskymd(Array.from({ length: 9 }, (_, i) => { const a = P - (i / 8) * P; return [Math.cos(a) * (w + 0.55), y + h - 0.25 + Math.sin(a) * 0.95, z, 0.42]; })), ...bagskymd([[-1.6, y + h + 1.2, z, 0.6], [1.6, y + h + 1.2, z, 0.6]]), ...[-1, 1].flatMap((s) => [0.8, 2.2].map((ut) => ({ x: s * (w + ut), z, r: 1.15, botten: y - 0.5, topp: y + h + 0.45 }))));
      this.lass.push(lass);
    });
    // Snö som har blåst ihop längs stranden, så att isen slutar mjukt.
    [-8.8, -6.3, -4.4, 2.2, 4.3, 6.6, 9].forEach((x, k) => pensel.lagg(z1, pa(driva(1.5 + slump(k, 3) * 0.8, 0.2, 0.6 + slump(k, 4) * 0.4, k + 90), x, sjo + 0.02, z1 + 0.35 + slump(k, 5) * 0.4)));
    // Granar på mammas sida av vallen och ute vid kanten, så att vägen hem känns som en liten skog.
    for (const [x, z, h_, nr] of [[13.4, -304, 4, 71], [13.6, -318.5, 4.6, 72], [13.5, -334.5, 4.2, 73], [-9.4, -324.6, 3.8, 74], [-8.6, -330.8, 3.2, 75], [9.1, -331.6, 3.6, 76], [-9.3, -343.6, 4.4, 77], [-6.6, -346.6, 3, 78]] as const) pensel.lagg(z, ...gran(h_, nr).map((g) => pa(g, x, y - 0.06, z, [0, nr, 0])), pa(driva(1, 0.24, 0.9, nr), x, y, z));
    // Flaggor i den lillas färg vid valven: här behövs den.
    d.valv.forEach((z, n) => [-1, 1].forEach((s) => pensel.lagg(z, pa(kall(piller(0.045, 1.5, (_x, y_) => bland(MORK, TRA, 0.5 + y_ * 0.3))), s * 2.7, y + 2.9, z + 0.1, [0, 0, -s * 0.12]), pa(kall(lada(0.72, 0.36, 0.05, BLA)), s * 3.14, y + 3.35, z + 0.1, [0, 0, 0.05 * (n + 1)]))));

    // ---------- Så här gör man ----------
    this.stampringar = d.vallar.map((v) => paSno(vy.ring(1.15, 'klibb', 'klick', v.star[0], sjo + 0.06, v.star[1])));
    this.lyftring = paSno(vy.ring(1.15, 'klibb', 'klick', d.lyft[0], y + 0.05, d.lyft[1]));
    this.stockring = paSno(vy.ring(0.85, 'skall', 'klick', stock.x + 0.75, y + kant.h + 0.05, kant.z[0] - 0.75));
    this.hemtass = new Golvtass(vy, 'klibb', d.hem[0], y, d.hem[1], 1.35);
    vy.rot.add(this.knappar.skall.g, this.knappar.klibb.g);
  }
  private flakbit!: { z: number };
  private get q() { return (this.vy.v.egna as Fjallet).ungen; }

  handelse(h: Handelse) {
    const { d } = this.q, { rok, klumpar } = this, p: P3 = [h.x, h.y, h.z];
    const stank = (n: number, ut: number, r: number, is: boolean, upp = 0.9) => { for (let k = 0; k < n; k++) { const a = slump(k, h.z) * 2 * P, u = ut * (0.4 + slump(k, 2) * 0.8); klumpar.kasta([p[0] + Math.sin(a) * 0.2, p[1] + 0.1, p[2] + Math.cos(a) * 0.2], [p[0] + Math.sin(a) * u, d.sjo + (h.z < d.strand[1] ? d.y - d.sjo : 0), p[2] + Math.cos(a) * u], upp * (0.6 + slump(k, 3)), 0.55 + slump(k, 4) * 0.3, r * (0.7 + slump(k, 5) * 0.6), 0, is); } };
    if (h.typ === 'fjall:isbryts') stank(4, 0.9, 0.13, true, 0.4);
    if (h.typ === 'fjall:iplums') { stank(12, 1.5, 0.12, true, 1.3); for (let k = 0; k < 12; k++) { const a = (k / 12) * 2 * P; rok.puff([p[0], p[1] + 0.15, p[2]], [Math.sin(a) * 1.5, 2.2, Math.cos(a) * 1.5], 0.24, 0.6, 0.55, 2.2, 1.5); } }
    if (h.typ === 'fjall:stampar') stank(8, 1.4, 0.17, true, 0.9), (this.gungar = 0);
    if (h.typ === 'fjall:isvallen') stank(12, 2, 0.24, true, 1.3);
    if (h.typ === 'fjall:snolass') {
      for (let k = 0; k < 18; k++) klumpar.kasta([p[0] + (slump(k, 1) - 0.5) * 2.8, p[1] + 0.5, p[2] + (slump(k, 2) - 0.5) * 0.7], [p[0] + (slump(k, 3) - 0.5) * 3.2, d.y, p[2] + (slump(k, 4) - 0.5) * 1.7], 0.1, 0.4 + slump(k, 5) * 0.15, 0.2 + slump(k, 6) * 0.2, slump(k, 7) * 0.1, false, undefined, true);
      for (let k = 0; k < 14; k++) { const a = (k / 14) * 2 * P; rok.puff([p[0] + Math.sin(a) * 0.9, d.y + 0.25, p[2] + Math.cos(a) * 0.5], [Math.sin(a) * 2.1, 0.7, Math.cos(a) * 1.6], 0.4, 0.8, 0.65, 2.3); }
    }
    if (h.typ === 'fjall:stockloss') stank(6, 0.8, 0.13, true, 0.6);
    if (h.typ === 'fjall:stocken') for (let k = 0; k < 14; k++) rok.puff([p[0] + (k % 2 ? 0.5 : -0.5), d.y + 0.1, p[2] - 1.6 + k * 0.24], [(k % 2 ? 1 : -1) * 1.5, 0.7, 0], 0.32, 0.7, 0.6, 2.2);
    if (h.typ === 'fjall:slarmur') { this.slagen = 0; stank(10, 2.2, 0.2, true, 1); }
    if (h.typ === 'fjall:murfaller') for (let k = 0; k < 26; k++) rok.puff([(slump(k, 1) - 0.5) * 9, d.y + 0.3 + slump(k, 2) * 1.6, p[2]], [(slump(k, 3) - 0.5) * 3, 1, 1.4 - slump(k, 4) * 3], 0.5, 1.1, 0.6, 2.6);
    if (h.typ === 'fjall:smiter') for (let k = 0; k < 6; k++) rok.puff([p[0], d.y + 0.1, p[2]], [(slump(k, 1) - 0.5) * 2, 0.7, 1.2], 0.24, 0.6, 0.5, 2.2);
  }

  rita(hundar: readonly Hund[], t: number, dt: number) {
    const { q, vy } = this, { d } = q, { v, film } = vy, { sjo, y } = d, igang = !film && !q.klar && (v.egna as Fjallet).bjornen.lost, nara = d.strand[0] + 6 > Narflock.bak && d.mur.z - 12 < Narflock.fram;
    this.slagen += dt;
    this.gungar += dt;
    if (q.stock > 0) this.lossad += dt;
    // ---------- Isen ----------
    if (nara && !q.klar) {
      const a = this.rutor.image.data as Uint8Array;
      q.rutor.forEach((r, i) => { const hal = r.hal < 0 ? 0 : mjukt(r.hal / 0.12) * (1 - mjukt((r.hal - U.fryser + 1.1) / 1)); a[i * 4] = klam(Math.max(r.sprack, r.snart ? 0.8 : 0)) * 255; a[i * 4 + 1] = hal * 255; a[i * 4 + 2] = r.fast ? 255 : 0; });
      this.rutor.needsUpdate = true;
      sjoisen.flakat.value = q.flak.u / q.langd - 0.02;
    }
    const f = q.flak;
    this.flak.position.set(f.x, sjo + 0.1 + Math.sin(t * 1.7) * 0.02 - 0.12 * Math.exp(-this.gungar * 3) * Math.sin(this.gungar * 16), f.z);
    // Är ungen rädd kränger flaket fram och tillbaka.
    this.oro += ((q.unge.radd ? 1 : 0) - this.oro) * Math.min(1, dt * 5);
    this.flak.rotation.set(Math.sin(t * 1.3) * 0.03 - klam(f.fart, -1, 2) * 0.03 + Math.sin(t * 5.2) * 0.07 * this.oro, 0, Math.cos(t * 1.1) * 0.03 + Math.sin(t * 6.4) * 0.1 * this.oro);
    this.flakbit.z = f.z;

    // ---------- Vallarna över rännan, och muren ----------
    this.bitar.borja();
    const o = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler();
    const kloss = (x: number, yy: number, z: number, s: number, nr: number, borta: number, ut: P3) => {
      const g = Math.max(0, borta), mark = z < d.strand[1] ? y : sjo;
      if (borta > 1.3) return;
      const px = x + ut[0] * g, pz = z + ut[2] * g, py = Math.max(mark + 0.12, yy + ut[1] * g - 8 * g * g), k = s * (1 - mjukt((g - 0.75) / 0.5));
      this.bitar.lagg(z, o.compose(new V3(px, py, pz), Q.setFromEuler(e.set(g * (4 + slump(nr, 1) * 5) + slump(nr, 4) * 0.4, slump(nr, 2) * 6, g * 5 * (slump(nr, 3) - 0.5))), new V3(k, k, k)));
    };
    d.vallar.forEach((w, k) => {
      const hel = q.slag[k] < U.slag;
      this.vallborta[k] = hel ? 0 : this.vallborta[k] + dt;
      const [x, , z] = q.punkt(w.vid * q.langd), [tx, tz] = q.riktning(w.vid * q.langd), skakar = hel && q.slag[k] ? 0.05 : 0;
      // Strax innan den är stängd igen växer isen upp ur rännan.
      const upp = hel || !q.oppen[k] ? 1 : mjukt(1 - q.oppen[k]), vaxer = !hel && upp > 0 && upp < 1;
      for (let i = 0; i < 5; i++) { const s = (i - 2) * 0.52; kloss(x - tz * s + skakar * Math.sin(i * 5), sjo + 0.26 + (i % 2) * 0.2 - skakar * (i % 3) * 2, z + tx * s, (0.68 + slump(i, k) * 0.22) * (vaxer ? upp : 1), i + k * 9, hel || vaxer ? -1 : this.vallborta[k], [(slump(i, 6) - 0.5) * 3, 2.6, (slump(i, 7) - 0.5) * 3]); }
    });
    this.murborta = q.klar ? this.murborta + dt : 0;
    const spricka = q.murslag === 1 ? 0.06 : 0, skak = this.slagen < 0.3 ? Math.sin(this.slagen * 60) * 0.05 * (1 - this.slagen / 0.3) : 0;
    for (let rad = 0; rad < 3; rad++) for (let i = 0; i < 16; i++) {
      const n = rad * 16 + i + 100, x = (i - 7.5) * 1.34 + (rad % 2) * 0.5, mitt = Math.exp(-x * x * 0.08);
      kloss(x + (slump(n, 5) - 0.5) * spricka * 4 * mitt, y + 0.42 + rad * 0.86, d.mur.z + skak * mitt + (slump(n, 8) - 0.5) * 0.22 - spricka * mitt * slump(n, 9) * 5, 1.12, n, q.klar ? this.murborta - Math.abs(x) * 0.018 : -1, [x * 0.35 + (slump(n, 6) - 0.5) * 3, 1.4 + slump(n, 7) * 2.6, -3.4 - slump(n, 8) * 4]);
    }
    this.bitar.klar();

    // ---------- Stocken ----------
    const ner = P / 2 + Math.atan2(d.kant.h - 0.1, d.stock.langd), studs = q.stock >= 1 && this.lossad < 9 ? 0.05 * Math.exp(-(this.lossad - 0.9) * 6) * Math.abs(Math.sin((this.lossad - 0.9) * 12)) : 0;
    this.stock.rotation.x = q.stock ? q.stock * ner - studs : Math.sin(t * 1.4) * 0.008;
    // Isen runt foten smulas sönder när stocken kommer loss.
    const isen = q.stock ? 1 - klam(this.lossad / 0.16) : 1;
    this.tapp.visible &&= nara && isen > 0;
    this.tapp.scale.set(1 + (1 - isen) * 0.35, Math.max(0.05, isen), 1 + (1 - isen) * 0.35);

    // ---------- Snön på valven ----------
    d.valv.forEach((z, k) => {
      // När snön rasar sjunker den ihop i några steg medan klumparna far ut ur den.
      const l = (this.snon[k] = Math.max(q.sno[k], this.snon[k] - dt / 0.2)), snart = q.vantar[k] > 0 && q.vantar[k] < 0.8, m = this.lass[k];
      m.visible = nara && l > 0.03;
      m.scale.set(0.6 + 0.4 * l, Math.max(0.03, l), 0.6 + 0.4 * l);
      const L = v.hundar[v.med('skall')], darr = Math.hypot(L.x, L.z - z) < U.nas ? 0.02 : 0.006;
      m.rotation.z = Math.sin(t * 9 + k) * darr;
      m.position.y = y + 3.35 - (1 - l) * 0.35;
      // Innan det snöar på nytt dalar det lite, så att man ser att tiden är ute.
      if (igang && nara && !film && (snart || (l > 0 && l < 1)) && Math.floor(t * 15) !== Math.floor((t - dt) * 15)) { const a = Math.floor(t * 15) % 97; this.klumpar.kasta([(slump(a, 1) - 0.5) * 3, y + 5.6, z + (slump(a, 2) - 0.5) * 0.7], [(slump(a, 1) - 0.5) * 3, y + 3.3, z], 0.02, 0.4, 0.1 + slump(a, 3) * 0.1); }
    });

    // ---------- Så här gör man ----------
    const L = v.hundar[v.med('skall')], S = v.hundar[v.med('klibb')], kvar = q.slag.findIndex((n) => n < U.slag), u = q.unge, flaket = igang && u.lage === 'flaket';
    this.stampringar.forEach((r, k) => r.rita(t, dt, { visa: flaket && k === kvar, nara: Math.hypot(S.x - d.vallar[k].star[0], S.z - d.vallar[k].star[1]) < 1.9 }));
    const vidland = flaket && kvar < 0, nas = vidland && q.glapp < U.nar, hos = Math.hypot(S.x - d.lyft[0], S.z - d.lyft[1]) < 2.2;
    this.lyftring.rita(t, dt, { visa: vidland && q.glapp < 5, nara: hos && nas });
    const pakant = L.y > y + d.kant.h - 0.2;
    this.stockring.rita(t, dt, { visa: igang && !q.stock && u.lage !== 'flaket', nara: pakant && Math.hypot(L.x - d.stock.x, L.z - d.kant.z[0] + 0.5) < 1.9 });
    this.hemtass.rita(t, dt, igang && u.lage === 'mun' && S.z < d.valv[1] + 3);
    // Den stora håller käkarna runt nackskinnet.
    if (u.lage === 'mun' || (u.lage === 'lyfts' && u.tid > 0.25)) hundar[v.med('klibb')].hallning = { bar: true };
    // Knappen över hunden: den lilla ska skälla när ungen är ledsen eller när snön hänger i vägen, och den stora ska ta ungen.
    const ledsen = igang && (u.lage === 'mun') && u.humor < U.ledsen, valv = igang && u.lage === 'mun' ? d.valv.findIndex((z, k) => q.sno[k] > 0.6 && S.z > z && S.z - z < 6.5 && Math.hypot(L.x, L.z - z) < U.nas) : -1;
    const K = this.knappar;
    K.skall.g.position.set(L.x, L.y + 1.75, L.z);
    K.skall.rita(t, dt, ((ledsen || (flaket && u.radd > 0.35)) && Math.hypot(L.x - u.x, L.z - u.z) < U.hors) || valv >= 0, true);
    K.klibb.g.position.set(S.x, S.y + 2.35, S.z);
    // Det sista slaget på vallen ska komma när flaket är nästan framme.
    const dags = flaket && kvar >= 0 && q.slag[kvar] === U.slag - 1 && q.flak.u > q.stopp - U.knuff * 0.7 && Math.hypot(S.x - d.vallar[kvar].star[0], S.z - d.vallar[kvar].star[1]) < 1.9;
    K.klibb.rita(t, dt, dags || (igang && ((hos && nas) || (u.lage === 'marken' && Math.hypot(S.x - u.x, S.z - u.z) < 1.7))), true);
  }
}
