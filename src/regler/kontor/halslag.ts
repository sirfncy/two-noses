import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, blanda, DT, HUND, klam, mjuk, PI, vrid, type Del, type I, type Rum } from './grund';

const H = INST.kontor.halslag;
/** Hålslagaren: dess kropp, var den börjar och var den stannar framför varje papper. */
/** Rekylen av det sista slaget rullar den en bit bakåt. Då skymmer den inte hundarna som landar, och den som vill tillbaka kommer förbi. */
export const HALSLAG = { b: 6.4, d: 4.2, h: 1.7, fran: -109.2, stopp: [-110.8, -113, -115.2], rekyl: 5.7 } as const;
/** Två stora papper hänger i vägen, och bakom dem står en tavla av kartong med en traktor på. Hålen hamnar mitt i hjulen: framhjulet är litet och bakhjulet är stort. */
export const ARK = { z: [-113.5, -115.7], b: 7.6 } as const;
export const PAPPER = { z: -117.9, b: 7.6, h: 4, hal: [{ x: -2.1, y: 1.4, r: 0.85 }, { x: 2.1, y: 1.75, r: 1.2 }] } as const;

/** Åkerns minne: en hålslagare som en maskin för två. Båda hoppar upp, den rullar fram till pappret, och när båda trycker samtidigt slår den. Tre slag, och det sista skickar dem genom hålen. Sedan faller tavlan över dem, och de står precis där hålen är. */
export class Halslagaren implements Del {
  z: number = HALSLAG.fran;
  /** Antalet slag hittills. */
  slagna = 0;
  /** Hur långt den har rullat mot nästa stopp, från 0 till 1. */
  gang = 0;
  readonly pa: [boolean, boolean] = [false, false];
  /** Så länge var och ens tryck räknas, i sekunder. Skänkeln lutar åt det hållet så länge. */
  readonly tryck: [number, number] = [0, 0];
  /** Hur långt ner hela skänkeln är tryckt, från 0 till 1. */
  slag = 0;
  klar: boolean;
  /** Sekunder sedan det senaste slaget. */
  sedan = 99;
  /** Hur långt tavlan har fallit, från 0 (den står) till 1 (den ligger platt på golvet). */
  tavla = 0;
  private fallfart = -1;
  private vantat = 0;
  private form;
  private lapparna;
  private tavlan;

  constructor(private r: Rum) {
    this.klar = r.bygg.lost('halslagaren');
    if (this.klar) (this.slagna = 3), (this.gang = this.tavla = 1), (this.z = HALSLAG.stopp[2] + HALSLAG.rekyl);
    const lucka = (x: number, z: number, b: number) => r.bygg.block({ x, topp: 5, z, b, h: 5.5, d: 0.4, typ: 'osynlig' });
    this.form = r.bygg.block({ x: 0, topp: 3, z: this.z, b: HALSLAG.b, h: 3, d: HALSLAG.d, typ: 'osynlig' });
    this.lapparna = ARK.z.map((z) => lucka(0, z, ARK.b));
    this.tavlan = lucka(0, PAPPER.z, PAPPER.b);
    for (const q of [...this.lapparna, this.tavlan]) q.form.setEnabled(!this.klar);
  }
  /** −1 för den lilla och 1 för den stora: vilken sida som är vems. */
  private sida = (i: I) => (i === this.r.liten ? -1 : 1);
  sits = (i: I): [number, number, number] => [this.sida(i) * 1.75, HALSLAG.h - 0.12 * mjuk(this.tryck[i] / 0.3) - this.slag * 0.5, this.z + 0.75];
  uppstig = (i: I): [number, number] => [this.sida(i) * 1.9, this.z + HALSLAG.d / 2 + 0.85];
  /** Går det att hoppa upp? */
  get vantarPa() { return !this.klar && this.slagna === 0 && this.gang === 0; }
  handling(h: HundLage) {
    if (!this.vantarPa || h.y > 0.6) return null;
    return Math.abs(h.x) < HALSLAG.b / 2 + 1 && Math.abs(h.z - this.z) < HALSLAG.d / 2 + 1.3 ? { typ: 'egen' as const, id: 'halslagaren' } : null;
  }
  gor(_: HundLage, i: I, id: string) {
    if (id !== 'halslagaren') return;
    this.r.bygg.hand('kontor:upp', ...this.sits(i), i);
    this.r.bagar.starta(i, this.sits(i), 0.34, 0.6, { vinkel: PI, klart: () => { this.pa[i] = true; this.r.v.hundar[i].ombord = 'halslagaren'; } });
  }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    if (this.klar && this.tavla < 1 && !this.pa[i]) {
      // De hinner precis landa och vända sig om, och då kommer tavlan.
      Object.assign(h, { vx: 0, vz: 0, knuffar: false, fast: '' });
      h.vinkel += vrid(h.vinkel, i === this.r.liten ? 0.35 : -0.35) * Math.min(1, DT * 9);
      return true;
    }
    if (!this.pa[i]) return false;
    const [x, y, z] = this.sits(i);
    Object.assign(h, { x, y, z, vx: 0, vy: 0, vz: 0, paMarken: true, ombord: 'halslagaren', knuffar: false, fast: '' });
    h.vinkel += vrid(h.vinkel, PI) * Math.min(1, DT * 9);
    if (this.gang >= 1 && this.sedan > 0.35 && s.formaga > 0) {
      this.tryck[i] = INST.samtidigt;
      this.r.bygg.hand('kontor:halvslag', x, y, z, i);
    } else if (this.vantarPa && !(this.pa[0] && this.pa[1]) && (s.hopp > 0 || s.formaga > 0)) {
      // Den som ångrar sig hoppar av igen.
      this.pa[i] = false;
      const [ux, uz] = this.uppstig(i);
      this.r.bagar.starta(i, [ux, 0, uz + 0.5], 0.3, 0.3);
    }
    return true;
  }
  steg() {
    const { v, bygg } = this.r, bada = this.pa[0] && this.pa[1];
    this.sedan += DT;
    if (bada && this.gang < 1 && !this.klar && (this.vantat += DT) > 0.45) {
      if (!this.gang) bygg.hand('kontor:rullar', 0, 1, this.z, undefined, this.slagna);
      this.gang = Math.min(1, this.gang + DT / H.rulla);
      if (this.gang >= 1) bygg.hand('kontor:framme', 0, 1, this.z, undefined, this.slagna);
    }
    const n = Math.min(2, this.slagna), fran = n ? HALSLAG.stopp[n - 1] : HALSLAG.fran;
    this.z = this.klar ? HALSLAG.stopp[2] + HALSLAG.rekyl * (1 - (1 - klam((this.sedan - 0.3) / 0.9, 0, 1)) ** 2.4) : blanda(fran, HALSLAG.stopp[n], mjuk(this.gang));
    this.form.form.setTranslation({ x: 0, y: 1.5, z: this.z });
    for (const i of HUND) this.tryck[i] = Math.max(0, this.tryck[i] - DT);
    this.slag = klam(this.slag + (this.slagna && this.sedan < 0.24 ? DT / 0.07 : -DT / 0.35), 0, 1);
    if (!this.klar && bada && this.tryck[0] > 0 && this.tryck[1] > 0) this.sla();
    // Efter det sista slaget slår skänkeln upp igen och skickar var och en genom sitt eget hål.
    if (this.klar && this.sedan > 0.3) for (const i of HUND) {
      if (!this.pa[i]) continue;
      this.pa[i] = false;
      const hal = PAPPER.hal[i === this.r.liten ? 0 : 1];
      v.hundar[i].ombord = '';
      this.r.bagar.starta(i, [hal.x, 0, PAPPER.z - hal.y], 0.62, 0.2, { vinkel: PI });
      bygg.hand('kontor:kast', hal.x, 1.5, this.z, i);
    }
    if (this.klar && this.tavla < 1 && this.sedan > 0.42) {
      // Den lutar sig sakta först, och sedan går det fort.
      if (this.fallfart < 0) (this.fallfart = 0.12), bygg.hand('kontor:lutar', 0, PAPPER.h, PAPPER.z);
      this.fallfart += DT * 14 * (0.12 + this.tavla);
      this.tavla = Math.min(1, this.tavla + this.fallfart * DT);
      if (this.tavla >= 1) this.tavlan.form.setEnabled(false), bygg.hand('kontor:tavla', 0, 0.2, PAPPER.z - PAPPER.h / 2);
    }
  }
  private sla() {
    const n = this.slagna++;
    this.sedan = 0;
    this.tryck[0] = this.tryck[1] = 0;
    if (n < 2) {
      this.lapparna[n].form.setEnabled(false);
      this.gang = 0;
      this.vantat = 0;
    } else {
      this.klar = true;
    }
    this.r.bygg.hand('kontor:hal', 0, 1.2, n < 2 ? ARK.z[n] : PAPPER.z, undefined, n);
    this.r.bygg.framsteg();
  }
  losta() { return this.klar ? ['halslagaren'] : []; }
  runt(): [number, number, number][] { return [[-1.7, this.z, 2.1], [1.7, this.z, 2.1]]; }
  private vantar = [0, 0];
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    if (!this.pa[i]) return (this.vantar[i] = 0), null;
    const van = i ? 0 : 1;
    if (this.gang < 1) this.vantar[i] = 0;
    // Är vännen kvar på andra sidan dammen hoppar den av och hjälper till.
    if (!this.pa[van] && this.r.v.moment()?.id !== 'halslagaren') return { ...s, hopp: 1 };
    // Den trycker strax efter att den andra har tryckt. Två datorer väntar bara tills de är framme.
    if (this.gang >= 1 && (this.tryck[van] > 0 ? this.tryck[van] < INST.samtidigt - 0.18 : ledare && this.vantar[i]++ > 24) && !this.tryck[i]) s.formaga = 1;
    return s;
  }
  mal(i: I): Mal | null {
    if (this.pa[i]) return null;
    const [x, z] = this.uppstig(i), h = this.r.v.hundar[i];
    if (this.klar) return h.z < PAPPER.z - 1.1 ? null : { x: PAPPER.hal[i === this.r.liten ? 0 : 1].x, z: PAPPER.z - 2.6, nara: 0.4 };
    return { x, z, nara: 0.5, gor: avst(h, x, z) < 0.5 ? 'skall' : undefined };
  }
}
