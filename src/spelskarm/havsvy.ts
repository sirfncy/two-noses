import * as THREE from 'three';
import { HUNDAR } from '../karaktarer';
import { skalX, type Bana } from '../regler/bana';
import { havet } from '../regler/havet';
import type { Havsplan } from '../regler/revet';
import { Bubblor } from './bubblor';
import { havsbotten } from './havsbotten';
import { gangspelet } from './gangspel';
import { fiskstim, ljusivattnet, skalbubblor, type Stim } from './havsliv';
import { hyssen } from './hyssvy';
import { korken, spona } from './korken';
import { maneterna } from './maneter';
import { Sandmoln } from './sandmoln';
import { ankaret } from './skoldpadda';
import { jattemusslan, korallporten, snackorna } from './snackor';
import { strommen } from './strom';
import { fonster, Havspensel } from './havsfarg';
import type { Kapitelvy } from './kapitelvy';
import { revblock, vaxtlighet } from './korall';
import { Slangvy } from './slangvy';
import { simstil } from './simstil';
import type { Varldsvy } from './varldsvy';
import { YTAN, type Rev } from '../varldar/korallrevet';

interface Hav { bubblor: Bubblor; moln: Sandmoln; slang: Slangvy | null }
const alla = new WeakMap<Varldsvy, Hav>();

/** Maneter som driver förbi uppe i vattnet: x, höjd, z och storlek. */
const DRIVER = [[-11, 7.4, -158, 0.8], [10.5, 6.2, -163, 0.6], [-9.4, 8.8, -171, 1.1], [11.5, 8.2, -179, 0.9], [-12, 6, -184, 0.55], [-10.5, 7.6, -198, 0.9], [10.8, 9.2, -213, 1], [-11, 6.4, -220, 0.6]] as const;
/** Fiskarna: stim som kretsar över reven och möter hundarna på vägen. */
const STIM: readonly Stim[] = [
  [0, 3.2, -10.5, 3.4, 14, 0.42, '#ffd23f'], [8.4, 3.6, -29, 2.2, 10, 0.5, '#ff8a3c'], [-7, 5.4, -40, 3, 14, 0.4, '#6fd6ff'], [6.5, 4.4, -61, 3, 12, 0.46, '#ff7fa8'],
  [-5, 4.6, -90, 3.2, 14, 0.42, '#ffd23f'], [3, 5.2, -108, 4.4, 14, 0.46, '#ff8a3c'], [-10, 4, -127, 2.4, 12, 0.4, '#6fd6ff'], [5, 5.6, -139, 4, 14, 0.42, '#ffd23f'],
  [9, 4, -166, 2.4, 10, 0.44, '#b48cf2'], [-4, 9.6, -190, 4.6, 14, 0.42, '#ff8a3c'], [-9.5, 3.4, -204, 1.4, 9, 0.42, '#6fd6ff'], [7.5, 5, -222, 3, 12, 0.44, '#ff7fa8'], [2, 4.4, -245, 4, 14, 0.42, '#ffd23f'],
];
/** Där sanden ska vara tom: runt allt som går att göra något med, och runt godiset som ligger på botten. */
function friplats(b: Bana, p: Havsplan) {
  const lista: [number, number, number][] = [
    ...p.spon.map((q): [number, number, number] => [q.x, q.z, 1.2]), ...p.snackor.map((q): [number, number, number] => [q.x, q.z, 3.2]), ...p.lockbeten.map(([x, , z]): [number, number, number] => [x, z, 1.8]),
    ...b.skalar.map((s): [number, number, number] => [skalX(s), s.z, 2.4]), ...b.godis.filter((g) => g.y < 1.6).map((g): [number, number, number] => [g.x, g.z, 1]), ...b.ben.map((q): [number, number, number] => [q.x, q.z, 2]),
    ...(p.propp ? [[p.propp.x, p.propp.z, 4]] : []), ...(p.jatte ? [[p.jatte.x, p.jatte.z, 3.8]] : []), ...(p.spel ? [[p.spel.x, p.spel.z, 4.2]] : []), ...(p.ankare ? [[p.ankare.x, p.ankare.z, 3], [p.ankare.x, p.ankare.till, 3]] : []),
  ] as [number, number, number][];
  return (x: number, z: number) => lista.some(([a, c, r]) => Math.hypot(a - x, c - z) < r) || (!!p.strom && z < p.strom.z0 + 1 && z > p.strom.z1 - 1 && x > 5);
}

/** Bilden av kapitel 4. */
export const havsvy: Kapitelvy = {
  egenLuft: true,
  bygg(vy, b) {
    const bubblor = new Bubblor();
    vy.rot.add(bubblor.g, havsbotten(b, b.zMax + 20, b.zMin - 50));
    const pensel = new Havspensel();
    b.block.forEach((q, n) => 'slag' in q && revblock(q as Rev, n, pensel));
    const hav = havet(vy.v)!;
    vaxtlighet(pensel, b.zMax + 8, b.zMin, b.bredd / 2, b.block, friplats(b, hav.plan));
    pensel.klar(vy);
    const moln = new Sandmoln(), ispona = spona(vy, hav, bubblor);
    vy.rot.add(moln.m);
    vy.uppdatera.push((_, dt) => moln.steg(dt));
    korken(vy, hav, bubblor, moln);
    ankaret(vy, hav, bubblor, moln);
    snackorna(vy, hav, bubblor);
    korallporten(vy, hav);
    const jatte = jattemusslan(vy, hav, bubblor, moln);
    maneterna(vy, hav, bubblor, DRIVER);
    strommen(vy, hav, bubblor);
    gangspelet(vy, hav, bubblor, moln);
    hyssen(vy, hav, bubblor, moln, () => alla.get(vy)?.slang ?? null);
    fiskstim(vy, STIM);
    ljusivattnet(vy, YTAN - 1);
    skalbubblor(vy, YTAN - 2);
    vy.egenplats = (vad, n) => (vad === 'godis' ? ispona(n) : n === hav.plan.jatte?.ben ? jatte.ben() : null);
    alla.set(vy, { bubblor, moln, slang: null });
  },
  block: () => true,
  kamera(v) {
    const [a, b] = v.hundar;
    return { titt: 1.1, y: Math.max(0, Math.min(a.y, b.y)) * 0.6 - 0.9 };
  },
  handelse(vy, h) {
    const q = vy.varld && alla.get(vy.varld);
    if (!q) return;
    if (h.typ === 'hav:simtag' && h.hund !== undefined) q.slang?.puffa(h.hund, 3, 0.085);
    if (h.typ === 'skall' && h.hund !== undefined) q.slang?.puffa(h.hund, 6, 0.12);
  },
  rita(vy, { hundar, kam }, t, dt) {
    const q = alla.get(vy), hav = havet(vy.v);
    if (!q || !hav) return;
    // Var i bilden hundarna är. Det som står i vägen bleknar.
    const p = new THREE.Vector3((hundar[0].f.g.position.x + hundar[1].f.g.position.x) / 2, (hundar[0].f.g.position.y + hundar[1].f.g.position.y) / 2 + 0.6, (hundar[0].f.g.position.z + hundar[1].f.g.position.z) / 2), s = Math.min(2, devicePixelRatio);
    kam.updateMatrixWorld();
    const djup = -p.clone().applyMatrix4(kam.matrixWorldInverse).z;
    p.project(kam);
    fonster.ruta.value.set((p.x * 0.5 + 0.5) * innerWidth * s, (p.y * 0.5 + 0.5) * innerHeight * s, innerHeight * s * 0.42, innerHeight * s * 0.36);
    fonster.djup.value = djup;
    if (!q.slang) vy.rot.add((q.slang = new Slangvy(hundar, HUNDAR, q.bubblor)).g);
    hundar.forEach((h, i) => simstil(h, HUNDAR[i], vy.v.hundar[i], hav.simning.sim[i], t, dt));
    q.slang.rita(hav.simning, t, dt);
    q.bubblor.rita(dt);
  },
};
