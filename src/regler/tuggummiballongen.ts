import { INST } from '../installningar';
import type { Mal } from './bana';
import type { P3, Rum } from './fabriken';
import type { Styrning } from './styrning';
import type { Glid, Tillagg } from './tillagg';
import type { HundLage } from './varld';

/**
 * Tuggummiballongen. Den stora håller i spaken på maskinen, och då blåser den upp en bubbla som den lilla sitter på. Ju mer hon blåser desto högre stiger den.
 * Den lilla lutar sig åt sidorna och styr mellan kugghjulen: över det första och under det andra. De två sista hakar i varandra.
 * Ett skall får dem att gå isär en stund, men då dallrar bubblan. Blåser den stora vidare just då spricker den.
 * Spricker bubblan dalar den lilla mjukt ner och börjar om från den närmaste plattan. På hyllan i andra änden trycker den ner knappen som öppnar grinden.
 */
const F = INST.fabrik.ballong, DT = INST.steg;
type H = 0 | 1;
export interface Ballongdata {
  /** Djupet där bubblan åker, framför muren. */
  z: number;
  /** Plattorna på golvet där man sätter sig på en ny bubbla: från början, och när det andra kugghjulet är passerat. */
  start: [number, number];
  /** Spaken på golvet. */
  spak: [number, number];
  maskin: { x: number; z: number; r: number; h: number };
  hjul: { x: number; y: number; r: number }[];
  /** De två som hakar i varandra: så här långt isär går de. */
  par: { x: number; y: [number, number]; r: number; isar: number };
  hylla: { x: number; topp: number; b: number };
  grind: { z: number; b: number };
}
const mot = (a: number, b: number, d: number) => (a < b ? Math.min(b, a + d) : Math.max(b, a - d));
export class Tuggummiballongen implements Tillagg {
  klar: boolean;
  /** Grinden, 0–1. */
  ute = 0;
  vem: H | null = null;
  x: number;
  y = 0;
  vx = 0;
  vy = 0;
  /** Hur stor bubblan är just nu, 0–1. En ny blåses upp på en liten stund. */
  fylld = 0;
  /** Vid vilken platta nästa bubbla väntar. */
  platta: 0 | 1 = 0;
  /** Hur öppna de två sista kugghjulen är, 0–1, och hur länge till de går isär. */
  par = 0;
  oppet = 0;
  /** Sekunder kvar som bubblan dallrar, och hur länge den stora har blåst under tiden. */
  dallrar = 0;
  blast = 0;
  blaser = false;
  missar = 0;
  /** Den lilla har landat på knappen. */
  knapp = false;
  /** Var och när den senaste sprack, för bilden. */
  readonly small = { t: 99, x: 0, y: 0 };
  private takt = 0;
  private paus = 0;
  /** Sekunder kvar som den studsar bort från ett kugghjul. */
  private studs = 0;
  /** Sekunder tills nästa studs räknas som en ny miss. */
  private nyss = 0;
  /** Så långt den här bubblan har kommit, och hur länge den inte har kommit längre. */
  private langst = -99;
  private vantat = 0;
  private bom: { form: { setEnabled(a: boolean): void } };
  readonly E: H;
  readonly K: H;
  constructor(private rum: Rum, readonly d: Ballongdata) {
    const { bygg, v } = rum;
    this.E = v.med('skall') as H;
    this.K = v.med('klibb') as H;
    this.klar = bygg.lost('ballongen');
    this.ute = +this.klar;
    this.knapp = this.klar;
    this.x = d.start[0];
    bygg.rund(d.maskin.x, d.maskin.h, d.maskin.z, d.maskin.r, d.maskin.h, true);
    bygg.block({ x: d.hylla.x, topp: d.hylla.topp, z: d.z, b: d.hylla.b, h: d.hylla.topp, d: 2, typ: 'hylla' });
    this.bom = bygg.block({ x: 0, topp: 5, z: d.grind.z, b: d.grind.b * 2, h: 5.5, d: 0.6, typ: 'mur' });
    this.bom.form.setEnabled(!this.klar);
  }
  /** Varje miss gör det lättare, ända tills det går för vem som helst. */
  private get lattnad() {
    return Math.min(INST.fabrik.mest, this.missar);
  }
  /** Bubblans radie. Den växer ju högre den är. */
  get r() {
    return (0.52 + Math.min(5, this.y) * 0.05) * this.fylld;
  }
  /** Så mycket mindre räknas kugghjulen efter varje miss. */
  get mindre() {
    return Math.min(F.latt.minst, this.lattnad * F.latt.kugg);
  }
  /** Hur länge den stora får blåsa medan bubblan dallrar. */
  get frist() {
    return F.frist + this.lattnad * F.latt.frist;
  }
  /** De två sista kugghjulens höjd just nu. */
  get parY(): [number, number] {
    const { y, isar } = this.d.par, q = this.par * this.par * (3 - 2 * this.par) * isar;
    return [y[0] - q, y[1] + q];
  }
  /** Allt som bubblan kan stöta i. */
  get hjulen() {
    const { hjul, par } = this.d;
    return [...hjul, ...this.parY.map((y) => ({ x: par.x, y, r: par.r }))];
  }
  handling(h: HundLage, i: H) {
    if (i !== this.E || this.klar || this.knapp || this.vem !== null || this.fylld < 1 || h.y > 0.6) return null;
    return Math.hypot(h.x - this.d.start[this.platta], h.z - this.d.z) < 1.9 ? ({ typ: 'egen', id: 'ballongen' } as const) : null;
  }
  gor(_h: HundLage, i: H, id: string) {
    if (id !== 'ballongen') return;
    this.vem = i;
    this.paus = 0.4;
    this.rum.kasta(i, this.sits, { hojd: 0.7, tid: 0.35 });
    this.rum.bygg.hand('fabrik:pabubblan', ...this.sits, i);
    this.rum.bygg.framsteg();
  }
  private get sits(): P3 {
    return [this.x, this.y + this.r * 1.75, this.d.z];
  }
  styr(h: HundLage, i: H, s: Styrning) {
    if (this.vem !== i) return false;
    const [x, y, z] = this.sits, { d } = this;
    if (s.hopp > 0 && this.y < 0.4 && this.paus <= 0) {
      this.vem = null;
      this.rum.kasta(i, [x, 0, z + 1.6], { hojd: 0.6, tid: 0.4 });
      return true;
    }
    if (this.studs > 0) this.studs -= DT;
    else this.vx += (s.x * F.sida - this.vx) * Math.min(1, DT * 4);
    if (s.formaga > 0 && this.paus <= 0) this.skall(h);
    Object.assign(h, { x, y, z, vx: 0, vz: 0, vy: 0, ombord: 'ballongen', paMarken: false });
    const v = Math.PI - Math.max(-1, Math.min(1, this.vx / F.sida)) * 1.1 - h.vinkel;
    h.vinkel += Math.atan2(Math.sin(v), Math.cos(v)) * Math.min(1, DT * 7);
    // Framme vid hyllan hoppar den över till knappen.
    if (this.x > d.hylla.x - d.hylla.b / 2 - 0.75 && y > d.hylla.topp - 0.3) {
      this.vem = null;
      this.knapp = true;
      this.small.x = this.x;
      this.rum.kasta(i, [d.hylla.x, d.hylla.topp, z], { hojd: 0.9, tid: 0.5 });
      this.rum.bygg.framsteg();
    }
    return true;
  }
  /** Skallet får de två sista kugghjulen att gå isär, men då dallrar bubblan. */
  private skall(h: HundLage) {
    const { bygg } = this.rum;
    h.antalFormaga++;
    this.paus = INST.skallPaus;
    bygg.hand('skall', h.x, h.y, h.z, this.E);
    // Långt ifrån kugghjulen, och när de redan är på väg isär, är det bara ett skall. Annars kommer den som skäller hela tiden aldrig upp i luften.
    if (Math.abs(this.x - this.d.par.x) > F.hors || this.oppet > 0) return;
    Object.assign(this, { dallrar: F.dallrar, blast: 0 });
    this.oppet = F.oppet + this.lattnad * F.latt.oppet;
    if (this.par < 0.1) bygg.hand('fabrik:kuggisar', this.d.par.x, 3, this.d.z);
    bygg.framsteg();
  }
  private spricker(varfor: 0 | 1) {
    const { rum, d } = this, i = this.vem!;
    Object.assign(this.small, { t: 0, x: this.x, y: this.y + this.r });
    rum.bygg.hand('fabrik:ballongpoff', this.x, this.y + this.r, d.z, i, varfor);
    this.missar++;
    this.platta = this.x > d.start[1] - 0.6 ? 1 : 0;
    this.vem = null;
    // Den dalar mjukt ner bredvid plattan där nästa bubbla blåses upp.
    rum.kasta(i, [d.start[this.platta] + (this.platta ? 0.9 : -0.9), 0, d.z + 1.5], { hojd: 0.35, tid: 0.95 });
    Object.assign(this, { x: d.start[this.platta], y: 0, vx: 0, vy: 0, fylld: 0, dallrar: 0, blast: 0, oppet: 0, studs: 0, langst: -99, vantat: 0 });
  }
  steg() {
    const { rum, d, small } = this, { bygg, v } = rum;
    small.t += DT;
    if (this.klar) return;
    this.paus -= DT;
    this.blaser = rum.drivs('ballongen') && !this.knapp;
    this.dallrar = Math.max(0, this.dallrar - DT);
    this.nyss = Math.max(0, this.nyss - DT);
    this.oppet = Math.max(0, this.oppet - DT);
    const forr = this.par, ar = Math.abs(this.x - d.par.x) < d.par.r + 0.7 && this.vem !== null;
    // Kugghjulen går aldrig ihop om den som är på väg emellan.
    this.par = mot(this.par, +(this.oppet > 0 || (ar && this.par > 0.9)), DT / F.isar);
    if (forr >= 1 && this.par < 1) {
      bygg.hand('fabrik:kuggihop', d.par.x, 3, d.z);
      // Hann den inte igenom räknas det också, så nästa gång är de isär längre.
      if (this.vem !== null && this.x < d.par.x) this.missar++;
    }
    if (this.vem === null) {
      if (!this.knapp) {
        this.fylld = Math.min(1, this.fylld + DT / F.ny);
        this.y = mot(this.y, 0, DT);
        this.vy = 0;
      }
    } else if (!rum.flyger(this.vem)) {
      // En bubbla som dallrar sjunker långsammare för den som har missat några gånger, och faller aldrig ur springan mellan hjulen.
      let upp = this.blaser && this.dallrar <= 0 ? F.upp : -F.ner / (1 + this.lattnad * F.latt.sjunk);
      // Har det gått fel många gånger drar den lite mot höjden där det går att komma fram. Den stiger ändå bara när någon blåser.
      const [fran, till, fart] = F.latt.drar, drar = Math.max(0, Math.min(1, (this.lattnad - fran) / (till - fran))) * fart, [lagst, hogst] = this.lagom;
      if (drar > 0) upp = Math.min(this.blaser ? F.upp : 0, upp + Math.max(-drar, Math.min(drar, ((lagst + hogst) / 2 - this.y) * 2.5)));
      if (this.x > this.langst + 0.2) (this.langst = this.x), (this.vantat = 0);
      else if ((this.vantat += DT) > F.latt.vantar) (this.vantat = 0), this.missar++;
      this.vy += (upp - this.vy) * Math.min(1, DT * F.trog);
      this.y = Math.max(0, Math.min(F.tak, this.y + this.vy * DT));
      this.x = Math.max(d.start[0] - 0.8, this.x + this.vx * DT);
      // Varje andetag hörs, en ton högre ju högre upp den är.
      if (this.blaser && (this.takt -= DT) <= 0) {
        this.takt = 0.42;
        bygg.hand('fabrik:blaser', this.x, this.y, d.z, this.K, Math.round(this.y * 1.6));
      }
      if (this.dallrar > 0) this.blast = this.blaser ? this.blast + DT : this.blast;
      if (this.blast > this.frist) return this.spricker(1);
      const by = this.y + this.r, traff = this.hjulen.find((q) => {
        const nara = q.r - this.mindre;
        // Både bubblan och hunden som sitter på den kan slå i.
        return Math.hypot(this.x - q.x, by - q.y) < nara + this.r * 0.8 || Math.hypot(this.x - q.x, by + this.r + 0.25 - q.y) < nara + 0.22;
      });
      if (!traff) return;
      if (this.missar < F.latt.studs) return this.spricker(0);
      // Har den spruckit några gånger är gummit segare: då studsar den bara tillbaka.
      if (this.studs <= 0) bygg.hand('fabrik:ballongstuds', this.x, by, d.z, this.vem);
      if (this.nyss <= 0) this.missar++;
      this.nyss = 1.2;
      const l = Math.hypot(this.x - traff.x, by - traff.y) || 1;
      this.studs = 0.3;
      this.vx = ((this.x - traff.x) / l) * 2.2;
      this.vy = ((by - traff.y) / l) * 1.8;
    }
    if (!this.knapp) return;
    this.fylld = mot(this.fylld, 0, DT * 3);
    const h = v.hundar[this.E];
    if (this.ute === 0) {
      if (rum.flyger(this.E) || (h.y > d.hylla.topp - 0.3 && !h.paMarken)) return;
      bygg.hand('fabrik:plattan', d.hylla.x, d.hylla.topp, d.z, this.E);
    }
    this.ute = Math.min(1, this.ute + DT / F.grind);
    if (this.ute < 1) return;
    this.klar = true;
    this.bom.form.setEnabled(false);
    // Och ner igen, så att den inte blir kvar där uppe.
    if (h.y > d.hylla.topp - 0.4 && !h.ombord) rum.kasta(this.E, [d.hylla.x - d.hylla.b / 2 - 1.4, 0, d.z + 0.9], { hojd: 1.3, tid: 0.7 });
    bygg.hand('fabrik:ballongklar', 0, 1.4, d.grind.z);
    bygg.framsteg();
  }
  /** I steget då den spricker byts bubblan mot en ny vid plattan, och den glider inte dit. */
  glider(): Glid[] {
    return this.small.t > 0 ? [[this, ['x', 'y', 'vx', 'vy', 'fylld', 'par', 'ute']], [this.small, ['t']]] : [];
  }
  losta() {
    return this.klar ? ['ballongen'] : [];
  }
  runt(): [number, number, number][] {
    const { maskin, hylla, z } = this.d;
    return [[maskin.x, maskin.z, maskin.r], [hylla.x, z, 1.3]];
  }

  // ---------- Datorns hund och tassarna på marken ----------
  mal(i: H): Mal {
    const h = this.rum.v.hundar[i];
    if (i === this.K) return { x: this.d.spak[0] + 0.3, z: this.d.spak[1] + 1.5, nara: 0.6, gor: this.villBlasa() ? 'hall' : undefined };
    if (i !== this.E || h.ombord || this.knapp || this.rum.flyger(i)) return { x: h.x, z: h.z };
    return { x: this.d.start[this.platta], z: this.d.z + 0.9, nara: 0.5, gor: this.fylld >= 1 ? 'skall' : undefined };
  }
  /** Så högt ska bubblan vara just här. Över det första hjulet, under det andra och mitt emellan de två sista. */
  private get lagom(): [lagst: number, hogst: number] {
    const { hjul: [a, b], par } = this.d, { x } = this, om = (q: { r: number }) => q.r - this.mindre + 0.62;
    if (x < a.x + a.r + 0.5) return [a.y + om(a) - 0.42, a.y + om(a) + 0.7];
    if (x < b.x + b.r + 0.75) return [0.5, b.y - om(b) - 1.35];
    if (x < par.x + par.r + 0.4) return this.par > 0.5 ? [par.y[0] - par.isar + par.r + 0.15, 2.7] : [2.35, 2.95];
    return [this.d.hylla.topp - 0.3, this.d.hylla.topp + 0.9];
  }
  private vill = false;
  /** Datorns stora hund blåser i lugna, långa tag, så att det går att se och höra vad den gör. */
  private villBlasa() {
    const [lagst, hogst] = this.lagom, y = this.y + this.vy * 0.3;
    if (this.vem === null || this.knapp || this.dallrar > 0) this.vill = false;
    else if (y < lagst + (hogst - lagst) * 0.25) this.vill = true;
    else if (y > lagst + (hogst - lagst) * 0.7) this.vill = false;
    return this.vill;
  }
  kompis(i: H, s: Styrning): Styrning | null {
    if (this.klar || this.knapp) return null;
    const [lagst, hogst] = this.lagom;
    if (this.vem !== i) return null;
    const { hjul: [a, b], par } = this.d, { x, y } = this, bra = y > lagst && y < hogst, ut = { ...s, x: 1, z: 0, hopp: 0, formaga: 0 };
    // Den väntar strax före varje hinder tills höjden stämmer.
    const stopp = [a.x - a.r - 1.05, b.x - b.r - 0.95, par.x - par.r - 1].find((q) => x > q - 0.5 && x < q + 1);
    if (stopp !== undefined && !(bra && (stopp < par.x - par.r - 1.2 || this.par > 0.9))) {
      ut.x = Math.abs(stopp - x) < 0.25 ? 0 : Math.max(-1, Math.min(1, (stopp - x) * 1.6));
      if (stopp > b.x && bra && this.par < 0.1 && this.dallrar <= 0 && Math.abs(this.vy) < 1.2 && x > stopp - 0.35) ut.formaga = 1;
    }
    return ut;
  }
}
