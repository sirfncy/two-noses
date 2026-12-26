import { INST } from '../installningar';
import type { P3, Rum } from './fabriken';
import type { Styrning } from './styrning';
import { medKlocka, type Glid, type Tillagg } from './tillagg';
import type { HundLage } from './varld';

/** Småsakerna i fabriken: gömställena för de tre guldbenen, två hyss och lastporten där det blåser in snö. */
const DT = INST.steg, G = INST.fabrik.gryta, mjukt = (f: number) => { const q = Math.max(0, Math.min(1, f)); return q * q * (3 - 2 * q); };
export interface Fynddata {
  /** Röret: benet rullar ner till den gula kranen, vidare till den blå och ut. */
  ror: { gul: P3; bla: P3; ut: [x: number, z: number]; ben: number };
  /** Kroken: hänger högt upp i sin kran tills någon håller i repet. */
  krok: { x: number; z: number; upp: number; ner: number; rep: [x: number, z: number]; kran: [x: number, z: number]; ben: number };
  /** Grytan med lock: kanten ligger på höjden h, och så högt upp ligger godiset i den. */
  lock: { x: number; z: number; r: number; h: number; godis: number; ben: number };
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
    // Benet börjar rulla när någon kommer, så att det syns och inte låter på långt håll.
    if (this.f === 0 && !this.rum.v.hundar.some((h) => Math.abs(h.z - this.d.gul[2]) < 12)) return;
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
  glider(): Glid[] {
    return [[this, ['f', 'gul', 'bla']]];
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
  glider(): Glid[] {
    return [[this, ['y']]];
  }
}

/**
 * Grytan full med godis: den stora håller upp locket, och den lilla hoppar i över kanten, dyker ner, hittar benet och hoppar ut igen av sig själv.
 * Kanten är för hög för att ta sig över på något annat sätt.
 */
export class Locket implements Tillagg {
  /** Hur öppet locket är, 0–1. */
  oppet = 0;
  /** Hunden som är nere i grytan, och hur länge den har letat. */
  vem: 0 | 1 | null = null;
  tid = 0;
  /** Så länge till väntar locket med att falla igen, tills den lilla är ute med svansen och allt. */
  private vantar = 0;
  private lockform;
  constructor(private rum: Rum, readonly d: Fynddata['lock'], private fritt: () => boolean) {
    rum.bygg.rund(d.x, d.h, d.z, d.r * 1.05, d.h, true);
    this.lockform = rum.bygg.rund(d.x, d.h + 0.6, d.z, d.r, 0.6, true);
  }
  /** Här ställer den lilla sig för att hoppa i. */
  get framfor(): [x: number, z: number] {
    return [this.d.x - 0.35, this.d.z + this.d.r + 1.15];
  }
  steg() {
    // Så länge någon är nere i grytan ligger locket kvar uppfällt, även om vännen släpper.
    this.vantar = this.vem !== null ? G.ut * 0.8 : Math.max(0, this.vantar - DT);
    const drar = klibbar(this.rum, 'lock') || this.vantar > 0, forr = this.oppet;
    this.oppet = Math.max(0, Math.min(1, this.oppet + (drar ? 2.6 : -1.6) * DT));
    this.lockform.form.setEnabled(this.oppet < 0.1);
    if (forr > 0 && this.oppet === 0) this.rum.bygg.hand('fabrik:lock', this.d.x, this.d.h, this.d.z);
  }
  handling(h: HundLage, i: 0 | 1) {
    const [x, z] = this.framfor;
    return this.vem === null && this.oppet > 0.6 && !this.rum.v.ben.has(this.d.ben) && this.rum.v.typer[i].storlek === 'liten' && h.y < 1 && Math.hypot(h.x - x, h.z - z) < 2 ? ({ typ: 'egen', id: 'grytan' } as const) : null;
  }
  gor(_h: HundLage, i: 0 | 1, id: string) {
    if (id !== 'grytan') return;
    const { x, z, h, godis } = this.d;
    this.vem = i;
    this.tid = 0;
    this.rum.kasta(i, [x, godis - 0.1, z], { hojd: h - 0.05, tid: G.in });
    this.rum.bygg.hand('fabrik:grytan', x, h, z, i);
  }
  styr(h: HundLage, i: 0 | 1, s: Styrning) {
    // Den som hoppar mot grytan när den är öppen kommer också i.
    if (this.vem !== i) return s.hopp > 0 && h.paMarken && !!this.handling(h, i) && (this.gor(h, i, 'grytan'), true);
    const { x, z, godis, ben } = this.d, forr = this.tid, { bygg, v } = this.rum;
    this.tid += DT;
    if (!forr) bygg.hand('fabrik:rotar', x, godis, z, i);
    // Huvudet ner bland godiset och svansen i vädret. Sist upp igen med nosen mot kameran.
    const dyker = mjukt(this.tid / 0.2) - mjukt((this.tid - G.ben) / 0.22), upp = mjukt((this.tid - G.ben) / 0.3);
    Object.assign(h, { x, z, y: godis - 0.1 + dyker * (0.2 + Math.sin(this.tid * 24) * 0.05) + upp * 0.12, vx: 0, vz: 0, vy: 0, ombord: 'grytan', paMarken: false, snurr: dyker * (1.2 + Math.sin(this.tid * 24) * 0.13) });
    h.vinkel += Math.atan2(Math.sin(-h.vinkel), Math.cos(-h.vinkel)) * Math.min(1, DT * (upp > 0 ? 16 : 0));
    if (forr < G.ben && this.tid >= G.ben && !v.ben.has(ben)) {
      v.ben.add(ben);
      bygg.hand('ben', x, godis + 0.9, z);
    }
    if (this.tid < G.rota) return true;
    this.vem = null;
    h.snurr = 0;
    const [ut] = [0, -0.5, 0.5, -1, 1].map((a): [number, number] => [x + Math.sin(a) * (this.d.r + 1.6), z + Math.cos(a) * (this.d.r + 1.6)]).sort((a, b) => +this.upptaget(i, a) - +this.upptaget(i, b));
    this.rum.kasta(i, [ut[0], 0, ut[1]], { hojd: this.d.h - 0.2, tid: G.ut, varv: 1 });
    bygg.hand('fabrik:urgrytan', x, this.d.h, z, i);
    return true;
  }
  /** Står vännen där? */
  private upptaget(i: 0 | 1, [x, z]: [number, number]) {
    const van = this.rum.v.hundar[i ? 0 : 1];
    return Math.hypot(van.x - x, van.z - z) < 1.3;
  }
  grepp() {
    return this.fritt() && !this.rum.v.ben.has(this.d.ben) ? [{ id: 'lock', x: this.d.x, z: this.d.z, r: this.d.r }] : [];
  }
  runt(): [number, number, number][] {
    return [[this.d.x, this.d.z, this.d.r]];
  }
  glider(): Glid[] {
    return [[this, ['oppet']]];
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
  glider(): Glid[] {
    return medKlocka(this.lat, this.lat.map((_, k) => `${k}`));
  }
}

/** Tuggummit: den ena håller in spaken så att bubblan växer, den andra skäller så att den spricker över båda. */
export class Bubblan implements Tillagg {
  r = 0;
  antal = 0;
  constructor(private rum: Rum, readonly d: Fynddata['bubbla']) {
    rum.bygg.rund(d.x, 3.6, d.z, 0.88, 3.6, true);
    rum.bygg.rund(d.spak[0], 0.9, d.spak[1], 0.3, 0.9, true);
    // Slangen på golvet kliver de över.
    rum.bygg.block({ x: (d.x + d.spak[0]) / 2, topp: 0.18, z: d.spak[1] + 0.2, b: d.x - d.spak[0] - 1, h: 0.18, d: 0.3, typ: 'hylla' });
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
  glider(): Glid[] {
    return this.r > 0 ? [[this, ['r']]] : [];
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
  glider(): Glid[] {
    return [[this, ['oppen', 'ryck']]];
  }
  losta() {
    return this.klar ? ['porten'] : [];
  }
}
