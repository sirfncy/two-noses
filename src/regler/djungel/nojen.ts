import { INST } from '../../installningar';
import type { Skuttare } from '../fjallvagar';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg;
export interface Nojesplan {
  /** Jätteblommor som nyser när någon skäller eller klibbar intill dem. */
  blommor: [x: number, z: number][];
  /** Gejsrarna där den stora kan sitta och samla tryck. Hoppar hon av medan den lilla står intill far den lilla högt upp. */
  gejsrar: [x: number, z: number][];
}
/** Hyssen i djungeln: det som bara är till för att det är roligt. */
export class Nojen extends Del {
  /** Sekunder sedan varje blomma nös, och hur mycket tryck varje gejser har, 0–1. */
  readonly nos: number[];
  readonly tryck: number[];
  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Nojesplan) {
    super(v, bygg, skutt);
    this.nos = d.blommor.map(() => 9);
    this.tryck = d.gejsrar.map(() => 0);
    d.blommor.forEach(([x, z]) => bygg.rund(x, 1.5, z, 0.4, 1.6, true));
  }
  private kittla(h: HundLage) {
    this.d.blommor.forEach(([x, z], n) => {
      if (this.nos[n] < 3 || Math.hypot(h.x - x, h.z - z) > 3.6) return;
      this.nos[n] = 0;
      this.bygg.hand('dino:kittlar', x, 1.6, z, undefined, n);
    });
  }
  override skall(h: HundLage) {
    this.kittla(h);
  }
  override klibb(h: HundLage) {
    this.kittla(h);
  }
  steg() {
    const { v, d } = this;
    d.blommor.forEach(([x, z], n) => {
      const fore = this.nos[n];
      this.nos[n] += DT;
      // Först drar den in luften, och sedan kommer det.
      if (fore >= 0.7 || this.nos[n] < 0.7) return;
      this.bygg.hand('dino:nyser', x, 1.6, z, undefined, n);
      v.hundar.forEach((h, i) => {
        const dx = h.x - x, dz = h.z - z, l = Math.hypot(dx, dz) || 1;
        if (l > 4 || !this.fri(h) || !h.paMarken) return;
        h.skakar = 1;
        const gx = h.x + (dx / l) * 2.4, gz = h.z + (dz / l) * 2.4, y = this.bygg.golv(gx, h.y + 1, gz);
        if (y !== null && Math.abs(y - h.y) < 0.3) this.skutt.ivag(h, i as H, [gx, y, gz], 0.5, 1, 1);
      });
    });
    d.gejsrar.forEach(([x, z], n) => {
      const nara = (h: HundLage, r: number) => h.paMarken && !h.bubbla && !h.ombord && Math.hypot(h.x - x, h.z - z) < r, S = v.hundar[this.stor], L = v.hundar[this.liten], fullt = this.tryck[n] >= 1;
      if (nara(S, 1.15)) return void (this.tryck[n] = Math.min(1, this.tryck[n] + DT / 1.6));
      if (fullt && nara(L, 1.9) && !this.skutt.nu[this.liten]) {
        this.bygg.hand('dino:raket', L.x, 0.5, L.z, this.liten, n);
        this.skutt.ivag(L, this.liten, [L.x, L.y, L.z + 0.6], 1.9, 6.5, 2);
      }
      this.tryck[n] = 0;
    });
  }
  override runt(): [number, number, number][] {
    return this.d.blommor.map(([x, z]) => [x, z, 0.5]);
  }
}
