import * as THREE from 'three';
import { INST } from '../installningar';
import type { Havet } from '../regler/havet';
import { botten } from '../varldar/korallrevet';
import type { Bubblor } from './bubblor';
import { boll, cyl, farga, kantad, pa, ring, ror, sak, svarv } from './former';
import { Flock, ihav, samman } from './havsfarg';
import { hjarnkorall, sjostjarna } from './korall';
import { VEMFARG } from './ringar';
import type { Sandmoln } from './sandmoln';
import { Handlingsknapp } from './symbol';
import { Startmarke } from './vagvisare';
import type { Varldsvy } from './varldsvy';

const P = Math.PI, { sin, cos, min, max, abs } = Math, K = INST.hav.krabba, V = THREE.Vector3;
const klam = (v: number, a = 0, b = 1) => max(a, min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
const SKAL = '#ea5a3e', MORK = '#b8372f', LJUS = '#ffe3c2', SIDA = [-1, 1] as const;
/** Kroppens mått: hur högt mitten sitter, och halva bredden, höjden och djupet. */
const KROPP = { y: 1.95, b: 2.05, h: 1.05, d: 1.4 };
/** Armarna: axeln på vänster och höger sida, överarmen och underarmen, och klon från leden till spetsen. */
const ARM = { x: 1.75, y: -0.1, z: 0.75, over: 2.35, under: 2.35, klo: 1.55 };
/** Benen: höften, foten och hur långa delarna är, för varje par. */
const BEN = [{ hz: 0.55, fx: 3.35, fz: 1.35 }, { hz: 0, fx: 3.7, fz: 0.2 }, { hz: -0.5, fx: 3.3, fz: -1 }], LAR = 1.75, SMAL = 2.05;

/** Skalet: brett och runt med knottror längs kanten, en ljus mage och en glad mun. */
function kroppform() {
  const c = new THREE.Color(), prickig = (x: number, y: number, z: number) => c.set(y < -0.12 ? LJUS : sin(x * 5.1 + 2) * sin(z * 6.3 + 1) * sin(y * 7) > 0.42 ? MORK : SKAL);
  return samman([
    pa(boll(1, prickig, 30), 0, 0, 0, [-0.08, 0, 0], [KROPP.b, KROPP.h, KROPP.d]),
    // Kanten runt skalet, med taggar åt sidorna.
    pa(ring(1, 0.09, SKAL, P * 2, [8, 40]), 0, 0.02, 0, [P / 2 - 0.08, 0, 0], [KROPP.b * 1.02, KROPP.d * 1.02, 1.5]),
    ...SIDA.flatMap((s) => [0.15, 0.55, 0.95].map((a, k) => pa(cyl(0.02, 0.17, 0.36, k % 2 ? MORK : SKAL, 8), s * cos(a) * KROPP.b * 1.05, 0.05 + 0.02 * k, sin(a) * KROPP.d * 1.05, [0, s > 0 ? -a : a, s * -P / 2]))),
    // Skaften till ögonen.
    ...SIDA.map((s) => ror([[s * 0.5, 0.7, 0.62], [s * 0.6, 1.1, 0.82], [s * 0.64, 1.4, 0.9]], 0.12, SKAL, 6, 9)),
    // Munnen och två små käkar.
    kantad(ror([[-0.42, -0.05, 1.4], [-0.2, -0.16, 1.44], [0.2, -0.16, 1.44], [0.42, -0.05, 1.4]], 0.045, '#6b1f1c', 10, 6), 0),
    ...SIDA.map((s) => pa(boll(0.15, LJUS, 9), s * 0.24, -0.34, 1.3, [0, 0, s * 0.4], [0.8, 1.3, 0.8])),
    // Bosatta: några havstulpaner, en korall och en sjöstjärna på ryggen.
    pa(hjarnkorall(0.34, '#ff8fc0', 91), -0.85, 0.84, -0.1), pa(sjostjarna(0.36, '#ffc638'), 0.85, 0.86, 0.1, [0.1, 0, -0.4]), ...[[0.15, 0.98, -0.35, 0.16], [0.42, 0.92, -0.55, 0.12], [-0.2, 1, -0.1, 0.1]].map(([x, y, z, r]) => pa(cyl(r * 0.55, r, r * 1.3, '#f2e4d0', 9), x, y, z)),
  ]);
}
/** En del av en arm eller ett ben: en meter lång från noll, lite smalare mot spetsen. */
const ledform = () => svarv([[0, -0.07], [0.72, -0.05], [1, 0.03], [0.9, 0.35], [0.8, 0.7], [0.92, 0.95], [0.66, 1.03], [0, 1.06]], (_x, y) => (y > 0.86 ? MORK : SKAL), 12);
/** Klon pekar åt +z från leden: handen, det gula bandet som den stora kan hålla i, och det undre fasta fingret. */
const kloform = () => samman([
  pa(boll(0.52, SKAL, 18), 0, -0.02, 0.62, [0, 0, 0], [0.78, 1, 1.12]), pa(boll(0.24, SKAL, 12), 0, 0, 0.06), pa(ring(0.31, 0.12, VEMFARG.klibb, P * 2, [8, 22]), 0, 0, 0.17),
  ror([[0, -0.3, 0.75], [0, -0.42, 1.15], [0, -0.24, 1.5]], 0.17, (_x, _y, z) => (z > 1.2 ? LJUS : SKAL), 9, 9), pa(boll(0.13, LJUS, 9), 0, -0.2, 1.56),
  ...[0.95, 1.15, 1.33].map((z) => pa(boll(0.075, LJUS, 7), 0, -0.24 + (z > 1.3 ? 0.06 : 0), z)),
]);
/** Det övre fingret, som öppnas runt noll. */
const fingerform = () => samman([ror([[0, 0, 0], [0, 0.18, 0.4], [0, -0.02, 0.86]], 0.19, (_x, _y, z) => (z > 0.55 ? LJUS : SKAL), 9, 9), pa(boll(0.14, LJUS, 9), 0, -0.06, 0.9), ...[0.35, 0.55].map((z) => pa(boll(0.07, LJUS, 7), 0, -0.07, z))]);
/** Ett öga som tittar åt +z, med ett lock som blir argt eller förvånat. */
const ogaform = () => samman([boll(0.3, '#fffaf0', 16), pa(boll(0.17, '#2b1c29', 12), 0, 0, 0.17), kantad(pa(boll(0.06, '#fffaf0', 7), 0.06, 0.08, 0.31), 0)]);
const lockform = () => samman([farga(new THREE.SphereGeometry(0.33, 16, 8, 0, P * 2, 0, P * 0.42), SKAL)]);

/** En arm: leden vid klon och spetsen, och hur öppen klon är. */
interface Arm { led: THREE.Vector3; mot: THREE.Vector3; oppen: number }

/** Jättekrabban i bild: kroppen, benen som håller fast i kanterna, klorna, skuggan där klon slår ner, och tecknen för den som ska göra något. */
export function krabban(vy: Varldsvy, hav: Havet, bubblor: Bubblor, moln: Sandmoln) {
  const q = hav.revet.krabban;
  if (!q) return;
  const { p } = q, rot = new THREE.Group(), kropp = new THREE.Group();
  vy.rot.add(rot);
  kropp.add(ihav(sak(kroppform(), 0.055), 0.055));
  kropp.rotation.order = 'YXZ';
  const leder = new Flock(ledform(), 16, 0.045), klor = new Flock(kloform(), 2, 0.05), fingrar = new Flock(fingerform(), 2, 0.05), ogon = new Flock(ogaform(), 2, 0.035), lock = new Flock(lockform(), 2, 0.03);
  const skugga = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-P / 2), new THREE.MeshBasicMaterial({ color: '#171a3a', transparent: true, opacity: 0, depthWrite: false }));
  skugga.renderOrder = 2;
  rot.add(kropp, leder.g, klor.g, fingrar.g, ogon.g, lock.g, skugga);
  const haller = vy.ring(1.15, 'klibb', 'hall', 0, 0.07, 0), skall = vy.ring(1.05, 'skall', 'klick', 0, 0.07, 0), marke = new Startmarke(vy, 'skall'), gul = new Handlingsknapp('klibb', 0.72), bla = new Handlingsknapp('skall', 0.6);
  vy.rot.add(gul.g, bla.g);
  const vila = (n: 0 | 1): Arm => ({ led: new V(p.x + SIDA[n] * 2.5, 1.7, p.z + 1.7), mot: new V(p.x + SIDA[n] * 1.7, 2.2, p.z + 3.1), oppen: 0.2 });
  const armar = [vila(0), vila(1)], mal = [vila(0), vila(1)], o = new THREE.Object3D(), a = new V(), b = new V(), c = new V(), d = new V(), e = new V(), UPP = new V(0, 1, 0), klapp = [0, 0], fotter = SIDA.map((s) => BEN.map((f) => new V(p.x + s * f.fx, max(0, botten(p.x + s * f.fx, p.z + f.fz)), p.z + f.fz)));
  let nr = 0, hojd = KROPP.y - 0.8, framat = 0, lut = 0, borta = q.fas === 'borta' ? 9 : 0, morkt = 0, forra = q.fas;
  const led = (fran: THREE.Vector3, till: THREE.Vector3, r: number) => {
    o.position.copy(fran);
    o.quaternion.setFromUnitVectors(UPP, d.subVectors(till, fran).normalize());
    o.scale.set(r, fran.distanceTo(till), r);
    o.updateMatrix();
    leder.m.setMatrixAt(nr++, o.matrix);
  };
  /** Två delar mellan två punkter, med knät åt det håll som `ut` säger. */
  const boj = (fran: THREE.Vector3, till: THREE.Vector3, l1: number, l2: number, ut: THREE.Vector3, r1: number, r2: number) => {
    const l = min(fran.distanceTo(till), l1 + l2 - 0.02), fram = (l * l + l1 * l1 - l2 * l2) / (2 * l), h = Math.sqrt(max(0, l1 * l1 - fram * fram));
    c.subVectors(till, fran).normalize();
    e.copy(ut).addScaledVector(c, -ut.dot(c)).normalize();
    const kna = new V().copy(fran).addScaledVector(c, fram).addScaledVector(e, h);
    led(fran, kna, r1);
    led(kna, till, r2);
  };
  vy.uppdatera.push((t, dt) => {
    const { hundar } = vy.v, z = (hundar[0].z + hundar[1].z) / 2, { fas, klo, tid } = q;
    if (fas === 'borta') borta += dt;
    rot.visible = borta < 1.4 && z < p.z + 48 && z > p.z - 40;
    const nara = rot.visible && z < p.z + 14 && fas !== 'borta' && !vy.film, m = klo < 0 ? 0 : 1, h = 1 - m;
    if (rot.visible) {
      const vaken = fas !== 'sover', sug = fas === 'sugs' ? tid : fas === 'borta' ? K.sugs + borta : 0, i_vag = max(0, sug - 0.55), hopp = fas === 'ryck' ? tid / K.ryck : -1;
      // Den duckar när den sover, reser sig när den siktar och hoppar högt när den blir skrämd.
      const ho = KROPP.y + (vaken ? 0.1 * sin(t * 2.6) : -0.85 + 0.05 * sin(t * 1.5)) + (fas === 'siktar' ? 0.35 : 0) - (fas === 'fast' || fas === 'halls' ? 0.12 : 0), k = min(1, dt * 7);
      hojd += (ho - hojd) * k;
      framat += ((fas === 'slar' || fas === 'fast' ? 0.35 : 0) - framat) * k;
      lut += ((fas === 'siktar' ? -klo * 0.12 : fas === 'halls' ? klo * (0.1 + 0.03 * sin(t * 17)) : 0) - lut) * k;
      const upp = hopp >= 0 && hopp < 0.75 ? 1.25 * sin((hopp / 0.75) * P) : 0, bakat = -i_vag * i_vag * 9, snurr = i_vag * i_vag * 2.4;
      kropp.position.set(p.x + lut * 1.2, hojd + upp + min(1.2, i_vag * 1.4), p.z + framat + bakat);
      kropp.rotation.set((fas === 'siktar' ? -0.16 : fas === 'fast' || fas === 'halls' ? 0.1 : 0) - upp * 0.2, snurr, lut + (hopp >= 0 ? 0.12 * sin(t * 26) * (1 - hopp) : 0));
      const platt = hopp >= 0.72 && hopp < 1 ? 1 - 0.16 * sin(((hopp - 0.72) / 0.28) * P) : 1;
      kropp.scale.set(2 - platt, platt, 2 - platt);
      kropp.updateMatrix();
      const M = kropp.matrix;
      // Klorna.
      for (const n of [0, 1] as const) {
        const s = SIDA[n], w = mal[n], A = armar[n], g = q.golv(q.mal.x, q.mal.z);
        let fart = 7;
        w.oppen = 0.12 + 0.25 * max(0, sin(t * 1.7 + n * 2)) ** 6;
        if (fas === 'sover') w.led.set(p.x + s * 2.3, 1.05, p.z + 1.5), w.mot.set(p.x + s * 0.7, 0.75, p.z + 2.3), (w.oppen = 0.05);
        else if (n === m && fas === 'siktar') {
          // Klon hänger rakt ovanför skuggan. Precis före slaget drar den ihop sig uppåt.
          const drar = mjuk((q.lasTid - (q.siktTid - tid)) / max(0.1, q.lasTid));
          w.led.set(q.mal.x * 0.86 + (p.x + s * 1.75) * 0.14, g + 3.1 + 0.45 * drar, q.mal.z - 0.7 - 0.5 * drar), w.mot.set(q.mal.x, g, q.mal.z), (w.oppen = 0.55 + 0.25 * drar), (fart = 11);
        } else if (n === m && (fas === 'slar' || fas === 'fast' || fas === 'halls')) {
          // Spetsarna står en bra bit ner i sanden. Den rycker mer och mer ju närmare den är att komma loss.
          const kvar = fas === 'fast' ? klam(1 - (q.fastTid - tid) / 1.2) : fas === 'halls' ? klam(1 - (q.hallTid - tid) / 1.6) : 0, ryck = fas === 'slar' ? 0 : (0.05 + 0.13 * kvar) * sin(t * 19) * (0.4 + 0.6 * abs(sin(t * 3.3)));
          a.set(p.x + s * 1.2 - q.mal.x, 0, p.z - q.mal.z).normalize();
          w.led.set(q.mal.x + a.x * 0.55 + ryck, g + 1.05 + abs(ryck) * 0.7, q.mal.z + a.z * 0.55), w.mot.set(q.mal.x, g - 0.3, q.mal.z), (w.oppen = 0.16), (fart = fas === 'slar' ? 26 : 34);
        } else if (n === h && (fas === 'fast' || fas === 'halls')) {
          // Vakten sveper fram och tillbaka framför magen och nyper.
          const v = q.vakt, r = K.svep;
          w.led.set(p.x + sin(v) * (r - 0.75), 1, p.z + cos(v) * (r - 0.75)), w.mot.set(p.x + sin(v) * (r + 0.6), 0.72, p.z + cos(v) * (r + 0.6)), (w.oppen = 0.3 + 0.3 * sin(t * 13)), (fart = fas === 'fast' ? 6 + 18 * klam(tid / 0.4) : 24);
        } else if (hopp >= 0 || sug) w.led.set(p.x + s * 2.6 + lut, hojd + upp + 1.7 + 0.25 * sin(t * 15 + n), p.z + bakat + 0.9), w.mot.set(p.x + s * 3, hojd + upp + 3.4, p.z + bakat + 1.1), (w.oppen = 0.65), (fart = sug ? 20 : 12);
        else w.led.set(p.x + s * 2.35, 1.75 + 0.12 * sin(t * 2.2 + n * 2), p.z + 1.75), w.mot.set(p.x + s * 1.7, 2.35, p.z + 3.1);
        const f = 1 - Math.exp(-dt * fart);
        A.led.lerp(w.led, f), A.mot.lerp(w.mot, f), (A.oppen += (w.oppen - A.oppen) * min(1, dt * 16));
        if (klapp[n] > 0) klapp[n] -= dt;
        // Handen: leden, åt spetsen till, med fingret uppåt.
        o.position.copy(A.led), o.scale.setScalar(1), o.up.set(0, 1, -0.45), o.lookAt(A.mot), o.updateMatrix();
        klor.m.setMatrixAt(n, o.matrix);
        o.translateY(0.26), o.translateZ(0.72), o.rotateX(-A.oppen), o.updateMatrix();
        fingrar.m.setMatrixAt(n, o.matrix);
      }
      nr = 0;
      for (const n of [0, 1] as const) boj(a.set(SIDA[n] * ARM.x, ARM.y, ARM.z).applyMatrix4(M).clone(), armar[n].led, ARM.over, ARM.under, b.set(SIDA[n] * 0.55, 1, -0.1).clone(), 0.3, 0.27);
      // Benen håller i klippan på var sin sida. Efter varje hopp tappar ett par taget och sprattlar.
      SIDA.forEach((s, n) => BEN.forEach((f, j) => {
        a.set(s * 1.45, -0.32, f.hz).applyMatrix4(M);
        const los = sug > j * 0.16 || (hopp >= 0 && hopp < 0.8) || j < q.hopp - 1 ? 1 : 0, fot = b.copy(fotter[n][j]);
        if (los) fot.set(a.x + s * (1.7 + 0.35 * sin(t * 14 + j * 2 + n)), a.y - 0.6 + 0.6 * sin(t * 17 + j * 1.3 + n * 2), a.z + f.fz * 0.6 + i_vag * 1.2);
        boj(a.clone(), fot.clone(), LAR, SMAL, new V(s * 0.5, 1, 0), 0.2, 0.13);
      }));
      // Ögonen tittar på den som är närmast faran, och blir runda när den blir skrämd.
      const pa_ = fas === 'halls' || fas === 'fast' ? hundar[vy.v.med('klibb')] : hundar.reduce((x, y) => (Math.hypot(x.x - q.mal.x, x.z - q.mal.z) < Math.hypot(y.x - q.mal.x, y.z - q.mal.z) ? x : y)), stirr = hopp >= 0 || sug > 0;
      for (const n of [0, 1] as const) {
        o.position.set(SIDA[n] * 0.64, 1.56, 0.92).applyMatrix4(M), o.up.set(0, 1, 0), o.scale.setScalar(stirr ? 1.28 : 1);
        o.lookAt(stirr ? a.set(o.position.x + SIDA[n] * 1.4 * sin(t * 9), o.position.y + cos(t * 9), o.position.z + 2) : a.set(pa_.x, pa_.y + 0.6, pa_.z));
        o.updateMatrix(), ogon.m.setMatrixAt(n, o.matrix);
        o.rotateZ(SIDA[n] * (stirr ? 0 : -0.42)), o.rotateX(fas === 'sover' ? 0.95 : stirr ? -0.75 : 0.12), o.updateMatrix(), lock.m.setMatrixAt(n, o.matrix);
      }
      leder.klar(nr), klor.klar(), fingrar.klar(), ogon.klar(), lock.klar();
      if (forra !== fas) {
        const g = q.golv(q.mal.x, q.mal.z);
        if (fas === 'fast' || (forra === 'slar' && fas !== 'slar')) moln.runt(q.mal.x, g + 0.1, q.mal.z, 9, 1.8, 0.6), bubblor.moln(q.mal.x, g + 0.4, q.mal.z, 10, 0.14, 1.4);
        if (fas === 'ryck' || fas === 'sugs') bubblor.moln(q.mage.x, 1.1, q.mage.z, 26, 0.2, 2.2), moln.runt(p.x, 0.1, p.z + 1.4, 9, 1.6, 0.6);
        if (fas === 'loss') moln.runt(q.mal.x, g + 0.1, q.mal.z, 5, 1, 0.5);
      }
      // Strömmen drar i den hela tiden.
      if (vaken && Math.random() < dt * (sug ? 60 : 5)) bubblor.ny(p.x + (Math.random() - 0.5) * 4, 0.6 + Math.random() * 2.6, kropp.position.z + 1, 0.05 + Math.random() * 0.1, 0.6);
    }
    forra = fas;
    // Skuggan på marken: den blir mindre och mörkare ju närmare slaget är.
    const siktar = fas === 'siktar' || fas === 'slar', nu = siktar ? (fas === 'slar' ? 1 : klam(tid / max(0.2, q.siktTid))) : 0;
    // Slår den två gånger bleknar skuggan där den är och kommer fram på det nya stället.
    const bort = morkt > 0.05 && Math.hypot(skugga.position.x - q.mal.x, skugga.position.z - q.mal.z) > 1;
    morkt += ((siktar && !bort ? 0.3 + 0.38 * nu : 0) - morkt) * min(1, dt * (bort ? 30 : 12));
    skugga.visible = morkt > 0.02;
    const mark = (x: number, z: number) => { const g = max(0, botten(x, z)); return [g, Math.atan2(max(0, botten(x, z - 0.6)) - max(0, botten(x, z + 0.6)), 1.2)] as const; }, [gy, gl] = mark(q.mal.x, q.mal.z);
    if (!bort) skugga.position.set(q.mal.x, gy + 0.06, q.mal.z), (skugga.rotation.x = gl);
    skugga.scale.set(K.traff * (1.5 - 0.42 * nu), 1, K.traff * (1.5 - 0.42 * nu));
    (skugga.material as THREE.MeshBasicMaterial).opacity = morkt;
    // Tecknen: gult runt klon som sitter fast, blått under magen när den stora håller.
    const stor = hundar[vy.v.med('klibb')], liten = hundar[vy.v.med('skall')], fast = nara && (fas === 'fast' || fas === 'halls'), vid = Math.hypot(stor.x - q.mal.x, stor.z - q.mal.z) < INST.hav.rackvidd, mage = q.mage, inne = q.vidMagen(liten);
    haller.g.position.set(q.mal.x, gy + 0.08, q.mal.z);
    haller.g.rotation.x = gl;
    haller.rita(t, dt, { visa: fast, nara: vid, haller: q.haller });
    gul.g.position.set(q.mal.x, gy + 3, q.mal.z);
    gul.rita(t, dt, fast && !q.haller, vid);
    marke.rita(t, dt, fast && fas === 'fast', mage.x, mage.z, false);
    skall.g.position.set(mage.x, 0.07, mage.z);
    skall.rita(t, dt, { visa: fast && fas === 'halls', nara: inne });
    // Så högt att den lilla syns under den, och så lågt att ögonen gör det.
    bla.g.position.set(mage.x, 3.05, mage.z + 0.4);
    bla.rita(t, dt, fast && fas === 'halls', inne);
  });
  // Svansen tar tag runt det gula bandet.
  vy.grepp.set('krabban', () => { const { led: l } = armar[q.klo < 0 ? 0 : 1]; return { p: [l.x, l.y - 0.1, l.z], r: 0.36, ut: 0.6 }; });
}
