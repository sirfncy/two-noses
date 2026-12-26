import * as THREE from 'three';
import { INST } from '../../installningar';
import { boll, cyl, farga, ihop, kantad, lada, pa, ring, slump } from '../former';
import { Samling } from '../kontor/samling';
import { skarm } from '../kontor/snitt';
import { Taktring } from '../oken/taktring';
import { blanda, darr, klam, knappover, mjuk, mot, nara, type Del, type Scen } from './del';
import { bage, blink, blunda, pansarodla, stallben } from './dinos';
import { BERG } from './farg';
import { stenen } from './stenvy';
import { P, mosskant, mossten, skev, stenvagg, type G } from './vaxter';

const N = INST.dino.klubba, LJUS = '#e9d7b4', SPAR = '#8d7466', DJUP = '#735c55';
/** Portens nio stenar, som passar ihop: mitten, bredden och höjden. */
const BITAR = Array.from({ length: 9 }, (_, n) => { const k = n % 3, r = (n / 3) | 0, sida = r % 2 ? 0.16 : -0.12; return { x: (k - 1) * 1.46 + (k === 1 ? sida : 0), y: 0.72 + r * 1.42, b: 1.46 + (k === 1 ? 0 : (k ? -1 : 1) * sida), h: 1.4 }; });

/** Drar ihop en mur så att den blir precis så bred som den ska. */
function passa(g: G, b: number): G {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  return g.translate(-(min.x + max.x) / 2, 0, 0).scale(b / (max.x - min.x), 1, 1);
}
/** Pansarödlan med klubban på svansen, rännan med den runda stenen, högen där stenarna kommer ifrån och stenporten som ska sönder. */
export function klubban(s: Scen): Del {
  const { vy, d, liten, stor, fast } = s, K = d.klubba, D = K.d, H = vy.v.hundar, [cx, cz] = D.plats, [px, pz, halv] = D.port;
  const sam = new Samling(0.055), q = pansarodla(sam), svans = q.svans!;
  q.g.position.set(cx, 0, cz);
  q.g.rotation.y = -P / 2;
  vy.rot.add(q.g, svans.g, q.klubba);
  vy.bitar.push({ g: svans.g, z: cz, d: 14 });
  const kula = sam.lagg(vy, pa(stenen(41), 0, 0, 0, [0, 0, P / 2], [N.r, N.r, N.r]), D.start, N.r, cz), vantar = [0, 1].map((n) => sam.lagg(vy, pa(stenen(42 + n), 0, 0, 0, [0.3, n, P / 2], [N.r, N.r, N.r]), D.start + 4.3 + n * 0.5, N.r, cz + (n ? 1.5 : -0.4)));
  // Porten: nio stenar med en ring av ljusa tecken i mitten, som en måltavla.
  const bitar = BITAR.map((b, n) => ({ ...b, g: sam.lagg(vy, [kantad(pa(skev(lada(b.b - 0.05, b.h, 0.7, n % 2 ? BERG.ljus : '#cfae88', 0.14), 0.03, n), 0, 0, 0)), ...(n === 4 ? [kantad(pa(ring(0.42, 0.08, '#ffd55e', P * 2, [6, 26]), 0, 0, 0.37), 0.5), kantad(pa(boll(0.16, '#ff8f5a', 10), 0, 0, 0.37, [0, 0, 0], [1, 1, 0.5]), 0.5)] : [])], px + b.x, b.y, pz) }));
  // Bjälken över porten är två stenar. De och stolparnas övre halvor ramlar ner med resten, annars skymmer de hundarna när de har sprungit igenom.
  const balk = [-1, 1].flatMap((k) => [
    { k, x: k * (halv / 2 + 0.85), y: 5.4, g: sam.sak(kantad(skev(lada(halv + 1.7, 1, 1.7, LJUS, 0.2), 0.06, 9 + k))) },
    { k, x: k * (halv + 0.55), y: 3.5, g: sam.sak([kantad(skev(lada(1.1, 2.9, 1.5, LJUS, 0.16), 0.05, k + 5)), kantad(pa(ring(0.26, 0.05, '#ffb24a', P * 1.6, [6, 18]), 0, -0.1, 0.77), 0)]) },
  ]);
  balk.forEach((b) => vy.rot.add(b.g));
  sam.bygg(vy, cz - 5.5, 19);
  const R = (x: number, z: number, b: number, dj: number, f: string, y: number) => fast.pynt.lagg(kantad(farga(new THREE.BoxGeometry(b, 0.03, dj), f), 0), x, y, z);
  // Rännan är samma sorts spår som i ruinen, och skålen är en krans av stenar som är öppen mot höger.
  const l = D.start + 3.4 - K.skal, mitt = K.skal + l / 2;
  R(mitt, cz, l, 1.6, LJUS, 0.014); R(mitt, cz, l, 1.3, SPAR, 0.018); R(mitt, cz, l, 0.62, DJUP, 0.022);
  fast.pynt.lagg(ihop([kantad(cyl(1.05, 1.1, 0.06, LJUS, 28), 0.6), kantad(pa(cyl(0.78, 0.78, 0.064, SPAR, 26), 0, 0.004, 0), 0)]), K.skal, 0.02, cz);
  fast.pynt.lagg(ihop([0, 1, 2, 3, 4].map((k) => { const v = P * 0.62 + (k / 4) * P * 0.76; return kantad(pa(mossten(0.2, 0.3, k), Math.cos(v) * 1.08, 0, Math.sin(v) * 1.08), 0.7); })), K.skal, 0, cz);
  for (const [k, [x, z, r, h]] of ([[13.6, -1.9, 0.9, 1.2], [15.2, -1.1, 1.4, 2.2], [15.4, 2.6, 1.2, 1.7], [13.7, 3.1, 0.6, 0.7]] as const).entries()) fast.stort.lagg(mossten(r, h, k * 3 + 1), x, 0, cz + z);
  // Muren på båda sidor, stolparna och bågen över porten.
  const f: [string, string, string] = [BERG.mork, BERG.mellan, BERG.mossa], mur: G[] = [];
  for (const [a, b, n] of [[-26, px - halv - 0.3, 3], [px + halv + 0.3, 26, 5]] as const) mur.push(passa(stenvagg(b - a, 4.6, n * 9, f, 1.25), b - a).translate((a + b) / 2, 0, pz + 0.7), mosskant(b - a, n * 5).translate((a + b) / 2, 4.6, pz + 0.75));
  // Bakom stolparna fyller en slät sten ut där muren slutar ojämnt.
  for (const k of [-1, 1]) mur.push(kantad(pa(skev(lada(2.6, 4.5, 0.7, BERG.mellan, 0.14), 0.04, k + 6), px + k * (halv + 1.5), 2.25, pz + 0.32)));
  for (const k of [-1, 1]) mur.push(kantad(pa(skev(lada(1.1, 2.1, 1.5, LJUS, 0.16), 0.05, k + 3), px + k * (halv + 0.55), 1.05, pz + 0.2)));
  // Muren öppnar ett titthål när någon är bakom den.
  skarm(vy, pz + 0.5, 6, mur, 0.05);
  const skallknapp = knappover(vy, 'skall', 0, 0, 0, 0.76), takt = [new Taktring(0.85, 'skall'), new Taktring(1.05, 'klibb')];
  takt.forEach((r) => vy.rot.add(r.g));
  const hogen = vantar.map((g) => g.position.clone()), fran = new THREE.Vector3(), fran2 = new THREE.Vector3();
  let kom = false, framme = 1;
  const vriden = new THREE.Quaternion(), iporten = new THREE.Vector3(), huvud = { sida: 0, upp: 0, gap: 0, blund: 0.35 }, axel = new THREE.Vector3(0, 0, 1), vrid = new THREE.Quaternion(), forra = { x: D.start, z: cz }, sedan = { slag: 9, svept: 9 };
  let glad = 0, snurr = 0, ladd = 0, fart = 0;
  return {
    rita(_bild, t, dt) {
      if (!nara(vy, cz + 10, pz, 40, 24)) return;
      sedan.slag += dt; sedan.svept += dt;
      const laddar = K.lage === 'laddar', far = K.lage === 'svingar';
      ladd = laddar ? klam(K.tid / K.laddtid) : mot(ladd, 0, 11, dt);
      fart = mot(fart, +far, 12, dt);
      // Medan den laddar spänns svansen bakåt, och därifrån far den iväg som en snärt.
      const spand = 0.5 * mjuk(ladd);
      glad = mot(glad, +(K.lage === 'glad'), 3, dt);
      // Vinkeln på svansen. När den snurrar följer hela kroppen med, annars bara baken.
      const b = K.vinkel + N.vilar, svaj = glad ? Math.sin(t * 5) * 0.34 * glad : 0, v = K.vinkel + svaj - spand, hel = far && K.varv > 6;
      snurr = hel ? b * 0.94 - spand * 0.22 : mot(snurr > P ? snurr - 2 * P : snurr, (b - spand) * 0.22, 14, dt);
      q.g.rotation.y = -P / 2 + snurr;
      const hopp = hel ? Math.abs(Math.sin(b * 2)) * 0.18 : 0, vik = ladd * 0.14;
      q.kropp.position.set(0, 1.02 - vik + hopp + Math.sin(t * 1.7) * 0.02, -ladd * 0.18);
      q.kropp.rotation.set(-ladd * 0.1, 0, Math.sin(t * 23) * 0.012 * ladd + (far ? 0.08 : 0));
      q.ben.forEach((n, i) => stallben(n, q.kropp, n.hoft[0] * 1.05, hel ? Math.max(0, Math.sin(b * 4 + i * 1.6)) * 0.3 : Math.max(0, Math.sin(t * 9 + i * 2)) * 0.12 * glad, n.hoft[2], 0, 0.3));
      // Svansen: roten sitter i baken, och klubban ligger på sin cirkel. I farten släpar mitten efter.
      const rot = snurr - P / 2, bx = cx - Math.sin(rot) * 1.7, bz = cz - Math.cos(rot) * 1.7, kort = 1 - ladd * 0.1, tx = cx + Math.cos(v) * N.langd * kort, tz = cz - Math.sin(v) * N.langd * kort, ty = blanda(0.42, 1.5, mjuk(ladd)) * (1 + 0.3 * fart) + glad * Math.abs(Math.sin(t * 5)) * 0.3, slap = 0.55 * fart - 0.25 * ladd;
      const ut = v - slap;
      bage(svans, [bx, 1 + hopp, bz], [-Math.sin(rot) * 1.4, 0.05, -Math.cos(rot) * 1.4], [tx, ty, tz], [-Math.cos(v) * 1.3 + Math.sin(ut) * slap * 1.6, 0.1 + ladd * 0.3, Math.sin(v) * 1.3 + Math.cos(ut) * slap * 1.6], (u) => blanda(0.46, 0.17, mjuk(u)));
      q.klubba.position.set(tx, ty, tz);
      q.klubba.rotation.set(0, v - P / 2, Math.sin(t * 21) * 0.05 * ladd);
      // Huvudet: sömnigt, tittar surt på den som retar den, och blir till slut glad.
      const L = H[liten], [vink, avst] = K.runtom(L), mot_ = klam(Math.atan2(Math.sin(vink - P - snurr), Math.cos(vink - P - snurr)), -0.8, 0.8) * +(avst < 8 && !far), smal = laddar ? 0.62 : far ? 0.2 : glad > 0.5 ? 0.45 : 0.3;
      huvud.sida = mot(huvud.sida, mot_, 8, dt);
      huvud.upp = mot(huvud.upp, laddar ? 0.22 : glad > 0.5 ? -0.25 : 0.05, 8, dt);
      huvud.gap = mot(huvud.gap, far ? 0.6 : glad > 0.5 ? 0.35 + Math.sin(t * 6) * 0.1 : 0.02, 10, dt);
      huvud.blund = mot(huvud.blund, smal, 12, dt);
      q.huvud.rotation.set(huvud.upp, huvud.sida, laddar ? Math.sin(t * 25) * 0.03 : Math.sin(t * 1.1) * 0.04);
      q.kake.rotation.x = huvud.gap * 0.6;
      blunda(q, Math.max(huvud.blund, blink(t, 0.3, 0)));
      // Stenen: den rullar i rännan, snurrar i luften och går i bitar mot porten.
      const st = K.sten, dx = st.x - forra.x, dz = st.z - forra.z, lz = Math.hypot(dx, dz);
      if (lz > 1e-4 && lz < 3) kula.quaternion.premultiply(vrid.setFromAxisAngle(axel.set(dz / lz, 0, -dx / lz), lz / N.r));
      (forra.x = st.x), (forra.z = st.z);
      // Nästa rullar fram från platsen där den låg i högen.
      if (K.kommer > 0 && !kom) fran.copy(hogen[2 - K.traffar] ?? st).sub(fran2.set(st.x, st.y, st.z)), (framme = 0);
      kom = K.kommer > 0;
      framme = Math.min(1, framme + dt / 0.5);
      kula.position.set(st.x, st.y + (K.f > 0.9 && !K.haller && !K.flyger ? Math.sin(t * 24) * 0.015 : 0), st.z).addScaledVector(fran, 1 - mjuk(framme));
      kula.visible = !K.oppen || K.small < 0.22;
      kula.scale.setScalar(K.oppen ? Math.max(0.01, 1 - mjuk(K.small, 0, 0.22)) : 1);
      if (K.flyger) iporten.set(st.x, st.y, st.z), vriden.copy(kula.quaternion);
      // Den som slog i porten går sönder där. Nästa ligger redan i högen, och den som nyss låg där får vara den trasiga så länge.
      vantar.forEach((g, n) => {
        const kvar = K.traffar + n < 2 && !(K.kommer > 0 && n === 2 - K.traffar), trasig = !kvar && !K.oppen && n === 2 - K.traffar && K.small < 0.22;
        g.visible = kvar || trasig;
        if (trasig) g.position.copy(iporten), g.quaternion.copy(vriden), g.scale.setScalar(Math.max(0.01, 1 - mjuk(K.small, 0, 0.22)));
      });
      // Porten rycker till och spricker upp lite mer för varje slag, och sist flyger bitarna in i djungeln.
      const sm = darr(K.small, 26, 5), e = K.oppen ? K.small : -1;
      bitar.forEach(({ g, x, y }, n) => {
        const r = (k: number) => slump(n, k) - 0.5, sp = Math.min(K.traffar, 2) * 0.05;
        if (e < 0) return g.position.set(px + x + r(1) * sp * 2 + sm * r(4) * 0.08, y + r(2) * sp, pz - sp * (1 + r(3)) * 1.6 - Math.abs(sm) * 0.16), void g.rotation.set(r(5) * sp * 2.4, r(6) * sp * 2.4, r(7) * sp * 2.4);
        const vy0 = 3 + y * 1.3 + r(3) * 2, yy = y + vy0 * e - 7 * e * e;
        g.visible = e < 1.6 && yy > -1;
        g.position.set(px + x + (x * 1.6 + r(1) * 3) * e, yy, pz - (5 + r(2) * 3) * e);
        g.rotation.set(-e * (4 + n), r(4) * e * 7, r(5) * e * 8);
      });
      for (const { k, x, y, g } of balk) {
        const f = Math.max(0, e - 0.15), yy = y - 6 * f * f;
        g.visible = e < 1.6 && yy > -1.6;
        g.position.set(px + x + k * f * 0.5, yy + Math.abs(sm) * 0.05, pz + 0.2 - f * 1.4);
        g.rotation.set(-f * 0.9, 0, k * f * 1.3);
      }
      const nu = K.nu, redo = nu && K.lage === 'lugn' && K.f > 0.9 && K.haller;
      skallknapp.g.position.set(cx - 3.9, 3, cz);
      skallknapp.rita(t, dt, nu && K.lage === 'lugn' && !K.flyger && !K.kommer && (redo || K.vidHuvudet(L)), redo && K.vidHuvudet(L));
      // Ringen under den som snart ska hoppa krymper ihop precis när klubban kommer.
      for (const [n, i] of [[0, liten], [1, stor]] as const) {
        const h = H[i], [vi, av] = K.runtom(h), kvar = K.tills(vi);
        takt[n].g.position.set(h.x, Math.max(0.08, 0.08), h.z);
        takt[n].rita(dt, av < N.langd + N.nar && kvar < 0.95 && kvar > 0.06 && h.paMarken, 1 - klam((kvar - 0.14) / 0.8));
      }
    },
    handelse(_v, h) {
      const damm = '#d9c8a4';
      if (h.typ === 'dino:slaget') (sedan.slag = 0), vy.puff(h.x, 0.9, h.z, '#fff3d6', 20, 7);
      if (h.typ === 'dino:retad') vy.puff(h.x - 1.6, 1.3, h.z, '#ffffff', 8, 3);
      if (h.typ === 'dino:skalen') vy.puff(h.x, 0.2, h.z, damm, 8, 3);
      if (h.typ === 'dino:svept') vy.puff(h.x, 0.5, h.z, damm, 12, 5);
      if (h.typ === 'dino:sprickor') vy.puff(h.x, h.y, h.z + 0.8, damm, 24, 7);
      if (h.typ === 'dino:portenbrister') for (let i = -2; i <= 2; i++) vy.puff(h.x + i * 0.9, 1.4 + (i % 2) * 0.8, h.z + 0.5, i % 2 ? '#f3dca6' : damm, 16, 8);
    },
  };
}
