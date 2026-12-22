import { Simning, type H2 } from './simning';
import type { Styrning } from './styrning';
import type { Byggare, Egna, Tillagg } from './tillagg';
import type { HundLage, Varld } from './varld';

/** Reglerna i kapitel 4: hundarna simmar ihop. */
export class Havet implements Tillagg {
  readonly simning: Simning;
  constructor(readonly v: Varld, readonly bygg: Byggare) {
    this.simning = new Simning(v, bygg);
  }
  styr(h: HundLage, i: H2, s: Styrning) {
    return this.simning.styr(h, i, s);
  }
  steg() {
    this.simning.steg();
  }
}
/** Havets regler i en värld, om den har några. */
export const havet = (v: Varld): Havet | null => (v.egna instanceof Havet ? v.egna : null);
export const HAVET: Egna = { skapa: (v, bygg) => new Havet(v, bygg), pussel: [] };
