import { tomBana, type Block, type Godis, type Mal, type Moment } from '../regler/bana';
import type { Varld } from '../regler/varld';

/**
 * Värld 1: Jätteträdgården. Den ena öppnar, den andra håller kvar.
 * Allt ligger längs -z. Vattnet mellan markbitarna är för brett att hoppa över.
 */
const BREDD = 28;
const mark = (z0: number, z1: number, topp = 0): Block => ({ x: 0, topp, z: (z0 + z1) / 2, b: BREDD, h: topp + 3, d: z0 - z1, typ: 'mark' });
const hylla = (x: number, z: number, topp: number, b = 3, d = 3): Block => ({ x, topp, z, b, h: topp + 0.5, d, typ: 'hylla' });
/** Hyllornas två steg. Kåda hoppar upp själv. Echo är mindre och når bara upp från Kådas rygg. */
const HYLLA = [1.52, 2.98] as const;
/** Tätt gräs tvärs över hela banan, med öppningar. */
function hack(z: number, ...oppningar: [fran: number, till: number][]): Block[] {
  const ut: Block[] = [];
  let x = -BREDD / 2;
  for (const [a, b] of [...oppningar, [BREDD / 2, BREDD / 2] as [number, number]]) {
    ut.push({ x: (x + a) / 2, topp: 5, z, b: a - x, h: 5.5, d: 1, typ: 'mur' });
    x = b;
  }
  return ut;
}
/** Ett litet bo vid sidan som bara den lilla hunden kommer in i. */
const bo = (x: number, z: number): Block[] => [
  { x, topp: 2.6, z: z - 2, b: 4.6, h: 3, d: 0.6, typ: 'mur' },
  { x: x - 2, topp: 2.6, z, b: 0.6, h: 3, d: 3.4, typ: 'mur' },
  { x: x + 2, topp: 2.6, z, b: 0.6, h: 3, d: 3.4, typ: 'mur' },
  // Framsidan: plankor på båda sidor och över. Bara hålet i mitten går att springa igenom.
  { x: x - 1.15, topp: 2.6, z: z + 1.8, b: 1.1, h: 3, d: 0.4, typ: 'mur' },
  { x: x + 1.15, topp: 2.6, z: z + 1.8, b: 1.1, h: 3, d: 0.4, typ: 'mur' },
  { x, topp: 2.6, z: z + 1.8, b: 1.2, h: 1.4, d: 0.4, typ: 'mur' },
  { x, topp: 1.2, z: z + 1.8, b: 1.2, h: 1.6, d: 0.4, typ: 'hal' },
];

// ---------- Godis: 25 per scen, 13 + 9 + 3 (synliga, omväg, gömda) eller nära det ----------
// Ordningen får inte ändras: sparningen pekar ut godiset med dess nummer.
const rad = (scen: number, n: number, z0: number, z1: number, x: (i: number) => number = () => 0, y = 0.7): Godis[] =>
  Array.from({ length: n }, (_, i) => ({ scen, x: x(i), y, z: z0 + ((z1 - z0) * i) / Math.max(1, n - 1) }));
const vid = (scen: number, x: number, y: number, z: number, o: Partial<Godis> = {}): Godis => ({ scen, x, y, z, ...o });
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
  ...rad(2, 4, -150, -157, (i) => (i % 2 ? 2 : -2)), vid(2, -5, 0.7, -164), vid(2, 5, 0.7, -164), vid(2, -2.6, 1.8, -173.5), vid(2, 0, 2.85, -176.6), vid(2, 2.6, 3.9, -180.1), ...rad(2, 3, -184.5, -188, (i) => i - 1, 4.9),
  vid(2, -11, HYLLA[0] + 0.7, -153), vid(2, -11, HYLLA[1] + 0.7, -156.2), vid(2, 12, 0.7, -152), vid(2, 9, 4.9, -186), vid(2, -9, 4.9, -186), vid(2, 11, 4.9, -190), vid(2, -11, 4.9, -190), vid(2, 11, HYLLA[0] + 0.7, -172), vid(2, 11, HYLLA[1] + 0.7, -175.2),
  vid(2, -11, 0.7, -181.2, { dold: true }), vid(2, 9.5, 0.7, -159, { jord: true }), vid(2, -10, 0.7, -166, { dold: true }), vid(2, 12, 4.9, -196, { dold: true }),
  // 4. Humlan: i luften och där den landar
  vid(3, -4, 7, -212), vid(3, -2, 6.5, -219), vid(3, 0, 6.5, -226), vid(3, 2, 7, -233), vid(3, 4.5, 8, -240), vid(3, 0, 9.5, -247), vid(3, -3, 10, -254), vid(3, 4, 5.8, -268), vid(3, 2, 9, -275), vid(3, 0, 11, -282), ...rad(3, 2, -321, -325, (i) => i * 2 - 1),
  vid(3, 6, 10, -219), vid(3, -6, 11, -233), vid(3, 5, 6, -254), vid(3, -5, 6, -275), vid(3, 10, HYLLA[0] + 0.7, -321), vid(3, 10, HYLLA[1] + 0.7, -324.2), ...[-1, 1].map((i) => vid(3, -10.5 + i * 0.8, 0.7, -326)),
  vid(3, 12, 0.7, -334, { dold: true }), vid(3, -12, 0.7, -333, { dold: true }), vid(3, 7, 0.7, -337, { dold: true }), vid(3, 5, 0.7, -323.5, { jord: true }), vid(3, -5, 0.7, -336.5, { jord: true }),
];

// ---------- Momenten i ordning ----------
type H = 0 | 1;
const over = (v: Varld, z: number) => v.hundar.every((h) => h.z < z);
/**
 * Över vatten på blommor. Varje blomma väcks av bara den ena hunden, så båda behövs hela vägen.
 * De går en bit i taget och väntar in varandra.
 */
function blomvag(id: string, scen: number, fran: number, till: number, blommor: string[], tid: number): Pick<Moment, 'id' | 'scen' | 'z' | 'klar' | 'skall' | 'klibb'> {
  // En bit in på land, så att båda säkert räknas som framme.
  const land = till - 0.6;
  const gor = (min: 'skall' | 'klibb', sida: number) => (v: Varld, i: H): Mal | null => {
    const h = v.hundar[i], van = v.hundar[i ? 0 : 1], alla = blommor.map((b) => v.blomma(b));
    /** Numret på nästa blomma. Den hunden står på är den före. */
    const nasta = (z: number) => { const n = alla.findIndex((q) => z > q.b.z + 0.5); return n < 0 ? alla.length : n; };
    if (h.z < land && van.z < land) return null;
    if (h.z > fran + 1.6) return { x: sida * 1.4, z: fran + 0.8, nara: 0.45 };
    const n = nasta(h.z), m = nasta(van.z), jag = { x: h.x, z: h.z };
    const vack = [n, m, n - 1, m - 1].map((k) => alla[k]).some((q) => q && (q.b.vackare ?? 'skall') === min && q.kvar < tid * 0.6 && !(q.b.blockas && !v.tung(q.b.blockas).klar) && Math.hypot(q.b.x - h.x, q.b.z - h.z) < 6 + q.b.r);
    if (vack) return { ...jag, gor: 'skall' };
    if (h.z < land || n - m > 1) return jag;
    const q = alla[n];
    if (!q) return { x: sida, z: till - 1.8 };
    return q.kvar > tid * 0.3 ? { x: q.b.x + (m === n + 1 ? sida * 0.35 : 0), z: q.b.z, nara: 0.4 } : jag;
  };
  return { id, scen, z: fran, klar: (v) => over(v, till - 0.4), skall: gor('skall', -1), klibb: gor('klibb', 1) };
}
/** Ställ dig bakom en tung sak och knuffa. */
function knuffa(v: Varld, i: H, id: string, sida = 0): Mal {
  const q = v.tung(id), h = v.hundar[i], l = Math.hypot(q.t.till[0] - q.t.x, q.t.till[1] - q.t.z);
  const rx = (q.t.till[0] - q.t.x) / l, rz = (q.t.till[1] - q.t.z) / l, avst = q.t.r + v.typer[i].kropp.radie;
  const bx = q.x - rx * (avst + 0.1) - rz * sida, bz = q.z - rz * (avst + 0.1) + rx * sida;
  // På fel sida: gå runt först.
  const bakom = (q.x - h.x) * rx + (q.z - h.z) * rz;
  const at = Math.abs((h.x - q.x) * -rz + (h.z - q.z) * rx);
  if (bakom < avst * 0.7) {
    const s = (h.x - q.x) * -rz + (h.z - q.z) * rx >= 0 ? 1 : -1;
    if (at < avst + 0.2) return { x: q.x - rz * s * (avst + 0.8) + rx * -bakom, z: q.z + rx * s * (avst + 0.8) + rz * -bakom, nara: 0.2 };
    return { x: q.x - rz * s * (avst + 0.8) - rx * (avst + 0.8), z: q.z + rx * s * (avst + 0.8) - rz * (avst + 0.8), nara: 0.3 };
  }
  return { x: bx, z: bz, gor: 'knuffa', mot: [rx, rz], nara: 0.55 };
}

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
    // Alla på plattan vattnar längst bort, Kåda ensam mitten och Echo ensam närmast.
    const behov = (v: Varld) => v.morotter.find((m) => m.vuxen < 1)?.m.tyngd ?? 'bada';
    const sta = (vem: 'liten' | 'stor', sida: number) => (v: Varld): Mal => ([vem, 'bada'].includes(behov(v)) ? { x: -6 + sida * 0.6, z: -170.8, nara: 0.4 } : { x: -2.6, z: -167.6 });
    return { id: 'morotterna', scen: 2, z: -169, klar: (v: Varld) => v.morotter.every((m) => m.vuxen >= 1), skall: sta('liten', -1), klibb: sta('stor', 1) };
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
    ...hack(-100, [-5.6, -4.4], [2.5, 5.5]), { x: -5, topp: 5, z: -100, b: 1.2, h: 5.5, d: 1, typ: 'hal' },
    hylla(10, -7, HYLLA[0]), hylla(10, -10.2, HYLLA[1]), hylla(-10, -55, HYLLA[0]), hylla(-10, -58.2, HYLLA[1]),
    hylla(10.5, -104, HYLLA[0]), hylla(10.5, -107.2, HYLLA[1]), hylla(11, -142, HYLLA[0]), hylla(11, -145.2, HYLLA[1]),
    hylla(-11, -153, HYLLA[0]), hylla(-11, -156.2, HYLLA[1]), hylla(11, -172, HYLLA[0]), hylla(11, -175.2, HYLLA[1]), hylla(10, -321, HYLLA[0]), hylla(10, -324.2, HYLLA[1]),
    ...bo(10.5, -57), ...bo(-10.5, -93), ...bo(-10.5, -326),
  ],
  blommor: [
    { id: 'a1', x: -0.5, y: 0.1, z: -17.5, r: 1.05, tid: 6 }, { id: 'a2', x: 0.5, y: 0.1, z: -20.9, r: 1.05, tid: 6, vackare: 'klibb' },
    { id: 'b1', x: -0.9, y: 0.2, z: -38.3, r: 1.05, tid: 7, blockas: 'droppe' }, { id: 'b2', x: 1.3, y: 0.7, z: -41.4, r: 1.05, tid: 7, blockas: 'droppe', vackare: 'klibb' }, { id: 'b3', x: -1.3, y: 0.7, z: -44.6, r: 1.05, tid: 7, blockas: 'droppe' }, { id: 'b4', x: 0.6, y: 0.2, z: -47.7, r: 1.05, tid: 7, blockas: 'droppe', vackare: 'klibb' },
    { id: 'c1', x: 0.9, y: 0.1, z: -80, r: 1, tid: 1, rot: 'rot' }, { id: 'c2', x: -0.9, y: 0.1, z: -83, r: 1, tid: 1, rot: 'rot' }, { id: 'c3', x: 0.9, y: 0.1, z: -86, r: 1, tid: 1, rot: 'rot' },
    { id: 'tulpan', x: -9, y: 0, z: -27.8, r: 0.9, tid: 1, tulpan: true },
  ],
  rotter: [{ id: 'rot', x: -2.4, z: -76.4 }],
  tunga: [
    { id: 'droppe', x: 0, z: -29.6, r: 1.4, h: 2.6, till: [0, -37], behov: 'stor', blir: 'bort', utseende: 'droppe' },
    { id: 'droppe2', x: 0, z: -61.6, r: 1.4, h: 2.6, till: [0, -65.5], behov: 'stor', blir: 'kvar', utseende: 'droppe' },
    { id: 'arta', x: 4, z: -89.2, r: 0.7, h: 2, till: [4, -89.2], behov: 'skall', blir: 'bro', utseende: 'arta', groda: [[7.8, 0, -91.6], [6.5, 0.5, -90.4], [5.2, 0, -90]], bro: { x: 4, topp: 0.15, z: -83, b: 2.6, h: 0.5, d: 11, typ: 'bro' } },
    { id: 'kruka', x: 0, z: -109, r: 1.4, h: 2, till: [0, -116], behov: 'stor', blir: 'sten', utseende: 'bat', farja: [0, -134] },
    { id: 'sten', x: -8, z: -141.5, r: 1, h: 1.6, till: [-11, -141.5], behov: 'stor', blir: 'kvar', utseende: 'kruka', valfri: true },
    { id: 'kruka2', x: 10.5, z: -167, r: 1.5, h: 2.6, till: [6.5, -168], behov: 'bada', blir: 'kvar', utseende: 'kruka', valfri: true },
  ],
  portar: [{ knapp: { x: -1, z: -105, r: 1.6 }, block: { x: 4, topp: 5, z: -100, b: 3, h: 5.5, d: 0.8, typ: 'port' } }],
  kanna: {
    x: -9.7, z: -175.4, r: 2.1, platta: { x: -6, z: -170.8, r: 1.9 },
    morotter: [{ x: -2.6, z: -173.5, r: 1.4, topp: 1.04, tyngd: 'liten' }, { x: 0, z: -176.6, r: 1.4, topp: 2.08, tyngd: 'stor' }, { x: 2.6, z: -180.1, r: 1.4, topp: 3.13, tyngd: 'bada' }],
  },
  humla: {
    x: 0, y: 4.6, z: -194, slut: -316, bredd: 9, yMin: 4.6, yMax: 13,
    hinder: [
      { z: -212, x: -4, y: 7, rx: 2, ry: 99, typ: 'solros' }, { z: -226, x: 0, y: 6.4, rx: 99, ry: 1.5, typ: 'spridare' }, { z: -240, x: 4.5, y: 8, rx: 2, ry: 99, typ: 'solros' },
      { z: -254, x: -3, y: 10, rx: 1.9, ry: 1.7, typ: 'tunnel' }, { z: -268, x: 4, y: 6, rx: 1.8, ry: 1.6, typ: 'tunnel' }, { z: -282, x: 0, y: 11, rx: 99, ry: 1.5, typ: 'spridare' }, { z: -296, x: -2, y: 8, rx: 1.7, ry: 1.5, typ: 'tunnel' },
    ],
  },
  godis,
  ben: [{ x: -9, y: 0.8, z: -27.8, i: 'tulpan' }, { x: 10.5, y: 0.7, z: -167, under: 'kruka2' }, { x: -2, y: 8, z: -296 }],
  skalar: [
    { x: 0, y: 0, z: 3, scen: 0 }, { x: 2.5, y: 0, z: -26, scen: 0 }, { x: 2.5, y: 0, z: -53, scen: 0 }, { x: 2.5, y: 0, z: -71, scen: 1 }, { x: -2.5, y: 0, z: -91, scen: 1 },
    { x: 2.5, y: 0, z: -107, scen: 1 }, { x: 2.5, y: 0, z: -139, scen: 1 }, { x: 0, y: 0, z: -150, scen: 2 }, { x: -2.5, y: 4.2, z: -186, scen: 3 }, { x: 2.5, y: 0, z: -319, scen: 3 },
  ],
  hyss: [{ typ: 'svamp', x: -6, z: -7, r: 1.2 }, { typ: 'pol', x: 6, z: -66, r: 2.2 }, { typ: 'groda', x: 7.8, z: -91.6, r: 1 }, { typ: 'svamp', x: 7, z: -111, r: 1.2 }, { typ: 'pol', x: -7, z: -151, r: 2.4 }, { typ: 'groda', x: -7, z: -321, r: 1 }],
  sak: { x: 0, z: -330 }, staket: -340.8,
  moment,
});
