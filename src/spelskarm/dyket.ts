import * as THREE from 'three';
import { INST } from '../installningar';
import type { HUNDAR } from '../karaktarer';
import { vrid } from '../regler/maskiner';
import { havet, type Havet } from '../regler/havet';
import type { HundLage, Varld } from '../regler/varld';
import { YTAN } from '../varldar/korallrevet';
import { notform } from './ankomst';
import { boll, dimma, malat, utanSkugga } from './former';
import { BRYGGA, DACK, Gryning, markhojd, PUMP, STALL } from './gryning';
import { vattnet } from './havsfarg';
import { havsbild, type Hav, type Havsscen } from './havsvy';
import type { Hund } from './hund';
import { akning, blanda, blanda3, klam, mjuk, type Nyckel, type P3 } from './kameravag';
import { type Rad, spelaLater } from './handelseljud';
import { bubblor, knarr, ren, simtag, strandljud } from './havsljud';
import { runt } from './inspelat';
import type { Bilden } from './kapitelvy';
import { brus, ljud, tonen } from './ljud';
import { Rok } from './rok';
import { delningen, glas, gren, grentjock, hindren, hjalm, ingen, inTill, Knippe, RUND, stamfarg, stamtjock, tvaren, undvik, type Slangvy } from './slangvy';
import type { Varldsvy } from './varldsvy';
import type { Framkomst, Resa, Utsikt, Vy } from './vy';
import { Skolj } from './ytan';

const P = Math.PI, { sin, cos } = Math;
type V3 = THREE.Vector3;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** När det händer, i sekunder. Bubblan med husses vissling stiger och spricker. */
const BUBBLA = 2.9, SPRICKER = 4.3;
/** Den stora landar på pumpen, luften skjuter iväg den lillas hjälm och den landar. Sedan tvärtom. */
const PUMP1 = 6.4, UPP1 = 6.85, PA1 = 7.85, PUMP2 = 8.9, UPP2 = 9.3, PA2 = 10.3;
/** Hjälmarna klingar ihop, de tar sats, hoppar, plaskar i och når botten. */
const KLING = 11.05, HOPP = 12.15, PLASK = 13.1, BOTTEN = 20.1, SLUT = 21.8;
const FOV = 36;
/** Här spricker bubblan. */
const VID: P3 = [0.1, DACK + 0.95, 9.1];
/** Hur pumpens balk lutar. Plus är den högra änden ner. */
function balken(t: number) {
  const slag = (vid: number) => { const f = t - vid; return f < 0 ? 0 : f < 0.13 ? (f / 0.13) ** 2 : 1 - 0.16 * Math.exp(-(f - 0.13) * 9) * Math.abs(sin((f - 0.13) * 22)); };
  return PUMP.lut * (-1 + 2 * slag(PUMP1) - 2 * slag(PUMP2));
}
/** Där en hund står på balken: -1 är den vänstra änden och 1 den högra. */
const pedal = (sida: number, t: number): P3 => { const l = balken(t); return [PUMP.x + sida * cos(l) * PUMP.arm, DACK + PUMP.hojd - sida * sin(l) * PUMP.arm + 0.125, PUMP.z]; };
/** Marken på klippan och bryggans plankor. Där det lutar är det högsta stället under tassarna som gäller. */
const golv = (x: number, z: number) => blanda(DACK, Math.max(...[-0.4, 0, 0.4].map((d) => markhojd(x, z + d))) - 0.02, mjuk(z, BRYGGA.gang[2] + 0.4, BRYGGA.gang[2] + 1.1));

interface Lage { p: P3; vinkel: number; luft?: boolean; snurr?: number }
/** En hunds väg genom scenen: bitar i tur och ordning, där varje bit börjar där den förra slutade. */
class Vag {
  private bitar: { a: number; b: number; f: (f: number, t: number) => Lage }[] = [];
  constructor(private t: number, private p: P3, private vinkel: number) {}
  private lagg(b: number, f: (f: number, t: number) => Lage) {
    this.bitar.push({ a: this.t, b, f });
    const slut = f(1, b);
    (this.t = b), (this.p = slut.p), (this.vinkel = slut.vinkel);
    return this;
  }
  /** Springer genom punkterna och är framme vid tiden b. mjukt är hur stor del av tiden den tar fart och bromsar. Med vinkel går den åt sidan eller baklänges. */
  till(b: number, punkter: [number, number][], [start, broms] = [0.25, 0.25], vinkel?: number) {
    const k = new THREE.CatmullRomCurve3([[this.p[0], this.p[2]], ...punkter].map(([x, z]) => v3(x, 0, z)), false, 'centripetal'), topp = 1 / (1 - start / 2 - broms / 2);
    k.arcLengthDivisions = 300;
    return this.lagg(b, (f) => {
      const u = klam(topp * (f < start ? (f * f) / (2 * start) : f > 1 - broms ? 1 - start / 2 - broms / 2 - (1 - f) ** 2 / (2 * broms) : f - start / 2)), q = k.getPointAt(u), r = k.getTangentAt(klam(u, 0.02, 0.98));
      return { p: [q.x, golv(q.x, q.z), q.z], vinkel: vinkel ?? Math.atan2(r.x, r.z) };
    });
  }
  vanta(b: number, vinkel = this.vinkel) {
    const { p } = this;
    return this.lagg(b, () => ({ p, vinkel }));
  }
  hopp(b: number, till: P3, hojd: number, vinkel: number, volt = 0) {
    const { p } = this;
    return this.lagg(b, (f) => { const [x, y, z] = blanda3(p, till, f); return { p: [x, y + 4 * hojd * f * (1 - f), z], vinkel, luft: f < 1, snurr: volt * 2 * P * mjuk(f, 0.12, 0.86) }; });
  }
  egen(b: number, f: (f: number, t: number) => Lage) {
    return this.lagg(b, f);
  }
  vid(t: number): Lage {
    const q = this.bitar.find((s) => t < s.b) ?? this.bitar.at(-1)!;
    return q.f(klam((t - q.a) / (q.b - q.a)), Math.min(t, q.b));
  }
}

/** Droppar som kastas upp ur vattnet och faller igen. Ett enda ritanrop. */
class Droppar {
  readonly m = utanSkugga(new THREE.InstancedMesh(boll(1, '#ffffff', 8), malat, 90));
  private alla = Array.from({ length: 90 }, () => ({ p: v3(0, 0, 0), v: v3(0, 0, 0), t: 9, liv: 1, s: 0 }));
  private n = 0;
  constructor() {
    this.m.frustumCulled = false;
    this.alla.forEach((_, i) => this.m.setColorAt(i, new THREE.Color(['#ffffff', '#bfe9f4', '#ffd9c4'][i % 3])));
  }
  kasta(x: number, y: number, z: number, n: number, ut: number, upp: number, s: number) {
    for (let i = 0; i < n; i++) {
      const q = this.alla[this.n++ % 90], a = Math.random() * 7, u = ut * (0.25 + Math.random() * 0.75);
      Object.assign(q, { t: 0, liv: 0.6 + Math.random() * 0.6, s: s * (0.4 + Math.random() * 0.8) });
      q.p.set(x + cos(a) * 0.2, y, z + sin(a) * 0.2);
      q.v.set(cos(a) * u, upp * (0.45 + Math.random() * 0.65), sin(a) * u);
    }
  }
  steg(dt: number) {
    const o = new THREE.Matrix4();
    let syns = false;
    this.alla.forEach((q, i) => {
      q.t += dt;
      q.v.y -= 9.5 * dt;
      q.p.addScaledVector(q.v, dt);
      const s = q.t < q.liv ? q.s * (1 - (q.t / q.liv) ** 3) : 0;
      syns ||= s > 0;
      this.m.setMatrixAt(i, o.makeScale(s, s, s).setPosition(q.p));
    });
    this.m.visible = syns;
    this.m.instanceMatrix.needsUpdate = true;
  }
}

/** Slangens ringar längs stammen, och i varje gren till en hjälm. */
const STAM = 190, GREN = 46;

/**
 * Vägen till Korallrevet, efter bokskogen. Det gryr där skogen möter havet, och hundarna springer ut på en gammal brygga. En bubbla kommer upp ur djupet, och i den hörs husses vissling.
 * På bryggan står en luftpump med en balk att hoppa på. Den ena hoppar, och luften skjuter iväg den andras hjälm så att den landar på huvudet.
 * Sedan hoppar de i. Kameran går genom ytan med dem och följer slangen ner till botten, där kapitlet börjar. Allt händer i kapitlets egen värld, så det finns inget klipp.
 */
export class Dyket implements Resa, Framkomst, Havsscen {
  readonly scen: THREE.Scene;
  readonly kam = new THREE.PerspectiveCamera(40, 1, 0.5, 400);
  readonly ankomst: Framkomst = this;
  t = 0;
  /** Hundarna i förra bilden, så att de lutar sig in i svängarna. */
  fore: HundLage[];
  /** Sant tills skummet har sköljt över bilden. */
  ovan = true;
  private hav: Havet;
  private start: HundLage[];
  private sim;
  private vagar: Vag[];
  private vy: Pick<Varldsvy, 'film' | 'rot'> & Partial<Varldsvy>;
  private skall: (i: number) => void;
  private g = new THREE.Group();
  private kuliss = new Gryning();
  private skolj = new Skolj(true);
  private rok = new Rok();
  private droppar = new Droppar();
  private noter = [0, 1, 2].map(() => utanSkugga(notform()));
  private bubblan = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), glas);
  private ringar = Array.from({ length: 4 }, () => ({ m: new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-P / 2), new THREE.MeshBasicMaterial({ color: '#ffeadf', transparent: true, depthWrite: false })), t: 9, s: 1 }));
  /** Hjälmarna så länge de inte sitter på huvudet, i en grupp med samma plats och riktning som huvudets led. */
  private hjalmar;
  private knippe: Knippe;
  private delning = v3(-0.9, DACK + 0.14, 13.6);
  private fart = v3(0, 0, 0);
  private topp = [v3(0, 0, 0), v3(0, 0, 0)];
  /** Det som varje hjälm snurrar runt just nu. */
  private axlar = [v3(1, 0, 0), v3(1, 0, 0)];
  private val = [ingen(), ingen()];
  private blick = [0, 1].map(() => ({ sida: 0, upp: 0, vikt: 0 }));
  private gomda = new Set<THREE.Object3D>();
  private gjort = new Set<string>();
  private ritad = 0;
  private forsta = true;
  private taget = 0;
  /** Havets egen dimma, som kommer tillbaka när de är under ytan. */
  private dis: { fog: THREE.Fog; farg: THREE.Color } | null = null;

  constructor(private k: typeof HUNDAR, private v: Varld, vy: Vy) {
    this.vy = vy.varld!;
    this.skall = (i) => vy.skallar(i);
    this.hav = havet(v)!;
    this.start = v.hundar.map((h) => ({ ...h }));
    this.fore = this.start;
    this.sim = this.hav.simning.sim.map((s) => ({ ...s, vill: [...s.vill], vatten: [...s.vatten] }));
    this.vagar = v.hundar.map((_, i) => this.vagen(i));
    this.hjalmar = k.map((q) => { const h = hjalm(q), bar = new THREE.Group(); bar.add(h.g); bar.scale.setScalar(h.skala); return { ...h, bar }; });
    const grenar = k.map((q) => gren(q, GREN));
    this.knippe = new Knippe([STAM, GREN, GREN], 12, (ror, i) => (ror ? grenar[ror - 1](i) : stamfarg(i)));
    this.bubblan.renderOrder = 5;
    this.g.add(this.kuliss.g, this.rok.m, this.droppar.m, this.bubblan, this.knippe.g, ...this.hjalmar.map((h) => h.bar), ...this.noter, ...this.ringar.map((r) => r.m));
    this.vy.rot.add(this.g, this.skolj.m);
    this.vy.film = true;
    this.scen = (this.vy.rot.parent as THREE.Scene | null) ?? new THREE.Scene();
    const bild = this.bild();
    if (bild) bild.scen = this;
    this.steg(0);
  }
  private bild = () => havsbild(this.vy as Varldsvy);
  private nr = (i: number) => (this.k[i].storlek === 'liten' ? 0 : 1);

  /** Allt en hund gör, från träden till botten. */
  private vagen(i: number): Vag {
    const n = this.nr(i), hem = this.start[i], ut = Math.sign(hem.x) * 1.5;
    const ner = (t: number): Lage => {
      // Först djupt av hoppet, sedan i lagom takt med ett par bromsande simtag på slutet.
      const [p, q] = akning([
        [PLASK, [ut, YTAN - 0.3, 7.2], [0, 0, 0]], [PLASK + 0.6, [ut * 0.96, 20.9, 6], [0, 0, 0]], [PLASK + 1.9, [ut * 0.8, 16.4, 4.9], [n ? 0 : 0.6, 0, 0]], [PLASK + 3.4, [ut * 0.86, 11.6, 3.4], [n ? 0 : 5.6, 0, 0]], [PLASK + 4.9, [ut * 1.1, 6.9, 1.8], [n ? 0 : 2 * P, 0, 0]],
        [BOTTEN - 0.75, [hem.x, 1.2, 0.35], [n ? 0 : 2 * P, 0, 0]], [BOTTEN, [hem.x, hem.y, hem.z], [n ? 0 : 2 * P, 0, 0]],
      ], t);
      return { p, vinkel: hem.vinkel, luft: t < BOTTEN, snurr: q[0] % (2 * P) };
    };
    const slutet = (q: Vag) => q.till(11.75, [[ut, 12.95]], [0.2, 0.2], P).vanta(11.8).till(HOPP, [[ut, BRYGGA.z0 + 0.15]], [0.3, 0], P).hopp(PLASK, [ut, YTAN - 0.3, 7.2], n ? 1.25 : 1.6, P, n ? 0 : 1).egen(BOTTEN, (_, t) => ner(t)).vanta(SLUT + 9, hem.vinkel);
    if (!n) {
      const upp = (t: number) => pedal(-1, t);
      return slutet(new Vag(-0.35, [2.2, golv(2.2, 36), 36], P).till(3.05, [[2.35, 28], [2.3, 19], [1.9, 15.4], [0.9, 13], [-0.75, 11.95]], [0, 0.22]).vanta(4.9, P).till(5.85, [[-1.7, 12.5], [-2.95, 13.2]]).vanta(PA1 + 0.35, 1.15)
        .till(8.5, [[-3.4, 14.4]], [0.3, 0.1]).hopp(PUMP2, upp(PUMP2), 0.66, P / 2).egen(9.42, (_, t) => ({ p: upp(t), vinkel: P / 2 })).hopp(9.86, [-2.75, DACK, 13.5], 0.5, 2.6).till(10.75, [[-2.2, 12.5], [-0.98, 12.3]]).vanta(10.85, P / 2)
        .till(KLING, [[-0.79, 12.3]], [0.4, 0.1], P / 2).till(11.35, [[-1.02, 12.35]], [0.2, 0.4], P / 2));
    }
    const upp = (t: number) => pedal(1, t);
    return slutet(new Vag(-0.35, [3, golv(3, 38.2), 38.2], P).till(3.25, [[3, 29], [2.95, 20], [2.8, 15.6], [2.1, 13.1], [1.1, 12.05]], [0, 0.22]).vanta(4.95, P).till(5.95, [[2.05, 12.8], [2.6, 14.8]]).hopp(PUMP1, upp(PUMP1), 0.66, -P / 2)
      .egen(PUMP2 + 0.09, (_, t) => ({ p: upp(t), vinkel: -P / 2, luft: t > PUMP2 })).hopp(9.85, [2.25, DACK, 13.3], 1.55, -2.4).vanta(PA2 + 0.16, -2.6).till(10.86, [[0.98, 12.3]]).till(KLING, [[0.76, 12.3]], [0.4, 0.1], -P / 2).till(11.35, [[1.02, 12.35]], [0.2, 0.4], -P / 2));
  }

  get skylt() {
    return this.t >= SLUT - 0.9;
  }
  get slut() {
    return this.t >= SLUT;
  }
  /** Med lugna rörelser syns allt på bryggan, men färden ner till botten hoppas över. */
  get lugn() {
    return this.t < HOPP;
  }
  /** Musiken kommer tillbaka när de är i vattnet, och då hörs den dovt. */
  get kor() {
    return this.t > PLASK;
  }
  /** Direkt ner till botten, strax innan de landar, eller ända till slutet. */
  hoppa(helt = false) {
    this.t = helt ? SLUT : Math.max(this.t, BOTTEN - 1.5);
    this.skolj.f = 9;
    this.under();
    this.forsta = true;
    this.steg(0);
  }
  /** Kulissen tas bort, och allt läggs tillbaka precis som det var. */
  stang() {
    const { vy } = this, bild = this.bild();
    this.v.hundar.forEach((h, i) => Object.assign(h, this.start[i]));
    this.hav.simning.sim.forEach((s, i) => Object.assign(s, this.sim[i]));
    this.under();
    if (bild) bild.scen = null;
    this.kuliss.stang();
    this.g.removeFromParent();
    this.skolj.m.removeFromParent();
    vy.film = false;
  }
  /** Bakom skummet byts gryningen mot havet. */
  private under() {
    if (!this.ovan) return;
    this.ovan = false;
    this.g.visible = false;
    this.gomda.forEach((o) => (o.visible = true));
    this.gomda.clear();
    if (this.dis) this.dis.fog.color.copy(this.dis.farg), dimma.farg.value.copy(this.dis.farg);
    const q = this.bild();
    q?.slang?.nollstall();
    q?.slang?.hjalmar.forEach((h) => (h.g.visible = true));
  }

  steg(dt: number, bredd = 16, hojd = 9) {
    this.t += dt;
    const { t } = this;
    this.kam.aspect = bredd / hojd;
    this.hundarna(t, dt);
    if (t > PLASK - 0.1 && this.ovan && this.skolj.f > 2) this.skolj.f = 0;
    if (this.skolj.rita(dt, bredd / hojd) && this.ovan && t > PLASK) this.under();
    if (this.ovan) this.sakerna(t, dt);
    else this.bubblorna(t, dt);
    this.ljuden();
    // Den första bilden ritas med scenens egen kamera, så att allt är klart innan ljuset tonar bort.
    this.kikare(this.kam, t);
    this.kam.updateProjectionMatrix();
    this.forsta = false;
  }

  private hundarna(t: number, dt: number) {
    this.fore = this.v.hundar.map((h, i) => {
      const forr = { ...h }, q = this.vagar[i].vid(t), steg = Math.max(dt, 1e-3), s = this.hav.simning.sim[i], mal = vrid(q.vinkel, forr.vinkel);
      const vinkel = this.forsta ? q.vinkel : forr.vinkel + mal * Math.min(1, dt * 11), [x, y, z] = q.p, ny = !dt || this.forsta;
      Object.assign(h, { x, y, z, vinkel, vx: ny ? 0 : (x - forr.x) / steg, vy: ny || !q.luft ? 0 : (y - forr.y) / steg, vz: ny ? 0 : (z - forr.z) / steg, paMarken: !q.luft, ombord: '', snurr: q.snurr ?? 0 });
      s.botten = this.ovan || !q.luft;
      return { ...forr, vinkel: ny ? vinkel : vinkel - (vrid(vinkel, forr.vinkel) * INST.steg) / dt, snurr: h.snurr };
    });
    // Tre bromsande simtag innan de tar i botten.
    const tag = [BOTTEN - 3.1, BOTTEN - 1.9, BOTTEN - 0.95].filter((q) => t > q).length;
    if (tag > this.taget && !this.ovan) this.hav.simning.sim.forEach((s) => s.antal++);
    this.taget = tag;
  }

  /** Allt på bryggan som rör sig av sig självt. */
  private sakerna(t: number, dt: number) {
    const tryck = Math.max(...[PUMP1, PUMP2].map((q) => (t < q ? 0 : Math.min(1, (t - q) * 9) * Math.exp(-(t - q) * 1.7))));
    this.kuliss.rita(t, balken(t), tryck);
    this.rok.steg(dt);
    this.droppar.steg(dt);
    // Bubblan bryter ytan, svävar upp till bryggan och spricker.
    const f = klam((t - BUBBLA) / (SPRICKER - BUBBLA)), upp = mjuk(f, 0, 0.92), r = 0.42 + 0.16 * f, vobb = 0.07 * sin(t * 9) * (1 - f * 0.5);
    this.bubblan.visible = f > 0 && f < 1;
    this.bubblan.position.set(VID[0] + sin(t * 2.6) * 0.14, blanda(YTAN - 0.7, VID[1], upp), VID[2]);
    this.bubblan.scale.set(r * (1 + vobb), r * (1 - vobb), r * (1 + vobb));
    this.noter.forEach((n, i) => {
      const q = klam((t - SPRICKER - i * 0.2) / 1.9);
      n.visible = q > 0 && q < 1;
      n.position.set(VID[0] + (i - 1) * 0.62 + sin(t * 2.4 + i) * 0.12 - q * 0.5, VID[1] + 0.1 + q * 1.5 + sin(t * 5 + i * 2) * 0.07, VID[2] - q * 0.5);
      n.rotation.set(0, P, sin(t * 4 + i) * 0.22);
      n.scale.setScalar(0.62 * mjuk(q, 0, 0.12) * (1 - mjuk(q, 0.72, 1)) + 0.001);
    });
    for (const r of this.ringar) {
      r.t += dt;
      const q = klam(r.t / 1.5);
      r.m.visible = r.t < 1.5;
      r.m.scale.setScalar(r.s * (0.3 + 1.5 * Math.sqrt(q)));
      r.m.material.opacity = 0.85 * (1 - q) ** 1.4;
    }
  }
  private ringa(x: number, z: number, s: number) {
    const r = this.ringar.reduce((a, b) => (b.t > a.t ? b : a));
    Object.assign(r, { t: 0, s });
    r.m.position.set(x, YTAN + 0.03, z);
  }

  /** Bubblor efter hundarna när de sjunker, och sand som virvlar upp när de landar. */
  private bubblorna(t: number, dt: number) {
    const q = this.bild();
    if (!q || !dt) return;
    const kvar = 1 - mjuk(t, PLASK + 0.7, PLASK + 2.6);
    this.v.hundar.forEach((h, i) => {
      if (kvar > 0 && Math.random() < kvar * dt * 60) q.bubblor.moln(h.x, h.y + this.k[i].kropp.hojd * 0.7, h.z, 2, 0.17, 1.2, 0.4);
      this.en(`sand${i}`, BOTTEN + i * 0.02, () => q.moln.runt(h.x, 0.15, h.z, 9, 1.5, this.nr(i) ? 0.5 : 0.38));
    });
  }

  /** Havets vy ritar färdigt först. Sedan läggs gryningen ovanpå, så länge kameran är ovanför ytan. */
  rita({ scen, sol, luft, hundar }: Bilden, hav: Hav, dt: number) {
    if (!this.ovan) return;
    const { t } = this, slang = hav.slang!;
    this.blickarna(hundar, t, dt);
    hundar.forEach((h, i) => {
      h.ring.g.visible = false;
      h.f.g.updateMatrixWorld(true);
      slang.hjalmar[i].g.visible = t >= (this.nr(i) ? PA2 : PA1);
    });
    this.hjalmarna(t, hundar, slang);
    this.slangen(t, dt, hundar, slang);
    vattnet.under.value = 0;
    const dis = scen.fog as THREE.Fog;
    this.dis ??= { fog: dis, farg: dis.color.clone() };
    dimma.nara.value = dis.near = 70;
    dimma.langt.value = dis.far = 280;
    dis.color.set('#8d86a8');
    dimma.farg.value.copy(dis.color);
    // Solen är på väg upp ur havet och lyser in under träden.
    sol.position.set(-11, YTAN + 19, -14);
    sol.target.position.set(0, YTAN, 15);
    sol.color.set('#ffcf9f');
    sol.intensity = 2.3;
    luft.color.set('#a9b9ea');
    luft.groundColor.set('#54708c');
    luft.intensity = 1.55;
    // Den allra första gången ritas även det under ytan, så att allt är laddat när de hoppar i.
    if (this.ritad++) for (const o of [...this.vy.rot.children, this.vy.fjarran!]) if (o !== this.g && o !== this.skolj.m && o.visible) this.gomda.add(o), (o.visible = false);
  }

  /** De tittar på det som händer: bubblan, hjälmen i luften och varandra. */
  private blickarna(hundar: readonly Hund[], t: number, dt: number) {
    const mitt = (i: number) => this.hjalmar[i].mitt.clone().applyMatrix4(this.hjalmar[i].bar.matrixWorld), liten = this.k.findIndex((q) => q.storlek === 'liten'), stor = 1 - liten;
    hundar.forEach((h, i) => {
      const n = this.nr(i), van = hundar[1 - i].f.g.position, p = h.f.g.position, q = this.blick[i];
      const mal = t > BUBBLA + 0.3 && t < SPRICKER + 0.7 ? this.bubblan.position : t > UPP1 - 0.2 && t < PA1 ? mitt(liten) : t > UPP2 - 0.1 && t < PA2 ? mitt(stor) : !n && t > 5.9 && t < UPP1 ? v3(van.x, van.y + 1, van.z) : t > 10.7 && t < 11.4 ? v3(van.x, van.y + 0.9, van.z) : null;
      let sida = 0, upp = 0;
      if (mal) {
        const dx = mal.x - p.x, dz = mal.z - p.z, hojd = this.k[i].kropp.hojd;
        sida = klam(vrid(Math.atan2(dx, dz), this.v.hundar[i].vinkel), -1, 1);
        upp = klam(Math.atan2(mal.y - p.y - hojd, Math.max(0.25, Math.hypot(dx, dz))), -0.6, 0.85);
      }
      const m = Math.min(1, dt * 9);
      q.sida += (sida - q.sida) * m;
      q.upp += (upp - q.upp) * m;
      // Blicken släpper lika mjukt som den fastnar.
      q.vikt += ((mal ? 0.85 : 0) - q.vikt) * m;
      h.f.huvud.rotation.y += (q.sida - h.f.huvud.rotation.y) * q.vikt;
      h.f.huvud.rotation.x -= q.upp * 0.9;
    });
  }

  /** Hjälmen står på sitt rör, far iväg i en båge med ett par varv och landar på huvudet. */
  private hjalmarna(t: number, hundar: readonly Hund[], slang: Slangvy) {
    this.hjalmar.forEach((h, i) => {
      const n = this.nr(i), s = STALL[n], [upp, pa] = n ? [UPP2, PA2] : [UPP1, PA1], f = klam((t - upp) / (pa - upp)), { bar } = h;
      this.axlar[i].copy(tvaren(hundar[i].f.g.rotation.y));
      bar.visible = t < pa;
      if (!bar.visible) return void bar.updateMatrixWorld(true);
      // Ringen ligger plant på röret, och glaset tittar ut mot havet. Den skallrar lite när luften är på väg.
      const skaller = t > upp - 0.32 && t < upp ? sin(t * 70) * 0.05 : 0, q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-h.lut + skaller, P, skaller, 'YXZ')), runt = v3(0.86, 0, 0.5).normalize();
      const fot = h.hals.clone().multiplyScalar(h.skala).applyQuaternion(q0), vila = v3(s.x, DACK + s.h + 0.03 + Math.abs(skaller) * 0.6, s.z).sub(fot);
      bar.quaternion.copy(q0);
      bar.position.copy(vila);
      if (!f) this.axlar[i].copy(runt).applyQuaternion(q0);
      else {
        const huvud = hundar[i].f.huvud, slutP = huvud.getWorldPosition(v3(0, 0, 0)), slutQ = huvud.getWorldQuaternion(new THREE.Quaternion()), m = h.mitt.clone().multiplyScalar(h.skala), a = vila.clone().add(m.clone().applyQuaternion(q0)), b = slutP.clone().add(m.clone().applyQuaternion(slutQ));
        const q = q0.clone().slerp(slutQ, mjuk(f, 0.1, 0.9));
        this.axlar[i].lerp(runt.clone().applyQuaternion(q), 1 - mjuk(f, 0.75, 1)).normalize();
        q.multiply(new THREE.Quaternion().setFromAxisAngle(runt, 2 * P * (n ? 2 : 1) * (1 - (1 - f) ** 1.5)));
        const c = a.lerp(b, f);
        c.y += 4 * (n ? 1.7 : 1.95) * f * (1 - f);
        bar.quaternion.copy(q);
        bar.position.copy(c).sub(m.applyQuaternion(q));
      }
      bar.updateMatrixWorld(true);
    });
    this.hjalmar.forEach((h, i) => (h.bar.visible ? h : slang.hjalmar[i]).topp.getWorldPosition(this.topp[i]));
  }

  /** Slangen: från pumpen, runt i en rulle på bryggan, till delningen och ut till hjälmarna. Rullen blir mindre när de tar den med sig. */
  private slangen(t: number, dt: number, hundar: readonly Hund[], slang: Slangvy) {
    const D = this.delning, [a, b] = hundar.map((h) => h.f.g.position), hoppar = t > HOPP;
    const mal = t < PA2 - 0.2 ? v3(-0.9, DACK + 0.14, 13.6) : v3((a.x + b.x) / 2, Math.max(hoppar ? -99 : DACK + 0.14, (a.y + b.y) / 2 + (hoppar ? 0.9 : 0)), Math.max(a.z, b.z) + (hoppar ? 1.1 : 0.55));
    if (mal.z > 13.3) mal.x = -0.9;
    for (let kvar = Math.min(dt, 0.1); kvar > 0; kvar -= 1 / 120) {
      const h = Math.min(kvar, 1 / 120);
      this.fart.addScaledVector(mal.clone().sub(D), 46 * h).multiplyScalar(Math.exp(-9.5 * h));
      D.addScaledVector(this.fart, h);
    }
    if (D.z > BRYGGA.z0) D.y = Math.max(D.y, DACK + 0.14);
    const ut: P3 = [PUMP.x - PUMP.r - 0.2, DACK + 0.3, PUMP.z], rak = Math.max(0, 13.6 - D.z) + 0.4 * Math.abs(D.y - DACK), varv = 3.2 * klam(1 - rak / 7), punkter: V3[] = [v3(...ut), v3(ut[0] - 0.3, DACK + 0.2, ut[2] + 0.05)];
    const C = [-2.95, 16.75], R = 0.5, n = Math.max(1, Math.round(varv * 11));
    for (let k = 0; k <= n; k++) { const v = -0.6 + (k / n) * varv * 2 * P, r = R - 0.03 * sin(k * 1.7); punkter.push(v3(C[0] + cos(v) * r, DACK + 0.09 + (k / 11) * 0.135, C[1] + sin(v) * r)); }
    punkter.push(v3(-2.35, DACK + 0.09, 15.1), v3(-1.15, DACK + 0.09, 14.55), v3(-0.9, DACK + 0.09, 13.95));
    if (D.z < 12.9) punkter.push(v3(blanda(-0.9, D.x, 0.5), DACK + 0.09, 12.95));
    if (D.z < BRYGGA.z0 + 0.6) punkter.push(v3(D.x, DACK + 0.12, BRYGGA.z0 + 0.35));
    if (D.z < BRYGGA.z0 - 0.4) punkter.push(v3(D.x, DACK - 0.02 + Math.max(0, D.y - DACK) * 0.4, blanda(BRYGGA.z0, D.z, 0.3)));
    punkter.push(D.clone());
    const kurva = new THREE.CatmullRomCurve3(punkter, false, 'centripetal');
    kurva.arcLengthDivisions = 260;
    // En bula av luft går genom slangen när någon hoppar på pumpen.
    const bula = (i: number, langd: number, fran: number, till: number) => [[PUMP1, UPP1, 0], [PUMP2, UPP2, 1]].reduce((s, [q, u]) => { const f = (t - q) / (u - q), hit = f >= fran - 0.1 && f <= till + 0.1 ? ((f - fran) / (till - fran)) * langd : -99; return Math.max(s, 0.1 * Math.exp(-(((i - hit) / 3.2) ** 2))); }, 0);
    const hela = kurva.getLength(), vid = (d: number) => kurva.getPointAt(klam(1 - d / hela)), stam = Array.from({ length: STAM }, (_, i) => (i < 9 ? v3(0, 0, 0) : vid(0.4 + ((i - 9) / (STAM - 10)) * (hela - 0.4))));
    delningen(stam, vid);
    this.knippe.satt(0, stam, (i) => stamtjock(i, 0.07, 0.013) + (i < 9 ? 0 : bula(STAM - 1 - i, STAM, 0, 0.72)), RUND);
    const satt = this.hjalmar.map((h, i) => (h.bar.visible ? h : slang.hjalmar[i])), hinder = hundar.flatMap((h, i) => hindren(h, this.k[i], satt[i]));
    this.topp.forEach((till, i) => {
      const slak = Math.max(0, (this.nr(i) ? 3.3 : 3) - D.distanceTo(till)) * 0.5, hall = (p: V3) => ((p.y = Math.max(p.y, p.z > BRYGGA.z0 ? DACK + 0.08 : -99)), p), sidan = Math.sign(till.x - D.x) || 1;
      const p = [D.clone(), hall(D.clone().lerp(till, 0.3).add(v3(sidan * slak * 0.25, -slak * 0.7, slak * 0.35))), hall(D.clone().lerp(till, 0.62).add(v3(sidan * slak * 0.2, -slak * 0.35, slak * 0.6)))];
      // Slangen lägger sig på sidan strax innan hjälmen skjuter iväg, och när hunden slår en kullerbytta.
      const [upp, pa] = this.nr(i) ? [UPP2, PA2] : [UPP1, PA1];
      inTill(satt[i], p, this.axlar[i], this.val[i], dt, (t > upp - 0.35 && t < pa) || this.v.hundar[i].snurr ? 1 : 0);
      const c = new THREE.CatmullRomCurve3(p, false, 'centripetal'), n = this.nr(i);
      c.arcLengthDivisions = 60;
      const rad = c.getSpacedPoints(GREN - 1);
      undvik(rad, hinder);
      this.knippe.satt(i + 1, rad, (k) => grentjock(k, GREN) * 0.9 + ((n ? t > PUMP2 : t < PUMP2) ? bula(k, GREN, 0.72, 1) * 0.8 : 0));
    });
  }

  /** Kameran: lågt över vattnet in mot skogen, fram till pumpen, runt hundarna tills havet syns, och med dem genom ytan. */
  private kikare(kam: THREE.PerspectiveCamera, t: number, hemma?: P3, fram?: THREE.Vector3): P3 {
    const D = DACK, form = kam.aspect, nycklar: Nyckel[] = this.ovan ? [
      [-1, [3, D + 2.3, -1], [1.5, D + 0.9, 23]], [0, [2.4, D + 2.2, 0], [1.4, D + 0.9, 22]], [1.5, [-1.2, D + 1.9, 2.6], [1, D + 0.8, 18]], [2.9, [-6.4, D + 1.3, 5], [0.1, D + 0.7, 14]], [4.3, [-5.2, D + 1.35, 3.9], [-0.1, D + 0.7, 11.6]], [5.7, [-3.9, D + 1.9, 5.2], [-0.8, D + 1.15, 14]],
      [6.8, [-3.1, D + 2, 5.6], [-0.9, D + 1.5, 14.4]], [9.8, [-2, D + 2, 5.8], [-0.3, D + 1.35, 14]], [10.7, [-3.5, D + 1.7, 7.6], [-0.1, D + 0.95, 12.4]], [11.7, [-7, D + 2, 11.4], [0.2, D + 0.8, 11]], [12.6, [-5.6, D + 2.4, 15.2], [0.1, D + 0.8, 8.6]], [13.6, [-4.2, D + 2, 14.6], [0, D - 1.2, 5.8]],
    ] : [
      [PLASK, [4.4, 17.2, 14.6], [0.2, 21.6, 6.8]], [PLASK + 1.2, [5, 15.4, 15], [0.2, 18.6, 5.6]], [PLASK + 3, [5.2, 13.2, 14.6], [0.1, 11.8, 3.4]], [PLASK + 5.2, [3.6, 9.9, 13.6], [0, 4.6, 0.6]], [SLUT - 0.35, hemma ?? [0, 7.6, 12.5], hemma && fram ? [hemma[0] + fram.x * 17.4, hemma[1] + fram.y * 17.4, hemma[2] + fram.z * 17.4] : [0, 0, -3]],
    ];
    const [p, m] = akning(nycklar, t) as [P3, [number, number, number]];
    // På vägen ner hålls hundarna mitt i bilden.
    if (!this.ovan) m[1] = blanda(m[1], (this.v.hundar[0].y + this.v.hundar[1].y) / 2 + 0.5, mjuk(t, PLASK + 1.4, PLASK + 3) * (1 - mjuk(t, PLASK + 4.4, BOTTEN - 0.4)));
    // På en smal skärm backar kameran från det den tittar på. Spelets egen plats räknar redan med det.
    const bort = blanda(Math.max(1, 1.5 / form), 1, mjuk(t, BOTTEN - 2.4, SLUT - 0.35));
    kam.position.set(m[0] + (p[0] - m[0]) * bort, m[1] + (p[1] - m[1]) * bort, m[2] + (p[2] - m[2]) * bort);
    // Ovanför ytan går den aldrig under den.
    if (this.ovan) kam.position.y = Math.max(kam.position.y, YTAN + 0.45);
    kam.fov = blanda(40, FOV, mjuk(t, PLASK + 2, SLUT - 0.35));
    kam.lookAt(...m);
    return m;
  }
  flyg(kam: THREE.PerspectiveCamera): Utsikt {
    const { t } = this, fram = v3(0, 0, -1).applyQuaternion(kam.quaternion), hemma = kam.position.toArray() as unknown as P3, m = this.kikare(kam, t, hemma, fram);
    const dx = m[0] - kam.position.x, dz = m[2] - kam.position.z, l = Math.hypot(dx, dz) || 1, ut = Math.min(13, l), hem = mjuk(t, BOTTEN - 1.4, SLUT - 0.35);
    return { x: kam.position.x + (dx / l) * ut, z: kam.position.z + (dz / l) * ut, riktning: dz / l, mer: 7 * (1 - hem), hem };
  }

  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    // Det som hoppades över ska inte låta i efterhand.
    if (this.t - vid < 0.4) f();
  }
  private ljuden() {
    const { v, t, rok, droppar } = this, liten = this.k.findIndex((q) => q.storlek === 'liten'), stor = 1 - liten, E = v.hundar[liten], K = v.hundar[stor];
    const damm = (h: HundLage, s = 0.2, farg = '#e8d2b4') => { for (let i = 0; i < 6; i++) { const a = i * 1.05; rok.puff(v3(h.x + cos(a) * 0.25, h.y + 0.08, h.z + sin(a) * 0.25), [cos(a) * 1.3, 0.5, sin(a) * 1.3], s, 0.5, farg); } };
    const hor = (in_: Rad[], annars?: () => unknown, ton?: () => unknown) => spelaLater({ in: in_, annars, ton });
    // Vågor, måsar och skogens fåglar vaknar i gryningen. Under vattnet blir allt dovt, och det forsar om öronen så länge hundarna sjunker.
    if (this.ovan) strandljud(() => [0.9, 4.2, 8.8].some((q, i) => t >= q && !this.gjort.has(`mas${i}`) && this.gjort.add(`mas${i}`)), 0.24);
    else runt('miljo-hav', 0.13, 1, 1), runt('fors', 0.2 * (1 - mjuk(t, PLASK + 0.6, BOTTEN - 0.4)), 0.8, 0.3);
    for (const q of [0.25, 1.7, 6.3]) this.en(`fagel${q}`, q, () => hor([['fagel', 0.13]]));
    this.en('skall', 1.1, () => (ljud.skall(true), this.skall(liten)));
    this.en('bromsar', 2.95, () => (damm(E), damm(K, 0.26), hor([['tass-tra', 0.3], ['tass-tra', 0.26, 0.07], ['svep', 0.16, 0, { fart: 1.7 }]], () => brus(0.22, 1700, 0.2))));
    this.en('bubbla', BUBBLA + 0.12, () => (hor([['plums-liten', 0.5], ['bubblor', 0.5, 0.04, { fart: 0.8 }], ['bubblor', 0.4, 0.26]], () => bubblor(9, 240, 0, 0.13, 0.05)), this.ringa(VID[0], VID[2], 1), droppar.kasta(VID[0], YTAN, VID[2], 14, 1.6, 3, 0.07)));
    this.en('spricker', SPRICKER, () => {
      hor([['plopp', 0.85, 0, { fart: 0.8 }], ['plums-liten', 0.3, 0.04]], () => brus(0.08, 2400, 0.3), () => tonen(120, 820, 0.14, { typ: 'sine', styrka: 0.25 }));
      droppar.kasta(...VID, 22, 3, 2.2, 0.075);
      ljud.vissling(0.06, 1.8);
    });
    this.en('undrar', 5.35, () => ljud.snus());
    // Pedalen slår i plankorna och balken gnisslar.
    const pedalen = (styrka: number, fart: number) => (ljud.duns(styrka, 'tra-duns'), hor([['gnissel', 0.2, 0.02, { nr: 0, fart, langd: 0.4 }]], () => knarr(110, 0.02, 0.08)));
    this.en('ner1', PUMP1, () => (pedalen(0.55, 1.2), damm(K, 0.24)));
    this.en('ner2', PUMP2, () => (pedalen(0.4, 1.5), damm(E, 0.18), hor([['svep', 0.4, 0.05]], undefined, () => tonen(180, 520, 0.22, { typ: 'triangle', styrka: 0.12, om: 0.06 }))));
    [[PUMP1, UPP1], [PUMP2, UPP2]].forEach(([a, b], i) => {
      // Luften går genom slangen med ett gnissel som stiger, och så far hjälmen iväg.
      this.en(`luft${i}`, a + 0.05, () => hor([['anga', 0.3, 0, { fart: 0.8, langd: b - a + 0.1 }], ['rep-knak', 0.34, 0.04, { nr: 0, fart: 0.9, langd: b - a }]], () => brus(b - a, 900, 0.3), () => tonen(110, 420, b - a, { typ: 'sawtooth', styrka: 0.03 })));
      this.en(`upp${i}`, b, () => {
        hor([['plopp', 1, 0, { fart: 0.52 }], ['anga', 0.5, 0, { langd: 0.6 }], ['svep', 0.5, 0.04, { fart: 0.8 }]], () => brus(0.35, 1900, 0.45), () => (tonen(150, 900, 0.13, { typ: 'sine', styrka: 0.32 }), tonen(523, 1175, 0.42, { typ: 'sine', styrka: 0.07, om: 0.06 }), tonen(1175, 494, 0.46, { typ: 'sine', styrka: 0.07, om: 0.5 })));
        const s = STALL[i];
        for (let k = 0; k < 10; k++) { const q = k * 0.63; rok.puff(v3(s.x, DACK + s.h + 0.05, s.z), [cos(q) * 1.6, 1 + (k % 3), sin(q) * 1.6], 0.2, 0.7, k % 2 ? '#ffffff' : '#cfeaf5'); }
      });
    });
    // Hjälmen sätter sig på huvudet: ett plopp, och glaset som klingar.
    const pa = (fart: number, hz: number) => hor([['plopp', 0.62, 0, { fart }], ['skal-duns', 0.24, 0, { fart: 1.5 }]], undefined, () => (tonen(700 * fart, 160 * fart, 0.09, { typ: 'sine', styrka: 0.26 }), ren(hz, 0.55, 0.1)));
    this.en('pa1', PA1, () => (pa(1.15, 1046.5), damm(E, 0.2, '#ffffff')));
    this.en('hej', PA1 + 0.3, () => (ljud.skall(true), ren(1568, 0.3, 0.03, 0.03), this.skall(liten)));
    this.en('landar', 9.85, () => (ljud.duns(0.5, 'tra-duns'), damm(K, 0.26)));
    this.en('landar2', 9.86, () => (hor([['tra-duns', 0.34, 0, { fart: 1.3 }]]), damm(E, 0.16)));
    this.en('pa2', PA2, () => (pa(0.85, 783.99), damm(K, 0.24, '#ffffff')));
    this.en('kling', KLING, () => hor([['is-klirr', 0.2, 0, { nr: 1, langd: 0.5 }]], undefined, () => (ren(1567.98, 1.3, 0.14), ren(2093, 1.1, 0.09, 0.02), ren(3135.96, 0.7, 0.04, 0.02))));
    this.en('hopp', HOPP, () => (hor([['tra-knak', 0.3], ['svep', 0.45, 0.04, { fart: 0.75 }]], undefined, () => tonen(260, 620, 0.3, { typ: 'triangle', styrka: 0.1 })), this.skall(stor), ljud.skall(false)));
    this.en('plask', PLASK - 0.06, () => {
      hor([['plums-stor', 1.05, 0, { nr: 0, fart: 0.82 }], ['plums-stor', 0.8, 0.07, { nr: 1 }], ['plask', 1, 0.05], ['plask', 0.55, 0.5, { fart: 0.8 }], ...[0.45, 0.62, 0.8, 1, 1.25, 1.55].map((om, i): Rad => ['bubblor', 0.5 - i * 0.05, om, { fart: 0.8 + (i % 3) * 0.2 }])],
        () => (brus(0.6, 1100, 0.9), brus(1.1, 420, 0.7, 0.1), bubblor(26, 240, 0.35, 0.13, 0.07)), () => (tonen(130, 42, 0.4, { typ: 'sine', styrka: 0.5 }), tonen(95, 40, 0.4, { typ: 'sine', styrka: 0.4, om: 0.07 })));
      for (const h of [E, K]) droppar.kasta(h.x, YTAN, h.z, 40, 2.6, 6.5, 0.1), this.ringa(h.x, h.z, 1.5);
    });
    this.en('stora', PLASK + 0.2, () => {
      const q = this.bild();
      for (const h of [E, K]) q?.bubblor.moln(h.x, h.y + 0.4, h.z, 46, 0.34, 2.2, 0.2);
    });
    for (const [i, vid] of [BOTTEN - 3.1, BOTTEN - 1.9, BOTTEN - 0.95].entries()) this.en(`tag${i}`, vid, () => (spelaLater(simtag(false)), spelaLater(simtag(true))));
    this.en('botten', BOTTEN, () => (ljud.duns(0.2), hor([['tass-sand', 0.4, 0, { fart: 0.6, dovt: 1300 }], ['jordras', 0.22, 0.02, { langd: 0.8, dovt: 800 }], ['bubblor', 0.32, 0.08]], () => (brus(0.5, 340, 0.4), bubblor(5, 320, 0.05, 0.08)))));
  }
}
