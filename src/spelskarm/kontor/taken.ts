import * as THREE from 'three';
import { DORR } from '../../regler/kontor/dorren';
import { boll, brada, cyl, farga, hud, ihop, kontur, konturform, malat, malatMaterial, pa, piller, ring, ror, sak, slapp, slump, svarv, utanSkugga } from '../former';
import { klam, mjuk, type P3 } from '../kameravag';
import { stadslinjen } from './stadslinje';
import type { Varldsvy } from '../varldsvy';
import { kloss, K, P, type G } from './form';
import { GATA, STADSMARK } from './gatan';
import { Molnen } from './slojan';
import { Sken } from './stjarnvag';

/** Staden från ovan: gatorna, husen med sina mjuka tak, träden, bilarna, katten på taknocken och kontorets takterrass. Den finns bara medan hundarna åker ner till entrén. */
const V = THREE.Vector3, { sin, cos, max, min, abs, round } = Math;
const VAGG = ['#f0c878', '#ea9a80', '#9ccbc4', '#f4e4c6', '#dc8374', '#a9bfe4', '#f2b3aa', '#c0d4a2'], TAK = ['#c65f46', '#b96a55', '#6684ad', '#83739a', '#5a9f8c'], VITT = '#fffaf0', VANING = 4.6;

/** Ett varv runt en rektangel med runda hörn. */
const varv = (b: number, d: number, r: number, y: number, n = 4): P3[] => ([[1, 1, 0], [-1, 1, P / 2], [-1, -1, P], [1, -1, P * 1.5]] as const).flatMap(([sx, sz, a0]) => Array.from({ length: n }, (_, i): P3 => { const a = a0 + ((i / (n - 1)) * P) / 2; return [sx * (b / 2 - r) + cos(a) * r, y, sz * (d / 2 - r) + sin(a) * r]; }));
/** Ett tjockt tak med mjuka kanter: sadeltak, brutet tak eller platt med räcke. */
function taket(b: number, d: number, typ: number, f: string): G {
  const rader: [b: number, d: number, r: number, y: number][] = typ === 0 ? [[b + 0.1, d + 0.1, 0.3, -0.2], [b + 1.4, d + 1.4, 0.8, -0.05], [b + 1.5, d + 1.5, 0.8, 0.34], [b + 1, d + 0.9, 0.8, 0.8], [b * 0.93, d * 0.6, 0.9, 2.7], [b * 0.86, d * 0.24, 0.7, 4.2], [b * 0.82, 0.5, 0.24, 4.7], [b * 0.8, 0.02, 0.01, 4.78]]
    : [[b + 0.1, d + 0.1, 0.3, -0.2], [b + 1.4, d + 1.4, 0.8, -0.05], [b + 1.4, d + 1.4, 0.8, 0.34], [b + 0.5, d + 0.5, 0.9, 0.7], [b - 0.7, d - 0.7, 1.1, 2.7], [b - 1.6, d - 1.6, 1.3, 3.4], [b * 0.6, d * 0.45, 1.3, 4], [0.02, 0.02, 0.01, 4.1]];
  const ljus = new THREE.Color(f).lerp(new THREE.Color('#fff0d8'), 0.22);
  return farga(hud(rader.map(([bb, dd, r, y]) => varv(max(0.02, bb), max(0.02, dd), min(r, bb / 2, dd / 2), y)) as [number, number, number][][], true, false), (_x, y) => (y < 0.4 ? VITT : y > 3.6 ? ljus : f));
}
interface Hus { x: number; z: number; b: number; d: number; v: number; vagg: string; tak: string; typ: number }
/** Kvarteren mellan gatorna. Rakt fram, mellan husen i raden närmast, går vägen ner. */
const KVARTER = [[8, 15], [24.5, 16], [42, 16]] as const;
function raden(z: number, d: number, bara?: (x: number) => boolean, hogst = 3): Hus[] {
  const ut: Hus[] = [];
  for (const s of [-1, 1]) for (const k of [0, 1]) for (const [i, [a, b]] of KVARTER.entries()) {
    // Andra kvarteret är spegelvänt, så att gatan mellan dem är fri.
    const X = k ? GATA.dx - 8 + 16 + a - 8 + b / 2 : a + b / 2, x = GATA.x + s * X;
    if (bara && !bara(x)) continue;
    const n = round(abs(x) * 0.7 + (z + 200) * 1.3 + i * 5 + (s > 0 ? 3 : 0)), q = slump(n, 3);
    // Grannar får aldrig samma färg: varje hus tar ett steg till i listan.
    const f = i + k * 3 + (s > 0 ? 4 : 0) + round((z + 200) / 13) * 3;
    ut.push({ x, z, b, d, v: max(2, hogst - (q < 0.42 ? 1 : 0)), vagg: VAGG[f % VAGG.length], tak: TAK[(f * 2 + k + 1) % TAK.length], typ: slump(n, 8) < 0.55 ? 0 : 1 });
  }
  return ut;
}
/** Husen i grupper. Var och en ritas bara så länge kameran är ovanför `y` och bortom `z`, för annars syns den ändå inte. */
export const HUSEN: { z: number; y: number; hus: Hus[] }[] = [
  { z: 68, y: 0, hus: [...raden(101.5, 13, (x) => x > 0), ...raden(125.9, 13, (x) => x > 0)] },
  { z: 55, y: 0, hus: raden(61.9, 13) },
  { z: 29, y: 0, hus: raden(37.7, 13) },
  { z: 0, y: 16, hus: [...raden(-3, 14, (x) => abs(x) > 40), ...raden(-27, 14, (x) => abs(x) > 40)] },
  { z: 0, y: 26, hus: [...raden(-68, 14), ...raden(-92, 14)] },
];
/** Så högt når ett hus, med taket. */
export const hushojd = (h: Hus) => h.v * VANING + (h.typ ? 4.1 : 4.8);

const tegel = malatMaterial('tegeltak', `
// Takpannorna ligger i rader med runda kanter.
if(diffuseColor.r<.97||diffuseColor.b<.8){float rad=fract(vQ.y*1.7+.16*abs(sin((vQ.x+vQ.z)*2.6)));diffuseColor.rgb*=1.04-.2*smoothstep(.62,.98,rad);}`);
const markmaterial = malatMaterial('stadsmark', 'diffuseColor.rgb=stadsmark(vRum);', { huvud: STADSMARK });

function husform(h: Hus, enkelt: boolean): { vagg: G[]; tak: G[] } {
  const H = h.v * VANING, { x, z, b, d } = h, vagg: G[] = [pa(kloss(b, H + 0.4, d, h.vagg, 0.7), x, H / 2, z)], tak = [taket(b, d, h.typ, h.tak).translate(x, H, z)];
  if (enkelt) return { vagg, tak };
  vagg.push(pa(brada(b + 0.24, 1.1, d + 0.24, '#b8b0c2'), x, 0.55, z), pa(brada(b + 0.3, 0.24, d + 0.3, VITT), x, VANING + 0.1, z));
  // Skorstenar med små hattar.
  const s = slump(round(x), 4) < 0.5 ? -1 : 1, y = H + (h.typ ? 3.6 : 3.2);
  vagg.push(pa(kloss(1.3, 2.6, 1.1, '#b9614e', 0.16), x + s * b * 0.26, y + 0.9, z + d * 0.12), pa(kloss(1.6, 0.34, 1.4, VITT, 0.12), x + s * b * 0.26, y + 2.2, z + d * 0.12), ...[-1, 1].map((q) => pa(cyl(0.2, 0.24, 0.6, '#d98a63', 8), x + s * b * 0.26 + q * 0.32, y + 2.6, z + d * 0.12)));
  // Takkupor mot söder.
  for (const q of h.typ ? [-0.26, 0.26] : [-0.02]) vagg.push(pa(kloss(2.3, 2.2, 2.6, h.vagg, 0.3), x + q * b, H + 1.5, z + d * 0.5 - 1.6), pa(farga(new THREE.CylinderGeometry(1.45, 1.45, 3, 12, 1, false, P / 2, P), h.tak).rotateX(P / 2), x + q * b, H + 2.45, z + d * 0.5 - 1.5, [0, 0, 0], [1, 0.62, 1]));
  return { vagg, tak };
}
/** Alla fönster på ett hus: den sida som vetter mot kameran och den som vetter mot vägen. */
function fonster(h: Hus): THREE.Matrix4[] {
  const ut: THREE.Matrix4[] = [], q = new THREE.Quaternion(), ett = new V(1, 1, 1), UPP = new V(0, 1, 0), n = round((h.b - 2) / 3.4), m = round((h.d - 2) / 3.7), mot = h.x > GATA.x ? -1 : 1;
  for (let v = 0; v < h.v; v++) {
    const y = v * VANING + 2.65;
    for (let i = 0; i < n; i++) ut.push(new THREE.Matrix4().compose(new V(h.x + (i - (n - 1) / 2) * 3.4, y, h.z + h.d / 2 + 0.02), q.identity(), ett));
    for (let i = 0; i < m; i++) ut.push(new THREE.Matrix4().compose(new V(h.x + mot * (h.b / 2 + 0.02), y, h.z + (i - (m - 1) / 2) * 3.7), q.setFromAxisAngle(UPP, (mot * P) / 2), ett));
  }
  for (const k of h.typ ? [-0.26, 0.26] : [-0.02]) ut.push(new THREE.Matrix4().compose(new V(h.x + k * h.b, h.v * VANING + 1.75, h.z + h.d / 2 - 0.27), q.identity(), new V(0.8, 0.66, 1)));
  return ut;
}
const fonsterform = () => {
  const ruta = (b: number, h: number, r: number) => { const s = new THREE.Shape(); s.moveTo(-b / 2, -h / 2); s.lineTo(b / 2, -h / 2); s.lineTo(b / 2, h / 2 - r); s.quadraticCurveTo(b / 2, h / 2, 0, h / 2 + r * 0.35); s.quadraticCurveTo(-b / 2, h / 2, -b / 2, h / 2 - r); return new THREE.ShapeGeometry(s, 4); };
  return ihop([
    farga(ruta(1.95, 2.75, 0.5), VITT).translate(0, 0, 0.03), farga(ruta(1.5, 2.3, 0.4), (_x, y) => new THREE.Color('#6fa3cc').lerp(new THREE.Color('#d9f0fa'), klam(y / 2.4 + 0.5))).translate(0, 0, 0.07),
    farga(new THREE.PlaneGeometry(0.13, 2.3), VITT).translate(0, 0, 0.1), farga(new THREE.PlaneGeometry(1.5, 0.13), VITT).translate(0, 0.35, 0.1), pa(brada(2.25, 0.2, 0.5, '#e6d9c8'), 0, -1.42, 0.2),
  ]);
};
/** Ett runt träd, med få trianglar. */
const krona = (r: number, f: string) => farga(new THREE.IcosahedronGeometry(r, 1), f), mjukt = (g: G) => { const p = g.attributes.position, n = g.attributes.normal, v = new V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; };
const tradform = () => ihop([pa(cyl(0.2, 0.28, 2.4, '#8a5f3c', 6), 0, 1.2, 0), pa(mjukt(krona(1.8, '#ffffff')), 0, 3.6, 0), pa(mjukt(krona(1.3, '#f0f6dc')), 0.85, 4.5, 0.4), pa(mjukt(krona(1.25, '#e4eed0')), -0.85, 4.35, -0.3)]);
/** En liten rund bil med nosen åt +x. Lacken är vit och får sin färg av kopian. */
const bilform = () => ihop([
  pa(boll(1, '#ffffff', 16), 0, 1.12, 0, [0, 0, 0], [2.75, 0.74, 1.36]), pa(kloss(4.7, 0.7, 2.5, '#ffffff', 0.3), 0, 0.86, 0), pa(boll(1, '#5d6a86', 16), -0.3, 1.86, 0, [0, 0, 0], [1.55, 0.92, 1.12]), pa(boll(1, '#ffffff', 14), -0.3, 2.3, 0, [0, 0, 0], [1.34, 0.56, 1.02]),
  ...[-1, 0.02, 1].map((x) => pa(brada(0.13, 0.95, 2.16, '#ffffff'), -0.32 + x * 1.12, 2, 0, [0, 0, x * 0.5])), pa(kloss(5.3, 0.22, 2.3, '#d9d6e2', 0.1), 0, 0.62, 0),
  ...[-1.6, 1.6].flatMap((x) => [-1, 1].flatMap((s) => [pa(cyl(0.6, 0.6, 0.34, '#454150', 14), x, 0.6, s * 1.14, [P / 2, 0, 0]), pa(cyl(0.26, 0.26, 0.36, '#f3efe6', 10), x, 0.6, s * 1.16, [P / 2, 0, 0])])), ...[-1, 1].map((s) => pa(boll(0.24, '#fffbe4', 9), 2.5, 1.14, s * 0.72, [0, 0, 0], [0.5, 1, 1])),
]);
/** Taket på kontoret: en trädgård med ett glashus, parasoller och krukor. */
const terrassen = (y: number): G[] => {
  const g: G[] = [], z0 = DORR.z - 24;
  g.push(pa(kloss(64, 0.5, 46, '#d9c39a', 0.2), 0, y + 0.1, z0), pa(kloss(26, 0.4, 20, '#93c072', 0.2), -13, y + 0.4, z0 + 3), pa(kloss(18, 0.4, 14, '#a6cd7f', 0.2), 19, y + 0.4, z0 - 7));
  for (const [i, [x, z]] of ([[8, 9], [15, 12], [22, 8.5], [27, 13], [11, 16]] as const).entries()) g.push(pa(farga(new THREE.ConeGeometry(3, 1.35, 16), (px, _y, pz) => (Math.floor(((Math.atan2(pz, px) + P) / (2 * P)) * 8 - 1e-4) % 2 ? VITT : i % 2 ? K.gul : K.bla)), x, y + 4, z0 + z), pa(cyl(0.12, 0.12, 3.4, VITT, 7), x, y + 2, z0 + z), pa(cyl(1.3, 1.3, 0.24, '#e0ab72', 14), x, y + 1.4, z0 + z));
  g.push(pa(svarv([[5.2, 0], [5.2, 1.4], [4.8, 3.4], [3.6, 5], [1.9, 6], [0, 6.35]], '#bfe6f3', 20), -13, y + 0.6, z0 + 3), ...[0, 1, 2, 3].map((i) => pa(ring(5.25, 0.16, VITT, P, [6, 20]), -13, y + 0.7, z0 + 3, [0, (i * P) / 4, 0], [1, 1.2, 1])), pa(ring(5.2, 0.24, VITT, 2 * P, [6, 28]), -13, y + 1.2, z0 + 3, [P / 2, 0, 0]), pa(boll(0.5, K.gul, 10), -13, y + 7.1, z0 + 3));
  for (let i = 0; i < 16; i++) g.push(pa(boll(1.5 + slump(i, 2) * 0.7, ['#5fae58', '#7cc266', '#4d9a52'][i % 3], 9), -30 + ((i * 7.7) % 60), y + 1.3, z0 + (i % 2 ? 19 : -18) + slump(i, 5) * 2));
  return g;
};

/** Katten på taknocken: den sitter i solen och följer med blicken när två hundar rutschar förbi. */
class Katt {
  readonly g = new THREE.Group();
  private huvud = new THREE.Group();
  private svans = new THREE.Group();
  constructor(x: number, y: number, z: number) {
    const O = '#ee9a4c', M = '#d2762f';
    this.g.add(sak(ihop([pa(boll(0.46, (_a, b, c) => (c > 0.25 && b > -0.1 ? '#fff1da' : O), 14), 0, 0.5, 0, [0.12, 0, 0], [0.86, 1.18, 0.92]), ...[-1, 1].map((s) => pa(piller(0.09, 0.42, '#fff1da'), s * 0.14, 0.3, 0.36)), ...[0, 1].map((i) => pa(ring(0.4, 0.035, M, P, [5, 12]), 0, 0.52 + i * 0.24, -0.06, [-0.2, P / 2, 0], [1, 1, 1]))]), 0.035), this.huvud, this.svans);
    this.huvud.position.set(0, 1.1, 0.1);
    this.huvud.add(sak(ihop([pa(boll(0.34, O, 16), 0, 0.12, 0, [0, 0, 0], [1.12, 0.92, 0.95]), pa(boll(0.15, '#fff1da', 10), 0, 0.03, 0.27, [0, 0, 0], [1.2, 0.8, 0.7]), pa(boll(0.04, '#ff8f9a', 6), 0, 0.09, 0.38), ...[-1, 1].flatMap((s) => [pa(farga(new THREE.ConeGeometry(0.13, 0.26, 8), O), s * 0.22, 0.42, 0, [0, 0, -s * 0.24]), pa(boll(0.085, '#d6f08a', 10), s * 0.145, 0.16, 0.28), pa(boll(0.05, K.mork, 8), s * 0.15, 0.16, 0.345, [0, 0, 0], [0.62, 1.2, 0.7]), pa(ring(0.3, 0.025, M, 1, [5, 8]), 0, 0.14, s * 0.02, [0.4, P / 2 + s * 0.7, 0.9])])]), 0.032));
    this.svans.position.set(0.18, 0.12, -0.3);
    this.svans.add(sak(pa(ror([[0, 0, 0], [0.35, -0.02, 0.1], [0.62, -0.2, 0.3], [0.68, -0.6, 0.42], [0.8, -0.86, 0.46]], 0.075, (_a, b) => (b < -0.62 ? '#fff1da' : O), 12, 8), 0, 0, 0), 0.03));
    this.g.position.set(x, y, z);
    this.g.scale.setScalar(1.7);
    utanSkugga(this.g);
  }
  rita(t: number, mal: THREE.Vector3) {
    const p = this.g.position, dx = mal.x - p.x, dz = mal.z - p.z, a = Math.atan2(dx, dz), vrid = klam(a - this.g.rotation.y, -1.9, 1.9), upp = Math.atan2(mal.y - p.y - 1.9, Math.hypot(dx, dz));
    this.huvud.rotation.set(-klam(upp, -0.7, 0.8), vrid, 0, 'YXZ');
    this.svans.rotation.set(0, sin(t * 2.1) * 0.12, sin(t * 2.1) * 0.3);
  }
}
export const KATTEN: P3 = [GATA.x - 15.6, 3 * VANING + 4.62, 37.7];

export class Staden {
  readonly g = new THREE.Group();
  private grupper: { z: number; y: number; g: THREE.Group; fran: number; till: number }[] = [];
  private lagen: THREE.Matrix4[] = [];
  private synliga = '';
  private rutor: THREE.InstancedMesh;
  private bilar: { m: THREE.InstancedMesh; k: THREE.InstancedMesh };
  private katt = new Katt(...KATTEN);
  private glimt = new Sken(1, '#ffc24a', { value: 0.55 });
  private kullar: THREE.Object3D[] = [];
  readonly moln: Molnen;

  constructor(vy: Varldsvy) {
    const { g, lagen } = this;
    // Marken har ett hål där kapitlets egen trottoar ligger.
    const lada = (x0: number, x1: number, z0: number, z1: number) => farga(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-P / 2).translate((x0 + x1) / 2, 0.012, (z0 + z1) / 2), '#ffffff');
    const mark = new THREE.Mesh(ihop([lada(-300, -31.4, -260, 260), lada(31.4, 300, -260, 260), lada(-31.4, 31.4, 21.4, 260), lada(-31.4, 31.4, -260, -62)]), markmaterial);
    mark.receiveShadow = true;
    g.add(mark);
    HUSEN.forEach(({ z, y, hus }, i) => {
      const vagg: G[] = [], tak: G[] = [], q = new THREE.Group(), fran = lagen.length, langtBort = i === 4;
      for (const h of hus) {
        const { vagg: a, tak: b } = husform(h, langtBort || !i);
        vagg.push(...a);
        tak.push(...b);
        if (!langtBort) lagen.push(...fonster(h));
      }
      if (langtBort) vagg.push(...terrassen(28.4), pa(brada(0.6, 28, 48, '#f3e8d4'), -33.8, 14, DORR.z - 24.2), pa(brada(0.6, 28, 48, '#f3e8d4'), 33.8, 14, DORR.z - 24.2));
      if (i === 2) q.add(this.katt.g);
      const a = sak(ihop(vagg), 0.07), b = sak(ihop(tak), 0.07, tegel);
      // Det som är längst bort kastar ingen skugga som syns.
      if (langtBort || !i) utanSkugga(a), utanSkugga(b);
      q.add(a, b);
      g.add(q);
      this.grupper.push({ z, y, g: q, fran, till: lagen.length });
    });
    this.rutor = new THREE.InstancedMesh(fonsterform(), malat, lagen.length);
    this.rutor.receiveShadow = true;
    g.add(this.rutor);
    const trad: [number, number, number][] = [];
    for (let i = 0; i < 80; i++) {
      const s = i % 2 ? 1 : -1, n = i >> 1;
      if (n < 13) trad.push([GATA.x + s * (9 + n * 8.1), 49.8, n]);
      else if (n < 24) trad.push([GATA.x + s * (12 + (n - 13) * 8.4), 28.2, n]);
      else if (n < 29) trad.push([s * 38.4, -9 + (n - 24) * 4.2 + (n % 2) * 0.4, n]);
      else trad.push([GATA.x + (12 + (n - 29) * 10) + (s > 0 ? 3 : 0), s > 0 ? 113.6 : 92.2, n]);
    }
    const tr = new THREE.InstancedMesh(tradform(), malat, trad.length), tk = new THREE.InstancedMesh(konturform(tr.geometry as G), kontur(0.07), trad.length), o = new THREE.Object3D(), c = new THREE.Color();
    tk.instanceMatrix = tr.instanceMatrix;
    trad.forEach(([x, z, n], i) => {
      o.position.set(x + slump(i, 1) * 1.6 - 0.8, 0, z + slump(i, 2) * 1.6 - 0.8);
      o.rotation.y = slump(i, 3) * 6;
      o.scale.setScalar(0.85 + slump(i, 4) * 0.5);

      o.updateMatrix();
      tr.setMatrixAt(i, o.matrix);
      tr.setColorAt(i, c.set(['#79bd62', '#8fcb6e', '#63ab5c', '#a5d47a', '#f2b9c8'][(n * 3 + i) % (n % 5 ? 4 : 5)]));
    });
    tr.castShadow = true;
    g.add(tr, tk);
    const bilar = 14, bf = bilform();
    this.bilar = { m: new THREE.InstancedMesh(bf, malat, bilar), k: new THREE.InstancedMesh(konturform(bf), kontur(0.055), bilar) };
    this.bilar.k.instanceMatrix = this.bilar.m.instanceMatrix;
    for (let i = 0; i < bilar; i++) this.bilar.m.setColorAt(i, c.set(['#ffd35c', '#7fc4e8', '#ff9f8a', '#a5dcae', '#fffaf0', '#c3a4e0'][i % 6]));
    this.bilar.m.castShadow = true;
    g.add(this.bilar.m, this.bilar.k);
    // Det varma fönstret: dit ska de.
    g.add(this.glimt.m);
    this.moln = new Molnen([[33, 68, 96, 6.5], [-6, 61, 97, 5.5], [44, 55, 62, 8], [-30, 60, 78, 8], [-46, 46, 40, 8], [58, 46, 20, 9], [-64, 52, 4, 10], [36, 58, 118, 6], [8, 78, 104, 4]]);
    this.moln.u.upp.value.set('#ffffff');
    this.moln.u.ner.value.set('#c3d3ea');
    g.add(this.moln.m);
    g.traverse((m) => { if (m instanceof THREE.Mesh) m.frustumCulled = false; });
    vy.rot.add(g);
    // Samma stad längst bort åt sidorna, för kameran åker runt.
    stadslinjen(vy);
    for (const v of [-P / 2, P / 2]) for (const m of vy.fjarran.children.slice(1)) { const q = m.clone(); q.rotation.y = v; vy.fjarran.add(q); this.kullar.push(q); }
  }

  /** `s` är sekunder sedan staden kom fram ur molnen och `mal` det som katten tittar på. */
  rita(kam: THREE.Camera, s: number, t: number, mal: THREE.Vector3) {
    const z = kam.position.z;
    const syns = this.grupper.map((q) => (q.g.visible = z > q.z && kam.position.y > q.y)), nyckel = syns.join();
    if (nyckel !== this.synliga) {
      // Fönstren till de hus som syns läggs om, så att resten inte ritas.
      this.synliga = nyckel;
      let n = 0;
      this.grupper.forEach((q, i) => { if (syns[i]) for (let j = q.fran; j < q.till; j++) this.rutor.setMatrixAt(n++, this.lagen[j]); });
      this.rutor.count = n;
      this.rutor.instanceMatrix.needsUpdate = true;
    }
    this.katt.rita(t, mal);
    // Bilarna kör på sina håll. De som är på väg mot övergångsstället bromsar in och väntar.
    const o = new THREE.Object3D(), { m } = this.bilar;
    for (let i = 0; i < m.count; i++) {
      const h = i % 2 ? 1 : -1, n = i >> 1, stannar = n === 0, rullar = n === 3 || n === 5, X = stannar ? 8.5 + 1.05 * max(0, 6.2 - s) ** 1.7 : 19 + n * 13 + slump(i, 1) * 4 + (rullar ? s * 7 : 0);
      // Högertrafik: de som ska åt höger i bilden kör närmast kameran.
      const at = stannar ? -h : rullar ? h : -h;
      o.position.set(GATA.x + h * X, 0.02 + (rullar || (stannar && s < 6) ? 0.02 * sin(t * 21 + i) : 0), GATA.z + at * (stannar || rullar ? 3.2 : 5.1));
      o.rotation.set(0, at > 0 ? 0 : P, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    this.glimt.satt(0, new V(4.9, 19.2, DORR.z + 0.9), 7.5 + 0.5 * sin(t * 2.2));
    this.moln.u.syns.value = 1 - mjuk(s, 2.6, 4);
    this.moln.m.visible = s < 4;
  }
  stang() {
    this.g.removeFromParent();
    slapp(this.g);
    // Kullarna delar form med dem som är kvar.
    this.kullar.forEach((q) => q.removeFromParent());
  }
}
