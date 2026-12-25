import * as THREE from 'three';
import { kontur, slump } from '../former';
import { klam } from '../kameravag';
import { Sken, stjarnform, type Ram } from '../kontor/stjarnvag';
import { Korn } from './korn';

/** Den allra sista stjärnan på bron, stor nog för två. Den faller, blir en pulka nerför dynen och slocknar till en liten sten. */
const V = THREE.Vector3, { sin, max } = Math;
/** Så stor är den, och så mycket av storleken är kvar när den har blivit en sten. */
export const STOR = 2.3, STEN = 0.13;
const BARNSTEN = new THREE.Color('#ffc24a'), ROSA = new THREE.Color('#ff8a6a'), c = new THREE.Color(), GRA = new THREE.Color('#c9b8a6');
const m4 = new THREE.Matrix4(), p = new V();

/** Sträckan när farten går rakt mellan nycklarna [sekund, m/s]. Före den första och efter den sista är farten densamma. */
export function strackan(farter: readonly (readonly [t: number, fart: number])[], t: number) {
  let s = 0;
  for (let i = 0; i < farter.length - 1; i++) {
    const [a, va] = farter[i], [b, vb] = farter[i + 1], d = klam(t - a, 0, b - a);
    s += va * d + ((vb - va) * d * d) / (2 * (b - a));
  }
  const [slut, v] = farter[farter.length - 1];
  return s + v * max(0, t - slut);
}

export class Fallstjarna {
  readonly g = new THREE.Group();
  readonly m = new THREE.Group();
  private yta = new THREE.MeshBasicMaterial({ vertexColors: true });
  private sken = new Sken(1, '#ffc955', { value: 0.5 });
  /** Den långa svansen av stjärnstoft. */
  private svans = new Korn(80);
  constructor() {
    const form = stjarnform(1, 0.3, 40);
    this.m.add(new THREE.Mesh(form, this.yta), new THREE.Mesh(form, kontur(0.05, '#5a3a22')));
    this.g.add(this.m, this.sken.m, this.svans.g);
  }
  /**
   * `ram` är platsen, `glod` hur mycket den lyser (0 är en vanlig sten), `sankt` hur djupt den har sjunkit och `snurr` hur mycket den har vridit sig.
   * `bakat` ger platsen ett stycke bakåt längs vägen, och `svans` är hur lång svansen är, i meter.
   */
  rita(ram: Ram, t: number, { glod = 1, sankt = 0, snurr = 0, svans = 0, storlek = 1 }: { glod?: number; sankt?: number; snurr?: number; svans?: number; storlek?: number }, bakat?: (d: number) => THREE.Vector3) {
    const { m } = this, k = STOR * storlek;
    m.position.copy(ram.p).addScaledVector(ram.upp, -sankt);
    m.quaternion.setFromRotationMatrix(m4.makeBasis(ram.sida, ram.upp, ram.fram));
    m.rotateY(snurr);
    m.scale.set(k, 1.25 * storlek + 0.1, k);
    c.setRGB(1, 1, 1).lerp(GRA, 1 - glod).multiplyScalar(0.7 + 0.42 * glod + 0.06 * sin(t * 3.4) * glod);
    this.yta.color.copy(c);
    this.sken.styrka.value = 0.42 * glod;
    this.sken.satt(0, p.copy(m.position), k * (2.1 + 0.12 * sin(t * 2.7)) * (0.4 + 0.6 * glod) + 0.01);
    this.svans.g.visible = svans > 0.2 && !!bakat;
    if (!this.svans.g.visible) return;
    const n = this.svans.antal;
    for (let i = 0; i < n; i++) {
      // Kornen ligger kvar där stjärnan har varit, och krymper medan de blir efter.
      const u = ((i + 0.5) / n + t * 0.9) % 1, q = bakat!(2 + u * svans), r = 0.5 + 0.9 * Math.sin(u * 3);
      this.svans.satt(i, q.x + (slump(i, 1) - 0.5) * 2 * r, q.y + 0.2 + (slump(i, 2) - 0.35) * 1.5 * r, q.z + (slump(i, 3) - 0.5) * 2 * r, (0.62 - 0.5 * u) * (0.6 + 0.7 * slump(i, 4)), c.copy(BARNSTEN).lerp(ROSA, u), (1 - u) * 0.75 * glod * klam(u * 5));
    }
    this.svans.klart();
  }
}
