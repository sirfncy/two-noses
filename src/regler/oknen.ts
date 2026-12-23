import { INST } from '../installningar';
import { inom, Skuttare } from './fjallvagar';
import { Dynen, type Dynplan } from './oken/dynen';
import { Formorkelsen, type Solport } from './oken/formorkelsen';
import { Solen, type Hetta } from './oken/solen';
import { Soluren, type Solurplan } from './oken/soluren';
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
  private vila = [0, 0];
  /** Steget då datorns hund skällde senast. Svaret är detsamma hur många gånger man än frågar i samma steg. */
  private skallde = [-99, -99];

  constructor(readonly v: Varld, bygg: Byggare, readonly plan: Okenplan) {
    this.sol = new Solen(v, bygg, plan.hetta, this.skutt);
    this.solur = new Soluren(v, bygg, plan.solur, this.sol);
    this.port = new Formorkelsen(v, bygg, plan.port, this.sol);
    this.dyn = new Dynen(v, bygg, plan.dyn, this.sol);
    for (const q of plan.hinder) bygg.rund(q.x, q.y + q.h, q.z, q.r, q.h, true);
  }

  // ---------- Så flyttar kapitlet hundarna ----------
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    this.vila[i] -= DT;
    return this.skutt.steg(h, i) || this.solur.styr(h, i, s);
  }
  /** Den som just skuttade tillbaka från den heta sanden pustar ut ett ögonblick, så att den inte springer rakt ut igen. */
  spaken(_h: HundLage, i: 0 | 1, s: Styrning): Styrning | null {
    return this.sol.vilar(i) ? { ...s, x: 0, z: 0, hopp: 0 } : null;
  }

  // ---------- Knappen ----------
  formaga(h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb') {
    if (vad === 'skall') this.solur.skall(h, i);
    this.port.formaga(h, i, vad);
  }
  handling(h: HundLage, i: 0 | 1): Extract<Handling, { typ: 'egen' }> | null {
    return this.dyn.handling(h, i);
  }
  gor(h: HundLage, i: 0 | 1, id: string) {
    if (this.vila[i] > 0) return;
    if (id === 'dynen') this.dyn.gor(h, i);
  }
  grepp() {
    return [...this.solur.grepp(), ...this.port.grepp()];
  }

  // ---------- Efter att hundarna har rört sig ----------
  steg(_styr: readonly [Styrning, Styrning]) {
    this.solur.steg();
    this.port.steg();
    this.sol.steg();
    this.dyn.steg();
  }
  finns(vad: 'godis' | 'ben', nr: number) {
    if (vad === 'ben' && nr === 0) return this.dyn.klar > INST.handling.fyndTid;
    return true;
  }
  losta() {
    return [...this.port.losta()];
  }

  // ---------- Datorns hund ----------
  kompis(i: 0 | 1, s: Styrning, ledare: boolean): Styrning | null {
    if (this.skutt.nu[i]) return s;
    return this.solur.kompis(i, s) ?? this.port.kompis(i, s, ledare);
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
    return [...this.plan.hetta.socklar.map(([x, z, r]): [number, number, number] => [x, z, r]), ...this.plan.hinder.map((q): [number, number, number] => [q.x, q.z, q.r])];
  }
}

export const iOknen = (v: Varld) => v.egna as Oknen;
export const oknen = (plan: Okenplan, pussel: Egna['pussel']): Egna => ({ skapa: (v, bygg) => new Oknen(v, bygg, plan), pussel });
