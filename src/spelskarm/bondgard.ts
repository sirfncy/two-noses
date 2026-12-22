import * as THREE from 'three';
import type { Gard } from '../regler/bana';
import { brus } from '../karaktarer/pals';
import { angsblomma, blomform, boll, cyl, farga, ihop, lada, malat, markfarg, pa, ring, ror, sak, slump, stra, svarv, vattenfarg, type Farg } from './former';
import { djuren, honsen, type Ruta } from './gardsdjur';
import { ljud } from './ljud';
import { bokstam } from './skog';
import type { Pensel, Varldsvy } from './varldsvy';

/** Gården vid sidan av åkern: ladugården, planen med hönsen och pumpen, och hagen med gärdsgård runt. */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, ROD = ['#b5382c', '#a93227', '#c24a3a', '#ae3a2c'], VIT = '#fff6e6', TAK = ['#5a4450', '#664e5a', '#4f3a46'], TRA = ['#a58b6a', '#8d7556', '#b99d78'], HO = ['#e3b149', '#f0c868', '#d09a35'];

export function bondgarden(vy: Varldsvy, pensel: Pensel) {
  const b = vy.v.bana.gard;
  if (!b) return;
  const [lx, lz, lv] = b.ladugard, [x0, x1, z0, z1] = b.plan;
  pensel.stort(lz, ...ladugarden().map((g) => pa(g, lx, 0, lz, [0, lv, 0])));
  grusplan(vy, b.plan);
  pumpen(vy, pensel, b.pump);
  pensel.stort(z1, ...mjolkpall().map((g) => pa(g, x1 - 0.9, 0, z1 + 0.4, [0, 0.35, 0])));
  honsen(vy, [x0 + 0.8, x1 - 0.2, z0 + 1, z1 - 1], 5, [[b.pump[0] + 0.45, b.pump[1] + 0.5, 1.35], [x1 - 0.9, z1 + 0.4, 1.1], [lx, lz, 6.4]]);
  // Solrosor längs ladugårdens vägg, och halm på planen.
  for (let i = 0; i < 5; i++) pensel.stort(lz, pa(blomform(1.9 + slump(i, 1) * 0.9, 0.95, '#ffcf3f', '#5a3420', 13), lx + Math.sin(lv) * 5.9 + Math.cos(lv) * (i < 3 ? -4.1 + i * 0.75 : -0.4 + i * 1.05), 0, lz + Math.cos(lv) * 5.9 - Math.sin(lv) * (i < 3 ? -4.1 + i * 0.75 : -0.4 + i * 1.05), [0, lv * 0.6, 0]));
  for (let i = 0; i < 46; i++) pensel.smatt(z0 + slump(i, 1) * (z1 - z0), pa(raka(stra(0.3 + slump(i, 2) * 0.3, 0.05, HO[i % 3], 0.03)), x0 + 0.6 + slump(i, 3) * (x1 - x0 - 1), 0.03, z0 + 0.6 + slump(i, 4) * (z1 - z0 - 1.2), [P / 2, 0, slump(i, 5) * 6]));
  for (const h of b.hagar) hagen(vy, pensel, h);
}
const raka = (g: G): G => (g.deleteAttribute('vaj'), g);

// ---------- Ladugården ----------
/** Halva bredden, halva djupet, väggens höjd, där taket bryts och nocken. */
const L = { b: 4.3, d: 5.2, vagg: 3.7, knax: 2.95, knay: 6, nock: 7.6 };
/** En list eller bräda med raka kanter. Rundade hörn syns inte på det avståndet. */
const list = (b: number, h: number, d: number, f: Farg, _r = 0): G => farga(new THREE.BoxGeometry(b, h, d), f);
const takhojd = (x: number) => { const a = Math.abs(x); return a > L.knax ? L.vagg + ((L.b - a) / (L.b - L.knax)) * (L.knay - L.vagg) : L.knay + (1 - a / L.knax) * (L.nock - L.knay); };
/** En bräda med lite egen färg och smuts längst ner. */
const brada = (b: number, h: number, d: number, n: number): G => { const f = ROD[Math.floor(slump(n, 3) * 4)]; return farga(new THREE.BoxGeometry(b, h, d, 1, 3).translate(0, h / 2, 0), (_x, y) => (y < 0.1 ? '#84302a' : f)); };
/** En planka mellan två punkter i ett plan som ligger på djupet z. */
const mellan = ([x0, y0]: [number, number], [x1, y1]: [number, number], z: number, b: number, t: number, f: string): G => pa(list(Math.hypot(x1 - x0, y1 - y0) + b * 0.6, b, t, f, 0.03), (x0 + x1) / 2, (y0 + y1) / 2, z, [0, 0, Math.atan2(y1 - y0, x1 - x0)]);
/** En röd dörr med vit ram och kryss, lika bred som b och hög som h. */
const dorren = (x: number, b: number, h: number, z: number): G[] => [
  pa(list(b, h, 0.12, '#8f2b23', 0.03), x, h / 2 + 0.12, z),
  ...[-1, 1].flatMap((s) => [pa(list(0.2, h, 0.12, VIT, 0.03), x + s * (b / 2 - 0.1), h / 2 + 0.12, z + 0.08), pa(list(b, 0.2, 0.12, VIT, 0.03), x, h / 2 + 0.12 + s * (h / 2 - 0.1), z + 0.08), mellan([x - b / 2 + 0.16, h / 2 + 0.12 - s * (h / 2 - 0.2)], [x + b / 2 - 0.16, h / 2 + 0.12 + s * (h / 2 - 0.2)], z + 0.075, 0.17, 0.1, VIT)]),
];
/** Brädan på gaveln är snett sågad efter taket. */
function gavel(g: G, x: number): G {
  const p = g.attributes.position;
  g.computeBoundingBox();
  const topp = g.boundingBox!.max.y - 0.001;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > topp) p.setY(i, takhojd(p.getX(i) + x) - 0.06);
    p.setX(i, p.getX(i) + x);
  }
  return g;
}
function ladugarden(): G[] {
  const { b, d, vagg, knax, knay, nock } = L, ut: G[] = [pa(lada(b * 2 + 0.35, 0.5, d * 2 + 0.35, (x, y, z) => (brus(x * 1.6, y * 3, z * 1.6) > 0.5 ? '#a8a097' : '#8f8880'), 0.12), 0, 0.12, 0)];
  const N = 20, M = 24, bb = (b * 2) / N, bd = (d * 2) / M;
  for (const s of [1, -1]) for (let i = 0; i < N; i++) { const x = -b + (i + 0.5) * bb; ut.push(gavel(brada(bb - 0.025, takhojd(x), 0.16, i + s * 40), x).translate(0, 0.05, s * d)); }
  for (const s of [1, -1]) for (let i = 0; i < M; i++) ut.push(pa(brada(bd - 0.025, vagg, 0.16, i + s * 90), s * b, 0.05, -d + (i + 0.5) * bd, [0, P / 2, 0]));
  for (const s of [1, -1]) for (const t of [1, -1]) ut.push(pa(list(0.36, vagg + 0.1, 0.36, VIT, 0.05), s * b, vagg / 2 + 0.1, t * d));
  // Taket: spån i rader som ligger lite över varandra, med mossa här och var.
  const spann = (a: [number, number], c: [number, number], rader: number, n: number) => { for (const s of [1, -1]) for (let i = 0; i < rader; i++) {
    const t = (i + 0.5) / rader, l = Math.hypot(c[0] - a[0], c[1] - a[1]) / rader, v = Math.atan2(c[1] - a[1], c[0] - a[0]), f = TAK[(i + n) % 3];
    ut.push(pa(farga(new THREE.BoxGeometry(l * 1.3, 0.15, d * 2 + 1.1, 1, 1, 13), (x, y, z) => (brus(x * 1.4 + i * 3, y, z * 0.9 + n * 7) > 0.66 ? '#77804a' : brus(x * 3, y, z * 2.6 + i) > 0.6 ? '#76606c' : f)), s * (a[0] + (c[0] - a[0]) * t), a[1] + (c[1] - a[1]) * t + 0.09, 0, [0, 0, s * (v + 0.05)]));
  } };
  spann([b + 0.42, vagg - 0.62], [knax, knay], 5, 0);
  spann([knax + 0.12, knay - 0.04], [0, nock], 5, 1);
  ut.push(pa(list(0.5, 0.26, d * 2 + 1.2, TAK[2], 0.08), 0, nock + 0.1, 0));
  // Vita vindskivor, dörrarna och luckan till höskullen, där höet tittar ut.
  const z = d + 0.52;
  for (const s of [1, -1]) ut.push(mellan([s * (b + 0.36), vagg - 0.58], [s * (knax + 0.05), knay + 0.02], z, 0.36, 0.14, VIT), mellan([s * (knax + 0.05), knay + 0.02], [0, nock + 0.02], z, 0.36, 0.14, VIT));
  ut.push(...dorren(-0.92, 1.8, 3, d + 0.12), ...dorren(0.92, 1.8, 3, d + 0.12), pa(list(4.1, 0.26, 0.24, VIT, 0.05), 0, 3.3, d + 0.12), ...[-1, 1].map((s) => pa(list(0.24, 3.2, 0.2, VIT, 0.05), s * 1.98, 1.62, d + 0.1)));
  ut.push(...[-1, 1].map((s) => pa(ring(0.13, 0.035, '#3a3540'), s * 0.22, 1.55, d + 0.27)));
  ut.push(pa(list(1.35, 1.25, 0.1, '#3b2430', 0.02), 0, 5.1, d + 0.06), ...[-1, 1].flatMap((s) => [pa(list(0.2, 1.5, 0.16, VIT, 0.04), s * 0.76, 5.1, d + 0.12), pa(list(1.7, 0.2, 0.16, VIT, 0.04), 0, 5.1 + s * 0.68, d + 0.12)]));
  ut.push(pa(boll(0.62, '#e3b149', 12), 0, 4.72, d - 0.1, [0, 0, 0], [1, 0.62, 0.75]), ...Array.from({ length: 16 }, (_, i) => pa(raka(stra(0.42 + slump(i, 1) * 0.35, 0.1, HO[i % 3], 0.045)), (slump(i, 2) - 0.5) * 1.05, 4.62 + slump(i, 3) * 0.38, d + 0.2, [1.5 + slump(i, 4) * 1, 0, (slump(i, 5) - 0.5) * 1.6])));
  // En bjälke med hissrep ovanför luckan.
  ut.push(pa(list(0.2, 0.2, 1.5, '#7a5236', 0.04), 0, 6.35, d + 0.5), ror([[0, 6.3, d + 1.1], [0.02, 5.9, d + 1.12], [0, 5.5, d + 1.1]], 0.03, '#e8d6b0', 4, 5), pa(ring(0.1, 0.03, '#3a3540', P * 1.5), 0, 5.4, d + 1.1));
  // Fönster på långsidorna.
  for (const s of [1, -1]) for (const q of [-3, 0, 3]) ut.push(pa(list(1.05, 0.9, 0.08, (x, y) => (x + y > 0.12 ? '#cfe6ee' : '#86a9bd'), 0.02), s * (b + 0.08), 2.05, q, [0, (s * P) / 2, 0]), ...([[0, 0.45, 1.2, 0.14], [0, -0.45, 1.2, 0.14], [0.55, 0, 0.14, 0.9], [-0.55, 0, 0.14, 0.9], [0, 0, 0.08, 0.9], [0, 0, 1.1, 0.08]] as const).map(([x, y, bredd, h]) => pa(list(bredd, h, 0.1, VIT, 0.02), s * (b + 0.13), 2.05 + y, q + x, [0, (s * P) / 2, 0])));
  // Taklykta med en tupp som visar vinden.
  ut.push(pa(list(1.25, 1, 1.25, ROD[0], 0.04), 0, nock + 0.55, 0.6), ...[-0.22, 0.02, 0.26].map((y) => pa(list(0.8, 0.12, 0.1, VIT, 0.02), 0, nock + 0.6 + y, 1.25)), pa(cyl(0.05, 1.15, 0.85, TAK[1], 4), 0, nock + 1.45, 0.6, [0, P / 4, 0]), pa(cyl(0.035, 0.035, 1.1, '#3a3540', 6), 0, nock + 2.2, 0.6), pa(tupp(), 0.02, nock + 2.55, 0.6, [0, -0.4, 0]));
  return ut;
}
/** Tuppen i plåt. */
function tupp(): G {
  const p: [number, number][] = [[-0.62, 0.5], [-0.72, 0.86], [-0.44, 0.98], [-0.3, 0.62], [-0.05, 0.42], [0.16, 0.56], [0.22, 0.86], [0.16, 1.02], [0.26, 1.1], [0.32, 1.02], [0.4, 1.08], [0.46, 0.96], [0.62, 0.88], [0.46, 0.82], [0.46, 0.5], [0.3, 0.2], [0.06, 0.06], [-0.24, 0.1], [-0.46, 0.26]];
  return farga(new THREE.ExtrudeGeometry(new THREE.Shape(new THREE.CatmullRomCurve3(p.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'catmullrom', 0.35).getPoints(42).map((q) => new THREE.Vector2(q.x, q.y))), { depth: 0.07, bevelEnabled: false }).translate(0, 0, -0.035), '#e6b13c');
}

// ---------- Planen, pumpen och mjölkpallen ----------
/** En fläck på marken med ojämn kant. */
function flack([x0, x1, z0, z1]: Ruta, ut: number, y: number, n: number): G {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, bx = (x1 - x0) / 2 + ut, bz = (z1 - z0) / 2 + ut;
  return new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 72 }, (_, i) => {
    // Mellan rektangel och ellips.
    const a = (i / 72) * 2 * P, c = Math.cos(a), s = Math.sin(a), r = 1 / (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** 0.2, v = 1 + 0.03 * Math.sin(a * 5 + n) + 0.02 * Math.sin(a * 11 + n * 2);
    return new THREE.Vector2(cx + c * r * bx * v, -(cz + s * r * bz * v));
  }))).rotateX(-P / 2).translate(0, y, 0);
}
function grusplan(vy: Varldsvy, plan: Ruta) {
  const m = new THREE.Mesh(ihop([farga(flack(plan, 0.7, 0.012, 1), '#cfa862'), farga(flack(plan, 0.35, 0.02, 1), '#dfc18c'), farga(flack(plan, -0.3, 0.028, 2), '#ecd9b2')]), malat);
  m.receiveShadow = true;
  vy.rot.add(m);
  vy.bitar.push({ g: m, z: (plan[2] + plan[3]) / 2, d: plan[3] - plan[2] + 3 });
}
/** Kannorna som väntar på mjölkbilen. */
const mjolkpall = (): G[] => [
  ...[-0.85, 0.85].flatMap((x) => [-0.35, 0.35].map((z) => pa(lada(0.14, 0.85, 0.14, '#8a6a48', 0.03), x, 0.42, z))), ...[-0.33, 0, 0.33].map((z, i) => pa(lada(2.1, 0.1, 0.3, TRA[i], 0.03), 0, 0.88, z)),
  ...[-0.62, 0.02, 0.66].flatMap((x, i) => { const v = i * 1.3; return [pa(svarv([[0, 0], [0.25, 0], [0.27, 0.05], [0.265, 0.44], [0.16, 0.6], [0.155, 0.7], [0.21, 0.72], [0.21, 0.79], [0.1, 0.84], [0, 0.85]], (_x, y) => (y > 0.71 ? '#dfe6ea' : y > 0.4 && y < 0.46 ? '#8f9ba6' : '#b9c4cd'), 16), x, 0.93, (i - 1) * 0.08), ...[-1, 1].map((s) => pa(ring(0.075, 0.02, '#8f9ba6'), x + Math.cos(v) * s * 0.24, 1.5, (i - 1) * 0.08 + Math.sin(v) * s * 0.24, [0, -v, 0]))]; }),
];
/** En gammal handpump med ett tråg. Trycker någon på knappen bredvid den pumpar den av sig själv och vattnet plaskar. */
function pumpen(vy: Varldsvy, { stort }: Pensel, [x, z]: [number, number]) {
  const GRON = '#3f7d5a', LJUS = '#569a71', fast = [
    pa(lada(1.5, 0.16, 1.3, TRA[0], 0.04), 0, 0.08, 0), ...[-0.42, 0, 0.42].map((d, i) => pa(lada(1.56, 0.05, 0.36, TRA[i], 0.02), 0, 0.18, d)),
    pa(svarv([[0, 0], [0.3, 0], [0.3, 0.08], [0.17, 0.16], [0.15, 1.05], [0.24, 1.12], [0.24, 1.5], [0.17, 1.6], [0.17, 1.72], [0.06, 1.8], [0, 1.95]], (_x, y) => (y > 1.08 && y < 1.55 ? LJUS : GRON), 16), 0, 0.2, 0),
    ror([[0, 1.45, 0.16], [0, 1.47, 0.5], [0, 1.4, 0.68], [0, 1.22, 0.72]], 0.085, GRON, 10), pa(ring(0.09, 0.035, LJUS), 0, 1.22, 0.72, [P / 2, 0, 0]),
    // Tråget: en halv tunna.
    pa(svarv([[0, 0], [0.62, 0], [0.7, 0.55], [0.63, 0.55], [0.58, 0.4], [0, 0.4]], (px, _y, pz) => (Math.sin(Math.atan2(pz, px) * 13) > 0 ? '#a5713f' : '#8d5d33'), 26), 0, 0, 1.22), ...[0.14, 0.42].map((y) => pa(ring(0.64 + y * 0.13, 0.035, '#6d737c'), 0, y, 1.22, [P / 2, 0, 0])),
  ];
  stort(z, ...fast.map((g) => pa(g, x, 0, z, [0, 0.7, 0])));
  const g = vy.lagg(new THREE.Group(), x, 0, z), arm = new THREE.Group(), vatten = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24).rotateX(-P / 2), vattenfarg), strale = new THREE.Mesh(farga(new THREE.CylinderGeometry(0.05, 0.075, 0.78, 8, 1, true).translate(0, 0.39, 0), '#bfeaf8'), malat);
  g.rotation.y = 0.7;
  arm.position.set(0, 1.72, 0);
  arm.add(sak(ihop([ror([[0, 0, 0.12], [0, 0.12, -0.1], [0, 0.06, -0.5], [0, -0.32, -0.92], [0, -0.7, -1.02]], 0.055, GRON, 12), pa(boll(0.1, '#e8453c', 10), 0, -0.74, -1.02)]), 0.03));
  vatten.position.set(0, 0.46, 1.22);
  strale.position.set(0, 0.44, 0.72 + 0.12);
  g.add(arm, vatten, strale);
  const sett = vy.v.hundar.map((h) => h.antalFormaga), pip = new THREE.Vector3(x + Math.sin(0.7) * 1, 0.5, z + Math.cos(0.7) * 1);
  let tid = 9, plask = 0;
  vy.uppdatera.push((t, dt) => {
    vy.v.hundar.forEach((h, i) => {
      if (h.antalFormaga !== sett[i] && tid > 1.5 && Math.hypot(h.x - x, h.z - z) < 3.4) (tid = 0), ljud.pump();
      sett[i] = h.antalFormaga;
    });
    tid += dt;
    const gar = tid < 1.5, rinner = tid > 0.25 && tid < 1.7;
    arm.rotation.x = gar ? 0.35 * Math.sin((tid / 0.5) * P) ** 2 * (Math.sin((tid / 0.5) * P) > 0 ? 1 : 1.2) : vy.lockar(x, z, 4.5) ? Math.sin(t * 5) * 0.05 : 0;
    strale.visible = rinner;
    strale.scale.set(1, 1, 1 + Math.sin(t * 40) * 0.12);
    plask -= dt;
    if (rinner && plask < 0) {
      plask = 0.06;
      vy.puff(pip.x, 0.55, pip.z, Math.random() > 0.5 ? '#bfeaf8' : '#ffffff', 1, 2.2);
    }
  });
}

// ---------- Hagen ----------
/** En gärdsgård: störar i par, och långa sneda slanor som ligger mellan dem. */
export function gardsgard(punkter: [number, number][]): G[] {
  const ut: G[] = [];
  let n = 0;
  for (let i = 0; i < punkter.length - 1; i++) {
    const [xa, za] = punkter[i], [xb, zb] = punkter[i + 1], l = Math.hypot(xb - xa, zb - za), ux = (xb - xa) / l, uz = (zb - za) / l, v = Math.atan2(ux, uz), antal = Math.max(1, Math.round(l / 1.7));
    const vid = (m: number, sida: number, y: number): P3 => [xa + ux * m + uz * sida, y, za + uz * m - ux * sida];
    for (let k = 0; k <= antal; k++, n++) for (const s of [-1, 1]) {
      const [x, , z] = vid((k / antal) * l, s * 0.11, 0), h = 1.35 + slump(n, s) * 0.28;
      ut.push(pa(cyl(0.035, 0.06, h, TRA[(n + (s > 0 ? 1 : 0)) % 3], 6), x, h / 2 - 0.05, z, [(slump(n, 5 + s) - 0.5) * 0.1, 0, (slump(n, 7 + s) - 0.5) * 0.1]));
    }
    // Slanorna vilar i marken i ena änden och på stören två steg bort i den andra.
    for (let m = -1.2, k = 0; m < l - 0.6; m += 0.62, k++) {
      const a = Math.max(0, m), c = Math.min(l, m + 3.5), ya = 0.12 + ((a - m) / 3.5) * 1.06, yc = 0.12 + ((c - m) / 3.5) * 1.06 + slump(k, i) * 0.06, [x, y, z] = vid((a + c) / 2, (slump(k, i + 4) - 0.5) * 0.08, (ya + yc) / 2), dl = Math.hypot(c - a, yc - ya);
      ut.push(farga(new THREE.CylinderGeometry(0.04, 0.062, dl, 6).rotateX(P / 2), TRA[(k + i) % 3]).rotateX(-Math.atan2(yc - ya, c - a)).rotateY(v).translate(x, y, z));
    }
  }
  return ut;
}
/** Ett äppelträd: knotig stam med grenar, och en krona av klungor med ljusa toppar och mogna äpplen. */
function appeltrad(): G[] {
  const c = new THREE.Color(), klungor: [number, number, number, number][] = [[0, 4.4, 0, 1.55], [1.35, 3.75, 0.35, 1.15], [-1.4, 3.85, 0.2, 1.2], [0.3, 3.6, 1.15, 1.05], [-0.2, 3.7, -1.2, 1.1], [0.75, 4.9, 0.3, 0.95], [-0.8, 4.95, -0.1, 0.95]];
  const lov = klungor.map(([x, y, z, r], n) => {
    // Kanten är tuvig, som penseldrag av löv.
    const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)] as const, k = 1 + 0.2 * (brus(v[0] * 2.6 + n * 5, v[1] * 2.6, v[2] * 2.6) - 0.5) + 0.12 * (brus(v[0] * 6, v[1] * 6 + n, v[2] * 6) - 0.5); p.setXYZ(i, v[0] * k, v[1] * k * 0.86, v[2] * k); }
    g.computeVertexNormals();
    return farga(g, (px, py, pz) => { const q = py / r + (brus(px * 3 + n, py * 3, pz * 3) - 0.5) * 0.9; return c.set(q > 0.42 ? '#a9d264' : q > -0.15 ? '#79b44a' : '#4f8f3a'); }).translate(x, y, z);
  });
  const applen = Array.from({ length: 16 }, (_, i) => { const [x, y, z, r] = klungor[i % 7], a = slump(i, 1) * 2 * P, h = slump(i, 2) * 1.1 - 0.65, q = Math.sqrt(1 - h * h) * r * 1.02; return pa(boll(0.16, i % 5 ? '#e23b2e' : '#ffb03b', 7), x + Math.cos(a) * q, y + h * r * 0.86, z + Math.sin(a) * q); });
  return [...bokstam(3.3, 0.4, 3, '#9a7d63', 0.6), ...[[1.2, 3.5, 0.3], [-1.2, 3.6, 0.1], [0.2, 3.5, -1]].map(([x, y, z]) => ror([[0, 2.2, 0], [x * 0.45, 2.8, z * 0.45], [x, y, z]], 0.13, '#8c7058', 5, 6)), ...lov, ...applen, ...[[1.6, 1.1], [-1.1, 1.7], [0.7, -1.5]].map(([x, z]) => pa(boll(0.15, '#e23b2e', 7), x, 0.12, z))];
}
/** En hage med gräs, gärdsgård, vattentråg och ett äppelträd för skuggan. */
function hagen(vy: Varldsvy, { stort, smatt }: Pensel, { ruta, djur, antal }: Gard['hagar'][number]) {
  const [x0, x1, z0, z1] = ruta, mz = (z0 + z1) / 2, inre = x0 > 0 ? x0 : x1, yttre = x0 > 0 ? x1 : x0, s = x0 > 0 ? 1 : -1;
  const m = new THREE.Mesh(ihop([farga(flack(ruta, 0.9, 0.014, 3), '#ffffff')]), markfarg);
  m.receiveShadow = true;
  vy.rot.add(m);
  vy.bitar.push({ g: m, z: mz, d: z1 - z0 + 3 });
  for (const [p, q] of [[[inre, z1], [inre, z0]], [[inre, z1], [yttre, z1]], [[inre, z0], [yttre, z0]], [[yttre, z1], [yttre, z0]]] as [[number, number], [number, number]][]) {
    // Varje bit läggs på sin egen plats, så att bara det som syns ritas.
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), delar = Math.max(1, Math.round(l / 7));
    for (let i = 0; i < delar; i++) { const vid = (t: number): [number, number] => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], a = vid(i / delar), c = vid((i + 1) / delar); stort((a[1] + c[1]) / 2, ...gardsgard([a, c])); }
  }
  // Äppelträdet i bortre hörnet.
  const tx = yttre - s * 2.6, tz = z0 + 3.4;
  stort(tz, ...appeltrad().map((g) => g.translate(tx, 0, tz)));
  // Tråget och saltstenen.
  const qx = inre + s * 1.7, qz = z1 - 2.6;
  stort(qz, ...[pa(lada(0.75, 0.5, 2.2, '#9a6b40', 0.05), 0, 0.42, 0), pa(lada(0.56, 0.06, 2, '#7fcbe6', 0.02), 0, 0.68, 0), ...[-0.8, 0.8].map((d) => pa(lada(0.9, 0.22, 0.18, '#7a5236', 0.03), 0, 0.12, d))].map((g) => g.translate(qx, 0, qz)));
  for (let i = 0; i < 70; i++) {
    const x = x0 + 0.5 + slump(i, 11) * (x1 - x0 - 1), z = z0 + 0.5 + slump(i, 12) * (z1 - z0 - 1);
    if (i % 3) smatt(z, pa(angsblomma(0.22 + slump(i, 3) * 0.16, i % 2 ? '#fffdf4' : '#ffd94a'), x, 0, z, [0, i, 0]));
    else smatt(z, ...[-1, 0, 1].map((k) => pa(stra(0.34 + slump(i, k + 20) * 0.3, k * 0.14, '#6ab040', 0.05, undefined, [3, 3]), x + k * 0.09, 0, z, [0, slump(i, 4) * 3, 0])));
  }
  // Grisarna har en lerpöl att böka i.
  if (djur === 'gris') {
    const cx = (x0 + x1) / 2 - s * 1.2, pol = new THREE.Mesh(ihop([farga(flack([cx - 2.6, cx + 2.6, mz - 3, mz + 2.4], 0.35, 0.03, 5), '#8d6238'), farga(flack([cx - 2.6, cx + 2.6, mz - 3, mz + 2.4], 0, 0.04, 5), '#5d3a20'), farga(flack([cx - 1.6, cx + 1.9, mz - 1.8, mz + 1.4], 0, 0.05, 8), '#6f4728'), farga(flack([cx - 1.4, cx + 0.1, mz - 0.2, mz + 1], 0, 0.06, 2), '#b98a5b'), farga(flack([cx + 0.6, cx + 1.7, mz - 2, mz - 1.2], 0, 0.06, 4), '#c79b6c')]), malat);
    pol.receiveShadow = true;
    vy.rot.add(pol);
    vy.bitar.push({ g: pol, z: mz, d: 7 });
  }
  const luft = djur === 'ko' ? 1.9 : 1.3;
  djuren(vy, djur, [x0 + luft, x1 - luft, z0 + luft, z1 - luft], antal, [[tx, tz, 0.9], [qx, qz, 1.2]]);
}
