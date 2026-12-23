import { INST } from '../installningar';
import type { H2 } from './simning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, P = INST.hav.pussel;
const mjuk = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };

/** Platsen för roddbåten: mitten, och hur långt ut mot ändarna hundarna ska stå. */
export interface Batplan { x: number; z: number; ut: number }

/**
 * Roddbåten som ligger upp och ner i öppningen och håller fast ett nät. Hundarna pustar in bubblor under var sin ände: den lilla till vänster och den stora till höger.
 * Fylls bara den ena änden tippar båten, och luften rinner ut. Är den full i båda ändarna flyter den upp till ytan och tar nätet med sig.
 */
export class Roddbat {
  /** Luften under varje ände, 0 till 1, och sekunder sedan den fick en pust. */
  readonly luft: [number, number] = [0, 0];
  readonly pust: [number, number] = [9, 9];
  /** Rinner det ut luft i den änden? */
  readonly rinner: [boolean, boolean] = [false, false];
  /** Hur mycket den lutar, i radianer: plus är vänster ände uppåt. */
  lutning = 0;
  private fart = 0;
  /** Sekunder sedan den lossnade, och hur högt den har stigit. */
  tid = -1;
  y = 0;
  private kropp: Kroppen;

  constructor(readonly p: Batplan, private v: Varld, private bygg: Byggare) {
    this.kropp = bygg.block({ x: p.x, topp: 9, z: p.z, b: 7.4, h: 9.5, d: 1.2, typ: 'port' });
    if (!bygg.lost('baten')) return;
    this.luft.fill(1);
    this.tid = 99;
    this.y = 99;
    this.kropp.form.setEnabled(false);
  }
  /** Den har flutit upp. */
  get loss() {
    return this.tid >= 0;
  }
  /** Är öppningen fri? */
  get fri() {
    return this.y > P.batFri;
  }
  /** Vilken ände som är hundens: 0 är vänster. */
  ande(i: H2) {
    return this.v.typer[i].formaga === 'skall' ? 0 : 1;
  }
  /** Här ska hunden stå. */
  plats(i: H2): [number, number] {
    return [this.p.x + (this.ande(i) ? 1 : -1) * this.p.ut, this.p.z + 1.7];
  }
  kan(h: HundLage, i: H2) {
    const [x, z] = this.plats(i);
    return !this.loss && Math.hypot(h.x - x, h.z - z) < 1.7 && h.y < 1.6;
  }
  pusta(h: HundLage, i: H2) {
    const n = this.ande(i);
    if (this.pust[n] < P.batVila) return;
    this.pust[n] = 0;
    this.luft[n] = Math.min(1, this.luft[n] + 1 / P.batPustar);
    this.bygg.hand('hav:pust', h.x, h.y + 1, h.z, i);
    this.bygg.framsteg();
  }

  steg() {
    const { luft, pust } = this;
    if (this.tid > 20) return;
    for (const n of [0, 1] as const) {
      pust[n] += DT;
      // Den ena änden kan aldrig hålla mycket mer luft än den andra: då tippar båten och det bubblar ut.
      const mest = luft[n ? 0 : 1] + P.batSkillnad;
      this.rinner[n] = !this.loss && luft[n] > mest + 0.001 && pust[n] > 0.35;
      if (this.rinner[n]) luft[n] = Math.max(mest, luft[n] - P.batRinner * DT);
    }
    // Den gungar på sin luft.
    const mal = (luft[0] - luft[1]) * 0.2 * (this.loss ? Math.max(0, 1 - this.tid) : 1);
    this.fart += ((mal - this.lutning) * 26 - this.fart * 3.4) * DT;
    this.lutning += this.fart * DT;
    if (!this.loss) {
      if (luft[0] < 1 || luft[1] < 1 || Math.min(...pust) < 0.35) return;
      this.tid = 0;
      this.fart += 0.5;
      this.bygg.hand('hav:bat', this.p.x, 2, this.p.z);
      this.bygg.framsteg();
      return;
    }
    // Först rycker den i nätet, sedan släpper det och båten far upp.
    this.tid += DT;
    const fore = this.fri, t = Math.max(0, this.tid - 0.7);
    this.y = 0.35 * mjuk(this.tid / 0.6) + t * t * 1.7;
    if (fore || !this.fri) return;
    this.kropp.form.setEnabled(false);
    this.bygg.hand('hav:fri', this.p.x, 1.5, this.p.z);
  }
}
