import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { iSkogen } from '../src/regler/skogen';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { bokskogen as bana, SKOGEN } from '../src/varldar/bokskogen';
import { mot, spelare, stall } from './spela';

/** Svamplyften i Dimgläntan: den stora ställer sig på en svamp, och den lilla väcker den med sitt skall. */
const { skapa, vidSkal } = spelare(bana), SEK = 1 / INST.steg, NR = SKOGEN.stigar.findIndex((q) => q.id === 'lyften'), { hattar, klocka } = SKOGEN.stigar[NR];
const LOSTA = ['lianen', 'stigen', 'leden', 'stam1', 'stam2'], BENEN = hattar.map((h) => bana.godis.findIndex((g) => g.x === h.x && g.z === h.z)), moment = bana.moment.find((m) => m.id === 'benlyften')!, tagna = (v: { godis: Set<number> }) => BENEN.every((n) => v.godis.has(n));

test('tillsammans tar de alla tre benen, vem som än spelar', async () => {
  expect(BENEN.sort((a, b) => a - b)).toEqual([43, 44, 59]);
  const v = await skapa(vidSkal(2, LOSTA)), k = [new Kompis(true), new Kompis(true)];
  stall(v, 0, klocka![0] - 1.8, klocka![1] + 1), stall(v, 1, -4, -188);
  let n = 0;
  for (; n < 40 * SEK && !tagna(v); n++) {
    // Var och en går dit momentet säger, som en spelare gör.
    v.steg(k.map((_, i): Styrning => {
      const m = (i ? moment.klibb! : moment.skall!)(v, i as 0 | 1);
      if (!m) return STILLA;
      const d = Math.hypot(m.x - v.hundar[i].x, m.z - v.hundar[i].z);
      return { ...(d > (m.nara ?? 0.3) ? mot(v, i as 0 | 1, m.x, m.z) : STILLA), formaga: d <= (m.nara ?? 0.3) && 'gor' in m && m.gor === 'skall' && n % 40 === 0 ? 1 : 0 };
    }) as [Styrning, Styrning]);
  }
  expect({ klar: tagna(v), fort: n / SEK < 30 }).toEqual({ klar: true, fort: true });
});

test('datorns hund gör sin del när spelaren gör sin', async () => {
  for (const jag of [0, 1] as const) {
    const v = await skapa(vidSkal(2, LOSTA)), k = new Kompis(), dator = (1 - jag) as 0 | 1;
    v.ensam = jag;
    v.auto[jag] = false;
    stall(v, 0, klocka![0] - 1.8, klocka![1] + 1), stall(v, 1, -4, -188);
    let n = 0;
    for (; n < 60 * SEK && !tagna(v); n++) {
      const m = (jag ? moment.klibb! : moment.skall!)(v, jag) ?? { x: v.hundar[jag].x, z: v.hundar[jag].z }, d = Math.hypot(m.x - v.hundar[jag].x, m.z - v.hundar[jag].z), framme = d <= (m.nara ?? 0.3);
      const s: Styrning = { ...(framme ? STILLA : mot(v, jag, m.x, m.z)), formaga: framme && 'gor' in m && m.gor === 'skall' && n % 40 === 0 ? 1 : 0 }, q = k.las(v, dator);
      v.steg(jag ? [q, s] : [s, q]);
    }
    expect({ jag, klar: tagna(v) }).toEqual({ jag, klar: true });
  }
});

test('ingen når benen själv, och ljuset i pälsen väcker inte svamparna', async () => {
  for (const i of [0, 1] as const) {
    const v = await skapa(vidSkal(2, LOSTA)), q = iSkogen(v);
    v.auto[0] = v.auto[1] = false;
    stall(v, (1 - i) as 0 | 1, 11, -199);
    for (const h of hattar) {
      stall(v, i, h.x, h.z);
      for (let n = 0; n < 5 * SEK; n++) {
        const s: Styrning = { ...STILLA, hopp: n % 50 === 0 ? 1 : 0, hallerHopp: true, formaga: n % 70 === 0 ? 1 : 0 };
        v.steg(i ? [STILLA, s] : [s, STILLA]);
      }
    }
    expect(q.stigar[NR].hattar.map((k) => k.kvar)).toEqual([0, 0, 0]);
    expect(BENEN.filter((n) => v.godis.has(n))).toEqual([]);
  }
});

test('en sparning där det gamla momentet lysbaren är löst går att öppna', async () => {
  const v = await skapa(vidSkal(2, [...LOSTA, 'lysbaren'])), k = [new Kompis(true), new Kompis(true)], { par } = iSkogen(v);
  v.auto[0] = v.auto[1] = true;
  for (let n = 0; n < 60 * SEK && !par[0].klar; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(par[0].klar).toBe(true);
});
