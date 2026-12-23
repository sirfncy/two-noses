import * as THREE from 'three';
import { HUNDAR } from '../karaktarer';
import { INST } from '../installningar';
import { skalX, type Bana } from '../regler/bana';
import { havet } from '../regler/havet';
import type { Havsplan } from '../regler/revet';
import { Bubblor } from './bubblor';
import { havsbotten } from './havsbotten';
import { gangspelet } from './gangspel';
import { BRYGGA } from './gryning';
import { fiskstim, ljusivattnet, skalbubblor, type Stim } from './havsliv';
import { glaslyft, Havsbrus, havsljud } from './havsljud';
import { hyssen } from './hyssvy';
import { korken, spona } from './korken';
import { maneterna } from './maneter';
import { Sandmoln } from './sandmoln';
import { ankaret } from './skoldpadda';
import { jattemusslan, korallporten, snackorna } from './snackor';
import { strommen } from './strom';
import { ballongfisken } from './ballongvy';
import { batform, roddbaten } from './batvy';
import { Fard } from './fard';
import { sak } from './former';
import { fonster, Havspensel, ihav } from './havsfarg';
import type { Bilden, Kapitelvy } from './kapitelvy';
import { revblock, vaxtlighet } from './korall';
import { Slangvy } from './slangvy';
import { klippan } from './klippan';
import { simstil } from './simstil';
import type { Varldsvy } from './varldsvy';
import { VRAK } from '../regler/vraket';
import { BANK, BORDET, YTAN, type Rev } from '../varldar/korallrevet';
import { paraplyet, Ytan } from './ytan';

/** En scen som spelas i kapitlets egen värld. Den får sista ordet om bilden. */
export interface Havsscen { rita(bild: Bilden, hav: Hav, dt: number): void }
export interface Hav { brus: Havsbrus; bubblor: Bubblor; moln: Sandmoln; slang: Slangvy | null; fard: Fard | null; ytan: Ytan | null; havet: { visa(v: boolean): void }; scen: Havsscen | null }
const alla = new WeakMap<Varldsvy, Hav>();
/** Allt som rör sig i kapitlets bild, för scenen som leder dit. */
export const havsbild = (vy: Varldsvy) => alla.get(vy);

/** Maneter som driver förbi uppe i vattnet: x, höjd, z och storlek. */
const DRIVER = [[-11, 7.4, -158, 0.8], [10.5, 6.2, -163, 0.6], [-9.4, 8.8, -171, 1.1], [11.5, 8.2, -179, 0.9], [-12, 6, -184, 0.55], [-10.5, 7.6, -198, 0.9], [10.8, 9.2, -213, 1], [-11, 6.4, -220, 0.6]] as const;
/** Fiskarna: stim som kretsar över reven och möter hundarna på vägen. */
const STIM: readonly Stim[] = [
  [0, 3.2, -10.5, 3.4, 14, 0.42, '#ffd23f'], [8.4, 3.6, -29, 2.2, 10, 0.5, '#ff8a3c'], [-7, 5.4, -40, 3, 14, 0.4, '#6fd6ff'], [6.5, 4.4, -61, 3, 12, 0.46, '#ff7fa8'],
  [-5, 4.6, -90, 3.2, 14, 0.42, '#ffd23f'], [3, 5.2, -108, 4.4, 14, 0.46, '#ff8a3c'], [-10, 4, -127, 2.4, 12, 0.4, '#6fd6ff'], [5, 5.6, -139, 4, 14, 0.42, '#ffd23f'],
  [9, 4, -166, 2.4, 10, 0.44, '#b48cf2'], [-4, 9.6, -190, 4.6, 14, 0.42, '#ff8a3c'], [-9.5, 3.4, -204, 1.4, 9, 0.42, '#6fd6ff'], [7.5, 5, -222, 3, 12, 0.44, '#ff7fa8'], [2, 4.4, -245, 4, 14, 0.42, '#ffd23f'],
  // Två ringar av fiskar som hundarna sjunker igenom på vägen ner.
  [0.4, 13.6, 4.4, 4.4, 16, 0.5, '#ffd23f'], [-0.6, 7.6, 1.6, 5.4, 14, 0.44, '#ff8a3c'],
  [-20, 15, -271, 3, 14, 0.5, '#ff8a3c'], [5, 16.5, -277, 4, 14, 0.46, '#ffd23f'],
];
/** Där sanden ska vara tom: runt allt som går att göra något med, och runt godiset som ligger på botten. */
function friplats(b: Bana, p: Havsplan) {
  const lista: [number, number, number][] = [
    [BORDET.x, BORDET.z, 5.6], ...p.spon.map((q): [number, number, number] => [q.x, q.z, 1.2]), ...p.snackor.map((q): [number, number, number] => [q.x, q.z, 3.2]), ...p.lockbeten.map(([x, , z]): [number, number, number] => [x, z, 1.8]),
    ...b.skalar.map((s): [number, number, number] => [skalX(s), s.z, 2.4]), ...b.godis.filter((g) => g.y < 1.6).map((g): [number, number, number] => [g.x, g.z, 1]), ...b.ben.map((q): [number, number, number] => [q.x, q.z, 2]),
    ...(p.propp ? [[p.propp.x, p.propp.z, 4]] : []), ...(p.bat ? [[p.bat.x - p.bat.ut, p.bat.z + 1.7, 2], [p.bat.x + p.bat.ut, p.bat.z + 1.7, 2], [p.bat.x, p.bat.z, 3]] : []), ...(p.ballong ? [[p.ballong.x, p.ballong.z, 3.6]] : []), ...(p.hyss?.krabbor.map((q) => [q.x, q.z, 1.6]) ?? []), ...(p.hyss?.tang.map((q) => [q.x, q.z, 1.4]) ?? []), ...(p.jatte ? [[p.jatte.x, p.jatte.z, 3.8]] : []), ...(p.spel ? [[p.spel.x, p.spel.z, 4.2]] : []), ...(p.ankare ? [[p.ankare.x, p.ankare.z, 3], [p.ankare.x, p.ankare.till, 3]] : []),
  ] as [number, number, number][];
  return (x: number, z: number) => lista.some(([a, c, r]) => Math.hypot(a - x, c - z) < r) || (!!p.strom && z < p.strom.z0 + 1 && z > p.strom.z1 - 1 && x > 5) || (Math.abs(z - VRAK.z) < 4 && Math.abs(x) < 18);
}

/** Bilden av kapitel 4. */
export const havsvy: Kapitelvy = {
  egenLuft: true,
  bygg(vy, b) {
    const bubblor = new Bubblor();
    bubblor.tak = YTAN - 0.1;
    vy.rot.add(bubblor.g, havsbotten(b, b.zMax + 20, b.zMin - 50));
    const pensel = new Havspensel();
    b.block.forEach((q, n) => 'slag' in q && !(q.x === BORDET.x && q.z === BORDET.z) && revblock(q as Rev, n, pensel));
    const hav = havet(vy.v)!;
    vaxtlighet(pensel, b.zMax + 8, b.zMin, b.bredd / 2, b.block, friplats(b, hav.plan));
    klippan(pensel);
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
    const ljus = ljusivattnet(vy, YTAN - 1);
    roddbaten(vy, hav, bubblor, moln);
    ballongfisken(vy, hav, bubblor);
    skalbubblor(vy, YTAN - 2);
    const fard = hav.ubat ? new Fard(vy, hav, bubblor, moln) : null, plan = hav.ubat?.plan;
    // Godiset och benen som kapitlet självt delar ut: i klockorna, i musslan, i vraket och på vägen upp.
    vy.egenplats = (vad, n) => {
      if (vad === 'ben') return n === hav.plan.jatte?.ben ? jatte.ben() : fard && n === plan?.ben && fard.blackfisken.synlig ? [fard.blackfisken.ben.x, fard.blackfisken.ben.y, fard.blackfisken.ben.z] : null;
      const i = plan?.godis.find((q) => q.n === n), l = plan?.luftgodis.find((q) => q.n === n);
      if (i) return hav.ubat!.fas === 'upp' || hav.ubat!.framme ? null : [...hav.ubat!.ut(i.u, i.v), VRAK.z];
      return l ? [l.x, l.y, l.z] : ispona(n);
    };
    // Roddbåten från öppningen har flutit upp och guppar vid sandbanken.
    const bat = new THREE.Group(), form = ihav(sak(batform(), 0.045), 0.045);
    form.position.y = -0.42;
    bat.add(form);
    bat.position.set(-6.8, YTAN, -282.6);
    bat.rotation.order = 'YXZ';
    bat.rotation.y = 0.38;
    alla.set(vy, { brus: new Havsbrus(), bubblor, moln, slang: null, fard, ytan: hav.ubat ? new Ytan(vy, hav, bat) : null, havet: ljus, scen: null });
  },
  block: () => true,
  sak: () => ({ form: paraplyet(), vrid: 0.5 }),
  kamera(v) {
    const [a, b] = v.hundar, hav = havet(v), bat = hav?.revet.bat, z = (a.z + b.z) / 2;
    // På sandbanken är allt som på land.
    const fas = hav?.ubat?.fas;
    // Uppe i viken ligger kameran lågt, så att fabriken på andra sidan syns ovanför hundarna.
    if (fas === 'upp' || fas === 'ytan' || fas === 'strand' || fas === 'klar') return { titt: 5.2, y: (fas === 'upp' ? Math.min(a.y, b.y) : BANK.topp) - 4 };
    // Vid roddbåten sänks kameran, så att man ser in under den.
    const vid = bat && !bat.fri && z < bat.p.z + 8 ? 1 : 0;
    return { titt: 1.1 + 1.3 * vid, y: Math.max(0, Math.min(a.y, b.y)) * 0.6 - 0.9 - 1.5 * vid };
  },
  // Under vattnet hörs musiken dovt. När ubåten bryter ytan slår den ut i full styrka.
  musikton: () => (fonster.under.value > 0.5 ? 1500 : 0),
  handelse(vy, h, liten) {
    const q = vy.varld && alla.get(vy.varld);
    if (!q) return;
    const [a, b] = vy.varld!.v.hundar;
    havsljud(h, liten, !q.ytan?.ovan, (h.x - (a.x + b.x) / 2) / 12);
    if (h.typ === 'hav:simtag' && h.hund !== undefined) q.slang?.puffa(h.hund, 3, 0.085);
    if (h.typ === 'skall' && h.hund !== undefined) q.slang?.puffa(h.hund, 6, 0.12);
    q.fard?.handelse(h.typ, h.hund, h.x, h.y);
  },
  // Bara den som går på botten hörs, och lite svagare än på land. På bryggan i scenen är det trä, och före den skogens mark.
  tass(v, i) {
    const h = v.hundar[i];
    if (h.y > YTAN - 1) return { mot: h.z < 0 ? 'sand' : h.z > BRYGGA.gang[2] ? 'gras' : 'tra', styrka: 1 };
    return { styrka: h.ombord || !havet(v)?.simning.sim[i].botten ? 0 : 0.7 };
  },
  rita(vy, bild, t, dt) {
    const { hundar, kam, sol } = bild;
    const q = alla.get(vy), hav = havet(vy.v);
    if (!q || !hav) return;
    // Hundarna först: ubåten flyttar dem till sina platser.
    hundar.forEach((h, i) => simstil(h, HUNDAR[i], vy.v.hundar[i], hav.simning.sim[i], t, dt));
    if (!q.slang) {
      vy.rot.add((q.slang = new Slangvy(hundar, HUNDAR, q.bubblor)).g);
      q.slang.vidLyft = (_, upp) => glaslyft(upp);
      q.slang.luft = vy.v.bana.skalar.filter((s) => s.y < YTAN).map((s) => new THREE.Vector3(skalX(s), s.y + INST.hav.luft.y, s.z));
      // Molnen långt borta hör inte hemma under vattnet.
      vy.fjarran.children.at(-1)!.visible = false;
    }
    q.fard?.rita(kam, hundar, q.slang, t, dt);
    // Var i bilden hundarna är. Det som står i vägen bleknar.
    const p = new THREE.Vector3((hundar[0].f.g.position.x + hundar[1].f.g.position.x) / 2, (hundar[0].f.g.position.y + hundar[1].f.g.position.y) / 2 + 0.6, (hundar[0].f.g.position.z + hundar[1].f.g.position.z) / 2), s = Math.min(2, devicePixelRatio);
    fonster.bilden.value.set(innerWidth * s, innerHeight * s);
    kam.updateMatrixWorld();
    const djup = -p.clone().applyMatrix4(kam.matrixWorldInverse).z;
    fonster.mitt.value = p.z;
    p.project(kam);
    fonster.ruta.value.set((p.x * 0.5 + 0.5) * innerWidth * s, (p.y * 0.5 + 0.5) * innerHeight * s, innerHeight * s * 0.42, innerHeight * s * 0.36);
    const snitt = q.fard?.snitt ?? 0;
    fonster.ruta.value.z *= 1 - (q.fard?.kamera ?? 0) * 0.999;
    // Ett stängt fönster ligger utanför bilden. Annars blir det kvar som en prickad linje.
    if (fonster.ruta.value.z < 4) fonster.ruta.value.x = -1e5;
    const rev = (q.fard?.revet ?? 0) * (1 - snitt);
    fonster.nara.value.set(6.2 + (djup - 10) * snitt + 3.6 * rev, 3.6 + (djup - 8.4) * snitt + 4.8 * rev);
    sol.shadow.intensity = 1 - 0.62 * snitt;
    fonster.linje.value = 1 - 0.85 * snitt;
    fonster.djup.value = djup;
    fonster.fot.value = Math.min(hundar[0].f.g.position.y, hundar[1].f.g.position.y);
    q.slang.rita(hav.simning, t, dt);
    q.bubblor.rita(dt);
    q.ytan?.rita(bild, t, dt);
    const uppe = !!q.ytan?.ovan;
    if (q.fard) q.fard.ovan = uppe;
    if (uppe) fonster.nara.value.set(4.2, 2.6), (fonster.ruta.value.x = -1e5), (fonster.linje.value = 0.3);
    q.brus.rita(hav, uppe, dt);
    q.havet.visa(!uppe);
    vy.fjarran.visible = q.bubblor.g.visible = !uppe;
    q.scen?.rita(bild, q, dt);
  },
};
