import * as THREE from 'three';
import { boll, ihop, kantad, pa, ror, sak, svarv } from './former';

/** Barnets solhatt: rosa, bredbrättad och mjuk, med ett ljust band och en rosett bak. Hundarna hittar den i Dinosauriedjungeln. */
type P3 = [number, number, number];
const { sin, cos, atan2, hypot, max, PI } = Math;
const ROSA = '#f7a3bd', LJUS = '#fcc9d8', MORK = '#e98aa9', BAND = '#fff3df', SKUGGA = '#efdcc0';
/** Kullens radie vid pannan, höjden, brättets kant och tygets tjocklek. */
const KULLE = 0.345, HOJD = 0.43, BRATTE = 0.67, TYG = 0.022;

/**
 * Den sitter så här i barnets huvud (`barn().huvud`): plats och vridning. Storleken är barnets, så inget behöver skalas,
 * och rosetten i håret får plats inne i kullen.
 */
export const PA_BARNET = { plats: [0, 0.545, -0.065] as P3, vrid: [-0.13, 0, 0] as P3 };

/** Brättet hänger mjukt i tre vågor, mest längst ut. */
const vag = (x: number, z: number) => { const f = max(0, (hypot(x, z) - KULLE) / (BRATTE - KULLE)), a = atan2(x, z); return f * f * (0.055 * sin(a * 3 + 0.5) + 0.02 * sin(a * 5 + 2)) - f * 0.055; };

/**
 * I barnets storlek: 1,34 bred och 0,43 hög. Origo är mitten av öppningen, där huvudet går in, och kullen står rakt upp (+y).
 * Framåt är +z och rosetten sitter bak. I de små hundarnas värld ligger den dubbelt så stor.
 */
export function solhatt(): THREE.Object3D {
  const ute: [number, number][] = [], inne: [number, number][] = [];
  // Kullen: raka mjuka sidor och en rund topp med en liten grop.
  for (let i = 0; i <= 14; i++) {
    const v = (i / 14) * (PI / 2), r = KULLE * cos(v) ** 0.55, y = HOJD * sin(v) ** 0.9 - 0.03 * max(0, 1 - r / 0.16);
    ute.push([max(0, r), y]);
    inne.push([max(0, r - TYG), max(0, y - TYG)]);
  }
  const bratte = (n: number, y: number, ut: boolean) => Array.from({ length: n }, (_, i): [number, number] => { const f = ut ? i / (n - 1) : 1 - i / (n - 1); return [KULLE - TYG * +ut + (BRATTE - KULLE + TYG * +ut) * f, y]; });
  // Inifrån toppen ner, ut under brättet, runt kanten och upp på utsidan.
  const profil: [number, number][] = [...inne.reverse(), ...bratte(8, -TYG / 2, true), [BRATTE + TYG * 0.6, 0], ...bratte(8, TYG / 2, false), ...ute];
  const g = svarv(profil, (x, y, z) => {
    const r = hypot(x, z);
    if (y < 0 || (r < KULLE - TYG / 2 && y < HOJD - TYG * 1.2 && r > 0.02 && hypot(r / (KULLE - TYG * 0.4), y / (HOJD - TYG * 0.4)) < 0.985)) return LJUS;
    // Stickningarna i tyget går runt brättet.
    if (r > KULLE + 0.02) return (r - KULLE) % 0.062 < 0.012 ? MORK : ROSA;
    return ROSA;
  }, 56), a = g.attributes.position, nr = g.attributes.normal, n = new THREE.Vector3();
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), z = a.getZ(i), h = 0.004;
    if (hypot(x, z) <= KULLE || a.getY(i) > 0.03) continue;
    // Ytan lutar med vågen, och då lutar också ljuset på den.
    n.set(nr.getX(i) - ((vag(x + h, z) - vag(x - h, z)) / (2 * h)) * nr.getY(i), nr.getY(i), nr.getZ(i) - ((vag(x, z + h) - vag(x, z - h)) / (2 * h)) * nr.getY(i)).normalize().toArray(nr.array as Float32Array, i * 3);
    a.setY(i, a.getY(i) + vag(x, z));
  }
  // Bandet ligger an mot kullen, med rosetten bak och två fria ändar på brättet.
  const band = svarv([[KULLE - 0.02, 0.02], [KULLE + 0.012, 0.022], [KULLE + 0.016, 0.06], [KULLE + 0.006, 0.1], [KULLE - 0.03, 0.102]], (_x, y) => (y < 0.034 || y > 0.09 ? SKUGGA : BAND), 48);
  const bak = -(KULLE + 0.03), rosett = [
    ...[-1, 1].flatMap((s) => [
      pa(boll(0.085, BAND, 14), s * 0.095, 0.075, bak - 0.01, [0, s * 0.35, s * 0.35], [1.25, 0.72, 0.42]), pa(boll(0.045, SKUGGA, 10), s * 0.115, 0.078, bak - 0.036, [0, s * 0.35, s * 0.35], [1.15, 0.6, 0.3]),
      ror([[s * 0.02, 0.06, bak - 0.01], [s * 0.07, 0.022, bak - 0.08], [s * 0.12, 0.0, bak - 0.18], [s * 0.14, -0.03, bak - 0.28]] as P3[], 0.03, BAND, 10, 8), pa(boll(0.031, BAND, 8), s * 0.14, -0.03, bak - 0.28),
    ]),
    pa(boll(0.042, BAND, 12), 0, 0.07, bak - 0.02, [0, 0, 0], [1, 1.1, 0.9]),
  ];
  return sak(ihop([kantad(g), kantad(band, 0.7), ...rosett.map((q) => kantad(q, 0.8))]), 0.017);
}
