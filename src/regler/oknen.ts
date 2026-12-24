import { INST } from '../installningar';
import { inom, Skuttare } from './fjallvagar';
import { Bollen, type Bollplan } from './oken/bollen';
import { Dynen, type Dynplan } from './oken/dynen';
import { Formorkelsen, type Solport } from './oken/formorkelsen';
import { Grottan, type Grottplan } from './oken/grottan';
import { Kamelerna, type Kamelplan } from './oken/kameler';
import { Lossanden, type Losplan } from './oken/lossanden';
import { Mattan, type Mattplan } from './oken/mattan';
import { Mumien, type Mumieplan } from './oken/mumien';
import { KRANS, Oasen, type Oasplan } from './oken/oasen';
import { Ormen, type Ormplan } from './oken/ormen';
import { Solbollen, type Solsal } from './oken/solbollen';
import { Solen, type Hetta } from './oken/solen';
import { Soluren, type Solurplan } from './oken/soluren';
import { Timglaset, type Glasplan } from './oken/timglaset';
import type { Styrning } from './styrning';
import type { Byggare, Egna, Tillagg } from './tillagg';
import type { Handling, HundLage, Varld } from './varld';

const DT = INST.steg;

/** Allt som bara finns i öknen. Reglerna, bilden och testerna läser samma beskrivning. */
export interface Okenplan {
  hetta: Hetta;
  solur: Solurplan;
  port: Solport;
  dyn: Dynplan;
  grotta: Grottplan;
  kameler: Kamelplan;
  oas: Oasplan;
  boll: Bollplan;
  los: Losplan;
  orm: Ormplan;
  sal: Solsal;
  mumie: Mumieplan;
  glas: Glasplan;
  matta: Mattplan;
  /** Runt som står i vägen: hundarna kan inte gå igenom, och datorns hund går runt. */
  hinder: { x: number; y: number; z: number; r: number; h: number }[];
}

/** Kapitel 8, Öknen: allt som bara finns där. Varje del har sin egen fil i `oken/`. */
export class Oknen implements Tillagg {
  readonly skutt = new Skuttare();
  readonly sol: Solen;
  readonly solur: Soluren;
  readonly port: Formorkelsen;
  readonly dyn: Dynen;
  readonly grotta: Grottan;
  readonly kameler: Kamelerna;
  readonly oas: Oasen;
  readonly boll: Bollen;
  readonly los: Lossanden;
  readonly orm: Ormen;
  readonly ping: Solbollen;
  readonly mumie: Mumien;
  readonly glas: Timglaset;
  readonly matta: Mattan;
  private vila = [0, 0];
  /** Steget då datorns hund skällde senast. Svaret är detsamma hur många gånger man än frågar i samma steg. */
  private skallde = [-99, -99];

  constructor(readonly v: Varld, bygg: Byggare, readonly plan: Okenplan) {
    this.sol = new Solen(v, bygg, plan.hetta, this.skutt);
    this.solur = new Soluren(v, bygg, plan.solur, this.sol);
    this.port = new Formorkelsen(v, bygg, plan.port, this.sol);
    this.dyn = new Dynen(v, bygg, plan.dyn, this.sol);
    this.grotta = new Grottan(v, bygg, plan.grotta);
    this.kameler = new Kamelerna(v, bygg, plan.kameler, this.skutt);
    this.oas = new Oasen(v, bygg, plan.oas);
    this.boll = new Bollen(v, bygg, plan.boll);
    this.los = new Lossanden(v, bygg, plan.los, this.skutt);
    this.orm = new Ormen(v, bygg, plan.orm, this.skutt);
    this.ping = new Solbollen(v, bygg, plan.sal);
    this.mumie = new Mumien(v, bygg, plan.mumie);
    this.glas = new Timglaset(v, bygg, plan.glas, this.skutt);
    this.matta = new Mattan(v, bygg, plan.matta, this.skutt);
    for (const q of plan.hinder) bygg.rund(q.x, q.y + q.h, q.z, q.r, q.h, true);
  }

  // ---------- Så flyttar kapitlet hundarna ----------
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    this.vila[i] -= DT;
    this.ping.styr(h, i, s);
    return this.skutt.steg(h, i) || this.solur.styr(h, i, s) || this.grotta.styr(h, i, s) || this.kameler.styr(h, i, s) || this.los.styr(h, i, s) || this.orm.styr(h, i, s) || this.glas.styr(h, i, s) || this.matta.styr(h, i, s);
  }
  /** Den som just skuttade tillbaka från den heta sanden pustar ut ett ögonblick, så att den inte springer rakt ut igen. */
  spaken(h: HundLage, i: 0 | 1, s: Styrning): Styrning | null {
    return this.sol.vilar(i) ? { ...s, x: 0, z: 0, hopp: 0 } : this.grotta.spaken(h, i, s);
  }

  // ---------- Knappen ----------
  formaga(h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb') {
    if (this.glas.vidHandtag(h, i)) return this.glas.dra(h, i);
    if (vad === 'skall') this.solur.skall(h, i), this.grotta.skall(h), this.orm.skall(i), this.glas.skall(i), this.matta.skall();
    else this.matta.hugg();
    this.port.formaga(h, i, vad);
    this.ping.formaga(i, vad);
    this.los.formaga(h, i, vad);
  }
  handling(h: HundLage, i: 0 | 1): Extract<Handling, { typ: 'egen' }> | null {
    if (this.kameler.vid(h, i)) return { typ: 'egen', id: 'kamel' };
    return this.dyn.handling(h, i) ?? this.grotta.handling(h, i) ?? this.oas.handling(h) ?? this.glas.handling(h, i) ?? this.matta.handling(h, i);
  }
  gor(h: HundLage, i: 0 | 1, id: string) {
    if (this.vila[i] > 0) return;
    if (id === 'dynen') return this.dyn.gor(h, i);
    this.vila[i] = 0.35;
    if (['fackla', 'nosa', 'hog', 'gnag'].includes(id)) this.grotta.gor(h, i, id);
    else if (id === 'lyft') return;
    else if (id === 'kamel') this.kameler.stigPa(h, i);
    else if (id === 'glas') this.glas.hoppaIn(h, i);
    else if (id === 'tofs') this.matta.dra(h, i);
    else this.oas.gor(h, i, id);
  }
  grepp() {
    return [...this.solur.grepp(), ...this.port.grepp(), ...this.los.grepp(), ...this.orm.grepp(), ...this.ping.grepp()];
  }

  // ---------- Efter att hundarna har rört sig ----------
  steg(styr: readonly [Styrning, Styrning]) {
    this.solur.steg();
    this.port.steg();
    this.sol.steg();
    this.dyn.steg();
    this.grotta.steg();
    const lopp = this.kameler.antal;
    this.kameler.steg();
    // Vinnaren får en röd fez och tvåan en blomkrans.
    if (this.kameler.antal > lopp) for (const i of [0, 1] as const) (this.oas.hatt[i] = this.kameler.vinnare === i ? 1 : KRANS), (this.oas.bytte[i] = 0);
    this.oas.steg();
    this.boll.steg(styr);
    this.los.steg();
    this.orm.steg();
    this.ping.steg();
    this.mumie.steg();
    this.glas.steg(styr);
    this.matta.steg();
  }
  /** Bubblan lämnar aldrig någon på sand som blir het. Är vännen där ute landar hunden på närmaste ställe som alltid är svalt. */
  utanfor(i: 0 | 1, p: { x: number; y: number; z: number }) {
    return this.solur.behovs(i, p) ?? this.grotta.utanfor(i, p) ?? (p === this.v.hundar[i] || this.sol.mork > 0.5 ? null : this.sol.narmast(p.x, p.z));
  }
  finns(vad: 'godis' | 'ben', nr: number) {
    if (vad === 'ben') return nr === 0 ? this.dyn.klar > INST.handling.fyndTid : nr === 1 ? this.boll.lage === 'framme' : this.mumie.oppen;
    // Där hägringen till sist löser upp sig ligger det ett ben på riktigt.
    const g = this.v.bana.godis[nr], [x, z] = this.plan.oas.hagring.at(-1)!;
    return g.x !== x || g.z !== z || this.oas.funnen;
  }
  /** Glasögonen sitter på statyn uppe på taket. Mattan flyger förbi rakt under dem först. */
  sakFramme() {
    return this.matta.framme;
  }
  losta() {
    return [...this.port.losta(), ...this.grotta.losta(), ...this.orm.losta(), ...this.ping.losta(), ...this.glas.losta(), ...this.matta.losta()];
  }

  // ---------- Datorns hund ----------
  kompis(i: 0 | 1, s: Styrning, ledare: boolean, tarExtra: boolean): Styrning | null {
    if (this.skutt.nu[i]) return s;
    const [mx, mz] = this.plan.mumie.marke, van = this.v.hundar[i ? 0 : 1], h = this.v.hundar[i], vill = !this.v.ben.has(2) && h.y > 5 && h.z < this.plan.sal.dorr.z - 1.4 && (ledare ? tarExtra && this.ping.klar && Math.abs(h.z - mz) < 12 : Math.hypot(van.x - mx, van.z - mz) < 3);
    return this.solur.kompis(i, s) ?? this.port.kompis(i, s, ledare) ?? this.grotta.kompis(i, s) ?? this.kameler.kompis(i, s, ledare) ?? this.los.kompis(i, s, ledare) ?? this.orm.kompis(i, s) ?? this.boll.kompis(i, s, ledare) ?? this.ping.kompis(i, s, ledare) ?? this.mumie.kompis(i, s, vill) ?? this.glas.kompis(i, s, ledare) ?? this.matta.kompis(i, s, ledare);
  }
  /** Sant högst en gång i sekunden: då får datorns hund skälla igen. */
  far(i: 0 | 1, steg = 54) {
    const n = this.v.stegNr, nu = n === this.skallde[i] || n - this.skallde[i] > steg;
    if (nu) this.skallde[i] = n;
    return nu;
  }
  /** Den följer aldrig med ut på het sand. */
  folj(i: 0 | 1): [number, number] | null {
    const van = this.v.hundar[i ? 0 : 1];
    return this.plan.hetta.falt.some((y) => inom(y, van)) && this.sol.mork < 0.5 ? [0, 0] : null;
  }
  runt(): [number, number, number][] {
    const k = this.plan.orm.korg;
    return [...this.plan.hetta.socklar.map(([x, z, r]): [number, number, number] => [x, z, r]), ...this.plan.hinder.map((q): [number, number, number] => [q.x, q.z, q.r]), ...this.grotta.runt(), ...this.kameler.runt(), ...this.oas.runt(), ...this.boll.runt(), [k[0], k[1], k[2]], ...this.mumie.runt()];
  }
}

export const iOknen = (v: Varld) => v.egna as Oknen;
export const oknen = (plan: Okenplan, pussel: Egna['pussel']): Egna => ({ skapa: (v, bygg) => new Oknen(v, bygg, plan), pussel });
