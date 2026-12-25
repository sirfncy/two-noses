import * as THREE from 'three';
import type { Dunge, Hajen } from '../regler/hajen';
import { boll, farga, hud, ihop, malat, pa, ring, sak, slump, vajande } from './former';
import { havsfarg, havskontur, ihav, samman } from './havsfarg';
import { tassmarke, VEMFARG } from './ringar';
import { Knippe } from './slangvy';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const { sin, cos, PI, max, min, abs } = Math, V3 = THREE.Vector3;
const klam = (v: number, a = 0, b = 1) => max(a, min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };

const GRONT = [['#176a5c', '#2fa579', '#b5ec86'], ['#1d7353', '#45b36a', '#d3f08a'], ['#155a66', '#2b9a94', '#9be8b4']].map((r) => r.map((f) => new THREE.Color(f)));
/** Ett brett band av tång: smalt vid foten, krusigt längs kanterna och runt i toppen, med en ljus nerv i mitten. */
function band(h: number, b: number, n: number): G {
  const [mork, bas, ljus] = GRONT[n % 3], N = 10, v0 = n * 1.7, farger: number[] = [], c = new THREE.Color();
  const rader = Array.from({ length: N + 1 }, (_, i): P3[] => {
    const f = i / N, B = b * max(0.08, sin(PI * min(1, 0.1 + f * 0.9)) ** 0.55), vrid = v0 + f * 1.2, x = 0.1 * h * sin(f * 2.6 + v0) * f, z = 0.08 * h * cos(f * 2.2 + v0 * 1.3) * f;
    return ([[1, 0], [0.4, 1], [-0.4, 1], [-1, 0], [-0.4, -1], [0.4, -1]] as const).map(([u, w]): P3 => {
      const U = u * B, W = w * 0.03 + (abs(u) === 1 ? 0.3 * b * sin(f * 12 + (u > 0 ? 0 : 2) + n) : 0);
      c.copy(mork).lerp(bas, mjuk(f / 0.4)).lerp(ljus, min(1, mjuk((f - 0.5) / 0.5) * 0.7 + (abs(u) < 0.5 ? 0.12 + 0.22 * f : 0)));
      farger.push(c.r, c.g, c.b);
      return [x + U * cos(vrid) - W * sin(vrid), h * f, z + U * sin(vrid) + W * cos(vrid)];
    });
  });
  return vajande(hud(rader, true, false).setAttribute('color', new THREE.Float32BufferAttribute(farger, 3)), h, 0.05);
}
const planta = (h: number, n: number): G[] => Array.from({ length: h > 1.5 ? 4 : 3 }, (_, k) => { const a = slump(n, k) * 6.3, r = 0.08 + 0.16 * slump(n, k + 5); return band(h * (k ? 0.66 + 0.26 * slump(n, k + 9) : 1), 0.17 + 0.07 * slump(n, k + 3), n * 5 + k).rotateY(a).translate(cos(a) * r, -0.06, sin(a) * r); });

/** Var tången växer på varje sida av dungen: vinkeln från norr i grader, avståndet från mitten och höjden. Mot kameran är den låg, så att hundarna syns, och i mitten av norrsidan är det en glipa att simma ut genom. */
const BAGE: readonly [vinkel: number, r: number, h: number][] = [[26, 2.15, 3.3], [44, 2.45, 2.9], [63, 2.2, 3.5], [84, 2.5, 3], [104, 2.25, 2.4], [124, 2.4, 1.3], [143, 2.2, 0.95], [157, 2.35, 0.75]];
const vid = (s: number, k: number, ut = 0): [number, number] => { const [v, r] = BAGE[k], a = (v * PI) / 180; return [s * sin(a) * (r + ut), -cos(a) * (r + ut)]; };
/** Ena halvan av en dunge, med rundade småstenar runt fötterna. */
const halva = (s: number, n: number) => samman(BAGE.flatMap(([, , h], k) => {
  const [x, z] = vid(s, k), nr = n * 20 + k + (s > 0 ? 9 : 0);
  return [...planta(h, nr).map((g) => g.translate(x, 0, z)), pa(farga(new THREE.SphereGeometry(0.19, 9, 6), ['#6b6fae', '#7a68a4', '#5f74a6'][nr % 3]), x + 0.2 * s, 0, z + 0.14, [0, nr, 0], [1.15, 0.62, 0.9])];
}));

/** Så många ringar har varje rep, och så högt upp det går genom tången när det är spänt. */
const RINGAR = 20, HOGT = 1.15;

interface En { d: Dunge; n: number; g: THREE.Group; sidor: THREE.Group[]; boj: THREE.Object3D; ring: ReturnType<Varldsvy['ring']>; tass: THREE.Mesh; knapp: Handlingsknapp; lut: number; f: number; ras: [number, number]; forr: number[]; knut: THREE.Vector3; tassyn: number }

/**
 * Dungarna i ravinen. Från flötet går ett rep genom tången på båda sidor. När den stora drar i det böjer sig sidorna ihop som en gardin, och ingen ser in.
 * Släpper den går gardinen upp igen, och då är vägen ut fri.
 */
export class Dungarna {
  private alla: En[];
  private rep: Knippe;
  constructor(private vy: Varldsvy, private haj: Hajen) {
    const { dungar } = haj.p, LJUST = new THREE.Color('#ffe9a8'), MORKT = new THREE.Color('#c48a35');
    this.rep = new Knippe(dungar.flatMap(() => [RINGAR, RINGAR]), 6, (_, i) => (i % 2 ? LJUST : MORKT), havsfarg, havskontur(0.024));
    vy.lagg(this.rep.g, 0, 0, 0);
    Object.assign(vy.bitar[vy.bitar.length - 1], { z: dungar[1].z, d: 26 });
    this.alla = dungar.map((d, n): En => {
      const g = vy.lagg(new THREE.Group(), d.x, 0, d.z), sidor = [-1, 1].map((s) => { const q = new THREE.Group(); q.matrixAutoUpdate = false; q.add(ihav(sak(halva(s, n), 0.04), 0.04)); g.add(q); return q; });
      // Flötet i Kådas färg, med ett vitt band och en ögla som repet är knutet i.
      const boj = ihav(sak(ihop([boll(0.21, (_x, y) => (abs(y) < 0.055 ? '#fff6e0' : VEMFARG.klibb), 18), pa(ring(0.075, 0.028, '#c48a35'), 0, -0.24, 0)]), 0.032), 0.032);
      vy.rot.add(boj);
      const knut = new V3(d.hall[0], 0.8, d.hall[1]), tass = new THREE.Mesh(tassmarke('skall', 1.3), malat), knapp = new Handlingsknapp('klibb', 0.62);
      tass.receiveShadow = true;
      vy.lagg(tass, d.kura[0], 0.05, d.kura[1]);
      vy.rot.add(knapp.g);
      vy.grepp.set(`tang${n}`, () => ({ p: knut.toArray(), r: 0.17, ut: 0.4 }));
      return { d, n, g, sidor, boj, ring: vy.ring(0.7, 'klibb', 'hall', d.hall[0], 0.05, d.hall[1]), tass, knapp, lut: 0, f: 0, ras: [0, 0], forr: vy.v.hundar.map(() => 9), knut, tassyn: 0 };
    });
    for (const q of this.alla) this.repet(q);
  }
  /** Repen från flötet: slaka ligger de på botten i glipan, och spända går de rakt till tången. */
  private repet({ d, n, lut, knut }: En) {
    const slak = 1 - klam(lut);
    [-1, 1].forEach((s, k) => {
      const dit = (i: number, y: number): THREE.Vector3 => { const [x, z] = vid(s, i, 0.17); return new V3(d.x + x - s * 0.56 * lut * y, y, d.z + z + 0.16 * lut * y); };
      const fram = dit(0, HOGT - 0.75 * slak), start = knut.clone().add(new V3(0, -0.25, 0)), vag = [start];
      for (const u of [0.2, 0.4, 0.6, 0.8]) { const p = start.clone().lerp(fram, u); p.y = max(0.06, p.y - 0.95 * slak * 4 * u * (1 - u)); vag.push(p); }
      vag.push(fram, dit(1, HOGT), dit(2, HOGT + 0.1), dit(3, HOGT), dit(4, HOGT - 0.1));
      const kurva = new THREE.CatmullRomCurve3(vag, false, 'centripetal');
      this.rep.satt(n * 2 + k, Array.from({ length: RINGAR }, (_, i) => kurva.getPoint(i / (RINGAR - 1))), (i) => (i === RINGAR - 1 ? 0.01 : 0.042 + 0.008 * (i % 2)));
    });
  }
  rita(t: number, dt: number) {
    const { haj, vy } = this, { v } = vy, S = v.med('klibb'), L = v.med('skall'), stora = v.hundar[S], lilla = v.hundar[L], h = min(dt, 0.04), smyger = haj.fas === 'smyger' && !vy.film;
    for (const q of this.alla) {
      const { d, n } = q, langt = min(abs(stora.z - d.z), abs(lilla.z - d.z));
      q.boj.visible = langt < 42;
      const haller = stora.fast === `tang${n}`, S_ = Math.hypot(stora.x - d.hall[0], stora.z - d.hall[1]), L_ = Math.hypot(lilla.x - d.kura[0], lilla.z - d.kura[1]);
      const kommer = Math.hypot(haj.x - d.x, haj.z - d.z) < 17 && haj.lockad < 0;
      q.ring.rita(t, dt, { visa: smyger && S_ < 9 && !haj.forbi(n), nara: S_ < 2.4, haller });
      q.knapp.g.position.set(q.knut.x, 2.25, q.knut.z);
      q.knapp.rita(t, dt, smyger && !haller && S_ < 4.5 && kommer && !haj.forbi(n), S_ < 2.4);
      q.tassyn += ((smyger && L_ < 8 && L_ > 0.9 && !haj.forbi(n) ? 1 : 0) - q.tassyn) * min(1, dt * 8);
      q.tass.scale.setScalar(max(0.001, q.tassyn) * (1 + 0.07 * max(0, sin(t * 3.6))));
      if (langt > 42) continue;
      // Gardinen far ihop med en liten studs, och rasslar när någon simmar genom den.
      q.f += ((haj.tat[n] - q.lut) * 130 - q.f * 12) * h;
      q.lut += q.f * h;
      v.hundar.forEach((o, i) => {
        const r = Math.hypot(o.x - d.x, o.z - d.z), igenom = (r - 2.3) * (q.forr[i] - 2.3) < 0;
        if (igenom && o.y < 3) q.ras[o.x > d.x ? 1 : 0] = 1;
        q.forr[i] = r;
      });
      q.sidor.forEach((g, k) => {
        const s = k ? 1 : -1, ras = (q.ras[k] = max(0, q.ras[k] - dt * 1.3)), gung = 0.07 * ras * sin(t * 13 + k) + (haller ? 0.012 * sin(t * 7 + k * 2) : 0);
        g.matrix.set(1, -s * 0.56 * q.lut + gung, 0, 0, 0, 1, 0, 0, 0, 0.16 * q.lut + gung * 0.5, 1, 0, 0, 0, 0, 1);
        g.matrixWorldNeedsUpdate = true;
      });
      const drag = klam(q.lut), dx = stora.x - d.hall[0], dz = stora.z - d.hall[1], l = Math.hypot(dx, dz) || 1;
      q.knut.set(d.hall[0] + (haller ? (dx / l) * 0.3 * drag : 0) + 0.04 * sin(t * 1.1 + n), 0.8 + 0.05 * sin(t * 1.7 + n * 2) + 0.12 * drag, d.hall[1] + (haller ? (dz / l) * 0.3 * drag : 0));
      q.boj.position.copy(q.knut);
      q.boj.rotation.set(0.12 * sin(t * 1.3 + n), n, 0.14 * sin(t * 1.6 + n));
      this.repet(q);
    }
  }
}
