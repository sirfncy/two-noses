import * as THREE from 'three';
import { INST } from '../installningar';
import { brus } from '../karaktarer/pals';
import { JORD } from '../regler/bana';
import type { JordLage } from '../regler/varld';
import { farga, ihop, kontur, konturform, malat, pa, ring, slump, stra } from './former';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
type P3 = [x: number, y: number, z: number];
const P = Math.PI, { sin, cos, max, min, abs } = Math;
const LJUS = '#9a6a3e', MELLAN = '#855630', MORK = '#6f4527', STRAN = ['#4da63a', '#6fc045', '#3f9a3c'];

/** En yta av rutor, där varje rad är lika lång. */
function duk(rader: P3[][], vand = false): G {
  const n = rader[0].length, ix: number[] = [], g = new THREE.BufferGeometry();
  for (let i = 0; i < rader.length - 1; i++) for (let j = 0; j < n - 1; j++) {
    const a = i * n + j, b = a + n;
    ix.push(...(vand ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1]));
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(rader.flat(2), 3)).setIndex(ix);
  g.computeVertexNormals();
  return g;
}

/**
 * Den vänstra halvan av en jordhög. Mot mitten, där vännens halva sitter, är den brant och mörk av fuktig jord, så att det syns att någon har grävt.
 * Två mot varandra, den ena vriden ett halvt varv, blir en hel hög. `profil` går från mitten och ut, och `snitt` är hur mycket den branta sidan lutar.
 */
export function halvhog(profil: [r: number, y: number][], R: number, n: number, snitt: number): G[] {
  const V = 15, topp = profil[0][1], punkt = (i: number, [r, y]: [number, number]): P3 => {
    // Lika i fram- och bakkant, så att halvorna passar ihop. Mellan dem går en grund svacka, och därför är kanten rund när bara den ena är kvar.
    const a = P / 2 + (i / (V - 1)) * P, ut = r * R * (1 + 0.1 * sin(a * 2 + n) + 0.05 * sin(a * 4 + n * 2)), x = i % (V - 1) ? cos(a) * ut : 0, z = sin(a) * ut;
    const upp = min(1, -x / (R * 0.36));
    return [x, y * (0.84 + 0.32 * brus(x * 3 + n * 5, 1, abs(z) * 3)) * (y > 0 ? 0.76 + 0.24 * upp * upp * (3 - 2 * upp) : 1), z];
  };
  const rader = Array.from({ length: V }, (_, i) => profil.map((q) => punkt(i, q))), kam = [...[...rader[0]].reverse(), ...rader[V - 1].slice(1)];
  const vagg = kam.map(([, y, z], i) => [0, 0.5, 1].map((k): P3 => [snitt * max(0, y / topp) * k ** 0.8 + (k === 0.5 ? (slump(i, n) - 0.5) * 0.09 : 0), y + (-0.03 - y) * k, z * (1 - 0.08 * k)]));
  return [
    farga(duk(rader), (x, y, z) => (y > topp * 0.72 ? LJUS : brus(x * 5, y * 5, z * 5) > 0.6 ? MORK : MELLAN)),
    farga(duk(vagg, true), (_x, y, z) => (y > topp * 0.78 ? '#7a4a2b' : brus(z * 6, y * 9, n) > 0.64 ? '#8b6242' : '#553420')),
  ];
}
/** Kantiga klumpar jord. Runda i ring såg ut som fötter. */
const klump = (x: number, y: number, z: number, r: number, i: number) => pa(farga(new THREE.DodecahedronGeometry(r, 0), i % 2 ? LJUS : '#80522e'), x, y, z, [i, i * 2, i * 0.7], [1.25, 0.75, 1]);
/** Klumpar utmed den vänstra kanten. */
const langs = (antal: number, r: number, s: number) => Array.from({ length: antal }, (_, i) => { const a = P / 2 + ((i + 0.3 + slump(i, 3) * 0.5) / antal) * P, q = r * (0.88 + slump(i) * 0.28); return klump(cos(a) * q, 0.04, sin(a) * q, s * (0.5 + slump(i, 8) * 0.8), i); });

/** Högen skakar till i korta ryck när hunden som ska gräva i den är precis bredvid. */
const ruskar = (vy: Varldsvy, j: JordLage, t: number, i: 0 | 1) => { const h = vy.v.handling(i); return h.typ === 'grav' && h.jord === j ? sin(t * 17) * 0.1 * max(0, sin(t * 3.2)) : 0; };
/** Så sitter benet: på snedden med ena änden uppe, lite högre för varje tag. När ena halvan är borta tippar det ut över gropen, men den andra änden sitter fast. */
export function benet(vy: Varldsvy, j: JordLage, t: number) {
  const d = (j.tag[0] - j.tag[1]) / INST.handling.tag;
  return { y: 0.3 + (j.tag[0] + j.tag[1]) * 0.09, lutar: 1.1 + d * (d > 0 ? 1.32 : 0.38), vrid: 0.6 - 1.2 * max(0, d), ruskar: ruskar(vy, j, t, 0) || ruskar(vy, j, t, 1) };
}

/** Jordhögarna med ett ben i. Hundarna gräver bort var sin halva: den blå till vänster och den gula till höger, som i ringen runt om. */
export function benhogarna(vy: Varldsvy) {
  const { jord } = vy.v, R = JORD.r, { tag } = INST.handling, antal = jord.length * 2;
  if (!antal) return;
  const tuva = (a: number, i: number) => [-1, 0, 1].map((k) => pa(stra(0.34 + slump(i, k) * 0.2, k * 0.12, STRAN[i], 0.045), cos(a) * R * 1.02 + k * 0.07, 0, sin(a) * R * 1.02));
  const hog = konturform(ihop([...halvhog([[0, 0.52], [0.18, 0.5], [0.4, 0.4], [0.62, 0.25], [0.82, 0.1], [1, -0.03]], R, 1, 0.34), ...langs(4, R * 0.95, 0.13), klump(-0.42, 0.33, 0.26, 0.1, 2), ...tuva(2.4, 0), ...tuva(4.1, 1)]));
  // Gropen under halvan, med en vall av jorden som har grävts upp.
  const grop = konturform(ihop([
    pa(farga(new THREE.CylinderGeometry(R * 0.74, R * 0.74, 0.03, 12, 1, false, P, P), '#3d2413'), 0, 0.03, 0),
    pa(ring(R * 0.8, 0.17, '#6b4226', P).rotateX(P / 2), 0, 0.03, 0, [0, -P / 2, 0], [1, 0.8, 1]), klump(0, 0.05, R * 0.82, 0.19, 1), klump(0, 0.05, -R * 0.82, 0.19, 2), ...langs(7, R * 1.02, 0.17),
  ]));
  const [hogar, gropar] = [hog, grop].map((f) => {
    const m = new THREE.InstancedMesh(f, malat, antal), k = new THREE.InstancedMesh(f, kontur(0.04), antal), g = new THREE.Group();
    k.instanceMatrix = m.instanceMatrix;
    m.receiveShadow = true;
    m.frustumCulled = k.frustumCulled = false;
    g.add(m, k);
    vy.rot.add(g);
    return { m, k, g, antal: 0 };
  });
  const d = new THREE.Object3D(), kvar = jord.map((j) => (j.klar ? [0, 0] : [1, 1])), ringar = jord.map((j) => vy.ring(R + 0.42, 'alla', 'flera', j.x, 0.06, j.z, 2 * tag));
  const lagg = (q: typeof hogar) => (d.updateMatrix(), q.m.setMatrixAt(q.antal++, d.matrix));
  vy.uppdatera.push((t, dt) => {
    // Bara det som är i närheten ritas.
    const zMitt = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2;
    hogar.antal = gropar.antal = 0;
    jord.forEach((j, nr) => {
      ringar[nr].rita(t, dt, { visa: !j.klar && vy.lockar(j.x, j.z, 8), nara: vy.lockar(j.x, j.z, R + 1.1), fyllt: j.tag });
      for (const i of [0, 1] as const) {
        const k = (kvar[nr][i] += ((j.klar || j.tag[i] >= tag ? 0 : 1 - 0.7 * (j.tag[i] / tag)) - kvar[nr][i]) * min(1, dt * 12));
        if (j.z - zMitt > 20 || zMitt - j.z > 62) continue;
        // Var och en ligger lite olika, men halvorna alltid åt sitt håll.
        const vrid = (slump(nr, 4) - 0.5) * 0.5 + i * P;
        d.position.set(j.x, 0, j.z);
        d.rotation.set(0, vrid, ruskar(vy, j, t, i) * 0.7);
        d.scale.set(1 + (1 - k) * 0.12, max(0.001, k), 1 + (1 - k) * 0.12);
        if (k > 0.03) lagg(hogar);
        d.rotation.z = 0;
        d.scale.setScalar(1 - min(1, k * 2.4));
        if (d.scale.x > 0) lagg(gropar);
      }
    });
    for (const q of [hogar, gropar]) {
      q.m.count = q.k.count = q.antal;
      q.g.visible = q.antal > 0;
      q.m.instanceMatrix.needsUpdate = true;
    }
  });
}
