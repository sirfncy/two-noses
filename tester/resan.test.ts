import { expect, test } from 'vitest';
import * as THREE from 'three';
import { HUNDAR } from '../src/karaktarer';
import { Varld } from '../src/regler/varld';
import type { Vy } from '../src/spelskarm/vy';
import { storbygget } from '../src/varldar/storbygget';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
const { Resan } = await import('../src/spelskarm/resan');
const { STAKET } = await import('../src/spelskarm/staket');

test('hundarna slår sönder staketet tillsammans och tar sig upp på traktorn utan att skära i något', () => {
  const r = new Resan(HUNDAR), fel = new Map<string, number>(), p = new THREE.Vector3(), genom = [false, false], slog = [9, 9];
  /** Hur långt in i något ett hörn får komma. Pälsen är mjuk. */
  const MAN = 0.09;
  for (let t = 0; t < 26; t += 1 / 30) {
    r.steg(1 / 30, 1920, 1080);
    r.scen.updateMatrixWorld(true);
    r.hundar.forEach(({ f, p: plats }, i) => {
      const notera = (vad: string, djup: number) => { if (djup > MAN) fel.set(`${HUNDAR[i].namn} i ${vad}`, Math.max(fel.get(`${HUNDAR[i].namn} i ${vad}`) ?? 0, djup)); };
      f.g.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.userData.kontur || !o.visible) return;
        const a = o.geometry.attributes.position;
        for (let n = 0; n < a.count; n += 4) {
          p.fromBufferAttribute(a, n).applyMatrix4(o.matrixWorld);
          if (r.staket.lage !== 'oppet') {
            // Planket är helt: ingen får komma igenom, men nosen ska slå i.
            slog[i] = Math.min(slog[i], p.z);
            notera('staketet', 0.13 - p.z);
          } else if (Math.abs(p.z) < 0.13) {
            genom[i] = true;
            notera('hålets kant', Math.max(Math.abs(p.x) - STAKET.hal.b, p.y - STAKET.hal.h + 0.3));
          }
          if (r.t < 15.9) continue;
          r.traktor.kropp.worldToLocal(p);
          const inne = (...d: number[]) => Math.min(...d);
          for (const s of [-1, 1]) {
            notera('bakhjulet', inne(0.43 - Math.abs(p.x - s * 1.42), 1.42 - Math.hypot(p.y - 1.42, p.z + 1.25)));
            notera('framhjulet', inne(0.29 - Math.abs(p.x - s * 1.3), 0.92 - Math.hypot(p.y - 0.92, p.z - 2.2)));
            notera('ögat', inne(0.5 - Math.hypot(p.x - s * 0.62, p.y - 2.95), 0.3 - Math.abs(p.z - 2.5)));
          }
          notera('huven', inne(0.85 - Math.abs(p.x), p.z + 0.25, 2.85 - p.z, 3.03 - p.y, p.y - 1.8));
          notera('ryggstödet', inne(0.65 - Math.abs(p.x), 0.11 - Math.abs(p.z + 2.46), 3.5 - p.y));
          notera('avgasröret', inne(0.16 - Math.hypot(p.x - 0.52, p.z - 0.95), 4.05 - p.y, p.y - 2.9));
        }
      });
      expect(plats.y).toBeGreaterThan(-0.01);
    });
  }
  expect(Object.fromEntries([...fel].map(([k, v]) => [k, +v.toFixed(2)]))).toEqual({});
  expect(genom).toEqual([true, true]);
  for (const z of slog) expect(z).toBeLessThan(0.35);
}, 60000);

const allt = (v: Varld) => JSON.stringify({ hundar: v.hundar, traktorn: (({ x, z, vinkel, plogvinkel, igang, kopplad, fart, f, gravt }) => ({ x, z, vinkel, plogvinkel, igang, kopplad, fart, f, gravt }))(v.maskiner[0]) });
/** Kapitlet som resan slutar i, och det lilla av bilden som ankomsten använder. */
async function ankomst() {
  const v = await Varld.skapa(HUNDAR, storbygget), vy = { film: false, puff: () => {}, rot: new THREE.Group(), uppdatera: [] }, fore = allt(v);
  return { v, vy, fore, r: new Resan(HUNDAR, v, { varld: vy, skallar: () => {} } as unknown as Vy) };
}

test('scenen slutar i kapitlet med allt på sin plats, även när någon hoppar över den', async () => {
  for (const hoppa of [0, 4, 26, 30]) {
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
    if (hoppa) expect(sekunder - hoppa).toBeLessThan(9);
  }
});

test('traktorn kör fritt in på åkern, och hundarna hoppar av bredvid den', async () => {
  const { v, r } = await ankomst(), q = v.maskiner[0], b = storbygget, [px, pz] = [b.hyss[0].x, b.hyss[0].z];
  const hinder = [...q.m.hinder!.slice(2), { x: px, z: pz, r: b.hyss[0].r! }, ...v.jord.map(({ x, z }) => ({ x, z, r: 0.9 }))];
  let trangst = 9, narmast = 9, forra = [0, 0], fort = 0;
  while (!r.ankomst) r.steg(1 / 60, 1920, 1080);
  while (!r.slut) {
    r.steg(1 / 60, 1920, 1080);
    const s = Math.sin(q.vinkel), c = Math.cos(q.vinkel);
    for (const [a, l] of [[1.8, -2.6], [-1.8, -2.6], [1.65, 2.9], [-1.65, 2.9]]) for (const h of hinder) trangst = Math.min(trangst, Math.hypot(h.x - (q.x + a * c + l * s), h.z - (q.z - a * s + l * c)) - h.r);
    v.hundar.forEach((h, i) => {
      if (h.ombord || !h.paMarken) return;
      // Avståndet till traktorns sidor, där hjulen står.
      const dx = h.x - q.x, dz = h.z - q.z, sida = Math.abs(dx * c - dz * s) - 1.85, langs = Math.abs(dx * s + dz * c) - 3.1;
      narmast = Math.min(narmast, Math.hypot(Math.max(0, sida), Math.max(0, langs)) - v.typer[i].kropp.radie);
      fort = Math.max(fort, Math.hypot(h.vx, h.vz));
    });
    forra = [q.x, q.z];
  }
  expect(forra.map((n) => +n.toFixed(2))).toEqual([b.maskiner[0].x, b.maskiner[0].z].map((n) => +n.toFixed(2)));
  expect(trangst).toBeGreaterThan(0.6);
  expect(narmast).toBeGreaterThan(0.1);
  // De springer, men inte fortare än hundar.
  expect(fort).toBeLessThan(9);
});
