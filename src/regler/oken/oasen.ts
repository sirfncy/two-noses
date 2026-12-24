import { INST } from '../../installningar';
import type { Byggare } from '../tillagg';
import type { Handling, HundLage, Varld } from '../varld';

const DT = INST.steg;

/** Hyssen i oasen: ståndet med hattar, kamelen som vill bli kliad och hägringen av en vattenskål. */
export interface Oasplan {
  stand: [x: number, z: number];
  kamel: [x: number, z: number];
  /** Hägringen visar sig på de här platserna i tur och ordning. På den sista ligger det något på riktigt. */
  hagring: [x: number, z: number][];
}
/** Vad en hund har på huvudet: inget, en fez i någon av tre färger eller en blomkrans. */
export const HATTAR = 3, KRANS = 9;

export class Oasen {
  readonly hatt: [number, number] = [0, 0];
  /** Sekunder sedan var och en bytte hatt, och sedan kamelen rapade. */
  readonly bytte: [number, number] = [99, 99];
  rap = 99;
  /** Hur mycket kamelen har blivit kliad, och sekunder sedan sist. */
  kliad = 0;
  kliar = 99;
  /** Platsen hägringen är på, och hur länge den har varit där. */
  plats = 0;
  synts = 9;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Oasplan) {
    bygg.rund(d.stand[0], 1.1, d.stand[1], 1.1, 1.4, true);
  }
  /** `kliar` säger om kamelen ligger still och vill bli kliad. */
  handling(h: HundLage, kliar: boolean): Extract<Handling, { typ: 'egen' }> | null {
    const [x, z] = this.d.stand, [kx, kz] = this.d.kamel;
    if (h.y > 1.6) return null;
    if (Math.hypot(h.x - x, h.z - z) < 2.5) return { typ: 'egen', id: 'hatt' };
    return kliar && Math.hypot(h.x - kx, h.z - kz) < 2.1 ? { typ: 'egen', id: 'klia' } : null;
  }
  gor(h: HundLage, i: 0 | 1, id: string) {
    if (id === 'hatt') {
      this.hatt[i] = this.hatt[i] >= HATTAR ? 0 : this.hatt[i] + 1;
      this.bytte[i] = 0;
      this.bygg.hand('oken:hatt', h.x, h.y + 1, h.z, i, this.hatt[i]);
      return;
    }
    h.antalGrav++;
    h.vinkel = Math.atan2(this.d.kamel[0] - h.x, this.d.kamel[1] - h.z);
    this.kliar = 0;
    this.kliad++;
    this.bygg.hand('oken:kliar', this.d.kamel[0], 1, this.d.kamel[1], i);
    if (this.kliad % 3) return;
    this.rap = 0;
    this.bygg.hand('oken:rapar', this.d.kamel[0], 1.6, this.d.kamel[1], i);
  }
  /** Har hägringen visat vad den gömde? */
  get funnen() {
    return this.plats >= this.d.hagring.length - 1;
  }
  steg() {
    this.rap += DT;
    this.kliar += DT;
    this.synts += DT;
    this.bytte[0] += DT;
    this.bytte[1] += DT;
    if (this.funnen || this.synts < 0.9) return;
    const [x, z] = this.d.hagring[this.plats], i = this.v.hundar.findIndex((h) => Math.hypot(h.x - x, h.z - z) < 3.3);
    if (i < 0) return;
    this.plats++;
    this.synts = 0;
    this.bygg.hand('oken:hagring', x, 0.5, z, i, this.plats);
  }
  runt(): [number, number, number][] {
    return [[...this.d.stand, 1.1]];
  }
}
