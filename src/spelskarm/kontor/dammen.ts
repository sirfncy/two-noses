import * as THREE from 'three';
import { DAMM, MOBLER } from '../../varldar/kontoret';
import { boll, brada, cyl, farga, ihop, lada, pa, piller, ror, sak, skummaterial, slump, storblad, svarv, vattenmaterial, utanSkugga } from '../former';
import { manga } from '../gardsdjur';
import { nara, type Del, type Scen } from './del';
import { kloss, K, P, stall, vaxt, type G } from './form';
import { medTitthal, skarm } from './snitt';
import { teckning, teckningsmaterial } from './teckningar';

/** Trädgårdens minne: en damm inne på kontoret, med blommor i krukor som öppnas i hundarnas färger. På vattnet guppar båtar som barnet har vikt. */
const { sin, cos } = Math, YTA = -0.42;

/** En platt form av vikt papper, med lite tjocklek så att den får en kontur. */
const vik = (punkter: [number, number][], f: string, t = 0.045): G => farga(new THREE.ExtrudeGeometry(new THREE.Shape(punkter.map(([x, y]) => new THREE.Vector2(x, y))), { depth: t, bevelEnabled: false }).translate(0, 0, -t / 2), f);
/** En pappersbåt, vikt av ett ark: två sidor som möts i spetsarna och den spetsiga toppen i mitten. */
export const bat = (f: string): G => ihop([
  ...[1, -1].map((s) => pa(vik([[-1.12, 0.62], [-0.66, 0], [0.66, 0], [1.12, 0.62], [0.42, 0.42], [0, 0.4], [-0.42, 0.42]], f), 0, 0, s * 0.17, [s * 0.36, 0, 0])),
  pa(vik([[-0.6, 0.3], [0.6, 0.3], [0, 1.18]], f, 0.09), 0, 0, 0), pa(lada(1.24, 0.06, 0.3, f, 0.02), 0, 0.05, 0),
]);
/** Teckningen i större format, med tejp i hörnen. Den hänger på plats i sin grupp. */
export function hangd(vilken: Parameters<typeof teckning>[0], b: number, krull = 0.1, skymmer = false): THREE.Group {
  const g = new THREE.Group(), m = new THREE.Mesh(teckning(vilken, b, krull), skymmer ? medTitthal(teckningsmaterial()) : teckningsmaterial());
  g.add(m, sak(ihop([[-1, 0.5], [1, -0.4]].map(([s, v]) => pa(brada(b * 0.2, b * 0.075, 0.02, '#ffe9a0'), s * b * 0.45, -b * 0.04, 0.03, [0, 0, v]))), 0));
  return utanSkugga(g);
}

export function dammen({ vy, pensel }: Scen): Del {
  const m = (DAMM.z0 + DAMM.z1) / 2, d = DAMM.z0 - DAMM.z1, yta = new THREE.Group();
  const vatten = new THREE.Mesh(new THREE.PlaneGeometry(31, d + 1, 1, 1).rotateX(-P / 2), vattenmaterial('kontorsdamm'));
  yta.add(vatten);
  // Skummet längs kanterna, i en ojämn rad.
  const skum: G[] = [];
  for (const s of [1, -1]) for (let i = 0; i < 42; i++) skum.push(pa(cyl(1, 1, 0.02, '#eafafd', 12), (i - 20.5) * 0.74, 0.012, s * (d / 2 - 0.36 - slump(i, s) * 0.16), [0, slump(i, 2) * 3, 0], [0.42 + slump(i, 3) * 0.22, 1, 0.16 + slump(i, 4) * 0.12]));
  const skumm = new THREE.Mesh(ihop(skum), skummaterial('kontorsskum'));
  yta.add(skumm);
  yta.position.set(0, YTA, m);
  vy.rot.add(yta);
  vy.bitar.push({ g: yta, z: m, d });
  // Kanten: runda stenar i olika bredd, i två färger.
  for (const [z, fro] of [[DAMM.z0 + 0.42, 1], [DAMM.z1 - 0.42, 2]] as const) {
    const delar: G[] = [];
    for (let x = -14.6, i = 0; x < 14.6; i++) { const b = 1.1 + slump(i, fro) * 1.1; delar.push(pa(kloss(b - 0.06, 0.34 + slump(i, fro + 2) * 0.05, 1 + slump(i, fro + 4) * 0.2, i % 3 ? '#e9e2d4' : '#c9d6e0', 0.15), x + b / 2, 0.0, z)); x += b; }
    pensel.stort(z, ...delar);
  }
  // Krukorna står i vattnet. Blomman ovanpå ritas som i Trädgården.
  const krukor = ['#e0703c', K.vit, K.bla];
  vy.v.bana.blommor.forEach((b, i) => {
    const f = krukor[i % 3], f2 = [K.vit, K.gul, K.vit][i % 3];
    pensel.stort(b.z, stall(svarv([[0.62, -0.9], [0.78, -0.2], [0.86, 0.1], [0.98, 0.12], [1.02, 0.2], [1.02, 0.44], [0.96, 0.5], [0.84, 0.5], [0.82, 0.38], [0, 0.38]], (x, y) => (y > 0.36 && x < 0.83 ? '#6b4a34' : y > -0.12 && y < 0.06 ? f2 : f), 34), b.x, YTA, b.z));
  });
  // Näckrosblad och vass i hörnen, där ingen simmar.
  const blad: G[] = [];
  for (let i = 0; i < 15; i++) {
    const s = i % 2 ? 1 : -1, x = s * (4.2 + slump(i, 1) * 8.8), z = m + (slump(i, 2) - 0.5) * (d - 2.4), r = 0.5 + slump(i, 3) * 0.42, a = slump(i, 4) * 6;
    blad.push(pa(farga(new THREE.CylinderGeometry(r, r * 0.94, 0.05, 20, 1, false, 0.3, P * 2 - 0.6), ['#5fae58', '#7cc266', '#4d9a72'][i % 3]), x, YTA + 0.03, z, [0, a, 0]));
    if (i % 4 === 0) blad.push(...Array.from({ length: 7 }, (_, j) => pa(boll(0.2, j ? '#ffc4d6' : '#ffe07a', 9), x + (j ? sin(j * 1.05) * 0.2 : 0), YTA + 0.16, z + (j ? cos(j * 1.05) * 0.2 : 0), [j ? cos(j * 1.05) * 0.5 : 0, 0, j ? -sin(j * 1.05) * 0.5 : 0], [0.6, 1, 0.6])));
  }
  pensel.stort(m, ...blad);
  for (const [x, z] of [[-12.6, DAMM.z0 - 1.3], [12.4, DAMM.z0 - 1.1], [-12.9, DAMM.z1 + 1.4], [13, DAMM.z1 + 1.2]] as const) pensel.vaxt(z, { stort: Array.from({ length: 9 }, (_, i) => pa(ihop([pa(ror([[0, 0, 0], [0.04, 1, 0.05], [0.12, 1.9 + (i % 3) * 0.3, 0.12]], 0.05, '#5f9f55', 6, 5), 0, 0, 0), ...(i % 2 ? [pa(piller(0.13, 0.42, '#8a5a36'), 0.12, 2 + (i % 3) * 0.3, 0.12)] : [])]), x + (slump(i, z) - 0.5) * 1.9, YTA, z + (slump(i, x) - 0.5) * 1, [0, i, 0])), smatt: Array.from({ length: 6 }, (_, i) => pa(storblad(1.7, 0.4, '#6fae5c', [5, 5]), x + (slump(i, 7) - 0.5) * 1.8, YTA, z + (slump(i, 8) - 0.5), [0.2, i * 1.1, 0])) });
  // Stora växter runt dammen. De och tavlan har titthål, för de kan stå mellan kameran och en hund.
  const hoga: G[] = [];
  for (const n of ['vaxt7', 'vaxt8', 'vaxt9', 'vaxt10'] as const) { const q = MOBLER[n]; hoga.push(stall(vaxt(q.b / 2, 2.6 + slump(q.x, 3) * 1.3, 12, [K.vit, '#ff9f8a', K.bla, '#ffcf52'][Math.floor(slump(q.z, 5) * 4)], undefined, q.x), q.x, 0, q.z)); }
  // Tavlan på hjul, med barnets första teckning.
  const T = MOBLER.tavla, bred = T.b - 0.3;
  hoga.push(
    pa(lada(bred, 3.7, 0.2, K.vit, 0.1), T.x, 3.05, T.z), ...[-1, 1].flatMap((s) => [pa(lada(0.22, 4.5, 0.3, K.metall, 0.08), T.x + s * bred / 2, 2.75, T.z), pa(lada(0.24, 0.18, 1.7, K.metall, 0.07), T.x + s * bred / 2, 0.42, T.z), ...[-0.7, 0.7].map((c) => pa(cyl(0.2, 0.2, 0.16, K.mork, 14), T.x + s * bred / 2, 0.2, T.z + c, [0, 0, P / 2]))]),
    ...[1.16, 4.94].map((y) => pa(lada(bred, 0.2, 0.3, K.metall, 0.07), T.x, y, T.z)), pa(lada(bred * 0.7, 0.1, 0.42, K.metall, 0.04), T.x, 1.24, T.z + 0.26),
    ...[K.rod, K.bla, K.gron].map((f, i) => pa(piller(0.09, 0.5, f), T.x - 0.9 + i * 0.75, 1.38, T.z + 0.3, [0, 0, P / 2])),
  );
  const bild = hangd('tradgard', 3.2, 0.05, true);
  bild.position.set(T.x - 0.35, 4.75, T.z + 0.14);
  bild.rotation.z = -0.03;
  vy.rot.add(bild);
  vy.bitar.push({ g: bild, z: T.z });
  // Barnets egna krumelurer bredvid, direkt på tavlan.
  hoga.push(pa(ror([[1.55, 2.1, 0], [1.95, 2.5, 0], [2.3, 2.1, 0], [1.95, 1.8, 0], [1.6, 2.1, 0]], 0.035, K.rod, 24, 5), T.x, 0.1, T.z + 0.12), pa(ror([[1.55, 3.3, 0], [1.72, 3.7, 0], [1.9, 3.3, 0], [2.1, 3.75, 0], [2.3, 3.3, 0]], 0.035, K.bla, 24, 5), T.x, 0, T.z + 0.12), pa(ror([[1.5, 4.5, 0], [1.7, 4.62, 0], [1.9, 4.4, 0], [2.1, 4.62, 0], [2.3, 4.45, 0]], 0.035, K.gron, 24, 5), T.x, 0, T.z + 0.12));
  skarm(vy, -97, 25, hoga);

  // Båtarna guppar och driver undan när någon hoppar förbi.
  const B = [[-6.2, m + 3, 1.25, 0.5], [5.4, m - 1.8, 1.4, -0.7], [-8.6, m - 3, 1.1, 2.2], [8.2, m + 3.4, 1.05, 1.4]] as const, batar = manga(vy, bat('#ffffff'), B.length, 0.035, [K.vit, K.lapp, '#ffb3c8', '#a9d8ee']), g = new THREE.Group(), o = new THREE.Object3D();
  batar.m.frustumCulled = batar.k.frustumCulled = false;
  g.add(batar.m, batar.k);
  vy.rot.add(g);
  vy.bitar.push({ g, z: m, d });
  const lage = B.map(([x, z, , v]) => ({ x, z, vx: 0, vz: 0, v }));
  return { rita(_b, t, dt) {
    if (!nara(vy, DAMM.z0, DAMM.z1)) return;
    lage.forEach((q, i) => {
      for (const h of vy.v.hundar) { const dx = q.x - h.x, dz = q.z - h.z, a = Math.hypot(dx, dz) || 1; if (a < 3.4) (q.vx += (dx / a) * dt * 3), (q.vz += (dz / a) * dt * 3); }
      q.vx += ((B[i][0] - q.x) * 0.25 - q.vx * 0.9) * dt;
      q.vz += ((B[i][1] - q.z) * 0.25 - q.vz * 0.9) * dt;
      q.x += q.vx * dt;
      q.z = Math.max(DAMM.z1 + 1.2, Math.min(DAMM.z0 - 1.2, q.z + q.vz * dt));
      q.v += (0.1 * sin(t * 0.3 + i * 2) + q.vx * 0.3) * dt;
      o.position.set(q.x, YTA - 0.06 + sin(t * 1.7 + i * 1.9) * 0.05, q.z);
      o.rotation.set(sin(t * 1.3 + i) * 0.07, q.v, sin(t * 1.6 + i * 2.2) * 0.09);
      o.scale.setScalar(B[i][2]);
      o.updateMatrix();
      batar.m.setMatrixAt(i, o.matrix);
    });
    batar.m.instanceMatrix.needsUpdate = true;
  } };
}
