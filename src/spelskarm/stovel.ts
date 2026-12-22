import type { Klot } from '../karaktarer/typ';
import { cyl, ihop, lada, pa, ring, sak } from './former';
import { klotfalt, mala, nat, ruta } from './mjuk';

const BLA = '#2a62a8', VIT = '#fffaf0', MORK = '#1f3f68';

/** Husses ena gummistövel, blå och vit i breda ränder. Den står med tån åt +z och klacken i origo, drygt två meter hög i de små hundarnas värld. */
export function byggStovel() {
  const lista: Klot[] = [
    [[0, 0.62, -0.05], [0, 2.05, -0.1], 0.44, 0.5, 0.12], [[0, 0.42, 0.02], [0, 0.4, 0.5], 0.42, 0.4, 0.22], [[0, 0.4, 0.5], [0, 0.35, 1.12], 0.4, 0.4, 0.2], [[0, 0.34, -0.12], [0, 0.34, 0.1], 0.4, 0.4, 0.2],
  ];
  const falt = klotfalt(lista);
  // Platt undertill och avskuren upptill.
  const yta = mala(nat((x, y, z) => Math.max(falt(x, y, z), 0.12 - y, y - 2.18), ruta(lista, false), 0.045), (x, y, z) => {
    const v = y > 0.85 ? y : 0.85 + (z - 0.1) * 0.55 * (y < 0.85 ? 1 : 0) - (0.85 - y) * 0.45;
    return ((((v + Math.sin(x * 5) * 0.012) / 0.52) % 1) + 1) % 1 < 0.5 ? BLA : VIT;
  });
  const sula = lada(0.9, 0.2, 1.05, MORK, 0.09);
  return sak(ihop([
    yta.toNonIndexed().deleteAttribute('kontur'), pa(sula, 0, 0.11, 0.98, [0, 0, 0], [0.94, 1, 1]), pa(lada(0.84, 0.24, 0.72, MORK, 0.09), 0, 0.12, -0.08), pa(cyl(0.43, 0.43, 0.1, MORK, 24), 0, 0.11, 1.32, [0, 0, 0], [1, 2, 1]),
    // Kanten upptill, hålet och en ögla att dra i.
    pa(ring(0.53, 0.075, MORK), 0, 2.16, -0.1, [Math.PI / 2, 0, 0]), pa(cyl(0.5, 0.5, 0.04, '#14253d', 26), 0, 2.13, -0.1), pa(ring(0.15, 0.045, MORK), 0, 2.2, -0.66, [0, Math.PI / 2, 0]),
  ]), 0.035);
}
