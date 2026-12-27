import * as THREE from 'three';
import { INST } from '../../installningar';
import { skalX } from '../../regler/bana';
import { fritt, utat } from '../../regler/djungel/helikoptern';
import { brus } from '../../karaktarer/pals';
import { STRANDEN, TOPPEN } from '../../varldar/djungeln';
import { boll, farga, ihop, kantad, pa, ror } from '../former';
import { Samling } from '../kontor/samling';
import { Kraftglans } from '../oken/krafter';
import { VEMFARG } from '../ringar';
import { blanda, darr, knappover, mjuk, nara, type Del, type Scen } from './del';
import { flod, fri, glodyta, lavaover } from './farg';
import { skalv } from './jaktvy';
import { lavan, LAVAYTA } from './mark';
import { P, type G } from './vaxter';

const N = INST.dino;
/** Bönbaljan: en stor kapsel på en böjd stjälk. Locket fälls upp, och därinne ligger vännens bönor. */
const kapseln = (vem: 'skall' | 'klibb'): { fot: G; lock: G } => {
  const f = (lock: boolean) => farga(new THREE.SphereGeometry(0.66, 20, 8, 0, P * 2, lock ? 0 : P / 2, P / 2).scale(1.15, 0.8, 0.9), (x, y, z) => (Math.abs(y) < 0.12 ? VEMFARG[vem] : brus(x * 4, y * 4, z * 4) > 0.58 ? '#8fd05a' : '#5fae4a'));
  return { fot: ihop([kantad(ror([[0, 0, -0.2], [0.1, 0.3, -0.3], [0, 0.52, -0.1]], 0.13, '#5fae4a', 7, 7)), kantad(pa(f(false), 0, 0.98, 0)), kantad(pa(farga(new THREE.CircleGeometry(0.62, 18).rotateX(-P / 2).scale(1.15, 1, 0.9), '#d8f2a0'), 0, 0.8, 0), 0), ...[-1, 1].map((k) => kantad(pa(boll(0.5, '#7cc653', 8), k * 0.5, 0.12, 0, [0, 0, k * 0.4], [1, 0.16, 0.5]), 0.6))]), lock: ihop([kantad(pa(f(true), 0, 0, 0.6)), kantad(pa(farga(new THREE.CircleGeometry(0.64, 20).rotateX(P / 2).scale(1.13, 1, 0.88), '#d8f2a0'), 0, -0.02, 0.6), 0), kantad(pa(ror([[0, 0.5, 0.6], [0.1, 0.76, 0.62], [0.26, 0.8, 0.66]], 0.05, '#5fae4a', 5, 5), 0, 0, 0), 0.7)]) };
};
/** Hoppbönorna uppför vulkanen och lavan som stiger efter dem. */
export function lava(s: Scen): Del {
  const { vy, d, liten, stor } = s, { bonor: B, heli } = d, H = vy.v.hundar, sam = new Samling(0.05), [z0, z1] = [B.d.hyllor[0].z0, B.d.hyllor.at(-1)!.z1];
  const buskar = B.d.buskar.map((b) => ([['skall', b.liten], ['klibb', b.stor]] as const).map(([vem, [x, z]], n) => {
    const q = kapseln(vem), g = sam.lagg(vy, q.fot, x, B.d.hyllor[b.hylla].topp, z), lock = sam.sak(q.lock), bonor = [0, 1, 2].map((i) => { const o = sam.sak(kantad(pa(boll(0.17, n ? VEMFARG.skall : VEMFARG.klibb, 10), 0, 0, 0, [0, 0, 0.5], [1.25, 0.9, 0.9]))); o.position.set((i - 1) * 0.32, 0.96, (i % 2) * 0.2 - 0.05); g.add(o); return o; });
    lock.position.set(0, 0.98, -0.6);
    g.add(lock);
    return { g, lock, bonor, x, z, vem };
  }));
  sam.bygg(vy, (z0 + z1) / 2, z0 - z1 + 10);
  const kapselknapp = buskar.map((b) => b.map((q) => knappover(vy, q.vem, q.x, 0, q.z, 0.66)));
  const glans = [new Kraftglans(vy, '#a8f04a', '#f6ffb8', 0.52), new Kraftglans(vy, '#a8f04a', '#f6ffb8', 0.75)];
  // Glöden som flyger: små gnistor som stiger ur lavan.
  const tidOppen = B.d.buskar.map(() => [9, 9]);
  // Lavan på toppen är en egen yta strax ovanför marken.
  const toppen = new THREE.Mesh(new THREE.PlaneGeometry(22, 32, 55, 80).rotateX(-P / 2), lavaover);
  toppen.position.set(heli.d.plats[0], TOPPEN + 0.03, heli.d.plats[2]);
  toppen.visible = false;
  // Märkena på marken målas ovanpå skenet.
  toppen.renderOrder = -1;
  /** Skålen där uppe flyter på lavan när den kommer dit. */
  const skal = vy.v.bana.skalar.at(-1)!;
  let skalen: THREE.Object3D | undefined, flyter = 0;
  vy.rot.add(toppen);
  let gnistor = 0, rok = 0;
  return {
    rita(bild, t, dt) {
      const vid = nara(vy, STRANDEN[0], z1 - 14, 0, 30);
      // Lavan stiger upp för vulkanen, och till sist över kanten.
      const over = heli.lava > 1 ? blanda(TOPPEN - 0.12, TOPPEN + 0.42, mjuk(heli.lava - 1)) : blanda(Math.max(LAVAYTA, B.lava), TOPPEN - 0.12, mjuk(heli.stiger, 0, N.heli.over));
      lavan.position.y = Math.max(LAVAYTA, over) + Math.sin(t * 0.8) * 0.03;
      glodyta.value = lavan.position.y;
      if (!vid) return;
      // Den väller in över kanten på toppen. När den når ända fram slår den ihop i mitten och drar sig undan igen.
      const pa_ = heli.stiger > N.heli.over * 0.7 && heli.lage !== 'framme' && heli.lage !== 'hatten', [hb, hd] = fritt(heli.stiger), k = Math.max(0, 1 - 0.62 * mjuk(heli.sedan, 0, 0.16) * (1 - mjuk(heli.sedan, 0.3, 0.9))) * (1 - mjuk(heli.lava - 1, 0, 0.8));
      toppen.visible = pa_;
      skalen ??= vy.bitar.find((q) => q.g.position.z === skal.z && Math.abs(q.g.position.y - skal.y) < 0.01)?.g;
      flyter += (+(pa_ && utat(skalX(skal) - heli.d.plats[0], skal.z - heli.d.plats[2], [hb, hd]) > 0.95) - flyter) * Math.min(1, dt * 3);
      if (skalen && (pa_ || flyter > 0.001)) skalen.position.y = skal.y + flyter * (0.13 + Math.sin(t * 2.1) * 0.05), skalen.rotation.set(flyter * Math.sin(t * 1.6) * 0.07, 0, flyter * Math.sin(t * 1.25) * 0.08);
      if (pa_) {
        flod.value += dt * 0.25;
        fri.value.set(heli.d.plats[0], heli.d.plats[2], hb * k + Math.sin(t * 1.7) * 0.05, hd * k + Math.sin(t * 1.3) * 0.06);
        // Längs hela kanten fräser och sprätter det, mer ju närmare den är.
        if ((rok -= dt) < 0) { rok = 0.12 - 0.06 * heli.stiger; const a = Math.random() * P * 2, c = Math.cos(a), q = Math.sin(a), l = (Math.abs(c) ** 3 + Math.abs(q) ** 3) ** (-1 / 3); vy.puff(fri.value.x + c * l * hb, TOPPEN + 0.15, fri.value.y + q * l * hd, Math.random() < 0.65 ? '#ffc04a' : '#6d6068', 1, 2.6); }
      }
      if ((gnistor -= dt) < 0) { gnistor = 0.22; const h = H[Math.random() < 0.5 ? 0 : 1], x = (Math.random() - 0.5) * 26, z = h.z - 2 - Math.random() * 16; vy.puff(x, lavan.position.y + 0.1, z, Math.random() < 0.5 ? '#ffb347' : '#ff7a3a', 1, 2.4); }
      buskar.forEach((b, k) => b.forEach((q, n) => {
        const op = B.oppen[k][n], klar = B.klar(k), i = n ? stor : liten, topp = B.d.hyllor[B.d.buskar[k].hylla].topp;
        tidOppen[k][n] = op ? tidOppen[k][n] + dt : 0;
        q.lock.rotation.x = op ? -1.9 * Math.min(1, tidOppen[k][n] * 5) - darr(tidOppen[k][n], 15, 4) * 0.3 : Math.sin(t * 6) * 0.03 * +(H[i].z < q.z + 9);
        q.bonor.forEach((o, m) => { o.visible = B.vaxer[k][n] <= 0; o.position.y = 0.94 + (klar ? Math.abs(Math.sin(t * 5.5 + m * 1.1)) * 0.42 : op ? 0.02 : -0.06); });
        kapselknapp[k][n].g.position.set(q.x, topp + 2.6, q.z);
        kapselknapp[k][n].rita(t, dt, !op && Math.abs(H[i].y - topp) < 2 && Math.hypot(H[i].x - q.x, H[i].z - q.z) < 8, Math.hypot(H[i].x - q.x, H[i].z - q.z) < 3.6);
      }));
      ([liten, stor] as const).forEach((i, n) => glans[n].rita(bild.hundar[i], H[i], B.styrka(i), B.kvar[n] / N.bonor.tid, t, dt));
    },
    handelse(_v, h) {
      if (h.typ === 'dino:bullrar') skalv.nu = Math.max(skalv.nu, 0.3 + 0.1 * (h.nr ?? 0));
      if (h.typ === 'dino:svallar') { skalv.nu = 1; for (let i = 0; i < 18; i++) vy.puff(h.x + Math.sin(i * 0.7) * 4.4, h.y + 0.3, h.z + Math.cos(i * 0.7) * 4.6, i % 2 ? '#ffc04a' : '#ff6a2c', 3, 8); }
      if (h.typ === 'dino:kapsel') vy.puff(h.x, h.y, h.z, '#b7e86a', 12, 4);
      if (h.typ === 'dino:bonor') vy.puff(h.x, h.y, h.z, '#e8ff9a', 12, 5);
    },
  };
}
