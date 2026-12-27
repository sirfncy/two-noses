import * as THREE from 'three';
import { brus } from '../../karaktarer/pals';
import { boll, cyl, kantad, pa, ror } from '../former';
import type { Samling } from '../kontor/samling';
import { VEMFARG } from '../ringar';
import { P, type G } from './vaxter';

/** Halva längden på tuggbenet, från mitten till änden där den stora tar det i munnen. */
export const HALVT = 1.05;
const BEN = (x: number, y: number, z: number) => (brus(x * 5 + 3, y * 5, z * 5) > 0.68 ? '#dcc296' : y < -0.1 ? '#e8d3a8' : '#fff4dc');
/** Tyrannosauriens tuggben: stort och ljust, med märken efter tänder. Det ligger längs z, med bandet i den storas färg i den främre änden. */
export const tuggbenform = (): G[] => [
  kantad(ror([[0, 0, -0.85], [0.02, 0.05, -0.3], [-0.02, 0.05, 0.3], [0, 0, 0.85]], 0.2, BEN, 14, 11)),
  ...[-1, 1].flatMap((k) => [-1, 1].map((q) => kantad(pa(boll(0.31, BEN, 12), q * 0.21, 0.01, k * 0.94, [0, 0, 0], [1, 0.92, 1.05])))),
  kantad(pa(cyl(0.25, 0.25, 0.26, VEMFARG.klibb, 14), 0, 0.03, 0.52, [P / 2, 0, 0]), 0.7),
  // Märkena efter tänderna.
  ...[-0.42, -0.22, 0].map((z, i) => kantad(pa(boll(0.055, '#b9986a', 7), 0.03 - i * 0.03, 0.235, z, [0, 0.4, 0], [1.7, 0.4, 0.8]), 0)),
];
const a = new THREE.Vector3();
/** Benet i bild. Det ligger på marken, tvärs i en mun, eller far genom luften mellan dem. */
export class Tuggben {
  readonly g: THREE.Object3D;
  constructor(sam: Samling) {
    this.g = sam.sak(tuggbenform());
    this.g.rotation.order = 'YXZ';
  }
  ligger(x: number, y: number, z: number, vrid: number, luta = 0, storlek = 1) {
    this.g.visible = true;
    this.g.scale.setScalar(storlek);
    this.g.position.set(x, y, z);
    this.g.rotation.set(luta, vrid, 0);
  }
  /** Tvärs i munnen på den som bär det. `hur` är hur långt det har kommit dit, 0–1, från där det låg. */
  iMun(mun: THREE.Vector3, vinkel: number, hur = 1, storlek = 0.62, vickar = 0, fran = 1) {
    this.g.visible = true;
    this.g.position.lerp(a.copy(mun), hur);
    this.g.rotation.set(0, vinkel + P / 2, vickar);
    this.g.scale.setScalar(fran + (storlek - fran) * hur);
  }
}
