import * as THREE from 'three';
import { INST } from '../../installningar';
import { ANTAL, BORTA, spar, UTE } from '../../regler/djungel/flocken';
import { boll, farga, ihop, kantad, pa, slump, utanSkugga } from '../former';
import { manga } from '../gardsdjur';
import { mjukdjur } from '../oken/form';
import { darr, klam, knappover, mjuk, mot, Tassplats, type Del, type Scen } from './del';
import { fackig, oga, SKINN, type Skinn } from './dinos';
import { yta } from './mark';
import { P, type G } from './vaxter';

const N = INST.dino.flock;
/** Nackens plats på kroppen, höfternas, och hur långa benen är. */
const NACKE = [0, 0.9, 0.3] as const, HOFT = [0.15, 0.5, -0.02] as const;

/** Kroppen med svansen, huvudet och benet: tre former som alla i flocken delar på. Nosen pekar mot +z. */
export function formerna(p: Skinn): { kropp: G; huvud: G; ben: G } {
  return {
    kropp: ihop([mjukdjur([
      [[0, 0.52, -0.04], [0, 0.55, 0.08], 0.25, 0.23, 0.1], [[0, 0.64, 0.14], [0, 0.84, 0.22], 0.14, 0.12, 0.1], [[0, 0.52, -0.24], [0, 0.56, -0.44], 0.15, 0.1, 0.12], [[0, 0.56, -0.44], [0, 0.66, -0.74], 0.1, 0.045, 0.06],
    ], 0.135, (x, y, z) => fackig(p, 0.3, -0.35, 0.5)(x, y - 0.52, z))]),
    huvud: ihop([
      mjukdjur([[[0, 0.06, 0], [0, 0.07, 0.06], 0.2, 0.2, 0.05], [[0, -0.01, 0.17], [0, -0.02, 0.29], 0.13, 0.1, 0.08]], 0.105, (_x, y, z) => (y < -0.04 ? p.mage : z < -0.02 && y > 0.12 ? p.mork : p.ljus)),
      ...[-1, 1].flatMap((k) => oga(k * 0.145, 0.12, 0.1, 0.092, k * 0.6, 0.05, [7, 6])),
      ...[0, 1].map((i) => kantad(pa(farga(new THREE.ConeGeometry(0.045, 0.16, 5), p.mork), 0, 0.26 - i * 0.05, -0.02 - i * 0.09, [-0.5 - i * 0.4, 0, 0]), 0.6)),
    ]),
    // Benet hänger från höften.
    ben: ihop([kantad(pa(boll(0.13, p.mellan, 7), 0, -0.08, 0, [0.3, 0, 0], [0.8, 1.3, 1])), kantad(pa(farga(new THREE.CylinderGeometry(0.05, 0.045, 0.3, 6), p.mellan), 0, -0.31, -0.03, [-0.15, 0, 0]), 0.8), kantad(pa(boll(0.085, p.mork, 7), 0, -0.46, 0.05, [0, 0, 0], [1, 0.55, 1.5]))]),
  };
}

/** Flocken som rusar tvärs över vägen, i fyra strömmar. Alla ritas ihop, tre färger blandade i varje ström. */
export function flocken(s: Scen): Del {
  const { vy, d, liten, stor } = s, F = d.flock, H = vy.v.hundar, { y: Y, stigar } = F.d, mitt = (stigar[0].z + stigar.at(-1)!.z) / 2;
  const alla = stigar.length * ANTAL, skinn = [SKINN.sma, SKINN.sma3, SKINN.sma2], hos = Math.ceil(alla / skinn.length), g = new THREE.Group();
  const slag = skinn.map((p) => { const q = formerna(p); return { kropp: manga(vy, q.kropp, hos, 0.035), huvud: manga(vy, q.huvud, hos, 0.03), ben: manga(vy, q.ben, hos * 2, 0.03) }; });
  for (const q of slag) {
    for (const { m, k } of [q.kropp, q.huvud, q.ben]) (m.frustumCulled = k.frustumCulled = false), g.add(m, k);
    utanSkugga(q.huvud.m); utanSkugga(q.ben.m);
  }
  vy.rot.add(g);
  vy.bitar.push({ g, z: mitt, d: 20 });
  const djur = Array.from({ length: alla }, (_, i) => ({ fas: slump(i, 1), x: NaN, fart: 0, dx: 0, dz: 0, hopp: 0, vrid: 0, huvud: 0, upp: 0, s: 0.92 + slump(i, 2) * 0.22, takt: 0.8 + slump(i, 3) * 0.5 }));
  const o = new THREE.Object3D(), h = new THREE.Object3D(), b = new THREE.Object3D();
  for (const q of [o, h, b]) q.rotation.order = 'YXZ';
  o.add(h, b);
  const plats = new Tassplats(vy, 'klibb', 0, Y, stigar[0].z, 'hall', 0.95, 1.2), knapp = knappover(vy, 'skall', 0, 0, 0, 0.8);
  let damm = 0, hur = 0, skramd = 9;
  const klot = new THREE.Sphere(new THREE.Vector3(0, Y + 0.6, mitt), 24);
  return {
    rita(bild, t, dt) {
      skramd += dt;
      const nara = Math.min(H[0].z, H[1].z) < -10 && Math.max(H[0].z, H[1].z) > -90;
      g.visible &&= nara && vy.syns(klot);
      // Den stora tar spjärn: sänker sig, och skakar mer ju längre han håller emot.
      const D = F.damm, st = H[stor];
      hur = mot(hur, D ? 1 : 0, 12, dt);
      if (hur > 0.02 && !st.bubbla) {
        const q = bild.hundar[stor], kvar = D ? klam(D.t / F.haller) : 0;
        q.hallning = { ...q.hallning, fart: 0, ligger: 0.28 * hur, titta: { sida: Math.sin(t * 2.2) * 0.2 * hur, upp: 0 }, skakar: 0.35 * mjuk(kvar, 0.45, 1) * hur };
      }
      const tur = Math.min(F.tur, stigar.length - 1), nu = F.klar ? null : stigar[tur], fore = F.forbi[stor] <= tur ? 1 : -1;
      if (nu) plats.g.position.set(0, Y + 0.03, nu.z + fore * (nu.halv + 0.75));
      plats.rita(t, dt, !!nu && !D && H[stor].z < -30 && F.stigar[tur].fryst <= 0, !!nu && Math.abs(st.z - nu.z) < nu.halv + N.kliver, !!D);
      if (D) knapp.g.position.set(D.x - stigar[D.n].hall * 1.9, Y + 2.1, stigar[D.n].z);
      knapp.rita(t, dt, !!D && D.t > 0.3, !!D && Math.hypot(H[liten].x - D.x, H[liten].z - stigar[D.n].z) < N.hor);
      if (!g.visible) return;
      const antal = slag.map(() => 0);
      let i = -1;
      for (const q of F.stigar) for (let k = 0; k < ANTAL; k++) {
        const r = djur[++i], u = q.u[k];
        if (u <= BORTA + 0.01 || u < 0) { r.x = NaN; continue; }
        const { hall, halv, z: z0 } = q.d, x = hall * (u - UTE), z = z0 + spar(k, halv), ny = Number.isNaN(r.x) || Math.abs(x - r.x) > 3, steg = ny ? 0 : Math.abs(x - r.x);
        r.x = x;
        if (ny) (r.fart = N.fart[q.nr]), (r.dx = r.dz = r.hopp = r.upp = r.huvud = 0), (r.vrid = (hall * P) / 2);
        r.fart = mot(r.fart, dt ? Math.min(9, steg / dt) : r.fart, 12, dt);
        const f = klam(r.fart / 4.5), still = 1 - f;
        r.fas += steg * 0.72 + dt * still * 0.35;
        // De väjer för hundarna när de står still, så att ingen springer rakt igenom någon.
        let mx = 0, mz = 0, over = 0;
        for (const e of [bild.hundar[0].f.g.position, bild.hundar[1].f.g.position]) {
          const ax = x + r.dx - e.x, az = z + r.dz - e.z, a = Math.hypot(ax, az), n = 1.05;
          if (a < n && e.y < Y + 0.9) (mx += (ax / (a || 1)) * (n - a) * 2.4), (mz += (az / (a || 1)) * (n - a) * 2.4);
          // Den som försöker hoppa över får sällskap i luften.
          if (Math.hypot(x - e.x, z - e.z) < 1.5 && e.y > Y + 0.5) over = Math.max(over, Math.min(1.5, e.y - Y - 0.3));
        }
        r.dx = mot(r.dx, klam(r.dx + mx, -0.7, 0.7) * +(mx !== 0 || still > 0.3), 7, dt); r.dz = mot(r.dz, klam(r.dz + mz, -0.8, 0.8) * +(mz !== 0 || still > 0.3), 7, dt);
        r.hopp = mot(r.hopp, over, 9, dt);
        const lyss = q.fryst > 0, e = bild.hundar[lyss ? liten : stor].f.g.position, mot_ = Math.atan2(e.x - x, e.z - z);
        r.upp = mot(r.upp, lyss ? 1 : still * 0.45, 9, dt);
        // Hela kroppen vänder sig lite, och huvudet resten av vägen.
        const fram = (hall * P) / 2, dv = Math.atan2(Math.sin(mot_ - fram), Math.cos(mot_ - fram)), titta = still > 0.4 ? klam(dv, -2, 2) : 0;
        r.vrid = mot(r.vrid, fram + titta * 0.3, 7, dt);
        r.huvud = mot(r.huvud, titta * 0.55, 9, dt);
        const c = Math.sin(r.fas * P * 2), sprang = Math.abs(Math.sin(r.fas * P)), otalig = still * (1 - r.upp) * Math.max(0, Math.sin(t * 7 * r.takt + i)) * 0.12, X = x + r.dx, Z = z + r.dz;
        const y = Math.abs(X) < 13 ? Y : yta(X, Z), storlek = r.s * Math.min(1, u / 1.6, (UTE * 2 - u) / 1.6);
        o.position.set(X, y + r.hopp + f * sprang * 0.13 + otalig + darr(skramd + slump(i, 5) * 0.12, 9, 5) * 0.05 * +lyss, Z);
        o.rotation.set(0.2 * f - 0.16 * r.upp, r.vrid, c * 0.05 * f);
        o.scale.setScalar(Math.max(0.001, storlek));
        o.updateMatrix();
        const n = i % slag.length, w = slag[n], m = antal[n]++;
        w.kropp.m.setMatrixAt(m, o.matrix);
        h.position.set(...NACKE);
        h.rotation.set(-0.2 * f + 0.12 * r.upp + still * Math.sin(t * 1.7 * r.takt + i) * 0.06, r.huvud + still * (1 - r.upp) * Math.sin(t * 1.3 * r.takt + i * 2) * 0.3, r.upp * Math.sin(i * 3.1) * 0.22);
        h.scale.setScalar(1.12);
        h.updateMatrix();
        w.huvud.m.setMatrixAt(m, MA.multiplyMatrices(o.matrix, h.matrix));
        [-1, 1].forEach((v, a) => {
          const ph = r.fas * P * 2 + (v > 0 ? P : 0);
          b.position.set(v * HOFT[0], HOFT[1] + Math.max(0, Math.cos(ph)) * 0.1 * f, HOFT[2]);
          b.rotation.set(-o.rotation.x + Math.sin(ph) * 0.85 * f, 0, 0);
          b.updateMatrix();
          w.ben.m.setMatrixAt(m * 2 + a, MA.multiplyMatrices(o.matrix, b.matrix));
        });
        // Dammet efter dem.
        if (f > 0.6 && Math.abs(X) < 12 && (damm -= dt) < 0) (damm = 5), vy.puff(X - hall * 0.4, Y + 0.12, Z, '#e8cfa0', 1, 1.1);
      }
      slag.forEach((w, n) => { for (const [q, k] of [[w.kropp, 1], [w.huvud, 1], [w.ben, 2]] as const) (q.m.count = q.k.count = antal[n] * k), (q.m.instanceMatrix.needsUpdate = true); });
    },
    handelse(_vy, e) {
      if (e.typ === 'dino:flockhor') skramd = 0;
      else if (e.typ === 'dino:haller') vy.puff(e.x, Y + 0.15, e.z, '#e8cfa0', 8, 2.4);
      else if (e.typ === 'dino:valts') vy.puff(e.x, e.y, e.z, '#e8cfa0', 14, 4.5);
    },
  };
}
const MA = new THREE.Matrix4();
