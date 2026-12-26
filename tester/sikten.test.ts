import * as THREE from 'three';
import { expect, test } from 'vitest';
import { BO } from '../src/regler/bana';
import { storbygget } from '../src/varldar/storbygget';
import { tradgarden } from '../src/varldar/tradgarden';
import { spelare, stall } from './spela';

// Ljudet lyssnar på fönstret, och ringarna under hundarna målas på en duk. Inget av det finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
globalThis.document ??= { addEventListener: () => {}, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) } as unknown as Document;

/** Spelets kamera när hundarna är vid den här platsen. */
const kamera = (x: number, z: number) => ({ x: x * 0.85, y: 8.5, z: z + 12.5 });

test.each([['Trädgården', tradgarden], ['Traktoråkern', storbygget]] as const)('%s: den som står bakom något högt syns genom ett titthål, och annars är allt helt', async (_, bana) => {
  const { Sikten } = await import('../src/spelskarm/sikten'), { malat, sak } = await import('../src/spelskarm/former'), { skapa, vidSkal } = spelare(bana);
  const v = await skapa(vidSkal(0)), rot = new THREE.Group(), form = sak(new THREE.BoxGeometry()), ben = sak(new THREE.BoxGeometry());
  ben.traverse((o) => (o.userData.hel = true));
  rot.add(form, ben);
  const s = new Sikten(v, rot, []), [kropp, linje] = form.children as THREE.Mesh[], vanlig = linje.material;
  s.bygg();
  const rita = (x: number, z: number, film = false) => { for (let n = 0; n < 30; n++) s.rita(1 / 60, kamera(x, z), film); };
  const [sten, ute] = [0, 1].map((i) => bana.block.filter((b) => b.typ === 'hylla' && b.b < 4 && b.topp > (i ? 0 : 2))[0]), hal = bana.block.find((b) => b.typ === 'hal' && b.d < 1 && b.topp < 3)!;
  const platser: [x: number, z: number, skyms: boolean][] = [[sten.x, sten.z - sten.d / 2 - 0.6, true], [hal.x, hal.z - 2 * BO.r - 0.7, true], [0, ute.z, false], [sten.x, ute.z + ute.d / 2 + 0.8, false]];
  for (const i of [0, 1] as const) for (const [x, z, skyms] of platser) {
    stall(v, i, x, z);
    stall(v, i ? 0 : 1, 0, z + 1);
    expect(s.skymd(i, kamera(x, z), 3), `${i} vid ${x}, ${z}`).toBe(skyms);
    rita(x, z);
    expect(kropp.material === malat).toBe(!skyms);
    expect(linje.material === vanlig).toBe(!skyms);
    // Benen syns alltid, och i en scen är allt helt.
    expect((ben.children[0] as THREE.Mesh).material).toBe(malat);
    rita(x, z, true);
    expect(kropp.material).toBe(malat);
  }
});

test('Traktoråkern: den som har hoppat av bakom traktorn syns genom ett titthål', async () => {
  const { Sikten } = await import('../src/spelskarm/sikten'), { skapa, vidSkal } = spelare(storbygget), v = await skapa(vidSkal(0)), s = new Sikten(v, new THREE.Group(), []);
  // Så står traktorn när de just har hoppat av, och Kåda är på väg till sin halva av jordhögen.
  const q = v.maskiner[0], kam = { x: 3.9, y: 8.8, z: -38.6 };
  [q.x, q.z, q.vinkel] = [9.5, -49.4, 1.99];
  stall(v, 1, 8.1, -52);
  expect(s.skymd(1, kam, 3)).toBe(true);
  stall(v, 1, 3.4, -51);
  expect(s.skymd(1, kam, 1)).toBe(false);
});
