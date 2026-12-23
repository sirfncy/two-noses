import { INST } from '../installningar';
import type { Block } from './bana';
import { klam, type P3, type Skuttare } from './fjallvagar';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.propp;
/** En propp av is i mynningen på tunneln, med repet frusen fast i. Den stora drar i repet, och varje skall spräcker isen lite till, tills proppen flyger ut. */
export interface Propp {
  id: string;
  kropp: Block;
  /** Mitten på proppen och änden av repet som den stora håller i. */
  mitt: P3;
  anda: P3;
  /** Så många skall behövs medan vännen drar. */
  slag: number;
  /** Där de landar när proppen släpper: den stora och den lilla. */
  hogar: [P3, P3];
}

export class Isproppen {
  /** Hur spänt repet är, från 0 till 1. */
  spant = 0;
  /** Hur många sprickor den har fått. */
  slag = 0;
  /** Sekunder sedan den flög ut, eller 0. */
  ut = 0;
  /** Skakningen efter ett skall, från 1 ner till 0. */
  skak = 0;
  private kropp: Kroppen;
  constructor(private v: Varld, private bygg: Byggare, readonly d: Propp, private skutt: Skuttare) {
    this.kropp = bygg.block(d.kropp);
    if (!bygg.lost(d.id)) return;
    this.ut = 99;
    this.kropp.form.setEnabled(false);
  }
  grepp() {
    const h = this.v.hundar[this.v.med('klibb')];
    return this.ut || Math.abs(h.y - this.d.anda[1]) > 1.2 ? [] : [{ id: this.d.id, x: this.d.anda[0], z: this.d.anda[2], r: -1.3 }];
  }
  skall(h: HundLage, i: 0 | 1) {
    const [x, y, z] = this.d.mitt;
    if (this.ut || Math.hypot(h.x - x, h.z - z) > INST.forma.radie + 0.5 || Math.abs(h.y - y) > 4) return;
    // Utan vännen i repet darrar den bara.
    this.skak = this.spant > 0.55 ? 1 : 0.35;
    if (this.spant <= 0.55) return this.bygg.hand('fjall:darrar', x, y, z, i);
    this.slag++;
    this.bygg.framsteg();
    this.bygg.hand('fjall:spricker', x, y, z, i, this.slag);
    if (this.slag < this.d.slag) return;
    this.ut = DT;
    this.kropp.form.setEnabled(false);
    this.bygg.hand('fjall:propp', x, y, z, i);
    // Repet släpper, och båda far iväg ut i snön.
    const stor = this.v.med('klibb');
    this.v.hundar.forEach((q, n) => {
      const nr = n === stor ? 0 : 1;
      if (nr && Math.hypot(q.x - x, q.z - z) > 4.5) return;
      this.skutt.ivag(q, n as 0 | 1, this.d.hogar[nr], nr ? 0.7 : 0.85, nr ? 1.1 : 1.5, 1, () => this.bygg.hand('fjall:landar', q.x, q.y, q.z, n));
    });
  }
  steg(styr: readonly [Styrning, Styrning]) {
    if (this.ut) return void (this.ut += DT);
    const stor = this.v.med('klibb'), haller = this.v.hundar[stor].fast === this.d.id, mal = haller ? 0.65 + 0.35 * klam(styr[stor].z, 0, 1) : 0;
    if (haller && this.spant === 0) this.bygg.hand('fjall:spant', ...this.d.anda, stor);
    this.spant += klam(mal - this.spant, -4 * DT, N.spann * DT);
    this.skak = Math.max(0, this.skak - DT * 2.2);
  }
  /** Datorns hund drar bakåt medan den håller. */
  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    return this.v.hundar[i].fast === this.d.id && s.hallerFormaga ? { ...s, x: 0, z: 1 } : null;
  }
  losta() {
    return this.ut ? [this.d.id] : [];
  }
}
