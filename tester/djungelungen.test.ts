import { expect, test } from 'vitest';
import { visad } from './vyn';
import { lostaFore } from '../src/regler/bana';
import { STILLA } from '../src/regler/styrning';
import { djungeln } from '../src/varldar/djungeln';
import { spelare, stall } from './spela';

/** Dinosaurieungen som springer efter hundarna, i bild. */
const { skapa, vidSkal } = spelare(djungeln);

test('bilden stannar inte när en hund går längst ut åt sidan med ungen efter sig', async () => {
  const trasigt: string[] = [];
  for (const skal of [5, 6]) {
    const v = await skapa(vidSkal(skal, lostaFore(djungeln, skal))), b = await visad(v), z = djungeln.skalar[skal].z, halv = djungeln.bredd / 2;
    for (const x of [0, 9, 12, halv - 0.5, 4, -9, 0.5 - halv]) {
      for (let n = 0; n < 60 * 3; n++) {
        if (n < 60) stall(v, 0, x, z, v.hundar[0].y), stall(v, 1, x * 0.8, z - 3, v.hundar[1].y);
        v.steg([STILLA, STILLA]);
        try { b.rita(); } catch (e) { trasigt.push(`skål ${skal} x ${x}: ${(e as Error).message}`); break; }
      }
    }
  }
  expect(trasigt).toEqual([]);
}, 120000);
