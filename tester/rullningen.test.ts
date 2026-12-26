import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { INST } from '../src/installningar';
import { HUNDAR } from '../src/karaktarer';
import type { HundLage } from '../src/regler/varld';
import { Hund } from '../src/spelskarm/hund';

/** En duk som tar emot allt och inte ritar något. */
const duk: unknown = new Proxy(() => {}, { get: (_, n) => (n === Symbol.toPrimitive ? () => 0 : duk), apply: () => duk, set: () => true });
vi.stubGlobal('document', { createElement: () => ({ style: {}, getContext: () => duk }) });

test.each(HUNDAR.map((k, n) => [k.namn, k, n] as const))('%s rullar sig på marken, aldrig under den', (_, k, n) => {
  const scen = new THREE.Scene(), h = new Hund(scen, k, n), l = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, vinkel: 0, paMarken: true, bubbla: 0, ombord: '', antalRull: 0, antalFormaga: 0, antalGrav: 0, antalBett: 0, snurr: 0 } as unknown as HundLage;
  const p = new THREE.Vector3(), lagst = { kropp: 9, huvud: 9, svans: 9 };
  for (let i = 0; i < 60; i++) h.rita(l, l, 1, i / 60, 1 / 60, 0);
  l.antalRull = 1;
  for (let i = 0; i <= INST.handling.rullTid * 60; i++) {
    h.rita(l, l, 1, 1 + i / 60, 1 / 60, 0);
    scen.updateMatrixWorld(true);
    for (const del of ['kropp', 'huvud', 'svans'] as const) {
      const m = h.f[del].children[0] as THREE.Mesh, punkter = m.geometry.attributes.position;
      for (let q = 0; q < punkter.count; q += 3) lagst[del] = Math.min(lagst[del], p.fromBufferAttribute(punkter as THREE.BufferAttribute, q).applyMatrix4(m.matrixWorld).y);
    }
  }
  // Den får trycka ner sig lite, men huvudet ska synas hela tiden.
  expect(lagst.kropp, 'kroppen').toBeGreaterThan(-0.08);
  expect(lagst.huvud, 'huvudet').toBeGreaterThan(-0.15);
  expect(lagst.svans, 'svansen').toBeGreaterThan(-0.2);
});
