import { expect, test } from 'vitest';
import * as THREE from 'three';
import { HUNDAR } from '../src/karaktarer';
import { fabrik } from '../src/regler/fabriken';
import { Varld } from '../src/regler/varld';
import type { Vy } from '../src/spelskarm/vy';
import { godisfabriken } from '../src/varldar/godisfabriken';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
const { Fabriksresan } = await import('../src/spelskarm/fabriksresan');
const { KUPOL, skrovet } = await import('../src/spelskarm/fabriksubat');
const { KAJ, KLIPPOR, PARASOLL, sanden } = await import('../src/spelskarm/fabriksvik');
const { INTAG, LUCKA } = await import('../src/spelskarm/fabriksintag');

/** Hur långt in i något ett hörn får komma. Pälsen är mjuk. */
const MAN = 0.09;
const p = new THREE.Vector3(), q = new THREE.Vector3();
/** Vart fjärde hörn på hunden, i världens mått. */
function hornen(g: THREE.Object3D, f: (p: THREE.Vector3) => void) {
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.kontur || !o.visible) return;
    const a = o.geometry.attributes.position;
    for (let n = 0; n < a.count; n += 4) f(p.fromBufferAttribute(a, n).applyMatrix4(o.matrixWorld));
  });
}
const kortad = (fel: Map<string, number>) => Object.fromEntries([...fel].map(([k, v]) => [k, +v.toFixed(2)]));

test('hundarna lyfter av lukten, hoppar i ubåten och åker in genom luckan utan att skära i något', () => {
  const r = new Fabriksresan(HUNDAR), fel = new Map<string, number>(), hogst = [0, 0], satt = [false, false], inne = [false, false];
  const parasoll = new THREE.Matrix4().makeTranslation(PARASOLL.x, sanden(PARASOLL.x, PARASOLL.z) - 0.25, PARASOLL.z).multiply(new THREE.Matrix4().makeRotationX(PARASOLL.lut[0])).multiply(new THREE.Matrix4().makeRotationZ(PARASOLL.lut[1])).invert();
  while (!r.kor) {
    r.steg(1 / 30, 1920, 1080);
    r.scen.updateMatrixWorld(true);
    const iBat = r.t > 9.4 && r.t < 17.8, borta = r.t > 12;
    r.hundar.forEach(({ f, p: plats }, i) => {
      const notera = (vad: string, djup: number) => { const n = `${HUNDAR[i].namn} i ${vad}`; if (djup > MAN) fel.set(n, Math.max(fel.get(n) ?? 0, djup)); };
      let nere = -9, ute = -9;
      if (r.t < 8.4) hogst[i] = Math.max(hogst[i], plats.y - sanden(plats.x, plats.z));
      hornen(f.g, (h) => {
        if (!borta && !(iBat && Math.hypot(h.x - r.ubat.g.position.x) < 1.6)) notera('sanden', sanden(h.x, h.z) - h.y);
        if (!borta) {
          for (const [x, z, rad] of KLIPPOR) notera('en klippa', rad - Math.hypot((h.x - x) / 1.2, (h.y - Math.max(-0.05, sanden(x, z)) - rad * 0.3) / 0.82, (h.z - z) / 1.2));
          q.copy(h).applyMatrix4(parasoll);
          const ut = Math.hypot(q.x, q.z) / PARASOLL.r;
          if (ut < 1) notera('parasollet', 0.2 - Math.abs(q.y - PARASOLL.h - 0.92 * Math.sqrt(1 - (ut * 0.93) ** 2)));
        }
        if (iBat) {
          r.ubat.g.worldToLocal(q.copy(h));
          const d = skrovet(q.x, q.y, q.z), lucka = r.ubat.luckor[i];
          // Ner i båten går det bara genom öppningen.
          nere = Math.max(nere, -d);
          if (q.y < 1.2) ute = Math.max(ute, d);
          // Mörkret där nere börjar strax under kanten, så djupare ner syns inget.
          if (q.y > 1.28 && q.y < r.ubat.kant && d < 0) notera('kanten på öppningen', Math.hypot(q.x, q.z - lucka) - 0.66);
          if (r.t > 11.4 && r.t < 16.4 && q.y > r.ubat.kant) { satt[i] = true; notera('glaset', Math.hypot(q.x / KUPOL.r, (q.y - r.ubat.kant) / KUPOL.h, (q.z - lucka) / KUPOL.r) - 1); }
        }
        if (r.t > 17.8) {
          notera('bandet', KAJ.band - h.y);
          if (Math.abs(h.z - KAJ.lucka) < 0.45) { inne[i] = true; notera('luckans kant', Math.max(Math.abs(h.x) - LUCKA.b + 0.2, h.y - KAJ.y - LUCKA.sida - LUCKA.valv + 0.2)); }
          notera('remsorna', -r.remsor.avstand(q.set(h.x, h.y - KAJ.y, h.z - KAJ.lucka)));
        }
      });
      if (nere > MAN) notera('skrovet', ute);
      expect(r.kam.position.distanceTo(q.copy(plats).setY(plats.y + 0.6))).toBeGreaterThan(2);
    });
    if (r.t > 0.5 && r.t < 16.5) expect(r.hundar[0].p.distanceTo(r.hundar[1].p)).toBeGreaterThan(0.9);
  }
  expect(kortad(fel)).toEqual({});
  for (const h of hogst) expect(h).toBeGreaterThan(0.7);
  expect(satt).toEqual([true, true]);
  // Den lilla åker först, och har nosen i remsorna när scenen byter till insidan.
  expect(inne[0]).toBe(true);
}, 60000);

const allt = (v: Varld) => JSON.stringify({ hundar: v.hundar, kladd: fabrik(v).kladd });
/** Kapitlet som resan slutar i, och det lilla av bilden som ankomsten använder. */
async function ankomst() {
  const v = await Varld.skapa(HUNDAR, godisfabriken), vy = { film: false, puff: () => {}, rot: new THREE.Group(), uppdatera: [] }, fore = allt(v);
  return { v, vy, fore, r: new Fabriksresan(HUNDAR, v, { varld: vy, skallar: () => {} } as unknown as Vy) };
}

test('scenen tar knappt en halvminut och slutar i kapitlet med allt på sin plats, även när någon hoppar över den', async () => {
  for (const hoppa of [0, 4, 21, 25]) {
    const { v, vy, fore, r } = await ankomst();
    let sekunder = 0;
    for (; sekunder < 45 && !r.slut; sekunder += 1 / 60) {
      r.steg(1 / 60, 1920, 1080);
      if (hoppa && r.t > hoppa && r.t < hoppa + 0.02) r.hoppa();
    }
    expect(r.slut).toBe(true);
    r.ankomst!.stang();
    expect(allt(v)).toBe(fore);
    expect([vy.film, vy.rot.children.length]).toEqual([false, 0]);
    // Den som har bråttom ska inte behöva vänta länge.
    if (hoppa) expect(sekunder - hoppa).toBeLessThan(5);
    else expect(sekunder).toBeGreaterThan(18), expect(sekunder).toBeLessThan(28);
  }
});

test('de åker in på bandet, blir vita av sockret och springer till sina platser utan att krocka', async () => {
  const { v, r, fore } = await ankomst(), f = fabrik(v), vita = [false, false], kam = new THREE.PerspectiveCamera(36, 16 / 9), start = JSON.parse(fore).hundar as { x: number; z: number }[];
  let narmast = 9, fort = 0, kamera = 9;
  while (!r.ankomst) r.steg(1 / 60, 1920, 1080);
  while (!r.slut) {
    r.steg(1 / 60, 1920, 1080);
    kam.position.set(0, 8.5, 15.5);
    kam.lookAt(0, 0.9, -0.2);
    r.ankomst.flyg(kam);
    const [a, b] = v.hundar;
    narmast = Math.min(narmast, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
    v.hundar.forEach((h, i) => {
      if (f.kladd[i].kvar > 0.6) vita[i] = true;
      if (h.ombord) expect(Math.abs(h.y - INTAG.hojd)).toBeLessThan(0.05), expect(h.z).toBeGreaterThan(INTAG.slut);
      else fort = Math.max(fort, Math.hypot(h.vx, h.vz));
      kamera = Math.min(kamera, Math.hypot(kam.position.x - h.x, kam.position.y - h.y - 0.6, kam.position.z - h.z));
      for (const s of v.bana.skalar) expect(Math.hypot(h.x - s.x, h.z - s.z) - v.typer[i].kropp.radie).toBeGreaterThan(0.6);
    });
  }
  expect(vita).toEqual([true, true]);
  expect(narmast).toBeGreaterThan(1.2);
  expect(kamera).toBeGreaterThan(1.6);
  // De springer, men inte fortare än hundar.
  expect(fort).toBeLessThan(9);
  v.hundar.forEach((h, i) => expect(Math.hypot(h.x - start[i].x, h.z - start[i].z)).toBeLessThan(0.05));
});
