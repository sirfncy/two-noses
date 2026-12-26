/** Små räknehjälpare som månens regler delar på. */
export type P2 = [x: number, z: number];
export type P3 = [x: number, y: number, z: number];
export type H = 0 | 1;
export const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const mjuk = (f: number) => { const q = klam(f, 0, 1); return q * q * (3 - 2 * q); };
/** Hur mycket hjälp det blir efter så många missar i rad: lite mer för varje, från 0 till 1. Vid den sjätte klarar vem som helst det. */
export const latt = (missar: number) => klam(missar / 6, 0, 1);
/** Från det vanliga till det snällaste. */
export const snallt = ([vanligt, snallast]: readonly number[], f: number) => vanligt + (snallast - vanligt) * f;
/** Kortaste vägen från en vinkel till en annan. */
export const vrid = (fran: number, till: number) => Math.atan2(Math.sin(till - fran), Math.cos(till - fran));
/** Riktningen från en punkt till en annan. */
export function mot(a: P3, b: P3): P3 {
  const d: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1;
  return [d[0] / l, d[1] / l, d[2] / l];
}
/** Nästa punkt på den kortaste vägen förbi runda saker. star säger om en plats går att stå på, och fri om det är öppet mellan två platser. */
export function runtom(fran: P2, till: P2, runda: [x: number, z: number, r: number][], via: P2[], star: (p: P2) => boolean, fri: (a: P2, b: P2) => boolean): P2 {
  const langt = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const oppet = (a: P2, b: P2) => fri(a, b) && runda.every(([x, z, r]) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], f = klam(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    // Den som redan står tätt intill får gå därifrån.
    return langt([a[0] + dx * f, a[1] + dz * f], [x, z]) > Math.min(r, langt(a, [x, z]) - 0.01, langt(b, [x, z]) - 0.01);
  });
  if (oppet(fran, till)) return till;
  const runt = runda.flatMap(([x, z, r]) => Array.from({ length: 12 }, (_, n): P2 => [x + Math.sin((n * Math.PI) / 6) * (r + 0.5), z + Math.cos((n * Math.PI) / 6) * (r + 0.5)]));
  // Från målet och bakåt, tills vägen når fram till den som ska gå.
  const alla = [till, ...[...via, ...runt].filter((p) => star(p) && runda.every(([x, z, r]) => langt(p, [x, z]) > r)), fran];
  const kvar = alla.map((_, n) => (n ? Infinity : 0)), nasta = alla.map(() => 0), klara = new Set<number>();
  for (;;) {
    let n = -1;
    kvar.forEach((d, k) => { if (!klara.has(k) && d < (n < 0 ? Infinity : kvar[n])) n = k; });
    if (n < 0) return till;
    if (n === alla.length - 1) return alla[nasta[n]];
    klara.add(n);
    alla.forEach((p, k) => { const d = kvar[n] + langt(p, alla[n]); if (d < kvar[k] && oppet(p, alla[n])) (kvar[k] = d), (nasta[k] = n); });
  }
}
/** Ett skutt i en båge från en plats till en annan. */
export function skutt(a: P3, b: P3, f: number, hojd: number): P3 {
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 4 * f * (1 - f) * hojd, a[2] + (b[2] - a[2]) * f];
}
