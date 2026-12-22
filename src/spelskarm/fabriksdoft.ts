import * as THREE from 'three';
import { BRUS, dimma, glsl, tiden } from './former';

/** Ett doftstråk som i en serietidning: ett mjukt rosa band som ringlar fram genom luften, med en krok längst fram. Vänder alltid bredsidan mot kameran. */
const doftfarg = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden, df: dimma.farg, dn: dimma.nara, dl: dimma.langt },
  vertexShader: 'attribute vec3 langs;varying vec3 vS;varying float vD;void main(){vS=langs;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
  fragmentShader: `${BRUS}uniform float tid,dn,dl;uniform vec3 df;varying vec3 vS;varying float vD;
void main(){float s=vS.x,u=vS.y,k=n3(vec3(s*.7-tid*1.3,u*1.1+3.,tid*.25)),ut=abs(u)+(k-.5)*.42;
float a=1.-smoothstep(.74,.84,ut),v=u*3.4+sin(s*.8-tid*2.)*1.1+k*1.6;
vec3 f=mix(${glsl('#ff9dbb')},${glsl('#ffbfd0')},smoothstep(-.12,.12,sin(v)));
f=mix(f,${glsl('#fff0f3')},smoothstep(.82,.9,sin(v+.7)));
f=mix(f,${glsl('#ee6f95')},smoothstep(.55,.64,ut));
gl_FragColor=vec4(mix(f,df,smoothstep(dn,dl,vD)*.7),a*vS.z);
#include <colorspace_fragment>
}`,
});

export class Doftband {
  readonly m: THREE.Mesh;
  private lage: Float32Array;
  private langs: Float32Array;
  private p: THREE.Vector3[];
  constructor(private n = 80) {
    this.lage = new Float32Array(n * 6);
    this.langs = new Float32Array(n * 6);
    this.p = Array.from({ length: n }, () => new THREE.Vector3());
    const index: number[] = [];
    for (let i = 0; i < n - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    const g = new THREE.BufferGeometry().setIndex(index).setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('langs', new THREE.BufferAttribute(this.langs, 3));
    this.m = new THREE.Mesh(g, doftfarg);
    this.m.frustumCulled = false;
    this.m.renderOrder = 1;
  }
  /** vag ger mitten från källan, 0, till spetsen, 1, och bred halva bredden där. syns bleknar hela stråket, och mjukt är hur många varv svängarna slipas så att ingen blir spetsig. */
  satt(vag: (f: number, ut: THREE.Vector3) => THREE.Vector3, bred: (f: number) => number, kam: THREE.Vector3, syns: number, mjukt = 0) {
    const { n, p } = this, d = new THREE.Vector3(), s = new THREE.Vector3(), forra = new THREE.Vector3();
    this.m.visible = syns > 0.01;
    if (!this.m.visible) return;
    p.forEach((q, i) => vag(i / (n - 1), q));
    for (let v = 0; v < mjukt; v++) for (let i = 1 + (v % 2); i < n - 1; i += 2) p[i].lerp(d.addVectors(p[i - 1], p[i + 1]).multiplyScalar(0.5), 0.9);
    let l = 0;
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1), q = p[i], b = bred(f);
      if (i) l += q.distanceTo(p[i - 1]);
      d.subVectors(p[Math.min(n - 1, i + 1)], p[Math.max(0, i - 1)]);
      s.subVectors(kam, q).cross(d);
      if (s.lengthSq() < 1e-8) s.copy(forra);
      s.normalize();
      // Bandet vänder sig aldrig tvärt, annars knycklar det ihop sig.
      if (i) s.lerp(forra.multiplyScalar(s.dot(forra) < 0 ? -1 : 1), 0.45).normalize();
      forra.copy(s);
      for (const k of [0, 1]) {
        const o = (i * 2 + k) * 3, u = k * 2 - 1;
        this.lage[o] = q.x + s.x * b * u;
        this.lage[o + 1] = q.y + s.y * b * u;
        this.lage[o + 2] = q.z + s.z * b * u;
        this.langs[o] = l;
        this.langs[o + 1] = u;
        this.langs[o + 2] = syns * Math.min(1, f * 14);
      }
    }
    this.m.geometry.attributes.position.needsUpdate = this.m.geometry.attributes.langs.needsUpdate = true;
  }
}
