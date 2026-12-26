import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore, skalX } from '../src/regler/bana';
import { Fjallet } from '../src/regler/fjallet';
import { flackkant, innanfor, type Isflack } from '../src/regler/isflackar';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Byggare } from '../src/regler/tillagg';
import type { Varld } from '../src/regler/varld';
import { ELDEN, FJALL, GRANAR, HOJD, LYKTOR, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { medKompis, spelare, stall } from './spela';

/** Isfläckarna på Norrskensfjället: den som rör en glider rakt fram och går inte att styra förrän den är av den. */
const { skapa, vidSkal } = spelare(bana), glid = (v: Varld) => (v.egna as Fjallet).flackar;
/** En värld vid skålen närmast fläcken. Snögubbens huvud har redan flugit hem, så att den stora isplätten är som de andra. */
const vid = (q: Isflack) => { const n = bana.skalar.reduce((a, s, k) => (Math.abs(s.z - q.z) < Math.abs(bana.skalar[a].z - q.z) ? k : a), 0); return skapa(vidSkal(n, [...lostaFore(bana, n), 'kulan'])); };
const spak = (x: number, z: number, mer: Partial<Styrning> = {}): Styrning => ({ ...STILLA, x, z, ...mer });
const styr = (i: number, s: Styrning) => (i ? [STILLA, s] : [s, STILLA]) as [Styrning, Styrning];
/** Ställer hunden bredvid fläcken, vänd mot den åt vinkeln a, och den andra ur vägen. */
function bredvid(v: Varld, i: 0 | 1, q: Isflack, a: number) {
  const dx = Math.sin(a), dz = Math.cos(a);
  let ut = 0;
  while (innanfor(q, q.x - dx * ut, q.z - dz * ut) > -0.6) ut += 0.05;
  const van = v.hundar[i ? 0 : 1];
  stall(v, i, q.x - dx * ut, q.z - dz * ut, q.y);
  if (Math.hypot(van.x - q.x, van.z - q.z) < Math.max(q.b, q.d) + 2) stall(v, i ? 0 : 1, q.x > 0 ? -12.5 : 12.5, q.z, q.y);
  return [dx, dz] as const;
}
const STOR = FJALL.flackar.find((q) => q.y === HOJD.TOPP && q.b > 2.5)!;

test.each([0, 1] as const)('hund %i glider rakt fram över isen, och spaken gör ingenting förrän den är av', async (i) => {
  const v = await vid(STOR), h = v.hundar[i];
  bredvid(v, i, STOR, Math.PI);
  let n = 0;
  while (!glid(v).nu[i] && n++ < 60) v.steg(styr(i, spak(0, -1)));
  const { x, z } = h;
  for (n = 0; glid(v).nu[i] && n < 200; n++) {
    v.steg(styr(i, spak(1, 0.4, { hopp: n % 20 === 9 ? 1 : 0 })));
    if (glid(v).nu[i]) expect({ sida: Math.abs(h.x - x) < 0.03, fram: h.vz < -4 }).toEqual({ sida: true, fram: true });
  }
  expect(z - h.z).toBeGreaterThan(STOR.d * 1.7);
  expect(innanfor(STOR, h.x, h.z)).toBeLessThan(0.05);
  // På snön igen lyder den direkt.
  for (n = 0; n < 40; n++) v.steg(styr(i, spak(1, 0)));
  expect(h.vx).toBeGreaterThan(6.5);
});
test('från alla håll, på alla fläckar och med båda hundarna kommer man av igen på fast mark', async () => {
  for (const q of FJALL.flackar) {
    const v = await vid(q);
    for (const i of [0, 1] as const) for (let k = 0; k < 12; k++) {
      const h = v.hundar[i], [dx, dz] = bredvid(v, i, q, (k * Math.PI) / 6);
      for (let n = 0; n < 5; n++) v.steg([STILLA, STILLA]);
      // Där det står något i vägen, eller där hunden hamnade i luften, börjar ingen.
      if (!h.paMarken || h.ombord || Math.abs(h.y - q.y) > 1.6) continue;
      let pa = 0, n = 0;
      // Intill en skål stannar hunden och dricker en stund först.
      for (; n < 220 && ((n < 80 && !pa) || glid(v).nu[i]); n++) {
        v.steg(styr(i, glid(v).nu[i] || pa ? STILLA : spak(dx, dz)));
        if (glid(v).nu[i]) pa++;
      }
      for (let m = 0; m < 30; m++) v.steg([STILLA, STILLA]);
      expect({ q: [q.x, q.z], i, k, av: !glid(v).nu[i], pa: h.paMarken, bubbla: h.bubbla, ombord: h.ombord, hojd: Math.abs(h.y - q.y) < 1.7 }).toEqual({ q: [q.x, q.z], i, k, av: true, pa: true, bubbla: 0, ombord: '', hojd: true });
    }
  }
}, 240000);
test.each([0, 1] as const)('hund %i som tar stopp mot något står still en stund, och skjuter sedan ifrån åt vilket håll den vill', async (i) => {
  const v = await vid(STOR), h = v.hundar[i];
  (v.egna as unknown as { bygg: Byggare }).bygg.block({ typ: 'osynlig', x: STOR.x, z: STOR.z, b: 3, d: 0.6, topp: STOR.y + 2, h: 2 });
  bredvid(v, i, STOR, Math.PI);
  let still = 0;
  for (let n = 0; n < 90; n++) {
    const z = h.z;
    v.steg(styr(i, n < 45 ? spak(0, -1) : STILLA));
    if (n > 30 && Math.abs(z - h.z) < 0.002) still++;
  }
  expect({ still: still > 20, pa: innanfor(STOR, h.x, h.z) > 0.5 }).toEqual({ still: true, pa: true });
  const { z } = h;
  for (let n = 0; n < 40; n++) v.steg(styr(i, spak(1, 0)));
  expect({ at: h.vx > 5, rakt: Math.abs(h.z - z) < 0.4 }).toEqual({ at: true, rakt: true });
  for (let n = 0; n < 90; n++) v.steg(styr(i, STILLA));
  expect(innanfor(STOR, h.x, h.z)).toBeLessThan(0);
});
test('den som står för långt från vännen bromsas mjukt på isen, och sitter aldrig fast', async () => {
  const v = await vid(STOR), h = v.hundar[1];
  bredvid(v, 1, STOR, Math.PI);
  // Vännen står kvar nere på åsen.
  stall(v, 0, STOR.x, STOR.z + INST.isarMax - 0.6, HOJD.AS);
  for (let n = 0; n < 120; n++) v.steg(styr(1, spak(0, -1)));
  expect(Math.hypot(h.vx, h.vz)).toBeLessThan(0.5);
  for (let n = 0; n < 60; n++) v.steg(styr(1, spak(0, 1)));
  expect(h.vz).toBeGreaterThan(5);
});
test('en liten fläck går att hoppa över', async () => {
  const q = FJALL.flackar.filter((f) => f.d < 1.15 && Math.abs(f.x) < 9)[0], v = await vid(q), h = v.hundar[1];
  stall(v, 1, q.x, q.z + q.d + 2.6, q.y);
  let glider = false;
  for (let n = 0; n < 70; n++) {
    v.steg(styr(1, spak(0, -1, { hopp: h.z < q.z + q.d + 0.75 && h.paMarken && h.z > q.z ? 1 : 0 })));
    glider ||= !!glid(v).nu[1];
  }
  expect({ glider, forbi: h.z < q.z - q.d }).toEqual({ glider: false, forbi: true });
});
test('fläckarna är både stora och små, och ligger aldrig där man ska stå, vid en skål eller nära en kant', async () => {
  const { flackar, repplatser, bagar, slunga, propp, snogubbe, slade, isbitar, kanor } = FJALL;
  expect(flackar.filter((q) => q.b > 2.5).length).toBeGreaterThanOrEqual(4);
  expect(flackar.filter((q) => q.b < 1.6).length).toBeGreaterThanOrEqual(7);
  const fria: [string, number, number, number][] = [
    ['starten', bana.start[0], bana.start[2], 3], ...bana.skalar.map((s): [string, number, number, number] => ['skålen', skalX(s), s.z, 2.4]), ['snögubben', snogubbe.x, snogubbe.z, snogubbe.r + 1.5], ['elden', ELDEN[0], ELDEN[2], 2],
    ...repplatser.flatMap((r): [string, number, number, number][] => [['stolpen', r.stolpe[0], r.stolpe[2], 1.6], ['svingen', r.sving!.fran[0], r.sving!.fran[2], 1.4]]), ...bagar.flatMap((q): [string, number, number, number][] => [['knuten', q.knut[0], q.knut[2], 2], ['stjärnan', q.stjarna[0], q.stjarna[2], 2]]),
    ['slungan', slunga.mitt[0], slunga.mitt[2], slunga.r + 0.4], ...propp.hogar.map(([x, , z]): [string, number, number, number] => ['högen', x, z, 1.6]), ['repet i proppen', propp.anda[0], propp.anda[2], 1.8], ...isbitar.map((q): [string, number, number, number] => ['isblocket', q.x, q.z, 3]),
    ...kanor.flatMap((q): [string, number, number, number][] => [['kanan', q.vag[0][0], q.vag[0][2], 1.2], ['kanans slut', q.vag.at(-1)![0], q.vag.at(-1)![2], 1.6]]), ['släden', slade.x, slade.z, 3.2], ['landningen', slade.av[0][0], slade.av[0][2], 2], ['landningen', slade.av[1][0], slade.av[1][2], 2], ['släden på toppen', slade.slut[0], slade.slut[2], 2.4],
    ...[-1, 1].map((s): [string, number, number, number] => ['halsduken', s * 2.4, -1142, 2.6]), ...LYKTOR.map(([x, , z]): [string, number, number, number] => ['lyktan', x, z, 0.4]), ...GRANAR.map(([x, , z]): [string, number, number, number] => ['granen', x, z, 0.8]),
  ];
  const nara: string[] = [];
  for (const q of flackar) {
    for (const [vad, x, z, r] of fria) if (innanfor(q, x, z) > -r * 0.9 && Math.hypot(x - q.x, z - q.z) < Math.max(q.b, q.d) + r + 1) {
      // Närmaste punkten på kanten, räknad runt om.
      const d = Math.min(...Array.from({ length: 72 }, (_, k) => { const a = (k / 72) * Math.PI * 2, u = Math.cos(a) * q.b * flackkant(q, a), w = Math.sin(a) * q.d * flackkant(q, a), c = Math.cos(q.vrid ?? 0), s = Math.sin(q.vrid ?? 0); return Math.hypot(q.x + u * c + w * s - x, q.z - u * s + w * c - z); }));
      if (d < r || innanfor(q, x, z) > 0) nara.push(`${vad} (${x}, ${z}) är ${d.toFixed(2)} m från fläcken vid (${q.x}, ${q.z}), minst ${r}`);
    }
  }
  expect(nara).toEqual([]);
  // Tre meter snö bortom kanten åt alla håll, så att man hinner svänga.
  const mark = (x: number, z: number, y: number) => bana.block.some((b) => b.typ === 'osynlig' && Math.abs(b.topp - y) < 3.1 && (b.rund ? Math.hypot(x - b.x, z - b.z) < b.b / 2 : Math.abs(x - b.x) <= b.b / 2 + 0.01 && Math.abs(z - b.z) <= b.d / 2 + 0.01));
  const kanter: string[] = [];
  for (const q of flackar) for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8, dx = Math.sin(a), dz = Math.cos(a);
    let ut = 0;
    while (innanfor(q, q.x + dx * ut, q.z + dz * ut) > 0) ut += 0.05;
    for (let e = 0; e <= 2.5; e += 0.25) if (Math.abs(q.x + dx * (ut + e)) < 13.6 && !mark(q.x + dx * (ut + e), q.z + dz * (ut + e), q.y)) { kanter.push(`(${q.x}, ${q.z}) mot ${k * 22.5}°: ingen mark ${e} m bort`); break; }
  }
  expect(kanter).toEqual([]);
});
test.each([0, 1] as const)('datorn som hund %i spelar hela kapitlet med isfläckarna', async (dator) => {
  const { v } = await medKompis(bana, dator);
  expect({ klar: v.klar, moment: v.moment()?.id }).toEqual({ klar: true, moment: undefined });
}, 240000);
test('hundarna halkar också när de bara springer genom kapitlet', async () => {
  const typer = new Set<string>();
  await spelare(bana).spela({ sekunder: 60, varje: (v) => { for (const h of v.handelser) typer.add(h.typ); v.handelser.length = 0; } });
  expect([...typer].filter((t) => t === 'fjall:halkar' || t === 'fjall:avisen').sort()).toEqual(['fjall:avisen', 'fjall:halkar']);
}, 240000);

test('allt som ser ut som is är halt: på den blå isen glider den som släpper spaken flera meter, men det går att svänga', async () => {
  const v = await skapa(vidSkal(1, [...lostaFore(bana, 1), 'proppen'])), q = v.egna as Fjallet;
  for (const i of [0, 1] as const) {
    const h = v.hundar[i], fart = () => Math.hypot(h.vx, h.vz);
    const spring = (n: number, s: Styrning) => { for (let k = 0; k < n; k++) v.steg(styr(i, s)); };
    stall(v, i ? 0 : 1, -11, -84, HOJD.T);
    // I den andra tunneln, tvärs över golvet.
    stall(v, i, 5.6, -118, HOJD.R2);
    expect(q.hal(h)).toBe(true);
    spring(45, spak(-1, 0));
    const x = h.x, full = fart();
    expect(full).toBeGreaterThan(4);
    spring(20, STILLA);
    // Efter en tredjedels sekund har den nästan all fart kvar. På snö står den stilla då.
    expect(fart()).toBeGreaterThan(full * 0.7);
    spring(70, STILLA);
    expect(x - h.x).toBeGreaterThan(2.5);
    // Till skillnad från på den turkosa isen går det att svänga.
    stall(v, i, 5.6, -118, HOJD.R2);
    spring(40, spak(-1, 0));
    const z = h.z;
    spring(40, spak(0, 1));
    expect(h.z - z).toBeGreaterThan(0.8);
  }
});
