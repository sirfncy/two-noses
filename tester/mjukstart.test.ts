import * as THREE from 'three';
import { expect, test } from 'vitest';
import { Mjukstart } from '../src/spelskarm/mjukstart';

test('kameran tar fart när målet byter plats, och kommer ändå fram utan att fara förbi', () => {
  for (const hz of [30, 60, 120]) {
    const m = new Mjukstart(), plats = new THREE.Vector3(), mal = new THREE.Vector3(0, 0, -8), dt = 1 / hz;
    let sist = 0, ryck = 0, langst = 0;
    for (let n = 0; n < 3 * hz; n++) {
      const fore = plats.z;
      m.steg(plats, mal, Math.min(1, dt * 4), dt);
      const fart = (fore - plats.z) / dt;
      ryck = Math.max(ryck, fart - sist);
      langst = Math.min(langst, plats.z);
      sist = fart;
    }
    expect(ryck, `${hz} bilder i sekunden: ökningen på en bild, m/s`).toBeLessThan(1.6);
    expect(plats.z).toBeCloseTo(-8, 1);
    expect(langst).toBeGreaterThan(-8.05);
  }
});
test('kameran hänger med den som springer som förut, och hamnar rätt direkt när en värld börjar', () => {
  const m = new Mjukstart(), plats = new THREE.Vector3(), van = new THREE.Vector3(), mal = new THREE.Vector3(), dt = 1 / 60;
  for (let n = 0; n < 240; n++) {
    mal.z -= 6 * dt;
    m.steg(plats, mal, dt * 4, dt);
    van.lerp(mal, dt * 4);
    expect(plats.distanceTo(van)).toBeLessThan(0.05);
  }
  expect(m.steg(plats, mal.set(5, 2, -90), 1, dt).toArray()).toEqual([5, 2, -90]);
});
test('hoppar målet mitt i farten bromsar kameran under flera bilder, aldrig på en enda', () => {
  const m = new Mjukstart(), plats = new THREE.Vector3(), mal = new THREE.Vector3(), dt = 1 / 60;
  let x = 0, z = 0, mest = 0;
  for (let n = 0; n < 400; n++) {
    // De springer snabbt och snett, som på jättepumpan. Sedan hoppar de av, och målet hamnar en bit bakom dem.
    if (n < 150) (mal.z -= 14 * dt), (mal.x -= 9 * dt);
    if (n === 150) mal.z += 3;
    const fore = plats.clone();
    m.steg(plats, mal, dt * 4, dt);
    const vx = (plats.x - fore.x) / dt, vz = (plats.z - fore.z) / dt;
    if (n > 60) mest = Math.max(mest, Math.hypot(vx - x, vz - z));
    (x = vx), (z = vz);
  }
  expect(mest, 'ändringen på en bild, m/s').toBeLessThan(3);
  expect(plats.distanceTo(mal)).toBeLessThan(0.1);
});
