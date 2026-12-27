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
type P2 = readonly [x: number, z: number];

/** Krokodilernas mått: halva längden, halva bredden på ryggen, hur högt den ligger och var gapet sitter, räknat från mitten. */
export const KROK = { l: 2.6, b: 0.95, topp: 0.25, gap: 2.25 } as const;
/** På ryggen går den lilla till vänster och den stora till höger, så att båda syns. */
const BREDVID = 0.36;
export interface Krokplan {
  /** Krokodilerna: mitten, etappen och raden de hör till. `ut` är åt vilket håll de simmar när raden löses upp. */
  krokar: readonly { x: number; z: number; etapp: 0 | 1 | 2; rad?: 0 | 1; ut?: 1 | -1 }[];
  /** Stränderna: där de börjar, de två öarna och andra sidan. */
  strander: readonly (readonly [z0: number, z1: number])[];
  /** Repets lösa ände, där den stora drar fram krokodilen i mitten, och så långt bort den flyter annars. */
  rep: P2;
  bort: number;
  /** Stubben på andra sidan, där den lilla hakar fast öglan. */
  stubbe: P2;
}
export interface Krokodil { x: number; y: number; z: number; /** 0 är stängt gap och 1 vidöppet. */ gap: number; /** Sekunder kvar innan den gäspar igen. */ stangt: number; /** Sekunder som den stora har stått på ryggen. */ tyngd: number; /** Sekunder kvar under vattnet. */ dyker: number }

/**
 * Över floden på krokodilernas ryggar. De sover med gapet öppet, och bara den lilla kan skälla igen det. Hon får stå på dem hur länge som helst,
 * men under den stora vaknar de och sjunker, så hon måste över i ett svep medan alla gap är stängda.
 * I mitten drar den stora fram en krokodil i repet, och den lilla hakar fast den. Sist simmar två rader isär och ihop igen, och då måste de välja samma väg.
 */
export class Krokodilfloden extends Del {
  readonly krokar: Krokodil[];
  readonly lugnet = new Lugnet();
  /** Var de två raderna är i sin rörelse, 0 till 1. Första halvan ligger rad 0 rakt och andra halvan rad 1. */
  fas = 0.05;
  drag = 0;
  fast = false;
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
    this.fast = this.klar;
    this.drag = +this.klar;
    this.krokar = d.krokar.map((q) => ({ x: q.etapp === 1 && !this.klar ? d.bort : q.x, y: 0, z: q.z, gap: q.etapp === 1 || this.klar ? 0 : 1, stangt: 0, tyngd: 0, dyker: 0 }));
    this.ryggar = this.krokar.map((q) => bygg.block({ x: q.x, topp: KROK.topp, z: q.z, b: KROK.b * 2, h: 0.5, d: KROK.l * 2, typ: 'osynlig' }));
    this.gapen = this.krokar.map((q) => bygg.block({ x: q.x, topp: 2.6, z: q.z + KROK.gap, b: KROK.b * 2, h: 2.4, d: 0.5, typ: 'osynlig' }));
    this.stall();
  }
  /** Är de framme vid floden? */
  get nu() {
    const [a, , , e] = this.d.strander;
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
  /** Raden som ligger rakt just nu, och hur länge till. */
  get rak(): { rad: 0 | 1; kvar: number } {
    const rad = this.fas < 0.5 ? 0 : 1;
    return { rad, kvar: ((rad ? 1 : 0.5) - this.fas) * N.varv };
  }
  /** Nästa krokodil i raden, på väg mot andra sidan. */
  rad(etapp: 0 | 1 | 2, rad: 0 | 1 = 0) {
    return this.d.krokar.flatMap((q, k) => (q.etapp === etapp && (q.rad ?? 0) === rad ? [k] : []));
  }
  /** Gapet som den lilla når härifrån: det närmaste som är öppet eller snart öppnar sig. */
  nar(h: { x: number; z: number }) {
    let bast = -1, langst: number = N.nar;
    this.krokar.forEach((q, k) => { const l = Math.hypot(h.x - q.x, h.z - q.z - KROK.gap); if (this.d.krokar[k].etapp !== 1 && q.dyker <= 0 && (q.gap > 0.05 || q.stangt < 0.6) && l < langst) (bast = k), (langst = l); });
    return this.klar ? -1 : bast;
  }
  override skall(h: HundLage) {
    const k = this.nar(h);
    if (k < 0) return;
    const q = this.krokar[k];
    // Blir det svårt räcker skallet till alla i raden.
    for (const n of this.lugnet.hjalper ? this.rad(this.d.krokar[k].etapp, this.d.krokar[k].rad) : [k]) this.krokar[n].stangt = N.stangt * this.lugnet.marginal;
    this.bygg.hand('dino:smack', q.x, 0.7, q.z + KROK.gap, undefined, k);
  }
  override grepp() {
    const q = this.krokar[this.rad(1)[0]];
    return this.fast ? [] : [{ id: 'krokrepet', x: this.d.rep[0], z: this.d.rep[1], r: -4.1, mun: [q.x, q.z + KROK.l] as const }];
  }
  override handling(h: HundLage, i: H) {
    const [x, z] = this.d.stubbe;
    return !this.fast && this.drag > 0.9 && this.ar(i, 'liten') && this.fri(h) && h.paMarken && Math.hypot(h.x - x, h.z - z) < 1.7 ? 'oglan' : null;
  }
  override bett(id: string) {
    return id === 'oglan' ? { x: this.d.stubbe[0], z: this.d.stubbe[1] + 0.5, y: 0.35 } : null;
  }
  override gor() {
    this.fast = true;
    this.bygg.hand('dino:oglan', this.d.stubbe[0], 0.7, this.d.stubbe[1]);
    this.bygg.framsteg();
  }

  steg() {
    const { d, v } = this, S = v.hundar[this.stor], pa = v.hundar.map((h) => this.pa(h));
    v.hundar.forEach((h, i) => { const n = d.strander.findIndex(([a, b]) => h.z < a + 0.1 && h.z > b - 0.1); if (n >= 0 && h.paMarken && h.y < 0.2 && h.y > -0.1) this.hem[i] = n; });
    v.hundar.forEach((h, i) => { const ner = !this.klar && h.y < -0.6 && h.z < d.strander[0][1] && h.z > d.strander[3][0]; if (ner && !this.blot[i]) this.lugnet.miss(); this.blot[i] = ner; });
    if (!this.klar && v.hundar.every((h) => h.z < d.strander[3][0] && h.y > -0.3 && !h.bubbla)) {
      this.klar = true;
      this.bygg.hand('dino:floden', 0, 1, d.strander[3][0]);
      this.bygg.framsteg();
    }
    if (!this.nu && this.krokar.every((q) => q.dyker <= 0 && Math.abs(q.y) < 0.01)) return;
    // Så länge den stora är ute på en rad väntar de med att simma isär.
    const ute = pa[this.stor] >= 0 && d.krokar[pa[this.stor]].etapp === 2 && d.krokar[pa[this.stor]].rad === this.rak.rad;
    if (!(ute && this.rak.kvar < 0.4)) this.fas = (this.fas + DT / (N.varv * this.lugnet.tid)) % 1;
    const drar = S.fast === 'krokrepet';
    this.drag = this.fast ? Math.min(1, this.drag + DT) : klam(this.drag + (drar ? DT / N.drar : -DT / N.driver));
    this.krokar.forEach((q, k) => {
      const p = d.krokar[k], x = q.x, lugn = this.klar;
      if (p.etapp === 1) q.x = d.bort + (p.x - d.bort) * mjuk(this.drag);
      if (p.etapp === 2) { const u = p.rad ? this.fas * 2 : this.fas * 2 - 1; q.x = p.x + (u > 0 && u < 1 ? Math.sin(Math.PI * u) * mjuk(klam(Math.min(u, 1 - u) * 5)) * (N.simmar / this.lugnet.marginal) * (p.ut ?? 1) : 0); }
      pa.forEach((n, i) => { if (n === k) this.bygg.skjuts(i as H, (q.x - x) / DT, 0); });
      this.gapet(q, k, pa);
      // Tyngden: den stora får dem att vakna.
      const bar = pa[this.stor] === k;
      if (q.dyker > 0) q.dyker -= DT;
      else if (bar && !lugn) {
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
    if (this.d.krokar[k].etapp === 1 || this.klar || q.dyker > 0) return void (q.gap = Math.max(0, q.gap - DT / 0.3));
    // Den öppnar aldrig när någon står på nosen, och vid tredje missen väntar den tills den stora är över.
    const nos = pa.some((n, i) => n === k && this.v.hundar[i].z > q.z + 1), S = this.v.hundar[this.stor], vantar = this.lugnet.hjalper && q.stangt > 0 && S.z > q.z;
    if (!vantar) q.stangt = Math.max(nos ? 0.3 : 0, q.stangt - DT);
    // Är den lilla redan över når inget skall hit. Då håller de stängt, så att den stora inte blir kvar för alltid.
    if (this.hem[this.liten] > 2 && this.hem[this.stor] < 3) q.stangt = Math.max(q.stangt, 1.2);
    const mal = q.stangt > 0.75 ? 0 : q.stangt > 0 ? 0.14 : 1, fore = q.gap;
    q.gap += klam(mal - q.gap, -DT / 0.12, DT / 0.5);
    if (fore <= 0.3 && q.gap > 0.3) this.bygg.hand('dino:gapar', q.x, 0.8, q.z + KROK.gap, undefined, k);
  }
  /** Den stora stod kvar för länge. Den dyker och puttar tillbaka henne till stranden med svansen. */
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
    const [a, , , e] = this.d.strander;
    if (this.klar || p === this.v.hundar[i] || this.v.hundar[i].z > a[1] - 0.2 || p.z > a[1] + 1) return null;
    const n = this.ar(i, 'liten') ? Math.min(...this.hem) : this.hem[i], [z0, z1] = this.d.strander[n];
    return p.z > z1 - 0.4 && p.z < z0 && n === this.hem[i ? 0 : 1] ? null : p.z < e[1] ? null : [i ? 1 : -1, 0, n ? (z0 + z1) / 2 : z1 + 1.6];
  }
  /** Är den lilla ensam kvar på andra sidan krokodilen i mitten, och repet har släppts? */
  fel(i: H) {
    return this.ar(i, 'liten') && !this.fast && this.drag < 0.1 && this.hem[i] > 1 && this.hem[i ? 0 : 1] < 1;
  }
  dit(i: H): Mal | null {
    const { d } = this, liten = this.ar(i, 'liten'), n = this.hem[i], [z0, z1] = d.strander[Math.min(3, n)];
    if (this.klar || n > 2) return { x: liten ? -1.5 : 1.5, z: d.strander[3][0] - 2.6, nara: 0.6 };
    if (n === 1 && !this.fast) return liten ? (this.drag > 0.97 ? { x: d.stubbe[0] + 0.3, z: d.stubbe[1] + 0.7, nara: 0.5, gor: 'skall' } : { x: 0.6, z: z1 + 0.9, nara: 0.4 }) : { x: d.rep[0] + 0.3, z: d.rep[1] + 0.2, nara: 0.35, gor: 'hall' };
    if (n === 2 && !this.fast) return liten ? { x: d.stubbe[0] + 0.3, z: d.stubbe[1] + 0.7, nara: 0.5, gor: 'skall' } : null;
    return { x: liten ? -0.7 : 0.7, z: n ? (z0 + z1) / 2 : z1 + 0.9, nara: 0.5 };
  }

  /** Raden som datorns hund väljer: den som vännen redan är på väg till, annars den som ligger rakt länge nog. */
  private valjer(i: H): 0 | 1 | null {
    const van = this.v.hundar[i ? 0 : 1], { rad, kvar } = this.rak, x = (r: 0 | 1) => this.d.krokar[this.rad(2, r)[0]].x, [, z] = this.d.strander[2];
    if (van.z < z + 2.6 && van.z > this.d.strander[3][0] && Math.abs(van.x) > 2) { const r = (Math.abs(van.x - x(0)) < Math.abs(van.x - x(1)) ? 0 : 1) as 0 | 1; if (van.z < z || r === rad) return r; }
    return kvar > N.varv * 0.22 ? rad : null;
  }
  override kompis(i: H, s: Styrning): Styrning | null {
    const { d, v } = this, h = v.hundar[i], [a] = d.strander;
    // Innan båda har kommit över lianerna har den lilla mer att göra där.
    if (!this.nu || v.moment()?.id !== 'krokodilerna' || !this.fri(h) || h.z > a[1] + 4.5 || h.z < d.strander[3][0] - 0.4 || h.fast) return null;
    const liten = this.ar(i, 'liten'), still: Styrning = { ...s, x: 0, z: 0, hopp: 0, formaga: 0, hallerFormaga: false }, pa = this.pa(h);
    return liten ? this.echo(h, i, still, pa) : this.kada(h, i, still, pa);
  }
  private echo(h: HundLage, i: H, s: Styrning, pa: number): Styrning | null {
    const { d } = this, van = this.v.hundar[i ? 0 : 1], e = Math.min(this.hem[i ? 0 : 1], 2) as 0 | 1 | 2, tryck = { formaga: +(this.v.stegNr % 14 === 0) };
    if (van.z > d.strander[0][1] + 5) return ga(s, h, -0.8, d.strander[0][1] + 1, 0.4);
    if (this.hem[i ? 0 : 1] > 2) {
      // Är vännen redan över ställer hon sig mitt för en rad först. Annars går hon rakt ut i floden mellan dem, gång på gång.
      const n = this.hem[i], start = d.strander[n][1];
      if (pa < 0 && n !== 1 && n < 3 && h.z > start) {
        const rad = n ? this.valjer(i) : 0, x = rad === null ? 0 : d.krokar[this.rad(n as 0 | 2, rad)[0]].x;
        if (rad === null || Math.abs(h.x - x) > 0.35) return ga(s, h, x, start + 0.9, 0.3);
      }
      return this.fram(h, s, pa, d.strander[3][0] - 1.6);
    }
    if (e === 1) {
      if (pa >= 0 && d.krokar[pa].etapp !== 1) return this.fram(h, s, pa, d.strander[1][0] - 1);
      if (this.fast) return h.z > d.strander[2][0] ? this.fram(h, s, pa, d.strander[2][0] - 1) : ga(s, h, -0.8, d.strander[2][1] + 1.6, 0.5);
      if (this.drag < 0.97 && h.z > d.strander[1][1]) return ga(s, h, 0.6, d.strander[1][1] + 0.9, 0.35);
      if (h.z > d.strander[2][0] + 0.2) return Math.abs(h.x) > 0.5 && h.z > d.strander[1][1] + 0.4 ? ga(s, h, 0, d.strander[1][1] + 0.8, 0.2) : { ...s, x: klam(-h.x * 2, -0.5, 0.5), z: -1 };
      return this.handling(h, i) ? { ...s, ...tryck } : ga(s, h, d.stubbe[0] + 0.3, d.stubbe[1] + 0.8, 0.4);
    }
    const rad = e ? this.valjer(i) : 0, start = d.strander[e][1];
    if (rad === null || (e === 2 && this.hem[i] < 2 && pa < 0 && h.z > d.strander[2][0])) return pa >= 0 ? s : this.hem[i] < e ? this.fram(h, s, pa, d.strander[e][0] - 1) : ga(s, h, 0, start + 1.4, 0.5);
    // Det första gapet framför vännen som är öppet, eller snart är det.
    const led = this.rad(e, rad), x = d.krokar[led[0]].x, redo = van.z < start + 3.4 && (e === 0 || Math.abs(van.x - x) < 2.4 || pa >= 0), n = led.findIndex((k) => van.z > this.krokar[k].z + 1.6 && (this.krokar[k].gap > 0.05 || this.krokar[k].stangt < 1));
    if (n < 0) return this.fram(h, s, pa, d.strander[e + 1][0] - 1.4);
    const q = this.krokar[led[n]], dit = q.z + KROK.gap + (h.z > q.z + 1.6 ? 1.35 : -1.5), nara = Math.hypot(h.x - q.x, h.z - q.z - KROK.gap) < N.nar - 0.3;
    const g = h.z > start + 0.3 && Math.abs(h.x - x) > 0.4 ? ga(s, h, x, start + 0.9, 0.3) : pa < 0 && n > 0 && this.krokar[led[0]].gap > 0.3 ? s : { ...s, x: klam((q.x - (pa >= 0 ? BREDVID : 0) - h.x) * 2, -0.6, 0.6), z: Math.abs(dit - h.z) < 0.25 ? 0 : klam((dit - h.z) * 1.5, -1, 1) };
    return nara && redo ? { ...g, ...tryck } : g;
  }
  /** Rakt fram över ryggarna till z, på sin egen sida av den som den står på. */
  private fram(h: HundLage, s: Styrning, pa: number, z: number): Styrning {
    if (h.z < z) return s;
    const nasta = this.krokar.findIndex((q) => Math.abs(q.x - h.x) < 1.6 && q.z < h.z - 1 && q.z > h.z - 5.4), q = this.krokar[nasta], x = pa >= 0 ? this.krokar[pa].x - BREDVID : (q?.x ?? h.x);
    if (q && q.gap > 0.2 && h.z < q.z + KROK.gap + 1.4) return { ...s, formaga: +(this.v.stegNr % 14 === 0) };
    return { ...s, x: klam((x - h.x) * 2, -0.6, 0.6), z: -1 };
  }
  private kada(h: HundLage, i: H, s: Styrning, pa: number): Styrning | null {
    const { d } = this, van = this.v.hundar[i ? 0 : 1], e = this.hem[i];
    if (e > 2) return null;
    const start = d.strander[e][1];
    if (e === 1) {
      if (!this.fast) return null;
      if (h.z > start + 0.4 && Math.abs(h.x) > 0.5) return ga(s, h, 0, start + 0.9, 0.3);
      return { ...s, x: klam(-h.x * 2, -0.5, 0.5), z: -1 };
    }
    const rad = pa >= 0 ? ((d.krokar[pa].rad ?? 0) as 0 | 1) : e ? this.valjer(i) : 0;
    if (rad === null) return ga(s, h, 0, start + 1.4, 0.5);
    const led = this.rad(e as 0 | 2, rad), x = d.krokar[led[0]].x, forst = this.krokar[led[0]], andra = this.krokar[led[1]];
    if (pa < 0 && h.z > start) {
      // Den lilla ska ut först. Så länge den är kvar på stranden väntar hon bredvid, inte mitt i vägen.
      if (van.z > start - 0.3 && this.hem[i ? 0 : 1] === e) return ga(s, h, x + 1.3, start + 1.3, 0.3);
      if (Math.abs(h.x - x) > 0.35 || h.z > start + 1.6) return ga(s, h, x, start + 0.9, 0.3);
      // Ut i ett svep när den första är stängd och vännen är före.
      const klart = forst.gap < 0.1 && forst.stangt > 1.1 && forst.dyker <= 0 && (van.z < forst.z + 0.8 || andra.gap < 0.1) && (e === 0 || this.rak.kvar > 2.4 || this.rak.rad !== rad ? e === 0 || this.rak.rad === rad : false);
      return klart ? { ...s, z: -1 } : s;
    }
    const nasta = led.map((k) => this.krokar[k]).find((q) => q.z < h.z - 1.6), hinder = nasta && nasta.gap > 0.3 && h.z < nasta.z + KROK.gap + 1.2;
    return { ...s, x: klam(((pa >= 0 ? this.krokar[pa].x + BREDVID : x) - h.x) * 2, -0.6, 0.6), z: hinder ? 0 : -1 };
  }
}
