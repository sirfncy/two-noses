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
const { Svartahalet, TID } = await import('../src/spelskarm/kontor/svartahalet');
const { LAND } = await import('../src/spelskarm/kontor/lonnfroet');
const { HUSEN, hushojd } = await import('../src/spelskarm/kontor/taken');
const { film } = await import('../src/spelskarm/kontor/film');
const { figur, Rorelse } = await import('../src/spelskarm/hund');

const V = THREE.Vector3, p = new V(), liten = HUNDAR.findIndex((k) => k.storlek === 'liten'), stor = 1 - liten;
const plats = (v: Varld) => JSON.stringify(v.hundar);

/** Kapitlet som scenen slutar i, och det lilla av bilden som landningen använder. Hundarna ritas med sina riktiga former. */
async function scenen(form = 16 / 9) {
  const v = await Varld.skapa(HUNDAR, kontoret), fjarran = new THREE.Group(), scen = new THREE.Scene();
  fjarran.add(...[0, 1, 2].map(() => new THREE.Mesh()));
  scen.fog = new THREE.Fog('#ffffff', 21, 50);
  const vy = { film: false, puff: () => {}, rot: new THREE.Group(), uppdatera: [], bitar: [], fjarran } as unknown as Varldsvy;
  const hundar = HUNDAR.map((k, i) => { const f = figur(k); return { f, ror: new Rorelse(f, k.ansikte.oron === 'hangande', i), hallning: {} as Partial<Parameters<InstanceType<typeof Rorelse>['steg']>[0]> }; });
  const bild = { scen, kam: new THREE.PerspectiveCamera(36, form, 0.5, 400), sol: new THREE.DirectionalLight(), luft: new THREE.HemisphereLight(), hundar } as unknown as Bilden;
  const fore = plats(v), r = new Svartahalet(HUNDAR, v, { varld: vy, skallar: () => {} } as unknown as Vy);
  /** En bild: reglerna, hundarnas vanliga rörelser, kameran och sist landningens eget. Precis som i spelet. */
  const steg = (dt: number) => {
    r.steg(dt, form * 1080, 1080);
    if (!r.ankomst) return;
    hundar.forEach((q, i) => {
      const h = v.hundar[i], { f, ror, hallning } = q;
      f.g.position.set(h.x, h.y, h.z);
      f.g.rotation.set(0, h.vinkel, 0, 'YXZ');
      ror.steg({ fart: Math.hypot(h.vx, h.vz) / 7, vy: h.vy, luft: !h.paMarken, ...hallning }, dt);
      q.hallning = {};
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
/** Avståndet till husens väggar och tak. Minus är inne i ett hus. */
const tillHus = (q: THREE.Vector3) => Math.min(...HUSEN.flatMap(({ hus }) => hus.map((h) => Math.max(Math.abs(q.x - h.x) - h.b / 2 - 0.75, Math.abs(q.z - h.z) - h.d / 2 - 0.75, q.y - hushojd(h)))));
type Farden = { farkost: { g: THREE.Object3D; kassen: THREE.Object3D }; duva: { g: THREE.Object3D } };

let s: Scenen;
beforeAll(async () => { s = await scenen(); });

test('svarta hålet: ingen skär i den andra, i kassen, i rotorn eller i ett hus, och ingen hoppar i bilden', () => {
  const { r, hundar, bild } = s, varst = new Map<string, [number, number]>(), langst: Record<string, [number, number]> = {}, forr: Record<string, THREE.Vector3> = {};
  const notera = (vad: string, djup: number) => { if (djup > (varst.get(vad)?.[0] ?? -9)) varst.set(vad, [+djup.toFixed(2), +r.t.toFixed(2)]); };
  let bilder = 0;
  for (; !r.slut && r.t < 40; bilder++) {
    const innan = !!r.ankomst;
    s.steg(1 / 60);
    if (r.slut) break;
    const L = r.ankomst as unknown as Farden | null, H = L ? hundar : r.hundar, far = L ? L.farkost : r.farkost, k = far.kassen, kam = L ? bild.kam : r.kam, t = r.t, u = t - TID.klipp, ute = !L || u > LAND.ut + 0.2;
    (L ? s.vy.rot : r.scen).updateMatrixWorld(true);
    H.forEach(({ f }) => f.g.updateMatrixWorld(true));
    const [a, b] = [H[liten].f, H[stor].f], mitt = (g: THREE.Object3D) => g.getWorldPosition(new V());
    // Ingen flyttar sig mer än vad farten tillåter. Klippet i ljuset är ett undantag, och när helikoptern dras ut och snärtar tillbaka.
    const toj = !L && t > TID.drar && t < TID.boing + 1.2, nu: Record<string, THREE.Vector3> = { kamera: kam.position.clone(), ...(ute && !toj ? { liten: mitt(a.g), stor: mitt(b.g), kasse: mitt(k) } : {}), ...(L && u > 2.3 && u < 6 ? { duva: mitt(L.duva.g) } : {}) };
    if (innan === !!L) for (const [namn, q] of Object.entries(nu)) { const d = forr[namn] ? q.distanceTo(forr[namn]) * 60 : 0; if (d > (langst[namn]?.[0] ?? 0)) langst[namn] = [+d.toFixed(1), +t.toFixed(2)]; }
    for (const n of Object.keys(forr)) delete forr[n];
    Object.assign(forr, nu);
    if (bilder % 3 || !ute || toj) continue;
    notera('Echo i kassen', inne(a.g, kassen(k)));
    notera('Kåda i kassen', inne(b.g, kassen(k)));
    notera('Echo i Kåda', inne(a.g, kroppen(b)));
    notera('Kåda i Echo', inne(b.g, kroppen(a)));
    // Rotorn är en skiva ovanför dem, och den ljusa väggen bakom sätena står kvar när de hoppar ut.
    const rotor = (q: THREE.Vector3) => { far.g.worldToLocal(q); return 0.08 - Math.abs(q.y - 3.44) - 9 * +(Math.hypot(q.x, q.z + 0.45) > 2.7); };
    const vagg = (q: THREE.Vector3) => { far.g.worldToLocal(q); return 0.1 - Math.abs(q.z + 0.74) - 9 * +(Math.hypot(q.x, q.y - 1.42) > 1.1); };
    const stolpar = (q: THREE.Vector3) => { far.g.worldToLocal(q); const f = (q.y - 1.28) / 1.02; return f < 0 || f > 1 ? -9 : 0.07 - Math.hypot(Math.abs(q.x) - 1.18 + 0.13 * f, q.z - 0.55 + 0.35 * f); };
    for (const [namn, o] of [['Echo', a.g], ['Kåda', b.g]] as const) (notera(`${namn} i rotorn`, inne(o, rotor)), notera(`${namn} i väggen`, inne(o, vagg)), notera(`${namn} i en stolpe`, inne(o, stolpar)));
    if (!L) {
      // Det som far förbi går aldrig in i helikoptern eller kameran.
      for (const { o, r: radie } of r.saker.saker) if (o.visible && t > TID.boing + 0.6) (notera('en sak vid kameran', 1.2 - o.position.distanceTo(nu.kamera)), notera('en sak vid helikoptern', 3 - Math.hypot(o.position.x, o.position.y - 1.4) - 9 * +(Math.abs(o.position.z) > 4)), expect(radie).toBeGreaterThan(4));
      continue;
    }
    for (const [namn, q, rum] of [['helikoptern', mitt(far.g), 3], ['kameran', nu.kamera, 0.8]] as const) notera(`${namn} vid ett hus`, rum - tillHus(q));
    notera('kameran i marken', 0.7 - nu.kamera.y);
    for (const [namn, o] of [['Echo', a.g], ['Kåda', b.g], ['kassen', k], ['helikoptern', far.g]] as const) notera(`${namn} i marken`, inne(o, (q) => -0.12 - q.y));
  }
  expect(Object.fromEntries([...varst].filter(([, [djup]]) => djup > 0))).toEqual({});
  // Meter i sekunden. Helikoptern faller fort och snurrar, och kameran följer med.
  const MEST: Record<string, number> = { liten: 46, stor: 46, kasse: 48, duva: 30, kamera: 62 };
  expect(Object.fromEntries(Object.entries(langst).filter(([namn, [fart]]) => fart > MEST[namn]))).toEqual({});
  expect(r.t).toBeGreaterThan(18);
  expect(r.t).toBeLessThan(28);
}, 60000);

test('helikoptern och kassen syns inte när spelet börjar, för då är de borta', async () => {
  for (const form of [16 / 9, 4 / 3]) {
    const q = await scenen(form);
    let sist = 0;
    while (!q.r.slut) {
      q.steg(1 / 60);
      const L = q.r.ankomst as unknown as Farden | null, u = q.r.t - TID.klipp;
      if (!L || u < LAND.slut - 0.1 || q.r.slut) continue;
      q.bild.kam.updateProjectionMatrix();
      q.bild.kam.updateMatrixWorld();
      q.vy.rot.updateMatrixWorld(true);
      const syns = (w: THREE.Vector3) => { w.project(q.bild.kam); return w.z < 1 && Math.abs(w.x) < 1 && Math.abs(w.y) < 1 ? 1 : -1; };
      expect(Math.max(inne(L.farkost.g, syns, 3), inne(L.farkost.kassen, syns, 3))).toBe(-1);
      sist++;
    }
    expect(sist).toBeGreaterThan(3);
  }
}, 60000);

test('scenen slutar med allt på sin plats, även när någon hoppar över den', async () => {
  for (const hoppa of [0, 3.2, TID.klipp + 2, TID.klipp + LAND.nere + 0.2]) for (const helt of hoppa ? [false, true] : [false]) {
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
    expect([vy.film, film.nu, vy.rot.children.length, vy.fjarran.children.length]).toEqual([false, null, 0, 3]);
    // Den som har bråttom ska inte behöva vänta länge.
    if (hoppa) expect(sekunder - hoppa).toBeLessThan(helt ? 0.1 : 3.6);
  }
}, 90000);
