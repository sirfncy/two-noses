import * as THREE from 'three';
import type { Mattvag } from '../../regler/oken/mattan';

/** En plats på mattans väg: punkten, framåt, uppåt och åt höger. */
export interface Ramlage { p: THREE.Vector3; t: THREE.Vector3; u: THREE.Vector3; h: THREE.Vector3 }
export const nyttlage = (): Ramlage => ({ p: new THREE.Vector3(), t: new THREE.Vector3(0, 0, -1), u: new THREE.Vector3(0, 1, 0), h: new THREE.Vector3(1, 0, 0) });
const mjukt = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

/** Mattans väg som bilden ser den. Reglerna vet var den är och åt vilket håll den går. Här finns också vad som är uppåt: rakt upp i gångarna, men genom schaktet och i bågen över taket följer det med runt. */
export class Ram {
  private p: THREE.Vector3[] = [];
  private t: THREE.Vector3[] = [];
  private u: THREE.Vector3[] = [];
  readonly langd: number;
  constructor(readonly vag: Mattvag, private ds = 0.5) {
    const n = Math.ceil(vag.langd / ds) + 1, vid = (s: number) => new THREE.Vector3(...vag.vid(s).p), q = new THREE.Quaternion(), w = new THREE.Vector3(), u = new THREE.Vector3(0, 1, 0);
    this.langd = vag.langd;
    for (let i = 0; i < n; i++) {
      const s = i * ds;
      this.p.push(vid(s));
      this.t.push(vid(Math.min(s + 0.8, vag.langd - 0.02)).sub(vid(Math.max(s - 0.8, 0))).normalize());
    }
    this.t.forEach((t, i) => {
      if (i) u.applyQuaternion(q.setFromUnitVectors(this.t[i - 1], t));
      // Rakt uppåt gäller så länge vägen inte själv går uppåt.
      const l = w.set(0, 1, 0).addScaledVector(t, -t.y).length();
      if (l > 0.05) u.lerp(w.divideScalar(l), mjukt((l - 0.35) / 0.5) * 0.4);
      this.u.push(u.addScaledVector(t, -u.dot(t)).normalize().clone());
    });
  }
  /** `s` är meter från början. Före början och efter slutet fortsätter vägen rakt fram. */
  vid(s: number, ut = nyttlage()): Ramlage {
    const x = s / this.ds, i = Math.max(0, Math.min(this.p.length - 2, Math.floor(x))), f = Math.max(0, Math.min(1, x - i)), over = (x - i - f) * this.ds;
    ut.t.lerpVectors(this.t[i], this.t[i + 1], f).normalize();
    ut.p.lerpVectors(this.p[i], this.p[i + 1], f).addScaledVector(ut.t, over);
    ut.u.lerpVectors(this.u[i], this.u[i + 1], f);
    ut.u.addScaledVector(ut.t, -ut.u.dot(ut.t)).normalize();
    ut.h.crossVectors(ut.t, ut.u);
    return ut;
  }
}
