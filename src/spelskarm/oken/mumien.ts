import * as THREE from 'three';
import { GRAVKISTOR, GRAVKRUKOR, GULDHOG, OKEN, PYRAMID } from '../../varldar/oknen';
import { benform, boll, brada, cyl, farga, ihop, kantad, pa, prick, ring, ror, slump, svarv } from '../former';
import { glans } from '../kontor/guldbandet';
import { Samling } from '../kontor/samling';
import { blanda, darr, fjader, klam, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { F } from './farg';
import { kruka, P, type G, type V3 } from './form';
import { malfarg, malhund } from './malning';
import { lykta } from './oasen';
import { bildvagg, VAGGX } from './pyramiden';
import { GULDSNITT, skarm, skugglos } from './stilla';
import { block, lys } from './tempel';

/**
 * Mumiens gång. En rund och sömnig mumie i nattmössa och tofflor går fram och tillbaka med sin lykta och jämför allt med bilden på väggen:
 * en liten hund som står på en stor hunds rygg. Gör hundarna likadant vaknar bilden, och mumien nickar nöjt och lyfter på locket till kistan.
 */
const { sin, cos } = Math, G0 = PYRAMID.golv, D = OKEN.mumie, LINDA = ['#fdf3dc', '#efdfbd', '#f7eace', '#e6d3ab'];
/** Något inlindat: varje varv är en liten vulst, och varven ligger lite på sned. `prof` är [höjd, radie] nerifrån och upp. */
function lindad(prof: readonly (readonly [number, number])[], varv: number, fro = 0, sned = 0.05, n = 24): G {
  const y0 = prof[0][0], y1 = prof[prof.length - 1][0], h = (y1 - y0) / varv, rader: [number, number][] = [[0.01, y0]];
  const vid = (y: number) => { let i = 0; while (i < prof.length - 2 && y > prof[i + 1][0]) i++; const [a, b] = [prof[i], prof[i + 1]], f = klam((y - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * f; };
  for (let i = 0; i < varv; i++) { const a = y0 + h * i; for (const [f, ut] of [[0.03, 0], [0.16, 0.017], [0.84, 0.017], [0.97, 0]]) rader.push([Math.max(0.012, vid(a + h * f) + ut), a + h * f]); }
  rader.push([0.01, y1]);
  const g = svarv(rader, (_x, y) => LINDA[(Math.floor((y - y0) / h - 1e-4) + fro + 8) % 4], n), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = Math.min(1, (y - y0) / h, (y1 - y) / h); p.setY(i, y + sin(Math.atan2(p.getX(i), p.getZ(i)) + y * 2.4 + fro) * sned * Math.max(0, k)); }
  // Tunna linjer: skåran mellan två varv ska synas, men inte bli ett svart streck.
  return kantad(g, 0.42);
}
/** Nattmössan: en strut som viker sig åt sidan, med stjärnor och en boll i spetsen. */
function mossa(): G[] {
  const h = 1.0, vik = (x: number, y: number, z: number): V3 => { const f = klam(y / h); return [x + f * f * 0.5, y - f * f * 0.42, z - f * 0.1]; };
  const g = svarv(Array.from({ length: 11 }, (_, i) => [0.43 * (1 - i / 10) ** 0.85 + 0.035, (i / 10) * h] as [number, number]), (_x, y) => (Math.floor(y * 7) % 2 ? '#4468cf' : '#2f4fb0'), 18), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...vik(p.getX(i), p.getY(i), p.getZ(i)));
  return [
    kantad(g), kantad(pa(ring(0.43, 0.075, '#fff6e4', P * 2, [8, 26]), 0, 0.03, 0, [P / 2, 0, 0])), kantad(pa(boll(0.13, '#fff6e4', 12), ...vik(0, h, 0))),
    ...[[0.5, 0.24], [-0.5, 0.36], [0.1, 0.5], [-1.2, 0.2], [1.3, 0.34]].map(([a, y]) => { const r = 0.43 * (1 - y / h) ** 0.85 + 0.05, q = new THREE.Vector3(sin(a), 0.42, cos(a)); return kantad(prick(new THREE.Vector3(...vik(sin(a) * r, y, cos(a) * r)), q, 0.045, F.guld), 0.3); }),
  ];
}
/** En stående kista i form av en hund med korslagda tassar, målad i guld och blått. */
function gravkista(f: string, f2: string): G {
  const h = 3.4, prof: [number, number][] = [[0.01, 0], [0.62, 0], [0.66, 0.14], [0.6, 0.2], [0.72, 1.0], [0.92, 2.0], [0.9, 2.3], [0.62, 2.55], [0.64, 2.75], [0.66, 3.0], [0.5, 3.28], [0.2, h], [0.01, h]];
  const g = svarv(prof, (_x, y) => (y < 0.2 ? F.guldmork : y < 2.32 ? (Math.floor(y * 4.2) % 2 ? f : y < 1.0 ? f : F.guld) : F.guld), 26), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * 0.72);
  const ut: G[] = [kantad(g)];
  // Randig huvudduk, öron, ögon och nos.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) ut.push(kantad(pa(farga(brada(0.24, 0.13, 0.5, '#fff'), i % 2 ? F.guld : f), s * 0.62, 2.32 + i * 0.15, 0.12, [0, 0, s * 0.1]), 0.6));
    ut.push(kantad(pa(farga(new THREE.ConeGeometry(0.17, 0.42, 8), f), s * 0.36, 3.42, 0, [0, 0, -s * 0.3], [1, 1, 0.6]), 0.8));
    ut.push(kantad(pa(boll(0.1, '#fff8e4', 10), s * 0.2, 2.93, 0.42, [0, s * 0.3, 0], [1.2, 0.8, 0.5]), 0.4), kantad(pa(boll(0.055, '#2b1f3a', 8), s * 0.2, 2.93, 0.47, [0, s * 0.3, 0], [1, 1, 0.5]), 0));
    ut.push(kantad(ror([[s * 0.08, 2.94, 0.48], [s * 0.2, 3.03, 0.46], [s * 0.34, 2.97, 0.4], [s * 0.46, 2.92, 0.3]], 0.026, F.lapis, 10, 5), 0.3));
    // Tassarna i kors över bröstet, och i dem en krok och ett ben.
    ut.push(kantad(ror([[s * 0.8, 1.95, 0.32], [s * 0.45, 1.72, 0.62], [-s * 0.18, 1.9, 0.68]], 0.13, F.guldljus, 14, 8)), kantad(pa(boll(0.16, F.guldljus, 10), -s * 0.2, 1.92, 0.68)));
  }
  ut.push(kantad(pa(boll(0.17, F.guldljus, 12), 0, 2.74, 0.5, [0, 0, 0], [1.1, 0.8, 0.9])), kantad(pa(boll(0.07, '#2b1f3a', 8), 0, 2.8, 0.66, [0, 0, 0], [1.2, 0.8, 0.7]), 0.4));
  for (const [y, r, ff] of [[1.35, 0.8, f2], [1.12, 0.755, F.guld], [0.86, 0.715, f2], [0.6, 0.685, F.guld]] as const) ut.push(kantad(pa(ring(r, 0.05, ff, P * 2, [6, 34]), 0, y, 0, [P / 2, 0, 0], [1, 0.74, 1]), 0.4));
  return ihop(ut);
}
/** En hög med guldmynt, bägare och en krona på toppen. */
function guldhog(r: number, h: number): G {
  const ut: G[] = [], ytan = (q: number) => h * (1 - q * q) ** 0.8;
  const kulle = svarv(Array.from({ length: 9 }, (_, i) => { const q = 1 - i / 8; return [Math.max(0.01, q * r * 0.97), ytan(q * 0.99) * 0.94] as [number, number]; }), (_x, y) => (Math.floor(y * 13) % 2 ? '#e8a52c' : '#f7bd3c'), 26);
  ut.push(kantad(kulle));
  for (let i = 0; i < 62; i++) {
    const q = Math.sqrt(slump(i, 2)) * 0.98, a = i * 2.4, x = sin(a) * q * r, z = cos(a) * q * r;
    ut.push(kantad(pa(farga(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 9), i % 4 ? (i % 3 ? F.guld : '#ffd566') : F.guldmork), x, ytan(q) + 0.02, z, [cos(a) * (0.3 + q * 0.7) + (slump(i, 7) - 0.5) * 0.7, slump(i, 4) * 6, -sin(a) * (0.3 + q * 0.7)]), 0.45));
  }
  for (const [x, z, f] of [[0.5, 0.62, F.korall], [-0.42, 0.8, F.turkos], [0.86, 0.1, F.lapisljus], [-0.75, 0.3, F.rosa]] as const) { const q = Math.hypot(x, z) / r; ut.push(kantad(pa(farga(new THREE.OctahedronGeometry(0.13), f), x, ytan(q) + 0.08, z, [0.5, x * 3, 0.4]), 0.6)); }
  ut.push(kantad(pa(svarv([[0.01, 0.02], [0.16, 0], [0.05, 0.07], [0.05, 0.2], [0.17, 0.3], [0.19, 0.46], [0.15, 0.46], [0.01, 0.32]], F.guldljus, 14), -0.2, h * 0.98, 0.1, [0.25, 0, 0.35])), kantad(pa(ring(0.23, 0.05, F.guld, P * 2, [6, 22]), 0.42, h * 0.93, 0.12, [P / 2 - 0.3, 0.3, 0])), ...Array.from({ length: 6 }, (_, i) => kantad(pa(farga(new THREE.ConeGeometry(0.06, 0.17, 5), F.guld), 0.42 + sin(i * 1.047) * 0.23, h * 0.93 + 0.1, 0.12 + cos(i * 1.047) * 0.23), 0.6)));
  return ihop(ut);
}

export function mumien({ vy, o, stor, fast }: Scen): Del {
  const M = o.mumie, H = vy.v.hundar, Z = PYRAMID.bildvagg, X0 = -VAGGX, X1 = 1.6, B = X1 - X0, VH = 9, mitt = (X0 + X1) / 2, FZ = Z + 0.62;
  // ---------- Väggen med bilden ----------
  const vagg: G[] = [pa(block(B, VH, 1.2), mitt, G0, Z), kantad(pa(farga(brada(B + 0.5, 0.5, 1.7, '#fff'), F.lapis), mitt, G0 + VH + 0.2, Z)), kantad(pa(farga(brada(B + 0.6, 0.16, 1.86, '#fff'), F.guld), mitt, G0 + VH + 0.5, Z), 0.5), kantad(pa(farga(brada(B + 0.5, 0.13, 1.8, '#fff'), F.guld), mitt, G0 + VH - 0.06, Z), 0.5)];
  vagg.push(kantad(pa(farga(brada(0.62, VH, 1.5, '#fff'), F.lapis), X1 - 0.1, G0 + VH / 2, Z)), ...[-0.28, 0.28].map((x) => kantad(pa(farga(brada(0.13, VH, 1.62, '#fff'), F.guld), X1 - 0.1 + x, G0 + VH / 2, Z), 0.5)));
  skarm(vy, Z, 4, vagg, 0.05, bildvagg, false);
  // Bilden i sin ram av guld: marken, solen och de två hundarna.
  const [bx, by] = D.bild, mal = malfarg(), bild = new Samling(0.035);
  mal.iris.value = bildvagg.iris.value;
  bild.lagg(vy, [
    kantad(pa(farga(brada(4.7, 3.7, 0.12, '#fff'), '#23456e'), 0, 0, 0)), ...[-1, 1].flatMap((k) => [kantad(pa(farga(brada(0.24, 4.0, 0.26, '#fff'), F.guld), k * 2.42, 0, 0.05)), kantad(pa(farga(brada(5.08, 0.24, 0.26, '#fff'), F.guld), 0, k * 1.94, 0.05)), kantad(pa(farga(brada(0.09, 3.6, 0.2, '#fff'), F.korall), k * 2.2, 0, 0.06), 0.4)]),
    ...[-1, 1].flatMap((a) => [-1, 1].map((b) => kantad(pa(farga(new THREE.CylinderGeometry(0.26, 0.26, 0.34, 16).rotateX(P / 2), F.guldljus), a * 2.42, b * 1.94, 0.06), 0.8))), kantad(pa(farga(brada(4.3, 0.34, 0.16, '#fff'), '#b57a45'), 0, -1.62, 0.04), 0.5),
    kantad(pa(farga(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 26).rotateX(P / 2), F.guld), 1.5, 1.12, 0.09), 0.6), ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * P * 2; return kantad(pa(farga(new THREE.ConeGeometry(0.06, 0.2, 5), F.guldljus), 1.5 + sin(a) * 0.54, 1.12 + cos(a) * 0.54, 0.09, [0, 0, -a]), 0.5); }),
  ], bx, by, FZ);
  const FOT = by - 1.45, djur = [malhund(bild, false), malhund(bild, true)];
  djur.forEach((f, n) => { f.g.position.set(bx - 0.28 - (n ? 0 : 0.05), FOT + (n ? 0 : 1.24 * 0.96), FZ + 0.17 + (n ? 0 : 0.03)); f.g.scale.setScalar(0.96); vy.rot.add(f.g); });
  bild.bygg(vy, Z, 4, mal);
  skugglos(vy);
  const sken = glans('#ffd46a', 4.2, 0.26), kistsken = glans('#ffd46a', 1.7, 0.7), lyktsken = glans('#ffb84a', 0.95, 0.85);
  vy.rot.add(lyktsken);
  vy.lagg(sken, bx, by, FZ + 0.5);
  vy.lagg(kistsken, D.kista[0], G0 + 0.8, D.kista[1] + 0.1);
  const marke = new Tassplats(vy, 'alla', D.marke[0], G0 + 0.02, D.marke[1], null, 1, 1.75);
  fast.guld.lagg(kantad(pa(ring(1.32, 0.05, F.guld, P * 2, [6, 40]), 0, 0.02, 0, [P / 2, 0, 0]), 0.4), D.marke[0], G0, D.marke[1]);

  // ---------- Mumien ----------
  const s = new Samling(0.045), rot = new THREE.Group(), kropp = new THREE.Group(), huvud = new THREE.Group(), lyktan = new THREE.Group();
  kropp.add(s.sak(lindad([[0.14, 0.34], [0.32, 0.56], [0.62, 0.62], [0.92, 0.55], [1.12, 0.42], [1.2, 0.34]], 9)));
  huvud.position.set(0, 1.12, 0.02);
  huvud.add(s.sak([
    lindad([[0, 0.3], [0.12, 0.44], [0.32, 0.49], [0.52, 0.45], [0.68, 0.3], [0.74, 0.12]], 6, 2, 0.04), ...[-1, 1].map((k) => kantad(pa(farga(new THREE.SphereGeometry(0.17, 12, 10), LINDA[k > 0 ? 1 : 2]), k * 0.42, 0.56, -0.02, [0, 0, -k * 0.55], [0.72, 1.35, 0.62]))),
    // Öppningen i lindorna, där ögonen lyser.
    kantad(pa(farga(new THREE.SphereGeometry(0.34, 20, 12), '#4a3563'), 0, 0.33, 0.235, [0, 0, 0], [1.12, 0.56, 0.85]), 0.6),
  ]));
  const ogon = [-1, 1].map((k) => {
    const g = new THREE.Group(), lock = s.sak(kantad(farga(new THREE.SphereGeometry(0.142, 14, 8, 0, P * 2, 0, P / 2), '#ecd9b1'), 0.5));
    g.add(s.sak([kantad(boll(0.13, '#fff3b0', 14), 0.4), kantad(pa(boll(0.066, '#33233a', 10), -k * 0.02, -0.02, 0.085), 0), kantad(pa(boll(0.022, '#ffffff', 6), -k * 0.02 + 0.03, 0.012, 0.142), 0)]), lock);
    g.position.set(k * 0.17, 0.35, 0.41);
    huvud.add(g);
    return lock;
  });
  const mun = s.sak(kantad(pa(farga(new THREE.SphereGeometry(0.1, 12, 9), '#7a2d45'), 0, 0, 0, [0, 0, 0], [1, 1, 0.45]), 0.5)), luva = new THREE.Group();
  mun.position.set(0, 0.11, 0.43);
  luva.position.set(0, 0.6, -0.04);
  luva.rotation.set(-0.12, 0, 0);
  luva.add(s.sak(mossa()));
  huvud.add(mun, luva);
  const armar = [-1, 1].map((k) => {
    const g = new THREE.Group();
    g.add(s.sak([pa(lindad([[-0.58, 0.115], [-0.3, 0.135], [0.04, 0.15]], 5, k + 2, 0.03, 14), 0, 0, 0), kantad(pa(boll(0.145, LINDA[1], 12), 0, -0.6, 0))]));
    g.position.set(k * 0.5, 1.0, 0.06);
    kropp.add(g);
    return g;
  });
  // Lyktan hänger i en pinne som den håller framför sig.
  const pinne = s.sak([kantad(ror([[0, -0.6, -0.1], [0, -0.6, 0.35], [0, -0.52, 0.74], [0, -0.36, 0.86]], 0.035, '#9a6a42', 16, 7))]);
  lyktan.position.set(0, -0.36, 0.86);
  lyktan.add(s.sak([pa(lykta('#ffb84a', 1.55), 0, -0.52, 0)]));
  armar[1].add(pinne, lyktan);
  const fotter = [-1, 1].map((k) => { const f = s.sak([kantad(pa(boll(0.2, F.korall, 14), 0, 0.1, 0.1, [0, 0, 0], [0.86, 0.62, 1.4])), kantad(pa(ring(0.13, 0.05, '#fff6e4', P * 2, [7, 18]), 0, 0.2, -0.03, [P / 2, 0, 0])), kantad(pa(boll(0.065, '#fff6e4', 9), 0, 0.24, 0.24), 0.7)]); f.position.set(k * 0.24, 0, 0); rot.add(f); return f; });
  // En lös linda släpar efter.
  const slap: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.add(s.sak(kantad(pa(farga(brada(0.17, 0.035, 0.36, '#fff'), LINDA[i % 2]), 0, 0, -0.17), 0.5))); (slap[i - 1] ?? kropp).add(g); g.position.set(0, i ? 0 : 0.34, i ? -0.33 : -0.52); slap.push(g); }
  rot.add(kropp);
  kropp.add(huvud);
  vy.rot.add(rot);
  // ---------- Kistan ----------
  const [kx, kz] = D.kista, lock = new THREE.Group();
  s.lagg(vy, [
    kantad(pa(farga(brada(1.5, 0.5, 1.0, '#fff'), F.guld), 0, 0.27, 0)), kantad(pa(farga(brada(1.36, 0.06, 0.86, '#fff'), '#5b3a2a'), 0, 0.51, 0), 0.2), ...[-0.5, 0, 0.5].map((x) => kantad(pa(farga(brada(0.13, 0.52, 1.06, '#fff'), F.lapis), x, 0.27, 0), 0.6)), kantad(pa(farga(brada(1.58, 0.09, 1.08, '#fff'), F.guldmork), 0, 0.05, 0), 0.7),
    kantad(pa(svarv([[0.6, 0], [0.4, 0.09], [0.01, 0.14]], F.guldljus, 16), 0, 0.5, 0, [0, 0, 0], [1, 1, 0.62]), 0.4),
  ], kx, G0, kz);
  const halv = farga(new THREE.CylinderGeometry(0.5, 0.5, 1.5, 20, 1, false, -P / 2, P).rotateZ(P / 2).rotateX(0), F.guld);
  lock.add(s.sak([kantad(pa(halv, 0, 0, 0.5, [0, 0, 0], [1, 0.62, 1])), ...[-0.5, 0, 0.5].map((x) => kantad(pa(farga(new THREE.CylinderGeometry(0.525, 0.525, 0.13, 20, 1, false, -P / 2, P).rotateZ(P / 2), F.lapis), x, 0, 0.5, [0, 0, 0], [1, 0.63, 1]), 0.6)), kantad(pa(cyl(0.12, 0.12, 0.08, F.guldljus, 14), 0, 0.02, 1.03, [P / 2, 0, 0]), 0.7)]));
  lock.position.set(kx, G0 + 0.52, kz - 0.5);
  vy.rot.add(lock);
  // Guldbenet är för stort för kistan: locket står på glänt, och ena änden sticker ut.
  const spets = s.lagg(vy, kantad(benform('#ffd257').scale(1.5, 1.5, 1.5)), kx + 0.1, G0 + 0.7, kz + 0.5);
  spets.rotation.set(0, 1.25, 0.12);
  s.bygg(vy, -382, 14, GULDSNITT);

  // ---------- Det som står längs sidorna ----------
  GRAVKISTOR.forEach(([x, z, vrid], i) => fast.guld.lagg(gravkista(i ? F.turkos : F.lapisljus, i ? F.korall : F.turkos), x, G0, z, vrid));
  fast.guld.lagg(guldhog(GULDHOG.r, GULDHOG.h), GULDHOG.x, G0, GULDHOG.z);
  GRAVKRUKOR.forEach(([x, z, r, h], i) => fast.sten.lagg(kruka(r, h, [F.lapisljus, F.korall, F.turkos][i], F.vit, (['vag', 'tand', 'prick'] as const)[i]), x, G0, z, i));

  let vinkel = 1.2, forrx = M.x, steg = 0, sedan = 9, oppet = 0, slapv = 0;
  const lp = new THREE.Vector3(), vak = [0, 0];
  return {
    rita(_b, t, dt) {
      const syns = nara(vy, -372, Z, 30, 14);
      sken.visible = kistsken.visible = false;
      lyktsken.visible = syns;
      if (!syns) return;
      sedan += dt;
      const { lage, tid } = M, mz = (H[0].z + H[1].z) / 2, dx = M.x - forrx, gar = Math.abs(dx) > 1e-5, ser = lage === 'tittar', nojd = lage === 'nojd', nick = lage === 'nickar';
      forrx = M.x;
      steg += Math.abs(dx) * 5.2;
      // Den vänder sig mot bilden, sedan mot märket på golvet, och jämför.
      const mal = ser ? (tid < 1.05 ? P * 0.94 * M.hall : 0.1 * M.hall) : nick ? 0 : lage === 'oppnar' || nojd ? 0.6 : 0.86 * M.hall;
      vinkel += (mal - vinkel) * Math.min(1, dt * 6);
      const lunk = gar ? sin(steg) : 0, doft = (t * 0.21) % 1, nickar = nojd || (!ser && !nick) ? mjuk(doft, 0.35, 0.86) * (1 - mjuk(doft, 0.9, 0.96)) : 0, gasp = nojd || lage === 'gar' ? mjuk((t * 0.13) % 1, 0.1, 0.2) * (1 - mjuk((t * 0.13) % 1, 0.32, 0.4)) : 0;
      rot.position.set(M.x, G0, D.vag[2]);
      rot.rotation.y = vinkel;
      kropp.position.y = Math.abs(lunk) * 0.05 + (nick ? Math.abs(sin(tid * 9)) * 0.1 : 0) + sin(t * 1.5) * 0.008;
      kropp.rotation.set(0.05 + nickar * 0.12, 0, lunk * 0.1);
      huvud.rotation.set(nickar * 0.5 - gasp * 0.34 + (nick ? sin(tid * 9) * 0.32 : 0) - (ser && tid < 1.05 ? 0.4 : 0), ser && tid > 1.2 ? sin(tid * 3) * 0.12 : 0, -lunk * 0.08 + (ser && tid > 1.05 ? sin(tid * 2.2) * 0.2 : 0));
      luva.rotation.z = sin(t * 1.6 + steg) * 0.05 - lunk * 0.1;
      // Ögonlocken hänger. När den jämför blir den lite piggare, och när den är nöjd blundar den.
      const blund = nick ? 1 : nojd ? 0.86 : ser ? 0.12 : klam(0.45 + nickar * 0.7 + gasp * 0.6);
      ogon.forEach((l, i) => (l.rotation.x = blanda(-0.34, 1.42, klam(blund + (i ? 0.05 : 0)))));
      mun.scale.set(0.55 + gasp * 0.75, 0.3 + gasp * 1.5 + (nick ? 0.25 : 0), 1);
      fotter.forEach((f, i) => { const a = steg + i * P; f.position.set((i ? 1 : -1) * 0.24, Math.max(0, cos(a)) * (gar ? 0.09 : 0), gar ? sin(a) * 0.2 : 0); f.rotation.x = gar ? -Math.max(0, cos(a)) * 0.3 : 0; });
      const lyft = lage === 'oppnar' ? fjader(klam(tid / 0.6)) : 0;
      armar[0].rotation.set(-0.25 - lunk * 0.35 - lyft * 2.2 - gasp * 1.9, 0, -0.28 - gasp * 0.4);
      armar[1].rotation.set(-0.95 + lunk * 0.06 - (ser && tid < 1.05 ? 0.42 : 0) - lyft * 0.5, 0, 0.18);
      lyktan.rotation.set(-armar[1].rotation.x - kropp.rotation.x + sin(t * 2.3 + steg * 0.5) * 0.12, 0, sin(t * 1.9 + steg) * 0.1);
      slapv += (vinkel - slapv) * Math.min(1, dt * 2.6);
      slap.forEach((g, i) => { g.rotation.y = klam((slapv - vinkel) * 0.35, -0.6, 0.6) + sin(steg * 0.5 - i) * 0.07; g.rotation.x = i === 0 ? -0.86 - kropp.rotation.x : i === 1 ? 0.7 : i === 2 ? 0.13 : 0; });
      // Lyktan är ljuset i gången.
      lyktan.updateWorldMatrix(true, false);
      lp.set(0, -0.5, 0).applyMatrix4(lyktan.matrixWorld);
      lyktsken.position.copy(lp);
      lyktsken.scale.setScalar(0.95 + 0.07 * sin(t * 6.3));
      if (mz < -372.6 && mz > -390) lys(0, lp.x, lp.y + 0.3, lp.z + 0.5, 0.85 + 0.05 * sin(t * 7), 7.4);

      // ---------- Bilden och kistan ----------
      const b = H[stor], [mx, mrz, mr] = D.marke, vid = Math.hypot(b.x - mx, b.z - mrz) < mr, pa_ = M.somPaBilden(), klart = nick || lage === 'dit' || lage === 'oppnar' || nojd;
      djur.forEach((f, n) => {
        const v = klart || (n ? vid && !b.bubbla : pa_);
        vak[n] = v ? vak[n] + dt : 0;
        f.sover.visible = !v;
        f.vaken.visible = v;
        const w = klam(vak[n] * 1.6), hopp = Math.exp(-vak[n] * 5) * sin(vak[n] * 16) * 0.1;
        f.g.scale.setScalar(0.96 * (1 + (v ? hopp : 0)));
        if (v) f.ror(t, klart ? 5 * w : n ? 1.4 : 2.4);
        if (n) return;
        // Den lilla på bilden följer med när den stora går.
        f.g.position.y = FOT + 1.24 * 0.96 + (klart ? Math.abs(sin(t * 5)) * 0.05 : 0) + (v ? Math.exp(-vak[0] * 3) * Math.abs(sin(vak[0] * 9)) * 0.3 : 0);
      });
      const gl = klart ? 1 : pa_ ? 0.75 : vid ? 0.35 : ser ? 0.22 : 0, d = mjuk(mz, -371, -374) * (1 - mjuk(-mz, 388, 390));
      sken.visible = gl * d > 0.01;
      sken.scale.setScalar(0.6 + 0.4 * mot(sken.scale.x, gl, 6, dt));
      const narmar = H.some((q) => Math.hypot(q.x - mx, q.z - mrz) < 9);
      marke.rita(t, dt, !klart && narmar && !vid, false);
      oppet = lage === 'oppnar' ? fjader(klam((tid - 0.15) / 0.7), 1.4) : nojd ? 1 : mot(oppet, 0, 8, dt);
      lock.rotation.x = -0.4 - 1.55 * oppet + (lage === 'gar' && sedan < 1 ? darr(sedan, 20, 4) * 0.05 : 0);
      spets.visible = !o.mumie.oppen && !vy.v.ben.has(2);
      kistsken.visible = oppet > 0.05 && d > 0.05;
      kistsken.scale.setScalar(Math.max(0.01, oppet * (0.95 + 0.06 * sin(t * 3))));
    },
    handelse(_v, h) {
      if (h.typ === 'oken:mumienickar') { sedan = 0; for (const x of [-1.4, 0, 1.4]) vy.puff(bx + x, by + 0.4, FZ + 0.6, '#ffe58a', 9, 3); }
      if (h.typ === 'oken:kistan') vy.puff(h.x, h.y + 0.3, h.z, '#ffd46a', 22, 4.2);
    },
  };
}
