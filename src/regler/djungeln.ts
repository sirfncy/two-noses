import { INST } from '../installningar';
import { Skuttare } from './fjallvagar';
import { Agget, type Aggplan } from './djungel/agget';
import { Bonorna, type Bonplan } from './djungel/bonorna';
import { Chilin, type Chiliplan } from './djungel/chilin';
import type { Del, H } from './djungel/del';
import { Gungan, type Gungplan } from './djungel/gungan';
import { Helikoptern, type Heliplan } from './djungel/helikoptern';
import { Jakten, type Jaktplan } from './djungel/jakten';
import { Klattervaggar, type Vagg } from './djungel/klattervagg';
import { Kranen, type Kranplan } from './djungel/kranen';
import { Lavan, type Lavaplan } from './djungel/lavan';
import { Lianerna, type Lianplan } from './djungel/lianerna';
import { Nojen, type Nojesplan } from './djungel/nojen';
import { Rexen, type Rexplan } from './djungel/rexen';
import { Ritten, type Rittplan } from './djungel/ritten';
import { Skallran, type Skallerplan } from './djungel/skallran';
import { Vattenfall, type Fallplan } from './djungel/vattenfall';
import type { Styrning } from './styrning';
import type { Byggare, Egna, Tillagg } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg;

/** Allt som bara finns i djungeln. Reglerna, bilden och testerna läser samma beskrivning. */
export interface Djungelplan {
  kran: Kranplan;
  skallra: Skallerplan;
  gunga: Gungplan;
  ritt: Rittplan;
  agg: Aggplan;
  fall: Fallplan;
  chili: Chiliplan;
  lian: Lianplan;
  rex: Rexplan;
  jakt: Jaktplan;
  lava: Lavaplan;
  bonor: Bonplan;
  heli: Heliplan;
  noje: Nojesplan;
  /** Rötter att klättra i. De som hör till ett pussel öppnas där. */
  vaggar: Vagg[];
  /** Runt som står i vägen. */
  hinder: { x: number; y: number; z: number; r: number; h: number }[];
}

/** Kapitel 9, Dinosauriedjungeln: allt som bara finns där. Varje samarbete har sin egen fil i `djungel/`. */
export class Djungeln implements Tillagg {
  readonly skutt = new Skuttare();
  readonly kran: Kranen;
  readonly skallra: Skallran;
  readonly gunga: Gungan;
  readonly ritt: Ritten;
  readonly agg: Agget;
  readonly fall: Vattenfall;
  readonly chili: Chilin;
  readonly lian: Lianerna;
  readonly rex: Rexen;
  readonly jakt: Jakten;
  readonly lava: Lavan;
  readonly bonor: Bonorna;
  readonly heli: Helikoptern;
  readonly noje: Nojen;
  readonly klatter: Klattervaggar;
  readonly delar: Del[];
  private vila = [0, 0];

  constructor(readonly v: Varld, readonly bygg: Byggare, readonly plan: Djungelplan) {
    const { skutt } = this;
    this.kran = new Kranen(v, bygg, skutt, plan.kran);
    this.skallra = new Skallran(v, bygg, skutt, plan.skallra);
    this.gunga = new Gungan(v, bygg, skutt, plan.gunga);
    this.ritt = new Ritten(v, bygg, skutt, plan.ritt);
    this.agg = new Agget(v, bygg, skutt, plan.agg);
    this.fall = new Vattenfall(v, bygg, skutt, plan.fall);
    this.chili = new Chilin(v, bygg, skutt, plan.chili, v.bana.bredd);
    this.lian = new Lianerna(v, bygg, skutt, plan.lian);
    this.rex = new Rexen(v, bygg, skutt, plan.rex, v.bana.bredd);
    this.jakt = new Jakten(v, bygg, skutt, plan.jakt, v.bana.bredd);
    this.lava = new Lavan(v, bygg, skutt, plan.lava);
    this.bonor = new Bonorna(v, bygg, skutt, plan.bonor, (h, i, till) => this.lava.brinner(h, i, till));
    this.heli = new Helikoptern(v, bygg, skutt, plan.heli);
    this.noje = new Nojen(v, bygg, skutt, plan.noje);
    this.klatter = new Klattervaggar(v, bygg, skutt);
    this.klatter.vaggar.push(...plan.vaggar, { x: plan.kran.melon[0], z: plan.kran.halvor.at(-1)![1] - 2, b: 1.4, y0: 0.3, y1: plan.kran.topp, oppen: () => this.kran.framme });
    this.delar = [this.kran, this.skallra, this.gunga, this.ritt, this.agg, this.fall, this.chili, this.lian, this.rex, this.jakt, this.lava, this.bonor, this.heli, this.noje, this.klatter];
    for (const q of plan.hinder) bygg.rund(q.x, q.y + q.h, q.z, q.r, q.h, true);
  }
  styr(h: HundLage, i: H, s: Styrning): boolean {
    this.vila[i] -= DT;
    return this.skutt.steg(h, i) || this.delar.some((d) => d.styr(h, i, s));
  }
  spaken(h: HundLage, i: H, s: Styrning) {
    for (const d of this.delar) { const q = d.spaken(h, i, s); if (q) return q; }
    return null;
  }
  kraft(i: H) {
    for (const d of this.delar) { const q = d.kraft(i); if (q) return q; }
    return null;
  }
  formaga(h: HundLage, i: H, vad: 'skall' | 'klibb') {
    for (const d of this.delar) d[vad](h, i);
  }
  handling(h: HundLage, i: H) {
    for (const d of this.delar) { const id = d.handling(h, i); if (id) return { typ: 'egen' as const, id }; }
    return null;
  }
  gor(h: HundLage, i: H, id: string) {
    if (this.vila[i] > 0) return;
    this.vila[i] = 0.35;
    this.delar.find((d) => d.handling(h, i) === id)?.gor(h, i, id);
  }
  grepp() {
    return this.delar.flatMap((d) => d.grepp());
  }
  steg(styr: readonly [Styrning, Styrning]) {
    for (const d of this.delar) d.steg(styr);
  }
  utanfor(i: H, p: { x: number; y: number; z: number }) {
    for (const d of this.delar) { const q = d.utanfor(i, p); if (q) return q; }
    return null;
  }
  sakFramme() {
    return this.heli.lage === 'framme';
  }
  losta() {
    return this.delar.flatMap((d) => d.losta());
  }
  runt(): [number, number, number][] {
    return [...this.plan.hinder.map((q): [number, number, number] => [q.x, q.z, q.r]), ...this.delar.flatMap((d) => d.runt())];
  }
  kompis(i: H, s: Styrning, ledare: boolean, tarExtra: boolean): Styrning | null {
    if (this.skutt.nu[i]) return s;
    if (this.klatter.pa[i]) return { ...s, z: -1 };
    for (const d of this.delar) { const q = d.kompis(i, s, ledare, tarExtra); if (q) return q; }
    return null;
  }
}

export const iDjungeln = (v: Varld) => v.egna as Djungeln;
export const djungelregler = (plan: Djungelplan, pussel: Egna['pussel']): Egna => ({ skapa: (v, bygg) => new Djungeln(v, bygg, plan), pussel });
