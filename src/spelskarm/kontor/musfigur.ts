import * as THREE from 'three';
import { boll, brada, pa, piller, ring, ror, type Farg } from '../former';
import { klam } from './del';
import type { G, V3 } from './form';
import { krokt } from './papegojfigur';
import type { Samling } from './samling';

/** Musen: rund, snabb och kaxig, med tjuvmask och röd halsduk. Nosen är åt +z, och origo är på golvet mitt under den. Den ritas med i en `Samling`. */
const V = THREE.Vector3, { sin, cos, max, abs, PI } = Math;
const PALS = '#b1a5c4', MORK = '#8b7fa3', MAGE = '#fdf0e2', ROSA = '#ff9fb4', MASK = '#3d3150', DUK = '#e8424f';
/** Ett öga eller en fläck på en rund yta: en platt boll som buktar åt hållet `n`. */
const lins = (r: number, f: Farg, n: THREE.Vector3, ut: number, platt = 0.4, x = 0, y = 0): G => boll(r, f, 16).scale(1, 1, platt).translate(x, y, 0).rotateX(-Math.asin(n.y)).rotateY(Math.atan2(n.x, n.z)).translate(n.x * ut, n.y * ut, n.z * ut);

/** Allt är 0–1 utom `sida` och `upp`, som är vart den tittar i radianer. */
export interface Mushallning {
  /** Springer med kroppen framåt. Håller upp något över huvudet. Skrattar. Är yr. Rycker till. Är nöjd. */
  spring: number; bar: number; skratt: number; yr: number; radd: number; nojd: number;
  sida: number; upp: number;
}

export class Musfigur {
  readonly g = new THREE.Group();
  /** Där det den bär sitter, i figurens egna mått. */
  readonly grepp = new THREE.Object3D();
  private kropp = new THREE.Group();
  private huvud = new THREE.Group();
  private armar: { led: THREE.Object3D; s: number }[];
  private fotter: { led: THREE.Object3D; s: number }[];
  private oron: { led: THREE.Object3D; s: number }[];
  private lock: THREE.Object3D[];
  private svans;
  private mun;

  constructor(S: Samling) {
    const { g, kropp, huvud } = this, tunn = 0.024;
    kropp.position.y = 0.14;
    kropp.add(S.sak([
      pa(boll(0.21, (x, y, z) => (z > 0.07 && abs(x) < 0.13 && y < 0.12 ? MAGE : PALS), 22), 0, 0.17, 0, [-0.06, 0, 0], [1, 1.18, 0.98]),
      // Halsduken, med en knut och två snibbar bakåt.
      pa(ring(0.125, 0.045, DUK, PI * 2, [8, 24]), 0, 0.37, 0.01, [PI / 2 - 0.12, 0, 0]), pa(boll(0.05, DUK, 10), 0.03, 0.36, -0.15), pa(boll(1, DUK, 10), 0.09, 0.3, -0.2, [0.5, 0, 0.5], [0.04, 0.11, 0.025]), pa(boll(1, '#c93445', 10), 0.0, 0.28, -0.21, [0.6, 0, -0.1], [0.038, 0.1, 0.025]),
    ], tunn));
    this.svans = S.sak(krokt([[0, 0, 0], [0, -0.02, -0.16], [0.05, 0.08, -0.34], [0.02, 0.28, -0.42], [-0.06, 0.44, -0.36], [-0.03, 0.55, -0.24]], [0.042, 0.036, 0.03, 0.026, 0.022, 0.016], ROSA, 22, 7), 0.02);
    this.svans.position.set(0, 0.06, -0.17);
    kropp.add(this.svans);
    this.armar = [-1, 1].map((s) => {
      const led = S.sak([pa(piller(0.045, 0.13, PALS), 0, -0.07, 0), pa(boll(0.05, ROSA, 10), 0, -0.17, 0.01, [0, 0, 0], [1, 0.9, 0.8])], 0.02);
      led.position.set(s * 0.17, 0.28, 0.05);
      kropp.add(led);
      return { led, s };
    });
    this.fotter = [-1, 1].map((s) => {
      const led = S.sak([pa(boll(1, ROSA, 12), 0, 0.035, 0.05, [0, 0, 0], [0.066, 0.04, 0.125]), ...[-1, 0, 1].map((i) => pa(boll(0.024, '#ff8aa4', 7), i * 0.034, 0.03, 0.165))], 0.02);
      g.add(led);
      return { led, s };
    });
    // Huvudet: nosen framåt, masken runt ögonen och två stora framtänder.
    huvud.position.set(0, 0.42, 0.02);
    const hall = (x: number, y: number, z: number) => new V(x, y, z).normalize(), oga = (s: number) => hall(s * 0.5, 0.34, 0.8);
    huvud.add(S.sak([
      pa(boll(0.2, (_x, y, z) => (z > -0.12 && y > -0.005 && y < 0.115 ? MASK : PALS), 26), 0, 0.12, 0, [0, 0, 0], [1.06, 0.95, 0.98]),
      pa(krokt([[0, 0, 0], [0, -0.012, 0.1], [0, 0.005, 0.17]], [0.112, 0.082, 0.034], (_x, y) => (y < 0 ? MAGE : PALS), 8, 14), 0, 0.075, 0.13), pa(boll(0.04, '#ff6f8c', 12), 0, 0.092, 0.315, [0, 0, 0], [1.1, 0.9, 0.9]),
      ...[-1, 1].flatMap((s) => {
        const n = oga(s), p = (q: G) => q.translate(0, 0.12, 0);
        return [
          p(lins(0.078, '#ffffff', n, 0.168)), p(lins(0.046, '#2b1c29', n, 0.194, 0.34, s * -0.014, 0)), p(lins(0.017, '#ffffff', n, 0.212, 0.4, 0.013, 0.02)),
          // Kinden och morrhåren.
          pa(boll(0.05, ROSA, 9), s * 0.155, 0.045, 0.1, [0, s * 0.9, 0], [1, 0.75, 0.4]), ...[-0.16, 0.1, 0.36].map((v) => ror([[s * 0.05, 0.075, 0.24], [s * 0.15, 0.075 + v * 0.09, 0.24], [s * 0.24, 0.07 + v * 0.22, 0.2]], 0.0065, '#6d6180', 6, 4)),
        ];
      }),
      ...[-1, 1].map((s) => pa(brada(0.032, 0.055, 0.018, '#ffffff'), s * 0.018, 0.008, 0.235, [0.12, 0, 0])),
      // En lugg som står rakt upp.
      krokt([[0, 0.28, 0.06], [0.01, 0.37, 0.07], [0.05, 0.41, 0.12]], [0.034, 0.026, 0.006], MORK, 7, 7), krokt([[-0.03, 0.29, 0.04], [-0.05, 0.36, 0.03], [-0.03, 0.42, 0.06]], [0.028, 0.02, 0.005], MORK, 7, 7),
    ], tunn));
    this.mun = S.sak(pa(boll(1, '#8c2f45', 12), 0, 0, 0, [0.3, 0, 0], [0.055, 0.05, 0.03]), 0.014);
    this.mun.position.set(0, 0, 0.225);
    huvud.add(this.mun);
    this.oron = [-1, 1].map((s) => {
      const led = S.sak([pa(boll(0.145, PALS, 18), 0, 0.12, 0, [0, 0, 0], [1, 1.02, 0.26]), pa(boll(0.108, ROSA, 16), 0, 0.115, 0.022, [0, 0, 0], [1, 1.02, 0.2])], tunn);
      led.position.set(s * 0.135, 0.22, -0.02);
      huvud.add(led);
      return { led, s };
    });
    // Ögonlocken: halvt nere när den är kaxig.
    this.lock = [-1, 1].map((s) => {
      const n = oga(s), p = new V(0, 0.082, 0).addScaledVector(n, 0.172), l = S.sak(lins(0.084, MASK, n, 0.172, 0.66).translate(-p.x, -p.y, -p.z), 0.012);
      l.position.copy(p).y += 0.12;
      huvud.add(l);
      return l;
    });
    kropp.add(huvud);
    this.grepp.position.set(0, 1.0, 0.05);
    kropp.add(this.grepp);
    g.add(kropp);
  }
  /** `fas` är hur långt den har sprungit, i radianer. */
  rita(q: Mushallning, fas: number, t: number) {
    const { kropp, huvud } = this, s = q.spring, bar = q.bar, skaka = q.skratt * sin(t * 24), vagg = q.yr * sin(t * 7), hopp = 0.05 * s * abs(sin(fas)) + 0.16 * q.radd + 0.05 * q.nojd * abs(sin(t * 7));
    kropp.position.y = 0.14 + hopp;
    // Bär den något springer den på bakbenen, annars med nosen långt framme.
    kropp.rotation.set((0.95 - 0.6 * bar) * s - 0.18 * q.skratt - 0.12 * q.radd, 0.12 * skaka * 0.4, 0.16 * vagg + 0.05 * s * sin(fas), 'YXZ');
    kropp.scale.set(1 + 0.03 * skaka, 1 - 0.05 * skaka + 0.012 * sin(t * 3.4) + 0.1 * q.radd, 1 + 0.03 * skaka);
    huvud.rotation.set(-(0.85 - 0.5 * bar) * s - q.upp - 0.26 * q.skratt + 0.18 * q.yr * cos(t * 7), q.sida + 0.3 * vagg, 0.22 * vagg + 0.1 * q.nojd * sin(t * 7), 'YXZ');
    for (const { led, s: sid } of this.fotter) {
      const v = fas + (sid > 0 ? PI : 0);
      led.position.set(sid * 0.095, s * max(0, sin(v)) * 0.11, 0.02 + s * cos(v) * 0.17);
      led.rotation.set(-s * 0.7 * sin(v), sid * 0.22 * (1 - s), 0);
    }
    for (const { led, s: sid } of this.armar) {
      const vid = fas + (sid > 0 ? 0 : PI);
      // Rakt upp när den bär. Annars tassarna ihop framför magen, om den inte springer eller skrattar.
      led.rotation.set(bar * -2.95 + (1 - bar) * (-0.85 * (1 - s) + s * (-0.6 + 0.9 * cos(vid)) - 1.7 * q.radd + 0.3 * skaka), 0, sid * ((1 - bar) * (-0.35 + 0.75 * q.skratt + 0.8 * q.radd) + 0.12 * bar));
    }
    for (const { led, s: sid } of this.oron) led.rotation.set(-0.14 - 0.5 * s * (1 - bar * 0.5) + 0.05 * sin(t * 2.1 + sid), sid * 0.3, -sid * (0.34 + 0.22 * q.yr + 0.3 * q.radd - 0.1 * q.nojd));
    this.svans.rotation.set(-0.25 * s + 0.1 * sin(t * 2.3), 0.35 * sin(t * (2.4 + 9 * s)), 0.2 * sin(t * 3.1));
    const blink = +(sin(t * 0.9 + 2) > 0.988), ner = klam(max(0.4 - 0.4 * s, blink, 0.62 * q.yr, 0.7 * q.skratt, 0.5 * q.nojd) - 0.7 * q.radd);
    for (const l of this.lock) l.scale.set(1, max(0.001, ner), 1), (l.visible = ner > 0.02);
    const gap = klam(0.75 * q.skratt * (0.7 + 0.3 * sin(t * 24)) + 0.6 * q.radd + 0.35 * q.yr);
    this.mun.scale.set(1, max(0.001, gap), 1);
    this.mun.visible = gap > 0.04;
  }
}
/** Tre små stjärnor eller vad som helst som snurrar runt ett huvud: platsen för nummer `i`. */
export const runtHuvudet = (i: number, n: number, t: number, r: number): V3 => { const a = t * 4.2 + (i / n) * PI * 2; return [sin(a) * r, 0.05 * sin(a * 2 + t), cos(a) * r]; };
