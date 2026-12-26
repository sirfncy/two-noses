import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Fjallet } from '../regler/fjallet';
import { banhojd, BOJ } from '../regler/slade';
import type { Handelse } from '../regler/varld';
import { isfargen, SNO } from './fjallfarg';
import { type Klumpar, Narflock } from './fjallflock';
import type { Fjallhundar } from './fjallhund';
import { istapp } from './fjallvaxt';
import { farga, ihop, slump } from './former';
import { isen, isform, kedja } from './repvy';
import { avsno } from './snovy';
import type { Varldsvy } from './varldsvy';

/** Så långt efter släden rasar valvet, och hur mycket senare de yttersta bitarna faller. */
const RAS = { efter: 4.5, bit: 0.13 };
/**
 * Valvet av is över rännan. Istapparna hänger som en ridå över vägen, tills ett skall får dem att falla en efter en från mitten och ut.
 * När släden är igenom drar lavinen omkull valvet, så att det är borta innan kameran kommer dit.
 */
export class Isport {
  private tappar: { x: number; z: number; topp: number; l: number; r: number; fot: number; klar: boolean }[];
  private flock: Narflock;
  private mitt = 0;
  private hel: THREE.Object3D;
  private bitar: { g: THREE.Object3D; x: number; y: number; z: number; klar: boolean }[];
  private ras = 0;
  private z: number;
  private y: number;

  constructor(private vy: Varldsvy, yta: (x: number, z: number) => number, private klumpar: Klumpar, private hundarna: Fjallhundar) {
    const { d } = (vy.v.egna as Fjallet).slade, z = (this.z = d.ridan), y = (this.y = banhojd(d, z)), under = (x: number) => 4.9 - 0.026 * x * x - 0.0009 * x ** 4;
    // Benen lutar framåt och står på marken framför slänten, med foten en bit ner i snön. Valvet är byggt av fem stycken, som ett riktigt valv av is.
    type Punkt = [number, number, number, number];
    const ben = (s: number): Punkt[] => [[s * 6.2, 4.8, 0.05, 0.84], [s * 7.35, 3.95, 1.2, 0.98], [s * 7.75, 2.5, 2.9, 1.1], [s * 7.9, 0.9, 4.2, 1.35]], alla: Punkt[] = [...ben(-1).reverse(), [-3.2, 5.45, 0.1, 0.62], [0, 5.62, -0.1, 0.66], [3, 5.5, 0.1, 0.6], ...ben(1)];
    const former = [0, 2, 4, 6, 8].map((k) => {
      const p = alla.slice(k, k + 3), mitt = p[1];
      return { mitt, g: isform(kedja(p.map(([a, b, c, r]): Punkt => [a - mitt[0], b - mitt[1], c - mitt[2], r])), [0, 1].map((s) => [0, 1, 2].map((n) => { const v = p.map((q) => q[n] - mitt[n] + (s ? 1 : -1) * (q[3] + 0.5)); return s ? Math.max(...v) : Math.min(...v); })) as [[number, number, number], [number, number, number]], 0.24) };
    });
    this.bitar = former.map(({ mitt, g }) => { const m = isen(g, 0.055); m.visible = false; vy.rot.add(m); return { g: m, x: mitt[0], y: y + mitt[1], z: z + mitt[2], klar: false }; });
    this.hel = isen(ihop(former.map(({ mitt, g }) => g.clone().translate(mitt[0], mitt[1], mitt[2]))), 0.055);
    vy.lagg(this.hel, 0, y, z);
    // Snön har drivit upp runt fötterna, annars ser de runda ändarna ut att sväva framför slänten. Drivorna ligger kvar när valvet har rasat.
    const drivor = [-1, 1].map((s) => {
      const g = new THREE.PlaneGeometry(2, 2, 18, 14), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i), w = -p.getY(i), a = u * Math.sqrt(1 - (w * w) / 2), b = w * Math.sqrt(1 - (u * u) / 2), r = Math.min(1, a * a + b * b), x = s * 7.25 + a * (a * s > 0 ? 0.95 : 1.9), dz = 4.5 + b * 1.6;
        p.setXYZ(i, x, yta(x, z + dz) - y + 0.95 * (1 - r) ** 0.75 * (0.8 + brus(x * 0.9, 4, dz * 0.9) * 0.4) - 0.16, dz);
      }
      g.deleteAttribute('uv').computeVertexNormals();
      return farga(g, () => SNO.ljus);
    });
    vy.lagg(avsno(ihop(drivor)), 0, y, z);
    this.tappar = Array.from({ length: 15 }, (_, n) => {
      const x = (n - 7) * 0.76 + (slump(n, 1) - 0.5) * 0.24, golv = BOJ * x * x, topp = under(x) + 0.35, spets = golv + 1.05 + slump(n, 2) * 0.75;
      return { x, z: z + (n % 2 ? 0.3 : -0.25) + (slump(n, 3) - 0.5) * 0.2, topp: y + topp, l: Math.max(0.7, topp - spets), r: 0.8 + slump(n, 4) * 0.5, fot: y + golv, klar: false };
    });
    this.flock = new Narflock(vy, [{ g: istapp(1, 0.26, 5), kant: 0.036, material: isfargen }], this.tappar.length);
  }
  handelse(h: Handelse) {
    if (h.typ !== 'fjall:ridan') return;
    this.mitt = h.x;
    // Körde de rakt in i ridån fastnar en istapp i pannan på var och en.
    if (h.nr) this.hundarna.tappen(0), this.hundarna.tappen(1);
  }
  private spricker(q: Isport['tappar'][number], nr: number, krock: boolean) {
    q.klar = true;
    const { rok } = this.hundarna, bitar = Math.ceil(q.l * 1.8) + 1;
    for (let k = 0; k < bitar; k++) {
      const y = q.fot + 0.15 + (q.l * k) / bitar, a = slump(nr, k + 5) * 6.3, r = 0.5 + slump(nr, k + 9) * (krock ? 2.6 : 1.5), z = q.z + Math.sin(a) * r - (krock ? 3 + slump(k, nr) * 3 : 0.6), x = q.x + Math.cos(a) * r;
      this.klumpar.kasta([q.x, y, q.z], [x, q.fot + BOJ * (x * x - q.x * q.x), z], 0.35 + slump(nr, k + 13) * 0.9, 0.4 + slump(nr, k + 17) * 0.3, 0.07 + slump(nr, k + 21) * 0.12, 0, true);
    }
    rok.puff([q.x, q.fot + 0.3, q.z], [(slump(nr, 31) - 0.5) * 2, 1 + slump(nr, 32), krock ? -3 : 0.4], 0.3, 0.6, 0.7, 2);
    this.vy.puff(q.x, q.fot + 0.5, q.z, nr % 2 ? '#dff5ff' : '#a9def5', 4, 2.6);
  }
  /** Bitarna faller från mitten och utåt, tippar åt sitt håll och slås sönder mot marken. */
  private valvet(t: number) {
    const S = (this.vy.v.egna as Fjallet).slade;
    if (S.z > this.z + 1) this.ras = 0;
    else if (!this.ras && S.z < this.z - RAS.efter && S.z > this.z - 60) (this.ras = t), this.bitar.forEach((q) => (q.klar = false));
    this.hel.visible = !this.ras && this.z > Narflock.bak - 6 && this.z < Narflock.fram + 10;
    this.bitar.forEach((q, n) => {
      const s = this.ras ? t - this.ras - Math.abs(n - 2) * RAS.bit : -1, sida = Math.sign(q.x) || (n % 2 ? 1 : -1), golv = this.y + BOJ * Math.min(q.x * q.x, 55), y = q.y - (s > 0 ? 12 * s * s : 0);
      q.g.visible = this.ras > 0 && !q.klar;
      if (!q.g.visible) return;
      const dar = s > 0 ? 0 : Math.sin(t * 60 + n) * 0.05;
      q.g.position.set(q.x + dar + (s > 0 ? sida * s * 0.9 : 0), y, q.z);
      q.g.rotation.set(s > 0 ? s * 0.7 : 0, 0, s > 0 ? -sida * s * 0.9 : dar * 0.2);
      if (y > golv + 0.2) return;
      q.klar = true;
      q.g.visible = false;
      const { rok } = this.hundarna;
      for (let k = 0; k < 9; k++) {
        const a = slump(n, k + 3) * 6.3, r = 1 + slump(n, k + 7) * 2.4;
        this.klumpar.kasta([q.x + Math.cos(a) * 0.7, golv + 0.6 + slump(n, k) * 0.8, q.z + Math.sin(a) * 0.7], [q.x + Math.cos(a) * r, golv, q.z + Math.sin(a) * r], 0.6 + slump(n, k + 11) * 1.2, 0.45 + slump(n, k + 15) * 0.35, 0.22 + slump(n, k + 19) * 0.26, 0, true, undefined, true);
        rok.puff([q.x + Math.cos(a) * 0.8, golv + 0.3, q.z + Math.sin(a) * 0.8], [Math.cos(a) * 2.4, 1.2 + slump(n, k + 23), Math.sin(a) * 2.4], 0.6, 1.1, 0.8, 2.2);
      }
    });
  }
  rita(t: number) {
    const S = (this.vy.v.egna as Fjallet).slade, o = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler();
    this.valvet(t);
    this.flock.borja();
    this.tappar.forEach((q, n) => {
      if (!S.ridan) q.klar = false;
      if (q.klar) return;
      const bort = Math.abs(q.x - this.mitt), krock = S.korde && bort < 1.7, s = S.ridan ? S.ridan - (krock ? 0 : 0.05 + bort * 0.07) : -1, fall = s > 0 ? 13 * s * s : 0;
      if (S.ridan && (krock || fall > q.topp - q.l - q.fot)) return this.spricker(q, n, krock);
      // Skallet får dem att darra innan de släpper.
      const darr = S.ridan ? Math.sin(t * 70 + n * 2) * 0.05 : Math.sin(t * 1.3 + n) * 0.008;
      this.flock.lagg(q.z, o.compose(new THREE.Vector3(q.x, q.topp - fall, q.z), Q.setFromEuler(e.set(0, n * 1.7, darr)), new THREE.Vector3(q.r, q.l, q.r)));
    });
    this.flock.klar();
  }
}
