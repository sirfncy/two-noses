import { BO, tomBana, type Block, type Godis, type Mal, type Moment } from '../regler/bana';
import { GREN, iSkogen, langsVagen, skogen, type Hatt, type Lyktor, type ParLage, type Skog, type Stam, type Uggla } from '../regler/skogen';
import type { HundLage, Varld } from '../regler/varld';
import { bo, BREDD, fynd, mark, over, rad, rundel, vid, type H } from './delar';

/**
 * Kapitel 3: Lysande bokskogen. Den ena ser vägen, den andra kan gå den.
 * Stigen av svampar över mossen, bärnstensstammarna och rotbågen, eldflugorna i dimman och till sist ugglan som sover mitt i vägen.
 */
type Klass = 'skall' | 'klibb';
const stilla = (h: HundLage) => Math.hypot(h.vx, h.vz) < 0.5;
const nara = (h: HundLage, x: number, z: number) => Math.hypot(h.x - x, h.z - z);

// ---------- 1. Stigen ----------
const hiss = (x: number, z: number, r: number): Hatt => ({ x, z, r, topp: 1.25, sover: 0.1 });
const tuva = ([x, z]: readonly [number, number], efter: number | undefined, r = 1.05): Hatt => ({ x, z, r, topp: 0.08, sover: -1, efter });
/** Porten av rötter i gläntan. Lianen den hänger i slutar mitt över den första svampen. */
const PORT = { z: -20.6, b: 4.8 } as const;
/** Stigen över mossen, från strand till strand. Den är för lång för att någon ska hinna över på ett enda skall. */
const VAGEN: [number, number][] = [[2.2, -35.5], [4.7, -36.9], [6.9, -38.7], [7.4, -41.5], [5.3, -43.4], [2.5, -44], [-0.4, -44.5], [-3.1, -45.6], [-5.3, -47.5], [-5.4, -50.4], [-3.2, -52.3], [-0.6, -53.6], [1.3, -55.8]];
const STRAND = { fran: [1.7, -33], till: [1.2, -59.7], kant: -34, over: -58 } as const;
/** Den andra mossen: två led sida vid sida. Mitt i ligger en rot, som den stora hoppar upp på och den lilla springer under. Ljuset räcker precis mellan dem. */
const LED: Record<Klass, [number, number][]> = {
  klibb: [[1.5, -69.3], [2.2, -72], [1.4, -74.6], [1.9, -76.9], [2, -78.5], [2.1, -80.9], [1.2, -83.6], [2, -86.2], [1.4, -88.7]],
  skall: [[-1.8, -69.2], [-2.6, -71.4], [-1.9, -73.8], [-2.6, -76.2], [-2.2, -78.5], [-2.7, -80.9], [-1.8, -83.2], [-2.6, -85.6], [-1.9, -88]],
};
const ROTEN = { z: -78.5, topp: 1.42, d: 1, hal: [-3.05, -1.35], kant: -67, over: -90 } as const;

// ---------- 2. Rotlabyrinten ----------
/** Klippan runt vattenfallet, med en håla bakom. */
const FALL = { x: -10.6, z: -102, b: 2.6, djup: 3.2, ben: 0, gren: { id: 'grenen', x: -7.5, z: -101 } };
const KLIPPA: Block[] = [
  { x: -12.95, topp: 3.9, z: -104.6, b: 2.1, h: 4.2, d: 5.2, typ: 'mur' }, { x: -8.3, topp: 3.9, z: -104.6, b: 2, h: 4.2, d: 5.2, typ: 'mur' }, { x: FALL.x, topp: 3.9, z: -106.4, b: 2.6, h: 4.2, d: 1.6, typ: 'mur' },
];
/** En stam som har fallit mot en annan. Den lutar så lite att hundarna kan springa upp. */
const RAMP = { fran: [7.6, -109.6], till: [12.3, -112.6], topp: 2.3 } as const;
const ramp = (): Block[] => Array.from({ length: 9 }, (_, i) => {
  const f = (i + 0.5) / 9, { fran: [x0, z0], till: [x1, z1], topp } = RAMP, l = Math.hypot(x1 - x0, z1 - z0);
  return { x: x0 + (x1 - x0) * f, topp: (topp * (i + 1)) / 9, z: z0 + (z1 - z0) * f, b: 1.15, h: (topp * (i + 1)) / 9 + 0.3, d: l / 9 + 0.05, typ: 'hylla', vrid: Math.atan2(x1 - x0, z1 - z0) };
});
const STAM1: Stam = {
  id: 'stam1', fot: [5.3, -116], ned: [2.7, -117], vinkel: Math.PI, famn: 0.84, grepp: [[5.2, 0.9, -117], [5.6, 2.4, -117], [5.1, 3.9, -117.05], [5.4, 5.3, -117.1]], under: [[3.2, -116.2], [3.2, -116.2], [3.2, -116.2], [3.2, -116.2]],
  bro: { fran: [3.2, 0.05, -119.4], till: [0.7, 0.05, -129.6], b: 2.3 },
};
/** Den ihåliga boken. Bara den lilla kommer in, och guldbenet ligger högst upp. */
const BOKEN = { x: 9.8, z: -137, mitt: [9.8, -137 + 1.8 - BO.r] } as const;
const BOKSTAM: Stam = {
  id: 'boken', fot: [6.5, -134.8], ned: [6.5, -134.8], vinkel: 1.95, famn: 2.1, grepp: [[7.05, 1, -136], [6.95, 2.7, -136.6], [7.2, 4.3, -136.1], [7.5, 5.8, -136.3], [8.85, 6.9, -136.6]],
  under: Array(5).fill(BOKEN.mitt), inne: [BOKEN.mitt[0], BOKEN.mitt[1], 1.75],
};
/** Bokens rotben: åt vilket håll de går, hur långt och hur mycket de svanger. */
const BOKROT: [hall: number, langd: number, svang: number][] = [[0.78, 1.5, 0.1], [1.4, 1.9, -0.2], [2.1, 2.4, 0.3], [2.9, 2, -0.1], [3.6, 2.5, 0.2], [4.3, 1.8, -0.3], [4.95, 1.6, 0.05], [5.62, 1.3, -0.1]];
/** Rötterna tvärs över vägen: den lilla springer under där de böjer sig upp, och den stora hoppar över. */
const ROTTER = [{ z: -142.2, x0: -14, x1: 5.2, hal: [-6.4, -0.6, 3.4] }, { z: -150.4, x0: -14, x1: -3.2, hal: [-10.6, -6] }];
/** Rotbågen: en jätterot som går längs klyftan. Under den finns bara en smal remsa mark, med rötter som den stora inte kommer förbi. */
const BEN = [-2.6, 1.4, 5.4];
const DAMM = { x0: -3.2, z0: -146, z1: -158.4, z2: -162 } as const;
const STAM2: Stam = {
  id: 'stam2', fot: [-8.7, -156.8], ned: [8.4, -160.4], vinkel: Math.PI,
  grepp: [[-8.7, 1, -157.9], [-7.5, 3, -158.2], [-4.3, 4.4, -158.5], [-0.7, 4.9, -158.5], [3.1, 4.6, -158.5], [6.8, 5, -158.5], [9.7, 4.6, -158.5]],
  under: [[-6.4, -157.4], [-6.4, -157.4], [-4.6, -159.6], [-0.6, -160.3], [3.4, -160.3], [7.3, -160.3], [8.6, -160.3]],
  bro: { fran: [10.3, 0.05, -161.5], till: [5.2, 0.05, -175.5], b: 2.4 },
};
const tvars = (z: number, topp: number, d: number, x0: number, x1: number, hal: readonly number[], b: number, hojd: number): Block[] => {
  const kant = [x0, ...hal.flatMap((x) => [x - b / 2, x + b / 2]), x1];
  return kant.slice(1).map((x, i): Block => ({ x: (kant[i] + x) / 2, topp: i % 2 ? hojd : topp, z, b: x - kant[i], h: (i % 2 ? hojd : topp) + 0.4, d, typ: i % 2 ? 'hal' : 'mur' }));
};

// ---------- 3. Dimgläntan ----------
const port = (z: number): Block => ({ x: 0, topp: 5, z, b: PORT.b, h: 5.5, d: 0.9, typ: 'port' });
const HIDET = { x: -9.2, z: -231 } as const;
/** Fickan bland rötterna vid bäcken. Dit in kommer bara den lilla. */
const FICKAN = { x: -10.4, z: -252.6, dorr: -6.9 } as const;
/** Bäcken, och ormbunken som rullar ut sig över den. */
const BACK = { fran: -261, till: -267, x: 1.5 } as const;
const LYKTOR: Lyktor[] = [
  { id: 'lyktor1', port: port(-206), svarmar: [[-3.6, -184.5], [3.8, -186]], lyktor: [{ x: -9.6, y: 2.3, z: -200.4, nara: 2.9 }, { x: 9.4, y: 2.3, z: -201.6, nara: 2.9 }] },
  { id: 'lyktor2', port: port(-241), svarmar: [[-2.6, -222], [3.2, -221]], lyktor: [{ x: HIDET.x, y: 1.45, z: HIDET.z + 1.8 - BO.r, nara: 1.3 }, { x: 9.6, y: 3.3, z: -233.4, nara: 1.9, over: 1.2 }], vem: ['skall', 'klibb'] },
  {
    id: 'lyktor3', svarmar: [[FICKAN.x, FICKAN.z, 2.4]], lyktor: [{ x: 6.8, y: 1.9, z: -256.2, nara: 2.4, ranka: { id: 'rankan', x: 9.2, z: -255.4, hogt: 3.9 } }], vem: ['skall'],
    bro: Array.from({ length: 8 }, (_, i) => ({ x: BACK.x, topp: 0.14, z: BACK.fran + 0.5 - (i + 0.5) * 0.88, b: 2.2, h: 0.5, d: 0.9, typ: 'osynlig' as const })),
  },
];
const ficka = (): Block[] => {
  const { x, z, dorr } = FICKAN, vagg = (x0: number, x1: number, z0: number, z1: number, typ: Block['typ'] = 'mur'): Block => ({ x: (x0 + x1) / 2, topp: 2.4, z: (z0 + z1) / 2, b: x1 - x0, h: 2.8, d: z0 - z1, typ });
  return [vagg(-14, dorr + 0.5, z + 3.2, z + 2.2), vagg(-14, dorr + 0.5, z - 2.2, z - 4), vagg(dorr - 0.5, dorr + 0.5, z + 2.2, z + 0.8), vagg(dorr - 0.5, dorr + 0.5, z - 0.8, z - 2.2), { ...vagg(dorr - 0.5, dorr + 0.5, z + 0.8, z - 0.8, 'hal') }].map((b) => ({ ...b, x: b.x + (x - FICKAN.x) }));
};
/** Snåret på var sida om en port. */
const snar = (z: number, fram = 0.6, bak = 0.6): Block[] => [-1, 1].map((s) => ({ x: s * 8.2, topp: 5, z: z + (fram - bak) / 2, b: 11.6, h: 5.5, d: fram + bak, typ: 'mur' }));
/** Högre än den lilla kan hoppa. */
const HALL: Block = rundel(8.9, -232.6, 1.5, 3.6, 'sten');

// ---------- 4. Jätteugglan ----------
const UGGLA: Uggla = {
  x: 0, z: -320.4, r: 4.1, zon: -280, gren: [0, -313.6],
  spar: [
    [-3.2, -284, 'skall'], [3.4, -286.5, 'klibb'], [-3.8, -290.5, 'skall'], [2.6, -293.5, 'klibb'], [-2.4, -297.5, 'skall'], [4, -300, 'klibb'], [-3.4, -303.8, 'skall'], [2.9, -306.4, 'klibb'],
    [-GREN.plats, -313.6, 'skall'], [GREN.plats, -313.6, 'klibb'],
  ],
  flyg: [[0, 0, 0, -313.6], [1.5, 0, 1.6, -313.9], [3.4, 0.2, 6.4, -317], [5.8, 1.6, 13, -327.5], [8.2, 3, 16.6, -341.5], [10.8, 1.8, 16.2, -358.5], [13.6, -1.6, 12.2, -377], [16, -2.2, 6.8, -392.5], [18, -0.8, 2.2, -404.5], [19.6, 0, 0, -411]],
};
const MOSSA = { x: -4.4, z: -426 };

// ---------- Det som är i vägen ----------
/** Stenarna på marken: x, z och storlek. De största får man hoppa upp på. */
const STENAR: [x: number, z: number, r: number][] = [
  [-12.9, 12, 0.53], [12.7, 0.8, 0.33], [8.3, -29.3, 0.26], [-13, -9.5, 0.16], [-10.6, -0.3, 0.34], [-11.7, 0.6, 0.22], [6.4, -18.4, 0.28], [4.7, 9.8, 0.35], [-12.6, -14.9, 0.21], [-12.6, 4.9, 0.24], [-14.3, -15.4, 0.19], [-13.4, -33, 0.22],
  [-7.4, 0.2, 0.23], [14.1, -60.3, 0.2], [6.5, -62.3, 0.34], [4.7, -61.5, 0.23], [-12.9, -107.6, 0.23], [-11.1, -93.2, 0.16], [-6.4, -98, 0.18], [6.9, -113, 0.37], [-4.7, -132.5, 0.18], [-8, -139, 0.35], [-10.3, -134.8, 0.55], [-12.3, -130.3, 0.56],
  [-13.4, -140.5, 0.36], [-11.9, -182.9, 0.38], [13.7, -213.5, 0.2], [6.4, -237.2, 0.35], [14, -188, 0.26], [13.9, -224.8, 0.3], [-11.4, -214.1, 0.16], [-4.8, -224.1, 0.43], [13, -191.8, 0.31], [-5.3, -235.6, 0.27], [10, -194.7, 0.4], [11.7, -248.7, 0.31],
  [-6.3, -191.3, 0.33], [13.6, -256.4, 0.17], [-14.1, -220.5, 0.43], [-6.7, -284.6, 0.55], [-10.7, -318.8, 0.38], [-12.5, -328.4, 0.38], [9.9, -302.2, 0.17], [13, -275.2, 0.18], [8.9, -309.3, 0.17], [-11.9, -328.3, 0.16], [11, -304.5, 0.4], [-12.8, -274.5, 0.36],
  [-5.4, -268.5, 0.17], [-8.2, -326.6, 0.22], [-10.1, -280.5, 0.49], [-13.1, -288.7, 0.36], [-14.1, -298, 0.51], [-14, -282.5, 0.18], [10.8, -310.4, 0.18], [10.5, -303.7, 0.24], [-6.3, -301.3, 0.55], [6.7, -289.6, 0.16], [5.6, -306.6, 0.42], [12.7, -421.7, 0.16],
  [-12.4, -411.3, 0.41], [13.9, -412.7, 0.16], [-11.5, -436.4, 0.38], [8.4, -435.8, 0.25], [10.8, -423.8, 0.45], [-5.7, -411.1, 0.21], [6.8, -434.9, 0.21], [-7.7, -422.8, 0.25], [-8.2, -425.3, 0.16], [4.6, -426.5, 0.28], [-11.8, -413.7, 0.54],
  // Vid grottan och hällen.
  [FALL.x - 3.4, FALL.z + 0.7, 0.5], [FALL.x - 2.2, FALL.z + 0.75, 0.34], [FALL.x + 1.8, FALL.z + 0.3, 0.32], [FALL.x + 3.8, FALL.z - 0.7, 0.5], [HALL.x - 2.2, HALL.z + 1.1, 0.5], [HALL.x - 1.6, HALL.z + 1.75, 0.32],
];
/** Klocksvamparna i gläntan och vid mossen. */
const KLOCKOR: [x: number, z: number][] = [[-3.4, -12], [-6.2, -26.6]];
/** Fötterna till lyktblommorna. */
const LYKTFOT: [x: number, z: number][] = [[-11.7, -202.4], [11.9, -203.4], [12.4, -235.4], [9.5, -258.7]];
/** En plats vid boken: r meter från mitten, åt hållet a. */
const vidBoken = (r: number, a: number): [number, number] => [BOKEN.mitt[0] + Math.sin(a) * r, BOKEN.mitt[1] + Math.cos(a) * r];
/** Allt som syns och står i vägen måste ha en kropp: x, z, radie och höjd. */
const foremal = (): [number, number, number, number][] => [
  ...STENAR.filter(([, , r]) => r > 0.19).map(([x, z, r]): [number, number, number, number] => [x, z, r * 1.15, r * 1.1]),
  ...KLOCKOR.map(([x, z]): [number, number, number, number] => [x - 0.15, z + 0.3, 1.2, 2.3]),
  ...LYKTFOT.map(([x, z]): [number, number, number, number] => [x, z, 0.3, 2.4]),
  // Boken är tjockare nertill än väggen i reglerna. Hålet är fritt.
  ...Array.from({ length: 15 }, (_, i): [number, number, number, number] => [...vidBoken(2.4, 0.62 + (i / 14) * (2 * Math.PI - 1.24)), 0.44, 2.6]),
  ...BOKROT.flatMap(([a, l, v]): [number, number, number, number][] => [[...vidBoken(2.9, a), 0.42, 0.75], [...vidBoken(2.9 + l * 0.4, a + v * 0.4), 0.28, 0.36]]),
  [MOSSA.x, MOSSA.z, 1.2, 2.2],
];

const led = (vem: Klass, r: number): Hatt[] => LED[vem].flatMap((p, i) => (vem === 'klibb' && i === 4 ? [] : [tuva(p, undefined, r)]));
const SKOG: Skog = {
  stigar: [
    { id: 'glantan', klocka: KLOCKOR[0], hattar: [hiss(4.6, -15.4, 1.4), hiss(-7.8, -15.6, 1.25), hiss(1.2, -8.4, 1.3)] },
    { id: 'stigen', klocka: KLOCKOR[1], badd: [-1.6, -28.6, 1.7], hattar: [...VAGEN.map((p, i) => tuva(p, i ? i - 1 : undefined)), tuva([10.2, -42.2], 3), tuva([12.2, -44.3], 13), tuva([-8.1, -46.8], 8), tuva([-10.6, -45.4], 15)] },
    { id: 'leden', hattar: [...led('klibb', 1.05), ...led('skall', 0.92)] },
  ],
  lian: { id: 'lianen', stig: 0, hatt: 0, port: port(PORT.z), topp: 3.72 },
  stammar: [STAM1, STAM2, BOKSTAM],
  fall: FALL,
  paraply: { x: -8.6, z: -216, r: 1.7, topp: 1.15 },
  par: LYKTOR,
  // Fickan, klippan och strandkanten runt dammen.
  runt: [[FICKAN.x, FICKAN.z, 3.4], [FALL.x, FALL.z - 2.9, 3], ...Array.from({ length: 6 }, (_, i): [number, number, number] => [DAMM.x0 + 1.7, DAMM.z0 - 1.7 - i * 1.9, 1.15]), ...Array.from({ length: 8 }, (_, i): [number, number, number] => [DAMM.x0 + 3.6 + i * 1.9, DAMM.z0 - 1.7, 1.15])],
  foremal: foremal(),
  ficka: { x: FICKAN.x, z: FICKAN.z, d: 2.4, dorr: FICKAN.dorr },
  uggla: UGGLA,
  lov: [[7.5, -100, 2.3], [-7.5, -183, 1.9]],
  puffar: [[-8.6, -61.4, 0.6], [-7, -63.3, 0.45], [-10.2, -63.8, 0.5], [8.2, -61.2, 0.5], [9.8, -63.4, 0.65], [11.6, -61.8, 0.45]],
  igelkott: { fran: [-10, -132.6], till: [-4.2, -135.4] },
  toner: ([[4.6, -215.8], [5.5, -213.5], [7.5, -212.2], [9.8, -212.4], [11.6, -213.9], [12.4, -216.2]] as const).map(([x, z], ton) => ({ x, z, r: 0.9, ton })),
};

// ---------- Godis: 25 per scen ----------
// Ordningen får inte ändras: sparningen pekar ut godiset med dess nummer.
const paVagen = (n: number): Godis => vid(0, VAGEN[n][0], 0.8, VAGEN[n][1]);
const godis: Godis[] = [
  // 1. Stigen
  ...rad(0, 4, -0.5, -6.4, (i) => Math.sin(i * 1.3) * 1.5), vid(0, -7.8, 3.5, -15.6), vid(0, 1.2, 3.5, -8.4), vid(0, -11.5, 0.7, -8), vid(0, 11.8, 0.7, -5.5), vid(0, 0, 0.7, -22.8), vid(0, -0.8, 0.7, -25), vid(0, 9.4, 0.7, -25.4),
  vid(0, 2.2, 0.7, -30.4), vid(0, 1.8, 0.7, -32.4), paVagen(2), paVagen(5), paVagen(8), paVagen(10), vid(0, 12.2, 0.8, -44.3), vid(0, -10.6, 0.8, -45.4), vid(0, 2, 2.1, -78.5), vid(0, -2.2, 0.8, -78.5),
  vid(0, -12.3, 0.7, -12.6, { dold: true }), vid(0, 12.4, 0.7, -17.4, { dold: true }), vid(0, 10.2, 0.8, -42.2, { dold: true }), vid(0, -12, 0.7, -31, { jord: true }),
  // 2. Rotlabyrinten
  ...rad(1, 3, -96.5, -102, (i) => 1.2 - i * 0.8), vid(1, 6.6, 0.7, -100.4), vid(1, 8.1, 0.7, -99.2), vid(1, 8.3, 0.7, -101.2), vid(1, 9.2, 1.55, -110.6), vid(1, 10.6, 2.2, -111.5), vid(1, 12, 2.9, -112.4), vid(1, 2.4, 0.7, -122.6), vid(1, 1.5, 0.7, -126.3),
  ...rad(1, 3, -131.5, -139.5, (i) => i - 1), vid(1, -11.8, 0.7, -139), vid(1, -12, 0.7, -153.6), ...[-0.6, 3.4, 7.4].map((x) => vid(1, x, 0.7, -160.3)), vid(1, 8.6, 0.7, -166.2), vid(1, 6.9, 0.7, -170.9),
  vid(1, 12.6, 0.7, -95, { dold: true }), vid(1, -12.4, 0.7, -114, { dold: true }), vid(1, 13, 0.7, -144, { dold: true }), vid(1, -8.6, 0.7, -146.4, { jord: true }),
  // 3. Dimgläntan
  ...rad(2, 3, -181.5, -187, (i) => (i - 1) * 0.8), vid(2, -11.6, 0.7, -191.6), vid(2, 11.6, 0.7, -193), vid(2, 0, 0.7, -208.6), vid(2, 0, 0.7, -210.8), vid(2, 5.5, 2.2, -213.5), vid(2, 9.8, 2.2, -212.4), vid(2, 12.4, 2.2, -216.2),
  vid(2, -12.4, 0.7, -210.6), vid(2, 12.6, 0.7, -225), ...rad(2, 3, -225.5, -229.5, (i) => (i - 1) * 1.2), vid(2, HIDET.x, 0.7, -230.4), vid(2, 8, 2.2, -232), vid(2, -3.6, 0.7, -245), vid(2, 4.6, 0.7, -245.6), vid(2, -11.6, 0.7, -252.6), vid(2, BACK.x, 0.8, -264),
  vid(2, -12.6, 0.7, -203, { dold: true }), vid(2, 12.6, 0.7, -204, { dold: true }), vid(2, 12.4, 0.7, -247, { dold: true }), vid(2, -12.2, 0.7, -223, { jord: true }),
  // 4. Jätteugglan: innan hon vaknar, i luften och vid havet
  ...rad(3, 2, -272.6, -276.4, (i) => i * 2 - 1), vid(3, -3.5, 0.7, -287.4), vid(3, 3, 0.7, -290), vid(3, -3.1, 0.7, -294), vid(3, 3.3, 0.7, -296.8), vid(3, -10.4, 0.7, -292), vid(3, 10.8, 0.7, -297),
  ...Array.from({ length: 9 }, (_, i) => { const [x, y, z] = langsVagen(UGGLA.flyg, 4 + i * 1.6); return vid(3, x, y + 1, z); }), ...rad(3, 3, -413.8, -421.5, (i) => (i - 1) * 1.3), vid(3, 10.5, 0.7, -419), vid(3, -11.5, 0.7, -417),
  vid(3, 11.8, 0.7, -275, { dold: true }), vid(3, 9.6, 0.7, -428.5, { dold: true }), vid(3, 6.4, 0.7, -423.4, { jord: true }),
];

// ---------- Momenten i ordning ----------
/** Lianen i gläntan: skallet lyfter den stora, som hänger sig i lianen med svansen så att porten går upp. */
function lianen(): Moment {
  const { stig, hatt, port: p, id } = SKOG.lian, { klocka, hattar } = SKOG.stigar[stig], [kx, kz] = klocka!, { x, z } = hattar[hatt];
  return {
    id, scen: 0, x: 1, z: -14, klar: (v) => iSkogen(v).lian.oppen >= 0.7,
    skall: (v) => { const s = iSkogen(v), van = v.hundar[v.med('klibb')]; return s.lian.tid >= 0 ? { x: p.x - 1.4, z: p.z + 2, nara: 0.6 } : { x: kx + 1.6, z: kz + 0.6, nara: 0.5, gor: s.stigar[stig].kvar < 0.2 && nara(van, x, z) < 0.9 ? 'skall' : undefined }; },
    klibb: (v) => { const s = iSkogen(v); return { x, z, nara: 0.4, gor: s.narLianen(v.hundar[v.med('klibb')]) ? 'skall' : undefined }; },
  };
}
/** Vilken svamp i ledet hunden är på: -1 på stranden före och lika många som ledet på stranden efter. Ytterst på kanten hänger tassarna över vattnet, men där är det fortfarande strand. */
const plats = (h: HundLage, led: [number, number][], kant: number, land: number) => {
  const [d, k] = led.map(([x, z], n) => [nara(h, x, z), n]).sort((a, b) => a[0] - b[0])[0], ut = d < 1.4 ? 0.1 : 1;
  return h.z > kant - ut ? -1 : h.z < land - 0.7 + ut ? led.length : k;
};
/** Från plats jag till plats k i ledet. Från stranden går man ut där svamparna börjar, för längre bort är det bara vatten framför. */
const iLedet = (h: HundLage, jag: number, n: number, plats: (k: number) => Mal) => (k: number): Mal => {
  const strand = plats(jag < 0 ? -1 : n), mal = plats(k);
  return (jag < 0 || jag >= n) && k !== jag && Math.abs(h.x - strand.x) > 1.3 && nara(h, mal.x, mal.z) > 1.3 ? strand : mal;
};
/** Den som är först väntar in den andra vid en plats, så att linan mellan dem räcker när någon måste ta en omväg. */
const vantaIn = (m: Moment, z: number, [x, dar]: [number, number]): Moment => {
  const gor = (sida: number, mal: Moment['skall']) => (v: Varld, i: H): Mal | null => (v.hundar[i ? 0 : 1].z > z ? { x: x + sida, z: dar, nara: 0.5 } : mal(v, i));
  return { ...m, skall: gor(-1.2, m.skall), klibb: gor(1.2, m.klibb) };
};
/** Klocksvampen, bädden och stigen: den ena väcker ljuset, den andra bär det, och så går de tätt ihop. */
function stigen(nr: number): Moment {
  const { fran, till, kant, over: land } = STRAND, n = VAGEN.length, { klocka, badd } = SKOG.stigar[nr], [kx, kz] = klocka!, [bx, bz] = badd!;
  const gor = (min: Klass) => (v: Varld, i: H): Mal | null => {
    const s = iSkogen(v), q = s.stigar[nr], van = v.hundar[i ? 0 : 1];
    if (!s.ljus) return min === 'skall' ? { x: kx + 1.7, z: kz + 1.2, nara: 0.6, gor: q.kvar < 0.3 ? 'skall' : undefined } : { x: bx, z: bz, nara: 0.5, gor: q.kvar > 0.2 ? 'skall' : undefined };
    const jag = plats(v.hundar[i], VAGEN, kant, land), hans = plats(van, VAGEN, kant, land), hatt = iLedet(v.hundar[i], jag, n, (k) => (k < 0 ? { x: fran[0], z: fran[1], nara: 0.4 } : k >= n ? { x: till[0], z: till[1], nara: 0.5 } : { x: VAGEN[k][0], z: VAGEN[k][1], nara: 0.35 }));
    if (min === 'klibb') {
      // Den som lyser går först, men aldrig längre än ett steg före. Har den andra ramlat i vänder den om.
      if (jag === n) return hans < n - 3 ? hatt(n - 1) : { x: till[0] - 0.4, z: land - 0.9, nara: 0.4 };
      return hans < jag - 2 ? hatt(jag - 1) : hans < jag - 1 || (jag < 0 && nara(van, fran[0], fran[1]) > 3) ? hatt(jag) : hatt(jag + 1);
    }
    if (jag === n) return hatt(n);
    const nasta = q.hattar[jag + 1];
    return (jag + 1 < hans || hans === n) && (jag + 1 === n || nasta.niva > 0.8) ? hatt(jag + 1) : jag < 0 ? { x: fran[0] - 0.5, z: fran[1], nara: 0.4 } : hatt(jag);
  };
  return { id: 'stigen', scen: 0, x: -2, z: -29, klar: (v) => over(v, land), skall: gor('skall'), klibb: gor('klibb') };
}
/** Sida vid sida över den andra mossen: ingen går mer än ett steg före den andra. */
function leden(nr: number): Moment {
  const { kant, over: land } = ROTEN, n = LED.skall.length;
  /** Raden där hunden är. fel: den har hamnat på den andras led. */
  const iLed = (h: HundLage, eget: [number, number][], annat: [number, number][]) => {
    const k = plats(h, eget, kant, land), fel = !!eget[k] && nara(h, ...eget[k]) > 1.2;
    return { k: fel ? plats(h, annat, kant, land) : k, fel };
  };
  /** Här är det så nära mellan leden att man kommer rakt över. */
  const smalt = (k: number) => !!LED.skall[k] && Math.hypot(LED.skall[k][0] - LED.klibb[k][0], LED.skall[k][1] - LED.klibb[k][1]) < 3.5;
  /** Nästa rad för den som är fel: rakt över till det egna ledet, eller dit där det går, helst åt vännens håll. */
  const hem = (rad: number, van: number) => { const mot = van > rad ? 1 : -1; return smalt(rad) ? rad : smalt(rad + mot) || !smalt(rad - mot) ? rad + mot : rad - mot; };
  const gor = (min: Klass) => (v: Varld, i: H): Mal => {
    const h = v.hundar[i], mitt = LED[min], annat = LED[min === 'skall' ? 'klibb' : 'skall'], { k: jag, fel } = iLed(h, mitt, annat), van = iLed(v.hundar[i ? 0 : 1], annat, mitt);
    const till = iLedet(h, jag, n, (k) => (k < 0 ? { x: mitt[0][0], z: kant + 0.9, nara: 0.4 } : k >= n ? { x: mitt[n - 1][0], z: land - 1.1, nara: 0.4 } : { x: mitt[k][0], z: mitt[k][1], nara: 0.35 }));
    const vaken = (led: [number, number][], k: number) => !led[k] || (iSkogen(v).stigar[nr].hattar.find((q) => Math.hypot(q.h.x - led[k][0], q.h.z - led[k][1]) < 0.3)?.niva ?? 1) > 0.8;
    const steg = (k: number) => till(vaken(mitt, k) ? k : jag);
    if (fel) {
      const k = hem(jag, van.k), led = k === jag ? mitt : annat;
      return led[k] && vaken(led, k) ? { x: led[k][0], z: led[k][1], nara: 0.35 } : { x: h.x, z: h.z };
    }
    if (van.fel) {
      // Håll dig en rad bortom svampen den ska till, och lite närmare den, så att ljuset räcker och ingen är i vägen.
      const k = hem(van.k, jag), fram = jag < van.k ? -1 : 1, rad = (Math.sign(k - van.k) === fram ? k : van.k) + fram, dit = steg(jag + Math.sign(rad - jag)), [x, z] = (k === van.k ? annat : mitt)[k] ?? [dit.x, dit.z], l = Math.hypot(x - dit.x, z - dit.z) || 1;
      return { x: dit.x + ((x - dit.x) / l) * 0.5, z: dit.z + ((z - dit.z) / l) * 0.5, nara: 0.2 };
    }
    return steg(min === 'klibb' ? (van.k < jag - 1 ? jag - 1 : van.k < jag ? jag : jag + 1) : jag <= van.k ? jag + 1 : jag);
  };
  return { id: 'leden', scen: 0, x: 0, z: -68, klar: (v) => over(v, land), skall: gor('skall'), klibb: gor('klibb') };
}
/** En bärnstensstam: den stora klättrar, och den lilla springer under och tänder nästa grepp. Sedan går de över bron av kåda. */
function klattra(id: string, scen: number, land: number, z?: number): Moment[] {
  const stam = (v: Varld) => iSkogen(v).stam(id);
  const d = SKOG.stammar.find((q) => q.id === id)!, bro = d.bro;
  return [
    {
      id, scen, x: d.fot[0], z: z ?? d.fot[1], direkt: true, klar: (v) => stam(v).klar,
      skall: (v) => {
        const q = stam(v), [x, z] = q.s.under[Math.min(q.tanda, q.s.under.length - 1)];
        // Den tänder bara nästa grepp, när den som klättrar behöver det.
        return { x, z, nara: 0.5, gor: q.fas === 'sitter' && q.tanda <= q.pa + 1 && q.tanda < q.s.grepp.length ? 'skall' : undefined };
      },
      klibb: (v) => { const q = stam(v); return q.flode >= 0 ? { x: q.s.ned[0], z: q.s.ned[1], nara: 0.5 } : { x: d.fot[0], z: d.fot[1], nara: 0.6, gor: 'skall' }; },
    },
    ...(bro ? [{ id: `${id}bro`, scen, x: bro.fran[0], z: bro.fran[2], direkt: true, klar: (v: Varld) => over(v, land), skall: overBron(bro, -0.4), klibb: overBron(bro, 0.4) }] : []),
  ];
}
const overBron = ({ fran, till, b }: NonNullable<Stam['bro']>, sida: number) => (v: Varld, i: H): Mal => {
  const h = v.hundar[i], dx = till[0] - fran[0], dz = till[2] - fran[2], l = Math.hypot(dx, dz), rx = dx / l, rz = dz / l, fram = (h.x - fran[0]) * rx + (h.z - fran[2]) * rz, ut = (h.x - fran[0]) * -rz + (h.z - fran[2]) * rx;
  // Ställ dig rakt framför bron först, och följ den sedan. Bredvid den, på samma strand, är det bara vatten framför.
  if ((fram < 0.4 && Math.abs(ut - sida) > 0.35) || (h.z > fran[2] - 1.2 && Math.abs(ut) > b / 2 - 0.1)) return { x: fran[0] - rx * 0.5 - rz * sida, z: fran[2] - rz * 0.5 + rx * sida, nara: 0.2 };
  return { x: till[0] + rx * 1.8 - rz * sida, z: till[2] + rz * 1.8 + rx * sida, nara: 0.4 };
};
/** Två svärmar till två lyktor. Den som är framme först håller sin svärm i rörelse utanför lyktan tills den andra är nära sin. mitt är mellan svärmarna och porten: datorns hund hämtar sin svärm även när spelaren redan väntar vid en lykta. */
function lysa(nr: number, scen: number, mitt: number): Moment {
  const p = SKOG.par[nr], z = p.svarmar[0][1] - 4;
  const lyktan = (v: Varld, i: H, min: Klass, q: ParLage): number => {
    if (p.vem) return p.vem.indexOf(min);
    const van = v.hundar[i ? 0 : 1], hans = q.svarmar.find((k) => k.foljer === (i ? 0 : 1)), iLykta = q.svarmar.find((k) => k.lykta >= 0), egen = min === 'skall' ? 0 : 1;
    if (iLykta) return nara(v.hundar[i], p.lyktor[iLykta.lykta].x, p.lyktor[iLykta.lykta].z) < 3.5 ? iLykta.lykta : 1 - iLykta.lykta;
    if (!hans || Math.abs(van.x) < 2) return egen;
    return van.x < 0 ? 1 : 0;
  };
  const gor = (min: Klass) => (v: Varld, i: H): Mal => {
    const s = iSkogen(v), q = s.par[nr], h = v.hundar[i], van = v.hundar[i ? 0 : 1], n = lyktan(v, i, min, q), l = p.lyktor[n], annan = p.lyktor[1 - n], min_ = q.svarmar.find((k) => k.foljer === i);
    if (q.svarmar.some((k) => k.lykta === n)) return { x: l.x * 0.86, z: l.z + 2.6, nara: 0.8 };
    if (!min_) {
      const lediga = q.svarmar.filter((k) => k.foljer < 0 && k.lykta < 0), [a, b] = [...lediga].sort((c, d) => Math.abs(c.x - l.x) - Math.abs(d.x - l.x));
      const val = b && nara(van, a.x, a.z) < Math.min(3, nara(h, a.x, a.z)) ? b : a;
      if (!val) return { x: h.x, z: h.z };
      // Spring igenom svärmen, så att de märker hunden.
      return { x: val.x + Math.sin(v.stegNr / 14) * 0.9, z: val.z + Math.cos(v.stegNr / 14) * 0.9, nara: 0.1 };
    }
    const deras = q.svarmar.find((k) => k.lykta === 1 - n || (k.foljer === (i ? 0 : 1) && Math.hypot(k.x - annan.x, k.z - annan.z) < 7));
    if (deras) return { x: l.x, z: l.z + (l.over || l.nara < 1.5 ? 0 : 1.2), nara: 0.3 };
    const mot = Math.atan2(q.svarmar[0].hem[0] / 2 - l.x, z - l.z), vantar = [l.x + Math.sin(mot) * 5.6, l.z + Math.cos(mot) * 5.6], a = v.stegNr / 17;
    return { x: vantar[0] + Math.sin(a) * 1.2, z: vantar[1] + Math.cos(a) * 1.2, nara: 0.1 };
  };
  return { id: p.id, scen, x: 0, z: mitt, nara: 13, klar: (v) => iSkogen(v).par[nr].oppen >= 0.6, skall: gor('skall'), klibb: gor('klibb') };
}
/** Lyktblomman vid bäcken: den lilla hämtar svärmen i fickan bland rötterna, och den stora håller ner blomman så att de kan flyga in. */
function blomman(nr: number, scen: number): Moment {
  const p = SKOG.par[nr], l = p.lyktor[0], { x, z, dorr } = FICKAN;
  return {
    id: p.id, scen, x: 0, z: -250, nara: 13, klar: (v) => iSkogen(v).par[nr].oppen >= 1,
    skall: (v, i) => {
      const q = iSkogen(v).par[nr], h = v.hundar[i], inne = h.x < dorr - 0.3 && Math.abs(h.z - z) < 2.4, utanfor = { x: dorr + 1.7, z, nara: 0.3 }, iDorren = Math.abs(h.z - z) < 0.5 && h.x < dorr + 2.2;
      if (q.klar) return { x: BACK.x - 0.4, z: BACK.fran + 1.4, nara: 0.4 };
      if (q.svarmar[0].foljer === i) return inne || (iDorren && h.x < dorr + 1.2) ? utanfor : { x: l.x - 0.6 + Math.sin(v.stegNr / 15) * 0.7, z: l.z + 1 + Math.cos(v.stegNr / 15) * 0.7, nara: 0.1 };
      return inne || iDorren ? { x: x + 0.6 + Math.sin(v.stegNr / 14) * 0.9, z, nara: 0.1 } : utanfor;
    },
    klibb: (v) => { const q = iSkogen(v).par[nr]; return q.klar ? { x: BACK.x + 0.5, z: BACK.fran + 1.4, nara: 0.4 } : { x: 10.6, z: -252.6, nara: 0.5, gor: q.svarmar[0].foljer >= 0 || q.svarmar[0].lykta >= 0 ? 'hall' : undefined }; },
  };
}
/** De smyger en i taget, från märke till märke. Rör sig den andra stannar datorns hund genast. */
function smyga(): Moment {
  const gor = (min: Klass, sida: number) => (v: Varld, i: H): Mal | null => {
    const s = iSkogen(v), u = s.uggla, h = v.hundar[i], van = v.hundar[i ? 0 : 1], jag = { x: h.x, z: h.z }, start = { x: sida * 2.4, z: UGGLA.zon + 1.2, nara: 0.5 }, inne = s.smyger(h);
    if (u.lage !== 'sover') return u.lage === 'tittar' ? jag : null;
    const [x, z, vem] = UGGLA.spar[u.tur] ?? [];
    // Rör sig vännen hela tiden tar datorns hund några steg i taget. Så kort stund bryr hon sig inte om, och snart är det vännens tur igen.
    const tassar = v.auto[i] && v.stegNr % 72 < 18;
    if (s.redoAttVacka()) return min === 'skall' ? { ...jag, gor: 'skall' } : jag;
    // Någon har lämnat sin plats på grenen: gå tillbaka dit, en i taget.
    const eget = UGGLA.spar.at(min === 'skall' ? -2 : -1)!;
    if (x === undefined) return nara(h, eget[0], eget[1]) > 1 && (stilla(van) || tassar) ? { x: eget[0], z: eget[1], nara: 0.35 } : jag;
    if (vem !== min) return inne ? jag : start;
    return !stilla(van) && !tassar && (s.smyger(van) || van.z > UGGLA.zon + 3) ? (inne ? jag : start) : { x, z: z!, nara: 0.3 };
  };
  // Från första steget in i gläntan smyger datorns hund bara när det är dess tur. Följde den efter spelaren skulle båda röra sig samtidigt.
  return { id: 'smyga', scen: 3, z: -297, nara: 20, direkt: true, klar: (v) => ['vaknar', 'flyger', 'hemma'].includes(iSkogen(v).uggla.lage), skall: gor('skall', -1), klibb: gor('klibb', 1) };
}
const UTRULLAD: NonNullable<Stam['bro']> = { fran: [BACK.x, 0.1, BACK.fran + 0.4], till: [BACK.x, 0.1, BACK.till - 0.4], b: 2.2 };
/** Guldbenen: sidospår som båda behövs för. */
const benen: Moment[] = [
  {
    id: 'fallet', scen: 1, x: FALL.x, z: FALL.z + 1, extra: true, klar: (v) => v.ben.has(0),
    skall: (v, i) => { const { fall } = iSkogen(v), h = v.hundar[i]; return fall.oppen > 0.7 ? { x: FALL.x, z: FALL.z - 2.5, nara: 0.2 } : { x: FALL.x, z: FALL.z + 1.6, nara: 0.4, gor: fall.syns < 0.5 && h.z > FALL.z ? 'skall' : undefined }; },
    klibb: (v) => ({ x: -6.2, z: -98.8, nara: 0.5, gor: iSkogen(v).fall.syns > 0 ? 'hall' : undefined }),
  },
  { ...klattra('boken', 1, 0)[0], extra: true, x: BOKEN.x, z: BOKEN.z, klar: (v) => v.ben.has(1), skall: (v) => { const q = iSkogen(v).stam('boken'); return { x: BOKEN.mitt[0], z: BOKEN.mitt[1], nara: 0.5, gor: q.fas === 'sitter' && q.lyser < 0.4 ? 'skall' : undefined }; } },
  (() => {
    const { x, z } = SKOG.paraply, pa = (sida: number) => (v: Varld, i: H): Mal => (iSkogen(v).paraply.oppen >= 1 ? (i ? { x: x + 3, z: z + 1.5 } : { x, z, nara: 0.4 }) : { x: x + sida * 0.55, z, nara: 0.12 });
    return { id: 'paraplyn', scen: 2, x, z, extra: true, klar: (v: Varld) => v.ben.has(2), skall: pa(-1), klibb: pa(1) };
  })(),
];
const ylar = (mal: Moment['skall']) => (v: Varld, i: H): Mal | null => (v.utanFramsteg > 4 ? { x: v.hundar[i].x, z: v.hundar[i].z, gor: 'skall' } : mal(v, i));
const moment: Moment[] = [
  lianen(),
  stigen(1),
  leden(2),
  benen[0],
  ...klattra('stam1', 1, -130.2, -112),
  benen[1],
  ...klattra('stam2', 1, -176, -148).map((m, n) => (n ? m : vantaIn(m, -141, [-4, -145]))),
  lysa(0, 2, -195),
  benen[2],
  // Högst 14 m från guldbenet före, annars hoppar testernas hundar över det.
  lysa(1, 2, -229),
  vantaIn(blomman(2, 2), -242.5, [0, -245]),
  { id: 'backen', scen: 2, x: BACK.x, z: BACK.fran, direkt: true, klar: (v) => over(v, BACK.till - 1), skall: overBron(UTRULLAD, -0.4), klibb: overBron(UTRULLAD, 0.5) },
  smyga(),
  { id: 'flyget', scen: 3, z: -360, klar: (v) => iSkogen(v).uggla.lage === 'hemma', skall: () => null, klibb: () => null },
  // Står de i vägen för varandra bredvid mössan ylar de där de är.
  ...fynd('mossan', 3, MOSSA.z, MOSSA.x).map((m) => (m.id === 'ylet' ? { ...m, skall: ylar(m.skall), klibb: ylar(m.klibb) } : m)),
];

export const bokskogen = tomBana({
  id: 'bokskogen', miljo: 'skog', namn: 'Lysande bokskogen', nr: 'Kapitel 3', nasta: { nr: 'Kapitel 4', namn: 'Korallrevet' }, bredd: BREDD, zMin: -434, zMax: 10,
  scener: ['Stigen', 'Rotlabyrinten', 'Dimgläntan', 'Jätteugglan'],
  block: [
    mark(11, STRAND.kant), mark(STRAND.over, ROTEN.kant), mark(ROTEN.over, -120), mark(-129, DAMM.z0),
    { x: (DAMM.x0 - 14) / 2, topp: 0, z: (DAMM.z0 + DAMM.z2) / 2, b: DAMM.x0 + 14, h: 3, d: DAMM.z0 - DAMM.z2, typ: 'mark' }, { x: (DAMM.x0 + 14) / 2, topp: 0, z: (DAMM.z1 + DAMM.z2) / 2, b: 14 - DAMM.x0, h: 3, d: DAMM.z1 - DAMM.z2, typ: 'mark' },
    // Dammens inre hörn är runda.
    ...[DAMM.z0, DAMM.z1].map((z, i): Block => ({ x: DAMM.x0 + 0.33, topp: 0, z: z + (i ? 0.33 : -0.33), b: 2.15, h: 3, d: 1.5, typ: 'osynlig', vrid: i ? Math.PI / 4 : -Math.PI / 4 })),
    mark(-175, BACK.fran), mark(BACK.till, -331), mark(-405, -441),
    ...snar(PORT.z), ...tvars(ROTEN.z, ROTEN.topp, ROTEN.d, -14, 14, [(ROTEN.hal[0] + ROTEN.hal[1]) / 2], ROTEN.hal[1] - ROTEN.hal[0], 2.3),
    ...KLIPPA, ...ramp(), ...bo(BOKEN.x, BOKEN.z), ...ROTTER.flatMap((q) => tvars(q.z, 1.05, 1.1, q.x0, q.x1, q.hal, 1.5, 1.05)),
    ...BEN.map((x): Block => ({ x, topp: 2.4, z: (DAMM.z1 + DAMM.z2) / 2, b: 0.9, h: 2.6, d: DAMM.z1 - DAMM.z2, typ: 'hal' })),
    ...LYKTOR.flatMap((q) => (q.port ? snar(q.port.z, 1, 1.3) : [])), ...bo(HIDET.x, HIDET.z), HALL, ...ficka(),
    { x: 0, topp: 6, z: UGGLA.z - 2, b: 28, h: 6.5, d: 1, typ: 'osynlig' },
  ],
  runda: [
    // Stammarna som står på banan. De andra står utanför kanten. Där ugglan landar är det fritt, så att vingarna får plats.
    ...([[-11.6, -2.5, 1.1], [11.4, -12.4, 1.2], [12.6, -29.5, 1], [-12.7, -24.6, 0.9], [12.4, -105.6, 1.1], [STAM1.grepp[0][0] + 0.2, -118.4, 1.15], [-12.2, -130.4, 1], [-8.9, -159.7, 1.6], [-12.4, -180.6, 1.1], [12, -183, 1.2], [-12.6, -235.8, 0.9], [13, -219.6, 0.8], [-12, -273, 1.2], [12.6, -282, 1], [-12.4, -306, 1.2], [12.2, -309, 1.1], [8.2, -432, 1]] as const).map(([x, z, r]) => ({ typ: 'bok' as const, x, z, r, h: 12 })),
    { typ: 'bok', x: -7.2, z: UGGLA.z - 0.6, r: 2.5, h: 12 }, { typ: 'bok', x: 7.4, z: UGGLA.z - 1, r: 2.6, h: 12 },
  ],
  godis,
  ben: [{ x: FALL.x, y: 0.7, z: FALL.z - 2.7 }, { x: 9.8, y: 8, z: BOKEN.z - 0.2 }, { x: SKOG.paraply.x, y: 0.55, z: SKOG.paraply.z }],
  skalar: [
    // En per ö.
    { x: 0, y: 0, z: 3, scen: 0 }, { x: 2.5, y: 0, z: -93, scen: 1 }, { x: -2.7, y: 0, z: -179, scen: 2 }, { x: -2.5, y: 0, z: -270, scen: 3 }, { x: 2.5, y: 0, z: -416.5, scen: 3 },
  ],
  sak: { ...MOSSA, typ: 'mossa' }, vissling: 2,
  egna: skogen(SKOG, [{ id: 'lianen', z: PORT.z }, { id: 'stigen', z: -46 }, { id: 'stam1', z: -124 }, { id: 'stam2', z: -168 }, { id: 'lyktor1', z: -206 }, { id: 'lyktor2', z: -241 }, { id: 'lyktor3', z: -264 }, { id: 'ugglan', z: -360 }]),
  moment,
});
/** Måtten som bilden och testerna behöver. */
export const SKOGEN = { ...SKOG, STENAR, LYKTFOT, PORT, STRAND, VAGEN, LED, ROTEN, KLIPPA, RAMP, BOKEN, BOKROT, ROTTER, BEN, DAMM, HIDET, HALL, FICKAN, BACK, STAM1, STAM2 };
