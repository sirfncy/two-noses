import * as THREE from 'three';
import { BRUS, dimma } from './former';

const N = 260;
interface Bubbla { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; liv: number; tid: number; vag: number; /** Bubblan far dit i stället för rakt upp. */ mal?: { fran: readonly [number, number, number]; till: THREE.Vector3 } }

/** Alla luftbubblor under vattnet: ur hjälmarna, vid simtagen, ur snäckorna och ur bubbelpelarna. De vinglar uppåt och växer lite. Ett enda ritanrop. */
export class Bubblor {
  readonly g: THREE.InstancedMesh;
  private alla: Bubbla[] = [];
  private nasta = 0;
  private m = new THREE.Matrix4();
  /** Här uppe spricker de mot ytan. */
  tak = 99;

  constructor() {
    this.g = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { dn: dimma.nara, dl: dimma.langt },
      vertexShader: `varying vec3 vN,vV;varying float vD;
void main(){vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);vV=normalize(-mv.xyz);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `${BRUS}uniform float dn,dl;varying vec3 vN,vV;varying float vD;
void main(){vec3 n=normalize(vN);float k=1.-abs(dot(n,normalize(vV)));
float glans=1.-smoothstep(.16,.3,length(n.xy-vec2(-.38,.45)));
vec3 f=mix(vec3(.62,.88,.98),vec3(.95,1.,1.),smoothstep(.45,.9,k));
float a=.12+.78*smoothstep(.45,.85,k);f=mix(f,vec3(1.),glans);a=max(a,glans*.95);
gl_FragColor=vec4(f,a*(1.-smoothstep(dn*1.2,dl,vD))*smoothstep(3.,6.5,vD));
#include <colorspace_fragment>
}`,
    }), N);
    this.g.frustumCulled = false;
    this.g.renderOrder = 4;
  }
  /** En bubbla med radien r. kraft är hur mycket den far iväg åt sidan först, och driv farten i sidled när det strömmar. */
  ny(x: number, y: number, z: number, r: number, kraft = 0.3, upp = 1, driv = 0) {
    const a = Math.random() * 7;
    this.alla[this.nasta] = { x, y, z, vx: driv + Math.cos(a) * kraft * Math.random(), vy: upp * (0.7 + Math.random() * 0.8), vz: Math.sin(a) * kraft * Math.random(), r, liv: 1.6 + Math.random() * 1.8 + r * 6, tid: 0, vag: Math.random() * 7 };
    this.nasta = (this.nasta + 1) % N;
  }
  /** En bubbla som far i en båge från en punkt till en annan och tar slut där. Målet får röra sig under tiden. */
  till(x: number, y: number, z: number, mal: THREE.Vector3, r: number, liv: number) {
    this.alla[this.nasta] = { x, y, z, vx: 0, vy: 0, vz: 0, r, liv, tid: 0, vag: Math.random() * 7, mal: { fran: [x, y, z], till: mal } };
    this.nasta = (this.nasta + 1) % N;
  }
  /** En klunga på en gång. */
  moln(x: number, y: number, z: number, n: number, storst: number, kraft = 1, upp = 1) {
    for (let i = 0; i < n; i++) this.ny(x + (Math.random() - 0.5) * 0.4, y + (Math.random() - 0.5) * 0.3, z + (Math.random() - 0.5) * 0.4, storst * (0.25 + Math.random() ** 2 * 0.75), kraft, upp);
  }
  rita(dt: number) {
    const { m } = this, broms = Math.exp(-dt * 1.8);
    let n = 0;
    for (const b of this.alla) {
      if ((b.tid += dt) > b.liv || b.y > this.tak) continue;
      if (b.mal) {
        const f = b.tid / b.liv, k = f * f * (3 - 2 * f), { fran, till } = b.mal;
        b.x = fran[0] + (till.x - fran[0]) * k + Math.sin(b.tid * 14 + b.vag) * 0.09;
        b.y = fran[1] + (till.y - fran[1]) * k;
        b.z = fran[2] + (till.z - fran[2]) * k + Math.sin(f * Math.PI) * 0.5;
        this.g.setMatrixAt(n++, m.makeScale(b.r, b.r, b.r).setPosition(b.x, b.y, b.z));
        continue;
      }
      b.vx *= broms;
      b.vz *= broms;
      // Stora bubblor stiger fortare.
      b.vy += (1.1 + b.r * 7 - b.vy) * Math.min(1, dt * 2.2);
      b.x += (b.vx + Math.sin(b.tid * 5 + b.vag) * 0.22) * dt;
      b.y += b.vy * dt;
      b.z += (b.vz + Math.cos(b.tid * 4 + b.vag) * 0.16) * dt;
      const s = b.r * Math.min(1, b.tid * 9) * (1 + b.tid * 0.12) * Math.min(1, (b.liv - b.tid) * 5), platt = 1 + Math.sin(b.tid * 9 + b.vag) * 0.1;
      this.g.setMatrixAt(n++, m.makeScale(s * platt, s / platt, s * platt).setPosition(b.x, b.y, b.z));
    }
    this.g.count = n;
    this.g.instanceMatrix.needsUpdate = true;
  }
}
