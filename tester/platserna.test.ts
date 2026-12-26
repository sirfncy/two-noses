import * as THREE from 'three';
import { expect, test } from 'vitest';
import { KAPITEL } from '../src/varldar';
import { tradgarden } from '../src/varldar/tradgarden';
import { spelare } from './spela';
import { visad } from './vyn';

/**
 * Det som inte syns i bilden släcks, och det går efter platsen som saken sägs ha. Är den fel försvinner saken mitt framför hundarna.
 * Så sprang den lilla en gång i luften, på en stock som sades ligga vid starten.
 */
type Bit = { g: THREE.Object3D; z: number; d?: number; ring?: THREE.Object3D; klipp?: unknown };
const MARGINAL = 10, v3 = new THREE.Vector3();
/** Så långt utanför sin plats når formen, i meter, och var den börjar och slutar. Det som flyttas av skuggaren ligger runt noll och räknas inte. */
function utanfor(b: Bit) {
  let lo = Infinity, hi = -Infinity;
  b.g.traverse((o) => {
    const m = o as THREE.InstancedMesh, p = m.isMesh && !m.isInstancedMesh && !(m as unknown as THREE.SkinnedMesh).isSkinnedMesh ? (m.geometry.attributes.position as THREE.BufferAttribute) : null;
    // Former som räknas om medan man spelar väntar vid noll tills de används.
    if (p && p.usage !== THREE.DynamicDrawUsage) for (let i = 0; i < p.count; i++) { const z = v3.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).z; lo = Math.min(lo, z); hi = Math.max(hi, z); }
  });
  return [Math.max(Math.abs(lo), Math.abs(hi)) < 13 ? 0 : Math.max(0, b.z - (b.d ?? 0) / 2 - lo, hi - b.z - (b.d ?? 0) / 2), lo, hi];
}

test.each(KAPITEL.map((b) => [b.id, b] as const))('%s: allt som ritas är där det sägs vara', async (_id, bana) => {
  const v = await spelare(bana).skapa(), { vy, rita } = await visad(v), bitar = (vy.varld as unknown as { bitar: Bit[] }).bitar, fel: string[] = [];
  rita();
  for (const b of bitar) {
    b.g.updateMatrixWorld(true);
    const [ut, lo, hi] = b.klipp && !b.ring ? utanfor(b) : [0];
    if (ut > MARGINAL) fel.push(`sägs vara vid ${b.z.toFixed(0)} men är mellan ${hi.toFixed(0)} och ${lo.toFixed(0)}`);
  }
  expect(fel).toEqual([]);
});

test('det som har flyttat sig långt sedan det byggdes syns där det är', async () => {
  const v = await spelare(tradgarden).skapa(), { vy, rita } = await visad(v), varld = vy.varld as unknown as { bitar: Bit[]; rot: THREE.Object3D }, z = v.hundar[0].z - 5;
  const [bort, hit] = [new THREE.Group(), new THREE.Group()];
  hit.position.z = z - 300;
  for (const g of [bort, hit]) varld.rot.add(g), varld.bitar.push({ g, z: g === hit ? z - 300 : 300 });
  bort.position.z = 300;
  rita();
  expect([bort.visible, hit.visible]).toEqual([false, false]);
  bort.position.z = hit.position.z = z;
  rita();
  expect([bort.visible, hit.visible]).toEqual([true, true]);
});
