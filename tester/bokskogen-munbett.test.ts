import { expect, test } from 'vitest';
import { lostaFore } from '../src/regler/bana';
import { iSkogen } from '../src/regler/skogen';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { bokskogen, SKOGEN } from '../src/varldar/bokskogen';
import { IRRGANG } from '../src/varldar/irrgangen';
import { mot, spelare, stall } from './spela';

/** Allt hålls inte med svansen, och allt löses inte med ett skall: rep och lianer tas med munnen, och det som ska loss biter den lilla i. */
const { skapa, vidSkal } = spelare(bokskogen), [LITEN, STOR] = [0, 1] as const, { boj: BOJ, rot: ROT, fall: FALL } = SKOGEN;
const borja = async (...lost: string[]) => { const v = await skapa(vidSkal(1, [...lostaFore(bokskogen, 1), ...lost])); v.auto[0] = v.auto[1] = false; return { v, s: iSkogen(v) }; };
/** Trycker på knappen, håller den kvar en stund och samlar det som händer. */
const tryck = (v: Varld, i: 0 | 1, sek: number) => {
  const hande: string[] = [], s = (formaga: number): [Styrning, Styrning] => { const q = { ...STILLA, formaga, hallerFormaga: true }; return i ? [STILLA, q] : [q, STILLA]; };
  for (let n = 0; n < sek * 60; n++) { v.steg(s(n ? 0 : 1)); hande.push(...v.handelser.splice(0).map((h) => h.typ)); }
  return hande;
};
/** Hur väl nosen pekar mot platsen: 1 är rakt på och -1 är rumpan till. */
const nosen = (v: Varld, i: 0 | 1, [x, z]: readonly [number, number]) => { const h = v.hundar[i], l = Math.hypot(x - h.x, z - h.z); return (Math.sin(h.vinkel) * (x - h.x) + Math.cos(h.vinkel) * (z - h.z)) / l; };

test('den stora tar repet vid vattenfallet och lianen i rotlabyrinten i munnen', async () => {
  const { v, s } = await borja();
  stall(v, STOR, FALL.rep.x + 0.3, FALL.rep.z);
  stall(v, LITEN, 0, -96);
  tryck(v, STOR, 2);
  expect([v.hundar[STOR].fast, v.hundar[STOR].mun, s.fall.forsar]).toEqual([FALL.rep.id, true, false]);
  expect(nosen(v, STOR, FALL.rep.mun)).toBeGreaterThan(0.97);

  const { v: w, s: q } = await borja('stam1');
  q.irr.port.forsta.satt();
  stall(w, LITEN, -5, -143.6);
  stall(w, STOR, ...IRRGANG.grepp.sta);
  tryck(w, STOR, 1.5);
  expect([w.hundar[STOR].fast, w.hundar[STOR].mun, q.irr.port.halls.oppen]).toEqual([IRRGANG.grepp.id, true, 1]);
  expect(nosen(w, STOR, IRRGANG.grepp.mun)).toBeGreaterThan(0.97);
});
test('den stora går rakt fram till repets ände från alla håll, utan att hoppa, och tar det på marken', async () => {
  for (const [rep, sta, gjort] of [[FALL.rep, [FALL.rep.x + 0.3, FALL.rep.z], []], [IRRGANG.grepp, IRRGANG.grepp.sta, ['stam1']]] as const) {
    let fram = 0;
    for (let k = 0; k < 8; k++) {
      const { v, s } = await borja(...gjort), a = (k * Math.PI) / 4, x = sta[0] + Math.sin(a) * 1.8, z = sta[1] + Math.cos(a) * 1.8;
      s.irr.port.forsta.satt();
      stall(v, LITEN, sta[0] - 3, sta[1] + 3);
      stall(v, STOR, x, z);
      v.steg([STILLA, STILLA]);
      // Startar den i en vägg räknas inte det hållet.
      if (Math.hypot(v.hundar[STOR].x - x, v.hundar[STOR].z - z) > 0.1 || !v.omvag(STOR, { x: sta[0], z: sta[1] })) continue;
      fram++;
      for (let n = 0; n < 70; n++) v.steg([STILLA, mot(v, STOR, sta[0], sta[1])]);
      // Inget osynligt står i vägen vid änden.
      expect(Math.hypot(v.hundar[STOR].x - sta[0], v.hundar[STOR].z - sta[1]), `${rep.id} från håll ${k}`).toBeLessThan(0.35);
      tryck(v, STOR, 0.5);
      expect({ rep: rep.id, k, fast: v.hundar[STOR].fast, hojd: Math.round(v.hundar[STOR].y * 10) }).toEqual({ rep: rep.id, k, fast: rep.id, hojd: 0 });
    }
    expect(fram).toBeGreaterThan(2);
  }
});
test('rötterna vid det böjda trädet vaknar av ett bett i spetsen, inte av ett skall', async () => {
  const { v, s } = await borja();
  Object.assign(s.boj, { landat: true });
  stall(v, STOR, 0, -112);
  // En bit bort skäller den som vanligt, och ingenting händer.
  stall(v, LITEN, BOJ.tipp[0] - 2.6, BOJ.tipp[1] + 0.3);
  expect(tryck(v, LITEN, 0.1)).toEqual(expect.arrayContaining(['skall']));
  expect(s.boj.vakna).toBe(0);
  stall(v, LITEN, BOJ.tipp[0] - 0.8, BOJ.tipp[1] + 0.2);
  const hande = tryck(v, LITEN, 0.1);
  expect(hande).toEqual(expect.arrayContaining(['bett', 'skog:rotter']));
  expect(hande).not.toContain('skall');
  expect(nosen(v, LITEN, BOJ.tipp)).toBeGreaterThan(0.97);
});
test('knutarna på stocken bits upp när lianen är slak, och bladen över roten vill fortfarande ha ett skall', async () => {
  const { v, s: { rot } } = await borja('stam1');
  stall(v, LITEN, ...ROT.lianer[0].under!);
  stall(v, STOR, ...ROT.stam.ned);
  // Den stora är inte förbi det sista bladet än. Då skäller den lilla på samma plats.
  rot.kvar.fill(Infinity), rot.vikt.fill(1);
  rot.gang.stall(STOR, ROT.hinder.at(-1)!.s - 0.8);
  v.steg([STILLA, STILLA]);
  expect(tryck(v, LITEN, 0.1)).toContain('skall');
  // Där ute hugger den i änden som dinglar. Är lianen spänd biter den i luften.
  rot.gang.stall(STOR, rot.fasten[0]);
  for (let n = 0; n < 50; n++) v.steg([STILLA, STILLA]);
  const tidigt = tryck(v, LITEN, 1);
  expect([tidigt.includes('bett'), tidigt.includes('skog:sovknut'), rot.loss[0]]).toEqual([true, true, false]);
  v.steg([STILLA, { ...STILLA, hopp: 1 }]);
  for (let n = 0; n < 60 && rot.slak <= 0; n++) v.steg([STILLA, STILLA]);
  const ratt = tryck(v, LITEN, 0.1);
  expect([ratt.includes('bett'), ratt.includes('skall'), rot.loss[0]]).toEqual([true, false, true]);
});
test('det som ska bitas i hänger så nära märket att den lilla når det', () => {
  for (const { under, bit } of ROT.lianer) if (under && bit) expect(Math.hypot(under[0] - bit[0], under[1] - bit[1])).toBeLessThan(0.95);
});
