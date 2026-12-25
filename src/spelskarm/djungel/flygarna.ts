import * as THREE from 'three';
import { boll, farga, kantad, pa, utanSkugga } from '../former';
import { Samling } from '../kontor/samling';
import type { Varldsvy } from '../varldsvy';
import { SKINN } from './dinos';
import { P, type G } from './vaxter';

/** En vinge: tunn hud mellan ett långt finger och kroppen. `k` är sidan. */
const vingen = (k: number, farg: string, kant: string): G => {
  const s = new THREE.Shape([[0, 0.2], [0.55, 0.34], [1.25, 0.16], [0.8, -0.02], [0.62, -0.2], [0.3, -0.16], [0, -0.3]].map(([x, y]) => new THREE.Vector2(x * k, y)));
  return kantad(farga(new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }).rotateX(-P / 2), (_x, _y, z) => (z < -0.22 ? kant : farg)), 0.7);
};
/** En flock små flygödlor. Var och en är en kropp och två vingar, och hela flocken ritas i ett anrop. */
export class Flygare {
  readonly djur: { kropp: THREE.Object3D; ving: THREE.Object3D[] }[];
  private g: THREE.Object3D;
  constructor(vy: Varldsvy, antal: number, z: number, d: number) {
    const sam = new Samling(0.03);
    this.djur = Array.from({ length: antal }, (_, n) => {
      const p = [SKINN.sma3, SKINN.sma2, SKINN.sma][n % 3], kropp = sam.sak([
        kantad(pa(boll(0.24, p.ljus, 9), 0, 0, 0, [0, 0, 0], [0.85, 0.8, 1.35])), kantad(pa(boll(0.17, p.ljus, 9), 0, 0.17, 0.32)), kantad(pa(farga(new THREE.ConeGeometry(0.075, 0.4, 7), '#ffd873'), 0, 0.13, 0.6, [P / 2 + 0.12, 0, 0])),
        kantad(pa(farga(new THREE.ConeGeometry(0.07, 0.36, 6), p.mork), 0, 0.33, 0.14, [-1, 0, 0])), kantad(pa(boll(0.09, p.mage, 7), 0, -0.13, 0.04, [0, 0, 0], [1.4, 0.7, 2]), 0),
        ...[-1, 1].flatMap((k) => [kantad(pa(boll(0.055, '#ffffff', 7), k * 0.1, 0.22, 0.43), 0), kantad(pa(boll(0.032, '#2a2233', 6), k * 0.115, 0.23, 0.475), 0)]),
      ]), ving = [-1, 1].map((k) => sam.sak(vingen(k, p.mellan, p.mork)));
      ving.forEach((v, i) => v.position.set(i ? 0.14 : -0.14, 0.08, 0));
      kropp.add(...ving);
      vy.rot.add(kropp);
      return { kropp, ving };
    });
    sam.bygg(vy, z, d);
    this.g = utanSkugga(vy.bitar.at(-1)!.g);
  }
  /** `flax` är 0 när den sitter med hopfällda vingar och 1 när den flyger. */
  stall(n: number, x: number, y: number, z: number, vinkel: number, flax: number, t: number, s = 1) {
    const { kropp, ving } = this.djur[n], slag = Math.sin(t * 15 + n * 1.9) * 0.75 + 0.1;
    kropp.position.set(x, y, z);
    kropp.rotation.set(-0.35 * flax, vinkel, 0);
    kropp.scale.setScalar(s);
    ving.forEach((v, i) => { const k = i ? 1 : -1; v.rotation.set(0, k * (1 - flax) * -1.1, k * (flax * slag - (1 - flax) * 0.5)); v.scale.setScalar(0.62 + 0.38 * flax); });
  }
  /** Ritas bara när den behövs. */
  syns(ja: boolean) {
    this.g.visible &&= ja;
  }
}
