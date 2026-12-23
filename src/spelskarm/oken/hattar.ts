import * as THREE from 'three';
import { boll, cyl, farga, ihop, kantad, pa, ring, ror, sak, svarv } from '../former';
import type { Hund } from '../hund';
import { darr } from './del';
import { F } from './farg';
import { P, type G } from './form';

/** Det som hundarna får på huvudet i oasen: en fez i någon av tre färger, eller en krans av blommor. */
export const FEZAR = ['#e2413a', '#2f74d6', '#ffc02e'] as const;
/** En fez med tofs. Mitten är där huvudet tar vid. */
export function fez(f: string): G {
  const m = new THREE.Color(f).multiplyScalar(0.72);
  return ihop([
    kantad(svarv([[0.01, 0], [0.225, 0], [0.24, 0.02], [0.185, 0.27], [0.165, 0.29], [0.01, 0.29]], (_x, y) => (y < 0.05 ? m : f), 20)), kantad(pa(ring(0.225, 0.022, F.guld, P * 2, [6, 24]), 0, 0.045, 0, [P / 2, 0, 0]), 0.5),
    kantad(pa(boll(0.03, F.guld, 8), 0, 0.3, 0), 0.5), kantad(ror([[0, 0.31, 0], [0.12, 0.32, 0.02], [0.2, 0.26, 0.05], [0.22, 0.12, 0.06]], 0.013, F.guld, 12, 5), 0.5), kantad(pa(cyl(0.014, 0.05, 0.13, F.guld, 8), 0.222, 0.07, 0.06), 0.6),
  ]);
}
/** Kransen: nio blommor i en ring av blad. */
export function krans(): G {
  const ut: G[] = [kantad(pa(ring(0.23, 0.04, F.blad, P * 2, [6, 26]), 0, 0.03, 0, [P / 2, 0, 0]), 0.7)], farger = [F.rosa, F.vit, F.korall, F.lila];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * P * 2, x = Math.sin(a) * 0.235, z = Math.cos(a) * 0.235, f = farger[i % 4], stor = i % 3 ? 0.8 : 1.1;
    for (let k = 0; k < 5; k++) { const b = (k / 5) * P * 2; ut.push(kantad(pa(boll(0.052 * stor, f, 7), x + Math.cos(a) * Math.sin(b) * 0.055 * stor + Math.sin(a) * 0.03, 0.06 + Math.cos(b) * 0.055 * stor, z - Math.sin(a) * Math.sin(b) * 0.055 * stor + Math.cos(a) * 0.03, [0, a, 0], [1, 1, 0.6]), 0.45)); }
    ut.push(kantad(pa(boll(0.032 * stor, F.guld, 7), x + Math.sin(a) * 0.055, 0.06, z + Math.cos(a) * 0.055), 0.4));
    ut.push(kantad(pa(farga(new THREE.SphereGeometry(0.07, 7, 5), F.bladljus), Math.sin(a + 0.35) * 0.25, 0.035, Math.cos(a + 0.35) * 0.25, [0, a + 0.35, 0.5], [0.45, 0.25, 1]), 0.4));
  }
  return ihop(ut);
}
/** Hjässan mellan öronen, i huvudets eget läge: höjden och hur långt fram den sitter. */
function hjassan(huvud: THREE.Object3D, z0: number, z1: number) {
  const p = ((huvud.children[0] as THREE.Mesh).geometry as THREE.BufferGeometry).attributes.position;
  let y = -9;
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 0.07 && p.getZ(i) > z0 && p.getZ(i) < z1) y = Math.max(y, p.getY(i));
  return y;
}
/** Hattarna på en hund. `val` är vilken den har: 0 är ingen, 1 till 3 en fez och 9 kransen. */
export class Hatten {
  private g = new THREE.Group();
  private delar: THREE.Object3D[];
  constructor(private stor: boolean) {
    this.delar = [...FEZAR.map((f) => sak(fez(f), 0.03)), sak(krans(), 0.025)];
    this.delar.forEach((d) => ((d.visible = false), this.g.add(d)));
  }
  rita(h: Hund, val: number, sedan: number) {
    const f = h.f;
    if (this.g.parent !== f.huvud) {
      const [z0, z1] = this.stor ? [0.22, 0.42] : [0.2, 0.36];
      this.g.position.set(0, hjassan(f.huvud, z0, z1) - 0.035, (z0 + z1) / 2 - 0.02);
      this.g.rotation.x = -0.14;
      f.huvud.add(this.g);
    }
    const nr = val === 9 ? 3 : val - 1, vaxer = Math.min(1, sedan * 6);
    this.delar.forEach((d, i) => (d.visible = i === nr));
    // Den landar med en liten studs. Kransen är vidare och ligger längre ner.
    const s = (nr === 3 ? 1.55 : 1.3) * (this.stor ? 1.08 : 1), k = 1 - darr(sedan, 18, 6) * 0.35;
    this.g.scale.set(s * vaxer * (2 - k), s * vaxer * k, s * vaxer * (2 - k));
  }
}
