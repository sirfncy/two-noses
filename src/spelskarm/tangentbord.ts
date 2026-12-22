import type { HundNr } from '../regler/platser';
import type { Styrning } from '../regler/styrning';

// Reserven som alltid fungerar: upp, ner, vänster, höger, hopp, förmåga.
const TANGENTER = [
  ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'KeyE'],
  ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'ShiftRight'],
];
const ALLA = new Set(TANGENTER.flat());

export class Tangentbord {
  private nere = new Set<string>();
  /** Hundar som någon har styrt med tangenterna. */
  readonly anvands = [false, false];
  private senast = [0, 0];
  private tryck = [{ hopp: 0, formaga: 0 }, { hopp: 0, formaga: 0 }];

  constructor() {
    addEventListener('keydown', (e) => {
      if (!ALLA.has(e.code) || e.metaKey || e.ctrlKey || e.altKey) return;
      // En knapp som har fokus ska fortfarande gå att trycka på med Enter och mellanslag.
      if ((e.code === 'Enter' || e.code === 'Space') && e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      if (e.repeat) return;
      this.nere.add(e.code);
      TANGENTER.forEach((t, i) => {
        if (t.includes(e.code)) (this.anvands[i] = true), (this.senast[i] = performance.now());
        if (e.code === t[4]) this.tryck[i].hopp++;
        if (e.code === t[5]) this.tryck[i].formaga++;
      });
    });
    addEventListener('keyup', (e) => this.nere.delete(e.code));
    addEventListener('blur', () => this.nere.clear());
  }

  /** Sekunder sedan någon styrde hunden. */
  vila(hund: HundNr) {
    if (TANGENTER[hund].some((k) => this.nere.has(k))) this.senast[hund] = performance.now();
    return (performance.now() - this.senast[hund]) / 1000;
  }

  /** Knappar som bara hoppade över öppningen gör ingen till spelare. */
  glom() {
    this.anvands.fill(false);
    this.tryck = [{ hopp: 0, formaga: 0 }, { hopp: 0, formaga: 0 }];
  }

  las(hund: HundNr): Styrning {
    const [upp, ner, v, h, , f] = TANGENTER[hund].map((k) => (this.nere.has(k) ? 1 : 0));
    const s = { x: h - v, z: ner - upp, ...this.tryck[hund], hallerFormaga: f === 1 };
    this.tryck[hund] = { hopp: 0, formaga: 0 };
    return s;
  }
}
