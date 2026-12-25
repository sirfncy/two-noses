import * as THREE from 'three';
import type { Klot } from '../karaktarer/typ';
import { boll, farga, ihop, malat, ror, slump } from './former';
import { kropp, manga, ogonen, rena } from './gardsdjur';
import type { Varldsvy } from './varldsvy';

/** Myrorna i Trädgården går på rad genom gräset. De som går åt höger bär hem löv och kronblad, och de andra går tillbaka efter mer. De är bara för ögat: de väjer för hundarna och hoppar till när någon skäller. */
const ANTAL = 26, FART = [1, 1.3], BREDVID = 0.36, SKALL = 7;
/** Stigarna, från vänster till höger. Bara den som är närmast hundarna ritas. */
const STIGAR: [number, number][][] = [
  // Mellan vattenskålen och dörren i det höga gräset.
  [[-15.6, -97.2], [-10.5, -96.6], [-6, -95.4], [-1.5, -96.3], [2.6, -95.6], [6, -94.4], [10.2, -94.6], [15.6, -93.6]],
  // Förbi grodan, gungbrädan och tornet.
  [[-15.6, -317], [-11, -317.9], [-6.5, -318.2], [-3.2, -320.4], [0, -323.2], [3.4, -325.4], [7.5, -326], [11.5, -326.6], [15.6, -325.8]],
];
const LOV = ['#7cc24a', '#ff9ac0', '#8fd052', '#ffd257', '#6cb54a', '#b9e06a', '#ffa86a'], BEN = '#43211c';

/** En myra: stor bakkropp, smal midja och runda ögon. Tittar åt +z. */
function myra() {
  const lista: Klot[] = [[[0, 0.25, -0.17], [0, 0.29, -0.33], 0.1, 0.13, 0.02], [[0, 0.22, -0.03], [0, 0.24, 0.08], 0.062, 0.072, 0.04], [[0, 0.31, 0.23], [0, 0.31, 0.27], 0.12, 0.115, 0.03]];
  const g = kropp(lista, 0.05, (_x, y, z) => (z < -0.12 ? (Math.abs(z + 0.3) < 0.035 ? '#d98a55' : y > 0.33 ? '#a4533a' : '#7c3a2c') : z > 0.14 ? (y > 0.36 ? '#b7633f' : '#9a4c35') : '#8a4231'));
  const sprot = [-1, 1].flatMap((s) => [rena(ror([[s * 0.04, 0.4, 0.29], [s * 0.1, 0.54, 0.33], [s * 0.14, 0.52, 0.48]], 0.013, BEN, 5, 4), false), rena(boll(0.026, BEN, 5).translate(s * 0.14, 0.52, 0.48), false)]);
  return ihop([g, ...sprot, ...ogonen(0.066, 0.345, 0.335, 0.043)]);
}
/** Tre av de sex benen. De två halvorna går i otakt. */
const benen = (halva: number) => ihop([-1, 1].flatMap((s) => [0, 1, 2].filter((n) => (n + (s > 0 ? 0 : 1)) % 2 === halva).map((n) => ror([[s * 0.05, 0.2, -0.05 + n * 0.07], [s * 0.18, 0.31, -0.13 + n * 0.16], [s * 0.29, 0.01, -0.2 + n * 0.24]], 0.02, BEN, 4, 4))));
/** En avbiten bit av ett löv, som bärs på högkant. */
function lovbit() {
  const kant = new THREE.CatmullRomCurve3([[-0.24, 0], [-0.31, 0.2], [-0.18, 0.43], [0.04, 0.53], [0.27, 0.42], [0.2, 0.27], [0.33, 0.13], [0.2, 0], [0, -0.05]].map(([x, y]) => new THREE.Vector3(x, y, 0)), true).getPoints(30).slice(0, -1);
  const blad = rena(farga(new THREE.ExtrudeGeometry(new THREE.Shape(kant.map((q) => new THREE.Vector2(q.x, q.y))), { depth: 0.04, bevelEnabled: false }).translate(0, 0, -0.02), (_x, y) => (y > 0.3 ? '#ffffff' : '#e4e4e4')));
  const adra = (p: [number, number][], r: number) => [-1, 1].map((s) => rena(ror(p.map(([x, y]) => [x, y, s * 0.02]), r, '#c2c2c2', 5, 4), false));
  return ihop([blad, ...adra([[-0.05, -0.04], [-0.03, 0.25], [0.05, 0.47]], 0.014), ...adra([[-0.04, 0.16], [-0.14, 0.24], [-0.21, 0.27]], 0.009), ...adra([[-0.02, 0.27], [0.08, 0.31], [0.15, 0.37]], 0.009)]).rotateY(-Math.PI / 2);
}

/** Så långt bort syns myrorna, i meter från hundarna. De växer fram, så att de aldrig dyker upp. */
const SYNS = 20;
export function myrorna(vy: Varldsvy) {
  const stigar = STIGAR.map((p) => { const c = new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x, 0, z))); return { p: c.getSpacedPoints(240), l: c.getLength(), z: p.reduce((a, q) => a + q[1], 0) / p.length }; });
  const g = new THREE.Group(), djur = manga(vy, myra(), ANTAL, 0.02), lov = manga(vy, lovbit(), ANTAL / 2, 0.02, LOV), ben = [0, 1].map((h) => new THREE.InstancedMesh(benen(h), malat, ANTAL));
  lov.m.castShadow = false;
  for (const m of [djur.m, djur.k, lov.m, lov.k, ...ben]) (m.frustumCulled = false), g.add(m);
  vy.rot.add(g);
  const o = new THREE.Object3D(), del = new THREE.Object3D(), jag = Array.from({ length: ANTAL }, () => ({ x: 0, z: 0, ut: [0, 0], v: 0, hopp: 9, ny: true }));
  const skallare = vy.v.hundar[vy.v.med('skall')];
  o.add(del);
  let vilken = -1, sett = skallare.antalFormaga;
  vy.uppdatera.push((t, dt) => {
    const { hundar, tunga } = vy.v, mitt = (hundar[0].z + hundar[1].z) / 2, n = stigar.findIndex((s) => Math.abs(s.z - mitt) < SYNS), S = stigar[n], vuxen = S ? Math.min(1, (SYNS - Math.abs(S.z - mitt)) / 4) : 0;
    g.visible = !!S;
    const skall = skallare.antalFormaga !== sett;
    sett = skallare.antalFormaga;
    if (!S) return;
    if (n !== vilken) jag.forEach((q) => (q.ny = true));
    vilken = n;
    // Allt de går runt: hundarna och det som går att putta.
    const vagen: [number, number, number][] = [...hundar.flatMap((h, i): [number, number, number][] => (h.y < 1 ? [[h.x, h.z, vy.v.typer[i].kropp.radie + 0.8]] : [])), ...tunga.filter((q) => Math.abs(q.z - S.z) < 6).map((q): [number, number, number] => [q.x, q.z, q.t.r + 0.55])];
    jag.forEach((q, i) => {
      const hem = i % 2 === 0, k = i >> 1, mellan = S.l / (ANTAL / 2), gatt = (t * FART[hem ? 0 : 1] + (k + slump(k, hem ? 3 : 4) * 0.45 + (hem ? 0 : 0.5)) * mellan) % S.l, s = hem ? gatt : S.l - gatt;
      const u = Math.min(239.99, (s / S.l) * 240), a = S.p[Math.floor(u)], b = S.p[Math.floor(u) + 1], f = u % 1, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, sida = (hem ? 1 : -1) * BREDVID;
      const x = a.x + (b.x - a.x) * f + nx * sida, z = a.z + (b.z - a.z) * f + nz * sida;
      // Den som får en hund i vägen går runt den, på samma sida som sin egen rad.
      let ux = 0, uz = 0;
      for (const [hx, hz, r] of vagen) {
        const dx = x - hx, dz = z - hz, d = Math.hypot(dx, dz);
        if (d >= r) continue;
        const [ex, ez] = d > 0.25 ? [dx / d, dz / d] : [nx * Math.sign(sida), nz * Math.sign(sida)];
        (ux += ex * (r - d)), (uz += ez * (r - d));
      }
      const mjukt = q.ny ? 1 : Math.min(1, dt * 9);
      q.ut[0] += (ux - q.ut[0]) * mjukt;
      q.ut[1] += (uz - q.ut[1]) * mjukt;
      const px = x + q.ut[0], pz = z + q.ut[1], gick = Math.hypot(px - q.x, pz - q.z), byt = q.ny || gick > 2, till = byt ? Math.atan2((hem ? 1 : -1) * (b.x - a.x), (hem ? 1 : -1) * (b.z - a.z)) : Math.atan2(px - q.x, pz - q.z);
      if (byt) q.v = till;
      else if (gick > dt * 0.2) q.v += Math.atan2(Math.sin(till - q.v), Math.cos(till - q.v)) * Math.min(1, dt * 10);
      Object.assign(q, { x: px, z: pz, ny: false });
      // Ju längre bort de är, desto senare hoppar de, som en våg genom raden.
      const fran = Math.hypot(skallare.x - px, skallare.z - pz);
      if (skall && fran < SKALL) q.hopp = -fran / 14;
      q.hopp += dt;
      const h = q.hopp > 0 && q.hopp < 0.42 ? q.hopp / 0.42 : 0, upp = 4 * h * (1 - h), fas = t * (hem ? 15 : 19) + i * 1.9, ute = Math.min(1, s / 1.2, (S.l - s) / 1.2);
      o.position.set(px, upp * 0.6 + Math.abs(Math.sin(fas)) * 0.016, pz);
      o.rotation.set(-upp * 0.35, q.v + Math.sin(fas) * 0.06, 0, 'YXZ');
      o.scale.setScalar(Math.max(0.001, ute * vuxen) * (1.12 + slump(i, 7) * 0.22));
      del.position.set(0, 0, 0);
      del.rotation.set(0, 0, 0);
      o.updateMatrixWorld();
      djur.m.setMatrixAt(i, o.matrixWorld);
      ben.forEach((m, j) => {
        const sv = Math.sin(fas + j * Math.PI);
        del.rotation.y = h ? 0 : sv * 0.24;
        del.position.y = h ? 0 : Math.max(0, Math.cos(fas + j * Math.PI)) * 0.035;
        o.updateMatrixWorld();
        m.setMatrixAt(i, del.matrixWorld);
      });
      if (!hem) return;
      // Lövet vajar som ett segel och far lite högre än myran när den hoppar till.
      del.position.set(0, 0.43 + upp * 0.3, 0.2);
      del.rotation.set(0.12 + Math.sin(fas * 0.5) * 0.05, 0, Math.sin(t * 2.2 + i) * 0.13);
      o.updateMatrixWorld();
      lov.m.setMatrixAt(k, del.matrixWorld);
    });
    for (const m of [djur.m, lov.m, ...ben]) m.instanceMatrix.needsUpdate = true;
  });
}
