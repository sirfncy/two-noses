import { INST } from '../installningar';
import { tomBana, type Block, type Godis, type Mal, type Moment } from '../regler/bana';
import type { Daldata } from '../regler/dalen';
import type { Hoppsten } from '../regler/hoppbanan';
import { rymden, type Rymd, type Rymddata } from '../regler/rymd';
import type { P3 } from '../regler/rymdtal';
import { pavagen } from '../regler/stjarnan';
import type { Varld } from '../regler/varld';
import { BREDD, mark, over, rad, vid, type H } from './delar';

/**
 * Kapitel 7: Månen. Allt svävar, och skallet syns.
 * Den gamla landaren och månbilen genom dalen. Stenregnet, blåset, hissen och svansen av stjärnstoff. Stenarna över den djupa sprickan, bron av skall och den lilla planeten med två sidor. Den fallna stjärnan, och till sist doften av hemma.
 */
const { rymd: I } = INST;
/** Så långt fram ligger platsen där raketen landar. Allt där räknas härifrån. */
export const START = 478;
/** Raketen som de kom i. Den står kvar bredvid vägen. */
export const RAKET = { x: -5.6, z: START - 2.4, r: 1.32, vinkel: 0.62 };
/** Flaggan med tassen, på andra sidan vägen. */
export const FLAGGAN = { x: 5.6, z: START - 7.2 };
/** Den gamla månlandaren till höger om vägen, och masten med parabolen till vänster, där jorden hänger. Stegen sitter på det främre benet, fönstret vänder sig mot kameran och rampen mot vägen. Riktningarna räknas från kameran, och åt höger är plus. */
export const LANDAREN = { x: 5.4, z: START - 33.4, r: 4.15, mast: [-4.5, START - 34.2] as [number, number], arm: 2.3, stegen: 0.66, fonster: -0.27, ramp: -1.66 };
/** Flaggan som någon satte upp vid landaren för länge sedan. */
export const LANDFLAGGAN = { x: LANDAREN.x + 4.6, z: LANDAREN.z + 1.5 };
/** Landarens fyra ben: riktningen dit foten står, och hur långt ut. */
export const BENEN = [0, 1, 2, 3].map((k) => LANDAREN.stegen + (k * Math.PI) / 2), FOTEN = 3.5;
/** Dalen som månbilen kör genom: två kullar, en krater, tre till med ringar av stjärnor, och sedan stenregnet. Sist den djupa kratern, som bara går att flyga över. */
export const DALEN: Daldata = {
  fram: 426, slut: 125, bak: 104, golv: -3.6,
  kullar: [[413, 1.3, 6.4], [396.5, 1.35, 6.2], [360.6, 1.3, 6.4], [342, 1.3, 6.6], [304, 1.35, 6.4], [266, 1.4, 6.4]],
  gropar: [{ z: 378.6, halv: 5.6, djup: 1.9, kant: 0.34 }, { z: 322, halv: 6, djup: 2, kant: 0.36 }, { z: 284.5, halv: 6.5, djup: 2.1, kant: 0.36 }, { z: 246.5, halv: 7.5, djup: 2.3, kant: 0.4 }],
  nya: [{ z: 168, halv: 5.2, djup: 2, kant: 0.55, sten: 6 }],
};
/** Platsen där månbilen står när de hoppar på, och där den blir liggande. */
export const BILEN = { x: 0, z: 437.6 }, VRAKET = { x: -4.4, z: 89.4, vinkel: 0.9 };
/** Dit rullar bilens solcell, som Kåda sedan bär som ett tak. */
export const LOCKET = { x: -1.5, z: 80.4 };
/** De höga stenarna på fältet där det regnar, runt ungarnas gömställen: x, z, radien vid foten och höjden. Echo springer mellan dem, men taket som Kåda bär är för brett. */
export const HOGA: [x: number, z: number, r: number, h: number][] = [
  [-5.3, 70.2, 0.62, 3.1], [-5.6, 73.8, 0.6, 2.4], [-9.1, 71.2, 0.9, 3.7],
  [5.2, 61.6, 0.8, 3.5], [5.5, 65.7, 0.6, 2.4], [9.7, 64.2, 1, 3.9], [8.4, 60.5, 0.7, 2.8],
  [-4.9, 53.1, 0.7, 3], [-5.4, 57.9, 0.85, 2.7], [-9.9, 58.5, 0.75, 2.4], [-11.6, 54.7, 0.9, 3.6], [-8.6, 51.7, 0.8, 4],
];
/** Berget som spärrar vägen, med en spricka mitt i. Fram- och baksidan buktar, och hålet blir `hal` brett åt varje håll. */
export const BERGET = { fram: 45.4, bak: 40.8, x: 0, y: 3.5, topp: 6.2, hal: 7 };
export const bergfram = (x: number) => BERGET.fram + 0.45 * Math.sin(x * 0.62 + 0.9) + 0.3 * Math.sin(x * 1.37 + 2), bergbak = (x: number) => BERGET.bak + 0.5 * Math.sin(x * 0.5 + 2.4) - 0.25 * Math.sin(x * 1.2);
/** Den djupa sprickan med stenarna som Echo hoppar på, och så mycket längre som vägen är för dess skull. */
export const RAVINEN = { fram: -69, bak: -110, langre: 54 };
/** Echos stenar över sprickan, i ordning: x, höjden, z och radien, och hur de rör sig. De första visar en sak i taget, och de sista gör allt på en gång. */
export const HOPP: Hoppsten[] = [
  { x: -0.6, y: 0, z: -73, r: 1.35 },
  { x: -1.6, y: 0.35, z: -77.8, r: 1.2, driver: 5.4 },
  { x: 0.2, y: 0.8, z: -82.5, r: 1.15, sjunker: 0.45 },
  { x: -1.3, y: 0.3, z: -87.3, r: 1.15, snurrar: true },
  { x: 0.4, y: 0.7, z: -92.1, r: 1.1, driver: 4.4 },
  { x: -1.8, y: 0.2, z: -96.8, r: 1, glid: [1.5, 0.8, 5], sjunker: 0.5 },
  { x: 0.2, y: 0.6, z: -101.6, r: 1.1, glid: [1.2, 0, 4.6], sjunker: 0.3, snurrar: true },
  { x: -1, y: 0.1, z: -106.4, r: 1.05, driver: 3.8 },
];
/** Två små stenar vid sidan om, för den som vågar ett hopp till. */
const SIDOR = [{ x: -6.3, y: 0.7, z: -80.4, r: 0.85, sjunker: 0.5, vid: 1 }, { x: -6.4, y: 0.9, z: -94.5, r: 0.85, sjunker: 0.5, vid: 5 }];
/** Den sista kratern, med stigen av stenar som lyser. */
export const STIGEN: [number, number] = [-427.6, -445];
/** Kratrarna som går tvärs över vägen: fram- och bakkanten. */
export const KRATRAR: [number, number][] = [[START - 13, START - 17.4], [DALEN.fram, DALEN.bak], [29, 23.4], [-16, -52], [RAVINEN.fram, RAVINEN.bak], [-123, -136.5], [-158, -222], [-237, -263], [-308, -408], STIGEN];
/** Klippan tvärs över vägen, och platån ovanpå den. */
export const KLIPPAN = { z: 9, slut: -16, topp: 4.4 };
/** Stenen mitt i den breda kratern, där de mellanlandar. */
export const MELLAN = { x: -2.5, topp: 2.6, z: -34, r: 2.9 };
/** Kullarna uppe på platån, med en krater högst upp. Dit når bara två som hoppar ihop. */
export const KULLAR: [x: number, topp: number, z: number, r: number][] = [[9.2, KLIPPAN.topp + 4.2, 0, 2.4], [-9.4, KLIPPAN.topp + 4.6, -6, 2.5]];
/** Den djupa kratern där stjärnan ligger. */
export const KRATERN = { x: 0, z: -294, r: 12, oppning: 0.62 };
/** Platser i kratern, räknade från mitten: rakt av, eller som vinkel och avstånd. */
const inne = (x: number, z: number): [number, number] => [KRATERN.x + x, KRATERN.z + z];
const runt = (v: number, r: number) => inne(Math.sin(v) * r, Math.cos(v) * r);
/** Ringen av ljus på månens mörka sida, med muggen i mitten. */
export const RINGEN = { x: 0, z: -463, r: 2.7 };
/** Stenarna som lyser: varannan Echos till vänster och varannan Kådas till höger, så tätt att de ser ut som en stig. */
export const LJUSSTENAR = Array.from({ length: 8 }, (_, n): [number, number] => [(n % 2 ? 1.12 : -1.12) + Math.sin(n * 0.8) * 0.35, -429.5 - n * 1.95]);
/** Stjärnans väg genom rymden. */
const VAG: P3[] = [[0, 6.5, -291.2], [0, 10.6, -306], [-2.4, 11.4, -323], [2.6, 10.2, -341], [-2.2, 11.2, -359], [2, 10.4, -377], [-0.6, 9.2, -394], [0, 6.6, -411]];
/** Höga, osynliga väggar runt en krater, med en öppning mot kameran. Från öppningen följer de foten av vallen ut till banans sidor, så att ingen hamnar bakom den. */
const vaggar = (x: number, z: number, r: number, oppning: number, n: number, topp = 12): Block[] => {
  const bit = ((Math.PI - oppning) * 2) / n, px = Math.sin(oppning) * r, ut = BREDD / 2 + 0.3 - px, fram = 5;
  const bitar = Array.from({ length: n }, (_, k): Block => { const a = oppning + (k + 0.5) * bit; return { x: x + Math.sin(a) * r, topp, z: z + Math.cos(a) * r, b: 2 * r * Math.tan(bit / 2) + 0.1, h: topp + 1, d: 0.5, typ: 'osynlig', vrid: a }; });
  return [...bitar, ...[-1, 1].map((s): Block => ({ x: x + s * (px + ut / 2), topp, z: z + Math.cos(oppning) * r + fram / 2, b: Math.hypot(ut, fram) + 0.1, h: topp + 1, d: 0.5, typ: 'osynlig', vrid: -s * Math.atan2(fram, ut) }))];
};
const rund = (x: number, topp: number, z: number, r: number, h: number): Block => ({ x, topp, z, b: r * 2, h, d: r * 2, typ: 'hylla', rund: true });
const osynlig = (x: number, topp: number, z: number, r: number): Block => ({ x, topp, z, b: r * 2, h: topp + 0.5, d: r * 2, typ: 'osynlig', rund: true });
/** Landarens och parabolens kroppar: magen, benen med sina fötter och masten. */
const landarens = (): Block[] => [
  osynlig(LANDAREN.x, 8, LANDAREN.z, 2.35), osynlig(LANDAREN.mast[0], 8, LANDAREN.mast[1], 0.6), osynlig(LANDFLAGGAN.x, 3, LANDFLAGGAN.z, 0.12),
  ...BENEN.flatMap((v) => [[FOTEN, 0.62], [FOTEN - 0.75, 0.4]].map(([ut, r]) => osynlig(LANDAREN.x + Math.sin(v) * ut, 8, LANDAREN.z + Math.cos(v) * ut, r))),
];
/** En plats runt landaren: riktningen, hur långt ut och hur högt. */
const kring = (v: number, ut: number, y: number): P3 => [Math.sin(v) * ut, y, Math.cos(v) * ut];

/** Den lilla planeten och de fem platserna där den stannar. */
export const PLANET = { x: 0, y: 3.7, z: [-162.3, -176, -190, -204, -217.7] as [number, number, number, number, number] };
/** Åt det här hållet hänger jorden, sett från månen. 0 är rakt in i bilden, och åt höger är plus. */
export const JORDEN = -0.3456;
/** Ringarna under färden: var och åt vilket håll. Takten blir högre för varje ring, så att det går jämnt upp med gungningen. Den sista är störst och hänger mitt i vägen. */
const RINGARNA: [z: number, sida: number][] = [[-308.5, -1], [-321, 1], [-335, -1], [-351, -1], [-369, 1], [-389.5, 0]];
const HANGER: [number, number] = [-8.8, -234.5];
const [SPEGEL, PROPP, BALLONG] = [inne(4.2, 6.2), inne(-4.6, -8), inne(5.4, 4.8)];
const HOGT: P3 = [0.6, 7.3, KRATERN.z - 1.4];
const rymd: Rymddata = {
  landare: {
    id: 'landaren', x: LANDAREN.x, z: LANDAREN.z, r: LANDAREN.r, mast: LANDAREN.mast, arm: LANDAREN.arm, fran: 1.15,
    // Uppför stegen till verandan, in genom luckan och fram till fönstret.
    stege: kring(LANDAREN.stegen, 4.75, 0), pinnar: [kring(LANDAREN.stegen, 3.46, 0.22), kring(LANDAREN.stegen, 2.96, 2.45)], upp: [...[[2.42, 2.45], [1.15, 2.47]].map(([ut, y]) => kring(LANDAREN.stegen, ut, y)), kring(LANDAREN.fonster, 0.98, 2.47)], ut: [1, 6.2], snore: kring(LANDAREN.fonster + 0.2, 1.72, 3.12),
    // Först jorden, som hänger still. Sedan den lilla satelliten, som far fram och tillbaka allt fortare.
    sok: [[JORDEN, 0, 0], [0.16, 0.34, 0.8], [0.02, 0.5, 1.25]],
  },
  bil: {
    id: 'bilen', dal: DALEN, pa: [[2.9, BILEN.z - 0.7], [-2.9, BILEN.z + 0.6]], landar: 98, slut: VRAKET, av: [[1.3, 0, 88.2], [-1.2, 0, 87.2]],
    ut: [kring(LANDAREN.ramp, 1.7, 1.12), kring(LANDAREN.ramp, 2.7, 0.98), kring(LANDAREN.ramp, 5.3, 0.06), [-6.9, 0, -1.3], [-6.3, 0, -4], [-5.4, 0, BILEN.z - LANDAREN.z]].map(([x, y, z]): P3 => [LANDAREN.x + x, y, LANDAREN.z + z]),
    // Ringarna hänger åt var sitt håll mitt över kratrarna, så att de måste glida åt sidan i luften.
    // I det sista hoppet hänger tre stora i en båge mitt över den djupa kratern.
    ringar: [[-2.9, 3.6, 321.5, 1.75], [3, 3.6, 284, 1.75], [-3, 3.7, 245.5, 1.75], [0, 12.6, 120, 2.7], [0, 13.4, 114.6, 2.7], [0, 11.6, 107, 2.7]],
    stenar: [
      ...([[221, 3.5, -3.5], [206, 0, 3.5], [187, -3.5, 0]] as const).flatMap(([z, a, b]) => [a, b].map((x, n) => ({ x, z: z - n * 1.6, r: 1.25, syns: 40, slar: 9 + n * 2 }))),
      { x: 0.4, z: 168, r: 2.7, syns: 58, slar: 21, tvars: true },
      { x: 0.6, z: 128.4, r: 4, syns: 64, slar: 28, jatte: true },
    ],
    ramp: { z: 142, langd: 12, hojd: 3.7, bred: 7 },
  },
  regn: {
    id: 'meteorerna', lock: [LOCKET.x, LOCKET.z], undan: [5.4, 53.4], falt: [76.5, 47.8], borjar: 100, hoga: HOGA, berg: BERGET,
    ungar: [
      { x: -7, z: 71.6, tag: 1, sta: [-3.1, 71.9], hem: [-7.6, 34.8] },
      { x: 7.2, z: 63.4, tag: 2, sta: [3, 63.6], hem: [-11.4, 34.4] },
      { x: -8.4, z: 55.2, tag: 3, sta: [-3.2, 55.4], hem: [-11.8, 31] },
    ],
    slag: [[0, 51.6], [-1.9, 52], [1.4, 51.4]],
  },
  lyktor: [{ id: 'lyktan', x: 0, y: KLIPPAN.topp + 1.2, z: -15.1, r: 0.55 }, { id: 'lyktan2', x: 4.7, y: 1.2, z: -156.4, r: 0.55 }],
  stenar: [
    // Hissen upp på klippan.
    { id: 'hissen', x: -2.4, z: 10.7, r: 1.3, hiss: 0.45, ballong: [KLIPPAN.topp - 0.45, 0.5] },
    // Stjärnans tre väckningar: spegeln, proppen och den som vill uppåt.
    { id: 'spegeln', nar: 0, x: SPEGEL[0], z: SPEGEL[1], r: 0.95, plats: inne(7.8, -1.2), sta: inne(9.7, -2.9), mot: [1.1, 2.1, KRATERN.z - 2.2] },
    { id: 'proppen', nar: 1, x: PROPP[0], z: PROPP[1], r: 1.05, plats: runt(-1.75, 11), sta: inne(-10.3, -0.5) },
    { id: 'ballongen', nar: 2, x: BALLONG[0], z: BALLONG[1], r: 0.9, ballong: [4.7, 1.05], sliter: true, mot: HOGT },
    // Under den här hänger ett guldben.
    { id: 'gommer', x: HANGER[0], z: HANGER[1], r: 1, ballong: [7.6, 5.65] },
  ],
  kraft: {
    vippor: [{ x: 0, z: -6.5, topp: KLIPPAN.topp, sten: [6.2, -8.6] }, { x: 0, z: -421.6, topp: 0, sten: [6.6, -423] }],
    barn: { lykta: 'lyktan', plats: [0, KLIPPAN.topp + 6.3, -10.8] },
    skal: { lykta: 'lyktan2', plats: [-2.4, 2.6, -165], sida: 2.6 },
    stoft: [[-4.6, -147.5], [-6.6, -422.4]],
    kant: { kada: -156, echo: [1.4, -156.4] },
    fyr: { id: 'fyren', stjarnor: [[-2.4, 4.6, -431], [2.2, 6.2, -436.5], [-1, 5.4, -442]] },
  },
  svansar: [
    { id: 'svansen', lykta: 'lyktan', stopp: [[0, KLIPPAN.topp, -12.6], [MELLAN.x, MELLAN.topp, MELLAN.z], [0, 0, -54.4]], hojd: [2.4, 2.8], svavar: 1 },
    { id: 'svansen2', lykta: 'lyktan', extra: true, stopp: [[4.4, KLIPPAN.topp, 3.4], [KULLAR[0][0], KULLAR[0][1], KULLAR[0][2]], [KULLAR[1][0], KULLAR[1][1], KULLAR[1][2]]], hojd: [1.5, 2.6] },
  ],
  hopp: { id: 'hoppbanan', kant: [RAVINEN.fram, RAVINEN.bak], stenar: HOPP, sidor: SIDOR, rals: { x: 3.9, fran: -65.4, till: -114.2 }, av: [1.7, 0, -115.4] },
  bro: { id: 'bron', x: 0, z: [-123, -136.5], b: 1.9 },
  planet: { id: 'planeten', lykta: 'lyktan2', ...PLANET, pa: [[-1.9, -156.2], [3.3, -156.2]], av: [[-4.3, 0, -225], [4.4, 0, -225]], tappar: [-0.52, 0.36, 0], lampa: 1.06, start: [-0.2, Math.PI], knappar: [-1.08, Math.PI + 1] },
  tefat: { id: 'tefatet', x: 0, z: [-238.9, -261.1], pa: [[-1.9, -235.4], [1.9, -235.4]], av: [[-1.5, 0, -265.2], [1.5, 0, -265.2]], stenar: [[0, -249.6, 1.4]] },
  stjarna: {
    id: 'stjarnan', krater: KRATERN, plats: [0, 1.95, KRATERN.z - 2.5],
    echo: [inne(-6.2, 3.4), runt(-0.95, 10.1), inne(-4.8, 5.2)],
    vagg: { glugg: -1.75, bred: 0.16, slapp: 2 }, hogt: HOGT,
    tar: [[-1.6, KRATERN.z + 3.2], [1.6, KRATERN.z + 3.2]], vag: VAG, ringar: RINGARNA.map(([z, sida]) => { const [x, y] = pavagen(VAG, z); return [x + sida * 3.7, y - (sida ? 2.75 : 4.3), z, sida ? 1.6 : 2.6]; }), ner: [[-1.4, 0, -412], [1.4, 0, -412]], himmel: [8, 14, -490],
  },
  ljusstenar: { id: 'stenarna', stenar: LJUSSTENAR, r: 1.05, z: STIGEN },
  doft: { ...RINGEN, ligger: [[0.5, RINGEN.z + 4.1], [-0.42, RINGEN.z + 4.45]], kasse: [4.3, RINGEN.z + 2.8] },
  blas: { varelse: 0, x: 4.2, z: 11, r: 1.3, topp: KLIPPAN.topp },
  ost: { x: 8.2, z: 32.8, r: 0.95 },
  boll: { x: -6.5, z: -61.5, yta: [-13, 2.2, -68, -53.4] },
  varelser: [[-7.2, 13.6], [-8.6, START - 8.4], [-9.4, 32.4], [10.4, START - 10.4], [9.5, -59], [-9.6, -64.6], [8.8, -231.6], [11, -225.6], [-10.2, -417.4], [9.8, -418.6]],
  runda: [[RAKET.x, RAKET.z, RAKET.r], [FLAGGAN.x, FLAGGAN.z, 0.2], ...KULLAR.map(([x, , z, r]): [number, number, number] => [x, z, r])],
  kratrar: [KRATRAR[0], KRATRAR[2]],
  kanter: [...KRATRAR.flatMap(([fram, bak]): [number, number, number][] => [[fram, 1, fram === KLIPPAN.slut ? KLIPPAN.topp : 0], [bak, -1, 0]]), [KLIPPAN.z, -1, KLIPPAN.topp]],
  oar: [[MELLAN.x, MELLAN.topp, MELLAN.z, MELLAN.r]],
  hangben: { nr: 2, sten: 'gommer', ner: 0.75 },
};

// ---------- Godis: 17 per scen ----------
// Ordningen får inte ändras: sparningen pekar ut godiset med dess nummer.
/** En hög båge över en krater, så att man ser att man svävar. */
const bage = (scen: number, n: number, z0: number, z1: number, topp: number, x = 0): Godis[] => Array.from({ length: n }, (_, k) => { const f = k / (n - 1); return vid(scen, x, 0.8 + 4 * f * (1 - f) * topp, z0 + (z1 - z0) * f); });
/** I dalen, så högt över golvet. Månbilen tar det när den kör eller flyger förbi. */
const dal = (x: number, y: number, z: number): Godis => vid(0, x, DALEN.golv + y, z, { egen: true });
/** Runt planeten: vinkeln från toppen, medurs. */
const klot = (stopp: number, v: number, ut = 0.95): Godis => vid(2, PLANET.x + Math.sin(v) * (I.planet.r + ut), PLANET.y + Math.cos(v) * (I.planet.r + ut), PLANET.z[stopp], { egen: true });
/** Under stjärnan, rakt ner. */
const pendel = (z: number): Godis => { const [x, y] = pavagen(VAG, z); return vid(3, x, y - 4, z); };
const P = KLIPPAN.topp, under = Math.PI;
const godis: Godis[] = [
  // 1. Landningen: fram till landaren, och sedan genom dalen. Där hänger de i ringarna, på krönen och sist högt uppe i det största hoppet.
  ...rad(0, 3, START - 4, START - 9.4, (k) => k - 1), ...bage(0, 3, START - 12.8, START - 17.6, 2),
  dal(0, 2.4, 406.6), dal(0, 2.4, 389.9), ...rymd.bil.ringar.slice(0, 3).flatMap(([x, y, z]) => [dal(x - 0.5, y, z), dal(x + 0.5, y, z - 0.5)]), dal(0, 12, 116),
  vid(0, 11, 0.7, START - 9), vid(0, 12.3, 0.7, LANDAREN.z - 1.2),
  // 2. Stenregnet, klippan och svansen
  ...rad(1, 3, 78, 58, (k) => [2.6, -2.6, 2.6][k]), vid(1, 5.4, 0.7, 32.4), vid(1, -5.5, 0.7, 31.6), ...bage(1, 3, 29.2, 23.2, 2.1),
  vid(1, 3.6, 2.7, 11), vid(1, 3.6, 4.9, 10.6), vid(1, -4.6, P + 0.7, 3.4), vid(1, -1.1, P + 3, -20), vid(1, -1.9, P + 2.4, -26), vid(1, -0.6, 5.8, -43), vid(1, KULLAR[0][0], KULLAR[0][1] + 0.8, KULLAR[0][2]),
  vid(1, 11.4, 0.7, 82), vid(1, 11.6, P + 0.7, -11.6),
  // 3. Hoppbanan: Kådas ovanför rälsen, Echos i bågarna och på stenarna vid sidan om. Sedan bron och planeten med två sidor.
  ...[-75.4, -80.2, -94.5].map((z) => vid(2, rymd.hopp.rals.x, 3.3, z)), vid(2, -0.6, 3, -84.9), vid(2, -0.5, 2.9, -104), ...SIDOR.map((q) => vid(2, q.x, q.y + 0.8, q.z)),
  ...rad(2, 2, -127.4, -132, () => 0, 1.5), klot(1, 0.08), klot(1, under + 0.4), klot(2, -0.5), klot(2, under - 0.6), klot(3, 0.75),
  vid(2, 12, 0.7, -60), vid(2, -12, 0.7, -139.6), vid(2, -10.6, 0.7, -154.4),
  // 4. Den fallna stjärnan
  ...[[-2.2, -244.4], [-3, -247.2], [-3, -250.4], [0, -256]].map(([x, z]) => vid(3, x, 1.6, z)), vid(3, 0, 0.7, -280.6), vid(3, 9.6, 0.7, -290), vid(3, -6, 0.7, -301.6),
  pendel(-300), ...rymd.stjarna.ringar.map(([x, y, z]) => vid(3, x, y, z)),
  vid(3, -12, 0.7, -225.8), vid(3, 0, 0.7, -304.4), vid(3, 8.6, 0.7, -298.8),
  // 5. Doften av hemma
  ...[5.4, -5.4].map((x) => vid(4, x, 0.7, -425.4)), ...LJUSSTENAR.slice(1, 6).filter((_, k) => k !== 2).map(([x, z]) => vid(4, x, 1, z)), vid(4, 9.6, 0.7, -412.4), vid(4, -9.6, 0.7, -411.6), ...rad(4, 2, -447.8, -452, (k) => 0.8 - k * 1.6),
  vid(4, -7.4, 0.7, -456.6), vid(4, 7.6, 0.7, -456.2), vid(4, -7.8, 0.7, -465.4), vid(4, 7.8, 0.7, -466),
  vid(4, 12, 0.7, -419), vid(4, 10.6, 0.7, -461), vid(4, 0, 0.7, -473),
];

// ---------- Momenten ----------
const regler = (v: Varld) => v.egna as Rymd;
const [ECHO, KADA] = [0, 1] as const;
/** Gå vidare över en krater som går att hoppa över. */
const vidare = (id: string, nr: number): Moment => {
  const [z, till] = rymd.kratrar[nr];
  return { id, scen: nr, z, klar: (v) => over(v, till + 0.4), skall: () => ({ x: -1.2, z: till - 0.6 }), klibb: () => ({ x: 1.2, z: till - 0.6 }) };
};
/** Ta tag i svansen. Resten gör de ihop. Åker de tillbaka med den är det hit de ska igen, för utan den kommer de inte över. */
const svans = (id: string, scen: number, o: Partial<Moment> = {}): Moment => {
  const mal = (v: Varld, h: H): Mal | null => { const q = regler(v).svans(id), [x, y, z] = q.plats(h); const upp = v.hundar[h].y - y; return q.f >= 0 || upp < -1 ? null : upp > 1 ? { x, z } : { x, z, gor: 'skall', nara: 0.5 }; };
  const [x, , z] = rymd.svansar.find((q) => q.id === id)!.stopp[0];
  return { id, scen, x, z, klar: (v) => regler(v).svans(id).over, skall: mal, klibb: mal, ...o };
};
/** Håll i det som Kåda redan har, eller gå till platsen och ta tag. */
const hall = (id: string, x: number, z: number, nara = 0.6) => (v: Varld): Mal => { const h = v.hundar[KADA]; return h.fast === id ? { x: h.x, z: h.z, gor: 'hall' } : { x, z, gor: 'hall', nara }; };
/** En av stjärnans tre väckningar. Echo ställer sig på sin plats, och Kåda hämtar stenen. Datorns hund hjälper till var spelaren än står i kratern. */
const vackning = (n: 0 | 1 | 2): Moment => {
  const s = rymd.stenar.find((q) => q.nar === n)!, [x, z] = rymd.stjarna.echo[n];
  return {
    id: `vackning${n + 1}`, scen: 3, x: KRATERN.x, z: KRATERN.z, nara: KRATERN.r + 1, direkt: n > 0, klar: (v) => regler(v).stjarnan.vaken > n,
    skall: () => ({ x, z, nara: 0.35 }), klibb: (v) => hall(s.id, ...regler(v).stjarnan.bredvid(regler(v).sten(s.id), n === 1 ? 2.15 : 0.2), 0.5)(v),
  };
};
const doft = (v: Varld) => regler(v).doften;
/** Till den närmaste av sina egna platser i ringen, och sedan till muggen. */
const tillRingen = (v: Varld, h: H): Mal | null => {
  const d = doft(v), n = d.nasta(h);
  if (d.lage === 'doft' || n < 0) return vidMuggen(d.lage === 'doft' ? 'skall' : undefined)(v, h);
  const [x, z] = d.plats(n), ut = 1 + 0.95 / RINGEN.r;
  return { x: RINGEN.x + (x - RINGEN.x) * ut, z: RINGEN.z + (z - RINGEN.z) * ut, nara: 0.4 };
};
/** På var sin sida om muggen, i luckan mellan två platser, så att ingen står på sakerna. */
const vidMuggen = (gor?: 'skall') => (_: Varld, h: H): Mal => ({ x: RINGEN.x + (h ? 1.6 : -1.6), z: RINGEN.z + 0.95, nara: gor ? 0.8 : 0.5, gor });
const uppe = (v: Varld, h: H) => v.hundar[h].y > KLIPPAN.topp - 0.4 && v.hundar[h].z < KLIPPAN.z - 0.3;
const HISS = rymd.stenar[0];
/** Först fram till bandet av ljus, sedan rakt över det. Stranden buktar ut förbi kanten på sidorna. */
const overBron = (v: Varld, h: H): Mal => { const { x, z } = v.hundar[h], [nara, bort] = rymd.bro.z, ut = Math.abs(x - rymd.bro.x); return (z > nara - 0.3 && ut > 0.5) || (z > nara - 2 && ut > 2) ? { x: rymd.bro.x, z: nara + 1.2, nara: 0.4 } : { x: rymd.bro.x + (z < bort ? h * 1.4 : 0), z: bort - 2.9 }; };

const moment: Moment[] = [
  vidare('landningen', 0),
  {
    // Echo kryper in i landaren och drar i snöret vid fönstret. Kåda tar repet i munnen och vrider parabolen rätt.
    id: 'landaren', scen: 0, x: 0, z: LANDAREN.z, nara: 14, direkt: true, klar: (v) => regler(v).landaren.lage === 'klar',
    skall: (v, h) => regler(v).landaren.echosMal(h),
    klibb: (v) => { const { landaren: l } = regler(v), [x, z] = l.vidArmen(); return l.lage === 'vaknar' ? { x: -1.6, z: LANDAREN.z + 4.4 } : hall('parabolen', x, z, 0.45)(v); },
  },
  {
    // Kåda står bak och styr med sin tyngd. Echo sitter fram och skäller igång raketerna. Ingen hoppar på förrän vännen är nära.
    id: 'bilen', scen: 0, x: 0, z: BILEN.z, nara: 14, direkt: true, klar: (v) => regler(v).bilen.lage === 'klar',
    ...(() => { const mal = (v: Varld, h: H): Mal => ({ x: rymd.bil.pa[h][0], z: rymd.bil.pa[h][1], nara: 0.6, gor: regler(v).bilen.lage === 'vantar' && regler(v).bilen.langt(h ? 0 : 1) < 4 ? 'skall' : undefined }); return { skall: mal, klibb: mal }; })(),
  },
  {
    // Kåda bär solcellen som ett tak över fältet där det regnar stenar. Echo springer ut mellan slagen och hämtar ungarna, och sist får de jättestenen att klyva berget.
    id: 'meteorerna', scen: 1, x: LOCKET.x, z: LOCKET.z, nara: 48, direkt: true, klar: (v) => regler(v).regnet.lage === 'klar',
    skall: (v) => { const { regnet: q } = regler(v), n = q.nasta(); return q.lage === 'klyvs' ? { x: v.hundar[ECHO].x, z: v.hundar[ECHO].z } : q.lage === 'bar' && n >= 0 && q.bars < 0 ? { x: q.d.ungar[n].x, z: q.d.ungar[n].z, gor: 'skall', nara: 1 } : q.uppe ? { x: v.hundar[KADA].x + 1, z: v.hundar[KADA].z + 0.5, nara: 0.4 } : { x: LOCKET.x + 2.8, z: LOCKET.z + 1.4, nara: 0.5 }; },
    klibb: (v) => { const { regnet: q } = regler(v), n = q.nasta(), [x, z] = q.lage === 'final' ? q.slaget : n >= 0 ? q.d.ungar[n].sta : [v.hundar[KADA].x, v.hundar[KADA].z]; return q.uppe || q.lage === 'klyvs' ? { x, z, nara: 0.5 } : { x: LOCKET.x, z: LOCKET.z + 1.9, nara: 0.5, gor: v.hundar[ECHO].z < LOCKET.z + 7 ? 'skall' : undefined }; },
  },
  vidare('kratern', 1),
  {
    // Echo skrämmer varelsen så att det blåser upp Kåda på klippan. Han drar ner hissen till Echo och släpper den när han står på den.
    // Det går lika bra tvärtom: Kåda drar ner hissen nerifrån, och Echo skrämmer varelsen från kanten.
    id: 'klippan', scen: 1, z: 13, klar: (v) => v.hundar.every((h, i) => uppe(v, i as H) || h.z < KLIPPAN.slut + 0.5),
    skall: (v) => {
      const k = v.hundar[KADA], q = regler(v).sten('hissen'), pa = q.under(v.hundar[ECHO]), gor = Math.hypot(k.x - rymd.blas.x, k.z - rymd.blas.z) < 0.9 ? 'skall' as const : undefined;
      if (uppe(v, ECHO) && !uppe(v, KADA)) return { x: rymd.varelser[rymd.blas.varelse][0], z: KLIPPAN.z - 0.8, nara: 0.3, gor };
      if (uppe(v, ECHO) || (pa && q.topp > KLIPPAN.topp - 0.3)) return { x: -1.2, z: 6 };
      if (uppe(v, KADA) || q.halls) return pa || q.topp < 1.4 ? { x: HISS.x, z: HISS.z, nara: 0.35 } : { x: HISS.x, z: HISS.z + 2.6, nara: 0.4 };
      return { x: -4.8, z: 15.1, nara: 0.5, gor };
    },
    klibb: (v) => {
      if (!uppe(v, KADA)) return v.hundar[KADA].y > 2 ? { x: rymd.blas.x, z: 6 } : { x: rymd.blas.x, z: rymd.blas.z, nara: 0.25 };
      // Svävar Echo i land drar han inte ner den igen.
      return v.hundar[ECHO].y > KLIPPAN.topp - 0.9 || regler(v).sten('hissen').under(v.hundar[ECHO]) ? { x: 0.6, z: 7 } : hall('hissen', 0.4, 7.3, 0.5)(v);
    },
  },
  {
    // Stjärnbarnet sover högt uppe. Kåda bär tyngdstenen och stampar på vippan, så att Echo flyger upp och kan skälla på det.
    id: 'lyktan', scen: 1, z: -8, klar: (v) => regler(v).vakna.has('lyktan'), skall: (v) => regler(v).krafter.echosMal(0), klibb: (v) => regler(v).krafter.kadasMal(0),
  },
  svans('svansen2', 1, { extra: true, z: 0, klar: (v) => v.ben.has(0) || !regler(v).vakna.has('lyktan') }),
  svans('svansen', 1),
  {
    // Echo hoppar på stenarna över sprickan, och Kåda åker i vagnen och håller fast dem som snurrar och driver.
    id: 'hoppbanan', scen: 2, x: 1.5, z: RAVINEN.fram, nara: 14, direkt: true, klar: (v) => regler(v).hopp.klar,
    skall: () => ({ x: HOPP[0].x, z: RAVINEN.fram + 1.3, nara: 0.5 }),
    klibb: (v) => ({ x: rymd.hopp.rals.x - 1.5, z: rymd.hopp.rals.fran + 0.1, nara: 0.4, gor: v.hundar[ECHO].z < RAVINEN.fram + 11 ? 'skall' : undefined }),
  },
  {
    // Kåda står vid kanten, hakar i skallet när det kommer och följer med över. Så länge han håller i kan Echo springa på bandet efter dem.
    id: 'bron', scen: 2, z: -122, klar: (v) => over(v, -136.7), fel: (v, i) => v.hundar[i].z > RAVINEN.fram - 0.5,
    skall: (v) => { const b = regler(v).bro; return b.lage === 'tom' ? { x: 0, z: -117.6, nara: 0.4 } : b.spand > 0.7 ? overBron(v, ECHO) : { x: 0, z: -121.2, nara: 0.3 }; },
    klibb: (v) => { const b = regler(v).bro, [x, z] = b.plats(); return b.lage === 'klar' ? overBron(v, KADA) : b.lage === 'tom' ? { x, z, nara: 0.35 } : { x, z, gor: 'hall', nara: 1.3 }; },
  },
  {
    // Stjärnbarnet sover i ett skal av kristall som glider ute över kratern. Kåda far dit som en komet och spräcker det, och Echo skäller innan det läker.
    id: 'lyktan2', scen: 2, z: -155, klar: (v) => regler(v).vakna.has('lyktan2'), skall: () => { const [x, z] = rymd.kraft.kant.echo; return { x, z, nara: 0.4 }; }, klibb: (v) => regler(v).krafter.kadaUt(),
  },
  {
    id: 'planeten', scen: 2, z: -157, direkt: true, klar: (v) => regler(v).planet.nr > 4,
    ...(() => { const mal = (v: Varld, h: H): Mal => ({ x: rymd.planet.pa[h][0], z: rymd.planet.pa[h][1], nara: 0.6, gor: regler(v).planet.kom >= 1 ? 'skall' : undefined }); return { skall: mal, klibb: mal }; })(),
  },
  {
    // Guldbenet hänger under en sten som vill uppåt. Kåda drar ner den, och Echo hoppar.
    id: 'gommer', scen: 3, x: HANGER[0], z: HANGER[1], extra: true, klar: (v) => v.ben.has(2),
    skall: (v) => { const [x, y, z] = regler(v).hangbenet(); return { x, z: z + (y < 4.4 ? 0 : 1.6), nara: 0.3 }; }, klibb: hall('gommer', HANGER[0] + 2.4, HANGER[1] + 2.1),
  },
  {
    // Echo är motorn och Kåda håller i och styr. Ingen hoppar på förrän vännen är nära, för han kanske har hittat något annat.
    id: 'tefatet', scen: 3, z: -236, direkt: true, klar: (v) => regler(v).tefat.lage === 'klar',
    ...(() => { const mal = (v: Varld, h: H): Mal => ({ x: rymd.tefat.pa[h][0], z: rymd.tefat.pa[h][1], nara: 0.6, gor: regler(v).tefat.langt(h ? 0 : 1) < 4 ? 'skall' : undefined }); return { skall: mal, klibb: mal }; })(),
  },
  vackning(0), vackning(1), vackning(2),
  {
    id: 'farden', scen: 3, z: KRATERN.z + 3.2, direkt: true, klar: (v) => regler(v).stjarnan.lage === 'klar',
    ...(() => { const mal = (v: Varld, h: H): Mal => { const [x, z] = rymd.stjarna.tar[h]; return regler(v).stjarnan.lage === 'vantar' ? { x, z, gor: 'skall', nara: 0.6 } : { x: x * 1.6, z: z + 1 }; }; return { skall: mal, klibb: mal }; })(),
  },
  {
    // Fyren behöver båda krafterna på en gång: Echo är full av stjärnstoft och Kåda är tung när han stampar. Då far hon ut över kratern och tänder stjärnorna.
    id: 'fyren', scen: 4, x: 0, z: -421, nara: 9, klar: (v) => regler(v).krafter.fyrklar, skall: (v) => regler(v).krafter.echosMal(1), klibb: (v) => regler(v).krafter.kadasMal(1),
  },
  { id: 'stenarna', scen: 4, z: STIGEN[0], klar: (v) => over(v, STIGEN[1] - 0.3), skall: () => ({ x: LJUSSTENAR[0][0], z: STIGEN[0] + 1.1 }), klibb: () => ({ x: LJUSSTENAR[1][0], z: STIGEN[0] + 1.1 }) },
  {
    // Den lugna stunden. De ylar vid muggen, men ingen svarar. Kåda lägger sig ner, och Echo sätter sig tätt intill.
    id: 'muggen', scen: 4, z: RINGEN.z, klar: (v) => ['saker', 'doft'].includes(doft(v).lage),
    skall: (v, h) => (doft(v).lage === 'fore' ? vidMuggen(v.sakHittad ? 'skall' : undefined)(v, h) : { x: rymd.doft.ligger[1][0], z: rymd.doft.ligger[1][1], nara: 0.6 }),
    klibb: (v, h) => (doft(v).lage === 'fore' ? vidMuggen(v.sakHittad ? 'skall' : undefined)(v, h) : null),
  },
  // Var och en lägger sina tre saker i ringen. När den är hel öppnar sig muggen, och när de ylar nu är det någon som svarar.
  { id: 'ylet', scen: 4, z: RINGEN.z, direkt: true, klar: (v) => v.klar, skall: tillRingen, klibb: tillRingen },
];

export const manen = tomBana({
  id: 'manen', miljo: 'rymd', namn: 'Månen', nr: 'Kapitel 7', nasta: { nr: 'Kapitel 8', namn: 'Öknen' }, bredd: BREDD, zMin: -476, zMax: START + 10, tyngd: { ...I.tyngd },
  scener: ['Landningen', 'Stenregnet', 'Två sidor', 'Den fallna stjärnan', 'Doften av hemma'],
  block: [
    mark(START + 10, START - 13), mark(START - 17.4, DALEN.fram), mark(DALEN.bak, 29), mark(23.4, 7), mark(KLIPPAN.z, KLIPPAN.slut, KLIPPAN.topp), mark(-52, RAVINEN.fram), mark(RAVINEN.bak, -123), mark(-136.5, -158), mark(-222, -237), mark(-263, -308), mark(-408, STIGEN[0]), mark(STIGEN[1], -476),
    { x: RAKET.x, topp: 5, z: RAKET.z, b: RAKET.r * 2, h: 5.5, d: RAKET.r * 2, typ: 'osynlig', rund: true },
    { ...FLAGGAN, topp: 3, b: 0.24, h: 3.5, d: 0.24, typ: 'osynlig', rund: true },
    ...landarens(),
    rund(MELLAN.x, MELLAN.topp, MELLAN.z, MELLAN.r, 1.4),
    ...KULLAR.map(([x, topp, z, r]) => rund(x, topp, z, r, topp - KLIPPAN.topp + 0.5)),
    ...HOGA.map(([x, z, r, h]) => osynlig(x, h, z, r)),
    // Bergets sidor. Biten i mitten finns bara tills det klyvs.
    ...[-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, k): Block => { const x = s * (BERGET.hal + 0.5 + k), fram = bergfram(x), bak = bergbak(x); return { x, topp: BERGET.topp, z: (fram + bak) / 2, b: 1.02, h: BERGET.topp + 1, d: fram - bak, typ: 'osynlig' }; })),
    ...vaggar(KRATERN.x, KRATERN.z, KRATERN.r + 0.25, KRATERN.oppning, 18),
    // Den låga kratervallen runt platsen där kapitlet slutar.
    ...vaggar(RINGEN.x, RINGEN.z, 12.85, 0.95, 16),
  ],
  // Muggen.
  runda: [{ typ: 'kropp', x: RINGEN.x, z: RINGEN.z, r: 0.55, h: 1.3 }],
  godis,
  ben: [{ x: KULLAR[1][0], y: KULLAR[1][1] + 0.8, z: KULLAR[1][2] - 0.7 }, { x: PLANET.x, y: PLANET.y + 0.4, z: PLANET.z[1], egen: true }, { x: HANGER[0], y: 2.6, z: HANGER[1], egen: true }],
  skalar: [
    // En per ö.
    { x: 0, y: 0, z: START + 3, scen: 0 }, { x: 3, y: 0, z: 85, scen: 1 }, { x: 2.5, y: 0, z: -57, scen: 2 }, { x: 2.5, y: 0, z: -228.5, scen: 3 }, { x: 2.5, y: 0, z: -414.6, scen: 4 },
  ],
  sak: { x: RINGEN.x, z: RINGEN.z, typ: 'termos' }, vissling: 4.5,
  egna: rymden(rymd, [{ id: 'landaren', z: LANDAREN.z - 6 }, { id: 'bilen', z: VRAKET.z }, { id: 'meteorerna', z: 54 }, { id: 'lyktan', z: -15 }, { id: 'svansen', z: -16 }, { id: 'hoppbanan', z: -111 }, { id: 'bron', z: -124 }, { id: 'lyktan2', z: -158 }, { id: 'planeten', z: -176 }, { id: 'tefatet', z: -264 }, { id: 'stjarnan', z: -409 }, { id: 'fyren', z: -428 }, { id: 'stenarna', z: -446 }]),
  moment,
});
