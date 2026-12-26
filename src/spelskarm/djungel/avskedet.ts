import { brus } from '../../karaktarer/pals';
import { JAKTEN, TOPPEN } from '../../varldar/djungeln';
import { kantad, svarv } from '../former';
import { Samling } from '../kontor/samling';
import { blanda, klam, mjuk, mot, type Del, type Scen } from './del';
import { bage, blink, blunda, rexen, stallben } from './dinos';
import { VULKAN } from './farg';
import { krater } from './himmel';
import { skalv } from './jaktvy';
import { mossten, P } from './vaxter';

/** Klippan ute i lavan, till höger om helikoptern, och när den tittar upp och hoppar upp på den. */
const KLIPPAN = { x: 12, topp: TOPPEN + 2.3, z: -984 - JAKTEN }, TITTAR = 0.7, HOPPAR = 2.1, UPPE = 2.85;
/** När hundarna har ylat svarar den, så här länge. */
const SVARAR = [1.15, 1.45, 2.7, 3.2] as const;

/** Tyrannosaurien har följt efter ända till vulkanen. Den klättrar upp på en klippa, svarar på hundarnas yl med ett rytande och vinkar med sina små armar. */
export function avskedet(s: Scen): Del {
  const { vy, d, fast } = s, { heli: R } = d, { x, topp, z } = KLIPPAN, sam = new Samling(0.06), q = rexen(sam);
  // Klippan är platt där den står, med rundade kanter och några lösa stenar runt foten.
  const hog = topp + 0.5, farg = (px: number, y: number, pz: number) => { const n = brus(px * 0.8 + 3, y * 0.7, pz * 0.8); return y > hog - 0.5 ? VULKAN.ljus : n > 0.58 ? VULKAN.mork : VULKAN.mellan; };
  fast.stort.lagg(kantad(svarv([[6.6, 0], [5.9, hog - 5], [5.1, hog - 2.4], [4.4, hog - 0.7], [3.7, hog - 0.05], [0, hog]], farg, 11)), x, -0.5, z);
  for (const [dx, dz, r] of [[-4.6, 3.6, 1.7], [4.4, 3.9, 1.4], [0.6, 5.4, 1.2]] as const) fast.stort.lagg(mossten(r, hog - 2 - r, Math.round(dx * 3), [VULKAN.mork, VULKAN.mellan, VULKAN.ljus]), x + dx, -0.5, z + dz);
  vy.rot.add(q.g);
  sam.bygg(vy, z + 8, 30);
  const del = vy.bitar.at(-1)!.g;
  let yl = 99, klev = 0, gap = 0, ned = 0, sida = 0;
  return {
    rita(_bild, t, dt) {
      const flyger = R.lage === 'flyger', klar = R.lage === 'hatten' || R.lage === 'framme', T = flyger ? R.tid : klar ? 9 : 0;
      yl += dt;
      q.g.visible = T > TITTAR;
      del.visible &&= q.g.visible;
      if (!q.g.visible) return;
      // Först kikar den över kanten, sedan tar den sats och landar så att det dånar.
      const titt = mjuk(T, TITTAR, TITTAR + 0.6), e = klam((T - HOPPAR) / (UPPE - HOPPAR)), upp = mjuk(e), steg = +(T > TITTAR) + +(T > UPPE);
      if (steg !== klev) { if (steg === 2 && flyger) { skalv.nu = 1; ned = 1; for (const k of [-3, 0, 3]) vy.puff(x + k, topp + 0.3, z + 2.4, '#d9bfa4', 12, 6); } klev = steg; }
      ned = mot(ned, 0, 5, dt);
      const vral = mjuk(yl, SVARAR[0], SVARAR[1]) * (1 - mjuk(yl, SVARAR[2], SVARAR[3])), glad = mjuk(yl, 3, 3.6), studs = glad * Math.abs(Math.sin(t * 4.4)) * 0.28;
      q.g.position.set(x, blanda(topp - 7.4 + titt * 2.7, topp, upp) + Math.sin(e * P) * 1.6 + studs, z - (1 - upp) * 5.2);
      q.g.rotation.y = -0.62 + Math.sin(t * 0.8) * 0.05;
      const luft = Math.sin(e * P), kx = Math.sin(t * 1.1) * 0.08 * (1 - vral);
      q.kropp.position.set(kx, 3.35 - ned * 0.7 - vral * 0.12 + Math.sin(t * 1.8) * 0.05, -0.2);
      q.kropp.rotation.set(0.1 - vral * 0.34 + ned * 0.2, 0, Math.sin(t * 4.4) * 0.06 * glad);
      q.ben.forEach((b, i) => stallben(b, q.kropp, (i ? -1 : 1) * 1.35, luft * 0.7 - studs * 0.4, 0.3 - luft * 0.5, 0.2, 0.9));
      gap = mot(gap, vral * (0.95 + Math.sin(t * 27) * 0.05) + glad * 0.22, 14, dt);
      sida = mot(sida, -0.22 - glad * 0.1, 5, dt);
      q.huvud.rotation.set(0.1 - vral * 0.24 + Math.sin(t * 1.8) * 0.03, sida, Math.sin(t * 2.2) * 0.13 * glad + Math.sin(t * 30) * 0.02 * vral);
      q.kake.rotation.x = gap * 0.62;
      blunda(q, Math.max(vral * 0.85, blink(t, 0.7, 0.05), glad * 0.45));
      // Den ena armen vinkar, så gott det går.
      q.armar!.forEach((a, i) => a.rotation.set(-0.3 - vral * 0.8 - (i ? 1.3 * glad : 0), 0, i ? Math.sin(t * 11) * 0.6 * glad : Math.sin(t * 3) * 0.1));
      bage(q.svans!, [0, 2.7, -2.4], [0, -0.3, -2.4], [Math.sin(t * (2 + glad * 4)) * (0.9 + glad), 1.5 + vral * 1.4 + glad * 0.6, -6.6], [0, 0.4 + glad, 2.2], (u) => blanda(0.95, 0.12, u));
      // Vulkanen svarar på rytandet.
      krater.nu = mot(krater.nu, vral, vral > krater.nu ? 5 : 0.12, dt);
      if (vral > 0.6) skalv.nu = Math.max(skalv.nu, 0.35);
    },
    handelse(_v, h) {
      if (h.typ === 'yl' && R.lage === 'framme') yl = 0;
    },
  };
}
