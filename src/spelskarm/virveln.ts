import * as THREE from 'three';
import { INST } from '../installningar';
import { virveltal } from '../regler/rymd';
import { slump } from './former';
import { Band, klam, mjuk, mot, SKALLJUS, tick, VITT, type Man } from './rymdform';

/** Virveln av stjärnstoft som bär upp den som har ramlat ner i en krater: tre band av ljus i en spiral, smalast längst ner, och glitter som följer med upp. Samma virvel lyfter månbilen. */
const { sin, cos, PI, max, min } = Math, F = INST.rymd.fall, LEDER = 30;
export class Virvel {
  readonly g = new THREE.Group();
  private band = [0, 1, 2].map(() => new Band(LEDER, 0.85, 1.7));
  private leder = Array.from({ length: LEDER }, () => new THREE.Vector3());
  private styrka = 0;
  constructor(private m: Man) {
    this.g.add(...this.band.map((b) => b.m));
    this.g.visible = false;
  }
  /** (x, y, z) är där tassarna är, r hur bred den är där uppe och ner hur långt ner den når. */
  rita(t: number, dt: number, syns: boolean, [x, y, z]: readonly [number, number, number], r: number, ner: number, kam: THREE.Vector3) {
    this.styrka = mot(this.styrka, syns ? 1 : 0, dt, syns ? 9 : 5);
    this.g.visible = this.styrka > 0.02;
    if (!this.g.visible) return;
    const { leder, styrka } = this, h = max(0.4, ner);
    this.band.forEach((b, n) => {
      leder.forEach((p, i) => {
        const f = i / (LEDER - 1), a = f * PI * 2.6 + (n * PI * 2) / 3 - t * 7.5, R = r * (0.16 + 0.84 * f ** 0.8) * (1 + 0.1 * sin(f * 9 - t * 6 + n));
        p.set(x + cos(a) * R + sin(f * 3 - t * 3) * r * 0.16 * (1 - f), y - h * (1 - f) + 0.1, z + sin(a) * R);
      });
      b.satt(leder, (f) => r * 0.13 * (0.35 + 0.65 * sin(klam(f * 1.05) * PI)), (f) => [n === 1 ? SKALLJUS : VITT, styrka * mjuk(f / 0.18) * mjuk((1 - f) / 0.16)], kam);
    });
    if (!syns || !tick(t, dt)) return;
    const k = Math.floor(t * 60);
    for (let i = 0; i < min(3, 1 + r); i++) { const a = slump(k, i) * PI * 2, f = slump(k, i + 5), R = r * (0.25 + 0.8 * f); this.m.gnistor.skicka([x + cos(a) * R, y - h * (1 - f), z + sin(a) * R], [-sin(a) * r * 3, 1.6 + slump(k, i + 9) * 1.4, cos(a) * r * 3], 0.32, i ? VITT : SKALLJUS, 0.7); }
  }
}
/** En var till hundarna. */
export function virvlarna(m: Man) {
  const alla = [0, 1].map(() => new Virvel(m));
  m.vy.rot.add(...alla.map((q) => q.g));
  m.efter.push(({ hundar, kam }, t, dt) => alla.forEach((q, i) => {
    const w = m.r.virvel[i], { x, y, z } = hundar[i].f.g.position, { upp, djup } = w ? virveltal(w) : { upp: -1, djup: 0 };
    q.rita(t, dt, !!w && upp > -0.1 && upp < F.upp * 0.86, [x, y, z], m.r.v.typer[i].kropp.radie * 2.1, min(2.4, y + djup), kam.position);
  }));
}
