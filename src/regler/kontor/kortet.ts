import { INST } from '../../installningar';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, DT, type Del, type I, type Rum, type Glid } from './grund';
import { KORTPLATS, type Musen } from './musen';

/** Läsaren och knappen står på var sin sida av spärrarna. */
export const LASARE = { x: -3.7, z: -42.2 } as const, KNAPP = { x: 3.7, z: -42.2 } as const, SPARR = { z: -44, bredd: 5 } as const;
const NARA = 1.35;

/** Mattes passerkort. När musen har bytt det mot osten tar den lilla det, håller upp det mot läsaren, och medan det lyser trycker den stora på knappen. Då går spärrarna upp för gott. */
export class Passerkortet implements Del {
  /** Vem som bär kortet, eller −1. Det hänger kvar runt halsen hela kapitlet. */
  bar: -1 | I = -1;
  uppe = false;
  /** Hur långt ljuset har runnit i golvet, från läsaren till knappen. */
  ljus = 0;
  /** Så länge knappen lyser efter ett tryck, i sekunder. */
  tryckt = 0;
  oppen: boolean;
  /** Hur öppna grindarna är, från 0 till 1. */
  glipa: number;
  private grind;

  constructor(private r: Rum, private mus: Musen) {
    this.oppen = r.bygg.lost('sparrarna');
    this.glipa = +this.oppen;
    if (this.oppen) this.bar = r.liten;
    this.grind = r.bygg.block({ x: 0, topp: 5, z: SPARR.z, b: SPARR.bredd, h: 5.5, d: 0.5, typ: 'osynlig' });
    this.grind.form.setEnabled(!this.oppen);
  }
  private vid(h: HundLage, i: I): '' | 'kortet' | 'lasaren' | 'knappen' {
    if (this.oppen) return '';
    if (i === this.r.stor) return avst(h, KNAPP.x, KNAPP.z) < NARA + 0.2 ? 'knappen' : '';
    if (this.bar < 0) return this.mus.del === 4 && avst(h, ...KORTPLATS) < 1.15 ? 'kortet' : '';
    return avst(h, LASARE.x, LASARE.z) < NARA ? 'lasaren' : '';
  }
  handling(h: HundLage, i: I) {
    const id = this.vid(h, i);
    // Kortet tar han i munnen.
    return !id ? null : id === 'kortet' ? { typ: 'egen' as const, id, bett: { x: KORTPLATS[0], z: KORTPLATS[1], y: 0.35 } } : { typ: 'egen' as const, id };
  }
  gor(h: HundLage, i: I, id: string) {
    if (id === 'kortet' && this.bar < 0) {
      this.bar = i;
      this.mus.taget();
      this.r.bygg.hand('kontor:kort', h.x, 0.6, h.z, i);
      this.r.bygg.framsteg();
    }
    if (id === 'knappen') {
      this.tryckt = INST.samtidigt;
      this.r.bygg.hand('kontor:knapp', KNAPP.x, 1, KNAPP.z, i, +this.uppe);
    }
  }
  steg(styr: readonly [Styrning, Styrning]) {
    const { v, bygg, liten } = this.r, forr = this.uppe;
    this.uppe = this.vid(v.hundar[liten], liten) === 'lasaren' && styr[liten].hallerFormaga;
    if (this.uppe && !forr) bygg.hand('kontor:pip', LASARE.x, 1.2, LASARE.z, liten);
    this.ljus = this.oppen ? 1 : Math.max(0, Math.min(1, this.ljus + (this.uppe ? DT / INST.kontor.kort.ljus : -DT / INST.kontor.kort.slocknar)));
    if (this.uppe && this.ljus >= 1 && this.tryckt > 0 && !this.oppen) {
      this.oppen = true;
      this.uppe = false;
      this.grind.form.setEnabled(false);
      bygg.hand('kontor:sparr', 0, 1, SPARR.z);
      bygg.framsteg();
    }
    this.tryckt = Math.max(0, this.tryckt - DT);
    if (this.oppen) this.glipa = Math.min(1, this.glipa + DT / 0.7);
  }
  glider(): Glid[] { return [[this, ['glipa']]]; }
  losta() { return this.oppen ? ['sparrarna'] : []; }

  mal(i: I) {
    if (this.mus.del < 4) return this.mus.mal(i);
    if (i === this.r.stor) return { x: KNAPP.x, z: KNAPP.z + 0.9, nara: 0.4, gor: this.ljus >= 1 ? ('skall' as const) : undefined };
    if (this.bar < 0) return { x: KORTPLATS[0] + 0.3, z: KORTPLATS[1] + 0.3, nara: 0.4, gor: 'skall' as const };
    return { x: LASARE.x, z: LASARE.z + 0.9, nara: 0.4, gor: 'hall' as const };
  }
}
