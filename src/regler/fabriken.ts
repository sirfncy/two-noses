import { INST } from '../installningar';
import { Banden, type Band, Lopbandet, type Lopdata, Skopverk, type Skopdata } from './banden';
import { Degen, type Degdata, Flotten, type Flottdata, Kexet, type Kexdata } from './degrummet';
import { Degmaskinen, type Maskindata } from './degmaskinen';
import { Bubblan, Kroken, Lastporten, Locket, Orgeln, Roret, type Fynddata, type Portdata } from './fabriksfynd';
import { Klon, type Klodata, Pressen, type Pressdata, Spritsen, type Spritsdata } from './kontrollrum';
import { Snodden, type Snoddata } from './snodden';
import type { Mal } from './bana';
import type { Styrning } from './styrning';
import type { Byggare, Egna, Tillagg } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Godisfabriken: reglerna som bara kapitel 5 har. Hundarna är på olika platser och hjälper varandra på avstånd.
 * Allt styrs med samma två reglage: den som klibbar håller i en spak, och den som skäller skäller i en tratt.
 */
export type P3 = [x: number, y: number, z: number];
/** Spaken är igång så länge någon håller i den. Tratten är igång en stund efter ett skall. `till` är det den driver. */
export interface Reglage { id: string; typ: 'spak' | 'tratt'; x: number; y: number; z: number; till: string; tid?: number }
export interface ReglageLage { r: Reglage; pa: boolean; kvar: number }
/** Det som kan fastna på en hund. */
export type Kladd = 'deg' | 'choklad' | 'gradde' | 'tuggummi';

/** Prylar som står på golvet: burkar, säckar och lyktor. Bilden läser samma lista, så att det som syns alltid har en kropp. */
export interface Pryl { sort: 'lykta' | 'burk' | 'sack' | 'gele' | 'kexstapel' | 'klubbor' | 'tunna' | 'karameller' | 'lada'; x: number; y: number; z: number; r: number; h: number; vrid?: number; nr?: number }

/**
 * Ett ställe där det bara går att ta sig fram på ett sätt: en bro, ett band eller en trappa, från det som är närmast kameran till det som är längst bort.
 * `efter` är pusslet som öppnar vägen, `vem` den som får plats, och `upp` det som bär en upp till våningen bortom.
 */
export interface Passage { fran: number; till: number; x: number; b: number; efter?: string; vem?: 'liten' | 'stor'; upp?: 'skopor' | 'spritsen'; bara?: 'fram' }

/** Det som fabrikens delar delar på. */
export interface Rum {
  readonly v: Varld;
  readonly bygg: Byggare;
  /** Går något av reglagen som driver det här? */
  drivs(id: string): boolean;
  /** Hunden flyger i en båge och landar på fötterna. */
  kasta(i: 0 | 1, till: P3, o?: { hojd?: number; tid?: number; varv?: number; sjunk?: number }): void;
  flyger(i: 0 | 1): boolean;
  /** Är knappen nere? Räknas en gång per steg, så att det också fungerar när ett tryck fäster och nästa släpper. */
  haller(i: 0 | 1, s: Styrning): boolean;
  /** Hunden höll redan i när den togs över, så räkna knappen som nere från början. */
  grep(i: 0 | 1): void;
  /** Något fastnar på hunden en stund, tills den skakar av sig. */
  smeta(i: 0 | 1, vad: Kladd, tid: number): void;
}
export interface Fabriksdata {
  reglage: Reglage[];
  band: Band[];
  lopband: Lopdata;
  skopor: Skopdata;
  klo: Klodata;
  press: Pressdata;
  sprits: Spritsdata;
  kex: Kexdata;
  flotte: Flottdata;
  snodd: Snoddata;
  deg: Degdata;
  maskin: Maskindata;
  fynd: Fynddata;
  port: Portdata;
  /** Det som står på golvet och har en kropp. */
  prylar: Pryl[];
  passager: Passage[];
  /** Där det är något annat än skumgodis under golvet. */
  bad: { vad: Kladd; fran: number; till: number }[];
}
const F = INST.fabrik, DT = INST.steg;
interface Flykt { fran: P3; till: P3; t: number; tid: number; hojd: number; varv: number; sjunk: number }
/** Så långt under golvet börjar skumgodiset. */
export const SKUMYTA = -0.85;

export class Fabriken implements Tillagg {
  readonly reglage: ReglageLage[];
  readonly band: Banden;
  readonly lopband: Lopbandet;
  readonly skopor: Skopverk;
  readonly press: Pressen;
  readonly klo: Klon;
  readonly sprits: Spritsen;
  readonly kex: Kexet;
  readonly flotte: Flotten;
  readonly snodden: Snodden;
  readonly deg: Degen;
  readonly maskin: Degmaskinen;
  readonly roret: Roret;
  readonly kroken: Kroken;
  readonly locket: Locket;
  readonly orgeln: Orgeln;
  readonly bubblan: Bubblan;
  readonly porten: Lastporten;
  /** Det som sitter på hundarna just nu: hur många sekunder det är kvar och hur länge det satt från början. */
  readonly kladd = [0, 1].map(() => ({ vad: 'deg' as Kladd, kvar: 0, hela: 1 }));
  private delar: Tillagg[];
  private flykt: [Flykt | null, Flykt | null] = [null, null];
  private trygg: [P3, P3] = [[0, 0, 0], [0, 0, 0]];
  private vaxlad = [false, false];

  constructor(readonly v: Varld, private bygg: Byggare, readonly data: Fabriksdata) {
    const s = v.bana.skalar[v.skal] ?? { x: 0, y: 0, z: 0 };
    this.trygg = [[s.x - 1.6, s.y, s.z], [s.x + 1.6, s.y, s.z]];
    this.reglage = data.reglage.map((r) => ({ r, pa: false, kvar: 0 }));
    for (const { r } of this.reglage) bygg.rund(r.x, r.y + 1, r.z, 0.34, 1, true);
    for (const q of data.prylar) bygg.rund(q.x, q.y + q.h / 2, q.z, q.sort === 'lykta' ? 0.32 : q.r, q.h / 2, true);
    const rum: Rum = {
      v, bygg,
      drivs: (id) => this.reglage.some((q) => q.r.till === id && q.pa),
      kasta: (i, till, o) => this.kasta(i, till, o),
      flyger: (i) => !!this.flykt[i],
      haller: (i, s) => {
        if (v.vaxla[i] && s.formaga % 2 === 1) this.vaxlad[i] = !this.vaxlad[i];
        return s.hallerFormaga || (v.vaxla[i] && this.vaxlad[i]);
      },
      grep: (i) => (this.vaxlad[i] = v.vaxla[i]),
      smeta: (i, vad, tid) => Object.assign(this.kladd[i], { vad, kvar: tid, hela: tid }),
    };
    this.delar = [
      (this.band = new Banden(rum, data.band)),
      (this.lopband = new Lopbandet(rum, data.lopband)),
      (this.skopor = new Skopverk(rum, data.skopor)),
      (this.press = new Pressen(rum, data.press)),
      (this.klo = new Klon(rum, data.klo, this.press)),
      (this.sprits = new Spritsen(rum, data.sprits)),
      (this.kex = new Kexet(rum, data.kex)),
      (this.flotte = new Flotten(rum, data.flotte)),
      (this.snodden = new Snodden(rum, data.snodd)),
      (this.deg = new Degen(rum, data.deg)),
      (this.maskin = new Degmaskinen(rum, data.maskin)),
      (this.roret = new Roret(rum, data.fynd.ror)),
      (this.kroken = new Kroken(rum, data.fynd.krok)),
      (this.locket = new Locket(rum, data.fynd.lock, () => this.maskin.lugn)),
      (this.orgeln = new Orgeln(rum, data.fynd.orgel)),
      (this.bubblan = new Bubblan(rum, data.fynd.bubbla)),
      (this.porten = new Lastporten(rum, data.port)),
    ];
  }

  /** Ett språng i en båge. Först sjunker hunden en stund, om den ska studsa. */
  private kasta(i: 0 | 1, till: P3, { hojd = 1.2, tid = 0.5, varv = 0, sjunk = 0 }: { hojd?: number; tid?: number; varv?: number; sjunk?: number } = {}) {
    const h = this.v.hundar[i];
    this.flykt[i] = { fran: [h.x, h.y, h.z], till, t: -sjunk, tid, hojd, varv, sjunk };
    this.vaxlad[i] = false;
    Object.assign(h, { ombord: '', paMarken: false, fast: '', hallerFormaga: false, knuffar: false, vx: 0, vz: 0 });
  }
  private flyg(h: HundLage, i: 0 | 1, q: Flykt) {
    q.t += DT;
    if (q.t < 0) {
      // Ner i det mjuka.
      h.y = q.fran[1] - Math.sin((1 + q.t / q.sjunk) * Math.PI * 0.5) * 0.55;
      h.vy = 0;
      return true;
    }
    const y0 = q.sjunk ? q.fran[1] - 0.55 : q.fran[1], f = Math.min(1, q.t / q.tid), forr = h.y;
    h.x = q.fran[0] + (q.till[0] - q.fran[0]) * f;
    h.z = q.fran[2] + (q.till[2] - q.fran[2]) * f;
    h.y = y0 + (q.till[1] - y0) * f + 4 * q.hojd * f * (1 - f);
    h.vy = Math.max(-12, Math.min(12, (h.y - forr) / DT));
    h.snurr = q.varv ? f * f * (3 - 2 * f) * 2 * Math.PI * q.varv : 0;
    const dx = q.till[0] - q.fran[0], dz = q.till[2] - q.fran[2];
    if (Math.hypot(dx, dz) > 0.8 && !q.varv) this.vand(h, Math.atan2(dx, dz), 12);
    if (f < 1) return true;
    this.flykt[i] = null;
    Object.assign(h, { x: q.till[0], y: q.till[1], z: q.till[2], vy: 0, snurr: 0, paMarken: true });
    this.bygg.hand('fabrik:landar', h.x, h.y, h.z, i, +!!q.sjunk);
    return true;
  }
  private vand(h: HundLage, mal: number, fart: number) {
    h.vinkel += Math.atan2(Math.sin(mal - h.vinkel), Math.cos(mal - h.vinkel)) * Math.min(1, DT * fart);
  }

  styr(h: HundLage, i: 0 | 1, s: Styrning) {
    const f = this.flykt[i];
    if (f) return this.flyg(h, i, f);
    for (const d of this.delar) if (d.styr?.(h, i, s)) return true;
    if (h.ombord || h.bubbla || h.y > SKUMYTA + 0.3 || h.paMarken) return false;
    // Ingen kan trilla illa: det mjuka studsar upp hunden igen, dit den stod nyss.
    const bad = this.data.bad.find((b) => h.z < b.fran && h.z > b.till);
    this.kasta(i, [...this.trygg[i]], F.skum);
    this.bygg.hand(bad ? 'fabrik:plums' : 'fabrik:skum', h.x, SKUMYTA, h.z, i);
    if (bad) Object.assign(this.kladd[i], { vad: bad.vad, kvar: 3.5, hela: 3.5 });
    return this.flyg(h, i, this.flykt[i]!);
  }

  steg(styr: readonly [Styrning, Styrning]) {
    const { v } = this, klibb = v.hundar[v.med('klibb')];
    for (const q of this.reglage) {
      const pa = q.r.typ === 'spak' ? klibb.fast === q.r.id : q.kvar > 0;
      if (pa !== q.pa) this.bygg.hand(q.r.typ === 'spak' ? 'fabrik:spak' : 'fabrik:tyst', q.r.x, q.r.y + 1, q.r.z, undefined, +pa);
      q.pa = pa;
      q.kvar = Math.max(0, q.kvar - DT);
    }
    for (const d of this.delar) d.steg?.(styr);
    v.hundar.forEach((h, i) => {
      const k = this.kladd[i];
      if (h.paMarken && !h.ombord && !this.flykt[i] && this.fastMark(h)) this.trygg[i] = [h.x, h.y, h.z];
      if (k.kvar <= 0) return;
      const forr = k.kvar;
      k.kvar = Math.max(0, forr - DT);
      // Sist skakar den av sig, som efter ett bad.
      if (forr > 0.55 && k.kvar <= 0.55) this.bygg.hand('fabrik:skakar', h.x, h.y + 0.5, h.z, i);
      if (k.kvar < 0.55 && k.kvar > 0 && !h.fast) h.vinkel += Math.sin(v.stegNr * 0.8) * 0.16;
    });
  }
  /** Mark som alltid finns kvar, en bit från kanten och fri från det som rör sig. */
  private fastMark(h: HundLage) {
    return this.v.bana.block.some((b) => (b.typ === 'mark' || b.typ === 'osynlig') && Math.abs(h.y - b.topp) < 0.2 && Math.abs(h.x - b.x) < b.b / 2 - 0.7 && Math.abs(h.z - b.z) < b.d / 2 - 0.9) && !this.band.pa(h);
  }

  formaga(h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb') {
    if (vad === 'skall') for (const q of this.reglage) {
      if (q.r.typ !== 'tratt' || Math.hypot(q.r.x - h.x, q.r.z - h.z) > INST.forma.radie || Math.abs(q.r.y - h.y) > 4) continue;
      q.kvar = q.r.tid ?? F.band.tid;
      this.bygg.hand('fabrik:tratt', q.r.x, q.r.y + 1, q.r.z, i);
      this.bygg.framsteg();
    }
    for (const d of this.delar) d.formaga?.(h, i, vad);
  }
  handling(h: HundLage, i: 0 | 1) {
    for (const d of this.delar) {
      const q = d.handling?.(h, i);
      if (q) return q;
    }
    return null;
  }
  gor(h: HundLage, i: 0 | 1, id: string) {
    for (const d of this.delar) d.gor?.(h, i, id);
  }
  grepp() {
    return [...this.reglage.filter((q) => q.r.typ === 'spak').map(({ r }) => ({ id: r.id, x: r.x, z: r.z })), ...this.delar.flatMap((d) => d.grepp?.() ?? [])];
  }
  runt() {
    return [...this.reglage.map(({ r }): [number, number, number] => [r.x, r.z, 0.34]), ...this.data.prylar.map((q): [number, number, number] => [q.x, q.z, q.sort === 'lykta' ? 0.32 : q.r]), ...this.delar.flatMap((d) => d.runt?.() ?? [])];
  }
  losta() {
    return this.delar.flatMap((d) => d.losta?.() ?? []);
  }
  /** Vägen till ett mål, en passage i taget: först mitt för den, sedan rakt över. */
  vag(i: 0 | 1, mal: { x: number; z: number }): Mal | null {
    const { v } = this, h = v.hundar[i], { storlek, kropp } = v.typer[i];
    if (h.ombord || this.flykt[i]) return null;
    const klara = this.losta(), fram = mal.z < h.z, golv = this.data.passager.filter((p) => (!p.vem || p.vem === storlek) && (fram ? p.till < h.z - 0.05 && mal.z < p.fran : p.fran > h.z + 0.05 && mal.z > p.till && p.bara !== 'fram' && !p.upp));
    const p = golv.sort((a, b) => (fram ? b.fran - a.fran : a.till - b.till)).find((q) => !q.upp || h.y < this[q.upp === 'skopor' ? 'skopor' : 'sprits'].d.topp - 0.5);
    if (!p || (p.efter && !klara.includes(p.efter))) return null;
    if (p.upp === 'skopor') return { x: this.skopor.plats[0], z: this.skopor.plats[1], nara: 0.5, gor: 'skall' };
    if (p.upp) return this.sprits.uppfor(h);
    const hall = fram ? 1 : -1, r = Math.max(0, p.b / 2 - kropp.radie - 0.25), x = Math.max(p.x - r, Math.min(p.x + r, h.x)), [nara, bort] = fram ? [p.fran, p.till] : [p.till, p.fran];
    // Står den inte mitt för går den dit först. Den som redan är på väg över håller sig bara på mitten.
    return Math.abs(h.x - x) > 0.12 && (h.z - nara) * hall > -0.4 ? { x, z: nara + 0.9 * hall, nara: 0.1 } : { x, z: bort - 1.1 * hall, nara: 0.1 };
  }
  finns(vad: 'godis' | 'ben', nr: number) {
    return this.delar.every((d) => d.finns?.(vad, nr) ?? true);
  }
  kompis(i: 0 | 1, s: Styrning, ledare: boolean) {
    if (this.flykt[i]) return s;
    for (const d of this.delar) {
      const q = d.kompis?.(i, s, ledare);
      if (q) return q;
    }
    return null;
  }
}
/** Kopplar in fabrikens regler i banan. */
export const fabriken = (data: Fabriksdata, pussel: Egna['pussel']): Egna => ({ skapa: (v, bygg) => new Fabriken(v, bygg, data), pussel });
/** Fabriken i den värld som spelas. Bara för fabrikens egen bana, bild och tester. */
export const fabrik = (v: Varld) => v.egna as Fabriken;
