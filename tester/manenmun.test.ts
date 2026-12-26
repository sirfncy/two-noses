import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import type { Rymd } from '../src/regler/rymd';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { manen } from '../src/varldar/manen';
import { spelare, stall } from './spela';

/** På månen håller Kåda ibland i med munnen, och Echo biter i stället för att skälla där det är något att dra i. Knappen är densamma. */
const { skapa, vidSkal } = spelare(manen), alla = lostaFore(manen, manen.skalar.length - 1), R = (v: Varld) => v.egna as Rymd;
const borja = async (id: string, skal: number) => { const v = await skapa(vidSkal(skal, alla.slice(0, alla.indexOf(id)))); v.auto[0] = v.auto[1] = false; return v; };
const kor = (v: Varld, sek: number, a: (v: Varld) => Styrning = () => STILLA, b: (v: Varld) => Styrning = () => STILLA, varje?: () => boolean | void) => { for (let n = 0; n < sek / INST.steg; n++) { v.steg([a(v), b(v)]); if (varje?.()) return n * INST.steg; } return sek; };
const tryck: Styrning = { ...STILLA, formaga: 1 }, haller: Styrning = { ...STILLA, hallerFormaga: true };
/** Hur rakt nosen pekar mot en plats: 1 är rakt på. */
const nosen = (v: Varld, i: 0 | 1, x: number, z: number) => { const h = v.hundar[i], d = Math.hypot(x - h.x, z - h.z); return (Math.sin(h.vinkel) * (x - h.x) + Math.cos(h.vinkel) * (z - h.z)) / d; };

test('parabolen: Kåda tar repet i munnen och går runt med nosen mot armen, och Echo biter i snöret vid fönstret', async () => {
  const v = await borja('landaren', 0), { landaren: l } = R(v), [sx, , sz] = l.d.stege, [e, k] = v.hundar;
  // Repet nås bara vid sin ände, inte från andra sidan av tallriken.
  stall(v, 1, ...l.pa(-2));
  kor(v, 0.3, undefined, () => haller);
  expect(k.fast).toBe('');
  stall(v, 0, l.d.x + sx, l.d.z + sz);
  stall(v, 1, ...l.vidArmen());
  v.steg([tryck, { ...haller, formaga: 1 }]);
  expect(v.handelser.find((q) => q.typ === 'klibb')?.nr).toBe(2);
  kor(v, 4, undefined, () => haller, () => l.inne);
  expect([k.fast, k.mun]).toEqual(['parabolen', true]);
  const skall = e.antalFormaga;
  let sned = 1;
  for (let n = 1; n < 4; n++) {
    const bett = e.antalBett ?? 0;
    kor(v, 14, () => (l.redo ? tryck : STILLA), () => { const f = Math.max(-1, Math.min(1, (l.mal - l.a) * 4)); return { ...haller, x: -f * Math.cos(l.a), z: -f * Math.sin(l.a) }; }, () => { if (k.mun) sned = Math.min(sned, nosen(v, 1, ...l.d.mast)); return l.hittat >= n; });
    expect({ n, hittat: l.hittat, bett: (e.antalBett ?? 0) - bett }).toEqual({ n, hittat: n, bett: 1 });
  }
  // Han backar runt med nosen mot masten hela tiden, och Echo har inte skällt en enda gång.
  expect(sned).toBeGreaterThan(0.75);
  expect(e.antalFormaga).toBe(skall);
});

test('bandet över kratern: Kåda drar i öglan med munnen, och släpper han hänger det', async () => {
  const v = await borja('bron', 2), { bro } = R(v), k = v.hundar[1];
  stall(v, 0, bro.d.x, bro.d.z[0] + 4);
  stall(v, 1, ...bro.plats(false));
  for (let n = 0; n < 8 && bro.lage === 'tom'; n++) kor(v, 0.5, undefined, () => haller), v.steg([{ ...tryck, z: 0 }, haller]), kor(v, 0.8, undefined, () => haller);
  kor(v, 5, undefined, undefined, () => bro.lage === 'slak' && k.paMarken);
  kor(v, 0.8);
  expect(k.fast).toBe('');
  expect(bro.spand).toBeLessThan(0.3);
  kor(v, 1.2, undefined, () => haller);
  expect([k.fast, k.mun]).toEqual(['bron', true]);
  expect(nosen(v, 1, bro.d.x, bro.d.z[0])).toBeGreaterThan(0.97);
  expect(bro.spand).toBeGreaterThan(0.9);
  // Från sin plats når han öglan, och tre meter bort når han den inte.
  kor(v, 0.5);
  stall(v, 1, bro.d.x + 3.2, bro.d.z[1] - 2);
  kor(v, 0.3, undefined, () => haller);
  expect(k.fast).toBe('');
});

test('osten: båda biter i den', async () => {
  const v = await skapa(vidSkal(1, lostaFore(manen, 1))), r = R(v), { x, z, r: rad } = r.d.ost;
  v.auto[0] = v.auto[1] = false;
  stall(v, 0, x - rad - 0.6, z);
  stall(v, 1, x + rad + 0.8, z);
  kor(v, 0.3);
  const fore = v.hundar.map((h) => h.antalFormaga);
  for (let n = 0; n < 6 && !r.ost.klar; n++) v.steg([tryck, tryck]), kor(v, 0.7);
  expect(r.ost.klar).toBe(true);
  expect(v.hundar.map((h) => h.antalBett)).toEqual([INST.rymd.hyss.ost, INST.rymd.hyss.ost]);
  expect(v.hundar.map((h, i) => h.antalFormaga - fore[i])).toEqual([0, 0]);
});
