import * as THREE from 'three';
import { INST } from '../../installningar';
import type { Jakten } from '../../regler/djungel/jakten';
import type { Varldsvy } from '../varldsvy';
import { blanda, klam, mjuk } from './del';

const N = INST.dino.jakt.kast, R = 0.5;
/** Stocken som tyrannosaurien biter av trädet innan, slänger över dem och som sedan rullar emot dem. Bilden följer reglerna: `fall` är hur långt den har flugit och `rullar()` var den är på marken. */
export class Rullstock {
  private fran = new THREE.Vector3();
  private vrid = 0;
  private flyger = false;
  private i = 0;
  private kross = -1;
  constructor(readonly g: THREE.Object3D, private J: Jakten, private k: number) {
    g.rotation.order = 'YXZ';
    g.visible = false;
  }
  /** Har den stocken i munnen just nu? Då gapar den runt den. */
  get iMun() {
    return this.i > 0 && !this.flyger && this.kross < 0;
  }
  /** `mun` är platsen mitt i gapet, `vrid` hur den är vänd, `av` om trädet innan har gått itu och `rexz` var den är. */
  rita(vy: Varldsvy, mun: THREE.Vector3, vrid: number, av: boolean, rexz: number, dt: number) {
    const { J, k, g } = this, fall = J.fall[k], q = J.d.trad[k];
    if (!av && !fall) { this.i = 0; this.flyger = false; this.kross = -1; g.visible = false; return; }
    this.i = Math.min(1, this.i + dt / 0.12);
    g.visible = J.lage !== 'framme' && this.kross < 0.8;
    g.scale.setScalar(mjuk(this.i));
    if (!fall) {
      g.position.copy(mun);
      // Det blå bandet är till vänster, i den lillas spår.
      g.rotation.set(0, vrid + Math.PI, 0);
      return;
    }
    if (!this.flyger) (this.flyger = true), this.fran.copy(g.position), (this.vrid = g.rotation.y);
    const zl = q.z - N.slar * N.rullar, f = klam(fall), z = J.rullar(k);
    if (f < 1) {
      // I en hög båge över hundarna. Den snurrar ett varv och landar på tvären.
      g.position.set(blanda(this.fran.x, J.mitt, f), blanda(this.fran.y, R, f * f) + Math.sin(f * Math.PI) * 3.4, blanda(this.fran.z, zl, f));
      g.rotation.set(-f * 5, blanda(this.vrid, (Math.round(this.vrid / (Math.PI * 2)) + 1) * Math.PI * 2, mjuk(f, 0, 0.85)), 0);
      return;
    }
    // Den studsar till en gång, och rullar sedan emot dem.
    const gatt = z - zl, studs = Math.max(0, Math.sin(klam(gatt / 1.3) * Math.PI)) * 0.45;
    g.position.set(J.mitt, R + studs, z);
    g.rotation.set(gatt / R, 0, 0);
    // Tyrannosaurien springer rakt igenom den.
    if (this.kross < 0 && J.klart[k] && rexz < q.z + 2.6) { this.kross = 0; vy.puff(J.mitt, 0.8, q.z, '#e8c894', 14, 6); }
    if (this.kross >= 0) {
      this.kross += dt;
      const e = this.kross;
      g.position.set(J.mitt + e * 24, R + e * 9 - e * e * 9, q.z + e * 5);
      g.rotation.set(e * 6, -e * 2.4, -e * 0.6);
    }
  }
}
