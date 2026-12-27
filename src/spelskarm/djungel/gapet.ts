import * as THREE from 'three';
import type { Varldsvy } from '../varldsvy';
import { mjuk } from './del';

type V2 = readonly [number, number];
const VIDD = 5, HOG = 3.4;
/** En käke rakt framifrån: mörkt gap, tandkött och en rad stora tänder. Allt är platt och målas i ordning, bakifrån och fram. */
function kaken(ner: 1 | -1): THREE.BufferGeometry {
  const p: number[] = [], f: number[] = [], c = new THREE.Color();
  const yta = (hex: string, ...h: V2[]) => { c.set(hex); for (let i = 1; i < h.length - 1; i++) for (const [x, y] of ner > 0 ? [h[0], h[i + 1], h[i]] : [h[0], h[i], h[i + 1]]) p.push(x, y * ner, 0), f.push(c.r, c.g, c.b); };
  // Kanten böjer sig som en mun: högst i mitten.
  const kant = (x: number) => 0.24 - 0.3 * (x / VIDD) ** 2, steg = 0.5;
  for (let x = -VIDD; x < VIDD - 0.01; x += steg) {
    const y0 = kant(x), y1 = kant(x + steg);
    yta('#3a0f1c', [x, HOG], [x + steg, HOG], [x + steg, y1 + 0.3], [x, y0 + 0.3]);
    yta('#2a0c15', [x, y0 + 0.36], [x + steg, y1 + 0.36], [x + steg, y1 - 0.03], [x, y0 - 0.03]);
    yta('#e0707e', [x, y0 + 0.32], [x + steg, y1 + 0.32], [x + steg, y1], [x, y0]);
    yta('#f39aa2', [x, y0 + 0.2], [x + steg, y1 + 0.2], [x + steg, y1 + 0.11], [x, y0 + 0.11]);
  }
  const tand = (x: number, b: number, h: number) => { const y = kant(x) + 0.08, spets = y - h; yta('#2a0c15', [x - b - 0.035, y + 0.05], [x + b + 0.035, y + 0.05], [x + 0.03, spets - 0.07], [x - 0.03, spets - 0.07]); yta('#fff6dc', [x - b, y + 0.02], [x + b, y + 0.02], [x, spets]); yta('#e7d2a6', [x + b * 0.35, y + 0.02], [x + b, y + 0.02], [x, spets]); };
  for (let i = -9; i <= 9; i++) tand((i + (ner > 0 ? 0 : 0.5)) * 0.52, 0.22, 0.52 + 0.14 * Math.cos(i * 1.7));
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setAttribute('color', new THREE.Float32BufferAttribute(f, 3));
}
/** Gapet som slår igen över hela bilden när tyrannosaurien äter upp någon. Bakom det börjar jakten om, och sedan öppnas det igen. */
export class Gapet {
  private g = new THREE.Group();
  private kakar;
  constructor(vy: Varldsvy) {
    const farg = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, fog: false });
    this.kakar = ([1, -1] as const).map((k) => { const m = new THREE.Mesh(kaken(k), farg); m.renderOrder = 60 - k; m.frustumCulled = false; this.g.add(m); return m; });
    this.g.visible = false;
    vy.rot.add(this.g);
  }
  /** `hur` är 0 när det är helt öppet och 1 när det är stängt. */
  rita(kam: THREE.PerspectiveCamera, hur: number) {
    this.g.visible = hur > 0.001;
    if (!this.g.visible) return;
    this.g.position.copy(kam.position);
    this.g.quaternion.copy(kam.quaternion);
    // En enhet är halva bildens höjd.
    const s = Math.tan((kam.fov * Math.PI) / 360) * 2;
    this.g.translateZ(-2);
    this.g.scale.setScalar(s);
    this.kakar.forEach((m, i) => (m.position.y = (i ? -1 : 1) * (1.9 * (1 - mjuk(hur)) - 0.02)));
  }
}
