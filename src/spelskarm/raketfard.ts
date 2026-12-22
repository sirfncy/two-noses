import * as THREE from 'three';
import { BRUS, glsl, slump, tiden } from './former';
import { mjuk } from './rymdform';

/** Färden upp genom norrskenet: ridåerna som snurrar sig runt raketen, och allt som susar förbi. Raketen står still, och det är världen som rör sig. */
const { sin, cos, PI, min, abs } = Math;
const N = 120, STRECK = 60;
/** Varje ridå har en färg längst ner och en annan högre upp. `varv` är hur många gånger den går runt raketen, och `h` hur hög den är. */
const RIDAER = [
  { fas: 0.4, nere: '#5dffa8', uppe: '#4fd6ff', r: 2.05, h: 1.5, varv: 1.9 },
  { fas: 2.6, nere: '#9dffd8', uppe: '#b48cff', r: 2.75, h: 1.9, varv: 1.5 },
  { fas: 4.6, nere: '#5dffa8', uppe: '#ff9be0', r: 3.6, h: 2.4, varv: 1.2 },
];

/** En ridå av norrsken: en ljus nederkant med strålar som reser sig uppåt och tonar bort. */
class Rida {
  readonly m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private lage = new Float32Array(N * 2 * 3);
  constructor(nere: string, uppe: string, fro: number) {
    const g = new THREE.BufferGeometry(), uv = new Float32Array(N * 4), index: number[] = [];
    for (let i = 0; i < N; i++) {
      uv.set([i / (N - 1), 0, i / (N - 1), 1], i * 4);
      if (i < N - 1) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('uv', new THREE.BufferAttribute(uv, 2)).setIndex(index);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden, styrka: { value: 1 } },
      // Där ridån vänder ser man den från kanten. Där tonar den bort, så att inget blir en rak linje.
      vertexShader: 'varying vec2 vU;varying float vZ,vK;void main(){vU=uv;vZ=position.z;vec3 mot=normalize(cameraPosition-position);vK=abs(dot(normalize(vec3(position.x,0.,position.z)),mot));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `${BRUS}uniform float tid,styrka;varying vec2 vU;varying float vZ,vK;void main(){float s=vU.x,k=vU.y;
float r=n3(vec3(s*34.+${fro.toFixed(1)},tid*1.1,k*.7)),r2=n3(vec3(s*90.,tid*1.7,${fro.toFixed(1)})),lang=.45+.75*n3(vec3(s*11.,tid*.8,${(fro + 3).toFixed(1)}));
float a=smoothstep(0.,.06,k)*(exp(-k/lang*2.6)*(.12+.95*r*r+.3*r2*r)+exp(-k*18.)*.24)*(1.-smoothstep(.6,1.,k));
// Framför raketen är den tunnare, så att nosarna i fönstret syns.
a*=smoothstep(0.,.3,s)*(1.-smoothstep(.62,1.,s))*styrka*mix(2.3,.85,smoothstep(-.4,1.4,vZ))*smoothstep(.04,.6,vK);
gl_FragColor=vec4(mix(${glsl(nere)},${glsl(uppe)},smoothstep(.05,.7,k))*(1.+a*.25),min(.82,a));
#include <colorspace_fragment>
}`,
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 1;
  }
  satt(nederkant: (s: number) => readonly [number, number, number, number], styrka: number) {
    for (let i = 0; i < N; i++) {
      const [v, r, y, h] = nederkant(i / (N - 1));
      this.lage.set([sin(v) * r, y, cos(v) * r, sin(v) * (r + h * 0.24), y + h, cos(v) * (r + h * 0.24)], i * 6);
    }
    this.m.geometry.attributes.position.needsUpdate = true;
    this.m.material.uniforms.styrka.value = styrka;
  }
}

export class Fard {
  readonly g = new THREE.Group();
  private ridaer = RIDAER.map((q, i) => new Rida(q.nere, q.uppe, i * 5 + 1));
  private streck: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  constructor() {
    this.streck = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: '#dfe8ff', transparent: true, opacity: 0.7, depthWrite: false, fog: false }), STRECK);
    this.streck.frustumCulled = false;
    this.g.add(this.streck, ...this.ridaer.map((b) => b.m));
  }
  /** s är tiden sedan färden började. Norrskenet sveper in uppifrån, snurrar sig runt raketen och blir kvar där nere. fart är hur fort allt susar förbi. */
  rita(t: number, s: number, fart: number) {
    this.ridaer.forEach((b, i) => {
      const q = RIDAER[i], in_ = mjuk((s - 0.1 - i * 0.12) / 0.8), ut = mjuk((s - 1.7 - i * 0.14) / 0.9);
      b.m.visible = in_ > 0 && ut < 1;
      const mitt = 9 * (1 - in_) - 9 * ut, lang = 4.6 + i * 0.8;
      b.satt((k) => {
        const slut = abs(k - 0.5) * 2, v = q.fas + k * 2 * PI * q.varv - s * (2.5 - i * 0.45), bukt = 0.16 * sin(k * 19 + t * 2.3 + i) + 0.1 * sin(k * 41 - t * 3.1);
        // Ändarna viker ut från raketen, så att ridån kommer någonstans ifrån.
        return [v, q.r + bukt + slut ** 3 * 2.6, mitt - 0.4 + (k - 0.5) * lang + 1.5 + 0.18 * sin(k * 13 + t * 1.9 + i * 2), q.h * (0.7 + 0.3 * sin(k * PI))];
      }, 0.95 * min(1, in_ * 1.6) * (1 - ut));
    });
    const o = new THREE.Object3D();
    this.streck.material.opacity = 0.75 * min(1, fart);
    this.streck.visible = fart > 0.02;
    for (let i = 0; i < STRECK; i++) {
      const v = i * 2.4, r = 3.4 + slump(i, 1) * 13, y = 16 - ((slump(i, 2) * 34 + t * (22 + slump(i, 3) * 16)) % 34);
      o.position.set(sin(v) * r, y, cos(v) * r - 3);
      o.scale.set(0.016, 0.05 + 0.75 * fart * (0.5 + slump(i, 4)), 0.016).multiplyScalar(0.7 + r * 0.06);
      o.updateMatrix();
      this.streck.setMatrixAt(i, o.matrix);
    }
    this.streck.instanceMatrix.needsUpdate = true;
  }
}
