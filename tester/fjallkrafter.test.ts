import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { HOJD, SKALNR, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), S = INST.steg, N = INST.fjall, { S: PLATA, B } = HOJD, f = (v: Varld) => v.egna as Fjallet;
const TRYCK: Styrning = { ...STILLA, formaga: 1 }, HALL: Styrning = { ...STILLA, hallerFormaga: true };
const borja = async (...losta: string[]) => {
  const v = await skapa(vidSkal(SKALNR.kronet, [...lostaFore(bana, SKALNR.kronet), ...losta])), liten = v.med('skall'), stor = v.med('klibb'), hande: string[] = [];
  v.auto[0] = v.auto[1] = false;
  const kor = (sek: number, styr: (n: number) => [liten: Styrning, stor: Styrning], till: () => boolean = () => false) => {
    let t = 0;
    for (let n = 0; t < sek && !till(); t += S, n++) { const [a, o] = styr(n); v.steg(liten === 0 ? [a, o] : [o, a]); hande.push(...v.handelser.splice(0).filter((h) => h.typ.startsWith('fjall:')).map((h) => h.typ.slice(6))); }
    return t;
  };
  return { v, liten, stor, kor, hande, rulle: f(v).rulle, choklad: f(v).choklad };
};
/** Den stora rullar ihop sig på krönet, och den lilla puttar. */
const putta = (q: Awaited<ReturnType<typeof borja>>) => {
  const { v, liten, stor, kor, rulle } = q, [x, y, z] = rulle.d.topp;
  stall(v, stor, x, z + 0.3, y), stall(v, liten, x - 2.2, z, y);
  kor(1.5, (n) => [STILLA, n ? STILLA : TRYCK], () => rulle.lage === 'vickar' && rulle.tid > 0.5);
  stall(v, liten, x, z + 1.35, y);
  kor(0.5, (n) => [n ? STILLA : TRYCK, STILLA], () => rulle.lage === 'rullar');
};

test('snörullen: bollen växer i högarna och går rakt igenom vallen', async () => {
  const q = await borja(), { rulle, kor, hande, v } = q;
  putta(q);
  kor(6, () => [STILLA, rulle.kompis(v.med('klibb'), STILLA) ?? STILLA], () => rulle.klar);
  expect(hande.filter((h) => ['ihop', 'puttar', 'vaxer', 'genom', 'forliten'].includes(h))).toEqual(['ihop', 'puttar', 'vaxer', 'vaxer', 'vaxer', 'genom']);
  expect(rulle.r).toBeGreaterThan(1.2);
  kor(1, () => [STILLA, STILLA]);
  expect(v.hundar[v.med('klibb')].z).toBeLessThan(-387);
});
test('snörullen: den som inte styr får en för liten boll, men efter tre försök ger vallen med sig ändå', async () => {
  const q = await borja(), { rulle, kor, hande } = q;
  for (let k = 0; k < 4 && !rulle.klar; k++) { putta(q); kor(6, () => [STILLA, STILLA], () => rulle.klar || rulle.lage === 'dalar'); kor(1.2, () => [STILLA, STILLA]); }
  expect(hande.filter((h) => h === 'forliten').length).toBe(3);
  expect(rulle.klar).toBe(true);
});
test('snörullen: den stora kan resa sig igen, och ingen av dem kommer förbi vallen ensam', async () => {
  const q = await borja(), { rulle, kor, v, stor, liten } = q, [x, y, z] = rulle.d.topp;
  stall(v, stor, x, z, y), stall(v, liten, 0, -376, PLATA + 1.6);
  kor(1.4, (n) => [STILLA, n ? STILLA : TRYCK]);
  expect(v.hundar[stor].ombord).toBe('vallen');
  kor(0.8, (n) => [STILLA, n ? STILLA : { ...STILLA, hopp: 1 }]);
  expect([v.hundar[stor].ombord, rulle.lage]).toEqual(['', 'vantar']);
  for (const i of [0, 1] as const) for (const x0 of [-12, -6, 0, 4, 9, 12]) {
    stall(v, i, x0, -383.6, PLATA), stall(v, i ? 0 : 1, 3, -376.5, PLATA + 1.4);
    kor(1.5, (n) => { const s = { ...STILLA, z: -1, hopp: n % 25 === 5 ? 1 : 0 }; return i === liten ? [s, STILLA] : [STILLA, s]; });
    expect(v.hundar[i].z, `hund ${i} vid ${x0}`).toBeGreaterThan(-385);
  }
  // Den som ändå har kommit över hämtas tillbaka.
  stall(v, liten, 3, -388, PLATA);
  expect(bana.moment.find((m) => m.id === 'vallen')!.fel!(v, liten)).toBe(true);
});
test('chokladen: den lilla blir varm och kvick, isen smälter där den står och fryser till igen om ingen drar', async () => {
  const q = await borja('vallen'), { choklad: c, kor, v, stor, liten, hande } = q, { rem, mugg, is, rep } = c.d;
  // Utan värmen händer ingenting med isen, och släden går inte att hoppa upp på.
  stall(v, liten, is[0][0] - 0.95, is[0][1], PLATA), stall(v, stor, rep[0], rep[2], PLATA);
  kor(3, () => [STILLA, HALL]);
  expect(c.is).toEqual([1, 1, 1]);
  expect(f(v).slade.vid(v.hundar[liten])).toBe(false);
  // Den stora tippar termosen, den lilla dricker.
  kor(0.3, () => [STILLA, STILLA]);
  stall(v, stor, rem[0], rem[2], PLATA), stall(v, liten, mugg[0] + 0.8, mugg[2] + 0.3, PLATA);
  kor(3, () => [STILLA, HALL], () => c.mugg >= 1);
  kor(1, (n) => [n ? STILLA : TRYCK, STILLA], () => c.varm > 0);
  expect(c.varm).toBeGreaterThan(5);
  expect(f(v).kraft(liten)).toEqual({ fart: N.choklad.fart });
  expect(f(v).kraft(stor)).toBe(null);
  // Runt alla tre klumparna. Ingen drar, så allt fryser igen, och den lilla svalnar.
  for (const [k, [x, z]] of is.entries()) stall(v, liten, k === 1 ? x + 0.75 : x + Math.sign(x - is[1][0]) * 0.95, k === 1 ? z - 0.55 : z, PLATA), kor(1.2, () => [STILLA, STILLA], () => c.is[k] < 0.05);
  expect(c.mjuk).toBe(true);
  stall(v, liten, -6, -387.4, PLATA);
  kor(7, () => [STILLA, STILLA]);
  expect(c.is.every((s) => s > N.choklad.mjuk)).toBe(true);
  expect(hande).toContain('fryser'), expect(hande).toContain('svalnat');
  expect(c.klar).toBe(false);
});
test('två datorhundar klarar vallen och chokladen från alla håll, i alla roller', async () => {
  let s = 7; const slump = () => ((s = (s * 48271) % 2147483647), s / 2147483647), fel: string[] = [];
  for (const [losta, z0, z1, klar, max] of [[[], -384, -380, 'vallen', 24], [['vallen', 'lavinen', 'liften'], -832.2, -818, 'chokladen', 26]] as [string[], number, number, string, number][]) for (const dator of [-1, 0, 1]) for (let n = 0; n < 8; n++) {
    const v = await skapa(vidSkal(SKALNR.kronet, [...lostaFore(bana, SKALNR.kronet), ...losta])), k = [new Kompis(dator !== 0), new Kompis(dator !== 1)];
    const p = [0, 1].map(() => [slump() * 22 - 11, z0 + slump() * (z1 - z0)]);
    if (f(v).runt().some(([x, z, r]) => p.some((q) => Math.hypot(q[0] - x, q[1] - z) < r + 0.6)) || v.bana.skalar.some((q) => p.some((w) => Math.hypot(w[0] - q.x, w[1] - q.z) < 1.8)) || Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) < 1) { n--; continue; }
    p.forEach((q, i) => stall(v, i as 0 | 1, q[0], q[1], PLATA));
    let t = 0;
    for (; t < max && !f(v).losta().includes(klar); t += S) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    if (t >= max) fel.push(`${klar} dator ${dator} från ${JSON.stringify(p.map((q) => q.map(Math.round)))}: ${JSON.stringify(v.hundar.map((h) => [h.x, h.y, h.z].map((q) => +q.toFixed(1))))} ${f(v).choklad.is.map((q) => q.toFixed(1))} varm ${f(v).choklad.varm.toFixed(1)}`);
  }
  expect(fel).toEqual([]);
}, 240000);
test('från toppen är allt redan gjort, och en gammal sparning vid släden går att spela vidare', async () => {
  const v = await skapa(vidSkal(SKALNR.toppen, lostaFore(bana, SKALNR.toppen)));
  expect([f(v).rulle.klar, f(v).choklad.klar, f(v).slade.lage]).toEqual([true, true, 'framme']);
  const w = await skapa(vidSkal(SKALNR.kronet, ['gondolen']));
  expect([f(w).rulle.lage, w.moment()!.id]).toEqual(['vantar', 'vallen']);
  expect(B).toBeGreaterThan(PLATA);
});
