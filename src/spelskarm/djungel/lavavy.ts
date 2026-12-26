import * as THREE from 'three';
import { INST } from '../../installningar';
import { brus } from '../../karaktarer/pals';
import { JAKTEN, TOPPEN } from '../../varldar/djungeln';
import { boll, cyl, farga, ihop, kantad, pa, ror } from '../former';
import { Samling } from '../kontor/samling';
import { Kraftglans } from '../oken/krafter';
import { VEMFARG } from '../ringar';
import { Slang } from '../slang';
import { blanda, darr, klam, knappover, mjuk, nara, Tassplats, type Del, type Scen } from './del';
import { bage } from './dinos';
import { stelnat, VULKAN, glodyta } from './farg';
import { lavan, LAVAYTA } from './mark';
import { mossten, P, type G } from './vaxter';

const N = INST.dino;
/** Den lillas källa: en skål av sten full med vatten. Den storas: en tjock växt full av vatten, med pip. Båda pekar in mot lavan. */
const kallan = (): G => ihop([kantad(farga(new THREE.LatheGeometry([[0.3, 0], [0.62, 0.05], [0.74, 0.34], [0.7, 0.66], [0.54, 0.7], [0.48, 0.5], [0, 0.42]].map(([x, y]) => new THREE.Vector2(x, y)), 18), (x, y, z) => (y > 0.6 ? '#d8f3ff' : Math.abs(y - 0.36) < 0.09 ? VEMFARG.skall : brus(x * 4, y * 4, z * 4) > 0.55 ? '#8b7f94' : '#a79bb0'))), ...[0, 1, 2, 3, 4].map((i) => pa(mossten(0.24, 0.3, i), Math.sin(i * 1.26) * 0.82, 0, Math.cos(i * 1.26) * 0.82))]);
const vaxten = (): G => ihop([
  kantad(farga(new THREE.SphereGeometry(0.62, 18, 12).scale(1, 1.2, 1).translate(0, 0.72, 0), (x, y, z) => (Math.abs(y - 0.72) < 0.13 ? VEMFARG.klibb : Math.sin(Math.atan2(z, x) * 8) > 0.3 ? '#3f9f8c' : '#62c4a4'))),
  kantad(ror([[0, 1.3, 0], [0, 1.72, 0.06], [0, 1.9, 0.42], [0, 1.8, 0.7]], 0.13, '#62c4a4', 9, 8)), kantad(pa(cyl(0.22, 0.13, 0.2, '#ff9ab8', 10), 0, 1.76, 0.8, [P / 2 + 0.3, 0, 0]), 0.8),
  ...[0, 1, 2, 3, 4, 5].map((i) => kantad(pa(boll(0.42, i % 2 ? '#7fd08a' : '#4fae7c', 8), Math.sin(i * 1.05) * 0.6, 0.14, Math.cos(i * 1.05) * 0.6, [0.3, i * 1.05, 0], [0.5, 0.18, 1.2]), 0.6)),
]);
/** Bönbaljan: en stor kapsel på en böjd stjälk. Locket fälls upp, och därinne ligger vännens bönor. */
const kapseln = (vem: 'skall' | 'klibb'): { fot: G; lock: G } => {
  const f = (lock: boolean) => farga(new THREE.SphereGeometry(0.66, 20, 8, 0, P * 2, lock ? 0 : P / 2, P / 2).scale(1.15, 0.8, 0.9), (x, y, z) => (Math.abs(y) < 0.12 ? VEMFARG[vem] : brus(x * 4, y * 4, z * 4) > 0.58 ? '#8fd05a' : '#5fae4a'));
  return { fot: ihop([kantad(ror([[0, 0, -0.2], [0.1, 0.3, -0.3], [0, 0.52, -0.1]], 0.13, '#5fae4a', 7, 7)), kantad(pa(f(false), 0, 0.98, 0)), kantad(pa(farga(new THREE.CircleGeometry(0.62, 18).rotateX(-P / 2).scale(1.15, 1, 0.9), '#d8f2a0'), 0, 0.8, 0), 0), ...[-1, 1].map((k) => kantad(pa(boll(0.5, '#7cc653', 8), k * 0.5, 0.12, 0, [0, 0, k * 0.4], [1, 0.16, 0.5]), 0.6))]), lock: ihop([kantad(pa(f(true), 0, 0, 0.6)), kantad(pa(farga(new THREE.CircleGeometry(0.64, 20).rotateX(P / 2).scale(1.13, 1, 0.88), '#d8f2a0'), 0, -0.02, 0.6), 0), kantad(pa(ror([[0, 0.5, 0.6], [0.1, 0.76, 0.62], [0.26, 0.8, 0.66]], 0.05, '#5fae4a', 5, 5), 0, 0, 0), 0.7)]) };
};
/** Lavan med källorna och stenen som bildas, plattan som flyter, hoppbönorna och lavan som stiger. */
export function lava(s: Scen): Del {
  const { vy, d, liten, stor } = s, { lava: L, bonor: B, heli } = d, D = L.d, H = vy.v.hundar;
  const sam = new Samling(0.05), mitten = D.oar.slice(1).map(([z0], k) => (z0 + D.oar[k][1]) / 2), langd = D.oar.slice(1).map(([z0], k) => D.oar[k][1] - z0);
  const kallor = L.kallor.map((q) => { const g = sam.lagg(vy, q.vem === 'liten' ? kallan() : vaxten(), q.x, 0, q.z), yta = q.vem === 'liten' ? sam.sak(kantad(farga(new THREE.CircleGeometry(0.52, 16).rotateX(-P / 2), (x, _y, z) => (Math.hypot(x, z) > 0.4 ? '#e8fbff' : '#59c4ea')), 0)) : null; if (yta) g.add(yta), (yta.position.y = 0.62); g.rotation.y = Math.atan2(-q.x, mitten[q.gap] - q.z); return { g, yta }; });
  // Stenen över varje gap: en platt häll som reser sig ur lavan när vattnet träffar.
  const hallar = mitten.map((z, k) => sam.lagg(vy, [kantad(farga(new THREE.CylinderGeometry(1, 1.06, 0.5, 26, 1).translate(0, -0.25, 0).scale(D.sten + 0.25, 1, langd[k] / 2 + 0.35), (x, y, zz) => (y < -0.1 ? '#6a4a58' : brus(x * 2.2 + k, 1, zz * 2.2) > 0.6 ? '#a392a0' : brus(x * 1.4, 4, zz * 1.4 + k) > 0.56 ? '#6f6070' : '#87788a')))], 0, -1.2, z));
  const platta = sam.sak([kantad(farga(new THREE.CylinderGeometry(D.platta.r, D.platta.r * 0.86, 0.62, 34, 1).translate(0, -0.31, 0), (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x); return y < -0.1 ? VULKAN.mork : r > D.platta.r * 0.93 ? '#c7a98f' : Math.abs(((a / P) * 3 + r * 0.35 + 9) % 1 - 0.5) < 0.05 || Math.abs(r - 1.7) < 0.09 ? '#6b5a68' : brus(x * 2, 1, z * 2) > 0.6 ? '#a88f96' : '#927c88'; })), ...[-1, 1].map((k) => kantad(pa(cyl(0.34, 0.34, 0.03, k < 0 ? VEMFARG.skall : VEMFARG.klibb, 16), k * 1.6, 0.012, 0), 0))]);
  const flotte = new THREE.Group();
  flotte.add(platta);
  vy.rot.add(flotte);
  const buskar = B.d.buskar.map((b) => ([['skall', b.liten], ['klibb', b.stor]] as const).map(([vem, [x, z]], n) => {
    const q = kapseln(vem), g = sam.lagg(vy, q.fot, x, B.d.hyllor[b.hylla].topp, z), lock = sam.sak(q.lock), bonor = [0, 1, 2].map((i) => { const o = sam.sak(kantad(pa(boll(0.17, n ? VEMFARG.skall : VEMFARG.klibb, 10), 0, 0, 0, [0, 0, 0.5], [1.25, 0.9, 0.9]))); o.position.set((i - 1) * 0.32, 0.96, (i % 2) * 0.2 - 0.05); g.add(o); return o; });
    lock.position.set(0, 0.98, -0.6);
    g.add(lock);
    return { g, lock, bonor, x, z, vem };
  }));
  sam.bygg(vy, -879 - JAKTEN, 116);
  // Vattnet som sprutar: två strålar räcker, för bara en källa i taget är i gång.
  const vit = new THREE.Color('#d8f6ff'), bla = new THREE.Color('#38b6ea'), stralar = [0, 1].map(() => { const q = new Slang(14, 8, (i, j) => ((i + j * 2) % 5 < 1 ? vit : bla), 0.03); vy.rot.add(q.g); q.g.visible = false; return q; });
  const knappar = L.kallor.map((q) => knappover(vy, q.vem === 'liten' ? 'skall' : 'klibb', q.x, 2.9, q.z, 0.68)), kapselknapp = buskar.map((b) => b.map((q) => knappover(vy, q.vem, q.x, 0, q.z, 0.66)));
  const glans = [new Kraftglans(vy, '#a8f04a', '#f6ffb8', 0.52), new Kraftglans(vy, '#a8f04a', '#f6ffb8', 0.75)], sitt = [new Tassplats(vy, 'skall', 0, 0, 0, null, 1, 1), new Tassplats(vy, 'klibb', 0, 0, 0, null, 1, 1)];
  L.kallor.forEach((q, n) => { if (q.vem === 'stor') vy.grepp.set('vatten' + n, () => ({ p: [q.x, 0.72, q.z], r: 0.58, ut: 0.5 })); });
  // Glöden som flyger: små gnistor som stiger ur lavan.
  const tidOppen = B.d.buskar.map(() => [9, 9]);
  let gnistor = 0, rok = 0;
  return {
    rita(bild, t, dt) {
      const vid = nara(vy, -829 - JAKTEN, -969 - JAKTEN, 40, 30);
      // Lavan stiger upp för vulkanen, och till sist över kanten.
      const over = heli.lava > 1 ? blanda(TOPPEN - 0.12, TOPPEN + 0.42, mjuk(heli.lava - 1)) : blanda(Math.max(LAVAYTA, B.lava), TOPPEN - 0.12, heli.lage === 'fast' || heli.lage === 'startar' ? 0 : mjuk(heli.lava));
      lavan.position.y = Math.max(LAVAYTA, over) + Math.sin(t * 0.8) * 0.03;
      glodyta.value = lavan.position.y;
      if (!vid) return;
      if ((gnistor -= dt) < 0) { gnistor = 0.22; const h = H[Math.random() < 0.5 ? 0 : 1], x = (Math.random() - 0.5) * 26, z = h.z - 2 - Math.random() * 16; vy.puff(x, lavan.position.y + 0.1, z, Math.random() < 0.5 ? '#ffb347' : '#ff7a3a', 1, 2.4); }
      let nr = 0;
      stralar.forEach((q) => (q.g.visible = false));
      L.kallor.forEach((q, n) => {
        const { g, yta } = kallor[n], rinner = q.rinner > 0, ar = q.vem === 'liten' ? liten : stor, van = q.vem === 'liten' ? stor : liten;
        if (yta) yta.position.y = 0.44 + 0.2 * q.vatten, yta.scale.setScalar(0.7 + 0.3 * q.vatten);
        const kl = rinner && !yta ? 0.18 + 0.03 * Math.sin(t * 20) : 0, full = 0.78 + 0.22 * q.vatten;
        g.scale.set((1 - kl) * (yta ? 1 : full), (1 + kl * 0.8) * (yta ? 1 : 0.86 + 0.14 * q.vatten), (1 - kl) * (yta ? 1 : full));
        if (rinner && nr < 2) {
          const sl = stralar[nr++], z = mitten[q.gap] + (q.z - mitten[q.gap]) * 0.12, r = g.rotation.y, y0 = yta ? 0.75 : 1.8 * g.scale.y, f = yta ? 0.1 : 0.85, a: [number, number, number] = [q.x + Math.sin(r) * f, y0, q.z + Math.cos(r) * f];
          sl.g.visible = true;
          bage(sl, a, [Math.sin(r) * 1.1, 1.9, Math.cos(r) * 1.1], [Math.sin(t * 7) * 0.2, -0.3, z], [-Math.sin(r) * 0.4, 2, -Math.cos(r) * 0.4], (u) => (0.13 + u * 0.14) * (1 + 0.16 * Math.sin(u * 22 - t * 26)) * klam(q.rinner * 4));
          if ((rok -= dt) < 0) (rok = 0.09), vy.puff((Math.random() - 0.5) * 2, 0.1, z + (Math.random() - 0.5) * 3, '#f3eee9', 1, 2.6);
        }
        const h = H[ar], o = L.o(h), tur = !L.bytt && o >= 0 && q.gap === Math.min(o, L.o(H[van]) < 0 ? o : L.o(H[van])) && Math.abs(q.z - h.z) < 6;
        knappar[n].g.position.y = yta ? 2.1 : 3;
        knappar[n].rita(t, dt, tur && !rinner && q.vatten > 0.95 && !L.over, Math.hypot(h.x - q.x, h.z - q.z) < 2.4);
      });
      hallar.forEach((g, k) => {
        const hd = L.hard[k], haller = L.kallor.filter((q) => q.gap === k).reduce((m, q) => Math.max(m, q.rinner), 0);
        // Sista sekunden sjunker den i tre små steg, så att man ser att det är bråttom.
        const steg = haller > 0 && haller < 1 ? (3 - Math.ceil(haller * 3)) * 0.05 : 0;
        g.position.y = blanda(-1.1, -0.01, mjuk(hd)) - steg;
        g.visible = hd > 0.02;
        g.rotation.set(Math.sin(t * 2 + k) * 0.006, 0, Math.sin(t * 1.6 + k) * 0.008);
        stelnat.value[k].set(0, mitten[k], langd[k] / 2 + 0.75, hd);
      });
      flotte.position.set(0, D.platta.topp + Math.sin(t * 1.5) * 0.03, L.z);
      flotte.rotation.set(Math.sin(t * 1.1) * 0.012, 0, -L.lut);
      sitt.forEach((q, n) => { q.g.position.set((n ? 1 : -1) * 1.6, 0.14, L.z); q.rita(t, dt, !L.over && L.bytt && !L.paVag && Math.abs(L.z - D.platta.z0) < 0.4, L.paPlattan(H[n ? stor : liten])); });
      // Den som bränt sig ryker om svansen.
      for (const i of [0, 1] as const) if (L.svedd[i] < 1.5 && Math.random() < dt * 22) vy.puff(H[i].x, H[i].y + 0.4, H[i].z + 0.5, '#6d6068', 1, 1.6);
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
      if (h.typ === 'dino:stelnar') for (let i = 0; i < 6; i++) vy.puff((i % 2 ? 1 : -1) * (0.6 + (i % 3) * 0.5), 0.1, h.z + (i - 2.5) * 0.8, '#f3eee9', 3, 4);
      if (h.typ === 'dino:smalter') vy.puff(0, 0, h.z, '#ff8a3a', 12, 4);
      if (h.typ === 'dino:svedd') vy.puff(h.x, h.y + 0.2, h.z, '#ff9a3c', 16, 7), vy.puff(h.x, h.y + 0.6, h.z, '#6d6068', 6, 4);
      if (h.typ === 'dino:bubblar') vy.puff(h.x, 0, h.z, '#ffb347', 18, 7);
      if (h.typ === 'dino:kapsel') vy.puff(h.x, h.y, h.z, '#b7e86a', 12, 4);
      if (h.typ === 'dino:bonor') vy.puff(h.x, h.y, h.z, '#e8ff9a', 12, 5);
    },
  };
}
