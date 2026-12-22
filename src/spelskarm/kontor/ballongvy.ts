import * as THREE from 'three';
import { ANDAR, KNUT, LJUSGARD } from '../../regler/kontor/ballonger';
import { MOBLER } from '../../varldar/kontoret';
import { boll, farga, ihop, pa, piller, ring, ror, sak, slump, storblad, svarv } from '../former';
import { manga } from '../gardsdjur';
import { VEMFARG } from '../ringar';
import { Slang } from '../slang';
import { paddla } from './bubbelvy';
import { hangd } from './dammen';
import { blanda, klam, knappover, lagg, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { kloss, K, P, skiva, stall, type G, type V3 } from './form';

/** Månens minne: ett knippe ballonger med en rosett i två färger. Drar båda i var sin ände svävar de över ljusgården i långa månhopp. */
const { sin, cos } = Math;
const FARGER = ['#ffe45c', '#ff9fc0', '#8accff', '#c9a2f5', '#ff9a5c', '#8fe0b0', '#ff7f86', '#ffd1e0', '#a8e4f5', '#e8ecf8', '#ffe45c', '#8accff'];
/** Var i knippet varje ballong sitter: åt sidan, uppåt och framåt, och hur stor den är. De tre sista bär upp teckningen. */
const KNIPPE: [number, number, number, number][] = [[0, 5.3, 0.1, 1], [-1.15, 4.75, 0.25, 0.9], [1.2, 4.8, 0.15, 0.92], [-0.55, 6.25, -0.2, 0.92], [0.75, 6.2, -0.1, 0.88], [-1.7, 5.9, -0.3, 0.8], [1.75, 5.95, -0.35, 0.82], [0.05, 7.05, -0.4, 0.85], [0.35, 4.25, 0.75, 0.74]];
const TRE: [number, number, number, number][] = [[-0.85, 4.35, 0, 0.62], [0, 4.75, -0.1, 0.68], [0.85, 4.3, 0.05, 0.6]];

const ballong = (): G => ihop([farga(new THREE.SphereGeometry(1, 22, 14).applyMatrix4(new THREE.Matrix4().makeScale(0.94, 1.08, 0.94)), (_x, y) => new THREE.Color('#ffffff').multiplyScalar(0.84 + 0.16 * klam(y + 0.7))), pa(farga(new THREE.ConeGeometry(0.14, 0.2, 10), '#e0dbe6'), 0, -1.13, 0), pa(boll(0.2, '#ffffff', 10), -0.42, 0.55, 0.62, [0.5, -0.5, 0.5], [0.55, 1, 0.3])]);

export function ballongerna({ vy, pensel, k, liten, stor }: Scen): Del {
  const zm = (LJUSGARD.z0 + LJUSGARD.z1) / 2, d = LJUSGARD.z0 - LJUSGARD.z1;
  // ---------- Ljusgården: trädkronor långt ner, mjuka som moln, med blommor i ----------
  const botten = new THREE.Mesh(new THREE.PlaneGeometry(31, d + 1.6).rotateX(-P / 2), new THREE.MeshBasicMaterial({ color: '#3f7d5a' }));
  botten.position.set(0, -2.5, zm);
  vy.rot.add(botten);
  vy.bitar.push({ g: botten, z: zm, d });
  const krona = ihop([[0, 0, 0, 1], [0.7, -0.12, 0.3, 0.68], [-0.72, -0.05, 0.2, 0.7], [0.1, 0.05, -0.75, 0.66], [-0.25, -0.16, 0.78, 0.6], [0.42, 0.42, 0.1, 0.6], [-0.38, 0.4, -0.25, 0.58]].map(([x, y, z, r]) => pa(farga(new THREE.IcosahedronGeometry(r, r > 0.9 ? 2 : 1), (_x, h) => new THREE.Color('#ffffff').multiplyScalar(0.72 + 0.28 * klam((h + r) / (1.7 * r)))), x, y, z)));
  const KR = 44, kronor = manga(vy, krona, KR, 0.06, ['#7cc070', '#93cf7e', '#69b072', '#a9d88a', '#f7b9cf', '#7cc070', '#ffd3de']), kg = new THREE.Group(), o = new THREE.Object3D();
  kronor.m.frustumCulled = kronor.k.frustumCulled = false;
  kronor.m.castShadow = false;
  kg.add(kronor.m, kronor.k);
  vy.rot.add(kg);
  vy.bitar.push({ g: kg, z: zm, d });
  const kplats = Array.from({ length: KR }, (_, i) => { const rad = i % 4, x = -14.5 + (Math.floor(i / 4) + (rad % 2) * 0.5) * 2.75 + (slump(i, 1) - 0.5) * 0.6; return { x, y: -2 - slump(i, 2) * 0.5, z: LJUSGARD.z0 - 1.2 - rad * 2.5 + (slump(i, 3) - 0.5) * 0.7, s: 1.45 + slump(i, 4) * 0.35, v: slump(i, 5) * 6 }; });
  // Kanten: vitmålad plåt med rundade hörn, och murgröna som hänger ner.
  for (const [z, s] of [[LJUSGARD.z0 + 0.3, 1], [LJUSGARD.z1 - 0.3, -1]] as const) {
    const kant: G[] = [];
    for (let i = 0; i < 9; i++) kant.push(pa(kloss(3.24, 0.5, 0.62, i % 2 ? '#fffaf0' : '#eef0ee', 0.14), -12.96 + i * 3.24, -0.19, z));
    for (let i = 0; i < 17; i++) { const x = -13.6 + i * 1.6 + slump(i, 7 + s) * 1.1, l = 0.4 + slump(i, 8 + s) ** 2 * 1.9, n = 2 + Math.round(l * 3); kant.push(ror([[x, 0.05, z - s * 0.1], [x + 0.06, 0.02, z - s * 0.42], [x + sin(i) * 0.12, -l * 0.6, z - s * 0.5], [x + sin(i * 2) * 0.16, -l, z - s * 0.48]] as V3[], 0.04, '#4f9a5c', 8, 5), ...Array.from({ length: n }, (_, j) => { const q = (j + 0.4) / n; return pa(storblad(0.26 + slump(j, i) * 0.2, 0.3, (i + j) % 3 ? '#6cb877' : '#8ccf86', [4, 3]), x + sin(i + q * 5) * 0.12, -l * q + 0.08, z - s * 0.5, [s > 0 ? 2.2 : 1.1, (slump(j, i + 3) - 0.5) * 2.4, (j % 2 ? 1 : -1) * 0.9]); })); }
    pensel.stort(z, ...kant);
  }

  // ---------- Ballongerna ----------
  const N = KNIPPE.length + TRE.length, bal = manga(vy, ballong(), N, 0.045, FARGER), bg = new THREE.Group();
  bal.m.frustumCulled = bal.k.frustumCulled = false;
  bg.add(bal.m, bal.k);
  const snoren = new THREE.InstancedMesh(farga(new THREE.CylinderGeometry(0.022, 0.022, 1, 5).translate(0, 0.5, 0), '#fffaf0'), new THREE.MeshBasicMaterial({ color: '#5a4f60' }), N);
  snoren.frustumCulled = false;
  bg.add(snoren);
  vy.rot.add(bg);
  vy.bitar.push({ g: bg, z: -204, d: 34 });
  // Öglan i golvet som allt är knutet i.
  pensel.stort(KNUT.z, stall(skiva(0.62, 0.12, K.metall, 26), KNUT.x, 0, KNUT.z), pa(ring(0.24, 0.075, '#c3cad6', P * 2, [8, 20]), KNUT.x, 0.3, KNUT.z));
  // Rosetten: två öglor och två band, ett i varje färg. De dras ut raka när hundarna drar.
  const farg = [new THREE.Color(VEMFARG.skall), new THREE.Color(VEMFARG.klibb)], ljus = new THREE.Color('#fff6e2'), band = farg.map((f) => new Slang(26, 7, (i, j) => (j === 0 || (i % 5 === 2 && j === 3) ? ljus : f), 0.03)), bp = band.map(() => Array.from({ length: 26 }, () => new THREE.Vector3()));
  band.forEach((b) => { vy.rot.add(b.g); vy.bitar.push({ g: b.g, z: KNUT.z, d: 26 }); });
  const knuten = lagg(vy, [boll(0.24, '#fff6e2', 14), pa(boll(0.19, VEMFARG.skall, 12), -0.12, 0, 0.06), pa(boll(0.19, VEMFARG.klibb, 12), 0.12, 0, 0.06)], KNUT.x, 0.95, KNUT.z, { kant: 0.04, d: 26 });
  const andplats = [new THREE.Vector3(), new THREE.Vector3()];
  vy.grepp.set('rosetten', () => ({ p: andplats[1].toArray(), r: 0.12, ut: 0.4 }));
  // Teckningen av månen hänger i tre egna ballonger, knutna i en tung sten.
  const W = MOBLER.vikt, bild = hangd('mane', 2, 0.02), pinne = sak(ihop([pa(piller(0.06, 2.1, '#b9783f'), 0, 0.04, 0, [0, 0, P / 2]), ...[-1.12, 1.12].map((x) => pa(boll(0.1, K.gul, 10), x, 0.04, 0))]), 0.035), tavla = new THREE.Group();
  tavla.add(bild, pinne);
  vy.rot.add(tavla);
  vy.bitar.push({ g: tavla, z: W.z, d: 3 });
  pensel.stort(W.z, stall(svarv([[0.5, 0], [0.56, 0.2], [0.42, 0.5], [0.2, 0.58], [0, 0.58]], '#8d94a8', 22), W.x, 0, W.z), pa(ring(0.15, 0.05, '#c3cad6', P * 2, [6, 16]), W.x, 0.7, W.z));

  const tassar = [new Tassplats(vy, 'skall', ANDAR.liten[0] - 0.4, 0, ANDAR.liten[1] + 0.7, 'hall', 0.86), new Tassplats(vy, 'klibb', ANDAR.stor[0] + 0.5, 0, ANDAR.stor[1] + 0.7, 'hall', 1)], over = [knappover(vy, 'skall', ANDAR.liten[0] - 0.2, 2.3, ANDAR.liten[1]), knappover(vy, 'klibb', ANDAR.stor[0] + 0.3, 2.8, ANDAR.stor[1])];
  const nod = new THREE.Vector3(KNUT.x, 1.15, KNUT.z), bas = new THREE.Vector3(), a = new THREE.Vector3(), b2 = new THREE.Vector3(), upp = new THREE.Vector3(0, 1, 0), strack = [0, 0], lagen = KNIPPE.map(() => new THREE.Vector3());
  lagen.forEach((l, i) => l.set(KNUT.x + KNIPPE[i][0], KNIPPE[i][1], KNUT.z + KNIPPE[i][2]));
  const stallBallong = (i: number, p: THREE.Vector3, r: number, fran: THREE.Vector3, lut: number, syns = true) => {
    o.position.copy(p);
    o.rotation.set(0, 0, lut);
    o.scale.setScalar(syns ? r : 0.001);
    o.updateMatrix();
    bal.m.setMatrixAt(i, o.matrix);
    a.set(p.x + sin(lut) * r * 1.2, p.y - cos(lut) * r * 1.2, p.z).sub(fran);
    o.position.copy(fran);
    o.quaternion.setFromUnitVectors(upp, b2.copy(a).normalize());
    o.scale.set(syns ? 1 : 0.001, syns ? a.length() : 0.001, syns ? 1 : 0.001);
    o.updateMatrix();
    snoren.setMatrixAt(i, o.matrix);
  };
  return { rita(bild3, t, dt) {
    if (!nara(vy, -192, -214)) return;
    const q = k.ballonger, v = vy.v, sl = q.klar ? q.sluppna : 0, borta = q.klar && sl > 5;
    // Knutens plats: fast i golvet, sedan ovanför hundarna, och till sist fri mot himlen.
    if (q.flyger) bas.set(q.x, q.y + 2.35, q.z);
    else if (q.klar) bas.set(q.x + sin(sl * 0.7) * 1.1 + sl * 0.5, 2.35 + sl * 1.6 + sl * sl * 1.3, q.z - sl * 1.4);
    else bas.set(KNUT.x, 1.15 + q.knut * 0.5, KNUT.z);
    nod.lerp(bas, q.flyger ? Math.min(1, dt * 9) : q.klar ? 1 : Math.min(1, dt * 12));
    const drag = q.drar[0] || q.drar[1] ? sin(t * 19) * 0.03 : 0;
    KNIPPE.forEach(([x, y, z, r], i) => {
      const spr = q.klar ? 1 + sl * 0.12 : 1, l = lagen[i];
      a.set(nod.x + x * spr - q.sida * 0.5 * +q.flyger, nod.y + (y - 1.15) * (q.flyger || q.klar ? 0.82 : 1) + sin(t * 1.3 + i) * 0.1 + drag, nod.z + z * spr + 0.1);
      l.x = mot(l.x, a.x, 6, dt); l.y = mot(l.y, a.y, 7, dt); l.z = mot(l.z, a.z, 6, dt);
      stallBallong(i, l, r, nod, -klam((l.x - nod.x) * 0.16, -0.5, 0.5) + sin(t * 1.1 + i * 2) * 0.05, !borta);
    });
    // Teckningens tre ballonger drar i sitt snöre, och tavlan gungar under dem.
    const g1 = sin(t * 0.7) * 0.22, g2 = sin(t * 0.9 + 1) * 0.12;
    tavla.position.set(W.x + g1, 3.1 + sin(t * 1.2) * 0.07, W.z + g2);
    tavla.rotation.set(0, -0.12 + sin(t * 0.6) * 0.08, sin(t * 0.7) * 0.04);
    TRE.forEach(([x, y, z, r], i) => { a.set(W.x + g1 * 1.4 + x, y + 0.45 + sin(t * 1.2 + i) * 0.09, W.z + g2 + z); stallBallong(KNIPPE.length + i, a.clone(), r, a.set(W.x + g1 + (i - 1) * 0.8, 3.14, W.z + g2).clone(), -x * 0.18 + sin(t + i) * 0.04); });
    bal.m.instanceMatrix.needsUpdate = snoren.instanceMatrix.needsUpdate = true;

    // Banden: en ögla på var sida, som dras ut till ett rakt band. När de lyfter blir de linorna som hundarna hänger i.
    const hanger = q.flyger;
    band.forEach((s, i) => {
      const min = i ? stor : liten, h = v.hundar[min], sida = i ? 1 : -1, A = i ? ANDAR.stor : ANDAR.liten, drar = q.drar[min];
      strack[i] = mot(strack[i], drar ? 0.45 + q.knut * 0.55 : 0, 9, dt);
      const e = andplats[i], u = strack[i];
      e.set(blanda(A[0], A[0] + sida * 0.55, u), 0.32 + 0.4 * u + (drar ? sin(t * 21 + i) * 0.03 : 0), A[1] + 0.15 * u);
      if (!i && drar) e.set(h.x + 0.42, 0.52, h.z - 0.15);
      s.g.visible = !borta;
      if (borta) return;
      if (hanger || q.klar) {
        // I luften är banden raka, från ballongernas knut till hundens rygg. När de har landat fladdrar de efter ballongerna.
        const g = bild3.hundar[min].f.g.position;
        if (hanger) a.set(g.x, g.y + (i ? 1.02 : 0.72), g.z + 0.02);
        else a.set(nod.x + sida * 0.45 + sin(t * 2.4 + i) * 0.4, nod.y - 2.2 + sin(t * 1.9 + i) * 0.2, nod.z + 0.15 + cos(t * 1.7 + i) * 0.3);
        bp[i].forEach((p, n) => { const f = n / 25; p.lerpVectors(nod, a, f); if (!hanger) (p.x += sin(f * 7 - t * 5 + i) * 0.16 * f), (p.z += cos(f * 6 - t * 4) * 0.12 * f); });
        s.satt(bp[i], (n) => 0.075 * (n > 23 ? 0.7 : 1));
        return;
      }
      const kx = KNUT.x + sida * 0.14, ky = knuten.position.y, kz = KNUT.z + 0.06;
      bp[i].forEach((p, n) => {
        const f = n / 25;
        // Först öglan som går ut och tillbaka till knuten, och sedan den fria änden.
        const f1 = Math.min(1, f / 0.52), f2 = klam((f - 0.52) / 0.48), kvar = 1 - mjuk(q.knut, 0.35, 1), v1 = f1 * P * 2;
        const ox = kx + sida * (1 - cos(v1)) * 0.52 * kvar, oy = ky + (sin(v1) * 0.36 + (1 - cos(v1)) * 0.12) * kvar, oz = kz + sin(v1 * 0.5) * 0.22 * kvar;
        p.set(blanda(ox, e.x, f2), blanda(oy, e.y, f2) - sin(f2 * P) * 0.5 * (1 - u), blanda(oz, e.z, f2) + sin(f2 * P) * 0.25 * (1 - u));
      });
      s.satt(bp[i], (n) => 0.085 * (n > 23 ? 0.7 : 1));
    });
    knuten.visible = !q.klar && !hanger;
    knuten.position.y = 0.95 + q.knut * 0.35 + drag;
    knuten.scale.setScalar(1 - q.knut * 0.45);
    if (hanger) for (const i of [0, 1] as const) { paddla(bild3.hundar[i], t + i * 0.7, 0.16, 6.5); bild3.hundar[i].f.g.rotation.z -= q.sida * 0.22; }

    kplats.forEach((e, i) => { o.position.set(e.x + sin(t * 0.8 + e.v) * 0.09, e.y + sin(t * 0.6 + e.v) * 0.07, e.z); o.rotation.set(0, e.v, sin(t * 0.7 + i) * 0.03); o.scale.set(e.s, e.s * 0.86, e.s); o.updateMatrix(); kronor.m.setMatrixAt(i, o.matrix); });
    kronor.m.instanceMatrix.needsUpdate = true;

    const redo = !q.klar && !hanger;
    [liten, stor].forEach((i, n) => {
      const A = n ? ANDAR.stor : ANDAR.liten, vid = Math.hypot(v.hundar[i].x - A[0], v.hundar[i].z - A[1]) < 1.5;
      tassar[n].rita(t, dt, redo, vid, q.drar[i]);
      over[n].rita(t, dt, redo && !q.drar[i] && v.hundar[i].z < -188, vid);
    });
  }, handelse(sc, h) {
    if (h.typ === 'kontor:svavar') { for (let i = 0; i < 16; i++) sc.varld?.kasta(h.x, 1.2, h.z, sin(i * 0.4) * 3.2, 2.5 + (i % 4), cos(i * 0.4) * 3.2, i % 2 ? VEMFARG.skall : VEMFARG.klibb, 0.13); sc.stot(0.3); }
    if (h.typ === 'kontor:landar') sc.varld?.puff(h.x, 0.2, h.z, '#ffffff', 10, 3);
    if (h.typ === 'kontor:bollhav' && h.z < -195) for (let i = 0; i < 12; i++) sc.varld?.kasta(h.x, -0.6, h.z, sin(i * 0.53) * 2.4, 4 + (i % 4), cos(i * 0.53) * 2.4, ['#93cf7e', '#69b072', '#f7b9cf'][i % 3], 0.17);
  } };
}
