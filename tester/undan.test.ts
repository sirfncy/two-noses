import { expect, test } from 'vitest';
import * as THREE from 'three';
import { lostaFore } from '../src/regler/bana';
import { INST } from '../src/installningar';
import { HUNDAR } from '../src/karaktarer';
import { Kompis } from '../src/regler/kompis';
import { gaUndan, synsNu } from '../src/spelskarm/undan';
import { kontoret } from '../src/varldar/kontoret';
import { spelare } from './spela';
import { visad } from './vyn';

/** Knappar och pilar ritas framför allt annat, så de får aldrig ligga på en hund. Provet är ett lågt och brett fönster, som på en telefon, för där är det trängst. */
const DT = 1 / 60;
function rum() {
  const kam = new THREE.PerspectiveCamera(36, 844 / 390, 0.1, 200);
  kam.position.set(0, 10, 13);
  kam.lookAt(0, 0.9, -3);
  const hundar = HUNDAR.map((h) => ({ g: new THREE.Group(), hojd: h.kropp.hojd })), g = new THREE.Group(), del = new THREE.Object3D(), undan = new THREE.Vector2();
  g.add(del);
  const m = { g, r: 0.86, rakt: false, undan };
  /** Var märket och hundarna är i bilden: x, y och radien, som andel av halva höjden. */
  const plats = (p: THREE.Vector3, r: number) => { const q = p.clone().applyMatrix4(kam.matrixWorldInverse), t = Math.tan((kam.fov * Math.PI) / 360) * -q.z; return { x: q.x / t, y: q.y / t, r: r / t }; };
  return {
    kam, hundar, g, m,
    bild() {
      del.position.set(0, 0, 0);
      synsNu(m);
      gaUndan(kam, hundar, DT);
      kam.updateMatrixWorld();
      g.updateMatrixWorld(true);
      return { marke: plats(del.getWorldPosition(new THREE.Vector3()), m.r), kroppar: hundar.map(({ g: h, hojd }) => plats(h.position.clone().setY(h.position.y + hojd * 0.5), hojd * 0.45)) };
    },
  };
}
test('ett märke lägger sig utanför hunden men kvar i bilden, och går tillbaka när hunden har gått', () => {
  for (let x = -1.2; x <= 1.2; x += 0.3) for (let y = 0; y <= 2.4; y += 0.4) for (const z of [-6, 0, 3]) for (const rakt of [false, true]) {
    const r = rum();
    Object.assign(r.m, { rakt });
    r.hundar[1].g.position.set(0, 0, z), r.hundar[0].g.position.set(1.3, 0, z + 0.4);
    r.g.position.set(x, y, z);
    let b = r.bild();
    for (let n = 0; n < 90; n++) b = r.bild();
    for (const k of b.kroppar) expect(Math.hypot(b.marke.x - k.x, b.marke.y - k.y)).toBeGreaterThan(b.marke.r + k.r - 0.01);
    expect(b.marke.y + b.marke.r).toBeLessThan(1);
    for (const h of r.hundar) h.g.position.x += 9;
    for (let n = 0; n < 90; n++) r.bild();
    // Så ligger det utan hundar. Det är rakt på sin plats, utom när det sticker ut utanför kanten.
    const utan = rum();
    for (const h of utan.hundar) h.g.position.set(60, 0, 0);
    utan.g.position.set(x, y, z);
    for (let n = 0; n < 90; n++) utan.bild();
    expect(r.m.undan.distanceTo(utan.m.undan)).toBeLessThan(0.01);
  }
});
test('ett märke vid bildens kant glider in så att det syns helt, och ett som är långt utanför är kvar där', () => {
  for (const [x, y] of [[0, 1], [0.3, -0.98], [1, 0.2], [-1.02, 0], [0.99, 0.99]]) {
    const r = rum();
    for (const h of r.hundar) h.g.position.set(60, 0, 0);
    r.kam.updateMatrixWorld();
    r.g.position.set(x, y, 0.5).unproject(r.kam).sub(r.kam.position).setLength(13).add(r.kam.position);
    let b = r.bild();
    for (let n = 0; n < 90; n++) b = r.bild();
    expect(Math.abs(b.marke.y) + b.marke.r).toBeLessThan(1.001);
    expect(Math.abs(b.marke.x) + b.marke.r).toBeLessThan(844 / 390 + 0.001);
    expect(r.m.undan.length()).toBeGreaterThan(0);
  }
  const r = rum();
  for (const h of r.hundar) h.g.position.set(60, 0, 0);
  r.g.position.set(25, 1, 0);
  for (let n = 0; n < 9; n++) r.bild();
  expect(r.m.undan.length()).toBe(0);
});
test('märket hoppar aldrig när en hund springer förbi under det', () => {
  const r = rum();
  r.g.position.set(0, 1.4, 0);
  r.hundar[0].g.position.set(30, 0, 0);
  let forra = null as null | { x: number; y: number }, mest = 0;
  for (let x = -5; x < 5; x += 6 * DT) {
    r.hundar[1].g.position.set(x, 0, 0.3);
    const { marke } = r.bild();
    if (forra) mest = Math.max(mest, Math.hypot(marke.x - forra.x, marke.y - forra.y));
    forra = marke;
  }
  // I ett fönster som är 1080 rutor högt är det högst tio rutor i en bild.
  expect(mest).toBeGreaterThan(0);
  expect(mest).toBeLessThan(0.0185);
});
test('knappen vid hålslagaren ligger aldrig på hunden som hoppar upp till den', async () => {
  const forr = [innerWidth, innerHeight];
  Object.assign(globalThis, { innerWidth: 844, innerHeight: 390 });
  try {
    const { Handlingsknapp } = await import('../src/spelskarm/symbol'), { skapa, vidSkal } = spelare(kontoret), alla = lostaFore(kontoret, kontoret.skalar.length - 1), v = await skapa(vidSkal(1, alla.slice(0, alla.indexOf('halslagaren'))));
    const knappar = new Set<InstanceType<typeof Handlingsknapp>>(), rita = Handlingsknapp.prototype.rita;
    Handlingsknapp.prototype.rita = function (...a) { knappar.add(this); rita.apply(this, a); };
    const w = await visad(v), k = [new Kompis(false), new Kompis(true)], p = new THREE.Vector3(), q = new THREE.Vector3();
    let pa = 0, synlig = 0;
    for (let n = 0; n < 30 / INST.steg; n++) {
      w.steg([k[0].las(v, 0), k[1].las(v, 1)]);
      if (n % 3) continue;
      w.scen.updateMatrixWorld(), w.kam.updateMatrixWorld();
      const T = (s: THREE.Vector3) => { s.applyMatrix4(w.kam.matrixWorldInverse); return s.set(s.x / -s.z, s.y / -s.z, -s.z); };
      for (const m of knappar) {
        if (!m.g.visible || m.g.scale.x < 0.5) continue;
        T(m.g.children[0].getWorldPosition(p));
        synlig += 3 * INST.steg;
        w.hundar.forEach((h, i) => { const { hojd } = HUNDAR[i].kropp; T(q.copy(h.f.g.position).setY(h.f.g.position.y + hojd * 0.5)); if (Math.hypot(p.x - q.x, p.y - q.y) < m.r / p.z) pa += 3 * INST.steg; });
      }
    }
    Handlingsknapp.prototype.rita = rita;
    expect(synlig).toBeGreaterThan(2);
    expect(pa).toBeLessThan(0.1);
  } finally { Object.assign(globalThis, { innerWidth: forr[0], innerHeight: forr[1] }); }
});
