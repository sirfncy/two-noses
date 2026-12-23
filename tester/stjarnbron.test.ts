import { beforeAll, expect, test } from 'vitest';
import * as THREE from 'three';
import { HUNDAR } from '../src/karaktarer';
import { Varld } from '../src/regler/varld';
import type { Bilden } from '../src/spelskarm/kapitelvy';
import type { Varldsvy } from '../src/spelskarm/varldsvy';
import type { Vy } from '../src/spelskarm/vy';
import { kontoret } from '../src/varldar/kontoret';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
const { Stjarnbron, TID } = await import('../src/spelskarm/kontor/stjarnbron');
const { LAND } = await import('../src/spelskarm/kontor/landning');
const { HUSEN, hushojd } = await import('../src/spelskarm/kontor/taken');
const { film } = await import('../src/spelskarm/kontor/film');
const { figur, Rorelse } = await import('../src/spelskarm/hund');

const V = THREE.Vector3, p = new V(), liten = HUNDAR.findIndex((k) => k.storlek === 'liten'), stor = 1 - liten;
const plats = (v: Varld) => JSON.stringify(v.hundar);

/** Kapitlet som scenen slutar i, och det lilla av bilden som landningen använder. Hundarna ritas med sina riktiga former. */
async function scenen() {
  const v = await Varld.skapa(HUNDAR, kontoret), fjarran = new THREE.Group(), scen = new THREE.Scene();
  fjarran.add(...[0, 1, 2].map(() => new THREE.Mesh()));
  scen.fog = new THREE.Fog('#ffffff', 21, 50);
  const vy = { film: false, puff: () => {}, rot: new THREE.Group(), uppdatera: [], bitar: [], fjarran } as unknown as Varldsvy;
  const hundar = HUNDAR.map((k, i) => { const f = figur(k); return { f, ror: new Rorelse(f, k.ansikte.oron === 'hangande', i), hallning: {} as Partial<Parameters<InstanceType<typeof Rorelse>['steg']>[0]> }; });
  const bild = { scen, kam: new THREE.PerspectiveCamera(36, 16 / 9, 0.5, 400), sol: new THREE.DirectionalLight(), luft: new THREE.HemisphereLight(), hundar } as unknown as Bilden;
  const fore = plats(v), r = new Stjarnbron(HUNDAR, v, { varld: vy, skallar: () => {} } as unknown as Vy);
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
    bild.kam.position.set(0, 8.5, 17);
    bild.kam.up.set(0, 1, 0);
    bild.kam.lookAt(0, 0.9, 1.3);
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
  const b = (f.kropp as THREE.Object3D).children.find((m): m is THREE.Mesh => m instanceof THREE.Mesh && !m.userData.kontur)!, box = (b.geometry.computeBoundingBox(), b.geometry.boundingBox!), c = box.getCenter(new V()), h = box.getSize(new V()).multiplyScalar(0.5);
  return (q: THREE.Vector3) => { b.worldToLocal(q).sub(c); return (1 - Math.hypot(q.x / h.x, q.y / h.y, q.z / h.z)) * Math.min(h.x, h.y, h.z); };
};
/** Avståndet till husens väggar och tak. Minus är inne i ett hus. */
const tillHus = (q: THREE.Vector3) => Math.min(...HUSEN.flatMap(({ hus }) => hus.map((h) => Math.max(Math.abs(q.x - h.x) - h.b / 2 - 0.75, Math.abs(q.z - h.z) - h.d / 2 - 0.75, q.y - hushojd(h)))));

let s: Scenen;
beforeAll(async () => { s = await scenen(); });

test('stjärnbron: ingen skär i den andra, i kassen, i duvan eller i ett hus, och ingen hoppar i bilden', () => {
  const { r, hundar, bild } = s, varst = new Map<string, [number, number]>(), langst: Record<string, [number, number]> = {}, forr: Record<string, THREE.Vector3> = {};
  const notera = (vad: string, djup: number) => { if (djup > (varst.get(vad)?.[0] ?? -9)) varst.set(vad, [+djup.toFixed(2), +r.t.toFixed(2)]); };
  let bilder = 0;
  for (; !r.slut && r.t < 40; bilder++) {
    const innan = !!r.ankomst;
    s.steg(1 / 60);
    if (r.slut) break;
    const L = r.ankomst as unknown as { kassen: THREE.Object3D; duva: { g: THREE.Object3D } } | null, H = L ? hundar : r.hundar, k = L ? L.kassen : r.packandet.kasse, kam = L ? bild.kam : r.kam;
    (L ? s.vy.rot : r.scen).updateMatrixWorld(true);
    H.forEach(({ f }) => f.g.updateMatrixWorld(true));
    const [a, b] = [H[liten].f, H[stor].f], mitt = (g: THREE.Object3D) => g.getWorldPosition(new V());
    // Ingen flyttar sig mer än vad farten tillåter, varken hund, kasse, duva eller kamera. Klippet i molnen är det enda undantaget.
    const nu: Record<string, THREE.Vector3> = { liten: a.g.position.clone(), stor: b.g.position.clone(), kasse: mitt(k), kamera: kam.position.clone(), ...(L ? { duva: mitt(L.duva.g) } : {}) };
    if (innan === !!L) for (const [namn, q] of Object.entries(nu)) { const d = forr[namn] ? q.distanceTo(forr[namn]) * 60 : 0; if (d > (langst[namn]?.[0] ?? 0)) langst[namn] = [+d.toFixed(1), +r.t.toFixed(2)]; }
    for (const n of Object.keys(forr)) delete forr[n];
    Object.assign(forr, nu);
    if (bilder % 3) continue;
    const tagen = r.t > TID.grepp + 0.9, efterat = r.t > TID.klipp + LAND.studs;
    if (tagen) {
      notera('Echo i kassen', inne(a.g, kassen(k)));
      notera('Kåda i kassen', inne(b.g, kassen(k)));
      notera('Echo i Kåda', inne(a.g, kroppen(b)));
      notera('Kåda i Echo', inne(b.g, kroppen(a)));
    }
    if (L) {
      if (!efterat) notera('duvan i Echo', inne(L.duva.g, kroppen(a))), notera('duvan i Kåda', inne(L.duva.g, kroppen(b)));
      if (r.t > TID.klipp + 0.4) for (const [namn, q, rum] of [['Echo', nu.liten, 1.1], ['Kåda', nu.stor, 1.3], ['kassen', nu.kasse, 1.3], ['duvan', nu.duva, 0.9], ['kameran', nu.kamera, 0.8]] as const) notera(`${namn} vid ett hus`, rum - tillHus(q));
      notera('kameran i marken', 0.7 - nu.kamera.y);
      for (const [namn, f] of [['Echo', a], ['Kåda', b]] as const) notera(`${namn} i marken`, inne(f.g, (q) => -0.02 - q.y));
    }
  }
  expect(Object.fromEntries([...varst].filter(([, [djup]]) => djup > 0))).toEqual({});
  // Meter i sekunden. Echo gör en kullerbytta, kassen svingar runt Kåda och kameran åker runt dem.
  const MEST: Record<string, number> = { liten: 38, stor: 24, kasse: 42, duva: 24, kamera: 48 };
  expect(Object.fromEntries(Object.entries(langst).filter(([namn, [fart]]) => fart > MEST[namn]))).toEqual({});
  expect(r.t).toBeGreaterThan(18);
  expect(r.t).toBeLessThan(28);
}, 60000);

test('scenen slutar med allt på sin plats, även när någon hoppar över den', async () => {
  for (const hoppa of [0, 3.2, TID.klipp + 2, TID.klipp + LAND.studs + 0.2]) for (const helt of hoppa ? [false, true] : [false]) {
    const q = await scenen(), { v, vy, r, fore } = q;
    let sekunder = 0, hoppat = false;
    for (; sekunder < 45 && !r.slut; sekunder += 1 / 60) {
      q.steg(1 / 60);
      if (hoppa && !hoppat && r.t > hoppa) (hoppat = true), r.hoppa(helt);
    }
    expect(r.slut).toBe(true);
    r.stang();
    expect(plats(v)).toBe(fore);
    expect([vy.film, film.nu, vy.rot.children.length, vy.fjarran.children.length]).toEqual([false, null, 0, 3]);
    // Den som har bråttom ska inte behöva vänta länge.
    if (hoppa) expect(sekunder - hoppa).toBeLessThan(helt ? 0.1 : 3.2);
  }
}, 60000);
