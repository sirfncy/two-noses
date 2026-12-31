import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { KABIN } from '../src/regler/oken/tidsmaskin';
import { iOknen } from '../src/regler/oknen';
import { STILLA } from '../src/regler/styrning';
import { OKEN, oken, PYRAMID } from '../src/varldar/oknen';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(oken), T = 1 / INST.steg, { x, z, fram } = OKEN.maskin;
const uppe = () => skapa(vidSkal(6, ['solporten', 'grottan', 'kamelryggar', 'ormen', 'solsalen', 'timglaset', 'mattan']));

test('när de ylar kommer tidsmaskinen upp, och hundarna står framför dörren när den öppnas', async () => {
  const v = await uppe(), o = iOknen(v), ai = [new Kompis(true), new Kompis(true)], hande: string[] = [], bubblor: string[] = [];
  let klar = 0;
  for (let n = 0; n < 60 * T && (!v.klar || klar < 9 * T); n++) {
    v.steg([ai[0].las(v, 0), ai[1].las(v, 1)].map((s) => (v.klar ? STILLA : s)) as [typeof STILLA, typeof STILLA]);
    if (v.klar) klar++;
    for (const h of v.handelser.splice(0)) if (h.typ.startsWith('oken:')) hande.push(h.typ);
    if (v.hundar.some((h) => h.bubbla)) bubblor.push(v.moment()?.id ?? 'klart');
  }
  expect(v.klar).toBe(true);
  expect(bubblor).toEqual([]);
  // Strålen, tolv timmar, skalvet, kabinen och till sist dörren.
  expect(hande.filter((t) => /strale|timtand|skalv|kabin/.test(t))).toEqual(['oken:strale', ...Array.from({ length: KABIN.timmar }, () => 'oken:timtand'), 'oken:skalv', 'oken:kabinen', 'oken:kabinuppe', 'oken:kabindorr']);
  expect(o.maskin.upp).toBe(1);
  v.hundar.forEach((h, i) => {
    const [px, py, pz] = fram[v.typer[i].formaga === 'skall' ? 0 : 1];
    expect(Math.hypot(h.x - px, h.z - pz), v.typer[i].formaga).toBeLessThan(0.4);
    expect(h.y).toBeCloseTo(py, 0);
  });
  // Skylten kommer först när dörren har öppnats.
  expect(INST.oken.maskin.dorr).toBeLessThan(7.4);
});

test('kabinen går inte att gå igenom, och den som står i vägen hamnar aldrig i den', async () => {
  for (const [ax, az, bx, bz] of [[0.2, -528.2, -1.4, -531.6], [2.4, -530.4, -2.4, -530.4], [0, -533, 9, -520]]) {
    const v = await uppe();
    stall(v, 0, ax, az, PYRAMID.tak), stall(v, 1, bx, bz, PYRAMID.tak);
    v.sakHittad = v.klar = true;
    for (let n = 0; n < 12 * T; n++) {
      // När den är uppe springer båda rakt mot den.
      v.steg([0, 1].map((i) => (n > 6 * T ? mot(v, i as 0 | 1, x, z, true) : STILLA)) as [typeof STILLA, typeof STILLA]);
      if (iOknen(v).maskin.upp > 0.05) for (const h of v.hundar) expect(Math.hypot(h.x - x, h.z - z)).toBeGreaterThan(KABIN.r);
    }
    expect(v.hundar.every((h) => h.y < PYRAMID.tak + 2.5 && !h.bubbla)).toBe(true);
  }
});

test('taket går att gå på överallt, med bladen stängda över schaktet', async () => {
  const v = await uppe();
  for (const [px, pz] of [[0, -523.6], [2.6, -522.2], [-2.8, -524.8], [12.6, -512], [-12.6, -533.6], [9, -533.8]]) {
    stall(v, 0, px, pz, PYRAMID.tak + 0.4);
    for (let n = 0; n < 40; n++) v.steg([STILLA, STILLA]);
    expect(v.hundar[0].y, `${px}, ${pz}`).toBeCloseTo(PYRAMID.tak, 1);
  }
});
