import * as THREE from 'three';
import { INST } from '../../installningar';
import { DORR } from '../../regler/kontor/dorren';
import { KORG } from '../../regler/kontor/gomt';
import { RINGKLOCKA } from '../../regler/kontor/hyss';
import { KNAPP, KORT, LASARE, SPARR } from '../../regler/kontor/kortet';
import { DOCKA, GLASDORR, SAL, STOLAR, STOLPE } from '../../regler/kontor/stolar';
import { DISK, MOBLER, SOFFA } from '../../varldar/kontoret';
import { benform, boll, brada, cyl, farga, glsl, ihop, lada, malat, malatMaterial, pa, piller, ring, ror, sak, slump, storblad, svarv } from '../former';
import { manga } from '../gardsdjur';
import { pilform } from '../pilar';
import { VEMFARG } from '../ringar';
import { bilen } from './bil';
import { film } from './film';
import { blanda, darr, fjader, klam, knappover, lagg, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { kloss, bok, GLAS, glasram, K, knappform, P, pappersboll, prickband, rakband, skiva, stall, tejprulle, vaxt, type G, type V3 } from './form';
import { HALV } from './rum';
import { snittsak } from './snitt';
import { packadKasse } from './vaskan';

const { sin, cos } = Math, SK = VEMFARG.skall, KL = VEMFARG.klibb;

/** Trottoaren och huset utifrån. När båda går runt i dörren sjunker fasaden ner i golvet, som en kuliss, och rummet innanför öppnar sig. */
function fasaden({ vy, k }: Scen): Del {
  const z = DORR.z, nere = 7.6, W = 34, undre: G[] = [], ovre: G[] = [], hal = 3.15;
  const ruta = (x: number, y: number, b: number, h: number, till: G[], varm = false) => till.push(
    pa((till === ovre ? kloss : lada)(b + 0.36, h + 0.36, 0.3, K.vit, 0.1), x, y, 0.3),
    pa(farga(new THREE.PlaneGeometry(b, h, 1, 4), (_x, yy) => new THREE.Color(varm ? '#ffd76a' : '#8fc3e2').lerp(new THREE.Color(varm ? '#ffe9a8' : '#e4f3f8'), klam(yy / h + 0.5))), x, y, 0.47),
    ...(varm ? [] : [pa(brada(b * 0.13, h * 1.12, 0.02, '#f3fbff'), x - b * 0.16, y, 0.48, [0, 0, -0.42], [1, 0.82, 1])]),
    pa((till === ovre ? brada : lada)(0.13, h, 0.14, K.vit, 0.04), x, y, 0.5), pa((till === ovre ? brada : lada)(b, 0.13, 0.14, K.vit, 0.04), x, y + h * 0.16, 0.5),
  );
  // Nedervåningen: stora skyltfönster med randiga markiser mellan runda pelare.
  for (const s of [-1, 1]) {
    undre.push(pa(lada(W - hal, nere, 0.6, '#f3e8d4', 0.1), s * (hal + (W - hal) / 2), nere / 2, 0), pa(lada(W - hal, 0.85, 0.9, '#a9a2b8', 0.12), s * (hal + (W - hal) / 2), 0.42, 0.06));
    for (let i = 0; i < 5; i++) {
      const x = s * (hal + 0.75 + i * 5.7 + 2.85);
      ruta(x, 2.95, 4.1, 3.5, undre);
      for (let j = 0; j < 9; j++) undre.push(pa(brada(0.52, 0.1, 1.5, j % 2 ? K.vit : K.bla), x + (j - 4) * 0.52, 5.12, 0.95, [0.42, 0, 0]), pa(cyl(0.26, 0.26, 0.09, j % 2 ? K.vit : K.bla, 14), x + (j - 4) * 0.52, 4.82, 1.62, [P / 2, 0, 0]));
      undre.push(pa(cyl(0.42, 0.5, nere - 0.4, '#fff6e6', 18), x - s * 2.85, (nere - 0.4) / 2, 0.32), pa(cyl(0.62, 0.62, 0.3, '#fff6e6', 18), x - s * 2.85, 5.9, 0.32));
    }
    undre.push(pa(lada(W - hal, 0.5, 0.95, K.bla, 0.12), s * (hal + (W - hal) / 2), 6.35, 0.08));
  }
  undre.push(pa(lada(hal * 2 + 0.2, nere - 4.7, 0.6, '#f3e8d4', 0.1), 0, (nere + 4.7) / 2, 0), pa(lada(hal * 2 + 0.6, 0.5, 0.95, K.bla, 0.12), 0, 6.35, 0.08));
  // Våningarna ovanför syns bara från luften. I ett enda fönster lyser det varmt.
  ovre.push(pa(lada(W * 2, 20, 0.6, '#f3e8d4', 0.1), 0, nere + 10, 0));
  for (let v = 0; v < 4; v++) {
    for (let i = -6; i <= 6; i++) ruta(i * 4.9, nere + 2.4 + v * 4.6, 2.7, 2.7, ovre, v === 2 && i === 1);
    ovre.push(pa(lada(W * 2, 0.34, 0.8, v === 3 ? K.bla : '#e6d6bb', 0.1), 0, nere + 4.7 + v * 4.6, 0.1));
  }
  ovre.push(pa(lada(W * 2 + 1, 0.9, 6, '#8d86a8', 0.2), 0, nere + 20.2, -2.6));
  const ned = sak(ihop(undre), 0.055), upp = sak(ihop(ovre), 0.055);
  ned.position.z = upp.position.z = z;
  vy.rot.add(ned, upp);
  vy.bitar.push({ g: ned, z, d: 3 });
  let sjunk = +k.dorr.klar;
  const u: Del = { rita(bild, _t, dt) {
    const ute = vy.v.hundar.every((h) => h.z > z + 0.6), mal = k.dorr.klar ? +!ute : mjuk(k.dorr.vinkel / P, 0.12, 0.8);
    sjunk = vy.film ? 0 : mot(sjunk, mal, 6, dt);
    ned.position.y = -(nere + 0.3) * sjunk;
    // Kameran går rakt igenom de övre våningarna. De syns aldrig i spelet.
    upp.visible = (vy.film || !!film.nu) && bild.kam.position.z > z;
  } };
  return u;
}

/** Trottoaren: bilen från öppningen, träd i krukor, en cykel, en lykta och några sparvar som flyger upp på markiserna. */
function gatan({ vy, pensel }: Scen): Del {
  const { bil, trad, tradV } = MOBLER;
  const b = bilen();
  b.g.position.set(bil.x, 0, bil.z);
  b.g.rotation.y = -0.1;
  vy.rot.add(b.g);
  vy.bitar.push({ g: b.g, z: bil.z, d: 6 });
  // Kassen står kvar vid trottoarkanten där bron satte ner dem. Medan scenen pågår är det scenens egen kasse som syns.
  const kasse = packadKasse(), hylla = new THREE.Group();
  kasse.position.set(0.18, 0.02, 11.42);
  kasse.rotation.y = -3.07;
  hylla.add(kasse);
  vy.rot.add(hylla);
  vy.bitar.push({ g: hylla, z: 11.4, d: 2 });
  // Rutan där bilen står.
  pensel.smatt(bil.z, ...[-1, 1].map((s) => pa(brada(0.2, 0.012, 5.2, '#fffaf0'), bil.x + s * 4, 0.012, bil.z)), pa(brada(8.2, 0.012, 0.2, '#fffaf0'), bil.x, 0.012, bil.z - 2.6));
  for (const [i, q] of [trad, tradV].entries()) {
    pensel.stort(q.z, stall(svarv([[0, 0], [0.78, 0], [0.86, 0.1], [1, 1.05], [1.04, 1.1], [1.04, 1.28], [0.86, 1.28], [0.84, 1.14], [0, 1.14]], (x, y) => (y > 1.12 && Math.hypot(x) < 0.85 ? '#6b4a34' : K.bla), 28), q.x, 0, q.z), pa(ror([[0, 1, 0], [0.1, 2.4, 0], [-0.04, 3.8, 0.05]], 0.17, '#8a5f3c', 10), q.x, 0, q.z));
    pensel.stort(q.z, ...Array.from({ length: 9 }, (_, n) => { const a = n * 2.4 + i, r = n ? 0.95 : 0; return pa(boll(0.98 - (n % 3) * 0.12, ['#5fae58', '#7cc266', '#4d9a52'][n % 3], 13), q.x + sin(a) * r, 4.3 + (n % 4) * 0.42, q.z + cos(a) * r); }));
    pensel.smatt(q.z, ...Array.from({ length: 14 }, (_, n) => { const a = n * 2.4 + i; return pa(boll(0.1, ['#ffd0dc', '#fff3c4', '#ff9fb8'][n % 3], 7), q.x + sin(a) * (1.2 + slump(n, 1) * 0.6), 3.9 + slump(n, 2) * 2, q.z + cos(a) * (1.2 + slump(n, 3) * 0.6)); }));
  }
  // Kantstenen och gatan längst bak, som syns i scenen.
  pensel.stort(9.9, ...Array.from({ length: 15 }, (_, i) => pa(kloss(4.1, 0.34, 0.6, i % 2 ? '#c9c4d0' : '#d8d3d8', 0.1), (i - 7) * 4.2, 0.08, 10.6)));
  // Sparvarna.
  const kropp = ihop([pa(boll(0.2, '#a9764b', 12), 0, 0.24, 0, [0, 0, 0], [0.9, 0.9, 1.25]), pa(boll(0.14, '#a9764b', 11), 0, 0.42, 0.17), pa(boll(0.13, '#f6e6cd', 10), 0, 0.2, 0.09, [0, 0, 0], [1, 1, 1]), pa(farga(new THREE.ConeGeometry(0.045, 0.12, 6), '#ffb03a'), 0, 0.41, 0.33, [P / 2, 0, 0]), pa(lada(0.12, 0.04, 0.26, '#7d5434', 0.02), 0, 0.3, -0.3, [0.4, 0, 0]), ...[-1, 1].flatMap((s) => [pa(boll(0.025, '#17151a', 6), s * 0.08, 0.46, 0.27), pa(boll(0.13, '#8a5a36', 9), s * 0.17, 0.27, -0.03, [0, 0, 0], [0.35, 0.8, 1.25])])]);
  const N = 6, sp = manga(vy, kropp, N, 0.022), g = new THREE.Group(), o = new THREE.Object3D();
  sp.m.frustumCulled = sp.k.frustumCulled = false;
  g.add(sp.m, sp.k);
  vy.rot.add(g);
  vy.bitar.push({ g, z: -6, d: 14 });
  const fagel = Array.from({ length: N }, (_, i) => ({ x: 5.4 + slump(i, 1) * 4.2, z: -5.6 - slump(i, 2) * 3.6, mx: 0, mz: 0, my: 0, f: 0, v: slump(i, 3) * 6, vila: slump(i, 4) * 3 }));
  fagel.forEach((q, i) => ((q.mx = 6.5 + i * 0.85 + (i > 2 ? 2.6 : 0)), (q.mz = DORR.z + 1.25), (q.my = 4.98)));
  let skramd = false;
  return { rita(_b, t, dt) {
    kasse.visible = !(film.nu && 'kassen' in film.nu);
    if (!g.visible) return;
    skramd ||= vy.v.hundar.some((h) => Math.hypot(h.x - 7.6, h.z + 7.4) < 4.2);
    fagel.forEach((q, i) => {
      if (skramd) q.f = Math.min(1, q.f + dt / (0.9 + slump(i, 5) * 0.4));
      const s = mjuk(q.f), flyger = q.f > 0 && q.f < 1, hopp = !q.f ? Math.max(0, sin(t * 3 + i * 2)) ** 6 * 0.14 : 0, pickar = !flyger && sin(t * 0.9 + i * 2.1) > 0.55 ? Math.max(0, sin(t * 11)) * 0.7 : 0;
      o.position.set(blanda(q.x, q.mx, s), blanda(0, q.my, s) + sin(q.f * P) * 1.6 + hopp, blanda(q.z, q.mz, s));
      o.rotation.set(pickar, flyger ? Math.atan2(q.mx - q.x, q.mz - q.z) : q.v + (q.f ? 0.3 : sin(t * 0.4 + i) * 0.8), flyger ? sin(t * 40 + i) * 0.35 : 0, 'YXZ');
      o.scale.setScalar(1.15);
      o.scale.x *= flyger ? 1 + Math.abs(sin(t * 34 + i)) * 0.7 : 1;
      o.updateMatrix();
      sp.m.setMatrixAt(i, o.matrix);
    });
    sp.m.instanceMatrix.needsUpdate = true;
  } };
}

/** Svängdörren: en trumma av glas med fyra vingar. På varje vinge sitter två puttband, ett i varje hunds färg, för den går bara runt när båda går. */
function svangdorren({ vy, k, liten, stor }: Scen): Del {
  const { x, z, r } = DORR, H = 3.9, g = new THREE.Group(), vingar = new THREE.Group();
  const bage = (a: number) => [pa(farga(new THREE.CylinderGeometry(r, r, 0.34, 16, 1, true, a, 1.08), K.vit), 0, 0.17, 0), pa(farga(new THREE.CylinderGeometry(r + 0.12, r + 0.12, 0.3, 16, 1, false, a, 1.08), K.vit), 0, H, 0), ...[0, 1.08].map((d) => pa(cyl(0.13, 0.13, H, K.vit, 10), sin(a + d) * r, H / 2, cos(a + d) * r))];
  g.add(sak(ihop([...bage(P / 2 - 0.54), ...bage(P * 1.5 - 0.54)]), 0.05), sak(ihop(Array.from({ length: 9 }, (_, i) => pa(cyl(r * (1 - i * 0.11) - 0.06, r * (1 - i * 0.11) - 0.06, 0.02, i % 2 ? '#7683ad' : '#5b6797', 44), 0, 0.012 + i * 0.004, 0))), 0));
  for (const a of [P / 2 - 0.54, P * 1.5 - 0.54]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, H - 0.4, 18, 1, true, a, 1.08), GLAS); q.position.y = H / 2; q.renderOrder = 2; g.add(q); }
  // Taket är en ring med ett ljust kryss, så att den som går under syns.
  const tak = snittsak(ihop([pa(ring(r - 0.1, 0.3, K.bla, P * 2, [10, 48]), 0, H + 0.3, 0, [P / 2, 0, 0], [1, 1, 1]), pa(ring(r - 0.42, 0.14, K.gul, P * 2, [8, 44]), 0, H + 0.34, 0, [P / 2, 0, 0]), pa(cyl(0.5, 0.5, 0.4, K.gul, 22), 0, H + 0.3, 0)]), 0.05);
  g.add(tak);
  const del: G[] = [cyl(0.24, 0.24, H, '#e9eef2', 18).translate(0, H / 2, 0)], rutor: G[] = [];
  for (let i = 0; i < 4; i++) {
    const v = (i * P) / 2, l = r - 0.36, flytta = (q: G) => q.translate(0, 0, l / 2 + 0.2).rotateY(v);
    del.push(...[pa(lada(0.16, 0.34, l, K.vit, 0.06), 0, 0.26, 0), pa(lada(0.16, 0.2, l, K.vit, 0.06), 0, H - 0.2, 0), pa(lada(0.16, H - 0.2, 0.18, K.vit, 0.06), 0, H / 2, l / 2 - 0.02), ...rakband(l * 0.86, 0.24, 0.2, SK, 7).map((q) => q.translate(0, 0.86, 0)), ...rakband(l * 0.86, 0.24, 0.2, KL, 7).map((q) => q.translate(0, 1.3, 0))].map(flytta));
    rutor.push(flytta(new THREE.PlaneGeometry(l - 0.1, H - 0.6).rotateY(P / 2).translate(0, H / 2, 0)));
  }
  const ruta = new THREE.Mesh(ihop(rutor), GLAS);
  ruta.renderOrder = 2;
  vingar.add(sak(ihop(del), 0.04), ruta);
  g.add(vingar);
  g.position.set(x, 0, z);
  vy.rot.add(g);
  vy.bitar.push({ g, z, d: r * 2 });
  // Dörrmattan utanför, med en tass för var och en, och pilarna runt på golvet när de står i sina fack.
  lagg(vy, ihop([pa(lada(6.2, 0.07, 1.9, '#5b6488', 0.05), 0, 0.03, 0), pa(lada(5.7, 0.08, 1.45, '#7b86ae', 0.05), 0, 0.035, 0)]), 0, 0, z + r + 1.25, { kant: 0.04, skugga: false });
  const tass = [new Tassplats(vy, 'skall', -1.5, 0.07, z + r + 1.2), new Tassplats(vy, 'klibb', 1.5, 0.07, z + r + 1.2)];
  const pilar = (['skall', 'klibb'] as const).map((f) => { const p = new THREE.Mesh(pilform(f, 0.9), malat); p.visible = false; g.add(p); return p; });
  let skalv = 0;
  return { rita(_b, t, dt) {
    if (!g.visible) return;
    vingar.rotation.y = k.dorr.vinkel;
    const ensam = !k.dorr.klar && Math.max(...k.dorr.trycker) > 0.5 && Math.min(...k.dorr.trycker) < 0.25;
    skalv = mot(skalv, +ensam, 8, dt);
    vingar.position.set(sin(t * 34) * 0.012 * skalv, 0, cos(t * 29) * 0.012 * skalv);
    [liten, stor].forEach((i, n) => {
      const inne = k.dorr.fack[i] >= 0;
      tass[n].rita(t, dt, !k.dorr.klar && !inne && !vy.film, Math.hypot(vy.v.hundar[i].x - (n ? 1.5 : -1.5), vy.v.hundar[i].z - z - r - 1.2) < 1.2);
      // Pilen ligger ett steg framför hunden, åt det håll dörren går.
      const h = vy.v.hundar[i], a = Math.atan2(h.x - x, h.z - z) + 0.62 + 0.07 * sin(t * 5);
      pilar[n].visible = inne && !k.dorr.klar;
      pilar[n].position.set(sin(a) * 1.9, 0.09, cos(a) * 1.9);
      pilar[n].rotation.y = a - P / 2;
    });
  } };
}

/** Receptionen: disken med ringklockan, soffan med kortet under, mattan, växter och en klocka på väggen. Allt som står still. */
function receptionen({ vy, pensel, k }: Scen): Del {
  // Disken: en rund panel i blått med ljusa ribbor, vit skiva.
  const { x, z, b, d, topp } = DISK;
  pensel.stort(z,
    pa(lada(b, topp - 0.2, d, '#4a86c5', 0.4), x, (topp - 0.2) / 2 + 0.02, z), pa(lada(b + 0.5, 0.26, d + 0.5, K.vit, 0.12), x, topp - 0.1, z), pa(lada(b + 0.1, 0.3, d + 0.1, '#2c5688', 0.1), x, 0.15, z),
    ...Array.from({ length: 9 }, (_, i) => pa(lada(0.42, topp - 0.86, 0.14, i % 2 ? '#6aa3dc' : '#8cbce8', 0.06), x - b / 2 + 0.62 + i * 0.72, topp / 2 + 0.03, z + d / 2 + 0.03)),
    // Skärmen, en vas med gula blommor, pappren och skålen med godis.
    pa(lada(1.9, 1.25, 0.18, '#3a3540', 0.12), x + 1.7, topp + 1.02, z - 0.2, [0.08, -0.24, 0]), pa(cyl(0.12, 0.14, 0.4, K.metall, 12), x + 1.7, topp + 0.2, z - 0.25), pa(skiva(0.5, 0.08, K.metall), x + 1.7, topp + 0.03, z - 0.25),
    pa(svarv([[0, 0], [0.22, 0], [0.34, 0.25], [0.3, 0.55], [0.18, 0.72], [0.22, 0.86], [0.16, 0.84], [0, 0.6]], '#ff9fb8', 22), x + 3, topp + 0.03, z + 0.5),
    pa(lada(1, 0.16, 0.76, '#fffaf0', 0.04), x - 0.1, topp + 0.1, z + 0.4, [0, 0.16, 0]), pa(lada(0.96, 0.14, 0.74, '#e7eef4', 0.04), x - 0.08, topp + 0.24, z + 0.42, [0, -0.12, 0]),
  );
  pensel.smatt(z, pa(lada(1.68, 1.02, 0.03, '#9fdcf5', 0.03), x + 1.72, topp + 1.03, z - 0.105, [0.08, -0.24, 0]), ...Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return pa(ihop([pa(cyl(0.02, 0.02, 0.8, '#4da06a', 5), 0, 0.4, 0), pa(boll(0.16, i % 3 ? '#ffd23f' : '#fff3b8', 8), 0, 0.82, 0, [0, 0, 0], [1, 0.7, 1]), pa(boll(0.07, '#d8772b', 6), 0, 0.9, 0.05)]), x + 3 + sin(a) * 0.06, topp + 0.7, z + 0.5 + cos(a) * 0.05, [cos(a) * 0.35, 0, -sin(a) * 0.4]); }));
  // Soffan på höga runda ben. Den lilla får plats under den.
  const S = SOFFA, tyg = '#ffcf52', tyg2 = '#f6b93a';
  pensel.stort(S.z,
    ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, c]) => pa(cyl(0.16, 0.1, S.under, '#8a5f30', 12), S.x + a * (S.b / 2 - 0.4), S.under / 2, S.z + c * (S.d / 2 - 0.35))),
    pa(lada(S.b, 0.42, S.d, tyg2, 0.18), S.x, S.under + 0.24, S.z), ...[-1, 1].map((a) => pa(lada(S.b / 2 - 0.42, 0.5, S.d - 0.9, tyg, 0.24), S.x + a * (S.b / 4 - 0.16), S.under + 0.62, S.z + 0.3)),
    pa(lada(S.b, S.topp - S.under + 0.1, 0.75, tyg2, 0.34), S.x, (S.topp + S.under) / 2 + 0.1, S.z - S.d / 2 + 0.36), ...[-1, 1].map((a) => pa(lada(0.7, 1.05, S.d, tyg2, 0.32), S.x + a * (S.b / 2 - 0.32), S.under + 0.62, S.z)),
    pa(lada(1.15, 0.95, 0.4, K.bla, 0.2), S.x - 1.9, S.under + 1.2, S.z - 0.35, [-0.28, 0.2, 0.12]), pa(lada(1, 0.86, 0.38, '#ff9fb8', 0.2), S.x + 2, S.under + 1.15, S.z - 0.35, [-0.28, -0.24, -0.16]),
  );
  // En rund matta framför, ett lågt bord med tidningar och en golvlampa.
  const [mx, mz] = [-8.2, -23.6];
  pensel.smatt(mz, ...([[4.3, '#ff9f8a', 0.02], [3.7, '#ffe3cf', 0.028], [2.9, '#ffb59f', 0.036], [2, '#ffe3cf', 0.044], [1.1, '#ff9f8a', 0.052]] as const).map(([r, f, y]) => pa(cyl(r, r, 0.02, f, 44), mx, y, mz)));
  const L = MOBLER.lampa;
  pensel.stort(L.z, pa(skiva(0.72, 0.2, K.mork), L.x, 0, L.z), pa(ror([[0, 0.1, 0], [0, 3.4, 0], [0.24, 4.4, 0.1], [0.9, 4.7, 0.3]], 0.08, K.mork, 22), L.x, 0, L.z), pa(svarv([[0.24, 0.56], [0.86, 0], [0.95, 0], [0.3, 0.66], [0.12, 0.7]], K.gul, 28), L.x + 0.98, 4.0, L.z + 0.33));
  pensel.smatt(L.z, pa(boll(0.32, '#fff6cf', 14), L.x + 0.98, 4.1, L.z + 0.33));
  // Växterna: gömmer godis och sätter liv i hörnen.
  for (const [n, q] of Object.entries(MOBLER)) if (n.startsWith('vaxt')) pensel.stort(q.z, stall(vaxt(q.b / 2, 2.5 + slump(q.x, q.z) * 1.1, 11, [K.vit, K.rosa, '#ffcf52', K.bla][Math.floor(slump(q.z) * 4)], undefined, q.z), q.x, 0, q.z));
  // Lådan i korgens hörn, tejprullen bredvid soffan och högen med böcker.
  const [vx, vz, vr] = KORG.runt[0], [lx, lz] = KORG.runt[1];
  pensel.stort(vz, stall(vaxt(vr * 0.86, 3.1, 12, '#ff9fb8', undefined, 4), vx, 0, vz));
  pensel.stort(lz, stall(bok(1.7, 0.42, 1.3, K.gron), lx, 0, lz, 0.2), stall(bok(1.55, 0.36, 1.2, K.rod), lx - 0.05, 0.42, lz, -0.12), stall(bok(1.6, 0.4, 1.25, K.gul), lx + 0.04, 0.78, lz, 0.32), pa(tejprulle(0.52, 0.42), lx, 1.18, lz, [0, 0.5, 0]));
  // Klockan på väggen till höger, med visare som går.
  const urtavla = lagg(vy, ihop([pa(cyl(1.15, 1.15, 0.24, K.bla, 40), 0, 0, 0, [0, 0, P / 2]), pa(cyl(1, 1, 0.26, K.vit, 40), -0.02, 0, 0, [0, 0, P / 2]), ...Array.from({ length: 12 }, (_, i) => pa(brada(0.05, 0.2, 0.08, K.mork), -0.15, cos((i * P) / 6) * 0.8, sin((i * P) / 6) * 0.8, [(i * P) / 6, 0, 0]))]), HALV - 0.02, 3.6, -20, { kant: 0.04 });
  const visare = [[0.7, 0.06, 1], [0.48, 0.09, 1 / 12]].map(([l, t, fart]) => { const m = new THREE.Mesh(ihop([pa(brada(0.05, l, t, K.rod), 0, l / 2, 0), boll(0.09, K.rod, 8)]), malat); m.position.x = -0.2; urtavla.add(m); return { m, fart }; });
  // Ringklockan på disken.
  const kl = lagg(vy, ihop([pa(skiva(0.5, 0.12, K.mork), 0, 0, 0), pa(farga(new THREE.SphereGeometry(0.42, 24, 10, 0, P * 2, 0, P / 2), K.gul), 0, 0.12, 0), pa(cyl(0.05, 0.05, 0.16, K.metall, 8), 0, 0.6, 0), pa(boll(0.11, K.rod, 12), 0, 0.68, 0, [0, 0, 0], [1, 0.6, 1])]), RINGKLOCKA.x, topp + 0.03, RINGKLOCKA.z - 0.1, { kant: 0.035 });
  const ringa = vy.ring(0.95, 'alla', 'flera', RINGKLOCKA.x, 0.05, RINGKLOCKA.z + 1.25, 2);
  let gatt = 0;
  return { rita(_b, t, dt) {
    if (!nara(vy, -13, -44)) return;
    // Ringer klockan på disken rusar visarna runt av förskräckelse.
    const s = k.hyss.pling, tr = k.hyss.tryckt, fyllt = ([0, 1] as const).map((i) => +(tr[i] < INST.kontor.hyss.klocka || s < 1.2)) as [number, number], d = darr(s, 30, 4) + 0.35 * (darr(tr[0], 30, 7) + darr(tr[1], 30, 7));
    gatt += dt * (0.35 + 34 * mjuk(s, 0, 0.25) * (1 - mjuk(s, 0.7, 2.6)));
    for (const { m, fart } of visare) m.rotation.x = -gatt * fart;
    kl.scale.set(1 + d * 0.12, 1 - d * 0.26, 1 + d * 0.12);
    kl.rotation.z = darr(s, 41, 3) * 0.12;
    const naraKl = vy.lockar(RINGKLOCKA.x, RINGKLOCKA.z + 1.2, 1.5);
    ringa.rita(t, dt, { visa: vy.lockar(RINGKLOCKA.x, RINGKLOCKA.z + 1.2, 5), nara: naraKl, fyllt });
  }, handelse(vy_, h) {
    if (h.typ !== 'kontor:pling') return;
    const v = vy_.varld;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * P * 2; v?.kasta(RINGKLOCKA.x, topp + 0.9, RINGKLOCKA.z - 0.1, sin(a) * 3.2, 2.6, cos(a) * 3.2, i % 2 ? '#fff3b0' : '#ffd23f', 0.7); }
  } };
}

/** Mattes passerkort: orange med vita prickar. Det bärs i munnen ett ögonblick och hänger sedan runt halsen. */
export function kortform(): THREE.Group {
  const prickar: V3[] = [];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) prickar.push([-0.36 + i * 0.24 + (r % 2 ? 0.12 : 0), 0.2 - r * 0.2, 0.035]);
  // Under soffan är det mörkt, så kortet lyser lite av sig självt.
  const farg = malatMaterial('kortet');
  farg.emissive.set('#b45014');
  return sak(ihop([pa(lada(1, 0.66, 0.06, '#ff8a3c', 0.1), 0, 0, 0), ...prickar.filter(([x]) => x < 0.45).flatMap(([x, y, z]) => [1, -1].map((s) => pa(cyl(0.062, 0.062, 0.012, '#fffaf0', 14), x, y, s * z, [P / 2, 0, 0]))), pa(lada(0.24, 0.1, 0.08, K.metall, 0.03), 0, 0.37, 0)]), 0.035, farg);
}

/** Kortet och bandet det hänger i, så att matte kan få tillbaka det i slutet. */
export const passerkort: { nu: { kort: THREE.Object3D; rem: THREE.Object3D } | null } = { nu: null };
/** Soffan, kortet, läsaren, ljuset i golvet, knappen och spärrarna. */
function sparrarna({ vy, pensel, k, liten }: Scen): Del {
  const z = SPARR.z, kort = kortform(), rem = sak(ring(0.3, 0.035, '#2f6fb0', P * 2, [6, 24]), 0.02);
  vy.rot.add(kort, rem);
  passerkort.nu = { kort, rem };
  const ringKort = vy.ring(0.95, 'skall', 'klick', KORT.x, 0.045, KORT.z + 0.35);
  // Läsaren: en stolpe med ett snett huvud, och kortets egna färger på skylten.
  const huvud = lagg(vy, ihop([pa(cyl(0.3, 0.38, 1.05, K.vit, 20), 0, 0.52, 0), pa(skiva(0.62, 0.16, K.bla), 0, 0, 0), pa(lada(1.24, 0.95, 0.34, K.mork, 0.16), 0, 1.3, 0.02, [-0.5, 0, 0]), ...[-0.24, 0, 0.24].flatMap((x) => [0.12, -0.12].map((y, j) => pa(cyl(0.055, 0.055, 0.03, '#fffaf0', 12), x + (j ? 0.12 : 0), 1.32 + y * 0.88, 0.235 - y * -0.48 * -1, [P / 2 - 0.5, 0, 0])))]), LASARE.x, 0, LASARE.z - 0.35, { kant: 0.045 });
  const skylt = new THREE.Mesh(farga(new THREE.PlaneGeometry(1, 0.7), '#ff8a3c'), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }));
  skylt.position.set(0, 1.36, 0.2);
  skylt.rotation.x = -0.5;
  huvud.add(skylt);
  const tassL = new Tassplats(vy, 'skall', LASARE.x, 0, LASARE.z + 0.75, 'hall', 1), tassK = new Tassplats(vy, 'klibb', KNAPP.x, 0, KNAPP.z + 0.75, 'klick', 1);
  // Knappen: stor, rund och gul, på en egen stolpe. Den lyser först när ljuset har nått fram.
  const stolpe = lagg(vy, ihop([pa(cyl(0.36, 0.46, 1.1, K.vit, 22), 0, 0.55, 0), pa(skiva(0.72, 0.16, K.bla), 0, 0, 0), pa(cyl(0.62, 0.52, 0.26, K.mork, 26), 0, 1.18, 0.03, [0.42, 0, 0])]), KNAPP.x, 0, KNAPP.z - 0.4, { kant: 0.045 });
  const lock = sak(knappform(0.5, '#ffffff'), 0.035, new THREE.MeshToonMaterial({ vertexColors: true })), lockfarg = (lock.children[0] as THREE.Mesh).material as THREE.MeshToonMaterial;
  lock.position.set(0, 1.28, 0.08);
  lock.rotation.x = 0.42;
  stolpe.add(lock);
  const over = knappover(vy, 'klibb', KNAPP.x, 2.9, KNAPP.z - 0.35);
  // Ljuset i golvet: från läsaren, runt framför spärren och bort till knappen.
  const u = { f: { value: 0 }, t: { value: 0 }, klar: { value: 0 } }, bana: V3[] = [[LASARE.x, 0, LASARE.z - 0.1], [LASARE.x + 0.5, 0, z + 0.75], [-1.2, 0, z + 0.62], [1.2, 0, z + 0.62], [KNAPP.x - 0.5, 0, z + 0.75], [KNAPP.x, 0, KNAPP.z - 0.1]];
  const kurva = new THREE.CatmullRomCurve3(bana.map((q) => new THREE.Vector3(...q))), n = 60, lage: number[] = [], uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= n; i++) { const p = kurva.getPointAt(i / n), q = kurva.getTangentAt(i / n); for (const s of [-1, 1]) lage.push(p.x - q.z * s * 0.19, 0.05, p.z + q.x * s * 0.19), uv.push(i / n, s); if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
  const remsan = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lage, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setIndex(index), new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float f,t,klar;varying vec2 vU;void main(){float k=abs(vU.y),pa=step(vU.x,f)*step(.001,f);vec3 mork=${glsl('#6f7fa3')},ljus=mix(${glsl(SK)},${glsl('#ffd23f')},smoothstep(.15,.95,vU.x));
float pil=step(.5,fract(vU.x*16.-t*1.6-k*.35));vec3 c=mix(mork,mix(ljus,vec3(1.),.28+.4*pil),pa);if(k>.72)c=mix(${glsl('#fffaf0')},c,pa*.35);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
  }));
  vy.rot.add(remsan);
  vy.bitar.push({ g: remsan, z });
  // Grindarna: två runda vingar av glas som svänger bort från hundarna, mellan låga stolpar.
  const vinge = (s: number) => {
    const g = new THREE.Group(), b = SPARR.bredd / 2 - 0.2, form = new THREE.Shape();
    form.moveTo(0, 0.3); form.lineTo(0, 1.55); form.quadraticCurveTo(b * 0.6, 1.62, b - 0.35, 1.5); form.quadraticCurveTo(b, 1.4, b, 1.05); form.lineTo(b, 0.7); form.quadraticCurveTo(b, 0.3, b - 0.4, 0.3); form.closePath();
    const punkter = form.getPoints(10), ram = sak(ihop([ror(punkter.map((q): V3 => [q.x, q.y, 0]), 0.075, K.rod, 60, 7)]), 0.03), ruta = new THREE.Mesh(new THREE.ShapeGeometry(form), GLAS);
    ruta.renderOrder = 2;
    g.add(ram, ruta);
    g.scale.x = -s;
    g.position.set(s * (SPARR.bredd / 2 - 0.05), 0, z);
    vy.rot.add(g);
    vy.bitar.push({ g, z });
    return { g, s };
  };
  const vingar = [vinge(-1), vinge(1)];
  // Glasväggen på båda sidor, med låga blomlådor framför.
  const B = HALV - SPARR.bredd / 2 - 0.55;
  for (const s of [-1, 1]) {
    const mx = s * (SPARR.bredd / 2 + 0.55 + B / 2), { ram, ruta } = glasram(B, 2.7, 3);
    pensel.stort(z, stall(ram, mx, 0, z), pa(cyl(0.42, 0.48, 1.75, K.bla, 24), s * (SPARR.bredd / 2 + 0.3), 0.87, z), pa(boll(0.42, K.gul, 20), s * (SPARR.bredd / 2 + 0.3), 1.78, z, [0, 0, 0], [1, 0.62, 1]));
    const q = lagg(vy, ruta, mx, 0, z, { kant: 0, skugga: false, material: GLAS });
    q.renderOrder = 2;
  }
  for (const q of [MOBLER.ladaV, MOBLER.ladaH]) pensel.stort(q.z, pa(lada(q.b, 0.95, q.d, '#c98f5a', 0.12), q.x, 0.48, q.z), pa(lada(q.b - 0.3, 0.1, q.d - 0.3, '#6b4a34', 0.04), q.x, 0.95, q.z), ...Array.from({ length: Math.round(q.b * 2.1) }, (_, i) => pa(storblad(0.95 + slump(i, 3) * 0.5, 0.3, ['#4da06a', '#6cb877', '#3f8f6a'][i % 3], [7, 5]), q.x - q.b / 2 + 0.35 + i * 0.47, 0.9, q.z + (slump(i, 1) - 0.5) * 0.5, [0.15, slump(i, 2) * 6, 0])));

  const v = new THREE.Vector3(), hals = new THREE.Vector3(), ljusK = new THREE.Color(), O = new THREE.Vector3(1, 1, 1);
  let tagen = k.kort.bar < 0 ? -1 : 9, uppe = 0, tryck = 0, glad = 0;
  return { rita(bild, t, dt) {
    const { kort: q } = k, hund = bild.hundar[liten], f = hund.f;
    // Kortet ligger och glimmar under soffkanten, tills den lilla tar det i munnen.
    if (q.bar < 0) {
      const lust = vy.lockar(KORT.x, KORT.z, 4, (e) => e.formaga === 'skall') ? 1 : 0;
      kort.position.set(KORT.x, 0.13 + Math.max(0, sin(t * 5)) * 0.05 * lust, KORT.z + 0.34);
      kort.rotation.set(-1.05, 0.28 + sin(t * 2) * 0.05 * lust, 0.1);
      kort.scale.setScalar(1.05);
      rem.position.set(KORT.x + 0.5, 0.06, KORT.z + 0.05);
      rem.rotation.set(P / 2, 0, 0);
      rem.scale.set(1.5, 1, 1);
      tagen = -1;
    } else {
      tagen = tagen < 0 ? 0 : tagen + dt;
      uppe = mot(uppe, +q.uppe, 9, dt);
      // Först i munnen, sedan på plats runt halsen. När hunden håller upp det sitter det i munnen igen.
      const munnen = Math.max(1 - mjuk(tagen, 0.5, 1), uppe), s = f.g.scale.y * f.kropp.parent!.scale.y;
      f.g.updateWorldMatrix(true, true);
      hals.set(0, -0.02, 0.2).applyMatrix4(f.huvud.matrixWorld).lerp(f.kropp.getWorldPosition(v), 0.34);
      const vinkel = f.g.rotation.y, ut = (l: number, y: number) => v.set(hals.x + sin(vinkel) * l, hals.y + y, hals.z + cos(vinkel) * l);
      const nos = new THREE.Vector3(0, -0.12, 0.56).applyMatrix4(f.huvud.matrixWorld);
      ut(0.2 * s + 0.05, -0.16);
      kort.position.copy(v).lerp(nos.setY(nos.y - 0.12 + uppe * 0.16), munnen);
      kort.rotation.set(blanda(-0.2, -0.35, munnen), vinkel, sin(t * 9) * 0.06 * Math.min(1, Math.hypot(vy.v.hundar[liten].vx, vy.v.hundar[liten].vz)), 'YXZ');
      kort.scale.copy(O).multiplyScalar(blanda(0.34, 0.62, munnen) * (1 + darr(tagen, 18, 5) * 0.3));
      rem.position.copy(hals);
      rem.rotation.set(1.1, vinkel, 0, 'YXZ');
      rem.scale.set(0.95, 0.95, 1).multiplyScalar(mjuk(tagen, 0.4, 0.8));
      hund.hallning = uppe > 0.05 ? { ...hund.hallning, titta: { sida: 0, upp: 0.55 * uppe } } : hund.hallning;
    }
    if (!nara(vy, -14, z)) return;
    const narK = vy.lockar(KORT.x, KORT.z, 1.05, (e) => e.formaga === 'skall');
    ringKort.rita(t, dt, { visa: q.bar < 0, nara: narK });
    tassL.rita(t, dt, q.bar >= 0 && !q.oppen, vy.lockar(LASARE.x, LASARE.z, 1.35, (e) => e.formaga === 'skall'), q.uppe);
    const redoK = q.uppe && q.ljus > 0.95 && !q.oppen;
    tassK.rita(t, dt, q.bar >= 0 && !q.oppen, redoK && vy.lockar(KNAPP.x, KNAPP.z, 1.55, (e) => e.formaga === 'klibb'));
    over.rita(t, dt, redoK, vy.lockar(KNAPP.x, KNAPP.z, 1.55, (e) => e.formaga === 'klibb'));
    (skylt.material as THREE.MeshBasicMaterial).opacity = q.uppe || q.oppen ? 1 : 0.55 + 0.12 * sin(t * 3);
    tryck = Math.max(q.tryckt > 0.86 ? 1 : 0, mot(tryck, q.oppen ? 0.7 : 0, 7, dt));
    lock.position.y = 1.28 - tryck * 0.1;
    lockfarg.color.copy(ljusK.set('#b79a55').lerp(new THREE.Color('#ffd23f'), q.ljus));
    lockfarg.emissive.set('#ffb000').multiplyScalar(redoK ? 0.32 + 0.16 * sin(t * 6) : q.oppen ? 0.2 : 0);
    u.f.value = q.ljus;
    u.t.value = t;
    glad = mot(glad, +q.oppen, 5, dt);
    for (const w of vingar) {
      w.g.rotation.y = w.s * fjader(q.glipa, 1.3) * 1.45;
    }
  } };
}

/** Papperskorgen i hörnet, med ett guldben överst bland papperen. Den välter bara åt ett håll. */
function korgen({ vy, k }: Scen): Del {
  const { x, z, r, h } = KORG, g = new THREE.Group(), inre = new THREE.Group();
  const del: G[] = [svarv([[0, 0.02], [r * 0.7, 0.02], [r * 0.72, 0.1], [r * 0.74, 0.12]], '#7f8aa3', 30), pa(ring(r, 0.075, '#5d6884', P * 2, [8, 36]), 0, h, 0, [P / 2, 0, 0]), pa(ring(r * 0.74, 0.07, '#5d6884', P * 2, [8, 32]), 0, 0.08, 0, [P / 2, 0, 0]), pa(ring(r * 0.93, 0.03, '#7f8aa3', P * 2, [5, 32]), 0, h * 0.74, 0, [P / 2, 0, 0])];
  for (let i = 0; i < 22; i++) { const a = (i / 22) * P * 2; del.push(pa(cyl(0.026, 0.026, h, '#7f8aa3', 5), sin(a) * r * 0.87, h / 2, cos(a) * r * 0.87, [cos(a) * 0.137, 0, -sin(a) * 0.137])); }
  // Båda behövs, så det sitter ett band i varje färg.
  del.push(...prickband(r * 0.87, h * 0.46, 0.2, SK, 13), ...prickband(r * 0.81, h * 0.25, 0.2, KL, 13));
  inre.add(sak(ihop(del), 0.035), sak(ihop(Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, q = Math.sqrt(i / 13) * r * 0.68; return pa(pappersboll(0.36, i, ['#fbf8f1', '#dbe9f4', '#ffe9a8'][i % 3]), sin(a) * q, h * 0.8 + (i % 3) * 0.12, cos(a) * q); })), 0.03));
  const ben = sak(benform('#ffd257'), 0.03);
  ben.scale.setScalar(2.1);
  ben.position.set(-0.05, h + 0.24, 0.1);
  ben.rotation.set(0.5, 0.3, 0.55);
  inre.add(ben);
  g.add(inre);
  vy.rot.add(g);
  vy.bitar.push({ g, z });
  const ut = new THREE.Vector3();
  return { rita(_b, t) {
    if (!g.visible) return;
    const q = k.gomt, f = q.fall, faller = f > 0;
    // Den tippar över kanten på den sida den lutar åt.
    const lx = faller ? -1 : q.lut[0], lz = faller ? 0 : q.lut[1], l = Math.hypot(lx, lz) || 1, a = faller ? blanda(0.55, P / 2, f < 0.62 ? (f / 0.62) ** 2 : 1 - Math.abs(sin(((f - 0.62) / 0.38) * P)) * 0.07) : l * 0.42 + (q.trycker[0] || q.trycker[1] ? sin(t * 30) * 0.012 : 0), kant = r * 0.74;
    ut.set(lx / l, 0, lz / l);
    g.position.set(x + ut.x * kant, 0, z + ut.z * kant);
    inre.position.set(-ut.x * kant, 0, -ut.z * kant);
    g.quaternion.setFromAxisAngle(new THREE.Vector3(ut.z, 0, -ut.x), q.lut[0] || q.lut[1] || faller ? a : 0);
    ben.visible = f < 0.9;
    ben.position.y = h + 0.24 + Math.max(0, sin(t * 2.4)) * 0.06 * +(!faller);
    ben.rotation.y = 0.3 + (faller ? 0 : sin(t * 1.2) * 0.3);
  }, handelse(vy_, h_) {
    if (h_.typ === 'kontor:korgduns' && h_.z > -40) {
      vy_.stot(0.5);
      const v = vy_.varld;
      for (let i = 0; i < 9; i++) v?.kasta(x - 1.9, 0.5, z + (slump(i) - 0.5) * 1.4, -2 - slump(i, 2) * 3, 1.5 + slump(i, 3) * 2, (slump(i, 4) - 0.5) * 4, i % 2 ? '#fbf8f1' : '#dbe9f4', 1.6);
    }
  } };
}

/** Stolarna på hjul, golvet som visar vägen, knappen högt upp och glasdörrarna. */
function stolarna({ vy, pensel, k, liten }: Scen): Del {
  const farger = ['#2f6fb0', '#ffc933', '#ff8a5c', '#5fc09a', '#ff9fb8', '#8f7fd0'], N = STOLAR.length;
  // Foten med fem hjul, och sitsen med ett runt ryggstöd. Pallen har inget ryggstöd utan två puttband.
  const fot = (r: number) => ihop([...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * P * 2; return ihop([pa(piller(0.075, r * 0.72, K.mork), sin(a) * r * 0.44, 0.27, cos(a) * r * 0.44, [P / 2, a, 0, ] as V3), pa(boll(0.15, '#231a26', 10), sin(a) * r * 0.86, 0.15, cos(a) * r * 0.86), pa(cyl(0.05, 0.05, 0.2, K.metall, 7), sin(a) * r * 0.86, 0.26, cos(a) * r * 0.86)]); }), pa(cyl(0.12, 0.16, 0.42, K.metall, 14), 0, 0.46, 0), pa(cyl(0.3, 0.2, 0.12, K.mork, 16), 0, 0.68, 0)]);
  const dyna = (r: number, f: string) => svarv([[0, 0.7], [r * 0.82, 0.7], [r * 0.97, 0.76], [r, 0.85], [r * 0.93, 0.94], [r * 0.7, 0.975], [0, 0.955]], f, 34);
  const rygg = ihop([dyna(0.98, '#ffffff'), pa(ror([[0, 0.75, -0.7], [0, 1.1, -1.02], [0, 1.6, -1]], 0.085, K.mork, 10), 0, 0, 0), pa(lada(1.4, 1.15, 0.3, '#ffffff', 0.28), 0, 1.86, -0.9, [0.1, 0, 0]), ...[-1, 1].map((s) => pa(ror([[s * 0.72, 0.86, -0.2], [s * 1.02, 1.2, -0.1], [s * 1, 1.34, 0.2], [s * 0.98, 1.34, 0.44]], 0.075, K.mork, 14), 0, 0, 0))]);
  const fotter = manga(vy, fot(0.95), N, 0.035), ryggar = manga(vy, rygg, N - 1, 0.045, farger.slice(1)), g = new THREE.Group();
  for (const q of [fotter, ryggar]) (q.m.frustumCulled = q.k.frustumCulled = false), g.add(q.m, q.k);
  const pall = sak(ihop([dyna(0.93, '#4f97dd'), pa(skiva(0.62, 0.03, '#7fb8ec', 34), 0, 0.955, 0), ...prickband(0.94, 0.84, 0.17, KL, 15)]), 0.045);
  g.add(pall);
  vy.rot.add(g);
  vy.bitar.push({ g, z: (SAL.z0 + SAL.z1) / 2, d: SAL.z0 - SAL.z1 + 4 });
  const ringPall = new Tassplats(vy, 'skall', 0, 0, 0, 'klick', 1.45, 0.01), overPall = knappover(vy, 'skall', 0, 0, 0), overKnapp = knappover(vy, 'skall', STOLPE.x, 3.75, STOLPE.z + 0.4);
  // Banan av tejp: från pallen, i en stor sväng, fram till ringen under knappen.
  const p0 = new THREE.Vector3(STOLAR[0][0], 0, STOLAR[0][1] - 1.9), vag = new THREE.CatmullRomCurve3([p0, new THREE.Vector3(-5.6, 0, -60.5), new THREE.Vector3(-1.4, 0, -68), new THREE.Vector3(3.4, 0, -72.4), new THREE.Vector3(DOCKA.x, 0, DOCKA.z + 1.95)]), L = vag.getLength(), n = Math.floor(L / 1.15), tejp: G[] = [];
  for (let i = 0; i < n; i++) { const p = vag.getPointAt((i + 0.5) / n), q = vag.getTangentAt((i + 0.5) / n), a = Math.atan2(q.x, q.z); for (const s of [-1, 1]) tejp.push(pa(brada(0.16, 0.012, 0.72, s > 0 ? KL : SK), p.x + q.z * s * 1.15, 0.014, p.z - q.x * s * 1.15, [0, a, 0])); if (i % 4 === 2) tejp.push(pa(ihop([pa(brada(0.17, 0.012, 0.9, K.vit), 0.29, 0, -0.1, [0, -0.72, 0]), pa(brada(0.17, 0.012, 0.9, K.vit), -0.29, 0, -0.1, [0, 0.72, 0])]), p.x, 0.013, p.z, [0, a, 0])); }
  pensel.smatt(-66, ...tejp);
  // Ringen där pallen ska stå, med fem urtag för hjulen, stolpen och knappen.
  pensel.stort(DOCKA.z, pa(svarv([[1.02, 0], [1.04, 0.09], [1.3, 0.09], [1.36, 0]], '#4f97dd', 44), DOCKA.x, 0, DOCKA.z), pa(cyl(0.34, 0.4, STOLPE.y, K.vit, 22), STOLPE.x, STOLPE.y / 2, STOLPE.z), pa(skiva(0.75, 0.2, K.bla), STOLPE.x, 0, STOLPE.z), pa(cyl(0.7, 0.56, 0.3, K.mork, 28), STOLPE.x, STOLPE.y + 0.1, STOLPE.z + 0.08, [0.62, 0, 0]));
  pensel.smatt(DOCKA.z, pa(cyl(1.02, 1.02, 0.02, '#cfe3f3', 40), DOCKA.x, 0.012, DOCKA.z), ...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * P * 2; return pa(cyl(0.2, 0.2, 0.02, '#8fb5d6', 14), DOCKA.x + sin(a) * 0.8, 0.022, DOCKA.z + cos(a) * 0.8); }));
  const lock = sak(knappform(0.56, '#ffffff'), 0.035, new THREE.MeshToonMaterial({ vertexColors: true })), lockfarg = (lock.children[0] as THREE.Mesh).material as THREE.MeshToonMaterial;
  lock.position.set(STOLPE.x, STOLPE.y + 0.22, STOLPE.z + 0.17);
  lock.rotation.x = 0.62;
  vy.rot.add(lock);
  vy.bitar.push({ g: lock, z: STOLPE.z });
  const pil = new THREE.Mesh(pilform('klibb', 1.1), malat);
  vy.rot.add(pil);
  // De låga bänkarna längs väggarna, som stolarna studsar mot: kuddar vid fönstren och lådor på andra sidan.
  const dyn = [K.gul, '#5fc09a', '#ff9f8a', '#7fb8ec'];
  for (let i = 0; i < 7; i++) {
    const z = -49.6 - i * 4.45;
    pensel.stort(z, pa(lada(1.5, 0.72, 4.35, '#f3ead9', 0.1), -13.3, 0.36, z), pa(lada(1.42, 0.3, 4.1, dyn[i % 4], 0.16), -13.3, 0.86, z), pa(lada(1.5, 1.35, 4.35, i % 2 ? '#e9eff3' : '#dde7ee', 0.12), 13.3, 0.68, z), ...[-1, 1].flatMap((s) => [pa(lada(0.1, 1.02, 1.9, i % 2 ? '#8cbce8' : '#ffd98a', 0.06), 12.55, 0.68, z + s * 1.02), pa(boll(0.09, K.mork, 8), 12.46, 0.8, z + s * 0.28)]));
    if (i % 2) pensel.stort(z, stall(vaxt(0.42, 1.5, 8, dyn[(i + 1) % 4], undefined, i), 13.3, 1.35, z + 0.9), stall(bok(0.9, 0.26, 0.7, K.rod), 13.3, 1.35, z - 1, 0.3), stall(bok(0.8, 0.22, 0.66, K.bla), 13.3, 1.61, z - 1, -0.1));
    else pensel.stort(z, stall(tejprulle(0.4, 0.34), 13.3, 1.35, z - 0.8, 0.6), pa(cyl(0.34, 0.3, 0.75, '#ff9f8a', 18), 13.3, 1.72, z + 0.7), ...[0, 1, 2, 3].map((j) => pa(cyl(0.05, 0.05, 1.05, [K.gul, K.gron, K.bla, K.rod][j], 6), 13.3 + sin(j * 1.7) * 0.14, 2.2, z + 0.7 + cos(j * 1.7) * 0.14, [cos(j * 1.7) * 0.2, 0, -sin(j * 1.7) * 0.2])));
  }
  // Glasväggen med skjutdörrarna.
  const zg = GLASDORR.z, B = HALV - GLASDORR.bredd / 2 - 0.2;
  for (const s of [-1, 1]) {
    const mx = s * (GLASDORR.bredd / 2 + 0.2 + B / 2), { ram, ruta } = glasram(B, 3.3, 3, 0.2);
    pensel.stort(zg, stall(ram, mx, 0, zg - 0.15), pa(lada(0.42, 3.75, 0.55, K.bla, 0.14), s * (GLASDORR.bredd / 2 + 0.2), 1.87, zg), pa(lada(0.7, 0.3, 0.7, K.gul, 0.1), s * (GLASDORR.bredd / 2 + 0.2), 3.75, zg));
    lagg(vy, ruta, mx, 0, zg - 0.15, { kant: 0, skugga: false, material: GLAS }).children[0].renderOrder = 2;
  }
  const dorrar = [-1, 1].map((s) => {
    const { ram, ruta } = glasram(GLASDORR.bredd / 2, 3.3, 1, 0.2), d = new THREE.Group(), rm = new THREE.Mesh(ruta, GLAS), band = [K.bla, K.gul].flatMap((f, i) => Array.from({ length: 5 }, (_, j) => pa(cyl(0.13, 0.13, 0.03, f, 14), (j - 2) * 0.46 + (i ? 0.23 : 0), 1.35 + i * 0.34, 0.03, [P / 2, 0, 0])));
    rm.renderOrder = 2;
    d.add(sak(ihop([ram, ...band]), 0.045), rm);
    vy.rot.add(d);
    vy.bitar.push({ g: d, z: zg });
    return { d, s };
  });
  const o = new THREE.Object3D(), c = new THREE.Color();
  let tryck = +k.stolar.oppen, dunk = 9, rorelse = 0;
  return { rita(_b, t, dt) {
    if (!nara(vy, SAL.z0, SAL.z1)) return;
    const q = k.stolar;
    dunk += dt;
    q.stolar.forEach((e, i) => {
      const fart = Math.hypot(e.vx, e.vz), luta = klam(fart * 0.016, 0, 0.09), a = Math.atan2(e.vx, e.vz), upptagen = q.pa.includes(i) ? 0.06 : 0;
      o.position.set(e.x, 0, e.z);
      o.rotation.set(0, e.vinkel * 0.25 + e.rullat * 0.12, 0, 'YXZ');
      o.scale.setScalar(1);
      o.updateMatrix();
      fotter.m.setMatrixAt(i, o.matrix);
      o.position.y = -upptagen;
      o.quaternion.setFromAxisAngle(new THREE.Vector3(cos(a), 0, -sin(a)), -luta).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), e.vinkel));
      o.updateMatrix();
      if (i) ryggar.m.setMatrixAt(i - 1, o.matrix);
      else (pall.position.copy(o.position), pall.quaternion.copy(o.quaternion));
    });
    fotter.m.instanceMatrix.needsUpdate = ryggar.m.instanceMatrix.needsUpdate = true;
    const e = q.stolar[0], sitter = q.pa[liten] === 0, litenVid = vy.lockar(e.x, e.z, 1.75, (f) => f.formaga === 'skall'), steget = !q.oppen && !sitter;
    ringPall.g.position.set(e.x, 0.05, e.z);
    ringPall.rita(t, dt, steget, litenVid);
    overPall.g.position.set(e.x, 2.7, e.z);
    overPall.rita(t, dt, steget && vy.lockar(e.x, e.z, 7, (f) => f.formaga === 'skall'), litenVid);
    // Pilen visar åt vilket håll den stora ska putta, från pallen mot ringen.
    const visaPil = sitter && !q.dockad && !q.oppen;
    rorelse = mot(rorelse, +visaPil, 7, dt);
    pil.visible = rorelse > 0.03 && g.visible;
    if (pil.visible) {
      let bast = 0, minst = 1e9;
      for (let i = 0; i <= 40; i++) { const p = vag.getPointAt(i / 40), d = Math.hypot(p.x - e.x, p.z - e.z); if (d < minst) (minst = d), (bast = i / 40); }
      const m = vag.getPointAt(Math.min(1, bast + 0.16)), v = Math.atan2(m.x - e.x, m.z - e.z), ut = 1.9 + Math.abs(sin(t * 3.2)) * 0.35;
      pil.position.set(e.x + sin(v) * ut, 0.06, e.z + cos(v) * ut);
      pil.rotation.y = v - P;
      pil.scale.setScalar(rorelse);
    }
    const redo = q.vidKnappen(liten);
    overKnapp.rita(t, dt, redo, true);
    tryck = mot(tryck, q.oppen ? 1 : 0, 14, dt);
    lock.position.y = STOLPE.y + 0.22 - tryck * 0.1;
    lockfarg.color.copy(c.set('#ff7a5c').lerp(new THREE.Color('#7fd06a'), q.glipa));
    lockfarg.emissive.set(q.oppen ? '#2f8f3a' : '#a02a10').multiplyScalar(redo ? 0.35 + 0.2 * sin(t * 6) : 0.12);
    for (const { d, s } of dorrar) d.position.set(s * (GLASDORR.bredd / 4 + mjuk(q.glipa) * (GLASDORR.bredd / 2 - 0.12)), 0, zg + 0.12);
  }, handelse(vy_, h) {
    if (h.typ === 'kontor:stolduns' && (h.nr ?? 0) > 2.4) vy_.varld?.puff(h.x, 0.5, h.z, '#ffffff', 5, 2.4);
    if (h.typ === 'kontor:docka') vy_.varld?.puff(h.x, 0.3, h.z, '#8fc9ff', 14, 3.4);
  } };
}

export function entren(s: Scen): Del[] {
  return [fasaden(s), gatan(s), svangdorren(s), receptionen(s), sparrarna(s), korgen(s), stolarna(s)];
}
