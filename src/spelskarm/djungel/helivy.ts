import * as THREE from 'three';
import { INST } from '../../installningar';
import { BORTOM, TOPPEN } from '../../varldar/djungeln';
import { cyl, farga, ihop, kantad, pa } from '../former';
import { Samling } from '../kontor/samling';
import { Taktring } from '../oken/taktring';
import { VEMFARG } from '../ringar';
import { Slang } from '../slang';
import { blanda, darr, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { bage, SKINN } from './dinos';
import { VULKAN } from './farg';
import { Heli } from './helikopter';
import { Jatte, motkameran } from './langhalsvy';
import { virvel } from './stamning';
import { HATT, ungen } from './ungvy';
import { lov, mossten, P, type V3 } from './vaxter';

const N = INST.dino.heli;
/** Långhalsen vid vulkanen bär ungen på huvudet. Hjässan är här när helikoptern kommer. */
export const MAMMA: V3 = [-2.7, TOPPEN + 2.5, -972.4 - BORTOM];
/** Helikoptern uppe på vulkanen, lianerna som håller fast den, startsnöret, färden upp och hatten som kastas. */
export let heli: Heli | null = null;
export function helikoptern(s: Scen): Del {
  const { vy, d, liten, stor, fast } = s, { heli: R } = d, D = R.d, H = vy.v.hundar, h1 = (heli = new Heli()), v = new THREE.Vector3(), w = new THREE.Vector3(), mun = new THREE.Vector3();
  vy.rot.add(h1.g);
  // Lianerna från helikopterns tak ner till marken. Varje har ett band i den storas färg där hon drar.
  const gron = new THREE.Color('#79b446'), ljus = new THREE.Color('#a5d45c'), mork = new THREE.Color('#4c8a3a'), rep = new THREE.Color('#ecd9a6'), rep2 = new THREE.Color('#cfae6e');
  const slangar = D.lianer.map((_, n) => { const q = new Slang(14, 7, (i, j) => ((i * 2 + j + n) % 5 === 0 ? mork : (i + j) % 3 ? gron : ljus), 0.035); vy.rot.add(q.g); return q; }), snore = new Slang(10, 6, (i, j) => ((i + j) % 3 ? rep : rep2), 0.028);
  vy.rot.add(snore.g);
  snore.g.visible = false;
  const sam = new Samling(0.045), band = D.lianer.map(() => { const g = sam.sak([kantad(cyl(0.2, 0.2, 0.44, VEMFARG.klibb, 12)), ...[-1, 1].map((k) => kantad(pa(cyl(0.225, 0.225, 0.07, '#fff3d6', 12), 0, k * 0.22, 0), 0.6)), pa(lov(0.3, 3, 0.7, undefined, 1), 0, 0.4, 0)]); vy.rot.add(g); return g; });
  const handtag = sam.sak([kantad(pa(cyl(0.09, 0.09, 0.5, VEMFARG.klibb, 10), 0, 0, 0, [P / 2, 0, 0])), kantad(pa(cyl(0.12, 0.12, 0.1, '#fff3d6', 10), 0, 0, 0, [P / 2, 0, 0]), 0.6)]);
  vy.rot.add(handtag);
  sam.bygg(vy, D.plats[2], 14);
  for (const [n, [x, z]] of D.lianer.entries()) fast.stort.lagg(ihop([mossten(0.55, 0.5, n + 2, [VULKAN.mork, VULKAN.mellan, VULKAN.ljus]), kantad(pa(cyl(0.16, 0.3, 0.4, '#5c9447', 8), 0, 0.5, 0))]), x, TOPPEN, z);
  // Klippan i lavan där långhalsen står. Toppen når över lavan också när den har stigit som högst, annars står den mitt i den.
  fast.stort.lagg(farga(mossten(8.2, (TOPPEN + 2.5) / 0.92, 5), (_x, y) => (y > TOPPEN ? '#8fc153' : y > TOPPEN - 1.2 ? '#5b8a48' : '#75606c')), -13.6, -0.5, -985.4 - BORTOM);
  const mam = new Samling(0.07), lang = new Jatte(vy, mam, SKINN.mamma, [-11.2, TOPPEN + 5.5, -984 - BORTOM], P / 2 - 0.35, 0.92, 1.1, 4.4, 0.2, 5);
  mam.bygg(vy, -974 - BORTOM, 40);
  const dragknapp = knappover(vy, 'klibb', 0, 0, 0, 0.74), skallknapp = knappover(vy, 'skall', 0, 0, 0, 0.74), takt = new Taktring(0.8, 'skall'), plats = [new Tassplats(vy, 'skall', -1.6, TOPPEN + 0.04, D.plats[2] + 2.9, 'klick', 1, 1.1), new Tassplats(vy, 'klibb', 1.6, TOPPEN + 0.04, D.plats[2] + 2.9, 'klick', 1.1, 1.2)], dragplats = new Tassplats(vy, 'klibb', 0, TOPPEN, 0, 'hall', 1, 1.1);
  vy.rot.add(takt.g);
  D.lianer.forEach((_, n) => vy.grepp.set('helilian' + n, () => { const p = band[n].position; return { p: [p.x, p.y, p.z] as const, r: 0.2, ut: 0.3 }; }));
  vy.grepp.set('startsnoret', () => ({ p: [handtag.position.x, handtag.position.y, handtag.position.z], r: 0.11, ut: 0.3 }));
  /** Hur spänd varje lian är i bild, och åt vilket håll den dras. Den släpper på en kvarts sekund, aldrig på en enda bild. */
  let visas = 'börjar', byter = 9;
  const spant = D.lianer.map(() => [0, 0, 0]);
  const brast = D.lianer.map(() => 9), saten = [new THREE.Vector3(), new THREE.Vector3()], satt = [0, 0];
  let hosta = 9, lut = 0, luts = 0, forra = D.plats[0], yl = 99, rok = 0, over = false, upp_ = false;
  return {
    rita(bild, t, dt) {
      virvel.prick = true;
      if (!nara(vy, -925 - BORTOM, -979 - BORTOM, 60, 40)) return void (h1.g.visible = false), lang.rita(0, 0, 0, 0, t, false), slangar.forEach((q) => (q.g.visible = false)), (snore.g.visible = false);
      h1.g.visible = true;
      hosta += dt; yl += dt;
      brast.forEach((_, n) => (brast[n] += dt));
      const [x, y, z] = R.p, luft = R.lage === 'redo' || R.lage === 'flyger' || R.lage === 'hatten' || R.lage === 'framme', H2 = H[stor], drar = H2.fast.startsWith('helilian');
      // Den lutar in i svängen, skakar när motorn hostar och rycker när en lian spänns.
      const vx = dt ? klam((x - forra) / dt, -4, 4) : 0;
      forra = x;
      luts = mot(luts, -vx * 0.07, 4, dt);
      lut = luts;
      const [lx, lz] = D.lianer[Math.min(R.loss, D.lianer.length - 1)], ryck = drar ? R.spand : 0, skak = Math.max(0, darr(hosta, 30, 2.6));
      h1.fart = mot(h1.fart, R.rotor, 6, dt);
      h1.rita(dt, t);
      h1.g.position.set(x + skak * 0.08, y + skak * 0.12 + (luft ? 0 : 0), z);
      const sug = yl < 90 ? mjuk(yl, 1.2, 5) : 0;
      h1.g.rotation.set((R.lage === 'flyger' ? -0.12 * Math.sin(klam(R.tid / N.lyfter) * P) : 0) - ryck * 0.05 * Math.sign(lz - z) * -1 - sug * 0.1, blanda(luft ? 0.5 : 0.35, 0.95, R.lage === 'flyger' ? mjuk(R.tid / N.lyfter) : R.lage === 'fast' || R.lage === 'startar' || R.lage === 'redo' ? 0 : 1), lut + ryck * 0.07 * -Math.sign(lx) + skak * 0.05 + Math.sin(t * 2.1) * 0.02 * +luft);
      h1.g.updateMatrixWorld(true);
      if ((rok -= dt) < 0 && (h1.fart > 0.2 || skak > 0.05)) (rok = 0.12), h1.g.localToWorld(v.set(0.3, 1.9, -1.6)), vy.puff(v.x, v.y, v.z, skak > 0.05 ? '#4f4650' : '#e6dcd4', 1, 1.6);
      slangar.forEach((q, n) => {
        const av = n < R.loss, [ax, az] = D.lianer[n], e = av ? brast[n] : 0, sida = Math.sign(ax), fram = az > D.plats[2] ? 1 : -1;
        q.g.visible = !(av && e > 1.6);
        band[n].visible = q.g.visible;
        if (!q.g.visible) return;
        const nu = drar && n === R.loss, w3 = spant[n];
        w3[0] = nu ? Math.max(R.spand, w3[0] - dt * 4) : Math.max(0, w3[0] - dt * 4);
        if (nu) (w3[1] = H2.x - ax), (w3[2] = H2.z - az);
        const sp = w3[0];
        h1.g.localToWorld(v.set(sida * 0.95, 1.25, fram * 0.7 - 0.1));
        // Den som drar spänner lianen rak. Annars hänger den i en mjuk båge. Den som brast far upp i luften och faller ihop.
        const bort = av ? Math.max(0.01, 1 - mjuk(e, 1.25, 1.6)) : 1;
        const fall = av ? mjuk(e, 0, 1.3) : 0, topp: V3 = [blanda(v.x, ax + sida * 1.4, fall), blanda(v.y, TOPPEN + 0.2, fall) + (av ? Math.sin(klam(e / 0.6) * P) * 2 : 0), blanda(v.z, az + fram, fall)];
        const dx = w3[1] * sp * 0.24, dz = w3[2] * sp * 0.24, hang = (1 - sp) * 0.9;
        bage(q, [ax, TOPPEN + 0.6, az], [sida * 0.5 * (1 - sp) + dx * 2, 0.9 - hang * 0.2, fram * 0.4 * (1 - sp) + dz * 2], topp, [sida * (0.9 - sp * 0.4), 0.7 - hang, fram * 0.6], () => 0.12 * bort * (1 - sp * 0.22) + (nu ? Math.sin(t * 40) * 0.008 * sp : 0));
        const u = 0.34, k = 1 - u;
        band[n].position.set(k * ax + u * topp[0] + sida * 0.25 * (1 - sp) + dx * 0.9, blanda(TOPPEN + 0.6, topp[1], u) + 0.12, k * az + u * topp[2] + fram * 0.2 * (1 - sp) + dz * 0.9);
        band[n].quaternion.setFromUnitVectors(UPP, w.set(topp[0] - ax, topp[1] - TOPPEN - 0.6, topp[2] - az).normalize());
        band[n].scale.setScalar(bort + (n === R.loss && !drar && R.lage === 'fast' ? 0.07 + 0.07 * Math.sin(t * 4) : 0));
      });
      // Startsnöret ligger på marken med handtaget i den storas färg, och åker ut när hon drar.
      const start = R.lage === 'startar', [sx, sz] = D.snore;
      snore.g.visible = handtag.visible = R.lage === 'fast' || start || R.lage === 'redo';
      if (snore.g.visible) {
        h1.g.localToWorld(v.copy(h1.snore));
        const drarS = H2.fast === 'startsnoret', ut = R.ut, bort = w.set(H2.x - v.x, 0, H2.z - v.z).normalize();
        handtag.position.set(drarS ? sx + bort.x * (ut * 0.9 - 0.3) : R.lage === 'redo' ? mot(handtag.position.x, v.x + 0.3, 9, dt) : sx - 0.35, drarS ? TOPPEN + 0.85 + ut * 0.1 : R.lage === 'redo' ? v.y : TOPPEN + 0.82, drarS ? sz + bort.z * (ut * 0.9 - 0.3) : R.lage === 'redo' ? mot(handtag.position.z, v.z, 9, dt) : sz + 0.1);
        bage(snore, [v.x, v.y, v.z], [0.3, -0.05 - (drarS ? 0 : 0.35), 0.1], handtag.position.toArray() as V3, [-0.3, -(drarS ? 0 : 0.2), 0], () => 0.05);
      }
      // Knapparna och ringen som visar när den lilla ska skälla.
      const nu = R.lage === 'fast' ? band[R.loss]?.position : start ? handtag.position : null;
      // Ringarna och knapparna tonar ut där de är innan de visas vid nästa sak.
      const vidare = `${R.lage === 'fast' ? R.loss : R.lage}`;
      if (visas !== vidare && (byter += dt) > 0.35) (visas = vidare), (byter = 0);
      const lugn = visas === vidare;
      if (nu && lugn) dragknapp.g.position.set(nu.x, nu.y + 1.5, nu.z), dragplats.g.position.set(R.lage === 'fast' ? lx + Math.sign(lx) * 0.6 : sx, TOPPEN + 0.07, (R.lage === 'fast' ? lz : sz) + 1.2);
      const vid2 = H2.y > TOPPEN - 1, haller = drar || H2.fast === 'startsnoret';
      dragknapp.rita(t, dt, lugn && !!nu && vid2 && !haller && R.hostar <= 0, !!nu && Math.hypot(H2.x - nu.x, H2.z - nu.z) < 2.6);
      dragplats.rita(t, dt, lugn && !!nu && vid2 && R.hostar <= 0, haller, haller);
      const mal = R.lage === 'fast' ? band[R.loss]?.position : h1.g.localToWorld(v.copy(h1.gnista));
      if (mal && lugn) takt.g.position.set(mal.x, mal.y + (R.lage === 'fast' ? 0.2 : 0), mal.z + 0.4);
      motkameran(takt.g, 0.95);
      const mitt = (N.gnista[0] + N.gnista[1]) / 2, fas = R.lage === 'fast' ? R.spand : klam(R.ut / mitt) * (R.ut > N.gnista[1] ? 0 : 1);
      takt.rita(dt, haller && lugn, fas, Math.min(brast[Math.max(0, R.loss - 1)] ?? 9, hosta));
      const L1 = H[liten];
      skallknapp.g.position.set(takt.g.position.x, takt.g.position.y + 1.5, takt.g.position.z);
      skallknapp.rita(t, dt, haller && lugn, fas > 0.82 && Math.hypot(L1.x - x, L1.z - z) < 7);
      plats.forEach((q, n) => q.rita(t, dt, R.lage === 'redo' && R.tid > 0.6, R.vidKanten(H[n ? stor : liten])));
      // Långhalsen reser sig ur dimman när de lyfter.
      const upp = R.lage === 'flyger' ? mjuk(R.tid, 0.6, 3) : R.lage === 'hatten' || R.lage === 'framme' ? 1 : 0, mx = blanda(-7.5, MAMMA[0], upp) + Math.sin(t * 0.9) * 0.06, my = blanda(TOPPEN + 9.5, MAMMA[1], upp) + Math.sin(t * 1.3) * 0.07, mz = blanda(-981 - BORTOM, MAMMA[2], upp);
      lang.nick = 0.06 + Math.sin(t * 1.1) * 0.03;
      lang.rita(mx, my, mz, 0.85, t);
      const u = ungen;
      if (u) {
        // Ungen hoppar upp på stjärten när den svävar, och över till långhalsens huvud när hon sträcker fram det.
        const framme = R.lage === 'flyger' ? R.tid > 2.7 : R.lage === 'hatten' || R.lage === 'framme';
        if (framme !== over) (over = framme), u.hoppa();
        // När lavan kommer nära hoppar den upp på stjärten, och där stannar den.
        if (!upp_ && R.stiger > 0.24 && !framme) (upp_ = true), u.hoppa();
        if (R.stiger <= 0) upp_ = false;
        u.plats = framme ? (ut) => (ut.set(mx, my + 0.02, mz), 0.95) : upp_ || R.lage === 'redo' || R.lage === 'flyger' ? (ut) => (h1.g.localToWorld(ut.set(0, 2.38, -1.95)), h1.g.rotation.y + 0.5) : null;
        u.vinka = R.lage === 'hatten' || R.lage === 'framme' ? 1 : 0;
        // Hatten: ungen tar av den, kastar, och den stora fångar den i munnen.
        const S = bild.hundar[stor], f = S.f;
        if (R.lage === 'hatten' || R.lage === 'framme') {
          const kast = R.lage === 'framme' ? 1 : klam((R.tid - 0.75) / (N.hatt * 1.6 - 0.75));
          f.g.updateMatrixWorld(true);
          f.huvud.localToWorld(v.copy(mun.set(0, f.gap.position.y - 0.02, f.gap.position.z + 0.2)));
          if (kast > 0) {
            const a = w.copy(u.hatt.position);
            u.hatt.position.set(blanda(a.x, v.x, kast), blanda(a.y, v.y, kast) + Math.sin(kast * P) * 1.5, blanda(a.z, v.z, kast));
            u.hatt.rotation.set(blanda(0, 0.5, kast) + Math.sin(kast * P) * 0.4, kast * P * 4 + 0.95, Math.sin(kast * P * 2) * 0.3);
            u.hatt.scale.setScalar(HATT);
          }
          if (R.lage === 'framme') S.hallning.bar = true;
          bild.hundar[liten].hallning.titta = { sida: 0.5, upp: 0.2 };
          if (R.lage === 'hatten') S.hallning.titta = { sida: 0.4, upp: 0.25 };
        }
      }
      // De som sitter i lutar med. Tassarna är stilla på sätet.
      for (const i of [0, 1] as const) if (!R.ombord[i]) satt[i] = 0;
      else {
        // De sätter sig till rätta på en kvarts sekund, i stället för att hamna på kudden i en enda bild.
        satt[i] = Math.min(1, satt[i] + dt * 4);
        const q = D.saten[i === liten ? 0 : 1], f = bild.hundar[i].f;
        saten[i].set(q[0] * 0.82, q[1] + (i === liten ? 0.62 : 0.3), q[2] + 0.12);
        f.g.position.lerp(h1.g.localToWorld(saten[i]), satt[i] * satt[i] * (3 - 2 * satt[i]));
        f.g.rotation.x += h1.g.rotation.x * 0.6;
        f.g.rotation.z += lut * 0.8;
        if (h1.fart > 0.5) f.oron.forEach(({ m }, k) => { m.rotation.x -= 0.35 + 0.16 * Math.sin(t * 21 + k * 2 + i); });
      }
      virvel.mer = sug * 0.2;
      virvel.prick = false;
    },
    handelse(_v, h) {
      if (h.typ === 'dino:lianbrast') (brast[R.loss - 1] = 0), vy.puff(h.x, h.y + 0.6, h.z, '#a5d45c', 14, 5);
      if (h.typ === 'dino:hostar' || h.typ === 'dino:startar' || h.typ === 'dino:slinter') (hosta = 0), vy.puff(h.x, h.y + 2, h.z - 1.4, '#4f4650', 12, 5);
      if (h.typ === 'dino:rinnerover') for (let i = -4; i <= 4; i++) vy.puff(i * 1.4, TOPPEN + 0.2, D.plats[2] + 3 - Math.abs(i) * 0.4, i % 2 ? '#ffb347' : '#ff6a2a', 6, 6);
      if (h.typ === 'yl') yl = 0;
    },
  };
}
const UPP = new THREE.Vector3(0, 1, 0);
