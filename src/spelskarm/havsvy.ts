import { HUNDAR } from '../karaktarer';
import { havet } from '../regler/havet';
import { Bubblor } from './bubblor';
import { havsbotten } from './havsbotten';
import type { Kapitelvy } from './kapitelvy';
import { Slangvy } from './slangvy';
import { simstil } from './simstil';
import type { Varldsvy } from './varldsvy';

interface Hav { bubblor: Bubblor; slang: Slangvy | null }
const alla = new WeakMap<Varldsvy, Hav>();

/** Bilden av kapitel 4. */
export const havsvy: Kapitelvy = {
  egenLuft: true,
  bygg(vy, b) {
    const bubblor = new Bubblor();
    vy.rot.add(bubblor.g, havsbotten(b, b.zMax + 20, b.zMin - 50));
    alla.set(vy, { bubblor, slang: null });
  },
  kamera(v) {
    const [a, b] = v.hundar, y = (a.y + b.y) / 2;
    void y;
    return { titt: 1.1, y: Math.max(0, Math.min(a.y, b.y)) * 0.6 - 0.9 };
  },
  handelse(vy, h) {
    const q = vy.varld && alla.get(vy.varld);
    if (!q) return;
    if (h.typ === 'hav:simtag' && h.hund !== undefined) q.slang?.puffa(h.hund, 3, 0.085);
    if (h.typ === 'skall' && h.hund !== undefined) q.slang?.puffa(h.hund, 6, 0.12);
  },
  rita(vy, { hundar }, t, dt) {
    const q = alla.get(vy), hav = havet(vy.v);
    if (!q || !hav) return;
    if (!q.slang) vy.rot.add((q.slang = new Slangvy(hundar, HUNDAR, q.bubblor)).g);
    hundar.forEach((h, i) => simstil(h, HUNDAR[i], vy.v.hundar[i], hav.simning.sim[i], t, dt));
    q.slang.rita(hav.simning, t, dt);
    q.bubblor.rita(dt);
  },
};
