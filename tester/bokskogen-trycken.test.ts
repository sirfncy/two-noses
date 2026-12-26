import { expect, test } from 'vitest';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { iSkogen } from '../src/regler/skogen';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { bokskogen } from '../src/varldar/bokskogen';
import { LAB } from '../src/varldar/labyrinten';
import { spelare, stall } from './spela';

/** De som trycker om och om igen, släpper för tidigt, hoppar hela tiden eller ställer lyktan där det inte var tänkt. Alla ska ändå komma vidare. */
const { skapa, vidSkal } = spelare(bokskogen), LITEN = 0, STOR = 1, vid = (skal: number) => skapa(vidSkal(skal, [...lostaFore(bokskogen, skal)]));
/** Två hundar spelar fram till momentet, och där blir den ena slarvig. Svaret är sekunderna genom momentet, eller null när det tar mer än en minut. */
async function genom(id: string, skal: number, vem: 0 | 1, slarv: (s: Styrning, n: number) => Partial<Styrning>) {
  const v = await vid(skal), k = [new Kompis(true), new Kompis(true)];
  let fran = -1;
  for (let n = 0; n < 60 * 200; n++) {
    v.auto[0] = v.auto[1] = true;
    const s = ([0, 1] as const).map((i) => k[i].las(v, i)), nu = v.moment()?.id === id;
    if (nu && fran < 0) fran = n;
    if (fran >= 0 && !nu) return (n - fran) / 60;
    if (fran >= 0 && n - fran > 60 * 60) return null;
    if (nu) s[vem] = { ...s[vem], ...slarv(s[vem], n) };
    v.steg([s[0], s[1]]);
  }
  return null;
}
/** Släpper knappen nästan hälften av tiden. */
const slappar = (paus: number, hel: number) => (s: Styrning, n: number) => ({ hallerFormaga: s.hallerFormaga && n % hel >= paus });

test('den stora kommer över klyftan fast hon tappar taget om det smala trädet gång på gång', async () => {
  expect(await genom('stam1', 1, STOR, slappar(45, 100))).not.toBeNull();
  expect(await genom('stam1', 1, STOR, slappar(150, 300))).not.toBeNull();
});

test('den som trycker om och om igen i stället för att hålla inne håller ändå porten öppen', async () => {
  expect(await genom('irrgangen', 1, STOR, (_s, n) => ({ formaga: n % 13 ? 0 : 1, hallerFormaga: n % 13 < 6 }))).not.toBeNull();
  // Den som bara släpper en gång släpper direkt.
  const v = await vid(4), { ljuset } = iSkogen(v), q = ljuset.lyktor[1];
  ljuset.ta(q, STOR);
  for (let n = 0; n < 30; n++) v.steg([STILLA, { ...STILLA, hallerFormaga: true }]);
  expect(q.lage).toBe('bars');
  v.steg([STILLA, STILLA]);
  expect(q.lage).not.toBe('bars');
});

test('den som hoppar medan hon håller i stammen sitter kvar, och utan knappen kommer hon ner', async () => {
  const v = await vid(1), q = iSkogen(v).stam('stam1'), [x, z] = q.s.fot, hall = { ...STILLA, hallerFormaga: true };
  stall(v, STOR, x, z + 0.4);
  v.steg([STILLA, { ...hall, formaga: 1 }]);
  for (let n = 0; n < 60; n++) v.steg([STILLA, hall]);
  expect(q.fas).toBe('sitter');
  for (let n = 0; n < 60; n++) v.steg([STILLA, { ...hall, hopp: n % 20 ? 0 : 1 }]);
  expect(q.fas).toBe('sitter');
  for (let n = 0; n < 60; n++) v.steg([STILLA, STILLA]);
  v.steg([STILLA, { ...STILLA, hopp: 1 }]);
  expect(q.fas).toBe('ner');
});

test('den som hoppar mot stammen med knappen nere tar tag i den i luften', async () => {
  const v = await vid(1), q = iSkogen(v).stam('stam1'), [x, z] = q.s.fot;
  stall(v, STOR, x, z + 0.5);
  v.steg([STILLA, { ...STILLA, hopp: 1 }]);
  for (let n = 0; n < 12; n++) v.steg([STILLA, STILLA]);
  expect(v.hundar[STOR].paMarken).toBe(false);
  expect(q.fas).toBe('');
  v.steg([STILLA, { ...STILLA, hallerFormaga: true }]);
  expect(q.fas).toBe('upp');
});

/** Spelar med båda hundarna tills villkoret är uppfyllt. */
function tills(v: Varld, villkor: () => boolean, sek: number, andra?: (s: Styrning[], n: number) => void) {
  const k = [new Kompis(true), new Kompis(true)];
  for (let n = 0; n < 60 * sek; n++) {
    if (villkor()) return true;
    v.auto[0] = v.auto[1] = true;
    const s = ([0, 1] as const).map((i) => ({ ...k[i].las(v, i) }));
    andra?.(s, n);
    v.steg([s[0], s[1]]);
  }
  return false;
}

test('lyktan som ställs i häcken innan vägarna delar sig hämtas, så att ingen väntar för alltid', async () => {
  const v = await vid(4), { lab, ljuset } = iSkogen(v), q = ljuset.lyktor[1];
  expect(tills(v, () => v.moment()?.id === 'skilda', 60)).toBe(true);
  for (const dz of [-0.45, -0.25, 0, 0.3]) {
    if (lab.delat) break;
    LAB.gangar.marken.forEach(([x, z], i) => stall(v, i as 0 | 1, x, z));
    Object.assign(q, { lage: 'star', krok: -1, tid: 1, x: 1, y: 0.46, z: LAB.gangar.fran + dz, star: [1, 0.46, LAB.gangar.fran + dz] });
    expect(tills(v, () => q.lage === 'bars', 6), `lyktan ${dz} m från häcken`).toBe(true);
  }
  expect(tills(v, () => lab.delat, 12)).toBe(true);
});

test('den som hoppar på sitt märke räknas också, så att skivan vrider sig', async () => {
  const v = await vid(4), { lab } = iSkogen(v);
  expect(tills(v, () => v.moment()?.id === 'skivan', 60)).toBe(true);
  expect(tills(v, () => lab.skiva.varv > 0, 25, (s, n) => (s[LITEN].hopp = n % 40 ? 0 : 1))).toBe(true);
});

test('den som trycker om och om igen får ändå upp lyktan på kroken, och den blir kvar där', async () => {
  expect(await genom('skilda', 4, STOR, (_s, n) => ({ formaga: n % 13 ? 0 : 1, hallerFormaga: n % 13 < 6 }))).not.toBeNull();
  expect(await genom('kronan', 4, STOR, (_s, n) => ({ formaga: n % 13 ? 0 : 1, hallerFormaga: n % 13 < 6 }))).not.toBeNull();
});

test('tar datorn över den stora medan hon bär lyktan över bron ställer hon ner den och går vidare', async () => {
  const v = await vid(2), { ljuset, natt } = iSkogen(v), q = ljuset.lyktor[0];
  expect(tills(v, () => natt.klar && natt.utrullad >= 1, 90)).toBe(true);
  expect(v.moment()?.id).toBe('morkret');
  for (let n = 0; n < 60 * 4; n++) v.steg([STILLA, STILLA]);
  // Spelaren tar med sig lyktan ut på bron, och sedan slutar den att spela.
  const h = v.hundar[STOR];
  stall(v, STOR, q.x + 0.3, q.z + 0.9);
  for (let n = 0; n < 60 * 6 && h.z > natt.d.till - 1; n++) v.steg([STILLA, { ...STILLA, formaga: 1, hallerFormaga: true, ...(q.lage === 'bars' ? { x: Math.max(-1, Math.min(1, (natt.d.bro[0].x - h.x) * 2)), z: -1 } : {}) }]);
  expect(q.lage).toBe('bars');
  expect(tills(v, () => v.moment()?.id !== 'morkret', 20)).toBe(true);
});

test('släpper den stora lyktan uppe på en av jätteträdets rötter hamnar den på marken, där det går att ta den igen', async () => {
  const v = await vid(4), { ljuset } = iSkogen(v), q = ljuset.lyktor[1];
  for (const [x, z] of [[-7, -490], [-5, -493.5], [7, -489.5], [2.5, -495.5]]) {
    stall(v, LITEN, -9, -468);
    stall(v, STOR, x, z, 2.4);
    // Precis så länge att den hinner landa. Sedan blir den mörkrädd och går därifrån.
    for (let n = 0; n < 40 && !(n > 5 && v.hundar[STOR].paMarken); n++) v.steg([STILLA, STILLA]);
    expect(v.hundar[STOR].y).toBeGreaterThan(1);
    Object.assign(q, { lage: 'bars', krok: -1, tid: 1, tand: 1, vack: true });
    v.steg([STILLA, STILLA]);
    expect(q.lage).toBe('star');
    expect(q.star[1], `lyktan vid ${x}, ${z}`).toBeLessThan(0.8);
  }
});
