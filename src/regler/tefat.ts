import { INST } from '../installningar';
import type { Rymd } from './rymd';
import { klam, latt, mjuk, skutt, type H, type P3, vrid } from './rymdtal';
import type { Styrning } from './styrning';
import type { HundLage } from './varld';

/**
 * Tefatet: en rund månsten som svävar. Echo sitter baklänges och är motorn, för varje skall knuffar det framåt.
 * Kåda håller fast det med svansen, så att det inte far hem igen, och styr med spaken. Släpper han glider det tillbaka.
 */
const { rymd: { tefat: I }, steg: DT } = INST;
export interface Tefatdata {
  id: string;
  x: number;
  /** Där det ligger vid den nära kanten och vid den bortre. */
  z: [number, number];
  /** Tassarna i marken där var och en hoppar på, och där de landar. */
  pa: [[number, number], [number, number]];
  av: [P3, P3];
  /** Stenar som svävar i vägen. Det glider runt dem. */
  stenar: [x: number, z: number, r: number][];
}
export type Tefatlage = 'vantar' | 'seglar' | 'framme' | 'klar';

export class Tefat {
  lage: Tefatlage = 'vantar';
  x: number;
  z: number;
  /** Hur högt det svävar, och farten framåt och i sidled. */
  y = 0;
  v = 0;
  vx = 0;
  /** Sekunder som var och en har suttit på det. */
  readonly pa: [number, number] = [0, 0];
  readonly sprang: [{ fran: P3; till: P3; av: boolean; f: number } | null, { fran: P3; till: P3; av: boolean; f: number } | null] = [null, null];
  /** Sekunder sedan Echo knuffade det framåt, och sedan han for iväg för att ingen höll i. */
  rekyl = 9;
  /** Så många gånger har det singlat hela vägen tillbaka. För varje gång drar det svagare hemåt. */
  missar = 0;
  private bort = 0;
  snubbel = 9;
  constructor(private r: Rymd, readonly d: Tefatdata) {
    const klar = r.bygg.lost(d.id);
    this.x = d.x;
    this.z = d.z[klar ? 1 : 0];
    if (klar) this.lage = 'klar';
  }
  get halls() {
    return this.r.v.hundar[this.r.kada].fast === this.d.id;
  }
  /** Var tassarna är: Echo bak till vänster och Kåda fram till höger. */
  sate(i: H): P3 {
    const echo = i === this.r.echo, hal = echo && this.snubbel < 0.7 ? Math.sin((this.snubbel / 0.7) * Math.PI) * 0.45 : 0;
    return [this.x + (echo ? -0.55 : 0.6), I.topp + this.y, this.z + (echo ? 0.5 : -0.35) - hal];
  }
  handling(h: HundLage, i: H) {
    const [x, z] = this.d.pa[i];
    return this.lage === 'vantar' && !this.pa[i] && !this.sprang[i] && Math.hypot(h.x - x, h.z - z) < 1.6 ? this.d.id : null;
  }
  /** Så långt är det från en hund till dess plats, eller 0 om den redan är med. */
  langt(i: H) {
    const h = this.r.v.hundar[i], [x, z] = this.d.pa[i];
    return h.ombord === this.d.id ? 0 : Math.hypot(h.x - x, h.z - z);
  }
  gor(h: HundLage, i: H, id: string) {
    if (id !== this.d.id) return false;
    this.sprang[i] = { fran: [h.x, h.y, h.z], till: this.sate(i), av: false, f: 0 };
    Object.assign(h, { ombord: id, vx: 0, vy: 0, vz: 0, fast: '', knuffar: false });
    this.r.bygg.hand('rymd:kliver', h.x, h.y + 0.5, h.z, i);
    return true;
  }
  /** Echo skällde. Ljudet for bakåt, och tefatet far framåt om någon håller i det. */
  skall() {
    const { hand } = this.r.bygg, [x, y, z] = this.sate(this.r.echo);
    if (this.lage !== 'seglar' || !this.halls) return (this.snubbel = 0), hand('rymd:snubblar', x, y + 0.4, z, this.r.echo);
    this.v = Math.min(I.max, this.v + I.knuff);
    this.rekyl = 0;
    hand('rymd:rekyl', x, y + 0.3, z + 0.9);
  }
  styr(h: HundLage, i: H, s: Styrning) {
    if (h.ombord !== this.d.id) return false;
    const { bygg, kada } = this.r, q = this.sprang[i], forr = h.y;
    if (q) {
      q.f = Math.min(1, q.f + DT / 0.75);
      const [x, y, z] = skutt(q.fran, q.av ? q.till : this.sate(i), mjuk(q.f), 1.1);
      Object.assign(h, { x, y, z, vx: 0, vz: 0, vy: ((y - forr) / DT) * 0.5, paMarken: false });
      h.vinkel += vrid(h.vinkel, q.av ? Math.PI : this.at(i)) * Math.min(1, DT * 8);
      if (q.f < 1) return true;
      this.sprang[i] = null;
      if (q.av) return Object.assign(h, { ombord: '', y: q.till[1], vy: 0, paMarken: true, lutar: undefined, over: undefined }), true;
      this.pa[i] = DT;
      bygg.hand('rymd:pa', x, y, z, i);
      return true;
    }
    this.pa[i] += DT;
    // Innan det har lagt ut går det att hoppa av igen.
    if (s.hopp > 0 && this.lage === 'vantar') return this.av(h, i, [this.d.pa[i][0], 0, this.d.pa[i][1]]), true;
    bygg.knapp(i, s);
    h.fast = i === kada && h.hallerFormaga && this.lage !== 'framme' ? this.d.id : '';
    const [x, y, z] = this.sate(i);
    Object.assign(h, { x, y, z, vx: 0, vz: 0, vy: 0, paMarken: true, knuffar: false, lutar: -this.vx * 0.05, over: 0 });
    h.vinkel += vrid(h.vinkel, this.at(i)) * Math.min(1, DT * 8);
    return true;
  }
  /** Echo sitter baklänges. Kåda tittar framåt. */
  private at(i: H) {
    return i === this.r.echo ? 0.12 : Math.PI;
  }
  private av(h: HundLage, i: H, till: P3) {
    this.pa[i] = 0;
    h.fast = '';
    this.sprang[i] = { fran: [h.x, h.y, h.z], till, av: true, f: 0 };
  }
  steg(styr: readonly [Styrning, Styrning]) {
    const { v, bygg, kada } = this.r, { z: [fran, till], stenar } = this.d;
    this.rekyl += DT;
    this.snubbel += DT;
    const uppe = this.lage === 'seglar' ? I.hojd : 0;
    this.y += (uppe - this.y) * Math.min(1, DT * 3);
    if (this.lage === 'vantar') {
      if (this.pa.every((q) => q > 0.35)) (this.lage = 'seglar'), bygg.framsteg(), bygg.hand('rymd:lattar', this.x, 0.4, this.z);
      return;
    }
    if (this.lage === 'framme') {
      if (v.hundar.every((h) => h.ombord !== this.d.id)) (this.lage = 'klar'), bygg.framsteg();
      return;
    }
    if (this.lage === 'klar') return;
    const { halls } = this;
    this.v -= this.v * I.broms * DT + (halls ? 0 : I.hem * (1 - 0.75 * latt(this.missar)) * DT);
    this.v = Math.max(this.v, -I.hemfart);
    this.vx += ((halls ? klam(styr[kada].x, -1, 1) * I.sida : 0) - this.vx) * Math.min(1, DT * 4);
    this.z = Math.max(till, this.z - this.v * DT);
    this.x = klam(this.x + this.vx * DT, this.d.x - I.bred, this.d.x + I.bred);
    // Framme vid en kant dras det in till mitten av den.
    const kvar = this.z - till;
    if (kvar < 5) this.x += (this.d.x - this.x) * Math.min(1, DT * (1.2 + (5 - kvar)));
    for (const [x, z, r] of stenar) {
      const dx = this.x - x || 0.01, dz = this.z - z, d = Math.hypot(dx, dz), minst = r + I.r;
      if (d >= minst) continue;
      this.x += Math.sign(dx) * Math.min(minst - d, 4 * DT);
      this.v = Math.min(this.v, 1.8);
    }
    this.bort = Math.max(this.bort, fran - this.z);
    if (this.z > fran) {
      if (this.bort > 1.5) this.missar++;
      this.bort = 0;
      if (this.v < -0.8) bygg.hand('rymd:bollduns', this.x, 0, this.z);
      this.z = fran;
      this.v = 0;
    }
    if (this.z > till) return;
    this.lage = 'framme';
    this.v = this.vx = 0;
    bygg.framsteg();
    bygg.hand('rymd:landar', this.x, 0, this.z);
    v.hundar.forEach((h, i) => this.av(h, i as H, this.d.av[i]));
  }
  losta() {
    return this.lage === 'klar' ? [this.d.id] : [];
  }

  /** Datorns hund: Kåda håller i och styr mot godiset, och Echo skäller i lugn takt när någon håller i. */
  kompis(i: H, s: Styrning): Styrning | null {
    const { v, kada } = this.r, h = v.hundar[i];
    if (h.ombord !== this.d.id) return null;
    if (this.sprang[i]) return s;
    // Gick vännen någon annanstans hoppar den av och följer med.
    if (this.lage !== 'seglar') return this.lage === 'vantar' && this.langt(i ? 0 : 1) > 6 ? { ...s, hopp: 1 } : s;
    if (i !== kada) return { ...s, formaga: (this.halls ? this.rekyl > 1.05 : this.snubbel > 2.6 && this.rekyl > 2.6) ? 1 : 0 };
    const sten = this.d.stenar.find(([x, z, r]) => z < this.z && z > this.z - 6 && Math.abs(this.x - x) < r + I.r + 0.2);
    const g = v.bana.godis.find((q, n) => !v.godis.has(n) && q.scen === 3 && Math.abs(q.x - this.d.x) < I.bred + 0.5 && q.z < this.z - 0.3 && q.z > this.z - 7 && q.z > this.d.z[1]);
    const mal = sten ? sten[0] + (this.x < sten[0] ? -1 : 1) * (sten[2] + I.r + 0.6) : g ? g.x : this.x;
    return { ...s, hallerFormaga: true, x: klam((mal - this.x) * 1.2, -1, 1) };
  }
}
