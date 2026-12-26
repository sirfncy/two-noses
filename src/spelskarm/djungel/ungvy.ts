import * as THREE from 'three';
import { Samling } from '../kontor/samling';
import { solhatt } from '../solhatt';
import { blanda, klam, mjuk, mot, type Del, type Scen } from './del';
import { SKINN, smadino, stallben, type Dino } from './dinos';
import { OAR } from '../../varldar/djungeln';
import { golvet } from './mark';
import { Springare } from './rittvy';
import { P } from './vaxter';

/** Så stor är hatten på ungens huvud. Den räcker nästan ner över ögonen. */
export const HATT = 0.78;
/**
 * Ungen ur ägget, med den rosa solhatten på huvudet. Den finns bara i bild: den springer efter hundarna, härmar dem och är aldrig i vägen.
 * Där det inte går att springa seglar den, med hatten som fallskärm. `plats` tar över den i slutet, när den sitter på mammans huvud.
 */
export interface Unge { q: Dino; hatt: THREE.Object3D; g: THREE.Group; plats: ((ut: THREE.Vector3) => number) | null; hattpa: boolean; vinka: number; hoppa: () => void }
export let ungen: Unge | null = null;

export function unge(s: Scen): Del {
  const { vy, d, stor } = s, H = vy.v.hundar, { agg } = d, [bx, bz] = agg.d.bo, sam = new Samling(0.034), q = smadino(sam, SKINN.unge, 1), gar = new Springare(q, 1, 0.9);
  vy.rot.add(q.g);
  sam.bygg(vy, -707, 1146);
  const hatt = solhatt();
  vy.rot.add(hatt);
  const u: Unge = (ungen = { q, hatt, g: q.g, plats: null, hattpa: agg.lage === 'klackt', vinka: 0, hoppa: () => (rider = 0) });
  const p = new THREE.Vector3(bx, 0, bz), mal = new THREE.Vector3(), v = new THREE.Vector3(), fran = new THREE.Vector3();
  let yl = 9, vinkel = 0, ylar = 0, skutt = 9, hopp = 0, rider = 0, hoppat = 0;
  let luften: { t: number; tid: number; at: number; y?: number } | null = null, skarm = 0, lavaz = 0, skymt = 0, sida = 2.4;
  /** Kameran är bakom hundarna. Därför ställer ungen sig aldrig rakt bakom någon av dem, utan så långt åt sidan att båda syns. */
  const skymmer = (x: number, z: number) => H.some((h) => Math.abs(h.x - x) < 1 && z > h.z - 0.3 && z < h.z + 4);
  const fritt = (x: number, halv: number, ut: number[]) => {
    const bra = (k: number) => Math.min(1.5, ...H.map((h) => Math.abs(h.x - x - k))) - Math.abs(x + k - p.x) * 0.02 - Math.max(0, Math.abs(x + k) - halv) * 9;
    return ut.reduce((m, k) => (bra(k) > bra(m) ? k : m));
  };
  /** Där det är gyttja, lava eller hyllor går det inte att springa. */
  const farligt = (z: number) => (z < -695 && z > -805) || z < OAR[0][1] + 3;
  return {
    rita(_bild, t, dt) {
      const tid = agg.lage === 'klackt' ? agg.tid : -1, S = H[stor], narm = Math.min(Math.abs(H[0].z - bz), Math.abs(H[1].z - bz)), syns = tid >= 0 || narm < 40;
      q.g.visible = tid >= 0;
      hatt.visible = syns;
      skutt += dt;
      const n = H[0].antalHopp + H[1].antalHopp;
      if (n !== hoppat) (hoppat = n), (skutt = 0);
      if (tid < 0) {
        // Hatten hänger på en kvist ovanför boet och väntar.
        hatt.position.set(bx - 0.9, 1.62 + Math.sin(t * 1.4) * 0.04, bz - 0.5);
        hatt.rotation.set(0.25, 0.4, 0.3 + Math.sin(t * 1.4) * 0.05);
        hatt.scale.setScalar(HATT * 1.05);
        return;
      }
      if (u.plats) {
        vinkel = u.plats(mal);
        const e = Math.min(1, (rider = Math.min(1, rider + dt / 0.9)));
        p.lerpVectors(p, mal, e >= 1 ? 1 : mjuk(e));
        gar.rita(p.x, p.y + Math.sin(e * P) * (e < 1 ? 1.2 : 0), p.z, vinkel, t, 0);
        q.huvud.rotation.set(-0.12 + Math.sin(t * 2) * 0.05, 0, Math.sin(t * 6) * 0.16 * u.vinka);
        q.kropp.rotation.z = Math.sin(t * 6) * 0.12 * u.vinka;
      } else {
        const sist = H[0].z > H[1].z ? H[0] : H[1], fara = tid > 6 && (farligt(sist.z) || farligt(p.z)), fast2 = sist.paMarken && !sist.ombord && !sist.bubbla;
        if (fara || luften) {
          // Mellan öarna och hyllorna seglar den efter dem, med hatten som fallskärm.
          if (d.lava.paVag && Math.abs(p.z - lavaz) < 3.4) p.z += d.lava.z - lavaz;
          lavaz = d.lava.z;
          const l = Math.hypot(sist.x - p.x, (sist.y - p.y) * 2, sist.z - p.z);
          const flott = d.lava.paPlattan(sist), halv = flott ? 2.4 : sist.z < -760 && sist.z > -805 ? 8 : 4.4;
          skymt = skymmer(p.x, p.z) ? skymt + dt : 0;
          if (!luften && fast2 && (l > 3.3 || skymt > 0.35)) (luften = { t: 0, tid: 0.7 + Math.min(2, l / 11), at: fritt(sist.x, halv, [1.7, -1.7, 2.7, -2.7, 3.6, -3.6]) }), fran.copy(p);
          if (luften) {
            luften.t += dt;
            const e = klam(luften.t / luften.tid);
            mal.set(klam(sist.x + luften.at, -halv, halv), fast2 ? sist.y : luften.y ?? sist.y, flott ? klam(sist.z + 0.5, d.lava.z - 1.5, d.lava.z + 1.5) : sist.z + 0.5);
            if (fast2) luften.y = sist.y;
            p.lerpVectors(fran, mal, e);
            p.y = blanda(fran.y, mal.y, mjuk(e, 0, 0.5)) + Math.sin(e ** 0.7 * P) * (1.3 + luften.tid * 0.9);
            vinkel = Math.atan2(mal.x - fran.x, mal.z - fran.z);
            gar.rita(p.x, p.y, p.z, vinkel, t, 0);
            q.kropp.rotation.set(-0.3 + Math.sin(t * 5) * 0.12, 0, Math.sin(t * 3.4) * 0.14);
            q.ben.forEach((b, i) => stallben(b, q.kropp, i ? 0.17 : -0.17, 0.08 + Math.sin(t * 9 + i * 2) * 0.05, 0.1 + Math.sin(t * 8 + i * 3) * 0.12, 0.6));
            skarm = Math.sin(Math.min(1, e * 1.05) * P) ** 0.5 || 0;
            if (e >= 1) luften = null;
          } else { skarm = 0; vinkel = mot(vinkel, Math.atan2(S.x - p.x, S.z - p.z), 6, dt); gar.rita(p.x, p.y, p.z, vinkel, t, 0, Math.abs(Math.sin(t * 6)) * 0.1 * +(Math.sin(t * 0.8) > 0.4)); }
        } else {
          skarm = 0;

          const [ax, az] = tid < 2.6 ? [bx, bz] : plats();
          // Först kliver den ur skalet, tittar på hundarna och får hatten på huvudet.
          const ur = mjuk(tid, 0.25, 0.8);
          if (tid < 2.6) { p.set(bx, blanda(0.16, 0.34, ur), bz); vinkel = Math.atan2((H[0].x + H[1].x) / 2 - bx, (H[0].z + H[1].z) / 2 - bz); }
          else {
            const dx = ax - p.x, dz = az - p.z, l = Math.hypot(dx, dz), f = klam((l - 0.25) * 3.2, 0, l > 6 ? 12 : 7.6);
            if (l > 26) p.set(ax, 0, az);
            else if (l > 0.3) { p.x += (dx / l) * f * dt; p.z += (dz / l) * f * dt; }
            const vill = l > 0.7 ? Math.atan2(dx, dz) : Math.atan2(S.x - p.x, S.z - p.z);
            let dv = vill - vinkel; while (dv > P) dv -= P * 2; while (dv < -P) dv += P * 2;
            vinkel += dv * Math.min(1, dt * 9);
            const y = golvet(p.x, p.z), gol = y < -0.6 ? 0.15 : y;
            p.y = tid < 3.4 ? mot(p.y, gol, 7, dt) : mot(p.y, gol, 12, dt);
          }
          // Hoppar hundarna hoppar den också, lite för sent.
          if (skutt > 0.16 && skutt < 0.2 && !hopp) hopp = 0.001;
          if (hopp > 0) (hopp += dt / 0.5), hopp >= 1 && (hopp = 0);
          gar.rita(p.x, p.y + Math.sin(hopp * P) * 0.7, p.z, vinkel, t, dt, tid < 2.6 && tid > 1.6 ? Math.abs(Math.sin(t * 9)) * 0.12 : 0);
        }
      }
      ylar = mot(ylar, +(yl < 1.6), 7, dt);
      yl += dt;
      q.huvud.rotation.x -= ylar * 0.9;
      q.kake.rotation.x = Math.max(q.kake.rotation.x, ylar * 0.5, tid < 1.4 ? 0.35 : 0);
      if (!u.hattpa && tid > 2.0) u.hattpa = true;
      // Hatten dimper ner på huvudet, för stor men helt perfekt.
      const fall = mjuk(tid, 1.35, 1.85);
      if (u.plats === null || u.hattpa) {
        q.g.updateMatrixWorld(true);
        q.huvud.localToWorld(v.set(0, 0.15, -0.02));
        hatt.position.set(blanda(bx - 0.9, v.x, fall), fall < 1 ? blanda(1.62, v.y, fall) + Math.sin(fall * P) * 0.5 : v.y, blanda(bz - 0.5, v.z, fall));
        q.huvud.getWorldQuaternion(hatt.quaternion);
        hatt.rotateX(-0.12);
        hatt.position.y += skarm * 0.42;
        hatt.scale.setScalar(HATT * (1 + Math.max(0, 0.18 - Math.abs(tid - 1.95)) * 0.8));
      }
      function plats(): [number, number] {
        // Den springer i hundarnas spår, två meter efter den som är sist, och aldrig framför någon.
        const sist = H[0].z > H[1].z ? H[0] : H[1], z = sist.z + 1.5;
        if (skymmer(sist.x + sida, z) || Math.abs(sist.x + sida) > 9) sida = fritt(sist.x, 9, [2.4, -2.4, 3.6, -3.6]);
        const x = sist.x + sida;
        return [klam(x, -11, 11), Math.min(z, bz + 3)];
      }
    },
    handelse(_v, h) {
      if (h.typ === 'yl') yl = 0;
    },
  };
}
