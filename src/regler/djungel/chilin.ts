import { INST } from '../../installningar';
import { klam, vand, type Skuttare } from '../fjallvagar';
import { ga, Lugnet } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kraft, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.chili;

export interface Chiliplan {
  /** Chilibuskarna: där den stora böjer ner dem, och där frukten hamnar. */
  buskar: { x: number; z: number; frukt: [x: number, z: number] }[];
  /** Torrt ris tvärs över stigen. */
  snar: number[];
  /** Gejsrarna mitt i de trånga öppningarna. */
  gejsrar: [x: number, z: number][];
}

/** Chilin gör den lilla snabb och ger den eld i munnen. Elden bränner riset, men gejsrarna släcker den om inte den stora sitter på dem. */
export class Chilin extends Del {
  /** Så långt ner är varje buske böjd, och sekunder tills den har en ny frukt. */
  readonly bojd: number[];
  readonly tom: number[];
  /** Riset: 0 orört, 1 borta. */
  readonly brunnet: number[];
  readonly brinner: boolean[];
  /** Hur mycket varje gejser sprutar, 0–1. */
  readonly sprutar: number[];
  /** Sekunder kvar av elden. */
  kvar = 0;
  hel = N.tid;
  eld = 9;
  readonly lugnet = new Lugnet();
  private kroppar: Kroppen[];
  private holl = -1;

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Chiliplan, bredd: number) {
    super(v, bygg, skutt);
    const klar = bygg.lost('chilin');
    this.bojd = d.buskar.map(() => 0);
    this.tom = d.buskar.map(() => 0);
    this.brunnet = d.snar.map(() => +klar);
    this.brinner = d.snar.map(() => false);
    this.sprutar = d.gejsrar.map(() => 1);
    this.kroppar = d.snar.map((z) => bygg.block({ x: 0, topp: 5, z, b: bredd, h: 5.2, d: 1.3, typ: 'mur' }));
    if (klar) this.kroppar.forEach(({ form }) => form.setEnabled(false));
    d.buskar.forEach(({ x, z }) => bygg.rund(x, 1.6, z, 0.4, 1.7, true));
  }
  override kraft(i: H): Kraft | null {
    return this.kvar > 0 && this.ar(i, 'liten') ? { fart: N.fart } : null;
  }
  /** 3, 2, 1 och 0: glöden tonar ut i tre steg. */
  get styrka() {
    return this.kvar <= 0 ? 0 : Math.min(3, Math.ceil(this.kvar / N.tonar));
  }
  get klar() {
    return this.brunnet.every((b) => b >= 1);
  }
  override grepp() {
    return this.klar ? [] : this.d.buskar.map((b, n) => ({ id: `chili${n}`, x: b.x, z: b.z, r: -3 }));
  }
  private frukten(h: HundLage) {
    return this.d.buskar.findIndex((b, n) => this.bojd[n] > 0.85 && this.tom[n] <= 0 && Math.hypot(h.x - b.frukt[0], h.z - b.frukt[1]) < 1.6);
  }
  override handling(h: HundLage, i: H) {
    return this.ar(i, 'liten') && this.fri(h) && h.paMarken && this.kvar < N.mer && this.frukten(h) >= 0 ? 'chili' : null;
  }
  override gor(h: HundLage, i: H) {
    this.tom[this.frukten(h)] = 1.5;
    this.kvar = this.hel = N.tid * (1 + (this.lugnet.tid - 1) * 2.5);
    this.bygg.hand('dino:chili', h.x, h.y + 0.6, h.z, i);
    this.bygg.framsteg();
  }
  /** Med chili i munnen blir varje skall en låga. */
  override skall(h: HundLage, i: H) {
    if (this.kvar <= 0) return;
    this.eld = 0;
    this.bygg.hand('dino:eld', h.x, h.y + 0.6, h.z, i);
    this.d.snar.forEach((z, n) => {
      if (this.brunnet[n] || this.brinner[n] || h.z < z || h.z - z > N.eld) return;
      this.brinner[n] = true;
      this.lugnet.traff();
      this.bygg.hand('dino:tander', h.x, 1, z, i, n);
      this.bygg.framsteg();
    });
  }
  steg() {
    const { v, d } = this, liten = v.hundar[this.liten], stor = v.hundar[this.stor], nr = d.buskar.findIndex((_, n) => stor.fast === `chili${n}`);
    if (nr >= 0 && nr !== this.holl) this.bygg.hand('dino:bladbojs', d.buskar[nr].x, 1.5, d.buskar[nr].z, this.stor);
    this.holl = nr;
    this.eld += DT;
    // Den vänder sig mot det torra gräset när den sprutar eld.
    const mot = this.nasta < 0 ? 9 : liten.z - d.snar[this.nasta];
    if (this.eld < 0.4 && mot > -1 && mot < N.eld + 1) vand(liten, Math.PI, 14);
    d.buskar.forEach((_, n) => { this.bojd[n] = klam(this.bojd[n] + (n === nr ? DT / N.bojs : -DT / 0.4), 0, 1); this.tom[n] = Math.max(0, this.tom[n] - DT); });
    d.snar.forEach((z, n) => {
      if (!this.brinner[n] || this.brunnet[n] >= 1) return;
      this.brunnet[n] = Math.min(1, this.brunnet[n] + DT / N.brinner);
      if (this.brunnet[n] >= 1) this.kroppar[n].form.setEnabled(false), this.bygg.hand('dino:aska', 0, 0.5, z, undefined, n), this.bygg.framsteg();
    });
    d.gejsrar.forEach(([x, z], n) => {
      const tat = v.hundar.some((h, i) => this.ar(i as H, 'stor') && h.paMarken && !h.bubbla && Math.hypot(h.x - x, h.z - z) < 1.15), fore = this.sprutar[n];
      this.sprutar[n] = klam(this.sprutar[n] + (tat ? -DT / 0.15 : DT / 0.4), 0, 1);
      if (tat && fore === 1) this.bygg.hand('dino:sitter', x, 0.4, z, this.stor, n);
      for (const [i, h] of v.hundar.entries()) if (this.sprutar[n] > 0.5 && !h.bubbla && Math.hypot(h.x - x, h.z - z) < N.gejser && h.y < 3) {
        h.skakar = 1;
        if (i !== this.liten || this.kvar <= 0) continue;
        this.kvar = 0;
        this.lugnet.miss();
        this.bygg.hand('dino:slackt', h.x, h.y + 0.6, h.z, i);
      }
    });
    if (this.kvar <= 0) return;
    this.kvar -= DT;
    if (liten.bubbla) this.kvar = 0;
    if (this.kvar <= 0) (this.kvar = 0), this.klar || this.lugnet.miss(), this.bygg.hand('dino:chilislut', liten.x, liten.y + 0.6, liten.z, this.liten);
  }
  override losta() {
    return this.klar ? ['chilin'] : [];
  }
  override runt(): [number, number, number][] {
    return this.d.buskar.map((b) => [b.x, b.z, 0.4]);
  }
  /** Riset och gejsern som är näst på tur. */
  get nasta() {
    return this.brunnet.findIndex((b) => b < 1);
  }
  private buske() {
    const n = this.nasta;
    return n > 1 ? 1 : 0;
  }
  dit(i: H) {
    const n = this.nasta, b = this.d.buskar[this.buske()], z = this.d.snar[n];
    if (n < 0) return null;
    if (this.ar(i, 'stor')) {
      if (this.kvar <= 0) return { x: b.x + 0.8, z: b.z + 0.9, nara: 0.4, gor: 'hall' as const };
      // Kvar på gejsern tills vännen är säkert förbi.
      const forra = this.d.gejsrar[n - 2], g = forra && this.v.hundar[this.liten].z > forra[1] - N.gejser - 0.3 ? forra : this.d.gejsrar[n - 1];
      return g ? { x: g[0], z: g[1], nara: 0.2 } : { x: 1.4, z: z + 1.6, nara: 0.4 };
    }
    return this.kvar <= 0 ? { x: b.frukt[0], z: b.frukt[1], nara: 0.5, gor: this.bojd[this.buske()] > 0.9 ? 'skall' as const : undefined } : { x: -0.2, z: z + 3, nara: 1, gor: 'skall' as const };
  }
  override kompis(i: H, s: Styrning): Styrning | null {
    const n = this.nasta, h = this.v.hundar[i];
    if (n < 0 || this.kvar <= 0) return null;
    // I full fart: den stora till gejsern som är på tur, och den lilla så långt fram som det är torrt.
    const mal = this.dit(i)!;
    if (this.ar(i, 'liten') && Math.abs(h.x) < 1.2 && this.d.gejsrar.some(([, z]) => h.z > z - 1.4 && h.z < z + 2.4) && n > 0) return ga(s, h, -1.4, h.z > this.d.gejsrar[n - 1][1] + 1.2 ? h.z : h.z - 2, 0.1);
    if (this.ar(i, 'stor')) return ga(s, h, mal.x, mal.z, 0.15);
    const g = this.d.gejsrar[n - 1], z = this.d.snar[n], torrt = !g || h.z < g[1] - 0.5 || this.sprutar[n - 1] < 0.2;
    if (!torrt && h.z > g[1] - 1) return ga(s, h, g[0], g[1] + N.gejser + 0.9, 0.2);
    if (h.z - z > N.eld - 0.4) return ga(s, h, n ? -1.4 : 0, z + N.eld - 1, 0.1);
    return { ...s, formaga: +(!this.brinner[n] && this.eld > 0.6) };
  }
}
