import { expect, test } from 'vitest';
import * as THREE from 'three';
import { HUNDAR } from '../src/karaktarer';
import { havet } from '../src/regler/havet';
import { Varld } from '../src/regler/varld';
import { korallrevet } from '../src/varldar/korallrevet';
import type { Hav } from '../src/spelskarm/havsvy';
import type { Vy } from '../src/spelskarm/vy';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
// Ringen under hunden målas på en duk, som inte heller finns.
globalThis.document ??= { addEventListener: () => {}, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) } as unknown as Document;
const { Dyket } = await import('../src/spelskarm/dyket');
const { BRYGGA, DACK, markhojd, PUMP, STALL, STOLPAR } = await import('../src/spelskarm/gryning');
const { Bubblor } = await import('../src/spelskarm/bubblor');
const { Hund } = await import('../src/spelskarm/hund');
const { simstil } = await import('../src/spelskarm/simstil');
const { Slangvy } = await import('../src/spelskarm/slangvy');

const allt = (v: Varld) => JSON.stringify({ hundar: v.hundar, sim: havet(v)!.simning.sim, klar: v.klar, spar: v.sparning() });
/** Kapitlet som scenen slutar i, och det lilla av bilden som scenen använder. */
async function scenen() {
  const v = await Varld.skapa(HUNDAR, korallrevet), rot = new THREE.Group(), vy = { film: false, puff: () => {}, rot, fjarran: new THREE.Group(), uppdatera: [] }, fore = allt(v);
  return { v, vy, fore, r: new Dyket(HUNDAR, v, { varld: vy, skallar: () => {} } as unknown as Vy) };
}
/** Samma scen, men med hundarna, hjälmarna och slangen ritade precis som i spelet. */
async function ritad() {
  const q = await scenen(), scen = new THREE.Scene(), hundar = HUNDAR.map((k, i) => new Hund(scen, k, i)), slang = new Slangvy(hundar, HUNDAR, new Bubblor()), sim = havet(q.v)!.simning;
  scen.add(q.vy.rot, slang.g);
  scen.fog = new THREE.Fog('#2f8fbe', 21, 50);
  const bild = { scen, kam: q.r.kam, sol: new THREE.DirectionalLight(), luft: new THREE.HemisphereLight(), hundar };
  return { ...q, hundar, slang, steg(dt: number) {
    q.r.steg(dt, 1920, 1080);
    hundar.forEach((h, i) => (h.rita(q.r.fore[i], q.v.hundar[i], 1, q.r.t, dt, null), simstil(h, HUNDAR[i], q.v.hundar[i], sim.sim[i], q.r.t, dt)));
    q.r.rita(bild, { slang, bubblor: { moln: () => {} }, moln: { runt: () => {} } } as unknown as Hav, dt);
    scen.updateMatrixWorld(true);
  } };
}

test('hundarna, hjälmarna och pumpen skär inte in i varandra på bryggan', async () => {
  const { v, r, hundar, steg } = await ritad(), fel = new Map<string, [number, number]>(), p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  /** Hur långt in i något ett hörn får komma. Pälsen är mjuk. */
  const MAN = 0.09;
  const inne = (...d: number[]) => Math.min(...d), hjalmar = r['hjalmar'];
  /** Hjälmens mitt och radie i världen, var den än är. */
  const kula = (i: number, till: THREE.Vector3) => { const m = (hjalmar[i].bar.visible ? hjalmar[i].g : r['hav'] && hundar[i].f.huvud.children.at(-1)!).children.find((o) => o instanceof THREE.Mesh && o.geometry instanceof THREE.SphereGeometry) as THREE.Mesh<THREE.SphereGeometry>; m.getWorldPosition(till); return m.geometry.parameters.radius * HUNDAR[i].figur.skala; };
  while (r.ovan && r.t < 13.05) {
    steg(1 / 30);
    const notera = (vem: number, vad: string, djup: number) => {
      if (djup < MAN) return;
      const namn = vem < 0 ? vad : `${HUNDAR[vem].namn} i ${vad}`;
      if (djup > (fel.get(namn)?.[0] ?? 0)) fel.set(namn, [+djup.toFixed(2), +r.t.toFixed(2)]);
    };
    const radier = [kula(0, a), kula(1, b)];
    // Glasen får klinga mot varandra, men inte gå i varandra.
    notera(-1, 'hjälmarna i varandra', radier[0] + radier[1] - a.distanceTo(b));
    hundar.forEach(({ f }, i) => {
      const van = 1 - i, egen = i ? b : a, vans = i ? a : b, l = r['kuliss']['balk'].rotation.z;
      f.g.traverse((o) => {
        // Hjälmen sitter på huvudet och räknas för sig.
        if (!(o instanceof THREE.Mesh) || o.userData.kontur || !o.visible) return;
        for (let q: THREE.Object3D | null = o; q && q !== f.g; q = q.parent) if (q === f.huvud.children.at(-1)) return;
        const lage = o.geometry.attributes.position;
        for (let n = 0; n < lage.count; n += 4) {
          p.fromBufferAttribute(lage, n).applyMatrix4(o.matrixWorld);
          const h = p.y - DACK;
          // Plankorna, och marken på klippan.
          if (Math.abs(p.x) < BRYGGA.x && p.z > BRYGGA.z0 && p.z < BRYGGA.z1) notera(i, 'bryggan', inne(-h, p.z - BRYGGA.z0, h + 0.4));
          else if (p.z > BRYGGA.z1 && p.z < BRYGGA.gang[2] && p.x > BRYGGA.gang[0] && p.x < BRYGGA.gang[1]) notera(i, 'gången', -h);
          else if (p.z > BRYGGA.gang[2] + 0.6) notera(i, 'marken', markhojd(p.x, p.z) - p.y);
          for (const [x, z] of STOLPAR) notera(i, 'en stolpe', inne(0.17 - Math.hypot(p.x - x, p.z - z), 0.75 - h));
          notera(i, 'tanken', inne(PUMP.r - Math.hypot(p.x - PUMP.x, p.z - PUMP.z), 0.9 - h));
          for (const s of STALL) notera(i, 'ett rör', inne((h < 0.08 ? 0.34 : h < s.h - 0.12 ? 0.13 : 0.26) - Math.hypot(p.x - s.x, p.z - s.z), s.h - h));
          // Balken: avståndet till stången mellan plattorna.
          const dx = p.x - PUMP.x, dy = h - PUMP.hojd, langs = dx * Math.cos(l) + dy * Math.sin(l), upp = -dx * Math.sin(l) + dy * Math.cos(l);
          notera(i, 'balken', inne(0.085 - Math.hypot(upp, p.z - PUMP.z), PUMP.arm - 0.45 - Math.abs(langs)));
          notera(i, 'plattan', inne(0.115 - Math.abs(upp), 0.45 - Math.hypot(Math.abs(langs) - PUMP.arm, p.z - PUMP.z)));
          // Glaset: den egna hjälmen får bara vara nära huvudet precis när den landar.
          notera(i, 'vännens hjälm', radier[van] - p.distanceTo(vans));
          if (hjalmar[i].bar.visible && r.t < (i ? 10.12 : 7.67)) notera(i, 'sin egen hjälm för tidigt', radier[i] - p.distanceTo(egen));
        }
      });
      expect(Number.isFinite(v.hundar[i].x)).toBe(true);
    });
  }
  expect(Object.fromEntries(fel)).toEqual({});
}, 60000);

test('hjälmen landar precis där den sitter resten av kapitlet, utan att hoppa', async () => {
  const { r, hundar, steg } = await ritad(), fore = [new THREE.Vector3(), new THREE.Vector3()], nu = new THREE.Vector3(), landade = [0, 0];
  while (r.t < 11) {
    const flog = r['hjalmar'].map((h) => h.bar.visible);
    steg(1 / 120);
    r['hjalmar'].forEach((h, i) => {
      (h.bar.visible ? h.g : hundar[i].f.huvud.children.at(-1)!).getWorldPosition(nu);
      if (flog[i] && !h.bar.visible) (landade[i] = r.t), expect(nu.distanceTo(fore[i])).toBeLessThan(0.14);
      fore[i].copy(nu);
    });
  }
  expect(landade.map((t) => t > 0)).toEqual([true, true]);
}, 30000);

test('scenen slutar i kapitlet med allt på sin plats, även när någon hoppar över den', async () => {
  for (const hoppa of [0, 3.2, 9, 13.2, 19]) {
    const { v, vy, fore, r } = await scenen();
    let sekunder = 0, fort = 0;
    for (; sekunder < 45 && !r.slut; sekunder += 1 / 60) {
      r.steg(1 / 60, 1920, 1080);
      if (hoppa && r.t > hoppa && r.t < hoppa + 0.02) r.hoppa();
      if (!hoppa) for (const h of v.hundar) if (h.paMarken) fort = Math.max(fort, Math.hypot(h.vx, h.vz));
    }
    expect(r.slut).toBe(true);
    // Hundarna och simningen står redan precis som när spelet börjar.
    const kvar = v.hundar.map((h) => [h.x, h.y, h.z, h.vinkel]);
    r.stang();
    expect(allt(v)).toBe(fore);
    v.hundar.forEach((h, i) => [h.x, h.y, h.z].forEach((q, k) => expect(kvar[i][k]).toBeCloseTo(q, 2)));
    expect([vy.film, vy.rot.children.length]).toEqual([false, 0]);
    // Mellan 18 och 28 sekunder, och den som har bråttom ska inte behöva vänta länge.
    if (hoppa) expect(sekunder - hoppa).toBeLessThan(9);
    else expect(sekunder).toBeGreaterThan(18), expect(sekunder).toBeLessThan(28), expect(fort).toBeLessThan(9), expect(fort).toBeGreaterThan(5);
  }
});
