import * as THREE from 'three';
import { boll, farga, pa, piller, type Farg } from '../former';
import { klam } from './del';
import type { G, V3 } from './form';
import type { Samling } from './samling';

/** Papegojan: rund, korallröd och full i skratt. Näbben är åt +z, och origo är där den sitter på pinnen. Den ritas med i en `Samling`. */
const V = THREE.Vector3, { sin, max, abs } = Math;
const ROD = '#ee4f4a', MORK = '#cf3a40', LJUS = '#ff9d7e', GRON = '#3fae6a', DJUP = '#2a8557', GRADDE = '#fff1d8', NABB = '#ffe2ae';

/** En krökt form som smalnar av: en näbb, en tofs eller en klo. Tjockleken går mjukt mellan talen i `r`. */
export function krokt(p: V3[], r: number[], f: Farg, n = 12, m = 10): G {
  const kurva = new THREE.CatmullRomCurve3(p.map((q) => new V(...q))), g = new THREE.TubeGeometry(kurva, n, 1, m), a = g.attributes.position, c = new V(), v = new V();
  for (let i = 0; i <= n; i++) {
    kurva.getPointAt(i / n, c);
    const t = (i / n) * (r.length - 1), k = Math.min(r.length - 2, Math.floor(t)), R = r[k] + (r[k + 1] - r[k]) * (t - k);
    for (let j = 0; j <= m; j++) v.fromBufferAttribute(a, i * (m + 1) + j).sub(c).multiplyScalar(R).add(c), a.setXYZ(i * (m + 1) + j, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return farga(g, f);
}
/** En fjäder som hänger rakt ner från origo. */
const fjader = (l: number, b: number, f: Farg, x = 0, z = 0, rot: V3 = [0, 0, 0]) => pa(boll(1, f, 12).translate(0, -1, 0), x, 0, z, rot, [b, l / 2, 0.04]);

export interface Papegojlage {
  /** Åt vilket håll den tittar, i förhållande till kroppen, och hur mycket den lägger huvudet på sned. */
  sida: number; upp: number; sned: number;
  /** 0–1: drar in luft, skäller, är nöjd med sig själv, är sömnig, och tappar hakan. */
  laddar: number; skaller: number; nojd: number; somnig: number; hapen: number;
  /** Blinkar med ena ögat. */
  blink: number;
}

export class Papegojfigur {
  readonly g = new THREE.Group();
  private kropp = new THREE.Group();
  private huvud = new THREE.Group();
  private nabb;
  private tofs;
  private stjart;
  private vingar: { led: THREE.Object3D; s: number }[];
  private lock: { upp: THREE.Object3D; ner: THREE.Object3D; s: number }[];

  constructor(S: Samling) {
    const { g, kropp, huvud } = this;
    kropp.add(S.sak([
      // Kroppen är ett päron med ljus mage. Fjädrarna på magen är målade som små bågar.
      pa(boll(0.45, (x, y, z) => { const mage = z > 0.12 && abs(x) < 0.3 && y < 0.24; return mage ? ((Math.round((y + 1) * 9) + Math.round((x + 1) * 8)) % 3 ? LJUS : '#ffb79a') : ROD; }, 26), 0, 0.56, 0, [-0.08, 0, 0], [0.94, 1.3, 0.92]),
      ...[-1, 1].flatMap((s) => [pa(boll(0.19, MORK, 14), s * 0.19, 0.15, 0.03, [0, 0, 0], [1, 1.1, 1]), ...[-0.1, 0, 0.1].map((x) => pa(piller(0.042, 0.13, '#6a5a66'), s * 0.19 + x, 0.02, 0.09, [0.75, 0, 0])), pa(piller(0.04, 0.1, '#6a5a66'), s * 0.19, 0.0, -0.09, [-0.7, 0, 0])]),
      pa(boll(0.3, ROD, 16), 0, 1.02, 0.02),
    ], 0.034));
    this.stjart = S.sak([fjader(1.3, 0.12, ROD, 0, -0.02), fjader(1.12, 0.1, GRON, -0.11, 0.03, [0, 0, -0.1]), fjader(1.12, 0.1, GRON, 0.11, 0.03, [0, 0, 0.1]), fjader(0.86, 0.09, DJUP, -0.19, 0.07, [0, 0, -0.2]), fjader(0.86, 0.09, DJUP, 0.19, 0.07, [0, 0, 0.2]), pa(boll(0.2, MORK, 12), 0, 0, 0.05)], 0.03);
    this.stjart.position.set(0, 0.24, -0.33);
    kropp.add(this.stjart);
    this.vingar = [-1, 1].map((s) => {
      const led = S.sak([
        pa(boll(1, ROD, 16), 0, -0.2, 0, [0, 0, 0], [0.12, 0.3, 0.27]), pa(boll(1, GRADDE, 14), s * 0.012, -0.4, -0.03, [0.1, 0, 0], [0.112, 0.13, 0.245]),
        pa(boll(1, GRON, 14), s * 0.01, -0.57, -0.08, [0.2, 0, 0], [0.105, 0.27, 0.215]), ...[0, 1, 2].map((i) => pa(boll(1, i % 2 ? GRON : DJUP, 10), 0, -0.84 + i * 0.09, -0.2 - i * 0.055, [0.34 + i * 0.12, 0, 0], [0.055, 0.25, 0.07])),
      ], 0.03);
      led.position.set(s * 0.37, 0.98, -0.02);
      kropp.add(led);
      return { led, s };
    });
    huvud.position.set(0, 1.06, 0.06);
    // Ögonen sitter framåt och uppåt, så att de syns uppifrån. En platt boll åt hållet `n` blir ett öga som buktar.
    const mitt = new V(0, 0.23, 0), hall = (x: number, y: number, z: number) => new V(x, y, z).normalize();
    const lins = (r: number, f: Farg, n: THREE.Vector3, ut: number, platt = 0.4, x = 0, y = 0) => boll(r, f, 18).scale(1, 1, platt).translate(x, y, 0).rotateX(-Math.asin(n.y)).rotateY(Math.atan2(n.x, n.z)).translate(mitt.x + n.x * ut, mitt.y + n.y * ut, mitt.z + n.z * ut);
    const oga = (s: number) => hall(s * 0.6, 0.34, 0.74);
    huvud.add(S.sak([
      pa(boll(0.38, ROD, 26), 0, 0.23, 0, [0, 0, 0], [1, 0.98, 0.98]),
      ...[-1, 1].flatMap((s) => {
        const n = oga(s), kind = hall(s * 0.78, -0.12, 0.6);
        return [
          lins(0.235, GRADDE, kind, 0.29, 0.44), lins(0.168, '#ffffff', n, 0.325), lins(0.108, '#2b1c29', n, 0.375, 0.34, s * -0.018, 0.004), lins(0.041, '#ffffff', n, 0.412, 0.4, 0.028, 0.045), lins(0.02, '#ffd9c8', n, 0.412, 0.4, -0.036, -0.036),
          // Två tunna streck på kinden, som riktiga papegojor har.
          ...[0, 1].map((i) => lins(0.07, LJUS, kind, 0.392 - i * 0.012, 0.16, 0.05, 0.03 - i * 0.07).scale(1, 1, 1)),
        ];
      }),
      // Överbettet: stort, krokigt och mörkare längst ut.
      krokt([[0, 0.18, 0.24], [0, 0.23, 0.45], [0, 0.13, 0.62], [0, -0.03, 0.6]], [0.15, 0.148, 0.095, 0.012], (_x, y) => (y < 0.06 ? '#d9a05c' : NABB), 14, 14), pa(boll(0.1, GRADDE, 12), 0, 0.3, 0.35, [0.5, 0, 0], [1.45, 0.5, 0.9]),
      ...[-1, 1].map((s) => pa(boll(0.017, '#6a4a44', 6), s * 0.066, 0.318, 0.412)),
    ], 0.032));
    this.nabb = S.sak([krokt([[0, 0, 0], [0, -0.03, 0.12], [0, 0.035, 0.23]], [0.115, 0.108, 0.03], '#5a4350', 8, 12), pa(boll(0.066, '#ff8f9f', 10), 0, 0.045, 0.1, [0, 0, 0], [0.8, 0.5, 1.4])], 0.026);
    this.nabb.position.set(0, 0.04, 0.29);
    this.tofs = S.sak([krokt([[0, 0, 0], [0, 0.22, 0.02], [0, 0.4, -0.13]], [0.075, 0.06, 0.012], '#ff8fb4'), krokt([[-0.08, 0, 0], [-0.14, 0.17, 0], [-0.17, 0.31, -0.12]], [0.062, 0.05, 0.012], '#ffb27a'), krokt([[0.08, 0, 0], [0.14, 0.17, 0], [0.17, 0.31, -0.12]], [0.062, 0.05, 0.012], '#ffb27a')], 0.026);
    this.tofs.position.set(0, 0.55, -0.06);
    // Ögonlocken: ett uppifrån och ett nerifrån för varje öga. Kindens lock gör ögat glatt.
    this.lock = [-1, 1].map((s) => {
      const n = oga(s), r = 0.176, lock = (at: number) => { const p = new V(0, at * r, 0).add(mitt).addScaledVector(n, 0.33), l = S.sak(lins(r, at > 0 ? ROD : GRADDE, n, 0.33, 0.66).translate(-p.x, -p.y, -p.z), 0.018); l.position.copy(p); huvud.add(l); return l; };
      return { upp: lock(1), ner: lock(-1), s };
    });
    huvud.add(this.nabb, this.tofs);
    kropp.add(huvud);
    g.add(kropp);
  }
  rita(q: Papegojlage, t: number) {
    const { kropp, huvud } = this, andas = sin(t * (q.somnig > 0.5 ? 1.7 : 2.6)), gung = q.nojd * sin(t * 6.4);
    // Drar in luft: smal och lång. Skäller: hela kroppen slängs framåt.
    const hojd = 1 + 0.012 * andas + 0.1 * q.laddar - 0.12 * q.skaller + 0.05 * abs(gung) * q.nojd, bred = 1 - 0.05 * q.laddar + 0.09 * q.skaller;
    kropp.scale.set(bred, hojd, bred);
    kropp.rotation.set(-0.2 * q.laddar + 0.34 * q.skaller - 0.1 * q.nojd + 0.1 * q.somnig, 0, gung * 0.13, 'YXZ');
    huvud.rotation.set(-q.upp - 0.24 * q.laddar + 0.1 * q.skaller - 0.2 * q.nojd + 0.36 * q.somnig, q.sida, q.sned + gung * 0.1, 'YXZ');
    this.nabb.rotation.x = 0.06 + 0.95 * q.skaller + 0.4 * q.hapen + 0.16 * q.nojd * max(0, sin(t * 21));
    this.tofs.rotation.x = -0.42 + 0.7 * q.laddar + 0.85 * q.skaller + 0.4 * q.hapen - 0.3 * q.somnig;
    this.tofs.scale.setScalar(1 + 0.2 * max(q.laddar, q.skaller));
    this.stjart.rotation.set(0.16 - 0.3 * q.skaller + 0.05 * andas, 0, gung * 0.16 + 0.05 * sin(t * 1.3));
    for (const { led, s } of this.vingar) led.rotation.set(0.05, 0, s * (0.06 + 0.12 * q.laddar + 0.62 * q.skaller + 0.13 * q.nojd * (1 + sin(t * 12.8)) + 0.2 * q.hapen));
    for (const l of this.lock) {
      const blink = max(+(sin(t * 0.83 + 1) > 0.992), l.s > 0 ? q.blink : 0), upp = klam(max(0.12 + 0.05 * sin(t * 0.7), q.somnig * 0.98, blink, q.nojd * 0.2) - 0.3 * q.hapen - 0.2 * q.laddar), ner = klam(q.nojd * 0.5 + 0.25 * q.skaller);
      for (const [led, f] of [[l.upp, upp], [l.ner, ner]] as const) led.scale.set(1, max(0.001, f), 1), (led.visible = f > 0.02);
    }
  }
}
