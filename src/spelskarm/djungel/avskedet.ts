import * as THREE from 'three';
import { INST } from '../../installningar';
import { brus } from '../../karaktarer/pals';
import { BORTOM, TOPPEN } from '../../varldar/djungeln';
import { kantad, svarv } from '../former';
import { Samling } from '../kontor/samling';
import { blanda, klam, mjuk, mot, type Del, type Scen } from './del';
import { argt, bage, blink, blunda, rexen, stallben } from './dinos';
import { Tuggben } from './tuggbenet';
import { VULKAN } from './farg';
import { krater } from './himmel';
import { skalv } from './jaktvy';
import { mossten, P } from './vaxter';

/** Klippan ute i lavan, till höger om helikoptern, och när den tittar upp och hoppar upp på den. */
const KLIPPAN = { x: 12, topp: TOPPEN + 2.3, z: -984 - BORTOM }, TITTAR = 0.7, HOPPAR = 2.1, UPPE = 2.85;
/** Benet är i munnen när den kommer, och här släpper den ner det framför sig och ställer foten på det. */
const SLAPPER = [3.5, 3.85, 4.3] as const;
/** När hundarna har ylat svarar den, så här länge. */
const SVARAR = [1.15, 1.45, 2.7, 3.2] as const;
/** Den står snett mot helikoptern, så att man ser hela den från sidan. */
const VRIDEN = -0.95, UPP = new THREE.Vector3(0, 1, 0);

/** Tyrannosaurien har följt efter ända till vulkanen, och nu är den glad igen: den har fått tillbaka sitt tuggben. Den hoppar upp på en klippa med benet i munnen, lägger det under foten, svarar på hundarnas yl med ett rytande och vinkar med sin lilla arm. */
export function avskedet(s: Scen): Del {
  const { vy, d, fast } = s, { heli: R } = d, { x, topp, z } = KLIPPAN, sam = new Samling(0.06), q = rexen(sam), ben = new Tuggben(sam);
  // Klippan är platt där den står, med rundade kanter och några lösa stenar runt foten.
  const hog = topp + 0.5, farg = (px: number, y: number, pz: number) => { const n = brus(px * 0.8 + 3, y * 0.7, pz * 0.8); return y > hog - 0.5 ? VULKAN.ljus : n > 0.58 ? VULKAN.mork : VULKAN.mellan; };
  const klippa = svarv([[6.9, 0], [6.2, hog - 5], [5.7, hog - 3.4], [5.3, hog - 2.3], [5.05, hog - 1.3], [4.7, hog - 0.55], [4.2, hog - 0.12], [3.6, hog - 0.02], [0, hog]], farg, 22), pt = klippa.attributes.position;
  // Knölig runt om, men platt där den står.
  for (let i = 0; i < pt.count; i++) { const px = pt.getX(i), y = pt.getY(i), pz = pt.getZ(i), l = Math.hypot(px, pz), k = l < 3 ? 1 : 1 + (brus(px * 0.55 + 9, y * 0.45, pz * 0.55) - 0.5) * 0.34 * klam((hog + 0.4 - y) / 1.2); pt.setX(i, px * k); pt.setZ(i, pz * k); }
  klippa.computeVertexNormals();
  fast.stort.lagg(kantad(klippa), x, -0.5, z);
  for (const [dx, dz, r] of [[-4.6, 3.6, 1.7], [4.4, 3.9, 1.4], [0.6, 5.4, 1.2]] as const) fast.stort.lagg(mossten(r, hog - 2 - r, Math.round(dx * 3), [VULKAN.mork, VULKAN.mellan, VULKAN.ljus]), x + dx, -0.5, z + dz);
  vy.rot.add(q.g, ben.g);
  sam.bygg(vy, z + 8, 30);
  const del = vy.bitar.at(-1)!.g, mun = new THREE.Vector3(), fot = new THREE.Vector3();
  let yl = 99, klev = 0, gap = 0, ned = 0, sida = 0, upp = 0, ilska = 0, slappt = false;
  return {
    rita(_bild, t, dt) {
      const flyger = R.lage === 'flyger', klar = R.lage === 'hatten' || R.lage === 'framme', T = flyger ? R.tid : klar ? INST.dino.heli.lyfter + (R.lage === 'framme' ? 9 : R.tid) : 0;
      yl += dt;
      q.g.visible = ben.g.visible = T > TITTAR;
      del.visible &&= q.g.visible;
      if (!q.g.visible) return;
      // Först kikar den över kanten, sedan tar den sats och landar så att det dånar.
      const titt = mjuk(T, TITTAR, TITTAR + 0.6), e = klam((T - HOPPAR) / (UPPE - HOPPAR)), hopp = mjuk(e), steg = +(T > TITTAR) + +(T > UPPE);
      if (steg !== klev) { if (steg === 2 && flyger) { skalv.nu = 1; ned = 1; for (const k of [-3, 0, 3]) vy.puff(x + k, topp + 0.3, z + 2.4, '#d9bfa4', 12, 6); } klev = steg; }
      ned = mot(ned, 0, 5, dt);
      // Den böjer sig ner, släpper benet och ställer foten på det.
      const bojd = mjuk(T, SLAPPER[0] - 0.3, SLAPPER[0]) * (1 - mjuk(T, SLAPPER[1], SLAPPER[2])), nere = klam((T - SLAPPER[0]) / 0.22), pa = mjuk(T, SLAPPER[1], SLAPPER[2]);
      const vral = mjuk(yl, SVARAR[0], SVARAR[1]) * (1 - mjuk(yl, SVARAR[2], SVARAR[3])), sats = mjuk(yl, 0.55, SVARAR[0]) * (1 - vral), glad = Math.max(mjuk(yl, 3, 3.6) * +(yl < 90), pa * 0.45 * (1 - vral)), gung = Math.sin(t * 4.4) * glad, luft = Math.sin(e * P);
      q.g.position.set(x + 0.7, blanda(topp - 7.4 + titt * 2.7, topp, hopp) + luft * 1.6, z - (1 - hopp) * 5.2);
      q.g.rotation.y = VRIDEN + Math.sin(t * 0.8) * 0.04;
      const luta = 0.56 + bojd * 0.3 + sats * 0.14 - vral * 0.26 + ned * 0.16;
      q.kropp.position.set(Math.sin(t * 1.1) * 0.05 + gung * 0.12, 3.05 - ned * 0.75 - bojd * 1.1 - sats * 0.25 + vral * 0.1 + Math.sin(t * 1.8) * 0.04 + Math.abs(gung) * 0.1, -1);
      q.kropp.rotation.set(luta, 0, gung * 0.06);
      // Vänster fot kliver fram och upp på benet.
      stallben(q.ben[0], q.kropp, -1.25, 0.36 * pa + Math.sin(pa * P) * 0.7 + luft * 0.7, -0.15 + pa * 1.35 - luft * 0.5, 0.2 * luft - 0.12 * pa, 0.9);
      stallben(q.ben[1], q.kropp, 1.3, luft * 0.7, -0.15 - luft * 0.5, 0.2 * luft, 0.9);
      gap = mot(gap, pa > 0.02 || nere ? vral * (1.05 + Math.sin(t * 27) * 0.05) + glad * 0.34 + (nere && !pa ? 0.5 : 0) : 0.3, 14, dt);
      sida = mot(sida, -0.12 - glad * 0.12 + bojd * 0.1, 5, dt);
      upp = mot(upp, -luta * 0.9 + 0.12 + bojd * 0.55 - vral * 0.34 + sats * 0.3 - glad * 0.06, 9, dt);
      q.huvud.rotation.set(upp + Math.sin(t * 1.8) * 0.03, sida, Math.sin(t * 2.2) * 0.12 * glad + Math.sin(t * 30) * 0.02 * vral);
      q.kake.rotation.x = gap * 0.62;
      ilska = mot(ilska, +(vral > 0.3), 7, dt);
      argt(q.bryn, 0.15, 1 - ilska);
      blunda(q, Math.max(vral * 0.7, blink(t, 0.7, 0)));
      // Den ena armen vinkar, så gott det går.
      q.armar!.forEach((a, i) => a.rotation.set(-0.3 - vral * 0.8 - (i ? 0 : 1.5 * glad), 0, i ? Math.sin(t * 3) * 0.1 : Math.sin(t * 11) * 0.7 * glad));
      const sv = Math.sin(t * (1.8 + glad * 5)) * (0.5 + glad * 1.3), sy = q.kropp.position.y;
      bage(q.svans!, [0, sy - 0.62, -2.75], [0, 0.1, -1.8], [sv, sy + 0.9 + vral * 0.8 + glad * 0.7, -7.2], [-sv * 0.6, 0.2, 2.1], (u) => blanda(0.98, 0.26, mjuk(u)) - Math.max(0, u - 0.9) * 1.6);
      // Tuggbenet: tvärs i munnen tills det släpps, och sedan på klippan under foten.
      q.g.updateMatrixWorld(true);
      if (!nere) slappt = false, ben.iMun(q.kake.localToWorld(mun.set(0, 0.5, 1.75)), q.g.rotation.y, 1, 1, Math.sin(t * 7) * 0.05);
      else {
        fot.set(-1.15, 0.24, 1.75).applyAxisAngle(UPP, VRIDEN).add(q.g.position);
        ben.ligger(blanda(mun.x, fot.x, nere), blanda(mun.y, fot.y, nere * nere), blanda(mun.z, fot.z, nere), VRIDEN + P / 2 + 0.25);
        if (nere >= 1 && !slappt) { slappt = true; if (flyger) vy.puff(fot.x, topp + 0.2, fot.z, '#d9bfa4', 6, 2.5); }
      }
      // Vulkanen svarar på rytandet.
      krater.nu = mot(krater.nu, vral, vral > krater.nu ? 5 : 0.12, dt);
      if (vral > 0.6) skalv.nu = Math.max(skalv.nu, 0.35);
    },
    handelse(_v, h) {
      if (h.typ === 'yl' && R.lage === 'framme') yl = 0;
    },
  };
}
