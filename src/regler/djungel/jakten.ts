import { INST } from '../../installningar';
import { klam, mjuk, vand, type Skuttare } from '../fjallvagar';
import { ga } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.jakt;

/**
 * Ett träd som faller över stigen. Över en stock hoppar var och en själv. Den i en lian lyfter den stora genom att ta knoppen i svansen och springa vidare med den.
 * Trädet med fåglarna i böjer sig ner av tyngden, och ett skall får dem att lyfta. Jättens stam faller bakom dem, om båda hoppar.
 */
export interface Jakttrad { typ: 'stock' | 'lian' | 'faglar' | 'jatten'; z: number }
export interface Jaktplan {
  /** Här börjar jakten när båda är förbi, och här ligger stockarna som stänger stigen tills dess. */
  start: number;
  hinder: number;
  /** Den lillas och den storas spår. Tyrannosaurien springer till höger om dem. */
  spar: [number, number];
  trad: Jakttrad[];
  ut: number;
}
/** Var tyrannosaurien springer, räknat från mitten. */
export const REXSPAR = 6.6;

/** Taggen är borta och tyrannosaurien vill leka: den jagar dem genom skogen. Marken skakar när den springer, och då faller träden. */
export class Jakten extends Del {
  lage: 'vantar' | 'reser' | 'springer' | 'bars' | 'dyker' | 'framme' = 'vantar';
  tid = 0;
  /** Hur långt den som springer har kommit, och hur fort det går. */
  z: number;
  fart = 0;
  /** Trädet de är på väg mot. */
  nu = 0;
  /** Så långt har varje träd fallit, och så högt har det lyfts, 0–1. `klart` är de som är förbi. */
  readonly fall: number[];
  readonly upp: number[];
  readonly klart: boolean[];
  readonly missar: number[];
  /** Har den stora lianen i svansen? */
  haller = false;
  /** Så långt åt sidan, sekunder i luften (under noll är på marken) och sekunder sedan knappen, för var och en. */
  readonly sida = [0, 0];
  readonly luft = [-1, -1];
  readonly tryckt = [9, 9];
  /** Tyrannosaurien: hur långt bakom dem den är. */
  avst: number = N.avst;
  private fran: [number, number, number][] = [[0, 0, 0], [0, 0, 0]];
  private zMiss = 0;
  private mur: Kroppen;
  private jatten: Kroppen;

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Jaktplan, bredd: number) {
    super(v, bygg, skutt);
    const klar = bygg.lost('jakten');
    if (klar) this.lage = 'framme', this.tid = 99;
    this.z = klar ? d.ut : d.start - 2;
    this.fall = d.trad.map(() => +klar);
    this.upp = d.trad.map((q) => +(klar && q.typ !== 'stock' && q.typ !== 'jatten'));
    this.klart = d.trad.map(() => klar);
    this.missar = d.trad.map(() => 0);
    this.mur = bygg.block({ x: 0, topp: 3.4, z: d.hinder, b: bredd, h: 3.6, d: 1.6, typ: 'mur' });
    this.mur.form.setEnabled(!klar);
    this.jatten = bygg.block({ x: 0, topp: 3.4, z: d.trad.at(-1)!.z, b: bredd, h: 3.6, d: 2.2, typ: 'mur' });
    this.jatten.form.setEnabled(klar);
  }
  /** Så mycket lättare är trädet, efter varje miss där. */
  latt(k = this.nu) {
    return 1 + N.latt * (this.missar[k] ?? 0);
  }
  /** Nästa träd av den sorten. Två träd tätt ihop går att sköta på en gång. */
  nasta(typ: Jakttrad['typ']) {
    return this.d.trad.findIndex((q, k) => k >= this.nu && q.typ === typ && !this.klart[k]);
  }
  /** Här hänger lianens knopp innan den stora tar den. */
  knopp(k: number) {
    return this.d.trad[k].z + N.knopp;
  }
  get pagar() {
    return this.lage !== 'vantar' && this.lage !== 'framme';
  }
  /** Tyrannosauriens plats medan de springer. */
  get rexen(): [x: number, z: number] {
    return [REXSPAR, this.z + this.avst];
  }
  private nr(i: H) {
    return this.ar(i, 'liten') ? 0 : 1;
  }
  hojd(n: number) {
    const f = this.luft[n] / N.hopp[1];
    return f < 0 || f > 1 ? 0 : 4 * N.hopp[0] * f * (1 - f);
  }
  override styr(h: HundLage, i: H, s: Styrning): boolean {
    if (h.ombord !== 'jakt') return false;
    const n = this.nr(i), [x0, y0, z0] = [h.x, h.y, h.z], hem = this.d.spar[n], fram = n ? 0.5 : -0.5;
    let x = hem, y = 0, z = this.z + fram, vinkel = Math.PI;
    this.tryckt[n] = s.formaga > 0 ? 0 : this.tryckt[n] + DT;
    h.snurr = 0;
    if (this.lage === 'reser') {
      // Först vänder de sig om och ser vem som reser sig. Sedan backar de till var sitt spår.
      const f = mjuk(klam((this.tid - 0.4) / 1.4, 0, 1)), [fx, fy, fz] = this.fran[i];
      (x = fx + (hem - fx) * f), (y = fy * (1 - f)), (z = fz + (z - fz) * f);
      vinkel = this.tid < N.reser - 0.7 ? 0.4 : Math.PI;
    } else if (this.lage === 'bars') {
      // De studsar mot stammen, upp på nosen, och bärs tillbaka en bit.
      const f = this.tid / N.bars, [fx, fy, fz] = this.fran[i], nx = REXSPAR - 1.2 + (n ? 0.9 : -0.9), ny = 3.1, a = mjuk(klam(f / 0.28, 0, 1)), b = mjuk(klam((f - 0.76) / 0.24, 0, 1)), nz = this.z + 1.6;
      x = fx + (nx - fx) * a + (hem - nx) * b;
      y = (fy + (ny - fy) * a) * (1 - b) + Math.sin(a * Math.PI) * 1.1 * +(a < 1) + Math.sin(b * Math.PI) * 0.7 * +(b > 0);
      z = fz + (nz - fz) * a + (this.z + fram - nz) * b;
      vinkel = f < 0.76 ? Math.PI * 0.8 : Math.PI;
      if (a < 1) h.snurr = -a * Math.PI * 2;
      this.sida[n] = 0;
      this.luft[n] = -1;
    } else {
      this.sida[n] = klam(this.sida[n] + s.x * 5.2 * DT * +(this.lage === 'springer'), -N.sida, N.sida);
      if (this.luft[n] >= 0) this.luft[n] += DT;
      if (this.luft[n] > N.hopp[1]) this.luft[n] = -1;
      if (s.hopp > 0 && this.luft[n] < 0 && this.lage === 'springer') this.luft[n] = 0, h.antalHopp++, this.bygg.hand('dino:skutt', h.x, h.y, h.z, i);
      if (this.lage === 'springer' && s.formaga > 0) this.tryck(n, h, i);
      if (n) this.hall(s.hallerFormaga);
      x = hem + this.sida[n];
      y = this.hojd(n);
      if (this.lage === 'dyker') {
        // Det sista språnget: en lång båge under stammen, med en kullerbytta på slutet.
        const f = klam(this.tid / N.dyker, 0, 1), [, fy] = this.fran[i];
        y = fy * (1 - f) + Math.sin(f * Math.PI) * 1.3;
        h.snurr = mjuk(klam((f - 0.35) / 0.6, 0, 1)) * Math.PI * 2;
      }
    }
    Object.assign(h, { x, y, z, vx: (x - x0) / DT, vy: (y - y0) / DT, vz: (z - z0) / DT, paMarken: y < 0.02, fast: '', hallerFormaga: s.hallerFormaga });
    vand(h, vinkel, 9);
    return true;
  }
  private tryck(n: number, h: HundLage, i: H) {
    h.antalFormaga++;
    const k = this.nasta('faglar'), q = this.d.trad[k], latt = this.latt(k);
    // Fåglarna hör henne på långt håll, men först när de har satt sig.
    if (n || !q || this.upp[k] > 0) return;
    const bort = this.z - q.z;
    if (bort > N.horn[0] / latt && bort < N.horn[1] * latt && this.fall[k] >= 0.7) this.skram(k, i);
  }
  private skram(k: number, i?: H) {
    this.upp[k] = 0.01;
    this.bygg.hand('dino:faglar', 0, 2, this.d.trad[k].z, i);
    this.bygg.framsteg();
  }
  /** Den stora tar knoppen i farten och håller den tills de är förbi. Släpper hon sjunker stammen ner igen. */
  private hall(nere: boolean) {
    const k = this.nu, q = this.d.trad[k];
    if (!q || q.typ !== 'lian') return void (this.haller = false);
    const bort = this.z - this.knopp(k);
    if (!this.haller && nere && this.tryckt[1] < 0.6 * this.latt() && bort < N.tag[0] * this.latt() && bort > -N.tag[1] * this.latt() && this.fall[k] >= 0.5) {
      this.haller = true;
      this.bygg.hand('dino:grabbar', this.d.spar[1], 1, this.z, this.stor);
      this.bygg.framsteg();
    }
    if (this.haller && !nere) this.haller = false;
  }
  steg() {
    const { d, v } = this, trad = d.trad;
    if (this.lage === 'framme') return void (this.tid += DT);
    if (this.lage === 'vantar') {
      if (!v.hundar.every((h) => this.fri(h) && h.paMarken && h.z < d.start && h.z > d.hinder - 0.5)) return;
      v.hundar.forEach((h, i) => { this.fran[i] = [h.x, h.y, h.z]; h.ombord = 'jakt'; });
      this.byt('reser');
      this.bygg.framsteg();
      return this.bygg.hand('dino:vaknar', 0, 3, d.start);
    }
    const fore = this.tid;
    this.tid += DT;
    const nar = (t: number) => fore < t && this.tid >= t;
    if (this.lage === 'reser') {
      if (nar(1.5)) this.bygg.hand('dino:kliver', REXSPAR, 0.4, d.start + 4);
      if (nar(2.3)) this.bygg.hand('dino:leker', REXSPAR, 4, d.start + 3);
      if (nar(2.6)) this.bygg.hand('dino:stockarna', 0, 1, d.hinder), this.mur.form.setEnabled(false);
      if (this.tid >= N.reser) this.byt('springer'), (this.fart = 2), this.bygg.hand('dino:springer', REXSPAR, 2, this.z + 5), this.bygg.framsteg();
      return;
    }
    if (this.lage === 'bars') {
      // Den backar med dem på nosen och ger dem en ny chans.
      const f = klam((this.tid / N.bars - 0.24) / 0.5, 0, 1);
      this.z = this.zMiss + N.tillbaka * mjuk(f);
      this.avst += (3.4 - this.avst) * Math.min(1, 6 * DT);
      if (nar(N.bars * 0.24)) this.bygg.hand('dino:nosen', REXSPAR, 3, this.z + 2);
      if (this.tid >= N.bars) this.byt('springer'), (this.fart = 3), (this.tryckt[0] = this.tryckt[1] = 9), this.bygg.framsteg();
      return;
    }
    if (this.lage === 'dyker') {
      const f = klam(this.tid / N.dyker, 0, 1), k = trad.length - 1;
      this.z = this.zMiss + (d.ut - this.zMiss) * (1 - (1 - f) ** 1.5);
      this.avst += (trad[k].z + 6.2 - this.z - this.avst) * Math.min(1, 5 * DT);
      this.fall[k] = klam(0.72 + f * 0.6, 0, 1);
      if (nar(N.dyker * 0.47)) this.bygg.hand('dino:jatten', 0, 1, trad[k].z), this.jatten.form.setEnabled(true);
      if (this.tid < N.dyker) return;
      v.hundar.forEach((h) => { h.ombord = ''; h.snurr = 0; h.paMarken = true; h.y = 0; h.vx = h.vy = h.vz = 0; });
      this.byt('framme');
      this.bygg.hand('dino:puss', REXSPAR, 3, trad[k].z);
      return this.bygg.framsteg();
    }
    const [f0, f1] = N.fart, k = this.nu, q = trad[k], vill = (f0 + ((f1 - f0) * k) / (trad.length - 1)) / (0.55 + 0.45 * this.latt());
    this.fart += (vill - this.fart) * Math.min(1, 2.6 * DT);
    this.z -= this.fart * DT;
    this.avst += (N.avst - this.avst) * Math.min(1, 1.3 * DT);
    trad.forEach((t, m) => {
      const bort = this.z - t.z;
      if (this.fall[m] || bort < N.faller[0]) {
        if (!this.fall[m]) this.bygg.hand(t.typ === 'faglar' ? 'dino:satter' : 'dino:knaket', t.typ === 'faglar' ? 3 : -8, 5, t.z, undefined, m);
        // Jätten faller långsamt och väntar in dem, så att det alltid är i sista sekunden.
        const fore2 = this.fall[m], f2 = t.typ === 'jatten' ? klam((1 - (bort - 1) / N.faller[0]) * 0.72, 0.01, 0.72) : klam(fore2 + DT / N.faller[1], 0, 1);
        this.fall[m] = Math.max(fore2, f2);
        if (fore2 < 1 && this.fall[m] >= 1) this.bygg.hand('dino:dunsar', this.d.spar[1], 0.4, t.z, undefined, m);
      }
      if (t.typ === 'lian' && !this.klart[m]) this.upp[m] = klam(this.upp[m] + (m === k && this.haller ? DT / N.lyfter : -DT / 0.7), 0, 1);
      if (t.typ === 'faglar' && this.upp[m]) this.upp[m] = klam(this.upp[m] + DT / N.lyfter, 0, 1);
    });
    if (!q) return;
    const bort = this.z - q.z;
    // Den som har missat gång på gång får hjälp: tyrannosaurien sträcker fram nosen och lyfter undan trädet.
    if (this.missar[k] >= N.sjalv && bort < 7 && !this.klart[k] && q.typ !== 'jatten') return this.forbi(k, true);
    if (bort > (q.typ === 'jatten' ? 1.6 : 0.7)) return;
    const ok = q.typ === 'stock' || q.typ === 'jatten' ? this.luft.every((t) => t >= 0) || this.missar[k] >= N.sjalv : this.upp[k] > 0.45;
    if (ok) return this.forbi(k);
    // Den som är precis för sen får en tiondel till.
    if (bort > (q.typ === 'jatten' ? 0.7 : -0.2) && (q.typ === 'stock' || q.typ === 'jatten')) return;
    this.missar[k]++;
    this.zMiss = this.z;
    v.hundar.forEach((h, i) => { this.fran[i] = [h.x, h.y, h.z]; });
    this.haller = false;
    this.byt('bars');
    this.bygg.hand('dino:krock', this.d.spar[1], 1, q.z, undefined, k);
  }
  private forbi(k: number, hjalp = false) {
    const q = this.d.trad[k];
    this.klart[k] = true;
    if (hjalp) this.bygg.hand('dino:hjalper', REXSPAR - 2, 2, q.z, undefined, k);
    if (q.typ !== 'stock' && q.typ !== 'jatten') this.upp[k] = Math.max(this.upp[k], 0.6);
    this.bygg.framsteg();
    if (q.typ === 'jatten') {
      this.zMiss = this.z;
      this.v.hundar.forEach((h, i) => { this.fran[i] = [h.x, h.y, h.z]; });
      this.byt('dyker');
      return this.bygg.hand('dino:dyker', 0, 1, this.z);
    }
    this.bygg.hand('dino:forbi', 0, 1, q.z, undefined, k);
    this.avst += 1.6;
    this.nu++;
  }
  private byt(l: Jakten['lage']) {
    this.lage = l;
    this.tid = 0;
  }
  override losta() {
    return this.lage === 'framme' ? ['jakten'] : [];
  }
  dit(i: H) {
    return this.lage === 'vantar' ? { x: this.d.spar[this.nr(i)], z: this.d.start - 1.6, nara: 0.5 } : null;
  }
  override kompis(i: H, s: Styrning): Styrning | null {
    const h = this.v.hundar[i], n = this.nr(i);
    if (h.ombord !== 'jakt') return this.lage === 'vantar' && this.fri(h) && h.z < this.d.start && h.z > this.d.hinder ? ga(s, h, this.d.spar[n], this.d.start - 1.6, 0.4) : null;
    const k = this.nu, q = this.d.trad[k], ut: Styrning = { ...s, x: klam(-this.sida[n], -1, 1) * 0.5, z: -1 };
    if (this.lage !== 'springer' || !q) return ut;
    const bort = this.z - q.z, tid = bort / Math.max(4, this.fart);
    if (q.typ === 'stock' || q.typ === 'jatten') return { ...ut, hopp: +(this.luft[n] < 0 && tid < (q.typ === 'stock' ? 0.5 : 0.62)), hallerHopp: true };
    const f = this.nasta('faglar');
    if (!n) return { ...ut, formaga: +(f >= 0 && !this.upp[f] && this.fall[f] >= 0.7 && this.z - this.d.trad[f].z < N.horn[1] * 0.85 && this.v.stegNr % 12 === 0) };
    if (q.typ !== 'lian') return ut;
    const grip = this.z - this.knopp(k) < N.tag[0] * 0.8;
    return { ...ut, formaga: +(grip && !this.haller && this.v.stegNr % 12 === 0), hallerFormaga: grip };
  }
}
