import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { JORD, SKAL, skalX, type Bana, type Block } from '../regler/bana';
import { angsblomma, boll, farga, lada, markfarg, pa, slump, storblad, stra } from './former';
import type { Pensel, Varldsvy } from './varldsvy';

/** Den gamla stenmuren tvärs över trädgården, och gräsbanken som lutar sig mot den på andra sidan. */
type G = THREE.BufferGeometry;
const P = Math.PI;
/** Så långt ut åt sidorna går de. Där står det höga gräset, så att ändarna aldrig syns. */
const HALV = 17.5;
const GRA = ['#cfc6b4', '#b9b1a1', '#c8bba4', '#aea696', '#c0bcae', '#b3a794'], GRON = ['#4da63a', '#6fc045', '#3f9a3c'];
/** Blommorna som hänger över kanten. Ingen har samma blå eller gula som hundarna. */
const KUDDAR = [['#a987ee', '#c9b3ff'], ['#ff8fb5', '#ffc3d6'], ['#fffdf4', '#ffe9ef']];

/** En liten platt blomma med fem kronblad, vänd åt hållet v. */
function kuddblomma(p: THREE.Vector3, v: THREE.Vector3, r: number, f: string, n: number): G[] {
  const krona = new THREE.CircleGeometry(1, 20), q = krona.attributes.position, m = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), v), new THREE.Vector3(r, r, r));
  for (let i = 1; i < q.count; i++) { const a = Math.atan2(q.getY(i), q.getX(i)), k = 0.56 + 0.44 * Math.abs(Math.cos((a + n) * 2.5)) ** 0.7; q.setXYZ(i, Math.cos(a) * k, Math.sin(a) * k, -0.22 * k); }
  return [farga(krona, f), farga(new THREE.CircleGeometry(0.27, 7).translate(0, 0, 0.1), '#ffd75e')].map((g) => g.applyMatrix4(m));
}

/** En huggen sten: en låda med runda hörn, aldrig helt jämn. Mitten i origo. */
function mursten(b: number, h: number, d: number, n: number, mossa: number, knol = 1): G {
  const g = new THREE.BoxGeometry(2, 2, 2, 3, 2, 2), p = g.attributes.position, nr = g.attributes.normal, E = 5, v = new THREE.Vector3(), c = new THREE.Color(), bas = new THREE.Color(GRA[n % 6]), gron = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], l = (Math.abs(x) ** E + Math.abs(y) ** E + Math.abs(z) ** E) ** (1 / E), k = (1 + (brus(x * 1.1 + n * 3.7, y * 1.1 + 5, z * 1.1 + n) - 0.5) * 0.2 * knol) / l;
    p.setXYZ(i, (x * k * b) / 2, (y * k * h) / 2, (z * k * d) / 2);
    v.set((Math.sign(x) * (Math.abs(x) / l) ** (E - 1)) / b, (Math.sign(y) * (Math.abs(y) / l) ** (E - 1)) / h, (Math.sign(z) * (Math.abs(z) / l) ** (E - 1)) / d).normalize();
    nr.setXYZ(i, v.x, v.y, v.z);
  }
  return farga(g, (x, y, z) => {
    const f = brus(x * 2.2 + n * 5, y * 3, z * 2.2 + n), u = y / h + 0.5;
    if (u > 1.02 - mossa * (0.35 + brus(x * 1.7 + n, 3, z * 1.7) * 0.9)) return gron.set(f > 0.52 ? '#93c957' : '#6fa941');
    return c.copy(bas).multiplyScalar((0.78 + 0.26 * u) * (f > 0.6 ? 1.06 : f < 0.4 ? 0.93 : 1));
  });
}

/** Muren: fyra skift som inte ligger i linje, och platta hällar överst där hundarna landar. Ovansidan ligger på höjden `topp`. */
function muren(q: Block, { stort, smatt }: Pensel) {
  const fram = q.z + q.d / 2, HALL = 0.3, skift = [0.62, 0.52, 0.46, 0.42], lag = (q.topp - HALL + 0.16) / skift.reduce((a, b) => a + b);
  smatt(q.z, pa(lada(2 * HALV, q.topp - 0.1, q.d - 0.5, '#6f6656'), 0, (q.topp - 0.5) / 2, q.z - 0.1));
  let y = -0.14;
  skift.forEach((del, s) => {
    const h = del * lag;
    for (let x = -HALV - slump(s, 2), n = s * 50; x < HALV; n++) {
      const b = h * (1.35 + slump(n, 7) * 1.35), ut = (slump(n, 11) - 0.5) * 0.1 - s * 0.02;
      stort(q.z, pa(mursten(b + 0.03, h + 0.05, 0.62, n, s === 0 && n % 3 === 0 ? 0.55 : 0), x + b / 2, y + h / 2, fram - 0.28 + ut, [(slump(n, 3) - 0.5) * 0.06, (slump(n, 5) - 0.5) * 0.1, (slump(n, 4) - 0.5) * 0.05]));
      x += b + 0.02;
    }
    y += h;
  });
  for (let x = -HALV, n = 300; x < HALV; n++) {
    const b = 1.05 + slump(n, 1) * 0.85;
    // De skjuter ut lite över stenarna under, och mossan ligger som en matta på dem.
    stort(q.z, pa(mursten(b, HALL, q.d + 0.22, n, n % 3 ? 0.42 : 0.12, 0.35), x + b / 2, q.topp - HALL / 2 + 0.01, q.z + 0.03 + (slump(n, 2) - 0.5) * 0.08, [0, (slump(n, 5) - 0.5) * 0.05, (slump(n, 6) - 0.5) * 0.012]));
    x += b - 0.01;
  }
  // Blommande kuddar som hänger över kanten, aldrig där man hoppar upp.
  [-12.4, -9.3, -5.6, -3.7, 3.9, 6.8, 10.1, 12.9].forEach((x, i) => {
    const s = 0.8 + slump(i, 40) * 0.45, z = fram + 0.06, [mork, ljus] = KUDDAR[(i * 2) % 3], v = new THREE.Vector3();
    const kuddar = [[0, 0.02, 0, 1], [-0.44, -0.16, 0.1, 0.78], [0.42, -0.2, 0.09, 0.82], [0.06, -0.5, 0.15, 0.7]].map(([dx, dy, dz, k]) => ({ x: x + dx * s, y: q.topp + dy * s, z: z + dz * s, r: 0.42 * s * k }));
    for (const [k, d] of kuddar.entries()) {
      stort(q.z, pa(boll(d.r, (_x, h, w) => (h + w * 0.4 > d.r * 0.2 ? '#7dbb48' : '#5a9a3a'), 9), d.x, d.y, d.z, [0, k, 0], [1.15, 0.85, 0.85]));
      for (let n = 0; n < 11; n++) {
        const a = n * 2.4 + k, h = 0.96 - n * 0.115;
        v.set(Math.cos(a) * Math.sqrt(1 - h * h), h, Math.sin(a) * Math.sqrt(1 - h * h) * 0.9 + 0.25).normalize();
        smatt(q.z, ...kuddblomma(new THREE.Vector3(d.x + v.x * d.r * 1.17, d.y + v.y * d.r * 0.88, d.z + v.z * d.r * 0.88), v, 0.105 + slump(n, k + i) * 0.04, n % 3 ? mork : ljus, n + k));
      }
    }
  });
  // Foten: gräs och ormbunkar som växer upp mot stenarna, och några strån i skarvarna mellan hällarna.
  for (let n = 0; n < 46; n++) {
    const x = -HALV + 1 + (n + slump(n, 60) * 0.8) * 0.72, h = 0.4 + slump(n, 61) * 0.45;
    if (Math.abs(x) < 2.1) continue;
    smatt(q.z, ...[-1, 0, 1].map((k) => pa(stra(h, k * 0.16, GRON[(n + k + 3) % 3], 0.07), x + k * 0.1, -0.03, fram + 0.12 + slump(n, 62) * 0.22)));
    if (n % 6 === 2) smatt(q.z, ...[-1.2, -0.6, 0, 0.6, 1.2].map((v, k) => pa(storblad(0.62 + slump(n, k) * 0.25, 0.62, GRON[(k + n) % 3], [7, 6]), x, -0.05, fram + 0.2, [0, v, 0])));
  }
  for (let n = 0; n < 12; n++) {
    const x = (slump(n, 70) - 0.5) * 2 * 15;
    smatt(q.z, ...[-1, 0, 1].map((k) => pa(stra(0.22 + slump(n, 71 + k) * 0.16, k * 0.12, GRON[(n + k + 3) % 3], 0.05), x + k * 0.07, q.topp - 0.04, q.z - 0.2 + slump(n, 72) * 0.8)));
  }
}

/** Bankens höjd en bit in: rak som i reglerna, och mjuk nere vid foten där den möter gräsmattan. */
const lutning = (q: Block, z: number) => {
  const t = (z - (q.z - q.d / 2)) / q.d, fot = 0.12;
  return q.slutt! + (q.topp - q.slutt!) * (t <= -fot ? 0 : t < fot ? (t + fot) ** 2 / (4 * fot) : Math.min(1, t));
};
/** Gräsbanken bakom muren. Den har samma gräs som marken, och stigen går vidare över den. */
function banken(vy: Varldsvy, q: Block, { smatt }: Pensel) {
  const g = new THREE.PlaneGeometry(2 * HALV + 2, q.d + 0.8, 70, 18).rotateX(-P / 2).translate(0, 0, q.z - 0.22), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)], y = lutning(q, z);
    p.setY(i, y - 0.03 + (brus(x * 0.7, 2, z * 0.7) - 0.5) * 0.14 * Math.min(1, y * 2));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(farga(g, '#8fcf55'), markfarg);
  m.receiveShadow = true;
  vy.lagg(m, 0, 0, 0);
  Object.assign(vy.bitar.at(-1)!, { z: q.z, d: q.d });
  // Klöver och ängsblommor på sluttningen, bredvid stigen.
  for (let n = 0; n < 34; n++) {
    const x = (n % 2 ? 1 : -1) * (2.7 + slump(n, 80) * 10.4), z = q.z + (slump(n, 81) - 0.5) * (q.d - 0.4), y = lutning(q, z) - 0.03;
    if (n % 3) smatt(z, pa(angsblomma(0.22 + slump(n, 82) * 0.2, ['#fffdf4', '#ffb3cf', '#c9b3ff'][n % 3]), x, y, z, [0, n, 0]));
    else smatt(z, ...[-1, 0, 1, 2].map((k) => pa(stra(0.35 + slump(n, k + 83) * 0.35, k * 0.15, GRON[(n + k + 3) % 3], 0.06), x + k * 0.1, y, z)));
  }
}

export function mur(vy: Varldsvy, q: Block, pensel: Pensel) {
  if (q.form === 'slant') banken(vy, q, pensel);
  else muren(q, pensel);
}

/** Hur högt marken ligger där något ska växa. null: där står muren, jorden är lös och bar, eller så ligger det något på marken som inget ska växa upp genom. */
export function vaxplats(b: Bana) {
  const k = b.kanna, ligger: (readonly [number, number, number])[] = [
    ...b.skalar.map((s) => [skalX(s), s.z, SKAL.nere] as const), ...[...b.portar.map((p) => p.knapp), ...(k ? [k, ...k.plattor, ...k.morotter] : []), ...b.hyss, ...b.runda].map((q) => [q.x, q.z, q.r] as const),
    ...b.godis.filter((g) => g.jord).map((g) => [g.x, g.z, JORD.r] as const), ...b.vippor.map((w) => [w.x, w.z, w.l] as const), ...(b.egna?.fritt ?? []),
  ];
  const murar = b.block.filter((q) => q.form === 'stenmur'), bankar = b.block.filter((q) => q.form === 'slant'), platser = b.tunga.flatMap((t) => (t.snigel && t.plats ? [t.plats] : []));
  return (x: number, z: number): number | null => {
    if (murar.some((q) => Math.abs(z - q.z) < q.d / 2 + 0.25) || platser.some(([px, pz]) => Math.hypot(x - px - 0.8, (z - pz) * 1.3) < 4) || ligger.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r + 0.8)) return null;
    const q = bankar.find((k) => Math.abs(z - k.z) < k.d / 2 + 0.4);
    return q ? lutning(q, z) - 0.03 : 0;
  };
}
