import * as THREE from 'three';
import { INST } from '../installningar';
import { langs } from '../regler/manbilen';
import { skutt } from '../regler/rymdtal';
import { pa, slump } from './former';
import { manga } from './gardsdjur';
import type { Hund } from './hund';
import { halet, varelsen } from './manliv';
import { CITRON, klam, manssten, mjuk, mot, type Man, type P3 } from './rymdform';
import { Handlingsknapp } from './symbol';

/**
 * De tre månungarna i stenregnet. De har gömt sig i små gropar med stenar framför och en på huvudet.
 * Echo gräver fram dem, de åker på hans rygg och hoppar över till Kådas. När berget är klyvt skuttar de hem till den stora på andra sidan.
 */
type G = THREE.BufferGeometry;
const { sin, cos, abs, max, min, hypot, atan2, PI } = Math, { rymd: { regn: N }, steg: DT } = INST;
/** Hur stora de är, jämfört med de vuxna. */
const S = 0.46;
/** Platserna på Kådas rygg, räknat från hans fötter: en på nacken och två längre bak. */
const RYGGEN: P3[] = [[0.02, 0.86, 0.06], [-0.17, 0.82, -0.25], [0.17, 0.82, -0.31]], ECHOS: P3 = [0, 0.52, -0.05];
/** En plats på hundens rygg i världen. Den följer med när hunden går, hukar sig och hoppar. */
function paRyggen({ f }: Hund, [x, y, z]: P3, ut: THREE.Vector3): P3 {
  const s = f.kropp.parent!.scale.x;
  f.kropp.localToWorld(ut.set(x / s, y / s - ((f.kropp.userData.y as number | undefined) ?? f.kropp.position.y), z / s + 0.2));
  return [ut.x, ut.y, ut.z];
}

export function ungarna(m: Man, pensel: { stort: (z: number, ...g: G[]) => void }) {
  const { vy, r, mark, stoft, gnistor } = m, w = r.regnet, { ungar } = w.d;
  const djur = manga(vy, varelsen(), ungar.length, 0.05), sten = manga(vy, manssten(1, 77, { grovt: 0.21, platt: 0.7 }), 6, 0.12), p = new THREE.Vector3(), o = new THREE.Object3D();
  for (const q of [djur.m, djur.k, sten.m, sten.k]) (q.frustumCulled = false), vy.rot.add(q);
  ungar.forEach(({ x, z, hem }) => {
    pensel.stort(z, ...halet(0.44, 0.13).map((g) => pa(g, x, mark.relief(x, z), z)));
    pensel.stort(hem[1], ...halet(0.36, 0.11).map((g) => pa(g, hem[0], mark.relief(...hem), hem[1])));
  });
  // Stenarna: de främsta först, och den på huvudet sist.
  const stenar = ungar.flatMap(({ tag }, n) => Array.from({ length: tag }, (_, k) => ({ n, k, hatt: k === tag - 1, t: -1, sida: k % 2 ? 1 : -1 })));
  const lage = ungar.map((_, n) => ({ v: slump(n, 2) * 6, y: 0, hopp: 0, dit: new THREE.Vector3() }));
  const ringar = ungar.map(({ x, z, tag }) => vy.ring(0.92, 'skall', tag > 1 ? 'flera' : 'klick', x, 0.06 + mark.under(x, z), z, tag)), knapp = new Handlingsknapp('skall', 0.66);
  vy.rot.add(knapp.g);

  m.efter.push(({ hundar }, t, dt) => {
    const h = r.v.hundar, mitt = (h[0].z + h[1].z) / 2, nara = mitt < w.d.falt[0] + 37.5 && mitt > w.d.berg.bak - 27, e = h[r.echo], sen = (1 - vy.andel) * DT;
    for (const q of [djur.m, djur.k, sten.m, sten.k]) q.visible = nara;
    if (!nara) return void knapp.rita(t, dt, false);
    const slagsnart = w.lage !== 'klar' ? mjuk((0.7 - w.takt.kvar) / 0.5) : 0, stot = w.traff.sen < 0.4 ? sin((w.traff.sen / 0.4) * PI) : 0;
    const bak = (n: number) => paRyggen(hundar[r.kada], RYGGEN[n], p);
    ungar.forEach(({ x, z, hem }, n) => {
      const q = w.ungar[n], L = lage[n], tid = max(0, q.t - sen), golv = mark.under(x, z);
      let plats: P3 = [x, golv, z], mal = L.v, tryck = 0, lutar = 0;
      const mot_ = (a: number, b: number) => atan2(a - plats[0], b - plats[2]);
      if (q.del === 'gomd') {
        // Bara huvudet sticker upp. Den darrar och dyker inför varje slag, och tittar fram när Echo är nära.
        const vid = hypot(e.x - x, e.z - z), sticker = vid < 3 ? 0.03 : -0.05;
        L.y = mot(L.y, sticker - 0.16 * slagsnart, dt, 10);
        plats = [x + 0.012 * sin(t * 43 + n) * (0.3 + slagsnart), golv + L.y + 0.05 * klam(1 - q.t * 5) * +(q.tag > 0), z];
        mal = vid < 9 ? atan2(e.x - x, e.z - z) : 0.5 * sin(t * 0.7 + n * 2);
        tryck = slagsnart * 0.12;
      } else if (q.del === 'pa') {
        const rygg = paRyggen(hundar[r.echo], ECHOS, p), f = klam(tid / 0.32);
        plats = f < 1 ? skutt([x, golv + 0.1, z], rygg, f, 0.8) : rygg;
        mal = e.vinkel;
        lutar = f < 1 ? 0 : 0.1 * sin(t * 13);
        tryck = f < 1 ? -0.12 : 0.06 * abs(sin(t * 13)) * klam(hypot(e.vx, e.vz) / 4);
      } else if (q.del === 'over' || q.del === 'ryggen' || (q.del === 'hem' && q.t < 0)) {
        const f = q.del === 'over' ? klam(tid / N.unge.hopp) : 1, dit = bak(n), k = h[r.kada];
        plats = f < 1 ? skutt(q.fran, dit, f, 0.75) : dit;
        mal = k.vinkel + [0, -0.35, 0.35][n] + 0.25 * sin(t * 1.1 + n * 2);
        tryck = f < 1 ? -0.14 : 0.3 * stot + 0.1 * slagsnart + 0.04 * sin(t * 3 + n);
        if (w.lage === 'klyvs') plats[1] += 0.12 * abs(sin(t * 9 + n));
      } else if (q.del === 'flyr') {
        // Två studsar hem till gropen igen.
        const f = klam(tid / N.unge.flyr), halv: P3 = [(q.fran[0] + x) / 2, golv + 0.1, (q.fran[2] + z) / 2];
        plats = f < 0.6 ? skutt(q.fran, halv, f / 0.6, 1.5) : skutt(halv, [x, golv - 0.15, z], (f - 0.6) / 0.4, 0.7);
        mal = t * 9;
        tryck = -0.1;
      } else {
        // Hem genom öppningen i berget i små skutt, och ner i den egna gropen.
        const f = q.del === 'hem' ? klam(tid / (N.unge.hem + n * 0.25)) : 1, golv2 = mark.relief(...hem);
        if (f < 1) {
          const vag: P3[] = [q.fran, [-0.6 + n * 0.8, 0, -7.2], [-2.6 + n * 0.5, 0, -14.6], [hem[0], 0, hem[1]]], a = langs(vag, f), c = langs(vag, min(1, f + 0.02)), steg = 7 + n, u = (f * steg) % 1;
          plats = [a[0], mark.under(a[0], a[2]) + (f < 0.16 ? a[1] * (1 - f / 0.16) : 0) + 4 * u * (1 - u) * (f > 0.94 ? 0.9 : 0.62), a[2]];
          mal = atan2(c[0] - a[0], c[2] - a[2]);
          tryck = u < 0.14 || u > 0.86 ? 0.2 : -0.1;
          L.y = 0;
        } else {
          // Hemma tittar den upp och hoppar till när hundarna går förbi.
          const vid = h.reduce((a, c) => (hypot(a.x - hem[0], a.z - hem[1]) < hypot(c.x - hem[0], c.z - hem[1]) ? a : c)), d = hypot(vid.x - hem[0], vid.z - hem[1]);
          if (d < 9 && L.hopp <= 0) L.hopp = 1.5 + slump(n, Math.floor(t)) * 1.6;
          L.hopp -= dt;
          L.y = mot(L.y, d < 1 ? -0.5 : 0, dt, 9);
          plats = [hem[0], golv2 + L.y + (L.hopp > 0 && L.hopp < 0.5 ? 0.3 * abs(sin(L.hopp * 4 * PI)) : 0), hem[1]];
          mal = mot_(vid.x, vid.z);
        }
      }
      L.v += atan2(sin(mal - L.v), cos(mal - L.v)) * min(1, dt * (q.del === 'flyr' ? 30 : 7));
      o.position.set(...plats);
      o.rotation.set(0.04 * sin(t * 1.7 + n), L.v, lutar + 0.05 * sin(t * 1.3 + n * 2));
      o.scale.set(S * (1 + tryck * 0.7), S * (1 - tryck), S * (1 + tryck * 0.7));
      o.updateMatrix();
      djur.m.setMatrixAt(n, o.matrix);
      if ((q.del === 'over' || q.del === 'pa') && q.t < 0.5) gnistor.lagg(plats[0], plats[1] + 0.35, plats[2], 1.5, CITRON, 0.7 * (1 - q.t * 2));
    });
    djur.m.instanceMatrix.needsUpdate = true;

    // Stenarna framför dem. Varje tag slänger iväg en, och den som flyr hem drar en över sig igen.
    stenar.forEach((s, i) => {
      const { x, z } = ungar[s.n], q = w.ungar[s.n], gomd = q.del === 'gomd' && !(q.tag > s.k) && !(s.hatt && q.tag >= w.tagen(s.n)), golv = mark.under(x, z);
      if (gomd) s.t = -1;
      else if (s.t < 0) (s.t = 0), stoft.krans(x, golv, z, 5, 0.3, 1.5, 0.24, 0.8);
      else s.t += dt;
      const f = max(0, s.t), a = s.sida * (0.9 + s.k * 0.4), ut = 2.6 * f, hojd = s.hatt ? S * 0.84 + lage[s.n].y : 0.1, bort = s.t < 0 ? 1 : klam(1 - (f - 0.9) / 0.4);
      const px = x + (s.hatt ? 0 : s.sida * 0.29) + sin(a) * ut, pz = z + (s.hatt ? -0.02 : 0.36) + cos(a) * ut, py = max(mark.under(px, pz) + 0.1, golv + hojd + (s.t < 0 ? 0 : 3.4 * f - 4 * f * f));
      o.position.set(px, py, pz);
      o.rotation.set(s.t < 0 ? 0.1 * s.sida : f * 7, i * 1.9, s.t < 0 ? 0.12 : f * 5);
      o.scale.setScalar(max(0.0001, (s.hatt ? 0.16 : 0.2) * bort));
      o.updateMatrix();
      sten.m.setMatrixAt(i, o.matrix);
    });
    sten.m.instanceMatrix.needsUpdate = true;

    // Ringarna visar hur många tag som behövs, och knappen när det är dags.
    let vid = false;
    ringar.forEach((ring, n) => {
      const q = w.ungar[n], { x, z } = ungar[n], d = hypot(e.x - x, e.z - z), visa = w.lage === 'bar' && w.bars < 0 && q.del === 'gomd' && !vy.film && (d < 9 || w.nasta() === n), kan = d < N.unge.nar;
      ring.rita(t, dt, { visa, nara: kan, fyllt: q.tag + (ungar[n].tag - w.tagen(n)) });
      if (visa && kan) (vid = true), knapp.g.position.set(x, mark.under(x, z) + 1.35, z);
    });
    knapp.rita(t, dt, vid, true);
  });
}
