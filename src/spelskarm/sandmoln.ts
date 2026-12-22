import * as THREE from 'three';

const N = 60;
/** Sand som virvlar upp: mjuka moln utan kant, som växer sakta och lägger sig. Ett enda ritanrop. */
export class Sandmoln {
  readonly m: THREE.InstancedMesh;
  private alla: { p: THREE.Vector3; v: THREE.Vector3; t: number; liv: number; s: number }[] = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 9, liv: 1, s: 0 }));
  private n = 0;
  private styrka = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
  constructor() {
    const g = new THREE.IcosahedronGeometry(1, 3).setAttribute('styrka', this.styrka);
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'attribute float styrka;varying float vS;varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);vS=styrka;vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
      fragmentShader: `varying float vS;varying vec3 vN,vV;void main(){float m=dot(normalize(vN),normalize(vV));gl_FragColor=vec4(mix(vec3(.93,.75,.44),vec3(1.,.93,.7),smoothstep(-.2,.9,normalize(vN).y)),vS*smoothstep(.1,.75,m));
#include <colorspace_fragment>
}`,
    }), N);
    this.m.frustumCulled = false;
    this.m.renderOrder = 3;
  }
  puff(p: THREE.Vector3, v: readonly [number, number, number], s: number, liv: number) {
    const q = this.alla[this.n++ % N];
    Object.assign(q, { t: 0, liv, s });
    q.p.copy(p);
    q.v.set(...v);
  }
  /** Ett moln åt alla håll längs botten. */
  runt(x: number, y: number, z: number, n: number, kraft: number, s: number, liv = 1.5) {
    for (let k = 0; k < n; k++) { const a = (k / n) * 2 * Math.PI + Math.random(); this.puff(new THREE.Vector3(x + Math.cos(a) * s * 0.6, y, z + Math.sin(a) * s * 0.6), [Math.cos(a) * kraft, 0.35 * kraft, Math.sin(a) * kraft], s * (0.7 + Math.random() * 0.6), liv * (0.7 + Math.random() * 0.5)); }
  }
  steg(dt: number) {
    const o = new THREE.Matrix4();
    let n = 0;
    for (const q of this.alla) {
      if ((q.t += dt) >= q.liv) continue;
      q.p.addScaledVector(q.v, dt);
      q.v.multiplyScalar(Math.exp(-dt * 2.4));
      const f = q.t / q.liv, s = q.s * (0.45 + 0.95 * Math.sqrt(f));
      this.styrka.setX(n, 0.85 * Math.min(1, f * 8) * (1 - f) ** 1.3);
      this.m.setMatrixAt(n++, o.makeScale(s * 1.15, s * 0.8, s * 1.15).setPosition(q.p));
    }
    this.m.count = n;
    this.m.visible = n > 0;
    this.styrka.needsUpdate = this.m.instanceMatrix.needsUpdate = true;
  }
}
