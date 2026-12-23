import { HUNDAR } from '../karaktarer';
import type { HundNr } from '../regler/platser';
import { STILLA, type Styrning } from '../regler/styrning';

/** Tangenterna styr bara den stora hunden. Den lilla sköts av datorn eller av en telefon. */
export const TANGENTHUND = HUNDAR.findIndex((k) => k.storlek === 'stor') as HundNr;
// Upp, ner, vänster, höger, hopp, handling.
const TANGENTER = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyE'];

export class Tangentbord {
  private nere = new Set<string>();
  /** Någon har styrt med tangenterna. */
  anvands = false;
  private senast = 0;
  private tryck = { hopp: 0, formaga: 0 };

  constructor() {
    addEventListener('keydown', (e) => {
      if (!TANGENTER.includes(e.code) || e.metaKey || e.ctrlKey || e.altKey) return;
      // En knapp som har fokus ska fortfarande gå att trycka på med mellanslag.
      if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      if (e.repeat) return;
      this.nere.add(e.code);
      this.anvands = true;
      this.senast = performance.now();
      if (e.code === 'Space') this.tryck.hopp++;
      if (e.code === 'KeyE') this.tryck.formaga++;
    });
    addEventListener('keyup', (e) => this.nere.delete(e.code));
    addEventListener('blur', () => this.nere.clear());
  }

  /** Sekunder sedan någon styrde hunden. */
  vila() {
    if (this.nere.size) this.senast = performance.now();
    return (performance.now() - this.senast) / 1000;
  }

  /** Knappar som bara hoppade över öppningen gör ingen till spelare. */
  glom() {
    this.anvands = false;
    this.tryck = { hopp: 0, formaga: 0 };
  }

  las(hund: HundNr): Styrning {
    if (hund !== TANGENTHUND) return STILLA;
    const [upp, ner, v, h, hopp, f] = TANGENTER.map((k) => (this.nere.has(k) ? 1 : 0));
    const s = { x: h - v, z: ner - upp, ...this.tryck, hallerFormaga: f === 1, hallerHopp: hopp === 1 };
    this.tryck = { hopp: 0, formaga: 0 };
    return s;
  }
}
