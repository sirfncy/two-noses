import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { INST } from '../src/installningar';
import { FALL, falla, lutar, lutning, PLAN, type Fall, type Hylla } from '../src/spelskarm/kontor/bokfall';

/** Pärmarna och böckerna på väg ner från hyllorna i kontorets trappa. Ingen får fara rakt igenom planet som den stod på eller igenom en annan bok. */
type Lada = { c: THREE.Vector3; h: number[]; axlar: THREE.Vector3[] };
const [m, p, q, s1] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
const lada = (matris: THREE.Matrix4, [b, h, d]: readonly number[], mitt: number): Lada => {
  matris.decompose(p, q, s1);
  return { c: new THREE.Vector3(0, mitt, 0).applyMatrix4(matris), h: [b / 2, h / 2, d / 2], axlar: [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(([x, y, z]) => new THREE.Vector3(x, y, z).applyQuaternion(q)) };
};
/** Hur djupt två lådor går in i varandra. Under noll är det luft emellan. */
function djup(a: Lada, b: Lada) {
  const mellan = b.c.clone().sub(a.c), linjer = [...a.axlar, ...b.axlar], bred = (l: Lada, n: THREE.Vector3) => l.axlar.reduce((s, x, i) => s + Math.abs(x.dot(n)) * l.h[i], 0);
  for (const x of a.axlar) for (const y of b.axlar) { const n = x.clone().cross(y); if (n.length() > 0.02) linjer.push(n.normalize()); }
  return Math.min(...linjer.map((n) => bred(a, n) + bred(b, n) - Math.abs(mellan.dot(n))));
}
const [p0, q0] = [new THREE.Vector3(), new THREE.Quaternion()];

describe.each([1, 0.65])('böckerna som far ner i trappan, bandet draget %f', (hur) => {
  const varst: Record<string, number> = {}, minns = (namn: string, v: number) => (varst[namn] = Math.max(varst[namn] ?? -9, v));
  for (const hylla of ['V', 'B', 'O'] as Hylla[]) {
    const bocker = FALL.filter((f) => f.hylla === hylla), start = new Map<Fall, number>();
    let drag = hur, lutad = hur;
    for (let s = 0; s < 1.6; s += INST.steg) {
      lutad = Math.max(0, lutad - INST.steg / 0.9);
      drag += (lutad - drag) * Math.min(1, INST.steg * 18);
      const v = lutar[hylla](s, drag, true), planet = lada(m.copy(lutning(hylla, hylla === 'B' ? 0 : v)).multiply(new THREE.Matrix4().makeTranslation(...PLAN[hylla].p)), PLAN[hylla].matt, -PLAN[hylla].matt[1] / 2);
      const nu = bocker.map((f) => {
        if (s <= f.t0 && hylla !== 'B') start.set(f, v);
        falla(f, s, start.get(f) ?? 0, m, p0, q0);
        return lada(m, f.matt, f.matt[1] / 2);
      });
      nu.forEach((a, i) => {
        minns(`${bocker[i].nr} i hyllan`, djup(a, planet));
        for (let k = 0; k < i; k++) minns(`${bocker[i].nr} i ${bocker[k].nr}`, djup(a, nu[k]));
      });
    }
  }
  it('går aldrig igenom hyllan eller varandra', () => {
    expect(Object.fromEntries(Object.entries(varst).filter(([, v]) => v > 0.06))).toEqual({});
  });
});

it('varje bok landar precis på sitt trappsteg', () => {
  for (const f of FALL) {
    falla(f, f.t1, 0, m, p0, q0);
    m.decompose(p0, q0, s1);
    expect(p0.distanceTo(f.till.p), `${f.nr}`).toBeLessThan(1e-6);
    expect(q0.angleTo(f.till.q), `${f.nr}`).toBeLessThan(1e-3);
  }
});
