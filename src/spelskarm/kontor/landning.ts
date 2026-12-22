import type * as THREE from 'three';
import type { HundLage, Varld } from '../../regler/varld';
import type { Varldsvy } from '../varldsvy';
import type { Framkomst, Utsikt } from '../vy';

/** Tills vidare: bara slutet, så att rymden går att granska. */
export class Landning implements Framkomst {
  t = 0;
  fore: HundLage[];
  constructor(v: Varld, _vy: Varldsvy, _skall: (hund: number) => void) { this.fore = v.hundar.map((h) => ({ ...h })); }
  get skylt() { return this.t > 0.2; }
  get slut() { return this.t > 1; }
  hoppa(_helt = false) { this.t = 1; }
  stang() {}
  steg(dt: number) { this.t += dt; }
  flyg(_kam: THREE.PerspectiveCamera): Utsikt | void {}
}
