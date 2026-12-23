import { INST } from '../installningar';
import type { Block, Mal } from './bana';
import { bort, Ljuset, NattgangLage, type Lyktdata, type LyktLage, type Nattgang } from './skogsmorker';
import { Vagnat, type Sten } from './skogsvag';
import type { Styrning } from './styrning';
import type { Byggare, Egna, Kroppen, Tillagg } from './tillagg';
import type { Handling, HundLage, Varld } from './varld';

/**
 * Reglerna som bara Lysande bokskogen har: svamparna som vaknar av ett skall, ljuset i pälsen, bärnstensstammarna, eldflugorna och den sovande ugglan.
 * Banan är data (`Skog`), och bilden och datorns hund läser samma lägen som reglerna.
 */
export type P3 = readonly [x: number, y: number, z: number];
type H = 0 | 1;
const { steg: DT, skog: S, forma: F, rorelse: R, bubbla: B } = INST;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Mjuk start och mjukt slut, från 0 till 1. */
export const mjukt = (t: number) => { const k = klam(t); return k * k * (3 - 2 * k); };
const mellan = (a: P3, b: P3, f: number): [number, number, number] => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
export const langd = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const fart = (h: HundLage) => Math.hypot(h.vx, h.vz);
const vridTill = (h: HundLage, vinkel: number, f = 0.2) => { const d = vinkel - h.vinkel; h.vinkel += Math.atan2(Math.sin(d), Math.cos(d)) * f; };

// ---------- Svamparna ----------
/** En svamp som sover tills ljuset från klocksvampen når den. topp är ovansidan när den är vaken, och sover när den sover. */
export interface Hatt { x: number; z: number; r: number; topp: number; sover: number; /** Svampen i samma stig som tråden kommer från. Utan det kommer den från klockan. */ efter?: number }
/** Klocksvampen hör skallet. Från den rinner ljuset ut i trådar i mossan till hattarna. I bädden bredvid växer svamparna som fastnar i en klibbig päls. Utan klocka vaknar hattarna bara av ljuset i pälsen. */
export interface Stig { id: string; klocka?: [x: number, z: number]; hattar: Hatt[]; badd?: [x: number, z: number, r: number] }

export class HattLage {
  /** Sekunder kvar som vaken. */
  kvar = 0;
  /** Hur högt den har rest sig, från 0 till 1. */
  niva = 0;
  y: number;
  private dit = 0;
  private sen = 0;
  private form: Kroppen;
  /** Under vattnet bär den bara när den har rest sig. På land går det alltid att stå på den. */
  readonly iVatten: boolean;
  constructor(readonly h: Hatt, /** Så lång är tråden hit. */ readonly bort: number, bygg: Byggare) {
    this.y = h.sover;
    this.iVatten = h.sover < -0.5;
    this.form = bygg.rund(h.x, h.sover, h.z, h.r, 0.5, !this.iVatten);
  }
  vack() {
    this.dit = Math.max(DT, this.bort / S.ljusfart);
    this.sen = S.vaken - this.dit;
  }
  steg(ljus: boolean) {
    if (this.dit > 0 && (this.dit -= DT) <= 0) this.kvar = Math.max(this.kvar, this.sen);
    this.kvar = Math.max(ljus ? S.ljusKvar : 0, this.kvar - DT);
    const [[forst, hog], [sedan, lag]] = S.steg, mal = this.kvar > forst ? 1 : this.kvar > sedan ? hog : this.kvar > 0 ? lag : 0, fore = this.niva;
    this.niva = klam(mal, this.niva - DT / S.sjunk, this.niva + DT / S.res);
    if (this.niva === fore) return;
    this.y = this.h.sover + (this.h.topp - this.h.sover) * this.niva;
    this.form.form.setTranslation({ x: this.h.x, y: this.y - 0.25, z: this.h.z });
    if (this.iVatten) this.form.form.setEnabled(this.niva > 0.6);
  }
}
export class StigLage {
  readonly hattar: HattLage[] = [];
  /** Sekunder kvar som klocksvampen är vaken. */
  kvar = 0;
  constructor(readonly s: Stig, bygg: Byggare) {
    for (const h of s.hattar) {
      const fran = h.efter === undefined ? null : this.hattar[h.efter], [x, z] = fran ? [fran.h.x, fran.h.z] : s.klocka ?? [h.x, h.z];
      this.hattar.push(new HattLage(h, (fran?.bort ?? 0) + Math.hypot(h.x - x, h.z - z), bygg));
    }
  }
}

// ---------- Lianen ----------
/** En port av rötter som hänger i en lian. Den som är klibbig når lianen först när svampen under den har rest sig, och sedan är det hundens egen tyngd som drar upp porten. */
export interface Lian { id: string; stig: number; hatt: number; port: Block; /** Så högt över marken slutar den. */ topp: number }
/** Hoppet upp till lianen, tiden den hänger och drar, och landningen, i sekunder. */
export const LIAN = { upp: 0.34, drar: 1.9, ner: 0.42, sjunker: 0.8 } as const;
export class LianLage {
  /** Sekunder sedan hunden tog tag, eller -1. */
  tid = -1;
  /** Hur högt porten är uppdragen, från 0 till 1. */
  oppen: number;
  klar: boolean;
  fran: P3 = [0, 0, 0];
  private form: Kroppen;
  constructor(readonly l: Lian, readonly h: Hatt, bygg: Byggare) {
    this.klar = bygg.lost(l.id);
    this.oppen = +this.klar;
    this.form = bygg.block(l.port);
    this.form.form.setEnabled(!this.klar);
  }
  /** Lianens nedersta ände. */
  get y() {
    return this.l.topp - this.oppen * LIAN.sjunker;
  }
  steg() {
    if (this.tid < 0) return;
    this.tid += DT;
    // Tyngden drar i små ryck, för hunden gungar.
    const f = klam((this.tid - LIAN.upp) / LIAN.drar);
    this.oppen = Math.max(this.oppen, klam(mjukt(f) + Math.sin(f * Math.PI * 4) * 0.05 * (1 - f)));
    this.form.form.setEnabled(this.oppen < 0.7);
  }
}

// ---------- Bärnstensstammarna ----------
/** En stam med bärnsten i barken. Den klibbiga hunden klättrar från grepp till grepp, men bara dit det lyser. */
export interface Stam {
  id: string;
  /** Där den som klättrar börjar, och där den kommer ner igen. */
  fot: [x: number, z: number];
  ned: [x: number, z: number];
  /** Hundens plats vid varje grepp, nerifrån och upp. Det första lyser alltid, och vid det sista sitter kådproppen. */
  grepp: P3[];
  /** Åt vilket håll hunden är vänd när den klättrar, och radien på stammen den håller om. */
  vinkel: number;
  famn?: number;
  /** Där den andra står och skäller för att tända varje grepp. */
  under: [x: number, z: number][];
  /** Bron som kådan blir, från strand till strand. */
  bro?: { fran: P3; till: P3; b: number };
  /** En ihålig stam: greppen lyser bara en stund, när någon skäller inne i den. */
  inne?: [x: number, z: number, r: number];
}
export class StamLage {
  /** upp: hoppet upp till första greppet. drar: i kådproppen. ner: på väg ner till marken. */
  fas: '' | 'upp' | 'sitter' | 'drar' | 'ner' = '';
  tid = 0;
  /** Greppet hunden sitter vid, och hur långt den har kommit mot nästa. */
  pa = 0;
  f = 0;
  /** Det högsta greppet den har suttit vid. Den som har glidit ner kan vägen och är snart där igen. */
  hogst = 0;
  /** Klättrar just nu, och sekunder kvar av ett tryck. */
  ror = false;
  tryck = 0;
  /** Så många grepp lyser, räknat nerifrån. */
  tanda = 1;
  /** Sekunder kvar som greppen i den ihåliga stammen lyser. */
  lyser = 0;
  /** Sekunder sedan proppen lossnade, eller -1. */
  flode = -1;
  klar = false;
  fran: P3 = [0, 0, 0];
  till: P3 = [0, 0, 0];
  readonly bitar: Kroppen[] = [];
  readonly broLangd: number;
  constructor(readonly s: Stam, bygg: Byggare) {
    const b = s.bro;
    this.broLangd = b ? langd(b.fran, b.till) : 0;
    this.klar = bygg.lost(s.id);
    if (this.klar) (this.tanda = s.grepp.length), (this.flode = 99);
    if (!b) return;
    const n = Math.ceil(this.broLangd / 0.8), vrid = Math.atan2(b.till[0] - b.fran[0], b.till[2] - b.fran[2]);
    for (let k = 0; k < n; k++) {
      const [x, y, z] = this.broPunkt((k + 0.5) / n), q = bygg.block({ x, topp: y, z, b: b.b, h: 0.5, d: this.broLangd / n + 0.1, typ: 'osynlig', vrid });
      q.form.setEnabled(this.klar);
      this.bitar.push(q);
    }
  }
  /** Bron hänger lite på mitten. f går från 0 till 1. */
  broPunkt(f: number): [number, number, number] {
    const { fran, till } = this.s.bro!, p = mellan(fran, till, f);
    return [p[0], p[1] - Math.sin(f * Math.PI) * 0.32, p[2]];
  }
  /** Lyser grepp nummer n? */
  lyst(n: number) {
    return n === 0 || (this.s.inne ? this.lyser > 0 : n < this.tanda);
  }
  /** Så långt ut har kådan runnit, från 0 till 1, och så långt den har stelnat. */
  get framme() {
    return klam(((this.flode - S.kada.ner) * S.kada.fart) / this.broLangd);
  }
  get stel() {
    return klam(((this.flode - S.kada.ner - S.kada.stelnar) * S.kada.fart) / this.broLangd);
  }
  plats(): [number, number, number] {
    const g = this.s.grepp;
    if (this.fas === 'upp' || this.fas === 'ner') {
      const tid = this.fas === 'upp' ? S.klattra.hopp : Math.max(0.5, langd(this.fran, this.till) / S.klattra.glid), f = klam(this.tid / tid), p = mellan(this.fran, this.till, this.fas === 'upp' ? mjukt(f) : f * f * (2 - f));
      return [p[0], p[1] + (this.fas === 'upp' ? Math.sin(f * Math.PI) * 0.35 : 0), p[2]];
    }
    return mellan(g[this.pa], g[Math.min(g.length - 1, this.pa + 1)], mjukt(this.f) * 0.5 + this.f * 0.5);
  }
}

// ---------- Sidospåren med guldbenen ----------
/** Vattenfallet syns inte i mörkret, men lyser en stund av ett skall. Drar någon i grenen över det delar sig vattnet. */
export interface Fall { x: number; z: number; b: number; djup: number; /** Numret på guldbenet där inne. */ ben: number; gren: { id: string; x: number; z: number } }
/** En svamp som är ihopfälld som ett paraply. När båda har studsat på den tillsammans slår den upp. */
export interface Paraply { x: number; z: number; r: number; topp: number }

// ---------- Eldflugorna ----------
/** En tom lyktblomma. Svärmen flyger in när hunden den följer är så här nära, och så här högt upp om det behövs. */
export interface Lykta { x: number; y: number; z: number; nara: number; over?: number }
/** Svärmar och lyktor som hör ihop. När alla lyktorna lyser samtidigt tror växterna att det är morgon, och porten öppnar sig. vem: bara den hunden når sin lykta, i samma ordning. */
export interface Lyktor { id: string; port: Block; svarmar: [x: number, z: number][]; lyktor: Lykta[]; vem?: ('skall' | 'klibb')[] }
export class SvarmLage {
  y = 1.5;
  vx = 0;
  vy = 0;
  vz = 0;
  /** Hunden den följer, eller -1. */
  foljer: -1 | H = -1;
  /** Lyktan den är i, eller -1, och sekunder kvar där. */
  lykta = -1;
  tid = 0;
  private still = 0;
  private vila = 0;
  /** Hundens spår. De flyger i det, så att de kommer ut genom samma öppning. */
  private spar: P3[] = [];
  constructor(public x: number, public z: number, readonly hem: readonly [number, number] = [x, z]) {}

  private folj(i: H, hand: Byggare['hand'], nr: number) {
    Object.assign(this, { foljer: i, still: 0, spar: [], lykta: -1 });
    hand('skog:foljer', this.x, this.y, this.z, i, nr);
  }
  steg(v: Varld, par: ParLage, hand: Byggare['hand'], nr: number) {
    const C = S.svarm, bort = (h: HundLage) => Math.hypot(h.x - this.x, h.z - this.z);
    this.vila -= DT;
    let mal: P3 = [this.hem[0], 1.5, this.hem[1]], max = C.hem, rakt = false;
    if (this.lykta >= 0) {
      const l = par.p.lyktor[this.lykta];
      (mal = [l.x, l.y, l.z]), (max = 9);
      if (!par.klar && (this.tid -= DT) <= 0) {
        // De tröttnar på att vänta. Är hunden kvar följer de den igen, annars flyger de hem.
        hand('skog:slocknar', mal[0], mal[1], mal[2], undefined, nr);
        const kvar = ([0, 1] as const).find((i) => bort(v.hundar[i]) < l.nara + 1.5 && !par.svarmar.some((q) => q.foljer === i));
        (this.lykta = -1), (this.vila = C.vila);
        if (kvar !== undefined) this.folj(kvar, hand, nr), (this.vila = C.vila);
      }
    } else if (this.foljer >= 0) {
      const i = this.foljer as H, h = v.hundar[i], topp = v.typer[i].kropp.hojd + 0.7, sist = this.spar.at(-1);
      if (!sist || Math.hypot(h.x - sist[0], h.z - sist[2]) > 0.5) this.spar.push([h.x, h.y + topp, h.z]);
      while (this.spar.length > 1 && Math.hypot(this.spar[0][0] - this.x, this.spar[0][2] - this.z) < 0.9) this.spar.shift();
      (rakt = this.spar.length > 1), (mal = rakt ? this.spar[0] : [h.x, h.y + topp, h.z]), (max = C.fart);
      this.still = fart(h) < 0.6 && bort(h) < 2.2 ? this.still + DT : 0;
      if (this.still > C.trottnar || h.bubbla > 0) (this.foljer = -1), (this.vila = C.vila);
      else par.p.lyktor.forEach((l, n) => {
        if (par.klar || this.lykta >= 0 || this.vila > 0 || par.svarmar.some((q) => q.lykta === n) || Math.hypot(h.x - l.x, h.z - l.z) > l.nara || h.y < (l.over ?? -9) || Math.hypot(this.x - l.x, this.z - l.z) > C.dras) return;
        (this.lykta = n), (this.tid = C.lykta), (this.foljer = -1);
        hand('skog:lykta', l.x, l.y, l.z, undefined, n);
      });
    } else if (this.vila <= 0) {
      const nara = ([0, 1] as const).filter((i) => !v.hundar[i].bubbla && fart(v.hundar[i]) > 1.2 && bort(v.hundar[i]) < C.nara && !par.svarmar.some((q) => q.foljer === i)).sort((a, b) => bort(v.hundar[a]) - bort(v.hundar[b]));
      if (nara.length) this.folj(nara[0], hand, nr);
    }
    const dx = mal[0] - this.x, dy = mal[1] - this.y, dz = mal[2] - this.z, d = Math.hypot(dx, dy, dz) || 1, vill = (rakt ? max : Math.min(max, d * 4.5)) / d, tar = Math.min(1, DT * 7);
    this.vx += (dx * vill - this.vx) * tar;
    this.vy += (dy * vill - this.vy) * tar;
    this.vz += (dz * vill - this.vz) * tar;
    this.x += this.vx * DT;
    this.y += this.vy * DT;
    this.z += this.vz * DT;
  }
}
export class ParLage {
  readonly svarmar: SvarmLage[];
  /** Så långt porten har öppnat sig, från 0 till 1. */
  oppen: number;
  klar: boolean;
  private form: Kroppen;
  constructor(readonly p: Lyktor, bygg: Byggare) {
    this.klar = bygg.lost(p.id);
    this.oppen = +this.klar;
    this.svarmar = p.svarmar.map(([x, z], n) => {
      const q = new SvarmLage(x, z);
      if (this.klar) Object.assign(q, { lykta: n, x: p.lyktor[n].x, y: p.lyktor[n].y, z: p.lyktor[n].z });
      return q;
    });
    this.form = bygg.block(p.port);
    this.form.form.setEnabled(!this.klar);
  }
  steg(v: Varld, aktiv: boolean, bygg: Byggare) {
    // Eldflugorna längre fram sover tills porten före är öppen.
    if (aktiv || this.klar) this.svarmar.forEach((q, n) => q.steg(v, this, bygg.hand, n));
    if (!this.klar && this.p.lyktor.every((_, n) => this.svarmar.some((q) => q.lykta === n))) {
      this.klar = true;
      bygg.framsteg();
      bygg.hand('skog:port', this.p.port.x, 1.5, this.p.port.z, undefined, n0(this.p.id));
    }
    if (!this.klar || this.oppen >= 1) return;
    this.oppen = Math.min(1, this.oppen + DT / S.port);
    this.form.form.setEnabled(this.oppen < 0.6);
  }
}
const n0 = (id: string) => Number(id.replace(/\D/g, '')) || 0;

// ---------- Ugglan ----------
/** Ugglan sover mitt i vägen. Framför henne ligger grenen som hon lyfter hundarna med. */
export interface Uggla {
  x: number;
  z: number;
  r: number;
  /** Härifrån måste hundarna smyga. */
  zon: number;
  /** Märkena i marken, i turordning. De två sista är platserna på grenen. */
  spar: [x: number, z: number, vem: 'skall' | 'klibb'][];
  gren: [x: number, z: number];
  /** Flygturen: sekunder och var grenen är då. */
  flyg: [t: number, x: number, y: number, z: number][];
}
/** Så högt ligger grenens ovansida, och så lång är linan den hänger i under flygturen. */
export const GREN = { topp: 0.3, plats: 1.3, lina: 3.8 } as const;
export class UgglaLage {
  lage: 'sover' | 'tittar' | 'vaknar' | 'flyger' | 'hemma' = 'sover';
  t = 0;
  /** Hur nära hon är att titta upp, från 0 till 1. */
  oro = 0;
  /** Märket som står på tur. */
  tur = 0;
  /** Grenens mitt, på marken eller i luften. */
  x: number;
  y = 0;
  z: number;
  /** Gungans vinklar, åt sidan och framåt, och hur fort de ändras. */
  gung = { a: 0, b: 0, va: 0, vb: 0 };
  /** Det förra märket för var och en, och platsen dit den får backa när hon tittar upp. */
  trygg: [[number, number], [number, number]];
  bak: [[number, number], [number, number]];
  constructor(readonly u: Uggla) {
    [this.x, this.z] = u.gren;
    this.trygg = this.bak = [[-2, u.zon + 1], [2, u.zon + 1]];
  }
  /** Platsen på grenen, medan den hänger och gungar. sida är -1 eller 1. */
  plats(sida: number): [number, number, number] {
    const { a, b } = this.gung, L = GREN.lina, s = sida * GREN.plats;
    return [this.x + Math.sin(a) * L + Math.cos(a) * s, this.y + GREN.topp + L * (1 - Math.cos(a) * Math.cos(b)) + Math.sin(a) * s, this.z + Math.sin(b) * L];
  }
}
/** Mjuk väg genom nyckellägen med egna tider. */
export function langsVagen(n: readonly (readonly [number, number, number, number])[], t: number): [number, number, number] {
  let k = 0;
  while (k < n.length - 2 && n[k + 1][0] <= t) k++;
  const a = n[k], b = n[k + 1], fore = n[k - 1] ?? a, efter = n[k + 2] ?? b, d = b[0] - a[0], f = klam((t - a[0]) / d), f2 = f * f, f3 = f2 * f;
  return [1, 2, 3].map((q) => {
    const m0 = fore === a ? 0 : ((b[q] - fore[q]) / (b[0] - fore[0])) * d, m1 = efter === b ? 0 : ((efter[q] - a[q]) / (efter[0] - a[0])) * d;
    return (2 * f3 - 3 * f2 + 1) * a[q] + (f3 - 2 * f2 + f) * m0 + (3 * f2 - 2 * f3) * b[q] + (f3 - f2) * m1;
  }) as [number, number, number];
}

// ---------- Hyss ----------
/** En svamp som låter när någon landar på den. ton är hur många steg upp i skalan. */
export interface Ton { x: number; z: number; r: number; ton: number }
/** Igelkotten rullar ihop sig av ett skall och kommer fram på andra sidan stigen. */
export interface Igelkott { fran: [x: number, z: number]; till: [x: number, z: number] }

export interface Skog {
  stigar: Stig[];
  lian: Lian;
  stammar: Stam[];
  fall: Fall;
  paraply: Paraply;
  par: Lyktor[];
  uggla: Uggla;
  lov: [x: number, z: number, r: number][];
  /** Röksvampar: en vit puff av lysande damm när någon springer på dem. */
  puffar: [x: number, z: number, r: number][];
  igelkott: Igelkott;
  toner: Ton[];
  /** Runda saker som datorns hund går runt: x, z och radie. */
  runt: [x: number, z: number, r: number][];
  /** Det som står på marken och är i vägen: x, z, radie och höjd. */
  foremal: [x: number, z: number, r: number, topp: number][];
  /** Lyktorna den stora bär, och den första mörka biten av skogen. */
  lyktor: Lyktdata[];
  natt: Nattgang;
}

export class Skogen implements Tillagg {
  readonly stigar: StigLage[];
  readonly lian: LianLage;
  readonly stammar: StamLage[];
  readonly par: ParLage[];
  readonly uggla: UgglaLage;
  /** Mörkret och ljusen, och den första mörka biten. */
  readonly ljuset: Ljuset;
  readonly natt: NattgangLage;
  /** Det som alltid står på samma plats, sett uppifrån. */
  private readonly fast: Sten[];
  private rullat = false;
  /** Så många svampar i pälsen lyser. De somnar en efter en när hon går in i det första mörkret. */
  palsen = 0;
  private palstid = 0;
  /** Sekunder kvar av rullningen i bädden. */
  rullar = 0;
  /** Vattenfallet: sekunder kvar som det syns, och hur mycket vattnet har delat sig. */
  readonly fall = { syns: 0, oppen: 0 };
  /** Paraplysvampen: så många gånger båda har studsat ihop, och hur mycket den har slagit upp. */
  readonly paraply = { tryck: 0, oppen: 0, studs: [-9, -9] as [number, number] };
  /** Sekunder sedan någon senast landade på varje ton, och sedan två landade ihop. */
  readonly toner: number[];
  ackord = 99;
  /** Sekunder sedan varje röksvamp puffade. */
  readonly puffar: number[];
  /** Igelkotten: var den är mellan sina två platser, och sekunder kvar som den är ihoprullad. */
  readonly igelkott = { f: 0, mot: 0, boll: 0 };
  private readonly sk: H;
  private readonly kl: H;
  /** Ovansidan på svampen som lyfter hunden just nu. */
  private lyft: [number | null, number | null] = [null, null];
  private tonNu: [number, number] = [-1, -1];
  /** Svamparna som ligger under vattnet när de sover. */
  readonly iMossen: HattLage[];
  /** Den av dem som var och en stod på senast, eller null på land. Dit bärs den som ramlar i. */
  private senast: [HattLage | null, HattLage | null] = [null, null];
  /** I en bubbla, eller på väg ner ur den. */
  private faller: [boolean, boolean] = [false, false];
  private fallForm: Kroppen;
  private paraplyForm: Kroppen;
  private grenForm: [Kroppen, Kroppen];
  private uggleForm: Kroppen;

  constructor(readonly d: Skog, private v: Varld, private bygg: Byggare) {
    this.sk = v.med('skall');
    this.kl = v.med('klibb');
    this.stigar = d.stigar.map((s) => new StigLage(s, bygg));
    this.iMossen = this.stigar.flatMap((q) => q.hattar.filter((k) => k.iVatten));
    this.lian = new LianLage(d.lian, d.stigar[d.lian.stig].hattar[d.lian.hatt], bygg);
    this.stammar = d.stammar.map((s) => new StamLage(s, bygg));
    this.par = d.par.map((p) => new ParLage(p, bygg));
    this.uggla = new UgglaLage(d.uggla);
    this.fast = [...v.bana.block.filter((b) => b.typ !== 'mark' && b.topp > 0.35 && b.topp - b.h < 1), ...v.bana.runda, ...d.foremal.filter((q) => q[3] > 0.3).map(([x, z, r]) => ({ x, z, r }))];
    const porten = () => this.par[1].oppen >= 0.6;
    this.ljuset = new Ljuset(v, bygg, d.lyktor, [{ id: 'morkret', fran: d.natt.fran, till: d.natt.till, nu: () => !this.natt.klar }], this.kl);
    this.natt = new NattgangLage(d.natt, v, bygg, this.ljuset, new Vagnat(-13, 13, d.natt.fran + 8, d.natt.till, () => [...this.nara(-249, 17), ...(this.natt.oppen < 0.55 ? [d.natt.port] : [])], () => `${this.natt.oppen < 0.55}`), this.sk, this.kl, porten);
    this.ljuset.hinder = (z) => this.nara(z, 4);
    this.ljuset.vagen = (x, z, mal) => this.natt.nat.inne(x, z) ? this.natt.nat.nasta(x, z, mal) : mal;
    this.ljuset.krokFri = (q, k) => q === this.natt.lykta && k === this.natt.krok && this.natt.vaken;
    this.ljus = bygg.lost('stigen');
    if (bygg.lost('morkret')) this.palsen = 0;
    this.puffar = d.puffar.map(() => 99);
    this.toner = d.toner.map(() => 99);
    d.toner.forEach((q) => bygg.rund(q.x, 0.45, q.z, q.r, 0.6, true));
    d.foremal.forEach(([x, z, r, topp]) => bygg.rund(x, topp, z, r, topp + 0.2, true));
    this.fallForm = bygg.block({ x: d.fall.x, topp: 3.2, z: d.fall.z, b: d.fall.b, h: 3.4, d: 0.5, typ: 'osynlig' });
    this.paraplyForm = bygg.rund(d.paraply.x, d.paraply.topp, d.paraply.z, d.paraply.r, d.paraply.topp + 0.2, true);
    this.uggleForm = bygg.rund(d.uggla.x, 5, d.uggla.z, d.uggla.r, 5, true);
    const slut = d.uggla.flyg.at(-1)!;
    this.grenForm = [d.uggla.gren, [slut[1], slut[3]] as const].map(([x, z], n) => { const q = bygg.block({ x, topp: GREN.topp, z, b: 4.6, h: 0.4, d: 0.7, typ: 'osynlig' }); q.form.setEnabled(!n); return q; }) as [Kroppen, Kroppen];
    // I en sparning efter ravinen har hon redan flugit hem.
    if (bygg.lost('ugglan')) this.landar(99);
  }

  /** Väntar den här lyktan på att någon ska bära den vidare? Då har den en ring. */
  behover(q: LyktLage) {
    return q === this.natt.lykta && !this.natt.klar && !this.natt.hanger;
  }
  /** Det som står nära ett z, sett uppifrån. */
  nara(z: number, inom: number) {
    return this.fast.filter((q) => Math.abs(q.z - z) < inom + (q.r ?? q.d! / 2));
  }
  /** Den mörka biten är framme nu: porten är öppen och de är inte över bäcken än. */
  vag(i: H, mal: { x: number; z: number }): Mal | null {
    const h = this.v.hundar[i], nat = [this.natt.nat].find((q) => q.inne(h.x, h.z) && q.inne(mal.x, mal.z)), p = nat?.nasta(h.x, h.z, [mal.x, mal.z]);
    return p && (p[0] !== mal.x || p[1] !== mal.z) ? { x: p[0], z: p[1], nara: 0.1 } : null;
  }

  stam(id: string) {
    return this.stammar.find((q) => q.s.id === id)!;
  }
  losta() {
    return [...(this.lian.klar ? [this.d.lian.id] : []), ...(this.ljus ? ['stigen'] : []), ...this.stammar.filter((q) => q.s.bro && q.flode >= 0).map((q) => q.s.id), ...this.par.filter((q) => q.klar).map((q) => q.p.id), ...(this.natt.klar ? ['morkret'] : []), ...(this.uggla.lage === 'hemma' ? ['ugglan'] : [])];
  }
  grepp() {
    return [this.d.fall.gren];
  }
  runt(): [number, number, number][] {
    const { paraply: p, uggla: u, runt, foremal } = this.d, [a, b] = this.v.hundar;
    // Bara det som ligger nära, och som är för högt för att kliva över.
    const nara = foremal.filter(([, z, , topp]) => topp > 0.3 && Math.min(Math.abs(z - a.z), Math.abs(z - b.z)) < 14).map(([x, z, r]): [number, number, number] => [x, z, r]);
    return [...runt, ...nara, ...(this.paraply.oppen < 0.5 ? [[p.x, p.z, p.r] as [number, number, number]] : []), ...(this.uggla.lage === 'hemma' ? [] : [[u.x, u.z, u.r] as [number, number, number]])];
  }

  // ---------- Hundarna ----------
  handling(h: HundLage, i: H): Extract<Handling, { typ: 'egen' }> | null {
    if (i !== this.kl) return null;
    if (this.ljuset.vid(h, i)) return { typ: 'egen', id: 'lykta' };
    const badd = this.stigar.find((q) => q.s.badd && q.kvar > 0 && Math.hypot(q.s.badd[0] - h.x, q.s.badd[1] - h.z) < q.s.badd[2] + 0.4);
    if (badd && !this.ljus) return { typ: 'egen', id: 'badd' };
    if (this.narLianen(h)) return { typ: 'egen', id: this.d.lian.id };
    const stam = this.vidStam(h);
    return stam ? { typ: 'egen', id: stam.s.id } : null;
  }
  /** Uppe på svampen, precis under lianen. */
  narLianen(h: HundLage) {
    const { l, h: q, klar, tid } = this.lian;
    return !klar && tid < 0 && h.y > this.stigar[l.stig].hattar[l.hatt].h.topp * 0.7 && Math.hypot(h.x - q.x, h.z - q.z) < q.r + 0.2;
  }
  private vidStam(h: HundLage) {
    return this.stammar.find((q) => !q.fas && !(q.s.bro && q.flode >= 0) && h.y < 0.6 && Math.hypot(q.s.fot[0] - h.x, q.s.fot[1] - h.z) < 1.5);
  }
  gor(h: HundLage, i: H, id: string) {
    if (id === 'lykta') {
      const q = this.ljuset.vid(h, i);
      return void (q && q.lage !== 'bars' && this.ljuset.ta(q, i));
    }
    if (id === 'badd') {
      this.rullar = INST.handling.rullTid;
      h.antalRull++;
      return this.bygg.hand('skog:rullar', h.x, h.y, h.z, i);
    }
    if (id === this.d.lian.id) {
      Object.assign(this.lian, { tid: 0, fran: [h.x, h.y, h.z] });
      return this.bygg.hand('skog:lianen', h.x, h.y + 1, h.z, i);
    }
    const q = this.stam(id);
    Object.assign(q, { fas: 'upp', tid: 0, pa: 0, f: 0, tryck: 0, fran: [h.x, h.y, h.z], till: q.s.grepp[0] });
    this.bygg.hand('skog:hoppar', h.x, h.y, h.z, i);
  }

  spaken(h: HundLage, i: H, s: Styrning) {
    return this.ljuset.spaken(h, i, s);
  }
  styr(h: HundLage, i: H, s: Styrning): boolean {
    const u = this.uggla;
    h.smyg = 0;
    if (u.lage === 'vaknar' || u.lage === 'flyger') return this.aker(h, i);
    if (h.bubbla > 0) return this.bars(h, i);
    // Den som släpps ur bubblan landar först och går sedan. Med spaken framåt far den annars rakt ut i vattnet igen, om och om igen.
    if (h.paMarken) this.faller[i] = false;
    if (this.faller[i]) s.x = s.z = 0;
    if (i === this.kl) {
      if (this.rullar > 0) {
        const fore = this.rullar;
        this.rullar -= DT;
        h.vx = h.vz = 0;
        // Halvvägs, när ryggen är full av svampar, tänds de.
        if (fore > 0.75 && this.rullar <= 0.75) (this.ljus = true), this.bygg.framsteg(), this.bygg.hand('skog:ljus', h.x, h.y + 1, h.z, i);
        return true;
      }
      if (this.lian.tid >= 0 && !this.lian.klar) return this.hanger(h, i);
      const stam = this.stammar.find((q) => q.fas);
      if (stam) return this.klattrar(h, i, stam, s);
    }
    const upp = this.lyft[i];
    this.lyft[i] = null;
    if (upp !== null && !h.bubbla && h.vy <= 0) {
      Object.assign(h, { x: h.x + h.vx * DT, y: upp, z: h.z + h.vz * DT, vy: 0, paMarken: true });
      return true;
    }
    if (!this.smyger(h)) return false;
    if (u.lage === 'tittar') return this.backar(h, i);
    h.smyg = 1;
    // Att smyga går långsamt, och ingen hoppar.
    s.x *= S.uggla.smyger;
    s.z *= S.uggla.smyger;
    s.hopp = 0;
    return false;
  }

  /** Den klibbiga hunden har rullat sig i bädden och har svampar i pälsen. */
  get ljus() {
    return this.rullat;
  }
  set ljus(v: boolean) {
    this.rullat = v;
    this.palsen = v ? S.pals.antal : 0;
  }
  /** Lyser svamparna i pälsen just nu? Den som ramlar i från stigen lyser genom bubblan, så att vännen inte också sjunker. */
  get lyser() {
    return this.palsen > 0 && (!this.v.hundar[this.kl].bubbla || !!this.senast[this.kl]);
  }
  private belyst(k: HattLage) {
    if (!this.lyser) return false;
    const h = this.v.hundar[this.kl], van = this.v.hundar[this.sk], d = bort(h, k.h.x, k.h.z);
    if (d < S.ljus) return true;
    // Allt mellan dem är vaket, så länge vännen inte är för långt efter.
    const isar = bort(h, van.x, van.z), hans = bort(van, k.h.x, k.h.z);
    return isar < S.foljer && (hans < 2.4 || d + hans < isar + 2.6);
  }
  /** Den som ramlar i mossen bärs till svampen den stod på senast, så länge ljuset håller någon vaken där. Annars får den börja om från stranden, som vanligt. */
  private bars(h: HundLage, i: H) {
    // Den som hämtas till vännen ska inte tillbaka till svampen.
    if (!this.faller[i] && h.y > -1.5) this.senast[i] = null;
    this.faller[i] = true;
    const sist = this.senast[i]?.h, van = this.v.hundar[i ? 0 : 1];
    if (!sist) return false;
    const dit = (q: HattLage) => bort(q.h, sist.x, sist.z), k = this.iMossen.filter((q) => q.niva > 0.9 && this.belyst(q) && dit(q) < S.bars).sort((a, b) => dit(a) - dit(b))[0];
    if (!k) return false;
    // Står vännen på den stannar bubblan på andra sidan, så att båda får plats.
    const vx = k.h.x - van.x, vz = k.h.z - van.z, l = Math.hypot(vx, vz), ut = l < k.h.r ? 0.5 : 0, x = k.h.x + (l > 0.05 ? vx / l : 1) * ut, z = k.h.z + (l > 0.05 ? vz / l : 0) * ut, f = Math.min(1, DT * 4);
    Object.assign(h, { x: h.x + (x - h.x) * f, y: h.y + (k.y + 1.1 - h.y) * f, z: h.z + (z - h.z) * f, bubbla: h.bubbla - DT });
    if (Math.hypot(h.x - x, h.z - z) < 0.6 && (h.bubbla <= 0 || (!van.bubbla && Math.hypot(van.x - h.x, van.z - h.z) < B.nudda && B.spricker - h.bubbla > 0.8))) (h.bubbla = 0), this.bygg.hand('bubbla', h.x, h.y, h.z, i);
    else h.bubbla = Math.max(DT, h.bubbla);
    return true;
  }

  formaga(h: HundLage, i: H, vad: 'skall' | 'klibb') {
    if (vad !== 'skall') return;
    this.ljuset.skall(h);
    this.natt.skall(h, i);
    const nara = (x: number, z: number, r = F.radie) => Math.hypot(x - h.x, z - h.z) < r, { fall, igelkott: g } = this.d;
    this.stigar.forEach((q, n) => {
      if (!q.s.klocka || !nara(...q.s.klocka)) return;
      q.kvar = S.vaken;
      q.hattar.forEach((k) => k.vack());
      this.bygg.framsteg();
      this.bygg.hand('skog:vaknar', q.s.klocka[0], 1.2, q.s.klocka[1], i, n);
    });
    for (const q of this.stammar) {
      if (q.s.inne) {
        const [x, z, r] = q.s.inne;
        if (nara(x, z, r)) (q.lyser = S.vaken), this.bygg.hand('skog:ihalig', x, 2, z, i);
        continue;
      }
      // Ljudet når nästa mörka grepp om hunden står nedanför det.
      const p = q.s.grepp[q.tanda];
      if (!p || langd(p, [h.x, h.y + 0.5, h.z]) > F.radie) continue;
      this.bygg.framsteg();
      this.bygg.hand('skog:grepp', p[0], p[1] + 0.8, p[2], i, q.tanda++);
    }
    if (nara(fall.x, fall.z)) (this.fall.syns = S.fall), this.bygg.hand('skog:fall', fall.x, 1.5, fall.z, i);
    const [gx, gz] = this.igelkotten();
    if (nara(gx, gz) && this.igelkott.boll <= 0) (this.igelkott.mot = this.igelkott.mot ? 0 : 1), (this.igelkott.boll = Math.hypot(g.till[0] - g.fran[0], g.till[1] - g.fran[1]) / 2.4 + 0.9), this.bygg.hand('skog:igelkott', gx, 0.3, gz, i);
    if (this.uggla.lage !== 'sover' || !this.smyger(h)) return;
    if (this.redoAttVacka()) return this.vacker(i);
    // Ett skall för tidigt får henne bara att rycka till. Rör sig båda samtidigt tittar hon upp av det.
    this.uggla.oro += S.uggla.skall;
    if (this.uggla.oro >= 1) this.tittaUpp();
  }
  /** Var igelkotten är just nu. */
  igelkotten(): [number, number] {
    const { fran, till } = this.d.igelkott, f = mjukt(this.igelkott.f);
    return [fran[0] + (till[0] - fran[0]) * f, fran[1] + (till[1] - fran[1]) * f];
  }

  /** Vad datorns hund trycker på medan den sitter på stammen: håller i så länge det finns ett ljus att klättra mot. Den hittar också ut ur grottan, och genom mörkret. */
  kompis(i: H, s: Styrning, ledare = false) {
    const natt = this.natt.kompis(i, s, ledare);
    if (natt) return natt;
    const h = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1], { fall } = this.d, ut = (x: number, z: number) => { const l = Math.hypot(x - h.x, z - h.z) || 1; return { ...s, x: (x - h.x) / l, z: (z - h.z) / l }; };
    if (!h.ombord && Math.abs(h.x - fall.x) < fall.b / 2 + 0.3 && h.z < fall.z + 0.6 && h.z > fall.z - fall.djup - 1 && (this.v.ben.has(fall.ben) || !this.fall.syns)) return ut(fall.x, fall.z + 2);
    if (this.uggla.lage === 'vaknar' || this.uggla.lage === 'flyger') return { ...s, x: Math.sin(this.uggla.t * 2) * 0.5 };
    if (i !== this.kl) return null;
    if (this.rullar > 0 || (this.lian.tid >= 0 && !this.lian.klar)) return s;
    const q = this.stammar.find((k) => k.fas), inne = q?.s.inne;
    // Uppe i den ihåliga boken räcker det att ha varit där, och har spelaren gått sin väg hoppar den ner och följer efter.
    return q ? { ...s, hallerFormaga: true, hopp: inne && q.fas === 'sitter' && (q.pa === q.s.grepp.length - 1 || Math.hypot(van.x - inne[0], van.z - inne[1]) > 7) && q.tid > 0.5 ? 1 : 0 } : null;
  }

  // ---------- Att hänga i svansen ----------
  /** Upp med rumpan, hänga upp och ner och gunga medan porten går upp, och sist en kullerbytta ner på tassarna. */
  private hanger(h: HundLage, i: H) {
    const q = this.lian, { x, z } = q.h, { upp, drar, ner } = LIAN, t = q.tid - upp - drar, a = mjukt(q.tid / upp), b = klam(t / ner), gung = Math.sin((q.tid - upp) * 5.2) * 0.3 * klam((q.tid - upp) * 3) * Math.exp(-Math.max(0, q.tid - upp) * 0.7);
    // Mitten av kroppen hänger under lianens ände, och nosen stannar strax ovanför svampen.
    const under = q.y - 1.85, land = [x - 1.9, 0, z + 0.9];
    Object.assign(h, {
      x: b > 0 ? x + (land[0] - x) * b : q.fran[0] + (x + gung - q.fran[0]) * a, y: b > 0 ? under * (1 - b * b) + Math.sin(b * Math.PI) * 0.35 : q.fran[1] + (under - q.fran[1]) * a, z: b > 0 ? z + (land[2] - z) * b : q.fran[2] + (z - q.fran[2]) * a,
      vx: 0, vy: 0, vz: 0, paMarken: false, ombord: b < 1 ? 'lianen' : '', fast: t < 0 && q.tid > upp * 0.5 ? 'lianen' : '', snurr: b > 0 ? 1.25 + (Math.PI * 2 - 1.25) * b : 1.25 * a, knuffar: false,
    });
    vridTill(h, -0.5, 0.12);
    if (b < 1) return true;
    Object.assign(h, { y: 0, snurr: 0, paMarken: true });
    q.klar = true;
    this.bygg.framsteg();
    this.bygg.hand('duns', h.x, 0, h.z, i);
    return true;
  }

  // ---------- Att klättra ----------
  private klattrar(h: HundLage, i: H, q: StamLage, s: Styrning) {
    const sist = q.s.grepp.length - 1, K = S.klattra;
    q.tid += DT;
    q.ror = false;
    // Med ett tryck i taget kommer den också upp, fast i små bitar.
    if (s.formaga > 0) q.tryck = K.tryck;
    q.tryck -= DT;
    const vill = s.hallerFormaga || q.tryck > 0;
    if (q.fas === 'upp') {
      if (q.tid >= K.hopp) (q.fas = 'sitter'), (q.tid = 0), this.bygg.hand('skog:fast', ...q.s.grepp[0], i);
    } else if (q.fas === 'sitter') {
      if (vill && q.pa < sist && (q.f > 0 || q.lyst(q.pa + 1))) {
        q.ror = true;
        q.f += (DT * K.fart * (q.pa < q.hogst ? K.igen : 1)) / langd(q.s.grepp[q.pa], q.s.grepp[q.pa + 1]);
        if (q.f >= 1) {
          Object.assign(q, { f: 0, pa: q.pa + 1, hogst: Math.max(q.hogst, q.pa + 1), tid: 0 });
          this.bygg.framsteg();
          this.bygg.hand('skog:fast', ...q.s.grepp[q.pa], i);
          if (q.pa === sist && q.s.bro) q.fas = 'drar';
        }
      }
      if (s.hopp > 0) this.nerFran(q, q.s.fot);
    } else if (q.fas === 'drar' && q.tid >= K.drar) {
      q.flode = 0;
      this.bygg.framsteg();
      this.bygg.hand('skog:propp', ...q.s.grepp[sist], i);
      this.nerFran(q, q.s.ned);
    } else if (q.fas === 'ner' && q.tid >= Math.max(0.5, langd(q.fran, q.till) / K.glid)) {
      Object.assign(h, { x: q.till[0], y: q.till[1], z: q.till[2], vx: 0, vz: 0, snurr: 0, paMarken: true });
      q.fas = '';
      this.bygg.hand('duns', h.x, h.y, h.z, i);
      return true;
    }
    const [x, y, z] = q.plats(), rest = q.fas === 'upp' ? klam(q.tid / K.hopp) : q.fas === 'ner' ? 1 - mjukt((q.tid * K.glid) / Math.max(2, langd(q.fran, q.till)) - 0.3) : 1;
    // Magen är mot barken och nosen uppåt. Benen sköter bilden, i `klatter.ts`.
    Object.assign(h, { x, y, z, vx: 0, vz: 0, vy: 0, paMarken: true, knuffar: false, snurr: 0, klattrar: rest, famn: q.s.famn });
    vridTill(h, q.s.vinkel);
    return true;
  }
  private nerFran(q: StamLage, [x, z]: readonly [number, number]) {
    Object.assign(q, { fran: q.plats(), till: [x, 0, z], fas: 'ner', tid: 0, ror: false });
  }

  // ---------- Ugglan ----------
  /** Inne i ugglans glänta, så länge hon sover. */
  smyger(h: HundLage) {
    const { lage, u } = this.uggla;
    return (lage === 'sover' || lage === 'tittar') && h.z < u.zon && h.z > u.z - 4;
  }
  redoAttVacka() {
    const { tur, u } = this.uggla;
    return tur >= u.spar.length && [this.sk, this.kl].every((i, n) => { const [x, z] = u.spar.at(n - 2)!, h = this.v.hundar[i]; return Math.hypot(h.x - x, h.z - z) < 1.5; });
  }
  private tittaUpp() {
    const u = this.uggla;
    const bak = u.trygg.map(([x, z], i) => { const h = this.v.hundar[i], f = Math.min(1, S.uggla.hogst / (Math.hypot(x - h.x, z - h.z) || 1)); return [h.x + (x - h.x) * f, h.z + (z - h.z) * f]; });
    Object.assign(u, { lage: 'tittar', t: 0, oro: 1, bak });
    this.bygg.hand('skog:tittar', u.u.x, 5, u.u.z);
  }
  private vacker(i: H) {
    const u = this.uggla;
    Object.assign(u, { lage: 'vaknar', t: 0, oro: 0 });
    this.uggleForm.form.setEnabled(false);
    this.bygg.framsteg();
    this.bygg.hand('skog:vacker', u.u.x, 5, u.u.z, i);
  }
  /** Tassar baklänges några steg mot det förra märket, med blicken på ugglan. */
  private backar(h: HundLage, i: H) {
    const u = this.uggla, [x, z] = u.bak[i], dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz), f = u.t > 0.45 && d > 0.15 ? Math.min(S.uggla.backar, d / DT) / d : 0;
    vridTill(h, Math.atan2(u.u.x - h.x, u.u.z - h.z));
    const m = this.bygg.glid(i, dx * f * DT, 0, dz * f * DT);
    Object.assign(h, { x: h.x + m.x, y: h.y + m.y, z: h.z + m.z, vx: dx * f, vz: dz * f, vy: 0, paMarken: true, smyg: 0.6 });
    return true;
  }
  /** Hundarna står på grenen: först medan hon vaknar, och sedan i luften. */
  private aker(h: HundLage, i: H) {
    const u = this.uggla, [x, y, z] = u.plats(i === this.sk ? -1 : 1), f = u.lage === 'vaknar' ? klam(u.t / 0.6) * 0.25 : 1;
    vridTill(h, Math.PI, 0.1);
    Object.assign(h, { x: h.x + (x - h.x) * f, y: h.y + (y - h.y) * f, z: h.z + (z - h.z) * f, vx: 0, vy: 0, vz: 0, paMarken: true, fast: '', knuffar: false, bubbla: 0, snurr: 0, ombord: 'ugglan' });
    return true;
  }
  private landar(t = 0) {
    const u = this.uggla, [, x, , z] = u.u.flyg.at(-1)!;
    Object.assign(u, { lage: 'hemma', t, x, y: 0, z, gung: { a: 0, b: 0, va: 0, vb: 0 } });
    this.uggleForm.form.setEnabled(false);
    this.grenForm[0].form.setEnabled(false);
    this.grenForm[1].form.setEnabled(true);
  }
  private ugglan(styr: readonly [Styrning, Styrning]) {
    const u = this.uggla, { spar, flyg } = u.u, { hundar } = this.v;
    u.t += DT;
    if (u.lage === 'tittar' && u.t > S.uggla.tittar) Object.assign(u, { lage: 'sover', t: 0, oro: 0 });
    if (u.lage === 'sover') {
      const ror = hundar.every((h) => this.smyger(h) && fart(h) > S.uggla.ror && !h.bubbla);
      u.oro = klam(u.oro + (ror ? DT / S.uggla.retad : -DT / S.uggla.lugnar));
      if (u.oro >= 1) return this.tittaUpp();
      while (u.tur < spar.length) {
        const [x, z, vem] = spar[u.tur], i = this.v.med(vem), h = hundar[i];
        // Den som redan är förbi sitt märke behöver inte gå tillbaka.
        if (h.bubbla || !(Math.hypot(h.x - x, h.z - z) < 0.75 || (h.z < z - 0.3 && u.tur < spar.length - 2))) break;
        u.trygg[i] = [x, z];
        this.bygg.framsteg();
        this.bygg.hand('skog:tass', x, 0.1, z, i, u.tur++);
      }
    } else if (u.lage === 'vaknar' && u.t > S.uggla.vaknar) {
      Object.assign(u, { lage: 'flyger', t: 0 });
      this.grenForm[0].form.setEnabled(false);
      this.bygg.hand('skog:lyfter', u.x, 1, u.z);
    } else if (u.lage === 'flyger') {
      const fore = [u.x, u.y, u.z], g = u.gung;
      [u.x, u.y, u.z] = langsVagen(flyg, u.t);
      // Gungan svänger åt det håll båda lutar sig, och släpar efter när hon svänger.
      const iLuften = mjukt(u.y / 2.5), dra = (styr[0].x + styr[1].x) * S.uggla.gunga * iLuften, fram = (styr[0].z + styr[1].z) * S.uggla.gunga * iLuften;
      g.va += (-4.4 * g.a - 0.5 * g.va + dra) * DT;
      g.vb += (-4.4 * g.b - 0.8 * g.vb + fram * 0.7 - (fore[2] - u.z > 0.05 ? -0.5 : 0) * iLuften) * DT;
      g.a = klam(g.a + g.va * DT, -0.62, 0.62) * (iLuften < 1 ? 0.98 : 1);
      g.b = klam(g.b + g.vb * DT, -0.5, 0.5) * (iLuften < 1 ? 0.96 : 1);
      // Allt godis på vägen följer med.
      this.v.bana.godis.forEach((q, n) => {
        if (this.v.godis.has(n) || Math.hypot(q.x - u.x, q.y - u.y - 1, q.z - u.z) > 2.9) return;
        this.v.godis.add(n);
        this.bygg.hand('godis', q.x, q.y, q.z);
      });
      if (u.t < flyg.at(-1)![0]) return;
      this.landar();
      hundar.forEach((h, i) => Object.assign(h, { ombord: '', y: GREN.topp, x: u.x + (i === this.sk ? -1 : 1) * GREN.plats, z: u.z }));
      this.bygg.framsteg();
      this.bygg.hand('skog:landat', u.x, 0.2, u.z);
    }
  }

  // ---------- Varje steg ----------
  steg(styr: readonly [Styrning, Styrning]) {
    const { hundar, typer } = this.v;
    for (const q of this.stigar) {
      q.kvar = Math.max(0, q.kvar - DT);
      for (const k of q.hattar) {
        const fore = k.y;
        k.steg(this.belyst(k));
        if (k.y <= fore || k.iVatten) continue;
        // En svamp som reser sig lyfter den som står på den.
        hundar.forEach((h, i) => { if (Math.hypot(h.x - k.h.x, h.z - k.h.z) < k.h.r + typer[i].kropp.radie * 0.7 && h.y > fore - 0.4 && h.y < k.y + 0.02) this.lyft[i] = k.y; });
      }
    }
    hundar.forEach((h, i) => {
      if (h.bubbla > 0 || !h.paMarken) return;
      const pa = this.iMossen.find((k) => Math.hypot(h.x - k.h.x, h.z - k.h.z) < k.h.r + 0.3 && Math.abs(h.y - k.y) < 0.2);
      if (pa || Math.abs(h.y) < 0.03) this.senast[i] = pa ?? null;
    });
    this.somnar();
    this.lianens();
    for (const q of this.stammar) this.kadan(q);
    const forsta = this.par.findIndex((q) => !q.klar);
    this.par.forEach((q, n) => q.steg(this.v, n === forsta, this.bygg));
    this.ljuset.steg();
    this.natt.steg();
    this.vattenfallet();
    this.paraplyn();
    this.ugglan(styr);
    this.hyssen();
  }
  private somnar() {
    const h = this.v.hundar[this.kl];
    if (!this.palsen || (this.palsen === S.pals.antal && h.z > this.d.natt.fran)) return;
    this.palstid += DT;
    if (this.palstid < S.pals.slocknar) return;
    this.palstid = 0;
    this.bygg.hand('skog:somnar', h.x, h.y + 1.2, h.z, this.kl, --this.palsen);
  }
  private lianens() {
    const q = this.lian, fore = q.oppen;
    if (q.klar) return;
    q.steg();
    // Knuten fastnar i grenklykan. Sedan hänger porten kvar där uppe.
    if (fore < 1 && q.oppen >= 1) this.bygg.hand('skog:knut', q.l.port.x, 3, q.l.port.z);
  }
  private kadan(q: StamLage) {
    q.lyser = Math.max(0, q.lyser - DT);
    if (q.flode < 0 || q.klar) return;
    q.flode += DT;
    const n = q.bitar.length;
    q.bitar.forEach((b, k) => q.stel >= (k + 1) / n && !b.form.isEnabled() && b.form.setEnabled(true));
    if (q.stel < 1) return;
    q.klar = true;
    this.bygg.framsteg();
    this.bygg.hand('skog:stelnat', ...q.broPunkt(0.5));
  }
  private vattenfallet() {
    const { x, z, b, djup, gren } = this.d.fall, q = this.fall, { hundar } = this.v, drar = hundar.some((h) => h.fast === gren.id);
    q.syns = Math.max(drar && q.syns > 0 ? 1.5 : 0, q.syns - DT);
    const fore = q.oppen;
    q.oppen = klam(q.oppen + (drar ? DT : -DT) / 0.5);
    if (!fore && q.oppen) this.bygg.hand('skog:delas', x, 2, z);
    // Den som är inne kommer alltid ut igen.
    const inne = hundar.some((h) => Math.abs(h.x - x) < b / 2 + 0.6 && h.z < z + 0.7 && h.z > z - djup - 1);
    this.fallForm.form.setEnabled(q.oppen < 0.6 && !inne);
  }
  private paraplyn() {
    const { x, z, r, topp } = this.d.paraply, q = this.paraply, nu = this.v.stegNr * DT;
    if (q.tryck >= S.paraply) {
      if (q.oppen < 1) q.oppen = Math.min(1, q.oppen + DT / 0.5);
      return this.paraplyForm.form.setEnabled(false);
    }
    this.v.hundar.forEach((h, i) => {
      if (!h.paMarken || h.bubbla || h.y < topp - 0.25 || Math.hypot(h.x - x, h.z - z) > r + 0.3) return;
      const { hopphojd } = this.v.typer[i], g = (8 * hopphojd) / (R.hopplangd / R.fart) ** 2;
      h.vy = Math.sqrt(2 * g * hopphojd * 1.5);
      h.paMarken = false;
      q.studs[i] = nu;
      const ihop = nu - q.studs[i ? 0 : 1] < 0.4;
      if (ihop) (q.tryck++), this.bygg.framsteg();
      this.bygg.hand(q.tryck >= S.paraply ? 'skog:slarupp' : ihop ? 'skog:studsar' : 'studs', h.x, h.y, h.z, i, q.tryck);
    });
  }
  private hyssen() {
    const { hundar, stegNr } = this.v, k = this.igelkott, { fran, till } = this.d.igelkott;
    this.d.lov.forEach(([x, z, r], n) => hundar.forEach((h, i) => { if (h.paMarken && fart(h) > 2 && stegNr % 7 === i && Math.hypot(h.x - x, h.z - z) < r) this.bygg.hand('skog:lov', h.x, 0.2, h.z, i, n); }));
    this.d.puffar.forEach(([x, z, r], n) => {
      this.puffar[n] += DT;
      if (this.puffar[n] < 2.2 || !hundar.some((h) => h.paMarken && fart(h) > 1.5 && Math.hypot(h.x - x, h.z - z) < r + 0.35)) return;
      this.puffar[n] = 0;
      this.bygg.hand('skog:puff', x, 0.5, z, undefined, n);
    });
    k.boll = Math.max(0, k.boll - DT);
    if (k.f !== k.mot) k.f = klam(k.mot, k.f - (DT * 2.4) / Math.hypot(till[0] - fran[0], till[1] - fran[1]), k.f + (DT * 2.4) / Math.hypot(till[0] - fran[0], till[1] - fran[1]));
    this.ackord += DT;
    this.toner.forEach((t, n) => (this.toner[n] = t + DT));
    hundar.forEach((h, i) => {
      const n = h.paMarken && h.y > 0.25 && h.y < 0.7 ? this.d.toner.findIndex((q) => Math.hypot(q.x - h.x, q.z - h.z) < q.r + 0.3) : -1, ny = n >= 0 && n !== this.tonNu[i];
      if (h.paMarken) this.tonNu[i] = n;
      else if (h.y > 0.9) this.tonNu[i] = -1;
      if (!ny) return;
      const van = this.tonNu[i ? 0 : 1], ihop = van >= 0 && van !== n && this.toner[van] < 0.35;
      this.toner[n] = 0;
      this.bygg.hand('skog:ton', this.d.toner[n].x, 0.5, this.d.toner[n].z, i, n);
      // Landar båda samtidigt på var sin svamp blir det ett ackord, och då dansar eldflugorna.
      if (ihop && this.ackord > 0.5) (this.ackord = 0), this.bygg.hand('skog:ackord', this.d.toner[n].x, 0.5, this.d.toner[n].z, i, n);
    });
  }
}

/** Kopplar in reglerna i banan. pussel säger vilka som är lösta när man börjar vid en skål. */
export const skogen = (d: Skog, pussel: Egna['pussel']): Egna => ({ pussel, skapa: (v, bygg) => new Skogen(d, v, bygg) });
/** Skogens läge just nu, för banan, bilden och testerna. */
export const iSkogen = (v: Varld) => v.egna as Skogen;
