import { expect, test } from 'vitest';
import * as THREE from 'three';
import { HUNDAR } from '../src/karaktarer';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
// Ringen under hunden målas på en duk, som inte heller finns.
globalThis.document ??= { addEventListener: () => {}, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) } as unknown as Document;
const { Hund } = await import('../src/spelskarm/hund');
const { balte } = await import('../src/spelskarm/repvy');

test('det ett kapitel sätter på hundarna tas av när kapitlet är slut', () => {
  const scen = new THREE.Scene(), delar = (h: InstanceType<typeof Hund>) => { let n = 0; h.f.g.traverse(() => n++); return n; };
  for (const [i, k] of HUNDAR.entries()) {
    const h = new Hund(scen, k, i), fore = delar(h), { m } = balte(h), mossa = new THREE.Group();
    h.f.huvud.add(mossa);
    h.hallning = { ligger: 1 };
    expect(delar(h)).toBeGreaterThan(fore);
    h.klaAv();
    expect(delar(h)).toBe(fore);
    expect([m.parent, mossa.parent, h.hallning]).toEqual([null, null, {}]);
  }
});
