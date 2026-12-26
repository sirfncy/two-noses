import { INST } from '../installningar';
import { Skuttare } from './fjallvagar';
import { djungelglid } from './djungel/glid';
import { Agget, type Aggplan } from './djungel/agget';
import { Bonorna, type Bonplan } from './djungel/bonorna';
import { Chilin, type Chiliplan } from './djungel/chilin';
import type { Del, H } from './djungel/del';
import { Flygodlorna, type Flygplan } from './djungel/flygodlorna';
import { Gungan, type Gungplan } from './djungel/gungan';
import { Helikoptern, type Heliplan } from './djungel/helikoptern';
import { Jakten, type Jaktplan } from './djungel/jakten';
import { Klattervaggar, type Vagg } from './djungel/klattervagg';
import { Krokodilfloden, type Krokplan } from './djungel/krokodilfloden';
import { Kranen, type Kranplan } from './djungel/kranen';
import { Lavan, type Lavaplan } from './djungel/lavan';
import { Lianerna, type Lianplan } from './djungel/lianerna';
import { Nojen, type Nojesplan } from './djungel/nojen';
import { Rexen, type Rexplan } from './djungel/rexen';
import { Ritten, type Rittplan } from './djungel/ritten';
import { Rovodlorna, type Rovplan } from './djungel/rovodlorna';
import { Skallran, type Skallerplan } from './djungel/skallran';
import { Stenarna, type Stenplan } from './djungel/stenarna';
import { Svansklubban, type Klubbplan } from './djungel/svansklubban';
import { Vattenfall, type Fallplan } from './djungel/vattenfall';
import type { Mal } from './bana';
import { PaRyggen } from './samspel';
import type { Styrning } from './styrning';
import type { Byggare, Egna, Tillagg } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg;

/** Allt som bara finns i djungeln. Reglerna, bilden och testerna läser samma beskrivning. */
export interface Djungelplan {
  kran: Kranplan;
  skallra: Skallerplan;
  gunga: Gungplan;
  sten: Stenplan;
  klubba: Klubbplan;
  ritt: Rittplan;
  agg: Aggplan;
  fall: Fallplan;
  odla: Flygplan;
  rov: Rovplan;
  chili: Chiliplan;
  lian: Lianplan;
  krok: Krokplan;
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
  /** I lianerna är det när den släpper som räknas. */
  egnaTummar(i: 0 | 1) {
    return this.v.hundar[i].ombord === 'lian';
  }
  readonly kran: Kranen;
  readonly skallra: Skallran;
  readonly gunga: Gungan;
  readonly sten: Stenarna;
  readonly klubba: Svansklubban;
  readonly ritt: Ritten;
  readonly agg: Agget;
  readonly fall: Vattenfall;
  readonly odla: Flygodlorna;
  readonly rov: Rovodlorna;
  readonly chili: Chilin;
  readonly lian: Lianerna;
  readonly krok: Krokodilfloden;
  readonly rex: Rexen;
  readonly jakt: Jakten;
  readonly lava: Lavan;
  readonly bonor: Bonorna;
  readonly heli: Helikoptern;
  readonly noje: Nojen;
  readonly klatter: Klattervaggar;
  readonly delar: Del[];
  private vila = [0, 0];
  private rygg = new PaRyggen();

  constructor(readonly v: Varld, readonly bygg: Byggare, readonly plan: Djungelplan) {
    const { skutt } = this;
    this.kran = new Kranen(v, bygg, skutt, plan.kran);
    this.skallra = new Skallran(v, bygg, skutt, plan.skallra);
    this.gunga = new Gungan(v, bygg, skutt, plan.gunga);
    this.sten = new Stenarna(v, bygg, skutt, plan.sten);
    this.klubba = new Svansklubban(v, bygg, skutt, plan.klubba);
    this.ritt = new Ritten(v, bygg, skutt, plan.ritt);
    this.agg = new Agget(v, bygg, skutt, plan.agg);
    this.fall = new Vattenfall(v, bygg, skutt, plan.fall);
    this.odla = new Flygodlorna(v, bygg, skutt, plan.odla);
    this.rov = new Rovodlorna(v, bygg, skutt, plan.rov);
    this.chili = new Chilin(v, bygg, skutt, plan.chili, v.bana.bredd);
    this.lian = new Lianerna(v, bygg, skutt, plan.lian);
    this.krok = new Krokodilfloden(v, bygg, skutt, plan.krok);
    this.rex = new Rexen(v, bygg, skutt, plan.rex, v.bana.bredd);
    this.jakt = new Jakten(v, bygg, skutt, plan.jakt, v.bana.bredd);
    this.lava = new Lavan(v, bygg, skutt, plan.lava);
    this.bonor = new Bonorna(v, bygg, skutt, plan.bonor, (h, i, till) => this.lava.brinner(h, i, till));
    this.heli = new Helikoptern(v, bygg, skutt, plan.heli);
    this.noje = new Nojen(v, bygg, skutt, plan.noje);
    this.klatter = new Klattervaggar(v, bygg, skutt);
    this.klatter.vaggar.push(...plan.vaggar, { x: plan.kran.melon[0], z: plan.kran.halvor.at(-1)![1] - 2, b: 1.4, y0: 0.3, y1: plan.kran.topp, oppen: () => this.kran.framme });
    this.delar = [this.kran, this.skallra, this.gunga, this.sten, this.klubba, this.ritt, this.agg, this.fall, this.odla, this.rov, this.chili, this.lian, this.krok, this.rex, this.jakt, this.lava, this.bonor, this.heli, this.noje, this.klatter];
    for (const q of plan.hinder) bygg.rund(q.x, q.y + q.h, q.z, q.r, q.h, true);
  }
  styr(h: HundLage, i: H, s: Styrning): boolean {
    this.vila[i] -= DT;
    const styrd = this.skutt.steg(h, i) || this.delar.some((d) => d.styr(h, i, s));
    this.klatter.luta(h, i);
    return styrd;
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
    for (const d of this.delar) { const id = d.handling(h, i); if (id) { const bett = d.bett(id); return { typ: 'egen' as const, id, ...(bett && { bett }) }; } }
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
  /** I början går vägen över melonens halvor och uppför rötterna, och sedan springer den lilla på stocken. Den stora får åka på huvudet. */
  vag(i: H, mal: { x: number; z: number }): Mal | null {
    const h = this.v.hundar[i], { kran, skallra } = this.plan, x = kran.melon[0], [, , b1] = skallra.platser[0], b0 = kran.halvor.at(-1)![1] - 2, bort = skallra.av[2];
    if (h.z > b0 && h.y < kran.topp - 0.6 && mal.z < b0 && this.kran.framme) return h.z > kran.halvor[0][1] + 2.4 && Math.abs(h.x - x) > 0.5 ? { x, z: kran.halvor[0][1] + 2.9, nara: 0.3 } : Math.abs(h.x - x) > 0.5 && h.z < b0 + 2.5 ? { x, z: Math.max(h.z, b0 + 1.3), nara: 0.3 } : { x, z: b0 - 1, nara: 0.3 };
    if (h.z < -284) return this.agg.vag(h, mal);
    if (!this.delar[0].ar(i, 'liten') || h.y < skallra.av[1] - 0.6 || h.z > b0 || h.z < bort - 6) return null;
    const [sx] = skallra.stock, fran = b1 + 1.6, hem = h.z < bort + 1.8, start = h.z > b1 - 0.3;
    if (start ? mal.z > b1 - 0.3 : hem && mal.z < bort + 1.8) return null;
    // Först mitt för stocken, och sedan rakt ut på den.
    return (start || hem) && Math.abs(h.x - sx) > 0.2 ? { x: sx, z: start ? fran : bort, nara: 0.1 } : { x: sx, z: Math.max(bort, Math.min(fran, mal.z)), nara: 0.2 };
  }
  sakFramme() {
    return this.heli.lage === 'framme';
  }
  losta() {
    return this.delar.flatMap((d) => d.losta());
  }
  glider() {
    return djungelglid(this);
  }
  runt(): [number, number, number][] {
    return [...this.plan.hinder.map((q): [number, number, number] => [q.x, q.z, q.r]), ...this.delar.flatMap((d) => d.runt())];
  }
  kompis(i: H, s: Styrning, ledare: boolean, tarExtra: boolean): Styrning | null {
    if (this.skutt.nu[i]) return s;
    if (this.klatter.pa[i]) return { ...s, z: -1 };
    const ner = this.rygg.kompis(this.v, i, s);
    if (ner) return ner;
    for (const d of this.delar) { const q = d.kompis(i, s, ledare, tarExtra); if (q) return q; }
    return null;
  }
}

export const iDjungeln = (v: Varld) => v.egna as Djungeln;
export const djungelregler = (plan: Djungelplan, pussel: Egna['pussel']): Egna => ({ skapa: (v, bygg) => new Djungeln(v, bygg, plan), pussel });
