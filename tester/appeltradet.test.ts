import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { appeltradet, GRISEN, KORGEN, TRADET, TRAGET } from '../src/regler/appeltradet';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { storbygget } from '../src/varldar/storbygget';
import { spelare, stall } from './spela';

/** Skålen före vallningen. Allt fram till trädet räknas som gjort. */
const SKAL = 2, { skapa, vidSkal } = spelare(storbygget), FORE = lostaFore(storbygget, 3).filter((id) => id !== 'grisen');
const vid = async (losta: string[] = []) => {
  const v = await skapa(vidSkal(SKAL, [...FORE, ...losta]));
  stall(v, 0, -1, -210);
  stall(v, 1, 1, -210);
  return v;
};
const kor = (v: Varld, sek: number, f: (v: Varld) => [Styrning, Styrning]) => { for (let t = 0; t < sek; t += INST.steg) v.steg(f(v)); };
const tryck = (n: number): Styrning => ({ ...STILLA, formaga: n });

test('grisen ligger i vägen: ingen kommer förbi ensam, varken springande, hoppande eller från vännens rygg', async () => {
  for (const i of [0, 1] as const) for (const x of [-1.2, 0, 1.2, 6]) for (const hopp of [false, true]) {
    const v = await vid();
    v.auto[i] = false;
    stall(v, i ? 0 : 1, -8, -212);
    stall(v, i, x, -215);
    kor(v, 5, () => { const s: Styrning = { ...STILLA, z: -1, hopp: hopp && v.hundar[i].paMarken ? 1 : 0 }; return i ? [STILLA, s] : [s, STILLA]; });
    expect(v.hundar[i].z, `hund ${i} vid x ${x}${hopp ? ' med hopp' : ''}`).toBeGreaterThan(GRISEN.z);
  }
  // Den som ändå landar på magen studsar tillbaka åt det håll den kom ifrån.
  const v = await vid();
  stall(v, 0, 0, GRISEN.z, GRISEN.hojd + 0.1);
  kor(v, 2, () => [STILLA, STILLA]);
  expect(v.hundar[0].z).toBeGreaterThan(GRISEN.z + 1);
});

test('bara den stora får äpplena att falla, och bara den lilla tar korgen', async () => {
  const v = await vid(), q = appeltradet(v);
  stall(v, 0, TRADET.x + 1.3, TRADET.z + 0.9);
  stall(v, 1, KORGEN.x, KORGEN.z + 1);
  kor(v, 1.5, () => [tryck(1), tryck(1)]);
  expect(q.applen.length).toBe(0);
  expect(q.bar).toBe(null);
  stall(v, 1, TRADET.x + 1.3, TRADET.z + 0.9);
  stall(v, 0, KORGEN.x, KORGEN.z + 1);
  kor(v, 0.6, () => [tryck(2), tryck(2)]);
  expect(q.bar).toBe(0);
  // Den tar korgen med tänderna i stället för att skälla.
  expect([v.hundar[0].antalBett, v.hundar[1].antalBett ?? 0]).toEqual([1, 0]);
  expect(q.applen.length).toBe(1);
  // Ingen fångar det, så det blir liggande i gräset och korgen är tom.
  kor(v, 3, () => [tryck(2), tryck(2)]);
  expect(q.applen[0].lage).toBe('mark');
  expect(q.antal).toBe(0);
});

test('fem äpplen i korgen, i med dem i tråget, och då går grisen dit och vägen är fri', async () => {
  const v = await vid(), q = appeltradet(v), { appel: A } = INST;
  stall(v, 0, KORGEN.x, KORGEN.z + 1);
  stall(v, 1, TRADET.x + 1.3, TRADET.z + 0.9);
  kor(v, 0.2, () => [tryck(1), STILLA]);
  for (let n = 1; q.antal < A.antal && n < 12; n++) {
    kor(v, 0.4, () => [tryck(1), tryck(n)]);
    for (let s = 0; s < 4 && q.iLuften.length; s += 0.1) { const [a] = q.iLuften; stall(v, 0, a.x, a.z); kor(v, 0.1, () => [tryck(1), tryck(n)]); }
    stall(v, 1, TRADET.x + 1.3, TRADET.z + 0.9);
    kor(v, 0.5, () => [tryck(1), tryck(n)]);
  }
  expect(q.full).toBe(true);
  expect(q.klar).toBe(false);
  // Med full korg hjälper det inte att trycka någon annanstans än vid tråget.
  kor(v, 1, () => [tryck(2), STILLA]);
  expect(q.klar).toBe(false);
  stall(v, 0, TRAGET.x - 0.6, TRAGET.z + 1.4);
  kor(v, 1.2, () => [tryck(3), STILLA]);
  expect(q.klar).toBe(true);
  expect(q.bar).toBe(null);
  kor(v, 6, () => [STILLA, STILLA]);
  expect(q.gris.ater).toBe(1);
  // Nu går det att springa rakt igenom hålet, för båda.
  for (const i of [0, 1] as const) {
    stall(v, i, 0, -217);
    kor(v, 2, () => (i ? [STILLA, { ...STILLA, z: -1 }] : [{ ...STILLA, z: -1 }, STILLA]));
    expect(v.hundar[i].z).toBeLessThan(GRISEN.z - 2);
  }
});

test('korgen kommer tillbaka med äpplena i när den lilla hamnar i en bubbla eller går långt bort', async () => {
  const v = await vid(), q = appeltradet(v);
  stall(v, 0, KORGEN.x, KORGEN.z + 1);
  kor(v, 0.3, () => [tryck(1), STILLA]);
  expect(q.bar).toBe(0);
  q.antal = 3;
  stall(v, 1, 0, -196);
  stall(v, 0, 0, TRADET.z + 21);
  kor(v, 0.1, () => [STILLA, STILLA]);
  expect(q.bar).toBe(null);
  expect([q.korg.x, q.korg.z, q.antal]).toEqual([KORGEN.x, KORGEN.z, 3]);
});

test('datorns hund hjälper till vilken av dem man än styr, och ingen väntar länge', async () => {
  for (const [a, b] of [[true, true], [false, true], [true, false]]) {
    const v = await vid(), k = [new Kompis(a), new Kompis(b)], q = appeltradet(v);
    let t = 0;
    for (; t < 60 && v.hundar.some((h) => h.z > GRISEN.z - 2); t += INST.steg) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    expect(q.klar, `${a} ${b}`).toBe(true);
    expect(t, `${a} ${b}`).toBeLessThan(26);
  }
});

test('från skålen efter är grisen redan vid tråget och vägen fri', async () => {
  const v = await skapa(vidSkal(3, lostaFore(storbygget, 3))), q = appeltradet(v);
  expect(lostaFore(storbygget, 3)).toContain('grisen');
  expect([q.klar, q.gris.ater]).toEqual([true, 1]);
  stall(v, 0, 0, -217);
  stall(v, 1, 1, -216);
  kor(v, 2, () => [{ ...STILLA, z: -1 }, STILLA]);
  expect(v.hundar[0].z).toBeLessThan(GRISEN.z - 2);
});

test('för varje äpple som missar korgen blir nästa lättare att fånga', async () => {
  const v = await vid(), q = appeltradet(v), fangat: number[] = [];
  stall(v, 1, TRADET.x + 1.3, TRADET.z + 0.9);
  stall(v, 0, KORGEN.x, KORGEN.z + 1);
  kor(v, 0.3, () => [tryck(1), STILLA]);
  expect(q.bar).toBe(0);
  // Den lilla ställer sig lite för långt från där äpplet faller, om och om igen.
  for (let n = 0; n < 7; n++) {
    const forr = q.antal;
    v.steg([STILLA, tryck(1)]);
    for (let t = 0; t < 4; t += INST.steg) {
      const [a] = q.iLuften;
      if (a) stall(v, 0, a.x + 1.6, a.z);
      v.steg([STILLA, STILLA]);
    }
    fangat.push(q.antal - forr);
  }
  expect(fangat.slice(0, 2)).toEqual([0, 0]);
  expect(fangat.at(-1)).toBeGreaterThan(0);
});
