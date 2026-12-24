import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { boll, cyl, farga, hud, ihop, kantad, pa, prick, ror, type Farg } from './former';
import { havsfarg, havskontur } from './havsfarg';

type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const { sin, cos, PI, abs, max, min } = Math;
const klam = (v: number, a = 0, b = 1) => max(a, min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
const V3 = THREE.Vector3;

const RYGG = '#34457c', RYGG_LJUS = '#46619c', BUK = '#dfe6ee', GAP = '#8e2f4a', SVALG = '#4d1730', TUNGA = '#e0708a', TAND = '#fffbe9', MORK = '#22305c';
/** Kroppen, ring för ring från stjärten till nosen: z, halva bredden, höjden uppåt och nedåt från mitten. Framför gapet är undersidan gommen. */
const RINGAR: readonly [z: number, b: number, upp: number, ner: number][] = [
  [-4.3, 0.1, 0.2, 0.16], [-3.9, 0.18, 0.3, 0.24], [-3.3, 0.3, 0.43, 0.34], [-2.6, 0.54, 0.66, 0.54], [-1.8, 0.84, 0.95, 0.84], [-1, 1.1, 1.18, 1.08], [-0.2, 1.27, 1.31, 1.22], [0.4, 1.32, 1.34, 1.2],
  [0.8, 1.31, 1.31, 0.98], [1.02, 1.28, 1.28, 0.5], [1.3, 1.2, 1.2, 0.36], [1.7, 1.02, 1.02, 0.32], [2.05, 0.78, 0.78, 0.28], [2.32, 0.5, 0.53, 0.22], [2.48, 0.24, 0.28, 0.14], [2.55, 0.02, 0.05, 0.04],
];
/** Där underkäken sitter fast. */
const GANGJARN: P3 = [0, -0.5, 0.62];
const OGA: P3 = [0.8, 0.76, 1.32], FENA: P3 = [1.12, -0.42, 0.25];

const mellan = (z: number, k: 1 | 2 | 3) => {
  const i = klam(RINGAR.findIndex((r) => r[0] >= z), 1, RINGAR.length - 1), a = RINGAR[i - 1], b = RINGAR[i];
  return a[k] + (b[k] - a[k]) * mjuk((z - a[0]) / (b[0] - a[0]));
};
/** En punkt på kroppens yta. v är vinkeln runt om: 0 är höger sida och en kvarts varv är ryggen. */
const pay = (z: number, v: number, ut = 1): P3 => [cos(v) * mellan(z, 1) * ut, sin(v) * mellan(z, sin(v) > 0 ? 2 : 3) * ut, z];

/** En fena: rad för rad från roten till spetsen. Den är tjockast framtill och svepet går bakåt. Växer uppåt längs y. */
function fena(hojd: number, rot: number, spets: number, svep: number, tjock: number, farg: Farg, bukt = 0): G {
  // Spetsen är rund: de sista raderna ligger tätt och krymper till en punkt.
  const M = 14, led = [0, 0.14, 0.28, 0.42, 0.56, 0.68, 0.78, 0.86, 0.92, 0.96, 0.985, 1], rader = led.map((f): P3[] => {
    const rund = f < 0.86 ? 1 : Math.sqrt(max(0.0004, 1 - ((f - 0.86) / 0.14) ** 2)), k = (rot + (spets - rot) * f ** 0.8) * rund, t = tjock * (1 - f * 0.72) * rund, mitt = -svep * f ** 1.35 + bukt * sin(f * PI);
    return Array.from({ length: M }, (_, j): P3 => { const a = (j / M) * 2 * PI, l = cos(a); return [sin(a) * t * (0.72 + 0.28 * l), hojd * f, mitt + l * 0.5 * k]; });
  });
  return kantad(farga(utat(hud(rader, true, false)), farg));
}
/** Vänder ytan så att den pekar utåt från sin mitt. */
function utat(g: G) {
  g.computeBoundingBox();
  const c = g.boundingBox!.getCenter(new V3()), p = g.attributes.position, n = g.attributes.normal, a = new V3(), b = new V3();
  let s = 0;
  for (let i = 0; i < p.count; i++) s += a.fromBufferAttribute(p, i).sub(c).normalize().dot(b.fromBufferAttribute(n, i));
  if (s < 0) {
    const x = g.index!.array as Uint16Array;
    for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]];
    g.computeVertexNormals();
  }
  return g;
}

/** Vilken del ett hörn hör till. Delarna vrids var för sig innan kroppen böjs. */
const KROPP = 0, KAKE = 1, FENOR = [2, 3], OGON = [4, 5], BRYN = [6, 7], PUPILL = [8, 9], DELAR = 10;

function former(): { g: G; del: Uint8Array } {
  const delar: { g: G; del: number }[] = [], c = new THREE.Color(), ljus = new THREE.Color(RYGG_LJUS), mork = new THREE.Color(RYGG), buk = new THREE.Color(BUK);
  const med = (del: number, ...g: G[]) => g.forEach((q) => delar.push({ g: q, del }));
  // Ryggen är mörk och buken ljus, med en mjuk våg emellan, och ryggen har bleka fläckar.
  const hy = (x: number, y: number, z: number) => {
    const grans = -0.28 + 0.13 * sin(z * 2.3 + 0.6) + 0.07 * sin(z * 5.1) - 0.1 * mjuk((-1.6 - z) / 2), v = mjuk((y - grans) / 0.07 + 0.5), flack = mjuk((sin(z * 2.9 + 1) * sin(x * 3.4 + z * 1.3) * sin(y * 3 + 1.7) - 0.42) * 9);
    return c.copy(buk).lerp(mork, v).lerp(ljus, v * max(flack, 0.55 * mjuk((y - 0.7) / 0.7)));
  };
  // Kroppen. Gommen och svalget är röda.
  const M = 30, rader: P3[][] = [];
  for (let i = 0; i < RINGAR.length - 1; i++) for (let d = 0; d < 3; d++) { const z = RINGAR[i][0] + ((RINGAR[i + 1][0] - RINGAR[i][0]) * d) / 3; rader.push(Array.from({ length: M }, (_, j) => pay(z, (j / M) * 2 * PI))); }
  rader.push(Array.from({ length: M }, (_, j) => pay(2.55, (j / M) * 2 * PI)));
  const svalg = new THREE.Color(SVALG), gom = new THREE.Color(GAP);
  med(KROPP, kantad(farga(utat(hud(rader, true, false)), (x, y, z) => {
    if (z < 0.86 || y > -0.12) return hy(x, y, z);
    const i = min(1, abs(x) / (mellan(z, 1) * 0.86));
    return i > 0.98 || z > 2.4 ? hy(x, y, z) : z < 1.12 ? svalg : c.copy(gom).lerp(svalg, 0.35 * i);
  })));
  // Underkäken: en skål som är lite bredare och längre än överkäken, så att den har underbett.
  const kant = (v: number): P3 => { const x = cos(v), z = sin(v); return [x * 1.27 * (1 - 0.1 * z ** 3), -0.46 + 0.07 * z, 0.62 + z * 2.16]; };
  const skal = (ner: number, in_: number): P3[][] => Array.from({ length: 8 }, (_, i) => {
    const f = i / 7, r = cos((f * PI) / 2) ** 0.75;
    return Array.from({ length: 25 }, (_, j): P3 => { const p = kant(-0.12 + (j / 24) * (PI + 0.24)); return [p[0] * (r * (1 - in_) + 0), p[1] - ner * sin((f * PI) / 2) ** 0.8 - (in_ ? 0.02 : 0), 0.5 + (p[2] - 0.5) * (r * (1 - in_ * 0.7))]; });
  });
  const ytan = utat(hud(skal(0.68, 0), false, false)), inre = hud(skal(0.42, 0.13), false, false);
  med(KAKE, kantad(farga(ytan, (_, y) => (y > -0.6 ? '#c9d3e2' : BUK))));
  // Insidan vänds inåt.
  const ix = inre.index!.array as Uint16Array, nn = ytan.index!.array as Uint16Array;
  for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1], ix[i + 2]] = [nn[i + 1], nn[i], nn[i + 2]];
  inre.computeVertexNormals();
  med(KAKE, kantad(farga(inre, (_, y) => (y < -0.72 ? SVALG : GAP)), 0));
  // Läppen runt om binder ihop utsidan och insidan.
  med(KAKE, kantad(ror(Array.from({ length: 13 }, (_, j): P3 => { const p = kant(-0.12 + (j / 12) * (PI + 0.24)); return [p[0] * 0.95, p[1] + 0.01, 0.5 + (p[2] - 0.5) * 0.965]; }), 0.085, '#b9c5d8', 36, 7), 0.5));
  med(KAKE, kantad(pa(farga(new THREE.SphereGeometry(0.5, 24, 14), (_x, y, z) => (abs(_x) < 0.05 && z > -0.3 && y > 0 ? '#c4566f' : TUNGA)), 0, -0.74, 1.32, [0.02, 0, 0], [1.05, 0.34, 1.6]), 0.4));
  // Tänderna: alldeles för många, och ingen är riktigt rak. De nedre sticker upp utanför överkäken.
  const tand = (h: number, r: number) => cyl(0.004, r, h, TAND, 7).translate(0, h / 2, 0);
  for (let i = 0; i < 17; i++) {
    const f = i / 16, v = 0.16 + f * (PI - 0.32), p = kant(v), h = 0.26 + 0.12 * abs(sin(i * 2.4)) + 0.1 * sin(f * PI), sned = 0.16 * sin(i * 5.3);
    med(KAKE, kantad(pa(tand(h, 0.105), p[0] * 0.965, p[1] + 0.03, 0.5 + (p[2] - 0.5) * 0.975, [0.14 * sin(v) - 0.1, 0, sned - 0.12 * cos(v)]), 0.55));
    if (i % 2 && i > 2 && i < 14) med(KAKE, kantad(pa(tand(h * 0.62, 0.085), p[0] * 0.8, p[1] + 0.0, 0.5 + (p[2] - 0.5) * 0.86, [-0.2, 0, -sned]), 0.45));
  }
  for (let i = 0; i < 14; i++) {
    const f = i / 13, v = 0.24 + f * (PI - 0.48), z = 0.9 + sin(v) * 1.42, b = mellan(z, 1) * 0.88 * Math.sign(cos(v)) * min(1, abs(cos(v)) * 1.35 + 0.02), h = 0.2 + 0.09 * abs(sin(i * 3.1));
    med(KROPP, kantad(pa(tand(h, 0.08), b, -mellan(z, 3) * 0.86 + 0.03, z, [PI + 0.1 * sin(i * 4), 0, 0.14 * sin(i * 7.1)]), 0.45));
  }
  // Gälarna, näsborrarna och ett gammalt ärr tvärs över nosen.
  for (const s of [0, 1]) for (let i = 0; i < 4; i++) med(KROPP, kantad(ror([-0.32, -0.08, 0.16, 0.36].map((v) => pay(-0.02 - i * 0.27 + v * v * 0.5, s ? PI - v : v, 1.004)), 0.032, MORK, 8, 5), 0));
  for (const s of [-1, 1]) med(KROPP, kantad(prick(new V3(...pay(2.22, PI / 2 - s * 0.72)), new V3(s * 0.6, 0.6, 0.55).normalize(), 0.055, MORK), 0));
  med(KROPP, kantad(ror([1.02, 1.3, 1.62, 1.86].map((v, i) => pay(1.72 + 0.13 * (i - 1.5), v, 1.004)), 0.026, '#8fa2cc', 8, 5), 0));
  // Fenorna.
  const spets = (h: number) => (_x: number, y: number) => c.copy(mork).lerp(new THREE.Color(MORK), mjuk((y / h - 0.55) / 0.4));
  med(KROPP, pa(fena(1.5, 1.7, 0.34, 0.95, 0.17, spets(1.5)), 0, 1.16, -0.35), pa(fena(0.45, 0.55, 0.14, 0.3, 0.08, spets(0.45)), 0, 0.56, -2.75));
  med(KROPP, pa(fena(1.95, 0.95, 0.26, 1.25, 0.13, spets(1.95), 0.12), 0, 0.02, -4.12, [-0.1, 0, 0]), pa(fena(1.25, 0.8, 0.24, 0.7, 0.12, spets(1.25), 0.08), 0, 0.06, -4.12, [0, 0, PI]));
  for (const s of [-1, 1]) med(KROPP, pa(fena(0.6, 0.6, 0.18, 0.36, 0.08, spets(0.6)), s * 0.42, -0.4, -2.3, [0, 0, -s * 2.1]));
  // Bröstfenorna växer utåt från axeln.
  for (const s of [0, 1]) med(FENOR[s], fena(2.05, 1.05, 0.26, 0.95, 0.13, (_x, y) => c.copy(mork).lerp(buk, 0.12 + 0.25 * mjuk((y - 1.5) / 0.5)), 0.1));
  // Ögonen är små och arga, och de lyser vita i mörkret.
  const vitt = new THREE.Color('#fffaf0').multiplyScalar(1.5);
  for (const s of [0, 1]) {
    med(OGON[s], kantad(farga(new THREE.SphereGeometry(0.25, 16, 12), () => vitt), 0.8));
    med(PUPILL[s], kantad(pa(boll(0.115, '#1a1222', 10), 0, 0, 0.17, [0, 0, 0], [1, 1.25, 0.8]), 0), kantad(farga(pa(boll(0.036, '#ffffff', 6), 0.04, 0.05, 0.262), () => vitt), 0));
    med(BRYN[s], kantad(pa(boll(0.3, MORK, 14), 0, 0, 0, [0, 0, 0], [1.25, 0.46, 0.85]), 0.9));
  }
  // Hörn som är likadana blir ett enda, så att det går fort att räkna om dem.
  const alla: G[] = delar.map(({ g, del }) => { const q = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'color', 'kontur'].includes(n)) q.deleteAttribute(n); return q.setAttribute('del', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(del), 1)); });
  const g = mergeVertices(ihop(alla), 1e-4), del = Uint8Array.from(g.attributes.del.array);
  g.deleteAttribute('del');
  return { g, del };
}

/** Hajens min. bryn: -1 är arg och 1 är häpen. oga: hur öppna ögonen är. blick: vart pupillerna tittar, åt sidan och uppåt. skel: hur mycket den skelar in mot nosen. kinder: hur uppblåsta kinderna är. */
export interface Min { bryn: number; oga: number; blick: [number, number]; skel: number; kinder: number }
/** Det som rör sig: hur mycket den slår med stjärten och var i slaget den är, hur den böjer sig i en svang, gapet 0 till 1, hur infällda fenorna är och en bula som åker genom kroppen. */
export interface Hajrorelse extends Min { slag: number; fas: number; svang: number; gap: number; falld: number; bula: number; bulaVid: number; nick: number }

/**
 * Hajen: en enda mjuk kropp med käke, fenor, ögon och alldeles för många tänder. Den ritas i ett anrop och en kontur, och hörnen räknas om i varje bild.
 * Nosen pekar mot +z och mitten av huvudet ligger i origo.
 */
export class Hajform {
  readonly g = new THREE.Group();
  private bas: { p: Float32Array; n: Float32Array; k: Float32Array; del: Uint8Array };
  private form: G;
  private m = Array.from({ length: DELAR }, () => new THREE.Matrix4());
  private ryggrad = { x: new Float32Array(80), c: new Float32Array(80), s: new Float32Array(80), b: new Float32Array(80) };
  constructor(kant = 0.05) {
    const { g, del } = former();
    this.form = g;
    this.bas = { p: Float32Array.from(g.attributes.position.array), n: Float32Array.from(g.attributes.normal.array), k: Float32Array.from(g.attributes.kontur.array), del };
    for (const a of ['position', 'normal', 'kontur'] as const) (g.attributes[a] as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    const kropp = new THREE.Mesh(g, havsfarg), linje = new THREE.Mesh(g, havskontur(kant));
    kropp.castShadow = true;
    linje.userData.kontur = true;
    kropp.frustumCulled = linje.frustumCulled = false;
    this.g.add(kropp, linje);
    this.g.rotation.order = 'YXZ';
  }
  rita(r: Hajrorelse) {
    const { m, ryggrad: S, bas, form } = this, q = new THREE.Quaternion(), e = new THREE.Euler(), v = new V3(), en = new V3(1, 1, 1), satt = (i: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: THREE.Vector3 = en) => m[i].compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), s);
    m[KROPP].identity();
    // Käken fälls ner kring sitt gångjärn.
    m[KAKE].makeTranslation(...GANGJARN).multiply(new THREE.Matrix4().makeRotationX(r.gap * 0.95 - 0.03)).multiply(new THREE.Matrix4().makeTranslation(-GANGJARN[0], -GANGJARN[1], -GANGJARN[2]));
    for (const i of [0, 1]) {
      const s = i ? -1 : 1, flax = 0.12 * sin(r.fas * 0.5 + i) * (1 - r.falld);
      // Bröstfenorna står ut som vingar, och i trånga öppningar fälls de in längs sidorna.
      satt(FENOR[i], s * FENA[0], FENA[1], FENA[2], -1.25 * r.falld, 0, -s * (1.92 + flax - 0.1 * r.falld));
      satt(OGON[i], s * OGA[0], OGA[1], OGA[2], 0, s * 0.42, 0, new V3(1, max(0.06, r.oga), 1));
      satt(PUPILL[i], s * (OGA[0] - 0.1 * r.skel) + r.blick[0] * 0.09, OGA[1] + r.blick[1] * 0.1, OGA[2], 0, s * 0.42, 0, new V3(1, max(0.05, r.oga), 1));
      const arg = -r.bryn;
      satt(BRYN[i], s * (OGA[0] - 0.02 + 0.03 * arg), OGA[1] + 0.25 - 0.1 * max(0, arg) + 0.12 * max(0, -arg) - 0.16 * (1 - r.oga), OGA[2] + 0.02, 0.1, s * 0.42, s * (0.55 * arg));
    }
    // Ryggraden: slaget växer mot stjärten, och i en svang böjer sig hela kroppen.
    const Z0 = -5.6, DZ = 8.4 / 79, X = (z: number) => { const f = max(0, 0.7 - z) / 5; return r.slag * 0.62 * f ** 1.5 * sin(r.fas + z * 0.95) + r.svang * 0.34 * max(0, 0.7 - z) ** 2 * 0.16; };
    for (let i = 0; i < 80; i++) {
      const z = Z0 + i * DZ, d = (X(z + 0.05) - X(z - 0.05)) / 0.1, l = Math.hypot(1, d);
      S.x[i] = X(z);
      S.c[i] = 1 / l;
      S.s[i] = d / l;
      S.b[i] = 1 + r.bula * Math.exp(-(((z - r.bulaVid) / 0.75) ** 2)) + r.kinder * 0.2 * Math.exp(-(((z - 1.05) / 0.45) ** 2));
    }
    const P = form.attributes.position.array as Float32Array, N = form.attributes.normal.array as Float32Array, K = form.attributes.kontur.array as Float32Array, { p, n, k, del } = bas, nick = r.nick;
    for (let i = 0, j = 0; i < del.length; i++, j += 3) {
      let x = p[j], y = p[j + 1], z = p[j + 2], nx = n[j], ny = n[j + 1], nz = n[j + 2], kx = k[j], ky = k[j + 1], kz = k[j + 2];
      if (del[i]) {
        const a = m[del[i]].elements, X_ = x, Y_ = y, Z_ = z, NX = nx, NY = ny, NZ = nz, KX = kx, KY = ky, KZ = kz;
        x = a[0] * X_ + a[4] * Y_ + a[8] * Z_ + a[12]; y = a[1] * X_ + a[5] * Y_ + a[9] * Z_ + a[13]; z = a[2] * X_ + a[6] * Y_ + a[10] * Z_ + a[14];
        nx = a[0] * NX + a[4] * NY + a[8] * NZ; ny = a[1] * NX + a[5] * NY + a[9] * NZ; nz = a[2] * NX + a[6] * NY + a[10] * NZ;
        kx = a[0] * KX + a[4] * KY + a[8] * KZ; ky = a[1] * KX + a[5] * KY + a[9] * KZ; kz = a[2] * KX + a[6] * KY + a[10] * KZ;
      }
      // Nosen lyfts när den gapar.
      if (nick && z > 0.5 && del[i] !== KAKE) { const f = mjuk((z - 0.5) / 0.9), v_ = -nick * f, c_ = cos(v_), s_ = sin(v_), dz = z - 0.5; [y, z] = [y * c_ - dz * s_, 0.5 + y * s_ + dz * c_]; }
      const f = klam((z - Z0) / DZ, 0, 78.999), b0 = f | 0, u = f - b0, g = S.x[b0] + (S.x[b0 + 1] - S.x[b0]) * u, c = S.c[b0] + (S.c[b0 + 1] - S.c[b0]) * u, s = S.s[b0] + (S.s[b0 + 1] - S.s[b0]) * u, bul = S.b[b0] + (S.b[b0 + 1] - S.b[b0]) * u;
      x *= bul;
      y *= bul;
      P[j] = g + x * c; P[j + 1] = y; P[j + 2] = z - x * s;
      N[j] = nx * c + nz * s; N[j + 1] = ny; N[j + 2] = nz * c - nx * s;
      K[j] = kx * c + kz * s; K[j + 1] = ky; K[j + 2] = kz * c - kx * s;
    }
    for (const a of ['position', 'normal', 'kontur'] as const) form.attributes[a].needsUpdate = true;
  }
}
