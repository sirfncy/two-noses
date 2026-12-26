import * as THREE from 'three';
import { boll, cyl, farga, ihop, kantad, pa, ror } from '../former';
import { mugg, penna } from '../kontor/form';
import { Samling } from '../kontor/samling';
import { darr, klam, mjuk, mot, nara, type Del, type Scen } from './del';
import { blink, blunda, SKINN, smadino, stallben } from './dinos';
import { golvet, yta } from './mark';
import { P, type G } from './vaxter';
import { DJUNGEL } from '../../varldar/djungeln';

const [STOL, MUGG, PENNA] = DJUNGEL.hinder;
/** En kontorsstol på hjul. */
export const kontorsstol = (): { fot: G; sits: G } => ({
  fot: ihop([kantad(cyl(0.09, 0.11, 0.6, '#5b6478', 10).translate(0, 0.42, 0)), ...[0, 1, 2, 3, 4].flatMap((i) => { const a = i * P * 0.4; return [kantad(ror([[0, 0.2, 0], [Math.sin(a) * 0.62, 0.17, Math.cos(a) * 0.62]], 0.06, '#5b6478', 3, 7)), kantad(pa(boll(0.1, '#2f3444', 9), Math.sin(a) * 0.64, 0.1, Math.cos(a) * 0.64), 0.8)]; })]),
  sits: ihop([kantad(farga(new THREE.SphereGeometry(0.62, 20, 10).scale(1, 0.2, 1), '#4f8fd0').translate(0, 0.76, 0)), kantad(pa(farga(new THREE.SphereGeometry(0.56, 18, 10).scale(1, 0.92, 0.2), '#4f8fd0'), 0, 1.44, -0.56, [-0.12, 0, 0])), kantad(ror([[0, 0.72, -0.4], [0, 0.9, -0.7], [0, 1.3, -0.68]], 0.06, '#5b6478', 7, 7)), ...[-1, 1].map((k) => kantad(ror([[k * 0.56, 0.78, 0], [k * 0.68, 1.06, -0.1], [k * 0.66, 1.08, 0.26]], 0.05, '#2f3444', 7, 6)))]),
});
/** Det som ramlar ur virveln: papper, en penna, en mugg och en kontorsstol. En liten dinosaurie har hittat stolen och snurrar. */
export function skrap(s: Scen): Del {
  const { vy, fast } = s, H = vy.v.hundar, y = (x: number, z: number) => yta(x, z);
  // En penna står rakt upp i marken och en mugg har landat i gräset.
  fast.pynt.lagg(pa(penna(2.3, 0.13, '#ffc93c'), 0, 0, 0, [0, 0, -P / 2 - 0.2]), PENNA.x, y(PENNA.x, PENNA.z) + 0.95, PENNA.z);
  fast.pynt.lagg(mugg(0.42, 0.8, '#f4efe6', '#5c9447', '#e8584a'), MUGG.x, y(MUGG.x, MUGG.z) - 0.04, MUGG.z, [0.1, 0.6, 0.12]);
  const sam = new Samling(0.034), f = kontorsstol(), [sx, sz] = [STOL.x, STOL.z], sy = y(sx, sz), fot = sam.sak(f.fot), sits = sam.sak(f.sits), q = smadino(sam, SKINN.sma3, 0.4);
  fot.position.set(sx, sy, sz);
  sits.position.set(sx, sy, sz);
  sits.add(q.g);
  q.g.position.set(0, 0.86, 0.02);
  q.g.scale.setScalar(0.72);
  vy.rot.add(fot, sits);
  sam.bygg(vy, sz, 8);
  // Tre papper singlar ner ur himlen då och då, lägger sig och blåser i väg igen.
  const papper = new Samling(0.025), ark = [0, 1, 2].map((n) => { const g = papper.sak(kantad(farga(new THREE.BoxGeometry(0.62, 0.02, 0.86, 3, 1, 4), (x, _y, z) => (Math.abs(x) < 0.22 && Math.abs(((z + 9.02) * 7) % 1 - 0.5) < 0.17 && Math.abs(z) < 0.34 ? '#9fb4d0' : '#fffdf6')), 0.6)); vy.rot.add(g); return { g, t: 3 + n * 4.5, x: 0, z: 0, y: 0, liv: 0, sida: 1 }; });
  papper.bygg(vy, -423, 1482);
  let fart = 0.6, varv = 0, skutt = 9;
  return {
    rita(_b, t, dt) {
      const fram = Math.min(H[0].z, H[1].z);
      ark.forEach((a, n) => {
        a.t -= dt;
        if (a.liv <= 0) {
          a.g.visible = false;
          if (a.t > 0 || H[0].ombord || H[1].ombord) return;
          a.sida = -a.sida; a.x = a.sida * (3.4 + ((n * 1.7 + t) % 3)); a.z = fram - 7 - ((t * 3) % 6);
          if (golvet(a.x, a.z) < -0.3 || a.z < -661) return void (a.t = 2);
          a.y = y(a.x, a.z); a.liv = 9;
        }
        a.liv -= dt;
        const e = 9 - a.liv, ner = klam(e / 5), h = (1 - ner) * 11, bort = mjuk(e, 7.6, 9), g = a.g;
        g.visible = true;
        g.position.set(a.x + Math.sin(e * 1.9 + n) * 1.3 * (1 - ner) + bort * a.sida * 5, a.y + 0.04 + h + bort * 2.4, a.z + Math.cos(e * 1.3) * 0.7 * (1 - ner));
        g.rotation.set(Math.cos(e * 1.9 + n) * 0.5 * (1 - ner) + bort * 2, n * 1.3 + e * 0.35 * (1 - ner), Math.cos(e * 1.9 + n) * 0.7 * (1 - ner) + bort);
        if (a.liv <= 0) a.t = 9 + n * 3;
      });
      if (!nara(vy, sz - 4, sz + 4)) return;
      skutt += dt;
      fart = mot(fart, 1.1, 0.5, dt);
      varv += fart * dt;
      sits.rotation.y = varv;
      fot.position.x = sits.position.x = sx + Math.max(0, darr(skutt, 14, 4)) * 0.08;
      q.kropp.position.y = 0.42 + Math.abs(Math.sin(t * 5)) * 0.05 + Math.max(0, darr(skutt, 11, 3)) * 0.35;
      q.ben.forEach((b, i) => stallben(b, q.kropp, i ? 0.16 : -0.16, 0.08, 0.3 + Math.sin(t * 5 + i * P) * 0.12, 0.5));
      q.huvud.rotation.set(-0.1 - klam(fart * 0.05, 0, 0.4), -klam(fart * 0.09, 0, 0.7), 0);
      q.kake.rotation.x = klam(fart * 0.12, 0.05, 0.5);
      q.armar?.forEach((l, i) => (l.rotation.z = (i ? 1 : -1) * (0.3 + klam(fart * 0.16, 0, 1.1))));
      blunda(q, blink(t, 0.7, fart > 5 ? 0.6 : 0));
    },
    // Skäller någon nära snurrar den fortare.
    handelse(_v, h) { if ((h.typ === 'skall' || h.typ === 'klibb') && Math.hypot(h.x - sx, h.z - sz) < 9) (fart = Math.min(13, fart + 6)), (skutt = 0); },
  };
}
