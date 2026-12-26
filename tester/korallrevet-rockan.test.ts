import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { kanterna, lostaFore } from '../src/regler/bana';
import { havet } from '../src/regler/havet';
import { Kompis } from '../src/regler/kompis';
import { ryggen } from '../src/regler/rockan';
import type { H2 } from '../src/regler/simning';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { botten, korallrevet as b, PLATS, ROCKAN, SIDOR } from '../src/varldar/korallrevet';
import { sidkant } from '../src/varldar/revvallar';
import { spelare, stall } from './spela';

globalThis.addEventListener ??= (() => {}) as typeof addEventListener;

const { skapa, vidSkal } = spelare(b), R = INST.hav.rocka, rocka = (v: Varld) => havet(v)!.revet.rockan!;
const redo = async () => { const v = await skapa(vidSkal(2, [...lostaFore(b, 2), 'uppblast', 'maneten', 'strommen'])); stall(v, 0, -2, ROCKAN.z + 5), stall(v, 1, 2, ROCKAN.z + 5); return v; };
type Spelare = (v: Varld, i: H2) => Partial<Styrning>;
const dator = (): Spelare => { const k = new Kompis(true); return (v, i) => k.las(v, i); }, inget: Spelare = () => ({});
/** Åker hela vägen. Är de inte uppe själva ställs de på ryggen. */
async function ak(spelar: [Spelare, Spelare], varje?: (v: Varld) => void) {
  const v = await redo();
  for (let n = 0; n < 60 * 12 && rocka(v).fas === 'vantar'; n++) v.steg([0, 1].map((i) => ({ ...STILLA, ...dator()(v, i as H2) })) as [Styrning, Styrning]);
  expect(rocka(v).fas).toBe('simmar');
  let n = 0, hogst = 0;
  const typer = new Set<string>();
  for (; n < 60 * 40 && rocka(v).fas !== 'klar'; n++) {
    v.steg([0, 1].map((i) => ({ ...STILLA, ...spelar[i](v, i as H2) })) as [Styrning, Styrning]);
    hogst = Math.max(hogst, rocka(v).y);
    v.handelser.forEach((h) => typer.add(h.typ));
    varje?.(v);
  }
  return { v, tid: n / 60, hogst, typer };
}
const godis = b.godis.flatMap((g, n) => (g.z < ROCKAN.z - 12 && g.z > ROCKAN.z - ROCKAN.langd ? [n] : []));

test('rockan väntar tills båda sitter på ryggen, och den som har hoppat upp sitter kvar', async () => {
  for (const jag of [0, 1] as const) {
    const v = await redo(), q = rocka(v), tryck = (i: H2) => [0, 1].map((k) => ({ ...STILLA, formaga: k === i ? 1 : 0 })) as [Styrning, Styrning];
    stall(v, 0, -1.9, ROCKAN.z + 1.8), stall(v, 1, 1.9, ROCKAN.z + 1.8);
    expect(v.handling(jag)).toEqual({ typ: 'egen', id: 'rockan' });
    v.steg(tryck(jag));
    for (let n = 0; n < 60 * 3; n++) v.steg([{ ...STILLA, x: 1 }, { ...STILLA, x: 1 }]);
    expect([q.fas, q.pa[jag], q.pa[1 - jag]]).toEqual(['vantar', true, false]);
    expect(Math.hypot(v.hundar[jag].x - q.sits(jag)[0], v.hundar[jag].z - q.sits(jag)[2])).toBeLessThan(0.05);
    stall(v, (1 - jag) as H2, 1.5, ROCKAN.z + 1.8);
    v.steg(tryck((1 - jag) as H2));
    expect(q.fas).toBe('simmar');
  }
});
test('utan rockan kommer ingen genom dalen', async () => {
  const v = await redo();
  let langst = 0;
  v.auto[0] = v.auto[1] = false;
  for (let n = 0; n < 60 * 14; n++) { const h = n % 26 ? 0 : 1; v.steg([{ ...STILLA, z: -1, hopp: h }, { ...STILLA, z: -1, hopp: h }]); langst = Math.max(langst, ...v.hundar.map((q) => ROCKAN.z - q.z)); }
  expect(langst).toBeLessThan(11);
});
test('två som lutar sig ihop och tar sats når varje ben, även det högst upp i hoppet', async () => {
  const r = await ak([dator(), dator()]);
  expect(godis).toHaveLength(5);
  expect(godis.filter((n) => !r.v.godis.has(n))).toEqual([]);
  expect(r.hogst).toBeGreaterThan(ROCKAN.yta + R.hogt - 0.3);
  expect(r.tid).toBeGreaterThan(9), expect(r.tid).toBeLessThan(16);
  for (const t of ['hav:bada', 'hav:upphopp', 'hav:plask', 'hav:hejda']) expect([t, r.typer.has(t)]).toEqual([t, true]);
  r.v.hundar.forEach((h) => expect(h.z).toBeLessThan(PLATS.kam - 20));
});
test('fram kommer de ändå, men ensam svänger man lite och utan sats blir hoppet lågt', async () => {
  const tyst = await ak([inget, inget]);
  expect(tyst.hogst).toBeLessThan(ROCKAN.yta + R.lagt + 0.1);
  for (const jag of [0, 1] as const) {
    const r = await ak([jag ? inget : dator(), jag ? dator() : inget]);
    expect(r.hogst).toBeLessThan(ROCKAN.yta + R.lagt + 0.1);
    expect(godis.filter((n) => !r.v.godis.has(n)).length).toBeGreaterThan(0);
  }
});
test('datorns hund lutar sig med spelaren, åt vilket håll spelaren än vill', async () => {
  for (const jag of [0, 1] as const) for (const x of [-1, 1]) {
    const spelaren: Spelare = () => ({ x }), van = new Kompis(), ai: Spelare = (v, i) => van.las(v, i);
    let ut = 0;
    await ak(jag ? [ai, spelaren] : [spelaren, ai], (v) => { if (rocka(v).d > 20 && rocka(v).d < 60) ut = Math.max(ut, rocka(v).x * x); });
    expect({ jag, x, ut: ut > R.halv - 0.3 }).toEqual({ jag, x, ut: true });
  }
});
test('rockan skär varken i klipporna, botten eller kammen, vart de än styr', () => {
  const fel: unknown[] = [];
  for (let d = 0; d <= ROCKAN.langd; d++) for (const kraft of [0, 1]) for (let x = -R.halv - 3.6; x <= R.halv + 3.6; x += 0.8) {
    const y = ryggen(ROCKAN, d, kraft), z = ROCKAN.z - d;
    if (y - 0.35 < botten(x, z) || (y < 8 && Math.abs(x) > sidkant(SIDOR, x < 0 ? -1 : 1, z))) fel.push([d, x, y]);
    if (b.block.some((k) => { if (!('slag' in k) || k.topp < y - 0.5) return false; const [x0, x1, z0, z1] = kanterna(k); return x > x0 && x < x1 && z > z0 && z < z1; })) fel.push(['block', d, x, y]);
  }
  expect(fel).toEqual([]);
});
test('ryggens väg är mjuk, och hoppet är lika högt i båda ändarna', () => {
  for (const kraft of [0, 1]) for (let d = 0.5; d < ROCKAN.langd - 0.5; d += 0.1) {
    const [a, c, e] = [-0.1, 0, 0.1].map((q) => ryggen(ROCKAN, d + q, kraft));
    expect(Math.abs(a + e - 2 * c)).toBeLessThan(0.012);
  }
});
test('ingen kommer tillbaka upp över kammen när rockan har simmat sin väg, för där hämtar ingen en igen', async () => {
  for (const hopp of [false, true]) for (const x of [-3, 0, 3]) {
    const v = await skapa(vidSkal(2, [...lostaFore(b, 2), 'uppblast', 'maneten', 'krabban', 'strommen', 'rockan'])), slut = ROCKAN.z - ROCKAN.hopp[1];
    v.auto[0] = v.auto[1] = false;
    stall(v, 0, x - 0.7, slut - 9, botten(x, slut - 9) + 0.1), stall(v, 1, x + 0.7, slut - 9, botten(x, slut - 9) + 0.1);
    let langst = -999;
    for (let n = 0; n < 60 * 25; n++) { const s = { ...STILLA, z: 1, hopp: +(hopp && n % 22 === 0) }; v.steg([s, s]); langst = Math.max(langst, ...v.hundar.map((h) => h.z)); }
    expect({ hopp, x, over: langst > PLATS.kam }).toEqual({ hopp, x, over: false });
  }
});

test('datorns Echo som vill upp på rockan ber inte om en bubbla när Kåda har stannat och slangen är sträckt', async () => {
  const v = await redo(), ai = new Kompis(), jag = new Kompis(true), [, k] = v.hundar;
  v.ensam = 1;
  // Kåda går med en bit och stannar sedan fyra och en halv meter ifrån.
  let bad = 0, strackt = 0;
  stall(v, 1, 2.6, ROCKAN.z + 5);
  for (let n = 0; n < 60 * 20; n++) {
    const s = ai.las(v, 0);
    v.steg([s, STILLA]);
    if (s.hamtas) bad++;
    if (havet(v)!.simning.spand > 0.8) strackt++;
  }
  expect([bad, strackt > 60 * 8, k.bubbla]).toEqual([0, true, 0]);
  // Och när Kåda kommer efter åker de.
  for (let n = 0; n < 60 * 20 && rocka(v).fas === 'vantar'; n++) v.steg([ai.las(v, 0), jag.las(v, 1)]);
  expect(rocka(v).fas).toBe('simmar');
});
test('datorns Echo som redan sitter på rockan ber inte om en bubbla när Kåda simmar runt en stund', async () => {
  const v = await redo(), ai = new Kompis(), jag = new Kompis(true), [e] = v.hundar;
  v.ensam = 1;
  // Kåda är nära tills Echo har hoppat upp, och simmar sedan fram och tillbaka vid sidan av.
  for (let n = 0; n < 60 * 20 && !rocka(v).pa[0]; n++) v.steg([ai.las(v, 0), STILLA]);
  expect(rocka(v).pa).toEqual([true, false]);
  let bad = 0, bubbla = 0;
  stall(v, 1, -5, ROCKAN.z - 2);
  for (let n = 0; n < 60 * 15; n++) {
    const s = ai.las(v, 0);
    v.steg([s, { ...STILLA, x: n % 240 < 200 ? -1 : 1 }]);
    if (s.hamtas) bad++;
    bubbla = Math.max(bubbla, +!!e.bubbla);
  }
  expect([bad, bubbla, rocka(v).pa[0]]).toEqual([0, 0, true]);
  for (let n = 0; n < 60 * 20 && rocka(v).fas === 'vantar'; n++) v.steg([ai.las(v, 0), jag.las(v, 1)]);
  expect(rocka(v).fas).toBe('simmar');
});
