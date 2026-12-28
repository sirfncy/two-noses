import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { Handling, HundLage } from '../varld';
import { avst, DT, HUND, klam, lugnet, type I, type P2, type P3, type Rum } from './grund';
import { SISTA } from './trappan';

const K = INST.kontor.katten;
/** Chefens rum bakom dörren med låset. Den allra sista dörren sitter i bortre väggen, och bara katten når upp till den. */
export const CHEFEN = { z0: SISTA.z, z1: SISTA.z - 45, skal: { x: 2.8, z: SISTA.z - 5.6 }, fram: SISTA.z - 8.6, halv: 12.6 } as const;
/** Den sista dörren i hela spelet. */
export const UTGANG = { x: 0, z: CHEFEN.z1, b: SISTA.b, h: SISTA.h } as const;
/** Chefsstolen: mitt för dörren från början, och sedan rullar den till det ena hörnet och det andra. */
export const STOLEN = { mitt: [0, SISTA.z - 35.5], horn: [[8, SISTA.z - 32.6], [-8, SISTA.z - 32.6]], r: 3, sits: 2.3 } as const;
/** Här står han på golvet när han har hoppat ner. */
export const GOLVET: P2 = [0, SISTA.z - 23];
/** Laserpekaren ligger på golvet till vänster hela tiden. */
export const PEKAREN = { x: -10.4, z: SISTA.z - 14, b: 1.4, d: 5.2, topp: 1 } as const;

/** Klösträdet och garnkorgen i de bortre hörnen. */
export const HORNEN = { klos: { x: -11.4, z: SISTA.z - 41.6, b: 3.9, h: 12, d: 3.9 }, korg: { x: 11.4, z: SISTA.z - 41.8, b: 3.6, h: 2, d: 3.6 } } as const;

export type Lage = 'sover' | 'vaknar' | 'sitter' | 'hoppar' | 'star' | 'valter' | 'rygg' | 'reser' | 'jagar' | 'siktar' | 'sprang' | 'istolen' | 'snurrar' | 'glider' | 'yr' | 'ruskar' | 'suckar' | 'puttar' | 'vralar';
/** En framtass: var trampdynorna är, och hur hårt den sitter fast (0 är fri). */
export interface Tass { x: number; y: number; z: number; fast: number }
/** En omgång av matchen. Den som är igång får styra hundarna. */
export interface Omgang {
  klar: boolean;
  steg(styr: readonly [Styrning, Styrning]): void;
  styr?(h: HundLage, i: I, s: Styrning): boolean;
  handling?(h: HundLage, i: I): Extract<Handling, { typ: 'egen' }> | null;
  gor?(h: HundLage, i: I, id: string): void;
  grepp?(): { id: string; x: number; z: number; r?: number; mun?: readonly [number, number] }[];
  mal(i: I): Mal | null;
  kompis?(i: I, s: Styrning, ledare: boolean): Styrning | null;
}

/**
 * Kung Katts kropp: var han är, vad han gör och hur löst kronan sitter. Omgångarna flyttar den, och bilden ritar den som den är just nu.
 * Här ligger också det som alla omgångar delar på: den mjuka knuffen, och hjälpen som växer för varje miss.
 */
export class Kattkropp {
  x: number = STOLEN.mitt[0];
  z: number = STOLEN.mitt[1];
  /** Så högt över golvet sitter eller hoppar han. */
  y: number = STOLEN.sits;
  /** Vart nosen pekar. Noll är mot hundarna. */
  vinkel = 0;
  lage: Lage = 'sover';
  /** Sekunder sedan läget började. */
  tid = 0;
  /** Hur löst kronan sitter: 0 fast, 1 och 2 ett och två spännen loss, 3 av. Bilden låter den hamna snett däremellan. */
  krona = 0;
  /** Vad han tittar på. */
  blick: P3 = [0, 0, 0];
  readonly tassar: [Tass, Tass] = [{ x: -2.4, y: 0, z: 0, fast: 0 }, { x: 2.4, y: 0, z: 0, fast: 0 }];
  /** Chefsstolen: var den är, hur mycket den är vriden och hur spänd fjädern är. */
  readonly stol = { x: STOLEN.mitt[0] as number, z: STOLEN.mitt[1] as number, vinkel: 0, spand: 0 };
  /** Missar i omgången. Den räknar neråt igen när det går bra. */
  missar = 0;
  /** Sekunder kvar som en knuffad hund ligger på magen, och tills den kan bli knuffad igen. */
  readonly ligger: [number, number] = [0, 0];
  private fred: [number, number] = [0, 0];
  /** Närmaste fria plats för den som annars hamnar i en bokhylla som har vält. */
  ut: (x: number, z: number, r: number) => P2 | null = () => null;
  constructor(readonly r: Rum) {}
  byt(lage: Lage) { (this.lage = lage), (this.tid = 0); }
  /** 1 är som vanligt, och större är långsammare och snällare. */
  get lugn() { return lugnet(this.missar, INST.kontor.ihop.lugnare); }
  miss() { this.missar++; }
  /** Något gick bra: då får det bli lite svårare igen, men inte genast som från början. */
  bra() {
    this.missar = Math.max(0, this.missar - 1);
    this.r.bygg.framsteg();
  }
  fri(i: I) { return !this.r.bagar.pa[i] && this.ligger[i] <= 0; }
  /** Den som åker på honom biter till. På golvet sköter `handling` det. */
  bit(i: I, x: number, y: number, z: number) {
    const h = this.r.v.hundar[i];
    h.antalBett = (h.antalBett ?? 0) + 1;
    this.r.bygg.hand('bett', x, y, z, i);
  }
  /** En mjuk knuff: hunden glider bakåt på magen, bort från platsen, och reser sig. Den far aldrig in i katten eller en vägg. */
  knuff(i: I, x: number, z: number, langd: number = K.knuff.langd): boolean {
    if (this.fred[i] > 0 || !this.fri(i)) return false;
    const { v, bygg, bagar } = this.r, h = v.hundar[i], d = Math.hypot(h.x - x, h.z - z), ux = d > 0.2 ? (h.x - x) / d : 0, uz = d > 0.2 ? (h.z - z) / d : 1;
    // Hellre framåt i rummet än in under honom.
    const mx = klam(h.x + ux * langd, -CHEFEN.halv, CHEFEN.halv), mz = klam(h.z + Math.max(uz, 0.35) * langd, CHEFEN.z1 + 3, CHEFEN.fram), [tx, tz] = this.ut(mx, mz, v.typer[i].kropp.radie + 0.1) ?? [mx, mz];
    this.fred[i] = K.knuff.tid + K.knuff.ligger + 0.7;
    bygg.hand('kontor:kattknuff', h.x, h.y + 0.5, h.z, i);
    h.ombord = '';
    bagar.starta(i, [tx, 0, tz], K.knuff.tid, 0.45, { vinkel: Math.atan2(h.x - tx, h.z - tz), klart: () => (this.ligger[i] = K.knuff.ligger) });
    return true;
  }
  /** Den som har fått en knuff ligger kvar ett ögonblick. */
  liggande(h: HundLage, i: I): boolean {
    if (this.ligger[i] <= 0) return false;
    this.ligger[i] -= DT;
    h.smyg = klam(this.ligger[i] / 0.2, 0, 1);
    Object.assign(h, { vx: 0, vy: 0, vz: 0, paMarken: true, hallerFormaga: false, fast: '', knuffar: false });
    return true;
  }
  steg() {
    this.tid += DT;
    for (const i of HUND) {
      this.fred[i] -= DT;
      if (this.r.bagar.pa[i] && this.fred[i] > K.knuff.ligger + 0.6) this.r.v.hundar[i].smyg = 1;
    }
    this.undan();
  }
  /** Rundlarna på golvet där han är just nu. */
  rundlar(): [x: number, z: number, r: number][] {
    const s = this.stol, stol: [number, number, number] = [s.x, s.z, STOLEN.r];
    switch (this.lage) {
      case 'sover': case 'vaknar': case 'sitter': return [[0, this.z + 1.5, 5.6]];
      case 'hoppar': return this.tid < 0.3 ? [[this.x, this.z, 4.6]] : [stol, [GOLVET[0], GOLVET[1], 4.6]];
      case 'star': case 'valter': return [stol, [this.x, this.z, 4.5]];
      case 'rygg': return [stol, [this.x, this.z, 5]];
      case 'istolen': case 'snurrar': return [[s.x, s.z, 3.6]];
      case 'sprang': return [stol];
      case 'yr': case 'ruskar': case 'glider': return [stol, [this.x, this.z, 3.6]];
      case 'vralar': return this.y > 1 ? [[0, this.z + 1.5, 5.6]] : [stol, [this.x, this.z, 4.5]];
      case 'suckar': case 'puttar': return [stol, [this.x, this.z, 4.2]];
      default: return [stol, [this.x, this.z, 3]];
    }
  }
  /** Magen är mjuk: den som springer in i honom studsar ut igen, och ingen fastnar under honom. */
  private undan() {
    const { v, bygg } = this.r;
    for (const i of HUND) {
      const h = v.hundar[i], r = v.typer[i].kropp.radie;
      if (h.ombord || !this.fri(i) || h.y > 3) continue;
      for (const [x, z, R] of this.rundlar()) {
        const d = avst(h, x, z), in_ = R + r - d;
        if (in_ <= 0) continue;
        const ux = d > 0.1 ? (h.x - x) / d : 0, uz = d > 0.1 ? (h.z - z) / d : 1, f = Math.min(16, 3 + in_ * 14);
        bygg.skjuts(i, ux * f, uz * f);
      }
    }
  }
}
