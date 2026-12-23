import * as THREE from 'three';
import { TON } from '../fabriksform';
import { fabriken, KAJ, SKORSTEN } from '../fabriksvik';
import { Gondol } from '../linbana';
import { Ubatsform } from '../ubat';
import type { P3 } from '../kameravag';
import type { G } from './form';
import { glesare, iEnForm, valda } from './vaskan';

/**
 * Sakerna ur de andra kapitlen precis som de ser ut där, men i en enda form med färre hörn, så att de går att ställa långt bort.
 * `ruta` är hur grov formen får bli, i sakens egna mått.
 */

/** Tar bort det som inte är målat, som glas, ljus och lampor, och svarar med det. Varje del ligger kvar på sin plats i saken. */
function utanGlas(rot: THREE.Object3D): THREE.Mesh[] {
  const glas: THREE.Mesh[] = [];
  rot.updateMatrixWorld(true);
  rot.traverse((m) => { if (m instanceof THREE.Mesh && ((m.material as THREE.Material).transparent || m.material instanceof THREE.MeshBasicMaterial)) glas.push(m); });
  for (const m of glas) { m.removeFromParent(); m.matrixWorld.decompose(m.position, m.quaternion, m.scale); }
  return glas;
}
/** Trianglarna i två högar. `hur` svarar 0 eller 1, och minus ett tar bort triangeln. */
function dela(g: G, hur: (i: number) => number): [G, G] {
  const hogar: [number[], number[]] = [[], []];
  for (let i = 0; i < g.attributes.position.count; i += 3) hogar[hur(i)]?.push(i, i + 1, i + 2);
  return hogar.map((h) => valda(g, h)) as [G, G];
}

/** Färre hörn, och bara det som alla målade former har. */
const enkel = (g: G, ruta: number): G => { const ut = glesare(g, ruta); ut.deleteAttribute('kontur'); return ut; };

/** Där röken kommer ut, räknat från det stora husets fot. */
export const PIPAN: P3 = [SKORSTEN[0], SKORSTEN[1] - KAJ.y, SKORSTEN[2] + 65.4];
/** Fabriken i full storlek. Den behövs två gånger när kapitlet byggs, och släpps så fort bygget är klart. */
let hela: [G, G] | null = null;
function helaFabriken(): [G, G] {
  if (hela) return hela;
  const hel = iEnForm(fabriken()), p = hel.attributes.position, f = hel.attributes.color, ljus = [TON.varmt, '#fff6d0'].map((q) => new THREE.Color(q));
  const lyser = (i: number) => ljus.some((q) => Math.abs(f.getX(i) - q.r) + Math.abs(f.getY(i) - q.g) + Math.abs(f.getZ(i) - q.b) < 0.004);
  hela = dela(hel, (i) => (Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) < KAJ.y + 0.05 ? -1 : lyser(i) ? 1 : 0)).map((g) => g.translate(0, -KAJ.y, 65.4)) as [G, G];
  hela[1].deleteAttribute('kontur');
  queueMicrotask(() => (hela = null));
  return hela;
}
/** Godisfabriken utan sin kaj, med mitten av det stora huset i origo. Fönstren ligger för sig, så att det kan lysa i dem. */
export function fabriksform(ruta: number): { fast: G; lyser: G } {
  const [fast, rutor] = helaFabriken();
  return { fast: enkel(fast, ruta), lyser: rutor.clone() as G };
}

/** Den gula ubåten med nosen åt +z, och kupolerna av glas för sig. */
export function ubatsform(ruta: number): { fast: G; glas: THREE.Mesh[] } {
  const rot = new THREE.Group(), u = new Ubatsform(rot, (q) => q);
  u.rita(0, 0, { fart: 0, lutning: 0, lampa: null, oppen: [0, 0] });
  // Ljuskäglan syns bara under vattnet.
  u.kagla.removeFromParent();
  const glas = utanGlas(rot);
  return { fast: enkel(iEnForm(rot), ruta), glas };
}

/** En gondol ur linbanan. Den hänger i origo. */
export function gondolform(ruta: number): G {
  const { g } = new Gondol();
  utanGlas(g);
  return enkel(iEnForm(g), ruta);
}
