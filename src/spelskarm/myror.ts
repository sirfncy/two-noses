import * as THREE from 'three';
import { INST } from '../installningar';
import type { Klot } from '../karaktarer/typ';
import { boll, farga, ihop, malat, ror, slump } from './former';
import { Spridaren } from '../regler/spridaren';
import { MYRSTIGAR, pastigen, stigen } from '../regler/myror';
import { kropp, manga, ogonen, rena } from './gardsdjur';
import { Ring } from './ringar';
import type { Varldsvy } from './varldsvy';

/** Myrorna i Trädgården går på rad genom gräset. De som går åt höger bär hem löv och kronblad, och de andra går tillbaka efter mer. De väjer för hundarna och hoppar till när någon skäller. Fyra av dem bär på ett ben, se `src/regler/myror.ts`. */
const ANTAL = 26, BAR = 4, FART = [1, 1.3], BREDVID = 0.36, SKALL = 7;
const LOV = ['#7cc24a', '#ff9ac0', '#8fd052', '#ffd257', '#6cb54a', '#b9e06a', '#ffa86a'], BEN = '#43211c';

/** En myra: stor bakkropp, smal midja och runda ögon. Tittar åt +z. Den grova är för långt håll, då den ändå bara är några streck i bilden. */
function myra(grov = false) {
  const lista: Klot[] = [[[0, 0.25, -0.17], [0, 0.29, -0.33], 0.1, 0.13, 0.02], [[0, 0.22, -0.03], [0, 0.24, 0.08], 0.062, 0.072, 0.04], [[0, 0.31, 0.23], [0, 0.31, 0.27], 0.12, 0.115, 0.03]];
  const g = kropp(lista, grov ? 0.085 : 0.05, (_x, y, z) => (z < -0.12 ? (Math.abs(z + 0.3) < 0.035 ? '#d98a55' : y > 0.33 ? '#a4533a' : '#7c3a2c') : z > 0.14 ? (y > 0.36 ? '#b7633f' : '#9a4c35') : '#8a4231'));
  const sprot = [-1, 1].flatMap((s) => [rena(ror([[s * 0.04, 0.4, 0.29], [s * 0.1, 0.54, 0.33], [s * 0.14, 0.52, 0.48]], 0.013, BEN, 5, 4), false), rena(boll(0.026, BEN, 5).translate(s * 0.14, 0.52, 0.48), false)]);
  return ihop([g, ...(grov ? [] : sprot), ...ogonen(0.066, 0.345, 0.335, 0.043)]);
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
/** Så långt från kameran är en myra så liten att den grova formen räcker, och konturen är tunnare än en punkt på skärmen. Så är det bara när hundarna är långt ifrån varandra. */
const LANGTBORT = 32;
export function myrorna(vy: Varldsvy) {
  const stigar = MYRSTIGAR.map(stigen), bar = vy.v.egna instanceof Spridaren ? vy.v.egna.myror : null;
  const fin = myra(), grov = myra(true), g = new THREE.Group(), djur = manga(vy, fin, ANTAL + BAR, 0.02), lov = manga(vy, lovbit(), ANTAL / 2, 0.02, LOV), ben = [0, 1].map((h) => new THREE.InstancedMesh(benen(h), malat, ANTAL + BAR));
  lov.m.castShadow = false;
  for (const m of [djur.m, djur.k, lov.m, lov.k, ...ben]) (m.frustumCulled = false), g.add(m);
  vy.rot.add(g);
  const o = new THREE.Object3D(), del = new THREE.Object3D(), jag = Array.from({ length: ANTAL }, () => ({ x: 0, z: 0, ut: [0, 0], v: 0, hopp: 9, ny: true }));
  const skallare = vy.v.hundar[vy.v.med('skall')];
  o.add(del);
  // Ringen under benet visar vem som kan få dem att tappa det: ett tryck på skallet.
  const ring = new Ring(0.95, 'skall', 'klick');
  ring.g.position.y = 0.03;
  g.add(ring.g);
  let barv = 0, barhopp = 9;
  vy.egenplats = (vad, n) => (bar && vad === 'godis' && n === bar.nr ? (bar.tappat < 0 ? [bar.ben[0], bar.ben[1] + Math.abs(Math.sin(bar.s * 9)) * 0.03, bar.ben[2], barv + Math.PI / 2] : bar.ben) : null);
  const satt = (i: number, fas: number, stilla: boolean) => {
    o.updateMatrixWorld();
    djur.m.setMatrixAt(i, o.matrixWorld);
    ben.forEach((m, j) => {
      const sv = Math.sin(fas + j * Math.PI);
      del.rotation.y = stilla ? 0 : sv * 0.24;
      del.position.y = stilla ? 0 : Math.max(0, Math.cos(fas + j * Math.PI)) * 0.035;
      o.updateMatrixWorld();
      m.setMatrixAt(i, del.matrixWorld);
    });
  };
  /** De fyra under benet. Tappar de det springer de runt och letar innan de skyndar sig hem. */
  const bararna = (t: number, dt: number, vuxen: number, skall: boolean) => {
    const q = bar!, { x, z, dx, dz } = pastigen(q.stig, q.s), hall = Math.atan2(dx, dz) + (q.fart < 0 ? Math.PI : 0), yr = q.tappat < 0 ? 0 : Math.min(1, q.tappat * 3) * (1 - Math.min(1, Math.max(0, q.tappat - INST.myror.yr) * 2));
    barv += Math.atan2(Math.sin(hall - barv), Math.cos(hall - barv)) * Math.min(1, dt * 5);
    if (skall && q.tappat >= 0 && q.tappat < 0.1) barhopp = 0;
    barhopp += dt;
    for (let k = 0; k < BAR; k++) {
      const sx = k % 2 ? 0.3 : -0.3, sz = k < 2 ? 0.36 : -0.36, a = t * (k % 2 ? 4.4 : -3.8) + k * 1.7, rad = 0.62 + k * 0.17, h = Math.max(0, Math.min(1, (barhopp - k * 0.05) / 0.42)), upp = 4 * h * (1 - h), ute = Math.min(1, q.s / 1.2, (q.stig.l - q.s) / 1.2), fas = t * (yr ? 26 : 9 + Math.abs(q.fart) * 7) + k * 1.9;
      const fx = sx * Math.cos(barv) + sz * Math.sin(barv), fz = -sx * Math.sin(barv) + sz * Math.cos(barv);
      o.position.set(x + fx + (Math.sin(a) * rad - fx) * yr, upp * 0.55 + Math.abs(Math.sin(fas)) * 0.016, z + fz + (Math.cos(a) * rad - fz) * yr);
      const runt = a + (k % 2 ? 1 : -1) * Math.PI / 2, v = barv + Math.atan2(Math.sin(runt - barv), Math.cos(runt - barv)) * yr;
      o.rotation.set(-upp * 0.35, v + Math.sin(fas) * 0.05, 0, 'YXZ');
      o.scale.setScalar(Math.max(0.001, ute * vuxen) * (1.2 + slump(k, 9) * 0.12));
      del.position.set(0, 0, 0), del.rotation.set(0, 0, 0);
      satt(ANTAL + k, fas, upp > 0);
    }
    ring.g.position.x = q.ben[0], ring.g.position.z = q.ben[2];
    ring.rita(t, dt, { visa: q.tappat < 0 && vuxen > 0.6 && !vy.film, nara: vy.lockar(q.ben[0], q.ben[2], INST.forma.radie, (f) => f.formaga === 'skall') });
  };
  let vilken = -1, sett = skallare.antalFormaga;
  vy.uppdatera.push((t, dt) => {
    const { hundar, tunga } = vy.v, mitt = (hundar[0].z + hundar[1].z) / 2, n = stigar.findIndex((s) => Math.abs(s.z - mitt) < SYNS), S = stigar[n], vuxen = S ? Math.min(1, (SYNS - Math.abs(S.z - mitt)) / 4) : 0;
    g.visible = !!S;
    const skall = skallare.antalFormaga !== sett;
    sett = skallare.antalFormaga;
    if (!S) return;
    // På långt håll syns inte deras skuggor, men de kostar lika mycket. Står hundarna långt ifrån varandra är det mycket annat i bilden.
    const langt = !!vy.kamera && vy.kamera.position.z - S.z > LANGTBORT;
    djur.m.castShadow = Math.abs(S.z - mitt) < 14 && !langt; // benens skuggor syns aldrig under kroppens
    djur.m.geometry = langt ? grov : fin;
    djur.k.visible = lov.k.visible = !langt;
    if (n !== vilken) jag.forEach((q) => (q.ny = true));
    vilken = n;
    if (bar && n === 0) bararna(t, dt, vuxen, skall);
    else { o.scale.setScalar(0.0001); for (let k = 0; k < BAR; k++) satt(ANTAL + k, 0, true); ring.g.visible = false; }
    // Allt de går runt: hundarna, det som går att putta och de fyra med benet.
    const vagen: [number, number, number][] = [...hundar.flatMap((h, i): [number, number, number][] => (h.y < 1 ? [[h.x, h.z, vy.v.typer[i].kropp.radie + 0.8]] : [])), ...tunga.filter((q) => Math.abs(q.z - S.z) < 6).map((q): [number, number, number] => [q.x, q.z, q.t.r + 0.55]), ...(bar && n === 0 && bar.s < bar.stig.l - 1 ? [[pastigen(bar.stig, bar.s).x, pastigen(bar.stig, bar.s).z, 1.5] as [number, number, number]] : [])];
    jag.forEach((q, i) => {
      const hem = i % 2 === 0, k = i >> 1, mellan = S.l / (ANTAL / 2), gatt = (t * FART[hem ? 0 : 1] + (k + slump(k, hem ? 3 : 4) * 0.45 + (hem ? 0 : 0.5)) * mellan) % S.l, s = hem ? gatt : S.l - gatt;
      const u = Math.min(239.99, (s / S.l) * 240), A = S.p[Math.floor(u)], B = S.p[Math.floor(u) + 1], a = { x: A[0], z: A[1] }, b = { x: B[0], z: B[1] }, f = u % 1, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, sida = (hem ? 1 : -1) * BREDVID;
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
      satt(i, fas, h > 0);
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
