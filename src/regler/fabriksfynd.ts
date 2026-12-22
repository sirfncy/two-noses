import { INST } from '../installningar';
import type { P3, Rum } from './fabriken';
import type { Tillagg } from './tillagg';
import type { HundLage } from './varld';

/** Småsakerna i fabriken: gömställena för de tre guldbenen, två hyss och lastporten där det blåser in snö. */
const DT = INST.steg;
export interface Fynddata {
  /** Röret: benet rullar ner till den gula kranen, vidare till den blå och ut. */
  ror: { gul: P3; bla: P3; ut: [x: number, z: number]; ben: number };
  /** Kroken: hänger högt upp i sin kran tills någon håller i repet. */
  krok: { x: number; z: number; upp: number; ner: number; rep: [x: number, z: number]; kran: [x: number, z: number]; ben: number };
  /** Grytan med lock. */
  lock: { x: number; z: number; r: number; topp: number; ben: number };
  orgel: { x: number; z: number; antal: number };
  bubbla: { x: number; z: number; spak: [x: number, z: number] };
}
/** Lastporten: x och halva bredden på öppningen, och kedjan man drar i. */
export interface Portdata { x: number; z: number; b: number; kedja: [x: number, z: number]; /** Stolpen som kassen hänger i. */ krok: [x: number, z: number] }
const klibbar = (rum: Rum, id: string) => rum.v.hundar[rum.v.med('klibb')].fast === id;
const nara = (h: HundLage, x: number, z: number, y = 0) => Math.hypot(h.x - x, h.z - z) < INST.forma.radie && Math.abs(h.y - y) < 3;

export class Roret implements Tillagg {
  /** Hur långt benet har rullat: 0 vid början, 1 vid den gula kranen, 2 vid den blå och 3 ute. */
  f = 0;
  gul = 0;
  bla = 0;
  private oppen = 0;
  constructor(private rum: Rum, readonly d: Fynddata['ror']) {
    rum.bygg.rund(d.gul[0], 1.1, d.gul[2], 0.4, 1.1, true);
    rum.bygg.rund(d.bla[0], 1.1, d.bla[2], 0.4, 1.1, true);
  }
  get ute() {
    return this.f >= 3;
  }
  steg() {
    const mot = (nu: number, mal: number) => nu + Math.max(-DT * 5, Math.min(DT * 5, mal - nu));
    this.oppen = Math.max(0, this.oppen - DT);
    this.gul = mot(this.gul, +klibbar(this.rum, 'ror'));
    this.bla = mot(this.bla, +(this.oppen > 0));
    const stopp = this.f < 1 ? 1 : this.f < 2 && this.f >= 1 && (this.f > 1 || this.gul > 0.8) ? 2 : this.f >= 2 && (this.f > 2 || this.bla > 0.8) ? 3 : this.f, forr = this.f;
    this.f = Math.min(stopp, this.f + DT * 1.15);
    if (Math.floor(this.f) === Math.floor(forr)) return;
    const [x, y, z]: P3 = this.f >= 3 ? [this.d.ut[0], 0.5, this.d.ut[1]] : this.f >= 2 ? this.d.bla : this.d.gul;
    this.rum.bygg.hand(this.ute ? 'fabrik:benut' : 'fabrik:klonk', x, y, z);
  }
  formaga(h: HundLage, _i: 0 | 1, vad: 'skall' | 'klibb') {
    if (vad !== 'skall' || this.ute || !nara(h, this.d.bla[0], this.d.bla[2])) return;
    this.oppen = 2.4;
    this.rum.bygg.hand('fabrik:kran', ...this.d.bla);
  }
  grepp() {
    return this.f < 2 ? [{ id: 'ror', x: this.d.gul[0], z: this.d.gul[2], r: 0.3 }] : [];
  }
  finns(vad: 'godis' | 'ben', nr: number) {
    return vad !== 'ben' || nr !== this.d.ben || this.ute;
  }
  runt(): [number, number, number][] {
    return [[this.d.gul[0], this.d.gul[2], 0.4], [this.d.bla[0], this.d.bla[2], 0.4]];
  }
}

export class Kroken implements Tillagg {
  y: number;
  constructor(private rum: Rum, readonly d: Fynddata['krok']) {
    this.y = d.upp;
    rum.bygg.rund(d.rep[0], 1.2, d.rep[1], 0.35, 1.2, true);
    rum.bygg.rund(d.kran[0], 1.5, d.kran[1], 0.35, 1.5, true);
  }
  get nere() {
    return this.y <= this.d.ner + 0.02;
  }
  steg() {
    const drar = klibbar(this.rum, 'krok'), forr = this.y;
    this.y = Math.max(this.d.ner, Math.min(this.d.upp, this.y + (drar ? -2.6 : 1.1) * DT));
    if (drar && forr === this.d.upp) this.rum.bygg.hand('fabrik:krok', this.d.x, this.y, this.d.z);
  }
  grepp() {
    return this.rum.v.ben.has(this.d.ben) ? [] : [{ id: 'krok', x: this.d.rep[0], z: this.d.rep[1] }];
  }
  finns(vad: 'godis' | 'ben', nr: number) {
    return vad !== 'ben' || nr !== this.d.ben || this.nere;
  }
  runt(): [number, number, number][] {
    return [[this.d.rep[0], this.d.rep[1], 0.35], [this.d.kran[0], this.d.kran[1], 0.35]];
  }
}

export class Locket implements Tillagg {
  /** Hur öppet locket är, 0–1. */
  oppet = 0;
  constructor(private rum: Rum, readonly d: Fynddata['lock'], private fritt: () => boolean) {
    rum.bygg.rund(d.x, d.topp, d.z, d.r, d.topp, true);
  }
  steg() {
    const drar = klibbar(this.rum, 'lock'), forr = this.oppet;
    this.oppet = Math.max(0, Math.min(1, this.oppet + (drar ? 2.6 : -1.6) * DT));
    if (forr > 0 && this.oppet === 0) this.rum.bygg.hand('fabrik:lock', this.d.x, this.d.topp, this.d.z);
  }
  grepp() {
    return this.fritt() && !this.rum.v.ben.has(this.d.ben) ? [{ id: 'lock', x: this.d.x, z: this.d.z, r: this.d.r }] : [];
  }
  finns(vad: 'godis' | 'ben', nr: number) {
    return vad !== 'ben' || nr !== this.d.ben || this.oppet > 0.75;
  }
  runt(): [number, number, number][] {
    return [[this.d.x, this.d.z, this.d.r]];
  }
}

/** Polkagrisorgeln: spelar en ton i taget när någon skäller på den, och ett helt ackord om vännen håller i den. */
export class Orgeln implements Tillagg {
  /** Sekunder sedan varje pipa lät. */
  readonly lat: number[];
  nr = 0;
  private ko: number[] = [];
  private nasta = 0;
  constructor(private rum: Rum, readonly d: Fynddata['orgel']) {
    this.lat = Array.from({ length: d.antal }, () => 9);
    rum.bygg.block({ x: d.x, topp: 1.3, z: d.z, b: d.antal * 0.62, h: 1.3, d: 0.9, typ: 'hylla' });
  }
  get hallen() {
    return klibbar(this.rum, 'orgel');
  }
  formaga(h: HundLage, _i: 0 | 1, vad: 'skall' | 'klibb') {
    if (vad !== 'skall' || !nara(h, this.d.x, this.d.z)) return;
    const n = this.d.antal;
    // Uppför och nedför i tur och ordning, så att det blir en melodi av skallen.
    this.ko = this.hallen ? Array.from({ length: n }, (_, k) => k) : [0, 2, 4].map((k) => (k + this.nr) % n);
    this.nr = (this.nr + 3) % n;
    this.nasta = 0;
  }
  grepp() {
    return [{ id: 'orgel', x: this.d.x, z: this.d.z, r: 0.4 }];
  }
  steg() {
    for (let k = 0; k < this.lat.length; k++) this.lat[k] += DT;
    this.nasta -= DT;
    if (!this.ko.length || this.nasta > 0) return;
    const k = this.ko.shift()!;
    this.lat[k] = 0;
    this.nasta = this.hallen ? 0.07 : 0.16;
    this.rum.bygg.hand('fabrik:ton', this.d.x + (k - (this.d.antal - 1) / 2) * 0.62, 2, this.d.z, undefined, k);
  }
  runt(): [number, number, number][] {
    return [[this.d.x, this.d.z, 1.4]];
  }
}

/** Tuggummit: den ena håller in spaken så att bubblan växer, den andra skäller så att den spricker över båda. */
export class Bubblan implements Tillagg {
  r = 0;
  antal = 0;
  constructor(private rum: Rum, readonly d: Fynddata['bubbla']) {
    rum.bygg.rund(d.x, 1.7, d.z, 0.85, 1.7, true);
    rum.bygg.rund(d.spak[0], 0.9, d.spak[1], 0.3, 0.9, true);
  }
  steg() {
    this.r = Math.max(0, Math.min(1, this.r + (klibbar(this.rum, 'bubbla') ? 0.62 : -1.5) * DT));
  }
  formaga(h: HundLage, _i: 0 | 1, vad: 'skall' | 'klibb') {
    if (vad !== 'skall' || this.r < 0.45 || !nara(h, this.d.x, this.d.z)) return;
    this.r = 0;
    this.antal++;
    this.rum.bygg.hand('fabrik:bubbla', this.d.x, 2.6, this.d.z);
    this.rum.v.hundar.forEach((q, i) => nara(q, this.d.x, this.d.z) && this.rum.smeta(i as 0 | 1, 'tuggummi', 3));
  }
  grepp() {
    return [{ id: 'bubbla', x: this.d.spak[0], z: this.d.spak[1] }];
  }
  runt(): [number, number, number][] {
    return [[this.d.x, this.d.z, 0.85], [this.d.spak[0], this.d.spak[1], 0.3]];
  }
}

/** Lastporten: den ena håller i kedjan och den andra skäller, och för varje skall går porten upp ett ryck. Ett sista, lugnt pussel. */
export class Lastporten implements Tillagg {
  /** Hur öppen den är, 0–1, och dit den är på väg. */
  oppen = 0;
  mal = 0;
  klar = false;
  ryck = 0;
  private form;
  constructor(private rum: Rum, readonly d: Portdata) {
    this.klar = rum.bygg.lost('porten');
    this.mal = this.oppen = +this.klar;
    this.form = rum.bygg.block({ x: d.x, topp: 5, z: d.z, b: d.b * 2, h: 5.5, d: 0.6, typ: 'mur' });
    this.form.form.setEnabled(!this.klar);
    rum.bygg.rund(d.kedja[0], 1.5, d.kedja[1], 0.35, 1.5, true);
    rum.bygg.rund(d.krok[0], 1.5, d.krok[1], 0.3, 1.5, true);
  }
  private get drar() {
    return klibbar(this.rum, 'porten');
  }
  formaga(h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb') {
    const { x, z } = this.d;
    if (vad !== 'skall' || this.klar || !nara(h, x, z)) return;
    this.ryck = 1;
    if (!this.drar) return this.rum.bygg.hand('fabrik:skramlar', x, 1.4, z);
    this.mal = Math.min(1, this.mal + 0.34);
    this.rum.bygg.hand('fabrik:super', x, 0.6, z + 0.6, i);
    this.rum.bygg.framsteg();
  }
  steg() {
    if (this.klar) return;
    this.ryck = Math.max(0, this.ryck - DT * 2.5);
    // Släpper någon kedjan glider den långsamt ner igen.
    if (!this.drar) this.mal = Math.max(0, this.mal - 0.16 * DT);
    this.oppen += Math.max(-0.4 * DT, Math.min(0.62 * DT, this.mal + (this.drar && this.mal < 0.05 ? 0.05 : 0) - this.oppen));
    if (this.mal < 1 || this.oppen < 0.98) return;
    this.klar = true;
    this.oppen = 1;
    this.form.form.setEnabled(false);
    this.rum.bygg.hand('fabrik:snoluft', this.d.x, 1.4, this.d.z);
    this.rum.bygg.framsteg();
  }
  grepp() {
    return this.klar ? [] : [{ id: 'porten', x: this.d.kedja[0], z: this.d.kedja[1] }];
  }
  runt(): [number, number, number][] {
    // Ingen får plats bakom stolpen, så gå runt den på den här sidan av väggen.
    return [[this.d.kedja[0], this.d.kedja[1], 0.35], [this.d.kedja[0], this.d.z, 0.7], [this.d.krok[0], this.d.krok[1], 0.3]];
  }
  losta() {
    return this.klar ? ['porten'] : [];
  }
}
