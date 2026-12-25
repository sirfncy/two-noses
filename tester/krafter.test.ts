import { expect, test } from 'vitest';
import { HUNDAR } from '../src/karaktarer';
import { STILLA } from '../src/regler/styrning';
import type { Kraft } from '../src/regler/tillagg';
import { Varld } from '../src/regler/varld';
import type { Bana } from '../src/regler/bana';
import { KAPITEL } from '../src/varldar';
import { storbygget } from '../src/varldar/storbygget';
import { tradgarden } from '../src/varldar/tradgarden';
import { yta } from '../src/varldar/yta';
import { mot, spelare, stall } from './spela';

/** En hund springer rakt fram i en sekund, eller hoppar, med en kraft. */
async function prova(kraft: Kraft | null, i: 0 | 1 = 0) {
  const v = await Varld.skapa(HUNDAR, yta), h = v.hundar[i], styr = (s: object) => [0, 1].map((n) => (n === i ? { ...STILLA, ...s } : STILLA)) as [typeof STILLA, typeof STILLA];
  let nu: Kraft | null = kraft;
  (v.egna as { kraft?: (n: 0 | 1) => Kraft | null }).kraft = (n) => (n === i ? nu : null);
  v.auto[0] = v.auto[1] = false;
  for (let n = 0; n < 60; n++) v.steg(styr({}));
  const z = h.z, skala = h.skala ?? 1, y = h.y;
  for (let n = 0; n < 24; n++) v.steg(styr({ z: -1 }));
  const langt = z - h.z;
  // Tillbaka mot mitten, bort från väggen.
  for (let n = 0; n < 24; n++) v.steg(styr({ z: 1 }));
  let topp = 0;
  for (let n = 0; n < 60; n++) v.steg(styr({ hopp: n ? 0 : 1 })), (topp = Math.max(topp, h.y - y));
  nu = null;
  for (let n = 0; n < 90; n++) v.steg(styr({}));
  return { langt, topp, skala, efter: h.skala ?? 1, radie: v.typer[i].kropp.radie, storlek: v.typer[i].storlek, y: h.y };
}

test('en kraft gör hunden snabbare och spänstigare, och sedan är allt som vanligt', async () => {
  const vanlig = await prova(null), stark = await prova({ fart: 1.8, hopp: 1.5 });
  expect(stark.langt / vanlig.langt).toBeGreaterThan(1.6);
  expect(stark.topp / vanlig.topp).toBeCloseTo(1.5, 1);
  expect(stark.radie).toBe(vanlig.radie);
  expect(stark.efter).toBe(1);
});
test('den lilla blir stor och den stora liten, och båda står kvar på marken', async () => {
  for (const [i, skala, storlek] of [[0, 1.6, 'stor'], [1, 0.6, 'liten']] as const) {
    const q = await prova({ skala, storlek }, i);
    expect(q.skala).toBeCloseTo(skala, 2);
    expect(q.efter).toBe(1);
    expect(q.radie).toBeCloseTo(HUNDAR[i].kropp.radie, 5);
    expect(q.storlek).toBe(HUNDAR[i].storlek);
    expect(Math.abs(q.y)).toBeLessThan(0.05);
  }
});

/** Springer till frukten och sedan mot benet, och hoppar hela tiden. Med `ut: false` går hunden inte via frukten. */
async function viaFrukten(bana: Bana, frukt: number, ben: number, i: 0 | 1, ut = true) {
  const { skapa, vidSkal } = spelare(bana), f = bana.frukter![frukt], g = bana.godis[ben], skal = bana.skalar.filter((s) => s.z > g.z).length - 1, v = await skapa(vidSkal(Math.max(0, skal)));
  v.auto[0] = v.auto[1] = false;
  if (!ut) v.frukt.mogen.fill(-99);
  stall(v, i ? 0 : 1, f.x - Math.sign(f.x) * 5, f.z + 3), stall(v, i, f.x - Math.sign(f.x) * 2, f.z + 1);
  const steg = (x: number, z: number, hopp: boolean) => { const s = mot(v, i, x, z, hopp); v.steg(i ? [STILLA, s] : [s, STILLA]); };
  for (let n = 0; ut && n < 180 && !v.frukt.har[i]; n++) steg(f.x, f.z, false);
  expect(!!v.frukt.har[i]).toBe(ut);
  for (let n = 0; n < 60 * 6 && !v.godis.has(ben); n++) steg(g.x, g.z, true);
  return v;
}
/** Trädgården har inga krafter. Tuggummit ur Godisfabriken prövas därför här på en lånad bana, där ett ben hänger högt vid varje bit. */
const tuggummibanan: Bana = {
  ...tradgarden, frukter: [{ x: 8.6, z: -25.2, sort: 'tuggummi' }, { x: -7.6, z: -331.4, sort: 'tuggummi' }],
  godis: tradgarden.godis.map((g) => (g.x === 12 && g.z === -27 ? { ...g, x: 11, y: 4 } : g.x === -12 && g.z === -333 ? { ...g, x: -11, y: 4, z: -334 } : g)),
};
test('före kapitel 5 finns bara två krafter, rovan på Traktoråkern och lysbäret i Bokskogen', () => {
  expect(KAPITEL.slice(0, 4).flatMap((b) => (b.frukter ?? []).map((f) => [b.id, f.sort]))).toEqual([['storbygget', 'rova'], ['bokskogen', 'lysbar']]);
});
test('ben som hänger högt nås bara med tuggummits hopp, av båda hundarna', async () => {
  for (const [frukt, f] of tuggummibanan.frukter!.entries()) {
    const ben = tuggummibanan.godis.findIndex((g) => g.y === 4 && Math.hypot(g.x - f.x, g.z - f.z) < 6);
    expect(ben).toBeGreaterThan(-1);
    for (const i of [0, 1] as const) for (const ut of [true, false]) expect({ frukt, i, ut, tagen: (await viaFrukten(tuggummibanan, frukt, ben, i, ut)).godis.has(ben) }).toEqual({ frukt, i, ut, tagen: ut });
  }
});
test('med roven blir den lilla jättestor och når upp på hyllan, och sedan blir den sig själv igen', async () => {
  const f = storbygget.frukter!.findIndex((q) => q.sort === 'rova'), ben = storbygget.godis.findIndex((g) => g.y > 2 && g.y < 3 && Math.hypot(g.x - storbygget.frukter![f].x, g.z - storbygget.frukter![f].z) < 7);
  const v = await viaFrukten(storbygget, f, ben, 0);
  expect({ ben, tagen: v.godis.has(ben), skala: v.hundar[0].skala, storlek: v.typer[0].storlek }).toEqual({ ben, tagen: true, skala: 1.6, storlek: 'stor' });
  expect((await viaFrukten(storbygget, f, ben, 0, false)).godis.has(ben)).toBe(false);
  for (let n = 0; n < 60 * 9; n++) v.steg([STILLA, STILLA]);
  expect({ skala: v.hundar[0].skala, storlek: v.typer[0].storlek, mogen: v.frukt.mogen[f] }).toEqual({ skala: 1, storlek: 'liten', mogen: 1 });
});
