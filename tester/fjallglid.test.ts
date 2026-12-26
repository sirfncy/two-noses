import { expect, test } from 'vitest';
import { echo } from '../src/karaktarer/echo';
import { kada } from '../src/karaktarer/kada';
import type { Fjallet } from '../src/regler/fjallet';
import { STILLA } from '../src/regler/styrning';
import { Varld } from '../src/regler/varld';
import { Mellanlagen } from '../src/spelskarm/mellanlagen';
import { norrskensfjallet } from '../src/varldar/norrskensfjallet';
import { stall } from './spela';

/** Så många bilder i rad som `las` står still medan saken rör sig i reglerna, på en skärm med 120 bilder i sekunden. */
async function hackar(las: (f: Fjallet) => number, forbered: (v: Varld, f: Fjallet) => void, sekunder = 4) {
  const v = await Varld.skapa([echo, kada], norrskensfjallet), f = v.egna as Fjallet, m = new Mellanlagen();
  forbered(v, f);
  let rorde = 0, stod = 0, forra = NaN;
  for (let n = 0; n < sekunder * 60; n++) {
    const fore = las(f);
    m.minns(v);
    v.steg([STILLA, STILLA]);
    const ror = Math.abs(las(f) - fore) > 1e-4;
    for (const andel of [0.5, 1]) m.rita(v, andel, () => {
      const nu = las(f);
      if (ror && Number.isFinite(forra)) (rorde++, Math.abs(nu - forra) < 1e-6 && stod++);
      forra = nu;
    });
  }
  return { rorde, stod };
}

test('björnen, curlingstenen och snögubbens huvud glider mellan stegen, så att de inte hackar på en snabb skärm', async () => {
  const b = await hackar((f) => f.bjornen.x, (v, f) => ([0, 1] as const).forEach((i) => stall(v, i, i ? 5 : -5, f.bjornen.d.hogar[0][1] + 2, f.bjornen.d.y)));
  expect(b.rorde).toBeGreaterThan(100);
  // Precis när hon vänder kan två bilder visa samma plats.
  expect(b.stod).toBeLessThan(3);
  const c = await hackar((f) => f.blank.rum[1].curling!.x, () => {});
  expect(c.rorde).toBeGreaterThan(400);
  // Den vänder i vallen vid var ände.
  expect(c.stod).toBeLessThan(3);
  const k = await hackar((f) => f.kulan.tid, () => {}, 2);
  expect(k.rorde).toBeGreaterThan(100);
  // I det allra första steget finns inget läge att glida ifrån.
  expect(k.stod).toBeLessThan(3);
});
