import * as THREE from 'three';
import type { Karaktar } from '../../karaktarer';
import type { Varld } from '../../regler/varld';
import { slapp, tiden } from '../former';
import { figur, Rorelse } from '../hund';
import { runt, spela } from '../inspelat';
import { akning, blanda, klam, mellan, mjuk, type Nyckel } from '../kameravag';
import { ljud, tonen } from '../ljud';
import type { Resa, Vy } from '../vy';
import { Farkost, Halhimmel, Tidssaker, Tunneln, utdragen } from './halet';
import { Lonnfroet } from './lonnfroet';
import { Sloja, tackt } from './slojan';

/**
 * Från dinosaurierna hem till nutiden, 26 sekunder. Helikoptern flyger rakt in i det svarta hålet över vulkanen. Den dras ut som ett tuggummi, öronen också, och allt blir tyst.
 * Inuti är det en tunnel av ljus där tiden går framåt igen: klockor, kalenderblad och en sak ur varje kapitel far förbi. Resten spelas över staden, se `lonnfroet.ts`.
 */
const P = Math.PI, { sin, cos, max } = Math;
/** Alla tider i sekunder: när de ser hålet, det drar i dem, de är inne i mörkret, de blir sig själva igen och tunneln tänds, mammuten kommer, ljuset tar över och klippet. */
export const TID = { ser: 1.5, drar: 3.3, inne: 5, boing: 6, mammut: 12.35, ljus: 12.9, klipp: 14.3 } as const;
/** Kameran runt helikoptern: vinkeln (0 är bakom den), avståndet och höjden, och vad den tittar på. */
const RUNT: Nyckel[] = [
  [0, [P - 0.42, 12.5, 1.5], [0, 2.1, 0]], [1.7, [P - 0.62, 9, 1.9], [0, 1.9, 0]], [2.95, [0.52, 10.6, 2.6], [1, 2.7, -8]], [3.7, [0.46, 11, 2.7], [0.9, 2.6, -9]], [4.3, [0.62, 11, 3], [0.6, 2, -10]], [TID.inne, [0.8, 12, 3.6], [0, 1.5, -13]],
  [5.6, [0.7, 9.5, 2.8], [0, 1.6, 0]], [6.3, [0.36, 9.8, 3.7], [0, 1.4, -6]], [7.4, [0.16, 9.6, 3.9], [0, 1.4, -9]], [8.1, [1.5, 5.6, 3.2], [0, 1.7, -1]], [8.9, [2.72, 8, 2.5], [0, 1.8, 2]],
  [11.4, [3.25, 7.8, 2.4], [0, 1.8, 3]], [TID.mammut, [3.2, 7.6, 2.3], [-1.6, 1.9, 2.4]], [13.4, [3.1, 7.2, 2.2], [-0.4, 1.8, 2]], [15, [3.1, 6.6, 2.1], [0, 1.8, 2]],
];

export class Svartahalet implements Resa {
  readonly scen = new THREE.Scene();
  readonly kam = new THREE.PerspectiveCamera(42, 1, 0.1, 900);
  t = 0;
  readonly hundar;
  readonly farkost = new Farkost();
  readonly saker = new Tidssaker(TID.boing);
  private himmel = new Halhimmel();
  private tunnel = new Tunneln();
  private sloja = new Sloja();
  private luft = new THREE.HemisphereLight('#c9b2ff', '#ff9a68', 1.35);
  private sol = new THREE.DirectionalLight('#ffb27a', 2);
  private gjort = new Set<string>();
  private fram: Lonnfroet | null = null;

  constructor(karaktarer: readonly [Karaktar, Karaktar], varld?: Varld, vy?: Vy) {
    const s = this.scen, sk = this.sol.shadow;
    s.background = new THREE.Color('#1b1238');
    this.sol.castShadow = true;
    sk.mapSize.set(2048, 2048);
    sk.bias = -0.0008;
    sk.normalBias = 0.05;
    Object.assign(sk.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 });
    this.hundar = karaktarer.map((k, i) => {
      const f = figur(k), ror = new Rorelse(f, k.ansikte.oron === 'hangande', i), stor = k.storlek === 'stor';
      f.g.position.copy(Farkost.sate(!stor));
      this.farkost.g.add(f.g);
      return { f, ror, k, stor };
    });
    s.add(this.luft, this.sol, this.sol.target, this.himmel.m, this.tunnel.m, this.farkost.g, this.saker.g, this.sloja.m);
    if (varld && vy) this.fram = new Lonnfroet(varld, vy.varld!, (i) => vy.skallar(i));
    this.steg(0, 16, 9);
  }
  get kor() { return this.t >= TID.klipp; }
  get ankomst() { return this.kor ? this.fram : null; }
  get slut() { return this.kor && (!this.fram || this.fram.slut); }
  get skylt() { return !!this.ankomst?.skylt; }
  hoppa(helt = false) {
    this.t = max(this.t, TID.klipp);
    this.fram?.hoppa(helt);
  }
  stang() {
    this.fram?.stang();
    slapp(this.scen);
  }

  steg(dt: number, bredd: number, hojd: number) {
    const t = (this.t += dt);
    if (this.kor) return void this.fram?.steg(dt);
    tiden.value = t;
    this.helikoptern(t, dt);
    this.himlen(t);
    this.hundarna(t, dt);
    this.kameran(t, bredd / hojd);
    this.saker.rita(t, this.kam.position);
    this.ljuden(t);
  }

  /** Hur utdragen helikoptern är. Den töjs långsamt, sedan fortare, och i mörkret snärtar den tillbaka och darrar som gelé. */
  private toj(t: number) {
    const ut = klam((t - TID.drar) / (TID.inne - TID.drar)), e = t - TID.boing;
    if (e < 0) return t < TID.inne ? ut ** 2.4 : blanda(1, 0.5, mjuk(t, TID.inne, TID.inne + 0.5)) + 0.02 * sin(t * 3);
    return e > 1.6 ? 0 : 0.5 * Math.exp(-e * 5) * cos(e * 17);
  }
  private helikoptern(t: number, dt: number) {
    const { g, heli } = this.farkost, f = this.toj(t), inne = t > TID.inne, svav = mjuk(t, TID.boing, TID.boing + 1);
    heli.fart = inne && t < TID.boing ? 0.42 : 1;
    heli.rita(inne && t < TID.boing ? dt * 0.3 : dt, t);
    // Under noll är den hoptryckt i stället.
    if (f >= 0) g.position.z = -utdragen(g, f);
    else (g.scale.set(1 - f * 0.5, 1 - f * 0.5, 1 + f), (g.position.z = 0));
    g.position.x = 0.25 * sin(t * 0.9) * (1 - klam(f * 3)) + 0.35 * svav * sin(t * 1.3);
    g.position.y = 0.16 * sin(t * 1.7) * (1 - klam(f * 3)) + (1 - g.scale.y) * 1.5;
    g.rotation.set(0.1 * (1 - klam(f * 2)) + 0.05 * sin(t * 1.1), P, 0.09 * sin(t * 0.9 + 1) + 0.12 * svav * sin(t * 1.3 + 1.4), 'YXZ');
    g.updateMatrixWorld(true);
  }
  private himlen(t: number) {
    const u = this.himmel.u, w = this.tunnel.u, inne = t >= TID.inne + 0.45, tand = mjuk(t, TID.boing - 0.05, TID.boing + 0.5), ljus = mjuk(t, TID.ljus, TID.klipp - 0.1);
    // Hålet växer lugnt tills det är allt som syns.
    u.stor.value = 0.13 + 0.13 * mjuk(t, 1, TID.drar) + 0.5 * klam((t - TID.drar) / (TID.inne - TID.drar)) ** 2 + 5 * max(0, t - TID.inne + 0.25) ** 2 * 1.6;
    u.mitt.value = blanda(0.12, 0.02, mjuk(t, 3.2, 4.6));
    this.himmel.m.visible = !inne;
    this.tunnel.m.visible = inne;
    this.saker.g.visible = t > TID.boing;
    w.syns.value = tand;
    w.ljus.value = ljus;
    w.fart.value = 40 * max(0, t - TID.boing);
    // Först lavans ljus bakifrån, sedan hålets varma ring, och i tunneln ljuset framifrån.
    const mork = mjuk(t, TID.inne - 0.4, TID.inne + 0.2) * (1 - tand), hal = mjuk(t, 2, TID.drar + 0.6) * (1 - tand);
    this.sol.position.set(blanda(6, 5, tand), blanda(8, 11, tand), blanda(-13, -11, hal));
    this.sol.color.set('#ffc194').lerp(new THREE.Color('#ffd9a0'), hal).lerp(new THREE.Color('#fff1d2'), tand);
    this.sol.intensity = 2.1 - 1.25 * mork + 0.3 * tand + 0.6 * ljus;
    this.luft.color.set('#d3b6ff').lerp(new THREE.Color('#8f7df0'), mork).lerp(new THREE.Color('#fff0dc'), tand);
    this.luft.groundColor.set('#ff9470').lerp(new THREE.Color('#5b46a8'), mork).lerp(new THREE.Color('#d98fae'), tand);
    this.luft.intensity = 1.35 - 0.35 * mork + 0.25 * ljus;
  }
  private hundarna(t: number, dt: number) {
    const f = max(0, this.toj(t)), ser = mjuk(t, TID.ser, TID.ser + 0.25) * (1 - mjuk(t, TID.inne, TID.inne + 0.3)), tyst = mellan(t, TID.inne + 0.35, TID.boing, 0.15), runtom = mellan(t, TID.boing + 1, TID.mammut - 0.5, 0.4), mot = mellan(t, TID.mammut - 0.7, TID.mammut + 1.1, 0.25), boing = mellan(t, TID.boing, TID.boing + 0.6, 0.1);
    this.hundar.forEach(({ f: h, ror, stor }, i) => {
      // Kåda tittar tillbaka mot vulkanen först. Sedan ser båda hålet, varandra i tystnaden, sakerna som far förbi och mammuten.
      const bak = stor ? mellan(t, 0.2, TID.ser, 0.3) : 0, till = (stor ? -1 : 1) * 0.9;
      const sida = 1.25 * bak + till * tyst + runtom * 0.95 * sin(t * 1.25 + (stor ? 0 : 1.9)) + mot * (stor ? 0.5 : 1.2), upp = 0.12 + 0.3 * ser + 0.3 * runtom * sin(t * 0.9 + i * 2) + 0.05 * mot;
      ror.steg({ fart: 0, vy: 0, luft: false, titta: { sida: klam(sida, -1.4, 1.4), upp } }, dt);
      h.g.position.copy(Farkost.sate(!stor));
      h.g.position.y += 0.12 * boing * max(0, sin((t - TID.boing) * 9));
      h.g.rotation.set(0, 0, 0);
      const vind = t < TID.inne || t > TID.boing + 0.3 ? 1 : 0.15;
      h.oron.forEach(({ m }, k) => { m.rotation.x -= (0.35 + 0.16 * sin(t * 21 + k * 2 + i)) * vind + 0.4 * f; m.scale.set(1, 1 + 1.1 * f, 1); });
      const gap = max(ser * (stor ? 0.7 : 1), boing, mot, 0.35 * runtom);
      if (gap > 0.05) (h.gap.visible = true), h.gap.scale.set(0.95, 0.3 + 0.7 * gap, 0.9);
    });
    this.farkost.g.updateMatrixWorld(true);
  }
  private kameran(t: number, form: number) {
    const [[fi, r, h], [x, y, z]] = akning(RUNT, t), smal = max(1, 1.5 / form), sk = 0.05 * mellan(t, TID.drar + 0.5, TID.inne + 0.2, 0.4), k = this.kam;
    k.position.set(x * 0.3 + sin(fi) * r * smal + sk * sin(t * 37), 1.6 + (h - 1.6) * smal + sk * sin(t * 43), cos(fi) * r * smal);
    k.lookAt(x, y, z);
    k.fov = blanda(42, 50, mjuk(t, TID.boing, TID.boing + 0.8));
    k.aspect = form;
    k.updateProjectionMatrix();
    k.updateMatrixWorld();
    this.himmel.m.position.copy(k.position);
    this.sloja.rita(tackt(t, TID.klipp, 0.45), '#fffdf4', '#ffeec4', form, t * 2);
  }

  // ---------- Ljuden ----------
  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    if (this.t - vid < 0.4) f();
  }
  private ljuden(t: number) {
    const [liten, stor] = [false, true].map((s) => this.hundar.find((h) => h.stor === s)!), pling = (hz: number, styrka = 0.08, om = 0) => (tonen(hz, hz, 0.5, { typ: 'sine', styrka, om }), tonen(hz * 2, hz * 2, 0.25, { typ: 'sine', styrka: styrka * 0.4, om }));
    this.en('ser', TID.ser, () => (ljud.skall(true), liten.ror.skall(), pling(392, 0.06, 0.15), pling(587, 0.06, 0.3)));
    this.en('drar', TID.drar, () => tonen(196, 880, TID.inne - TID.drar, { typ: 'triangle', styrka: 0.13 }));
    this.en('drar2', TID.drar + 0.5, () => (tonen(131, 523, 1.2, { typ: 'sine', styrka: 0.12 }), ljud.skall(false, 0.3)));
    this.en('svupp', TID.inne - 0.08, () => (spela('plopp', { styrka: 0.6, fart: 0.6 }), tonen(880, 110, 0.18, { typ: 'sine', styrka: 0.16 })));
    // Här är det helt tyst i en sekund.
    this.en('boing', TID.boing, () => (spela('studs', { styrka: 0.6, fart: 0.75 }), tonen(110, 660, 0.14, { typ: 'triangle', styrka: 0.2 }), tonen(660, 220, 0.6, { typ: 'triangle', styrka: 0.12, om: 0.14 }), [262, 392, 523, 659, 784].forEach((hz, i) => pling(hz, 0.06, 0.1 + i * 0.07))));
    // Var sak som far förbi har sin ton, uppåt genom skalan, och klockorna tickar.
    this.saker.saker.filter((s) => !s.fladdrar).forEach((s, i) => this.en(`sak${i}`, s.vid - 0.12, () => (spela('svep', { styrka: 0.28, fart: 1.1 + i * 0.05, pan: cos(s.v) * 0.7 }), pling(262 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][i] / 12), 0.07), s.visare && [0, 0.13, 0.26].forEach((om, k) => tonen(k % 2 ? 1175 : 1568, 1175, 0.05, { typ: 'triangle', styrka: 0.06, om })))));
    this.saker.saker.filter((s) => s.fladdrar).forEach((s, i) => i % 2 || this.en(`blad${i}`, s.vid - 0.2, () => spela('papper', { styrka: 0.22, fart: 1.2 + i * 0.03 })));
    this.en('mammut', TID.mammut - 0.75, () => (spela('tuta', { styrka: 0.4, fart: 0.62 }), [233, 294, 349].forEach((hz) => tonen(hz * 0.9, hz * 1.06, 0.5, { typ: 'sawtooth', styrka: 0.045 })), ljud.skall(true, 0.5), ljud.skall(false, 0.68)));
    this.en('svarar', TID.mammut - 0.25, () => (liten.ror.skall(), stor.ror.skall()));
    this.en('ljuset', TID.ljus, () => ([523, 659, 784, 1047, 1319].forEach((hz, i) => pling(hz, 0.06, i * 0.14)), tonen(262, 1047, 1.3, { typ: 'sine', styrka: 0.1 })));
    const ute = 1 - mjuk(t, TID.inne - 0.35, TID.inne - 0.05), tunnel = mjuk(t, TID.boing + 0.1, TID.boing + 0.6);
    runt('flakt', 0.42 * ute + 0.3 * tunnel, 1.15 + 0.5 * mjuk(t, TID.drar, TID.inne) * ute);
    runt('miljo-vind', 0.3 * ute + 0.32 * tunnel, 1.2);
  }
}
