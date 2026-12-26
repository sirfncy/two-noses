import { INST } from '../installningar';
import { kortast, type H2, type Simning } from './simning';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

const D = INST.hav.drake, DT = INST.steg;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
const mot = (k: number) => 1 - Math.exp(-k * DT);

/** En tångruska i änden av ett långt rep av tång. `ut` är hur långt från stenen, `sida` hur långt åt sidan och `vaj` hur mycket den svänger i strömmen. */
export interface Ruska { ut: number; sida: number; vaj: number }
/** En ström ur ett hål i klippan. Stenen är ankaret. Varje ruska håller öppen en bit av luckan. */
export interface Drakstrom { hal: { x: number; z: number }; sten: { x: number; z: number }; ruskor: Ruska[]; /** Så många sekunder orkar luckorna hålla emot innan nästa ruska är tagen. Sedan har vattnet tryckt upp dem igen. */ oppnas?: number }
export interface Drakplan { /** Så här snett rinner de, i radianer från rakt åt höger och mot hundarna. */ vinkel: number; strommar: Drakstrom[] }

/** Hur det står till med en av strömmarna. */
export interface Stromlage {
  readonly p: Drakstrom;
  readonly nr: number;
  klar: boolean;
  /** Hur starkt det strömmar, 1 till 0. */
  styrka: number;
  /** Sekunder sedan varje ruska rycktes loss. Under noll: inte än. */
  readonly tagna: number[];
  /** Hur långt varje lucka har fallit igen, 0 till 1. */
  readonly luckor: number[];
  /** Sekunder sedan den senaste ruskan, hur högt vattnet har tryckt upp luckorna igen, 0 till 1, och hur många gånger de har åkt upp. */
  sedan: number;
  lyft: number;
  igen: number;
}

/**
 * Den lilla som en drake: den stora håller sig fast i en sten med svansen, och den lilla svävar ut i slangen dit strömmen bär och styr åt sidorna.
 * Skäller den lilla mitt för tångruskan och den stora släpper efter just då, når den fram. Ett ryck i tången drar undan pinnen, och luckan faller igen för hålet som det strömmar ur.
 * Släpper den stora i fel ögonblick far den lilla förbi och glider mjukt tillbaka.
 */
export class Draken {
  readonly strommar: Stromlage[];
  /** fri: ingen drake. drake: den lilla svävar i slangen. ut: slangen löpte ut i fel ögonblick. biter: den nådde ruskan. */
  fas: 'fri' | 'drake' | 'ut' | 'biter' = 'fri';
  tid = 0;
  /** Hur lång slangen är just nu, och vinkeln från strömmens riktning. */
  r = 0;
  v = 0;
  /** Ruskan som den lilla har siktat på eller hänger i. */
  mal = 0;
  missar = 0;
  /** Håller den stora i stenen, och sedan hur länge? */
  haller = false;
  hallit = 0;
  /** Sekunder sedan den lilla skällde och den stora släppte. Under noll: inte än. */
  skallt = -1;
  slappt = -1;
  /** Skällde den lilla mitt för ruskan? */
  traff = false;
  private vv = 0;
  private y = 0;
  private utan = 0;
  private vila = 0;
  private fran: [number, number] = [0, 0];
  /** Strömmens riktning, och tvärs över den mot hundarna. */
  readonly f: [number, number];
  readonly n: [number, number];

  constructor(readonly p: Drakplan, private v_: Varld, private bygg: Byggare, private simning: Simning) {
    const klar = bygg.lost('draken');
    this.f = [Math.cos(p.vinkel), Math.sin(p.vinkel)];
    this.n = [-this.f[1], this.f[0]];
    this.strommar = p.strommar.map((q, nr) => ({ p: q, nr, klar, styrka: +!klar, tagna: q.ruskor.map(() => (klar ? 99 : -1)), luckor: q.ruskor.map(() => +klar), sedan: 0, lyft: 0, igen: 0 }));
    for (const { hal, sten } of p.strommar) bygg.rund(hal.x - 0.7, 3, hal.z, 1.6, 3.4, true), bygg.rund(hal.x - 2.6, 3, hal.z, 1.9, 3.4, true), bygg.rund(sten.x, 0.95, sten.z, D.sten, 1.2, true);
    simning.vatten.push((h, i) => this.vattnet(h, i));
  }
  private get stor() { return this.v_.med('klibb') as H2; }
  private get liten() { return this.v_.med('skall') as H2; }
  /** Strömmen som är näst på tur. */
  get nu(): Stromlage | null {
    return this.strommar.find((q) => !q.klar) ?? null;
  }
  /** En plats i en ström, räknat från stenen: så långt nedströms och så långt åt sidan. */
  ut(q: Drakstrom, langs: number, sida: number): [x: number, z: number] {
    return [q.sten.x + this.f[0] * langs + this.n[0] * sida, q.sten.z + this.f[1] * langs + this.n[1] * sida];
  }
  /** … och tvärtom. */
  in_(q: Drakstrom, x: number, z: number): [langs: number, sida: number] {
    const dx = x - q.sten.x, dz = z - q.sten.z;
    return [dx * this.f[0] + dz * this.f[1], dx * this.n[0] + dz * this.n[1]];
  }
  /** Lättnaden: för varje miss får man längre tid på sig och behöver sikta mindre noga, tills det går. */
  get fonster() {
    return Math.min(D.fonsterMest, D.fonster[Math.min(this.nu?.nr ?? 0, D.fonster.length - 1)] + this.missar * D.fonsterMer);
  }
  get sikt() {
    return D.sikt + this.missar * D.siktMer + Math.max(0, this.tid - D.lange) * D.langeMer;
  }
  /** Där ruskan är just nu. Den svänger av och an, och lugnare för varje miss. */
  ruskan(q: Stromlage, k: number): [x: number, z: number] {
    const u = q.p.ruskor[k], t = this.v_.stegNr * DT;
    return this.ut(q.p, u.ut, u.sida + u.vaj * Math.max(0.2, 1 - 0.2 * this.missar) * Math.sin(t * D.vajTakt + k * 2.4));
  }
  /** Hur fel den lilla ligger för den ruskan, i radianer. */
  fel(q: Stromlage, k: number) {
    const c = this.v_.hundar[this.stor], [x, z] = this.ruskan(q, k);
    return kortast(Math.atan2(z - c.z, x - c.x) - this.p.vinkel - this.v);
  }
  /** Ruskan som den lilla är mitt för, eller −1. */
  get framfor() {
    const q = this.nu;
    if (!q || this.fas !== 'drake') return -1;
    const bra = q.tagna.map((t, k) => ({ k, fel: t < 0 ? Math.abs(this.fel(q, k)) : 9 })).sort((a, b) => a.fel - b.fel)[0];
    return bra.fel < this.sikt ? bra.k : -1;
  }

  /** Strömmen tar den som simmar ut i den utan att någon håller i slangen, och ingen kommer förbi så länge det strömmar. */
  private vattnet(h: HundLage, i: H2): [number, number, number] | null {
    const ut: [number, number, number] = [0, 0, 0];
    for (const q of this.strommar) {
      if (q.styrka < 0.02) continue;
      const [langs, sida] = this.in_(q.p, h.x, h.z), stor = this.v_.typer[i].storlek === 'stor', stadig = stor && this.simning.sim[i].botten;
      // Den stora är tung och orkar simma emot, men inte förbi.
      const i_ = mjuk((D.bredd + 0.35 - Math.abs(sida)) / 0.7) * q.styrka * (stor ? 0.45 : 1);
      if (langs < -9 || sida < -3) continue;
      const bort = i_ * D.ut + (sida < -D.stopp && !q.klar ? (5 + (-D.stopp - sida) * 8) / (stadig ? 0.12 : 1) : 0);
      for (const [k, j] of [[0, 0], [2, 1]] as const) ut[k] += this.f[j] * i_ * D.fart + this.n[j] * bort;
    }
    return ut;
  }
  /** Når den stora stenen med svansen? */
  nara(h: HundLage) {
    const q = this.nu;
    return !!q && Math.hypot(h.x - q.p.sten.x, h.z - q.p.sten.z) < D.nara && h.y < 2.8;
  }

  styr(h: HundLage, i: H2, s: Styrning): boolean {
    return this.v_.typer[i].storlek === 'stor' ? this.hallaFast(h, i, s) : this.svava(h, i, s);
  }
  /** Den stora vid stenen: nedströms om den, med svansen runt den. */
  private hallaFast(h: HundLage, i: H2, s: Styrning): boolean {
    const q = this.nu, { bygg } = this;
    if (!q || !s.hallerFormaga || h.dricker || h.bubbla || !this.nara(h)) return (this.haller = false);
    bygg.knapp(i, s);
    if (!this.haller) bygg.hand('hav:hakar', q.p.sten.x, 0.6, q.p.sten.z, i), (this.hallit = 0);
    this.haller = true;
    h.fast = `drake${q.nr}`;
    const [x, z] = this.ut(q.p, D.sten + 0.62, 0), sim = this.simning.sim[i];
    h.vx = klam((x - h.x) * 6, -3.4, 3.4);
    h.vz = klam((z - h.z) * 6, -3.4, 3.4);
    h.vy = sim.botten ? 0 : Math.max(-3, h.vy - 20 * DT);
    const r = bygg.glid(i, h.vx * DT, h.vy * DT, h.vz * DT);
    (h.x += r.x), (h.y += r.y), (h.z += r.z);
    h.paMarken = true;
    h.vinkel += kortast(Math.atan2(h.x - q.p.sten.x, h.z - q.p.sten.z) - h.vinkel) * mot(INST.rorelse.vridfart);
    sim.tag += DT;
    Object.assign(sim, { botten: r.mark && h.vy <= 0.05, vill: [0, 0], vatten: [0, 0, 0], mot: [0, 0], buffert: 0 });
    return true;
  }
  /** Den lilla i slangen. */
  private svava(h: HundLage, i: H2, s: Styrning): boolean {
    const q = this.nu;
    if (this.fas === 'fri' || !q) return false;
    this.bygg.knapp(i, s);
    const c = this.v_.hundar[this.stor], a = this.p.vinkel + this.v, t = this.v_.stegNr * DT;
    let [x, z] = [0, 0], vinkel = Math.PI / 2 - a;
    if (this.fas === 'biter') {
      // Raka vägen till ruskan, och sedan ett ryck bakåt med den i munnen.
      const [rx, rz] = this.ruskan(q, this.mal), fram = mjuk(this.tid / D.fram), dra = D.ryck * mjuk((this.tid - D.fram) / 0.3), [dx, dz] = [rx - c.x, rz - c.z], l = Math.hypot(dx, dz) || 1;
      const kvar = (l - 0.55 + dra) / l;
      x = this.fran[0] + (c.x + dx * kvar - this.fran[0]) * fram;
      z = this.fran[1] + (c.z + dz * kvar - this.fran[1]) * fram;
      vinkel = Math.atan2(rx - x || dx, rz - z || dz) + 0.35 * Math.sin(this.tid * 22) * mjuk((this.tid - D.fram) / 0.1) * (1 - fram * 0.4);
      this.v = kortast(Math.atan2(z - c.z, x - c.x) - this.p.vinkel);
      this.r = Math.hypot(x - c.x, z - c.z);
    } else {
      // Spaken styr tvärs över strömmen, som med en drake. Släpper man den driver den sakta in mot mitten igen.
      const u = klam(-Math.sin(a) * s.x + Math.cos(a) * s.z, -1, 1), vill = u * D.styr - this.v * D.mitten + D.kast * Math.sin(t * 1.9) * Math.sin(t * 0.7);
      this.vv += (vill - this.vv) * mot(8);
      // Hängde han längre ut åt sidan när det började svänger han in dit draken når, i stället för att hoppa.
      const vidd = Math.max(D.vidd, Math.abs(this.v) - 2.5 * DT);
      this.v = klam(this.v + this.vv * DT, -vidd, vidd);
      const langd = this.fas === 'ut' || (this.slappt >= 0 && !this.haller) ? D.langt : D.kort;
      this.r += (langd - this.r) * mot(langd > this.r ? D.loper : D.hem);
      const b = this.p.vinkel + this.v;
      x = c.x + Math.cos(b) * this.r;
      z = c.z + Math.sin(b) * this.r;
      vinkel = Math.PI / 2 - b;
    }
    this.y += (D.hojd + 0.13 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 5.1) - this.y) * mot(5);
    h.vx = (x - h.x) / DT;
    h.vy = (this.y - h.y) / DT;
    h.vz = (z - h.z) / DT;
    // Dit den ska, utan att gå in i något på vägen.
    const r = this.bygg.glid(i, x - h.x, this.y - h.y, z - h.z);
    (h.x += r.x), (h.y += r.y), (h.z += r.z);
    h.vinkel += kortast(vinkel - h.vinkel) * mot(9);
    h.fast = '';
    h.hallerFormaga = false;
    h.paMarken = true;
    this.simning.sim[i].tag += DT;
    Object.assign(this.simning.sim[i], { botten: false, vill: [s.x, s.z], mot: [0, 0], buffert: 0 });
    return true;
  }

  skall(h: HundLage) {
    if (this.fas !== 'drake' || h !== this.v_.hundar[this.liten] || this.skallt >= 0) return;
    const k = this.framfor;
    this.skallt = 0;
    this.traff = k >= 0;
    if (k >= 0) this.mal = k;
  }
  private miss() {
    this.missar++;
    this.skallt = this.slappt = -1;
  }
  steg() {
    for (const q of this.strommar) {
      q.styrka = klam(q.styrka + (q.klar ? -DT / D.lugnar : 0));
      this.lyfts(q);
      q.tagna.forEach((t, k) => { if (t >= 0) (q.tagna[k] += DT), (q.luckor[k] = klam((t - 0.1) / D.lucka) * (1 - q.lyft)); });
    }
    const { v_: v, bygg } = this, liten = v.hundar[this.liten], stor = v.hundar[this.stor];
    // Är båda redan förbi, hur de än kom dit, är det här löst.
    if (this.fas === 'fri') for (const q of this.strommar) if (!q.klar && v.hundar.every((h) => this.in_(q.p, h.x, h.z)[1] < -3)) (q.klar = true), q.tagna.fill(99);
    const q = this.nu;
    if (!q) return void (this.fas = 'fri');
    this.tid += DT;
    this.vila -= DT;
    if (this.haller) this.hallit += DT;
    if (this.fas !== 'fri') this.simning.utanDrag = true;
    if (liten.bubbla || stor.bubbla || liten.dricker) this.fas = 'fri';
    if (this.fas === 'fri') {
      this.skallt = this.slappt = -1;
      const [langs, sida] = this.in_(q.p, liten.x, liten.z), d = Math.hypot(liten.x - stor.x, liten.z - stor.z);
      if (!this.haller || langs < 0.2 || Math.abs(sida) > D.bredd || d > D.langt + D.nar || d < 0.5) return;
      this.fas = 'drake';
      Object.assign(this, { tid: 0, r: d, v: kortast(Math.atan2(liten.z - stor.z, liten.x - stor.x) - this.p.vinkel), vv: 0, y: liten.y, utan: 0 });
      bygg.hand('hav:drake', liten.x, liten.y, liten.z, this.liten);
      return;
    }
    if (this.fas === 'biter') return this.bita(q);
    if (this.fas === 'ut') {
      if (this.tid > D.missTid) (this.fas = 'drake'), (this.tid = 0), (this.utan = 0);
      return;
    }
    if (this.skallt >= 0) this.skallt += DT;
    // Släppte den stora nyss? Efter en miss måste den ta tag igen först.
    if (this.haller) this.utan = 0;
    else if (this.hallit > 0) {
      this.hallit = 0;
      if (this.slappt < 0) (this.slappt = 0), bygg.hand('hav:lopte', stor.x, 1, stor.z, this.stor);
    }
    // Tar den tag igen räknas släppet ändå. Annars kunde den som släpper och tar om och om igen vänta för alltid.
    if (this.slappt >= 0) this.slappt += DT;
    else if (!this.haller && (this.utan += DT) > D.vantar) return void (this.fas = 'fri');
    if (this.skallt >= 0 && this.slappt >= 0) {
      if (this.traff) {
        this.fas = 'biter';
        this.tid = 0;
        this.fran = [liten.x, liten.z];
        this.skallt = this.slappt = -1;
        bygg.hand('hav:nadde', liten.x, liten.y, liten.z, this.liten);
        bygg.framsteg();
      } else this.forbi();
    } else if (this.slappt > this.fonster) this.haller ? this.miss() : this.forbi();
    else if (this.skallt > this.fonster) {
      // Skällde den mitt för ruskan utan att slangen släppte räknas det som ett försök. Annars var det bara ett skall.
      if (this.traff) this.miss(), bygg.hand('hav:spanns', liten.x, liten.y, liten.z, this.liten);
      this.skallt = -1;
    }
  }
  /** I den sista strömmen trycker vattnet sakta upp luckorna igen. Hinner ingen ta nästa ruska är alla uppe och pinnarna i. Varje gång orkar de hålla emot längre, och efter ett par gånger ligger de kvar. */
  private lyfts(q: Stromlage) {
    const { bygg } = this, tid = (q.p.oppnas ?? 0) + q.igen * D.oppnasMer;
    if (!q.p.oppnas || q.klar || q.igen >= D.oppnasMest || this.fas === 'biter' || q.tagna.every((t) => t < 0)) return void (q.lyft = Math.max(0, q.lyft - DT / D.lucka));
    const fore = q.lyft;
    // För den som har missat går det långsammare, så att luckorna inte hinner ikapp.
    q.sedan += DT / (1 + this.missar * D.oppnasMiss);
    q.lyft = klam((q.sedan / tid - 0.4) / 0.6);
    if (fore === 0 && q.lyft > 0) bygg.hand('hav:trycks', q.p.hal.x, 1.4, q.p.hal.z, undefined, q.nr);
    if (q.lyft < 1) return;
    q.igen++;
    q.sedan = q.lyft = 0;
    q.tagna.fill(-1);
    q.luckor.fill(0);
    bygg.hand('hav:uppigen', q.p.hal.x, 1.4, q.p.hal.z, undefined, q.nr);
  }
  private forbi() {
    const h = this.v_.hundar[this.liten];
    this.miss();
    this.fas = 'ut';
    this.tid = 0;
    this.bygg.hand('hav:forbi', h.x, h.y, h.z, this.liten);
  }
  private bita(q: Stromlage) {
    const { bygg } = this, h = this.v_.hundar[this.liten];
    if (this.tid > D.fram + 0.18 && q.tagna[this.mal] < 0) (q.tagna[this.mal] = q.sedan = 0), bygg.hand('hav:pinnen', q.p.hal.x, 2.6, q.p.hal.z, this.liten, this.mal);
    if (this.tid < D.biter) return;
    // Nästan all lättnad är kvar till nästa ruska. Den som alltid är sen missar då högst en gång till, och den som bara hade otur är snart tillbaka.
    this.missar = Math.max(0, this.missar - 1);
    bygg.framsteg();
    if (q.tagna.some((t) => t < 0)) return void Object.assign(this, { fas: 'drake', tid: 0, utan: -1 });
    q.klar = true;
    this.fas = 'fri';
    this.haller = false;
    this.hallit = 0;
    Object.assign(h, { vx: this.f[0], vz: this.f[1], vy: 0 });
    bygg.hand('hav:lugnt', q.p.hal.x, 1.4, q.p.hal.z, undefined, q.nr);
  }

  /** Datorns hund: den stora håller i stenen tills den lilla skäller mitt för ruskan, och den lilla styr dit och skäller. */
  kompis(i: H2, s: Styrning, ledare: boolean): Styrning | null {
    const q = this.nu, van = this.v_.hundar[i ? 0 : 1], h = this.v_.hundar[i];
    if (!q) return null;
    if (i === this.stor) {
      // Vill vännen någon annanstans släpper den, annars sitter vännen fast i slangen. Har strömmen tagit vännen håller den ändå: annars drar de i slangen åt var sitt håll och kommer ingenstans.
      const [langs, sida] = this.in_(q.p, van.x, van.z), nar = langs > 0.2 && Math.abs(sida) < D.bredd ? D.langt + D.nar : D.langt - 0.4;
      if (!this.nara(h) || Math.hypot(van.x - h.x, van.z - h.z) > nar || (this.fas === 'fri' && !this.haller && this.v_.moment()?.id !== `drake${q.nr}`)) return null;
      s.x = s.z = 0;
      s.hallerFormaga = !(this.fas === 'biter' || (this.fas === 'drake' && ((this.skallt > D.svar && this.traff) || this.slappt >= 0)));
      return s;
    }
    if (this.fas === 'fri') return null;
    s.x = s.z = 0;
    if (this.fas !== 'drake') return s;
    const k = q.tagna.findIndex((t) => t < 0), fel = this.fel(q, k), u = klam(fel * 3 + this.v * 0.25, -1, 1), a = this.p.vinkel + this.v;
    s.x = -Math.sin(a) * u;
    s.z = Math.cos(a) * u;
    if (this.haller && this.hallit > (ledare ? 0.7 : 1.2) && Math.abs(fel) < Math.min(this.sikt, 2 * D.sikt) * 0.7 && this.vila <= 0) (s.formaga = 1), (this.vila = Math.max(1.4, this.fonster + 0.5));
    return s;
  }
  trampar(i: H2) {
    return i === this.stor ? this.haller : this.fas !== 'fri';
  }
}
