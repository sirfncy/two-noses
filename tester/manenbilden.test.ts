import { expect, test } from 'vitest';
import { visad } from './vyn';
import * as THREE from 'three';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import type { Rymd } from '../src/regler/rymd';
import type { Varld } from '../src/regler/varld';
import { manen, RAVINEN } from '../src/varldar/manen';
import { spelare } from './spela';

/** Det som syns på månen: kameran har alltid kvar båda hundarna, och varken den, sakerna eller knapparna byter plats tvärt. */
const { skapa, vidSkal } = spelare(manen), R = (v: Varld) => v.egna as Rymd, alla = lostaFore(manen, manen.skalar.length - 1);
const fore = (id: string, skal: number) => skapa(vidSkal(skal, alla.slice(0, alla.includes(id) ? alla.indexOf(id) : undefined)));

test('knappen bleknar där den är och kommer fram på nästa ställe, den hoppar aldrig dit', async () => {
  const { Handlingsknapp } = await import('../src/spelskarm/symbol'), k = new Handlingsknapp('skall'), p = new THREE.Vector3(), forr = new THREE.Vector3();
  let langst = 0, nyss = 0;
  for (let n = 0; n < 240; n++) {
    k.g.position.set(n < 120 ? 0 : 6, 2, 0);
    k.rita(n / 60, 1 / 60, true);
    k.g.updateMatrixWorld();
    k.g.children[0].getWorldPosition(p);
    if (nyss > 0.05 && k.g.visible) langst = Math.max(langst, p.distanceTo(forr));
    nyss = k.g.visible ? k.g.scale.x : 0;
    forr.copy(p);
  }
  expect(langst).toBeLessThan(0.3);
  expect([k.g.visible, k.g.scale.x > 0.95, Math.abs(p.x - 6) < 0.1]).toEqual([true, true, true]);
});

/** Var i bilden hunden syns: 0 är mitten och 1 kanten, åt sidan och på höjden. */
const kanten = (kam: THREE.Camera, h: { x: number; y: number; z: number }) => { const p = new THREE.Vector3(h.x, h.y + 0.4, h.z).project(kam); return Math.max(Math.abs(p.x), Math.abs(p.y)); };
type Plats = [x: number, y: number, z: number];
const satt = (v: Varld, platser: [Plats, Plats]) => platser.forEach(([x, y, z], i) => Object.assign(v.hundar[i], { x, y, z, vx: 0, vy: 0, vz: 0, paMarken: y > -0.1 }));

test.each<[vad: string, id: string, skal: number, platser: [Plats, Plats]]>([
  ['vid fyren, när Echo är långt före', 'fyren', 4, [[-2.4, 4.9, -433.8], [3.5, 0, -421.6]]],
  ['på hoppbanan, när Echo har fallit djupt', 'hoppbanan', 2, [[-1, -5.4, -70.5], [3.7, 0.5, -80.2]]],
  ['vid hoppbanans början, när Kåda har fallit djupt', 'hoppbanan', 2, [[-0.6, 0, -73], [-2.1, -6, -70.6]]],
  ['vid landaren, när Kåda går långt åt sidan', 'landaren', 0, [[5.1, 2.5, 445.5], [-13.5, 0, 451.7]]],
])('båda hundarna är kvar i bilden %s', async (_, id, skal, platser) => {
  const v = await fore(id, skal), b = await visad(v);
  if (id === 'fyren') R(v).krafter.flyg[0] = { typ: 'fyr', t: 0, fran: [0, 0, 0] } as never;
  satt(v, platser);
  // Den som har fallit djupt är på väg upp i virveln.
  if (id === 'hoppbanan') { const i = platser[0][1] < -3 ? 0 : 1; R(v).hopp.natt = 1; R(v).virvel[i] = { t: 1, fran: platser[i], ner: [platser[i][0], platser[i][2]], till: () => [0, 0, -77] } as never; }
  for (let n = 0; n < 180; n++) b.rita();
  expect(v.hundar.map((h) => +kanten(b.kam, h).toFixed(2)).filter((q) => q > 0.95)).toEqual([]);
}, 60000);

/** Det största rycket kameran gör: så mycket ändras farten mellan två bildrutor, i meter per ruta. */
async function kamerarycket(v: Varld, steg: number, var_: (f: number) => [Plats, Plats]) {
  const b = await visad(v), forr = new THREE.Vector3(), fart = new THREE.Vector3(), nu = new THREE.Vector3();
  satt(v, var_(0));
  for (let n = 0; n < 200; n++) b.rita();
  forr.copy(b.kam.position);
  let varst = 0;
  for (let n = 0; n < steg; n++) {
    satt(v, var_(n / steg));
    (R(v) as { antal: number }).antal++;
    b.rita();
    nu.copy(b.kam.position).sub(forr);
    varst = Math.max(varst, nu.distanceTo(fart));
    fart.copy(nu), forr.copy(b.kam.position);
  }
  return varst;
}
test('kameran backar inte till början av hoppbanan när Echo kommer över först', async () => {
  const v = await fore('hoppbanan', 2);
  expect(await kamerarycket(v, 200, (f) => [[1.5, 0.3, RAVINEN.bak + 6 - 12 * f], [3.9, 0.5, RAVINEN.bak + 5]])).toBeLessThan(0.15);
}, 60000);
test('kameran rycker inte när båda har trillat och den ena kommer upp före den andra', async () => {
  const v = await fore('stenarna', 4);
  expect(await kamerarycket(v, 120, (f) => [[-1.5, -2.5 + 3 * f, -441], [1.6, -2.2, -427]])).toBeLessThan(0.15);
}, 60000);

/** Spelar med datorns hundar och letar efter det som flyttar sig tvärt i bild: tassar, stenar och annat som inte är en hund. */
async function hopparTill(v: Varld, sekunder: number, klart: (v: Varld) => boolean) {
  const b = await visad(v), k = [new Kompis(true), new Kompis(true)], forr = new Map<THREE.Object3D, { p: THREE.Vector3; q: THREE.Quaternion; d: number; n: number }>(), p = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Quaternion(), fel: string[] = [], hund = new Set<THREE.Object3D>();
  // Hunden och ringen under den, som ligger på det som finns där under.
  b.hundar.forEach((h) => [h.f.g, h.m, h.ring.g].forEach((g) => g.traverse((o) => void hund.add(o))));
  for (let n = 0; n * INST.steg < sekunder && !klart(v); n++) {
    b.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    b.scen.traverseVisible((o) => {
      if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || hund.has(o) || o.userData.kontur || o.renderOrder) return;
      o.matrixWorld.decompose(p, q, s);
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const f = forr.get(o), d = f && f.n === n - 1 ? p.distanceTo(f.p) : 0, stor = s.x * o.geometry.boundingSphere!.radius;
      const vrids = f && f.n === n - 1 && o.geometry.type === 'BufferGeometry' ? q.angleTo(f.q) : 0;
      if (f && f.n === n - 1 && f.d >= 0 && stor > 0.15 && stor < 20 && (d - f.d > 0.8 || vrids > 1) && p.distanceTo(b.kam.position) < 40) fel.push(`${(n * INST.steg).toFixed(1)} s: ${(d - f.d).toFixed(1)} m, ${vrids.toFixed(1)} rad vid ${p.toArray().map((w) => w.toFixed(1))}`);
      forr.set(o, { p: p.clone(), q: q.clone(), d: f && f.n === n - 1 ? d : -1, n });
    });
  }
  return { fel, klart: klart(v) };
}
test('stenen på Kådas rygg, tassen på nästa sten och allt annat byter aldrig plats tvärt', async () => {
  const vippan = await hopparTill(await fore('lyktan', 1), 60, (v) => R(v).vakna.has('lyktan')), hoppen = await hopparTill(await fore('hoppbanan', 2), 14, () => false);
  expect({ ...vippan, hoppen: hoppen.fel }).toEqual({ fel: [], klart: true, hoppen: [] });
}, 120000);
