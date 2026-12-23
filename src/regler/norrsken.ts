import { INST } from '../installningar';
import { klam, kurva, vaglangd, type Kana, type P3 } from './fjallvagar';
import { Vaxel, type Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.sken;
/**
 * Ett band av norrsken som går att göra till en väg. Den stora håller i knuten med svansen, och då sänker sig bandet i en båge till andra sidan.
 * Där den lilla skäller blir ljuset fast mark, så länge vännen håller. När stjärnan på andra sidan tänds sitter bågen fast för alltid.
 */
export interface Bage {
  id: string;
  /** Knuten som den stora håller i. */
  knut: P3;
  /** Vägen från kant till kant. Finns det två går det att sikta med spaken, och den första leder vidare. */
  vagar: P3[][];
  bredd: number;
  /** Stjärnan. När den lilla skäller nära den medan bandet hänger nere är bågen klar. */
  stjarna: P3;
  /** Den stora bär änden med sig i svansen och går själv ut på ljuset. Bakom dem rullar det ihop sig igen. */
  bar?: true;
  /** Den här bågen är en rutschkana ner. */
  kana?: Kana;
}
/** En bit av bågen att gå på, från punkt till punkt. */
export interface Bit { a: P3; b: P3; fast: number }

export class BageLage {
  /** Hur långt ner bandet har kommit, från 0 till 1. */
  nere = 0;
  /** Vilken väg bandet pekar mot: 0 är den första och 1 den andra, och däremellan svänger det. */
  sikte = 0;
  haller = false;
  /** Där knuten är just nu. Den som bär den tar den med sig. */
  knut: P3;
  /** Bitarna av varje väg. */
  readonly bitar: Bit[][];
  /** Sekunder sedan den blev klar. */
  sedan = 0;
  constructor(readonly d: Bage, public klar: boolean) {
    this.knut = d.knut;
    this.bitar = d.vagar.map((vag, n) => {
      const antal = Math.max(3, Math.round(vaglangd(vag) / 1.15));
      return Array.from({ length: antal }, (_, k) => ({ a: kurva(vag, k / antal), b: kurva(vag, (k + 1) / antal), fast: klar && !n ? 1 : 0 }));
    });
    if (klar) (this.nere = 1), (this.sedan = 99);
  }
  /** Vägen den är riktad mot just nu, eller -1 medan den svänger. */
  get vag() {
    const n = Math.round(this.sikte);
    return Math.abs(this.sikte - n) < 0.06 ? n : -1;
  }
}

export class Sken {
  readonly bagar: BageLage[];
  private kroppar: Kroppen[][][];
  /** Biten som varje hund står på: bågen, vägen och bitens nummer. */
  readonly pa: ([number, number, number] | null)[] = [null, null];
  /** Knappen för den som bär ett band. */
  private vaxel = new Vaxel();
  /** Biten som varje hund gick på senast. Den glöms först på riktig mark, inte ute på kanten av ljuset. */
  private gick: ([number, number, number] | null)[] = [null, null];
  paMark(i: number) {
    this.gick[i] = null;
  }

  constructor(private v: Varld, private bygg: Byggare, delar: Bage[]) {
    this.bagar = delar.map((d) => new BageLage(d, bygg.lost(d.id)));
    this.kroppar = this.bagar.map((q) => q.bitar.map((bitar) => bitar.map(({ a, b }) => {
      const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz);
      const k = bygg.block({ x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, topp: a[1], slutt: b[1], b: q.d.bredd, h: 0.4, d: l + 0.02, typ: 'osynlig', vrid: Math.atan2(-dx, -dz) });
      k.form.setEnabled(false);
      return k;
    })));
    this.bagar.forEach((_, n) => this.satt(n));
  }
  hitta(id: string) {
    return this.bagar.find((q) => q.d.id === id)!;
  }
  grepp() {
    // En båge i taget: nästa går att ta tag i först när den före sitter fast.
    const h = this.v.hundar[this.v.med('klibb')], nasta = this.bagar.find((q) => !q.klar);
    return this.bagar.filter((q) => q === nasta && !q.d.bar && Math.abs(h.y - q.d.knut[1]) < 1.4).map((q) => ({ id: q.d.id, x: q.d.knut[0], z: q.d.knut[2], r: -1.6 }));
  }
  /** Mitt på ljuset där hunden gick när den ramlade, om det fortfarande lyser där. */
  plats(i: number): P3 | null {
    const [n, m, k] = this.gick[i] ?? [-1, 0, 0], q = this.bagar[n];
    if (!q || q.bitar[m][k].fast <= 0 || (!q.klar && q.nere <= 0.25)) return null;
    const { a, b } = q.bitar[m][k];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  }
  /** Bara det som lyser fast går att gå på, och rutschkanan bara att åka i. */
  private satt(n: number) {
    const q = this.bagar[n];
    this.kroppar[n].forEach((vag, m) => vag.forEach((k, i) => k.form.setEnabled(!q.d.kana && q.bitar[m][i].fast > 0 && (q.klar || q.nere > 0.25))));
  }
  /** Kanan som går att åka i just nu, för den som står vid början. */
  kana(h: HundLage) {
    return this.bagar.find((q) => q.klar && q.d.kana && q.sedan > 2.4 && Math.hypot(h.x - q.d.kana.vag[0][0], h.z - q.d.kana.vag[0][2]) < q.d.kana.r && Math.abs(h.y - q.d.kana.vag[0][1]) < 0.7)?.d.kana;
  }

  skall(h: HundLage, i: 0 | 1) {
    this.bagar.forEach((q, n) => {
      if (q.klar || q.nere < 0.6 || q.vag < 0) return;
      const bitar = q.bitar[q.vag], nya = bitar.filter((b) => b.fast <= 0 && Math.hypot((b.a[0] + b.b[0]) / 2 - h.x, (b.a[2] + b.b[2]) / 2 - h.z) < N.radie);
      nya.forEach((b) => (b.fast = 1));
      if (nya.length) this.bygg.hand('fjall:ljus', h.x, h.y, h.z, i, nya.length);
      if (nya.length) this.bygg.framsteg();
      const [x, y, z] = q.d.stjarna;
      if (Math.hypot(x - h.x, z - h.z) < N.radie && Math.abs(y - h.y) < 4 && !q.vag && !q.d.bar) {
        this.tand(q, n, i);
      }
      this.satt(n);
    });
  }

  /** Stjärnan på andra sidan tänds, och bågen sitter fast. */
  private tand(q: BageLage, n: number, i: number) {
    q.klar = true;
    q.nere = 1;
    q.bitar[0].forEach((b) => (b.fast = 1));
    this.satt(n);
    this.bygg.hand('fjall:stjarna', ...q.d.stjarna, i, n);
    this.bygg.framsteg();
  }

  /** Den stora tar knuten i svansen och går ut på ljuset, så länge knappen är nere. Tappar den taget där ute går det att ta tag igen var den än står på bandet. */
  styr(h: HundLage, i: 0 | 1, s: Styrning) {
    if (this.v.typer[i].formaga !== 'klibb') return;
    this.bagar.forEach((q, n) => {
      if (!q.d.bar || q.klar || this.bagar.some((p, m) => m < n && !p.klar)) return;
      const [x, y, z] = q.knut, hade = q.haller, nar = !h.ombord && (hade || this.pa[i]?.[0] === n || (Math.hypot(h.x - x, h.z - z) < 2 && Math.abs(h.y - y) < 1.4));
      if (!nar) this.vaxel.pa = false;
      q.haller = nar && this.vaxel.las(this.v.vaxla[i], s);
      if (q.haller && !hade) this.bygg.hand('fjall:band', h.x, h.y, h.z, i, n);
      if (!q.haller) return void (hade && this.bygg.hand('fjall:lyfter', h.x, h.y, h.z, i, n));
      this.bygg.slapp(i);
      q.knut = [h.x - Math.sin(h.vinkel) * 0.7, h.y, h.z - Math.cos(h.vinkel) * 0.7];
      this.bygg.skjuts(i, -h.vx * N.tungt, -h.vz * N.tungt);
      const slut = q.bitar[0].at(-1)!.b;
      if (h.paMarken && Math.hypot(h.x - slut[0], h.z - slut[2]) < 1.6 && Math.abs(h.y - slut[1]) < 0.5) this.tand(q, n, i);
    });
  }
  /** Det som ligger bakom dem båda rullar ihop sig igen. */
  private rullaIhop(q: BageLage, n: number) {
    const slut = q.bitar[0].at(-1)!.b, var_ = this.v.hundar.map((h, i) => (this.pa[i]?.[0] === n ? this.pa[i]![2] : Math.hypot(h.x - slut[0], h.z - slut[2]) < 5 && h.y > slut[1] - 1 ? q.bitar[0].length : -1)), sist = Math.min(...var_) - 2;
    q.bitar[0].forEach((b, k) => k < sist && (b.fast = 0));
  }

  steg(styr: readonly [Styrning, Styrning]) {
    const stor = this.v.med('klibb'), ankare = this.v.hundar[stor];
    this.v.hundar.forEach((h, i) => this.under(h, i));
    this.bagar.forEach((q, n) => {
      if (q.klar) return void (q.sedan += DT);
      const fore = q.haller, nere = q.nere;
      if (!q.d.bar) q.haller = ankare.fast === q.d.id;
      else if (q.haller) this.rullaIhop(q, n);
      if (q.haller && !fore) this.bygg.hand('fjall:band', ...q.d.knut, stor, n);
      if (!q.haller && fore) this.bygg.hand('fjall:lyfter', ...q.d.knut, stor, n);
      // Har den stora hunnit över innan bandet lyfte finns det ingen kvar som kan hålla i det. Då sitter det fast ändå.
      const slut = q.bitar[0].at(-1)!.b;
      if (!q.d.kana && this.bagar.every((p, m) => m >= n || p.klar) && ankare.paMarken && !this.pa[stor] && Math.hypot(ankare.x - slut[0], ankare.z - slut[2]) < 5 && Math.abs(ankare.y - slut[1]) < 0.6) return this.tand(q, n, stor);
      // Så länge ett moln bär tillbaka någon hänger bandet kvar och väntar.
      const vantar = q.nere > 0.25 && this.v.hundar.some((h) => h.ombord === 'moln');
      q.nere = klam(q.nere + (q.haller ? DT / N.ner : vantar ? 0 : -DT / (q.d.bar ? N.uppBuren : N.upp)), 0, 1);
      if (q.haller && q.d.vagar.length > 1) this.sikta(q, styr[stor].x, n);
      // Den som släpper: bandet bleknar i tre steg innan det lyfter, och då är det ljusa borta.
      if (nere > 0.25 && q.nere <= 0.25) {
        q.bitar.forEach((vag) => vag.forEach((b) => (b.fast = 0)));
        q.knut = q.d.knut;
      }
      this.satt(n);
    });
  }
  /** Spaken svänger bandet mellan de två målen. Står någon på det rör det sig inte. */
  private sikta(q: BageLage, x: number, n: number) {
    if (this.pa.some((p) => p?.[0] === n) || this.v.hundar.some((h) => h.ombord === 'moln')) return;
    const slut = q.d.vagar.map((vag) => vag.at(-1)![0]), hoger = slut[0] > slut[1] ? 0 : 1, mal = Math.abs(x) > 0.35 ? (x > 0 ? hoger : 1 - hoger) : Math.round(q.sikte), fore = q.vag;
    q.sikte = klam(q.sikte + klam(mal - q.sikte, -N.sikta * DT, N.sikta * DT), 0, 1);
    if (fore >= 0 && q.vag < 0) {
      q.bitar.forEach((vag) => vag.forEach((b) => (b.fast = 0)));
      this.bygg.hand('fjall:siktar', ...q.d.knut, this.v.med('klibb'), n);
    }
  }
  /** Varje steg på ljuset ger en ton. */
  private under(h: HundLage, i: number) {
    const fore = this.pa[i];
    let nu: [number, number, number] | null = null, narmast = 0.2;
    if (!h.ombord)
      this.bagar.forEach((q, n) => q.d.kana || q.bitar.forEach((vag, m) => vag.forEach((b, k) => {
        if (b.fast <= 0) return;
        // Den närmaste biten räknas, så att man står på bågen även längst ut i en kurva.
        const dx = b.b[0] - b.a[0], dz = b.b[2] - b.a[2], f = klam(((h.x - b.a[0]) * dx + (h.z - b.a[2]) * dz) / (dx * dx + dz * dz), 0, 1), y = b.a[1] + (b.b[1] - b.a[1]) * f;
        const ut = Math.hypot(h.x - b.a[0] - dx * f, h.z - b.a[2] - dz * f) - q.d.bredd / 2;
        const andan = (k === 0 && f === 0) || (k === vag.length - 1 && f === 1);
        if (!andan && ut < narmast && h.y - y < 1.8 && h.y - y > -0.5) (nu = [n, m, k]), (narmast = ut);
      })));
    this.pa[i] = nu;
    if (h.paMarken && nu) this.gick[i] = nu;
    if (nu && h.paMarken && (!fore || fore[2] !== nu[2] || fore[0] !== nu[0])) this.bygg.hand('fjall:ton', h.x, h.y, h.z, i, nu[2]);
  }
  losta() {
    return this.bagar.filter((q) => q.klar).map((q) => q.d.id);
  }

  /** Datorns hund som håller i ett band med två mål siktar dit vännen vill: åt den sida där vännen står. */
  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    const bars = this.bagar.findIndex((q) => q.d.bar && q.haller && !q.klar);
    if (bars >= 0 && i === this.v.med('klibb')) return this.barvidare(i, s, bars);
    const jag = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1], n = this.bagar.findIndex((q) => q.d.id === jag.fast && q.d.vagar.length > 1);
    if (n < 0 || i !== this.v.med('klibb') || Math.hypot(van.x - jag.x, van.z - jag.z) > INST.kompis.narvaro) return null;
    const q = this.bagar[n], [a, b] = q.d.vagar, mitt = (a[0][0] + b[0][0]) / 2, hoger = a.at(-1)![0] > b.at(-1)![0] ? 0 : 1;
    const vill = this.pa[i ? 0 : 1]?.[1] ?? (Math.hypot(van.x - b.at(-1)![0], van.z - b.at(-1)![2]) < 4 ? 1 : van.x > mitt ? hoger : 1 - hoger);
    return { ...s, x: vill === hoger ? 1 : -1, hallerFormaga: true };
  }
  /** Datorns hund bär änden och går strax bakom vännen, så långt ljuset räcker. */
  private barvidare(i: 0 | 1, s: Styrning, n: number): Styrning {
    const q = this.bagar[n], bitar = q.bitar[0], h = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1], jag = this.pa[i]?.[2] ?? -1, slut = bitar.at(-1)!.b;
    const vannen = this.pa[i ? 0 : 1]?.[2] ?? (Math.hypot(van.x - slut[0], van.z - slut[2]) < 5 ? bitar.length + 3 : 0), morkt = bitar.findIndex((b, k) => k > jag && b.fast <= 0), nar = Math.min(vannen - 1.5, morkt < 0 ? bitar.length : morkt - 1.4);
    const still = { ...s, x: 0, z: 0, hopp: 0, formaga: 0, hallerFormaga: true };
    if (jag >= nar || q.nere < 0.95) return still;
    const [x, , z] = kurva(q.d.vagar[0], Math.min(1, (jag + 2.2) / bitar.length)), dx = x - h.x, dz = z - h.z, l = Math.hypot(dx, dz) || 1;
    return { ...still, x: dx / l, z: dz / l };
  }
}
