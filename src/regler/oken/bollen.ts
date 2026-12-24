import { INST } from '../../installningar';
import { ga } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { Varld } from '../varld';

const DT = INST.steg, N = INST.oken.boll;

/** Skalbaggens boll. Den är stor som ett hus och går bara att rulla tillsammans, uppför en dyn. På andra sidan ramlar den ner tätt intill, och då går det att hoppa över på den. */
export interface Bollplan {
  x: number;
  r: number;
  /** Där den ligger från början, där backen börjar, krönet och där den landar. */
  z: number;
  fot: number;
  kron: number;
  topp: number;
  slut: number;
  /** Benen uppe på den, när den ligger på andra sidan. */
  ben: [x: number, y: number, z: number][];
}
export class Bollen {
  z: number;
  y: number;
  /** Hur långt den har rullat, i meter, för bilden. */
  rullat = 0;
  /** Vilka som trycker just nu. */
  readonly trycker: [boolean, boolean] = [false, false];
  lage: 'ligger' | 'faller' | 'framme' = 'ligger';
  /** Sekunder i läget. */
  tid = 0;
  private fart = 0;
  /** Sekunder sedan var och en tryckte på den. */
  private tryckte = [9, 9];
  private kropp: Kroppen;
  private toppen: Kroppen;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Bollplan) {
    this.z = d.z;
    // Är benen redan tagna ligger den kvar där den landade.
    if (this.tagna) (this.z = d.slut), (this.lage = 'framme');
    this.y = this.mark(this.z);
    this.kropp = bygg.rund(d.x, this.y + d.r * 1.62, this.z, d.r * 0.9, d.r * 1.62, true);
    this.toppen = bygg.rund(d.x, this.y + d.r * 2, this.z, d.r * 0.56, d.r * 1.2, true);
    this.stall();
  }
  get tagna() {
    const { godis } = this.v.bana;
    return this.d.ben.every(([x, , z]) => this.v.godis.has(godis.findIndex((g) => g.x === x && g.z === z)));
  }
  /** Markens höjd under bollen. */
  mark(z: number) {
    const { fot, kron, topp } = this.d;
    return z < kron - 0.01 ? 0 : z > fot ? 0 : (topp * (fot - z)) / (fot - kron);
  }
  private stall() {
    const { x, r } = this.d;
    this.kropp.form.setTranslation({ x, y: this.y + r * 0.81, z: this.z });
    this.toppen.form.setTranslation({ x, y: this.y + r * 1.4, z: this.z });
  }
  steg(styr: readonly [Styrning, Styrning]) {
    const { d, v } = this;
    this.tid += DT;
    if (this.lage === 'faller') {
      const f = Math.min(1, this.tid / N.fall), fore = this.z;
      this.z = d.kron + (d.slut - d.kron) * f;
      this.y = d.topp * (1 - f * f);
      this.rullat += fore - this.z;
      if (f >= 1) (this.lage = 'framme'), (this.tid = 0), (this.y = 0), this.bygg.hand('oken:bollduns', d.x, 0.3, this.z), this.bygg.framsteg();
      return this.stall();
    }
    if (this.lage !== 'ligger') return;
    v.hundar.forEach((h, i) => {
      const r = v.typer[i].kropp.radie, dz = h.z - this.z;
      this.trycker[i] = !h.ombord && !h.bubbla && dz > d.r * 0.5 && Math.hypot(h.x - d.x, dz) < d.r * 0.9 + r + 0.35 && h.y < this.mark(h.z) + 1 && styr[i].z < -0.35;
      if (this.trycker[i]) h.knuffar = true;
      this.tryckte[i] = this.trycker[i] ? 0 : this.tryckte[i] + DT;
    });
    const bada = this.trycker[0] && this.trycker[1];
    if (!bada && this.trycker.some(Boolean) && v.stegNr % 50 === 0) this.bygg.hand('oken:bollstretar', d.x, 1, this.z + d.r);
    this.fart += ((bada ? N.fart : 0) - this.fart) * Math.min(1, 6 * DT);
    if (this.fart < 0.02) return;
    this.z -= this.fart * DT;
    this.rullat += this.fart * DT;
    this.y = this.mark(this.z);
    if (v.stegNr % 24 === 0) this.bygg.hand('oken:bollrullar', d.x, 0.4, this.z);
    if (this.z < d.kron + 0.5) (this.lage = 'faller'), (this.tid = 0), this.bygg.hand('oken:bollover', d.x, d.topp, this.z);
    this.stall();
  }
  /** Trycker spelaren på bollen kommer datorns hund och hjälper till, och följer med hela vägen upp. */
  kompis(i: 0 | 1, s: Styrning, ledare: boolean): Styrning | null {
    const van = i ? 0 : 1, h = this.v.hundar[i], { x, r } = this.d;
    if (ledare || this.lage !== 'ligger' || this.tryckte[van] > 2.5) return null;
    const sida = this.v.hundar[van].x > x ? -0.75 : 0.75, bak = this.z + r * 0.9 + 0.35;
    if (h.z < bak - 0.4) return ga(s, h, x + Math.sign(h.x - x || sida) * (r + 1.1), bak + 0.8);
    return Math.abs(h.x - x - sida) < 0.5 && h.z < bak + 0.8 ? { ...s, x: (x + sida - h.x) * 0.8, z: -1 } : ga(s, h, x + sida, bak + 0.1, 0.1);
  }
  runt(): [number, number, number][] {
    return [[this.d.x, this.z, this.d.r * 0.9]];
  }
}
