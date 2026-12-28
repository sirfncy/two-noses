import { INST } from '../../installningar';
import type { Skuttare } from '../fjallvagar';
import { ga, Lugnet } from '../samspel';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.krok;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mjuk = (f: number) => f * f * (3 - 2 * f);

/** Krokodilernas mått: halva längden, halva bredden på ryggen, hur högt den ligger och var gapet sitter, räknat från mitten. */
export const KROK = { l: 2.6, b: 0.95, topp: 0.25, gap: 2.25 } as const;
/** På ryggen går den lilla till vänster och den stora till höger, så att båda syns. */
const BREDVID = 0.36;
export interface Krokplan {
  /** Krokodilerna, i ordning över floden. Rad 0 ligger still före ön, och rad 1 simmar i vågor efter den. */
  krokar: readonly { x: number; z: number; rad: 0 | 1 }[];
  /** Stränderna: där de börjar, ön och andra sidan. */
  strander: readonly (readonly [z0: number, z1: number])[];
}
export interface Krokodil { x: number; y: number; z: number; /** 0 är stängt gap och 1 vidöppet. */ gap: number; /** Sekunder kvar innan den gäspar igen. */ stangt: number; /** Sekunder som den stora har stått på ryggen. */ tyngd: number; /** Sekunder kvar under vattnet. */ dyker: number }

/**
 * Över floden på krokodilernas ryggar, som är den enda vägen. De sover med gapet öppet, och bara den lilla kan skälla igen det. Den får stå på dem hur länge som helst,
 * men under den stora vaknar de och sjunker, så den måste över i ett svep medan alla gap är stängda.
 * Före ön ligger tre krokodiler still. Efter den är det fem, som gungar åt sidorna i vågor, så att man måste styra. Då springer den lilla före och skäller igen gapen ett efter ett.
 */
export class Krokodilfloden extends Del {
  readonly krokar: Krokodil[];
  readonly lugnet = new Lugnet();
  /** Var vågen genom den andra raden är, 0 till 1. */
  fas = 0;
  klar: boolean;
  /** Stranden som var och en senast stod på. */
  readonly hem: [number, number] = [0, 0];
  private ryggar: Kroppen[];
  private gapen: Kroppen[];
  /** Ligger hunden i floden? Varje plums är en miss, så att hjälpen växer även för den som ramlar i. */
  private blot = [false, false];

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Krokplan) {
    super(v, bygg, skutt);
    this.klar = bygg.lost('krokodilerna');
    this.krokar = d.krokar.map((q, k) => ({ x: this.vag(k), y: 0, z: q.z, gap: +!this.klar, stangt: 0, tyngd: 0, dyker: 0 }));
    this.ryggar = this.krokar.map((q) => bygg.block({ x: q.x, topp: KROK.topp, z: q.z, b: KROK.b * 2, h: 0.5, d: KROK.l * 2, typ: 'osynlig' }));
    this.gapen = this.krokar.map((q) => bygg.block({ x: q.x, topp: 2.6, z: q.z + KROK.gap, b: KROK.b * 2, h: 2.4, d: 0.5, typ: 'osynlig' }));
    this.stall();
  }
  /** Är de framme vid floden? */
  get nu() {
    const [a, , e] = this.d.strander;
    return !this.klar && this.v.hundar.some((h) => h.z < a[1] + 7 && h.z > e[0] - 2);
  }
  /** Vilken krokodil står den på? -1 om ingen. */
  pa(h: HundLage) {
    return h.ombord || h.bubbla ? -1 : this.krokar.findIndex((q) => Math.abs(h.x - q.x) < KROK.b + 0.25 && Math.abs(h.z - q.z) < KROK.l && h.y > KROK.topp + q.y - 0.2 && h.y < KROK.topp + q.y + 0.35);
  }
  /** Så länge orkar de bära den stora. */
  get orkar() {
    return N.sjunker * this.lugnet.marginal * (this.lugnet.hjalper ? 1.8 : 1);
  }
  /** Krokodilerna i raden, på väg mot andra sidan. */
  rad(rad: 0 | 1) {
    return this.d.krokar.flatMap((q, k) => (q.rad === rad ? [k] : []));
  }
  /** Var krokodilen är i sidled. Vågen går genom raden, så att grannarna alltid ligger omlott och det går att gå mellan dem. */
  private vag(k: number) {
    const { x, rad } = this.d.krokar[k], n = k - this.rad(1)[0];
    return rad ? x + Math.sin(Math.PI * 2 * this.fas - n * N.vag[1]) * (N.vag[0] / this.lugnet.marginal) * (n ? 1 : 0.5) : x;
  }
  /** Gapet som den lilla når härifrån: det närmaste som är öppet eller snart öppnar sig. */
  nar(h: { x: number; z: number }) {
    let bast = -1, langst: number = N.nar;
    this.krokar.forEach((q, k) => { const l = Math.hypot(h.x - q.x, h.z - q.z - KROK.gap); if (q.dyker <= 0 && (q.gap > 0.05 || q.stangt < 0.6) && l < langst) (bast = k), (langst = l); });
    return this.klar ? -1 : bast;
  }
  override skall(h: HundLage) {
    const k = this.nar(h);
    if (k < 0) return;
    const q = this.krokar[k];
    // Blir det svårt räcker skallet till alla i raden.
    for (const n of this.lugnet.hjalper ? this.rad(this.d.krokar[k].rad) : [k]) this.krokar[n].stangt = N.stangt * this.lugnet.marginal;
    this.bygg.hand('dino:smack', q.x, 0.7, q.z + KROK.gap, undefined, k);
  }
  steg() {
    const { d, v } = this, pa = v.hundar.map((h) => this.pa(h)), bort = d.strander[2][0];
    v.hundar.forEach((h, i) => { const n = d.strander.findIndex(([a, b]) => h.z < a + 0.1 && h.z > b - 0.1); if (n >= 0 && h.paMarken && h.y < 0.2 && h.y > -0.1) this.hem[i] = n; });
    v.hundar.forEach((h, i) => { const ner = !this.klar && h.y < -0.6 && h.z < d.strander[0][1] && h.z > bort; if (ner && !this.blot[i]) this.lugnet.miss(); this.blot[i] = ner; });
    if (!this.klar && v.hundar.every((h) => h.z < bort && h.y > -0.3 && !h.bubbla)) {
      this.klar = true;
      this.bygg.hand('dino:floden', 0, 1, bort);
      this.bygg.framsteg();
    }
    if (!this.nu && this.krokar.every((q) => q.dyker <= 0 && Math.abs(q.y) < 0.01)) return;
    this.fas = (this.fas + DT / (N.varv * this.lugnet.tid)) % 1;
    this.krokar.forEach((q, k) => {
      const x = q.x;
      // Hjälpen får dem att gunga mindre, men de glider alltid dit.
      q.x += klam(this.vag(k) - x, -2 * DT, 2 * DT);
      // De följer med åt sidan, och ryggen är lite skålad: den som springer rakt fram glider mjukt in mot mitten. För varje miss hjälper den mer.
      pa.forEach((n, i) => { if (n === k) this.bygg.skjuts(i as H, (q.x - x) / DT + klam(this.mitt(v.hundar[i], n, this.ar(i as H, 'liten') ? -BREDVID : BREDVID) * 2.2, -1, 1) * N.skal * this.lugnet.marginal, 0); });
      this.gapet(q, k, pa);
      // Tyngden: den stora får dem att vakna.
      if (q.dyker > 0) q.dyker -= DT;
      else if (pa[this.stor] === k && !this.klar) {
        if (!q.tyngd) this.bygg.hand('dino:krokvaknar', q.x, 0.6, q.z, undefined, k);
        q.tyngd += DT;
        if (q.tyngd > this.orkar) this.dyk(q, k, pa);
      } else q.tyngd = Math.max(0, q.tyngd - DT * 1.5);
      const mal = q.dyker > 0 ? -1.1 : -0.3 * mjuk(klam(q.tyngd / this.orkar));
      q.y += klam(mal - q.y, -2.4 * DT, 1.5 * DT);
    });
    this.stall();
  }
  private gapet(q: Krokodil, k: number, pa: number[]) {
    if (this.klar || q.dyker > 0) return void (q.gap = Math.max(0, q.gap - DT / 0.3));
    // Den öppnar aldrig när någon står på nosen, och vid tredje missen väntar den tills den stora är över.
    const nos = pa.some((n, i) => n === k && this.v.hundar[i].z > q.z + 1), S = this.v.hundar[this.stor], vantar = this.lugnet.hjalper && q.stangt > 0 && S.z > q.z;
    if (!vantar) q.stangt = Math.max(nos ? 0.3 : 0, q.stangt - DT);
    // Är den lilla redan över når inget skall hit. Då håller de stängt, så att den stora inte blir kvar för alltid.
    if (this.hem[this.liten] > 1 && this.hem[this.stor] < 2) q.stangt = Math.max(q.stangt, 1.2);
    const mal = q.stangt > 0.75 ? 0 : q.stangt > 0 ? 0.14 : 1, fore = q.gap;
    q.gap += klam(mal - q.gap, -DT / 0.12, DT / 0.5);
    if (fore <= 0.3 && q.gap > 0.3) this.bygg.hand('dino:gapar', q.x, 0.8, q.z + KROK.gap, undefined, k);
  }
  /** Den stora stod kvar för länge. Den dyker och puttar tillbaka den till stranden med svansen. */
  private dyk(q: Krokodil, k: number, pa: number[]) {
    q.dyker = N.dyker;
    q.tyngd = 0;
    this.lugnet.miss();
    this.bygg.hand('dino:krokdyker', q.x, 0.2, q.z, undefined, k);
    this.v.hundar.forEach((h, i) => {
      if (pa[i] !== k || this.skutt.nu[i]) return;
      const [, z] = this.d.strander[this.hem[i]], stor = this.ar(i as H, 'stor');
      this.skutt.ivag(h, i as H, [klam(q.x, -4, 4) + (stor ? 0.7 : -0.7), 0, z + 1.2], 0.55 + Math.abs(z - q.z) * 0.035, 2.4, 1);
      this.bygg.hand('dino:krokkast', h.x, h.y, h.z, i);
    });
  }
  private stall() {
    this.krokar.forEach((q, k) => {
      this.ryggar[k].form.setTranslation({ x: q.x, y: KROK.topp - 0.25 + q.y, z: q.z });
      this.ryggar[k].form.setEnabled(q.dyker <= 0);
      this.gapen[k].form.setTranslation({ x: q.x, y: 1.4 + q.y, z: q.z + KROK.gap });
      this.gapen[k].form.setEnabled(q.gap > 0.4 && q.dyker <= 0);
    });
  }
  override losta() {
    return this.klar ? ['krokodilerna'] : [];
  }
  /** Bubblan tar ingen förbi floden: den hamnar på sin egen senaste strand, men aldrig längre fram än vännens om det är den lilla. */
  override utanfor(i: H, p: { x: number; y: number; z: number }): [number, number, number] | null {
    const [a, , e] = this.d.strander;
    if (this.klar || p === this.v.hundar[i] || this.v.hundar[i].z > a[1] - 0.2 || p.z > a[1] + 1) return null;
    const n = this.ar(i, 'liten') ? Math.min(...this.hem) : this.hem[i], [z0, z1] = this.d.strander[n];
    return p.z > z1 - 0.4 && p.z < z0 && n === this.hem[i ? 0 : 1] ? null : p.z < e[1] ? null : [i ? 1 : -1, 0, n ? (z0 + z1) / 2 : z1 + 1.6];
  }
  dit(i: H): Mal | null {
    const { d } = this, liten = this.ar(i, 'liten'), n = this.hem[i];
    if (this.klar || n > 1) return { x: liten ? -1.5 : 1.5, z: d.strander[2][0] - 2.6, nara: 0.6 };
    return { x: liten ? -0.7 : 0.7, z: d.strander[n][1] + 0.9, nara: 0.5 };
  }

  override kompis(i: H, s: Styrning): Styrning | null {
    const { d, v } = this, h = v.hundar[i], [a, , e] = d.strander;
    // Innan båda har kommit över lianerna har den lilla mer att göra där.
    if (!this.nu || v.moment()?.id !== 'krokodilerna' || !this.fri(h) || h.z > a[1] + 4.5 || h.z < e[0] - 0.4 || h.fast) return null;
    const liten = this.ar(i, 'liten'), still: Styrning = { ...s, x: 0, z: 0, hopp: 0, formaga: 0, hallerFormaga: false }, pa = this.pa(h);
    return liten ? this.echo(h, i, still, pa) : this.kada(h, i, still, pa);
  }
  private echo(h: HundLage, i: H, s: Styrning, pa: number): Styrning | null {
    const { d } = this, van = this.v.hundar[i ? 0 : 1], vans = this.hem[i ? 0 : 1], egen = this.hem[i], tryck = { formaga: +(this.v.stegNr % 14 === 0) };
    if (van.z > d.strander[0][1] + 5) return ga(s, h, -0.8, d.strander[0][1] + 1, 0.4);
    // Är vännen redan längre fram är det bara att komma efter, mitt på ryggarna.
    if (vans > egen) {
      const start = d.strander[egen][1];
      if (pa < 0 && h.z > start) { const { x } = this.krokar[this.rad(egen as 0 | 1)[0]]; if (Math.abs(h.x - x) > 0.35) return ga(s, h, x, start + 0.9, 0.3); }
      return this.fram(h, s, pa, d.strander[vans][0] - 1.2);
    }
    const e = vans as 0 | 1, start = d.strander[e][1], led = this.rad(e), pav = led.indexOf(this.pa(van));
    // Det första gapet framför vännen som är öppet, eller snart är det. Aldrig mer än två före, så att det bakom inte hinner öppna sig.
    const n = led.findIndex((k, m) => m <= Math.max(pav + 2, 1) && van.z > this.krokar[k].z + 1.6 && (this.krokar[k].gap > 0.05 || this.krokar[k].stangt < 1));
    if (n < 0) return pav < 0 && van.z > start ? s : this.fram(h, s, pa, d.strander[e + 1][0] - 1.4);
    const q = this.krokar[led[n]], x = this.krokar[led[0]].x, dit = q.z + KROK.gap + (h.z > q.z + 1.6 ? 1.35 : -1.5), nara = Math.hypot(h.x - q.x, h.z - q.z - KROK.gap) < N.nar - 0.3;
    const g = h.z > start + 0.3 && Math.abs(h.x - x) > 0.4 ? ga(s, h, x, start + 0.9, 0.3) : pa < 0 && n > 0 && this.krokar[led[0]].gap > 0.3 ? s : { ...s, x: this.rikta(h, pa, -BREDVID), z: Math.abs(dit - h.z) < 0.25 ? 0 : klam((dit - h.z) * 1.5, -1, 1) };
    return nara && van.z < start + 3.4 ? { ...g, ...tryck } : g;
  }
  /** Så långt åt sidan är det till mitten av ryggen, på hundens egen sida, och till nästa rygg när den är nära. */
  private mitt(h: HundLage, pa: number, sida: number) {
    const har = this.krokar[pa], n = this.krokar.find((q) => q.z < h.z - 1.4 && q.z > h.z - KROK.l * 2), f = har && n ? klam((har.z - 0.6 - h.z) / 1.6) : 1, x = har && n ? har.x + (n.x - har.x) * f : (har ?? n)?.x ?? h.x;
    return x + sida * (har ? 1 - 0.5 * f : 0) - h.x;
  }
  private rikta(h: HundLage, pa: number, sida: number) {
    return klam(this.mitt(h, pa, sida) * 2.4, -0.7, 0.7);
  }
  /** Rakt fram över ryggarna till z. Är nästa gap öppet stannar den och skäller. */
  private fram(h: HundLage, s: Styrning, pa: number, z: number): Styrning {
    if (h.z < z) return s;
    const q = this.krokar.find((q) => q.z < h.z - 1 && q.z > h.z - 5.4);
    if (q && q.gap > 0.2 && h.z < q.z + KROK.gap + 1.4) return { ...s, formaga: +(this.v.stegNr % 14 === 0) };
    return { ...s, x: this.rikta(h, pa, -BREDVID), z: -1 };
  }
  private kada(h: HundLage, i: H, s: Styrning, pa: number): Styrning | null {
    const { d } = this, van = this.v.hundar[i ? 0 : 1], e = this.hem[i];
    if (e > 1) return null;
    const start = d.strander[e][1], led = this.rad(e as 0 | 1), [forst, andra] = led.map((k) => this.krokar[k]);
    if (pa < 0 && h.z > start) {
      // Den lilla ska ut först. Så länge den är kvar på stranden väntar den stora bredvid, inte mitt i vägen.
      if (van.z > start - 0.3 && this.hem[i ? 0 : 1] <= e) return ga(s, h, forst.x + 1.3, start + 1.3, 0.3);
      if (Math.abs(h.x - forst.x) > 0.45 || h.z > start + 1.6) return ga(s, h, forst.x, start + 0.9, 0.3);
      // Ut i ett svep när den första är stängd och vännen är före.
      return forst.gap < 0.1 && forst.stangt > 1.1 && forst.dyker <= 0 && (van.z < forst.z + 0.8 || andra.gap < 0.1) ? { ...s, z: -1 } : s;
    }
    const nasta = led.map((k) => this.krokar[k]).find((q) => q.z < h.z - 1.6), hinder = nasta && nasta.gap > 0.3 && h.z < nasta.z + KROK.gap + 1.2;
    return { ...s, x: this.rikta(h, pa, BREDVID), z: hinder ? 0 : -1 };
  }
}
