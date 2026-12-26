import { INST } from '../installningar';
import type { Mal } from './bana';
import type { Rum } from './fabriken';
import type { Styrning } from './styrning';
import { medKlocka, type Glid, type Kroppen, type Tillagg } from './tillagg';
import type { HundLage } from './varld';

/**
 * Popcornkitteln. Den stora trampar på en bälg så att elden tar i, och när kornen börjar hoppa skäller den lilla upp locket på röret bredvid. Då far popcornen ut.
 * Första gången lyfter de den lilla upp på hyllan. Där drar den ner en ränna, och sedan rullar popcornen ner i den och blir en kulle som den stora springer uppför.
 * För tidigt blir det bara ett litet puff, och för sent tutar kitteln och svalnar. Det går fortare för varje gång, och blir lättare för varje miss.
 */
const F = INST.fabrik.popcorn, DT = INST.steg;
type H = 0 | 1;
export interface Popcorndata {
  balg: { x: number; z: number; r: number };
  kittel: { x: number; z: number; r: number; h: number };
  /** Locket på rörets mynning i golvet. Där står den lilla. */
  lock: { x: number; z: number; r: number };
  /** Tratten på hyllan som fångar popcornen. Därifrån går rännan ner till kullen. */
  tratt: { x: number; z: number; r: number };
  hylla: { fran: number; till: number; topp: number };
  /** Snöret som håller uppe rännan, på hyllan. */
  ranna: { x: number; z: number };
  /** Kullen framför hyllan: mitten längst upp, och radien när den är färdig. */
  kulle: { x: number; z: number; r: number };
  /** Trappan ner på andra sidan. */
  trappa: { b: number; till: number };
}
/** Så många gånger ska det poppa. */
export const GANGER = 3;
/** Så höga är trappstegen i kullen och på andra sidan. */
export const STEG = 0.28;
export class Popcornet implements Tillagg {
  klar: boolean;
  /** Hur många skyar som har kommit upp på hyllan, högst tre. */
  antal = 0;
  /** Hur varmt det är. Vid 1 börjar kornen hoppa. */
  varme = 0;
  /** Sekunder som kornen har hoppat, eller null. */
  hoppar: number | null = null;
  /** Sekunder kvar som kitteln tutar. */
  tutar = 0;
  missar = 0;
  /** Rännan: 0 är uppfälld och 1 är nere. */
  ranna = 0;
  drar = false;
  /** Kullens höjd just nu, i meter. */
  hojd = 0;
  /** Sekunder sedan det senaste trampet, skyn och puffen, för bilden. */
  readonly sedan = { tramp: 9, sky: 99, puff: 99 };
  private nyss = 0;
  private lager: { k: Kroppen; y: number; n: number }[] = [];
  private mark = true;
  private topp = 0;
  readonly E: H;
  readonly K: H;
  constructor(private rum: Rum, readonly d: Popcorndata) {
    const { bygg, v } = rum;
    this.E = v.med('skall') as H;
    this.K = v.med('klibb') as H;
    this.klar = bygg.lost('popcornet');
    if (this.klar) Object.assign(this, { antal: GANGER, ranna: 1, drar: true, hojd: d.hylla.topp });
    bygg.rund(d.kittel.x, d.kittel.h, d.kittel.z, d.kittel.r, d.kittel.h, true);
    bygg.rund(d.lock.x, 0.2, d.lock.z, d.lock.r, 0.4, true);
    bygg.rund(d.kittel.x + 2.85, 1.7, d.lock.z, 0.45, 1.7, true);
    bygg.rund(d.tratt.x, d.hylla.topp + 1.4, d.tratt.z, d.tratt.r, 1.4, true);
    bygg.rund(d.balg.x, 0.26, d.balg.z, d.balg.r, 0.5, true);
    // Kullen är låga trappsteg, och varje höjd har sin egen uppsättning.
    for (let n = 1; n <= GANGER; n++) { const H = (d.hylla.topp * n) / GANGER; for (let y = STEG; y < H + 0.01; y += STEG) this.lager.push({ k: bygg.rund(d.kulle.x, y, d.kulle.z, this.bredd(y - STEG, H), STEG, false), y, n }); }
    const { till, topp } = d.hylla, antal = Math.round(topp / STEG), djup = (till - d.trappa.till) / (antal - 1);
    // Trappan ner är hel ända till golvet, annars går det att springa in under den från sidan och bli stående där.
    for (let i = 1; i < antal; i++) bygg.block({ x: 0, topp: topp - i * STEG, z: till - (i - 0.5) * djup, b: d.trappa.b, h: topp - i * STEG, d: djup, typ: 'hylla' });
    this.kroppar();
  }
  /** Så bred är kullen på höjden y när den är H hög. */
  bredd = (y: number, H = this.hojd) => Math.max(0, ((H - y) / this.d.hylla.topp) * this.d.kulle.r);
  /** Kullens yta på en plats, eller `in_` meter längre in. */
  ytan(x: number, z: number, in_ = 0) {
    const { kulle, hylla } = this.d, l = Math.max(0, Math.hypot(x - kulle.x, z - kulle.z) - in_);
    return z < hylla.fran ? 0 : Math.max(0, this.hojd - (l / kulle.r) * hylla.topp);
  }
  private get nr() {
    return Math.round((this.hojd / this.d.hylla.topp) * GANGER * 100) / 100;
  }
  private kroppar() {
    for (const q of this.lager) q.k.form.setEnabled(q.n === Math.floor(this.nr + 1e-6));
  }
  /** Så länge hoppar kornen innan kitteln tutar. */
  get fonster() {
    return F.fonster[Math.min(this.antal, GANGER - 1)] + Math.min(INST.fabrik.mest, this.missar) * F.latt;
  }
  get tramp() {
    return F.tramp[Math.min(this.antal, GANGER - 1)];
  }
  private paBalgen(h: HundLage) {
    const { x, z, r } = this.d.balg;
    return h.paMarken && !h.ombord && Math.hypot(h.x - x, h.z - z) < r + 0.15;
  }
  /** Uppe på hyllan? */
  uppe = (h: HundLage) => h.y > this.d.hylla.topp - 0.4 && h.z < this.d.hylla.fran + 0.3 && h.z > this.d.hylla.till - 0.6;
  private vidLocket(h: HundLage) {
    const { x, z } = this.d.lock;
    return !h.ombord && h.y < 1.6 && h.z > this.d.hylla.fran && Math.hypot(h.x - x, h.z - z) < F.nara;
  }

  handling(h: HundLage, i: H) {
    if (this.klar) return null;
    if (i === this.K && this.paBalgen(h)) return { typ: 'egen', id: 'balgen' } as const;
    const { x, z } = this.d.ranna;
    return i === this.E && !this.drar && this.uppe(h) && Math.hypot(h.x - x, h.z - z) < 1.7 ? ({ typ: 'egen', id: 'rannan', bett: { x, z, y: this.d.hylla.topp + 0.6 } } as const) : null;
  }
  gor(h: HundLage, _i: H, id: string) {
    if (id === 'balgen') this.trampa(h);
    if (id !== 'rannan') return;
    this.drar = true;
    this.rum.bygg.hand('fabrik:rannan', this.d.ranna.x, this.d.hylla.topp + 0.8, this.d.ranna.z, this.E);
    this.rum.bygg.framsteg();
  }
  private trampa(h: HundLage) {
    if (this.klar || this.sedan.tramp < F.vila) return;
    const { bygg } = this.rum, { balg } = this.d;
    this.sedan.tramp = 0;
    bygg.hand('fabrik:balgen', balg.x, 0.3, balg.z, this.K, Math.round(this.varme * 6));
    if (this.tutar > 0 || this.hoppar !== null) return;
    this.varme = Math.min(1, this.varme + 1 / this.tramp + 1e-6);
    bygg.framsteg();
    h.vy = Math.max(h.vy, 0);
  }
  formaga(h: HundLage, i: H, vad: 'skall' | 'klibb') {
    const { lock } = this.d;
    if (vad !== 'skall' || i !== this.E || this.klar || this.tutar > 0 || Math.hypot(h.x - lock.x, h.z - lock.z) > F.hors || h.y < -0.5) return;
    if (this.hoppar !== null) return this.sky();
    // Ett skall precis före räknas ändå. Annars far det bara upp några enstaka korn.
    this.nyss = F.nyss;
  }
  /** Locket flyger upp och skyn far ut. Den som står vid locket följer med upp. */
  private sky() {
    const { bygg, v } = this.rum, { lock, hylla } = this.d, h = v.hundar[this.E];
    Object.assign(this, { hoppar: null, varme: 0, nyss: 0 });
    this.sedan.sky = 0;
    bygg.hand('fabrik:popcorn', lock.x, 0.4, lock.z, this.E, this.antal);
    if (this.vidLocket(h)) this.rum.kasta(this.E, [lock.x + 0.4, hylla.topp, hylla.fran - 1.6], F.lyft);
    this.antal = Math.min(GANGER, this.antal + 1);
    // Nästa gång är svårare. Den som har haft det svårt får behålla hälften av hjälpen.
    this.missar >>= 1;
    bygg.framsteg();
  }
  private miss(puff: boolean) {
    const { lock, kittel } = this.d;
    this.missar++;
    if (puff) {
      this.sedan.puff = 0;
      this.varme = Math.max(0, this.varme - F.puff);
      return this.rum.bygg.hand('fabrik:puffar', lock.x, 0.4, lock.z, this.E);
    }
    Object.assign(this, { hoppar: null, tutar: F.tutar, varme: 1 });
    this.rum.bygg.hand('fabrik:tutar', kittel.x, kittel.h, kittel.z);
  }
  styr(h: HundLage, i: H) {
    // Den som står där kullen växer lyfts av den. Trappstegen i den når lite högre än ytan.
    if (!this.vaxer || this.klar || h.ombord || h.bubbla || this.rum.flyger(i)) return false;
    const yta = this.ytan(h.x, h.z, this.rum.v.typer[i].kropp.radie), y = yta + STEG;
    if (yta <= 0 || h.y >= y) return false;
    Object.assign(h, { y: Math.min(y, h.y + 6 * DT), vx: 0, vy: 0, vz: 0, paMarken: true, fast: '', knuffar: false });
    return true;
  }
  private get vaxer() {
    return this.hojd < this.malhojd - 1e-6;
  }
  private get malhojd() {
    return this.ranna < 1 ? 0 : (this.d.hylla.topp * this.antal) / GANGER;
  }
  steg() {
    const { rum: { v, bygg }, d, sedan } = this, k = v.hundar[this.K];
    sedan.tramp += DT;
    sedan.sky += DT;
    sedan.puff += DT;
    if (this.klar) return;
    // Att hoppa på bälgen är också att trampa.
    const nere = k.paMarken && !k.ombord;
    if (!nere) this.topp = this.mark ? k.y : Math.max(this.topp, k.y);
    else if (!this.mark && this.topp - k.y > 0.4 && this.paBalgen(k)) this.trampa(k);
    this.mark = nere;
    if (this.tutar > 0) {
      this.tutar = Math.max(0, this.tutar - DT);
      this.varme = this.tutar > 0 ? 1 : F.efter;
    } else if (this.hoppar !== null) {
      this.hoppar += DT;
      if (this.nyss > 0) this.sky();
      else if (this.hoppar > this.fonster) this.miss(false);
    } else if (this.varme >= 1) {
      this.hoppar = 0;
      bygg.hand('fabrik:kornen', d.kittel.x, d.kittel.h, d.kittel.z);
    } else {
      if (sedan.tramp > 1.2) this.varme = Math.max(0, this.varme - F.svalnar * DT);
      if (this.nyss > 0 && (this.nyss -= DT) <= 0 && this.varme > 0.25) this.miss(true);
    }
    if (this.drar && this.ranna < 1 && (this.ranna = Math.min(1, this.ranna + DT / F.ranna)) >= 1) bygg.hand('fabrik:rannanere', d.ranna.x + 1, d.hylla.topp, d.hylla.fran);
    if (this.ranna >= 1 && this.hojd < this.malhojd && sedan.sky > 0.7) {
      this.hojd = Math.min(this.malhojd, this.hojd + (DT * d.hylla.topp) / GANGER / F.vaxer);
      this.kroppar();
    }
    if (this.hojd < d.hylla.topp - 1e-6) return;
    this.klar = true;
    this.varme = 0;
    this.hojd = d.hylla.topp;
    this.kroppar();
    bygg.hand('fabrik:kullen', d.kulle.x, d.hylla.topp, d.kulle.z);
    bygg.framsteg();
  }
  glider(): Glid[] {
    return [[this, ['varme', 'ranna', 'hojd']], ...medKlocka(this.sedan, ['tramp', 'sky', 'puff'])];
  }
  losta() {
    return this.klar ? ['popcornet'] : [];
  }
  runt(): [number, number, number][] {
    const { kittel, lock, kulle } = this.d;
    return [[kittel.x, kittel.z, kittel.r], [kittel.x + 2.85, lock.z, 0.45], ...(this.hojd > 0 && !this.klar ? [[kulle.x, kulle.z, this.bredd(0)] as [number, number, number]] : [])];
  }

  // ---------- Datorns hund och tassarna på marken ----------
  /** Uppför kullen, mitt för den, och in på hyllan. */
  uppfor(h: { x: number; y: number; z: number }): Mal {
    const { kulle } = this.d;
    return Math.abs(h.x - kulle.x) < 0.8 || h.y > 1.6 ? { x: kulle.x, z: kulle.z - 1.6, nara: 0.2 } : { x: kulle.x, z: kulle.z + kulle.r + 0.8, nara: 0.4 };
  }
  mal(i: H): Mal {
    const { balg, lock, ranna, hylla } = this.d, h = this.rum.v.hundar[i];
    if (i === this.K) return { x: balg.x, z: balg.z, nara: 0.45 };
    if (!this.uppe(h)) return { x: lock.x, z: lock.z, nara: 0.4 };
    return this.drar ? { x: lock.x + 0.2, z: hylla.fran - 0.9, nara: 0.4 } : { x: ranna.x - 0.3, z: ranna.z, nara: 0.5, gor: 'skall' };
  }
  /** Den stora trampar när vännen är på plats, och den lilla skäller strax efter att kornen har börjat hoppa. */
  kompis(i: H, s: Styrning): Styrning | null {
    const { v } = this.rum, h = v.hundar[i], van = v.hundar[1 - i];
    if (this.klar || h.ombord || h.bubbla) return null;
    if (i === this.K) {
      if (!this.paBalgen(h) || Math.hypot(h.x - this.d.balg.x, h.z - this.d.balg.z) > 0.8) return null;
      const redo = this.uppe(van) ? this.drar : this.vidLocket(van);
      if (this.sedan.tramp > F.vila + 0.1 && this.hoppar === null && this.tutar <= 0 && (redo || this.varme < 0.5)) s.formaga = 1;
      return s;
    }
    if (this.hoppar === null || this.hoppar < 0.22 || !(this.uppe(h) ? this.drar : this.vidLocket(h)) || v.stegNr % 6) return null;
    return { ...s, formaga: 1 };
  }
}
