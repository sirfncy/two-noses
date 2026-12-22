import { expect, test } from 'vitest';
import * as THREE from 'three';
import { HUNDAR } from '../src/karaktarer';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
const { Oppning } = await import('../src/spelskarm/oppning');

/** Alla hörn i en figur, i världens mått. */
function horn(g: THREE.Object3D, var_ = 3): THREE.Vector3[] {
  const ut: THREE.Vector3[] = [];
  g.updateWorldMatrix(true, true);
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.kontur) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += var_) ut.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
  });
  return ut;
}

test('husse, matte och barnet går ut genom dörren utan att skära i något', () => {
  const o = new Oppning(HUNDAR), fel: string[] = [];
  let minst = 9;
  const genom = { husse: false, matte: false, barn: false };
  for (let t = 0; t < 13 + Oppning.efter; t += 1 / 15) {
    o.steg(1 / 15, 1920, 1080);
    const h = horn(o.husse.g), m = horn(o.matte.g), b = horn(o.barn.g);
    if (!o.husse.g.visible) {
      expect(o.dorr.rotation.y).toBeCloseTo(0, 1);
      continue;
    }
    for (const [namn, lista] of [['husse', h], ['matte', m], ['barn', b]] as const) {
      for (const p of lista) {
        // Väggen och karmen: allt utanför öppningen, som är 2,4 bred och 4,57 hög.
        if (p.z > -4.2 && p.z < -3.7) {
          genom[namn] = true;
          minst = Math.min(minst, 1.2 - Math.abs(p.x), 4.57 - p.y);
        }
        const d = o.dorr.worldToLocal(p.clone());
        if (d.x > -0.05 && d.x < 2.45 && d.y < 4.6 && Math.abs(d.z) < 0.2) fel.push(`${namn} i dörren ${t.toFixed(2)}`);
      }
    }
    // Varandra och hundarna: inga hörn i samma lilla ruta.
    const ruta = (p: THREE.Vector3) => `${Math.round(p.x * 10)} ${Math.round(p.y * 10)} ${Math.round(p.z * 10)}`;
    const alla = { husse: h, matte: m, barnet: b, echo: horn(o.hundar[0].f.g), kada: horn(o.hundar[1].f.g) }, namn = Object.keys(alla) as (keyof typeof alla)[], rutor = namn.map((n) => new Set(alla[n].map(ruta)));
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 5; j++) if (alla[namn[j]].some((p) => rutor[i].has(ruta(p)))) fel.push(`${namn[i]} och ${namn[j]} i varandra ${t.toFixed(2)}`);
  }
  console.log('minsta avstånd till karmen', minst.toFixed(2));
  expect([...new Set(fel)]).toEqual([]);
  expect(genom).toEqual({ husse: true, matte: true, barn: true });
  expect(minst).toBeGreaterThan(0.05);
}, 60000);

test('hundarna springer ut genom luckan utan att skära i dörren', () => {
  const o = new Oppning(HUNDAR), fel = new Set<string>(), ute = [false, false];
  let vid = 0;
  for (let t = 0; t < Oppning.langd; t += 1 / 60) {
    o.steg(1 / 60, 1920, 1080);
    if (o.t < 16.3 + Oppning.efter) continue;
    o.lucka.updateWorldMatrix(true, true);
    vid = Math.max(vid, o.lucka.rotation.x);
    const [a, b] = o.hundar.map(({ f }) => (f.g.visible ? horn(f.g, 7) : []));
    [a, b].forEach((lista, i) => {
      for (const p of lista) {
        if (p.z < -4.2) ute[i] = true;
        const d = o.dorr.worldToLocal(p.clone()), l = o.lucka.worldToLocal(p.clone());
        // Hålet är 1,7 brett och 2 högt.
        if (Math.abs(d.z) < 0.09 && (Math.abs(d.x - 1.2) > 0.85 || d.y > 2)) fel.add(`hund ${i} i dörren ${o.t.toFixed(2)}`);
        if (Math.abs(l.x) < 0.81 && l.y > -1.94 && l.y < 0.02 && Math.abs(l.z) < 0.04) fel.add(`hund ${i} i luckan ${o.t.toFixed(2)}`);
      }
    });
    const ruta = (p: THREE.Vector3) => `${Math.round(p.x * 10)} ${Math.round(p.y * 10)} ${Math.round(p.z * 10)}`, upptaget = new Set(a.map(ruta));
    if (b.some((p) => upptaget.has(ruta(p)))) fel.add(`hundarna i varandra ${o.t.toFixed(2)}`);
  }
  console.log('luckan som mest', vid.toFixed(2), 'och sist', o.lucka.rotation.x.toFixed(2));
  expect([...fel]).toEqual([]);
  expect(ute).toEqual([true, true]);
}, 60000);

test('hundarna ligger på golvet, inte i det eller ovanför', () => {
  const o = new Oppning(HUNDAR);
  while (o.t < 14.6 + Oppning.efter) o.steg(1 / 60, 1920, 1080);
  for (const { f } of o.hundar) {
    const y = horn(f.g).map((p) => p.y), std = Math.min(...y);
    console.log('lägsta punkt', std.toFixed(2), 'högsta', Math.max(...y).toFixed(2));
    expect(std).toBeGreaterThan(-0.06);
    expect(std).toBeLessThan(0.06);
  }
});
