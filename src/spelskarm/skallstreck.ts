import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';

const LIV = 0.8, ANTAL = 3;

/** Tre små streck ur nosen när datorns hund skäller för att visa något. De pekar dit han tittar. */
export class Skallstreck {
  readonly g: THREE.Mesh;
  private t = 9;
  private readonly fran = new THREE.Vector3();
  private readonly mot = new THREE.Vector3();
  private readonly a = new THREE.Vector3();

  constructor(k: Karaktar) {
    const plats: number[] = [], farg: number[] = [], index: number[] = [], C = new THREE.Color(k.farg), L = new THREE.Color('#fff8e6');
    // En ljus kant och hundens färg i mitten, som på ringarna.
    for (const [kant, f, z] of [[0.055, L, 0], [0, C, 0.004]] as const) for (let n = 0; n < ANTAL; n++) {
      const v = (n - 1) * 0.5, l = n === 1 ? 0.4 : 0.3, r = 0.055 + kant, start = plats.length / 3, rund = 6;
      const lagg = (x: number, y: number) => { const X = 0.42 + x; plats.push(X * Math.cos(v) - y * Math.sin(v), X * Math.sin(v) + y * Math.cos(v), z); farg.push(f.r, f.g, f.b); };
      lagg(l / 2, 0);
      for (let q = 0; q <= rund; q++) { const w = Math.PI / 2 + (q / rund) * Math.PI; lagg(Math.cos(w) * r, Math.sin(w) * r); }
      for (let q = 0; q <= rund; q++) { const w = -Math.PI / 2 + (q / rund) * Math.PI; lagg(l + Math.cos(w) * r, Math.sin(w) * r); }
      for (let q = 1; q <= 2 * rund + 2; q++) index.push(start, start + q, start + (q % (2 * rund + 2)) + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(plats, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(farg, 3));
    g.setIndex(index);
    this.g = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false }));
    this.g.renderOrder = 8;
    this.g.visible = false;
    this.g.frustumCulled = false;
  }
  borja() {
    this.t = 0;
  }
  /** Strecken ligger i bildens plan, vända åt det håll i bilden dit saken är. */
  rita(nos: THREE.Vector3, dit: readonly [number, number, number] | null, kam: THREE.Camera, dt: number) {
    this.t += dt;
    this.g.visible = this.t < LIV;
    if (!this.g.visible) return;
    if (dit) this.mot.set(...dit);
    this.fran.copy(nos).project(kam);
    this.a.copy(this.mot).sub(nos).setLength(1).add(nos).project(kam).sub(this.fran);
    const b = (kam as THREE.PerspectiveCamera).aspect ?? 1, f = this.t / LIV, ut = 1 - (1 - f) ** 3;
    this.g.position.copy(nos);
    this.g.quaternion.copy(kam.quaternion);
    this.g.rotateZ(Math.atan2(this.a.y, this.a.x * b));
    this.g.scale.setScalar((0.95 + 0.95 * ut) * Math.min(1, (1 - f) * 3.5));
  }
}
