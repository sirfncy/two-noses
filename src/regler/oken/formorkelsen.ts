import { INST } from '../../installningar';
import { klam } from '../fjallvagar';
import type { Mal } from '../bana';
import { Lugnet } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import type { Solen } from './solen';

const DT = INST.steg, N = INST.oken.mane;

export interface Solport {
  /** Porten i muren: mitten, bredden och var muren står. Solen av guld sitter ovanför, och två halva månar kan skjutas in framför den. */
  z: number;
  b: number;
  sol: [x: number, y: number, r: number];
  /** Den blå snäckan som lyssnar, och repet till den gula halvan. */
  snacka: [x: number, z: number];
  rep: [x: number, z: number];
  /** Det heta fältet bakom porten tar slut här. */
  slut: number;
}

/**
 * Solporten. Den lilla skäller upp den blå halvan av månen, ett hack för varje skall, och den stora drar in den gula från sidan.
 * Täcker båda solen på samma gång blir det solförmörkelse: mörkt, svalt och bråttom över fältet.
 * Kommer solen tillbaka innan de är framme väntar de på en sten, och trycker båda samtidigt kommer mörkret igen.
 */
export class Formorkelsen {
  /** Den blå halvans hack, dit den är på väg och där den är. Den gula går från 0 till 1. */
  hack = 0;
  bla = 0;
  gul = 0;
  /** Sekunder kvar av mörkret, eller 0. */
  kvar = 0;
  /** Sekunder sedan porten började öppnas, eller 0. */
  oppen = 0;
  haller = false;
  readonly lugnet = new Lugnet();
  /** När var och en tryckte senast. */
  private tryck = [-9, -9];
  private sedan = 0;
  private orkar = 0;
  private port: Kroppen;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Solport, private sol: Solen) {
    this.port = bygg.block({ x: 0, topp: 4.4, z: d.z, b: d.b, h: 4.6, d: 1, typ: 'osynlig' });
    if (bygg.lost('solporten')) (this.oppen = 9), this.port.form.setEnabled(false);
  }
  /** Går det att kalla tillbaka mörkret härifrån? */
  private iFaltet(h: { z: number }) {
    return h.z < this.d.z + 7 && h.z > this.d.slut - 5;
  }
  get over() {
    return this.v.hundar.every((h) => h.z < this.d.slut);
  }
  formaga(h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb') {
    this.tryck[i] = this.v.stegNr * DT;
    if (vad === 'skall' && !this.kvar && !this.over && Math.hypot(h.x - this.d.snacka[0], h.z - this.d.snacka[1]) < N.hor) {
      this.hack = Math.min(N.hack, this.hack + 1);
      this.sedan = 0;
      this.bygg.hand('oken:hack', this.d.sol[0] - 2.4, this.d.sol[1] - 2 + this.hack * 0.5, this.d.z + 1, i, this.hack);
    }
    if (this.oppen && !this.kvar && !this.over && this.v.hundar.every((q) => this.iFaltet(q)) && Math.abs(this.tryck[0] - this.tryck[1]) < INST.oken.samtidigt) this.skym(true);
  }
  private skym(igen: boolean) {
    this.kvar = (igen ? N.igen : N.tid) * this.lugnet.tid;
    this.lugnet.traff();
    this.haller = false;
    this.bygg.hand('oken:formorkelse', this.d.sol[0], this.d.sol[1], this.d.z + 1, undefined, igen ? 1 : 0);
    this.bygg.framsteg();
    if (this.oppen) return;
    this.oppen = DT;
    this.bygg.hand('oken:solport', 0, 1.6, this.d.z);
  }
  steg() {
    const { v } = this, klibb = v.med('klibb'), stor = v.hundar[klibb];
    if (this.oppen) this.oppen += DT;
    if (this.oppen > 0.35 && this.port.form.isEnabled()) this.port.form.setEnabled(false);
    if (this.kvar) {
      this.kvar = Math.max(0, this.kvar - DT);
      (this.bla = N.hack), (this.gul = 1), (this.hack = N.hack);
      if (!this.kvar) (this.sedan = 9), !this.over && this.lugnet.miss(), this.bygg.hand('oken:ljusnar', stor.x, 2, stor.z);
    } else {
      // Den blå halvan glider ner ett hack i taget när ingen skäller.
      this.sedan += DT;
      if (this.hack > 0 && this.sedan > N.star * this.lugnet.marginal) (this.hack = Math.max(0, this.hack - 1)), (this.sedan = N.star - N.glider), !this.oppen && this.bygg.hand('oken:glider', this.d.sol[0] - 2.4, this.d.sol[1], this.d.z + 1, undefined, this.hack);
      this.bla += klam(this.hack - this.bla, -4 * DT, 9 * DT);
      // Den gula orkar den stora hålla kvar en liten stund, sedan slinter repet.
      const holl = this.haller;
      this.haller = stor.fast === 'halvmanen' && (!holl ? this.orkar <= 0 : this.orkar < N.orkar * this.lugnet.marginal);
      if (this.haller) {
        this.gul = Math.min(1, this.gul + DT / N.drar);
        if (this.gul >= 1) this.orkar += DT;
      } else {
        if (holl && stor.fast === 'halvmanen') this.lugnet.miss(), this.bygg.hand('oken:slinter', this.d.rep[0], 1.4, this.d.rep[1], klibb);
        this.gul = Math.max(0, this.gul - DT / N.hem);
        if (stor.fast !== 'halvmanen' || this.gul < 0.3) this.orkar = 0;
      }
      if (this.bla > N.hack - 0.3 && this.gul > 0.94 && !this.over) this.skym(false);
    }
    this.sol.mork = klam(this.sol.mork + (this.kvar > 0 ? DT / 0.4 : -DT / 0.6), 0, 1);
  }
  grepp() {
    return this.over ? [] : [{ id: 'halvmanen', x: this.d.rep[0], z: this.d.rep[1], r: -3.7 }];
  }
  losta() {
    return this.oppen ? ['solporten'] : [];
  }
  /** Vart hunden ska i mörkret: raka vägen över om den hinner, annars till stenen längst fram som den hinner till. */
  dit(i: 0 | 1, sida: number): Mal | null {
    const h = this.v.hundar[i], { stenar } = this.sol.d, kvar = this.kvar * 6.2, slut: Mal = { x: sida * 2.2, z: this.d.slut - 1.5 };
    if (h.z < this.d.slut - 0.4) return null;
    if (h.z > this.d.z + 0.6 && Math.abs(h.x) > this.d.b / 2 - 1) return { x: sida * 1.2, z: this.d.z + 1.4, nara: 0.5 };
    if (h.z - this.d.slut < kvar) return slut;
    // Stenarna på hundens egen sida.
    const egna = stenar.filter(([x, z]) => z < this.d.z && x * sida > 0).sort((a, b) => a[1] - b[1]), mal = egna.find(([x, z]) => Math.hypot(h.x - x, h.z - z) < Math.max(kvar, 1.2)) ?? egna.filter(([, z]) => z > h.z - 1).at(0);
    return mal ? { x: mal[0], z: mal[1], nara: 0.4 } : { x: h.x, z: h.z };
  }
  /** Datorns hund svarar på vännens tryck när de står på var sin sten och solen är framme. */
  kompis(i: 0 | 1, s: Styrning, ledare: boolean): Styrning | null {
    if (!this.oppen || this.kvar || this.over || !this.v.hundar.every((h) => this.iFaltet(h) && h.z < this.d.z - 1) || this.sol.mork > 0.3) return null;
    const t = this.v.stegNr * DT, van = this.tryck[i ? 0 : 1];
    return { ...s, formaga: ledare ? +(this.v.stegNr % 100 === 0) : +(t - van > 0.1 && t - van < 0.1 + 1.5 * DT) };
  }
}
