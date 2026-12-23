import { INST } from '../installningar';
import { tomBana, type Block, type Godis, type Mal, type Moment } from '../regler/bana';
import { kurva, type P3 } from '../regler/fjallvagar';
import { Mattvag } from '../regler/oken/mattan';
import { iOknen, oknen, type Okenplan } from '../regler/oknen';
import type { Stolpe } from '../regler/oken/solen';
import type { Varld } from '../regler/varld';
import { BREDD, fynd, over, rad, vid } from './delar';

/**
 * Kapitel 8: Öknen. Solen går att flytta, spegla, fånga och till sist flyga rakt ut i.
 * Soluren där skuggan är vägen, oasen med kamelerna, den lösa sanden och ormen, pyramiden med solbollen och timglaset, och den flygande mattan.
 */
const H = BREDD / 2;
/** Ett stycke mark mellan x0 och x1 och från z0 (närmast kameran) till z1. Bilden till det ritas i `oken/sand.ts`. */
const flak = (x0: number, x1: number, z0: number, z1: number, topp: number, h = topp + 3, typ: Block['typ'] = 'osynlig'): Block => ({ x: (x0 + x1) / 2, topp, z: (z0 + z1) / 2, b: x1 - x0, h, d: z0 - z1, typ });
/** Marken runt en vattenskål. Bara den här sortens mark vet datorns hund att den kan dricka på. */
const skalmark = (z0: number, z1: number, topp: number, halv = H - 0.5) => flak(-halv, halv, z0, z1, topp, 1, 'mark');

// ---------- 1. Soluret ----------
/** Den spegelblanka dammen mitt i, sanden på var sin sida om den och platsen framför solporten. */
export const DAMM = { x0: -2.2, x1: 5, z0: -13.4, z1: -37.2 } as const;
const SAND = { v0: -10.4, v1: -35, h0: -13, h1: -38, natt0: -54, natt1: -84.2 } as const;
/** Obelisken, vars skugga är vägen till ön. */
export const OBELISK: Stolpe = { id: 'obelisk', x: -4.5, z: -20.4, h: 8, r: 0.95, topp: 1.5 };
const VISARE = { x: 3, z: -9, r: 2.5, fran: -0.17, till: -3.32 };
const O: [number, number, number] = [-2.9, -29.75, 2.2];
/** Det mindre soluret, som lyssnar efter skall. Det står i dammen bredvid ön: platsen, och hur högt tavlan sitter. */
export const LYSSNAREN = [0.35, 1.05, -30.7] as const;
/** Skuggorna tvärs över den högra vägen. Pelarna i dammen pekar åt höger och de bortom vägen åt vänster. */
const RAD: Okenplan['solur']['rad'] = [{ id: 'skugga1', z: -16.55, timme: 0 }, { id: 'skugga2', z: -21.55, timme: 1 }, { id: 'skugga3', z: -27.05, timme: 0 }, { id: 'skugga4', z: -33.05, timme: 1 }];
const PELARE: Stolpe[] = RAD.map(({ id, z, timme }) => ({ id, x: timme ? 4.1 : 14.9, z, h: 7.2, r: 0.95, topp: 1.1 }));
/** Stenarna i sanden bakom solporten, där man väntar om solen kommer tillbaka. */
const VILSTENAR: [number, number, number][] = [[-5.2, -63.5, 1.45], [4.6, -63.8, 1.45], [-3.6, -74.6, 1.45], [5.8, -74.4, 1.45]];

// ---------- 2. Oasen ----------
/** Sjön mitt i oasen. Den är grund, så att det går att springa och plaska i den. */
export const SJO = { x: 0, z: -121, rx: 5.4, rz: 12.6, djup: 0.28 } as const;
/** Palmerna som går att springa in i: platsen, höjden och hur långt toppen lutar åt sidan. De som står utanför banan finns bara i bilden. */
export const PALMER: [x: number, z: number, h: number, lutar: number][] = [[-9.6, -104.2, 4.7, 1], [8.7, -105.2, 5.3, -1], [12.9, -111, 5.6, -0.9], [-12.9, -119.8, 5.2, 1], [12.8, -130, 4.9, -0.7], [-12.9, -133.4, 5.7, 0.8], [-7.2, -138.2, 5, 1], [5.6, -139.2, 4.5, -0.8]];
/** Marknaden utan folk: runda stånd med randiga tak. Allt under taket är en enda kropp. */
export const TALT: [x: number, z: number][] = [[-12.9, -91.4], [12.9, -92.8], [-12.9, -103.9], [12.9, -106.3]];
export const TALTET = { r: 1.35, h: 3.3 } as const;
/** Den gamla muren som sanden har blåst upp emot: en lång backe på framsidan och tvärt ner bakom. */
export const DRIVA = { x0: 6.4, x1: H, kant: 2.6, fot: -143.4, kron: -153.6, topp: 3.4 } as const;
/** Mellan oasen och ormen är sanden för lös. Två pelare har sjunkit så djupt att bara toppen sticker upp. */
export const LOS = { z0: -160.4, z1: -183, halv: H + 0.5, topp: 0.28, pelare: [[-5.7, -167.7, 1.9], [5.8, -170.4, 1.9]] as [number, number, number][], virvel: -172.8 };
const KORG: [number, number, number, number] = [0, -195.5, 4.4, 2.6];
/** Uppför ormen: svansen ligger på marken framför korgen, kroppen går ett och ett halvt varv runt och huvudet vilar på hyllan. */
export const AVSATS = { z: -202, topp: 9 } as const;
const ORMVAG: P3[] = [
  [-6.6, 0, -185.6], [-6.5, 0.12, -187.3], [-5.8, 0.9, -189.1], [-4.6, 2, -190.9],
  ...Array.from({ length: 18 }, (_, k): P3 => { const a = -0.72 + (k / 17) * (2.75 * Math.PI + 0.72); return [KORG[0] + Math.sin(a) * 3.3, 3 + (k / 17) * 6.1, KORG[1] + Math.cos(a) * 3.3]; }),
  [1, 9.12, -199.2], [0, 9.08, -200.8], [-0.4, 9, -202.4],
];

// ---------- 3. Pyramiden ----------
/** Golvet inne i pyramiden, väggen med porten in, salen med speglarna, mumiens gång, väggen med timglaset och kammaren där mattan sover. */
export const PYRAMID = { golv: 9, port: -211, portb: 5.4, sal: -222, dorr: -250, bildvagg: -266, glas: -278, kammare: -305, tak: 44 } as const;
const G = PYRAMID.golv;
/** Taket på toppen, dit mattan flyger. */
export const TAK = { z0: -328, z1: -353.4, staty: [0, -347.6, 1.05] } as const;

/** Eldfaten längs pyramidens väggar, som tänds när någon går förbi, och statyerna på var sida om porten. */
export const FYRFAT: [x: number, z: number][] = [[-13.1, -218], [13.1, -218], [-13.1, -242.5], [13.1, -242.5], [-13.1, -253], [13.1, -256], [13.1, -270], [-13.1, -270], [-13.1, -288], [13.1, -288], [13.1, -301], [-13.1, -299]];
/** Det som står längs sidorna i mumiens gång: två stående kistor med målade hundar på, en hög med guld och ett par krukor. */
export const GRAVKISTOR: [x: number, z: number, vrid: number][] = [[12.7, -252.1, -0.9], [12.7, -260.4, -1.15]];
export const GULDHOG = { x: -12.6, z: -257.6, r: 1.5, h: 0.95 } as const;
export const GRAVKRUKOR: [x: number, z: number, r: number, h: number][] = [[13.3, -264.6, 0.66, 1.5], [12.2, -265.1, 0.5, 1.05], [-13.4, -260.3, 0.6, 1.3]];
export const STATYER = { x: 8.7, z: -207.6, b: 3.4, d: 5.2, h: 6.4, sockel: 1.1 } as const;

export const OKEN: Okenplan = {
  hetta: {
    falt: [[-H - 1, DAMM.x0 + 1.2, SAND.v1, SAND.v0], [DAMM.x1, H + 1, SAND.h1, SAND.h0], [-H - 1, H + 1, SAND.natt1, SAND.natt0]],
    stenar: [O, ...VILSTENAR],
    stolpar: [OBELISK, ...PELARE],
    socklar: [[OBELISK.x, OBELISK.z, 2.2, 1.9]],
  },
  solur: { visare: VISARE, o: O, lyssnar: { x: O[0], z: O[1], r: 2.4 }, rad: RAD, vag: { x: 8.6, vanster: DAMM.x1, fran: SAND.h0, till: SAND.h1 }, fram: SAND.v0, bortom: SAND.v1 },
  port: { z: -51, b: 6, sol: [0, 8.6, 2.6], snacka: [-6.4, -46.6], rep: [6.6, -46.8], slut: SAND.natt1 },
  dyn: { x: 12.7, z: -33.05, r: 0.9, stolpe: 'skugga4', tag: 2 },
  kameler: {
    mitt: [SJO.x, SJO.z], rx: 9, rz: 17, spar: 1.2, start: -0.42, varv: 1.5,
    hinder: [{ vinkel: 0.75, spar: 1, typ: 'kaktus' }, { vinkel: 0.95, spar: -1, typ: 'kruka' }, { vinkel: 1.7, spar: -1, typ: 'kaktus' }, { vinkel: 1.9, spar: 1, typ: 'kruka' }, { vinkel: 3.6, spar: 1, typ: 'kaktus' }, { vinkel: 3.8, spar: -1, typ: 'kaktus' }, { vinkel: 4.6, spar: -1, typ: 'kruka' }, { vinkel: 4.75, spar: 1, typ: 'kruka' }],
  },
  oas: { stand: [-10.6, -97.5], kamel: [10.4, -101], hagring: [[-10.6, -146], [-3.4, -150.5], [-11.2, -154], [-6.4, -147.4]] },
  boll: { x: 10.2, r: 2.2, z: -141.6, fot: DRIVA.fot, kron: DRIVA.kron - 0.8, topp: DRIVA.topp, slut: DRIVA.kron - 0.8 - 2.25 },
  los: LOS,
  orm: {
    korg: KORG, liten: [-3.4, -187.4], stor: [4.4, -187.7], strang: [4.4, -189.4],
    verser: [['bla', 'gul', 'bla', 'gul'], ['bla', 'bla', 'gul', 'bla', 'gul', 'gul'], ['gul', 'bla', 'gul', 'bla', 'bla', 'gul', 'bla', 'bada']],
    vag: ORMVAG, av: [-0.5, AVSATS.topp, -204.2],
  },
  sal: {
    speglar: [[-7.6, G + 1.7, -234], [7.6, G + 1.7, -234]], platser: [[-6.6, -232.6], [6.6, -232.6]],
    lampor: [[4.2, G + 6.9, -234], [0, G + 7.7, -234], [-4.5, G + 6.4, -234]], oga: [0, G + 5.4, -234], mitt: [0, G + 4.2, -235],
    dorr: { z: PYRAMID.dorr, b: 5, h: 5.4, tecken: [0, G + 6.8, PYRAMID.dorr + 0.7] },
  },
  mumie: { golv: G, marke: [-7, -259.2, 1.2], vag: [-11, -3.4, -263.4], bild: [-7, G + 3.2, PYRAMID.bildvagg + 0.6], kista: [-0.2, -263.2] },
  glas: {
    z: PYRAMID.glas, y: 20, r: 11, start: 10.3, vaningar: [12.6, 14.9, 17.2, 19.5, 21.8], lacker: 2,
    in: [[-3.2, G, -274.6], [3.2, G, -274.6]], handtag: [[-2.6, 24.3], [2.6, 24.3]], ut: [[-1.8, G, -284.5], [1.8, G, -284.5]],
  },
  matta: {
    plats: [0, G, -295.6], tofsar: [[-1.75, -293.4], [1.75, -293.4]],
    // Runt, runt uppåt inne i pyramiden. Sista biten går rakt fram, så att det bär upp ur toppen med solnedgången framför nosen.
    horn: [[0, 10.4, -295.6], [0, 13, -314], [24, 14.8, -314], [24, 18.4, -360], [-20, 21.6, -360], [-20, 24.8, -319], [20, 27.8, -319], [20, 30.6, -354], [-12, 33, -354], [-12, 35, -323.5], [0, 35.6, -323.5], [0, 36.4, -336]], runt: 4.5,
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
    upp: [[0, 38.6, -340.4], [0, 42, -341.6], [0, 47.5, -341.6], [0, 54.2, -341.2], [-5.6, 57.6, -347.5], [-3, 56, -356.5], [6.4, 53, -356], [9.2, 49.4, -344], [4.6, 46.8, -333.6], [0.6, 45.2, -332.8], [0, PYRAMID.tak + 0.3, -338]],
    av: [[-2.3, PYRAMID.tak, -341.6], [2.3, PYRAMID.tak, -341.6]], tak: PYRAMID.tak,
  },
  hinder: [...PALMER.map(([x, z, h]) => ({ x, y: 0, z, r: 0.3, h })), ...TALT.map(([x, z]) => ({ x, y: 0, z, ...TALTET })), { x: VISARE.x, y: 0, z: VISARE.z, r: 0.95, h: 1.5 }, { x: LYSSNAREN[0], y: -1.7, z: LYSSNAREN[2], r: 0.5, h: 3.6 }, { x: TAK.staty[0], y: PYRAMID.tak, z: TAK.staty[1], r: TAK.staty[2], h: 2.6 }, ...FYRFAT.map(([x, z]) => ({ x, y: G, z, r: 0.5, h: 1.5 })),
    ...GRAVKISTOR.map(([x, z]) => ({ x, y: G, z, r: 1.05, h: 3.5 })), { x: GULDHOG.x, y: G, z: GULDHOG.z, r: GULDHOG.r * 0.8, h: GULDHOG.h }, ...GRAVKRUKOR.map(([x, z, r, h]) => ({ x, y: G, z, r, h }))],
};

/** En vägg inne i pyramiden, från golvet och uppåt. */
const vagg = (x0: number, x1: number, z: number, h: number): Block => ({ x: (x0 + x1) / 2, topp: G + h, z, b: x1 - x0, h: h + 0.2, d: 1.2, typ: 'mur' });
/** En vägg tvärs över med en öppning på mitten. */
const tvars = (z: number, h: number, halv: number): Block[] => [vagg(-H, -halv, z, h), vagg(halv, H, z, h)];

const block: Block[] = [
  // Framför soluret, sanden till vänster om dammen, stigen till höger om den, och allt bortom.
  skalmark(14, -10, 0), flak(-H, H, -10, DAMM.z0, 0), flak(-H, DAMM.x0, DAMM.z0, DAMM.z1, 0), flak(DAMM.x1, H, DAMM.z0, DAMM.z1, 0), flak(-H, H, DAMM.z1, -88, 0), skalmark(-88, -99, 0),
  // Ön, som sticker ut en bit i dammen.
  { x: O[0], topp: 0, z: O[1], b: O[2] * 2, h: 3, d: O[2] * 2, typ: 'osynlig', rund: true },
  // Muren med solporten.
  { x: -(H + OKEN.port.b / 2) / 2, topp: 6, z: OKEN.port.z, b: H - OKEN.port.b / 2, h: 6.2, d: 1.2, typ: 'mur' }, { x: (H + OKEN.port.b / 2) / 2, topp: 6, z: OKEN.port.z, b: H - OKEN.port.b / 2, h: 6.2, d: 1.2, typ: 'mur' },
];

/** Marken runt sjön: skivor med ett hål i mitten, och en grund botten under alltihop. */
const strand: Block[] = Array.from({ length: 14 }, (_, k) => {
  const z0 = SJO.z + SJO.rz - (k / 14) * 2 * SJO.rz, z1 = z0 - (2 * SJO.rz) / 14, halv = SJO.rx * Math.sqrt(1 - ((z0 + z1) / 2 - SJO.z) ** 2 / SJO.rz ** 2);
  return [flak(-H, SJO.x - halv, z0, z1, 0), flak(SJO.x + halv, H, z0, z1, 0)];
}).flat();
/** Sanden mot muren, i smala remsor som blir lägre åt vänster. */
const driva: Block[] = [[DRIVA.x0, DRIVA.x1, 1] as const, ...Array.from({ length: 8 }, (_, k) => { const b = (DRIVA.x0 - DRIVA.kant) / 8, x = DRIVA.x0 - k * b; return [x - b, x, (1 + Math.cos(((k + 0.5) / 8) * Math.PI)) / 2] as const; })].map(([x0, x1, del]) => ({ ...flak(x0, x1, DRIVA.fot, DRIVA.kron, 0, DRIVA.topp * del + 1), slutt: DRIVA.topp * del }));
block.push(
  flak(-H, H, -99, SJO.z + SJO.rz, 0), flak(SJO.x - SJO.rx - 1, SJO.x + SJO.rx + 1, SJO.z + SJO.rz, SJO.z - SJO.rz, -SJO.djup, 2), ...strand, flak(-H, H, SJO.z - SJO.rz, AVSATS.z, 0),
  ...driva, flak(DRIVA.x0 - 1.4, H, DRIVA.kron, DRIVA.kron - 0.8, DRIVA.topp),
  // Locket till ormens korg, lutat mot pyramidens fot.
  { x: 9.4, topp: 8.4, z: -201.35, b: 8.2, h: 8.4, d: 1.3, typ: 'osynlig' },
  // Pyramiden: golvet från trappans hylla till kammaren, och väggarna tvärs över.
  flak(-H, H, AVSATS.z, -212, G), skalmark(-212, -221, G), flak(-H, H, -221, -281, G), skalmark(-281, -290, G), flak(-H, H, -290, PYRAMID.kammare, G),
  ...[-1, 1].map((s): Block => ({ x: s * STATYER.x, topp: G + STATYER.h, z: STATYER.z, b: STATYER.b, h: STATYER.h + 0.2, d: STATYER.d, typ: 'osynlig' })),
  ...tvars(PYRAMID.port, 12, PYRAMID.portb / 2), ...tvars(PYRAMID.dorr, 12, 2.5), vagg(-H, 1.6, PYRAMID.bildvagg, 9), ...tvars(PYRAMID.glas - 1.9, 21, 4.5), vagg(-H, H, PYRAMID.kammare, 12),
  // Taket på toppen, med en låg kant runt om.
  flak(-H, H, TAK.z0, -331, PYRAMID.tak, 3), skalmark(-331, -351, PYRAMID.tak, H), flak(-H, H, -351, TAK.z1, PYRAMID.tak, 3),
  ...[TAK.z0 + 0.4, TAK.z1 - 0.4].map((z): Block => ({ x: 0, topp: PYRAMID.tak + 6, z, b: BREDD, h: 7, d: 0.8, typ: 'osynlig' })),
  ...[-H - 0.4, H + 0.4].map((x): Block => ({ x, topp: PYRAMID.tak + 6, z: (TAK.z0 + TAK.z1) / 2, b: 0.8, h: 7, d: TAK.z0 - TAK.z1, typ: 'osynlig' })),
);

// ---------- Godis: 21 i de tre första scenerna och 22 i den sista, 13 av dem gömda ----------
const D = { dold: true }, flygvag = new Mattvag(OKEN.matta);
/** På mattans väg: benet, meter in på det och hur långt åt höger. Det visar vägen förbi pelarna. */
const paVagen = (...q: [ben: number, m: number, sida: number][]): Godis[] => q.map(([ben, m, sida]) => { const { p, vinkel } = flygvag.vid(flygvag.ben[ben] + m); return vid(3, p[0] - Math.cos(vinkel) * sida, p[1] + 0.9, p[2] + Math.sin(vinkel) * sida); });
/** I varvet utanför pyramiden, räknat från 0 vid schaktet till 1 på taket. */
const iLuften = (...f: number[]): Godis[] => f.map((q) => { const { p } = flygvag.vid(flygvag.upp + (flygvag.langd - flygvag.upp) * q); return vid(3, p[0], p[1] + 0.9, p[2]); });
/** Uppför ormens kropp, från svansen till huvudet. */
const paOrmen = (...f: number[]): Godis[] => f.map((q) => { const [x, y, z] = kurva(ORMVAG, q); return vid(1, x, y + 0.7, z); });
/** På en avsats i timglaset, eller i den storas halva. */
const iGlaset = (n: number, x?: number): Godis => { const { z, y, r, vaningar } = OKEN.glas, t = vaningar[n]; return vid(2, x ?? -Math.sqrt(r * r - (t - y) ** 2) + 1.3, t + 0.8, z); };
const godis: Godis[] = [
  // Soluret
  vid(0, -1.6, 0.7, 1.4), vid(0, -3.4, 0.7, -2.6), vid(0, 1.8, 0.7, 0.6), vid(0, 3, 0.7, -4), vid(0, O[0], 0.7, O[1] + 1.1), ...RAD.map(({ z }) => vid(0, OKEN.solur.vag.x, 0.7, z)),
  vid(0, 0.6, 0.7, -40.4), vid(0, -9.4, 0.7, -42), ...rad(0, 4, -57, -80.5, (i) => [0, 0.7, 1.2, 0.8][i]), vid(0, VILSTENAR[0][0], 0.85, VILSTENAR[0][1]), vid(0, VILSTENAR[3][0], 0.85, VILSTENAR[3][1]), vid(0, 0, 0.7, -87),
  vid(0, 12.4, 0.7, -5, D), vid(0, -12.4, 0.7, -47.6, D), vid(0, 12.4, 0.7, -48, D),
  // Oasen
  vid(1, 0, 0.7, -96.4), vid(1, 7.4, 0.7, -98.4), vid(1, SJO.x, 0.45, -114.6), vid(1, SJO.x + 1.6, 0.45, -121), vid(1, SJO.x - 1.2, 0.45, -127.4),
  vid(1, -8.9, 1.9, -116), vid(1, -8.6, 1.9, -128), vid(1, 8.9, 1.9, -126.4), vid(1, 8.4, 1.9, -113.4), vid(1, 12, DRIVA.topp + 0.7, DRIVA.kron - 0.4), vid(1, ...((p) => [p[0], 0.7, p[1]] as [number, number, number])(OKEN.oas.hagring.at(-1)!)),
  ...LOS.pelare.map(([x, z]) => vid(1, x, LOS.topp + 0.7, z)), ...paOrmen(0.36, 0.58, 0.82), vid(1, 3.4, G + 0.7, -206.6),
  vid(1, -12.6, 0.7, -106.6, D), vid(1, 12.6, 0.7, -117.6, D), vid(1, -12.6, 0.7, -138, D), vid(1, 11.8, 0.7, -186, D),
  // Pyramiden
  vid(2, 0.4, G + 0.7, -214.6), vid(2, -2.2, G + 0.7, -224), vid(2, 2.2, G + 0.7, -224), vid(2, 0, G + 0.7, -229), vid(2, -2.8, G + 0.7, -239.6), vid(2, 2.8, G + 0.7, -239.6), vid(2, 0, G + 0.7, -246.6),
  vid(2, 4.4, G + 0.7, -254.4), vid(2, -10.6, G + 0.7, -255), vid(2, 9.4, G + 0.7, -261), vid(2, 5.6, G + 0.7, -268.4), vid(2, -4.4, G + 0.7, -271),
  iGlaset(0), iGlaset(1, 7), iGlaset(2), iGlaset(3, 7), iGlaset(4), vid(2, -9.6, G + 0.7, -273.6),
  vid(2, -12.4, G + 0.7, -226, D), vid(2, 12.4, G + 0.7, -245, D), vid(2, 12.4, G + 0.7, -273, D),
  // Mattan
  vid(3, 2.6, G + 0.7, -287.6), vid(3, -4.4, G + 0.7, -292.4), vid(3, 5.4, G + 0.7, -298),
  ...paVagen([1, 4, 0], [2, 9, -1.1], [2, 19, 1.1], [2, 29, -1.1], [3, 18.5, 0], [4, 16, 0], [5, 7, 1.1], [5, 24.5, -1.1], [6, 10, 0], [7, 17, 1.1], [8, 14, 0], [10, 4, 0]),
  ...iLuften(0.46, 0.62, 0.78), vid(3, -5, PYRAMID.tak + 0.7, -335.6),
  vid(3, -12.4, G + 0.7, -302.6, D), vid(3, 12.4, G + 0.7, -284, D), vid(3, -12, PYRAMID.tak + 0.7, -350.6, D),
];

const o = iOknen;
const sadeln = (v: Varld, i: 0 | 1): Mal => { const [x, z] = o(v).kameler.uppstig(i); return { x, z, nara: 0.5, gor: 'skall' }; };
/** Bakom bollen, bredvid varandra. När den har ramlat ner bakom muren går det att hoppa över på den från krönet. */
function bollen(v: Varld, sida: number): Mal {
  const q = o(v).boll, { x, r, kron } = q.d;
  if (q.lage !== 'ligger') return q.lage === 'framme' && sida < 0 ? { x, z: q.d.slut, nara: 0.3 } : { x: x + sida * 0.6, z: kron + 1.6, nara: 0.4 };
  return { x: x + sida * 0.7, z: q.z + r * 0.9 + 0.3, nara: 0.7, gor: 'knuffa', mot: [0, -1] };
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
const moment: Moment[] = [
  {
    id: 'visaren', scen: 0, x: VISARE.x, z: VISARE.z, klar: (v) => o(v).solur.framme || over(v, SAND.h1),
    // Den lilla går i skuggan, nästan längst ut.
    skall: (v) => { const [ax, az, bx, bz] = o(v).sol.skuggan(OBELISK), f = 0.93; return { x: ax + (bx - ax) * f, z: az + (bz - az) * f, nara: 0.35 }; },
    klibb: (v) => { const [x, z] = o(v).solur.spets(0.4); return { x, z, nara: 0.5, gor: 'hall' }; },
  },
  {
    id: 'timmarna', scen: 0, x: O[0], z: O[1], nara: 26, direkt: true, klar: (v) => o(v).solur.forbi,
    // Den lilla skäller när vännen står längst fram i sin skugga. Är vännen över går den själv vidare.
    skall: (v) => {
      const q = o(v).solur, van = v.hundar[v.med('klibb')];
      return van.z < SAND.h1 ? { x: O[0] - 1, z: SAND.v1 - 1.6 } : { x: O[0], z: O[1], nara: 0.9, gor: q.redo > 0.3 ? 'skall' : undefined };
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
    klibb: (v) => { const q = o(v).port; return { x: OKEN.port.rep[0] - 0.4, z: OKEN.port.rep[1] + 1.4, nara: 0.4, gor: q.hack >= 2 || q.haller ? 'hall' : undefined }; },
  },
  {
    id: 'natten', scen: 0, z: -66, direkt: true, nara: 26, klar: (v) => over(v, SAND.natt1),
    skall: (v, i) => o(v).port.dit(i, -1), klibb: (v, i) => o(v).port.dit(i, 1),
  },
  { id: 'loppet', scen: 1, x: -3.7, z: -105.5, extra: true, klar: (v) => o(v).kameler.antal > 0, skall: sadeln, klibb: sadeln },
  { id: 'bollen', scen: 1, x: 10.2, z: -144, extra: true, klar: (v) => v.ben.has(1), skall: (v) => bollen(v, -1), klibb: (v) => bollen(v, 1) },
  {
    // Den lilla springer över först, och den stora går ut dit hon sjunker lagom nära nästa pelare.
    id: 'lossanden', scen: 1, z: LOS.z0 + 2.8, direkt: true, klar: (v) => o(v).los.over || over(v, LOS.z1), skall: (v, i) => iSanden(v, i), klibb: (v, i) => iSanden(v, i),
  },
  {
    id: 'visan', scen: 1, z: -185.6, klar: (v) => o(v).orm.vers >= OKEN.orm.verser.length,
    skall: () => ({ x: OKEN.orm.liten[0], z: OKEN.orm.liten[1], nara: 0.4 }), klibb: () => ({ x: OKEN.orm.stor[0], z: OKEN.orm.stor[1], nara: 0.4 }),
  },
  { id: 'trappan', scen: 1, x: ORMVAG[0][0], z: ORMVAG[0][2], direkt: true, klar: (v) => v.hundar.every((h) => h.z < AVSATS.z && h.y > AVSATS.topp - 0.5), skall: uppfor, klibb: uppfor },
  {
    id: 'salen', scen: 2, z: -232.6, klar: (v) => o(v).ping.klar && o(v).ping.tid > INST.oken.ping.smalter,
    skall: () => ({ x: OKEN.sal.platser[0][0], z: OKEN.sal.platser[0][1], nara: 0.4 }), klibb: () => ({ x: OKEN.sal.platser[1][0], z: OKEN.sal.platser[1][1], nara: 0.4 }),
  },
  { id: 'bilden', scen: 2, x: OKEN.mumie.marke[0], z: OKEN.mumie.marke[1], extra: true, klar: (v) => v.ben.has(2), skall: (v) => vidKistan(v, -1), klibb: (v) => vidKistan(v, 1) },
  { id: 'timglaset', scen: 2, z: -271, klar: (v) => o(v).glas.klart, skall: () => utanfor(0), klibb: () => utanfor(1) },
  { id: 'mattan', scen: 3, z: -294, klar: (v) => o(v).matta.framme, skall: () => tofsen(0), klibb: () => tofsen(1) },
  ...fynd('fyndet', 3, TAK.staty[1] + 0.6),
];

export const oken = tomBana({
  id: 'oken', miljo: 'oken', nr: 'Kapitel 8', namn: 'Öknen', nasta: { nr: 'Kapitel 9', namn: 'Dinosauriedjungeln' }, vissling: 5,
  start: [0, 0, 5], bredd: BREDD, zMin: TAK.z1, zMax: 12,
  scener: ['Soluret', 'Oasen', 'Pyramiden', 'Mattan'],
  block, godis, ben: [{ x: 12.7, y: 0.9, z: -33.05 }, { x: OKEN.boll.x, y: OKEN.boll.r * 2 + 0.6, z: OKEN.boll.slut }, { x: OKEN.mumie.kista[0], y: G + 0.9, z: OKEN.mumie.kista[1] + 1.3 }], skalar: [{ x: -6.4, y: 0, z: 1.5, scen: 0 }, { x: 2.8, y: 0, z: -92.5, scen: 1 }, { x: -2.8, y: G, z: -216.5, scen: 2 }, { x: -2.8, y: G, z: -286.4, scen: 3 }, { x: 2.8, y: PYRAMID.tak, z: -336.4, scen: 3 }],
  sak: { x: TAK.staty[0], y: PYRAMID.tak + 2.2, z: TAK.staty[1] + 0.6, typ: 'solglasogon' },
  moment,
  egna: oknen(OKEN, [{ id: 'solporten', z: OKEN.port.z }, { id: 'ormen', z: -194 }, { id: 'solsalen', z: PYRAMID.dorr }, { id: 'timglaset', z: PYRAMID.glas }, { id: 'mattan', z: -298 }]),
});
export const vidSolen = (v: Varld) => o(v).sol;
