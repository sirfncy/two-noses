import { tomBana, type Block, type Godis, type Mal, type Moment } from '../regler/bana';
import { kurva } from '../regler/fjallvagar';
import { djungelregler, iDjungeln, type Djungelplan } from '../regler/djungeln';
import type { Varld } from '../regler/varld';
import { BREDD, fynd, over } from './delar';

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
export const HYLLOR = [[-581, -588], [-588, -591.4], [-591.4, -594.8], [-594.8, -600], [-600, -603.4], [-603.4, -606.8], [-606.8, -626]].map(([z0, z1], n) => ({ z0: fram(z0), z1: fram(z1), topp: n * 2.9 }));
export const TOPPEN = HYLLOR.at(-1)!.topp;
export const OAR: [number, number][] = [[-506, -513], [-518, -522.6], [-527.6, -532.2], [-537.2, -541.8], [-546.8, -551.4], [-556.4, -564]].map(([z0, z1]) => [fram(z0), fram(z1)]);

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
  ritt: {
    spar: [-5, 5], start: -101.5, rygg: [2.3, 2.05],
    hinder: [
      { typ: 'sten', z: -117, grop: -121 }, { typ: 'lagg', z: -127, ravin: -132 },
      { typ: 'flyg', z: -141, fanga: -144, ravin: -149.5, antal: 1 }, { typ: 'flyg', z: -158, fanga: -161, ravin: -166.5, antal: 1 }, { typ: 'flyg', z: -175, fanga: -178, ravin: -183.5, antal: 2 },
    ],
    galopp: { fran: -191, till: -281, hinder: [{ typ: 'sten', z: -205 }, { typ: 'ravin', z: -216 }, { typ: 'sten', z: -227 }, { typ: 'ravin', z: -237 }, { typ: 'sten', z: -246.5 }, { typ: 'ravin', z: -255.5 }, { typ: 'sten', z: -266 }, { typ: 'ravin', z: -269 }] },
    av: [[-2.2, 0, -283.5], [2.2, 0, -283.5]],
  },
  agg: {
    start: [0, -290], vag: [[5.6, -300], [-5.2, -309], [0, -316], [0, -330], [0, -352], [0, -364]], stockar: { ut: 1.5, z0: -318, z1: -330 }, stenar: [-333, -337, -341], land: -344,
    tjuvar: [{ z: -347.5, sidor: [-1] }, { z: -352, sidor: [1] }, { z: -357, sidor: [-1, 1] }], bo: [0, -365],
  },
  fall: { x: 10.6, z: -375, b: 1.7, blad: [7.6, -371.4], ben: 1 },
  chili: { buskar: [{ x: 4.4, z: -386, frukt: [1.6, -386.2] }, { x: 5.4, z: -400.4, frukt: [2.6, -400.6] }], snar: [-391, -399, -407], gejsrar: [[0, -395], [0, -403]] },
  lian: {
    lianer: [
      { x: -4, y: 9.2, z: -421, l: 6.6, vantar: 0.7, vem: 'liten' }, { x: 4, y: 9.2, z: -421, l: 6.6, vantar: 0.7, vem: 'stor' }, { x: 0, y: 10.5, z: -438, l: 8, vantar: 0.62, vem: 'bada' },
      { x: -1.7, y: 9, z: -455.5, l: 5.6, vantar: 0.72, vem: 'liten' }, { x: 1.7, y: 12, z: -459.6, l: 9.4, vantar: 0.86, vem: 'stor' }, { x: 1.7, y: 11, z: -467, l: 8, vantar: -0.82, vem: 'stor' },
    ],
    plan: [{ z0: -407, z1: -415, topp: 0 }, { z0: -428, z1: -432.4, topp: 0 }, { z0: -447, z1: -451, topp: 0 }, { z0: -472, z1: -480, topp: 0 }], knopp: [1.7, 5.4, -473],
  },
  rex: { plats: [0, -500.6], r: 2.3, tagg: [-2.4, -496.6], stamp: [2.6, -496.6], port: -505.4, hog: { x: 9, z: -498, r: 1.8, ben: 2 } },
  jakt: {
    start: -510.5, hinder: -517.5, spar: [-4.4, -0.4],
    trad: [{ typ: 'stock', z: -537 }, { typ: 'lian', z: -557 }, { typ: 'faglar', z: -575 }, { typ: 'lian', z: -594 }, { typ: 'faglar', z: -598.5 }, { typ: 'stock', z: -616 }, { typ: 'lian', z: -630 }, { typ: 'jatten', z: -648 }], ut: -653.5,
  },
  lava: { oar: OAR, halv: 6, sten: 1.5, ut: 3.6, platta: { z0: fram(-567.4), z1: fram(-577.6), r: 3.2, topp: 0.1 } },
  bonor: { hyllor: HYLLOR, buskar: [{ hylla: 0, liten: [-4.6, fram(-586)], stor: [4.6, fram(-586)] }, { hylla: 3, liten: [-3.6, fram(-597.4)], stor: [3.6, fram(-597.4)] }] },
  heli: {
    plats: [0, TOPPEN, fram(-618)], lianer: [[-3.4, fram(-616.4)], [3.4, fram(-616.4)], [-3.2, fram(-619.8)], [3.2, fram(-619.8)]], snore: [2.6, fram(-616.6)], gnista: [-2.8, fram(-615.4)],
    saten: [[-0.7, 0.5, 0.3], [0.8, 0.5, 0.3]], vag: [[3, TOPPEN + 5, fram(-624)], [5, TOPPEN + 6, fram(-634)], [2, TOPPEN + 3, fram(-642)]],
  },
  noje: { blommor: [[-10, -8], [10.6, -354], [10.6, -478]], gejsrar: [[0, -395], [0, -403]] },
  vaggar: [],
  // Det som har ramlat ur virveln: kontorsstolen, muggen och pennan. Sist tidsmaskinen, som gick i bitar bakom starten.
  hinder: [{ x: -11.4, y: 0, z: -383, r: 0.7, h: 0.8 }, { x: 11.6, y: 0, z: -290, r: 0.42, h: 0.8 }, { x: -11.4, y: 0, z: -92, r: 0.16, h: 1.9 }, { x: -10.2, y: 0, z: 10.4, r: 2.4, h: 2.4 }],
};

const block: Block[] = [
  skalmark(14, -3, 0), flak(-H, H, -3, KLIPPA.a, 0),
  flak(SIDOHYLLA.x0, H, SIDOHYLLA.z0, SIDOHYLLA.z1, SIDOHYLLA.topp),
  flak(-H, H, KLIPPA.b0, KLIPPA.b1, KLIPPA.b),
  // Stocken bredvid långhalsen. I början av den är det en krans av kvistar som bara den lilla kommer igenom.
  flak(STOCK.x - STOCK.b / 2, STOCK.x + STOCK.b / 2, KLIPPA.b1, KLIPPA.c0, STOCK.topp, 0.9),
  flak(STOCK.x - 1.6, STOCK.x + 1.6, KLIPPA.b1 - 0.4, KLIPPA.b1 - 2.2, STOCK.topp + 2.8, 2.8, 'hal'),
  flak(-H, H, KLIPPA.c0, KLIPPA.c1, KLIPPA.c),
  flak(-H, H, KLIPPA.d, -92, 0), skalmark(-92, -104, 0),
  skalmark(-279, -291, 0), flak(-H, H, -291, -318, 0),
  // Snårens krök, de två hala stockarna och andra stranden.
  { x: (-H + 2) / 2, topp: 5, z: -300, b: H + 2, h: 5.2, d: 1.4, typ: 'mur' }, { x: (H - 2) / 2, topp: 5, z: -309, b: H + 2, h: 5.2, d: 1.4, typ: 'mur' },
  ...[-1.5, 1.5].map((x) => flak(x - 0.65, x + 0.65, -318, -330, 0.12, 0.9)),
  flak(-H, H, -344, -372, 0), skalmark(-372, -384, 0),
  ...[-1, 1].map((s) => flak(10, H, -375 + s * 2.1 + 0.4, -375 + s * 2.1 - 0.4, 5, 5.2)),
  // Riset och de trånga öppningarna med gejsrarna, och platåerna i gyttjan.
  flak(-H, H, -384, -415, 0), ...[-395, -403].flatMap((z): Block[] => [-1, 1].map((s) => ({ x: s * (H + 2.2) / 2, topp: 5, z, b: H - 2.2, h: 5.2, d: 1.4, typ: 'mur' }))),
  flak(-7, 7, -428, -432.4, 0), flak(-5, 5, -447, -451, 0), flak(-H, H, -472, -476.5, 0), skalmark(-476.5, -484, 0), flak(-H, H, -484, fram(-506.4), 0),
  // Öarna i lavan och hyllorna uppför vulkanen.
  ...OAR.map(([z0, z1]) => flak(-6, 6, z0, z1, 0)),
  skalmark(HYLLOR[0].z0, HYLLOR[0].z1, 0, 10), ...HYLLOR.slice(1, -1).map(({ z0, z1, topp }) => flak(-6, 6, z0, z1, topp)), skalmark(HYLLOR[6].z0, HYLLOR[6].z1, TOPPEN, 6),
];
/** Där helikoptern svävar bredvid långhalsen i slutet. */
const SAK = [DJUNGEL.heli.vag.at(-1)![0], DJUNGEL.heli.vag.at(-1)![2]] as const;
/** Helikoptern på väg upp, så som reglerna flyger den. Där hänger de två sista benen. */
const iLuften = (f: number) => kurva([[DJUNGEL.heli.plats[0], TOPPEN + 0.9, DJUNGEL.heli.plats[2]], ...DJUNGEL.heli.vag], f);
/** De som har ett fjärde tal hör till en annan del av banan än de andra i raden. De har flyttats dit, men står kvar i ordningen för sparningens skull. */
const rad = (scen: number, ...p: [x: number, y: number, z: number, scen?: number][]): Godis[] => p.map(([x, y, z, q]) => ({ x, y, z, scen: q ?? scen }));
const godis: Godis[] = [
  // Runt långhalsen, i luften där huvudet svänger, på klippan, stocken, det skallrande huvudet och gungan.
  ...rad(0, [-9, 0.6, -3], [8.5, 0.6, 3], [-4.4, 1.6, -537, 4], [13, 4.4, -5.8], [10.3, 2.1, -17.3], [7.9, 3.5, -19.7], [-5, 2.4, -19], [5, 5, -29], [-8, 5, -33], [8, 5, -36], [-5, 4.5, -47], [-5, 4.5, -55.5], [4, 4.8, -46.5], [4, 4.6, -51], [-0.4, 1.6, -537, 4], [0, 4.2, -77.4]),
  // Vid sidan av spåret, så att man får luta sig när man rider.
  ...rad(1, [7, 0.6, -90], [-6, 0.7, -547, 4], [-6.4, 2.9, -111], [6.4, 2.6, -108], [3.6, 2.6, -125], [-3.6, 2.9, -137], [6.4, 2.6, -146], [-6.4, 2.9, -154], [3.6, 2.6, -164], [-3.6, 2.9, -171], [1.2, 0.7, -566, 4], [6.5, 2.6, -210], [-6.5, 2.9, -222], [3.5, 2.6, -232], [-5, 2.9, -244], [6.5, 2.6, -251], [-3.5, 2.9, -261]),
  // Ägget: i kröken, på stockarna, i hoppen över stenarna och vid vattenfallet.
  ...rad(2, [8, 0.6, -287], [-4.4, 0.7, -584, 4], [-9, 0.6, -305], [-8.5, 0.6, -313], [-1.5, 0.75, -322], [1.5, 0.75, -326], [-1.5, 1.6, -335], [1.5, 1.6, -339], [6, 0.6, -348], [-7, 0.6, -352], [7, 0.6, -359], [-9, 0.6, -370], [4, 0.6, -380], [-9.5, 0.6, -382]),
  // Mellan risen, och längst ner i varje svingtur.
  ...rad(3, [-8, 0.6, -388], [8, 0.6, -393], [-8, 0.6, -397], [-7, 0.6, -401.2], [7, 0.6, -405], [-2.4, 0.7, -606, 4], [-4, 2.3, -421], [4, 1.9, -421], [5, 0.6, -430], [0, 2.8, -438], [-4, 0.6, -449], [-1.7, 3.2, -455.5], [1.7, 1.9, -459.6], [1.7, 2.3, -467]),
  // Hos tyrannosaurien, i jakten och på öarna i lavan.
  ...rad(4, [10, 0.6, -483], [-10, 0.6, -492], [-5.8, 1.6, -616], [-8, 0.6, -503], [1, 1.6, -616], [-4.6, 0.6, fram(-520)], [-0.4, 0.7, -639], [4.6, 0.6, fram(-539.5)], [-4.4, 0.7, -640], [-4.6, 0.6, fram(-560)], [-1.7, 0.8, fram(-572)], [1.2, 0.8, fram(-574.5)]),
  // Uppför branten, på toppen och i luften.
  ...rad(5, [3, 0.6, fram(-583)], [0, 0.6, fram(-587)], [-4, 3.5, fram(-589.7)], [4, 6.4, fram(-593)], [4.4, 9.3, fram(-596)], [-4, 12.2, fram(-601.7)], [4, 15.1, fram(-605)], [5, TOPPEN + 0.6, fram(-612)], [-5, TOPPEN + 0.6, fram(-622)], [5, TOPPEN + 0.6, fram(-624)]),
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
  { id: 'ritten', scen: 1, z: -103, nara: 14, klar: (v) => o(v).ritt.lage === 'klar', skall: (v, i) => o(v).ritt.dit(i), klibb: (v, i) => o(v).ritt.dit(i) },
  { id: 'agget', scen: 2, z: -292, nara: 12, klar: (v) => o(v).agg.lage === 'klackt', skall: (v, i) => o(v).agg.dit(i), klibb: (v, i) => o(v).agg.dit(i) },
  { id: 'vattenfallet', scen: 2, x: 9, z: -374, extra: true, klar: (v) => v.ben.has(1), skall: (v, i) => o(v).fall.mal(i), klibb: (v, i) => o(v).fall.mal(i) },
  { id: 'chilin', scen: 3, z: -387, nara: 12, klar: (v) => o(v).chili.klar, skall: (v, i) => o(v).chili.dit(i), klibb: (v, i) => o(v).chili.dit(i) },
  { id: 'lianerna', scen: 3, z: -414, nara: 16, klar: (v) => o(v).lian.klar, skall: (v, i) => o(v).lian.dit(i), klibb: (v, i) => o(v).lian.dit(i), fel: (v, i) => o(v).lian.fel(i) },
  { id: 'rexen', scen: 4, z: -492, nara: 14, klar: (v) => o(v).rex.port >= 1, skall: (v, i) => o(v).rex.dit(i), klibb: (v, i) => o(v).rex.dit(i) },
  { id: 'skatthogen', scen: 4, x: 9, z: -500, extra: true, klar: (v) => v.ben.has(2), skall: (v, i) => o(v).rex.mal(i), klibb: (v, i) => o(v).rex.mal(i) },
  { id: 'jakten', scen: 4, z: -508, nara: 14, direkt: true, klar: (v) => o(v).jakt.lage === 'framme', skall: (v, i) => o(v).jakt.dit(i), klibb: (v, i) => o(v).jakt.dit(i) },
  { id: 'lavan', scen: 4, z: fram(-511), nara: 14, klar: (v) => o(v).lava.bytt, skall: () => ({ x: 0, z: fram(-511.8), nara: 0.4 }), klibb: () => ({ x: 2, z: fram(-511.8), nara: 0.4 }), fel: (v, i) => o(v).lava.fel(i) },
  { id: 'plattan', scen: 4, z: fram(-563), nara: 14, klar: (v) => o(v).lava.over, skall: () => ({ x: -1, z: fram(-583) }), klibb: () => ({ x: 1, z: fram(-583) }) },
  { id: 'bonorna', scen: 5, z: fram(-585), nara: 14, klar: (v) => o(v).bonor.uppe, skall: () => ({ x: -3, z: fram(-584) }), klibb: () => ({ x: 3, z: fram(-584) }), fel: (v, i) => o(v).bonor.fel(i) },
  { id: 'helikoptern', scen: 5, z: fram(-614), nara: 14, klar: (v) => o(v).heli.lage === 'framme', skall: () => ({ x: -2.8, z: fram(-614) }), klibb: () => ({ x: 2.8, z: fram(-614) }) },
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
  start: [0, 0, 5], bredd: BREDD, zMin: fram(-646), zMax: 12,
  scener: ['Långhalsen', 'Ritten', 'Ägget', 'Lianerna', 'Tyrannosaurien', 'Vulkanen'],
  block, godis, ben: [{ x: 12.8, y: SIDOHYLLA.topp + 0.9, z: 0 }, { x: 12.9, y: 0.9, z: -375 }, { x: 9, y: 0.9, z: -498 }], skalar: [{ x: -6.4, y: 0, z: 1.5, scen: 0 }, { x: -2.8, y: 0, z: -95, scen: 1 }, { x: 2.8, y: 0, z: -286, scen: 2 }, { x: -2.8, y: 0, z: -378.5, scen: 3 }, { x: 2.8, y: 0, z: -480.5, scen: 4 }, { x: -2.8, y: 0, z: fram(-583.2), scen: 5 }, { x: 2.8, y: TOPPEN, z: fram(-609.8), scen: 5 }], hyss: [{ typ: 'pol', x: -8.6, z: -88, r: 1.9 }],
  sak: { x: SAK[0], y: TOPPEN + 3, z: SAK[1], typ: 'solhatt' },
  moment,
  egna: djungelregler(DJUNGEL, [{ id: 'melonen', z: KLIPPA.b0 }, { id: 'skallran', z: -50 }, { id: 'gungan', z: -75 }, { id: 'ritten', z: -200 }, { id: 'agget', z: -330 }, { id: 'chilin', z: -400 }, { id: 'lianerna', z: -460 }, { id: 'rexen', z: -500 }, { id: 'jakten', z: -640 }, { id: 'plattan', z: fram(-580) }, { id: 'bonorna', z: fram(-606.9) }]),
});
