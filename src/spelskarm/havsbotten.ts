import * as THREE from 'three';
import type { Bana } from '../regler/bana';
import { VRAK } from '../regler/vraket';
import { dimma, farga } from './former';
import { sandfarg } from './havsfarg';

const mjuk = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
/** Avgrunden: bakom det sista revet slutar botten, till höger om vraket och bortom det. Vraket ligger och väger på kanten. 1 är längst ner. */
export const avgrund = (x: number, z: number) => Math.max(mjuk((x - 3.6 + Math.sin(z * 0.8) * 0.7) / 6.5) * mjuk((VRAK.z + 8.5 + Math.sin(x * 0.75) * 0.8 - z) / 5), mjuk((VRAK.z - 6 - z + Math.sin(x * 0.4) * 1.2) / 7));
/** Bottens höjd i bilden. Där hundarna går är den platt, och åt sidorna reser den sig till sluttningar. */
export function bottenhojd(x: number, z: number, halv: number) {
  const ut = Math.max(0, Math.abs(x) - halv - 0.5), knol = Math.sin(z * 0.21 + Math.sign(x)) * 0.8 + Math.sin(z * 0.47 + x * 0.2) * 0.5;
  const kant = ut === 0 ? 0 : Math.min(11, ut * 0.42 + ut * ut * 0.02) * (1 + knol * 0.16) + Math.sin(x * 0.9 + z * 0.6) * Math.min(0.5, ut * 0.1), ner = z < VRAK.z + 12 ? avgrund(x, z) : 0;
  return kant * (1 - ner) - 40 * ner ** 1.3;
}
export function havsbotten(b: Bana, fran: number, till: number) {
  const L = fran - till, RUTOR = 60, rader = Math.round(L / 1.6), g = new THREE.PlaneGeometry(76, L, RUTOR, rader).rotateX(-Math.PI / 2).translate(0, 0, (fran + till) / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, bottenhojd(p.getX(i), p.getZ(i), b.bredd / 2) - 0.01);
  g.computeVertexNormals();
  const form = farga(g, '#ffffff'), m = new THREE.Mesh(form, sandfarg);
  m.receiveShadow = true;
  m.onBeforeRender = (_r, _scen, kam) => {
    // Raderna ligger i ordning bortifrån. Ser kameran längs vägen ritas varken det som är bakom den eller det som dimman har svalt. Tittar den mer nedåt syns lite av det som ligger bakom.
    const e = kam.matrixWorld.elements, rad = (z: number) => Math.max(0, Math.min(rader, ((z - till) / L) * rader)), langs = e[10] > 0.4;
    const bort = langs ? Math.floor(rad(e[14] - dimma.langt.value - 40)) : 0, hit = langs ? Math.ceil(rad(e[14] + 2 + (e[10] > 0.85 ? 0 : Math.max(0, e[13]) + 6))) : rader;
    form.setDrawRange(bort * RUTOR * 6, (hit - bort) * RUTOR * 6);
  };
  return m;
}

/** Fåran efter något tungt som släpas genom sanden mot -z: en mörk ränna med en vall på var sida och en hög framför. Den är målad som sanden, så ingen kant syns. `rita` tar emot hur långt det har släpats. */
export function faran(x0: number, z0: number, langst: number) {
  // Hörnen sitter tätast där rännan möter vallen.
  const HALVA = [0.2, 0.3, 0.37, 0.43, 0.49, 0.56, 0.64, 0.73, 0.83, 0.96, 1.12, 1.35], X = [...HALVA.map((v) => -v).reverse(), 0, ...HALVA], KOL = X.length, RUT = 0.13, BRED = 1.35;
  const g = new THREE.PlaneGeometry(1, 1, KOL - 1, Math.ceil((langst + 2 * BRED) / RUT)), p = g.attributes.position, n = g.attributes.normal, ton = new Float32Array(p.count * 3), m = new THREE.Mesh(g, sandfarg);
  g.setAttribute('color', new THREE.BufferAttribute(ton, 3));
  m.receiveShadow = true;
  m.frustumCulled = false;
  const MORK = new THREE.Color('#9c7350'), c = new THREE.Color(), v = new THREE.Vector3(), SOL = new THREE.Vector3(-0.62, 0.62, 0.48);
  let nu = -1;
  const ute = (x: number, s: number, l: number) => Math.hypot(x, Math.max(0, -s, s - l)) + 0.035 * Math.sin(s * 5.3 + x * 4) + 0.02 * Math.sin(s * 11 - x * 7);
  /** Hur hög vallen är, och hur djup rännan ser ut att vara. */
  const djup = (x: number, s: number, l: number): [number, number] => {
    const k = 0.5 + 0.5 * mjuk(l / 0.6), u = ute(x, s, l), hog = 0.11 + 0.12 * mjuk((s - l + 0.2) / 0.7);
    return [k * hog * (0.85 + 0.25 * Math.sin(s * 3.1 + x)) * Math.exp(-(((u - 0.66) / 0.17) ** 2)), k * (1 - mjuk((u - 0.33) / 0.18))];
  };
  return {
    m,
    rita(l: number) {
      if (Math.abs(l - nu) < 1e-4) return;
      nu = l;
      const e = 0.03, sedd = (x: number, s: number) => { const [h, r] = djup(x, s, l); return h - r * 0.24; };
      for (let i = 0; i < p.count; i++) {
        const x = X[i % KOL], s = langst + BRED - Math.floor(i / KOL) * RUT, [h, r] = djup(x, s, l), u = ute(x, s, l), inne = 1 - mjuk((u - 0.74) / 0.2);
        p.setXYZ(i, x0 + x, -0.01 + 0.02 * (1 - 2 * mjuk((u - 0.9) / 0.3)) + h, z0 - s);
        // Rännan kan inte gå ner i sanden, men ljuset faller som om den gjorde det. Längst ut är allt precis som sanden runt om.
        v.set((sedd(x - e, s) - sedd(x + e, s)) * inne, 2 * e, (sedd(x, s + e) - sedd(x, s - e)) * inne).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
        const mot = (v.dot(SOL) - SOL.y) * 0.9;
        c.set('#ffffff').lerp(MORK, r * 0.85).multiplyScalar(Math.max(0.45, 1 + (mot < 0 ? mot * 0.8 : mot * 0.35))).toArray(ton, i * 3);
      }
      p.needsUpdate = n.needsUpdate = g.attributes.color.needsUpdate = true;
    },
  };
}
