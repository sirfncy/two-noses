import * as THREE from 'three';
import type { Fjallet } from '../regler/fjallet';
import { gran } from './fjallvaxt';
import { Narflock } from './fjallflock';
import type { Snorok } from './fjallhund';
import { ihop, kontur, konturform, slump } from './former';
import { klotfalt, nat, type P3 } from './mjuk';
import { snofarg, KONTUR } from './fjallfarg';
import { gubbform } from './sladform';
import type { Varldsvy } from './varldsvy';

const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const V3 = THREE.Vector3;
type Klot = Parameters<typeof klotfalt>[0][number];
/** Så många rader bullar och så många i varje. */
const RADER = 4, BREDD = 15;

/** En bulle av snö. Lavinen i backen och den efter släden är gjorda av samma form. */
let bullen: THREE.BufferGeometry | null = null;
export function bullform(): THREE.BufferGeometry {
  if (bullen) return bullen;
  // Varje bulle är många små klot som sitter ihop, som en snöboll som har rullat sig stor. Då syns det att den snurrar.
  const f = klotfalt([[[0, 0, 0], [0, 0, 0], 0.7, 0.7, 0.1], ...Array.from({ length: 9 }, (_, i): Klot => {
    const y = 1 - ((i + 0.5) / 9) * 2, a = i * 2.4, r = Math.sqrt(1 - y * y) * 0.62, s = 0.3 + slump(i, 91) * 0.16, p: P3 = [Math.cos(a) * r, y * 0.6, Math.sin(a) * r];
    return [p, p, s, s, 0.09];
  })]);
  const g = nat(f, [[-1.2, -1.2, -1.2], [1.2, 1.2, 1.2]], 0.22), p = g.attributes.position, c = new Float32Array(p.count * 3), ljus = new THREE.Color('#ffffff'), mork = new THREE.Color('#a9c6f0');
  for (let i = 0; i < p.count; i++) mork.clone().lerp(ljus, klam((Math.hypot(p.getX(i), p.getY(i), p.getZ(i)) - 0.66) * 5)).toArray(c, i * 3);
  return (bullen = g.setAttribute('color', new THREE.BufferAttribute(c, 3)));
}

/** Lavinen: en bullrig våg av snö som rullar runt, runt. En snögubbe och en gran surfar på den. */
export class Lavinen {
  private flock: Narflock;
  private gubbe: THREE.Group;
  private granen: THREE.Group;
  private rull = 0;
  private hojd = 0;
  /** Sekunder sedan den slog in i hoppbacken, eller 0. */
  private slog = 0;
  constructor(private vy: Varldsvy, private yta: (x: number, z: number) => number, private rok: Snorok) {
    this.flock = new Narflock(vy, [{ g: bullform(), kant: 0.05, skugga: false }], RADER * BREDD);
    const figur = (form: THREE.BufferGeometry) => {
      const q = new THREE.Group(), m = new THREE.Mesh(form, snofarg);
      m.castShadow = true;
      q.add(m, new THREE.Mesh(konturform(form), kontur(0.04, KONTUR)));
      q.visible = false;
      vy.rot.add(q);
      return q;
    };
    this.gubbe = figur(gubbform());
    this.granen = figur(ihop(gran(2.7, 5, 4)));
  }

  /** `z` är där släden är. Vågen rullar in i bilden bakifrån först när kameran har kommit över kanten. */
  rita(t: number, dt: number, z: number) {
    const s = (this.vy.v.egna as Fjallet).slade, igang = (s.lage === 'aker' && z < -857) || (s.lage === 'hoppar' && s.tid < 2.4), sista = s.d.hopp.fran[2] + 9;
    const front = Math.max(sista, z + s.lavin), slut = s.lage === 'hoppar';
    if (slut && !this.slog) this.slar(sista);
    this.slog = slut ? this.slog + dt : 0;
    this.hojd += ((igang ? (slut ? Math.max(0, 1 - s.tid * 0.7) : 1) : 0) - this.hojd) * Math.min(1, dt * (slut ? 6 : 1.6));
    this.flock.borja();
    this.gubbe.visible = this.granen.visible = this.hojd > 0.05;
    if (this.hojd > 0.02) {
      this.rull += dt * (3.4 + s.fart * 0.42);
      const o = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      for (let r = 0; r < RADER; r++) for (let i = 0; i < BREDD; i++) {
        const n = r * BREDD + i, x = (i - (BREDD - 1) / 2) * 1.32 + (slump(n, 1) - 0.5) * 0.8 + (r % 2) * 0.5, fas = slump(n, 2) * 6.3, a = -this.rull * (0.85 + slump(n, 3) * 0.3) + fas;
        // Mitten av vågen ligger lite efter, så att den kröker sig runt släden.
        const zz = front + 0.6 + r * 1.05 + Math.cos(x * 0.32) * 0.7 + Math.cos(a) * 0.42 + Math.sin(t * 2.1 + i) * 0.3, stor = (0.62 + slump(n, 4) * 0.42 + r * 0.1) * (0.5 + 0.5 * this.hojd), y = this.yta(x, zz) + (0.1 + r * 0.3) * this.hojd + Math.sin(a) * 0.4 * this.hojd + stor * 0.45;
        o.compose(new V3(x, y, zz), q.setFromEuler(e.set(a, fas, slump(n, 6))), new V3(stor, stor * 0.92, stor));
        this.flock.lagg(zz, o);
      }
      for (let k = 0; k < 3; k++) if (Math.random() < dt * 34 * this.hojd) {
        const x = (Math.random() - 0.5) * 19, zz = front + Math.random() * 2.4;
        this.rok.puff([x, this.yta(x, zz) + 0.7 + Math.random() * 1.1, zz], [(Math.random() - 0.5) * 2, 1.2 + Math.random() * 1.4, -s.fart * 0.75], 0.7 + Math.random() * 0.7, 0.9 + Math.random() * 0.5, 0.55, 1.7);
      }
      if (Math.random() < dt * 9 && !slut) this.vy.kasta((Math.random() - 0.5) * 16, this.yta(0, front) + 1.6, front, (Math.random() - 0.5) * 3, 3 + Math.random() * 3, -s.fart * 1.1, '#ffffff', 0.5 + Math.random() * 0.5);
      // Snögubben står på vågen som på en surfbräda och viftar med armarna. Varken den eller granen kommer i vägen för släden.
      const sx = Math.min(-3.6 + Math.sin(t * 0.7) * 2.2, s.x - 3.4), sz = front + 1.5 + Math.sin(t * 1.3) * 0.4;
      this.gubbe.position.set(sx, this.yta(sx, sz) + 1.05 * this.hojd + Math.abs(Math.sin(t * 5.2)) * 0.28 + (slut ? this.slog * 3.4 - this.slog * this.slog * 3 : 0), sz);
      this.gubbe.rotation.set(Math.sin(t * 5.2) * 0.16 - 0.1, Math.PI + Math.sin(t * 2.3) * 0.6, Math.sin(t * 3.9) * 0.3);
      this.gubbe.scale.setScalar(0.95 * this.hojd);
      const gx = Math.max(4.4 + Math.sin(t * 0.9 + 2) * 1.8, s.x + 3.4), gz = front + 1.8;
      this.granen.position.set(gx, this.yta(gx, gz) + 0.8 * this.hojd + Math.sin(t * 6) * 0.2, gz);
      this.granen.rotation.set(-0.5 + Math.sin(t * 4.4) * 0.24, t * 1.9, Math.sin(t * 3.1) * 0.35);
      this.granen.scale.setScalar(this.hojd);
    }
    this.flock.klar();
  }
  /** Vågen slår upp mot hoppbacken och blir ett stort moln. */
  private slar(z: number) {
    for (let i = 0; i < 26; i++) {
      const x = (slump(i, 1) - 0.5) * 17;
      this.rok.puff([x, this.yta(x, z) + 0.8 + slump(i, 2) * 1.6, z + slump(i, 3) * 2], [(slump(i, 4) - 0.5) * 3, 3 + slump(i, 5) * 3.4, -2.4 - slump(i, 6) * 2], 1 + slump(i, 7) * 1.1, 1.4 + slump(i, 8), 0.75, 1.9, 1.4);
    }
  }
}
