import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { KAPITEL } from '../src/varldar';
import { spelare } from './spela';

/**
 * Den som ännu inte har förstått vad knappen gör: går rätt, men trycker och släpper nästan en och en halv sekund för sent, med datorn som den andra hunden.
 * Ingen får bli kvar någonstans. Här står de kapitel och hundar där någon har fastnat förut.
 */
const SENT = 1.4, DT = INST.steg;
class Kunnig extends Kompis {
  constructor() { super(true); }
  override las(v: Varld, i: 0 | 1): Styrning { const s = super.las(v, i); return this.fastnat(v, i, s) ? { ...s, hamtas: true } : s; }
}
test.each([['tradgarden', 0, 400], ['korallrevet', 0, 500], ['manen', 1, 560], ['oken', 1, 500], ['djungeln', 0, 900], ['kontoret', 0, 900]] as const)('%s med datorn som hund %i går att klara', async (id, dator, hogst) => {
  const v = await spelare(KAPITEL.find((q) => q.id === id)!).skapa(), jag = new Kunnig(), ai = new Kompis(), i = dator ? 0 : 1, ko: Styrning[] = [], tid = new Map<string, number>();
  v.ensam = i;
  v.auto[dator] = true;
  let t = 0;
  for (; t < hogst && !v.klar; t += DT) {
    const vill = jag.las(v, i), a = ai.las(v, dator), da = ko.push(vill) > SENT / DT ? ko.shift()! : STILLA, nu: Styrning = { ...vill, formaga: da.formaga, hallerFormaga: !!da.hallerFormaga }, m = v.moment()?.id ?? '';
    tid.set(m, (tid.get(m) ?? 0) + DT);
    v.steg(dator ? [nu, a] : [a, nu]);
    v.handelser.length = 0;
  }
  const langst = [...tid].sort((a, b) => b[1] - a[1])[0];
  expect({ klar: v.klar, langst: langst[1] > 240 ? langst : '' }).toEqual({ klar: true, langst: '' });
}, 240000);
