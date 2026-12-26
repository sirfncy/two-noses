import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, blanda, DT, klam, mjuk, PI, vrid, type Del, type I, type P2, type Rum, type Glid } from './grund';

/** Svängdörren: mitten, hur långa vingarna är och hur nära man måste gå för att kliva in. */
export const DORR = { x: 0, z: -13, r: 3.1, in: 2.7 } as const;
const D = INST.kontor.dorr, KVART = PI / 2;

/**
 * Svängdörren har fyra fack. Var och en kliver in i sitt, och den är så tung att den bara går runt när båda går samtidigt.
 * Efter ett halvt varv är båda inne. Sedan har den lossnat, och då går den lätt även för en.
 */
export class Svangdorr implements Del {
  /** Så långt den har gått runt, i radianer. Vingarna står i kors, med en rakt fram. */
  vinkel = 0;
  fart = 0;
  /** Facket som varje hund går i, eller −1. */
  readonly fack: [number, number] = [-1, -1];
  /** Hur hårt varje hund trycker på, från 0 till 1. */
  readonly trycker: [number, number] = [0, 0];
  klar: boolean;
  private vila = 0;
  private in: [number, number] = [0, 0];
  private fran: [P2, P2] = [[0, 0], [0, 0]];
  private knarrat = 0;

  constructor(private r: Rum) {
    this.klar = r.bygg.lost('svangdorren');
    r.bygg.rund(DORR.x, 5, DORR.z, DORR.in, 5.5, true);
  }

  private get still() { return Math.abs(this.vinkel - this.vila) < 0.2; }
  /** Vinkeln där hunden går i ett fack, strax bakom vingen den trycker på. 0 är mot kameran och KVART åt höger. */
  private platsen(k: number) { return this.vinkel + k * KVART + KVART - 0.44; }
  /** Facket som är närmast en vinkel i världen. */
  private facket(a: number) { return (((Math.round((a - this.vinkel - PI / 4) / KVART) % 4) + 4) % 4); }

  styr(h: HundLage, i: I, s: Styrning): boolean {
    this.trycker[i] = 0;
    if (this.fack[i] < 0) return this.klivIn(h, i, s);
    this.in[i] = Math.min(1, this.in[i] + DT / 0.32);
    const a = this.platsen(this.fack[i]), t = mjuk(this.in[i]), x = DORR.x + Math.sin(a) * 1.9, z = DORR.z + Math.cos(a) * 1.9, gx = h.x, gz = h.z;
    if (this.still && s.z > 0.5 && this.in[i] >= 1 && Math.cos(a) > 0 && !(this.klar && this.r.v.hundar.some((_, n) => n !== i && this.fack[n] >= 0))) {
      // Bakåt med spaken: ut igen samma väg.
      this.fack[i] = -1;
      this.r.bagar.starta(i, [klam(h.x * 1.2, -2, 2), 0, DORR.z + 4.3], 0.35, 0.1);
      return true;
    }
    // Framåt räknas, och åt det håll dörren går.
    this.trycker[i] = this.klar ? 1 : this.in[i] < 1 ? 0 : klam(Math.max(-s.z, s.x * Math.cos(a) - s.z * Math.sin(a)), 0, 1);
    h.x = blanda(this.fran[i][0], x, t);
    h.z = blanda(this.fran[i][1], z, t);
    h.y = 0;
    h.vx = (h.x - gx) / DT;
    h.vz = (h.z - gz) / DT;
    // Den som trycker mot en dörr som står still tar små steg på stället.
    if (this.trycker[i] > 0.2 && Math.abs(this.fart) < 0.3) (h.vx = Math.cos(a) * 1.6), (h.vz = -Math.sin(a) * 1.6);
    h.vinkel += vrid(h.vinkel, a + KVART) * Math.min(1, DT * 12);
    h.vy = 0;
    h.paMarken = true;
    h.knuffar = this.trycker[i] > 0.2;
    h.fast = '';
    return true;
  }

  private klivIn(h: HundLage, i: I, s: Styrning): boolean {
    const dx = h.x - DORR.x, dz = h.z - DORR.z, d = Math.hypot(dx, dz), kropp = this.r.v.typer[i].kropp.radie;
    // Bara genom öppningarna fram och bak, och bara den som är på väg in. På insidan stannar man tills dörren har lossnat.
    if (d > DORR.in + kropp + 0.14 || h.y > 0.6 || !this.still || Math.abs(dx) / d > 0.88 || (dz < 0 && !this.klar)) return false;
    if ((s.x * -dx + s.z * -dz) / d < 0.45) return false;
    const upptaget = this.fack[i ? 0 : 1], a = Math.atan2(dx, dz), sida = Math.cos(a) > 0 ? 0 : PI;
    // Är facket taget går man in i det bredvid, på samma sida.
    const k = [a, sida + PI / 4, sida - PI / 4].map((q) => this.facket(q)).find((q) => q !== upptaget && Math.cos(this.vinkel + PI / 4 + q * KVART) * Math.cos(a) > 0);
    if (k === undefined) return false;
    this.fack[i] = k;
    this.in[i] = 0;
    this.fran[i] = [h.x, h.z];
    Object.assign(h, { vx: 0, vz: 0, vy: 0, paMarken: true, fast: '' });
    this.r.bygg.hand('kontor:fack', h.x, 0.5, h.z, i);
    return true;
  }

  steg() {
    const inne = this.fack.filter((k) => k >= 0).length, [a, b] = this.trycker;
    // Tillsammans går den så fort som den som trycker minst. Ensam rör den sig bara lite och knarrar.
    const bada = this.klar ? (inne ? 1 : 0) : Math.min(a, b), ensam = Math.max(a, b), forr = this.fart;
    if (bada > 0.25) this.fart += (D.fart * bada - this.fart) * Math.min(1, DT * 5);
    else {
      const till = this.vila + (this.still || this.vinkel - this.vila < 0.3 ? D.ger * ensam : this.vinkel - this.vila);
      this.fart += ((till - this.vinkel) * 7 - this.fart) * Math.min(1, DT * 9);
    }
    this.vinkel += this.fart * DT;
    this.knarrat -= DT;
    if (bada > 0.25 && forr < 0.3 && this.fart >= 0.3) this.r.bygg.hand('kontor:dorr', DORR.x, 2, DORR.z);
    else if (bada <= 0.25 && ensam > 0.6 && this.knarrat < 0 && !this.klar) (this.knarrat = 1.1), this.r.bygg.hand('kontor:knarr', DORR.x, 2, DORR.z);
    if (this.vinkel < this.vila + PI) return;
    // Ett halvt varv: alla kliver ut på andra sidan.
    this.vila += PI;
    this.vinkel = this.vila;
    this.fart = 0;
    if (!this.klar) (this.klar = true), this.r.bygg.framsteg();
    this.r.bygg.hand('kontor:dorrklar', DORR.x, 2, DORR.z);
    this.r.v.hundar.forEach((h, i) => {
      if (this.fack[i] < 0) return;
      const ut = Math.cos(this.platsen(this.fack[i])) > 0 ? 1 : -1;
      this.fack[i] = -1;
      this.r.bagar.starta(i as I, [klam(h.x * 1.25, -2.2, 2.2), 0, DORR.z + ut * 4.4], 0.34, 0.12, { vinkel: ut > 0 ? 0 : PI });
    });
  }
  glider(): Glid[] { return [[this, ['vinkel']]]; }
  losta() { return this.klar ? ['svangdorren'] : []; }
  /** Dörren står i vägen för den som ska någon annanstans. */
  runt(): [number, number, number][] { return [[DORR.x, DORR.z, DORR.in]]; }

  /** I dörren går datorns hund i samma takt som den andra. */
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    if (this.fack[i] < 0) return null;
    const van = i ? 0 : 1;
    if (this.fack[van] >= 0 && (ledare || this.trycker[van] > 0.25)) s.z = -1;
    return s;
  }
  /** Var var och en kliver in. Den som redan är inne går några steg fram och väntar, för är dörren lös kommer vännen igenom själv. */
  mal(i: I): Mal | null {
    const sida = this.r.v.typer[i].formaga === 'skall' ? -1 : 1, h = this.r.v.hundar[i];
    if (this.fack[i] >= 0) return null;
    if (h.z < DORR.z) return { x: h.x, z: Math.min(h.z, DORR.z - 4), nara: 0.4 };
    return { x: DORR.x + sida * 1.5, z: DORR.z + DORR.in + 0.5, gor: 'knuffa', mot: [-sida * 0.35, -1], nara: avst(h, DORR.x + sida * 1.5, DORR.z + DORR.in + 0.5) < 1.2 ? 1.2 : 0.5 };
  }
}
