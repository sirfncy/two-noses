import * as THREE from 'three';
import { ihop, kontur, konturform, malat } from '../former';
import type { Varldsvy } from '../varldsvy';
import type { G, V3 } from './form';
import { klippt } from './klipp';
import type { Snitt } from './snitt';

/** Många stela saker i ett enda ritanrop, till exempel en rad brickor som faller. Var och en har sin egen plats och vridning, och hörnen räknas bara om för den som har rört sig. */
const NAMN = ['position', 'normal', 'kontur'] as const;
const [M, Q, E, A, S] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3()];

export class Stel {
  readonly g = new THREE.Group();
  private geo;
  private bas: Float32Array[];
  private start: number[] = [];
  private forr: THREE.Matrix4[] = [];
  private nytt = false;
  constructor(vy: Varldsvy | null, delar: G[], z: number, d: number, kant = 0.045, q: Snitt | null = null) {
    let n = 0;
    for (const del of delar) {
      konturform(del);
      this.start.push(n);
      this.forr.push(new THREE.Matrix4());
      n += del.attributes.position.count;
    }
    this.start.push(n);
    this.geo = ihop(delar);
    this.bas = NAMN.map((namn) => (this.geo.attributes[namn].array as Float32Array).slice());
    // Hörnen räknas om under spelet, så de får inte slås ihop (se `packa.ts`).
    for (const namn of NAMN) (this.geo.attributes[namn] as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    const m = new THREE.Mesh(this.geo, q?.material ?? malat), k = new THREE.Mesh(this.geo, q ? q.kontur(kant) : kontur(kant));
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = k.frustumCulled = false;
    k.userData.kontur = true;
    this.g.add(m, k);
    vy?.rot.add(this.g);
    vy?.bitar.push({ g: this.g, z, d, klipp: klippt(m, z, d) });
  }
  satt(i: number, m: THREE.Matrix4) {
    if (this.forr[i].equals(m)) return;
    this.forr[i].copy(m);
    const e = m.elements;
    NAMN.forEach((namn, k) => {
      const ut = this.geo.attributes[namn].array as Float32Array, in_ = this.bas[k], f = k ? 0 : 1;
      for (let j = this.start[i] * 3; j < this.start[i + 1] * 3; j += 3) {
        const x = in_[j], y = in_[j + 1], z = in_[j + 2];
        ut[j] = e[0] * x + e[4] * y + e[8] * z + e[12] * f;
        ut[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13] * f;
        ut[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14] * f;
      }
    });
    this.nytt = true;
  }
  /** Samma sak med plats, vridning och storlek. */
  stall(i: number, p: V3 | THREE.Vector3, rot: V3 | THREE.Quaternion = [0, 0, 0], skala: V3 = [1, 1, 1]) {
    this.satt(i, M.compose(Array.isArray(p) ? A.set(...p) : p, Array.isArray(rot) ? Q.setFromEuler(E.set(...rot)) : rot, S.set(...skala)));
  }
  /** Sist i varje bild. */
  klart() {
    if (!this.nytt) return;
    for (const namn of NAMN) this.geo.attributes[namn].needsUpdate = true;
    this.nytt = false;
  }
}
