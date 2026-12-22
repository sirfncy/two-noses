import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, blanda, DT, HUND, klam, mjuk, PI, vrid, type Del, type I, type Rum } from './grund';

const H = INST.kontor.halslag;
/** Hålslagaren: var den börjar och slutar, dess kropp, och papperet med de två hålen. Den lilla får det lilla hålet. */
export const HALSLAG = { fran: -109.6, till: -114.3, b: 6.4, d: 4.2, h: 1.7 } as const;
export const PAPPER = { z: -117, hal: [{ x: -2.1, r: 0.85 }, { x: 2.1, r: 1.2 }] } as const;

/** Åkerns minne: en hålslagare som en maskin för två. Båda hoppar upp, den rullar fram till pappret, och när båda trycker samtidigt blir det två hål. */
export class Halslagaren implements Del {
  z: number = HALSLAG.fran;
  /** Hur långt den har rullat, från 0 till 1. */
  gang = 0;
  readonly pa: [boolean, boolean] = [false, false];
  /** Så länge var och ens tryck räknas, i sekunder. Skänkeln lutar åt det hållet så länge. */
  readonly tryck: [number, number] = [0, 0];
  /** Hur långt ner hela skänkeln är tryckt, från 0 till 1. */
  slag = 0;
  klar: boolean;
  /** Sekunder sedan hålen slogs. */
  sedan = 99;
  private vantat = 0;
  private form;
  private proppar;

  constructor(private r: Rum) {
    this.klar = r.bygg.lost('halslagaren');
    if (this.klar) (this.gang = 1), (this.z = HALSLAG.till);
    this.form = r.bygg.block({ x: 0, topp: 3, z: this.z, b: HALSLAG.b, h: 3, d: HALSLAG.d, typ: 'osynlig' });
    this.proppar = PAPPER.hal.map((q) => r.bygg.block({ x: q.x, topp: 5, z: PAPPER.z, b: q.r * 2, h: 5.5, d: 0.5, typ: 'osynlig' }));
    this.proppar.forEach((q) => q.form.setEnabled(!this.klar));
  }
  /** −1 för den lilla och 1 för den stora: vilken sida som är vems. */
  private sida = (i: I) => (i === this.r.liten ? -1 : 1);
  sits = (i: I): [number, number, number] => [this.sida(i) * 1.75, HALSLAG.h - 0.12 * mjuk(this.tryck[i] / 0.3) - this.slag * 0.5, this.z + 0.75];
  uppstig = (i: I): [number, number] => [this.sida(i) * 1.9, this.z + HALSLAG.d / 2 + 0.85];
  handling(h: HundLage) {
    if (this.klar || this.gang > 0 || h.y > 0.6) return null;
    return Math.abs(h.x) < HALSLAG.b / 2 + 1 && Math.abs(h.z - this.z) < HALSLAG.d / 2 + 1.3 ? { typ: 'egen' as const, id: 'halslagaren' } : null;
  }
  gor(_: HundLage, i: I, id: string) {
    if (id !== 'halslagaren') return;
    this.r.bygg.hand('kontor:upp', ...this.sits(i), i);
    this.r.bagar.starta(i, this.sits(i), 0.34, 0.6, { vinkel: PI, klart: () => { this.pa[i] = true; this.r.v.hundar[i].ombord = 'halslagaren'; } });
  }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    if (!this.pa[i]) return false;
    const [x, y, z] = this.sits(i);
    Object.assign(h, { x, y, z, vx: 0, vy: 0, vz: 0, paMarken: true, ombord: 'halslagaren', knuffar: false, fast: '' });
    h.vinkel += vrid(h.vinkel, PI) * Math.min(1, DT * 9);
    if (this.gang >= 1 && s.formaga > 0) {
      this.tryck[i] = INST.samtidigt;
      this.r.bygg.hand('kontor:halvslag', x, y, z, i);
    } else if (this.gang <= 0 && !(this.pa[0] && this.pa[1]) && (s.hopp > 0 || s.formaga > 0)) {
      // Den som ångrar sig hoppar av igen.
      this.pa[i] = false;
      const [ux, uz] = this.uppstig(i);
      this.r.bagar.starta(i, [ux, 0, uz + 0.5], 0.3, 0.3);
    }
    return true;
  }
  steg() {
    const { v, bygg } = this.r;
    this.sedan += DT;
    if (this.pa[0] && this.pa[1] && this.gang < 1) {
      if ((this.vantat += DT) > 0.45) {
        if (!this.gang) bygg.hand('kontor:rullar', 0, 1, this.z);
        this.gang = Math.min(1, this.gang + DT / H.rulla);
        if (this.gang >= 1) bygg.hand('kontor:framme', 0, 1, HALSLAG.till);
      }
    }
    this.z = blanda(HALSLAG.fran, HALSLAG.till, mjuk(this.gang));
    this.form.form.setTranslation({ x: 0, y: 1.5, z: this.z });
    for (const i of HUND) this.tryck[i] = Math.max(0, this.tryck[i] - DT);
    this.slag = klam(this.slag + (this.klar && this.sedan < 0.28 ? DT / 0.07 : -DT / 0.5), 0, 1);
    if (!this.klar && this.pa[0] && this.pa[1] && this.tryck[0] > 0 && this.tryck[1] > 0) {
      this.klar = true;
      this.sedan = 0;
      this.proppar.forEach((q) => q.form.setEnabled(false));
      bygg.hand('kontor:hal', 0, 1.2, PAPPER.z);
      bygg.framsteg();
    }
    // Skänkeln slår upp igen och skickar var och en genom sitt eget hål.
    if (this.klar && this.sedan > 0.3) for (const i of HUND) {
      if (!this.pa[i]) continue;
      this.pa[i] = false;
      const hal = PAPPER.hal[i === this.r.liten ? 0 : 1];
      v.hundar[i].ombord = '';
      this.r.bagar.starta(i, [hal.x, 0, PAPPER.z - 2.7], 0.62, 0.12, { snurr: 0, vinkel: PI });
      bygg.hand('kontor:kast', hal.x, 1.5, this.z, i);
    }
  }
  losta() { return this.klar ? ['halslagaren'] : []; }
  runt(): [number, number, number][] { return [[-1.7, this.z, 2.1], [1.7, this.z, 2.1]]; }
  private vantar = [0, 0];
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    if (!this.pa[i]) return (this.vantar[i] = 0), null;
    const van = i ? 0 : 1;
    // Den trycker när den andra trycker. Två datorer väntar bara tills de är framme.
    if (this.gang >= 1 && (this.tryck[van] > 0 ? this.tryck[van] < INST.samtidigt - 0.18 : ledare && this.vantar[i]++ > 22) && !this.tryck[i]) s.formaga = 1;
    return s;
  }
  mal(i: I): Mal | null {
    if (this.pa[i]) return null;
    const [x, z] = this.uppstig(i), h = this.r.v.hundar[i];
    if (this.klar) return h.z < PAPPER.z ? null : { x: PAPPER.hal[i === this.r.liten ? 0 : 1].x, z: PAPPER.z - 3, nara: 0.4 };
    return { x, z, nara: 0.5, gor: avst(h, x, z) < 0.5 ? 'skall' : undefined };
  }
}
