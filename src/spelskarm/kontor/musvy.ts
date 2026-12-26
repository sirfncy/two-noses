import * as THREE from 'three';
import { HAL, KORT, KORTPLATS, LADAN, MATTAN, OSTEN, paMattan, VECK } from '../../regler/kontor/musen';
import { MOBLER } from '../../varldar/kontoret';
import { boll, brada, cyl, farga, ihop, lada, pa, ring, ror, sak, slump, storblad, svarv, utanSkugga } from '../former';
import { Visare } from '../pilar';
import { VEMFARG } from '../ringar';
import { blanda, klam, mjuk, mot, nara, raknar, Tassplats, vaxer, type Del, type Scen } from './del';
import { GLAS, K, P, type G, type V3 } from './form';
import { Matta, type Bula } from './mattan';
import { Musfigur, runtHuvudet } from './musfigur';
import { Samling } from './samling';
import { Stel } from './stel';

/** Musen som snor passerkortet: blomlådan med de två hålen, den stora mattan, osten under kupan och själva musen. */
const { sin, cos, max, min, abs, hypot, atan2 } = Math, V = THREE.Vector3, KL = VEMFARG.klibb;
/** Kortet när musen har det, eller när det ligger på golvet. `entre.ts` ritar det. `s` är storleken, noll när det inte syns. */
export const muskort = { p: new V(), v: new THREE.Euler(0, 0, 0, 'YXZ'), s: 1 };
const LADFARG = '#c98f5a', LADMORK = '#a8703f', BLAD = ['#4da06a', '#6cb877', '#3f8f6a', '#8fce86'];

/** Framsidan på lådan: en bräda med ett välvt hål i var ände. Origo är golvet mitt på framsidan. */
function framsidan(b: number, h: number, hal: readonly number[]): G {
  const form = new THREE.Shape();
  form.moveTo(-b / 2, 0.02).lineTo(b / 2, 0.02).lineTo(b / 2, h).lineTo(-b / 2, h).closePath();
  for (const x of hal) form.holes.push(new THREE.Path().moveTo(x - 0.46, 0.04).lineTo(x - 0.46, 0.5).absarc(x, 0.5, 0.46, P, 0, true).lineTo(x + 0.46, 0.04).closePath());
  const g = new THREE.ExtrudeGeometry(form, { depth: 0.1, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 12 });
  g.deleteAttribute('uv');
  return farga(g.translate(0, 0, -0.13), (_x, y) => (y < 0.16 ? LADMORK : LADFARG));
}
/** En ostbit med hål, som en tårtbit med spetsen åt −x. */
const osten = (): G => {
  const form = new THREE.Shape();
  form.moveTo(-0.34, 0).lineTo(0.3, -0.25).quadraticCurveTo(0.4, 0, 0.3, 0.25).closePath();
  const g = new THREE.ExtrudeGeometry(form, { depth: 0.24, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 8 }).rotateX(-P / 2);
  g.deleteAttribute('uv');
  const hal = (x: number, y: number, z: number, r: number, rot: V3) => pa(cyl(r, r, 0.02, '#d98a1e', 14), x, y, z, rot);
  return ihop([farga(g, (x) => (x > 0.31 ? '#f0643c' : '#ffd24a')), hal(0.12, 0.27, 0.06, 0.065, [0, 0, 0]), hal(-0.08, 0.27, -0.02, 0.045, [0, 0, 0]), hal(0.2, 0.27, -0.11, 0.045, [0, 0, 0]), ...[-1, 1].flatMap((s) => [hal(0.02, 0.12, s * 0.157, 0.05, [P / 2, 0, s * 0.37]), hal(0.2, 0.17, s * 0.23, 0.036, [P / 2, 0, s * 0.37])])]);
};

export function musen({ vy, pensel, k, liten, stor }: Scen): Del {
  const q = k.mus, H = vy.v.hundar, S = new Samling(0.045), zM = -34, D = 30;
  // ---------- Blomlådan med hålen, och den hela på andra sidan spärrarna ----------
  for (const l of [MOBLER.ladaV, MOBLER.ladaH]) {
    const med = l === MOBLER.ladaV, h = LADAN.h, hal = med ? HAL.map((x) => x - l.x) : [];
    pensel.stort(l.z,
      framsidan(l.b, h, hal).translate(l.x, 0, LADAN.fram), pa(brada(l.b, h, 0.12, LADFARG), l.x, h / 2, l.z - l.d / 2 + 0.06), ...[-1, 1].map((s) => pa(brada(0.12, h, l.d, LADFARG), l.x + s * (l.b / 2 - 0.06), h / 2, l.z)),
      pa(lada(l.b + 0.16, 0.14, 0.2, K.tra, 0.05), l.x, h, LADAN.fram - 0.04), pa(lada(l.b + 0.16, 0.14, 0.2, K.tra, 0.05), l.x, h, l.z - l.d / 2 + 0.04), ...[-1, 1].map((s) => pa(lada(0.2, 0.14, l.d, K.tra, 0.05), l.x + s * (l.b / 2 - 0.02), h, l.z)),
      pa(brada(l.b - 0.2, 0.06, l.d - 0.2, '#6b4a34'), l.x, h - 0.12, l.z),
    );
    if (med) {
      // Mörkt där inne, en list runt varje hål och en liten dörrmatta. Över hålen hänger en lykta stor som en ärta.
      pensel.smatt(l.z, pa(brada(l.b - 0.26, h - 0.2, 0.04, '#3a2a31'), l.x, h / 2 - 0.06, l.z - 0.42), pa(brada(l.b - 0.26, 0.03, 0.9, '#4c3638'), l.x, 0.03, l.z));
      for (const x of HAL) pensel.stort(LADAN.fram, ror([[x - 0.49, 0.02, LADAN.fram + 0.03], [x - 0.49, 0.5, LADAN.fram + 0.03], ...[0.25, 0.5, 0.75].map((f): V3 => [x - cos(f * P) * 0.49, 0.5 + sin(f * P) * 0.49, LADAN.fram + 0.03]), [x + 0.49, 0.5, LADAN.fram + 0.03], [x + 0.49, 0.02, LADAN.fram + 0.03]], 0.055, '#fff1dc', 30, 7), pa(lada(1.1, 0.05, 0.5, '#5fb9a4', 0.02), x, 0.025, LADAN.fram + 0.36), pa(brada(0.98, 0.02, 0.09, '#fff1dc'), x, 0.055, LADAN.fram + 0.26), pa(brada(0.98, 0.02, 0.09, '#fff1dc'), x, 0.055, LADAN.fram + 0.46));
    } else pensel.stort(l.z, ...Array.from({ length: 16 }, (_, i) => bladet(i, l.b).translate(l.x - l.b / 2 + 0.35 + (i / 15) * (l.b - 0.7), h - 0.1, l.z)));
  }
  // Bladen i musens låda skakar där något kryper.
  const blad = new Stel(vy, Array.from({ length: 16 }, (_, i) => bladet(i, 7.6)), LADAN.z, 9), bladX = (i: number) => MOBLER.ladaV.x - 3.45 + (i / 15) * 6.9;

  // ---------- Mattan ----------
  const matta = new Matta();
  vy.rot.add(matta.g);
  vy.bitar.push({ g: matta.g, z: MATTAN.z, d: MATTAN.d });

  // ---------- Osten under kupan ----------
  const { x: ox, z: oz } = OSTEN;
  pensel.stort(oz, pa(svarv([[0, 0], [0.5, 0], [0.52, 0.05], [0.24, 0.12], [0.2, 0.3], [0.34, 0.38], [0.84, 0.42], [0.86, 0.5], [0.8, 0.53], [0, 0.53]], K.tra, 34), ox, 0, oz), pa(ring(0.8, 0.03, '#fff1dc', P * 2, [6, 34]), ox, 0.525, oz, [P / 2, 0, 0]));
  const kupa = new THREE.Group(), r = 0.62, glas = new THREE.Mesh(new THREE.SphereGeometry(r, 26, 12, 0, P * 2, 0, P / 2), GLAS);
  glas.scale.y = 1.15;
  glas.renderOrder = 2;
  // Den är tung: tjock mässing runt om och en stor knopp i den storas färg, som hon tar tag i med svansen.
  kupa.add(glas, S.sak([pa(ring(r, 0.07, '#e9b44c', P * 2, [9, 36]), 0, 0.03, 0, [P / 2, 0, 0]), pa(svarv([[0.2, 0.69], [0.16, 0.76], [0.07, 0.79], [0.07, 0.86], [0, 0.86]], '#e9b44c', 20), 0, 0, 0), pa(boll(0.21, KL, 18), 0, 1.02, 0), pa(ring(0.205, 0.026, '#fff6e2', P * 2, [5, 22]), 0, 1.02, 0, [P / 2, 0, 0])]));
  kupa.position.set(ox, 0.54, oz);
  vy.rot.add(kupa);
  vy.bitar.push({ g: kupa, z: oz });
  const ost = S.lagg(vy, osten(), ox, 0.55, oz, 0.035);
  vy.grepp.set('ostkupan', () => ({ p: [kupa.position.x, kupa.position.y + 1.02, kupa.position.z], r: 0.21, ut: 0.4 }));

  // ---------- Musen ----------
  const mus = new Musfigur(S), STOR = 1.1, stjarnor = [0, 1, 2].map((i) => S.lagg(vy, stjarnan(i ? '#fff3b0' : '#ffd23f'), 0, -3, 0, 0.02));
  mus.g.scale.setScalar(STOR);
  vy.rot.add(mus.g);
  S.bygg(vy, zM, D);
  // Den tänker på ost.
  const drom = new THREE.Group();
  drom.add(sak(ihop([...([[0, 0, 0.5], [-0.46, -0.06, 0.35], [0.46, -0.05, 0.37], [0.15, 0.24, 0.36], [-0.2, 0.22, 0.34]] as V3[]).map(([x, y, s]) => pa(boll(s, '#fffdf6', 16), x, y, 0, [0, 0, 0], [1, 0.9, 0.45])), pa(boll(0.14, '#fffdf6', 12), -0.72, -0.62, 0), pa(boll(0.08, '#fffdf6', 10), -0.92, -0.9, 0), osten().scale(1.25, 1.25, 0.5).rotateX(0.5).translate(0, -0.12, 0.3)]), 0.03));
  utanSkugga(drom);
  vy.rot.add(drom);
  vy.bitar.push({ g: drom, z: oz });

  // ---------- Vad var och en ska göra ----------
  const sitter = HAL.map((x) => new Tassplats(vy, 'klibb', x, 0, LADAN.fram + 0.95, 'hall', 0.95, 1.2)), kryper = HAL.map((x) => new Tassplats(vy, 'skall', x, 0, LADAN.fram + 0.95, null, 0.9, 1.1));
  const vecktass = VECK.map(([x, z]) => new Tassplats(vy, 'klibb', blanda(x, MATTAN.x, 0.1), 0.07, blanda(z, MATTAN.z, 0.13), null, 0.9, 1.5)), lyfttass = new Tassplats(vy, 'klibb', ox - 0.1, 0, oz + 2.1, 'hall', 0.95, 1.2);
  const pil = new Visare('skall');
  vy.rot.add(pil.g);
  const lage = { spring: 0, bar: 0, skratt: 0, yr: 0, radd: 0, nojd: 0, sida: 0, upp: 0 }, bula: Bula[] = [{ x: 0, z: 0, h: 0, r: 0.98, vinkel: 0 }, { x: 0, z: 0, h: 0, r: 1.3, vinkel: 0 }], p = new V();
  // `syn` är hur mycket av musen som är framme ur mattan, `hem` hur långt ut den har kommit när den är hemma med osten, `tagen` hur långt kortet har kommit från golvet till dess tassar.
  let forrl = '', fas = 0, retas = 9, tanker = 0, sist = [q.x, q.z], rystat = 0, syn = 1, tipp = 0, hem = q.lage === 'hemma' ? 1 : -0.4, tagen = +q.bar, yr_ = 0;
  const golv = new V();
  return { rita(bild, t, dt) {
    if (!nara(vy, -14, LADAN.z)) return;
    const E = H[liten], B = H[stor], hund = bild.hundar[liten], { lage: l, del } = q;
    retas += dt;
    // ---------- Mattan: musen och den lilla är två bulor ----------
    const under = l === 'under' || l === 'skakar' || l === 'kilar' || l === 'yr', inne = Matta.kant(q.x, q.z), ep = hund.f.g.position, ekant = Matta.kant(ep.x, ep.z);
    bula[0].x = q.x + (l === 'skakar' ? sin(t * 47) * 0.05 : 0);
    bula[0].z = q.z;
    bula[0].vinkel = q.vinkel;
    bula[0].h = mot(bula[0].h, under ? 0.74 + (l === 'yr' ? 0.1 * sin(t * 15) : 0) + (l === 'kilar' ? 0.06 * sin(t * 26) : 0) : l === 'springer' && inne > -0.6 && del === 2 ? 0.66 : 0, 16, dt);
    Object.assign(bula[1], { x: ep.x, z: ep.z, vinkel: hund.f.g.rotation.y });
    bula[1].h = mot(bula[1].h, q.under ? 0.86 + 0.03 * sin(t * 17) * min(1, hypot(E.vx, E.vz)) : 0, 15, dt);
    VECK.forEach((_, n) => (matta.oppna[n] = mot(matta.oppna[n], +(q.veck === n || (del === 2 && hypot(q.x - VECK[n][0], q.z - VECK[n][1]) < 0.9 && l === 'springer')), 12, dt)));
    matta.satt(bula, paMattan(B, -0.6) && B.y < 0.7 ? B : null, t);
    // Den som är helt under tyget syns bara som en bula, med sin ring runt om.
    const gomd = q.under && ekant > 0.55;
    hund.f.g.visible = !gomd;
    if (q.under) {
      hund.m.position.y = 0.11;
      hund.m.scale.setScalar(3.1);
    }

    // ---------- Musen ----------
    const fart = dt > 0 ? hypot(q.x - sist[0], q.z - sist[1]) / dt : 0, bar = q.bar && !under;
    sist = [q.x, q.z];
    fas += min(fart, 9) * dt * 4.6;
    const g = mus.g, hemma = l === 'hemma', ilada = l === 'inne' || hemma;
    hem = hemma ? min(1, hem + dt / 0.35) : -0.4;
    const ut = hemma ? max(0, hem) : ilada ? q.tittar : 1;
    // Under tyget krymper den ihop medan bulan växer, och på vägen ut tvärtom.
    const smyger = under || (l === 'springer' && del === 2), mal = smyger ? klam(1.1 - max(0, inne) * 2.2) : 1;
    // Far den upp ur lådan växer den fram mellan bladen.
    if (l === 'flyger' && forrl !== 'flyger') syn = 0.05;
    forrl = l as string;
    syn = ilada ? 1 : syn < mal ? min(mal, syn + dt / 0.14) : max(mal, syn - dt / 0.14);
    g.visible = !(ilada && ut < 0.02) && syn > 0.03;
    g.scale.setScalar(STOR * max(0.03, syn));
    g.position.set(q.x, q.y, blanda(LADAN.z + 0.35, LADAN.fram + (hemma ? 0.42 : 0.3), ut));
    if (!ilada) g.position.z = q.z;
    g.rotation.y = q.vinkel;
    // Den dyker in under kanten med nosen före, och reser sig först när den är framme igen.
    tipp = mot(tipp, l === 'flyger' ? klam(q.t / 0.85) * 2.2 - 0.6 : l === 'under' && syn > 0.03 && tipp > 0.6 ? 1.5 : 0, 16, dt);
    g.rotation.x = tipp;
    const nar = [E, B].sort((a, b) => hypot(a.x - q.x, a.z - q.z) - hypot(b.x - q.x, b.z - q.z))[0], blick = klam(atan2(sin(atan2(nar.x - q.x, nar.z - q.z) - q.vinkel), cos(atan2(nar.x - q.x, nar.z - q.z) - q.vinkel)), -1, 1);
    const skrattar = +(retas < 1.4 || l === 'retas' || (ilada && del === 1 && q.tittar > 0.7));
    lage.spring = mot(lage.spring, l === 'springer' && fart > 1 ? 1 : 0, 14, dt);
    lage.bar = mot(lage.bar, +(bar || l === 'byter' || (del >= 4 && l === 'springer')), 12, dt);
    lage.skratt = mot(lage.skratt, skrattar * (0.65 + 0.35 * sin(t * 2.3)), 9, dt);
    lage.yr = mot(lage.yr, +(l === 'fast'), 8, dt);
    lage.radd = mot(lage.radd, +(l === 'flyger' || (l === 'gomd' && nar.z < -21)), 12, dt);
    lage.nojd = mot(lage.nojd, +(l === 'hemma' || l === 'hungrig'), 6, dt);
    lage.sida = mot(lage.sida, l === 'springer' ? 0 : l === 'hungrig' ? 0.7 * sin(t * 1.6) : blick, 8, dt);
    lage.upp = mot(lage.upp, l === 'springer' ? 0 : 0.14, 8, dt);
    mus.rita(lage, fas, t);
    stjarnor.forEach((s, i) => {
      const [dx, dy, dz] = runtHuvudet(i, 3, t, l === 'yr' ? 0.62 : 0.42), k_ = (yr_ = i ? yr_ : raknar(yr_, lage.yr > 0.3 || l === 'yr', dt, 0.16));
      s.visible = k_ > 0.02;
      s.scale.setScalar(max(0.01, vaxer(k_)));
      s.position.set(q.x + dx, (l === 'yr' ? 0.95 : 0.98) + dy, q.z + dz);
      s.rotation.set(t * 3 + i, t * 4, 0);
    });
    // ---------- Kortet och osten ----------
    g.updateMatrixWorld(true);
    mus.grepp.getWorldPosition(p);
    const byt = l === 'byter' ? mjuk(q.t, 0.05, 0.45) : del >= 4 ? 1 : 0;
    tagen = raknar(tagen, del > 0 || q.bar, dt, 0.16);
    if (del === 0 && !tagen) (muskort.p.set(KORT.x, 0.12 + 0.05 * max(0, sin(t * 4)), KORT.z), muskort.v.set(-1.12, 0.3, 0), (muskort.s = 1.05));
    else if (byt < 1) {
      // Upp från golvet, över huvudet, och när den ger upp det läggs det ner på golvet.
      const lagt = max(byt, 1 - mjuk(tagen)), syns = g.visible && !(ilada && ut < 0.5), stor_ = syns ? blanda(ilada ? 0.62 : 0.86, 1.05, lagt) : 0;
      if (byt) golv.set(KORTPLATS[0], 0.12, KORTPLATS[1]);
      else golv.set(KORT.x, 0.12, KORT.z);
      // Växer fram och krymper bort. Medan det krymper följer det med ner i hålet, det byter aldrig plats så länge det syns.
      const sma = muskort.s < 0.05;
      muskort.s = muskort.s < stor_ ? min(stor_, muskort.s + dt * 5) : max(stor_, muskort.s - dt * 7);
      if (ilada && (syns || sma)) muskort.p.set(q.x + 0.42, 0.62, LADAN.fram + 0.55), muskort.v.set(-0.2, 0.2 * sin(t * 6), 0.25 * sin(t * 6));
      else if (ilada) muskort.p.y = mot(muskort.p.y, 0.45, 9, dt);
      else {
        muskort.p.copy(p).lerp(golv, lagt);
        muskort.v.set(blanda(-0.35 + 0.1 * sin(fas), -1.12, lagt), blanda(q.vinkel, 0.2, lagt), 0.08 * sin(fas * 0.5) * (1 - lagt));
      }
    } else (muskort.p.set(KORTPLATS[0], 0.13 + 0.05 * max(0, sin(t * 4)), KORTPLATS[1]), muskort.v.set(-1.12, 0.2, 0), (muskort.s = 1.05));
    kupa.position.y = 0.54 + mjuk(q.lyft) * 0.95 + (q.lyft > 0 && q.lyft < 1 ? 0.02 * sin(t * 40) : 0);
    kupa.rotation.z = -0.22 * mjuk(q.lyft);
    if (del < 4 && byt === 0) (ost.position.set(ox, 0.55, oz), ost.rotation.set(0, 0.5, 0), ost.scale.setScalar(1));
    else if (hemma) (ost.position.set(q.x - 0.36, 0.36, LADAN.fram + blanda(-0.4, 0.62, ut)), ost.rotation.set(0.2, 0.6, 0), ost.scale.setScalar(0.62 * max(0.01, ut)));
    else (ost.position.set(ox, 0.55, oz).lerp(p, byt), ost.rotation.set(0, q.vinkel + P / 2, 0.06 * sin(fas)), ost.scale.setScalar(1));
    tanker = raknar(tanker, l === 'hungrig' || (l === 'fast' && q.t > 0.35), dt, 0.3, 0.18);
    drom.visible = tanker > 0.02;
    drom.scale.setScalar(max(0.001, vaxer(tanker)) * (1 + 0.03 * sin(t * 5)));
    drom.position.set(q.x + 0.95, 1.95, q.z);

    // ---------- Bladen i lådan ----------
    rystat = max(0, rystat - dt);
    for (let i = 0; i < 16; i++) {
      const x = bladX(i), vid = (y: number, s: number) => s * Math.exp(-((x - y) ** 2) * 1.6), skak = min(1, (ilada && del === 1 ? vid(q.x, 0.25 + min(1, fart * 0.4)) : 0) + (q.inne ? vid(E.x, 0.3 + min(1, abs(E.vx) * 0.5)) : 0) + rystat * 1.4);
      blad.stall(i, [x, LADAN.h - 0.1 + 0.1 * skak * abs(sin(t * 19 + i)), LADAN.z], [0.22 * skak * sin(t * 27 + i * 2), 0, 0.4 * skak * sin(t * 31 + i * 1.7)]);
    }
    blad.klart();

    // ---------- Ringarna, tassarna och pilen ----------
    const n = del === 1 ? hennesHal(q, E.x, B.x, vy.v.ensam === liten) : -1, vidHal = (h: typeof E, m: number) => abs(h.x - HAL[m]) < 1 && h.z < LADAN.fram + 1.8;
    sitter.forEach((s, m) => s.rita(t, dt, n === m, vidHal(B, m), q.plugg === m));
    kryper.forEach((s, m) => s.rita(t, dt, del === 1 && n === 1 - m && !q.inne, vidHal(E, m)));
    vecktass.forEach((s, m) => s.rita(t, dt, q.veck === m && hypot(B.x - VECK[m][0], B.z - VECK[m][1]) > 1.3));
    lyfttass.rita(t, dt, del === 3, hypot(B.x - ox, B.z - oz - 2) < 1.2, B.fast === 'ostkupan');
    // Pilen visar den lilla in under kanten, eller in genom hålet när vännen har satt sig.
    const inHal = del === 1 && !q.inne && q.plugg >= 0, inMatta = del === 2 && !q.under && l !== 'flyger' && l !== 'springer';
    const kx = klam(E.x, MATTAN.x - 3.4, MATTAN.x + 3.4), kz = klam(E.z, MATTAN.z - 1.8, MATTAN.z + 1.8), langs = abs(E.x - MATTAN.x) / MATTAN.b > abs(E.z - MATTAN.z) / MATTAN.d;
    if (inHal) pil.g.position.set(HAL[1 - q.plugg], 0.1, LADAN.fram + 1.9);
    else if (inMatta) pil.g.position.set(langs ? MATTAN.x + Math.sign(E.x - MATTAN.x) * (MATTAN.b / 2 + 0.9) : kx, 0.1, langs ? kz : MATTAN.z + Math.sign(E.z - MATTAN.z) * (MATTAN.d / 2 + 0.9));
    pil.rita(t, dt, inHal || inMatta, inHal ? 0 : langs ? (E.x < MATTAN.x ? -P / 2 : P / 2) : E.z > MATTAN.z ? 0 : P);
  }, handelse(vy_, h) {
    const v = vy_.varld;
    if (h.typ === 'kontor:retas') retas = 0;
    if (h.typ === 'kontor:blad') {
      rystat = 0.7;
      for (let i = 0; i < 12; i++) v?.kasta(h.x + (slump(i, 2) - 0.5) * 1.6, 1.5, h.z + 0.2, (slump(i, 3) - 0.5) * 5, 3 + slump(i, 4) * 2.4, (slump(i, 5) - 0.3) * 3, BLAD[i % 4], 1.5);
      v?.puff(h.x, 1.5, h.z + 0.3, '#8a6248', 8, 2.2);
    }
    if (h.typ === 'kontor:undermattan' || h.typ === 'kontor:undertyget') v?.puff(h.x, 0.2, h.z, '#fff1dc', 6, 1.6);
    if (h.typ === 'kontor:stopp') v?.puff(h.x, 0.5, h.z, '#ffe08a', 7, 2);
    if (h.typ === 'kontor:snor') v?.puff(h.x, 0.3, h.z, '#ffffff', 7, 2);
    if (h.typ === 'kontor:kupan' && !h.nr) v?.puff(h.x, 0.5, h.z, '#ffffff', 6, 1.6);
  } };
}
/** Hålet som den stora ska sitta framför. */
function hennesHal(q: Scen['k']['mus'], ex: number, bx: number, ensamLiten: boolean) { return q.plugg >= 0 ? q.plugg : q.inne ? +(q.x > ex) : ensamLiten ? +(ex < LADAN.x) : +(bx > LADAN.x); }
/** Ett av bladen i blomlådan. Origo är i jorden. */
const bladet = (i: number, b: number): G => pa(storblad(0.95 + slump(i, b) * 0.5, 0.3, BLAD[i % 4]), 0, 0, 0, [slump(i, 7) * 0.5 - 0.25, slump(i, 8) * P * 2, 0]);
const stjarnan = (f: string): G => {
  const form = new THREE.Shape(), n = 5;
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * P * 2, s = i % 2 ? 0.055 : 0.12; form[i ? 'lineTo' : 'moveTo'](sin(a) * s, cos(a) * s); }
  const g = new THREE.ExtrudeGeometry(form.closePath(), { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 1 });
  g.deleteAttribute('uv');
  return farga(g, f);
};
