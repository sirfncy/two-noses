import { INST } from '../../installningar';
import type { Mal } from '../bana';
import { ga, stjarnsmall } from '../samspel';
import type { Styrning } from '../styrning';
import type { Kroppen } from '../tillagg';
import type { HundLage } from '../varld';
import { avst, DT, HUND, klam, type Del, type Glid, type I, type Lada, type P3, type Rum } from './grund';

const N = INST.kontor.tangent;
/** Gropen full av pappersremsor, från hitre till bortre kanten. I den ligger det jättestora tangentbordet. */
export const GROPEN = { z0: -527.4, z1: -569.4, yta: -0.72 } as const;
/** Mellanslag: den långa tangenten mitt på vägen, där båda får plats. */
export const MELLANSLAG = { x: 0, z: -539.7, b: 9.4, d: 2.6, topp: 0.3 } as const;
/** Den stora tangenten på slutet. Den går ner först när båda landar på den samtidigt. */
export const ENTER = { x: 0, z: -559.1, b: 6.6, d: 3.6, topp: 0.45, nere: 0.06 } as const;
/** Skärmen bakom tangentbordet. När Enter är nere fäller den sig bakåt och blir en bro ner på golvet. `z` är gångjärnet. */
export const SKARMEN = { z: -561.4, h: 8.3, b: 9.6, gang: 9.2 } as const;
type Plats = readonly [x: number, topp: number];
/** Tangenterna före och efter mellanslag, rad för rad. På mellanslag byter hundarna sida med varandra. */
const RADER: readonly { fran: number; /** Från kanten till den första, och från mitten till mitten på nästa. */ forst: number; rad: number; liten: readonly Plats[]; stor: readonly Plats[] }[] = [
  { fran: GROPEN.z0, forst: 2.5, rad: 3.1, liten: [[-2, 0.25], [-3.1, 0.35], [-1.9, 0.3]], stor: [[2.1, 0.25], [3.1, 0.35], [1.9, 0.3]] },
  { fran: MELLANSLAG.z - MELLANSLAG.d / 2, forst: 2.4, rad: 3, liten: [[2, 0.3], [3.3, 0.5], [1.8, 0.35], [3, 0.6], [1.7, 0.45]], stor: [[-2.1, 0.3], [-1.6, 0.5], [-3.2, 0.35], [-1.9, 0.6], [-2, 0.45]] },
];
/** Så långt ner i remsorna ligger en tangent som är släckt, och så tjock är den. */
export const SLACKT = -0.62, TJOCK = 0.72;

export interface Tangent {
  /** Vems den är, och vilket steg på vägen det är. 0 är golvet, sedan tangenterna, mellanslag, tangenterna efter det och sist Enter. */
  i: I;
  steg: number;
  x: number;
  z: number;
  b: number;
  d: number;
  topp: number;
  /** Ovansidan just nu. */
  y: number;
  /** 0 är släckt nere i remsorna och 1 är tänd och uppe. */
  upp: number;
  /** Hur trött fjädern är under tassarna: vid 1 släcks den. */
  trott: number;
  /** Sekunder sedan någon landade på den, för bilden. */
  landad: number;
}

/**
 * Tangentbordet: den lilla har de blå tangenterna och den stora de gula. När en hund landar tänds vännens nästa tangent och åker upp ur pappersremsorna.
 * Därför kan ingen springa före. Den som blir stående när nästa är framme sjunker, och det går fortare för varje tangent.
 * Till sist landar båda på Enter. Bara om de gör det samtidigt går den hela vägen ner, och då fäller skärmen ner sig till en bro. Annars hoppar de en gång till, tillsammans.
 */
export class Tangenterna implements Del {
  readonly knappar: Tangent[] = [];
  /** Så långt har var och en kommit som längst sedan de senast stod på samma ställe. */
  readonly natt: [number, number] = [0, 0];
  /** Hur många gånger var och en har ramlat i. Den som ramlar ofta får hjälp, och det märks inte för vännen. */
  readonly missar: [number, number] = [0, 0];
  /** Enter: 0 till 1 uppe, hur nertryckt den är, och sekunder sedan var och en landade på den. */
  readonly enter = { upp: 0, ner: 0, landad: [9, 9] as [number, number] };
  klar: boolean;
  /** Sekunder sedan Enter gick ner. */
  sedan = 0;
  /** Stegets nummer för mellanslag och för Enter. */
  readonly mitten: number;
  readonly sist: number;
  /** Så många gånger de har hoppat på Enter utan att landa ihop. */
  private otakt = 0;
  private stod: [number, number] = [-1, -1];
  private luft: [number, number] = [0, 0];
  private stodSist: [number, number] = [0, 0];
  /** Så länge den som just studsade upp får vänta innan spaken gäller igen, om den inte släpps. */
  private lugn: [number, number] = [0, 0];
  private vantat: [number, number] = [0, 0];
  private kroppar: Kroppen[];
  private entern: Kroppen;
  private bron: Kroppen;
  private mellan: Kroppen;

  constructor(private r: Rum) {
    const { bygg, liten, stor } = r;
    this.klar = bygg.lost('tangenterna');
    let steg = 1;
    for (const [n, q] of RADER.entries()) {
      const k = n ? 0.94 : 1;
      q.liten.forEach((_, m) => { for (const [i, [x, topp], b, d] of [[liten, q.liten[m], 1.8, 1.7], [stor, q.stor[m], 2.1, 1.85]] as const) this.knappar.push({ i, steg: steg + m, x, z: q.fran - q.forst - m * q.rad, b: b * k, d: d * k, topp, y: SLACKT, upp: 0, trott: 0, landad: 9 }); });
      steg += q.liten.length + 1;
    }
    this.mitten = RADER[0].liten.length + 1;
    this.sist = steg - 1;
    this.kroppar = this.knappar.map((q) => bygg.block({ x: q.x, topp: q.topp, z: q.z, b: q.b, h: TJOCK, d: q.d, typ: 'osynlig' }));
    this.mellan = bygg.block({ x: MELLANSLAG.x, topp: MELLANSLAG.topp, z: MELLANSLAG.z, b: MELLANSLAG.b, h: TJOCK, d: MELLANSLAG.d, typ: 'osynlig' });
    this.entern = bygg.block({ x: ENTER.x, topp: ENTER.topp, z: ENTER.z, b: ENTER.b, h: TJOCK, d: ENTER.d, typ: 'osynlig' });
    const bak = GROPEN.z1 - 0.6;
    this.bron = bygg.block({ x: 0, topp: ENTER.nere, z: (ENTER.z - ENTER.d / 2 + 0.1 + bak) / 2, b: SKARMEN.gang, h: 0.4, d: ENTER.z - ENTER.d / 2 + 0.1 - bak, typ: 'osynlig' });
    if (this.klar) (this.sedan = 99), (this.enter.upp = this.enter.ner = 1), (this.natt[0] = this.natt[1] = this.sist);
    for (const q of this.knappar) if (this.vaken(q)) (q.upp = 1), (q.y = q.topp);
    this.stall();
  }
  /** Är de vid tangentbordet? */
  get nu() { return !this.klar && this.r.v.hundar.some((h) => h.z < GROPEN.z0 + 7 && h.z > GROPEN.z1 - 2); }
  /** Hur långt skärmen har fällt sig, från 0 till 1. Den tar fart som något tungt. */
  get fall() { const t = klam((this.sedan - N.tands) / N.faller, 0, 1); return this.klar ? t * t * (1.7 - 0.7 * t) : 0; }
  /** Hjälpen för den som ramlar i, från 0 till 1. Den första gången är gratis. */
  hjalpen(i: I) { return klam((this.missar[i] - 1) / N.missar, 0, 1); }
  /** Så länge bär en tangent sin hund när nästa är framme. Det går fortare och fortare. */
  haller(q: Tangent) { return N.haller[Math.min(N.haller.length - 1, q.steg - (q.steg > this.mitten ? 2 : 1))] * (1 + 1.4 * this.hjalpen(q.i)); }
  /** Så nära i tid måste de landa på Enter. För varje gång det inte blev ihop får de lite längre på sig. */
  get fonster() { return Math.min(1.3, N.fonster + N.vidare * this.otakt); }
  private vaken(q: Tangent) { return q.steg <= this.natt[q.i ? 0 : 1] + 1; }
  egen(i: I, steg: number) { return this.knappar.find((q) => q.i === i && q.steg === steg); }
  /** Vilken tangent står hunden på? */
  pa(h: HundLage) { return h.ombord || h.bubbla ? undefined : this.knappar.find((q) => q.upp > 0.5 && this.pasten(h, q, q.y)); }
  /** Den som hänger på kanten med halva magen utanför står också på den, och då är tassarna en bit under ovansidan. */
  private pasten = (h: HundLage, q: { x: number; z: number; b: number; d: number }, y: number) => { const r = h === this.r.v.hundar[this.r.stor] ? 0.45 : 0.32; return Math.abs(h.x - q.x) < q.b / 2 + r && Math.abs(h.z - q.z) < q.d / 2 + r && h.y > y - 0.42 && h.y < y + 0.35; };
  private get entery() { return ENTER.topp - (ENTER.topp - ENTER.nere) * this.enter.ner; }
  /** Steget hunden står på just nu, eller -1 i luften och på vännens tangenter. */
  steget(i: I) {
    const h = this.r.v.hundar[i];
    if (!h.paMarken || h.bubbla || h.ombord || this.r.bagar.pa[i]) return -1;
    if (this.enter.upp > 0.5 && this.pasten(h, ENTER, this.entery)) return this.sist;
    if (this.pasten(h, MELLANSLAG, MELLANSLAG.topp)) return this.mitten;
    const q = this.pa(h);
    if (q) return q.i === i ? q.steg : -1;
    return h.y < -0.2 || h.y > 0.35 ? -1 : h.z > GROPEN.z0 - 1.5 ? 0 : h.z < GROPEN.z1 + 0.8 ? this.sist + 1 : -1;
  }
  /** Går det att hoppa vidare från det här steget? */
  private vidare(i: I, steg: number) {
    const n = steg + 1;
    return n === this.mitten || (n === this.sist ? this.enter.upp > 0.9 : (this.egen(i, n)?.upp ?? 0) > 0.9);
  }
  steg() {
    const { v } = this.r;
    if (this.klar) return void (this.sedan < 90 && this.fallningen());
    if (!this.nu) return this.vila();
    const S = [this.steget(0), this.steget(1)] as [number, number];
    for (const i of HUND) this.landar(i, S[i]);
    // Står båda på golvet eller på mellanslag börjar de om därifrån, med släckta tangenter framför sig.
    if (S[0] === S[1] && (S[0] === 0 || S[0] === this.mitten) && this.natt.some((n) => n !== S[0])) this.natt[0] = this.natt[1] = S[0];
    for (const q of this.knappar) this.knappen(q);
    this.stora(S);
    if (!this.klar) this.sikta();
    this.stall();
    for (const i of HUND) {
      this.stod[i] = S[i];
      this.luft[i] = v.hundar[i].paMarken ? 0 : this.luft[i] + DT;
    }
  }
  /** Ingen är här. Allt ska ligga som i början, så att den som kommer tillbaka känner igen sig. */
  private vila() {
    this.natt[0] = this.natt[1] = 0;
    let ror = this.enter.upp > 0;
    this.enter.upp = this.enter.ner = 0;
    for (const q of this.knappar) { const mal = +this.vaken(q); if (q.upp !== mal || q.trott) (ror = true), (q.upp = mal), (q.trott = 0), (q.y = mal ? q.topp : SLACKT); }
    if (ror) this.stall();
  }
  private landar(i: I, steg: number) {
    const { v, bygg } = this.r, h = v.hundar[i];
    if (steg < 0) return;
    const igen = this.stodSist[i] === this.sist;
    this.stodSist[i] = steg;
    // Enter räknar varje landning, även när hunden hoppar rakt upp och ner på den.
    if (steg === this.sist ? this.stod[i] === steg || (this.stod[i] < 0 && this.luft[i] < 0.12) : steg === this.stod[i]) return;
    const q = this.pa(h);
    if (q?.i === i) {
      q.landad = 0;
      bygg.hand('kontor:tangent', q.x, q.y, q.z, i, steg);
      if (steg > this.natt[i]) bygg.framsteg(), (this.missar[i] = Math.max(0, this.missar[i] - 0.15));
    } else if (steg === this.mitten) bygg.hand('kontor:mellanslag', h.x, h.y, h.z, i);
    else if (steg === this.sist) this.paEnter(i, igen);
    this.natt[i] = Math.max(this.natt[i], steg);
  }
  /** En hund landade på Enter. Var vännens landning nyss går den hela vägen ner. */
  private paEnter(i: I, igen: boolean) {
    const { v, bygg } = this.r, E = this.enter, van = i ? 0 : 1, h = v.hundar[i], w = v.hundar[van], dar = Math.abs(w.x - ENTER.x) < ENTER.b / 2 + 0.4 && Math.abs(w.z - ENTER.z) < ENTER.d / 2 + 0.4;
    E.landad[i] = 0;
    if (!dar || E.landad[van] > this.fonster) {
      // Bara den som redan stod där har hoppat i otakt. Den som just kom fram har inte gjort något fel.
      if (igen && dar && E.landad[van] < 2.5) this.otakt++;
      return bygg.hand('kontor:enter', h.x, h.y, h.z, i, 0);
    }
    this.klar = true;
    this.sedan = 0;
    this.natt[0] = this.natt[1] = this.sist;
    for (const q of this.knappar) (q.trott = 0), (q.upp = 1);
    stjarnsmall(v, bygg, E.landad, ENTER.x, 1.6, ENTER.z);
    bygg.hand('kontor:enterklick', ENTER.x, ENTER.topp, ENTER.z);
    bygg.framsteg();
  }
  private knappen(q: Tangent) {
    const { v, bygg } = this.r, jag = this.pa(v.hundar[q.i]) === q, fel = this.pa(v.hundar[q.i ? 0 : 1]) === q, fore = q.upp, forr = q.trott;
    q.landad += DT;
    q.upp = klam(q.upp + (this.vaken(q) ? DT / N.reser : -DT / 0.5), 0, 1);
    if (fore === 0 && q.upp > 0 && q.steg > 1) bygg.hand('kontor:tangentupp', q.x, q.topp, q.z, undefined, q.i);
    if (q.trott >= 1) q.trott += DT / N.tom;
    else if (fel) q.trott = Math.min(1, q.trott + DT / N.fel);
    else if (jag && this.vidare(q.i, q.steg)) q.trott = Math.min(1, q.trott + DT / this.haller(q));
    else q.trott = Math.max(0, q.trott - DT / (jag ? 1.4 : 0.7));
    if (forr < 1 && q.trott >= 1) bygg.hand('kontor:tangentner', q.x, q.y, q.z, undefined, q.i);
    // Efter en stund orkar fjädern igen.
    if (q.trott >= 2) (q.trott = 0), (q.upp = 0);
    const mal = q.trott >= 1 ? SLACKT - 0.6 : SLACKT + (q.topp - N.sjunk * q.trott * q.trott - SLACKT) * Math.min(1, q.upp * 1.05);
    q.y += klam(mal - q.y, -5 * DT, 9 * DT);
  }
  private stora(S: readonly [number, number]) {
    const E = this.enter, fore = E.upp;
    for (const i of HUND) E.landad[i] += DT;
    const framme = this.natt.every((n) => n >= this.sist - 1);
    E.upp = klam(E.upp + (framme ? DT / 0.4 : -DT / 0.5), 0, 1);
    if (!fore && E.upp) this.r.bygg.hand('kontor:enterupp', ENTER.x, ENTER.topp, ENTER.z);
    // En hund räcker bara till hälften. Den fjädrar upp igen.
    const mal = this.klar ? 1 : Math.max(0, ...HUND.map((i) => (S[i] === this.sist ? 0.12 + 0.38 * klam(1 - E.landad[i] / 0.3, 0, 1) : 0)));
    E.ner += (mal - E.ner) * Math.min(1, DT * 22);
  }
  /** Skärmen lyser upp, fäller sig bakåt och blir en bro. */
  private fallningen() {
    const { bygg } = this.r, fore = this.sedan;
    this.sedan += DT;
    this.enter.ner += (1 - this.enter.ner) * Math.min(1, DT * 22);
    for (const q of this.knappar) q.y += klam(q.topp - q.y, -5 * DT, 9 * DT);
    if (fore < N.tands && this.sedan >= N.tands) bygg.hand('kontor:skarmen', 0, 3, SKARMEN.z);
    if (fore < N.tands + N.faller && this.sedan >= N.tands + N.faller) bygg.hand('kontor:skarmbro', 0, 0.2, GROPEN.z1 + 2);
    this.stall();
  }
  /** Den som ramlar i sjunker ner bland remsorna och studsar upp igen. Den som har ramlat flera gånger kommer tillbaka till tangenten den stod på. */
  styr(h: HundLage, i: I): boolean {
    const { bagar, bygg } = this.r;
    this.lugn[i] -= DT;
    if (h.y > -1.05 || h.z > GROPEN.z0 + 0.4 || h.z < GROPEN.z1 - 0.4 || bagar.pa[i] || h.bubbla) return false;
    this.missar[i]++;
    bygg.hand('kontor:remsor', h.x, GROPEN.yta, h.z, i);
    const [x, y, z] = this.hem(i), langt = avst(h, x, z);
    bagar.starta(i, [x, y, z], 0.55 + langt * 0.032, 2.2, { snurr: 1, vinkel: Math.PI, klart: () => { this.lugn[i] = 0.7; } });
    return true;
  }
  private hem(i: I): P3 {
    const h = this.r.v.hundar[i], sida = (i === this.r.liten ? -1 : 1), q = this.egen(i, this.stodSist[i]);
    if (this.klar) return [sida * 1.4, ENTER.nere, ENTER.z];
    if (this.missar[i] > N.kvar && q && this.vaken(q)) { q.trott = 0; q.upp = 1; q.y = q.topp; return [q.x, q.topp, q.z]; }
    return this.natt[i] >= this.mitten ? [-sida * 2, MELLANSLAG.topp, MELLANSLAG.z - 0.3] : [klam(h.x, -4, 4), 0, GROPEN.z0 + 1.7];
  }
  /** Den som just studsade upp springer inte rakt ut igen, fast spaken är kvar framåt. */
  spaken(_h: HundLage, i: I, s: Styrning): Styrning | null {
    if (this.lugn[i] <= 0) return null;
    if (Math.hypot(s.x, s.z) < 0.3) this.lugn[i] = 0;
    return { ...s, x: 0, z: 0 };
  }
  /** Tummen är svår att sikta med. Den som är på väg ner mot sin egen tangent dras lite mot mitten, och farten tar slut när tassarna landar. För varje miss blir det mer av båda. */
  private sikta() {
    const { v, bygg, bagar } = this.r;
    for (const i of HUND) {
      const h = v.hundar[i], latt = this.hjalpen(i), pa = h.paMarken ? this.pa(h) : undefined;
      if (pa?.i === i) {
        const mjukt = pa.landad < N.mjuk[0] + N.mjuk[1] * latt, broms = mjukt ? 0.32 : 0.3 * latt, dx = pa.x - h.x, dz = pa.z - h.z, l = Math.hypot(dx, dz) || 1;
        (h.vx *= 1 - broms), (h.vz *= 1 - broms);
        if (mjukt && l > pa.d * 0.22) bygg.skjuts(i, (dx / l) * 2.6, (dz / l) * 2.6);
      }
      if (h.paMarken || h.bubbla || h.ombord || bagar.pa[i] || h.y < -0.3) continue;
      const q = this.knappar.find((s) => s.i === i && s.upp > 0.8 && s.trott < 0.9 && s.steg > this.natt[i] - 2 && Math.hypot(h.x - s.x, h.z - s.z) < s.d / 2 + 1.15);
      if (!q) continue;
      const dx = q.x - h.x, dz = q.z - h.z, l = Math.hypot(dx, dz) || 1, fart = Math.min(l * 3, N.drar[0] + N.drar[1] * latt);
      bygg.skjuts(i, (dx / l) * fart, (dz / l) * fart * 0.6);
    }
  }
  private stall() {
    this.knappar.forEach((q, k) => {
      this.kroppar[k].form.setTranslation({ x: q.x, y: q.y - TJOCK / 2, z: q.z });
      this.kroppar[k].form.setEnabled(q.upp > 0.6 && q.trott < 1);
    });
    this.mellan.form.setEnabled(true);
    this.entern.form.setTranslation({ x: ENTER.x, y: this.entery - TJOCK / 2, z: ENTER.z });
    this.entern.form.setEnabled(this.enter.upp > 0.6);
    this.bron.form.setEnabled(this.fall >= 1);
  }
  glider(): Glid[] { return [...this.knappar.map((q): Glid => [q, ['y', 'upp', 'trott']]), [this.enter, ['upp', 'ner']], ...(this.klar && this.sedan < 90 && this.sedan > DT * 1.5 ? [[this, ['sedan']] as Glid] : [])]; }
  losta() { return this.klar ? ['tangenterna'] : []; }
  /** Skärmen när den ligger ner, sedd uppifrån. */
  bro(): Lada[] { return this.fall >= 1 ? [{ x: 0, z: (ENTER.z + GROPEN.z1) / 2, b: SKARMEN.gang, d: ENTER.z - GROPEN.z1 + 2.4 }] : []; }
  /** Är de över? */
  get over() { return this.klar && HUND.every((i) => this.r.v.hundar[i].z < GROPEN.z1 - 0.2); }

  // ---------- Datorns hund ----------
  mal(i: I): Mal | null {
    if (this.klar) return { x: (i === this.r.liten ? -1 : 1) * 1.6, z: GROPEN.z1 - 2, nara: 0.6 };
    return { x: this.egen(i, 1)!.x, z: GROPEN.z0 + 1.1, nara: 0.5 };
  }
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    const { v, bagar, liten } = this.r, h = v.hundar[i], van = i ? 0 : 1, w = v.hundar[van];
    if (!this.nu || bagar.pa[i] || h.ombord || h.bubbla || h.z > GROPEN.z0 + 3 || h.z < GROPEN.z1 || v.moment()?.id !== 'tangenterna') return null;
    const still: Styrning = { ...s, x: 0, z: 0, hopp: 0, formaga: 0, hallerFormaga: false }, sida = i === liten ? 1 : -1;
    const har = this.steget(i), n = (har >= 0 ? har : this.stodSist[i]) + 1;
    const mot = (x: number, z: number, nara = 0.12): Styrning => { const dx = x - h.x, dz = z - h.z, l = Math.hypot(dx, dz), f = Math.min(1, l * 2.2); return l < nara ? still : { ...still, x: (dx / l) * f, z: (dz / l) * f }; };
    const enter = (nara: number) => mot(sida * 1.4, ENTER.z + 0.2, nara);
    // I luften siktar den på tangenten den hoppade mot, och på marken på nästa som är framme.
    if (!h.paMarken) { const q = this.egen(i, n); return this.stod[i] === this.sist || n > this.sist ? still : n === this.sist ? enter(0.12) : q ? mot(q.x, q.z) : mot(h.x, MELLANSLAG.z + 0.2); }
    if (har === this.sist) return this.paTillsammans(i, van, ledare, enter(0.3));
    const nasta = this.egen(i, n), golv = har === 0 ? GROPEN.z0 : har === this.mitten ? MELLANSLAG.z - MELLANSLAG.d / 2 : null;
    if (golv !== null && nasta) {
      // Först till kanten mitt för sin egen tangent. Den väntar där tills vännen är med, och tar inte ledningen.
      const redo = w.z < golv + 3.5 || this.steget(van) > har;
      if (Math.abs(h.x - nasta.x) > 0.35 || !redo || !this.vidare(i, har)) return ga(still, h, nasta.x, golv + 0.85, 0.25);
      return mot(nasta.x, nasta.z);
    }
    const pa = this.pa(h);
    // Sitter den fast mellan två tangenter hoppar den loss mot nästa.
    if (!pa) return har < 0 ? { ...(n === this.sist ? enter(0.12) : nasta ? mot(nasta.x, nasta.z) : mot(h.x, MELLANSLAG.z)), hopp: +(v.stegNr % 30 === 0) } : null;
    // Till Enter hoppar den när spelaren hoppar, så att de landar ihop. Den väntar inte så länge att tangenten sjunker.
    if (n === this.sist && !ledare && w.paMarken && this.steget(van) === har && pa.trott < 0.6) return mot(pa.x, pa.z, 0.22);
    // Den landar mitt på, tar ett andetag och hoppar vidare.
    if (!this.vidare(i, har) || pa.landad < N.andas) return mot(pa.x, pa.z, 0.22);
    return n === this.mitten ? mot(klam(h.x, -3, 3), MELLANSLAG.z) : n === this.sist ? enter(0.12) : nasta ? mot(nasta.x, nasta.z) : still;
  }
  /** Båda på Enter: den hoppar när vännen hoppar. Händer inget visar den hur man gör. */
  private paTillsammans(i: I, van: I, ledare: boolean, plats: Styrning): Styrning {
    const h = this.r.v.hundar[i], w = this.r.v.hundar[van], bada = this.steget(van) === this.sist, med = !w.paMarken && w.vy > 0 && this.stod[van] !== 0 && Math.abs(w.z - ENTER.z) < 2.6;
    this.vantat[i] = bada || med ? this.vantat[i] + DT : 0;
    if (!h.paMarken || !(med ? this.vantat[i] > 0.1 : this.vantat[i] > (ledare ? 0.45 : 2.4))) return plats;
    this.vantat[i] = 0;
    return { ...plats, x: 0, z: 0, hopp: 1 };
  }
}
