import * as THREE from 'three';
import type { Hyss } from '../regler/bana';
import { boll, cyl, farga, ihop, malatMaterial, pa, ror, sak, slump } from './former';
import { tassmarke } from './ringar';
import type { Varldsvy } from './varldsvy';

const P = Math.PI;
/** Hatten: röd med vita prickar och ljusa skivor under. r är hattens radie och h höjden på toppen. */
function hatt(r: number, h: number, prickar: number) {
  const kupol = farga(new THREE.SphereGeometry(r, 30, 14, 0, P * 2, 0, P * 0.56), (_, y) => (y < r * 0.06 ? '#c93630' : '#e8453c')).scale(1, h / r, 1);
  const topp = (a: number, d: number) => { const x = Math.cos(a) * d * r, z = Math.sin(a) * d * r, y = h * Math.sqrt(1 - d * d); return { x, y, z, n: new THREE.Vector3(x / r ** 2, y / h ** 2, z / r ** 2).normalize() }; };
  const prick = (a: number, d: number, s: number, f = '#fff6df') => {
    const { x, y, z, n } = topp(a, d);
    return boll(s, f, 12).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), new THREE.Vector3(1, 0.28, 1)));
  };
  return [
    kupol, pa(farga(new THREE.CylinderGeometry(r * 0.96, r * 0.42, h * 0.3, 30), '#fff2df'), 0, -h * 0.28, 0),
    ...Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * P * 2; return pa(ror([[r * 0.42, -h * 0.43, 0], [r * 0.95, -h * 0.13, 0]], 0.025, '#e6cfae', 3), 0, 0, 0, [0, a, 0]); }),
    ...Array.from({ length: prickar }, (_, i) => prick((i / prickar) * P * 2 + 0.35, 0.72 + (i % 2) * 0.13, r * (0.11 + slump(i, 7) * 0.05))),
  ];
}
/** Den lilla svampen, som bara är till för skojs skull. */
export const byggSvamp = (r: number) => sak(ihop([pa(cyl(r * 0.34, r * 0.42, 0.55, '#fff2df', 16), 0, 0.12, 0), ...hatt(r * 1.02, 0.52, 8).map((g) => g.translate(0, 0.18, 0)), pa(boll(r * 0.2, '#fff6df', 12), 0, 0.69, 0, [0, 0, 0], [1, 0.25, 1])]));

/**
 * Hoppsvampen som behövs för att komma vidare. På hatten ligger bådas tassar bredvid varandra, och en båge av ljus visar vart den kastar dem.
 * När båda har studsat ihop vaknar den: den växer, lyser och kastar högt för alla.
 */
export function hoppsvamp(b: Varldsvy, h: Hyss, nr: number, over: { z: number; topp: number } | null) {
  const R = h.r * 1.16, g = b.lagg(new THREE.Group(), h.x, 0, h.z), farg = malatMaterial(), kropp = sak(ihop([pa(cyl(R * 0.36, R * 0.46, 0.7, '#fff2df', 20), 0, 0.12, 0), ...[0, 1, 2, 3, 4, 5].map((i) => pa(boll(0.16, '#6fc045', 8), Math.cos(i * 1.05) * R * 0.55, 0.02, Math.sin(i * 1.05) * R * 0.55, [0, 0, 0], [1.5, 0.7, 1.2])), ...hatt(R, 0.56, 10).map((q) => q.translate(0, 0.16, 0))]), 0.06, farg);
  g.add(kropp);
  const tassar = (['skall', 'klibb'] as const).map((vem) => {
    const m = new THREE.Mesh(tassmarke(vem, 1.5), farg), s = vem === b.v.typer[0].formaga ? -1 : 1;
    m.position.set(s * R * 0.36, 0.69, 0.06);
    m.rotation.set(0.05, 0, -s * 0.2);
    g.add(m);
    return m;
  });
  const studs = { g: kropp as THREE.Object3D, x: h.x, z: h.z, f: 0 };
  b.studs.push(studs);
  // Bågen av små ljus, från hatten över det höga gräset och ner på andra sidan.
  const N = 15, bage = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: 0.95 }), N), m = new THREE.Matrix4();
  bage.frustumCulled = false;
  b.rot.add(bage);
  const topp = (over?.topp ?? 4) + 2.1, langd = 2 * Math.abs((over?.z ?? h.z) - h.z) + 0.6;
  let vaken = b.v.vakna.has(nr) ? 1 : 0, sporer = 0, syns = 0;
  b.uppdatera.push((t, dt) => {
    const ar = b.v.vakna.has(nr), f = Math.min(1, dt * 5), nara = Math.min(...b.v.hundar.map((d) => Math.hypot(d.x - h.x, d.z - h.z))), forbi = b.v.hundar.every((d) => d.z < (over?.z ?? h.z) - 0.8);
    vaken += ((ar ? 1 : 0) - vaken) * f;
    const glod = 1 + vaken * (0.2 + Math.sin(t * 3) * 0.08);
    farg.color.setRGB(glod, glod, glod * 0.96);
    g.scale.setScalar(1 + vaken * 0.1);
    // Tassarna trycks ner var för sig när rätt hund står där.
    tassar.forEach((q, i) => q.scale.setScalar(1 + (nara < 7 && !vaken ? Math.max(0, Math.sin(t * 4 + i * P)) * 0.12 : 0)));
    g.children.forEach((q) => q !== kropp && ((q as THREE.Mesh).position.y = 0.69 * kropp.scale.y));
    syns += ((nara < 15 && !forbi ? 1 : 0) - syns) * f;
    bage.visible = syns > 0.02;
    if (bage.visible) {
      for (let i = 0; i < N; i++) {
        // Ett ljus i taget lyser till, i den riktning man ska.
        const q = (i + 0.5) / N, puls = Math.max(0, Math.cos((q - ((t * 0.55) % 1.35)) * 9)) ** 3, s = syns * (0.42 + 0.35 * vaken + puls * 0.85);
        bage.setMatrixAt(i, m.makeScale(s, s, s).setPosition(h.x, 0.9 + 4 * topp * q * (1 - q), h.z - langd * q));
      }
      bage.instanceMatrix.needsUpdate = true;
    }
    if (vaken > 0.5 && nara < 20 && (sporer -= dt) < 0) {
      sporer = 0.16;
      const a = slump(Math.floor(t * 9)) * 7;
      b.puff(h.x + Math.cos(a) * R * 0.8, 0.9, h.z + Math.sin(a) * R * 0.8, slump(Math.floor(t * 9), 2) > 0.5 ? '#ffe9a8' : '#ffd257', 1, 1.7);
    }
  });
}
