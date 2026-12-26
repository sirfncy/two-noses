import { INST } from '../installningar';
import { bort, klam, type H } from './skogsmorker';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Lövvallen: vinden har blåst ihop löven till en hög vall mellan två halvor av en fallen bok. Framför den ligger två stora röksvampar.
 * Landar någon på den ena yr löven på den sidan upp, och så singlar de ner igen. Landar båda nästan samtidigt far alltihop i väg.
 */
const U = INST.skog.lovvall, DT = INST.steg;

export interface Lovvall {
  id: string;
  /** Glipan mellan stammarna som löven fyller, var den ligger, hur hög den är och hur tjock. */
  x0: number; x1: number; z: number; topp: number; d: number;
  /** Röksvamparna: den lillas till vänster och den storas till höger. x, z, radie och ovansida. */
  bollar: readonly [x: number, z: number, r: number, topp: number][];
}
/** Så tungt svampen fjädrar, så här många sekunder efter att någon landade på den: 1 är ihoptryckt. */
export const fjadrar = (t: number) => (t < 1.6 ? Math.exp(-t * 3.4) * Math.cos(t * 15) : 0);

export class LovvallLage {
  /** Sekunder sedan varje röksvamp puffade, och sekunder kvar som löven ovanför den är i luften. */
  readonly tid = [99, 99];
  readonly kvar = [0, 0];
  /** Svamparnas ovansidor just nu. */
  readonly y: number[];
  klar: boolean;
  /** Hur mycket av vallen som har blåst bort, från 0 till 1. */
  oppen: number;
  missar = 0;
  /** Den som tar sats upp på en svamp med handlingsknappen: vilken, varifrån och hur länge. */
  readonly sats: [Sats, Sats] = [null, null];
  /** Så högt varje hund har varit sedan den lämnade marken. */
  private hogst = [0, 0];
  private vall: Kroppen;
  private kropp: Kroppen[];
  constructor(readonly d: Lovvall, private v: Varld, private bygg: Byggare) {
    this.klar = bygg.lost(d.id);
    this.oppen = +this.klar;
    this.y = d.bollar.map((q) => q[3]);
    // Högre än löven, så att ingen tar sig över från sin väns rygg.
    this.vall = bygg.block({ x: (d.x0 + d.x1) / 2, topp: 3.4, z: d.z, b: d.x1 - d.x0, h: 3.6, d: d.d, typ: 'mur' });
    this.vall.form.setEnabled(!this.klar);
    this.kropp = d.bollar.map(([x, z, r, topp]) => bygg.rund(x, topp, z, r * 0.9, topp + 0.2, true));
  }
  /** Så länge är löven i luften efter en puff. För varje miss singlar de lite längre. */
  get svavar() {
    return Math.min(U.mest, U.svavar + U.mer * this.missar);
  }
  /** Svampen hunden står på eller är på väg upp på, eller -1. */
  pa(i: H) {
    const h = this.v.hundar[i];
    return this.sats[i]?.n ?? (h.bubbla ? -1 : this.d.bollar.findIndex(([x, z, r], n) => bort(h, x, z) < r + 0.25 && h.y > this.y[n] - 0.2));
  }
  /** Svampen den står vid, den som är närmast, eller -1. */
  vid(i: H) {
    const h = this.v.hundar[i], uppe = this.pa(i), [a, b] = this.d.bollar.map(([x, z, r]) => bort(h, x, z) - r);
    return uppe >= 0 ? uppe : Math.min(a, b) > U.nara ? -1 : a <= b ? 0 : 1;
  }
  /** Svampen hunden kan ta sats upp på: den den står vid, om inte vännen redan är där. */
  ledig(h: HundLage, i: H) {
    const n = this.vid(i);
    return this.klar || this.sats[i] || !h.paMarken || h.bubbla || h.ombord || n < 0 || this.pa(i ? 0 : 1) === n ? -1 : n;
  }
  gor(h: HundLage, i: H) {
    const n = this.ledig(h, i);
    if (n < 0) return;
    this.sats[i] = { n, fran: [h.x, h.y, h.z], tid: 0 };
    this.bygg.hand('skog:hoppar', h.x, h.y, h.z, i);
  }
  /** Språnget upp på svampen. */
  styr(h: HundLage, i: H) {
    const q = this.sats[i];
    if (!q) return false;
    if (h.bubbla) return (this.sats[i] = null), false;
    q.tid += DT;
    const [x, z] = this.d.bollar[q.n], f = klam(q.tid / U.sprang), [x0, y0, z0] = q.fran, y1 = this.y[q.n], hojd = U.hojd * 4;
    Object.assign(h, {
      x: x0 + (x - x0) * f, y: y0 + (y1 - y0) * f + hojd * f * (1 - f), z: z0 + (z - z0) * f, paMarken: f >= 1, knuffar: false,
      vx: f < 1 ? (x - x0) / U.sprang : 0, vy: f < 1 ? (y1 - y0 + hojd * (1 - 2 * f)) / U.sprang : 0, vz: f < 1 ? (z - z0) / U.sprang : 0,
    });
    if (f < 1) return true;
    this.sats[i] = null;
    this.hogst[i] = h.y;
    this.puff(q.n, i);
    return true;
  }
  private puff(n: number, i: H) {
    const { d: { bollar, x0, x1, z }, bygg } = this, [x, bz] = bollar[n], annan = 1 - n;
    if (this.tid[n] < 0.2) return;
    this.tid[n] = 0;
    if (this.klar) return bygg.hand('skog:puff', x, 0.8, bz, i);
    this.kvar[n] = this.svavar;
    bygg.hand('skog:poff', x, 0.8, bz, i, n);
    if (this.kvar[annan] <= 0) return;
    this.klar = true;
    bygg.framsteg();
    bygg.hand('skog:lovvall', (x0 + x1) / 2, 1, z);
  }
  steg() {
    const { d: { bollar }, v } = this;
    v.hundar.forEach((h, k) => {
      const i = k as H;
      if (this.sats[i]) return;
      if (!h.paMarken) return void (this.hogst[i] = Math.max(this.hogst[i], h.y));
      const n = this.pa(i), fall = this.hogst[i] - h.y;
      this.hogst[i] = h.y;
      if (n >= 0 && fall > U.fall) this.puff(n, i);
    });
    bollar.forEach(([x, z, , topp], n) => {
      this.tid[n] += DT;
      const fore = this.y[n];
      this.y[n] = topp * (1 - U.ihop * fjadrar(this.tid[n]));
      if (this.y[n] !== fore) {
        this.kropp[n].form.setTranslation({ x, y: this.y[n] - (topp + 0.2) / 2, z });
        // Den som står på svampen följer med när den fjädrar.
        v.hundar.forEach((h, k) => { if (h.paMarken && !h.bubbla && !this.sats[k] && this.pa(k as H) === n && Math.abs(h.y - fore) < 0.12) h.y = this.y[n]; });
      }
      if (this.kvar[n] <= 0) return;
      this.kvar[n] -= DT;
      if (this.kvar[n] > 0 || this.klar) return;
      // Löven hann falla. Försökte båda, men inte samtidigt, är nästa gång lite lättare. Det märks inte.
      if (this.tid[1 - n] < U.forsok) this.missar++;
      this.bygg.hand('skog:lovfaller', x, 0.6, this.d.z, undefined, n);
    });
    // Har någon ändå kommit förbi blåser löven bort av sig själva, så att ingen blir kvar på fel sida.
    if (!this.klar && v.hundar.some((h) => h.z < this.d.z - 1.2 && h.z > this.d.z - 60)) this.klar = true;
    if (!this.klar || this.oppen >= 1) return;
    this.oppen = Math.min(1, this.oppen + DT / U.far);
    this.vall.form.setEnabled(this.oppen < 0.4);
  }
}
type Sats = { n: number; fran: [number, number, number]; tid: number } | null;
