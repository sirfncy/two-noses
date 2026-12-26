import * as THREE from 'three';
import type { Karaktar } from '../../karaktarer';
import type { Varld } from '../../regler/varld';
import { KABIN } from '../../regler/oken/tidsmaskin';
import { ror, sak, slapp, tiden } from '../former';
import { figur, Rorelse } from '../hund';
import { runt, spela } from '../inspelat';
import { akning, blanda, klam, mellan, mjuk, type Nyckel } from '../kameravag';
import { Sloja, tackt } from '../kontor/slojan';
import { sitt } from '../kontor/pose';
import { packadKasse } from '../kontor/vaskan';
import { ljud, tonen } from '../ljud';
import { Korn } from '../oken/korn';
import { solhornet } from '../oken/stjarnfallet';
import { Kabin, kabinljus } from '../oken/tidsmaskin';
import { solglasogon } from '../solglasogon';
import { Langsvans } from '../svans';
import type { Resa, Vy } from '../vy';
import { Nedslag, PA_NOSEN, surrningen } from './nedslag';
import { isen, Mammut, Pyramid, Skott, Tidshimmel } from './tidssvep';
import type { V3 } from './vaxter';

/**
 * Tidsresan från öknen till dinosaurierna, 26 sekunder. Hundarna kliver in i tidsmaskinen på pyramidens topp. Kåda drar i veven med svansen, och Echo sätter sig på knappen av misstag.
 * Sanden rinner uppåt, solen far åt fel håll, pyramiden plockas ner sten för sten, en mammut tittar in och är lika förvånad som de, och sedan blir allt grönt.
 * Då går maskinen sönder och faller ur luften. Resten spelas i djungeln, se `nedslag.ts`.
 */
const V = THREE.Vector3, P = Math.PI, { sin, cos, max } = Math, G0 = KABIN.golv;
/** Alla tider i sekunder: när de går in, dörren stängs, man ser tavlan, veven dras, Echo sätter sig, det lyfter, stenarna far, isen kommer, mammuten är framme och tutar, det blir grönt, fjädern far, det faller och klippet. */
export const TID = { gar: 0.4, dorr: 2.62, inne: 3.42, vev: 4.45, satter: 5.45, knapp: 5.78, lyfter: 6.5, stenar: 6.9, is: 9.5, mammut: 11, tut: 11.6, vidare: 12.35, gront: 12.5, skakar: 13.5, fjader: 14, faller: 14.55, klipp: 15.5 } as const;

/** Var de är i kabinen: platsen och sedan [vinkel, höjd i hopp]. */
const LITEN: Nyckel[] = [
  [TID.gar, [-1.7, 0, 5.1], [P, 0, 0]], [1.15, [-0.35, 0, 3.4], [P - 0.6, 0, 0]], [1.65, [0, G0, 1.95], [P, 0, 0]], [2.3, [-0.9, G0, 1.15], [P + 0.7, 0, 0]], [3, [-1, G0, 1.1], [P + 0.7, 0, 0]], [3.7, [-1, G0, 1.1], [P * 0.72, 0, 0]],
  [TID.satter - 0.35, [-1, G0, 1.1], [1.25, 0, 0]], [TID.satter, [-1.14, G0 + 0.45, 0.62], [0.95, 0.24, 0]], [TID.satter + 0.2, [-1.16, G0 + 0.43, 0.44], [0.8, 0, 0]], [TID.knapp + 0.4, [-1.16, G0 + 0.32, 0.42], [0.5, 0, 0]], [30, [-1.16, G0 + 0.32, 0.42], [0.5, 0, 0]],
], STOR: Nyckel[] = [
  [TID.gar + 0.3, [1.7, 0, 5.1], [P, 0, 0]], [1.65, [0.35, 0, 3.6], [P + 0.6, 0, 0]], [2.1, [0.05, G0, 1.95], [P, 0, 0]], [2.55, [0.7, G0, 0.95], [P - 0.1, 0, 0]], [2.9, [0.85, G0, 0.75], [P + 0.8, 0, 0]], [3.5, [1.0, G0, 0.62], [P * 2 - 0.1, 0, 0]], [30, [1.0, G0, 0.62], [P * 2 - 0.1, 0, 0]],
];
const DIAL: V3 = [0, 2.4, -0.6];
const KAMERA: Nyckel[] = [
  [0, [0.6, 4.7, 16.8], [0, 1.9, 0]], [1.5, [0.2, 3, 10], [0, 1.8, 0]], [2.7, [0, 2.05, 4.7], [0, 1.95, 0]], [TID.inne - 0.05, [0, 1.95, 2.45], [0, 2.1, -0.6]], [3.75, [0, 2.15, 1.6], DIAL], [4.05, [0, 2.15, 1.55], DIAL], [4.95, [0.3, 1.95, 5.7], [0.05, 1.42, 0]], [6.3, [0, 2, 6.1], [0, 1.5, 0]],
  [7.6, [0.5, 3.1, 11.4], [0, 2.1, 0]], [9.4, [-0.8, 3.4, 12.2], [0, 2.1, 0]], [10.7, [0.4, 3, 9.2], [-1.7, 2.6, 0]], [11.7, [-0.5, 2.9, 7.7], [-2, 2.65, 0]], [12.9, [0, 3.2, 11.6], [0, 2.6, 0]], [TID.faller, [0, 3.3, 10.4], [0, 2.5, 0]], [TID.klipp + 0.3, [0, 6.5, 9.4], [0, -9, -1]],
];
/** Fjädern som far i väg och säger boing. */
const fjadern = () => sak(ror(Array.from({ length: 34 }, (_, i): V3 => [cos(i * 0.9) * 0.26, i * 0.035 - 0.6, sin(i * 0.9) * 0.26]), 0.045, '#ffdf8c', 90, 6), 0.03);

export class Tidsresan implements Resa {
  readonly scen = new THREE.Scene();
  readonly kam = new THREE.PerspectiveCamera(38, 1, 0.1, 900);
  t = 0;
  readonly hundar;
  /** Kabinen och allt som är i den. */
  readonly rum = new THREE.Group();
  readonly kabin = new Kabin();
  readonly kassen = packadKasse();
  readonly mammut = new Mammut();
  private brillor = solglasogon();
  private himmel = new Tidshimmel();
  private pyramid = new Pyramid(TID.stenar, TID.is + 0.2);
  private isen = isen();
  private skott = new Skott();
  private fjader = fjadern();
  private flingor = new Korn(90, false);
  private sloja = new Sloja();
  private luft = new THREE.HemisphereLight('#c3b4ff', '#ff9a78', 1.35);
  private sol = new THREE.DirectionalLight('#ffc08a', 2.1);
  private svans: Langsvans;
  private gjort = new Set<string>();
  private fram: Nedslag | null = null;

  constructor(karaktarer: readonly [Karaktar, Karaktar], varld?: Varld, vy?: Vy) {
    const s = this.scen, stor = karaktarer.find((k) => k.formaga === 'klibb')!;
    s.background = new THREE.Color('#241d4a');
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048);
    this.sol.shadow.bias = -0.0008;
    this.sol.shadow.normalBias = 0.05;
    Object.assign(this.sol.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 });
    this.sol.position.set(5, 11, 17);
    this.hundar = karaktarer.map((k, i) => {
      const f = figur(k), ror = new Rorelse(f, k.ansikte.oron === 'hangande', i);
      ror.tass = (styrka) => ljud.tass(f.g.position.y > 0.1 ? 'tra' : 'sten', k.storlek === 'liten', styrka * 0.6);
      this.rum.add(f.g);
      return { f, ror, k, stor: k.storlek === 'stor' };
    });
    this.svans = new Langsvans(stor);
    // Kassen fick inte plats genom dörren. Den står på taket, fastbunden.
    this.kassen.position.set(0, KABIN.topp, 0);
    this.kassen.rotation.y = 0.3;
    this.rum.add(this.kabin.g, this.kassen, surrningen(), this.brillor);
    this.brillor.matrixAutoUpdate = false;
    this.mammut.g.scale.setScalar(0.9);
    s.add(this.luft, this.sol, this.sol.target, this.himmel.m, this.rum, this.pyramid.g, this.isen, this.mammut.g, this.skott.g, this.fjader, this.flingor.g, this.svans.g, this.sloja.m);
    if (varld && vy) this.fram = new Nedslag(varld, vy.varld!, (i) => vy.skallar(i));
    this.steg(0, 16, 9);
  }
  get kor() { return this.t >= TID.klipp; }
  get ankomst() { return this.kor ? this.fram : null; }
  get slut() { return this.kor && (!this.fram || this.fram.slut); }
  get skylt() { return !!this.ankomst?.skylt; }
  hoppa(helt = false) {
    this.t = max(this.t, TID.klipp);
    solhornet(null);
    this.fram?.hoppa(helt);
  }
  stang() {
    solhornet(null);
    this.fram?.stang();
    slapp(this.scen);
  }

  steg(dt: number, bredd: number, hojd: number) {
    const t = (this.t += dt);
    if (this.kor) return solhornet(null), void this.fram?.steg(dt);
    solhornet(0);
    tiden.value = t;
    this.maskinen(t, dt);
    this.varlden(t, dt);
    this.hundarna(t, dt);
    this.kameran(t, bredd / hojd);
    this.ljuden(t);
  }

  /** Kabinen: dörren, tavlan, sanden, och hur den lyfter, skakar och till slut faller. */
  private maskinen(t: number, dt: number) {
    const k = this.kabin, tryckt = mjuk(t, TID.knapp - 0.12, TID.knapp), drag = mjuk(t, TID.vev, TID.knapp - 0.1), ned = max(0, t - TID.faller), inne = t >= TID.inne;
    k.dorr = 1 - mjuk(t, TID.dorr, TID.dorr + 0.4);
    k.fram.visible = k.dorrsyns = !inne;
    k.vev = drag * P * 4 + 2.5 * tryckt * mjuk(t, TID.knapp, TID.knapp + 0.8);
    k.knapp = tryckt;
    // Veven vrider visaren en liten bit. Knappen får den att snurra hela vägen, och där stannar den och darrar.
    const far = t - TID.knapp, darr = far > 0 ? Math.exp(-far * 3.4) * sin(far * 21) * 0.5 : 0;
    k.tid = klam(0.95 * drag + 2.05 * mjuk(far, 0, 0.35) + darr, -0.4, 3.3) + 0.04 * sin(t * 31) * mjuk(t, TID.skakar, TID.fjader);
    k.fart = 0.6 + 1.6 * drag + 9 * mjuk(t, TID.knapp, TID.stenar + 0.8) - 7 * mjuk(t, TID.fjader, TID.faller);
    k.strom = -1 * mjuk(t, TID.knapp + 0.05, TID.knapp + 0.4);
    k.sand = 0.86 - 0.8 * mjuk(t, TID.knapp + 0.3, TID.skakar + 0.6);
    // Ljuset i rutorna sjunker medan kameran är framme vid tavlan, så att de inte byter färg på en gång.
    k.varm.value = 1 - 0.92 * mjuk(t, TID.inne - 0.05, TID.inne + 0.75);
    kabinljus.value = 0.92 + 0.05 * sin(t * 2.4) - 0.5 * mellan(t, TID.fjader, TID.faller + 0.4, 0.2);
    k.rita(dt);
    const skak = mjuk(t, TID.skakar, TID.fjader), upp = 1.05 * mjuk(t, TID.lyfter, TID.lyfter + 1) + 0.08 * sin(t * 2.1) * mjuk(t, 7, 8);
    this.rum.position.set(0.05 * skak * sin(t * 39), upp + 0.04 * skak * sin(t * 47) - 13 * ned * ned, 0);
    this.rum.rotation.set(0.25 * ned * ned, 0, 0.025 * sin(t * 1.7) * mjuk(t, 7, 8) + 0.03 * skak * sin(t * 33) - 0.7 * ned * ned);
    this.rum.updateMatrixWorld(true);
    // Fjädern skjuter i väg ur taket.
    const f = t - TID.fjader;
    this.fjader.visible = f > 0;
    this.fjader.position.set(0.9 + 4.4 * f, 4.6 + 9 * f - 12 * f * f, 0.6 + 2.6 * f);
    this.fjader.rotation.set(f * 7, 0, -f * 9);
    this.fjader.scale.set(1.3, 1.3 * (1 + 0.6 * sin(f * 30) * Math.exp(-f * 2)), 1.3);
  }

  private varlden(t: number, dt: number) {
    const u = this.himmel.u, a = klam((t - TID.lyfter) / 3), is = mjuk(t, TID.is - 0.3, TID.is + 0.9), gront = mjuk(t, TID.gront, TID.gront + 1);
    // Solen backar, först sakta och sedan ett varv i sekunden. Fortare än så blinkar det, då blir den ett band.
    const v = 0.1 + 7.6 * a * a * a + 5.2 * max(0, t - TID.lyfter - 3);
    u.vinkel.value = v;
    u.band.value = mjuk(t, 8.7, 9.6);
    u.kvall.value = 1 - mjuk(v, 0.12, 0.7);
    u.dag.value = blanda(mjuk(sin(v), -0.12, 0.35), 0.8, u.band.value) * (1 - u.kvall.value);
    u.is.value = is * (1 - gront);
    u.gront.value = gront;
    this.pyramid.rita(t);
    this.isen.visible = is > 0 && gront < 0.98;
    this.isen.scale.set(1, max(0.001, is * (1 - gront)), 1);
    this.isen.position.y = -9 * (1 - is) - 11 * gront * gront;
    this.skott.rita(mjuk(t, TID.gront, TID.gront + 0.25) ? klam((t - TID.gront) / 1.25) : 0);
    // Mammuten lunkar fram, tittar in, och går baklänges igen när tiden rullar vidare.
    const m = this.mammut, kom = mjuk(t, TID.is + 0.35, TID.mammut), bort = mjuk(t, TID.vidare, TID.vidare + 0.75), x = blanda(-15, -5.55, kom) - 14 * bort, hapen = mjuk(t, TID.mammut + 0.15, TID.mammut + 0.4), hopp = max(0, sin(klam((t - TID.tut) / 0.35) * P)) * 0.35;
    m.g.visible = t > TID.is + 0.2 && bort < 1;
    m.g.position.set(x, -0.62 + hopp, 0.2);
    m.g.rotation.y = P / 2 - 0.42;
    m.huvud.rotation.set(0.28 * kom - 0.32 * hapen, 0.16 * kom, 0.1 * sin(t * 1.4) * (1 - hapen));
    m.rita(t, x * 1.1, hapen, mellan(t, TID.tut, TID.vidare + 0.4, 0.14));
    // Snön faller uppåt.
    const sno = is * (1 - gront);
    this.flingor.g.visible = sno > 0.02;
    if (sno > 0.02) for (let i = 0; i < this.flingor.antal; i++) { const h = (i * 0.618) % 1, y = ((h * 11 + t * (2.4 + (i % 5) * 0.5)) % 11) - 2, z = 5 - ((i * 0.37) % 1) * 14; this.flingor.satt(i, ((i * 0.739) % 1) * 24 - 12 + sin(t + i) * 0.3, y, Math.hypot(z, ((i * 0.739) % 1) * 24 - 12) < 3.4 ? -6 : z, 0.05 + 0.05 * h, '#ffffff', 0.9 * sno); }
    this.flingor.klart();
    void dt;
    // Ljuset följer med, men hundarna syns alltid tydligt.
    const dag = u.dag.value, kv = u.kvall.value;
    this.sol.color.set('#dfe4ff').lerp(new THREE.Color('#fff0cf'), dag).lerp(new THREE.Color('#ffb884'), kv).lerp(new THREE.Color('#eef8ff'), u.is.value).lerp(new THREE.Color('#fff1c4'), gront);
    this.sol.intensity = 1.75 + 0.75 * dag + 0.2 * kv;
    this.luft.color.set('#a7a2f2').lerp(new THREE.Color('#dfeaff'), max(dag, u.is.value)).lerp(new THREE.Color('#e4f4d8'), gront);
    this.luft.groundColor.set('#a77a9c').lerp(new THREE.Color('#f0b98a'), max(dag * 0.8, kv)).lerp(new THREE.Color('#cfe9fa'), u.is.value).lerp(new THREE.Color('#8fb573'), gront);
  }

  private hundarna(t: number, dt: number) {
    const ned = max(0, t - TID.faller);
    this.hundar.forEach(({ f, ror, stor }, i) => {
      const N = stor ? STOR : LITEN, [p, [v, hopp]] = akning(N, t), [q] = akning(N, t - 1 / 60), fart = klam((Math.hypot(p[0] - q[0], p[2] - q[2]) * 60) / 6, 0, 1), svav = mjuk(ned, 0, 0.3) * 0.75;
      const oj = mellan(t, TID.knapp + 0.05, TID.knapp + 0.7, 0.12), runtom = mellan(t, TID.lyfter + 0.2, TID.is + 0.6, 0.4), mot = mellan(t, TID.mammut - 0.35, TID.vidare + 0.35, 0.25), upp = mellan(t, TID.skakar, TID.faller + 0.4, 0.3), sida = P * 0.5;
      // Först tavlan, sedan varandra, sedan ut genom fönstren åt var sitt håll, och till sist mammuten.
      const s = 0.5 * mellan(t, 3.6, 4.4) * (stor ? 0 : -0.6) + oj * (stor ? -0.9 : 0.7) + runtom * (stor ? 0.95 : -0.85) * sin(t * 1.5 + i) - mot * (stor ? sida * 0.72 : 1.35) + 0, h = 0.15 + 0.25 * oj + 0.25 * mot + 0.35 * upp;
      const drar = stor ? mellan(t, TID.vev - 0.2, TID.knapp, 0.2) : 0;
      ror.steg({ fart: ned > 0 ? 1 : fart, luft: ned > 0.05 || hopp > 0.08, vy: ned > 0 ? -5 : hopp > 0.08 ? 1 : 0, haller: drar > 0.5, titta: t < 2.5 ? null : { sida: klam(s, -1.5, 1.5), upp: h } }, dt);
      const hoppar = stor ? 0.26 * max(0, sin(klam((t - TID.tut - 0.02) / 0.3) * P)) : 0.4 * max(0, sin(klam((t - TID.tut) / 0.34) * P)), kn = oj * 0.12 * max(0, sin(klam((t - TID.knapp) / 0.3) * P));
      f.g.position.set(p[0], p[1] + hopp + hoppar + kn + svav, p[2] - 0.12 * drar * sin(t * 9) * 0.5);
      f.g.rotation.set(ned * (stor ? 0.5 : -0.9), v, ned * (stor ? -0.8 : 1.1), 'YXZ');
      if (!stor) sitt({ f }, mjuk(t, TID.satter, TID.satter + 0.25) * (1 - mjuk(t, TID.tut - 0.1, TID.tut + 0.05)) + mjuk(t, TID.tut + 0.5, TID.tut + 0.8) * (1 - mjuk(ned, 0, 0.1)));
      // De gapar när mammuten gapar.
      const gap = max(oj, mellan(t, TID.mammut + 0.2, TID.vidare + 0.3, 0.12), mjuk(ned, 0, 0.15));
      if (gap > 0.05) (f.gap.visible = true), f.gap.scale.set(0.95, 0.35 + 0.65 * gap, 0.9);
    });
    this.rum.updateMatrixWorld(true);
    const kada = this.hundar.find((h) => h.stor)!, g = kada.f.g, { huvud, ogon } = kada.f, k = this.kabin;
    // Glasögonen från öknen sitter kvar på nosen.
    this.brillor.matrix.copy(this.rum.matrixWorld).invert().multiply(huvud.matrixWorld).multiply(PA_NOSEN(ogon.position.y, ogon.position.z));
    this.brillor.updateMatrixWorld(true);
    const grepp = t > TID.vev - 0.45 && t < TID.lyfter - 0.1 ? this.rum.localToWorld(k.grepp.clone()) : null;
    kada.f.svans.visible = !this.svans.rita(kada.f.svans.getWorldPosition(new V()), new V(0, 0.3, -1).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())), grepp ? { p: [grepp.x, grepp.y, grepp.z], r: 0.07, ut: 0.3 } : null, t, dt);
  }

  private kameran(t: number, form: number) {
    const [p, m] = akning(KAMERA, t), smal = max(1, 1.5 / form), nara = 1 - mellan(t, 2.4, 4.9, 0.5), sk = 0.03 * mjuk(t, TID.skakar, TID.fjader);
    const b = blanda(1, smal, nara);
    this.kam.position.set(m[0] + (p[0] - m[0]) * b + sk * sin(t * 43), m[1] + (p[1] - m[1]) * b + sk * sin(t * 51), m[2] + (p[2] - m[2]) * b);
    this.kam.lookAt(...m);
    this.kam.fov = blanda(38, 46, mjuk(t, 6.4, 7.6)) + 4 * mellan(t, 3, 4.6, 0.4);
    this.kam.aspect = form;
    this.kam.updateProjectionMatrix();
    this.kam.updateMatrixWorld();
    this.himmel.m.position.copy(this.kam.position);
    this.sloja.rita(tackt(t, TID.klipp, 0.4), '#f2e3a8', '#3f8f63', form, t * 2.6);
  }

  // ---------- Ljuden ----------
  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    if (this.t - vid < 0.4) f();
  }
  private ljuden(t: number) {
    const liten = this.hundar.find((h) => !h.stor)!, stor = this.hundar.find((h) => h.stor)!, tick = (hz: number, styrka = 0.06, om = 0) => tonen(hz, hz * 0.98, 0.07, { typ: 'triangle', styrka, om });
    this.en('stangs', TID.dorr + 0.32, () => (spela('lucka', { styrka: 0.4, fart: 1.1 }), spela('klick', { styrka: 0.3, om: 0.08 })));
    this.en('tavlan', TID.inne + 0.25, () => [523, 659, 784].forEach((hz, i) => tick(hz, 0.05, i * 0.09)));
    this.en('tar', TID.vev - 0.35, () => spela('svep', { styrka: 0.25, fart: 1.5 }));
    // Veven går i hack.
    for (let i = 0; i < 9; i++) this.en(`hack${i}`, TID.vev + 0.12 + i * 0.13, () => (spela('klick', { styrka: 0.22, fart: 0.8 + i * 0.05 }), tick(262 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][i] / 12), 0.05)));
    this.en('hoppar', TID.satter - 0.2, () => spela('svep', { styrka: 0.2, fart: 1.7 }));
    this.en('knapp', TID.knapp - 0.05, () => (spela('klunk', { styrka: 0.6, fart: 0.9 }), tonen(196, 392, 0.3, { typ: 'square', styrka: 0.05 })));
    this.en('visaren', TID.knapp + 0.05, () => (spela('surr', { styrka: 0.35, fart: 1.4, langd: 0.7 }), [0, 0.07, 0.14, 0.21, 0.28, 0.35].forEach((om, i) => tick(523 * 2 ** (i / 6), 0.05, om)), ljud.skall(true, 0.42), liten.ror.skall()));
    this.en('ding', TID.knapp + 0.75, () => spela('ding', { styrka: 0.4, fart: 0.8 }));
    this.en('lyfter', TID.lyfter, () => (spela('svep', { styrka: 0.5, fart: 0.5 }), tonen(110, 440, 2.6, { typ: 'sine', styrka: 0.11 })));
    // En klocka som slår baklänges, fortare och fortare.
    for (let i = 0; i < 26; i++) this.en(`tick${i}`, TID.lyfter + 3 * (i / 26) ** 0.6, () => tick(i % 2 ? 1175 : 880, 0.045));
    for (let i = 0; i < 10; i++) this.en(`sten${i}`, TID.stenar + 0.15 + i * 0.24, () => spela(i % 2 ? 'sten-duns' : 'studs', { styrka: 0.2, fart: 1.2 + i * 0.05 }));
    this.en('is', TID.is - 0.1, () => (spela('is-knak', { styrka: 0.45 }), spela('is-klirr', { styrka: 0.3, om: 0.35 })));
    for (let i = 0; i < 3; i++) this.en(`lunk${i}`, TID.is + 0.6 + i * 0.36, () => ljud.duns(0.2 + i * 0.05));
    this.en('ser', TID.mammut + 0.2, () => tonen(330, 494, 0.22, { typ: 'triangle', styrka: 0.12 }));
    this.en('tut', TID.tut, () => (spela('tuta', { styrka: 0.4, fart: 0.62 }), [233, 294, 349].forEach((hz) => tonen(hz * 0.9, hz * 1.06, 0.5, { typ: 'sawtooth', styrka: 0.045 })), ljud.skall(true, 0.05), ljud.skall(false, 0.1), liten.ror.skall(), stor.ror.skall()));
    this.en('vidare', TID.vidare, () => (spela('svep', { styrka: 0.5, fart: 0.8 }), tonen(660, 165, 0.6, { typ: 'sine', styrka: 0.1 })));
    this.en('gront', TID.gront + 0.1, () => [0, 0.12, 0.24, 0.36, 0.5].forEach((om, i) => (tick(392 * 2 ** ([0, 4, 7, 12, 16][i] / 12), 0.07, om), i % 2 || spela('tass-lov', { styrka: 0.35, fart: 0.7 + i * 0.1, om }))));
    this.en('skaka', TID.skakar, () => spela('skaka', { styrka: 0.4, fart: 0.8 }));
    this.en('fjader', TID.fjader, () => (tonen(130, 780, 0.16, { typ: 'triangle', styrka: 0.2 }), tonen(780, 240, 0.7, { typ: 'triangle', styrka: 0.14, om: 0.16 }), spela('studs', { styrka: 0.5, fart: 0.7 })));
    this.en('oj', TID.faller, () => (tonen(784, 110, 1.2, { typ: 'sine', styrka: 0.2 }), spela('svep', { styrka: 0.6, fart: 0.5 }), ljud.skall(true, 0.2), liten.ror.skall(), ljud.skall(false, 0.45)));
    const igang = mjuk(t, TID.vev, TID.lyfter) * (1 - mjuk(t, TID.fjader + 0.1, TID.faller));
    runt('kugg', 0.4 * igang, 0.8 + 0.7 * mjuk(t, TID.lyfter, TID.is));
    runt('surr', 0.22 * mjuk(t, TID.lyfter, TID.lyfter + 1) * igang, 0.7 + 0.5 * mjuk(t, TID.lyfter, TID.is));
    runt('miljo-vind', 0.3 * (1 - mjuk(t, 2.8, 3.4)) + 0.4 * mellan(t, TID.is - 0.4, TID.gront + 0.3, 0.4) + 0.5 * mjuk(t, TID.faller, TID.klipp), 1);
  }
}
