import { expect, test } from 'vitest';
import * as THREE from 'three';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { Mellanlagen } from '../src/spelskarm/mellanlagen';
import { manen } from '../src/varldar/manen';
import { spelare } from './spela';
import { visad } from './vyn';

/**
 * Reglerna tar 60 steg i sekunden och en snabb skärm visar 120 bilder. Det som bilden ritar rakt av ur reglerna står då still i varannan bild och ser ut att skaka.
 * Här spelar datorns hundar genom hela kapitlet, varje steg visas i två bilder, och inget som syns får röra sig bara i varannan.
 */
const { skapa, vidSkal } = spelare(manen), HALV = INST.steg / 2;
interface Forr { p: THREE.Vector3; q: THREE.Vector3; bild: number; langt: number; rad: number }

test.each([0, 1, 2, 3, 4])('från skål %i rör sig allt som syns i varje bild på en snabb skärm', async (skal) => {
  const v = await skapa(vidSkal(skal, lostaFore(manen, skal))), { vy, scen, kam } = await visad(v), k = [new Kompis(true), new Kompis(true)], mellan = new Mellanlagen();
  const syn = new THREE.Frustum(), m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Vector3(), klot = new THREE.Sphere(), forr = new Map<string, Forr>(), fel = new Map<string, string>();
  let bild = 0, t = 0;
  const mat = (namn: string, g: THREE.BufferGeometry, lage: THREE.Matrix4, sista: boolean) => {
    if (!g.boundingSphere) g.computeBoundingSphere();
    const { center: c, radius: r } = g.boundingSphere!;
    p.copy(c).applyMatrix4(lage);
    q.set(c.x + r * 0.7, c.y + r * 0.5, c.z + r * 0.5).applyMatrix4(lage);
    (klot.center.copy(p), klot.radius = Math.max(0.2, q.distanceTo(p)));
    const f = forr.get(namn);
    if (!f || f.bild !== bild - 1) return void forr.set(namn, { p: p.clone(), q: q.clone(), bild, langt: -1, rad: 0 });
    const langt = Math.max(p.distanceTo(f.p), q.distanceTo(f.q));
    if (sista && f.langt >= 0 && syn.intersectsSphere(klot) && p.distanceTo(kam.position) < 60) {
      const mest = Math.max(langt, f.langt), minst = Math.min(langt, f.langt);
      f.rad = mest > 0.012 && mest < 1.2 && minst < mest * 0.12 ? f.rad + 1 : Math.max(0, f.rad - 1);
      if (f.rad >= 5) fel.set(namn, `${v.moment()?.id} ${t.toFixed(1)} s vid ${p.toArray().map((x) => x.toFixed(1))}`);
    }
    f.p.copy(p), f.q.copy(q), (f.bild = bild), (f.langt = langt);
  };
  const kolla = (sista: boolean) => {
    bild++;
    kam.updateMatrixWorld();
    syn.setFromProjectionMatrix(m.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse));
    scen.traverseVisible((o) => {
      if (o instanceof THREE.InstancedMesh) {
        if (o.count < 90) for (let n = 0; n < o.count; n++) o.getMatrixAt(n, m), mat(`${o.uuid} ${n}`, o.geometry, m.premultiply(o.matrixWorld), sista);
      } else if (o instanceof THREE.Mesh) mat(o.uuid, o.geometry, o.matrixWorld, sista);
    });
  };
  for (let n = 0; n < 45 / INST.steg && !v.klar; n++) {
    const fore = v.hundar.map((h) => ({ ...h })), fas = n % 60;
    mellan.minns(v);
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    t += INST.steg;
    // Tjugo steg i taget räcker, och däremellan går det fortare.
    if (fas > 26) continue;
    for (const andel of [0.5, 1]) {
      mellan.rita(v, andel, () => vy.rita(v, fore, andel, t - (1 - andel) * INST.steg, HALV));
      if (fas > 6) kolla(andel === 1);
    }
  }
  expect([...fel.values()]).toEqual([]);
}, 400_000);
