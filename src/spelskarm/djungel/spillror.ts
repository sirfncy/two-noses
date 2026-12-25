import * as THREE from 'three';
import { KABIN } from '../../regler/oken/tidsmaskin';
import { DJUNGEL } from '../../varldar/djungeln';
import { cyl, farga, kantad, kontur, malat, pa, ror, svarv } from '../former';
import { Samling } from '../kontor/samling';
import { blanda, klam, type P3 } from '../kameravag';
import { av, fonsterring, kabinfarg, kugg, RUTA, skiva, VAL } from '../oken/tidsmaskin';
import type { Varldsvy } from '../varldsvy';
import type { Del, Scen } from './del';
import { GRON } from './farg';
import { yta } from './mark';
import { P, type G, type V3 } from './vaxter';

/**
 * Det som är kvar bakom starten efter tidsresan: tidsmaskinen som gick i bitar, och det stora bladet som hundarna åkte ner på.
 * Scenen dit flyttar samma former, så att allt ligger där det landade.
 */
const V = THREE.Vector3, { sin, cos } = Math, R = KABIN.r, G0 = KABIN.golv, VAGG = KABIN.vagg;
/** Där tidsmaskinen landar. */
export const NERE = { x: DJUNGEL.hinder[3].x, z: DJUNGEL.hinder[3].z } as const;

interface Bit { o: THREE.Object3D; p: P3; r: P3; om: number }
/** Tidsmaskinen i bitar. `rita(0)` är hel och `rita(1)` är en hög. */
export class Vrak {
  readonly g = new THREE.Group();
  private bitar: Bit[] = [];
  constructor(vy: Varldsvy) {
    const S = new Samling(0.04), bit = (g: G[], p: P3, r: P3, om: number, hem: P3 = [0, 0, 0]) => {
      // Varje bit vrids runt sin egen mitt.
      const o = S.sak(g.map((q) => q.translate(-hem[0], -hem[1], -hem[2])));
      o.userData.hem = hem;
      this.g.add(o);
      this.bitar.push({ o, p, r, om });
    };
    // Golvet med foten ligger kvar.
    bit([av(2, svarv([[R - 0.14, 0], [R + 0.12, 0], [R + 0.12, 0.16], [R + 0.04, 0.22], [R + 0.03, G0 + 0.03], [R - 0.12, G0 + 0.03]], (_x, y) => (y > 0.18 ? '#ffdf8c' : '#b9782a'), 40)), av(1, pa(farga(new THREE.CircleGeometry(R - 0.1, 40).rotateX(-P / 2), VAL), 0, G0, 0), 0)], [0, -0.12, 0], [0.05, 0, -0.06], 0);
    // Väggarna faller utåt, en efter en, runt om.
    for (let k = 0; k < 8; k++) {
      const a = (k * P) / 4, hem: P3 = [sin(a) * R, G0, cos(a) * R], vagg: G[] = skiva(a, 0.362, G0 - 0.02, VAGG, R, R - 0.1, RUTA.y, RUTA.r, k % 2 ? VAL : '#a8653a', '#c98a55').map((g) => av(1, g, 0));
      vagg.push(av(2, fonsterring(a, R - 0.05, RUTA.y, RUTA.r + 0.02, 0.085)));
      const b = a + P / 8;
      vagg.push(av(2, pa(cyl(0.085, 0.095, VAGG - G0, '#f3b545', 10), sin(b) * (R - 0.02), (VAGG + G0) / 2, cos(b) * (R - 0.02))));
      const faller = k % 3 === 1 ? 0.55 : 1.42 + 0.06 * (k % 2), u = k % 3 === 1 ? 0.1 : 0.25;
      bit(vagg, [sin(a) * u, -0.2, cos(a) * u], [cos(a) * faller, 0, -sin(a) * faller], 0.12 + ((k * 3) % 8) * 0.045, hem);
    }
    // Taket ramlar rakt ner på timglaset och lägger sig på sned.
    const kupol: [number, number][] = [[R + 0.12, 3.03], [R + 0.03, 3.16], [2.06, 3.38], [1.72, 3.55], [1.36, 3.68], [1.12, 3.75]];
    bit([av(4, svarv(kupol, '#3a66c9', 40), 0.6), av(2, svarv([[R - 0.14, VAGG - 0.06], [R + 0.08, VAGG - 0.06], [R + 0.2, VAGG + 0.03], [R + 0.2, VAGG + 0.09], [R + 0.08, VAGG + 0.12]], '#ffdf8c', 40), 0.7), av(2, svarv([[1.1, 3.72], [1.18, 3.74], [1.18, KABIN.topp - 0.04], [1.12, KABIN.topp], [0.01, KABIN.topp]], '#f3b545', 26))], [0.5, -2.05, 0.35], [0.3, 0.2, -0.24], 0, [0, VAGG, 0]);
    // Två kugghjul rullar i väg och lägger sig, och fjädern står och dallrar.
    for (const [r, n, x, z, om] of [[0.46, 12, 2.9, 1.5, 0.3], [0.32, 9, -1.4, -3.1, 0.42]] as const) bit([av(2, kugg(r, n, '#f3b545'))], [x, -0.88, z], [-P / 2 + 0.1, 0, 0.5], om, [0, 1, 0]);
    bit([av(2, ror(Array.from({ length: 34 }, (_, i): V3 => [cos(i * 0.9) * 0.26, i * 0.035, sin(i * 0.9) * 0.26]), 0.045, '#ffdf8c', 90, 6), 0.7)], [1.5, -1.95, 2.75], [0.2, 0, -0.16], 0.5, [0, 2, 0]);
    this.g.position.set(NERE.x, yta(NERE.x, NERE.z), NERE.z);
    this.g.rotation.y = 0.35;
    vy.rot.add(this.g);
    S.bygg(vy, NERE.z, 8, { material: kabinfarg, kontur: (b) => kontur(b), iris: { value: new THREE.Vector4() } });
    this.rita(1);
  }
  /** `f` går från hel (0) till hög (1). Varje bit faller fortare och fortare och studsar en gång. */
  rita(f: number) {
    for (const { o, p, r, om } of this.bitar) {
      const u = klam((f - om) / (1 - 0.6)), fall = u < 0.72 ? (u / 0.72) ** 2 : 1 - 0.1 * sin(((u - 0.72) / 0.28) * P), hem = o.userData.hem as P3;
      o.position.set(hem[0] + p[0] * fall, hem[1] + p[1] * fall, hem[2] + p[2] * fall);
      o.rotation.set(r[0] * fall, r[1] * fall, r[2] * fall, 'YXZ');
    }
  }
}

/** Bladet: mittnerven när det är böjt som en rutschkana, och när det har rest sig igen. Roten sitter utanför banan. */
export const KANA: P3[] = [[10.6, 7.3, 13.4], [9.4, 6.5, 12], [7.9, 5.15, 10.6], [6.2, 3.55, 9.3], [4.5, 2.05, 8.2], [2.9, 0.9, 7.2], [1.5, 0.25, 6.35]];
const REST: P3[] = [[14, 7.4, 13.9], [13.5, 9, 13.4], [12.8, 10.4, 12.6], [11.8, 11.3, 11.6], [10.6, 11.6, 10.6], [9.4, 11.2, 9.7], [8.6, 10.3, 9]];
const LANGS = 26, TVARS = 8, BREDD = 1.75;
export class Blad {
  readonly g = new THREE.Group();
  private geo = new THREE.BufferGeometry();
  private stjalk: THREE.Mesh[] = [];
  private forr = -1;
  private lage: Float32Array;
  constructor(vy: Varldsvy) {
    const n = (LANGS + 1) * (TVARS + 1), i: number[] = [], f = new Float32Array(n * 2 * 3), c = new THREE.Color(), W = TVARS + 1;
    this.lage = new Float32Array(n * 2 * 3);
    for (let a = 0; a <= LANGS; a++) for (let b = 0; b <= TVARS; b++) {
      const u = b / TVARS * 2 - 1, nerv = Math.abs(u) < 0.01 || (a % 4 === 0 && b % TVARS !== 0);
      c.set(nerv ? GRON.ljus : Math.abs(u) > 0.7 ? GRON.gras : '#6fbf4e').toArray(f, (a * W + b) * 3);
      c.set(nerv ? GRON.mellan : '#3f9150').toArray(f, (n + a * W + b) * 3);
      if (a < LANGS && b < TVARS) { const q = a * W + b; i.push(q, q + W, q + 1, q + 1, q + W, q + W + 1, n + q, n + q + 1, n + q + W, n + q + 1, n + q + W + 1, n + q + W); }
      // Kanten runt om håller ihop ovansidan och undersidan.
      if (a < LANGS && (b === 0 || b === TVARS)) { const q = a * W + b, r = q + W; if (b) i.push(q, r, n + q, r, n + r, n + q); else i.push(q, n + q, r, r, n + q, n + r); }
    }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.lage, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('color', new THREE.BufferAttribute(f, 3));
    this.geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('kontur', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setIndex(i);
    const m = new THREE.Mesh(this.geo, malat), k = new THREE.Mesh(this.geo, kontur(0.05));
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = k.frustumCulled = false;
    k.userData.kontur = true;
    // Stjälken böjer sig med bladet: en tjock pinne i fyra leder.
    const led = kantad(pa(cyl(0.2, 0.26, 1, GRON.mellan, 10), 0, 0.5, 0));
    for (let q = 0; q < 6; q++) { const o = new THREE.Mesh(led, malat), kant = new THREE.Mesh(led, kontur(0.05)); kant.userData.kontur = true; o.add(kant); o.castShadow = true; this.stjalk.push(o); this.g.add(o); }
    this.g.add(m, k);
    vy.rot.add(this.g);
    vy.bitar.push({ g: this.g, z: 12, d: 12 });
    this.rita(1);
  }
  /** `f` är 0 när bladet är en rutschkana och 1 när det har rest sig. `tung` trycker ner det på mitten. */
  rita(f: number, tung = 0) {
    const nu = f * 100 + tung;
    if (nu === this.forr) return;
    this.forr = nu;
    const k = new THREE.CatmullRomCurve3(KANA.map((p, i) => new V(...p).lerp(new V(...REST[i]), f)), false, 'centripetal'), n = (LANGS + 1) * (TVARS + 1), W = TVARS + 1;
    for (let a = 0; a <= LANGS; a++) {
      const u = a / LANGS, p = k.getPoint(u), fram = k.getTangent(u), sida = new V(0, 1, 0).cross(fram);
      if (sida.lengthSq() < 0.01) sida.set(0, 0, 1);
      sida.normalize();
      const upp = fram.clone().cross(sida).normalize(), b = BREDD * (0.12 + sin(Math.min(1, u * 1.06 + 0.02) ** 0.8 * P) ** 0.6 * 0.95) * (u > 0.97 ? 0.7 : 1);
      p.y -= tung * sin(u * P);
      for (let c = 0; c <= TVARS; c++) {
        const v = (c / TVARS) * 2 - 1, q = p.clone().addScaledVector(sida, v * b).addScaledVector(upp, 0.34 * v * v * b * (1 - f * 0.4) + 0.06);
        // Bladet ligger aldrig under marken.
        q.toArray(this.lage, (a * W + c) * 3);
        q.addScaledVector(upp, -0.09).toArray(this.lage, (n + a * W + c) * 3);
      }
    }
    const { position, normal, kontur: linje } = this.geo.attributes as Record<string, THREE.BufferAttribute>;
    this.geo.computeVertexNormals();
    (linje.array as Float32Array).set(normal.array as Float32Array);
    position.needsUpdate = normal.needsUpdate = linje.needsUpdate = true;
    // Från roten i marken upp till bladets fäste.
    const rot = new V(16.4, yta(16.4, 15.4) - 0.3, 15.4), topp = k.getPoint(0.03), bag = new THREE.CatmullRomCurve3([rot, new V(blanda(15.6, 15.8, f), blanda(4.4, 4.2, f), 15.2), new V(blanda(13.4, 15, f), blanda(6.9, 6, f), 14.5), topp]);
    this.stjalk.forEach((o, i) => {
      const a = bag.getPoint(i / 6), b = bag.getPoint((i + 1.12) / 6 > 1 ? 1 : (i + 1.12) / 6);
      o.position.copy(a);
      o.quaternion.setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize());
      o.scale.set(1 - i * 0.09, a.distanceTo(b), 1 - i * 0.09);
    });
  }
}
export let vraket: Vrak, bladet: Blad;
export function spillror({ vy }: Scen): Del {
  vraket = new Vrak(vy);
  bladet = new Blad(vy);
  return {};
}
