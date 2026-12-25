import { beforeAll, expect, test } from 'vitest';
import * as THREE from 'three';
import { HUNDAR } from '../src/karaktarer';
import { KABIN } from '../src/regler/oken/tidsmaskin';
import { Varld } from '../src/regler/varld';
import type { Scen } from '../src/spelskarm/djungel/del';
import type { Bilden } from '../src/spelskarm/kapitelvy';
import type { Varldsvy } from '../src/spelskarm/varldsvy';
import type { Vy } from '../src/spelskarm/vy';
import { DJUNGEL, djungeln } from '../src/varldar/djungeln';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
const { Tidsresan, TID } = await import('../src/spelskarm/djungel/tidsresan');
const { LAND, S0 } = await import('../src/spelskarm/djungel/nedslag');
const { spillror } = await import('../src/spelskarm/djungel/spillror');
const { yta } = await import('../src/spelskarm/djungel/mark');
const { gryning } = await import('../src/spelskarm/djungel/stamning');
const { film } = await import('../src/spelskarm/kontor/film');
const { figur, Rorelse } = await import('../src/spelskarm/hund');

const V = THREE.Vector3, p = new V(), liten = HUNDAR.findIndex((k) => k.storlek === 'liten'), stor = 1 - liten;
const plats = (v: Varld) => JSON.stringify(v.hundar);

/** Kapitlet som scenen slutar i, och det lilla av bilden som landningen använder: spillrorna och bladet. Hundarna ritas med sina riktiga former. */
async function scenen() {
  const v = await Varld.skapa(HUNDAR, djungeln), fjarran = new THREE.Group(), scen = new THREE.Scene();
  scen.fog = new THREE.Fog('#ffffff', 21, 50);
  const vy = { film: false, puff: () => {}, rot: new THREE.Group(), uppdatera: [], bitar: [], fjarran } as unknown as Varldsvy;
  spillror({ vy } as Scen);
  const barn = vy.rot.children.length, bitar = vy.bitar.length;
  const hundar = HUNDAR.map((k, i) => { const f = figur(k); return { f, ror: new Rorelse(f, k.ansikte.oron === 'hangande', i), hallning: {} as Partial<Parameters<InstanceType<typeof Rorelse>['steg']>[0]> }; });
  const bild = { scen, kam: new THREE.PerspectiveCamera(36, 16 / 9, 0.5, 400), sol: new THREE.DirectionalLight(), luft: new THREE.HemisphereLight(), hundar } as unknown as Bilden;
  const fore = plats(v), r = new Tidsresan(HUNDAR, v, { varld: vy, skallar: () => {} } as unknown as Vy);
  /** En bild: reglerna, hundarnas vanliga rörelser, kameran och sist landningens eget. Precis som i spelet. */
  const steg = (dt: number) => {
    r.steg(dt, 1920, 1080);
    if (!r.ankomst) return;
    hundar.forEach(({ f, ror, hallning }, i) => {
      const h = v.hundar[i];
      f.g.position.set(h.x, h.y, h.z);
      f.g.rotation.set(0, h.vinkel, 0, 'YXZ');
      ror.steg({ fart: 0, vy: h.vy, luft: !h.paMarken, ...hallning }, dt);
    });
    bild.kam.position.set(-3, 5.6, 19.6);
    bild.kam.up.set(0, 1, 0);
    bild.kam.lookAt(-3, 2.5, 0);
    bild.kam.updateMatrixWorld();
    r.ankomst.flyg(bild.kam);
    film.nu?.efter(vy, bild, r.t, dt);
  };
  return { v, vy, r, bild, hundar, steg, fore, barn, bitar };
}
type Scenen = Awaited<ReturnType<typeof scenen>>;

/** Hur djupt ett föremåls hörn kommer in i något, som mest. `djup` svarar i meter, minus betyder utanför. */
function inne(o: THREE.Object3D, djup: (p: THREE.Vector3) => number, glest = 5) {
  let mest = -9;
  o.traverseVisible((m) => {
    if (!(m instanceof THREE.Mesh) || m.userData.kontur || m instanceof THREE.InstancedMesh) return;
    const a = m.geometry.attributes.position;
    for (let n = 0; n < a.count; n += glest) mest = Math.max(mest, djup(p.fromBufferAttribute(a, n).applyMatrix4(m.matrixWorld)));
  });
  return mest;
}
/** Kassens tyg som en rundad låda. */
const kassen = (k: THREE.Object3D) => (q: THREE.Vector3) => { k.worldToLocal(q); return Math.min(0.6 - Math.abs(q.x), 0.33 - Math.abs(q.z), 1.08 - q.y, q.y); };
const kroppen = (f: Scenen['hundar'][0]['f']) => {
  const b = (f.kropp as THREE.Object3D).children.find((m): m is THREE.Mesh => m instanceof THREE.Mesh && !m.userData.kontur)!, box = (b.geometry.computeBoundingBox(), b.geometry.boundingBox!), c = box.getCenter(new V()), h = box.getSize(new V()).multiplyScalar(0.46);
  return (q: THREE.Vector3) => { b.worldToLocal(q).sub(c); return (1 - Math.hypot(q.x / h.x, q.y / h.y, q.z / h.z)) * Math.min(h.x, h.y, h.z); };
};

let s: Scenen;
beforeAll(async () => { s = await scenen(); });

test('tidsresan: ingen skär i den andra, i kabinen, i mammuten, i bladet eller i marken, och ingen hoppar i bilden', () => {
  const { r, hundar, bild } = s, varst = new Map<string, [number, number]>(), langst: Record<string, [number, number]> = {}, forr: Record<string, THREE.Vector3> = {};
  const notera = (vad: string, djup: number) => { if (djup > (varst.get(vad)?.[0] ?? -9)) varst.set(vad, [+djup.toFixed(2), +r.t.toFixed(2)]); };
  let bilder = 0;
  for (; !r.slut && r.t < 40; bilder++) {
    const innan = !!r.ankomst;
    s.steg(1 / 60);
    if (r.slut) break;
    const L = r.ankomst as unknown as { kassen: THREE.Object3D; kabin: { g: THREE.Object3D } } | null, H = L ? hundar : r.hundar, k = L ? L.kassen : r.kassen, kam = L ? bild.kam : r.kam, t = r.t, u = t - TID.klipp;
    (L ? s.vy.rot : r.scen).updateMatrixWorld(true);
    H.forEach(({ f }) => f.g.updateMatrixWorld(true));
    const [a, b] = [H[liten].f, H[stor].f], mitt = (g: THREE.Object3D) => g.getWorldPosition(new V()), ute = !L || u > LAND.ut + 0.15;
    // Ingen flyttar sig mer än vad farten tillåter. Klippet i dimman är det enda undantaget, och när Kåda och Echo kommer ut ur maskinen.
    const nu: Record<string, THREE.Vector3> = { kasse: mitt(k), kamera: kam.position.clone(), ...(ute ? { liten: a.g.position.clone(), stor: b.g.position.clone() } : {}) };
    if (innan === !!L) for (const [namn, q] of Object.entries(nu)) { const d = forr[namn] ? q.distanceTo(forr[namn]) * 60 : 0; if (d > (langst[namn]?.[0] ?? 0)) langst[namn] = [+d.toFixed(1), +t.toFixed(2)]; }
    for (const n of Object.keys(forr)) delete forr[n];
    Object.assign(forr, nu);
    if (bilder % 3) continue;
    if (ute && (L || t < TID.faller + 0.2)) {
      notera('Echo i Kåda', inne(a.g, kroppen(b)));
      notera('Kåda i Echo', inne(b.g, kroppen(a)));
    }
    if (!L) {
      // Inne i kabinen: väggen, dörrhålet, timglaset och taket.
      if (t > TID.faller) continue;
      const vagg = (q: THREE.Vector3) => { r.rum.worldToLocal(q); return q.y < 0.1 || q.y > 3.4 ? -9 : 0.14 - Math.abs(Math.hypot(q.x, q.z) - KABIN.r + 0.05) - (q.z > 1.6 && Math.abs(q.x) < 0.85 && t < TID.dorr + 0.2 ? 9 : 0); };
      const glas = (q: THREE.Vector3) => { r.rum.worldToLocal(q); return q.y < 0.3 || q.y > 2 ? -9 : 0.42 - Math.hypot(q.x, q.z + 0.6); };
      for (const [namn, o] of [['Echo', a.g], ['Kåda', b.g]] as const) (notera(`${namn} i väggen`, inne(o, vagg, 7)), notera(`${namn} i timglaset`, inne(o, glas, 7)));
      if (r.mammut.g.visible) notera('mammuten i kabinen', inne(r.mammut.g, (q) => { r.rum.worldToLocal(q); return q.y < 0 || q.y > 3.2 ? -9 : KABIN.r - Math.hypot(q.x, q.z); }, 9));
      continue;
    }
    notera('kameran i marken', 0.9 - (nu.kamera.y - yta(nu.kamera.x, nu.kamera.z)));
    if (!ute) continue;
    if (u > LAND.ut + 0.8) (notera('Echo i kassen', inne(a.g, kassen(k))), notera('Kåda i kassen', inne(b.g, kassen(k))));
    for (const [namn, o] of [['Echo', a.g], ['Kåda', b.g], ['kassen', k]] as const) notera(`${namn} i marken`, inne(o, (q) => yta(q.x, q.z) - q.y - 0.14, 9));
    if (u > LAND.still) hundar.forEach(({ f }, i) => {
      const { x, z } = f.g.position, radie = HUNDAR[i].kropp.radie;
      notera(`${HUNDAR[i].namn} i vattenskålen`, radie + 0.75 - Math.hypot(x - djungeln.skalar[0].x, z - djungeln.skalar[0].z));
      for (const h of DJUNGEL.hinder) notera(`${HUNDAR[i].namn} i det som ligger på marken`, radie + h.r - 0.3 - Math.hypot(x - h.x, z - h.z));
    });
    const m = mitt(L.kabin.g);
    if (u > LAND.ut + 0.6) for (const [namn, o] of [['Echo', a.g], ['Kåda', b.g], ['kassen', k]] as const) notera(`${namn} i maskinen`, 3 - mitt(o).distanceTo(m.clone().setY(Math.max(m.y, Math.min(m.y + 3, mitt(o).y)))));
  }
  expect(Object.fromEntries([...varst].filter(([, [djup]]) => djup > 0))).toEqual({});
  // Meter i sekunden. Maskinen faller fort, och kameran följer med.
  const MEST: Record<string, number> = { liten: 46, stor: 46, kasse: 48, kamera: 62 };
  expect(Object.fromEntries(Object.entries(langst).filter(([namn, [fart]]) => fart > MEST[namn]))).toEqual({});
  expect(S0).toBeGreaterThan(20);
  expect(r.t).toBeGreaterThan(18);
  expect(r.t).toBeLessThan(28);
}, 60000);

test('scenen slutar med allt på sin plats, även när någon hoppar över den', async () => {
  for (const hoppa of [0, 3.2, TID.klipp + 2, TID.klipp + LAND.pling]) for (const helt of hoppa ? [false, true] : [false]) {
    const q = await scenen(), { v, vy, r, fore } = q;
    let sekunder = 0, hoppat = false;
    for (; sekunder < 45 && !r.slut; sekunder += 1 / 60) {
      q.steg(1 / 60);
      if (hoppa && !hoppat && r.t > hoppa) (hoppat = true), r.hoppa(helt);
    }
    expect(r.slut).toBe(true);
    // Hundarna står redan där kapitlet börjar, så att inget hoppar när scenen tar slut.
    if (!helt) v.hundar.forEach((h, i) => { const hem = JSON.parse(fore)[i]; expect(Math.hypot(h.x - hem.x, h.z - hem.z)).toBeLessThan(0.02); expect(Math.abs(Math.sin((h.vinkel - hem.vinkel) / 2))).toBeLessThan(0.06); });
    r.stang();
    expect(plats(v)).toBe(fore);
    expect([vy.film, film.nu, vy.rot.children.length, vy.bitar.length, gryning.nu]).toEqual([false, null, q.barn, q.bitar, 1]);
    if (hoppa) expect(sekunder - hoppa).toBeLessThan(helt ? 0.1 : 3.2);
  }
}, 90000);
