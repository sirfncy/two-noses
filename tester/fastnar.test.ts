import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore, type Bana } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { STILLA } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kapitel } from '../src/varldar';
import { spelare, stall } from './spela';

/** Ingen får bli fast, hur tokigt de än har sprungit. Här ställs hundarna där det har gått snett, och sedan ska det gå att spela vidare. */
const TRADGARDEN = kapitel('tradgarden')!, AKERN = kapitel('storbygget')!;
async function vid(bana: Bana, id: string) {
  const { skapa, vidSkal } = spelare(bana), m = bana.moment.find((q) => q.id === id)!;
  // Allt som ska göras före momentet är redan gjort.
  const skal = bana.skalar.reduce((b, s, n) => (s.z > m.z ? n : b), 0), fore = (z: number) => z > m.z + 1;
  const gjort = [...bana.tunga, ...bana.maskiner].filter((q) => fore(q.z)).map((q) => q.id), portar = bana.portar.flatMap((p, n) => (fore(p.block.z) ? [`port${n}`] : [])), far = bana.vallningar.filter((q) => fore(q.vag.z)).map((q) => q.id);
  return { v: await skapa(vidSkal(skal, [...new Set([...lostaFore(bana, skal), ...gjort, ...portar, ...far])])), m };
}
/** Två som vet vad de ska göra. Säger hur lång tid det tog och hur många gånger en bubbla hämtade någon. */
function vidare(v: Varld, klar: () => boolean, k = [new Kompis(true), new Kompis(true)], sekunder = 40) {
  let t = 0, hamtad = 0;
  for (; t < sekunder && !klar(); t += INST.steg) {
    const fore = v.hundar.map((h) => h.bubbla > 0);
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    v.hundar.forEach((h, i) => h.bubbla > 0 && !fore[i] && hamtad++);
  }
  return { t, hamtad, klar: klar() };
}

// Den ena är över, och den andra har ramlat i och är tillbaka vid starten.
test.each([
  ['blommorna', TRADGARDEN, 'blommorna', -24.6, -14], ['bågen', TRADGARDEN, 'bagen', -51, -35], ['pumpblommorna', AKERN, 'pumpblommorna', -244.6, -231],
] as const)('%s: den som är kvar kommer också över', async (_, bana, id, over, kvar) => {
  for (const i of [0, 1] as const) {
    const { v, m } = await vid(bana, id);
    stall(v, i, 0, over);
    stall(v, i ? 0 : 1, 0.5, kvar);
    expect({ i, ...vidare(v, () => m.klar(v)) }).toMatchObject({ i, klar: true });
  }
});

test('står de långt ut på stranden hittar de till blommorna', async () => {
  const { v, m } = await vid(TRADGARDEN, 'blommorna');
  stall(v, 0, -3.2, -14.75);
  stall(v, 1, 6.3, -15.6);
  expect(vidare(v, () => m.klar(v)).klar).toBe(true);
});

test('Kåda har skuttat över snigeln från Echos huvud: en bubbla hämtar tillbaka', async () => {
  const { v, m } = await vid(TRADGARDEN, 'snigeln');
  stall(v, 0, 2, -58);
  stall(v, 1, 1.5, -64.5);
  const s = vidare(v, () => m.klar(v));
  expect(s).toMatchObject({ klar: true, hamtad: 1 });
});

test('är det Echo som har hamnat bakom snigeln går det bra att skälla därifrån', async () => {
  const { v, m } = await vid(TRADGARDEN, 'snigeln');
  stall(v, 0, 1.5, -63.5);
  stall(v, 1, 1, -58);
  expect(vidare(v, () => m.klar(v))).toMatchObject({ klar: true, hamtad: 0 });
});

test('flotten och grusbron: de går till bron först, även från sidan', async () => {
  const a = await vid(AKERN, 'flotten');
  stall(a.v, 0, 1.6, -53.7);
  stall(a.v, 1, 8, -52);
  Object.assign(a.v.maskin('traktorn'), { propp: [0, 0], dike: 1 });
  expect(vidare(a.v, () => a.m.klar(a.v)).klar).toBe(true);
  const b = await vid(AKERN, 'grusbron');
  stall(b.v, 0, 7.4, -108.4);
  stall(b.v, 1, 1.3, -119);
  expect(vidare(b.v, () => b.m.klar(b.v)).klar).toBe(true);
});

test('datorns hund som trampar på samma ställe hämtas till spelaren, men en spelares hund aldrig', async () => {
  for (const ledare of [false, true]) {
    const { v } = await vid(TRADGARDEN, 'bagen'), k = new Kompis(ledare);
    // Vattnet är emellan, och ingen kan öppna blommorna.
    stall(v, 1, 0, -53);
    stall(v, 0, 6, -34.6);
    let hamtad = false;
    for (let t = 0; t < 12; t += INST.steg) {
      v.steg([{ ...STILLA, x: 0, z: -1, hamtas: k.las(v, 0).hamtas }, STILLA]);
      hamtad ||= v.hundar[0].bubbla > 0;
    }
    expect({ ledare, hamtad }).toEqual({ ledare, hamtad: !ledare });
  }
});

test('är vännen ute på blommorna bärs den som står fast tillbaka till land', async () => {
  const { v } = await vid(TRADGARDEN, 'bagen'), { inre } = v as unknown as { inre: { trygg: number[] }[] }, [b1, , b3] = v.blommor.filter((q) => q.b.id.startsWith('b'));
  for (const q of v.blommor) q.kvar = 99;
  stall(v, 0, b3.b.x, b3.b.z, b3.b.y + 0.4);
  stall(v, 1, b1.b.x, b1.b.z, b1.b.y + 0.4);
  [inre[0].trygg, inre[1].trygg] = [[0, 0, -35], [2, 0, -35]];
  for (let t = 0; t < 7; t += INST.steg) v.steg([STILLA, { ...STILLA, hamtas: t < 0.5 }]);
  expect(v.hundar[1]).toMatchObject({ bubbla: 0, paMarken: true });
  expect(Math.hypot(v.hundar[1].x - 2, v.hundar[1].z + 35)).toBeLessThan(1);
  // Echo står kvar och väntar.
  expect(v.hundar[0].z).toBeCloseTo(b3.b.z, 0);
});
