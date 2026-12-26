import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { iOknen } from '../src/regler/oknen';
import { STILLA } from '../src/regler/styrning';
import { oken } from '../src/varldar/oknen';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(oken), N = INST.oken.grotta, DT = INST.steg;

/** Spelaren är den stora. Hon går härifrån med facklan efter en stund, och sedan står hon still. */
test.each([[0.5, 0, 1], [1.5, 0, 1], [1.5, 0.7, 0.7], [3, 0, 1], [3, 1, 0], [4.5, 0.7, 0.7], [6, 0.7, -0.7]])('datorns hund springer aldrig på stället vid gallret: vännen går efter %s s mot %s, %s', async (nar, x, z) => {
  const v = await skapa(vidSkal(1, ['solporten'])), q = iOknen(v).grotta, liten = new Kompis(false), stor = new Kompis(true), h = v.hundar[0];
  Object.assign(q, { tagen: true, bar: true, kvar: q.tid(1), fick: q.tid(1) });
  (q.eld[1] = 5), (q.hog[0] = N.hog);
  (q as unknown as { kroppar(): void }).kroppar();
  for (const i of [0, 1] as const) stall(v, i, ...q.vid(1, i));
  v.ensam = 1;
  let ankare = [h.x, h.z], sprang = 0, langst = 0;
  for (let t = 0; t < 16; t += DT) {
    v.steg([liten.las(v, 0), t < nar ? stor.las(v, 1) : t < nar + 3 ? { ...STILLA, x, z } : STILLA]);
    if (Math.hypot(h.x - ankare[0], h.z - ankare[1]) > 0.4 || h.bubbla) (ankare = [h.x, h.z]), (sprang = 0);
    else if (Math.hypot(h.vx, h.vz) > 1) sprang += DT;
    langst = Math.max(langst, sprang);
  }
  expect(langst).toBeLessThan(1);
});

/** Vännen är kvar ute i solen. Förut gick hon ut till den, ställde ner facklan och hämtade den igen, varje sekund så länge vännen stod där. */
test.each([[-4.4, -89.5], [0, -89], [4, -88]])('datorns Kåda ställer inte tillbaka facklan om och om igen när vännen står kvar ute vid %s, %s', async (x, z) => {
  const v = await skapa(vidSkal(1, ['solporten'])), q = iOknen(v).grotta, liten = new Kompis(true), stor = new Kompis(true), h = v.hundar[1];
  stall(v, 0, x, z);
  v.ensam = 0;
  let tog = 0, bar = q.bar, sprang = 0, langst = 0, ankare = [h.x, h.z];
  for (let t = 0; t < 20; t += DT) {
    v.steg([STILLA, stor.las(v, 1)]);
    if (q.bar && !bar) tog++;
    bar = q.bar;
    if (Math.hypot(h.x - ankare[0], h.z - ankare[1]) > 0.4) (ankare = [h.x, h.z]), (sprang = 0);
    else if (Math.hypot(h.vx, h.vz) > 1) sprang += DT;
    langst = Math.max(langst, sprang);
  }
  expect(tog).toBe(1);
  expect(q.bar).toBe(true);
  expect(langst).toBeLessThan(1);
  // När vännen kommer går de vidare som vanligt.
  for (let t = 0; t < 40 && q.del < 1; t += DT) v.steg([liten.las(v, 0), stor.las(v, 1)]);
  expect(q.del).toBeGreaterThan(0);
});
