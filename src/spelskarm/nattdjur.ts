import * as THREE from 'three';
import { boll, cyl, hud, pa, slump } from './former';
import { fargaMed, type G, type P3 } from './skogsform';
import { hurMorkt } from './skogsmorkret';
import { ihopLys, Klunga, lys, natten, vaket, type Plats, type Sken } from './skogsljus';
import type { Varldsvy } from './varldsvy';

/** Ögon som glimmar i mörkret. När ljuset når dem är det ugglungar, som vinkar med vingarna och kryper ihop igen när det blir mörkt. */
const P = Math.PI;

/** En rund ugglunge med duniga tofsar. Origo är under fötterna, och den tittar mot kameran. */
function ungform() {
  const V = 22, c = new THREE.Color(), rygg = new THREE.Color('#7d7fa8'), mage = new THREE.Color('#d9d6ee'), mork = new THREE.Color('#5d5f8c');
  const prof: [number, number][] = [[0.02, 0.03], [0.2, 0.04], [0.3, 0.16], [0.33, 0.32], [0.3, 0.48], [0.26, 0.6], [0.23, 0.72], [0.13, 0.81], [0.01, 0.84]];
  const kropp = fargaMed(hud(Array.from({ length: V }, (_, i) => { const a = (i / V) * 2 * P; return prof.map(([r, y], k): P3 => { const u = r * (1 + 0.035 * Math.sin(a * 7 + k * 2)); return [Math.sin(a) * u, y, Math.cos(a) * u * 0.92]; }); })), (x, y, z) => (z > 0.1 && y < 0.5 ? (Math.sin(y * 38 + Math.abs(x) * 12) > 0.55 ? c.copy(mage).lerp(rygg, 0.5) : mage) : y > 0.55 && z > 0.08 ? c.copy(mage).lerp(rygg, 0.25) : Math.sin(x * 21 + y * 17) > 0.7 ? mork : rygg));
  return ihopLys([
    lys(kropp, 0.62), ...[-1, 1].flatMap((s): G[] => [lys(pa(boll(0.15, '#6a6c98', 9), s * 0.3, 0.33, 0.02, [0.15, 0, s * 0.35], [0.42, 1.25, 0.85]), 0.5), lys(pa(cyl(0.004, 0.06, 0.2, '#6a6c98', 6), s * 0.17, 0.86, 0.02, [0, 0, -s * 0.45]), 0.5), pa(boll(0.07, '#e8a35c', 7), s * 0.11, 0.03, 0.17, [0, 0, 0], [1, 0.5, 1.4])]),
    lys(pa(boll(0.05, '#f0b050', 8), 0, 0.57, 0.27, [0.3, 0, 0], [0.8, 1.2, 1]), 0.9),
  ]);
}
/** Ögonen för sig, så att de syns när resten är mörkt. */
const ogonform = () => ihopLys([-1, 1].flatMap((s): G[] => [lys(pa(boll(0.105, '#ffe9a0', 14), s * 0.112, 0, 0, [0, s * 0.12, 0], [1, 1, 0.4]), 1.15), lys(pa(boll(0.056, '#251c38', 10), s * 0.106, 0, 0.036, [0, s * 0.12, 0], [1, 1, 0.35]), 0), lys(pa(boll(0.021, '#ffffff', 6), s * 0.106 + 0.028, 0.032, 0.056), 1.2)]));

export interface Djurplats { x: number; y: number; z: number; s?: number; vrid?: number }
export function nattdjur(vy: Varldsvy, ljus: Sken, alla: Djurplats[]) {
  const kropp: Plats[] = alla.map((q, i) => ({ x: q.x, y: q.y, z: q.z, s: (q.s ?? 1) * (0.92 + slump(i, 3) * 0.2), vrid: q.vrid ?? 0, vaken: 0 })), ogon: Plats[] = kropp.map((q) => ({ ...q, vaken: 1 }));
  const ungar = new Klunga(vy, ungform(), kropp, 0.028, { skugga: true }), blickar = new Klunga(vy, ogonform(), ogon, 0.012), sken = alla.map((q) => ljus.ny({ x: q.x, y: q.y, z: q.z, r: 0, gloria: 0.55, farg: '#ffe9a0', fri: true })), glad = alla.map(() => 0);
  vy.uppdatera.push((t, dt) => {
    const [a, b] = vy.v.hundar, z = (a.z + b.z) / 2;
    alla.forEach((q, i) => {
      if (Math.abs(q.z - z) > 60) return;
      const p = kropp[i], o = ogon[i], m = hurMorkt(q.z), sett = m > 0.05 ? natten.vaken(q.x, q.z) : 0, bas = Math.min(a.z, b.z) < q.z ? a : b;
      glad[i] += (sett - glad[i]) * Math.min(1, dt * (sett > glad[i] ? 9 : 2.5));
      // De tittar efter hunden som är närmast, och blinkar långsamt då och då.
      const mal = Math.atan2(bas.x - q.x, Math.max(1.5, bas.z - q.z + 6)) * 0.7 + (q.vrid ?? 0) * 0.3, takt = (t * (0.16 + slump(i, 5) * 0.08) + slump(i, 4)) % 1, blink = takt < 0.035 ? Math.abs(takt / 0.0175 - 1) : 1, guppar = Math.abs(Math.sin(t * 7 + i * 2)) * 0.09 * glad[i];
      p.vrid = o.vrid = mal + Math.sin(t * 0.5 + i) * 0.12;
      p.y = q.y + guppar;
      p.hojd = 1 + 0.03 * Math.sin(t * 1.7 + i) - 0.05 * glad[i] * Math.sin(t * 14 + i * 2);
      p.rull = Math.sin(t * 7 + i) * 0.1 * glad[i];
      p.vaken = vaket(q.x, q.z) * 0.9;
      const s = p.s, h = 0.68 * s * p.hojd, ut = 0.215 * s;
      Object.assign(o, { x: q.x + Math.sin(p.vrid) * ut - Math.sin(p.rull) * h, y: p.y + h, z: q.z + Math.cos(p.vrid) * ut, rull: p.rull, hojd: Math.max(0.06, blink), s: s * (1 + 0.12 * glad[i]) });
      Object.assign(sken[i], { x: o.x, y: o.y, z: o.z, styrka: 0.34 * m * blink });
    });
    ungar.rita(z);
    blickar.rita(z);
  });
}
