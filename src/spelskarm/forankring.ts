import * as THREE from 'three';
import { stenplats } from '../regler/korken';
import { boll, ihop, pa, ring, sak } from './former';
import { ihav } from './havsfarg';
import { sten } from './klippor';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

const P = Math.PI, V3 = THREE.Vector3;
/** Järnringen på en sten, där den stora håller emot med svansen. Den hänger ner tills någon tar i den, och då reser den sig mot hunden. */
export class Forankring {
  /** Mitten på ringen, där svansen tar tag. */
  readonly p = new V3();
  private ogla = new THREE.Group();
  private marke;
  private knapp = new Handlingsknapp('klibb', 0.7);
  private lyft = 0;
  private hall: number;
  /** `mot` är platsen som slangen drar emot. */
  constructor(private vy: Varldsvy, private id: string, private x: number, private z: number, mot: { x: number; z: number }) {
    const [sx, sz] = stenplats({ x, z }, mot);
    this.hall = Math.atan2(x - sx, z - sz);
    vy.lagg(ihav(sak(ihop([pa(sten(0.62, 5, '#8b7bb0'), 0, 0.16, 0, [0, 0.6, 0], [1.05, 0.95, 1]), pa(sten(0.3, 8, '#a79ccc'), 0.52, 0.06, 0.2, [0, 1, 0], [1.2, 0.7, 1]), pa(boll(0.13, '#e0901f', 10), Math.sin(this.hall) * 0.5, 0.62, Math.cos(this.hall) * 0.5)]), 0.045), 0.045), sx, 0, sz);
    this.ogla.add(ihav(sak(ihop([pa(ring(0.27, 0.068, '#ffc933'), 0, -0.27, 0), ...[0.5, 2.3, 4.2].map((a) => pa(boll(0.045, '#fff2b8', 6), Math.cos(a) * 0.27, Math.sin(a) * 0.27 - 0.27, 0.06))]), 0.032), 0.032));
    this.ogla.rotation.order = 'YXZ';
    vy.lagg(this.ogla, sx + Math.sin(this.hall) * 0.62, 0.64, sz + Math.cos(this.hall) * 0.62);
    this.marke = vy.ring(0.85, 'klibb', 'hall', x + Math.sin(this.hall) * 0.7, 0.05, z + Math.cos(this.hall) * 0.7);
    vy.rot.add(this.knapp.g);
    vy.grepp.set(id, () => ({ p: this.p.toArray(), r: 0.12, ut: 0.36 }));
  }
  rita(t: number, dt: number, visa: boolean) {
    const { vy } = this, h = vy.v.hundar[vy.v.med('klibb')], haller = h.fast === this.id, nara = Math.hypot(h.x - this.x, h.z - this.z);
    this.lyft += (+haller - this.lyft) * Math.min(1, dt * 12);
    this.ogla.rotation.set(-this.lyft * (P / 2 - 0.25) + 0.12 * Math.sin(t * 2.1) * (1 - this.lyft), this.hall, 0);
    this.ogla.updateMatrixWorld(true);
    this.p.set(0, -0.4, 0).applyMatrix4(this.ogla.matrixWorld);
    this.marke.rita(t, dt, { visa: visa && nara < 11, nara: nara < 2.6, haller });
    this.knapp.g.position.set(h.x, h.y + 2.5, h.z);
    this.knapp.rita(t, dt, visa && !haller && !vy.film && nara < 2.6, true);
  }
}
