import { INST } from '../installningar';
import type { Block } from './bana';
import { klam, mjuk, vand, type P3, type Skuttare } from './fjallvagar';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.propp;
/**
 * En propp av is i mynningen på tunneln, med repet fruset fast i. Den stora drar i repet, så att proppen lyfter och det blir en glipa i nederkanten.
 * Där får bara den lilla plats. Den kryper in och skäller loss isen inifrån, tills proppen flyger ut som en kork. Släpper den stora repet sluts glipan, och den lilla skjuts mjukt ut igen.
 */
export interface Propp {
  id: string;
  /** Det som fyller mynningen, och buken som sticker ut framför den. */
  kropp: Block;
  buk: Block[];
  /** Mitten på proppen och änden av repet som den stora håller i. */
  mitt: P3;
  anda: P3;
  /** Så många tryck behövs medan vännen drar. */
  slag: number;
  /** Glipan: där den lilla ställer sig, var den är när den har krupit in och åt vilket håll den tittar. */
  glipa: { fore: P3; inne: P3; vinkel: number };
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
  /** Sekunder sedan den lilla kröp in i glipan, eller 0. */
  inne = 0;
  private fran: P3 = [0, 0, 0];
  private vila = 0;
  private kroppar: Kroppen[];
  constructor(private v: Varld, private bygg: Byggare, readonly d: Propp, private skutt: Skuttare) {
    this.kroppar = [d.kropp, ...d.buk].map((q) => bygg.block(q));
    if (!bygg.lost(d.id)) return;
    this.ut = 99;
    this.oppna();
  }
  private oppna() {
    for (const q of this.kroppar) q.form.setEnabled(false);
  }
  /** Så stor glipan är under kanten, från 0 till 1. */
  get glipa() {
    return this.ut ? 0 : klam((this.spant - 0.3) / (N.glipa - 0.3), 0, 1);
  }
  grepp() {
    const h = this.v.hundar[this.v.med('klibb')];
    return this.ut || Math.abs(h.y - this.d.anda[1]) > 1.2 ? [] : [{ id: this.d.id, x: this.d.anda[0], z: this.d.anda[2], r: -1.3 }];
  }
  /** Ett skall utifrån får den bara att darra. */
  skall(h: HundLage, i: 0 | 1) {
    const [x, y, z] = this.d.mitt;
    if (this.ut || Math.hypot(h.x - x, h.z - z) > INST.forma.radie + 0.5 || Math.abs(h.y - y) > 4) return;
    this.skak = Math.max(this.skak, 0.35);
    this.bygg.hand('fjall:darrar', x, y, z, i);
  }
  /** Går det att krypa in i glipan, eller är den lilla redan där? */
  vid(h: HundLage, i: 0 | 1) {
    const [x, y, z] = this.d.glipa.fore;
    return !this.ut && i === this.v.med('skall') && (this.inne > 0 || (this.spant >= N.glipa && h.paMarken && Math.abs(h.y - y) < 0.5 && Math.hypot(h.x - x, h.z - z) < N.nar));
  }
  /** Den första sprickan kommer i samma stund som den kryper in, och sedan en för varje skall. */
  grav(h: HundLage, i: 0 | 1) {
    if (this.vila > 0) return;
    const [x, y, z] = this.d.mitt;
    this.vila = INST.handling.gravTid;
    if (!this.inne) {
      this.inne = DT;
      this.fran = [h.x, h.y, h.z];
      h.ombord = this.d.id;
      h.fast = '';
      h.antalGrav++;
      this.bygg.hand('fjall:kryper', h.x, h.y, h.z, i);
    }
    this.skak = 1;
    this.slag++;
    this.bygg.framsteg();
    this.bygg.hand('fjall:spricker', x, y, z, i, this.slag);
    if (this.slag < this.d.slag) return;
    this.ut = DT;
    this.inne = 0;
    this.oppna();
    this.bygg.hand('fjall:propp', x, y, z, i);
    // Repet släpper, och båda far iväg ut i snön.
    const stor = this.v.med('klibb');
    h.ombord = '';
    this.v.hundar.forEach((q, n) => {
      const nr = n === stor ? 0 : 1;
      if (nr && Math.hypot(q.x - x, q.z - z) > 4.5) return;
      this.skutt.ivag(q, n as 0 | 1, this.d.hogar[nr], nr ? 0.7 : 0.85, nr ? 1.1 : 1.5, 1, () => this.bygg.hand('fjall:landar', q.x, q.y, q.z, n));
    });
  }
  /** Inne i glipan ligger den still. Ut kommer den när vännen släpper, eller när den själv vill backa. */
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (h.ombord !== this.d.id) return false;
    this.bygg.knapp(i, s);
    if (h.ombord !== this.d.id) return true;
    const { fore, inne, vinkel } = this.d.glipa, f = mjuk(klam(this.inne / N.kryper, 0, 1));
    if (this.glipa < 0.3 || (this.inne > 0.5 && s.z > 0.6)) {
      this.inne = 0;
      h.ombord = '';
      this.bygg.hand('fjall:klams', h.x, h.y, h.z, i);
      this.skutt.ivag(h, i, [fore[0] + 0.5, fore[1], fore[2] + 0.5], 0.35, 0.4, 0, () => this.bygg.hand('fjall:landar', h.x, h.y, h.z, i));
      return true;
    }
    Object.assign(h, { x: this.fran[0] + (inne[0] - this.fran[0]) * f, y: this.fran[1] + (inne[1] - this.fran[1]) * f, z: this.fran[2] + (inne[2] - this.fran[2]) * f, vx: 0, vy: 0, vz: 0, snurr: 0, fast: '', paMarken: true });
    vand(h, vinkel, 16);
    return true;
  }
  steg(styr: readonly [Styrning, Styrning]) {
    if (this.ut) return void (this.ut += DT);
    this.vila -= DT;
    if (this.inne) this.inne = this.v.hundar[this.v.med('skall')].ombord === this.d.id ? this.inne + DT : 0;
    const stor = this.v.med('klibb'), haller = this.v.hundar[stor].fast === this.d.id, mal = haller ? 0.65 + 0.35 * klam(styr[stor].z, 0, 1) : 0;
    if (haller && this.spant === 0) this.bygg.hand('fjall:spant', ...this.d.anda, stor);
    this.spant += klam(mal - this.spant, -4 * DT, N.spann * DT);
    this.skak = Math.max(0, this.skak - DT * 2.2);
  }
  /** Datorns hund drar bakåt medan den håller, och skäller när den är inne i glipan. */
  kompis(i: 0 | 1, s: Styrning, vila: () => boolean): Styrning | null {
    const h = this.v.hundar[i];
    if (h.ombord === this.d.id) return { ...s, x: 0, z: 0, formaga: vila() ? 1 : 0 };
    return h.fast === this.d.id && s.hallerFormaga ? { ...s, x: 0, z: 1 } : null;
  }
  losta() {
    return this.ut ? [this.d.id] : [];
  }
}
