import { INST } from '../../installningar';
import type { Byggare } from '../tillagg';
import type { Handling, HundLage, Varld } from '../varld';
import type { Solen } from './solen';

const DT = INST.steg;

/** Den lilla dynen med guldbenet i. Den går bara att gräva i när skuggans spets ligger på den, och var och en gräver sin halva. */
export interface Dynplan { x: number; z: number; r: number; /** Stolpen vars skugga pekar ut den. */ stolpe: string; tag: number }
export class Dynen {
  readonly tag: [number, number] = [0, 0];
  /** Sekunder sedan benet kom upp, eller 0. */
  klar = 0;
  /** Pekar skuggan på den just nu? */
  pekar = false;
  private vila = [0, 0];

  constructor(private v: Varld, private bygg: Byggare, readonly d: Dynplan, private sol: Solen) {
    if (v.ben.has(0)) this.klar = 9;
  }
  steg() {
    const fore = this.pekar, q = this.sol.d.stolpar.find((s) => s.id === this.d.stolpe)!, [, , x, z] = this.sol.skuggan(q);
    this.vila = this.vila.map((t) => t - DT);
    if (this.klar) this.klar += DT;
    this.pekar = !this.klar && this.sol.mork < 0.5 && Math.hypot(x - this.d.x, z - this.d.z) < 0.9;
    if (this.pekar && !fore) this.bygg.hand('oken:pekar', this.d.x, 0.5, this.d.z);
  }
  handling(h: HundLage, i: 0 | 1): Extract<Handling, { typ: 'egen' }> | null {
    return !this.klar && this.pekar && this.tag[i] < this.d.tag && h.y < 0.9 && Math.hypot(h.x - this.d.x, h.z - this.d.z) < this.d.r + this.v.typer[i].kropp.radie + 0.6 ? { typ: 'egen', id: 'dynen' } : null;
  }
  gor(h: HundLage, i: 0 | 1) {
    if (this.vila[i] > 0) return;
    const dx = this.d.x - h.x, dz = this.d.z - h.z, l = Math.hypot(dx, dz) || 1;
    this.vila[i] = INST.handling.gravTid;
    h.antalGrav++;
    h.vinkel = Math.atan2(dx, dz);
    this.tag[i]++;
    this.bygg.hand('oken:graver', h.x + (dx / l) * 0.7, h.y + 0.2, h.z + (dz / l) * 0.7, i);
    if (this.tag.some((n) => n < this.d.tag)) return;
    this.klar = DT;
    this.bygg.hand('fynd', this.d.x, 0.6, this.d.z, i);
  }
}
