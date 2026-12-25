import * as THREE from 'three';
import { boll, pa, piller, type Farg } from '../former';
import type { G } from './form';
import type { Samling } from './samling';

/** Hamstern: rund som en bulle, med kinder som växer för varje frö. Nosen är åt +z, och origo är mitt under tassarna. */
const { sin, cos, abs, max } = Math, PALS = '#eda65f', LJUS = '#fff3df', ROSA = '#ff9fb0', MORK = '#3b2a30';
const pals: Farg = (x, y, z) => (y < -0.1 || (abs(x) < 0.09 && z > 0.1 && y > 0) ? LJUS : PALS);
/** Allt är 0–1: springer, sträcker sig efter fröet, tuggar, förskräckt. `fron` är hur många frön den har i kinderna. */
export interface Hamsterhallning { spring: number; stracker: number; tuggar: number; radd: number; fron: number }

export class Hamsterfigur {
  readonly g = new THREE.Group();
  private kropp = new THREE.Group();
  private huvud = new THREE.Group();
  private kinder;
  private fotter;
  private oron;
  private ogon;
  private glada;
  private mun;
  private stor = 0;
  constructor(S: Samling) {
    const { g, kropp, huvud } = this, tunn = 0.03;
    kropp.position.y = 0.5;
    kropp.add(S.sak([pa(boll(0.5, pals, 26), 0, 0, -0.08, [0, 0, 0], [1, 0.9, 1.16]), pa(boll(0.1, ROSA, 10), 0, -0.05, -0.68), pa(boll(1, '#c97f42', 14), 0, 0.33, -0.2, [-0.25, 0, 0], [0.1, 0.13, 0.42])], tunn));
    huvud.position.set(0, 0.16, 0.36);
    kropp.add(huvud);
    huvud.add(S.sak([pa(boll(0.37, pals, 24), 0, 0, 0, [0, 0, 0], [1.06, 0.94, 1]), pa(boll(0.17, LJUS, 16), 0, -0.1, 0.27, [0, 0, 0], [1.25, 0.8, 0.9]), pa(boll(0.065, '#f0718c', 12), 0, 0, 0.42, [0, 0, 0], [1.3, 0.85, 0.8]),
      ...[-1, 1].flatMap((s) => [-0.12, 0.12].map((v) => pa(piller(0.009, 0.26, '#fffaf0'), s * 0.3, -0.1 + v * 0.3, 0.3, [0, s * -0.5, P2 + v])))], tunn));
    const led = (del: G[], x: number, y: number, z: number, i: THREE.Object3D) => { const q = S.sak(del, 0.022); q.position.set(x, y, z); i.add(q); return q; };
    this.oron = [-1, 1].map((s) => led([pa(boll(0.13, PALS, 14), 0, 0.06, 0, [0, 0, 0], [1, 1.1, 0.5]), pa(boll(0.085, ROSA, 12), 0, 0.06, 0.045, [0, 0, 0], [1, 1.1, 0.4])], s * 0.25, 0.27, -0.03, huvud));
    this.kinder = [-1, 1].map((s) => led([pa(boll(0.19, LJUS, 16), s * 0.04, 0, 0, [0, 0, 0], [1, 0.92, 0.95]), pa(boll(0.07, '#ffc2b0', 10), s * 0.17, 0.02, 0.12, [0, 0, 0], [0.8, 0.7, 0.6])], s * 0.21, -0.12, 0.15, huvud));
    this.ogon = led([-1, 1].flatMap((s) => [pa(boll(0.082, MORK, 14), s * 0.185, 0, 0), pa(boll(0.03, '#ffffff', 8), s * 0.185 + 0.02, 0.035, 0.066)]), 0, 0.1, 0.28, huvud);
    this.glada = led([-1, 1].flatMap((s) => [-1, 1].map((v) => pa(piller(0.018, 0.075, MORK), s * 0.185 + v * 0.032, 0, 0.055, [0, 0, v * 0.75]))), 0, 0.1, 0.28, huvud);
    this.mun = led([pa(boll(0.07, '#a83c50', 10), 0, 0, 0, [0, 0, 0], [1, 1, 0.5]), pa(boll(0.032, '#ffffff', 8), 0, 0.045, 0.03, [0, 0, 0], [1.3, 1, 0.6])], 0, -0.13, 0.4, huvud);
    this.fotter = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => ({ f, s, led: led([pa(boll(0.1, ROSA, 12), 0, 0.05, 0.04, [0, 0, 0], [0.85, 0.6, 1.4])], s * 0.25, 0, f * 0.27, g) }));
    g.add(kropp);
  }
  /** `fas` är hur långt den har sprungit, i radianer. */
  rita(t: number, dt: number, fas: number, h: Hamsterhallning) {
    const s = h.spring, takt = fas * 2.2, tugg = h.tuggar * sin(t * 16);
    this.kropp.position.y = 0.5 + s * abs(sin(takt)) * 0.07 + h.tuggar * 0.03;
    // Den sträcker ut sig när den springer och sätter sig upp när den tuggar.
    this.kropp.rotation.set(-0.42 * h.tuggar - 0.12 * h.stracker + s * sin(takt * 2) * 0.05, 0.16 * h.stracker, s * sin(takt) * 0.06);
    this.kropp.scale.set(1 - 0.04 * s + 0.05 * h.tuggar, 1 + 0.05 * sin(t * 2.6) * (1 - s) * 0.5, 1 + 0.08 * s);
    this.huvud.rotation.set(0.28 * h.tuggar - 0.2 * h.stracker, 0.3 * h.stracker, tugg * 0.05);
    this.huvud.position.z = 0.36 + 0.1 * h.stracker;
    this.stor += (0.72 + h.fron * 0.27 - this.stor) * Math.min(1, dt * 6);
    this.kinder.forEach((k, i) => k.scale.setScalar(this.stor * (1 + (i ? 1 : -1) * tugg * 0.09)));
    this.oron.forEach((o, i) => o.rotation.set(-0.7 * h.radd - 0.25 * s, 0, (i ? -1 : 1) * (0.2 + 0.3 * h.radd + max(0, sin(t * 1.3 + i) - 0.93) * 4)));
    const blund = sin(t * 0.9) > 0.985 && !s;
    this.glada.visible = h.tuggar > 0.3;
    this.ogon.visible = !this.glada.visible;
    this.ogon.scale.set(1 + 0.25 * h.radd, blund ? 0.12 : 1 + 0.25 * h.radd, 1);
    this.mun.scale.setScalar(max(0.25, 0.4 + 0.75 * h.stracker + 0.9 * h.radd + tugg * 0.25));
    this.fotter.forEach(({ led, f, s: sida }, i) => { const v = takt + (i % 3 ? Math.PI : 0); led.position.set(sida * 0.25, s * max(0, sin(v)) * 0.16 + (f > 0 ? h.tuggar * 0.42 : 0), f * 0.27 + s * cos(v) * 0.2 + (f > 0 ? h.tuggar * 0.2 : 0)); led.rotation.x = -s * sin(v) * 0.5; });
  }
}
const P2 = Math.PI / 2;
