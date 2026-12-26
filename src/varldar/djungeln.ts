import { tomBana, type Block, type Godis, type Mal, type Moment } from '../regler/bana';
import { kurva } from '../regler/fjallvagar';
import { djungelregler, iDjungeln, type Djungelplan } from '../regler/djungeln';
import { bortom, skalen, type Stenrum } from '../regler/djungel/stenarna';
import type { Varld } from '../regler/varld';
import { BREDD, fynd, over } from './delar';
import { djungelkust } from './djungelkust';

/**
 * Kapitel 9: Dinosauriedjungeln. Långhalsarna är kran, hiss och gunga, och sedan rider hundarna var sin dinosaurie.
 * De bär ett ägg som kläcks, eldar sig fram med chili, svingar i lianer, drar ut tyrannosauriens tagg och hinner undan lavan till helikoptern.
 */
const H = BREDD / 2;
/** Ett stycke mark mellan x0 och x1 och från z0 (närmast kameran) till z1. */
const flak = (x0: number, x1: number, z0: number, z1: number, topp: number, h = topp + 3, typ: Block['typ'] = 'osynlig'): Block => ({ x: (x0 + x1) / 2, topp, z: (z0 + z1) / 2, b: x1 - x0, h, d: z0 - z1, typ });
/** Marken runt en vattenskål. Bara den här sortens mark vet datorns hund att den kan dricka på. */
const skalmark = (z0: number, z1: number, topp: number, halv = H - 0.5) => flak(-halv, halv, z0, z1, topp, 1, 'mark');

/** Så högt är klipporna och stranden i första delen. */
export const KLIPPA = { a: -14, b0: -24, b1: -40, b: 4.4, c0: -60, c1: -66, c: 3, d: -83 } as const;
export const SIDOHYLLA = { x0: 10.8, z0: 1.6, z1: -2.6, topp: 4.4 } as const;
export const STOCK = { x: -5, b: 0.9, topp: 3.9 } as const;
const FRUKT = [-44.5, -49, -53.5, -58] as const;

/** Stigen där tyrannosaurien jagar dem på lek. Allt efter porten ligger så här mycket längre fram än det gjorde innan den fanns. */
export const JAKTEN = 156;
const fram = (z: number) => z - JAKTEN;

/** Hyllorna uppför vulkanen. Bara hoppbönorna räcker från den ena till nästa. */
export const HYLLOR = [[-742, -749], [-749, -752.4], [-752.4, -755.8], [-755.8, -761], [-761, -764.4], [-764.4, -767.8], [-767.8, -787]].map(([z0, z1], n) => ({ z0: fram(z0), z1: fram(z1), topp: n * 2.9 }));
export const TOPPEN = HYLLOR.at(-1)!.topp;
export const OAR: [number, number][] = [[-667, -674], [-679, -683.6], [-688.6, -693.2], [-698.2, -702.8], [-707.8, -712.4], [-717.4, -725]].map(([z0, z1]) => [fram(z0), fram(z1)]);

/**
 * Ruinen med de runda stenarna. Först en sten och en pelare, sedan två stenar där den ena är stopp för den andra, och sist tre stenar och skivan som vänder dem.
 * I det sista rummet måste en sten flyttas undan för att bli rätt. `losning` i `stenspar.ts` visar att det går, och provet går igenom alla lägen.
 */
export const RUINEN: readonly Stenrum[] = [
  { kant: -99, x0: -4.6, ut: 2, spar: [[[0, 1], [4, 1]], [[2, -1], [2, 1]]], stenar: [[0, 1]], pelare: [[3, 1]], plattor: [[7.6, -92.4]], snore: [-9, -93] },
  { kant: -114.5, x0: -5.75, ut: 2, spar: [[[1, 0], [4, 0]], [[1, 1], [4, 1]], [[2, -1], [2, 1]], [[3, 0], [3, 2]]], stenar: [[4, 0], [4, 1]], pelare: [[1, 0]], plattor: [[-9.2, -110.6]], snore: [9.4, -108.4] },
  { kant: -134.5, x0: -5.75, ut: 3, spar: [[[2, 1], [5, 1]], [[0, 2], [4, 2]], [[3, -1], [3, 2]], [[4, 1], [4, 3]]], stenar: [[2, 1], [5, 1], [0, 2]], pelare: [[4, 3]], skiva: { ruta: [3, 2], vand: 0 }, plattor: [[9, -126.4]], vev: [-1.6, -124.8], snore: [-9.4, -126.4] },
];

export const DJUNGEL: Djungelplan = {
  kran: {
    klyka: [-1, -8.5], arm: 2.6, lov: 12.3, hals: 14.3, vinklar: [1.24, 1.89, 2.84], topp: KLIPPA.b, strand: 0.35,
    av: [3.2, KLIPPA.b, -25.4], sida: [12.6, SIDOHYLLA.topp, -1.2],
    melon: [-5, 8.4, -21.4], halvor: [[-5, -15.9, 1.5], [-5, -19, 1.5], [-5, -22, 1.5]],
  },
  skallra: {
    platser: [[4, KLIPPA.b, -41.2], ...FRUKT.map((z): [number, number, number] => [4, KLIPPA.c - 0.1, z])], frukter: FRUKT.map((z, n) => [n % 2 ? -2.6 : -7.4, 6.2, z]),
    stock: [STOCK.x, STOCK.topp], av: [4, KLIPPA.c, -61.8], nar: 2.3,
  },
  gunga: { vila: [0, KLIPPA.c, -67.4], mitt: [0, 3.4, -74.6], langd: 7, av: [[-1.7, 0, -85], [1.7, 0, -85]], nackros: [0, -0.5, -78] },
  sten: { rum: RUINEN },
  klubba: { plats: [-0.8, -157.5], start: 9.6, port: [2, -169, 2.2] },
  ritt: {
    spar: [-5, 5], start: -185.5, rygg: [2.3, 2.05],
    hinder: [
      { typ: 'sten', z: -201, grop: -205 }, { typ: 'lagg', z: -211, ravin: -216 },
      { typ: 'flyg', z: -225, fanga: -228, ravin: -233.5, antal: 1 }, { typ: 'flyg', z: -242, fanga: -245, ravin: -250.5, antal: 1 }, { typ: 'flyg', z: -259, fanga: -262, ravin: -267.5, antal: 2 },
    ],
    galopp: { fran: -275, till: -365, hinder: [{ typ: 'sten', z: -289 }, { typ: 'ravin', z: -300 }, { typ: 'sten', z: -311 }, { typ: 'ravin', z: -321 }, { typ: 'sten', z: -330.5 }, { typ: 'ravin', z: -339.5 }, { typ: 'sten', z: -350 }, { typ: 'ravin', z: -353 }] },
    av: [[-2.2, 0, -367.5], [2.2, 0, -367.5]],
  },
  agg: {
    start: [0, -374], vag: [[5.6, -384], [-5.2, -393], [0, -400], [0, -414], [0, -436], [0, -448]], stockar: { ut: 1.5, z0: -402, z1: -414 }, stenar: [-417, -421, -425], land: -428,
    tjuvar: [{ z: -431.5, sidor: [-1] }, { z: -436, sidor: [1] }, { z: -441, sidor: [-1, 1] }], bo: [0, -449],
  },
  fall: { x: 10.6, z: -459, b: 1.7, blad: [7.6, -455.4], ben: 1 },
  rov: {
    stammar: [{ fran: [-8.6, -474], till: [6.4, -474] }, { fran: [8.6, -480.5], till: [-6.4, -480.5] }, { fran: [-8.6, -487], till: [3, -487] }, { fran: [10.6, -487], till: [3, -487] }],
    burar: [{ plats: [6.4, -474], rep: [10.6, -473.7], trad: [8.4, -475.9] }, { plats: [-6.4, -480.5], rep: [-10.6, -480.2], trad: [-8.4, -482.4] }, { plats: [3, -487], trad: [5.1, -488.7] }],
    hem: [[0, -477.2], [0, -483.7], [0, -483.6]], slapp: [[-7.2, -490.4], [-2.8, -490.4]], port: [-5, -493.5, 2], brada: [0.4, -491.7], foljer: -512,
  },
  chili: { buskar: [{ x: 4.4, z: -501, frukt: [1.6, -501.2] }, { x: 5.4, z: -515.4, frukt: [2.6, -515.6] }], snar: [-506, -514, -522], gejsrar: [[0, -510], [0, -518]] },
  lian: {
    lianer: [
      { x: -4, y: 9.2, z: -536, l: 6.6, vantar: 0.7, vem: 'liten' }, { x: 4, y: 9.2, z: -536, l: 6.6, vantar: 0.7, vem: 'stor' }, { x: 0, y: 10.5, z: -553, l: 8, vantar: 0.62, vem: 'bada' },
      { x: -1.7, y: 9, z: -570.5, l: 5.6, vantar: 0.72, vem: 'liten' }, { x: 1.7, y: 12, z: -574.6, l: 9.4, vantar: 0.86, vem: 'stor' }, { x: 1.7, y: 11, z: -582, l: 8, vantar: -0.82, vem: 'stor' },
    ],
    plan: [{ z0: -522, z1: -530, topp: 0 }, { z0: -543, z1: -547.4, topp: 0 }, { z0: -562, z1: -566, topp: 0 }, { z0: -587, z1: -592, topp: 0 }], knopp: [1.7, 5.4, -588],
  },
  krok: {
    krokar: [
      ...[0, 1, 2].map((n) => ({ x: 0, z: -594.6 - n * 5.2, etapp: 0 as const })), { x: 0, z: -615, etapp: 1 },
      ...([0, 1] as const).flatMap((rad) => [0, 1, 2].map((n) => ({ x: rad ? 4.4 : -4.4, z: -624.6 - n * 5.2, etapp: 2 as const, rad, ut: ((n + rad) % 2 ? 1 : -1) as 1 | -1 }))),
    ],
    strander: [[-587, -592], [-607.6, -612.2], [-617.8, -622], [-637.6, -645]], rep: [-5.2, -610.4], bort: 9.5, stubbe: [-1.9, -619],
  },
  rex: { plats: [0, -661.6], r: 2.3, tagg: [-2.4, -657.6], stamp: [2.6, -657.6], port: -666.4, hog: { x: 9, z: -659, r: 1.8, ben: 2 } },
  jakt: {
    start: -671.5, hinder: -678.5, spar: [-4.4, -0.4],
    trad: [{ typ: 'stock', z: -698 }, { typ: 'lian', z: -718 }, { typ: 'faglar', z: -736 }, { typ: 'lian', z: -755 }, { typ: 'faglar', z: -759.5 }, { typ: 'stock', z: -777 }, { typ: 'lian', z: -791 }, { typ: 'jatten', z: -809 }], ut: -814.5,
  },
  lava: { oar: OAR, halv: 6, sten: 1.5, ut: 3.6, platta: { z0: fram(-728.4), z1: fram(-738.6), r: 3.2, topp: 0.1 } },
  bonor: { hyllor: HYLLOR, buskar: [{ hylla: 0, liten: [-4.6, fram(-747)], stor: [4.6, fram(-747)] }, { hylla: 3, liten: [-3.6, fram(-758.4)], stor: [3.6, fram(-758.4)] }] },
  heli: {
    plats: [0, TOPPEN, fram(-779)], lianer: [[-3.4, fram(-777.4)], [3.4, fram(-777.4)], [-3.2, fram(-780.8)], [3.2, fram(-780.8)]], snore: [2.6, fram(-777.6)], gnista: [-2.8, fram(-776.4)],
    saten: [[-0.7, 0.5, 0.3], [0.8, 0.5, 0.3]], vag: [[3, TOPPEN + 5, fram(-785)], [5, TOPPEN + 6, fram(-795)], [2, TOPPEN + 3, fram(-803)]],
  },
  noje: { blommor: [[-10, -8], [10.6, -438], [10.6, -639]], gejsrar: [[0, -510], [0, -518]] },
  vaggar: [],
  // Det som har ramlat ur virveln: kontorsstolen, muggen och pennan. Sist tidsmaskinen, som gick i bitar bakom starten.
  hinder: [{ x: -11.4, y: 0, z: -467, r: 0.7, h: 0.8 }, { x: 11.6, y: 0, z: -374, r: 0.42, h: 0.8 }, { x: -11.4, y: 0, z: -176, r: 0.16, h: 1.9 }, { x: -10.2, y: 0, z: 10.4, r: 2.4, h: 2.4 }],
};

const block = djungelkust([
  skalmark(14, -3, 0), flak(-H, H, -3, KLIPPA.a, 0),
  flak(SIDOHYLLA.x0, H, SIDOHYLLA.z0, SIDOHYLLA.z1, SIDOHYLLA.topp),
  flak(-H, H, KLIPPA.b0, KLIPPA.b1, KLIPPA.b),
  // Stocken bredvid långhalsen. I början av den är det en krans av kvistar som bara den lilla kommer igenom.
  flak(STOCK.x - STOCK.b / 2, STOCK.x + STOCK.b / 2, KLIPPA.b1, KLIPPA.c0, STOCK.topp, 0.9),
  flak(STOCK.x - 1.6, STOCK.x + 1.6, KLIPPA.b1 - 0.4, KLIPPA.b1 - 2.2, STOCK.topp + 2.8, 2.8, 'hal'),
  flak(-H, H, KLIPPA.c0, KLIPPA.c1, KLIPPA.c),
  flak(-H, H, KLIPPA.d, -87, 0), skalmark(-87, RUINEN[0].kant, 0), flak(-H, H, bortom(RUINEN[0]), RUINEN[1].kant, 0), flak(-H, H, bortom(RUINEN[1]), RUINEN[2].kant, 0), flak(-H, H, bortom(RUINEN[2]), -176, 0),
  skalmark(-176, -188, 0), { x: (-H - 0.2) / 2, topp: 5, z: -169, b: H - 0.2, h: 5.2, d: 1.6, typ: 'mur' }, { x: (H + 4.2) / 2, topp: 5, z: -169, b: H - 4.2, h: 5.2, d: 1.6, typ: 'mur' },
  skalmark(-363, -375, 0), flak(-H, H, -375, -402, 0),
  // Snårens krök, de två hala stockarna och andra stranden.
  { x: (-H + 2) / 2, topp: 5, z: -384, b: H + 2, h: 5.2, d: 1.4, typ: 'mur' }, { x: (H - 2) / 2, topp: 5, z: -393, b: H + 2, h: 5.2, d: 1.4, typ: 'mur' },
  ...[-1.5, 1.5].map((x) => flak(x - 0.65, x + 0.65, -402, -414, 0.12, 0.9)),
  flak(-H, H, -428, -456, 0), skalmark(-456, -468, 0),
  ...[-1, 1].map((s) => flak(10, H, -459 + s * 2.1 + 0.4, -459 + s * 2.1 - 0.4, 5, 5.2)),
  // Rovödlornas ihåliga stammar ligger halvt nere i marken, med munnen uppe i ena änden. Muren står bakom, med porten i mitten.
  ...DJUNGEL.rov.stammar.flatMap(({ fran: [x, z], till: [t] }, n): Block[] => { const s = Math.sign(x), slut = t + s * (n > 1 ? 1.6 : 1.7); return [flak(Math.min(x, slut), Math.max(x, slut), z + 0.55, z - 0.55, 0.22, 0.6), flak(Math.min(x, x - s), Math.max(x, x - s), z + 0.6, z - 0.6, 0.95, 1)]; }),
  ...[[-H, -7], [-3, H]].map(([a, b]): Block => ({ x: (a + b) / 2, topp: 5, z: -493.5, b: b - a, h: 5.2, d: 1.2, typ: 'mur' })),
  // Riset och de trånga öppningarna med gejsrarna, och platåerna i gyttjan.
  flak(-H, H, -468, -530, 0), ...[-510, -518].flatMap((z): Block[] => [-1, 1].map((s) => ({ x: s * (H + 2.2) / 2, topp: 5, z, b: H - 2.2, h: 5.2, d: 1.4, typ: 'mur' }))),
  flak(-7, 7, -543, -547.4, 0), flak(-5, 5, -562, -566, 0), flak(-H, H, -587, -592, 0),
  // Öarna i krokodilfloden. Resten av vägen är krokodilernas ryggar.
  ...DJUNGEL.krok.strander.slice(1, 3).map(([a, b]) => flak(-H, H, a, b, 0)), skalmark(-637.6, -645, 0), flak(-H, H, -645, OAR[0][1], 0),
  // Öarna i lavan och hyllorna uppför vulkanen.
  ...OAR.map(([z0, z1]) => flak(-6, 6, z0, z1, 0)),
  skalmark(HYLLOR[0].z0, HYLLOR[0].z1, 0, 10), ...HYLLOR.slice(1, -1).map(({ z0, z1, topp }) => flak(-6, 6, z0, z1, topp)), skalmark(HYLLOR[6].z0, HYLLOR[6].z1, TOPPEN, 6),
], KLIPPA, DJUNGEL);
/** Där helikoptern svävar bredvid långhalsen i slutet. */
const SAK = [DJUNGEL.heli.vag.at(-1)![0], DJUNGEL.heli.vag.at(-1)![2]] as const;
/** Helikoptern på väg upp, så som reglerna flyger den. Där hänger de två sista benen. */
const iLuften = (f: number) => kurva([[DJUNGEL.heli.plats[0], TOPPEN + 0.9, DJUNGEL.heli.plats[2]], ...DJUNGEL.heli.vag], f);
/** De som har ett fjärde tal hör till en annan del av banan än de andra i raden. De har flyttats dit, men står kvar i ordningen för sparningens skull. */
const rad = (scen: number, ...p: [x: number, y: number, z: number, scen?: number][]): Godis[] => p.map(([x, y, z, q]) => ({ x, y, z, scen: q ?? scen }));
const godis: Godis[] = [
  // Runt långhalsen, i luften där huvudet svänger, på klippan, stocken, det skallrande huvudet och gungan.
  ...rad(0, [-9, 0.6, -3], [8.5, 0.6, 3], [-4.4, 1.6, -698, 4], [13, 4.4, -5.8], [10.3, 2.1, -17.3], [7.9, 3.5, -19.7], [-5, 2.4, -19], [-7.6, 0.6, -97, 6], [-8, 5, -33], [8, 5, -36], [-5, 4.5, -47], [-5, 4.5, -55.5], [4, 4.8, -46.5], [8.6, 0.6, -98, 6], [-0.4, 1.6, -698, 4], [0, 4.2, -77.4]),
  // Vid sidan av spåret, så att man får luta sig när man rider.
  ...rad(1, [7, 0.6, -174], [-6, 0.7, -708, 4], [-6.4, 2.9, -195], [6.4, 2.6, -192], [-7, 0.6, -106, 6], [-3.6, 2.9, -221], [6.4, 2.6, -230], [-6.4, 2.9, -238], [3.6, 2.6, -248], [-1.15, 1.2, -118.4, 6], [1.2, 0.7, -727, 4], [6.5, 2.6, -294], [-6.5, 2.9, -306], [3.5, 2.6, -316], [-5, 2.9, -328], [6.5, 2.6, -335], [-3.5, 2.9, -345]),
  // Ägget: i kröken, på stockarna, i hoppen över stenarna och vid vattenfallet.
  ...rad(2, [8, 0.6, -371], [-4.4, 0.7, -745, 4], [-9, 0.6, -389], [-8.5, 0.6, -397], [-1.5, 0.75, -406], [1.5, 0.75, -410], [-1.5, 1.6, -419], [1.5, 1.6, -423], [7, 0.6, -113, 6], [-7, 0.6, -436], [7, 0.6, -443], [-9, 0.6, -454], [-11.2, 0.6, -484.6], [-7.6, 0.6, -132.4, 6]),
  // Hos rovödlorna, mellan risen och längst ner i varje svingtur.
  ...rad(3, [4.4, 0.6, -478], [-10.8, 0.6, -491.2], [8.4, 0.6, -131.6, 6], [11.4, 0.6, -489.4], [1.15, 1.2, -139.8, 6], [-2.4, 0.7, -767, 4], [-4, 2.3, -536], [4, 1.9, -536], [5, 0.6, -545], [0, 2.8, -553], [-4, 0.6, -564], [-1.7, 3.2, -570.5], [1.7, 1.9, -574.6], [1.7, 2.3, -582]),
  // Hos tyrannosaurien, i jakten och på öarna i lavan.
  ...rad(4, [10, 0.6, -644], [7.4, 0.6, -610, 3], [-5.8, 1.6, -777], [-7.4, 0.6, -620, 3], [1, 1.6, -777], [-4.6, 0.6, fram(-681)], [-0.4, 0.7, -800], [4.6, 0.6, fram(-700.5)], [-4.4, 0.7, -801], [-4.6, 0.6, fram(-721)], [-1.7, 0.8, fram(-733)], [1.2, 0.8, fram(-735.5)]),
  // Uppför branten, på toppen och i luften.
  ...rad(5, [-9, 0.6, -148, 6], [0, 0.6, fram(-748)], [-4, 3.5, fram(-750.7)], [4, 6.4, fram(-754)], [4.4, 9.3, fram(-757)], [-4, 12.2, fram(-762.7)], [4, 15.1, fram(-766)], [5, TOPPEN + 0.6, fram(-773)], [-5, TOPPEN + 0.6, fram(-783)], [5, TOPPEN + 0.6, fram(-785)]),
  ...[0.35, 0.7].map((f): Godis => { const [x, y, z] = iLuften(f); return { x, y: y + 1.1, z: z + 0.3, scen: 5 }; }),
];

const o = iDjungeln;
const moment: Moment[] = [
  {
    // Den lilla åker upp på huvudet, och den stora drar runt grenen.
    id: 'kranen', scen: 0, x: 4, z: -13, nara: 18, klar: (v) => o(v).kran.framme,
    skall: (v, i) => { const q = o(v).kran, [x, , z] = q.hjassa, [mx] = q.d.melon; return v.hundar[i].y > KLIPPA.b - 1 && v.hundar[i].z < KLIPPA.b0 ? { x: mx, z: KLIPPA.b0 - 1.2, nara: 0.5, gor: 'skall' } : { x: x - 1.4, z: z + 1, nara: 0.5, gor: 'skall' }; },
    klibb: (v) => { const [x, z] = o(v).kran.ande; return { x, z, nara: 0.4 }; },
  },
  {
    id: 'melonvagen', scen: 0, x: -5, z: KLIPPA.b0, direkt: true, nara: 40, klar: (v) => v.hundar.every((h) => h.z < KLIPPA.b1 || (h.z < KLIPPA.b0 && h.y > KLIPPA.b - 1)),
    skall: (v, i) => tillKlippan(v, i), klibb: (v, i) => tillKlippan(v, i),
  },
  {
    id: 'skallran', scen: 0, z: KLIPPA.b1, nara: 16, klar: (v) => over(v, KLIPPA.c0),
    skall: (v, i) => (v.hundar[i].z < KLIPPA.b1 - 0.5 || o(v).skallra.klar ? { x: STOCK.x, z: KLIPPA.c0 - 1.5 } : { x: STOCK.x, z: KLIPPA.b1 + 1.6, nara: 0.4 }),
    klibb: (v) => (o(v).skallra.klar ? { x: 4, z: KLIPPA.c0 - 1.8, nara: 0.5 } : { x: 4, z: KLIPPA.b1 + 1, nara: 0.5, gor: 'skall' }),
  },
  { id: 'gungan', scen: 0, z: KLIPPA.c1, nara: 16, klar: (v) => o(v).gunga.lage === 'klar' && over(v, KLIPPA.d), skall: () => ({ x: -0.9, z: KLIPPA.c1 + 0.9, nara: 0.4, gor: 'skall' }), klibb: () => ({ x: 0.9, z: KLIPPA.c1 + 0.9, nara: 0.4, gor: 'skall' }), fel: (v, i) => o(v).gunga.fel(i) },
  ...RUINEN.map((r, n): Moment => ({ id: `sten${n}`, scen: 6, x: skalen(r, 0)[0], z: r.kant, nara: 15, direkt: true, klar: (v) => o(v).sten.over(n), skall: (v, i) => o(v).sten.dit(n, i), klibb: (v, i) => o(v).sten.dit(n, i), fel: (v, i) => o(v).sten.fel(n, i) })),
  { id: 'klubban', scen: 6, x: 0, z: -169, nara: 24, direkt: true, klar: (v) => o(v).klubba.oppen && v.hundar.every((h) => h.z < -170.6), skall: (v, i) => o(v).klubba.dit(i), klibb: (v, i) => o(v).klubba.dit(i) },
  { id: 'ritten', scen: 1, z: -187, nara: 14, klar: (v) => o(v).ritt.lage === 'klar', skall: (v, i) => o(v).ritt.dit(i), klibb: (v, i) => o(v).ritt.dit(i) },
  { id: 'agget', scen: 2, z: -376, nara: 12, klar: (v) => o(v).agg.lage === 'klackt', skall: (v, i) => o(v).agg.dit(i), klibb: (v, i) => o(v).agg.dit(i) },
  { id: 'vattenfallet', scen: 2, x: 9, z: -458, extra: true, klar: (v) => v.ben.has(1), skall: (v, i) => o(v).fall.mal(i), klibb: (v, i) => o(v).fall.mal(i) },
  { id: 'rovodlorna', scen: 3, x: 0, z: -471.5, nara: 26, direkt: true, klar: (v) => o(v).rov.oppen && v.hundar.every((h) => h.z < -494.4), skall: (v, i) => o(v).rov.dit(i), klibb: (v, i) => o(v).rov.dit(i) },
  { id: 'chilin', scen: 3, z: -502, nara: 12, klar: (v) => o(v).chili.klar, skall: (v, i) => o(v).chili.dit(i), klibb: (v, i) => o(v).chili.dit(i) },
  { id: 'lianerna', scen: 3, z: -529, nara: 16, klar: (v) => o(v).lian.klar, skall: (v, i) => o(v).lian.dit(i), klibb: (v, i) => o(v).lian.dit(i), fel: (v, i) => o(v).lian.fel(i) },
  { id: 'krokodilerna', scen: 3, z: -600, nara: 30, direkt: true, klar: (v) => o(v).krok.klar, skall: (v, i) => o(v).krok.dit(i), klibb: (v, i) => o(v).krok.dit(i), fel: (v, i) => o(v).krok.fel(i) },
  { id: 'rexen', scen: 4, z: -653, nara: 14, klar: (v) => o(v).rex.port >= 1, skall: (v, i) => o(v).rex.dit(i), klibb: (v, i) => o(v).rex.dit(i) },
  { id: 'skatthogen', scen: 4, x: 9, z: -661, extra: true, klar: (v) => v.ben.has(2), skall: (v, i) => o(v).rex.mal(i), klibb: (v, i) => o(v).rex.mal(i) },
  { id: 'jakten', scen: 4, z: -669, nara: 14, direkt: true, klar: (v) => o(v).jakt.lage === 'framme', skall: (v, i) => o(v).jakt.dit(i), klibb: (v, i) => o(v).jakt.dit(i) },
  { id: 'lavan', scen: 4, z: fram(-672), nara: 14, klar: (v) => o(v).lava.bytt, skall: () => ({ x: 0, z: fram(-672.8), nara: 0.4 }), klibb: () => ({ x: 2, z: fram(-672.8), nara: 0.4 }), fel: (v, i) => o(v).lava.fel(i) },
  { id: 'plattan', scen: 4, z: fram(-724), nara: 14, klar: (v) => o(v).lava.over, skall: () => ({ x: -1, z: fram(-744) }), klibb: () => ({ x: 1, z: fram(-744) }) },
  { id: 'bonorna', scen: 5, z: fram(-746), nara: 14, klar: (v) => o(v).bonor.uppe, skall: () => ({ x: -3, z: fram(-745) }), klibb: () => ({ x: 3, z: fram(-745) }), fel: (v, i) => o(v).bonor.fel(i) },
  { id: 'helikoptern', scen: 5, z: fram(-775), nara: 14, klar: (v) => o(v).heli.lage === 'framme', skall: () => ({ x: -2.8, z: fram(-775) }), klibb: () => ({ x: 2.8, z: fram(-775) }) },
  ...fynd('fyndet', 5, SAK[1], SAK[0]),
];
/** Över melonens halvor och uppför rötterna. */
function tillKlippan(v: Varld, i: 0 | 1): Mal | null {
  const h = v.hundar[i], [x] = o(v).kran.d.melon;
  if (h.z < KLIPPA.b1 || (h.z < KLIPPA.b0 && h.y > KLIPPA.b - 1)) return null;
  return h.z > KLIPPA.a + 0.5 && Math.abs(h.x - x) > 0.5 ? { x, z: KLIPPA.a + 1, nara: 0.3 } : { x, z: KLIPPA.b0 - 1, nara: 0.3 };
}

export const djungeln = tomBana({
  id: 'djungeln', miljo: 'djungel', nr: 'Kapitel 9', namn: 'Dinosauriedjungeln', nasta: { nr: 'Kapitel 10', namn: 'Kontoret' }, vissling: 5,
  start: [0, 0, 5], bredd: BREDD, zMin: fram(-807), zMax: 12,
  scener: ['Långhalsen', 'Ritten', 'Ägget', 'Lianerna', 'Tyrannosaurien', 'Vulkanen', 'Ruinen'],
  block, godis, ben: [{ x: 12.8, y: SIDOHYLLA.topp + 0.9, z: 0 }, { x: 12.9, y: 0.9, z: -459 }, { x: 9, y: 0.9, z: -659 }], skalar: [{ x: -6.4, y: 0, z: 1.5, scen: 0 }, { x: 2.8, y: 0, z: -90, scen: 6 }, { x: -2.8, y: 0, z: -179, scen: 1 }, { x: 2.8, y: 0, z: -370, scen: 2 }, { x: -2.8, y: 0, z: -462.5, scen: 3 }, { x: 2.8, y: 0, z: -641.5, scen: 4 }, { x: -2.8, y: 0, z: fram(-744.2), scen: 5 }, { x: 2.8, y: TOPPEN, z: fram(-770.8), scen: 5 }], hyss: [{ typ: 'pol', x: -8.6, z: -172, r: 1.9 }],
  sak: { x: SAK[0], y: TOPPEN + 3, z: SAK[1], typ: 'solhatt' },
  moment,
  egna: djungelregler(DJUNGEL, [{ id: 'melonen', z: KLIPPA.b0 }, { id: 'skallran', z: -50 }, { id: 'gungan', z: -75 }, ...RUINEN.map((r, n) => ({ id: `sten${n}`, z: r.kant - 3 })), { id: 'klubban', z: -170 }, { id: 'ritten', z: -284 }, { id: 'agget', z: -414 }, { id: 'rovodlorna', z: -494 }, { id: 'chilin', z: -515 }, { id: 'lianerna', z: -575 }, { id: 'krokodilerna', z: -637 }, { id: 'rexen', z: -661 }, { id: 'jakten', z: -801 }, { id: 'plattan', z: fram(-741) }, { id: 'bonorna', z: fram(-767.9) }]),
});
