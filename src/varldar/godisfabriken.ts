import { tomBana, type Block, type Godis, type Mal, type Moment } from '../regler/bana';
import type { Popcorndata } from '../regler/popcornet';
import { rannorna, type Kandata } from '../regler/chokladkanan';
import { handtaget } from '../regler/sockret';
import { fabrik, fabriken, type Fabriksdata, type Passage, type Pryl } from '../regler/fabriken';
import type { Frukt } from '../regler/frukter';
import { MUR, STALLEN, type Kraftdata } from '../regler/godiskrafter';
import { INST } from '../installningar';
import type { Varld } from '../regler/varld';
import { BREDD, fynd, mark, over, rad, vid, type H } from './delar';

/**
 * Kapitel 5: Godisfabriken. Hundarna är på olika platser och hjälper varandra på avstånd.
 * Den stora håller i spakar och den lilla skäller i trattar: banden, kontrollrummen, degrummet, degmaskinen och till sist chokladkanan.
 * Under golvet ligger skumgodis som studsar upp den som trillar. Allt som är fabrikens eget ligger i `src/regler/fabriken.ts`.
 */
/** Våningen i kontrollrummen, och våningen där den lilla åker band i början. */
const V = 3, U = 2.6;
/** Hyllan vid popcornkitteln. */
const P = 2.8;
/** En ö mitt i skumgodiset. */
const o = (x: number, z0: number, z1: number, topp = 0, b = 6): Block => ({ x, topp, z: (z0 + z1) / 2, b, h: topp + 3, d: z0 - z1, typ: 'mark' });
/** Degmaskinen, lastporten och kassen som hänger utanför. */
const M = { x: 0, z: -399 } as const, PORT = -625, KASSE = { x: 0, z: PORT - 9 };
/** Floden av sockerklibb, där rutschkanan slutar. */
const FLOD = { fran: -217, till: -224.4, b: BREDD };
/** Bandet som är för fort för den som inte har ätit socker, och bron av rån som rasar. */
const RUS = { fran: -235, till: -249 }, BRO = { fran: -255, till: -275 };
/** Golvet slutar här, och nästa tar vid där: mellan dem ligger banden, gapet, floderna och degen. */
const GOLV: Block[] = [
  mark(12, -14), mark(-25, -40), mark(-40, -45, P), mark(-45, -59), o(6, -69, -74, U), o(-6, -68, -73), o(6, -84, -89, U), mark(-89, -101),
  mark(-101, -119, V), o(-1, -126, -132, V / 2), mark(-140, -192), mark(-192, -203, V),
  mark(-215, FLOD.fran), mark(FLOD.till, RUS.fran), mark(RUS.till, BRO.fran), mark(BRO.till, -296), mark(-328, -338), mark(-350, -358),
  mark(-367, -408), mark(-408, -436), mark(-609, PORT), mark(PORT, PORT - 15),
];
/** Räcken tvärs över banan, med en glugg i mitten. */
const racke = (z: number, glugg: number): Block[] => [-1, 1].map((sida) => ({ x: (sida * (BREDD / 2 + glugg)) / 2, topp: 5, z, b: BREDD / 2 - glugg, h: 5.5, d: 1, typ: 'mur' }));

/** Popcornkitteln: den stora trampar på bälgen, den lilla skäller upp locket på röret, och popcornen blir en kulle upp till hyllan. */
const popcorn: Popcorndata = {
  balg: { x: -7.8, z: -35.2, r: 1.2 }, kittel: { x: -3, z: -37, r: 1.9, h: 2.8 }, lock: { x: 1.6, z: -36.4, r: 0.9 }, tratt: { x: 8.8, z: -42, r: 1.1 },
  hylla: { fran: -40, till: -45, topp: P }, ranna: { x: 7.1, z: -42 }, kulle: { x: 6.2, z: -40.1, r: 4.2 }, trappa: { b: 7, till: -49.5 },
};

/** De tre murarna där hundarna behöver krafterna i godiset. */
const krafter: Kraftdata = {
  byte: { z: -169, b: 2, hal: { x: 5.4, b: 1.5 }, vag: { x: -5.6, z: -166, r: 1.25 }, spak: [2.9, -172.4] },
  pump: { z: -282.6, b: 2, kuddar: [{ x: -2.7, z: -279.6 }, { x: 2.7, z: -279.6 }], r: 1.15 },
  kast: { z: -423.6, b: 2, brada: { hog: -3.4, lag: 1.7, z: -419.6 }, hink: { x: 5, z: -421.9, upp: 3, ner: 0.1, ut: [4.2, -419.9] } },
};
/** Muren vid en grind, och för den första hålet som bara den lilla får plats i. */
const muren = ({ z, b }: { z: number; b: number }, hal?: { x: number; b: number }): Block[] => {
  const bit = (x0: number, x1: number, typ: 'mur' | 'hal' = 'mur'): Block => ({ x: (x0 + x1) / 2, topp: MUR.topp, z, b: x1 - x0, h: MUR.topp + 0.5, d: MUR.d, typ });
  return [bit(-BREDD / 2, -b), ...(hal ? [bit(b, hal.x - hal.b / 2), bit(hal.x - hal.b / 2, hal.x + hal.b / 2, 'hal'), bit(hal.x + hal.b / 2, BREDD / 2)] : [bit(b, BREDD / 2)])];
};
/** Godiset med krafterna i, i samma ordning som `GODISNR`. */
const kraftgodis: Frukt[] = [
  { x: -4.6, z: -161.8, sort: 'jattekola', vem: 'liten' }, { x: 4.8, z: -161.8, sort: 'krympkola', vem: 'stor' },
  { x: -4.6, z: -277.3, sort: 'tuggummi', vem: 'liten' }, { x: 4.6, z: -277.3, sort: 'tuggummi', vem: 'stor' },
  { x: -6.6, z: -417, sort: 'tuggummi', vem: 'liten' }, { x: 6, z: -417.2, sort: 'krympkola', vem: 'stor' },
];

/** Lyktor längs kanterna och prylar i hörnen. Vid flera av dem ligger ett ben, alltid framför eller bredvid så att det syns. */
const pryl = (sort: Pryl['sort'], x: number, y: number, z: number, r: number, h: number, nr = 0, vrid = 0): Pryl => ({ sort, x, y, z, r, h, nr, vrid });
/** Ett geléberg med en liten klump bredvid. */
const gelen = (x: number, z: number, nr: number): Pryl[] => [pryl('gele', x, 0, z, 1.1, 1.3, nr), pryl('gele', x + 1.16, 0, z + 0.38, 0.55, 0.58, nr + 2)];
const lyktor = (y: number, ...z: number[]) => z.flatMap((q) => [-1, 1].map((s) => pryl('lykta', s * 13.1, y, q, 0.32, 3.7)));
const prylar: Pryl[] = [
  ...lyktor(0, 1, -12.6, -58, -90.4, -141.4, -216, -234, -250, -285, -295, -329.4, -351.4, -368.4, -407, -429, -612, PORT - 3.6, PORT - 13.4), ...lyktor(V, -102.4, -117.6, -193.4),
  // Banden
  pryl('burk', -10.6, 0, -2.6, 1.2, 2.3, 0), pryl('klubbor', 11.2, 0, -7.6, 0.9, 2.6, 1), pryl('sack', -8.9, 0, -9.4, 1, 1.9, 2, 0.3), ...gelen(9.4, -1.2, 3), pryl('karameller', -11.2, 0, -54.2, 1.1, 1.5, 1), pryl('tunna', -8.2, 0, -51.2, 0.85, 1.7, 0),
  pryl('kexstapel', -10.4, 0, -92.4, 1.1, 1.8, 2), pryl('klubbor', 11.6, 0, -92.2, 0.9, 2.6, 0), ...gelen(-10.8, -98.2, 1),
  // Kontrollrummen
  pryl('sack', -11, V, -108.4, 1, 1.9, 1, 0.4), pryl('burk', -7.6, V, -104, 1.1, 2.1, 2), pryl('tunna', 11.6, V, -109, 0.85, 1.7, 1), pryl('klubbor', -11.2, 0, -146.2, 0.9, 2.6, 2), pryl('kexstapel', -11.6, 0, -153.4, 1.1, 1.5, 4),
  ...gelen(11, -154, 2), pryl('karameller', 11.4, 0, -185.2, 1.1, 1.5, 3), pryl('burk', 10.8, V, -197.4, 1.1, 2.1, 4), pryl('sack', -11.4, V, -200.4, 1, 1.9, 0, 0.3),
  // Degrummet
  pryl('sack', -10.8, 0, -231.8, 1.1, 2, 3, 0.5), pryl('tunna', 11.6, 0, -233.2, 0.85, 1.7, 0), pryl('burk', 11.4, 0, -251, 1.1, 2.1, 0), pryl('kexstapel', 11, 0, -287, 1.1, 2.1, 1), pryl('sack', -9.6, 0, -291.4, 1.1, 2, 0, 0.3), pryl('tunna', 11.2, 0, -293.8, 0.85, 1.7, 0), pryl('klubbor', 9.2, 0, -290.6, 0.9, 2.6, 3),
  ...gelen(-10.8, -332.8, 4), pryl('burk', 9.4, 0, -331.6, 1.1, 2.1, 1), pryl('sack', 8.6, 0, -354.6, 1.1, 2, 2, -0.4), pryl('tunna', -9.6, 0, -352.6, 0.85, 1.7, 0),
  // Degmaskinen och kajen
  pryl('sack', 11.6, 0, -369.6, 1, 1.9, 1, -0.4), pryl('tunna', -11.8, 0, -370, 0.85, 1.7, 0), pryl('burk', 10.8, 0, -402.2, 1.1, 2.1, 3), pryl('karameller', -10.8, 0, -404, 1.1, 1.5, 2),
  pryl('sack', -10.4, 0, -432.6, 1, 1.9, 0, 0.4), pryl('karameller', 11, 0, -414.6, 1.1, 1.5, 0), pryl('tunna', 9.6, 0, PORT + 6.6, 0.85, 1.7, 1), ...gelen(-10.6, PORT + 7.4, 2),
  // Ute på kajen står allt till vänster. Golvet till höger om porten är fritt.
  pryl('lada', -9.6, 0, PORT - 6.6, 1.2, 2.2, 0, 0.3), pryl('tunna', -11.6, 0, PORT - 12.6, 0.85, 1.7, 1), pryl('sack', -9, 0, PORT - 10.2, 1, 1.9, 1, 0.3), pryl('lada', -8.2, 0, PORT - 13.4, 1.2, 1.1, 1, 0.4),
];

/** Chokladkanan: först en lucka i taget, sedan korsar rännorna varandra två gånger och luckorna kommer tätare, och sist en hos var och en på samma gång. */
const kanan: Kandata = {
  hander: [{ ner: [-3.3, 0, -430.8], upp: [-2.6, 16.9, -439.4] }, { ner: [3.3, 0, -430.8], upp: [2.6, 16.9, -439.4] }],
  z: -440.4, langd: 145,
  vag: [[0, 0, 16.8], [8, 0, 16.2], [22, 2.6, 13.9], [38, -2.6, 13.2], [56, 2.6, 11.8], [68, 0, 10], [78, 0, 9.1], [92, -2.8, 7.2], [104, 2, 5.9], [112, 0, 4.9], [122, 0, 4.25], [136, -2.2, 2.95], [145, 0, 2.45]],
  isar: [[0, -2.4], [68, -2.4], [78, 2.5], [112, 2.5], [122, -2.4], [145, -2.4]],
  over: [[0, 0], [48, 0], [69, 0.95], [77, 0.95], [95, 0], [97, 0], [113, -0.9], [121, -0.9], [141, 0], [145, 0]],
  luckor: [{ u: 36, vem: 'klibb' }, { u: 56, vem: 'skall' }, { u: 92, vem: 'klibb' }, { u: 102, vem: 'skall', skall: 2, tratt: -3.5 }, { u: 135, vem: 'klibb' }, { u: 135.5, vem: 'skall' }],
  godis: [[0, 13, -1.25, 0.7], [1, 16, 1.25, 0.7], [0, 27, 1.25, 0.7], [1, 46, -1.25, 0.7], [0, 48, 0, 2.05], [1, 68, 0, 2.05], [0, 84, 1.25, 0.7], [1, 108, -1.25, 0.7], [0, 114, -1.25, 0.7]],
  sjo: { x: 0, y: 1.4, z: -592.6, r: 7.6 }, gradde: { x: 0, z: -613.4, r: 2.3 }, ut: [[-1.8, 0, -617.4], [1.8, 0, -617.4]],
};
const RANNOR = rannorna(kanan);
/** Bommarna på de två banden som går åt var sitt håll. */
const BOM = [-81.6, -76.2];
export const data: Fabriksdata = {
  prylar,
  // Snön på kajen. Den sista ligger runt stolpen där kassen hänger.
  drivor: ([[-12.2, -2.4, 2.6, 0.7], [12.4, -2.2, 2.4, 0.62], [-5.4, -1.9, 1.7, 0.26], [6, -1.8, 1.9, 0.28], [-13.2, -8.8, 2.2, 0.6], [13.3, -7.8, 2, 0.55], [12.2, -14, 2, 0.5], [-8.4, -14.2, 1.9, 0.3], [2.8, KASSE.z - 1.6 - PORT, 1.1, 0.36]] as const).map(([x, z, r, h]) => ({ x, z: PORT + z, r, h })),
  passager: [
    { fran: -14, till: -25, x: 0, b: 4.4, efter: 'band1' }, { fran: -59, till: -69, x: 6, b: 3.4, efter: 'upp1', vem: 'liten' }, { fran: -59, till: -68, x: -6, b: 4, efter: 'ner1', vem: 'stor' },
    { fran: popcorn.hylla.fran, till: popcorn.hylla.fran, x: popcorn.kulle.x, b: 3, efter: 'popcornet', upp: 'popcornet' }, { fran: popcorn.hylla.till, till: popcorn.trappa.till, x: 0, b: popcorn.trappa.b, efter: 'popcornet' },
    // Från det ena bandet till det andra, mitt emellan bommarna.
    { fran: -74, till: -84, x: 6, b: 3.4, efter: 'upp2', vem: 'liten' }, { fran: -73, till: (BOM[0] + BOM[1]) / 2, x: -7.4, b: 2.8, efter: 'ner2', vem: 'stor' }, { fran: (BOM[0] + BOM[1]) / 2, till: -89, x: -4.4, b: 2.8, efter: 'ner2', vem: 'stor' },
    ...STALLEN.map((id, n): Passage => { const { z, b } = [krafter.byte, krafter.pump, krafter.kast][n]; return { fran: z + 0.7, till: z - 0.7, x: 0, b: b * 2, efter: id }; }),
    { fran: -101, till: -101, x: 0, b: 3, efter: 'skopor', upp: 'skopor' }, { fran: -192, till: -192, x: 0, b: 6, efter: 'spritsen', upp: 'spritsen' }, { fran: -203, till: -215, x: 0, b: 6, bara: 'fram' },
    { fran: FLOD.fran, till: FLOD.till, x: 0, b: FLOD.b }, { fran: RUS.fran, till: RUS.till, x: 0, b: 4.4, efter: 'rus' }, { fran: BRO.fran, till: BRO.till, x: 0, b: 4.4, efter: 'ranbron' },
    { fran: -338, till: -350, x: 0, b: 4, efter: 'snodden' }, { fran: -358, till: -367, x: 0, b: 13, efter: 'degen' },
  ],
  delat: { fran: -63, till: -89 },
  reglage: [
    { id: 's-band1', typ: 'spak', x: 4.2, y: 0, z: -11.4, till: 'band1' }, { id: 't-band1', typ: 'tratt', x: -4.2, y: 0, z: -28, till: 'band1' },
    { id: 's-upp1', typ: 'spak', x: -1, y: 0, z: -56.4, till: 'upp1' }, { id: 't-ner1', typ: 'tratt', x: 8.1, y: U, z: -72.4, till: 'ner1' },
    { id: 's-upp2', typ: 'spak', x: -8.1, y: 0, z: -71.4, till: 'upp2' }, { id: 't-ner2', typ: 'tratt', x: 8.1, y: U, z: -87.4, till: 'ner2' },
    { id: 't-skopor', typ: 'tratt', x: 3.6, y: V, z: -103.4, till: 'skopor', tid: INST.fabrik.skopor.tid },
    { id: 's-kran1', typ: 'spak', x: -3.2, y: V / 2, z: -130.9, till: 'kran1' }, { id: 's-kran2', typ: 'spak', x: 2.6, y: 0, z: -144.6, till: 'kran2' },
    { id: 't-rus', typ: 'tratt', x: -3.6, y: 0, z: -251.4, till: 'rus' }, { id: 't-mattan', typ: 'tratt', x: 3.4, y: 0, z: -353, till: 'mattan' }, { id: 's-bytet', typ: 'spak', x: krafter.byte.spak[0], y: 0, z: krafter.byte.spak[1], till: 'bytet' }, { id: 't-hissen', typ: 'tratt', x: 4.4, y: V, z: -195.4, till: 'hissen' },
  ],
  band: [
    { id: 'band1', x: 0, b: 4.4, fran: [-14, 0], till: [-25, 0], vem: 'stor' },
    { id: 'upp1', x: 6, b: 3.4, fran: [-59, 0], till: [-69, U], vem: 'liten' }, { id: 'ner1', x: -6, b: 4, fran: [-59, 0], till: [-68, 0], vem: 'stor' },
    { id: 'upp2', x: 6, b: 3.4, fran: [-74, U], till: [-84, U], vem: 'liten' }, 
    // Två band sida vid sida som alltid går åt var sitt håll, med en bom på vart och ett. Man måste byta band på vägen, och då måste vännen vända dem.
    { id: 'ner2', x: -7.4, b: 2.8, fran: [-73, 0], till: [-89, 0], vem: 'stor', fram: true, bom: BOM[0] }, { id: 'ner2b', grupp: 'ner2', x: -4.4, b: 2.8, fran: [-73, 0], till: [-89, 0], vem: 'stor', bom: BOM[1] },
    { id: 'rus', x: 0, b: 4.4, fran: [RUS.fran, 0], till: [RUS.till, 0], vem: 'stor' },
    // Så länge någon är kvar på golvet nedanför rinner såsen uppåt.
    { id: 'rutschen', x: 0, b: 6, fran: [-203, V], till: [-215, 0], samlas: -192 },
  ],
  lopband: { x: -6.4, z: -94.8, l: 3.8, b: 2.6, korg: { x: 7.4, z: -99.3, topp: V, ut: [6.6, V, -103.6] } },
  skopor: { id: 'skopor', x: 0, z: -101, topp: V, antal: 5 },
  klo: {
    stopp: [[8.6, V, -115.4], [8.6, V / 2, -129], [8.6, 0, -142.6]], r: 1.9, nar: [-7.5, 6, 14.5], mal: [[-1, -129], [-1, -142.8]], ut: [4.6, 0, -146.4],
    golv: [{ x: 0, b: BREDD / 2, fran: -101, till: -119, y: V }, { x: -1, b: 3, fran: -126, till: -132, y: V / 2 }, { x: 0, b: BREDD / 2, fran: -140, till: -157, y: 0 }],
  },
  press: { bord: { x: -4.6, z: -149.6, r: 2.3 }, former: ['stjarna', 'blomma', 'ben', 'hjarta'], port: { x: 0, z: -157.6, b: 2.4, hal: ['ben', 'stjarna', 'hjarta'] } },
  sprits: {
    kula: { x: -7.6, z: -184.4, r: 1.9 }, topp: V, ut: [-5.2, V, -193.6],
    klickar: ([[-2.2, -181.8, 0.75], [0.7, -183.2, 1.35], [3.3, -185.2, 1.95], [2.2, -188.1, 2.5], [-0.7, -189.5, 2.95]] as const).map(([x, z, topp]) => ({ x, z, topp, r: 1.2 })),
  },
  socker: {
    hammare: [
      { id: 'hammare1', x: -5.7, z: -231.3, r: 1.05, h: 4.5, rep: -3.1, fat: [{ x: 3, z: -233.7, vem: 'liten' }], stor: false },
      { id: 'hammare2', x: 7, z: -251.9, r: 1.35, h: 5.4, rep: 4.2, fat: [{ x: -3, z: -254, vem: 'liten' }, { x: 3, z: -254, vem: 'stor' }], stor: true },
    ],
    dropp: { band: 'rus', z: -245.9, tunna: { x: -6.6, z: -250.1, r: 1.05, h: 2.3 } }, bro: { x: 0, b: 4.4, fran: BRO.fran, till: BRO.till, antal: 10 },
  },
  krafter, popcorn,
  klibb: { polar: [{ x: 4.6, z: -146.4, r: 1.75 }], tunnor: [{ x: 7.4, z: -147.6, r: 1, h: 1.6, vrid: -1.15 }, { x: -8.6, z: -221.3, r: 1.5, h: 2.3, vrid: 1.15 }], flod: FLOD },
  kex: { r: 1.3, stopp: [[0, -289.2], [1.35, -298.4]], kant: -296, hogar: [{ x: 0, z: -293, antal: 4, bort: 4.4 }] },
  flotte: { x: 0, fran: -298.4, till: -326.4, r: 1.3, strand: -296, sparr: { efter: 2, antal: 4 } },
  snodd: { x: 0, z: -335, till: [0, 0, -353.4], matta: { b: 4, fran: -351.4, till: -337.6 } },
  deg: { x: 0, b: 13, fran: -358, till: -367, flik: [-3.6, -357.6] },
  maskin: {
    ...M, mage: [6.4, 2.9], fastnat: [[-2.2, M.z - 4.6, 1.5], [2.2, M.z - 4.6, 1.5], [-1.3, M.z - 6.9, 1.3], [1.35, M.z - 6.9, 1.25], [0, M.z - 4.1, 1.05]], stod: [[-4.2, M.z - 0.38, 0.3], [4.2, M.z - 0.38, 0.3]],
    knapp: [0, M.z + 6.6], vaknar: -365, golv: [11, -370.5, -391.5],
    armar: [{ sort: 'slar', x: -6.4, z: -377, axel: [-4.6, 5.4, M.z + 2.6] }, { sort: 'snor', x: 6.6, z: -378.6, axel: [4.6, 5.4, M.z + 2.6] }, { sort: 'lockas', x: -8.4, z: -387, axel: [-5.8, 2.7, M.z + 1.8] }, { sort: 'lyfter', x: 8.4, z: -388, axel: [5.8, 2.9, M.z + 1.8] }],
    // Fylls i när godiset är uppräknat.
    regn: [],
  },
  fynd: {
    ror: { gul: [8.4, 0, -51], bla: [11.8, 0, -55.6], ut: [9.4, -57], ben: 0 },
    krok: { x: -10.4, z: -177.4, upp: 4.7, ner: 0.7, rep: [-6.6, -173.4], kran: [-12.9, -177.9], ben: 1 },
    lock: { x: -11.4, z: -394.4, r: 1.2, h: 1.9, godis: 1.45, ben: 2 },
    orgel: { x: 10.2, z: -190.6, antal: 7 },
    bubbla: { x: 9.6, z: -229.4, spak: [6.6, -228.8] },
  },
  kanan,
  port: { x: 0, z: PORT, b: 2.6, kedja: [-4.3, PORT + 1.05], krok: [2.6, KASSE.z - 1.5] },
  // Gränsen mellan två sorter vajar några meter åt båda håll, så den går alltid mitt under ett golv.
  bad: [{ vad: 'choklad', fran: -230, till: -354 }, { vad: 'deg', fran: -354, till: -372 }, { vad: 'choklad', fran: -431, till: -614 }],
};

// ---------- Godis: 85 bitar, 21 per scen och 22 i den sista. Alla syns från början ----------
// Ordningen får inte ändras: sparningen pekar ut godiset med dess nummer.
const fore: Godis[] = [
  // 1. Banden
  ...rad(0, 3, -2, -8, (i) => Math.sin(i * 1.5) * 1.6), ...rad(0, 2, -17.5, -21.5), vid(0, 10.4, 0.7, -33.4),
  ...rad(0, 2, -62, -65.4, () => -6), vid(0, 6, 1.5, -62), vid(0, 6, 2.45, -65.6), vid(0, -4.4, 0.7, -69.6),
  ...rad(0, 2, -77, -81, () => 6, U + 0.7), ...rad(0, 3, -76.5, -85.5, (i) => (i ? -4.4 : -7.4)), vid(0, 6, 3.3, -93),
  vid(0, -8.7, 0.7, -2.4), vid(0, 12.2, 0.7, -5.8), vid(0, -3.2, P + 0.7, -42.8), vid(0, -12.3, 0.7, -91.4),
  // 2. Kontrollrummet. Fem hänger i luften över gapet, dit bara den som sitter i klon når.
  ...rad(1, 2, -109.5, -114, (i) => i * 2.6 - 3.4, V + 0.7), ...[[2.2, -120.5, V], [-0.6, -123.4, V], [-3, -134.4, V / 2], [0.4, -137, V / 2], [2, -139.2, V / 2]].map(([x, z, y]) => vid(1, x, y + 4.05, z)),
  vid(1, 4.4, 0.7, -148.4), vid(1, 5.6, 0.7, -173.6),
  ...data.sprits.klickar.map((q) => vid(1, q.x, q.topp + 0.75, q.z)), ...rad(1, 3, -205.6, -212.6, (i) => Math.sin(i * 1.8) * 1.7, 0).map((g) => ({ ...g, y: (V * (g.z + 215)) / 12 + 0.7 })),
  vid(1, -9.2, V + 0.7, -108), vid(1, 9.5, 0.7, -185.8), vid(1, -12, 0.7, -143.6), vid(1, 12.5, V + 0.7, -196),
  // 3. Degrummet. På floden följer godiset flottens skutt.
  vid(2, -1.2, 0.7, -219.6), vid(2, 1.2, 0.7, -222.4), ...rad(2, 2, -239.5, -244.5, (i) => (i ? 1.2 : -1.2)), ...rad(2, 2, -262, -268, (i) => (i ? 1 : -1)),
  ...[0, 1, 2, 3].flatMap((n) => (n % 2 ? [0.5] : [0.28, 0.72]).map((f) => vid(2, -0.25, 0.4 + 4 * INST.fabrik.flotte.hojd * f * (1 - f) + 0.35, data.flotte.fran - ((data.flotte.fran - data.flotte.till) / INST.fabrik.flotte.sista) * (n + f)))),
  ...[0.33, 0.5, 0.67].map((f) => vid(2, 0, 4 * 3.6 * f * (1 - f) + 0.9, data.snodd.z + 3.05 + (data.snodd.till[2] - data.snodd.z - 3.05) * f)), ...rad(2, 2, -360.6, -364.4, (i) => (i % 2 ? 1.6 : -1.6)),
  vid(2, -12.5, 0.7, -230.6), vid(2, 9.6, 0.7, -250.6), vid(2, 12.6, 0.7, -285.7), vid(2, -12.5, 0.7, -331.6),
  // 4. Degmaskinen
  vid(3, -2.4, 0.7, -372.6), vid(3, 2.4, 0.7, -374.4),
];
/** De som kommer med regnet när degmaskinen rapar. De ligger så nära mitten att båda hundarna syns bra medan de samlar. */
const regnet = ([[-4.2, -375], [2.4, -377.6], [6.6, -374.4], [-3.6, -381.6], [4, -383], [-1, -386], [-5.6, -389.4], [5.6, -390.8]] as const).map(([x, z]) => vid(3, x, 0.7, z));
const godis: Godis[] = [
  ...fore, ...regnet,
  // Chokladkanan: ytterst i rännorna, så att det lönar sig att styra.
  ...kanan.godis.map((q) => { const [x, y, z] = RANNOR.punkt(...q); return vid(3, x, y, z); }),
  vid(3, 10, 0.7, -369), vid(3, 9.6, 0.7, -406.2), vid(3, 11.4, 0.7, PORT + 5.4),
];
data.maskin.regn = regnet.map((_, i) => fore.length + i);

// ---------- Momenten i ordning ----------
const F = fabrik;
const har = (v: Varld, i: H): Mal => ({ x: v.hundar[i].x, z: v.hundar[i].z });
/** Nerför rutschkanan. Rinner såsen uppåt väntar den som redan är uppe på vännen. */
const nerfor = (x: number) => (v: Varld, i: H): Mal => ({ x, z: F(v).band.id('rutschen').fart < 0 && (v.hundar[i].z < -192 || v.hundar[i].y > V - 0.5) ? -197 : -216.3, nara: 0.4 });
/** Fram till vännen som sitter fast i en pöl, men aldrig i själv. */
const tillFast = (gor: 'skall' | 'hall') => (v: Varld, i: H): Mal => { const j = i ? 0 : 1, { x, z } = v.hundar[j]; return F(v).klibbet.hund[j].fast ? { x, z, nara: 4.4, gor } : har(v, i); };
/** Vid ett reglage: den stora håller i spaken, och den lilla skäller i tratten. */
const vidR = (id: string, dx = 0, dz = 1.5) => (): Mal => {
  const { r } = { r: data.reglage.find((q) => q.id === id)! };
  return { x: r.x + dx, z: r.z + dz, nara: 0.6, gor: r.typ === 'spak' ? 'hall' : 'skall' };
};
/** Åka ett band: ställ dig framför det, vänta tills det går framåt, och spring. */
const aka = (id: string) => (v: Varld, i: H): Mal => {
  const { b, fart } = F(v).band.id(id), h = v.hundar[i], [z0] = b.fran, [z1] = b.till, pa = F(v).band.pa(h)?.b === b;
  if (h.z < z1 + 0.2 || (!pa && h.paMarken && F(v).band.over(b, h))) return { x: b.x, z: z1 - 1.8 };
  if (pa || (fart > 1 && Math.abs(h.x - b.x) < 0.7 && h.z < z0 + 2)) return { x: b.x, z: z1 - 1.8, nara: 0.4 };
  return { x: b.x, z: z0 + 1.2, nara: 0.35 };
};
/** Ett band som bara den ena åker, medan den andra driver det. */
const ettBand = (id: string, z: number, x: number, vem: 'skall' | 'klibb', reglage: Moment['skall']): Moment => ({
  id, scen: 0, z, x, nara: 17, klar: (v) => F(v).band.id(id).klar, skall: vem === 'skall' ? aka(id) : reglage, klibb: vem === 'klibb' ? aka(id) : reglage,
});
/** Förbi stolpen ett helt varv, ett steg i taget. */
const runtStolpen = (n: number) => (v: Varld, i: H): Mal => {
  const { a, lage, varv } = F(v).maskin.armar[n], h = v.hundar[i];
  if (lage !== 'foljer') return { x: a.x - 1.6, z: a.z + 1.8, nara: 0.6, gor: lage === 'vajar' ? 'skall' : undefined };
  const w = Math.atan2(h.x - a.x, h.z - a.z) + (varv < -0.2 ? -0.75 : 0.75);
  return { x: a.x + Math.sin(w) * 2.3, z: a.z + Math.cos(w) * 2.3, nara: 0.1 };
};
const arm = (n: number, namn: string, skall: Moment['skall'], klibb?: Moment['klibb']): Moment => {
  const { x, z } = data.maskin.armar[n];
  return { id: namn, scen: 3, x, z, klar: (v) => F(v).maskin.armar[n].lage === 'fast', skall, klibb: klibb ?? (() => ({ x: x + (x < 0 ? 1.7 : -1.7), z: z + 0.6, nara: 0.5, gor: 'hall' })) };
};
/** Förbi maskinen på den sida där man redan är, och så till sin egen hand. */
const tillHanden = (r: 0 | 1) => (v: Varld, i: H): Mal => {
  const h = v.hundar[i], [x, , z] = kanan.hander[r].ner;
  return h.ombord ? har(v, i) : h.z > M.z - 9 ? { x: h.x < 0 ? -4.8 : 4.8, z: M.z - 10.5 } : { x, z, nara: 0.4 };
};
/** Det som har regnat ner och ligger kvar, och vägen till det närmaste på ens egen sida. */
const iRegnet = (v: Varld) => data.maskin.regn.filter((n) => !v.godis.has(n) && v.finns('godis', n)).map((n) => godis[n]);
const fanga = (sida: number) => (v: Varld, i: H): Mal => {
  const h = v.hundar[i], q = iRegnet(v).filter((g) => (g.x < 0 ? -1 : 1) === sida || Math.abs(g.x) < 2).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
  return q ? { x: q.x, z: q.z, nara: 0.3 } : har(v, i);
};
/** Till sitt eget fat vid bron och sedan över. När datorns hund äter bestämmer `Sockret.kompis`. */
const tillFatet = (fore: Mal) => (v: Varld, i: H): Mal => {
  const S = F(v).sockret, h = v.hundar[i], { hog, fat } = S.hammare[1], { d } = fat.find((f) => f.d.vem === v.typer[i].storlek)!;
  return S.overBron(h) ? har(v, i) : S.rus[i] > 0 ? { x: h.x, z: BRO.till - 2 } : hog ? { x: d.x * 0.72, z: d.z + 0.5, nara: 0.4 } : fore;
};
/** Ett ställe med en kraft i godiset. `Godiskrafter.mal` säger vart var och en ska. */
const kraftmoment = (n: 0 | 1 | 2, scen: number, z: number): Moment => ({ id: STALLEN[n], scen, z: z + 5, nara: 17, direkt: true, klar: (v) => F(v).krafter.klar[n], skall: (v, i) => F(v).krafter.mal(n, i), klibb: (v, i) => F(v).krafter.mal(n, i) });
const moment: Moment[] = [
  {
    // Först i lugn och ro på ett enda band: den ena över med spaken, den andra med tratten.
    id: 'band1', scen: 0, z: -12, nara: 17, klar: (v) => F(v).band.id('band1').klar,
    skall: (v, i) => (v.hundar[i].z > -25.2 ? aka('band1')(v, i) : vidR('t-band1', 1.3, 0.6)()),
    klibb: (v, i) => (v.hundar[i ? 0 : 1].z > -25.2 ? vidR('s-band1')() : aka('band1')(v, i)),
  },
  {
    id: 'roret', scen: 0, x: 10, z: -53.4, extra: true, klar: (v) => v.ben.has(0),
    klibb: (v, i) => (F(v).roret.f < 2 ? { x: data.fynd.ror.gul[0] - 1.6, z: data.fynd.ror.gul[2] + 0.4, nara: 0.6, gor: 'hall' } : har(v, i)),
    skall: (v) => (F(v).roret.ute ? { x: data.fynd.ror.ut[0], z: data.fynd.ror.ut[1], nara: 0.3 } : { x: data.fynd.ror.bla[0] - 1.8, z: data.fynd.ror.bla[2] + 0.6, nara: 0.6, gor: F(v).roret.f >= 2 ? 'skall' : undefined }),
  },
  {
    // Tre gånger, fortare för varje. `Popcornet.kompis` trampar och skäller i rätt stund.
    id: 'popcornet', scen: 0, z: popcorn.lock.z, nara: 17, direkt: true, klar: (v) => F(v).popcornet.klar, skall: (v, i) => F(v).popcornet.mal(i), klibb: (v, i) => F(v).popcornet.mal(i),
  },
  // Sedan på två våningar: de driver varandras band hela vägen.
  ettBand('upp1', -57, 2, 'skall', vidR('s-upp1')), ettBand('ner1', -67, 0, 'klibb', vidR('t-ner1', -1.7, 0.6)),
  ettBand('upp2', -75, 0, 'skall', vidR('s-upp2', 1.7, 0.6)), {
    // Först med det ena bandet fram till bommen. Då skäller vännen, banden byter håll, och så över till det andra.
    ...ettBand('ner2', -85, 0, 'klibb', (v, i) => ({ ...(v.hundar[i].y > 1 ? vidR('t-ner2', -1.7, 0.6) : vidR('t-ner2', -1.7, -3))(), gor: v.hundar[i ? 0 : 1].z < BOM[1] - 1.2 ? 'skall' : undefined })),
    klibb: (v, i) => {
      const h = v.hundar[i], b = F(v).band.id('ner2b');
      if (h.z > BOM[1] - 1.1 || h.z < b.b.till[0] + 0.2) return h.x > -5.9 && h.z < -73 && h.z > BOM[1] ? { x: -7.4, z: h.z } : aka('ner2')(v, i);
      return b.fart > 1 ? { x: b.b.x, z: Math.abs(h.x - b.b.x) < 0.6 ? -90.8 : h.z - 1, nara: 0.2 } : { x: -7.4, z: BOM[0] + 1.6, nara: 0.3 };
    },
  },
  {
    // Här är det hunden som driver bandet: den stora springer på stället, och då åker den lilla upp i korgen.
    id: 'lopbandet', scen: 0, z: -95, nara: 17, klar: (v) => !F(v).lopband.behovs,
    klibb: (v, i) => { const { x, z } = data.lopband, h = v.hundar[i], pa = Math.abs(h.x - x) < 0.9 && h.z < z + 3.2 && h.z > z - 2; return !pa ? { x, z: z + 2.7, nara: 0.3 } : F(v).lopband.vem === null ? { x, z: z + 0.6, nara: 0.5 } : { x, z: z - 2.8 }; },
    skall: (v, i) => { const { korg } = data.lopband, h = v.hundar[i]; return h.ombord ? har(v, i) : h.z > -89 && h.y > 1 ? { x: 6, z: -91.4 } : { x: korg.x - 1, z: korg.z + 1.3, nara: 0.6, gor: 'skall' }; },
  },
  {
    id: 'skopor', scen: 0, z: -101, nara: 17, direkt: true, klar: (v) => F(v).skopor.klar, skall: vidR('t-skopor', 1.7, 0.6),
    klibb: (v, i) => { const [x, z] = F(v).skopor.plats; return v.hundar[i].y > V - 0.5 ? { x: -1.4, z: -107 } : { x, z, nara: 0.5, gor: 'skall' }; },
  },
  {
    id: 'klon', scen: 1, x: 5, z: -115, nara: 17, klar: (v) => F(v).klo.klar || F(v).klo.kula.nr > 1,
    skall: (v, i) => { const [x, z] = F(v).klo.dorr; return v.hundar[i].ombord ? har(v, i) : { x, z, nara: 0.6, gor: 'skall' }; },
    // Står still och väntar på klon, och drar sedan i spaken så att kranen kommer efter.
    klibb: (v, i) => { const { klo } = F(v), [x, z] = v.hundar[i].z < -125 ? data.klo.mal[0] : [0.6, -115.6]; return klo.over ? vidR(`s-kran${klo.kula.nr + 1}`, klo.kula.nr ? 0 : 1.4, klo.kula.nr ? 1.5 : 0.7)() : { x, z, nara: 0.8 }; },
  },
  {
    // Rätt form under pressen, och så ett tryck. Tre gånger, tills porten är full.
    id: 'pressen', scen: 1, z: -149, nara: 17, direkt: true, klar: (v) => F(v).press.klar && F(v).klo.klar, skall: har,
    klibb: (v, i) => (F(v).press.klar ? har(v, i) : { x: -8.3, z: -148.4, nara: 0.6, gor: F(v).press.passar || F(v).press.flyger || F(v).press.y > 0 ? undefined : 'hall' }),
  },
  // Klon släpper den lilla mitt i något segt. Här är det lugnt, och de lär sig hur man kommer loss.
  { id: 'klibbad', scen: 1, x: data.klibb.polar[0].x, z: data.klibb.polar[0].z, nara: 17, direkt: true, klar: (v) => !F(v).klibbet.iPolen, skall: tillFast('skall'), klibb: tillFast('hall') },
  // De byter roller: den lilla blir tung, och den stora får plats i hålet.
  kraftmoment(0, 1, krafter.byte.z),
  {
    id: 'kroken', scen: 1, x: -8.6, z: -175.6, extra: true, klar: (v) => v.ben.has(1),
    klibb: () => ({ x: data.fynd.krok.rep[0] + 1.6, z: data.fynd.krok.rep[1], nara: 0.6, gor: 'hall' }), skall: () => ({ x: data.fynd.krok.x, z: data.fynd.krok.z, nara: 0.3 }),
  },
  {
    id: 'spritsen', scen: 1, x: -3, z: -183, nara: 17, klar: (v) => F(v).sprits.klar,
    klibb: (v, i) => { const [x, z] = F(v).sprits.dorr; return v.hundar[i].ombord ? har(v, i) : { x, z, nara: 0.6, gor: 'skall' }; },
    skall: (v, i) => (v.hundar[i].y > V - 0.3 && v.hundar[i].z < -192.2 ? vidR('t-hissen', -1.6, 0.6)() : F(v).sprits.uppfor(v.hundar[i])),
  },
  { id: 'rutschen', scen: 1, z: -195, direkt: true, klar: (v) => over(v, -215.4), skall: nerfor(-1), klibb: nerfor(1.2) },
  {
    // Den stora går före. Vännen skäller loss henne tills hon är över, och sedan drar hon honom till sig. Skallet och svansen sköter `Klibbet.kompis`.
    id: 'klibbet', scen: 2, z: FLOD.fran, nara: 17, direkt: true, klar: (v) => F(v).klibbet.klar,
    klibb: (v, i) => ({ x: Math.max(-6, Math.min(6, v.hundar[i].z > FLOD.till ? v.hundar[i].x : v.hundar[i ? 0 : 1].x + 1)), z: FLOD.till - 0.6, nara: 0.2 }),
    skall: (v, i) => { const { z } = v.hundar[i ? 0 : 1]; return z < FLOD.till ? { x: v.hundar[i].x, z: FLOD.till - 1, nara: 0.3 } : { x: v.hundar[i].x, z: Math.min(FLOD.fran + 0.8, z + 5), nara: 0.2 }; },
  },
  {
    // Bandet går för fort. Den stora slår loss en sockerbit åt vännen, som springer över med rus i benen och vänder bandet åt henne.
    id: 'rus', scen: 2, z: RUS.fran, nara: 17, direkt: true, klar: (v) => F(v).sockret.bandet.klar,
    klibb: (v, i) => {
      const S = F(v).sockret, j = i ? 0 : 1, [{ fat: [fat], d }] = S.hammare, [x, z] = handtaget(d);
      return S.overBandet(v.hundar[j]) ? aka('rus')(v, i) : { x: x + 0.6, z: z + 1.3, nara: 0.4, gor: fat.lage === 'tomt' && !S.rus[j] && !S.ater[j] ? 'hall' : undefined };
    },
    skall: (v, i) => {
      const S = F(v).sockret, [{ lage, d }] = S.faten, h = v.hundar[i];
      return S.overBandet(h) ? vidR('t-rus', 1.3, 0.6)() : S.rus[i] > 0 ? { x: h.x, z: RUS.till - 2 } : { x: d.x - 0.9, z: d.z + 0.5, nara: 0.4, gor: lage === 'ligger' ? 'skall' : undefined };
    },
  },
  {
    // Den stora toppen spricker bara av slaget, och skallet tar resten. Sedan äter de samtidigt och springer sida vid sida.
    id: 'ranbron', scen: 2, z: BRO.fran, nara: 17, direkt: true, klar: (v) => F(v).sockret.klar,
    klibb: tillFatet({ x: 3.6, z: -251.3, nara: 0.4, gor: 'hall' }),
    skall: (v, i) => tillFatet({ x: 1.6, z: -252, nara: 0.6, gor: F(v).sockret.hammare[1].spricka > 0 ? 'skall' : undefined })(v, i),
  },
  // Tuggummi under tassarna, och så varannan gång på kuddarna.
  kraftmoment(1, 2, krafter.pump.z),
  {
    // Supertricket i litet: ett ensamt kex. Skäller man på det hoppar det till, och hålls det fast far det iväg.
    id: 'kexet', scen: 2, z: data.kex.stopp[0][1], klar: (v) => F(v).kex.nr > 0 && F(v).kex.bitar[0][0].t > 0.9,
    klibb: (v, i) => { const { nr, still, kex } = F(v).kex; return nr > 0 || !still ? har(v, i) : { x: kex.x - 2.6, z: kex.z + 0.8, nara: 0.5, gor: 'hall' }; },
    skall: (v) => ({ x: data.kex.stopp[0][0] + 0.6, z: data.kex.stopp[0][1] + 3.8, nara: 0.7, gor: F(v).kex.still ? 'skall' : undefined }),
  },
  ...(['flotten'] as const).map((id): Moment => {
    const pa = (sida: number, gor: 'skall' | 'hall') => (v: Varld, i: H): Mal => (v.hundar[i].ombord ? { ...har(v, i), gor } : { x: sida, z: data.flotte.strand + 1.3, nara: 0.6, gor: F(v).kex.framme && v.handling(i).typ === 'egen' ? 'skall' : undefined });
    return { id, scen: 2, z: data.flotte.strand, klar: (v) => F(v).flotte.klar, skall: pa(1.2, 'skall'), klibb: pa(-1.2, 'hall') };
  }),
  {
    // Den ena skjuter iväg den andra över floden, och den som flög rullar ut en matta tillbaka.
    id: 'snodden', scen: 2, z: data.snodd.z, nara: 22, klar: (v) => F(v).snodden.klar && over(v, data.snodd.matta.fran + 0.4),
    skall: (v, i) => { const { x, z } = data.snodd, h = v.hundar[i]; return F(v).snodden.klar ? { x: -1.2, z: data.snodd.matta.fran - 1.8 } : h.ombord ? har(v, i) : h.z < z - 6 ? vidR('t-mattan', -1.6, 0.4)() : { x: x + 1.2, z: z + 1.1, nara: 0.5, gor: 'skall' }; },
    klibb: (v) => (F(v).snodden.klar ? { x: 1.2, z: data.snodd.matta.fran - 1.8 } : { x: data.snodd.x, z: data.snodd.z + 1.75, nara: 0.45, gor: F(v).snodden.vem !== null ? 'hall' : undefined }),
  },
  {
    id: 'degen', scen: 2, z: data.deg.fran, klar: (v) => F(v).deg.klar,
    klibb: () => ({ x: data.deg.flik[0], z: data.deg.flik[1] + 1.4, nara: 0.5, gor: 'hall' }), skall: () => ({ x: 1.4, z: data.deg.fran + 1.6, nara: 0.6, gor: 'skall' }),
  },
  arm(0, 'armen som slår', (v) => ({ x: data.maskin.armar[0].x - 0.6, z: data.maskin.armar[0].z + 2.4, nara: 0.6, gor: F(v).maskin.armar[0].lage === 'vajar' ? 'skall' : undefined })),
  arm(1, 'armen som lindar sig', runtStolpen(1)),
  arm(2, 'armen som är blyg', (v) => ({ x: data.maskin.armar[2].x + 2.6, z: data.maskin.armar[2].z - 0.2, nara: 0.6, gor: F(v).maskin.armar[2].lage === 'vajar' ? 'skall' : undefined }), () => ({ x: data.maskin.armar[2].x + 0.4, z: data.maskin.armar[2].z + 1.9, nara: 0.5, gor: 'hall' })),
  arm(3, 'armen som lyfter', (v) => ({ x: data.maskin.armar[3].x - 2.6, z: data.maskin.armar[3].z + 1.6, nara: 0.6, gor: F(v).maskin.armar[3].lage === 'lyfter' ? 'skall' : undefined }), (v, i) => ({ ...(F(v).maskin.armar[3].lage === 'lyfter' ? har(v, i) : { x: data.maskin.armar[3].x - 1.7, z: data.maskin.armar[3].z + 0.6 }), nara: 0.5, gor: 'hall' })),
  { id: 'rapen', scen: 3, z: M.z + 8, klar: (v) => F(v).maskin.lugn, skall: (v) => ({ x: -1.2, z: M.z + 9.4, nara: 0.6, gor: F(v).maskin.huv > 0.6 ? 'skall' : undefined }), klibb: (v) => ({ x: 1.9, z: M.z + 7.8, nara: 0.5, gor: F(v).maskin.redo ? 'hall' : undefined }) },
  // Godiset regnar. Datorns hund springer runt och fångar det, på sin egen sida.
  { id: 'regnet', scen: 3, z: M.z + 9, direkt: true, klar: (v) => { const { fas, t } = F(v).maskin; return fas === 'lugn' && (t > 4 || iRegnet(v).length === 0); }, skall: fanga(-1), klibb: fanga(1) },
  {
    id: 'grytan', scen: 3, x: data.fynd.lock.x, z: data.fynd.lock.z, extra: true, klar: (v) => v.ben.has(2) || !F(v).maskin.lugn,
    klibb: () => ({ x: data.fynd.lock.x + 2.2, z: data.fynd.lock.z + 1, nara: 0.6, gor: 'hall' }), skall: (v) => ({ x: F(v).locket.framfor[0], z: F(v).locket.framfor[1], nara: 0.5, gor: F(v).locket.oppet > 0.6 ? 'skall' : undefined }),
  },
  // Två krafter på en gång: högt upp, och lätt som en karamell.
  kraftmoment(2, 3, krafter.kast.z),
  // Finalen: maskinen lyfter upp dem, och så ner i var sin ränna. De ställer sig i sin egen hand.
  { id: 'kanan', scen: 3, z: kanan.hander[0].ner[2], direkt: true, klar: (v) => F(v).kanan.fas === 'klar', skall: tillHanden(0), klibb: tillHanden(1) },
  {
    id: 'porten', scen: 3, z: PORT, klar: (v) => F(v).porten.klar,
    klibb: () => ({ x: data.port.kedja[0], z: data.port.kedja[1] + 1.8, nara: 0.5, gor: 'hall' }), skall: () => ({ x: 0.8, z: PORT + 3, nara: 0.7, gor: 'skall' }),
  },
  ...fynd('kassen', 3, KASSE.z, KASSE.x),
];

/** Pusslen i fabriken och var de ligger, så att man kan fortsätta från en skål. */
const pussel = [
  ...data.band.filter((b) => b.vem && !b.grupp).map((b) => ({ id: b.id, z: b.fran[0] })), { id: 'popcornet', z: popcorn.hylla.fran }, { id: 'skopor', z: -101 }, { id: 'klon', z: -119 }, { id: 'pressen', z: -157 }, ...STALLEN.map((id, n) => ({ id, z: [krafter.byte, krafter.pump, krafter.kast][n].z })), { id: 'spritsen', z: -183 }, { id: 'klibbet', z: (FLOD.fran + FLOD.till) / 2 }, { id: 'ranbron', z: (BRO.fran + BRO.till) / 2 }, ...data.kex.hogar.map(({ z }, n) => ({ id: `kexet${n}`, z })), { id: 'flotten', z: data.flotte.strand }, { id: 'snodden', z: data.snodd.z }, { id: 'degen', z: data.deg.fran },
  ...data.maskin.armar.map((a, n) => ({ id: `arm${n}`, z: a.z })), { id: 'rapen', z: M.z }, { id: 'kanan', z: kanan.z }, { id: 'porten', z: PORT },
];
/** Bara den lilla får plats under bågen in till det övre bandet. */
const BAGE: Block = { x: 6, topp: 5, z: -59.6, b: 4.2, h: 5.6, d: 1, typ: 'hal' };
export const godisfabriken = tomBana({
  id: 'godisfabriken', miljo: 'fabrik', namn: 'Godisfabriken', nr: 'Kapitel 5', nasta: { nr: 'Kapitel 6', namn: 'Norrskensfjället' }, bredd: BREDD, raka: true, zMin: PORT - 16, zMax: 10,
  scener: ['Banden', 'Kontrollrummet', 'Degrummet', 'Degmaskinen'],
  // Magen fyller hela gluggen vid maskinen tills den har rapat. Sedan går man förbi på var sin sida om foten. Porten fyller den sista.
  block: [...GOLV, BAGE, ...racke(data.press.port.z, data.press.port.b), ...racke(data.kex.hogar[0].z, 2.4), ...muren(krafter.byte, krafter.byte.hal), ...muren(krafter.pump), ...muren(krafter.kast), ...racke(M.z, 6.8), { x: M.x, topp: 5, z: M.z, b: 6.6, h: 5.5, d: 0.4, typ: 'mur' }, ...racke(PORT, data.port.b)],
  godis, frukter: kraftgodis,
  ben: [{ x: data.fynd.ror.ut[0], y: 0.7, z: data.fynd.ror.ut[1] }, { x: data.fynd.krok.x, y: data.fynd.krok.ner, z: data.fynd.krok.z }, { x: data.fynd.lock.x, y: data.fynd.lock.godis, z: data.fynd.lock.z, egen: true }],
  skalar: [
    // En per ö.
    { x: 0, y: 0, z: 3, scen: 0 }, { x: 2.5, y: V, z: -108.4, scen: 1 }, { x: 2.5, y: 0, z: -226.6, scen: 2 }, { x: 2.5, y: 0, z: -370.4, scen: 3 }, { x: 2.5, y: 0, z: -413, scen: 3 },
  ],
  hyss: [{ typ: 'svamp', x: 6, z: -93, r: 1.3 }, { typ: 'pol', x: -9.6, z: -227.6, r: 2.2 }, { typ: 'svamp', x: -9.4, z: -287.8, r: 1.2 }],
  sak: { ...KASSE, typ: 'kasse' }, vissling: 3,
  egna: fabriken(data, pussel),
  moment,
});
