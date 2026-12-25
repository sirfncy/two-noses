import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { fullt, lostaFore } from '../src/regler/bana';
import { iSkogen } from '../src/regler/skogen';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { bokskogen as bana, SKOGEN } from '../src/varldar/bokskogen';
import { mot, spelare, stall } from './spela';

/** Alla ben i Bokskogen syns från början och går att ta: 85 små och 3 stora. */
const { skapa, vidSkal, spela } = spelare(bana), HUND = [0, 1] as const, DT = INST.steg;

test('det är precis hundra, och inget ben är osynligt tills man skäller eller kommer nära', async () => {
  expect(bana.godis.length).toBe(85);
  expect(bana.ben.length).toBe(3);
  expect(fullt(bana)).toBe(100);
  expect(bana.godis.filter((g) => g.egen || g.under)).toEqual([]);
  const v = await skapa();
  bana.godis.forEach((_, n) => expect(v.finns('godis', n), `ben ${n}`).toBe(true));
});

/** Klocksvamparna vars hattar lyfter den som står på dem, för benen högst upp i gläntan och i Dimgläntan. */
const HATTAR = new Map(SKOGEN.stigar.filter((q) => ['glantan', 'lyften'].includes(q.id)).flatMap((q) => q.hattar.map((h) => [bana.godis.findIndex((g) => Math.abs(g.x - h.x) < 0.1 && Math.abs(g.z - h.z) < 0.1), q.klocka!] as const)));

/** Går till ett ben med vanliga steg och hopp, från en plats där datorns hundar har gått. */
async function hamta(n: number, i: 0 | 1, start: [number, number, number], van: [number, number]) {
  const g = bana.godis[n], d = (1 - i) as 0 | 1, skal = bana.skalar.filter((s) => s.z > g.z).length - 1, v = await skapa(vidSkal(Math.max(0, skal), [...new Set([...lostaFore(bana, Math.max(0, skal)), ...bana.egna!.pussel.filter((p) => p.z > g.z - 12 || (p.id === 'tradet' && g.z < SKOGEN.lab.fran)).map((p) => p.id)])]));
  const hatt = HATTAR.get(n), [kx, kz] = hatt ?? [0, 0];
  v.auto[0] = v.auto[1] = false;
  // De står kvar en stund, så att svamparna runt den stora hinner vakna.
  for (let s = 0; s < 45; s++) {
    stall(v, i, start[0], start[2], start[1]);
    if (hatt) stall(v, d, kx + 1.9, kz + 0.8);
    else stall(v, d, van[0], van[1], start[1]);
    v.steg([STILLA, STILLA]);
  }
  const leta = () => (v.omvag(i, g) ?? []).map(([x, z]): [number, number] => [x, z]);
  let vag: [number, number][] = [], om = 0, forr: [number, number] = [start[0], start[2]];
  for (let s = 0; s < 16 / DT; s++) {
    const h = v.hundar[i], l = Math.hypot(g.x - h.x, g.z - h.z);
    if (s === 3 && !hatt) (vag = leta()), (om = 240);
    if (s && s % 45 === 0) {
      const fast = Math.hypot(h.x - forr[0], h.z - forr[1]) < 0.5;
      forr = [h.x, h.z];
      if (fast && l > 0.8 && h.paMarken) (vag = leta()), (om = 90);
    }
    while (vag.length && Math.hypot(vag[0][0] - h.x, vag[0][1] - h.z) < 0.35) vag.shift();
    const hogt = g.y > h.y + 1.7, uppe = hatt && h.y > 1, mal = om-- > 0 && vag.length ? vag[0] : [g.x, g.z] as const;
    const jag: Styrning = { ...mot(v, i, mal[0], mal[1]), hopp: h.paMarken && (hatt ? (uppe ? l < 0.6 : l < 2.2 && h.y < 0.05) : (hogt && l < 2.3) || (l > 0.3 && Math.hypot(h.vx, h.vz) < 0.4 && s % 30 > 20)) ? 1 : 0 };
    // Uppe på hatten hoppar den när svampen har rest sig, och vännen skäller mot klocksvampen när den är på plats.
    // I mörkret lyser den lillas skall upp vägen för den stora.
    const morkt = g.z < SKOGEN.natt.fran && g.z > SKOGEN.natt.till, vannen: Styrning = (hatt && s % 100 === 60 && l < 0.6) || (morkt && s % 90 === 0) ? { ...STILLA, formaga: 1 } : STILLA;
    v.steg(i ? [vannen, jag] : [jag, vannen]);
    if (v.godis.has(n)) return true;
  }
  return false;
}

test('varje ben går att ta med vanliga steg och hopp', async () => {
  // Först spelar datorn igenom kapitlet. Det som ligger i pusslen tas på vägen, och platserna där hundarna har gått sparas.
  const gatt: [number, number, number][] = [];
  const { v } = await spela({ extra: true, sekunder: 400, varje: (q: Varld) => { if (q.stegNr % 6 === 0) for (const h of q.hundar) if (h.paMarken && !h.ombord && !h.bubbla && h.y > -0.05 && h.y < 0.35) gatt.push([h.x, h.y, h.z]); } });
  expect(v.klar).toBe(true);
  expect([...v.ben].sort()).toEqual([0, 1, 2]);
  const kvar: string[] = [];
  let sjalva = 0;
  for (const [n, g] of bana.godis.entries()) {
    // Det som ligger i en jordhög provas i jordhogar.test.ts.
    if (v.godis.has(n) || g.jord) continue;
    sjalva++;
    // De närmaste platserna där hundarna har gått, en bit ifrån varandra.
    const till = (p: readonly number[], q: readonly number[]) => Math.hypot(p[0] - q[0], p[2] - q[2]), ben = [g.x, 0, g.z], sorterat = gatt.filter((p) => till(p, ben) > 2.6).sort((a, b) => till(a, ben) - till(b, ben)), starter: [number, number, number][] = [];
    for (const p of sorterat) if (starter.length < 6 && starter.every((q) => till(p, q) > 2.5)) starter.push(p);
    let tagen = false;
    for (const p of starter) {
      if (tagen) break;
      const van = sorterat.filter((q) => till(p, q) > 1.2).sort((a, b) => till(a, p) - till(b, p))[0];
      for (const i of [1, 0] as const) tagen ||= await hamta(n, HUND[i], p, [van[0], van[2]]);
    }
    if (!tagen) kvar.push(`${n}: ${g.x.toFixed(1)}, ${g.y.toFixed(1)}, ${g.z.toFixed(1)}`);
  }
  expect(sjalva).toBeGreaterThan(20);
  expect(kvar).toEqual([]);
  expect(iSkogen(v).trad.fas).toBe('klar');
});
