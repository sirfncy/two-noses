import * as THREE from 'three';
import { farga, kontur, konturform, malat, utanSkugga } from './former';

/** Ett runt rör som läggs om varje bild längs nya punkter: den långa svansen, rep och slangar. */
export class Slang {
  readonly g = new THREE.Group();
  private geo = new THREE.BufferGeometry();
  private lage: Float32Array;
  private normal: Float32Array;

  /** n är antalet ringar längs röret och m antalet hörn i varje. farg ger färgen i ring i, hörn j. */
  constructor(readonly n: number, private m: number, farg: (i: number, j: number) => THREE.Color, kant = 0.03) {
    const f = new Float32Array(n * m * 3), index: number[] = [];
    this.lage = new Float32Array(n * m * 3);
    this.normal = new Float32Array(n * m * 3);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      farg(i, j).toArray(f, (i * m + j) * 3);
      if (i < n - 1) index.push(i * m + j, i * m + ((j + 1) % m), (i + 1) * m + j, (i + 1) * m + j, i * m + ((j + 1) % m), (i + 1) * m + ((j + 1) % m));
    }
    const nr = new THREE.BufferAttribute(this.normal, 3);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('normal', nr).setAttribute('kontur', nr).setAttribute('color', new THREE.BufferAttribute(f, 3)).setIndex(index);
    const kropp = new THREE.Mesh(this.geo, malat), linje = new THREE.Mesh(this.geo, kontur(kant));
    kropp.castShadow = true;
    kropp.frustumCulled = linje.frustumCulled = false;
    this.g.add(kropp, linje);
  }

  /** mitt är en punkt per ring och r rörets tjocklek där. */
  satt(mitt: THREE.Vector3[], r: (i: number) => number) {
    const { n, m } = this, fram = new THREE.Vector3(), a = new THREE.Vector3(0.02, 1, 0.01), b = new THREE.Vector3(), q = new THREE.Vector3();
    mitt.forEach((p, i) => {
      fram.subVectors(mitt[Math.min(n - 1, i + 1)], mitt[Math.max(0, i - 1)]).normalize();
      // Ringarna vrids så lite som möjligt från en till nästa.
      a.addScaledVector(fram, -a.dot(fram)).normalize();
      b.crossVectors(fram, a);
      for (let j = 0; j < m; j++) {
        const v = (j / m) * 2 * Math.PI;
        q.set(0, 0, 0).addScaledVector(a, Math.cos(v)).addScaledVector(b, Math.sin(v));
        q.toArray(this.normal, (i * m + j) * 3);
        q.multiplyScalar(r(i)).add(p).toArray(this.lage, (i * m + j) * 3);
      }
    });
    for (const namn of ['position', 'normal']) this.geo.attributes[namn].needsUpdate = true;
  }
}

/** Ett rep som hänger mellan två punkter. hang är hur många meter mitten sjunker. */
export class Rep {
  readonly g: THREE.Group;
  private s: Slang;
  private mitt: THREE.Vector3[];
  constructor(private r = 0.075, n = 14) {
    const ljus = new THREE.Color('#ecd9a6'), mork = new THREE.Color('#cfae6e');
    this.s = new Slang(n, 7, (i, j) => ((i + j) % 3 ? ljus : mork), 0.028);
    this.g = this.s.g;
    this.mitt = Array.from({ length: n }, () => new THREE.Vector3());
  }
  satt(a: THREE.Vector3, b: THREE.Vector3, hang: number) {
    this.mitt.forEach((p, i) => { const f = i / (this.mitt.length - 1); p.lerpVectors(a, b, f).y -= 4 * hang * f * (1 - f); });
    this.s.satt(this.mitt, () => this.r);
  }
}

/** Många rep i samma ritanrop, hopsatta av korta raka bitar. I varje bild: `borja`, sedan `lagg` för varje rep och till sist `klar`. */
export class Repen {
  readonly g = new THREE.Group();
  private m: THREE.InstancedMesh;
  private nr = 0;
  private o = new THREE.Object3D();
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  constructor(private flest: number, r = 0.07) {
    const form = farga(new THREE.CylinderGeometry(r, r, 1, 7, 4, true), (x, y, z) => ((Math.round((Math.atan2(z, x) / (2 * Math.PI)) * 7) + Math.round(y * 4) + 14) % 3 ? '#ecd9a6' : '#cfae6e')).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    this.m = new THREE.InstancedMesh(form, malat, flest);
    const k = new THREE.InstancedMesh(konturform(form), kontur(0.028), flest);
    k.instanceMatrix = this.m.instanceMatrix;
    this.m.frustumCulled = k.frustumCulled = false;
    this.g.add(this.m, k);
    utanSkugga(this.g);
  }
  borja() {
    this.nr = 0;
  }
  /** hang är hur många meter mitten sjunker. */
  lagg(fran: THREE.Vector3, till: THREE.Vector3, hang: number) {
    const { o, a, b } = this, n = Math.max(1, Math.round(fran.distanceTo(till) / 0.55)), punkt = (p: THREE.Vector3, f: number) => { p.lerpVectors(fran, till, f).y -= 4 * hang * f * (1 - f); return p; };
    for (let i = 0; i < n && this.nr < this.flest; i++) {
      o.position.copy(punkt(a, i / n));
      o.lookAt(punkt(b, (i + 1) / n));
      o.scale.set(1, 1, a.distanceTo(b) * 1.04);
      o.updateMatrix();
      this.m.setMatrixAt(this.nr++, o.matrix);
    }
  }
  klar() {
    for (const m of this.g.children as THREE.InstancedMesh[]) m.count = this.nr;
    this.m.instanceMatrix.needsUpdate = true;
  }
}
