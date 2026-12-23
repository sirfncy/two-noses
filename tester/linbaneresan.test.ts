import { expect, test } from 'vitest';
import * as THREE from 'three';
import { HUNDAR } from '../src/karaktarer';
import { Varld } from '../src/regler/varld';
import type { Vy } from '../src/spelskarm/vy';
import { norrskensfjallet } from '../src/varldar/norrskensfjallet';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
const { HOPP, Linbaneresan } = await import('../src/spelskarm/linbaneresan');
const { GONDOL, vidd } = await import('../src/spelskarm/linbana');
const { HINDER, KASSE } = await import('../src/spelskarm/lastporten');

const V3 = THREE.Vector3;
/** Alla hörn på hunden som syns, vart fjärde räcker. */
function* hornen(g: THREE.Object3D) {
  const p = new V3(), alla: THREE.Mesh[] = [];
  g.traverse((o) => o instanceof THREE.Mesh && !o.userData.kontur && o.visible && alla.push(o));
  for (const o of alla) { const a = o.geometry.attributes.position; for (let n = 0; n < a.count; n += 4) yield p.fromBufferAttribute(a, n).applyMatrix4(o.matrixWorld); }
}
const kortad = (m: Map<string, number>) => Object.fromEntries([...m].map(([k, v]) => [k, +v.toFixed(2)]));

test('hundarna skär varken i sakerna på kajen, gondolen eller varandra, och repet håller sig inne i gondolen', () => {
  const r = new Linbaneresan(HUNDAR), fel = new Map<string, number>(), q = new V3(), { korg } = r.bana.gondol;
  /** Hur långt in i något ett hörn får komma. Pälsen är mjuk. */
  const MAN = 0.09;
  let nara = 9, isar = 9, genom = 0, overst = -9;
  for (; !r.kor;) {
    r.steg(1 / 30, 1920, 1080);
    r.scen.updateMatrixWorld(true);
    const t = r.t.toFixed(1), notera = (vad: string, djup: number) => { if (djup > MAN && djup > (fel.get(vad) ?? 0)) fel.set(vad, djup), nar.set(vad, `${t} ${q.toArray().map((n) => n.toFixed(2))}`); };
    r.hundar.forEach(({ f, inne }, i) => {
      const { namn } = HUNDAR[i], mitt = f.g.getWorldPosition(new V3());
      nara = Math.min(nara, r.kam.position.distanceTo(mitt));
      for (const p of hornen(f.g)) {
        if (!inne) {
          notera(`${namn} i kajen`, -p.y);
          for (const h of HINDER) notera(`${namn} i ${h.namn}`, h.r - Math.hypot(p.x - h.plats[0], p.z - h.plats[1]));
          if (p.y < KASSE.h) notera(`${namn} i kassen`, Math.min(KASSE.b - Math.abs(p.x - KASSE.x), KASSE.d - Math.abs(p.z - KASSE.z)));
        }
        korg.worldToLocal(q.copy(p));
        const ut = Math.hypot(q.x, q.z), vagg = vidd(Math.min(Math.max(q.y, -1), 1), GONDOL.r) - 0.07;
        if (q.y > GONDOL.tak + 0.3 || q.y < -GONDOL.r || ut > GONDOL.r + 0.2) continue;
        // Genom luckan får man komma, men bara när den är öppen. Den går ända ner till golvet.
        if (Math.abs(Math.atan2(q.x, q.z)) < GONDOL.lucka && r.bana.gondol.oppen > 0.9 && q.y > GONDOL.golv - 0.02) { if (Math.abs(ut - vagg) < 0.05) genom++, (overst = Math.max(overst, q.y)); continue; }
        if (ut < vagg + 0.1) notera(`${namn} i golvet`, GONDOL.golv - q.y);
        // I hoppet får inget ta i karmen, och sedan får inget sticka ut.
        const [hopp, land] = HOPP[i];
        if (r.t < land + 0.05) r.t > hopp && Math.abs(ut - vagg) < 0.05 && notera(`${namn} i karmen`, Math.max(GONDOL.golv - q.y, (Math.abs(Math.atan2(q.x, q.z)) - GONDOL.lucka) * ut, q.y - GONDOL.tak));
        else if (q.y > GONDOL.golv) notera(`${namn} i väggen`, ut - vagg);
        notera(`${namn} i taket`, ut < 0.9 ? q.y - GONDOL.tak : 0);
      }
    });
    // Repet får aldrig sticka ut genom rutan.
    if (r.t > 9) for (const p of hornen(r.nystan.g)) { korg.worldToLocal(q.copy(p)); notera('repet i väggen', Math.hypot(q.x, q.z) - vidd(Math.min(Math.max(q.y, -1), 1), GONDOL.r) + 0.07); }
    if (r.t < 11) isar = Math.min(isar, r.hundar[0].f.g.getWorldPosition(new V3()).distanceTo(r.hundar[1].f.g.getWorldPosition(new V3())));
  }
  expect(kortad(fel)).toEqual({});
  // De tar verkligen vägen genom luckan.
  expect(genom).toBeGreaterThan(50);
  expect(nara).toBeGreaterThan(2);
  expect(isar).toBeGreaterThan(0.8);
}, 60000);
const nar = new Map<string, string>();

const allt = (v: Varld) => JSON.stringify(v.hundar);
/** Kapitlet som resan slutar i, och det lilla av bilden som ankomsten använder. */
async function ankomst() {
  const v = await Varld.skapa(HUNDAR, norrskensfjallet), vy = { film: false, puff: () => {}, rot: new THREE.Group(), uppdatera: [] }, fore = allt(v);
  return { v, vy, fore, r: new Linbaneresan(HUNDAR, v, { varld: vy, skallar: () => {} } as unknown as Vy) };
}

test('scenen slutar i kapitlet med allt på sin plats, även när någon hoppar över den', async () => {
  for (const hoppa of [0, 4, 20, 25]) {
    const { v, vy, fore, r } = await ankomst();
    let sekunder = 0;
    for (; sekunder < 45 && !r.slut; sekunder += 1 / 60) {
      r.steg(1 / 60, 1920, 1080);
      if (hoppa && r.t > hoppa && r.t < hoppa + 0.02) r.hoppa();
    }
    expect(r.slut).toBe(true);
    r.stang();
    expect(allt(v)).toBe(fore);
    expect([vy.film, vy.rot.children.length]).toEqual([false, 0]);
    // Den som har bråttom ska inte behöva vänta länge.
    if (hoppa) expect(sekunder - hoppa).toBeLessThan(5);
    else expect(sekunder).toBeGreaterThan(18), expect(sekunder).toBeLessThan(28);
  }
}, 60000);

test('de kravlar ut ur gondolen, åker på magen och springer till sin plats utan att gå in i något', async () => {
  const { v, r, fore } = await ankomst(), skal = norrskensfjallet.skalar[0], hem = JSON.parse(fore) as { x: number; z: number }[], kam = new THREE.PerspectiveCamera(36, 16 / 9);
  let fort = 0, skalen = 9, nara = 9, isar = 9, kana = 0, hogst = 0;
  while (!r.ankomst) r.steg(1 / 60, 1920, 1080);
  while (!r.slut) {
    r.steg(1 / 60, 1920, 1080);
    // Spelets kamera står bakom hundarna, och ankomsten flyttar den.
    kam.position.set(2.72, 12.5, 15.5);
    kam.lookAt(2.72, 4.9, -0.2);
    r.ankomst!.flyg(kam);
    v.hundar.forEach((h, i) => {
      nara = Math.min(nara, kam.position.distanceTo(new V3(h.x, h.y + 0.5, h.z)));
      hogst = Math.max(hogst, h.y - 4);
      kana += +(h.ombord === 'kana');
      if (h.ombord || !h.paMarken) return;
      fort = Math.max(fort, Math.hypot(h.vx, h.vz));
      skalen = Math.min(skalen, Math.hypot(h.x - skal.x, h.z - skal.z) - v.typer[i].kropp.radie);
    });
    isar = Math.min(isar, Math.hypot(v.hundar[0].x - v.hundar[1].x, v.hundar[0].z - v.hundar[1].z));
  }
  v.hundar.forEach((h, i) => expect(Math.hypot(h.x - hem[i].x, h.z - hem[i].z)).toBeLessThan(0.05));
  // De springer, men inte fortare än hundar.
  expect(fort).toBeLessThan(9);
  expect(skalen).toBeGreaterThan(1.05);
  expect(nara).toBeGreaterThan(1.6);
  expect(isar).toBeGreaterThan(0.7);
  expect(kana).toBeGreaterThan(100);
}, 60000);
