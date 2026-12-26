import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { fabrik } from '../src/regler/fabriken';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { data, godisfabriken as bana } from '../src/varldar/godisfabriken';
import { mot, spelare, stall } from './spela';

// Alla ben i Godisfabriken syns från början, och vart och ett av dem går att ta med vanliga steg och hopp.
const { skapa, vidSkal, spela } = spelare(bana), [E, K] = [0, 1] as const;
const vid = async (n: number, ...mer: string[]) => skapa(vidSkal(n, [...lostaFore(bana, n), ...mer]));
type Plats = { i: 0 | 1; x: number; y: number; z: number };

test('inget ben är gömt: det enda som måste komma fram är det som syns i magen, i röret, på kroken och under locket', async () => {
  expect(bana.godis.length).toBe(85);
  expect(bana.ben.length).toBe(3);
  const v = await vid(0), { maskin, fynd } = fabrik(v).data;
  bana.godis.forEach((g, n) => expect({ n, dold: !!(g.egen || g.under), syns: v.finns('godis', n) || maskin.regn.includes(n) }).toEqual({ n, dold: false, syns: true }));
  expect(maskin.regn.length).toBe(8);
  expect([0, 1, 2].filter((n) => !v.finns('ben', n) || bana.ben[n].egen)).toEqual([fynd.ror.ben, fynd.krok.ben, fynd.lock.ben]);
});

test('inget ben ligger skymt bakom en sak, sett från spelets kamera', () => {
  // Kameran står ungefär så här långt bakom och ovanför. En sak skymmer om linjen från benet till kameran går genom den.
  bana.godis.forEach((g, n) => {
    const kam = [g.x * 0.5, g.y + 6.8, g.z + 15], skymmer = data.prylar.filter((q) => {
      const u = (q.z - g.z) / 15, bredvid = Math.abs(g.x + (kam[0] - g.x) * u - q.x);
      return u > 0 && u < 1 && Math.abs(q.y - g.y) < 2 && bredvid < q.r + 0.1 && g.y + 6.8 * u < q.y + q.h;
    }).map((q) => q.sort);
    expect({ n, x: g.x, z: g.z, skymmer }).toEqual({ n, x: g.x, z: g.z, skymmer: [] });
  });
});
test('varje ben går att ta', async () => {
  // Först det som två hundar tar när de bara spelar, och varje plats på golvet där de har gått.
  const gatt: Plats[] = [];
  const { v: hela } = await spela({ varje: (w) => { if (w.stegNr % 6 === 0) ([E, K] as const).forEach((i) => { const h = w.hundar[i]; if (h.paMarken && !h.ombord && !h.bubbla) gatt.push({ i, x: h.x, y: h.y, z: h.z }); }); } });
  expect(hela.klar).toBe(true);
  const tagna = new Set(hela.godis), sen = (n: number) => bana.moment.filter((m) => m.z > (bana.skalar[n + 1]?.z ?? -1031)).map((m) => m.id);
  /** Klon: den lilla styr, och den stora hänger i den. */
  const klon = async (n: number) => {
    const v = await vid(1, 'skopor', 'lak1', 'lak2'), f = fabrik(v), { klo } = f, g = bana.godis[n];
    klo.kula.nr = g.z > -155 ? 0 : 1;
    klo.kula.inne = true;
    stall(v, K, g.z > -155 ? 0 : -1, g.z > -155 ? -143 : -156, g.z > -155 ? 3 : 1.5);
    let grep = false;
    for (let s = 0; s < 20 / INST.steg && !v.godis.has(n); s++) {
      const k = v.hundar[K], mal = klo.klo.har ? g : k, h = klo.klo, dx = mal.x - h.x - (h.har ? h.gx : 0), dz = mal.z - h.z - (h.har ? h.gz : 0);
      const tryck = !h.har && h.lage === 'fri' && Math.hypot(dx, dz) < 0.3;
      grep ||= h.har;
      v.steg([{ ...STILLA, x: Math.max(-1, Math.min(1, dx)), z: Math.max(-1, Math.min(1, dz)), formaga: +tryck }, STILLA]);
    }
    return grep && v.godis.has(n);
  };
  /** Från en plats där hundarna har gått, runt det som står i vägen och fram till benet. */
  const ga = async (v: Varld, n: number, i: 0 | 1, p: Plats) => {
    const g = bana.godis[n], h = v.hundar[i];
    stall(v, i, p.x, p.z, p.y);
    stall(v, i ? E : K, p.x + (p.x > 0 ? -2 : 2), p.z + 3, p.y);
    let vag: [number, number, number][] = [];
    for (let s = 0; s < 14 / INST.steg && !v.godis.has(n); s++) {
      if (s % 45 === 0) vag = v.omvag(i, g, true) ?? [];
      while (vag.length && Math.hypot(vag[0][0] - h.x, vag[0][1] - h.z) < 0.4) vag.shift();
      const [x, z, y] = vag[0] ?? [g.x, g.z, h.y], nara = Math.hypot(g.x - h.x, g.z - h.z) < 1;
      const styr: Styrning = mot(v, i, x, z, y > h.y + 0.3 || (nara && g.y > h.y + 1 && s % 40 === 0));
      v.steg(i ? [STILLA, styr] : [styr, STILLA]);
    }
    return v.godis.has(n);
  };
  const kvar: string[] = [];
  for (const [n, g] of bana.godis.entries()) {
    if (tagna.has(n)) continue;
    if (g.y > 5 && g.z < -145 && g.z > -168) {
      if (!(await klon(n))) kvar.push(`${n} i klon`);
      continue;
    }
    // De närmaste platserna där någon har gått på samma golv.
    const skal = bana.skalar.filter((q) => q.z > g.z + 1).length - 1, v = await vid(Math.max(0, skal), ...sen(Math.max(0, skal)));
    // I rutschkanan kommer man uppifrån.
    const kana = g.z < -244 && g.z > -256, nara = ([E, K] as const).flatMap((i) => gatt.filter((p) => p.i === i && (kana ? p.z > -243 && p.y > 2.9 : p.y < g.y + 0.2 && p.y > g.y - 1.6)).sort((a, b) => Math.hypot(a.x - g.x, a.z - g.z) - Math.hypot(b.x - g.x, b.z - g.z)).slice(0, 1));
    let ok = false;
    for (const p of nara) ok ||= await ga(v, n, p.i, p);
    if (!ok) kvar.push(`${n} vid ${[g.x, g.y, g.z].map((q) => q.toFixed(1))} från ${nara.map((p) => [p.i, p.x, p.y, p.z].map((q) => q.toFixed(1)).join()).join(' | ')} slut ${v.hundar.map((h) => [h.x, h.y, h.z].map((q) => q.toFixed(1)).join())}`);
  }
  expect(kvar).toEqual([]);
}, 60000);
