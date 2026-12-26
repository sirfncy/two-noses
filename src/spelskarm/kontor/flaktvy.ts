import * as THREE from 'three';
import { AVKNAPP, FLAKT, FOT, langsSladden, SLADD } from '../../regler/kontor/flakten';
import { MOBLER } from '../../varldar/kontoret';
import { boll, cyl, farga, ihop, lada, malatMaterial, pa, piller, prick, ring, ror, slump, svarv } from '../former';
import { VEMFARG } from '../ringar';
import { hangd } from './dammen';
import { darr, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { K, knappform, P, pappersboll, penna, stall, type G, type V3 } from './form';
import { INST } from '../../installningar';
import { Slang } from '../slang';
import { Samling } from './samling';
import { skarm, skymmer } from './snitt';

/** Norrskensfjällets minne: en trilsk fläkt som gör snöstorm av pappersbitar, berg av hopknycklat papper och en laddsladd att dra sig fram längs. */
const { sin, cos } = Math, FRAM = FLAKT.z + 0.5;

/** Ett berg av hopknycklat papper: en kon som är bucklig, med blå skuggor längst ner. */
function berg(r: number, h: number, fro: number): G {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, topp = new THREE.Color('#fffdf6'), ner = new THREE.Color('#a9bbdc'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = (y + 1) / 2, bredd = (1 - f) ** 0.8 + 0.05, l = Math.hypot(x, z) || 1, k = 0.82 + slump(Math.round(x * 40) + Math.round(z * 70), fro + Math.round(y * 50)) * 0.36;
    p.setXYZ(i, (x / l) * bredd * r * k * Math.min(1, l * 3), f * h * (0.94 + k * 0.08), (z / l) * bredd * r * k * Math.min(1, l * 3));
  }
  g.computeVertexNormals();
  return farga(g, (_x, y) => c.copy(ner).lerp(topp, klam((y / h) * 1.7)));
}
/** En fjälltopp av tyg i skärmväggen, med vit snö längst upp. */
function topp(b: number, h: number, f: string, sned: number): G[] {
  const form = (p: [number, number][], d: number) => new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 2 }), w = b / 2 - 0.1, s = sned * b * 0.2, y1 = h * 0.62, m = (t: number, sida: number): [number, number] => [sida * w + (s - sida * w) * t, y1 + (h - y1) * t];
  return [pa(farga(form([[-w, 0.1], [w, 0.1], [w, y1], [s, h], [-w, y1]], 0.8), f), 0, 0, -0.4), pa(farga(form([m(0.42, -1), [s - b * 0.1, h * 0.77], [s - b * 0.02, h * 0.82], [s + b * 0.07, h * 0.75], m(0.42, 1), [s, h + 0.02]], 0.92), '#ffffff'), 0, 0, -0.46)];
}

/** Där kabeln från knappen lossnar från golvet och blir en slinga som följer med fläkten. */
const KABEL: V3 = [1.7, 0.13, FLAKT.z - 1.7];

export function flakten({ vy, pensel, k, liten, stor }: Scen): Del {
  // ---------- Skärmväggen som en fjällkedja ----------
  const vagg: G[] = [], F = ['#6f86b8', '#8ea6d2', '#5c719f', '#a5b9dd'];
  for (const s of [-1, 1]) for (let i = 0, x = FLAKT.halv + 0.12; x < 14; i++) {
    const b = Math.min(3 + slump(i, 11 + s) * 1, 14.2 - x), h = 3.1 + i * 0.75 + slump(i, 14 + s) * 0.7;
    if (b < 1) break;
    vagg.push(...topp(b, h, F[(i + (s > 0 ? 1 : 0)) % 4], (slump(i, 17 + s) - 0.5) * 1.4).map((g) => pa(g, s * (x + b / 2), 0, FLAKT.z - (i % 2) * 0.12)));
    x += b - 0.05;
  }
  for (const s of [-1, 1]) vagg.push(pa(piller(0.2, 2.9, '#fffaf0'), s * (FLAKT.halv + 0.1), 1.6, FLAKT.z + 0.1), pa(boll(0.3, K.gul, 16), s * (FLAKT.halv + 0.1), 3.25, FLAKT.z + 0.1));
  skarm(vy, FLAKT.z, 2.4, vagg, 0.05);
  const bild = hangd('fjall', 2.2, 0.02);
  bild.position.set(-6.3, 3.35, FRAM + 0.16);
  vy.rot.add(bild);
  vy.bitar.push({ g: bild, z: FRAM });
  // Lappar på väggen som fladdrar i draget.
  const lappform = farga(new THREE.PlaneGeometry(0.62, 0.62, 1, 3).translate(0, -0.31, 0), '#ffffff'), LA = 15, lappar = new THREE.InstancedMesh(lappform, malatMaterial('fladderlapp'), LA), o = new THREE.Object3D(), c = new THREE.Color();
  (lappar.material as THREE.Material).side = THREE.DoubleSide;
  lappar.frustumCulled = false;
  const lplats = Array.from({ length: LA }, (_, i) => { const s = i % 3 ? 1 : -1, x = s > 0 ? 3.2 + slump(i, 21) * 9.6 : -(3.1 + slump(i, 21) * 1.7 + (i % 2) * 5.6); lappar.setColorAt(i, c.set([K.lapp, '#ffb3cf', '#b8f0cf', '#ffffff'][i % 4])); return new THREE.Vector3(x, 0.95 + slump(i, 22) * 1.35, FRAM + 0.1); });
  vy.rot.add(lappar);
  vy.bitar.push({ g: lappar, z: FRAM });

  // ---------- Fläkten: en sur nos mitt i, som somnar när den stängs av ----------
  const D = new Samling(0.04), flakt = new THREE.Group(), huvud = new THREE.Group(), blad = new THREE.Group(), R = 2.05, bla = '#4f8fd0', mork = '#33548a';
  flakt.add(D.sak(ihop([svarv([[1, 0], [1, 0.16], [0.86, 0.3], [0.34, 0.42], [0.22, 0.7], [0, 0.7]], bla, 34), pa(cyl(0.16, 0.18, 2.2, '#e8eef5', 16), 0, 1.6, 0), pa(boll(0.3, mork, 16), 0, 2.72, -0.1), ...[0, 1, 2].map((i) => pa(cyl(0.1, 0.1, 0.08, [K.gul, K.rosa, K.mint][i], 12), -0.3 + i * 0.3, 0.36, 0.55, [0.5, 0, 0]))]), 0.05));
  const bur: G[] = [pa(ring(R, 0.075, '#fffaf0', P * 2, [7, 48]), 0, 0, 0.42), pa(ring(R, 0.06, '#fffaf0', P * 2, [7, 48]), 0, 0, -0.32), pa(ring(R * 0.66, 0.035, '#fffaf0', P * 2, [5, 40]), 0, 0, 0.52), pa(piller(0.42, 0.7, mork), 0, 0, -0.55, [P / 2, 0, 0])];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * P * 2; bur.push(ror([[sin(a) * 0.5, cos(a) * 0.5, 0.56], [sin(a) * R * 0.7, cos(a) * R * 0.7, 0.54], [sin(a) * R, cos(a) * R, 0.42], [sin(a) * R, cos(a) * R, -0.32]] as V3[], 0.032, '#fffaf0', 10, 5)); }
  huvud.add(D.sak(ihop(bur), 0.03));
  blad.add(D.sak(ihop([0, 1, 2, 3].map((i) => pa(farga(new THREE.SphereGeometry(1, 18, 10), ['#8fd3f0', '#ffd34d', '#8fd3f0', '#ff9fc0'][i]), sin(i * P / 2) * 1.05, cos(i * P / 2) * 1.05, 0.1, [0, 0.42, -i * P / 2], [0.5, 0.82, 0.055]))), 0.03));
  huvud.add(blad);
  const ansikte = new THREE.Group(), ogon = D.sak(ihop([-1, 1].flatMap((s) => [pa(boll(0.13, '#ffffff', 12), s * 0.2, 0.08, 0.28), pa(boll(0.075, '#1f1a26', 10), s * 0.18, 0.05, 0.38)])), 0.015), bryn = [-1, 1].map((s) => { const q = D.sak(pa(piller(0.045, 0.24, '#1f2f4c'), 0, 0, 0, [0, 0, P / 2]), 0.012); q.position.set(s * 0.2, 0.25, 0.36); return q; }), mun = D.sak(ihop([pa(ring(0.11, 0.045, '#ffb3c4', P * 2, [7, 18]), 0, -0.2, 0.4), pa(cyl(0.1, 0.1, 0.04, '#5a2436', 16), 0, -0.2, 0.38, [P / 2, 0, 0])]), 0.015);
  ansikte.add(D.sak(pa(boll(0.5, bla, 24), 0, 0, 0, [0, 0, 0], [1, 1, 0.72]), 0.035), ogon, ...bryn, mun);
  ansikte.position.z = 0.6;
  huvud.add(ansikte);
  huvud.position.y = 3;
  flakt.add(huvud);
  flakt.position.set(FOT.x, 0, FOT.z);
  vy.rot.add(flakt);

  // ---------- Stormen ----------
  const S = 260, bitform = farga(new THREE.CircleGeometry(0.185, 5), '#ffffff'), storm = new THREE.InstancedMesh(bitform, malatMaterial('pappersbitar'), S);
  (storm.material as THREE.Material).side = THREE.DoubleSide;
  storm.frustumCulled = false;
  for (let i = 0; i < S; i++) storm.setColorAt(i, c.set(i % 9 === 0 ? K.lapp : i % 13 === 0 ? '#ffc2d8' : '#ffffff'));
  vy.rot.add(storm);
  vy.bitar.push({ g: storm, z: -204, d: 34 });
  const bitar = Array.from({ length: S }, (_, i) => { const z = -214 + slump(i, 1) * 26, br = FLAKT.halv + Math.max(0, z - FLAKT.z) * 0.62; return { x: (slump(i, 2) - 0.5) * 2 * br, y: k.flakt.klar ? 0.03 : 0.3 + slump(i, 3) * 3, z, vx: 0, vy: 0, vz: k.flakt.klar ? 0 : 6, fas: slump(i, 4) * 9, s: 0.7 + slump(i, 5) * 0.75 }; });
  // Vindstreck: långa ljusa drag i luften som visar var det blåser och åt vilket håll.
  const V = 12, strek = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 3.4).rotateX(-P / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }), V);
  strek.frustumCulled = false;
  strek.renderOrder = 3;
  vy.rot.add(strek);
  vy.bitar.push({ g: strek, z: -206, d: 20 });
  // Drivor längs kanterna, berg och en snögubbe av papper.
  const drivor: G[] = [], sno = new THREE.Color(), skugga = new THREE.Color('#c3d6ec');
  // Vit uppe och blå vid kanten, med ett par vågor efter vinden.
  const snofarg = (r: number, i: number) => (x: number, y: number, z: number) => sno.set('#fdfdff').lerp(skugga, klam((Math.hypot(x, z) / r - 0.62) * 2.2 + (y < 0 ? 0.4 : 0) + (sin(z * 5.5 / r + i + x * 1.4) > 0.35 ? 0.3 : 0), 0, 1));
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, z = -195.5 - slump(i, 31) * 17.6, x = s * (11.6 + slump(i, 32) * 2.4 - (i % 5 === 0 ? 2.6 : 0)), r = 0.9 + slump(i, 33) * 1.1; drivor.push(pa(boll(r, snofarg(r, i), 15), x, -0.06, z, [0, i, 0], [1.25, 0.2, 0.95])); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) drivor.push(pa(boll(0.9 + slump(i, 35) * 0.5, snofarg(1.1, i), 15), s * (3.6 + i * 1.75), -0.05, FRAM + 0.45, [0, i, 0], [1.3, 0.24, 0.7]));
  pensel.stort(-204, ...drivor);
  const hoga: G[] = [];
  // Bergen är inte bredare än sina kroppar, annars går hundarna in i foten på dem.
  for (const [q, h, fro] of [[MOBLER.topp1, 4.3, 3], [MOBLER.topp2, 4.9, 8], [MOBLER.topp3, 3.1, 14]] as const) hoga.push(stall(berg(q.b * 0.54, h, fro), q.x, -0.05, q.z), stall(berg(q.b * 0.26, h * 0.42, fro + 4), q.x + (q.x < 0 ? 0.65 : -0.65), -0.05, q.z + 0.5));
  const M = MOBLER.snogubbe, blarand = (a: number) => (a % 2 ? '#2a62a8' : '#fffaf0');
  hoga.push(stall(pappersboll(1.22, 3, '#fdfdff'), M.x, 1.02, M.z), stall(pappersboll(0.88, 7, '#fdfdff'), M.x + 0.05, 2.55, M.z), stall(pappersboll(0.62, 11, '#fdfdff'), M.x, 3.7, M.z),
    ...[-0.2, 0.22].map((x) => pa(boll(0.085, '#241f2c', 10), M.x + x, 3.84, M.z + 0.56)), pa(farga(new THREE.ConeGeometry(0.12, 0.6, 8), K.orange), M.x + 0.02, 3.66, M.z + 0.82, [P / 2, 0, 0]), ...[-0.22, -0.08, 0.08, 0.22].map((x, i) => pa(boll(0.05, '#241f2c', 8), M.x + x, 3.42 - (i === 0 || i === 3 ? 0 : 0.05), M.z + 0.57)),
    ...Array.from({ length: 12 }, (_, i) => pa(lada(0.4, 0.26, 0.2, blarand(i), 0.08), M.x + sin(i * 0.5236) * 0.62, 3.14, M.z + cos(i * 0.5236) * 0.62, [0, i * 0.5236, 0])), ...[0, 1, 2, 3].map((i) => pa(lada(0.3, 0.25, 0.12, blarand(i), 0.05), M.x + 0.42 + i * 0.03, 2.95 - i * 0.24, M.z + 0.82)),
    pa(penna(1.7, 0.1, K.gul), M.x + 1.25, 2.75, M.z + 0.1, [0, 0, 0.5]), pa(penna(1.6, 0.1, K.bla), M.x - 1.2, 2.4, M.z + 0.1, [0, 0, P - 0.35]),
    stall(svarv([[0.42, 0], [0.5, 0.6], [0.52, 0.66], [0.46, 0.68], [0, 0.62]], '#fffaf0', 22), M.x, 4.12, M.z), stall(cyl(0.475, 0.455, 0.2, K.rod, 22), M.x, 4.4, M.z), ...[0.35, 0.85].map((y) => pa(boll(0.09, K.bla, 10), M.x + 0.05, 2.2 + y, M.z + 0.83)));
  // Det går att gå bakom bergen och snögubben, så de har titthål.
  skarm(vy, -202.3, 13, hoga);

  // ---------- Laddsladden, knappen och kabeln till fläkten ----------
  const punkter: V3[] = SLADD.map(([x, z]) => [x, 0.13, z]), slut: V3[] = [[7.5, 0.13, -212.7], [7.2, 0.4, FRAM + 0.12], [7.15, 1.1, FRAM + 0.12]];
  const kurva = new THREE.CatmullRomCurve3([[SLADD[0][0] - 0.15, 0.13, SLADD[0][1] + 1] as V3, ...punkter].map((p) => new THREE.Vector3(...p))), gult = VEMFARG.klibb;
  pensel.stort(-205, ror([[SLADD[0][0] - 0.15, 0.13, SLADD[0][1] + 1], ...punkter, ...slut], 0.15, gult, 110, 9), ...Array.from({ length: 26 }, (_, i) => { const p = kurva.getPoint((i + 0.5) / 26); return prick(p.clone().setY(p.y + 0.15), new THREE.Vector3(0, 1, 0), 0.075, '#fff6e2'); }),
    // Kontakten sitter i ett grenuttag i golvet, och häftklamrar håller sladden på plats.
    pa(lada(0.44, 0.3, 0.8, '#fffaf0', 0.12), SLADD[0][0] - 0.2, 0.18, SLADD[0][1] + 1.6, [0, 0.12, 0]), pa(lada(0.8, 0.22, 1.5, '#fff6e2', 0.09), SLADD[0][0] - 0.33, 0.1, SLADD[0][1] + 2.6, [0, 0.12, 0]), pa(ring(0.24, 0.05, '#c3cad6', P * 2, [6, 20]), SLADD[0][0] - 0.37, 0.22, SLADD[0][1] + 2.9, [P / 2, 0, 0]), ...[-0.09, 0.09].map((x) => pa(cyl(0.04, 0.04, 0.03, '#4a4256', 8), SLADD[0][0] - 0.37 + x, 0.22, SLADD[0][1] + 2.9)),
    ...[2.2, 5.2, 8.4, 11.6].map((s) => { const q = langsSladden(s); return pa(ihop([pa(piller(0.055, 0.66, '#c3cad6'), 0, 0.34, 0, [0, 0, P / 2]), pa(piller(0.055, 0.3, '#c3cad6'), -0.33, 0.17, 0), pa(piller(0.055, 0.3, '#c3cad6'), 0.33, 0.17, 0)]), q.x, 0, q.z, [0, Math.atan2(q.rx, q.rz), 0]); }),
    pa(lada(0.9, 1.1, 0.16, '#fffaf0', 0.12), 7.15, 1.5, FRAM + 0.1), ...[-0.18, 0.18].map((x) => pa(cyl(0.07, 0.07, 0.05, '#4a4256', 10), 7.15 + x, 1.72, FRAM + 0.19, [P / 2, 0, 0])));
  const ax = AVKNAPP.x, az = FRAM + 0.35;
  pensel.stort(FRAM + 0.4, pa(lada(1.7, 1.5, 0.66, '#fffaf0', 0.2), ax + 0.35, 0.78, FRAM + 0.3), pa(cyl(0.66, 0.7, 0.14, '#fff6e2', 30), ax + 0.35, 0.98, az + 0.27, [P / 2 - 0.14, 0, 0]),
    ror([[ax - 0.4, 0.4, FRAM + 0.35], [ax - 0.75, 0.13, FRAM + 0.4], [5, 0.13, FRAM + 0.3], [FLAKT.halv + 0.5, 0.13, FRAM + 0.3], [FLAKT.halv - 0.3, 0.13, FLAKT.z - 0.6], KABEL], 0.1, VEMFARG.skall, 46, 7));
  // Resten av kabeln följer med foten när fläkten rullar.
  const KN = 34, blatt = new THREE.Color(VEMFARG.skall), kabel = new Slang(KN, 7, () => blatt, 0.03), kp = Array.from({ length: KN }, () => new THREE.Vector3()), kk = new THREE.CatmullRomCurve3(Array.from({ length: 5 }, () => new THREE.Vector3()));
  vy.rot.add(kabel.g);
  vy.bitar.push({ g: kabel.g, z: FOT.z, d: 6 });
  const knapp = D.sak(ihop([knappform(0.56, VEMFARG.skall), ...Array.from({ length: 7 }, (_, i) => pa(cyl(0.065, 0.065, 0.02, '#fff6e2', 10), sin(i * 0.9) * 0.36, 0.235, cos(i * 0.9) * 0.36))]), 0.045);
  knapp.rotation.x = P / 2 - 0.14;
  vy.rot.add(knapp);
  D.bygg(vy, (FOT.z + FRAM) / 2, Math.abs(FOT.z - FRAM) + 5);
  vy.grepp.set('laddsladden', () => { const q = langsSladden(Math.max(0.1, k.flakt.langs - 0.75)); return { p: [q.x, 0.2, q.z], r: 0.2, ut: 0.5 }; });
  const tassK = new Tassplats(vy, 'klibb', SLADD[1][0] - 0.2, 0, FLAKT.storm + 0.9, 'hall', 1), overK = knappover(vy, 'klibb', SLADD[1][0], 2.6, FLAKT.storm + 0.2), tassE = new Tassplats(vy, 'skall', ax, 0, AVKNAPP.z + 0.95, 'klick', 0.86), overE = knappover(vy, 'skall', ax + 0.35, 2.6, FRAM + 0.6);

  let varv = 0, av = k.flakt.klar ? 9 : -1, tryckt = +k.flakt.klar, vaken = 0, sug = 0, nys = 0, vand = 0;
  const PL = INST.kontor.plan;
  const p = new THREE.Vector3(), kv = new THREE.Vector3();
  return { rita(b, t, dt) {
    if (!nara(vy, -195, -220, 34, 26)) return;
    // Skallet väcker den: den rullar fram, vänder sig mot planet, drar in luft och nyser. Sedan somnar den om, nöjd.
    const q = k.flakt, v = vy.v, F = k.flyg, i_gang = q.vackt >= 0 && (F.fas === 'andas' || F.fas === 'flyger' && F.tid < 2.2);
    vaken = mot(vaken, +i_gang, i_gang ? 5 : 1.6, dt);
    sug = F.fas === 'andas' ? klam((F.tid - PL.rullar) / PL.andas) : mot(sug, 0, 14, dt);
    nys = F.fas === 'flyger' && q.vackt >= 0 ? Math.exp(-F.tid * 1.5) * mjuk(F.tid, 0, 0.14) : 0;
    vand = mot(vand, +(q.vackt >= 0), 4.2, dt);
    const fart = Math.max(q.fart, vaken * (0.45 + sug * 0.4), nys * 1.6);
    kv.copy(b.kam.position);
    if (q.klar) av += dt; else av = -1;
    varv += fart * dt * (13 + q.by * 9 - q.andas * 6) * (sug > 0.05 ? -1 : 1);
    blad.rotation.z = -varv;
    // Den skakar av iver när den blåser. Stängs den av sackar huvudet ihop och den somnar.
    const ner = q.klar ? klam(av / 1.5) : 0, fall = ner * ner * (3 - 2 * ner) * (1 - vaken), andas = Math.max(q.andas, sug), by = Math.max(q.by, nys * 1.5);
    flakt.position.set(q.fot.x, 0, q.fot.z);
    flakt.rotation.z = (q.klar && q.av < 2.6 ? sin(q.av * 9) * 0.045 * klam((2.6 - q.av) * 2) : 0) + sin(t * 34) * 0.02 * sug * sug;
    flakt.rotation.y = P * vand;
    // Kabeln går i en slinga från golvet in till fotens baksida.
    const [bakX, bakZ] = [q.fot.x - sin(P * vand) * 0.98, q.fot.z - cos(P * vand) * 0.98], [k0, k1, k2, k3, k4] = kk.points;
    k0.set(...KABEL);
    k1.set(KABEL[0] + (bakX - KABEL[0]) * 0.25 + 0.3, 0.12, KABEL[2] - 0.75 - vand * 0.1);
    k2.set(KABEL[0] + (bakX - KABEL[0]) * 0.62, 0.12, Math.min(KABEL[2], bakZ) - 0.95 + vand * 1.5);
    k3.set(bakX - sin(P * vand) * 0.42, 0.12, bakZ - cos(P * vand) * 0.42);
    k4.set(bakX + sin(P * vand) * 0.1, 0.16, bakZ + cos(P * vand) * 0.1);
    kp.forEach((e, i) => kk.getPoint(i / (KN - 1), e));
    kabel.satt(kp, () => 0.1);
    // Innan en by drar den in luft och lutar sig bakåt, och sedan blåser den med hela kroppen.
    huvud.rotation.x = fall * 0.72 - andas * (0.2 + sug * 0.22) + by * 0.12 + nys * 0.3 + darr(av - 1.5, 9, 3) * 0.12 * +(av > 1.5) + sin(t * 1.4) * 0.02 * fall;
    huvud.rotation.y = sin(t * 0.8) * 0.12 * fart + fall * 0.35;
    huvud.position.y = 3 - fall * 0.22 + sin(t * 31) * 0.014 * fart;
    ansikte.scale.setScalar(1 + sin(t * 8) * 0.045 * fart + andas * (0.2 + sug * 0.25));
    ogon.scale.y = Math.max(0.1, (1 - fall) * (sin(t * 1.1) > 0.98 ? 0.15 : 1));
    bryn.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * 0.5 * (1 - fall * 1.5); g.position.y = 0.25 + fall * 0.04 + andas * 0.07 - by * 0.03; });
    mun.scale.setScalar(0.6 + 0.75 * fart + sin(t * 8) * 0.08 * fart - andas * 0.7 + by * 0.55);

    for (let i = 0; i < S; i++) {
      const e = bitar[i], w = q.vind(e.x, Math.min(e.z, FLAKT.storm - 1));
      // Bitarna far ut ur öppningen, virvlar och börjar om vid fläkten. Utan vind singlar de ner och blir liggande.
      const bort = klam((-188 - e.z) / 8), m = w * bort;
      e.vz += (m * (11 + q.by * 5 - q.andas * 3) - e.vz) * Math.min(1, dt * (e.y < 0.05 && m < 0.3 ? 9 : 2.6));
      e.vx += ((e.x * 0.42 + sin(t * 2.1 + e.fas) * 2.2) * m - e.vx) * Math.min(1, dt * 2.4);
      e.vy += ((m > 0.25 ? (1.7 + sin(t * 1.6 + e.fas) * 1.5 - e.y) * 2.6 : -1.15 + sin(t * 3 + e.fas) * 0.35) - e.vy) * Math.min(1, dt * 4);
      e.x += e.vx * dt; e.z += e.vz * dt; e.y = Math.max(0.03 + (i % 7) * 0.004, e.y + e.vy * dt);
      const ligger = e.y < 0.07 && m < 0.25;
      if (fart > 0.35 && (e.z > -189.5 || (ligger && slump(i, Math.floor(t * 3)) > 0.985) || Math.abs(e.x) > 13)) { const a = slump(i, t) * 7, r = Math.sqrt(slump(i, t + 1)) * 1.9; e.x = sin(a) * r; e.y = 3 + cos(a) * r; e.z = FLAKT.z - 1.4; e.vz = 9; e.vx = 0; }
      o.position.set(e.x, e.y, e.z);
      if (ligger) o.rotation.set(-P / 2 + sin(e.fas) * 0.14, 0, e.fas);
      else o.rotation.set(t * 5 + e.fas, t * 3.4 + e.fas * 2, 0);
      o.scale.setScalar(e.s * klam((e.z - FLAKT.z + 2) * 1.4));
      o.updateMatrix();
      storm.setMatrixAt(i, o.matrix);
    }
    storm.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < V; i++) {
      const l = (t * (0.75 + slump(i, 51) * 0.35) + slump(i, 52)) % 1, z = FLAKT.z + l * 19, x = (slump(i, 53) - 0.5) * 2 * (FLAKT.halv * 0.8 + l * 19 * 0.72);
      o.position.set(x, 0.5 + slump(i, 54) * 2.4 + sin(l * 9 + i) * 0.25, z);
      o.rotation.set(0, Math.atan2(x, 26), 0);
      o.scale.set(1, 1, Math.max(0.001, fart * (0.85 + q.by * 0.9 - q.andas * 0.4) * sin(l * P) * klam((FLAKT.storm + 3 - z) / 3)));
      o.updateMatrix();
      strek.setMatrixAt(i, o.matrix);
    }
    strek.instanceMatrix.needsUpdate = true;
    lplats.forEach((l, i) => { o.position.copy(l); const drag = fart * 0.55; o.rotation.set(-0.12 - drag * (0.55 + 0.45 * sin(t * (11 + (i % 4) * 2) + i * 2)), 0, sin(i * 5) * 0.12 + sin(t * 9 + i) * 0.05 * fart); o.scale.setScalar(klam((skymmer(l, kv) - 0.95) * 5)); o.updateMatrix(); lappar.setMatrixAt(i, o.matrix); });
    lappar.instanceMatrix.needsUpdate = true;
    bild.rotation.x = -0.03 - fart * (0.1 + 0.07 * sin(t * 10));
    bild.visible = skymmer(p.set(-6.3, 2.2, FRAM + 0.16), kv) > 1.7;

    // Öronen fladdrar och kroppen hukar i motvinden.
    b.hundar.forEach((h, i) => {
      const w = Math.max(q.blaser[i as 0 | 1], i === stor && q.langs >= 0 ? q.vind(v.hundar[i].x, v.hundar[i].z) : 0) * fart;
      if (w < 0.05) return;
      for (const { m, sida } of h.f.oron) (m.rotation.x -= w * (0.55 + sin(t * 23 + sida) * 0.22)), (m.rotation.z += sida * w * 0.35);
      h.f.svans.rotation.x -= w * 0.4;
      h.f.g.position.y -= w * 0.05;
      if (i === stor && q.langs >= 0) (h.f.kropp.rotation.x += 0.12 * w + 0.12 * q.by + sin(t * 8) * 0.03), (h.f.g.position.y -= 0.07 * q.by);
    });

    const vidK = Math.hypot(v.hundar[stor].x - SLADD[1][0], v.hundar[stor].z - FLAKT.storm - 0.4) < 2.2, vidE = Math.hypot(v.hundar[liten].x - ax, v.hundar[liten].z - AVKNAPP.z) < 1.5;
    tassK.rita(t, dt, !q.klar && q.langs < 0 && v.hundar[stor].z > -205, vidK, false);
    overK.rita(t, dt, !q.klar && q.langs < 0 && v.hundar[stor].z > -205 && v.hundar[stor].z < -193, vidK);
    tassE.rita(t, dt, !q.klar && (q.langs > 8 || vidE), vidE);
    overE.rita(t, dt, !q.klar && (q.langs > 8 || vidE), vidE);
    tryckt = mot(tryckt, +q.klar, 18, dt);
    knapp.position.set(ax + 0.35, 0.98, az + 0.34 - tryckt * 0.15);
  }, handelse(sc, h) {
    if (h.typ === 'kontor:flaktav') sc.stot(0.3);
    if (h.typ === 'kontor:blasibort') for (let i = 0; i < 7; i++) sc.varld?.kasta(h.x, 0.6, h.z, sin(i) * 1.6, 1.6 + (i % 3), 4 + (i % 3), '#ffffff', 0.14);
  } };
}
