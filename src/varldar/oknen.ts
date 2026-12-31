import { INST } from '../installningar';
import { tomBana, type Block, type Godis, type Mal, type Moment } from '../regler/bana';
import { kurva, type P3 } from '../regler/fjallvagar';
import { Mattvag } from '../regler/oken/mattan';
import type { Grottplan } from '../regler/oken/grottan';
import { iOknen, oknen, type Okenplan } from '../regler/oknen';
import type { Stolpe } from '../regler/oken/solen';
import type { Varld } from '../regler/varld';
import { BREDD, fynd, over, vid } from './delar';

/**
 * Kapitel 8: Öknen. Solen går att flytta, spegla, fånga och till sist flyga rakt ut i.
 * Soluren där skuggan är vägen, grottan med facklan, oasen med kamelerna, den lösa sanden och ormen, pyramiden med solbollen och timglaset, och den flygande mattan.
 */
const H = BREDD / 2;
/** Ett stycke mark mellan x0 och x1 och från z0 (närmast kameran) till z1. Bilden till det ritas i `oken/sand.ts`. */
const flak = (x0: number, x1: number, z0: number, z1: number, topp: number, h = topp + 3, typ: Block['typ'] = 'osynlig'): Block => ({ x: (x0 + x1) / 2, topp, z: (z0 + z1) / 2, b: x1 - x0, h, d: z0 - z1, typ });
/** Marken runt en vattenskål. Bara den här sortens mark vet datorns hund att den kan dricka på. */
const skalmark = (z0: number, z1: number, topp: number, halv = H - 0.5) => flak(-halv, halv, z0, z1, topp, 1, 'mark');

// ---------- 1. Soluret ----------
/** Den spegelblanka dammen mitt i, sanden på var sin sida om den och platsen framför solporten. */
export const DAMM = { x0: -2.2, x1: 5, z0: -13.4, z1: -37.2 } as const;
const SAND = { v0: -10.4, v1: -35, h0: -13, h1: -38, natt0: -57.6, natt1: -84.2 } as const;
/** Obelisken, vars skugga är vägen till ön. */
export const OBELISK: Stolpe = { id: 'obelisk', x: -4.5, z: -20.4, h: 8, r: 0.95, topp: 1.5 };
const VISARE = { x: 3, z: -9, r: 2.5, fran: -0.17, till: -3.32 };
const O: [number, number, number] = [-2.9, -29.75, 2.2];
/** Det mindre soluret, som lyssnar efter skall. Det står i dammen bredvid ön, så långt ut att den som ramlar i emellan får plats att sjunka: platsen, och hur högt tavlan sitter. */
export const LYSSNAREN = [0.8, 1.05, -30.7] as const;
/** Skuggorna tvärs över den högra vägen. Pelarna i dammen pekar åt höger och de bortom vägen åt vänster. */
const RAD: Okenplan['solur']['rad'] = [{ id: 'skugga1', z: -16.55, timme: 0 }, { id: 'skugga2', z: -21.55, timme: 1 }, { id: 'skugga3', z: -27.05, timme: 0 }, { id: 'skugga4', z: -33.05, timme: 1 }];
const PELARE: Stolpe[] = RAD.map(({ id, z, timme }) => ({ id, x: timme ? 4.1 : 14.9, z, h: 7.2, r: 0.95, topp: 1.1 }));

// ---------- 2. Grottan ----------
/** Meter in i berget. */
const inn = (m: number) => -98 - m;
/** Bergsryggen går tvärs över hela öknen, och vägen genom den är en grotta. Allt i den räknas i meter från mynningen. */
export const GROTTA: Grottplan = {
  z0: inn(0), z1: inn(78),
  rum: [[inn(0), inn(17), -4.6, 4.6], [inn(17), inn(44.4), -13.4, 9], [inn(44.4), inn(64), -8, 8], [inn(64), inn(78), -4.2, 4.2]],
  portar: [
    { z: inn(0.6), d: 1.2, x: 0, b: 5.4 }, { z: inn(9.4), d: 1.6, x: 1, b: 3.4 }, { z: inn(17), d: 1.4, x: -1, b: 4.4 }, { z: inn(44.4), d: 1.4, x: 3, b: 4 },
    { z: inn(52.6), d: 1.4, x: -3.2, b: 3.4 }, { z: inn(58.6), d: 1.4, x: 3.2, b: 3.4 }, { z: inn(64), d: 1.4, x: 0, b: 4 }, { z: inn(71.6), d: 1.6, x: 0.4, b: 3.4 }, { z: inn(77.4), d: 1.2, x: 0, b: 5 },
  ],
  fat: [[3.6, inn(-2.2)], [-4.6, inn(19.6)], [-0.6, inn(46.6)], [-2.5, inn(66)]],
  hogar: [{ x: 1, z: inn(9.4), b: 3.6, d: 1.9 }, { x: 0.4, z: inn(71.6), b: 3.6, d: 1.9 }],
  galler: { x: -10.2, mitt: -11.9, z0: inn(22.6), z1: inn(32.2), rep: [-12.1, 0.7, inn(30.4)] },
  bro: { x: -0.4, b: 3.6, z0: inn(35.2), z1: inn(40.6) },
  svarmar: [[-3.2, inn(52.6)], [3.2, inn(58.6)]],
  stenar: [[-3.9, inn(5.2), 0.5, 1.6], [4, inn(13.4), 0.45, 1.3], [7.4, inn(26), 0.9, 2.4], [5.4, inn(31.6), 0.6, 1.7], [-7.4, inn(42.6), 0.6, 1.8], [6.8, inn(48), 0.7, 2.2], [-6.9, inn(56.2), 0.5, 1.5], [-7, inn(61.6), 0.6, 1.9], [3.3, inn(68.2), 0.45, 1.4]],
};

// ---------- 3. Karavanen genom den hetaste sanden ----------
/** Den svala remsan utanför grottan tar slut vid z0, och oasens skugga börjar vid z1. Där emellan går det inte att gå. */
export const GLODEN = { z0: -190.2, z1: -235.4 } as const;

// ---------- 4. Oasen ----------
/** Sjön mitt i oasen. Den är grund, så att det går att springa och plaska i den. */
export const SJO = { x: 0, z: -273, rx: 5.4, rz: 12.6, djup: 0.28 } as const;
/** Palmerna som går att springa in i: platsen, höjden och hur långt toppen lutar åt sidan. De som står utanför banan finns bara i bilden. */
export const PALMER: [x: number, z: number, h: number, lutar: number][] = [[-9.6, -256.2, 4.7, 1], [6.8, -255.1, 6, 0.9], [12.9, -263, 5.6, -0.9], [-12.9, -271.8, 5.2, 1], [-12.7, -300, 4.9, 0.7], [-12.9, -285.4, 5.7, 0.8], [-7.2, -290.2, 5, 1], [-12.8, -316.4, 4.5, 0.8]];
/** Marknaden utan folk: runda stånd med randiga tak. Allt under taket är en enda kropp. */
/** Den stora vita kamelen: här lägger den sig när karavanen är framme, och härifrån bär den dem genom oasen. */
const VITAN: [number, number] = [-1.6, -246];
export const TALT: [x: number, z: number][] = [[-12.9, -243.4], [12.9, -244.8], [-12.9, -255.9], [12.9, -258.3]];
export const TALTET = { r: 1.35, h: 3.3 } as const;
/** Den gamla muren som sanden har blåst upp emot: en lång backe på framsidan och tvärt ner bakom. */
/** Den gamla vattenledningen: en mur längs fältets högra kant, och en bit av den som har blivit lägre och står för sig själv. Muren når man bara från en kamels rygg. */
export const MUR = { x: 10.9, z0: -296.4, z1: -317.4, topp: 4.2, hylla: { z0: -289.4, z1: -292.6, topp: 3.42 }, klase: [12.8, -299.4], pelare: [12.5, -315.8] } as const;
/** Fältet där karavanen går: brunnen i mitten av deras slinga och stolpen med dadlar. */
export const BRUNN = { x: -3.5, z: -306.5, r: 1.05, h: 0.85 } as const, STOLPE: [x: number, z: number] = [3, -300];
export const DRIVA = { x0: 6.4, x1: H, kant: 2.6, fot: -325.4, kron: -335.6, topp: 3.4 } as const;
/** Muren tvärs över öknen, ovanpå dynens krön. Bara mitt för bollen är den så sprucken att den går att trycka sönder. */
export const RAMUR = { z: -336, d: 0.9, topp: 5.7, lag: 4.4, steg: 1.6, hal: [8.1, 12.3], /** Därifrån och fram till hålet rasar muren när bollen kommer, och bara den nedersta raden blir kvar. */ rasar: -10.4, kvar: 1.4 } as const;
/** Mellan oasen och ormen är sanden för lös. Två pelare har sjunkit så djupt att bara toppen sticker upp. */
export const LOS = { z0: -342.4, z1: -365, halv: H + 0.5, topp: 0.28, pelare: [[-5.7, -349.7, 1.9], [5.8, -352.4, 1.9]] as [number, number, number][], virvel: -354.8 };
const KORG: [number, number, number, number] = [0, -377.5, 4.4, 2.6];
/** Uppför ormen: svansen ligger på marken framför korgen, kroppen går ett och ett halvt varv runt och huvudet vilar på hyllan. */
export const AVSATS = { z: -384, topp: 9 } as const;
const ORMVAG: P3[] = [
  [-6.6, 0, -367.6], [-6.5, 0.12, -369.3], [-5.8, 0.9, -371.1], [-4.6, 2, -372.9],
  ...Array.from({ length: 18 }, (_, k): P3 => { const a = -0.72 + (k / 17) * (2.75 * Math.PI + 0.72); return [KORG[0] + Math.sin(a) * 3.3, 3 + (k / 17) * 6.1, KORG[1] + Math.cos(a) * 3.3]; }),
  [1, 9.12, -381.2], [0, 9.08, -382.8], [-0.4, 9, -384.4],
];

// ---------- 5. Pyramiden ----------
/** Golvet inne i pyramiden, väggen med porten in, salen med speglarna, mumiens gång, väggen med timglaset och kammaren där mattan sover. */
export const PYRAMID = { golv: 9, port: -393, portb: 5.4, sal: -404, dorr: -432, bildvagg: -448, glas: -460, kammare: -487, tak: 44 } as const;
const G = PYRAMID.golv;
/** Taket på toppen, dit mattan flyger. */
export const TAK = { z0: -510, z1: -535.4, staty: [0, -530.4, 1.05], /** Schaktets mitt och de två stora eldfaten. */ schakt: [0, -523.6, 3.05], fat: [[-6.2, -532.6], [6.2, -532.6]] } as const;

/** Eldfaten längs pyramidens väggar, som tänds när någon går förbi, och statyerna på var sida om porten. */
export const FYRFAT: [x: number, z: number][] = [[-13.1, -400], [13.1, -400], [-13.1, -424.5], [13.1, -424.5], [-13.1, -435], [13.1, -438], [13.1, -452], [-13.1, -452], [-13.1, -470], [13.1, -470], [13.1, -483], [-13.1, -481]];
/** Det som står längs sidorna i mumiens gång: två stående kistor med målade hundar på, en hög med guld och ett par krukor. */
export const GRAVKISTOR: [x: number, z: number, vrid: number][] = [[12.7, -434.1, -0.9], [12.7, -442.4, -1.15]];
export const GULDHOG = { x: -12.6, z: -439.6, r: 1.5, h: 0.95 } as const;
export const GRAVKRUKOR: [x: number, z: number, r: number, h: number][] = [[13.3, -446.6, 0.66, 1.5], [12.2, -447.1, 0.5, 1.05], [-13.4, -442.3, 0.6, 1.3]];
/** Plattorna framför stenhundarna, där hundarna ska hoppa på en gång. */
export const VAKTPLATTOR: [x: number, z: number][] = [[-3.5, -388.9], [3.5, -388.9]];
export const STATYER = { x: 8.7, z: -389.6, b: 3.4, d: 5.2, h: 6.4, sockel: 1.1 } as const;

export const OKEN: Okenplan = {
  hetta: {
    falt: [[-H - 1, DAMM.x0 + 1.2, SAND.v1, SAND.v0], [DAMM.x1, H + 1, SAND.h1, SAND.h0], [-H - 1, H + 1, SAND.natt1, SAND.natt0], [-H - 1, H + 1, GLODEN.z1, GLODEN.z0]],
    stenar: [O],
    stolpar: [OBELISK, ...PELARE],
    socklar: [[OBELISK.x, OBELISK.z, 2.2, 1.9]],
  },
  solur: { visare: VISARE, o: O, lyssnar: { x: O[0], z: O[1], r: 2.4 }, rad: RAD, vag: { x: 8.6, vanster: DAMM.x1, fran: SAND.h0, till: SAND.h1 }, fram: SAND.v0, bortom: SAND.v1 },
  port: { z: -51, b: 6, sol: [0, 8.6, 2.6], snacka: [-6.4, -46.6], rep: [4.4, -46.7], trissa: [5.85, -49.85], slut: SAND.natt1 },
  // Två par kaktusar: ett på den svala platsen innanför porten och ett mitt ute på den heta sanden.
  saft: { port: -51.6, borjan: SAND.natt0, slut: SAND.natt1, spar: 3.6, par: [{ flaska: [-6.6, -55.4], kudde: [4.2, -54.8] }, { flaska: [-7, -69.4], kudde: [3.6, -68.6] }] },
  dyn: { x: 12.7, z: -33.05, r: 0.9, stolpe: 'skugga4', tag: 2 },
  grotta: GROTTA,
  ryggar: { z: -188.2, ut: [2.9, 5.9, 2.9, 5.9, 2.9], liten: [1.05, 1.12, 1.18, 1.14, 1.22], stor: [1.2, 1.16, 1.24, 1.2, 1.28], ledare: 1.45, slut: VITAN },
  kameler: {
    mitt: [SJO.x, SJO.z], rx: 9, rz: 17, spar: 1.2, start: -0.42, varv: 1.5,
    hinder: [{ vinkel: 0.75, spar: 1, typ: 'kaktus' }, { vinkel: 0.95, spar: -1, typ: 'kruka' }, { vinkel: 1.7, spar: -1, typ: 'kaktus' }, { vinkel: 1.9, spar: 1, typ: 'kruka' }, { vinkel: 3.6, spar: 1, typ: 'kaktus' }, { vinkel: 3.8, spar: -1, typ: 'kaktus' }, { vinkel: 4.6, spar: -1, typ: 'kruka' }, { vinkel: 4.75, spar: 1, typ: 'kruka' }],
  },
  oasritt: {
    k: 1.45, sjo: SJO, vag: [VITAN, [-1.2, -251], [0.6, -258], [0.7, -265], [-0.4, -273], [-1.2, -281], [-1.1, -288], [1.4, -294], [4.4, -299.6], [5.8, -305], [6, -311], [5.8, -316]],
    linor: [{ z: -267, stolpar: [[-5.5, -267], [5.5, -267]], h: 1.65 }, { z: -279.5, stolpar: [[-5.6, -279.5], [5.3, -279.5]], h: 1.65 }, { z: -295, stolpar: [[-2.6, -296.4], [6.4, -293.6]], h: 1.65 }],
  },
  oas: { stand: [-10.6, -249.5], kamel: [10.4, -253], hagring: [[-10.6, -326], [-3.4, -330.5], [-11.2, -332.4], [-6.4, -328]] },
  boll: {
    x: 10.2, r: 2.2, z: -323.6, fot: DRIVA.fot, kron: DRIVA.kron, topp: DRIVA.topp, vid: RAMUR.z + RAMUR.d / 2 + 2.05,
    mur: { z: RAMUR.z, b: RAMUR.hal[1] - RAMUR.hal[0], d: RAMUR.d, topp: RAMUR.topp, kvar: RAMUR.kvar, rasar: [[RAMUR.rasar, RAMUR.steg, RAMUR.lag], [RAMUR.steg, RAMUR.hal[0], RAMUR.topp]] }, slut: -339.9, blubb: -345, blomma: [1.6, 1.15, -327.6],
  },
  vila: {
    dadel: { x: 10.4, z: -253, vinkel: -Math.PI / 2, k: 1.04, korg: [6.9, -251.1] },
    hylla: { x: 9.2, z: -291, vinkel: 0.22, k: 1, topp: MUR.hylla.topp, kant: MUR.x },
  },
  karavan: {
    mitt: [BRUNN.x, BRUNN.z], r: 5.4, djur: [[1.5, 0], [1.17, 4.2], [0.85, 3.15], [0.54, 2.2]], stolpe: STOLPE,
    mur: { x: MUR.x, z0: MUR.z0, z1: MUR.z1, topp: MUR.topp, klase: [...MUR.klase] }, ram: [-11, MUR.x - 1.12, -295.6, -319.4],
  },
  los: LOS,
  orm: {
    korg: KORG, liten: [-3.4, -369.4], stor: [4.4, -369.7], strang: [4.4, -371.4],
    verser: [['bla', 'gul', 'bla', 'bla', 'gul', 'gul'], ['gul', 'bla', 'bada', 'gul', 'bla', 'bla', 'gul', 'bada']],
    vag: ORMVAG, av: [-0.5, AVSATS.topp, -386.2],
  },
  vakt: { z: PYRAMID.port, golv: G, b: PYRAMID.portb + 0.2, h: 5.5, plattor: VAKTPLATTOR },
  sal: {
    speglar: [[-7.6, G + 1.7, -416], [7.6, G + 1.7, -416]], platser: [[-6.6, -414.6], [6.6, -414.6]],
    lampor: [[4.2, G + 6.9, -416], [0, G + 7.7, -416], [-4.5, G + 6.4, -416]], oga: [0, G + 5.4, -416], mitt: [0, G + 4.2, -417],
    dorr: { z: PYRAMID.dorr, b: 5, h: 5.4, tecken: [0, G + 6.8, PYRAMID.dorr + 0.7] },
  },
  mumie: { golv: G, marke: [-7, -441.2, 1.2], vag: [-11, -3.4, -445.4], bild: [-7, G + 3.2, PYRAMID.bildvagg + 0.6], kista: [-0.2, -445.2] },
  glas: {
    z: PYRAMID.glas, y: 20, r: 11, start: 10.3, vaningar: [12.6, 14.9, 17.2, 19.5, 21.8], lacker: 2,
    in: [[-3.2, G, -456.6], [3.2, G, -456.6]], handtag: [[-2.6, 24.3], [2.6, 24.3]], ut: [[-1.8, G, -466.5], [1.8, G, -466.5]],
  },
  matta: {
    plats: [0, G, -477.6], tofsar: [[-1.75, -475.4], [1.75, -475.4]],
    // Runt, runt uppåt inne i pyramiden. Sista biten går rakt fram, så att det bär upp ur toppen med solnedgången framför nosen.
    horn: [[0, 10.4, -477.6], [0, 13, -496], [24, 14.8, -496], [24, 18.4, -542], [-20, 21.6, -542], [-20, 24.8, -501], [20, 27.8, -501], [20, 30.6, -536], [-12, 33, -536], [-12, 35, -505.5], [0, 35.6, -505.5], [0, 36.4, -518]], runt: 4.5,
    krokar: [1, 2, 3, 4, 5, 6, 7, 9],
    hinder: [
      { ben: 0, m: 12.6, sida: 0, typ: 'kruka' }, { ben: 1, m: 9, sida: -0.8, typ: 'kruka' },
      { ben: 2, m: 9, sida: 1.3, typ: 'pelare' }, { ben: 2, m: 19, sida: -1.3, typ: 'pelare' }, { ben: 2, m: 29, sida: 1.3, typ: 'pelare' },
      { ben: 3, m: 11, sida: 0, typ: 'lucka' }, { ben: 3, m: 26, sida: 0, typ: 'lucka' },
      { ben: 5, m: 7, sida: -1.3, typ: 'pelare' }, { ben: 5, m: 15.5, sida: 0, typ: 'lucka' }, { ben: 5, m: 24.5, sida: 1.3, typ: 'pelare' },
      { ben: 6, m: 21, sida: 0.6, typ: 'kruka' }, { ben: 7, m: 6, sida: -0.4, typ: 'kruka' }, { ben: 7, m: 17, sida: -1.3, typ: 'pelare' },
      { ben: 8, m: 9, sida: 0, typ: 'lucka' },
    ],
    trangt: [[4, 5, 27], [6, 3, 16]],
    // Den lutar framåt hela vägen upp. Annars byter framåt och bakåt plats, och hundarna med dem.
    upp: [[0, 38.6, -522.4], [0, 42, -523.3], [0, 47.5, -523.6], [0, 54.2, -525], [-5.6, 57.6, -529.5], [-3, 56, -538.5], [6.4, 53, -538], [9.2, 49.4, -526], [4.6, 46.8, -515.6], [0.6, 45.2, -514.8], [0, PYRAMID.tak + 0.3, -520]],
    vila: [-6.8, -517.6, Math.PI - 0.5],
    av: [[-2.3, PYRAMID.tak, -523.6], [2.3, PYRAMID.tak, -523.6]], tak: PYRAMID.tak,
  },
  maskin: { x: TAK.staty[0], y: PYRAMID.tak, z: TAK.staty[1], fram: [[-1.7, PYRAMID.tak, TAK.staty[1] + 5.1], [1.7, PYRAMID.tak, TAK.staty[1] + 5.1]] },
  hinder: [{ x: 1.6, y: 0, z: -327.6, r: 0.42, h: 0.95 }, { x: BRUNN.x, y: 0, z: BRUNN.z, r: BRUNN.r, h: BRUNN.h }, { x: STOLPE[0], y: 0, z: STOLPE[1], r: 0.2, h: 2.2 }, { x: MUR.pelare[0], y: MUR.topp, z: MUR.pelare[1], r: 0.34, h: 2.8 }, { x: MUR.klase[0], y: MUR.topp, z: MUR.klase[1], r: 0.36, h: 0.62 },
    ...PALMER.map(([x, z, h]) => ({ x, y: 0, z, r: 0.3, h })), ...TALT.map(([x, z]) => ({ x, y: 0, z, ...TALTET })), { x: VISARE.x, y: 0, z: VISARE.z, r: 0.95, h: 1.5 }, { x: LYSSNAREN[0], y: -1.7, z: LYSSNAREN[2], r: 0.5, h: 3.6 }, ...TAK.fat.map(([x, z]) => ({ x, y: PYRAMID.tak, z, r: 0.7, h: 1.3 })), { x: TAK.staty[0], y: PYRAMID.tak, z: TAK.staty[1], r: TAK.staty[2], h: 2.6 }, ...FYRFAT.map(([x, z]) => ({ x, y: G, z, r: 0.5, h: 1.5 })),
    ...GRAVKISTOR.map(([x, z]) => ({ x, y: G, z, r: 1.05, h: 3.5 })), { x: GULDHOG.x, y: G, z: GULDHOG.z, r: GULDHOG.r * 0.8, h: GULDHOG.h }, ...GRAVKRUKOR.map(([x, z, r, h]) => ({ x, y: G, z, r, h }))],
};

/** En vägg inne i pyramiden, från golvet och uppåt. */
const vagg = (x0: number, x1: number, z: number, h: number): Block => ({ x: (x0 + x1) / 2, topp: G + h, z, b: x1 - x0, h: h + 0.2, d: 1.2, typ: 'mur' });
/** En vägg tvärs över med en öppning på mitten. */
const tvars = (z: number, h: number, halv: number): Block[] => [vagg(-H, -halv, z, h), vagg(halv, H, z, h)];

const block: Block[] = [
  // Framför soluret, sanden till vänster om dammen, stigen till höger om den, och allt bortom.
  skalmark(14, -10, 0), flak(-H, H, -10, DAMM.z0, 0), flak(-H, DAMM.x0, DAMM.z0, DAMM.z1, 0), flak(DAMM.x1, H, DAMM.z0, DAMM.z1, 0), flak(-H, H, DAMM.z1, -86.5, 0), skalmark(-86.5, -96, 0),
  // Ön, som sticker ut en bit i dammen.
  { x: O[0], topp: 0, z: O[1], b: O[2] * 2, h: 3, d: O[2] * 2, typ: 'osynlig', rund: true },
  // Muren med solporten.
  { x: -(H + OKEN.port.b / 2) / 2, topp: 6, z: OKEN.port.z, b: H - OKEN.port.b / 2, h: 6.2, d: 1.2, typ: 'mur' }, { x: (H + OKEN.port.b / 2) / 2, topp: 6, z: OKEN.port.z, b: H - OKEN.port.b / 2, h: 6.2, d: 1.2, typ: 'mur' },
];

/** Grottan: golvet med bäcken tvärs över, berget runt rummen och väggarna med öppningarna. */
const { rum: RUM, portar: PORTAR, galler: GALLER, bro: BRO } = GROTTA, BERG = 10;
block.push(
  flak(-H, H, -96, BRO.z0, 0), flak(-H, H, BRO.z1, -177.4, 0), skalmark(-177.4, -185.4, 0), flak(-H, H, -185.4, -240, 0), skalmark(-240, -251, 0),
  ...RUM.flatMap(([z0, z1, x0, x1]) => [flak(-H - 1, x0, z0, z1, BERG, BERG + 0.2), flak(x1, H + 1, z0, z1, BERG, BERG + 0.2)]),
  ...PORTAR.flatMap(({ z, d, x, b }): Block[] => [[-H - 1, x - b / 2], [x + b / 2, H + 1]].map(([a, c]) => ({ x: (a + c) / 2, topp: BERG, z, b: c - a, h: BERG + 0.2, d, typ: 'mur' }))),
  // Gallret, och väggarna i var sin ände av gången bakom det. I dem är det ett hål som bara den lilla kommer igenom.
  flak(GALLER.x - 0.2, GALLER.x + 0.2, GALLER.z0, GALLER.z1, 5, 5.2),
  ...[GALLER.z0, GALLER.z1].flatMap((z): Block[] => {
    const kant = 0.55, [a, c] = [RUM[1][2], GALLER.x + 0.2];
    return [{ x: GALLER.mitt, topp: 5, z, b: kant * 2, h: 5.2, d: 1.2, typ: 'hal' }, ...[[a, GALLER.mitt - kant], [GALLER.mitt + kant, c]].map(([p, q]): Block => ({ x: (p + q) / 2, topp: 5, z, b: q - p, h: 5.2, d: 1.2, typ: 'osynlig' }))];
  }),
);

/** Marken runt sjön: skivor med ett hål i mitten, och en grund botten under alltihop. */
const strand: Block[] = Array.from({ length: 14 }, (_, k) => {
  const z0 = SJO.z + SJO.rz - (k / 14) * 2 * SJO.rz, z1 = z0 - (2 * SJO.rz) / 14, halv = SJO.rx * Math.sqrt(1 - ((z0 + z1) / 2 - SJO.z) ** 2 / SJO.rz ** 2);
  return [flak(-H, SJO.x - halv, z0, z1, 0), flak(SJO.x + halv, H, z0, z1, 0)];
}).flat();
/** Sanden mot muren, i smala remsor som blir lägre åt vänster. */
const driva: Block[] = [[DRIVA.x0, DRIVA.x1, 1] as const, ...Array.from({ length: 8 }, (_, k) => { const b = (DRIVA.x0 - DRIVA.kant) / 8, x = DRIVA.x0 - k * b; return [x - b, x, (1 + Math.cos(((k + 0.5) / 8) * Math.PI)) / 2] as const; })].flatMap(([x0, x1, del]) => [
  { ...flak(x0, x1, DRIVA.fot, DRIVA.kron, 0, DRIVA.topp * del + 1), slutt: DRIVA.topp * del },
  // Krönet, som ligger bakom muren tills den har rasat.
  ...(DRIVA.topp * del > RAMUR.kvar ? [flak(x0, x1, DRIVA.kron, DRIVA.kron - 0.8, DRIVA.topp * del)] : []),
]);
block.push(
  flak(-H, H, -251, SJO.z + SJO.rz, 0), flak(SJO.x - SJO.rx - 1, SJO.x + SJO.rx + 1, SJO.z + SJO.rz, SJO.z - SJO.rz, -SJO.djup, 2), ...strand, flak(-H, H, SJO.z - SJO.rz, AVSATS.z, 0),
  // Muren: lägre längst till vänster, och ett hål där bollen ska igenom. Det som rasar när bollen kommer har sina kroppar i `bollen.ts`.
  ...([[-H, RAMUR.rasar, RAMUR.lag], [RAMUR.rasar, RAMUR.hal[0], RAMUR.kvar], [RAMUR.hal[1], H, RAMUR.topp]] as const).map(([x0, x1, topp]) => ({ ...flak(x0, x1, RAMUR.z + RAMUR.d / 2, RAMUR.z - RAMUR.d / 2, topp, topp + 0.2), typ: 'mur' as const })),
  ...driva,
  // Vattenledningen.
  flak(MUR.x, H, MUR.hylla.z0, MUR.hylla.z1, MUR.hylla.topp, MUR.hylla.topp + 0.2), flak(MUR.x, H, MUR.z0, MUR.z1, MUR.topp, MUR.topp + 0.2),
  // Locket till ormens korg, lutat mot pyramidens fot.
  { x: 9.4, topp: 8.4, z: -383.35, b: 8.2, h: 8.4, d: 1.3, typ: 'osynlig' },
  // Pyramiden: golvet från trappans hylla till kammaren, och väggarna tvärs över.
  flak(-H, H, AVSATS.z, -394, G), skalmark(-394, -403, G), flak(-H, H, -403, -463, G), skalmark(-463, -472, G), flak(-H, H, -472, PYRAMID.kammare, G),
  ...[-1, 1].map((s): Block => ({ x: s * STATYER.x, topp: G + STATYER.h, z: STATYER.z, b: STATYER.b, h: STATYER.h + 0.2, d: STATYER.d, typ: 'osynlig' })),
  ...tvars(PYRAMID.port, 12, PYRAMID.portb / 2), ...tvars(PYRAMID.dorr, 12, 2.5), vagg(-H, 1.6, PYRAMID.bildvagg, 9), ...tvars(PYRAMID.glas - 1.9, 21, 4.5), vagg(-H, H, PYRAMID.kammare, 12),
  // Taket på toppen, med en låg kant runt om.
  flak(-H, H, TAK.z0, -513, PYRAMID.tak, 3), skalmark(-513, -533, PYRAMID.tak, H), flak(-H, H, -533, TAK.z1, PYRAMID.tak, 3),
  ...[TAK.z0 + 0.4, TAK.z1 - 0.4].map((z): Block => ({ x: 0, topp: PYRAMID.tak + 6, z, b: BREDD, h: 7, d: 0.8, typ: 'osynlig' })),
  ...[-H - 0.4, H + 0.4].map((x): Block => ({ x, topp: PYRAMID.tak + 6, z: (TAK.z0 + TAK.z1) / 2, b: 0.8, h: 7, d: TAK.z0 - TAK.z1, typ: 'osynlig' })),
);

// ---------- Godis: 85 ben som alla syns på håll ----------
const flygvag = new Mattvag(OKEN.matta);
/** På mattans väg: benet, meter in på det och hur långt åt höger. Det visar vägen förbi pelarna. */
const paVagen = (...q: [ben: number, m: number, sida: number][]): Godis[] => q.map(([ben, m, sida]) => { const { p, vinkel } = flygvag.vid(flygvag.ben[ben] + m); return vid(4, p[0] - Math.cos(vinkel) * sida, p[1] + 0.9, p[2] + Math.sin(vinkel) * sida); });
/** I varvet utanför pyramiden, räknat från 0 vid schaktet till 1 på taket. */
const iLuften = (...f: number[]): Godis[] => f.map((q) => { const { p } = flygvag.vid(flygvag.upp + (flygvag.langd - flygvag.upp) * q); return vid(4, p[0], p[1] + 0.9, p[2]); });
/** Uppför ormens kropp, från svansen till huvudet. */
const paOrmen = (...f: number[]): Godis[] => f.map((q) => { const [x, y, z] = kurva(ORMVAG, q); return vid(2, x, y + 0.7, z); });
/** På en avsats i timglaset, eller i den storas halva. */
const iGlaset = (n: number, x?: number): Godis => { const { z, y, r, vaningar } = OKEN.glas, t = vaningar[n]; return vid(3, x ?? -Math.sqrt(r * r - (t - y) ** 2) + 1.3, t + 0.8, z); };
const godis: Godis[] = [
  // Soluret
  vid(0, -1.6, 0.7, 1.4), vid(0, 1.8, 0.7, 0.6), vid(0, O[0], 0.7, O[1] + 1.1), ...RAD.map(({ z }) => vid(0, OKEN.solur.vag.x, 0.7, z)),
  vid(0, 0.6, 0.7, -40.4), ...[-1, 1].flatMap((s) => [-63, -77].map((z) => vid(0, s * 3.4, 0.7, z))),
  vid(0, 12.4, 0.7, -5), vid(0, -12.4, 0.7, -47.6), vid(0, 12.4, 0.7, -48),
  // Grottan. Några ligger i kanten av ljuset, så att man får välja om man hinner.
  vid(1, -3.2, 0.7, inn(2.6)), vid(1, 3.4, 0.7, inn(6.6)), vid(1, 6.8, 0.7, inn(22.6)), vid(1, GALLER.mitt, 0.7, inn(26.6)), vid(1, 1.6, 0.7, inn(31)), vid(1, BRO.x, 0.8, inn(38)),
  vid(1, -11, 0.7, inn(42.4)), vid(1, 5.8, 0.7, inn(50)), vid(1, -5.6, 0.7, inn(57)), vid(1, 5.6, 0.7, inn(61.8)), vid(1, 2.6, 0.7, inn(74.6)),
  // Oasen
  vid(2, 0, 0.7, -248.4), vid(2, SJO.x, 0.45, -266.6), vid(2, -8.9, 1.9, -268), vid(2, 8.4, 1.9, -265.4),
  // Högt uppe i palmen, på hyllan, ett på varje sadel i karavanen (y säger vilken) och längs muren. Dit når man bara från en kamel.
  vid(2, 7.9, 5.15, -253.4), vid(2, 7.45, 5.15, -252.7), vid(2, 7.35, 5.15, -253.5), vid(2, 12.2, MUR.hylla.topp + 0.7, -290.2), vid(2, 12.6, MUR.hylla.topp + 0.7, -291.8),
  ...[0, 1, 2, 3].map((n) => vid(2, BRUNN.x, n, BRUNN.z, { egen: true })), ...[-303.4, -307.4, -311.4].map((z, n) => vid(2, 12.3 - (n % 2) * 0.3, MUR.topp + 0.7, z)),
  // Uppför dynen, och bakom muren när den har gått sönder.
  vid(2, 7.3, 2.3, -330.2), vid(2, 13, 2.8, -331.8), vid(2, 10.2, 0.7, -340.4), vid(2, ...((p) => [p[0], 0.7, p[1]] as [number, number, number])(OKEN.oas.hagring.at(-1)!)),
  ...LOS.pelare.map(([x, z]) => vid(2, x, LOS.topp + 0.7, z)), ...paOrmen(0.4, 0.76), vid(2, 3.4, G + 0.7, -388.6),
  // Tre av kamelerna i den heta sanden har ett på sadeln (y säger vilken).
  ...[1, 7, 3].map((n) => vid(2, 0, n, -210 - n, { egen: true })), vid(2, 11.8, 0.7, -368),
  // Pyramiden
  vid(3, 0.4, G + 0.7, -396.6), vid(3, -2.2, G + 0.7, -406), vid(3, 0, G + 0.7, -411), vid(3, 0, G + 0.7, -428.6),
  vid(3, -10.6, G + 0.7, -437), vid(3, 9.4, G + 0.7, -443),
  iGlaset(0), iGlaset(1, 7), iGlaset(2), iGlaset(3, 7), iGlaset(4), vid(3, -9.6, G + 0.7, -455.6),
  vid(3, -12.4, G + 0.7, -408), vid(3, 12.4, G + 0.7, -427), vid(3, 12.4, G + 0.7, -455),
  // Mattan
  vid(4, 2.6, G + 0.7, -469.6), vid(4, -4.4, G + 0.7, -474.4),
  ...paVagen([1, 4, 0], [2, 9, -1.1], [2, 19, 1.1], [3, 18.5, 0], [5, 7, 1.1], [5, 24.5, -1.1], [8, 14, 0], [10, 4, 0]),
  ...iLuften(0.46, 0.74),
  vid(4, -12.4, G + 0.7, -484.6), vid(4, 12.4, G + 0.7, -466), vid(4, -12, PYRAMID.tak + 0.7, -532.6),
];

const o = iOknen;
/** Bredvid den vita kamelen. Har någon av dem gått förbi den till fots går båda vidare på egna tassar, förbi den sista linan. */
const pavita = (v: Varld, i: 0 | 1): Mal => {
  const { kropp, d } = o(v).oasritt, [x, z] = o(v).oasritt.uppstig(i), forbi = v.hundar.some((h) => !h.ombord && h.z < kropp.z - 5);
  return forbi ? { x: i ? 5 : 3.4, z: d.linor.at(-1)!.z - 7, nara: 0.8 } : { x, z, nara: 0.5, gor: 'skall' };
};
const sadeln = (v: Varld, i: 0 | 1): Mal => { const [x, z] = o(v).kameler.uppstig(i); return { x, z, nara: 0.5, gor: 'skall' }; };
/** Är alla ben tagna som man når från kamelen vid z? */
const benen = (v: Varld, z: number) => godis.every((g, n) => g.egen || g.y < 3.5 || Math.abs(g.z - z) > 3 || v.godis.has(n));
/** Den som har kommit upp på hyllan tar benen där. */
function paHyllan(v: Varld, i: 0 | 1): Mal | null {
  const h = v.hundar[i], g = godis.find((q, n) => !v.godis.has(n) && q.y > MUR.hylla.topp && q.z < MUR.hylla.z0 && q.z > MUR.hylla.z1 && !q.egen);
  return h.y > MUR.hylla.topp - 0.4 && h.x > MUR.x - 0.6 && g ? { x: g.x, z: g.z, nara: 0.3 } : null;
}
/** Över den lösa sanden, mot nästa ställe som bär. */
function iSanden(v: Varld, i: 0 | 1): Mal {
  const q = o(v).los, h = v.hundar[i], n = q.plats[i];
  if (h.z > LOS.z0 + 1.6) return { x: LOS.pelare[0][0] + (i ? 2 : 0.6), z: LOS.z0 + 1, nara: 0.5 };
  const t = q.dit(Math.min(q.sista, n + 1), h);
  return { x: t.x, z: t.z, nara: 0.5 };
}
const uppfor = (v: Varld, i: 0 | 1): Mal => (v.hundar[i].y > AVSATS.topp - 0.5 ? { x: i ? 1.4 : -1.4, z: AVSATS.z - 3 } : { x: ORMVAG[0][0], z: ORMVAG[0][2] - 0.4, nara: 0.2 });
function tillDynen(v: Varld, i: 0 | 1, sida: number): Mal | null {
  const q = o(v).dyn, h = v.hundar[i], { x, z, r } = q.d;
  if (q.klar) return { x: x - 0.7, z: z + sida * 0.7, nara: 0.4 };
  if (!q.pekar) return null;
  // Runt dammens hörn först.
  if (h.x < DAMM.x1 + 0.6 && h.z > DAMM.z1 - 0.7) return { x: Math.min(h.x, DAMM.x0 - 1), z: DAMM.z1 - 1.5, nara: 0.3 };
  // Till kanten rakt bakom, och sedan fram i ett svep till skuggans spets, bredvid dynen.
  const mal = { x: x - (sida < 0 ? r + 0.3 : r + 0.55), z: z + (sida < 0 ? 0.45 : -0.6) };
  if (h.z < SAND.h1 && Math.abs(h.x - mal.x) > 0.6) return { x: mal.x, z: SAND.h1 - 0.9, nara: 0.4 };
  return { ...mal, nara: 0.35, gor: q.tag[i] < q.d.tag ? 'skall' : undefined };
}
const vidKistan = (v: Varld, sida: number): Mal => (o(v).mumie.oppen ? { x: OKEN.mumie.kista[0] + sida * 0.7, z: OKEN.mumie.kista[1] + 1.6, nara: 0.4 } : { x: OKEN.mumie.marke[0] + sida * 0.8, z: OKEN.mumie.marke[1] + 1 });
const utanfor = (n: 0 | 1): Mal => ({ x: OKEN.glas.in[n][0], z: OKEN.glas.in[n][2], nara: 0.4, gor: 'skall' });
const tofsen = (n: 0 | 1): Mal => ({ x: OKEN.matta.tofsar[n][0], z: OKEN.matta.tofsar[n][1], nara: 0.4 });
/** Den som redan har kommit nästan över den heta sanden vid soluret går framåt och ut, inte hela vägen tillbaka till visaren. */
const nastanOver = (h: { x: number; z: number }) => (h.x > DAMM.x1 - 1 && h.z < -29 ? { x: h.x, z: SAND.h1 - 1.4 } : null);
const moment: Moment[] = [
  {
    id: 'visaren', scen: 0, x: VISARE.x, z: VISARE.z, nara: 16, klar: (v) => o(v).solur.framme || over(v, SAND.h1),
    // Den lilla går i skuggan, nästan längst ut.
    skall: (v, i) => {
      const [ax, az, bx, bz] = o(v).sol.skuggan(OBELISK), f = 0.93, h = v.hundar[i];
      const ut = nastanOver(h);
      if (ut) return ut;
      // Står den på vännens sida av dammen går den runt hörnet först.
      if (h.x > DAMM.x1 - 1 && h.z < DAMM.z0 + 0.6) return { x: DAMM.x1 + 0.9, z: DAMM.z0 + 1.6, nara: 0.4 };
      return { x: ax + (bx - ax) * f, z: az + (bz - az) * f, nara: 0.35 };
    },
    klibb: (v, i) => { const [x, z] = o(v).solur.spets(0.4); return nastanOver(v.hundar[i]) ?? { x, z, nara: 0.5, gor: 'hall' }; },
  },
  {
    id: 'timmarna', scen: 0, x: O[0], z: O[1], nara: 26, direkt: true, klar: (v) => o(v).solur.forbi,
    // Bakom dammen kommer den lilla ingen vart om vännen är kvar långt före: så långt ifrån varandra får de inte gå.
    fel: (v, i) => { const h = v.hundar[i], van = v.hundar[i ? 0 : 1]; return i === v.med('skall') && h.z < DAMM.z1 + 0.5 && h.x > DAMM.x0 - 0.5 && van.z > SAND.h1 && Math.hypot(van.x - h.x, van.z - h.z) > 22; },
    // Den lilla skäller när vännen står svalt och väntar på nästa skugga. Är vännen över går den själv vidare.
    skall: (v) => {
      const q = o(v).solur, van = v.hundar[v.med('klibb')], h = v.hundar[v.med('skall')];
      // Kommer den bakifrån går den runt dammens hörn först.
      if (van.z >= SAND.h1 && h.z < DAMM.z1 + 0.5 && h.x > DAMM.x0 - 0.5) return h.z > DAMM.z1 - 0.9 ? { x: h.x, z: DAMM.z1 - 1.4, nara: 0.2 } : { x: DAMM.x0 - 1.1, z: DAMM.z1 - 1.4, nara: 0.4 };
      return van.z < SAND.h1 ? { x: O[0] - 1, z: SAND.v1 - 1.6 } : { x: O[0], z: O[1], nara: 0.9, gor: q.redo > 0.6 ? 'skall' : undefined };
    },
    klibb: (v, i) => {
      const q = o(v).solur, h = v.hundar[i], n = q.nr(h), nu = RAD[n], nasta = RAD[n + 1], x = OKEN.solur.vag.x;
      if (h.z < SAND.h1 - 0.8) return null;
      if (!nasta) return { x, z: SAND.h1 - 1.4 };
      if (o(v).sol.svalt(x, nasta.z) === nasta.id) return { x, z: nasta.z - 0.1, nara: 0.25 };
      return { x, z: nu ? nu.z - 0.35 : SAND.h0 + 0.5, nara: 0.25 };
    },
  },
  // Skuggan som den stora just gick i pekar rakt på en liten dyn. Bakifrån är den nära nog att nå.
  { id: 'dynen', scen: 0, x: OKEN.dyn.x, z: OKEN.dyn.z - 2.2, extra: true, direkt: true, klar: (v) => v.ben.has(0), skall: (v, i) => tillDynen(v, i, -0.75), klibb: (v, i) => tillDynen(v, i, 0.75) },
  {
    id: 'solporten', scen: 0, z: -46.6, klar: (v) => o(v).port.oppen > 0,
    // Den lilla skäller upp sin halva tre hack, och det sista när vännens halva är på väg in.
    skall: (v) => { const q = o(v).port; return { x: OKEN.port.snacka[0] + 0.3, z: OKEN.port.snacka[1] + 1.7, nara: 0.6, gor: q.hack < INST.oken.mane.hack - 1 || q.gul > 0.6 ? 'skall' : undefined }; },
    klibb: (v) => { const q = o(v).port; return { x: OKEN.port.rep[0] - 0.2, z: OKEN.port.rep[1] + 0.35, nara: 0.4, gor: q.hack >= 2 || q.haller ? 'hall' : undefined }; },
  },
  {
    // De ger varandra saft, springer ihop och ger varandra mer mitt på fältet.
    id: 'saften', scen: 0, z: -66, direkt: true, nara: 26, klar: (v) => o(v).saft.over,
    skall: (v, i) => o(v).saft.dit(i), klibb: (v, i) => o(v).saft.dit(i), fel: (v, i) => o(v).saft.fel(i),
  },
  {
    // Den stora tar facklan. Den lilla kan nosa på den, men den är för tung.
    id: 'facklan', scen: 1, x: GROTTA.fat[0][0], z: GROTTA.fat[0][1], klar: (v) => o(v).grotta.tagen,
    skall: () => ({ x: -1.4, z: inn(-2.6), nara: 0.6 }), klibb: () => ({ x: GROTTA.fat[0][0] - 1.1, z: GROTTA.fat[0][1] + 0.7, nara: 0.4, gor: 'skall' }),
  },
  ...(['hogen', 'gallret', 'fladdermossen', 'dagsljuset'] as const).map((id, n): Moment => ({
    id, scen: 1, z: [GROTTA.hogar[0].z, GALLER.z0, GROTTA.svarmar[0][1], GROTTA.hogar[1].z][n], direkt: true, nara: 26, klar: (v) => o(v).grotta.over || (n < 3 && o(v).grotta.del > n),
    skall: (v) => o(v).grotta.lilla(), klibb: (v) => o(v).grotta.stora(), fel: (v, i) => o(v).grotta.bortkommen(i),
  })),
  // Genom den heta sanden på kamelernas ryggar.
  { id: 'kamelryggar', scen: 2, z: OKEN.ryggar.z, nara: 18, direkt: true, klar: (v) => o(v).ryggar.klar, skall: (v, i) => o(v).ryggar.mal(i), klibb: (v, i) => o(v).ryggar.mal(i) },
  {
    // Den lilla upp på ryggen, och den stora håller fram dadlarna. Resten sköts av `Vilkamelerna`.
    id: 'dadelkamelen', scen: 2, x: 9.4, z: -253, extra: true, klar: (v) => benen(v, -253),
    skall: () => ({ x: OKEN.vila.dadel.x, z: -251.6, nara: 0.5 }), klibb: () => ({ x: OKEN.vila.dadel.korg[0] - 0.8, z: OKEN.vila.dadel.korg[1] + 0.3, nara: 0.4 }),
  },
  { id: 'loppet', scen: 2, x: -3.7, z: -257.5, extra: true, klar: (v) => o(v).kameler.antal > 0, skall: sadeln, klibb: sadeln },
  {
    id: 'hyllkamelen', scen: 2, x: 8.2, z: -290.4, extra: true, klar: (v) => benen(v, -291),
    skall: (v, i) => paHyllan(v, i) ?? { x: 8.8, z: -287.6, nara: 0.5 }, klibb: (v, i) => paHyllan(v, i) ?? { x: 7.4, z: -291, nara: 0.5 },
  },
  { id: 'karavanen', scen: 2, x: STOLPE[0], z: STOLPE[1], extra: true, klar: (v) => v.ben.has(1), skall: () => ({ x: STOLPE[0] - 1.8, z: STOLPE[1] + 1.8, nara: 0.6 }), klibb: () => ({ x: STOLPE[0] + 0.6, z: STOLPE[1] + 1.4, nara: 0.6 }) },
  {
    // Båda upp på den vita kamelen. Vid linorna skäller den lilla och den stora rycker i tygeln, på en gång. Den som hellre går kan gå.
    id: 'oasritten', scen: 2, x: -1.4, z: -249, klar: (v) => o(v).oasritt.over, skall: pavita, klibb: pavita,
  },
  {
    // Den lilla är jättestark en kort stund, och den stora håller emot medan hon hämtar mer kraft.
    id: 'skaraben', scen: 2, x: 10.2, z: -326, direkt: true, klar: (v) => over(v, RAMUR.z - RAMUR.d / 2), skall: (v, i) => o(v).boll.dit(i), klibb: (v, i) => o(v).boll.dit(i),
  },
  {
    // Den lilla springer över först, och den stora går ut dit hon sjunker lagom nära nästa pelare.
    id: 'lossanden', scen: 2, z: LOS.z0 + 2.8, direkt: true, klar: (v) => o(v).los.over || over(v, LOS.z1), skall: (v, i) => iSanden(v, i), klibb: (v, i) => iSanden(v, i),
    fel: (v, i) => o(v).los.kvar(i),
  },
  {
    id: 'visan', scen: 2, z: -367.6, klar: (v) => o(v).orm.vers >= OKEN.orm.verser.length,
    skall: () => ({ x: OKEN.orm.liten[0], z: OKEN.orm.liten[1], nara: 0.4 }), klibb: () => ({ x: OKEN.orm.stor[0], z: OKEN.orm.stor[1], nara: 0.4 }),
  },
  // Den som redan står uppe på hyllan är långt från svansen. Datorns hund ska komma efter ändå, uppför ormen.
  { id: 'trappan', scen: 2, x: ORMVAG[0][0], z: ORMVAG[0][2], nara: 30, direkt: true, klar: (v) => v.hundar.every((h) => h.z < AVSATS.z && h.y > AVSATS.topp - 0.5), skall: uppfor, klibb: uppfor },
  // Stenhundarna framför porten härmar dem: båda ska hoppa på en gång.
  { id: 'vakterna', scen: 2, z: VAKTPLATTOR[0][1], nara: 16, direkt: true, klar: (v) => o(v).vakt.oppen > INST.oken.vakt.ner, skall: () => ({ x: VAKTPLATTOR[0][0], z: VAKTPLATTOR[0][1], nara: 0.3 }), klibb: () => ({ x: VAKTPLATTOR[1][0], z: VAKTPLATTOR[1][1], nara: 0.3 }) },
  {
    id: 'salen', scen: 3, z: -414.6, klar: (v) => o(v).ping.klar && o(v).ping.tid > INST.oken.ping.smalter,
    skall: () => ({ x: OKEN.sal.platser[0][0], z: OKEN.sal.platser[0][1], nara: 0.4 }), klibb: () => ({ x: OKEN.sal.platser[1][0], z: OKEN.sal.platser[1][1], nara: 0.4 }),
  },
  { id: 'bilden', scen: 3, x: OKEN.mumie.marke[0], z: OKEN.mumie.marke[1], extra: true, klar: (v) => v.ben.has(2), skall: (v) => vidKistan(v, -1), klibb: (v) => vidKistan(v, 1) },
  { id: 'timglaset', scen: 3, z: -453, klar: (v) => o(v).glas.klart, skall: () => utanfor(0), klibb: () => utanfor(1) },
  { id: 'mattan', scen: 4, z: -476, klar: (v) => o(v).matta.framme, skall: () => tofsen(0), klibb: () => tofsen(1) },
  ...fynd('fyndet', 4, TAK.staty[1] + 0.8),
];

export const oken = tomBana({
  id: 'oken', miljo: 'oken', nr: 'Kapitel 8', namn: 'Öknen', nasta: { nr: 'Kapitel 9', namn: 'Dinosauriedjungeln' }, vissling: 5,
  start: [0, 0, 5], bredd: BREDD, zMin: TAK.z1, zMax: 12,
  scener: ['Soluret', 'Grottan', 'Oasen', 'Pyramiden', 'Mattan'],
  block, godis, ben: [{ x: 12.7, y: 0.9, z: -33.05 }, { x: MUR.pelare[0], y: MUR.topp + 3.32, z: MUR.pelare[1] }, { x: OKEN.mumie.kista[0], y: G + 0.9, z: OKEN.mumie.kista[1] + 1.3 }], skalar: [{ x: -6.4, y: 0, z: 1.5, scen: 0 }, { x: -2.8, y: 0, z: -89.5, scen: 1 }, { x: -2.8, y: 0, z: -181.2, scen: 2 }, { x: 2.8, y: 0, z: -244.5, scen: 2 }, { x: -2.8, y: G, z: -398.5, scen: 3 }, { x: -2.8, y: G, z: -468.4, scen: 4 }, { x: 2.8, y: PYRAMID.tak, z: -518.4, scen: 4 }],
  sak: { x: TAK.staty[0], y: PYRAMID.tak + 2.2, z: TAK.staty[1] + 0.8, typ: 'solglasogon' },
  moment,
  egna: oknen(OKEN, [{ id: 'solporten', z: OKEN.port.z }, { id: 'grottan', z: inn(77) }, { id: 'kamelryggar', z: GLODEN.z1 }, { id: 'ormen', z: -376 }, { id: 'vakterna', z: PYRAMID.port }, { id: 'solsalen', z: PYRAMID.dorr }, { id: 'timglaset', z: PYRAMID.glas }, { id: 'mattan', z: -480 }]),
});
