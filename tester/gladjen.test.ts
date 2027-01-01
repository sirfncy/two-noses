import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { STILLA } from '../src/regler/styrning';
import { Gladjen } from '../src/spelskarm/gladjen';
import { KAPITEL } from '../src/varldar';
import { spelare } from './spela';

const ledig = () => true;
/** Två datorhundar spelar en bit av ett kapitel. Ger varje gång ett moment blev klart, och allt som hundarna gjorde av glädje. */
async function spelar(id: string, tid: number) {
  const bana = KAPITEL.find((q) => q.id === id)!, v = await spelare(bana).skapa(), k = [new Kompis(false), new Kompis(true)], g = new Gladjen(), klara: number[] = [], skall: number[] = [], fel: string[] = [], upptagen = [0, 0];
  let kvar = bana.moment.filter((m) => !m.extra && !m.klar(v)).length, hogst = 0;
  for (let n = 0; n * INST.steg < tid && !v.klar; n++) {
    v.handelser.length = 0;
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    g.steg(v, INST.steg, ledig);
    const nu = bana.moment.filter((m) => !m.extra && !m.klar(v)).length;
    if (nu < kvar) klara.push(n * INST.steg);
    kvar = nu;
    for (const i of [0, 1] as const) {
      const h = v.hundar[i];
      hogst = Math.max(hogst, g.skutt[i]);
      if (g.skall[i]) skall.push(n * INST.steg);
      // Den som far i väg mitt i skuttet får ett par steg på sig att komma ner.
      upptagen[i] = h.ombord || h.bubbla || h.fast || Math.hypot(h.vx, h.vz) > 2 ? upptagen[i] + 1 : 0;
      if (g.skutt[i] > 0.05 && upptagen[i] > 4) fel.push(`hund ${i} skuttar vid ${(n * INST.steg).toFixed(1)} s fast den är upptagen`);
    }
  }
  return { g, klara, skall, fel, hogst };
}
test.each([['tradgarden', 60], ['godisfabriken', 60], ['kontoret', 60]] as const)('%s: hundarna blir glada när de har klarat något, men aldrig mitt i något annat', async (id, tid) => {
  const { g, klara, skall, fel, hogst } = await spelar(id, tid);
  expect(klara.length).toBeGreaterThan(1);
  expect(g.antal).toBeGreaterThan(0);
  expect(g.antal).toBeLessThanOrEqual(klara.length);
  expect(fel).toEqual([]);
  expect(hogst).toBeLessThanOrEqual(Math.max(...INST.gladje.skutt) + 1e-9);
  // Varje skall hör till något som nyss blev klart, och de skäller aldrig i mun på varandra.
  for (const s of skall) expect(klara.some((t) => s - t >= 0 && s - t < 1)).toBe(true);
  for (const [n, s] of skall.entries()) if (n) expect(s - skall[n - 1]).toBeGreaterThan(0.15);
});
test('en sparning där saker redan är klara gör ingen glad', async () => {
  const v = await spelare(KAPITEL[4]).skapa(spelare(KAPITEL[4]).vidSkal(3)), g = new Gladjen();
  for (let n = 0; n < 120; n++) v.steg([STILLA, STILLA]), g.steg(v, INST.steg, ledig);
  expect(g.antal).toBe(0);
  expect(Math.max(...g.hur, ...g.skutt)).toBe(0);
});
