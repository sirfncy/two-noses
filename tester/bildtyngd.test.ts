import * as THREE from 'three';
import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { HUNDAR } from '../src/karaktarer';
import { lostaFore, type Bana } from '../src/regler/bana';
import { storbygget } from '../src/varldar/storbygget';
import { tradgarden } from '../src/varldar/tradgarden';
import { spelare, stall } from './spela';

// Ljudet lyssnar på fönstret, och ringarna under hundarna målas på en duk. Inget av det finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
globalThis.document ??= { addEventListener: () => {}, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) } as unknown as Document;

/** Räknar ritanrop och trianglar som grafikkortet får, både i bilden och i skuggorna. */
function tyngd(scen: THREE.Scene, kam: THREE.Camera, sol: THREE.Camera) {
  const kon = (k: THREE.Camera) => new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse)), bild = kon(kam), ljus = kon(sol);
  let anrop = 0, trianglar = 0;
  scen.traverseVisible((o) => {
    const m = o as THREE.InstancedMesh;
    if (!m.isMesh) return;
    const { index, attributes, drawRange } = m.geometry, n = (Math.max(0, Math.min((index ?? attributes.position).count, drawRange.start + drawRange.count) - drawRange.start) / 3) * (m.isInstancedMesh ? m.count : 1);
    if (!n) return;
    for (const med of [!m.frustumCulled || bild.intersectsObject(m), m.castShadow && (!m.frustumCulled || ljus.intersectsObject(m))]) if (med) anrop++, (trianglar += n);
  });
  return { anrop, trianglar };
}

/** Tyngsta bilden när hundarna står `isar` meter ifrån varandra på varje plats i `zs`, med det som står i `losta` gjort. */
async function mat(bana: Bana, skal: number, losta: string[], zs: number[], isar: number) {
  const [{ Varldsvy }, { figur }, { dimma }] = await Promise.all([import('../src/spelskarm/varldsvy'), import('../src/spelskarm/hund'), import('../src/spelskarm/former')]), { skapa, vidSkal } = spelare(bana);
  const v = await skapa(vidSkal(skal, losta)), scen = new THREE.Scene(), vy = new Varldsvy(scen, v), hundar = HUNDAR.map((k) => figur(k, true).g);
  scen.add(...hundar);
  // Samma kamera, dimma och sol som i `vy.ts`.
  const kam = (vy.kamera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 400)), sol = new THREE.OrthographicCamera(-26, 26, 24, -24, 1, 80), D = INST.dimma, a = 12.5 + (isar - 6) * 0.75, for_ = { nara: dimma.nara.value, langt: dimma.langt.value };
  dimma.langt.value = D.langt + (a - 12.5) * 0.9;
  let t = 0, mest = { anrop: 0, z: 0 }, tyngst = { trianglar: 0, z: 0 };
  for (const z of zs) {
    [-1, 1].forEach((s, i) => (stall(v, i as 0 | 1, s * 2, z + (s * isar) / 2), hundar[i].position.set(s * 2, 0, z + (s * isar) / 2)));
    kam.position.set(0, a * 0.68, z + a);
    kam.lookAt(0, 0.9, z - 3.2);
    kam.updateMatrixWorld();
    sol.position.set(-14, 34, z + 12);
    sol.lookAt(0, 0, z - 8);
    sol.updateMatrixWorld();
    const ner = Math.asin(-kam.getWorldDirection(new THREE.Vector3()).y) + (24 * Math.PI) / 180, nara = (kam.position.y - 7) / Math.tan(ner);
    for (let n = 0; n < 40; n++) vy.rita((t += 1 / 30), 1 / 30, 1, z, 0, dimma.langt.value - a, z + a + 10, z + a, z + a - nara + 3);
    scen.updateMatrixWorld(true);
    const q = tyngd(scen, kam, sol);
    if (q.anrop > mest.anrop) mest = { anrop: q.anrop, z };
    if (q.trianglar > tyngst.trianglar) tyngst = { trianglar: Math.round(q.trianglar), z };
  }
  Object.assign(dimma.nara, { value: for_.nara });
  Object.assign(dimma.langt, { value: for_.langt });
  return { mest, tyngst };
}

// Gränsen är 200 ritanrop och 800 000 trianglar. Plask, rök, ringar och skall kommer till medan man spelar och behöver resten.
test.each([['Trädgården', tradgarden], ['Traktoråkern', storbygget]] as const)('%s: bilden är lagom tung även när hundarna är så långt ifrån varandra som de får', async (_, bana) => {
  const skal = bana.skalar.length - 1, zs: number[] = [];
  for (let z = -4; z > bana.zMin + 20; z -= 4) zs.push(z);
  const { mest, tyngst } = await mat(bana, skal, lostaFore(bana, skal), zs, INST.isarMax - 1);
  expect(mest.anrop, JSON.stringify(mest)).toBeLessThanOrEqual(162);
  expect(tyngst.trianglar, JSON.stringify(tyngst)).toBeLessThanOrEqual(700000);
});
test('Traktoråkern: vid blommorna i diket finns det plats för plask, bubblor och skall i bilden', async () => {
  const { mest } = await mat(storbygget, 2, lostaFore(storbygget, 3).filter((id) => id !== 'pumpblommorna'), [-224, -226, -228, -230, -232, -234], 12);
  expect(mest.anrop, JSON.stringify(mest)).toBeLessThanOrEqual(168);
});
