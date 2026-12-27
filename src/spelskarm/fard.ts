import * as THREE from 'three';
import { INST } from '../installningar';
import type { Havet } from '../regler/havet';
import { BLACKFISK, LUCKOR, MURANA, STIM, VRAK, type Ubat } from '../regler/vraket';
import { Armvy } from './armvy';
import type { Bubblor } from './bubblor';
import { boll, BRUS, dimma, farga, kantad, lada, pa, ring, ror, sak, slump, svarv } from './former';
import { Flock, havskontur, ihav, lampljus, samman } from './havsfarg';
import { fiskform } from './havsliv';
import type { Hund } from './hund';
import { Uppstig, Visare } from './pilar';
import { Ring } from './ringar';
import { Knippe, type Slangvy } from './slangvy';
import type { Sandmoln } from './sandmoln';
import { Handlingsknapp } from './symbol';
import { KUPOL, Ubatsform } from './ubat';
import type { Varldsvy } from './varldsvy';
import { Lyktmaneter, Valen } from './uppat';
import { Vrakmorker } from './vrakmorker';
import { vrakfarg, Vrakvy } from './vrakvy';
import { YTAN } from '../varldar/korallrevet';

type P3 = readonly [number, number, number];
const P = Math.PI, { sin, cos } = Math, U = INST.hav.ubat;
const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), mjuk = (v: number) => { const q = klam(v, 0, 1); return q * q * (3 - 2 * q); };
const VEM = ['skall', 'klibb'] as const;

/** Fiskarna som är rädda för ljus. De trängs i gången och glor, och i lampans sken far de åt alla håll. */
class Radda {
  private flock = new Flock(fiskform(3), 20, 0.03, ['#ffb03b', '#ff8a3c', '#ffd23f'], vrakfarg);
  private tid = -1;
  constructor(vrak: THREE.Group, private u: Ubat) {
    vrak.add(this.flock.g);
  }
  rita(t: number, dt: number) {
    const { u, flock } = this, o = new THREE.Object3D();
    if (u.stim >= 1) this.tid = this.tid < 0 ? (u.punkt > 4 ? 9 : 0) : this.tid + dt;
    flock.g.visible = this.tid < 1.9;
    if (!flock.g.visible) return;
    o.rotation.order = 'YXZ';
    for (let i = 0; i < flock.antal; i++) {
      const a = i * 2.39996, r = 0.42 * Math.sqrt(i + 0.6), rads = u.stim > 0.05 && this.tid < 0 ? u.stim : 0, darr = rads * 0.09;
      const x = STIM.u + 0.5 + cos(a) * r * 0.75 + sin(t * 1.3 + i) * 0.1 + sin(t * 47 + i * 3) * darr + rads * 0.35, y = STIM.v + 0.1 + sin(a) * r * 0.98 + sin(t * 1.7 + i * 2) * 0.09 + cos(t * 43 + i * 5) * darr, z = (slump(i, 7) - 0.5) * 2.2;
      if (this.tid < 0) {
        o.position.set(x, y, z);
        o.rotation.set(0, -P / 2 + 0.55 + sin(t * 2 + i * 1.7) * 0.16, 0);
        o.scale.setScalar(0.62 + slump(i, 5) * 0.3);
      } else {
        // Ut ur ljuset, förbi kameran och bort genom rummet.
        const f = this.tid, ut = 1 - Math.exp(-f * 2.2), b = a + (slump(i, 8) - 0.5), fart = 6 + slump(i, 9) * 4;
        o.position.set(x + (cos(b) * 0.6 + 0.5) * ut * fart, y + sin(b) * ut * 1.5 + sin(f * 9 + i) * 0.12, z + (i % 3 ? 1 : 0.2) * ut * fart * 0.9);
        o.rotation.set(0, Math.atan2(cos(b) * 0.6 + 0.5, (i % 3 ? 1 : 0.2) * 0.9) + sin(t * 30 + i) * 0.3, 0);
        o.scale.setScalar((0.62 + slump(i, 5) * 0.3) * (1 - mjuk((f - 1.3) / 0.6)));
      }
      o.updateMatrix();
      flock.m.setMatrixAt(i, o.matrix);
    }
    flock.klar();
  }
}

/** Muränan: hänger ner genom ett hål i taket och flinar. I ljuset kniper den ihop ögonen och drar sig upp. */
class Muranan {
  private kropp: Knippe;
  private huvud = new THREE.Group();
  private ogon: THREE.Object3D;
  private inne = 0;
  /** -1 när ubåten är till vänster om den. */
  private sida = -1;
  private led = Array.from({ length: 16 }, () => new THREE.Vector3());
  constructor(vrak: THREE.Group, private u: Ubat) {
    const c = new THREE.Color(), GRON = new THREE.Color('#5fc78f'), PRICK = new THREE.Color('#2c6f74'), LJUS = new THREE.Color('#f4e59a');
    this.kropp = new Knippe([16], 10, (_, i, j) => c.copy(j > 6 && j < 9 ? LJUS : (i * 3 + j * 5) % 7 < 2 ? PRICK : GRON).clone(), vrakfarg, havskontur(0.04));
    const gron = (x: number, y: number, z: number) => c.set(y < -0.12 ? '#f4e59a' : (Math.sin(x * 11) * Math.cos(z * 12 + y * 7) > 0.62 ? '#2c6f74' : '#5fc78f'));
    this.huvud.add(ihav(sak(samman([
      pa(boll(0.44, gron, 18), 0, 0, 0.1, [0, 0, 0], [0.95, 0.86, 1.25]), pa(boll(0.3, gron, 14), 0, -0.1, 0.62, [0, 0, 0], [1.05, 0.72, 1]), pa(boll(0.32, '#f4e59a', 12), 0, -0.3, 0.42, [0.18, 0, 0], [0.92, 0.4, 1.25]),
      kantad(ror([[-0.3, -0.08, 0.5], [-0.22, -0.2, 0.8], [0, -0.23, 0.92], [0.22, -0.2, 0.8], [0.3, -0.08, 0.5]], 0.028, '#23424a', 12, 5), 0), ...[-0.18, -0.06, 0.06, 0.18].map((x) => kantad(pa(farga(new THREE.ConeGeometry(0.04, 0.1, 5), '#fffdf4'), x, -0.17, 0.9 - Math.abs(x) * 0.5, [P, 0, 0]), 0)),
    ]), 0.04), 0.04, vrakfarg));
    this.ogon = ihav(sak(samman([-1, 1].flatMap((s) => [pa(boll(0.17, '#fffdf4', 12), s * 0.24, 0, 0), kantad(pa(boll(0.09, '#15131a', 9), s * 0.26, 0, 0.12), 0), kantad(pa(boll(0.035, '#fff', 6), s * 0.26 + 0.03, 0.05, 0.2), 0)])), 0.035), 0.035, vrakfarg);
    this.ogon.position.set(0, 0.27, 0.42);
    this.huvud.add(this.ogon);
    vrak.add(this.kropp.g, this.huvud);
  }
  rita(t: number, dt: number) {
    const { u, led } = this;
    this.inne += (u.murana - this.inne) * Math.min(1, dt * 16);
    const ut = 1 - this.inne, syns = Math.abs(u.u - MURANA.u) < 14 && u.fas === 'vraket';
    this.kropp.g.visible = this.huvud.visible = syns && ut > 0.01;
    if (!this.huvud.visible) return;
    this.sida += ((u.u > MURANA.u + 0.4 ? 1 : -1) - this.sida) * Math.min(1, dt * 3);
    const ROT = MURANA.u + 1, L = 3.1 * ut + 0.15, hx = ROT + (this.sida < 0 ? 1.45 : 0.5) * this.sida * ut + sin(t * 1.4) * 0.22 * ut, hy = 5.75 - L + sin(t * 2.1) * 0.08;
    led.forEach((p, i) => { const f = i / 15; p.set(ROT + (hx - ROT) * f * f + sin(f * 6 + t * 1.6) * 0.22 * ut * sin(f * P), 5.72 + (hy + 0.1 - 5.72) * f, -0.5 + 0.5 * f); });
    this.kropp.satt(0, led, (i) => 0.34 + 0.1 * sin((i / 15) * P));
    this.huvud.position.set(hx, hy, 0.05);
    // Tittar på ubåten, och lite på den som spelar.
    this.huvud.rotation.set(0.25 + sin(t * 2.1) * 0.08, this.sida * 0.82 + sin(t * 0.9) * 0.2, 0);
    const lyst = u.murana > 0.02 && u.murana < 1;
    this.ogon.scale.y += ((lyst || sin(t * 0.8) > 0.985 ? 0.12 : 1) - this.ogon.scale.y) * Math.min(1, dt * 22);
  }
}

/** Bläckfisken i kaptenens hytt. Den sover med kaptenens mössa på, och vaknar glad när den får ljus på sig. */
class Blackfisken {
  /** Här håller den guldbenet, i världen. */
  readonly ben = new THREE.Vector3();
  get synlig() {
    return this.g.visible && this.vrak.visible && !!this.vrak.parent?.visible;
  }
  private g = new THREE.Group();
  private kropp = new THREE.Group();
  private lock: THREE.Object3D;
  private mossa: THREE.Object3D;
  private armar: Knippe;
  private rad = Array.from({ length: 8 }, () => Array.from({ length: 11 }, () => new THREE.Vector3()));
  private vaken = 0;
  private glad = 0;
  constructor(private vrak: THREE.Group, private u: Ubat) {
    const c = new THREE.Color(), hy = (x: number, y: number, z: number) => c.set(Math.sin(x * 9 + 1) * Math.sin(y * 8) * Math.sin(z * 9 + 2) > 0.3 ? '#ffb3dc' : y < -0.45 ? '#c58bf0' : '#9a63d6'), A = new THREE.Color('#9a63d6'), B = new THREE.Color('#ffc9e6');
    this.armar = new Knippe(Array(8).fill(11), 7, (_, i, j) => (j === 3 || j === 4 ? B : i > 8 ? c.set('#b57de6').clone() : A), vrakfarg, havskontur(0.035));
    this.kropp.add(ihav(sak(samman([
      pa(boll(0.86, hy, 22), 0, 0.62, -0.12, [-0.28, 0, 0], [1, 1.28, 0.98]), pa(boll(0.62, hy, 16), 0, -0.1, 0.1, [0, 0, 0], [1.15, 0.7, 1.05]),
      ...[-1, 1].flatMap((s) => [pa(boll(0.27, '#fffdf4', 14), s * 0.34, 0.42, 0.68), kantad(pa(boll(0.15, '#15131a', 10), s * 0.33, 0.42, 0.87, [0, 0, 0], [1, 1, 0.6]), 0), kantad(pa(boll(0.055, '#fff', 6), s * 0.33 + 0.06, 0.5, 0.95), 0), kantad(pa(boll(0.12, '#ff9dc8', 8), s * 0.6, 0.12, 0.62, [0, s * 0.6, 0], [1, 0.6, 0.3]), 0)]),
      kantad(ror([[-0.15, 0.08, 0.76], [0, 0.0, 0.8], [0.15, 0.08, 0.76]], 0.028, '#4a2352', 7, 5), 0),
    ]), 0.04), 0.04, vrakfarg));
    // Ögonlocken är skålar som fälls upp.
    this.lock = ihav(sak(samman([-1, 1].map((s) => pa(farga(new THREE.SphereGeometry(0.3, 14, 8, 0, 2 * P, 0, P * 0.52), '#8650c2'), s * 0.34, 0, 0))), 0.03), 0.03, vrakfarg);
    this.lock.position.set(0, 0.42, 0.68);
    this.mossa = ihav(sak(samman([svarv([[0.5, 0], [0.54, 0.1], [0.52, 0.24], [0.76, 0.42], [0.72, 0.56], [0.3, 0.62], [0, 0.6]], (_x, y) => (y < 0.25 ? '#24375e' : '#fffaf0'), 20), pa(ring(0.54, 0.045, '#ffc933'), 0, 0.15, 0, [P / 2, 0, 0]), pa(boll(0.4, '#15203c', 12), 0, 0.02, 0.4, [0.25, 0, 0], [1.05, 0.16, 0.75]), pa(boll(0.11, '#ffc933', 9), 0, 0.36, 0.62)]), 0.035), 0.035, vrakfarg);
    this.kropp.add(this.lock, this.mossa);
    this.g.add(this.kropp, this.armar.g);
    this.g.position.set(BLACKFISK.u, BLACKFISK.v + 0.35, -2.2);
    vrak.add(this.g);
    if (u.blackfisk >= 1) this.vaken = 1;
  }
  rita(t: number, dt: number) {
    const { u, g } = this;
    g.visible = u.fas !== 'vraket' ? u.fas === 'upp' : u.v > 4.4 || u.u < -2;
    const ljus = u.blackfisk;
    this.vaken += ((ljus > 0.12 ? 1 : 0) - this.vaken) * Math.min(1, dt * 5);
    this.glad += ((ljus >= 1 ? 1 : 0) - this.glad) * Math.min(1, dt * 4);
    const v = this.vaken, k = this.glad, andas = sin(t * (v > 0.5 ? 3 : 1.4)), hopp = k * Math.abs(sin(t * 6)) * 0.22;
    this.kropp.position.y = 0.35 + andas * 0.05 + hopp;
    this.kropp.scale.set(1 - andas * 0.03 - hopp * 0.2, 1 + andas * 0.03 + hopp * 0.3, 1);
    this.kropp.rotation.set(0.12 * (1 - v), 0.5, sin(t * 0.8) * 0.05 + k * sin(t * 6) * 0.1);
    this.lock.rotation.x = 0.55 * (1 - v) - 1.5 * v;
    this.lock.scale.setScalar(1 - 0.25 * v);
    this.mossa.position.set(0, 1.52 + k * (0.25 + Math.abs(sin(t * 6 + 0.6)) * 0.3), -0.3);
    this.mossa.rotation.set(-0.25 + 0.5 * (1 - v), 0, 0.18 * (1 - v) + k * sin(t * 6) * 0.2);
    this.rad.forEach((rad, a) => {
      // De två främre armarna håller i benet och räcker fram det, de andra ligger i ringlar på golvet.
      const fram = a < 2, s = a % 2 ? 1 : -1, vinkel = fram ? 0 : ((a - 2) / 6) * 2 * P + 0.4;
      rad.forEach((p, i) => {
        const f = i / 10, vag = sin(t * (1.6 + v * 2) - f * 4 + a * 1.3) * (0.1 + 0.16 * v);
        if (fram) p.set(s * (0.42 + 0.35 * sin(f * P)) * (1 - f * 0.62) + 0.45 * f, 0.1 + f * (0.15 + 0.75 * v + k * 0.7) + vag * f, 0.35 + f * (0.75 + 0.25 * v) + k * f * 0.2);
        else p.set(cos(vinkel) * (0.35 + f * 1.25) + sin(vinkel) * vag, 0.12 - Math.min(0.42, f * 1.1) + (k * 0.9 + 0.12) * f * f * (1 + sin(t * 6 + a)) + 0.16 * sin(f * 9 + a) * f, Math.max(-0.9, sin(vinkel) * (0.3 + f * 0.95) + cos(vinkel) * vag));
      });
      this.armar.satt(a, rad, (i) => 0.17 * (1 - i / 11.5) + 0.025);
    });
    this.ben.set(0.47, 0.42 + 0.75 * v + sin(t * 2) * 0.05, 1.25 + 0.25 * v).applyQuaternion(g.quaternion).add(g.position);
    this.vrak.localToWorld(this.ben);
  }
}

/** Ekolodets vågor: ringar som far ut från ubåten i bildens plan. */
const ekoljus = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { f: { value: 9 } },
  vertexShader: 'varying vec2 vU;void main(){vU=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `${BRUS}uniform float f;varying vec2 vU;void main(){float r=length(vU)*9.,a=0.;for(int i=0;i<3;i++){float R=1.9+(f-float(i)*.13)*9.5;a+=step(1.9,R)*(1.-smoothstep(.0,.1+R*.012,abs(r-R)))*(1.-smoothstep(3.5,8.6,R))*(1.-float(i)*.25);}
gl_FragColor=vec4(vec3(.2,.55,.95)*a*.75,1.);
#include <colorspace_fragment>
}`,
});

/** Ett märke som syns i mörkret, framför bjälkarna i vraket. */
const overst = (r: Ring) => { r.g.renderOrder = 7; (r.g.material as THREE.Material).depthTest = false; };

/** Allt som syns på ubåtsfärden: båten, vraket och de som bor där, läckorna och pilarna. Den flyttar också kameran. */
export class Fard {
  readonly form: Ubatsform;
  readonly vrak: Vrakvy;
  readonly blackfisken: Blackfisken;
  private armar: Armvy;
  private lyktor: Lyktmaneter;
  private valen: Valen;
  private radda: Radda;
  private muranan: Muranan;
  private svart: Vrakmorker;
  private stiga: Uppstig[];
  private lapp: THREE.Group[] = [];
  private lackor: { ring: Ring; knapp: Handlingsknapp; g: THREE.Group; spricka: THREE.Object3D }[];
  private lacklage = [0, 1].map(() => new THREE.Vector3());
  private pil = VEM.map((vem) => new Visare(vem));
  private eko = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ekoljus());
  private lockring: { ring: Ring; knapp: Handlingsknapp; g: THREE.Group };
  private ekotid = 9;
  private skak = 0;
  private kupol: [number, number] = [1, 1];
  /** Hur mycket färdens egen kamera har tagit över, och vart den tittar i sidled. */
  kamera = 0;
  /** Sant när bilden är ovanför ytan. Då följer spelets vanliga kamera hundarna igen. */
  ovan = false;
  private styrka = 0.8;
  private ras = 0;
  private pust = 0;
  /** 1 när kameran åker utmed vraket. Då är skuggorna svagare, så att rummen syns. */
  get snitt() {
    const u = this.hav.ubat!;
    return mjuk(this.kamera * 2.8) * (u.fas === 'upp' ? 1 - mjuk(u.tid / 1.6) : 1);
  }
  private fore = 0;
  private morker = 0;
  private bubbel = 0;
  /** Sekunder sedan lampan tändes. Då vaknar ubåten med ett litet skutt. */
  private vaknade = 9;

  constructor(private vy: Varldsvy, private hav: Havet, private bubblor: Bubblor, private moln: Sandmoln) {
    const u = hav.ubat!, { rot } = vy;
    this.vrak = new Vrakvy(rot, u);
    this.form = new Ubatsform(rot, ihav, true);
    this.form.tak = YTAN;
    this.svart = new Vrakmorker(vy, u);
    this.radda = new Radda(this.vrak.inne, u);
    this.muranan = new Muranan(this.vrak.inne, u);
    this.blackfisken = new Blackfisken(this.vrak.inne, u);
    this.armar = new Armvy(this.vrak.inne, u, this.svart.arm);
    this.lyktor = new Lyktmaneter(vy, u);
    this.valen = new Valen(rot, u);
    rot.add(this.eko);
    this.eko.scale.setScalar(9);
    this.eko.renderOrder = 7;
    this.eko.frustumCulled = false;
    this.stiga = [0, 1].map((i) => new Uppstig(rot, vy.v.typer[i].formaga));
    // Genomskinliga saker ritas sist, så pilarna räknas dit för att synas i mörkret.
    this.pil.forEach((p) => (rot.add(p.g), p.g.traverse((o) => o instanceof THREE.Mesh && ((o.material as THREE.Material).transparent = true))));
    // En läcka: en spricka i glaset, ringen och knappen i den hundens färg. Efteråt sitter det ett plåster där.
    this.lackor = VEM.map((vem) => {
      const g = new THREE.Group(), r = new Ring(0.5, vem, 'klick'), knapp = new Handlingsknapp(vem), spricka = ihav(sak(samman(Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 2 * P, l = 0.2 + slump(i, 1) * 0.16; return pa(farga(new THREE.ConeGeometry(0.045, l, 4), '#ffffff'), cos(a) * l * 0.5, sin(a) * l * 0.5, 0, [0, 0, a - P / 2]); })), 0.02), 0.02);
      r.g.rotation.x = P / 2;
      // Ovanför kupolen, så att hunden syns under knappen.
      knapp.g.position.set(0, 2.1, 0.3);
      // Märkena syns i mörkret.
      overst(r);
      g.add(r.g, knapp.g, spricka);
      rot.add(g);
      return { ring: r, knapp, g, spricka };
    });
    const lr = new Ring(1.15, 'skall', 'klick'), lk = new Handlingsknapp('skall'), lg = new THREE.Group();
    lr.g.rotation.x = P / 2;
    overst(lr);
    lk.g.position.set(0, 0, 0.4);
    lg.add(lr.g, lk.g);
    rot.add(lg);
    this.lockring = { ring: lr, knapp: lk, g: lg };
    if (u.framme) (this.kupol = [0, 0]), (this.vrak.g.visible = false);
  }
  /** Var läckan sitter, i världen: där kupolen möter skrovet, på den sida som vetter mot kameran. Där skymmer varken den eller plåstret hunden. */
  private vid(n: number, ut: THREE.Vector3) {
    const k = KUPOL[n], s = sin(this.form.g.rotation.y) < 0 ? 1 : -1;
    return this.form.kropp.localToWorld(ut.set(s * (k.r + 0.1), k.y - 0.32, k.z + 0.12));
  }
  handelse(typ: string, hund: number | undefined, x: number, y: number) {
    const u = this.hav.ubat!, [px, py, pz] = [u.pos.x, u.pos.y, u.pos.z];
    if (typ === 'skall' && hund !== undefined && u.ombord(hund as 0 | 1) && u.fas !== 'vantar') this.ekotid = 0;
    if (typ === 'hav:dunk') (this.skak = 1), this.bubblor.moln(px + u.fart.u * 0.6, py, pz + 1, 12, 0.12, 2);
    if (typ === 'hav:lampan') (this.vaknade = 0), this.bubblor.moln(px - 2.6, py, pz + 0.4, 16, 0.14, 1.8);
    if (typ === 'hav:inne') this.bubblor.moln(x, y + 0.4, pz, 14, 0.14, 1.6);
    if (typ === 'hav:lossa') this.bubblor.moln(px, py + 1.4, pz, 26, 0.18, 1.8);
    if (typ === 'hav:lucka') (this.skak = 0.35), this.bubblor.moln(x, y, pz + 0.6, 22, 0.17, 2.4), this.moln.runt(x, y - 1.6, pz, 6, 1.4, 0.6);
    if (typ === 'hav:armputt') (this.skak = 0.7), this.bubblor.moln(x + 0.8, y, pz + 0.8, 14, 0.13, 2.2);
    if (typ === 'hav:armslapp') (this.skak = Math.max(this.skak, 0.15)), this.bubblor.moln(x, y, pz + 1, 9, 0.1, 1.4);
    if (typ === 'hav:kista') (this.skak = Math.max(this.skak, 0.25)), this.bubblor.moln(x, y, pz + 0.8, 8, 0.1, 1.4);
    if (typ === 'hav:rullar') this.moln.runt(px, py - 1.6, pz - 1, 7, 3.4, 0.5);
    if (typ === 'hav:glider') (this.skak = 1.2), this.moln.runt(VRAK.x, 0.4, VRAK.z, 16, 9, 1.4);
    if (typ === 'hav:tat' && hund !== undefined) {
      const n = this.vy.v.typer[hund].formaga === 'skall' ? 0 : 1, p = this.form.kropp.worldToLocal(this.vid(n, new THREE.Vector3())), g = ihav(sak(lada(0.4, 0.15, 0.06, (x_) => (Math.abs(x_) < 0.08 ? '#fffdf4' : '#ffd9b0'), 0.05), 0.02) as THREE.Group, 0.02);
      g.position.copy(p);
      g.position.y -= 0.12;
      g.position.z += 0.24 * (this.lapp.length > 1 ? -1 : 1);
      g.rotation.set(0, p.x < 0 ? -P / 2 : P / 2, 0.3, 'YXZ');
      this.form.kropp.add(g);
      this.lapp.push(g);
    }
  }

  rita(kam: THREE.PerspectiveCamera, hundar: readonly Hund[], slang: Slangvy, t: number, dt: number) {
    const { vy, form } = this, u = this.hav.ubat!, { v } = vy, mitt = (v.hundar[0].z + v.hundar[1].z) / 2, nara = mitt < VRAK.z + 40, tatt = mitt < VRAK.z + 19;
    // Före blåsfisken står kammen i vägen. Då räcker skrovet på vraket, men ubåten ska stå där redan när de kommer ut genom springan.
    form.visa(nara);
    this.vrak.inne.visible = tatt;
    if (!nara) {
      this.svart.rita(kam, form, 0, 9);
      this.vrak.g.visible = false;
      this.stiga.forEach((s) => s.rita(t, dt, null, false));
      this.pil.forEach((p) => p.rita(t, dt, false, 0));
      this.lackor.forEach((q) => (q.g.visible = false));
      this.lockring.g.visible = this.eko.visible = false;
      return;
    }
    this.lyktor.rita(t, dt, this.ovan);
    this.valen.rita(t, dt, this.ovan);
    const aker = u.fas === 'vraket' || u.fas === 'upp', startad = u.fas !== 'vantar', start = u.fas === 'start' ? u.tid : startad ? 9 : 0;
    this.vrak.g.visible = u.glid.y > -33 && !u.framme;
    this.vrak.linjen.visible = kam.position.z < VRAK.z + 1.7 + dimma.langt.value;
    this.skak = Math.max(0, this.skak - dt * 2.4);
    // Strömmen ur springan, som bläckfisken blåser mot dem.
    if (u.haller) for (this.pust += dt * 22; this.pust > 1; this.pust--) { const [x, y] = u.ut(-5.6, 7.4 + Math.random() * 2.6); this.bubblor.ny(x, y, VRAK.z + 1 + Math.random() * 0.8, 0.05 + Math.random() * 0.12, 0.35, 0.3, 3.4); }
    this.vrak.glant = this.armar.glant;
    if (this.vrak.g.visible) this.armar.rita(t, dt), this.vrak.rita(t, dt), this.radda.rita(t, dt), this.muranan.rita(t, dt), this.blackfisken.rita(t, dt);

    // Ute i det ljusa vattnet räcker en svagare lampa.
    this.styrka += ((aker ? 0.8 - 0.52 * mjuk((-12 - (u.fas === 'upp' ? -99 : u.u)) / 5) - 0.12 * mjuk((u.pos.y - 13) / 8) : 0.8) - this.styrka) * Math.min(1, dt * 4);
    // Medan vraket rasar strömmar luften ur det, och det river upp sand där det skrapar mot kanten.
    if (u.glid.t > 0.6 && this.vrak.g.visible) for (this.ras += dt * 26; this.ras > 1; this.ras--) {
      const [x, y] = u.ut(-15 + Math.random() * 28, Math.random() * 11);
      this.bubblor.ny(x, y, VRAK.z + 0.5 + Math.random() * 1.6, 0.06 + Math.random() ** 2 * 0.3, 0.9, 1.5);
      if (Math.random() < 0.16) this.moln.puff(new THREE.Vector3(2.4 + Math.random() * 3, 0.2, VRAK.z + 0.6 + Math.random() * 2), [1.2, 0.9, 0.8], 0.9 + Math.random() * 0.7, 1.8);
    }

    // Kupolerna: öppna tills båda sitter, och öppna igen vid stranden.
    const oppna = !startad || u.fas === 'strand' || start < 0.7 ? 1 : 0;
    this.kupol = this.kupol.map((k, i) => k + ((u.framme ? 0 : oppna) - k) * Math.min(1, dt * (oppna ? 9 : 7 - i * 1.4))) as [number, number];
    const skutt = (this.vaknade += dt) < 0.7 ? sin((this.vaknade / 0.7) * P) * 0.34 : 0, darr = this.skak * sin(t * 46) * 0.09, gung = u.fas === 'vantar' ? 0 : 1, yta = u.fas === 'ytan' || u.fas === 'strand' || u.fas === 'klar';
    form.g.position.set(u.pos.x + darr, u.pos.y + skutt + sin(t * 1.7) * 0.05 * gung + (yta ? sin(t * 1.25) * 0.1 : 0) + darr * 0.6, u.pos.z);
    form.g.rotation.y = u.kurs;
    form.g.rotation.z = u.fas === 'vantar' || !u.tand ? 0 : yta ? sin(t * 1.05) * 0.06 : sin(t * 1.3) * 0.03;
    form.rita(t, dt, { fart: start < 1.2 ? 0 : u.fas === 'klar' || u.fas === 'strand' ? 0 : 0.6 + Math.hypot(u.fart.u, u.fart.v, u.fart.z), lutning: u.lutning + (u.fas === 'vantar' ? -u.rull * 0.6 : 0) + (yta ? sin(t * 0.9) * 0.05 : 0), lampa: u.tand ? u.lampa : null, styrka: this.styrka * (1 - mjuk((u.pos.y - YTAN + 3.2) / 1.5)), oppen: this.kupol });
    // Hundarna sitter där ubåten är i bilden, och lutar med den.
    hundar.forEach((h, i) => {
      if (!u.ombord(i as 0 | 1) || (u.fas !== 'vantar' && u.fas !== 'strand' ? false : v.hundar[i].snurr > 0)) return;
      const n = v.typer[i].formaga === 'skall' ? 0 : 1, sitter = Math.hypot(v.hundar[i].x - u.plats(i as 0 | 1)[0], v.hundar[i].y - u.plats(i as 0 | 1)[1]) < 0.05;
      if (!sitter) return;
      const p = form.kropp.localToWorld(new THREE.Vector3(0, U.sits[n][1], U.sits[n][0]));
      h.f.g.position.copy(vy.rot.worldToLocal(p));
      h.f.g.rotation.order = 'YXZ';
      h.f.g.rotation.x = -u.lutning;
      // De tittar ut mot oss, och den lilla följer lampan med blicken.
      const s = sin(form.g.rotation.y), l = n ? 0 : Math.asin(klam(sin(u.lampa) * cos(u.lutning) - Math.abs(cos(u.lampa)) * sin(u.lutning), -1, 1));
      h.f.huvud.rotation.y = -s * (n ? 0.75 : 0.62) + sin(t * 0.7 + i * 2) * 0.16;
      h.f.huvud.rotation.x += (startad ? -klam(l, -0.4, 0.9) * 0.75 : 0) - 0.06;
      h.ring.g.visible = false;
    });
    slang.fram += ((v.hundar.some((h) => h.ombord) ? 1 : 0) - slang.fram) * Math.min(1, dt * 3);
    if (startad) slang.lossa(u.fas !== 'start');

    // Propellern virvlar upp bubblor bakom.
    this.bubbel += dt * (aker ? 9 + Math.hypot(u.fart.u, u.fart.v) * 5 : start > 1.1 && start < 9 ? 30 : 0);
    const bak = form.kropp.localToWorld(new THREE.Vector3(0, 0, -2.8));
    for (; this.bubbel > 1; this.bubbel--) this.bubblor.ny(bak.x, bak.y, bak.z, 0.04 + Math.random() * 0.1, 0.5, 0.6);

    // Ljuset i vraket.
    this.morker += ((u.fas === 'vraket' ? 0.92 : u.fas === 'start' ? mjuk((start - 0.3) / 1.3) * 0.92 : u.fas === 'vantar' ? 0.35 : 0.2) - this.morker) * Math.min(1, dt * 4);
    lampljus.morker.value = this.morker;
    lampljus.sken.value.set(u.pos.x, u.pos.y, 0.5 + 0.5 * form.ljusstyrka);
    lampljus.lampan.value.set(form.ljus.x, form.ljus.y, u.lampa, form.ljusstyrka);

    this.stiga.forEach((s, i) => { const h = v.hundar[i], [x, z] = u.plan.ombord[i]; s.rita(t, dt, u.fas === 'vantar' && !h.ombord && h.z < VRAK.z + 11 ? [x, z] : null, u.kanOmbord(h, i as 0 | 1)); });
    this.visaVagen(t, dt);
    this.ritaLackor(t, dt);
    this.ekotid += dt;
    this.eko.visible = this.ekotid < 1.1;
    this.eko.position.set(u.pos.x, u.pos.y, u.pos.z + 1.4);
    (this.eko.material as THREE.ShaderMaterial).uniforms.f.value = this.ekotid;
    this.filma(kam, t, dt);
    // Det blir svart medan pärlorna lyser i lyktan, och ljusnar igen när de kör ut genom fönstret.
    this.svart.rita(kam, form, u.fas === 'start' ? mjuk((start - 0.5) / 1.4) : u.fas === 'vraket' ? 1 - mjuk((-13.4 - u.u) / 3.4) : 0, dt);
    // Lampan når långt när det är svart runt om.
    form.kagla.scale.setScalar(1 + 0.42 * this.svart.styrka);
    // Och strålen själv är svagare där, för annars bleker den det som den lyser på.
    (form.kagla.material as THREE.ShaderMaterial).uniforms.styrka.value *= 1 - 0.68 * this.svart.styrka;
  }

  /** Pilarna syns bara när de har letat en stund: den blå dit lampan ska, och den gula dit båten ska. Runt en stängd lucka som lampan har hittat sitter ringen och knappen för ekolodet. */
  private visaVagen(t: number, dt: number) {
    const u = this.hav.ubat!, i_ = u.fas === 'vraket', x = u.pos.x, y = u.pos.y;
    const mal: P3 | null = !i_ ? null : u.stim < 1 && u.punkt >= 2 && u.punkt < 5 ? [STIM.u, STIM.v, 0.5] : u.punkt >= 3 && u.punkt < 5 && u.u < MURANA.u && u.murana < 0.6 ? [MURANA.u, MURANA.v, 0.3] : u.blackfisk < 1 && u.u < -7.5 && u.v > 6 && u.u > -13 ? [BLACKFISK.u, BLACKFISK.v, 0.42] : null;
    if (mal) {
      const [a, b] = u.ut(mal[0], mal[1]), r = Math.atan2(b - y, a - x);
      this.pil[0].g.position.set(x + cos(r) * 3.7, y + sin(r) * 2.9 + 0.2, u.pos.z + 1.6);
      this.pil[0].rita(t, dt, (u.letar > U.vilse.efter * 0.6 || (mal[0] === BLACKFISK.u && u.vilse > U.vilse.efter)) && !u.lyser(mal[0], mal[1], mal[2], 12), r - P / 2);
    } else this.pil[0].rita(t, dt, false, 0);
    const [mu, mv] = u.mal(), [a, b] = u.ut(mu, mv), r = Math.atan2(b - y, a - x);
    this.pil[1].g.position.set(x + cos(r) * 4, y + sin(r) * 3 + 0.2, u.pos.z + 1.6);
    this.pil[1].rita(t, dt, i_ && (u.vilse > U.vilse.efter || (u.haller && u.tittut.borta > 1.2)), r - P / 2);
    const q = i_ ? u.stangd() : null, { ring: lr, knapp, g } = this.lockring, visa = !!q && q.nr !== 2 && u.sedda[q.nr] && q.d < U.ekolod && !(q.nr === 3 && u.blackfisk < 1 && u.lyser(BLACKFISK.u, BLACKFISK.v, 0.42, 8));
    g.visible = true;
    if (q) { const l = LUCKOR[q.nr], [lx, ly] = u.ut(l.u, l.v); g.position.set(lx, ly, VRAK.z + 2.2); }
    lr.rita(t, dt, { visa, nara: visa });
    knapp.rita(t, dt, visa, visa);
  }
  private ritaLackor(t: number, dt: number) {
    const u = this.hav.ubat!, { v } = this.vy;
    this.lackor.forEach((q, n) => {
      const l = u.lackor.find((p) => v.typer[p.vem].formaga === VEM[n]), p = this.vid(n, this.lacklage[n]);
      q.g.visible = true;
      q.g.position.copy(p);
      q.g.position.z += 0.12;
      q.spricka.visible = !!l;
      q.ring.rita(t, dt, { visa: !!l, nara: !!l });
      q.knapp.rita(t, dt, !!l, !!l);
      if (l && Math.random() < dt * 34) this.bubblor.ny(p.x, p.y, p.z + 0.15, 0.05 + Math.random() * 0.13, 1.6, 1.8);
    });
  }

  /** Kameran på färden: rakt mot vraket och nära, lite före båten. På vägen upp ligger den bakom och tittar mot ljuset. */
  private filma(kam: THREE.PerspectiveCamera, t: number, dt: number) {
    const u = this.hav.ubat!, egen = u.fas === 'start' ? (u.tid > 0.5 ? 1 : 0) : u.fas === 'vraket' || u.fas === 'upp' || (u.fas === 'ytan' && !this.ovan) ? 1 : 0, { pos } = u;
    if (this.ovan) this.kamera = 0;
    this.kamera += (egen - this.kamera) * Math.min(1, dt * (egen ? 1.9 : 1.6));
    if (Math.abs(egen - this.kamera) < 0.002) this.kamera = egen;
    this.fore += (klam(u.fart.u * 0.9, -2.4, 2.4) - this.fore) * Math.min(1, dt * 1.4);
    if (this.kamera <= 0) return;
    const upp = u.fas === 'upp' || u.fas === 'ytan' ? mjuk(u.fas === 'ytan' ? 1 : u.tid / 3.2) : 0, k = mjuk(this.kamera), skak = this.skak * 0.16;
    const fran = new THREE.Vector3(pos.x + this.fore * 0.7, pos.y + 1.1, VRAK.z + 15.8).lerp(new THREE.Vector3(pos.x * 0.86 + 1.2, pos.y - 0.6, pos.z + 14.5), upp), till = new THREE.Vector3(pos.x + this.fore, pos.y + 0.35, VRAK.z).lerp(new THREE.Vector3(pos.x, pos.y + 2.1, pos.z - 3), upp);
    // När vraket rasar backar kameran, så att både ubåten och det syns.
    const se = u.glid.t > 0 && u.glid.t < 50 ? mjuk((u.glid.t - 1.1) / 1.3) * (1 - mjuk((u.glid.t - 4.6) / 2.2)) : 0;
    fran.add(new THREE.Vector3(4.2 * se, -0.6 * se, 7.5 * se));
    till.add(new THREE.Vector3(4.6 * se, -2.4 * se, 0));
    // Medan pärlorna rullar in i lyktan är kameran nära, så att man ser dem landa. När den tänds backar den igen.
    if (u.fas === 'start') {
      const n = mjuk((u.tid - 0.3) / 0.9) * (1 - mjuk((u.tid - U.lampTid - 0.25) / 1));
      fran.add(new THREE.Vector3(1.9 * n, 0.2 * n, -6.6 * n));
      till.add(new THREE.Vector3(1.5 * n, 0.1 * n, 0));
    }
    const titt = new THREE.Vector3(0, 0, -1).applyQuaternion(kam.quaternion).multiplyScalar(14).add(kam.position);
    kam.position.lerp(fran, k).add(new THREE.Vector3(sin(t * 41) * skak, cos(t * 37) * skak, 0));
    kam.lookAt(titt.lerp(till, k));
  }
}
