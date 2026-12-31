import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { paRyggen } from '../../regler/oken/rygg';
import { BRUNN, MUR, STOLPE } from '../../varldar/oknen';
import { boll, cyl, farga, ihop, kantad, pa, ring, slump, svarv } from '../former';
import { Samling } from '../kontor/samling';
import { snitt } from '../kontor/snitt';
import { Visare } from '../pilar';
import { Repen } from '../slang';
import { klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { F } from './farg';
import { obelisk, P, platt, skev, sten, tona, type G } from './form';
import { glomFormerna, kamelen, Ridkamel } from './kameler';
import { skarm } from './stilla';
import { dadelklase, korg } from './vilkameler';

const { sin, cos, hypot } = Math, H0 = 14.05;
/** Ett lätt stenblock till muren: ljust upptill, med en enda rundning runt kanterna. Mitten ligger i botten. */
const block = (b: number, h: number, d: number, fro: number, [upp, ned]: readonly [string, string], rund = 0.08): G => pa(farga(skev(new RoundedBoxGeometry(b, h, d, 1, Math.min(rund, Math.min(b, h, d) * 0.3)), 0.02, fro), tona(ned, upp, -h / 2, h / 2)), 0, h / 2, 0);
/** Ett stycke av den gamla vattenledningen: rader av stenblock med ett valv i varje fack. Valven är grunda, för muren är hel. */
function muren(z0: number, z1: number, topp: number, fro: number): { kropp: G[]; topp: G[] } {
  const kropp: G[] = [], ovan: G[] = [], l = z0 - z1, n = Math.max(1, Math.round(l / 3.5)), d = l / n, rader = 5, h = (topp - 0.24) / rader, b = H0 - MUR.x;
  for (let r = 0; r < rader; r++) {
    // Skarvarna ligger förskjutna, som i en riktig mur.
    const bitar = r % 2 ? n : n + 1;
    for (let k = 0; k < bitar; k++) {
      const a = r % 2 ? k * d : Math.max(0, (k - 0.5) * d), c = r % 2 ? (k + 1) * d : Math.min(l, (k + 0.5) * d), t = slump(r * 7 + k, fro);
      // Kortsidorna syns framifrån, så där ligger blocken också om lott på bredden.
      const delar = k === 0 || k === bitar - 1 ? (r % 2 ? [0, 0.36, 0.7, 1] : [0, 0.22, 0.54, 0.83, 1]) : [0, 1];
      for (let i = 0; i < delar.length - 1; i++) {
        const x0 = delar[i] * b, x1 = delar[i + 1] * b, u = slump(r * 7 + k + i * 3, fro);
        kropp.push(kantad(pa(block(x1 - x0 - 0.03, h - 0.03, c - a - 0.035, r * 9 + k + fro + i, u > 0.72 ? ['#e6a873', '#b87549'] : u > 0.42 ? ['#f0c58e', '#cf8f5e'] : u > 0.2 ? ['#e9b67c', '#c27f52'] : ['#f8d7a6', '#d9a06d'], 0.11), MUR.x + (x0 + x1) / 2 + 0.03 * t, r * h, z0 - (a + c) / 2 + 0.05 * (u - 0.5))));
      }
    }
  }
  for (let k = 0; k < n; k++) {
    // Valvet: en mörk nisch med en båge av kilstenar runt.
    const mz = z0 - (k + 0.5) * d, w = Math.min(1.12, d * 0.34), stig = topp * 0.42;
    kropp.push(kantad(platt((q) => { q.moveTo(-w, 0); q.lineTo(-w, stig); q.absarc(0, stig, w, P, 0, true); q.lineTo(w, 0); q.closePath(); }, (_x, y) => (y > stig ? '#6e3d3c' : '#7d4a42'), 0.02, 14).rotateY(-P / 2).translate(MUR.x - 0.035, 0.02, mz), 0));
    for (let i = 0; i <= 8; i++) { const a = P * (i / 8); kropp.push(kantad(pa(block(0.2, 0.3, 0.42, i + k * 3, i === 4 ? ['#ffe0ac', '#e0aa72'] : ['#f3cb95', '#cf9462'], 0.06), MUR.x - 0.07, stig + sin(a) * (w + 0.1) - 0.15 * Math.abs(cos(a)), mz + cos(a) * (w + 0.14), [P / 2 - a, 0, 0]))); }
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) kropp.push(kantad(pa(block(0.2, stig / 2 - 0.04, 0.3, i + k, ['#f3cb95', '#cf9462'], 0.05), MUR.x - 0.06, (i * stig) / 2, mz + s * (w + 0.13))));
  }
  // Överst: breda hällar som sticker ut lite, med rännan där vattnet rann förr.
  for (let k = 0, m = Math.round(l / 1.5); k < m; k++) {
    const mz = z0 - (k + 0.5) * (l / m), t = slump(k, fro + 4);
    ovan.push(kantad(pa(block(b + 0.16, 0.26, l / m - 0.03, k + fro, t > 0.5 ? ['#ffe2b2', '#dca873'] : ['#f8d6a2', '#d69c68'], 0.06), MUR.x + b / 2 - 0.07, topp - 0.265, mz)));
    ovan.push(kantad(pa(block(0.34, 0.1, l / m - 0.05, k + 50, ['#ffe9c2', '#e3b482'], 0.03), MUR.x + b - 0.32, topp - 0.03, mz), 0.5));
    if (k % 3 === 1) for (let i = 0; i < 3; i++) ovan.push(kantad(pa(farga(new THREE.CircleGeometry(0.17, 4), [F.turkos, F.lapisljus, F.vit][i]), MUR.x + 0.42, topp + 0.006, mz + (i - 1) * 0.34, [-P / 2, 0, 0]), 0));
  }
  return { kropp, topp: ovan };
}
/** Brunnen som karavanen går runt: en rund mur, en vev och en hink. */
function brunnen(): G {
  const { r, h } = BRUNN, ut: G[] = [];
  for (let rad = 0; rad < 3; rad++) for (let i = 0; i < 12; i++) { const a = ((i + (rad % 2) / 2) / 12) * P * 2, t = slump(i, rad); ut.push(kantad(pa(sten(0.55, h / 3 - 0.02, 0.32, i + rad * 5, t > 0.5 ? ['#f4cb95', '#cf9462'] : ['#e8b680', '#bd7e52'], 0.07), sin(a) * (r - 0.16), (rad * h) / 3, cos(a) * (r - 0.16), [0, a, 0]))); }
  ut.push(kantad(pa(farga(new THREE.CircleGeometry(r - 0.3, 22), '#1f5f86'), 0, h - 0.2, 0, [-P / 2, 0, 0]), 0));
  for (const s of [-1, 1]) ut.push(kantad(pa(cyl(0.075, 0.09, 2.5, '#9c6636', 9), s * (r - 0.12), 1.25, 0)));
  ut.push(kantad(pa(cyl(0.07, 0.07, r * 2 + 0.35, '#b57a44', 9), 0, 2.36, 0, [0, 0, P / 2])), kantad(pa(cyl(0.14, 0.14, 0.7, '#e3c48c', 12), 0, 2.36, 0, [0, 0, P / 2]), 0.7), kantad(pa(cyl(0.025, 0.025, 0.95, '#e3c48c', 6), 0, 1.9, 0), 0.4), kantad(pa(svarv([[0.01, 0], [0.15, 0], [0.19, 0.3], [0.165, 0.3], [0.13, 0.04], [0.01, 0.03]], '#a8713f', 14), 0, 1.16, 0)), kantad(pa(ring(0.18, 0.018, F.guldmork, P * 2, [6, 18]), 0, 1.36, 0, [P / 2, 0, 0]), 0.4));
  return ihop(ut);
}
/** Stolpen: en arm med en krok som dadlarna hänger i, och en liten skylt av tyg i hennes färg. */
const stolpen = (): G => ihop([
  kantad(pa(cyl(0.085, 0.11, 2.3, '#9c6636', 10), 0, 1.15, 0)), kantad(pa(boll(0.13, F.guld, 10), 0, 2.36, 0)), kantad(pa(cyl(0.055, 0.055, 0.78, '#b57a44', 8), 0.32, 2.05, 0, [0, 0, P / 2 - 0.12])), kantad(pa(ring(0.07, 0.022, F.guldmork, P * 1.5, [6, 14]), 0.66, 1.98, 0), 0.4),
  kantad(pa(farga(new THREE.CylinderGeometry(0.42, 0.5, 0.12, 14), tona('#e8b680', '#bd7e52', 0, 0.12)), 0, 0.04, 0)),
]);

export function karavanen(s: Scen): Del {
  const { vy, o, liten, stor, fast } = s, q = o.karavan, H = vy.v.hundar, { mur } = q.d;
  // ---------- Vattenledningen, brunnen och stolpen ----------
  for (const [n, [z0, z1, topp]] of ([[MUR.hylla.z0, MUR.hylla.z1, MUR.hylla.topp], [MUR.z0, (MUR.z0 + MUR.z1) / 2, MUR.topp], [(MUR.z0 + MUR.z1) / 2, MUR.z1, MUR.topp]] as const).entries()) {
    const { kropp, topp: ovan } = muren(z0, z1, topp, n * 11 + 3);
    skarm(vy, (z0 + z1) / 2, z0 - z1 + 1, kropp, 0.05, snitt('', 'okenmur'));
    fast.sten.lagg(ihop(ovan), 0, 0, 0);
  }
  fast.sten.lagg(brunnen(), BRUNN.x, 0, BRUNN.z, 0.5).lagg(obelisk(2.9, 0.37), MUR.pelare[0], MUR.topp, MUR.pelare[1], 0.4).lagg(korg(0.36, 0.5), mur.klase[0], MUR.topp, mur.klase[1]);
  fast.sten.lagg(stolpen(), STOLPE[0], 0, STOLPE[1], -0.5);

  // ---------- Kamelerna ----------
  const djur = new Samling(0.045), K = q.djur.map((d, n) => new Ridkamel(kamelen(djur, 4 + n, d.k, true), d));
  for (const k of K) vy.rot.add(k.b.g);
  const klase = djur.lagg(vy, dadelklase(1.15), ...q.klase), munklase = djur.lagg(vy, dadelklase(0.62), 0, 0, 0);
  djur.bygg(vy, (MUR.z0 + MUR.z1) / 2, 34);
  glomFormerna();
  const rep = new Repen(40, 0.035);
  vy.rot.add(rep.g);
  const stolpklase = new THREE.Vector3(STOLPE[0] + 0.66 * cos(-0.5), 1.86, STOLPE[1] + 0.66 * sin(0.5)), p = new THREE.Vector3(...q.klase), mun = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  vy.grepp.set('dadlarna', () => ({ p: [p.x, p.y + 0.05, p.z] as const, r: 0.03, ut: 0.12 }));
  // Benen på sadlarna går med kamelerna.
  const rygg = new Map(o.ryggben().flatMap(([n, k, ritt]) => (ritt === o.ritt ? [[n, k] as const] : [])));
  vy.egenplats = (vad, n) => { const k = rygg.get(n); if (vad !== 'godis' || k === undefined) return null; const [x, y, z] = paRyggen(o.ritt.djur[k], 0.05); return [x, y + 0.72, z]; };

  // ---------- Pilarna och knapparna ----------
  const hit = [new Visare('skall'), new Visare('klibb')], ta = new Tassplats(vy, 'klibb', STOLPE[0] - 0.7, 0.02, STOLPE[1] + 0.6), knapp = knappover(vy, 'klibb', STOLPE[0], 3.1, STOLPE[1], 0.72), biter = new Tassplats(vy, 'skall', mur.klase[0] - 0.75, MUR.topp + 0.02, mur.klase[1] + 0.5, 'klick'), bett = knappover(vy, 'skall', mur.klase[0], MUR.topp + 1.9, mur.klase[1], 0.7);
  for (const v of hit) vy.rot.add(v.g);
  const stot = K.map(() => 9), hopp = [0, 0];
  let sug = 0, ata = 0;

  return {
    rita(bild, t, dt) {
      if (!nara(vy, BRUNN.z + 12, MUR.z1, 36, 16)) { rep.g.visible = false; return; }
      rep.g.visible = true;
      const L = H[liten], S = H[stor], leds = q.led !== null || q.mun;
      sug = mot(sug, leds ? 1 : 0, 3, dt);
      ata = q.mumsar > 0 ? ata + dt : 0;
      K.forEach((k, n) => {
        const d = q.djur[n], gang = klam(q.fart / 1.35, 0, 1.3), forst = n === 0;
        stot[n] += dt;
        // Den första sträcker sig efter dadlarna. De andra går och halvsover, var och en i sin takt.
        k.rita(vy, { gang, galopp: q.gatt / (1.75 * d.k) + n * 0.37, tugg: t * (forst && q.mumsar > 0 ? 2.4 : 0.8) + n * 2.3, lock: (forst ? 0.62 - 0.5 * sug : 0.7 + 0.12 * sin(t * 0.6 + n * 2)) + klam(1 - stot[n] / 0.5) * 0.4, hals: d.hals + (forst ? 0.3 * sug * (1 - klam(d.hals)) : 0), rap: klam(1 - stot[n] / 0.6) * 0.5 });
      });
      // Ett löst rep från var och en till grimman på den bakom.
      rep.borja();
      for (let n = 0; n < K.length - 1; n++) { const fram = K[n].b, bak = K[n + 1].b; fram.kropp.localToWorld(a.set(0, 0.2, -1)); bak.huvud.localToWorld(b.set(0, -0.12, 0.34)); rep.lagg(a, b, 0.22 + 0.05 * sin(t * 2 + n)); }
      rep.klar();

      // ---------- Dadlarna ----------
      if (q.led !== null) p.set(...q.klase);
      else if (q.mumsar > 0) { K[0].b.kake.getWorldPosition(mun); p.lerp(mun.setY(mun.y - 0.05), 1 - Math.exp(-dt * 7)); }
      else if (hypot(q.klase[0] - STOLPE[0], q.klase[2] - STOLPE[1]) < 0.01) p.copy(stolpklase);
      else p.lerp(mun.set(q.klase[0], 0.75, q.klase[2]), 1 - Math.exp(-dt * 9));
      klase.position.copy(p);
      klase.rotation.set(sin(t * 3.1) * 0.12 * sug, 0, sin(t * 2.7 + 1) * 0.14 * sug);
      klase.scale.setScalar(q.mumsar > 0 ? Math.max(0.001, 1 - mjuk(ata, 0.35, 1.5)) : q.nya > 0 ? 0.001 : Math.min(1, klase.scale.x + dt * 3));
      const f = bild.hundar[liten].f;
      munklase.visible = q.mun || q.uppe(L) || !vy.v.ben.has(1);
      if (q.mun) {
        bild.hundar[liten].hallning = { ...bild.hundar[liten].hallning, bar: true };
        f.huvud.localToWorld(mun.set(0, f.gap.position.y + 0.02, f.gap.position.z + 0.08));
        munklase.position.copy(mun);
        munklase.rotation.set(sin(t * 6) * 0.1, L.vinkel, 0);
      } else { munklase.position.set(mur.klase[0], MUR.topp + 0.86, mur.klase[1]); munklase.rotation.set(0, 0, 0.5); }

      // ---------- Vem som ska vart ----------
      ta.rita(t, dt, !S.ombord && q.led === null && !q.uppe(L) && q.nya <= 0 && hypot(S.x - STOLPE[0], S.z - STOLPE[1]) < 8 && !vy.v.ben.has(1), hypot(S.x - STOLPE[0], S.z - STOLPE[1]) < 2.4);
      const paVag = o.ritt.pa[liten] !== null && o.ritt.pa[liten]!.kamel >= q.forsta;
      knapp.rita(t, dt, !S.ombord && q.led === null && !q.uppe(L) && q.nya <= 0 && (paVag || hypot(S.x - STOLPE[0], S.z - STOLPE[1]) < 3.6) && !vy.v.ben.has(1), hypot(S.x - STOLPE[0], S.z - STOLPE[1]) < 2.4);
      const uppe = q.uppe(L) && !q.mun && !q.uppe(S);
      biter.rita(t, dt, uppe, hypot(L.x - mur.klase[0], L.z - mur.klase[1]) < 1.7);
      bett.rita(t, dt, uppe, hypot(L.x - mur.klase[0], L.z - mur.klase[1]) < 1.7);
      // Pilen står över nästa rygg, och till sist över muren.
      ([[0, liten, L, q.led !== null || paVag], [1, stor, S, q.led === null && q.uppe(L)]] as const).forEach(([n, i, h, vill]) => {
        const r = o.ritt.pa[i], nr = r && r.kamel >= q.forsta ? r.kamel - q.forsta - 1 : q.djur.length - 1, visa = vill && !q.uppe(h) && !h.bubbla && !vy.v.ben.has(1) && h.z < MUR.hylla.z0 + 8;
        const [x, y, z] = nr < 0 ? [MUR.x + 0.8, MUR.topp, klam(h.z - 0.6, MUR.z1 + 1, MUR.z0 - 1)] : paRyggen(q.djur[nr], 0);
        hopp[n] += dt;
        hit[n].g.position.set(x, y + 1.35 + sin(t * 3) * 0.09, z);
        hit[n].rita(t, dt, visa && (nr >= 0 || hypot(x - h.x, z - h.z) < 4.5), P);
      });
    },
    handelse(_v, h) {
      if (h.typ === 'oken:rygg' && h.nr! >= q.forsta) { stot[h.nr! - q.forsta] = 0; vy.puff(h.x, h.y - 0.1, h.z, '#f3d9b0', h.hund === stor ? 8 : 4, h.hund === stor ? 3 : 1.8); }
      else if (h.typ === 'oken:karavansteg' && q.fart > 1.8) vy.puff(h.x, 0.12, h.z, '#ffe0b0', 3, 1.8);
      else if (h.typ === 'oken:dadlar' || h.typ === 'oken:klasen') vy.puff(h.x, h.y, h.z, '#ffd97a', 8, 2.6);
      else if (h.typ === 'oken:dadelslapp') vy.puff(h.x, 0.2, h.z, '#e8b07c', 6, 2.2);
      else if (h.typ === 'oken:mumsar') vy.puff(h.x, 0.9, h.z, '#b85a24', 6, 2.4);
      else if (h.typ === 'oken:mumlar') vy.puff(h.x, h.y + 0.1, h.z, '#ffffff', 3, 1.4);
    },
  };
}
