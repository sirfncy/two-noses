import { INST } from '../../installningar';
import { klam, vand, type P3, type Skuttare } from '../fjallvagar';
import { Ihop, Lugnet, stjarnsmall } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.gunga;

/** Den största långhalsen gungar halsen som en jättegunga med båda på huvudet. */
export interface Gungplan {
  /** Där huvudet vilar, mitten av svingen, och så långt det når åt var sida som mest. */
  vila: P3;
  mitt: P3;
  langd: number;
  av: [P3, P3];
  /** Jättenäckrosen som studsar tillbaka den som hoppade ensam. */
  nackros: P3;
}

export class Gungan extends Del {
  readonly pa = [false, false];
  /** vilar: väntar på båda. lyfter: huvudet far ut till mitten. gungar. klar. */
  lage: 'vilar' | 'lyfter' | 'gungar' | 'klar' = 'vilar';
  tid = 0;
  fas = 0;
  /** Hur långt det gungar, 0–1. */
  ut = 0;
  /** Hur mycket var och en lutar sig rätt just nu, 0–1. */
  readonly lutar: [number, number] = [0, 0];
  readonly ihop = new Ihop(INST.dino.samtidigt);
  readonly lugnet = new Lugnet();
  /** Så högt var och en har skuttat på stället. */
  readonly y = [0, 0];
  private vy = [0, 0];
  private missFas = -9;

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Gungplan) {
    super(v, bygg, skutt);
    if (bygg.lost('gungan')) this.lage = 'klar';
  }
  /** Så långt fram är huvudet: 1 är längst fram när det gungar som mest. */
  get fram() {
    return this.ut * Math.sin(this.fas);
  }
  get hjassa(): P3 {
    const { vila, mitt, langd } = this.d, z = mitt[2] - this.fram * langd, y = mitt[1] + (this.ut * Math.sin(this.fas)) ** 2 * 1.1;
    if (this.lage === 'gungar') return [mitt[0], y, z];
    const f = this.lage === 'lyfter' ? klam(this.tid / 1.2, 0, 1) : 0, m = f * f * (3 - 2 * f);
    return [vila[0] + (mitt[0] - vila[0]) * m, vila[1] + (mitt[1] - vila[1]) * m, vila[2] + (mitt[2] - vila[2]) * m];
  }
  sida(i: H) {
    return this.ar(i, 'liten') ? -0.62 : 0.62;
  }
  private plats(i: H): P3 {
    const [x, y, z] = this.hjassa;
    return [x + this.sida(i), y + this.y[i], z];
  }
  /** Är det rätt ögonblick att hoppa? */
  get nu() {
    return this.lage === 'gungar' && this.fram > N.ut / this.lugnet.marginal;
  }
  override handling(h: HundLage, i: H) {
    const [x, y, z] = this.d.vila;
    return this.lage === 'vilar' && this.fri(h) && !this.pa[i] && h.paMarken && Math.abs(h.y - y) < 1.2 && Math.hypot(h.x - x, h.z - z) < 3.3 ? 'gungan' : null;
  }
  override gor(h: HundLage, i: H) {
    this.skutt.ivag(h, i, this.plats(i), 0.35, 0.8, 0, () => {
      h.ombord = 'gunga';
      this.pa[i] = true;
      this.bygg.hand('dino:pahuvudet', h.x, h.y, h.z, i);
      if (this.pa[0] && this.pa[1]) (this.lage = 'lyfter'), (this.tid = 0), (this.ut = 0.25), (this.fas = 0), this.bygg.framsteg();
    });
  }
  override styr(h: HundLage, i: H, s: Styrning): boolean {
    if (h.ombord !== 'gunga') return false;
    this.bygg.knapp(i, s);
    if (this.y[i] || this.vy[i]) (this.y[i] = Math.max(0, this.y[i] + this.vy[i] * DT)), (this.vy[i] = this.y[i] ? this.vy[i] - 20 * DT : 0);
    const [x, y, z] = this.plats(i);
    Object.assign(h, { vx: 0, vy: 0, vz: (z - h.z) / DT, x, y, z, paMarken: false, fast: '' });
    vand(h, Math.PI, 6);
    // Rätt håll är åt det håll huvudet är på väg.
    const hall = Math.cos(this.fas), lut = this.lage === 'gungar' ? klam(-s.z * Math.sign(hall), -1, 1) : 0;
    this.lutar[i] += (Math.max(0, lut) * Math.min(1, Math.abs(hall) * 2) - this.lutar[i]) * Math.min(1, 10 * DT);
    if (s.hopp <= 0) return true;
    h.antalHopp++;
    if (this.lage === 'vilar') {
      this.pa[i] = false;
      h.ombord = '';
      this.skutt.ivag(h, i, [x, this.d.vila[1], this.d.vila[2] + 2.4], 0.4, 0.8);
      return true;
    }
    if (!this.y[i]) this.vy[i] = 4.2;
    if (this.nu) this.ihop.tryck(i), this.bygg.hand('dino:hoppar', x, y, z, i);
    else {
      this.bygg.hand('dino:skutt', x, y, z, i);
      // Ett hopp för tidigt eller för sent när det gungar högt är också en miss, en gång per varv. Annars blir det aldrig lättare.
      if (this.ut > N.ut && Math.sin(this.fas) > 0 && this.fas - this.missFas > 3) (this.missFas = this.fas), this.lugnet.miss();
    }
    return true;
  }
  /** Upp på huvudet igen, var det än är just då. Är vännen redan på väg över följer den efter. */
  private upp(h: HundLage, i: H, tid: number) {
    this.tillbaka[i] = true;
    this.skutt.ivag(h, i, this.plats(i), tid, 3, 1, () => { if (this.lage === 'klar') return this.skutt.ivag(h, i, this.d.av[i], 0.6, 2); h.ombord = 'gunga'; });
  }
  /** Står hunden kvar på den här sidan? */
  private kvar(i: H) {
    const h = this.v.hundar[i], z = (this.d.vila[2] + this.d.av[i][2]) / 2;
    return !h.ombord && !h.bubbla && h.paMarken && h.z > z;
  }
  /** Huvudet bär bara två. Är vännen redan över kommer hunden aldrig efter på egen hand, till exempel om en bubbla tog den i luften. */
  fel(i: H) {
    return this.lage === 'klar' && this.kvar(i);
  }
  steg() {
    this.tid += DT;
    // Tog en bubbla den som var på väg upp är platsen ledig igen. Och är båda tillbaka på klippan kommer huvudet också dit.
    for (const i of [0, 1] as const) if (this.pa[i] && this.lage === 'vilar' && this.v.hundar[i].ombord !== 'gunga' && !this.skutt.nu[i]) this.pa[i] = false;
    if (this.lage === 'klar' && this.kvar(0) && this.kvar(1) && this.v.hundar[0].z < this.d.vila[2] + 12) (this.lage = 'vilar'), (this.tid = this.ut = this.fas = 0), this.ihop.glom();
    if (this.lage === 'lyfter' && this.tid > 1.2) (this.lage = 'gungar'), (this.tid = 0);
    if (this.lage !== 'gungar') return;
    this.fas += (2 * Math.PI * DT) / (N.varv * this.lugnet.tid);
    const [a, b] = this.lutar, ihop = Math.min(a, b) * 2 + Math.abs(a - b) * 0.45;
    // Ensam får man bara lite fart. Ihop når de ända fram.
    const tak = 0.45 + Math.min(a, b) * 0.8;
    this.ut = klam(this.ut + (this.ut < tak || ihop < 0.1 ? ihop * N.lutar : 0) * 0.5 * DT - N.broms * this.ut * 0.35 * DT, 0.2, 1);
    if (this.ihop.bada) {
      stjarnsmall(this.v, this.bygg, this.ihop.sedan, ...this.hjassa);
      this.ihop.glom();
      this.lage = 'klar';
      this.v.hundar.forEach((h, i) => { h.ombord = ''; this.pa[i] = false; this.y[i] = this.vy[i] = 0; this.skutt.ivag(h, i as H, this.d.av[i], 0.75, 2.4, i ? 0 : 1); });
      this.bygg.hand('dino:flyger', this.hjassa[0], this.hjassa[1], this.hjassa[2]);
      this.bygg.framsteg();
      return;
    }
    // Ensam i luften: ner på jättenäckrosen, som studsar tillbaka en.
    for (const i of [0, 1] as const) if (this.ihop.sedan[i] >= this.ihop.tid && this.ihop.sedan[i] < this.ihop.tid + DT && this.v.hundar[i].ombord) {
      const h = this.v.hundar[i], [x, y, z] = this.d.nackros;
      h.ombord = '';
      this.lugnet.miss();
      this.skutt.ivag(h, i, [x + this.sida(i), y, z], 0.5, 0.6, 0, () => {
        this.bygg.hand('dino:nackros', h.x, h.y, h.z, i);
        this.upp(h, i, 0.9);
      });
    }
    // Har något annat tagit den från huvudet hoppar den upp igen, annars gungar vännen ensam för alltid.
    for (const i of [0, 1] as const) if (this.pa[i] && this.v.hundar[i].ombord !== 'gunga' && !this.v.hundar[i].bubbla && !this.skutt.nu[i]) this.upp(this.v.hundar[i], i, 1.1);
    // Huvudet rör sig medan den är i luften, och den landar där huvudet är då.
    for (const i of [0, 1] as const) {
      const q = this.skutt.nu[i];
      if (!q) this.tillbaka[i] = false;
      else if (this.tillbaka[i]) q.till = this.plats(i);
    }
    this.ihop.steg();
  }
  private tillbaka = [false, false];
  override losta() {
    return this.lage === 'klar' ? ['gungan'] : [];
  }
  override kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    if (this.v.hundar[i].ombord !== 'gunga') return null;
    if (this.lage !== 'gungar') return s;
    const van = this.ihop.svara(i), topp = this.ut > N.ut + 0.08 && this.fram > this.ut * 0.985;
    return { ...s, z: -Math.sign(Math.cos(this.fas)), hopp: +(ledare ? topp && !this.y[i] : van) };
  }
}
