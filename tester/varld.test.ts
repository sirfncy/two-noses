import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { HUNDAR } from '../src/karaktarer';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { Varld } from '../src/regler/varld';

const skapa = () => Varld.skapa(HUNDAR);
const s = (d: Partial<Styrning>): Styrning => ({ ...STILLA, ...d });

test('båda hundarna springer 7 m/s och svarar inom 50 ms', async () => {
  const v = await skapa();
  const fran = v.hundar.map((h) => h.z);
  for (let i = 0; i < 3; i++) v.steg([s({ z: 1 }), s({ z: 1 })]);
  v.hundar.forEach((h, i) => expect(h.z - fran[i]).toBeGreaterThan(0.1));
  for (let i = 0; i < 7; i++) v.steg([s({ z: 1 }), s({ z: 1 })]);
  const z = v.hundar.map((h) => h.z);
  for (let i = 0; i < 30; i++) v.steg([s({ z: 1 }), s({ z: 1 })]);
  v.hundar.forEach((h, i) => expect(h.z - z[i]).toBeCloseTo(INST.rorelse.fart / 2, 1));
});

test('båda hoppar 3 m långt, men den lilla hunden inte lika högt', async () => {
  const v = await skapa();
  for (let i = 0; i < 10; i++) v.steg([s({ z: -1 }), s({ z: -1 })]);
  const start = v.hundar.map((h) => h.z);
  const topp = [0, 0], langd = [0, 0];
  v.steg([s({ z: -1, hopp: 1 }), s({ z: -1, hopp: 1 })]);
  for (let i = 0; i < 40; i++) {
    v.hundar.forEach((h, k) => {
      topp[k] = Math.max(topp[k], h.y);
      if (!h.paMarken) langd[k] = Math.abs(h.z - start[k]);
    });
    v.steg([s({ z: -1 }), s({ z: -1 })]);
  }
  topp.forEach((t, i) => expect(Math.abs(t - HUNDAR[i].hopphojd)).toBeLessThan(0.08));
  expect(HUNDAR[0].hopphojd).toBeLessThan(HUNDAR[1].hopphojd);
  langd.forEach((l) => expect(Math.abs(l - INST.rorelse.hopplangd)).toBeLessThan(0.25));
});

test('ett tryck strax före landning sparas, ett för tidigt gör det inte', async () => {
  for (const [stegFore, vantat] of [[5, 2], [15, 1]]) {
    const v = await skapa();
    const luft = Math.round(INST.rorelse.hopplangd / INST.rorelse.fart / INST.steg);
    for (let i = 0; i < 60; i++) v.steg([s({ hopp: i === 0 || i === luft - stegFore ? 1 : 0 }), STILLA]);
    expect(v.hundar[0].antalHopp).toBe(vantat);
  }
});

test('hundarna stannar vid kanten och går inte genom varandra', async () => {
  const v = await skapa();
  const minst = HUNDAR[0].kropp.radie + HUNDAR[1].kropp.radie - 0.02;
  for (let i = 0; i < 240; i++) {
    v.steg([s({ x: 1 }), STILLA]);
    const [a, b] = v.hundar;
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(minst);
  }
  for (let i = 0; i < 300; i++) v.steg([s({ x: -1 }), s({ z: 1 })]);
  expect(v.hundar[0].x).toBeGreaterThan(-INST.yta.bredd / 2);
  expect(v.hundar[1].z).toBeLessThan(INST.yta.djup / 2);
  expect(v.hundar[0].y).toBeLessThan(0.05);
});

test('samma tryck ger exakt samma resultat', async () => {
  const kor = async () => {
    const v = await skapa();
    for (let i = 0; i < 600; i++)
      v.steg([s({ x: Math.sin(i / 20), z: Math.cos(i / 33), hopp: i % 41 === 0 ? 1 : 0 }), s({ x: Math.cos(i / 17), z: Math.sin(i / 25), hopp: i % 29 === 0 ? 1 : 0, formaga: i % 50 === 0 ? 1 : 0 })]);
    return JSON.stringify(v.hundar);
  };
  expect(await kor()).toBe(await kor());
});

test('farten är jämn: inget steg tappas när hunden springer', async () => {
  const v = await skapa();
  for (let varv = 0; varv < 12; varv++) {
    const r = varv % 2 ? 1 : -1;
    for (let i = 0; i < 80; i++) {
      const fran = v.hundar.map((h) => h.z);
      v.steg([s({ z: r }), s({ z: r })]);
      if (i > 25 && i < 60) v.hundar.forEach((h, k) => expect(Math.abs(h.z - fran[k])).toBeGreaterThan(INST.rorelse.fart * INST.steg * 0.9));
      if (Math.abs(v.hundar[0].z) > 5 || Math.abs(v.hundar[1].z) > 5) break;
    }
    for (let i = 0; i < 20; i++) v.steg([STILLA, STILLA]);
  }
});

test('det går att hoppa om och om igen, även tryckt mot en vägg', async () => {
  for (const riktning of [{}, { z: -1 }, { x: 1 }, { x: 0.7, z: 0.7 }] as Partial<Styrning>[]) {
    const v = await skapa();
    for (let i = 0; i < 180; i++) v.steg([s(riktning), s(riktning)]);
    for (let i = 0; i < 5 * 45; i++) v.steg([s({ ...riktning, hopp: i % 45 === 0 ? 1 : 0 }), s({ ...riktning, hopp: i % 45 === 0 ? 1 : 0 })]);
    expect({ riktning, hopp: v.hundar.map((h) => h.antalHopp) }).toEqual({ riktning, hopp: [5, 5] });
  }
});
