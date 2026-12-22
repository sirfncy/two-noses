/** Små räknehjälpare som månens regler delar på. */
export type P3 = [x: number, y: number, z: number];
export type H = 0 | 1;
export const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const mjuk = (f: number) => { const q = klam(f, 0, 1); return q * q * (3 - 2 * q); };
/** Kortaste vägen från en vinkel till en annan. */
export const vrid = (fran: number, till: number) => Math.atan2(Math.sin(till - fran), Math.cos(till - fran));
/** Riktningen från en punkt till en annan. */
export function mot(a: P3, b: P3): P3 {
  const d: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1;
  return [d[0] / l, d[1] / l, d[2] / l];
}
/** Ett skutt i en båge från en plats till en annan. */
export function skutt(a: P3, b: P3, f: number, hojd: number): P3 {
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 4 * f * (1 - f) * hojd, a[2] + (b[2] - a[2]) * f];
}
