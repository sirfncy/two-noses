import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { havet } from '../src/regler/havet';
import { Kompis } from '../src/regler/kompis';
import type { H2 } from '../src/regler/simning';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { ARMAR } from '../src/regler/tittut';
import type { Varld } from '../src/regler/varld';
import { korallrevet as b, UBATEN } from '../src/varldar/korallrevet';
import { spelare, stall } from './spela';

globalThis.addEventListener ??= (() => {}) as typeof addEventListener;

const { skapa, vidSkal } = spelare(b), A = INST.hav.ubat.armar;
const typer = (v: Varld) => v.handelser.map((h) => h.typ as string);
type Tryck = Partial<Styrning>;
/** I ubåten framför dörren till kaptenens hytt, där bläckfisken håller emot. */
async function vidDorren() {
  const v = await skapa(vidSkal(3, lostaFore(b, 3))), u = havet(v)!.ubat!;
  UBATEN.ombord.forEach(([x, z], i) => stall(v, i as H2, x, z, 1.1));
  for (let n = 0; n < 6 * 60 && u.fas !== 'vraket'; n++) v.steg([{ ...STILLA, formaga: n === 20 ? 1 : 0 }, { ...STILLA, formaga: n === 20 ? 1 : 0 }]);
  u.luckor.forEach((q, n) => n < 2 && Object.assign(q, { last: false, oppen: 1 }));
  Object.assign(u, { punkt: 10, u: 1.5, v: 9.2, stim: 1, murana: 1, lampa: 0 });
  Object.assign(u.kista, { u: 2, fart: 0 });
  return { v, u };
}
const gor = (v: Varld, stor: () => Tryck, liten: () => Tryck, sek: number, till: () => boolean = () => false) => {
  const s = v.med('klibb');
  let n = 0;
  for (; n < sek * 60 && !till(); n++) { const a = { ...STILLA, ...stor() }, c = { ...STILLA, ...liten() }; v.steg(s ? [c, a] : [a, c]); }
  return n / 60;
};
type U = Awaited<ReturnType<typeof vidDorren>>['u'];
const GASAR = () => ({ x: -1 }), STILL = () => ({});
/** Den lilla riktar lampan mot armen, så många sekunder efter att den har kommit fram. */
const lyser = (u: U, sent: number) => () => {
  const q = u.tittut;
  if (q.ute < 0 || q.tid < sent) return {};
  const [x, y] = u.ut(ARMAR[q.ute].u, ARMAR[q.ute].v), l = Math.hypot(x - u.pos.x, y - u.pos.y);
  return { x: (x - u.pos.x) / l, z: -(y - u.pos.y) / l };
};

test('dörren går upp när den stora gasar mot strömmen och den lilla hinner lysa på alla tre armarna', async () => {
  const { v, u } = await vidDorren(), tid = gor(v, GASAR, lyser(u, 0.35), 30, () => !u.luckor[2].last);
  expect(tid).toBeLessThan(14);
  expect([u.tittut.missar, u.tittut.kvar, typer(v).filter((t) => t === 'hav:armslapp').length, typer(v).filter((t) => t === 'hav:lucka').length]).toEqual([0, 0, 3, 1]);
  expect(gor(v, GASAR, STILL, 8, () => u.u < -8)).toBeLessThan(8);
});

test('ingen får upp den ensam: utan gas driver ubåten bort, och utan ljus får den en knuff', async () => {
  const lugn = await vidDorren();
  gor(lugn.v, STILL, lyser(lugn.u, 0.2), 4.5);
  expect([lugn.u.u > 0, lugn.u.tittut.kvar, typer(lugn.v).includes('hav:armen')]).toEqual([true, 3, false]);
  const { v, u } = await vidDorren();
  gor(v, GASAR, STILL, 10, () => u.tittut.missar > 0);
  expect(typer(v)).toContain('hav:armputt');
  const fore = u.u, kurs = u.kurs;
  let vand = 0;
  gor(v, GASAR, STILL, 0.4, () => ((vand = Math.max(vand, Math.abs(u.kurs - kurs))), false));
  expect(u.u).toBeGreaterThan(fore + 0.5);
  gor(v, GASAR, STILL, 1.1, () => ((vand = Math.max(vand, Math.abs(u.kurs - kurs))), false));
  // Den glider baklänges, i stället för att snurra runt och tillbaka med lampan.
  expect(vand).toBeLessThan(0.4);
  // Skällen hjälper inte mot bläckfisken.
  let n = 0;
  gor(v, GASAR, () => ({ formaga: ++n % 40 ? 0 : 1 }), 8);
  expect([u.luckor[2].last, u.tittut.kvar]).toEqual([true, 3]);
});

test('armen är framme längre för varje miss, så att den som är sen också klarar det', async () => {
  for (const sent of [0.6, 1.1, 1.8]) {
    const { v, u } = await vidDorren(), forst = u.tittut.fonster;
    expect(forst).toBe(A.fonster[0]);
    expect({ sent, klart: gor(v, GASAR, lyser(u, sent), 60, () => !u.luckor[2].last) < 45 }).toEqual({ sent, klart: true });
  }
});

test('lampan måste flyttas för varje arm, och de kommer aldrig på samma ställe två gånger i rad', async () => {
  const { v, u } = await vidDorren(), sett: number[] = [];
  let forra = -1, traffad = 0;
  gor(v, GASAR, STILL, 40, () => {
    const q = u.tittut;
    if (q.ute >= 0 && q.ute !== forra) sett.push((forra = q.ute));
    if (q.ute < 0 && forra >= 0 && q.vila > A.vila - 0.02) sett.push(-1), (forra = -1);
    if (q.lyst > 0) traffad++;
    return false;
  });
  const bara = sett.filter((q) => q >= 0);
  expect(bara.length).toBeGreaterThan(5);
  expect(bara.every((q, i) => !i || q !== bara[i - 1])).toBe(true);
  // Ljuset som ligger stilla träffar högst en av de tre platserna.
  const vinklar = ARMAR.map(({ u: a, v: c }) => { const [x, y] = u.ut(a, c), [X, Y] = u.ut(A.hit, 9); return Math.atan2(y - Y, x - X); });
  for (const [i, k] of [[0, 1], [1, 2], [0, 2]]) expect(Math.abs(Math.atan2(Math.sin(vinklar[i] - vinklar[k]), Math.cos(vinklar[i] - vinklar[k])))).toBeGreaterThan(A.halv + 0.12);
  expect(traffad).toBe(0);
});

test('datorns hund klarar båda rollerna vid dörren, med en spelare som är lite sen', async () => {
  for (const dator of ['klibb', 'skall'] as const) {
    const { v, u } = await vidDorren(), i = v.med(dator) as H2, k = new Kompis(), ljus = lyser(u, 0.5);
    let n = 0;
    for (; n < 40 * 60 && u.luckor[2].last; n++) { const den = k.las(v, i), jag = { ...STILLA, ...(dator === 'klibb' ? ljus() : { x: -1 }) }; v.steg(i ? [jag, den] : [den, jag]); }
    expect({ dator, klart: n / 60 < 25 }).toEqual({ dator, klart: true });
  }
});
