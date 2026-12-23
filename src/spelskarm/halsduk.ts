import * as THREE from 'three';
import { HUNDAR } from '../karaktarer';
import type { Fjallet } from '../regler/fjallet';
import type { Handelse } from '../regler/varld';
import type { Klumpar } from './fjallflock';
import type { Fjallhundar } from './fjallhund';
import { KONTUR, NORR, snofarg } from './fjallfarg';
import { driva } from './fjallvaxt';
import { boll, farga, ihop, kontur, konturform, malat, pa, ror, sak, slump, tiden } from './former';
import type { Hund } from './hund';
import type { P3 } from './mjuk';
import { HORN, VAGEN } from './norrskensvy';
import { Uppstig } from './pilar';
import { studs } from './snovy';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, V3 = THREE.Vector3, UPP = new V3(0, 1, 0);
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); }, mot = (a: number, b: number, f: number) => a + (b - a) * f;
/** Husses randiga ull. */
const BLA = new THREE.Color('#2a62a8'), VIT = new THREE.Color('#fffaf0');
/** Halva halsduken är så här lång, i meter, och har så här många ränder. */
const HALV = 1.25, RANDER = 5;

/** Ett platt stickat band som läggs om i varje bild. Ränderna har skarpa kanter, för varje kant har två rader på samma plats. */
export class Tyg {
  readonly g = new THREE.Group();
  readonly s: number[] = [];
  private geo = new THREE.BufferGeometry();
  private readonly m = 14;
  constructor(rander: number, forst: number, per = 6) {
    const { m, s } = this, farg: THREE.Color[] = [], I: number[] = [], C: number[] = [];
    for (let r = 0; r < rander; r++) for (let k = 0; k <= per; k++) s.push((r + k / per) / rander), farg.push((r + forst) % 2 ? VIT : BLA);
    // Ribborna i stickningen går på längden.
    s.forEach((_, i) => { for (let j = 0; j < m; j++) { const c = farg[i].clone().multiplyScalar(j % 2 ? 0.86 : 1.03); C.push(c.r, c.g, c.b); if (i) { const a = (i - 1) * m + j, b = (i - 1) * m + ((j + 1) % m); I.push(a, b, a + m, a + m, b, b + m); } } });
    const n = s.length * m * 3, nr = new THREE.BufferAttribute(new Float32Array(n), 3);
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n), 3)).setAttribute('normal', nr).setAttribute('kontur', nr).setAttribute('color', new THREE.Float32BufferAttribute(C, 3)).setIndex(I);
    const kropp = new THREE.Mesh(this.geo, malat), linje = new THREE.Mesh(this.geo, kontur(0.03));
    kropp.castShadow = true;
    kropp.frustumCulled = linje.frustumCulled = false;
    this.g.add(kropp, linje);
  }
  /** `punkt` svarar för varje plats längs bandet: mitten, åt vilket håll bredden går och hur bred halva är. */
  satt(punkt: (s: number, c: THREE.Vector3, tvars: THREE.Vector3) => number, tjock = 0.055) {
    const { m, s } = this, p = this.geo.attributes.position, nr = this.geo.attributes.normal, c = new V3(), w = new V3(), fram = new V3(), n = new V3(), q = new V3(), a = new V3(), b = new V3(), tom = new V3();
    s.forEach((u, i) => {
      punkt(Math.max(0, u - 0.02), a, tom);
      punkt(Math.min(1, u + 0.02), b, tom);
      const halv = punkt(u, c, w);
      fram.subVectors(b, a).normalize();
      w.addScaledVector(fram, -w.dot(fram)).normalize();
      n.crossVectors(fram, w);
      for (let j = 0; j < m; j++) {
        const v = (j / m) * 2 * P, x = Math.cos(v), y = Math.sin(v), k = i * m + j;
        q.copy(c).addScaledVector(w, x * halv).addScaledVector(n, y * tjock * (1 + 0.25 * (j % 2)));
        p.setXYZ(k, q.x, q.y, q.z);
        q.set(0, 0, 0).addScaledVector(w, x / halv).addScaledVector(n, y / tjock).normalize();
        nr.setXYZ(k, q.x, q.y, q.z);
      }
    });
    p.needsUpdate = nr.needsUpdate = true;
  }
}
/** Tofsarna i änden. De hänger neråt från sitt fäste. */
export function tofsar(): G {
  return ihop(Array.from({ length: 6 }, (_, i) => {
    const x = (i - 2.5) * 0.062, l = 0.2 + slump(i, 3) * 0.05;
    return ror([[x, 0.03, 0], [x * 1.12, -l * 0.5, (slump(i, 5) - 0.5) * 0.05], [x * 1.3, -l, (slump(i, 6) - 0.5) * 0.09]], 0.026, i % 2 ? '#fffaf0' : '#2a62a8', 5, 6);
  }));
}
/** Halsduken runt halsen, två varv. Formen följer kroppens yta, precis som halsbandet. Ritas den bara till en del ser det ut som att den lindas på. */
export function krage(hund: Pick<Hund, 'f'>, nr: 0 | 1) {
  const kropp = hund.f.kropp.children[0] as THREE.Mesh, { y, z, lutning } = HUNDAR[nr].figur.halsband, p = kropp.geometry.attributes.position, N = 36, axel = new V3(0, Math.cos(lutning), Math.sin(lutning)), fram = new V3(0, -axel.z, axel.y), ut = new Float32Array(N), q = new V3();
  for (let i = 0; i < p.count; i++) {
    q.set(p.getX(i), p.getY(i) - y, p.getZ(i) - z);
    if (Math.abs(q.dot(axel)) > 0.07 || q.length() > 0.75) continue;
    const k = ((Math.round((Math.atan2(q.x, q.dot(fram)) / (2 * P)) * N) % N) + N) % N;
    ut[k] = Math.max(ut[k], Math.hypot(q.x, q.dot(fram)));
  }
  for (let v = 0; v < 3; v++) for (let k = 0; k < N; k++) if (!ut[k]) ut[k] = Math.max(ut[(k + 1) % N], ut[(k + N - 1) % N]);
  const radie = (a: number) => { const k = (((a / (2 * P)) * N) % N + N) % N, i = Math.floor(k); let s = 0; for (let d = -2; d <= 2; d++) s += mot(ut[(i + d + N) % N], ut[(i + d + 1 + N) % N], k - i); return s / 5; };
  const varv = 2, per = 13, M = 12, L: number[] = [], Nr: number[] = [], C: number[] = [], I: number[] = [], rader: [number, number][] = [];
  for (let r = 0; r < varv * per; r++) for (let k = 0; k <= 3; k++) rader.push([(r + k / 3) / per, r % 2]);
  rader.forEach(([s, rand], i) => {
    // Andra varvet ligger lite längre ner och utanpå det första.
    const a = s * 2 * P + 0.35, ner = mjukt((s - 0.7) / 0.6), R = radie(a) + 0.055 + ner * 0.045, upp = 0.075 - ner * 0.15 + Math.sin(a * 2.3) * 0.02, hall = new V3(Math.sin(a), 0, 0).addScaledVector(fram, Math.cos(a));
    for (let j = 0; j < M; j++) {
      const w = (j / M) * 2 * P, x = Math.cos(w), h = Math.sin(w), t = 0.072 * (1 + (j % 2) * 0.12), b = 0.135;
      q.set(0, y, z).addScaledVector(hall, R + x * t).addScaledVector(axel, upp + h * b);
      L.push(q.x, q.y, q.z);
      q.set(0, 0, 0).addScaledVector(hall, x / t).addScaledVector(axel, h / b).normalize();
      Nr.push(q.x, q.y, q.z);
      const c = (rand ? VIT : BLA).clone().multiplyScalar(j % 2 ? 1.03 : 0.88);
      C.push(c.r, c.g, c.b);
      if (i) { const e = (i - 1) * M + j, f = (i - 1) * M + ((j + 1) % M); I.push(e, e + M, f, e + M, f + M, f); }
    }
  });
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(L, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(Nr, 3)).setAttribute('color', new THREE.Float32BufferAttribute(C, 3)).setIndex(I);
  g.setAttribute('kontur', g.attributes.normal);
  const grupp = new THREE.Group(), m = new THREE.Mesh(g, malat);
  m.castShadow = true;
  grupp.add(m, new THREE.Mesh(g, kontur(0.03)));
  grupp.visible = false;
  // Knuten sitter på bringan, och därifrån hänger änden.
  const knut = new V3(0, y, z).addScaledVector(fram, radie(0) + 0.13).addScaledVector(axel, -0.05), k = sak(farga(boll(0.105, '#2a62a8', 12), (_x, h) => (Math.sin(h * 60) > 0.2 ? VIT : BLA)), 0.032);
  k.position.copy(knut);
  k.scale.set(1.15, 0.95, 0.9);
  grupp.add(k);
  kropp.add(grupp);
  return { g: grupp, geo: g, antal: I.length, knut, k, kropp };
}

/** Vägen av norrsken från toppen upp till månen. */
export class Manvag {
  private m: THREE.Mesh;
  private u;
  private ljus: THREE.BufferAttribute;
  /** Hur långt ljuset har runnit, från 0 till 1. */
  private tand = 0;
  private readonly n = 80;
  constructor(vy: Pick<Varldsvy, 'rot'>, start: P3) {
    const { n } = this, T = 9, g = new THREE.BufferGeometry(), I: number[] = [], L: number[] = [], B: number[] = [], [f1, f2] = NORR[0], c = new V3(), d = new V3(), w = new V3();
    // Den svänger mjukt fram och tillbaka upp mot månen. Platsen räknas i vinklar från kameran på toppen, så att bandet alltid vänder bredsidan hit.
    const fran = new V3(start[0], start[1] + 6.4, start[2] + 24.5), hall = new V3();
    const vag = (u: number, ut: THREE.Vector3) => { const az = Math.sin(u * P * 2.35 + 0.25) * mot(0.17, 0.045, u ** 0.7), el = mot(-0.262, 0.07, u ** 0.86), d = 24 + 118 * u ** 1.5; return ut.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(d).add(fran); };
    let s = 0;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      vag(u, c);
      vag(Math.min(1, u + 0.01), d).sub(vag(Math.max(0, u - 0.01), w));
      if (i) s += Math.min(1.6, Math.hypot(c.x - L[(i - 1) * T * 3 + 12], c.y - L[(i - 1) * T * 3 + 13], c.z - L[(i - 1) * T * 3 + 14]));
      hall.copy(c).sub(fran).normalize();
      // Närmast ligger den platt, som en väg som börjar vid snön.
      w.crossVectors(d.normalize(), hall).normalize();
      if (w.x < 0) w.negate();
      w.lerp(new V3(1, 0, 0), 1 - mjukt(u * 5)).normalize();
      const halv = mot(1.5, 1.9, mjukt(u * 3));
      for (let j = 0; j < T; j++) {
        const v = (j / (T - 1)) * 2 - 1;
        L.push(c.x + w.x * v * halv, c.y + w.y * v * halv, c.z + w.z * v * halv);
        B.push(s, v);
        if (i && j) { const a = i * T + j; I.push(a - T - 1, a - T, a - 1, a - 1, a - T, a); }
      }
    }
    this.ljus = new THREE.BufferAttribute(new Float32Array(n * T * 2), 2);
    g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)).setAttribute('band', new THREE.Float32BufferAttribute(B, 2)).setAttribute('ljus', this.ljus).setIndex(I);
    this.u = { df: { value: new THREE.Color('#9db8f0') }, dn: { value: 90 }, dl: { value: 420 }, tid: tiden, syns: { value: 0 }, lang: { value: s + 1 }, f1: { value: new THREE.Color(f1) }, f2: { value: new THREE.Color(f2) } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, vertexShader: HORN, fragmentShader: VAGEN }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 1;
    vy.rot.add(this.m);
  }
  rita(dt: number, syns: boolean, hittad: boolean) {
    this.u.syns.value += ((syns ? 1 : 0) - this.u.syns.value) * Math.min(1, dt * 1.2);
    this.m.visible = this.u.syns.value > 0.01;
    if (!this.m.visible) return;
    this.tand = klam(this.tand + (hittad ? dt / 2.6 : -dt * 3));
    const T = 9;
    for (let i = 0; i < this.n; i++) {
      const u = i / (this.n - 1), l = klam((mjukt(this.tand) * 1.25 - u) / 0.2), front = Math.exp(-(((mjukt(this.tand) * 1.25 - 0.1 - u) / 0.04) ** 2)) * +(this.tand < 1);
      for (let j = 0; j < T; j++) this.ljus.setXY(i * T + j, l, front);
    }
    this.ljus.needsUpdate = true;
  }
}

/** Slutet på toppen: halsduken i snön, dragkampen, hur den lindar sig runt dem båda, och vägen mot månen. */
export class Toppvy {
  private halvor: Tyg[];
  private hang: Tyg[];
  private tofs: THREE.Group[];
  private hog: THREE.Group;
  private marken = new THREE.Group();
  private upp: Uppstig[];
  private kragar: ReturnType<typeof krage>[] = [];
  private bet = [0, 0];
  private vag: Manvag;
  private sprut = 0;
  constructor(private vy: Varldsvy, private klumpar: Klumpar, private hundarna: Fjallhundar) {
    const { plats } = (vy.v.egna as Fjallet).halsduk;
    this.halvor = [0, 1].map(() => new Tyg(RANDER, 0));
    this.hang = [0, 1].map(() => new Tyg(3, 1));
    this.tofs = [0, 1].map(() => sak(tofsar(), 0.022));
    this.hog = new THREE.Group();
    const form = ihop([pa(driva(1.05, 0.42, 0.75, 4), 0, 0, -0.1), pa(driva(0.5, 0.3, 0.45, 8), 0.72, 0, 0.12), pa(driva(0.55, 0.26, 0.5, 9), -0.7, 0, 0.05)]), m = new THREE.Mesh(form, snofarg);
    m.receiveShadow = m.castShadow = true;
    this.hog.add(m, new THREE.Mesh(konturform(form), kontur(0.045, KONTUR)));
    this.hog.position.set(...plats);
    for (const q of [...this.halvor, ...this.hang]) vy.rot.add(q.g);
    vy.rot.add(this.hog, ...this.tofs, this.marken);
    this.marken.position.y = plats[1];
    this.upp = (['skall', 'klibb'] as const).map((vem) => new Uppstig(this.marken, vem));
    this.vag = new Manvag(vy, [plats[0], plats[1] - 1.9, plats[2] - 8]);
  }
  handelse(h: Handelse) {
    if (h.typ !== 'fjall:halsduk') return;
    const { rok } = this.hundarna, { plats: [x, y, z] } = (this.vy.v.egna as Fjallet).halsduk;
    for (let i = 0; i < 26; i++) {
      const a = slump(i, 31) * 6.3, r = 0.8 + slump(i, 32) * 2.2;
      this.klumpar.kasta([x + Math.cos(a) * 0.4, y + 0.1, z + Math.sin(a) * 0.3], [x + Math.cos(a) * r, y, z + Math.sin(a) * r], 0.9 + slump(i, 33) * 1.7, 0.55 + slump(i, 34) * 0.4, 0.08 + slump(i, 35) * 0.13);
      if (i % 2) rok.puff([x + Math.cos(a) * 0.5, y + 0.3, z + Math.sin(a) * 0.4], [Math.cos(a) * 2.2, 1.6 + slump(i, 36) * 2, Math.sin(a) * 2.2], 0.5 + slump(i, 37) * 0.5, 0.9 + slump(i, 38) * 0.6, 0.75, 1.9, 1.2);
    }
  }
  rita(hundar: readonly Hund[], t: number, dt: number) {
    const { vy } = this, { v } = vy, f = v.egna as Fjallet, H = f.halsduk, [x, y, z] = H.plats, L = v.med('skall'), nara = v.hundar.some((h) => h.z < -520), syns = nara && v.hundar.some((h) => h.z < -546);
    this.vag.rita(dt, v.hundar.some((h) => h.z < -550 && h.paMarken) || H.loss > 0, H.loss > 0.5);
    for (const q of [...this.halvor, ...this.hang]) q.g.visible = syns;
    this.hog.visible = this.marken.visible = syns;
    this.tofs.forEach((q) => (q.visible = syns));
    if (!nara) return;
    if (!this.kragar.length) this.kragar = hundar.map((h, i) => krage(h, i as 0 | 1));
    const p = H.loss ? klam(H.loss / 0.9) : 0, pa_ = H.loss ? mjukt((H.loss - 0.38) / 0.4) : 0, drar = H.dragen > 0 && !H.loss;
    const blick = new V3(0, 0.42, 0.91), hal = new V3(x, y - 0.05, z), knutar = this.kragar.map((k) => k.kropp.localToWorld(k.knut.clone()));

    // ---------- Halsen ----------
    this.kragar.forEach((k, i) => {
      const lindad = H.loss ? mjukt((H.loss - 0.34 - i * 0.05) / 0.5) : 0;
      k.g.visible = lindad > 0.01;
      k.geo.setDrawRange(0, Math.floor((k.antal * lindad) / 3) * 3);
      k.k.visible = lindad > 0.98;
      k.k.scale.setScalar(Math.max(0.01, studs(H.loss - 0.82, 12)));
    });
    // ---------- De två halvorna, från var sin hund in till mitten ----------
    const E: THREE.Vector3[] = [], bitna: number[] = [];
    [0, 1].forEach((n) => {
      const i = n ? 1 - L : L, sida = n ? 1 : -1, d = hundar[i].f, bit = (this.bet[n] += ((H.bitit[i] || H.loss ? 1 : 0) - this.bet[n]) * Math.min(1, dt * 9));
      // Den fria änden står upp ur snön och vajar.
      const vaj = Math.sin(t * 2.2 + n * 2) * 0.09 + Math.sin(t * 5.1 + n) * 0.04, fri = new V3(x + sida * (1.12 + vaj * 0.4), y + 0.5 + vaj, z + 0.12);
      const mun = d.huvud.localToWorld(new V3(0, d.gap.position.y + 0.06, d.gap.position.z + 0.06));
      E[n] = fri.lerp(mun, bit).lerp(knutar[i], pa_);
      bitna[n] = bit;
    });
    const mitt = new V3().addVectors(E[0], E[1]).multiplyScalar(0.5), avst = E[0].distanceTo(E[1]), slak = Math.max(0.05, Math.sqrt(Math.max(0, HALV * 2 * (HALV * 2 - avst))) * 0.55), botten = mitt.clone().addScaledVector(UPP, -slak);
    botten.y = Math.max(y + 0.1, botten.y);
    // När den kommer loss far mitten högt upp i luften och landar mellan dem.
    const M = H.loss ? hal.clone().lerp(botten, mjukt(p)).addScaledVector(UPP, 4 * p * (1 - p) * 2.3) : hal, bage = M.clone().sub(mitt);
    [0, 1].forEach((n) => {
      const sida = n ? 1 : -1, tyg = this.halvor[n], bit = bitna[n], tw = new V3();
      tyg.satt((s, c, tvars) => {
        // 0 är ute hos hunden och 1 inne i mitten.
        const u = n ? 1 - s / 2 : s / 2;
        if (H.loss) {
          c.lerpVectors(E[0], E[1], u).addScaledVector(bage, 4 * u * (1 - u));
          c.z += Math.sin(u * 9 + t * 3) * 0.05 * (1 - p * 0.6);
          if (p >= 1) c.y = Math.max(c.y, y + 0.09);
        } else {
          const rak = c.copy(E[n]).lerp(hal, s).clone(), darr = drar ? Math.sin(t * 47 + s * 5) * 0.022 * Math.sin(s * P) : Math.sin(t * 9) * 0.02 * bit * Math.sin(s * P);
          rak.y += darr - 0.1 * Math.sin(s * P) * (drar ? 0.4 : 1);
          // Fri: upp ur snön, i en mjuk båge ut åt sidan och ner igen.
          const w = 1 - s, bx = x + sida * (0.3 + 0.85 * w ** 1.25), by = y - 0.12 + 1.02 * Math.sin(Math.min(1, w * 1.28) * P * 0.62) - 0.4 * mjukt((w - 0.6) / 0.4) + Math.sin(t * 3.1 + w * 4 + n) * 0.06 * w;
          c.set(bx + Math.sin(t * 2.2 + n * 2) * 0.05 * w, by, z + 0.1 * w).lerp(rak, bit);
        }
        tw.subVectors(E[1], E[0]).normalize();
        tvars.crossVectors(tw, blick).normalize();
        // Den vrider sig lite på vägen, som ett band gör.
        tvars.applyAxisAngle(tw, Math.sin(u * 7 + t * 1.3) * 0.35 * (H.loss ? 1 : 1 - bit * 0.5));
        const strackt = Math.max(1, avst / (HALV * 2));
        return mot(0.19, 0.15, bit * (drar ? 1 : 0.5)) / Math.sqrt(strackt) * (H.loss ? mot(1, 0.72, Math.max(0, Math.abs(u - 0.5) * 2 - 0.7) / 0.3) : 1 - 0.35 * bit * mjukt(1 - s * 6));
      });
      // Den hängande änden under knuten.
      const i = n ? 1 - L : L, hang = this.hang[n], lang = 0.62 * mjukt((H.loss - 0.75) / 0.35), topp = knutar[i], blas = 0.13 + Math.sin(t * 1.7 + n) * 0.06;
      hang.g.visible = syns && lang > 0.02;
      const punkt = (s: number, c: THREE.Vector3) => {
        c.copy(topp);
        c.x += sida * -0.02 + (blas * s * s + Math.sin(t * 3.3 - s * 3 + n * 2) * 0.05 * s) * lang * 1.4;
        c.y = Math.max(y + 0.06, topp.y - lang * s * (1 - 0.1 * s));
        c.z += 0.05 + 0.1 * s * lang;
      };
      if (hang.g.visible) hang.satt((s, c, tvars) => (punkt(s, c), tvars.set(1, 0, 0.12), 0.135));
      // Tofsarna sitter ytterst: först i änden som sticker upp, sedan i den som hänger.
      const q = this.tofs[n], a = new V3(), b = new V3();
      if (lang > 0.02) punkt(1, a), punkt(0.9, b);
      else {
        a.copy(E[n]);
        b.copy(E[n]).lerp(hal, 0.08);
        if (bit < 0.9) b.lerp(new V3(x + sida * 0.98, y + 0.72, z + 0.1), 1 - bit);
      }
      const ner = b.sub(a).normalize(), hoger = new V3().crossVectors(ner, blick).normalize(), ut = new V3().crossVectors(hoger, ner);
      q.position.copy(a);
      q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(hoger, ner, ut));
      q.scale.setScalar(H.loss ? klam(lang > 0.02 ? lang * 1.6 : 1 - H.loss * 3, 0.01) * 0.85 : 1);
    });
    // ---------- Högen, som buktar och till sist spricker ----------
    const r = H.strack, skak = drar ? Math.sin(t * 41) * 0.05 * (0.3 + r) : 0;
    this.hog.scale.set(1 + skak + r * 0.12, H.loss ? 0.35 : 1 + r * 0.55 - skak, 1 - skak + r * 0.1);
    if (drar) {
      this.sprut += dt * 22;
      while (this.sprut > 1) {
        this.sprut--;
        const s = Math.random() < 0.5 ? -1 : 1;
        this.hundarna.rok.puff([x + s * (0.4 + Math.random() * 0.5), y + 0.2, z + (Math.random() - 0.5) * 0.7], [s * (0.6 + Math.random()), 0.8 + Math.random(), 0.2], 0.22 + Math.random() * 0.25, 0.5 + Math.random() * 0.3, 0.75, 2, 1);
        // Tassarna sparkar upp snö där de spjärnar emot.
        const h = v.hundar[s < 0 ? L : 1 - L];
        this.hundarna.rok.puff([h.x - s * 0.3, y + 0.05, h.z + (Math.random() - 0.5) * 0.4], [-s * (1 + Math.random()), 0.7 + Math.random() * 0.6, 0], 0.14 + Math.random() * 0.12, 0.35, 0.8, 1.8, 2);
      }
    }
    // ---------- Var de ska stå ----------
    [L, 1 - L].forEach((i, n) => {
      const h = v.hundar[i], [ax, , az] = H.anden(i as 0 | 1, 0);
      this.upp[n].rita(t, dt, !vy.film && !H.bitit[i] && !H.loss && !h.ombord && Math.hypot(h.x - ax, h.z - az) < 9 && h.z < -560 ? [ax, az] : null, H.vid(h, i as 0 | 1));
    });
  }
}
