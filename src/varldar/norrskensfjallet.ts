import { tomBana, type Block, type Godis, type Mal, type Moment, type Yta } from '../regler/bana';
import { Fjallet, fjallet, type Fjallplan } from '../regler/fjallet';
import { kurva, type P3 } from '../regler/fjallvagar';
import type { Varld } from '../regler/varld';
import { BREDD, over, rad, vid } from './delar';

/**
 * Kapitel 6: Norrskensfjället. Ett rött rep mellan hundarna: den stora är ankare och den lilla svingar.
 * Isväggen med repet, istunnlarna där allt glider, norrskenet som blir en väg och till sist släden ner för fjället och upp på den högsta toppen.
 */
const H = BREDD / 2;
/** Så högt ligger varje avsats. */
export const HOJD = { A: 4, T: 10.5, R2: 12.8, R3: 16.1, I2: 16.8, STJARN: 19.8, KRON: 21.4, S: 17.5 } as const;
/** Ett stycke mark mellan x0 och x1 och från z0 (närmast kameran) till z1. Bilden till det ritas i `fjall.ts`. */
const flak = (x0: number, x1: number, z0: number, z1: number, topp: number, h = topp + 3, typ: Block['typ'] = 'osynlig'): Block => ({ x: (x0 + x1) / 2, topp, z: (z0 + z1) / 2, b: x1 - x0, h, d: z0 - z1, typ });
/** Marken runt en vattenskål. Bara den här sortens mark vet datorns hund att den kan dricka på. */
const skalmark = (z0: number, z1: number, topp: number) => flak(-H + 0.5, H - 0.5, z0, z1, topp, 1, 'mark');
/** En backe som sluttar bortåt, från `topp` närmast kameran till `slutt`. */
const backe = (x0: number, x1: number, z0: number, z1: number, topp: number, slutt: number): Block => ({ ...flak(x0, x1, z0, z1, topp, Math.max(topp, slutt) + 3), slutt });

const { A, T, R2, R3, I2, STJARN, KRON, S } = HOJD;
/** Isväggen över en avsats, med en öppning i mitten där man kommer upp. */
const iskant = (z: number, halv: number, topp: number): Block[] => [flak(-H, -halv, z, z - 0.7, topp + 4), flak(halv, H, z, z - 0.7, topp + 4)];
// ---------- Isväggen ----------
/** Backen på andra sidan väggen, där den lilla springer ner som motvikt. Den sluttar åt höger. */
const NERFOR: Yta = [5.2, 14, -56, -52.2];
const MARKEN: Block[] = [
  flak(-H, H, 14, -17, A), skalmark(9, -7, A), flak(-H, -2.2, -17, -28, A),
  // Den första klyftan, med mjuk snö i botten och en backe upp igen.
  flak(-H, H, -17, -33.5, 0), backe(8, 14, -17, -22.5, A, 0),
  flak(4.4, H, -22.5, -33.5, A), flak(-H, H, -33.5, -47, A), flak(-H, -2.6, -47, -56, A),
  // Den andra klyftan, nedanför isväggen.
  flak(-2.6, H, -47, -56, 0), backe(-2.6, 2.2, -47, -52, A, 0),
  { x: (NERFOR[0] + NERFOR[1]) / 2, topp: 5.4, slutt: 3.1, z: (NERFOR[2] + NERFOR[3]) / 2, b: NERFOR[3] - NERFOR[2], h: 6, d: NERFOR[1] - NERFOR[0], typ: 'osynlig', vrid: -Math.PI / 2 },
  // Väggen, med en nisch under snöhyllan.
  flak(-H, H, -58.6, -77.5, T), flak(-H, 8.6, -56, -58.6, T), flak(11.8, H, -56, -58.6, T), flak(8.6, 11.8, -56, -58.6, 6.9), flak(8.6, 11.8, -56, -58.6, T, 1.2), skalmark(-60, -75, T),
  // ---------- Istunnlarna ----------
  flak(-H, H, -77.5, -88, T), flak(-H, H, -88, -104, R2), ...iskant(-88, 1.8, R2),
  // Sprickan som isblocket ska kila fast sig i.
  flak(-H, H, -109.2, -128.4, R2), flak(-H, H, -128.4, -149, R3), ...iskant(-128.4, 3.4, R3), skalmark(-132, -147, R3),
  // ---------- Norrskensvägen ----------
  // Den första bågen går över en grop med mjuk snö. Sedan är det bara moln under.
  flak(-H, H, -149, -159, 12.4), backe(8, H, -149, -154, R3, 12.4), flak(-7, 7, -159, -172, R3), flak(1, 8, -184, -192, I2),
  { x: -8.5, z: -181.5, topp: STJARN, b: 4, d: 4, h: 3, typ: 'osynlig', rund: true }, { x: 0, z: -209.5, topp: KRON, b: 6, d: 6, h: 3, typ: 'osynlig', rund: true },
  flak(-H, H, -233, -252, S), skalmark(-234.6, -247, S),
];
/** Den sista bågen är en rutschkana av ljus, från krönet och ner till släden. */
const KANAN: P3[] = [[0, KRON, -211.9], [-1.4, KRON - 0.5, -215], [-2.6, KRON - 1.5, -219], [0.6, KRON - 2.6, -224], [1.6, S + 0.7, -228.6], [0.4, S, -233.4]];
export const FJALL: Fjallplan = {
  repplatser: [
    { id: 'rep1', stolpe: [-6.2, A, -24.6], krok: [1.1, 10, -25], sving: { fran: [-2.6, A, -25], till: [5.6, A, -25], nog: 0.47 } },
    { id: 'rep2', stolpe: [-6.4, A, -53.4], krok: [0.9, 13, -53.8], sving: { fran: [-3, A, -53.8], till: [6, 5.2, -53.8], nog: 0.47 }, hiss: { yta: NERFOR, x0: 6.3, x1: 12.6, vag: [[-2.9, 4.3, -53.8], [-0.4, 4.6, -53.8], [0.6, 6, -53.8], [0.9, 8.4, -53.8], [0.9, 10.9, -53.8]], till: [0.7, T, -57.4] } },
    { id: 'rep3', stolpe: [2.6, T, -58.4], krok: [8.2, 12.4, -54.6], sving: { fran: [5, T, -57], till: [10.1, 6.9, -57.2], nog: 0.3 }, ryck: { ytor: [{ yta: [-2.6, 14, -56.2, -50.5], hogst: 6.4 }, { yta: [8.6, 11.8, -58.6, -56], hogst: 7.6 }], till: [6.6, T, -58] } },
  ],
  ras: [{ id: 'snobron', gran: [-6.5, A, -36.5], bro: flak(-8.4, -4.6, -27.6, -33.9, A, 4) }],
  snogubbe: { x: 8, y: A, z: -9, r: 1.15, tag: 3 },
  ripor: [[[-9.5, A, -9], [-10.5, A, -40], [-10, T, -62]]],
  kanor: [],
  is: [
    { yta: [-H, H, -88, -78.4], y: T, sno: [[-8.2, -86.8, 1.3], [1.45, -86.8, 1]] }, { yta: [-H, H, -104, -93.2], y: R2, sno: [[8.6, -97.6, 1.3], [-1.6, -97.6, 1], [0, -95.9, 0.8]] },
    { yta: [-H, H, -118, -114.6], y: R2, sno: [[8.7, -116.4, 1.2], [-3.9, -116.4, 1]] }, { yta: [-H, H, -128.4, -121.4], y: R2, sno: [[-9.1, -127.2, 1.3], [8.8, -127.2, 1.3]] },
  ],
  isbitar: [
    // Stoppet: den stora knuffar och den lilla står i vägen, mitt för öppningen.
    { id: 'stoppet', x: -6.4, z: -86.8, y: T, b: 2.2, h: 1.15, vem: 'klibb', rannor: [{ axel: 'x', vid: -86.8, fran: -6.4, till: 8.2 }], mal: { x: 0, z: -86.8, nog: 0.8 }, blir: 'steg' },
    // Kröken: den lilla knuffar, den stora stoppar i hörnet, och sedan bär det rakt fram och ner i sprickan.
    { id: 'kroken', x: 6.8, z: -97.6, y: R2, b: 2.2, h: 1.15, vem: 'skall', rannor: [{ axel: 'x', vid: -97.6, fran: 6.8, till: -8 }, { axel: 'z', vid: 0, fran: -97.6, till: -106.6 }], mal: { x: 0, z: -106.6, nog: 0.3 }, blir: 'kil' },
    // Isbiten med guldbenet i. Vem som helst knuffar, och den andra stoppar den vid elden.
    { id: 'benbiten', x: 7.2, z: -116.4, y: R2, b: 1.8, h: 1.5, vem: 'alla', rannor: [{ axel: 'x', vid: -116.4, fran: 7.2, till: -8 }], mal: { x: -2.6, z: -116.4, nog: 0.9 }, blir: 'smalter' },
    // Krocken: två block från varsitt håll möts och blir en trappa.
    { id: 'stora', x: -7.4, z: -127.2, y: R2, b: 2.2, h: 2.2, vem: 'klibb', rannor: [{ axel: 'x', vid: -127.2, fran: -7.4, till: 7.4 }], mal: { x: -1.1, z: -127.2, nog: 2.2 }, blir: 'krock', med: 'lilla' },
    { id: 'lilla', x: 7.4, z: -127.2, y: R2, b: 1.9, h: 1.1, vem: 'skall', rannor: [{ axel: 'x', vid: -127.2, fran: -7.4, till: 7.4 }], mal: { x: 0.95, z: -127.2, nog: 2.2 }, blir: 'krock', med: 'stora' },
  ],
  bagar: [
    { id: 'bage1', knut: [-2.7, R3, -147], bredd: 3, stjarna: [2.6, R3, -161.4], vagar: [[[0, R3, -148.8], [0, R3 + 0.7, -151.4], [0, R3 + 1, -154], [0, R3 + 0.7, -156.6], [0, R3, -159.2]]] },
    { id: 'bage2', knut: [0.4, R3, -169.6], bredd: 3, stjarna: [6.6, I2, -187.6], vagar: [
      [[2.4, R3, -171.8], [3, R3 + 0.9, -175], [3.8, R3 + 1.5, -178], [4.3, R3 + 1.3, -181.4], [4.5, I2, -184.2]],
      [[-2.4, R3, -171.8], [-4, R3 + 0.9, -174], [-6, R3 + 2.2, -176.4], [-7.6, R3 + 3.3, -178.4], [-8.4, STJARN, -180]],
    ] },
    { id: 'bage3', knut: [2.2, I2, -190.2], bredd: 3, stjarna: [1.7, KRON, -210.4], vagar: [[[4.8, I2, -191.8], [4.6, I2 + 1.1, -195.6], [3.6, I2 + 2.6, -199.6], [1.8, I2 + 3.9, -203.4], [0.5, KRON, -207]]] },
    { id: 'bage4', knut: [-1.8, KRON, -210.6], bredd: 3.4, stjarna: [1.7, KRON, -210.4], vagar: [KANAN], kana: { id: 'skenkanan', vag: KANAN, bredd: 1, r: 1.3, fart: 8.2 } },
  ],
};

const f = (v: Varld) => v.egna as Fjallet;
const liten = (v: Varld) => v.hundar[v.med('skall')], stor = (v: Varld) => v.hundar[v.med('klibb')];
/** Den som har ramlat ner i en klyfta går till backen och upp igen. */
const upp = (h: { x: number; y: number; z: number }): Mal | null => {
  if (h.y > A - 0.5 || h.z < -56.5) return null;
  if (h.z > -33.6) return h.z < -22.6 || h.x < 8.4 ? (h.z < -22.6 && h.x < 7 ? (h.x < 3.2 && h.z < -22 ? { x: 3.2, z: -21, nara: 0.5 } : { x: 11, z: -21.6, nara: 0.5 }) : { x: 11, z: -21.6, nara: 0.5 }) : { x: 11, z: -15.5, nara: 0.4 };
  return h.z < -51 || Math.abs(h.x) > 1.6 ? { x: h.x > 2.4 ? Math.min(h.x, 0) : 0, z: -52.8, nara: 0.4 } : { x: 0, z: -45.5, nara: 0.4 };
};
const paB = (h: { x: number; y: number; z: number }) => h.y > A - 0.5 && (h.z < -33.4 || (h.z < -22.4 && h.x > 4.3));
const uppe = (h: { y: number; z: number }) => h.y > T - 0.6 && h.z < -56;
const isbit = (v: Varld, id: string) => f(v).isen.hitta(id);
/** Ställ dig bakom isblocket och knuffa åt ett håll. Den som står på fel sida går runt, helst på sidan närmast kameran. `nu` säger om det är dags att trycka. */
const knuffa = (v: Varld, i: 0 | 1, id: string, dx: number, dz: number, nu = true): Mal => {
  const q = isbit(v, id), h = v.hundar[i], r = q.d.b / 2 + v.typer[i].kropp.radie + 0.12, sida = Math.sign(h.x - q.x) || 1;
  if ((h.x - q.x) * dx + (h.z - q.z) * dz < -r + 0.35) return { x: q.x - dx * r, z: q.z - dz * r, nara: 0.45, gor: nu ? 'knuffa' : undefined, mot: [dx, dz] };
  if (dx) return h.z > q.z + r * 0.8 ? { x: q.x - dx * (r + 0.4), z: q.z + r + 0.6, nara: 0.2 } : { x: h.x, z: q.z + r + 1, nara: 0.2 };
  return Math.abs(h.x - q.x) > r * 0.8 ? { x: q.x + sida * (r + 0.3), z: q.z + r + 0.6, nara: 0.2 } : { x: q.x + sida * (r + 0.7), z: h.z, nara: 0.2 };
};
const framme = (h: { x: number; z: number }, x: number, z: number, r: number) => Math.hypot(h.x - x, h.z - z) < r;
/** Upp för ett trappsteg av is, eller ut på ett block i en spricka, och rakt fram genom öppningen. Den som står bredvid backar ut först. */
const uppfor = (x: number, fram: number, bort: number, golv: number) => (v: Varld, i: 0 | 1): Mal | null => {
  const h = v.hundar[i];
  if (h.z < bort) return null;
  if (Math.abs(h.x - x) < 0.45 || h.y > golv + 0.5) return { x, z: bort - 0.8, nara: 0.4 };
  return h.z < fram - 0.3 ? { x: h.x, z: fram, nara: 0.25 } : { x, z: fram, nara: 0.35 };
};

const moment: Moment[] = [
  // ---------- Scen 1: Isväggen ----------
  { id: 'svingen', scen: 0, z: -25, x: -3, klar: (v) => f(v).ras[0].f > 0 || paB(liten(v)),
    skall: (v, i) => upp(v.hundar[i]) ?? { x: -3.2, z: -25, gor: f(v).rep.gor === 'redo' ? 'knuffa' : undefined, mot: [1, 0], nara: 0.8 },
    klibb: (v, i) => upp(v.hundar[i]) ?? { x: -5.4, z: -23.6, gor: 'hall', nara: 1 } },
  { id: 'snobron', scen: 0, z: -34, x: -2, klar: (v) => f(v).ras[0].f >= 1, direkt: true,
    skall: (_v, i) => (_v.hundar[i].z > -34.4 && _v.hundar[i].x > 3 ? { x: 5.6, z: -35.2, nara: 0.5 } : { x: -3, z: -36.4, gor: 'skall', nara: 1 }),
    klibb: (v, i) => upp(v.hundar[i]) ?? { x: -6.4, z: -26.4, nara: 0.6 } },
  { id: 'over1', scen: 0, z: -35, klar: (v) => over(v, -34), direkt: true,
    skall: (v, i) => upp(v.hundar[i]) ?? { x: -4, z: -38 },
    klibb: (v, i) => upp(v.hundar[i]) ?? (v.hundar[i].z > -26.5 || Math.abs(v.hundar[i].x + 6.5) > 1.2 ? { x: -6.5, z: -27, nara: 0.4 } : { x: -6.5, z: -37 }) },
  { id: 'isvaggen', scen: 0, z: -54, x: -3, nara: 16, klar: (v) => v.hundar.every(uppe),
    skall: (v, i) => {
      const h = v.hundar[i], r = f(v).rep;
      if (uppe(h)) return uppe(stor(v)) ? null : { x: 7, z: -57, nara: 0.6 };
      if (uppe(stor(v))) return h.y > 2.9 && h.x > 5 ? { x: 8, z: -54.2, nara: 0.6 } : h.z > -46 ? { x: 0, z: -48, nara: 0.5 } : { x: 3.4, z: -54.4, nara: 0.6 };
      if (h.z < -51.8 && h.x > 5 && h.y > 2.9) return { x: r.nu?.id === 'rep2' ? 13 : 6.4, z: -53.9, nara: 0.3 };
      return upp(h) ?? (h.x > -3 && h.z > -47 ? { x: -4.6, z: -44.5, nara: 1 } : { x: -3.7, z: -53.6, gor: r.gor === 'redo' ? 'knuffa' : undefined, mot: [1, 0], nara: 0.9 });
    },
    klibb: (v, i) => {
      const h = v.hundar[i];
      if (uppe(h)) return { x: 3.4, z: -59.6, gor: 'hall', nara: 0.8 };
      return upp(h) ?? (h.x > -3.4 && h.z > -47 ? { x: -5.4, z: -44.5, nara: 1 } : { x: -5.2, z: -52.4, gor: 'hall', nara: 0.7 });
    } },
  // ---------- Scen 2: Istunnlarna ----------
  { id: 'stoppet', scen: 1, z: -85, klar: (v) => isbit(v, 'stoppet').klar,
    skall: () => ({ x: 1.48, z: -86.8, nara: 0.3 }),
    klibb: (v, i) => knuffa(v, i, 'stoppet', 1, 0, framme(liten(v), 1.48, -86.8, 0.7)) },
  { id: 'upp1', scen: 1, z: -87, direkt: true, klar: (v) => over(v, -88.6), skall: uppfor(0, -84.4, -89, T), klibb: uppfor(0, -84.4, -89, T) },
  { id: 'kroken', scen: 1, z: -98, klar: (v) => isbit(v, 'kroken').f >= 1,
    skall: (v, i) => { const q = isbit(v, 'kroken'); return q.klar || q.vz ? null : Math.abs(q.x) < 0.3 && !q.ror ? knuffa(v, i, 'kroken', 0, -1) : knuffa(v, i, 'kroken', -1, 0, framme(stor(v), -1.6, -97.6, 0.7)); },
    klibb: (v) => (Math.abs(isbit(v, 'kroken').x) < 0.3 && !isbit(v, 'kroken').ror ? { x: -3, z: -97, nara: 0.5 } : { x: -1.6, z: -97.6, nara: 0.3 }) },
  { id: 'over2', scen: 1, z: -106, direkt: true, klar: (v) => over(v, -109.4), skall: uppfor(0, -102.8, -110, R2), klibb: uppfor(0, -102.8, -110, R2) },
  { id: 'benbiten', scen: 1, z: -116, x: 2, extra: true, klar: (v) => v.ben.has(1),
    skall: (v) => { const q = isbit(v, 'benbiten'); return q.klar ? (q.f >= 1 ? { x: q.x, z: q.z, nara: 0.2 } : { x: -4.6, z: -116, nara: 0.5 }) : { x: -2.6 - 0.9 - 0.36, z: -116.4, nara: 0.3 }; },
    klibb: (v, i) => { const q = isbit(v, 'benbiten'); return q.klar ? null : knuffa(v, i, 'benbiten', -1, 0, framme(liten(v), -3.86, -116.4, 0.7)); } },
  { id: 'krocken', scen: 1, z: -126, nara: 17, klar: (v) => isbit(v, 'stora').klar,
    skall: (v, i) => knuffa(v, i, 'lilla', -1, 0, framme(stor(v), -9.1, -127.2, 0.8) || isbit(v, 'stora').vx > 0),
    klibb: (v, i) => knuffa(v, i, 'stora', 1, 0, framme(liten(v), 8.8, -127.2, 0.8) || isbit(v, 'lilla').vx < 0) },
  { id: 'upp2', scen: 1, z: -128, direkt: true, klar: (v) => v.hundar.every((h) => h.y > R3 - 0.3 && h.z < -129),
    skall: (v, i) => trappan(v, i), klibb: (v, i) => trappan(v, i) },
  // ---------- Scen 3: Norrskensvägen ----------
  bagen('bage1', -148), overbagen('bage1', -160.4),
  { ...bagen('bage2', -170), nara: 16 },
  { id: 'hogstjarnan', scen: 2, z: -171, x: -2.4, extra: true, nara: 20, klar: (v) => v.ben.has(2), skall: ljusvagen('bage2', 1, [-8.5, -181.5]), klibb: (v, i) => (bage(v, 'bage2').klar ? null : hallbandet('bage2')(v, i)) },
  overbagen('bage2', -185.4),
  { ...bagen('bage3', -191), nara: 20 }, overbagen('bage3', -207.8),
  { id: 'bage4', scen: 2, z: -210, klar: (v) => bage(v, 'bage4').klar, skall: () => ({ x: 0.9, z: -209, gor: 'skall', nara: 0.6 }), klibb: () => ({ x: -1, z: -208.8, gor: 'hall', nara: 0.5 }) },
  { id: 'rutschen', scen: 2, z: -212, direkt: true, klar: (v) => over(v, -233), skall: (v, i) => (v.hundar[i].z < -232 ? { x: -1.4, z: -236 } : { x: 0, z: -212, nara: 0.2 }), klibb: (v, i) => (v.hundar[i].z < -232 ? { x: 1.4, z: -236 } : { x: 0, z: -212, nara: 0.2 }) },
];
function bage(v: Varld, id: string) {
  return f(v).sken.hitta(id);
}
/** Upp ur gropen under den första bågen. */
function urGropen(h: { x: number; y: number; z: number }): Mal | null {
  if (h.y > R3 - 0.5 || h.z > -148.5 || h.z < -159.5) return null;
  return h.z < -154.4 || h.x < 8.4 ? (h.z > -154.6 && h.x < 8 ? { x: h.x, z: -156, nara: 0.4 } : { x: 11, z: -155, nara: 0.5 }) : { x: 11, z: -147.4, nara: 0.4 };
}
/** Den stora ställer sig vid knuten och håller i. */
function hallbandet(id: string) {
  return (v: Varld, i: 0 | 1): Mal | null => {
    const [x, , z] = bage(v, id).d.knut;
    return urGropen(v.hundar[i]) ?? { x: x - 0.4, z: z + 1.2, gor: 'hall', nara: 0.7 };
  };
}
/** Den lilla lyser upp vägen med sina skall, går så långt det bär och skäller igen. Framme skäller den på stjärnan, eller går till `mal`. */
function ljusvagen(id: string, vag: number, mal?: [number, number]) {
  return (v: Varld, i: 0 | 1): Mal | null => {
    const q = bage(v, id), h = v.hundar[i], bitar = q.bitar[vag], a = bitar[0].a, slut = bitar.at(-1)!.b, [sx, , sz] = q.d.stjarna;
    if (h.z < slut[2] + 0.5 && Math.abs(h.y - slut[1]) < 1.2 && Math.hypot(h.x - slut[0], h.z - slut[2]) < 7) return mal ? { x: mal[0], z: mal[1], nara: 0.3 } : { x: sx - Math.sign(sx - slut[0]) * 1.4, z: sz + 0.6, gor: 'skall', nara: 1.4 };
    const grop = urGropen(h), fram = f(v).sken.pa[i]?.[2] ?? -1;
    if (grop) return grop;
    const morkt = bitar.findIndex((b) => b.fast <= 0);
    if (q.vag !== vag || q.nere < 0.95) return fram < 0 ? { x: a[0], z: a[2] + 1.1, nara: 0.4 } : { x: h.x, z: h.z };
    if (morkt >= 0 && Math.hypot(bitar[morkt].a[0] - h.x, bitar[morkt].a[2] - h.z) < 3.4) return { x: h.x, z: h.z, gor: 'skall', nara: 9 };
    const till = kurva(q.d.vagar[vag], Math.min(1, (fram + 3.4) / bitar.length));
    return fram < 0 && h.z > a[2] + 0.2 && Math.abs(h.x - a[0]) > 0.8 ? { x: a[0], z: a[2] + 1, nara: 0.4 } : { x: till[0], z: till[2], nara: 0.1 };
  };
}
function bagen(id: string, z: number): Moment {
  return { id, scen: 2, z, klar: (v) => bage(v, id).klar, skall: ljusvagen(id, 0), klibb: hallbandet(id) };
}
/** Över en båge som sitter fast, mitt på den. */
function overbagen(id: string, slut: number): Moment {
  const ga = (v: Varld, i: 0 | 1): Mal | null => {
    const h = v.hundar[i], q = bage(v, id), pa = f(v).sken.pa[i], [x, , z] = q.d.vagar[0][0], till = kurva(q.d.vagar[0], Math.min(1, ((pa?.[2] ?? -1) + 3) / q.bitar[0].length));
    if (h.z < slut) return null;
    if (pa) return pa[2] > q.bitar[0].length - 4 ? { x: till[0], z: slut - 1, nara: 0.4 } : { x: till[0], z: till[2], nara: 0.1 };
    return urGropen(h) ?? (h.z < q.d.vagar[0].at(-1)![2] ? { x: h.x, z: slut - 1, nara: 0.4 } : Math.abs(h.x - x) > 0.7 ? { x, z: z + 0.9, nara: 0.4 } : { x: till[0], z: till[2], nara: 0.1 });
  };
  return { id: `over-${id}`, scen: 2, z: slut, direkt: true, klar: (v) => over(v, slut), skall: ga, klibb: ga };
}
/** Upp på det lilla blocket, vidare till det stora och upp genom öppningen. */
function trappan(v: Varld, i: 0 | 1): Mal | null {
  const h = v.hundar[i], l = isbit(v, 'lilla'), s = isbit(v, 'stora');
  if (h.y > R3 - 0.3) return h.z < -129.4 ? null : { x: s.x, z: -130.4, nara: 0.4 };
  if (h.y > R2 + 2) return { x: s.x, z: -130.4, nara: 0.4 };
  if (h.y > R2 + 0.9) return { x: s.x, z: s.z, nara: 0.3 };
  return Math.abs(h.x - l.x) > 0.5 && h.z < l.z + 2.6 ? { x: h.x, z: l.z + 2.9, nara: 0.4 } : Math.abs(h.x - l.x) > 0.5 ? { x: l.x, z: l.z + 2.9, nara: 0.4 } : { x: l.x, z: l.z, nara: 0.3 };
}

const godis: Godis[] = [
  ...rad(0, 5, 0, -14, (i) => Math.sin(i * 1.2) * 2 - 0.4, A + 0.7),
];

export const norrskensfjallet = tomBana({
  id: 'norrskensfjallet', miljo: 'fjall', nr: 'Kapitel 6', namn: 'Norrskensfjället', nasta: { nr: 'Kapitel 7', namn: 'Månen' }, vissling: 3.5,
  start: [0, A, 0], bredd: BREDD, zMin: -254, zMax: 12,
  scener: ['Isväggen', 'Istunnlarna', 'Norrskensvägen', 'Släden'],
  block: MARKEN, godis, ben: [{ x: 10.2, y: 7.5, z: -57.3 }, { x: -2.6, y: R2 + 0.5, z: -116.4 }, { x: -8.5, y: STJARN + 0.5, z: -181.9 }],
  skalar: [{ x: 3.2, y: A, z: 3, scen: 0 }, { x: -3.1, y: T, z: -66, scen: 1 }, { x: 3, y: R3, z: -140, scen: 2 }, { x: -3, y: S, z: -238.5, scen: 3 }],
  sak: { x: 4, y: S, z: -248, typ: 'halsduk' },
  moment,
  egna: fjallet(FJALL, [{ id: 'snobron', z: -34 }, { id: 'stoppet', z: -87 }, { id: 'kroken', z: -106 }, { id: 'stora', z: -127 }, { id: 'lilla', z: -127 }, ...FJALL.bagar.map((q) => ({ id: q.id, z: q.knut[2] - 1 }))]),
});
void vid;
