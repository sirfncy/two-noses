import * as THREE from 'three';
import { DRIVA, OKEN } from '../../varldar/oknen';
import { boll, brada, farga, ihop, kantad, pa, piller, prick, ring, ror, slump } from '../former';
import { Samling } from '../kontor/samling';
import { snitt } from '../kontor/snitt';
import { Visare } from '../pilar';
import { VEMFARG } from '../ringar';
import { darr, klam, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { F, STEN } from './farg';
import { kruka, mjukdjur, P, skev, sten, type G } from './form';
import { flytta, skarm } from './stilla';

/** Skalbaggens boll, stor som ett hus, och den gamla muren som sanden har blåst upp emot. Skalbaggen balanserar ovanpå och pekar vart den vill. */
const { sin, cos } = Math, D = OKEN.boll, MURZ = DRIVA.kron - 0.4;

/** Skalbaggen: blank som en ädelsten, med rygg i lapis och turkos och ett horn av guld. Den tittar åt +z. */
export function baggen(s: Samling) {
  const g = new THREE.Group(), kropp = new THREE.Group();
  g.add(kropp);
  kropp.add(s.sak([
    mjukdjur([[[0, 0.3, -0.12], [0, 0.32, 0.1], 0.27, 0.25, 0.1], [[0, 0.3, 0.32], [0, 0.29, 0.36], 0.19, 0.17, 0.06]], 0.06, (x, y, z) => (z > 0.24 ? F.turkos : y < 0.16 ? '#1b2f63' : Math.abs(x) < 0.022 ? '#1b2f63' : z > 0.12 ? F.turkosljus : F.lapisljus)),
    kantad(ror([[0, 0.38, 0.46], [0, 0.48, 0.6], [0, 0.66, 0.62]], 0.045, F.guld, 8, 7), 0.8),
    ...[-1, 1].flatMap((x) => [kantad(pa(boll(0.105, '#fffdf4', 10), x * 0.13, 0.42, 0.42, [0, x * 0.35, 0], [0.9, 1.1, 0.85]), 0.6), kantad(pa(boll(0.056, '#20131b', 8), x * 0.145, 0.42, 0.5), 0), kantad(pa(boll(0.018, '#fffdf4', 5), x * 0.13, 0.45, 0.545), 0)]),
    ...[-1, 1].flatMap((x) => [0, 1, 2].map((i) => kantad(pa(prick(new THREE.Vector3(x * 0.15, 0.5 - i * 0.035, 0.02 - i * 0.12), new THREE.Vector3(x * 0.5, 1, -i * 0.3).normalize(), 0.035, F.guldljus), 0, 0, 0), 0.3))),
  ]));
  const ben = [-1, 1].flatMap((x) => [0.26, 0.02, -0.24].map((z, i) => { const b = s.sak([kantad(ror([[0, 0, 0], [x * 0.2, 0.06, 0], [x * 0.33, -0.16, 0.02]], 0.035, '#1b2f63', 8, 6), 0.7), kantad(pa(boll(0.05, '#1b2f63', 7), x * 0.34, -0.18, 0.03), 0.7)]); b.position.set(x * 0.17, 0.2, z); kropp.add(b); return { b, x, i }; }));
  const vingar = [-1, 1].map((x) => { const v = s.sak(kantad(pa(farga(new THREE.SphereGeometry(0.3, 12, 8), '#fff3d8'), x * 0.26, 0, -0.1, [0, x * 0.5, x * 0.2], [1.2, 0.1, 0.62]), 0.5)); v.position.set(x * 0.08, 0.52, -0.02); kropp.add(v); return { v, x }; });
  return { g, kropp, ben, vingar };
}
/** Bollen: hoprullad sand och halm, med saker som har fastnat och två band som säger att det krävs två. */
function bollform(r: number): G {
  const ut: G[] = [kantad(farga(skev(new THREE.IcosahedronGeometry(r, 9), 0.13, 4), (x, y, z) => { const n = sin(x * 2.3 + z) * sin(y * 2.9 - x) * 0.5 + sin(z * 3.7 + y * 1.3) * 0.5; return n > 0.42 ? '#d99a5c' : n < -0.45 ? '#a96a3a' : n > 0.1 ? '#c78550' : '#bb7845'; }))];
  for (const [x, vem] of [[-0.78, 'skall'], [0.78, 'klibb']] as const) {
    const R = Math.sqrt(r * r - x * x) + 0.03;
    ut.push(kantad(pa(ring(R, 0.17, VEMFARG[vem], P * 2, [7, 60]), x, 0, 0, [0, P / 2, 0], [1, 1, 1]), 0.6));
    for (let i = 0; i < 20; i++) { const a = (i / 20) * P * 2; ut.push(kantad(pa(boll(0.085, '#fffaf0', 7), x, sin(a) * (R + 0.15), cos(a) * (R + 0.15)), 0.3)); }
  }
  // Halm, stenar, en skärva och en fjäder.
  const pa_ = (g: G, a: number, b: number, ut_ = 0) => { const n = new THREE.Vector3(cos(b) * sin(a), sin(b), cos(b) * cos(a)), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), e = new THREE.Euler().setFromQuaternion(q); ut.push(flytta(kantad(g, 0.6), n.x * (r + ut_), n.y * (r + ut_), n.z * (r + ut_), [e.x, e.y, e.z])); };
  for (let i = 0; i < 34; i++) { const a = i * 2.4, b = Math.asin(1 - (2 * (i + 0.5)) / 34); if (Math.abs(cos(b) * sin(a) * r) > 1.05 || Math.abs(cos(b) * sin(a) * r) < 0.45) pa_(pa(piller(0.028, 0.5, i % 2 ? '#f3cf6b' : '#e0b04c'), 0, 0.03, 0, [P / 2 - 0.12, 0, slump(i, 3) * 3]), a, b); }
  for (const [i, [a, b]] of ([[1.7, 0.4], [-1.6, -0.3], [2.6, -0.6], [-2.2, 0.7], [0.1, 1.2], [3.1, 0.1], [0.05, -1.1]] as const).entries()) pa_(pa(boll(0.15 + slump(i, 1) * 0.1, i % 2 ? STEN.mellan : '#cdb6a0', 8), 0, 0.02, 0, [0, i, 0], [1.2, 0.7, 1]), a, b);
  pa_(kruka(0.26, 0.6, F.korall, F.vit, 'vag', false).translate(0, -0.2, 0), -1.35, 0.25);
  return ihop(ut);
}

export function bollen(s: Scen): Del {
  const { vy, o, liten, stor } = s, q = o.boll, H = vy.v.hundar, LUFT = snitt('', 'okenmur');
  // Muren: stora block i två varv. Till vänster har den rasat, och där är sanden lägre.
  const mur: G[] = [];
  for (let i = 0; i < 7; i++) { const x = 5.7 + i * 1.42, sned = slump(i, 2) * 0.06 - 0.03; mur.push(flytta(sten(1.4, 1.72, 0.86, i), x, -0.05, MURZ, [0, sned, 0]), flytta(sten(1.4, 1.74, 0.8, i + 9, ['#ffe9c4', '#eec795']), x, 1.67, MURZ, [0, -sned, 0])); }
  mur.push(flytta(sten(1.3, 2.3, 0.84, 21), 4.35, -0.1, MURZ, [0, 0.04, 0.03]), flytta(sten(1.1, 1.0, 0.8, 22), 3.1, -0.1, MURZ - 0.05, [0, -0.1, -0.05]), flytta(sten(0.9, 0.7, 0.7, 23), 2.2, -0.12, MURZ - 0.9, [0.1, 0.5, 0.15]));
  for (const [i, x] of [6.6, 9.1, 11.8].entries()) mur.push(flytta(kantad(farga(brada(1.05, 0.2, 0.06, F.lapis), [F.lapis, F.turkos, F.korall][i])), x, 2.9, MURZ + 0.42));
  skarm(vy, MURZ, 3, mur, 0.05, LUFT);

  const rull = new THREE.Group(), form = new Samling(0.05), bag = baggen(form);
  rull.add(form.sak(bollform(D.r)));
  vy.rot.add(rull, bag.g);
  form.bygg(vy, D.z - 7, 22);
  const tass = [new Tassplats(vy, 'skall', 0, 0, 0), new Tassplats(vy, 'klibb', 0, 0, 0)], pilar = [new Visare('skall'), new Visare('klibb')];
  vy.rot.add(...pilar.map((p) => p.g));
  let takt = 0, tryck = 0, flyger = 0;

  return {
    rita(_b, t, dt) {
      if (!nara(vy, D.z + 6, D.slut, 26, 14)) { pilar.forEach((p) => (p.g.visible = false)); return; }
      const y = q.y + D.r, langt = Math.min(...H.map((h) => Math.hypot(h.x - D.x, h.z - q.z))), ligger = q.lage === 'ligger', ensam = q.trycker[0] !== q.trycker[1];
      tryck = mot(tryck, +ensam, 6, dt);
      rull.position.set(D.x + sin(t * 23) * 0.02 * tryck, y - (q.lage === 'framme' ? darr(q.tid, 14, 5) * 0.16 : 0), q.z);
      rull.rotation.x = -q.rullat / D.r - tryck * 0.03 * (0.5 + 0.5 * sin(t * 9));
      const z = q.z + D.r * 0.9 + 0.62;
      tass.forEach((k, n) => { k.g.position.set(D.x + (n ? 0.78 : -0.78), q.mark(z) + 0.04, z); k.g.rotation.x = z < D.fot && z > D.kron ? Math.atan((D.topp / (D.fot - D.kron))) : 0; k.rita(t, dt, ligger && langt < 9 && !q.trycker[n ? stor : liten], false); });
      // Båda på plats: tryck framåt.
      pilar.forEach((p, n) => { p.g.visible = true; p.g.position.set(D.x + (n ? 0.62 : -0.62), y + D.r + 1.6, q.z + 0.4); p.rita(t, dt, ligger && langt < 7 && !(q.trycker[0] && q.trycker[1]), 0); });
      // Skalbaggen går baklänges ovanpå när bollen rullar, flyger över muren när den faller och landar på krönet.
      const rullar = q.trycker[0] && q.trycker[1];
      takt += dt * (rullar ? 15 : 0);
      flyger = mot(flyger, q.lage === 'faller' ? 1 : 0, 7, dt);
      const over = q.lage === 'framme' ? mjuk(q.tid, 0.4, 1.3) : 0, glad = ligger && langt < 7, hopp = Math.abs(sin(t * (q.lage === 'framme' ? 7 : 5))) * (glad || (q.lage === 'framme' && q.tid < 6) ? 0.22 : 0.0);
      const luft = q.lage === 'faller' ? 1 : q.lage === 'framme' ? 1 - over : 0;
      bag.g.position.set(D.x + (13.1 - D.x) * over, (q.lage === 'ligger' ? y + D.r - 0.06 : D.topp + D.r * 2 * (1 - over) + 0.05 + sin(over * P) * 1.2) + hopp + luft * 0.5, (q.lage === 'ligger' ? q.z : D.kron) + (MURZ - D.kron) * over);
      bag.g.rotation.y = ligger ? (glad ? 0.25 * sin(t * 2) : sin(t * 0.7) * 0.8) : 0.3;
      bag.kropp.rotation.set(-0.12 - tryck * 0.2 + sin(takt) * 0.05, 0, sin(t * 7) * 0.08 * (hopp > 0 ? 1 : 0));
      for (const { b, x, i } of bag.ben) b.rotation.set(sin(takt + i * 2.1 + (x > 0 ? P : 0)) * 0.6, 0, glad && i === 0 ? x * (0.9 + 0.5 * sin(t * 8 + x)) : 0);
      for (const { v, x } of bag.vingar) v.rotation.set(0, 0, x * (luft > 0.05 ? 0.25 + sin(t * 47) * 0.7 : -0.35)), v.scale.setScalar(0.25 + 0.75 * klam(luft * 3));
    },
    handelse(_v, h) {
      if (h.typ === 'oken:bollrullar') for (const k of [-1, 1]) vy.puff(h.x + k * 0.8, q.y + 0.1, h.z + 1.2, '#f6cf98', 4, 2.2);
      if (h.typ === 'oken:bollstretar') vy.puff(h.x, 1.4, h.z + 0.4, '#cfeaff', 3, 2.4);
      if (h.typ === 'oken:bollover') vy.puff(h.x, h.y, h.z, '#f6cf98', 14, 4);
      if (h.typ === 'oken:bollduns') for (const k of [-1, 0, 1]) vy.puff(h.x + k * 1.3, 0.3, h.z + 0.6, '#f6cf98', 16, 6);
    },
  };
}
