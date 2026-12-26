import type { Irrgang } from '../regler/irrgangen';
import type { P2 } from '../regler/skogsvag';

/**
 * Rotlabyrinten i Lysande bokskogen: fem gångar i bredd och fyra i djup mellan höga rötter. Måtten står här, och reglerna i `src/regler/irrgangen.ts`.
 *
 *     . . . . . . . . . .     . . .     R0, ingången är i den fjärde
 *     A1    A2    A3    A4    A5
 *           ---------------           R1
 *     B1  | B2  : B3    B4    B5        : är hålet som bara den lilla kommer igenom
 *     ------------ G1 -------------     R2
 *     C1  G C2    C3    C4    C5        G är porten som den stora håller uppe
 *           ----- G3 --------------     R3
 *     D1    D2    D3 |
 *     -----------                       R4
 */
export const IX = [-14, -10.8, -7.6, -4.4, -1.1, 3.3] as const, IR = [-134.2, -137.5, -141.6, -145.7, -149.8] as const;
const [x0, x1, x2, x3, x4, x5] = IX, [r0, r1, r2, r3, r4] = IR, OST = -3.7;
const tvars = (a: number, b: number, z: number): [P2, P2] => [[a, z], [b, z]], langs = (a: number, b: number, x: number): [P2, P2] => [[x, a], [x, b]];

export const IRRGANG: Irrgang = {
  x: IX, r: IR,
  vaggar: [
    tvars(x0, x3, r0), tvars(x4, x5, r0), langs(r0, r3, x5),
    tvars(x1, x4, r1), langs(r1, r2, x1),
    tvars(x0, x2, r2), tvars(x3, x5, r2),
    tvars(x1, x2, r3), tvars(x3, x5, r3), langs(r3, r4, OST), tvars(x0, x2, r4),
  ],
  // Väggen med hålet: i två bitar, och ett valv emellan.
  hal: { x: x2, z: -139.55, b: 1.5, fran: r1, till: r2 },
  portar: {
    forsta: { x: (x2 + x3) / 2, topp: 4, z: r2, b: x3 - x2 - 0.5, h: 4.4, d: 0.8, typ: 'osynlig' },
    halls: { x: x1, topp: 4, z: (r2 + r3) / 2, b: 0.8, h: 4.4, d: r2 - r3 - 0.5, typ: 'osynlig' },
    sista: { x: (x2 + x3) / 2, topp: 4, z: r3, b: x3 - x2 - 0.5, h: 4.4, d: 0.8, typ: 'osynlig' },
  },
  klockor: [{ p: [-9.9, -140.2], sta: [-9, -139.5] }, { p: [-9.6, -148], sta: [-8.8, -147.4] }],
  // Lianens lösa ände, som den stora tar i munnen, och roten den är knuten i.
  grepp: { id: 'irrgreppet', x: -2.4, z: -144.5, r: -4.2, mun: [-4.4, -144.8], sta: [-2.3, -144.3] },
  // Framför den första porten, framför den som hålls uppe, och ute på andra sidan.
  vantar: [[-5.4, -140.1], [-9.3, -143.6]], ute: [-6, -151.8],
  damm: { x: 5.4, z: -153, b: 17.2, d: 14 },
};
/** Benen i återvändsgränderna: ett i var och en, så att det lönar sig att gå vilse. Det sista ligger i en jordhög. */
export const IRRBEN = { vast: [-12.4, -139.8], mitten: [-9.2, -135.8], hogen: [0.7, -143.5] } as const;
/** Allt som står på golvet: blommornas stjälkar och öglan av rot som den stora drar i. */
export const IRRSAKER: [x: number, z: number, r: number, h: number][] = [
  ...IRRGANG.klockor.map(({ p: [x, z] }): [number, number, number, number] => [x - 0.18, z, 0.2, 1.9]),
  ...[[-0.5, 0.08, 0.16], [0, 0, 0.3], [0.5, -0.08, 0.16]].map(([dx, dz, r]): [number, number, number, number] => [IRRGANG.grepp.x + dx, IRRGANG.grepp.z + dz, r, 1]),
];
