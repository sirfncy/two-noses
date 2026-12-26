import type * as T from 'three';
import { expect, test } from 'vitest';
import { visad } from './vyn';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { bokskogen } from '../src/varldar/bokskogen';
import { spelare } from './spela';

/** Det som inte syns någonstans i bilden ritas inte alls (`slackUtanfor` i `skogsljus.ts`). Här räknas det efter, så att inget som syns har försvunnit. */
const { skapa, vidSkal } = spelare(bokskogen);
test.each([0, 1, 2, 3, 4])('från skål %i släcks bara det som är utanför bilden', async (skal) => {
  const THREE = await import('three'), v = await skapa(vidSkal(skal, lostaFore(bokskogen, skal))), { scen, kam, rita } = await visad(v), k = [new Kompis(true), new Kompis(true)];
  const kon = new THREE.Frustum(), M = new THREE.Matrix4(), p = new THREE.Vector3(), klot = new THREE.Sphere(), fel = new Set<string>();
  let slackta = 0;
  for (let n = 0; n < 60 * 95 && !v.klar && v.skal <= skal; n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    v.handelser.length = 0;
    // Bilden ritas hela tiden, för mycket i den rör sig mjukt, men det räcker att räkna efter ibland.
    if (n % 3) continue;
    rita();
    if (n % 45) continue;
    scen.updateMatrixWorld();
    kon.setFromProjectionMatrix(M.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse));
    scen.traverseVisible((o) => {
      const q = o as T.InstancedMesh;
      if (!q.isMesh || q.layers.mask) return;
      slackta++;
      const { position } = q.geometry.attributes;
      let syns = false;
      if (q.isInstancedMesh) for (let i = 0; i < q.count && !syns; i++) q.getMatrixAt(i, M), (syns = kon.intersectsSphere(klot.copy(q.geometry.boundingSphere!).applyMatrix4(M.premultiply(q.matrixWorld))));
      // Ett rör som inte har lagts ut än ligger i världens mitt, och är ingenting.
      else for (let i = 0; i < position.count && !syns; i++) syns = p.fromBufferAttribute(position, i).lengthSq() > 0 && kon.containsPoint(p.applyMatrix4(q.matrixWorld));
      if (syns) fel.add(`${q.isInstancedMesh ? `${q.count} saker` : 'en form'} på ${position.count} hörn vid ${v.moment()?.id}, ${v.hundar.map((h) => h.z.toFixed(0)).join(' och ')}`);
    });
  }
  expect([...fel]).toEqual([]);
  expect(slackta).toBeGreaterThan(100);
}, 60000);
