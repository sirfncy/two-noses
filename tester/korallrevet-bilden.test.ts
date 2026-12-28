import { expect, test } from 'vitest';
import { visad } from './vyn';
import * as THREE from 'three';
import { lostaFore } from '../src/regler/bana';
import { havet } from '../src/regler/havet';
import { Kompis } from '../src/regler/kompis';
import { korallrevet as b, PLATS, ROCKAN, VALLAR } from '../src/varldar/korallrevet';
import { spelare, stall } from './spela';

/** Det som syns i Korallrevet: hundarna är kvar i bilden och skyms inte av stenen, varken på en bred skärm eller på en surfplatta. */
const { skapa, vidSkal } = spelare(b), alla = lostaFore(b, 2), SKARMAR = [['16:9', 1280, 720], ['4:3', 1024, 768]] as const;
const skarm = (w: number, h: number) => Object.assign(globalThis, { innerWidth: w, innerHeight: h });
/** Bilden från en plats i kapitlet, med två datorhundar. `mat` anropas var sjätte bildruta. */
async function film(losta: string[], z: number, sekunder: number, mat: (q: Awaited<ReturnType<typeof visad>>, v: Awaited<ReturnType<typeof skapa>>) => boolean) {
  const v = await skapa(vidSkal(2, [...alla, ...losta])), k = [new Kompis(true), new Kompis(true)];
  stall(v, 0, -1.5, z, 1), stall(v, 1, 1.5, z, 1);
  const q = await visad(v);
  for (let n = 0; n < sekunder * 60; n++) {
    q.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    if (n % 6) continue;
    q.scen.updateMatrixWorld(), q.kam.updateMatrixWorld();
    if (mat(q, v)) return v;
  }
  throw new Error('kom aldrig fram');
}
const p = new THREE.Vector3(), stralen = new THREE.Raycaster();
/** Hur långt ut mot kanten hunden är, från nosen till tassarna: 1 är kanten. */
const kanten = (kam: THREE.Camera, h: { x: number; y: number; z: number }) => Math.max(...[-0.3, 0.7].map((y) => (p.set(h.x, h.y + y, h.z).project(kam), Math.max(Math.abs(p.x), Math.abs(p.y)))));

test.each(SKARMAR)('stenvalven skymmer aldrig hundarna på rockans rygg, och de är kvar i bilden (%s)', async (_, w, h) => {
  skarm(w, h);
  const { revfarg } = await import('../src/spelskarm/havsfarg'), dolda: unknown[] = [], ute: unknown[] = [];
  let stenar: THREE.Object3D[] | null = null, knappar = 0;
  await film(['uppblast', 'maneten', 'krabban', 'strommen'], ROCKAN.z + 6, 40, ({ scen, kam }, v) => {
    const q = havet(v)!.revet.rockan!;
    if (!stenar) { const s: THREE.Object3D[] = []; scen.traverse((o) => { if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material === revfarg) s.push(o); }); expect((stenar = s).length).toBeGreaterThan(5); }
    if (q.fas !== 'simmar') return q.fas === 'klar';
    knappar += +(q.dags(0) || q.dags(1));
    v.hundar.forEach((hund, i) => {
      p.set(hund.x, hund.y + 0.4, hund.z).sub(kam.position);
      stralen.far = p.length() - 0.8;
      stralen.set(kam.position, p.normalize());
      if (stralen.intersectObjects(stenar!, false).length) dolda.push([i, Math.round(q.d)]);
      // Precis när rockan slår i vattnet täcker skummet bilden.
      if (q.d > 6 && Math.abs(q.d - ROCKAN.hopp[1]) > 3 && kanten(kam, hund) > 0.97) ute.push([i, Math.round(q.d)]);
    });
    return false;
  });
  expect(knappar).toBeGreaterThan(5);
  expect({ dolda, ute }).toEqual({ dolda: [], ute: [] });
});

test.each(SKARMAR)('när den lilla flyger som en ballong är den stora kvar i bilden (%s)', async (_, w, h) => {
  skarm(w, h);
  const ute: unknown[] = [];
  let hogst = 0;
  await film([], -174, 40, ({ kam }, v) => {
    const q = havet(v)!.revet.blas!;
    v.hundar.forEach((hund, i) => { if (kanten(kam, hund) > 1) ute.push(`${i ? 'den stora' : 'den lilla'} ${kanten(kam, hund).toFixed(2)}, den lilla på ${v.hundar[0].y.toFixed(1)}, ${v.hundar[0].z.toFixed(1)}, ${q.fas} ${q.lyfter} ${q.tid.toFixed(1)}`); });
    hogst = Math.max(hogst, v.hundar[0].y);
    if (v.hundar[0].y > 7) { const [x, y, z] = q.p.flote; if (kanten(kam, { x, y, z }) > 1) ute.push(['flötet', +kanten(kam, { x, y, z }).toFixed(2)]); }
    return q.fas === 'klar' && q.tid > 1;
  });
  expect(hogst).toBeGreaterThan(7);
  expect(ute).toEqual([]);
});

test.each(SKARMAR)('i jakten är hundarna stora i bilden, och både de och hajen syns hela vägen (%s)', async (_, w, h) => {
  skarm(w, h);
  const avstand: number[] = [], ute: unknown[] = [];
  let hajen = 0, bilder = 0;
  await film(['uppblast', 'maneten', 'krabban', 'strommen', 'rockan', 'tang0', 'tang1'], -556, 90, ({ kam }, v) => {
    const haj = havet(v)!.hajen!;
    v.hundar.forEach((hund, i) => { if (haj.fas !== 'slukar' && kanten(kam, hund) > 0.95) ute.push([i, haj.fas, Math.round(hund.z)]); });
    // Första sekunden kommer den ikapp långt bakifrån.
    if (haj.fas !== 'jagar' || haj.tid < 2) return haj.klar;
    bilder++;
    avstand.push(Math.min(...v.hundar.map((q) => p.set(q.x, q.y, q.z).distanceTo(kam.position))));
    p.set(haj.x, haj.y, haj.z - 1.2).project(kam);
    hajen += +(Math.max(Math.abs(p.x), Math.abs(p.y)) < 1);
    return false;
  });
  expect(ute).toEqual([]);
  expect(bilder).toBeGreaterThan(30);
  // Före ändringen var medelvärdet 35 meter.
  expect(avstand.reduce((s, q) => s + q, 0) / bilder).toBeLessThan(27);
  expect(hajen / bilder).toBeGreaterThan(0.95);
});

test('det som ritas i flera exemplar har plats för alla, även pärlorna och mässingslampan i ravinen', async () => {
  skarm(1280, 720);
  const fel = new Set<string>();
  let lampan = 0, framme = false;
  await film(['uppblast', 'maneten', 'krabban', 'strommen', 'rockan', 'tang0', 'tang1', 'tang2'], PLATS.springa + 8, 90, ({ scen }, v) => {
    scen.traverseVisible((o) => {
      const m = o as THREE.InstancedMesh;
      if (!m.isInstancedMesh) return;
      const plats = [m.instanceMatrix, m.instanceColor, ...Object.values(m.geometry.attributes)].filter((a) => a && (a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute).map((a) => a!.count);
      if (m.count > Math.min(...plats)) fel.add(`${m.count} av ${Math.min(...plats)}`);
      if (m.geometry.attributes.styrka) lampan = Math.max(lampan, m.count);
    });
    // Den som simmar fort är framme vid ubåten innan det hunnit ljusna. Då lyser lampan än, och pärlorna sitter i lyktan.
    if (!framme && v.hundar.every((q) => q.z < PLATS.springa - 6)) (framme = true), v.hundar.forEach((_, i) => stall(v, i as 0 | 1, i ? 1.5 : -1.5, PLATS.springa - 18, 1));
    return havet(v)!.ubat!.fas !== 'vantar';
  });
  expect([...fel]).toEqual([]);
  // Tre pärlor i lyktan och mässingslampan på en gång: det är då platserna räknas.
  expect(lampan).toBe(4);
});

test.each([...SKARMAR, ['liggande telefon', 844, 390]] as const)('knapparna vid båten sitter bredvid hundarna, aldrig på dem (%s)', async (_, w, h) => {
  skarm(w, h);
  const { skapa: ny, vidSkal: fran } = spelare(b), v = await ny(fran(1, [...lostaFore(b, 1)])), k = [new Kompis(true), new Kompis(true)], q = await visad(v), c = new THREE.Vector3(), kant = new THREE.Vector3();
  let bilder = 0, narmast = 9;
  for (let n = 0; n < 60 * 40; n++) {
    q.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    if (n % 6 || v.moment()?.id !== 'baten') continue;
    q.scen.updateMatrixWorld(), q.kam.updateMatrixWorld();
    q.scen.traverse((o) => {
      if (o.name !== 'batknapp' || !o.visible || o.scale.x < 0.3) return;
      bilder++;
      const matt = (o.getWorldPosition(c), kant.copy(c).add(new THREE.Vector3(0.8, 0, 0).applyQuaternion(q.kam.quaternion)), c.project(q.kam), kant.project(q.kam), Math.hypot((kant.x - c.x) * w, (kant.y - c.y) * h));
      for (const i of [0, 1]) for (const y of [0.45, 0.9]) {
        const d = (p.set(0, y, 0.2), q.hundar[i].f.g.localToWorld(p), p.project(q.kam), Math.hypot((p.x - c.x) * w, (p.y - c.y) * h));
        narmast = Math.min(narmast, d / matt);
      }
    });
  }
  expect(bilder).toBeGreaterThan(10);
  expect(narmast).toBeGreaterThan(1);
});

test.each(VALLAR.map((q) => [q.id, q] as const))('klippväggen slutar där algerna börjar, utan ett lock som sticker upp: %s', async (_, vall) => {
  const { vallform } = await import('../src/spelskarm/revform'), g = vallform(vall), P = g.attributes.position, Y = g.attributes.yta, index = g.index, h = [0, 1, 2].map(() => new THREE.Vector3());
  let lock = 0;
  for (let i = 0, n = index ? index.count : P.count; i < n; i += 3) {
    const nr = [i, i + 1, i + 2].map((q) => (index ? index.getX(q) : q));
    if (nr.some((q) => Y.getX(q) > 1.5)) continue;
    nr.forEach((q, k) => h[k].fromBufferAttribute(P, q));
    const ut = h[1].clone().sub(h[0]).cross(p.copy(h[2]).sub(h[0])), yta = ut.length() / 2;
    // Bara det som ligger platt uppe vid kanten: resten av väggen har också små hyllor.
    if (yta > 0 && Math.abs(ut.y) / (yta * 2) > 0.93 && Math.min(...h.map((q) => q.y)) > vall.topp * 0.4) lock += yta;
  }
  // Förr var det 1,6 till 3 kvadratmeter på murarna och 5 till 8 på ryggarna i ravinen, som är knöliga.
  expect(lock).toBeLessThan(vall.knolar ? 4 : 1);
});
