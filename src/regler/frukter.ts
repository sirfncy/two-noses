import { INST } from '../installningar';
import type { Kraft } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Frukter som ger en kraft en stund. Hunden äter genom att springa in i dem, och så växer de ut igen.
 * Hallonet ger dubbelt så höga hopp, moroten dubbel fart, och roven gör hunden jättestor, så att även den lilla orkar som en stor. Lysbäret gör hunden lätt som ett frö, se `lysbaren.ts`.
 */
export type Fruktsort = 'hallon' | 'morot' | 'rova' | 'lysbar';
export interface Frukt { x: number; z: number; y?: number; sort: Fruktsort }

const F = INST.frukt;
export const KRAFTER: Record<Fruktsort, Kraft> = { hallon: { hopp: F.hopp }, morot: { fart: F.fart }, rova: { skala: F.skala, hopp: F.jattehopp, storlek: 'stor' }, lysbar: { fart: F.lattfart, hopp: F.latthopp } };

export class Frukterna {
  /** Hur moget var och en är: 1 är färdig att äta, och 0 är nyss uppäten. */
  readonly mogen: number[];
  /** Kraften varje hund har just nu, och så många sekunder den räcker. */
  readonly har: [{ sort: Fruktsort; kvar: number } | null, { sort: Fruktsort; kvar: number } | null] = [null, null];
  constructor(private v: Varld, readonly lista: Frukt[], private hand: (typ: 'mumsar' | 'kraftslut', x: number, y: number, z: number, hund: number, nr: number) => void) {
    this.mogen = lista.map(() => 1);
  }
  kraft = (i: 0 | 1): Kraft | null => { const q = this.har[i]; return q && KRAFTER[q.sort]; };
  /** Körs i varje steg, innan hundarna flyttas. */
  steg() {
    this.v.hundar.forEach((h, i) => this.hunden(h, i as 0 | 1));
    this.mogen.forEach((m, n) => { if (m < 1) this.mogen[n] = Math.min(1, m + INST.steg / F.vaxer); });
  }
  private hunden(h: HundLage, i: 0 | 1) {
    const q = this.har[i];
    // Den som åker med något eller ligger i en bubbla blir sig själv igen.
    if (q && ((q.kvar -= INST.steg) <= 0 || h.ombord || h.bubbla)) {
      this.har[i] = null;
      this.hand('kraftslut', h.x, h.y, h.z, i, this.lista.findIndex((f) => f.sort === q.sort));
    }
    if (h.ombord || h.bubbla) return;
    const n = this.lista.findIndex((f, n) => this.mogen[n] >= 1 && Math.hypot(h.x - f.x, h.z - f.z) < F.nara && Math.abs(h.y - (f.y ?? 0)) < 1);
    if (n < 0) return;
    this.mogen[n] = 0;
    this.har[i] = { sort: this.lista[n].sort, kvar: F.tid };
    this.hand('mumsar', h.x, h.y, h.z, i, n);
  }
}
