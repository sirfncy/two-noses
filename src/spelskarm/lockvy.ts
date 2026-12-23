import * as THREE from 'three';
import { INST } from '../installningar';
import { langs } from '../regler/manbilen';
import { LOCKET } from '../varldar/manen';
import { SOLCELL } from './bilform';
import { klam, mjuk, type Man, type P3 } from './rymdform';

/** Solcellen från månbilen. När bilen tippar lossnar den, studsar och rullar iväg som ett mynt på högkant. Sedan ligger den lutad på sin fjäder tills Kåda lyfter upp den. */
const { sin, cos, PI, atan, exp, hypot } = Math, { rymd: { bil: I } } = INST;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UPP = V(0, 1, 0), R = SOLCELL.r;
/** Fjädern när ingen trycker på den. */
const FRI = 0.62;
/** Så ligger den: kanten och fjäderns ände mot marken, med ovansidan mot kameran. */
const LUTAR = PI / 2 - atan(R / FRI), VILAR = { p: V(LOCKET.x, sin(PI / 2 - LUTAR) * FRI + 0.05, LOCKET.z), q: new THREE.Quaternion().setFromUnitVectors(UPP, V(0.22, cos(LUTAR), sin(LUTAR)).normalize()) };
/** Sekunder från att den lossnar: ett högt skutt, en rullning på kanten och så faller den omkull. */
const SKUTT = 0.6, RULLAR = 1.15, FALLER = 0.7;

export function locket(m: Man) {
  const { r, lock, stoft } = m, b = r.bilen, fran = { p: V(), q: new THREE.Quaternion(), finns: false }, q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = V(), n = V();
  // Vägen på kanten, från platsen där den slår i marken.
  const vag: P3[] = [[-3.5, R, 32.2], [-3.9, R, 29.6], [-2.7, R, 27.2], [LOCKET.x, R, LOCKET.z]], langd = vag.slice(1).reduce((s, q, i) => s + hypot(q[0] - vag[i][0], q[2] - vag[i][2]), 0);
  const kant = (f: number, ut: THREE.Vector3, vrid: THREE.Quaternion) => {
    const [x, y, z] = langs(vag, f), [x2, , z2] = langs(vag, f + 0.02), [x0, , z0] = langs(vag, f - 0.02), l = hypot(x2 - x0, z2 - z0) || 1;
    ut.set(x, y, z);
    n.set((z2 - z0) / l, 0.12, -(x2 - x0) / l).normalize();
    return vrid.setFromUnitVectors(UPP, n).multiply(q2.setFromAxisAngle(UPP, (f * langd) / R));
  };
  let puff = 0;
  m.efter.push((_b, t) => {
    if (b.lage !== 'stannar' && b.lage !== 'klar') return void (fran.finns = false);
    const tid = (b.lage === 'klar' ? b.t + I.stannar : b.t) - I.lossnar;
    if (tid <= 0) return void (fran.p.copy(lock.g.position), fran.q.copy(lock.g.quaternion), (fran.finns = true));
    lock.ut = 1;
    lock.falla();
    const { g } = lock, f0 = tid / SKUTT, f1 = (tid - SKUTT) / RULLAR, f2 = (tid - SKUTT - RULLAR) / FALLER;
    if (f2 >= 1 || !fran.finns) g.position.copy(VILAR.p), g.quaternion.copy(VILAR.q);
    else if (f0 < 1) {
      kant(0, p, q1);
      g.position.lerpVectors(fran.p, p, f0);
      g.position.y += 4 * f0 * (1 - f0) * 1.5;
      g.quaternion.slerpQuaternions(fran.q, q1, mjuk(f0));
    } else if (f1 < 1) {
      kant(1 - (1 - f1) ** 1.7, g.position, g.quaternion);
      g.position.y += Math.abs(sin(f1 * PI * 3)) * 0.4 * (1 - f1) ** 2;
      if (t - puff > 0.07) (puff = t), stoft.puff(p.copy(g.position).setY(0.12), [0, 0.5, 0.4], 0.24, 0.9, '#d5d8ea');
    } else {
      // Den tippar omkull och skallrar till.
      kant(1, p, q1);
      const f = klam(f2 * 1.7) ** 2;
      g.position.lerpVectors(p, VILAR.p, f);
      g.quaternion.slerpQuaternions(q1, VILAR.q, f);
      if (f >= 1) g.quaternion.multiply(q2.setFromAxisAngle(n.set(1, 0, 0), sin(f2 * 34) * 0.1 * exp(-(f2 - 0.59) * 9)));
    }
    lock.fjadra(FRI * (1 + 0.16 * sin(tid * 17) * exp(-tid * 1.6)));
  });
}
