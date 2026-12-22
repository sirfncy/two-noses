import * as THREE from 'three';
import type { VippLage } from '../regler/vippa';
import { farga, ihop, malat, pa, sak, slump } from './former';
import { sten } from './klippor';
import { tassmarke } from './ringar';
import type { Varldsvy } from './varldsvy';

/** Gungbrädan: en glasspinne som någon har tappat på en rund sten. En tass i var ände visar var hundarna ska stå. */
export function gungbrada(b: Varldsvy, q: VippLage) {
  const { v } = q, T = 0.2, halv = v.b / 2, rak = v.l - halv;
  // Pinnen är rund i båda ändarna, ljus i kanten och lite rosa där glassen satt.
  const form = new THREE.Shape();
  form.absarc(rak, 0, halv, -Math.PI / 2, Math.PI / 2, false);
  form.absarc(-rak, 0, halv, Math.PI / 2, Math.PI * 1.5, false);
  const pinne = new THREE.ExtrudeGeometry(form, { depth: T - 0.08, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 14, steps: 1 }).rotateX(-Math.PI / 2).translate(0, -T + 0.04, 0);
  const trad = new THREE.Color(), glass = new THREE.Color('#ff9fb8');
  const ytan = new THREE.PlaneGeometry(2 * v.l - 0.16, v.b - 0.12, 60, 12).rotateX(-Math.PI / 2).translate(0, 0.012, 0), p = ytan.attributes.position;
  // Ovansidan är ett eget lager, så att träets ådring kan målas. Hörnen dras in till den runda änden.
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), ut = Math.max(0, Math.abs(x) - rak), max = Math.sqrt(Math.max(0, (halv - 0.06) ** 2 - ut ** 2)); p.setZ(i, (z / (halv - 0.06)) * max); }
  const g = b.lagg(new THREE.Group(), v.x, v.hojd, v.z), brada = sak(ihop([
    farga(pinne, (_x, y) => (y > -0.04 ? '#f2d6a2' : '#d3a869')),
    farga(ytan, (x, _y, z) => {
      const f = Math.sin(z * 26 + Math.sin(x * 1.1) * 1.6 + slump(Math.round(z * 9)) * 2);
      return trad.set(f > 0.72 ? '#dcb87e' : '#f4dcac').lerp(glass, Math.max(0, Math.min(1, (-x * v.sida - v.l * 0.42) * 1.1 + Math.sin(z * 7) * 0.14)) * 0.75);
    }),
  ]), 0.05);
  g.add(brada);
  const tassar = [-1, 1].map((sida) => {
    const m = new THREE.Mesh(tassmarke('alla', 1.7), malat);
    m.position.set(sida * (v.l - 0.62), 0.03, 0);
    brada.add(m);
    return { m, sida };
  });
  // Stenen under når precis upp till brädans undersida.
  const under = pa(sten(0.7, 5, '#b9a797'), 0, 0, 0, [0, 0.4, 0], [1.05, 0.8, 1.3]);
  under.computeBoundingBox();
  b.lagg(sak(under), v.x, v.hojd - T - 0.02 - under.boundingBox!.max.y, v.z);
  let mot = q.mot, darr = 0, lyser = 0;
  b.uppdatera.push((t, dt) => {
    if (q.mot !== mot && q.lut === q.mot) (mot = q.mot), (darr = 1);
    darr = Math.max(0, darr - dt * 2.2);
    // Änden som slår i studsar upp en aning, två gånger.
    g.rotation.z = q.vinkel + mot * Math.abs(Math.sin(darr * 9)) * darr * darr * 0.07;
    const sidor = b.v.hundar.map((h) => q.sida(h)), nara = b.v.hundar.some((h) => Math.hypot(h.x - v.x, h.z - v.z) < 6);
    lyser += ((nara ? 1 : 0) - lyser) * Math.min(1, dt * 5);
    // Den lediga tassen pulserar när någon står på den andra änden: hoppa på här.
    for (const { m, sida } of tassar) {
      const vantar = sidor.some((s) => s === -sida) && !sidor.includes(sida as -1 | 1);
      m.scale.setScalar(1 + lyser * (vantar ? 0.14 + Math.sin(t * 7) * 0.14 : Math.sin(t * 3 + sida) * 0.04));
    }
  });
}
