import * as THREE from 'three';
import { boll, farga, ihop, pa, prick, ror, sak, utanSkugga } from '../former';
import { klam } from '../kameravag';
import { K, P, type G } from './form';

/** En rund liten stadsduva. Den flyger på sin väg över taken när två hundar kommer rutschande, kör ikapp en stund och åker sedan hellre med. Nosen är åt +z och fötterna i origo. */
const V = THREE.Vector3, { sin, max } = Math, BLA = '#93a7cb', MORK = '#6d7fa8', LJUS = '#c3cfe6';
export interface Duvlage {
  /** Hur snabbt och hur stort den flaxar, 0–1, och var i vingslaget den är. */
  flax: number; fas: number;
  /** Uppspärrade ögon, och hur trött den är: då hänger vingarna och näbben är öppen. */
  radd: number; trott: number;
  blick: { sida: number; upp: number };
}
/** En vinge i två delar: den inre sitter i axeln och den yttre i den inres spets. */
const vinge = (s: number): [G, G] => {
  const fjader = (l: number, b: number, f: string, x: number, z: number, v: number) => pa(boll(1, f, 10), s * x, 0, z, [0, s * v, 0], [l, 0.045, b]);
  return [
    ihop([fjader(0.24, 0.2, BLA, 0.2, 0, 0), fjader(0.2, 0.1, LJUS, 0.2, -0.14, 0.12), fjader(0.18, 0.035, MORK, 0.22, -0.2, 0.12)]),
    ihop([fjader(0.24, 0.16, BLA, 0.2, 0, 0.16), fjader(0.26, 0.07, MORK, 0.28, -0.06, 0.34), fjader(0.23, 0.06, MORK, 0.26, -0.13, 0.56)]),
  ];
};
export class Duva {
  readonly g = new THREE.Group();
  private kropp = new THREE.Group();
  private huvud = new THREE.Group();
  private lock: THREE.Mesh[] = [];
  private nabb = new THREE.Group();
  private vingar: { inre: THREE.Group; yttre: THREE.Group; s: number }[];
  constructor() {
    const { g, kropp, huvud, nabb } = this;
    kropp.add(sak(ihop([
      pa(boll(0.3, (_x, y, z) => (y < -0.06 ? LJUS : z > 0.12 ? '#8d9ec6' : BLA), 18), 0, 0.33, 0, [-0.12, 0, 0], [0.95, 0.92, 1.32]),
      // Stjärten som en liten solfjäder, med ett mörkt band ytterst.
      ...[-1, 0, 1].flatMap((i) => [pa(boll(1, BLA, 9), i * 0.07, 0.35, -0.48, [0.12, i * 0.28, 0], [0.075, 0.03, 0.2]), pa(boll(1, MORK, 9), i * 0.11, 0.36, -0.63, [0.12, i * 0.28, 0], [0.075, 0.032, 0.075])]),
      ...[-1, 1].flatMap((s) => [pa(ror([[0, 0.12, 0], [0, 0.02, 0]], 0.026, '#ff8f7a', 3, 6), s * 0.1, 0, 0.04), ...[-0.5, 0, 0.5].map((v) => pa(ror([[0, 0.02, 0], [sin(v) * 0.13, 0.02, 0.13]], 0.02, '#ff8f7a', 3, 6), s * 0.1, 0, 0.04))]),
    ]), 0.028));
    huvud.position.set(0, 0.46, 0.24);
    huvud.add(sak(ihop([
      // Halsen skimrar i grönt och rosa.
      pa(boll(0.165, (_x, y) => (y > 0.03 ? '#5fb59c' : '#c794c8'), 14), 0, 0.02, 0.02, [0.4, 0, 0], [1, 1.25, 0.95]), pa(boll(0.165, BLA, 16), 0, 0.23, 0.08),
      ...[-1, 1].flatMap((s) => { const n = new V(s * 0.86, 0.22, 0.5).normalize(), p = new V(0, 0.23, 0.08).addScaledVector(n, 0.158); return [prick(p, n, 0.068, '#fffaf0', 12), prick(p.clone().addScaledVector(n, 0.014), n, 0.05, '#ff9a3c', 12), prick(p.clone().addScaledVector(n, 0.026), n, 0.03, K.mork, 10)]; }),
      pa(boll(0.045, '#fffaf0', 8), 0, 0.25, 0.235), pa(farga(new THREE.ConeGeometry(0.045, 0.15, 8), '#ffb347'), 0, 0.215, 0.3, [P / 2 + 0.15, 0, 0]),
    ]), 0.026), nabb);
    nabb.add(sak(farga(new THREE.ConeGeometry(0.036, 0.11, 8), '#f09a34').rotateX(P / 2).translate(0, 0, 0.05), 0.016));
    nabb.position.set(0, 0.19, 0.22);
    // Ögonlocken: neddragna när den är trött och nöjd.
    for (const s of [-1, 1]) { const n = new V(s * 0.86, 0.22, 0.5).normalize(), m = new THREE.Mesh(prick(new V(), n, 0.075, MORK, 12), (kropp.children[0].children[0] as THREE.Mesh).material); m.position.set(0, 0.23, 0.08).addScaledVector(n, 0.166); huvud.add(m); this.lock.push(m); }
    this.vingar = [-1, 1].map((s) => {
      const inre = new THREE.Group(), yttre = new THREE.Group(), [a, b] = vinge(s);
      inre.position.set(s * 0.2, 0.46, 0.05);
      yttre.position.set(s * 0.38, 0, 0);
      inre.add(sak(a, 0.024), yttre);
      yttre.add(sak(b, 0.024));
      kropp.add(inre);
      return { inre, yttre, s };
    });
    kropp.add(huvud);
    g.add(kropp);
    utanSkugga(g);
  }
  rita({ flax, fas, radd, trott, blick }: Duvlage, t: number) {
    const slag = sin(fas), { huvud, kropp } = this;
    for (const { inre, yttre, s } of this.vingar) {
      // I vila ligger vingarna längs sidorna. Är den trött hänger de lite.
      inre.rotation.set(0.5 * (1 - flax), s * 1.42 * (1 - flax), s * (slag * 0.95 + 0.15) * flax - s * (0.16 + 0.16 * trott) * (1 - flax), 'YXZ');
      yttre.rotation.set(0, s * 0.14 * (1 - flax), s * (sin(fas - 0.9) * 0.7) * flax + s * 0.06 * (1 - flax));
    }
    kropp.position.y = -slag * 0.07 * flax + (1 - flax) * (0.012 * sin(t * (4 + trott * 8)));
    kropp.scale.set(1 + trott * 0.035 * sin(t * 12), 1 - trott * 0.03 * sin(t * 12), 1);
    kropp.rotation.x = -0.1 * flax;
    // Huvudet nickar framåt i små ryck, som duvor gör.
    huvud.rotation.set(-blick.upp + 0.1, blick.sida, 0, 'YXZ');
    huvud.position.z = 0.24 + 0.035 * sin(t * 9) * (1 - trott) * (1 - radd);
    huvud.scale.setScalar(1 + radd * 0.05);
    this.lock.forEach((m) => { const q = klam(trott * 0.75 - radd); m.scale.set(1.02, max(0.02, q), 1.02); m.visible = q > 0.05; });
    this.nabb.rotation.x = 0.1 + 0.55 * max(radd, trott * (0.6 + 0.4 * sin(t * 12)));
  }
}
