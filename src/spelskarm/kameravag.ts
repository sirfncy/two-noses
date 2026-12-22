/** Räknehjälp för scenerna: mjuka övergångar i tiden och kameraåkningar genom flera platser. */
export type P3 = readonly [number, number, number];
export const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const blanda = (a: number, b: number, f: number) => a + (b - a) * f;
export const blanda3 = (a: P3, b: P3, f: number): P3 => [blanda(a[0], b[0], f), blanda(a[1], b[1], f), blanda(a[2], b[2], f)];
/** 0 före a, 1 efter b, mjukt däremellan. */
export const mjuk = (t: number, a: number, b: number) => { const f = klam((t - a) / (b - a)); return f * f * (3 - 2 * f); };
/** Upp vid a, ner igen vid b. */
export const mellan = (t: number, a: number, b: number, mjukt = 0.3) => mjuk(t, a, a + mjukt) * (1 - mjuk(t, b - mjukt, b));

/** En nyckel i en kameraåkning: när, var kameran är och vart den tittar. */
export type Nyckel = readonly [t: number, p: P3, m: P3];

/** Lutningen i en nyckel. Vänder värdet där står det stilla, så att kameran aldrig åker förbi och tillbaka. */
function lutning(t: number[], v: number[], i: number) {
  if (i === 0 || i === t.length - 1) return 0;
  const h0 = t[i] - t[i - 1], h1 = t[i + 1] - t[i], d0 = (v[i] - v[i - 1]) / h0, d1 = (v[i + 1] - v[i]) / h1;
  return d0 * d1 <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
}
function vid(t: number[], v: number[], nu: number) {
  const i = Math.max(0, Math.min(t.length - 2, t.findLastIndex((q) => q <= nu))), h = t[i + 1] - t[i], f = klam((nu - t[i]) / h), g = f * f, k = g * f;
  return (2 * k - 3 * g + 1) * v[i] + (k - 2 * g + f) * h * lutning(t, v, i) + (3 * g - 2 * k) * v[i + 1] + (k - g) * h * lutning(t, v, i + 1);
}
/** Var kameran är och vart den tittar just nu: en enda mjuk rörelse genom alla nycklar. */
export function akning(nycklar: readonly Nyckel[], nu: number): [p: P3, m: P3] {
  const t = nycklar.map((n) => n[0]), en = (k: 1 | 2) => [0, 1, 2].map((x) => vid(t, nycklar.map((n) => n[k][x]), nu)) as unknown as P3;
  return [en(1), en(2)];
}
