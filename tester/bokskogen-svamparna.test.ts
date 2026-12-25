import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iSkogen, type Hatt } from '../src/regler/skogen';
import type { Led } from '../src/regler/skogsvag';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { bokskogen, SKOGEN } from '../src/varldar/bokskogen';
import { spelare, stall } from './spela';

/** Stigarna av svampar över mossarna: hattarna går omlott, och man går på dem med bara spaken. */
const { skapa, vidSkal } = spelare(bokskogen);
const [LITEN, STOR] = [0, 1] as const, S = INST.skog, { STRAND, ROTEN, STIGEN, LEDER } = SKOGEN;
const stig = (id: string) => SKOGEN.stigar.find((q) => q.id === id)!.hattar;
const [KLIBB, SKALL] = [stig('leden').filter((h) => h.x > 0), stig('leden').filter((h) => h.x < 0)];
const kanter = [{ namn: 'stigen', led: STIGEN, hattar: stig('stigen').slice(0, SKOGEN.VAGEN.length), kant: STRAND.kant, over: STRAND.over }, { namn: 'den storas led', led: LEDER.klibb, hattar: KLIBB, kant: ROTEN.kant, over: ROTEN.over }, { namn: 'den lillas led', led: LEDER.skall, hattar: SKALL, kant: ROTEN.kant, over: ROTEN.over }];

test('hattarna går omlott hela vägen, från strand till strand', () => {
  const omlott = (a: Hatt, b: Hatt) => a.r + b.r - Math.hypot(a.x - b.x, a.z - b.z);
  for (const { namn, hattar, kant, over } of kanter) {
    const fel: string[] = [];
    hattar.slice(1).forEach((h, i) => {
      const fore = hattar[i];
      // Mitt på den storas led ligger roten, och den är en del av vägen.
      if (namn === 'den storas led' && fore.z > ROTEN.z && h.z < ROTEN.z) return void ([ROTEN.z + ROTEN.d / 2 - (fore.z - fore.r), h.z + h.r - (ROTEN.z - ROTEN.d / 2)].some((q) => q < 0) && fel.push(`roten ${i}`));
      if (omlott(fore, h) < 0.2) fel.push(`${i}: ${omlott(fore, h).toFixed(2)}`);
      if (Math.abs(h.topp - fore.topp) > 0.3) fel.push(`${i} för högt: ${(h.topp - fore.topp).toFixed(2)}`);
    });
    expect({ namn, fel, fran: hattar[0].z + hattar[0].r >= kant, till: hattar.at(-1)!.z - hattar.at(-1)!.r <= over, storlekar: new Set(hattar.map((h) => h.r)).size > 5 }).toEqual({ namn, fel: [], fran: true, till: true, storlekar: true });
  }
  // Avstickarna är lika täta.
  const alla = stig('stigen');
  for (const h of alla.slice(SKOGEN.VAGEN.length)) expect(omlott(h, alla[h.efter!])).toBeGreaterThan(0.2);
});

/** Bara spaken, aldrig ett hopp: rakt mot en plats en bit fram på stigen. */
const spaken = (v: Varld, i: 0 | 1, led: Led, fart: number, langst = Infinity): Styrning => {
  const h = v.hundar[i], fram = Math.min(langst, led.vid(h.x, h.z)[0] + 1.1), [x, z] = led.pa(fram), slut = fram >= led.langd, dx = x - h.x, dz = (slut ? z - 2 : z) - h.z, d = Math.hypot(dx, dz) || 1, f = Math.min(1, d / 0.5) * fart;
  return { ...STILLA, x: (dx / d) * f, z: (dz / d) * f };
};
test('båda går från strand till strand med bara spaken, sakta och i full fart, utan ett enda hopp', async () => {
  for (const mossen of ['stigen', 'leden']) for (const fart of [0.3, 0.65, 1]) {
    const v = await skapa(vidSkal(0, ['lianen', 'stigen'])), [a, b] = mossen === 'stigen' ? [STIGEN, STIGEN] : [LEDER.skall, LEDER.klibb], over = mossen === 'stigen' ? STRAND.over : ROTEN.over;
    v.auto[0] = v.auto[1] = false;
    iSkogen(v).ljus = true;
    const [bx, bz] = b.pa(0), [ax, az] = a.pa(0);
    stall(v, STOR, bx, bz + 0.8);
    stall(v, LITEN, ax, az + (mossen === 'stigen' ? 2.6 : 1));
    let plums = 0, hogst = 0, n = 0;
    for (; n < 60 * 45 && v.hundar.some((h) => h.z > over - 0.8); n++) {
      v.steg([spaken(v, LITEN, a, fart, mossen === 'stigen' ? Infinity : a.langd), spaken(v, STOR, b, fart)]);
      plums += v.handelser.splice(0).filter((h) => h.typ === 'plums').length;
      hogst = Math.max(hogst, ...v.hundar.map((h) => h.bubbla));
    }
    expect({ mossen, fart, plums, bubblor: hogst, over: v.hundar.every((h) => h.z <= over - 0.8), tid: n / 60 < 45 }).toEqual({ mossen, fart, plums: 0, bubblor: 0, over: true, tid: true });
  }
}, 60000);
test('svamparna vaknar långt före den som lyser, och de bakom sjunker först när vännen är för långt efter', async () => {
  const v = await skapa(vidSkal(0, ['lianen', 'stigen'])), s = iSkogen(v), q = s.stigar[1].hattar.slice(0, SKOGEN.VAGEN.length);
  s.ljus = true;
  stall(v, STOR, ...STIGEN.pa(8), 0.4);
  stall(v, LITEN, ...STIGEN.pa(2.5), 0.4);
  for (let n = 0; n < 60; n++) v.steg([STILLA, STILLA]);
  const vaken = (fram: number) => { const [x, z] = STIGEN.pa(fram); return Math.max(...q.filter((k) => Math.hypot(k.h.x - x, k.h.z - z) < k.h.r).map((k) => k.niva)); };
  expect([v.hundar[0].y > 0, v.hundar[1].y > 0, vaken(13), vaken(5), vaken(1.5)]).toEqual([true, true, 1, 1, 1]);
  // Den stora springer ifrån den lilla.
  stall(v, STOR, ...STIGEN.pa(18), 0.4);
  let sjunker = -1;
  for (let n = 0; n < 60 * 4 && sjunker < 0; n++) { v.steg([STILLA, STILLA]); if (vaken(2.5) < 0.95) sjunker = n / 60; }
  expect(sjunker).toBeGreaterThan(0);
  expect(sjunker).toBeLessThan(1.5);
  expect(S.foljer).toBeGreaterThan(S.ljus);
});
