import { INST } from '../installningar';
import { GangLage, StamLage, vridTill, type Gang, type Hall, type P3, type Stam } from './klattring';
import { bort, klam, type H } from './skogsmorker';
import type { P2 } from './skogsvag';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Vägarna över klyftorna i bokskogen, och den ihåliga boken. Den stora är tung och den lilla är lätt, och det är det pusslen handlar om:
 * det smala trädet böjer sig under den stora så att den lilla kan springa över, och roten gungar när den stora hoppar så att knutarna slaknar och den lilla kan bita upp dem.
 */
const { steg: DT, skog: { klattra: K, boj: J, rot: V, bok: O } } = INST;

// ---------- Trädet som böjer sig ----------
/** Ett smalt träd vid kanten. Alla mått längs stammen är meter från roten. */
export interface Bojtrad extends Stam {
  rot: P2;
  /** Åt vilket håll det böjer sig, sett uppifrån. */
  hall: number;
  langd: number;
  /** Lutningen från lodrätt på fyra ställen från roten till toppen: när det vilar, och när kronan ligger på andra sidan. */
  vila: readonly number[];
  ner: readonly number[];
  /** Greppen. Det sista är ute i toppen, där det inte finns något att vila på. */
  langs: readonly number[];
  /** Rötterna på andra sidan, som håller kronan, och spetsen på den som ligger framme. Biter någon i den vaknar de. */
  rotter: P2;
  tipp: P2;
  /** Hit far den som står på stammen när trädet reser sig. */
  skjuts: P3;
  /** Där stammen går att kliva av på andra sidan, längs stammen, och var den som kliver av landar. */
  slut: number;
  av: P3;
}
type Mitt = readonly [fram: number, y: number, lut: number];
/** Så tjock är stammen. */
export const bojradie = (d: Bojtrad, s: number) => 0.17 + 0.24 * klam(1 - s / d.langd) ** 1.2;
const DELAR = 60;
const kurvvarde = (v: readonly number[], u: number) => {
  const n = v.length - 1, k = Math.min(n - 1, Math.floor(u * n)), f = u * n - k, b = v[k], c = v[k + 1], a = v[k - 1] ?? 2 * b - c, d = v[k + 2] ?? 2 * c - b;
  return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3);
};
/** Stammens mitt från roten till toppen när den är böjd så här mycket. Toppen ger efter först, och roten sist. */
export function bojkurva(d: Bojtrad, b: number): Mitt[] {
  const ut: Mitt[] = [[0, 0, kurvvarde(d.vila, 0) + (kurvvarde(d.ner, 0) - kurvvarde(d.vila, 0)) * b]], l = d.langd / DELAR;
  let fram = 0, y = 0;
  for (let i = 0; i < DELAR; i++) {
    const u = (i + 0.5) / DELAR, v = kurvvarde(d.vila, u), g = b <= 0 ? b : b ** (1.7 - u), lut = v + (kurvvarde(d.ner, u) - v) * g;
    fram += Math.sin(lut) * l;
    y += Math.cos(lut) * l;
    ut.push([fram, y, lut]);
  }
  return ut;
}
const langsKurvan = (d: Bojtrad, k: readonly Mitt[], s: number): Mitt => { const q = klam(s / d.langd) * DELAR, n = Math.min(DELAR - 1, Math.floor(q)), f = q - n; return [0, 1, 2].map((j) => k[n][j] + (k[n + 1][j] - k[n][j]) * f) as unknown as Mitt; };
const iVarlden = (d: Bojtrad, fram: number, y: number): [number, number, number] => [d.rot[0] + Math.sin(d.hall) * fram, y, d.rot[1] + Math.cos(d.hall) * fram];
/** Barkens ovansida s meter från roten. */
export const ovansidan = (d: Bojtrad, k: readonly Mitt[], s: number, ut = 0) => { const [fram, y, lut] = langsKurvan(d, k, s), r = bojradie(d, s) + ut; return iVarlden(d, fram - Math.cos(lut) * r, y + Math.sin(lut) * r); };
/** Ovansidan från marken till där man kliver av, när trädet ligger ner. */
export function bojgang(d: Bojtrad): Gang {
  const k = bojkurva(d, 1), n = Math.ceil(d.slut), forst = ovansidan(d, k, 0.35), l = forst[1] / Math.tan(Math.PI / 2 - k[0][2]), start: P3 = [forst[0] - Math.sin(d.hall) * l, 0.02, forst[2] - Math.cos(d.hall) * l];
  return { id: d.id, linje: [start, ...Array.from({ length: n }, (_, i) => ovansidan(d, k, 0.35 + ((d.slut - 0.35) * i) / (n - 1)))], halv: 0.16, ramlar: true, av: d.av };
}

export class BojLage extends StamLage {
  /** Hur böjt trädet är, från 0 till 1, och hur fort det rör sig. */
  b: number;
  private vb = 0;
  /** Böjningen ett steg tidigare. Bilden ritas ofta mitt emellan två steg. */
  forr: number;
  /** Kronan ligger på andra sidan. Den gör det så länge den stora håller i, och sedan för alltid när rötterna har tagit den. */
  landat: boolean;
  /** Hur långt rötterna har snott sig, från 0 till 1, och sekunder kvar som de är vakna. */
  griper: number;
  vakna = 0;
  /** Sekunder som den stora har haft greppet löst. */
  private lost = 0;
  /** Den som far tillbaka till stranden: vem, varifrån och hur länge. */
  kast: { i: H; fran: P3; tid: number } | null = null;
  kurva: Mitt[];
  readonly gang: GangLage;
  private readonly kropp: Kroppen[];
  constructor(readonly d: Bojtrad, private bygg: Byggare, private halv: number) {
    super(d);
    this.klar = bygg.lost(d.id);
    this.landat = this.klar;
    this.b = this.forr = this.griper = +this.klar;
    if (this.klar) this.tanda = this.sist;
    this.kurva = bojkurva(d, this.b);
    this.gang = new GangLage(bojgang(d));
    this.gang.oppen = this.klar;
    // Stammen är i vägen för den som går på marken, och kronan där den ligger.
    const [x, , z] = iVarlden(d, 0.1, 0), [x1, , z1] = iVarlden(d, 0.4, 0), [x2, , z2] = iVarlden(d, 13.2, 0);
    this.kropp = [bygg.rund(x, 3, z, 0.45, 3.2, !this.klar), bygg.rund(x1, 0.5, z1, 0.3, 0.7, this.klar), bygg.rund(x2, 1.1, z2, 0.75, 1.3, this.klar)];
  }
  override get sist() {
    return this.d.langs.length - 1;
  }
  override lyst(n: number) {
    return n === this.sist ? this.tanda >= n : super.lyst(n);
  }
  override avstand(n: number) {
    return this.d.langs[n + 1] - this.d.langs[n];
  }
  /** Hundens plats längs stammen, i meter från roten. */
  langs(u = this.u) {
    const { langs } = this.d, n = klam(Math.floor(u), 0, langs.length - 2);
    return langs[n] + (langs[n + 1] - langs[n]) * (u - n);
  }
  override hall(u: number): Hall {
    const s = this.langs(u), [, , lut] = langsKurvan(this.d, this.kurva, s), [x, y, z] = ovansidan(this.d, this.kurva, s, this.halv);
    return { x, y: y - this.halv, z, vinkel: this.d.hall, famn: bojradie(this.d, s), lut };
  }
  /** Är den stora ute på det smala, där den måste hålla i sig? */
  get ute() {
    return this.fas === 'sitter' && this.u > this.sist - 0.94;
  }
  /** Så långt ute att kronan når ner. */
  get iToppen() {
    return this.fas === 'sitter' && this.pa === this.sist;
  }
  protected override sitter(h: HundLage, i: H, s: Styrning, bygg: Byggare) {
    const fore = this.pa;
    super.sitter(h, i, { ...s, hopp: this.ute ? 0 : s.hopp }, bygg);
    if (this.pa > fore && this.iToppen) bygg.hand('skog:knakar', h.x, h.y, h.z, i, 9);
    if (this.klar) {
      // Rötterna håller. Den stora kliver ner på andra sidan.
      if (!this.vill || this.tid > J.kvar || s.hopp > 0) this.slapp(this.d.ned);
      return;
    }
    this.lost = this.ute && (!this.vill || s.hopp > 0) ? this.lost + DT : 0;
    if (this.lost > J.slapper || (this.ute && s.hopp > 0)) (this.fas = 'glider'), (this.tid = 0), (this.lost = 0), bygg.hand('skog:reser', h.x, h.y, h.z, i);
  }
  /** Det ljuset i barken som skallet kan tända. Ute i toppen finns inget. */
  get nasta(): Hall | null {
    return this.tanda < this.sist ? this.hall(this.tanda) : null;
  }
  /** Kan den lilla bita i rotspetsen? Den ligger på andra sidan, bredvid kronan. */
  narSpetsen(h: HundLage) {
    return !this.klar && this.vakna <= 0 && h.y < 0.6 && bort(h, ...this.d.tipp) < J.bit;
  }
  /** Ett bett i spetsen, och alla rötterna vaknar och griper efter kronan. */
  bit(i: H) {
    const [x, z] = this.d.rotter;
    this.vakna = J.vakna;
    this.bygg.framsteg();
    this.bygg.hand('skog:rotter', x, 0.8, z, i, this.landat ? 1 : 0);
  }
  /** Varje steg, vem som än klättrar. */
  rora(v: Varld) {
    const { d } = this;
    this.forr = this.b;
    if (this.fas === 'glider') {
      // Den far baklänges ner längs stammen, till det sista greppet som bär.
      this.f -= (DT * J.glider * klam(this.tid * 4, 0.3)) / this.avstand(this.sist - 1);
      if (this.pa === this.sist) (this.pa = this.sist - 1), (this.f += 1);
      if (this.f <= 0) (this.f = 0), (this.fas = 'sitter'), (this.tid = 0), this.fast(v.med('klibb'), this.bygg);
    }
    this.kast && this.flyger(v, this.kast);
    if (this.klar) return;
    this.vakna = Math.max(0, this.vakna - DT);
    // ---------- Trädet ----------
    const tung = this.fas === 'sitter' || this.fas === 'glider', s = tung ? this.langs() : 0, dit = this.iToppen ? 1.12 : tung ? klam((s - J.borjar) / (d.langs[this.sist] - J.borjar)) ** 1.15 : 0, fore = this.b;
    if (this.landat && !this.iToppen) this.reser(v);
    if (!this.landat) {
      this.vb += ((dit - this.b) * J.styv - this.vb * J.daempar) * DT;
      this.b = Math.max(-0.12, this.b + this.vb * DT);
      if (this.b >= 1) this.landar();
      if (Math.abs(this.b - fore) > 1e-5) this.kurva = bojkurva(d, this.b);
      const steg = Math.floor(this.b * 5);
      if (steg > Math.floor(fore * 5) && this.b < 0.95) this.bygg.hand('skog:knakar', ...ovansidan(d, this.kurva, 5), undefined, steg);
    }
    // ---------- Rötterna på andra sidan ----------
    const haller = this.landat && (this.vakna > 0 || this.griper > 0.02), fg = this.griper;
    this.griper = klam(this.griper + (haller ? DT : -DT * 2) / J.griper);
    if (haller && this.griper >= 1 && fg < 1) {
      Object.assign(this, { klar: true, tid: 0 });
      this.bygg.framsteg();
      this.bygg.hand('skog:haller', d.rotter[0], 1, d.rotter[1]);
    }
  }
  /** Den som hoppar upp får trädet att gunga till. */
  ruska(fart: number) {
    this.vb += fart;
  }
  private landar() {
    Object.assign(this, { b: 1, vb: 0, landat: true });
    this.gang.oppen = true;
    this.slaKroppar(true);
    this.bygg.framsteg();
    this.bygg.hand('skog:kronan', this.d.rotter[0], 0.6, this.d.rotter[1]);
  }
  private slaKroppar(nere: boolean) {
    this.kropp.forEach((q, n) => q.form.setEnabled(nere === n > 0));
  }
  /** Trädet reser sig. Den som står på det får en snäll skjuts tillbaka till stranden. */
  private reser(v: Varld) {
    this.landat = this.gang.oppen = false;
    this.slaKroppar(false);
    this.vb = -0.3;
    ([0, 1] as const).forEach((i) => {
      if (!this.gang.pa[i]) return;
      const h = v.hundar[i];
      this.gang.av(h, i, 0, 0);
      this.kast = { i, fran: [h.x, h.y, h.z], tid: 0 };
      this.bygg.hand('skog:kastas', h.x, h.y, h.z, i);
    });
  }
  private flyger(v: Varld, k: NonNullable<BojLage['kast']>) {
    const h = v.hundar[k.i], till = this.d.skjuts, T = J.kast;
    k.tid += DT;
    const f = klam(k.tid / T);
    Object.assign(h, { x: k.fran[0] + (till[0] - k.fran[0]) * f, y: k.fran[1] + (till[1] - k.fran[1]) * f + Math.sin(f * Math.PI) * 2.4, z: k.fran[2] + (till[2] - k.fran[2]) * f, vx: 0, vz: 0, vy: 0, paMarken: f >= 1, snurr: f < 1 ? f * Math.PI * 2 : 0, fast: '', knuffar: false });
    vridTill(h, Math.PI, 0.1);
    if (f < 1) return;
    this.kast = null;
    this.bygg.hand('duns', h.x, h.y, h.z, k.i);
  }
}

// ---------- Den långa roten och stocken i lianerna ----------
/** Ett sovande blad tvärs över roten. Det viker undan för ett skall rakt under det. kvar är hur länge, och 0 är för alltid. */
export interface Hinder { s: number; under: P2; kvar: number }
export interface Rotvag {
  stam: Stam;
  /** Rotens ovansida, från stammen till spetsen över vattnet. */
  gang: Gang;
  hinder: Hinder[];
  /** Härifrån gungar roten, och så djupt går spetsen. */
  gunga: { fran: number; ned: number };
  /** Lianerna som stocken hänger i: hur långt ut på stocken de sitter, var den lilla står, och dit knutens lösa ände dinglar när lianen är slak. Den sista når den bara från stocken. */
  lianer: { s: number; under?: P2; bit?: P2 }[];
  /** Stockens ovansida när den ligger på plats. Så högt hänger den närmaste änden när noll, en och två knutar är borta, och så högt den bortre. */
  stock: Gang;
  hanger: { nara: readonly number[]; borta: number };
  /** Härifrån är man över ån, och dit bärs den som kom över ensam: den lilla och den stora. */
  land: number;
  hem: [P2, P2];
}
export class RotLage {
  readonly gang: GangLage;
  readonly stock: GangLage;
  /** Var på roten varje lian är fäst. Där ska den stora hoppa. */
  readonly fasten: number[];
  /** Sekunder kvar som varje blad är undanvikt, och hur undanvikt det är, från 0 till 1. */
  readonly kvar: number[];
  readonly vikt: number[];
  /** Hur djupt rotens spets är nere, från 0 till 1, och hur fort den rör sig. */
  dopp = 0;
  private vd = 0;
  /** Sekunder kvar som lianen på tur är slak. Då hänger knutens lösa ände så långt ner att den lilla kan bita i den. */
  slak = 0;
  readonly loss: boolean[];
  /** Hur högt stockens ändar hänger, och hur fort de rör sig. */
  nara: number;
  borta: number;
  private vn = 0;
  private vb = 0;
  /** Missar i rad. Efter två blir allt lite lugnare. */
  missar = 0;
  /** Sekunder sedan stocken landade, eller -1. */
  legat: number;
  /** Roten och stocken ett steg tidigare. Bilden ritas ofta mitt emellan två steg. */
  readonly forr = { dopp: 0, nara: 0, borta: 0 };
  constructor(readonly d: Rotvag, readonly klatt: StamLage, private bygg: Byggare) {
    const klar = (klatt.klar = bygg.lost(d.stam.id));
    this.gang = new GangLage(d.gang);
    this.stock = new GangLage(d.stock);
    this.fasten = d.lianer.map((q) => { const p = this.stock.punkt(q.s); return this.gang.vid(p.x, p.z)[0]; });
    this.kvar = d.hinder.map(() => (klar ? Infinity : 0));
    this.vikt = d.hinder.map(() => +klar);
    this.loss = d.lianer.map(() => klar);
    this.nara = klar ? 0 : d.hanger.nara[0];
    this.borta = klar ? 0 : d.hanger.borta;
    this.legat = klar ? 99 : -1;
    this.gang.hojd = (s) => -this.form(s) * this.dopp * d.gunga.ned;
    this.gang.landade = (i, s) => this.landade(i, s);
    this.gang.avOppen = klar;
    const L = this.stock.langd;
    this.stock.hojd = (s) => this.nara * (1 - s / L) + this.borta * (s / L);
    this.stock.oppen = klar;
    this.minns();
  }
  private minns() {
    const { dopp, nara, borta } = this;
    Object.assign(this.forr, { dopp, nara, borta });
  }
  get klar() {
    return this.klatt.klar;
  }
  /** Hur mycket roten gungar så här långt ut: ingenting vid den sista pelaren och mest i spetsen. */
  form(s: number) {
    const u = klam((s - this.d.gunga.fran) / (this.gang.langd - this.d.gunga.fran));
    return (u * u) / (u + 0.06) * 1.06;
  }
  /** Lianen som står på tur, eller -1. */
  get tur() {
    return this.loss.indexOf(false);
  }
  /** Står den stora på den delen av roten som gungar? */
  ute(i: H) {
    const a = this.gang.pa[i];
    return !this.klar && !!a && !a.sprang && this.form(a.s) > 0.03;
  }
  /** Står den stora rakt ovanför lianen som är på tur? */
  ratt(i: H) {
    const a = this.gang.pa[i];
    return !!a && !a.sprang && this.tur >= 0 && Math.abs(a.s - this.fasten[this.tur]) < V.ute;
  }
  /** Ett rejält hopp. Handlingsknappen duger lika bra som hoppknappen. */
  gunga(h: HundLage, i: H, kraft: number) {
    const a = this.gang.pa[i]!;
    if (a.luft > 0) return;
    a.vy = kraft;
    h.antalHopp++;
  }
  private landade(i: H, s: number) {
    if (this.klar || this.form(s) < 0.03) return;
    this.vd += V.small;
    const ratt = this.ratt(i), p = this.gang.punkt(s);
    if (ratt) (this.slak = V.slak + (this.missar >= 2 ? V.lugnt : 0)), this.bygg.framsteg();
    this.bygg.hand('skog:gungar', p.x, p.y, p.z, i, +ratt);
  }
  /** Har den stora kommit förbi bladet? */
  private forbi(n: number, stor: H) {
    return (this.gang.pa[stor]?.s ?? 0) > this.d.hinder[n].s + 0.35;
  }
  skall(h: HundLage, i: H) {
    if (this.klar) return;
    this.d.hinder.forEach((q, n) => {
      if (h.y > 3 || bort(h, ...q.under) > V.under) return;
      if (this.kvar[n] <= 0) this.bygg.framsteg();
      this.kvar[n] = q.kvar ? q.kvar + (this.missar >= 2 ? V.lugnt * 1.5 : 0) : Infinity;
      const p = this.gang.punkt(q.s);
      this.bygg.hand('skog:blad', p.x, p.y, p.z, i, n);
    });
  }
  /** Den lösa änden av knuten på tur, där den går att bita i, eller null om den lilla inte når den. Medan den stora är på väg förbi bladen behövs skallet till dem. */
  bitbar(h: HundLage, i: H, stor: H): { x: number; y: number; z: number } | null {
    const n = this.tur;
    return !this.klar && n >= 0 && this.forbi(this.d.hinder.length - 1, stor) && this.narKnuten(h, i, n) ? this.ande(n) : null;
  }
  /** Så långt ner hänger knutens lösa ände när lianen är slak. */
  ande(n: number) {
    const { s, bit } = this.d.lianer[n], p = this.stock.punkt(s);
    return bit ? { x: bit[0], y: 0.45, z: bit[1] } : { x: p.x, y: p.y + 0.3, z: p.z };
  }
  bit(i: H) {
    const n = this.tur, { x, y, z } = this.stock.punkt(this.d.lianer[n].s);
    if (this.slak <= 0) return this.bygg.hand('skog:sovknut', x, y, z, i, n);
    Object.assign(this, { missar: 0, slak: 0 });
    this.loss[n] = true;
    // Nu ska den lilla ut på stocken. Ramlar den stora ner ska hon hitta tillbaka på egen hand, så bladen stannar undan.
    if (this.tur === this.loss.length - 1) this.kvar.fill(Infinity);
    this.bygg.framsteg();
    this.bygg.hand('skog:knutloss', x, y, z, i, n);
    if (this.tur < 0) this.vb = -0.5;
  }
  /** Når den lilla knuten med tänderna? */
  narKnuten(h: HundLage, i: H, n: number) {
    const { s, bit } = this.d.lianer[n];
    if (bit) return h.y < 0.8 && bort(h, ...bit) < V.bit;
    const a = this.stock.pa[i];
    return !!a && Math.abs(a.s - s) < V.bit;
  }
  rora(v: Varld) {
    const { d } = this, stor = v.med('klibb'), a = this.gang.pa[stor];
    this.minns();
    // ---------- Bladen ----------
    d.hinder.forEach((q, n) => {
      const pa = !!a && Math.abs(a.s - q.s) < 0.95;
      if (this.kvar[n] > 0 && !pa) {
        this.kvar[n] = Math.max(0, this.kvar[n] - DT);
        // Bladet slog igen innan den stora hann förbi.
        if (this.kvar[n] <= 0 && a && !this.forbi(n, stor)) this.missar++, this.bygg.hand('skog:bladigen', ...this.punkten(q.s), undefined, n);
      }
      this.vikt[n] = klam(this.vikt[n] + (this.kvar[n] > 0 ? DT / 0.22 : -DT / 0.4));
    });
    const stopp = d.hinder.find((q, n) => this.vikt[n] < 0.5 && !this.forbi(n, stor) && (!a || a.s < q.s));
    this.gang.tak = stopp ? Math.max(stopp.s - 0.85, a?.s ?? 0) : Infinity;
    // ---------- Roten gungar ----------
    const tyngd = a && !a.sprang && a.luft <= 0 ? (0.4 + 0.6 * this.form(a.s)) * +(this.form(a.s) > 0.01) * V.vikt : 0, forr = this.slak;
    this.vd += ((tyngd - this.dopp) * V.styv - this.vd * V.daempar) * DT;
    this.dopp = Math.max(-0.35, this.dopp + this.vd * DT);
    this.slak = Math.max(0, this.slak - DT);
    if (forr > 0 && this.slak <= 0 && !this.klar && v.hundar.some((h, i) => this.tur >= 0 && this.narKnuten(h, i as H, this.tur))) this.missar++;
    // ---------- Stocken ----------
    if (this.legat >= 0) this.legat += DT;
    if (this.klar) return;
    const lossade = this.loss.slice(0, -1).filter(Boolean).length, dit = d.hanger.nara[lossade], nere = lossade === this.loss.length - 1;
    if (!nere) {
      this.vn += ((dit - this.form(this.fasten[lossade]) * this.dopp * d.gunga.ned - this.nara) * 60 - this.vn * 5) * DT;
      this.nara = Math.max(0.3, this.nara + this.vn * DT);
    } else if (this.nara > 0) {
      this.vn -= V.fall * DT;
      this.nara = Math.max(0, this.nara + this.vn * DT);
      if (this.nara <= 0) (this.vn = 0), this.bygg.framsteg(), this.bygg.hand('skog:stocken', ...d.stock.linje[0], undefined, 0);
    }
    this.stock.oppen = nere && this.nara <= 0;
    // Den som står under knuffas mjukt åt sidan när änden kommer ner.
    if (lossade && this.nara > 0) v.hundar.forEach((h, i) => {
      const [s, bredvid] = this.stock.vid(h.x, h.z), p = this.stock.punkt(s), x = h.x - p.x, z = h.z - p.z;
      if (h.y < 1 && s < 2 && bredvid < 0.95) this.bygg.skjuts(i as H, (x / (bredvid || 1)) * 3 + (bredvid < 0.05 ? 3 : 0), (z / (bredvid || 1)) * 3);
    });
    if (this.tur >= 0) return void (this.stock.tak = this.stock.langd - 1.4);
    this.vb -= V.fall * 0.6 * DT;
    this.borta = Math.max(0, this.borta + this.vb * DT);
    if (this.borta > 0) return;
    this.stock.tak = Infinity;
    this.klatt.klar = this.gang.avOppen = true;
    this.legat = 0;
    this.kvar.fill(Infinity);
    this.bygg.framsteg();
    this.bygg.hand('skog:stocken', ...d.stock.linje.at(-1)!, undefined, 1);
  }
  private punkten(s: number): [number, number, number] {
    const { x, y, z } = this.gang.punkt(s);
    return [x, y, z];
  }
}

// ---------- Den ihåliga boken ----------
/** Kanten högst upp går att gå på. Längst bort på den växer en knopp med ett guldben i, som öppnar sig när det lyser nedifrån hålet. */
export interface Bok { gang: Gang; knopp: P3; ben: number }
export class BokLage {
  readonly gang: GangLage;
  /** Sekunder kvar som knoppen får ljus, och hur öppen den är, från 0 till 1. */
  ljus = 0;
  oppen = 0;
  constructor(readonly d: Bok, readonly klatt: StamLage, private bygg: Byggare) {
    this.gang = new GangLage(d.gang);
  }
  /** Knoppen öppnar sig först när den stora är där uppe och ser den. Därför behövs den lilla en gång till. */
  skall(i: H) {
    if (!this.gang.pa.some((a) => a && !a.sprang)) return;
    this.ljus = O.ljus;
    if (this.oppen < 0.1) this.bygg.hand('skog:knopp', ...this.d.knopp, i);
  }
  rora(v: Varld) {
    const tagen = v.ben.has(this.d.ben);
    this.ljus = Math.max(0, this.ljus - DT);
    this.oppen = klam(this.oppen + (this.ljus > 0 || tagen ? DT / 0.45 : -DT / 0.9));
  }
}
export { K as KLATTRA };
