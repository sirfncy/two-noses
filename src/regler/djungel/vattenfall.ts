import { INST } from '../../installningar';
import { ga } from '../samspel';
import { klam, type Skuttare } from '../fjallvagar';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg;
/** Vattenfallet mot klippan till höger, med en grotta bakom. */
export interface Fallplan {
  /** Där vattnet faller, och hur brett det är åt var sida. Grottan börjar bakom. */
  x: number;
  z: number;
  b: number;
  /** Stjälken till jättebladet, som den stora böjer in i vattnet. */
  blad: [x: number, z: number];
  /** Det stora benet därinne. */
  ben: number;
}
/** Bakom vattenfallet: den stora håller jättebladet som ett tak, och den lilla smiter in under det. */
export class Vattenfall extends Del {
  /** Så långt in är bladet böjt: vid 1 rinner vattnet åt sidan. */
  bojt = 0;
  haller = false;
  readonly blot = [0, 0];
  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Fallplan) {
    super(v, bygg, skutt);
    bygg.rund(d.blad[0], 1.2, d.blad[1], 0.3, 1.3, true);
  }
  override grepp() {
    return [{ id: 'jattebladet', x: this.d.blad[0], z: this.d.blad[1], r: -3.4 }];
  }
  steg() {
    const { d, v } = this, haller = v.hundar[this.stor].fast === 'jattebladet';
    if (haller && !this.haller) this.bygg.hand('dino:bladbojs', d.blad[0], 1.5, d.blad[1], this.stor);
    this.haller = haller;
    this.bojt = klam(this.bojt + (haller ? DT / 0.5 : -DT / 0.7), 0, 1);
    v.hundar.forEach((h, i) => {
      this.blot[i] = Math.max(0, this.blot[i] - DT);
      if (h.bubbla || h.ombord || this.bojt > 0.55 || h.x < d.x - 0.7 || Math.abs(h.z - d.z) > d.b) return;
      // Vattnet spolar ut den som försöker, och den som är därinne när vännen släpper.
      this.bygg.skjuts(i as H, -9, 0);
      h.skakar = 1;
      if (this.blot[i] <= 0) this.bygg.hand('plask', h.x, 0.6, h.z, i);
      this.blot[i] = 0.7;
    });
  }
  mal(i: H) {
    const { d } = this;
    if (this.ar(i, 'stor')) return { x: d.blad[0] - 0.9, z: d.blad[1] + 0.9, nara: 0.4, gor: 'hall' as const };
    return this.bojt > 0.9 ? { x: d.x + 2, z: d.z, nara: 0.3 } : { x: d.x - 2.4, z: d.z, nara: 0.4 };
  }
  override kompis(i: H, s: Styrning): Styrning | null {
    const h = this.v.hundar[i];
    // Ut igen innan den stora får släppa.
    if (this.ar(i, 'liten')) return h.x > this.d.x - 0.8 && Math.abs(h.z - this.d.z) < this.d.b && this.v.ben.has(this.d.ben) && !this.fri(h) === false && h.y < 1 ? ga(s, h, this.d.x - 2.6, this.d.z) : null;
    const van = this.v.hundar[this.liten];
    return this.haller && van.x > this.d.x - 0.8 && Math.abs(van.z - this.d.z) < this.d.b ? { ...s, hallerFormaga: true } : null;
  }
}
