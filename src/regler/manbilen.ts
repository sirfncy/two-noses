import { INST } from '../installningar';
import { daly, inat, lappen, type Daldata, type Grop } from './dalen';
import type { Rymd } from './rymd';
import { klam, mjuk, skutt, vrid, type H, type P2, type P3 } from './rymdtal';
import type { Styrning } from './styrning';
import type { Kroppen } from './tillagg';
import type { HundLage } from './varld';

/**
 * Månbilen. Den ligger hopfälld i landaren, rullar ut och kör sedan genom dalen med båda på sig. Farten framåt sköter den själv.
 * Kåda står på den stora plattan bak. Han är tung, så bilen svänger dit han lutar sig, och trycker han ner den får hjulen grepp: då rusar den nedför backarna.
 * Echo sitter högt där fram och har raketerna. Skäller han just när framhjulen är vid kanten av en krater flyger bilen över i en lång båge. Annars dunsar den ner och skumpar upp på andra sidan.
 * I luften lutar bilen, och Kåda måste räta upp den så att den landar på alla hjulen. Sist faller en jättesten och slår upp en ramp, och där behövs båda på en gång.
 */
const { rymd: { bil: I }, steg: DT } = INST;
/** Hjulen, räknat från marken mitt under bilen: hur långt ut och fram de sitter, radien och bredden. */
export const HJUL = { x: 1.55, z: [-I.nos, 1.28], r: 0.58, b: 0.38 } as const;
/** När den ligger på sidan vilar den på hjulen, så mitten kommer upp en bit. */
const lyft = (lut: number) => (HJUL.x + HJUL.b / 2) * Math.abs(Math.sin(lut)) - 0.08;
export interface Meteordata {
  x: number;
  z: number;
  r: number;
  /** Så långt bort är bilen när stenen syns och när den slår i, i meter. Då hinner man alltid lika bra. */
  syns: number;
  slar: number;
  /** Den stora som slår upp en krater tvärs över vägen, och jättestenen som slår upp rampen. */
  tvars?: boolean;
  jatte?: boolean;
}
export interface Bildata {
  id: string;
  /** Vägen ut ur landaren, från garaget till platsen där de hoppar på. */
  ut: P3[];
  /** Tassarna i marken där var och en hoppar på. */
  pa: [P2, P2];
  dal: Daldata;
  /** Ringar av stjärnor att flyga igenom: plats, hur högt över golvet och hur stora. */
  ringar: [x: number, y: number, z: number, r: number][];
  stenar: Meteordata[];
  /** Rampen: var den börjar, hur lång, hög och bred den är. */
  ramp: { z: number; langd: number; hojd: number; bred: number };
  /** Var den landar efter det sista hoppet, var den blir liggande och åt vilket håll. */
  landar: number;
  slut: { x: number; z: number; vinkel: number };
  /** Där hundarna landar när de ramlar av. */
  av: [P3, P3];
}
export type Billage = 'gomd' | 'ut' | 'vantar' | 'kor' | 'stannar' | 'klar';
/** Ett ställe där Echo ska skälla: kanten, var bilen landar, hur högt den flyger och hur mycket den kastas åt sidan. */
export interface Hopp { lapp: (x: number) => number; till: number; hojd: number; kast: number; sten: number; ramp: boolean }
interface Bage { fran: P3; till: P3; langd: number; hojd: number; f: number; stor: boolean; nr: number }

/** En mjuk väg genom några punkter. f går från 0 till 1. */
export function langs(p: P3[], f: number): P3 {
  const n = p.length - 1, q = klam(f, 0, 1) * n, i = Math.min(n - 1, Math.floor(q)), t = q - i, [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(n, i + 2)]];
  return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)) as P3;
}

export class Manbilen {
  lage: Billage = 'gomd';
  /** Sekunder i läget. */
  t = 0;
  x: number;
  y: number;
  z: number;
  /** Farten framåt, åt sidan och uppåt. */
  u = 0;
  vx = 0;
  vy = 0;
  /** Lutningen åt sidan, plus är åt höger, och hur fort den ändras. */
  lut = 0;
  private vlut = 0;
  /** Nosen: plus är uppåt. Och åt vilket håll den är vänd, 0 är framåt. */
  nick = 0;
  vinkel = 0;
  /** Hjulen är i luften. Och så länge har de varit det. */
  luft = false;
  iLuften = 0;
  /** Så hårt Kåda trycker, 0 till 1. */
  tryck = 0;
  /** Flykten över en krater. */
  bage: Bage | null = null;
  /** Den ramlade ner i den djupa kratern och bärs tillbaka. */
  virvel: { t: number; fran: P3 } | null = null;
  /** Sekunder sedan raketerna, sedan en smäll och så länge den vinglar. */
  raket = 9;
  small = 9;
  vingel = 0;
  /** Nästa kant, hur många lampor som lyser vid den, och missar i rad. */
  natt = 0;
  ljus = 0;
  missar = 0;
  /** Så många gånger de har missat det stora hoppet. */
  private varv = 0;
  /** Echo har skällt vid rampen, men i fel ögonblick. Efter några varv sparas skallet till nästa gång de är vid kanten. */
  private forsokt = false;
  /** Stenarna: hur långt de har fallit, 0 till 1, och sekunder sedan de slog i. */
  readonly fall: number[];
  readonly slog: number[];
  private krock = new Set<number>();
  /** Rampen reser sig: 0 till 1. */
  rampen = 0;
  /** Ringarna de har flugit igenom. */
  readonly tagna = new Set<number>();
  readonly hopp: Hopp[];
  /** Kratrar som de har dunsat ner i. */
  private nere = new Set<number>();
  /** Sekunder som var och en har suttit på den. */
  readonly pa: [number, number] = [0, 0];
  readonly sprang: [{ fran: P3; till: P3; av: boolean; f: number } | null, { fran: P3; till: P3; av: boolean; f: number } | null] = [null, null];
  private kroppar: Kroppen[];
  constructor(private r: Rymd, readonly d: Bildata) {
    const { dal, stenar, ramp } = d, sist = d.ut[d.ut.length - 1];
    this.fall = stenar.map(() => 0);
    this.slog = stenar.map(() => -1);
    [this.x, this.y, this.z] = d.ut[0];
    // Redan inne i landaren står den med nosen utåt. Den syns så snart luckan går upp.
    this.vinkel = Math.atan2(d.ut[0][0] - d.ut[1][0], d.ut[0][2] - d.ut[1][2]);
    // Kanterna i ordning: kratrarna, de som stenarna slår upp och till sist rampen.
    const over = (g: Grop, n: number, sten = -1): Hopp => ({ lapp: (x) => lappen(g, x), till: g.z - g.halv - I.efter, hojd: I.hojd, kast: n % 2 ? -1 : 1, sten, ramp: false });
    this.hopp = [
      ...dal.gropar.map((g, n) => over(g, n)), ...dal.nya.map((g, n) => over(g, n, g.sten)),
      { lapp: () => ramp.z - ramp.langd, till: d.landar, hojd: I.stort, kast: 1.35, sten: stenar.findIndex((q) => q.jatte), ramp: true },
    ].sort((a, b) => b.lapp(0) - a.lapp(0));
    // Bilen är några runda kroppar, så att den går att gå runt men inte igenom.
    this.kroppar = Manbilen.runda('vantar').map(([, , r2]) => r.bygg.rund(0, 2, 0, r2, 2.4, false));
    if (r.bygg.lost(d.id)) (this.lage = 'klar'), (this.t = 99), this.fall.fill(1), this.slog.fill(99), Object.assign(this, { x: d.slut.x, y: lyft(I.ligger), z: d.slut.z, vinkel: d.slut.vinkel, lut: I.ligger, rampen: 1 });
    else if (r.landaren.lage === 'klar') (this.lage = 'vantar'), ([this.x, this.y, this.z] = sist), (this.vinkel = 0);
    this.kropparna();
  }
  /** Kropparna i bilens egna mått: åt sidan, framåt och radien. När den ligger på sidan sticker sätena ut åt vänster. */
  static runda(lage: 'vantar' | 'klar'): [number, number, number][] {
    return lage === 'vantar' ? [[-1, -1.25, 1], [1, -1.25, 1], [-1, 1.2, 1], [1, 1.2, 1]] : [[-0.5, -1.25, 0.72], [-0.5, 1.25, 0.72], [-0.95, 0, 0.95], [-1.75, -0.85, 0.5]];
  }
  /** Så länge den kör finns inga kroppar. */
  private kropparna() {
    const star = this.lage === 'vantar' || this.lage === 'klar', s = Math.sin(this.vinkel), c = Math.cos(this.vinkel), alla = Manbilen.runda(this.lage === 'klar' ? 'klar' : 'vantar');
    this.kroppar.forEach((q, n) => {
      const [x, z] = alla[n];
      q.form.setTranslation({ x: this.x + x * c + z * s, y: 0.8, z: this.z - x * s + z * c });
      q.form.setEnabled(star);
    });
  }
  /** Marken under bilen, eller null där det inte finns någon. */
  mark(x: number, z: number): number | null {
    const { dal, ramp, stenar } = this.d;
    if (z >= dal.fram || z <= dal.bak) return 0;
    if (z < dal.slut) return null;
    let y = daly(dal, x, z, (n) => mjuk(this.slog[n] / 0.25));
    if (this.rampen && Math.abs(x) < ramp.bred && z < ramp.z && z > ramp.z - ramp.langd) y = Math.max(y, dal.golv + this.rampen * ramp.hojd * ((ramp.z - z) / ramp.langd));
    // Vallen runt en liten krater som en sten har slagit upp.
    stenar.forEach((q, n) => { if (this.slog[n] >= 0 && !q.jatte && !q.tvars) y += 0.36 * mjuk(this.slog[n] / 0.25) * Math.exp(-(((Math.hypot(x - q.x, z - q.z) - q.r) / 0.4) ** 2)); });
    return y;
  }
  /** Hur det lutar framåt just där: minus är nedför. */
  lutning(x: number, z: number) {
    const a = this.mark(x, z - 0.35), b = this.mark(x, z + 0.35);
    return a === null || b === null ? 0 : (a - b) / 0.7;
  }
  /** En plats på bilen, räknad från marken mitt under den. */
  punkt(lx: number, ly: number, lz: number): P3 {
    const { lut, nick, vinkel } = this, cl = Math.cos(-lut), sl = Math.sin(-lut), cn = Math.cos(nick), sn = Math.sin(nick), cv = Math.cos(vinkel), sv = Math.sin(vinkel);
    const x = lx * cl - ly * sl, y0 = lx * sl + ly * cl, y = y0 * cn - lz * sn, z = y0 * sn + lz * cn;
    return [this.x + x * cv + z * sv, this.y + y, this.z - x * sv + z * cv];
  }
  /** Var tassarna är: Echo högt där fram och Kåda på plattan bak, där han flyttar sig dit han lutar. */
  sate(i: H): P3 {
    return i === this.r.echo ? this.punkt(I.pallx, I.pall, -1.02) : this.punkt(this.vikt * I.vikt, I.platta - 0.2 * this.tryck, 0.78);
  }
  /** Så långt åt sidan Kåda lutar sig just nu, −1 till 1. */
  vikt = 0;
  handling(h: HundLage, i: H) {
    const [x, z] = this.d.pa[i];
    return this.lage === 'vantar' && !this.pa[i] && !this.sprang[i] && Math.hypot(h.x - x, h.z - z) < 1.6 ? this.d.id : null;
  }
  langt(i: H) {
    const h = this.r.v.hundar[i], [x, z] = this.d.pa[i];
    return h.ombord === this.d.id ? 0 : Math.hypot(h.x - x, h.z - z);
  }
  gor(h: HundLage, i: H, id: string) {
    if (id !== this.d.id) return false;
    this.sprang[i] = { fran: [h.x, h.y, h.z], till: this.sate(i), av: false, f: 0 };
    Object.assign(h, { ombord: id, vx: 0, vy: 0, vz: 0, fast: '', knuffar: false });
    this.r.bygg.hand('rymd:kliver', h.x, h.y + 0.5, h.z, i);
    return true;
  }
  private av(h: HundLage, i: H, till: P3) {
    this.pa[i] = 0;
    h.fast = '';
    this.sprang[i] = { fran: [h.x, h.y, h.z], till, av: true, f: 0 };
  }
  styr(h: HundLage, i: H, s: Styrning) {
    if (h.ombord !== this.d.id) return false;
    const { bygg } = this.r, q = this.sprang[i], forr = h.y, stannar = this.lage === 'stannar';
    if (q) {
      q.f = Math.min(1, q.f + DT / (stannar ? I.ramlar : 0.75));
      const [x, y, z] = skutt(q.fran, q.av ? q.till : this.sate(i), stannar ? q.f : mjuk(q.f), stannar ? 1.5 : q.av ? 0.9 : 1.3);
      Object.assign(h, { x, y, z, vx: 0, vz: 0, vy: ((y - forr) / DT) * 0.5, paMarken: false });
      if (!stannar) h.vinkel += vrid(h.vinkel, Math.PI) * Math.min(1, DT * 8);
      if (q.f < 1) return true;
      this.sprang[i] = null;
      if (q.av) return bygg.hand('rymd:landar', x, 0, z, i), Object.assign(h, { ombord: '', y: q.till[1], vy: 0, paMarken: true, lutar: undefined, over: undefined }), true;
      this.pa[i] = DT;
      bygg.hand('rymd:pa', x, y, z, i);
      return true;
    }
    this.pa[i] += DT;
    if (s.hopp > 0 && this.lage === 'vantar') return this.av(h, i, [this.d.pa[i][0], 0, this.d.pa[i][1]]), true;
    bygg.knapp(i, s);
    const [x, y, z] = this.sate(i);
    Object.assign(h, { x, y, z, vx: 0, vz: 0, vy: 0, paMarken: true, knuffar: false, lutar: -this.lut * 0.85, over: 0 });
    // Kåda spjärnar emot med svansen runt stolpen när han trycker ner plattan.
    h.fast = i === this.r.kada && h.hallerFormaga && this.lage === 'kor' ? this.d.id : '';
    h.vinkel += vrid(h.vinkel, Math.PI + this.vinkel) * Math.min(1, DT * 10);
    return true;
  }

  // ---------- Echos raketer ----------
  /** Nästa kant, om den finns än. De som stenarna slår upp finns först när stenen har fallit. */
  get kanten(): Hopp | null {
    const q = this.hopp[this.natt];
    return q && (q.sten < 0 || this.slog[q.sten] >= 0) && (!q.ramp || this.rampen >= 1) ? q : null;
  }
  /** Sekunder tills framhjulen är vid kanten. */
  tillKanten(q: Hopp) {
    return (this.z - I.nos - q.lapp(this.x)) / Math.max(3, this.u);
  }
  /** För varje miss i rad blir fönstret större. */
  private get snall() {
    return 1 + 0.25 * Math.min(6, this.missar);
  }
  /** Så långt före och efter kanten går det att skälla, i sekunder. Vid rampen får den som missar gång på gång mer och mer tid, både före och efter kanten, så att ingen blir kvar. */
  private fonster(q: Hopp): [number, number] {
    const k = this.snall * (q.ramp ? 1.3 : 1);
    const mer = q.ramp ? Math.max(0, this.varv - 1) : 0;
    return [I.fonster[0] * k + Math.min(I.tidigt[1], I.tidigt[0] * mer), I.fonster[1] * k + Math.min(I.sent[1], I.sent[0] * mer)];
  }
  /** Är det dags att skälla? */
  get nu() {
    const q = this.kanten;
    if (!q || this.lage !== 'kor' || this.bage || this.virvel) return false;
    const t = this.tillKanten(q), [fore, efter] = this.fonster(q);
    return t < fore && t > -efter;
  }
  skall() {
    const { hand } = this.r.bygg;
    if (this.lage !== 'kor') return hand('rymd:bilhopp', this.x, this.y + 0.6, this.z);
    this.forsokt = this.rampen >= 1;
    if (this.bage || this.virvel) return;
    if (this.nu) return this.skjut();
    // Mitt på vägen ger raketerna bara ett litet skutt.
    this.raket = 0;
    if (this.mark(this.x, this.z) !== null) (this.vy = Math.max(this.vy, 0) * 0.5 + (this.luft ? 0.9 : I.litet)), (this.luft = true), (this.iLuften = 0);
    hand('rymd:bilhopp', this.x, this.y + 0.5, this.z);
  }
  private skjut() {
    const q = this.hopp[this.natt], { hand } = this.r.bygg, fjader = this.tryck > 0.45, langd = this.z - q.till + (fjader && !q.ramp ? I.fjader[1] : 0), till = this.z - langd;
    this.bage = { fran: [this.x, this.y, this.z], till: [0, this.mark(this.x, till) ?? 0, till], langd, hojd: q.hojd + (fjader ? I.fjader[0] : 0), f: 0, stor: q.ramp, nr: this.natt };
    if (q.ramp) this.u = I.storfart;
    this.vlut += q.kast * I.kast;
    (this.luft = true), (this.iLuften = this.raket = this.missar = 0);
    this.natt++;
    this.r.bygg.framsteg();
    hand(q.ramp ? 'rymd:storhopp' : 'rymd:raketer', this.x, this.y + 0.6, this.z, undefined, this.natt);
  }

  // ---------- Bilen ----------
  steg(styr: readonly [Styrning, Styrning]) {
    const { v, bygg, landaren: l, echo, kada } = this.r, forr = this.t;
    this.t += DT;
    if (this.lage === 'gomd') {
      if (l.lage === 'vaknar' && l.t > I.kommer) (this.lage = 'ut'), (this.t = 0), bygg.hand('rymd:bilut', this.x, 1.2, this.z);
      return;
    }
    if (this.lage === 'ut') {
      const f = Math.min(1, this.t / I.ut), e = f * f * (2.2 - 1.2 * f), [x, y, z] = langs(this.d.ut, e), [x2, y2, z2] = langs(this.d.ut, Math.min(1, e + 0.02));
      if (f < 0.94) (this.vinkel = Math.atan2(this.x - x2, this.z - z2)), (this.nick = Math.atan2(y2 - y, Math.hypot(x2 - x, z2 - z) || 1));
      else (this.vinkel *= 0.8), (this.nick *= 0.8);
      this.u = Math.hypot(x - this.x, z - this.z) / DT;
      Object.assign(this, { x, y, z });
      this.maka();
      if (forr < I.falls && this.t >= I.falls) bygg.hand('rymd:bilfalls', x, y + 1, z);
      if (f < 1) return;
      Object.assign(this, { lage: 'vantar', t: 0, u: 0, vinkel: 0, nick: 0 });
      this.kropparna();
      return bygg.hand('rymd:bilframme', x, 0.8, z);
    }
    if (this.lage === 'vantar') {
      // En hund som råkar stå där bilen stannade får flytta på sig.
      this.maka();
      if (this.pa.every((q) => q > 0.35)) Object.assign(this, { lage: 'kor', t: 0 }), this.kropparna(), bygg.framsteg(), bygg.hand('rymd:bilstart', this.x, 0.8, this.z);
      return;
    }
    if (this.lage === 'stannar') return this.stannar();
    if (this.lage === 'klar') return;
    const K = v.hundar[kada], sx = klam(klam(styr[kada].x, -1, 1) + 0.25 * klam(styr[echo].x, -1, 1), -1, 1);
    this.tryck += ((K.hallerFormaga ? 1 : 0) - this.tryck) * Math.min(1, DT * 9);
    this.vikt += (sx - this.vikt) * Math.min(1, DT * 8);
    this.raket += DT;
    this.small += DT;
    this.vingel = Math.max(0, this.vingel - DT);
    this.stenarna();
    if (this.virvel) return this.upp();
    if (this.bage) this.flyg(sx);
    else if (this.luft) this.svava(sx);
    else this.rulla(sx);
    this.lampor();
    this.samla();
  }
  /** Skjuter undan den som står i vägen när bilen rullar ut. */
  private maka() {
    const { v, bygg } = this.r;
    v.hundar.forEach((h, i) => {
      const dx = h.x - this.x, dz = h.z - this.z, d = Math.hypot(dx, dz) || 1, minst = v.typer[i].kropp.radie + (this.lage === 'vantar' ? 2.05 : 1.9);
      if (!h.ombord && h.paMarken && this.y < 1.4 && d < minst) bygg.skjuts(i as H, (dx / d) * 5, (dz / d) * 5);
    });
  }
  /** Spaken: på marken svänger bilen dit Kåda lutar sig. I luften lutar hela bilen, och då glider den åt det hållet. */
  private luta(sx: number, iLuften: boolean) {
    if (iLuften) {
      this.vlut += (sx * I.lut.kraft - this.vlut * I.lut.trog) * DT;
      this.vx += (this.lut * I.lut.driv - this.vx * 0.6) * DT;
    } else {
      this.vlut += ((sx * 0.15 - this.lut) * 70 - this.vlut * 8) * DT;
      this.vx += (sx * I.sida * (this.vingel ? 0.5 : 1) - this.vx) * Math.min(1, DT * (this.tryck > 0.5 ? 9 : 5.5));
    }
    this.lut = klam(this.lut + this.vlut * DT, -I.lut.mest, I.lut.mest);
    if (Math.abs(this.lut) >= I.lut.mest) this.vlut = 0;
    this.x += this.vx * DT;
    if (Math.abs(this.x) > I.bred) (this.x = klam(this.x, -I.bred, I.bred)), (this.vx *= -0.3);
    this.vinkel += (klam(-this.vx * 0.055, -0.3, 0.3) - this.vinkel) * Math.min(1, DT * 6);
  }
  private rulla(sx: number) {
    const { ramp } = this.d, hall = this.tryck > 0.5, s = this.lutning(this.x, this.z), paRampen = this.rampen > 0 && this.z < ramp.z - 0.4 && this.z > ramp.z - ramp.langd;
    // Nedför rusar den om Kåda trycker. Uppför är det lättare utan honom.
    let a = -I.g * s * (s < 0 ? (hall ? I.nedfor[1] : I.nedfor[0]) : hall ? I.uppfor[1] : I.uppfor[0]);
    a += this.u < I.fart ? (I.fart - this.u) * I.motor : -(this.u - I.fart) * I.rull;
    // Rampen är lös och brant. Utan tyngd slirar hjulen, och bilen glider ner igen.
    if (paRampen) {
      a = hall ? (I.fart - this.u) * 2 : -I.slir;
      if (!hall && this.r.antal % 24 === 0) this.r.bygg.hand('rymd:bilslir', this.x, this.y + 0.3, this.z + 1.2);
    } else if (this.u < 0) a = 6;
    this.u = klam(this.u + a * DT, -3, I.max);
    this.luta(sx, false);
    const forr = this.y, tung = I.g * (hall ? I.tungt : 1);
    this.z -= this.u * DT;
    const m = this.mark(this.x, this.z), fritt = forr + (this.vy - tung * DT) * DT;
    this.iLuften = 0;
    if (m === null || fritt > m + 0.004) return void ((this.luft = true), (this.vy -= tung * DT), (this.y = fritt));
    this.vy = (m - forr) / DT;
    this.y = m;
    // Utför stupet där dalen börjar flyger den rakt ut. Där finns ingen backe att tippa efter.
    const backe = this.lutning(this.x, this.z);
    this.nick += ((Math.abs(backe) > 2 ? 0 : Math.atan(backe)) - this.nick) * Math.min(1, DT * 14);
  }
  private svava(sx: number) {
    const tung = I.g * (this.tryck > 0.5 ? I.tungt : 1);
    this.iLuften += DT;
    this.vy -= tung * DT;
    this.y += this.vy * DT;
    this.z -= this.u * DT;
    this.luta(sx, true);
    this.nick += (klam(Math.atan2(this.vy, this.u) * 0.7, -0.5, 0.5) - this.nick) * Math.min(1, DT * 3);
    const m = this.mark(this.x, this.z);
    if (m !== null && this.y <= m) return this.duns(m);
    // Över kanten av den djupa kratern utan det stora hoppet. Hur mycket Echo än skäller når de aldrig över på det sättet.
    if (this.y < I.djupt || (m === null && this.z < this.d.dal.bak + 8)) this.virvel = { t: 0, fran: [this.x, this.y, this.z] }, this.missar++, this.varv++, this.r.bygg.hand('rymd:virvel', this.x, this.y, this.z);
  }
  private flyg(sx: number) {
    const q = this.bage!, forr = this.y;
    this.iLuften += DT;
    q.f = Math.min(1, q.f + (this.u * DT) / q.langd);
    this.luta(sx, true);
    this.z = q.fran[2] + (q.till[2] - q.fran[2]) * q.f;
    this.y = q.fran[1] + (q.till[1] - q.fran[1]) * q.f + 4 * q.f * (1 - q.f) * q.hojd;
    this.vy = (this.y - forr) / DT;
    this.nick += (klam(Math.atan2(this.vy, this.u) * 0.75, -0.6, 0.6) - this.nick) * Math.min(1, DT * 5);
    this.d.ringar.forEach(([x, y, z, stor], n) => {
      if (this.tagna.has(n) || Math.abs(this.z - z) > 0.4 || Math.hypot(this.x - x, this.y + 1.3 - y - this.d.dal.golv) > stor) return;
      this.tagna.add(n);
      this.u = Math.min(I.max, this.u + 0.5);
      this.r.bygg.hand('rymd:stjarnring', x, y + this.d.dal.golv, z, undefined, this.tagna.size);
      if (this.tagna.size === this.d.ringar.length) this.r.bygg.hand('rymd:allaringar', x, y + this.d.dal.golv, z);
    });
    if (q.f < 1) return;
    this.bage = null;
    if (!q.stor) return this.duns(this.mark(this.x, this.z) ?? this.y);
    (this.lage = 'stannar'), (this.t = 0), (this.y = 0);
    this.r.bygg.framsteg();
    this.r.bygg.hand('rymd:bilduns', this.x, 0, this.z, undefined, 0);
  }
  /** Hjulen slår i marken. Rakt på alla fyra går det mjukt, på två vinglar den. */
  private duns(m: number) {
    const { hand } = this.r.bygg, s = this.lutning(this.x, this.z), slag = this.u * s - this.vy, hall = this.tryck > 0.5, snett = Math.abs(this.lut), lange = this.iLuften > 0.7;
    this.y = m;
    if (slag > 1.4) (this.small = 0), hand('rymd:bilduns', this.x, m, this.z, undefined, lange ? (snett < I.rakt ? 2 : snett < I.snett ? 1 : 0) : 1);
    if (lange && snett < I.rakt) this.u = Math.min(I.max, this.u + 0.7);
    else if (lange && snett > I.snett) (this.u *= 0.72), (this.vingel = 1.1);
    this.vlut *= -0.25;
    // Rakt in i en vägg tar det mesta av farten.
    if (s > 0.3) this.u *= 0.8;
    const upp = slag * (hall ? 0.12 : 0.36);
    this.luft = upp > 0.75;
    this.iLuften = 0;
    this.vy = this.luft ? Math.min(3.4, this.u * s + upp) : this.u * s;
    const nr = [...this.d.dal.gropar, ...this.d.dal.nya].findIndex((g, n) => inat(g, this.x, this.z) > 0.6 && (n < this.d.dal.gropar.length || this.slog[this.d.dal.nya[n - this.d.dal.gropar.length].sten] >= 0));
    if (nr >= 0) this.dunsadeNer(nr);
  }
  private dunsadeNer(nr: number) {
    if (this.nere.has(nr)) return;
    this.nere.add(nr);
    this.u *= 0.78;
    this.r.bygg.hand('rymd:bilgrop', this.x, this.y, this.z);
  }
  /** Lamporna vid kanten tänds från sidorna in mot mitten. När den mittersta lyser är det dags. */
  private lampor() {
    const q = this.kanten;
    if (!q) return void (this.ljus = 0);
    const t = this.tillKanten(q), [fore, efter] = this.fonster(q), forr = this.ljus;
    if (t < -efter) {
      // För sent: ner i kratern. Rampen får de försöka på igen.
      if (!q.ramp) this.natt++, this.missar++;
      return void (this.ljus = 0);
    }
    if (q.ramp && t <= 0 && this.varv >= I.sparar && this.forsokt && !this.bage && !this.virvel) return this.skjut();
    this.ljus = t < fore ? 4 : t < 0.55 ? 3 : t < 0.95 ? 2 : t < 1.4 ? 1 : 0;
    if (this.ljus > forr) this.r.bygg.hand('rymd:billjus', this.x, this.y + 1, q.lapp(this.x), undefined, this.ljus);
  }
  /** Var den är när virveln har burit den så här många sekunder. Kameran tittar en stund i förväg. */
  iVirveln(t: number, [x0, y0, z0]: P3): P3 {
    const { ramp, dal } = this.d, f = Math.min(1, t / I.virvel), till = ramp.z + I.om, golv = this.mark(0, till) ?? dal.golv, over = dal.golv + ramp.hojd + 2.2, s = mjuk((f - 0.18) / 0.82);
    return [x0 * (1 - s), f < 0.45 ? y0 + (over - y0) * mjuk(f / 0.45) : over + (golv - over) * mjuk((f - 0.45) / 0.55), z0 + (till - z0) * s];
  }
  /** En virvel av stoft bär upp bilen ur den djupa kratern, högt över rampen, och ställer den en bit före den. */
  private upp() {
    const q = this.virvel!, forr = this.y;
    q.t += DT;
    const [x, y, z] = this.iVirveln(q.t, q.fran);
    Object.assign(this, { x, y, z, vx: 0, vlut: 0, lut: this.lut * 0.95, nick: this.nick * 0.95, vinkel: this.vinkel * 0.95, luft: true });
    this.vy = (y - forr) / DT;
    if (q.t < I.virvel) return;
    Object.assign(this, { virvel: null, luft: false, vy: 0, u: 4, lut: 0, iLuften: 0 });
  }

  // ---------- Stenarna från himlen ----------
  private stenarna() {
    const { hand, framsteg } = this.r.bygg, { stenar, ramp } = this.d;
    stenar.forEach((q, n) => {
      if (this.slog[n] >= 0) this.slog[n] += DT;
      else {
        // De faller i takt med bilen, så att de alltid slår i lika långt framför den.
        const f = klam((q.syns - (this.z - q.z)) / (q.syns - q.slar), 0, 1), forr = this.fall[n];
        this.fall[n] = Math.max(forr, f);
        if (!forr && f) hand('rymd:faller', q.x, 6, q.z, undefined, n);
        if (this.fall[n] < 1) return;
        this.slog[n] = 0;
        hand(q.jatte ? 'rymd:jatten' : 'rymd:nedslag', q.x, 0, q.z, undefined, n);
        // Smällen skakar bilen, och den stora får den att studsa till.
        if (!this.bage && (q.jatte || q.tvars)) (this.luft = true), (this.vy = q.jatte ? 3 : 1.8), (this.iLuften = 0);
      }
      if (q.jatte) {
        const forr = this.rampen;
        this.rampen = mjuk((this.slog[n] - 0.3) / 0.9);
        if (!forr && this.rampen) hand('rymd:rampupp', q.x, 0, ramp.z), framsteg();
        return;
      }
      if (q.tvars || this.krock.has(n) || this.bage || Math.abs(this.z - q.z) > q.r + 0.9 || Math.abs(this.x - q.x) > q.r + 0.75 || this.y > (this.mark(q.x, q.z + 3) ?? 0) + 1.3) return;
      // Rakt över vallen: bilen hoppar högt, vinglar och tappar fart. Värre än så blir det aldrig.
      this.krock.add(n);
      (this.luft = true), (this.vy = 3.1), (this.iLuften = 0);
      (this.u *= 0.66), (this.vlut += this.x < q.x ? -1.5 : 1.5), (this.vingel = 1);
      this.small = 0;
      hand('rymd:bilkrock', this.x, this.y + 0.5, this.z);
    });
  }
  /** Godiset i dalen: bilen är bred, så det räcker att köra nära. */
  private samla() {
    const { v, bygg } = this.r, { dal } = this.d;
    v.bana.godis.forEach((g, n) => {
      if (v.godis.has(n) || g.z > dal.fram || g.z < dal.bak || Math.abs(g.z - this.z) > 1 || Math.abs(g.x - this.x) > 1.9 || Math.abs(g.y - this.y - 1.1) > 1.7) return;
      v.godis.add(n);
      bygg.hand('godis', g.x, g.y, g.z);
    });
  }

  // ---------- Slutet på resan ----------
  /** Den studsar, sladdar, tappar plattan och lägger sig på sidan med hjulen snurrande. Hundarna ramlar av. */
  private stannar() {
    const { v, bygg, echo, kada } = this.r, { slut, landar, av } = this.d, t = this.t, forr = t - DT, nyss = (q: number) => forr < q && t >= q;
    if (nyss(DT)) this.fran = [this.x, this.lut, this.vinkel, this.nick];
    const [x0, lut0, vinkel0, nick0] = this.fran, f = 1 - (1 - klam(t / I.glider, 0, 1)) ** 2.2, tippar = mjuk((t - 1.15) / 0.75);
    this.x = x0 + (slut.x - x0) * mjuk(f);
    this.z = landar + (slut.z - landar) * f;
    // Tre studsar som blir mindre och mindre.
    this.y = [[0, 0.75, 1.25], [0.75, 0.55, 0.62], [1.3, 0.4, 0.26]].reduce((y, [fran, tid, h]) => { const q = (t - fran) / tid; return q > 0 && q < 1 ? 4 * q * (1 - q) * h : y; }, 0);
    this.vinkel = vinkel0 + (slut.vinkel - vinkel0) * mjuk((t - 0.25) / 1.5);
    this.lut = lut0 * Math.exp(-t * 5) + 0.25 * Math.sin(t * 9) * (1 - tippar) * Math.min(1, t) + I.ligger * tippar * (1 + 0.12 * Math.sin((t - 1.9) * 9) * Math.exp(-Math.max(0, t - 1.9) * 4) * (t > 1.9 ? 1 : 0));
    this.y += Math.max(0, lyft(this.lut)) * tippar;
    this.nick = nick0 * Math.exp(-t * 7) + 0.12 * Math.sin(t * 7) * Math.exp(-t * 2);
    this.u = 8 * (1 - klam(t / I.glider, 0, 1));
    this.small += DT;
    if (nyss(0.75) || nyss(1.3)) (this.small = 0), bygg.hand('rymd:bilduns', this.x, 0, this.z, undefined, 1);
    if (nyss(I.lossnar)) bygg.hand('rymd:plattan', this.x, 1, this.z);
    if (nyss(1.85)) bygg.hand('rymd:bilslut', this.x, 0.4, this.z);
    for (const [i, nar] of [[echo, 1.05], [kada, 1.2]] as const) if (nyss(nar)) this.av(v.hundar[i], i, av[i]), bygg.hand('rymd:ramlar', v.hundar[i].x, 1, v.hundar[i].z, i);
    if (t < I.stannar || v.hundar.some((h) => h.ombord === this.d.id)) return;
    Object.assign(this, { lage: 'klar', t: 0, ...slut, y: lyft(I.ligger), lut: I.ligger, nick: 0, u: 0 });
    this.kropparna();
    bygg.framsteg();
  }
  /** Var den landade och hur den lutade då. */
  private fran: [x: number, lut: number, vinkel: number, nick: number] = [0, 0, 0, 0];

  losta() {
    return this.lage === 'klar' ? [this.d.id] : [];
  }
  runt(): [number, number, number][] {
    return this.lage === 'vantar' ? [[this.x, this.z, 2.3]] : this.lage === 'klar' ? [[this.x - Math.cos(this.vinkel) * 0.8, this.z + Math.sin(this.vinkel) * 0.8, 1.9]] : [];
  }

  // ---------- Datorns hund ----------
  /** Dit bilen borde styra: ringen framför den, luckan mellan stenarna eller mitten. */
  private vartAt(): number {
    const ring = this.d.ringar.find(([, , z], n) => !this.tagna.has(n) && z < this.z && z > this.z - 21);
    if (ring) return ring[0];
    const sten = this.d.stenar.filter((q) => !q.tvars && !q.jatte && q.z < this.z + 2.2).sort((a, b) => b.z - a.z)[0];
    if (!sten || sten.z < this.z - 24) return 0;
    const rad = this.d.stenar.filter((q) => Math.abs(q.z - sten.z) < 3);
    return [0, -I.fil, I.fil].find((x) => rad.every((q) => Math.abs(q.x - x) > 2.2)) ?? 0;
  }
  kompis(i: H, s: Styrning): Styrning | null {
    const { v, echo } = this.r, h = v.hundar[i];
    if (h.ombord !== this.d.id) return null;
    if (this.sprang[i]) return s;
    // Gick vännen någon annanstans hoppar den av och följer med.
    if (this.lage !== 'kor') return this.lage === 'vantar' && this.langt(i ? 0 : 1) > 7 ? { ...s, hopp: 1 } : s;
    if (i === echo) { const q = this.kanten; return { ...s, x: 0, formaga: q && this.nu && this.tillKanten(q) < 0.1 ? 1 : 0 }; }
    const dit = this.vartAt(), fel = dit - this.x, q = this.kanten;
    if (this.bage || this.luft) {
      const kvar = this.bage ? ((1 - this.bage.f) * this.bage.langd) / this.u : 0.4;
      // Först glider den dit den ska. Sista biten rätar han upp bilen.
      const vill = kvar > 0.65 ? klam((fel * 2.2 - this.vx * 2.6) / I.lut.driv, -0.42, 0.42) : 0;
      return { ...s, hallerFormaga: !this.bage && this.lutning(this.x, this.z - 1) < -0.05, x: klam((vill - this.lut) * 3.4 - this.vlut * 1.1, -1, 1) };
    }
    const nedfor = this.lutning(this.x, this.z - 0.6) < -0.04, ramp = this.rampen > 0 && this.z < this.d.ramp.z + 2;
    return { ...s, hallerFormaga: nedfor || ramp || (!!q && this.tillKanten(q) < 0.6), x: klam(fel * 0.9 - this.vx * 0.16, -1, 1) };
  }
}
