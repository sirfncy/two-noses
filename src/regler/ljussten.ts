import { INST } from '../installningar';
import type { Rymd } from './rymd';
import { klam, vrid, type H } from './rymdtal';
import type { Styrning } from './styrning';
import type { Kroppen } from './tillagg';
import type { HundLage } from './varld';

/**
 * Stenarna som lyser: varannan blå och varannan gul, i två rader över den sista kratern.
 * Står en hund på sin senaste sten stiger vännens nästa upp. Den som har tänts en gång lyser sedan alltid, och var och en har sin ton.
 */
const { rymd: { ljussten: I }, steg: DT } = INST;
export interface Ljusstendata {
  id: string;
  /** Stenarna i ordning. De jämna är Echos och de udda Kådas. */
  stenar: [x: number, z: number][];
  r: number;
  /** Kanterna: den nära och den bortre. */
  z: [number, number];
}

export class Ljusstenar {
  /** Den senaste som har tänts, eller -1. */
  natt = -1;
  /** Hur långt upp varje sten är, 0 till 1. */
  readonly upp: number[];
  /** Sekunder sedan den tändes. */
  readonly tand: number[];
  klar: boolean;
  private kvar = 0;
  private kroppar: Kroppen[];
  private hopptid: [number, number] = [0, 0];
  constructor(private r: Rymd, readonly d: Ljusstendata) {
    this.klar = r.bygg.lost(d.id);
    if (this.klar) this.natt = d.stenar.length - 1;
    this.upp = d.stenar.map((_, n) => (this.klar || !n ? 1 : 0));
    this.tand = d.stenar.map(() => (this.klar ? 60 : -1));
    this.kroppar = d.stenar.map(([x, z], n) => r.bygg.rund(x, 0, z, d.r, 0.8, this.klar || !n));
  }
  vems(n: number): H {
    return n % 2 ? this.r.kada : this.r.echo;
  }
  /** Vilken sten hunden står på, eller -1. */
  pa(h: HundLage) {
    return h.paMarken && !h.ombord && Math.abs(h.y) < 0.35 ? this.d.stenar.findIndex(([x, z], n) => this.upp[n] > 0.8 && Math.hypot(h.x - x, h.z - z) < this.d.r + 0.2) : -1;
  }
  steg() {
    const { v, bygg } = this.r, star = v.hundar.map((h) => this.pa(h)), n = this.natt + 1;
    this.tand.forEach((t, k) => t >= 0 && (this.tand[k] = t + DT));
    if (n < this.upp.length) {
      if (star[this.vems(n)] === n) {
        this.natt = n;
        this.tand[n] = 0;
        this.kvar = 0;
        bygg.framsteg();
        bygg.hand('rymd:ton', this.d.stenar[n][0], 0.3, this.d.stenar[n][1], this.vems(n), n % 7);
      } else if (n && star[this.vems(n - 1)] === n - 1) this.kvar = I.kvar;
      else this.kvar = Math.max(0, this.kvar - DT);
    }
    // Är en av dem över tänds resten, så att ingen blir kvar.
    if (!this.klar && this.natt > this.upp.length - 5 && v.hundar.some((h) => h.paMarken && h.z < this.d.z[1] - 0.3)) (this.klar = true), bygg.framsteg();
    this.upp.forEach((u, k) => {
      const framme = this.klar || k <= this.natt || !k || (k === this.natt + 1 && this.kvar > 0) || star.includes(k);
      if (framme && u === 0) bygg.hand('rymd:stenupp', this.d.stenar[k][0], -1, this.d.stenar[k][1], this.vems(k), k);
      this.upp[k] = klam(u + (framme ? DT / I.stiger : -DT / I.sjunker), 0, 1);
      if (framme && this.klar && this.tand[k] < 0) this.tand[k] = 0;
      this.kroppar[k].form.setEnabled(this.upp[k] > 0.85);
    });
  }
  losta() {
    return this.klar ? [this.d.id] : [];
  }

  /** Datorns hund hoppar till sin nästa sten så fort den lyser. */
  kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const { v } = this.r, h = v.hundar[i], van = v.hundar[i ? 0 : 1], [nara, bort] = this.d.z;
    if (h.ombord || h.z < bort - 0.3 || h.z > nara + 2.6 || (!ledare && van.z > nara + 9)) return void (this.hopptid[i] = 0), null;
    const har = h.paMarken ? this.pa(h) : -1, { stenar } = this.d;
    const mal = (): [number, number] | null => {
      const n = stenar.findIndex(([, z], k) => this.vems(k) === i && z < h.z - 1.5 && this.upp[k] > 0.9);
      const forsta = stenar.findIndex(([, z], k) => this.vems(k) === i && z < h.z - 1.5);
      if (n >= 0 && n === forsta) return stenar[n];
      if (forsta < 0 || h.z < bort + 5.4) return [h.x, bort - 1.4];
      return null;
    };
    if (h.paMarken) {
      this.hopptid[i] = 0;
      const till = mal();
      if (!till) return har >= 0 ? this.till(h, s, stenar[har], 0.3) : { ...s };
      this.siktar[i] = till;
      // Först rakt framför stenen, sedan ett hopp.
      if (har < 0 && h.z > nara && Math.abs(h.x - till[0]) > 0.5) return this.till(h, s, [till[0], nara + 0.8], 0.3);
      return { ...this.fart(h, s, till, I.luft), hopp: 1 };
    }
    this.hopptid[i] += DT;
    return this.fart(h, s, this.siktar[i], Math.max(0.1, I.luft - this.hopptid[i]));
  }
  private siktar: [[number, number], [number, number]] = [[0, 0], [0, 0]];
  private fart(h: HundLage, s: Styrning, [x, z]: [number, number], tid: number): Styrning {
    const full = INST.rorelse.fart, mx = (x - h.x) / tid / full, mz = (z - h.z) / tid / full, l = Math.max(1, Math.hypot(mx, mz));
    return { ...s, x: mx / l, z: mz / l };
  }
  private till(h: HundLage, s: Styrning, [x, z]: [number, number], nara: number): Styrning {
    const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz);
    if (d < nara) return Math.abs(vrid(h.vinkel, Math.PI)) > 0.4 ? { ...s, z: -0.16 } : { ...s };
    return { ...s, x: (dx / d) * Math.min(1, 0.25 + d * 0.4), z: (dz / d) * Math.min(1, 0.25 + d * 0.4) };
  }
}
