import * as THREE from 'three';
import { INST } from '../../installningar';
import { NERE, type Svamp } from '../../regler/djungel/svamparna';
import { boll, farga, ihop, kantad, pa, ror, slump, svarv } from '../former';
import { Samling } from '../kontor/samling';
import { tassmarke, VEMFARG } from '../ringar';
import { darr, klam, mjuk, nara, type Del, type Scen } from './del';
import { golvet, SVAMPYTA } from './mark';
import { P, svamp, type G, type V3 } from './vaxter';

const N = INST.dino.svamp;
type Vem = 'skall' | 'klibb';
const LJUS = { skall: '#8ec8f7', klibb: '#ffd873' } as const, MORK = { skall: '#1f6cb4', klibb: '#cf8410' } as const, PRICK = { skall: '#e3f3ff', klibb: '#fff6d2' } as const;
/** Hattens profil, nerifrån och upp längs utsidan: tjock och rund som en kudde, med en grop i mitten där tassarna landar. Ovansidan är noll. */
const PROFIL: [number, number][] = [[0.24, -0.5], [0.8, -0.44], [1.02, -0.3], [1.07, -0.17], [1.02, -0.05], [0.88, 0.02], [0.62, 0.015], [0.3, 0], [0.001, 0]];
/** En hatt i hundens färg. Är `vem` två har varje halva sin. Tassen på den säger vem som ska dit. */
function hatten(r: number, vem: Vem | null, fro: number): G {
  const av = (x: number): Vem => vem ?? (x < 0 ? 'skall' : 'klibb'), form = svarv(PROFIL.map(([x, y]) => [x * r, y * (0.7 + r * 0.3)]), (x, y, z) => {
    const w = av(x), ut = Math.hypot(x, z) / r;
    return y < -0.33 * (0.7 + r * 0.3) ? '#fff0d8' : ut < 0.66 ? LJUS[w] : y < -0.16 ? MORK[w] : VEMFARG[w];
  }, r > 2 ? 40 : 26);
  const prickar = Array.from({ length: r > 2 ? 14 : 8 }, (_, i) => { const n = r > 2 ? 14 : 8, a = ((i + 0.5) / n) * P * 2 + 0.1, s = r * (0.1 + slump(i, fro) * 0.05) * (r > 2 ? 0.8 : 1), x = Math.cos(a) * r * 0.97, z = Math.sin(a) * r * 0.97; return pa(boll(s, PRICK[av(x)], 9), x, -0.015, z, [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6], [1, 0.3, 1]); });
  const tassar = vem ? [pa(tassmarke(vem, r * 0.92), 0, 0.012, r * 0.04)] : ([[-1, 'skall'], [1, 'klibb']] as const).map(([k, w]) => pa(tassmarke(w, 1.15), k * 0.95, 0.012, 0.1));
  // Skivorna under hatten.
  const skivor = Array.from({ length: r > 2 ? 22 : 12 }, (_, i) => pa(ror([[r * 0.26, -0.5 * (0.7 + r * 0.3), 0], [r * 0.82, -0.44 * (0.7 + r * 0.3), 0]], 0.022, '#e2bf92', 1, 4), 0, 0, 0, [0, (i / (r > 2 ? 22 : 12)) * P * 2, 0]));
  return ihop([kantad(form), ...[...prickar, ...tassar, ...skivor].map((g) => kantad(g, 0))]);
}
/** Stammen, en meter hög med foten i noll. Den sträcks så lång som den behöver vara. */
const stammen = (r: number): G => kantad(farga(new THREE.CylinderGeometry(r * 0.3, r * 0.4, 1, 12, 4).translate(0, 0.5, 0), (_x, y) => (y > 0.9 ? '#e9cfa4' : y < 0.2 ? '#d9b98e' : '#fff0d8')));

interface Bild { stam: THREE.Object3D; hatt: THREE.Object3D; r: number; x: number; z: number; fart: number; h: number; bubbla: THREE.Object3D; vag: THREE.CatmullRomCurve3 | null }

/** Svamparna i gyttjan, rötterna som luften går i och jättesvampen på slutet. Allt ritas i ett anrop. */
export function svamparna(s: Scen): Del {
  const { vy, d, liten, stor, fast } = s, R = d.svamp, D = R.d, z0 = D.strander[0][1], z1 = D.strander[2][0];
  const sam = new Samling(0.045), vem = (i: number): Vem => (i === liten ? 'skall' : 'klibb');
  /** Roten in till en svamp, från den som vännen ska landa på först. Där luften kommer syns en bula som åker längs med den. */
  const rot = (fran: { x: number; z: number }, till: { x: number; z: number }, w: Vem, fro: number) => {
    const dx = till.x - fran.x, dz = till.z - fran.z, l = Math.hypot(dx, dz), ut = (slump(fro, 3) - 0.5) * 1.1, y = SVAMPYTA + 0.02;
    const p: V3[] = [[fran.x, y - 0.12, fran.z], ...[0.3, 0.68].map((f, k): V3 => [fran.x + dx * f + (-dz / l) * ut * (k ? -0.7 : 1), y + 0.05, fran.z + dz * f + (dx / l) * ut * (k ? -0.7 : 1)]), [till.x, y - 0.1, till.z]];
    fast.stort.lagg(kantad(ror(p.map(([x, a, z]): V3 => [x, a, z - fran.z]), 0.17, (_x, a) => (a > y + 0.1 ? LJUS[w] : VEMFARG[w]), 16, 7), 0.8), 0, 0, fran.z);
    return new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)));
  };
  const strand = (q: { x: number; steg: number }) => ({ x: q.x * 0.9, z: D.strander[q.steg === 1 ? 0 : 1][1] + 0.1 });
  const bilder = R.svampar.map((q, k): Bild => {
    const w = vem(q.i), stam = sam.lagg(vy, stammen(q.r), q.x, SVAMPYTA - 0.1, q.z), hatt = sam.lagg(vy, hatten(q.r, w, k), q.x, q.topp, q.z), bubbla = sam.lagg(vy, kantad(boll(0.3, LJUS[w], 10), 0.8), q.x, -3, q.z);
    const fore = q.steg === 1 ? null : q.steg === R.on + 1 ? strand(q) : R.egen(q.i ? 0 : 1, q.steg - 1)!;
    return { stam, hatt, r: q.r, x: q.x, z: q.z, fart: 0, h: 1, bubbla, vag: fore && rot(fore, q, w, k) };
  });
  // Jättesvampen får luft från båda de sista, en rot i var sin färg.
  const J = D.jatten, jstam = sam.lagg(vy, stammen(J.r * 0.8), J.x, SVAMPYTA - 0.1, J.z), jhatt = sam.lagg(vy, hatten(J.r, null, 99), J.x, J.topp, J.z);
  const jrot = ([liten, stor] as const).map((i, k) => ({ vag: rot(R.egen(i, R.sist - 1)!, { x: J.x + (k ? 0.9 : -0.9), z: J.z }, vem(i), 70 + k), bubbla: sam.lagg(vy, kantad(boll(0.34, LJUS[vem(i)], 10), 0.8), J.x, -3, J.z) }));
  sam.bygg(vy, (z0 + z1) / 2, z0 - z1 + 4);
  // Småsvampar och stenar ute i gyttjan. De är små, sneda och i andra färger, så att ingen tror att de går att hoppa på.
  const sma = [svamp(0.9, 0.42, '#e8587c'), svamp(0.6, 0.3, '#a56be0'), svamp(1.2, 0.5, '#e4453f')], tuva = ihop(Array.from({ length: 6 }, (_, i) => kantad(ror([[slump(i, 1) - 0.5, -0.4, slump(i, 2) - 0.5], [(slump(i, 1) - 0.5) * 1.3, 0.7, (slump(i, 2) - 0.5) * 1.3], [(slump(i, 1) - 0.5) * 2.2, 1.3 + slump(i, 3) * 0.8, (slump(i, 2) - 0.5) * 1.8]], 0.05, i % 2 ? '#8a9a4c' : '#a9b45c', 4, 5), 0.5)));
  for (let k = 0, z = z0 - 1.5; z > z1 + 1; k++, z -= 1.7) for (const q of [-1, 1]) {
    const r = (n: number) => slump(k * 2 + (q > 0 ? 1 : 0) + 300, n), x = q * (6.6 + r(1) * 15), zz = z + r(2);
    if (golvet(x, zz) > -0.5 || golvet(x, zz + 0.9) > -0.5 || golvet(x, zz - 0.9) > -0.5) continue;
    if (k % 3 === 2) fast.pynt.lagg(tuva.clone(), x, SVAMPYTA, zz, r(3) * 6, 0.8 + r(4) * 0.5);
    else fast.stort.lagg(sma[(k + (q > 0 ? 1 : 0)) % 3].clone(), x, SVAMPYTA - 0.12, zz, r(3) * 6, 0.85 + r(4) * 0.4);
  }
  const stank = (x: number, z: number, n: number, kraft: number) => { vy.puff(x, SVAMPYTA + 0.2, z, '#a8684c', n, kraft); vy.puff(x, SVAMPYTA + 0.2, z, '#e3a878', Math.round(n / 2), kraft * 0.8); };

  const p = new THREE.Vector3();
  let studs = 9, jh = 1, jfart = 0, jforr = 0;
  /** Bulan i roten: framme vid svampen när den är uppblåst. */
  const bulan = (b: THREE.Object3D, vag: THREE.CatmullRomCurve3 | null, upp: number) => {
    b.visible = !!vag && upp > 0.01 && upp < 0.99;
    if (b.visible) b.position.copy(vag!.getPoint(klam(upp), p)), b.scale.set(1.25, 1, 1.25);
  };
  const svampen = (q: Svamp, b: Bild, t: number, dt: number) => {
    const tom = q.pys >= 1, stor_ = tom ? 0.42 : 0.42 + 0.58 * mjuk(q.upp), y = Math.max(q.y, SVAMPYTA + 0.2 * stor_ + (tom || q.upp < 0.5 ? Math.sin(t * 1.1 + q.z) * 0.02 : 0));
    // Hatten pressas ihop när någon landar och fjädrar tillbaka. Ovansidan är kvar där tassarna är.
    const mal = 1 - 0.34 * klam(1 - q.landad / 0.16) - 0.3 * klam(q.pys);
    b.fart += ((mal - b.h) * 260 - b.fart * 15) * Math.min(dt, 1 / 40);
    b.h = klam(b.h + b.fart * Math.min(dt, 1 / 40), 0.4, 1.35);
    const vantar = R.nu && q.upp > 0.95 && !tom && q.steg === R.natt[q.i] + 1 ? Math.max(0, Math.sin(t * 5)) * 0.05 : 0, bredd = stor_ * (1 + (1 - b.h) * 0.22 + vantar), oro = klam((q.pys - 0.55) / 0.45) * (tom ? 0 : 1);
    b.hatt.position.set(q.nx + Math.sin(t * 31) * 0.025 * oro, y, q.z);
    b.hatt.scale.set(bredd, stor_ * b.h, bredd);
    b.hatt.rotation.set(0, 0, (q.x - q.nx) * 0.1);
    // Stammen går från samma ställe i gyttjan till hatten, var den än är.
    const lang = Math.max(0.05, y - 0.4 * stor_ * b.h - (SVAMPYTA - 0.1)), dx = q.nx - q.x;
    b.stam.scale.set(stor_, Math.hypot(lang, dx), stor_);
    b.stam.rotation.z = -Math.atan2(dx, lang);
    bulan(b.bubbla, b.vag, tom ? 0 : q.upp);
  };
  return {
    rita(_bild, t, dt) {
      if (!nara(vy, z0, z1, 48, 30)) return;
      R.svampar.forEach((q, k) => svampen(q, bilder[k], t, dt));
      // Jättesvampen: pressas ihop under båda och slår upp igen när den skjuter iväg dem.
      const { upp, tryck, landad } = R.jatten, laddar = R.lage === 'laddar', stor_ = 0.3 + 0.7 * mjuk(upp), ner = laddar ? N.pressas * Math.sin(klam(tryck) * P / 2) : 0;
      if (jforr > 0.5 && !laddar && tryck < jforr) studs = 0;
      jforr = laddar ? tryck : 0;
      studs += dt;
      const mal = laddar ? 1 - 0.45 * klam(tryck) : 1 - 0.14 * klam(1 - landad / 0.18);
      jfart += ((mal - jh) * 240 - jfart * 12) * Math.min(dt, 1 / 40);
      jh = klam(jh + jfart * Math.min(dt, 1 / 40), 0.5, 1.3);
      const y = Math.max(NERE, SVAMPYTA + 0.25 + (J.topp - SVAMPYTA - 0.25) * mjuk(upp)) - ner + 0.5 * darr(studs, 16, 4) * +(studs < 1.6) * Math.min(1, studs * 14), bredd = stor_ * (1 + (1 - jh) * 0.16);
      jhatt.position.set(J.x, y, J.z);
      jhatt.scale.set(bredd, stor_ * jh, bredd);
      jstam.scale.set(stor_, Math.max(0.05, y - 0.62 * stor_ * jh - (SVAMPYTA - 0.1)), stor_);
      jrot.forEach((q) => bulan(q.bubbla, q.vag, upp));
    },
    handelse(_v, h) {
      const f = h.hund === undefined ? null : vem(h.hund);
      if (h.typ === 'dino:svamp') vy.puff(h.x, h.y, h.z, PRICK[f!], 9, 2.6), vy.puff(h.x, h.y, h.z, LJUS[f!], 5, 2);
      if (h.typ === 'dino:svampupp') vy.puff(h.x, SVAMPYTA + 0.3, h.z, '#c98a62', 7, 2.4);
      if (h.typ === 'dino:svamptom') vy.puff(h.x, h.y, h.z, '#fff0d8', 8, 2), stank(h.x, h.z, 6, 2.4);
      if (h.typ === 'dino:jatteupp') stank(h.x, h.z, 20, 4.5);
      if (h.typ === 'dino:jattesvamp') vy.puff(h.x, h.y, h.z, PRICK[f!], 12, 3);
      if (h.typ === 'dino:svampskjuter') for (const [x, c] of [[-1.4, PRICK.skall], [1.4, PRICK.klibb], [0, '#ffffff']] as const) vy.puff(h.x + x, h.y, h.z, c, 14, 5.5);
      if (h.typ === 'dino:svampklar') for (const x of [-3, 0, 3]) vy.puff(x, 1, h.z, '#ffe48a', 8, 5);
    },
  };
}
