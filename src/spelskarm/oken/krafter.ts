import * as THREE from 'three';
import type { HundLage } from '../../regler/varld';
import { slump, tiden } from '../former';
import type { Hund } from '../hund';
import type { Varldsvy } from '../varldsvy';
import { klam, mot } from './del';
import { Korn } from './korn';
import { P } from './form';

/**
 * En tillfällig kraft i bild: tassarna glöder, en krets av ljus runt hunden är klockan, och bakom den ligger ett spår.
 * Glansen bleknar i tre steg innan kraften tar slut. Inget blinkar.
 */
const ANTAL = 9, SPAR = 34, v = new THREE.Vector3();
export class Kraftglans {
  private korn = new Korn(4 + ANTAL + SPAR);
  private spar: { p: THREE.Vector3; t: number }[] = Array.from({ length: SPAR }, () => ({ p: new THREE.Vector3(), t: 9 }));
  private sist = new THREE.Vector3(1e6, 0, 0);
  private nasta = 0;
  private syns = 0;
  private skiva: THREE.Mesh;
  private u = { styrka: { value: 0 }, farg: { value: new THREE.Color() }, tid: tiden };
  constructor(vy: Varldsvy, private farg: string, private karna: string, private r: number) {
    this.u.farg.value.set(farg);
    this.skiva = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-P / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u,
      vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float styrka,tid;uniform vec3 farg;varying vec2 vP;void main(){float r=length(vP),d=max(0.,1.-r);gl_FragColor=vec4(farg*styrka*(d*d*.8+smoothstep(.12,.0,abs(r-.62-.05*sin(tid*4.)))*.5),1.);\n#include <colorspace_fragment>\n}',
    }));
    this.skiva.renderOrder = 4;
    this.skiva.scale.setScalar(r * 2.1);
    vy.rot.add(this.korn.g, this.skiva);
  }
  /** `styrka` är 3, 2, 1 eller 0, och `kvar` går från 1 till 0. */
  rita(hund: Hund, h: HundLage, styrka: number, kvar: number, t: number, dt: number) {
    const { korn, spar } = this, mal = styrka / 3, s = (h.skala ?? 1);
    this.syns = mot(this.syns, mal, mal > this.syns ? 12 : 7, dt);
    const pa = this.syns, y = h.y + this.r * 0.85 * s;
    korn.g.visible = this.skiva.visible = pa > 0.01 || spar.some((q) => q.t < 0.6);
    if (!korn.g.visible) return void this.sist.set(h.x, h.y, h.z);
    this.u.styrka.value = pa * 0.55;
    this.skiva.position.set(h.x, h.y + 0.06, h.z);
    hund.f.g.updateMatrixWorld(true);
    for (let i = 0; i < 4; i++) { v.set(0, -0.45, 0).applyMatrix4(hund.f.ben[i].m.matrixWorld); korn.satt(i, v.x, Math.max(h.y + 0.1, v.y - 0.1), v.z, this.r * 0.46 * s, this.farg, pa); }
    const n = kvar * ANTAL;
    for (let i = 0; i < ANTAL; i++) { const a = t * 4.4 + (i / ANTAL) * P * 2, k = klam((n - i) * 3) * pa; korn.satt(4 + i, h.x + Math.cos(a) * this.r * s, y + Math.sin(a * 2 + i) * 0.1, h.z + Math.sin(a) * this.r * s, 0.17 * (0.6 + 0.4 * k), this.karna, k); }
    v.set(h.x, h.y + 0.28, h.z);
    const vag = v.distanceTo(this.sist);
    if (vag > 0.24) {
      if (vag < 3 && pa > 0.1) for (let q = 0; q < vag; q += 0.26) { const p = spar[this.nasta++ % SPAR]; p.p.lerpVectors(this.sist, v, q / vag); p.p.x += (slump(this.nasta, 1) - 0.5) * this.r; p.p.y += (slump(this.nasta, 2) - 0.3) * 0.5; p.t = 0; }
      this.sist.copy(v);
    }
    spar.forEach((q, i) => { q.t += dt; const f = klam(q.t / 0.6); q.p.y += dt * 0.7; korn.satt(4 + ANTAL + i, q.p.x, q.p.y, q.p.z, 0.24 * (1 - f * 0.7), i % 3 ? this.farg : this.karna, (1 - f) * 0.8); });
    korn.klart();
  }
}
