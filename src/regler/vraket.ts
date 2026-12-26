import { INST } from '../installningar';
import type { H2, P3 } from './simning';
import { kortast } from './simning';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
import { ARMAR, Tittut } from './tittut';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, U = INST.hav.ubat, PI = Math.PI;
const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mot = (k: number) => 1 - Math.exp(-k * DT);
const mjuk = (v: number) => { const q = klam(v, 0, 1); return q * q * (3 - 2 * q); };
const grad = (v: number) => (v * PI) / 180;

/** Vraket ligger tvärs över bilden, som ett dockhus i genomskärning. Rummen räknas i vrakets egna mått: u åt höger och v uppåt från kölen. */
export const VRAK = {
  /** Kölens mitt i världen, runt den rullar vraket. */
  x: 0, y: 1.2, z: -657,
  /** Skrovets halva längd, golven och taken. */
  halv: 16, golv: [0.4, 6], tak: [5.6, 11.2],
  /** Mellanväggarna, och hålet i däcket. */
  vagg: [-6, 5], hal: 10.8,
};
/** Dörrarna och luckorna i den ordning som man kommer till dem. dorr är öppningen: mitten och halva höjden eller bredden. */
export const LUCKOR = [
  { u: -6, v: 3, lodrat: true }, { u: VRAK.hal, v: 5.8, lodrat: false }, { u: -6, v: 8.6, lodrat: true }, { u: -16, v: 8.6, lodrat: true },
] as const;
/** Fiskstimmet som är rädd för ljus, och bläckfisken i kaptenens hytt. */
export const STIM = { u: 1.2, v: 3 };
export const BLACKFISK = { u: -13.4, v: 6.7 };
/** Muränan hänger ner ur taket i gången mellan rummen. Den tål inte ljus: så länge den lilla lyser på den drar den in huvudet. */
export const MURANA = { u: 5.2, v: 4.7 };
/** Kistan glider mellan väggarna i det övre rummet i mitten när vraket rullar. Ubåten måste över den. */
export const KISTA = { fran: -4.6, till: 3.7, topp: 7.7 };
/** Hit ska ubåten, punkt för punkt. rull är hur mycket vraket lutar när den punkten är nästa, i grader: plus sänker vänster sida. */
const VAG: { u: number; v: number; rull: number; lucka?: number }[] = [
  { u: -8.6, v: 3, rull: 7, lucka: 0 }, { u: -3.4, v: 3, rull: 3 }, { u: -1.6, v: 3, rull: 2 }, { u: 3, v: 3, rull: 0 }, { u: 7.4, v: 2.9, rull: -5 },
  { u: 10.8, v: 3, rull: -6, lucka: 1 }, { u: 10.8, v: 8.2, rull: -3 }, { u: 7.4, v: 8.8, rull: 4 }, { u: 3.4, v: 9.2, rull: 3 }, { u: 1.6, v: 9.4, rull: 0 }, { u: -2.6, v: 9.4, rull: -2 },
  { u: -3.6, v: 8.9, rull: -3, lucka: 2 }, { u: -8.6, v: 8.6, rull: -6 }, { u: -12, v: 8.6, rull: -8, lucka: 3 }, { u: -21, v: 8.8, rull: -17 },
];
export const SISTA = VAG.length - 1;
/** Där ubåtens mitt får vara: rummen och öppningarna emellan, med plats för skrovet runt om. lucka måste vara öppen. */
export const FRITT: { u: [number, number]; v: [number, number]; lucka?: number }[] = [
  { u: [-13.6, -8.4], v: [1.7, 3.9] }, { u: [-8.6, -3.4], v: [2.4, 3.6], lucka: 0 }, { u: [-3.6, 2.6], v: [1.7, 3.9] }, { u: [2.4, 7.6], v: [2.3, 3.8] },
  { u: [7.4, 13.6], v: [1.7, 3.9] }, { u: [10.2, 11.4], v: [3.7, 7.6], lucka: 1 }, { u: [7.4, 13.6], v: [7.3, 9.5] }, { u: [2.4, 7.6], v: [7.9, 9.3] },
  { u: [-3.6, 2.6], v: [7.3, 9.5] }, { u: [-8.6, -3.4], v: [7.9, 9.3], lucka: 2 }, { u: [-13.6, -8.4], v: [7.3, 9.5] }, { u: [-40, -13.4], v: [7.8, 9.4], lucka: 3 },
];
const iRummet = (q: (typeof FRITT)[number], u: number, v: number) => u >= q.u[0] && u <= q.u[1] && v >= q.v[0] && v <= q.v[1];
/** Så många ställen på en rak linje räcker för att se om en vägg är i vägen. */
const DELAR = Array.from({ length: 12 }, (_, i) => (i + 1) / 12);
/** Här dyker läckorna upp: vid vilken punkt på vägen och hos vem. 0 är nosen, där den lilla sitter. */
const LACKOR: [punkt: number, vem: 'skall' | 'klibb'][] = [[5, 'klibb'], [8, 'skall'], [13, 'klibb'], [13, 'skall']];

/** Platsen vid sandbanken där ubåten lägger till, och där hundarna landar. */
export interface Ubatsplan {
  /** Där den står när hundarna kommer: u i det första rummet, och var de ställer sig. */
  start: { u: number; v: number };
  ombord: [x: number, z: number][];
  yta: number;
  strand: { x: number; z: number; topp: number; /** Dit hoppar hundarna i land. */ land: number };
  /** Godiset i vraket, i vrakets mått, och på vägen upp, i världens. */
  godis: { n: number; u: number; v: number }[];
  /** lykta: det ligger i en manet som öppnar sig när den lilla har lyst på den. Maneter med n -1 har inget godis. */
  luftgodis: { n: number; x: number; y: number; z: number; lykta?: boolean }[];
  ben: number;
}
export type Fas = 'vantar' | 'start' | 'vraket' | 'upp' | 'ytan' | 'strand' | 'klar';

/**
 * Ubåten för två. Den stora styr, den lilla lyser med lampan och öppnar det som är stängt med ekolodet.
 * Den tuffar sakta framåt av sig själv, så att ingen kan misslyckas, och går fortare när någon styr.
 */
export class Ubat {
  fas: Fas = 'vantar';
  /** Sekunder i den här fasen. */
  tid = 0;
  /** I vrakets mått, och i världen. */
  u: number;
  v: number;
  readonly pos = { x: 0, y: 0, z: VRAK.z };
  readonly fart = { u: 0, v: 0, z: 0 };
  /** Åt vilket håll nosen pekar, som en hunds vinkel, och hur mycket den pekar uppåt. */
  kurs = PI / 2;
  lutning = 0;
  /** Nästa punkt på vägen. */
  punkt = 0;
  /** Vrakets lutning i radianer, farten den rullar med, och hur långt det har glidit ner i djupet. */
  rull = grad(VAG[0].rull);
  private rullfart = 0;
  readonly glid = { x: 0, y: 0, z: 0, t: -1 };
  /** Hur öppna luckorna är, 0 till 1, och sekunder sedan ekolodet svarade. */
  readonly luckor = LUCKOR.map(() => ({ oppen: 0, last: true }));
  /** Lampans riktning i bilden: 0 är åt höger och plus är uppåt. */
  lampa = 0;
  /** Sekunder sedan den som styr kom närmare målet på egen hand, och hur mycket motorn drar av sig själv: den hjälper bara den som är vilse. */
  vilse = 0;
  private drar = 0;
  private bast = 1e9;
  /** Sekunder som ubåten har väntat på att den lilla ska lysa på det som är i vägen, och sekunder sedan lampan visade vägen för den som styr. */
  letar = 0;
  morktFram = 0;
  /** Luckor som lampan har träffat, eller som ubåten har varit alldeles nära. Då syns ringen runt dem. */
  readonly sedda = LUCKOR.map(() => false);
  /** Hur skrämt stimmet är, och hur lyst bläckfisken är. 1 är klart. */
  stim = 0;
  blackfisk = 0;
  /** Hur tänd varje lyktmanet på vägen upp är. 1 är klart. */
  readonly lyktor: number[];
  lackor: { vem: H2; tid: number; nr: number }[] = [];
  private lackt = new Set<number>();
  /** Muränan: 0 = hänger ner i gången, 1 = inne i sitt hål. Och sekunder sedan den hade ljus på sig. */
  murana = 0;
  private morkt = 9;
  /** Bläckfisken håller igen dörren till sin hytt. */
  readonly tittut: Tittut;
  /** Kistan: var den är och hur fort den glider. */
  readonly kista = { u: 1.4, fart: 0 };
  /** Sekunder sedan den stötte i något, och hur hårt. */
  dunk = 9;
  private hopp: ({ fran: P3; f: number; till: P3 | null } | null)[] = [null, null];
  private skallTid = 9;

  constructor(readonly plan: Ubatsplan, private w: Varld, private bygg: Byggare, private ge: (n: number, x: number, y: number, z: number) => void) {
    ({ u: this.u, v: this.v } = plan.start);
    this.lyktor = plan.luftgodis.map(() => 0);
    this.tittut = new Tittut(bygg.lost('ubaten'));
    if (bygg.lost('ubaten')) {
      this.fas = 'klar';
      this.punkt = VAG.length;
      Object.assign(this.pos, { x: plan.strand.x, y: plan.yta, z: plan.strand.z });
      this.kurs = PI;
      this.glid.t = 99;
    } else this.iVarlden();
  }

  /** En punkt i vraket, i världens mått. */
  ut(u: number, v: number): [number, number] {
    const c = Math.cos(this.rull), s = Math.sin(this.rull);
    return [VRAK.x + this.glid.x + u * c - v * s, VRAK.y + this.glid.y + u * s + v * c];
  }
  private iVarlden() {
    const [x, y] = this.ut(this.u, this.v);
    Object.assign(this.pos, { x, y, z: VRAK.z });
  }
  get framme() {
    return this.fas === 'klar';
  }
  ombord(i: H2) {
    return this.w.hundar[i].ombord === 'ubaten';
  }
  /** Där hunden sitter, under sin kupol. Den lilla sitter längst fram. */
  plats(i: H2): P3 {
    const [fram, upp] = U.sits[this.w.typer[i].formaga === 'skall' ? 0 : 1], c = Math.cos(this.lutning), s = Math.sin(this.lutning);
    return [this.pos.x + Math.sin(this.kurs) * (fram * c - upp * s), this.pos.y + fram * s + upp * c, this.pos.z + Math.cos(this.kurs) * (fram * c - upp * s)];
  }
  /** Kan den hoppa in här? */
  kanOmbord(h: HundLage, i: H2) {
    if (this.fas !== 'vantar' || h.ombord) return false;
    const [x, z] = this.plan.ombord[i];
    return Math.hypot(h.x - x, h.z - z) < 1.5 || Math.hypot(h.x - this.pos.x, h.z - this.pos.z) < U.nara;
  }
  hoppaIn(h: HundLage, i: H2) {
    h.ombord = 'ubaten';
    Object.assign(h, { vx: 0, vy: 0, vz: 0, fast: '', paMarken: false });
    this.hopp[i] = { fran: [h.x, h.y, h.z], f: 0, till: null };
    this.bygg.hand('hav:ombord', h.x, h.y, h.z, i);
    this.bygg.framsteg();
  }

  /** Så många sekunder in i starten ligger pärlan på plats i lyktan. */
  parlan(n: number) {
    return U.parlorna.fran + n * U.parlorna.mellan + U.parlorna.tid;
  }
  /** Lyser lampan? Det gör den så snart alla pärlorna ligger i lyktan. */
  get tand() {
    return this.fas === 'vraket' || this.fas === 'upp' || (this.fas === 'start' && this.tid >= U.lampTid);
  }

  /** Flyttar en hund som sitter i ubåten eller är på väg ner i den eller upp ur den. */
  styr(h: HundLage, i: H2, s: Styrning) {
    const q = this.hopp[i], plats = this.plats(i);
    if (q) {
      const till = q.till ?? plats, tid = q.till ? U.avTid : U.inTid;
      q.f = Math.min(1, q.f + DT / tid);
      // De väntar en liten stund på varandra, och sitter still så länge.
      const f = Math.max(0, q.f), hojd = q.till ? 2 : 1.7;
      h.x = q.fran[0] + (till[0] - q.fran[0]) * f;
      h.y = q.fran[1] + (till[1] - q.fran[1]) * f + Math.sin(f * PI) * hojd;
      h.z = q.fran[2] + (till[2] - q.fran[2]) * f;
      h.vinkel += kortast((q.till ? PI : this.kurs) - h.vinkel) * mot(9);
      h.snurr = q.till ? mjuk(f) * 2 * PI : 0;
      if (f < 1) return true;
      this.hopp[i] = null;
      h.snurr = 0;
      if (q.till) {
        Object.assign(h, { ombord: '', paMarken: true, vx: 0, vy: 0, vz: 0 });
        this.bygg.hand('duns', h.x, h.y, h.z, i);
      } else this.bygg.hand('hav:inne', h.x, h.y, h.z, i);
      return true;
    }
    this.bygg.knapp(i, s);
    [h.x, h.y, h.z] = plats;
    h.vinkel = this.kurs;
    h.paMarken = false;
    // Den som väntar ensam får simma ut igen.
    if (this.fas === 'vantar' && s.hopp > 0 && !this.ombord(i ? 0 : 1)) {
      h.ombord = '';
      Object.assign(h, { paMarken: true, y: h.y + 0.6, vy: 3, z: h.z + 1.6 });
    }
    return true;
  }

  private byt(fas: Fas) {
    this.fas = fas;
    this.tid = 0;
  }
  steg(styr: readonly [Styrning, Styrning]) {
    this.tid += DT;
    this.dunk += DT;
    this.skallTid += DT;
    const { w, bygg, pos } = this, kor = w.med('klibb'), lyser = w.med('skall');
    if (this.fas === 'vantar') {
      this.rulla(VAG[0].rull);
      this.iVarlden();
      if (([0, 1] as const).every((i) => this.ombord(i) && !this.hopp[i])) {
        this.byt('start');
        bygg.hand('hav:lossa', pos.x, pos.y + 1, pos.z);
      }
    } else if (this.fas === 'start') {
      // Kupolerna stängs, slangen släpper och pärlorna rullar in i lyktan. Då tänds den, och motorn går igång.
      this.rulla(VAG[0].rull);
      this.iVarlden();
      const fore = this.tid - DT, nu = (t: number) => fore < t && this.tid >= t;
      for (let n = 0; n < 3; n++) if (nu(this.parlan(n))) bygg.hand('hav:lyktan', pos.x + 2.7, pos.y, pos.z, undefined, n);
      if (nu(U.lampTid)) bygg.hand('hav:lampan', pos.x + 2.7, pos.y, pos.z);
      if (this.tid > U.startTid) this.byt('vraket');
    } else if (this.fas === 'vraket') this.iVraket(styr[kor], styr[lyser]);
    else if (this.fas === 'upp') this.uppat(styr[kor], styr[lyser]);
    else if (this.fas === 'ytan') {
      const { strand, yta } = this.plan, f = mjuk(this.tid / U.landTid);
      pos.x += (strand.x - pos.x) * mot(1 + f * 3);
      pos.z += (strand.z - pos.z) * mot(0.8 + f * 3);
      pos.y += (yta - pos.y) * mot(3);
      this.lutning += (0 - this.lutning) * mot(3);
      this.kurs += kortast(PI - this.kurs) * mot(4);
      if (this.tid > U.landTid) {
        this.byt('strand');
        bygg.hand('hav:strand', pos.x, pos.y, pos.z);
        w.hundar.forEach((h, i) => (this.hopp[i] = { fran: [h.x, h.y, h.z], f: -0.15 - i * 0.12, till: [strand.x + (i ? 1.8 : -1.8), strand.topp, strand.land] }));
      }
    } else if (this.fas === 'strand' && w.hundar.every((h) => !h.ombord)) {
      this.byt('klar');
      bygg.framsteg();
    }
    if (this.glid.t >= 0) this.glider();
  }

  /** Vraket vaggar sakta mot sin nya lutning. */
  private rulla(till: number, gung = 0) {
    const mal = grad(till) + Math.sin(w0(this.w) * 0.55) * grad(1.1) + Math.sin(w0(this.w) * 0.95) * grad(gung);
    this.rullfart += ((mal - this.rull) * 2.2 - this.rullfart * 2.4) * DT;
    this.rull += this.rullfart * DT;
    const { kista: k } = this, fore = k.fart;
    k.fart += (-Math.sin(this.rull) * U.kistDrag - k.fart * U.kistBroms) * DT;
    k.u += k.fart * DT;
    const [a, b] = [KISTA.fran + U.kistR, KISTA.till - U.kistR];
    if (k.u > a && k.u < b) return;
    k.u = klam(k.u, a, b);
    k.fart *= -0.22;
    if (Math.abs(fore) > 1.2 && this.fas === 'vraket' && this.punkt > 6) this.bygg.hand('hav:kista', ...this.ut(k.u, KISTA.topp), VRAK.z);
  }
  private glider() {
    const { glid } = this;
    // Det väntar in ubåten: innan den är vid fönstret knakar det och tippar bara lite.
    glid.t += DT * (this.fas === 'vraket' && this.punkt < SISTA ? klam(1 - glid.t / 1.3, 0.1, 1) : 1);
    // Fören tippar över kanten, och sedan glider hela vraket ner i djupet.
    const f = Math.max(0, glid.t - 0.5);
    glid.x = Math.min(30, f * f * 0.62);
    glid.y = -Math.min(36, f * f * 0.85);
    if (this.fas !== 'vraket') this.rulla(-17 - Math.min(24, f * 9));
  }

  private fritt(u: number, v: number) {
    return FRITT.some((q, n) => (q.lucka === undefined || this.luckor[q.lucka].oppen > 0.75) && iRummet(q, u, v) && !(n === 2 && this.stim < 1 && u > -1.1) && !(n === 3 && this.murana < 0.6 && u > Math.max(3.1, this.u) && this.u < MURANA.u) && !(n === 8 && this.haller && u < Math.min(U.armar.hit, this.u))) && !this.kistan(u, v);
  }
  /** Tar den i karmen strax bredvid en öppning som den ska igenom leder karmen in den, hur man än styr: farten åt sidan, i u eller v. */
  private karmen(dx: number, dy: number): [number, number] | null {
    const plan = Math.abs(dx) > Math.abs(dy), fu = plan ? Math.sign(dx) * U.karm.fram : 0, fv = plan ? 0 : Math.sign(dy) * U.karm.fram, { u, v } = this;
    if (this.fritt(u + fu, v + fv)) return null;
    for (let s = 0.1; s <= U.karm.bredvid; s += 0.1) for (const q of [-s, s]) {
      const [au, av] = plan ? [0, q] : [q, 0];
      if (this.fritt(u + au, v + av) && this.fritt(u + fu + au, v + fv + av)) return plan ? [0, Math.sign(q) * U.karm.fart] : [Math.sign(q) * U.karm.fart, 0];
    }
    return null;
  }
  /** Håller bläckfisken igen dörren framför dem? */
  get haller() {
    return this.fas === 'vraket' && this.punkt >= 10 && this.luckor[2].last;
  }
  /** Är kistan i vägen? */
  private kistan(u: number, v: number) {
    return v > 6 && v < KISTA.topp + 1.3 && Math.abs(u - this.kista.u) < U.kistR + 1.7;
  }
  /** Luckan som är stängd på vägen till nästa punkt, om det finns någon, och hur långt det är till den. */
  stangd(): { nr: number; d: number } | null {
    const nr = this.luckor.findIndex((q) => q.last);
    if (nr < 0) return null;
    // Bara den som ligger i samma rum, efter allt som ligger före den.
    if ((nr === 1 && this.punkt < 5) || (nr === 2 && this.punkt < 10) || (nr === 3 && this.punkt < 13)) return null;
    return { nr, d: Math.hypot(LUCKOR[nr].u - this.u, LUCKOR[nr].v - this.v) };
  }
  /** Ett skall i ubåten: ekolodet öppnar luckan framför, och tätar läckan vid nosen. */
  skall() {
    if (this.fas !== 'vraket') return;
    this.skallTid = 0;
    const q = this.stangd();
    // Dörren som bläckfisken håller i hjälper det inte att skälla på.
    if (q && q.nr !== 2 && q.d < U.ekolod) {
      this.luckor[q.nr].last = false;
      const [x, y] = this.ut(LUCKOR[q.nr].u, LUCKOR[q.nr].v);
      this.bygg.hand('hav:lucka', x, y, VRAK.z, undefined, q.nr);
      this.bygg.framsteg();
      // Den sista luckan är akterfönstret. Då börjar vraket glida.
      if (q.nr === 3) {
        this.glid.t = 0;
        this.bygg.hand('hav:glider', x, y, VRAK.z);
      }
    }
  }
  /** Läckan där hunden sitter tätas med handlingsknappen. */
  tata(i: H2) {
    const n = this.lackor.findIndex((q) => q.vem === i);
    if (n < 0) return;
    this.lackor.splice(n, 1);
    const [x, y, z] = this.plats(i);
    this.bygg.hand('hav:tat', x, y, z, i);
    this.bygg.framsteg();
  }

  private iVraket(styr: Styrning, lys: Styrning) {
    const { bygg, w, fart } = this, p = VAG[Math.min(SISTA, this.punkt)];
    this.rulla(p.rull, this.punkt > 6 && this.punkt < 12 ? U.gung : 0);

    // Den som styr går åt det håll den vill. Motorn drar bara lite av sig själv, och mer när ingen har hittat på en stund.
    const vill = Math.min(1, Math.hypot(styr.x, styr.z));
    this.hittar(vill);
    const sakta = this.lackor.length ? U.lacker : 1, ut = this.punkt >= SISTA, [tu, tv] = this.mal();
    const dx = tu - this.u, dy = tv - this.v, l = Math.max(0.3, Math.hypot(dx, dy)), c = Math.cos(this.rull), s = Math.sin(this.rull);
    const sjalv = U.sjalv * (U.vilse.minst + (1 - U.vilse.minst) * this.drar);
    let mu = (dx / l) * sjalv, mv = (dy / l) * sjalv;
    if (vill > 0.1) {
      (mu += (styr.x * c - styr.z * s) * U.fart), (mv += (-styr.z * c - styr.x * s) * U.fart);
      const f = Math.min(1, U.fart / (Math.hypot(mu, mv) || 1));
      (mu *= f), (mv *= f);
    }
    // Luckan i taket är tung: den måste skjutas upp med ubåten. De andra slår upp av sig själva.
    this.luckor.forEach((q, n) => { if (!q.last) q.oppen = Math.min(1, q.oppen + (n === 1 && (this.v < 3.7 || mv < 0.2) ? 0 : DT / (U.luckTid * (n === 1 ? 1.6 : 1)))); });
    // Bläckfisken blåser vatten på dem. Motorn orkar emot när ingen har hittat på en stund.
    if (this.haller) mu += U.armar.strom * (1 - this.drar);
    if (ut) (mu = -U.flykt), (mv = (dy * 2 + (vill > 0.1 ? mv * 0.3 : 0)));
    const k = mot(ut ? 2.6 : U.tar);
    fart.u += (mu * sakta - fart.u) * k;
    fart.v += (mv * sakta - fart.v) * k;
    const in_ = this.karmen(p.u - this.u, p.v - this.v), led = mot(U.karm.tar);
    if (in_?.[0]) fart.u += (in_[0] - fart.u) * led;
    if (in_?.[1]) fart.v += (in_[1] - fart.v) * led;
    const nu = this.u + fart.u * DT, nv = this.v + fart.v * DT;
    // Kommer kistan farande knuffas ubåten undan uppåt.
    if (this.kistan(this.u, this.v)) (this.v = Math.min(9.45, this.v + 2.6 * DT)), (fart.u += Math.sign(this.u - this.kista.u) * 6 * DT);
    if (this.fritt(nu, nv)) (this.u = nu), (this.v = nv);
    else {
      const slog = Math.hypot(fart.u, fart.v), uOk = this.fritt(nu, this.v), vOk = this.fritt(this.u, nv);
      if (uOk) (this.u = nu), (fart.v *= -0.25);
      else if (vOk) (this.v = nv), (fart.u *= -0.25);
      else (fart.u *= -0.25), (fart.v *= -0.25);
      if (slog > U.dunk[0] && this.dunk > U.dunk[1]) {
        this.dunk = 0;
        bygg.hand('hav:dunk', this.pos.x, this.pos.y, this.pos.z);
      }
    }
    // Hålls kvar inom väggarna när vraket är öppet på ett nytt ställe.
    this.iVarlden();
    if (Math.hypot(p.u - this.u, p.v - this.v) < (p.lucka === undefined ? 1.7 : 1.3) && (p.lucka === undefined || !this.luckor[p.lucka].last)) this.nastaPunkt();

    // Nosen vänder sig åt det håll den går, och lutar uppåt och neråt. När armen puttar bort ubåten glider den baklänges, så att lampan lyser kvar åt samma håll.
    const [wu, wv] = [fart.u * c - fart.v * s, fart.u * s + fart.v * c], puttas = this.tittut.puttade < 1.2, hall = Math.abs(wu) > 0.35 && !puttas ? (wu > 0 ? PI / 2 : -PI / 2) : this.kurs > 0 ? PI / 2 : -PI / 2;
    // Vänder alltid med nosen mot kameran, aldrig bort från den.
    this.kurs += (hall - this.kurs) * mot(5);
    this.lutning += (klam(Math.atan2(wv, Math.abs(wu) + 0.9), -0.7, 1.05) * Math.min(1, Math.hypot(wu, wv) / 1.5) - this.lutning) * mot(4);

    this.sikta(lys);
    this.armarna();
    LUCKOR.forEach((q, n) => { if (!this.sedda[n] && this.stangd()?.nr === n && (Math.hypot(q.u - this.u, q.v - this.v) < U.luckNara || this.lyser(q.u, q.v, 0.3, U.ekolod))) this.sedda[n] = true; });
    if (this.stim < 1 && this.punkt >= 2) {
      this.stim = klam(this.stim + (this.lyser(STIM.u, STIM.v, 0.5, 7.5) ? DT / U.stimTid : -DT * U.glommer), 0, 1);
      if (this.stim >= 1) {
        const [x, y] = this.ut(STIM.u, STIM.v);
        bygg.hand('hav:stim', x, y, VRAK.z);
        bygg.framsteg();
      }
    }
    if (this.punkt >= 3 && this.punkt < 6) {
      // Den kommer aldrig ner över ubåten, bara framför den.
      const lyst = this.stim >= 1 && this.lyser(MURANA.u, MURANA.v, 0.3, 6), fore = this.murana;
      this.morkt = lyst ? 0 : this.morkt + DT;
      if (lyst) this.murana = Math.min(1, fore + DT / U.muranaIn);
      else if (this.morkt > U.muranaVantar && (this.u < 2.9 || this.u > MURANA.u + 2.6)) this.murana = Math.max(0, fore - DT / U.muranaUt);
      if (fore < 0.6 && this.murana >= 0.6) {
        bygg.hand('hav:murana', ...this.ut(MURANA.u, MURANA.v), VRAK.z);
        bygg.framsteg();
      }
    }
    if (this.blackfisk < 1) {
      this.blackfisk = klam(this.blackfisk + (this.u < -7.5 && this.v > 6 && this.lyser(BLACKFISK.u, BLACKFISK.v, 0.42, 8) ? DT / U.blackTid : -DT * U.glommer), 0, 1);
      if (this.blackfisk >= 1 && !w.ben.has(this.plan.ben)) {
        const [x, y] = this.ut(BLACKFISK.u, BLACKFISK.v);
        w.ben.add(this.plan.ben);
        bygg.hand('hav:blackfisk', x, y, VRAK.z);
        bygg.hand('ben', x, y + 1, VRAK.z);
      }
    }
    // En läcka som ingen tätar läker till sist av sig själv.
    for (const q of this.lackor) q.tid += DT;
    this.lackor = this.lackor.filter((q) => q.tid < U.lackTid);
    for (const g of this.plan.godis) {
      const [x, y] = this.ut(g.u, g.v);
      if (Math.hypot(x - this.pos.x, y - this.pos.y) < U.tar_) this.ge(g.n, x, y, VRAK.z);
    }
    if (this.u < -VRAK.halv - 4) {
      this.byt('upp');
      fart.z = 0;
      const [a, b] = [fart.u, fart.v];
      (fart.u = a * c - b * s), (fart.v = a * s + b * c);
      this.lackor = [];
      bygg.hand('hav:ute', this.pos.x, this.pos.y, this.pos.z);
      bygg.framsteg();
    }
  }
  private armarna() {
    const { tittut: q, bygg } = this, A = U.armar, ute = q.ute;
    if (!this.haller) return void q.steg(false, () => false);
    const vad = q.steg(this.u < A.hit + A.nara, (u, v) => this.lyser(u, v, A.halv, 9));
    if (!vad) return;
    const { u, v } = ARMAR[vad === 'fram' ? q.ute : ute], [x, y] = this.ut(u, v);
    if (vad === 'fram') bygg.hand('hav:armen', x, y, VRAK.z, undefined, 3 - q.kvar);
    else if (vad === 'puttar') {
      this.fart.u = A.knuff;
      this.dunk = 0;
      bygg.hand('hav:armputt', x, y, VRAK.z);
    } else {
      bygg.hand('hav:armslapp', x, y, VRAK.z, undefined, 2 - q.kvar);
      bygg.framsteg();
      if (q.kvar) return;
      this.luckor[2].last = false;
      bygg.hand('hav:lucka', ...this.ut(LUCKOR[2].u, LUCKOR[2].v), VRAK.z, undefined, 2);
    }
  }
  /** Är det den lilla som måste göra något innan ubåten kommer vidare? Då är det i vägen här: mitten, och hur nära mitten av ljuset det ska vara. */
  hinder(): { u: number; v: number; halv: number } | null {
    if (this.punkt === 3 && this.stim < 1 && this.u > -2.6) return { ...STIM, halv: 0.5 };
    if (this.punkt === 4 && this.murana < 0.6 && this.u > 1.6 && this.u < MURANA.u) return { ...MURANA, halv: 0.3 };
    if (this.haller) return this.tittut.ute < 0 ? null : { ...ARMAR[this.tittut.ute], halv: U.armar.halv };
    const n = VAG[Math.min(SISTA, this.punkt)].lucka, q = VAG[Math.min(SISTA, this.punkt)];
    return n !== undefined && this.luckor[n].last && Math.hypot(q.u - this.u, q.v - this.v) < 1.9 ? { ...LUCKOR[n], halv: 0.4 } : null;
  }
  /** Räknar hur länge de har varit vilse, och om ljuset ligger dit de ska. */
  private hittar(vill: number) {
    const [mu, mv] = this.mal(), kvar = (SISTA - this.punkt) * 100 + Math.hypot(mu - this.u, mv - this.v), hinder = this.hinder(), V = U.vilse;
    this.letar = hinder && !this.lyser(hinder.u, hinder.v, hinder.halv, 9) ? this.letar + DT : 0;
    if (kvar < this.bast - 0.35) {
      if (vill > 0.3) this.vilse = 0;
      this.bast = kvar;
    } else if (!hinder) this.vilse += DT;
    this.drar += ((this.vilse > V.efter ? 1 : 0) - this.drar) * mot(1.2);
    const [x, y] = this.ut(mu, mv), dx = x - this.pos.x, dy = y - this.pos.y;
    this.morktFram = Math.hypot(dx, dy) < 1.6 || Math.abs(kortast(Math.atan2(dy, dx) - this.lampa)) < V.ljust ? 0 : this.morktFram + DT;
  }
  private nastaPunkt() {
    if (this.punkt >= SISTA) return;
    const fore = VAG[this.punkt].rull;
    this.punkt++;
    if (Math.abs(VAG[this.punkt].rull - fore) >= 3) this.bygg.hand('hav:rullar', this.pos.x, this.pos.y, this.pos.z);
    LACKOR.forEach(([n, vem], nr) => {
      if (n !== this.punkt || this.lackt.has(nr)) return;
      this.lackt.add(nr);
      const i = this.w.med(vem), [x, y, z] = this.plats(i);
      this.lackor.push({ vem: i, tid: 0, nr });
      this.bygg.hand('hav:lacka', x, y, z, i);
    });
  }
  /** Lampan pekar dit den lilla siktar, och stannar där när den släpper spaken. Den svänger lagom fort, så att det går att lysa på det man vill. */
  private sikta(lys: Styrning) {
    const l = Math.hypot(lys.x, lys.z);
    if (l < 0.35) return;
    const fel = kortast(Math.atan2(-lys.z, lys.x) - this.lampa), steg = Math.min(U.lampFart, Math.abs(fel) * 9) * DT;
    this.lampa = kortast(this.lampa + Math.sign(fel) * Math.min(Math.abs(fel), steg));
  }
  /** Når ljuset dit? */
  lyser(u: number, v: number, halv: number, langst: number) {
    return this.traffar(...this.ut(u, v), halv, langst);
  }
  private traffar(x: number, y: number, halv: number, langst: number) {
    const dx = x - this.pos.x, dy = y - this.pos.y;
    return Math.hypot(dx, dy) < langst && Math.abs(kortast(Math.atan2(dy, dx) - this.lampa)) < halv;
  }

  /** Ut ur vraket och upp mot ljuset. Den stora styr i sidled, och uppåt går det av sig själv. */
  private uppat(styr: Styrning, lys: Styrning) {
    const { pos, fart, plan } = this, { strand, yta } = plan, kvar = pos.z - (strand.z + 3.4), upp = yta - 0.2 - pos.y;
    const tid = Math.max(1.2, kvar / U.uppFart), in_ = klam(((strand.x - pos.x) / tid) * 1.25, -3.4, 3.4);
    fart.u += (in_ * (Math.abs(styr.x) > 0.1 ? 0.35 : 1) + styr.x * U.uppSida - fart.u) * mot(1.8);
    // Den kommer ut olika djupt och söker sig till samma väg, så att den alltid passerar godiset. Den som styr uppåt kommer bara lite före, annars missar man valen och lyktorna.
    fart.v += (klam(upp / tid + (upp - kvar * 0.7) * 0.45 - styr.z * 1.1, -0.4, 4.4) - fart.v) * mot(1.8);
    fart.z += (-U.uppFart * mjuk(this.tid / 1.4) - fart.z) * mot(1.6);
    pos.x += fart.u * DT;
    pos.y = Math.min(yta, pos.y + fart.v * DT);
    pos.z += fart.z * DT;
    const [dx, dz] = [fart.u, fart.z];
    // Från sidan, lite snett bort från oss, så att ansiktena syns. Strax under ytan vänder den inte mer.
    const sida = Math.abs(dx) > 0.5 && upp > 3 ? Math.sign(dx) : Math.sign(Math.sin(this.kurs)) || -1;
    this.kurs += kortast(sida * (PI / 2 + 0.42) - this.kurs) * mot(2.2);
    this.lutning += (klam(Math.atan2(fart.v, Math.hypot(dx, dz) + 0.5), -0.3, 0.8) - this.lutning) * mot(3);
    this.sikta(lys);
    plan.luftgodis.forEach((g, k) => {
      if (!g.lykta) {
        if (Math.hypot(g.x - pos.x, g.y - pos.y, g.z - pos.z) < U.tar_ + 0.3) this.ge(g.n, g.x, g.y, g.z);
        return;
      }
      if (this.lyktor[k] >= 1) return;
      this.lyktor[k] = klam(this.lyktor[k] + (Math.abs(g.z - pos.z) < U.lyktRad && this.traffar(g.x, g.y, 0.4, 10) ? DT / U.lyktTid : -DT * 0.3), 0, 1);
      if (this.lyktor[k] < 1) return;
      this.bygg.hand('hav:lykta', g.x, g.y, g.z, undefined, this.lyktor.filter((q) => q >= 1).length);
      this.bygg.framsteg();
      if (g.n >= 0) this.ge(g.n, g.x, g.y, g.z);
    });
    // Så snart rälsen når ytan bryter den igenom.
    if (pos.y < yta - 1.6 && kvar > 0) return;
    this.byt('ytan');
    this.bygg.hand('hav:yta', pos.x, yta, pos.z);
  }

  /** Vart ubåten ska härnäst, i vrakets mått. Är en vägg eller en dörrkarm i vägen går den mot förra punkten först, för den ligger mitt för öppningen. */
  mal(): [number, number] {
    const n = Math.min(SISTA, this.punkt), p = VAG[n], q = VAG[n - 1], rakt = DELAR.every((f) => FRITT.some((r) => iRummet(r, this.u + (p.u - this.u) * f, this.v + (p.v - this.v) * f)));
    return q && !rakt ? [q.u, q.v] : [p.u, p.v];
  }
  /** Ett ben som spelaren lyser på, om det går att köra rakt dit. Datorns hund hämtar det. */
  private skymtar(ledare: boolean): [number, number] | null {
    if (ledare || this.glid.t >= 0) return null;
    const g = this.plan.godis.find((q) => !this.w.godis.has(q.n) && Math.hypot(q.u - this.u, q.v - this.v) < 7 && this.lyser(q.u, q.v, 0.3, 8));
    if (!g) return null;
    const rum = FRITT.find((q) => iRummet(q, klam(g.u, q.u[0], q.u[1]), klam(g.v, q.v[0], q.v[1])) && Math.hypot(g.u - klam(g.u, q.u[0], q.u[1]), g.v - klam(g.v, q.v[0], q.v[1])) < U.tar_ - 0.2 && iRummet(q, this.u, this.v));
    return rum ? [klam(g.u, ...rum.u), klam(g.v, ...rum.v)] : null;
  }
  /** Vad datorns hund trycker på i ubåten. Den låter spelaren hinna först. */
  kompis(i: H2, s: Styrning, ledare: boolean): Styrning {
    const vanta = ledare ? 0.35 : 1.1, lacka = this.lackor.find((q) => q.vem === i);
    if (this.fas === 'vraket' && lacka && lacka.tid > vanta + 0.5 && this.w.stegNr % 60 === 0) s.formaga = 1;
    if (this.w.typer[i].formaga === 'klibb') {
      if (this.fas === 'vraket') {
        // Mot strömmen från bläckfisken gasar den, så att den lilla når armarna.
        if (this.haller) {
          s.x = -0.9;
          s.z = klam((this.v - 8.9) * 0.8, -0.4, 0.4);
          return s;
        }
        // Datorns hund ser inte heller i mörkret. Den kör dit spelaren lyser, och känner sig sakta fram när det är mörkt framför.
        const [u, v] = this.skymtar(ledare) ?? this.mal(), dx = u - this.u, dy = v - this.v, l = Math.hypot(dx, dy) || 1, sikt = ledare || this.morktFram < U.vilse.trevar ? 1 : 0.35, f = this.hinder() && l > 0.8 ? 0.15 : Math.min(1, l / 1.4) * (ledare ? 0.95 : 0.8) * sikt, c = Math.cos(this.rull), t = Math.sin(this.rull);
        const [a, b] = [dx / l, dy / l];
        s.x = (a * c - b * t) * f;
        s.z = -(a * t + b * c) * f;
      } else if (this.fas === 'upp') {
        const g = this.plan.luftgodis.find((q) => !q.lykta && q.z < this.pos.z - 0.6 && q.z > this.pos.z - 5.5);
        if (g) s.x = klam((g.x - this.pos.x) * 0.7, -1, 1);
      }
      return s;
    }
    const q = this.stangd();
    let { u, v }: { u: number; v: number } = VAG[Math.min(SISTA, this.punkt)];
    if (this.stim < 1 && this.punkt >= 2 && this.punkt < 5) (u = STIM.u), (v = STIM.v);
    else if (this.punkt >= 3 && this.punkt < 5 && this.u < MURANA.u + 0.6 && this.murana < 1) (u = MURANA.u), (v = MURANA.v);
    else if (this.blackfisk < 1 && this.u < -7.5 && this.v > 6) (u = BLACKFISK.u), (v = BLACKFISK.v);
    // En arm som just har kommit fram hinner den inte se på en gång. Så länge ligger lampan still.
    else if (this.haller) {
      if (this.tittut.ute < 0 || this.tittut.tid < U.armar.svar) return s;
      ({ u, v } = ARMAR[this.tittut.ute]);
    }
    // Luckan i taket får vänta tills de är under den, annars ser den som styr ingenting framåt.
    else if (q && q.d < U.ekolod && (q.nr !== 1 || Math.abs(LUCKOR[1].u - this.u) < 1.8)) (u = LUCKOR[q.nr].u), (v = LUCKOR[q.nr].v);
    const [x, y] = this.ut(u, v), dx = x - this.pos.x, dy = y - this.pos.y, l = Math.hypot(dx, dy) || 1;
    if (this.fas === 'vraket' && l > 0.9) (s.x = dx / l), (s.z = -dy / l);
    if (this.fas === 'upp') {
      const [g] = this.plan.luftgodis.filter((p, k) => p.lykta && this.lyktor[k] < 1 && Math.abs(p.z - this.pos.z) < U.lyktRad && Math.hypot(p.x - this.pos.x, p.y - this.pos.y) < 10).sort((a, b) => b.z - a.z);
      if (g) (s.x = Math.cos(Math.atan2(g.y - this.pos.y, g.x - this.pos.x))), (s.z = -Math.sin(Math.atan2(g.y - this.pos.y, g.x - this.pos.x)));
    }
    // Bläckfisken får vara klar innan det sista fönstret öppnas.
    if (this.fas === 'vraket' && q && q.nr !== 2 && q.d < U.ekolod * 0.7 && this.skallTid > 1 + vanta && !(q.nr === 3 && this.blackfisk < 1)) s.formaga = this.w.stegNr % 30 === 0 ? 1 : s.formaga;
    return s;
  }
}
/** Klockan i världen, i sekunder. */
const w0 = (w: Varld) => w.stegNr * DT;
