import RAPIER from '@dimforge/rapier3d-compat';
import { INST } from '../installningar';
import { yta } from '../varldar/yta';
import { bon, fullt, iBoet, JORD, SKAL, skalX, kanter, lostaFore, sparadSkal, sparatGodis, type Bana, type Block, type Blomma, type Moment, type Morot, type Port, type Skal, type Tung } from './bana';
import { Fallet, Rullmark, type Lada, type Rundel } from './bumling';
import { holmkroppar } from './fotstenar';
import { indraget, kant, paOn } from './kusten';
import { hoghorn, maskinhogar, type Hog } from './hogar';
import { MaskinLage, PLOGSTEN, PROPP, SLAG, type MaskinHandelse } from './maskiner';
import { SnigelLage } from './snigel';
import { bitarna, inne } from './strand';
import type { Styrning } from './styrning';
import { Tummen } from './tummen';
import { Frukterna } from './frukter';
import type { Kraft, Byggare, Tillagg } from './tillagg';
import { Vallning, type VallHandelse } from './vallning';
import { VippLage } from './vippa';

export interface Kropp {
  radie: number;
  hojd: number;
}
/** Det reglerna behöver veta om en karaktär. */
export interface HundTyp {
  kropp: Kropp;
  /** Så högt hunden hoppar, i meter. */
  hopphojd: number;
  formaga: 'skall' | 'klibb';
  storlek: 'liten' | 'stor';
}
export interface HundLage {
  x: number;
  y: number;
  z: number;
  /** Fart i marken, m/s. */
  vx: number;
  vz: number;
  vy: number;
  vinkel: number;
  paMarken: boolean;
  /** Räknare som grafiken kan följa. */
  antalHopp: number;
  antalFormaga: number;
  antalGrav: number;
  antalRull: number;
  hallerFormaga: boolean;
  /** Det hunden håller fast, eller tomt. */
  fast: string;
  /** Den håller i det med munnen, med nosen mot det. Annars är det svansen. */
  mun?: boolean;
  /** Hur många gånger den har bitit i något. */
  antalBett?: number;
  knuffar: boolean;
  /** Sekunder kvar i bubblan. */
  bubbla: number;
  /** Det hunden åker på: 'humla', 'rullen' eller båtens och maskinens id. Tomt när den springer själv. */
  ombord: string;
  /** Hur långt hunden har slagit runt i luften, i radianer. */
  snurr: number;
  /** Smyger med magen nära marken, från 0 till 1. */
  smyg?: number;
  /** Klättrar uppför något brant, från 0 till 1. Sätts på nytt i varje steg. Väggen är en halv kroppshöjd framför hunden, och nosen pekar uppåt. */
  klattrar?: number;
  /** Radien på stammen den klättrar i. Utan radie är det en plan vägg. */
  famn?: number;
  /** Vriden i bildens plan runt tassarna, i radianer. För den som går på något runt eller gungar. */
  lutar?: number;
  /** Så högt över det runda är tassarna, när `lutar` används. */
  over?: number;
  /** Ruskar på sig, från 0 till 1. Sätts på nytt i varje steg av den som har blött ner den. */
  skakar?: number;
  /** Så stor är den just nu, gånger det vanliga. Bara när en kraft gör den större eller mindre. */
  skala?: number;
  /** Så länge den har druckit ur en vattenskål, i sekunder, eller noll. */
  dricker: number;
  /** Numret på skålen den dricker ur eller nyss drack ur, eller -1 när den har gått därifrån. */
  skal: number;
}
export type Handelse = { typ: 'dubbel' | 'glimt' | 'klunk' | 'bett' | 'skall' | 'klibb' | 'blomma' | 'plums' | 'torrt' | 'bubbla' | 'plask' | 'knuffklar' | 'port' | 'morot' | 'godis' | 'ben' | 'skal' | 'studs' | 'groda' | 'valter' | 'brister' | 'pol' | 'grav' | 'fynd' | 'rulla' | 'ombord' | 'duns' | 'landat' | 'avfard' | 'sak' | 'yl' | 'kross' | 'avstigning' | 'spricker' | 'svep' | 'small' | 'sats' | 'lyfter' | 'skakar' | 'kastas' | 'kullerbytta' | 'snigelin' | 'skalduns' | 'snigelut' | 'snigelhaller' | 'skalnere' | 'undan' | 'rullar' | 'kantar' | 'stenplask' | 'stenbotten' | 'skott' | 'vaknar' | 'storstuds' | 'bro' | 'paplats' | 'vipp' | 'vippkast' | 'mumsar' | 'kraftslut' | MaskinHandelse | VallHandelse | `${'tradgard' | 'aker' | 'skog' | 'hav' | 'fabrik' | 'fjall' | 'rymd' | 'oken' | 'dino' | 'kontor'}:${string}`; x: number; y: number; z: number; hund?: number; /** Vilken i ordningen, när det finns flera likadana. */ nr?: number };

/** Det som räknas som att spelarna har kommit vidare. Då dröjer det innan hjälpen kommer. */
/** Hur djupt jättepumpan ligger i jorden, räknat i dess egen radie. Bara en tredjedel sticker upp, tills traktorn drar loss den. */
const NERGRAVD = 1.36;
const FRAMSTEG = new Set<Handelse['typ']>(['dubbel', 'knuffklar', 'morot', 'godis', 'ben', 'skal', 'valter', 'bro', 'grav', 'fynd', 'plask', 'avfard', 'landat', 'lyfter', 'sak', 'undan', 'skott', 'vaknar', 'paplats', 'vippkast', 'motor', 'skop', 'lass', 'tipp', 'rortag', 'rorlagt', 'ryck', 'jordtipp', 'maskinklar', 'brister', 'flotte', 'kross', 'avstigning', 'farinne', 'vagoppen']);

/** Det som sparas vid en vattenskål. */
export interface Sparat {
  v: 2;
  bana: string;
  skal: number;
  losta: string[];
  godis: number[];
  ben: number[];
  klar: boolean;
  /** Så många små ben låg i banan när det sparades. Saknas det var de hundra. */
  antal?: number;
  /** Så många skålar hade kapitlet då. */
  skalar?: number;
}

const { rorelse: R, steg: DT, forma: F } = INST;
/** Luft mellan hunden och marken som Rapier behöver för att räkna stabilt. */
const HUVUD_R = 0.6; // snigelns huvud
const GLIPA = 0.05;
/** Så högt över vattnet ligger en sten eller båtens däck, räknat från marken. */
const BATDACK = 0.25;
const DJUP = -2.2; // så långt ner i vattnet innan bubblan kommer
const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Ärtskidan som välter: grodan landar på toppen, och sedan faller den allt fortare. Vinkeln i varje steg tills den ligger ner. */
export const FALL = (() => {
  const ut = Array.from({ length: Math.round(0.475 / DT) }, () => -0.1);
  for (let v = -0.1, fart = 0; v < Math.PI / 2; ut.push(Math.min(v, Math.PI / 2))) (fart += (0.7 + Math.sin(Math.max(0.1, v)) * 6) * DT), (v += fart * DT);
  return ut;
})();
/** Så högt över gräset stannar humlan när den har landat. Där börjar också avskedet i bilden. */
export const LANDAR = 1.3;
/** Så långt har båten kvar när bogen slår i vattnet. */
const PLASK = 1.7;
/** Jämn fart med mjuk start och mjukt stopp. ramp är hur stor del av tiden var och en av dem tar. */
const jamnt = (t: number, ramp: number) => { const k = 2 * ramp * (1 - ramp); return t < ramp ? (t * t) / k : t > 1 - ramp ? 1 - (1 - t) ** 2 / k : (t - ramp / 2) / (1 - ramp); };
/** Så nära sin plats glider krukan dit av sig själv. */
const SUGER = 1;

interface Fast { form: RAPIER.Collider }
/** dragen: sekunder som någon har hållit i dess ranka. */
export interface BlommaLage { b: Blomma; kvar: number; haller: boolean; dx: number; dragen: number }
/** grodTid räknar ner till grodans nästa hopp, när någon har skällt på den. */
export interface TungLage { t: Tung; x: number; z: number; f: number; klar: boolean; knuffas: boolean; grodTid: number | null; /** Hur långt båten har åkt, från 0 till 1. */ over: number; vx: number; vz: number; /** Hur långt stenen har rullat sedan den senast dunsade. */ rullat: number; /** Rullade i vattnet. */ borta: boolean; /** På väg över kanten och ner på botten. */ fallet: Fallet | null; sparr: Lada[]; /** Så många steg har den fallit, se `FALL`. */ fall: number; /** Farten när den glider av sig själv. */ fart: number; /** Den har hittat platsen där den passar. */ last: boolean; /** Den som bor i skalet. */ snigel: SnigelLage | null; /** Båten: hur långt åt sidan den är, hur mycket den lutar (−1 till 1) och åt vilket håll var och en lutar sig. */ bat: { sida: number; lut: number; vill: [number, number] } }
export interface PortLage { p: Port; oppen: boolean; last: boolean; tryckt: boolean }
/** En jordhög med ett ben i. Hundarna gräver var sin halva, den lilla till vänster och den stora till höger, och tag räknar vars och ens tag. tid räknar ner medan benet flyger upp. */
export interface JordLage { godis: number; x: number; z: number; tag: [number, number]; tid: number; klar: boolean }
/** Vad handlingsknappen gör just nu. */
export type Handling = { typ: 'formaga' | 'rulla' } | { typ: 'stigpa'; id: string } | { typ: 'egen'; id: string; bett?: { x: number; z: number; y?: number } } | { typ: 'grav'; x: number; z: number; jord?: JordLage; morot?: MorotLage; propp?: MaskinLage };
/** tag räknar vars och ens tag när den grävs fram. */
export interface MorotLage { m: Morot; vuxen: number; tag: [number, number] }
/** Så hög är jordhögen över moroten som ska grävas fram. */
export const MOROTHOG = 0.5;
/** En hoppsvamp kastar mjukare än ett vanligt hopp, så att man hinner styra. */
const LATT = 0.5;

/** Fysiken startas en enda gång. Startas den två gånger samtidigt pekar den förstas former på fel minne. */
let motorn: Promise<void> | undefined;
/** Fysikmotorn är en egen fil i bygget (se vite.config.ts). Sidan ber om den så fort den öppnas, och tappas nätet just då provar den igen tills det går. */
export const hamtaMotorn = (): Promise<void> =>
  (motorn ??= RAPIER.init().catch(() => new Promise<void>((klar) => setTimeout(klar, 1000)).then(() => ((motorn = undefined), hamtaMotorn()))));

/** Spelreglerna, helt utan bild. Samma styrning ger alltid samma resultat. */
export class Varld {
  readonly hundar: [HundLage, HundLage];
  stegNr = 0;
  private readonly tummar = [new Tummen(), new Tummen()] as const;
  /** Hoppar själv vid kanter och hinder. Bara datorns hund gör det, spelarna hoppar själva. */
  readonly auto: [boolean, boolean] = [false, false];
  handelser: Handelse[] = [];

  readonly blommor: BlommaLage[];
  readonly tunga: TungLage[];
  readonly portar: PortLage[];
  readonly vippor: VippLage[];
  readonly morotter: MorotLage[];
  readonly jord: JordLage[];
  /** Vilka plattor som är nertryckta, och vilken morot vattnet går till, eller -1. */
  readonly kanna = { tryckt: [] as boolean[], mal: -1 };
  /** Hoppsvamparna som båda har studsat på tillsammans. De kastar högt för alla efter det. */
  readonly vakna: Set<number> = new Set();
  /** sats räknar upp innan den lyfter och kast ner medan den skakar av sig hundarna. skak är hur mycket den lutar just då. */
  readonly humla = { x: 0, y: 0, z: 0, flyger: false, framme: false, fastnat: 0, /** Så många gånger den har stannat vid något som var i vägen. För varje gång kommer hjälpen fortare. */ missar: 0, vid: 0, aterigen: 0, fart: 0, tid: 0, sats: 0, kast: 0, skak: 0 };
  /** Den enda spelaren, när datorn har den andra hunden. Då styr spelaren humlan åt alla håll. */
  ensam: 0 | 1 | null = null;
  readonly maskiner: MaskinLage[];
  readonly vallningar: Vallning[];
  /** Jättepumpan. rullat är hur långt den har rullat i meter, och sida hur fort den går åt sidan. */
  readonly rull = { x: 0, y: 0, z: 0, fart: 0, sida: 0, rullat: 0, /** Riktningen den rullar åt: 0 är rakt fram och plus är åt höger. */ vinkel: 0, /** Farten som är kvar av grävmaskinens slag, från 1 till 0. */ small: 0, /** Hur långt den har kommit på vägen in i skogen, från 0 till 1. */ undan: 0, /** Sekunder sedan den smällde in i trädet, högst nio. */ krasch: 0, rullar: false, framme: false, fastnat: 0, missar: 0, springer: [false, false] as [boolean, boolean], /** Åt vilket håll var och en vill, från -1 till 1. */ vill: [0, 0] as [number, number], krossat: new Set<number>(), forr: { x: 0, y: 0, z: 0, rullat: 0 } };
  /** Reglerna som bara det här kapitlet har. */
  readonly egna: Tillagg;
  readonly godis: Set<number> = new Set();
  readonly ben: Set<number> = new Set();
  skal = 0;
  sakHittad = false;
  klar = false;
  /** Sekunder sedan något löstes. */
  utanFramsteg = 0;

  /** Alla hopp tar lika lång tid. Hundens hopphöjd ger farten uppåt och hur tungt den faller. Banan kan göra dem högre och längre. */
  private readonly luftTid: number;
  private varld: RAPIER.World;
  private styrning: RAPIER.KinematicCharacterController;
  private inre: { kropp: RAPIER.RigidBody; form: RAPIER.Collider; mitt: number; buffert: number; kant: number; vila: number; trygg: [number, number, number]; upptagen: number; mal: [number, number, number] | null; ylTid: number; drack: { skal: number; tid: number }; kvarILuft: number; tak: number; hang: number; kilad: number; slog: number; /** Riktningen hunden knuffar åt och en punkt mitt bakom saken. */ knuff: [number, number, number, number, number] | null; /** En sten som rullar puttar hunden framför sig. */ skjuts: [number, number]; /** Hur tungt hunden faller, under ett kast från en hoppsvamp. */ latt: number; /** Farten uppåt när gungbrädan kastade i väg hunden. Då slår den en volt på vägen. */ volt: number; /** Hoppet upp på en maskin eller ner från den: var det började, var det slutar och hur långt det är kommet. */ sprang: { fran: [number, number, number]; till: [number, number, number] | null; f: number; hojd?: number; tid?: number; varv?: number } | null; /** Har nyss släppts ur bubblan, och spaken har hållits sedan dess. */ /** Sekunder kvar som datorns hund går in från kanten. */ inat: number; /** Hållet hunden vänder sig åt medan den gräver. */ vand: number | null; /** Hur hunden senast flyttades, vad den försökte, medelvägen och hur många gånger i rad det har gått fram och tillbaka. */ gnager: { fick: [number, number]; ville: [number, number]; medel: [number, number]; antal: number }; blot: boolean | [number, number] }[];
  private baraStor = new Set<number>();
  private blomForm: (Fast | null)[];
  private tungForm: Fast[];
  /** Snigelns huvud, som ingen springer igenom så länge det är ute. */
  private huvudForm: (Fast | null)[];
  private broForm: (Fast | null)[];
  private portForm: Fast[];
  private morotForm: Fast[];
  private jordForm: Fast[][];
  private vippForm: Fast[];
  private maskinForm: Fast[][];
  private maskinBro: (Fast | null)[];
  /** Den stora jordhögen sist i kanalen, i lager som hundarna kan kliva upp på. */
  private proppForm: Fast[][];
  /** Stenarna i traktorns spår. De går att gå på, både där de sitter och där de hamnar. */
  private stenForm: Fast[][];
  private maskinStang: (Fast | null)[];
  /** Högarna av jord och grus vid maskinerna: en kropp för varje läge, och bara den som gäller är på. */
  private hogar: { q: Hog; former: (Fast | null)[]; lage: number }[];
  private vagForm: Fast[];
  private rullForm: Fast | null = null;
  private lostVidSkal: string[] = [];
  private rullmark: Rullmark;
  private momentNr = -1;
  private framsteg = false;
  /** Så långt fram har den främsta hunden kommit. */
  private langst = 1e9;
  private grodTid = 0;

  static async skapa(hundar: readonly [HundTyp, HundTyp], bana: Bana = yta, sparat?: Sparat | null) {
    await hamtaMotorn();
    return new Varld(hundar, bana, sparat ?? null);
  }

  /** Hundarna som de är just nu. En kraft kan ändra dem en stund. */
  readonly typer: readonly [HundTyp, HundTyp];
  private readonly vanliga: readonly [HundTyp, HundTyp];
  /** Frukterna på marken och krafterna de ger. */
  readonly frukt: Frukterna;
  private readonly krafter: [Kraft | null, Kraft | null] = [null, null];
  private constructor(typer: readonly [HundTyp, HundTyp], readonly bana: Bana, fran: Sparat | null) {
    const sparat = fran && bana.skalar.length ? { ...fran, skal: sparadSkal(bana, fran) } : fran;
    this.luftTid = (R.hopplangd / R.fart) * (bana.tyngd?.tid ?? 1);
    this.vanliga = [0, 1].map((i) => ({ ...typer[i], hopphojd: typer[i].hopphojd * (bana.tyngd?.hojd ?? 1) })) as [HundTyp, HundTyp];
    this.typer = [...this.vanliga];
    const v = (this.varld = new RAPIER.World({ x: 0, y: 0, z: 0 }));
    v.timestep = DT;
    const lada = (x: number, y: number, z: number, a: number, b: number, c: number) => ({ form: v.createCollider(RAPIER.ColliderDesc.cuboid(a, b, c).setTranslation(x, y, z)) });
    const block = (b: Block) => {
      if (b.slutt !== undefined) return { form: v.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array([-1, 1].flatMap((s) => [[b.topp, 1], [b.slutt!, -1], [b.topp - b.h, 1], [b.topp - b.h, -1]].flatMap(([y, d]) => { const [c, n] = [Math.cos(b.vrid ?? 0), Math.sin(b.vrid ?? 0)], x = (s * b.b) / 2, z = (d * b.d) / 2; return [b.x + x * c + z * n, y, b.z - x * n + z * c]; }))))!) };
      const q = lada(b.x, b.topp - b.h / 2, b.z, b.b / 2, b.h / 2, b.d / 2);
      if (b.vrid) q.form.setRotation({ x: 0, y: Math.sin(b.vrid / 2), z: 0, w: Math.cos(b.vrid / 2) });
      return q;
    };
    const rund = (x: number, topp: number, z: number, r: number, h: number, pa: boolean) => {
      const form = v.createCollider(RAPIER.ColliderDesc.cylinder(h / 2, r).setTranslation(x, topp - h / 2, z));
      form.setEnabled(pa);
      return { form };
    };
    for (const [n, b] of bana.block.entries()) {
      for (const q of holmkroppar(b, n)) rund(q.x, q.topp, q.z, q.r, q.topp + 0.2, true);
      if (b.strand) {
        // En ö med egen form: en stor låda i mitten och en krans av bitar ut till kanten.
        const { mitt: [x0, x1, z0, z1], krans } = bitarna(b);
        lada((x0 + x1) / 2, b.topp - b.h / 2, (z0 + z1) / 2, (x1 - x0) / 2, b.h / 2, (z1 - z0) / 2);
        for (const horn of krans) { const form = RAPIER.ColliderDesc.convexHull(new Float32Array(horn.flatMap(([x, z]) => [x, b.topp, z, x, b.topp - b.h, z]))); if (form) v.createCollider(form); }
        continue;
      }
      if (b.typ !== 'mark') {
        const f = b.rund ? rund(b.x, b.topp, b.z, b.b / 2, b.h, true) : block(b);
        if (b.typ === 'hal') this.baraStor.add(f.form.handle);
        continue;
      }
      // Den kurvade stranden: halvmetersbreda remsor som sticker ut från marken, eller slutar innanför kanten där hörnen är rundade.
      const fri = kanter(bana, b), [ff, fb] = [fri.fram ? indraget(b, 1) : 0, fri.bak ? indraget(b, -1) : 0];
      lada(b.x, b.topp - b.h / 2, b.z + (fb - ff) / 2, b.b / 2, b.h / 2, (b.d - ff - fb) / 2);
      for (const [s, ja, in_] of [[1, fri.fram, ff], [-1, fri.bak, fb]] as const)
        for (let x = -b.b / 2; ja && x < b.b / 2 - 0.01; x += 0.5) {
          const z = b.z + (s * b.d) / 2, inre = z - s * (in_ + 1), horn = [[x, inre], [x + 0.5, inre], [x + 0.5, z + s * kant(bana, z, b.x + x + 0.5)], [x, z + s * kant(bana, z, b.x + x)]] as const;
          if (Math.max(s * (horn[2][1] - z), s * (horn[3][1] - z)) < 0.02 - in_) continue;
          const form = RAPIER.ColliderDesc.convexHull(new Float32Array(horn.flatMap(([hx, hz]) => [b.x + hx, b.topp, hz, b.x + hx, b.topp - b.h, hz])));
          if (form) v.createCollider(form);
        }
    }
    const zM = (bana.zMin + bana.zMax) / 2, zL = (bana.zMax - bana.zMin) / 2;
    for (const s of [-1, 1]) {
      lada(s * (bana.bredd / 2 + 0.5), 10, zM, 0.5, 20, zL + 1);
      lada(0, 10, zM + s * (zL + 0.5), bana.bredd, 20, 0.5);
    }
    if (bana.kanna) rund(bana.kanna.x, 5, bana.kanna.z, bana.kanna.r, 6, true);
    for (const q of bana.runda) rund(q.x, q.h, q.z, q.r, q.h, true);
    for (const { rep } of bana.vallningar) rund(rep.x, 0.7, rep.z, 0.3, 0.7, true); // spaken
    for (const h of bana.hyss) if (h.typ === 'svamp') rund(h.x, 0.6, h.z, h.r, 1, true);
    // Skålen är två låga trappsteg, så att hundarna springer upp på den utan att hoppa.
    for (const s of bana.skalar) {
      rund(skalX(s), s.y + SKAL.hojd / 2, s.z, SKAL.nere, SKAL.hojd / 2, true);
      rund(skalX(s), s.y + SKAL.hojd, s.z, SKAL.uppe, SKAL.hojd, true);
    }

    // Kapitlets egna pussel före skålen är gjorda. Känner sparningen inte till alla är den från tiden innan kapitlet byggdes om.
    const fore = sparat && bana.skalar.length ? lostaFore(bana, sparat.skal) : [], gammal = fore.some((id) => !sparat!.losta.includes(id));
    const losta = new Set(sparat?.losta);
    this.blommor = bana.blommor.map((b) => ({ b, kvar: 0, haller: false, dx: 0, dragen: 0 }));
    this.blomForm = bana.blommor.map((b) => (b.tulpan ? null : rund(b.x, b.y, b.z, b.r, 0.4, false)));
    this.rullmark = new Rullmark(bana);
    // En sparning från tiden innan snigeln eller fåren fanns är förbi dem om skålen ligger på andra sidan.
    const forbi = (z: number) => (bana.skalar[klam(sparat?.skal ?? 0, 0, bana.skalar.length - 1)]?.z ?? 99) < z;
    this.tunga = bana.tunga.map((t) => {
      const k = losta.has(t.id) || (!!t.snigel && forbi(t.z)), [x, z] = k ? (t.snigel ? t.plats! : t.farja ?? t.till) : [t.x, t.z];
      return { snigel: t.snigel ? new SnigelLage(k) : null, t, x, z, f: k ? 1 : 0, klar: k, knuffas: false, grodTid: null, over: k ? 1 : 0, vx: 0, vz: 0, rullat: 0, borta: false, fallet: null, sparr: k && t.fri ? this.rullmark.hacken(t.x, t.z) : [], fall: k ? FALL.length : 0, fart: 0, last: k && !!t.snigel, bat: { sida: 0, lut: 0, vill: [0, 0] } };
    });
    this.tungForm = this.tunga.map((q) => rund(q.x, this.skaltopp(q), q.z, q.t.r, q.t.h, true));
    // Den som rullar i vattnet av sig själv ligger redan på botten när man börjar längre fram.
    this.tunga.forEach((q, n) => {
      if (!q.klar || !q.t.sluttar) return;
      const f = (q.fallet = this.rullmark.over(q, q.t)), { form } = this.tungForm[n];
      while (!f.nere) f.steg(q);
      q.borta = true;
      form.setRadius(0.75);
      form.setTranslation({ x: q.x, y: Fallet.topp - q.t.h / 2, z: q.z });
    });
    this.huvudForm = this.tunga.map((q) => (q.t.snigel ? rund(q.x + q.t.snigel.huvud[0], 2, q.z + q.t.snigel.huvud[1], HUVUD_R, 2, !q.klar) : null));
    this.broForm = bana.tunga.map((t) => (t.bro ? block(t.bro) : null));
    this.tunga.forEach((q, i) => {
      this.broForm[i]?.form.setEnabled(q.klar);
      if (q.klar) this.tungFramme(i);
    });
    this.vippor = bana.vippor.map((q) => new VippLage(q));
    this.vippForm = this.vippor.map(({ v: q }) => lada(q.x, q.hojd - 0.1, q.z, q.l, 0.1, q.b / 2));
    this.vippor.forEach((_, n) => this.vridVipp(n));
    this.portar = bana.portar.map((p, i) => ({ p, oppen: losta.has(`port${i}`), last: losta.has(`port${i}`), tryckt: false }));
    this.portForm = bana.portar.map((p) => block(p.block));
    this.portar.forEach((p, i) => this.portForm[i].form.setEnabled(!p.oppen));
    this.morotter = (bana.kanna?.morotter ?? []).map((m, i) => ({ m, vuxen: losta.has(`morot${i}`) ? 1 : 0, tag: [0, 0] }));
    this.morotForm = this.morotter.map((q) => rund(q.m.x, this.morottopp(q), q.m.z, q.m.r, q.m.topp, q.vuxen >= 1 || q.m.hur === 'grav'));
    if (bana.humla) Object.assign(this.humla, { x: bana.humla.x, y: bana.humla.y, z: bana.humla.z });
    if (sparat) sparatGodis(bana, sparat).forEach((g) => this.godis.add(g));
    sparat?.ben.forEach((g) => g < bana.ben.length && this.ben.add(g));
    // Ett ben som redan är taget har lämnat ett hål efter sig.
    this.jord = bana.godis.flatMap((g, n) => (g.jord ? [{ godis: n, x: g.x, z: g.z, tag: [0, 0], tid: 0, klar: this.godis.has(n) }] : []));
    this.jordForm = this.jord.map((j) => [-1, 1].map((sida) => rund(j.x + sida * JORD.r * 0.4, JORD.hojd, j.z, JORD.r * 0.5, JORD.hojd, !j.klar)));
    this.skal = klam(sparat?.skal ?? 0, 0, Math.max(0, bana.skalar.length - 1));
    // Efter humlans resa står den kvar där den landade.
    if (losta.has('humla') && bana.humla) Object.assign(this.humla, { framme: true, x: 4, y: 0.4, z: bana.humla.slut - 2 });

    this.maskiner = bana.maskiner.map((m) => new MaskinLage(m, this.med(m.kor), losta.has(m.id)));
    this.maskinForm = this.maskiner.map((q) => q.kropp().map(([x, z, r, h]) => rund(x, h, z, r, h, true)));
    this.maskinBro = bana.maskiner.map((m, n) => { const f = m.bro ? block(m.bro) : null; f?.form.setEnabled(this.maskiner[n].klar); return f; });
    this.maskinStang = bana.maskiner.map((m, n) => { const f = m.stang ? block(m.stang) : null; f?.form.setEnabled(!this.maskiner[n].klar); return f; });
    this.proppForm = bana.maskiner.map((m) => (m.propp ? [1, 2, 3, 4].map((k) => rund(m.propp![0], 0.29 * k, m.propp![1], PROPP.r * (1.1 - 0.24 * k), 0.29, true)) : []));
    this.stenForm = this.maskiner.map((q) => q.stenar.map(() => rund(0, PLOGSTEN.hojd, 0, PLOGSTEN.r * 0.8, PLOGSTEN.hojd, true)));
    this.maskiner.forEach((_, n) => (this.flyttaKropp(n), this.proppen(n), this.stenarna(n)));
    this.hogar = maskinhogar(bana, this.maskiner).map((q) => ({
      q, lage: -1, former: q.lagen.map(([bredd, hojd]) => (hojd < 0.1 ? null : { form: v.createCollider(RAPIER.ColliderDesc.convexHull(q.horn?.(bredd, hojd) ?? hoghorn(q, bredd, hojd))!.setTranslation(q.x, 0, q.z)) })),
    }));
    this.hogarna();
    this.vallningar = bana.vallningar.map((q) => new Vallning(q, losta.has(q.id) || forbi(q.grind.z)));
    this.vagForm = bana.vallningar.map((q, n) => { const f = block(q.vag); f.form.setEnabled(!this.vallningar[n].klar); return f; });
    if (bana.rull) {
      this.rull.framme = losta.has('rullen');
      this.rull.undan = +this.rull.framme;
      this.rull.krasch = this.rull.undan * 9;
      this.rullForm = rund(bana.rull.x, bana.rull.r * 2, bana.rull.z, bana.rull.r * 0.8, bana.rull.r * 2, true);
      this.pumpan();
    }

    const bygg: Byggare = {
      block,
      rund,
      lost: (id) => losta.has(id) || fore.includes(id),
      gammal,
      hand: (...h) => this.hand(...h),
      framsteg: () => (this.framsteg = true),
      skjuts: (i, vx, vz) => ((this.inre[i].skjuts[0] += vx), (this.inre[i].skjuts[1] += vz)),
      glid: (i, x, y, z) => {
        const { form } = this.inre[i], van = this.inre[i ? 0 : 1].form.handle, liten = this.typer[i].storlek === 'liten';
        this.styrning.computeColliderMovement(form, { x, y, z }, undefined, undefined, (c) => c.handle !== van && !(liten && this.baraStor.has(c.handle)));
        return { ...this.styrning.computedMovement(), mark: this.styrning.computedGrounded() };
      },
      knapp: (i, s) => this.formaga(this.hundar[i], i, s),
      lyft: (i) => (this.inre[i].tak = Infinity),
      golv: (x, y, z) => this.stralNer(0, x, z, y),
    };
    this.egna = bana.egna?.skapa(this, bygg) ?? {};
    this.frukt = new Frukterna(this, bana.frukter ?? [], (typ, x, y, z, hund, nr) => this.hand(typ, x, y, z, hund, nr));

    this.lostVidSkal = this.losta();

    this.styrning = v.createCharacterController(GLIPA);
    this.styrning.setNormalNudgeFactor(0.001);
    this.styrning.enableAutostep(0.3, 0.2, true);
    this.styrning.enableSnapToGround(0.2);
    this.styrning.setMaxSlopeClimbAngle((50 * Math.PI) / 180);

    const s = bana.skalar[this.skal];
    const [sx, sy, sz] = s ? [s.x, s.y, s.z] : bana.start;
    const avst = bana === yta ? 2 : 1.6;
    const lagen = typer.map((_, i): HundLage => ({ x: sx + (i ? avst : -avst), y: sy, z: sz, vx: 0, vy: 0, vz: 0, vinkel: bana === yta ? 0 : Math.PI, paMarken: true, antalHopp: 0, antalFormaga: 0, antalGrav: 0, antalRull: 0, hallerFormaga: false, fast: '', knuffar: false, bubbla: 0, ombord: '', snurr: 0, dricker: 0, skal: s ? this.skal : -1 }));
    this.hundar = lagen as [HundLage, HundLage];
    this.inre = typer.map(({ kropp: k }, i) => {
      const mitt = k.hojd / 2 + GLIPA;
      const kropp = v.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(lagen[i].x, sy + mitt, sz));
      const form = v.createCollider(RAPIER.ColliderDesc.capsule(Math.max(0.01, k.hojd / 2 - k.radie), k.radie), kropp);
      return { kropp, form, mitt, buffert: 0, kant: 0, vila: 0, trygg: [lagen[i].x, sy, sz], upptagen: 0, mal: null, ylTid: -99, drack: { skal: -1, tid: 0 }, kvarILuft: 0, tak: Infinity, hang: 0, kilad: 0, slog: 0, knuff: null, skjuts: [0, 0], latt: 1, sprang: null, volt: 0, inat: 0, blot: false, vand: null, gnager: { fick: [0, 0], ville: [0, 0], medel: [0, 0], antal: 0 } };
    });
    v.step();
  }

  private tyngd(hopphojd: number) {
    return (8 * hopphojd) / this.luftTid ** 2;
  }
  /** Hunden med en viss förmåga. Banorna frågar efter förmåga, aldrig efter namn. */
  med(formaga: 'skall' | 'klibb'): 0 | 1 {
    return this.typer[0].formaga === formaga ? 0 : 1;
  }
  tung(id: string) {
    return this.tunga.find((t) => t.t.id === id)!;
  }
  maskin(id: string) {
    return this.maskiner.find((q) => q.m.id === id)!;
  }
  vallning(id: string) {
    return this.vallningar.find((q) => q.v.id === id)!;
  }
  /** Runda saker som står i vägen just nu: x, z och radie. */
  runt(): [number, number, number][] {
    const b = this.bana.rull;
    return [
      ...this.bana.runda.map((q): [number, number, number] => [q.x, q.z, q.r]),
      ...this.maskiner.flatMap((q) => [...q.kropp().map(([x, z, r]): [number, number, number] => [x, z, r]), ...(q.m.hinder ?? []).map((h): [number, number, number] => [h.x, h.z, h.r])]),
      ...this.vallningar.flatMap((q) => q.runt),
      ...(b && !this.rull.rullar ? [[this.rull.x, this.rull.z, b.r * 0.8] as [number, number, number]] : []),
      ...(this.bana.kanna ? [[this.bana.kanna.x, this.bana.kanna.z, this.bana.kanna.r] as [number, number, number]] : []),
      ...(this.egna.runt?.() ?? []),
      ...this.tunga.flatMap((q) => (q.t.fri && !q.borta && !q.snigel?.sjunk ? [[q.x, q.z, q.t.r] as [number, number, number]] : [])),
      // Snigelns huvud, när den tittar ut. Mellan det och skalet är det trångt.
      ...this.tunga.flatMap(({ x, z, t: { snigel } }, n) => (snigel && this.huvudForm[n]!.form.isEnabled() ? [[x + snigel.huvud[0], z + snigel.huvud[1], HUVUD_R] as [number, number, number]] : [])),
    ];
  }
  /** Sover den, väntar den på en annan maskin? */
  vaken(q: MaskinLage) {
    return !q.m.efter || this.maskin(q.m.efter).klar;
  }
  blomma(id: string) {
    return this.blommor.find((b) => b.b.id === id)!;
  }
  /** Var spelarna är i berättelsen: det första momentet som inte är löst. */
  moment(): Moment | null {
    return this.bana.moment.find((m) => !m.extra && !m.klar(this)) ?? null;
  }
  private hand(typ: Handelse['typ'], x: number, y: number, z: number, hund?: number, nr?: number) {
    if (FRAMSTEG.has(typ)) this.framsteg = true;
    if (this.handelser.length > 60) this.handelser.shift();
    this.handelser.push({ typ, x, y, z, hund, nr });
  }

  private losta() {
    const losta = this.tunga.filter((t) => t.klar).map((t) => t.t.id);
    this.portar.forEach((p, i) => p.last && losta.push(`port${i}`));
    this.morotter.forEach((m, i) => m.vuxen >= 1 && losta.push(`morot${i}`));
    if (this.humla.framme) losta.push('humla');
    this.maskiner.forEach((q) => q.klar && losta.push(q.m.id));
    this.vallningar.forEach((q) => q.klar && losta.push(q.v.id));
    if (this.rull.framme) losta.push('rullen');
    losta.push(...(this.egna.losta?.() ?? []));
    return losta;
  }
  /** Godis och guldben sparas direkt. Pusslen sparas som de var vid den senaste vattenskålen. */
  sparning(): Sparat {
    const tal = (s: Set<number>) => [...s].sort((a, b) => a - b);
    return { v: 2, bana: this.bana.id, skal: this.skal, losta: this.lostVidSkal, godis: tal(this.godis), ben: tal(this.ben), klar: this.klar, antal: this.bana.godis.length, skalar: this.bana.skalar.length };
  }
  /** Så många ben har de samlat ihop. Ett stort guldben är värt flera, men det blir aldrig fler än det finns i kapitlet. */
  get samlat() {
    return Math.min(fullt(this.bana), this.godis.size + this.ben.size * INST.guldben);
  }
  /** Ligger godiset eller guldbenet framme, eller håller kapitlets egna regler inne det än så länge? */
  finns(vad: 'godis' | 'ben', nr: number) {
    return this.egna.finns?.(vad, nr) ?? true;
  }
  /** Höjden på det som finns rakt under hunden, eller null över vatten. */
  under(i: 0 | 1) {
    const h = this.hundar[i], y = this.stralNer(i, h.x, h.z, h.y + 0.3);
    return y === null || y < -0.5 ? null : y;
  }

  /** Ett fast steg på 1/60 sekund. */
  steg(tryck: readonly [Styrning, Styrning]) {
    const las = (i: 0 | 1) => (this.egna.egnaTummar?.(i) ? tryck[i] : this.tummar[i].las(tryck[i])), styr = [las(0), las(1)] as const;
    this.stegNr++;
    for (const q of this.maskiner) q.minns();
    this.frukt.steg();
    const { x, y, z, rullat } = this.rull;
    Object.assign(this.rull.forr, { x, y, z, rullat });
    this.hundar.forEach((h, i) => {
      const q = this.inre[i], s = styr[i];
      if (h.klattrar) h.klattrar = 0;
      this.kraften(h, i as 0 | 1);
      if (this.egna.styr?.(h, i as 0 | 1, s)) {
        this.satt(h, i, h.x, h.y, h.z);
        this.dricka(h, i, true);
      }
      else if (h.ombord) this.korMaskin(h) || this.formaga(h, i, s);
      else if (h.bubbla > 0) this.svava(h, i);
      else if (!s.hamtas || !this.hamtaTill(h, i)) this.flytta(h, i, this.egna.spaken?.(h, i as 0 | 1, s) ?? s);
      if (h.paMarken && h.y > -0.1) q.kvarILuft = 0;
    });
    this.blommorna(styr);
    this.tungt(styr);
    this.vipporna();
    this.portarna();
    this.vattnet();
    this.flyg(styr);
    this.maskinerna(styr);
    this.valla();
    this.rulla(styr);
    this.egna.steg?.(styr);
    this.pavagen();
    this.samla();
    this.varld.step();
  }

  // ---------- Hundarna ----------
  /** Kapitlets krafter gör hunden snabbare, spänstigare, större eller mindre. Storleken ändras mjukt, och den växer aldrig in i en vägg. */
  private kraften(h: HundLage, i: 0 | 1) {
    const k = this.egna.kraft?.(i) ?? this.frukt.kraft(i), forut = h.skala ?? 1, bas = this.vanliga[i], q = this.inre[i];
    if (!k && !this.krafter[i] && forut === 1) return;
    this.krafter[i] = k;
    const mal = k?.skala ?? 1, stall = (skala: number) => {
      const kropp = { ...bas.kropp, radie: bas.kropp.radie * skala, hojd: bas.kropp.hojd * skala };
      (this.typer as [HundTyp, HundTyp])[i] = { ...bas, kropp, hopphojd: bas.hopphojd * (k?.hopp ?? 1), storlek: k?.storlek ?? bas.storlek };
      if (q.form.radius() === Math.fround(kropp.radie)) return;
      q.form.setShape(new RAPIER.Capsule(Math.max(0.01, kropp.hojd / 2 - kropp.radie), kropp.radie));
      q.mitt = kropp.hojd / 2 + GLIPA;
      // Tassarna står kvar på samma höjd.
      q.kropp.setTranslation({ x: h.x, y: h.y + q.mitt, z: h.z }, true);
      this.varld.propagateModifiedBodyPositionsToColliders();
    };
    const ny = Math.abs(mal - forut) < 0.001 ? mal : forut + klam(mal - forut, -DT * 2.4, DT * 2.4);
    stall(ny);
    // Får den inte plats väntar den med att växa tills den har kommit ut.
    if (ny > forut && !this.fritt(i, h.x, h.y, h.z)) return stall(forut);
    h.skala = ny;
  }
  private formaga(h: HundLage, i: number, s: Styrning) {
    const q = this.inre[i], gor = this.handling(i as 0 | 1);
    q.vila -= DT;
    q.upptagen -= DT;
    if (gor.typ !== 'formaga') {
      // Samma knapp gör något annat här.
      h.hallerFormaga = false;
      if (s.formaga > 0 && q.upptagen <= 0) this.gorHandling(h, i, gor);
      return;
    }
    h.hallerFormaga = s.hallerFormaga;
    if (s.formaga > 0 && q.vila <= 0) {
      h.antalFormaga++;
      q.vila = INST.skallPaus;
      q.ylTid = this.stegNr * DT;
      // Ettan betyder att den tar tag i något med svansen och tvåan med munnen. Annars skäller den, vilken hund det än är.
      const tar = this.typer[i].formaga === 'klibb' && h.paMarken ? this.greppunkt(this.fastbart(h)) : null, nr = !tar ? 0 : tar.mun ? 2 : 1;
      this.hand(this.typer[i].formaga, h.x, h.y, h.z, i, nr);
      this.vack(h, this.typer[i].formaga);
      if (this.typer[i].formaga === 'skall') this.skall(h);
      this.egna.formaga?.(h, i as 0 | 1, this.typer[i].formaga);
    }
  }

  /** Knappen känner av var hunden står: gräver vid en jordhög, hoppar upp på en maskin, rullar sig i leran och använder annars förmågan. Den som har grävt klart sin halva använder förmågan igen, så att den lilla kan skälla på sin vän. */
  handling(i: 0 | 1): Handling {
    const h = this.hundar[i];
    if (h.ombord || h.bubbla > 0 || !h.paMarken) return { typ: 'formaga' };
    const egen = this.egna.handling?.(h, i);
    if (egen) return egen;
    const avst = (q: { x: number; z: number }) => Math.hypot(q.x - h.x, q.z - h.z), inom = this.typer[i].kropp.radie + 0.35, H = INST.handling;
    // I allt som går att gräva i har var och en sina egna tag. Högen sist i kanalen går att gräva i även uppifrån.
    const propp = this.maskiner.find(({ klar, propp, m }) => klar && propp[i] > 0 && avst({ x: m.propp![0], z: m.propp![1] }) < PROPP.r + inom);
    if (propp) return { typ: 'grav', x: propp.m.propp![0], z: propp.m.propp![1], propp };
    // Moroten lyfter den som står på den lite för varje tag, och den ska kunna gräva vidare där uppe.
    const morot = this.morotter.find((q) => q.m.hur === 'grav' && q.vuxen < 1 && q.tag[i] < H.morotTag && avst(q.m) < q.m.r + inom && h.y < this.morottopp(q) + 0.2);
    if (morot) return { typ: 'grav', x: morot.m.x, z: morot.m.z, morot };
    if (h.y > 0.6) return { typ: 'formaga' };
    const jord = this.jord.find((j) => !j.klar && j.tag[i] < H.tag && avst(j) < JORD.r + inom);
    if (jord) return { typ: 'grav', x: jord.x, z: jord.z, jord };
    const id = this.uppPa(h, i);
    if (id) return { typ: 'stigpa', id };
    return { typ: this.bana.hyss.some((q) => q.typ === 'pol' && avst(q) < q.r) ? 'rulla' : 'formaga' };
  }
  /** Det hundarna ska hoppa upp på härnäst, och var var och en ställer sig för att göra det. */
  uppstigning(): { id: string; platser: [number, number][] } | null {
    const q = this.maskiner.find((m) => !m.klar && this.vaken(m)), { rull } = this.bana, sidor = [0, 1] as const;
    if (q) return { id: q.m.id, platser: sidor.map((i) => q.uppstig(i)) };
    if (!rull || this.rull.framme || this.rull.rullar || !this.maskin(rull.efter).klar) return null;
    return { id: 'rullen', platser: sidor.map((i) => [this.rull.x + (i ? 1.8 : -1.8), this.rull.z + rull.r + 0.7]) };
  }
  /** Maskinen eller jättepumpan som hunden står vid och kan hoppa upp på. */
  private uppPa(h: HundLage, i: number) {
    const nara = (x: number, z: number, r: number) => Math.hypot(h.x - x, h.z - z) < r + this.typer[i].kropp.radie, { rull } = this.bana;
    const q = this.maskiner.find((m) => !m.klar && this.vaken(m) && (nara(...m.uppstig(i as 0 | 1), 0.8) || m.kropp().some(([x, z, r]) => nara(x, z, r + 1))));
    if (q) return q.m.id;
    return rull && !this.rull.framme && !this.rull.rullar && this.maskin(rull.efter).klar && nara(this.rull.x, this.rull.z, rull.r + 1.4) ? 'rullen' : null;
  }
  /** Ett snabbt bett: hunden vänder nosen mot saken, hugger till och rycker. */
  private bit(h: HundLage, i: number, { x, z, y }: { x: number; z: number; y?: number }) {
    if (Math.hypot(x - h.x, z - h.z) > 0.1) h.vinkel = Math.atan2(x - h.x, z - h.z);
    h.antalBett = (h.antalBett ?? 0) + 1;
    this.hand('bett', x, y ?? h.y + 0.4, z, i);
  }
  private gorHandling(h: HundLage, i: number, gor: Handling) {
    const q = this.inre[i], H = INST.handling;
    if (gor.typ === 'stigpa') return this.stigPa(h, i, gor.id);
    if (gor.typ === 'egen') {
      if (gor.bett) this.bit(h, i, gor.bett);
      return this.egna.gor?.(h, i as 0 | 1, gor.id);
    }
    if (gor.typ === 'rulla') {
      q.upptagen = H.rullTid;
      q.vand = null;
      h.antalRull++;
      return this.hand('rulla', h.x, h.y, h.z, i);
    }
    if (gor.typ !== 'grav') return;
    const j = gor.jord, dx = gor.x - h.x, dz = gor.z - h.z, avst = Math.hypot(dx, dz);
    q.upptagen = H.gravTid;
    h.antalGrav++;
    q.vand = avst > 0.3 ? Math.atan2(dx, dz) : null;
    // Jorden sprutar där tassarna gräver, i kanten av högen.
    const sprut = (r: number) => { const f = Math.max(0, avst - r) / (avst || 1); this.hand('grav', h.x + dx * f, h.y + 0.2, h.z + dz * f, i); };
    if (gor.morot) {
      sprut(gor.morot.m.r * 0.85);
      return this.lossa(gor.morot, i as 0 | 1);
    }
    if (gor.propp) {
      sprut(PROPP.r * 0.75);
      gor.propp.propp[i as 0 | 1]--;
      this.proppen(this.maskiner.indexOf(gor.propp));
      if (!gor.propp.proppad) this.hand('brister', gor.x, 0, gor.z);
      return;
    }
    if (!j) return;
    this.hand('grav', j.x + (i ? 0.4 : -0.4), h.y, j.z, i);
    if (++j.tag[i as 0 | 1] < H.tag) return;
    // Hundens egen halva är borta. Benet sitter fast under vännens halva tills den också är det.
    this.jordForm[this.jord.indexOf(j)][i].form.setEnabled(false);
    if (j.tag.some((n) => n < H.tag)) return;
    j.klar = true;
    j.tid = H.fyndTid;
    this.hand('fynd', j.x, 0, j.z, i);
  }

  /** Båda hundarna väcker blommor, var och en sina. De på en ranka öppnas i stället av den som håller i den, se `blommorna`. */
  private vack(h: HundLage, formaga: 'skall' | 'klibb') {
    for (const q of this.blommor) {
      if (q.b.rot || (q.b.vackare ?? 'skall') !== formaga || Math.hypot(q.b.x - h.x, q.b.z - h.z) >= F.radie + q.b.r || (q.b.blockas && !this.tung(q.b.blockas).klar)) continue;
      if (q.kvar <= 0) this.hand('blomma', q.b.x, q.b.y, q.b.z);
      q.kvar = Math.max(q.kvar, q.b.tid);
    }
  }
  private skall(h: HundLage) {
    const nara = (x: number, z: number, r = 0) => Math.hypot(x - h.x, z - h.z) < F.radie + r;
    // Ett skall räcker: grodan skuttar hela vägen själv, se `grodan`.
    for (const q of this.tunga) {
      const vid = this.grodplats(q);
      if (!q.klar && q.grodTid === null && vid && nara(vid[0], vid[2])) q.grodTid = 0;
      if (q.snigel && !q.last && nara(q.x, q.z, q.t.r) && q.snigel.skall()) this.hand('snigelin', q.x + q.t.snigel!.huvud[0], 0.6, q.z + q.t.snigel!.huvud[1]);
    }
    for (const q of this.vallningar) q.skall(h.x, h.z, (typ, x, y, z, nr) => this.hand(typ, x, y, z, undefined, nr));
    for (const g of this.bana.hyss)
      if (g.typ === 'groda' && nara(g.x, g.z) && this.stegNr > this.grodTid) {
        this.grodTid = this.stegNr + 60;
        this.hand('groda', g.x, 0, g.z);
      }
  }

  /** Grodan skuttar närmare, hopp för hopp. Sist hoppar den upp på saken, och då välter den. */
  private grodan(q: TungLage, n: number) {
    const vid = this.grodplats(q);
    if (q.fall && !q.klar) return this.valter(q, n);
    if (q.klar || !vid || q.grodTid === null || (q.grodTid -= DT) > 0) return;
    q.grodTid = INST.grodhopp;
    q.f = Math.min(1, q.f + 1 / q.t.groda!.length + 1e-6);
    this.hand('groda', vid[0], vid[1], vid[2]);
    if (q.f < 1) return;
    q.fall = 1;
    this.hand('valter', q.x, 0, q.z);
  }
  /** Den faller i sin egen takt, och går att gå på först när den ligger ner. */
  private valter(q: TungLage, n: number) {
    if (++q.fall < FALL.length) return;
    q.klar = true;
    this.tungFramme(n);
    const { bro } = q.t;
    if (bro) this.hand('bro', bro.x, -0.4, bro.z + bro.d * 0.35);
  }

  /** Var grodan sitter just nu. */
  grodplats(q: TungLage) {
    const g = q.t.groda;
    return g ? g[Math.min(g.length - 1, Math.floor(q.f * g.length + 1e-3))] : null;
  }

  /** Det som går att hålla fast just nu: det närmaste inom räckhåll. */
  private fastbart(h: HundLage) {
    const val = [...this.bana.rotter.map((r) => ({ id: r.id, d: Math.hypot(r.x - h.x, r.z - h.z) - (r.r ?? 0) })), ...this.blommor.filter((q) => q.b.tulpan).map(({ b }) => ({ id: b.id, d: Math.hypot(b.x - h.x, b.z - h.z) - b.r })), ...this.vallningar.filter((q) => !q.klar).map(({ v: { rep } }) => ({ id: rep.id, d: Math.hypot(rep.x - h.x, rep.z - h.z) })), ...(this.egna.grepp?.() ?? []).map((q) => ({ id: q.id, d: Math.hypot(q.x - h.x, q.z - h.z) - (q.r ?? 0) }))];
    // Den som redan håller i något släpper inte för att något annat råkar vara närmare.
    const nara = val.filter((q) => q.d < F.radie).sort((a, b) => a.d - b.d);
    return (nara.find((q) => q.id === h.fast) ?? nara[0])?.id ?? '';
  }

  private greppunkt(id: string): { x: number; z: number; mun?: readonly [number, number] } | null {
    return id ? this.bana.rotter.find((r) => r.id === id) ?? this.bana.vallningar.find((q) => q.rep.id === id)?.rep ?? this.egna.grepp?.().find((q) => q.id === id) ?? this.blomma(id).b : null;
  }

  private stralNer(i: number, x: number, z: number, y: number) {
    const t = this.varld.castRay(new RAPIER.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 14, true, undefined, undefined, this.inre[i].form, undefined, (c) => c.handle !== this.inre[i ? 0 : 1].form.handle && !(this.baraStor.has(c.handle) && this.typer[i].storlek === 'liten'));
    return t ? y - t.timeOfImpact : null;
  }

  /**
   * Vägen för datorns hund när den har kört fast: runt allt som faktiskt står i vägen, mätt i fysiken. Rutorna är en halv hund stora.
   * Upp går det så högt som den hoppar, och aldrig ner i vattnet. null: det finns ingen väg härifrån.
   * Med `narmast` går vägen så nära det går, även om målet är för långt bort eller stängt.
   */
  omvag(i: 0 | 1, mal: { x: number; z: number }, narmast = false): [x: number, z: number, y: number][] | null {
    const RUTA = 0.42, LANGT = 9, N = Math.ceil(LANGT / RUTA), B = 2 * N + 1, h = this.hundar[i], hopp = this.typer[i].hopphojd - 0.25;
    if (!narmast && Math.hypot(mal.x - h.x, mal.z - h.z) > LANGT) return null;
    const hojd = new Float64Array(B * B).fill(NaN), kom = new Int32Array(B * B).fill(-1), kostar = new Float64Array(B * B).fill(Infinity), start = N * B + N, oppna = new Set([start]);
    const plats = (n: number): [number, number] => [h.x + ((n % B) - N) * RUTA, h.z + (Math.floor(n / B) - N) * RUTA], kvar = (n: number) => { const [x, z] = plats(n); return Math.hypot(x - mal.x, z - mal.z); };
    const hit = (n: number) => { const ut: [number, number, number][] = []; for (let q = n; q !== start; q = kom[q]) ut.push([...plats(q), hojd[q]]); return ut.reverse(); };
    let bast = start;
    hojd[start] = h.y;
    kostar[start] = 0;
    for (let varv = 0; oppna.size && varv < 900; varv++) {
      let n = -1, minst = Infinity;
      for (const q of oppna) { const f = kostar[q] + kvar(q); if (f < minst) (minst = f), (n = q); }
      oppna.delete(n);
      if (kvar(n) < 0.55) return hit(n);
      if (kvar(n) < kvar(bast)) bast = n;
      if (narmast && n !== start && Math.max(Math.abs((n % B) - N), Math.abs(Math.floor(n / B) - N)) === N) return hit(n);
      const c = n % B, r = Math.floor(n / B);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        if (c + a < 0 || c + a >= B || r + b < 0 || r + b >= B) continue;
        const m = n + a + b * B, [x, z] = plats(m), y = this.stralNer(i, x, z, hojd[n] + hopp + 0.02);
        if (y === null || y < -0.5 || y < hojd[n] - 1.6 || this.egna.vagg?.(i, x, z) || !this.fritt(i, x, y, z)) continue;
        const pris = kostar[n] + RUTA * Math.hypot(a, b) + (y > hojd[n] + 0.3 ? 1.5 : 0) + (y < hojd[n] - 0.5 ? 1 : 0);
        if (pris >= kostar[m] - 1e-6) continue;
        (kostar[m] = pris), (hojd[m] = y), (kom[m] = n);
        oppna.add(m);
      }
    }
    return narmast && kvar(bast) < kvar(start) - 1 ? hit(bast) : null;
  }
  /** Hur högt marken ligger under en punkt, för bilden. null där det inte finns någon. */
  golvet(i: 0 | 1, x: number, z: number, y: number) {
    const g = this.stralNer(i, x, z, y + 0.9);
    return g === null || g < -0.5 ? null : g;
  }

  /** Datorns hund hoppar när något finns att landa på, och stannar vid kanten när det inte gör det. */
  private autohopp(h: HundLage, i: number, dx: number, dz: number): 'hoppa' | 'stanna' | null {
    const q = this.inre[i], r = this.typer[i].kropp.radie, hopphojd = this.typer[i].hopphojd, topp = h.y + hopphojd - 0.05;
    const hojd = (d: number) => this.stralNer(i, h.x + dx * d, h.z + dz * d, topp + 0.05);
    // Låga trappsteg, som vattenskålen, går hunden uppför utan att hoppa.
    let steg = h.y;
    for (const d of [r, r + 0.12, r + 0.28, r + 0.45]) {
      const y = hojd(d);
      if (y !== null && y > topp) return null; // en vägg
      if (y !== null && y > steg + 0.32) {
        q.mal = [h.x + dx * (d + r + 0.2), y, h.z + dz * (d + r + 0.2)];
        return 'hoppa';
      }
      if (y !== null) steg = Math.max(steg, y);
    }
    const nara = hojd(0.4);
    if (nara !== null && nara > h.y - 0.5) return null; // marken fortsätter
    const nerstigning = nara !== null && nara > -0.5;
    for (let d = 0.6; d <= 3.3 * (this.bana.tyngd?.tid ?? 1); d += 0.1) {
      const y = hojd(d);
      if (y === null || y < -0.5 || y > topp || (nerstigning && y < h.y - 0.4)) continue;
      const kvar = (this.luftTid / 2) * (1 + Math.sqrt(Math.max(0, 1 - (y - h.y) / hopphojd)));
      const inat = hojd(d + 0.45);
      const mal = inat !== null && Math.abs(inat - y) < 0.3 ? d + 0.45 : d + 0.15;
      if (mal > R.fart * (this.krafter[i]?.fart ?? 1) * 1.1 * kvar) continue;
      q.mal = [h.x + dx * mal, y, h.z + dz * mal];
      return 'hoppa';
    }
    return nerstigning ? null : 'stanna';
  }

  /** Den som går ända fram till en vattenskål dricker av sig själv. Det går så fort att man knappt hinner stanna. Första gången någon dricker sparas spelet där: det räcker att en av dem gör det. Den som ett kapitel flyttar på eget sätt, `simmar`, behöver inte stanna eller stå på marken. */
  private dricka(h: HundLage, i: number, simmar = false): Skal | null {
    const { nara, tid, klunkar, igen, vantar } = INST.skal, { skalar } = this.bana, { drack } = this.inre[i], avst = (s: Skal) => Math.hypot(h.x - skalX(s), h.z - s.z) - SKAL.nere;
    // Den som bärs bort mitt i en klunk slutar dricka.
    if (h.skal >= 0 && !(avst(skalar[h.skal]) < igen)) (h.skal = -1), (h.dricker = 0);
    drack.tid -= DT;
    if (!(h.paMarken || simmar) || h.fast || h.knuffar || h.ombord || h.bubbla) h.dricker = 0;
    else if (h.dricker || this.inre[i].upptagen > 0) h.dricker &&= h.dricker + DT;
    else {
      // Den som nyss har druckit och bara går förbi stannar inte en gång till.
      const n = skalar.findIndex((s, n) => n !== h.skal && !(n === drack.skal && drack.tid > 0) && Math.abs(h.y - s.y) < (simmar ? 1.6 : 0.35) && avst(s) < this.typer[i].kropp.radie + nara);
      if (n < 0) return null;
      h.dricker = DT;
      h.skal = n;
    }
    if (!h.dricker) return null;
    // En klunk i taget, jämnt fördelade, och sist upp med huvudet.
    const s = skalar[h.skal], nr = Math.round(h.dricker / DT), mellan = Math.floor(tid / DT / (klunkar + 1));
    if (nr % mellan === 0 && nr <= mellan * klunkar) {
      const dx = skalX(s) - h.x, dz = s.z - h.z, d = Math.hypot(dx, dz) || 1, ut = d - SKAL.uppe * 0.72;
      this.hand('klunk', h.x + (dx / d) * ut, s.y + SKAL.hojd, h.z + (dz / d) * ut, i);
      if (h.skal > this.skal) {
        // Allt som måste göras före skålen räknas som löst, även om vännen inte har hunnit fram än.
        this.skal = h.skal;
        this.lostVidSkal = [...new Set([...this.losta(), ...lostaFore(this.bana, this.skal)])];
        this.hand('skal', skalX(s), s.y, s.z);
      }
    }
    if (h.dricker >= tid) (h.dricker = 0), Object.assign(drack, { skal: h.skal, tid: vantar });
    return h.dricker ? s : null;
  }

  private flytta(h: HundLage, i: number, s: Styrning) {
    const q = this.inre[i], annan = this.hundar[i ? 0 : 1], g = this.tyngd(this.typer[i].hopphojd) * q.latt * (this.egna.latt?.(h, i as 0 | 1, s) ?? 1);
    this.formaga(h, i, s);
    h.fast = h.hallerFormaga && h.paMarken && this.typer[i].formaga === 'klibb' ? this.fastbart(h) : '';

    const skal = this.dricka(h, i), still = !!h.fast || q.upptagen > 0 || !!skal;
    let sx = still ? 0 : s.x, sz = still ? 0 : s.z, hopp = skal ? 0 : s.hopp;
    if (q.inat > 0 && !still) {
      const dx = q.trygg[0] - h.x, dz = q.trygg[2] - h.z, d = Math.hypot(dx, dz);
      q.inat = d < 0.15 || !h.paMarken ? 0 : q.inat - DT;
      if (q.inat > 0) (sx = (dx / d) * 0.7), (sz = (dz / d) * 0.7), (hopp = 0);
    }
    const langd = Math.hypot(sx, sz);
    if (q.blot !== false) {
      // Den som släpps ur bubblan landar först, och går inte rakt ut i vattnet igen med spaken kvar framåt. Den får släppa spaken, vända den åt ett annat håll eller hoppa först.
      if (q.blot === true && langd >= 0.2) q.blot = [sx / langd, sz / langd];
      if (langd < 0.2 || s.hopp > 0 || (q.blot !== true && (q.blot[0] * sx + q.blot[1] * sz) / langd < 0.5) || (this.auto[i] && h.paMarken)) q.blot = false;
      else if (!h.paMarken) sx = sz = 0;
      else if ((this.stralNer(i, h.x + (sx / langd) * 0.4, h.z + (sz / langd) * 0.4, h.y + 0.5) ?? -99) < Math.min(h.y - 0.5, -0.9)) h.vx = h.vz = sx = sz = 0;
    }
    if (this.auto[i] && h.paMarken && langd > 0.2) {
      const val = this.autohopp(h, i, sx / langd, sz / langd);
      // Den som knuffar hoppar inte: strålarna kan snudda vid saken och tro att den är låg.
      if (val === 'hoppa' && !h.knuffar) hopp = 1;
      else {
        q.mal = null;
        if (val === 'stanna') h.vx = h.vz = sx = sz = 0;
      }
    }
    // Datorns hund som ramlar utan att ha hoppat, till exempel när vännen den stod på hoppar vidare, har inget att landa på framför sig. Bär det ut över vattnet faller den rakt ner i stället.
    if (this.auto[i] && !h.paMarken && !q.mal && q.tak === Infinity && h.vy <= 0 && langd > 0.2) {
      const under = this.stralNer(i, h.x, h.z, h.y + 0.3);
      if (under !== null && under > -0.5) {
        const d = (R.fart * (h.vy + Math.sqrt(Math.max(0, h.vy * h.vy + 2 * g * (h.y - under))))) / g + 0.1;
        if ((this.stralNer(i, h.x + (sx / langd) * d, h.z + (sz / langd) * d, h.y + 0.3) ?? -99) < -0.5) sx = sz = 0;
      }
    }
    const l2 = Math.hypot(sx, sz);
    const k = l2 > 1 ? 1 / l2 : 1;
    const snabb = R.fart * (this.krafter[i]?.fart ?? 1);
    let mx = sx * k * snabb, mz = sz * k * snabb;
    if (q.mal && !h.paMarken) {
      // Dragning mot landningen: precis den fart som behövs för att komma fram i tid.
      const [tx, ty, tz] = q.mal;
      const kvar = (h.vy + Math.sqrt(Math.max(0, h.vy * h.vy + 2 * g * (h.y - ty)))) / g;
      if (kvar > 0.03) {
        mx = (tx - h.x) / kvar;
        mz = (tz - h.z) / kvar;
        const f = Math.hypot(mx, mz);
        if (f > snabb * 1.1) (mx *= (snabb * 1.1) / f), (mz *= (snabb * 1.1) / f);
      }
    }
    if (q.knuff && h.paMarken) {
      // Den som knuffar rakt nog hålls kvar mitt bakom, så att saken inte glider undan. Med spaken åt sidan går man därifrån.
      const [rx, rz, cx, cz, fart] = q.knuff, fram = mx * rx + mz * rz, sida = mz * rx - mx * rz, ur = (h.z - cz) * rx - (h.x - cx) * rz;
      if (Math.abs(sida) < fram * 0.6) {
        // Inte fortare än saken rör sig, annars pressas hunden ut åt sidan mot den runda formen.
        const ratt = klam(-ur * 5, -2.5, 2.5), f = Math.min(fram, fart * 1.3);
        mx = rx * f - rz * ratt;
        mz = rz * f + rx * ratt;
      }
    }
    if (skal) {
      // Fram till kanten, eller ut från den om hunden kom för nära.
      const dx = h.x - skalX(skal), dz = h.z - skal.z, d = Math.hypot(dx, dz) || 1, v = klam((SKAL.nere + this.typer[i].kropp.radie + 0.03 - d) * 14, -5, 5);
      mx = (dx / d) * v;
      mz = (dz / d) * v;
    }
    // Hundarna kan inte dra ifrån varandra för långt.
    const ax = h.x - annan.x, az = h.z - annan.z, isar = Math.hypot(ax, az);
    if (isar > INST.isarMax && !annan.ombord) {
      const ut = (mx * ax + mz * az) / isar;
      if (ut > 0) (mx -= (ax / isar) * ut), (mz -= (az / isar) * ut);
    }
    const dx = mx - h.vx, dz = mz - h.vz, d = Math.hypot(dx, dz);
    const f = d > 0 ? Math.min(1, (R.acceleration * (this.egna.fotfaste?.(h, i as 0 | 1) ?? 1) * DT) / d) : 0;
    h.vx += dx * f;
    h.vz += dz * f;
    const grepp = this.greppunkt(h.fast), mun = grepp?.mun;
    h.mun = !!mun;
    if (grepp) {
      // Svansen håller i saken, så hunden vänder rumpan till. Med munnen är det tvärtom: då backar den med nosen mot det den drar i.
      const skillnad = (mun ? Math.atan2(mun[0] - h.x, mun[1] - h.z) : Math.atan2(h.x - grepp.x, h.z - grepp.z)) - h.vinkel;
      h.vinkel += Math.atan2(Math.sin(skillnad), Math.cos(skillnad)) * Math.min(1, R.vridfart * DT);
    } else if (skal || (langd > 0.05 && q.upptagen <= 0)) {
      const skillnad = (skal ? Math.atan2(skalX(skal) - h.x, skal.z - h.z) : Math.atan2(s.x, s.z)) - h.vinkel;
      h.vinkel += Math.atan2(Math.sin(skillnad), Math.cos(skillnad)) * Math.min(1, R.vridfart * DT);
    } else if (q.upptagen > 0 && q.vand !== null) {
      // Den som gräver vänder sig mot jorden.
      const skillnad = q.vand - h.vinkel;
      h.vinkel += Math.atan2(Math.sin(skillnad), Math.cos(skillnad)) * Math.min(1, R.vridfart * DT);
    }

    q.kant = h.paMarken ? R.kantTid : q.kant - DT;
    q.buffert = hopp > 0 ? R.hoppBuffert : q.buffert - DT;
    if (q.buffert > 0 && q.kant > 0 && !h.fast) {
      h.vy = (4 * this.typer[i].hopphojd) / this.luftTid;
      h.antalHopp++;
      q.tak = h.y + this.typer[i].hopphojd + 0.02;
      h.paMarken = false;
      q.buffert = q.kant = 0;
    }
    if (!h.paMarken) this.dragUpp(h, i, mx, mz, g);

    const uppat = h.vy > 0;
    // Inget tryck nedåt på marken: då tappar Rapier hela steg ibland. Snap-to-ground håller hunden kvar.
    const y = h.paMarken ? 0 : h.vy * DT - (g * DT * DT) / 2;
    const liten = this.typer[i].storlek === 'liten';
    // Man kan stå på kompisens rygg och putta på marken, men aldrig knuffa ner någon mitt i ett hopp.
    const vanForm = this.inre[i ? 0 : 1].form.handle, vt = this.typer[i ? 0 : 1].kropp;
    const ovanpa = h.y > annan.y + vt.hojd - 0.15;
    const krock = !annan.bubbla && !annan.ombord && ovanpa;
    let gx = (h.vx + q.skjuts[0]) * DT, gz = (h.vz + q.skjuts[1]) * DT;
    q.skjuts = [0, 0];
    // Den som spelar ensam går rakt igenom datorns hund, så att den aldrig är i vägen.
    if (!annan.bubbla && !annan.ombord && h.paMarken && annan.paMarken && Math.abs(h.y - annan.y) < 0.6 && this.ensam !== i) {
      // Hundarna glider längs varandra på marken. Rapier låser ibland två som står tätt, så det räknas här.
      const minst = this.typer[i].kropp.radie + vt.radie, nx = h.x + gx - annan.x, nz = h.z + gz - annan.z, d = Math.hypot(nx, nz);
      if (d < minst && d > 0.01) {
        // Datorns hund flyttar sig mjukt undan, om det finns mark att ställa sig på.
        const ut = Math.min(minst - d, this.ensam === null ? 0.15 : 0.04) / d, mark = this.ensam === null ? h.y : this.stralNer(i, h.x + nx * ut * 6, h.z + nz * ut * 6, h.y + 0.5);
        if (mark !== null && Math.abs(mark - h.y) < 0.35) {
          gx += nx * ut;
          gz += nz * ut;
        }
      }
    }
    this.styrning.enableAutostep(h.paMarken ? 0.3 : 0.08, 0.2, true); // i luften når hunden inte högre än den hoppar
    this.styrning.computeColliderMovement(q.form, { x: gx, y, z: gz }, undefined, undefined, (c) => !(liten && this.baraStor.has(c.handle)) && (c.handle !== vanForm || krock));
    let m = this.styrning.computedMovement();
    // Den som har kilat fast i ett hörn i luften glider ner, hur den än drar i spaken.
    if (!h.paMarken && y < -0.02 && Math.hypot(m.x, m.y, m.z) < 0.002 && !this.styrning.computedGrounded()) {
      this.styrning.computeColliderMovement(q.form, { x: 0, y, z: 0 }, undefined, undefined, (c) => !(liten && this.baraStor.has(c.handle)) && (c.handle !== vanForm || krock));
      m = this.styrning.computedMovement();
    }
    // Ett runt hörn får inte lyfta hunden högre än den hoppar.
    if (!h.paMarken && h.y + m.y > q.tak) (m = { x: 0, y: Math.min(y, 0), z: 0 }), q.slog++;
    if (h.paMarken && this.darrar(q.gnager, gx, gz, m)) m = { x: q.gnager.medel[0], y: m.y, z: q.gnager.medel[1] };
    // Slår hunden i något ovanför stannar hoppet.
    if (uppat && m.y < y * 0.3) h.vy = Math.min(h.vy, 1);
    q.hang = !uppat && Math.abs(m.y) < 0.002 ? q.hang + 1 : 0;
    // En kant som bara nuddar sidan är ingen mark. Sitter hunden ändå fast får den räkna det som mark och hoppa loss.
    h.paMarken = !uppat && this.styrning.computedGrounded() && (h.paMarken || (ovanpa && Math.hypot(h.x - annan.x, h.z - annan.z) < this.typer[i].kropp.radie + vt.radie) || q.hang > 10 || this.stod(i, h.x + m.x, h.y + m.y, h.z + m.z));
    if (h.paMarken) (q.tak = Infinity), (q.latt = 1), (q.volt = 0), (q.slog = 0);
    // Mellan en rund klippa och världens kant kan den kila fast så hårt att den varken faller eller kan dra sig upp. Då bärs den tillbaka. Den som svävar eller hålls uppe av något ska ingenstans, och räknas aldrig.
    q.kilad = !h.paMarken && Math.abs(y) > 0.002 && Math.hypot(m.x, m.y, m.z) < 0.002 ? q.kilad + DT : 0;
    h.vy = h.paMarken ? 0 : Math.max(-25, h.vy - g * DT);
    const varv = q.volt ? klam((q.volt - h.vy) / (q.volt * 1.5), 0, 1) : 0;
    h.snurr = varv < 1 ? varv * varv * (3 - 2 * varv) * 2 * Math.PI : 0;
    if (h.paMarken) q.mal = null;
    const p = q.kropp.translation();
    const n = { x: p.x + m.x, y: p.y + m.y, z: p.z + m.z };
    // Blomman bär hunden med sig när den som håller flyttar den.
    if (h.paMarken)
      for (const b of this.blommor)
        if (b.haller && !b.b.tulpan && Math.abs(n.y - q.mitt - b.b.y) < 0.15 && Math.hypot(n.x - b.b.x - b.dx, n.z - b.b.z) < b.b.r + 0.1) n.x += this.blomSteg.get(b.b.rot ?? '') ?? 0;
    this.satt(h, i, n.x, n.y - q.mitt, n.z);
    if (h.paMarken && this.fastMark(h.x, h.z)) q.trygg = [h.x, h.y, h.z];
    if (h.y < DJUP) this.iBubbla(h, i);
    else if (q.kilad > INST.bubbla.kilad) (q.kilad = 0), this.bubblan(h, i);
  }
  /** Den som går snett mot en ojämn vägg skjuts ibland fram och tillbaka några centimeter i varje steg. Då får den i stället medelvägen: är den på väg någonstans kommer den dit, annars står den still. */
  private darrar(q: { fick: [number, number]; ville: [number, number]; medel: [number, number]; antal: number }, gx: number, gz: number, m: { x: number; z: number }) {
    const vill = Math.hypot(gx, gz), samma = gx * q.ville[0] + gz * q.ville[1] > 0.95 * vill * Math.hypot(...q.ville), synligt = Math.min(Math.hypot(m.x, m.z), Math.hypot(...q.fick)) > 0.008;
    if (!samma || m.x * gx + m.z * gz > 0.4 * vill * vill) (q.antal = 0), (q.medel = [m.x, m.z]);
    else if (synligt && m.x * q.fick[0] + m.z * q.fick[1] < 0) q.antal = Math.min(6, q.antal + 1);
    else q.antal = Math.max(0, q.antal - 0.34);
    q.medel = [q.medel[0] + (m.x - q.medel[0]) * 0.15, q.medel[1] + (m.z - q.medel[1]) * 0.15];
    q.ville = [gx, gz];
    q.fick = [m.x, m.z];
    return q.antal >= 2.5;
  }
  /** Når tassarna nästan upp till en kant drar hunden sig upp det sista. Aldrig högre än den kan hoppa. */
  private dragUpp(h: HundLage, i: number, mx: number, mz: number, g: number) {
    const { tak } = this.inre[i], l = Math.hypot(mx, mz), d = this.typer[i].kropp.radie + 0.2;
    // Den som slår i en sluttande sida gång på gång landar i stället för att bli hängande i luften.
    if (tak === Infinity || l < 2 || this.inre[i].slog > 12) return;
    const y = this.stralNer(i, h.x + (mx / l) * d, h.z + (mz / l) * d, tak + 0.1);
    if (y === null || y >= tak || y <= h.y || y >= h.y + 0.6) return;
    // I en backe finns det alltid något högre framför. Där får det räcka med ett par försök, annars studsar hunden på stället.
    if (h.vy < -1) this.inre[i].slog += 5;
    h.vy = Math.max(h.vy, Math.sqrt(2 * g * (Math.min(y + 0.06, tak - 0.004) - h.y)));
  }
  /** Finns det något under tassarna, och inte bara ut mot sidan? Efter ett hopp räknas inget som är högre än hunden når. */
  private stod(i: number, x: number, y: number, z: number) {
    const r = this.typer[i].kropp.radie, topp = Math.min(y + r * 0.35 + 0.05, this.inre[i].tak);
    for (let n = 0; n < 9; n++) {
      const d = n ? r * 0.75 : 0, under = this.stralNer(i, x + Math.cos(n * 0.785) * d, z + Math.sin(n * 0.785) * d, y + 0.3);
      if (under !== null && under > y - 0.2 && under < topp) return true;
    }
    return false;
  }
  private blomSteg = new Map<string, number>();

  private satt(h: HundLage, i: number, x: number, y: number, z: number) {
    const q = this.inre[i];
    q.kropp.setNextKinematicTranslation({ x, y: y + q.mitt, z });
    h.x = x;
    h.y = y > -0.08 && y < 0 ? 0 : y;
    h.z = z;
  }

  /** Mark som alltid finns kvar, en bit från kanten. */
  private fastMark(x: number, z: number) {
    return this.bana.block.some((b) => (b.typ === 'mark' || b.typ === 'osynlig') && (b.strand ? inne(b, x, z) > 0.7 : paOn(this.bana, b, x, z, 0.7)));
  }

  private iBubbla(h: HundLage, i: number) {
    // Så länge diket är torrt dammar det i stället för att plaska.
    const torrt = this.maskiner.some(({ m, dike }) => m.vatten && dike < 0.5 && Math.abs(h.z - m.bro!.z) < 9);
    this.hand(torrt ? 'torrt' : 'plums', h.x, -1.2, h.z, i);
    this.bubblan(h, i);
  }
  private bubblan(h: HundLage, i: number) {
    h.bubbla = INST.bubbla.minst;
    Object.assign(h, { vx: 0, vy: 0, vz: 0, fast: '', knuffar: false, paMarken: false });
    // Taket från det senaste hoppet får inte följa med: släpps hunden högre upp än så faller den rakt igenom marken.
    Object.assign(this.inre[i], { mal: null, latt: 1, volt: 0, tak: Infinity, blot: true });
    h.snurr = 0;
  }

  /** Hur länge var och en har varit på fel sida om något, och om en bubbla är på väg med den till vännen. */
  private vilse = [0, 0];
  private hamtas = [false, false];
  /** Har någon hamnat där den inte kan ta sig tillbaka själv? Vad som är fel säger momentet, och den stora får aldrig bli kvar inne i ett bo. */
  private pavagen() {
    const VAR = 12;
    if (this.stegNr % VAR) return;
    const fel = this.moment()?.fel, ar = this.hundar.map((h, i) => !!fel && !h.ombord && !h.bubbla && fel(this, i as 0 | 1));
    this.hundar.forEach((h, i) => {
      this.vilse[i] = (ar[i] && !ar[i ? 0 : 1]) || (!h.ombord && !h.bubbla && this.utanfor(h, i)) ? this.vilse[i] + DT * VAR : 0;
      if (this.vilse[i] >= INST.bubbla.hamtar && this.hamtaTill(h, i, 0)) this.vilse[i] = 0;
    });
  }
  /** Är platsen inne i ett bo, där den stora inte kommer ut genom hålet, eller på något annat ställe som bara vännen tar sig ifrån? Då är det här utanför. */
  private utanfor(p: { x: number; y: number; z: number }, i: number): [number, number, number] | null {
    const egen = this.egna.utanfor?.(i as 0 | 1, p);
    if (egen) return egen;
    const hal = this.typer[i].storlek === 'stor' && bon(this.bana).find((q) => iBoet(p, q));
    return hal ? [hal.x, 0, hal.z + 1.4] : null;
  }
  /** En bubbla hämtar hunden till vännen, en bit bort. Är vännen inte på fast mark bärs den tillbaka till land i stället. Är de närmare än `narmast` går den själv, om den kan. */
  private hamtaTill(h: HundLage, i: number, narmast = 3): boolean {
    const van = this.hundar[i ? 0 : 1], [x, y, z] = this.inre[i ? 0 : 1].trygg, [ex, , ez] = this.inre[i].trygg, instangd = this.utanfor(h, i), ute = instangd ?? this.utanfor(van, i);
    // Sitter vännen på en maskin väntar den där tills båda är med. Detsamma gäller allt annat som inte har åkt iväg än, som en kamel. Då bärs hunden till platsen där vännen klev på.
    const vantar = this.maskiner.some((q) => q.m.id === van.ombord) || (!!van.ombord && Math.hypot(x - van.x, y - van.y, z - van.z) < INST.bubbla.sitter);
    if (h.ombord || h.bubbla || (!instangd && ((van.ombord && !vantar) || van.bubbla))) return false;
    if (ute) {
      if (!instangd && Math.hypot(ute[0] - h.x, ute[2] - h.z) < narmast) return false;
      this.inre[i].trygg = ute;
    } else if (!vantar && Math.hypot(x - van.x, z - van.z) > 3) {
      // Är det nära går den några steg in på land i stället. Ute på kanten är det vatten åt alla håll den vill.
      const bit = Math.hypot(ex - h.x, ez - h.z);
      if (bit < 2) {
        if (bit > 0.2) this.inre[i].inat = 0.7;
        return false;
      }
    } else {
      if (Math.hypot(x - h.x, z - h.z) < narmast) return false;
      // Bredvid vännen, inåt mitten av banan. Är det något där, eller ingen mark i samma höjd, blir det på samma ställe som vännen.
      const bredvid = x - (Math.sign(x) || 1) * 1.4, mark = this.stralNer(i, bredvid, z, y + 0.5);
      this.inre[i].trygg = [mark !== null && Math.abs(mark - y) < 0.3 && this.fastMark(bredvid, z) && this.fritt(i, bredvid, y, z) ? bredvid : x, y, z];
    }
    this.hamtas[i] = true;
    this.hand('bubbla', h.x, h.y + 0.4, h.z, i);
    this.bubblan(h, i);
    return true;
  }

  /** Får hunden plats här, utan att hamna inne i något? */
  private fritt(i: number, x: number, y: number, z: number) {
    const { form, mitt } = this.inre[i], van = this.inre[i ? 0 : 1].form.handle, liten = this.typer[i].storlek === 'liten';
    return !this.varld.intersectionWithShape({ x, y: y + mitt + 0.02, z }, { x: 0, y: 0, z: 0, w: 1 }, form.shape, undefined, undefined, form, undefined, (c) => c.handle !== van && !(liten && this.baraStor.has(c.handle)));
  }

  private svava(h: HundLage, i: number) {
    const [x, y, z] = this.inre[i].trygg, lyft = this.hamtas[i];
    h.bubbla -= DT;
    // Den som hämtas flyger i en båge, över det som är i vägen.
    const f = Math.min(1, DT * (lyft ? INST.bubbla.bar : INST.bubbla.fart)), upp = lyft ? INST.bubbla.hojd * Math.min(1, Math.hypot(h.x - x, h.z - z) / 3) : 0;
    this.satt(h, i, h.x + (x - h.x) * f, h.y + (y + 1.1 + upp - h.y) * (lyft ? Math.min(1, DT * 5) : f), h.z + (z - h.z) * f);
    // Den bär bara tillbaka hunden och spricker så fort den är framme, men aldrig inne i något på vägen.
    const kvar = Math.hypot(h.x - x, h.z - z), framme = kvar < 0.6 && (kvar < 0.1 || this.fritt(i, h.x, y, h.z));
    if (framme && h.bubbla <= 0) {
      h.bubbla = 0;
      this.hamtas[i] = false;
      this.hand('bubbla', h.x, h.y, h.z, i);
    } else h.bubbla = Math.max(DT, h.bubbla);
  }

  // ---------- Pusselbitarna ----------
  private blommorna(styr: readonly [Styrning, Styrning]) {
    this.blomSteg.clear();
    const hallna = new Map<string, number>();
    this.hundar.forEach((h, i) => h.fast && hallna.set(h.fast, i));
    this.blommor.forEach((q, n) => {
      const vem = hallna.get(q.b.rot ?? q.b.id);
      if (q.b.rot) {
        // Drar någon i rankan öppnas de av sig själva, en i taget från land och utåt.
        const nr = this.blommor.filter((o) => o.b.rot === q.b.rot).indexOf(q);
        q.dragen = vem === undefined ? 0 : q.dragen + DT;
        if (q.dragen > F.rankan[0] + nr * F.rankan[1]) {
          if (q.kvar <= 0) this.hand('blomma', q.b.x, q.b.y, q.b.z);
          q.kvar = q.b.tid;
        }
      }
      const oppen = q.kvar > 0;
      q.haller = oppen && vem !== undefined;
      if (!q.haller) q.kvar = Math.max(0, q.kvar - DT);
      // En blomma stänger sig aldrig under tassarna på någon. Den på en ranka måste hållas.
      if (oppen && !q.b.rot && !q.b.tulpan && this.hundar.some((h) => h.paMarken && Math.abs(h.y - q.b.y) < 0.25 && Math.hypot(h.x - q.b.x - q.dx, h.z - q.b.z) < q.b.r + 0.3)) q.kvar = Math.max(q.kvar, 1.7);
      // Den som håller kan vagga blommorna i sidled med spaken.
      const mal = q.haller && !q.b.tulpan ? styr[vem!].x * F.blommaRubbas : q.kvar > 0 ? q.dx : 0;
      const steg = klam(mal - q.dx, -1.6 * DT, 1.6 * DT);
      q.dx += steg;
      if (q.haller && q.b.rot) this.blomSteg.set(q.b.rot, steg);
      const f = this.blomForm[n]?.form;
      if (f) {
        if (f.isEnabled() !== q.kvar > 0) f.setEnabled(q.kvar > 0);
        if (steg) f.setTranslation({ x: q.b.x + q.dx, y: q.b.y - 0.2, z: q.b.z });
      }
    });
  }

  private tungt(styr: readonly [Styrning, Styrning]) {
    this.hundar.forEach((h, i) => ((h.knuffar = false), (this.inre[i].knuff = null)));
    this.tunga.forEach((q, n) => {
      q.knuffas = false;
      this.grodan(q, n);
      this.farjan(q, n, styr);
      if (q.t.fri) return this.stenen(q, n, styr);
      if (q.klar || q.t.behov === 'skall') return;
      const { t } = q, tx = t.till[0] - t.x, tz = t.till[1] - t.z, l = Math.hypot(tx, tz), rx = tx / l, rz = tz / l;
      const vilka = this.hundar.map((h, i) => {
        if (h.bubbla || h.ombord || h.y > t.h) return false;
        const dx = q.x - h.x, dz = q.z - h.z, r = this.typer[i].kropp.radie;
        return Math.hypot(dx, dz) < t.r + r + 0.3 && dx * rx + dz * rz > 0.25 * (t.r + r) && styr[i].x * rx + styr[i].z * rz > 0.35;
      });
      // Den som har kommit en bit ut över strandkanten glider ner i vattnet av sig själv, allt fortare.
      const glider = t.glid !== undefined && (1 - q.f) * l <= t.glid;
      if (!glider) {
        vilka.forEach((v, i) => v && (this.hundar[i].knuffar = true));
        const rakt = t.behov === 'bada' ? vilka[0] && vilka[1] : vilka.some((v, i) => v && this.typer[i].storlek === t.behov);
        if (!rakt) return;
        if (t.behov !== 'bada') vilka.forEach((v, i) => v && (this.inre[i].knuff = [rx, rz, q.x, q.z, F.knuffFart]));
        q.knuffas = true;
      }
      q.fart = glider ? Math.min(5, q.fart + 5 * DT) : F.knuffFart;
      const kvar = (1 - q.f) * l;
      q.f = Math.min(1, q.f + (q.fart * DT) / l);
      if (t.farja && kvar > PLASK && (1 - q.f) * l <= PLASK) this.hand('plask', q.x, -1, q.z - 1.6);
      q.x = t.x + tx * q.f;
      q.z = t.z + tz * q.f;
      this.tungForm[n].form.setTranslation({ x: q.x, y: t.h / 2, z: q.z });
      if (q.f >= 1) {
        q.klar = true;
        this.tungFramme(n);
        if (!t.farja) this.hand('knuffklar', q.x, 0, q.z);
      }
    });
  }

  /** En sten rullar åt det håll någon puttar. Den kan aldrig fastna, och i vattnet försvinner den. */
  private stenen(q: TungLage, n: number, styr: readonly [Styrning, Styrning]) {
    const { t } = q, dit = t.plats;
    if (q.fallet) return this.faller(q, n);
    if (q.last && q.x === dit![0] && q.z === dit![1]) return this.sjunker(q, n);
    const orkar = (i: number) => t.behov === 'bada' || this.typer[i].storlek === t.behov;
    const hall = this.hundar.map((h, i) => {
      const { x, z } = styr[i], l = Math.hypot(x, z), dx = q.x - h.x, dz = q.z - h.z, d = Math.hypot(dx, dz);
      if (q.last || h.bubbla || h.ombord || l < 0.35 || h.y > t.h * 0.6 || d > t.r + this.typer[i].kropp.radie + 0.3 || (dx * x + dz * z) / (d * l) < 0.45) return null;
      this.hundar[i].knuffar = true;
      return [x / l, z / l] as const;
    });
    if (q.snigel && !this.inneISkalet(q, n, hall.some((v, i) => v && orkar(i)))) return;
    const med = hall.flatMap((v, i) => (v && orkar(i) ? [{ v, i }] : [])), x = med.reduce((s, q) => s + q.v[0], 0), z = med.reduce((s, q) => s + q.v[1], 0), l = Math.hypot(x, z);
    const ovanpa = this.hundar.some((h) => !h.ombord && h.y > t.h - 0.3 && Math.hypot(h.x - q.x, h.z - q.z) < t.r + 0.2);
    // Ska båda hjälpas åt måste de putta åt ungefär samma håll.
    const gar = !ovanpa && med.length === (t.behov === 'bada' ? 2 : Math.max(1, med.length)) && l > med.length * 0.7;
    if (gar) {
      const rx = x / l, rz = z / l, sida = med.map(({ i }) => (this.hundar[i].z - q.z) * rx - (this.hundar[i].x - q.x) * rz);
      q.knuffas = true;
      // De hålls kvar mitt bakom stenen, eller på var sin sida om mitten när de är två.
      med.forEach(({ i }, k) => { const s = med.length < 2 ? 0 : sida[k] > sida[1 - k] ? 0.62 : -0.62; this.inre[i].knuff = [rx, rz, q.x - rz * s, q.z + rx * s, F.rullFart]; });
    }
    const fx = q.x, fz = q.z, hoga: Rundel[] = [...this.runt().filter((r) => r[0] !== q.x || r[1] !== q.z), ...this.tunga.flatMap((o): Rundel[] => (o === q || o.t.fri || o.t.blir === 'bort' ? [] : [[o.x, o.z, o.t.r]]))];
    // Nära platsen där den passar dras den in mot mitten, och det sista glider den själv.
    const kvar = dit ? Math.hypot(dit[0] - q.x, dit[1] - q.z) : 99, sug = gar && kvar < 3.5 && ((dit![0] - q.x) * x + (dit![1] - q.z) * z) / (l * kvar) > 0.6 ? klam((dit![0] - q.x) * 1.5, -1.2, 1.2) : 0;
    if (kvar < SUGER) q.last = true;
    const torr = q.last ? this.glidTill(q, dit!) : this.rullmark.rulla(q, t.r, gar ? [(x / l) * F.rullFart + sug, (z / l) * F.rullFart] : null, q.sparr, hoga, !!dit, q.klar ? t.sluttar : undefined), fart = Math.hypot(q.vx, q.vz);
    this.hundar.forEach((h, i) => {
      if (h.bubbla || h.ombord || h.y > t.h - 0.3) return;
      const dx = h.x - q.x, dz = h.z - q.z, d = Math.hypot(dx, dz) || 1, in_ = t.r + this.typer[i].kropp.radie + 0.02 - d;
      if (in_ <= 0 || med.some((m) => gar && m.i === i)) return;
      // Den som står i vägen puttas med. En sten som bara rullar långsamt stannar i stället.
      const mot = (q.vx * dx + q.vz * dz) / d;
      if (mot > 0.8) this.inre[i].skjuts = [(dx / d) * (mot + 0.8), (dz / d) * (mot + 0.8)];
      else if (mot > 0) (q.vx -= (mot * dx) / d), (q.vz -= (mot * dz) / d);
      q.x -= (dx / d) * in_;
      q.z -= (dz / d) * in_;
    });
    this.tungForm[n].form.setTranslation({ x: q.x, y: t.h / 2, z: q.z });
    if ((q.rullat += Math.hypot(q.x - fx, q.z - fz)) > 1.1 && fart > 0.5) {
      q.rullat = 0;
      this.hand('rullar', q.x, 0, q.z);
    }
    if (!torr) {
      q.borta = true;
      q.fallet = this.rullmark.over(q, t);
      this.hand('kantar', q.x, 0, q.z);
    }
    if (q.klar || q.sparr.length || (torr && Math.hypot(q.x - t.x, q.z - t.z) < Math.hypot(t.till[0] - t.x, t.till[1] - t.z))) return;
    // Med snigeln är det inte klart förrän skalet ligger på sin plats.
    q.klar = !q.snigel;
    q.sparr = this.rullmark.hacken(t.x, t.z);
    this.hand('undan', q.x, 0, q.z);
  }

  /** Snigeln håller sig fast så länge den är ute. Bara ett tomt skal går att rulla. */
  private inneISkalet(q: TungLage, n: number, puttar: boolean) {
    const s = q.snigel!, { huvud } = q.t.snigel!, { form } = this.huvudForm[n]!;
    const nara = this.hundar.some((h) => !h.bubbla && Math.hypot(h.x - q.x, h.z - q.z) < q.t.r + INST.snigel.nara);
    const hande = s.steg(nara || Math.hypot(q.vx, q.vz) > 0.05);
    if (hande) this.hand(hande, q.x, 0, q.z);
    // Huvudet är i vägen bara när det är ute.
    if (form.isEnabled() !== s.inne < 0.4) {
      form.setEnabled(s.inne < 0.4);
      form.setTranslation({ x: q.x + huvud[0], y: 1, z: q.z + huvud[1] });
    }
    if (s.redo) return true;
    q.vx = q.vz = 0;
    if (puttar && !s.radd) {
      if (s.haller > 0.7) this.hand('snigelhaller', q.x, 0.6, q.z);
      if (s.haller > 0.7) s.haller = 0;
    }
    return false;
  }
  /** Skalet lägger sig på sidan i den lösa jorden och sjunker tills det är lagom högt att hoppa upp på. */
  private sjunker(q: TungLage, n: number) {
    const s = q.snigel;
    if (!s || s.sjunk >= 1) return;
    s.sjunk = Math.min(1, s.sjunk + DT / INST.snigel.sjunker);
    this.tungForm[n].form.setTranslation({ x: q.x, y: this.skaltopp(q) - q.t.h / 2, z: q.z });
    if (s.sjunk < 1) return;
    q.klar = true;
    this.hand('skalnere', q.x, 0, q.z);
  }
  /** Så högt når en tung sak från marken. Snigelns skal är lägre när det har sjunkit ner. */
  private skaltopp({ t, snigel }: TungLage) {
    return snigel ? t.h + (t.snigel!.topp - t.h) * snigel.sjunk ** 2 * (3 - 2 * snigel.sjunk) : t.h;
  }

  /** Över kanten och ner i vattnet. Medan den faller håller den emot vid kanten, så att den som puttade inte springer efter. Sedan går det att hoppa på den. */
  private faller(q: TungLage, n: number) {
    const { form } = this.tungForm[n], f = q.fallet!;
    if (f.nere) return;
    const med = this.hundar.some((h) => !h.ombord && h.paMarken && h.y > q.t.h - 0.5 && Math.hypot(h.x - q.x, h.z - q.z) < q.t.r + 0.3), hande = f.steg(q);
    if (hande) this.hand(hande, q.x, -1.15, q.z);
    if (med) form.setTranslation({ x: q.x, y: q.t.h / 2 + f.y, z: q.z });
    if (hande === 'stenbotten') form.setRadius(0.75);
    if (form.radius() < 1) form.setTranslation({ x: q.x, y: Fallet.topp - q.t.h / 2, z: q.z });
  }

  /** Krukan har hittat hem: den glider in på sin plats och står sedan stilla. */
  private glidTill(q: TungLage, [x, z]: readonly [number, number]) {
    const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), steg = Math.min(d, F.rullFart * DT);
    if (d - steg > 1e-3) Object.assign(q, { x: q.x + (dx / d) * steg, z: q.z + (dz / d) * steg, vx: (dx / d) * F.rullFart, vz: (dz / d) * F.rullFart });
    else {
      Object.assign(q, { x, z, vx: 0, vz: 0 });
      this.hand('paplats', x, 0, z);
    }
    return true;
  }

  /** Båten ligger still tills båda har hoppat i. Sedan glider den över, och där borta går de av själva. På vägen styr de med sin tyngd. */
  private farjan(q: TungLage, n: number, styr: readonly [Styrning, Styrning]) {
    const { t, bat } = q, B = INST.bat;
    if (!t.farja || !q.klar || q.over >= 1) return;
    const pa = (h: HundLage) => h.paMarken && Math.abs(h.y - BATDACK) < 0.2 && Math.hypot(h.x - q.x, h.z - q.z) < t.r + 0.1;
    if (!q.over) {
      if (!this.hundar.every(pa)) return;
      this.hundar.forEach((h) => Object.assign(h, { vx: 0, vy: 0, vz: 0, paMarken: false, fast: '', knuffar: false, ombord: t.id }));
      this.hand('avfard', q.x, 0, q.z);
    }
    q.over = Math.min(1, q.over + DT / B.tid);
    const f = jamnt(q.over, 0.16), mjukt = Math.min(1, DT * 6), [a, b] = (bat.vill = [styr[0].x, styr[1].x]);
    // Lutar de sig åt samma håll svänger båten ordentligt, ensam bara lite. Vid stränderna går den alltid mot bryggan.
    const samma = a * b > 0 ? Math.sign(a) * Math.min(Math.abs(a), Math.abs(b)) : 0, plats = Math.max(0, Math.min(1, f / 0.14, (1 - f) / 0.24)) * B.bredd;
    bat.lut += (klam(samma + B.ensam * (a + b - 2 * samma), -1, 1) * Math.min(1, (1 - f) * 8) - bat.lut) * Math.min(1, DT * 4);
    const satt = this.hundar.map((h) => [h.x - q.x, h.z - q.z]);
    bat.sida = klam(bat.sida + bat.lut * B.fart * DT, -plats, plats);
    q.x = t.till[0] + (t.farja[0] - t.till[0]) * f + bat.sida;
    q.z = t.till[1] + (t.farja[1] - t.till[1]) * f;
    this.tungForm[n].form.setTranslation({ x: q.x, y: BATDACK - t.h / 2, z: q.z });
    this.hundar.forEach((h, i) => {
      // De sätter sig till rätta bredvid varandra och tittar framåt.
      const [fx, fz] = satt[i], x = fx + ((i ? 0.55 : -0.55) + bat.vill[i] * 0.22 - fx) * mjukt, mot = Math.PI - h.vinkel, lutar = -bat.lut * B.luta;
      this.satt(h, i, q.x + x, BATDACK + x * Math.sin(lutar), q.z + fz + (0.1 - fz) * mjukt);
      h.lutar = lutar;
      h.vinkel += Math.atan2(Math.sin(mot), Math.cos(mot)) * mjukt;
      if (q.over < 1) return;
      h.lutar = undefined;
      h.ombord = '';
      h.paMarken = true;
      this.inre[i].trygg = [h.x, 0, t.farja![1] - 3.6];
    });
    if (q.over >= 1) this.hand('landat', q.x, 0, q.z);
  }

  private tungFramme(n: number) {
    const { t, x, z } = this.tunga[n], f = this.tungForm[n].form;
    if (t.blir === 'bort' || t.blir === 'bro') f.setEnabled(false);
    // Stenen sjunker tills bara toppen sticker upp ur vattnet, och båten flyter lika högt.
    if (t.blir === 'sten') f.setTranslation({ x, y: BATDACK - t.h / 2, z });
    this.broForm[n]?.form.setEnabled(true);
  }

  // ---------- Gungbrädan ----------
  private vridVipp(n: number) {
    const q = this.vippor[n], a = q.vinkel / 2, { form } = this.vippForm[n];
    // Ovansidan ska ligga på rätt höjd, så mitten sitter en halv tjocklek under.
    form.setTranslation({ x: q.v.x + Math.sin(q.vinkel) * 0.1, y: q.v.hojd - Math.cos(q.vinkel) * 0.1, z: q.v.z });
    form.setRotation({ x: 0, y: 0, z: Math.sin(a), w: Math.cos(a) });
  }
  /** Den som kommer ner på änden som är uppe slår över brädan, och den som står på den andra änden flyger. */
  private vipporna() {
    this.vippor.forEach((q, n) => {
      const { v } = q, fria = this.hundar.map((h) => !h.ombord && !h.bubbla), pa = this.hundar.map((h, i) => (fria[i] ? q.sida(h) : 0));
      const tung = q.lut === q.mot ? pa.findIndex((s) => s === -q.mot) : -1;
      if (tung >= 0) {
        q.mot = pa[tung] as -1 | 1;
        this.hand('vipp', v.x + q.mot * v.l, 0.1, v.z, tung);
        const andra = tung ? 0 : 1;
        if (pa[andra] === -q.mot) this.kasta(andra, q);
      }
      const inom = this.hundar.map((h, i) => fria[i] && Math.abs(q.del(h.x)) < 1.08 && Math.abs(h.z - v.z) < v.b / 2 + this.typer[i].kropp.radie * 0.8);
      const star = this.hundar.map((h, i) => inom[i] && h.paMarken && Math.abs(h.y - q.hojd(q.del(h.x))) < 0.35);
      if (q.steg()) {
        this.vridVipp(n);
        this.hundar.forEach((h, i) => star[i] && this.satt(h, i, h.x, Math.max(0, q.hojd(q.del(h.x))) + 0.01, h.z));
      }
      // Ingen ska kunna stå under brädan när den slår ner. Där är det för lågt för att gå, så den som är där flyttas ut.
      this.hundar.forEach((h, i) => inom[i] && !star[i] && h.y < q.hojd(q.del(h.x)) - 0.35 && this.satt(h, i, h.x, h.y, h.z + (h.z < v.z ? -6 : 6) * DT));
    });
  }
  private kasta(i: number, q: VippLage) {
    const h = this.hundar[i], inre = this.inre[i], { kast } = INST.vipp;
    h.vy = inre.volt = Math.sqrt(2 * this.tyngd(this.typer[i].hopphojd) * LATT * kast);
    Object.assign(h, { paMarken: false, fast: '' });
    // Från änden bredvid tornet landar hunden alltid på toppen. Från den andra styr man själv.
    Object.assign(inre, { tak: Infinity, latt: LATT, mal: -q.mot === q.v.sida ? [...q.v.till] : null });
    this.hand('vippkast', h.x, h.y, h.z, i);
  }

  private portarna() {
    this.portar.forEach((q, i) => {
      const { knapp: k, block: b } = q.p;
      q.tryckt = this.hundar.some((h, n) => h.paMarken && this.typer[n].formaga === k.vem && Math.hypot(h.x - k.x, h.z - k.z) < k.r);
      if (!q.last && this.hundar.every((h) => h.z < b.z - 1 && !h.bubbla)) q.last = true;
      const iVagen = this.hundar.some((h) => Math.abs(h.z - b.z) < 1.1 && Math.abs(h.x - b.x) < b.b / 2 + 0.6);
      const oppen = q.last || q.tryckt || (q.oppen && iVagen);
      if (oppen === q.oppen) return;
      q.oppen = oppen;
      this.portForm[i].form.setEnabled(!oppen);
      this.hand('port', b.x, 1, b.z);
    });
  }

  /** Så högt når moroten just nu. Den som ska grävas fram har en jordhög över sig. */
  private morottopp(q: MorotLage) {
    return Math.max(q.m.hur === 'grav' ? MOROTHOG : 0, 0.12 + (q.m.topp - 0.12) * q.vuxen);
  }
  /** Moroten har vuxit. Kroppen följer med upp, och den som står på får åka med. */
  private vaxer(q: MorotLage, till: number) {
    const f = this.morotForm[this.morotter.indexOf(q)].form, forr = this.morottopp(q);
    q.vuxen = till;
    const topp = this.morottopp(q);
    f.setTranslation({ x: q.m.x, y: topp - q.m.topp / 2, z: q.m.z });
    f.setEnabled(true);
    this.hundar.forEach((h, i) => {
      if (h.ombord || h.bubbla || h.y < forr - 0.3 || h.y > topp || Math.hypot(h.x - q.m.x, h.z - q.m.z) > q.m.r + this.typer[i].kropp.radie) return;
      // Skjuter den upp under tassarna blir det ett skutt.
      this.satt(h, i, h.x, topp + 0.02, h.z);
      // Den som gräver sista taget själv flyttas senare i samma steg, och då räknas det från kroppens plats.
      this.inre[i].kropp.setTranslation({ x: h.x, y: h.y + this.inre[i].mitt, z: h.z }, true);
      this.inre[i].tak = Infinity;
      if (topp - forr > 0.6) (h.vy = Math.sqrt(2 * this.tyngd(this.typer[i].hopphojd) * 1.1)), (h.paMarken = false);
    });
    if (till >= 1) this.hand(q.m.hur === 'grav' ? 'skott' : 'morot', q.m.x, q.m.topp, q.m.z);
  }
  /** Ett tag till: moroten lossnar lite mer för varje, och när båda har grävt sin halva skjuter den upp ur jorden. */
  private lossa(q: MorotLage, i: 0 | 1) {
    const { morotTag } = INST.handling;
    q.tag[i]++;
    this.vaxer(q, q.tag.some((n) => n < morotTag) ? ((q.tag[0] + q.tag[1]) / (2 * morotTag)) * 0.42 : 1);
  }
  private vattnet() {
    const k = this.bana.kanna, l = this.kanna;
    if (!k) return;
    // Plattan lyder bara den hund som har samma färg. Står den andra på den händer ingenting.
    l.tryckt = k.plattor.map((p) => { const pa = this.hundar.flatMap((h, i) => (h.paMarken && Math.hypot(h.x - p.x, h.z - p.z) < p.r ? [this.typer[i].storlek] : [])); return pa.length > 0 && pa.every((s) => s === p.vem); });
    l.mal = this.morotter.findIndex((q) => q.vuxen < 1 && k.plattor.some((p, n) => l.tryckt[n] && p.vem === q.m.hur));
    const q = this.morotter[l.mal];
    if (q && !this.hundar.some((d) => Math.hypot(d.x - q.m.x, d.z - q.m.z) < q.m.r + 0.6)) this.vaxer(q, Math.min(1, q.vuxen + DT / INST.vaxtTid));
  }

  private flyg(styr: readonly [Styrning, Styrning]) {
    const b = this.bana.humla, q = this.humla, H = INST.humla, pa = (h: HundLage) => h.ombord === 'humla';
    if (!b) return;
    if (q.framme) return this.hundar.forEach((h, i) => pa(h) && this.paVagNer(h, i));
    q.aterigen -= DT;
    /** Uppe på ryggen, och inte mitt i ett språng dit eller därifrån. */
    const sitter = (h: HundLage, i: number) => pa(h) && !this.inre[i].sprang?.till && (this.inre[i].sprang?.f ?? 1) >= 1;
    this.hundar.forEach((h, i) => {
      if (!q.flyger && !q.kast && sitter(h, i) && !q.sats && styr[i].hopp > 0) {
        const x = q.x + (i ? 2.4 : -2.4), z = q.z + 1;
        q.aterigen = 1.5;
        this.hoppaAv(h, i, [x, this.golvet(i as 0 | 1, x, z, b.y) ?? b.y, z]);
      } else if (!h.ombord && !h.bubbla && q.aterigen <= 0 && Math.hypot(h.x - q.x, h.z - q.z) < 1.9 && Math.abs(h.y - b.y) < 2) this.stigPa(h, i, 'humla');
    });
    if (!q.flyger && !q.kast && this.hundar.every(sitter)) {
      // Den hukar sig och drar igång vingarna innan den lyfter.
      if (!q.sats) this.hand('sats', q.x, q.y, q.z);
      q.sats += DT;
      if (q.sats >= H.satsTid) {
        q.flyger = true;
        this.hand('lyfter', q.x, b.y - 0.4, q.z);
      }
    }
    if (q.flyger) this.flygturen(b, styr);
    else if (q.kast) {
      // Framme: den skakar loss hundarna, som far iväg i varsin båge. Medan den skakar sjunker den sista biten.
      const gatt = H.kastTid - (q.kast -= DT);
      q.x -= q.x * DT * 8;
      q.y += Math.max(-7, (LANDAR - q.y) * 8) * DT;
      q.skak = Math.sin(gatt * 34) * Math.min(1, gatt * 5) * 0.34;
      if (q.kast <= 0) {
        Object.assign(q, { framme: true, kast: 0, skak: 0 });
        this.hand('kastas', q.x, q.y + 1, q.z);
        this.hundar.forEach((h, i) => {
          const till: [number, number, number] = [i ? 3.2 : -3.2, 0, b.slut - 1.6];
          this.inre[i].sprang = { fran: [h.x, h.y, h.z], till, f: 0, hojd: 2.4, tid: 0.85 + i * 0.1, varv: 1 };
          this.inre[i].trygg = till;
        });
        return;
      }
    }
    const s = Math.sin(q.skak), c = Math.cos(q.skak), ner = Math.sin(Math.min(1, q.sats / H.satsTid) * Math.PI) * 0.22;
    this.hundar.forEach((h, i) => {
      if (!pa(h) || this.paVagNer(h, i)) return;
      const ut = i ? 0.52 : -0.52;
      this.spring(h, i, [q.x + ut * c - 1.15 * s, q.y + ut * s + 1.15 * c - ner, q.z + 0.1], Math.PI);
    });
  }
  /** Humlan eller pumpan står still vid något. Den som bara nuddar kanten har inte missat. */
  private fastnade(q: { fastnat: number; missar: number }) {
    const fore = q.fastnat;
    q.fastnat += DT;
    if (fore < INST.hjalpen.miss && q.fastnat >= INST.hjalpen.miss) q.missar++;
  }
  /** Så mycket hjälp de får förbi det som är i vägen, från 0 till 1. Första gången får de prova en stund själva, och för varje miss kommer hjälpen fortare. */
  private hjalpen(q: { fastnat: number; missar: number }) {
    const I = INST.hjalpen;
    return klam((q.fastnat - Math.max(I.minst, I.efter * I.fortare ** (q.missar - 1))) / I.mjuk, 0, 1);
  }
  /** Två spelare delar på styrningen: en i sidled och en i höjdled. */
  private flygturen(b: NonNullable<Bana['humla']>, styr: readonly [Styrning, Styrning]) {
    const q = this.humla, H = INST.humla, sida = styr[this.ensam ?? this.med('skall')].x, upp = -styr[this.ensam ?? this.med('klibb')].z;
    const nasta = b.hinder.find((n) => n.z < q.z);
    q.tid += DT;
    q.fart = Math.min(H.fart, q.fart + H.fart * DT);
    let fram = q.fart;
    if (nasta && q.z - nasta.z < 1.6) {
      const ratt = Math.abs(q.x - nasta.x) < nasta.rx && Math.abs(q.y - nasta.y) < nasta.ry;
      if (!ratt) {
        if (!q.fastnat) this.hand('duns', q.x, q.y, q.z);
        fram = 0;
        this.fastnade(q);
      } else q.fastnat = 0;
    }
    // Ingen kan fastna: efter en stund hjälper humlan till.
    const hjalp = nasta ? this.hjalpen(q) : 0;
    // Inflygningen: den tar över styrningen mjukt och glider ner mot gräset, längre ner än den får vara annars.
    const kvar = q.z - b.slut, styrs = klam(kvar / 14, 0, 1);
    q.x = klam(q.x + (sida * H.sidled * styrs + (hjalp ? klam(nasta!.x - q.x, -1, 1) * 2.5 * hjalp : 0)) * DT, -b.bredd, b.bredd);
    q.y = klam(q.y + (upp * H.hojdled * styrs + (hjalp ? klam(nasta!.y - q.y, -1, 1) * 2.5 * hjalp : 0) + 3.4 * Math.max(0, 1 - q.tid / 0.9)) * DT, Math.min(b.yMin, Math.max(q.y, LANDAR)), b.yMax);
    if (kvar < 14) {
      q.x += (0 - q.x) * DT * 2;
      q.y += Math.max(-7, (LANDAR + kvar * 0.4 - q.y) * 3) * Math.min(1, (14 - kvar) / 3) * DT;
    }
    q.z -= fram * DT;
    if (q.z > b.slut) return;
    Object.assign(q, { flyger: false, kast: H.kastTid, sats: 0 });
    this.hand('skakar', q.x, q.y, q.z);
  }

  // ---------- Maskinerna ----------
  /** Är båda på samma maskin? Då är knapparna till för den. */
  private korMaskin(h: HundLage) {
    return h.ombord !== 'humla' && this.hundar.every((d) => d.ombord === h.ombord);
  }
  private flyttaKropp(n: number) {
    const q = this.maskiner[n], fri = this.hundar?.some((h) => h.ombord === q.m.id) ?? false;
    q.kropp().forEach(([x, z, , h], k) => {
      const f = this.maskinForm[n][k].form;
      f.setTranslation({ x, y: h / 2, z });
      if (f.isEnabled() === fri) f.setEnabled(!fri);
    });
  }
  /** Högen sjunker lager för lager när de gräver. */
  private proppen(n: number) {
    this.proppForm[n].forEach((f, k) => f.form.setEnabled(0.29 * (k + 1) < this.maskiner[n].propphojd + 0.12));
  }
  private stenarna(n: number) {
    const q = this.maskiner[n];
    this.stenForm[n].forEach((f, k) => { const [x, z] = q.stenar[k][k < q.lossa ? 'till' : 'fran']; f.form.setTranslation({ x, y: PLOGSTEN.hojd / 2, z }); });
  }
  /** Högarna växer och krymper när maskinerna gräver och tippar. */
  private hogarna() {
    for (const h of this.hogar) {
      const nu = h.q.nu();
      if (nu === h.lage) continue;
      h.lage = nu;
      h.former.forEach((f, k) => f?.form.setEnabled(k === nu));
    }
  }
  /** Ett språng i en båge, upp på något eller ner igen. Sant när det är framme. */
  private spring(h: HundLage, i: number, till: [number, number, number], vinkel: number) {
    const q = this.inre[i], s = q.sprang;
    let [x, y, z] = till;
    if (s && s.f < 1) {
      s.f = Math.min(1, s.f + DT / (s.tid ?? 0.55));
      const f = s.f, hojd = s.hojd ?? Math.max(0.9, (till[1] - s.fran[1]) * 0.45);
      h.snurr = f < 1 ? f * (s.varv ?? 0) * 2 * Math.PI : 0;
      [x, y, z] = [0, 1, 2].map((n) => s.fran[n] + (till[n] - s.fran[n]) * f);
      y += Math.sin(f * Math.PI) * hojd;
    }
    this.satt(h, i, x, y, z);
    const d = vinkel - h.vinkel;
    h.vinkel += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, DT * 10);
    return !s || s.f >= 1;
  }
  private stigPa(h: HundLage, i: number, id: string) {
    this.inre[i].sprang = { fran: [h.x, h.y, h.z], till: null, f: 0 };
    Object.assign(h, { ombord: id, vx: 0, vy: 0, vz: 0, paMarken: false, fast: '', knuffar: false, hallerFormaga: false });
    this.hand('ombord', h.x, h.y, h.z, i);
  }
  private hoppaAv(h: HundLage, i: number, till: [number, number, number]) {
    this.inre[i].sprang = { fran: [h.x, h.y, h.z], till, f: 0 };
  }
  /** Är hunden på väg ner? Då sköter språnget resten. */
  private paVagNer(h: HundLage, i: number) {
    const q = this.inre[i], till = q.sprang?.till;
    if (!till) return false;
    // Den som slungas av vänder nosen dit den flyger.
    if (!this.spring(h, i, till, q.sprang!.varv ? Math.atan2(till[0] - q.sprang!.fran[0], till[2] - q.sprang!.fran[2]) : h.vinkel)) return true;
    Object.assign(h, { ombord: '', paMarken: true, vx: 0, vy: 0, vz: 0 });
    if (q.sprang!.varv) {
      // Avslängd: den rullar runt en gång till och skakar på sig.
      q.upptagen = INST.handling.rullTid;
      q.vand = null;
      h.antalRull++;
      this.hand('kullerbytta', h.x, h.y, h.z, i);
    }
    q.sprang = null;
    q.trygg = [h.x, h.y, h.z];
    return true;
  }

  private maskinerna(styr: readonly [Styrning, Styrning]) {
    this.hogarna();
    this.maskiner.forEach((q, n) => {
      const { m } = q, fore = [q.x, q.z, q.vinkel, q.plogvinkel].join();
      const har = (h: HundLage) => h.ombord === m.id;
      if (!q.klar && this.hundar.some(har)) {
        // Den startar när båda har hoppat upp.
        if (this.hundar.every((h, i) => har(h) && (this.inre[i].sprang?.f ?? 1) >= 1)) {
          const k = q.kor;
          q.steg(styr[k], styr[k ? 0 : 1], (typ, x, z) => (typ === 'plogsten' && this.stenarna(n), this.hand(typ, x, 1, z)));
          if (q.klar) {
            this.maskinStang[n]?.form.setEnabled(false);
            if (!m.vatten) this.maskinBro[n]?.form.setEnabled(true);
            this.hand('maskinklar', q.x, 2, q.z);
            this.hundar.forEach((h, i) => { const [x, z] = q.avplats(i as 0 | 1); this.hoppaAv(h, i, [x, 0, z]); });
          }
        } else
          this.hundar.forEach((h, i) => {
            // Den som väntar ensam får hoppa av igen.
            if (!har(h) || !styr[i].hopp || this.inre[i].sprang?.till || (this.inre[i].sprang?.f ?? 1) < 1) return;
            const s = Math.sin(q.vinkel), c = Math.cos(q.vinkel), sida = i ? 3 : -3;
            this.hoppaAv(h, i, [klam(q.x + sida * c, 1 - this.bana.bredd / 2, this.bana.bredd / 2 - 1), 0, q.z - sida * s]);
          });
      }
      q.ankorna((typ, x, z) => this.hand(typ, x, 0, z));
      const fritt = (x: number, z: number) => this.hundar.every((h) => h.ombord || Math.hypot(h.x - x, h.z - z) > 3.2 || Math.hypot(h.x - x, h.z - z) > Math.hypot(h.x - q.x, h.z - q.z));
      if (q.vila(fritt)) {
        this.maskinBro[n]?.form.setEnabled(true);
        this.hand('flotte', m.bro!.x, 0, m.bro!.z);
      }
      this.hundar.forEach((h, i) => {
        if (!har(h) || this.paVagNer(h, i)) return;
        this.spring(h, i, q.plats(i as 0 | 1), q.blick(i as 0 | 1));
      });
      if (fore !== [q.x, q.z, q.vinkel, q.plogvinkel].join() || this.maskinForm[n][0].form.isEnabled() === this.hundar.some(har)) this.flyttaKropp(n);
    });
  }

  // ---------- Fåren ----------
  /** Fåren viker undan för hundarna men stoppar dem aldrig. Vägen öppnas när alla får är inne i sin hage. */
  private valla() {
    this.vallningar.forEach((q, n) => {
      const pa = this.hundar.flatMap((h, i) => (h.bubbla || h.ombord ? [] : [{ x: h.x, z: h.z, r: this.typer[i].kropp.radie }]));
      q.steg(pa, this.hundar.some((h) => h.fast === q.v.rep.id), (typ, x, y, z, nr) => this.hand(typ, x, y, z, undefined, nr));
      if (q.klar === this.vagForm[n].form.isEnabled()) this.vagForm[n].form.setEnabled(!q.klar);
    });
  }

  // ---------- Jättepumpan ----------
  /** Var pumpan ligger innan den rullar: nergrävd, och till sist loss och framdragen av traktorn. */
  private pumpan() {
    const b = this.bana.rull!, q = this.rull;
    if (q.rullar) return;
    if (q.framme) {
      // Ensam rakt fram in i skogen där vägen svänger, tills den kör in i ett träd och går itu.
      const [vx, vz] = b.vila, x = vx * q.undan, z = b.slut + (vz - b.slut) * q.undan;
      if (q.undan > 0) q.rullat += Math.hypot(x - q.x, z - q.z);
      Object.assign(q, { x, y: 0, z });
    } else {
      const drag = this.maskin(b.efter);
      const dragen = drag.klar ? 1 : (drag.del + (drag.nu ? drag.f : 0)) / drag.m.delar.length;
      q.x = b.grop[0] + (b.x - b.grop[0]) * dragen;
      q.z = b.grop[1] + (b.z - b.grop[1]) * dragen;
      // De andra maskinerna tar bara bort jorden framför den. Traktorn drar den snett uppåt ur gropen.
      q.y = -b.r * NERGRAVD * (1 - dragen);
      q.rullat = b.grop[1] - q.z;
    }
    this.rullForm!.form.setTranslation({ x: q.x, y: b.r, z: q.z });
  }

  private rulla(styr: readonly [Styrning, Styrning]) {
    const b = this.bana.rull, q = this.rull, P = INST.rull;
    if (!b) return;
    const pa = (h: HundLage) => h.ombord === 'rullen', gm = b.slar ? this.maskin(b.slar) : null;
    if (q.framme && q.undan < 1) {
      q.undan = Math.min(1, q.undan + DT / P.undan);
      if (q.undan === 1) {
        this.rullForm!.form.setEnabled(true);
        this.hand('spricker', b.vila[0], 2, b.vila[1]);
      } else this.hundar.forEach((h, i) => {
        // Den som står i vägen puttas åt sidan.
        const dx = h.x - q.x, dz = h.z - q.z, d = Math.hypot(dx, dz) || 1;
        if (!h.ombord && d < b.r * 0.85 + 0.6) this.inre[i].skjuts = [(dx / d) * 9, (dz / d) * 9];
      });
    }
    if (q.undan === 1) q.krasch = Math.min(9, q.krasch + DT);
    if (!q.rullar) this.pumpan();
    if (!q.framme && this.maskin(b.efter).klar) {
      this.hundar.forEach((h, i) => {
        if (pa(h) && !q.rullar && !(gm && gm.slag >= 0) && styr[i].hopp > 0 && this.inre[i].sprang === null) this.hoppaAv(h, i, [q.x + (i ? 2 : -2), 0, q.z + b.r + 1.6]);
      });
      if (!q.rullar && this.hundar.every((h, i) => pa(h) && (this.inre[i].sprang?.f ?? 1) >= 1 && !this.inre[i].sprang?.till)) {
        // Grävmaskinen tar sats och slår till den bakifrån. Då får den fart.
        if (gm && gm.slag < 0) gm.slaTill(q.x + Math.sign(gm.x - q.x) * 1.1, q.z + b.r * 0.93 + 0.55), this.hand('svep', gm.x, 3, gm.z);
        if (!gm || gm.slag >= SLAG.traff) {
          Object.assign(q, { rullar: true, small: gm ? 1 : 0, fart: gm ? P.small : 0 });
          this.rullForm!.form.setEnabled(false);
          if (gm) this.hand('small', q.x + Math.sign(gm.x - q.x) * 1.1, 3, q.z + b.r);
        }
      }
    }
    q.springer = [false, false];
    q.vill = [0, 0];
    if (q.rullar) {
      this.hundar.forEach((_, i) => (q.springer[i] = styr[i].z < -0.3));
      const antal = q.springer.filter(Boolean).length, nasta = b.hinder.find((h) => h.z < q.z);
      q.small = Math.max(0, q.small - DT / P.smallTid);
      if (gm && gm.slag >= SLAG.traff && gm.slag < SLAG.traff + 0.6) gm.foljer = b.z - q.z;
      let fart = P.fart[antal] + P.small * q.small;
      // Av smällen skuttar den till, med hundarna på.
      q.y = q.small ? Math.max(0, Math.sin(Math.min(1, ((1 - q.small) * P.smallTid) / 0.46) * Math.PI)) * 0.55 : 0;
      const igenom = b.hinder.find((h) => Math.abs(q.z - h.z) < b.r * 0.8 && Math.abs(q.x - h.x) <= h.rx + 0.01);
      if (nasta && !igenom && q.z - nasta.z < b.r * 0.8 && Math.abs(q.x - nasta.x) > nasta.rx) {
        if (!q.fastnat) this.hand('duns', q.x, 2, q.z - b.r);
        this.fastnade(q);
        fart = 0;
        q.fart = 0;
      } else q.fastnat = 0;
      const hjalp = nasta ? klam(nasta.x - q.x, -1, 1) * 2.5 * this.hjalpen(q) : 0, [a, c] = (q.vill = [styr[0].x, styr[1].x]);
      // Den svänger för fullt bara när båda vill åt samma håll. Drar de åt var sitt håll går den rakt fram.
      const samma = a * c > 0 ? Math.sign(a) * Math.min(Math.abs(a), Math.abs(c)) : 0, sida = klam(samma + P.ensam * (a + c - 2 * samma), -1, 1) * P.sidled + hjalp;
      q.fart += klam(fart - q.fart, -8 * DT, 5 * DT);
      q.sida += klam(sida - q.sida, -22 * DT, 22 * DT);
      const fx = q.x;
      q.x = klam(q.x + q.sida * DT, -b.bredd, b.bredd);
      // Den får sin fart av slaget och går rakt ut ur pumplandet. Sedan går den att styra.
      if (q.z > b.hinder[0].z - b.r) (q.sida = 0), (q.x += (b.hinder[0].x - q.x) * DT * 6);
      // Inne i en öppning finns det inte plats att svänga.
      if (igenom) q.x = klam(q.x, igenom.x - igenom.rx, igenom.x + igenom.rx);
      if (q.z - b.slut < 14) q.x += (0 - q.x) * DT * 2;
      q.z -= q.fart * DT;
      q.rullat += Math.hypot(q.x - fx, q.fart * DT);
      b.kross.forEach(([x, z], n) => {
        if (q.krossat.has(n) || Math.hypot(x - q.x, z - q.z) > b.r + 0.4) return;
        q.krossat.add(n);
        this.hand('kross', x, 1, z);
      });
      if (q.z <= b.slut) {
        Object.assign(q, { z: b.slut, rullar: false, framme: true, fart: 0, sida: 0, y: 0 });
        // De hoppar av åt vänster, och pumpan fortsätter ensam rakt fram.
        this.hundar.forEach((h, i) => this.hoppaAv(h, i, [i ? -5.4 : -7.4, 0, b.slut - b.r * 0.6]));
        this.hand('avstigning', q.x, 0, q.z);
      }
    }
    this.hundar.forEach((h, i) => {
      if (!pa(h) || this.paVagNer(h, i)) return;
      // De springer ovanpå, bredvid varandra. Farten är bara till för benen.
      this.spring(h, i, [q.x + (i ? 0.85 : -0.85), q.y + b.r * 2 - 0.08, q.z + 0.2], Math.PI - klam(q.sida * 0.04 + q.vill[i] * 0.42, -0.65, 0.65));
      const f = q.springer[i] ? Math.max(3.5, q.fart) : q.fart * 0.5;
      h.vz = -f;
      h.vx = 0;
    });
  }

  private samla() {
    const nu = this.stegNr * DT;
    const aka = (h: HundLage) => this.maskiner.some((q) => q.m.id === h.ombord);
    // Plogen gräver fram det som ligger i åkern.
    const plog = this.maskiner.find((q) => q.plog && !q.klar && q.arm < 0.25), skar = plog?.bakom(), skopa = this.maskiner.find((q) => q.m.typ === 'lastare' && !q.klar && q.arm > 0.85 && this.hundar.every((h) => h.ombord === q.m.id));
    const nara = (x: number, y: number, z: number, r: number) =>
      this.hundar.some((h) => !h.bubbla && (h.ombord === 'rullen' ? this.rull.rullar && Math.abs(this.rull.x - x) < INST.rull.tar && Math.abs(this.rull.z - z) < this.bana.rull!.r * 0.8 : aka(h) ? Math.hypot(h.x - x, h.z - z) < 2.6 && y < 4 : h.ombord === 'humla' ? Math.hypot(this.humla.x - x, this.humla.y - y, this.humla.z - z) < 1.9 : Math.hypot(h.x - x, h.z - z) < r && Math.abs(h.y + 0.6 - y) < 1.3));
    for (const j of this.jord) j.tid = Math.max(0, j.tid - DT);
    this.bana.godis.forEach((g, n) => {
      const j = g.jord && this.jord.find((q) => q.godis === n);
      if (j) {
        // Det uppgrävda benet hamnar hos hundarna så fort det har flugit upp.
        if (j.klar && j.tid <= 0 && !this.godis.has(n)) {
          this.godis.add(n);
          this.hand('godis', g.x, g.y, g.z);
        }
        return;
      }
      if (this.godis.has(n) || g.egen || (g.under && !this.tung(g.under).klar) || !this.finns('godis', n)) return;
      if (g.plog ? !skar || Math.hypot(skar[0] - g.x, skar[1] - g.z) > 1.3 : !nara(g.x, g.y, g.z, 1.15)) return;
      this.godis.add(n);
      this.hand('godis', g.x, g.y, g.z);
    });
    this.bana.ben.forEach((g, n) => {
      if (this.ben.has(n) || g.egen || (g.under && !this.tung(g.under).klar) || (g.i && !this.blomma(g.i).haller) || !this.finns('ben', n)) return;
      if (g.med === 'plog' ? !plog?.plojerUpp(g.x, g.z) : g.med === 'skopa' ? !skopa || Math.hypot(skopa.nos()[0] - g.x, skopa.nos()[1] - g.z) > 2 : !nara(g.x, g.y, g.z, 1.25)) return;
      this.ben.add(n);
      this.hand('ben', g.x, g.y, g.z);
    });
    this.bana.hyss.forEach((s, n) =>
      this.hundar.forEach((h, i) => {
        const inne = Math.hypot(h.x - s.x, h.z - s.z) < s.r;
        if (!inne || !h.paMarken) return;
        if (s.typ === 'pol' && Math.hypot(h.vx, h.vz) > 2 && this.stegNr % 9 === 0) this.hand('pol', h.x, 0, h.z, i);
        if (s.typ === 'svamp' && h.y > 0.4) {
          // Två på samma svamp studsar dubbelt så högt.
          const bada = this.hundar.every((d) => Math.hypot(d.x - s.x, d.z - s.z) < s.r + 0.3 && d.y > 0.4);
          if (s.hopp && bada && !this.vakna.has(n)) {
            this.vakna.add(n);
            this.hand('vaknar', s.x, 0.6, s.z);
          }
          const hogt = s.hopp && this.vakna.has(n);
          this.inre[i].tak = Infinity;
          this.inre[i].latt = s.hopp ? LATT : 1;
          h.vy = Math.sqrt(2 * this.tyngd(this.typer[i].hopphojd) * (s.hopp ? LATT * s.hopp[hogt ? 1 : 0] : bada ? 6 : 3));
          h.paMarken = false;
          this.hand(hogt ? 'storstuds' : 'studs', h.x, h.y, h.z, i);
        }
      }));

    const sak = this.bana.sak;
    if (sak) {
      // Vid skogskanten hinner pumpan smälla i trädet först, så att man ser det.
      if (!this.sakHittad && (!this.bana.rull || this.rull.krasch > 0.8) && (this.egna.sakFramme?.() ?? true) && this.hundar.every((h) => Math.hypot(h.x - sak.x, h.z - sak.z) < 4)) {
        this.sakHittad = true;
        this.hand('sak', sak.x, (sak.y ?? 0) + 0.6, sak.z);
        this.inre.forEach((q) => (q.ylTid = -99));
      }
      if (this.sakHittad && !this.klar && this.inre.every((q) => nu - q.ylTid < INST.samtidigt)) {
        if (this.egna.yl?.() === false) this.inre.forEach((q) => (q.ylTid = -99));
        else (this.klar = true), this.hand('yl', sak.x, (sak.y ?? 0) + 1, sak.z);
      }
    }
    const m = this.moment(), nr = m ? this.bana.moment.indexOf(m) : -2;
    // Ett nytt moment, något hittat eller en bit längre fram än förut: då behövs ingen hjälp på ett tag.
    const framst = Math.min(...this.hundar.map((h) => h.z)), vidare = framst < this.langst - 1;
    if (vidare) this.langst = framst;
    this.utanFramsteg = nr === this.momentNr && !vidare && !this.framsteg ? this.utanFramsteg + DT : 0;
    this.momentNr = nr;
    this.framsteg = false;
  }

  frigor() {
    this.varld.free();
  }
}
