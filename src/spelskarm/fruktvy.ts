import * as THREE from 'three';
import type { Fruktsort } from '../regler/frukter';
import { boll, cyl, ihop, pa, sak, slump, utanSkugga, vajande } from './former';
import { lys, lysmalat, vaken } from './skogsljus';
import type { Varldsvy } from './varldsvy';

const P = Math.PI;
/** Färgen på glittret runt den som har ätit. */
export const FRUKTFARG: Record<Fruktsort, string> = { rova: '#c987e8', jattekola: '#7dbdf5', krympkola: '#ffd277', tuggummi: '#ff8fc0', lysbar: '#f3a6ff' };

/** Spetsiga blad i en krans, som lutar utåt. */
const blad = (n: number, r: number, h: number, farg: string) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * P * 2 + 0.3, l = h * (0.85 + slump(i, 3) * 0.3), lut = Math.atan2(r, h);
  return pa(boll(0.5, farg, 10).applyMatrix4(new THREE.Matrix4().makeScale(0.3, 1.15, 0.13)).translate(0, 0.52, 0).scale(l, l, l), 0, 0, 0).rotateX(lut).rotateY(a);
});
/** Roven med mitten i origo, omkring 0,9 m hög. Godiset med krafter i ritas av Godisfabriken, se `godiskraftvy.ts`. */
const FORMER: Partial<Record<Fruktsort, () => THREE.BufferGeometry>> = {
  rova: () => ihop([boll(0.42, '#f6ecff', 18), pa(boll(0.425, '#b56fd8', 18).scale(1, 0.62, 1), 0, 0.17, 0), pa(cyl(0.07, 0.01, 0.4, '#f6ecff', 8), 0, -0.5, 0), ...blad(6, 0.3, 0.8, '#58ad3e').map((g) => pa(g, 0, 0.38, 0))]),
  // Fyra lysande bär i en klase, med en fjunboll överst.
  lysbar: () => ihop([...([[-0.2, -0.12, 0.05, 0.24], [0.2, -0.16, 0.02, 0.22], [0, 0.1, 0.12, 0.27], [0.02, -0.3, -0.06, 0.2]] as const).flatMap(([x, y, z, r], i) => [pa(boll(r, i % 2 ? '#e27bff' : '#f59cff', 14), x, y, z), pa(boll(r * 0.32, '#fff4ff', 7), x - r * 0.35, y + r * 0.5, z + r * 0.72)]), pa(cyl(0.03, 0.04, 0.4, '#7fc7a2', 6), 0, 0.46, 0), ...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, u = 0.25 + (i / 9) * 0.75, p = Math.sqrt(1 - u * u); return pa(boll(0.075, '#ffffff', 6), Math.sin(a) * p * 0.2, 0.68 + u * 0.14, Math.cos(a) * p * 0.2); })]),
};

/** Frukterna på sina små tuvor. De guppar, växer ut igen när någon har ätit, och den som har ätit glittrar tills kraften är slut. */
export function frukterna(b: Varldsvy) {
  const { frukt } = b.v;
  frukt.lista.forEach((f, n) => {
    const form = FORMER[f.sort];
    if (!form) return;
    const g = b.lagg(new THREE.Group(), f.x, f.y ?? 0, f.z), bar = f.sort === 'lysbar' ? sak(vaken(lys(form(), 1.15), 1), 0.05, lysmalat) : sak(form()), tuva = utanSkugga(sak(vajande(ihop([pa(boll(0.5, '#7a5232', 14).scale(1, 0.22, 1), 0, 0.02, 0), ...blad(8, 0.7, 0.6, '#4f9e38')]), 0, 0.5)));
    g.add(tuva, bar);
    b.uppdatera.push((t) => {
      const z = (b.v.hundar[0].z + b.v.hundar[1].z) / 2;
      // Långt bort är de små och växer när man kommer närmare, så att inget dyker upp.
      const nara = Math.min(1, (24 - (z - f.z)) / 6);
      if (!(g.visible = f.z < z + 9 && nara > 0.02)) return;
      g.scale.setScalar(nara);
      const m = frukt.mogen[n], s = m >= 1 ? 1 + Math.sin(t * 3.2 + n) * 0.045 : Math.max(0.001, (m - 0.55) / 0.45) * 0.85;
      bar.visible = m > 0.55;
      bar.scale.setScalar(s * 1.15);
      bar.position.y = 0.92 + (m >= 1 ? Math.sin(t * 2.1 + n) * 0.08 : -0.3 * (1 - s));
      bar.rotation.set(0, t * 0.9 + n, 0.16);
    });
  });
  const puff = [0, 0];
  b.uppdatera.push((_, dt) => frukt.har.forEach((q, i) => {
    if (!q || (puff[i] -= dt) > 0) return;
    // De sista sekunderna blir glittret glesare i två steg, så att man känner att kraften tar slut.
    puff[i] = q.kvar > 2 ? 0.07 : q.kvar > 1 ? 0.18 : 0.36;
    const h = b.v.hundar[i];
    b.puff(h.x + (Math.random() - 0.5) * 0.6, h.y + 0.2 + Math.random() * b.v.typer[i].kropp.hojd, h.z + (Math.random() - 0.5) * 0.6, FRUKTFARG[q.sort], 1, 1.3);
  }));
}
