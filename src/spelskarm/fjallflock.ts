import * as THREE from 'three';
import { KONTUR, snofarg } from './fjallfarg';
import { boll, kontur, konturform } from './former';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
/** Många likadana saker som rör sig, till exempel granar, istappar och snöklumpar. Bara de som är nära kameran ritas, alla i samma ritanrop. */
export class Narflock {
  private delar: { m: THREE.InstancedMesh; k: THREE.InstancedMesh | null }[];
  private n = 0;
  /** Var kameran är och hur långt den ser, i z. */
  static fram = 99;
  static bak = -99;
  constructor(vy: Varldsvy, delar: { g: G; kant?: number; material?: THREE.Material; skugga?: boolean; linje?: string }[], private antal: number) {
    this.delar = delar.map(({ g, kant = 0, material = snofarg, skugga = true, linje = KONTUR }) => {
      const m = new THREE.InstancedMesh(g, material, antal), k = kant ? new THREE.InstancedMesh(konturform(g), kontur(kant, linje), antal) : null;
      m.castShadow = skugga;
      m.receiveShadow = true;
      m.frustumCulled = false;
      m.count = 0;
      vy.rot.add(m);
      if (k) {
        k.instanceMatrix = m.instanceMatrix;
        k.frustumCulled = false;
        k.count = 0;
        vy.rot.add(k);
      }
      return { m, k };
    });
  }
  borja() {
    this.n = 0;
  }
  /** En sak till, med en egen plats för varje del. Den som är för långt bort hoppas över. */
  lagg(z: number, ...m: THREE.Matrix4[]) {
    if (this.n >= this.antal || z > Narflock.fram || z < Narflock.bak) return;
    this.delar.forEach((d, i) => d.m.setMatrixAt(this.n, m[Math.min(i, m.length - 1)]));
    this.n++;
  }
  klar() {
    for (const { m, k } of this.delar) {
      m.count = this.n;
      m.visible = this.n > 0;
      m.instanceMatrix.needsUpdate = true;
      if (k) (k.count = this.n), (k.visible = this.n > 0);
    }
  }
}

interface Klump { fran: THREE.Vector3; till: THREE.Vector3; hojd: number; tid: number; t: number; r: number; is: boolean; landar?: () => void }
/** Klumpar av snö och is som far i en båge från en plats till en annan. */
export class Klumpar {
  private flock: Narflock;
  private isflock: Narflock;
  private alla: Klump[] = [];
  constructor(vy: Varldsvy, isfarg: THREE.Material) {
    this.flock = new Narflock(vy, [{ g: boll(1, '#fbfdff', 9), kant: 0.035 }], 110);
    this.isflock = new Narflock(vy, [{ g: boll(1, '#a8dcf6', 7), kant: 0.035, material: isfarg }], 50);
  }
  /** `vanta` är hur länge den ligger kvar innan den far iväg. */
  kasta(fran: readonly [number, number, number], till: readonly [number, number, number], hojd: number, tid: number, r: number, vanta = 0, is = false, landar?: () => void) {
    if (this.alla.length > 150) this.alla.shift();
    this.alla.push({ fran: new THREE.Vector3(...fran), till: new THREE.Vector3(...till), hojd, tid, t: -vanta, r, is, landar });
  }
  rita(dt: number) {
    const o = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), axel = new THREE.Vector3(0.6, 0.3, 0.74).normalize();
    this.flock.borja();
    this.isflock.borja();
    this.alla = this.alla.filter((k, i) => {
      k.t += dt;
      if (k.t < 0) return true;
      const f = k.t / k.tid;
      if (f >= 1) return k.landar?.(), false;
      p.lerpVectors(k.fran, k.till, f).y += 4 * k.hojd * f * (1 - f);
      // De krymper in i snön där de landar.
      const s = k.r * Math.min(1, f * 6 + 0.2) * Math.min(1, (1 - f) * 7);
      o.compose(p, q.setFromAxisAngle(axel, k.t * 7 + i), new THREE.Vector3(s * 1.1, s * 0.86, s));
      (k.is ? this.isflock : this.flock).lagg(p.z, o);
      return true;
    });
    this.flock.klar();
    this.isflock.klar();
  }
}
