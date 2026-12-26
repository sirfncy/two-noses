import * as THREE from 'three';
import { INST } from '../../installningar';
import { boll, farga, ihop, kantad, pa, ring, slump } from '../former';
import { Samling } from '../kontor/samling';
import { Slang } from '../slang';
import { Taktring } from '../oken/taktring';
import { blanda, darr, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { bage, blink, blunda, rexen as rexform, stallben } from './dinos';
import { VULKAN } from './farg';
import { jakten } from './jaktvy';
import { motkameran } from './langhalsvy';
import { mossten, P, type G } from './vaxter';

const N = INST.dino.rex;
/** Taggen: lång och ljus, med ett band i den storas färg där hon griper. Spetsen sitter i foten och resten pekar mot kameran. */
const taggen = (): G => ihop([kantad(pa(farga(new THREE.ConeGeometry(0.2, 1.35, 9, 4), (_x, y) => (y > 0.2 ? '#fff6da' : y > -0.3 ? '#e9c98a' : '#c08a4c')), 0, 0, 0.62, [-P / 2, 0, 0])), kantad(pa(ring(0.2, 0.06, '#f2a91e', P * 2, [7, 16]), 0, 0, 0.98), 0.7), kantad(pa(boll(0.23, '#c08a4c', 10), 0, 0, 1.3), 0.8), ...[-1, 1].map((k) => kantad(pa(farga(new THREE.ConeGeometry(0.07, 0.3, 6), '#e9c98a'), k * 0.2, 0, 0.8, [0, 0, -k * 1.2]), 0.6))]);
/** Tyrannosaurien som sitter framför porten med en tagg i foten, ringarna i marken, porten av stenar och skatthögen under svansen. */
export function rex(s: Scen): Del {
  const { vy, d, liten, stor, fast } = s, { rex: R } = d, D = R.d, H = vy.v.hundar, [px, pz] = D.plats;
  const sam = new Samling(0.06), q = rexform(sam), tagg = sam.sak(taggen());
  q.g.position.set(px, 0, pz);
  vy.rot.add(q.g, tagg);
  const tunga = new Slang(9, 9, (_i, j) => new THREE.Color(j === 2 || j === 3 ? '#ff9fae' : '#f0707f'), 0.04), svans = q.svans!;
  vy.rot.add(tunga.g);
  tunga.g.visible = false;
  // Porten: en rad resta stenar med tecken i. När den ryter välter de och sjunker ner i marken.
  const stenar = Array.from({ length: 13 }, (_, n) => {
    const x = (n - 6) * 2.2, h = 5.4 + slump(n, 4) * 1.5 - Math.abs(n - 6) * 0.05, g = sam.lagg(vy, [mossten(1.22, h, n * 3 + 1, [VULKAN.mork, VULKAN.mellan, VULKAN.ljus]), ...(n % 2 ? [] : [kantad(pa(ring(0.42, 0.07, '#ffb24a', P * 1.6, [6, 18]), 0, h * 0.55, 1.06, [-0.06, 0, n]), 0), kantad(pa(boll(0.13, '#ffb24a', 8), 0, h * 0.55, 1.1), 0)])], x, 0, D.port + (n % 2 ? 0.25 : -0.1));
    return { g, h, x, n };
  });
  // Skatthögen: guldstenar och jord, med det stora benet som sticker upp. Svansen ligger över den som ett lock.
  const guld: G[] = [kantad(farga(new THREE.SphereGeometry(1.75, 22, 9, 0, P * 2, 0, P / 2).scale(1, 0.42, 1), (x, y, z) => (Math.sin(x * 5 + z * 3) + Math.sin(z * 7 - y * 9) > 0.7 ? '#b98a5c' : '#8d6448')))];
  for (let i = 0; i < 15; i++) { const a2 = i * 2.4, r = 0.7 + slump(i, 3) * 1.1; guld.push(kantad(pa(farga(new THREE.DodecahedronGeometry(0.2 + slump(i, 5) * 0.12), ['#ffd55e', '#ff9ab8', '#8fd8e8', '#fff0c0'][i % 4]), Math.cos(a2) * r, 0.75 - r * 0.32, Math.sin(a2) * r, [i, i * 2, 0]), 0.7)); }
  fast.stort.lagg(ihop(guld), D.hog.x, 0, D.hog.z);
  // Klor och ben från middagar ligger runt om, och två stora stenar som den lutar sig mot. De ligger utanför banan där hundarna springer.
  for (const [x, z, r, h] of [[-6.6, -832.4, 1.7, 2.2], [6.3, -832.6, 1.5, 1.8], [-8.6, -829, 0.9, 0.9]] as const) fast.stort.lagg(mossten(r, h, Math.round(x * 3), [VULKAN.mork, VULKAN.mellan, VULKAN.ljus]), x, 0, z);
  // Den följer med i jakten och står kvar vid jättens stam, så den ritas hela vägen.
  sam.bygg(vy, (-816 + d.jakt.d.ut) / 2, -816 - d.jakt.d.ut);
  // Ringarna som går ut i marken: en vall av sten och damm.
  const vall = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.07, 72, 1).rotateX(-P / 2), new THREE.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0.9, depthWrite: false })); m.visible = false; m.position.set(D.stamp[0], 0.07, D.stamp[1]); m.renderOrder = 3; vy.rot.add(m); return m; });
  const klumpar = new Samling(0.04), klump = Array.from({ length: 26 }, (_, n) => klumpar.lagg(vy, [mossten(0.26 + slump(n, 2) * 0.14, 0.4, n)], 0, -2, D.stamp[1]));
  klumpar.bygg(vy, -821, 30);
  const takt = new Taktring(0.95, 'skall'), skallknapp = knappover(vy, 'skall', 0, 0, 0, 0.76), dragknapp = knappover(vy, 'klibb', 0, 0, 0, 0.76), hogknapp = [knappover(vy, 'skall', D.hog.x - 0.8, 4.6, D.hog.z, 0.7), knappover(vy, 'klibb', D.hog.x + 0.8, 4.6, D.hog.z, 0.7)], drag = new Tassplats(vy, 'klibb', D.tagg[0] + 0.7, 0, D.tagg[1] + 2.2, 'flera', 1, 1.2, 3);
  vy.rot.add(takt.g);
  const spets = new THREE.Vector3(D.tagg[0], 1, D.tagg[1]);
  vy.grepp.set('tagg', () => ({ p: [spets.x, spets.y, spets.z], r: 0.2, ut: 0.35 }));
  const huvud = { sida: 0, upp: 0, fram: 0, gap: 0, blund: 0.2, vrid: 0 }, sedan = { stamp: 9, drag: 9, los: 9, fot: 9 };
  let hopp = 0, ut = 0, ligg = 0, snart = 0;
  /** Vilken ring varje klump far med, och hur stor den är. En klump byter aldrig ring medan den syns. */
  const med = klump.map(() => ({ r: null as (typeof R.ringar)[number] | null, s: 0 }));
  const v = new THREE.Vector3();
  /** Tungan på väg till en av hundarna. `f` är hur långt den har kommit i sitt drag, 0–1. */
  function slicka(slick: number, i: 0 | 1, f: number) {
    tunga.g.visible = slick > 0.02;
    if (slick <= 0.02) return;
    q.g.updateMatrixWorld(true);
    const h = H[i], fran = q.kake.localToWorld(v.set(0, 0.45, 1.7)).clone(), ut = Math.sign(h.z - q.g.position.z);
    const till = new THREE.Vector3().copy(fran).lerp(v.set(h.x, h.y + 0.5 + klam(Math.sin(f * P)) * 0.8, h.z), slick * Math.min(1, 6.5 / fran.distanceTo(v)));
    bage(tunga, fran.toArray(), [0, 0.1, 1.1 * slick * ut], till.toArray(), [0, 0.9, -0.7 * ut], (u) => 0.34 * (1 - u * 0.35) * Math.min(1, slick * 2));
  }
  function grinden(t: number, vral: number) {
    stenar.forEach(({ g, h, x, n }) => {
      // De skakar först av rytandet, och sedan faller de bakåt från mitten och ut.
      const e = R.port >= 1 && R.lage === 'glad' && R.tid > 2 ? 1 : klam(R.port * 1.55 - Math.abs(n - 6) * 0.09), sk = vral * (1 - e) * Math.sin(t * 34 + n * 2) * 0.05;
      g.rotation.set(-e * e * 0.9, 0, sk);
      g.position.set(x, -e * e * (h + 1.6), D.port + (n % 2 ? 0.25 : -0.1) - e * 0.8);
      g.visible = e < 0.99;
    });
  }
  return {
    rita(_bild, t, dt) {
      // Den ställer sig rätt medan den ännu är gömd i diset. Svansen är en egen form, och utan det här ritades den genom hela kapitlet.
      const syns = (svans.g.visible = nara(vy, -809, d.jakt.d.ut, 64, 44));
      if (!syns) return;
      if (d.jakt.lage !== 'vantar') {
        jakten?.rex(q, t, dt);
        tagg.visible = false;
        slicka(d.jakt.lage === 'framme' ? mjuk(d.jakt.tid, 0.7, 1) * (1 - mjuk(d.jakt.tid, 1.7, 2)) : 0, d.jakt.tid < 1.3 ? 0 : 1, (d.jakt.tid - (d.jakt.tid < 1.3 ? 0.8 : 1.3)) / 0.4);
        return grinden(t, 0);
      }
      for (const k of Object.keys(sedan) as (keyof typeof sedan)[]) sedan[k] += dt;
      const arg = R.lage === 'arg', fri = R.lage === 'fri', glad = R.lage === 'glad', T = R.tid, narm = H[0].z > H[1].z ? H[1] : H[0];
      // Den lyfter foten innan den stampar, och sätter ner den så att hela kroppen skumpar.
      // Den far ner på fyra bilder, så att den är nere precis när det smäller.
      const lyfts = arg && R.lyft <= 0 && R.yr <= 0 && R.vila > 0.06 && H.some((h) => h.z < D.tagg[1] + 11) ? mjuk(0.62 - R.vila, 0, 0.42) : 0;
      snart = klam(lyfts, snart - dt / 0.066, snart + dt / 0.2);
      const slag = Math.max(0, darr(sedan.stamp, 16, 6));
      hopp = R.yr > 0 ? Math.abs(Math.sin((R.yr / N.yr) * P * 3)) : 0;
      const skaka = R.fot * Math.sin(t * 23) * 0.03 * (H[stor].fast === 'tagg' ? 2.2 : 1);
      // När de går vidare lägger den sig ner med hakan mellan fötterna, så att den inte skymmer dem.
      ligg = mot(ligg, +(glad && H.some((h) => h.z < pz - 3.2)), 2.4, dt);
      const sitt = -1 - ligg * 0.6, kx = skaka + Math.sin(t * 0.7) * 0.04;
      q.kropp.position.set(kx, blanda(2.15, 1.15, ligg) + hopp * 0.75 - slag * 0.22 + Math.sin(t * 1.6) * 0.03, sitt);
      const luta = R.fot * 0.16 - snart * 0.1 + (fri ? -0.2 * mjuk(T, 3, 3.3) * (1 - mjuk(T, 4.4, 5)) + 0.32 * mjuk(T, 1.7, 2.1) * (1 - mjuk(T, 2.7, 3.1)) : 0);
      q.kropp.rotation.set(luta - 0.06 + ligg * 1.0, 0, (R.fot - snart) * 0.07 + (glad ? Math.sin(t * 1.2) * 0.03 : 0));
      // Vänsterfoten har taggen: tårna pekar upp och sulan är vänd mot oss när den lyfts.
      const fy = 0.05 + R.fot * 1.25 + hopp * 0.7, [tx, tz] = [D.tagg[0] - px, D.tagg[1] - pz], pain = (1 - R.fot) * Math.sin(t * 5) * 0.03 * +arg;
      stallben(q.ben[0], q.kropp, tx, fy + pain, tz - 0.6 - R.fot * 0.4, -0.25 - R.fot * 1.15 * +(arg || fri), 0.9);
      stallben(q.ben[1], q.kropp, D.stamp[0] - px, snart * 1.7 + (R.yr > 0 ? hopp * 0.75 : 0), D.stamp[1] - pz - 0.6, -0.2 - snart * 0.5, 0.9);
      // Taggen sitter i sulan. Varje drag drar ut den en bit, och sist flyger den i väg.
      ut = mot(ut, R.drag * 0.2 + R.drar * 0.2, 14, dt);
      const f0 = q.ben[0].fot;
      f0.updateWorldMatrix(true, false);
      if (R.drag < 3) {
        tagg.visible = true;
        v.set(0, 0.12, 0.72 + ut).applyMatrix4(f0.matrixWorld);
        // Sulans riktning: rakt ner i foten, som blir ut mot oss när tårna pekar upp.
        const lut = 1 - R.fot;
        tagg.position.set(D.tagg[0], blanda(0.42, 1.42 + hopp * 0.7, R.fot), D.tagg[1] + 0.15 + ut * 1.4 + lut * 0.25);
        tagg.rotation.set(-0.12 - lut * 0.35 + skaka, Math.sin(t * 9) * 0.02 * R.fot, 0);
        spets.set(tagg.position.x, tagg.position.y + 0.12, tagg.position.z + 1.05);
      } else if (sedan.los < 3) {
        const e = sedan.los;
        tagg.position.set(D.tagg[0] + e * 2.4, Math.max(0.25, 1 + e * 7 - e * e * 7.4), D.tagg[1] + 1 + e * 4.2);
        tagg.rotation.set(-e * 9 * +(e < 1.05), e * 5 * +(e < 1.05), 0.4);
      }
      // Huvudet: argt och nerböjt över tån, häpet, slickande, rytande och till sist sömnigt och nöjt.
      const mot_ = klam(Math.atan2(narm.x - px, narm.z - pz), -0.7, 0.7), slick = fri ? mjuk(T, 1.75, 2.1) * (1 - mjuk(T, 2.75, 3.05)) : 0, vral = fri ? mjuk(T, 3.1, 3.4) * (1 - mjuk(T, 4.7, 5.3)) : 0, hapen = fri ? mjuk(T, 0.7, 1) * (1 - mjuk(T, 1.6, 1.8)) : 0, blas = R.yr > 0 || (arg && R.fot > 0.5);
      const mal = { sida: slick ? (T < 2.4 ? -0.34 : 0.34) : blas ? -0.42 : mot_ * 0.6, upp: slick * 0.62 + (blas ? 0.42 : 0.1) - hapen * 0.25 - vral * 0.62 - snart * 0.2, gap: hapen * 0.75 + vral * 0.85 + slick * 0.35 + (blas ? 0.12 + 0.1 * Math.sin(t * 15) : arg ? 0.06 + slag * 0.4 : 0.05), blund: glad ? 0.34 + ligg * 0.6 : hapen ? -0.1 : vral ? 0.8 : arg ? (R.fot > 0.5 ? 0.12 : 0.5) : 0.2 };
      for (const k of ['sida', 'upp', 'gap', 'blund'] as const) huvud[k] = mot(huvud[k], mal[k], k === 'gap' ? 14 : 8, dt);
      q.huvud.rotation.set(huvud.upp + slag * 0.12 - ligg * 0.95, huvud.sida, Math.sin(t * 0.9) * 0.04 + (glad ? Math.sin(t * 1.4) * 0.05 : 0) + (vral ? Math.sin(t * 30) * 0.02 : 0));
      q.kake.rotation.x = Math.max(0, huvud.gap) * 0.62;
      blunda(q, Math.max(huvud.blund, blink(t, 0.4, 0)));
      q.armar!.forEach((l, k) => l.rotation.set(Math.sin(t * (arg ? 7 : 2.4) + k * 2) * 0.25 - (hapen + vral) * 0.7 + (R.yr > 0 ? Math.sin(t * 26 + k * 3) * 0.6 : 0), 0, 0));
      // Tungan slickar dem båda så att pälsen står upp.
      slicka(slick, T < 2.4 ? 0 : 1, (T < 2.4 ? T - 2 : T - 2.4) / 0.4);
      // Svansen ligger som ett lock över skatten. När de har bett om det lyfter den.
      const upp = 1 - R.tass, sx = D.hog.x - px, sz = D.hog.z - pz;
      bage(svans, [0, 1.35 - ligg * 0.35 + hopp * 0.6, -2.7 - ligg * 0.3], [2.2, -0.5, -2.4], [sx - 0.5 - upp * 0.4 + Math.sin(t * 1.4) * 0.16 * (glad ? 1.6 : 1), 1.75 + upp * 2.5 + slag * 0.3, sz + 0.5], [-3.4, 0.5 + upp, -2.6], (u) => blanda(0.98, 0.3, mjuk(u)) - Math.max(0, u - 0.9) * 1.6);
      grinden(t, vral);
      // Ringarna i marken.
      vall.forEach((m, k) => { const r = R.ringar[k]; m.visible = !!r; if (r) m.scale.set(r.r, 1, r.r), ((m.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - mjuk(r.r, 8, 10.5))); });
      klump.forEach((g, n) => { const q2 = med[n], vill = R.ringar[n % 2 ? 0 : R.ringar.length - 1] ?? null; if (q2.r === vill) q2.s = Math.min(1, q2.s + dt / 0.12); else if ((q2.s -= dt / 0.1) <= 0) (q2.s = 0), (q2.r = vill); const r = q2.r, a2 = (n / 26) * P * 2; g.visible = !!r && q2.s > 0.02; g.scale.setScalar(Math.max(0.01, q2.s)); if (r) g.position.set(r.x + Math.cos(a2) * r.r, 0.05 + Math.max(0, Math.sin(n * 3 + r.r * 2)) * 0.3 * (1 - mjuk(r.r, 7, 10.5)) - mjuk(r.r, 9, 10.5) * 0.5, r.z + Math.sin(a2) * r.r), g.rotation.set(r.r, n, r.r * 1.3); });
      const iRatt = R.lyft <= 0 && R.stampat && R.fot === 0;
      skallknapp.g.position.set(D.tagg[0] - 0.5, 2.9, D.tagg[1] + 0.6);
      skallknapp.rita(t, dt, arg && R.yr <= 0 && (iRatt || (R.sista && H[stor].fast === 'tagg')) && H[liten].z < -813, Math.hypot(H[liten].x - D.tagg[0], H[liten].z - D.tagg[1]) < 4.4 && (iRatt || R.ifran < 0.3));
      dragknapp.g.position.set(spets.x + 0.9, spets.y + 1.5, spets.z);
      dragknapp.rita(t, dt, arg && R.fot > 0.6 && H[stor].fast !== 'tagg', Math.hypot(H[stor].x - D.tagg[0], H[stor].z - D.tagg[1]) < 3);
      drag.rita(t, dt, arg && H[stor].z < -813, H[stor].fast === 'tagg', H[stor].fast === 'tagg', R.drag + Math.min(0.99, R.drar));
      takt.g.position.set(D.tagg[0], 2.6, D.tagg[1] + 1.1);
      motkameran(takt.g);
      takt.rita(dt, arg && R.sista && R.lyft > 0 && H[stor].fast === 'tagg', 1 - ((R.uppe / (N.takt * 2)) % 1 === 0 ? 0 : 1 - ((R.uppe / (N.takt * 2)) % 1)), sedan.fot);
      hogknapp.forEach((k, i) => k.rita(t, dt, glad && T > 1 && R.tass > 0.9 && !vy.v.ben.has(D.hog.ben) && Math.hypot(H[i ? stor : liten].x - D.hog.x, H[i ? stor : liten].z - D.hog.z) < 8, Math.hypot(H[i ? stor : liten].x - D.hog.x, H[i ? stor : liten].z - D.hog.z) < 6.5));
    },
    handelse(_v, h) {
      if (h.typ === 'dino:stamp') (sedan.stamp = 0), vy.puff(h.x, 0.2, h.z, '#d9bfa4', 18, 6);
      if (h.typ === 'dino:drag') (sedan.drag = 0), vy.puff(h.x, 1.2, h.z + 1, '#fff3d6', 9, 4);
      if (h.typ === 'dino:tagglos') (sedan.los = 0), vy.puff(h.x, 1.2, h.z + 1, '#fff3d6', 20, 7);
      if (h.typ === 'dino:takt') sedan.fot = 0;
      if (h.typ === 'dino:fotner') vy.puff(h.x, 0.2, h.z, '#d9bfa4', 10, 4);
      if (h.typ === 'dino:porten') for (let i = -5; i <= 5; i++) vy.puff(i * 2.4, 1.4, D.port + 1, i % 2 ? '#a08c96' : '#d8c3b4', 8, 6);
    },
  };
}
