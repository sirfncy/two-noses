import * as THREE from 'three';
import { PLOGSTEN, type MaskinLage } from '../regler/maskiner';
import { ihop, pa } from './former';
import { manga } from './gardsdjur';
import { sten } from './klippor';
import type { Varldsvy } from './varldsvy';

/** Hur länge en sten är i luften, och hur högt den flyger. */
const TID = 0.75, HOPP = 1.9;

/** Stenarna i traktorns spår. Plogen slår upp dem en i taget: de far iväg i en båge och blir liggande bredvid kanalen. */
export function plogstenar(vy: Varldsvy, q: MaskinLage) {
  const antal = q.stenar.length;
  if (!antal) return;
  const { r, hojd } = PLOGSTEN, o = new THREE.Object3D(), g = new THREE.Group();
  // Mitten ligger så djupt att bara en låg, rund rygg sticker upp.
  const k = manga(vy, ihop([pa(sten(r, 4, '#c6c0b4'), 0, 0, 0, [0, 0.6, 0], [1.05, 0.72, 0.95])]), antal, 0.045), topp = r * 0.72;
  k.m.frustumCulled = k.k.frustumCulled = false;
  g.add(k.m, k.k);
  vy.rot.add(g);
  const z = q.stenar.map((s) => s.fran[1]), fram = Math.max(...z), bak = Math.min(...z);
  vy.bitar.push({ g, z: (fram + bak) / 2, d: fram - bak + 6 });
  const tid = q.stenar.map((_, n): number => (n < q.lossa ? TID : -1));
  vy.uppdatera.push((_, dt) => {
    q.stenar.forEach(({ fran, till }, n) => {
      if (n < q.lossa && tid[n] < TID) {
        if (tid[n] < 0) {
          tid[n] = 0;
          vy.puff(fran[0], 0.2, fran[1], '#8a5a34', 9, 3.4);
        }
        tid[n] = Math.min(TID, tid[n] + dt);
        if (tid[n] === TID) vy.puff(till[0], 0.1, till[1], '#b98a5a', 5, 1.8);
      }
      const f = Math.max(0, tid[n]) / TID;
      o.position.set(fran[0] + (till[0] - fran[0]) * f, hojd - topp + 4 * HOPP * f * (1 - f), fran[1] + (till[1] - fran[1]) * f);
      o.rotation.set(f * 2 * Math.PI, n * 2.1, 0);
      o.updateMatrix();
      k.m.setMatrixAt(n, o.matrix);
    });
    k.m.instanceMatrix.needsUpdate = true;
  });
}
