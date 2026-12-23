import * as THREE from 'three';
import { boll, farga, ihop, kantad, pa, prick, ring, ror, sak } from './former';

/** Mattes solglasögon: runda glas i en tjock orange båge med vita prickar. Hundarna hittar dem i Öknen. */
type P3 = [number, number, number];
const { sin, cos, PI } = Math;
const ORANGE = '#f0822e', MORK = '#cf5f1c', VIT = '#fffaf0';
/** Glasens mitt från näsan, ringens radie och hur tjock bågen är. */
const ISAR = 0.166, R = 0.126, TJOCK = 0.03;
/** Så mycket böjer sig varje glas bakåt, runt ansiktet. */
const BOJ = 0.2;

/**
 * De sitter så här i mattes huvud (`matte().huvud`): plats och vridning. Storleken är hennes, så inget behöver skalas.
 */
export const PA_MATTE = { plats: [0, 0.285, 0.372] as P3, vrid: [0.04, 0, 0] as P3 };

/**
 * Utfällda, i mattes storlek: 0,64 breda och 0,3 höga. Origo är mitten av bågen över näsan, glasen är vända mot +z
 * och skalmarna går bakåt mot −z. I de små hundarnas värld ligger de tre gånger så stora.
 */
export function solglasogon(): THREE.Object3D {
  const delar: THREE.BufferGeometry[] = [], dit = (g: THREE.BufferGeometry, s: number, hur = 1) => kantad(pa(g, s * ISAR, 0, -0.012, [0, s * BOJ, 0]), hur);
  for (const s of [-1, 1]) {
    delar.push(dit(ring(R, TJOCK, ORANGE, 2 * PI, [12, 40]), s));
    // Glasen buktar lite. Ett ljust stråk går snett över dem, som himlen i en ruta.
    const glas = farga(new THREE.SphereGeometry(0.3, 28, 12, 0, 2 * PI, 0, 0.44).rotateX(PI / 2).translate(0, 0, -0.27), (x, y) => { const u = x * 0.75 + y; return u > 0.035 && u < 0.085 ? '#c98fb2' : u > 0.1 && u < 0.118 ? '#b57aa2' : y > 0.02 ? '#5b3556' : '#7a4566'; });
    delar.push(dit(glas, s, 0));
    // Prickarna runt om, på bågens framsida.
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 2 * PI + 0.2, n = new THREE.Vector3(cos(a) * 0.35, sin(a) * 0.35, 0.94).normalize();
      delar.push(dit(prick(new THREE.Vector3(cos(a) * R, sin(a) * R, 0).addScaledVector(n, TJOCK * 0.98), n, 0.0135, VIT, 7), s, 0));
    }
    // Hörnet, gångjärnet och skalmen, som böjer sig ner bakom örat.
    const x = s * (ISAR + cos(BOJ) * R), b = -0.012 - sin(BOJ) * R;
    delar.push(kantad(pa(boll(0.036, ORANGE, 12), x + s * 0.018, 0.045, b - 0.012, [0, s * 0.5, 0], [1, 1.05, 1])));
    delar.push(kantad(ror([[x + s * 0.03, 0.045, b - 0.02], [x + s * 0.052, 0.05, b - 0.14], [x + s * 0.058, 0.045, b - 0.29], [x + s * 0.05, 0.012, b - 0.4], [x + s * 0.034, -0.07, b - 0.46]], 0.019, (_x, _y, z) => (z < b - 0.36 ? MORK : ORANGE), 18, 8)), kantad(pa(boll(0.02, MORK, 8), x + s * 0.034, -0.07, b - 0.46)));
    for (let i = 0; i < 5; i++) delar.push(kantad(prick(new THREE.Vector3(x + s * (0.052 + 0.017), 0.049, b - 0.07 - i * 0.055), new THREE.Vector3(s, 0, 0), 0.0105, VIT, 6), 0));
  }
  // Bågen över näsan.
  delar.push(kantad(ror([[-0.054, 0.028, 0.004], [-0.022, 0.052, 0.014], [0.022, 0.052, 0.014], [0.054, 0.028, 0.004]], 0.0185, ORANGE, 12, 8)));
  return sak(ihop(delar), 0.011);
}
