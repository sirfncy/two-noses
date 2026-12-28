import * as THREE from 'three';
import { HUNDAR } from '../../karaktarer';
import { UTGANG } from '../../regler/kontor/kattkropp';
import { HYLLA, HYLLOR, liggande } from '../../regler/kontor/raseriet';
import type { HundLage } from '../../regler/varld';
import type { Bilden } from '../kapitelvy';
import { akning, blanda, klam, mjuk, type Nyckel, type P3 } from '../kameravag';
import { dimma } from '../former';
import type { Varldsvy } from '../varldsvy';
import type { Framkomst, Resa, Scenbild, Utsikt, Vy } from '../vy';
import { dorrbild } from './dorrvy';
import { GLANT, kattrummet, pakronan } from './kattvy';
import { passerkort } from './entre';
import { Oppning } from '../oppning';
import { Langsvans } from '../svans';
import { tvilling } from './dockor';
import { Familjen, MOTET } from './familjen';
import { HEM, Hemlamning, hundens, iKassen } from './hemlamning';
import { HEMFARD, Hemresan, KVALLSLJUS } from './hemresan';
import { MORGONEN, Morgonen } from './morgonen';
import { film, type Filmen } from './film';
import { HEMMA, IN, iVarlden, laget, STOR, TROSKEL } from './krympningen';
import { resSig, sitt } from './pose';
import { Remmen } from './remmen';
import { pahals } from './guldbandet';
import { Segern } from './segern';
import { bilfarden, HEMAT, RUMMET, rummetsLuft, SKALLEN, spelaMellan } from './slutljud';
import { ljusfloden } from './ljusflod';
import { slutrummet, type Slutrummet } from './slutrum';

/**
 * Slutet på spelet. Kung Katt puttar upp den sista dörren, ljuset väller ut, och medan hundarna springer in krymper världen till vanlig storlek.
 * Först spelas allt i kapitlets egen värld, utan klipp. Sedan kommer segerskärmen, hemresan och nästa morgon.
 */
const V = THREE.Vector3, P = Math.PI, { sin, cos, max, min, exp } = Math;
/** Dörrens vinkel: tung i början, och sedan går den av sig själv tills den dunsar mot väggen. */
const duns = (t: number) => (t < 0 ? 0 : exp(-5 * t) * Math.abs(sin(t * 11)));
export const dorren = (t: number) => 1.42 * mjuk(t, IN.gar, 2.5) ** 1.15 + 0.66 * mjuk(t, 2.25, 3.55) - 0.09 * duns(t - 3.55);
const HANGE = { x: TROSKEL[0] - UTGANG.b / 2, z: TROSKEL[2] } as const;
/** Var de tvärstannar innanför dörren, i rummets mått. */
const NER: P3[] = [[-0.44, 0, -2.3], [0.44, 0, -2.7]];
/** Var de hamnar i famnen, i rummets mått: Echo hos matte och Kåda hos husse, som ramlar baklänges. `a` är hur mycket de reser sig, och `fram` och `isar` hur frambenen håller om. */
const FAMN = [{ p: [-1.46, 0.36, -9.08] as P3, vinkel: P + 1.05, a: 0.98, fram: 0.75, isar: 0.2 }, { p: [1.42, 0, -8.87] as P3, vinkel: P / 2 - 0.1, a: 0.95, fram: 1.5, isar: 0.5 }];

/** Hur hundarna springer från sina platser hos katten och in genom dörren: farten, och så lång tid tar satsen och inbromsningen. Han sitter till höger, så de springer till vänster om honom. */
const RUSA = { fart: 9.6, sats: 0.35, broms: 0.3, via: [13, 4.2] } as const;
/** Bokhyllorna som har vält ligger kvar. Den som har en i vägen skuttar upp på den och ner igen. */
const overHyllan = (x: number, z: number) => HYLLOR.reduce((m, _, n) => { const q = liggande(n), d = Math.hypot(Math.max(0, Math.abs(x - q.x) - q.b / 2), Math.max(0, Math.abs(z - q.z) - q.d / 2)); return Math.max(m, HYLLA.d * mjuk(1.5 - d, 0, 1.3)); }, 0);
class Rusning {
  private vag: THREE.CatmullRomCurve3;
  private langd: number;
  readonly borjar: number;
  constructor(private h: HundLage, till: P3, private framme: number, stor: boolean) {
    const s = stor ? 1 : -1, via = RUSA.via.map((z, n) => new V(TROSKEL[0] + s * (n ? 0.9 : 1.1) - (n ? 0 : 0.7), 0, TROSKEL[2] + z)).filter((q) => q.z < h.z - 2.5);
    this.vag = new THREE.CatmullRomCurve3([new V(h.x, 0, h.z), ...via, new V(...till)], false, 'centripetal');
    this.langd = this.vag.getLength();
    this.borjar = framme - this.langd / RUSA.fart - (RUSA.sats + RUSA.broms) / 2;
  }
  vid(t: number): Partial<HundLage> {
    const { fart, sats, broms } = RUSA, u = klam(t - this.borjar, 0, this.framme - this.borjar), kvar = this.framme - this.borjar - u;
    const s = u < sats ? (fart * u * u) / (2 * sats) : kvar < broms ? this.langd - (fart * kvar * kvar) / (2 * broms) : fart * (u - sats / 2), v = fart * min(1, u / sats, kvar / broms);
    const f = klam(s / this.langd), p = this.vag.getPointAt(f), r = this.vag.getTangentAt(f), mot = Math.atan2(r.x, r.z), in_ = mjuk(u, 0, 0.3), a = this.h.vinkel;
    // Närmaste hållet runt, och till sist rakt in i rummet.
    const runt = a + Math.atan2(sin(mot - a), cos(mot - a)) * in_;
    return { x: p.x, y: Math.max(this.h.y * (1 - in_), overHyllan(p.x, p.z) * in_), z: p.z, vx: r.x * v, vz: r.z * v, vinkel: runt + Math.atan2(sin(P - runt), cos(P - runt)) * (1 - klam(kvar / 0.4)) };
  }
}

/** Kameran, i rummets mått från tröskeln men räknat i den stora skalan: från spelets plats, förbi katten och in genom dörren bakom hundarna. Sedan följer den dem. */
const DIT: Nyckel[] = [[0, [0.28, 4.66, 5.94], [0.34, 3.2, -0.44]], [0.6, [-0.1, 1.65, 11.2], [0.1, 0.75, 0]], [1.35, [-0.2, 1.55, 8.8], [0.05, 0.75, -2]], [2.05, [-0.1, 1.48, 6.1], [0, 0.8, -4]], [2.7, [0, 1.4, 3.4], [0, 0.9, -5]], [3.35, [0.1, 1.15, 0.8], [0, 1, -5.5]], [3.85, [0.07, 0.55, -0.5], [0, 1.02, -5.5]], [4.2, [0.05, 0.4, -0.72], [0, 1.0, -5.6]]];
/** När allt har blivit vanligt stort: kramkalaset, och sedan sakerna som kommer hem. */
const HEMMAKAM: Nyckel[] = [[8.4, [0.05, 1.95, -3.35], [0, 1.32, -9.4]], [10.7, [0.1, 1.85, -3.95], [0.05, 1.36, -9.4]], [12.3, [-0.1, 2.3, -2.6], [0, 1.08, -8.9]], [13.8, [-0.1, 2.3, -2.6], [0, 1.08, -8.9]], [14.9, [0.25, 2.1, -3.0], [0.4, 1.15, -8.9]], [16, [0.35, 2.25, -2.6], [0.08, 1.18, -8.9]], [17.4, [0.45, 2.22, -2.3], [0.08, 1.27, -8.9]], [22.1, [0.8, 2.18, -2.45], [0.06, 1.28, -8.9]], [23.8, [0.72, 2.08, -2.8], [0.04, 1.27, -9]]];
const FOV = 36;
/** Sekunder innan familjen börjar kasta skugga. Då har kameran kommit förbi katten. */
const SKUGGAN = 2.7;
/** Så länge är det bara ljus där inne, och familjen syns inte. */
const FAMILJEN = 1.1;
/** Innan kameran har kommit förbi katten är familjen bara gestalter i ljuset. Då växer deras linjer fram. */
const LINJERNA = [2.78, 3.2] as const;

/** Slutets delar i ordning. Rummet spelas i kapitlets värld, och segerskärmen visas ovanpå det. Hemresan och morgonen har egna scener. */
type Del = 'rummet' | 'segern' | 'hemat' | 'morgonen';
/** Så mycket viker den stora ner svansen när husse håller den i famnen. */
const SVANSNER = -0.9;

export class Slutet implements Resa, Framkomst, Filmen {
  /** Tiden i rummet. */
  t = 0;
  del: Del = 'rummet';
  /** Tiden i den del som spelas nu. */
  u = 0;
  private over = false;
  fore: HundLage[] = [];
  readonly rum: Slutrummet;
  readonly hem = new Hemlamning();
  /** Hallen från öppningen. Familjen i rummet är tvillingar till dem som står där, så att de bara behöver byggas en gång. */
  private readonly hallen = new Oppning([HUNDAR[0], HUNDAR[1]]);
  private linjer: THREE.Mesh;
  private linjebredd = { value: 0 };
  private bredast: number;
  readonly familjen = new Familjen([this.hem.rigg], [tvilling(this.hallen.husse), tvilling(this.hallen.matte), tvilling(this.hallen.barn)]);
  readonly hemresan = new Hemresan([HUNDAR[0], HUNDAR[1]]);
  readonly morgonen = new Morgonen(this.hallen);
  readonly segern: Segern;
  readonly remmen = new Remmen(HUNDAR.find((k) => k.formaga === 'skall')!);
  private flod = ljusfloden();
  private svans!: Langsvans;
  private v!: Varldsvy;
  private start: HundLage[] = [];
  private liten: 0 | 1 = 0;
  private stor: 0 | 1 = 1;
  private rusning: Rusning[] = [];
  /** När scenen börjar. Den som har långt till dörren behöver mer än noll sekunder på sig. */
  private forsta = 0;
  private forst = true;
  /** Så långt syntes det i spelet när scenen började. Därifrån glider dimman, annars försvinner halva rummet i en bild. */
  private sikt: [nara: number, langt: number] = [21, 50];
  private smala = new Map<THREE.BufferGeometry, { start: number; count: number }>();
  /** Rummet är med i de första bilderna, så att allt i det är hämtat när dörren går upp. Sedan ritas det inte förrän det syns. */
  private bilder = 0;
  /** Tiden i den förra bilden. */
  private visad = 0;
  private guld = false;
  /** Kådas krona sitter kvar hela vägen hem, och nästa morgon. */
  private krona = false;
  /** Den som har bett om mindre rörelse slipper bilfärden. */
  private stilla = false;

  /** Allt byggs redan när kapitlet byggs, så att inget hackar när dörren går upp. */
  constructor(private varld: Varldsvy) {
    this.rum = slutrummet();
    this.rum.g.visible = false;
    this.rum.g.position.set(...TROSKEL);
    this.rum.g.scale.setScalar(STOR);
    this.segern = new Segern(varld);
    this.rum.g.add(this.familjen.rigg, this.hem.rigg, this.segern.g, this.flod.g);
    this.familjen.skinn.visible = false;
    // Familjens linjer får en egen bredd, men dimman och allt annat delar de med de andra.
    this.linjer = this.familjen.skinn.children.find((m) => m.userData.kontur) as THREE.Mesh;
    const linje = this.linjer.material as THREE.ShaderMaterial, egen = linje.clone();
    this.bredast = this.linjebredd.value = linje.uniforms.kbredd.value;
    egen.uniforms = { ...linje.uniforms, kbredd: this.linjebredd };
    this.linjer.material = egen;
    varld.rot.add(this.rum.g, this.familjen.skinn, this.remmen.g);
  }

  borja(_: Vy): this {
    this.v = this.varld;
    const { v } = this.varld;
    this.liten = v.med('skall') as 0 | 1;
    this.stor = v.med('klibb') as 0 | 1;
    this.start = v.hundar.map((h) => ({ ...h }));
    this.fore = this.start.map((h) => ({ ...h }));
    this.rusning = this.start.map((h, i) => { const nr = i === this.stor ? 1 : 0; return new Rusning(h, iVarlden({ s: STOR, x: TROSKEL[0], z: TROSKEL[2] }, NER[nr]), IN.inne[nr], !!nr); });
    this.t = this.visad = this.forsta = min(0, ...this.rusning.map((q) => q.borjar));
    this.rum.g.visible = this.familjen.skinn.visible = true;
    this.svans = new Langsvans(HUNDAR.find((k) => k.formaga === 'klibb')!);
    this.varld.rot.add(this.svans.g);
    this.varld.film = true;
    this.sikt = [max(21, dimma.nara.value), max(50, dimma.langt.value)];
    film.nu = this;
    return this;
  }

  /** Hemresan och morgonen har egna scener. De görs i ordning redan när kapitlet byggs. */
  scener(): Scenbild[] { return [this.hemresan, this.morgonen.o]; }
  get ankomst(): Framkomst | null { return this.del === 'rummet' || this.del === 'segern' ? this : null; }
  get scen() { return this.del === 'morgonen' ? this.morgonen.o.scen : this.hemresan.scen; }
  get kam() { return this.del === 'morgonen' ? this.morgonen.o.kam : this.hemresan.kam; }
  get ljus() { return this.del === 'morgonen' ? this.morgonen.o.ljus : undefined; }
  readonly skylt = false;
  /** Scenen bestämmer själv hur stark musiken är, ända till slutet. */
  readonly kor = false;
  get slut() { return this.over; }
  /** På morgonen hörs trädgården utanför dörren. */
  get plats() { return this.del === 'morgonen' ? 'tradgard' : undefined; }
  get musik() { return 0.25 + 0.75 * mjuk(this.t, IN.sprang[0], IN.famn[0]); }
  /** Med lugna rörelser börjar scenen i kramkalaset, och från segerskärmen går det direkt till nästa morgon. */
  get lugn() { return this.del !== 'rummet' || this.t >= MOTET.lugn - 1.5; }
  /** På segerskärmen häller varje tryck en skvätt godis till. */
  knapp() {
    if (this.del === 'segern') this.segern.tryck();
  }
  /** Förbi det som visas nu: först till segerskärmen, sedan hem och till sist till startskärmen. */
  hoppa(helt = false) {
    this.stilla = helt;
    if (this.del === 'rummet' && helt && !this.lugn) this.t = MOTET.lugn - 1.5;
    else if (this.del === 'rummet') this.t = max(this.t, HEM.slut), this.byt('segern');
    else if (this.del === 'segern') this.byt('hemat');
    else this.over = true;
  }
  stang() {
    this.segern.stang();
    if (film.nu === this) film.nu = null;
  }
  private byt(del: Del) {
    if (del === 'hemat' && this.stilla) del = 'morgonen';
    this.del = del;
    this.u = 0;
    if (del === 'segern') return this.segern.borja();
    if (this.del !== 'rummet') this.segern.stang();
    // Halsbanden sitter kvar hela vägen hem, och nästa morgon.
    if (!this.krona) (this.krona = true), [this.hemresan.hundar, this.morgonen.o.hundar].forEach((h) => pakronan(h[this.stor].f));
    if (this.segern.alla && !this.guld) (this.guld = true), HUNDAR.forEach((k, i) => (pahals(this.hemresan.hundar[i].f, k), pahals(this.morgonen.o.hundar[i].f, k)));
    if (del === 'hemat') this.hemresan.borja(this.familjen, this.hem), (this.rum.g.visible = this.svans.g.visible = false);
  }
  /** Till en bestämd tid, för tester och bilder. Segerskärmen räknas inte med. */
  till(t: number) {
    if (t <= HEM.slut) { this.t = t; return; }
    this.t = HEM.slut;
    const u = t - HEM.slut, del = u < HEMFARD.in ? 'hemat' : 'morgonen';
    if (this.del !== del) this.byt(del);
    this.u = u - (del === 'hemat' ? 0 : HEMFARD.in);
  }

  steg(dt: number, bredd = innerWidth, hojd = innerHeight) {
    this.u += dt;
    if (this.del === 'rummet' || this.del === 'segern') {
      spelaMellan(RUMMET, this.t, this.t + dt);
      rummetsLuft(this.t);
      if (this.del === 'segern') this.segern.steg(dt), (this.familjen.jubel = this.segern.klar < 0 ? Infinity : this.t - this.segern.klar);
      this.rummet(dt);
      if (this.del === 'rummet' && this.t >= HEM.slut) this.byt('segern');
      else if (this.del === 'segern' && this.segern.framme) this.byt('hemat');
    }
    if (this.del === 'hemat') {
      spelaMellan(HEMAT, this.u - dt, this.u);
      bilfarden(this.u);
      SKALLEN.forEach((s, i) => this.u >= s && this.u - dt < s && this.hemresan.hundar[i].ror.skall());
      this.hemresan.rita(this.u, dt, bredd, hojd);
      if (this.u >= HEMFARD.in) this.byt('morgonen');
    } else if (this.del === 'morgonen') {
      this.morgonen.rita(this.u, dt, bredd, hojd);
      if (this.u >= MORGONEN) this.over = true;
    }
  }
  private rummet(dt: number) {
    const t = (this.t += dt), l = laget(t), H = this.v.v.hundar;
    // Medan både katten och familjen syns är bilden som tyngst.
    this.familjen.skinn.children[0].castShadow = t > SKUGGAN;
    this.fore = H.map((h) => ({ ...h }));
    H.forEach((h, i) => {
      const stor = i === this.stor, nr = stor ? 1 : 0, ner = iVarlden({ s: STOR, x: TROSKEL[0], z: TROSKEL[2] }, NER[nr]);
      const lage: Partial<HundLage> = { ombord: '', paMarken: true, vx: 0, vy: 0, vz: 0, y: 0 };
      if (this.del === 'segern') {
        // Fram till skålen, var och en till sin sida.
        const q = this.segern.hunden(nr), [x, y, z] = iVarlden(l, [q.x, q.y, q.z]);
        Object.assign(lage, { ombord: 'film', x, y, z, vinkel: q.vinkel });
      } else if (t >= 10.95) {
        // Kassen hämtas och packas upp.
        const q = hundens(t, stor), [x, y, z] = iVarlden(l, [q.x, q.y, q.z]);
        Object.assign(lage, { ombord: 'film', x, y, z, vinkel: q.v });
      } else if (t < IN.inne[nr]) {
        // Från sina platser hos katten, förbi honom och in.
        Object.assign(lage, this.rusning[i].vid(t));
      } else {
        // De springer med lika långt mellan sig medan rummet krymper kring dem.
        const isar = blanda(1, 0.62, mjuk(t, 5, 7)), x = l.mitt.x + (ner[0] - TROSKEL[0]) * isar, z = l.mitt.z + (ner[2] - (TROSKEL[2] - 2.5 * STOR)) * isar;
        const S = IN.sprang.findLast((q) => t >= q + (stor ? 0.07 : 0)), f = S === undefined ? 1 : (t - S - (stor ? 0.07 : 0)) / IN.iLuften, topp = stor ? 0.85 : 1.0, far = mjuk(t, IN.spring, IN.spring + 0.3) * (1 - mjuk(t, IN.famn[nr] - 0.2, IN.famn[nr]));
        Object.assign(lage, { x, z, vz: -6 * far, vinkel: P });
        if (f < 1) Object.assign(lage, { paMarken: false, y: 4 * topp * f * (1 - f), vy: (4 * topp * (1 - 2 * f)) / IN.iLuften });
        // Det sista språnget går rakt in i famnen.
        const sista = IN.sprang.at(-1)! + (stor ? 0.07 : 0), q = klam((t - sista) / (IN.famn[nr] - sista));
        if (q > 0) {
          // Lågt och rakt in mot bringan, så att nosarna inte slår ihop.
          const { p, vinkel } = FAMN[nr], [mx, my, mz] = iVarlden(l, p), lagt = blanda(topp, stor ? 0.3 : 0.5, mjuk(q, 0, 0.5));
          Object.assign(lage, { x: blanda(x, mx, q), z: blanda(z, mz, q), y: my * q + 4 * lagt * q * (1 - q), vy: q < 1 ? (4 * lagt * (1 - 2 * q)) / IN.iLuften : 0, paMarken: q >= 1, vz: 0, vinkel: blanda(P, vinkel, mjuk(q, 0.25, 1)), ombord: q >= 1 ? 'film' : '' });
        }
      }
      Object.assign(h, lage);
    });
  }

  flyg(kam: THREE.PerspectiveCamera): Utsikt {
    const { t } = this, l = laget(t), start = kam.position.clone(), framat = new V(0, 0, -1).applyQuaternion(kam.quaternion), smal = max(1, 1.5 / kam.aspect);
    if (this.forst) {
      // Åkningen börjar exakt där spelets kamera står.
      this.forst = false;
      const q = start.clone().sub(new V(...TROSKEL)).divideScalar(STOR), m = q.clone().addScaledVector(framat, 6.4);
      DIT[0] = [this.forsta, [q.x, q.y, q.z], [m.x, m.y, m.z]];
    }
    const [p0, m0] = akning(DIT, min(t, 4.2)), stora = { s: STOR, x: TROSKEL[0], z: TROSKEL[2] }, m42 = laget(4.2).mitt, p = new V(...iVarlden(stora, p0)), m = new V(...iVarlden(stora, m0));
    // Efter dem, alltid lika långt bakom: då är det världen som krymper och inte de som växer.
    if (t > 4.2) (p.x += l.mitt.x - m42.x), (p.z += l.mitt.z - m42.z), (m.x += l.mitt.x - m42.x), (m.z += l.mitt.z - m42.z);
    const hem = mjuk(t, 5.4, 8.4), p1 = new V(...iVarlden(HEMMA, [0.05, 1.95, -3.35])), m1 = new V(...iVarlden(HEMMA, [0, 1.32, -9.4]));
    p.lerp(p1, hem);
    m.lerp(m1, hem);
    if (t > 8.4) { const [a, b] = akning(HEMMAKAM, t); p.set(...iVarlden(HEMMA, a)); m.set(...iVarlden(HEMMA, b)); }
    const seger = this.del === 'segern' ? this.segern.kamera() : null;
    if (seger) (p.set(...iVarlden(HEMMA, seger.p)), m.set(...iVarlden(HEMMA, seger.m)));
    kam.position.copy(m).lerp(p, smal);
    kam.lookAt(m);
    kam.fov = seger?.fov ?? blanda(FOV, 41, mjuk(t, 1.6, 3.4)) - 4 * mjuk(t, 5.4, 8.4);
    kam.updateMatrixWorld();
    return { x: l.mitt.x, z: min(kam.position.z - 8, l.mitt.z), riktning: -1, mer: 60, hem: 0 };
  }

  /** Rummet och familjen med bara sin första triangel. De får tillbaka resten i den tredje bilden, eller när scenen går vidare. */
  private enaTriangeln() {
    for (const o of [this.rum.g, this.familjen.skinn]) o.traverse((m) => {
      if (!(m instanceof THREE.Mesh) || this.smala.has(m.geometry)) return;
      this.smala.set(m.geometry, { ...m.geometry.drawRange });
      m.geometry.setDrawRange(0, 3);
    });
  }
  private helaIgen() {
    this.smala.forEach(({ start, count }, g) => g.setDrawRange(start, count));
    this.smala.clear();
  }

  efter(vy: Varldsvy, bild: Bilden, tid: number, dt: number) {
    if (this.smala.size && (this.bilder >= 2 || this.del !== 'rummet')) this.helaIgen();
    const { t } = this, l = laget(t), d = dorrbild.nu!, inne = this.kameranInne(bild);
    if (this.del === 'rummet') {
      // De två första bilderna gör i ordning grafikkortet. En triangel av varje form räcker till det.
      const forst = this.bilder++ < 2;
      if (this.bilder === 1) this.enaTriangeln();
      this.rum.g.visible = forst || t >= IN.gar;
      this.familjen.skinn.visible = forst || t >= FAMILJEN;
      this.linjer.visible = forst || t >= LINJERNA[0];
      this.linjebredd.value = this.bredast * (forst ? 1 : mjuk(t, ...LINJERNA));
    }
    this.rum.g.position.set(l.x, 0, l.z);
    this.rum.g.scale.setScalar(l.s);
    // Dörren hör till rummet och krymper med det.
    const k = l.s / STOR, krymper = k < 0.999;
    d.blad.position.set(l.x + HANGE.x * k, 0, l.z);
    d.blad.scale.setScalar(k);
    d.blad.rotation.y = max(GLANT, dorren(t));
    kattrummet.nu && (kattrummet.nu.visible = !inne && !krymper);
    kattrummet.forbi(bild.kam);
    d.handtag.rotation.z *= 1 - mjuk(t, 2.45, 2.7);
    d.golvljus.oppen.value = mjuk(t, IN.gar, 1.8);
    d.golvljus.styrka.value = 1.5 * (1 - mjuk(t, 2.6, 4));
    d.springa.visible = t < 0.4;
    // Korridoren finns kvar bakom kameran, men ingen ser den.
    if (inne || krymper) for (const q of vy.bitar) if (q.g !== d.blad) q.g.visible = false;
    d.blad.visible = !krymper || t < 5;
    this.ljuset(bild, t);
    for (const [s, i] of [[MOTET.skall, this.liten], [HEM.ut + 0.05, this.stor], [HEM.tittar + 0.42, this.liten]]) if (t >= s && this.visad < s && t - this.visad < 0.4) bild.hundar[i].skaller();
    this.visad = t;
    this.hundarna(bild, tid);
    const kada = this.fast(bild, this.stor);
    this.familjen.rita(t, { echo: this.fast(bild, this.liten), kada });
    this.hem.rita(t, this.familjen, kada);
    this.kortet(bild, t);
    this.svansen(bild, tid, dt);
    if (this.del === 'segern') this.segern.rita(vy, this.paren(bild), tid, dt, KVALLSLJUS, bild.kam.aspect);
  }
  private paren(bild: Bilden) { return bild.hundar.map((h, i) => ({ h, nr: (i === this.stor ? 1 : 0) as 0 | 1 })); }
  /** Mattes passerkort har hängt på Echo genom hela kapitlet. När han hoppar ner ur famnen hänger hon det om sin egen hals igen. */
  private kortet(bild: Bilden, t: number) {
    if (passerkort.nu) this.remmen.rita(t, passerkort.nu, bild.hundar[this.liten].f.kropp, this.familjen.matte.p.over);
  }
  /** En punkt på en hund, i rummets mått. */
  private fast(bild: Bilden, i: number) {
    const { g } = bild.hundar[i].f;
    g.updateWorldMatrix(true, false);
    this.rum.g.updateWorldMatrix(true, false);
    return (p: P3) => this.rum.g.worldToLocal(g.localToWorld(new V(...p)));
  }
  private svansen(bild: Bilden, tid: number, dt: number) {
    const { f } = bild.hundar[this.stor], { t } = this, drar = t > HEM.in - 0.05 && t < HEM.framme + 0.1, q = this.hem.grepp();
    f.g.updateWorldMatrix(true, true);
    const p = this.rum.g.localToWorld(new V(...q.p));
    f.svans.visible = !this.svans.rita(f.svans.getWorldPosition(new V()), new V(0, 0.3, -1).applyQuaternion(f.g.quaternion), drar ? { ...q, p: [p.x, p.y, p.z] } : null, tid, dt);
  }
  private hundarna(bild: Bilden, tid: number) {
    const { t } = this;
    if (this.del === 'segern') {
      for (const h of bild.hundar) h.m.visible = false;
      return this.segern.hundarna(this.paren(bild), tid);
    }
    bild.hundar.forEach((h, i) => {
      const stor = i === this.stor, nr = stor ? 1 : 0, { a, fram, isar } = FAMN[nr], f = h.f, uppe = mjuk(t, IN.famn[nr] - 0.24, IN.famn[nr] + 0.04);
      h.m.visible = false;
      if (t >= 10.95) {
        const q = hundens(t, stor), s = HEMMA.s;
        h.hallning = { fart: q.gang, titta: { sida: q.titt, upp: 0.12 - q.nick } };
        resSig(h, q.res, fram, isar);
        sitt(h, q.sitt);
        if (!stor) iKassen(h, t, q.dyk, s);
        return;
      }
      const ser = mjuk(t, IN.blick - 0.1, IN.blick + 0.2) * (1 - uppe);
      h.hallning = { titta: uppe > 0.5 ? { sida: 0, upp: 0.1 } : ser > 0.1 ? { sida: stor ? 0.12 : -0.12, upp: 0.42 * (1 - mjuk(t, 4.4, 6.6)) } : null };
      if (uppe <= 0) return;
      const glad = 1 - 0.65 * mjuk(t, MOTET.lugn - 0.4, MOTET.lugn + 0.4);
      resSig(h, a * uppe + 0.05 * glad * sin(tid * 9 + i), fram, isar);
      // Den storas svans viftar nedåt och bort från barnet, som står precis bredvid och klappar.
      f.svans.rotation.y += sin(tid * 17 + i) * (stor ? 0.3 : 0.55) * glad;
      if (stor) f.svans.rotation.x += SVANSNER * uppe;
      f.kropp.rotation.y += sin(tid * 17 + i + 0.7) * 0.07 * glad;
      f.huvud.rotation.x += 0.12 * sin(tid * 11 + i * 2) * glad;
    });
  }
  private kameranInne(bild: Bilden) { return bild.kam.position.z < TROSKEL[2] - 0.6; }

  /** Ljuset väller ut: först är rummet bara ett varmt sken med stora skuggor i, sedan klarnar det. */
  private ljuset(bild: Bilden, t: number) {
    const fog = bild.scen.fog as THREE.Fog, ut = mjuk(t, IN.gar, 1.1), klart = mjuk(t, 1.4, 3.9), kz = bild.kam.position.z - TROSKEL[2];
    const sken = new THREE.Color('#ffe9b8'), dis = new THREE.Color('#ffd9a0');
    fog.color.lerp(sken, ut).lerp(dis, klart);
    dimma.farg.value.copy(fog.color);
    (bild.scen.background as THREE.Color).copy(fog.color);
    // Korridoren mellan kameran och dörren är alltid klar.
    const nara = blanda(blanda(this.sikt[0], max(4, kz + 1), ut), 40, klart), langt = blanda(blanda(this.sikt[1], max(18, kz + 24), ut), 130, klart);
    fog.near = dimma.nara.value = nara;
    fog.far = dimma.langt.value = langt;
    bild.luft.color.lerp(new THREE.Color('#ffeeda'), klart);
    bild.luft.groundColor.lerp(new THREE.Color('#b98a72'), klart);
    bild.luft.intensity = blanda(bild.luft.intensity, 1.42, klart);
    bild.sol.color.lerp(new THREE.Color('#ffe0b0'), klart);
    bild.sol.intensity = blanda(bild.sol.intensity, 1.75, klart);
    this.rum.sol.value = klam(ut);
    this.rum.dis.value = 1 - mjuk(t, 1.7, 3.5);
    this.flod.rita(dorren(t), mjuk(t, 0.25, 1) * (1 - mjuk(t, 2.0, 3.4)), mjuk(t, 0.25, 0.9) * (1 - mjuk(t, 1.35, 2.15)));
  }
}
