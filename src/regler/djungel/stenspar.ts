/**
 * Stenarna i spåren: vart en sten rullar, och vägen till lösningen. Rena tal utan fysik och tid, så att regler, ledtråd och prov räknar likadant.
 * En ruta är [kolumn, rad]. Rad 0 är närmast vattnet, och raden -1 är kanten där stenen far ut.
 */
export type Ruta = readonly [kol: number, rad: number];
/** Åt höger, vänster, ner mot kameran och upp mot vattnet. */
export const HALL: readonly Ruta[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export interface Sparrum {
  /** Raka spår mellan två rutor. */
  spar: readonly (readonly [Ruta, Ruta])[];
  stenar: readonly Ruta[];
  /** Pelare som reser sig så länge den lilla står på plattan. */
  pelare: readonly Ruta[];
  /** Skivan med en böjd list som leder stenen runt hörnet. 0 leder den som kommer från vänster uppåt, 1 neråt. */
  skiva?: { ruta: Ruta; vand: 0 | 1 };
}
/** Var stenarna är, null för den som ligger i vattnet, och hur skivan står. */
export interface Lage { stenar: (Ruta | null)[]; vand: 0 | 1 }
export type Drag = { typ: 'putta'; sten: number; hall: number; pelare: number } | { typ: 'vrid' };
export const samma = (a: Ruta | null, b: Ruta | null) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const nyckel = (q: Lage) => q.stenar.map((s) => (s ? s.join() : '-')).join(' ') + '|' + q.vand;
export const starten = (r: Sparrum): Lage => ({ stenar: [...r.stenar], vand: r.skiva?.vand ?? 0 });

/** Går det ett spår mellan två rutor bredvid varandra? */
export function kopplat(r: Sparrum, [a, b]: Ruta, [c, d]: Ruta) {
  return r.spar.some(([[x0, y0], [x1, y1]]) => {
    const inne = (x: number, y: number) => x >= Math.min(x0, x1) && x <= Math.max(x0, x1) && y >= Math.min(y0, y1) && y <= Math.max(y0, y1);
    return (x0 === x1) === (a === c) && inne(a, b) && inne(c, d);
  });
}
/** Vart listen på skivan skickar den som kommer åt hållet h. */
export const sving = (vand: 0 | 1, h: number) => (vand ? [2, 3, 0, 1] : [3, 2, 1, 0])[h];
/** Rutorna som stenen rullar genom, i ordning. Tomt om den inte går att putta dit. Den sista är där den stannar. */
export function rulla(r: Sparrum, q: Lage, n: number, hall: number, uppe = -1): Ruta[] {
  const ut: Ruta[] = [], hinder = (p: Ruta) => q.stenar.some((s, k) => k !== n && samma(s, p)) || (uppe >= 0 && samma(r.pelare[uppe], p));
  let p = q.stenar[n], h = hall;
  // Den som puttar måste få plats bakom stenen.
  if (!p || hinder([p[0] - HALL[h][0], p[1] - HALL[h][1]])) return ut;
  for (let k = 0; k < 60; k++) {
    const till: Ruta = [p![0] + HALL[h][0], p![1] + HALL[h][1]];
    if (!kopplat(r, p!, till) || hinder(till)) break;
    ut.push((p = till));
    if (till[1] < 0) break;
    if (r.skiva && samma(till, r.skiva.ruta)) h = sving(q.vand, h);
  }
  return ut;
}
export function gor(r: Sparrum, q: Lage, d: Drag): Lage | null {
  if (d.typ === 'vrid') return r.skiva ? { ...q, vand: q.vand ? 0 : 1 } : null;
  const till = rulla(r, q, d.sten, d.hall, d.pelare).at(-1);
  return till ? { ...q, stenar: q.stenar.map((s, k) => (k === d.sten ? (till[1] < 0 ? null : till) : s)) } : null;
}
export const drag = (r: Sparrum): Drag[] => [
  ...r.stenar.flatMap((_, sten) => HALL.flatMap((_h, hall) => [-1, ...r.pelare.keys()].map((pelare): Drag => ({ typ: 'putta', sten, hall, pelare })))), ...(r.skiva ? [{ typ: 'vrid' } as const] : []),
];
/** Den kortaste vägen till att alla stenar ligger i vattnet, eller null om det inte går utan att börja om. */
export function losning(r: Sparrum, fran: Lage): Drag[] | null {
  const alla = drag(r), sedda = new Map<string, { q: Lage; forra: string | null; d: Drag | null }>(), ko = [nyckel(fran)];
  sedda.set(ko[0], { q: fran, forra: null, d: null });
  for (let i = 0; i < ko.length; i++) {
    const { q } = sedda.get(ko[i])!;
    if (q.stenar.every((s) => !s)) {
      const ut: Drag[] = [];
      for (let k: string | null = ko[i]; k; k = sedda.get(k)!.forra) { const d = sedda.get(k)!.d; if (d) ut.unshift(d); }
      return ut;
    }
    for (const d of alla) { const till = gor(r, q, d), k = till && nyckel(till); if (k && !sedda.has(k)) sedda.set(k, { q: till, forra: ko[i], d }), ko.push(k); }
  }
  return null;
}
/** Alla lägen som går att nå. För proven. */
export function allaLagen(r: Sparrum, fran = starten(r)): Lage[] {
  const alla = drag(r), sedda = new Map([[nyckel(fran), fran]]), ko = [fran];
  for (let i = 0; i < ko.length; i++) for (const d of alla) { const till = gor(r, ko[i], d); if (till && !sedda.has(nyckel(till))) sedda.set(nyckel(till), till), ko.push(till); }
  return ko;
}
