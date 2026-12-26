import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { tradgarden } from '../src/varldar/tradgarden';
import { medKompis, mot, spelare, stall } from './spela';

/** Jättesnigeln i Trädgården: den sitter i öppningen i häcken, och skalet blir trappsteget upp på muren. */
const { skapa, vidSkal, spela } = spelare(tradgarden), S = INST.snigel;
const mur = tradgarden.block.find((b) => b.form === 'stenmur')!, slant = tradgarden.block.find((b) => b.form === 'slant')!;
const nytt = async (losta = ['droppe']) => {
  const v = await skapa(vidSkal(2, losta)), liten = v.med('skall') as 0 | 1, stor = v.med('klibb') as 0 | 1, q = v.tung('snigel'), hande: string[] = [];
  v.auto[0] = v.auto[1] = false;
  const steg = (sek: number, o: { liten?: Styrning; stor?: Styrning } = {}) => {
    for (let n = 0; n < sek * 60; n++) {
      const s = [STILLA, STILLA] as [Styrning, Styrning];
      s[liten] = n && o.liten?.formaga ? { ...o.liten, formaga: 0 } : o.liten ?? STILLA;
      s[stor] = o.stor ?? STILLA;
      v.steg(s);
      for (const h of v.handelser.splice(0)) hande.push(h.typ);
    }
  };
  return { v, liten, stor, q, s: q.snigel!, hande, steg };
};
const SKALL: Styrning = { ...STILLA, formaga: 1 }, FRAM: Styrning = { ...STILLA, z: -1 };

test('så länge snigeln är ute håller den sig fast', async () => {
  const { v, q, s, hande, steg, liten, stor } = await nytt();
  stall(v, stor, 0, q.z + q.t.r + 0.6);
  stall(v, liten, 6, -54);
  steg(2.5, { stor: FRAM });
  expect([q.x, q.z, s.inne, hande.includes('snigelhaller'), hande.includes('rullar')]).toEqual([q.t.x, q.t.z, 0, true, false]);
  // Den som inte orkar rubbar den aldrig, och ingen kommer förbi.
  stall(v, liten, 0, q.z + q.t.r + 0.5);
  steg(2, { liten: FRAM });
  expect([q.z, v.hundar[liten].z > q.t.z]).toEqual([q.t.z, true]);
  // Huvudet är också en kropp.
  const [hx, hz] = [q.x + q.t.snigel!.huvud[0], q.z + q.t.snigel!.huvud[1]];
  stall(v, liten, hx, hz + 2);
  steg(1.5, { liten: FRAM });
  expect(Math.hypot(v.hundar[liten].x - hx, v.hundar[liten].z - hz)).toBeGreaterThan(0.8);
});

test('ett skall och den kryper in. Får den vara i fred tittar den ut igen', async () => {
  const { v, q, s, hande, steg, liten, stor } = await nytt();
  stall(v, liten, 1, q.z + 4);
  stall(v, stor, -5, -54);
  steg(S.in + 0.1, { liten: SKALL });
  expect([s.inne, s.redo, hande.includes('snigelin'), hande.includes('skalduns')]).toEqual([1, true, true, true]);
  // Någon är nära: då stannar den där inne hur länge som helst.
  stall(v, liten, 1.6, q.z + 2.2);
  steg(S.inne + 3);
  expect([s.redo, hande.includes('snigelut')]).toEqual([true, false]);
  stall(v, liten, 6, -53);
  steg(S.inne - 0.5);
  expect(s.redo).toBe(true);
  steg(0.5 + S.ut + 0.2);
  expect([s.inne, hande.includes('snigelut')]).toEqual([0, true]);
  // Nu sitter den fast igen, och ett nytt skall fungerar precis som det första.
  stall(v, stor, 0, q.z + q.t.r + 0.6);
  steg(1, { stor: FRAM });
  expect(q.z).toBe(q.t.z);
  stall(v, liten, 3, q.z + 4);
  steg(S.in + 1.2, { liten: SKALL, stor: FRAM });
  expect(q.z).toBeLessThan(q.t.z - 0.8);
});

test('på sin plats sjunker skalet och blir ett trappsteg upp på muren', async () => {
  const { v, q, s, hande, steg, liten, stor } = await nytt();
  stall(v, liten, 3, q.z + 4);
  stall(v, stor, 0, q.z + q.t.r + 0.6);
  steg(S.in, { liten: SKALL });
  steg(5, { stor: FRAM });
  const [x, z] = q.t.plats!;
  expect([q.x, q.z, s.sjunk, q.klar, hande.includes('paplats'), hande.includes('skalnere')]).toEqual([x, z, 1, true, true, true]);
  // Det är lagom högt för båda, och därifrån är det ett hopp till upp på muren.
  for (const i of [liten, stor]) {
    const hopp = v.typer[i].hopphojd, topp = q.t.snigel!.topp;
    expect(topp).toBeLessThan(hopp - 0.1);
    expect(mur.topp - topp).toBeLessThan(hopp - 0.1);
    expect(mur.topp).toBeGreaterThan(hopp + 0.4);
    stall(v, i ? 0 : 1, -9, -66);
    stall(v, i, x, z + 2.6);
    v.auto[i] = true;
    for (let n = 0; n < 60 * 5 && v.hundar[i].z > slant.z - slant.d / 2 - 1; n++) { const st = [STILLA, STILLA]; st[i] = mot(v, i, x, slant.z - slant.d / 2 - 2); v.steg([st[0], st[1]]); }
    expect({ i, z: v.hundar[i].z < slant.z - slant.d / 2, y: Math.abs(v.hundar[i].y) < 0.1 }).toEqual({ i, z: true, y: true });
    v.auto[i] = false;
  }
  // Snigeln flyttar aldrig mer på sig, hur mycket man än skäller eller puttar.
  stall(v, stor, x, z + 2.2);
  stall(v, liten, 3, z + 3);
  steg(2, { liten: SKALL, stor: FRAM });
  expect([q.x, q.z, s.sjunk]).toEqual([x, z, 1]);
});

test('utan skalet kommer ingen över muren', async () => {
  const { v, liten, stor } = await nytt();
  for (const i of [liten, stor]) for (const x of [-11.5, -7, -3, 0, 3, 7, 11.5]) {
    stall(v, i, x, mur.z + 3);
    stall(v, i ? 0 : 1, x > 0 ? -5 : 5, -66);
    let hopp = 0;
    for (let n = 0; n < 200; n++) { const st = [STILLA, STILLA]; st[i] = { ...FRAM, hopp: (hopp += +(n % 45 === 20)) }; v.steg([st[0], st[1]]); }
    expect({ i, x, fram: v.hundar[i].z > mur.z + mur.d / 2 }).toEqual({ i, x, fram: true });
  }
});

test('slänten bakom muren går att springa både ner och upp för', async () => {
  const topp = slant.z + slant.d / 2, fot = slant.z - slant.d / 2, hojd = (z: number) => slant.topp * Math.max(0, Math.min(1, (z - fot) / (topp - fot)));
  for (const [z0, dz] of [[mur.z, -1], [fot - 1.6, 1]] as const) for (const i of [0, 1] as const) {
    const { v } = await nytt(['droppe', 'snigel']);
    stall(v, i, 3 + i, z0, hojd(z0));
    stall(v, i ? 0 : 1, -9, -76.6);
    let storst = 0;
    for (let n = 0; n < 60; n++) { const st = [STILLA, STILLA]; st[i] = { ...STILLA, z: dz }; v.steg([st[0], st[1]]); storst = Math.max(storst, Math.abs(v.hundar[i].y - hojd(Math.min(topp, v.hundar[i].z)))); }
    expect({ dz, i, jamnt: storst < 0.15, kom: dz < 0 ? v.hundar[i].z < fot - 1 : v.hundar[i].z > topp }).toEqual({ dz, i, jamnt: true, kom: true });
  }
});

test('två datorer klarar snigeln snabbt, och en hund ensam klarar den aldrig', async () => {
  const forbi = (v: Varld) => v.hundar.every((h) => h.z < slant.z - slant.d / 2);
  const r = await spela({ sparat: vidSkal(2, ['droppe']), sekunder: 25, till: forbi });
  expect({ klar: forbi(r.v), snabbt: r.tid < 12 }).toEqual({ klar: true, snabbt: true });
  for (const bara of [0, 1] as const) {
    const q = await spela({ bara, sparat: vidSkal(2, ['droppe']), sekunder: 40 });
    expect({ bara, kvar: q.v.hundar[bara].z > mur.z }).toEqual({ bara, kvar: true });
  }
});

test('datorns hund gör sin del, vilken hund spelaren än har', async () => {
  for (const dator of [0, 1] as const) {
    const { v, langst } = await medKompis(tradgarden, dator, 90);
    expect({ dator, forbi: v.tung('snigel').klar && v.hundar.every((h) => h.z < mur.z) }).toEqual({ dator, forbi: true });
    // Ingen står och väntar länge.
    expect(langst.snigeln).toBeLessThan(16);
  }
});
test('datorns Echo som redan är över bäcken väntar lugnt på den som har stannat vid muren', async () => {
  const v = await skapa(vidSkal(2, [...lostaFore(tradgarden, 2), 'snigel'])), ai = new Kompis(), jag = new Kompis(true), [e, k] = v.hundar;
  v.ensam = 1;
  stall(v, 0, 1.4, -88.2);
  stall(v, 1, 0.3, -66.1);
  let bad = 0, trampade = 0;
  for (let n = 0; n < 10 * 60; n++) {
    const s = ai.las(v, 0), fore = [e.x, e.z];
    v.steg([s, STILLA]);
    if (s.hamtas || e.bubbla) bad++;
    if (Math.hypot(s.x, s.z) > 0.3 && Math.hypot(e.x - fore[0], e.z - fore[1]) < 0.01) trampade++;
  }
  expect({ bad, trampade: trampade > 60 }).toEqual({ bad: 0, trampade: false });
  // Och när vännen kommer efter fortsätter de.
  for (let n = 0; n < 60 * 60 && v.moment()?.id === 'snigeln'; n++) v.steg([ai.las(v, 0), jag.las(v, 1)]);
  expect([v.moment()?.id, k.z < -72]).toEqual(['artskidan', true]);
});
