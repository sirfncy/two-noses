import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { kanterna, skalX } from '../src/regler/bana';
import { iSkogen } from '../src/regler/skogen';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { bokskogen, SKOGEN } from '../src/varldar/bokskogen';
import { mot, spelare, stall } from './spela';

/** Lövhögarna: att hoppa i, gömma sig i och hitta små ben i. */
const { skapa } = spelare(bokskogen), [LITEN, STOR] = [0, 1] as const, L = INST.skog.lov, HOGAR = SKOGEN.lov, djupast = HOGAR.findIndex((q) => q.djup === 1), D = HOGAR[djupast];
const steg = (v: Varld, sek: number, a: () => Styrning = () => STILLA, b: () => Styrning = () => STILLA) => {
  const hande: { typ: string; hund?: number; nr?: number }[] = [];
  for (let n = 0; n < sek * 60; n++) { v.steg([a(), b()]); hande.push(...v.handelser.splice(0)); }
  return hande;
};
/** Båda står i närheten av högen och spelet har kommit igång. */
const vid = async (x = D.x - 5, z = D.z + 1) => { const v = await skapa(); stall(v, LITEN, x, z); stall(v, STOR, x, z + 1.5); steg(v, 0.2); return { v, s: iSkogen(v) }; };
const antal = (h: { typ: string }[], typ: string) => h.filter((q) => q.typ === typ).length;

test('det finns gott om högar, i olika storlek, längs hela vägen', () => {
  expect(HOGAR.length).toBeGreaterThanOrEqual(13);
  const z = [6, ...HOGAR.map((q) => q.z).sort((a, b) => b - a)], r = HOGAR.map((q) => q.r);
  expect(Math.max(...r) - Math.min(...r)).toBeGreaterThan(0.9);
  expect(HOGAR.filter((q) => q.djup === 1).length).toBeGreaterThanOrEqual(2);
  // Två långa mossar finns utan mark att lägga dem på, och över ravinen flyger de. Annars är det aldrig långt till nästa.
  expect(z.slice(1).map((q, i) => (q < -405 && z[i] > -331 ? 0 : z[i] - q)).filter((d) => d > 45)).toEqual([]);
});
test('ingen hög ligger på ett märke, vid en skål, i ett träd eller vid vattnet', async () => {
  const v = await skapa(), s = iSkogen(v), S = SKOGEN, fel: string[] = [];
  const mark = bokskogen.block.filter((q) => ['mark', 'osynlig'].includes(q.typ) && Math.abs(q.topp) < 0.1).map(kanterna), annat = bokskogen.block.filter((q) => !['mark', 'osynlig', 'hal'].includes(q.typ)).map((q) => kanterna(q));
  const runda = [...s.runt(), ...bokskogen.runda.map((q) => [q.x, q.z, q.r]), ...S.foremal.map(([x, z, r]) => [x, z, r])], marken: (readonly number[])[] = [...bokskogen.skalar.map((q) => [skalX(q), q.z]), ...S.stigar.flatMap((q) => [...(q.klocka ? [q.klocka] : []), ...(q.badd ? [[q.badd[0], q.badd[1]]] : [])]), ...[S.boj, S.rot.stam, S.boken.stam].flatMap((q) => [q.fot, q.ned, ...q.under]), S.boj.rotter, ...S.rot.hinder.map((q) => q.under), ...S.par.flatMap((p) => p.lyktor.map((l) => [l.x, l.z])), ...S.uggla.spar.map(([x, z]) => [x, z]), ...bokskogen.godis.filter((g) => g.jord).map((g) => [g.x, g.z])];
  HOGAR.forEach((q, n) => {
    for (const [x, z, r] of runda) if (Math.hypot(x - q.x, z - q.z) < q.r * 0.75 + r) fel.push(`${n} vid ${x.toFixed(1)},${z.toFixed(1)}`);
    for (const [x, z] of marken) if (Math.hypot(x - q.x, z - q.z) < q.r + 0.7) fel.push(`${n} på märket ${x.toFixed(1)},${z.toFixed(1)}`);
    for (const [x0, x1, z0, z1] of annat) if (Math.hypot(Math.max(x0 - q.x, 0, q.x - x1), Math.max(z0 - q.z, 0, q.z - z1)) < q.r * 0.8) fel.push(`${n} i ett block`);
    for (let a = 0; a < 6.28; a += 0.2) { const x = q.x + Math.sin(a) * (q.r + 0.4), z = q.z + Math.cos(a) * (q.r + 0.4); if (!mark.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) { fel.push(`${n} vid vattnet`); break; } }
  });
  expect(fel).toEqual([]);
});
test('den som hoppar rakt ner i en hög får löven att spruta, och den som bara går igenom får dem att prassla', async () => {
  const { v } = await vid();
  stall(v, LITEN, D.x, D.z, 1.6);
  v.hundar[LITEN].paMarken = false;
  const h = steg(v, 1);
  expect(h.filter((q) => q.typ === 'skog:lovhog')).toMatchObject([{ hund: LITEN, nr: djupast }]);
  // Ensam blir det ingen virvelvind.
  expect(antal(h, 'skog:virvel')).toBe(0);
  const g = steg(v, 1.2, () => mot(v, LITEN, D.x - 5, D.z), () => STILLA);
  expect([antal(g, 'skog:lov') > 0, antal(g, 'skog:lovhog')]).toEqual([true, 0]);
});
test('landar båda i samma hög nästan samtidigt virvlar löven runt dem en stund', async () => {
  const { v, s } = await vid();
  stall(v, LITEN, D.x - 0.7, D.z, 1.5);
  stall(v, STOR, D.x + 0.7, D.z, 1.8);
  v.hundar.forEach((q) => (q.paMarken = false));
  const h = steg(v, 1);
  expect([antal(h, 'skog:lovhog'), antal(h, 'skog:virvel')]).toEqual([2, 1]);
  expect(s.lov.virvel[djupast]).toBeGreaterThan(1);
  steg(v, L.virvel);
  expect(s.lov.virvel[djupast]).toBe(0);
  // Den ena långt efter den andra räcker inte.
  stall(v, LITEN, D.x, D.z, 1.5);
  v.hundar[LITEN].paMarken = false;
  steg(v, 1.5);
  stall(v, STOR, D.x, D.z, 1.5);
  v.hundar[STOR].paMarken = false;
  expect(antal(steg(v, 1), 'skog:virvel')).toBe(0);
});
test('den lilla försvinner i den djupa högen men aldrig den stora, och i de små syns båda', async () => {
  const { v, s } = await vid();
  stall(v, LITEN, D.x, D.z);
  stall(v, STOR, D.x - 0.9, D.z);
  steg(v, 1);
  expect(s.lov.gomd[LITEN]).toBeGreaterThan(0.9);
  expect(s.lov.gomd[STOR]).toBeLessThan(0.5);
  const n = HOGAR.findIndex((q) => q.djup < 0.5 && q.z < -90);
  stall(v, LITEN, HOGAR[n].x, HOGAR[n].z);
  stall(v, STOR, HOGAR[n].x + 2, HOGAR[n].z);
  steg(v, 1);
  expect(s.lov.gomd[LITEN]).toBeLessThan(0.4);
});
test('benen i en hög syns först när löven har flugit, och då går de att ta', async () => {
  const { v } = await vid(), i = bokskogen.godis.flatMap((g, nr) => (Math.hypot(g.x - D.x, g.z - D.z) < D.r * 0.8 ? [nr] : []));
  expect(i.length).toBeGreaterThan(0);
  const finns = () => i.map((nr) => v.egna.finns!('godis', nr));
  expect(new Set(finns())).toEqual(new Set([false]));
  // Den som bara står i högen har inte hittat något.
  stall(v, STOR, D.x, D.z);
  steg(v, 1);
  expect([new Set(finns()), i.some((nr) => v.godis.has(nr))]).toEqual([new Set([false]), false]);
  // Springer den runt lite hittar den dem.
  let t = 0;
  steg(v, 3, () => STILLA, () => { t += 0.09; return mot(v, STOR, D.x + Math.sin(t) * 1.3, D.z + Math.cos(t) * 1.3); });
  expect(new Set(finns())).toEqual(new Set([true]));
  expect(i.filter((nr) => v.godis.has(nr)).length).toBeGreaterThan(1);
});
