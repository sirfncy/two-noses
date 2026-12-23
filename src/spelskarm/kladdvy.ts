import * as THREE from 'three';
import { INST } from '../installningar';
import { HUNDAR, type Karaktar } from '../karaktarer';
import type { Fabriken, Kladd } from '../regler/fabriken';
import { boll } from './former';
import { fjader, klam, Skara, type P3 } from './fabriksform';
import type { Varldsvy } from './varldsvy';

/** Det som fastnar i pälsen: deg, choklad, grädde och tuggummi i klickar över rygg och huvud, tills hunden skakar av sig det. */
export const KLADDFARG: Record<Kladd, readonly [string, string]> = { deg: ['#fff3d2', '#f3dcae'], choklad: ['#8a5230', '#6f3f24'], gradde: ['#ffffff', '#fbeedd'], tuggummi: ['#ff9ac6', '#ff7fb4'] };
const UPP = new THREE.Vector3(0, 1, 0);

/** Klickarnas platser på en hund, i hundens egna mått: mitten, riktningen ut och storleken. */
function klickar({ skala: s, kropp, huvud }: Karaktar['figur']) {
  const ut: { p: THREE.Vector3; n: THREE.Vector3; r: number }[] = [], lagg = (x: number, y: number, z: number, n: P3, r: number) => ut.push({ p: new THREE.Vector3(x * s, y * s, (z - 0.2) * s), n: new THREE.Vector3(...n).normalize(), r: r * s });
  const [a, b, r1, r2] = kropp[0], [h, , hr] = huvud[0];
  for (const [t, f, r] of [[0.1, -0.5, 0.3], [0.32, 0.62, 0.34], [0.55, -0.15, 0.38], [0.8, 0.7, 0.28], [0.95, -0.55, 0.32]]) {
    const R = (r1 + (r2 - r1) * t) * 0.93, k = (i: number) => a[i] + (b[i] - a[i]) * t;
    lagg(k(0) + Math.sin(f) * R, k(1) + Math.cos(f) * R, k(2), [Math.sin(f), Math.cos(f), 0], r);
  }
  // Huvudet vrider sig, så där sitter allt högt upp.
  for (const [x, y, z, r] of [[0.08, 1, -0.1, 0.42], [-0.5, 0.86, -0.1, 0.26], [0.52, 0.8, 0.1, 0.24]]) {
    const l = Math.hypot(x, y, z);
    lagg(h[0] + (x / l) * hr * 0.95, h[1] + (y / l) * hr * 0.95, h[2] + (z / l) * hr * 0.95, [x, y, z], r);
  }
  return ut;
}

export function kladdvy(vy: Varldsvy, f: Fabriken) {
  const plats = HUNDAR.map((k) => klickar(k.figur)), klick = new Skara(vy, boll(1, '#ffffff', 14), plats.flat().length, { kant: 0.03, skugga: false, farger: true });
  const M = new THREE.Matrix4(), H = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  vy.uppdatera.push((t) => {
    klick.borja();
    vy.v.hundar.forEach((h, i) => {
      const k = f.kladd[i];
      if (k.kvar <= 0) return;
      const mer = ((1 - vy.andel) * INST.steg), in_ = fjader(klam((k.hela - k.kvar) * 5)), ut = klam(k.kvar / 0.5), farg = KLADDFARG[k.vad];
      H.makeRotationY(h.vinkel).setPosition(h.x - h.vx * mer, h.y - h.vy * mer, h.z - h.vz * mer);
      plats[i].forEach((q, j) => {
        // Den rinner långsamt, och krymper när hunden skakar.
        const r = q.r * in_ * (0.25 + 0.75 * ut) * (1 + Math.sin(t * 5 + j * 2) * 0.04);
        M.compose(q.p, Q.setFromUnitVectors(UPP, q.n), S.set(r, r * 0.42, r)).premultiply(H);
        klick.matris(M, farg[j % 3 === 1 ? 1 : 0]);
      });
    });
    klick.klar();
  });
}
