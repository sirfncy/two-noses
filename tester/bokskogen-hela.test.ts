import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore, skalX } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { iSkogen } from '../src/regler/skogen';
import { STILLA } from '../src/regler/styrning';
import type { Sparat, Varld } from '../src/regler/varld';
import { bokskogen, SKOGEN } from '../src/varldar/bokskogen';
import { medKompis, spelare } from './spela';

/** Hela kapitlet från början till slut. Reglerna var för sig testas i bokskogen.test.ts. */
const { skapa, vidSkal, spela } = spelare(bokskogen);
const skal = (n: number) => vidSkal(n, lostaFore(bokskogen, n));
const [LITEN, STOR] = [0, 1] as const;

test('två hundar klarar hela kapitlet utan att ugglan ser dem', async () => {
  const tider: Record<string, number> = {}, hande: Record<string, number> = {};
  let sist = '';
  const r = await spela({ varje: (v) => {
    const m = v.moment()?.id ?? 'slut';
    if (m !== sist) tider[(sist = m)] = Math.round(v.stegNr * INST.steg);
    for (const h of v.handelser.splice(0)) hande[h.typ] = (hande[h.typ] ?? 0) + 1;
  } });
  console.log(tider);
  expect({ klar: r.v.klar, moment: r.moment, lage: r.lage }).toMatchObject({ klar: true });
  expect(hande['skog:sedd'] ?? 0).toBe(0);
  expect([hande['skog:lianen'], hande['skog:ljus'], hande['skog:kronan'], hande['skog:haller'], hande['skog:knutloss'], hande['skog:port'], hande['skog:ormbunke'], hande['skog:landat']]).toEqual([1, 1, 1, 1, 3, 2, 1, 1]);
  // Ingen ramlar i på vägen.
  expect(hande.plums ?? 0).toBe(0);
});
test('två hundar hittar alla tre guldbenen', async () => {
  const r = await spela({ extra: true });
  expect({ klar: r.v.klar, moment: r.moment, ben: [...r.v.ben].sort() }).toEqual({ klar: true, moment: undefined, ben: [0, 1, 2] });
});
test('en hund ensam klarar ingen av öarna', async () => {
  for (const [n, slut] of [[0, SKOGEN.PORT.z], [1, -120], [2, -206], [3, SKOGEN.uggla.z]]) for (const bara of [LITEN, STOR]) {
    const r = await spela({ bara, sparat: skal(n), sekunder: 45 });
    expect({ n, bara, kvar: r.v.hundar[bara].z > slut, klar: r.v.klar }).toEqual({ n, bara, kvar: true, klar: false });
  }
});
test('samma spel ger exakt samma resultat', async () => {
  const [a, b] = [await spela({ sekunder: 110 }), await spela({ sekunder: 110 })], bild = (v: Varld) => { const s = iSkogen(v); return JSON.stringify([v.hundar, s.uggla.t, s.par.map((p) => p.svarmar.map((q) => [q.x, q.y, q.z])), s.stigar.map((q) => q.hattar.map((h) => h.niva))]); };
  expect(bild(a.v)).toBe(bild(b.v));
});
test('varje vattenskål går att spara vid och fortsätta från', async () => {
  const spar: Sparat[] = [];
  let sist = 0;
  await spela({ varje: (v) => { if (v.skal !== sist) { sist = v.skal; spar.push(JSON.parse(JSON.stringify(v.sparning()))); } } });
  expect(spar.length).toBe(bokskogen.skalar.length - 1);
  for (const s of spar) {
    const v = await skapa(s), p = bokskogen.skalar[s.skal];
    expect(v.sparning()).toEqual(s);
    expect(new Set(s.losta)).toEqual(new Set(lostaFore(bokskogen, s.skal)));
    for (let i = 0; i < 60; i++) v.steg([STILLA, STILLA]);
    v.hundar.forEach((h) => expect(Math.hypot(h.x - skalX(p), h.z - p.z) < 5 && Math.abs(h.y) < 0.1).toBe(true));
    const r = await spela({ sparat: s });
    expect({ skal: s.skal, klar: r.v.klar, moment: r.moment }).toEqual({ skal: s.skal, klar: true, moment: undefined });
  }
});
test('kompisen spelar sin del med en spelare som bara gör sin egen', async () => {
  for (const dator of [LITEN, STOR]) {
    const { v, langst } = await medKompis(bokskogen, dator);
    expect({ dator, klar: v.klar, moment: v.moment()?.id, lage: v.klar ? 0 : v.hundar.map((h) => [h.x, h.y, h.z].map(Math.round).join()) }).toEqual({ dator, klar: true, moment: undefined, lage: 0 });
    expect(Math.max(...Object.values(langst))).toBeLessThan(42);
  }
});
test.each([['Echo', LITEN], ['Kåda', STOR]] as const)('när datorn styr %s stannar den vid mössan i slutet, i stället för att springa tillbaka in i skogen', async (_, dator) => {
  const v = await skapa(), k = [0, 1].map((i) => new Kompis(i !== dator)), h = v.hundar[dator];
  let langst = Infinity, tillbaka = 0;
  for (let n = 0; n < 420 / INST.steg && !v.klar; n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    if (iSkogen(v).trad.fas !== 'klar' || h.ombord) continue;
    langst = Math.min(langst, h.z);
    tillbaka = Math.max(tillbaka, h.z - langst);
  }
  expect(v.klar).toBe(true);
  expect(tillbaka).toBeLessThan(1.5);
});
