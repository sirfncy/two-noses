import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore, SKAL, skalX } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { KAPITEL } from '../src/varldar';
import { mot, spelare, stall } from './spela';

const DT = INST.steg, HUND = [0, 1] as const;
/** Alla skålar utom den där kapitlet börjar. */
const skalarna = KAPITEL.flatMap((bana) => bana.skalar.map((s, n) => ({ bana, s, n, x: skalX(s) })).slice(1));
/** En hund styr och den andra står still. */
const steg = (v: Varld, i: 0 | 1, s: Styrning) => v.steg(i ? [STILLA, s] : [s, STILLA]);
const innan = (bana: (typeof KAPITEL)[number], n: number) => spelare(bana).skapa({ ...spelare(bana).vidSkal(n - 1), losta: lostaFore(bana, n) });

test('den som springer förbi en skål dricker inte, och då sparas inget', async () => {
  for (const { bana, s, n, x } of skalarna) for (const i of HUND) {
    const v = await innan(bana, n);
    stall(v, i ? 0 : 1, 0, s.z - 7, s.y);
    stall(v, i, 0, s.z + 1.6, s.y);
    let drack = 0, narmast = 9;
    for (let t = 0; t < 1 && v.hundar[i].z > s.z - 4; t += DT) {
      steg(v, i, mot(v, i, 0, s.z - 5));
      drack = Math.max(drack, v.hundar[i].dricker);
      narmast = Math.min(narmast, Math.hypot(v.hundar[i].x - x, v.hundar[i].z - s.z));
    }
    expect({ bana: bana.id, n, i, skal: v.skal, drack, nara: narmast < 3.2 }).toEqual({ bana: bana.id, n, i, skal: n - 1, drack: 0, nara: true });
  }
});

test('den som går ända fram dricker av sig själv, snabbt, och det räcker att en gör det', async () => {
  for (const { bana, s, n, x } of skalarna) for (const i of HUND) for (const sida of [-1.6, -0.6, 0.5, 1.5]) {
    // Minus är från stigen, plus är från kanten bakom skålen.
    const vinkel = sida * Math.sign(x), v = await innan(bana, n), h = v.hundar[i], r = SKAL.nere + v.typer[i].kropp.radie;
    stall(v, i ? 0 : 1, x > 0 ? -5 : 5, s.z - 1, s.y);
    stall(v, i, x + Math.sin(vinkel) * (r + 1), s.z + Math.cos(vinkel) * (r + 1), s.y);
    v.handelser.length = 0;
    let tid = 0;
    for (let t = 0; t < 2 && !(tid && !h.dricker); t += DT) {
      // Spelaren fortsätter att trycka framåt hela tiden.
      steg(v, i, mot(v, i, x, s.z));
      if (h.dricker) tid += DT;
    }
    const typer = v.handelser.map((q) => q.typ), rakt = Math.atan2(x - h.x, s.z - h.z) - h.vinkel, d = Math.hypot(h.x - x, h.z - s.z);
    expect({ i, n, vinkel, skal: v.skal, klunkar: typer.filter((q) => q === 'klunk').length, sparat: typer.filter((q) => q === 'skal').length }).toEqual({ i, n, vinkel, skal: n, klunkar: INST.skal.klunkar, sparat: 1 });
    expect(tid).toBeLessThanOrEqual(INST.skal.tid);
    expect(Math.abs(Math.atan2(Math.sin(rakt), Math.cos(rakt)))).toBeLessThan(0.15);
    expect(Math.abs(d - r)).toBeLessThan(0.2);
    // Sedan går det att springa vidare direkt.
    const fran = [h.x, h.z];
    for (let t = 0; t < 0.5; t += DT) steg(v, i, { ...STILLA, x: sida > 1 ? 0 : -Math.sign(x), z: sida > 1 ? -1 : 0 });
    expect(Math.hypot(h.x - fran[0], h.z - fran[1])).toBeGreaterThan(2);
  }
});

test('datorns hund kommer och dricker med spelaren, och springer inte tillbaka för att göra det igen', async () => {
  for (const { bana, s, n, x } of skalarna) for (const i of HUND) {
    const v = await innan(bana, n), ai = new Kompis(), jag = i ? 0 : 1;
    v.ensam = jag;
    stall(v, i, -0.6, s.z + 1.4, s.y);
    stall(v, jag, 0.6, s.z + 1, s.y);
    let ganger = 0, forr = 0, forst = 99;
    for (let t = 0; t < 9; t += DT) {
      // Spelaren går fram och dricker, står kvar en stund och går sedan till andra sidan av stigen.
      const s0 = t < 3 ? mot(v, jag, x, s.z) : mot(v, jag, x > 0 ? -3 : 3, s.z - 1.5), s1 = ai.las(v, i);
      v.steg(i ? [s0, s1] : [s1, s0]);
      if (v.hundar[i].dricker && !forr) (ganger++, (forst = Math.min(forst, t)));
      forr = v.hundar[i].dricker;
    }
    expect({ bana: bana.id, n, i, ganger, snart: forst < 3 }).toEqual({ bana: bana.id, n, i, ganger: 1, snart: true });
  }
});

test('står spelaren kvar vid en skål går datorns hund dit först', async () => {
  const { bana, s, n } = skalarna[0], v = await innan(bana, n), ai = new Kompis();
  stall(v, 1, 0, s.z + 0.5);
  stall(v, 0, -1, s.z + 1.2);
  for (let t = 0; t < 5 && v.skal < n; t += DT) v.steg([ai.las(v, 0), STILLA]);
  expect(v.skal).toBe(n);
});

test('dricker en hund innan vännen har kommit över börjar ändå båda vid skålen nästa gång', async () => {
  const bana = KAPITEL[0], n = 3, s = bana.skalar[n], v = await spelare(bana).skapa(spelare(bana).vidSkal(2, lostaFore(bana, 2)));
  stall(v, 0, skalX(s), s.z + 2.6);
  stall(v, 1, -2.4, -75);
  for (let t = 0; t < 1.5; t += DT) steg(v, 0, mot(v, 0, skalX(s), s.z));
  const sparat = v.sparning(), nytt = await spelare(bana).skapa(sparat);
  expect({ skal: sparat.skal, losta: new Set(sparat.losta) }).toEqual({ skal: n, losta: new Set(lostaFore(bana, n)) });
  expect(nytt.moment()!.z).toBeLessThan(s.z);
  nytt.hundar.forEach((h) => expect(Math.hypot(h.x - skalX(s), h.z - s.z)).toBeLessThan(2));
});

test('där kapitlet eller sparningen börjar dricker ingen förrän den har varit därifrån', async () => {
  for (const n of [0, 1]) {
    const bana = KAPITEL[0], s = bana.skalar[n], v = await spelare(bana).skapa(spelare(bana).vidSkal(n, lostaFore(bana, n)));
    let drack = 0;
    v.ensam = 0;
    for (let t = 0; t < 2; t += DT) (v.steg([STILLA, STILLA]), (drack = Math.max(drack, ...v.hundar.map((h) => h.dricker))));
    expect(drack).toBe(0);
    stall(v, 1, 0, s.z + 4);
    for (let t = 0; t < 1.5; t += DT) steg(v, 0, mot(v, 0, -5, s.z));
    for (let t = 0; t < 2.5; t += DT) (steg(v, 0, mot(v, 0, skalX(s), s.z)), (drack = Math.max(drack, v.hundar[0].dricker)));
    expect({ n, drack: drack > 0.4, skal: v.skal }).toEqual({ n, drack: true, skal: n });
  }
});
