import { INST } from '../../installningar';
import type { Mal } from '../bana';
import { avst, DT, HUND, klam, type Del, type I, type Rum } from './grund';

const H = INST.kontor.hiss;
/** Glashissen: korgens mitt, halva bredden och djupet, och plattorna som var och en ställer sig på. */
export const HISS = { x: 0, z: -236, b: 4.6, d: 4.2, r: 0.95, plattor: { liten: [-2.1, -236.2], stor: [2.1, -236.2] } } as const;

/** Glashissen åker när var och en står på sin platta. I reglerna står den still, och det är utsikten som sjunker. */
export class Glashissen implements Del {
  readonly pa: [boolean, boolean] = [false, false];
  /** Sekunder sedan den började åka, eller 0. */
  tid = 0;
  aker = false;
  klar: boolean;
  /** Hur stängda dörrarna in och ut är, från 0 till 1. */
  in = 0;
  ut = 1;
  private vantat = 0;
  private fram;
  private bak;
  constructor(private r: Rum) {
    this.klar = r.bygg.lost('hissen');
    this.fram = r.bygg.block({ x: 0, topp: 6, z: HISS.z + HISS.d, b: 6, h: 6.5, d: 0.4, typ: 'osynlig' });
    this.bak = r.bygg.block({ x: 0, topp: 6, z: HISS.z - HISS.d, b: 6, h: 6.5, d: 0.4, typ: 'osynlig' });
    if (this.klar) (this.in = 1), (this.ut = 0), (this.tid = H.tid);
    this.fram.form.setEnabled(this.klar);
    this.bak.form.setEnabled(!this.klar);
  }
  /** Hur högt upp den har kommit, från 0 till 1. Den startar och stannar mjukt. */
  get hojd() {
    const t = klam((this.tid - H.stanger) / (H.tid - H.stanger - H.oppnar), 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  }
  platta = (i: I): readonly [number, number] => (i === this.r.liten ? HISS.plattor.liten : HISS.plattor.stor);
  steg() {
    const { v, bygg } = this.r;
    if (this.klar) return void (this.ut = Math.max(0, this.ut - DT / 0.9));
    if (!this.aker) {
      for (const i of HUND) {
        const forr = this.pa[i];
        this.pa[i] = avst(v.hundar[i], ...this.platta(i)) < HISS.r && v.hundar[i].y < 0.4;
        if (this.pa[i] && !forr) bygg.hand('kontor:platta', v.hundar[i].x, 0.2, v.hundar[i].z, i);
      }
      this.vantat = this.pa[0] && this.pa[1] ? this.vantat + DT : 0;
      if (this.vantat < 0.45) return;
      this.aker = true;
      this.fram.form.setEnabled(true);
      bygg.hand('kontor:hiss', HISS.x, 2, HISS.z);
      bygg.framsteg();
    }
    const forr = this.tid;
    this.tid += DT;
    this.in = Math.min(1, this.in + DT / 0.8);
    bygg.framsteg();
    // Ett pling för varje våning, och ett till när den är framme.
    for (let n = 1; n < 7; n++) { const t = H.stanger + ((H.tid - H.stanger - H.oppnar) * n) / 7; if (forr < t && this.tid >= t) bygg.hand('kontor:vaning', HISS.x, 3, HISS.z, undefined, n); }
    if (this.tid < H.tid) return;
    this.klar = true;
    this.aker = false;
    this.bak.form.setEnabled(false);
    bygg.hand('kontor:hissframme', HISS.x, 2, HISS.z);
  }
  losta() { return this.klar ? ['hissen'] : []; }
  mal(i: I): Mal | null {
    const [x, z] = this.platta(i);
    return this.klar ? null : this.aker ? { x, z: z - 1.4, nara: 0.5 } : { x, z, nara: 0.4 };
  }
}
