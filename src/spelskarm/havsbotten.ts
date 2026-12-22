import * as THREE from 'three';
import type { Bana } from '../regler/bana';
import { farga } from './former';
import { sandfarg } from './havsfarg';

/** Bottens höjd i bilden. Där hundarna går är den platt, och åt sidorna reser den sig till sluttningar. */
export function bottenhojd(x: number, z: number, halv: number) {
  const ut = Math.max(0, Math.abs(x) - halv - 0.5), knol = Math.sin(z * 0.21 + Math.sign(x)) * 0.8 + Math.sin(z * 0.47 + x * 0.2) * 0.5;
  return ut === 0 ? 0 : Math.min(11, ut * 0.42 + ut * ut * 0.02) * (1 + knol * 0.16) + Math.sin(x * 0.9 + z * 0.6) * Math.min(0.5, ut * 0.1);
}
export function havsbotten(b: Bana, fran: number, till: number) {
  const L = fran - till, g = new THREE.PlaneGeometry(76, L, 60, Math.round(L / 1.6)).rotateX(-Math.PI / 2).translate(0, 0, (fran + till) / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, bottenhojd(p.getX(i), p.getZ(i), b.bredd / 2) - 0.01);
  g.computeVertexNormals();
  const m = new THREE.Mesh(farga(g, '#f0d9a0'), sandfarg);
  m.receiveShadow = true;
  return m;
}
