import { INST } from '../installningar';
import type { Styrning } from './styrning';

const T = INST.tryck, DT = INST.steg;

/**
 * Den som trycker om och om igen på handlingsknappen menar att hålla den inne. Så länge trycken kommer tätt räknas den som nere, och trycken räknas som vanligt.
 * Tiden mäts från tryck till tryck. Den som spelar i takt, som på ormens sträng, håller länge och släpper kort, och det är inte att hamra.
 */
export class Tummen {
  private antal = 0;
  private sedan = 99;
  private nere = false;

  /** Anropas en gång per steg med det som spelaren gör, och svarar med det som reglerna ska läsa. */
  las(s: Styrning): Styrning {
    this.sedan += DT;
    if (s.hallerFormaga && !this.nere) (this.antal = this.sedan < T.glapp ? this.antal + 1 : 1), (this.sedan = 0);
    this.nere = s.hallerFormaga;
    return !s.hallerFormaga && this.hamrar ? { ...s, hallerFormaga: true } : s;
  }
  get hamrar() {
    return this.antal >= T.antal && this.sedan < T.glapp;
  }
}
