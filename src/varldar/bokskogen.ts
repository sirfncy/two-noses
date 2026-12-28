import { BO, tomBana, type Block, type Godis, type Mal, type Moment } from '../regler/bana';
import { GangLage, type Gang, type P3, type Stam } from '../regler/klattring';
import type { Lovhog } from '../regler/lovhogar';
import type { Lovvall } from '../regler/lovvallen';
import { iLuften, iSkogen, KORG, skogen, type Hatt, type Lyktor, type ParLage, type Skog, type Uggla } from '../regler/skogen';
import type { Bojtrad, Bok, Rotvag } from '../regler/skogsbroar';
import type { Nattgang } from '../regler/skogsmorker';
import { Led, type P2 } from '../regler/skogsvag';
import type { HundLage, Varld } from '../regler/varld';
import { bo, BREDD, fynd, mark, over, rad, rundel, vid, type H } from './delar';
import { IRRBEN, IRRGANG, IRRSAKER } from './irrgangen';
import { JATTETRAD, TRADGODIS, TRADKROPPAR } from './jattetradet';
import { LAB, LABGODIS, LABLOV, LABLYKTA, LABSAKER } from './labyrinten';

/**
 * Kapitel 3: Lysande bokskogen. Den ena ser vägen, den andra kan gå den.
 * Stigen av svampar över mossen, bärnstensstammarna och rotbågen, eldflugorna i dimman och till sist ugglan som sover mitt i vägen.
 */
type Klass = 'skall' | 'klibb';
interface Bro { fran: P3; till: P3; b: number }
const stilla = (h: HundLage) => Math.hypot(h.vx, h.vz) < 0.5;
const nara = (h: HundLage, x: number, z: number) => Math.hypot(h.x - x, h.z - z);

// ---------- 1. Stigen ----------
const hiss = (x: number, z: number, r: number): Hatt => ({ x, z, r, topp: 1.25, sover: 0.1 });
/** Hattarnas storlek och höjd längs en stig, i tur och ordning. Ingen är lik den bredvid. */
const STORLEK = [1.08, 0.9, 1.22, 0.96, 1.14, 0.86, 1.25, 1, 0.92, 1.18], LAGE = [0.06, 0.13, 0.08, 0.15, 0.1, 0.14, 0.07], SIDLED = [0, 0.15, -0.1, 0.12, -0.16, 0.05], OMLOTT = 0.36;
/**
 * En stig av svampar över mossen, från kant till kant. De står så tätt att hattarna går omlott, och man går på dem utan att hoppa.
 * fran och till: var på leden den börjar och slutar. hojd: hur mycket högre den ligger s meter fram. efter: svampen som tråden av ljus kommer från, och nr är den första svampens nummer.
 */
function svampstig(led: Led, fro: number, { skala = 1, fran = -0.1, till = led.langd + 0.1, ojamn = 1, hojd = () => 0, efter, nr }: { skala?: number; fran?: number; till?: number; ojamn?: number; hojd?: (s: number) => number; efter?: number; nr?: number } = {}): Hatt[] {
  const r: number[] = [], langd = () => r.reduce((a, b) => a + 2 * b, 0) - OMLOTT * (r.length - 1);
  while (r.length < 2 || langd() < till - fran) r.push(STORLEK[(r.length * 3 + fro) % 10] * skala);
  // Det som blir över delas lika, så att den sista precis når fram.
  const omlott = OMLOTT + (langd() - (till - fran)) / (r.length - 1);
  let s = fran + r[0];
  return r.map((ri, i) => {
    if (i) s += r[i - 1] + ri - omlott;
    const [x, z] = led.pa(s), [ax, az] = led.pa(s - 0.2), [bx, bz] = led.pa(s + 0.2), l = Math.hypot(bx - ax, bz - az) || 1, ut = i && i < r.length - 1 ? SIDLED[(i + fro) % 6] * ojamn : 0;
    return { x: x - ((bz - az) / l) * ut, z: z + ((bx - ax) / l) * ut, r: ri, topp: 0.05 + (LAGE[(i * 2 + fro) % 7] - 0.05) * ojamn + hojd(s), sover: -1, efter: i ? (nr === undefined ? undefined : nr + i - 1) : efter };
  });
}
/** Porten av rötter i gläntan. Lianen den hänger i slutar mitt över den första svampen. */
const PORT = { z: -20.6, b: 4.8 } as const;
/** Stigen över mossen, från strand till strand. Den är för lång för att någon ska hinna över på ett enda skall. */
const STRAND = { fran: [2, -32.9], till: [1.2, -59.7], kant: -34, over: -58 } as const;
const STIGEN = new Led([[2, STRAND.kant], [2.7, -35.6], [4.7, -36.9], [6.9, -38.7], [7.4, -41.5], [5.3, -43.4], [2.5, -44], [-0.4, -44.5], [-3.1, -45.6], [-5.3, -47.5], [-5.4, -50.4], [-3.2, -52.3], [-0.6, -53.6], [1.1, -55.6], [1.2, STRAND.over]]);
const STIGHATTAR = svampstig(STIGEN, 0, { nr: 0 }), VAGEN: P2[] = STIGHATTAR.map((h) => [h.x, h.z]);
/** Två avstickare till godiset vid sidan om, lika täta som stigen. */
const avstickare = (mot: P2, vidare: P2[], fro: number, nr: number): Hatt[] => {
  const n = STIGHATTAR.map((h, i): [number, number] => [Math.hypot(h.x - mot[0], h.z - mot[1]), i]).sort((a, b) => a[0] - b[0])[0][1], { x, z, r } = STIGHATTAR[n];
  return svampstig(new Led([[x, z], ...vidare]), fro, { fran: r - OMLOTT, efter: n, nr });
};
const OSTER = avstickare([7.4, -41.5], [[9.7, -42.1], [12.3, -44.4]], 3, STIGHATTAR.length), VASTER = avstickare([-5.3, -47.5], [[-7.9, -46.9], [-10.7, -45.3]], 6, STIGHATTAR.length + OSTER.length);
/**
 * Den andra mossen: två led sida vid sida. Mitt i ligger en rot. Den storas svampar växer som en trappa upp på den och ner igen, och den lillas går rakt igenom hålet under.
 * Ljuset räcker precis mellan leden.
 */
const ROTEN = { z: -78.5, topp: 1.42, d: 1, hal: [-3.05, -1.35], kant: -67, over: -90 } as const;
const LED: Record<Klass, Led> = {
  klibb: new Led([[1.6, ROTEN.kant], [2.2, -70.5], [1.6, -74], [2, -77.4], [2, -79.6], [1.5, -83], [2.1, -86.5], [1.6, ROTEN.over]]),
  skall: new Led([[-2, ROTEN.kant], [-2.7, -70.5], [-2, -74], [-2.2, -77.2], [-2.2, -79.8], [-2.8, -83], [-2, -86.5], [-2.4, ROTEN.over]]),
};
const LEDHATTAR: Record<Klass, Hatt[]> = {
  // Två halvor som möts vid roten, och var och en är en trappa på slutet.
  klibb: [-1, 1].flatMap((sida) => {
    const mot = LED.klibb.vid(2, ROTEN.z)[0], hojd = (s: number) => 1.2 * Math.max(0, Math.min(1, 1 - (Math.abs(s - mot) - 1.4) / 9.2));
    return svampstig(LED.klibb, sida + 4, { ojamn: 0.3, hojd, ...(sida < 0 ? { till: mot - 0.45 } : { fran: mot + 0.45 }) });
  }),
  skall: svampstig(LED.skall, 7, { skala: 0.86 }).map((h) => (Math.abs(h.z - ROTEN.z) < 1.5 ? { ...h, x: -2.2, r: 0.8 } : h)),
};

// ---------- 2. Rotlabyrinten ----------
/** Klippan runt vattenfallet, med en håla bakom. */
const FALL = { x: -10.6, z: -102, b: 2.6, djup: 3.2, ben: 0, rep: { id: 'fallrepet', x: -5.5, z: -100.3, r: -4.2, mun: [-7.5, -101] as const } };
const KLIPPA: Block[] = [
  { x: -12.875, topp: 3.9, z: -104.6, b: 2.25, h: 4.2, d: 5.2, typ: 'mur' }, { x: -8.1, topp: 3.9, z: -104.6, b: 2.4, h: 4.2, d: 5.2, typ: 'mur' }, { x: FALL.x, topp: 3.9, z: -106.4, b: 2.6, h: 4.2, d: 1.6, typ: 'mur' },
];
/** En stam som har fallit mot en annan. Den lutar så lite att hundarna kan springa upp. */
const RAMP = { fran: [7.6, -109.6], till: [12.3, -112.6], topp: 2.3 } as const;
const ramp = (): Block[] => Array.from({ length: 9 }, (_, i) => {
  const f = (i + 0.5) / 9, { fran: [x0, z0], till: [x1, z1], topp } = RAMP, l = Math.hypot(x1 - x0, z1 - z0);
  return { x: x0 + (x1 - x0) * f, topp: (topp * (i + 1)) / 9, z: z0 + (z1 - z0) * f, b: 1.15, h: (topp * (i + 1)) / 9 + 0.3, d: l / 9 + 0.05, typ: 'hylla', vrid: Math.atan2(x1 - x0, z1 - z0) };
});
/** Det smala trädet vid den första klyftan. Den stora är så tung att det böjer sig ner över vattnet, och på andra sidan väntar rötterna. */
const BOJ: Bojtrad = {
  id: 'stam1', fot: [4.1, -116.6], ned: [3, -131.6], vinkel: Math.PI, grepp: [], under: [[1.9, -117.2]],
  rot: [3.8, -118.6], hall: Math.atan2(-2.95, -13.65), langd: 15, vila: [0.5, 0.2, 0.06, 0], ner: [0.95, 1.4, 1.75, 2.05], langs: [1.4, 3, 4.6, 6.2, 13.2],
  rotter: [1, -131.3], tipp: [0.1, -131.15], skjuts: [0, 0, -115.2], slut: 11.2, av: [-0.7, 0, -130.9],
};
/** Den ihåliga boken. Bara den lilla kommer in, och guldbenet ligger högst upp. */
const BOKEN = { x: 9.8, z: -137, mitt: [9.8, -137 + 1.8 - BO.r] } as const;
/** Bokens yta: avståndet från mitten åt hållet a på höjden y. Högst upp är den avbruten, och där är kanten bred nog att gå på. */
export const BOKENS = { topp: 6.75, inre: 1.62, kant: 0.92 } as const;
export const bokradie = (y: number, a: number) => (2.62 - 0.115 * y) * (1 + 0.03 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 5 + y * 0.6)) + 0.75 * Math.exp(-Math.max(0, y) * 1.7) * (0.55 + 0.45 * Math.cos(a * 6 + 0.4));
/** Kantens höjd åt hållet a. Lägst är den mot kameran, så att man ser ner i hålet, och där hunden går är den jämn. */
export const bokkant = (a: number) => BOKENS.topp - 0.62 * Math.cos(a);
/** En plats på boken: r meter från mitten, åt hållet a. */
const vidBoken = (r: number, a: number): [number, number] => [BOKEN.mitt[0] + Math.sin(a) * r, BOKEN.mitt[1] + Math.cos(a) * r];
/** Uppför barken åt hållet a, med magen intill, och sedan längs kanten till knoppen på andra sidan hålet. */
const UPPFOR = [[-1.16, 0.95], [-1.1, 2.4], [-1.17, 3.9], [-1.1, 5.35]] as const, KANTEN = [-1.12, -1.5, -1.9, -2.3, -2.68], KANTRADIE = 1.4;
const LOVBOKEN = [4.6, -137.4, 1.75] as const;
const BOKSTAM: Stam = {
  id: 'boken', fot: [6.5, -134.8], ned: [6.5, -134.8], vinkel: Math.PI - 1.12, famn: 2.1, under: [[...BOKEN.mitt]], inne: [BOKEN.mitt[0], BOKEN.mitt[1], 1.75],
  grepp: UPPFOR.map(([a, y]): P3 => { const [x, z] = vidBoken(bokradie(y + 0.6, a) + 0.6, a); return [x, y, z]; }),
  upp: { till: (([x, z]): P3 => [x, bokkant(KANTEN[0]), z])(vidBoken(KANTRADIE, KANTEN[0] - 0.12)), vinkel: Math.PI - 1.12 },
};
const KNOPPEN: P3 = (([x, z]): P3 => [x, bokkant(-2.95) + 0.75, z])(vidBoken(0.95, -2.95));
const BOKKANT: Bok = {
  gang: {
    id: 'boken', halv: 0.22, ramlar: true, stopp: [true, true], linje: KANTEN.map((a): P3 => { const [x, z] = vidBoken(KANTRADIE, a); return [x, bokkant(a), z]; }),
    // Utåt kan den hoppa ner i lövhögen bredvid. Inåt är hålet, och där får den stora inte plats.
    ner: (_x, _y, _z, sida) => (sida > 0 ? [LOVBOKEN[0], 0, LOVBOKEN[1]] : null),
  },
  knopp: KNOPPEN, ben: 1,
};
/** Bokens rotben: åt vilket håll de går, hur långt och hur mycket de svanger. */
const BOKROT: [hall: number, langd: number, svang: number][] = [[0.78, 1.5, 0.1], [1.4, 1.9, -0.2], [2.1, 2.4, 0.3], [2.9, 2, -0.1], [3.6, 2.5, 0.2], [4.3, 1.8, -0.3], [4.95, 1.6, 0.05], [5.62, 1.3, -0.1]];
/** Den långa roten: ut ur stammen, längs stranden på två pelare och sedan fritt ut över vattnet. Punkterna är ovansidan, där den stora går. */
const DAMM = { x0: -3.2, z0: -146, z1: -158.4, z2: -162 } as const;
const PELARE: [x: number, z: number][] = [[-2.9, -159.85], [0.9, -160.45]];
const ROTSTAM = { x: -8.9, z: -159.7, r: 1.6 } as const;
const ROTGANG: Gang = {
  id: 'roten', halv: 0.24, ramlar: true, stopp: [true, true], av: [6.3, 0, -178],
  linje: [[-7.7, 4.35, -159.35], [-6.4, 4.8, -159.2], [-4.6, 5.25, -159.35], [-2.4, 5.42, -159.75], [-0.2, 5.24, -160.2], [1.6, 5.1, -161], [3, 5.14, -162.7], [4.4, 5.3, -165.1], [5.7, 5.45, -167.6], [6.95, 5.5, -170.2], [8.1, 5.4, -172.6]],
  // Bara över stranden går det att hoppa ner, och då landar den mjukt bredvid vännen.
  ner: (x) => (x < 0.6 ? [Math.max(-6, x), 0, -160.2] : null),
};
/** Lövhögarna längs vägen: små att springa rakt igenom, stora att hoppa i, och tre som är så djupa att den lilla försvinner. Den stora landar också i en när den hoppar ner från något. */
const LOVHOGAR: Lovhog[] = ([
  [-6.4, -7, 1.3], [9.4, -26, 1.8], [-6.2, -60.9, 1.6], [7.5, -100, 2.4, 1], [BOJ.skjuts[0], BOJ.skjuts[2], 1.4], [...LOVBOKEN], [-10.8, -153.6, 1.4], [ROTGANG.av![0], ROTGANG.av![2], 1.7], [-7.5, -183, 1.9],
  [9.2, -198, 1.7], [8.4, -224.5, 2.4, 1], [-7.6, -257.6, 1.6], [0, -277.8, 2.5, 1], [-9, -296, 1.7], ...LABLOV,
] as const).map(([x, z, r, djup = 0.25]) => ({ x, z, r, djup }));
/** En fallen bok ligger tvärs över stigen, avbruten på mitten. Där har vinden blåst ihop en hög vall av löv, och framför ligger två stora röksvampar. */
const LOVVALL: Lovvall = { id: 'loven', x0: -2.75, x1: 2.75, z: -64.75, topp: 1.75, d: 1.5, bollar: [[-1.75, -61.7, 0.6, 0.62], [1.9, -61.6, 0.8, 0.84]] };
/** Stocken: en stor torr stam som hänger i tre lianer under roten. */
const STOCKGANG: Gang = { id: 'stocken', halv: 0.22, ramlar: true, linje: [[2.34, 0.03, -161.1], [2.95, 0.42, -162.3], [4.6, 0.56, -165.6], [6.15, 0.6, -168.6], [7.7, 0.55, -171.7], [9.2, 0.42, -174.7], [9.8, 0.03, -175.9]] };
const langsRoten = new GangLage(ROTGANG), paRoten = (x: number, z: number) => langsRoten.vid(x, z)[0];
const STAM2: Stam = {
  id: 'stam2', fot: [-8.6, -156.7], ned: [-8.6, -156.7], vinkel: Math.PI, famn: 1.2, under: [], vaken: true,
  grepp: [[-9.05, 0.95, -157.72], [-8.75, 2.2, -157.86], [-8.5, 3.35, -157.96]], upp: { till: [-6.85, langsRoten.punkt(paRoten(-6.85, -159.25)).y, -159.25], vinkel: Math.PI / 2 },
};
const ROTVAG: Rotvag = {
  stam: STAM2, gang: ROTGANG, stock: STOCKGANG,
  hinder: ([[-4.5, -159.4, -159.7, 0], [-1.2, -160, -160.3, 3.4], [1.75, -161.1, -160.2, 2.8]] as const).map(([x, z, under, kvar]) => ({ s: paRoten(x, z), under: [x > 0 ? 2.1 : x, under], kvar })),
  gunga: { fran: paRoten(PELARE[1][0], PELARE[1][1]), ned: 1.5 },
  lianer: [{ s: 1.2, under: [2.25, -160.75], bit: [2.8, -161.3] }, { s: 2.6, under: [4.5, -161], bit: [4.32, -161.75] }, { s: 12.3 }],
  hanger: { nara: [1.95, 1.2, 0], borta: 2.6 },
  land: -176, hem: [[-1.6, -159.6], [-6.6, -155.6]],
};
const tvars = (z: number, topp: number, d: number, x0: number, x1: number, hal: readonly number[], b: number, hojd: number): Block[] => {
  const kant = [x0, ...hal.flatMap((x) => [x - b / 2, x + b / 2]), x1];
  return kant.slice(1).map((x, i): Block => ({ x: (kant[i] + x) / 2, topp: i % 2 ? hojd : topp, z, b: x - kant[i], h: (i % 2 ? hojd : topp) + 0.4, d, typ: i % 2 ? 'hal' : 'mur' }));
};

// ---------- 3. Dimgläntan ----------
const port = (z: number): Block => ({ x: 0, topp: 5, z, b: PORT.b, h: 5.5, d: 0.9, typ: 'port' });
const HIDET = { x: -9.2, z: -231 } as const;
/** Bäcken, och ormbunken som rullar ut sig över den. */
const BACK = { fran: -261, till: -267, x: 1.5 } as const;
const LYKTOR: Lyktor[] = [
  { id: 'lyktor1', port: port(-206), svarmar: [[-3.6, -184.5], [3.8, -186]], lyktor: [{ x: -9.6, y: 2.3, z: -200.4, nara: 2.9 }, { x: 9.4, y: 2.3, z: -201.6, nara: 2.9 }] },
  { id: 'lyktor2', port: port(-241), svarmar: [[-2.6, -222], [3.2, -221]], lyktor: [{ x: HIDET.x, y: 1.45, z: HIDET.z + 1.8 - BO.r, nara: 1.3 }, { x: 9.6, y: 3.3, z: -233.4, nara: 1.9, over: 1.2 }], vem: ['skall', 'klibb'] },
];
/** Snåret på var sida om en port. */
const snar = (z: number, fram = 0.6, bak = 0.6): Block[] => [-1, 1].map((s) => ({ x: s * 8.2, topp: 5, z: z + (fram - bak) / 2, b: 11.6, h: 5.5, d: fram + bak, typ: 'mur' }));
/** Första mörkret: två vallar av rötter tvärs över, med en port i den första och två öppningar i den andra. Den högra öppningen är en blindgång. */
const vall = (x0: number, x1: number, z0: number, z1: number): Block => ({ x: (x0 + x1) / 2, topp: 4, z: (z0 + z1) / 2, b: x1 - x0, h: 4.4, d: z0 - z1, typ: 'osynlig' });
const VALLAR = { a: -248.9, b: -254.5, tjock: 1.2, port: [3.6, 6.8], vanster: [-10.2, -6.8], hoger: [8.4, 11.6], stang: 4.7 } as const;
const NATT: Nattgang = {
  fran: -243, till: BACK.fran,
  vallar: [
    vall(-14, VALLAR.port[0], VALLAR.a + 0.6, VALLAR.a - 0.6), vall(VALLAR.port[1], 14, VALLAR.a + 0.6, VALLAR.a - 0.6),
    vall(-14, VALLAR.vanster[0], VALLAR.b + 0.6, VALLAR.b - 0.6), vall(VALLAR.vanster[1], VALLAR.hoger[0], VALLAR.b + 0.6, VALLAR.b - 0.6), vall(VALLAR.hoger[1], 14, VALLAR.b + 0.6, VALLAR.b - 0.6),
    vall(VALLAR.stang - 0.5, VALLAR.stang + 0.5, VALLAR.b - 0.6, BACK.fran + 0.2),
  ],
  port: vall(VALLAR.port[0], VALLAR.port[1], VALLAR.a + 0.4, VALLAR.a - 0.4), klocka: [8.6, -246.6],
  bro: Array.from({ length: 8 }, (_, i) => ({ x: BACK.x, topp: 0.14, z: BACK.fran + 0.5 - (i + 0.5) * 0.88, b: 2.2, h: 0.5, d: 0.9, typ: 'osynlig' as const })), krok: 1,
  svampar: [[1.6, -252.9], [-1.4, -250.4], [-4.4, -252.9], [-6.2, -250.3], [-10.9, -252.2], [-6.1, -256.4], [-9.6, -257.6], [-4.6, -258.9], [-2.4, -256.6]], blind: [9.6, -258.2, 2.6],
};
/** Lyktorna: den första växer strax innanför porten och kan hänga vid ormbunken. */
const LYKTAN = [{ krokar: [{ id: 'grenen', x: -2.6, y: 1.85, z: -245.4 }, { id: 'ormbunken', x: 3.5, y: 1.85, z: -259.2 }] }, LABLYKTA];
/** Högre än den lilla kan hoppa. */
const HALL: Block = rundel(8.9, -232.6, 1.5, 3.6, 'sten');

// ---------- 4. Jätteugglan ----------
const UGGLA: Uggla = {
  x: 0, z: -320.4, r: 4.1, zon: -280, korg: [0, -314],
  spar: [
    // Först smyger de ihop.
    [-3, -289, 'skall', 0], [3, -289.6, 'klibb', 0],
    // Sedan var sin gång.
    [-2.6, -293.6, 'skall', 1], [3.7, -295, 'klibb', 2], [-3.6, -298.6, 'skall', 3], [2.4, -301.2, 'klibb', 4],
    [-KORG.plats, -314, 'skall', 5], [KORG.plats, -314, 'klibb', 5],
  ],
  start: [[-1.15, -277.4], [1.05, -278]], delar: [1, 5],
  // Mossan ligger så tätt att den stora går från tuva till tuva.
  kvistar: { fran: -302.6, till: -312.5, tuvor: ([[2.6, -303.2], [3.6, -304.3], [3.3, -305.7], [2, -306.4], [0.6, -306.7], [-0.8, -307.2], [-1.6, -308.4], [-1, -309.7], [0.4, -310.2], [1.6, -310.9], [1.9, -312.2]] as const).map(([x, z]) => [x, z, 0.84]) },
  blickar: [
    [{ typ: 'vanster', vila: 1.6, tid: 1.7 }, { typ: 'bada', vila: 2.3, tid: 1.5 }, { typ: 'fint', vila: 2.6, tid: 0 }, { typ: 'hoger', vila: 1.9, tid: 1.6 }],
    [{ typ: 'fint', vila: 1.8, tid: 0 }, { typ: 'hoger', vila: 1.5, tid: 1.4 }, { typ: 'bakat', vila: 1.7, tid: 3 }, { typ: 'svep', vila: 2.7, tid: 2.9 }, { typ: 'bada', vila: 2.4, tid: 1.3 }, { typ: 'vanster', vila: 1.4, tid: 1.2 }],
    [{ typ: 'bada', vila: 2.6, tid: 1.3 }, { typ: 'fint', vila: 2.1, tid: 0 }, { typ: 'svep', vila: 1.6, tid: 2.6 }, { typ: 'vanster', vila: 2.6, tid: 1.2 }, { typ: 'hoger', vila: 1.7, tid: 1.2 }, { typ: 'bakat', vila: 2.4, tid: 2.4 }],
  ],
  flyg: [[0, 0, 0, -314], [1.5, 0, 1.6, -314.3], [3.4, 0.2, 6.4, -317], [5.8, 1.6, 13, -327.5], [8.2, 3, 16.6, -341.5], [10.8, 1.8, 16.2, -358.5], [13.6, -1.6, 12.2, -377], [16, -2.2, 6.8, -392.5], [18, -0.8, 2.2, -404.5], [19.6, 0, 0, -411]],
  luftben: [[3.3, -1], [4.8, 1], [14.6, -1], [16, 1], [17.4, -1]],
};
const MOSSA = { x: -4.4, z: -506 };
/** Här slutar skogen, vid havet. */
export const SLUT = -520;

// ---------- Det som är i vägen ----------
/** Stenarna på marken: x, z och storlek. De största får man hoppa upp på. */
const STENAR: [x: number, z: number, r: number][] = [
  [-12.9, 12, 0.53], [12.7, 0.8, 0.33], [8.3, -29.3, 0.26], [-13, -9.5, 0.16], [-10.6, -0.3, 0.34], [-11.7, 0.6, 0.22], [6.4, -18.4, 0.28], [4.7, 9.8, 0.35], [-12.6, -14.9, 0.21], [-12.6, 4.9, 0.24], [-14.3, -15.4, 0.19], [-13.4, -33, 0.22],
  [-7.4, 0.2, 0.23], [14.1, -60.3, 0.2], [6.5, -62.3, 0.34], [4.7, -61.5, 0.23], [-12.9, -107.6, 0.23], [-11.1, -93.2, 0.16], [-6.4, -98, 0.18], [6.9, -113, 0.37], [-4.7, -132.5, 0.18], [-13.3, -156.2, 0.35], [-13, -132.4, 0.55], [-12.3, -130.3, 0.56],
  [13.3, -131.6, 0.36], [-11.9, -182.9, 0.38], [13.7, -213.5, 0.2], [6.4, -237.2, 0.35], [14, -188, 0.26], [13.9, -224.8, 0.3], [-11.4, -214.1, 0.16], [-4.8, -224.1, 0.43], [13, -191.8, 0.31], [-5.3, -235.6, 0.27], [10, -194.7, 0.4], [11.7, -248.7, 0.31],
  [-13.6, -192.6, 0.33], [13.6, -256.4, 0.17], [-14.1, -220.5, 0.43], [-6.7, -284.6, 0.55], [-10.7, -318.8, 0.38], [-12.5, -328.4, 0.38], [9.9, -302.2, 0.17], [13, -275.2, 0.18], [8.9, -309.3, 0.17], [-11.9, -328.3, 0.16], [11, -304.5, 0.4], [-12.8, -274.5, 0.36],
  [-5.4, -268.5, 0.17], [-8.2, -326.6, 0.22], [-10.1, -280.5, 0.49], [-13.1, -288.7, 0.36], [-14.1, -298, 0.51], [-14, -282.5, 0.18], [10.8, -310.4, 0.18], [10.5, -303.7, 0.24], [-6.3, -301.3, 0.55], [6.7, -289.6, 0.16], [5.6, -306.6, 0.42], [12.7, -421.4, 0.16],
  [-12.4, -411.3, 0.41], [13.9, -412.7, 0.16], [-5.7, -411.1, 0.21], [-11.8, -413.7, 0.54], [-10.4, -497.5, 0.42], [11.2, -503.5, 0.38], [9.6, -511.2, 0.27], [-11.7, -510.6, 0.5],
  // Vid grottan och hällen.
  [FALL.x - 3.4, FALL.z + 0.7, 0.5], [FALL.x - 2.2, FALL.z + 0.75, 0.34], [FALL.x + 1.8, FALL.z + 0.3, 0.32], [FALL.x + 3.8, FALL.z - 0.7, 0.5], [HALL.x - 2.2, HALL.z + 1.1, 0.5], [HALL.x - 1.6, HALL.z + 1.75, 0.32],
];
/** Klocksvamparna i gläntan och vid mossen. */
const KLOCKOR: [x: number, z: number][] = [[-3.4, -12], [-6.2, -26.6]];
/** Lysbäret, och de höga svamparna med ben på: x, höjd, z och numret på benet. */
const LYSBAR = { x: -12.1, z: -185.3 } as const;
const LYSBEN: [x: number, topp: number, z: number, nr: number][] = [[-11, 2.3, -188.4, 44], [-6.2, 2.4, -192.4, 43], [-10.8, 2.5, -196.2, 59]];
/** Fötterna till lyktblommorna. */
const LYKTFOT: [x: number, z: number][] = [[-11.7, -202.4], [11.9, -203.4], [12.4, -235.4]];
/** Allt som syns och står i vägen måste ha en kropp: x, z, radie och höjd. */
const foremal = (): [number, number, number, number][] => [
  ...STENAR.filter(([, , r]) => r > 0.19).map(([x, z, r]): [number, number, number, number] => [x, z, r * 1.15, r * 1.1]),
  ...KLOCKOR.map(([x, z]): [number, number, number, number] => [x - 0.15, z + 0.3, 1.2, 2.3]),
  ...LYKTFOT.map(([x, z]): [number, number, number, number] => [x, z, 0.3, 2.4]),
  // Boken är tjockare nertill än väggen i reglerna. Hålet är fritt.
  ...Array.from({ length: 15 }, (_, i): [number, number, number, number] => [...vidBoken(2.4, 0.62 + (i / 14) * (2 * Math.PI - 1.24)), 0.44, 2.6]),
  ...BOKROT.flatMap(([a, l, v]): [number, number, number, number][] => [[...vidBoken(2.9, a), 0.42, 0.75], [...vidBoken(2.9 + l * 0.4, a + v * 0.4), 0.28, 0.36]]),
  [MOSSA.x, MOSSA.z, 1.2, 2.2],
  // En tjock rot från den stora stammen.
  [12.2, -27.9, 0.4, 0.45],
  ...LYSBEN.map(([x, , z]): [number, number, number, number] => [x, z, 0.26, 1.7]),
  ...PELARE.map(([x, z]): [number, number, number, number] => [x, z, 0.62, 3.2]),
  ...IRRSAKER, ...LABSAKER, ...TRADKROPPAR,
];

const SKOG: Skog = {
  stigar: [
    { id: 'glantan', klocka: KLOCKOR[0], hattar: [hiss(4.6, -15.4, 1.4), hiss(-7.8, -15.6, 1.25), hiss(1.2, -8.4, 1.3)] },
    { id: 'stigen', klocka: KLOCKOR[1], badd: [1.8, -30.6, 1.8], hattar: [...STIGHATTAR, ...OSTER, ...VASTER] },
    { id: 'leden', hattar: [...LEDHATTAR.klibb, ...LEDHATTAR.skall] },
    { id: 'lysbaren', bar: true, hattar: LYSBEN.map(([x, topp, z], i): Hatt => ({ x, z, r: [1.12, 1.02, 1.18][i], topp, sover: topp - 0.45, mjuk: true })) },
  ],
  bar: { frukt: 0, stig: 'lysbaren', godis: LYSBEN.map(([, , , nr]) => nr), vagg: { x: 0, z: -204.4, b: 28 } },
  lian: { id: 'lianen', stig: 0, hatt: 0, port: port(PORT.z), topp: 3.72 },
  boj: BOJ, rot: ROTVAG, boken: { stam: BOKSTAM, bok: BOKKANT },
  fall: FALL,
  paraply: { x: -8.6, z: -216, r: 1.7, topp: 1.15 },
  par: LYKTOR,
  lyktor: LYKTAN, natt: NATT, irr: IRRGANG, lab: LAB, trad: JATTETRAD,
  // Klippan och strandkanten runt dammen.
  runt: [[FALL.x, FALL.z - 2.9, 3], ...Array.from({ length: 6 }, (_, i): [number, number, number] => [DAMM.x0 + 1.7, DAMM.z0 - 1.7 - i * 1.9, 1.15]), ...Array.from({ length: 8 }, (_, i): [number, number, number] => [DAMM.x0 + 3.6 + i * 1.9, DAMM.z0 - 1.7, 1.15])],
  foremal: foremal(),
  uggla: UGGLA,
  lov: LOVHOGAR, vall: LOVVALL,
  puffar: [[-8.6, -61.4, 0.6], [-7, -63.3, 0.45], [-10.4, -63, 0.5], [8.2, -61.2, 0.5], [9.8, -62.9, 0.6], [11.6, -61.8, 0.45]],
  igelkott: { fran: [-10, -131.8], till: [-4.4, -131.4] },
  toner: ([[4.6, -215.8], [5.5, -213.5], [7.5, -212.2], [9.8, -212.4], [11.6, -213.9], [12.4, -216.2]] as const).map(([x, z], ton) => ({ x, z, r: 0.9, ton })),
};

// ---------- Godis: 25 per scen ----------
// Ordningen får inte ändras: sparningen pekar ut godiset med dess nummer.
/** Benet över en av de höga svamparna. */
const lysben = (n: number): Godis => { const [x, topp, z] = LYSBEN[n]; return vid(2, x, topp + 0.85, z); };
const paStigen = (s: number, x = STIGEN.pa(s)[0], z = STIGEN.pa(s)[1]): Godis => vid(0, x, 0.85, z);
const godis: Godis[] = [
  // 1. Stigen
  ...rad(0, 3, -0.5, -5.4, (i) => Math.sin(i * 1.3) * 1.5), vid(0, -7.8, 3.5, -15.6), vid(0, 1.2, 3.5, -8.4), vid(0, -11.5, 0.7, -8), vid(0, 11.8, 0.7, -5.5), vid(0, 0, 0.7, -22.8), vid(0, 9.4, 0.7, -25.4),
  vid(0, 2.2, 0.7, -30.4), paStigen(6.6), paStigen(14.5), paStigen(23), vid(0, OSTER.at(-1)!.x, 0.85, OSTER.at(-1)!.z), vid(0, VASTER.at(-1)!.x, 0.85, VASTER.at(-1)!.z), vid(0, 2, 2.1, -78.5), vid(0, -2.2, 0.8, -78.5),
  vid(0, -12.3, 0.7, -12.6), vid(0, 12.4, 0.7, -17.4), vid(0, 12.4, 0.7, -61.2), vid(0, -12, 0.7, -31, { jord: true }),
  // 2. Rotlabyrinten
  ...rad(1, 2, -96.5, -101, (i) => 1.2 - i * 1.2), vid(1, 6.6, 0.7, -100.4), vid(1, 8.3, 0.7, -101.2), vid(1, 9.2, 1.55, -110.6), vid(1, 12, 2.9, -112.4), vid(1, 2.95, 3, -122.6), vid(1, 2.15, 3.2, -126.3),
  vid(1, -1.6, 0.7, -131.6), vid(1, IRRBEN.mitten[0], 0.7, IRRBEN.mitten[1]), vid(1, IRRBEN.vast[0], 0.7, IRRBEN.vast[1]), vid(1, -12, 0.7, -153.6), vid(1, -5.6, 6, -159.2), vid(1, -0.6, 6.1, -160.2), vid(1, 10.4, 0.7, -160.2), vid(1, 4.7, 1.4, -165.8), vid(1, 6.7, 1.4, -169.7),
  vid(1, 12.6, 0.7, -95), vid(1, -12.4, 0.7, -114), vid(1, 13, 0.7, -144), vid(1, IRRBEN.hogen[0], 0.7, IRRBEN.hogen[1], { jord: true }),
  // 3. Dimgläntan
  vid(2, -0.7, 0.7, -181.5), lysben(1), lysben(0), vid(2, 11.6, 0.7, -193), vid(2, 0, 0.7, -208.6), vid(2, 5.5, 2.2, -213.5), vid(2, 9.8, 2.2, -212.4), vid(2, 12.4, 2.2, -216.2),
  vid(2, -12.4, 0.7, -210.6), vid(2, 12.6, 0.7, -225), ...rad(2, 2, -225.5, -229, (i) => i * 2 - 1), vid(2, HIDET.x, 0.7, -230.4), vid(2, 8, 2.2, -232), vid(2, -3.6, 0.7, -245), vid(2, -11.6, 0.7, -252.6), vid(2, BACK.x, 0.8, -264),
  lysben(2), vid(2, 12.6, 0.7, -204), vid(2, 12.4, 0.7, -247), vid(2, -12.2, 0.7, -223, { jord: true }),
  // 4. Jätteugglan: innan hon vaknar, i luften, i labyrinten och i jätteträdet
  ...rad(3, 2, -272.6, -276.4, (i) => i * 2 - 1), vid(3, -3.5, 0.7, -287.4), vid(3, -3.1, 0.7, -294), vid(3, -10.4, 0.7, -292), vid(3, 10.8, 0.7, -297), vid(3, 11.8, 0.7, -275),
  ...iLuften(UGGLA).map(([x, y, z]) => vid(3, x, y, z)), vid(3, 9.4, 0.7, -409.6, { jord: true }), ...LABGODIS, ...TRADGODIS,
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
/** Går längs en stig av svampar mot en plats s meter fram, i korta bitar så att den aldrig genar över vattnet. Från stranden går man först dit svamparna börjar, och är nästa svamp inte vaken än står den still. */
const langs = (v: Varld, h: HundLage, led: Led, hattar: readonly Hatt[], s: number, kant: number, land: number): Mal => {
  const [jag, ut] = led.vid(h.x, h.z), pa = (q: number, nara = 0.3): Mal => { const [x, z] = led.pa(q); return { x, z: q <= 0 ? z + 0.8 : q >= led.langd ? z - 1.3 : z, nara }; };
  // Ytterst på en udde i strandkanten går den först rakt in på land.
  if (ut > 1.1 && h.z > kant - 1.6 && h.z < kant + 0.1) return { x: h.x, z: kant + 0.9, nara: 0.2 };
  // Den som ska tillbaka för att hämta sin vän går ända fram till den sista svampen, annars står den kvar på land.
  if (ut > 1.1 && h.z < land + 0.6 && s < led.langd) { const [x, z] = led.pa(led.langd); return { x, z: z - 0.7, nara: 0.25 }; }
  if (ut > 1.1 && (h.z > kant || h.z < land + 0.6)) return pa(h.z > kant ? 0 : led.langd);
  const nu = Math.max(jag - 1.6, Math.min(jag + 1.6, s)), fram = Math.sign(nu - jag), dit = led.pa(nu + fram * 0.6), { iMossen } = iSkogen(v);
  const sover = iMossen.some((k) => k.niva < 0.75 && hattar.includes(k.h) && Math.hypot(k.h.x - dit[0], k.h.z - dit[1]) < k.h.r * 0.8 && Math.hypot(k.h.x - h.x, k.h.z - h.z) > k.h.r * 0.7);
  return sover ? { x: h.x, z: h.z } : pa(nu);
};
/** Klocksvampen, bädden och stigen: den ena väcker ljuset, den andra går genom det och bär det i pälsen, och så går de tätt ihop. */
function stigen(nr: number): Moment {
  const { fran, kant, over: land } = STRAND, slut = STIGEN.langd, { klocka, badd } = SKOG.stigar[nr], [kx, kz] = klocka!, [bx, bz] = badd!;
  const gor = (min: Klass) => (v: Varld, i: H): Mal | null => {
    const s = iSkogen(v), q = s.stigar[nr], h = v.hundar[i], van = v.hundar[i ? 0 : 1];
    if (!s.ljus) return min === 'skall' ? { x: kx + 1.7, z: kz + 1.2, nara: 0.6, gor: q.kvar < 0.3 ? 'skall' : undefined } : { x: bx, z: bz, nara: 0.5 };
    const jag = STIGEN.vid(h.x, h.z)[0], hans = STIGEN.vid(van.x, van.z)[0], ga = (till: number) => langs(v, h, STIGEN, STIGHATTAR, till, kant, land);
    // Den som lyser går först och håller sig strax före. Är vännen långt efter vänder den om.
    if (min === 'klibb') return h.z < land && hans > slut - 6 ? { x: 0.8, z: land - 2.4, nara: 0.4 } : hans < 1 && nara(van, fran[0], fran[1]) > 3.4 && h.z > kant ? { x: fran[0], z: fran[1], nara: 0.4 } : ga(hans < jag - 5.5 ? hans + 2.5 : Math.max(jag, Math.min(slut, hans + 3.4)));
    return jag < 0.2 && nara(van, fran[0], fran[1]) > 1.6 && hans < 1.5 ? { x: fran[0] - 1.1, z: fran[1] + 0.7, nara: 0.4 } : ga(van.z < land ? slut : Math.max(jag, hans - 1.7));
  };
  return { id: 'stigen', scen: 0, x: -2, z: -29, klar: (v) => over(v, land), skall: gor('skall'), klibb: gor('klibb') };
}
/** Lövvallen: de hoppar på var sin röksvamp, nästan samtidigt. */
function loven(): Moment {
  const { id, z, bollar } = SKOG.vall;
  const gor = (egen: 0 | 1) => (v: Varld, i: H): Mal => {
    const q = iSkogen(v).vall, h = v.hundar[i], van: H = i ? 0 : 1, hans = q.vid(van), n = hans === egen ? 1 - egen : egen, [x, bz, r] = bollar[n], framme = q.vid(i) === n;
    // Den hoppar med så fort vännen gör det. Händer det inget visar den hur, i en lugn takt.
    const med = !!q.sats[van] || q.kvar[1 - n] > 0, visar = hans === 1 - n && Math.min(...q.tid) > 2 && v.stegNr % 108 === (i ? 0 : 54);
    return { ...(framme && q.pa(i) === n ? { x: h.x, z: h.z } : { x, z: bz + r + 0.55 }), nara: 0.6, gor: framme && (med || visar) ? 'skall' : undefined };
  };
  return { id, scen: 0, x: 0, z: z + 2.8, nara: 7, direkt: true, klar: (v) => iSkogen(v).vall.oppen > 0.5, skall: gor(0), klibb: gor(1) };
}
/** Sida vid sida över den andra mossen: den stora lyser för båda, och den ena går över roten medan den andra går under. */
function leden(): Moment {
  const { kant, over: land } = ROTEN;
  const gor = (min: Klass) => (v: Varld, i: H): Mal => {
    const h = v.hundar[i], van = v.hundar[i ? 0 : 1], annan: Klass = min === 'skall' ? 'klibb' : 'skall', bredvid = (k: Klass) => LED[k].vid(h.x, h.z)[1], paFel = h.z < kant - 0.6 && h.z > land + 0.6 && bredvid(annan) < bredvid(min) && bredvid(min) > 1.2;
    const vems = paFel ? annan : min, led = LED[vems], ga = (z: number) => langs(v, h, led, LEDHATTAR[vems], z > kant ? 0 : z < land ? led.langd : led.vid(led.pa(led.vid(h.x, z)[0])[0], z)[0], kant, land);
    // Genom hålet i roten kommer bara den lilla. Står den stora på fel led framför den går hon tillbaka till stranden och byter.
    if (paFel && min === 'klibb' && h.z > ROTEN.z) return ga(kant + 0.5);
    if (min === 'skall') return ga(van.z < land + 1 ? land - 0.5 : Math.min(h.z + 0.2, van.z > kant ? kant - 0.2 : van.z + 0.3));
    return ga(van.z > h.z + 5 ? van.z - 2.4 : Math.min(h.z, van.z < land + 1 ? land - 0.5 : Math.max(land - 0.5, van.z - 2.6)));
  };
  return { id: 'leden', scen: 0, x: 0, z: -68, klar: (v) => over(v, land), skall: gor('skall'), klibb: gor('klibb') };
}
/** Över något smalt som man går ovanpå: ställ dig rakt framför, följ det och gå sedan vidare till platsen bortom. */
const overGangen = (g: GangLage, bortom: P2) => (v: Varld, i: H): Mal => {
  const h = v.hundar[i], a = g.pa[i], vidare = { x: bortom[0], z: bortom[1], nara: 0.5 };
  if (a) { const q = g.punkt(a.s + 1.8); return a.s > g.langd - 1.4 ? vidare : { x: q.x, z: q.z, nara: 0.1 }; }
  const q = g.punkt(0), fx = Math.sin(q.hall), fz = Math.cos(q.hall), fram = (h.x - q.x) * fx + (h.z - q.z) * fz, ut = (h.x - q.x) * fz - (h.z - q.z) * fx;
  if (fram > g.langd * 0.6) return vidare;
  return Math.abs(ut) > 0.28 ? { x: q.x - fx * 0.8, z: q.z - fz * 0.8, nara: 0.15 } : { x: q.x + fx * 1.2, z: q.z + fz * 1.2, nara: 0.1 };
};
/** Ytterst på en udde i strandkanten går den rakt in på land först. Annars genar den över vattnet, om och om igen. */
const franUdden = (h: HundLage, strand: number): Mal | null => (h.paMarken && Math.abs(h.y) < 0.1 && h.z < strand - 0.1 && h.z > strand - 2.4 ? { x: h.x, z: strand + 0.6, nara: 0.3 } : null);
/** Det smala trädet: den lilla tänder greppen, den stora klättrar ut i toppen och böjer ner det med sin tyngd, och den lilla springer över och biter i roten så att den griper tag i kronan. */
function bojen(): Moment {
  const { fot, under: [[ux, uz]], rotter: [rx, rz], ned } = SKOG.boj, LAND = -130.2;
  return {
    id: 'stam1', scen: 1, x: fot[0], z: -112, direkt: true, klar: (v) => iSkogen(v).boj.klar && over(v, LAND),
    // Reser sig trädet medan den lilla är på andra sidan, och den stora har klättrat ner, hämtas den.
    fel: (v, i) => { const q = iSkogen(v).boj; return v.hundar[i].z < -127 && !q.landat && !q.fas && !q.kast; },
    skall: (v, i) => {
      const q = iSkogen(v).boj, h = v.hundar[i], inat = franUdden(h, -120);
      if (inat && !q.gang.pa[i]) return inat;
      if (h.z < -128.6 && !q.gang.pa[i]) return q.klar ? { x: -0.6, z: -132.6, nara: 0.6 } : { x: rx - 1.7, z: rz + 0.3, nara: 0.5, gor: q.vakna <= 0 ? 'skall' : undefined };
      if (q.landat) return overGangen(q.gang, [q.d.av[0], q.d.av[2] - 1])(v, i);
      // Den tänder bara nästa grepp, när den som klättrar behöver det.
      return { x: ux, z: uz, nara: 0.5, gor: q.fas === 'sitter' && q.tanda < q.sist && q.tanda <= q.pa + 1 ? 'skall' : undefined };
    },
    klibb: (v, i) => { const q = iSkogen(v).boj, inat = !q.gang.pa[i] && franUdden(v.hundar[i], -120); if (inat) return inat; return q.klar ? (v.hundar[i].z < -128.6 && !q.gang.pa[i] ? { x: ned[0], z: ned[1] - 0.8, nara: 0.6 } : overGangen(q.gang, ned)(v, i)) : { x: fot[0], z: fot[1], nara: 0.6, gor: 'skall' }; },
  };
}
/** Rotlabyrinten: de öppnar för varandra, en gång var. Reglerna vet var var och en ska. */
function irrgangen(): Moment {
  const ga = (v: Varld, i: H): Mal => iSkogen(v).irr.mal(i);
  return { id: 'irrgangen', scen: 1, x: -6, z: -142.5, nara: 9, klar: (v) => over(v, IRRGANG.r[4] - 0.4), skall: ga, klibb: ga };
}
/** Den långa roten: den stora går ovanpå, och den lilla springer under och viker undan bladen. Ute över vattnet gungar den stora roten så att lianerna slaknar, och då biter den lilla upp knutarna på stocken. */
function roten(): Moment {
  const { stam: { fot, id }, hinder, lianer, land: LAND } = SKOG.rot, bortom: P2 = [9.2, LAND - 1.4], bredvid: P2 = [6.8, LAND - 2];
  return {
    id, scen: 1, x: fot[0], z: -148, nara: 13, direkt: true, klar: (v) => over(v, LAND), // Kommer båda över på något annat sätt är det också bra.
    skall: (v, i) => {
      const q = iSkogen(v).rot, stor = v.med('klibb'), a = q.gang.pa[stor], n = q.tur;
      const pa = q.stock.pa[i];
      if (pa && n === lianer.length - 1 && pa.s > lianer[n].s - 0.8) { const { x, z } = q.stock.punkt(lianer[n].s); return { x, z, nara: 0.6, gor: q.slak > 0 ? 'skall' : undefined }; }
      if (pa || (q.stock.oppen && n < 0)) return overGangen(q.stock, bortom)(v, i);
      if (n === lianer.length - 1) return q.stock.oppen ? overGangen(q.stock, bortom)(v, i) : { x: lianer[1].under![0], z: lianer[1].under![1], nara: 0.4 };
      const stangt = hinder.findIndex((k, m) => q.vikt[m] < 0.5 && (!a || a.s < k.s));
      // Först bladen, ett i taget där den stora är på väg, och sedan knutarna.
      if (stangt >= 0) { const { s, under: [x, z] } = hinder[stangt]; return { x, z, nara: 0.6, gor: q.kvar[stangt] <= 0 && (stangt === 0 ? !!q.klatt.fas || !!a : !!a && s - a.s < 2.6) ? 'skall' : undefined }; }
      const [x, z] = a && a.s < hinder.at(-1)!.s ? hinder.at(-1)!.under : lianer[n].under!;
      return { x, z, nara: 0.5, gor: q.slak > 0 ? 'skall' : undefined };
    },
    // Den stora väntar en bit bort, så att den lilla får plats att kliva av stocken.
    klibb: (v, i) => (iSkogen(v).rot.klar ? overGangen(iSkogen(v).rot.stock, bredvid)(v, i) : { x: fot[0], z: fot[1], nara: 0.6, gor: 'skall' }),
  };
}
/** Den ihåliga boken: den lilla lyser inifrån. Uppe på kanten öppnar sig knoppen när det lyser ur hålet, och bara den stora når den. */
function boken(): Moment {
  const { stam: { fot }, bok } = SKOG.boken;
  return {
    id: 'boken', scen: 1, extra: true, x: BOKEN.x, z: BOKEN.z, klar: (v) => v.ben.has(bok.ben),
    skall: (v) => { const { klatt: q, gang, oppen } = iSkogen(v).bok, b = gang.pa[v.med('klibb')]; return { x: BOKEN.mitt[0], z: BOKEN.mitt[1], nara: 0.5, gor: (q.fas === 'sitter' && q.lyser < 0.4) || (b && !b.sprang && b.s > gang.langd - 1.2 && oppen < 0.1) ? 'skall' : undefined }; },
    klibb: () => ({ x: fot[0], z: fot[1], nara: 0.6, gor: 'skall' }),
  };
}
/** Över en bred bro som man går på som vanligt. */
const overBron = ({ fran, till, b }: Bro, sida: number) => (v: Varld, i: H): Mal => {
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
/** Första mörkret: den stora bär lyktan, den lilla håller sig i skenet och väcker det som sover. Sist tror ormbunken att det är morgon och rullar ut sig till en bro. */
function morkret(): Moment {
  const gor = (sida: number) => { const bro = overBron(UTRULLAD, sida); return (v: Varld, i: H): Mal => { const { natt } = iSkogen(v); return natt.utrullad >= 1 ? bro(v, i) : natt.mal(i); }; };
  return { id: 'morkret', scen: 2, x: 0, z: -252, nara: 15, klar: (v) => iSkogen(v).natt.utrullad >= 1 && over(v, BACK.till - 1), fel: (v, i) => iSkogen(v).ljuset.vilse(i), skall: gor(-0.4), klibb: gor(0.5) };
}
/** De smyger en i taget, från märke till märke. Rör sig den andra stannar datorns hund genast. */
function smyga(): Moment {
  const gor = (min: Klass, sida: number) => (v: Varld, i: H): Mal | null => {
    const s = iSkogen(v), u = s.uggla, h = v.hundar[i], van = v.hundar[i ? 0 : 1], jag = { x: h.x, z: h.z }, start = { x: sida * 2.4, z: UGGLA.zon + 1.2, nara: 0.5 }, inne = s.smyger(h);
    if (!u.vilar) return u.lage === 'hoar' ? jag : null;
    // Så fort hon rör på sig står den still.
    if (inne && u.lage !== 'sover' && !u.fritt) return jag;
    if (s.redoAttVacka()) return min === 'skall' ? { ...jag, gor: 'skall' } : jag;
    const n = UGGLA.spar.findIndex((q, k) => q[2] === min && u.aktiv(k)), [x, z] = UGGLA.spar[n] ?? [], ga = (x: number, z: number, nara = 0.3) => ({ x, z, nara }), vantar = inne ? jag : start;
    // Någon har lämnat sin plats i korgen: gå tillbaka dit.
    if (u.tur >= u.grupper) { const eget = UGGLA.spar.at(min === 'skall' ? -2 : -1)!; return nara(h, eget[0], eget[1]) > 1 ? ga(eget[0], eget[1], 0.35) : jag; }
    if (u.tur >= UGGLA.delar[1]) {
      // Bland kvistarna går den lilla före och tänder mossan, och den stora kommer efter.
      const { tuvor } = UGGLA.kvistar, nasta = u.tuvor.indexOf(false), tand = nasta < 0 ? tuvor.length : nasta, stor = v.hundar[v.med('klibb')], vid = stor.z > UGGLA.kvistar.fran + 0.6 ? -1 : tuvor.reduce((b, [tx, tz], k) => (nara(stor, tx, tz) < nara(stor, tuvor[b][0], tuvor[b][1]) ? k : b), 0);
      if (min === 'skall') return tand < tuvor.length ? (tand <= vid + 3 ? ga(tuvor[tand][0], tuvor[tand][1]) : jag) : n >= 0 ? ga(x!, z!) : jag;
      if (vid >= tuvor.length - 1) return n >= 0 ? ga(x!, z!) : jag;
      return tand > vid + 1 ? ga(tuvor[vid + 1][0], tuvor[vid + 1][1], 0.2) : jag;
    }
    if (n < 0) return vantar;
    // I början smyger de ihop, och den går aldrig långt före sin vän. Har vännen redan varit vid sitt märke väntar den inte.
    if (!u.tur) return !s.smyger(van) && van.z > UGGLA.zon + 3 ? vantar : ga(x!, UGGLA.spar.some((q, k) => q[2] !== min && u.aktiv(k)) ? Math.max(z!, van.z - 1.3) : z!);
    // Rör sig vännen hela tiden tar datorns hund några steg i taget. Så kort stund bryr hon sig inte om, och snart är det vännens tur igen.
    return !stilla(van) && !(v.auto[i] && v.stegNr % 72 < 18) && s.smyger(van) ? vantar : ga(x!, z!);
  };
  // Från första steget in i gläntan smyger datorns hund bara när den får. Följde den efter spelaren skulle de väcka henne.
  return { id: 'smyga', scen: 3, z: -297, tyst: true, nara: 20, direkt: true, klar: (v) => ['vaknar', 'flyger', 'hemma'].includes(iSkogen(v).uggla.lage), skall: gor('skall', -1), klibb: gor('klibb', 1) };
}
/** Labyrinten i tre delar. Reglerna vet var var och en ska, hur häckarna än har flyttat sig. */
function labyrinten(): Moment[] {
  const ga = (v: Varld, i: H): Mal => iSkogen(v).lab.mal(i), del = (id: string, z: number, klar: (v: Varld) => boolean): Moment => ({ id, scen: 3, x: 0, z, nara: 16, klar, fel: (v, i) => iSkogen(v).ljuset.vilse(i), skall: ga, klibb: ga });
  return [
    del('gangarna', -430, (v) => iSkogen(v).lab.port.port.vaken || iSkogen(v).lab.klar),
    del('skivan', -445, (v) => iSkogen(v).lab.skiva.varv > 1 || iSkogen(v).lab.klar),
    del('skilda', -457, (v) => iSkogen(v).lab.klar),
  ];
}
/** Jätteträdet: först halvvägs upp, och sedan ända upp i klykan där hjärtknoppen hänger. */
function tradet(): Moment[] {
  const ga = (v: Varld, i: H): Mal | null => iSkogen(v).trad.mal(i), del = (id: string, z: number, klar: (v: Varld) => boolean): Moment => ({ id, scen: 3, x: 0, z, nara: 18, klar, fel: (v, i) => iSkogen(v).ljuset.vilse(i), skall: ga, klibb: ga });
  return [
    del('stammen', -480, (v) => iSkogen(v).trad.hogst >= JATTETRAD.flykt[1] || iSkogen(v).vaknat),
    del('kronan', -488, (v) => iSkogen(v).trad.fas === 'klar'),
  ];
}
const UTRULLAD: Bro = { fran: [BACK.x, 0.1, BACK.fran + 0.4], till: [BACK.x, 0.1, BACK.till - 0.4], b: 2.2 };
/** Guldbenen: sidospår som båda behövs för. */
const benen: Moment[] = [
  {
    id: 'fallet', scen: 1, x: FALL.x, z: FALL.z + 1, extra: true, klar: (v) => v.ben.has(0),
    // Den lilla väntar framför vattnet, utom räckhåll för stänket, och springer in när det är torrt.
    skall: (v) => (iSkogen(v).fall.forsar ? { x: FALL.x, z: FALL.z + 2.6, nara: 0.4 } : { x: FALL.x, z: FALL.z - 2.5, nara: 0.2 }),
    klibb: () => ({ x: FALL.rep.x + 0.3, z: FALL.rep.z + 0.1, nara: 0.5, gor: 'hall' }),
  },
  boken(),
  { id: 'lysbaren', scen: 2, x: -10.6, z: -188.6, extra: true, klar: (v) => iSkogen(v).bar.klar, skall: (v, i) => iSkogen(v).bar.mal(i), klibb: (v, i) => iSkogen(v).bar.mal(i) },
  (() => {
    const { x, z } = SKOG.paraply, pa = (sida: number) => (v: Varld, i: H): Mal => (iSkogen(v).paraply.oppen >= 1 ? (i ? { x: x + 3, z: z + 1.5 } : { x, z, nara: 0.4 }) : { x: x + sida * 0.55, z, nara: 0.12 });
    return { id: 'paraplyn', scen: 2, x, z, extra: true, klar: (v: Varld) => v.ben.has(2), skall: pa(-1), klibb: pa(1) };
  })(),
];
const ylar = (mal: Moment['skall']) => (v: Varld, i: H): Mal | null => (v.utanFramsteg > 4 ? { x: v.hundar[i].x, z: v.hundar[i].z, gor: 'skall' } : mal(v, i));
const moment: Moment[] = [
  lianen(),
  stigen(1),
  loven(),
  leden(),
  benen[0],
  bojen(),
  benen[1],
  irrgangen(),
  roten(),
  benen[3],
  lysa(0, 2, -195),
  benen[2],
  // Högst 14 m från guldbenet före, annars hoppar testernas hundar över det.
  lysa(1, 2, -229),
  morkret(),
  smyga(),
  { id: 'flyget', scen: 3, z: -360, klar: (v) => iSkogen(v).uggla.lage === 'hemma', skall: () => null, klibb: () => null },
  ...labyrinten(),
  ...tradet(),
  // Står de i vägen för varandra bredvid mössan ylar de där de är.
  ...fynd('mossan', 3, MOSSA.z, MOSSA.x).map((m) => (m.id === 'ylet' ? { ...m, skall: ylar(m.skall), klibb: ylar(m.klibb) } : m)),
];

export const bokskogen = tomBana({
  id: 'bokskogen', miljo: 'skog', namn: 'Lysande bokskogen', nr: 'Kapitel 3', nasta: { nr: 'Kapitel 4', namn: 'Korallrevet' }, bredd: BREDD, zMin: SLUT + 7, zMax: 10,
  scener: ['Stigen', 'Rotlabyrinten', 'Dimgläntan', 'Jätteugglan'],
  // Svamparna och trädet över mossarna.
  lugnt: [[3, 13, -175, -162], ...SKOG.stigar.flatMap((s) => s.hattar).map((h) => [h.x - h.r, h.x + h.r, h.z - h.r, h.z + h.r] as const)],
  block: [
    mark(11, STRAND.kant), mark(STRAND.over, ROTEN.kant), mark(ROTEN.over, -120), mark(-129, DAMM.z0),
    { x: (DAMM.x0 - 14) / 2, topp: 0, z: (DAMM.z0 + DAMM.z2) / 2, b: DAMM.x0 + 14, h: 3, d: DAMM.z0 - DAMM.z2, typ: 'mark' }, { x: (DAMM.x0 + 14) / 2, topp: 0, z: (DAMM.z1 + DAMM.z2) / 2, b: 14 - DAMM.x0, h: 3, d: DAMM.z1 - DAMM.z2, typ: 'mark' },
    // Dammens inre hörn är runda.
    ...[DAMM.z0, DAMM.z1].map((z, i): Block => ({ x: DAMM.x0 + 0.33, topp: 0, z: z + (i ? 0.33 : -0.33), b: 2.15, h: 3, d: 1.5, typ: 'osynlig', vrid: i ? Math.PI / 4 : -Math.PI / 4 })),
    mark(-175, BACK.fran), mark(BACK.till, -331), mark(-405, SLUT),
    ...snar(PORT.z, 0.7, 1.1), ...tvars(ROTEN.z, ROTEN.topp, ROTEN.d, -14, 14, [(ROTEN.hal[0] + ROTEN.hal[1]) / 2], ROTEN.hal[1] - ROTEN.hal[0], 2.3),
    ...[[-14, LOVVALL.x0], [LOVVALL.x1, 14]].map(([a, b]): Block => ({ x: (a + b) / 2, topp: 3.4, z: LOVVALL.z, b: b - a, h: 3.6, d: 1.7, typ: 'mur' })),
    ...KLIPPA, ...ramp(), ...bo(BOKEN.x, BOKEN.z),
    ...LYKTOR.flatMap((q) => (q.port ? snar(q.port.z, 1.2, 1.6) : [])), ...bo(HIDET.x, HIDET.z), HALL, ...NATT.vallar,
    { x: 0, topp: 6, z: UGGLA.z - 2, b: 28, h: 6.5, d: 1, typ: 'osynlig' },
  ],
  runda: [
    // Stammarna som står på banan. De andra står utanför kanten. Där ugglan landar är det fritt, så att vingarna får plats.
    ...([[-11.6, -2.5, 1.1], [11.4, -12.4, 1.2], [12.6, -29.5, 1], [-12.7, -24.6, 0.9], [12.4, -105.6, 1.1], [-12.2, -130.4, 1], [ROTSTAM.x, ROTSTAM.z, ROTSTAM.r], [-12.4, -180.6, 1.1], [12, -183, 1.2], [-12.6, -235.8, 0.9], [13, -219.6, 0.8], [-12, -273, 1.2], [12.6, -282, 1], [-12.4, -306, 1.2], [12.2, -309, 1.1], [11.9, -417.4, 1]] as const).map(([x, z, r]) => ({ typ: 'bok' as const, x, z, r, h: 12 })),
    { typ: 'bok', x: -7.2, z: UGGLA.z - 0.6, r: 2.5, h: 12 }, { typ: 'bok', x: 7.4, z: UGGLA.z - 1, r: 2.6, h: 12 },
  ],
  frukter: [{ ...LYSBAR, sort: 'lysbar' }],
  godis,
  ben: [{ x: FALL.x, y: 0.7, z: FALL.z - 1.6 }, { x: KNOPPEN[0], y: KNOPPEN[1], z: KNOPPEN[2] }, { x: SKOG.paraply.x, y: 0.55, z: SKOG.paraply.z }],
  skalar: [
    // En per ö.
    { x: 0, y: 0, z: 3, scen: 0 }, { x: 2.5, y: 0, z: -93, scen: 1 }, { x: -2.7, y: 0, z: -179, scen: 2 }, { x: -2.5, y: 0, z: -270, scen: 3 }, { x: 2.5, y: 0, z: -416.5, scen: 3 },
  ],
  sak: { ...MOSSA, typ: 'mossa' }, vissling: 2,
  egna: skogen(SKOG, [{ id: 'lianen', z: PORT.z }, { id: 'stigen', z: -46 }, { id: LOVVALL.id, z: LOVVALL.z }, { id: 'stam1', z: -124 }, { id: 'stam2', z: -168 }, { id: 'lyktor1', z: -206 }, { id: 'lyktor2', z: -241 }, { id: 'morkret', z: -264 }, { id: 'ugglan', z: -360 }, { id: 'labyrinten', z: -468 }, { id: 'tradet', z: -490 }]),
  moment,
});
/** Måtten som bilden och testerna behöver. */
export const SKOGEN = { ...SKOG, STENAR, LYKTFOT, MOSSA, PORT, STRAND, STIGEN, VAGEN, LEDER: LED, LED: { klibb: LEDHATTAR.klibb.map((h): P2 => [h.x, h.z]), skall: LEDHATTAR.skall.map((h): P2 => [h.x, h.z]) }, ROTEN, KLIPPA, RAMP, BOKEN, BOKROT, PELARE, ROTSTAM, DAMM, HIDET, HALL, VALLAR, BACK };
