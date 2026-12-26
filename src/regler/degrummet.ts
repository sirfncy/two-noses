import { INST } from '../installningar';
import type { P3, Rum } from './fabriken';
import type { Styrning } from './styrning';
import { medKlocka, type Glid, type Tillagg } from './tillagg';
import type { HundLage } from './varld';

/**
 * Degrummet, där supertricket visas: skäller den ena på något som den andra håller fast blir det dubbelt så starkt.
 * Först på ett ensamt kex, sedan på en flotte av två kex och sist på degen som ska jäsa.
 */
const F = INST.fabrik, DT = INST.steg;
/** Ett tal mellan 0 och 1 som alltid är detsamma för samma nummer. */
export const slumpen = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export interface Kexdata {
  r: number;
  /** Där kexet stannar, i ordning: där det ligger från början, där det blir liggande efter första skottet, och intill kexet som redan guppar vid kajen. */
  stopp: [x: number, z: number][];
  /** Skumgodiset som står staplat i vägen, en hög för varje skott: mitten och hur många bitar det är i botten. `bort` är hur långt bakom högen chokladen börjar, om bitarna ska hamna i den. */
  hogar: { x: number; z: number; antal: number; bort?: number }[];
  /** Där golvet tar slut och kexet plumsar i chokladen. */
  kant: number;
}
/** Så hög och bred är en skumgodisbit i högen. */
export const SKUMBIT = { r: 0.52, h: 0.78, mellan: 1.12 };
/** Så djupt flyter ett kex: undersidan ligger här, och ovansidan strax över chokladen. */
export const FLYTER = -1.2;
export interface Bit { fran: P3; till: P3; t: number; tid: number; hojd: number; /** Hamnar den i chokladen? */ i: boolean }

/** En hög med skumgodis som far åt sidorna när något slår i den. y är marken den står på, och i säger hur långt bakom den bitarna hamnar i choklad. Står högen på golvet blir några liggande kvar där. */
export const hog = (q: { x: number; z: number; antal: number }, fro: number, y: number, i: number | null, borta: boolean): Bit[] =>
  Array.from({ length: q.antal }, (_, k) => q.antal - k).flatMap((antal, rad) => Array.from({ length: antal }, (_, k): Bit => {
    const nr = fro + rad * 7 + k, sida = k * 2 + 1 === antal ? (rad % 2 ? 1 : -1) : k * 2 < antal ? -1 : 1, plums = i !== null && (y < 0 || slumpen(nr + 21) < 0.6);
    const till: P3 = plums ? [q.x + sida * (4.2 + slumpen(nr) * 6), -0.95, q.z - i - slumpen(nr + 40) * 5.5] : i !== null ? [q.x + sida * (4.4 + slumpen(nr) * 5), 0, q.z - 1.1 - slumpen(nr + 40) * (i - 3)] : [q.x + sida * (4.4 + slumpen(nr) * 5), 0, q.z - 2 - slumpen(nr + 40) * 4];
    return { fran: [q.x + (k - (antal - 1) / 2) * SKUMBIT.mellan, y + rad * SKUMBIT.h, q.z], till, t: borta ? 9 : -1, tid: 0.75 + rad * 0.12 + slumpen(nr + 80) * 0.25, hojd: 1.6 + rad * 0.7 + slumpen(nr + 9), i: plums };
  }));
export class Kexet implements Tillagg {
  readonly kex;
  /** Skumgodiset i varje hög. t är under noll tills det flyger. */
  readonly bitar: Bit[][];
  /** Hur många gånger det har skjutits, och om det ligger still. */
  nr = 0;
  still = true;
  /** Ett skutt på stället, från 1 ner till 0. */
  skutt = 0;
  private form;
  private sparr;
  constructor(private rum: Rum, readonly d: Kexdata) {
    // I en gammal sparning kan det finnas fler högar än här.
    while (this.nr < d.hogar.length && rum.bygg.lost(`kexet${this.nr}`)) this.nr++;
    const [x, z] = d.stopp[this.nr];
    this.kex = { x, z, y: this.framme ? FLYTER : 0, vy: 0, fart: 0, snurr: 0, f: 0 };
    this.form = rum.bygg.rund(x, 0.3, z, d.r, 0.3, !this.framme);
    this.sparr = d.hogar.map((q, n) => {
      const f = rum.bygg.block({ x: q.x, topp: 5, z: q.z, b: q.antal * SKUMBIT.mellan + 1.6, h: 5, d: 1.5, typ: 'mur' });
      f.form.setEnabled(n >= this.nr);
      return f;
    });
    // Som burkar på ett tivoli: en rad i botten och en färre för varje rad uppåt.
    this.bitar = d.hogar.map((q, n) => hog(q, n * 31, 0, q.bort ?? null, n < this.nr));
  }
  get framme() {
    return this.nr >= this.d.hogar.length && this.still;
  }
  private get hallet() {
    return this.still && this.rum.v.hundar[this.rum.v.med('klibb')].fast === 'kexet';
  }
  formaga(h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb') {
    const { kex } = this;
    if (vad !== 'skall' || this.framme || !this.still || Math.hypot(h.x - kex.x, h.z - kex.z) > INST.forma.radie + this.d.r * 0.5 || Math.abs(h.y) > 2) return;
    if (!this.hallet) {
      this.skutt = 1;
      kex.vy = F.kex.skutt;
      return this.rum.bygg.hand('fabrik:kexskutt', kex.x, kex.y, kex.z);
    }
    this.still = false;
    this.nr++;
    kex.f = 0;
    kex.fart = F.kex.skjut;
    this.rum.bygg.hand('fabrik:super', kex.x, kex.y + 0.3, kex.z, i);
    this.rum.bygg.framsteg();
  }
  grepp() {
    return this.framme || !this.still ? [] : [{ id: 'kexet', x: this.kex.x, z: this.kex.z, r: this.d.r }];
  }
  steg() {
    const { kex, d, rum } = this;
    this.skutt = Math.max(0, this.skutt - DT * 1.6);
    const golv = kex.z > d.kant ? 0 : FLYTER;
    if (kex.vy || kex.y > golv) {
      kex.vy -= 16 * DT;
      kex.y += kex.vy * DT;
      if (kex.y <= golv && kex.vy < 0) {
        if (golv < 0 && kex.vy < -2) rum.bygg.hand('fabrik:plums', kex.x, -0.7, kex.z);
        kex.vy = kex.vy < -1.6 ? -kex.vy * 0.32 : 0;
        kex.y = golv;
      }
    }
    if (!this.still) this.glid();
    for (const q of this.bitar.flat()) {
      if (q.t < 0) continue;
      const forr = q.t;
      q.t += DT;
      if (forr < q.tid && q.t >= q.tid) rum.bygg.hand(q.i ? 'fabrik:plopp' : 'fabrik:mjukduns', q.till[0], q.till[1] + 0.1, q.till[2]);
    }
  }
  /** Som en curlingsten: fort iväg, snurrar och bromsar in. */
  private glid() {
    const { kex, d, rum } = this, [x0, z0] = d.stopp[this.nr - 1], [x1, z1] = d.stopp[this.nr], vag = Math.hypot(x1 - x0, z1 - z0), hog = d.hogar[this.nr - 1], bitar = this.bitar[this.nr - 1];
    kex.fart = Math.max(1.5, kex.fart - ((F.kex.skjut ** 2 - 2.5 ** 2) / (2 * vag)) * DT);
    kex.f = Math.min(1, kex.f + (kex.fart * DT) / vag);
    kex.x = x0 + (x1 - x0) * kex.f;
    kex.z = z0 + (z1 - z0) * kex.f;
    kex.snurr += kex.fart * DT * 0.55;
    rum.v.hundar.forEach((h, i) => {
      // Står någon i vägen åker den med en liten bit och landar på fötterna.
      const r = rum.v.typer[i].kropp.radie, dx = h.x - kex.x;
      if (kex.fart > 5 && !h.ombord && !rum.flyger(i as 0 | 1) && h.y < 0.7 && Math.hypot(dx, h.z - kex.z) < d.r + r) rum.kasta(i as 0 | 1, [kex.x + (dx < 0 ? -1 : 1) * (d.r + r + 0.7), h.y, h.z], { hojd: 0.9, tid: 0.42 });
    });
    if (kex.z < hog.z + d.r + 0.3 && bitar[0].t < 0) {
      bitar.forEach((q) => (q.t = 0));
      this.sparr[this.nr - 1].form.setEnabled(false);
      rum.bygg.hand('fabrik:strike', hog.x, 1, hog.z);
    }
    this.form.form.setTranslation({ x: kex.x, y: kex.y + 0.15, z: kex.z });
    if (kex.f < 1) return;
    this.still = true;
    if (this.framme) this.form.form.setEnabled(false);
    rum.bygg.hand(this.framme ? 'fabrik:kexframme' : 'fabrik:kexstannar', kex.x, kex.y, kex.z);
    rum.bygg.framsteg();
  }
  glider(): Glid[] {
    return [[this.kex, ['x', 'y', 'z', 'snurr']], [this, ['skutt']], ...this.bitar.flat().flatMap((q) => medKlocka(q, ['t']))];
  }
  losta() {
    return Array.from({ length: this.nr }, (_, n) => `kexet${n}`);
  }
}

export interface Flottdata {
  x: number;
  /** Där den ligger från början och där den slår i land. */
  fran: number;
  till: number;
  r: number;
  /** Kanten på kajen, där man hoppar på. */
  strand: number;
  /** Hur många språng som är gjorda när spärren av skumgodis tar emot. Den håller för den första smällen men inte för den andra. */
  sparr: { efter: number; antal: number };
}
export class Flotten implements Tillagg {
  z: number;
  y = 0;
  /** Hur långt isär de två kexen har glidit. */
  isar = 0;
  /** Ett språng över chokladen: från, till och hur långt det har kommit. */
  sprang: { fran: number; till: number; t: number; tid: number; hojd: number; /** Så långt fram den far innan den studsar tillbaka. */ ut?: number } | null = null;
  readonly pa = [false, false];
  antal = 0;
  klar = false;
  readonly bitar: Bit[];
  /** Hur många gånger flotten har slagit i spärren, och hur mycket den gungar av det. */
  smallar = 0;
  ryck = 0;
  private isarV = 0;
  /** Hur länge den stora har haft sitt tag. Under noll samlar hon sig för ett nytt, och null är att hon inte håller alls. */
  tag: number | null = null;
  /** Hur många skall som har kommit när kexen inte satt ihop. */
  missar = 0;
  constructor(private rum: Rum, readonly d: Flottdata) {
    this.klar = rum.bygg.lost('flotten');
    this.z = this.klar ? d.till : d.fran;
    this.bitar = hog({ x: d.x, z: this.sparrZ, antal: d.sparr.antal }, 90, -0.95, 1.6, this.klar);
  }
  private get steget() {
    return (this.d.fran - this.d.till) / F.flotte.sista;
  }
  get sparrZ() {
    return this.d.fran - this.steget * this.d.sparr.efter - this.d.r - 2.2;
  }
  /** Bottnen de står på. */
  static readonly TOPP = FLYTER + 0.6;
  plats(i: 0 | 1): P3 {
    const stor = this.rum.v.typer[i].storlek === 'stor';
    return [this.d.x + (stor ? -0.25 : 1.35 + this.isar), Flotten.TOPP + this.y, this.z + (stor ? -0.2 : 0.75)];
  }
  private get kexet() {
    return (this.rum.v.egna as unknown as { kex: Kexet }).kex;
  }
  handling(h: HundLage, i: 0 | 1) {
    const { d } = this;
    return this.kexet.framme && !this.klar && !this.pa[i] && h.z < d.strand + 2.6 && h.z > d.strand - 0.6 && Math.abs(h.x - d.x) < 3.4 && Math.abs(h.y) < 0.6 ? ({ typ: 'egen', id: 'flotten' } as const) : null;
  }
  gor(_h: HundLage, i: 0 | 1, id: string) {
    if (id !== 'flotten') return;
    this.pa[i] = true;
    this.rum.kasta(i, this.plats(i), { hojd: 1, tid: 0.45 });
    if (this.pa[0] && this.pa[1]) this.rum.bygg.framsteg();
  }
  styr(h: HundLage, i: 0 | 1, s: Styrning) {
    if (!this.pa[i]) return false;
    if (s.hopp > 0 && !this.sprang && this.antal === 0) {
      this.pa[i] = false;
      this.rum.kasta(i, [h.x, 0, this.d.strand + 1.4], { hojd: 1, tid: 0.45 });
      return true;
    }
    // Den lilla sitter bak och skäller bakåt, som en motor. Den stora står över skarven och håller ihop kexen.
    const mal = this.rum.v.typer[i].storlek === 'stor' ? Math.PI * 0.72 : 0.25, d = mal - h.vinkel;
    h.vinkel += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, DT * 9);
    // Var sin plats: har båda samma räknas det som en maskin, och då går det varken att skälla eller hålla fast.
    h.ombord = `flotten${i}`;
    return false;
  }
  get hallet() {
    const { v } = this.rum;
    return v.hundar[v.med('klibb')].hallerFormaga && this.pa[v.med('klibb')];
  }
  /** Sitter kexen ihop just nu? Kolan håller bara en liten stund i taget, så skallet måste komma medan den gör det. */
  get ihop() {
    return this.tag !== null && this.tag > 0;
  }
  /** Hur länge till kolan håller, i sekunder. */
  get kvar() {
    return this.ihop ? this.haller - this.tag! : 0;
  }
  private get haller() {
    return F.flotte.ihop - F.flotte.kortare * this.antal + Math.min(INST.fabrik.mest, this.missar) * F.flotte.latt;
  }
  formaga(_h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb') {
    const { d, rum } = this;
    if (vad !== 'skall' || !this.pa[i] || !this.pa[i ? 0 : 1] || this.sprang || this.klar) return;
    if (!this.ihop) {
      // Kexen sitter inte ihop, så skallet går rakt igenom mitten. De glider isär och kommer tillbaka.
      this.missar++;
      this.isarV = 3.4;
      this.sprang = { fran: this.z, till: this.z, t: 0, tid: 0.35, hojd: 0.25 };
      return rum.bygg.hand('fabrik:kexisar', d.x, 0, this.z);
    }
    rum.bygg.hand('fabrik:super', d.x, 0, this.z + 1.4);
    rum.bygg.framsteg();
    if (this.antal === d.sparr.efter && !this.smallar) {
      // Första gången studsar den bara mot spärren, som vickar till.
      this.sprang = { fran: this.z, till: this.z, t: 0, tid: 0.62, hojd: 0.5, ut: 1.7 };
      return;
    }
    this.antal++;
    this.sprang = { fran: this.z, till: d.fran - this.steget * this.antal, t: 0, tid: 0.92, hojd: F.flotte.hojd };
  }
  steg() {
    const { d, rum } = this, q = this.sprang;
    this.ryck = Math.max(0, this.ryck - DT * 0.9);
    for (const b of this.bitar) if (b.t >= 0) {
      const forr = b.t;
      b.t += DT;
      if (forr < b.tid && b.t >= b.tid) rum.bygg.hand('fabrik:plopp', ...b.till);
    }
    // Hon trycker ihop kexen, och kolan mellan dem håller en stund. Sedan släpper den, och hon får ta ett nytt tag. Efter ett hopp behövs det också ett nytt.
    if (!this.hallet || this.klar) this.tag = null;
    else if (this.tag === null) this.tag = DT;
    else if (!q && (this.tag += DT) >= this.haller) this.tag = -F.flotte.nytt;
    const vila = this.pa[0] && this.pa[1] && !this.klar && !this.ihop ? F.flotte.glapp : 0;
    this.isarV += ((vila - this.isar) * (this.ihop ? 150 : 34) - this.isarV * (this.ihop ? 20 : 4.5)) * DT;
    this.isar = Math.max(0, this.isar + this.isarV * DT);
    if (this.isar === 0 && this.isarV < 0) this.isarV = 0;
    if (q) {
      q.t = Math.min(1, q.t + DT / q.tid);
      this.z = q.fran + (q.till - q.fran) * q.t - (q.ut ?? 0) * Math.sin(q.t * Math.PI);
      if (q.ut && !this.smallar && q.t >= 0.5) {
        this.smallar = this.ryck = 1;
        rum.bygg.hand('fabrik:mjukduns', d.x, 0.4, this.sparrZ);
      } else if (this.smallar && this.bitar[0].t < 0 && this.z < this.sparrZ + d.r + 0.4) {
        this.bitar.forEach((b) => (b.t = 0));
        rum.bygg.hand('fabrik:strike', d.x, 0.6, this.sparrZ);
      }
      this.y = 4 * q.hojd * q.t * (1 - q.t);
      if (q.t >= 1) {
        this.sprang = null;
        this.y = 0;
        if (this.tag !== null) this.tag = -F.flotte.nytt;
        if (this.antal >= F.flotte.sista) {
          this.klar = true;
          rum.bygg.hand('fabrik:krasch', d.x, 0, this.z);
          rum.bygg.framsteg();
          ([0, 1] as const).forEach((i) => {
            const stor = rum.v.typer[i].storlek === 'stor';
            this.pa[i] = false;
            rum.kasta(i, [d.x + (stor ? -1.8 : 1.7), 0, d.till - (stor ? 5 : 6.2)], { hojd: 2, tid: 0.95, varv: 1 });
          });
        } else rum.bygg.hand('fabrik:flottplask', d.x, 0, this.z);
      }
    }
    // Den gungar varsamt när den ligger still.
    const gung = Math.sin(rum.v.stegNr * 0.035) * 0.03;
    ([0, 1] as const).forEach((i) => {
      if (!this.pa[i] || rum.flyger(i)) return;
      const [x, y, z] = this.plats(i);
      Object.assign(rum.v.hundar[i], { x, y: y + (q ? 0 : gung), z, vx: 0, vz: 0, vy: 0, paMarken: false });
    });
  }
  glider(): Glid[] {
    return [[this, ['z', 'y', 'isar', 'ryck']], ...(this.sprang ? [[this.sprang, ['t']] as Glid] : []), ...this.bitar.flatMap((q) => medKlocka(q, ['t']))];
  }
  losta() {
    return this.klar ? ['flotten'] : [];
  }
}

export interface Degdata {
  x: number;
  b: number;
  fran: number;
  till: number;
  /** Fliken på degen som man håller i. */
  flik: [x: number, z: number];
}
/** Degens flik ligger snett åt vänster på golvet. `langt` är hur långt från fästet: 1 är snibben som den stora tar i munnen, 2 är där hon står. */
export const degflik = ({ flik: [x, z] }: Degdata, langt = 1): [x: number, z: number] => [x - 0.87 * langt, z + 0.5 * langt];

export class Degen implements Tillagg {
  /** Hur högt degen har jäst, 0–1, och hur högt den syns just nu. */
  mal = 0;
  niva = 0;
  klar = false;
  puff = 0;
  private form;
  constructor(private rum: Rum, readonly d: Degdata) {
    this.klar = rum.bygg.lost('degen');
    this.mal = this.niva = +this.klar;
    this.form = rum.bygg.block({ x: d.x, topp: 0, z: (d.fran + d.till) / 2, b: d.b, h: 0.8, d: d.fran - d.till + 0.6, typ: 'hylla' });
    this.form.form.setEnabled(this.klar);
  }
  get hallet() {
    return this.rum.v.hundar[this.rum.v.med('klibb')].fast === 'degen';
  }
  grepp() {
    const [x, z] = degflik(this.d);
    return this.klar ? [] : [{ id: 'degen', x, z, r: -3.9, mun: this.d.flik }];
  }
  formaga(h: HundLage, _i: 0 | 1, vad: 'skall' | 'klibb') {
    const { d } = this, dx = Math.max(0, Math.abs(h.x - d.x) - d.b / 2), dz = Math.max(0, h.z - d.fran, d.till - h.z);
    if (vad !== 'skall' || this.klar || Math.hypot(dx, dz) > INST.forma.radie - 1.5) return;
    this.mal = Math.min(1, this.mal + F.deg.skall * (this.hallet ? 1 : 0.5));
    this.puff = 1;
    this.rum.bygg.hand(this.hallet ? 'fabrik:super' : 'fabrik:degpuff', this.hallet ? h.x : d.x, -0.4, this.hallet ? d.fran - 1 : (d.fran + d.till) / 2);
    if (this.hallet) this.rum.bygg.framsteg();
  }
  steg() {
    this.puff = Math.max(0, this.puff - DT * 1.4);
    if (this.klar) return;
    // Utan någon som håller i fliken sjunker den ihop igen.
    if (!this.hallet) this.mal = Math.max(0, this.mal - F.deg.sjunker * DT);
    this.niva += Math.max(-DT, Math.min(F.deg.stiger * DT, (this.mal - this.niva) * Math.min(1, DT * 7)));
    if (this.mal < 1 || this.niva < 0.97) return;
    this.klar = true;
    this.niva = 1;
    this.form.form.setEnabled(true);
    this.rum.bygg.hand('fabrik:jast', this.d.x, 0, (this.d.fran + this.d.till) / 2);
    this.rum.bygg.framsteg();
  }
  glider(): Glid[] {
    return [[this, ['niva']]];
  }
  losta() {
    return this.klar ? ['degen'] : [];
  }
}
