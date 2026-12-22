import type { Klot } from '../karaktarer/typ';
import { ihop, pa, piller, sak } from './former';
import { klotfalt, mala, nat, ruta } from './mjuk';

const BLA = '#2a62a8', VIT = '#fffaf0', MORK = '#24507f';

/** Husses handske: stickad, blå och vit i ränder. Ligger platt med fingrarna åt +z, muddens kant i origo. Knappt två meter lång i de små hundarnas värld. */
export function byggHandske() {
  const finger = (x: number, z0: number, x1: number, z1: number, r = 0.155): Klot => [[x, 0.2, z0], [x1, 0.17, z1], r, r * 0.95, 0.045];
  const lista: Klot[] = [
    [[0, 0.2, 0.62], [0.02, 0.22, 1.02], 0.36, 0.4, 0.2], [[-0.2, 0.2, 0.7], [0.22, 0.2, 0.7], 0.27, 0.27, 0.2],
    finger(-0.3, 1.15, -0.52, 1.82), finger(-0.1, 1.25, -0.19, 2.12, 0.165), finger(0.12, 1.25, 0.17, 2.08, 0.165), finger(0.3, 1.12, 0.5, 1.76, 0.145), finger(-0.42, 0.72, -0.88, 1.16, 0.17),
  ];
  const falt = klotfalt(lista);
  // Ränderna följer fingrarna och är lite ojämna, som riktig stickning.
  const hand = mala(nat((x, y, z) => falt(x, (y - 0.2) * 1.45 + 0.2, z), ruta(lista, false), 0.034), (x, _y, z) => (((((z + Math.sin(x * 9) * 0.018) / 0.3) % 1) + 1) % 1 < 0.5 ? BLA : VIT));
  const mudd = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * Math.PI * 2; return pa(piller(0.115, 0.34, i % 2 ? BLA : MORK), Math.cos(a) * 0.36, 0.22 + Math.sin(a) * 0.17, 0.22, [Math.PI / 2, 0, 0]); });
  return sak(ihop([hand.toNonIndexed().deleteAttribute('kontur'), ...mudd.map((q) => q)]), 0.03);
}
