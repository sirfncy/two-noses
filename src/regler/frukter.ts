import { INST } from '../installningar';
import type { Kraft } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Frukter och godis som ger en kraft en stund. Hunden äter genom att springa in i dem, och så växer de ut igen.
 * Roven gör hunden jättestor, så att även den lilla orkar som en stor. Lysbäret i bokskogen gör hunden lätt som ett frö, se `lysbaren.ts`. I Godisfabriken gör jättekolan samma sak, tuggummit ger dubbelt så höga hopp och krympkolan gör hunden så liten att även den stora får plats i ett hål.
 */
export type Fruktsort = 'rova' | 'tuggummi' | 'jattekola' | 'krympkola' | 'lysbar';
export interface Frukt { x: number; z: number; y?: number; sort: Fruktsort; /** Bara den lilla eller bara den stora äter den. Den har hundens färg. */ vem?: 'liten' | 'stor' }

const F = INST.frukt;
export const KRAFTER: Record<Fruktsort, Kraft> = { lysbar: { fart: F.lattfart, hopp: F.latthopp }, tuggummi: { hopp: F.hopp }, rova: { skala: F.skala, hopp: F.jattehopp, storlek: 'stor' }, jattekola: { skala: F.skala, hopp: F.jattehopp, storlek: 'stor' }, krympkola: { skala: F.krymp, storlek: 'liten' } };

export class Frukterna {
  /** Hur moget var och en är: 1 är färdig att äta, och 0 är nyss uppäten. */
  readonly mogen: number[];
  /** Kraften varje hund har just nu, numret på det den åt och så många sekunder den räcker. */
  readonly har: [{ sort: Fruktsort; nr?: number; kvar: number } | null, { sort: Fruktsort; nr?: number; kvar: number } | null] = [null, null];
  /** Hur stor varje hund är utan någon kraft. */
  private readonly storlek: ('liten' | 'stor')[];
  constructor(private v: Varld, readonly lista: Frukt[], private hand: (typ: 'mumsar' | 'kraftslut', x: number, y: number, z: number, hund: number, nr: number) => void) {
    this.mogen = lista.map(() => 1);
    this.storlek = v.typer.map((t) => t.storlek);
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
      this.hand('kraftslut', h.x, h.y, h.z, i, q.nr ?? -1);
    }
    if (h.ombord || h.bubbla) return;
    const n = this.lista.findIndex((f, n) => this.mogen[n] >= 1 && (!f.vem || f.vem === this.storlek[i]) && Math.hypot(h.x - f.x, h.z - f.z) < F.nara && Math.abs(h.y - (f.y ?? 0)) < 1);
    if (n < 0) return;
    this.mogen[n] = 0;
    this.har[i] = { sort: this.lista[n].sort, nr: n, kvar: F.tid };
    this.hand('mumsar', h.x, h.y, h.z, i, n);
  }
}
