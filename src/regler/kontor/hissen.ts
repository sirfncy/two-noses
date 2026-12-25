import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { HundLage } from '../varld';
import { avst, DT, HUND, klam, mjuk, type Del, type I, type Rum, type Glid } from './grund';

const H = INST.kontor.hiss, SISTA = H.plingar.length - 1;
/** Månen och den sista platsen, vulkanen, tänder de ihop. De andra tänder de varannan gång. */
export const MANEN = 6, IHOP: readonly number[] = [MANEN, SISTA];
/** Glashissen: korgens mitt, halva bredden och djupet, och plattorna som var och en ställer sig på. */
export const HISS = { x: 0, z: -370, b: 4.6, d: 4.2, r: 0.95, plattor: { liten: [-2.1, -370.2], stor: [2.1, -370.2] } } as const;

/** Så högt den åker i meter: först till utsikten, och sedan den sista biten upp till våningen. */
export const UPP = { utsikt: 24, vaning: 10 } as const;

/**
 * Glashissen åker när var och en står på sin platta. I reglerna står den still, och det är utsikten som sjunker.
 * På vägen tänder hundarna platserna där de har varit, varannan gång var, och månen och vulkanen tänder de ihop. Hissen saktar in och väntar på den som ska trycka, men aldrig för alltid.
 */
export class Glashissen implements Del {
  readonly pa: [boolean, boolean] = [false, false];
  /** Så långt har resan kommit, i sekunder. Klockan står still medan hissen väntar på ett tryck och går lite fortare efter det. */
  tid = 0;
  /** Så många av platserna har de tänt, och sekunder sedan var och en tryckte senast. */
  tanda = 0;
  readonly tryckt: [number, number] = [99, 99];
  aker = false;
  klar: boolean;
  /** Hur stängda dörrarna in och ut är, från 0 till 1. */
  in = 0;
  ut = 1;
  private vantat = 0;
  private fart = 1;
  private fram;
  private bak;
  constructor(private r: Rum) {
    this.klar = r.bygg.lost('hissen');
    this.fram = r.bygg.block({ x: 0, topp: 6, z: HISS.z + HISS.d, b: 6, h: 6.5, d: 0.4, typ: 'osynlig' });
    this.bak = r.bygg.block({ x: 0, topp: 6, z: HISS.z - HISS.d, b: 6, h: 6.5, d: 0.4, typ: 'osynlig' });
    if (this.klar) (this.in = 1), (this.ut = 0), (this.tid = H.tid), (this.tanda = SISTA + 1);
    this.fram.form.setEnabled(this.klar);
    this.bak.form.setEnabled(!this.klar);
  }
  /** Hur många meter upp den har kommit. Den startar och stannar mjukt, och stannar en stund där utsikten är som finast. */
  get lyft() {
    const t = klam((this.tid - H.stanger) / (H.utsikt - H.stanger), 0, 1);
    return UPP.utsikt * t * t * t * (t * (t * 6 - 15) + 10) + UPP.vaning * mjuk((this.tid - H.dockar[0]) / (H.dockar[1] - H.dockar[0]));
  }
  /** Är det den här hundens tur att tända nästa plats? Den förra ska ha hunnit vakna. */
  tur(i: I): boolean {
    const n = this.tanda;
    if (!this.aker || n > SISTA || this.tid < this.forra) return false;
    return IHOP.includes(n) ? this.tryckt[i] > H.ihop : ((n > MANEN ? n + 1 : n) % 2 === 0) === (i === this.r.liten);
  }
  /** När den senaste platsen vaknade, eller när dörrarna hade stängts. */
  private get forra() {
    return this.tanda ? H.plingar[this.tanda - 1] : H.stanger;
  }
  formaga(_h: HundLage, i: I) {
    if (!this.tur(i)) return;
    this.tryckt[i] = 0;
    this.r.bygg.hand('kontor:tand', HISS.x, 2, HISS.z, i, this.tanda);
    if (!IHOP.includes(this.tanda) || this.tryckt[i ? 0 : 1] < H.ihop) this.nasta();
  }
  private nasta() {
    this.tanda++;
    this.vantat = 0;
    this.tryckt.fill(99);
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
    const forr = this.tid, grind = this.tanda > SISTA ? Infinity : H.plingar[this.tanda] - 0.1, bromsad = klam((grind - this.tid) / H.bromsar, 0, 1);
    HUND.forEach((i) => (this.tryckt[i] += DT));
    // Trycker ingen tänds platsen ändå till slut, så att alla kommer upp.
    this.vantat = bromsad < 1 ? this.vantat + DT : 0;
    if (this.vantat > H.sjalv) this.nasta();
    this.fart += klam((this.tid < this.forra && this.tanda ? H.skynda : bromsad) - this.fart, -4 * DT, 4 * DT);
    this.tid = Math.min(grind, this.tid + DT * this.fart);
    this.in = Math.min(1, this.in + DT / 0.8);
    bygg.framsteg();
    // Ett pling för varje plats på resan, från trädgården till djungeln.
    H.plingar.forEach((t, n) => forr < t && this.tid >= t && bygg.hand('kontor:vaning', HISS.x, 3, HISS.z, undefined, n));
    if (this.tid < H.tid) return;
    this.klar = true;
    this.aker = false;
    this.bak.form.setEnabled(false);
    bygg.hand('kontor:hissframme', HISS.x, 2, HISS.z);
  }
  glider(): Glid[] { return [[this, ['tid', 'in', 'ut']]]; }
  losta() { return this.klar ? ['hissen'] : []; }
  /** Det som ligger uppe i korridoren finns inte förrän hissen är där. */
  finns(vad: 'godis' | 'ben', nr: number) { return this.klar || this.r.v.bana[vad][nr].z > HISS.z - HISS.d; }
  mal(i: I): Mal | null {
    const [x, z] = this.platta(i);
    if (this.klar) return null;
    return this.aker ? { x, z: z - 1.4, nara: 0.5, gor: this.tur(i) && this.tid > this.forra + 0.35 ? 'skall' : undefined } : { x, z, nara: 0.4 };
  }
}
