import { Revet, type Havsplan } from './revet';
import { Simhund } from './simhund';
import { Simning, type H2 } from './simning';
import type { Styrning } from './styrning';
import type { Byggare, Egna, Tillagg } from './tillagg';
import type { HundLage, Varld } from './varld';

/** Reglerna i kapitel 4: hundarna simmar ihop i en luftslang (`simning.ts`) och löser pusslen på revet (`revet.ts`). */
export class Havet implements Tillagg {
  readonly simning: Simning;
  readonly revet: Revet;
  private hundar: [Simhund, Simhund];
  constructor(readonly v: Varld, readonly bygg: Byggare, readonly plan: Havsplan) {
    this.simning = new Simning(v, bygg);
    this.revet = new Revet(plan, v, bygg, this.simning);
    this.hundar = [new Simhund(this, 0), new Simhund(this, 1)];
  }
  styr(h: HundLage, i: H2, s: Styrning) {
    return this.simning.styr(h, i, s);
  }
  steg() {
    this.simning.steg();
    this.revet.steg();
  }
  formaga(h: HundLage, _i: H2, vad: 'skall' | 'klibb') {
    if (vad === 'skall') this.revet.skall(h);
  }
  grepp() {
    return this.revet.grepp();
  }
  losta() {
    return this.revet.losta();
  }
  kompis(i: H2, s: Styrning, ledare: boolean, tarExtra: boolean): Styrning | null {
    return this.hundar[i].las(s, ledare, tarExtra);
  }
  /** Runda saker att simma runt: x, z, radie och höjd. */
  runt3(): [number, number, number, number][] {
    return this.revet.runt();
  }
}
/** Havets regler i en värld, om den har några. */
export const havet = (v: Varld): Havet | null => (v.egna instanceof Havet ? v.egna : null);
/** Kopplar in reglerna i en bana. */
export const havsregler = (plan: Havsplan): Egna => ({
  skapa: (v, bygg) => new Havet(v, bygg, plan),
  pussel: [
    ...(plan.propp ? [{ id: 'proppen', z: plan.propp.z }] : []), ...(plan.ankare ? [{ id: 'ankaret', z: plan.ankare.z }] : []),
    ...plan.snackor.map((q) => ({ id: q.id, z: q.z })), ...(plan.spel ? [{ id: 'spelet', z: plan.spel.z }] : []),
  ],
});
