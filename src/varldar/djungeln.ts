import { INST } from '../installningar';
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
export const KLIPPA = { a: -14, b0: -24, b1: -40, b: 4.4, c1: -66, d: -83 } as const;
export const SIDOHYLLA = { x0: 10.8, z0: 1.6, z1: -2.6, topp: 4.4 } as const;

/** Stigen där tyrannosaurien jagar dem på lek. Allt efter porten ligger så här mycket längre fram än det gjorde innan den fanns. */
export const JAKTEN = 286;
/** Gyttjan som de hoppar över på svampar, mellan jakten och lavaforsen: var den börjar, ön i mitten och andra sidan. */
export const SVAMPARNA = [[-1112.5, -1124], [-1138.2, -1142.6], [-1172.6, -1179]] as const;
/** Lavaforsen som de åker flotte i. Allt på andra sidan den, vulkanen och helikoptern, ligger så här mycket längre fram än förut. */
export const BORTOM = JAKTEN + 140 + 58;
export const berget = (z: number) => z - BORTOM;

/** Hyllorna uppför vulkanen. Bara hoppbönorna räcker från den ena till nästa. */
export const HYLLOR = [[-910, -917], [-917, -920.4], [-920.4, -923.8], [-923.8, -929], [-929, -932.4], [-932.4, -935.8], [-935.8, -955]].map(([z0, z1], n) => ({ z0: berget(z0), z1: berget(z1), topp: n * 2.9 }));
export const TOPPEN = HYLLOR.at(-1)!.topp;
/** Stranden före lavan: var den börjar och slutar. */
export const STRANDEN = [SVAMPARNA[2][1], SVAMPARNA[2][1] - 7] as const;
/** Där flottens mitt är när den har åkt så här många meter. */
const iForsen = (s: number) => STRANDEN[1] - INST.dino.fors.r[0] - 0.05 - s;

/**
 * Ruinen med de runda stenarna. Först en sten och en pelare, sedan två stenar där den ena är stopp för den andra, och sist skivan, som alla tre stenarna ska rulla över.
 * I det sista rummet kommer de från var sitt håll, så skivan måste vändas emellan. `losning` i `stenspar.ts` visar att det går, och provet går igenom alla lägen.
 */
export const RUINEN: readonly Stenrum[] = [
  { kant: -99, x0: -4.6, ut: 2, spar: [[[0, 1], [4, 1]], [[2, -1], [2, 1]]], stenar: [[0, 1]], pelare: [[3, 1]], plattor: [[7.6, -92.4]], snore: [-9, -93] },
  { kant: -114.5, x0: -5.75, ut: 2, spar: [[[1, 0], [4, 0]], [[1, 1], [4, 1]], [[2, -1], [2, 1]], [[3, 0], [3, 2]]], stenar: [[2, 1], [4, 1]], pelare: [[1, 0]], plattor: [[-9.2, -110.6]], snore: [9.4, -108.4] },
  { kant: -134.5, x0: -5.75, ut: 3, spar: [[[2, 1], [5, 1]], [[0, 2], [4, 2]], [[3, -1], [3, 2]], [[4, 1], [4, 3]]], stenar: [[0, 2], [4, 1], [4, 2]], pelare: [[4, 3]], skiva: { ruta: [3, 2], vand: 0 }, plattor: [[9, -126.4]], vev: [-1.6, -124.8], snore: [-9.4, -126.4] },
];

/** Kanterna på ravinen som flygödlorna bär dem genom. */
export const RAVIN: [number, number] = [-468, -624];
export const DJUNGEL: Djungelplan = {
  kran: {
    klyka: [-1, -8.5], arm: 2.6, lov: 12.3, hals: 14.3, vinklar: [1.24, 1.89, 2.84], topp: KLIPPA.b, strand: 0.35,
    av: [3.2, KLIPPA.b, -25.4], sida: [12.6, SIDOHYLLA.topp, -1.2],
    melon: [-5, 8.4, -21.4], halvor: [[-5, -15.9, 1.5], [-5, -19, 1.5], [-5, -22, 1.5]],
  },
  flock: { y: KLIPPA.b, stigar: [{ z: -44.4, halv: 1.3, hall: 1 }, { z: -49.6, halv: 1.5, hall: -1 }, { z: -55.4, halv: 1.3, hall: 1 }, { z: -58.3, halv: 1.3, hall: -1 }] },
  gunga: { vila: [0, KLIPPA.b, -67.4], mitt: [0, 3.4, -74.6], langd: 7, av: [[-1.7, 0, -85], [1.7, 0, -85]], nackros: [0, -0.5, -78] },
  sten: { rum: RUINEN },
  klubba: { plats: [-0.8, -157.5], start: 9.6, port: [2, -169, 2.2] },
  ritt: {
    spar: [-5, 5], start: -185.5, rygg: [2.3, 2.05],
    hinder: [
      { typ: 'sten', z: -201, grop: -205 }, { typ: 'lagg', z: -211, ravin: -216 },
      { typ: 'flyg', z: -225, fanga: -228, ravin: -233.5, antal: 1 }, { typ: 'flyg', z: -242, fanga: -245, ravin: -250.5, antal: 2 },
    ],
    galopp: { fran: -254, till: -365, hinder: [{ typ: 'sten', z: -284 }, { typ: 'ravin', z: -300 }, { typ: 'sten', z: -316 }, { typ: 'ravin', z: -333 }, { typ: 'sten', z: -350 }, { typ: 'ravin', z: -353 }] },
    av: [[-2.2, 0, -367.5], [2.2, 0, -367.5]],
  },
  agg: {
    start: [0, -374], vag: [[5.6, -384], [-5.2, -393], [0, -400], [0, -414], [0, -436], [0, -448]], stockar: { ut: 1.5, z0: -402, z1: -414 }, stenar: [-417, -421, -425], land: -428,
    tjuvar: [{ z: -431.5, sidor: [-1] }, { z: -436, sidor: [1] }, { z: -441, sidor: [-1, 1] }], bo: [0, -449],
  },
  fall: { x: 10.6, z: -459, b: 1.7, blad: [7.6, -455.4], ben: 1 },
  odla: {
    sitt: [[-3.4, 0.75, -466], [3.4, 0.75, -466]], landar: [[-5.2, 0.75, -626.6], [5.2, 0.75, -626.6]], av: [[-2.2, 0, -628.4], [2.2, 0, -628.4]], bo: [-8.6, -631.5],
    hinder: [
      { typ: 'frukt', z: -487, x: 0 }, { typ: 'frukt', z: -497, x: -3 }, { typ: 'frukt', z: -507, x: 3 }, { typ: 'sten', z: -520, ryck: 1 },
      { typ: 'pelare', z: -536, slapper: 'stor' }, { typ: 'frukt', z: -553, x: -2.6 }, { typ: 'sten', z: -566, ryck: 2 },
      { typ: 'pelare', z: -581, slapper: 'liten' }, { typ: 'pelare', z: -601, slapper: 'stor' }, { typ: 'sten', z: -618.5, ryck: 3 },
    ],
  },
  rov: {
    stammar: [{ fran: [-6, -642], till: [3, -642] }, { fran: [6, -648.5], till: [-3, -648.5] }, { fran: [-6.6, -655], till: [1.4, -655] }, { fran: [8, -655], till: [1.4, -655] }],
    burar: [{ plats: [3, -642], rep: [7, -641.7], trad: [3.5, -644.7] }, { plats: [-3, -648.5], rep: [-7, -648.2], trad: [-3.5, -651.2] }, { plats: [1.4, -655], trad: [1.9, -657.6] }],
    hem: [[0, -645.2], [0, -651.7], [0, -651.6]], slapp: [[-7.2, -658.4], [-2.8, -658.4]], port: [-5, -661.5, 2], brada: [0.4, -659.7], foljer: -680,
  },
  chili: { buskar: [{ x: 4.4, z: -669, frukt: [1.6, -669.2] }, { x: 5.4, z: -683.4, frukt: [2.6, -683.6] }], snar: [-674, -682, -690], gejsrar: [[0, -678], [0, -686]] },
  lian: {
    lianer: [
      { x: -4, y: 9.2, z: -704, l: 6.6, vantar: 0.7, vem: 'liten' }, { x: 4, y: 9.2, z: -704, l: 6.6, vantar: 0.7, vem: 'stor' }, { x: 0, y: 10.5, z: -721, l: 8, vantar: 0.62, vem: 'bada' },
      { x: -1.7, y: 9, z: -738.5, l: 5.6, vantar: 0.72, vem: 'liten' }, { x: 1.7, y: 12, z: -742.6, l: 9.4, vantar: 0.86, vem: 'stor' }, { x: 1.7, y: 11, z: -750, l: 8, vantar: -0.82, vem: 'stor' },
    ],
    plan: [{ z0: -690, z1: -698, topp: 0 }, { z0: -711, z1: -715.4, topp: 0 }, { z0: -730, z1: -734, topp: 0 }, { z0: -755, z1: -760, topp: 0 }], knopp: [1.7, 5.4, -756],
  },
  krok: {
    krokar: [
      ...[0, 1, 2].map((n) => ({ x: 0, z: -762.6 - n * 5.2, rad: 0 as const })), ...[0, 1, 2, 3, 4].map((n) => ({ x: 0, z: -782.2 - n * 5.2, rad: 1 as const })),
    ],
    strander: [[-755, -760], [-775.6, -779.6], [-805.6, -813]],
  },
  rex: { plats: [0, -829.6], r: 2.3, tugg: [-2.4, -825.6], stamp: [2.6, -825.6], port: -834.4, stolpe: [-4.6, -827.3], hog: { x: 9, z: -827, r: 1.8, ben: 2 } },
  jakt: {
    start: -842, forbi: { x: [-7.4, -5.75], z: [-826, -833.5] }, spar: [-5.2, 0.4],
    trad: [
      { typ: 'stock', z: -864 }, { typ: 'gap', z: -881, pa: 'stor' }, { typ: 'lian', z: -902 }, { typ: 'faglar', z: -919 }, { typ: 'gap', z: -943, pa: 'liten' }, { typ: 'glod', z: -957, langd: 7, fritt: [1, 1] },
      { typ: 'stock', z: -980 }, { typ: 'kast', z: -1004 }, { typ: 'lian', z: -1025 }, { typ: 'faglar', z: -1029.5 }, { typ: 'gap', z: -1054, pa: 'stor' }, { typ: 'gap', z: -1065, pa: 'liten' }, { typ: 'glod', z: -1077, langd: 8, fritt: [1, -1] },
      { typ: 'jatten', z: -1107 },
    ], ut: -1112.5,
  },
  svamp: {
    strander: SVAMPARNA,
    // Först fyra var i ett lugnt sicksack. Efter ön fem var och sedan jättesvampen, längre åt sidorna, och alla utom den första vajar. Från ön till jättesvampen får det aldrig vara längre än `isarMax`, för den som ramlar i börjar om från ön.
    rader: [
      { liten: [[-2.1, 0.25], [-1.3, 0.35], [-2.7, 0.45], [-1.7, 0.25]].map(([x, topp], k) => ({ x, topp, z: SVAMPARNA[0][1] - 2.5 - k * 3.1 })), stor: [[2, 0.25], [3, 0.35], [1.6, 0.45], [2.4, 0.25]].map(([x, topp], k) => ({ x, topp, z: SVAMPARNA[0][1] - 2.5 - k * 3.1 })) },
      { liten: [[-1.6, 0.25, 0], [-3, 0.4, 0.4], [-1.5, 0.55, 0.6], [-3, 0.4, 0.75], [-1.8, 0.5, 0.85]].map(([x, topp, ut], k) => ({ x, topp, ut, z: SVAMPARNA[1][1] - 2.5 - k * 3.1 })), stor: [[2.7, 0.25, 0], [1.6, 0.4, 0.4], [3.2, 0.55, 0.6], [1.7, 0.4, 0.75], [2.8, 0.5, 0.85]].map(([x, topp, ut], k) => ({ x, topp, ut, z: SVAMPARNA[1][1] - 2.5 - k * 3.1 })) },
    ],
    jatten: { x: 0, z: -1161.7, r: 2.5, topp: 0.5 },
    landar: [[-1.7, 0, -1175], [1.7, 0, -1175]],
  },
  fors: {
    z0: STRANDEN[1], z1: HYLLOR[0].z0, halv: 7.2, platser: [0, 45, 88, 132, 166],
    // Först bara styra, sedan hoppa, sedan klumparna och sedan vattnet. På slutet kommer allt på en gång.
    hinder: [
      { typ: 'pelare', s: 20, x: [0] }, { typ: 'pelare', s: 36, x: [-5.6, 5.6] },
      { typ: 'vag', s: 50 }, { typ: 'vag', s: 62 }, { typ: 'pelare', s: 77, x: [-1.6, 3.6] },
      { typ: 'klump', s: 86, pa: [-0.7, -0.6] }, { typ: 'klump', s: 96, pa: [0.8, 0.5] }, { typ: 'vag', s: 109 }, { typ: 'vatten', s: 118 },
      { typ: 'pelare', s: 134, x: [-4.6] }, { typ: 'klump', s: 137, pa: [0.6, -0.8] }, { typ: 'vag', s: 148 }, { typ: 'pelare', s: 158, x: [-7.4, -2.6, 7.8] },
      { typ: 'vatten', s: 168 }, { typ: 'klump', s: 171, pa: [-0.9, 0.2] }, { typ: 'vag', s: 180 }, { typ: 'pelare', s: 191, x: [0.6] },
    ],
  },
  bonor: { hyllor: HYLLOR, buskar: [{ hylla: 0, liten: [-4.6, berget(-915)], stor: [4.6, berget(-915)] }, { hylla: 3, liten: [-3.6, berget(-926.4)], stor: [3.6, berget(-926.4)] }] },
  heli: {
    plats: [0, TOPPEN, berget(-947)], lianer: [[-3.4, berget(-945.4)], [3.4, berget(-945.4)], [-3.2, berget(-948.8)], [3.2, berget(-948.8)]], snore: [2.6, berget(-945.6)], gnista: [-2.8, berget(-944.4)],
    saten: [[-0.7, 0.5, 0.3], [0.8, 0.5, 0.3]], vag: [[3, TOPPEN + 5, berget(-953)], [5, TOPPEN + 6, berget(-963)], [2, TOPPEN + 3, berget(-971)]],
  },
  noje: { blommor: [[-10, -8], [10.6, -438], [10.6, -807]], gejsrar: [[0, -678], [0, -686]] },
  vaggar: [],
  // Det som har ramlat ur virveln: kontorsstolen, muggen och pennan. Sist tidsmaskinen, som gick i bitar bakom starten.
  hinder: [{ x: -11.4, y: 0, z: -467, r: 0.7, h: 0.8 }, { x: 11.6, y: 0, z: -374, r: 0.42, h: 0.8 }, { x: -11.4, y: 0, z: -176, r: 0.16, h: 1.9 }, { x: -10.2, y: 0, z: 10.4, r: 3.3, h: 2.4 },
    // Trädet som håller den sista lianen.
    { x: 8.8, y: 0, z: -758, r: 0.3, h: 3 }],
};

const block = djungelkust([
  skalmark(14, -3, 0), flak(-H, H, -3, KLIPPA.a, 0),
  flak(SIDOHYLLA.x0, H, SIDOHYLLA.z0, SIDOHYLLA.z1, SIDOHYLLA.topp),
  // Klippan, och dammslätten där flocken rusar. Allt är lika högt, så att hundarna syns hela vägen.
  flak(-H, H, KLIPPA.b0, KLIPPA.c1, KLIPPA.b),
  flak(-H, H, KLIPPA.d, -87, 0), skalmark(-87, RUINEN[0].kant, 0), flak(-H, H, bortom(RUINEN[0]), RUINEN[1].kant, 0), flak(-H, H, bortom(RUINEN[1]), RUINEN[2].kant, 0), flak(-H, H, bortom(RUINEN[2]), -176, 0),
  skalmark(-176, -188, 0), { x: (-H - 0.2) / 2, topp: 5, z: -169, b: H - 0.2, h: 5.2, d: 1.6, typ: 'mur' }, { x: (H + 4.2) / 2, topp: 5, z: -169, b: H - 4.2, h: 5.2, d: 1.6, typ: 'mur' },
  skalmark(-363, -375, 0), flak(-H, H, -375, -402, 0),
  // Snårens krök, de två hala stockarna och andra stranden.
  { x: (-H + 2) / 2, topp: 5, z: -384, b: H + 2, h: 5.2, d: 1.4, typ: 'mur' }, { x: (H - 2) / 2, topp: 5, z: -393, b: H + 2, h: 5.2, d: 1.4, typ: 'mur' },
  ...[-1.5, 1.5].map((x) => flak(x - 0.65, x + 0.65, -402, -414, 0.12, 0.9)),
  flak(-H, H, -428, -456, 0), skalmark(-456, RAVIN[0], 0), skalmark(RAVIN[1], -636, 0),
  ...[-1, 1].map((s) => flak(10, H, -459 + s * 2.1 + 0.4, -459 + s * 2.1 - 0.4, 5, 5.2)),
  // Rovödlornas ihåliga stammar ligger halvt nere i marken, med munnen uppe i ena änden. Muren står bakom, med porten i mitten.
  ...DJUNGEL.rov.stammar.flatMap(({ fran: [x, z], till: [t] }, n): Block[] => { const s = Math.sign(x), slut = t + s * (n > 1 ? 1.6 : 1.7); return [flak(Math.min(x, slut), Math.max(x, slut), z + 0.55, z - 0.55, 0.22, 0.6), flak(Math.min(x, x - s), Math.max(x, x - s), z + 0.6, z - 0.6, 0.95, 1)]; }),
  ...[[-H, -7], [-3, H]].map(([a, b]): Block => ({ x: (a + b) / 2, topp: 5, z: -661.5, b: b - a, h: 5.2, d: 1.2, typ: 'mur' })),
  // Riset och de trånga öppningarna med gejsrarna, och platåerna i gyttjan.
  flak(-H, H, -636, -698, 0), ...[-678, -686].flatMap((z): Block[] => [-1, 1].map((s) => ({ x: s * (H + 2.2) / 2, topp: 5, z, b: H - 2.2, h: 5.2, d: 1.4, typ: 'mur' }))),
  flak(-7, 7, -711, -715.4, 0), flak(-5, 5, -730, -734, 0), flak(-H, H, -755, -760, 0),
  // Ön i krokodilfloden. Resten av vägen är krokodilernas ryggar.
  ...DJUNGEL.krok.strander.slice(1, 2).map(([a, b]) => flak(-H, H, a, b, 0)), skalmark(-805.6, -813, 0), flak(-H, H, -813, SVAMPARNA[0][0], 0),
  // Skålen efter jakten, ön mitt i svamparna och stranden på andra sidan.
  skalmark(SVAMPARNA[0][0], SVAMPARNA[0][1], 0), flak(-6, 6, SVAMPARNA[1][0], SVAMPARNA[1][1], 0), flak(-H, H, SVAMPARNA[2][0], STRANDEN[1], 0),
  // Hyllorna uppför vulkanen.
  skalmark(HYLLOR[0].z0, HYLLOR[0].z1, 0, 10), ...HYLLOR.slice(1, -1).map(({ z0, z1, topp }) => flak(-6, 6, z0, z1, topp)), // Toppen är tät hela vägen ner, annars far den som hoppar för lågt rakt in i berget.
  flak(-6, 6, HYLLOR[6].z0, HYLLOR[6].z1, TOPPEN, TOPPEN + 3, 'mark'),
], KLIPPA, DJUNGEL, RAVIN);
/** Där helikoptern svävar bredvid långhalsen i slutet. */
const SAK = [DJUNGEL.heli.vag.at(-1)![0], DJUNGEL.heli.vag.at(-1)![2]] as const;
/** Helikoptern på väg upp, så som reglerna flyger den. Där hänger de två sista benen. */
const iLuften = (f: number) => kurva([[DJUNGEL.heli.plats[0], TOPPEN + 0.9, DJUNGEL.heli.plats[2]], ...DJUNGEL.heli.vag], f);
/** De som har ett fjärde tal hör till en annan del av banan än de andra i raden. De har flyttats dit, men står kvar i ordningen för sparningens skull. */
const rad = (scen: number, ...p: [x: number, y: number, z: number, scen?: number][]): Godis[] => p.map(([x, y, z, q]) => ({ x, y, z, scen: q ?? scen }));
/** Ett ben ovanför en av svamparna: vilken rad, vems och vilken i ordningen. */
const paSvampen = (r: 0 | 1, vem: 'liten' | 'stor', k: number): [number, number, number, number] => { const q = DJUNGEL.svamp.rader[r][vem][k]; return [q.x, q.topp + 0.75, q.z, 4]; };
const godis: Godis[] = [
  // Runt långhalsen, i luften där huvudet svänger, på klippan, mellan flockens stigar och vid gungan.
  ...rad(0, [-9, 0.6, -3], [8.5, 0.6, 3], [-4.4, 1.6, -864, 4], [13, 4.4, -5.8], [10.3, 2.1, -17.3], [7.9, 3.5, -19.7], [-5, 2.4, -19], [-7.6, 0.6, -97, 6], [-3.4, 5.9, -481, 7], [8, 5, -36], [-7, 5, -46.9], paSvampen(0, 'liten', 1), [7, 5, -52.6], [8.6, 0.6, -98, 6], [-0.4, 1.6, -864, 4], [0, 4.2, -77.4]),
  // Vid sidan av spåret, så att man får luta sig när man rider.
  ...rad(1, [7, 0.6, -174], [-6.4, 0.7, -888, 4], [-6.4, 2.9, -195], [6.4, 2.6, -192], [-7, 0.6, -106, 6], [-3.6, 2.9, -221], [3.4, 5.9, -484, 7], [-6.4, 2.9, -238], [-5.6, 5.9, -502, 7], [-1.15, 1.2, -118.4, 6], [1.6, 0.7, -912, 4], [5.6, 5.9, -502, 7], [-6.5, 2.9, -306], [3.5, 2.6, -316], [-5, 2.9, -328], [6.5, 2.6, -335], paSvampen(0, 'stor', 2)),
  // Ägget: i kröken, på stockarna, i hoppen över stenarna och vid vattenfallet.
  ...rad(2, [8, 0.6, -371], [-6.5, 0.7, -961, 4], [-9, 0.6, -389], paSvampen(1, 'liten', 1), [-1.5, 0.75, -406], [1.5, 0.75, -410], [-1.5, 1.6, -419], [1.5, 1.6, -423], paSvampen(1, 'stor', 2), [-7, 0.6, -436], [3.2, 5.9, -546, 7], [-3.2, 5.9, -589, 7], [-11.2, 0.6, -652.6], [-7.6, 0.6, -132.4, 6]),
  // Hos rovödlorna, mellan risen och längst ner i varje svingtur.
  ...rad(3, [4.4, 0.6, -646], [-10.8, 0.6, -659.2], [8.4, 0.6, -131.6, 6], [4.4, 0.6, -1140.4, 4], [1.15, 1.2, -139.8, 6], [1.7, 0.7, -961, 4], [-4, 2.3, -704], [4, 1.9, -704], [5, 0.6, -713], [0, 2.8, -721], [-4, 0.6, -732], [-1.7, 3.2, -738.5], [1.7, 1.9, -742.6], [1.7, 2.3, -750]),
  // Hos tyrannosaurien, i jakten och över lavaforsen.
  ...rad(4, [10, 0.6, -812], [3.2, 5.9, -604, 7], [-5.8, 1.6, -1004], [-7.4, 0.6, -777.4, 3], [1, 1.6, -1004], [3, 0.6, iForsen(10)], [-0.4, 0.7, -1081], [-2.6, 0.6, iForsen(28)], [-6.5, 0.7, -1081], [-5.6, 0.6, iForsen(69)], [3, 0.6, iForsen(102)], [-3, 0.6, iForsen(126)]),
  // Uppför branten, på toppen och i luften.
  ...rad(5, [-1.4, 5.3, -1168.2, 4], [0, 0.6, berget(-916)], [-4, 3.5, berget(-918.7)], [4, 6.4, berget(-922)], [4.4, 9.3, berget(-925)], [-4, 12.2, berget(-930.7)], [4, 15.1, berget(-934)], [5, TOPPEN + 0.6, berget(-941)], [-5, TOPPEN + 0.6, berget(-951)], [5, TOPPEN + 0.6, berget(-953)]),
  ...[0.35, 0.7].map((f): Godis => { const [x, y, z] = iLuften(f); return { x, y: y + 1.1, z: z + 0.3, scen: 5 }; }),
];

const o = iDjungeln;
const moment: Moment[] = [
  {
    // Den lilla åker upp på huvudet, och den stora drar runt grenen.
    id: 'kranen', scen: 0, x: 4, z: -13, nara: 18, klar: (v) => o(v).kran.framme,
    skall: (v, i) => { const q = o(v).kran, [x, , z] = q.hjassa, [mx] = q.d.melon; return v.hundar[i].y > KLIPPA.b - 1 && v.hundar[i].z < KLIPPA.b0 + 1.6 ? { x: mx, z: KLIPPA.b0 - 1.2, nara: 0.5, gor: 'skall' } : { x: x - 1.4, z: z + 1, nara: 0.5, gor: 'skall' }; },
    klibb: (v) => { const [x, z] = o(v).kran.ande; return { x, z, nara: 0.4 }; },
  },
  {
    id: 'melonvagen', scen: 0, x: -5, z: KLIPPA.b0, direkt: true, nara: 40, klar: (v) => v.hundar.every((h) => h.z < KLIPPA.b1 || (h.z < KLIPPA.b0 && h.y > KLIPPA.b - 1)),
    skall: (v, i) => tillKlippan(v, i), klibb: (v, i) => tillKlippan(v, i),
  },
  {
    // Flocken som rusar tvärs över vägen. Namnet är kvar sedan förut, för sparningens skull.
    id: 'skallran', scen: 0, z: KLIPPA.b1, nara: 16, klar: (v) => o(v).flock.klar, skall: (v, i) => o(v).flock.dit(i), klibb: (v, i) => o(v).flock.dit(i), fel: (v, i) => o(v).flock.fel(i),
  },
  { id: 'gungan', scen: 0, z: KLIPPA.c1, nara: 16, klar: (v) => o(v).gunga.lage === 'klar' && over(v, (KLIPPA.c1 + KLIPPA.d) / 2), skall: () => ({ x: -0.9, z: KLIPPA.c1 + 0.9, nara: 0.4, gor: 'skall' }), klibb: () => ({ x: 0.9, z: KLIPPA.c1 + 0.9, nara: 0.4, gor: 'skall' }), fel: (v, i) => o(v).gunga.fel(i) },
  ...RUINEN.map((r, n): Moment => ({ id: `sten${n}`, scen: 6, x: skalen(r, 0)[0], z: r.kant, nara: 15, direkt: true, klar: (v) => o(v).sten.over(n), skall: (v, i) => o(v).sten.dit(n, i), klibb: (v, i) => o(v).sten.dit(n, i), fel: (v, i) => o(v).sten.fel(n, i) })),
  { id: 'klubban', scen: 6, x: 0, z: -169, nara: 24, direkt: true, klar: (v) => o(v).klubba.oppen && v.hundar.every((h) => h.z < -170.6), skall: (v, i) => o(v).klubba.dit(i), klibb: (v, i) => o(v).klubba.dit(i) },
  { id: 'ritten', scen: 1, z: -187, nara: 14, klar: (v) => o(v).ritt.lage === 'klar', skall: (v, i) => o(v).ritt.dit(i), klibb: (v, i) => o(v).ritt.dit(i) },
  { id: 'agget', scen: 2, z: -376, nara: 12, klar: (v) => o(v).agg.lage === 'klackt', skall: (v, i) => o(v).agg.dit(i), klibb: (v, i) => o(v).agg.dit(i) },
  { id: 'vattenfallet', scen: 2, x: 9, z: -458, extra: true, klar: (v) => v.ben.has(1), skall: (v, i) => o(v).fall.mal(i), klibb: (v, i) => o(v).fall.mal(i) },
  { id: 'flygodlorna', scen: 7, x: 0, z: -466, nara: 14, klar: (v) => o(v).odla.lage === 'klar', skall: (v, i) => o(v).odla.dit(i), klibb: (v, i) => o(v).odla.dit(i) },
  { id: 'rovodlorna', scen: 3, x: 0, z: -639.5, tyst: true, nara: 26, direkt: true, klar: (v) => o(v).rov.oppen && v.hundar.every((h) => h.z < -662.4), skall: (v, i) => o(v).rov.dit(i), klibb: (v, i) => o(v).rov.dit(i) },
  { id: 'chilin', scen: 3, z: -670, nara: 12, klar: (v) => o(v).chili.klar, skall: (v, i) => o(v).chili.dit(i), klibb: (v, i) => o(v).chili.dit(i) },
  { id: 'lianerna', scen: 3, z: -697, nara: 16, klar: (v) => o(v).lian.klar, skall: (v, i) => o(v).lian.dit(i), klibb: (v, i) => o(v).lian.dit(i), fel: (v, i) => o(v).lian.fel(i) },
  { id: 'krokodilerna', scen: 3, z: -768, nara: 30, direkt: true, klar: (v) => o(v).krok.klar, skall: (v, i) => o(v).krok.dit(i), klibb: (v, i) => o(v).krok.dit(i) },
  { id: 'skatthogen', scen: 4, x: 9, z: -829, extra: true, klar: (v) => v.ben.has(2), skall: (v, i) => o(v).rex.mal(i), klibb: (v, i) => o(v).rex.mal(i) },
  { id: 'rexen', scen: 4, z: -821, nara: 14, klar: (v) => o(v).rex.lage === 'rasande', skall: (v, i) => o(v).rex.dit(i), klibb: (v, i) => o(v).rex.dit(i) },
  { id: 'jakten', scen: 4, z: -837, nara: 14, direkt: true, klar: (v) => o(v).jakt.lage === 'framme', skall: (v, i) => o(v).jakt.dit(i), klibb: (v, i) => o(v).jakt.dit(i) },
  { id: 'svamparna', scen: 4, z: SVAMPARNA[0][1], nara: 16, klar: (v) => o(v).svamp.lage === 'klar', skall: (v, i) => o(v).svamp.dit(i), klibb: (v, i) => o(v).svamp.dit(i) },
  { id: 'lavan', scen: 4, z: STRANDEN[1] + 1, nara: 14, klar: (v) => o(v).fors.lage !== 'vantar', skall: (v, i) => o(v).fors.dit(i), klibb: (v, i) => o(v).fors.dit(i) },
  { id: 'plattan', scen: 4, z: STRANDEN[1] - 4, nara: 14, klar: (v) => o(v).fors.lage === 'framme', skall: (v, i) => o(v).fors.dit(i), klibb: (v, i) => o(v).fors.dit(i) },
  { id: 'bonorna', scen: 5, z: berget(-914), nara: 14, klar: (v) => o(v).bonor.uppe, skall: () => ({ x: -3, z: berget(-913) }), klibb: () => ({ x: 3, z: berget(-913) }), fel: (v, i) => o(v).bonor.fel(i) },
  { id: 'helikoptern', scen: 5, z: berget(-943), nara: 14, klar: (v) => o(v).heli.lage === 'framme', skall: () => ({ x: -2.8, z: berget(-943) }), klibb: () => ({ x: 2.8, z: berget(-943) }) },
  ...fynd('fyndet', 5, SAK[1], SAK[0]),
];
/** Över melonens halvor och uppför rötterna. */
function tillKlippan(v: Varld, i: 0 | 1): Mal | null {
  const h = v.hundar[i], [x] = o(v).kran.d.melon;
  if (h.z < KLIPPA.b1 || (h.z < KLIPPA.b0 && h.y > KLIPPA.b - 1)) return null;
  // Vägen börjar mitt för melonen. Den som står på en udde vid sidan om går tillbaka dit först, för rakt fram finns bara vatten.
  const bredvid = Math.abs(h.x - x), sida = Math.sign(h.x - x);
  // Längst ut på en udde går den först inåt land, för mellan uddarna är det vikar.
  if (bredvid > 3 && h.z > KLIPPA.a - 4) return h.z < KLIPPA.a + 1 ? { x: h.x - sida * 1.2, z: KLIPPA.a + 2.4, nara: 0.3 } : { x: x + sida, z: KLIPPA.a + 2, nara: 0.3 };
  return bredvid > (h.z > KLIPPA.a + 0.5 ? 0.5 : 1.8) && h.z > KLIPPA.a - 4 ? { x, z: KLIPPA.a + 1, nara: 0.3 } : { x, z: KLIPPA.b0 - 1, nara: 0.3 };
}

export const djungeln = tomBana({
  id: 'djungeln', miljo: 'djungel', nr: 'Kapitel 9', namn: 'Dinosauriedjungeln', nasta: { nr: 'Kapitel 10', namn: 'Kontoret' }, vissling: 5,
  start: [0, 0, 5], bredd: BREDD, zMin: berget(-975), zMax: 12,
  scener: ['Långhalsen', 'Ritten', 'Ägget', 'Lianerna', 'Tyrannosaurien', 'Vulkanen', 'Ruinen', 'Flygödlorna'],
  block, godis, ben: [{ x: 12.8, y: SIDOHYLLA.topp + 0.9, z: 0 }, { x: 12.9, y: 0.9, z: -459 }, { x: 9, y: 0.9, z: -827 }], skalar: [{ x: -6.4, y: 0, z: 1.5, scen: 0 }, { x: 2.8, y: 0, z: -90, scen: 6 }, { x: -2.8, y: 0, z: -179, scen: 1 }, { x: 2.8, y: 0, z: -370, scen: 2 }, { x: -2.8, y: 0, z: -462.5, scen: 7 }, { x: 2.8, y: 0, z: -631, scen: 3 }, { x: 2.8, y: 0, z: -809.5, scen: 4 }, { x: 2.8, y: 0, z: -1118.6, scen: 4 }, { x: -2.8, y: 0, z: berget(-912.2), scen: 5 }, { x: 2.8, y: TOPPEN, z: berget(-938.8), scen: 5 }], hyss: [{ typ: 'pol', x: -8.6, z: -172, r: 1.9 }],
  sak: { x: SAK[0], y: TOPPEN + 3, z: SAK[1], typ: 'solhatt' },
  moment,
  egna: djungelregler(DJUNGEL, [{ id: 'melonen', z: KLIPPA.b0 }, { id: 'skallran', z: -50 }, { id: 'gungan', z: -75 }, ...RUINEN.map((r, n) => ({ id: `sten${n}`, z: r.kant - 3 })), { id: 'klubban', z: -170 }, { id: 'ritten', z: -284 }, { id: 'agget', z: -414 }, { id: 'flygodlorna', z: -622 }, { id: 'rovodlorna', z: -662 }, { id: 'chilin', z: -683 }, { id: 'lianerna', z: -743 }, { id: 'krokodilerna', z: -805 }, { id: 'rexen', z: -829 }, { id: 'jakten', z: -969 }, { id: 'svamparna', z: SVAMPARNA[2][0] }, { id: 'plattan', z: berget(-909) }, { id: 'bonorna', z: berget(-935.9) }]),
});
