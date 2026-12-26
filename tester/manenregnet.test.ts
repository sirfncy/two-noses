import { describe, expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import type { Meteorerna } from '../src/regler/meteorerna';
import type { Rymd } from '../src/regler/rymd';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { BERGET, HOGA, LOCKET, manen } from '../src/varldar/manen';
import { mot, spelare, stall } from './spela';

/** Stenregnet till fots: Kåda bär taket och tar emot, Echo hämtar ungarna mellan slagen, och jättestenen ska träffa sprickan i berget. */
const { skapa, vidSkal } = spelare(manen), I = INST.rymd.regn, regnet = (v: Varld) => (v.egna as Rymd).regnet;
type Bot = (s: Styrning, q: Meteorerna, v: Varld, n: number) => Styrning;
const rakt: Bot = (s) => s, still: Bot = () => STILLA;
/** Spelar tills stenregnet är över. `echo` och `kada` ändrar på det som en van spelare hade gjort, och `spelar` är den som inte är datorns. */
const kor = async (o: { echo?: Bot; kada?: Bot; spelar?: 0 | 1; sek?: number; skal?: number; varje?: (v: Varld, handelser: string[]) => boolean | void } = {}) => {
  const n0 = o.skal ?? 1, v = await skapa(vidSkal(n0, lostaFore(manen, n0))), q = regnet(v), k = [new Kompis(o.spelar !== 1), new Kompis(o.spelar !== 0)], hande: string[] = [];
  if (o.spelar !== undefined) v.auto[o.spelar] = false;
  let tid = 0;
  for (let n = 0; n < (o.sek ?? 70) / INST.steg && q.lage !== 'klar'; n++) {
    const s = ([0, 1] as const).map((i) => ((i ? o.kada : o.echo) ?? rakt)(k[i].las(v, i), q, v, n));
    v.steg([s[0], s[1]]);
    tid += INST.steg;
    const nya = v.handelser.splice(0).map((h) => h.typ);
    hande.push(...nya);
    if (o.varje?.(v, nya)) break;
  }
  return { v, q, tid, klar: q.lage === 'klar', antal: (typ: string) => hande.filter((h) => h === typ).length };
};
/** Echo går rakt på nästa unge utan att bry sig om takten, och skäller så snart jättestenen hänger. */
const ivrig: Bot = (s, q, v, n) => {
  const [h, k] = v.hundar;
  if (q.lage === 'final') {
    const p = q.siktmal(h)[0], [x, z] = q.slaget;
    if (p) return { ...STILLA, x: (p[0] - h.x) * 0.1, z: (p[2] - h.z) * 0.1, formaga: n % 20 === 0 ? 1 : 0 };
    return q.jatte && ['upp', 'hanger'].includes(q.jatte.del) ? mot(v, 0, x, z + 3) : mot(v, 0, k.x + 0.9, k.z + 0.3);
  }
  if (!q.uppe) return s;
  const u = q.d.ungar[q.nasta()];
  if (q.bars >= 0 || !u) return mot(v, 0, k.x + 0.8, k.z);
  return Math.hypot(u.x - h.x, u.z - h.z) < 1.1 ? { ...STILLA, formaga: n % 14 === 0 ? 1 : 0 } : mot(v, 0, u.x, u.z);
};
/** Kåda går till nästa plats och håller sedan knappen inne hela tiden. */
const seg: Bot = (_s, q, v) => {
  const h = v.hundar[1];
  if (q.lage === 'vantar') return Math.hypot(h.x - q.lock[0], h.z - q.lock[1]) < 1.9 ? { ...STILLA, formaga: 1 } : mot(v, 1, ...q.lock);
  if (!q.uppe) return STILLA;
  const n = q.nasta(), till = q.lage === 'final' ? q.slaget : n < 0 ? null : q.d.ungar[n].sta;
  return till && Math.hypot(till[0] - h.x, till[1] - h.z) > 0.6 ? mot(v, 1, ...till) : { ...STILLA, hallerFormaga: true };
};

test('två som kan det räddar alla tre ungarna och klyver berget med tre slag', async () => {
  const r = await kor();
  expect({ klar: r.klar, lyft: r.antal('rymd:lyfterlock'), raddade: r.antal('rymd:raddad'), slag: r.antal('rymd:ivag'), spricka: r.q.spricka, kastas: r.antal('rymd:kastas'), platt: r.antal('rymd:platt') }).toEqual({ klar: true, lyft: 1, raddade: 3, slag: 3, spricka: 3, kastas: 0, platt: 0 });
  expect(r.tid).toBeGreaterThan(24);
  expect(r.tid).toBeLessThan(40);
});
describe('datorns hund klarar båda rollerna med en spelare som inte är så van', () => {
  test.each([['en ivrig Echo', 0, ivrig, rakt], ['en seg Kåda', 1, rakt, seg]] as const)('%s', async (_namn, spelar, echo, kada) => {
    const r = await kor({ spelar, echo, kada });
    expect(r.klar).toBe(true);
    expect(r.tid).toBeLessThan(60);
  });
  test('två spelare utan dator, båda slarvar', async () => expect((await kor({ echo: ivrig, kada: seg, sek: 90 })).klar).toBe(true));
});
describe('ingen klarar det ensam', () => {
  test('står Kåda still ligger taket kvar, och står Echo still blir ungarna kvar', async () => {
    expect((await kor({ spelar: 1, kada: still, sek: 30 })).q.lage).toBe('vantar');
    const r = await kor({ spelar: 0, echo: still, sek: 40 });
    expect({ lage: r.q.lage, raddade: r.q.raddade }).toEqual({ lage: 'bar', raddade: 0 });
  });
  test('Kåda kommer aldrig in till ungarna med taket', async () => {
    for (const { x, z } of regnet(await skapa(vidSkal(1))).d.ungar) for (let a = 0; a < 8; a++) {
      const v = await skapa(vidSkal(1)), q = regnet(v), fran = [x + Math.sin((a * Math.PI) / 4) * 6, z + Math.cos((a * Math.PI) / 4) * 6];
      if (Math.abs(fran[0]) > 11 || fran[1] < BERGET.fram + 5 || HOGA.some(([hx, hz, r]) => Math.hypot(hx - fran[0], hz - fran[1]) < r + I.tak + 0.3)) continue;
      stall(v, 1, fran[0], fran[1]);
      Object.assign(q, { lage: 'bar', t: 0 });
      for (let n = 0; n < 3 / INST.steg; n++) (q.takt.kvar = 3), v.steg([STILLA, mot(v, 1, x, z)]);
      const k = v.hundar[1];
      expect({ x, a, langt: Math.hypot(k.x - x, k.z - z) > I.tak - 0.35 }).toEqual({ x, a, langt: true });
    }
  });
  test('berget går inte att ta sig förbi, varken till fots, med hopp eller från taket', async () => {
    for (const i of [0, 1] as const) for (const x of [-12, -8, -4, 0, 4, 8, 12]) {
      const v = await skapa(vidSkal(1)), h = v.hundar[i];
      stall(v, i, x, BERGET.fram + 2.2);
      let langst = Infinity;
      for (let n = 0; n < 5 / INST.steg; n++) {
        const s = { ...STILLA, z: -1, x: Math.sin(n / 40) * 0.6, hopp: Math.floor(n / 22) };
        v.steg(i ? [STILLA, s] : [s, STILLA]);
        langst = Math.min(langst, h.z);
      }
      expect({ i, x, langst: langst > BERGET.fram - 0.6 }).toEqual({ i, x, langst: true });
    }
  });
});
describe('vad ett misstag kostar', () => {
  test('Echo ute i slaget far i en båge, sitter en stund och får gå tillbaka några meter, och ungen studsar hem', async () => {
    let satt = false, fran = 0, landat: number | null = null, ute = 0;
    const r = await kor({ sek: 60, spelar: 0, echo: (s, q) => (!satt && q.bars >= 0 ? STILLA : s), varje: (v, nya) => {
      const q = regnet(v), h = v.hundar[0];
      if (nya.includes('rymd:kastas') && !satt) (satt = true), (fran = h.z), expect(q.ungar[0].del).toBe('flyr');
      if (satt && landat === null) { ute += INST.steg; if (!q.kast[0]) landat = h.z; }
    } });
    expect(satt).toBe(true);
    expect(landat! - fran).toBeGreaterThan(2.5);
    expect(landat! - fran).toBeLessThan(6.5);
    expect(ute).toBeLessThan(2.4);
    expect({ klar: r.klar, raddade: r.q.raddade }).toEqual({ klar: true, raddade: 3 });
  });
  test('håller Kåda inte emot trycks han ner en stund, och jättestenen far inte i väg förrän efter många försök', async () => {
    const vid: number[] = [], r = await kor({ kada: (s) => ({ ...s, hallerFormaga: false }), sek: 120, varje: (v, nya) => { if (nya.includes('rymd:ivag')) vid.push(regnet(v).t); } });
    expect(r.antal('rymd:platt')).toBeGreaterThan(5);
    expect(vid[0]).toBeGreaterThan(8);
    expect({ klar: r.klar, spricka: r.q.spricka }).toEqual({ klar: true, spricka: 3 });
    expect(I.nere).toBeLessThan(1.5);
  });
  test('ett skall åt fel håll skickar ner stenen på taket igen, och det går att försöka på nytt', async () => {
    let fel = 0;
    const r = await kor({ sek: 80, echo: (s, q, v) => {
      if (q.lage !== 'final' || fel > 1) return s;
      const p = q.jattens(), h = v.hundar[0];
      if (!p || !q.jatte || !['upp', 'hanger'].includes(q.jatte.del)) return s;
      // Från sidan i stället för bakifrån.
      const x = q.slaget[0] + 3, z = q.slaget[1];
      // Framme vänder han sig mot stenen och skäller.
      return Math.hypot(h.x - x, h.z - z) > 0.9 ? mot(v, 0, x, z) : { ...STILLA, x: -0.12, formaga: 1 };
    }, varje: (_v, nya) => void (fel += nya.filter((h) => h === 'rymd:felhall').length) });
    expect(fel).toBeGreaterThan(0);
    expect({ klar: r.klar, spricka: r.q.spricka }).toEqual({ klar: true, spricka: 3 });
  });
  test('efter två missar i rad blir takten lugnare, och ett tag räcker för att få fram en unge', async () => {
    const v = await skapa(vidSkal(1)), q = regnet(v);
    expect(q.tagen(2)).toBe(3);
    q.missar = 2;
    expect(q.tagen(2)).toBe(1);
    stall(v, 1, LOCKET.x + 1.6, LOCKET.z);
    Object.assign(q, { lage: 'bar', t: 0 });
    q.takt.kvar = INST.steg;
    v.steg([STILLA, STILLA]);
    expect(q.takt.hel).toBeCloseTo(I.takt[0] * (1 + (I.snall - 1) / 3), 5);
  });
});
test('man ser alltid i god tid var en sten slår ner, och ingen faller på en unge eller en hög sten', async () => {
  const sena: number[] = [], fel: string[] = [];
  await kor({ varje: (v) => {
    const q = regnet(v);
    for (const s of q.stenar) if (Math.abs(s.kvar - s.syns) < INST.steg * 0.6 && s.mal !== 'marken') sena.push(s.syns);
    for (const s of q.stenar) if (s.mal === 'marken' && (q.d.ungar.some((u) => Math.hypot(u.x - s.x, u.z - s.z) < s.r + 0.8) || HOGA.some(([x, z, r]) => Math.hypot(x - s.x, z - s.z) < s.r + r))) fel.push(`${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
  } });
  expect(Math.min(...sena)).toBeGreaterThan(1.1);
  expect(fel).toEqual([]);
});
test('efteråt är vägen öppen, taket ligger vid sidan och ungarna är hemma', async () => {
  const r = await kor(), { v, q } = r;
  for (let n = 0; n < 6 / INST.steg; n++) v.steg([mot(v, 0, 1, 36), mot(v, 1, -1, 36)]);
  v.hundar.forEach((h) => expect(h.z).toBeLessThan(BERGET.bak));
  expect(q.ungar.map((u) => u.del)).toEqual(['hemma', 'hemma', 'hemma']);
  expect(q.lock).toEqual(q.d.undan);
  expect(v.hundar[1].fast).toBe('');
  // Den som öppnar en sparning längre fram har berget öppet redan.
  const senare = await skapa(vidSkal(2, lostaFore(manen, 2)));
  stall(senare, 0, 0, 50);
  for (let n = 0; n < 3 / INST.steg; n++) senare.steg([mot(senare, 0, 0, 36), STILLA]);
  expect(senare.hundar[0].z).toBeLessThan(BERGET.bak);
});
