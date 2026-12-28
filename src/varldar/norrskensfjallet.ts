import { INST } from '../installningar';
import { tomBana, type Block, type Godis, type Mal, type Moment, type Yta } from '../regler/bana';
import type { Ungplan } from '../regler/bjornungen';
import { Fjallet, fjallet, type Fjallplan } from '../regler/fjallet';
import { klam, kurva, type P3 } from '../regler/fjallvagar';
import type { IsbitLage } from '../regler/isblock';
import type { Isflack } from '../regler/isflackar';
import type { BageLage } from '../regler/norrsken';
import type { Lavinplan } from '../regler/lavinen';
import { type Liftplan, liftkroppar } from '../regler/ankarliften';
import { banhojd, flygvag, hojdlinje, ramphojd, type Sladbana } from '../regler/slade';
import type { Varld } from '../regler/varld';
import { bradan, type Isrum } from '../regler/blankisen';
import { BREDD, fynd, over, rad, vid } from './delar';
import { fjallkust } from './fjallkust';

/**
 * Kapitel 6: Norrskensfjället. Ett rött rep mellan hundarna: den stora är ankare och den lilla svingar.
 * Isväggen med repet, istunnlarna där allt glider, norrskenet som blir en väg och till sist släden ner för fjället och upp på den högsta toppen.
 */
const H = BREDD / 2;
/** Så högt ligger varje avsats. */
export const HOJD = { A: 4, AS: 6.4, T: 10.5, R2: 12.8, R3: 16.1, I2: 16.8, STJARN: 19.8, SJO: 16, B: 20.6, S: 17.5, TOPP: 24, D: 1.2 } as const;
/** Ett stycke mark mellan x0 och x1 och från z0 (närmast kameran) till z1. Bilden till det ritas i `fjall.ts`. */
const flak = (x0: number, x1: number, z0: number, z1: number, topp: number, h = topp + 3, typ: Block['typ'] = 'osynlig'): Block => ({ x: (x0 + x1) / 2, topp, z: (z0 + z1) / 2, b: x1 - x0, h, d: z0 - z1, typ });
/** Marken runt en vattenskål. Bara den här sortens mark vet datorns hund att den kan dricka på. */
const skalmark = (z0: number, z1: number, topp: number) => flak(-H + 0.5, H - 0.5, z0, z1, topp, 1, 'mark');
/** En backe som sluttar bortåt, från `topp` närmast kameran till `slutt`. */
const backe = (x0: number, x1: number, z0: number, z1: number, topp: number, slutt: number): Block => ({ ...flak(x0, x1, z0, z1, topp, Math.max(topp, slutt) + 3), slutt });

const { A, AS, T, R2, R3, I2, SJO, STJARN, B, S, TOPP, D } = HOJD;
/** Vallar av is på en avsats, med en öppning i mitten där man kommer upp: var framsidan är, halva öppningen, marken och hur hög vallen är. De är för höga att hoppa över, och den som står bakom dem syns genom ett titthål. */
export const ISKANTER: [z: number, halv: number, topp: number, hojd: number][] = [[-93, 2.1, T, 2.1], [-105, 1.8, R2, 1], [-181.4, 3.4, R3, 1]];
const iskant = ([z, halv, topp, hojd]: (typeof ISKANTER)[number]): Block[] => [flak(-H, -halv, z, z - 0.7, topp + hojd), flak(halv, H, z, z - 0.7, topp + hojd)];
// ---------- Isväggen ----------
/** Hyllan på andra sidan klyftan, där vinschen står, och hur hög den är. */
const HYLLAN: Yta = [5.2, H, -73, -68.9], HY = 5.2;
/**
 * Den blanka isen i tunneln, i två rum. Ingen kommer igenom ensam: den ena är stopp för den andra. I det andra finns ett valv som bara den lilla glider under, och en curlingsten som man måste vänta in.
 * Varje läge som hundarna kan hamna i går att ta sig vidare från, det räknar `Isbrada` ut och testerna provar.
 */
export const BLANKA: Isrum[] = [
  { id: 'blank1', z: -129, ut: 5, karta: ['.#....i', '.......', '...#.#.', '.......', '..##...', '.......'] },
  { id: 'blank2', z: -147, ut: 2, curling: 3, karta: ['.......', 'i....#.', '...n...', '.......', '..##...', '#..#...', '.......'] },
];
/** Muren av snö bortom ett rum, med öppningen där man kommer ut. */
const vallarna = (d: Isrum): Block[] => { const b = bradan(d), x = b.x(d.ut); return [flak(-8.4, x - 1.2, b.slut, b.slut - 0.7, R2 + 1), flak(x + 1.2, 8.4, b.slut, b.slut - 0.7, R2 + 1)]; };
const MARKEN: Block[] = fjallkust(HOJD, [
  flak(-H, H, 14, -17, A), skalmark(9, -7, A), flak(-H, -2.2, -17, -28, A),
  // Den första klyftan, med mjuk snö i botten och en backe upp igen.
  flak(-H, H, -17, -33.5, 0), backe(8, 14, -17, -22.5, A, 0),
  flak(4.4, H, -22.5, -33.5, A), flak(-H, H, -33.5, -52, A),
  // Klyftan tar slut vid en klippa till vänster om bron, så att ingen blir instängd bakom den.
  flak(-H, -8.5, -27.8, -33.7, A + 2.4),
  // Åsen bakom den runda isen, med en lång backe ner på andra sidan.
  flak(-H, H, -52, -57, AS), backe(-H, H, -57, -64, AS, A), flak(-H, -2.6, -64, -73, A),
  // Den andra klyftan, nedanför isväggen.
  flak(-2.6, H, -64, -73, 0), backe(-2.6, 2.2, -64, -69, A, 0),
  flak(HYLLAN[0], HYLLAN[1], HYLLAN[3], HYLLAN[2], HY),
  // Väggen, med en nisch under snöhyllan.
  flak(-H, H, -75.6, -94.5, T), flak(-H, 8.6, -73, -75.6, T), flak(11.8, H, -73, -75.6, T), flak(8.6, 11.8, -73, -75.6, 6.9), flak(8.6, 11.8, -73, -75.6, T, 1.2), skalmark(-77, -92, T),
  // Isbacken att åka rutschkana från, med ett trappsteg upp.
  { x: 8, z: -44.4, topp: 5.1, b: 2.4, d: 2.4, h: 4, typ: 'osynlig', rund: true }, { x: 11, z: -44.6, topp: 6.3, b: 3.4, d: 3.4, h: 5, typ: 'osynlig', rund: true },
  // ---------- Istunnlarna ----------
  // Väggen med mynningen där isproppen sitter.
  flak(-H, H, -94.5, -105, T), ...iskant(ISKANTER[0]), flak(-H, H, -105, -121, R2), ...iskant(ISKANTER[1]),
  // Sprickan som isblocket ska kila fast sig i.
  flak(-H, H, -126.2, -181.4, R2), flak(-H, H, -181.4, -209, R3), ...iskant(ISKANTER[2]), skalmark(-185, -201, R3),
  // Vallarna runt den blanka isen. Bortom varje rum är det en öppning i dem.
  ...BLANKA.flatMap((d) => vallarna(d)), flak(-H, -8.4, BLANKA[0].z, bradan(BLANKA[1]).slut - 0.7, R2 + 1.2), flak(8.4, H, BLANKA[0].z, bradan(BLANKA[1]).slut - 0.7, R2 + 1.2),
  // Ravinen med den varma källan. Över den går bara trappan av snö som hundarna skjuter upp med snökanonen.
  flak(-H, H, -222.6, -234, R3),
  // ---------- Norrskensvägen ----------
  // Den första bågen går över en grop med mjuk snö. Sedan är det bara moln under.
  flak(-H, H, -234, -244, 12.4), backe(8, H, -234, -239, R3, 12.4),
  { x: 0, z: -250.5, topp: R3, b: 14.6, d: 14.6, h: 6, typ: 'osynlig', rund: true }, { ...skalmark(-245.7, -255.3, R3), b: 9.6 }, { x: -8.5, z: -266.5, topp: STJARN, b: 4, d: 4, h: 3, typ: 'osynlig', rund: true },
  // Isbjörnens platå. Kanterna av snö, rampen och vallarna på den hör till `bjornen.ts`.
  flak(-10.5, 10.5, -268.9, -299.2, I2), flak(10.5, H, -295, -299.2, I2),
  // Sjön med den tunna isen, och stranden på andra sidan. Mammans väg går till höger om den, bakom vallen. Flaket, stocken och muren hör till `bjornungen.ts`.
  flak(-10.5, 10.5, -299.2, -320.2, SJO), backe(-10.5, 10.5, -320.2, -322.4, SJO, I2), flak(10.5, H, -299.2, -350, I2),
  flak(-10.5, 10.5, -322.4, -358.4, I2), { ...skalmark(-349.8, -354.2, I2), b: 19 }, flak(10.3, 11, -295.5, -348, I2 + 1.05),
  // En kant av snö som man måste upp på, och de två valven där snön ligger tung ovanför öppningen.
  flak(-10.5, 10.5, -326.6, -328.4, I2 + 1.1), backe(-10.5, 10.5, -328.4, -332.2, I2 + 1.1, I2), ...[-334.65, -339.85].flatMap((z) => [flak(-10.5, -1.75, z, z - 0.7, I2 + 2.2), flak(1.75, 10.4, z, z - 0.7, I2 + 2.2)]),
  // Andra sidan gapet: krönet där vajern brister, och backen ner till släden.
  flak(-H, H, -371.6, -373.6, B), backe(-H, H, -373.6, -379.2, B, S),
  flak(-H, H, -376, -394, S), skalmark(-379.6, -390, S),
  // ---------- Lavinen utför och liften upp igen. Backen däremellan är en enda yta, se `BACKEN` ----------
  flak(-H, H, -611.6, -648, D), skalmark(-622, -640, D),
  flak(-H, H, -812, -833.6, S),
  // ---------- Släden: fjällets högsta topp ----------
  { x: 0, z: -1133, topp: TOPP, b: 27, d: 27, h: 6, typ: 'osynlig', rund: true }, { ...skalmark(-1124, -1141, TOPP), b: 17 },
]);
/** Banan utför: över kanten, ner genom molnen, genom dalen och upp för hoppbacken till fjällets högsta topp. */
const SLADEN: Sladbana = {
  x: 0.6, y: S, z: -831.2, kant: -833.5, bredd: 5.5,
  hojd: [[-832, S], [-835, 17], [-845, 10.4], [-855, 8], [-873, 7.2], [-889, 5.2], [-905, 4.8], [-947, 3], [-965, 2.6], [-981, 1.4], [-989, 1], [-1019, 1], [-1033, 0.6], [-1046, 0.2], [-1060, 0.6], [-1068, 3.2], [-1074, 8.2]],
  sprickor: [
    { z: -868, d: 5, b: 3.4, hopp: 1, granar: [{ gran: [-8.6, -864], ramp: -3 }] },
    { z: -896, d: 5.6, b: 3.4, hopp: 1.4, granar: [{ gran: [8.8, -891.5], ramp: 3.2 }] },
    { z: -950, d: 6, b: 2.4, hopp: 1.9, granar: [{ gran: [-8.8, -945], ramp: -3.6 }, { gran: [8.8, -946.5], ramp: 3.6 }] },
    { z: -978, d: 6.6, b: 4.4, hopp: 2.6, granar: [{ gran: [-9.4, -972.5], ramp: 0 }] },
    { z: -1030, d: 5.4, b: 2.4, hopp: 1.5, granar: [{ gran: [8.6, -1025], ramp: 1.8 }, { gran: [-8.6, -1027], ramp: -3.8 }] },
  ],
  ranna: [-909, -937], ridan: -913.5,
  sjo: [-989, -1018],
  gubbar: [[1.6, -880], [-2.6, -934], [2.4, -962.5], [-1.8, -1041]],
  hopp: { fran: [0, 8.2, -1074], hogst: [0, 33.5, -1102], till: [0, TOPP + 0.1, -1123.4], tid: 5.2, alle: [[-7.4, -1050], [7.4, -1053], [-7, -1056.5], [7, -1060], [-6.6, -1063.5], [6.6, -1067]] },
  slut: [6.9, TOPP, -1129.6], av: [[-1.5, TOPP, -1126], [1.5, TOPP, -1126.6]],
};
/** Fjällsidan där lavinen går, dalen under molnen och backen upp där liften går: z och hur högt det är där. */
export const BACKEN: [z: number, y: number][] = [[-392, S], [-395, 16.8], [-411, 13.9], [-425, 12.5], [-444, 10.2], [-462, 9.4], [-478, 7.9], [-498, 5.9], [-516, 5], [-534, 4], [-554, 2.9], [-574, 2.3], [-592, 1.6], [-610, D], [-648, D], [-660, 2], [-682, 4.7], [-708, 7.3], [-734, 9.9], [-760, 12.5], [-786, 15.1], [-801, 16.6], [-811, S], [-816, S]];
/** Snön släpper när bommen har slagit upp. Hindren kommer i otakt, och de två sista kräver båda på en gång. */
const LAVINEN: Lavinplan = {
  id: 'lavinen', bom: [0, S, -390.4], start: -392, hojd: BACKEN, bredd: 4.3, mur: -612, slut: -619.5,
  hinder: [
    { typ: 'vagg', z: -418 }, { typ: 'bom', z: -432 }, { typ: 'spricka', z: -443 }, { typ: 'vagg', z: -454 }, { typ: 'sten', z: -462.5, x: 1.6 }, { typ: 'tappar', z: -470.5 }, { typ: 'vagg', z: -478 },
    { typ: 'bom', z: -493 }, { typ: 'spricka', z: -499.5 }, { typ: 'sten', z: -509, x: -1.8 }, { typ: 'tappar', z: -518 }, { typ: 'bom', z: -525.5 }, { typ: 'vagg', z: -533 }, { typ: 'spricka', z: -544.5 },
    { typ: 'sten', z: -552, x: 0 }, { typ: 'vagg', z: -558 }, { typ: 'bom', z: -565 }, { typ: 'spricka', z: -573 }, { typ: 'port', z: -590 }, { typ: 'spricka', z: -600 }, { typ: 'port', z: -612 },
  ],
  is: [[-483, -488.5], [-536.5, -541], [-578, -582.5]],
  platser: [-396, -435.5, -457, -482, -503, -528, -547, -568, -594],
};
/** Hopp och duckning visas en gång var. Resten är det som bara liften har: att hålla bygeln rak med sin tyngd när det blåser från sidorna och när den ena måste över på vännens sida. */
const LIFTEN: Liftplan = {
  id: 'liften', x: 0, bas: -644.4, topp: -813, hojd: BACKEN, av: [[-1.6, S, -815.6], [1.6, S, -815.2]],
  hinder: [{ typ: 'gupp', z: -667 }, { typ: 'gren', z: -682 }, { typ: 'stolpe', z: -716, sida: -1 }, { typ: 'stolpe', z: -761, sida: 1 }, { typ: 'gren', z: -799 }],
  byar: [[-690, -705, 1.25], [-724, -737, -1.35], [-737, -750, 1.6], [-768, -779, -1.5], [-779, -791, 1.7]],
};
/** Skålarna i ordning, så att ingen behöver räkna dem. */
export const SKALNR = { start: 0, vaggen: 1, blasten: 2, stjarnon: 3, bjornen: 4, kronet: 5, dalen: 6, toppen: 7 } as const;
/** Sjön där björnens unge sitter på sitt flak, och vägen hem till mamman. */
const UNGEN: Ungplan = {
  id: 'bjornungen', y: I2, sjo: SJO, strand: [-299.2, -320.2], halv: 10.4, tjock: -3.6,
  tungor: [[6.3, -305.3, 1.6], [-1.9, -312.9, 2.75], [-4.2, -317, 2.3]],
  ranna: [[5.4, SJO, -307.2], [4.6, SJO, -309.6], [2.6, SJO, -312.4], [0.6, SJO, -315], [-0.9, SJO, -317.2], [-1.5, SJO, -319.3]],
  vallar: [{ vid: 0.44, star: [0.3, -313] }, { vid: 0.82, star: [-2.7, -316.9] }], lyft: [-1.6, -321.3],
  kant: { z: [-326.6, -328.4, -332.2], h: 1.1 }, stock: { x: 1.3, b: 1.5, langd: 3.8 }, valv: [-335, -340.2], oppning: 1.75,
  hem: [2.2, -344.6], mammas: [[1.6, -297.6], [7.5, -296.8], [12.2, -299.5], [12.5, -313], [12.4, -330], [11.8, -341], [8.6, -345.4], [4.4, -345.8]],
  mur: { z: -348.7, h: 2.6 },
};
/** Linbanans stolpar bortom gapet, en på var sida om backen. */
const GONDOLSTOLPAR: [number, number][] = [[-12.9, -376], [12.9, -376]];
/** Pålen på kanten som draglinan är knuten i. Den är låg, så att den inte skymmer hundarna. */
const LINPALE: [number, number, number] = [4.4, B, -372.6];
/** Lyktor med varmt ljus, granar och stenar som står där man kan gå: x, höjden på marken, z och för granarna hur höga de är. Allt har en kropp. */
export const LYKTOR: P3[] = [[5.6, A, 1.4], [-7.4, A, -21.9], [-9.2, A, -66.4], [5.6, T, -84.6], [-6.4, T, -91.2], [-5.4, R3, -191.4], [-6.3, R3, -250.6], [-8.4, I2, -271.4], [5.2, S, -380.6]];
export const GRANAR: [...P3, number][] = [[-12, A, -0.4, 4.4], [12.4, A, -0.8, 3.6], [-12.9, A, -23, 5], [12.4, A, -49.4, 4.2], [-12.4, A, -47.6, 5.2], [-12.6, A, -68.6, 4.6], [11.8, T, -80.6, 4.4], [-12.4, T, -82.6, 5], [12.3, R3, -188.4, 3.8], [-12.2, R3, -196.6, 4.4], [-11.8, S, -385.6, 4.2], [11.9, S, -381.4, 3.6],
  // Längs kanten på isbjörnens platå.
  [-9.6, I2, -275.2, 3.2], [9.7, I2, -278.6, 3.6], [9.5, I2, -285.4, 2.9], [-9.9, I2, -281.4, 4], [9.4, I2, -293.6, 3.4]];
export const STENAR: [...P3, number][] = [[10.2, A, 1.2, 0.9], [-12.7, A, -15.2, 0.7], [-10.4, A, -39.4, 0.9], [11.6, AS, -53.7, 0.8], [9.8, 0, -66.4, 0.9], [9.4, T, -89, 0.8], [-10.6, R3, -188, 0.9], [9.8, R3, -197.6, 0.8], [12.6, S, -387.4, 0.7]];
/** Älgen som står mellan granarna uppe på väggen och tuggar. Den står på samma ställe hela tiden, så den har en kropp: bakdelen och bogen. */
export const ALGEN = { x: 11.7, y: T, z: -84.1, vinkel: -1.22 };
const algkropp = [-0.62, 0.56].map((fram) => ({ x: ALGEN.x + Math.sin(ALGEN.vinkel) * fram, y: ALGEN.y, z: ALGEN.z + Math.cos(ALGEN.vinkel) * fram, r: 0.6, h: 1.15 }));
/** Där iskroken och den lutande granen har sina rötter. De bär trissorna på väggen. */
/** Kluvna pinnar i snön, där repets ögla hänger och väntar på den lilla: vid vilken stolpe och var. */
export const KLYKOR: Partial<Record<string, P3>> = { rep1: [-3.2, A, -25.85], rep2: [-3.75, A, -70.65] };
export const KROKAR = { rep2: [-2.7, -73.9], rep3: [13.3, -73.9] } as const;
/** Lägerelden bredvid isen, där isbiten med guldbenet ska tina. */
export const ELDEN: P3 = [-2.6, R2, -171.4];
/** Isplätten på den första avsatsen, där snögubbens huvud rullar. */
const ISEN: Isflack = { x: 0, y: A, z: -8.9, b: 15, d: 5.2, jamn: 0.35 };
/** Raden där blocket i den andra tunneln glider fram till hörnet, och stubben av is som stoppar det där. */
const KROKEN = -109.5;
export const STUBBEN = { x: -1.78, y: R2, z: KROKEN, r: 0.62, h: 0.95 };
/** Den höga, spetsiga drivan längst bort på toppen, och åt vilket håll det som skymtar i den vetter. */
export const TOPPDRIVAN = { x: 4.6, y: TOPP, z: -1143.9, r: 1.35, h: 4.4, vinkel: -0.02 };
/** Hit upp drar repet den lilla innan den flyger in över kanten. */
const UNDER_KROKEN: P3 = [8.8, T + 1.1, -71.7];
export const FJALL: Fjallplan = {
  kula: {
    id: 'kulan', is: ISEN, z: ISEN.z, y: A, platt: 6, hit: -3.7, bort: -14.6, spar: [-2, 2], pinnar: [[-2.85, A, -2.6], [2.85, A, -2.6]], kropp: { x: -10.7, z: -18.3, r: 2.5, h: 2.2 },
    driva: { x: [-2.2, 8], z: [-16.3, -17], h: 0.7 },
  },
  // Linan i isbågen är för kort: den slutar i en krok vid kanten, och därifrån till stolpen fattas en bit. Dit räcker repet från isen precis.
  slap: {
    id: 'repet', krok: [-3.6, A, -21.7], stolpe: [-6.2, A, -24.6], rep: 'rep1', kant: { x: -2.4, z: -16 },
    runt: [[-2.85, -2.6, 0.14], [2.85, -2.6, 0.14], [-10.7, -18.3, 2.6], [-3.6, -21.7, 0.16], [-6.2, -24.6, 0.24], [-7.4, -21.9, 0.24], [-8.2, -26.8, 0.3]],
  },
  repplatser: [
    { id: 'rep1', stolpe: [-6.2, A, -24.6], krok: [1.1, 10, -25], sving: { fran: [-2.6, A, -25], ut: [-1.7, A, -25], till: [5.6, A, -25], nog: 0.4, drar: 0.3 } },
    // Den lilla svingar en bit framför väggen. Då går repet fritt framför istungorna.
    { id: 'rep2', stolpe: [-6.4, A, -70.4], krok: [0.9, 13, -70.8], sving: { fran: [-3, A, -69.5], ut: [-2.1, A, -69.5], till: [5.9, HY, -70.1], nog: 0.42, drar: 0.9 } },
    { id: 'rep3', stolpe: [2.6, T, -75.4], krok: [9.4, 12.4, -72], sving: { fran: [5, T, -74], ut: [5.2, T - 0.5, -72.3], till: [10.1, 6.9, -74.2], nog: 0.15, drar: -0.6 }, ryck: {
      // Nerifrån klyftan, från hyllan och inifrån nischen.
      ytor: [{ yta: [-2.6, H, -73.2, -67.5], hogst: 2.9, runt: [[4.3, 6.8, -71], UNDER_KROKEN] }, { yta: [-2.6, H, -73.2, -67.5], hogst: 6.4, runt: [UNDER_KROKEN] }, { yta: [8.6, 11.8, -75.6, -73], hogst: 7.6, runt: [[9.9, 7.9, -71.9], UNDER_KROKEN] }],
      till: [6.6, T, -75],
    } },
  ],
  vinsch: {
    id: 'vinschen', rep: 'rep2', trumma: [6.55, HY + 1.2, -71.1], vev: [8.2, HY, -70.75],
    hylla: HYLLAN, kant: [-2.6, A, -69.5], vagg: [4.7, HY], runt: [2, 0.6],
    // Den nedre kommer från höger och den övre från vänster, så den som hänger måste ut åt var sitt håll.
    tungor: [{ at: -1, spets: 0.95, rot: 3.7, under: 6.6, over: 7.3, fram: -70.15 }, { at: 1, spets: 1.2, rot: -1.7, under: 9.2, over: 9.85, fram: -70.45 }],
    topp: 10.9, till: [0.7, T, -74.4],
  },
  driva: {
    id: 'snobron', x: [-10.1, -4.4], lapp: -30.4, kant: -33.5, kron: -34.6, bak: -38.6, y: A, h: 3.6, under: A + 2.35,
    fot: [-8.2, A, -26.8], stod: [-7, A + 2.24, -30.85], tar: [-8.5, A, -25.6], drar: [-9, A, -24.5], skall: [-3.5, A, -35.3],
    bro: flak(-8.4, -4.6, -27.6, -33.9, A, 4), biten: { p: [-10.6, A, -25.7], vrid: 0.4, l: 2.1 },
  },
  snogubbe: { x: -7.8, y: A, z: 0.6, r: 1.15, tag: 3 },
  ripor: [[[8.4, A, -0.9], [-10.5, A, -40], [-10, T, -79], [9.6, R2, -109.4], [-9.4, R3, -186], [5.4, R3, -251], [7, S, -386]], [[-4.6, TOPP, -1140]]],
  kanor: [{ id: 'iskanan', vag: [[11.4, 6.3, -43.3], [12.5, 5.9, -41.4], [12, 5.1, -38.8], [9.4, 4.5, -36.7], [6.2, A, -36.2]], bredd: 0.35, r: 1.05, fart: 7 }],
  is: [
    { yta: [-5.4, 5.4, -49.6, -38.8], y: A, r: 5.4, sno: [[0, -44.2, 1.1]] },
    { yta: [-H, H, -105, -95.4], y: T, sno: [[-8.2, -103.8, 1.3], [3.9, -101.2, 1.1]] }, { yta: [-H, H, -121, -107], y: R2, sno: [[8.6, KROKEN, 1.3], [0, -107.4, 1.2], [0, -112.6, 1.1], [0, -120.6, 1.2]] },
    { yta: [-H, H, -171, -167.6], y: R2, sno: [[8.7, -169.4, 1.2], [-4, -169.4, 1.1]] }, { yta: [-H, H, -181.4, -174.4], y: R2, sno: [[-9.1, -180.2, 1.3], [8.8, -180.2, 1.3]] },
  ],
  // Isfläckar, stora och små. De ligger i den öppna snön, aldrig där man ska stå eller så att man glider över en kant.
  flackar: [
    ISEN,
    { x: -9.4, y: A, z: -46.4, b: 1.5, d: 1.2 }, { x: 9, y: A, z: -49, b: 1.3, d: 1 },
    // Mitt i backen ner från åsen.
    { x: -6.6, y: 5.2, z: -60.4, b: 2.9, d: 2.8 },
    { x: -8.5, y: T, z: -87.4, b: 1.3, d: 1.1 }, { x: 9, y: T, z: -85.4, b: 1.2, d: 1 },
    { x: -8.2, y: R3, z: -196.4, b: 1.3, d: 1.1 },
    { x: 2.5, y: S, z: -382.2, b: 2.6, d: 1.6, vrid: 0.1 },
    // Nere i dalen på väg till liften, och där uppe på väg till släden.
    { x: 3.8, y: D, z: -623.6, b: 3.4, d: 1.9, vrid: 0.15 }, { x: -8.8, y: D, z: -637.6, b: 1.6, d: 1.3 }, { x: 8.8, y: D, z: -636, b: 1.4, d: 1.2 },
    { x: -2.6, y: S, z: -821.4, b: 3.6, d: 1.8, vrid: -0.1 }, { x: 8.6, y: S, z: -818.6, b: 1.5, d: 1.2 }, { x: -10.4, y: S, z: -824, b: 1.2, d: 1 },
    { x: 2.4, y: TOPP, z: -1134.6, b: 3, d: 1.8, vrid: -0.1 }, { x: -6.6, y: TOPP, z: -1135.6, b: 1.3, d: 1.1 }, { x: 8.1, y: TOPP, z: -1136.4, b: 1.1, d: 0.9 },
  ],
  isbitar: [
    // Stoppet: den stora knuffar, och när blocket är på väg skäller den lilla ner en istapp mitt för öppningen. Blocket slår i den och blir ett trappsteg.
    { id: 'stoppet', x: -6.4, z: -103.8, y: T, b: 2.2, h: 1.15, vem: 'klibb', rannor: [{ axel: 'x', vid: -103.8, fran: -6.4, till: 8.2 }], mal: { x: 0, z: -103.8, nog: 0.8 }, blir: 'steg', tapp: { x: 1.3, z: -103.8, y: T, rot: T + 3.75, l: 1.7, ring: [3.9, -101.2] } },
    // Kröken: den stora knuffar och den lilla springer före och sprätter undan snön, först bort till stubben i hörnet och sedan rakt fram och ner i sprickan. Den sista biten lägger drevet dit ny snö hela tiden, så där gäller det att springa precis framför blocket.
    { id: 'kroken', x: 6.8, z: KROKEN, y: R2, b: 2.2, h: 1.15, vem: 'klibb', fart: 5.4, rannor: [{ axel: 'x', vid: KROKEN, fran: 6.8, till: 0 }, { axel: 'z', vid: 0, fran: KROKEN, till: -123.6 }], mal: { x: 0, z: -123.6, nog: 0.3 }, blir: 'kil',
      hogar: [{ x: 4.1, z: KROKEN, r: 0.66 }, { x: 1.8, z: KROKEN - 0.1, r: 0.6 }, { x: 0.12, z: -114.1, r: 0.62, drev: true }, { x: -0.14, z: -116.7, r: 0.68, drev: true }, { x: 0.1, z: -119.2, r: 0.62, drev: true }] },
    // Isbiten med guldbenet i är tunn och lätt. Den lilla knuffar, och den stora tar emot den vid elden.
    { id: 'benbiten', x: 7.2, z: -169.4, y: R2, b: 1.8, h: 1.5, vem: 'skall', rannor: [{ axel: 'x', vid: -169.4, fran: 7.2, till: -8 }], mal: { x: -2.6, z: -169.4, nog: 0.9 }, blir: 'smalter' },
    // Krocken: två block från varsitt håll möts och blir en trappa. Drevet ligger i vägen för båda, så den lilla sprätter först undan snön, springer till sitt block och knuffar samtidigt som vännen.
    { id: 'stora', x: -7.4, z: -180.2, y: R2, b: 2.2, h: 2.2, vem: 'klibb', rannor: [{ axel: 'x', vid: -180.2, fran: -7.4, till: 7.4 }], mal: { x: -1.1, z: -180.2, nog: 2.2 }, blir: 'krock', med: 'lilla', hogar: [{ x: -3.7, z: -180.15, r: 0.66, drev: 4 }] },
    { id: 'lilla', x: 7.4, z: -180.2, y: R2, b: 1.9, h: 1.1, vem: 'skall', rannor: [{ axel: 'x', vid: -180.2, fran: -7.4, till: 7.4 }], mal: { x: 0.95, z: -180.2, nog: 2.2 }, blir: 'krock', med: 'stora', hogar: [{ x: 3.8, z: -180.25, r: 0.6, drev: 4 }] },
  ],
  bagar: [
    { id: 'bage1', knut: [-2.7, R3, -232], bredd: 3, stjarna: [2.6, R3, -246.4], vagar: [[[0, R3, -233.8], [0, R3 + 0.7, -236.4], [0, R3 + 1, -239], [0, R3 + 0.7, -241.6], [0, R3, -244.2]]] },
    { id: 'bage2', knut: [0.4, R3, -254.6], bredd: 3, stjarna: [8.2, I2, -271.4], vagar: [
      [[2.4, R3, -256.8], [3, R3 + 0.9, -260], [3.8, R3 + 1.5, -263], [4.3, R3 + 1.3, -266.4], [4.5, I2, -269.2]],
      [[-2.4, R3, -256.8], [-4, R3 + 0.9, -259], [-6, R3 + 2.2, -261.4], [-7.6, R3 + 3.3, -263.4], [-8.4, STJARN, -265]],
    ] },
  ],
  bjorn: {
    id: 'bjornen', y: I2, hem: [0, -284.5], ruta: [-2.6, 2.6, -285.6, -282.9], hogar: [[4.4, -273.2], [-4.4, -273.2]], hogR: 0.95,
    skydd: [[[6, -279.4], [-6, -279.4]], [[6, -286.6], [-6, -286.6]]], skakar: -278.2,
    block: [[4.4, -280.5, 1], [-4.4, -280.5, 1], [4.3, -286.7, 1], [-3.8, -286.2, 0.95]], kanter: [-290.6, -294.4], ramp: { x: [2.9, 5.2], z: [-354.7, -357.2, -358.3], h: 0.9 },
    gran: { stam: [-8.3, -288.2], spets: [-6.3, I2 + 1.3, -287.35], duns: [-3.5, -285.3] },
    stopp: [1.6, -297.6], ide: { x: 7.8, z: -346, r: 1.35, vinkel: -0.9 }, vallar: [[[-8.8, -354.4], [-0.8, -357.7]], [[9.4, -354.4], [5.9, -357.4]]],
  },
  unge: UNGEN,
  gondol: {
    id: 'gondolen', fran: [1.6, I2, -360.2], till: [1.6, B + 0.55, -372.9], master: [[1.6, 19.85, -357.9], [1.6, 25.82, -375.6]], stolpar: GONDOLSTOLPAR, linpale: LINPALE,
    klumpar: [2.9, 4.6, 6.9, 8.9, 10.2, 11.4, 12.4], byar: [{ at: 5.2, sida: 1 }, { at: 7.4, sida: -1 }, { at: 10.4, sida: 1 }], tradar: [9.3, 10.5, 11.6, 12.6, 13.2],
    kana: [[1.6, B, -372.9], [1.4, B - 0.33, -374.2], [0.2, 19.17, -376.2], [-2.2, 18.12, -378.1], [-5, 17.68, -378.9], [-7.4, S, -379.2]],
    slut: { vrid: 1.35, stig: -0.42, lut: -0.3 }, ut: [[-6.4, S, -382.4], [-4.9, S, -382.9]], nara: 3.8,
  },
  slade: SLADEN,
  lavin: LAVINEN,
  lift: LIFTEN,
  // På den lugna platsen ovanför isväggen, på var sin sida om vägen till skålen.
  krig: { mitt: [0, T, -79.3], vall: 4.9, hund: 6.3, langd: 1.3, h: 0.72, stolpar: [4.9, 7.7] },
  rulle: { id: 'vallen', topp: [9, B, -372.9], sidor: [7.4, 10.3], hogar: [[7.8, -375.4], [10.1, -378], [7.9, -380.8]], vall: { fram: -384.7, bak: -386.2, x: [-14, 14], y: S, h: 1.95 }, stannar: -388.2 },
  choklad: {
    id: 'chokladen', termos: [-5.3, S, -829], mugg: [-3.9, S, -828.9], rem: [-7.2, S, -828.9],
    is: [[-0.45, -828.6, 0.5], [0.6, -830.5, 0.5], [1.65, -828.6, 0.5]], rep: [4.5, S, -831.4], pale: [2.4, S, -832.4], bak: 2.4,
  },
  // Isbågens två ben, iskroken, stammen som lutar ut över kanten och linbanans stolpar.
  hinder: [...liftkroppar(LIFTEN), TOPPDRIVAN, STUBBEN, { x: -0.65, y: I2, z: -357.9, r: 0.2, h: 3 }, ...GONDOLSTOLPAR.map(([x, z]) => ({ x, y: S, z, r: 0.26, h: 5 })), { x: LINPALE[0], y: B, z: LINPALE[2], r: 0.16, h: 1.4 }, { x: 0, y: A, z: -44.2, r: 0.35, h: 1.6 }, { x: -3.3, y: A, z: -27, r: 0.55, h: 3 }, { x: 6.7, y: A, z: -27.6, r: 0.55, h: 3 },
    { x: KROKAR.rep2[0], y: T, z: KROKAR.rep2[1], r: 0.6, h: 3 }, { x: KROKAR.rep3[0], y: T, z: KROKAR.rep3[1], r: 0.35, h: 3 }, { x: -6.2, y: A, z: -24.6, r: 0.16, h: 1 }, { x: -6.4, y: A, z: -70.4, r: 0.16, h: 1 }, { x: 2.6, y: T, z: -75.4, r: 0.16, h: 1 }, { x: ELDEN[0], y: ELDEN[1], z: ELDEN[2], r: 0.55, h: 0.9 },
    ...algkropp, ...LYKTOR.map(([x, y, z]) => ({ x, y, z, r: 0.16, h: 2.2 })), ...GRANAR.map(([x, y, z]) => ({ x, y, z, r: 0.45, h: 3 })), ...STENAR.map(([x, y, z, r]) => ({ x, y, z, r: r * 0.85, h: r * 1.1 }))],
  // Bakom den höga drivan på toppen.
  stup: [[5.4, -1145.8, 0.6]],
  // Skaret mellan tunnlarna och norrskenet, där det blåser rakt emot.
  blast: { id: 'blasten', yta: [-H - 1, H + 1, -193.2, -184.4], y: R3 },
  blank: { y: R2, rum: BLANKA },
  kanon: {
    id: 'snokanonen', y: R3, kant: [-209, -222.6], vatten: 12.2, hyllor: [[-2.3, -212.1], [1.8, -215.8], [-1.9, -219.5]],
    kanoner: [{ x: 0, z: -206.6, mot: -1, siktar: 'klibb', pump: [4.3, -205.6] }, { x: 0, z: -225, mot: 1, siktar: 'skall', pump: [-4.3, -205.9] }],
  },
  slunga: { id: 'slungan', mitt: [0, A, -44.2], r: 5.4, rep: 4.5, till: [4.6, AS, -54.8], as: [-H, H, -57, -52], topp: AS, boll: [1.2, -54], steg: 1.2 },
  propp: { id: 'proppen', kropp: flak(-2.3, 2.3, -92.6, -94, T + 4, 4.2), buk: [flak(-1.95, 1.95, -92.1, -92.6, T + 3, 3.2), flak(-1.35, 1.35, -91.7, -92.1, T + 3, 3.2)], mitt: [0, T + 1.3, -93], anda: [-1.3, T, -88.2], slag: 4, glipa: { fore: [1.9, T, -91], inne: [1.42, T, -91.95], vinkel: Math.PI + 0.32 }, hogar: [[0.6, T, -84.4], [3, T, -87.2]] },
  klockor: [0, 1, 2, 3, 4, 5].map((n): P3 => [-11.6 + n * 1.25, R2 + 1.9 + Math.sin(n * 1.7) * 0.12, -165.6 - Math.sin((n / 5) * Math.PI) * 0.9]),
};

const f = (v: Varld) => v.egna as Fjallet;
/** Den som har hamnat efter tar sig vidare på egen hand, även när vännen är långt före. */
const LANGT = 26;
const liten = (v: Varld) => v.hundar[v.med('skall')], stor = (v: Varld) => v.hundar[v.med('klibb')];
/** Den som har ramlat ner i en klyfta går till backen och upp igen. */
const upp = (h: { x: number; y: number; z: number }): Mal | null => {
  // Uppe igen: en bit in på marken först, så att ingen genar över hålet.
  if (h.y > A - 0.08) return h.z < -15.9 && h.z > -18.4 && h.x > -2.6 ? { x: h.x, z: -15.4, nara: 0.3 } : h.z > -17 && h.z < -13 && h.x > -2.6 ? { x: -3.8, z: -15.2, nara: 0.3 } : null;
  if (h.z < -73.5) return null;
  // Den första klyftan har sin backe till höger, närmast kameran.
  if (h.z > -33.6) return h.x > 8.4 && h.z > -22.4 ? { x: 11, z: -15.4, nara: 0.4 } : h.x < -1.5 && h.z < -27 ? { x: 0, z: -30.8, nara: 0.6 } : h.x < 3.2 && h.z < -22 ? { x: 3.2, z: -21, nara: 0.5 } : h.x < 7.4 && h.z > -21.4 ? { x: 7.1, z: -21.9, nara: 0.3 } : { x: 11, z: -21.9, nara: 0.5 };
  // Den andra har den i mitten. Den som står bredvid backen går runt nederkanten först.
  return h.x < 1.9 ? { x: 0, z: -62.5, nara: 0.4 } : h.x > 4.4 ? { x: 3.7, z: -68, nara: 0.4 } : { x: h.z > -69.4 ? Math.max(h.x, 3) : 0, z: -70.2, nara: 0.4 };
};
const paB = (h: { x: number; y: number; z: number }) => h.y > A - 0.5 && (h.z < -33.4 || (h.z < -22.4 && h.x > 4.3));
const uppe = (h: { y: number; z: number }) => h.y > T - 0.6 && h.z < -73;
/** Den som har ramlat ner i en grop får gå en omväg till backen, men hundarna får inte vara för långt isär. Är vännen långt borta hålls den kvar där nere. */
const iGropen = (v: Varld, i: 0 | 1) => { const h = v.hundar[i], o = v.hundar[i ? 0 : 1]; return h.y < (h.z < -234 ? R3 : A) - 0.2 && Math.hypot(h.x - o.x, h.z - o.z) > INST.isarMax - 1; };
/** Bakom väggen med isproppen, fast proppen sitter kvar. Från vännens rygg når man över, men ingen kommer tillbaka själv. */
const bakomProppen = (v: Varld, i: 0 | 1) => !f(v).propp.ut && v.hundar[i].z < -93.2;
const nischen = (h: { x: number; y: number; z: number }) => h.y > 6.5 && h.y < 8 && h.x > 8.6 && h.x < 11.8 && h.z < -73;
const isbit = (v: Varld, id: string) => f(v).isen.hitta(id);
/** Har blocket glidit förbi sin plats, eller blivit stående på vägen tillbaka? Då ska det hem igen, och den som står i vägen får flytta på sig. */
const forbi = (q: IsbitLage, dx: number) => !q.klar && dx !== 0 && !(q.ror && q.vx * dx > 0) && ((q.x - q.d.mal.x) * dx > q.d.mal.nog || (q.hem && Math.abs(q.x - q.d.x) > 0.3));
/** Ställ dig bakom isblocket och knuffa åt ett håll. Den som står på fel sida går runt, helst på sidan närmast kameran. `nu` säger om det är dags att trycka. */
const knuffa = (v: Varld, i: 0 | 1, id: string, dx: number, dz: number, nu = true): Mal => {
  const q = isbit(v, id), h = v.hundar[i], r = q.d.b / 2 + v.typer[i].kropp.radie + 0.12, sida = Math.sign(h.x - q.x) || 1;
  if (forbi(q, dx)) return h.z < q.z + r + 0.7 ? { x: h.x, z: q.z + r + 1.1, nara: 0.2 } : { x: q.d.x - dx * (r + 0.6), z: q.z + r + 1.1, nara: 0.4 };
  if ((h.x - q.x) * dx + (h.z - q.z) * dz < -r + 0.35) return { x: q.x - dx * r, z: q.z - dz * r, nara: 0.45, gor: nu ? 'knuffa' : undefined, mot: [dx, dz] };
  // Den som står bakom blocket går ut åt sidan först.
  if (dx && h.z < q.z - q.d.b / 2 && (q.x - h.x) * dx < r + 0.2) return { x: q.x - dx * (r + 0.5), z: Math.max(h.z, q.z - q.d.b / 2 - 1.9), nara: 0.2 };
  if (dx) return h.z > q.z + r * 0.8 ? { x: q.x - dx * (r + 0.4), z: q.z + r + 0.6, nara: 0.2 } : { x: h.x, z: q.z + r + 1, nara: 0.2 };
  return Math.abs(h.x - q.x) > r * 0.8 ? { x: q.x + sida * (r + 0.3), z: q.z + r + 0.6, nara: 0.2 } : { x: q.x + sida * (r + 0.7), z: h.z, nara: 0.2 };
};
/** Stå i vägen för blocket, men gå undan när det är på väg hem från andra hållet. */
const stoppa = (v: Varld, id: string, dx: number, x: number, z: number): Mal => (forbi(isbit(v, id), dx) ? { x, z: z + 2.7, nara: 0.3 } : { x, z, nara: 0.3 });
/** Vid istappen. Den lilla skäller när blocket är på väg och det ännu hinner bli stopp. */
const vidTappen = (v: Varld): Mal => {
  const q = isbit(v, 'stoppet'), { d } = f(v).isen.tapp(q)!, hinner = d.x - q.d.b / 2 - 0.4 - f(v).isen.farten(q) * INST.fjall.isstopp.tapp.faller;
  return { x: d.ring[0], z: d.ring[1], nara: 0.7, gor: q.vx > 0 && !q.hem && q.x < hinner ? 'skall' : undefined };
};
/** Är den lilla redo vid istappen, eller står tappen redan i isen? Då är det dags att knuffa. */
const tappenRedo = (v: Varld) => { const t = f(v).isen.tapp(isbit(v, 'stoppet'))!, h = liten(v); return t.star ? t.kvar > 1.1 : t.lage === 'hanger' && Math.hypot(h.x - t.d.ring[0], h.z - t.d.ring[1]) < 2.6; };
/** Den lilla springer före blocket och sprätter undan snön. Är blocket kvar i hörnet väntar den en bit framför, så att den kommer precis före när det far iväg. */
const sopar = (v: Varld): Mal | null => {
  const q = isbit(v, 'kroken'), hogar = f(v).isen.hogarna(q).filter((w) => w.stoppar), hornet = Math.abs(q.x) < 0.3;
  if (q.klar) return null;
  const nasta = hornet ? hogar.filter((w) => w.d.drev && w.d.z < q.z).sort((a, b) => b.d.z - a.d.z)[0] : hogar.filter((w) => !w.d.drev && w.d.x < q.x).sort((a, b) => b.d.x - a.d.x)[0];
  if (hornet && !q.ror && q.z > KROKEN - 0.4) return { x: 0, z: -112.6, nara: 0.35 };
  // Till högens bortre kant: då går den runt blocket, och står den uppe på det hoppar den ner i snön.
  if (nasta) { const { x, z, r } = nasta.d, bort = r * 0.75 + 0.2; return hornet ? { x, z: z - bort, nara: 0.1 } : { x: x - bort, z, nara: 0.1 }; }
  return hornet ? { x: v.hundar[v.med('skall')].z < -119.4 ? -2.6 : 0, z: -120.2, nara: 0.3 } : { x: 0, z: -112.6, nara: 0.35 };
};
/** Snön som ligger framför ett av blocken i krocken, på väg mot mitten. */
const iVagen = (v: Varld, id: 'stora' | 'lilla') => { const q = isbit(v, id); return f(v).isen.hogarna(q).find((w) => w.stoppar && (w.d.x - q.x) * (id === 'stora' ? 1 : -1) > 0); };
const vidStora = (v: Varld) => { const q = isbit(v, 'stora'), h = stor(v); return Math.abs(h.z - q.z) < 1.2 && h.x < q.x - 1 && h.x > q.x - 3; };
/** Först vännens hög, sedan sin egen på vägen till sitt block. Den börjar när vännen står redo, annars ligger snön där igen. */
const sopaKrocken = (v: Varld): Mal | null => {
  const s = isbit(v, 'stora'), l = isbit(v, 'lilla'), a = iVagen(v, 'stora'), b = iVagen(v, 'lilla'), h = liten(v), egen = f(v).isen.hogarna(l)[0].d, bort = egen.r * 0.75 + 0.2;
  // Har dess eget block åkt för långt går den undan, så att det kan glida hem.
  if (s.vx || l.vx || forbi(l, -1)) return null;
  if ((a || b) && !vidStora(v)) return { x: -1.6, z: -178.4, nara: 0.5 };
  if (a) return { x: a.d.x + a.d.r * 0.75 + 0.2, z: a.d.z, nara: 0.1 };
  // Rakt igenom sin egen hög på vägen, även om det bara har hunnit lägga sig lite snö där.
  if (h.x < egen.x + 0.3 && h.x > -5.5 && l.x > egen.x + 1.5) return { x: egen.x + 0.7, z: egen.z, nara: 0.15 };
  return b ? { x: egen.x - bort, z: egen.z, nara: 0.1 } : null;
};
/** Knuffa blocket till hörnet, gå runt och knuffa det vidare. I hörnet väntar den stora tills den lilla står framför. */
const krokvagen = (v: Varld, i: 0 | 1): Mal | null => {
  const q = isbit(v, 'kroken'), h = liten(v), fram = h.z < q.z - 1.4 && Math.abs(h.x) < 3;
  if (q.klar) return null;
  // På väg mot sprickan följer den efter, men aldrig ända fram till kanten.
  if (q.vz) return { x: 0, z: Math.max(q.z + 2, -119.4), nara: 0.5 };
  return Math.abs(q.x) < 0.3 && !q.vx ? knuffa(v, i, 'kroken', 0, -1, fram || q.z < KROKEN - 0.4) : knuffa(v, i, 'kroken', -1, 0, h.z < -105.8);
};
/**
 * Vägen vidare hör till pusslet före: momentet är klart först när båda är förbi. När pusslet är löst går datorns hund med direkt, hur långt före vännen än är.
 * `lost` räknas om varje gång någon frågar om momentet är klart, och det gör alla innan de läser resten.
 */
const medVagen = (m: Moment, forbi: number, ga: Moment['skall'], ga2 = ga, fel?: Moment['fel']): Moment => {
  let lost = false;
  // Har båda en gång kommit förbi räcker det, så länge ingen har gått långt tillbaka. Annars backar datorns hund undan för vännen, över gränsen, och hoppar fram igen, om och om igen.
  const varit = new WeakSet<Varld>();
  const forbi_ = (v: Varld) => { if (over(v, forbi)) varit.add(v); else if (!over(v, forbi + 2.5)) varit.delete(v); return varit.has(v); };
  return {
    ...m, klar: (v) => (lost = m.klar(v)) && forbi_(v),
    skall: (v, i) => (m.klar(v) ? ga : m.skall)(v, i), klibb: (v, i) => (m.klar(v) ? ga2 : m.klibb)(v, i), fel: (v, i) => !!(m.klar(v) ? fel : m.fel)?.(v, i),
    get direkt() { return lost || m.direkt; },
    get nara() { return lost ? LANGT : m.nara; },
  };
};
/** In genom mynningen till istunneln först, för den som står utanför väggen. */
const genom = (h: { x: number; z: number }, mal: () => Mal | null): Mal | null => (h.z > -92.6 && Math.abs(h.x) > 1.4 ? { x: 0, z: -91.6, nara: 0.5 } : h.z > -94.6 ? { x: 0, z: -96, nara: 0.3 } : mal());
const framme = (h: { x: number; z: number }, x: number, z: number, r: number) => Math.hypot(h.x - x, h.z - z) < r;
/** Upp för ett trappsteg av is, eller ut på ett block i en spricka, och rakt fram genom öppningen. Den som står bredvid backar ut först. */
const uppfor = (x: number, fram: number, bort: number, golv: number, kant = bort) => (v: Varld, i: 0 | 1): Mal | null => {
  const h = v.hundar[i];
  if (h.z < bort) return null;
  // Redan på andra sidan sprickan, längst ut på kanten.
  if (h.z < kant) return { x: h.x, z: bort - 0.8, nara: 0.4 };
  if (Math.abs(h.x - x) < 0.45 || h.y > golv + 0.5) return { x, z: bort - 0.8, nara: 0.4 };
  // Ute på blocket men längst ut på sidan: in mot mitten, aldrig tillbaka över sprickan.
  if (kant !== bort && h.z < fram - 2.6) return { x, z: h.z, nara: 0.3 };
  return h.z < fram - 0.3 ? { x: h.x, z: fram, nara: 0.25 } : { x, z: fram, nara: 0.35 };
};

/** Den lilla på vinschens hylla. */
const paHyllan = (h: { x: number; y: number; z: number }) => h.z < -68.5 && h.x > 5 && h.y > HY - 0.6 && h.y < HY + 1.7;
/** Upp för isväggen: den lilla svingar över klyftan, vevar upp vännen med vinschen och rycks upp sist. */
const ISVAGGEN: Moment = { id: 'isvaggen', scen: 0, z: -71, x: -3, nara: 16, klar: (v) => v.hundar.every((h) => uppe(h) || h.z < -87),
    // Ingen kan veva om den lilla redan är uppe, så då hämtas den stora. Den stora måste i sin tur kunna gå fram till repet på väggen.
    fel: (v, i) => !uppe(v.hundar[i]) && uppe(v.hundar[i ? 0 : 1]) && (i === v.med('klibb') || bakomProppen(v, i ? 0 : 1)),
    skall: (v, i) => {
      const h = v.hundar[i], r = f(v).rep;
      if (uppe(h)) return uppe(stor(v)) ? null : { x: 7, z: -74, nara: 0.6 };
      if (nischen(h)) return null;
      if (uppe(stor(v))) return paHyllan(h) ? { x: 10, z: -71.5, nara: 0.6 } : h.z > -63 ? { x: 0, z: -65, nara: 0.5 } : { x: 3.4, z: -71.4, nara: 0.6 };
      if (paHyllan(h)) return { x: FJALL.vinsch.vev[0], z: FJALL.vinsch.vev[2], gor: 'skall', nara: 0.5 };
      return upp(h) ?? (h.x > -3 && h.z > -65 ? { x: -4.6, z: -61.5, nara: 1 } : { x: -3.7, z: -69.4, gor: r.gor === 'redo' ? 'knuffa' : undefined, mot: [1, 0], nara: 0.9 });
    },
    klibb: (v, i) => {
      const h = v.hundar[i];
      if (uppe(h)) return { x: 3.4, z: -76.6, gor: 'hall', nara: 0.8 };
      // Tappade den taget och står på en istunga eller nere i klyftan når den repet därifrån.
      const rep = f(v).vinsch.grepp()[0];
      if (rep && h.z < -66) return { x: h.y > 5 ? h.x : rep.x, z: h.y > 5 ? h.z : rep.z, gor: 'hall', nara: 1.6 };
      return upp(h) ?? (h.x > -3.4 && h.z > -65 ? { x: -5.4, z: -61.5, nara: 1 } : { x: -5.2, z: -69.4, gor: 'hall', nara: 0.7 });
    } };
/** Repet från isen: först till den ände man har tappat, om den inte ligger på andra sidan hålet, och sedan dit den ska. */
const repslut: Moment['skall'] = (v, i) => {
  const q = f(v).slap, h = v.hundar[i], mal = q.mal(i);
  return q.tappad(i) && mal && h.y > A - 0.08 && (mal.z > -16.5 || h.x < -2.6) ? mal : upp(h) ?? mal;
};
/** Står vännen i vägen går den lilla runt. */
const runtVannen = (f: Moment['skall']): Moment['skall'] => (v, i) => {
  const mal = f(v, i), h = v.hundar[i], o = v.hundar[i ? 0 : 1];
  if (!mal || h.ombord || o.ombord || Math.abs(o.y - h.y) > 1) return mal;
  const dx = mal.x - h.x, dz = mal.z - h.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
  const fram = (o.x - h.x) * ux + (o.z - h.z) * uz, sida = (o.x - h.x) * uz - (o.z - h.z) * ux, at = sida > 0 ? -1 : 1;
  // Står vännen alldeles bredvid är vägen fri.
  return fram <= 0.35 || fram > Math.min(d, 1.7) || Math.abs(sida) > 0.85 ? mal : { x: o.x + uz * at + ux * 0.8, z: o.z - ux * at + uz * 0.8, nara: 0.1 };
};
const moment: Moment[] = [
  // ---------- Scen 1: Isväggen ----------
  // Isplätten: båda springer ut samtidigt, när snögubbens huvud just har rullat förbi.
  { id: 'kulan', scen: 0, z: -9, direkt: true, nara: 18, klar: (v) => f(v).kulan.lost, skall: (v, i) => f(v).kulan.mal(i), klibb: (v, i) => f(v).kulan.mal(i) },
  // Repet följer med: den lilla hakar fast sin ände i kroken på linan, och den stora sin i stolpen.
  { id: 'repet', scen: 0, z: -22, x: -4.6, direkt: true, nara: 18, fel: iGropen, klar: (v) => f(v).slap.klart || f(v).driva.f > 0 || paB(liten(v)), skall: repslut, klibb: repslut },
  { id: 'svingen', scen: 0, z: -25, x: -3, direkt: true, klar: (v) => f(v).driva.f > 0 || paB(liten(v)),
    skall: (v, i) => upp(v.hundar[i]) ?? { x: -3.2, z: -25, gor: f(v).rep.gor === 'redo' ? 'knuffa' : undefined, mot: [1, 0], nara: 0.8 },
    klibb: (v, i) => upp(v.hundar[i]) ?? { x: -5.4, z: -23.6, gor: 'hall', nara: 1 } },
  // Drivan: den stora drar undan grenen som håller emot, och när drivan knakar skäller den lilla. Då rasar allt, och snön blir en bro.
  medVagen({ id: 'snobron', scen: 0, z: -34, x: -2, klar: (v) => f(v).driva.f >= 1 || f(v).driva.bada(), fel: iGropen, direkt: true, nara: LANGT,
    skall: (v, i) => { const h = v.hundar[i], [x, , z] = FJALL.driva.skall; return h.z > -34.4 && h.x > 3 ? { x: 5.6, z: -35.2, nara: 0.5 } : upp(h) ?? { x, z, gor: f(v).driva.redo() ? 'skall' : undefined, nara: 0.7 }; },
    klibb: (v, i) => { const { tar: [x, , z], skall } = FJALL.driva; return upp(v.hundar[i]) ?? { x, z, gor: framme(liten(v), skall[0], skall[2], 3.4) ? 'hall' : undefined, nara: 0.7 }; } }, -34, (v, i) => overBron(v, i, -4), (v, i) => overBron(v, i, -6.5), iGropen),
  // Slungan: den stora håller i pålen och den lilla far runt på isen, tills repet släpper och den flyger upp på åsen.
  { id: 'slungan', scen: 0, z: -44, x: -2, klar: (v) => f(v).slunga.uppe(liten(v)) || f(v).slunga.boll.klar, fel: iGropen,
    skall: (v) => ({ x: 0, z: -39.7, gor: f(v).slunga.haller ? 'knuffa' : undefined, mot: [1, 0], nara: 0.9 }), klibb: (v, i) => upp(v.hundar[i]) ?? { x: -0.6, z: -43.2, gor: 'hall', nara: 0.8 } },
  { ...{ id: 'snobollen', scen: 0, z: -53, x: 1, direkt: true, nara: LANGT, fel: iGropen }, klar: (v) => f(v).slunga.boll.klar && v.hundar.every((h) => f(v).slunga.uppe(h)),
    skall: (v, i) => { const h = v.hundar[i], q = f(v).slunga.boll; return q.klar ? uppBollen(v, i) : q.fall ? null : upp(h) ?? (!f(v).slunga.uppe(h) ? { x: h.x, z: -49 } : h.z > q.z - 0.7 ? { x: q.x + (h.x > q.x ? 1.9 : -1.9), z: h.z > q.z - 0.3 && Math.abs(h.x - q.x) < 1.6 ? h.z : q.z - 1.7, nara: 0.2 } : { x: q.x, z: q.z - 1.25, gor: 'knuffa', mot: [0, 1], nara: 0.4 }); },
    klibb: (v, i) => (f(v).slunga.boll.klar ? uppBollen(v, i) : upp(v.hundar[i]) ?? { x: -2.6, z: -50.4, nara: 0.6 }) },
  ISVAGGEN,
  // Under snöhyllan ligger ett guldben. Den stora håller i repet, den lilla svingar sig in i nischen, och sedan dras den upp igen som i väggen.
  { id: 'snohyllan', scen: 0, z: -78.5, x: 5.6, extra: true, nara: 18, klar: (v) => v.ben.has(0) || !v.hundar.every(uppe),
    skall: (v) => ({ x: 4.6, z: -74, gor: f(v).rep.gor === 'redo' ? 'knuffa' : undefined, mot: [1, 0], nara: 0.7 }), klibb: ISVAGGEN.klibb },
  // ---------- Scen 2: Istunnlarna ----------
  { id: 'proppen', scen: 1, z: -92, klar: (v) => f(v).propp.ut > 0 || over(v, -94.5), fel: bakomProppen,
    skall: (v) => ({ x: FJALL.propp.glipa.fore[0], z: FJALL.propp.glipa.fore[2], gor: f(v).propp.spant >= INST.fjall.propp.glipa ? 'skall' : undefined, nara: 0.7 }), klibb: () => ({ x: -1.6, z: -86.8, gor: 'hall', nara: 0.7 }) },
  // Den stora knuffar, och den lilla skäller ner istappen som blir stopp. Sedan upp på blocket och genom öppningen.
  medVagen({ id: 'stoppet', scen: 1, z: -102, klar: (v) => isbit(v, 'stoppet').klar, fel: (v, i) => v.hundar[i].y > R2 - 0.4,
    skall: (v, i) => genom(v.hundar[i], () => vidTappen(v)),
    klibb: (v, i) => genom(v.hundar[i], () => knuffa(v, i, 'stoppet', 1, 0, tappenRedo(v))) }, -105.6, uppfor(0, -101.4, -106, T)),
  // Den lilla springer före och sprätter undan snön, och blocket faller ner i sprickan och blir en bro.
  medVagen({ id: 'kroken', scen: 1, z: -112, klar: (v) => isbit(v, 'kroken').f >= 1, skall: sopar, klibb: krokvagen }, -126.4, uppfor(0, -119.8, -127, R2, -125.3)),
  // Den blanka isen: man glider tills det tar stopp, och vännen är det bästa stoppet.
  ...BLANKA.map((d, n): Moment => ({ id: d.id, scen: 1, z: d.z - 6, nara: 16, klar: (v) => f(v).blank.rum[n].klar, skall: (v, i) => f(v).blank.mal(i), klibb: (v, i) => f(v).blank.mal(i) })),
  { id: 'benbiten', scen: 1, z: -169, x: 2, extra: true, klar: (v) => v.ben.has(1),
    skall: (v, i) => { const q = isbit(v, 'benbiten'); return q.klar ? (q.f >= 1 ? { x: q.x, z: q.z, nara: 0.2 } : { x: q.x + 2.2, z: -168.6, nara: 0.5 }) : knuffa(v, i, 'benbiten', -1, 0, framme(stor(v), -4, -169.4, 0.7)); },
    klibb: (v) => (isbit(v, 'benbiten').klar ? null : stoppa(v, 'benbiten', -1, -4, -169.4)) },
  medVagen({ id: 'krocken', scen: 1, z: -179, nara: 17, klar: (v) => isbit(v, 'stora').klar,
    skall: (v, i) => sopaKrocken(v) ?? knuffa(v, i, 'lilla', -1, 0, vidStora(v) || isbit(v, 'stora').vx > 0),
    klibb: (v, i) => knuffa(v, i, 'stora', 1, 0, !iVagen(v, 'stora') && (framme(liten(v), 8.8, -180.2, 0.8) || isbit(v, 'lilla').vx < 0)) }, -182, (v, i) => trappan(v, i), undefined, iGropen),
  // Blåsten i skaret: den stora går först och ger lä, och den lilla skäller loss snön som fastnar.
  // Går den stora ensam igenom hämtas den inte tillbaka, för då lägger sig vinden snart så att den lilla kan komma efter.
  { id: 'blasten', scen: 1, z: -188, direkt: true, klar: (v) => f(v).blast.mojnar > 0, fel: (v, i) => i === v.med('skall') && iGropen(v, i),
    skall: (v, i) => { const m = f(v).blast.mal(i); return m && { ...m, nara: 0.3, gor: f(v).blast.fast > 0.8 ? 'skall' : undefined }; },
    klibb: (v, i) => { const m = f(v).blast.mal(i); return m && { ...m, nara: 0.3 }; } },
  // ---------- Scen 3: Norrskensvägen ----------
  // Den ena siktar med snökanonen och den andra pumpar. Sedan byter de.
  { id: 'snokanonen', scen: 2, z: -214, nara: 14, klar: (v) => f(v).kanon.klar, fel: (v, i) => f(v).kanon.fel(i), skall: (v, i) => f(v).kanon.mal(i), klibb: (v, i) => f(v).kanon.mal(i) },
  bagen('bage1', -233, -245.4), bagen('bage2', -255, -270.4),
  { id: 'hogstjarnan', scen: 2, z: -256, x: -2.4, extra: true, nara: 20, klar: (v) => v.ben.has(2), skall: ljusvagen('bage2', 1, [-8.5, -266.5]), klibb: (v, i) => (bage(v, 'bage2').klar ? null : hallbandet('bage2')(v, i)) },
  // Isbjörnen: rulla dig vit, locka åt varandra och spring mot linbanan när hon har märkt er.
  { id: 'bjornen', scen: 2, tyst: true, z: -280, direkt: true, nara: LANGT, klar: (v) => f(v).bjornen.lost, skall: (v, i) => langsBagen(v, i, 'bage2') ?? f(v).bjornen.mal(i), klibb: (v, i) => langsBagen(v, i, 'bage2') ?? f(v).bjornen.mal(i) },
  // Björnens unge: den lilla knuffar flaket i land, och den stora bär ungen hem. Allt styrs av `bjornungen.ts`.
  { id: 'bjornungen', scen: 2, z: -330, direkt: true, nara: LANGT, klar: (v) => f(v).ungen.klar, skall: (v, i) => f(v).ungen.mal(i), klibb: (v, i) => f(v).ungen.mal(i) },
  // Linbanan: den stora drar och den lilla skäller loss isen. Allt styrs av `gondolen.ts`.
  { id: 'gondolen', scen: 2, z: -362, direkt: true, nara: LANGT, klar: (v) => f(v).gondolen.lage === 'framme' && v.hundar.every((h) => h.ombord !== 'gondol'), skall: (v, i) => tillGondolen(v, i), klibb: (v, i) => tillGondolen(v, i) },
  // ---------- Scen 4: Släden ----------
  // Vallen: den stora rullar ihop sig på krönet, den lilla puttar, och bollen växer hela vägen ner tills den går rakt igenom.
  medVagen({ id: 'vallen', scen: 3, z: -383, nara: LANGT, klar: (v) => f(v).rulle.klar, fel: (v, i) => v.hundar[i].z < -385.4 && !v.hundar[i].ombord,
    skall: (v, i) => { const q = f(v).rulle, [x, , z] = q.d.topp; return uppfran(v.hundar[i]) ?? (q.lage === 'vickar' ? { x, z: z + 1.3, gor: 'skall', nara: 0.7 } : q.lage === 'rullar' ? { x: q.x, z: -382, nara: 1.5 } : { x: x - 1.9, z: z + 0.6, nara: 0.4 }); },
    klibb: (v, i) => { const [x, , z] = f(v).rulle.d.topp; return v.hundar[i].ombord ? null : uppfran(v.hundar[i]) ?? { x, z, gor: 'skall', nara: 0.7 }; } },
  -386.3, (v, i) => (v.hundar[i].z < -386.3 ? null : v.hundar[i].z > -384 && Math.abs(v.hundar[i].x - f(v).rulle.hal) > 0.9 ? { x: f(v).rulle.hal, z: -383.4, nara: 0.5 } : { x: f(v).rulle.hal, z: -387.6, nara: 0.4 })),
  // Lavinen: den lilla skäller upp bommen, och skallet får hela fjället att släppa. Allt styrs av `lavinen.ts`.
  { id: 'lavinen', scen: 3, z: -390, direkt: true, nara: LANGT, klar: (v) => f(v).lavin.lage === 'framme',
    skall: (v) => (f(v).lavin.lage === 'vantar' ? { x: LAVINEN.bom[0] - 0.6, z: LAVINEN.bom[2] + 1.8, gor: 'skall', nara: 0.8 } : null), klibb: (v) => (f(v).lavin.lage === 'vantar' ? { x: LAVINEN.bom[0] + 1.6, z: LAVINEN.bom[2] + 2.6, nara: 0.8 } : null) },
  // Ankarliften: var och en ställer sig på sin sida om bygeln och trycker.
  { id: 'liften', scen: 3, z: -645, nara: LANGT, klar: (v) => f(v).lift.lage === 'framme', skall: (v, i) => tillLiften(v, i), klibb: (v, i) => tillLiften(v, i) },
  // Släden har frusit fast: den stora tippar termosen, den lilla dricker och smälter isen, och så drar den stora loss den innan det fryser igen.
  { id: 'chokladen', scen: 3, z: -829, nara: 14, klar: (v) => f(v).choklad.klar, skall: (v, i) => smalta(v, i), klibb: (v) => { const q = f(v).choklad; return q.mugg < 1 && !q.varm && !q.loss ? { x: q.d.rem[0], z: q.d.rem[2], gor: 'hall', nara: 0.7 } : { x: q.d.rep[0], z: q.d.rep[2], gor: 'hall', nara: 0.7 }; } },
  { id: 'sladen', scen: 3, z: -831, klar: (v) => f(v).slade.lage !== 'vantar', skall: (v, i) => vidSladen(v, i), klibb: (v, i) => vidSladen(v, i) },
  { id: 'aket', scen: 3, z: -1109, direkt: true, nara: LANGT, klar: (v) => f(v).slade.lage === 'framme' && v.hundar.every((h) => h.z < -1117), skall: () => null, klibb: () => null },
  // Två ändar sticker upp ur snön. Var och en biter i sin, och så drar de fram halsduken.
  { id: 'halsduken', scen: 3, z: -1142, klar: (v) => f(v).halsduk.loss > 0, skall: (v, i) => vidHalsduken(v, i), klibb: (v, i) => vidHalsduken(v, i) },
  ...fynd('fyndet', 3, -1142, 0),
];
moment.forEach((m) => (m.skall = runtVannen(m.skall)));
function vidHalsduken(v: Varld, i: 0 | 1): Mal | null {
  const [x, , z] = f(v).halsduk.anden(i, 0);
  return v.hundar[i].ombord ? null : { x: x * 1.15, z: z + 0.3, gor: 'skall', nara: 0.5 };
}
/** Uppför rampen och ut mot kanten, där de kastar sig i. */
function tillGondolen(v: Varld, i: 0 | 1): Mal | null {
  const { gondolen: g } = f(v), [x, , z] = FJALL.gondol.fran, h = v.hundar[i], sida = i === v.med('skall') ? 0.7 : -0.5;
  if (g.lage !== 'vantar' || g.iKorgen(i)) return null;
  // Den som står vid kanten bredvid gondolen går inåt först, annars leder den raka vägen ut över stupet.
  return h.z > z + 6.5 || Math.abs(h.x - x) > 3 ? { x: x + sida, z: z + 5.6, nara: 0.5 } : { x: x + sida * 0.6, z: z + 1.2, nara: 0.2 };
}
function tillLiften(v: Varld, i: 0 | 1): Mal | null {
  return v.hundar[i].ombord ? null : f(v).lift.mal(i);
}
/** Upp till krönet från platån: ut till höger först, förbi stolpen och dess stag. */
function uppfran(h: { x: number; z: number }): Mal | null {
  return h.z < -374.6 && h.z > -384.8 && h.x < 7.2 ? { x: 8.6, z: Math.min(h.z, -380.2), nara: 0.8 } : null;
}
/** Till muggen när den är full, och sedan runt släden till den klump som är hårdast. */
function smalta(v: Varld, i: 0 | 1): Mal | null {
  const q = f(v).choklad, h = v.hundar[i], [mx, , mz] = q.d.mugg;
  if (!q.varm) return { x: mx + 0.75, z: mz + 0.3, gor: q.mugg >= 1 ? 'skall' : undefined, nara: 0.25 };
  // Utanför klumpen, på sidan bort från släden. Till den vid nosen går det runt hörnet.
  const plats = ([x, z]: readonly number[], k: number): [number, number] => (k === 1 ? [x + (h.x > x ? 0.75 : -0.75), z - 0.55] : [x + Math.sign(x - q.d.is[1][0]) * 0.95, z - 0.1]);
  const kvar = q.d.is.map((b, k) => ({ k, p: plats(b, k) })).filter(({ k }) => q.is[k] >= 0.12);
  if (!kvar.length) return { x: h.x, z: h.z };
  const { p: [x, z] } = kvar.sort((a, b) => a.k - b.k)[0];
  return { x, z, nara: 0.12 };
}
function vidSladen(v: Varld, i: 0 | 1): Mal | null {
  const [x, z] = f(v).slade.uppstig(i);
  return v.hundar[i].ombord ? null : { x, z, gor: 'skall', nara: 0.6 };
}
function bage(v: Varld, id: string) {
  return f(v).sken.hitta(id);
}
/** Upp ur gropen under den första bågen. */
function urGropen(h: { x: number; y: number; z: number }): Mal | null {
  if (h.z > -233.2 || h.z < -244.5) return null;
  if (h.y > R3 - 0.08) return h.x > 7.4 ? { x: h.x, z: -232.4, nara: 0.3 } : null;
  return h.x > 8.4 ? { x: 11, z: -232.4, nara: 0.4 } : h.z > -239.8 ? { x: h.x, z: -241, nara: 0.4 } : { x: 11, z: -241, nara: 0.5 };
}
/** Den stora ställer sig vid knuten och håller i. */
function hallbandet(id: string) {
  return (v: Varld, i: 0 | 1): Mal | null => {
    const [x, , z] = bage(v, id).d.knut, h = v.hundar[i];
    return urGropen(h) ?? { x: x - 0.4, z: z + 1.2, gor: 'hall', nara: 0.7 };
  };
}
/** Den lilla lyser upp vägen med sina skall, går så långt det bär och skäller igen. Framme skäller den på stjärnan, eller går till `mal`. */
function ljusvagen(id: string, vag: number, mal?: [number, number]) {
  return (v: Varld, i: 0 | 1): Mal | null => {
    const q = bage(v, id), h = v.hundar[i], bitar = q.bitar[vag], a = bitar[0].a, slut = bitar.at(-1)!.b, [sx, , sz] = q.d.stjarna;
    const framme = h.z < slut[2] + 0.8 && Math.abs(h.y - slut[1]) < 1.2 && Math.hypot(h.x - slut[0], h.z - slut[2]) < 7;
    if (framme) return mal ? { x: mal[0], z: mal[1], nara: 0.3 } : { x: sx - Math.sign(sx - slut[0]) * 1.4, z: sz + 0.6, gor: 'skall', nara: 1.4 };
    const grop = urGropen(h), fram = f(v).sken.pa[i]?.[2] ?? -1;
    if (grop) return grop;
    // Står den på den höga stjärnan går den först tillbaka samma väg.
    if (!vag && q.bitar[1]) { const hem = tillbaka(v, i, q.d.id); if (hem) return hem; }
    const morkt = bitar.findIndex((b, k) => k > fram && b.fast <= 0);
    // Har vännen släppt innan den hann fram skyndar den sig så långt det fortfarande lyser.
    if (q.vag !== vag || q.nere < 0.95) return fram < 0 ? { x: a[0], z: a[2] + 1.1, nara: 0.4 } : q.vag !== vag ? { x: h.x, z: h.z } : langs(q, vag, Math.min(fram + 3.4, morkt < 0 ? 99 : morkt - 0.6));
    if (morkt >= 0 && Math.hypot(bitar[morkt].a[0] - h.x, bitar[morkt].a[2] - h.z) < 3.4) return { x: h.x, z: h.z, gor: 'skall', nara: 9 };
    const till = langs(q, vag, fram + 3.4);
    // Den som kommer snett från sidan ställer sig mitt för bågen först.
    const [bx, , bz] = kurva(q.d.vagar[vag], 0.12), l = Math.hypot(bx - a[0], bz - a[2]), ux = (bx - a[0]) / l, uz = (bz - a[2]) / l;
    return fram < 0 && Math.abs((h.x - a[0]) * uz - (h.z - a[2]) * ux) > 1.25 ? { x: a[0] - ux, z: a[2] - uz, nara: 0.4 } : till;
  };
}
/** Mitt på bågen, så här många bitar in. */
function langs(q: BageLage, vag: number, bit: number): Mal {
  const [x, , z] = kurva(q.d.vagar[vag], klam(bit / q.bitar[vag].length, 0, 1));
  return { x, z, nara: 0.1 };
}
/** Tillbaka från den höga stjärnan, på samma ljus. */
function tillbaka(v: Varld, i: 0 | 1, id: string): Mal | null {
  const q = bage(v, id), h = v.hundar[i], slut = q.bitar[1].at(-1)!.b;
  return f(v).sken.pa[i]?.[1] !== 1 && Math.hypot(h.x - slut[0], h.z - slut[2]) > 4 ? null : bakat(v, i, q, 1);
}
/** Baklänges längs ljuset. Det som har slocknat lyser den lilla upp igen på vägen. */
function bakat(v: Varld, i: 0 | 1, q: BageLage, vag: number): Mal {
  const h = v.hundar[i], pa = f(v).sken.pa[i], bitar = q.bitar[vag], n = bitar.length, k = pa?.[1] === vag ? pa[2] : n;
  if (q.vag !== vag || q.nere < 0.95) return { x: h.x, z: h.z };
  if (bitar.some((b, m) => m >= k - 3 && m < k && b.fast <= 0)) return { x: h.x, z: h.z, gor: 'skall', nara: 9 };
  const till = k < 2 ? [bitar[0].a[0], 0, bitar[0].a[2] + 1.2] : kurva(q.d.vagar[vag], (k - 2) / n);
  return { x: till[0], z: till[2], nara: 0.1 };
}
/** En båge: den stora håller ner den och den lilla lyser upp den. Sitter den fast går båda över. */
function bagen(id: string, z: number, slut: number): Moment {
  const forsta = id === FJALL.bagar[0].id, fel = forsta ? iGropen : undefined;
  return medVagen({ id, scen: 2, z, klar: (v) => bage(v, id).klar, skall: ljusvagen(id, 0), klibb: hallbandet(id), fel, nara: forsta ? undefined : 16 }, slut, overbagen(id, slut), undefined, fel);
}
/** Den som står på en båge följer den ända fram, och genar aldrig över kanten. */
function langsBagen(v: Varld, i: 0 | 1, id: string): Mal | null {
  const { bagar, pa } = f(v).sken, p = pa[i], q = bage(v, id);
  if (!p || bagar[p[0]] !== q || p[1] || p[2] > q.bitar[0].length - 4) return null;
  const till = kurva(q.d.vagar[0], Math.min(1, (p[2] + 3) / q.bitar[0].length));
  return { x: till[0], z: till[2], nara: 0.1 };
}
/** Över en båge som sitter fast, mitt på den. */
function overbagen(id: string, slut: number): Moment['skall'] {
  const nr = FJALL.bagar.findIndex((q) => q.id === id);
  return (v, i) => {
    const h = v.hundar[i], o = v.hundar[i ? 0 : 1], q = bage(v, id), pa = f(v).sken.pa[i], [x, , z] = q.d.vagar[0][0], till = kurva(q.d.vagar[0], Math.min(1, ((pa?.[2] ?? -1) + 3) / q.bitar[0].length));
    // Den som är över möter vännen vid kanten, om den har ramlat ner i snögropen.
    if (h.z < slut) return !nr && o.z > slut && o.y < h.y - 0.5 ? { x: 0, z: slut - 1.2, nara: 0.6 } : null;
    if (pa) return pa[2] > q.bitar[0].length - 4 ? { x: till[0], z: slut - 1, nara: 0.4 } : { x: till[0], z: till[2], nara: 0.1 };
    return urGropen(h) ?? (h.z < q.d.vagar[0].at(-1)![2] + 0.8 ? { x: h.x, z: slut - 1, nara: 0.4 } : Math.abs(h.x - x) > 0.7 ? { x, z: z + 0.9, nara: 0.4 } : { x: till[0], z: till[2], nara: 0.1 });
  };
}
/** Över snöbron. Den som redan är över går och möter vännen vid kanten, om den har ramlat ner och är långt bort. */
function overBron(v: Varld, i: 0 | 1, x: number): Mal | null {
  const h = v.hundar[i], o = v.hundar[i ? 0 : 1];
  if (h.z < -33.8 && h.y > A - 0.5) return o.z > -19 || o.y < A - 1 ? { x: 4.4, z: -34.8, nara: 0.6 } : { x, z: -37.4, nara: 0.6 };
  // Den som svingade sig över står på den högra hyllan, som sitter ihop med marken där borta.
  if (h.z < -22.4 && h.x > 4.3 && h.y > A - 0.5) return { x: 5.6, z: -35.2, nara: 0.5 };
  return upp(h) ?? (h.z > -26.5 || Math.abs(h.x + 6.5) > 1.2 ? { x: -6.5, z: -27, nara: 0.4 } : { x: -6.5, z: -37 });
}
/** Upp på snöbollen och vidare upp på åsen. */
function uppBollen(v: Varld, i: 0 | 1): Mal | null {
  const h = v.hundar[i], q = f(v).slunga.boll;
  if (f(v).slunga.uppe(h)) return h.z < -55 ? null : { x: h.x, z: -55.4, nara: 0.4 };
  return h.y > A + 0.8 ? { x: q.x, z: -54, nara: 0.3 } : Math.hypot(h.x - q.x, h.z - q.z) > 2.6 && Math.abs(h.x - q.x) > 0.6 ? { x: q.x, z: q.z + 2.6, nara: 0.5 } : { x: q.x, z: q.z, nara: 0.3 };
}
/** Upp på det lilla blocket, vidare till det stora och upp genom öppningen. */
function trappan(v: Varld, i: 0 | 1): Mal | null {
  const h = v.hundar[i], l = isbit(v, 'lilla'), s = isbit(v, 'stora');
  if (h.y > R3 - 0.3) return h.z < -182.4 ? null : { x: s.x, z: -183.4, nara: 0.4 };
  if (h.y > R2 + 2) return { x: s.x, z: -183.4, nara: 0.4 };
  if (h.y > R2 + 0.9) return { x: s.x, z: s.z, nara: 0.3 };
  return Math.abs(h.x - l.x) > 0.5 && h.z < l.z + 2.6 ? { x: h.x, z: l.z + 2.9, nara: 0.4 } : Math.abs(h.x - l.x) > 0.5 ? { x: l.x, z: l.z + 2.9, nara: 0.4 } : { x: l.x, z: l.z, nara: 0.3 };
}

/** Mitt på en ramp, i luften där släden flyger. */
const iLuften = (nr: number, ramp: number, dz = 0): Godis => { const q = SLADEN.sprickor[nr]; return vid(3, ramp, banhojd(SLADEN, q.z + dz) + ramphojd(q, q.z + dz) + 1, q.z + dz); };
const paBanan = (x: number, z: number): Godis => vid(3, x, banhojd(SLADEN, z) + 1, z);
/** I backen där lavinen går: x, z och hur högt över marken, om man ska hoppa. */
const iBacken = (...p: [x: number, z: number, y?: number][]): Godis[] => p.map(([x, z, y = 0.7]) => vid(3, x, hojdlinje(BACKEN, z) + y, z));
const paLiften = (...p: [x: number, z: number][]): Godis[] => p.map(([x, z]) => vid(3, x, hojdlinje(BACKEN, z) + 0.7, z));
/** På en båge av norrsken. */
const paBagen = (nr: number, vag: number, ...f: number[]): Godis[] => f.map((q) => { const [x, y, z] = kurva(FJALL.bagar[nr].vagar[vag], q); return vid(2, x, y + 0.8, z); });
const paKanan = (...f: number[]): Godis[] => f.map((q) => { const [x, y, z] = kurva(FJALL.kanor[0].vag, q); return vid(0, x, y + 0.7, z); });
/** I det stora hoppet, högt över molnen. */
const iHoppet = (...t: [andel: number, sida: number][]): Godis[] => t.map(([q, sida]) => { const [x, y, z] = flygvag(SLADEN.hopp, SLADEN.hopp.fran, q); return vid(3, x + sida, y + 1.2, z); });
/** Där den lilla svingar förbi, räknat från krokens vinkel. */
const iSvingen = (nr: number, ...vinklar: number[]): Godis[] => vinklar.map((v) => { const { krok: [x, y], sving } = FJALL.repplatser[nr], l = Math.hypot(sving!.fran[0] - x, sving!.fran[1] - y); return vid(0, x + Math.sin(v) * l, y - Math.cos(v) * l + 0.6, sving!.ut[2]); });
/** I linbanan, så långt åt sidan att bara den som väger emot vindbyn når det: `g` är hur långt gondolen har kommit. */
const iByn = (g: number, sida: number): Godis => { const { fran, till } = FJALL.gondol, f = g / Math.hypot(till[1] - fran[1], till[2] - fran[2]); return vid(2, fran[0] + sida * 1.6, fran[1] + (till[1] - fran[1]) * f + 0.5, fran[2] + (till[2] - fran[2]) * f - 0.3); };
/** Halvt begravt i en liten hög med snö, så att ena änden sticker upp. */
const iDrivan = (scen: number, x: number, mark: number, z: number): Godis => vid(scen, x, mark + 0.5, z, { sticker: true });
/** Ett ben i en ruta på den blanka isen. Man når det när man glider förbi, eller när isen är löst. */
const paRutan = (k: number, r: number, c: number) => { const b = bradan(BLANKA[k]); return vid(1, b.x(c), R2 + 0.7, b.z(r)); };
const godis: Godis[] = [
  // Isväggen
  ...[-1, 1].flatMap((s) => [-5.2, -12.6].map((z) => vid(0, s * 2, A + 0.7, z))), ...iSvingen(0, -0.2, 0.3), vid(0, 1, 0.7, -20),
  ...paKanan(0.3, 0.75), vid(0, 10.1, 7, -44.6),
  ...iSvingen(1, -0.1, 0.35), vid(0, 11.6, HY + 0.7, -71.8), vid(0, 12.7, HY + 0.7, -70.2), vid(0, 1.2, T + 0.7, -78.4),
  iDrivan(0, 12, A, 5), iDrivan(0, 2.6, 0, -30.6), iDrivan(0, 12.2, A, -31), iDrivan(0, -12, T, -87),
  // Istunnlarna
  ...rad(1, 2, -95.4, -98.4, () => 0, T + 0.7), vid(1, -4.6, T + 0.7, -99.6), vid(1, 5.2, T + 0.7, -100.4), vid(1, 10.4, T + 0.7, -98),
  vid(1, -9, R2 + 0.7, -108), paRutan(1, 6, 1), vid(1, 4.4, R2 + 0.7, -111.4), vid(1, -10.4, R2 + 0.7, -113.4),
  vid(1, 0, R2 + 0.9, -123.6), paRutan(0, 4, 1), paRutan(1, 5, 6),
  ...rad(1, 2, -185, -189.4, (i) => Math.sin(i * 1.5) * 1.4 - 0.5, R3 + 0.7),
  iDrivan(1, 12.2, T, -102.6), iDrivan(1, -12.2, R2, -107.6), iDrivan(1, 12.2, R2, -174),
  // Norrskensvägen
  // Ovanför stenarna i källan, där trappan av snö ska byggas.
  ...paBagen(0, 0, 0.5), ...FJALL.kanon.hyllor.map(([x, z]) => vid(2, x, R3 + 0.8, z)), ...paBagen(1, 0, 0.3, 0.7), ...paBagen(1, 1, 0.45, 0.75),
  vid(2, -9.2, STJARN + 0.7, -267.4), vid(2, 6, I2 + 0.7, -276.2), vid(2, -6, I2 + 0.7, -276.2), vid(2, 8.4, SJO + 0.7, -311), vid(2, -8.6, SJO + 0.7, -308.6), vid(2, 1.6, I2 + 1.25, -294.7), iByn(6.4, -1), iByn(8.6, 1),
  iDrivan(2, -11.6, 12.4, -236), iDrivan(2, -5, R3, -254.2), iDrivan(2, -9.4, I2, -270.6), iDrivan(2, 8.3, I2, -324.8),
  // Släden
  vid(3, 6.4, S + 0.7, -388),
  ...iBacken([2.4, -410], [-1.4, -443, 1.5], [3.4, -462.5], [-2.6, -486], [1.6, -499.5, 1.25]), vid(2, -5.4, I2 + 1.8, -327.4), ...iBacken([0.8, -539], [-1.6, -573, 1.5], [2.6, -580.4]), vid(3, 3.4, D + 0.7, -629), ...paLiften([-1.85, -697.5], [1.5, -773.5]),
  paBanan(-1.5, -859), iLuften(0, -3), iLuften(1, 3.2), paBanan(0.6, -936.4), iLuften(2, -3.6), 
  iLuften(3, 0, 1.4), paBanan(0.4, -999), iLuften(4, 1.8, 1.1), paBanan(0.6, -1045),
  ...iHoppet([0.24, -2.4], [0.68, 2.5], [0.38, -2.8]),
  iDrivan(3, -11.6, S, -379.6), iDrivan(3, 11.4, S, -830), iDrivan(3, 9.4, TOPP, -1138), iDrivan(3, -9, TOPP, -1135),
];

export const norrskensfjallet = tomBana({
  id: 'norrskensfjallet', miljo: 'fjall', nr: 'Kapitel 6', namn: 'Norrskensfjället', nasta: { nr: 'Kapitel 7', namn: 'Månen' }, vissling: 3.5,
  start: [0, A, 0], bredd: BREDD, zMin: -1150, zMax: 12,
  scener: ['Isväggen', 'Istunnlarna', 'Norrskensvägen', 'Släden'],
  block: MARKEN, godis, ben: [{ x: 10.2, y: 7.5, z: -74.3 }, { x: -2.6, y: R2 + 0.5, z: -169.4 }, { x: -8.5, y: STJARN + 0.5, z: -266.9 }],
  // Kapitlet hade fem skålar till och med den 25 december 2026.
  forrSkalar: [{ antal: 5, nu: [SKALNR.start, SKALNR.vaggen, SKALNR.blasten, SKALNR.kronet, SKALNR.toppen] }, { antal: 6, nu: [SKALNR.start, SKALNR.vaggen, SKALNR.blasten, SKALNR.kronet, SKALNR.dalen, SKALNR.toppen] },
    { antal: 7, nu: [SKALNR.start, SKALNR.vaggen, SKALNR.blasten, SKALNR.bjornen, SKALNR.kronet, SKALNR.dalen, SKALNR.toppen] }],
  skalar: [{ x: 3.2, y: A, z: 3, scen: 0 }, { x: -3.1, y: T, z: -83, scen: 1 }, { x: 3, y: R3, z: -196, scen: 2 }, { x: -3, y: R3, z: -250.2, scen: 2 }, { x: -3.1, y: I2, z: -352, scen: 2 }, { x: -3, y: S, z: -381.5, scen: 3 }, { x: -3, y: D, z: -631, scen: 3 }, { x: -3, y: TOPP, z: -1130, scen: 3 }],
  sak: { x: 0, y: TOPP, z: -1142, typ: 'halsduk' },
  moment,
  egna: fjallet(FJALL, [{ id: 'kulan', z: -9 }, { id: 'repet', z: -26 }, { id: 'snobron', z: -34 }, { id: 'slungan', z: -52 }, { id: 'proppen', z: -93 }, { id: 'stoppet', z: -104 }, { id: 'kroken', z: -123 }, ...BLANKA.map((d) => ({ id: d.id, z: bradan(d).slut })), { id: 'stora', z: -180 }, { id: 'lilla', z: -180 }, { id: 'blasten', z: -194 }, { id: 'snokanonen', z: -214 }, ...FJALL.bagar.map((q) => ({ id: q.id, z: q.knut[2] - 1 })), { id: 'bjornen', z: -280 }, { id: 'bjornungen', z: -330 }, { id: 'gondolen', z: -362 }, { id: 'vallen', z: -385 }, { id: 'lavinen', z: -612 }, { id: 'liften', z: -646 }, { id: 'chokladen', z: -830 }, { id: 'sladen', z: -1109 }]),
});
