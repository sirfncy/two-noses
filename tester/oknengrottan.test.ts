import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { iOknen } from '../src/regler/oknen';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { GROTTA, oken } from '../src/varldar/oknen';
import { spelare, stall } from './spela';

// Grottan med facklan i öknen: ljuset, mörkret, gallret, bron och fladdermössen.
const { skapa, spela, vidSkal } = spelare(oken), g = (v: Varld) => iOknen(v).grotta, N = INST.oken.grotta, L = 0, S = 1, FORE = vidSkal(1, ['solporten']);
type Par = [Partial<Styrning>, Partial<Styrning>];
/** Kör så många sekunder. `gor` får sekunderna och säger vad de trycker på. Slutar tidigare om `till` blir sant. */
function kor(v: Varld, sekunder: number, gor: (t: number) => Par = () => [{}, {}], till?: () => boolean) {
  for (let n = 0; n < sekunder / INST.steg; n++) {
    if (till?.()) return n * INST.steg;
    const s = gor(n * INST.steg);
    v.steg([{ ...STILLA, ...s[0] }, { ...STILLA, ...s[1] }]);
  }
  return till?.() ? sekunder : Infinity;
}
/** Båda vid ett eldfat, med tänd fackla. Allt före det är gjort. */
async function vidFatet(n: number) {
  const v = await skapa(FORE), q = g(v);
  Object.assign(q, { tagen: true, bar: true, kvar: q.tid(n), fick: q.tid(n) });
  for (let k = 1; k <= n; k++) q.eld[k] = 5;
  if (n > 0) q.hog[0] = N.hog;
  if (n > 1) (q.gnag = N.gnag), (q.bron = 9);
  if (n > 2) q.svarm[0].lage = q.svarm[1].lage = 'borta';
  (q as unknown as { kroppar(): void }).kroppar();
  for (const i of [L, S] as const) { const [x, z] = q.vid(n, i); stall(v, i, x, z); }
  kor(v, 0.1);
  return { v, q };
}

test('två hundar tar sig igenom på första försöket, och hela vägen är det den som bär facklan som lyser', async () => {
  let morkast = -9;
  const r = await spela({ sparat: FORE, sekunder: 60, till: (v) => g(v).over, varje: (v) => { const q = g(v); if (q.bar && !q.klar && v.hundar[L].z < GROTTA.z0) morkast = Math.max(morkast, q.morkt(v.hundar[L]).d); } });
  expect(r.tid).toBeLessThan(40);
  expect(g(r.v).forsok).toEqual([0, 0, 0, 0]);
  expect(morkast).toBeLessThan(N.mod);
});
test('den som står still får det svart, och står sedan vid det senaste eldfatet igen. Tredje försöket räcker facklan längre', async () => {
  for (const [n, antal] of [[0, 1], [1, 1], [2, 1], [3, 4]]) {
    const { v, q } = await vidFatet(n), tider: number[] = [], [x, z] = GROTTA.fat[n];
    for (let k = 0; k < antal; k++) {
      // Bara ut ur eldfatets närhet, och sedan stå still.
      stall(v, S, x + 0.6, z - 3.4);
      stall(v, L, x - 0.2, z - 3);
      tider.push(kor(v, 40, undefined, () => q.slocknat > 0));
      expect(kor(v, 3, undefined, () => !q.slocknat && q.bar)).toBeLessThan(2.2);
      for (const i of [L, S] as const) expect(Math.hypot(v.hundar[i].x - q.vid(n, i)[0], v.hundar[i].z - q.vid(n, i)[1]), `${n} ${i}`).toBeLessThan(0.3);
    }
    expect(q.del).toBe(n);
    if (antal < 4) continue;
    // Två lika långa försök, och sedan längre och längre.
    expect(tider[1]).toBeCloseTo(tider[0], 0);
    expect(tider[2]).toBeGreaterThan(tider[1] + 1.5);
    expect(tider[3]).toBeGreaterThan(tider[2] + 1.5);
  }
});
test('det som hör till delen får göras om när facklan slocknar, men inget eldfat slocknar', async () => {
  const { v, q } = await vidFatet(1);
  Object.assign(q, { gnag: N.gnag, bron: 9, kvar: 0.05 });
  stall(v, S, GROTTA.bro.x, GROTTA.bro.z0 + 2);
  stall(v, L, GROTTA.bro.x + 1, GROTTA.bro.z0 + 2);
  kor(v, 2.5);
  expect({ gnag: q.gnag, bron: q.bron, eld: q.eld.map((t) => t > 0), hog: q.hog[0] }).toEqual({ gnag: 0, bron: 0, eld: [true, true, false, false], hog: N.hog });
});
test('ingen vågar gå ut i mörkret, men alla kan gå tillbaka till ljuset', async () => {
  for (const n of [0, 1, 2, 3]) for (let k = 0; k < 8; k++) {
    const { v, q } = await vidFatet(n), a = (k * Math.PI) / 4, s = { x: Math.sin(a), z: Math.cos(a) };
    let langst = -9;
    kor(v, 3, (t) => { if (q.sken(n) < N.fat + 0.1 && t > 1) langst = Math.max(langst, q.morkt(v.hundar[L]).d); return [{ ...s, hopp: +(Math.round(t * 60) % 40 === 0) }, {}]; });
    expect(langst, `${n} ${k}`).toBeLessThan(N.mod + 0.4);
    const m = q.morkt(v.hundar[L]), h = v.hundar[L];
    if (m.d < 0.3 || h.z > GROTTA.z0) continue;
    const l = Math.hypot(m.x - h.x, m.z - h.z);
    kor(v, 0.5, () => [{ x: (m.x - h.x) / l, z: (m.z - h.z) / l }, {}]);
    expect(q.morkt(h).d, `${n} ${k} tillbaka`).toBeLessThan(m.d - 0.5);
  }
});
for (const i of [L, S] as const) test(`${i ? 'den stora' : 'den lilla'} kommer inte igenom ensam, varken med eller utan fackla`, async () => {
  for (let k = 0; k < 4; k++) {
    const v = await skapa(FORE), q = g(v), h = v.hundar[i], d = new Kompis(true);
    let langst = 99;
    // Den andra väntar utanför. Den som går in trycker på allt den kommer åt, och hoppar.
    kor(v, 18, (t) => {
      const s: Partial<Styrning> = t < 3 ? d.las(v, i) : { x: Math.sin(t * (0.9 + k * 0.23) + k), z: -0.8, hopp: +(Math.round(t * 60) % (31 + k) === 0), formaga: +(Math.round(t * 60) % 27 === 0), hallerFormaga: Math.floor(t) % 3 === 0 };
      langst = Math.min(langst, h.z);
      return i ? [{}, s] : [s, {}];
    });
    expect(langst, `${i} ${k}`).toBeGreaterThan(i === S ? GROTTA.hogar[0].z : GROTTA.z0 - 5.5);
    expect(q.del).toBe(0);
  }
});
test('bakom gallret går den lilla bara dit den stora lyser, och tar hon facklan därifrån hämtar en bubbla honom', async () => {
  const { v, q } = await vidFatet(1), { x, mitt, z0, z1 } = GROTTA.galler, fram = (i: 0 | 1, z: number) => Math.max(-1, Math.min(1, (z - v.hundar[i].z) * 2));
  stall(v, S, x + 1.2, z0);
  stall(v, L, mitt, z0 - 1);
  kor(v, 3, () => [{ z: -1 }, {}]);
  expect(v.hundar[L].z).toBeGreaterThan(z0 - N.strimma - N.mod - 0.4);
  // Hon går längs gallret, och då kan han följa med hela vägen fram.
  expect(kor(v, 4, () => [{ z: -1, x: mitt - v.hundar[L].x }, { z: fram(S, v.hundar[L].z - 1) }], () => v.hundar[L].z < z1 + 1.6)).toBeLessThan(3);
  expect(v.handling(L)).toMatchObject({ typ: 'egen', id: 'gnag', bett: { x: GROTTA.galler.rep[0], z: GROTTA.galler.rep[2] } });
  // Nu springer hon till andra sidan av salen.
  const tid = kor(v, 10, () => [{ z: 1 }, { x: 1 }], () => v.hundar[L].x > x && !v.hundar[L].bubbla);
  expect(tid).toBeLessThan(9);
  expect(q.slocknat).toBe(0);
});
test('fladdermössen skräms bara när de flyger tätt, och den andra svärmen gör det när facklan lyfts', async () => {
  const { v, q } = await vidFatet(2), [a, b] = q.svarm, skall = (): Par => [{ formaga: 1 }, {}];
  stall(v, S, a.x + 1, a.z + 3.4);
  stall(v, L, a.x - 1, a.z + 3);
  expect(kor(v, 2, undefined, () => a.lage === 'virvlar')).toBeLessThan(1.5);
  // Utspridda: skallet biter inte, och en av dem flyger rakt mot lågan.
  kor(v, 0.05);
  const fore = q.kvar;
  kor(v, INST.steg, skall);
  kor(v, 1.2, () => [{}, {}], () => a.lage === 'borta');
  expect(a.lage).toBe('virvlar');
  expect(q.kvar).toBeLessThan(fore - 1.2 - N.mus.kostar * 0.8);
  expect(kor(v, 3, undefined, () => a.samlad > 0.9)).toBeLessThan(2);
  kor(v, INST.steg, skall);
  expect(a.lage).toBe('borta');
  // Den andra flyger inte tätt av sig själv, men facklan lockar ihop dem.
  Object.assign(q, { kvar: 12 });
  stall(v, S, b.x - 1, b.z + 3.4);
  stall(v, L, b.x + 1, b.z + 3);
  kor(v, 2, undefined, () => b.lage === 'virvlar');
  let mest = 0;
  kor(v, 3, () => { mest = Math.max(mest, b.samlad); return [{}, {}]; });
  expect(mest).toBeLessThan(N.mus.tatt + 0.05);
  expect(kor(v, 2, () => [{}, { hallerFormaga: true }], () => b.samlad > 0.9)).toBeLessThan(0.8);
  kor(v, INST.steg, () => [{ formaga: 1 }, { hallerFormaga: true }]);
  expect(b.lage).toBe('borta');
});
test('facklan lyser längre när hon lyfter den, men då brinner den dubbelt så fort', async () => {
  const { v, q } = await vidFatet(1);
  stall(v, S, 3, GROTTA.fat[1][1] - 4);
  kor(v, 0.5);
  const r = q.radie, a = q.kvar;
  kor(v, 1);
  const lugnt = a - q.kvar;
  kor(v, 0.5, () => [{}, { hallerFormaga: true }]);
  const b = q.kvar;
  kor(v, 1, () => [{}, { hallerFormaga: true }]);
  expect((b - q.kvar) / lugnt).toBeCloseTo(N.fort, 1);
  expect(q.radie).toBeGreaterThan(r + 1.5);
});
test('den som börjar efter grottan har redan gått igenom den, och går hon ut i solen igen ställer hon tillbaka facklan', async () => {
  const v = await skapa(vidSkal(3, ['solporten', 'grottan', 'kamelryggar']));
  expect({ over: g(v).over, hog: g(v).hog, del: g(v).del }).toEqual({ over: true, hog: [N.hog, N.hog], del: 3 });
  const { v: w, q } = await vidFatet(0);
  kor(w, 2, () => [{}, { z: 1 }]);
  expect({ tagen: q.tagen, bar: q.bar }).toEqual({ tagen: false, bar: false });
});
