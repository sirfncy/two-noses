import { INST } from '../installningar';
import type { Styrning } from './styrning';

const T = INST.tryck, DT = INST.steg;

/**
 * Den som trycker om och om igen på handlingsknappen menar att hålla den inne. Så länge trycken kommer tätt räknas den som nere, och trycken räknas som vanligt.
 * Den som aldrig slutar trycka får då och då en kort paus när trycken gäller som de är, annars skulle den aldrig släppa det den håller i.
 * Tiden mäts från tryck till tryck. Den som spelar i takt, som på ormens sträng, håller länge och släpper kort, och det är inte att hamra.
 */
export class Tummen {
  private antal = 0;
  private sedan = 99;
  private nere = false;
  /** Sekunder som den har hamrat i sträck. */
  private lange = 0;
  private nr = 0;

  /** Anropas en gång per steg med det som spelaren gör, och svarar med det som reglerna ska läsa. */
  las(s: Styrning): Styrning {
    this.sedan += DT;
    if (s.hallerFormaga && !this.nere) (this.antal = this.sedan < T.glapp ? this.antal + 1 : 1), (this.sedan = 0);
    this.nere = s.hallerFormaga;
    const langst = T.langst[this.nr % T.langst.length];
    this.lange = this.hamrar ? this.lange + DT : 0;
    if (this.lange > langst + T.paus) (this.lange = 0), this.nr++;
    return !s.hallerFormaga && this.hamrar && this.lange < langst ? { ...s, hallerFormaga: true } : s;
  }
  get hamrar() {
    return this.antal >= T.antal && this.sedan < T.glapp;
  }
}
