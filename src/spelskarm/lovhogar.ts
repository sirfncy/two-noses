import * as THREE from 'three';
import { INST } from '../installningar';
import { iSkogen } from '../regler/skogen';
import type { Lovhog } from '../regler/lovhogar';
import { farga, slump } from './former';
import type { Bilden } from './kapitelvy';
import { boklov, tjocktlov } from './skogsform';
import { Klunga, lys, type Plats } from './skogsljus';
import type { Pensel, Varldsvy } from './varldsvy';

/** Högar av torra kopparlöv. De yr upp där en hund springer, sprutar upp i en krans när någon landar och virvlar runt när båda gör det samtidigt. Alla löv i hela skogen ritas i ett enda anrop, och bara de högar som är nära räknas ut. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Så många löv ritas som mest på en gång, och så långt bort och bakom hundarna syns en hög. */
const HOGST = 640, BORT = 52, BAK = 12;
interface Lov extends Plats { vx: number; vy: number; vz: number; hem: number; snurr: THREE.Vector3; vilar: boolean; nr: number; x0: number; y0: number; z0: number; q0: THREE.Quaternion }
/** Så hög är högen så här långt från mitten. En djup hög når en liten hund till öronen. */
const hojden = (q: Lovhog, d: number) => Math.max(0, 1 - (d / q.r) ** 2) * (0.3 + 0.12 * q.r + 0.2 * q.djup);

export function lovhogarna(vy: Varldsvy, { smatt }: Pensel) {
  const s = iSkogen(vy.v), { lov } = s, TON = ['#ff9a45', '#ffc050', '#ee6f3c', '#ffdf80', '#d4566a', '#f58433'].map((f) => new THREE.Color(f)), q_ = new THREE.Quaternion(), e = new THREE.Euler(), liten = vy.v.med('skall');
  const hogar = lov.d.map((q, h) => {
    // Under löven ligger en låg kulle av löv som aldrig rör sig, så att högen aldrig blir ihålig eller slät.
    const H = 0.12 + 0.05 * q.r + 0.1 * q.djup, R = q.r * 0.72, kulle = (d: number) => H * 0.92 * Math.sqrt(Math.max(0, 1 - (d / R) ** 2));
    smatt(q.z, farga(new THREE.SphereGeometry(R, 18, 5, 0, 2 * P, 0, P / 2), () => '#7d3530').scale(1, (H * 0.92) / R, 1).translate(q.x, 0.005, q.z));
    smatt(q.z, ...Array.from({ length: Math.round(16 * q.r * q.r) }, (_, i) => {
      const n = 900 + i + h * 131, a = i * 2.4, d = Math.sqrt((i + 0.5) / (16 * q.r * q.r)) * q.r * 0.92, l = 0.44 + 0.2 * slump(n, 1), brant = d < R ? Math.min(0.9, Math.atan((H * 0.92 * d) / (R * Math.sqrt(R * R - d * d)))) : 0;
      const g = boklov(l, ['#d0603c', '#e58344', '#b84a4a', '#ecaa52', '#a8443f', '#da7038'][n % 6], 0.1).rotateY(slump(n, 2) * 6.3).rotateX((slump(n, 3) - 0.5) * 0.4);
      return g.applyQuaternion(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)), -brant)).translate(q.x + Math.cos(a) * d, kulle(d) + 0.035 + 0.035 * slump(n, 4), q.z + Math.sin(a) * d);
    }));
    const N = Math.min(210, Math.round((34 + 22 * q.r * q.r) * (1 + 0.35 * q.djup)));
    const alla = Array.from({ length: N }, (_, i): Lov => {
      const n = i + h * 250, a = slump(n, 1) * 2 * P, d = Math.sqrt(slump(n, 2)) * q.r * 1.04, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d, y = 0.05 + hojden(q, d) * (0.2 + 0.8 * slump(n, 3)), kvat = new THREE.Quaternion().setFromEuler(new THREE.Euler((slump(n, 5) - 0.5) * 1.3, slump(n, 6) * 6.3, (slump(n, 7) - 0.5) * 1.3));
      return { x, y, z, x0: x, y0: y, z0: z, q0: kvat.clone(), s: 0.44 + slump(n, 4) * 0.2, vaken: 0, farg: TON[n % 6], q: kvat, vx: 0, vy: 0, vz: 0, hem: slump(n, 8), snurr: new THREE.Vector3(slump(n, 9) - 0.5, slump(n, 10) - 0.5, slump(n, 11) - 0.5).multiplyScalar(9), vilar: true, nr: n };
    });
    return { q, alla, varm: 0, rord: false };
  });
  const tom: Plats = { x: 0, y: -50, z: 0, s: 0, vaken: 0, farg: TON[0], q: new THREE.Quaternion() }, klunga = new Klunga(vy, lys(tjocktlov(1, '#ffffff', 0.09, 0.3, 4), 0), Array.from({ length: HOGST }, () => tom), 0.026, { skugga: true });
  const pa: Plats = { x: 0, y: 0, z: 0, s: 0.4, vaken: 0, farg: TON[1], q: new THREE.Quaternion() }, sett: (number | null)[] = vy.v.hundar.map((_, i) => lov.plask[i]?.steg ?? null), virvlade = lov.d.map(() => false);
  const sank = [0, 0];
  let kvar = 0, varit = 0, topp: THREE.Vector3 | null = null, fore = -1;
  const yr = (l: Lov, vx: number, up: number, vz: number) => { (l.vx = vx), (l.vy = up), (l.vz = vz), (l.vilar = false); };

  // Körs när hundarna står på sin plats i bilden.
  return (bild: Bilden, t: number) => {
    const dt = fore < 0 ? 0 : klam(t - fore, 0, 0.05), { hundar } = vy.v, z = (hundar[0].z + hundar[1].z) / 2, ut = klunga.alla;
    fore = t;
    ut.length = 0;
    const fart = hundar.map((h) => (h.y < 0.7 ? Math.hypot(h.vx, h.vz) : 0));
    // Löven som sprutar: en krans runt den som har landat.
    lov.plask.forEach((p, i) => {
      if (!p || p.steg === sett[i]) return;
      sett[i] = p.steg;
      for (const l of hogar[p.hog].alla) {
        const dx = l.x - p.x, dz = l.z - p.z, d = Math.hypot(dx, dz) || 0.01, w = klam(1 - d / (1.15 + 0.55 * p.kraft));
        if (w <= 0 || l.y > 1.6) continue;
        const k = slump(l.nr, p.steg % 97), v = ((1.5 + 1.7 * w + 0.7 * k) * p.kraft) / d;
        yr(l, dx * v, (2.7 + 2 * w + 1.5 * k) * Math.sqrt(p.kraft), dz * v);
      }
      hogar[p.hog].rord = true;
    });
    hogar.forEach((h, n) => {
      const { q, alla } = h, nara = q.z > z - BORT && q.z < z + BAK;
      if (!nara) {
        // Utom synhåll lägger sig högen som den var.
        if (h.rord) for (const l of alla) Object.assign(l, { x: l.x0, y: l.y0, z: l.z0, vx: 0, vy: 0, vz: 0, vilar: true }), l.q!.copy(l.q0);
        h.rord = false;
        return;
      }
      const ljust = s.ljuset.parti(q.z) ? 0.3 * s.ljuset.upplyst(q.x, q.z) : 0, virvel = lov.virvel[n], snurrar = virvel > 0, slappte = virvlade[n] && !snurrar;
      virvlade[n] = snurrar;
      h.varm += (ljust - h.varm) * Math.min(1, dt * 5);
      const vid = snurrar || slappte || hundar.some((k) => Math.hypot(k.x - q.x, k.z - q.z) < q.r + 1);
      if (vid) h.rord = true;
      for (const l of alla) {
        l.vaken = h.varm;
        if (vid && !snurrar) hundar.forEach((k, i) => {
          const dx = l.x - k.x, dz = l.z - k.z, d = Math.hypot(dx, dz);
          if (d > 0.9) return;
          const under = lov.i[i] === n ? lov.gomd[i] : 0, kast = slump(l.nr, Math.floor(t * 9));
          if (fart[i] < 1.4 || l.y > k.y + 0.9 || l.vy > 0.6) return;
          // Den som är borta under löven gör bara en bula som rör sig, och några löv hoppar till.
          if (under > 0.5 && kast > 0.09) return;
          const v = (0.7 + kast) / Math.max(0.3, d);
          yr(l, dx * v + k.vx * (0.2 + 0.3 * kast), 2 + kast * 2.6, dz * v + k.vz * (0.2 + 0.3 * kast));
        });
        const med = snurrar && l.hem < 0.55;
        if (med) {
          // Virvelvinden: var och en har sin bana runt mitten, de lätta högst upp.
          const hojd = 0.25 + 2.7 * slump(l.nr, 33) * Math.min(1, (INST.skog.lov.virvel - virvel) * 1.5), R = 1.15 + 0.5 * hojd + 0.35 * slump(l.nr, 32), a = Math.atan2(l.z - q.z, l.x - q.x) + 1.05, k = 5.2;
          yr(l, (q.x + Math.cos(a) * R - l.x) * k, (hojd - l.y) * 5, (q.z + Math.sin(a) * R - l.z) * k);
        } else if (slappte && !l.vilar) l.vy = 0.5;
        if (l.vilar) continue;
        // Ett löv faller långsamt, singlar åt sidorna och söker sig hem, så att högen snart ligger där igen.
        const luft = Math.exp(-2.1 * dt);
        if (!med) (l.vx = l.vx * luft + (Math.sin(t * 5 + l.nr) * 1.8 + (l.x0 - l.x) * 3.4) * dt), (l.vz = l.vz * luft + (Math.cos(t * 4.3 + l.nr * 2) * 1.8 + (l.z0 - l.z) * 3.4) * dt), (l.vy = Math.max(-1.15, l.vy - 6.5 * dt));
        (l.x += l.vx * dt), (l.y += l.vy * dt), (l.z += l.vz * dt);
        l.q!.premultiply(q_.setFromEuler(e.set(l.snurr.x * dt, l.snurr.y * dt, l.snurr.z * dt)));
        // Där det redan ligger löv lägger det sig ovanpå dem.
        const yta = hojden(q, Math.hypot(l.x - q.x, l.z - q.z)), mark = 0.05 + yta * Math.min(1, (l.y0 - 0.05) / Math.max(0.05, hojden(q, Math.hypot(l.x0 - q.x, l.z0 - q.z))));
        if (med || l.y > mark || l.vy > 0) continue;
        (l.y = mark), (l.vx = l.vz = l.vy = 0), (l.vilar = true);
        l.q!.setFromEuler(e.set((slump(l.nr, 21) - 0.5) * 0.7, slump(l.nr, Math.floor(t)) * 6.3, (slump(l.nr, 23) - 0.5) * 0.7));
      }
      // Bulan ovanför den som går där under.
      const nere = hundar.map((k, i) => (lov.i[i] === n && lov.gomd[i] > 0.05 ? { x: k.x, z: k.z, h: lov.gomd[i] * (0.1 + 0.16 * Math.min(1, fart[i] / 3)) } : null));
      for (const l of alla) {
        if (ut.length >= HOGST - 1) break;
        const b = nere.reduce((m, k) => (k && l.vilar ? Math.max(m, k.h * klam(1.5 - Math.hypot(l.x - k.x, l.z - k.z) / 0.62)) : m), 0);
        ut.push(b > 0 ? { ...l, y: l.y + b + 0.02 * Math.sin(t * 17 + l.nr) } : l);
      }
    });
    // ---------- Hundarna sjunker ner i löven, och den lilla kommer upp med ett på huvudet ----------
    hundar.forEach((k, i) => {
      const q = lov.d[lov.i[i]];
      if (q && lov.gomd[i] > 0) sank[i] += (i === liten ? klam(0.78 - hojden(q, Math.hypot(k.x - q.x, k.z - q.z)), 0.06, 0.42) : 0.16) * lov.gomd[i] - sank[i];
      else sank[i] *= 1 - Math.min(1, dt * 12);
      bild.hundar[i].f.g.position.y -= sank[i];
    });
    const g = lov.gomd[liten], h = hundar[liten];
    if (g > 0.8) varit = 1;
    else if (varit && g < 0.25) (varit = 0), (kvar = 5);
    if (h.bubbla || h.ombord) kvar = 0;
    if (kvar > 0) {
      kvar -= dt;
      const { g: kropp, huvud } = bild.hundar[liten].f, del = huvud.children[0] as THREE.Mesh, lossnar = klam((0.9 - kvar) / 0.9);
      if (!topp) { const b = new THREE.Box3().setFromBufferAttribute(del.geometry.attributes.position as THREE.BufferAttribute); topp = new THREE.Vector3(0.05, b.max.y + del.position.y + 0.01, (b.min.z + b.max.z) / 2 + del.position.z); }
      kropp.updateMatrixWorld(true);
      const p = topp.clone().applyMatrix4(huvud.matrixWorld);
      huvud.getWorldQuaternion(pa.q!).multiply(q_.setFromEuler(e.set(0.12, 0.7 + lossnar * 3, 0.2 + lossnar)));
      Object.assign(pa, { x: p.x + lossnar * 0.5 * Math.sin(lossnar * 5), y: Math.max(h.y + 0.08, p.y - lossnar * lossnar * 1.1), z: p.z + lossnar * 0.25, s: 0.4 });
      ut.push(pa);
    }
    klunga.rita(z, {}, 62, 20);
  };
}
