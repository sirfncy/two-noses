import { tomBana, type Godis, type Mal, type Moment } from '../regler/bana';
import type { Varld } from '../regler/varld';
import { blomvag, bo, BREDD, hack, HYLLA, hylla, knuffa, mark, over, rad, vid, type H } from './delar';

/**
 * Värld 1: Jätteträdgården. Den ena öppnar, den andra håller kvar.
 * Allt ligger längs -z. Vattnet mellan markbitarna är för brett att hoppa över.
 */
// ---------- Godis: 25 per scen, 13 + 9 + 3 (synliga, omväg, gömda) eller nära det ----------
// Ordningen får inte ändras: sparningen pekar ut godiset med dess nummer.
const godis: Godis[] = [
  // 1. Gräsdjungeln
  ...rad(0, 4, -3, -12, (i) => Math.sin(i * 1.3) * 1.5), vid(0, -0.5, 1, -17.5), vid(0, 0.5, 1, -20.9), ...rad(0, 2, -26.6, -32.5, (i) => (i ? 0 : 1)),
  vid(0, 1.3, 1.6, -41.4), vid(0, -1.3, 1.6, -44.6), ...rad(0, 3, -54, -70, (i) => i - 1),
  vid(0, 10, HYLLA[0] + 0.7, -7), vid(0, 10, HYLLA[1] + 0.7, -10.2), vid(0, -11, 0.7, -9), ...[-1, 0, 1].map((i) => vid(0, 10.5 + i, 0.7, -57 - Math.abs(i) * 0.5)), vid(0, -10, HYLLA[0] + 0.7, -55), vid(0, -10, HYLLA[1] + 0.7, -58.2), vid(0, -12, 0.7, -32),
  vid(0, 12, 0.7, -27, { dold: true }), vid(0, -5.5, 0.7, -67, { jord: true }), vid(0, 4.5, 0.7, -12, { jord: true }),
  // 2. Grönsakslandet
  ...rad(1, 2, -73, -75, (i) => i), vid(1, 0.9, 1, -80), vid(1, -0.9, 1, -83), vid(1, 0.9, 1, -86), ...rad(1, 3, -92, -97, (i) => 2 - i), ...rad(1, 2, -103, -106, (i) => 2 - i * 2), vid(1, 0, 1.1, -126), ...rad(1, 2, -140, -146, (i) => i * 2 - 1),
  ...[-1, 0, 1].map((i) => vid(1, -10.5 + i, 0.7, -93 - Math.abs(i) * 0.5)), vid(1, 10.5, HYLLA[0] + 0.7, -104), vid(1, 10.5, HYLLA[1] + 0.7, -107.2), vid(1, 12, 0.7, -75), vid(1, -12, 0.7, -111), vid(1, 11, HYLLA[0] + 0.7, -142), vid(1, 11, HYLLA[1] + 0.7, -145.2),
  vid(1, 9, 0.7, -97.2, { jord: true }), vid(1, -8, 0.7, -141.5, { under: 'sten' }), vid(1, 7.8, 0.7, -75.3, { jord: true }),
  // 3. Vattenkannan
  // Bågen över hoppsvampen visar vägen. En ensam hund når det första benet, tillsammans når de resten och kommer över gräset.
  vid(2, -2, 0.7, -151), vid(2, 0, 2.9, -157.6), vid(2, 0, 5.5, -159.2), vid(2, 0, 6.9, -161), vid(2, -5, 0.7, -164), vid(2, 5, 0.7, -164), vid(2, -2.6, 1.8, -173.5), vid(2, 0, 2.85, -176.6), vid(2, 2.6, 3.9, -180.1), ...rad(2, 3, -184.5, -188, (i) => i - 1, 4.9),
  vid(2, -11, HYLLA[0] + 0.7, -153), vid(2, -11, HYLLA[1] + 0.7, -156.2), vid(2, 12, 0.7, -152), vid(2, 9, 4.9, -186), vid(2, -9, 4.9, -186), vid(2, 11, 4.9, -190), vid(2, -11, 4.9, -190), vid(2, 11, HYLLA[0] + 0.7, -172), vid(2, 11, HYLLA[1] + 0.7, -175.2),
  vid(2, -11, 0.7, -181.2, { dold: true }), vid(2, 9.5, 0.7, -159, { jord: true }), vid(2, -10, 0.7, -166, { dold: true }), vid(2, 12, 4.9, -196, { dold: true }),
  // 4. Humlan: i luften och där den landar
  vid(3, -4, 7, -212), vid(3, -2, 6.5, -219), vid(3, 0, 6.5, -226), vid(3, 2, 7, -233), vid(3, 4.5, 8, -240), vid(3, 0, 9.5, -247), vid(3, -3, 10, -254), vid(3, 4, 5.8, -268), vid(3, 2, 9, -275), vid(3, 0, 11, -282), ...rad(3, 2, -321, -325, (i) => i * 2 - 1),
  vid(3, 6, 10, -219), vid(3, -6, 11, -233), vid(3, 5, 6, -254), vid(3, -5, 6, -275), vid(3, 10, HYLLA[0] + 0.7, -321), vid(3, 10, HYLLA[1] + 0.7, -324.2), ...[-1, 1].map((i) => vid(3, -10.5 + i * 0.8, 0.7, -326)),
  vid(3, 12, 0.7, -334, { dold: true }), vid(3, -12, 0.7, -333, { dold: true }), vid(3, 7, 0.7, -337, { dold: true }), vid(3, 5, 0.7, -323.5, { jord: true }), vid(3, -5, 0.7, -336.5, { jord: true }),
];

// ---------- Momenten i ordning ----------
/** Hoppsvampen, och gräset som är för högt för att ta sig över på något annat sätt. */
const SVAMP = { x: 0, z: -157.6 }, GRASMUR = -160.8;
/** Hundarnas var sin platta vid vattenkannan. */
const PLATTOR = [{ x: -8.7, z: -169.6, r: 1.35, vem: 'liten' }, { x: -5.3, z: -170.6, r: 1.55, vem: 'stor' }] as const;
const moment: Moment[] = [
  { ...blomvag('blommorna', 0, -15, -24, ['a1', 'a2'], 6) },
  { id: 'droppen', scen: 0, z: -29, klar: (v) => v.tung('droppe').klar, skall: () => ({ x: 4, z: -27.5 }), klibb: (v, i) => knuffa(v, i, 'droppe') },
  { ...blomvag('bagen', 0, -36, -50, ['b1', 'b2', 'b3', 'b4'], 7) },
  { id: 'droppen2', scen: 0, z: -61, klar: (v) => v.tung('droppe2').klar, skall: () => ({ x: 4, z: -59 }), klibb: (v, i) => knuffa(v, i, 'droppe2') },
  {
    id: 'tulpanen', scen: 0, z: -29, x: -9, extra: true, klar: (v) => v.ben.has(0),
    skall: (v) => (v.blomma('tulpan').haller ? { x: -9, z: -27.8, nara: 0.2 } : v.hundar[v.med('klibb')].hallerFormaga ? { x: -7.4, z: -26, gor: 'skall', nara: 1 } : { x: -7.4, z: -26 }),
    klibb: () => ({ x: -10.8, z: -26.8, gor: 'hall', nara: 1 }),
  },
  {
    id: 'artskidan', scen: 1, z: -78, klar: (v) => v.tung('arta').klar,
    skall: (v, i) => {
      const h = v.hundar[i], b = v.blomma('c1');
      // Framme hos grodan: skäll på den, så välter den ärtskidan.
      if (h.z < -87.6) return { x: 5.6, z: -92.4, gor: 'skall', nara: 1.5 };
      if (h.z < -78) { const n = ['c1', 'c2', 'c3'].map((q) => v.blomma(q)).find((q) => h.z > q.b.z + 0.5); return n ? { x: n.b.x + n.dx, z: n.b.z, nara: 0.4 } : { x: 0, z: -90 }; }
      if (b.haller) return { x: b.b.x + b.dx, z: -80, nara: 0.4 };
      return v.hundar[v.med('klibb')].fast ? { x: 0.3, z: -77, gor: 'skall', nara: 0.7 } : { x: 0.3, z: -77 };
    },
    klibb: () => ({ x: -2.4, z: -75.6, gor: 'hall', nara: 1.2 }),
  },
  { id: 'over-bron', scen: 1, z: -84, klar: (v) => over(v, -88.6), skall: (v, i) => (v.hundar[i].z < -89 ? null : v.hundar[i].z > -78.8 && Math.abs(v.hundar[i].x - 4) > 0.8 ? { x: 4, z: -77 } : { x: 4, z: -90 }), klibb: (v, i) => (v.hundar[i].z < -89 ? null : v.hundar[i].z > -78.8 && Math.abs(v.hundar[i].x - 4) > 0.8 ? { x: 4, z: -77 } : { x: 4, z: -90 }) },
  {
    id: 'porten', scen: 1, z: -100, klar: (v) => v.portar[0].last,
    skall: (v, i) => { const h = v.hundar[i]; return h.z > -98 && Math.abs(h.x + 5) > 0.3 ? { x: -5, z: -98, nara: 0.25 } : h.z > -101.5 ? { x: -5, z: -102.2, nara: 0.4 } : { x: -1, z: -105 }; },
    klibb: (v, i) => (v.portar[0].oppen || v.hundar[i].z < -99 ? { x: 4, z: -103.5 } : { x: 4, z: -98 }),
  },
  { id: 'krukan', scen: 1, z: -109, klar: (v) => v.tung('kruka').klar, skall: () => ({ x: -3.5, z: -112 }), klibb: (v, i) => knuffa(v, i, 'kruka') },
  (() => {
    // Så fort båten ligger i hoppar datorns hund ombord. När båda är på åker den av sig själv.
    const ombord = (sida: number) => (v: Varld, i: H): Mal | null => {
      const h = v.hundar[i];
      if (h.ombord) return null;
      if (v.tung('kruka').over >= 1) return { x: sida, z: -138 };
      return h.z > -113.2 && Math.abs(h.x) > 0.9 ? { x: sida * 0.55, z: -113, nara: 0.3 } : { x: sida * 0.55, z: -116, nara: 0.2 };
    };
    return { id: 'baten', scen: 1, z: -114, direkt: true, klar: (v: Varld) => over(v, -136.4), skall: ombord(-1), klibb: ombord(1) };
  })(),
  (() => {
    // En ensam hund når inte över gräset. Har båda studsat ihop kastar svampen högt för alla efter det.
    const over_ = (sida: number) => (v: Varld, i: H): Mal | null => {
      const h = v.hundar[i];
      if (h.z < GRASMUR - 0.9) return null;
      if (!h.paMarken && (h.y > 3.2 || h.vy > 15)) return { x: sida * 1.2, z: GRASMUR - 3.6 };
      return { x: SVAMP.x + sida * 0.45, z: SVAMP.z, nara: 0.15 };
    };
    return { id: 'svampen', scen: 2, z: SVAMP.z, klar: (v: Varld) => over(v, GRASMUR - 0.8), skall: over_(-1), klibb: over_(1) };
  })(),
  (() => {
    // Var och en vattnar sin egen morot från sin egen platta, och den sista gräver de fram tillsammans.
    const min = (vem: 'liten' | 'stor', sida: number) => (v: Varld): Mal => {
      const p = PLATTOR.find((q) => q.vem === vem)!, egen = v.morotter.find((q) => q.m.hur === vem)!, sist = v.morotter.find((q) => q.m.hur === 'grav')!;
      if (egen.vuxen < 1) return { x: p.x, z: p.z, nara: 0.4 };
      return sist.vuxen < 1 ? { x: sist.m.x + sida * 1.1, z: sist.m.z + 1.45, gor: 'skall', nara: 0.4 } : { x: -2.6, z: -167.6 };
    };
    return { id: 'morotterna', scen: 2, z: -169, klar: (v: Varld) => v.morotter.every((m) => m.vuxen >= 1), skall: min('liten', -1), klibb: min('stor', 1) };
  })(),
  (() => {
    const upp = (v: Varld, i: H): Mal | null => {
      const h = v.hundar[i];
      if (h.y > 4 && h.z < -183.3) return null;
      const steg: [number, number, number][] = [[-2.6, -173.5, 1.04], [0, -176.6, 2.08], [2.6, -180.1, 3.13]];
      const n = steg.findIndex(([, , t]) => h.y < t - 0.2);
      if (n === 0 && h.z < -172.5 && Math.hypot(h.x + 2.6, h.z + 173.5) > 2.2) return { x: -5, z: -170.5 }; // nere på marken bakom: gå runt
      if (n === 0) return h.z > -170 && Math.abs(h.x + 2.6) > 1 ? { x: -2.6, z: -170.5, nara: 0.5 } : { x: -2.6, z: -173.5, nara: 0.3 };
      return n < 0 ? { x: 2.6, z: -185 } : { x: steg[n][0], z: steg[n][1], nara: 0.3 };
    };
    return { id: 'trappan', scen: 2, z: -176, klar: (v: Varld) => v.hundar.every((h) => (h.y > 4 && h.z < -183.3) || h.ombord) || v.humla.framme || v.humla.flyger, skall: upp, klibb: upp };
  })(),
  {
    id: 'tunga-krukan', scen: 2, z: -167, x: 10.5, extra: true, klar: (v) => v.ben.has(1),
    skall: (v, i) => (v.tung('kruka2').klar ? { x: 10.5, z: -167 } : knuffa(v, i, 'kruka2', -0.7)),
    klibb: (v, i) => (v.tung('kruka2').klar ? { x: 10.5, z: -167 } : knuffa(v, i, 'kruka2', 0.7)),
  },
  { id: 'ombord', scen: 3, z: -194, klar: (v) => v.humla.flyger || v.humla.framme, skall: () => ({ x: 0, z: -194, nara: 0.1 }), klibb: () => ({ x: 0, z: -194, nara: 0.1 }) },
  // Under flygningen styr kompisen mot nästa öppning, se kompis.ts.
  { id: 'flygningen', scen: 3, z: -252, klar: (v) => v.humla.framme, skall: () => null, klibb: () => null },
  { id: 'handsken', scen: 3, z: -330, klar: (v) => v.sakHittad, skall: () => ({ x: -1.6, z: -328.5 }), klibb: () => ({ x: 1.6, z: -328.5 }) },
  { id: 'ylet', scen: 3, z: -330, klar: (v) => v.klar, skall: () => ({ x: -1.6, z: -328.5, gor: 'skall', nara: 2.5 }), klibb: () => ({ x: 1.6, z: -328.5, gor: 'skall', nara: 2.5 }) },
];

export const tradgarden = tomBana({
  id: 'tradgarden', namn: 'Jätteträdgården', nr: 'Kapitel 1', nasta: { nr: 'Kapitel 2', namn: 'Storbygget' }, bredd: BREDD, zMin: -340.4, zMax: 10,
  scener: ['Gräsdjungeln', 'Grönsakslandet', 'Vattenkannan', 'Humlan'],
  block: [
    mark(11, -15), mark(-24, -36), mark(-50, -78), mark(-88, -114), mark(-136, -183), mark(-183, -198, 4.2), mark(-312, -347),
    ...hack(-30, [-1.7, 1.7]), ...hack(-62, [-1.7, 1.7]),
    ...hack(-100, [-5.6, -4.4], [2.5, 5.5]), { x: -5, topp: 5, z: -100, b: 1.2, h: 5.5, d: 1, typ: 'hal' }, ...hack(GRASMUR),
    hylla(10, -7, HYLLA[0]), hylla(10, -10.2, HYLLA[1]), hylla(-10, -55, HYLLA[0]), hylla(-10, -58.2, HYLLA[1]),
    hylla(10.5, -104, HYLLA[0]), hylla(10.5, -107.2, HYLLA[1]), hylla(11, -142, HYLLA[0]), hylla(11, -145.2, HYLLA[1]),
    hylla(-11, -153, HYLLA[0]), hylla(-11, -156.2, HYLLA[1]), hylla(11, -172, HYLLA[0]), hylla(11, -175.2, HYLLA[1]), hylla(10, -321, HYLLA[0]), hylla(10, -324.2, HYLLA[1]),
    ...bo(10.5, -57), ...bo(-10.5, -93), ...bo(-10.5, -326),
  ],
  blommor: [
    { id: 'a1', x: -0.5, y: 0.1, z: -17.5, r: 1.05, tid: 6 }, { id: 'a2', x: 0.5, y: 0.1, z: -20.9, r: 1.05, tid: 6, vackare: 'klibb' },
    { id: 'b1', x: -0.9, y: 0.2, z: -38.3, r: 1.05, tid: 7 }, { id: 'b2', x: 1.3, y: 0.7, z: -41.4, r: 1.05, tid: 7, vackare: 'klibb' }, { id: 'b3', x: -1.3, y: 0.7, z: -44.6, r: 1.05, tid: 7 }, { id: 'b4', x: 0.6, y: 0.2, z: -47.7, r: 1.05, tid: 7, vackare: 'klibb' },
    { id: 'c1', x: 0.9, y: 0.1, z: -80, r: 1, tid: 1, rot: 'rot' }, { id: 'c2', x: -0.9, y: 0.1, z: -83, r: 1, tid: 1, rot: 'rot' }, { id: 'c3', x: 0.9, y: 0.1, z: -86, r: 1, tid: 1, rot: 'rot' },
    { id: 'tulpan', x: -9, y: 0, z: -27.8, r: 0.9, tid: 1, tulpan: true },
  ],
  rotter: [{ id: 'rot', x: -2.4, z: -76.4 }],
  tunga: [
    { id: 'droppe', x: 0, z: -30, r: 1.4, h: 2.6, till: [0, -32.6], behov: 'stor', blir: 'kvar', utseende: 'sten', fri: true },
    { id: 'droppe2', x: 0, z: -62, r: 1.4, h: 2.6, till: [0, -64.6], behov: 'stor', blir: 'kvar', utseende: 'sten', fri: true },
    { id: 'arta', x: 4, z: -89.2, r: 0.7, h: 2, till: [4, -89.2], behov: 'skall', blir: 'bro', utseende: 'arta', groda: [[7.8, 0, -91.6], [6.5, 0.5, -90.4], [5.2, 0, -90]], bro: { x: 4, topp: 0.15, z: -83, b: 2.6, h: 0.5, d: 11, typ: 'bro' } },
    { id: 'kruka', x: 0, z: -109, r: 1.4, h: 2, till: [0, -116], behov: 'stor', blir: 'sten', utseende: 'bat', farja: [0, -134] },
    { id: 'sten', x: -8, z: -141.5, r: 1, h: 1.6, till: [-10.4, -141.5], behov: 'stor', blir: 'kvar', utseende: 'kruka', valfri: true, fri: true },
    { id: 'kruka2', x: 10.5, z: -167, r: 1.5, h: 2.6, till: [7.6, -167.8], behov: 'bada', blir: 'kvar', utseende: 'kruka', valfri: true, fri: true },
  ],
  portar: [{ knapp: { x: -1, z: -105, r: 1.6 }, block: { x: 4, topp: 5, z: -100, b: 3, h: 5.5, d: 0.8, typ: 'port' } }],
  kanna: {
    x: -9.7, z: -175.4, r: 2.1, plattor: [...PLATTOR],
    morotter: [{ x: -2.6, z: -173.5, r: 1.4, topp: 1.04, hur: 'liten' }, { x: 0, z: -176.6, r: 1.4, topp: 2.08, hur: 'stor' }, { x: 2.6, z: -180.1, r: 1.4, topp: 3.13, hur: 'grav' }],
  },
  humla: {
    x: 0, y: 4.6, z: -194, slut: -316, bredd: 9, yMin: 4.6, yMax: 13,
    hinder: [
      { z: -212, x: -4, y: 7, rx: 2, ry: 99, typ: 'solros' }, { z: -226, x: 0, y: 6.4, rx: 99, ry: 1.5, typ: 'ranka' }, { z: -240, x: 4.5, y: 8, rx: 2, ry: 99, typ: 'solros' },
      { z: -254, x: -3, y: 10, rx: 1.9, ry: 1.7, typ: 'tunnel' }, { z: -268, x: 4, y: 6, rx: 1.8, ry: 1.6, typ: 'tunnel' }, { z: -282, x: 0, y: 11, rx: 99, ry: 1.5, typ: 'ranka' }, { z: -296, x: -2, y: 8, rx: 1.7, ry: 1.5, typ: 'tunnel' },
    ],
  },
  godis,
  ben: [{ x: -9, y: 0.8, z: -27.8, i: 'tulpan' }, { x: 10.5, y: 0.7, z: -167, under: 'kruka2' }, { x: -2, y: 8, z: -296 }],
  skalar: [
    // En per ö.
    { x: 0, y: 0, z: 3, scen: 0 }, { x: 2.5, y: 0, z: -26, scen: 0 }, { x: 2.5, y: 0, z: -53, scen: 0 }, { x: -2.5, y: 0, z: -91, scen: 1 }, { x: 2.5, y: 0, z: -139, scen: 2 }, { x: 2.5, y: 0, z: -319, scen: 3 },
  ],
  hyss: [{ typ: 'svamp', x: -6, z: -7, r: 1.2 }, { typ: 'pol', x: 6, z: -66, r: 2.2 }, { typ: 'groda', x: 7.8, z: -91.6, r: 1 }, { typ: 'svamp', x: 7, z: -111, r: 1.2 }, { typ: 'pol', x: -7, z: -151, r: 2.4 }, { typ: 'groda', x: -7, z: -321, r: 1 }, { typ: 'svamp', ...SVAMP, r: 1.5, hopp: [2.4, 6.2] }],
  sak: { x: 0, z: -330 }, staket: -340.8,
  moment,
});
