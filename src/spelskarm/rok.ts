import * as THREE from 'three';
import { farga, ihop } from './former';

const N = 60, ljust = new THREE.Color('#ffffff'), morkt = new THREE.Color('#b9adc0');
/** En puff är flera bollar i varandra, ljusa upptill och mörkare under, som ett målat moln. */
const puffen = () => farga(ihop([[0, 0, 0, 0.74], [0.5, 0.05, 0.14, 0.5], [-0.46, -0.06, 0.2, 0.52], [0.05, 0.42, -0.1, 0.55], [-0.08, -0.14, -0.5, 0.48]].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z))), (_x, y) => morkt.clone().lerp(ljust, THREE.MathUtils.smoothstep(y, -0.55, 0.3)));
/** Rök och damm: mjuka moln som växer och krymper bort. Ett enda ritanrop. */
export class Rok {
  readonly m = new THREE.InstancedMesh(puffen(), new THREE.MeshToonMaterial({ vertexColors: true }), N);
  private alla: { p: THREE.Vector3; v: THREE.Vector3; t: number; liv: number; s: number; farg: THREE.Color }[] = [];
  private n = 0;
  private storlek = new THREE.Vector3();
  constructor() {
    this.m.frustumCulled = false;
    for (let i = 0; i < N; i++) {
      this.alla.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 9, liv: 1, s: 0, farg: new THREE.Color('#fff') });
      this.m.setColorAt(i, new THREE.Color('#fff'));
    }
  }
  puff(p: THREE.Vector3, v: readonly [number, number, number], s: number, liv: number, farg: string) {
    const i = this.n++ % N;
    Object.assign(this.alla[i], { t: 0, liv, s });
    this.alla[i].p.copy(p);
    this.alla[i].v.set(...v);
    this.alla[i].farg.set(farg);
  }
  steg(dt: number) {
    const o = new THREE.Matrix4(), vrid = new THREE.Quaternion(), lutning = new THREE.Euler();
    this.m.visible = this.alla.some((q) => q.t < q.liv);
    if (!this.m.visible) return;
    // Bara de som syns ritas, för varje puff har många trianglar.
    let n = 0;
    this.alla.forEach((q, i) => {
      if (q.t >= q.liv) return;
      q.t += dt;
      q.p.addScaledVector(q.v, dt);
      q.v.multiplyScalar(1 - Math.min(1, dt * 1.6));
      const f = Math.min(1, q.t / q.liv), s = q.s * Math.sin(Math.sqrt(f) * Math.PI) + 1e-4;
      // Ingen puff är vänd likadant, och de rullar sakta medan de driver.
      vrid.setFromEuler(lutning.set(0, i * 2.4 + q.t * 0.7, Math.sin(i * 1.7) * 0.45));
      this.m.setColorAt(n, q.farg);
      this.m.setMatrixAt(n++, o.compose(q.p, vrid, this.storlek.set(s, s * 0.92, s)));
    });
    this.m.count = n;
    this.m.instanceMatrix.needsUpdate = this.m.instanceColor!.needsUpdate = true;
  }
}
