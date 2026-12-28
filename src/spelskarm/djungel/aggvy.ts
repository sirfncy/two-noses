import * as THREE from 'three';
import { INST } from '../../installningar';
import { brus } from '../../karaktarer/pals';
import { boll, cyl, farga, ihop, kantad, pa, ror, slump, svarv } from '../former';
import { Samling } from '../kontor/samling';
import { skarm } from '../kontor/snitt';
import { blanda, klam, knappover, mjuk, nara, type Del, type Scen } from './del';
import { SKINN, smadino, stallben } from './dinos';
import { F } from './farg';
import { Springare, stocken } from './rittvy';
import { jatteblomma, lov, ormbunke, P, type G } from './vaxter';

const N = INST.dino.agg;
/** Ett tätt snår: grenar huller om buller med löv och blommor, som ingen kommer igenom. */
export function snar(b: number, h: number, fro: number): G {
  const d: G[] = [], n = Math.round(b * 1.5);
  for (let i = 0; i < n; i++) {
    const x = -b / 2 + 0.4 + ((b - 0.8) * i) / (n - 1), y = h * (0.25 + 0.6 * slump(i, fro)), z = (slump(i, fro + 1) - 0.5) * 0.7;
    d.push(pa(lov(0.72 + slump(i, fro + 2) * 0.5, i + fro * 7, 0.8, undefined, 1), x, y, z));
    if (i % 3 === 0) d.push(kantad(ror([[x, 0, z], [x + 0.4, h * 0.5, z + 0.5], [x - 0.3, h * 0.92, z]], 0.13, F.bark, 5, 6)), pa(jatteblomma(0.1, 0.34, [F.rosa, F.gul, F.lila][(i / 3) % 3 | 0], F.vit, 5, 0.5), x + 0.3, y + 0.3, 0.75, [1.2, 0, 0]));
  }
  return ihop(d);
}
const aggprofil: [number, number][] = [[0, -0.6], [0.3, -0.53], [0.46, -0.3], [0.5, -0.02], [0.43, 0.3], [0.28, 0.55], [0.12, 0.67], [0, 0.7]];
/** Insidan av ett tunt skal. Utan den syns bara den svarta konturen när öppningen är vänd mot kameran. */
function insida(skal: G, f: string): G {
  const g = skal.clone(), i = g.index!.clone(), n = g.attributes.normal;
  for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); }
  for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k));
  return kantad(farga(g.setIndex(i).scale(0.94, 0.94, 0.94), f), 0);
}
/** Äggets skal: krämvitt med mjuka fläckar. `del` är hela, undre eller övre halvan. */
function skalet(del: 'hel' | 'under' | 'over'): G {
  const farg = (x: number, y: number, z: number) => (brus(x * 4.5 + 2, y * 4.5, z * 4.5) > 0.61 ? '#ff9a86' : brus(x * 4.5 + 9, y * 4.5, z * 4.5) > 0.66 ? '#6fc7b8' : '#fff6e0');
  if (del === 'hel') return kantad(svarv(aggprofil, farg, 22));
  const g = kantad(svarv(aggprofil, farg, 22)), p = g.attributes.position, i = g.index!, ut: number[] = [];
  for (let k = 0; k < i.count; k += 3) { const y = (p.getY(i.getX(k)) + p.getY(i.getX(k + 1)) + p.getY(i.getX(k + 2))) / 3; if (del === 'under' ? y < 0.05 : y > 0.05) ut.push(i.getX(k), i.getX(k + 1), i.getX(k + 2)); }
  g.setIndex(ut);
  const tander = Array.from({ length: 9 }, (_, k) => { const a = (k / 9) * P * 2, u = del === 'under' ? 1 : -1; return kantad(pa(farga(new THREE.ConeGeometry(0.15, 0.2, 4), farg(Math.sin(a) * 0.48, 0, Math.cos(a) * 0.48)), Math.sin(a) * 0.46, 0.09 * u + 0.05, Math.cos(a) * 0.46, [u < 0 ? P : 0, a, 0], [1, 1, 0.3]), 0.7); });
  return ihop([g, insida(g, del === 'under' ? '#f3e2bd' : '#fff1d2'), ...tander]);
}
/** Så djupt hänger bladet på mitten, så brett är det från mittnerven och ut, och så högt viks kanterna upp runt ägget. */
const SVACKA = 0.46, HALVBRETT = 0.86, VECK = 0.5, TJOCKT = 0.5;
/** Bladet som de bär i: långt som en hängmatta, med mittnerv och uppvikta kanter. Från -0,5 till 0,5 i x. */
function barblad(): G {
  const g = new THREE.PlaneGeometry(1, 1, 22, 10).rotateX(-P / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = Math.sqrt(Math.max(0, 1 - (2 * x) ** 2)) ** 0.7, z = p.getZ(i) * 2 * k; p.setXYZ(i, x, -SVACKA * (1 - (2 * x) ** 2) + z * z * VECK + Math.sin(x * 40) * 0.012 * Math.abs(z), z * HALVBRETT); }
  g.computeVertexNormals();
  const f = farga(g, (x, _y, z) => (Math.abs(z) < 0.03 ? '#dcef9a' : Math.abs(((x * 11 + Math.abs(z) * 3) % 1 + 1) % 1 - 0.5) > 0.44 ? '#8fd05c' : '#55ab4c'));
  return ihop([kantad(f, 0.6), kantad(f.clone().translate(0, -0.015, 0).scale(1, 1, 1), 0)]);
}
/** Boet av kvistar och mjuk mossa. */
function boet(): G {
  const d: G[] = [kantad(pa(farga(new THREE.TorusGeometry(1.05, 0.3, 9, 26).rotateX(P / 2), (x, y, z) => (brus(x * 5, y * 9, z * 5) > 0.5 ? '#c99b5e' : '#9d7044')), 0, 0.22, 0)), kantad(pa(cyl(0.95, 0.95, 0.16, '#b9d86a', 20), 0, 0.12, 0), 0)];
  for (let i = 0; i < 22; i++) { const a = (i / 22) * P * 2, u = slump(i, 2); d.push(kantad(ror([[Math.cos(a) * 1.22, 0.1 + u * 0.3, Math.sin(a) * 1.22], [Math.cos(a + 0.35) * 1.36, 0.22 + u * 0.3, Math.sin(a + 0.35) * 1.36], [Math.cos(a + 0.75) * 1.16, 0.3 + u * 0.3, Math.sin(a + 0.75) * 1.16]], 0.05, i % 3 ? '#b7854c' : '#e0b878', 4, 5), 0.7)); }
  for (let i = 0; i < 6; i++) d.push(pa(jatteblomma(0.05, 0.2, i % 2 ? F.rosa : F.vit, F.gul, 5, 0.5), Math.cos(i * 1.05) * 1.25, 0.42, Math.sin(i * 1.05) * 1.25, [0.3, 0, 0]));
  return ihop(d);
}
/** Sköldpaddan i floden: skalet är platt nog att stå på, och huvudet tittar upp mot dem. */
function skoldpadda(s: Samling, n: number) {
  const g = new THREE.Group(), kropp = s.sak([
    kantad(farga(new THREE.SphereGeometry(1.06, 22, 9, 0, P * 2, 0, P / 2).scale(1, 0.42, 1), (x, y, z) => { const a = brus(x * 2.4 + n, 1, z * 2.4); return y < 0.08 ? '#d7c07a' : Math.abs(((Math.atan2(z, x) / P) * 3.5 + 8) % 1 - 0.5) < 0.07 || Math.abs(Math.hypot(x, z) - 0.55) < 0.05 ? '#3f7d52' : a > 0.55 ? '#7dbb62' : '#5fa257'; })),
    ...[[-0.85, 0.65], [0.85, 0.65], [-0.8, -0.7], [0.8, -0.7]].map(([x, z]) => kantad(pa(boll(0.27, '#a9cf72', 9), x, -0.04, z, [0, x > 0 ? 0.6 : -0.6, 0], [1.4, 0.45, 0.9]), 0.8)),
  ]), huvud = s.sak([kantad(boll(0.3, '#b6d97e', 13)), kantad(pa(boll(0.24, '#b6d97e', 11), 0, -0.05, 0.17), 0.8), ...[-1, 1].flatMap((k) => [kantad(pa(boll(0.1, '#fffdf4', 9), k * 0.17, 0.14, 0.14), 0.7), kantad(pa(boll(0.065, '#23151f', 8), k * 0.19, 0.16, 0.2), 0)])]);
  huvud.position.set(0, 0.12, 1.22);
  g.add(kropp, huvud);
  return { g, huvud };
}
/** Ägget på bladet, snåren, stockarna och sköldpaddorna över floden, tjuvarna och boet. */
export function agget(s: Scen): Del {
  const { vy, d, liten, stor, fast } = s, { agg } = d, A = agg.d, H = vy.v.hundar, [bx, bz] = A.bo;
  // Snåren gör en krök. Den som hamnar bakom ett snår syns i ett titthål.
  for (const [x, z, fro] of [[-8, -384, 3], [8, -393, 8]]) skarm(vy, z, 4, [snar(20, 3, fro).translate(x, 0, z)], 0.055);
  [-1, 1].forEach((q) => fast.stort.lagg(pa(stocken(0.72, 13.4, q + 3), 0, 0, 0), q * A.stockar.ut, -0.62, (A.stockar.z0 + A.stockar.z1) / 2));
  fast.stort.lagg(boet(), bx, 0, bz);
  for (const [x, z, r] of [[-2.6, 1.2, 1.3], [2.7, 0.9, 1.1], [2.2, -1.9, 1.4], [-2, -2, 1.2]] as const) fast.pynt.lagg(ormbunke(r, Math.round(x * 7), 7), bx + x * 1.2, 0, bz + z);
  const sak = new Samling(0.04), hel = sak.lagg(vy, skalet('hel'), 0, 0, 0), under = sak.lagg(vy, skalet('under'), 0, 0, 0), over = sak.lagg(vy, skalet('over'), 0, 0, 0), blad = sak.lagg(vy, barblad(), 0, 0, 0);
  const paddor = A.stenar.flatMap((z, n) => [-1, 1].map((q) => { const p = skoldpadda(sak, n * 2 + q); p.g.position.set(q * A.stockar.ut, -1.4, z); vy.rot.add(p.g); return p; }));
  sak.bygg(vy, -412, 90);
  // Tjuvarna: små och nyfikna, tre åt gången som mest.
  /** Varje tjuv har sin egen figur hela vägen. `ut` och `z` är var den var när den blev skrämd, och `t` hur länge den har flytt. Den springer klart även när reglerna har glömt den. */
  type Tjuven = (typeof agg.tjuvar)[number];
  const roller: ({ j: Tjuven; flyr: number; ut: number; z: number; x: number; vinkel: number } | null)[] = [null, null, null, null];
  const tj = new Samling(0.032), tjuvar = [0, 1, 2, 3].map((n) => { const q = new Springare(smadino(tj, [SKINN.sma2, SKINN.sma3, SKINN.sma][n % 3]), n); vy.rot.add(q.q.g); return q; });
  tj.bygg(vy, -434, 40);
  const knapp = [knappover(vy, 'skall', 0, 0, 0, 0.72), knappover(vy, 'klibb', 0, 0, 0, 0.72)], skallknapp = knappover(vy, 'skall', 0, 0, 0, 0.62);
  // `iboet` är hur länge ägget har varit i boet. Det rullar ner dit från bladet, som krymper ihop.
  let rull = 0, sprack = 0, iboet = 9, bladet = 1, ner = 0;
  const sist = new THREE.Vector3(), sistQ = new THREE.Quaternion(), vrid = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), bladmatt = new THREE.Vector3(1, 1, 1);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), mun = new THREE.Vector3();
  return {
    rita(bild, t, dt) {
      if (!nara(vy, -374, -452, 30, 24)) return;
      const par = [liten, stor] as const;
      // Bladets ändar sitter i munnen på den som håller. Annars ligger det på marken.
      par.forEach((i, n) => {
        const [x, y, z] = agg.ande(n as 0 | 1), v = n ? b : a, f = bild.hundar[i].f;
        if (agg.haller[n]) { bild.hundar[i].hallning.bar = true; bild.hundar[i].hallning.titta = { sida: n ? 0.3 : -0.3, upp: -0.05 }; f.g.updateMatrixWorld(true); f.huvud.localToWorld(v.copy(mun.set(0, f.gap.position.y + 0.02, f.gap.position.z + 0.06))); } else v.set(x, y + SVACKA + 0.02, z);
        knapp[n].g.position.set(x, 1.9, z);
        knapp[n].rita(t, dt, agg.lage === 'ligger' && !agg.haller[n] && H[i].z < -365, Math.hypot(H[i].x - x, H[i].z - z) < 1.9);
      });
      const kvar = agg.lage === 'boet' || agg.lage === 'klackt', dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dz), klackt = agg.lage === 'klackt';
      bladet = kvar ? Math.max(0, bladet - dt / 0.3) : 1;
      if (!kvar) {
        blad.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
        blad.rotation.set(0, Math.atan2(-dz, dx), 0);
        blad.rotation.order = 'YXZ';
        blad.rotation.z = Math.atan2(dy, L);
        bladmatt.set(Math.max(0.5, L), 1 - Math.max(0, Math.sin(agg.y * 3)) * 0.2, 1);
      } else blad.position.y = Math.max(0.25, blad.position.y - dt * 1.6);
      blad.scale.copy(bladmatt).multiplyScalar(Math.max(0.01, mjuk(bladet)));
      blad.visible = bladet > 0.01;
      // Ägget ligger ner i svackan, med sidan mot bladet, och glider dit bladet lutar. Det rullar runt sig självt på vägen.
      const trillat = agg.lage === 'trillat', yr = trillat ? klam(agg.tid / N.yrt) : 0, langs = agg.u * (1 - mjuk(yr, 0.3, 0.9)), f = 0.5 + langs * 0.4, [ex, , ez] = kvar ? [bx, 0, bz] : [a.x + dx * f, 0, a.z + dz * f];
      const yta = -SVACKA * blad.scale.y * (1 - (2 * f - 1) ** 2), brant = Math.atan2(dy + 8 * SVACKA * blad.scale.y * (f - 0.5), Math.max(0.5, L));
      rull = langs * 2.2;
      let ey = blad.position.y + (f - 0.5) * dy + yta + TJOCKT + agg.y, ox = 0, oz = 0, gir = blad.rotation.y + 0.22 + langs * 0.3, lut = brant;
      if (trillat) {
        // Det trillar av, rullar en liten sväng på marken och hoppar upp igen.
        const sida = Math.sign(agg.u) || 1, v = yr * P * 2, nere = mjuk(yr, 0, 0.22) * (1 - mjuk(yr, 0.8, 1));
        // Över floden plumsar det i mellan sköldpaddorna, framför bladet, och guppar en stund.
        const vatten = ez < A.stockar.z0 && ez > A.land;
        ox = vatten ? -(ex - (a.x + b.x) / 2) * nere : sida * Math.sin(v * 0.5) * 1.5; oz = vatten ? 1.05 * mjuk(yr, 0, 0.12) * (1 - mjuk(yr, 0.84, 1)) : Math.sin(v) * 1.1;
        rull += yr * P * 6 * sida; gir += Math.sin(v) * 0.9 * sida; lut *= 1 - nere;
        ey = blanda(ey, vatten ? -0.95 + Math.sin(t * 6) * 0.05 : TJOCKT + 0.02, nere) + Math.sin(mjuk(yr, 0.74, 1) * P) * 0.8;
        if (vatten && nere > 0.8 !== ner > 0.8) vy.plask(ex + ox, ez + oz, 0.7);
        ner = nere;
      } else ner = 0;
      if (agg.lage === 'ligger') rull = Math.sin(t * 2.2) * 0.12 * mjuk(Math.sin(t * 0.7), 0, 0.3);
      let skak = 0;
      if (kvar) {
        const u = klackt ? 1 : klam(agg.tid / N.klacks);
        // Det skakar, stannar till, skakar mer och spricker.
        skak = klackt ? 0 : (Math.sin(t * 34) * 0.07 * Math.max(0, Math.sin(u * P * 5)) + 0) * (0.5 + u);
        ey = 0.78 + Math.abs(skak) * 0.8;
        sprack = klackt ? Math.min(9, sprack + dt) : u > 0.86 ? (u - 0.86) * 0.4 : 0;
        if (klackt && agg.tid > 90) sprack = 9;
      } else sprack = 0;
      hel.visible = !kvar || (!klackt && sprack === 0);
      under.visible = over.visible = !hel.visible;
      hel.position.set(ex + ox, ey, ez + oz);
      // I boet står det upp. På bladet ligger det, och den smala änden pekar mot den stora.
      if (kvar) hel.rotation.set(0, 0, skak);
      else hel.quaternion.setFromEuler(E.set(0, gir, lut - P / 2)).multiply(vrid.setFromEuler(E.set(0, rull, 0)));
      iboet = kvar ? iboet + dt : 0;
      if (!kvar) sist.copy(hel.position), sistQ.copy(hel.quaternion);
      else if (iboet < 0.4) { const u = mjuk(iboet, 0, 0.4); hel.position.set(blanda(sist.x, bx, u), blanda(sist.y, ey, u) + Math.sin(u * P) * 0.35, blanda(sist.z, bz, u)); hel.quaternion.slerp(sistQ, 1 - u); }
      else hel.position.set(bx, ey, bz);
      under.position.set(bx, 0.74, bz);
      under.rotation.set(0, 0, skak * 0.6);
      // Den övre halvan flyger av och blir liggande bredvid boet.
      const e = klackt ? klam(sprack / 0.9) : 0;
      over.position.set(bx + e * 1.75, blanda(0.76 + sprack * (klackt ? 0 : 0.6), 0.34, e * e) + Math.sin(e * P) * 1.7, bz + e * 0.9);
      over.rotation.set(e * 1.1, e * 3, -e * 4.1);
      paddor.forEach((p, n) => {
        const i = Math.floor(n / 2), upp = mjuk(agg.uppe * 1.5 - (i % 3) * 0.2), tryck = H.some((h) => Math.hypot(h.x - p.g.position.x, h.z - p.g.position.z) < 0.9 && h.y < 0.6) ? 0.05 : 0;
        p.g.position.y = blanda(-1.75, -0.2, upp) + Math.sin(t * 1.6 + n) * 0.025 * (1 - tryck * 10) - tryck;
        p.g.rotation.y = Math.sin(t * 0.5 + n * 2) * 0.07 + (n % 2 ? 0.25 : -0.25);
        p.huvud.rotation.set(-0.35 + Math.sin(t * 1.1 + n) * 0.1, Math.sin(t * 0.8 + n * 1.7) * 0.4, 0);
        p.g.visible = upp > 0.01;
      });
      for (const j of agg.tjuvar) if (!roller.some((m) => m?.j === j)) { const n = roller.indexOf(null); if (n >= 0) roller[n] = { j, flyr: 0, ut: 10.2, z: ez + 0.3, x: ex, vinkel: -j.sida * (P / 2) }; }
      tjuvar.forEach((q, n) => {
        const m = roller[n];
        q.q.g.visible = !!m;
        if (!m) return;
        // Den som blir skrämd springer därifrån den är, också om den bara hade hunnit halvvägs. Hundarna bär vid sidan av ägget, därför står tjuvarna utanför dem, där de syns.
        const { j } = m, drar = j.lage === 'drar' && agg.tjuvar.includes(j), flyr = !drar && (j.lage === 'flyr' || !agg.tjuvar.includes(j));
        if (flyr) m.flyr += dt;
        else (m.ut = j.lage === 'kommer' ? 2.05 + 8.15 * (1 - mjuk(j.t / N.tjuvtid)) : 2.05), (m.z = ez + 0.3), (m.x = ex);
        const ut = flyr ? blanda(m.ut, 10.2, mjuk(m.flyr, 0, 1.1)) : m.ut, sx = m.x + j.sida * ut, sz = m.z + (flyr ? 0.6 * mjuk(m.flyr, 0, 1.1) : 0), dit = flyr ? j.sida * (P / 2) : Math.atan2(-j.sida * ut, -0.3), dv = dit - m.vinkel;
        m.vinkel += Math.atan2(Math.sin(dv), Math.cos(dv)) * Math.min(1, dt * 14);
        q.rita(sx, 0, sz, m.vinkel, t, dt, flyr && m.flyr < 0.3 ? 0.5 : drar ? Math.abs(Math.sin(t * 13)) * 0.06 : 0);
        q.q.g.scale.setScalar(Math.max(0.01, flyr ? 1 - mjuk(m.flyr, 0.85, 1.15) : j.lage === 'kommer' ? mjuk(j.t, 0, 0.2) : 1));
        if (drar) { q.q.kropp.rotation.x = -0.3 + Math.sin(t * 13) * 0.08; q.q.huvud.rotation.x = 0.5; stallben(q.q.ben[0], q.q.kropp, -0.16, 0, 0.2); stallben(q.q.ben[1], q.q.kropp, 0.16, 0, 0.12); }
        if (m.flyr > 1.15) roller[n] = null;
      });
      const tjuv = agg.tjuvar.find((q) => q.lage !== 'flyr');
      skallknapp.g.position.set(ex + (tjuv?.sida ?? 1) * 2.3, 2, ez + 0.3);
      skallknapp.rita(t, dt, !!tjuv, true);
    },
    handelse(_v, h) {
      if (h.typ === 'dino:klackt') vy.puff(h.x, 1, h.z, '#fff3d6', 18, 5);
      if (h.typ === 'dino:tjuvflyr') vy.puff(h.x, 0.3, h.z, '#e8d3b0', 9, 3);
      if (h.typ === 'dino:paddor') for (const p of paddor) vy.plask(p.g.position.x, p.g.position.z, 0.7);
      if (h.typ === 'dino:aggtrillar') vy.puff(h.x, 0.5, h.z, '#ffd98a', 9, 4);
    },
  };
}
