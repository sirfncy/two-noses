import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import type { Fabriken } from '../src/regler/fabriken';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { godisfabriken } from '../src/varldar/godisfabriken';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(godisfabriken);

test('ingen kan springa mot pilarna, varken på ett band framåt eller bakåt, inte ens med hopp', async () => {
  const start = await skapa(vidSkal(0)), band = (start.egna as Fabriken).band.lage.map(({ b }) => b);
  expect(band.length).toBeGreaterThan(4);
  for (const b of band) for (const i of [0, 1] as const) for (const framat of [true, false]) for (const hoppar of [false, true]) {
    const v = await skapa(vidSkal(0)), { band: alla } = v.egna as Fabriken, q = alla.id(b.id), h = v.hundar[i], j = i ? 0 : 1;
    if (b.vem === 'liten' && i === 1) continue; // Den stora får inte plats på den lillas band.
    v.auto[0] = v.auto[1] = false;
    const z = b.fran[0] + (b.till[0] - b.fran[0]) * (framat ? 0.35 : 0.65), forr = { z };
    stall(v, i, b.x, z, alla.yta(b, z) + 0.05);
    let langst = 0;
    for (let n = 0; n < 0.9 / INST.steg; n++) {
      q.fart = framat ? (b.vem ? INST.fabrik.band.med : INST.fabrik.band.rutsch) : -INST.fabrik.band.mot;
      const s: Styrning = { ...STILLA, z: framat ? 1 : -1, hopp: +(hoppar && n % 40 === 10) };
      const pa = alla.pa(h) === q;
      v.steg(j ? [s, STILLA] : [STILLA, s]);
      if (!pa || h.ombord || h.bubbla) break;
      if (n > 12) langst = Math.max(langst, framat ? h.z - forr.z : forr.z - h.z);
      if (n === 12) forr.z = h.z;
    }
    expect(langst, `${b.id} hund ${i} ${framat ? 'framåt' : 'bakåt'}${hoppar ? ' med hopp' : ''}`).toBeLessThan(0.15);
  }
});
