import * as THREE from 'three';
import { INST } from '../../installningar';
import { REXSPAR } from '../../regler/djungel/jakten';
import { brus } from '../../karaktarer/pals';
import { boll, cyl, ihop, kantad, pa, ring, ror, slump } from '../former';
import { Samling } from '../kontor/samling';
import { VEMFARG } from '../ringar';
import { Slang } from '../slang';
import { blanda, darr, klam, knappover, mjuk, mot, nara, raknar, Tassplats, type Del, type Scen } from './del';
import { bage, blink, blunda, stallben, type Dino } from './dinos';
import { rexsteg } from './djungelljud';
import { F, GRON } from './farg';
import { Flygare } from './flygarna';
import { lov, P, type G } from './vaxter';

const N = INST.dino.jakt, ROT = -12.6, MITT = 0.9;
/** Hur mycket marken skakar just nu, 0–1. Kameran läser den, och skakningen är alltid mjuk. */
export const skalv = { nu: 0 };

const bark = (fro: number, mossa = 0.66) => (x: number, y: number, z: number) => (brus(x * 0.5 + fro, y * 1.4, z * 1.4) > mossa && y > 0.12 ? '#8fb551' : brus(x * 0.8 + fro, y * 2.4, z * 2.4) > 0.55 ? F.barkmork : F.bark);
/** En stam längs x, från roten till mitten eller från mitten till kronan. Den går itu där, och brottet är ljust. */
function stam(r: number, langd: number, fro: number): [G[], G[]] {
  const m = MITT - ROT, f = bark(fro), brott = (x: number, k: number) => kantad(pa(cyl(r * 0.86, r * 0.6, 0.5, '#f0cd93', 9), x + k * 0.12, 0, 0, [0, 0, -k * P / 2]), 0);
  return [
    [kantad(ror([[-0.4, -0.1, 0], [m * 0.5, 0.1, 0.12], [m, 0, 0]], r, f, 12, 10)), ...[0, 1, 2, 3].map((i) => kantad(pa(cyl(r * 0.16, r * 0.5, r * 2.6, F.barkmork, 7), -0.5, Math.sin(i * 1.6 + 0.4) * r * 0.8, Math.cos(i * 1.6 + 0.4) * r * 0.8, [Math.cos(i * 1.6 + 0.4) * 1.1, 0, 1.2]), 0.8)), brott(m, 1)],
    [kantad(ror([[0, 0, 0], [(langd - m) * 0.6, 0.12, -0.1], [langd - m, 0.3, 0]], r * 0.94, f, 9, 10)), brott(0, -1), ...[[0.6, 0.5, 0, 4.6], [-2.4, 1.5, 1.6, 3.6], [-2.1, -0.6, -1.7, 3.4], [2.6, 1.2, -0.8, 3.3]].map(([x, y, z, q], i) => pa(lov(r * q, fro * 3 + i, 0.72, undefined, 3), langd - m + x * r * 1.5, y * r * 1.5, z * r * 1.5)), kantad(pa(cyl(r * 0.2, r * 0.3, r * 2.4, F.bark, 7), (langd - m) * 0.45, r * 1.3, 0, [0, 0, -0.5]), 0.8)],
  ];
}
/** Bandet på stammen säger vem som ska göra något där. */
const band = (r: number, vem: 'skall' | 'klibb', x: number, b = 0.62, y = vem === 'skall' ? 0.1 : 0.02): G[] => [kantad(pa(cyl(r + 0.08, r + 0.08, b, vem === 'skall' ? '#2f9fff' : VEMFARG[vem], 14), x, y, y * 1.15, [0, 0, P / 2]), 0.7)];

interface Tradbild { rot: THREE.Object3D; topp: THREE.Object3D; r: number; hog: number; kross: number; x: number; y: number; vrid: number }

export let jakten: { rex(q: Dino, t: number, dt: number): void } | null = null;
/** Jakten i bild: tyrannosaurien som springer, träden som faller, lianerna över klykorna och fåglarna. */
export function jakt(s: Scen): Del {
  const { vy, d, liten, stor, fast } = s, J = d.jakt, D = J.d, H = vy.v.hundar, sam = new Samling(0.055), n0 = D.trad.length;
  const trad: Tradbild[] = D.trad.map((q, k) => {
    const r = q.typ === 'jatten' ? 1.5 : q.typ === 'faglar' ? 0.42 : 0.5, langd = q.typ === 'jatten' ? 31 : 23, [a, b] = stam(r, langd, k * 3 + 1), [xl, xs] = D.spar;
    const rot = sam.sak([...a, ...(q.typ === 'lian' ? [] : band(r, 'skall', xl - ROT)), ...(q.typ === 'faglar' ? [] : band(r, 'klibb', q.typ === 'lian' ? xs + 0.2 - ROT : xs - ROT))]), topp = sam.sak(b);
    vy.rot.add(rot, topp);
    return { rot, topp, r, hog: q.typ === 'jatten' ? 1.55 : q.typ === 'stock' ? 0.46 : q.typ === 'lian' ? 1.05 : 1.15, kross: -1, x: 0, y: 0, vrid: 0 };
  });
  // Stockarna som stänger stigen tills båda är där. Tyrannosaurien ryter undan dem.
  const stockar = [[-0.5, 0.62, 0.45], [-0.5, 0.62, -0.5], [0.4, 1.7, 0], [0, 2.7, 0.05]].flatMap(([dx, y, z], n) => [-1, 1].map((k) => {
    const g = sam.lagg(vy, [kantad(ror([[0, 0, 0], [k * 6.5, 0.05, 0], [k * 14, -0.05, 0]], 0.6 - n * 0.03, bark(n * 5 + k, 0.5), 12, 10)), kantad(pa(cyl(0.5, 0.4, 0.4, '#f0cd93', 9), -k * 0.02, 0, 0, [0, 0, k * P / 2]), 0)], dx, y, D.hinder + z);
    return { g, k, x: dx, y, z: D.hinder + z, n };
  }));
  sam.bygg(vy, (D.hinder + D.ut) / 2, D.hinder - D.ut + 14);
  // Klykorna bredvid spåret. Lianen går från stammen, över klykan och ner till knoppen, så att det syns vad som lyfter vad.
  const lianer = D.trad.flatMap((q, k) => {
    if (q.typ !== 'lian') return [];
    const z = J.knopp(k), x = 3.1;
    fast.stort.lagg(ihop([kantad(ror([[0.5, -0.1, 0.2], [0.1, 2.4, 0], [0, 4.4, 0]], 0.24, bark(k, 0.5), 8, 8)), ...[-1, 1].map((i) => kantad(ror([[0, 4.2, 0], [0, 4.8, i * 0.34], [0, 5.4, i * 0.42]], 0.14, F.bark, 5, 7))), pa(lov(0.42, k, 0.6), 0.42, 3.4, 0.3)]), x, 0, z);
    const ljus = new THREE.Color(GRON.ljus), mork = new THREE.Color(GRON.mork), sl = new Slang(18, 7, (i, j) => ((i + j) % 3 ? ljus : mork), 0.035);
    vy.rot.add(sl.g);
    vy.bitar.push({ g: sl.g, z: z - 4, d: 14 });
    return [{ k, x, z, sl, p: Array.from({ length: 18 }, () => new THREE.Vector3()), i: 0, tag: 0, knapp: knappover(vy, 'klibb', 1.5, 2.7, z, 0.8) }];
  });
  const knoppar = new Samling(0.045), knoppen = lianer.map((q) => knoppar.lagg(vy, [kantad(boll(0.34, VEMFARG.klibb, 12)), kantad(pa(ring(0.36, 0.07, '#fff3d6', P * 2, [6, 16]), 0, 0, 0, [P / 2, 0, 0]), 0.6), ...[0, 1, 2].map((i) => kantad(pa(boll(0.2, GRON.gras, 7), Math.sin(i * 2.1) * 0.2, 0.32, Math.cos(i * 2.1) * 0.2, [0.4, i * 2.1, 0], [0.6, 0.35, 1.3]), 0.6))], q.x - 0.8, 1.2, q.z));
  knoppar.bygg(vy, (D.start + D.ut) / 2, D.start - D.ut);
  const fagel = new Flygare(vy, 6, (D.start + D.ut) / 2, D.start - D.ut + 30), fagelk = D.trad.flatMap((q, k) => (q.typ === 'faglar' ? [k] : [])), skallknapp = fagelk.map((k) => knappover(vy, 'skall', D.spar[0], 3.4, D.trad[k].z + 0.6, 0.86));
  const platser = [new Tassplats(vy, 'skall', D.spar[0], 0, D.start - 1.6), new Tassplats(vy, 'klibb', D.spar[1], 0, D.start - 1.6)];
  const skramd = fagelk.map(() => 9), fallit = D.trad.map(() => 9);
  const R = { x: 0, z: 0, y: 1.15, luta: 0.9, vrid: 0, fas: 0, upp: 0, sida: 0, gap: 0, blund: 0.6, bugar: 0, fran: false, steg: 0 };
  let hjassa: THREE.Object3D | null = null;
  let sprack = J.lage === 'framme' ? 9 : -1, skak = 0, glod = 0;
  jakten = {
    rex(q, t, dt) {
      const L = J.lage, T = J.tid;
      hjassa = q.huvud;
      if (!R.fran) (R.fran = true), Object.assign(R, { x: q.g.position.x, z: q.g.position.z }, L === 'framme' ? { x: 1.4, z: D.trad[n0 - 1].z + 4.6, y: 2.2, vrid: P, luta: 0.3 } : {});
      // Vart den ska: ut genom porten och bredvid deras spår, bakom dem i farten, och till sist med hakan på jättens stam.
      const [rx, rz] = J.rexen, res = L === 'reser' ? mjuk(T, 0.2, 1.3) : 1, x0 = R.x, z0 = R.z;
      const mx = L === 'framme' ? 1.2 : L === 'reser' ? blanda(R.x, REXSPAR + 2.4 * mjuk(T, 0.1, 0.7) * (1 - mjuk(T, 2.4, 3.4)), Math.min(1, dt * 7 * mjuk(T, 0, 0.4))) : rx + Math.sin(J.z * 0.09) * 0.7, mz = L === 'framme' ? D.trad[n0 - 1].z + 4.4 : L === 'reser' ? blanda(R.z, D.start + 3.4, Math.min(1, dt * 2.6 * res)) : rz;
      R.x = L === 'reser' ? mx : mot(R.x, mx, L === 'framme' ? 3 : 6, dt);
      R.z = L === 'reser' ? mz : mot(R.z, mz, L === 'framme' ? 3 : 12, dt);
      const steg = Math.hypot(R.x - x0, R.z - z0), fart = dt ? klam(steg / dt / 7) : 0, fore = Math.floor(R.fas * 2);
      R.fas += (steg / 7.4) * (R.z > z0 + 0.01 && L === 'bars' ? -1 : 1);
      // Varje fot som landar skakar marken.
      if (Math.floor(R.fas * 2) !== fore && fart > 0.15) (skak = Math.max(skak, 0.35 + fart * 0.45)), rexsteg(0.5 + fart * 0.5, klam((R.x - (H[0].x + H[1].x) / 2) / 14, -1, 1)), vy.puff(R.x + (fore % 2 ? 1 : -1), 0.2, R.z, '#c9b0a0', 5, 3);
      // Glöden från vulkanen driver in vid sidorna, långt fram, där den inte är i vägen.
      if (J.pagar && (glod -= dt) < 0) { glod = 0.16; const s = Math.random() < 0.5 ? -1 : 1; vy.puff(s * (7 + Math.random() * 7), 0.4 + Math.random() * 4, R.z - 12 - Math.random() * 16, Math.random() < 0.6 ? '#ffb347' : '#ff7a3c', 1, 1.6); }
      const leker = L === 'reser' ? mjuk(T, 2.1, 2.4) * (1 - mjuk(T, 3.1, 3.5)) : 0, bars = L === 'bars' ? 1 - mjuk(T / N.bars, 0.72, 0.9) : 0, klar = L === 'framme', pust = klar ? 1 : 0, hjalp = L === 'springer' && J.missar[J.nu] >= N.sjalv ? 1 : 0;
      R.vrid = mot(R.vrid, L === 'reser' && T < 1.1 ? 0.5 : P, L === 'reser' ? 3 : 6, dt);
      R.y = mot(R.y, klar ? 2.25 : 2.3 + fart * 0.55 - leker * 0.75 - bars * 0.9, 6, dt);
      R.luta = mot(R.luta, klar ? 0.42 : 0.3 + fart * 0.62 + leker * 0.42 + bars * 0.2, 6, dt);
      R.upp = mot(R.upp, klar ? 0.12 : -R.luta * 0.82 - leker * 0.35 + bars * 0.32 + hjalp * 0.5, 7, dt);
      R.sida = mot(R.sida, klar ? 0.15 : bars ? 0.32 : 0.42 + Math.sin(t * 0.9) * 0.1, 6, dt);
      R.gap = mot(R.gap, leker * 0.85 + (klar ? 0.42 + 0.14 * Math.sin(t * 7) : 0.3 + 0.2 * Math.sin(R.fas * P * 4)) * (1 - bars * 0.8), 9, dt);
      const stud = Math.abs(Math.sin(R.fas * P * 2)), gung = Math.sin(R.fas * P * 2);
      q.g.position.set(R.x, 0, R.z);
      q.g.rotation.y = R.vrid;
      q.kropp.position.set(0, R.y + stud * 0.3 * fart + Math.sin(t * (klar ? 5 : 1.6)) * 0.05, -0.5);
      q.kropp.rotation.set(R.luta, gung * 0.08 * fart, gung * 0.07 * fart + leker * Math.sin(t * 9) * 0.05);
      q.ben.forEach((b, i) => { const f = (R.fas + (i ? 0.5 : 0)) * P * 2, l = Math.max(0, Math.cos(f)) * fart; stallben(b, q.kropp, (i ? 1 : -1) * blanda(1.3, 1.0, fart), l * 1.5, Math.sin(f) * 2.2 * fart + 0.1 - leker * 0.5 * (i ? 1 : 0.6), l * 0.7, 0.9); });
      q.huvud.rotation.set(R.upp, R.sida, gung * 0.05 * fart + leker * Math.sin(t * 7) * 0.12);
      q.kake.rotation.x = Math.max(0, R.gap) * 0.62;
      blunda(q, Math.max(blink(t, 0.4, 0), pust * 0.25, bars * 0.3));
      q.armar!.forEach((l, k) => l.rotation.set(Math.sin(t * (8 + fart * 8) + k * P) * (0.3 + fart * 0.35) - leker * 0.8, 0, 0));
      // Svansen viftar när den är glad, och är rak som ett roder när den springer.
      const vift = (1 - fart) * Math.sin(t * 6.5) * (1.4 + leker), sv = vift - gung * 0.8 * fart, sy = R.y + 0.1 + leker * 1.1 + fart * 0.7;
      bage(q.svans!, [0, R.y - 0.55 + stud * 0.2 * fart, -2.6], [0, -0.1, -1.7], [sv, sy, -7.4], [-sv * 0.7, 0.1, 2], (u) => blanda(0.98, 0.26, mjuk(u)) - Math.max(0, u - 0.9) * 1.6);
    },
  };
  /** Stammen på sin plats: roten i kanten, vriden så långt den har fallit eller lyfts. */
  function stalltrad(k: number, t: number, dt: number) {
    const q = D.trad[k], b = trad[k], fall = J.fall[k], upp = J.upp[k], fagel_ = q.typ === 'faglar', jatte = q.typ === 'jatten', rak = jatte ? 1.2 : 1.32;
    // Den vajar och knakar innan den faller, slår i och studsar till.
    const ner = fagel_ ? mjuk(fall, 0.35, 1) : jatte ? fall : fall ** 2.1, landat = fallit[k], vaj = fall > 0 ? 0 : Math.sin(t * 1.3 + k) * 0.012 * (1 + 2 * mjuk(D.trad[k].z + 40 - J.z, 0, 20));
    let vinkel = rak * (1 - ner) + vaj + (fagel_ ? 0 : Math.max(0, darr(landat, 17, 6)) * 0.035);
    // Den svingar in från träden vid sidan när man kommer närmare. Annars står alla stammar på rad i diset, som bleka ränder framför vulkanen.
    const langt = fall === 0 && vy.kamera ? vy.kamera.position.z - q.z : 0;
    vinkel += 0.85 * mjuk(langt, 43, 52);
    b.rot.visible = langt < 53;
    // Den som har gått itu faller ner igen.
    if (q.typ === 'lian') vinkel += 0.29 * mjuk(upp) * (1 - mjuk(b.kross, 0, 0.45));
    if (fagel_) vinkel += (rak * 0.8) * (upp > 0 ? 1 - Math.cos(Math.min(1, upp) * P * 0.5) : 0) + (upp >= 1 ? darr(skramd[fagelk.indexOf(k)] - 0.4, 6, 2) * 0.12 : 0) + (upp ? 0 : Math.sin(t * 3) * 0.012 * ner);
    b.rot.position.set(ROT, b.hog, q.z);
    b.rot.rotation.set(0, 0, vinkel);
    // När tyrannosaurien kommer fram till stammen går den itu, och den yttre halvan far åt sidan.
    if (b.kross < 0 && J.klart[k] && !jatte && J.lage !== 'framme' && R.z < q.z + 2.6) { b.kross = 0; skak = Math.max(skak, 0.7); vy.puff(REXSPAR, 1.2, q.z, '#e8c894', 14, 6); vy.puff(REXSPAR + 2, 1.6, q.z, GRON.gras, 12, 7); }
    if (b.kross >= 0) b.kross += dt;
    const e = Math.max(0, b.kross), m = MITT - ROT, c = Math.cos(vinkel), si = Math.sin(vinkel);
    b.topp.visible = b.rot.visible && e < 0.75 && !(b.kross < 0 && J.lage === 'framme' && !jatte);
    // Åt höger och ut ur bilden, aldrig mot kameran.
    b.topp.position.set(ROT + c * m + e * 30, b.hog + si * m + e * 7 - e * e * 9, q.z - e * 6);
    b.topp.rotation.set(-e * 2, e * 0.9, vinkel - e * 0.5);
    if (J.lage === 'framme' && fagel_) b.rot.rotation.z = rak * 0.8;
  }
  const v = new THREE.Vector3();
  return {
    rita(bild, t, dt) {
      skalv.nu = skak = mot(skak, 0, 5, dt);
      if (!nara(vy, -799, D.ut, 40, 44)) return;
      D.trad.forEach((_q, k) => ((fallit[k] += dt), stalltrad(k, t, dt)));
      if (sprack >= 0) sprack += dt;
      stockar.forEach((q) => {
        const e = Math.max(0, sprack - q.n * 0.03);
        q.g.visible = e < 1.4;
        q.g.position.set(q.x + q.k * e * 11, q.y + e * (6 + q.n) - e * e * 9, q.z - e * (3 + q.n));
        q.g.rotation.set(e * 4, q.k * e * 0.7, q.k * e * 1.1);
      });
      platser.forEach((p, n) => p.rita(t, dt, J.lage === 'vantar' && d.rex.port >= 1, Math.hypot(H[n ? stor : liten].x - D.spar[n], H[n ? stor : liten].z - D.start + 1.6) < 1.2));
      // Hundarna: full fart, öronen bakåt, och en blick bakåt innan det börjar.
      if (J.pagar) for (const n of [0, 1] as const) {
        const hund = bild.hundar[n ? stor : liten], iLuft = J.luft[n] >= 0 || J.lage === 'dyker', springer = J.lage === 'springer';
        // De som krockade landar uppe på huvudet, mellan taggarna och ögonen, och åker med där tills de hoppar av.
        if (J.lage === 'bars' && hjassa) {
          const f = J.tid / N.bars, w = mjuk(f, 0, 0.28) * (1 - mjuk(f, 0.76, 1));
          hjassa.updateWorldMatrix(true, false);
          hund.f.g.position.lerp(hjassa.localToWorld(v.set(n ? -0.62 : 0.62, 1.12, n ? 0.05 : 0.3)), w);
          hund.f.g.position.y += f < 0.5 ? Math.sin(w * P) * 0.8 : 0;
        }
        hund.hallning = { ...hund.hallning, fart: springer ? 1 : 0, luft: iLuft || (J.lage === 'bars' && J.tid / N.bars < 0.28), vy: H[n ? stor : liten].vy, haller: false, ...(J.lage === 'reser' ? { titta: { sida: 0.2, upp: 0.5 * mjuk(J.tid, 0.8, 1.8) } } : {}) };
      }
      lianer.forEach((q, i) => {
        const b = trad[q.k], halls = J.nu === q.k && J.haller, uppe = J.upp[q.k], klart = J.klart[q.k], S = H[stor];
        q.tag = raknar(q.tag, halls, dt, 0.18, 0.4);
        q.i = mjuk(q.tag);
        const kx = q.x - 0.9 + Math.sin(t * 2 + i) * 0.12, ky = 1.25 + Math.sin(t * 2.6 + i) * 0.05, kn = knoppen[i];
        // Knoppen följer svansen när hon har den, och åker upp till klykan när hon släpper.
        kn.position.set(blanda(kx, S.x + 0.1, q.i), blanda(klart && !halls ? 3.6 : ky, S.y + 0.75, q.i), blanda(q.z, S.z + 1.1, q.i));
        const f = b.rot.rotation.z, l = D.spar[1] + 0.2 - ROT, tx = ROT + Math.cos(f) * l, ty = b.hog + Math.sin(f) * l, tz = D.trad[q.k].z;
        q.sl.g.visible &&= !(klart && b.kross > 0.2) && J.lage !== 'framme';
        kn.visible = q.sl.g.visible;
        q.p.forEach((p, m) => {
          if (m < 9) { const u = m / 8; p.set(blanda(tx, q.x, u), blanda(ty, 4.95, u) - Math.sin(u * P) * 0.9 * (1 - Math.max(uppe, q.i)), blanda(tz, q.z, u)); }
          else { const u = (m - 8) / 9; p.set(blanda(q.x, kn.position.x, u), blanda(4.95, kn.position.y + 0.3, u) - Math.sin(u * P) * 0.25 * q.i, blanda(q.z, kn.position.z, u)); }
        });
        q.sl.satt(q.p, () => 0.085);
        q.knapp.g.position.set(kn.position.x, kn.position.y + 1.35, q.z);
        q.knapp.rita(t, dt, J.lage === 'springer' && !klart && !halls && J.nu >= q.k - 1 && J.z - q.z < 16 && J.z > q.z - 3, J.nu === q.k && J.z - q.z < N.tag[0] * J.latt());
      });
      // Fåglarna sitter på rad i det böjda trädet, lyfter av skallet och slår sig ner i nästa.
      const nu = fagelk.findIndex((k) => !J.klart[k] || trad[k].kross < 0), sist = nu < 0 ? fagelk.length - 1 : nu;
      fagelk.forEach((k, i) => { skramd[i] = J.upp[k] > 0 ? skramd[i] + dt : 0; });
      fagel.syns(J.lage !== 'framme' || J.tid < 4);
      fagel.djur.forEach((_f, n) => {
        const k = fagelk[sist], b = trad[k], q = D.trad[k], vinkel = b.rot.rotation.z, l = 6.4 + n * 1.35, sx = ROT + Math.cos(vinkel) * l, sy = b.hog + Math.sin(vinkel) * l + b.r + 0.16, in_ = mjuk(J.fall[k], 0, 0.42 + n * 0.03), e = skramd[sist];
        if (J.upp[k] > 0) {
          const a2 = n * 1.1 + 0.4;
          // Först breder den ut vingarna och vänder sig, inte allt i en enda bild.
          const ut = mjuk(e, 0, 0.2);
          fagel.stall(n, sx + Math.sin(a2) * e * 5, sy + e * 6 + e * e * 2, q.z - e * (7 + n), blanda(P * 0.5 + slump(n, 3) * 1.5, P, ut), ut, t);
          fagel.djur[n].kropp.visible = e < 2.6;
        } else {
          // De kommer flygande före tyrannosaurien och slår sig ner.
          v.set(8 - n * 1.5 + Math.sin(t * 2 + n) * 0.4, 9.5 + Math.sin(t * 3 + n * 2) * 0.5, q.z + 12 - n);
          fagel.djur[n].kropp.visible = J.z - q.z < 34 && J.lage !== 'vantar';
          fagel.stall(n, blanda(v.x, sx, in_), blanda(v.y, sy, in_), blanda(v.z, q.z, in_), in_ < 1 ? P : P * 0.5 + slump(n, 3) * 1.5, 1 - mjuk(in_, 0.85, 1), t);
        }
      });
      skallknapp.forEach((q, i) => { const k = fagelk[i], bort = J.z - D.trad[k].z; q.rita(t, dt, J.lage === 'springer' && J.upp[k] === 0 && J.fall[k] > 0.5 && !J.klart[k], bort < N.horn[1] * J.latt(k) && J.fall[k] >= 0.7); });
    },
    handelse(_v, h) {
      if (h.typ === 'dino:stockarna') { sprack = 0; skak = 1; for (let i = -4; i <= 4; i++) vy.puff(i * 2.6, 1.4, D.hinder, i % 2 ? '#e8c894' : '#a08c96', 8, 7); }
      if (h.typ === 'dino:kliver') (skak = 0.8), vy.puff(h.x, 0.3, h.z, '#c9b0a0', 12, 5);
      if (h.typ === 'dino:dunsar') { fallit[h.nr ?? 0] = 0; skak = Math.max(skak, 0.6); for (let i = 0; i < 5; i++) vy.puff(-9 + i * 4, 0.3, h.z, '#c9b0a0', 6, 4); }
      if (h.typ === 'dino:jatten') { fallit[n0 - 1] = 0; skak = 1; for (let i = 0; i < 8; i++) vy.puff(-11 + i * 3.2, 0.4, h.z, i % 2 ? '#d8c3b4' : '#c9b0a0', 9, 7); }
      if (h.typ === 'dino:krock') vy.puff(h.x, h.y, h.z, '#fff3d6', 14, 5);
      if (h.typ === 'dino:faglar') vy.puff(D.spar[0], 2, h.z, '#ffd0a0', 10, 5);
      if (h.typ === 'dino:grabbar') vy.puff(2, 1.2, h.z, GRON.ljus, 8, 4);
      if (h.typ === 'dino:nosen') vy.puff(h.x - 1, 3.2, h.z, '#fff3d6', 6, 3);
    },
  };
}
