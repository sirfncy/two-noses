import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { langs, LILLA, MUR, RATT, RORLILLA, RORSTORA, RORTILL, SPAKEN, STORA, VAXLAR } from '../src/regler/kontor/rorpost';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { spelare, stall } from './spela';

/** Rörposten: den stora öppnar luckan för den lilla och fastnar sedan själv, och den lilla springer på ratten så att suget växer. */
const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, T = INST.kontor.rorpost, FORE = ['svangdorren', 'sparrarna', 'glasdorrarna', 'blommorna', 'halslagaren', 'lampa0', 'lampa1', 'kaffet'];
const HALL: Styrning = { ...STILLA, hallerFormaga: true }, TRYCK: Styrning = { ...STILLA, formaga: 1 }, SPRING: Styrning = { ...STILLA, x: 1 };
type S = Styrning | (() => Styrning);
const kor = (v: Varld, sek: number, e: S = STILLA, k: S = STILLA, till = () => false) => { let t = 0; for (; t < sek && !till(); t += DT) v.steg([typeof e === 'function' ? e() : e, typeof k === 'function' ? k() : k]); return t; };
const borja = async () => { const v = await skapa(vidSkal(2, FORE)); v.auto[0] = v.auto[1] = false; return { v, q: laget(v).rorpost }; };
const upp = (v: Varld) => { const q = laget(v).rorpost; stall(v, 0, LILLA.x, LILLA.z), stall(v, 1, SPAKEN.x - 0.9, SPAKEN.z + 0.6), kor(v, 0.2), kor(v, 4, STILLA, HALL, () => q.plats[0] === 'ratten'); expect(q.plats[0]).toBe('ratten'); };
const fast = (v: Varld) => { upp(v), stall(v, 1, STORA.x, STORA.z), kor(v, 0.3); expect(laget(v).rorpost.plats[1]).toBe('fast'); };

test('tre par klarar det på rimlig tid', async () => {
  for (const spelare of [[true, true], [true, false], [false, true]] as const) {
    const v = await skapa(vidSkal(2, FORE)), q = laget(v).rorpost, k = [new Kompis(spelare[0]), new Kompis(spelare[1])];
    const tid = kor(v, 60, () => k[0].las(v, 0), () => k[1].las(v, 1), () => q.klar);
    kor(v, 0.4);
    expect({ spelare, klar: q.klar, tid: tid < 30, over: v.hundar.every((h) => h.z < MUR.z && h.y < 0.3) }).toEqual({ spelare, klar: true, tid: true, over: true });
  }
});
test('ingen kommer upp utan den andra', async () => {
  const { v, q } = await borja();
  stall(v, 0, LILLA.x, LILLA.z), stall(v, 1, STORA.x, STORA.z), kor(v, 2, SPRING, STILLA);
  stall(v, 0, LILLA.x, LILLA.z), kor(v, 1);
  expect(q.plats).toEqual(['', '']);
  // Den som bara springer utan någon i tratten får inget sug.
  upp(v), kor(v, 4, SPRING);
  expect({ sug: q.sug < T.topp, plats: q.plats[1] }).toEqual({ sug: true, plats: '' });
});
test('den stora kommer bara loss när den lilla springer och mätaren är på grönt', async () => {
  const { v, q } = await borja();
  fast(v);
  let n = 0;
  kor(v, 3, STILLA, () => ({ ...STILLA, formaga: +(n++ % 24 === 0) }));
  expect(q.loss).toBe(0);
  for (const s of [1, 2, 3]) { kor(v, 5, SPRING, STILLA, () => q.gron), v.steg([SPRING, TRYCK]); expect(q.loss).toBe(s); }
  expect(q.plats).toEqual(['roret', 'roret']);
  kor(v, T.fard + 9, STILLA, STILLA, () => q.klar), kor(v, 0.4);
  expect({ klar: q.klar, over: v.hundar.every((h) => h.z < MUR.z - 1.2 && h.y < 0.1 && !h.ombord && !h.snurr) }).toEqual({ klar: true, over: true });
});
test('springer han för länge pyser det ut, och efter två missar håller suget längre', async () => {
  const { v, q } = await borja();
  fast(v);
  const forsta = kor(v, 9, SPRING, STILLA, () => q.missar === 1);
  kor(v, 9, SPRING, STILLA, () => q.missar === 2), kor(v, 9, SPRING, STILLA, () => q.pyser <= 0);
  const sista = kor(v, 9, SPRING, STILLA, () => q.missar === 3);
  expect({ loss: q.loss, fler: sista > forsta + 0.6, tid: sista < 10 }).toEqual({ loss: 0, fler: true, tid: true });
});
test('den som springer och den som trycker hela tiden kommer också fram', async () => {
  const { v, q } = await borja();
  fast(v);
  let n = 0;
  const alltid = () => ({ ...SPRING, formaga: +(n++ % 15 === 0), hopp: +(n % 15 === 0) });
  expect(kor(v, 40, alltid, alltid, () => q.klar)).toBeLessThan(25);
});
test('rören går aldrig in i varandra, i muren eller i golvet', () => {
  const a = langs(RORLILLA, 200), b = langs(RORSTORA, 200), c = langs(RORTILL, 40), avst = (p: readonly number[], q: readonly number[]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const minst = (p: typeof a, q: typeof a) => Math.min(...p.map((x) => Math.min(...q.map((y) => avst(x, y)))));
  expect({ ab: minst(a, b) > 1.75, ca: minst(c, a) > 1.4, cb: minst(c, b) > 1.6 }).toEqual({ ab: true, ca: true, cb: true });
  for (const p of [...a, ...b]) if (Math.abs(p[2] - MUR.z) < MUR.d / 2 + 0.7) expect(p[1]).toBeGreaterThan(Math.abs(p[0] - RATT.x) < 0.1 ? 5.3 : MUR.h + 0.7);
  // I samma rör ligger varvet aldrig ovanpå sig självt.
  for (const v of [a, b]) for (let i = 0; i < 200; i++) for (let j = i + 25; j < 200; j++) expect(avst(v[i], v[j])).toBeGreaterThan(1.7);
});
/** I rören, precis innan den första luckan. */
const iroren = async () => { const { v, q } = await borja(); fast(v); for (const _ of [1, 2, 3]) kor(v, 5, SPRING, STILLA, () => q.gron), v.steg([SPRING, TRYCK]); expect(q.plats).toEqual(['roret', 'roret']); return { v, q, tryck: (i: 0 | 1) => v.steg(i ? [STILLA, TRYCK] : [TRYCK, STILLA]), till: (s: number) => kor(v, 12, STILLA, STILLA, () => q.farden[0] >= s || q.klar), duns: () => { const n = q.missar; kor(v, 3, STILLA, STILLA, () => q.missar > n); } }; };
test('luckan i den enas rör öppnas bara av den andra, i rätt ögonblick, och de växlar', async () => {
  const { q, tryck, till, duns } = await iroren();
  // Den första sitter i den storas rör. Hon får inte upp den själv.
  till(VAXLAR[0].vid - 0.03), tryck(1);
  expect(q.vaxel).toBe(0);
  duns();
  expect(q.missar).toBe(1);
  // De studsar tillbaka och kommer igen, och då drar den lilla i linan.
  for (let n = 0; n < 60; n++) tryck(1);
  till(VAXLAR[0].vid - 0.03), tryck(0), till(VAXLAR[0].vid + 0.02);
  expect({ vaxel: q.vaxel, missar: q.missar }).toEqual({ vaxel: 1, missar: 1 });
  // Den andra är den storas att öppna. Drar hon för tidigt hinner den slå igen.
  till(VAXLAR[1].vid - (T.lucka.nar - 0.05) / T.fard), tryck(1), duns();
  expect(q.missar).toBe(2);
  for (let n = 0; n < 40; n++) tryck(0);
  till(VAXLAR[1].vid - 0.05), tryck(1), till(VAXLAR[1].vid + 0.02);
  expect({ vaxel: q.vaxel, missar: q.missar }).toEqual({ vaxel: 2, missar: 2 });
  // Sedan är det hans tur igen, och hennes sist.
  for (const [n, vem] of [[2, 0], [3, 1]] as const) till(VAXLAR[n].vid - 0.05), tryck(vem), till(VAXLAR[n].vid + 0.02), expect({ n, vaxel: q.vaxel, missar: q.missar }).toEqual({ n, vaxel: n + 1, missar: 2 });
}, 20000);
test('i rören går det högst två sekunder mellan luckorna, och var och en öppnar varannan', () => {
  VAXLAR.forEach((q, n) => { if (n) expect({ n, tid: (q.vid - VAXLAR[n - 1].vid) * T.fard < 2, tur: q.stors !== VAXLAR[n - 1].stors }).toEqual({ n, tid: true, tur: true }); });
  expect((1 - VAXLAR[VAXLAR.length - 1].vid) * T.fard).toBeLessThan(2.5);
});
test('den som aldrig öppnar för sin vän kommer ändå fram, efter tre studsar', async () => {
  const { v, q } = await iroren();
  expect(kor(v, 30, STILLA, STILLA, () => q.klar)).toBeLessThan(T.fard + 7);
  expect(q.missar).toBe(T.lucka.sjalv);
}, 20000);
