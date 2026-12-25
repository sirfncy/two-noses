import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln } from '../src/varldar/djungeln';
import { mot, spelare, stall } from './spela';

/** Det som bara händer när människor spelar: fel hund först, tryck i otakt och en som är långt före. Datorns hundar gör alltid allt i rätt ordning, så inget annat prov ser det. */
const { skapa, vidSkal } = spelare(djungeln);
const ALLA = ['melonen', 'melonvagen', 'skallran', 'gungan', 'ritten', 'agget', 'chilin', 'lianerna', 'rexen', 'jakten', 'lavan', 'plattan', 'bonorna'];
const vid = (id: string, skal: number) => skapa(vidSkal(skal, ALLA.slice(0, ALLA.indexOf(id))));
const kor = (v: Varld, sekunder: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) => { let n = 0; for (; n < sekunder / INST.steg && !till?.(); n++) v.steg(styr(n)); return n * INST.steg; };
const tva = (v: Varld, sekunder: number, id: string) => { const k = [new Kompis(true), new Kompis(true)]; return kor(v, sekunder, () => [k[0].las(v, 0), k[1].las(v, 1)], () => v.moment()?.id !== id); };
/** Gungar i lianen så högt det går och släpper så fort det räcker, eller längst fram. */
const gunga = (v: Varld, i: 0 | 1): Styrning => {
  const L = iDjungeln(v).lian, n = L.nr(i), h = v.hundar[i];
  if (n < 0) return { ...STILLA, formaga: +(!h.ombord && v.stegNr % 30 === 0) };
  const { w } = L.l[n];
  return { ...STILLA, z: Math.sign(w), hopp: +(w < 0 && (L.nar(n, i) || L.landning(n, i).z < -470.6)) };
};

test('lianerna: Kåda kommer aldrig över ensam, så att Echo blir kvar', async () => {
  const v = await vid('lianerna', 3), L = iDjungeln(v).lian;
  stall(v, 0, -1.7, -449.6);
  stall(v, 1, 1.7, -449.6);
  kor(v, 30, () => [STILLA, gunga(v, 1)]);
  expect(L.over).toEqual([false, false]);
  expect(v.hundar[1].z).toBeGreaterThan(-472);
  // Och det går att klara tillsammans efteråt.
  expect(tva(v, 60, 'lianerna')).toBeLessThan(45);
}, 60000);

test('lianerna: från den tjocka når båda fram eller ingen, när de än släpper', async () => {
  let fram = 0, bort = 0;
  for (let vinkel = -0.95; vinkel < -0.1; vinkel += 0.05) for (const w of [-0.4, -0.8, -1.2]) {
    const v = await vid('lianerna', 3), L = iDjungeln(v).lian;
    stall(v, 0, -0.8, -431);
    stall(v, 1, 0.8, -431);
    kor(v, 3, () => { const s = { ...STILLA, formaga: +(v.stegNr % 30 === 0) }; return [s, s]; }, () => L.l[2].pa.length === 2);
    Object.assign(L.l[2], { v: vinkel, w });
    v.steg([{ ...STILLA, hopp: 1 }, { ...STILLA, hopp: 1 }]);
    kor(v, 6, () => [STILLA, STILLA], () => v.hundar.every((h) => h.paMarken));
    const pa = v.hundar.map((h) => h.z < -446);
    expect([vinkel.toFixed(2), w, pa[0]]).toEqual([vinkel.toFixed(2), w, pa[1]]);
    pa[0] ? fram++ : bort++;
  }
  expect(fram).toBeGreaterThan(3);
  expect(bort).toBeGreaterThan(3);
}, 60000);

test('lianerna: den som ändå har blivit kvar hämtas av en bubbla', async () => {
  // Var den lilla och den stora är, och vem som ska hämtas.
  for (const [liten, stor, kvar] of [[-430, -449, 0], [-449, -430, 1], [-449, -474, 0]] as const) {
    const v = await vid('lianerna', 3);
    stall(v, 0, -1.7, liten);
    stall(v, 1, 1.7, stor);
    kor(v, 12, () => [STILLA, STILLA]);
    expect(Math.abs(v.hundar[kvar].z - [stor, liten][kvar])).toBeLessThan(2);
  }
  // Hänger den i lianen som bär två kommer den ner först.
  const v = await vid('lianerna', 3), L = iDjungeln(v).lian;
  stall(v, 0, -0.8, -431);
  stall(v, 1, 1.7, -431);
  kor(v, 3, () => [{ ...STILLA, formaga: +(v.stegNr % 30 === 0) }, STILLA], () => L.nr(0) === 2);
  stall(v, 1, 1.7, -449);
  kor(v, 12, () => [STILLA, STILLA]);
  expect(v.hundar[0].z).toBeLessThan(-446);
}, 60000);

test('lianerna: svingar sig spelaren i väg kommer datorns hund efter', async () => {
  for (const jag of [0, 1] as const) {
    const v = await vid('lianerna', 3), L = iDjungeln(v).lian, ai = new Kompis(), dator = jag ? 0 : 1;
    v.ensam = jag;
    // Spelaren har redan svingat sig över den första, långt före kompisen, och hänger sig i den tjocka.
    stall(v, jag, 0, -430);
    stall(v, dator, 0, -408);
    kor(v, 25, () => {
      const h = v.hundar[jag], p = !h.ombord && h.z < -426 && h.paMarken && (h.z > -431 || Math.abs(h.x) > 1.2) ? mot(v, jag, 0, -431.4) : gunga(v, jag), a = ai.las(v, dator);
      return jag ? [a, p] : [p, a];
    }, () => L.l[2].pa.length === 2);
    expect([jag, L.l[2].pa.length]).toEqual([jag, 2]);
  }
}, 60000);
