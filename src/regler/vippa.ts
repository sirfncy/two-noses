import { INST } from '../installningar';
import type { Vipp } from './bana';

const DT = INST.steg;
/** Så högt ligger änden som är nere, räknat till ovansidan. */
export const VIPPKANT = 0.14;

/** En gungbräda: hur den lutar, och hur högt den är under en tass. */
export class VippLage {
  /** -1 när vänster ände är nere, 1 när höger är det. */
  lut: number;
  /** Åt vilket håll den är på väg. */
  mot: -1 | 1;
  private fart = 0;

  constructor(readonly v: Vipp) {
    this.lut = this.mot = v.sida;
  }
  /** Var på brädan en plats ligger, från -1 till 1. */
  del(x: number) {
    return (x - this.v.x) / this.v.l;
  }
  /** Ovansidans höjd. */
  hojd(del: number) {
    return this.v.hojd - this.lut * (this.v.hojd - VIPPKANT) * del;
  }
  /** Vinkeln runt z i radianer. */
  get vinkel() {
    return -Math.asin((this.lut * (this.v.hojd - VIPPKANT)) / this.v.l);
  }
  /** Halvan som någon står på: -1, 1, eller 0 om de står i mitten eller bredvid. */
  sida(h: { x: number; y: number; z: number; paMarken: boolean }): -1 | 0 | 1 {
    const d = this.del(h.x);
    return h.paMarken && Math.abs(h.z - this.v.z) < this.v.b / 2 + 0.25 && Math.abs(d) < 1.12 && Math.abs(d) > 0.3 && Math.abs(h.y - this.hojd(d)) < 0.3 ? (d < 0 ? -1 : 1) : 0;
  }
  /** Ett steg. Brädan faller allt fortare och stannar när änden slår i. */
  steg() {
    if (this.lut === this.mot) return false;
    this.fart += (4 / INST.vipp.tid ** 2) * DT;
    this.lut = this.mot > 0 ? Math.min(1, this.lut + this.fart * DT) : Math.max(-1, this.lut - this.fart * DT);
    if (this.lut === this.mot) this.fart = 0;
    return true;
  }
}
