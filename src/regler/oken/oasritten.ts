import { INST } from '../../installningar';
import { klam, kurva, vand, type P3, type Skuttare } from '../fjallvagar';
import { dubbelt, ga, Ihop, medDatorn } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { nyKamel, paRyggen, ringarna, type Kamelkropp } from './rygg';

const DT = INST.steg, N = INST.oken.oasritt;

/** Den stora vita kamelen som bär båda genom oasen: vägen dit, hur stor den är och var linorna med vimplar hänger. */
export interface Rittplan {
  vag: [x: number, z: number][];
  k: number;
  /** Linorna tvärs över vägen: z mitt på vägen, stolparna och hur högt linan hänger på mitten. */
  linor: { z: number; stolpar: [[number, number], [number, number]]; h: number }[];
  /** Sjön är grund. Där går kamelen på botten. */
  sjo: { x: number; z: number; rx: number; rz: number; djup: number };
}
/** Var på ryggen de sitter: den stora längst fram, vid tygeln, och den lilla bakom. Kameran är bakom dem, så då syns båda. */
export const SITTER = [-0.46, 0.5] as const;

/**
 * Kamelritten: båda hoppar upp och den travar iväg av sig själv. Vid varje lina ska de säga till samtidigt: den lilla skäller och den stora rycker i tygeln.
 * Säger bara en till tvärstannar kamelen och väntar på båda. Mellan linorna går den fortare för varje skall och ryck.
 */
export class Oasritten {
  lage: 'vilar' | 'reser' | 'rider' | 'lagger' | 'framme' = 'vilar';
  tid = 0;
  /** Meter längs vägen, farten och hur högt den är i ett hopp. */
  s = 0;
  fart = 0;
  y = 0;
  /** Så långt har den kommit i hoppet, från 0 till 1, eller -1. */
  f = -1;
  /** Linan som kommer härnäst, och om de redan har sagt till. */
  nasta = 0;
  laddad = false;
  /** Sekunder framför linan, när ingen eller bara en har sagt till. */
  star = 0;
  /** Har de ridit fram, eller gått förbi på egna tassar? */
  over = false;
  /** Galoppen: heltal är när hovarna slår i. */
  takt = 0;
  /** Den vita kommer först när karavanen är framme. Så länge är det `kamelryggar.ts` som har den. */
  borta = false;
  readonly kropp: Kamelkropp;
  readonly ihop = new Ihop(INST.oken.samtidigt);
  /** Sekunder sedan var och en skällde eller ryckte. */
  readonly ryckt: [number, number] = [9, 9];
  readonly langd: number;
  /** Meter längs vägen till varje lina. */
  readonly linor: number[];
  private vag: P3[];
  private meter: number[] = [0];
  private extra = 0;
  /** Så mycket högre än vanligt blir hoppet: efter en dubbelträff far den upp över palmerna. */
  hog = 1;
  private slagFore = 9;
  private kroppar: Kroppen[];

  constructor(private v: Varld, private bygg: Byggare, readonly d: Rittplan, private skutt: Skuttare) {
    this.vag = d.vag.map(([x, z]) => [x, 0, z]);
    const n = 240, p = Array.from({ length: n + 1 }, (_, k) => kurva(this.vag, k / n));
    for (let k = 1; k <= n; k++) this.meter.push(this.meter[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][2] - p[k - 1][2]));
    this.langd = this.meter[n];
    this.linor = d.linor.map((l) => this.meter[p.findIndex((q) => q[2] <= l.z)]);
    // Den som börjar längre fram har redan ridit.
    if (v.bana.skalar[v.skal].z < d.vag.at(-1)![1]) (this.lage = 'framme'), (this.s = this.langd), (this.nasta = d.linor.length);
    const { x, z, vinkel } = this.plats(this.s);
    this.kropp = nyKamel(x, z, vinkel, d.k);
    this.kroppar = ringarna(this.kropp).map(([a, b, r]) => bygg.rund(a, 1.5 * d.k, b, r, 1.5 * d.k, true));
  }
  /** En plats på vägen, så här många meter in, och åt vilket håll den går. */
  plats(s: number) {
    const f = (m: number) => { const q = klam(m, 0, this.langd), i = Math.max(1, this.meter.findIndex((l) => l >= q)), n = this.meter.length - 1; return (i - 1 + (q - this.meter[i - 1]) / (this.meter[i] - this.meter[i - 1])) / n; };
    const p = kurva(this.vag, f(s)), a = kurva(this.vag, f(Math.min(s, this.langd - 0.6))), b = kurva(this.vag, f(Math.min(s, this.langd - 0.6) + 0.6));
    return { x: p[0], z: p[2], vinkel: Math.atan2(b[0] - a[0], b[2] - a[2]) };
  }
  private nr(i: 0 | 1): 0 | 1 {
    return this.v.typer[i].formaga === 'skall' ? 0 : 1;
  }
  /** Meter kvar tills den tar sats inför nästa lina. */
  get kvar() {
    return this.nasta < this.linor.length ? this.linor[this.nasta] - N.ansats - this.s : 99;
  }
  /** Sekunder från det rätta ögonblicket för en dubbelträff, strax innan den stannar vid linan. Minus är före. Farten sjunker på slutet, därför inte bara vägen genom farten. */
  get slag() {
    return N.slag + (this.star || -this.kvar / (2.4 + this.kvar));
  }
  /** Är det dags att säga till? */
  get dags() {
    return this.lage === 'rider' && this.f < 0 && !this.laddad && this.kvar < N.zon;
  }
  /** Här ställer man sig för att hoppa upp: den lilla till vänster och den stora till höger. */
  uppstig(i: 0 | 1): [number, number] {
    const { x, z, vinkel } = this.kropp, s = this.nr(i) ? -1 : 1, u = SITTER[this.nr(i)] * this.d.k;
    return [x + Math.sin(vinkel) * u + Math.cos(vinkel) * 2 * s, z + Math.cos(vinkel) * u - Math.sin(vinkel) * 2 * s];
  }
  vid(h: HundLage) {
    return this.lage === 'vilar' && !this.borta && !h.ombord && h.y < 1 && ringarna(this.kropp).some(([x, z]) => Math.hypot(h.x - x, h.z - z) < 2.5);
  }
  /** Sadeln: platsen på ryggen, med hoppet och sjöns botten. */
  sadel(i: 0 | 1): P3 {
    const [x, y, z] = paRyggen(this.kropp, SITTER[this.nr(i)]);
    return [x, y + this.hojd, z];
  }
  /** Så mycket högre än marken går den: upp i hoppen och ner på sjöns botten. */
  get hojd() {
    const { x, z, rx, rz, djup } = this.d.sjo, r = Math.hypot((this.kropp.x - x) / rx, (this.kropp.z - z) / rz);
    return this.y - djup * klam((1 - r) * 5, 0, 1);
  }
  stigPa(h: HundLage, i: 0 | 1) {
    this.skutt.ivag(h, i, this.sadel(i), 0.5, 1.2, 0, () => {
      Object.assign(h, { ombord: 'oasritt', paMarken: false });
      this.bygg.hand('oken:pakamel', h.x, h.y, h.z, i);
      if (this.v.hundar[i ? 0 : 1].ombord !== 'oasritt') return;
      this.byt('reser');
      this.kroppar.forEach((q) => q.form.setEnabled(false));
      this.bygg.hand('oken:reser', h.x, h.y, h.z);
      this.bygg.framsteg();
    });
  }
  private byt(lage: Oasritten['lage']) {
    this.lage = lage;
    this.tid = 0;
  }
  private av(h: HundLage, i: 0 | 1) {
    const [x, z] = this.uppstig(i);
    h.ombord = '';
    this.skutt.ivag(h, i, [x, 0, z], 0.45, 0.8);
  }
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (h.ombord !== 'oasritt') return false;
    if (this.lage === 'vilar' && s.hopp > 0) return this.av(h, i), true;
    // Den som hoppar vid linan menar också att kamelen ska hoppa.
    if (this.lage === 'rider' && (s.formaga > 0 || (s.hopp > 0 && this.dags))) this.sag(h, i);
    return true;
  }
  /** Ett skall eller ett ryck i tygeln. */
  private sag(h: HundLage, i: 0 | 1) {
    if (this.ryckt[i] < 0.2) return;
    this.ryckt[i] = 0;
    this.bygg.hand(this.nr(i) ? 'oken:rycker' : 'oken:hojtar', h.x, h.y + 0.6, h.z, i);
    if (this.dags) {
      const van = i ? 0 : 1;
      if (dubbelt(this.v, i, this.ihop.sedan[van], this.slag)) {
        this.hog = N.hog;
        if (medDatorn(this.v)) (this.ryckt[van] = 0), this.ihop.tryck(van);
        this.bygg.hand('dubbel', this.kropp.x, 6.4, this.kropp.z);
      }
      this.ihop.tryck(i);
    }
    else if (this.f < 0) this.extra = Math.min(N.extra, this.extra + N.knuff);
  }
  steg() {
    this.tid += DT;
    this.ryckt[0] += DT;
    this.ryckt[1] += DT;
    this.ihop.steg();
    this.over ||= this.lage === 'framme' || this.v.hundar.every((h) => h.z < this.d.linor.at(-1)!.z - 3);
    const q = this.kropp;
    if (this.lage === 'reser' || this.lage === 'lagger') {
      // Rumpan först, som en riktig kamel.
      const f = klam(this.tid / N.reser, 0, 1), upp = this.lage === 'reser' ? f : 1 - f;
      q.bak = mjukt(upp / 0.6);
      q.fram = mjukt((upp - 0.4) / 0.6);
      if (f >= 1 && this.lage === 'reser') this.byt('rider'), this.bygg.hand('oken:start', q.x, 2, q.z);
      else if (f >= 1) {
        this.byt('framme');
        this.kroppar.forEach(({ form }, n) => { const [x, z] = ringarna(q)[n]; form.setEnabled(true), form.setTranslation({ x, y: 0.75 * this.d.k, z }); });
        this.v.hundar.forEach((h, i) => h.ombord === 'oasritt' && this.av(h, i as 0 | 1));
        this.bygg.framsteg();
      }
    } else if (this.lage === 'rider') this.rid();
    const { x, z, vinkel } = this.plats(this.s);
    Object.assign(q, { x, z, vinkel });
    for (const i of [0, 1] as const) {
      const h = this.v.hundar[i];
      if (h.ombord !== 'oasritt') continue;
      const [a, b, c] = this.sadel(i);
      Object.assign(h, { vx: (a - h.x) / DT, vy: 0, vz: (c - h.z) / DT, x: a, y: b, z: c, paMarken: false, fast: '' });
      vand(h, vinkel, 14);
    }
  }
  private rid() {
    const { x, z } = this.kropp;
    if (this.f >= 0) {
      const tid = N.hopp[2] * Math.sqrt(this.hog);
      this.f = Math.min(1, this.f + DT / tid);
      this.y = 4 * N.hopp[1] * this.hog * this.f * (1 - this.f);
      this.s += (N.hopp[0] / tid) * DT;
      if (this.f < 1) return;
      this.f = -1;
      this.y = 0;
      this.hog = 1;
      this.nasta++;
      this.fart = N.fart;
      this.bygg.hand(this.hojd < -0.05 ? 'oken:sjohov' : 'oken:hov', x, 0, z, undefined, 1);
      return this.bygg.framsteg();
    }
    const slag = this.slag + INST.dubbel.syns, { x: lx, z: lz } = this.plats(this.linor[Math.min(this.nasta, this.linor.length - 1)]);
    if (this.dags && slag >= 0 && this.slagFore < 0) this.bygg.hand('glimt', lx, 1.9, lz);
    this.slagFore = slag;
    if (this.dags && this.ihop.bada) (this.laddad = true), this.ihop.glom();
    this.extra = Math.max(0, this.extra - N.avtar * DT);
    if (this.kvar <= 0.02) {
      this.s = this.linor[this.nasta] - N.ansats;
      if (this.laddad) {
        this.laddad = false;
        this.f = this.star = 0;
        return this.bygg.hand('oken:kamelhopp', x, 1.5, z);
      }
      if (!this.star) this.bygg.hand('oken:vagrar', x, 2, z);
      this.star += DT;
      this.fart = this.extra = 0;
      return;
    }
    // Har ingen sagt till bromsar den på slutet, så att det syns att den tänker stanna.
    const slut = Math.min(this.langd - this.s, this.laddad ? 99 : this.kvar), mal = Math.min(N.fart + this.extra, 0.8 + slut * 4.5);
    this.fart += (mal - this.fart) * Math.min(1, (mal < this.fart ? 12 : 3) * DT);
    this.s = Math.min(this.langd, this.s + this.fart * DT);
    const forr = Math.floor(this.takt);
    this.takt += (this.fart * DT) / N.steg;
    if (Math.floor(this.takt) > forr) this.bygg.hand(this.hojd < -0.05 ? 'oken:sjohov' : 'oken:hov', x, 0, z);
    if (this.s >= this.langd - 0.02) this.byt('lagger');
  }
  runt(): [number, number, number][] {
    return this.lage === 'vilar' || this.lage === 'framme' ? ringarna(this.kropp) : [];
  }
  /** Den som letar efter alla ben går till fots längs samma väg, när den är klar med sidospåren vid början. Så gör testerna. */
  tillFots(i: 0 | 1, s: Styrning): Styrning | null {
    const h = this.v.hundar[i], { moment } = this.v.bana, m = this.v.moment();
    if (m?.id !== 'oasritten' || h.ombord || h.z > this.d.vag[0][1] + 6 || moment.some((q) => q.extra && Math.abs(q.z - m.z) < 8 && !q.klar(this.v))) return null;
    const p = Array.from({ length: Math.ceil(this.langd) + 1 }, (_, k) => this.plats(k)), langt = p.map((q) => Math.hypot(q.x - h.x, q.z - h.z)), n = langt.indexOf(Math.min(...langt));
    // Först runt kamelen, som ligger mitt i vägen.
    const till = n < 5 ? { x: this.d.vag[0][0] + 3, z: this.d.vag[0][1] - 5 } : p[Math.min(p.length - 1, langt[n] < 2.5 ? n + 4 : n)];
    return ga(s, h, till.x, till.z, 0.2);
  }
  /** Datorns hund hoppar upp efter spelaren, och säger till strax efter. Utan spelare säger den till när linan är nära. */
  kompis(i: 0 | 1, s: Styrning, ledare: boolean, paRygg: boolean): Styrning | null {
    const h = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1];
    if (h.ombord !== 'oasritt') {
      if (this.lage !== 'vilar' || van.ombord !== 'oasritt') return null;
      // Står den på den andra kamelen hoppar den ner åt sidan först. Framåt slutar ryggen vid halsen.
      if (paRygg) return { ...s, x: 0, z: 1, hopp: 1 };
      return { ...ga(s, h, this.kropp.x, this.kropp.z, 1), formaga: +(this.vid(h) && this.v.stegNr % 30 === 0) };
    }
    if (this.lage === 'vilar') return { ...s, hopp: +(!ledare && van.ombord !== 'oasritt' && Math.hypot(van.x - h.x, van.z - h.z) > 9) };
    const vill = ledare && (this.star > 0 ? this.ryckt[i] > 1.2 && this.star > 0.4 : this.dags ? this.kvar < N.zon * 0.5 && this.ryckt[i] > 1.2 : this.ryckt[i] > 1.4 && this.kvar > N.zon + 2);
    return { ...s, formaga: +(vill || this.ihop.svara(i)) };
  }
}
const mjukt = (f: number) => { const q = klam(f, 0, 1); return q * q * (3 - 2 * q); };
