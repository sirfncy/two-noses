import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { VRAK } from '../regler/vraket';
import { slump } from './former';
import type { Varldsvy } from './varldsvy';

/** Hur långt bakom vraket varje lager står, var tornen får vara, hur höga de är och färgerna: kanten i ljuset, mitten och djupet. */
const LAGER = [
  { bort: 92, halv: 100, torn: 15, topp: [5, 17], bred: [4, 10], farg: ['#8fd3e6', '#5db2d3', '#3b93bd'] },
  { bort: 72, halv: 84, torn: 11, topp: [-3, 11], bred: [4, 9], farg: ['#6fc0dc', '#3f9bc4', '#2c80ac'] },
  { bort: 56, halv: 70, torn: 8, topp: [-13, 2], bred: [5, 10], farg: ['#4fa9cd', '#2f86b2', '#226c98'] },
] as const;

/** Reven långt borta i det blå, lager på lager som klippt papper. Utan dem är det tomt runt vraket och hela vägen upp till ytan. */
export function djupet(vy: Varldsvy) {
  const lage: number[] = [], farg: number[] = [], index: number[] = [], c = new THREE.Color();
  LAGER.forEach(({ bort, halv, torn, topp, bred, farg: [ljus, mitt, djup] }, n) => {
    const alla = Array.from({ length: torn }, (_, k) => ({ x: -halv + (2 * halv * (k + 0.5 + (slump(k, n + 1) - 0.5) * 0.8)) / torn, r: bred[0] + slump(k, n + 5) * (bred[1] - bred[0]), t: topp[0] + slump(k, n + 9) * (topp[1] - topp[0]) }));
    // Breda torn med runda axlar som sluttar ner, och en rufsig kant av koraller. Är sidorna för branta ser de ut som raka skarvar.
    const hojd = (x: number) => Math.max(-30, ...alla.map((q) => { const d = Math.abs(x - q.x) / q.r; return q.t - 1.6 * d * d - 7 * Math.max(0, d - 0.7) ** 1.6; })) + (brus(x * 0.9, n * 7, 2) - 0.5) * 1.6 + Math.abs(Math.sin(x * 1.9 + n)) * 0.35;
    const N = Math.round(halv * 2.4), bas = lage.length / 3, ner = [0, 0.9, 7, 60];
    for (let i = 0; i <= N; i++) {
      const x = -halv + (2 * halv * i) / N, h = hojd(x);
      ner.forEach((d, k) => { lage.push(x, h - d, VRAK.z - bort); c.set(k < 2 ? ljus : k === 2 ? mitt : djup); if (k === 1) c.lerp(new THREE.Color(mitt), 0.75); farg.push(c.r, c.g, c.b); });
      if (i) for (let k = 0; k < 3; k++) { const a = bas + (i - 1) * 4 + k, b = a + 4; index.push(a, a + 1, b, b, a + 1, b + 1); }
    }
  });
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lage, 3)).setAttribute('color', new THREE.Float32BufferAttribute(farg, 3)).setIndex(index);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true }));
  m.frustumCulled = false;
  vy.rot.add(m);
  /** `z` är hur långt fram kameran är. Reven tonar fram i diset, annars tänds de på en gång. */
  return { m, rita(z: number) { const f = Math.max(0, Math.min(1, (VRAK.z + 42 - z) / 14)); m.visible = f > 0; m.material.opacity = f * f * (3 - 2 * f); } };
}
