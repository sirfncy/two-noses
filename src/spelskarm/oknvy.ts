import { iOknen } from '../regler/oknen';
import type { Kapitelvy } from './kapitelvy';
import type { Del, Scen } from './oken/del';
import { marken } from './oken/mark';
import { himlen, kameran, ljuset } from './oken/stamning';

/** Kapitel 8 i bild och ljud: soluret, oasen, pyramiden och den flygande mattan. Delarna ligger i `src/spelskarm/oken/`. */
let delar: Del[] = [];

export const oknvy: Kapitelvy = {
  egenLuft: true,
  bygg(vy, _bana, pensel) {
    const s: Scen = { vy, pensel, o: iOknen(vy.v), liten: vy.v.med('skall') as 0 | 1, stor: vy.v.med('klibb') as 0 | 1 };
    himlen(vy);
    marken(vy);
    delar = [];
    void s;
  },
  // Allt ritas av kapitlets egna filer. Blocken är bara kroppar.
  block: () => true,
  handelse(vy, h) {
    delar.forEach((d) => d.handelse?.(vy, h));
  },
  kamera: kameran,
  rita(vy, bild, t, dt) {
    ljuset(vy, bild, dt);
    delar.forEach((d) => d.rita?.(bild, t, dt));
  },
};
