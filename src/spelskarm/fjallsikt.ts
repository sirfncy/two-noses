import type { Skymmare } from './sikten';

/** Det på fjället som är stort nog att gömma en hund och där ett titthål därför kan öppnas, se `sikten.ts`. */
type P4 = [x: number, y: number, z: number, r: number];

/** En gran: bred nertill och smal upptill, och stammen syns man bakom. */
export const granskymd = (x: number, y: number, z: number, h: number): Skymmare[] => [{ x, z, r: h * 0.29, botten: y + h * 0.12, topp: y + h * 0.5 }, { x, z, r: h * 0.17, botten: y + h * 0.5, topp: y + h * 0.85 }];
/** En båge av is, som en rad korta stolpar längs med den. */
export const bagskymd = (p: P4[]): Skymmare[] => p.slice(1).flatMap((b, i) => {
  const a = p[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.5));
  return Array.from({ length: n }, (_, k) => { const [x, y, z, r] = a.map((q, j) => q + ((b[j] - q) * (k + 0.5)) / n); return { x, z, r, botten: y - r - 0.15, topp: y + r + 0.15 }; });
});
