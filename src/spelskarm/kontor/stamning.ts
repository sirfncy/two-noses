import * as THREE from 'three';
import { HISS } from '../../regler/kontor/hissen';
import { BORDET } from '../../regler/kontor/lampor';
import { kontoret } from '../../regler/kontoret';
import type { Varld } from '../../regler/varld';
import { dimma, ladan, lyktor } from '../former';
import type { Bilden } from '../kapitelvy';
import type { Varldsvy } from '../varldsvy';
import { dagen } from './rum';

/** Ljuset genom kapitlet: morgon på trottoaren, mitt på dagen i landskapet, eftermiddagsguld i ljusgården och skymning i den sista korridoren. Allt glider med hundarna, så att inget byts tvärt. */
interface Stund { z: number; dis: string; upp: string; ner: string; luft: number; solf: string; sol: number; kvall: number; /** Solfläckarna på golvet. */ flack: number }
const STUNDER: Stund[] = [
  { z: -78, dis: '#cfdfec', upp: '#f4f8ff', ner: '#b3b9c6', luft: 1.45, solf: '#fff0d2', sol: 2.15, kvall: 0, flack: 1 },
  { z: -114, dis: '#cfdfec', upp: '#f4f8ff', ner: '#b3b9c6', luft: 1.45, solf: '#fff0d2', sol: 2.15, kvall: 0, flack: 1 },
  { z: -125, dis: '#8f9dc4', upp: '#dfe4ff', ner: '#8f8fb4', luft: 1.3, solf: '#ffeccc', sol: 1.7, kvall: 0.05, flack: 1 },
  { z: -134, dis: '#a9b8d8', upp: '#e4e8ff', ner: '#9a9abc', luft: 1.35, solf: '#ffeccc', sol: 1.8, kvall: 0.05, flack: 1 },
  { z: -145, dis: '#d3e3ef', upp: '#f4f8ff', ner: '#b3b9c6', luft: 1.45, solf: '#fff0d2', sol: 2.15, kvall: 0.1, flack: 1 },
  { z: -186, dis: '#dbe6ee', upp: '#f6f6fa', ner: '#b9b7c2', luft: 1.42, solf: '#ffe9c2', sol: 2.15, kvall: 0.2, flack: 1 },
  { z: -200, dis: '#f1dcc4', upp: '#fff0dc', ner: '#c4a9a4', luft: 1.35, solf: '#ffd193', sol: 2.3, kvall: 0.45, flack: 1.35 },
  { z: -229, dis: '#eec7a8', upp: '#ffe6cf', ner: '#b797a4', luft: 1.3, solf: '#ffc27c', sol: 2.3, kvall: 0.62, flack: 1.5 },
  { z: -240, dis: '#c79aa8', upp: '#e6cfe0', ner: '#8a7396', luft: 1.2, solf: '#ffb380', sol: 1.5, kvall: 0.9, flack: 0.6 },
  { z: -252, dis: '#8a7fae', upp: '#cdc6f0', ner: '#6d5f8a', luft: 1.12, solf: '#ffcf9a', sol: 1.05, kvall: 1, flack: 0 },
  { z: -266, dis: '#5f5688', upp: '#c2b9ea', ner: '#5d5080', luft: 1.05, solf: '#ffcf9a', sol: 0.95, kvall: 1, flack: 0 },
  { z: -278, dis: '#1d1834', upp: '#aaa3da', ner: '#433a68', luft: 0.98, solf: '#ffcf9a', sol: 0.85, kvall: 1, flack: 0 },
];
const [c0, c1] = [new THREE.Color(), new THREE.Color()];
let nu = -1e9;
/** Var i kapitlet ljuset är. Andra delar kan läsa det, till exempel hissen som har sin egen kväll. */
export const stund = { z: 0 };

let snoar = 0;
export function ljuset(vy: Varldsvy, bild: Bilden, dt: number) {
  const H = vy.v.hundar, mitt = (H[0].z + H[1].z) / 2;
  // Efter en teleport, som när man börjar vid en vattenskål, gäller det nya ljuset direkt.
  nu = Math.abs(nu - mitt) > 16 ? mitt : nu + (mitt - nu) * Math.min(1, dt * 3);
  stund.z = nu;
  let i = 0;
  while (i < STUNDER.length - 2 && nu < STUNDER[i + 1].z) i++;
  const [a, b] = [STUNDER[i], STUNDER[i + 1]], f = Math.max(0, Math.min(1, (a.z - nu) / (a.z - b.z))), m = (q: 'luft' | 'sol' | 'kvall' | 'flack') => a[q] + (b[q] - a[q]) * f, farg = (q: 'dis' | 'upp' | 'ner' | 'solf') => c0.set(a[q]).lerp(c1.set(b[q]), f);
  bild.luft.color.copy(farg('upp'));
  bild.luft.groundColor.copy(farg('ner'));
  bild.luft.intensity = m('luft');
  bild.sol.color.copy(farg('solf'));
  bild.sol.intensity = m('sol');
  const dis = farg('dis'), fog = bild.scen.fog as THREE.Fog;
  // Snöstormen: diset blir vitt och kommer nära. När fläkten stängs av lättar det, och ljusgården syns.
  const F = kontoret(vy.v).flakt, snar = F.fart * Math.max(0, Math.min(1, (-166 - nu) / 7)) * Math.max(0, Math.min(1, (nu + 197) / 4));
  snoar += (snar - snoar) * Math.min(1, dt * 1.6);
  if (snoar > 0.01) {
    dis.lerp(c1.set('#f1f5fb'), snoar * 0.85);
    fog.near = dimma.nara.value -= snoar * 7;
    fog.far = dimma.langt.value -= snoar * 15;
  }
  dimma.farg.value.copy(dis);
  fog.color.copy(dis);
  (bild.scen.background as THREE.Color).copy(dis);
  dagen.kvall.value = m('kvall');
  dagen.sol.value = m('flack');
  // Mörkret under skrivbordet.
  if (nu > -190) (ladan.value.set(0, BORDET.z0 + 0.6, 99, 0.7)), (lyktor.slut.value = BORDET.z1 - 0.2);
  else ladan.value.w = 0;
  lyktor.mjuk.value = 1;
}

/** Kameran: låg och nära golvet när de går in under skrivbordet, som annars skulle skymma dem. */
type Lage = [z: number, hojd: number, titt: number, bort: number, mer?: number];
const BORD: Lage[] = [[-101, 0.68, 0, 0], [-109, 0.62, 0.7, 0], [-118, 0.5, 1.9, 0], [-124, 0.44, 1.6, 0], [-137, 0.44, 0.9, 0], [-145, 0.66, 0.2, 0], [-150, 0.68, 0, 0]];
/** Den sista korridoren: tätt bakom dem när de tittar in i mörkret, och sedan längre bort och högre upp för varje trappsteg. */
const KORRIDOR: Lage[] = [[-262, 0.68, 0, 0, 0], [-273.5, 0.66, 0.2, 0, 8], [-278, 0.5, 1, -2.2, 26], [-282, 0.37, 1.25, -3.2, 38], [-284, 0.38, 1.3, -2.8, 38], [-291, 0.55, 1.2, -0.2, 26], [-298, 0.62, 1.1, 1.5, 16], [-305, 0.62, 1.5, 3.4, 12], [-313, 0.58, 2, 4.4, 10], [-321, 0.5, 2.7, 4.8, 8], [-326, 0.48, 2.8, 4.8, 8]];
/** Läget där hundarna är nu, mellan två rader. Null: som vanligt. */
function laget(v: Varld) {
  const z = (v.hundar[0].z + v.hundar[1].z) / 2, K = z < KORRIDOR[0][0] ? KORRIDOR : BORD;
  if (K === BORD && (z > K[0][0] || z < K[K.length - 1][0])) return null;
  let i = 0;
  while (i < K.length - 2 && z < K[i + 1][0]) i++;
  const [a, b] = [K[i], K[i + 1]], f = Math.max(0, Math.min(1, (a[0] - z) / (a[0] - b[0])));
  return (n: 1 | 2 | 3 | 4) => (a[n] ?? 0) + ((b[n] ?? 0) - (a[n] ?? 0)) * f;
}
export function kameran(v: Varld) {
  const { hiss: H, final: F } = kontoret(v);
  // I hissen: lågt bakom hundarna, med blicken ut genom glaset. När våningen kommer ner går den tillbaka.
  if (H.aker) return H.tid < 19.6 ? { x: Math.sin(H.tid * 0.24) * 0.9, y: 0, z: HISS.z, hojd: 0.27, titt: 1.2, bort: -1.5 } : { x: 0, y: 0, z: HISS.z };
  const m = laget(v);
  // Medan böckerna ska ner från den höga hyllan tittar den uppåt och lite åt höger.
  const upp = F.vagn.inne && F.bocker < 0;
  return m && { hojd: m(1) - (upp ? 0.05 : 0), titt: m(2) + (upp ? 1.5 : 0), bort: m(3), ...(upp ? { x: 1.6 } : {}) };
}
/** I den sista korridoren syns det längre bort, så att dörren finns där redan från början. */
export const sikten = (v: Varld) => (kontoret(v).hiss.aker ? 0 : laget(v)?.(4) ?? 0);
