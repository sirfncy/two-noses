import { INST } from '../installningar';
import type { Maskin, Rull } from './maskiner';
import type { Frukt } from './frukter';
import { ramen, type Strand } from './strand';
import type { Egna } from './tillagg';
import type { Vall } from './vallning';
import type { Sparat, Varld } from './varld';

/** En värld är bara data. Reglerna, grafiken, hjälpen och kompisen läser samma beskrivning. Spelet går mot -z. */
export interface Block {
  x: number;
  /** Ovansidans höjd. */
  topp: number;
  z: number;
  b: number;
  h: number;
  d: number;
  typ: 'mark' | 'hylla' | 'mur' | 'hal' | 'port' | 'bro' | 'osynlig';
  /** Vriden runt sin egen mitt. */
  vrid?: number;
  /** En rund kropp i stället för en låda. Då är b bredden tvärs över. */
  rund?: boolean;
  /** Ovansidan sluttar bortåt och slutar på den här höjden på bortre sidan. */
  slutt?: number;
  /** Vad en hylla är för något. Utan det är den en klippa. */
  form?: 'stubbe' | 'sten' | 'torn' | 'stenmur' | 'slant' | 'bal' | 'balar' | 'rulle' | 'bjork' | 'ronn' | 'trumma' | 'lador' | 'ror' | 'pumpa' | 'karra' | 'rortrave';
  /** Muren är ett staket av trä i stället för en häck. */
  staket?: boolean;
  /** Formen uppifrån på ett stycke mark: runda hörn, vikar och uddar, se `strand.ts`. Utan den är det en rektangel. */
  strand?: Strand;
  /** På en ö som går tvärs över banan: så långt in hörnen är rundade, bortre vänstra, bortre högra, främre högra och främre vänstra. Resten av stranden står i `kusten.ts`. */
  horn?: readonly [bv: number, bh: number, fh: number, fv: number];
}
/** Boet är en ring av väggar: radien till väggens mitt och hur tjock den är. Hålet vetter mot kameran. */
export const BO = { r: 2.05, tjock: 0.5 } as const;
/** Hålen in till banans bon, dit bara den lilla kommer in, och om en plats är inne i ett av dem. Den som står ovanpå är inte inne. */
export const bon = (b: Bana) => b.block.filter((q) => q.typ === 'hal' && q.topp < 4 && q.d < 1);
export const iBoet = (p: { x: number; z: number; y?: number }, hal: { x: number; z: number }) => (p.y ?? 0) < 2.4 && Math.hypot(p.x - hal.x, p.z - hal.z + BO.r) < BO.r + 0.05;
/** Blockets ytterkanter uppifrån, även när det är vridet: vänster, höger, längst bort och närmast. */
export function kanterna(block: Block): [number, number, number, number] {
  const { x, z, b, d, vrid = 0, strand } = block;
  if (strand) return [...ramen(block)];
  const c = Math.abs(Math.cos(vrid)), s = Math.abs(Math.sin(vrid)), bx = (c * b + s * d) / 2, bz = (s * b + c * d) / 2;
  return [x - bx, x + bx, z - bz, z + bz];
}
export interface Blomma {
  id: string;
  x: number;
  y: number;
  z: number;
  r: number;
  /** Sekunder den är öppen när någon har väckt den. */
  tid: number;
  /** Vems knapp som väcker den. Skallarens blommor är blå, klibbarens är gula. */
  vackare?: 'skall' | 'klibb';
  /** Blommor med samma rot sitter på en ranka. De är öppna så länge någon håller i den, och ingen behöver väcka dem. */
  rot?: string;
  /** Kan inte öppnas förrän den här tunga saken är borta. */
  blockas?: string;
  /** En tulpan är ingen plattform, men kan ha ett guldben i sig. */
  tulpan?: boolean;
}
/** En 'kropp' är något som ritas på annat håll, till exempel en trädstam vid kanten. Här får den sin kropp, så att ingen kan stå inne i den. */
export interface Rund { typ: 'silo' | 'sten' | 'bok' | 'kon' | 'kropp'; x: number; z: number; r: number; h: number }
/** Något att hålla fast i. `r` är hur mycket längre bort än vanligt det går att nå. Med `mun` är x och z repets lösa ände, som tas i munnen, och `mun` är dit det går. */
export interface Rot { id: string; x: number; z: number; r?: number; mun?: readonly [number, number] }
export interface Tung {
  id: string;
  x: number;
  z: number;
  r: number;
  h: number;
  till: [number, number];
  /** skall: den rör sig inte av knuffar, utan av en groda som hjälper till när någon skäller på den. */
  behov: 'liten' | 'stor' | 'bada' | 'skall';
  /** Vad som händer när den är framme. */
  blir: 'bort' | 'kvar' | 'sten' | 'bro';
  utseende: 'sten' | 'arta' | 'kruka' | 'bat' | 'bal' | 'snigel';
  /** Rullar åt det håll någon puttar. Den räknas som undan när den har kommit lika långt från sin plats som `till` ligger. */
  fri?: boolean;
  /** Så nära stranden sluttar marken ner mot vattnet. När saken är undan rullar den i av sig själv därifrån, så att den aldrig blir liggande framför nästa pussel. */
  sluttar?: number;
  bro?: Block;
  /** En båt: när båda hundarna är på åker den hit av sig själv. */
  farja?: [number, number];
  /** Grodans platser. Ett skall och den hoppar från plats till plats, och till sist upp på saken, som välter. */
  groda?: [number, number, number][];
  /** Hör till ett sidospår och behövs inte för att komma vidare. */
  valfri?: boolean;
  /** Platsen där den passar. Kommer den nära glider den dit och står sedan stilla. En sådan sak kan inte rulla i vattnet. */
  plats?: [number, number];
  /** Så många meter före `till` börjar den glida av sig själv. */
  glid?: number;
  /** Någon bor i den och håller sig fast tills någon skäller. huvud är var huvudet sticker ut, räknat från mitten, och topp hur hög den är när den har sjunkit ner på sin plats. */
  snigel?: { huvud: [number, number]; topp: number };
}
/** En gungbräda över en rund sten, längs x. Den som hoppar ner på änden som är uppe kastar upp den som står på den andra. */
export interface Vipp {
  id: string;
  x: number;
  z: number;
  /** Från mitten ut till änden, brädans bredd och hur högt mitten ligger. */
  l: number;
  b: number;
  hojd: number;
  /** Änden bredvid tornet: -1 är vänster och 1 är höger. Den som kastas därifrån landar på `till`. */
  sida: -1 | 1;
  till: [number, number, number];
}
/** `vem` är hunden som plattan har samma färg som. För den andra händer ingenting. */
export interface Port { knapp: { x: number; z: number; r: number; vem: 'skall' | 'klibb' }; block: Block }
/** hur: vems platta som vattnar den, eller att den grävs fram. */
export interface Morot { x: number; z: number; r: number; topp: number; hur: 'liten' | 'stor' | 'grav' }
/** Varje hund har sin egen platta. Den drar ner kannans pip med ett rep och vattnar hundens egen morot. */
export interface Kanna { x: number; z: number; r: number; plattor: { x: number; z: number; r: number; vem: 'liten' | 'stor' }[]; morotter: Morot[] }
/** Öppningen humlan måste igenom. rx för den som styr i sidled, ry för den som styr i höjdled. */
export interface Hinder { z: number; x: number; y: number; rx: number; ry: number; typ: 'solros' | 'ranka' | 'tunnel' }
export interface Humla { x: number; y: number; z: number; slut: number; hinder: Hinder[]; bredd: number; yMin: number; yMax: number }
export interface Godis {
  x: number;
  y: number;
  z: number;
  scen: number;
  /** Ligger under en tung sak. */
  under?: string;
  /** Sitter fast och sticker upp ur något, som en snödriva. Då står det still och lutar i stället för att snurra. Högen ritar kapitlet. */
  sticker?: boolean;
  /** Ligger nergrävt i en jordhög, med ena änden uppe ur jorden. */
  jord?: boolean;
  /** Ligger under åkern och kommer upp när plogen går över. */
  plog?: boolean;
  /** Kapitlets egna regler delar ut det, och `vy.egenplats` säger var det syns. */
  egen?: boolean;
}
/** med: plogen gräver fram det, eller skopan når det när den är högst upp. */
export interface Guldben { x: number; y: number; z: number; under?: string; i?: string; med?: 'plog' | 'skopa'; /** Som för godiset: kapitlets egna regler delar ut det. */ egen?: boolean }
export interface Skal { x: number; y: number; z: number; scen: number }
/** Skålens form: bred nertill och smalare upptill, så att även den lilla hunden kan springa upp på den. */
export const SKAL = { nere: 1.1, uppe: 0.84, hojd: 0.56 };
/** x är mitten där hundarna börjar. Står den mitt på stigen ställs själva skålen bredvid. */
export const skalX = (s: Skal) => s.x || 3.2;
/** En bra plats att dricka på: till vänster (-1) eller till höger (1) om skålen. Det går lika bra var som helst runt den. */
export const drickplats = (s: Skal, sida: number, radie: number): [x: number, z: number] => [skalX(s) + sida * (SKAL.nere + radie + 0.16), s.z + 0.15];
/** Det går att gräva inom den här bredden från mitten av en jordhög. */
export const JORD = { r: 1.1, hojd: 0.2 };
export interface Hyss {
  typ: 'pol' | 'groda' | 'svamp';
  x: number;
  z: number;
  r: number;
  /** En hoppsvamp: så högt kastar den en ensam hund, och så högt när båda har studsat på den tillsammans. */
  hopp?: [ensam: number, bada: number];
}

export type Yta = [x0: number, x1: number, z0: number, z1: number];
/** Gården vid sidan av banan. Den är bara för ögat: allt ligger utanför kanten, ingen kan gå in där och inget hör till ett pussel. */
export interface Gard {
  ladugard: [x: number, z: number, vinkel: number];
  /** Planen framför ladugården, där hönsen går. */
  plan: Yta;
  pump: [x: number, z: number];
  /** Hagarna har gärdsgård runt om. */
  hagar: { ruta: Yta; djur: 'far' | 'gris' | 'ko'; antal: number }[];
}

/** Vart en hund ska, och vad den ska göra där. Används av kompisen, hjälpen och testerna. */
export interface Mal {
  x: number;
  z: number;
  /** skall: tryck när du är framme. hall: håll fast. tryck: fortsätt gå åt det här hållet. */
  gor?: 'skall' | 'hall' | 'knuffa';
  /** Riktning att knuffa åt. */
  mot?: [number, number];
  /** Så nära räknas som framme. */
  nara?: number;
  /** Hur hårt den som knuffar drar sig in mot sin plats i sidled, 0,6 om inget sägs. */
  sidled?: number;
}
export interface Moment {
  id: string;
  scen: number;
  /** Ungefär var momentet är, för att veta om spelarna är i närheten. */
  z: number;
  x?: number;
  klar: (v: Varld) => boolean;
  /** null = inget att göra just nu, var nära kompisen. */
  skall: (v: Varld, hund: 0 | 1) => Mal | null;
  klibb: (v: Varld, hund: 0 | 1) => Mal | null;
  /** Behövs inte för att komma vidare. */
  extra?: boolean;
  /** Datorns hund börjar genast, utan att vänta in spelaren. För det som bara följer på något spelaren nyss gjorde. */
  direkt?: boolean;
  /** Den här hunden har hamnat på fel sida om något och kan inte ta sig tillbaka själv, till exempel efter ett hopp från vännens huvud. Då hämtar en bubbla den till vännen. */
  fel?: (v: Varld, hund: 0 | 1) => boolean;
  /** Så nära spelaren måste vara för att datorns hund ska börja, i meter. Större där hundarna är på olika platser och hjälper varandra på avstånd. */
  nara?: number;
  /** Här lyssnar någon farlig. Datorns hund visar vad han vill utan att skälla. */
  tyst?: boolean;
}
export interface Bana {
  id: string;
  /** Vad världen är målad som. */
  miljo: 'tradgard' | 'aker' | 'skog' | 'hav' | 'fabrik' | 'fjall' | 'rymd' | 'oken' | 'djungel' | 'kontor';
  namn: string;
  nr: string;
  /** Kapitlet efter det här. Skylten landar i slutet av resan dit. */
  nasta?: { nr: string; namn: string };
  start: [number, number, number];
  bredd: number;
  /** Golven slutar tvärt, som inomhus. Annars buktar markens kanter som en strand. */
  raka?: boolean;
  /** Det som kapitlets egna regler har i vattnet, som svampar att gå på: ytorna [x0, x1, z0, z1]. Där får stranden inga stora uddar. */
  lugnt?: readonly (readonly [x0: number, x1: number, z0: number, z1: number])[];
  /** Hur höga hoppen är och hur länge de varar, räknat i vanliga hopp. På månen är båda större. */
  tyngd?: { hojd: number; tid: number };
  zMin: number;
  zMax: number;
  scener: string[];
  block: Block[];
  blommor: Blomma[];
  rotter: Rot[];
  /** Runda saker att springa runt: silon, stenar och trädstammar. */
  runda: Rund[];
  tunga: Tung[];
  vippor: Vipp[];
  portar: Port[];
  kanna?: Kanna;
  humla?: Humla;
  maskiner: Maskin[];
  /** Får som står i vägen och ska vallas in i sin hage. */
  vallningar: Vall[];
  /** Jättepumpan som hundarna springer ovanpå. */
  rull?: Rull;
  godis: Godis[];
  ben: Guldben[];
  skalar: Skal[];
  /** Har kapitlet fått fler skålar sedan en sparning gjordes: så många skålar som fanns då, och vilken skål var och en av dem är nu. Den första listan gäller också sparningar som inte säger hur många det var. */
  forrSkalar?: { antal: number; nu: number[] }[];
  hyss: Hyss[];
  /** Den hittade saken i slutet, där hundarna ylar ihop. */
  sak?: { x: number; z: number; /** Så högt ligger marken där. */ y?: number; typ?: 'stovel' | 'mossa' | 'paraply' | 'kasse' | 'halsduk' | 'termos' | 'solglasogon' | 'solhatt' };
  /** Planket där världen tar slut. */
  staket?: number;
  gard?: Gard;
  /** Husse svarar med en vissling när hundarna ylar vid det de har hittat. 1 är långt borta, och för varje kapitel kommer den närmare. */
  vissling?: number;
  moment: Moment[];
  /** Frukter som ger en kraft en stund, se `frukter.ts`. */
  frukter?: Frukt[];
  /** Reglerna som bara det här kapitlet har, se `tillagg.ts`. */
  egna?: Egna;
}

export const tomBana = (o: Partial<Bana> & Pick<Bana, 'id' | 'namn' | 'nr' | 'bredd' | 'zMin' | 'zMax'>): Bana => ({
  miljo: 'tradgard', start: [0, 0, 0], maskiner: [], vallningar: [], runda: [], scener: [], block: [], blommor: [], rotter: [], tunga: [], vippor: [], portar: [], godis: [], ben: [], skalar: [], hyss: [], moment: [], ...o,
});

/** Allt som måste vara löst för att stå vid en viss vattenskål. Används av menyn som hoppar mellan scener. */
/** Så många ben är hela kapitlet värt: de små, och de stora som är värda flera var. */
export const fullt = (b: Bana) => Math.min(INST.fullt, b.godis.length + b.ben.length * INST.guldben);
/** Vilken skål en sparning gäller, även om kapitlet har fått fler skålar sedan dess. */
export function sparadSkal(b: Bana, s: Pick<Sparat, 'skal' | 'skalar'>): number {
  const forr = s.skalar === b.skalar.length ? undefined : s.skalar === undefined ? b.forrSkalar?.[0] : b.forrSkalar?.find((q) => q.antal === s.skalar);
  return Math.max(0, Math.min(b.skalar.length - 1, forr ? forr.nu[s.skal] ?? 0 : s.skal));
}
/**
 * Godiset i en sparning pekas ut med nummer. Har kapitlet fått en ny lista sedan det sparades pekar numren fel.
 * Då får man igen lika stor del av godiset, och det är det första på vägen fram till skålen som räknas som taget.
 */
export function sparatGodis(b: Bana, s: Pick<Sparat, 'godis' | 'skal' | 'antal'>): number[] {
  const antal = s.antal ?? 100;
  if (antal === b.godis.length) return s.godis.filter((n) => n < antal);
  const z = b.skalar[Math.min(s.skal, b.skalar.length - 1)]?.z ?? -Infinity;
  const vagen = b.godis.flatMap((g, n) => (g.jord || g.egen || g.z < z ? [] : [n])).sort((p, q) => b.godis[q].z - b.godis[p].z);
  return vagen.slice(0, Math.round((s.godis.length * b.godis.length) / antal));
}
export function lostaFore(b: Bana, skal: number): string[] {
  const z = b.skalar[skal].z;
  return [
    ...b.tunga.filter((t) => !t.valfri && t.z > z).map((t) => t.id),
    ...b.portar.flatMap((p, i) => (p.block.z > z ? [`port${i}`] : [])),
    ...(b.kanna?.morotter ?? []).flatMap((m, i) => (m.z > z ? [`morot${i}`] : [])),
    ...(b.humla && b.humla.slut > z ? ['humla'] : []),
    ...b.maskiner.filter((m) => m.z > z).map((m) => m.id),
    ...b.vallningar.filter((q) => q.grind.z > z).map((q) => q.id),
    ...(b.rull && b.rull.slut > z ? ['rullen'] : []),
    ...(b.egna?.pussel ?? []).filter((q) => q.z > z).map((q) => q.id),
  ];
}

/** Vilka av markens två kanter som buktar: inte den som döljs av ett annat stycke mark. */
export function kanter(b: Bana, m: Block) {
  if (b.raka) return { fram: false, bak: false };
  const mark = b.block.filter((q) => q.typ === 'mark' && q !== m);
  const fri = (z: number) => !mark.some((q) => q.topp >= m.topp && Math.abs(q.z - z) <= q.d / 2 + 0.01);
  return { fram: fri(m.z + m.d / 2), bak: fri(m.z - m.d / 2) };
}
