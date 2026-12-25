import * as THREE from 'three';
import { iSkogen } from '../regler/skogen';
import { boll, farga, ihop, sak, slump, utanSkugga } from './former';
import type { G } from './skogsform';
import type { Varldsvy } from './varldsvy';

/** Det som bara är roligt: igelkotten som rullar ihop sig. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** Taggar över en del av ett klot, ljusa i spetsen. fri säger var det inte växer några. */
function taggar(r: [number, number, number], antal: number, l: number, fri: (x: number, y: number, z: number) => boolean): G[] {
  const ut: G[] = [], upp = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), rot = new THREE.Quaternion();
  for (let i = 0; i < antal; i++) {
    const y = 1 - ((i + 0.5) / antal) * 2, k = Math.sqrt(1 - y * y), a = i * 2.39996, x = Math.cos(a) * k, z = Math.sin(a) * k;
    if (fri(x, y, z)) continue;
    n.set(x / r[0], y / r[1], z / r[2]).normalize();
    // Taggarna ligger bakåt.
    n.z -= 0.45;
    ut.push(farga(new THREE.ConeGeometry(0.036, l * (0.85 + slump(i, 3) * 0.3), 5).translate(0, l * 0.32, 0), (_x, ty) => (ty > l * 0.42 ? '#ffe9b4' : ty > l * 0.1 ? '#b0713f' : '#6d4433')).applyQuaternion(rot.setFromUnitVectors(upp, n.normalize())).translate(x * r[0] * 0.93, y * r[1] * 0.93, z * r[2] * 0.93));
  }
  return ut;
}
export function igelkotten(vy: Varldsvy) {
  const s = iSkogen(vy.v), g = new THREE.Group(), vaken = new THREE.Group(), huvud = new THREE.Group(), klot = new THREE.Group(), luta = new THREE.Group();
  vaken.add(sak(ihop([boll(1, '#8a5638', 18).scale(0.36, 0.33, 0.46).translate(0, 0.36, -0.06), ...taggar([0.38, 0.35, 0.48], 210, 0.2, (_x, y, z) => y < -0.25 || (z > 0.62 && y < 0.55)).map((q) => q.translate(0, 0.36, -0.06)), boll(1, '#ffdca0', 14).scale(0.3, 0.2, 0.4).translate(0, 0.2, 0)]), 0.022));
  huvud.add(sak(ihop([boll(1, '#ffe4b0', 16).scale(0.24, 0.22, 0.25), boll(1, '#f5cd90', 12).scale(0.1, 0.09, 0.2).translate(0, -0.03, 0.24), boll(0.058, '#33222b', 10).translate(0, 0.01, 0.44), ...[-1, 1].flatMap((k) => [boll(0.046, '#2b1c29', 10).translate(k * 0.115, 0.07, 0.19), boll(0.015, '#ffffff', 6).translate(k * 0.115 + 0.012, 0.09, 0.232), boll(1, '#dc9a68', 10).scale(0.075, 0.08, 0.035).translate(k * 0.19, 0.17, 0.02), boll(0.045, '#f2b39b', 8).scale(1, 0.6, 0.5).translate(k * 0.155, -0.02, 0.2)])]), 0.02));
  huvud.position.set(0, 0.32, 0.4);
  // Tassarna går två och två, snett över kroppen.
  const ben = [1, -1].map((s) => { const b = utanSkugga(sak(ihop([-1, 1].map((x) => boll(1, '#d3ac83', 10).scale(0.075, 0.06, 0.11).translate(x * 0.2, 0, x * s * 0.24))), 0.018)); vaken.add(b); return { b, s }; });
  vaken.add(huvud);
  klot.add(sak(ihop([boll(0.37, '#8a5638', 18), ...taggar([0.38, 0.38, 0.38], 230, 0.2, () => false)]), 0.022));
  luta.add(klot);
  luta.position.y = 0.42;
  g.add(vaken, luta);
  vy.rot.add(g);
  let bollig = 0, [fx, fz] = s.igelkotten(), vinkel = 0.6, rull = 0, gang = 0;
  vy.uppdatera.push((t, dt) => {
    const [x, z] = s.igelkotten(), dx = x - fx, dz = z - fz, d = Math.hypot(dx, dz), k = s.igelkott;
    g.visible = Math.abs(z - (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2) < 50;
    (fx = x), (fz = z);
    // Den rullar ihop sig fort, och tittar försiktigt fram igen.
    bollig += ((k.boll > 0.35 ? 1 : 0) - bollig) * (1 - Math.exp(-dt * (k.boll > 0.35 ? 22 : 7)));
    if (d > 0.0005) (vinkel = Math.atan2(dx, dz)), (rull += d / 0.42), (gang += d * 9);
    const b = klam(bollig * 1.15 - 0.08), nosa = Math.sin(t * 7) * 0.5 + 0.5, runt = Math.sin(t * 0.7);
    g.position.set(x, 0, z);
    g.rotation.y = b > 0.5 ? vinkel : vinkel + 0.5 * runt * (1 - b);
    vaken.visible = b < 0.97;
    luta.visible = b > 0.03;
    vaken.scale.set(1 - 0.35 * b, 1 - 0.1 * b, 1 - 0.55 * b);
    luta.scale.setScalar(Math.max(0.01, b * (1 + 0.12 * Math.sin(b * P))));
    klot.rotation.x = rull;
    luta.position.y = 0.42 + Math.abs(Math.sin(rull * 0.5)) * 0.1 * (d > 0.0005 ? 1 : 0);
    huvud.rotation.set(0.16 - 0.22 * nosa * (0.5 + 0.5 * Math.sin(t * 1.3)), 0.35 * Math.sin(t * 1.1), 0);
    huvud.position.z = 0.4 - 0.3 * b;
    ben.forEach(({ b: q, s: sida }) => (q.position.y = 0.06 + Math.max(0, Math.sin(gang + (sida > 0 ? 0 : P))) * 0.06));
  });
}
