import { brus } from './pals';
import type { Karaktar } from './typ';

const BEIGE = '#d6cbbd', MELLAN = '#a58a76', CHOKLAD = '#4b2a1f', KARAMELL = '#c07f45', LJUS = '#e9dfd2', VIT = '#fffaf2';
/** Silverbeige merle med chokladfläckar, mörk fläck vid höger öga, smal strimma i pannan, en vit och en brun framtass. */
function farg(x: number, y: number, z: number) {
  const ax = Math.abs(x), w = (brus(x * 6 + 2, y * 6, z * 6) - 0.5) * 0.16, m = brus(x * 4.6 + 5, y * 4.6 + 1, z * 4.6);
  if (y > 1.5 && z > 0.45 && Math.abs(x - 0.06) < 0.05 + Math.max(0, y - 1.6) * 0.22 + w * 0.35) return VIT;
  if (z > 0.98 && y < 1.1) return LJUS;
  if (z > 0.62 + w && y > 1.02 && y < 1.44 + w && !(x < -0.27 && y > 1.36)) return KARAMELL;
  if (z > 0.8 && Math.hypot(ax - 0.19, y - 1.62) < 0.06) return KARAMELL;
  if (y < 1.1 + w && y > 0.5 && z > 0.22 + w) return VIT;
  if (z > 0.1 && y <= 0.5 + w) return y < (x > 0 ? 0.33 : 0.1) + w ? VIT : KARAMELL;
  if (z < -0.1 && y < 0.44 + w) return y < 0.16 + w ? VIT : KARAMELL;
  if (x < -0.14 && y > 1.36 + w && z > 0.25 && Math.hypot(x + 0.36, y - 1.54) < 0.27 + w) return CHOKLAD;
  if (ax > 0.5 && y > 1.1) return m > 0.5 ? CHOKLAD : m > 0.4 ? MELLAN : BEIGE;
  return m > 0.6 ? CHOKLAD : m > 0.54 ? MELLAN : m < 0.34 ? LJUS : BEIGE;
}

export const echo: Karaktar = {
  id: 'echo',
  namn: 'Echo',
  formaga: 'skall',
  storlek: 'liten',
  kropp: { radie: 0.32, hojd: 0.8 },
  hopphojd: 1.25,
  farg: '#2f8fe0',
  ljusFarg: '#a9d6fb',
  form: 'vag',
  pals: { bas: '#d6cbbd', mork: '#4b2a1f', brun: '#c07f45', ljus: '#fffaf2', nos: '#8c4b45', oga: '#3a2a26' },
  ansikte: { oron: 'hangande', blas: 'smal', ogonflack: true, nosprick: false },
  figur: {
    skala: 0.53,
    kropp: [
      [[0, 0.64, 0.3], [0, 0.62, -0.32], 0.37, 0.38, 0.2],
      [[0, 0.8, 0.34], [0, 1.1, 0.48], 0.33, 0.32, 0.18],
      [[0.25, 0.46, -0.36], [0.25, 0.46, -0.36], 0.28, 0.28, 0.12],
    ],
    huvud: [
      [[0, 1.38, 0.55], [0, 1.38, 0.55], 0.47, 0.47, 0.14],
      [[0.23, 1.22, 0.6], [0.23, 1.22, 0.6], 0.28, 0.28, 0.14],
      [[0, 1.22, 0.9], [0, 1.19, 1.08], 0.2, 0.165, 0.12],
    ],
    nacke: [0, 1.08, 0.46],
    ora: [[[0.34, 1.7, 0.5], [0.55, 1.62, 0.53], 0.13, 0.12, 0.06], [[0.55, 1.62, 0.53], [0.6, 1.28, 0.64], 0.12, 0.075, 0.07]],
    framben: [[[0.23, 0.5, 0.32], [0.23, 0.16, 0.34], 0.17, 0.15, 0.1], [[0.23, 0.14, 0.43], [0.23, 0.14, 0.43], 0.17, 0.17, 0.08]],
    bakben: [[[0.26, 0.46, -0.36], [0.27, 0.16, -0.36], 0.18, 0.15, 0.1], [[0.27, 0.14, -0.28], [0.27, 0.14, -0.28], 0.17, 0.17, 0.08]],
    farg,
    svans: { plats: [0, 0.78, -0.6], skala: 0.6, farg: CHOKLAD, tipp: VIT },
    halsband: { r: 0.385, y: 0.95, z: 0.42, lutning: -0.42, bricka: [0, 0.8, 0.83] },
    nos: [0, 1.265, 1.215],
    ogon: { plats: [0.2, 1.43, 0.945], skala: 1.12 },
  },
  ton: 520,
};
