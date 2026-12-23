import * as THREE from 'three';
import { HUNDAR, type Karaktar } from '../karaktarer';
import type { Fabriken, Kladd } from '../regler/fabriken';
import { boll } from './former';
import { fjader, klam, Skara } from './fabriksform';
import type { Hund } from './hund';
import type { Varldsvy } from './varldsvy';

/** Det som fastnar i pälsen: deg, choklad, grädde, tuggummi och segt socker i klickar över rygg och huvud, tills hunden skakar av sig det. */
export const KLADDFARG: Record<Kladd, readonly [string, string]> = { deg: ['#fff3d2', '#f3dcae'], choklad: ['#8a5230', '#6f3f24'], gradde: ['#ffffff', '#fbeedd'], tuggummi: ['#ff9ac6', '#ff7fb4'], socker: ['#ff5c9e', '#ffa3cb'] };
const UPP = new THREE.Vector3(0, 1, 0);

/** Klickarnas platser på en hund, i kroppens och huvudets egna mått: mitten, riktningen ut och storleken. */
function klickar({ kropp, huvud, nacke, framben }: Karaktar['figur']) {
  const ut: { huvud: boolean; p: THREE.Vector3; n: THREE.Vector3; r: number }[] = [], hoft = framben[0][0][1];
  const [a, b, r1, r2] = kropp[0], [h, , hr] = huvud[0];
  for (const [t, f, r] of [[0.1, -0.5, 0.3], [0.32, 0.62, 0.34], [0.55, -0.15, 0.38], [0.8, 0.7, 0.28], [0.95, -0.55, 0.32]]) {
    const R = (r1 + (r2 - r1) * t) * 0.93, k = (i: number) => a[i] + (b[i] - a[i]) * t;
    ut.push({ huvud: false, p: new THREE.Vector3(k(0) + Math.sin(f) * R, k(1) + Math.cos(f) * R - hoft, k(2)), n: new THREE.Vector3(Math.sin(f), Math.cos(f), 0), r });
  }
  // Högt upp på huvudet, så att ögonen alltid syns.
  for (const [x, y, z, r] of [[0.08, 1, -0.1, 0.42], [-0.5, 0.86, -0.1, 0.26], [0.52, 0.8, 0.1, 0.24]]) {
    const n = new THREE.Vector3(x, y, z).normalize();
    ut.push({ huvud: true, p: new THREE.Vector3(h[0] - nacke[0], h[1] - nacke[1], h[2] - nacke[2]).addScaledVector(n, hr * 0.95), n, r });
  }
  return ut;
}

/** Klickarna sitter fast på kroppen och huvudet, hur hunden än ligger eller lutar sig. Ritas när hundarna har ställt sig. */
export function kladdvy(vy: Varldsvy, f: Fabriken) {
  const plats = HUNDAR.map((k) => klickar(k.figur)), klick = new Skara(vy, boll(1, '#ffffff', 14), plats.flat().length, { kant: 0.03, skugga: false, farger: true });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  return (hundar: readonly Hund[], t: number) => {
    klick.borja();
    hundar.forEach(({ f: d }, i) => {
      const k = f.kladd[i];
      if (k.kvar <= 0) return;
      const in_ = fjader(klam((k.hela - k.kvar) * 5)), ut = klam(k.kvar / 0.5), farg = KLADDFARG[k.vad];
      d.g.updateMatrixWorld(true);
      plats[i].forEach((q, j) => {
        // Den rinner långsamt, och krymper när hunden skakar.
        const r = q.r * in_ * (0.25 + 0.75 * ut) * (1 + Math.sin(t * 5 + j * 2) * 0.04);
        M.compose(q.p, Q.setFromUnitVectors(UPP, q.n), S.set(r, r * 0.42, r)).premultiply((q.huvud ? d.huvud : d.kropp).matrixWorld);
        klick.matris(M, farg[j % 3 === 1 ? 1 : 0]);
      });
    });
    klick.klar();
  };
}
