import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore, type Bana } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { KAPITEL } from '../src/varldar';
import { mot, spelare, stall } from './spela';

/** Allt som grävs fram ihop: jordhögarna med ben i och den stora moroten. Ringen är halvt blå och halvt gul, och då ska båda behövas. */
const H = INST.handling, HUND = [0, 1] as const, DT = INST.steg, paus = Math.round(H.gravTid / DT) + 2;
/** Varje jordhög i spelet, med skålen före den så att allt på vägen dit är öppet. */
const HOGAR = KAPITEL.flatMap((bana) => bana.godis.flatMap((g, godis) => (g.jord ? [{ bana, godis, x: g.x, z: g.z, skal: bana.skalar.filter((s) => s.z > g.z).length - 1 }] : [])));
const vid = async ({ bana, godis, x, z, skal }: (typeof HOGAR)[number]) => {
  const { skapa, vidSkal } = spelare(bana), v = await skapa(vidSkal(Math.max(0, skal), [...lostaFore(bana, Math.max(0, skal))])), j = v.jord.find((q) => q.godis === godis)!;
  v.auto[0] = v.auto[1] = false;
  // Mitt emot varandra, på var sin sida av högen.
  stall(v, 0, x - 1.5, z);
  stall(v, 1, x + 1.65, z);
  v.steg([STILLA, STILLA]);
  return { v, j };
};
/** En hund styr och den andra står still. */
const ensam = (v: Varld, i: 0 | 1, s: Styrning) => v.steg(i ? [STILLA, s] : [s, STILLA]);
const vanta = (v: Varld, steg: number) => { for (let n = 0; n < steg; n++) v.steg([STILLA, STILLA]); };
/** Ett tryck i taget, så många gånger, och en stund emellan. */
const tryck = (v: Varld, i: 0 | 1, ganger: number) => { for (let n = 0; n < ganger; n++) ensam(v, i, { ...STILLA, formaga: 1, hallerFormaga: true }), vanta(v, paus); };
const lage = (h: (typeof HOGAR)[number]) => ({ bana: h.bana.id, x: h.x, z: h.z });

test('ingen får fram benet på egen hand, hur mycket den än gräver, men ihop går det vid varje jordhög i spelet', async () => {
  expect(HOGAR.length).toBeGreaterThan(15);
  for (const hog of HOGAR) for (const i of HUND) {
    const { v, j } = await vid(hog), d = (1 - i) as 0 | 1;
    expect({ ...lage(hog), i, gor: v.handling(i).typ, van: v.handling(d).typ }).toEqual({ ...lage(hog), i, gor: 'grav', van: 'grav' });
    tryck(v, i, H.tag);
    // Den egna halvan är borta och knappen är hundens vanliga igen, så att den kan ropa på vännen.
    expect({ ...lage(hog), i, tag: j.tag[i], van: j.tag[d], gor: v.handling(i).typ }).toEqual({ ...lage(hog), i, tag: H.tag, van: 0, gor: 'formaga' });
    tryck(v, i, 3);
    expect({ ...lage(hog), i, klar: j.klar, taget: v.godis.has(j.godis), van: j.tag[d] }).toEqual({ ...lage(hog), i, klar: false, taget: false, van: 0 });
    tryck(v, d, H.tag);
    expect({ ...lage(hog), i, klar: j.klar }).toEqual({ ...lage(hog), i, klar: true });
    vanta(v, 60);
    expect({ ...lage(hog), i, taget: v.godis.has(j.godis) }).toEqual({ ...lage(hog), i, taget: true });
  }
});
test('datorns hund kommer och gräver sin halva när spelaren har börjat, vid varje jordhög, men börjar aldrig själv', async () => {
  for (const hog of HOGAR) for (const i of HUND) {
    const { v, j } = await vid(hog), d = (1 - i) as 0 | 1, k = new Kompis();
    const steg = (s: Styrning) => { const a = k.las(v, d); v.steg(i ? [a, s] : [s, a]); };
    for (let n = 0; n < 120; n++) steg(STILLA);
    expect({ ...lage(hog), i, tag: [...j.tag] }).toEqual({ ...lage(hog), i, tag: [0, 0] });
    steg({ ...STILLA, formaga: 1 });
    for (let n = 0; n < paus; n++) steg(STILLA);
    if (v.handling(i).typ === 'grav') steg({ ...STILLA, formaga: 1 });
    let sek = 0;
    for (; sek < 8 && !j.klar; sek += DT) steg(STILLA);
    expect({ ...lage(hog), i, klar: j.klar, tag: [...j.tag] }).toEqual({ ...lage(hog), i, klar: true, tag: [H.tag, H.tag] });
  }
});
test('var och en gräver bort sin egen halva: förmågan är orörd så länge, och högen är borta även nästa gång man spelar', async () => {
  const hog = HOGAR[1];
  for (const i of HUND) {
    const { v, j } = await vid(hog), h = v.hundar[i];
    for (let tag = 1; tag <= H.tag; tag++) {
      ensam(v, i, { ...STILLA, formaga: 1, hallerFormaga: true });
      expect({ tag: j.tag[i], grav: h.antalGrav, formaga: h.antalFormaga, haller: h.hallerFormaga }).toEqual({ tag, grav: tag, formaga: 0, haller: false });
      vanta(v, paus);
    }
    ensam(v, i, { ...STILLA, formaga: 1 });
    expect(h.antalFormaga).toBe(1);
    // Halvgrävt sparas inte, men det som är klart är klart.
    const { skapa } = spelare(hog.bana), igen = async () => (await skapa(v.sparning())).jord.find((q) => q.godis === hog.godis)!;
    expect((await igen()).klar).toBe(false);
    tryck(v, (1 - i) as 0 | 1, H.tag);
    vanta(v, 60);
    expect((await igen()).klar).toBe(true);
  }
});
test('där den ena har grävt klart kan man gå ner i gropen, men den andra halvan står kvar', async () => {
  const hog = HOGAR.find((h) => h.bana.id === 'tradgarden' && h.z > -20)!;
  for (const i of HUND) {
    const { v, j } = await vid(hog), sida = i ? 1 : -1, hojd = (q: 0 | 1) => {
      let hogst = 0;
      stall(v, i, hog.x + (q ? 1 : -1) * 0.45, hog.z + 2);
      for (let n = 0; n < 90; n++) ensam(v, i, mot(v, i, hog.x + (q ? 1 : -1) * 0.45, hog.z - 2)), (hogst = Math.max(hogst, v.hundar[i].y));
      return hogst;
    };
    stall(v, (1 - i) as 0 | 1, hog.x - sida * 4, hog.z);
    expect([hojd(0) > 0.12, hojd(1) > 0.12]).toEqual([true, true]);
    j.tag[i] = 0;
    stall(v, i, hog.x + sida * 1.5, hog.z);
    v.steg([STILLA, STILLA]);
    tryck(v, i, H.tag);
    expect({ i, egen: hojd(i) > 0.05, vannens: hojd((1 - i) as 0 | 1) > 0.12 }).toEqual({ i, egen: false, vannens: true });
  }
});
test('kan datorns hund inte komma fram till högen ger den upp och följer med igen', async () => {
  const bana = KAPITEL[0] as Bana, hog = HOGAR.find((h) => h.bana === bana && h.z > -20)!, { v, j } = await vid(hog), k = new Kompis();
  // Högen ligger inom räckhåll men på fel sida av vattnet.
  stall(v, 1, hog.x + 1, -24.5);
  stall(v, 0, hog.x - 1.5, hog.z);
  tryck(v, 0, H.tag);
  const forsok: number[] = [];
  for (let n = 0; n < 60 * 25; n++) v.steg([STILLA, k.las(v, 1)]), forsok.push((k as unknown as { gravVag: number }).gravVag);
  expect({ slut: forsok.at(-1)! <= Math.ceil(INST.kompis.gravGerSig / DT) + 2, klar: j.klar || v.hundar[1].z < hog.z }).toEqual({ slut: true, klar: true });
});
