import * as THREE from 'three';
import { HALSLAG } from '../../regler/kontor/halslag';
import { DRAPLATS, HJUL, HJULPLATS, SNORET } from '../../regler/kontor/hamstern';
import { boll, cyl, ihop, lada, pa, piller, ring, slump, svarv } from '../former';
import { Uppstig } from '../pilar';
import { VEMFARG } from '../ringar';
import { Rep } from '../slang';
import { mjuk, mot, nara, raknar, Tassplats, type Del, type Scen } from './del';
import { K, P, stall, type G, type V3 } from './form';
import { Hamsterfigur } from './hamsterfigur';
import { Samling } from './samling';

/** Hamstern i sitt hjul: snöret med fröet över metspöet, och gummisnodden från hjulets nav till hålslagaren. */
const { sin, cos, max } = Math, { x: X, y: Y, z: Z, r: R, djup: D } = HJUL, TRA = '#d8a56c', RAM = '#5fb0a4', SPETS: V3 = [-6.95, 4.45, -107.52], TRISSA: V3 = [SNORET.x, 4.55, -107.6], NAV: V3 = [X, Y, Z - D / 2 - 0.42];
/** Ett solrosfrö, randigt. */
const froform = (s = 1): G => ihop([pa(svarv([[0, -0.2], [0.07, -0.16], [0.13, -0.02], [0.1, 0.1], [0, 0.22]], (x, _y, z) => (sin(Math.atan2(x, z) * 6) > 0.1 ? '#4a4152' : '#fff6e2'), 26), 0, 0, 0, [0, 0, 0], [s, s, s * 0.7])]);

export function hamstern({ vy, pensel, k, liten, stor }: Scen): Del {
  const q = k.halslag, h = q.hamster, s = new Samling(0.045);
  // Hjulet är öppet framåt, så att de syns, och har ekrar på baksidan.
  const hjul = s.lagg(vy, [...[-1, 1].map((v) => pa(ring(R + 0.13, 0.1, RAM, P * 2, [8, 44]), 0, 0, (v * D) / 2)), ...Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * P * 2; return pa(lada(0.36, 0.09, D, i % 2 ? '#fff6e2' : '#f2dcb4', 0.04), sin(a) * (R + 0.09), -cos(a) * (R + 0.09), 0, [0, 0, a]); }),
    ...[0, 1, 2, 3].map((i) => pa(piller(0.075, R * 2, RAM), 0, 0, -D / 2, [0, 0, (i * P) / 4])), pa(cyl(0.3, 0.3, 0.26, K.gul, 24), 0, 0, -D / 2, [P / 2, 0, 0])], X, Y, Z);
  // Det lilla hjulet på axeln, där snodden sitter, och det likadana på hålslagaren.
  const remskiva = (): G[] => [pa(cyl(0.42, 0.42, 0.1, K.gul, 26), 0, 0, 0.1, [P / 2, 0, 0]), pa(cyl(0.42, 0.42, 0.1, K.gul, 26), 0, 0, -0.1, [P / 2, 0, 0]), pa(cyl(0.32, 0.32, 0.2, '#c98f2e', 22), 0, 0, 0, [P / 2, 0, 0]), pa(boll(0.1, K.mork, 10), 0.22, 0, 0.13)];
  const skivor = [s.lagg(vy, remskiva(), ...NAV), s.lagg(vy, remskiva(), 0, 0, 0)];
  // Stången som drar upp skänkeln, med kuggar längs ena sidan, och foten som den och remskivan sitter i.
  const fot = s.lagg(vy, [lada(0.5, 1.5, 0.5, K.mork, 0.12)], 0, 0, 0), stang = s.lagg(vy, [lada(0.2, 1.5, 0.2, K.metall, 0.05), ...Array.from({ length: 8 }, (_, i) => pa(lada(0.1, 0.09, 0.2, '#8b95a8', 0.02), -0.13, -0.62 + i * 0.18, 0)), pa(lada(0.9, 0.14, 0.24, K.metall, 0.05), 0.35, 0.72, 0)], 0, 0, 0);
  pensel.stort(Z,
    // Lådan med spån, stödet bakom hjulet, vattenflaskan och en liten stuga att sova i.
    pa(lada(3.9, 0.34, 2.1, RAM, 0.14), X, 0.16, Z - 0.1), ...Array.from({ length: 22 }, (_, i) => pa(boll(0.2, ['#f7dfae', '#eccb8d', '#fbeac6'][i % 3], 9), X + (slump(i) - 0.5) * 3.5, 0.33, Z - 0.1 + (slump(i, 2) - 0.5) * 1.8, [0, slump(i, 3) * 3, 0], [1.3, 0.42, 0.9])),
    ...[-1, 1].map((v) => pa(lada(0.24, 2.6, 0.2, '#4b9489', 0.07), X + v * 0.62, 1.2, NAV[2] + 0.24, [0, 0, v * 0.47])), pa(cyl(0.2, 0.2, 0.5, K.mork, 16), X, Y, NAV[2] + 0.2, [P / 2, 0, 0]),
    // Påsen med solrosfrön, precis under spetsen på metspöet.
    pa(svarv([[0, 0], [0.34, 0], [0.4, 0.2], [0.36, 0.5], [0.42, 0.66], [0.36, 0.64], [0.28, 0.5], [0, 0.5]], (_x, y) => (y > 0.16 && y < 0.36 ? '#fff6e2' : '#7fb8e8'), 26), SPETS[0], 0.3, SPETS[2] - 0.05), ...Array.from({ length: 9 }, (_, i) => stall(froform(0.7), SPETS[0] + sin(i * 2.4) * 0.17, 0.84 + (i % 3) * 0.03, SPETS[2] - 0.05 + cos(i * 2.4) * 0.17, i)),
    // Metspöet på sin stolpe.
    pa(piller(0.1, 4.2, TRA), -6.35, 2.3, -107.95), pa(ring(0.13, 0.05, K.rod), -6.35, 3.2, -107.95, [P / 2, 0, 0]), pa(piller(0.075, 1.5, '#b98350'), -6.42, 4.5, -107.72, [0, 0.12, P / 2 - 0.07]), pa(ring(0.09, 0.035, K.metall), SPETS[0] - 0.04, SPETS[1], SPETS[2]), pa(ring(0.12, 0.045, K.metall), TRISSA[0], TRISSA[1] - 0.04, TRISSA[2]));
  // En liten vattenflaska på stödet.
  pensel.stort(Z, pa(cyl(0.24, 0.24, 0.72, '#a9d8ee', 20), X - 1.72, 1.75, Z + 0.55), pa(svarv([[0.25, 0], [0.25, 0.1], [0.12, 0.2], [0, 0.2]], K.rod, 20), X - 1.72, 2.08, Z + 0.55), pa(piller(0.04, 0.4, K.metall), X - 1.6, 1.3, Z + 0.55, [0, 0, 0.5]), pa(piller(0.06, 1.5, RAM), X - 1.8, 0.95, Z + 0.4));
  const figur = new Hamsterfigur(s), bar = new THREE.Group();
  figur.g.rotation.y = P / 2;
  bar.add(figur.g);
  vy.rot.add(bar);
  const fro = s.lagg(vy, [froform(1.35)], ...SPETS, 0.025), handtag = s.lagg(vy, [pa(ring(0.26, 0.075, VEMFARG.klibb, P * 2, [8, 24]), 0, 0, 0), pa(boll(0.09, K.metall, 10), 0, 0.31, 0)], SNORET.x, 1.2, SNORET.z);
  s.bygg(vy, -110.5, 16);
  // Snöret i tre delar och snodden fram och tillbaka.
  const snore = [0, 1, 2].map(() => new Rep(0.03, 10)), snodd = [0, 1].map(() => new Rep(0.075, 16));
  for (const r of [...snore, ...snodd]) vy.rot.add(r.g), vy.bitar.push({ g: r.g, z: -110, d: 12 });
  vy.grepp.set('froet', () => ({ p: handtag.position.toArray(), r: 0.22, ut: 0.3 }));
  const hall = new Tassplats(vy, 'klibb', DRAPLATS[0], 0, DRAPLATS[1], 'hall'), in_ = new Uppstig(vy.rot, 'skall'), a = new THREE.Vector3(), b = new THREE.Vector3();
  let kvar = +(q.slagna < 2), imun = 0, stracker = 0, tugg = 0, radd = 0, spring = 0, svans = 0, avslagen = +h.av;
  return { rita(_, t, dt) {
    if (!nara(vy, -103, -124)) return void ((hall.g.visible = false), in_.rita(t, dt, null, false));
    const H = vy.v.hundar, haller = H[stor].fast === 'froet', v = h.vinkeln(false);
    hjul.rotation.z = -h.varv;
    skivor.forEach((m) => (m.rotation.z = -h.varv * 1.6));
    bar.position.set(X + sin(v) * R, Y - cos(v) * R, Z - 0.02);
    bar.rotation.z = v;
    spring = mot(spring, h.fart > 0.12 && h.runt < 0 ? 1 : 0, 9, dt);
    stracker = mot(stracker, h.fro > 0.75 ? 0.35 + 0.65 * h.nara : 0, 8, dt);
    tugg = mot(tugg, +(h.tuggar > 0 && spring < 0.4), 8, dt);
    radd = mot(radd, +(h.runt >= 0 || (h.av && h.fart > 0.1)), 9, dt);
    figur.rita(t, dt, h.varv, { spring, stracker, tuggar: tugg, radd, fron: h.fron });
    // Fröet dinglar framför nosen. När den har fått tag i det är snöret tomt en stund.
    svans += dt * (2 + 3 * h.fro);
    const fy = 0.82 + h.fro * 0.62;
    // Det äts upp i ett par tuggor, och ett nytt växer fram.
    kvar = mot(kvar, +(h.tuggar <= 0 && q.slagna < 2), 14, dt);
    fro.visible = kvar > 0.03;
    fro.scale.setScalar(Math.max(0.01, kvar));
    fro.position.set(SPETS[0] - 0.16 * h.fro * h.nara + sin(svans) * 0.05 * h.fro, fy, SPETS[2] - 0.05);
    fro.rotation.z = P + sin(svans * 1.3) * 0.16 * h.fro;
    // Hon tar handtaget i munnen och backar, och då följer snöret med.
    imun = mot(imun, +haller, haller ? 12 : 7, dt);
    handtag.position.set(SNORET.x, 1.25 + sin(t * 2) * 0.015, SNORET.z).lerp(vy.munnar[stor], imun);
    snore[0].satt(a.copy(handtag.position).setY(handtag.position.y + 0.36), b.set(...TRISSA), 0.02);
    snore[1].satt(a.set(...TRISSA), b.set(...SPETS), 0.03);
    snore[2].satt(a.set(...SPETS), b.copy(fro.position).setY(fy + 0.24), 0.04 * (1 - h.fro));
    // Snodden sitter i hjulet på hålslagarens bakre hörn och tänjs ut när den rullar framåt.
    const mx = -HALSLAG.b / 2 - 0.05, mz = q.z + 1.78, my = 1.72;
    skivor[1].position.set(mx - 0.38, my, mz);
    skivor[1].rotation.y = 0;
    fot.position.set(mx, 0.98, mz);
    stang.position.set(mx + 0.02, 1.2 + q.dragen * 0.78, mz - 0.18);
    // Går den av smäller den tillbaka till hjulet.
    avslagen = raknar(avslagen, h.av, dt, 0.2);
    snodd.forEach((r, i) => {
      r.g.visible = avslagen < 1;
      const o = i ? -0.33 : 0.33, darr = h.fart * sin(t * 30 + i * 2) * 0.02;
      if (avslagen < 1) r.satt(a.set(NAV[0], NAV[1] + o, NAV[2]), b.set(mx - 0.38, my + o + darr, mz).lerp(a, 0.96 * mjuk(avslagen)), 0.12 * (1 - h.fart) + 0.5 * avslagen * (1 - avslagen));
    });
    const E = H[liten], S = H[stor];
    hall.g.visible = true;
    hall.rita(t, dt, !q.klar && q.slagna < 2 && S.z < -98, Math.hypot(S.x - DRAPLATS[0], S.z - DRAPLATS[1]) < 1.2, haller, q.dragen);
    in_.rita(t, dt, q.slagna === 2 && !q.klar && q.plats[liten] === '' && !E.ombord ? [HJULPLATS[0], HJULPLATS[1]] : null, Math.hypot(E.x - HJULPLATS[0], E.z - HJULPLATS[1]) < 1.3);
  }, handelse(vy_, e) {
    const w = vy_.varld;
    if (!w) return;
    if (e.typ === 'kontor:nafsar') { w.puff(e.x, e.y, e.z + 0.6, '#fff6e2', 4, 1.2); for (let i = 0; i < 6; i++) w.kasta(e.x, e.y, e.z + 0.5, (slump(i) - 0.5) * 2, 1 + slump(i, 2) * 2, slump(i, 3) * 2, i % 2 ? '#4a4152' : '#fff6e2', 0.7); }
    if (e.typ === 'kontor:runt') for (let i = 0; i < 10; i++) w.kasta(X + (slump(i) - 0.5) * 2, 0.6, Z + 0.6, (slump(i, 2) - 0.5) * 4, 2 + slump(i, 3) * 3, slump(i, 4) * 2, i % 2 ? '#f7dfae' : '#eccb8d', 1);
    if (e.typ === 'kontor:snodden') { vy_.stot(0.4); for (let i = 0; i < 9; i++) { const f = i / 8; w.kasta(X + f * 4.8, 2.2, NAV[2] - f * 3.2, (slump(i) - 0.5) * 5, max(1, slump(i, 2) * 5), 2, VEMFARG.klibb, 1); } }
  } };
}
