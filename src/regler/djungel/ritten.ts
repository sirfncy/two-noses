import { INST } from '../../installningar';
import { klam, vand, type P3, type Skuttare } from '../fjallvagar';
import { Lugnet } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.ritt;

/**
 * Det som är i vägen, i ordning. Den lilla rider på långhalsen i sitt spår, och den stora på trehorningen i sitt.
 * sten: trehorningen stångar den så att den rullar ner i gropen i långhalsens spår.
 * lagg: långhalsen lägger en stock över ravinen i trehorningens spår.
 * flyg: trehorningen stångar upp stockar i luften, och långhalsen fångar dem och lägger dem över ravinen.
 */
export type Rithinder =
  | { typ: 'sten'; z: number; grop: number }
  | { typ: 'lagg'; z: number; ravin: number }
  | { typ: 'flyg'; z: number; fanga: number; ravin: number; antal: number };
export interface Rittplan {
  /** Spåren: den lillas och den storas. */
  spar: [number, number];
  /** Där dinosaurierna väntar, och så högt sitter man på var och en. */
  start: number;
  rygg: [number, number];
  hinder: Rithinder[];
  /** Galoppen: härifrån, det som är i vägen (sten för trehorningen, ravin för långhalsen), och där den slutar. */
  galopp: { fran: number; hinder: { typ: 'sten' | 'ravin'; z: number }[]; till: number };
  av: [P3, P3];
}
/** En stock på väg genom luften. */
export interface Stock { n: number; nr: number; t: number; tid: number; /** Där den kan fångas. */ rattTid: number; lage: 'flyger' | 'laggs' | 'plums'; l: number }

export class Ritten extends Del {
  /** Var och en: hur långt fram, hur långt åt sidan från spåret, farten, och hur långt in i en stångning trehorningen är. */
  readonly djur = [0, 1].map(() => ({ z: 0, sida: 0, fart: 0, snubblar: 0, efter: 0 }));
  readonly pa = [false, false];
  stangar = 0;
  private traff = false;
  /** Så långt har varje hinder kommit: 0 orört, 1 borta. För stenen hur långt den har rullat, för stocken hur mycket den ligger. */
  readonly klart: number[];
  private igang: boolean[];
  readonly stockar: Stock[] = [];
  /** Stockar som ligger över ravinen vid varje flygande hinder, och sekunder tills det finns en ny att stånga. */
  readonly lagda: number[];
  ny = 0;
  /** gar: de röjer väg åt varandra. galopp: flocken kommer. klar. */
  lage: 'gar' | 'galopp' | 'klar' = 'gar';
  tid = 0;
  s = 0;
  fart = 0;
  /** Hindren i galoppen: 0 orört, 1 borta, 2 de snubblade igenom det. */
  readonly rojt: number[];
  /** Sekunder sedan långhalsen snappade och trehorningen stångade. */
  readonly gjorde = [9, 9];
  readonly lugnet = new Lugnet();
  missar = 0;

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Rittplan) {
    super(v, bygg, skutt);
    const klar = bygg.lost('ritten');
    if (klar) this.lage = 'klar';
    this.klart = d.hinder.map(() => +klar);
    this.igang = d.hinder.map(() => klar);
    this.lagda = d.hinder.map((h) => (klar && h.typ === 'flyg' ? h.antal : 0));
    this.rojt = d.galopp.hinder.map(() => +klar);
    this.djur.forEach((q) => { q.z = klar ? d.galopp.till : d.start; });
  }
  nr(i: H) {
    return this.ar(i, 'liten') ? 0 : 1;
  }
  hund(n: 0 | 1): H {
    return n ? this.stor : this.liten;
  }
  plats(n: 0 | 1): P3 {
    return [this.d.spar[n] + this.djur[n].sida, this.d.rygg[n], this.djur[n].z];
  }
  get ombord() {
    return this.pa[0] && this.pa[1];
  }
  /** Hit kommer den som längst fram nu. */
  stopp(n: 0 | 1): number {
    for (const [k, h] of this.d.hinder.entries()) {
      if (this.klart[k] >= 1) continue;
      if (h.typ === 'sten') return n ? h.z + 1.5 : h.grop + 2.4;
      if (h.typ === 'lagg') return n ? h.ravin + 3.6 : h.z;
      return n ? h.z + 1.5 : h.fanga;
    }
    return this.d.galopp.fran;
  }
  /** Hindret de står vid. */
  get nu(): number {
    return this.klart.findIndex((k) => k < 1);
  }
  override handling(h: HundLage, i: H) {
    const n = this.nr(i) as 0 | 1, [x, , z] = this.plats(n);
    return this.lage === 'gar' && !this.pa[n] && this.fri(h) && h.paMarken && Math.hypot(h.x - x, h.z - z) < 3.2 ? 'ritten' : null;
  }
  override gor(h: HundLage, i: H) {
    const n = this.nr(i) as 0 | 1;
    this.skutt.ivag(h, i, this.plats(n), 0.5, 1.3, 0, () => {
      h.ombord = 'dino';
      this.pa[n] = true;
      this.bygg.hand('dino:rider', h.x, h.y, h.z, i, n);
      if (this.ombord) this.bygg.framsteg();
    });
  }
  override styr(h: HundLage, i: H, s: Styrning): boolean {
    if (h.ombord !== 'dino') return false;
    const n = this.nr(i) as 0 | 1, q = this.djur[n];
    if (this.lage === 'gar') {
      const bara = this.ombord ? 1 : 0;
      let vill = klam(-s.z, -0.6, 1) * N.fart * bara;
      if (n && this.stangar > 0) vill = N.stang[1];
      q.fart += (vill - q.fart) * Math.min(1, (n && this.stangar > 0 ? 14 : 5) * DT);
      const stopp = this.stopp(n);
      q.z = klam(q.z - q.fart * DT, Math.min(q.z, stopp), this.d.start);
      if (q.z <= stopp) q.fart = Math.min(q.fart, 0);
    }
    q.sida = klam(q.sida + s.x * 4 * DT * +this.ombord, -N.sida, N.sida);
    if (s.formaga > 0 && this.ombord) this.tryck(n, h, i);
    if (s.hopp > 0) h.antalHopp++, this.bygg.hand('dino:skutt', h.x, h.y, h.z, i);
    const [x, y, z] = this.plats(n);
    Object.assign(h, { vx: (x - h.x) / DT, vy: 0, vz: (z - h.z) / DT, x, y, z, paMarken: false, fast: '', hallerFormaga: s.hallerFormaga });
    vand(h, Math.PI, 8);
    return true;
  }
  /** Ett snapp i fel ögonblick som väntar på stocken, i sekunder. Så blir det efter några missar. */
  private snappar = 0;
  private tryck(n: 0 | 1, h: HundLage, i: H) {
    if (this.gjorde[n] < 0.4) return;
    this.gjorde[n] = 0;
    h.antalFormaga++;
    if (this.lage === 'galopp') return this.roj(n, i);
    if (n) {
      if (this.stangar > 0) return;
      this.stangar = N.stang[0];
      this.traff = false;
      return this.bygg.hand('dino:stangar', h.x, 1.2, h.z, i);
    }
    const k = this.nu, q = this.d.hinder[k];
    if (q?.typ === 'lagg' && !this.igang[k] && Math.abs(this.djur[0].z - q.z) < 1.4) {
      this.igang[k] = true;
      return this.bygg.hand('dino:lyfter', h.x - 1, 3, h.z, i);
    }
    // Snappar i luften efter stocken.
    const st = this.stockar.find((a) => a.lage === 'flyger' && Math.abs(a.t - a.rattTid) < N.marginal * this.lugnet.marginal);
    if (!st) {
      if (this.lugnet.hjalper) this.snappar = 6;
      return this.bygg.hand('dino:snapp', h.x, 4, h.z, i);
    }
    this.snappar = 0;
    st.lage = 'laggs';
    st.l = 0;
    this.lugnet.traff();
    this.bygg.hand('dino:fangad', h.x, 5, h.z - 1.5, i, st.nr);
    this.bygg.framsteg();
  }
  /** I galoppen röjer var och en sitt: stenarna är trehorningens och ravinerna långhalsens. */
  private roj(n: 0 | 1, i: H) {
    const [nara, langt] = N.fonster, z = this.djur[n].z, k = this.d.galopp.hinder.findIndex((q, m) => !this.rojt[m] && z - q.z > nara && z - q.z < langt * this.lugnet.marginal && (q.typ === 'sten') === !!n);
    if (k < 0) return this.bygg.hand(n ? 'dino:stangar' : 'dino:snapp', ...this.plats(n), i);
    this.rojt[k] = 1;
    this.lugnet.traff();
    this.bygg.hand(n ? 'dino:krossar' : 'dino:kastar', this.d.spar[n], 1, this.d.galopp.hinder[k].z, i, k);
    this.bygg.framsteg();
  }
  steg() {
    this.tid += DT;
    this.gjorde[0] += DT;
    this.gjorde[1] += DT;
    if (this.lage === 'klar') return;
    if (this.lage === 'galopp') return this.galoppen();
    if (!this.ombord) return;
    this.ny = Math.max(0, this.ny - DT);
    if (this.snappar > 0 && (this.snappar -= DT) > 0 && this.gjorde[0] > 0.4 && this.stockar.some((a) => a.lage === 'flyger' && Math.abs(a.t - a.rattTid) < 0.06)) this.tryck(0, this.v.hundar[this.liten], this.liten);
    const k = this.nu, q = this.d.hinder[k];
    if (this.stangar > 0) {
      this.stangar -= DT;
      if (q && q.typ !== 'lagg' && !this.traff && this.djur[1].z < q.z + 1.7) this.traffar(k, q);
    }
    if (q && q.typ !== 'flyg' && this.igang[k]) {
      this.klart[k] = Math.min(1, this.klart[k] + DT / (q.typ === 'sten' ? N.rullar : N.lagger));
      if (this.klart[k] >= 1) this.bygg.hand(q.typ === 'sten' ? 'dino:igropen' : 'dino:ligger', this.d.spar[q.typ === 'sten' ? 0 : 1], 0, q.typ === 'sten' ? q.grop : q.ravin), this.bygg.framsteg();
    }
    for (let m = this.stockar.length - 1; m >= 0; m--) this.flyg(this.stockar[m], m);
    // Båda framme vid den öppna marken: då kommer flocken.
    if (k < 0 && this.djur.every((a) => a.z < this.d.galopp.fran + 0.4)) {
      this.lage = 'galopp';
      this.tid = this.s = 0;
      this.fart = 2;
      // Den som inte hann ända fram tar in det i galoppen, utan ryck.
      for (const a of this.djur) a.efter = a.z - this.d.galopp.fran;
      this.bygg.hand('dino:flocken', 0, 1, this.d.galopp.fran);
      this.bygg.framsteg();
    }
  }
  private traffar(k: number, q: Rithinder) {
    if (q.typ === 'flyg' && (this.ny > 0 || this.lagda[k] + this.stockar.filter((s) => s.lage !== 'plums').length >= q.antal)) return;
    this.traff = true;
    this.djur[1].fart = -1.5;
    this.bygg.hand('dino:duns', this.d.spar[1], 1, q.z, this.stor);
    if (q.typ === 'sten') return void (this.igang[k] = true);
    if (q.typ !== 'flyg') return;
    const nr = this.lagda[k] + this.stockar.length, tid = N.flyger[Math.min(k - 2 < 0 ? 0 : k - 2, 2)] * this.lugnet.tid;
    this.stockar.push({ n: k, nr, t: 0, tid, rattTid: tid * N.fangas, lage: 'flyger', l: 0 });
    this.ny = N.tatt;
    this.bygg.hand('dino:stockflyger', this.d.spar[1], 1, q.z, this.stor, nr);
  }
  private flyg(st: Stock, m: number) {
    const q = this.d.hinder[st.n];
    if (q.typ !== 'flyg') return;
    st.t += DT;
    if (st.lage === 'laggs') {
      st.l = Math.min(1, st.l + DT / N.lagger);
      if (st.l < 1) return;
      this.stockar.splice(m, 1);
      this.lagda[st.n]++;
      this.bygg.hand('dino:ligger', this.d.spar[0], 0, q.ravin);
      if (this.lagda[st.n] >= q.antal) this.klart[st.n] = 1;
      this.bygg.framsteg();
      return;
    }
    if (st.lage === 'flyger' && st.t > st.tid) {
      st.lage = 'plums';
      this.missar++;
      this.lugnet.miss();
      this.bygg.hand('dino:stockplums', this.d.spar[0] + 1, -1, q.ravin);
    }
    if (st.lage === 'plums' && st.t > st.tid + 1) this.stockar.splice(m, 1);
  }
  private galoppen() {
    const g = this.d.galopp, snubblar = Math.max(...this.djur.map((q) => q.snubblar)), vill = N.galopp * (snubblar > 0 ? 0.5 : 1);
    this.fart += (vill - this.fart) * Math.min(1, 3 * DT);
    this.s += this.fart * DT;
    for (const q of this.djur) (q.snubblar = Math.max(0, q.snubblar - DT)), (q.efter -= q.efter * Math.min(1, 1.5 * DT)), (q.fart = this.fart), (q.z = g.fran - this.s + q.efter);
    g.hinder.forEach((q, k) => {
      if (this.rojt[k] || g.fran - this.s > q.z + 0.6) return;
      // Missar de går det ändå: stenen splittras mot magen och ravinen är ett skutt genom vattnet.
      this.rojt[k] = 2;
      this.missar++;
      this.djur.forEach((a) => { a.snubblar = N.snubbel; });
      this.lugnet.miss();
      this.bygg.hand(q.typ === 'sten' ? 'dino:snubblar' : 'dino:plaskar', 0, 0.4, q.z, undefined, k);
    });
    if (g.fran - this.s > g.till) return;
    this.lage = 'klar';
    this.tid = 0;
    this.djur.forEach((q) => { q.z = g.till; });
    this.bygg.hand('dino:framme', 0, 1, g.till);
    this.bygg.framsteg();
    for (const n of [0, 1] as const) {
      const i = this.hund(n), h = this.v.hundar[i];
      h.ombord = '';
      this.pa[n] = false;
      this.skutt.ivag(h, i, this.d.av[n], 0.6, 1.2, 1);
    }
  }
  /** När flocken har gått finns det ingen väg över dalen. Den som ändå har hamnat på fel sida om den bärs över. */
  override utanfor(i: H, p: { z: number }): P3 | null {
    return this.lage === 'klar' && p.z < this.d.start + 9 && p.z > this.d.galopp.till + 1.5 ? this.d.av[this.nr(i) as 0 | 1] : null;
  }
  override losta() {
    return this.lage === 'klar' ? ['ritten'] : [];
  }
  override kompis(i: H, s: Styrning): Styrning | null {
    const h = this.v.hundar[i], n = this.nr(i) as 0 | 1;
    if (this.lage === 'klar' || h.ombord !== 'dino') return null;
    const q = this.djur[n], fri = this.gjorde[n] > 0.5;
    if (this.lage === 'galopp') {
      const nasta = this.d.galopp.hinder.find((a, k) => !this.rojt[k] && (a.typ === 'sten') === !!n && a.z < q.z - N.fonster[0]);
      return { ...s, x: klam(-q.sida, -1, 1) * 0.5, formaga: +(fri && !!nasta && q.z - nasta.z < 5.2) };
    }
    if (!this.ombord) return s;
    const stopp = this.stopp(n), a = this.d.hinder[this.nu], fram: Styrning = { ...s, x: klam(-q.sida, -1, 1) * 0.5, z: q.z > stopp + 0.1 ? -klam((q.z - stopp) * 0.6 + 0.2, 0, 1) : 0 }, van = this.djur[n ? 0 : 1];
    if (!a) return fram;
    if (n) {
      const vantar = this.igang[this.nu] || a.typ === 'flyg' && (van.z > a.fanga + 0.9 || this.ny > 0 || this.lagda[this.nu] + this.stockar.filter((b) => b.lage !== 'plums').length >= a.antal || this.stockar.some((b) => b.lage === 'plums'));
      if (a.typ === 'lagg' || q.z > stopp + 2.4) return { ...fram, z: a.typ === 'lagg' ? fram.z : -klam(q.z - stopp - 2, 0, 1) };
      return { ...fram, z: 0, formaga: +(!vantar && fri && this.stangar <= 0) };
    }
    if (a.typ === 'lagg') return { ...fram, formaga: +(q.z < a.z + 1 && fri && !this.igang[this.nu]) };
    const st = this.stockar.find((b) => b.lage === 'flyger');
    return { ...fram, formaga: +(!!st && fri && Math.abs(st.t - st.rattTid) < DT * 1.5) };
  }
  /** Fram till sin egen dinosaurie. */
  dit(i: H) {
    const n = this.nr(i) as 0 | 1, [x, , z] = this.plats(n);
    return this.pa[n] || this.lage !== 'gar' ? null : { x: x + (n ? -1.9 : 1.9), z: z + 0.6, nara: 0.5, gor: 'skall' as const };
  }
  override runt(): [number, number, number][] {
    return this.lage === 'gar' && !this.ombord ? [0, 1].map((n): [number, number, number] => [this.d.spar[n], this.djur[n].z, 1.2]) : [];
  }
}
