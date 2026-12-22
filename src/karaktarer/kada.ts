import { brus } from './pals';
import type { Karaktar } from './typ';

const GRA = '#75665b', MELLAN = '#49403b', SVART = '#1d191b', KOPPAR = '#b9602c', VIT = '#fffaf2';
/** Mörk merle med vit bläs, krage och bringa, vita framben och koppar på bryn, kinder och bakben. */
function farg(x: number, y: number, z: number) {
  const ax = Math.abs(x), w = (brus(x * 4 + 9, y * 4, z * 4) - 0.5) * 0.12, m = brus(x * 3.4 + 3, y * 3.4 + 7, z * 3.4);
  if (y > 1.7 && z > 0.55 && ax < 0.07 + Math.max(0, 1.98 - y) * 0.3 + Math.max(0, y - 2.08) * 0.25 + w * 0.25) return VIT;
  if (z > 1.16 && y < 1.83) return VIT;
  if (y > 1.92 && y < 2.12 && Math.hypot(ax - 0.2, (y - 2.035) * 1.1) < 0.088 && z > 0.95) return KOPPAR;
  if (z > 0.86 + w && ax > 0.15 && y > 1.5 + w && y < 1.77 + w) return KOPPAR;
  if (y < 1.5 + w && y > 0.3 && z > 0.26 + w + Math.max(0, 1.1 - y) * 0.32) return VIT;
  if (z > 0.15 && y < 0.72 + w) return VIT;
  if (y < 0.3 + w) return VIT;
  if (z < -0.3 && y < 0.58 + w) return KOPPAR;
  if (ax > 0.4 && y > 1.85) return SVART;
  return m > 0.47 ? SVART : m > 0.4 ? MELLAN : GRA;
}

export const kada: Karaktar = {
  id: 'kada',
  namn: 'Kåda',
  formaga: 'klibb',
  storlek: 'stor',
  kropp: { radie: 0.45, hojd: 1.2 },
  hopphojd: 1.6,
  farg: '#f2a91e',
  ljusFarg: '#ffdf9a',
  form: 'droppe',
  pals: { bas: '#4a3f3b', mork: '#1d191b', brun: '#b9602c', ljus: '#fffaf2', nos: '#2b2123', oga: '#9c6a2e' },
  ansikte: { oron: 'vikta', blas: 'bred', ogonflack: false, nosprick: true },
  figur: {
    skala: 0.62,
    kropp: [
      [[0, 0.92, 0.38], [0, 0.94, -0.55], 0.43, 0.4, 0.2],
      [[0, 0.98, 0.62], [0, 0.98, 0.62], 0.37, 0.37, 0.2],
      [[0, 1.15, 0.5], [0, 1.55, 0.7], 0.34, 0.33, 0.2],
      [[0.28, 0.78, -0.6], [0.28, 0.78, -0.6], 0.3, 0.3, 0.14],
    ],
    huvud: [
      [[0, 1.8, 0.82], [0, 1.8, 0.82], 0.43, 0.43, 0.14],
      [[0.24, 1.66, 0.8], [0.24, 1.66, 0.8], 0.27, 0.27, 0.14],
      [[0, 1.68, 1.1], [0, 1.64, 1.4], 0.2, 0.15, 0.12],
    ],
    nacke: [0, 1.52, 0.66],
    ora: [[[0.27, 2.06, 0.78], [0.45, 2.24, 0.8], 0.15, 0.11, 0.07], [[0.45, 2.24, 0.8], [0.56, 2, 0.95], 0.11, 0.065, 0.06]],
    framben: [[[0.25, 0.8, 0.45], [0.25, 0.16, 0.48], 0.17, 0.13, 0.1], [[0.25, 0.13, 0.56], [0.25, 0.13, 0.56], 0.16, 0.16, 0.08]],
    bakben: [[[0.3, 0.68, -0.66], [0.3, 0.16, -0.7], 0.19, 0.13, 0.1], [[0.3, 0.13, -0.62], [0.3, 0.13, -0.62], 0.16, 0.16, 0.08]],
    farg,
    svans: { plats: [0, 1.12, -0.88], skala: 1, farg: SVART, tipp: VIT },
    halsband: { r: 0.37, y: 1.36, z: 0.6, lutning: -0.42, bricka: [0, 1.2, 1.03] },
    nos: [0, 1.74, 1.53],
    ogon: { plats: [0.185, 1.86, 1.185], skala: 1 },
    tunga: [0, 1.47, 1.36],
  },
  ton: 330,
};
