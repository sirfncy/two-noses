import * as THREE from 'three';
import { INST } from '../../installningar';
import type { Jakten } from '../../regler/djungel/jakten';
import type { Bilden } from '../kapitelvy';
import { blanda, klam, mjuk } from './del';

const S = INST.dino.jakt.sluk;
/** Hur mycket av jaktens kamera det är: 0 är den vanliga och 1 är bakom tyrannosaurien. */
export const jaktbild = { nu: 0 };
const blick = new THREE.Vector3();
let mal = 0;
let gung = 0, vid = 0, efter = 0, fall = 0;
/** I jakten är tyrannosaurien närmast kameran, och hundarna springer framför den. Kameran ligger så lågt att man ser vart de är på väg, och precis så högt att hundarna syns på var sin sida om ryggen. Den lutar med i huggen, och bilden vidgas med farten. */
export function jaktkameran(bild: Bilden, J: Jakten, film: boolean, dt: number) {
  const T = J.tid, med = J.pagar && !(J.lage === 'reser' && T < 0.75) && !(J.lage === 'stannar' && T > 3.9);
  jaktbild.nu = film ? 0 : klam(jaktbild.nu + (med ? dt / (J.lage === 'reser' ? 1.9 : 1.5) : -dt / 1.3));
  if (jaktbild.nu <= 0) return;
  const { kam, hundar: [a, b] } = bild, f = mjuk(jaktbild.nu), smal = Math.max(1, 1.35 / kam.aspect), mitt = J.mitt;
  const z = J.lage === 'reser' || J.lage === 'framme' ? Math.max(J.z, (a.f.g.position.z + b.f.g.position.z) / 2) : J.z;
  // När den äter upp dem åker kameran ut åt sidan och ner, så att man ser käkarna, hundarna och hur den sväljer.
  const ner = J.lage === 'slukar' ? mjuk(T, 0, 0.42) * +(T < S.svart) : 0;
  // I mål stannar kameran längre bak, så att den syns när den får tillbaka sitt ben.
  mal = klam(mal + (J.lage === 'dyker' || J.lage === 'stannar' || J.lage === 'framme' ? dt / 1.2 : -dt));
  // Hamnar tyrannosaurien längre bak följer kameran med den, så att den aldrig hamnar i bilden framför hundarna.
  efter += ((J.lage === 'springer' ? Math.max(0, J.avst - INST.dino.jakt.avst) : 0) - efter) * Math.min(1, dt * 7);
  // Ramlar den raklång backar kameran ett stycke till, så att man ser det.
  fall += (+(J.lage === 'springer' && J.ramlar && J.snubbel > 0.35) - fall) * Math.min(1, dt * (J.ramlar ? 5 : 2.2));
  const m = mjuk(mal), bak = 5.5 * m + efter * 0.8 + fall * 4.6, hugg = J.bytet < 0 ? 0 : (J.bytet ? 1 : -1) * J.fall[J.nu] * (1 - J.upp[J.nu]);
  gung += (hugg - gung) * Math.min(1, dt * 5);
  vid += ((J.lage === 'springer' ? klam((J.fart - 6) / 4.6) : 0) - vid) * Math.min(1, dt * 2);
  kam.getWorldDirection(blick).multiplyScalar(14).add(kam.position);
  kam.position.set(blanda(kam.position.x, blanda(mitt - gung * 0.5, mitt + 10, ner), f), blanda(kam.position.y, blanda(blanda((8.6 + efter * 0.62 + fall * 0.9) * (0.5 + 0.5 * smal), 17.4 * (0.5 + 0.5 * smal) - 1.9, m), 4.6, ner), f), blanda(kam.position.z, z + blanda(blanda(11.6, 15.6, m) * smal, 6.6, ner) + bak, f));
  kam.lookAt(blanda(blick.x, blanda(mitt + gung * 0.9, mitt - 0.2, ner), f), blanda(blick.y, blanda(blanda(1.5, 0, m), 3.9, ner), f), blanda(blick.z, z - blanda(blanda(8, 5.4, m), -2.6, ner) + bak + fall * 2.4, f));
  kam.rotateZ(gung * 0.035 * f);
  kam.fov = blanda(kam.fov, blanda(blanda(48 + 8 * vid, 44, m), 56, ner), f);
  kam.updateProjectionMatrix();
}
