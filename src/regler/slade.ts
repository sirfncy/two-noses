import { INST } from '../installningar';
import { klam, mjuk, vand, type P3, type Skuttare } from './fjallvagar';
import { STILLA, type Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.slade, SLUTVINKEL = 0.6;
/** En gran vid banan. När den lilla skäller rasar snön ner över sprickan bredvid och blir en ramp med mitten vid x. */
export interface Sladgran { gran: [x: number, z: number]; ramp: number }
/** En spricka tvärs över banan: mitten, längden, granarna som kan fylla den, hur bred en ramp blir och hur högt den kastar. */
export interface Spricka { z: number; d: number; b: number; hopp: number; granar: Sladgran[] }
/** Så djup är en spricka. Den som missar rampen åker ner i den och upp igen. */
export const DJUP = 1.7;
/** Så fort gungar släden på kanten, i radianer per sekund. */
const GUNG = 4.2;
/** Så långt före sprickan börjar rampen. */
export const ANSATS = 2.6;
/** Släden och banan utför. Höjden är en lista med z och y, och emellan är det en mjuk linje. */
export interface Sladbana {
  /** Där den står och väntar, och hur högt marken ligger där. */
  x: number;
  y: number;
  z: number;
  /** Kanten där den vickar innan den tippar över. */
  kant: number;
  bredd: number;
  hojd: [z: number, y: number][];
  sprickor: Spricka[];
  /** En frusen sjö, från z till z. Där snurrar släden ett helt varv, och en stund åker de baklänges med lavinen mitt framför nosen. */
  sjo: [number, number];
  /** En ränna av is med höga, runda kanter, från z till z. Där åker man upp på väggarna. */
  ranna: [number, number];
  /** Valvet över rännan, med en ridå av istappar som hänger ner över vägen. */
  ridan: number;
  /** Snögubbar som står i vägen. De blir till ett moln av snö, och det gör ingenting. */
  gubbar: [x: number, z: number][];
  /** Hoppbacken: kanten där den lyfter, högsta punkten och där den landar på toppen. Granarna i allén före den rasar en efter en och bygger den. */
  hopp: { fran: P3; hogst: P3; till: P3; tid: number; alle: [x: number, z: number][] };
  /** Där släden stannar till sist, och där hundarna landar i snön. */
  slut: P3;
  av: [P3, P3];
}
/** Sätena: den stora står på medarna längst bak och styr, den lilla sitter framför och ser ut över fören. I sidled, höjd och längs släden. */
export const SITS: Record<'skall' | 'klibb', P3> = { skall: [0, 0.78, -0.62], klibb: [0, 0.34, 1.02] };

/** En mjuk linje genom punkterna, som ligger i ordning bortåt. */
export function hojdlinje(p: [z: number, y: number][], z: number) {
  const i = klam(p.findIndex((q) => q[0] <= z) - 1, 0, p.length - 2), n = p.length - 1;
  if (z >= p[0][0]) return p[0][1];
  if (z <= p[n][0]) return p[n][1];
  const lut = (k: number) => (k <= 0 || k >= n ? 0 : (p[k + 1][1] - p[k - 1][1]) / (p[k + 1][0] - p[k - 1][0]));
  const [z0, y0] = p[i], [z1, y1] = p[i + 1], d = z1 - z0, t = (z - z0) / d, t2 = t * t, t3 = t2 * t, sista = i === n - 1 ? (y1 - y0) / d : lut(i + 1);
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * d * lut(i) + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * d * sista;
}
/** Höjden på banan: en mjuk linje genom punkterna. */
export const banhojd = (b: { hojd: [z: number, y: number][] }, z: number) => hojdlinje(b.hojd, z);

/** Så långt ner i en spricka det är vid z: 0 på banan och minus nere i den. */
export function djupet(b: Sladbana, z: number) {
  const q = b.sprickor.find((k) => Math.abs(z - k.z) < k.d / 2);
  return q ? (-DJUP * (1 - Math.cos(((q.z + q.d / 2 - z) / q.d) * 2 * Math.PI))) / 2 : 0;
}
/** Så mycket böjer sig banan uppåt vid sidorna vid z, från 0 på den plana banan till 1 mitt i rännan. */
export const rannan = (b: Sladbana, z: number) => mjuk(klam(Math.min(b.ranna[0] - z, z - b.ranna[1]) / 5, 0, 1));
/** Hur mycket kanterna i rännan reser sig: höjden är så här mycket gånger avståndet till mitten i kvadrat. */
export const BOJ = 0.085;
/** Skuttet över en ramp: var det börjar och slutar. */
export const rampen = (q: Spricka) => ({ fran: q.z + q.d / 2 + ANSATS, till: q.z - q.d / 2 - 1.2 - q.hopp * 1.6 });
/** Höjden på skuttet över en ramp. Fram till sprickans kant är det också snöns form. */
export function ramphojd(q: Spricka, z: number) {
  const { fran, till } = rampen(q), f = klam((fran - z) / (fran - till), 0, 1);
  return q.hopp * 4 * f * (1 - f);
}

/** Så långt in i det stora hoppet flammar norrskenet upp, från 0 till 1. Då är släden nästan högst upp. */
export const FLAMMAR = 0.36;
/** Det stora hoppet över molnen, där t går från 0 till 1: snabbt upp, nästan stilla högst upp, och snabbt ner. */
export function flygvag({ hogst, till }: Sladbana['hopp'], fran: P3, t: number): P3 {
  const f = t + 0.115 * Math.sin(2 * Math.PI * t), g = 1 - f;
  return [0, 1, 2].map((k) => g * g * fran[k] + 2 * g * f * (2 * hogst[k] - (fran[k] + till[k]) / 2) + f * f * till[k]) as P3;
}

export class Sladen {
  x: number;
  y: number;
  z: number;
  fart = 0;
  sida = 0;
  /** Åt vilket håll den pekar, hur mycket den lutar i kurvan och hur mycket fören pekar uppåt. */
  vinkel = 0;
  lut = 0;
  stig = 0;
  lage: 'vantar' | 'vickar' | 'aker' | 'hoppar' | 'landar' | 'framme' = 'vantar';
  /** Sekunder i det här läget. */
  tid = 0;
  /** Över marken just nu: plus i ett hopp och minus nere i en spricka. */
  over = 0;
  /** Rampen den flyger över just nu, eller -1. */
  hoppar = -1;
  /** Snön på granarna och ramperna, en rad för varje spricka: 0 är kvar i trädet och 1 är framme. */
  readonly ras: number[][];
  /** Så långt bakom släden lavinen är. */
  lavin = 26;
  /** Snögubbarna som har blivit till snö: sekunder sedan smällen, eller 0. */
  readonly poff: number[];
  /** Sekunder sedan allén före hoppbacken började rasa, eller 0. */
  allen = 0;
  /** Sekunder sedan istapparna i valvet föll, eller 0. Skällde ingen körde släden rakt in i dem, och då är `korde` sant. */
  ridan = 0;
  korde = false;
  /** Hur långt runt den har snurrat på sjön, i radianer. */
  snurr = 0;
  private kroppar: Kroppen[];
  private nasta = 0;
  private faller: boolean[][];
  private spak: Styrning = STILLA;
  /** Åt vilket håll var och en lutar sig, och hur långt åt sidan släden har svängt i det stora hoppet. */
  readonly lutning: [number, number] = [0, 0];
  svang = 0;
  private svangfart = 0;
  /** Hur den stod i förra steget. Bilden ritar rörelsen däremellan. */
  forr = { x: 0, y: 0, z: 0, vinkel: 0, lut: 0, stig: 0, snurr: 0 };
  /** Så många sprickor de har åkt ner i. För varje räknas nästa ramp som bredare. */
  missar = 0;
  /** Hur många ramper de har träffat. */
  traffar = 0;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Sladbana, private skutt: Skuttare) {
    [this.x, this.y, this.z] = [d.x, d.y, d.z];
    this.ras = d.sprickor.map((q) => q.granar.map(() => 0));
    this.faller = d.sprickor.map((q) => q.granar.map(() => false));
    this.poff = d.gubbar.map(() => 0);
    this.kroppar = [0, 1].map(() => bygg.rund(d.x, d.y + 0.8, d.z, 0.6, 1.4, true));
    if (bygg.lost('sladen')) {
      [this.x, this.y, this.z] = d.slut;
      this.vinkel = SLUTVINKEL;
      this.lage = 'framme';
    }
    this.stall();
    this.forr = { x: this.x, y: this.y, z: this.z, vinkel: this.vinkel, lut: 0, stig: 0, snurr: 0 };
  }
  /** Släden går inte att springa igenom när den står stilla. */
  private stall() {
    this.kroppar.forEach((k, n) => {
      const l = n ? 0.85 : -0.85;
      k.form.setEnabled(this.lage === 'vantar' || this.lage === 'framme');
      k.form.setTranslation({ x: this.x + Math.sin(this.vinkel) * l, y: this.y + 0.1, z: this.z + Math.cos(this.vinkel) * l });
    });
  }
  /** Så långt bakom sin plats står den så länge den sitter fast i isen. */
  bakom = 0;
  flytta(bakom: number) {
    if (this.lage !== 'vantar') return;
    this.bakom = bakom;
    this.forr = { x: this.x, y: this.y, z: this.z, vinkel: this.vinkel, lut: 0, stig: 0, snurr: 0 };
    this.z = this.d.z + bakom;
    this.stall();
  }
  /** Platsen man ställer sig på för att hoppa upp: den stora till vänster och den lilla till höger. */
  uppstig(i: 0 | 1): [number, number] {
    return [this.d.x + (i === this.v.med('klibb') ? -1.7 : 1.7), this.d.z + 0.5];
  }
  /** Nära nog för att hoppa upp, både från marken och för den som redan har klättrat upp på släden själv. */
  vid(h: HundLage) {
    return this.lage === 'vantar' && !this.bakom && !h.ombord && h.y > this.d.y - 0.6 && h.y < this.d.y + 1.5 && Math.hypot(h.x - this.d.x, h.z - this.d.z) < 2.6;
  }
  /** Så långt ut från mitten den är i vägen när den står still. Datorns hund går runt den till sin egen sida. */
  runt(): [number, number, number][] {
    return this.kroppar.filter((k) => k.form.isEnabled()).map((_, n) => { const l = n ? 0.85 : -0.85; return [this.x + Math.sin(this.vinkel) * l, this.z + Math.cos(this.vinkel) * l, 0.6]; });
  }
  stigPa(h: HundLage, i: 0 | 1) {
    const [x, y, z] = SITS[this.v.typer[i].formaga], van = this.v.hundar[i ? 0 : 1];
    this.skutt.ivag(h, i, [this.d.x + x, this.d.y + y, this.d.z + z], 0.5, 1, 0, () => {
      Object.assign(h, { ombord: 'slade', paMarken: false });
      this.bygg.hand('fjall:pa', h.x, h.y, h.z, i);
      if (van.ombord !== 'slade') return;
      this.lage = 'vickar';
      this.tid = 0;
      this.stall();
      this.bygg.hand('fjall:avfard', this.x, this.y, this.z);
    });
    h.ombord = '';
  }

  /** Den som sitter på släden följer med den. */
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (h.ombord !== 'slade') return false;
    const vem = this.v.typer[i].formaga;
    this.bygg.knapp(i, s);
    if (this.lage === 'vantar' && s.hopp > 0) {
      // Den som inte vill vänta hoppar av igen.
      const [x, z] = this.uppstig(i);
      h.ombord = '';
      this.skutt.ivag(h, i, [x, this.d.y, z], 0.4, 0.6);
      return true;
    }
    if (s.hopp > 0) h.antalHopp++;
    if (vem === 'klibb') this.spak = s;
    this.lutning[i] = s.x;
    const [x, y, z] = this.sits(vem);
    // I luften lättar de lite från sina platser.
    const latt = this.lage === 'hoppar' ? Math.sin(Math.min(1, this.tid / this.d.hopp.tid) * Math.PI) * (vem === 'skall' ? 0.75 : 0.35) : Math.max(0, this.over) * 0.16;
    Object.assign(h, { vx: (x - h.x) / DT, vy: this.lage === 'hoppar' ? 1 : 0, vz: (z - h.z) / DT, x, y: y + latt, z, paMarken: false, fast: '' });
    vand(h, Math.PI + this.vinkel + this.snurr, 14);
    return true;
  }
  /** Var ett säte är just nu, med slädens lutning inräknad. */
  sits(vem: 'skall' | 'klibb'): P3 {
    const [a, b, c] = SITS[vem], s = Math.sin(this.vinkel + this.snurr), k = Math.cos(this.vinkel + this.snurr), y = b * Math.cos(this.stig) - c * Math.sin(this.stig), z = c * Math.cos(this.stig) + b * Math.sin(this.stig), x = a + b * Math.sin(-this.lut);
    return [this.x + x * k + z * s, this.y + y, this.z + z * k - x * s];
  }

  /** Skallet når långt framåt när det susar förbi. */
  skall(h: HundLage, i: 0 | 1) {
    if (h.ombord !== 'slade') return;
    if (this.lage === 'vickar' && this.tid > 0.9) return this.ivag(i);
    if (this.lage !== 'aker') return;
    if (!this.ridan && this.nar([0, this.d.ridan])) this.klirr(i);
    this.d.sprickor.forEach((q, n) => q.granar.forEach((g, k) => {
      if (this.faller[n][k] || !this.nar(g.gran)) return;
      this.faller[n][k] = true;
      this.bygg.hand('fjall:ras', g.gran[0], banhojd(this.d, g.gran[1]), g.gran[1], i, n);
    }));
    if (!this.allen && this.nar(this.d.hopp.alle[0])) this.rasaAllen(i);
  }
  /** Når skallet fram till den här granen? */
  nar([x, z]: [number, number], marginal = 0) {
    return z < this.z + 1.5 && Math.hypot(x - this.x, z - this.z) < N.skall - marginal;
  }
  /** Istapparna i valvet går sönder. */
  private klirr(i?: number) {
    this.ridan = DT;
    this.korde = i === undefined;
    this.bygg.hand('fjall:ridan', this.korde ? this.x : 0, banhojd(this.d, this.d.ridan) + 1.6, this.d.ridan, i, this.korde ? 1 : 0);
  }
  private rasaAllen(i?: number) {
    const [x, z] = this.d.hopp.alle[0];
    this.allen = DT;
    this.bygg.hand('fjall:allen', x, banhojd(this.d, z), z, i);
  }
  /** Så långt har snön från allén kommit, från 0 till 1 för varje gran. */
  alle(k: number) {
    return this.allen ? klam((this.allen - k * 0.13) / 0.6, 0, 1) : 0;
  }
  /** Rampen som släden är på väg mot, om snön har rasat där. */
  private ligger(n: number) {
    const q = this.d.sprickor[n];
    return q.granar.some((g, k) => this.ras[n][k] > 0.3 && Math.abs(g.ramp - this.x) < q.b / 2 + 0.35 + 0.35 * this.missar);
  }

  steg() {
    const { x, y, z, vinkel, lut, stig, snurr } = this;
    this.forr = { x, y, z, vinkel, lut, stig, snurr };
    this.tid += DT;
    if (this.allen) this.allen += DT;
    if (this.ridan) this.ridan += DT;
    this.poff.forEach((p, n) => p && (this.poff[n] += DT));
    this.ras.forEach((q, n) => q.forEach((f, k) => this.faller[n][k] && (q[k] = Math.min(1, f + DT / 0.6))));
    if (this.lage === 'vickar') this.vicka();
    else if (this.lage === 'aker') this.ak();
    else if (this.lage === 'hoppar') this.flyg();
    else if (this.lage === 'landar') this.landa();
  }
  /** Släden glider fram till kanten och blir stående där, vickande, tills den lillas skall får den att tippa över. Efter en stund gör den det ändå. */
  private vicka() {
    const ute = klam((this.tid - 0.9) / 0.9, 0, 1), gung = Math.sin((this.tid - 0.9) * GUNG), fore = Math.sin((this.tid - 0.9 - DT) * GUNG);
    this.z = this.d.z + (this.d.kant - this.d.z) * mjuk(klam(this.tid / 1.2, 0, 1));
    this.y = banhojd(this.d, this.z) - this.stig * 0.3;
    // Den stora kan luta sig framåt, bakåt och åt sidorna. Det gör bara att det vickar mer.
    this.stig += (klam(ute * (-0.21 - gung * 0.17 + this.spak.z * 0.07), -0.44, 0) - this.stig) * Math.min(1, 9 * DT);
    this.lut += (this.spak.x * 0.14 - this.lut) * Math.min(1, 6 * DT);
    if (ute > 0.6 && fore < 0 && gung >= 0) this.bygg.hand('fjall:vickar', this.x, this.y, this.z - 1);
    if (this.tid > N.vicka) this.ivag();
  }
  private ivag(i?: number) {
    this.lage = 'aker';
    this.tid = 0;
    this.fart = 1.2;
    this.bygg.hand('fjall:ivag', this.x, this.y, this.z, i);
    this.bygg.framsteg();
  }
  private ak() {
    const { sprickor, bredd, hopp } = this.d, sats = klam((this.tid + 0.1) / 1.4, 0, 1);
    // Det sista stycket drar den in mot mitten av sig själv, så att hoppet alltid blir rakt.
    const kvar = this.z - hopp.fran[2], dra = klam(1 - kvar / 26, 0, 1), paIs = klam((this.d.sjo[0] - this.z) / (this.d.sjo[0] - this.d.sjo[1]), 0, 1), hal = paIs > 0 && paIs < 1;
    // På sjön tar medarna nästan inget fäste.
    const vill = this.spak.x * N.sidled * sats * (hal ? 0.35 : 1);
    // I rännan drar den ner mot mitten, som en gunga.
    const u = rannan(this.d, this.z);
    this.sida -= this.x * 3 * u * DT;
    this.sida += (vill * (1 - dra) - this.x * dra * 2.4 - this.sida) * Math.min(1, (hal ? 1.4 : 5.5) * DT);
    if (hal && !this.snurr) this.bygg.hand('fjall:sjon', this.x, this.y, this.z);
    this.snurr = hal ? mjuk(mjuk(paIs)) * 2 * Math.PI + 1e-4 : 0;
    this.x += this.sida * DT;
    if (Math.abs(this.x) > bredd) (this.x = Math.sign(this.x) * bredd), (this.sida *= -0.3);
    const nere = this.hoppar < 0 && this.over < -0.35, utfor = klam((banhojd(this.d, this.z + 1) - banhojd(this.d, this.z - 1)) / 2, -0.4, 0.8);
    const mal = nere ? N.spricka : N.fart * (kvar < 30 ? 1.45 : 1 + utfor * 0.5);
    this.fart += (mal * sats - this.fart) * Math.min(1, (nere ? 6 : 2.6) * DT);
    this.z -= this.fart * DT;
    const q = sprickor[this.nasta], mark = banhojd(this.d, this.z), fore = this.over;
    // Den som hinner upp på rampen innan sprickan börjar flyger över den. Annars bär det ner och upp igen.
    if (q && this.hoppar < 0 && this.z < rampen(q).fran && this.ligger(this.nasta)) {
      this.hoppar = this.nasta;
      this.traffar++;
      this.bygg.hand('fjall:ramp', this.x, this.y, this.z, undefined, this.nasta);
    } else if (q && this.hoppar < 0 && this.z < q.z + q.d / 2 - 0.4) {
      this.missar++;
      this.bygg.hand('fjall:dopp', this.x, this.y, this.z, undefined, this.nasta);
      this.nasta++;
    }
    if (this.hoppar >= 0) {
      const h = ramphojd(sprickor[this.hoppar], this.z);
      this.over += (h - this.over) * Math.min(1, 16 * DT);
      if (this.z < rampen(sprickor[this.hoppar]).till) {
        this.bygg.hand('fjall:duns', this.x, mark, this.z);
        this.hoppar = -1;
        this.nasta++;
      }
    } else this.over = djupet(this.d, this.z);
    this.y = mark + this.over + u * BOJ * this.x * this.x;
    const lutning = (banhojd(this.d, this.z - 0.7) - banhojd(this.d, this.z + 0.7)) / 1.4 + (this.over - fore) / Math.max(0.05, this.fart * DT);
    this.stig += (Math.atan(klam(lutning, -1.2, 1)) - this.stig) * Math.min(1, 12 * DT);
    this.vinkel += (klam(-this.sida / 11, -0.5, 0.5) - this.vinkel) * Math.min(1, 9 * DT);
    this.lut += (klam(this.sida / 15, -0.4, 0.4) * (1 - u) - Math.atan(2 * BOJ * this.x) * u - this.lut) * Math.min(1, 10 * DT);
    this.d.gubbar.forEach(([x, z], n) => {
      if (this.poff[n] || Math.abs(z - this.z) > 1.3 || Math.abs(x - this.x) > 1.35 || this.over > 1.2) return;
      this.poff[n] = DT;
      this.bygg.hand('fjall:poff', x, mark, z, undefined, n);
    });
    // Lavinen kommer ikapp när släden är långsam och halkar efter när den är snabb, men den når aldrig fram.
    if (this.tid > 1.8) {
      if (this.lavin > 25.9) this.bygg.hand('fjall:lavin', 0, this.y, this.z + 20);
      const vill = kvar < 22 ? 3 : (nere || hal ? 0.7 : 1) * N.lavin + (N.fart - this.fart) * -0.2;
      this.lavin += klam(vill - this.lavin, -10 * DT, 5 * DT);
    }
    if (!this.ridan && this.z < this.d.ridan + 1.4) this.klirr();
    if (!this.allen && this.z < hopp.alle[0][1] + 5) this.rasaAllen();
    if (this.z > hopp.fran[2]) return;
    this.lage = 'hoppar';
    this.tid = 0;
    this.fran = [this.x, this.y, this.z];
    this.bygg.hand('fjall:hoppet', this.x, this.y, this.z);
    this.bygg.framsteg();
  }
  private fran: P3 = [0, 0, 0];
  private flyg() {
    const t = Math.min(1, this.tid / this.d.hopp.tid), fore = [this.y, this.z];
    if (t >= FLAMMAR && t - DT / this.d.hopp.tid < FLAMMAR) this.bygg.hand('fjall:flammar', this.x, this.y, this.z);
    [this.x, this.y, this.z] = flygvag(this.d.hopp, this.fran, t);
    // I luften styr de med sin tyngd: lutar de sig åt samma håll svänger släden ordentligt, ensam bara lite. Mot slutet rätar den upp sig, så att den alltid landar mitt på toppen.
    const [a, b] = this.lutning, ihop = a * b > 0 && Math.min(Math.abs(a), Math.abs(b)) > 0.3, hem = klam((t - 0.74) / 0.2, 0, 1), vill = (ihop ? Math.sign(a) * N.luft.ihop : ((a + b) / 2) * N.luft.ensam) * (1 - hem) - this.svang * 7 * hem;
    this.svangfart += (vill - this.svangfart) * Math.min(1, 5 * DT);
    this.svang = klam(this.svang + this.svangfart * DT, -N.luft.langst, N.luft.langst);
    this.x += this.svang * (1 - mjuk(klam((t - 0.8) / 0.2, 0, 1)));
    this.stig += (Math.atan2(this.y - fore[0], fore[1] - this.z) * 0.8 - this.stig) * Math.min(1, 9 * DT);
    this.vinkel += (klam(-this.svangfart / 9, -0.4, 0.4) - this.vinkel) * Math.min(1, 5 * DT);
    this.lut += (Math.sin(t * Math.PI * 2) * 0.12 + klam(this.svangfart / 12, -0.36, 0.36) - this.lut) * Math.min(1, 8 * DT);
    this.lavin += 6 * DT;
    if (t < 1) return;
    this.lage = 'landar';
    this.tid = 0;
    this.fran = [this.x, this.y, this.z];
    this.bygg.hand('fjall:toppen', this.x, this.y, this.z);
    this.v.hundar.forEach((h, i) => {
      const nr = this.v.typer[i].formaga === 'skall' ? 0 : 1;
      this.skutt.ivag(h, i as 0 | 1, this.d.av[nr], 0.75 + nr * 0.12, 1.5, 1, () => this.bygg.hand('fjall:landar', h.x, h.y, h.z, i));
      h.ombord = '';
    });
  }
  /** Den glider ut i den mjuka snön och stannar. */
  private landa() {
    const f = mjuk(Math.min(1, this.tid / 1.1));
    [this.x, this.y, this.z] = [0, 1, 2].map((k) => this.fran[k] + (this.d.slut[k] - this.fran[k]) * f) as P3;
    this.stig *= 1 - 6 * DT;
    this.vinkel = f * SLUTVINKEL;
    this.lut *= 1 - 5 * DT;
    if (this.tid < 1.1) return;
    this.lage = 'framme';
    this.stall();
    this.bygg.framsteg();
  }

  losta() {
    return this.lage === 'framme' ? ['sladen'] : [];
  }
  /** Datorns hund: den stora styr mot rampen och den lilla skäller på nästa gran. */
  kompis(i: 0 | 1, s: Styrning, vila: () => boolean, ledare = false): Styrning | null {
    if (this.v.hundar[i].ombord !== 'slade') return null;
    if (this.lage === 'vickar' && this.v.typer[i].formaga === 'skall') return { ...s, formaga: this.tid > 2.6 && vila() ? 1 : 0 };
    // I luften lutar den sig med vännen, och annars mot nästa ben.
    if (this.lage === 'hoppar') {
      const van = this.lutning[i ? 0 : 1], ben = this.v.bana.godis.filter((b, m) => !this.v.godis.has(m) && b.z < this.z - 0.5 && b.z > this.d.hopp.till[2] && b.y > this.d.hopp.till[1] + 1).sort((p, q) => q.z - p.z)[0];
      return { ...s, x: ledare || Math.abs(van) < 0.3 ? (ben ? klam((ben.x - this.x) * 0.7, -1, 1) : 0) : Math.sign(van) };
    }
    if (this.lage !== 'aker') return s;
    const n = this.d.sprickor.findIndex((q) => q.z + q.d / 2 < this.z), q = this.d.sprickor[n];
    if (this.v.typer[i].formaga === 'klibb') {
      // Efter den sista sprickan styr den mot benen, så långt fram som man ser.
      if (!q) {
        const ben = this.v.bana.godis.filter((b, m) => !this.v.godis.has(m) && b.z < this.z - 1 && b.z > this.z - 22 && b.z > this.d.hopp.fran[2]).sort((a, b) => b.z - a.z)[0];
        return ben ? { ...s, x: klam((ben.x - this.x) * 0.9 - this.sida * 0.12, -1, 1) } : s;
      }
      const mal = [...q.granar].sort((a, b) => Math.abs(a.ramp - this.x) - Math.abs(b.ramp - this.x))[0];
      return { ...s, x: klam((mal.ramp - this.x) * 0.9 - this.sida * 0.12, -1, 1) };
    }
    const nara = q?.granar.some((g, k) => !this.faller[n][k] && this.nar(g.gran, 1.5)) || (!this.ridan && this.nar([0, this.d.ridan], 1.5)) || (!this.allen && this.nar(this.d.hopp.alle[0], 1.5));
    return { ...s, formaga: nara && vila() ? 1 : 0 };
  }
}
