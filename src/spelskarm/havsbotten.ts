import * as THREE from 'three';
import type { Bana } from '../regler/bana';
import { farga } from './former';
import { fonster, sandfarg } from './havsfarg';

const mjuk = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
/** Avgrunden: bakom det sista revet slutar botten, till höger om vraket och bortom det. Vraket ligger och väger på kanten. 1 är längst ner. */
export const avgrund = (x: number, z: number) => Math.max(mjuk((x - 3.6 + Math.sin(z * 0.8) * 0.7) / 6.5) * mjuk((-253.5 - z) / 5), mjuk((-268 - z + Math.sin(x * 0.4) * 1.2) / 7));
/** Bottens höjd i bilden. Där hundarna går är den platt, och åt sidorna reser den sig till sluttningar. */
export function bottenhojd(x: number, z: number, halv: number) {
  const ut = Math.max(0, Math.abs(x) - halv - 0.5), knol = Math.sin(z * 0.21 + Math.sign(x)) * 0.8 + Math.sin(z * 0.47 + x * 0.2) * 0.5;
  const kant = ut === 0 ? 0 : Math.min(11, ut * 0.42 + ut * ut * 0.02) * (1 + knol * 0.16) + Math.sin(x * 0.9 + z * 0.6) * Math.min(0.5, ut * 0.1), ner = z < -250 ? avgrund(x, z) : 0;
  return kant * (1 - ner) - 40 * ner ** 1.3;
}
export function havsbotten(b: Bana, fran: number, till: number) {
  const L = fran - till, RUTOR = 60, rader = Math.round(L / 1.6), g = new THREE.PlaneGeometry(76, L, RUTOR, rader).rotateX(-Math.PI / 2).translate(0, 0, (fran + till) / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, bottenhojd(p.getX(i), p.getZ(i), b.bredd / 2) - 0.01);
  g.computeVertexNormals();
  const form = farga(g, '#f0d9a0'), m = new THREE.Mesh(form, sandfarg);
  m.receiveShadow = true;
  let fragat = false;
  m.onBeforeRender = (r, _scen, kam) => {
    // Bottnen ritas alltid, så den får ta reda på hur många prov bilden har i varje bildpunkt.
    if (!fragat) { const gl = r.getContext(); fonster.prov.value = gl.getParameter(gl.SAMPLES); fragat = true; }
    // Raderna ligger i ordning bortifrån. Ser kameran längs vägen ritas inte det som är bakom den.
    const e = kam.matrixWorld.elements;
    form.setDrawRange(0, e[10] > 0.85 ? Math.max(0, Math.ceil(((e[14] + 2 - till) / L) * rader)) * RUTOR * 6 : Infinity);
  };
  return m;
}
