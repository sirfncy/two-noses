import * as THREE from 'three';
import { boll, brada, ihop, pa, piller, sak } from '../former';
import { mot, type Del, type Scen } from './del';
import { K, P, type G } from './form';
import { Stel } from './stel';

/** Så syns krafterna på hundarna. Tre kaffebönor eller tre kopior kretsar runt hunden, och en i taget försvinner när kraften tonar ut. Den som har druckit kaffe drar dessutom strimmor efter sig. */
const { sin, cos } = Math, STRIMMOR = 7;
const bona = (): G => ihop([pa(boll(0.13, '#7a4526', 12), 0, 0, 0, [0, 0, 0], [1, 1.35, 0.8]), pa(piller(0.018, 0.2, '#3f2414'), 0, 0, 0.1)]);
const kopia = (): G => ihop([brada(0.3, 0.4, 0.02, '#fffdf6'), ...[0.1, 0.02, -0.06].map((y) => pa(brada(0.18, 0.025, 0.026, '#8fb4d6'), 0, y, 0)), pa(boll(0.04, K.mint, 7), 0, -0.13, 0.01)]);

export function krafterna({ vy, k }: Scen): Del {
  // Alltid nära hundarna, så de hör inte till något stycke av banan.
  const smatt = new Stel(null, [0, 1].flatMap(() => [bona(), bona(), bona(), kopia(), kopia(), kopia()]), 0, 1, 0.025);
  const strimma = sak(piller(0.09, 1, '#e8b566'), 0), form = (strimma.children[0] as THREE.Mesh).geometry, m = new THREE.InstancedMesh(form, new THREE.MeshBasicMaterial({ color: '#f0c27a', transparent: true, opacity: 0.75, depthWrite: false }), STRIMMOR * 2);
  m.frustumCulled = false;
  vy.rot.add(smatt.g, m);
  const o = new THREE.Object3D(), syns = new Float32Array(12), drag = [0, 1].map(() => new THREE.Vector2());
  return { rita(bild, t, dt) {
    let nagot = false;
    vy.v.hundar.forEach((h, i) => {
      const hojd = vy.v.typer[i].kropp.hojd, r = vy.v.typer[i].kropp.radie + 0.42, fart = Math.hypot(h.vx, h.vz), g = bild.hundar[i].f.g.position;
      const steg = [k.krafter.steget(k.krafter.kaffe[i as 0 | 1]) * 3, k.krafter.steget(k.krafter.kopia[i as 0 | 1]) * 3];
      for (const slag of [0, 1]) for (let n = 0; n < 3; n++) {
        const j = i * 6 + slag * 3 + n, a = t * (slag ? 2.2 : 3.4) * (slag ? -1 : 1) + (n * P * 2) / 3;
        syns[j] += (+(n < Math.round(steg[slag])) - syns[j]) * Math.min(1, dt * 7);
        nagot ||= syns[j] > 0.02;
        smatt.stall(j, [g.x + sin(a) * r, g.y + hojd * (slag ? 0.95 : 0.62) + sin(t * 3 + n * 2) * 0.08, g.z + cos(a) * r], [0.2, a, sin(t * 2 + n) * 0.4], [syns[j], syns[j], syns[j]].map((q) => Math.max(0.001, q)) as [number, number, number]);
      }
      // Strimmorna växer fram med farten, annars blinkar de till när hunden flyttas av något annat.
      const kraft = steg[0] / 3 / Math.max(8, fart), d = drag[i];
      d.set(mot(d.x, h.vx * kraft, 8, dt), mot(d.y, h.vz * kraft, 8, dt));
      const styrka = d.length(), vx = d.x / (styrka || 1), vz = d.y / (styrka || 1);
      for (let n = 0; n < STRIMMOR; n++) {
        const f = (t * 3.2 + n / STRIMMOR) % 1, sida = ((n * 0.62) % 1) - 0.5;
        o.position.set(g.x - vx * (0.5 + f * 2) - vz * sida * r * 1.7, g.y + 0.16 + ((n * 0.37) % 1) * hojd * 0.85 + h.vy * -0.03 * f, g.z - vz * (0.5 + f * 2) + vx * sida * r * 1.7);
        o.rotation.set(0, Math.atan2(vx, vz), 0);
        o.rotateX(P / 2);
        o.scale.set(1, 0.9, 1).multiplyScalar(Math.max(0.0001, styrka * sin(f * P)));
        o.updateMatrix();
        m.setMatrixAt(i * STRIMMOR + n, o.matrix);
      }
      nagot ||= steg[0] > 0 || styrka > 0.02;
    });
    smatt.g.visible = m.visible = nagot;
    if (!nagot) return;
    m.instanceMatrix.needsUpdate = true;
    smatt.klart();
  } };
}
