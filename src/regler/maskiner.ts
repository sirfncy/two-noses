import { INST } from '../installningar';
import { Ankorna, type Ankplats } from './ankorna';
import type { Block } from './bana';
import { STILLA, type Styrning } from './styrning';

export type Punkt = [x: number, z: number];
/** En del av jobbet. Med `byt` hoppar hundarna över till varandras platser när den är klar. */
export type Del = { byt?: boolean } & (
  /** Plöj längs vägen. De första metrarna, `borjat`, är redan grävda. Utanför vägen lyfts plogen av sig själv, utom i cirklarna `aven`, där något annat ska upp ur jorden. */
  | { gor: 'plog'; vag: Punkt[]; borjat: number; aven?: [x: number, z: number, r: number][]; /** Stenar i jorden, så många meter in på vägen och åt vilket håll de flyger: 1 är höger. Plogen studsar upp av dem och måste sänkas igen. */ stenar?: [s: number, sida: 1 | -1][] }
  /** Dra åt ett håll medan den andra håller repet spänt. */
  | { gor: 'dra'; mot: Punkt; langd: number }
  /** Kör in med skopan nere, eller tippa ut lasten. Med `ankor` ligger det ankor precis där, och de måste tutas undan först. */
  | { gor: 'lasta' | 'tippa'; x: number; z: number; ankor?: Ankplats }
  /** Gräv, ta upp ett rör ur jorden eller lägg ner det. */
  | { gor: 'grav' | 'ta' | 'lagg'; x: number; z: number }
);
/** En maskin för två: den ena kör, den andra sköter redskapet. Hundarna hoppar upp med knappen, och den startar när båda sitter där. */
export interface Maskin {
  id: string;
  typ: 'traktor' | 'lastare' | 'gravare';
  x: number;
  z: number;
  /** Vart nosen pekar, som hos hundarna: 0 mot kameran och pi in i bilden. */
  vinkel: number;
  /** Vem som kör, eller vem som börjar om de byter plats på vägen. */
  kor: 'skall' | 'klibb';
  /** Gör hela jobbet själv när båda har hoppat upp. */
  sjalv?: boolean;
  delar: Del[];
  /** Så långt den får köra: minsta och största x, minsta och största z. */
  omr: [number, number, number, number];
  /** Sådant den inte kan köra igenom. */
  hinder?: { x: number; z: number; r: number }[];
  /** Där hundarna hoppar av när jobbet är klart: bredvid varandra, eller på var sin plats. */
  av: Punkt | [Punkt, Punkt];
  /** Var den parkerar sig själv när jobbet är klart. Den kör dit i en kurva, framåt eller bakåt. */
  slut: [x: number, z: number, vinkel: number];
  /** Sover tills den här maskinen är klar. */
  efter?: string;
  /** Det som går att gå på när jobbet är klart. En flotte lyfts först av vattnet. */
  bro?: Block;
  /** Där vattnet rinner ut i diket. */
  vatten?: Punkt;
  /** Jordhögen som plogen inte når, sist i kanalen. Hundarna gräver bort den tillsammans, och först då rinner vattnet hela vägen. */
  propp?: Punkt;
  /** Det som stänger vägen tills jobbet är klart. */
  stang?: Block;
}
/** Jättepumpan ligger först djupt nere i jorden i gropen. Traktorn drar upp den till x, z, och sedan rullar den mot -z. Öppningarna måste den styras igenom, resten krossar den. */
export interface Rull { grop: Punkt; x: number; z: number; slut: number; /** Dit den rullar av sig själv när hundarna har hoppat av: rakt fram in i skogen, tills den smäller in i ett träd och går itu. */ vila: Punkt; r: number; bredd: number; efter: string; /** Grävmaskinen som slår till den när båda är uppe, så att den får fart. */ slar?: string; hinder: { x: number; z: number; rx: number }[]; kross: Punkt[] }

const { steg: DT, maskin: M } = INST;
const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Den korta vägen mellan två vinklar. */
export const vrid = (till: number, fran: number) => Math.atan2(Math.sin(till - fran), Math.cos(till - fran));
/** Från mitten till skopan, och hur nära den ska vara. */
export const NOS = 3.9;
const NARA = { lasta: 1.7, tippa: 2.3 };

/** Traktorn svänger runt bakaxeln. Plogen hänger i en led längre bak, och skären sitter en bit bakom leden. */
export const BAKAXEL = 1.25, LED = 3.05, SKAR = 1.5;
/** Så brett plogen gräver. Både plogen och kanalen ritas efter det här måttet. */
export const PLOGBREDD = 1.7;
/** Så långt bakom bakaxeln plogen gräver, och hur mycket leden kan böja sig. */
const SLAP = LED - BAKAXEL + SKAR, BOJ = 1;
/** Är bakaxeln längre bort än så här från sin plats på vägen har traktorn kört ur spåret, och längre bort än `LANGST` kommer den aldrig. */
const UR_SPAR = 2.4, LANGST = 8;
/** Så långt bakom plogen slutar vattnet, för där sluttar botten upp. */
const FRONT = 0.5;
/** Jordhögen sist i kanalen: radien, höjden från början och hur mycket som är kvar när vattnet bryter igenom. */
export const PROPP = { r: 1.95, hojd: 1.2, sist: 0.5 };
/** Från bakaxeln till framaxeln, och hur högt plogen lyfts. */
export const AXLAR = 3.45, LYFT = 0.62;
/** Stenarna i spåret: radien, hur högt de sticker upp, hur långt åt sidan de hamnar och hur länge plogen studsar. */
export const PLOGSTEN = { r: 0.62, hojd: 0.26, bort: 2.3, studs: 0.3 };

/** En mjuk väg genom punkterna. */
export function mjukVag(p: Punkt[]) {
  const tat: Punkt[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
    for (let k = 0; k < 24; k++) {
      const t = k / 24, f = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3);
      tat.push([f(0), f(1)]);
    }
  }
  tat.push(p[p.length - 1]);
  return jamnVag(tat);
}
/** Samma väg med jämna steg, ungefär en punkt per halvmeter. */
function jamnVag(tat: Punkt[]) {
  const till = [0];
  for (let i = 1; i < tat.length; i++) till.push(till[i - 1] + Math.hypot(tat[i][0] - tat[i - 1][0], tat[i][1] - tat[i - 1][1]));
  const langd = till[till.length - 1], antal = Math.max(1, Math.round(langd * 2)), bit = langd / antal || 1;
  let i = 1;
  const ut = Array.from({ length: antal + 1 }, (_, n): Punkt => {
    const s = Math.min(langd, n * bit);
    while (i < tat.length - 1 && till[i] < s) i++;
    const f = klam((s - till[i - 1]) / (till[i] - till[i - 1] || 1), 0, 1);
    return [tat[i - 1][0] + (tat[i][0] - tat[i - 1][0]) * f, tat[i - 1][1] + (tat[i][1] - tat[i - 1][1]) * f];
  });
  /** Platsen s meter in på vägen. Efter slutet fortsätter den rakt fram. */
  const vid = (s: number): Punkt => {
    const n = klam(Math.floor(s / bit), 0, ut.length - 2), f = s / bit - n;
    return [ut[n][0] + (ut[n + 1][0] - ut[n][0]) * f, ut[n][1] + (ut[n + 1][1] - ut[n][1]) * f];
  };
  /** Åt vilket håll vägen går där. */
  const rikt = (s: number) => { const [a, b] = [vid(Math.max(0, s - 0.3)), vid(s + 0.3)]; return Math.atan2(b[0] - a[0], b[1] - a[1]); };
  /** Hur långt in den närmaste punkten ligger, mellan två avstånd. */
  const nara = (x: number, z: number, fran = 0, till = langd) => {
    let bast = fran, minst = Infinity;
    for (let s = fran; s <= till + 1e-6; s += 0.05) { const [a, b] = vid(s), d = Math.hypot(a - x, b - z); if (d < minst) (minst = d), (bast = s); }
    // Det sista räknas ut exakt. Annars flyttar sig svaret fem centimeter i taget, och traktorn som väntar vid plogen darrar.
    const [a, b] = vid(bast - 0.05), [c, d] = vid(bast + 0.05), l = (c - a) ** 2 + (d - b) ** 2 || 1;
    return klam(bast - 0.05 + 0.1 * (((x - a) * (c - a) + (z - b) * (d - b)) / l), Math.max(fran, bast - 0.05), Math.min(till, bast + 0.05));
  };
  return { punkter: ut, bit, langd, vid, rikt, nara };
}
export type Vag = ReturnType<typeof jamnVag>;
/** En båge mellan två platser som börjar och slutar åt bestämda håll. */
function bagen([x0, z0]: Punkt, v0: number, [x1, z1]: Punkt, v1: number, k = 1.1): Punkt[] {
  const l = Math.hypot(x1 - x0, z1 - z0) * k;
  return Array.from({ length: 41 }, (_, i): Punkt => {
    const t = i / 40, a = 2 * t ** 3 - 3 * t * t + 1, b = (t ** 3 - 2 * t * t + t) * l, c = 3 * t * t - 2 * t ** 3, d = (t ** 3 - t * t) * l;
    return [a * x0 + b * Math.sin(v0) + c * x1 + d * Math.sin(v1), a * z0 + b * Math.cos(v0) + c * z1 + d * Math.cos(v1)];
  });
}

/** Grävmaskinens slag, i sekunder: armen dras bakåt, träffar och är till sist tillbaka igen. */
export const SLAG = { sats: 0.75, traff: 1.02, klar: 2.7 };

/** Så högt sitter föraren på hjullastaren. Den lilla ska synas bakifrån, över ryggstödet. */
export const LASTSATE = 3.34;
/** Kroppen uppifrån: hur långt den når framåt och bakåt, och halva bredden. Hundarna hoppar upp en bit utanför. */
export const LADA: Record<Maskin['typ'], [fram: number, bak: number, halv: number]> = { traktor: [3, 2.7, 1.85], lastare: [5, 2.9, 1.7], gravare: [2.3, 2.3, 1.9] };
/** Kroppen är två runda bitar: framåt och radie. Bakom traktorn hänger plogen i sin led. */
const KROPP: Record<Maskin['typ'], [fram: number, r: number][]> = { traktor: [[0, 1.9], [-1.4, 1.6]], lastare: [[-0.8, 1.8], [1.5, 1.6]], gravare: [[0, 2.1], [0.4, 2]] }, PLOG = { bak: 1.35, r: 1.15 };
/** Hjulen och larvbanden i hörnen: framåt, åt sidorna och radien. Allt ligger innanför måtten i LADA. */
const HORN: Record<Maskin['typ'], [fram: number, sida: number, r: number][]> = { traktor: [[-1.95, 1.12, 0.72], [2.3, 0.92, 0.7]], lastare: [[-2.1, 1.02, 0.7], [1.95, 1.02, 0.68]], gravare: [[-1.55, 1.24, 0.66], [1.55, 1.24, 0.66]] };
/** Skopan som vilar på marken framför grävmaskinen: så långt närmare än `rack`, radien och höjden. */
const VILAR = { skopa: { nara: 0.45, r: 0.62, h: 1 }, klo: { nara: 0.4, r: 0.85, h: 2.2 } };

export type MaskinHandelse = 'motor' | 'byt' | 'nekad' | 'skop' | 'lass' | 'tipp' | 'rortag' | 'rorlagt' | 'fara' | 'ryck' | 'jordtipp' | 'tuta' | 'maskinklar' | 'flotte' | 'plogsten' | 'flaxar' | 'kvackar';

/** Var en maskin är och vad den gör. Helt utan fysik och bild. */
export class MaskinLage {
  x: number;
  z: number;
  vinkel: number;
  fart = 0;
  /** Hur långt hjulen har rullat, för bilden. */
  rullat = 0;
  igang = false;
  /** Vem som kör just nu. Den andra sköter redskapet. */
  kor: 0 | 1;
  /** Vilken del av jobbet de är på, och hur långt de har kommit i den. */
  del = 0;
  f = 0;
  klar = false;
  /** Redskapet: 1 är uppe och 0 är nere. */
  arm = 1;
  nere = false;
  /** Skopan är full, eller ett rör hänger i armen. */
  last = false;
  /** Grävskopans avstånd från maskinen. */
  rack = 7;
  /** Plogens eget håll. Den hänger efter i leden och svänger med i kurvorna. */
  plogvinkel: number;
  /** Hur många meter kanal som är grävd, hur långt vattnet har runnit i den och hur fullt diket är. */
  gravt = 0;
  vatten = 0;
  dike = 0;
  /** Hur många tag var och en av hundarna har kvar på jordhögen sist i kanalen. */
  readonly propp: [number, number] = [0, 0];
  /** Stenarna i spåret, där de sitter och där de hamnar, och hur många som plogen har slagit upp. */
  readonly stenar: { s: number; fran: Punkt; till: Punkt }[] = [];
  lossa = 0;
  /** Sekunder kvar som plogen studsar uppåt. Den som trycker under tiden sänker den direkt efteråt. */
  private studs = 0;
  /** Så långt når vattnet innan högen är borta. */
  readonly stopp: number = Infinity;
  /** Sekunder kvar av platsbytet. */
  byter = 0;
  /** Sekunder sedan jobbet blev klart. */
  efterat = 0;
  /** Traktorns väg över åkern, och kanalen hela vägen till diket. */
  readonly vag: Vag | null = null;
  readonly kanal: Vag | null = null;
  /** Vägen till parkeringen, och om den backar dit. */
  private hem: { v: Vag; bak: boolean; s: number } | null = null;
  /** Sekunder kvar innan den har vaknat och går att köra. */
  private paus = 0;
  /** Skopan har fått tag eller stått rätt, så att nästa rörelse räknas. */
  redo = false;
  /** Sekunder som de har väntat på att redskapet ska ändras. */
  private vantar = 0;
  /** Sekunder in i slaget mot pumpan, annars −1. */
  slag = -1;
  /** Ankorna som simmar där ett av lassen ska ner. */
  readonly ankor: Ankorna | null = null;
  private sikte = { x: 0, z: 0, vinkel: 0, rack: 0, arm: 1 };
  /** Förra steget, så att bilden kan ligga mitt emellan två. */
  readonly forr = { x: 0, z: 0, vinkel: 0, plogvinkel: 0, rullat: 0, arm: 1, rack: 7 };

  constructor(readonly m: Maskin, forst: 0 | 1, klar: boolean) {
    this.kor = forst;
    [this.x, this.z, this.vinkel] = klar ? m.slut : [m.x, m.z, m.vinkel];
    this.plogvinkel = this.vinkel;
    this.minns();
    const plats = m.delar.flatMap((d) => (d.gor === 'tippa' && d.ankor ? [d.ankor] : []))[0];
    if (plats) this.ankor = new Ankorna(plats);
    const plog = m.delar.find((d) => d.gor === 'plog');
    if (plog) {
      const v = (this.vag = mjukVag(plog.vag)), slut = v.langd - SLAP;
      this.kanal = m.vatten ? jamnVag([...v.punkter.slice(0, Math.floor(slut / v.bit) + 1), ...bagen(v.vid(slut), v.rikt(slut), m.vatten, Math.PI)]) : v;
      this.f = v.nara(...this.nos(-BAKAXEL));
      this.gravt = plog.borjat;
      this.vatten = Math.max(0, plog.borjat - FRONT);
      this.stenar = (plog.stenar ?? []).map(([s, sida]) => {
        const [x, z] = v.vid(s), a = v.rikt(s) - (sida * Math.PI) / 2;
        return { s, fran: [x, z], till: [x + Math.sin(a) * PLOGSTEN.bort, z + Math.cos(a) * PLOGSTEN.bort] };
      });
    }
    if (m.propp && this.kanal) {
      this.stopp = this.kanal.nara(...m.propp) - PROPP.r * 0.6;
      if (!klar) this.propp = [INST.handling.proppTag, INST.handling.proppTag];
    }
    if (!klar) return;
    this.igang = this.klar = true;
    this.del = m.delar.length;
    this.gravt = this.vatten = this.kanal?.langd ?? 0;
    this.dike = 1;
    this.efterat = 99;
    this.lossa = this.stenar.length;
  }

  minns() {
    const { x, z, vinkel, plogvinkel, rullat, arm, rack } = this;
    Object.assign(this.forr, { x, z, vinkel, plogvinkel, rullat, arm, rack });
  }
  get nu(): Del | undefined {
    return this.m.delar[this.del];
  }
  /** Ligger jordhögen kvar och stänger kanalen? */
  get proppad() {
    return this.propp[0] + this.propp[1] > 0;
  }
  /** Så hög är jordhögen just nu. */
  get propphojd() {
    return this.proppad ? PROPP.sist + ((PROPP.hojd - PROPP.sist) * (this.propp[0] + this.propp[1])) / (2 * INST.handling.proppTag) : 0;
  }
  /** Var en hund landar när jobbet är klart. */
  avplats(i: 0 | 1): Punkt {
    const [a, b] = this.m.av;
    return typeof a === 'number' ? [a + (i ? 1.1 : -1.1), b as number] : ((i ? b : a) as Punkt);
  }
  /** En punkt framför maskinen: skopan. */
  nos(d = NOS): Punkt {
    return [this.x + Math.sin(this.vinkel) * d, this.z + Math.cos(this.vinkel) * d];
  }
  private avst(d: { x: number; z: number }) {
    const [x, z] = this.nos();
    return Math.hypot(d.x - x, d.z - z);
  }
  /** Ska den lyfta rör har den en gripklo i stället för en skopa. */
  get klo() {
    return this.m.delar.some((d) => d.gor === 'ta');
  }
  /** Har den en plog i leden där bak? */
  get plog() {
    return !!this.vag;
  }
  /** Om det som ligger på x, z kommer upp ur jorden: plogen eller bakhjulen går över det. */
  plojerUpp(x: number, z: number) {
    return [this.bakom(), this.nos(-BAKAXEL)].some(([a, b]) => Math.hypot(a - x, b - z) < 1.9);
  }
  /** En punkt rakt bakom leden, i plogens riktning. */
  bakom(d = SKAR): Punkt {
    const [x, z] = this.nos(-LED);
    return [x - Math.sin(this.plogvinkel) * d, z - Math.cos(this.plogvinkel) * d];
  }
  /** Allt som är för hårt att gå igenom, uppifrån: x, z, radie och höjd. */
  kropp(): [x: number, z: number, r: number, h: number][] {
    const [fram, bak] = KROPP[this.m.typ], s = Math.sin(this.vinkel), c = Math.cos(this.vinkel), vilar = VILAR[this.klo ? 'klo' : 'skopa'];
    return [
      [...this.nos(fram[0]), fram[1], 3], this.plog ? [...this.bakom(PLOG.bak), PLOG.r, 3] : [...this.nos(bak[0]), bak[1], 3],
      ...HORN[this.m.typ].flatMap(([f, sida, r]) => [-1, 1].map((k): [number, number, number, number] => [this.x + s * f + c * sida * k, this.z + c * f - s * sida * k, r, 3])),
      ...(this.m.typ === 'gravare' ? [[...this.nos(this.igang ? 0 : this.rack - vilar.nara), vilar.r, vilar.h] as [number, number, number, number]] : []),
    ];
  }
  /** Har traktorn kört ur spåret? */
  private urSpar() {
    const [ax, az] = this.nos(-BAKAXEL), [px, pz] = this.vag!.vid(this.f);
    return Math.hypot(ax - px, az - pz) > UR_SPAR;
  }
  /** Finns det något att plöja här? Utanför spåret gör det bara det där något annat sticker upp ur jorden. */
  /** Traktorn är vid något som ligger en bit utanför spåret. */
  private bredvid() {
    const d = this.nu;
    return d?.gor === 'plog' && !!d.aven?.some(([x, z, r]) => Math.hypot(this.x - x, this.z - z) < r);
  }
  private gravbart() {
    return this.nu?.gor !== 'plog' || !this.urSpar() || this.bredvid();
  }

  /** Ankorna, om det är nu de ska få lasset på sig. */
  private get hotade() {
    return this.nu?.gor === 'tippa' && this.nu.ankor ? this.ankor : null;
  }
  /** Dit kameran ska titta medan lastaren kommer med lasset som ankorna ligger i vägen för. */
  get blickar(): Punkt | null {
    const d = this.nu;
    return this.hotade && d?.gor === 'tippa' && this.avst(d) < INST.ankor.nyfikna ? this.hotade.d.ivagen : null;
  }
  /** Lastaren är framme, men ankorna ligger i vägen. Då ska den som kör tuta. */
  get tutas() {
    const a = this.hotade;
    return !!a && this.framme() && a.lage === 'ivagen' && !a.fritt;
  }

  /** Vart den som kör ska, och hur redskapet ska vara just nu. Visas med pilar, och datorn läser samma sak. */
  mal(): { dit: Punkt; nere: boolean } {
    const d = this.nu, har: Punkt = [this.x, this.z];
    if (!d) return { dit: har, nere: false };
    if (d.gor === 'plog') return { dit: this.vag!.vid(this.urSpar() ? this.f : this.f + 4), nere: this.gravbart() };
    if (d.gor === 'dra') return { dit: [this.x + d.mot[0] * 4, this.z + d.mot[1] * 4], nere: true };
    if (d.gor === 'lasta') return { dit: [d.x, d.z], nere: this.avst(d) < 6 };
    if (d.gor === 'tippa') return { dit: [d.x, d.z], nere: this.redo && this.avst(d) < NARA.tippa && (this.hotade?.fritt ?? true) };
    return { dit: [d.x, d.z], nere: this.mittFor(d) && !this.redo };
  }
  /** Är grävarmen precis över platsen? */
  private mittFor(d: { x: number; z: number }) {
    return Math.abs(vrid(Math.atan2(d.x - this.x, d.z - this.z), this.vinkel)) < 0.14;
  }
  /** Är den som kör på rätt plats, så att redskapet kan göra sitt? */
  framme() {
    const d = this.nu;
    if (!d) return false;
    if (d.gor === 'plog') return Math.hypot(this.mal().dit[0] - this.x, this.mal().dit[1] - this.z) < 3.4;
    if (d.gor === 'dra') return true;
    return d.gor === 'lasta' || d.gor === 'tippa' ? this.avst(d) < NARA[d.gor] : this.mittFor(d);
  }

  /** Så styr den som inte är en spelare: datorns hund, eller maskinen själv. */
  styr(kor: boolean, { dit, nere } = this.mal()): Styrning {
    if (!kor) return { ...STILLA, z: nere === this.nere ? 0 : nere ? 1 : -1 };
    const x = dit[0] - this.x, z = dit[1] - this.z, l = Math.hypot(x, z) || 1;
    // Datorns hund tutar när vännen har skopan uppe, och en gång till om ankorna ligger kvar.
    const sedan = (this.ankor?.vantat ?? 0) - INST.ankor.tutar, tutar = this.tutas && this.redo && sedan >= 0 && sedan % INST.ankor.igen < DT;
    return { ...STILLA, x: x / l, z: z / l, formaga: tutar ? 1 : 0 };
  }

  /** Ett steg när båda är ombord. k är den som kör, r den som sköter redskapet. */
  steg(k: Styrning, r: Styrning, hand: (typ: MaskinHandelse, x: number, z: number) => void) {
    if (this.byter > 0) {
      this.byter -= DT;
      this.fart = 0;
      return;
    }
    const d = this.nu;
    if (!d) return;
    if (k.formaga + k.hopp > 0) {
      hand('tuta', this.x, this.z);
      if (this.hotade && d.gor === 'tippa' && this.avst(d) < INST.ankor.hors && this.hotade.skrams()) hand('flaxar', this.hotade.djur[0].x, this.hotade.djur[0].z);
    }
    // Den vaknar och skakar igång så fort båda sitter där.
    if (!this.igang) {
      this.igang = true;
      this.paus = 0.9;
      const [x, z] = this.nos(1.4);
      hand('motor', x, z);
    }
    if ((this.paus -= DT) > 0) return;
    // Vissa gör sedan jobbet själva medan hundarna åker med.
    if (this.m.sjalv) [k, r] = [this.styr(true), this.styr(false)];
    // Spaken mot sig sänker och från sig höjer. Knappen byter läge.
    if (r.z > 0.45) this.nere = true;
    else if (r.z < -0.45) this.nere = false;
    if (r.formaga + r.hopp > 0) this.nere = !this.nere;
    // Kör de ur spåret lyfts plogen av sig själv.
    if (this.nere && !this.gravbart()) {
      this.nere = false;
      hand('nekad', this.x, this.z);
    }
    // Ligger ankorna i vägen stannar skopan uppe.
    if (this.nere && this.hotade && !this.hotade.fritt && this.framme()) {
      this.nere = false;
      if (r.formaga + r.hopp > 0) hand('nekad', this.x, this.z);
    }
    this.studs -= DT;
    this.arm = klam(this.arm + ((this.nere && this.studs <= 0 ? -1 : 1) * DT) / (this.m.typ === 'traktor' ? M.plog : this.m.typ === 'lastare' ? M.skopa : M.arm), 0, 1);
    const fore = this.del;
    if (d.gor === 'plog') this.plojer(k, hand);
    else if (d.gor === 'dra') this.drar(d, k, hand);
    else if (d.gor === 'lasta' || d.gor === 'tippa') this.skopan(d, k, hand);
    else if (d.gor === 'grav' || d.gor === 'ta' || d.gor === 'lagg') this.graver(d, k, hand);
    if (this.del === fore) return;
    this.f = 0;
    this.redo = false;
    this.vantar = 0;
    if (!this.nu) {
      this.klar = true;
      this.fart = 0;
    } else if (d.byt) {
      this.kor = this.kor ? 0 : 1;
      this.byter = M.byt;
      hand('byt', this.x, this.z);
    }
  }

  /** Kör åt det håll spaken pekar. Pekar den ungefär mot målet hjälper maskinen till att hålla kursen. */
  private rulla(s: Styrning, fart: number, mot: Punkt | null) {
    const l = Math.min(1, Math.hypot(s.x, s.z)), gas = l > 0.15, bak = this.m.typ === 'traktor' ? BAKAXEL : 0, [lx, lz] = this.nos(-LED);
    let [ax, az] = this.nos(-bak), v = gas ? Math.atan2(s.x, s.z) : this.vinkel, sikte = 0;
    if (mot && gas) {
      const ratt = Math.atan2(mot[0] - ax, mot[1] - az);
      // Där det finns något att plöja upp vid sidan om räcker det att styra ditåt för att lämna spåret.
      if (Math.abs(vrid(ratt, v)) < (this.bredvid() ? 0.6 : 1.15)) (v = ratt), (sikte = Math.hypot(mot[0] - ax, mot[1] - az));
    }
    const d = vrid(v, this.vinkel);
    // Traktorn styr in på vägen i en mjuk kurva, precis så snävt som behövs. Annars vänder maskinen dit spaken pekar.
    this.vinkel += bak && sikte && Math.abs(d) < 0.9 ? ((2 * Math.sin(d)) / Math.max(1.5, sikte)) * this.fart * DT : klam(d, -M.vrid * DT, M.vrid * DT);
    const vill = gas ? fart * l * Math.max(0.12, Math.cos(d)) : 0;
    this.fart += klam(vill - this.fart, -14 * DT, 7 * DT);
    const [x0, x1, z0, z1] = this.m.omr, fx = this.x, fz = this.z;
    ax += Math.sin(this.vinkel) * this.fart * DT;
    az += Math.cos(this.vinkel) * this.fart * DT;
    this.x = ax + Math.sin(this.vinkel) * bak;
    this.z = az + Math.cos(this.vinkel) * bak;
    for (const h of this.m.hinder ?? []) {
      this.undvik(h.x, h.z, h.r + 1.9);
      // Plogen fastnar inte heller, den knuffar undan hela ekipaget.
      if (this.plog) this.undvik(h.x, h.z, h.r + PLOG.r, this.bakom(PLOG.bak));
    }
    if (this.nu?.gor === 'plog') this.vidSparet();
    // Trycks den från flera håll på en gång glider den undan i stället för att hoppa.
    const flytt = Math.hypot(this.x - fx, this.z - fz), hogst = (this.fart + M.glider) * DT;
    if (flytt > hogst) (this.x = fx + ((this.x - fx) * hogst) / flytt), (this.z = fz + ((this.z - fz) * hogst) / flytt);
    this.x = klam(this.x, x0, x1);
    this.z = klam(this.z, z0, z1);
    this.rullat += bak ? this.fart * DT : Math.hypot(this.x - fx, this.z - fz);
    if (this.plog) this.slapa(lx, lz);
  }
  /** Plogen hänger efter i leden, som en kärra. Från början var leden i x, z. Nere i jorden dras den in i kanalen. */
  private slapa(x: number, z: number) {
    const sx = x - Math.sin(this.plogvinkel) * SKAR, sz = z - Math.cos(this.plogvinkel) * SKAR, [lx, lz] = this.nos(-LED);
    let v = Math.atan2(lx - sx, lz - sz);
    const [px, pz] = this.vag!.vid(Math.max(0, this.f - SLAP));
    if (this.arm < 0.5 && Math.hypot(px - sx, pz - sz) < 2) v += vrid(Math.atan2(lx - px, lz - pz), v) * Math.min(1, this.fart * DT * 1.4);
    this.plogvinkel = this.vinkel + klam(vrid(v, this.vinkel), -BOJ, BOJ);
  }
  /** Traktorn kör inte ner i kanalen som redan är grävd, och kommer aldrig långt från där de ska fortsätta. */
  private vidSparet() {
    for (let s = 0; s < this.gravt - 2; s++) this.undvik(...this.vag!.vid(s), 2.75);
    const [px, pz] = this.vag!.vid(this.f), [ax, az] = this.nos(-BAKAXEL), d = Math.hypot(ax - px, az - pz), for0 = Math.max(0, d - LANGST) / (d || 1);
    this.x -= (ax - px) * for0;
    this.z -= (az - pz) * for0;
  }
  /** Knuffar undan maskinen så att punkten på den, mitten om inget annat sägs, är minst r från x, z. */
  private undvik(x: number, z: number, r: number, [px, pz]: Punkt = [this.x, this.z]) {
    const dx = px - x, dz = pz - z, a = Math.hypot(dx, dz);
    if (a >= r || a < 0.01) return;
    this.x += (dx / a) * (r - a);
    this.z += (dz / a) * (r - a);
  }

  private plojer(k: Styrning, hand: (typ: MaskinHandelse, x: number, z: number) => void) {
    // Med plogen uppe i spåret kommer de ingenstans. Annars skulle det bli ett hål i kanalen.
    const v = this.vag!, pa = !this.urSpar(), grans = this.arm > 0.75 ? this.f : v.langd, fart = this.arm < 0.5 ? M.medPlog : M.fart;
    this.rulla(k, pa ? Math.min(fart, 0.35 + Math.sqrt(2 * 9 * Math.max(0, grans - this.f))) : fart, pa ? v.vid(this.f + 3.4) : null);
    if (!pa) return;
    // Den närmaste punkten en bit framåt på vägen är hur långt de har kommit.
    const [nx, nz] = this.nos(-BAKAXEL), fram = v.nara(nx, nz, this.f, this.f + 1.5);
    this.f = Math.min(grans, fram, v.langd);
    if (fram >= grans - 0.05 && grans < v.langd) {
      // Traktorn väntar här tills plogen är nere, så att ingen behöver köra tillbaka. Kommer den in i spåret längre fram backar den lugnt hit. Gränsen är en rak linje tvärs över spåret, så att den står stadigt även i en kurva.
      const r = v.rikt(grans), [gx, gz] = v.vid(grans), [ax, az] = this.nos(-BAKAXEL), for0 = klam((ax - gx) * Math.sin(r) + (az - gz) * Math.cos(r), 0, (this.fart + M.backar) * DT);
      this.x -= Math.sin(r) * for0;
      this.z -= Math.cos(r) * for0;
      if (Math.hypot(k.x, k.z) > 0.15) {
        // Hinner de nästan i tid är det ingen fara, först sedan hörs det.
        if (this.vantar < 0.8 && this.vantar + DT >= 0.8) hand('nekad', this.x, this.z);
        this.vantar += DT;
      }
    } else this.vantar = 0;
    // Kanalen är grävd dit plogen har nått.
    if (this.arm < 0.25) this.gravt = Math.max(this.gravt, this.f - SLAP);
    const sten = this.stenar[this.lossa];
    if (sten && this.arm < 0.25 && this.f - SLAP > sten.s - 0.3) {
      this.lossa++;
      this.nere = false;
      this.studs = PLOGSTEN.studs;
      hand('plogsten', ...sten.fran);
    }
    if (this.f < v.langd - 0.01) return;
    this.del++;
    hand('fara', this.x, this.z);
  }

  private drar(d: Del & { gor: 'dra' }, k: Styrning, hand: (typ: MaskinHandelse, x: number, z: number) => void) {
    const drar = k.x * d.mot[0] + k.z * d.mot[1] > 0.4, fore = this.f;
    this.f = drar && this.arm < 0.25 ? this.f + DT / M.dra : Math.max(0, this.f - DT * 0.25);
    const s = (this.f - fore) * d.langd;
    this.x += d.mot[0] * s;
    this.z += d.mot[1] * s;
    this.rullat += drar ? Math.max(s, 0.03) : s; // hjulen spinner lite i leran
    this.vinkel += vrid(Math.atan2(...d.mot), this.vinkel) * DT * 3;
    if (this.f < 1) return;
    this.del++;
    hand('ryck', this.x, this.z);
  }

  private skopan(d: Del & { gor: 'lasta' | 'tippa' }, k: Styrning, hand: (typ: MaskinHandelse, x: number, z: number) => void) {
    const nara = this.avst(d) < NARA[d.gor];
    // Med skopan i marken går det trögt.
    this.rulla(k, this.arm < 0.5 ? (this.last ? M.medLast : M.medPlog) : M.fart, this.avst(d) < 9 ? [d.x, d.z] : null);
    if (d.gor === 'lasta') this.undvik(d.x, d.z, NOS - 0.5);
    if (d.gor === 'lasta') {
      this.f = nara && this.arm < 0.12 ? this.f + DT / 0.45 : 0;
      if (this.f < 1) return;
      this.last = true;
      this.del++;
      // Vid pumpan är det jord i skopan och inte grus.
      return hand(this.m.sjalv ? 'skop' : 'lass', d.x, d.z);
    }
    if (!nara) this.redo = false;
    else if (this.arm > 0.8) this.redo = true;
    if (!this.redo || this.arm > 0.45 || (this.hotade && !this.hotade.fritt)) return;
    this.last = false;
    this.hotade?.slapp();
    this.del++;
    hand(this.m.sjalv ? 'jordtipp' : 'tipp', d.x, d.z);
  }

  private graver(d: Del & { gor: 'grav' | 'ta' | 'lagg' }, k: Styrning, hand: (typ: MaskinHandelse, x: number, z: number) => void) {
    const ratt = Math.atan2(d.x - this.x, d.z - this.z), kvar = vrid(ratt, this.vinkel), gas = Math.hypot(k.x, k.z) > 0.2, fore = this.vinkel;
    // Armen svänger dit spaken pekar, och stannar mjukt över målet.
    let v = gas ? Math.atan2(k.x, k.z) : this.vinkel;
    if (Math.abs(kvar) < 0.3 || (gas && Math.abs(vrid(ratt, v)) < 0.7)) v = ratt;
    // Med skopan i jorden går det inte att svänga.
    if (this.arm > 0.45) this.vinkel += klam(vrid(v, this.vinkel) * 5, -M.sving, M.sving) * DT;
    this.fart = Math.abs(vrid(this.vinkel, fore)) / DT;
    const mitt = this.mittFor(d);
    this.rack += klam((Math.abs(kvar) < 0.6 ? Math.hypot(d.x - this.x, d.z - this.z) : 6.5) - this.rack, -5 * DT, 5 * DT);
    if (this.arm > 0.7) this.redo = false;
    if (mitt && this.arm < 0.08 && !this.redo) {
      this.redo = true;
      if (d.gor === 'lagg') {
        this.last = false;
        this.del++;
        return hand('rorlagt', d.x, d.z);
      }
      this.f += 0.5;
      hand('skop', d.x, d.z);
    }
    if (d.gor === 'lagg' || this.f < 1 || this.arm < 0.7) return;
    this.last = d.gor === 'ta';
    this.del++;
    hand(d.gor === 'ta' ? 'rortag' : 'ryck', d.x, d.z);
  }

  /** Ankorna simmar vidare vad som än händer med lastaren. De kommer när den är på väg med lasset. */
  ankorna(hand: (typ: MaskinHandelse, x: number, z: number) => void) {
    const a = this.ankor, d = this.nu, nu = this.hotade;
    if (!a) return;
    if (nu && d?.gor === 'tippa' && this.avst(d) < INST.ankor.nyfikna) a.kom();
    if (a.steg(!!nu && this.framme(), !!nu && this.nere && this.redo)) hand('kvackar', a.djur[0].x, a.djur[0].z);
  }
  /** Vattnet rinner efter plogen, och när jobbet är klart kör maskinen undan av sig själv. Sant när diket precis blev fullt. */
  vila(fritt: (x: number, z: number) => boolean): boolean {
    let full = false;
    if (this.kanal) {
      // Vid jordhögen tar det stopp. När den är borta bryter sig vattnet igenom till diket.
      if (this.klar) this.gravt = this.proppad ? this.stopp : this.kanal.langd;
      this.vatten = Math.min(this.klar ? this.gravt : Math.max(0, this.gravt - FRONT), this.vatten + M.vatten * DT);
      if (this.klar && this.vatten >= this.kanal.langd && this.dike < 1) {
        this.dike = Math.min(1, this.dike + DT / M.dike);
        full = this.dike >= 1;
      }
    }
    if (!this.klar) return full;
    this.efterat += DT;
    this.arm = Math.min(1, this.arm + DT);
    if (this.slag >= 0) this.svep();
    else if (this.efterat < 1.1) this.fart = 0;
    else if (this.m.typ === 'gravare') this.larva(fritt);
    else this.parkera(fritt);
    return full;
  }
  /** Så långt det skopan träffade har åkt. Skopan trycker på bakom det, men aldrig igenom. */
  foljer = 0;
  /** Grävmaskinen tar sats och slår till det som ligger på x, z, med skopan på väg inåt i bilden. */
  slaTill(x: number, z: number) {
    if (this.slag >= 0) return;
    this.slag = this.foljer = 0;
    this.sikte = { x, z, vinkel: this.vinkel, rack: this.rack, arm: this.arm };
  }
  private svep() {
    const s = this.sikte, t = (this.slag += DT), dx = s.x - this.x, dz = s.z - this.z, traff = Math.atan2(dx, dz), hall = Math.sign(dx) || 1, mjuk = (a: number, b: number) => { const f = klam((t - a) / (b - a), 0, 1); return f * f * (3 - 2 * f); };
    const sats = traff - hall * 2.1, efter = traff + hall * Math.min(0.5, this.foljer / this.rack);
    this.fart = 0;
    if (t < SLAG.sats) this.vinkel = s.vinkel + vrid(sats, s.vinkel) * mjuk(0, SLAG.sats * 0.86);
    else if (t < SLAG.traff) this.vinkel = sats + hall * 2.1 * ((t - SLAG.sats) / (SLAG.traff - SLAG.sats)) ** 2;
    else this.vinkel = efter + vrid(this.m.slut[2], efter) * mjuk(SLAG.traff + 0.6, SLAG.klar);
    // Skopan hålls i höjd med pumpans mitt medan den sveper, och lyfts undan sedan.
    const ner = mjuk(0, SLAG.sats) * (1 - mjuk(SLAG.traff + 0.3, SLAG.klar));
    this.arm = s.arm + (0.74 - s.arm) * ner;
    this.rack = s.rack + (Math.hypot(dx, dz) - s.rack) * mjuk(0, SLAG.sats);
    if (t >= SLAG.klar) this.slag = -1;
  }
  /** Grävmaskinen kör rakt dit på sina larvband och vrider sig för sig själv. */
  private larva(fritt: (x: number, z: number) => boolean) {
    const [sx, sz, sv] = this.m.slut, dx = sx - this.x, dz = sz - this.z, l = Math.hypot(dx, dz), s = Math.min(l, M.parkera * 0.6 * DT);
    this.fart = 0;
    if (l > 0.02) {
      const nx = this.x + (dx / l) * s, nz = this.z + (dz / l) * s;
      if (!fritt(nx, nz)) return;
      [this.x, this.z, this.fart] = [nx, nz, M.parkera * 0.6];
      this.rullat += s;
    }
    this.vinkel += klam(vrid(sv, this.vinkel), -1.4 * DT, 1.4 * DT);
  }
  /** De andra kör en mjuk kurva till sin plats, så att hjulen aldrig glider åt sidan. */
  private parkera(fritt: (x: number, z: number) => boolean) {
    const [sx, sz, sv] = this.m.slut, B = this.m.typ === 'traktor' ? BAKAXEL : 0;
    if (!this.hem) {
      const fran = this.nos(-B), till: Punkt = [sx - Math.sin(sv) * B, sz - Math.cos(sv) * B], bak = (till[0] - fran[0]) * Math.sin(this.vinkel) + (till[1] - fran[1]) * Math.cos(this.vinkel) < 0, k = bak ? Math.PI : 0;
      this.hem = { v: jamnVag(bagen(fran, this.vinkel + k, till, sv + k)), bak, s: 0 };
    }
    const h = this.hem, kvar = h.v.langd - h.s, [lx, lz] = this.nos(-LED);
    this.fart = kvar < 0.02 ? 0 : Math.min(M.parkera, this.fart + 5 * DT, 0.25 + Math.sqrt(2 * 3.4 * kvar));
    if (!this.fart) return;
    const s = Math.min(h.v.langd, h.s + this.fart * DT), [ax, az] = h.v.vid(s), v = h.v.rikt(s) + (h.bak ? Math.PI : 0), nx = ax + Math.sin(v) * B, nz = az + Math.cos(v) * B;
    if (!fritt(nx, nz)) return void (this.fart = 0);
    this.rullat += (s - h.s) * (h.bak ? -1 : 1);
    h.s = s;
    // De sista decimetrarna rätar den upp sig, och plogen med den.
    this.vinkel += klam(vrid(v, this.vinkel), -2.4 * DT, 2.4 * DT);
    [this.x, this.z] = [nx, nz];
    if (this.plog) this.slapa(lx, lz);
    if (kvar < 2.5) this.plogvinkel += vrid(this.vinkel, this.plogvinkel) * Math.min(1, DT * 3);
  }

  /** Var en hund ställer sig för att hoppa upp: strax utanför maskinen på den sida som syns i bilden, den ena till vänster och den andra till höger. */
  uppstig(h: 0 | 1): Punkt {
    const [fram, bak, halv] = LADA[this.m.typ], s = Math.sin(this.vinkel), c = Math.cos(this.vinkel), dx = h ? 1.9 : -1.9;
    let dz = 7;
    for (; dz > 0.6; dz -= 0.1) {
      const langs = dx * s + dz * c, tvars = dx * c - dz * s;
      if (Math.hypot(langs - klam(langs, -bak, fram), tvars - klam(tvars, -halv, halv)) < 0.95) break;
    }
    return [this.x + dx, this.z + dz];
  }
  /** Var hundarna sitter, i maskinens egna mått: höger, upp och framåt. På plogen står man i dess egen riktning. */
  sate(roll: 'kor' | 'redskap'): [number, number, number] {
    const upp = this.arm;
    if (this.m.typ === 'traktor') {
      if (roll === 'kor') return [0, 2.86, -1.42];
      if (!this.plog) return [-0.1, 3.03, 1.5];
      const led = vrid(this.plogvinkel, this.vinkel);
      return [-Math.sin(led) * SKAR, 1.02 + upp * LYFT, -LED - Math.cos(led) * SKAR];
    }
    if (this.m.typ === 'lastare') return roll === 'kor' ? [0, LASTSATE, -1.5] : [0, 2.5 + upp * 0.35, 1.1];
    return roll === 'kor' ? [-0.95, 3.5, 0.2] : [0.95, 2.85, -0.6];
  }
  private roll(h: 0 | 1) {
    return h === this.kor ? ('kor' as const) : ('redskap' as const);
  }
  /** Samma plats i världen. Under bytet flyger hundarna i en båge över varandra. */
  plats(i: 0 | 1): [number, number, number] {
    const nu = this.sate(this.roll(i));
    let [x, y, z] = nu;
    if (this.byter > 0) {
      const f = klam(1 - this.byter / M.byt, 0, 1), fran = this.sate(this.roll(i ? 0 : 1)), g = f * f * (3 - 2 * f);
      [x, y, z] = [0, 1, 2].map((n) => fran[n] + (nu[n] - fran[n]) * g);
      y += Math.sin(f * Math.PI) * (i ? 2 : 1.1);
      x += Math.sin(f * Math.PI) * (i ? 0.9 : -0.9);
    }
    const s = Math.sin(this.vinkel), c = Math.cos(this.vinkel);
    return [this.x + x * c + z * s, y, this.z - x * s + z * c];
  }
  /** Åt vilket håll hunden är vänd. */
  blick(i: 0 | 1) {
    return this.plog && this.roll(i) === 'redskap' ? this.plogvinkel : this.vinkel;
  }
}
