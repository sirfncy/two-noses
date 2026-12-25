import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { havet } from '../src/regler/havet';
import { Kompis } from '../src/regler/kompis';
import type { H2 } from '../src/regler/simning';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { korallrevet as b, PLATS } from '../src/varldar/korallrevet';
import { spelare, stall } from './spela';

globalThis.addEventListener ??= (() => {}) as typeof addEventListener;

const { skapa, vidSkal } = spelare(b), U = INST.hav.blas, blas = (v: Varld) => havet(v)!.revet.blas!;
const redo = async () => { const v = await skapa(vidSkal(2, lostaFore(b, 2))), { svamp, marke } = blas(v).p; stall(v, 0, svamp.x + 1.2, svamp.z + 0.6), stall(v, 1, marke.x, marke.z); return v; };
const steg = (v: Varld, a: Partial<Styrning> = {}, c: Partial<Styrning> = {}) => v.steg([{ ...STILLA, ...a }, { ...STILLA, ...c }]);
const vanta = (v: Varld, sek: number, till: () => boolean, a: () => Partial<Styrning> = () => ({}), c = a) => { let n = 0; for (; n < sek * 60 && !till(); n++) steg(v, a(), c()); return n / 60; };
/** Sväljer bubblan och blir knuffad. */
async function ivag() {
  const v = await redo(), q = blas(v);
  vanta(v, 3, () => q.bubbla >= 1);
  steg(v, { formaga: 1 });
  expect(q.fas).toBe('rund');
  vanta(v, 1, () => q.redo(v.hundar[1]));
  steg(v, {}, { formaga: 1 });
  expect(q.fas).toBe('flyger');
  return v;
}

test('bara den lilla kan svälja bubblan, bara den stora kan knuffa, och nätet stänger den stora maneten', async () => {
  const v = await redo(), q = blas(v), m = havet(v)!.revet.maneter.at(-1)!;
  vanta(v, 3, () => q.bubbla >= 1);
  steg(v, {}, { formaga: 1 });
  expect(q.fas).toBe('vantar');
  expect(m.fri()).toBe(false);
  // Den som simmar upp på nätet kastas inte i väg.
  const w = await redo();
  stall(w, 0, m.p.x, m.p.z, m.p.y + 0.8), stall(w, 1, 4, -190);
  let hogst = 0;
  vanta(w, 4, () => ((hogst = Math.max(hogst, w.hundar[0].y)), false));
  expect(hogst).toBeLessThan(m.p.y + 1.2);
});
test('i takt studsar han över alla maneter, slår loss flötet, och nätet far upp', async () => {
  const v = await ivag(), q = blas(v), typer: string[] = [];
  let storst = 0, sett = 0;
  const tid = vanta(v, 20, () => { storst = Math.max(storst, v.hundar[0].skala ?? 1); if (v.handelser.length !== sett) v.handelser.forEach((h) => typer.push(h.typ)); sett = v.handelser.length; return q.fas === 'klar'; }, () => ({ formaga: q.dags ? 1 : 0 }), () => ({}));
  expect(tid).toBeGreaterThan(6), expect(tid).toBeLessThan(10);
  expect(q.missar).toBe(0);
  expect(storst).toBeGreaterThan(1.3);
  for (const t of ['hav:boing', 'hav:takten', 'hav:flote', 'hav:pyser']) expect([t, typer.includes(t)]).toEqual([t, true]);
  vanta(v, 4, () => havet(v)!.revet.maneter.at(-1)!.fri());
  expect(havet(v)!.revet.maneter.at(-1)!.fri()).toBe(true);
  // Han är sig själv igen, och går att styra.
  vanta(v, 2, () => (v.hundar[0].skala ?? 1) === 1);
  expect(v.hundar[0].skala ?? 1).toBe(1);
  const z = v.hundar[0].z;
  vanta(v, 1, () => false, () => ({ z: 1 }));
  expect(v.hundar[0].z).toBeGreaterThan(z + 0.8);
});
test('utan tryck studsar han på stället, blir mindre i tre steg och pyser hem, men det blir lättare och går till sist', async () => {
  const v = await ivag(), q = blas(v), storlekar = new Set<number>();
  vanta(v, 25, () => { if (q.fas === 'flyger') storlekar.add(Math.round(q.rund * 20)); return q.fas === 'klar' || q.fas === 'vantar'; });
  expect(q.missar).toBeGreaterThanOrEqual(2);
  expect(q.fas).toBe('vantar');
  expect(Math.min(...storlekar)).toBeLessThan(9);
  expect(storlekar.size).toBeGreaterThan(3);
  // Andra gången bär det i väg ändå, även för den som aldrig trycker i takt.
  vanta(v, 3, () => q.bubbla >= 1);
  stall(v, 0, q.p.svamp.x + 1.2, q.p.svamp.z + 0.6), stall(v, 1, q.p.marke.x, q.p.marke.z);
  steg(v, { formaga: 1 });
  vanta(v, 1, () => q.redo(v.hundar[1]));
  steg(v, {}, { formaga: 1 });
  vanta(v, 14, () => q.fas === 'klar' || q.fas === 'vantar');
  expect(q.fas).toBe('klar');
});
test('den som trycker strax efter landningen far ändå vidare, och luften tar aldrig slut mitt i ett språng', async () => {
  const v = await ivag(), q = blas(v);
  let landat = -1, n = 0;
  const tid = vanta(v, 20, () => { const boing = v.handelser.filter((h) => (h.typ as string) === 'hav:boing').length; if (boing) landat = n; n++; v.handelser.length = 0; return q.fas === 'klar' || q.fas === 'vantar'; }, () => ({ formaga: n - landat === 10 && landat > 0 ? 1 : 0 }), () => ({}));
  expect([q.fas, tid < 14]).toEqual(['klar', true]);
});
test('knuffar ingen pyser han hem efter en stund, och bubblan växer igen', async () => {
  const v = await redo(), q = blas(v);
  vanta(v, 3, () => q.bubbla >= 1);
  steg(v, { formaga: 1 });
  const tid = vanta(v, 20, () => q.fas === 'vantar');
  expect(tid).toBeLessThan(U.vantar + U.pys + 1);
  expect(vanta(v, 3, () => q.bubbla >= 1)).toBeLessThan(2);
});
test('datorns hund klarar båda rollerna, och två datorer kommer över muren', async () => {
  for (const jag of [0, 1] as const) {
    const v = await redo(), q = blas(v), dator = new Kompis(true), min = new Kompis(true);
    const t = vanta(v, 60, () => q.fas === 'klar', () => (jag ? dator : min).las(v, 0), () => (jag ? min : dator).las(v, 1));
    expect([jag, q.fas, t < 25]).toEqual([jag, 'klar', true]);
    expect(vanta(v, 40, () => v.hundar.every((h) => h.z < PLATS.mur2 - 6), () => (jag ? dator : min).las(v, 0 as H2), () => (jag ? min : dator).las(v, 1 as H2))).toBeLessThan(40);
  }
});
