import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';
import { INST } from '../installningar';

const LIV = 0.75, STRALAR = 12, TOPP = INST.dubbel.syns;

type Lagg = (x: number, y: number, z: number, c: THREE.Color) => number;
/** En platt sak som sitter kvar på samma ställe i bilden, vänd mot kameran och framför allt annat. Alla färger ligger i hörnen, så att den ritas i ett anrop. */
class Markering {
  readonly g: THREE.Mesh;
  protected t = 9;
  private readonly plats = new THREE.Vector3();
  private ny = false;
  constructor(bygg: (lagg: Lagg, index: number[]) => void) {
    const plats: number[] = [], farg: number[] = [], index: number[] = [], g = new THREE.BufferGeometry();
    bygg((x, y, z, c) => { plats.push(x, y, z); farg.push(c.r, c.g, c.b); return plats.length / 3 - 1; }, index);
    g.setAttribute('position', new THREE.Float32BufferAttribute(plats, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(farg, 3));
    g.setIndex(index);
    this.g = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    this.g.renderOrder = 9;
    this.g.visible = this.g.frustumCulled = false;
  }
  borja(x: number, y: number, z: number) {
    this.plats.set(x, y, z);
    this.t = 0;
    this.ny = true;
  }
  /** Storleken är en andel av bildens halva höjd, hur långt bort den än är. */
  protected visa(kam: THREE.Camera, syns: boolean, vrid: number, storlek: number) {
    this.g.visible = syns;
    if (!syns) return;
    if (this.ny) (this.ny = false), kam.worldToLocal(this.plats);
    kam.localToWorld(this.g.position.copy(this.plats));
    this.g.quaternion.copy(kam.quaternion);
    this.g.rotateZ(vrid);
    this.g.scale.setScalar(Math.max(0.001, Math.tan(((kam as THREE.PerspectiveCamera).fov * Math.PI) / 360) * this.g.position.distanceTo(kam.position) * storlek));
  }
}
const stjarna = (lagg: Lagg, index: number[], spetsar: number, R: number, r: number, z: number, c: THREE.Color) => {
  const m = lagg(0, 0, z, c), n = spetsar * 2, rand = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + Math.PI / 2, l = i % 2 ? r : R; return lagg(Math.cos(a) * l, Math.sin(a) * l, z, c); });
  rand.forEach((q, i) => index.push(m, q, rand[(i + 1) % n]));
};

/** Blänket som visar det rätta ögonblicket för en dubbelträff: en stjärna med fyra spetsar som växer, är som störst just då och försvinner. */
export class Blank extends Markering {
  constructor() {
    super((lagg, index) => [['#ffb62e', 1, 0.2, 0], ['#fffdf2', 0.84, 0.13, 0.004]].forEach(([c, R, r, z]) => stjarna(lagg, index, 4, R as number, r as number, z as number, new THREE.Color(c))));
  }
  rita(kam: THREE.Camera, dt: number) {
    this.t += dt;
    const f = this.t < TOPP ? (this.t / TOPP) ** 1.5 : 1 - (this.t - TOPP) / 0.22;
    this.visa(kam, f > 0.01, (this.t - TOPP) * 1.6, f * 0.17);
  }
}

/** Dubbelträffen: en stjärnsmäll med varannan stråle i den enas färg och varannan i den andras. Den ritas framför allt annat, vänd mot kameran. */
export class Dubbelsmall extends Markering {
  constructor(karaktarer: readonly Karaktar[]) {
    super((lagg, index) => {
      const ljus = new THREE.Color('#fff8e6'), par = karaktarer.map((k) => new THREE.Color(k.farg));
      // Strålarna är droppar med en ljus kant. Varannan är kortare.
      for (const [kant, z] of [[0.07, 0], [0, 0.004]] as const) for (let n = 0; n < STRALAR; n++) {
        const a = (n / STRALAR) * Math.PI * 2, ut = (n % 4 < 2 ? 1.5 : 1.18) + kant, in_ = 0.62 - kant, b = 0.12 + kant, c = kant ? ljus : par[n % 2], r = (x: number, y: number) => lagg(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z, c);
        const q = [r(in_, 0), r(ut - 0.3, -b), r(ut - 0.1, -b * 0.75), r(ut, 0), r(ut - 0.1, b * 0.75), r(ut - 0.3, b)];
        for (let m = 1; m < 5; m++) index.push(q[0], q[m], q[m + 1]);
      }
      stjarna(lagg, index, 5, 0.62, 0.31, 0.008, ljus);
      stjarna(lagg, index, 5, 0.5, 0.25, 0.012, new THREE.Color('#ffd257'));
    });
  }
  rita(kam: THREE.Camera, dt: number) {
    this.t += dt;
    // Den slår ut fort, snurrar lite och dras ihop.
    const f = this.t / LIV, ut = 1 - (1 - Math.min(1, f * 2.4)) ** 3, in_ = 1 - Math.max(0, (f - 0.55) / 0.45) ** 2;
    this.visa(kam, f < 1, 0.5 * ut + f * 0.25, 0.2 * (0.35 + 0.65 * ut) * in_);
  }
}
