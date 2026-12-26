import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { data, godisfabriken } from '../varldar/godisfabriken';
import type { G, P3 } from './fabriksform';
import { golvbit, golvfarg, KAJKANT, lykta, pryl } from './fabrikshall';
import { kajform, kassen, kuggform, portform, porthalva } from './fabrikskaj';
import { kajlampor, lampsken } from './fabriksskymning';
import { fabriken } from './fabriksvik';
import { snofarg } from './fjallfarg';
import { driva, gran } from './fjallvaxt';
import { boll, farga, hud, ihop, kantad, pa, ring, ror, sak, slump } from './former';
import { mjuk } from './kameravag';
import { avsno } from './snovy';

/**
 * Platsen där scenen till Norrskensfjället börjar: kajen utanför Godisfabriken, precis som kapitel 5 lämnade den. Den byggs av kapitlets egna former på samma platser.
 * Kajens kant ligger i z = 0 och porten i z = 15. Linbanan går förbi till höger, där golvet är fritt. Dalen och fjället ligger åt z minus.
 */
/** Så långt åt höger på kajen ligger scenens mitt. */
const MITT = 7, P = Math.PI;
const hit = (x: number, z: number) => [x - MITT, z - KAJKANT] as const;
const { port, prylar } = data, SAK = godisfabriken.sak!;
/** Husses tygkasse. Den har hoppat av sin krok och står på marken. */
export const KASSE = { x: hit(SAK.x, SAK.z)[0], z: hit(SAK.x, SAK.z)[1], b: 0.66, d: 0.45, h: 1.75 } as const;
/** Det som är i vägen på kajen, i scenens mått: stolpen till kroken, lyktorna och det som står längs kanten. */
export const HINDER = [
  { namn: 'kroken', plats: hit(...port.krok), r: 0.26 },
  ...prylar.filter((q) => q.z < port.z).map((q) => ({ namn: q.sort, plats: hit(q.x, q.z), r: q.r })),
];

/** Kajen, porten som står öppen och golvet in mot fabriken, i kapitlets mått. `alltid` är golvet och det som står längst ut till höger, där gondolen kommer. */
function kajen(): Record<'alltid' | 'inat', THREE.Object3D[]> {
  const { x, z, b, kedja: [kx, kz] } = port, Z = z + 0.28, golv = godisfabriken.block.filter((q) => q.typ === 'mark' && q.z < z + 40).map((q) => golvbit(q, () => false));
  const yta = new THREE.Mesh(ihop(golv.map((q) => q.yta)), golvfarg);
  yta.receiveShadow = true;
  // Porten har rullat isär, och ringen i kedjan hänger och väntar.
  const A = [kx + 0.5, 2.5, kz + 0.28], lankar = (a: P3, m: P3, c: P3, n: number): G[] => { const k = new THREE.CatmullRomCurve3([a, m, c].map((q) => new THREE.Vector3(...q))); return [ror([a, m, c], 0.045, '#e0a02c', 14, 6), ...Array.from({ length: n }, (_, i) => pa(boll(0.08, '#ffd879', 6), ...(k.getPointAt(i / (n - 1)).toArray() as P3)))]; };
  const delar: G[] = [
    ...portform(port), ...kajform(data, SAK), pa(kuggform(), kx, 2.62, kz + 0.1, [0, 0, 0.6]), pa(ring(0.27, 0.085, '#ffb02e'), kx + 0.5, 1.12, kz + 0.42),
    ...[-1, 1].map((s) => pa(porthalva(b, s as 1 | -1), x + s * (b + 0.02), 0, Z)),
    ...lankar([A[0], A[1], A[2]], [A[0], 1.9, A[2] + 0.1], [A[0], 1.4, kz + 0.42], 9), ...lankar([kx + 0.1, 3.2, kz - 0.05], [kx - 0.5, 3.02, kz - 0.3], [x - b - 0.14, 3.28, Z + 0.2], 7),
    ...prylar.filter((q) => q.z < z + 30).flatMap((q) => { const d = q.sort === 'lykta' ? { stort: lykta(Math.sign(q.x)), smatt: [] } : pryl(q.sort, q.r, q.h, q.nr ?? 0); return [...d.stort, ...d.smatt].map((g) => g.rotateY(q.vrid ?? 0).translate(q.x, q.y, q.z)); }),
  ];
  const ute = (g: G) => { const { min, max } = (g.computeBoundingBox(), g.boundingBox!); return min.x + max.x > 12 && max.z < z - 4; };
  const { form, vrid } = kassen();
  form.position.set(SAK.x, -0.12, SAK.z);
  form.rotation.y = vrid;
  return { alltid: [yta, sak(hela([...golv.flatMap((q) => q.stort), ...delar.filter(ute)]), 0.05)], inat: [sak(hela(delar.filter((g) => !ute(g))), 0.05), form] };
}
/** Spritsen på muren har tunnare linjer än resten, och då måste alla delar ha sin linje klar innan de slås ihop. */
const hela = (delar: G[]) => ihop(delar.map((g) => kantad(g)));
const platt = (g: G) => { const u = g.index ? g.toNonIndexed() : g; u.deleteAttribute('uv'); return u; };
/** Dalen nedanför: en snöig sluttning med granar, som försvinner i diset. */
function dalen(): THREE.Object3D[] {
  const y = (x: number, z: number) => { const l = -z; return -1.25 - mjuk(l, 1, 12) * 1.2 - l * 0.28 + (brus(x * 0.09, 2, z * 0.09) - 0.5) * 5.4 * mjuk(l, 2, 16) + (brus(x * 0.35, 6, z * 0.35) - 0.5) * 0.9 + Math.max(0, Math.abs(x + 2) - 11) * 0.22 + mjuk(l, 34, 90) * 13; };
  const rader: [number, number, number][][] = [], X: number[] = [];
  for (let x = 0, s = 0.8; x < 90; x += s, s *= 1.07) X.push(x);
  const alla = [...X.slice(1).reverse().map((x) => -x), ...X];
  for (let z = -95, s = 4; z < 1.4; z += s, s = Math.max(0.7, s * 0.955)) rader.push(alla.map((x) => [x, y(x, z), z]));
  const mark = new THREE.Mesh(farga(hud(rader, false, false), '#eef5ff'), snofarg);
  mark.receiveShadow = true;
  const g: G[] = [], sma: G[] = [];
  for (let i = 0; i < 46; i++) {
    const s = i % 2 ? 1 : -1, z = -5 - slump(i, 1) * 44, x = s * (7.5 + slump(i, 2) * 26 - z * 0.12) - 1;
    if (x > 0 && x < 9 - z * 0.2) continue;
    g.push(...gran(3 + slump(i, 3) * 3, i + 3, 3, true).map((q) => pa(platt(q), x, y(x, z) - 0.15, z, [0, slump(i, 4) * 6, 0])));
  }
  for (let i = 0; i < 16; i++) { const x = -13 + i * 1.75 + slump(i, 5); sma.push(pa(driva(1.3 + slump(i, 6), 0.7 + slump(i, 7) * 0.5, 1, i + 20), x, y(x, -0.7) - 0.1, -0.7 - slump(i, 8) * 0.8)); }
  return [mark, avsno(ihop(g), 0.05), avsno(ihop(sma.map(platt)), 0.04)];
}

/** Hela platsen: `inat` är det som syns när man ser mot fabriken, och `utat` dalen på andra sidan kanten. */
export class Lastport {
  readonly g = new THREE.Group();
  readonly inat = new THREE.Group();
  readonly utat = new THREE.Group();
  constructor() {
    const kaj = new THREE.Group(), inne = new THREE.Group(), { alltid, inat } = kajen(), hus = fabriken(), skenet = lampsken(kajlampor(data).map(([x, y, z, r]) => [x - MITT, y, z - KAJKANT, r]), { value: 1 });
    for (const [g, d] of [[kaj, alltid], [inne, inat]] as const) g.position.set(-MITT, 0, -KAJKANT), g.add(...d);
    // Fabriken på andra sidan porten, med baksidan hit.
    hus.position.set(-MITT, -0.6, -4);
    hus.rotation.y = P;
    this.inat.add(inne, hus);
    this.utat.add(...dalen());
    this.g.add(kaj, this.inat, this.utat, skenet);
  }
}
