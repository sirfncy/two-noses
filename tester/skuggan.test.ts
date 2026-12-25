import * as THREE from 'three';
import { expect, test } from 'vitest';
import { stadigSkugga } from '../src/spelskarm/skuggan';

test('skuggorna ligger stilla på marken medan solen följer med hundarna', () => {
  const sol = new THREE.DirectionalLight(), punkt = new THREE.Vector3(1.3, 0, -20.7), lagen: [number, number][] = [];
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 24, bottom: -24, near: 1, far: 80 });
  sol.shadow.camera.updateProjectionMatrix();
  for (let n = 0; n < 200; n++) {
    // Hundarna springer framåt och lite åt sidan, och ibland uppför något.
    const x = Math.sin(n * 0.05) * 3, y = Math.max(0, Math.sin(n * 0.03)) * 1.7, z = -12 - n * 0.071;
    sol.position.set(x - 14, y + 34, z + 12);
    sol.target.position.set(x, y, z - 8);
    const fore = sol.position.clone();
    stadigSkugga(sol);
    expect(sol.position.distanceTo(fore), 'flyttar sig aldrig mer än en ruta').toBeLessThan(0.04);
    sol.updateMatrixWorld();
    sol.target.updateMatrixWorld();
    sol.shadow.updateMatrices(sol);
    // Var i sin ruta en fast punkt på marken hamnar.
    const p = punkt.clone().applyMatrix4(sol.shadow.camera.matrixWorldInverse).applyMatrix4(sol.shadow.camera.projectionMatrix);
    lagen.push([p.x, p.y].map((q) => { const r = (q * 0.5 + 0.5) * 2048; return r - Math.floor(r); }) as [number, number]);
  }
  const spridd = (k: 0 | 1) => Math.max(...lagen.map((l) => { const d = Math.abs(l[k] - lagen[0][k]); return Math.min(d, 1 - d); }));
  expect(spridd(0)).toBeLessThan(0.02);
  expect(spridd(1)).toBeLessThan(0.02);
});
