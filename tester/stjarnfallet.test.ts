import { beforeAll, expect, test } from 'vitest';
import * as THREE from 'three';
import { HUNDAR } from '../src/karaktarer';
import { Varld } from '../src/regler/varld';
import type { Bilden } from '../src/spelskarm/kapitelvy';
import type { Varldsvy } from '../src/spelskarm/varldsvy';
import type { Vy } from '../src/spelskarm/vy';
import { oken } from '../src/varldar/oknen';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
const { Stjarnfallet, TID } = await import('../src/spelskarm/oken/stjarnfallet');
const { LAND, NEDSLAG, NERE, UPPE } = await import('../src/spelskarm/oken/dynlandning');
const { yta } = await import('../src/spelskarm/oken/mark');
const { gryning } = await import('../src/spelskarm/oken/stamning');
const { film } = await import('../src/spelskarm/kontor/film');
const { figur, Rorelse } = await import('../src/spelskarm/hund');

const V = THREE.Vector3, p = new V(), liten = HUNDAR.findIndex((k) => k.storlek === 'liten'), stor = 1 - liten;
const plats = (v: Varld) => JSON.stringify(v.hundar);

/** Kapitlet som scenen slutar i, och det lilla av bilden som landningen använder. Hundarna ritas med sina riktiga former. */
async function scenen() {
  const v = await Varld.skapa(HUNDAR, oken), fjarran = new THREE.Group(), scen = new THREE.Scene();
  scen.fog = new THREE.Fog('#ffffff', 21, 50);
  const vy = { film: false, puff: () => {}, rot: new THREE.Group(), uppdatera: [], bitar: [], fjarran } as unknown as Varldsvy;
  const hundar = HUNDAR.map((k, i) => { const f = figur(k); return { f, ror: new Rorelse(f, k.ansikte.oron === 'hangande', i), hallning: {} as Partial<Parameters<InstanceType<typeof Rorelse>['steg']>[0]> }; });
  const bild = { scen, kam: new THREE.PerspectiveCamera(36, 16 / 9, 0.5, 400), sol: new THREE.DirectionalLight(), luft: new THREE.HemisphereLight(), hundar } as unknown as Bilden;
  const fore = plats(v), r = new Stjarnfallet(HUNDAR, v, { varld: vy, skallar: () => {} } as unknown as Vy);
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
    bild.kam.position.set(0, 6.6, 18.2);
    bild.kam.up.set(0, 1, 0);
    bild.kam.lookAt(0, 2.6, 1.8);
    bild.kam.updateMatrixWorld();
    r.ankomst.flyg(bild.kam);
    film.nu?.efter(vy, bild, r.t, dt);
  };
  return { v, vy, r, bild, hundar, steg, fore };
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

test('stjärnfallet: ingen skär i den andra, i kassen, i kamelen eller i sanden, och ingen hoppar i bilden', () => {
  const { r, hundar, bild } = s, varst = new Map<string, [number, number]>(), langst: Record<string, [number, number]> = {}, forr: Record<string, THREE.Vector3> = {};
  const notera = (vad: string, djup: number) => { if (djup > (varst.get(vad)?.[0] ?? -9)) varst.set(vad, [+djup.toFixed(2), +r.t.toFixed(2)]); };
  let bilder = 0;
  for (; !r.slut && r.t < 40; bilder++) {
    const innan = !!r.ankomst;
    s.steg(1 / 60);
    if (r.slut) break;
    const L = r.ankomst as unknown as { kassen: THREE.Object3D; kamel: { g: THREE.Object3D; hals: THREE.Object3D } } | null, H = L ? hundar : r.hundar, k = L ? L.kassen : r.packandet.kasse, kam = L ? bild.kam : r.kam;
    (L ? s.vy.rot : r.scen).updateMatrixWorld(true);
    H.forEach(({ f }) => f.g.updateMatrixWorld(true));
    const [a, b] = [H[liten].f, H[stor].f], mitt = (g: THREE.Object3D) => g.getWorldPosition(new V());
    // Ingen flyttar sig mer än vad farten tillåter. Klippet i mörkret är det enda undantaget.
    const nu: Record<string, THREE.Vector3> = { liten: a.g.position.clone(), stor: b.g.position.clone(), kasse: mitt(k), kamera: kam.position.clone() };
    if (innan === !!L) for (const [namn, q] of Object.entries(nu)) { const d = forr[namn] ? q.distanceTo(forr[namn]) * 60 : 0; if (d > (langst[namn]?.[0] ?? 0)) langst[namn] = [+d.toFixed(1), +r.t.toFixed(2)]; }
    for (const n of Object.keys(forr)) delete forr[n];
    Object.assign(forr, nu);
    if (bilder % 3) continue;
    if (r.t > TID.grepp + 0.9) {
      notera('Echo i kassen', inne(a.g, kassen(k)));
      notera('Kåda i kassen', inne(b.g, kassen(k)));
      notera('Echo i Kåda', inne(a.g, kroppen(b)));
      notera('Kåda i Echo', inne(b.g, kroppen(a)));
    }
    if (!L) continue;
    const t = r.t - TID.klipp;
    notera('kameran i sanden', 0.9 - (nu.kamera.y - yta(nu.kamera.x, nu.kamera.z)));
    for (const [namn, o] of [['Echo', a.g], ['Kåda', b.g], ['kassen', k]] as const) notera(`${namn} i sanden`, inne(o, (q) => yta(q.x, q.z) - q.y - 0.12, 9));
    if (t > LAND.spring) hundar.forEach(({ f }, i) => notera(`${HUNDAR[i].namn} i vattenskålen`, HUNDAR[i].kropp.radie + 0.75 - Math.hypot(f.g.position.x - oken.skalar[0].x, f.g.position.z - oken.skalar[0].z)));
    // Över kamelen: allt håller sig ovanför pucklarna och huvudet.
    const kamel = mitt(L.kamel.g), hals = mitt(L.kamel.hals);
    if (t > UPPE && t < NERE) for (const [namn, o] of [['Echo', a.g], ['Kåda', b.g], ['kassen', k]] as const) for (const q of [kamel, hals]) if (Math.hypot(mitt(o).x - q.x, mitt(o).z - q.z) < 2.3) notera(`${namn} i kamelen`, q.y + (q === kamel ? 2.1 : 1.3) - mitt(o).y);
  }
  expect(Object.fromEntries([...varst].filter(([, [djup]]) => djup > 0))).toEqual({});
  // Meter i sekunden. Stjärnan faller fort, och kameran följer med.
  const MEST: Record<string, number> = { liten: 46, stor: 46, kasse: 48, kamera: 62 };
  expect(Object.fromEntries(Object.entries(langst).filter(([namn, [fart]]) => fart > MEST[namn]))).toEqual({});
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
    expect([vy.film, film.nu, vy.rot.children.length, vy.bitar.length, gryning.nu]).toEqual([false, null, 0, 0, 1]);
    if (hoppa) expect(sekunder - hoppa).toBeLessThan(helt ? 0.1 : 3.2);
  }
  expect(NEDSLAG).toBeLessThan(UPPE);
}, 60000);
