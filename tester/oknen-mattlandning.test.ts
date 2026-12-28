import { expect, test } from 'vitest';
import { visad } from './vyn';
import * as THREE from 'three';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { iOknen } from '../src/regler/oknen';
import { oken } from '../src/varldar/oknen';
import { spelare } from './spela';

/** När mattan har landat hoppar hundarna av, och då glider den undan på en gång. Annars ligger den mellan kameran och den som springer till skålen. */
test('mattan skymmer inte hundarna när den har landat', async () => {
  const { skapa, vidSkal } = spelare(oken), alla = lostaFore(oken, oken.skalar.length - 1), v = await skapa(vidSkal(4, alla.slice(0, alla.indexOf('mattan')))), k = [new Kompis(true), new Kompis(true)], w = await visad(v), M = iOknen(v).matta;
  for (let n = 0; n < 100 * 60 && !M.framme; n++) w.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(M.framme).toBe(true);
  let matta!: THREE.Mesh;
  w.scen.traverse((q) => { if ((q as THREE.Mesh).geometry?.attributes.duk) matta = q as THREE.Mesh; });
  const strale = new THREE.Raycaster(), p = new THREE.Vector3(), dold = [0, 0];
  for (let n = 0; n < 5 * 60; n++) {
    w.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    if (n % 3) continue;
    w.scen.updateMatrixWorld(), w.kam.updateMatrixWorld();
    matta.geometry.computeBoundingSphere();
    w.hundar.forEach((h, i) => {
      h.f.g.localToWorld(p.set(0, v.typer[i].kropp.hojd * 0.35, 0)).sub(w.kam.position);
      strale.far = p.length() - 0.3;
      strale.set(w.kam.position, p.normalize());
      if (strale.intersectObject(matta, false).length) dold[i] += 3 * INST.steg;
    });
  }
  expect(Math.max(...dold)).toBeLessThan(0.1);
});
