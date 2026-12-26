import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Klot } from '../karaktarer/typ';
import type { Havet } from '../regler/havet';
import type { Bubblor } from './bubblor';
import { boll, cyl, farga, ihop, kantad, pa, ring, ror, sak } from './former';
import { faran } from './havsbotten';
import { Flock, ihav } from './havsfarg';
import { klotfalt, mala, nat, ruta } from './mjuk';
import type { Sandmoln } from './sandmoln';
import { Krokmarken } from './vagvisare';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, { sin, cos } = Math, mjuk = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
const HUD = '#8fd6a0', MORK = '#4f9f79', MAGE = '#f6e6b0';

/** Skalets sköldar: en mitt på toppen, sex runt om och tolv längs kanten. */
const SKOLDAR = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [cos((i / 6) * 2 * P + 0.5) * 0.52, sin((i / 6) * 2 * P + 0.5) * 0.6]), ...Array.from({ length: 12 }, (_, i) => [cos((i / 12) * 2 * P + 0.26) * 0.93, sin((i / 12) * 2 * P + 0.26) * 1.08])];

/** En stor snäll havssköldpadda. Nosen pekar åt +z och mitten av skalet ligger i origo. Skalet är ungefär 2 gånger 2,4 stort. */
export class Skoldpadda {
  readonly g = new THREE.Group();
  readonly inre = new THREE.Group();
  private huvud: THREE.Group;
  private ogon: THREE.Object3D;
  private glada: THREE.Object3D;
  private fenor: { g: THREE.Object3D; s: number; fram: boolean }[] = [];
  private tag = 0;
  constructor() {
    const c = new THREE.Color(), skal = new THREE.SphereGeometry(1, 34, 16, 0, 2 * P, 0, P * 0.56);
    const fargen = (x: number, y: number, z: number) => {
      const d = SKOLDAR.map(([a, b]) => Math.hypot(a - x, b - z / 1.18)).sort((a, b) => a - b), kant = d[1] - d[0];
      if (y < -0.04) return c.set('#f0c77a');
      return c.set(kant < 0.055 ? '#f6d892' : kant < 0.16 ? '#a8573a' : brus(x * 4, y * 4, z * 4) > 0.55 ? '#d98350' : '#c56f45');
    };
    const buk = pa(boll(0.94, MAGE, 18), 0, -0.06, 0, [0, 0, 0], [1, 0.3, 1.18]), list = pa(farga(new THREE.TorusGeometry(0.99, 0.085, 7, 34), '#e8b765'), 0, -0.06, 0, [P / 2, 0, 0], [1, 1.18, 1]);
    const topp = farga(pa(skal, 0, 0, 0, [0, 0, 0], [1, 0.68, 1.18]), (x, y, z) => fargen(x, y, z).clone()), stjart = pa(farga(new THREE.ConeGeometry(0.1, 0.34, 7), HUD), 0, -0.1, -1.28, [-P / 2, 0, 0]);
    this.inre.add(ihav(sak(ihop([kantad(topp), kantad(buk), kantad(list), kantad(stjart)]), 0.022), 0.022));
    const flack = (x: number, y: number, z: number) => (brus(x * 5 + 3, y * 5, z * 5) > 0.63 ? MORK : y < -0.12 ? MAGE : HUD);
    const klot: Klot[] = [[[0, -0.1, -0.1], [0, 0, 0.32], 0.24, 0.24, 0.12], [[0, 0.1, 0.52], [0, 0.03, 0.72], 0.34, 0.27, 0.14], [[0.15, 0.03, 0.72], [0.15, 0.02, 0.76], 0.17, 0.16, 0.1]];
    const falt = klotfalt(klot), kropp = mala(nat((x, y, z) => falt(Math.abs(x), y, z), ruta(klot, true), 0.075), flack), huvud = new THREE.Group();
    const mun = kantad(ror([[-0.19, -0.06, 0.93], [-0.08, -0.115, 1.0], [0.08, -0.115, 1.0], [0.19, -0.06, 0.93]], 0.016, '#2f5a48', 7, 5), 0), nos = [-1, 1].map((s) => kantad(pa(boll(0.018, '#2f5a48', 6), s * 0.05, 0.06, 1.0), 0)), kind = [-1, 1].map((s) => kantad(pa(boll(0.07, '#ff9d8a', 8), s * 0.24, -0.02, 0.86, [0, s * 0.7, 0], [1, 0.7, 0.35]), 0));
    huvud.add(ihav(sak(ihop([kantad(kropp.toNonIndexed()), mun, ...nos, ...kind].map(rena)), 0.022), 0.022));
    this.ogon = ihav(sak(ihop([-1, 1].flatMap((s) => [pa(boll(0.115, '#fffdf4', 12), s * 0.22, 0.2, 0.74, [0, s * 0.45, 0], [0.9, 1.15, 0.7]), pa(boll(0.082, '#17151a', 10), s * 0.236, 0.2, 0.795, [0, s * 0.45, 0], [0.9, 1.15, 0.6]), pa(boll(0.028, '#fff', 6), s * 0.236 + 0.03, 0.24, 0.85)])), 0.012), 0.012);
    this.glada = ihav(sak(ihop([-1, 1].map((s) => ror([[s * 0.13, 0.17, 0.83], [s * 0.21, 0.24, 0.84], [s * 0.31, 0.17, 0.76]], 0.024, '#24443a', 7, 5))), 0), 0);
    huvud.add(this.ogon, this.glada);
    huvud.position.set(0, 0.02, 1.02);
    this.huvud = huvud;
    this.inre.add(huvud);
    // Fenorna: långa paddlar fram och små roder bak.
    const fena = (l: number, b: number) => { const g = new THREE.SphereGeometry(0.5, 14, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = p.getX(i) + 0.5; p.setXYZ(i, q * l, p.getY(i) * 0.16 * (1.25 - q * 0.7), p.getZ(i) * b * (1.1 - q * 0.45) - q * q * l * 0.34); } g.computeVertexNormals(); return farga(g, (x, y, z) => (brus(x * 4 + l, y * 3, z * 4) > 0.58 ? MORK : HUD)); };
    const [fram, bak] = [fena(1.45, 0.62), fena(0.62, 0.42)];
    for (const s of [1, -1]) for (const f of [true, false]) {
      const form = (f ? fram : bak).clone();
      if (s < 0) { const p = form.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i)); for (let i = 0; i < p.count; i += 3) for (const a of [form.attributes.position, form.attributes.color]) for (let k = 0; k < 3; k++) { const v = a.getComponent(i, k); a.setComponent(i, k, a.getComponent(i + 1, k)); a.setComponent(i + 1, k, v); } form.computeVertexNormals(); }
      const g = ihav(sak(form, 0.022), 0.022);
      g.position.set(s * (f ? 0.72 : 0.66), -0.1, f ? 0.72 : -0.88);
      this.fenor.push({ g, s, fram: f });
      this.inre.add(g);
    }
    this.g.add(this.inre);
  }
  /** kraft: 0 = glider, 1 = tar i allt vad den kan. glad: blundar nöjt. tittar är vart huvudet vrids, i radianer. */
  rita(t: number, dt: number, kraft: number, glad: boolean, tittar: [number, number] = [0, 0]) {
    this.tag += dt * (1.7 + kraft * 5.2);
    const a = this.tag, slag = sin(a), blund = glad || (t * 0.23) % 1 < 0.03;
    for (const { g, s, fram } of this.fenor) {
      if (fram) g.rotation.set(sin(a - 0.9) * 0.45, s * (0.25 + cos(a) * 0.22), s * (slag * 0.72 - 0.06));
      else g.rotation.set(sin(a * 0.9 + s) * 0.2, s * (0.75 + sin(a * 0.9 + s) * 0.25), s * -0.12);
    }
    this.inre.position.y = -slag * 0.07;
    this.inre.rotation.x = cos(a) * 0.045;
    this.huvud.rotation.set(tittar[0] + sin(a * 0.5) * 0.05, tittar[1], 0);
    this.ogon.visible = !blund;
    this.glada.visible = blund;
  }
}
const rena = (g: G): G => { for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'kontur'].includes(n)) g.deleteAttribute(n); return g.index ? g : g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); };

/** Ankaret av järn med ringen upptill. Spetsarna sitter nere i sanden, och origo är vid markytan. */
function ankarform() {
  const jarn = (x: number, y: number, z: number) => { const v = brus(x * 3 + 2, y * 3, z * 3); return v > 0.62 ? '#c26a3d' : v < 0.35 ? '#46536e' : '#64728f'; };
  const tand = (s: number) => [pa(farga(new THREE.ConeGeometry(0.3, 0.62, 4), jarn), s * 1.13, 0.2, 0, [0, P / 4, s * -0.34], [1, 1, 0.5])];
  return ihop([
    pa(farga(new THREE.CylinderGeometry(0.115, 0.16, 2.75, 10, 5), jarn), 0, 0.82, 0), ror([[-1.05, 0.02, 0], [-0.75, -0.42, 0], [0, -0.62, 0], [0.75, -0.42, 0], [1.05, 0.02, 0]], 0.15, jarn, 14, 8), ...tand(1), ...tand(-1),
    pa(farga(new THREE.CapsuleGeometry(0.085, 1.5, 4, 8), jarn), 0, 1.92, 0, [0, 0, P / 2]), ...[-1, 1].map((s) => pa(boll(0.15, '#c26a3d', 9), s * 0.82, 1.92, 0)),
    pa(ring(0.26, 0.06, '#64728f', 2 * P, [6, 18]), 0, 2.42, 0), ...[[0.12, 0.7, 0.08], [-0.1, 1.3, 0.1], [0.08, 1.62, 0.1], [-0.13, 0.4, 0.07]].map(([x, y, z]) => pa(boll(0.055, '#f3ead8', 6), x, y, z)),
  ]);
}

/** Ankaret, kedjan och sköldpaddan som är bunden till det. När ankaret lossnar stiger hon över reven och simmar hem åt det håll som hundarna ska, med ankaret dinglande under sig. */
export function ankaret(vy: Varldsvy, hav: Havet, bubblor: Bubblor, moln: Sandmoln) {
  const q = hav.revet.ankare;
  if (!q) return;
  const { p } = q, S = 2.55, ank = vy.lagg(ihav(sak(ankarform(), 0.045), 0.045), p.x, 0, q.z), padda = new Skoldpadda(), marken = new Krokmarken(vy, q.krok, 'fram');
  padda.g.scale.setScalar(S);
  vy.lagg(padda.g, p.padda.x, 3.2, p.padda.z);
  const L = 18, lank = new Flock(pa(ring(0.11, 0.042, '#8593b0', 2 * P, [5, 12]), 0, 0, 0, [0, 0, 0], [1, 1.55, 1]), L, 0.03);
  vy.lagg(lank.g, 0, 0, 0);
  vy.bitar[vy.bitar.length - 1].z = p.z - 5;
  const l = p.z - p.till, fara = faran(p.x, p.z, l);
  vy.lagg(fara.m, 0, 0, 0);
  vy.bitar[vy.bitar.length - 1].z = p.z - 2;
  const plats = new THREE.Vector3(p.padda.x, 3.2, p.padda.z), forr = plats.clone(), hanger = new THREE.Vector3(), hfart = new THREE.Vector3(), o = new THREE.Object3D(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  const vag = new THREE.CatmullRomCurve3([[0, 3.2, 0], [0.1, 5.6, -0.1], [1.1, 8.6, -1.4], [4.6, 11.6, -5.4], [10.5, 14.2, -12.5], [18, 16.4, -21]].map(([x, y, z]) => new THREE.Vector3(p.padda.x + x, y, p.padda.z + z)));
  // Var hon var och hur ankaret lutade när det lossnade. Därifrån glider hon över i sin väg upp.
  const avvek = new THREE.Vector3();
  let lutade = 0, borta = q.los, kurs = 0, lut = -0.62, puff = 0, seger = q.los ? 9 : 0;
  vy.uppdatera.push((t, dt) => {
    marken.rita(t, dt, !q.los);
    // `bitar` har redan sagt om de är nära nog för att synas.
    const syns = !borta && (ank.visible || padda.g.visible), fart = q.los ? 0 : q.fart;
    ank.visible = padda.g.visible = lank.g.visible = syns;
    fara.rita(l * q.dragen);
    if (!syns) return;
    if (!q.los) {
      const spann = q.drar === 2 ? 1 : q.drar * 0.4;
      // Ankaret lutar och skakar när det dras genom sanden.
      ank.position.set(p.x + sin(t * 43) * 0.02 * spann, sin(t * 37) * 0.015 * spann, q.z);
      ank.rotation.set(-0.12 - spann * 0.2 - q.dragen * 0.12, 0, sin(t * 3.1) * 0.015);
      if (fart > 0.2 && (puff -= dt) < 0) (puff = 0.07), moln.puff(new THREE.Vector3(p.x + (Math.random() - 0.5) * 1.6, 0.15, q.z + 0.2), [(Math.random() - 0.5) * 2, 0.8, 0.8], 0.5 + Math.random() * 0.4, 1.5);
      // Hon stretar uppåt mot ljuset och orkar nästan.
      const st = Math.max(0, sin(t * 1.9)) ** 2;
      plats.set(p.padda.x + sin(t * 1.3) * 0.12, 3.15 + st * 0.35 + spann * 0.25, p.padda.z + 0.15);
      padda.g.position.copy(plats);
      padda.g.rotation.set(lut, kurs, sin(t * 1.1) * 0.05);
      padda.rita(t, dt, 0.75 + spann * 0.25, false, [0.3 + st * 0.12, sin(t * 0.9) * 0.18]);
    } else {
      const f = Math.min(1, q.tid / 4.4);
      if (!seger) (seger = 1), bubblor.moln(p.x, 0.6, q.z, 16, 0.2, 2), hanger.copy(ank.position), avvek.copy(forr).sub(vag.getPoint(0, plats)), (lutade = ank.rotation.x);
      const kvar = 1 - mjuk(q.tid / 0.8);
      vag.getPoint(f * f * (1.5 - 0.5 * f), plats).addScaledVector(avvek, kvar);
      d.copy(plats).sub(forr);
      if (d.length() > 0.4 * dt && q.tid > 0.15) {
        const mal = Math.atan2(d.x, d.z), h = Math.atan2(d.y, Math.hypot(d.x, d.z));
        kurs += Math.max(-2.6 * dt, Math.min(2.6 * dt, Math.atan2(sin(mal - kurs), cos(mal - kurs)) * Math.min(1, dt * 4)));
        lut += (-h * 0.8 - lut) * Math.min(1, dt * 4);
      }
      padda.g.position.copy(plats);
      padda.g.rotation.set(lut, kurs, sin(q.tid * 3) * 0.12);
      padda.rita(t, dt, 0.55, q.tid > 0.5, [0, 0]);
      // Ankaret hänger under henne och pendlar.
      const mal = d.copy(plats).add(a.set(0, -5.4, 0)), h = Math.min(dt, 0.05);
      hfart.addScaledVector(mal.sub(hanger), 26 * h).multiplyScalar(Math.exp(-3.2 * h));
      hanger.addScaledVector(hfart, h);
      ank.position.copy(hanger);
      ank.rotation.set((plats.z - hanger.z) * 0.1 * (1 - kvar) + lutade * kvar, 0, -(plats.x - hanger.x) * 0.12);
      if (Math.random() < 0.5) bubblor.ny(plats.x, plats.y - 0.6, plats.z, 0.06 + Math.random() * 0.1, 1);
      borta = f >= 1;
    }
    forr.copy(plats);
    // Kedjan från ringen till selen under skalet.
    a.set(0, 2.62, 0).applyEuler(ank.rotation).add(ank.position);
    b.set(0, -0.36, 0.62).multiplyScalar(S).applyEuler(padda.g.rotation).add(padda.g.position);
    const hang = q.los ? 0.1 : 0.55 - 0.5 * Math.max(0, sin(t * 1.9)) ** 2;
    for (let i = 0; i < L; i++) {
      const u = (i + 0.5) / L, y = -4 * hang * u * (1 - u);
      o.position.lerpVectors(a, b, u).y += y;
      d.subVectors(b, a).normalize();
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      o.rotateY((i % 2) * (P / 2) + 0.4);
      o.scale.set(1, Math.max(1, a.distanceTo(b) / (L * 0.29)), 1);
      o.updateMatrix();
      lank.m.setMatrixAt(i, o.matrix);
    }
    lank.klar();
  });
  // Selen runt magen, där kedjan sitter.
  padda.inre.add(ihav(sak(ihop([pa(farga(new THREE.TorusGeometry(1.02, 0.045, 6, 30), '#f2543f'), 0, 0.02, 0.42, [0, 0, 0], [1, 0.62, 1]), pa(cyl(0.09, 0.09, 0.1, '#ffc933', 10), 0, -0.36, 0.62)]), 0.018), 0.018));
}
