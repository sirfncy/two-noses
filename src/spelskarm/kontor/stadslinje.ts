import * as THREE from 'three';
import { klam } from '../../regler/kontor/grund';
import { farga, ihop, pa, slump } from '../former';
import type { Varldsvy } from '../varldsvy';
import type { G } from './form';

/** Staden längst bort, i stället för kullarna: tre lager av målat papper som bleknar bakåt. De följer med kameran som kullarna gör, i samma ritanrop. */
const { abs, sin } = Math, DIS = '#cfdfec', VAGG = ['#e6b195', '#f0d8a9', '#b5cce0', '#dfa3a8', '#f3e6cf', '#c3b6dc'], TAK = ['#b56f60', '#7f8db4', '#a8625a', '#8c7fae'];
const c = new THREE.Color(), d = new THREE.Color();

/** En platt form ur sina hörn. Färgen bleknar neråt, som om diset låg mellan husen. */
function papper(p: [number, number][], farg: string, bort: number, fot: number): G {
  const f = new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), 8);
  return farga(f, (_, y) => c.set(farg).lerp(d.set(DIS), Math.min(1, bort + klam(1 - (y - 1.8) / fot, 0, 1) * (1 - bort))));
}
const ruta = (x: number, y: number, b: number, h: number): [number, number][] => [[x - b / 2, y], [x + b / 2, y], [x + b / 2, y + h], [x - b / 2, y + h]];

function rad(z: number, bort: number, fot: number, fro: number, bred: [number, number], hog: (x: number, s: number) => number, torn: number): G[] {
  const ut: G[] = [], lagg = (p: [number, number][], f: string, fram = 0, b = bort) => ut.push(pa(papper(p, f, b, fot), 0, 0, z + fram));
  let forra = -1;
  for (let x = -150, i = 0; x < 150; i++) {
    const b = bred[0] + slump(i, fro) * (bred[1] - bred[0]), h = hog(x, slump(i, fro + 1)), m = x + b / 2, sort = slump(i, fro + 2);
    let n = Math.floor(slump(i, fro + 3) * VAGG.length);
    if (n === forra) n = (n + 1) % VAGG.length;
    forra = n;
    const tak = TAK[i % TAK.length];
    // Väggen går ner under horisonten. Den delas på mitten, så att den kan blekna neråt.
    lagg(ruta(m, -4, b - 0.12, 4 + h * 0.5), VAGG[n]);
    lagg(ruta(m, h * 0.5, b - 0.12, h * 0.5), VAGG[n]);
    if (sort < 0.42) lagg([[m - b / 2 - 0.15, h], [m + b / 2 + 0.15, h], [m, h + b * 0.42]], tak);
    else if (sort < 0.6) lagg([[m - b / 2, h], [m + b / 2, h], [m + b * 0.3, h + b * 0.3], [m - b * 0.3, h + b * 0.3]], tak);
    else if (sort < 0.78) lagg(ruta(m, h, b * 0.6, 1.1), VAGG[(n + 2) % VAGG.length]), lagg(ruta(m, h + 1.1, b * 0.3, 0.9), tak);
    else lagg(ruta(m, h, b, 0.4), tak);
    // Fönstren: ljusa rader som bara anas.
    const kol = Math.max(2, Math.floor(b / 1.7)), rader = Math.min(3, Math.floor((h - fot * 0.35) / 1.9));
    for (let r = 0; r < rader; r++) for (let k = 0; k < kol; k++) lagg(ruta(m + (k - (kol - 1) / 2) * (b / (kol + 0.35)), h - 1.7 - r * 1.9, 0.62, 0.95), slump(i * 7 + k, r + fro) < 0.3 ? '#fff3c4' : '#8fa9c6', 0.03, Math.min(1, bort + 0.12));
    x += b;
    // Några torn som sticker upp, var och en på sitt sätt.
    if (torn && i > 1 && slump(i, fro + 6) < 1 / torn) {
      const t = 2.6, H = h + 4 + slump(i, fro + 5) * 8;
      lagg(ruta(x + t / 2, 0, t, H * 0.5), VAGG[4]), lagg(ruta(x + t / 2, H * 0.5, t, H * 0.5), VAGG[4]), lagg([[x - 0.3, H], [x + t + 0.3, H], [x + t / 2, H + 5]], TAK[(i >> 1) % 4]);
      // En klocka som är för långt bort för att läsa av.
      lagg(Array.from({ length: 10 }, (_, k): [number, number] => [x + t / 2 + 0.85 * sin(k * 0.6283), H - 1.7 + 0.85 * Math.cos(k * 0.6283)]), '#fffaf0', 0.04), lagg(ruta(x + t / 2, H - 1.75, 0.16, 0.7), '#6f7da3', 0.06);
      x += t;
    }
  }
  return ut;
}

const bytta = new WeakSet<THREE.Object3D>();
/** Kullarna läggs in sist när världen byggs, så de byts vid första bilden, eller när scenen dit byggs. */
export function stadslinjen(vy: Varldsvy) {
  const m = vy.fjarran.children[1] as THREE.Mesh;
  if (bytta.has(m)) return;
  bytta.add(m);
  const berg = papper([[-150, -4], [150, -4], ...Array.from({ length: 101 }, (_, i): [number, number] => { const x = 150 - i * 3; return [x, 15 + sin(x * 0.05) * 5 + sin(x * 0.13 + 1) * 2]; })], '#b7cfe2', 0, 9);
  // Mitt fram är husen lägst, så att himlen är öppen där hundarna flyger.
  const dal = (x: number) => Math.min(1, abs(x) / 70);
  m.geometry.dispose();
  m.geometry = ihop([pa(berg, 0, 0, -124), ...rad(-121, 0.62, 7, 40, [4, 7.5], (x, s) => 7.5 + dal(x) * 3 + s * 6.5, 6), ...rad(-118, 0.42, 5, 60, [4.5, 7], (x, s) => 3.6 + dal(x) * 1.5 + s * 3.4, 0)]);
}
