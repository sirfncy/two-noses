import * as THREE from 'three';
import { INST } from '../../installningar';
import type { Jakten } from '../../regler/djungel/jakten';
import type { Bilden } from '../kapitelvy';
import { ihop, kantad, pa, slump } from '../former';
import { sten } from '../oken/form';
import { Visare } from '../pilar';
import { mjuk, type Scen } from './del';
import { F, GRON, lavafarg, VULKAN } from './farg';
import { lov, mossten, ormbunke, P, storblad_, type G } from './vaxter';

const N = INST.dino.jakt;
/** En pöl av glöd i ett av spåren, från x0 till x1 och från z0 och framåt. */
interface Pol { x0: number; x1: number; z0: number; langd: number; fro: number }
/** Kanten på en pöl: `u` går ett varv runt, medurs sett uppifrån. Avlång, med uddar. */
function kanten({ x0, x1, z0, langd, fro }: Pol, u: number, ut = 0): [x: number, z: number] {
  const a = u * P * 2, c = Math.cos(a), s = Math.sin(a), k = 0.3, [rx, rz] = [(x1 - x0) / 2 + ut, langd / 2 + ut], ojamn = 1 + 0.06 * Math.sin(a * 5 + fro) + 0.04 * Math.sin(a * 9 + fro * 2);
  // En fyrkant med mycket runda hörn.
  return [(x0 + x1) / 2 + Math.sign(c) * Math.abs(c) ** k * rx * ojamn, z0 - langd / 2 + Math.sign(s) * Math.abs(s) ** k * rz * (2 - ojamn)];
}
/** Var glöden ligger i ett spår: på andra sidan om där det går att springa. */
export function polen(J: Jakten, k: number, n: 0 | 1): Pol {
  const q = J.d.trad[k] as Extract<Jakten['d']['trad'][number], { typ: 'glod' }>, ut = n ? 1 : -1, mitt = J.d.spar[n], [a, b] = q.fritt[n] > 0 ? [-1.2, N.glod.ut - 0.3] : [-N.glod.inat + 0.3, N.sida + 1.1];
  return { x0: mitt + Math.min(a * ut, b * ut), x1: mitt + Math.max(a * ut, b * ut), z0: q.z, langd: q.langd, fro: k * 3 + n };
}
/** Marken längs jakten: glöden som ligger öppen i spåren, pilarna som visar åt vilket håll man ska, och det som växer nära vägen och far förbi. */
export function jaktmark({ vy, fast }: Scen, J: Jakten) {
  const D = J.d, glod = D.trad.flatMap((q, k) => (q.typ === 'glod' ? [k] : []));
  for (const k of glod) {
    const ytor: G[] = [], z = D.trad[k].z;
    for (const n of [0, 1] as const) {
      const p = polen(J, k, n), form = new THREE.Shape();
      for (let i = 0; i <= 48; i++) { const [x, zz] = kanten(p, i / 48); form[i ? 'lineTo' : 'moveTo'](x, z - zz); }
      ytor.push(new THREE.ShapeGeometry(form).rotateX(-P / 2));
      // Skorpan runt om: flata stenflisor som lutar ner mot glöden.
      const antal = Math.round((p.x1 - p.x0 + p.langd) * 1.5);
      for (let i = 0; i < antal; i++) {
        const u = (i + slump(i, k + n) * 0.4) / antal, [x, zz] = kanten(p, u, 0.12), [x2, z2] = kanten(p, u + 0.01, 0.12), b = 0.75 + slump(i, k + 5 + n) * 0.5;
        fast.stort.lagg(kantad(pa(sten(b, 0.17, 0.52, i * 3 + k + n, [VULKAN.mellan, VULKAN.mork], 0.06, 1), 0, -0.03, 0, [0.16, 0, 0])), x, 0, zz, Math.atan2(-(z2 - zz), x2 - x));
      }
    }
    const g = new THREE.Mesh(ihop(ytor.map((y) => { y.deleteAttribute('uv'); return y; })), lavafarg);
    g.position.set(0, 0.045, z);
    vy.rot.add(g);
    vy.bitar.push({ g, z: z - 4, d: 14 });
  }
  // Nära vägen, så att det syns hur fort det går. Inget där träden slår ner, där lianerna hänger eller där glöden ligger.
  const orm = [0, 1, 2].map((n) => ormbunke(1.15 + n * 0.2, n * 5 + 40, 7, n % 2 ? [GRON.gras, GRON.ljus] : ['#57b06a', '#93d06c'])), buske = [0, 1].map((n) => lov(0.8, n * 5 + 12, 0.7)), blad = storblad_(1.3, 44, 5), stenar = [0, 1].map((n) => mossten(0.62, 0.62, n + 60, [VULKAN.mork, VULKAN.mellan, n ? VULKAN.ljus : F.barkmork]));
  for (let i = 0, z = D.start - 5; z > D.trad.at(-1)!.z + 5; i++, z -= 1.45) for (const s of [-1, 1]) {
    const r = (n: number) => slump(i * 2 + +(s > 0) + 300, n), zz = z - r(1) * 0.9, x = s > 0 ? 4.9 + r(2) ** 1.6 * 6 : -8.7 - r(2) * 2.6;
    if (D.trad.some((q, k) => q.typ !== 'gap' && q.typ !== 'glod' && (Math.abs(q.z - zz) < 1.7 || (q.typ === 'lian' && s > 0 && x < 6 && Math.abs(J.knopp(k) - zz) < 1.6)))) continue;
    const val = Math.floor(r(3) * 9), form = val < 5 ? orm[val % 3] : val < 6 ? buske[i % 2] : val < 7 ? blad : stenar[val - 7];
    fast[val < 7 ? 'pynt' : 'stort'].lagg(form.clone(), x, val === 5 ? 0.25 : val < 7 ? 0 : -0.1, zz, r(4) * 6, 0.75 + r(5) * 0.5);
  }
  const pilar = [new Visare('skall'), new Visare('klibb')];
  pilar.forEach((p) => vy.rot.add(p.g));
  let gnista = 0;
  return (bild: Bilden, t: number, dt: number) => {
    const k = J.nasta('glod'), q = D.trad[k], bort = q ? J.z - q.z : 99, nara = k === J.nu && J.lage === 'springer' && q?.typ === 'glod' && bort < N.glod.syns && bort > -q.langd + 1.5;
    pilar.forEach((p, n) => {
      const i = vy.v.hundar.findIndex((_h, m) => vy.v.typer[m].formaga === (n ? 'klibb' : 'skall')), h = bild.hundar[i].f.g.position, w = q?.typ === 'glod' ? J.vidGloden(n, q) : null;
      p.g.position.set(h.x, h.y + (n ? 2.3 : 1.9), h.z);
      p.g.quaternion.copy(bild.kam.quaternion);
      p.rita(t, dt, nara && !!w && J.sida[n] * w.hall < 0.75 * Math.abs(w.vill), w && w.hall < 0 ? P / 2 : -P / 2);
    });
    if (J.lage !== 'springer' || (gnista -= dt) > 0) return;
    gnista = 0.09;
    // Damm från tassarna, och gnistor ur glöden.
    const n = Math.random() < 0.5 ? 0 : 1, h = vy.v.hundar[n];
    if (h.y < 0.05) vy.puff(h.x, 0.12, h.z + 0.5, '#c9b0a0', 1, 1.5);
    if (q && bort < 26) { const p = polen(J, k, n); vy.puff(p.x0 + Math.random() * (p.x1 - p.x0), 0.1, p.z0 - Math.random() * p.langd, Math.random() < 0.6 ? VULKAN.het : VULKAN.glod, 1, 3 * (1 - 0.4 * mjuk(bort, 10, 26))); }
  };
}
