import type { Block, Godis } from '../regler/bana';
import { type Hack, type Labyrint } from '../regler/labyrinten';
import type { P2 } from '../regler/skogsvag';
import { vid } from './delar';
import { HJARTKROK } from './jattetradet';

/**
 * Labyrinten runt det sovande jätteträdet, sist i Lysande bokskogen. Måtten står här, och reglerna i `src/regler/labyrinten.ts`.
 * Först tre rader gångar, sedan den runda skivan, och sist två gångar sida vid sida.
 */
const X = [-11, -6.6, -2.2, 2.2, 6.6, 11] as const, R = [-423, -427.4, -431.8, -436.2] as const, UT = 14;
const tvars = (x0: number, x1: number, z: number, mer: Partial<Hack> = {}): Hack => ({ a: [x0, z], b: [x1, z], ...mer }), langs = (z0: number, z1: number, x: number, mer: Partial<Hack> = {}): Hack => ({ a: [x, z0], b: [x, z1], ...mer });

// ---------- Skivan ----------
const SKIVA = { x: 0, z: -445.2, r: 4, ring: 3.4, bitar: 14, marken: [[-1.7, 0], [1.7, 0]] as [P2, P2] }, KRETS = 4.6;
/** En båge av raka häckar runt skivan. Vinklarna är grader, och 0 är mot kameran. */
const bage = (...grader: number[]): Hack[] => {
  const p = grader.map((g): P2 => { const a = (g / 180) * Math.PI; return [SKIVA.x + Math.sin(a) * KRETS, SKIVA.z + Math.cos(a) * KRETS]; });
  return p.slice(1).map((b, i) => ({ a: p[i], b }));
};
const FICKAN = { x: 8.8, z0: -442.6, z1: -447.8 } as const;

// ---------- Gångarna sida vid sida ----------
const GANG = { fran: -450.6, a: -457, b: -462.2, slut: -467.4, vagg: 5.2, x: 2.6 } as const;
const port = (x0: number, x1: number, z: number): Block => ({ x: (x0 + x1) / 2, topp: 4, z, b: x1 - x0, h: 4.4, d: 0.8, typ: 'osynlig' });

/** Gläntan runt trädet, och havet bortom den. */
export const GLANTAN = { x: 12.6, z0: -470.8, z1: -486 } as const;

export const LAB: Labyrint = {
  fran: -419.5, till: GLANTAN.z1, rader: [...R], lykta: 1, krokar: [1, 2, 3],
  fasta: [
    // Raderna tvärs över.
    tvars(-UT, X[2], R[0]), tvars(X[3], UT, R[0]), tvars(X[0], X[1], R[1]), tvars(X[4], X[5], R[1]), tvars(X[1], X[2], R[2]), tvars(X[3], X[5], R[2]), tvars(-UT, X[2], R[3]), tvars(X[3], UT, R[3]),
    // Längs med, och korta stumpar som gör att man inte ser hela raden på en gång.
    langs(R[0], R[3], X[0]), langs(R[0], R[3], X[5]), langs(R[1] + 1.3, R[1], X[1]), langs(R[1], R[1] - 1.3, X[4]),
    langs(R[0], R[0] - 1.3, X[2]), langs(R[1] + 1.3, R[1], X[3]), langs(R[0], R[0] - 1.3, X[4]), langs(R[3] + 1.3, R[3], X[1]), langs(R[2], R[2] - 1.3, X[3]), langs(R[3] + 1.3, R[3], X[4]),
    // Gången från rotporten till skivan, kretsen runt den och fickan där öppningen pekar efter första varvet.
    langs(R[3], -441.2, X[2]), langs(R[3], -441.2, X[3]), ...bage(20, 45, 70), ...bage(110, 135, 160), ...bage(200, 228, 256, 284, 312, 340),
    tvars(4.2, FICKAN.x, FICKAN.z0), langs(FICKAN.z0, FICKAN.z1, FICKAN.x), tvars(4.2, FICKAN.x, FICKAN.z1),
    // De två gångarna.
    tvars(-GANG.vagg, -1.7, -449.9), tvars(1.7, GANG.vagg, -449.9), langs(-449.9, GANG.slut, -GANG.vagg), langs(-449.9, GANG.slut, GANG.vagg),
    // Runt gläntan, och ut mot kanten så att ingen går bredvid.
    { a: [-GANG.vagg, GANG.slut], b: [-GLANTAN.x, GLANTAN.z0] }, { a: [GANG.vagg, GANG.slut], b: [GLANTAN.x, GLANTAN.z0] }, langs(GLANTAN.z0, GLANTAN.z1, -GLANTAN.x), langs(GLANTAN.z0, GLANTAN.z1, GLANTAN.x),
    // Från gläntans kanter in till trädet. Först när det vaknar går det att komma förbi.
    tvars(-GLANTAN.x, -7.2, GLANTAN.z1), tvars(7.2, GLANTAN.x, GLANTAN.z1),
  ],
  levande: [
    tvars(X[2], X[3], R[0], { id: 'bakom', undan: [-4.4, 0], oppen: true, knuff: [0, -1] }),
    // Vägarna som de ser och som stängs mitt framför nosen, och de som öppnar sig i stället.
    tvars(X[3], X[4], R[1], { id: 'lur1', oppen: true, snabb: true, knuff: [0, 1] }), langs(R[1], R[2], X[2], { id: 'lur2', oppen: true, snabb: true, knuff: [-1, 0] }), langs(R[2], R[3], X[2], { id: 'lur3', oppen: true, snabb: true, knuff: [-1, 0] }),
    tvars(X[1], X[2], R[1], { id: 'vag1' }), tvars(X[0], X[1], R[2], { id: 'vag2' }), tvars(X[2], X[3], R[1], { id: 'genvag' }),
    tvars(-1.7, 1.7, -450.3, { id: 'dorr', oppen: true, knuff: [0, -1] }), langs(-450.9, GANG.slut, 0, { id: 'mitt', oppen: true }),
    tvars(-GANG.vagg, GANG.vagg, GANG.slut - 1.1, { id: 'sist', oppen: true, knuff: [0, -1] }),
  ],
  // Två vid foten av häcken längst bort i varje ruta, där kameran alltid ser dem.
  svampar: R.slice(0, 3).flatMap((_, r) => [0, 1, 2, 3, 4].flatMap((c) => [-1.4, 1.4].map((s): P2 => [(X[c] + X[c + 1]) / 2 + s, R[r + 1] + 0.86]))),
  portar: {
    port: port(X[2] + 0.2, X[3] - 0.2, R[3]), liten1: port(-4.8, -0.4, GANG.a), stor1: port(0.4, 4.8, GANG.a), stor2: port(0.4, 4.8, GANG.b), liten2: port(-4.8, -0.4, GANG.b), slutL: port(-4.8, -0.4, GANG.slut), slutS: port(0.4, 4.8, GANG.slut),
  },
  grepp: [{ id: 'rotgrepp0', x: 1.3, z: -435.4, sta: [0.75, -434.5] }, { id: 'rotgrepp1', x: 4, z: -456, sta: [3.2, -455.3] }, { id: 'rotgrepp2', x: 4, z: -465.6, sta: [3.2, -465] }],
  klockor: [{ p: [0.95, -438.6], sta: [-0.3, -438.2] }, { p: [-1.5, -459], sta: [-2.7, -458.7] }, { p: [-3.9, -460.8], sta: [-2.7, -460.2] }, { p: [-1.6, -465.6], sta: [-2.8, -465.2] }],
  skiva: SKIVA,
  gangar: { fran: GANG.fran, marken: [[-GANG.x, -453.2], [GANG.x, -453.2]], a: GANG.a, b: GANG.b, slut: GANG.slut, x: GANG.x },
};
/** Allt som står på golvet: blommornas stjälkar och öglorna av rot som den stora drar i. */
export const LABSAKER: [x: number, z: number, r: number, h: number][] = [
  ...LAB.klockor.map(({ p: [x, z] }): [number, number, number, number] => [x + (x > 0 ? 0.18 : -0.18), z, 0.2, 1.9]),
  ...LAB.grepp.flatMap(({ x, z }) => [[-0.5, 0.08, 0.16], [0, 0, 0.3], [0.5, -0.08, 0.16]].map(([dx, dz, r]): [number, number, number, number] => [x + dx, z + dz, r, 1])),
];
/** Lyktan som växer vid ingången, och krokarna där den stora hänger den när svansen behövs till annat. */
export const LABLYKTA = { krokar: [{ id: 'ingangen', x: 3.2, y: 1.85, z: -421 }, { id: 'rotporten', x: -1.25, y: 1.85, z: -434.5 }, { id: 'gang1', x: 1.5, y: 1.85, z: -455.5 }, { id: 'gang2', x: 1.5, y: 1.85, z: -464.2 }, HJARTKROK] };
/** Godiset ligger mest där det tar stopp, så att det lönar sig att gå vilse. */
export const LABGODIS: Godis[] = [[-9.2, -424.9], [9, -424.8], [-9.2, -434.3], [9.2, -429.4], [8.6, -434.2], [7.3, -445.2]].map(([x, z]) => vid(3, x, 0.6, z));
/** Löv som har blåst in i två av återvändsgränderna: x, z och radie. */
export const LABLOV: [x: number, z: number, r: number][] = [[-9, -425.1, 1.3], [8.9, -425, 1.3]];
