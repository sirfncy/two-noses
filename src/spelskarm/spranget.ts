import * as THREE from 'three';
import type { Rockan } from '../regler/rockan';
import { boll, BRUS, farga, glsl, pa, slump } from './former';
import { Flock, samman, vattnet } from './havsfarg';
import { fiskfarg, fiskform } from './havsliv';
import type { Varldsvy } from './varldsvy';

const P = Math.PI, { sin, cos, min, max } = Math;
/** Så många flygfiskar, och så långt framför rockan och åt sidan de hoppar. Aldrig bakom den, för där är kameran. */
const FISKAR = 10, FRAM = [1, 15], UT = [5.6, 11.5], DROPPAR = 90;
/** Sekunder som ett hopp tar, och hur stor del av varvet fisken är ute ur vattnet. */
const VARV = 1.7, UTE = 0.72;

/** En flygfisk: en smal fisk med fyra långa vingar som den glider på. */
function flygfisk() {
  const vinge = (s: number, z: number, l: number) => pa(boll(0.5, (x) => (s * x > 0.24 ? '#ffffff' : '#d8f1ff'), 12), s * (0.1 + l * 0.42), 0.1, z - l * 0.2, [0.1, s * 0.62, s * 0.3], [l, 0.05, 0.4]);
  return samman([fiskform(0), ...[-1, 1].flatMap((s) => [vinge(s, 0.12, 1), vinge(s, -0.26, 0.36)])]);
}

/** Regnbågen: sex målade band som växer fram från vänster. */
const bagen = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { f: { value: 0 } },
  vertexShader: 'varying vec2 vU;void main(){vU=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `${BRUS}uniform float f;varying vec2 vU;void main(){float r=length(vU),a=1.-atan(vU.y,vU.x)/3.14159,n=n3(vec3(a*26.,r*9.,2.))-.5,b=(r-.74)/.26*6.+n*.55;
vec3 c=${['#c9a9f2', '#8fd0f7', '#a5e8ae', '#ffee9c', '#ffc684', '#ff9f92'].map((q, i, l) => (i === l.length - 1 ? glsl(q) : `mix(${glsl(q)},`)).join('')}${['4.92,5.08', '3.92,4.08', '2.92,3.08', '1.92,2.08', '.92,1.08'].map((q) => `,smoothstep(${q},b))`).join('')};
float kant=smoothstep(0.,.5,b)*smoothstep(6.,5.5,b);gl_FragColor=vec4(c,kant*(.5+.2*n)*smoothstep(0.,.3,vU.y)*smoothstep(a-.12,a+.05,f*1.2));
#include <colorspace_fragment>
}`,
});

/** Rockans språng ovanför ytan: flygfiskar som hoppar bredvid, droppar som glittrar från vingspetsarna och en regnbåge i stänket. Under ytan kostar det ingenting. */
export class Spranget {
  private fiskar = new Flock(flygfisk(), FISKAR, 0.028, ['#8fd0ff', '#ffb7b0', '#a9f0dc', '#b9b9ff'], fiskfarg);
  private droppar = new Flock(farga(new THREE.IcosahedronGeometry(1, 1), '#c9ecff'), DROPPAR, 0);
  private bage = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.1).translate(0, 0.45, 0), bagen());
  private lage = Array.from({ length: DROPPAR }, () => new THREE.Vector4(0, -99, 0, 0));
  private fart = Array.from({ length: DROPPAR }, () => new THREE.Vector3());
  private ute = Array<boolean>(FISKAR).fill(false);
  private nr = 0;
  private dropp = 0;
  private tid = 0;
  private o = new THREE.Object3D();
  constructor(vy: Varldsvy, private q: Rockan) {
    this.droppar.m.castShadow = false;
    this.bage.scale.setScalar(46);
    this.bage.renderOrder = 1;
    this.bage.frustumCulled = false;
    this.o.rotation.order = 'YXZ';
    vy.rot.add(this.fiskar.g, this.droppar.g, this.bage);
    this.visa(false);
  }
  private visa(ja: boolean) {
    this.fiskar.g.visible = this.droppar.g.visible = this.bage.visible = ja;
  }
  private slapp(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number) {
    const n = this.nr++ % DROPPAR;
    this.lage[n].set(x, y, z, r);
    this.fart[n].set(vx, vy, vz);
  }
  /** `lut` är hur rockan lutar i bilden och `slag` hur långt ner vingspetsarna är. */
  rita(dt: number, lut: number, slag: number) {
    const { q, o } = this, { p } = q, f = (q.d - p.hopp[0]) / (p.hopp[1] - p.hopp[0]);
    // Först när skummet har täckt bilden och vattnet är borta.
    // Efter hoppet finns allt kvar tills skummet täcker bilden igen.
    this.visa((q.hoppar || this.bage.visible) && vattnet.under.value < 0.5);
    if (!this.bage.visible) return void (this.ute.fill(false), (this.tid = 0));
    this.tid += dt;
    this.bage.position.set(q.x * 0.3 - 15, p.yta - 3, q.z - 150);
    this.bage.material.uniforms.f.value = min(1, f * 2.2);
    for (let k = 0; k < FISKAR; k++) {
      // Var och en har sin egen bana och sin egen takt, så att de aldrig hoppar in i varandra och några alltid är uppe.
      const s = k % 2 ? 1 : -1, nr = k >> 1, sida = FISKAR / 2, a = (this.tid / VARV + (nr * 2) / sida + (k % 2) * 0.1) % 1, u = a / UTE, ute = u < 1, x = s * (UT[0] + ((UT[1] - UT[0]) * ((nr * 3 + (k % 2)) % sida)) / (sida - 1) + u * 0.5), h = 1.9 + 1.7 * slump(k, 73);
      const y = p.yta - 0.25 + h * 4 * u * (1 - u), z = q.z - FRAM[0] - (FRAM[1] - FRAM[0]) * ((nr + 0.5 * slump(k, 74)) / sida) - (u - 0.5) * 3.4;
      if (ute !== this.ute[k]) {
        this.ute[k] = ute;
        for (let i = 0; i < 6; i++) this.slapp(x + (slump(i, k) - 0.5) * 0.5, p.yta + 0.05, z, (slump(i, k + 3) - 0.5) * 2.4, 2 + 2.4 * slump(i, k + 5), -q.fart * 0.7 + (slump(i, k + 7) - 0.5) * 2, 0.05 + 0.07 * slump(i, k + 9));
      }
      o.position.set(x, y, z);
      o.rotation.set(-Math.atan2(h * 4 * (1 - 2 * u) / (VARV * UTE), q.fart + 3), P - s * (0.5 - 0.3 * u), s * 0.25 + sin(this.tid * 9 + k) * 0.1);
      o.scale.setScalar(ute ? (1.25 + 0.35 * slump(k, 75)) * min(1, 0.05 + 12 * min(u, 1 - u)) : 0.0001);
      o.updateMatrix();
      this.fiskar.m.setMatrixAt(k, o.matrix);
    }
    this.fiskar.klar();
    // Vattnet rinner av vingspetsarna, mest i början.
    for (this.dropp += dt * 46 * max(0.15, 1 - f * 1.3); this.dropp > 1; this.dropp--) {
      const s = this.nr % 2 ? 1 : -1, r = 1.6 + 1.9 * slump(this.nr, 76);
      this.slapp(q.x + s * r * cos(lut), q.y - s * r * sin(lut) - slag * r * 0.12, q.z + 0.5 + slump(this.nr, 77), s * 0.7, 0.6 * slump(this.nr, 78), -q.fart * 0.82, 0.045 + 0.075 * slump(this.nr, 79));
    }
    o.rotation.set(0, 0, 0);
    this.lage.forEach((v, k) => {
      const w = this.fart[k];
      w.y -= 9 * dt;
      v.set(v.x + w.x * dt, v.y + w.y * dt, v.z + w.z * dt, v.w);
      o.position.set(v.x, v.y, v.z);
      o.scale.setScalar(v.y < p.yta - 0.1 ? 0.0001 : v.w);
      o.updateMatrix();
      this.droppar.m.setMatrixAt(k, o.matrix);
    });
    this.droppar.klar();
  }
}
