import * as THREE from 'three';
import { INST } from '../installningar';
import type { Fabriken } from '../regler/fabriken';
import type { Form } from '../regler/kontrollrum';
import { boll, cyl, farga, hud, ihop, malat, pa, ring, ror, sak, slump, svarv, utanSkugga } from './former';
import { hoppain } from './fabriksband';
import { kexmur } from './fabrikshall';
import { avrunda, figurform, fjader, type G, geleform, glaset, grupp, klam, mjuk, P, type P3, polkaror, randsvarv, Skara, synsVid, TON, virvel, vitt } from './fabriksform';
import { Ring, tassmarke, VEMFARG } from './ringar';
import { Slang } from './slang';
import { Handlingsknapp } from './symbol';
import type { Pensel, Varldsvy } from './varldsvy';

/** De två kontrollrummen i bild: gripklon och pressen, och spritspåsen som sprutar en trappa av grädde. */
const F = INST.fabrik, UPP = new THREE.Vector3(0, 1, 0);

// ---------- Glaskulan ----------
/**
 * En kula av glas att sitta i. Locket står öppet tills någon sitter där, och fälls ner med en liten studs.
 * Gångjärnet sitter på den sida där ingen hoppar in eller ut (-1 är vänster och 1 höger). Bakom kulan står en mast, och från den går armen eller slangen.
 */
class Kapsel {
  readonly g;
  private lock = new THREE.Group();
  private oppen = 1;
  private fart = 0;
  /** Mastens topp, räknat från kulans mitt. */
  readonly mast: P3;
  constructor(vy: Varldsvy, vem: 'skall' | 'klibb', [x, y, z]: P3, readonly r: number, private sida: -1 | 1, mastx: number, inuti: G[] = []) {
    const farg = VEMFARG[vem], ljus = vem === 'skall' ? '#8cc5f7' : '#ffd277', H = r * 0.62, mz = -Math.sqrt((r + 0.36) ** 2 - mastx ** 2);
    this.mast = [mastx, 0.45 + 11.6 * 0.29, mz];
    this.g = grupp(vy, x, y, z, 6);
    // Skålen under är randig som en karamell, med en kudde att sitta på.
    this.g.add(sak(ihop([
      randsvarv(avrunda([[0, 0.02], [r * 0.5, 0.02], [r * 0.62, 0.12], [r * 0.9, H * 0.5], [r, H], [r, H + 0.04]], 2), { rander: 7 }),
      svarv(avrunda([[r * 0.98, H - 0.02], [r * 1.06, H + 0.02], [r * 1.07, H + 0.2], [r * 0.95, H + 0.24], [r * 0.9, H + 0.02], [r * 0.6, 0.5], [0, 0.44]], 1), (a, b, c) => (b > H - 0.03 && Math.hypot(a, c) > r * 0.88 ? TON.gradde : '#ffd9e2'), 42),
      pa(boll(r * 0.55, farg, 18), 0, 0.46, 0, [0, 0, 0], [1, 0.26, 1]), pa(boll(r * 0.4, ljus, 16), 0, 0.55, 0, [0, 0, 0], [1, 0.24, 1]), ...inuti,
      // Gångjärnet, och masten som sitter fast i skålen med två fästen.
      pa(cyl(0.15, 0.15, 0.9, TON.gradde, 12), sida * r * 1.06, H + 0.12, 0, [P / 2, 0, 0]), ...[[0.62, 0.86], [H + 0.1, 1]].map(([h, k]) => ror([[mastx * k, h, -r * k], [mastx, h, mz]], 0.1, TON.gradde, 2, 8)),
      ...Array.from({ length: 12 }, (_, i) => pa(cyl(0.17, 0.17, 0.29, i % 2 ? TON.gradde : vem === 'skall' ? TON.rod : farg, 12), mastx, 0.45 + i * 0.29, mz)), pa(boll(0.27, TON.gradde, 14), mastx, 0.45 + 11.6 * 0.29, mz),
    ]), 0.045));
    const glas = new THREE.Mesh(farga(new THREE.SphereGeometry(r, 30, 16, 0, 2 * P, 0, P * 0.6).translate(0, H + r * 0.3, 0), '#dff5ff'), glaset);
    glas.renderOrder = 3;
    const ram = utanSkugga(sak(ihop([pa(ring(r * 0.97, 0.075, farg), 0, H + 0.16, 0, [P / 2, 0, 0]), pa(cyl(r * 0.2, r * 0.26, 0.14, farg, 18), 0, H + r * 1.3, 0), ...[2.2, 4.08].map((v) => ror(Array.from({ length: 9 }, (_, i): P3 => { const u = 0.16 + (i / 8) * 1.72; return [Math.sin(u) * Math.sin(v) * r * 1.005, H + r * 0.3 + Math.cos(u) * r * 1.005, Math.sin(u) * Math.cos(v) * r * 1.005]; }), 0.045, farg, 14, 6)), pa(boll(0.16, TON.gradde, 10), 0, H + r * 1.3 + 0.16, 0)]), 0.035));
    this.lock.position.set(sida * r, H, 0);
    glas.position.set(-sida * r, -H, 0);
    ram.position.set(-sida * r, -H, 0);
    this.lock.add(glas, ram);
    this.g.add(this.lock);
  }
  steg(dt: number, stangd: boolean) {
    this.fart += ((stangd ? 0 : 1) - this.oppen) * 80 * dt;
    this.fart *= Math.exp(-dt * 9);
    this.oppen = Math.max(-0.02, this.oppen + this.fart * dt);
    this.lock.rotation.z = -this.sida * this.oppen * 1.25;
  }
}

// ---------- Gripklon ----------
/** Ett finger på klon, med leden i origo. Det pekar nedåt och böjer sig inåt. */
const finger = () => ihop([ror([[0, 0, 0], [0.34, -0.2, 0], [0.62, -0.62, 0], [0.56, -1.05, 0], [0.26, -1.32, 0]], 0.115, TON.gradde, 16, 9), pa(boll(0.17, VEMFARG.skall, 10), 0, 0, 0), pa(boll(0.13, TON.rod, 9), 0.25, -1.33, 0)]);
function klovy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const { klo: K } = f, { stopp, r } = K.d, [a, , c] = stopp, x = a[0], hall = vy.v.med('klibb'), echo = vy.v.med('skall');
  // Skenan: två lister med slipers, på ben ner i skummet.
  const y = (z: number) => a[1] + ((c[1] - a[1]) * (a[2] - z)) / (a[2] - c[2]), z0 = a[2] + 2.4, z1 = c[2] - 2.2, sliper: [number, G][] = [];
  const hojd = (z: number) => y(klam(z, c[2], a[2]));
  for (const s of [-1, 1]) for (const [p, q] of [[z0, a[2]], [a[2], c[2]], [c[2], z1]]) pensel.stort((p + q) / 2, ror([[x + s * 0.72, hojd(p) + 0.12, p], [x + s * 0.72, hojd(q) + 0.12, q]], 0.12, TON.mint, 2, 9), pa(boll(0.13, TON.mint, 9), x + s * 0.72, hojd(p) + 0.12, p), pa(boll(0.13, TON.mint, 9), x + s * 0.72, hojd(q) + 0.12, q));
  for (let z = z0 - 0.4; z > z1; z -= 1.3) sliper.push([z, pa(cyl(0.11, 0.11, 2.1, TON.gradde, 8), x, hojd(z) + 0.02, z, [0, 0, P / 2])]);
  for (const [z, g] of sliper) pensel.stort(z, g);
  for (let z = -148; z > -167; z -= 4.6) for (const s of [-1, 1]) pensel.stort(z, pa(cyl(0.14, 0.19, hojd(z) + 1.7, TON.gradde, 10), x + s * 0.72, (hojd(z) - 1.7) / 2, z), pa(ring(0.2, 0.07, TON.mint), x + s * 0.72, hojd(z) * 0.4 - 0.4, z, [P / 2, 0, 0]));
  for (const z of [z0, z1]) pensel.stort(z, ...[-1, 1].map((s) => pa(boll(0.3, TON.rod, 14), x + s * 0.72, hojd(z) + 0.2, z)));

  // Styrspaken i kulan lutar åt samma håll som den lilla styr.
  const SPAK: P3 = [0.74, 1.03, -0.8], kapsel = new Kapsel(vy, 'skall', a, r, 1, 0.35, [pa(cyl(0.5, 0.62, 0.5, TON.gradde, 18), SPAK[0], 0.75, SPAK[2]), pa(cyl(0.44, 0.44, 0.06, '#ffd3dc', 18), SPAK[0], 1.02, SPAK[2])]), bit = vy.bitar.at(-1)!;
  const spak = utanSkugga(sak(ihop([pa(cyl(0.05, 0.05, 0.42, TON.plommon, 8), 0, 0.2, 0), pa(boll(0.15, VEMFARG.skall, 12), 0, 0.46, 0)]), 0.03));
  spak.position.set(...SPAK);
  kapsel.g.add(spak);
  hoppain(vy, 'skall', a[1], a[2], 'klon', () => (K.oppen ? K.dorr : null), 6);

  // Armen är en lång polkagris, och klon hänger i ett lakritsrep.
  const rod = new THREE.Color(TON.rod), vit = new THREE.Color(TON.gradde), N = 34, arm = new Slang(N, 10, (i, j) => (((i * 0.55 + j / 5) % 2) + 2) % 2 < 1 ? rod : vit, 0.05), lina = new THREE.Mesh(cyl(0.05, 0.05, 1, TON.lakrits, 7).translate(0, -0.5, 0), malat);
  const klon = new THREE.Group(), nav = sak(ihop([
    svarv(avrunda([[0, -0.24], [0.44, -0.24], [0.6, 0], [0.56, 0.36], [0.3, 0.56], [0, 0.54]], 2), (_x, b) => (b > 0.4 ? TON.gradde : TON.rod), 30), pa(ring(0.14, 0.05, TON.lakrits), 0, 0.62, 0),
    // Den ser glad ut.
    ...[-1, 1].flatMap((s) => [pa(boll(0.13, '#fffdf4', 12), s * 0.19, 0.2, 0.45, [0, 0, 0], [1, 1.15, 0.5]), pa(boll(0.065, '#2b1c29', 9), s * 0.18, 0.19, 0.52, [0, 0, 0], [1, 1.1, 0.5])]), ror([[-0.13, -0.01, 0.53], [0, -0.07, 0.54], [0.13, -0.01, 0.53]], 0.026, '#2b1c29', 6, 6),
  ]), 0.045);
  klon.add(nav);
  const fingrar = new Skara(vy, finger(), 3), led = new THREE.Object3D(), M = new THREE.Matrix4();
  led.rotation.order = 'YXZ';
  const allt = vitt(vy, a[2], 30);
  allt.add(arm.g, lina, klon);
  // På golvet syns var klon kommer ner.
  const sikte = new Ring(1.05, 'skall', 'klick'), siktet = grupp(vy, 0, 0, a[2], 30), knapp = new Handlingsknapp('skall', 0.7), jag = grupp(vy, 0, 0, a[2], 30);
  siktet.add(sikte.g);
  jag.add(knapp.g);
  const nu = { x: K.klo.x, y: K.klo.y, z: K.klo.z }, topp = new THREE.Vector3(), fot = new THREE.Vector3(), punkter = Array.from({ length: N }, () => new THREE.Vector3()), kurva = new THREE.CubicBezierCurve3();
  let grip = 0, joy = [0, 0], syn = 1;
  const delar = [allt, siktet, jag].map((g) => vy.bitar.find((q) => q.g === g)!);
  vy.uppdatera.push((t, dt) => {
    const [px, py, pz] = K.plats, { klo } = K, hopfalld = K.klar || K.kula.nr > 1, mj = Math.min(1, dt * (hopfalld ? 3 : 60));
    bit.z = pz;
    for (const q of delar) q.z = pz;
    if (!(fingrar.g.visible = synsVid(vy, pz, 50, 24))) return;
    kapsel.g.position.set(px, py + Math.sin(t * 20) * 0.012 * klam(K.kula.fart / 3), pz);
    // Locket går upp när båda är uppe på våningen, och ner när någon har satt sig. Till sist går det upp strax innan den hoppar ut.
    kapsel.steg(dt, !K.oppen && !K.klar && !(K.kula.nr > 1 && f.press.klar) && (!K.kula.inne || (!vy.v.hundar[echo].snurr && vy.v.hundar[echo].ombord === 'klon')));
    joy = [joy[0] + (klam(klo.vx / 6, -1, 1) - joy[0]) * Math.min(1, dt * 14), joy[1] + (klam(klo.vz / 6, -1, 1) - joy[1]) * Math.min(1, dt * 14)];
    spak.rotation.set(joy[1] * 0.6, 0, -joy[0] * 0.6);
    // Vid den sista hållplatsen fälls armen ihop bakom kulan, ur vägen för den som ska ut.
    const mal = hopfalld ? { x: px + 1.7, y: py + 4.4, z: pz - 4.4 } : klo;
    nu.x += (mal.x - nu.x) * mj;
    nu.y += (mal.y - nu.y) * mj;
    nu.z += (mal.z - nu.z) * mj;
    const H = py + F.klo.tak + 1.15;
    topp.set(nu.x, hopfalld ? Math.max(nu.y + 1.1, 0) : H, nu.z);
    fot.set(px + kapsel.mast[0], py + kapsel.mast[1], pz + kapsel.mast[2]);
    const l = Math.hypot(topp.x - fot.x, topp.z - fot.z);
    kurva.v0.copy(fot);
    kurva.v1.set(fot.x, fot.y + 2.2 + l * 0.06, fot.z);
    kurva.v2.set(topp.x + (fot.x - topp.x) * 0.34, topp.y + 1.1 + l * 0.05, topp.z + (fot.z - topp.z) * 0.34);
    kurva.v3.copy(topp);
    punkter.forEach((p, i) => kurva.getPoint(i / (N - 1), p));
    arm.satt(punkter, (i) => 0.21 - 0.06 * (i / (N - 1)));
    const sx = klo.har ? Math.atan2(klo.gz, F.klo.hang) : -klo.vz * 0.02, sz = klo.har ? Math.atan2(klo.gx, F.klo.hang) : -klo.vx * 0.02;
    klon.position.set(nu.x, nu.y, nu.z);
    klon.rotation.set(-sx, 0, sz);
    lina.position.copy(topp);
    lina.scale.y = Math.max(0.05, topp.y - nu.y - 0.6);
    grip += ((hopfalld ? 0.7 : klo.grip) - grip) * Math.min(1, dt * 18);
    klon.updateMatrix();
    fingrar.borja();
    for (let i = 0; i < 3; i++) {
      led.position.set(Math.sin(i * 2.094 + 0.5) * 0.4, -0.1, Math.cos(i * 2.094 + 0.5) * 0.4);
      led.rotation.set(0, i * 2.094 + 0.5 - P / 2, 0.62 - grip * 0.62 + Math.sin(t * 3 + i) * 0.02);
      led.updateMatrix();
      fingrar.matris(M.multiplyMatrices(klon.matrix, led.matrix));
    }
    fingrar.klar();
    // Siktet på golvet, och knappen när vännen står rätt eller när golvet är där.
    const bar = vy.v.hundar[hall], golv = K.golv(klo.x, klo.z), over = K.nar, visa = K.kula.inne && !hopfalld && klo.lage === 'fri' && K.kula.f === 0 && !K.over && !vy.film;
    syn += ((visa ? 1 : 0) - syn) * Math.min(1, dt * 8);
    siktet.position.set(klo.x, (golv ?? -0.95) + 0.07, klo.z);
    sikte.rita(t, dt, { visa, nara: klo.har ? golv !== null && golv !== K.d.golv[K.kula.nr].y : over });
    jag.position.set(over && !klo.har ? bar.x : klo.x, (over ? bar.y : golv ?? -0.9) + (klo.har ? 0.6 : 2.5), over && !klo.har ? bar.z : klo.z);
    knapp.rita(t, dt, visa && (klo.har ? golv !== null && K.d.golv.indexOf(K.d.golv.find((q) => q.y === golv)!) > K.kula.nr : over));
  });
}

// ---------- Pressen och porten ----------
const FORMER: Form[] = ['ben', 'stjarna', 'hjarta', 'blomma'];
function pressvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const { press } = f, { bord, former, port } = press.d, HX = bord.x + bord.r * 0.62, klibb = vy.v.med('klibb'), n = former.length;
  // Bordet är ett tårtfat med fyra formar och gula knoppar runt kanten.
  const fat = grupp(vy, bord.x, 0, bord.z, 6), skiva = sak(ihop([
    svarv([[0, 0.94], [bord.r * 0.98, 0.94], [bord.r * 1.02, 0.99], [bord.r * 1.02, 1.12], [bord.r * 0.97, 1.18], [0, 1.18]], (a, b, c) => (Math.hypot(a, c) > bord.r * 0.93 ? VEMFARG.klibb : b > 1.1 ? '#fff8ec' : '#ffd3dc'), 48),
    ...Array.from({ length: 12 }, (_, i) => pa(boll(0.115, TON.gradde, 9), Math.sin((i * P) / 6) * bord.r * 1.02, 1.06, Math.cos((i * P) / 6) * bord.r * 1.02)),
    ...former.flatMap((vad, i) => {
      // Var form är en grund skål i figurens form, med gelé i. Mitten ligger rätt under pressen när den har kommit fram.
      const v = P / 2 - (i * 2 * P) / n, kant = farga(new THREE.ExtrudeGeometry(figurform(vad, 0.14), { depth: 0.1, bevelEnabled: false, curveSegments: 8 }), '#e8b45c'), lagg = (g: G, y: number) => g.rotateX(-P / 2).scale(0.62, 1, 0.62).rotateY(v - P / 2).translate(Math.sin(v) * bord.r * 0.62, y, Math.cos(v) * bord.r * 0.62);
      return [lagg(kant, 1.17), lagg(geleform(vad, 1, 0.12), 1.3)];
    }),
  ]), 0.045);
  fat.add(skiva);
  pensel.stort(bord.z, svarv([[0, 0], [1.1, 0], [1.15, 0.12], [0.6, 0.34], [0.5, 0.6], [0.72, 0.95], [0, 0.96]], (_a, b) => (b > 0.3 && b < 0.62 ? TON.rod : TON.gradde), 30).translate(bord.x, 0, bord.z));
  // Pressen hänger i en båge bakom bordet.
  const bz = bord.z - bord.r - 0.55;
  pensel.stort(bz, polkaror([[HX, 0, bz], [HX, 2.6, bz], [HX, 4.1, bz + 0.2], [HX, 4.75, bz + 1.2], [HX, 4.6, bord.z - 0.5], [HX, 4.3, bord.z]], 0.24, { sidor: 14 }), svarv([[0, 0], [0.7, 0], [0.72, 0.14], [0.4, 0.4], [0, 0.42]], TON.gradde, 22).translate(HX, 0, bz),
    // Hylsan som stången glider i.
    svarv(avrunda([[0.13, -0.36], [0.36, -0.36], [0.44, 0], [0.36, 0.36], [0.13, 0.36]], 2), (_a, b) => (Math.abs(b) < 0.12 ? TON.gradde : TON.mint), 24).translate(HX, 4.34, bord.z));
  const huvud = grupp(vy, HX, 0, bord.z, 4), stamp = sak(ihop([
    svarv([[0, 0], [0.86, 0], [0.94, 0.08], [0.94, 0.42], [0.8, 0.6], [0.4, 0.78], [0.3, 1.1], [0.12, 1.12], [0.12, 3.2], [0, 3.2]], (_a, b) => (b < 0.1 ? TON.plommonljus : b < 0.46 ? VEMFARG.skall : b < 1.12 ? TON.gradde : TON.plommonljus), 30), pa(boll(0.25, TON.rod, 14), 0, 3.3, 0, [0, 0, 0], [1, 0.86, 1]),
    ...[-1, 1].flatMap((s) => [pa(boll(0.14, '#fffdf4', 12), s * 0.26, 0.3, 0.86, [0, 0, 0], [1, 1.15, 0.5]), pa(boll(0.07, '#2b1c29', 9), s * 0.25, 0.29, 0.93, [0, 0, 0], [1, 1.1, 0.5])]),
  ]), 0.045);
  huvud.add(stamp);
  vy.grepp.set('bordet', () => { const h = vy.v.hundar[klibb], a = Math.atan2(h.x - bord.x, h.z - bord.z); return { p: [bord.x + Math.sin(a) * bord.r * 0.98, 1.08, bord.z + Math.cos(a) * bord.r * 0.98], r: 0.17, ut: 0.5 }; });
  const krets = vy.ring(bord.r + 0.55, 'klibb', 'hall', bord.x, 0.05, bord.z), tass = grupp(vy, bord.x - 3.6, 0.05, bord.z + 1.4, 3), mark = new THREE.Mesh(tassmarke('klibb', 1.5), malat), knapp = new Handlingsknapp('skall', 0.8), visa = grupp(vy, HX, 0, bord.z, 4);
  tass.add(mark);
  visa.add(knapp.g);

  // Porten: ett stort pepparkakshus-lock med hål i samma former.
  const B = port.b * 2, dorr = grupp(vy, port.x, 0, port.z, 4), kaka = new THREE.Shape(), H = 2.55;
  kaka.moveTo(-B / 2, 0).lineTo(B / 2, 0).lineTo(B / 2, H - 0.7).quadraticCurveTo(B / 2, H, B / 2 - 0.8, H).quadraticCurveTo(0, H + 0.42, -B / 2 + 0.8, H).quadraticCurveTo(-B / 2, H, -B / 2, H - 0.7).lineTo(-B / 2, 0);
  const plats = port.hal.map((_, k): [number, number] => { const [hx, hy] = press.halet(k); return [hx - port.x, hy]; });
  const flyttad = (s: THREE.Shape, dx: number, dy: number, k: number) => s.getPoints(8).map((p) => new THREE.Vector2(p.x * k + dx, p.y * k + dy));
  port.hal.forEach((vad, k) => kaka.holes.push(new THREE.Path(flyttad(figurform(vad, 0.06), plats[k][0], plats[k][1], 0.6))));
  const kanter = port.hal.map((vad, k) => ror(flyttad(figurform(vad, 0.17), plats[k][0], plats[k][1], 0.6).filter((_, i) => i % 2 === 0).map((p): P3 => [p.x, p.y, 0.27]), 0.05, '#fff8ec', 70, 6));
  dorr.add(sak(ihop([
    farga(new THREE.ExtrudeGeometry(kaka, { depth: 0.36, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.18), (a, b) => (slump(Math.round(a * 4), Math.round(b * 4)) > 0.8 ? '#b8763c' : '#cf8a4c')), ...kanter,
    // Det som syns genom hålen när de är tomma.
    pa(cyl(1, 1, 1, '#6b3f28', 4).rotateY(P / 4), 0, 1.35, -0.2, [0, 0, 0], [(B - 0.3) * 0.7071, 1.7, 0.08]),
    // Kristyr längs överkanten.
    ror(Array.from({ length: 25 }, (_, i): P3 => { const a = (i / 24) * 2 - 1; return [a * (B / 2 - 0.12), H - 0.12 + 0.2 * (1 - a * a) - (Math.abs(a) > 0.9 ? (Math.abs(a) - 0.9) * 4 : 0) + Math.sin(i * P) * 0, 0.24]; }), 0.075, '#fff8ec', 60, 7),
    ...Array.from({ length: 9 }, (_, i) => pa(boll(0.12, i % 2 ? '#ffd257' : TON.rosamork, 9), ((i / 8) * 2 - 1) * (B / 2 - 0.3), 0.26, 0.24, [0, 0, 0], [1, 1, 0.6])),
  ]), 0.05));
  // Grindstolparna och muren på båda sidor.
  pensel.stort(port.z, ...kexmur(-13.6, -port.b - 0.75, port.z, 1.75, 3, ['#63cba6', '#b8ecd8']), ...kexmur(port.b + 0.75, 13.6, port.z, 1.75, 7, ['#63cba6', '#b8ecd8']), ...[-1, 1].flatMap((s) => [polkaror([[s * (port.b + 0.36), 0, port.z], [s * (port.b + 0.36), 2.9, port.z]], 0.26, { sidor: 14 }), pa(virvel(0.62, 0.42, { rander: 4 }), s * (port.b + 0.36), 3.3, port.z)]));

  const figurer = Object.fromEntries(FORMER.map((vad) => { const g = sak(geleform(vad, 0.6, 0.55), 0.035); g.visible = false; vy.rot.add(g); return [vad, g]; })) as Record<Form, THREE.Group>;
  const satta = port.hal.map((vad, k) => { const g = utanSkugga(sak(geleform(vad, 0.6, 0.6), 0.03)); g.position.set(plats[k][0], plats[k][1], 0.02); dorr.add(g); return { g, f: press.fyllt[k] ? 1 : 0 }; });
  let vinkel = press.varv, glapp = 0, lysa = 0;
  vy.uppdatera.push((t, dt) => {
    if (!synsVid(vy, bord.z, 46, 22)) return void FORMER.forEach((q) => (figurer[q].visible = false));
    // Bordet klickar till i varje läge.
    vinkel += (press.varv - vinkel) * Math.min(1, dt * 22);
    skiva.rotation.y = (vinkel * 2 * P) / n;
    glapp = Math.max(0, glapp - dt * 3);
    if (press.lage === 'upp' && press.y > 0.9) glapp = 1;
    skiva.position.y = -Math.sin(glapp * 9) * glapp * 0.07;
    huvud.position.y = 1.42 + (1 - press.y) * 1.75 + (press.lage === 'uppe' ? Math.sin(t * 2.2) * 0.05 : 0);
    stamp.scale.set(1 + glapp * 0.07, 1 - glapp * 0.09, 1 + glapp * 0.07);
    const passar = press.passar && !press.flyger && press.lage === 'uppe', haller = press.snurrar, kan = !press.klar && !vy.film && f.klo.kula.nr > 1 && f.klo.kula.inne;
    krets.rita(t, dt, { visa: !press.klar && !vy.film && f.klo.kula.nr > 0, nara: !passar && vy.lockar(bord.x, bord.z, bord.r + 2, (k) => k.formaga === 'klibb'), haller });
    lysa += ((kan && !passar && !haller && !press.flyger && vy.v.hundar[klibb].z > port.z ? 1 : 0) - lysa) * Math.min(1, dt * 6);
    tass.visible = lysa > 0.03;
    mark.scale.setScalar(lysa * (1 + Math.sin(t * 5) * 0.08));
    knapp.g.position.y = 4.9;
    knapp.rita(t, dt, kan && passar);
    // Figuren som flyger: snurrar i en båge in i sitt hål, eller studsar av porten och smälter på golvet.
    const q = press.flyger;
    for (const vad of FORMER) figurer[vad].visible = q?.form === vad;
    if (q) {
      const g = figurer[q.form], u = Math.min(1, q.t), s = Math.max(0, q.t - 1), [ax, ay, az] = q.fran, [bx, by, bz_] = q.till;
      if (s === 0) (g.position.set(ax + (bx - ax) * u, ay + (by - ay) * u + 4 * 2.1 * u * (1 - u), az + (bz_ - az) * u)), g.rotation.set(-(1 - u) * P * 2.5, 0, 0), g.scale.setScalar(1 + Math.sin(u * P) * 0.25);
      else {
        const fall = klam(s / 0.42), ned = klam((s - 0.42) / 0.7);
        g.position.set(bx, by + (0.16 - by) * fall * fall + Math.sin(fall * P) * 0.5, bz_ + fall * 1.7);
        g.rotation.set(-fall * P * 1.5, 0, 0);
        g.scale.set(1 + ned * 0.5, 1 + ned * 0.5, 1 - ned * 0.9);
        if (ned > 0.9) g.scale.multiplyScalar((1 - ned) * 10);
      }
    }
    satta.forEach((q, k) => {
      q.f = press.fyllt[k] ? Math.min(1, q.f + dt * 2.6) : 0;
      q.g.visible = q.f > 0;
      q.g.scale.setScalar(0.85 + fjader(q.f) * 0.15 + (1 - q.f) * 0.3);
    });
    dorr.position.y = -mjuk(press.sjunkit) * 3.4 + (press.sjunkit > 0 && press.sjunkit < 1 ? Math.sin(t * 40) * 0.02 : 0);
    dorr.visible &&= press.sjunkit < 1;
  });
}

// ---------- Spritsen ----------
/** Ett varv spritsad grädde: en tjock, mjuk rulle med räfflor som vrider sig uppåt, så att varven hänger ihop. */
const VRID = 0.5;
const varvet = (R: number, h: number): G => {
  const N = 56, topp = new THREE.Color('#fffdf6'), skugga = new THREE.Color('#f3d3bd'), c = new THREE.Color();
  const rad = (k: number, y: number, vag: number): P3[] => Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * P, q = R * k * (1 + vag * Math.cos((a - y * VRID) * 14)); return [Math.cos(a) * q, y * h, Math.sin(a) * q]; });
  return farga(hud([rad(0.3, 0, 0), rad(0.8, 0.02, 0.01), rad(0.94, 0.16, 0.022), rad(1.01, 0.4, 0.03), rad(1.01, 0.62, 0.03), rad(0.94, 0.86, 0.022), rad(0.8, 1, 0.012), rad(0.4, 1.03, 0), rad(0.02, 1.03, 0)], true, false), (a, b, d) => {
    const r = Math.hypot(a, d) / R, fara = 0.5 - 0.5 * Math.cos((Math.atan2(d, a) - (b / h) * VRID) * 14);
    return c.copy(topp).lerp(skugga, klam((r > 0.6 ? fara * 0.5 : 0) + klam(0.3 - b / h) * 1.4));
  });
};
function spritsvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const { sprits } = f, { kula, klickar, topp } = sprits.d, LAGER = 0.37, KOLV = [1, -0.3], kapsel = new Kapsel(vy, 'klibb', [kula.x, 0, kula.z], kula.r, -1, -0.75, [pa(cyl(0.5, 0.62, 0.46, TON.gradde, 18), KOLV[0], 0.75, KOLV[1])]);
  // Kolven som den stora trycker ner, och hissen under kulan.
  const kolv = utanSkugga(sak(ihop([pa(cyl(0.09, 0.09, 0.7, TON.plommonljus, 10), 0, 0.1, 0), pa(cyl(0.36, 0.36, 0.13, VEMFARG.klibb, 20), 0, 0.5, 0)]), 0.03)), pelare = grupp(vy, kula.x, 0, kula.z, 4), hiss = sak(polkaror([[0, 0, 0], [0, 1, 0]], 0.62, { sidor: 20, varv: 0.3, andar: false }), 0.04);
  kolv.position.set(KOLV[0], 1, KOLV[1]);
  kapsel.g.add(kolv);
  pelare.add(hiss);
  pensel.stort(kula.z, svarv([[0, 0], [1.5, 0], [1.54, 0.05], [1.2, 0.1], [0, 0.1]], TON.rod, 32).translate(kula.x, 0, kula.z));
  hoppain(vy, 'klibb', 0, kula.z, 'spritsen', () => (sprits.oppen && f.press.klar ? sprits.dorr : null), 6);
  // Påsen med randigt tyg och ett räfflat munstycke. Origo är munstyckets spets.
  const pase = grupp(vy, 0, 0, kula.z, 14), tyg = sak(farga(hud(([[0.2, 0.42], [0.42, 0.7], [0.8, 1.35], [0.88, 1.85], [0.6, 2.3], [0.26, 2.5], [0.34, 2.68], [0.44, 2.84], [0.1, 2.8]] as const).map(([r, y], k) => Array.from({ length: 28 }, (_, i): P3 => { const a = (i / 28) * 2 * P, v = r * (1 + (k > 4 ? 0.09 : 0.025) * Math.cos(a * 7)); return [Math.cos(a) * v, y, Math.sin(a) * v]; })), true, false), (a, _y, c) => (Math.floor((Math.atan2(c, a) / P + 1) * 7) % 2 ? '#ff9bb0' : '#fff8ec')), 0.045), spets = sak(ihop([
    farga(new THREE.CylinderGeometry(0.3, 0.13, 0.62, 14).translate(0, 0.31, 0), (a, _y, c) => (Math.floor((Math.atan2(c, a) / P + 1) * 7) % 2 ? '#c9c3d6' : '#aaa3bd')), pa(ring(0.3, 0.06, TON.gradde), 0, 0.6, 0, [P / 2, 0, 0]),
  ]), 0.035);
  pase.add(tyg, spets);
  const slang = new Slang(26, 9, (i) => (i % 4 < 2 ? new THREE.Color(VEMFARG.klibb) : new THREE.Color(TON.gradde)), 0.045), slangen = vitt(vy, kula.z, 14);
  slangen.add(slang.g);
  const strale = new THREE.Mesh(cyl(0.15, 0.17, 1, '#fff8ec', 12).translate(0, -0.5, 0), malat), stralen = grupp(vy, 0, 0, kula.z, 14);
  stralen.add(strale);
  const lager = klickar.map((q) => Math.max(2, Math.round(q.topp / LAGER))), klick = new Skara(vy, varvet(1.18, 0.5), lager.reduce((a, b) => a + b, 0), { kant: 0.045 }), stross = new Skara(vy, pa(cyl(0.045, 0.045, 0.2, '#fff', 6), 0, 0, 0, [0, 0, P / 2]), 40, { kant: 0, skugga: false, farger: true });
  const krets = klickar.map((q) => vy.ring(q.r + 0.12, 'klibb', 'hall', q.x, 0.06, q.z)), punkter = Array.from({ length: 26 }, () => new THREE.Vector3()), kurva = new THREE.CubicBezierCurve3(), STROSSEL = ['#ff5f8d', '#6fc7dd', '#ffd257', '#7fd257', '#b48cf2'];
  const nu = { ...sprits.munstycke }, klar: number[] = klickar.map((_, k) => +(sprits.fyllt[k] >= 1));
  const sist = { ...nu };
  let tryck = 0, darr = 0, undan = +sprits.klar;
  vy.uppdatera.push((t, dt) => {
    if (!synsVid(vy, kula.z, 46, 24)) return void (klick.g.visible = stross.g.visible = false);
    const { munstycke: m, fyllt, hiss: upp } = sprits, y = upp * topp, over = upp > 0 || sprits.klar, sitter = sprits.inne && vy.v.hundar[vy.v.med('klibb')].ombord === 'spritsen';
    kapsel.g.position.y = y + (upp > 0 && upp < 1 ? Math.sin(t * 34) * 0.015 : 0);
    kapsel.steg(dt, sitter && upp < 1);
    hiss.scale.y = Math.max(0.01, y + 0.05);
    pelare.visible &&= y > 0.02;
    tryck += (sprits.tryck - tryck) * Math.min(1, dt * 16);
    kolv.position.y = 1.02 - tryck * 0.3;
    // När allt är sprutat viker sig påsen undan, ut mot kulan.
    const mal = over ? { x: kula.x - 2.6, y: y + 2.1, z: kula.z - 1.4 } : m, k = Math.min(1, dt * 30);
    if (!over) (undan = 0), (nu.x += (mal.x - nu.x) * k), (nu.y += (mal.y - nu.y) * k), (nu.z += (mal.z - nu.z) * k), Object.assign(sist, nu);
    else {
      // Den tar fart och bromsar in, så att den aldrig rycker till.
      undan = Math.min(1, undan + dt / 1.1);
      const e = mjuk(undan);
      nu.x = sist.x + (mal.x - sist.x) * e;
      nu.y = sist.y + (mal.y - sist.y) * e;
      nu.z = sist.z + (mal.z - sist.z) * e;
    }
    const lutar = over ? mjuk(undan, 0, 0.3) : 1, vinkel = (d: number) => klam(d * 0.16, -0.75, 0.75) * lutar;
    darr = sprits.sprutar ? Math.sin(t * 46) * 0.018 : 0;
    pase.position.set(nu.x + darr, nu.y, nu.z);
    pase.rotation.set(vinkel(mal.z - nu.z), 0, -vinkel(mal.x - nu.x));
    // Den kläms ihop när den stora trycker, och sväller igen när den släpper.
    const kl = tryck * 0.24 + (sprits.sprutar ? Math.sin(t * 19) * 0.02 : 0);
    tyg.scale.set(1 - kl, 1 - kl * 0.35, 1 - kl);
    kurva.v0.set(kula.x + kapsel.mast[0], y + kapsel.mast[1], kula.z + kapsel.mast[2]);
    // Slangen sitter i påsens hals, även när påsen lutar.
    kurva.v3.set(0, 2.74 - kl * 0.8, 0).applyEuler(pase.rotation).add(pase.position);
    const l = kurva.v0.distanceTo(kurva.v3);
    kurva.v1.copy(kurva.v0).addScaledVector(UPP, 1.5 + l * 0.16);
    kurva.v2.set(0, 1.4 + l * 0.12, 0).applyEuler(pase.rotation).add(kurva.v3);
    punkter.forEach((p, i) => kurva.getPoint(i / 25, p));
    // En klump grädde vandrar genom slangen när det trycks.
    slang.satt(punkter, (i) => 0.15 + (sprits.sprutar ? 0.055 * Math.max(0, Math.sin(i * 0.9 - t * 15)) : 0));
    klick.borja();
    stross.borja();
    klickar.forEach((q, n) => {
      // Den som sjunker får bara bli lite bredare. Kroppen är lika smal som förut, och den lilla står tätt intill.
      const antal = lager[n], platt = 1 - (1 - F.sprits.kvar) * sprits.platt[n], hel = (q.topp * platt) / antal, f0 = fyllt[n] * antal, bred = 1 + 0.05 * sprits.platt[n], skak = sprits.skakar(n), vagg = Math.sin(t * 17 + n) * 0.05 * skak;
      for (let i = 0; i < antal && f0 > i; i++) { const s = klam(f0 - i), sist = i === antal - 1; const br = (0.5 + 0.5 * mjuk(s)) * (1.07 - 0.12 * (i / Math.max(1, antal - 1))), hj = ((hel + (sist ? 0.04 : 0.15)) / 0.5) * mjuk(s); klick.satt(q.x + vagg * (i / antal), i * hel - 0.05, q.z, [0, i * -VRID * 0.77 + n, 0], [br * bred, hj, br * bred]); }
      klar[n] = fyllt[n] >= 1 ? Math.min(1, klar[n] + dt * 2.2) : 0;
      if (klar[n] > 0) for (let i = 0; i < 7; i++) { const a = i * 0.9 + n, d = 0.78 + slump(i, n) * 0.24; stross.satt(q.x + Math.cos(a) * d + vagg, q.topp * platt + 0.03 + (1 - klar[n]) * 1.4, q.z + Math.sin(a) * d, [0, a * 3, 0], klar[n], STROSSEL[(i + n) % 5]); }
      krets[n].rita(t, dt, { visa: sitter && n === sprits.nr && !vy.film, nara: true, haller: sprits.sprutar });
    });
    klick.klar();
    stross.klar();
    stralen.visible &&= sprits.sprutar;
    const n = sprits.nr;
    if (n < klickar.length) (stralen.position.set(m.x, m.y + 0.04, m.z)), (strale.scale.set(1 + Math.sin(t * 30) * 0.1, Math.max(0.05, m.y - sprits.hojd(n) + 0.1), 1));
  });
}

export function kontrollvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  klovy(vy, f, pensel);
  pressvy(vy, f, pensel);
  spritsvy(vy, f, pensel);
}
