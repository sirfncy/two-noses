import { INST } from '../../installningar';
import { klam, mjuk, vand, type P3, type Skuttare } from '../fjallvagar';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.fors, par = (q: readonly number[]): [number, number] => [q[0], q[1]];

/**
 * Det som kommer emot dem, i ordning. `s` är hur många meter flotten har åkt när den är där.
 * Pelarna måste de styra förbi, över vågen måste var och en hoppa, klumpen landar på flotten och ska puttas av, och vattnet släpper den lilla ner med ett skall.
 */
export type Forshinder = { typ: 'pelare'; s: number; x: readonly number[] } | { typ: 'vag'; s: number } | { typ: 'klump'; s: number; pa: readonly [x: number, z: number] } | { typ: 'vatten'; s: number };
export interface Forsplan {
  /** Stranden där flotten ligger, och hyllan där den går i land. */
  z0: number;
  z1: number;
  /** Så långt åt sidorna kommer flottens mitt. */
  halv: number;
  hinder: readonly Forshinder[];
  /** Hit kastas de tillbaka när flotten har spruckit: den senaste som de har kommit förbi. */
  platser: readonly number[];
}
/** En glödande klump: på väg ner, brinnande på flotten, puttad ut i lavan eller borta. `x` och `z` räknas från flottens mitt. */
export interface Klump { lage: 'vantar' | 'kommer' | 'brinner' | 'flyger' | 'borta'; tid: number; x: number; z: number; ut: number }

/**
 * Lavaforsen. Hundarna åker på en flat sten som lavan har slitit loss, och de styr den med sin tyngd: lutar de sig åt samma håll svänger den ordentligt.
 * Lavan värmer stenen. Den glöder mer och mer och blir mindre och mindre, och allt som går fel gör den varmare. Vattnet i kannorna som hänger över forsen kyler den.
 * Blir den för varm spricker den, och lavan kastar dem tillbaka till en ny sten. För varje gång går det lite lättare.
 */
export class Forsen extends Del {
  lage: 'vantar' | 'lossnar' | 'far' | 'spricker' | 'framme' = 'vantar';
  tid = 0;
  /** Så långt har flotten åkt, i meter, och hur fort det går. */
  s = 0;
  fart = 0;
  /** Så långt åt sidan är den, och hur fort den svänger. */
  x = 0;
  vx = 0;
  /** Hur varm stenen är: vid 1 spricker den. */
  varme: number = N.borjar;
  /** Vart var och en lutar sig, -1 till 1. */
  readonly vikt = [0, 0];
  /** Var hundarna står, räknat från flottens mitt. */
  readonly pa: { x: number; z: number; vx: number; vz: number }[] = [{ x: 0, z: 0, vx: 0, vz: 0 }, { x: 0, z: 0, vx: 0, vz: 0 }];
  /** Sekunder i luften, under noll på marken, och hur högt och länge just det hoppet är. */
  readonly luft = [-1, -1];
  private hopp: [number, number][] = [par(N.hopp), par(N.hopp)];
  /** Sekunder sedan någon brände sig. */
  readonly svedd = [9, 9];
  /** Är flotten förbi hindret? */
  readonly forbi: boolean[];
  readonly klumpar: Klump[];
  /** Sekunder sedan kannan tippade, eller -1. */
  readonly vatten: number[];
  /** Så många gånger har flotten spruckit, och så många andra missar har det varit. */
  spruckit = 0;
  missar = 0;
  /** Vågen som var och en just nu har under sig utan att ha hoppat, och hur länge. */
  private sen: ({ k: number; tid: number } | null)[] = [null, null];
  /** Vågorna som var och en har fått under sig. */
  private over: [boolean, boolean][];
  private stott: number[];
  private fran: P3[] = [[0, 0, 0], [0, 0, 0]];
  private vart = 0;
  private flotte: Kroppen;

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Forsplan) {
    super(v, bygg, skutt);
    const klar = bygg.lost('plattan');
    this.forbi = d.hinder.map(() => klar);
    this.vatten = d.hinder.map(() => -1);
    this.over = d.hinder.map(() => [false, false]);
    this.stott = d.hinder.map(() => 0);
    this.klumpar = d.hinder.map(() => ({ lage: 'vantar', tid: 0, x: 0, z: 0, ut: 1 }));
    if (klar) (this.lage = 'framme'), (this.tid = 99), (this.s = this.langd);
    this.flotte = bygg.rund(0, N.topp, d.z0 - N.r[0] - 0.05, N.r[0], 0.6, !klar);
  }
  /** Så långt är det från strand till strand för flottens mitt. */
  get langd() {
    return this.d.z0 - this.d.z1 - 2 * N.r[0] - 0.1;
  }
  get z() {
    return this.d.z0 - N.r[0] - 0.05 - this.s;
  }
  /** Så stor är stenen just nu. */
  get r() {
    return N.r[0] + (N.r[1] - N.r[0]) * klam(this.varme, 0, 1);
  }
  /** Åker de? */
  get far() {
    return this.lage === 'lossnar' || this.lage === 'far' || this.lage === 'spricker';
  }
  paFlotten(h: HundLage) {
    return h.ombord === 'forsen' || (this.lage === 'vantar' && Math.hypot(h.x, h.z - this.z) < N.r[0] - 0.15 && h.y > -0.2 && !h.bubbla);
  }
  /** Hur mycket lättare det har blivit, 0–1. */
  get hjalp() {
    return Math.min(1, this.spruckit * N.latt + this.missar * N.lattare);
  }
  private nr(i: H) {
    return this.ar(i, 'liten') ? 0 : 1;
  }
  hojd(i: number) {
    const [h, tid] = this.hopp[i], f = this.luft[i] / tid;
    return f < 0 || f > 1 ? 0 : 4 * h * f * (1 - f);
  }
  /** Nästa rad med pelare som de ska förbi, och hur långt det är dit. */
  get nasta() {
    const k = this.d.hinder.findIndex((q, n) => q.typ === 'pelare' && !this.forbi[n]), q = this.d.hinder[k];
    return q?.typ === 'pelare' ? { k, x: q.x, bort: q.s - this.s } : null;
  }
  /** Är det fritt att åka vid x förbi pelarna? */
  private fritt(pelare: readonly number[], x: number, extra: number = N.fritt) {
    return pelare.every((p) => Math.abs(p - x) > this.r + N.pelare + extra);
  }
  /** Hit ska flottens mitt för att komma förbi nästa rad. Finns det två vägar gäller den som är närmast dit de redan lutar sig. Pilarna, tassarna på stenen och datorns hund läser samma svar. */
  mal(vikt = this.vikt[0] + this.vikt[1]) {
    const q = this.nasta;
    if (!q || q.bort > N.syns) return this.x;
    let bast = this.x, narmast = 99;
    for (let x = -this.d.halv; x <= this.d.halv; x += 0.5) {
      const l = Math.abs(x - this.x - klam(vikt, -1, 1) * 0.9);
      if (this.fritt(q.x, x) && l < narmast) (bast = x), (narmast = l);
    }
    return this.fritt(q.x, this.x) ? this.x : bast;
  }
  override styr(h: HundLage, i: H, s: Styrning): boolean {
    if (h.ombord !== 'forsen') return false;
    const q = this.pa[i], van = this.pa[i ? 0 : 1], [x0, y0, z0] = [h.x, h.y, h.z];
    this.svedd[i] += DT;
    let x = 0, y = 0, z = 0, vinkel = Math.PI;
    if (this.lage === 'spricker') {
      // Lavan kastar dem i en hög båge tillbaka till den nya stenen.
      const f = klam(this.tid / N.kastas, 0, 1), [fx, fy, fz] = this.fran[i], l = mjuk(f);
      x = fx + (q.x - fx) * l;
      z = fz + (this.d.z0 - N.r[0] - 0.05 - this.vart + q.z - fz) * l;
      y = fy * (1 - f) + N.topp * f + Math.sin(f * Math.PI) * (3.6 + this.nr(i) * 0.5);
      h.snurr = l * Math.PI * 4;
      vinkel = h.vinkel;
    } else {
      h.snurr = 0;
      if (this.luft[i] >= 0) this.luft[i] += DT;
      if (this.luft[i] > this.hopp[i][1]) (this.luft[i] = -1), this.bygg.hand('dino:landar', h.x, h.y, h.z, i);
      if (this.lage === 'far') {
        if (s.hopp > 0 && this.luft[i] < 0) this.hoppa(h, i);
        this.bygg.knapp(i, s);
      }
      // De går omkring på stenen som vanligt, men kommer aldrig utanför kanten.
      const l = Math.hypot(s.x, s.z), k = l > 1 ? 1 / l : 1;
      q.vx += (s.x * k * N.gar - q.vx) * Math.min(1, 12 * DT);
      q.vz += (s.z * k * N.gar - q.vz) * Math.min(1, 12 * DT);
      q.x += q.vx * DT;
      q.z += q.vz * DT;
      const dx = q.x - van.x, dz = q.z - van.z, isar = Math.hypot(dx, dz);
      if (isar < N.isar && isar > 0.001 && this.v.hundar[i ? 0 : 1].ombord === 'forsen') { const p = ((N.isar - isar) / 2) * Math.min(1, 14 * DT); (q.x += (dx / isar) * p), (q.z += (dz / isar) * p), (van.x -= (dx / isar) * p), (van.z -= (dz / isar) * p); }
      for (const kl of this.klumpar) if (kl.lage === 'brinner') { const a = q.x - kl.x, b = q.z - kl.z, e = Math.hypot(a, b); if (e < 0.85 && e > 0.001) (q.x += (a / e) * (0.85 - e) * Math.min(1, 10 * DT)), (q.z += (b / e) * (0.85 - e) * Math.min(1, 10 * DT)); }
      const ut = Math.hypot(q.x, q.z), mest = this.r - N.kant;
      if (ut > mest) { const f = 1 - (1 - mest / ut) * Math.min(1, 14 * DT); (q.x *= f), (q.z *= f); if (ut > mest + 0.12) (q.x *= (mest + 0.12) / ut / f), (q.z *= (mest + 0.12) / ut / f); }
      x = this.x + q.x;
      z = this.z + q.z;
      y = N.topp + this.hojd(i);
      if (Math.hypot(q.vx, q.vz) > 0.8) vinkel = Math.atan2(q.vx, q.vz);
    }
    Object.assign(h, { x, y, z, vx: (x - x0) / DT, vy: (y - y0) / DT, vz: (z - z0) / DT, paMarken: this.lage !== 'spricker' && this.luft[i] < 0, fast: '', hallerFormaga: s.hallerFormaga });
    vand(h, vinkel, 10);
    return true;
  }
  private hoppa(h: HundLage, i: H) {
    this.luft[i] = 0;
    this.hopp[i] = par(N.hopp);
    h.antalHopp++;
    this.bygg.hand('dino:skutt', h.x, h.y, h.z, i);
  }
  /** Lavan tar i tassarna: rakt upp i luften med rök om svansen, och ner på stenen igen. */
  private bran(i: H, varmer: number) {
    const h = this.v.hundar[i];
    this.svedd[i] = 0;
    this.luft[i] = 0;
    this.hopp[i] = par(N.bran);
    this.missar++;
    this.varm(varmer);
    this.bygg.hand('dino:svedd', h.x, h.y, h.z, i);
  }
  private varm(mer: number) {
    this.varme = klam(this.varme + mer / (1 + this.hjalp), 0, this.spruckit >= N.sjalv ? 0.96 : 1);
  }
  /** Kannan som den lilla når med sitt skall, eller -1. */
  kannan() {
    return this.d.hinder.findIndex((q, k) => q.typ === 'vatten' && this.vatten[k] < 0 && !this.forbi[k] && q.s - this.s < N.hor * (1 + 0.5 * this.hjalp) && q.s > this.s);
  }
  override skall(_h: HundLage, i: H) {
    if (this.lage !== 'far' || !this.ar(i, 'liten')) return;
    const k = this.kannan();
    if (k < 0) return;
    this.vatten[k] = 0;
    this.bygg.hand('dino:kannan', 0, 5, this.zVid(k), i);
    this.bygg.framsteg();
  }
  /** Klumpen som den stora når, eller -1. */
  klumpen(i: H) {
    const q = this.pa[i];
    let bast = -1, langst: number = N.nar;
    this.klumpar.forEach((k, n) => { const l = Math.hypot(k.x - q.x, k.z - q.z); if (k.lage === 'brinner' && l < langst) (bast = n), (langst = l); });
    return bast;
  }
  override klibb(h: HundLage, i: H) {
    if (this.lage !== 'far' || !this.ar(i, 'stor')) return;
    const n = this.klumpen(i);
    if (n < 0) return;
    const k = this.klumpar[n];
    Object.assign(k, { lage: 'flyger', tid: 0, ut: Math.sign(k.x - this.pa[i].x) || 1 });
    this.bygg.hand('dino:puttar', h.x, 0.6, h.z, i, n);
    this.bygg.framsteg();
  }
  /** Platsen i banan för något som kommer efter så många meter. */
  zVid(k: number) {
    return this.d.z0 - N.r[0] - 0.05 - this.d.hinder[k].s;
  }
  steg() {
    const { d, v } = this;
    v.hundar.forEach((h, i) => {
      if (h.ombord !== 'forsen') this.svedd[i] += DT;
      // Den som ramlar i lavan vid stranden far upp igen.
      if (h.y < -0.45 && h.z < d.z0 + 2 && h.z > d.z1 - 0.6 && this.fri(h) && !this.skutt.nu[i]) this.brinner(h, i as H, this.lage === 'framme' ? [klam(h.x, -5, 5), 0, d.z1 - 1.8] : [klam(h.x, -5, 5), 0, d.z0 + 1.5]);
    });
    this.tid += DT;
    if (this.lage === 'framme') return;
    if (this.lage === 'vantar') {
      this.varme = N.borjar;
      if (!v.hundar.every((h) => this.fri(h) && h.paMarken && this.paFlotten(h))) return;
      v.hundar.forEach((h, i) => { Object.assign(this.pa[i], { x: h.x - this.x, z: h.z - this.z, vx: 0, vz: 0 }); this.luft[i] = -1; h.ombord = 'forsen'; h.fast = ''; });
      this.flotte.form.setEnabled(false);
      this.byt('lossnar');
      this.bygg.hand('dino:flotten', 0, 0, this.z);
      return this.bygg.framsteg();
    }
    if (this.lage === 'lossnar') {
      if (this.tid >= N.lossnar) this.byt('far'), this.bygg.hand('dino:forsar', 0, 0, this.z);
      return;
    }
    if (this.lage === 'spricker') {
      // Den nya stenen kommer upp medan de är i luften.
      if (this.tid < N.kastas) return;
      this.s = this.vart;
      this.byt('lossnar');
      this.bygg.hand('dino:landar', this.x, 0, this.z);
      return;
    }
    this.styrningen();
    this.varm(N.varmer * DT);
    d.hinder.forEach((q, k) => {
      if (q.typ === 'pelare') this.pelare(k, q);
      else if (q.typ === 'vag') this.vag(k, q);
      else if (q.typ === 'klump') this.klump(k, q);
      else this.kyler(k, q);
    });
    if (this.varme >= 1) return this.spricker();
    if (this.s < this.langd) return;
    this.byt('framme');
    this.bygg.hand('dino:iland', this.x, 0.5, d.z1);
    this.bygg.framsteg();
    v.hundar.forEach((h, i) => { h.ombord = ''; this.skutt.ivag(h, i as H, [klam(h.x, -4, 4) + (this.nr(i as H) ? 0.5 : -0.5), 0, d.z1 - 2.6], 0.75, 1.5, 0, () => this.bygg.hand('dino:landar', h.x, h.y, h.z, i)); });
  }
  private styrningen() {
    const { d } = this, r = this.r;
    this.pa.forEach((q, i) => (this.vikt[i] = klam(q.x / (r * 0.55), -1, 1)));
    const [a, b] = this.vikt, bada = a * b > 0 ? Math.sign(a) * Math.min(Math.abs(a), Math.abs(b)) : 0, mal = this.mal();
    // Ensam svänger den bara lite. Har det gått fel flera gånger räcker det längre, och forsen hjälper till.
    const ensam = N.ensam + (0.9 - N.ensam) * this.hjalp, vill = klam((bada + ((a + b) / 2) * ensam) / (1 + ensam) + this.hjalp * 0.7 * klam((mal - this.x) / 1.5, -1, 1), -1, 1) * N.sida;
    this.vx += (vill - this.vx) * Math.min(1, N.trog * DT);
    this.x += this.vx * DT;
    if (Math.abs(this.x) > d.halv) (this.x = Math.sign(this.x) * d.halv), (this.vx *= -0.3);
    const f = (N.fart[0] + (N.fart[1] - N.fart[0]) * klam(this.s / this.langd, 0, 1)) * (1 - 0.18 * this.hjalp);
    this.fart += (f - this.fart) * Math.min(1, 1.6 * DT);
    this.s = Math.min(this.langd, this.s + this.fart * DT);
  }
  private pelare(k: number, q: Forshinder & { typ: 'pelare' }) {
    this.stott[k] = Math.max(0, this.stott[k] - DT);
    const dz = q.s - this.s;
    if (dz < -this.r - 1.6 && !this.forbi[k]) this.forbi[k] = true;
    if (Math.abs(dz) > this.r + N.pelare) return;
    for (const p of q.x) {
      const dx = this.x - p, l = Math.hypot(dx, dz), in_ = this.r + N.pelare - 0.2 - l;
      if (in_ <= 0) continue;
      // Den glider av åt den sida där det är fritt, så att den aldrig fastnar mot pelaren.
      const sida = Math.sign(dx) || Math.sign(this.mal() - this.x) || 1, ut = klam(l, 0.01, 9);
      if (!this.stott[k]) {
        this.stott[k] = 1.4;
        this.missar++;
        this.fart = -N.studs;
        this.varm(N.krock);
        this.bygg.hand('dino:stoter', (this.x + p) / 2, 0.6, this.z - dz / 2, undefined, k);
      }
      if (dz > 0) this.s -= (dz / ut) * in_ * Math.min(1, 9 * DT);
      this.x = klam(this.x + (Math.max(0.25, Math.abs(dx) / ut) * sida * in_ * 9 + sida * 2.6) * DT, -this.d.halv, this.d.halv);
      this.vx = Math.max(Math.abs(this.vx), 1.4) * sida;
    }
  }
  private vag(k: number, q: Forshinder & { typ: 'vag' }) {
    if (this.forbi[k]) return;
    this.v.hundar.forEach((h, n) => {
      const i = n as H, bort = q.s - this.s + this.pa[i].z, tid = bort / Math.max(3, this.fart);
      // Den som har missat gång på gång hoppar av sig själv.
      if (this.hjalp > 0.7 && tid < 0.3 && tid > 0 && this.luft[i] < 0) this.hoppa(h, i);
      if (!this.over[k][i] && bort < 0) (this.over[k][i] = true), (this.sen[i] = this.hojd(i) > N.over ? null : { k, tid: 0 });
      const s = this.sen[i];
      if (!s || s.k !== k) return;
      // Den som är precis för sen får en tiondel till.
      if (this.hojd(i) > N.over) return void (this.sen[i] = null);
      if ((s.tid += DT) > N.sent * (1 + this.hjalp)) (this.sen[i] = null), this.bran(i, N.vag);
    });
    if (this.s - q.s > this.r + 1) (this.forbi[k] = true), this.bygg.hand('dino:vagen', this.x, 0.4, this.zVid(k), undefined, k), this.bygg.framsteg();
  }
  private klump(k: number, q: Forshinder & { typ: 'klump' }) {
    const m = this.klumpar[k];
    if (m.lage === 'borta') return;
    if (m.lage === 'vantar') {
      if (this.s < q.s || this.forbi[k]) return;
      Object.assign(m, { lage: 'kommer', tid: 0, x: q.pa[0] * this.r * 0.62, z: q.pa[1] * this.r * 0.62 });
      return this.bygg.hand('dino:klumpen', this.x + m.x, 7, this.z + m.z, undefined, k);
    }
    m.tid += DT;
    // Blir stenen mindre följer klumpen med inåt.
    const l = Math.hypot(m.x, m.z), mest = this.r - 0.5;
    if (l > mest && m.lage !== 'flyger') (m.x *= mest / l), (m.z *= mest / l);
    if (m.lage === 'kommer' && m.tid >= N.varnar) {
      Object.assign(m, { lage: 'brinner', tid: 0 });
      this.bygg.hand('dino:klumpduns', this.x + m.x, 0.3, this.z + m.z, undefined, k);
      this.v.hundar.forEach((_, i) => { if (Math.hypot(this.pa[i].x - m.x, this.pa[i].z - m.z) < 0.95 && this.hojd(i) < 0.9) this.bran(i as H, 0.04); });
    } else if (m.lage === 'brinner') {
      this.varm(N.brinner * DT);
      if (m.tid > N.slocknar) Object.assign(m, { lage: 'flyger', tid: 0, ut: Math.sign(m.x) || 1 }), this.missar++;
    } else if (m.lage === 'flyger') {
      m.x += m.ut * 6.5 * DT;
      if (m.tid > 0.75) (m.lage = 'borta'), (this.forbi[k] = true), this.bygg.hand('dino:klumpplask', this.x + m.x, 0, this.z + m.z, undefined, k);
    }
  }
  /** Under kannan: rinner vattnet kyler det stenen och släcker allt som brinner på den. */
  private kyler(k: number, q: Forshinder & { typ: 'vatten' }) {
    if (this.vatten[k] >= 0) this.vatten[k] += DT;
    // Har det gått fel flera gånger tippar den av sig själv.
    else if (this.hjalp > 0.7 && q.s - this.s < 3 && q.s > this.s) this.vatten[k] = 0;
    if (this.forbi[k] || this.s < q.s) return;
    this.forbi[k] = true;
    if (this.vatten[k] < 0) return void this.missar++;
    this.varme = Math.max(0, this.varme - N.kyler);
    for (const m of this.klumpar) if (m.lage === 'brinner') (m.lage = 'borta'), (m.tid = 0);
    for (const h of this.v.hundar) h.skakar = 1;
    this.bygg.hand('dino:fraser', this.x, 0.6, this.z, undefined, k);
    this.bygg.framsteg();
  }
  private byt(l: Forsen['lage']) {
    this.lage = l;
    this.tid = 0;
  }
  /** Stenen går i bitar. De kastas till den senaste platsen, och allt därifrån börjar om. */
  private spricker() {
    const { d, v } = this;
    this.spruckit++;
    this.vart = [...d.platser].reverse().find((q) => q <= this.s) ?? 0;
    v.hundar.forEach((h, i) => { this.fran[i] = [h.x, h.y, h.z]; Object.assign(this.pa[i], { x: this.nr(i as H) ? 1 : -1, z: 0, vx: 0, vz: 0 }); this.luft[i] = -1; this.svedd[i] = 0; this.sen[i] = null; });
    this.bygg.hand('dino:spricker', this.x, 0.2, this.z, undefined, this.spruckit);
    this.x = this.vx = this.fart = 0;
    this.s = this.vart;
    this.varme = N.borjar;
    d.hinder.forEach((q, k) => {
      const fore = q.s < this.vart;
      this.forbi[k] = fore;
      this.vatten[k] = -1;
      this.over[k] = [fore, fore];
      this.stott[k] = 0;
      Object.assign(this.klumpar[k], { lage: fore ? 'borta' : 'vantar', tid: 0 });
    });
    this.byt('spricker');
  }
  /** Upp i luften med rök om svansen, och ner på fast mark. */
  brinner(h: HundLage, i: H, till: P3) {
    this.svedd[i] = 0;
    this.bygg.hand('dino:svedd', h.x, h.y, h.z, i);
    this.skutt.ivag(h, i, [...till], N.kast[0], N.kast[1], 1, () => this.bygg.hand('dino:landar', h.x, h.y, h.z, i));
  }
  override losta() {
    return this.lage === 'framme' ? ['plattan'] : [];
  }
  /** Är vännen redan i land på andra sidan? Då kommer den som är kvar aldrig dit själv. */
  fel(i: H) {
    return this.lage === 'framme' && this.v.hundar[i].z > this.d.z0 - 1 && this.v.hundar[i ? 0 : 1].z < this.d.z1;
  }
  dit(i: H) {
    return this.lage === 'vantar' ? { x: this.nr(i) ? 1.4 : -1.4, z: this.z, nara: 0.4 } : { x: this.nr(i) ? 1.4 : -1.4, z: this.d.z1 - 3 };
  }
  override kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const h = this.v.hundar[i];
    if (h.ombord !== 'forsen') return null;
    if (this.lage !== 'far') return s;
    const q = this.pa[i], n = this.nr(i), den = this.vikt[i ? 0 : 1], r = this.r;
    // Åt samma håll som vännen, om det går den vägen. Annars dit där det är fritt.
    const mal = this.mal(ledare ? undefined : den * 2), bort = mal - this.x;
    let x = klam(bort * 0.9, -1, 1) * r * 0.6, z = n ? -0.75 : 0.75;
    if (Math.abs(bort) < 0.4) x = n ? 0.75 : -0.75;
    let formaga = 0;
    if (n) {
      const k = this.klumpar.reduce((m, a, j) => (a.lage === 'brinner' && (m < 0 || this.klumpar[m].tid < a.tid) ? j : m), -1);
      if (k >= 0) {
        const m = this.klumpar[k];
        if (this.klumpen(i) >= 0) formaga = +(this.v.stegNr % 12 === 0);
        else (x = m.x), (z = m.z);
      }
    } else formaga = +(this.kannan() >= 0 && this.v.stegNr % 24 === 0);
    // Undan för klumpen som är på väg ner.
    for (const m of this.klumpar) if (m.lage === 'kommer' && Math.hypot(m.x - x, m.z - z) < 1.3) (x = m.x > 0 ? m.x - 1.5 : m.x + 1.5), (z = m.z > 0 ? m.z - 0.8 : m.z + 0.8);
    const dx = x - q.x, dz = z - q.z, l = Math.hypot(dx, dz), f = l < 0.12 ? 0 : Math.min(1, 0.2 + l / 1.2) / l;
    const vag = this.d.hinder.some((a, k) => a.typ === 'vag' && !this.over[k][i] && (a.s - this.s + q.z) / Math.max(3, this.fart) < N.hopp[1] * 0.42);
    return { ...s, x: dx * f, z: dz * f, hopp: +(vag && this.luft[i] < 0), formaga };
  }
}
