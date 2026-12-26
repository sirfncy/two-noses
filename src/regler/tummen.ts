import { INST } from '../installningar';
import type { Styrning } from './styrning';

const T = INST.tryck, DT = INST.steg;

/** Den som trycker om och om igen på handlingsknappen menar att hålla den inne. Så länge trycken kommer tätt räknas den som nere, och trycken räknas som vanligt. */
export class Tummen {
  private antal = 0;
  private uppe = 99;
  private nere = false;

  /** Anropas en gång per steg med det som spelaren gör, och svarar med det som reglerna ska läsa. */
  las(s: Styrning): Styrning {
    if (s.hallerFormaga && !this.nere) this.antal = this.uppe < T.glapp ? this.antal + 1 : 1;
    this.nere = s.hallerFormaga;
    this.uppe = this.nere ? 0 : this.uppe + DT;
    return !s.hallerFormaga && this.hamrar ? { ...s, hallerFormaga: true } : s;
  }
  get hamrar() {
    return this.antal >= T.antal && this.uppe < T.glapp;
  }
}
