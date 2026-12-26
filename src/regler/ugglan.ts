import { INST } from '../installningar';
import { mjukt, vridTill } from './klattring';
import { bort, farten, hjalpen, klam, type H } from './skogsmorker';
import type { P2 } from './skogsvag';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Den sovande jätteugglan. Hon rör sig i sömnen, och då är det bäst att stå still: först tystnar snarkningen, sedan glipar ett öga, och efter ungefär en sekund ser hon. Blicken är en ljuskägla på marken. Den som står still eller utanför klarar sig alltid. Rör sig någon i ljuset blåser hon båda hundarna hela vägen tillbaka till gläntans början.
 *
 * Inget här är slump. Blickarna kommer i samma ordning varje gång, så att det går att lära sig.
 */
const U = INST.skog.uggla, DT = INST.steg;

/** Korgen av kvistar som hundarna står i under flygturen: hur högt golvet ligger, hur långt från mitten de står och hur lång linan är. b och d är halva golvet åt sidan och framåt. */
export const KORG = { topp: 0.3, plats: 1.3, lina: 3.8, b: 2.45, d: 1.3 } as const;
/** Golvet är en oval med raka sidor. Mindre än 1 är inne på det, och 1 är kanten. */
export const iKorgen = (x: number, z: number) => (Math.abs(x / KORG.b) ** 3.2 + Math.abs(z / KORG.d) ** 3.2) ** (1 / 3.2);

/** Så här kan hon titta: med vänster öga, med höger, med båda, i ett svep över gläntan, åt andra hållet med hela huvudet runt, eller inte alls. Vänster och höger är som man ser dem i bilden. */
export type Blicktyp = 'vanster' | 'hoger' | 'bada' | 'svep' | 'bakat' | 'fint';
/** vila är hur länge hon sover innan, och tid hur länge hon tittar. */
export interface Blick { typ: Blicktyp; vila: number; tid: number }
/** En ljuskägla på marken: var den börjar, åt vilket håll den pekar och hur starkt den lyser. */
export interface Kagla { x: number; z: number; a: number; f: number }

export interface Uggla {
  x: number;
  z: number;
  r: number;
  /** Härifrån måste hundarna smyga. */
  zon: number;
  /** Märkena i marken: vems de är och vilken grupp de hör till. En grupp är klar när alla i den är tagna, och de två sista är platserna i korgen. */
  spar: [x: number, z: number, vem: 'skall' | 'klibb', grupp: number][];
  /** Dit vindstöten bär den lilla och den stora. */
  start: [P2, P2];
  /** Från och med den här gruppen hör hon om båda rör sig samtidigt, och här börjar det sista partiet. */
  delar: [en: number, kvistar: number];
  /** Torra löv och kvistar tvärs över vägen, som knakar under den stora. Mossan emellan är tyst, och den börjar lysa när den lilla går på den. */
  kvistar: { fran: number; till: number; tuvor: [x: number, z: number, r: number][] };
  /** Blickarna i ordning, för varje del av vägen. Sedan börjar de om. */
  blickar: [Blick[], Blick[], Blick[]];
  korg: [x: number, z: number];
  /** Flygturen: sekunder och var korgen är då. */
  flyg: [t: number, x: number, y: number, z: number][];
  /** Benen ute i luften: när korgen är vid dem och på vilken sida, -1 till vänster och 1 till höger. De ligger i takt med hur korgen gungar, så att den ena svingen ger fart till nästa. */
  luftben: [t: number, sida: -1 | 1][];
}
/** Var benen hänger. Dit når korgen bara om båda lutar sig åt samma håll. */
export const iLuften = (u: Uggla): [number, number, number][] => u.luftben.map(([t, sida]) => { const [x, y, z] = langsVagen(u.flyg, t); return [x + sida * U.luftben.ut, y + KORG.topp + U.luftben.upp, z]; });

/** Halva kägelns bredd på marken, så här långt från henne. */
export const kaglebredd = (d: number) => U.kagla[0] + U.kagla[1] * Math.max(0, d);
/** Hur långt utanför ljuset en plats är, i meter. Mindre än noll är inne i det. */
export function utanfor(k: Kagla, x: number, z: number) {
  const dx = x - k.x, dz = z - k.z, fram = dx * Math.sin(k.a) + dz * Math.cos(k.a);
  return fram < 1 ? 99 : Math.abs(dx * Math.cos(k.a) - dz * Math.sin(k.a)) - kaglebredd(fram);
}

export class UgglaLage {
  lage: 'sover' | 'varnar' | 'tittar' | 'hoar' | 'vaknar' | 'flyger' | 'hemma' = 'sover';
  t = 0;
  /** Hur nära hon är att röra på sig av ljud, från 0 till 1. */
  oro = 0;
  /** Gruppen av märken som står på tur, och vilka märken som är tagna. */
  tur = 0;
  readonly nadd: boolean[];
  /** Mossan som den lilla har tänt. */
  readonly tuvor: boolean[];
  /** Blicken just nu, eller den som kommer härnäst, och hur länge hon sover till dess. */
  blick: Blick;
  vila: number;
  private nr = 0;
  private del = 0;
  /** Åt vilka håll ögonen pekar. Vid ett svep går de från det första till det andra. */
  mal: [number, number] = [0, 0];
  /** Vem hon såg, och hur många gånger det har hänt i rad. */
  sedd: H = 0;
  miss = 0;
  /** Hundarna som vindstöten har tagit, var de var då, och så länge de skakar på sig efteråt. */
  med: [boolean, boolean] = [false, false];
  yr = 0;
  private fran: [number, number, number][] = [];
  private iLjuset: [number, number] = [0, 0];
  private gatt = 0;
  /** Korgens mitt, på marken eller i luften. */
  x: number;
  y = 0;
  z: number;
  /** Gungans vinklar, åt sidan och framåt, och hur fort de ändras. */
  gung = { a: 0, b: 0, va: 0, vb: 0 };
  /** Var hon och gungan var ett steg tidigare: x, y, z och de två vinklarna. */
  forr: number[] = [];
  readonly grupper: number;

  constructor(readonly u: Uggla) {
    [this.x, this.z] = u.korg;
    this.nadd = u.spar.map(() => false);
    this.tuvor = u.kvistar.tuvor.map(() => false);
    this.grupper = u.spar.at(-1)![3] + 1;
    this.blick = u.blickar[0][0];
    this.vila = this.blick.vila;
  }
  /** Platsen i korgen, medan den hänger och gungar. sida är -1 eller 1. */
  plats(sida: number, { x, y, z, gung: { a, b } }: { x: number; y: number; z: number; gung: { a: number; b: number } } = this): [number, number, number] {
    const L = KORG.lina, s = sida * KORG.plats;
    return [x + Math.sin(a) * L + Math.cos(a) * s, y + KORG.topp + L * (1 - Math.cos(a) * Math.cos(b)) + Math.sin(a) * s, z + Math.sin(b) * L];
  }
  /** Hon och korgen mellan två steg, så att bilden rör sig lika mjukt som hundarna. */
  nar(andel: number) {
    const { a, b } = this.gung, nu = [this.x, this.y, this.z, a, b], [x, y, z, ga, gb] = nu.map((v, k) => (this.lage === 'flyger' ? v + ((this.forr[k] ?? v) - v) * (1 - andel) : v));
    return { t: Math.max(0, this.t - (1 - andel) * DT), x, y, z, gung: { a: ga, b: gb } };
  }

  // ---------- Vad andra frågar ----------
  /** Sover hon, eller rör hon sig bara i sömnen? Då är det fortfarande hundarna som smyger. */
  get vilar() {
    return this.lage === 'sover' || this.lage === 'varnar' || this.lage === 'tittar';
  }
  /** Lyser märket nu? */
  aktiv(n: number) {
    return this.vilar && this.u.spar[n][3] === this.tur && !this.nadd[n];
  }
  /** Så mycket lugnare är hon mot den som har blivit sedd ett par gånger. Det växer för varje gång. */
  private get lugn() {
    return hjalpen(this.miss);
  }
  /** Så länge är varningen: längst i början, och längre för den som har blivit sedd. */
  get varning() {
    return (this.del ? U.varnar : U.lar) * (1 + (U.lugnare - 1) * this.lugn);
  }
  /** Ögonens ljus på marken, det vänstra och det högra. */
  kaglorna(): Kagla[] {
    const { x, z } = this.u, { typ, tid } = this.blick, ogon = [-1.2, 1.2].map((s) => ({ x: x + s, z: z + 2.6 }));
    let f = 0;
    // Under varningen syns en smal strimma åt det håll hon kommer att titta.
    if (this.lage === 'varnar') f = typ === 'fint' ? 0.2 * Math.sin(Math.PI * klam(this.t / this.varning)) : 0.24 * mjukt((this.t - 0.35) / 0.4);
    else if (this.lage === 'tittar') f = Math.min(1, this.t / 0.12) * mjukt((tid - this.t) / 0.25);
    else if (this.lage === 'hoar') f = 1 - mjukt((this.t - U.stot) / 0.4);
    if (f <= 0) return [];
    const bak = typ === 'bakat' && this.lage !== 'hoar' ? this.runt() * Math.PI : 0, a = typ === 'svep' && this.lage !== 'hoar' ? this.mal[0] + (this.mal[1] - this.mal[0]) * this.svepet() : 0;
    return ogon.flatMap((o, i) => {
      if (this.lage !== 'hoar' && (typ === 'vanster' ? i : typ === 'hoger' ? !i : false)) return [];
      return [{ ...o, a: (typ === 'svep' && this.lage !== 'hoar' ? a : this.mal[i]) + bak, f }];
    });
  }
  /** Hur långt svepet har kommit, och hur långt runt huvudet är vridet, från 0 till 1. */
  svepet() {
    return this.lage === 'tittar' ? mjukt((this.t - 0.3) / (this.blick.tid - 0.7)) : 0;
  }
  runt() {
    return this.blick.typ !== 'bakat' || this.lage !== 'tittar' ? 0 : mjukt(this.t / 0.55) * mjukt((this.blick.tid - this.t) / 0.55);
  }
  /** Kan man gå vidare fast hon är vaken? Bara medan hon tittar åt andra hållet. */
  get fritt() {
    return this.blick.typ === 'bakat' && this.lage === 'tittar' && this.t > 0.5 && this.t < this.blick.tid - 0.5;
  }

  // ---------- Medan hon sover ----------
  /** Hon hörde något: snarkningen tystnar, och efter varningen tittar hon med båda ögonen. */
  private vackt(v: Varld, bygg: Byggare) {
    this.blick = { typ: 'bada', vila: 0, tid: U.vackt };
    this.varna(v, bygg);
  }
  private varna(v: Varld, bygg: Byggare) {
    Object.assign(this, { lage: 'varnar', t: 0, oro: 0 });
    this.sikta(v);
    bygg.hand(this.blick.typ === 'fint' ? 'skog:fint' : 'skog:varnar', this.u.x, 5, this.u.z);
  }
  /** Ögonen siktar på hundarna när varningen börjar, och sedan står ljuset still. Det vänstra tar den som är längst till vänster. */
  private sikta(v: Varld) {
    const { x, z } = this.u, mot = (h: { x: number; z: number }, o: number) => Math.atan2(h.x - x - o, h.z - z - 2.6), [a, b] = [...v.hundar].sort((p, q) => p.x - q.x), d = (a.z + b.z) / 2 - z;
    if (this.blick.typ !== 'svep') this.mal = [mot(a, -1.2), mot(b, 1.2)];
    else { const s = Math.atan((U.svep + kaglebredd(d)) / Math.max(6, d)); this.mal = this.nr % 2 ? [-s, s] : [s, -s]; }
  }
  private somna() {
    const { blickar } = this.u;
    this.blick = blickar[this.del][this.nr++ % blickar[this.del].length];
    Object.assign(this, { lage: 'sover', t: 0, oro: 0, vila: this.blick.vila * (1 + (U.lugnare - 1) * this.lugn), iLjuset: [0, 0] });
  }
  /** Någon rörde sig i ljuset. */
  private ser(v: Varld, i: H, bygg: Byggare) {
    const { x, z } = this.u;
    this.miss++;
    this.med = v.hundar.map((h) => h.z < this.u.zon + 1.5) as [boolean, boolean];
    this.fran = v.hundar.map((h) => [h.x, h.y, h.z]);
    this.mal = [-1.2, 1.2].map((o) => { const h = v.hundar[i]; return Math.atan2(h.x - x - o, h.z - z - 2.6); }) as [number, number];
    Object.assign(this, { lage: 'hoar', t: 0, sedd: i, oro: 0 });
    v.hundar.forEach((h) => (h.bubbla = 0));
    bygg.hand('skog:sedd', v.hundar[i].x, 1, v.hundar[i].z, i);
  }
  /** Allt börjar om. Den som har blivit sedd ett par gånger får behålla mossan som redan lyser. */
  private omIgen() {
    this.tur = this.del = this.nr = 0;
    this.nadd.fill(false);
    if (this.miss < 2) this.tuvor.fill(false);
    this.somna();
    this.vila += 0.8;
    this.yr = U.yr;
  }

  /** Ett steg medan hon vilar eller hoar. smyger säger vilka som är inne i gläntan. */
  steg(v: Varld, bygg: Byggare, smyger: readonly boolean[], [sk, kl]: readonly [H, H]) {
    this.t += DT;
    this.yr = Math.max(0, this.yr - DT);
    if (this.lage === 'hoar') return this.hoar(bygg);
    const del = this.tur >= this.u.delar[1] ? 2 : this.tur >= this.u.delar[0] ? 1 : 0;
    // Varje del har sina egna blickar, och de börjar när hon har somnat om.
    if (del !== this.del && this.lage === 'sover') (this.del = del), (this.nr = 0), this.somna();
    this.marken(v, bygg);
    if (this.del === 2) this.lyssna(v, bygg, sk, kl);
    if (this.lage === 'varnar') {
      if (this.t < this.varning) return;
      if (this.blick.typ === 'fint') return this.somna();
      Object.assign(this, { lage: 'tittar', t: 0, iLjuset: [0, 0] });
      return bygg.hand('skog:blick', this.u.x, 5, this.u.z, undefined, ['vanster', 'hoger', 'bada', 'svep', 'bakat'].indexOf(this.blick.typ));
    }
    if (this.lage === 'tittar') {
      const ljus = this.kaglorna().filter((k) => k.f > 0.6);
      for (const i of [0, 1] as const) {
        const h = v.hundar[i], ror = smyger[i] && this.t > U.nad * (1 + this.lugn) && farten(h) > U.ror && ljus.some((k) => utanfor(k, h.x, h.z) < 0);
        this.iLjuset[i] = ror ? this.iLjuset[i] + DT : 0;
        if (this.iLjuset[i] > U.ser * (1 + this.lugn)) return this.ser(v, i, bygg);
      }
      if (this.t >= this.blick.tid) this.somna();
      return;
    }
    if (this.tur >= this.grupper || !smyger.some(Boolean)) return void (this.oro = 0);
    // Närmare henne hörs det om båda rör sig samtidigt.
    const bada = this.del === 1 && v.hundar.every((h, i) => smyger[i] && farten(h) > U.ror && !h.bubbla);
    this.oro = klam(this.oro + (bada ? DT / U.retad : -DT / (this.del === 2 ? U.minns : U.lugnar)));
    if (this.oro >= 1) return this.vackt(v, bygg);
    this.vila -= DT;
    if (this.vila <= 0) this.varna(v, bygg);
  }
  /** Ett skall får henne bara att röra på sig. */
  skall(v: Varld, bygg: Byggare) {
    if (this.lage !== 'sover') return;
    this.oro += U.skall;
    if (this.oro >= 1) this.vackt(v, bygg);
  }
  private marken(v: Varld, bygg: Byggare) {
    const { spar } = this.u;
    for (let n = 0; n < spar.length; n++) {
      if (!this.aktiv(n)) continue;
      const [x, z, vem, grupp] = spar[n], i = v.med(vem), h = v.hundar[i];
      // Den som redan är förbi sitt märke behöver inte gå tillbaka. I korgen måste båda stå rätt.
      if (h.bubbla || !(bort(h, x, z) < 0.75 || (h.z < z - 0.3 && grupp < this.grupper - 1))) continue;
      this.nadd[n] = true;
      bygg.framsteg();
      bygg.hand('skog:tass', x, 0.1, z, i, n);
      if (spar.every((q, k) => q[3] !== grupp || this.nadd[k])) this.tur++;
    }
  }
  /** Kvistarna knakar under den stora, men inte på mossan. Där den lilla går tänds den, så att vännen ser var det är tyst. */
  private lyssna(v: Varld, bygg: Byggare, sk: H, kl: H) {
    const { fran, till, tuvor } = this.u.kvistar, h = v.hundar[kl], e = v.hundar[sk];
    tuvor.forEach(([x, z, r], k) => {
      if (this.tuvor[k] || !e.paMarken || bort(e, x, z) > r + 0.25) return;
      this.tuvor[k] = true;
      bygg.framsteg();
      bygg.hand('skog:tuva', x, 0.2, z, sk, k);
    });
    if (!h.paMarken || h.bubbla || h.z > fran || h.z < till || tuvor.some(([x, z, r]) => bort(h, x, z) < r + 0.12)) return;
    this.gatt += farten(h) * DT;
    if (this.gatt < U.steg) return;
    this.gatt = 0;
    if (this.lage === 'sover') this.oro += U.knak;
    bygg.hand('skog:knak', h.x, 0.1, h.z, kl);
  }

  // ---------- När hon ser någon ----------
  private hoar(bygg: Byggare) {
    const nyss = (t: number) => this.t >= t && this.t - DT < t;
    if (nyss(0.3)) bygg.hand('skog:hoar', this.u.x, 6, this.u.z);
    if (nyss(U.stot)) bygg.hand('skog:vindstot', this.u.x, 3, this.u.z + 5);
    if (this.t >= U.stot + U.blaser) this.omIgen();
  }
  /** Först stelnar de till. Sedan tar vinden dem, bakåt genom luften i ett varv, och de landar i löven där gläntan börjar. */
  blaser(h: HundLage, i: H) {
    if (!this.med[i]) return false;
    const f = klam((this.t - U.stot) / U.blaser), [x, y, z] = this.fran[i], [tx, tz] = this.u.start[i], e = 1 - (1 - f) ** 1.5, hojd = Math.max(0, y) * (1 - f) + U.hojd * Math.sin(Math.PI * f ** 0.85) * (i ? 1 : 1.12), fore = h.y;
    vridTill(h, Math.atan2(this.u.x - x, this.u.z - z), 0.14);
    Object.assign(h, { x: x + (tx - x) * e, y: f < 1 ? hojd : 0, z: z + (tz - z) * e, vx: 0, vz: 0, paMarken: f <= 0 || f >= 1, snurr: f > 0 && f < 1 ? f * 2 * Math.PI : 0, smyg: f <= 0 ? 1 : 0, fast: '', knuffar: false });
    h.vy = f > 0 && f < 1 ? (h.y - fore) / DT : 0;
    return true;
  }
  /** De skakar på sig och tittar på varandra. */
  skakar(h: HundLage, van: HundLage) {
    Object.assign(h, { vx: 0, vz: 0, vy: 0, paMarken: true, snurr: 0 });
    if (this.yr < U.yr * 0.55) vridTill(h, Math.atan2(van.x - h.x, van.z - h.z), 0.12);
    return true;
  }
  /** De är framme i korgen båda två, och ett skall väcker henne. */
  redo(v: Varld, hundar: readonly [H, H]) {
    return this.tur >= this.grupper && hundar.every((i, n) => { const [x, z] = this.u.spar.at(n - 2)!; return bort(v.hundar[i], x, z) < 1.5; });
  }
}

/** Mjuk väg genom nyckellägen med egna tider. */
export function langsVagen(n: readonly (readonly [number, number, number, number])[], t: number): [number, number, number] {
  let k = 0;
  while (k < n.length - 2 && n[k + 1][0] <= t) k++;
  const a = n[k], b = n[k + 1], fore = n[k - 1] ?? a, efter = n[k + 2] ?? b, d = b[0] - a[0], f = klam((t - a[0]) / d), f2 = f * f, f3 = f2 * f;
  return [1, 2, 3].map((q) => {
    const m0 = fore === a ? 0 : ((b[q] - fore[q]) / (b[0] - fore[0])) * d, m1 = efter === b ? 0 : ((efter[q] - a[q]) / (efter[0] - a[0])) * d;
    return (2 * f3 - 3 * f2 + 1) * a[q] + (f3 - 2 * f2 + f) * m0 + (3 * f2 - 2 * f3) * b[q] + (f3 - f2) * m1;
  }) as [number, number, number];
}
