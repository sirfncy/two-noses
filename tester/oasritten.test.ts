import { expect, test } from 'vitest';
import { Kompis } from '../src/regler/kompis';
import { lostaFore } from '../src/regler/bana';
import { iOknen } from '../src/regler/oknen';
import { STILLA } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { oken, OKEN } from '../src/varldar/oknen';
import { spelare } from './spela';

const { skapa, vidSkal, skalFore } = spelare(oken);
const oasen = async () => { const n = skalFore('oasritten'); return skapa(vidSkal(n, lostaFore(oken, n))); };
const lilla = (v: Varld) => v.med('skall') as 0 | 1;
/** Kör tills det händer, eller tills tiden är slut. */
function till(v: Varld, klar: () => boolean, styr: Parameters<Varld['steg']>[0] | (() => Parameters<Varld['steg']>[0]), sek: number) {
  for (let s = 0; s < sek * 60; s++) { if (klar()) return s / 60; v.steg(typeof styr === 'function' ? styr() : styr); }
  return -1;
}
/** Sätt upp båda på kamelen. */
async function pa() {
  const v = await oasen(), q = iOknen(v).oasritt;
  for (const i of [0, 1] as const) q.stigPa(v.hundar[i], i);
  expect(till(v, () => q.lage === 'rider', [STILLA, STILLA], 4)).toBeGreaterThan(0);
  return { v, q };
}

test.each([null, 0, 1] as const)('båda rider genom oasen på en stund, med datorn som hund %s', async (dator) => {
  const v = await oasen(), q = iOknen(v).oasritt, k = [0, 1].map((i) => new Kompis(i !== dator));
  const t = till(v, () => q.lage === 'framme', () => [k[0].las(v, 0), k[1].las(v, 1)], 40);
  expect(t).toBeGreaterThan(8);
  expect(t).toBeLessThan(26);
});

test('kamelen stannar vid linan tills båda har sagt till, och den ena räcker inte', async () => {
  const { v, q } = await pa(), l = lilla(v), tryck = (i: number): [typeof STILLA, typeof STILLA] => [0, 1].map((k) => ({ ...STILLA, formaga: +(k === i) })) as [typeof STILLA, typeof STILLA];
  expect(till(v, () => q.star > 0.5, [STILLA, STILLA], 8)).toBeGreaterThan(0);
  const s = q.s;
  for (let n = 0; n < 5; n++) { v.steg(tryck(l)); for (let k = 0; k < 90; k++) v.steg([STILLA, STILLA]); }
  expect(q.s).toBe(s);
  expect(q.nasta).toBe(0);
  v.steg([{ ...STILLA, formaga: 1 }, { ...STILLA, formaga: 1 }]);
  expect(till(v, () => q.nasta === 1, [STILLA, STILLA], 3)).toBeGreaterThan(0);
});

test('hoppet går över linan, och ingen faller av', async () => {
  const { v, q } = await pa();
  for (const [n, l] of OKEN.oasritt.linor.entries()) {
    till(v, () => q.dags, [STILLA, STILLA], 8);
    v.steg([{ ...STILLA, formaga: 1 }, { ...STILLA, hopp: 1 }]);
    till(v, () => q.kropp.z <= l.z || q.nasta > n, [STILLA, STILLA], 4);
    expect(q.y).toBeGreaterThan(l.h + 0.2);
    expect(q.star).toBe(0);
    till(v, () => q.nasta > n, [STILLA, STILLA], 3);
  }
  expect(v.hundar.every((h) => h.ombord === 'oasritt')).toBe(true);
  expect(till(v, () => v.hundar.every((h) => h.paMarken && !h.ombord), [STILLA, STILLA], 12)).toBeGreaterThan(0);
  expect(v.hundar.every((h) => h.y < 0.2)).toBe(true);
});

test('den som har hoppat upp ensam kan hoppa av igen', async () => {
  const v = await oasen(), q = iOknen(v).oasritt;
  q.stigPa(v.hundar[1], 1);
  till(v, () => v.hundar[1].ombord === 'oasritt', [STILLA, STILLA], 3);
  v.steg([STILLA, { ...STILLA, hopp: 1 }]);
  expect(till(v, () => v.hundar[1].paMarken && !v.hundar[1].ombord, [STILLA, STILLA], 3)).toBeGreaterThan(0);
  expect(q.lage).toBe('vilar');
});

test('vägen går inte genom något som står i oasen', async () => {
  const v = await oasen(), o = iOknen(v), q = o.oasritt, saker: [string, number, number, number][] = [
    ...OKEN.hinder.filter((h) => h.y < 1).map((h): [string, number, number, number] => ['hinder', h.x, h.z, h.r]), ...o.ritt.djur.slice(0, 2).map((d): [string, number, number, number] => ['kamel', d.x, d.z, 1.3]),
    ...[0, 1].flatMap((n) => { const p = o.kameler.punkt(OKEN.kameler.start + n * 3 * Math.PI, 0); return [['vilande', p[0], p[1], 1.9] as [string, number, number, number]]; }), ...OKEN.oasritt.linor.flatMap((l) => l.stolpar.map((p): [string, number, number, number] => ['stolpe', p[0], p[1], 0.1])),
  ];
  for (let s = 0; s <= q.langd; s += 0.5) { const p = q.plats(s); for (const [namn, x, z, r] of saker) expect(Math.hypot(p.x - x, p.z - z), `${namn} ${x.toFixed(1)},${z.toFixed(1)} vid ${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBeGreaterThan(r + 0.8); }
});
