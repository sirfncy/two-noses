import { describe, expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { STILLA } from '../src/regler/styrning';
import { Vinken, type Vink } from '../src/spelskarm/vinken';
import { KAPITEL } from '../src/varldar';
import { spelare } from './spela';

/** Spelaren leder till det första momentet och ställer sig sedan stilla, som den som inte förstår. */
async function vantar(id: string, dator: 0 | 1, gor: 'inget' | 'ratt' = 'inget', tid = 16) {
  const v = await spelare(KAPITEL.find((q) => q.id === id)!).skapa(), i = dator ? 0 : 1, jag = new Kompis(true), ai = new Kompis(), V = new Vinken(), sett: Vink[] = [], skall: number[] = [];
  v.ensam = i;
  v.auto[dator] = true;
  let framme = false;
  for (let n = 0; n * INST.steg < tid; n++) {
    const m = v.moment()!, hit = (i ? m.klibb : m.skall)(v, i), h = v.hundar[i];
    framme ||= !!hit && Math.hypot(hit.x - h.x, hit.z - h.z) < 5;
    const mitt = gor === 'inget' && framme ? STILLA : jag.las(v, i), a = ai.las(v, dator);
    v.steg(dator ? [mitt, a] : [a, mitt]);
    const w = V.steg(v, dator, a, INST.steg);
    if (w) sett.push(w);
    if (V.skall) skall.push(n * INST.steg);
  }
  return { v, sett, skall, V };
}

describe('datorns hund visar vad han vill', () => {
  test.each([['tradgarden', 0], ['tradgarden', 1], ['norrskensfjallet', 0], ['oken', 1], ['kontoret', 0], ['kontoret', 1]] as const)('%s, datorn är hund %i: den som står still får se vad den ska göra', async (id, dator) => {
    const { v, sett, skall } = await vantar(id, dator), van = v.hundar[dator ? 0 : 1];
    expect(skall.length).toBeGreaterThan(0);
    expect(sett.every((q) => q.hund === dator)).toBe(true);
    // Först på vännen, sedan på saken.
    expect(Math.hypot(sett[0].dit[0] - van.x, sett[0].dit[2] - van.z)).toBeLessThan(6);
    expect(new Set(sett.map((q) => q.dit.map((d) => d.toFixed(1)).join())).size).toBeGreaterThan(1);
  });
  test('den tjatar inte: det dröjer längre för varje gång', async () => {
    const { skall } = await vantar('kontoret', 0, 'inget', 60), mellan = skall.slice(1).map((q, n) => q - skall[n]);
    expect(mellan.length).toBeGreaterThan(2);
    expect(Math.min(...mellan)).toBeGreaterThan(5);
    expect(mellan.at(-1)!).toBeGreaterThan(mellan[0]);
  });
  test('den som redan vet vad den ska göra får vara i fred', async () => {
    const { skall } = await vantar('tradgarden', 1, 'ratt', 25);
    expect(skall.length).toBe(0);
  });
  test('med två spelare visar ingen något', async () => {
    const v = await spelare(KAPITEL[0]).skapa(), V = new Vinken();
    for (let n = 0; n < 1200; n++) {
      v.steg([STILLA, STILLA]);
      expect(V.steg(v, null, STILLA, INST.steg)).toBeNull();
    }
  });
  test('där någon farlig lyssnar är han tyst', () => {
    const tysta = KAPITEL.flatMap((b) => b.moment.filter((m) => m.tyst).map((m) => m.id));
    for (const id of ['smyga', 'tang0', 'bjornen', 'rovodlorna']) expect(tysta).toContain(id);
  });
});
