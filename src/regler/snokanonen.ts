import { INST } from '../installningar';
import type { Mal } from './bana';
import { klam, vand, type P3, type Skuttare } from './fjallvagar';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, K = INST.fjall.kanon;
type H = 0 | 1;
type XZ = [x: number, z: number];

/** En snökanon: vridpunkten, åt vilket håll den skjuter (-1 är bortåt), vem som håller i handtaget, och pumpen som vännen hoppar på. */
export interface Kanonplats { x: number; z: number; mot: -1 | 1; siktar: 'skall' | 'klibb'; pump: XZ }
export interface Kanonplan {
  id: string;
  /** Marken på båda sidor, och kanterna på ravinen. */
  y: number;
  kant: [fram: number, bort: number];
  /** Så högt står det varma vattnet i källan där nere. */
  vatten: number;
  /** Stenarna i källan där snön lägger sig, i den ordning man hoppar. */
  hyllor: XZ[];
  /** Den lilla kanonen bortom ravinen matas av en slang från pumpen på den här sidan. */
  kanoner: [Kanonplats, Kanonplats];
}
/** En hylla av snö: hur stor den är (0–1), hur hårt packad (0–1), om den bär, om den också håller för den stora, och hur många sekunder den står sig. */
export interface Snohylla { f: number; pack: number; bar: boolean; hard: boolean; kvar: number }

/**
 * Över ravinen finns ingen bro, bara tre stenar i en varm källa. Den ena hunden vrider snökanonen med handtaget i munnen, och den andra hoppar på pumpen: ju tätare hopp, desto längre når strålen.
 * Så bygger de en trappa av snö, som smälter i ångan efter en stund. Först siktar den stora och den lilla pumpar och springer över. Den lösa snön bär bara en så lätt hund.
 * På andra sidan står nästa kanon. Den siktar den lilla med, och den stora stampar på den tunga pumpen, som packar snön så hårt att den bär henne också.
 */
export class Snokanonen {
  klar: boolean;
  tid = 0;
  /** Åt vilket håll varje kanon pekar, i radianer, och trycket i den (0–1). */
  readonly sikte = [0, 0];
  readonly tryck = [0, 0];
  /** Hur långt ner varje pump är tryckt (0–1), och hur mycket snö som far ur mynningen. */
  readonly tag = [0, 0];
  readonly stral = [0, 0];
  readonly hyllor: Snohylla[];
  /** Var strålen landar just nu, för varje kanon. Den släpar efter lite, för snön är i luften en stund. */
  readonly landar: [XZ, XZ];
  /** Vem som håller i handtaget på varje kanon. */
  readonly haller: [boolean, boolean] = [false, false];
  missar = 0;
  private kroppar: Kroppen[];
  private hog = [0, 0];
  private drojer = 0;
  private malet = [-1, -1];

  constructor(private v: Varld, private bygg: Byggare, readonly d: Kanonplan, private skutt: Skuttare) {
    this.klar = bygg.lost(d.id);
    this.hyllor = d.hyllor.map(() => ({ f: this.klar ? 1 : 0, pack: this.klar ? 1 : 0, bar: this.klar, hard: this.klar, kvar: 0 }));
    this.kroppar = d.hyllor.map(([x, z]) => bygg.rund(x, d.y, z, K.r, 1.2, this.klar));
    this.landar = d.kanoner.map((q): XZ => this.punkt(q, 0, 0)) as [XZ, XZ];
    for (const [k, q] of d.kanoner.entries()) bygg.rund(q.x, d.y + (k ? 1.1 : 1.6), q.z, k ? 0.55 : 0.85, k ? 1.1 : 1.6, true), bygg.rund(...this.plattan(k), K.pump, 0.4, true);
  }
  private plattan(k: number): P3 { const [x, z] = this.d.kanoner[k].pump; return [x, this.d.y + 0.28, z]; }
  siktar(k: number) { return this.v.med(this.d.kanoner[k].siktar) as H; }
  pumpar(k: number) { return (this.siktar(k) ? 0 : 1) as H; }
  /** Hur mycket lättare allt har blivit: snön står sig längre, strålen behöver inte träffa lika rätt och den dras mot hyllan. */
  get mer() { return 1 + 0.16 * Math.min(9, this.missar); }
  private punkt(q: Kanonplats, a: number, langd: number): XZ { return [q.x + Math.sin(a) * langd, q.z + q.mot * Math.cos(a) * langd]; }
  /** Så långt når strålen med det här trycket, och tvärtom. */
  langd(p: number) { return K.nar[0] + (K.nar[1] - K.nar[0]) * p; }
  /** Vinkeln och avståndet från en kanon till en hylla. */
  till(k: number, n: number): { a: number; l: number } { const q = this.d.kanoner[k], [x, z] = this.d.hyllor[n]; return { a: Math.atan2(x - q.x, (z - q.z) * q.mot), l: Math.hypot(x - q.x, z - q.z) }; }
  /** Där den som siktar står och håller handtaget. Handtaget sitter mitt emot mynningen. */
  handtag(k: number): XZ { const q = this.d.kanoner[k]; return this.punkt(q, this.sikte[k], -K.arm[k]); }
  /** Över den varma källan. Där är det vattnet som kastar upp hunden igen, inte molnen. */
  overKallan(h: { z: number }) { return h.z < this.d.kant[0] + 0.4 && h.z > this.d.kant[1] - 0.4; }
  over(h: { z: number }) { return h.z < this.d.kant[1] - 0.2; }
  /** Hur många hyllor som bär just nu, för den här hunden. */
  redo(i: H) { return this.hyllor.every((q) => q.bar && (q.hard || i === this.v.med('skall'))); }

  // ---------- Hundarna ----------
  private vidTaget(h: HundLage, k: number) { const [x, z] = this.handtag(k); return Math.hypot(h.x - x, h.z - z) < 1.25 && Math.abs(h.y - this.d.y) < 0.4; }
  /** Vilken kanon hunden siktar med, eller -1. */
  tar(i: H) { return this.haller.findIndex((q, k) => q && this.siktar(k) === i); }
  styr(h: HundLage, i: H, s: Styrning): boolean {
    const { d } = this, k = this.siktar(0) === i ? 0 : 1;
    const nu = !this.klar && !!s.hallerFormaga && !s.hopp && (h.ombord === d.id || (!h.ombord && h.paMarken && !h.bubbla && this.vidTaget(h, k)));
    if (nu && !this.haller[k]) this.bygg.hand('fjall:kanontag', h.x, h.y + 0.6, h.z, i, k);
    this.haller[k] = nu;
    if (nu) {
      h.ombord = d.id;
      this.sikte[k] = klam(this.sikte[k] - s.x * K.vrider * DT, -K.vid, K.vid);
      const [x, z] = this.handtag(k), q = d.kanoner[k], dx = klam(x - h.x, -5 * DT, 5 * DT), dz = klam(z - h.z, -5 * DT, 5 * DT);
      Object.assign(h, { vx: dx / DT, vy: 0, vz: dz / DT, x: h.x + dx, z: h.z + dz, y: d.y, paMarken: true, fast: '', snurr: 0 });
      vand(h, Math.atan2(q.x - h.x, q.z - h.z), 12);
      this.bygg.knapp(i, { ...s, formaga: 0 });
      return true;
    }
    if (h.ombord === d.id) h.ombord = '';
    // Ner i den varma källan. Strålen där nere kastar upp hunden igen på den sida den kom ifrån.
    if (h.ombord || h.y > d.vatten + 0.9 || !this.overKallan(h)) return false;
    const vannen = this.v.hundar[i ? 0 : 1], sida = h.z < (this.klar ? (d.kant[0] + d.kant[1]) / 2 : d.kant[1] + 1.2) ? 1 : 0;
    if (!this.klar) this.missar++;
    this.bygg.hand('fjall:kallan', h.x, d.vatten, h.z, i);
    const x = klam(h.x, -4.5, 4.5), [px] = [Math.hypot(vannen.x - x, vannen.z - d.kant[0] - 1.4) < 1.2 ? x + 1.8 : x];
    this.skutt.ivag(h, i, sida ? [px, d.y, d.kant[1] - 1.4] : [px, d.y, d.kant[0] + 1.4], 1.15, 3.4, 1, () => this.bygg.hand('fjall:landar', h.x, h.y, h.z, i));
    return true;
  }

  // ---------- Pumparna, strålen och snön ----------
  private pumpa(k: number) {
    const i = this.pumpar(k), h = this.v.hundar[i], [x, y, z] = this.plattan(k), pa = h.paMarken && !h.ombord && Math.hypot(h.x - x, h.z - z) < K.pump + 0.35 && Math.abs(h.y - y) < 0.3;
    // Varje gång hunden landar på plattan går den i botten.
    if (pa && this.hog[k] > 0.25) {
      this.tryck[k] = Math.min(1, this.tryck[k] + K.tag * (1 - 0.5 * this.tryck[k]));
      this.tag[k] = 1;
      this.bygg.hand('fjall:pumpar', x, y, z, i, k);
    }
    this.hog[k] = pa ? 0 : Math.max(this.hog[k], Math.hypot(h.x - x, h.z - z) < 1.6 ? h.y - y : 0);
    this.tag[k] = Math.max(pa ? 0.1 : 0, this.tag[k] - DT * 4);
    this.tryck[k] *= Math.exp(-K.pyser * DT);
  }
  private skjut(k: number) {
    const q = this.d.kanoner[k], pa = this.haller[k] && this.tryck[k] > 0.05 && !this.klar;
    this.stral[k] += ((pa ? 1 : 0) - this.stral[k]) * Math.min(1, 9 * DT);
    // Den som har missat får hjälp av vinden: strålen dras mot den hylla som är närmast.
    let [mx, mz] = this.punkt(q, this.sikte[k], this.langd(this.tryck[k]));
    const [hx, hz] = [...this.d.hyllor].sort((a, b) => Math.hypot(a[0] - mx, a[1] - mz) - Math.hypot(b[0] - mx, b[1] - mz))[0], hjalp = klam(this.missar * 0.1, 0, 0.75), p = this.landar[k];
    (mx += (hx - mx) * hjalp), (mz += (hz - mz) * hjalp);
    (p[0] += (mx - p[0]) * Math.min(1, 6 * DT)), (p[1] += (mz - p[1]) * Math.min(1, 6 * DT));
    if (this.stral[k] < 0.5) return;
    this.hyllor.forEach((y, m) => {
      const [x, z] = this.d.hyllor[m], ratt = klam((K.traff * this.mer - Math.hypot(p[0] - x, p[1] - z)) / 0.6, 0, 1);
      if (!ratt) return;
      const fore = y.f;
      y.f = Math.min(1, y.f + (ratt * DT) / K.fyller);
      if (Math.floor(fore * 4) !== Math.floor(y.f * 4)) this.bygg.hand('fjall:snohylla', x, this.d.y, z, undefined, Math.floor(y.f * 4));
      if (y.f < 1) return;
      // Den tunga pumpen packar snön, lager för lager.
      if (k === 1) y.pack = Math.min(1, y.pack + (ratt * DT) / K.packar);
      const ny = !y.bar || (k === 1 && !y.hard && y.pack >= 1);
      y.hard = y.pack >= 1;
      y.kvar = K.star * this.mer;
      if (!ny) return;
      y.bar = true;
      this.kroppar[m].form.setEnabled(true);
      this.bygg.hand('fjall:hyllan', x, this.d.y, z, undefined, m);
      this.bygg.framsteg();
      this.drojer = 0;
    });
  }
  private smalt() {
    this.hyllor.forEach((y, m) => {
      const [x, z] = this.d.hyllor[m];
      if (y.bar) {
        // Den lösa snön håller inte för den stora.
        const tung = this.v.hundar[this.v.med('klibb')];
        if (!y.hard && !tung.ombord && tung.paMarken && Math.hypot(tung.x - x, tung.z - z) < K.r + 0.3 && Math.abs(tung.y - this.d.y) < 0.3) return this.rasar(m, 'fjall:sjunker');
        if ((y.kvar -= DT) > 0) return;
        y.f -= DT / K.smalter;
        if (y.f < 0.5) this.rasar(m, 'fjall:smalter');
      } else y.f = Math.max(0, y.f - DT * 0.035 / this.mer);
    });
  }
  private rasar(m: number, typ: 'fjall:sjunker' | 'fjall:smalter') {
    const y = this.hyllor[m], [x, z] = this.d.hyllor[m];
    Object.assign(y, { f: 0.3, pack: 0, bar: false, hard: false, kvar: 0 });
    this.kroppar[m].form.setEnabled(false);
    this.bygg.hand(typ, x, this.d.y, z, undefined, m);
  }
  steg() {
    this.tid += DT;
    if (this.klar) return;
    const { hundar } = this.v;
    if (hundar.every((h) => h.z > this.d.kant[0] + 14)) return;
    for (const k of [0, 1]) this.pumpa(k), this.skjut(k);
    this.smalt();
    // Går det trögt blir det sakta lättare, även om ingen har ramlat i.
    if (this.stral.some((q) => q > 0.5) && (this.drojer += DT) > K.trogt) (this.drojer = 0), this.missar++;
    if (!hundar.every((h) => this.over(h) && (!h.ombord || h.ombord === this.d.id) && h.paMarken && Math.abs(h.y - this.d.y) < 0.3)) return;
    this.klar = true;
    this.haller[0] = this.haller[1] = false;
    hundar.forEach((h) => h.ombord === this.d.id && (h.ombord = ''));
    // Nu är källan avkyld av all snö, och trappan står kvar.
    this.hyllor.forEach((y, m) => (Object.assign(y, { f: 1, pack: 1, bar: true, hard: true }), this.kroppar[m].form.setEnabled(true)));
    this.bygg.hand('fjall:over', this.d.kanoner[1].x, this.d.y + 1, this.d.kant[1] - 1);
    this.bygg.framsteg();
  }
  losta() { return this.klar ? [this.d.id] : []; }
  /** Den stora kan inte komma över före den lilla. Skulle det ändå hända får den lilla hjälp över. */
  fel(i: H) { return !this.klar && i === this.v.med('skall') && !this.over(this.v.hundar[i]) && this.over(this.v.hundar[i ? 0 : 1]) && this.v.hundar[i ? 0 : 1].paMarken; }
  runt(): [number, number, number][] { return this.d.kanoner.map((q, k) => [q.x, q.z, k ? 0.6 : 0.9]); }
  glid(): [object, string[], number][] {
    return [[this.sikte, ['0', '1'], 0.2], [this.tryck, ['0', '1'], 0.5], [this.tag, ['0', '1'], 0.7], [this.stral, ['0', '1'], 0.5], [this.landar[0], ['0', '1'], 1], [this.landar[1], ['0', '1'], 1], ...this.hyllor.map((q): [object, string[], number] => [q, ['f', 'pack'], 0.2])];
  }

  // ---------- Datorns hund, och tassarna som visar vägen ----------
  /** Vilken hylla som ska fyllas nu. Den som siktar rättar sig efter hur långt strålen når, och den som pumpar efter vart kanonen pekar. */
  private hylla(k: number, sikta: boolean): number {
    const kvar = this.hyllor.map((_, n) => n).filter((n) => { const q = this.hyllor[n]; return !q.bar || (k === 1 && !q.hard) || q.kvar < 5; });
    if (!kvar.length) return -1;
    const nu = this.malet[k], v = (n: number) => { const t = this.till(k, n); return sikta ? Math.abs(t.l - this.langd(this.tryck[k])) - (n === nu ? 2.6 : 0) : Math.abs(t.a - this.sikte[k]) * 9 - (n === nu ? 0.6 : 0); };
    return kvar.sort((a, b) => v(a) - v(b))[0];
  }
  kompis(i: H, s: Styrning): Styrning | null {
    if (this.klar) return null;
    const k = this.siktar(0) === i ? 0 : 1, h = this.v.hundar[i];
    if (k === 0 ? !this.over(this.v.hundar[this.pumpar(0)]) : this.over(h)) {
      if (!this.vidTaget(h, k) && h.ombord !== this.d.id) return null;
      const n = (this.malet[k] = this.hylla(k, true)), a = n < 0 ? 0 : this.till(k, n).a - this.sikte[k];
      // Först ett stadigt tag, sedan åt sidan.
      return { ...s, x: h.ombord === this.d.id ? klam(-a * 7, -1, 1) : 0, z: 0, hopp: 0, formaga: 0, hallerFormaga: true };
    }
    // Vid pumpen: ett hopp så fort trycket är på väg att bli för lågt.
    const p = this.pumpar(0) === i ? 0 : 1, [x, y, z] = this.plattan(p);
    if (this.redo(i) || Math.hypot(h.x - x, h.z - z) > K.pump * 0.8 || h.y < y - 0.2) return null;
    const n = this.hylla(p, false), vill = n < 0 ? 0 : (this.till(p, n).l - K.nar[0]) / (K.nar[1] - K.nar[0]);
    return { ...s, x: klam((x - h.x) * 2, -0.4, 0.4), z: klam((z - h.z) * 2, -0.4, 0.4), formaga: 0, hopp: h.paMarken && this.haller[p] && this.tryck[p] * 0.85 < vill - 0.09 ? 1 : 0 };
  }
  mal(i: H): Mal | null {
    if (this.klar) return null;
    const h = this.v.hundar[i], { d } = this, liten = i === this.v.med('skall'), o = this.v.hundar[i ? 0 : 1];
    // Över trappan, en hylla i taget. Den som bara står längst ut på kanten, eller på en udde vid sidan, är inte på väg över, den ska tillbaka till sin plats.
    const pa = h.z < d.kant[0] - 0.6 && h.z > d.kant[1] && Math.abs(h.x) < 6;
    if (!this.over(h) && (pa || (this.redo(i) && (liten || this.over(o))))) {
      const n = d.hyllor.findIndex(([, z]) => h.z > z + 0.7);
      if (h.z > d.kant[0] + 1.6 && Math.abs(h.x - d.hyllor[0][0]) > 1) return { x: d.hyllor[0][0], z: d.kant[0] + 1.2, nara: 0.5 };
      return n < 0 ? { x: 0.4, z: d.kant[1] - 1.6, nara: 0.4 } : { x: d.hyllor[n][0], z: d.hyllor[n][1], nara: 0.5 };
    }
    const k = this.siktar(0) === i ? 0 : 1;
    if (k === 0 ? !this.over(o) : this.over(h)) { const [x, z] = this.handtag(k); return { x, z, gor: 'hall', nara: 0.5 }; }
    if (this.over(h)) return { x: 3.2, z: d.kant[1] - 3, nara: 0.6 };
    const [x, , z] = this.plattan(this.pumpar(0) === i ? 0 : 1);
    return { x, z, nara: 0.25 };
  }
}
