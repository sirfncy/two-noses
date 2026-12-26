import { expect, test } from 'vitest';
import { STILLA } from '../src/regler/styrning';
import { Tummen } from '../src/regler/tummen';

/** Knappen nere och uppe om vartannat, så många steg i taget. Svarar i vilka steg reglerna ser den som nere. */
function tryck(...langder: number[]) {
  const t = new Tummen(), sedd: boolean[] = [];
  langder.forEach((n, k) => { for (let i = 0; i < n; i++) sedd.push(t.las({ ...STILLA, hallerFormaga: k % 2 === 0 }).hallerFormaga); });
  return sedd;
}

test('den som hamrar på knappen håller den inne, och släpper strax efter det sista trycket', () => {
  const s = tryck(6, 8, 6, 8, 6, 8, 6, 60);
  expect(s.slice(6, 14)).not.toContain(true);
  expect(s.slice(28, 54)).not.toContain(false);
  expect(s.at(-1)).toBe(false);
  expect(s.lastIndexOf(true)).toBeLessThan(42 + 31);
});
test('den som aldrig slutar trycka släpper ändå ibland', () => {
  const s = tryck(...Array.from({ length: 120 }, () => 7)), uppe = s.map((q, i) => (q ? -1 : i)).filter((i) => i > 60);
  expect(uppe.length).toBeGreaterThan(40);
  expect(s.filter(Boolean).length / s.length).toBeGreaterThan(0.8);
});
test('ett tryck, två tryck och lugna tryck i takt är precis det de ser ut som', () => {
  expect(tryck(6, 40).slice(6)).not.toContain(true);
  expect(tryck(6, 8, 6, 40).slice(20)).not.toContain(true);
  // Toner i ormens visa: länge nere, kort uppe.
  const takt = tryck(30, 21, 30, 21, 30, 21, 30, 21);
  for (const k of [30, 81, 132, 183]) expect(takt.slice(k, k + 21)).not.toContain(true);
});
