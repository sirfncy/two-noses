import * as THREE from 'three';
import { farga } from './former';
import { tassmarke, type Vem } from './ringar';
import type { Varldsvy } from './varldsvy';

type P2 = [number, number];
const platt = (genom = false) => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, ...(genom ? { transparent: true, depthWrite: false } : {}) });
/** En tass på marken som kommer och går: ställ dig här. */
export class Golvtass {
  readonly m: THREE.Mesh;
  private syns = 0;
  constructor(vy: Varldsvy, vem: Vem, x: number, y: number, z: number, private s = 1.15) {
    this.m = new THREE.Mesh(tassmarke(vem), platt());
    this.m.renderOrder = 1;
    this.m.position.set(x, y + 0.04, z);
    this.m.visible = false;
    vy.rot.add(this.m);
  }
  rita(t: number, dt: number, visa: boolean) {
    this.syns += ((visa ? 1 : 0) - this.syns) * Math.min(1, dt * 8);
    this.m.visible = this.syns > 0.03;
    this.m.scale.setScalar(this.s * this.syns * (1 + Math.sin(t * 3.1) * 0.05));
  }
}

/** Punkter runt en fyrkant med runda hörn: x, z och åt vilket håll sidan vetter. `a` är halva bredden och `r` hörnens radie. */
export function fyrkant(a: number, r: number, n: number): [number, number, number, number][] {
  const rak = 2 * (a - r), del = rak + (Math.PI / 2) * r;
  return Array.from({ length: n }, (_, i) => {
    const s = (i / n) * 4 * del, sida = Math.floor(s / del), k = s - sida * del, v = Math.max(0, (k - rak) / r);
    let q: [number, number, number, number] = k < rak ? [k - (a - r), a, 0, 1] : [a - r + Math.sin(v) * r, a - r + Math.cos(v) * r, Math.sin(v), Math.cos(v)];
    for (let j = 0; j < sida; j++) q = [q[1], -q[0], q[3], -q[2]];
    return q;
  });
}
/** Ett märke i isen där något passar: en streckad kant, lika stor som det som ska stå där. */
export class Golvram {
  readonly m: THREE.Mesh;
  private syns = 0;
  constructor(vy: Varldsvy, b: number, x: number, y: number, z: number) {
    const n = 96, p = fyrkant(b / 2 + 0.02, b * 0.16, n), P: number[] = [], I: number[] = [];
    const rad = (ut: number) => p.map(([px, pz, nx, nz]): P2 => [px + nx * ut, pz + nz * ut]);
    const [inre, yttre] = [rad(-0.12), rad(0.02)];
    for (let i = 0; i < n; i++) P.push(inre[i][0], 0, inre[i][1], yttre[i][0], 0, yttre[i][1]);
    for (let i = 0; i < n; i++) if (i % 8 < 5) { const a = i * 2, c = ((i + 1) % n) * 2; I.push(a, a + 1, c, c, a + 1, c + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setIndex(I);
    this.m = new THREE.Mesh(farga(g, '#ffffff'), platt(true));
    this.m.position.set(x, y + 0.045, z);
    this.m.renderOrder = 1;
    this.m.visible = false;
    vy.rot.add(this.m);
  }
  rita(t: number, dt: number, visa: boolean) {
    this.syns += ((visa ? 1 : 0) - this.syns) * Math.min(1, dt * 7);
    this.m.visible = this.syns > 0.03;
    (this.m.material as THREE.MeshBasicMaterial).opacity = this.syns * (0.72 + 0.2 * Math.sin(t * 2.2));
  }
}
