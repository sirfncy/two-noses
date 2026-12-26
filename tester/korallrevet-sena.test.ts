import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { korallrevet as b } from '../src/varldar/korallrevet';
import { spelare } from './spela';

/** Den som alltid trycker för sent ska komma vidare ändå: varje miss gör det lättare, och den lättnaden får inte försvinna när det väl går. */
const DT = INST.steg, { skapa, vidSkal } = spelare(b);

/** Spelar från skålen till slutet av ett moment, med en hund vars knapp alltid är så här sen, tillsammans med datorns hund eller en som är i tid. Svarar hur många sekunder varje moment tog. */
async function sen(skal: number, till: string, hund: 0 | 1, sekunder: number, ensam: boolean) {
  const v = await skapa(vidSkal(skal, lostaFore(b, skal))), a = ([0, 1] as const).map((i) => new Kompis(!ensam || i === hund)), ko: Styrning[] = [], tider: Record<string, number> = {};
  if (ensam) v.ensam = hund;
  const sist = b.moment.findIndex((m) => m.id === till);
  for (let t = 0; t < 400; t += DT) {
    const m = v.moment();
    if (!m || b.moment.indexOf(m) > sist) break;
    tider[m.id] = (tider[m.id] ?? 0) + DT;
    const s: [Styrning, Styrning] = [a[0].las(v, 0), a[1].las(v, 1)];
    ko.push(s[hund]);
    const forr = ko.length > sekunder / DT ? ko.shift()! : STILLA;
    s[hund] = { ...s[hund], formaga: forr.formaga, hallerFormaga: forr.hallerFormaga };
    v.steg(s);
    v.handelser.length = 0;
  }
  return tider;
}

test.each(([0, 1] as const).flatMap((hund) => [false, true].flatMap((ensam) => ([[0, 'ankaret', 30], [1, 'uppblast', 26], [2, 'springan', 45]] as const).map(([skal, till, langst]) => ({ skal, till, langst, hund, ensam })))))(
  'från skål $skal till $till kommer hund $hund vidare fast den alltid är 1,2 s sen (med datorn: $ensam)', async ({ skal, till, langst, hund, ensam }) => {
    const tider = await sen(skal, till, hund, 1.2, ensam);
    expect(Object.keys(tider)).toContain(till);
    for (const [id, t] of Object.entries(tider)) expect(t, id).toBeLessThan(langst);
  }, 240000);
