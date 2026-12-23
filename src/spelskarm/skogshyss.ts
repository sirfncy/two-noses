import * as THREE from 'three';
import { iSkogen } from '../regler/skogen';
import { SKOGEN } from '../varldar/bokskogen';
import { boll, farga, ihop, sak, slump, utanSkugga } from './former';
import { tjocktlov, type G } from './skogsform';
import { Klunga, lys, type Plats } from './skogsljus';
import type { Pensel, Varldsvy } from './varldsvy';

/** Det som bara är roligt: lövhögarna att rusa igenom och igelkotten som rullar ihop sig. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

interface Lov extends Plats { vx: number; vy: number; vz: number; hem: number; snurr: THREE.Vector3; vilar: boolean }
/** Högar av torra kopparlöv. De yr upp där en hund springer och landar där de hamnar. */
export function lovhogarna(vy: Varldsvy, { smatt }: Pensel) {
  const TON = ['#ff9a45', '#ffc050', '#ee6f3c', '#ffdf80', '#d4566a', '#f58433'].map((f) => new THREE.Color(f)), alla: Lov[] = [], N = 118, q = new THREE.Quaternion(), e = new THREE.Euler();
  SKOGEN.lov.forEach(([x, z, r], h) => {
    // Under löven ligger en låg kulle, så att högen aldrig blir ihålig.
    smatt(z, farga(new THREE.SphereGeometry(r * 0.66, 26, 8, 0, 2 * P, 0, P / 2), (px, py, pz) => ['#d9733f', '#ee8c48', '#bf5f3e'][Math.floor(slump(Math.round(px * 7), Math.round(pz * 7) + Math.round(py * 5)) * 3)]).scale(1, 0.2, 1).translate(x, 0.01, z));
    for (let i = 0; i < N; i++) {
      const n = i + h * 200, a = slump(n, 1) * 2 * P, d = Math.sqrt(slump(n, 2)) * r * 1.04, y = 0.05 + Math.max(0, 1 - (d / r) ** 2) * (0.12 + 0.52 * slump(n, 3));
      alla.push({ x: x + Math.cos(a) * d, y, z: z + Math.sin(a) * d, s: 0.44 + slump(n, 4) * 0.2, vaken: 0, farg: TON[n % 6], q: new THREE.Quaternion().setFromEuler(new THREE.Euler((slump(n, 5) - 0.5) * 1.3, slump(n, 6) * 6.3, (slump(n, 7) - 0.5) * 1.3)), vx: 0, vy: 0, vz: 0, hem: 0.05 + slump(n, 8) * 0.1, snurr: new THREE.Vector3(slump(n, 9) - 0.5, slump(n, 10) - 0.5, slump(n, 11) - 0.5).multiplyScalar(9), vilar: true });
    }
  });
  const klunga = new Klunga(vy, lys(tjocktlov(1, '#ffffff', 0.09, 0.3), 0), alla, 0.026, { skugga: true });
  vy.uppdatera.push((t, dt) => {
    const { hundar } = vy.v, z = (hundar[0].z + hundar[1].z) / 2;
    if (SKOGEN.lov.every(([, lz]) => Math.abs(lz - z) > 60)) return void (klunga.g.visible = false);
    const fart = hundar.map((h) => (h.y < 0.7 ? Math.hypot(h.vx, h.vz) : 0));
    alla.forEach((l, i) => {
      hundar.forEach((h, k) => {
        const dx = l.x - h.x, dz = l.z - h.z, d = Math.hypot(dx, dz);
        if (fart[k] < 1.4 || d > 0.85 || l.y > h.y + 0.9 || l.vy > 0.6) return;
        const s = slump(i, Math.floor(t * 9)), ut = (0.7 + s) / Math.max(0.3, d);
        (l.vx = dx * ut + h.vx * (0.2 + 0.3 * s)), (l.vz = dz * ut + h.vz * (0.2 + 0.3 * s)), (l.vy = 2 + s * 2.6), (l.vilar = false);
      });
      if (l.vilar) return;
      // Ett löv faller långsamt och singlar åt sidorna.
      const luft = Math.exp(-2.1 * dt);
      (l.vx = l.vx * luft + Math.sin(t * 5 + i) * 1.6 * dt), (l.vz = l.vz * luft + Math.cos(t * 4.3 + i * 2) * 1.6 * dt), (l.vy = Math.max(-1.15, l.vy - 6.5 * dt));
      (l.x += l.vx * dt), (l.y += l.vy * dt), (l.z += l.vz * dt);
      l.q!.premultiply(q.setFromEuler(e.set(l.snurr.x * dt, l.snurr.y * dt, l.snurr.z * dt)));
      if (l.y > l.hem || l.vy > 0) return;
      (l.y = l.hem), (l.vx = l.vz = l.vy = 0), (l.vilar = true);
      l.q!.setFromEuler(e.set((slump(i, 21) - 0.5) * 0.7, slump(i, Math.floor(t)) * 6.3, (slump(i, 23) - 0.5) * 0.7));
    });
    klunga.rita(z);
  });
}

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
  const ben = [-1, 1].flatMap((x) => [-1, 1].map((z) => { const b = utanSkugga(sak(boll(1, '#d3ac83', 10).scale(0.075, 0.06, 0.11), 0.018)); b.position.set(x * 0.2, 0.06, z * 0.24); vaken.add(b); return { b, x, z }; }));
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
    ben.forEach(({ b: q, x: bx, z: bz }) => (q.position.y = 0.06 + Math.max(0, Math.sin(gang + (bx * bz > 0 ? 0 : P))) * 0.06));
  });
}
