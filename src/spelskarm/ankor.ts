import * as THREE from 'three';
import type { Klot } from '../karaktarer/typ';
import { ANKOR } from '../regler/ankorna';
import type { MaskinLage } from '../regler/maskiner';
import { DIKE } from './kanal';
import { boll, farga, ihop, kontur, konturform, malat, pa, ror, sak, slump } from './former';
import { kropp, ogonen, rena } from './gardsdjur';
import { ljud } from './ljud';
import { YTA } from './plask';
import type { Varldsvy } from './varldsvy';

const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), narmare = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
const UNGAR = ANKOR - 1;

/** Mamman är vit med orange näbb. Origo är vid vattenlinjen, tittar åt +z. */
function mamma() {
  const lista: Klot[] = [[[0, 0.16, -0.16], [0, 0.18, 0.16], 0.27, 0.25, 0.12], [[0, 0.3, 0.26], [0, 0.62, 0.34], 0.13, 0.1, 0.1], [[0, 0.68, 0.36], [0, 0.68, 0.38], 0.16, 0.15, 0.06], [[0, 0.24, -0.38], [0, 0.4, -0.54], 0.13, 0.05, 0.1], [[0.2, 0.24, 0.02], [0.23, 0.28, -0.28], 0.13, 0.06, 0.05]];
  const g = kropp(lista, 0.075, (x, y, z) => (y < 0.02 ? '#e6d9c4' : Math.abs(x) > 0.21 && z < 0.05 ? '#efe4d2' : '#fffaf0'));
  const nabb = [rena(pa(boll(0.1, '#f59a2a', 9), 0, 0.64, 0.57, [0, 0, 0], [0.85, 0.36, 1.35])), rena(pa(boll(0.075, '#d97b1a', 7), 0, 0.61, 0.56, [0, 0, 0], [0.8, 0.3, 1.2]), false)];
  return ihop([g, ...nabb, ...ogonen(0.105, 0.73, 0.44, 0.032)]);
}
/** En ankunge: gul och rund med en liten platt näbb. */
const unge = () => ihop([
  rena(pa(boll(0.15, '#ffd84a', 10), 0, 0.1, 0, [0, 0, 0], [0.95, 0.85, 1.15])), rena(boll(0.1, '#ffe06a', 9).translate(0, 0.27, 0.09)), rena(pa(boll(0.05, '#ffd84a', 6), 0, 0.17, -0.16, [0.6, 0, 0], [0.7, 0.6, 1.2])),
  rena(pa(boll(0.045, '#f08a24', 7), 0, 0.255, 0.205, [0, 0, 0], [0.9, 0.4, 1.2]), false), ...[-1, 1].map((s) => rena(boll(0.017, '#1b161c', 5).translate(s * 0.055, 0.3, 0.165), false)),
]);
/** Fötterna syns bara när de står på botten. */
const fotter = (r: number, h: number) => ihop([-1, 1].flatMap((s) => [ror([[s * r, h, 0], [s * r, 0.02, 0.01]], h * 0.13, '#f08a24', 2, 5), pa(farga(new THREE.CircleGeometry(h * 0.62, 7, P * 0.2, P * 0.6).rotateX(-P / 2).rotateY(P), '#f59a2a'), s * r, 0.02, -h * 0.1)]));

/** Mamman och ungarna i en grupp: `sma` är ungarna, och `kant` är konturen som ligger där de är. */
function familj() {
  const g = new THREE.Group(), mor = new THREE.Group(), form = konturform(unge()), sma = new THREE.InstancedMesh(form, malat, UNGAR), kant = new THREE.InstancedMesh(form, kontur(0.02), UNGAR);
  mor.add(sak(mamma(), 0.03));
  kant.instanceMatrix = sma.instanceMatrix;
  sma.castShadow = true;
  g.add(mor, sma, kant);
  for (const m of [sma, kant]) m.frustumCulled = false;
  return { g, mor, sma, o: new THREE.Object3D() };
}

/** Ankorna i det första diket. De står på den torra botten och väntar på vatten, och när det kommer simmar de runt på rad. */
export function ankorna(vy: Varldsvy, q: MaskinLage) {
  const bro = q.m.bro!, mitt: [number, number] = [bro.x + 7.2, bro.z - 1.6], { g, mor, sma, o } = familj(), ben = new THREE.Mesh(fotter(0.12, 0.3), malat), fot = new THREE.InstancedMesh(fotter(0.055, 0.14), malat, UNGAR);
  mor.add(ben);
  fot.frustumCulled = false;
  g.add(fot);
  vy.lagg(g, mitt[0], 0, mitt[1]);
  vy.bitar.at(-1)!.d = 6;
  // Var och en följer efter den framför. Mamman går en liten runda, och när hon simmar är rundan större.
  const djur = Array.from({ length: UNGAR + 1 }, (_, i) => ({ x: -i * 0.55, z: 0.1 * i, v: P / 2, y: 0, hopp: 0 }));
  let var_ = 0, runt = 0, kvack = 2, glada = 0;
  vy.uppdatera.push((t, dt) => {
    if (!g.visible) return;
    const vatten = DIKE.torrt + (DIKE.fullt - DIKE.torrt) * q.dike, simmar = klam((vatten - DIKE.botten) * 2.2), nara = vy.v.hundar.some((h) => Math.hypot(h.x - mitt[0], h.z - mitt[1]) < 16);
    if (simmar > 0.05 && var_ <= 0.05) (glada = 1.6), ljud.kvack(3);
    var_ = simmar;
    glada = Math.max(0, glada - dt);
    if (nara && (kvack -= dt) < 0) (kvack = 4 + Math.random() * 5), ljud.kvack(1 + Math.round(Math.random()));
    // På torra land stannar hon och tittar upp då och då.
    const gar = simmar > 0.3 ? 1 : Math.sin(t * 0.6) > -0.1 ? 0.5 : 0;
    runt += dt * (0.35 + 0.2 * simmar) * gar;
    const R = [1.7 + 1.1 * simmar, 0.9 + 0.7 * simmar], mal: [number, number] = [Math.sin(runt) * R[0], Math.cos(runt) * R[1]];
    djur.forEach((d, i) => {
      const [mx, mz] = i ? [djur[i - 1].x - Math.sin(djur[i - 1].v) * (i === 1 ? 0.62 : 0.4), djur[i - 1].z - Math.cos(djur[i - 1].v) * (i === 1 ? 0.62 : 0.4)] : mal, dx = mx - d.x, dz = mz - d.z, l = Math.hypot(dx, dz), steg = Math.min(l, dt * (i ? 1.6 : 1));
      if (l > 0.02) {
        d.v += narmare(Math.atan2(dx, dz) - d.v) * Math.min(1, dt * 5);
        d.x += (dx / l) * steg;
        d.z += (dz / l) * steg;
      }
      const vaggar = l > 0.06 ? Math.sin(t * 11 + i * 1.7) : 0, stor = i ? 0.115 : 0.27, hopp = glada > 0 ? Math.abs(Math.sin((glada + i * 0.2) * 7)) * 0.16 : 0;
      const y = Math.max(DIKE.botten + stor, vatten) + hopp + (simmar > 0.5 ? Math.sin(t * 1.8 + i) * 0.02 : Math.abs(vaggar) * 0.03);
      o.position.set(d.x, y, d.z);
      o.rotation.set(0, d.v, vaggar * 0.12 * (1 - simmar * 0.8));
      o.scale.setScalar(i ? 1 + slump(i, 2) * 0.15 : 1);
      o.updateMatrix();
      if (!i) return void (mor.position.copy(o.position), mor.rotation.copy(o.rotation));
      sma.setMatrixAt(i - 1, o.matrix);
      o.position.y -= 0.12;
      o.updateMatrix();
      fot.setMatrixAt(i - 1, o.matrix);
    });
    ben.position.y = -0.28;
    ben.visible = fot.visible = simmar < 0.6;
    sma.instanceMatrix.needsUpdate = fot.instanceMatrix.needsUpdate = true;
  });
}

/** En vinge som är utfälld åt höger. Den syns bara när mamman flaxar. */
const vinge = () => rena(pa(boll(0.3, '#fffaf0', 10), 0.3, 0, -0.04, [0, 0.25, 0], [1.15, 0.2, 0.72]));
/**
 * Ankorna där hjullastaren ska tippa. Var de simmar står i reglerna (`src/regler/ankorna.ts`), och här syns hur de guppar på vattnet, tittar upp på lastaren och flaxar undan när någon tutar.
 */
export function backankorna(vy: Varldsvy, q: MaskinLage) {
  const a = q.ankor!, { g, mor, sma, o } = familj(), vingar = [1, -1].map((s) => { const v = new THREE.Group(), m = sak(vinge(), 0.025); m.scale.x = s; v.position.set(s * 0.17, 0.32, -0.04); v.add(m); mor.add(v); return { v, s }; });
  const mitt = (a.d.ivagen[0] + a.d.hemma[0]) / 2, forr = a.djur.map((d) => ({ x: d.x, z: d.z, fart: 0 }));
  vy.lagg(g, mitt, 0, a.d.hemma[1]);
  vy.bitar.at(-1)!.d = 6;
  let flax = 0, kvack = 3, plask = 0;
  vy.uppdatera.push((t, dt) => {
    if (!g.visible) return;
    const yta = vy.vattenyta(a.d.hemma[0], a.d.hemma[1]) || YTA;
    flax += (+(a.flaxar > 0) - flax) * Math.min(1, dt * 9);
    // De småpratar när någon är i närheten.
    if (vy.v.hundar.some((h) => Math.hypot(h.x - a.djur[0].x, h.z - a.djur[0].z) < 14) && (kvack -= dt) < 0) (kvack = 4 + Math.random() * 5), ljud.kvack(1);
    const stank = a.flaxar > 0 && (plask -= dt) < 0;
    if (stank) plask = 0.07;
    a.djur.forEach((d, i) => {
      const f = forr[i], l = Math.hypot(d.x - f.x, d.z - f.z);
      if (dt > 0) f.fart += (l / dt - f.fart) * Math.min(1, dt * 8);
      [f.x, f.z] = [d.x, d.z];
      // Uppskrämda studsar de fram över vattnet med bröstet högt, annars guppar de lugnt.
      const hopp = flax * Math.abs(Math.sin(t * 13 + i * 1.3)) * (i ? 0.2 : 0.16), y = yta + hopp + Math.sin(t * 1.8 + i) * 0.02 * (1 - flax);
      o.position.set(d.x - mitt, y, d.z - a.d.hemma[1]);
      o.rotation.set(-0.3 * flax + 0.05 * Math.sin(t * 1.8 + i + 0.8), d.vinkel, Math.sin(t * 9 + i * 1.7) * 0.05 * klam(f.fart / 2), 'YXZ');
      o.scale.setScalar(i ? 1.25 + slump(i, 2) * 0.15 : 1.25);
      o.updateMatrix();
      if (stank && i === Math.floor(t * 14) % ANKOR) vy.puff(d.x, yta + 0.1, d.z, '#e4f9fd', 4, 2.4);
      if (i) return void sma.setMatrixAt(i - 1, o.matrix);
      mor.position.copy(o.position);
      mor.quaternion.copy(o.quaternion);
      mor.scale.copy(o.scale);
    });
    for (const { v, s } of vingar) {
      v.visible = flax > 0.04;
      v.scale.setScalar(Math.max(0.01, flax));
      v.rotation.z = s * (0.35 + Math.sin(t * 17) * 0.75);
    }
    sma.instanceMatrix.needsUpdate = true;
  });
}
