import * as THREE from 'three';
import { SKAL, skalX } from '../regler/bana';
import { cyl, farga, ihop, malat, pa, sak, svarv, utanSkugga } from './former';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, GULD = '#ffd034', LJUS = '#fff6e2', KANT = '#7d1f18';
/** Skålens sluttande sida, där tassen är målad: radien nere och uppe, och höjden. */
const SIDA = { nere: SKAL.nere + 0.12, uppe: SKAL.uppe + 0.06, lag: 0.05, hog: SKAL.hojd - 0.04 };

/** En rund kant, en mörkare insida och vatten med en ljus ring. */
function skalform() {
  const { nere, uppe, lag, hog } = SIDA, h = SKAL.hojd, vatten = h - 0.07;
  return ihop([
    svarv([[0, 0], [nere - 0.03, 0], [nere, lag], [uppe, hog], [uppe - 0.02, h], [uppe - 0.07, h + 0.012], [uppe - 0.12, h - 0.01], [uppe - 0.19, vatten - 0.04]], (x, y, z) => (y > hog - 0.001 ? (Math.hypot(x, z) < uppe - 0.1 ? '#a82c25' : '#ff6f60') : y < lag + 0.01 ? '#b8332b' : y > 0.3 ? '#ee5046' : '#e2413a'), 40),
    pa(cyl(uppe - 0.15, uppe - 0.15, 0.02, '#7cc8ec', 30), 0, vatten - 0.01, 0),
    pa(farga(new THREE.RingGeometry(uppe - 0.33, uppe - 0.26, 30, 1, 0.5, 4.4).rotateX(-P / 2), '#e4f8ff'), 0, vatten + 0.004, 0),
    pa(farga(new THREE.RingGeometry(uppe - 0.55, uppe - 0.5, 24, 1, 2.4, 3.2).rotateX(-P / 2), '#b9e6f8'), 0, vatten + 0.004, 0),
  ]);
}

/** Tassen, böjd efter skålens runda sida så att den ser målad ut. */
function tassen(farg: string) {
  const del = (f: string, ut: number, y: number) => [[0, 0.13, 0.17], [-0.25, -0.05, 0.08], [-0.1, -0.2, 0.09], [0.1, -0.2, 0.09], [0.25, -0.05, 0.08]].map(([x, z, r]) => pa(cyl(r + ut, r + ut, 0.02, f, 20), x, y, z));
  const g = ihop([...del(KANT, 0.038, 0.004), ...del(farg, 0, 0.018)]) as G, p = g.attributes.position, { nere, uppe, lag, hog } = SIDA, langd = Math.hypot(nere - uppe, hog - lag), s = 0.93;
  for (let i = 0; i < p.count; i++) {
    const upp = 0.5 - (p.getZ(i) * s) / langd, r = nere + (uppe - nere) * upp + p.getY(i), a = (p.getX(i) * s) / ((nere + uppe) / 2);
    p.setXYZ(i, Math.sin(a) * r, lag + (hog - lag) * upp + p.getY(i) * 0.5, Math.cos(a) * r);
  }
  g.computeVertexNormals();
  return g;
}

/** Vattenskålarna där spelet sparas. Tassen vänder sig alltid mot kameran, så att den syns varifrån man än kommer. Den är ljus och blir guld när spelet har sparats där. */
export function vattenskalar(vy: Varldsvy) {
  const skal = skalform(), former = [LJUS, GULD].map(tassen);
  vy.v.bana.skalar.forEach((s, i) => {
    const x = skalX(s), g = vy.lagg(sak(skal), x, s.y, s.z), vridd = new THREE.Group(), [ljus, guld] = former.map((f) => utanSkugga(new THREE.Mesh(f, malat)));
    vridd.add(ljus, guld);
    g.add(vridd);
    for (const m of [ljus, guld]) m.onBeforeRender = (_r, _s, kam) => void (vridd.rotation.y = Math.atan2(kam.matrixWorld.elements[12] - x, kam.matrixWorld.elements[14] - s.z));
    let fram = i <= vy.v.skal ? 1 : 0;
    vy.uppdatera.push((_, dt) => {
      fram = i <= vy.v.skal ? Math.min(1, fram + dt * 2.2) : 0;
      ljus.visible = fram < 0.4;
      guld.visible = fram > 0;
      // Guldtassen poppar fram ur sidan med en liten översläng.
      const k = fram < 1 ? Math.sin(fram * P * 0.5) + Math.sin(fram * P) * 0.35 : 1, mitt = (SIDA.nere + SIDA.uppe) / 2;
      guld.scale.setScalar(k);
      guld.position.set(0, (1 - k) * (SIDA.lag + SIDA.hog) * 0.5, (1 - k) * mitt);
    });
  });
}
