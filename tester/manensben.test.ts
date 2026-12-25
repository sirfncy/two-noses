import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { Kompis } from '../src/regler/kompis';
import type { Rymd } from '../src/regler/rymd';
import type { Varld } from '../src/regler/varld';
import { DALEN, HOPP, manen as bana, PLANET, RAVINEN } from '../src/varldar/manen';
import { mot, spelare, stall } from './spela';

// Alla ben på månen syns från början, och vart och ett av dem går att ta med vanliga steg och hopp.
const { skapa, vidSkal, spela } = spelare(bana), [E, K] = [0, 1] as const, R = (v: Varld) => v.egna as Rymd;
type Plats = { i: 0 | 1; x: number; y: number; z: number };
const par = (i: 0 | 1, a: Styrning, b: Styrning = STILLA): [Styrning, Styrning] => (i ? [b, a] : [a, b]);

test('inget ben är gömt', async () => {
  const v = await skapa();
  expect([bana.godis.length, bana.ben.length]).toEqual([85, 3]);
  expect(bana.godis.flatMap((g, n) => (g.dold || g.under || g.jord || !v.finns('godis', n) ? [n] : []))).toEqual([]);
  expect(bana.ben.filter((g, n) => g.under || !v.finns('ben', n))).toEqual([]);
});

test('varje ben går att ta', async () => {
  // Först det som två hundar tar när de bara spelar, och varje plats på marken där de har gått.
  const gatt: Plats[] = [];
  const { v: hela } = await spela({ extra: true, varje: (w) => { if (w.stegNr % 6 === 0) ([E, K] as const).forEach((i) => { const h = w.hundar[i]; if (h.paMarken && !h.ombord && !h.bubbla && h.y > -0.1) gatt.push({ i, x: h.x, y: h.y, z: h.z }); }); } });
  expect({ klar: hela.klar, ben: [...hela.ben].sort() }).toEqual({ klar: true, ben: [0, 1, 2] });
  const tagna = new Set(hela.godis), kvar: string[] = [];
  /** Vid skålen före benet, med allt bakom den löst, och det som ligger före benet också. */
  const vid = async (n: number, till = true) => {
    const { z } = bana.godis[n], skal = Math.max(0, bana.skalar.filter((q) => q.z > z).length - 1);
    return skapa(vidSkal(skal, [...new Set([...lostaFore(bana, skal), ...(till ? bana.moment.filter((m) => m.z > z).map((m) => m.id) : [])])]));
  };
  /** Från en plats där hunden har gått, runt det som står i vägen och fram till benet. */
  const ga = async (n: number, p: Plats) => {
    const v = await vid(n), g = bana.godis[n], { i } = p, h = v.hundar[i];
    v.auto[0] = v.auto[1] = false;
    stall(v, i ? E : K, p.x + (p.x > 0 ? -2 : 2), p.z + 1, p.y);
    stall(v, i, p.x, p.z, p.y);
    let vag: [number, number, number][] = [];
    for (let s = 0; s < 14 / INST.steg && !v.godis.has(n); s++) {
      if (s % 45 === 0) vag = v.omvag(i, g, true) ?? [];
      while (vag.length && Math.hypot(vag[0][0] - h.x, vag[0][1] - h.z) < 0.4) vag.shift();
      const [x, z, y] = vag[0] ?? [g.x, g.z, h.y], nara = Math.hypot(g.x - h.x, g.z - h.z) < 2.6;
      v.steg(par(i, mot(v, i, x, z, y > h.y + 0.3 || (nara && g.y > h.y + 1 && s % 30 === 0))));
    }
    return v.godis.has(n);
  };
  /** Två som kan det spelar från skålen, och den ena gör något eget när `eget` svarar. */
  const ihop = async (n: number, i: 0 | 1, eget: (v: Varld, s: Styrning) => Styrning | null, sek = 70) => {
    const v = await vid(n, false), k = [new Kompis(true), new Kompis(true)];
    for (let s = 0; s < sek / INST.steg && !v.godis.has(n); s++) { const b = k.map((q, h) => q.las(v, h as 0 | 1)) as [Styrning, Styrning]; b[i] = eget(v, b[i]) ?? b[i]; v.steg(b); }
    return v.godis.has(n);
  };
  const klam = (x: number) => Math.max(-1, Math.min(1, x));
  for (const [n, g] of bana.godis.entries()) {
    if (tagna.has(n)) continue;
    let ok = false;
    // I dalen kör de bilen, över bruset åker de tefatet, och på planeten springer man dit. Kåda styr.
    if (g.egen) ok = g.z > DALEN.bak ? await ihop(n, K, (v, s) => (v.hundar[K].ombord === 'bilen' ? { ...s, x: klam((g.x - R(v).bilen.x) * 0.9) } : null)) : await ihop(n, E, (v, s) => { const p = R(v).planet, a = Math.atan2(g.x - PLANET.x, g.y - PLANET.y); return p.pa[E] && Math.abs(p.z - g.z) < 0.1 && p.resa >= 1 ? { ...s, x: klam((a - p.hund[E].v) * 3), z: 0, hopp: 0 } : null; }, 90);
    // Vid hoppbanan hoppar Echo ut till stenen vid sidan om, och tillbaka.
    else if (g.z < RAVINEN.fram && g.z > RAVINEN.bak) ok = await ihop(n, E, (v, s) => { const h = v.hundar[E], q = R(v).hopp, fran = HOPP[g.z > -90 ? 1 : 5], pa = Math.hypot(h.x - g.x, h.z - g.z); return q.natt >= (g.z > -90 ? 1 : 5) && pa < 7.5 && h.z < fran.z + 2.5 ? { ...s, ...mot(v, E, g.x, g.z, true) } : null; });
    // En hög båge över en krater: ta sats, hoppa på kanten och simma i luften.
    if (!ok && g.y > 2) {
      const v = await vid(n), kant = bana.block.filter((b) => b.typ === 'mark' && b.z - b.d / 2 > g.z).map((b) => b.z - b.d / 2).sort((a, b) => a - b)[0];
      v.auto[0] = v.auto[1] = false;
      stall(v, E, g.x + 3, kant + 6), stall(v, K, g.x, kant + 5);
      for (let s = 0; s < 4 / INST.steg && !v.godis.has(n); s++) { const h = v.hundar[K]; v.steg([STILLA, { ...mot(v, K, g.x, g.z - 6), hopp: h.z < kant + 0.9 ? 1 : 0, hallerHopp: h.z < kant + 0.9 }]); }
      ok = v.godis.has(n);
    }
    const nara = ([E, K] as const).flatMap((i) => gatt.filter((p) => p.i === i && p.y < g.y + 0.2 && p.y > g.y - 3.2).sort((a, b) => Math.hypot(a.x - g.x, a.z - g.z) - Math.hypot(b.x - g.x, b.z - g.z)).slice(0, 1));
    for (const p of nara) ok ||= await ga(n, p);
    if (!ok) kvar.push(`${n} vid ${[g.x, g.y, g.z].map((q) => q.toFixed(1))} från ${nara.map((p) => [p.i, p.x, p.y, p.z].map((q) => q.toFixed(1)).join()).join(' | ')}`);
  }
  expect(kvar).toEqual([]);
}, 120000);
