import { expect, test } from 'vitest';
import * as THREE from 'three';
import { packa } from '../src/spelskarm/packa';

/** Allt som ritas, hörn för hörn i den ordning som trianglarna tar dem. */
const ritat = (g: THREE.BufferGeometry) => {
  const n = g.index?.count ?? g.attributes.position.count;
  return Object.fromEntries(Object.entries(g.attributes).sort(([a], [b]) => a.localeCompare(b)).map(([namn, a]) => [namn, Array.from({ length: n }, (_, i) => Array.from({ length: a.itemSize }, (_, k) => a.getComponent(g.index ? g.index.getX(i) : i, k))).flat()]));
};
/** En figur med leder: två klot där det ena är löst i trianglar och det andra redan delar hörn. */
function figur() {
  const delar = [new THREE.SphereGeometry(1, 24, 16).toNonIndexed(), new THREE.SphereGeometry(0.5, 24, 16)], n = delar.map((g) => g.attributes.position.count), antal = n[0] + n[1];
  const g = new THREE.BufferGeometry(), led = new Uint16Array(antal * 4), vikt = new Uint8Array(antal * 4);
  for (let i = 0; i < antal; i++) (led[i * 4] = i < n[0] ? 3 : 7), (vikt[i * 4] = 255);
  for (const namn of ['position', 'normal']) g.setAttribute(namn, new THREE.BufferAttribute(Float32Array.from(delar.flatMap((d) => [...d.attributes[namn].array])), 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(led, 4)).setAttribute('skinWeight', new THREE.BufferAttribute(vikt, 4, true));
  g.setIndex([...Array.from({ length: n[0] }, (_, i) => i), ...Array.from(delar[1].index!.array, (i) => i + n[0])]);
  return g;
}

test('en figur med leder packas, och varje hörn ritas precis som förut', () => {
  const g = figur(), fore = ritat(g), n = g.attributes.position.count;
  const rot = new THREE.Group().add(new THREE.Mesh(g), new THREE.Mesh(g));
  packa(rot);
  expect(g.attributes.position.count).toBeLessThan(n * 0.5);
  expect(ritat(g)).toEqual(fore);
  expect([g.attributes.skinIndex.array.constructor, g.attributes.skinWeight.array.constructor, g.attributes.skinWeight.normalized]).toEqual([Uint16Array, Uint8Array, true]);
});

test('det som ändras under spelet får vara', () => {
  const g = figur(), n = g.attributes.position.count;
  (g.attributes.position as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
  packa(new THREE.Group().add(new THREE.Mesh(g)));
  expect(g.attributes.position.count).toBe(n);
});
