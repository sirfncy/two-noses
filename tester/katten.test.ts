import { expect, test } from 'vitest';
import * as THREE from 'three';
import type { Varldsvy } from '../src/spelskarm/varldsvy';

globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
globalThis.document ??= { addEventListener: () => {}, createElement: () => ({ getContext: () => null }) } as unknown as Document;
const { katten } = await import('../src/spelskarm/katten');

test('katten som blir skrämd syns aldrig till på toppen igen när den har dykt ner bakom', () => {
  const hund = (x: number, z: number) => ({ x, y: 0, z, antalFormaga: 0, ombord: '' }), hundar = [hund(0, -14), hund(1, -13)], rot = new THREE.Group(), uppdatera: ((t: number, dt: number) => void)[] = [];
  katten({ v: { hundar, med: () => 0, rull: { rullar: false } }, rot, uppdatera } as unknown as Varldsvy);
  const g = rot.children[0], dt = 1 / 60;
  let fore: THREE.Vector3 | null = null, langst = 0, dolda = 0;
  for (let n = 0; n < 60 * 14; n++) {
    if (n === 60) hundar[0].antalFormaga++;
    if (n > 60 && n < 200) Object.assign(hundar[0], { x: -5, z: -20 });
    if (n === 200) Object.assign(hundar[0], { x: 4, z: -12 });
    uppdatera.forEach((f) => f(n * dt, dt));
    if (g.visible && fore) langst = Math.max(langst, g.position.distanceTo(fore));
    if (!g.visible) dolda++;
    fore = g.visible ? g.position.clone() : null;
  }
  expect(dolda, 'bilder som den är borta').toBeGreaterThan(30);
  expect(langst, 'längsta hoppet mellan två bilder').toBeLessThan(0.4);
});
