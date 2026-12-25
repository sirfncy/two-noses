import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { LANDAR, type Varld } from '../src/regler/varld';
import { storbygget } from '../src/varldar/storbygget';
import { tradgarden } from '../src/varldar/tradgarden';
import { spelare, stall } from './spela';

/** Inget får byta plats tvärt från ett steg till nästa: hundarna, humlan, båten och grisen rör sig alltid dit, de dyker inte upp. */
const TILLATET = 0.45;
/** Språnget upp på jättepumpan går fortast av allt. */
const SPRANG = 0.65;
const FORE = ['droppe', 'snigel', 'arta', 'kruka', 'port0', 'morot0', 'morot1', 'morot2', 'spridaren'];

test('hundarna hoppar upp på humlan och ner igen i en båge, de flyttas inte dit', async () => {
  const { skapa, vidSkal } = spelare(tradgarden), v = await skapa(vidSkal(4, FORE)), q = v.humla;
  v.auto[0] = v.auto[1] = false;
  const kor = (n: number, s: (k: number) => [Styrning, Styrning]) => {
    let mest = 0, hogst = 0;
    for (let k = 0; k < n; k++) {
      const { x, y, z } = v.hundar[1];
      v.steg(s(k));
      const h = v.hundar[1];
      mest = Math.max(mest, Math.hypot(h.x - x, h.y - y, h.z - z));
      hogst = Math.max(hogst, h.y);
    }
    return { mest, hogst };
  };
  stall(v, 1, q.x, q.z + 2.4, q.y);
  stall(v, 0, q.x - 5, q.z + 6, q.y);
  const upp = kor(60, () => [STILLA, { ...STILLA, z: -1 }]);
  expect(v.hundar[1].ombord).toBe('humla');
  expect(upp.mest).toBeLessThan(TILLATET);
  const sits = v.hundar[1].y, ner = kor(60, (k) => [STILLA, { ...STILLA, hopp: k ? 0 : 1 }]);
  expect(v.hundar[1]).toMatchObject({ ombord: '', bubbla: 0 });
  expect(ner.mest).toBeLessThan(TILLATET);
  expect(ner.hogst).toBeGreaterThan(sits + 0.2);
  expect(Math.hypot(v.hundar[1].x - q.x, v.hundar[1].z - q.z)).toBeGreaterThan(1.9);
});
test('humlan glider ner och landar mjukt, hur hög höjd de än kommer på', async () => {
  for (const upp of [-1, 0, 1]) {
    const { skapa, vidSkal } = spelare(tradgarden), v = await skapa(vidSkal(4, FORE)), q = v.humla;
    v.hundar.forEach((_, i) => stall(v, i as 0 | 1, q.x + (i ? 0.5 : -0.5), q.z + 1.2, q.y));
    let mest = 0, sist = q.y;
    const styr = { ...STILLA, z: -upp };
    for (let n = 0; n < 90 / INST.steg && !q.framme; n++) {
      // Hindren är inte det som provas här.
      const hinder = tradgarden.humla!.hinder.find((h) => h.z < q.z);
      if (hinder && q.z - hinder.z < 3) (q.x += Math.max(-0.09, Math.min(0.09, hinder.x - q.x))), (q.y += Math.max(-0.09, Math.min(0.09, hinder.y - q.y))), (sist = q.y);
      v.steg([styr, styr]);
      mest = Math.max(mest, Math.abs(q.y - sist));
      sist = q.y;
    }
    expect(q.framme).toBe(true);
    expect(mest, 'fallet i ett steg').toBeLessThan(0.16);
    expect(Math.abs(q.y - LANDAR), 'höjden när den har landat').toBeLessThan(0.1);
  }
});
/** Hela kapitlen med två hundar som datorn styr, och det längsta någon flyttar sig på ett enda steg. */
for (const bana of [tradgarden, storbygget])
  test(`ingen hund byter plats tvärt i ${bana.id}`, async () => {
    const lage = (v: Varld) => v.hundar.map(({ x, y, z, ombord, bubbla }) => ({ x, y, z, ombord, bubbla })), hopp: string[] = [];
    let forr: ReturnType<typeof lage> | null = null;
    await spelare(bana).spela({ varje: (v) => {
      const nu = lage(v);
      nu.forEach((h, i) => {
        const f = forr?.[i], d = f ? Math.hypot(h.x - f.x, h.y - f.y, h.z - f.z) : 0;
        if (d > (h.ombord ? SPRANG : TILLATET)) hopp.push(`${i} ${d.toFixed(2)} m vid ${h.x.toFixed(1)} ${h.y.toFixed(1)} ${h.z.toFixed(1)}, ${f!.ombord || '-'} till ${h.ombord || '-'}, ${v.moment()?.id}`);
      });
      forr = nu;
    } });
    expect(hopp).toEqual([]);
  });
