import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { HALSLAG, PAPPER } from '../src/regler/kontor/halslag';
import { DRAPLATS, HJULPLATS } from '../src/regler/kontor/hamstern';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { spelare, stall } from './spela';

/** Hamstern driver hålslagaren: den stora lockar med fröet, och den lilla slår i rätt ögonblick. Till sist springer den lilla själv i hjulet. */
const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, T = INST.kontor.hamster, FORE = ['svangdorren', 'sparrarna', 'glasdorrarna', 'blommorna'];
const HALL: Styrning = { ...STILLA, hallerFormaga: true }, TRYCK: Styrning = { ...STILLA, formaga: 1 };
type S = Styrning | (() => Styrning);
const kor = (v: Varld, sek: number, e: S = STILLA, k: S = STILLA, till = () => false) => { let t = 0; for (; t < sek && !till(); t += DT) v.steg([typeof e === 'function' ? e() : e, typeof k === 'function' ? k() : k]); return t; };
const borja = async () => { const v = await skapa(vidSkal(1, FORE)), q = laget(v).halslag; v.auto[0] = v.auto[1] = false; return { v, q, G: q.hamster }; };
/** Den som ska slå sitter på skänkeln, och den stora står vid snöret. */
const upp = (v: Varld, i: 0 | 1) => { const q = laget(v).halslag; stall(v, i, ...q.uppstig(i)), kor(v, 0.2), v.steg(i ? [STILLA, TRYCK] : [TRYCK, STILLA]), kor(v, 0.6); expect(q.plats[i]).toBe('skanken'); };

test('tre par klarar det på rimlig tid', async () => {
  for (const spelare of [[true, true], [true, false], [false, true]] as const) {
    const v = await skapa(vidSkal(1, FORE)), q = laget(v).halslag, k = [new Kompis(spelare[0]), new Kompis(spelare[1])];
    const tid = kor(v, 60, () => k[0].las(v, 0), () => k[1].las(v, 1), () => q.klar && v.hundar.every((h) => h.z < PAPPER.z - 0.5));
    expect({ spelare, klar: q.klar, tid: tid < 40 }).toEqual({ spelare, klar: true, tid: true });
  }
});
test('utan fröet går hjulet inte, och utan hjulet tar slaget inte', async () => {
  const { v, q, G } = await borja();
  upp(v, 0);
  let n = 0;
  kor(v, 4, () => ({ ...STILLA, formaga: +(n++ % 30 === 0) }));
  expect({ slagna: q.slagna, fart: G.fart }).toEqual({ slagna: 0, fart: 0 });
  stall(v, 1, ...DRAPLATS), kor(v, 0.2), kor(v, 5, STILLA, HALL, () => q.dragen >= T.topp);
  v.steg([TRYCK, HALL]), kor(v, 0.1);
  expect(q.slagna).toBe(1);
});
test('hamstern hinner få tag i fröet, men den som släpper ner det i tid kan locka den hur länge som helst', async () => {
  const { v, G } = await borja();
  stall(v, 1, ...DRAPLATS), kor(v, 0.2);
  const forsta = kor(v, 8, STILLA, HALL, () => G.fron > 0);
  expect({ fron: G.fron, tid: forsta > 3 && forsta < 5, tuggar: G.tuggar > 1 }).toEqual({ fron: 1, tid: true, tuggar: true });
  kor(v, T.tuggar + 0.5);
  for (let n = 0; n < 4; n++) kor(v, 2.2, STILLA, HALL), kor(v, 0.7);
  expect(G.fron).toBe(1);
});
test('den som håller och den som trycker hela tiden kommer också fram', async () => {
  const { v, q } = await borja();
  upp(v, 0), stall(v, 1, ...DRAPLATS), kor(v, 0.2);
  let n = 0;
  const tid = kor(v, 45, () => ({ ...STILLA, formaga: +(n++ % 20 === 0) }), () => ({ ...STILLA, hallerFormaga: n % 200 < 185 }), () => q.slagna === 2);
  expect({ slagna: q.slagna, tid: tid < 40 }).toEqual({ slagna: 2, tid: true });
});
test('till sist slår den tunga, och den lilla springer i hjulet. Springer han för länge åker de runt, och ingen fastnar', async () => {
  const { v, q, G } = await borja();
  for (const n of [0, 1]) { if (q.plats[0] !== 'skanken') upp(v, 0); let slapp = false; stall(v, 1, ...DRAPLATS), kor(v, 0.2), kor(v, 12, STILLA, () => ((slapp = G.nara > 0.8 || (slapp && G.nara > 0.2)) ? STILLA : HALL), () => q.dragen >= T.topp), v.steg([TRYCK, HALL]), kor(v, 2.2); expect(q.slagna).toBe(n + 1); }
  expect(q.plats[0]).toBe('');
  stall(v, 0, ...HJULPLATS), kor(v, 0.2), v.steg([TRYCK, STILLA]), kor(v, 0.6);
  expect(q.plats[0]).toBe('hjulet');
  const HOGER: Styrning = { ...STILLA, x: 1 };
  kor(v, 6, HOGER, STILLA, () => G.runt >= 0);
  expect(G.runt).toBeGreaterThanOrEqual(0);
  // Han kan hoppa av när hjulet har lugnat sig, och upp igen.
  kor(v, 4), v.steg([{ ...STILLA, hopp: 1 }, STILLA]), kor(v, 0.6);
  expect({ plats: q.plats[0], golv: v.hundar[0].y < 0.1 }).toEqual({ plats: '', golv: true });
  stall(v, 0, ...HJULPLATS), kor(v, 0.2), v.steg([TRYCK, STILLA]), kor(v, 0.6), upp(v, 1);
  kor(v, 8, HOGER, STILLA, () => q.dragen >= T.topp), v.steg([HOGER, TRYCK]), kor(v, 4);
  expect({ klar: q.klar, av: G.av, forbi: v.hundar.every((h) => h.z < PAPPER.z - 0.5 && h.y < 0.1), bakat: HALSLAG.rekyl > 5 }).toEqual({ klar: true, av: true, forbi: true, bakat: true });
});
test('datorns hund som har hamnat uppe på maskinen går ner bakåt, för framför hänger nästa papper', async () => {
  for (const i of [0, 1] as const) {
    const { v, q } = await borja(), k = new Kompis(true);
    (q as unknown as { sla: () => void }).sla(), kor(v, 6, STILLA, STILLA, () => q.redo);
    stall(v, i, i ? -2.8 : 2.8, HALSLAG.stopp[1] - 1.6, 3.05);
    const t = kor(v, 6, i ? STILLA : () => k.las(v, 0), i ? () => k.las(v, 1) : STILLA, () => v.hundar[i].y < 0.4);
    expect({ i, nere: t < 6, bakom: v.hundar[i].z > q.z }).toEqual({ i, nere: true, bakom: true });
  }
});
