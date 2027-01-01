import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { djungeln as bana } from '../src/varldar/djungeln';
import { spelare } from './spela';
import { visad } from './vyn';

test('i trapetsen står kameran nästan still medan hundarna gungar, och båda är i bild', async () => {
  const { skapa, vidSkal } = spelare(bana), v = await skapa(vidSkal(bana.skalar.findLastIndex((q) => q.z > -690))), b = await visad(v), k = [new Kompis(false), new Kompis(true)], { lian } = iDjungeln(v), p = b.kam.position;
  let gungat = 0, lange = 0, lagst = Infinity, hogst = -Infinity, ute = 0;
  const q = p.clone();
  for (let n = 0; n < 150 / INST.steg && !lian.klar; n++) {
    // De gungar fram och tillbaka en lång stund innan någon släpper.
    const styr = [k[0].las(v, 0), k[1].las(v, 1)] as const, vantar = lange < 8;
    v.steg([vantar && lian.nr(0) > 2 ? { ...styr[0], hopp: 0 } : styr[0], vantar && lian.nr(1) > 2 ? { ...styr[1], hopp: 0 } : styr[1]]);
    v.handelser.length = 0;
    b.rita();
    // Båda hänger i sista delen, och kameran har hunnit dit.
    if (!(lian.nr(0) > 2 && lian.nr(1) > 2)) { gungat = 0; continue; }
    lange += INST.steg;
    if ((gungat += INST.steg) < 1.5) continue;
    (lagst = Math.min(lagst, p.y)), (hogst = Math.max(hogst, p.y));
    for (const h of b.hundar) { q.copy(h.f.g.position).project(b.kam); ute += +(Math.abs(q.x) > 1 || Math.abs(q.y) > 1); }
  }
  expect(lian.klar).toBe(true);
  // Annars har provet inte mätt något.
  expect(hogst - lagst).toBeGreaterThanOrEqual(0);
  expect(hogst - lagst).toBeLessThan(0.8);
  expect(ute).toBe(0);
}, 120000);
