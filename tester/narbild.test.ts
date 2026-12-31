import * as THREE from 'three';
import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { HELA, Narbild } from '../src/spelskarm/narbild';
import { marken } from '../src/spelskarm/undan';
import { KAPITEL } from '../src/varldar';

const B = 844, H = 390, dt = 1 / 60, HOJDER = [0.8, 1.2];
/** En kamera som i spelet, två hundar och den närmare bilden på en telefon. */
function telefon(mest: number = INST.telefonspel.nara) {
  const kam = new THREE.PerspectiveCamera(36, B / H, 0.1, 200), bild = new Narbild(), hundar = HOJDER.map((hojd) => ({ g: new THREE.Object3D(), hojd }));
  bild.mest = mest;
  let forr = 1, fort = 0;
  const steg = (a: [number, number], b: [number, number], hela = false) => {
    [a, b].forEach(([x, z], i) => (hundar[i].g.position.set(x, 0, z), hundar[i].g.updateMatrixWorld()));
    kam.position.set(((a[0] + b[0]) / 2) * 0.85, 9.5, (a[1] + b[1]) / 2 + 14);
    kam.lookAt((a[0] + b[0]) / 2, 0.9, (a[1] + b[1]) / 2 - 3.2);
    bild.visa(kam, B, H, 0);
    kam.updateMatrixWorld();
    // Var hundarnas mitt syns, från -1 till 1.
    const syns = hundar.map(({ g, hojd }) => g.position.clone().setY(hojd / 2).project(kam));
    bild.steg(kam, hundar, hela, dt);
    fort = Math.max(fort, Math.abs(bild.z - forr) / dt);
    forr = bild.z;
    return syns;
  };
  return { bild, steg, fart: () => fort, har: (s: number, a: [number, number], b: [number, number], hela = false) => { let syns = steg(a, b, hela); for (let t = 0; t < s; t += dt) syns = steg(a, b, hela); return syns; } };
}

test('står hundarna nära varandra går bilden närmare, och bara på en telefon', () => {
  const t = telefon(), d = telefon(1);
  t.har(5, [-1.5, 0], [1.5, 0]);
  d.har(5, [-1.5, 0], [1.5, 0]);
  expect(t.bild.z).toBeGreaterThan(INST.telefonspel.nara - 0.03);
  expect(d.bild.z).toBe(1);
});

test('springer de isär syns båda hela tiden, och bilden vidgas utan ryck', () => {
  const t = telefon();
  t.har(5, [-1, 0], [1, 0]);
  for (let x = 1; x < 9; x += 7 * dt) for (const p of t.steg([-x, 0], [x, 0])) expect(Math.max(Math.abs(p.x), Math.abs(p.y)), `hundarna ${x.toFixed(1)} m från mitten`).toBeLessThan(0.97);
  t.har(3, [-9, 0], [9, 0]);
  expect(t.bild.z).toBeLessThan(1.12);
  expect(t.fart()).toBeLessThan(1.6);
});

test('den går inte in och ut hela tiden när de springer fram och tillbaka', () => {
  const t = telefon();
  t.har(5, [-8, 0], [8, 0]);
  let vander = 0, at = 0, forr = t.bild.z;
  for (let s = 0; s < 12; s += dt) {
    const x = 5.5 + 2.5 * Math.cos((s * Math.PI * 2) / 1.6);
    t.steg([-x, 0], [x, 0]);
    const nu = Math.sign(Math.round((t.bild.z - forr) * 1e5));
    if (nu && nu !== at) vander++, (at = nu);
    forr = t.bild.z;
  }
  expect(vander).toBeLessThan(4);
});

test('en knapp i bildens kant får plats', () => {
  const t = telefon();
  t.har(5, [-1, 0], [1, 0]);
  const halv = Math.tan((18 * Math.PI) / 180);
  for (let i = 0; i < 180; i++) (marken.length = 0), marken.push([0, halv * 0.86, halv * 0.08]), t.steg([-1, 0], [1, 0]);
  const { bild } = t, y = (0.94 - (bild as unknown as { y: number }).y) * bild.z;
  marken.length = 0;
  expect(y).toBeLessThan(1);
});

test('när hela bilden behövs går den mjukt tillbaka', () => {
  const t = telefon();
  t.har(5, [-1, 0], [1, 0]);
  t.har(3, [-1, 0], [1, 0], true);
  expect(t.bild.z).toBeLessThan(1.02);
  expect(t.fart()).toBeLessThan(1);
});

test('momenten som visar hela bilden finns i sina kapitel', () => {
  for (const [id, moment] of Object.entries(HELA)) {
    const bana = KAPITEL.find((b) => b.id === id)!;
    for (const m of moment) expect(bana.moment.some((q) => q.id === m), `${id}: ${m}`).toBe(true);
  }
});
