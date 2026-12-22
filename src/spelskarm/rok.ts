import * as THREE from 'three';

const N = 60;
/** Rök och damm: mjuka bollar som växer och krymper bort. Ett enda ritanrop. */
export class Rok {
  readonly m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshToonMaterial(), N);
  private alla: { p: THREE.Vector3; v: THREE.Vector3; t: number; liv: number; s: number }[] = [];
  private n = 0;
  constructor() {
    this.m.frustumCulled = false;
    for (let i = 0; i < N; i++) {
      this.alla.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 9, liv: 1, s: 0 });
      this.m.setColorAt(i, new THREE.Color('#fff'));
    }
  }
  puff(p: THREE.Vector3, v: readonly [number, number, number], s: number, liv: number, farg: string) {
    const i = this.n++ % N;
    Object.assign(this.alla[i], { t: 0, liv, s });
    this.alla[i].p.copy(p);
    this.alla[i].v.set(...v);
    this.m.setColorAt(i, new THREE.Color(farg));
    this.m.instanceColor!.needsUpdate = true;
  }
  steg(dt: number) {
    const o = new THREE.Matrix4();
    this.m.visible = this.alla.some((q) => q.t < q.liv);
    if (!this.m.visible) return;
    this.alla.forEach((q, i) => {
      q.t += dt;
      q.p.addScaledVector(q.v, dt);
      q.v.multiplyScalar(1 - Math.min(1, dt * 1.6));
      const f = Math.min(1, q.t / q.liv), s = q.s * Math.sin(Math.sqrt(f) * Math.PI) + 1e-4;
      this.m.setMatrixAt(i, o.makeScale(s, s * 0.92, s).setPosition(q.p));
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
}
