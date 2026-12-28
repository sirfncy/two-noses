import * as THREE from 'three';
import { INST } from '../../installningar';
import { BENET } from '../../regler/djungel/rexen';
import { boll, cyl, farga, ihop, kantad, pa, ring, ror, slump } from '../former';
import { Samling } from '../kontor/samling';
import { Repen } from '../slang';
import { Taktring } from '../oken/taktring';
import { blanda, darr, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { argt, bage, blink, blunda, rexen as rexform, stallben } from './dinos';
import { VULKAN } from './farg';
import { jakten, type Sittande } from './jaktvy';
import { motkameran } from './langhalsvy';
import { HALVT, Tuggben } from './tuggbenet';
import { mossten, P, runtSten, type G } from './vaxter';

const N = INST.dino.rex;
/** Benet är så mycket större när det ligger under foten, så att det sticker ut på båda sidor. */
const STORT = 1.2;
/** Repet: färgerna, så högt det sitter runt stenarna i porten, och stenen med knuten. */
const REP = (x: number, y: number, z: number) => (Math.sin(x * 9 + y * 11 + z * 9) > 0.2 ? '#cfae6e' : '#ecd9a6'), HOGT = 3.9, KNUT = 3;
/** Platsen för knuten, på framsidan av stenen. */
const knut = (h: number, n: number) => runtSten(1.22, h, n * 3 + 1, HOGT, 0.12).reduce((a, b) => (b[2] > a[2] ? b : a));
/** Tyrannosaurien som vaktar sitt tuggben framför porten, ringarna i marken, porten av stenar, repet från benet som håller den, och skatthögen under svansen. */
export function rex(s: Scen): Del {
  const { vy, d, liten, stor, fast } = s, { rex: R } = d, D = R.d, H = vy.v.hundar, [px, pz] = D.plats;
  const sam = new Samling(0.06), q = rexform(sam), ben = new Tuggben(sam), VRID = Math.atan2(BENET[0], BENET[1]), [ux, uz] = [Math.sin(VRID), Math.cos(VRID)];
  q.g.position.set(px, 0, pz);
  vy.rot.add(q.g, ben.g);
  const svans = q.svans!;
  // Porten: en rad resta stenar med tecken i. De lutar sig bakåt i repet från tuggbenet, och när det släpper välter de och sjunker ner i marken.
  const stenar = Array.from({ length: 13 }, (_, n) => {
    const x = (n - 6) * 2.2, h = 5.4 + slump(n, 4) * 1.5 - Math.abs(n - 6) * 0.05, g = sam.lagg(vy, [mossten(1.22, h, n * 3 + 1, [VULKAN.mork, VULKAN.mellan, VULKAN.ljus]), ...(n % 2 ? [] : [kantad(pa(ring(0.42, 0.07, '#ffb24a', P * 1.6, [6, 18]), 0, Math.min(h * 0.55, 3.2), 1.06, [-0.06, 0, n]), 0), kantad(pa(boll(0.13, '#ffb24a', 8), 0, Math.min(h * 0.55, 3.2), 1.1), 0)]), kantad(ror(runtSten(1.22, h, n * 3 + 1, HOGT), 0.1, REP, 26, 6), 0.7), ...(n === KNUT ? [kantad(pa(boll(0.26, '#dcc083', 10), ...knut(h, n)), 0.7)] : [])], x, 0, D.port + (n % 2 ? 0.25 : -0.1));
    return { g, h, x, n };
  });
  // Stolpen som repet går över, en klyka av trä, och öglan runt benet.
  const [sx0, sz0] = D.stolpe, klyka = 2.45;
  sam.lagg(vy, [kantad(ror([[0, -0.1, 0], [0.05, 1.1, 0.03], [0, klyka - 0.25, 0]], 0.27, '#8a5a3a', 8, 9)), ...[-1, 1].map((k) => kantad(ror([[0, klyka - 0.45, 0], [k * 0.26, klyka - 0.1, 0], [k * 0.36, klyka + 0.38, 0]], 0.15, '#96663f', 6, 7), 0.8)), kantad(pa(cyl(0.29, 0.29, 0.3, '#d9bd84', 12), 0.03, 1.5, 0.02), 0.7)], sx0, 0, sz0);
  const ogla = sam.sak([kantad(ror(Array.from({ length: 13 }, (_, i) => { const v = (i / 12) * P * 2; return [Math.cos(v) * 0.36, Math.sin(v) * 0.36, 0] as [number, number, number]; }), 0.1, REP, 22, 7), 0.7), kantad(pa(boll(0.19, '#dcc083', 9), -0.3, 0.24, 0), 0.7)]);
  vy.rot.add(ogla);
  const rep = new Repen(90, 0.1), lost = new THREE.Vector3(), uppe = new THREE.Vector3(sx0, klyka, sz0), vid = new THREE.Vector3(), hem = new THREE.Vector3(D.tugg[0] - ux * 0.84, 0.42, D.tugg[1] - uz * 0.84), mellan = new THREE.Vector3();
  vy.rot.add(rep.g);
  // Skatthögen: guldstenar och jord, med det stora benet som sticker upp. Svansen ligger över den som ett lock.
  const guld: G[] = [kantad(farga(new THREE.SphereGeometry(1.75, 22, 9, 0, P * 2, 0, P / 2).scale(1, 0.42, 1), (x, y, z) => (Math.sin(x * 5 + z * 3) + Math.sin(z * 7 - y * 9) > 0.7 ? '#b98a5c' : '#8d6448')))];
  for (let i = 0; i < 15; i++) { const a2 = i * 2.4, r = 0.7 + slump(i, 3) * 1.1; guld.push(kantad(pa(farga(new THREE.DodecahedronGeometry(0.2 + slump(i, 5) * 0.12), ['#ffd55e', '#ff9ab8', '#8fd8e8', '#fff0c0'][i % 4]), Math.cos(a2) * r, 0.75 - r * 0.32, Math.sin(a2) * r, [i, i * 2, 0]), 0.7)); }
  fast.stort.lagg(ihop(guld), D.hog.x, 0, D.hog.z);
  // Klor och ben från middagar ligger runt om, och två stora stenar som den lutar sig mot. De ligger utanför banan där hundarna springer.
  for (const [x, z, r, h] of [[-10.2, -832.6, 1.7, 2.2], [6.3, -832.6, 1.5, 1.8], [-9.6, -829, 0.9, 0.9]] as const) fast.stort.lagg(mossten(r, h, Math.round(x * 3), [VULKAN.mork, VULKAN.mellan, VULKAN.ljus]), x, 0, z);
  // Den följer med i jakten och står kvar vid jättens stam, så den ritas hela vägen.
  sam.bygg(vy, (-816 + d.jakt.d.ut) / 2, -816 - d.jakt.d.ut);
  // Ringarna som går ut i marken: en vall av sten och damm.
  const vall = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.07, 72, 1).rotateX(-P / 2), new THREE.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0.9, depthWrite: false })); m.visible = false; m.position.set(D.stamp[0], 0.07, D.stamp[1]); m.renderOrder = 3; vy.rot.add(m); return m; });
  const klumpar = new Samling(0.04), klump = Array.from({ length: 26 }, (_, n) => klumpar.lagg(vy, [mossten(0.26 + slump(n, 2) * 0.14, 0.4, n)], 0, -2, D.stamp[1]));
  klumpar.bygg(vy, -821, 30);
  const takt = new Taktring(0.95, 'skall'), skallknapp = knappover(vy, 'skall', 0, 0, 0, 0.76), dragknapp = knappover(vy, 'klibb', 0, 0, 0, 0.76), hogknapp = [knappover(vy, 'skall', D.hog.x - 0.8, 4.6, D.hog.z, 0.7), knappover(vy, 'klibb', D.hog.x + 0.8, 4.6, D.hog.z, 0.7)], drag = new Tassplats(vy, 'klibb', D.tugg[0] + BENET[0] * 1.5, 0, D.tugg[1] + BENET[1] * 1.5, 'flera', 1, 1.2, 3);
  vy.rot.add(takt.g);
  const spets = new THREE.Vector3(D.tugg[0], 1, D.tugg[1]);
  vy.grepp.set('tugg', () => ({ p: [spets.x, spets.y, spets.z], r: 0.2, ut: 0.35 }));
  const huvud = { sida: 0, upp: 0, fram: 0, gap: 0, blund: 0.2, vrid: 0 }, sedan = { stamp: 9, drag: 9, los: 9, fot: 9 };
  /** Så satt den när jakten började. Därifrån reser den sig mjukt i `jaktvy.ts`. */
  const satt: Sittande = { kropp: new THREE.Vector3(0, 2.15, -1), luta: 0, fot: [[0, 0, 0], [0, 0, 0]], svans: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]] };
  let hopp = 0, ut = 0, snart = 0, fang = 0, ilska = 0.62, slapp = 0, rycks = 0;
  /** Vilken ring varje klump far med, och hur stor den är. En klump byter aldrig ring medan den syns. */
  const med = klump.map(() => ({ r: null as (typeof R.ringar)[number] | null, s: 0 }));
  function grinden(t: number, vral: number) {
    stenar.forEach(({ g, h, x, n }) => {
      // De skakar först av rytandet, och sedan faller de bakåt från mitten och ut.
      const e = klam(R.port * 1.55 - Math.abs(n - KNUT) * 0.06), fall = klam(e * 1.5), ner = mjuk(e, 0.62, 1), sk = (rycks * (1 - e) + vral * 0.3) * Math.sin(t * 21 + n * 2) * 0.03;
      g.rotation.set(-(0.03 + slapp * 0.045) * (1 - fall) - fall * fall * 1.42, 0, sk);
      g.position.set(x, -ner * 3.2, D.port + (n % 2 ? 0.25 : -0.1));
      g.visible = e < 0.99;
      if (n === KNUT) g.updateMatrix(), vid.set(...knut(h, n)), mellan.set(0.25 + Math.sin(R.tid * 9) * 0.3 * (1 - klam((R.tid - 0.7) / 0.8)), HOGT - 2.9, vid.z + 0.4).applyMatrix4(g.matrix), vid.applyMatrix4(g.matrix);
    });
    // Repet: från öglan runt benet, över klykan och till knuten. När benet är loss far änden tillbaka över klykan och blir hängande från stenen.
    const fast_ = R.lage === 'vaktar', T = fast_ ? 0 : R.lage === 'bestulen' ? R.tid : 9, far = klam(T / 0.22), sving = mjuk(T, 0.22, 0.7);
    rep.g.visible = ogla.visible = d.jakt.lage === 'vantar' && R.port < 0.9 && R.lage !== 'rasande';
    if (!rep.g.visible) return;
    rep.borja();
    if (far < 1) {
      lost.lerpVectors(hem, uppe, far).y += Math.sin(far * P) * 0.9;
      const spant = 0.06 + 0.05 * rycks * Math.sin(t * 31);
      rep.lagg(lost, uppe, spant + far * 0.3), rep.lagg(uppe, vid, spant * 2 + far * 0.5);
    } else {
      lost.lerpVectors(uppe, mellan, sving).y += Math.sin(sving * P) * 1.4;
      rep.lagg(lost, vid, blanda(0.8, 0.1, sving));
    }
    rep.klar();
    ogla.position.copy(lost);
    ogla.rotation.set(far ? T * 7 * (1 - sving) : 0, VRID, 0);
  }
  return {
    rita(bild, t, dt) {
      // Den ställer sig rätt medan den ännu är gömd i diset. Svansen är en egen form, och utan det här ritades den genom hela kapitlet.
      const syns = (svans.g.visible = nara(vy, -809, d.jakt.d.ut, 64, 44));
      if (!syns) return;
      if (d.jakt.lage !== 'vantar') {
        jakten?.rex(q, ben, bild, t, dt, satt);
        return grinden(t, 0);
      }
      for (const k of Object.keys(sedan) as (keyof typeof sedan)[]) sedan[k] += dt;
      // Stenarna lutar mer för varje drag, och skakar när det rycker i repet.
      slapp = mot(slapp, R.drag + R.drar * 0.6, 9, dt);
      rycks = mot(rycks, H[stor].fast === 'tugg' ? 1 : klam(1.6 - sedan.drag * 1.6), 12, dt);
      const vakt = R.lage === 'vaktar', stulet = R.lage === 'bestulen', rasar = R.lage === 'rasande', T = R.tid, narm = H[0].z > H[1].z ? H[1] : H[0];
      // Den lyfter foten innan den stampar, och sätter ner den så att hela kroppen skumpar.
      // Den far ner på fyra bilder, så att den är nere precis när det smäller.
      const lyfts = vakt && R.lyft <= 0 && R.yr <= 0 && R.vila > 0.06 && H.some((h) => h.z < D.tugg[1] + 11) ? mjuk(0.62 - R.vila, 0, 0.42) : 0;
      snart = klam(lyfts, snart - dt / 0.066, snart + dt / 0.2);
      const slag = Math.max(0, darr(sedan.stamp, 16, 6));
      hopp = R.yr > 0 ? Math.abs(Math.sin((R.yr / N.yr) * P * 3)) : 0;
      // Benet är borta: den tittar under foten, häpnar och får syn på det i den storas mun. Rytandet hör till jakten.
      const under = stulet ? mjuk(T, 0.12, 0.38) * (1 - mjuk(T, 0.62, 0.8)) : 0, hapen = stulet ? mjuk(T, 0.7, 0.86) : rasar ? 1 - mjuk(T, 0.3, 0.6) : 0, morr = rasar ? mjuk(T, 0.3, 0.6) : 0, vral = 0;
      const skaka = R.fot * Math.sin(t * 23) * 0.03 * (H[stor].fast === 'tugg' ? 2.2 : 1);
      const kx = skaka + Math.sin(t * 0.7) * 0.04;
      q.kropp.position.set(kx, 2.15 + hopp * 0.75 - slag * 0.22 + Math.sin(t * 1.6) * 0.03 + under * -0.25, -1);
      const luta = R.fot * 0.16 - snart * 0.1 + under * 0.34 + morr * 0.3 - vral * 0.16;
      q.kropp.rotation.set(luta - 0.06, 0, (R.fot - snart) * 0.07);
      // Vänsterfoten står på benet: när den lyfts pekar tårna upp, och då går det att dra.
      const fy = 0.34 * +(R.drag < 3) + R.fot * 1.1 + hopp * 0.7, [tx, tz] = [D.tugg[0] - px, D.tugg[1] - pz];
      satt.kropp.copy(q.kropp.position), (satt.luta = q.kropp.rotation.x), (satt.fot = [[tx, fy, tz - 0.6 - R.fot * 0.4], [D.stamp[0] - px, 0, D.stamp[1] - pz - 0.6]]);
      stallben(q.ben[0], q.kropp, tx, fy, tz - 0.6 - R.fot * 0.4, -0.2 - R.fot * 0.8, 0.9);
      stallben(q.ben[1], q.kropp, D.stamp[0] - px, snart * 1.7 + (R.yr > 0 ? hopp * 0.75 : 0), D.stamp[1] - pz - 0.6, -0.2 - snart * 0.5, 0.9);
      // Benet ligger snett under foten. Varje drag drar ut det en bit, och sist är det den storas.
      ut = mot(ut, R.drag * 0.26 + R.drar * 0.26, 14, dt);
      const drar = H[stor].fast === 'tugg', mun = vy.munnar[stor];
      fang = mot(fang, +(drar || R.drag > 2), 16, dt);
      if (R.drag < 3) {
        // Den som drar har änden i munnen, och benet följer med huvudet när det rycker.
        const m = ut, L = HALVT * STORT, x = D.tugg[0] + ux * m, z = D.tugg[1] + uz * m, y = 0.32 + R.fot * 0.02;
        ben.ligger(blanda(x, mun.x - ux * L * 0.9, fang), blanda(y, mun.y - 0.12, fang), blanda(z, mun.z - uz * L * 0.9, fang), VRID + fang * Math.sin(t * 17) * 0.05 * R.fot, 0.16 * fang, STORT);
        spets.set(D.tugg[0] + ux * (m + L), 0.6, D.tugg[1] + uz * (m + L));
      } else {
        ben.iMun(mun, H[stor].vinkel, mjuk(sedan.los < 9 ? sedan.los : 9, 0, 0.35), 0.62, Math.sin(t * 5) * 0.05, STORT);
        bild.hundar[stor].hallning = { ...bild.hundar[stor].hallning, mun: 0.22 };
      }
      // Huvudet: misstänksamt över benet, häpet på den tomma platsen, morrande mot den som har benet, och till sist rasande.
      const mot_ = klam(Math.atan2(narm.x - px, narm.z - pz), -0.7, 0.7), blas = R.yr > 0 || (vakt && R.fot > 0.5), tjuven = klam(Math.atan2(H[stor].x - px, H[stor].z - pz), -0.8, 0.8);
      const mal = { sida: under ? -0.5 : blas ? -0.42 : vakt ? mot_ * 0.6 : tjuven * 0.8, upp: under * 0.75 + morr * 0.12 + (blas ? 0.42 : vakt ? 0.12 : 0.05) - hapen * 0.25 - vral * 0.5 - snart * 0.2, gap: hapen * 0.8 + vral * 1.05 + (blas ? 0.14 + 0.1 * Math.sin(t * 15) : vakt ? 0.1 + slag * 0.4 : 0.14 + 0.05 * Math.sin(t * 13) * +(morr > 0 || rasar)), blund: hapen ? -0.1 : vral ? 0.5 : vakt ? (R.fot > 0.5 ? 0.1 : 0.3) : 0.12 };
      for (const k of ['sida', 'upp', 'gap', 'blund'] as const) huvud[k] = mot(huvud[k], mal[k], k === 'gap' ? 14 : 8, dt);
      q.huvud.rotation.set(huvud.upp + slag * 0.12, huvud.sida, Math.sin(t * 0.9) * 0.04 + (vral ? Math.sin(t * 30) * 0.02 : 0));
      ilska = mot(ilska, hapen ? -0.5 : vakt ? (blas ? 0.2 : 0.62) : 1, 7, dt);
      argt(q.bryn, ilska);
      q.kake.rotation.x = Math.max(0, huvud.gap) * 0.62;
      blunda(q, Math.max(huvud.blund, blink(t, 0.4, 0)));
      q.armar!.forEach((l, k) => l.rotation.set(Math.sin(t * (vakt ? 3 : 8) + k * 2) * 0.25 - (hapen + vral) * 0.7 + (R.yr > 0 ? Math.sin(t * 26 + k * 3) * 0.6 : 0), 0, 0));
      // Svansen ligger som ett lock över skatten. När de har bett om det lyfter den.
      const upp = 1 - R.tass, sx = D.hog.x - px, sz = D.hog.z - pz;
      satt.svans = [[0, 1.35 + hopp * 0.6, -2.7], [2.2, -0.5, -2.4], [sx - 0.5 - upp * 0.4 + Math.sin(t * 1.4) * 0.16, 1.75 + upp * 2.5 + slag * 0.3, sz + 0.5], [-3.4, 0.5 + upp, -2.6]];
      bage(svans, ...satt.svans, (u) => blanda(0.98, 0.3, mjuk(u)) - Math.max(0, u - 0.9) * 1.6);
      grinden(t, vral);
      // Ringarna i marken.
      vall.forEach((m, k) => { const r = R.ringar[k]; m.visible = !!r; if (r) m.scale.set(r.r, 1, r.r), ((m.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - mjuk(r.r, 8, 10.5))); });
      klump.forEach((g, n) => { const q2 = med[n], vill = R.ringar[n % 2 ? 0 : R.ringar.length - 1] ?? null; if (q2.r === vill) q2.s = Math.min(1, q2.s + dt / 0.12); else if ((q2.s -= dt / 0.1) <= 0) (q2.s = 0), (q2.r = vill); const r = q2.r, a2 = (n / 26) * P * 2; g.visible = !!r && q2.s > 0.02; g.scale.setScalar(Math.max(0.01, q2.s)); if (r) g.position.set(r.x + Math.cos(a2) * r.r, 0.05 + Math.max(0, Math.sin(n * 3 + r.r * 2)) * 0.3 * (1 - mjuk(r.r, 7, 10.5)) - mjuk(r.r, 9, 10.5) * 0.5, r.z + Math.sin(a2) * r.r), g.rotation.set(r.r, n, r.r * 1.3); });
      const iRatt = R.lyft <= 0 && R.stampat && R.fot === 0;
      skallknapp.g.position.set(D.tugg[0] - 0.5, 2.9, D.tugg[1] + 0.6);
      skallknapp.rita(t, dt, vakt && R.yr <= 0 && (iRatt || (R.sista && H[stor].fast === 'tugg')) && H[liten].z < -813, Math.hypot(H[liten].x - D.tugg[0], H[liten].z - D.tugg[1]) < 4.4 && (iRatt || R.ifran < 0.3));
      dragknapp.g.position.set(spets.x + 0.9, spets.y + 1.5, spets.z);
      dragknapp.rita(t, dt, vakt && R.fot > 0.6 && H[stor].fast !== 'tugg', Math.hypot(H[stor].x - D.tugg[0], H[stor].z - D.tugg[1]) < 3);
      drag.rita(t, dt, vakt && H[stor].z < -813, H[stor].fast === 'tugg', H[stor].fast === 'tugg', R.drag + Math.min(0.99, R.drar));
      takt.g.position.set(D.tugg[0], 2.6, D.tugg[1] + 1.1);
      motkameran(takt.g);
      takt.rita(dt, vakt && R.sista && R.lyft > 0 && H[stor].fast === 'tugg', 1 - ((R.uppe / (N.takt * 2)) % 1 === 0 ? 0 : 1 - ((R.uppe / (N.takt * 2)) % 1)), sedan.fot);
      hogknapp.forEach((k, i) => k.rita(t, dt, vakt && R.tass > 0.9 && !vy.v.ben.has(D.hog.ben) && Math.hypot(H[i ? stor : liten].x - D.hog.x, H[i ? stor : liten].z - D.hog.z) < 8, Math.hypot(H[i ? stor : liten].x - D.hog.x, H[i ? stor : liten].z - D.hog.z) < 6.5));
    },
    handelse(_v, h) {
      if (h.typ === 'dino:stamp') (sedan.stamp = 0), vy.puff(h.x, 0.2, h.z, '#d9bfa4', 18, 6);
      if (h.typ === 'dino:drag') (sedan.drag = 0), vy.puff(h.x, 1.2, h.z + 1, '#fff3d6', 9, 4);
      if (h.typ === 'dino:tuggloss') (sedan.los = 0), vy.puff(h.x, 1.2, h.z + 1, '#fff3d6', 20, 7);
      if (h.typ === 'dino:takt') sedan.fot = 0;
      if (h.typ === 'dino:fotner') vy.puff(h.x, 0.2, h.z, '#d9bfa4', 10, 4);
      if (h.typ === 'dino:porten') for (let i = -5; i <= 5; i++) vy.puff(i * 2.4, 1.4, D.port + 1, i % 2 ? '#a08c96' : '#d8c3b4', 8, 6);
    },
  };
}
