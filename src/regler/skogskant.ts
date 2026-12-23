import { tal } from './hogar';

/** Skogskanten i slutet av Traktoråkern: vägen in och träden. Bilden ritar dem, och reglerna ger de som går att nå en kropp från samma lista. */
/** Grusvägens mitt längs banan. Den går fram till vattentanken och börjar igen på andra sidan diket. Däremellan är det bara åker. */
const VAG: [z: number, x: number][] = [
  [45, 0], [8, 0], [3, -0.7], [-1, -2.4], [-5, -5.2], [-9, -8.2], [-12, -9.4], [-54, -3], [-66, -3],
  [-78, -1], [-90, 1.5], [-104, 0], [-120, 0], [-131, 1.8], [-144, 0], [-157, 2.6], [-166, 4.5], [-179, 4.5], [-190, 0.6], [-205, 0], [-216, -1.4], [-228, 0], [-246, 0], [-274, 0], [-368, 0], [-390, 0], [-399, -0.8], [-407, -4.2], [-416, -7.2], [-440, -10], [-470, -12],
];
/** Vägens mitt och hur mycket den lutar åt sidan, x per meter z. */
export function vagen(z: number): [mitt: number, lut: number] {
  const n = Math.max(0, Math.min(VAG.length - 2, VAG.findIndex(([q]) => q <= z) - 1)), lut = (i: number) => { const a = VAG[Math.max(0, i - 1)], b = VAG[Math.min(VAG.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
  const [z0, x0] = VAG[n], [z1, x1] = VAG[n + 1], h = z1 - z0, t = Math.max(0, Math.min(1, (z - z0) / h)), m0 = lut(n) * h, m1 = lut(n + 1) * h;
  return [(2 * t ** 3 - 3 * t * t + 1) * x0 + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * x1 + (t ** 3 - t * t) * m1, ((6 * t * t - 6 * t) * x0 + (3 * t * t - 4 * t + 1) * m0 + (6 * t - 6 * t * t) * x1 + (3 * t * t - 2 * t) * m1) / h];
}
export interface Stam { n: number; s: -1 | 1; rad: 0 | 1; x: number; z: number; h: number; r: number }
/** Träden blir tätare bortåt, och mitt i gapar en öppning där vägen går in. `gang` är hur bred den är, var den grova boken står som pumpan smäller in i, och det som ska stå i solen. Vägen svänger förbi den. */
export function stammarna(z0: number, z1: number, H: number, gang?: { halv: number; stopp: number; sol: [x: number, z: number] }): Stam[] {
  const slut = gang ? gang.stopp - 15 : z1 - 22, ut: Stam[] = [];
  for (let z = z0, n = 0; z > slut; z -= 3.7, n++) for (const s of [-1, 1] as const) for (const rad of [0, 1] as const) {
    const bakom = z < z1 - 3, r = 0.62 + tal(n, s + 2 + rad) * 0.42, h = 11 + tal(n, 5 + rad) * 4, pz = z - rad * 1.7;
    // Framför den stora boken är det en glänta, där pumpans halvor får plats. Bortom den smalnar gången av längs vägen, så att det blir mörkt mellan träden.
    const fri = !gang ? 3.4 : pz < gang.stopp - 2.5 ? 2.9 : pz < gang.stopp + 12 ? gang.halv + 5.4 : gang.halv + r * 1.9, x = (gang && bakom ? vagen(pz)[0] : 0) + s * (bakom ? fri + tal(n, s + rad) * 2.6 + rad * 5.4 : H + 1.4 + tal(n, s) * 1.8 + rad * 5.2);
    // Solen kommer snett framifrån från vänster. Lövverket som skulle skugga fyndet får inte växa där.
    if (gang && (Math.hypot(x + s - (gang.sol[0] - 5), pz - (gang.sol[1] + 4.4)) < 8 || Math.hypot(x, pz - gang.stopp) < 3.2)) continue;
    ut.push({ n, s, rad, x, z: pz, h, r });
  }
  return ut;
}
/** Träden vid skogskanten runt det som hundarna ska hitta där, med plats för den delade pumpan. */
export const kantstammar = (sak: { x: number; z: number }, rull: { vila: [number, number]; r: number } | undefined, bredd: number) =>
  stammarna(sak.z + 17, sak.z, bredd / 2, rull && { halv: rull.r, stopp: rull.vila[1] - rull.r - 1.3, sol: [sak.x, sak.z] });
