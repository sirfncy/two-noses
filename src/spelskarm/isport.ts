import * as THREE from 'three';
import type { Fjallet } from '../regler/fjallet';
import { banhojd, BOJ } from '../regler/slade';
import type { Handelse } from '../regler/varld';
import { isfargen } from './fjallfarg';
import { type Klumpar, Narflock } from './fjallflock';
import type { Fjallhundar } from './fjallhund';
import { istapp } from './fjallvaxt';
import { slump } from './former';
import { isen, isform, kedja } from './repvy';
import type { Varldsvy } from './varldsvy';

/** Valvet av is över rännan. Istapparna hänger som en ridå över vägen, tills ett skall får dem att falla en efter en från mitten och ut. */
export class Isport {
  private tappar: { x: number; z: number; topp: number; l: number; r: number; fot: number; klar: boolean }[];
  private flock: Narflock;
  private mitt = 0;

  constructor(private vy: Varldsvy, private klumpar: Klumpar, private hundarna: Fjallhundar) {
    const { d } = (vy.v.egna as Fjallet).slade, z = d.ridan, y = banhojd(d, z), under = (x: number) => 4.9 - 0.026 * x * x - 0.0009 * x ** 4;
    // Benen lutar framåt och står på marken framför slänten, med foten en bit ner i snön.
    const ben = (s: number): [number, number, number, number][] => [[s * 6.2, 4.8, 0.05, 0.84], [s * 7.35, 3.95, 1.2, 0.98], [s * 7.75, 2.5, 2.9, 1.1], [s * 7.9, 0.9, 4.2, 1.35]];
    const valv = isen(isform(kedja([...ben(-1).reverse(), [-3.2, 5.45, 0.1, 0.62], [0, 5.62, -0.1, 0.66], [3, 5.5, 0.1, 0.6], ...ben(1)]), [[-10.6, -2.4, -1.6], [10.6, 7, 6]], 0.24), 0.055);
    vy.lagg(valv, 0, y, z);
    this.tappar = Array.from({ length: 15 }, (_, n) => {
      const x = (n - 7) * 0.76 + (slump(n, 1) - 0.5) * 0.24, golv = BOJ * x * x, topp = under(x) + 0.35, spets = golv + 1.05 + slump(n, 2) * 0.75;
      return { x, z: z + (n % 2 ? 0.3 : -0.25) + (slump(n, 3) - 0.5) * 0.2, topp: y + topp, l: Math.max(0.7, topp - spets), r: 0.8 + slump(n, 4) * 0.5, fot: y + golv, klar: false };
    });
    this.flock = new Narflock(vy, [{ g: istapp(1, 0.26, 5), kant: 0.036, material: isfargen }], this.tappar.length);
  }
  handelse(h: Handelse) {
    if (h.typ !== 'fjall:ridan') return;
    this.mitt = h.x;
    // Körde de rakt in i ridån fastnar en istapp i pannan på var och en.
    if (h.nr) this.hundarna.tappen(0), this.hundarna.tappen(1);
  }
  private spricker(q: Isport['tappar'][number], nr: number, krock: boolean) {
    q.klar = true;
    const { rok } = this.hundarna, bitar = Math.ceil(q.l * 1.8) + 1;
    for (let k = 0; k < bitar; k++) {
      const y = q.fot + 0.15 + (q.l * k) / bitar, a = slump(nr, k + 5) * 6.3, r = 0.5 + slump(nr, k + 9) * (krock ? 2.6 : 1.5), z = q.z + Math.sin(a) * r - (krock ? 3 + slump(k, nr) * 3 : 0.6), x = q.x + Math.cos(a) * r;
      this.klumpar.kasta([q.x, y, q.z], [x, q.fot + BOJ * (x * x - q.x * q.x), z], 0.35 + slump(nr, k + 13) * 0.9, 0.4 + slump(nr, k + 17) * 0.3, 0.07 + slump(nr, k + 21) * 0.12, 0, true);
    }
    rok.puff([q.x, q.fot + 0.3, q.z], [(slump(nr, 31) - 0.5) * 2, 1 + slump(nr, 32), krock ? -3 : 0.4], 0.3, 0.6, 0.7, 2);
    this.vy.puff(q.x, q.fot + 0.5, q.z, nr % 2 ? '#dff5ff' : '#a9def5', 4, 2.6);
  }
  rita(t: number) {
    const S = (this.vy.v.egna as Fjallet).slade, o = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler();
    this.flock.borja();
    this.tappar.forEach((q, n) => {
      if (!S.ridan) q.klar = false;
      if (q.klar) return;
      const bort = Math.abs(q.x - this.mitt), krock = S.korde && bort < 1.7, s = S.ridan ? S.ridan - (krock ? 0 : 0.05 + bort * 0.07) : -1, fall = s > 0 ? 13 * s * s : 0;
      if (S.ridan && (krock || fall > q.topp - q.l - q.fot)) return this.spricker(q, n, krock);
      // Skallet får dem att darra innan de släpper.
      const darr = S.ridan ? Math.sin(t * 70 + n * 2) * 0.05 : Math.sin(t * 1.3 + n) * 0.008;
      this.flock.lagg(q.z, o.compose(new THREE.Vector3(q.x, q.topp - fall, q.z), Q.setFromEuler(e.set(0, n * 1.7, darr)), new THREE.Vector3(q.r, q.l, q.r)));
    });
    this.flock.klar();
  }
}
