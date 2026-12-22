import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { boll, farga, kantad, pa, sak } from './former';
import { ihav, samman } from './havsfarg';

type G = THREE.BufferGeometry;
const P = Math.PI, { sin, cos } = Math;
/** Ett runt öga med mörk mitt och en glansprick. */
export const oga = (x: number, y: number, z: number, r: number, ut: number) => [pa(boll(r, '#fffdf4', 11), x, y, z), pa(boll(r * 0.62, '#17151a', 9), x + ut * r * 0.3, y, z + r * 0.52), pa(boll(r * 0.2, '#fff', 5), x + ut * r * 0.3 + r * 0.22, y + r * 0.26, z + r * 1.02)].map((g) => kantad(g, 0));

/** Blåsfisken som form: en boll med radien 1 som tittar mot kameran. Taggarna, fenorna och stjärten rör sig för sig. */
export function blasform(nr = 0) {
  const c = new THREE.Color(), inre = new THREE.Group();
  const farg = (_x: number, h: number, d: number) => c.set(h < -0.18 ? '#fff6dc' : brus(_x * 4.2 + nr, h * 4.2, d * 4.2) > 0.6 ? '#c4722a' : '#ffbf3a');
  const taggar = ihav(sak(samman(Array.from({ length: 44 }, (_, i) => {
    const h = 1 - (2 * (i + 0.5)) / 44, a = i * 2.39996, r = Math.sqrt(1 - h * h), n = new THREE.Vector3(cos(a) * r, h, sin(a) * r);
    return n.z > 0.72 ? null : farga(new THREE.ConeGeometry(0.075, 0.36, 5).translate(0, 0.14, 0), '#fff3cf').applyMatrix4(new THREE.Matrix4().compose(n.clone().multiplyScalar(0.98), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), new THREE.Vector3(1, 1, 1)));
  }).filter((q_): q_ is G => !!q_)), 0.03), 0.03);
  // Kroppen och ansiktet i ett.
  const kropp = ihav(sak(samman([kantad(farga(new THREE.SphereGeometry(1, 26, 18), farg), 1.3), ...[...oga(-0.4, 0.28, 0.82, 0.21, -1), ...oga(0.4, 0.28, 0.82, 0.21, 1), kantad(pa(farga(new THREE.TorusGeometry(0.13, 0.065, 7, 14), '#ff8a6b'), 0, -0.1, 1.0), 0.02), ...[-1, 1].map((s) => kantad(pa(boll(0.13, '#ff9d8a', 8), s * 0.58, 0.0, 0.8, [0, s * 0.6, 0], [1, 0.65, 0.3]), 0))].map((g) => g.translate(0, 0, 0.02))]), 0.03), 0.03);
  const fena = (l: number, b: number) => { const f = new THREE.SphereGeometry(0.5, 10, 7).scale(l, 0.09, b).translate(l * 0.45, 0, 0); return farga(f, (u) => (Math.floor(u * 9) % 2 ? '#ffd76a' : '#f0982f')); };
  const fenor = [-1, 1].map((s) => { const m = ihav(sak(fena(0.62, 0.5), 0.025), 0.025), h = new THREE.Group(); h.position.set(s * 0.86, -0.02, 0.05); if (s < 0) m.rotation.y = P; h.add(m); inre.add(h); return h; }), stjart = ihav(sak(fena(0.7, 0.62), 0.025), 0.025), stj = new THREE.Group();
  stjart.rotation.set(P / 2, P / 2, 0, 'YXZ');
  stj.position.z = -0.92;
  stj.add(stjart);
  inre.add(kropp, taggar, stj);
  // De små delarna behöver ingen egen skugga.
  for (const h of [taggar, ...fenor, stj]) h.traverse((o) => (o.castShadow = false));
  return {
    inre,
    /** s är radien, upp hur uppblåst den är (0 till 1) och fart hur fort fenorna slår. */
    rita(t: number, s: number, upp: number, fart: number) {
      inre.scale.set(s * (0.88 + 0.14 * upp), s * (0.78 + 0.24 * upp), s);
      taggar.scale.setScalar(0.72 + 0.28 * upp);
      fenor.forEach((h, i) => (h.rotation.z = (i ? 1 : -1) * (0.2 + sin(t * fart) * 0.5)));
      stj.rotation.y = sin(t * fart * 0.85) * 0.5;
    },
  };
}
