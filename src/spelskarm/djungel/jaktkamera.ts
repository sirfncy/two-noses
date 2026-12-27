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
/** I jakten är tyrannosaurien närmast kameran, och hundarna springer framför den. Kameran går så högt att man ser över ryggen på den, och trädet som faller längre fram. */
export function jaktkameran(bild: Bilden, J: Jakten, film: boolean, dt: number) {
  const T = J.tid, med = J.pagar && !(J.lage === 'reser' && T < 1.1) && !(J.lage === 'stannar' && T > 3.9);
  jaktbild.nu = film ? 0 : klam(jaktbild.nu + (med ? dt / 1.5 : -dt / 1.3));
  if (jaktbild.nu <= 0) return;
  const { kam, hundar: [a, b] } = bild, f = mjuk(jaktbild.nu), smal = Math.max(1, 1.35 / kam.aspect), mitt = J.mitt;
  const z = J.lage === 'reser' || J.lage === 'framme' ? Math.max(J.z, (a.f.g.position.z + b.f.g.position.z) / 2) : J.z;
  // När den har ätit upp dem vänder den sig om. Då sjunker kameran ner och ser den i ögonen.
  const ner = J.lage === 'slukar' ? mjuk(T, S.svalj, S.tugg) * +(T < S.svart) : 0;
  // I mål stannar kameran längre bak, så att den syns när den får tillbaka sitt ben.
  mal = klam(mal + (J.lage === 'dyker' || J.lage === 'stannar' || J.lage === 'framme' ? dt / 1.2 : -dt));
  const bak = 5.5 * mjuk(mal);
  kam.getWorldDirection(blick).multiplyScalar(14).add(kam.position);
  kam.position.set(blanda(kam.position.x, mitt * 0.9, f), blanda(kam.position.y, blanda(13.4 * (0.5 + 0.5 * smal) - bak * 0.35, 5.6, ner), f), blanda(kam.position.z, z + blanda(15.6 * smal, 15.4 * smal, ner) + bak, f));
  kam.lookAt(blanda(blick.x, mitt, f), blanda(blick.y, blanda(0, 3.6, ner), f), blanda(blick.z, z - blanda(5.4, 0, ner) + bak, f));
  kam.fov = blanda(kam.fov, 44, f);
  kam.updateProjectionMatrix();
}
