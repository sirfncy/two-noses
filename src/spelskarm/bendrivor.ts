import * as THREE from 'three';
import type { Handelse } from '../regler/varld';
import { klumpfarg } from './fjallfarg';
import { type Klumpar, Narflock } from './fjallflock';
import type { Snorok } from './fjallhund';
import { slump } from './former';
import { snohog } from './stoppvy';
import type { Varldsvy } from './varldsvy';

/** De små snöhögarna som benen sticker upp ur (`sticker` i banan). När benet är taget rasar högen ihop. */
export class Bendrivor {
  private hogar: { n: number; x: number; y: number; z: number; f: number }[];
  private flock: Narflock;
  constructor(private vy: Varldsvy, yta: (x: number, z: number) => number, private klumpar: Klumpar, private rok: Snorok) {
    this.hogar = vy.v.bana.godis.flatMap((g, n) => (g.sticker ? [{ n, x: g.x, y: Math.abs(yta(g.x, g.z) - g.y + 0.5) < 0.4 ? yta(g.x, g.z) : g.y - 0.5, z: g.z, f: vy.v.godis.has(n) ? 0 : 1 }] : []));
    this.flock = new Narflock(vy, [{ g: snohog(), kant: 0.035, material: klumpfarg }], this.hogar.length);
  }
  handelse(h: Handelse) {
    if (h.typ !== 'godis') return;
    const q = this.hogar.find((k) => Math.hypot(k.x - h.x, k.z - h.z) < 0.3);
    if (!q) return;
    for (let k = 0; k < 9; k++) {
      const v = (k / 9) * 2 * Math.PI + slump(k, 1), l = 0.8 + slump(k, 2) * 0.7;
      this.rok.puff([q.x + Math.sin(v) * 0.3, q.y + 0.2, q.z + Math.cos(v) * 0.3], [Math.sin(v) * 1.5, 0.6, Math.cos(v) * 1.5], 0.26, 0.7, 0.7, 2.1);
      this.klumpar.kasta([q.x, q.y + 0.2, q.z], [q.x + Math.sin(v) * l, q.y - 0.2, q.z + Math.cos(v) * l], 0.5 + slump(k, 3) * 0.4, 0.5, 0.1);
    }
  }
  rita(dt: number) {
    const o = new THREE.Matrix4(), v = new THREE.Quaternion(), upp = new THREE.Vector3(0, 1, 0);
    this.flock.borja();
    for (const q of this.hogar) {
      // Kvar blir en låg och bred hög, så att det syns att någon har grävt där.
      q.f += ((this.vy.v.godis.has(q.n) ? 0 : 1) - q.f) * Math.min(1, dt * 7);
      this.flock.lagg(q.z, o.compose(new THREE.Vector3(q.x, q.y - 0.05, q.z), v.setFromAxisAngle(upp, q.n * 1.7), new THREE.Vector3(0.86 - 0.16 * q.f, 0.2 + 0.5 * q.f, 0.86 - 0.16 * q.f)));
    }
    this.flock.klar();
  }
}
