import * as THREE from 'three';
import { INST } from '../../installningar';
import { HOGHOJD } from '../../regler/oken/grottan';
import { GROTTA } from '../../varldar/oknen';
import { boll, brada, cyl, farga, glsl, ihop, kantad, ladan, lyktor, pa, ring, ror, slump, svarv } from '../former';
import { klippt } from '../kontor/klipp';
import { glans } from '../kontor/guldbandet';
import { Samling } from '../kontor/samling';
import { Ring } from '../ringar';
import { Repen } from '../slang';
import { benlage, berg, berget, bergfarg, BJALKE, bergvagg, droppsten, golv, hangande, hogfarg, hogform, klippan, klump, kristaller, kristallfarg, kvar, sidvagg, tvarvagg, type Valv } from './berg';
import { darr, klam, knappover, mjuk, mot, Tassplats, type Del, type Scen } from './del';
import { F } from './farg';
import { Fladdermossen, svarmhem } from './fladdermoss';
import { mjukdjur, P, tona, type G, type V3 } from './form';
import { Korn } from './korn';
import { Lagor } from './lagor';
import { blandning, dagsljus, Ogon } from './morkret';
import { okenvatten } from './soluret';
import { mynning } from './mark';
import { bytljus, bergets, UTSOL } from './stamning';
import { oppna } from './tempel';

/**
 * Grottan genom bergsryggen. Utifrån är den munnen på en stenhund som sover, och därinne lyser bara facklan och eldfaten.
 * Allt ljus kommer från reglerna: `radie` och `sken` är precis så långt som hundarna vågar gå, och bilden lyser upp en liten bit till.
 */
const { sin, cos } = Math, { z0: Z0, z1: Z1, rum, portar, fat, hogar, galler: GA, bro: BRO, stenar } = GROTTA, N = INST.oken.grotta;
/** Hur höga öppningarna är. */
const VALVH = [3.7, 3.05, 3.5, 3.35, 3.7, 3.7, 3.4, 3.05, 3.9];
/** Väggarna som har en målning: x, y, bredd, höjd och vilken bild. */
const MALADE: Record<number, [number, number, number, number, number]> = { 3: [-7.7, 0.75, 7.4, 3.24, 0], 4: [-0.4, 0.75, 7.4, 3.24, 1], 5: [-7, 0.75, 7.4, 3.24, 2] };
const valv = (i: number): Valv => ({ ...portar[i], h: VALVH[i] });
/** Så många meter fortsätter ett rum bakåt, där det är bredare än det förra. Mörkret börjar 2,6 meter bakom den sista hunden. */
const UT = 6;
/** Rummet som man ser en vägg ifrån. */
const rummet = (z: number) => rum.find((r) => z + 0.9 <= r[0] && z + 0.9 >= r[1]) ?? rum[0];

/** Stenhundens huvud, runt munnen. Nere vid marken sticker inget ut, för där går hundarna. */
function stenhund(): { huvud: G; nos: G; ogon: G } {
  const huvud = mjukdjur([
    [[0, 9.0, -2.2], [0, 8.6, -0.6], 3.3, 3.0, 0.9], [[1.7, 8.7, 0.6], [2.0, 8.0, 0.7], 1.25, 1.15, 0.7], [[0, 7.2, 0.2], [0, 5.95, 2.5], 2.0, 1.45, 0.8],
    [[1.0, 5.5, 2.3], [2.9, 4.35, 0.9], 1.05, 1.15, 0.6], [[2.9, 4.35, 0.8], [3.75, 2.4, -0.95], 1.15, 0.95, 0.6], [[3.75, 2.4, -0.95], [3.8, 0.2, -1.0], 0.95, 1.0, 0.4],
    [[3.1, 10.6, -0.9], [5.4, 9.4, 0.1], 0.95, 1.15, 0.5], [[5.4, 9.4, 0.1], [6.3, 6.0, 0.9], 1.15, 1.3, 0.4], [[6.3, 6.0, 0.9], [6.0, 4.3, 0.9], 1.3, 0.7, 0.4],
  ], 0.25, () => '#ffffff');
  huvud.deleteAttribute('uv');
  const nos = mjukdjur([[[0.35, 6.75, 3.75], [0.5, 6.6, 3.7], 0.55, 0.5, 0.35], [[0, 6.5, 3.85], [0, 6.1, 3.7], 0.42, 0.25, 0.3]], 0.12, (_x, y) => (y > 7 ? '#8a5a5c' : '#5d3743'));
  // Ögonlocken är stängda, i två nöjda bågar, med ögonbryn ovanför. Morrhåren är prickar i stenen.
  const bage = (x: number, y: number, b: number, h: number, z: number, r: number, f: string) => kantad(ror([-1, -0.5, 0, 0.5, 1].map((u): V3 => [x + u * b, y - h * (1 - u * u), z - Math.abs(u) * 0.16 - (x + u * b > 2.6 ? (x + u * b - 2.6) * 0.5 : 0)]), r, f, 16, 7), 0.6);
  const ogon = ihop([
    ...[-1, 1].flatMap((s) => [bage(s * 1.95, 8.05, 0.86, 0.34, 1.92, 0.1, '#4a2a3c'), ...[-0.7, 0, 0.7].map((u) => kantad(ror([[s * 1.95 + u * 0.7, 7.74 + u * u * 0.2, 1.9], [s * 1.95 + u * 1.0, 7.5 + u * u * 0.22, 1.98]], 0.05, '#4a2a3c', 4, 5), 0.4))]),
    ...[-1, 1].flatMap((s) => [[1.25, 5.62, 3.18], [1.65, 5.3, 2.92], [1.1, 5.18, 3.2]].map(([x, y, z]) => kantad(pa(boll(0.1, '#6d3f49', 8), s * x, y, z), 0.3))),
  ]);
  return { huvud, nos, ogon };
}
/** Ett eldfat i sten: en fot, en vid skål med guldkant och en tass huggen på framsidan. */
export function eldfat(): G {
  const tass = [[0, 0, 0.13], [-0.14, 0.13, 0.06], [-0.05, 0.19, 0.06], [0.05, 0.19, 0.06], [0.14, 0.13, 0.06]].map(([x, y, r]) => kantad(pa(cyl(r, r, 0.05, F.guld, 14), x, 0.62 + y, 0.475 - y * -0.14, [P / 2 - 0.42, 0, 0]), 0.3));
  return ihop([
    kantad(svarv([[0.01, 0], [0.5, 0], [0.54, 0.05], [0.5, 0.12], [0.3, 0.2], [0.22, 0.34], [0.26, 0.44], [0.44, 0.58], [0.58, 0.8], [0.63, 0.97], [0.63, 1.03], [0.5, 1.03], [0.46, 0.94], [0.01, 0.9]], tona('#a86f55', '#e9b98a', 0, 0.95), 28)),
    kantad(pa(ring(0.585, 0.05, F.guld, P * 2, [8, 34]), 0, 1.02, 0, [P / 2, 0, 0]), 0.6), kantad(pa(ring(0.24, 0.045, F.guldmork, P * 2, [7, 24]), 0, 0.35, 0, [P / 2, 0, 0]), 0.5), ...tass,
    ...[0, 1, 2, 3, 4, 5].map((i) => kantad(pa(farga(new THREE.IcosahedronGeometry(0.15, 1), i % 2 ? '#5b2c2a' : '#3b2130'), sin(i * 1.05) * (i ? 0.26 : 0), 0.94, cos(i * 1.05) * (i ? 0.26 : 0), [i, i * 2, 0]), 0.4)),
  ]);
}
/** Facklan: ett skaft med tyg lindat om toppen. Origo är där hon biter, och toppen är 0,66 m längre upp. */
const TOPP = 0.66;
const facklan = (): G => ihop([
  kantad(pa(cyl(0.055, 0.045, 0.98, '#a9743f', 9), 0, 0.12, 0)), kantad(pa(cyl(0.062, 0.062, 0.05, '#7d5230', 9), 0, -0.3, 0), 0.5), kantad(pa(cyl(0.066, 0.066, 0.12, F.korall, 9), 0, 0.0, 0), 0.5),
  kantad(pa(farga(new THREE.SphereGeometry(0.13, 12, 9), '#e7cf9f'), 0, 0.58, 0, [0, 0, 0], [0.92, 1.25, 0.92])), ...[0.47, 0.55, 0.63].map((y, i) => kantad(pa(ring(0.118 - Math.abs(i - 1) * 0.012, 0.022, '#c9a56e', P * 2, [6, 18]), 0, y, 0, [P / 2 + 0.2 * (i - 1), 0, 0]), 0.3)), kantad(pa(boll(0.095, '#3b2130', 9), 0, 0.72, 0, [0, 0, 0], [1, 0.7, 1]), 0.5),
]);
/** Bron: plankor på två stockar, med ett gångjärn i den här änden. Den ligger längs -z. */
function bron(): G {
  const L = BRO.z0 - BRO.z1 + 0.5, n = 11;
  return ihop([
    ...Array.from({ length: n }, (_, i) => kantad(pa(farga(brada(BRO.b - 0.1 + slump(i, 3) * 0.16, 0.13, L / n - 0.05, '#fff'), ['#b9804a', '#a76f3e', '#c68e55'][i % 3]), (slump(i, 5) - 0.5) * 0.1, 0.015, 0.2 - (i + 0.5) * (L / n), [0, (slump(i, 7) - 0.5) * 0.03, 0]))),
    ...[-1, 1].map((s) => kantad(pa(cyl(0.12, 0.1, L, '#8a5a34', 9), s * (BRO.b / 2 - 0.45), -0.14, 0.2 - L / 2, [P / 2, 0, 0]))), kantad(pa(ring(0.17, 0.045, F.guld, P * 2, [7, 18]), 0, 0.12, 0.34 - L, [0, 0, 0]), 0.5),
    ...[-1, 1].flatMap((s) => [0, n - 1].map((i) => kantad(pa(cyl(0.07, 0.07, 0.05, '#6b7390', 8), s * (BRO.b / 2 - 0.45), 0.09, 0.2 - (i + 0.5) * (L / n)), 0.3))),
  ]);
}
/** En trissa som ett rep går över. */
const trissa = (): G => ihop([kantad(pa(cyl(0.2, 0.2, 0.09, '#c08a55', 18), 0, 0, 0, [P / 2, 0, 0])), kantad(pa(cyl(0.07, 0.07, 0.2, F.guldmork, 10), 0, 0, 0, [P / 2, 0, 0]), 0.5), ...[0, 1, 2, 3].map((i) => kantad(pa(cyl(0.022, 0.022, 0.1, '#6e4527', 6), sin(i * P * 0.5) * 0.12, cos(i * P * 0.5) * 0.12, 0, [P / 2, 0, 0]), 0.3))]);

/** Glansen runt elden. Den tunnas ut ner mot golvet, annars syns en rak kant där den skär det. */
function eldglans(farg: string, r: number, styrka: number) {
  const g = glans(farg, r, styrka), m = g.material as THREE.ShaderMaterial;
  m.vertexShader = m.vertexShader.replace('varying vec2 vP;', 'varying vec2 vP;varying float vH;').replace(/}$/, 'vH=(inverse(viewMatrix)*m).y;}');
  m.fragmentShader = m.fragmentShader.replace('varying vec2 vP;', 'varying vec2 vP;varying float vH;').replace('styrka*d*d', 'styrka*d*d*smoothstep(0.,1.2,vH)');
  return g;
}

/** De som bor i grottan: plats, storlek och färg på ögonen (0 gulgrön, 1 bärnsten). */
const VAKNA: [number, number, number, number, number][] = [[-9.4, 3.1, -121.5, 0.62, 1], [6.6, 3.4, -124.5, 0.5, 0], [8.2, 1.1, -131, 0.56, 1], [-6.2, 3.2, -141.2, 0.6, 0], [-1.6, 3.6, -141.4, 0.44, 1], [5.6, 3.2, -141.3, 0.5, 0], [-6.6, 3.3, -155.4, 0.58, 1], [6.8, 3.0, -154, 0.48, 0], [-6.9, 1.2, -158.6, 0.5, 1]];

export function grottan(s: Scen): Del {
  const { vy, o, liten, stor, fast } = s, q = o.grotta, H = vy.v.hundar;
  // ---------- Berget: golv, sidor, stenar och droppstenar, ett stycke per rum ----------
  rum.forEach(([a, b, x0, x1], n) => {
    const delar: G[] = [golv(a, b, x0, x1), sidvagg(a + (n ? 0.3 : 0), b - 0.3, x0, -1), sidvagg(a + (n ? 0.3 : 0), b - 0.3, x1, 1)];
    for (const [x, z, r, h] of stenar) if (z <= a && z > b) {
      delar.push(droppsten(r * 1.28, h + 0.35, x).translate(x, -0.04, z));
      for (const k of [0, 1, 2]) { const v = k * 2.2 + x, d = r * (1.35 + 0.3 * slump(k, x)); delar.push(droppsten(r * 0.36, 0.18 + 0.12 * slump(k, z), k).scale(1.5, 0.8, 1.5).translate(x + cos(v) * d, -0.05, z + sin(v) * d)); }
    }
    // Droppstenar som hänger ner längs väggarna, bara i kanten av bilden.
    for (let z = a - 1.6, i = 0; z > b + 1; z -= 1.7 + slump(i, n) * 1.6, i++) for (const k of [-1, 1]) {
      const l = 1.1 + slump(i, k + n * 3 + 5) * 1.9;
      if (slump(i, k + n) > 0.72) continue;
      delar.push(hangande(droppsten(0.2 + l * 0.12, l, i, true).translate((k < 0 ? x0 : x1) - k * (0.35 + 0.7 * slump(i, 8)), 7.4 - slump(i, 2) * 0.8, z), z));
    }
    // Är rummet bredare än det förra fortsätter golv och väggar en bit bakåt, bakom det förra rummets väggar. När de försvinner tonar det nya rummet ut i mörkret i stället för att sluta tvärt.
    const f = rum[n - 1], bort = f && f[2] > x0 ? UT : 0;
    if (bort) delar.push(golv(a + bort, a, x0, f[2] - 1.8), golv(a + bort, a, f[3] + 1.8, x1), kvar(sidvagg(a + bort, a + 0.3, x0, -1)), kvar(sidvagg(a + bort, a + 0.3, x1, 1)));
    const m = new THREE.Mesh(berget(delar), bergfarg), mitt = (a + bort + b) / 2, d = a + bort - b;
    m.receiveShadow = true;
    vy.rot.add(m);
    vy.bitar.push({ g: m, z: mitt, d, klipp: klippt(m, mitt, d) });
  });
  // Kristaller längs väggarna, som gnistrar till när facklan går förbi.
  const klungor = ([[-4.3, -104.4, 1], [4.3, -109.6, 0.8], [-13, -118.2, 1.2], [8.6, -121.4, 1], [8.7, -131.4, 1.3], [-8.4, -132.6, 0.9], [8.6, -140, 0.9], [-7.6, -147.6, 1.1], [7.6, -145, 0.8], [-7.7, -158.4, 1], [7.7, -160.6, 1.2], [3.9, -164.6, 0.8], [-3.9, -171.6, 0.9]] as const).map(([x, z, l], i) => kristaller(i * 1.7, ['#9d7bea', '#4fd0d8', '#e58ad0'][i % 3]).scale(l, l, l).translate(x, 0, z)), glitter = new THREE.Mesh(berget(klungor), kristallfarg);
  vy.rot.add(glitter);
  vy.bitar.push({ g: glitter, z: (Z0 + Z1) / 2, d: Z0 - Z1 });
  const mur = (g: G, z: number, d: number, k: ReturnType<typeof bergvagg>) => {
    const m = new THREE.Mesh(g, k.material);
    m.receiveShadow = true;
    vy.rot.add(m);
    vy.bitar.push({ g: m, z, d });
    return m;
  };
  // Väggarna tvärs över.
  let sista: THREE.Mesh | null = null;
  const vaggar = portar.map((_, i) => bergvagg(MALADE[i]));
  portar.forEach((p, i) => {
    if (!i) return;
    const [, , x0, x1] = rummet(p.z);
    sista = mur(tvarvagg(valv(i), x0 - 0.6, x1 + 0.6, 7.9, i * 3.1), p.z, 3, vaggar[i]);
  });
  // ---------- Utsidan: klippan, och stenhunden som sover med öppen mun ----------
  const v0 = valv(0), fram = portar[0].z + portar[0].d / 2, sten = stenhund();
  mur(berget([klippan(v0, 34, 13.5), tvarvagg(v0, -5.9, 5.9, 7.2, 2, 0.2)]), Z0, 10, vaggar[0]);
  const huvud = mur(berget([sten.huvud.translate(0, 0, fram - 0.1), ...[-1, 1].map((k) => droppsten(0.34, 1.25, k, true).translate(k * 1.72, 3.95, fram + 0.1))]), Z0 + 2, 8, vaggar[0]);
  huvud.castShadow = true;
  // Huvudet är öppet baktill, så skuggan tas från båda sidorna. Annars läcker solen in i smala streck.
  vaggar[0].material.shadowSide = THREE.DoubleSide;
  const drag = new Samling(0.06), ogonlock = drag.lagg(vy, sten.ogon, 0, 0, fram - 0.1), nos = drag.lagg(vy, sten.nos, 0, 0, fram - 0.1);
  drag.bygg(vy, Z0 + 2, 8, vaggar[0]);
  // Tungan är stigen in.
  fast.pynt.lagg(kantad(farga(new THREE.SphereGeometry(1, 28, 10, 0, P * 2, 0, P / 2), (_x, _y, z) => (Math.abs(z) > 0.9 ? '#d98a78' : '#e39a86')), 0.4), 0, -0.02, fram + 0.6, 0, [2.0, 0.07, 2.9]);
  fast.pynt.lagg(kantad(farga(new THREE.SphereGeometry(1, 8, 6, 0, P * 2, 0, P / 2), '#c5705f'), 0.1), 0, 0.045, fram + 0.7, 0, [0.09, 0.03, 2.3]);

  // ---------- Gallret av droppstenar, med hål för den lilla i var ände ----------
  const gallret = bergvagg(), g0 = GA.z0 + 0.05, stolpar: G[] = [];
  for (let i = 0; i <= 15; i++) { const z = g0 - i * 0.64, r = 0.13 + 0.04 * slump(i, 3); if (z > GA.z1 - 0.2) stolpar.push(droppsten(r * 1.5, 2.5, i).translate(GA.x, -0.05, z), droppsten(r * 1.6, 3.1, i + 4, true).translate(GA.x, 4.55, z), droppsten(r, 3, i).scale(0.8, 1, 0.8).translate(GA.x, 0.9, z)); }
  stolpar.push(klump(0.85, 0.85, GA.z0 - GA.z1 + 1.4, 3).translate(GA.x, 4.25, (GA.z0 + GA.z1) / 2));
  for (const z of [GA.z0, GA.z1]) stolpar.push(klump(0.85, 4.8, 1.3, z).translate(-13, -0.1, z), klump(1.15, 4.8, 1.3, z + 2).translate(-10.75, -0.1, z), klump(3.4, 3.7, 1.25, z + 5).translate(-11.9, 1.12, z));
  mur(berget(stolpar), (GA.z0 + GA.z1) / 2, 12, gallret);

  // Vid sidan av det sista rummet står mörkret kvar, så att öknen utanför inte syns förrän de är ute.
  const svart = new THREE.Mesh(berget([-1, 1].map((k) => klump(34, 16, 0.1, 2).translate(k * 22.25, -3, Z1 + 1.15))), new THREE.MeshBasicMaterial({ color: '#000000' }));
  vy.rot.add(svart);

  // ---------- Bäcken ----------
  const glod = { fackla: berg.fackla, ljusen: { value: lyktor.ljus.value } };
  const vatten = new THREE.Mesh(new THREE.PlaneGeometry(24, BRO.z0 - BRO.z1).rotateX(-P / 2), okenvatten('grottvatten', 0, `
float vl=0.;for(int i=0;i<3;i++)vl=max(vl,ljusen[i].w*(1.-smoothstep(.25,1.05,length(vQ.xz-ljusen[i].xy)/max(ljusen[i].z,.01))));
bv=mix(${glsl('#0c1030')},bv*vec3(.95,.8,.66),vl*.9);
vec3 fv=normalize(normalize(cameraPosition-vQ)+normalize(fackla.xyz-vQ));bv+=vec3(1.,.66,.24)*pow(max(dot(nv,fv),0.),34.)*fackla.w*.85;`, 'uniform vec4 fackla;uniform vec4 ljusen[3];', glod));
  vatten.position.set(-2.2, -1.15, (BRO.z0 + BRO.z1) / 2);
  vy.rot.add(vatten);
  vy.bitar.push({ g: vatten, z: (BRO.z0 + BRO.z1) / 2, d: 7 });

  // ---------- Eldfaten, pinnen, ställningen vid bron och trissorna ----------
  for (const [x, z] of fat) fast.sten.lagg(eldfat(), x, 0, z, x * 0.1);
  const RAM = { x: 2.25, z: BRO.z0 - 0.5, y: 6.1 }, hjul1 = new THREE.Vector3(GA.mitt, 4.9, GA.rep[2]), hjul2 = new THREE.Vector3(BRO.x, RAM.y - 0.42, RAM.z + 0.24), pinne = new THREE.Vector3(...GA.rep);
  fast.sten.lagg(ihop([
    ...[-1, 1].map((k) => kantad(pa(cyl(0.17, 0.22, RAM.y + 2, '#8a5a34', 11), k * RAM.x, RAM.y / 2 - 1, 0))), kantad(pa(cyl(0.17, 0.17, RAM.x * 2 + 0.9, '#a06c3e', 11), 0, RAM.y, 0, [0, 0, P / 2])),
    ...[-1, 1].map((k) => kantad(pa(cyl(0.09, 0.09, 1.5, '#a06c3e', 9), k * (RAM.x - 0.5), RAM.y - 0.5, 0, [0, 0, k * P / 4]))), ...[-1, 1].flatMap((k) => [0, 1, 2].map((i) => kantad(pa(ring(0.2, 0.035, '#ecd9a6', P * 2, [6, 18]), k * RAM.x, RAM.y - 0.12 + i * 0.09, 0, [P / 2, 0, 0]), 0.4))), kantad(pa(cyl(0.03, 0.03, 0.4, '#6b7390', 7), 0, RAM.y - 0.22, 0.24), 0.5),
  ]), BRO.x, 0, RAM.z);
  // Pinnen som repet är knutet i, och järnet som den första trissan hänger i. Det går ända upp i berget.
  fast.sten.lagg(ihop([kantad(pa(cyl(0.09, 0.12, 1.0, '#8a5a34', 10), 0, 0.42, 0)), kantad(pa(boll(0.13, F.guldmork, 10), 0, 0.94, 0), 0.7), kantad(pa(cyl(0.03, 0.03, 1.5, '#6b7390', 7), GA.mitt - GA.rep[0], hjul1.y + 0.72, -0.05), 0.5)]), GA.rep[0], 0, GA.rep[2]);
  // Bjälken som de sovande fladdermössen hänger i.
  const saker = new Samling(0.045), bro = saker.lagg(vy, bron(), BRO.x, 0, BRO.z0 + 0.04), snurr = [hjul1, hjul2].map((p) => saker.lagg(vy, trissa(), p.x, p.y, p.z)), eld = saker.lagg(vy, facklan(), fat[0][0], 1.1, fat[0][1]);
  saker.bygg(vy, (Z0 + Z1) / 2, Z0 - Z1 + 12);
  mur(berget([klump(9.4, 0.9, 1.1, 8).translate(0, BJALKE.y, BJALKE.z)]), BJALKE.z, 3, vaggar[7]);
  const rep = new Repen(74, 0.055);
  vy.rot.add(rep.g);

  // ---------- Sandhögarna ----------
  const hog = hogar.map((h, n) => {
    const m = new THREE.Mesh(hogform(h.b, h.d, n * 4), hogfarg);
    m.receiveShadow = true;
    m.position.set(h.x, 0, h.z);
    vy.rot.add(m);
    vy.bitar.push({ g: m, z: h.z, d: 5 });
    return { m, h: HOGHOJD[Math.min(q.hog[n], N.hog)] };
  });

  // ---------- Elden, ögonen, fladdermössen och dagsljuset ----------
  const lagor = new Lagor([...fat.map(([x, z]): V3 => [x, 1.5, z]), [0, -50, 0]], 0.8), sken = [...fat.map(([x, z]) => { const g = eldglans('#ff9f38', 2.4, 0.5); g.position.set(x, 1.4, z); return g; }), eldglans('#ffb04a', 2.2, 0.55)], gnista = new Korn(46);
  const styrka = fat.map((_, n): number => (q.eld[n] ? 1 : 0)), ogon = new Ogon(18 + VAKNA.length), moss = new Fladdermossen(q, svarmhem), dag = dagsljus(8.6, 6.4), vitt = blandning();
  dag.g.position.set(0, 2.7, Z1 - 0.35);
  for (const g of [lagor.g, ...sken, gnista.g, ogon.g, moss.g, ...moss.ringar.map((r) => r.g), vitt.g]) vy.rot.add(g);
  vy.rot.add(dag.g);
  const LEDIGA: V3[] = [[-4.3, 1.3, -105], [4.3, 2.2, -110.5], [-4.2, 0.6, -113], [8.7, 1.5, -119.5], [8.5, 0.6, -126.5], [-7.6, 0.5, -116], [8.8, 2.3, -135], [-13, 1.6, -139], [-7.8, 0.6, -145.6], [7.8, 1.6, -149], [7.7, 0.5, -155.4], [-7.8, 2.3, -153.5], [7.8, 0.9, -160], [-4, 0.7, -168], [4, 1.5, -165]];
  const vakna = VAKNA.map(() => 0), blick = LEDIGA.map(() => 0), op = new THREE.Vector3(), mun = new THREE.Vector3(), topp = new THREE.Vector3(), hall = new THREE.Vector3(), kv = new THREE.Quaternion(), UPP = new THREE.Vector3(0, 1, 0), slapp = new THREE.Vector3();

  // ---------- Ringarna och knapparna ----------
  const grav = hogar.map((h) => { const r = new Ring(0.95, 'skall', 'flera', N.hog); r.g.position.set(h.x, 0.07, h.z + h.d / 2 + 0.95); return r; }), bett = new Ring(0.52, 'skall', 'flera', N.gnag), lyfter = new Ring(1.75, 'klibb', 'hall');
  bett.g.position.set(GA.rep[0], 0.98, GA.rep[2] + 0.3);
  bett.g.rotation.x = P / 2 - 0.5;
  lyfter.g.rotation.x = P / 2 - 0.35;
  for (const r of [...grav, bett, lyfter]) vy.rot.add(r.g);
  const ta = knappover(vy, 'klibb', fat[0][0], 2.75, fat[0][1]), hallknapp = knappover(vy, 'klibb', 0, 0, 0, 0.6), har = new Tassplats(vy, 'klibb', GA.x + 1.35, 0, GA.z0 - 0.4);

  let agde = false, laga = 0, lyser = 0, vaknat = q.tagen ? 1 : 0, syntes = q.over, blixt = q.over ? 9 : -1, bytt = q.over, mork = 0, ute = q.over ? 1 : 0, fallit = q.bron > 0 ? 9 : 0, hissad = 1, legat = 0, ruckel = 9, glimt = 0;
  const langt = new THREE.Vector3(), ljusa = new THREE.Vector3();

  return {
    handelse(_v, h) {
      const [x, y, z] = [h.x, h.y, h.z];
      if (h.typ === 'oken:sandgrav') { for (let i = 0; i < 5; i++) vy.kasta(x + (slump(i, h.nr ?? 0) - 0.5) * 0.6, y + 0.3, z + 0.2, (slump(i, 3) - 0.5) * 2.4, 3.2 + slump(i, 5) * 2, 2.6 + slump(i, 7) * 2, i % 2 ? '#e8b07c' : '#c98a62', 0.9); }
      else if (h.typ === 'oken:sandborta') vy.puff(x, y + 0.4, z, '#e8b07c', 12, 3.4);
      else if (h.typ === 'oken:eldfat' || h.typ === 'oken:tands') { glimt = 1; vy.puff(x, y + 0.5, z, '#ffd46a', h.typ === 'oken:eldfat' ? 10 : 4, 3.2); }
      else if (h.typ === 'oken:slocknar') vy.puff(topp.x, topp.y + 0.2, topp.z, '#8f86a8', 7, 1.6);
      else if (h.typ === 'oken:blasut') vy.puff(topp.x, topp.y + 0.2, topp.z, '#e9e2ea', 6, 1.8);
      else if (h.typ === 'oken:gnager') { ruckel = 0; vy.puff(x, y + 0.2, z, '#ecd9a6', 4, 1.8); }
      else if (h.typ === 'oken:repetav') ruckel = 0;
      else if (h.typ === 'oken:bronere') { for (const k of [-1.4, 0, 1.4]) vy.puff(BRO.x + k, 0.2, BRO.z1 - 0.3, '#d9a878', 5, 3); vy.puff(BRO.x - 1.6, -0.9, (BRO.z0 + BRO.z1) / 2, '#8fc4d8', 6, 4); vy.puff(BRO.x + 1.6, -0.9, (BRO.z0 + BRO.z1) / 2, '#8fc4d8', 6, 4); }
      else if (h.typ === 'oken:buffas') vy.puff(x, y + 0.3, z, '#b79ad6', 4, 2.2);
    },
    rita(bild, t, dt) {
      const L = H[liten], S = H[stor], mz = (L.z + S.z) / 2, sist = Math.max(L.z, S.z), forst = Math.min(L.z, S.z);
      // När solen har tagit över är väggarna borta, även om någon vänder i öppningen och går in en bit igen.
      ute = mot(ute, bytt || q.over ? 1 : 0, 2.5, dt);
      const bak = bergets(sist, ute);
      berg.bak.value = bak;
      // Den som står i mynningen och har solen på sig ser sand under sig, och ingen flisa av väggen.
      const solen = ute > 0.9 && bak <= Z1;
      if (mynning.g) mynning.g.visible = solen && mz > Z1 - 26;
      if (sista) sista.visible &&= !solen;
      const har_ = rum.findIndex((r) => bak <= r[0] && bak > r[1]);
      berg.dar.value = har_ < 0 ? (bak < Z1 ? Z1 - 9 : 1e5) : rum[har_][0];
      berg.borta.value = har_ < 0 ? (solen ? 2 : 1.4) : 1.4 * mjuk(berg.dar.value - bak, 0.1, 1.5);
      const igenom = (z: number) => mjuk(z - bak, 0.2, 2.6);
      // Öppningen siktar längre och längre in, så att hela väggen ligger mellan den och kameran när hundarna är igenom. Annars blir flisor kvar nere vid golvet.
      portar.forEach((p, i) => { const w = igenom(p.z - (i ? 0 : 0.6)); if (Math.abs(p.z - mz) < 90) oppna(vaggar[i], w, p.x, 2, bak - 6 * w, i ? 17 : 26); });
      // Gallret är borta från kameran och fram till hundarna, så att bjälken aldrig skymmer dem.
      oppna(gallret, 1, GA.x, 3, bak + 16.4, 14);
      if (mz > Z0 + 70 || mz < Z1 - 26) {
        // Mörkret hör bara till grottan. Den som går härifrån lämnar det som det var.
        if (agde) { ladan.value.w = 0; lyktor.slut.value = -1e5; lyktor.mjuk.value = 1; for (const l of lyktor.ljus.value) l.w = 0; vy.imorkret = () => 1; agde = false; }
        for (const g of [lagor.g, ...sken, gnista.g, ogon.g, moss.g, rep.g, dag.g, svart]) g.visible = false;
        vitt.satt(0);
        return;
      }
      agde = true;
      vy.imorkret = benlage;
      for (const g of [lagor.g, gnista.g, ogon.g, rep.g]) g.visible = true;
      ladan.value.set(0, Z0 - 3.4, 60, 0.98);
      // Är väggarna borta är mörkret det också. Annars ligger det kvar som en svart fläck på sanden för den som vänder.
      lyktor.slut.value = Z1 - 0.5 + (solen ? 34 * klam((ute - 0.9) * 11) : 0);
      lyktor.mjuk.value = 3;

      // ---------- Facklan ----------
      const f = bild.hundar[stor].f, bar = q.bar, sl = q.slocknat;
      mork = mot(mork, sl && sl < N.mork[0] + 0.1 ? 1 : 0, sl ? 16 : 5, dt);
      laga = mot(laga, bar && !sl ? 0.32 + 0.68 * q.laga : !q.tagen ? 0.9 : 0, sl ? 14 : 7, dt);
      lyser = mot(lyser, bar && !sl ? 1 : 0, sl ? 14 : 5, dt);
      if (bar) {
        bild.hundar[stor].hallning = { ...bild.hundar[stor].hallning, bar: true, titta: { sida: 0.1, upp: 0.12 + 0.55 * q.lyft } };
        mun.set(0, f.gap.position.y + 0.05, f.gap.position.z + 0.09);
        f.huvud.localToWorld(mun);
        f.huvud.getWorldQuaternion(kv);
        hall.set(-0.86 + 0.66 * q.lyft, 0.62 + 0.4 * q.lyft, 0.12).normalize().applyQuaternion(kv);
        hall.y = Math.max(0.42, hall.y);
        hall.normalize();
        eld.position.copy(mun);
        eld.quaternion.setFromUnitVectors(UPP, hall);
        slapp.copy(eld.position);
      } else if (q.tagen) {
        // Ute i solen behövs den inte längre. Den landar i sanden bredvid stigen och ryker.
        const u = mjuk(q.ute, 0, 0.55), mx = S.x > 0 ? 3.1 : -3.1;
        if (q.ute < 1.2 && slapp.lengthSq() > 1) { eld.position.lerpVectors(slapp, op.set(mx, 0.28, Z1 - 3.2), u); eld.position.y += sin(P * u) * 1.3; eld.rotation.set(-u * 5.9, 0, 0.3 * u); }
        else if (slapp.lengthSq() < 1) { eld.position.set(3.1, 0.28, Z1 - 3.2); eld.rotation.set(-5.9, 0, 0.3); }
      } else { eld.position.set(fat[0][0] + 0.04, 1.12, fat[0][1]); eld.rotation.set(0.1, 0, -0.24); }
      topp.set(0, TOPP + 0.16, 0).applyQuaternion(eld.quaternion).add(eld.position);
      const vaj = 0.95 + 0.05 * sin(t * 7.3) * sin(t * 2.9 + 1), rod = bar ? 1 - mjuk(q.kvar, 1, 6) : 0, r = q.radie;
      berg.fackla.value.set(topp.x + 0.05 * sin(t * 8.3), topp.y + 0.16 + 0.05 * sin(t * 6.1), topp.z + 0.05 * cos(t * 7.1), lyser * vaj * (0.72 + 0.28 * klam(q.laga * 2)));
      lyktor.ljus.value[0].set(topp.x, topp.z, bar ? Math.max(0.5, r * 1.42 + 0.8) : 0.5, lyser * vaj * 0.98);

      // Slocknar den blir det svart på riktigt, tills elden i det senaste fatet lyser upp dem igen.
      bild.luft.intensity *= 1 - 0.86 * mork;
      bild.sol.intensity *= 1 - 0.9 * mork;

      // ---------- Eldfaten ----------
      const tanda = fat.map(([x, z], n) => ({ n, x, z, d: Math.hypot(x - S.x, z - S.z), r: q.sken(n) })).filter((e) => e.r > 0).sort((a, b) => a.d - b.d);
      fat.forEach(([x, z], n) => {
        const pa_ = !!q.eld[n] && (n > 0 || q.tagen);
        styrka[n] = mot(styrka[n], pa_ ? 1 : 0, 4, dt);
        // Innan det är tänt glöder det bara lite, så att man ser det på långt håll.
        const upp = q.eld[n] ? Math.exp(-Math.max(0, q.eld[n] - 0.2) * 1.5) : 0, e = styrka[n];
        lagor.flytta(n, op.set(x, 1.12 + (0.24 + 0.52 * e) * (0.9 + 0.9 * upp * e), z), (0.42 + 0.44 * e) * (1 + 0.75 * upp * e));
        lagor.satt(n, (0.42 + 0.5 * e) * (1 - mork * 0.9), 1 - e);
        const g = sken[n];
        g.visible = Math.abs(z - mz) < 34;
        g.position.set(x, 1.25 + 0.4 * e, z);
        g.scale.setScalar((0.55 + 0.45 * e + 0.7 * upp * e) * (0.96 + 0.05 * sin(t * 6 + n * 2)) * (1 - mork));
      });
      const lstor = 0.3 + 0.26 * laga + 0.1 * q.lyft;
      lagor.flytta(4, op.copy(topp).setY(topp.y + lstor * 0.74), lstor);
      lagor.satt(4, q.tagen && !bar ? 0 : klam(laga), rod * 0.85);
      sken[4].visible = laga > 0.02 && (bar || !q.tagen);
      sken[4].position.copy(topp);
      sken[4].scale.setScalar(0.35 + 0.65 * laga * vaj + 0.25 * q.lyft);
      const [e1, e2] = tanda, dagen = q.dag, L1 = lyktor.ljus.value[1], L2 = lyktor.ljus.value[2];
      if (e1) L1.set(e1.x, e1.z, e1.r * 1.42 + 0.6, (1 - mork) * 0.96 * vaj); else L1.w = 0;
      // Det andra ljuset är dagen som sipprar in där framme, eller eldfatet de kom ifrån.
      if (dagen > 0 || mz < hogar[1].z + 9) L2.set(hogar[1].x * (1 - mjuk(dagen, 0.6, 1)), hogar[1].z - 1 - 3.4 * mjuk(dagen, 0.8, 1), 2.6 + 6.6 * dagen, (0.45 + 0.55 * dagen) * (1 - mork));
      else if (e2) L2.set(e2.x, e2.z, e2.r * 1.42 + 0.6, (1 - mork) * 0.96); else L2.w = 0;

      // ---------- Skuggorna ----------
      const k = berg.klot.value, kropp = (n: number, h: typeof L, fram_: number, y: number, r_: number) => k[n].set(h.x + sin(h.vinkel) * fram_, h.y + y, h.z + cos(h.vinkel) * fram_, r_), [a, b] = [bild.hundar[liten].f.huvud, f.huvud];
      kropp(0, L, 0.16, 0.42, 0.21); kropp(1, L, -0.2, 0.42, 0.22);
      a.getWorldPosition(op); k[2].set(op.x + sin(L.vinkel) * 0.1, op.y + 0.12, op.z + cos(L.vinkel) * 0.1, 0.24);
      k[3].set(op.x + cos(L.vinkel) * 0.22, op.y + 0.12, op.z - sin(L.vinkel) * 0.22, 0.12); k[4].set(op.x - cos(L.vinkel) * 0.22, op.y + 0.12, op.z + sin(L.vinkel) * 0.22, 0.12);
      kropp(5, S, 0.2, 0.62, 0.3); kropp(6, S, -0.3, 0.62, 0.3); b.getWorldPosition(op); k[7].set(op.x, op.y + 0.05, op.z, 0.2);
      // En enda gång går det en tredje skugga på väggen, med jättestora öron. Den är borta så fort de har gått förbi. Det var en liten räv, och den sitter där ute.
      const fl = berg.fackla.value, smyg = q.tagen && !sl ? mjuk(-mz, 137.5, 139.5) * (1 - mjuk(-mz, 141.4, 142.6)) : 0, gx = fl.x - 1.5, gz = fl.z - 0.9, gung = 0.05 * Math.abs(sin(t * 5));
      berg.okand.value = 0.55 * smyg;
      k[8].set(gx, fl.y - 0.42 + gung, gz, 0.2); k[9].set(gx + 0.02, fl.y - 0.14 + gung, gz, 0.15);
      for (const e of [0, 1]) k[10 + e].set(gx + 0.02, fl.y + 0.12 + gung, gz + (e ? 0.12 : -0.12), 0.075);

      // ---------- Väggen som sover vaknar till ----------
      vaknat = mot(vaknat, q.tagen && !q.over && bak > Z0 - 1.5 ? 1 : 0, bak > Z0 - 1.5 ? 1.6 : 12, dt);
      const andas = sin(t * 0.9), snus = q.tagen ? 0 : 1;
      ogonlock.scale.y = 1; ogonlock.position.y = andas * 0.035 * snus + vaknat * 0.24;
      nos.position.y = andas * 0.05 * snus; nos.position.z = fram - 0.1 + andas * 0.04 * snus;
      if (snus && mz < Z0 + 40 && Math.floor(t * 0.9 / (2 * P) - 0.25) !== Math.floor((t - dt) * 0.9 / (2 * P) - 0.25)) for (const e of [-1, 1]) vy.puff(e * 0.42, 6.35, fram + 4.1, '#f3dcc0', 3, 1.1);

      // ---------- Sandhögarna och dagsljuset ----------
      hog.forEach((h, n) => {
        h.h = mot(h.h, HOGHOJD[q.hog[n]], 7, dt);
        h.m.scale.y = Math.max(0.01, h.h);
        h.m.visible = h.h > 0.03;
        grav[n].rita(t, dt, { visa: q.tagen && q.hog[n] < N.hog && Math.hypot(L.x - hogar[n].x, L.z - hogar[n].z) < 8 && !sl, nara: Math.abs(L.z - hogar[n].z) < 2.4 && Math.abs(L.x - hogar[n].x) < 2.3, fyllt: q.hog[n] });
      });
      // Går någon in igen är väggarna tillbaka, och då ska mörkret vid sidan av dem också vara det.
      svart.visible = forst > Z1 - 6 && (!bytt || (ute > 0.95 && !solen));
      (svart.material as THREE.MeshBasicMaterial).color.copy((bild.scen.fog as THREE.Fog).color);
      dag.g.visible = forst > Z1 - 1.2 && mz < Z1 + 44 && !solen;
      dag.u.styrka.value = (0.5 + 0.5 * dagen) * mjuk(forst, Z1 - 0.9, Z1 + 0.6);
      if (!syntes && q.klar && forst < Z1 + 0.7 && sist < Z1 + UTSOL) { syntes = true; blixt = 0; bytt = false; }
      if (blixt >= 0 && blixt < 4) {
        blixt += dt;
        if (!bytt && blixt > 0.34) { bytt = true; bytljus(); }
        vitt.satt(blixt < 0.34 ? mjuk(blixt, 0, 0.32) : 1 - mjuk(blixt, 0.46, 1.9));
      } else vitt.satt(0);

      // ---------- Repet och bron ----------
      ruckel += dt;
      if (!q.bron) fallit = 0;
      else fallit += dt;
      const fall = q.bron ? klam(q.bron / N.faller) : 0, ska = (P / 2) * (1 - fall ** 2.3) + (q.bron > N.faller ? Math.abs(darr(q.bron - N.faller, 15, 5)) * 0.09 : 0) - (q.bron ? 0 : darr(ruckel, 26, 6) * 0.02);
      // Slocknar facklan får de göra om det. Då hissas bron upp igen, den står inte där uppe på en gång.
      if (q.bron) (legat = ska), (hissad = 0);
      else hissad = Math.min(1, hissad + dt / 0.9);
      const vinkel = q.bron ? ska : legat + (ska - legat) * mjuk(hissad);
      bro.rotation.x = vinkel;
      const Lb = BRO.z0 - BRO.z1 + 0.16;
      op.set(BRO.x, sin(vinkel) * Lb + cos(vinkel) * 0.12, BRO.z0 + 0.04 - cos(vinkel) * Lb + sin(vinkel) * 0.12);
      rep.borja();
      rep.lagg(hjul1, hjul2, 0.25 + 0.12 * darr(ruckel, 17, 3));
      rep.lagg(hjul2, op, q.bron ? 0.5 * (1 - fall) : 0.02);
      if (!q.bron) { rep.lagg(pinne, hjul1, 0.03 + 0.1 * Math.abs(darr(ruckel, 21, 4))); langt.set(GA.rep[0], 1.6, GA.rep[2]); }
      else {
        // Änden som gick av far upp och blir hängande från trissan.
        const slut = 4.9 - 3.6 * (1 - 0.72 * mjuk(fallit, 0, 0.8));
        ljusa.set(GA.mitt + sin(fallit * 3.1) * 0.5 * Math.exp(-fallit * 0.5), slut, GA.rep[2] + cos(fallit * 2.6) * 0.3 * Math.exp(-fallit * 0.5));
        rep.lagg(ljusa, hjul1, 0.02);
      }
      rep.klar();
      snurr.forEach((g) => { g.rotation.z = -5 * mjuk(fall) + (q.bron ? 0 : darr(ruckel, 20, 5) * 0.1); });
      const inne = q.iGallret(L);
      bett.rita(t, dt, { visa: inne && q.gnag < N.gnag && !sl, nara: Math.hypot(L.x - GA.rep[0], L.z - GA.rep[2]) < 1.3, fyllt: q.gnag });
      har.rita(t, dt, q.bar && !q.gnag && q.del === 1 && !sl && (inne || L.x < GA.x + 1.5) && !(S.x < GA.x + 3 && S.z < GA.z0 + 1), false);
      ta.rita(t, dt, !q.tagen && mz < Z0 + 15, Math.hypot(S.x - fat[0][0], S.z - fat[0][1]) < 1.7);

      // ---------- Fladdermössen ----------
      moss.rita(t, dt, topp, (n) => Math.abs((n < 2 ? GROTTA.svarmar[n][1] : fat[3][1]) - mz) < 26);
      q.svarm.forEach((e, n) => {
        const ringen = moss.ringar[n], flyger = e.lage === 'virvlar' && !sl;
        ringen.g.position.set(e.x, n === 2 ? 2.1 : 1.75, e.z + (n === 2 ? 0.9 : 1.5));
        ringen.rita(dt, flyger && Math.hypot(L.x - e.x, L.z - e.z) < N.mus.hor + 1, klam(e.samlad / 0.8), e.lage === 'borta' ? 9 : 9);
      });
      const e = q.svarm[1], lockar = e.lage === 'virvlar' && !sl && Math.hypot(S.x - e.x, S.z - e.z) < N.mus.lockas + 0.6;
      lyfter.g.position.set(e.x, 1.75, e.z + 1.4);
      lyfter.rita(t, dt, { visa: lockar, nara: true, haller: q.lyft > 0.5 });
      hallknapp.g.position.set(S.x, S.y + 2.75 + 0.3 * q.lyft, S.z);
      hallknapp.rita(t, dt, lockar && q.lyft < 0.6, true);

      // ---------- Ögonen i mörkret ----------
      LEDIGA.forEach(([x, y, z], i) => {
        const p = op.set(x, y, z), ljus = q.klar ? -9 : q.morkt(p).d, nar = Math.abs(z - mz) < 21, vill = sl ? (i % 2 || nar ? 1 : 0) : nar && ljus > 0.9 && q.tagen ? 1 : 0;
        blick[i] = mot(blick[i], vill, vill ? 2.4 : 9, dt);
        if (mork > 0.02) { const v = i * 2.4 + 0.4, d = 5.6 - 2.5 * mjuk(q.slocknat, 0.1, 1.05) + slump(i, 2) * 2.2; p.lerp(langt.set(mz ? (L.x + S.x) / 2 + cos(v) * d : 0, 0.5 + slump(i, 5) * 1.7, mz + sin(v) * d * 0.7 - 1), mork); }
        const blund = (t * (0.21 + slump(i, 3) * 0.12) + slump(i, 4)) % 1 < 0.035 ? 0.08 : 1, dx = (L.x + S.x) / 2 - p.x, dy = 0.6 - p.y;
        ogon.satt(i, p, (0.24 + slump(i, 1) * 0.16) * (0.5 + 0.5 * blick[i]), blick[i] * blund, klam(dx / 5, -1, 1), klam(dy / 2 - 0.2, -1, 1), Math.floor(slump(i, 6) * 3));
      });
      // De här sitter alltid kvar högt uppe, på hyllor och bakom droppstenar. De är större, tittar efter den som bär facklan och blundar sakta när ljuset kommer.
      VAKNA.forEach(([x, y, z, r, ton], i) => {
        const vill = q.tagen && !q.klar && !sl && Math.abs(z - mz) < 19 && z < bak + 1.5 && q.morkt(op.set(x, y, z)).d > 0.35 ? 1 : 0;
        vakna[i] = mot(vakna[i], vill, vill ? 1.5 : 3.2, dt);
        const u = (t * (0.13 + slump(i, 13) * 0.07) + slump(i, 14)) % 1, blund = u < 0.06 ? 1 - 0.95 * sin((u / 0.06) * P) : 1;
        ogon.satt(18 + i, op, r, vakna[i] * blund, klam((S.x - x) / 5, -1, 1), klam((0.6 - y) / 3, -1, 0.4), ton);
      });
      // Stenhundens egna ögon glöder till när någon tar facklan ur fatet.
      ogon.satt(15, op.set(0, 7.93 + 0.12 * vaknat, fram + 2.02), 1.95, vaknat * 0.62 * (sin(t * 0.7) > 0.985 ? 0.1 : 1), klam((S.x + L.x) / 8, -1, 1), -0.9, 1);
      // När det blir kolsvart syns bara hundarnas egna ögon. De tittar på varandra, och så blinkar de.
      for (const [n, h, d] of [[16, L, S], [17, S, L]] as const) {
        const stora = n === 17, u = q.slocknat, sen = stora ? 0.28 : 0.12, till = mork * mjuk(u, sen, sen + 0.12) * (Math.abs(u - (stora ? 0.62 : 0.78)) < 0.05 ? 0.1 : 1), at = Math.sign(d.x - h.x) || 1;
        ogon.satt(n, op.set(h.x, h.y + (stora ? 1.12 : 0.72), h.z + 0.75), stora ? 0.46 : 0.42, till, u < 0.7 ? at : -at * 0.6, -0.1, 3);
      }
      ogon.klart();

      // ---------- Gnistor ----------
      const spr = bar && q.kvar < 3 ? 1 : 0;
      glimt = Math.max(0, glimt - dt * 1.3);
      for (let i = 0; i < 46; i++) {
        const u = (t * (0.5 + slump(i, 2) * 0.5) + slump(i, 1)) % 1, vid = i < 24, v = slump(i, 7) * 6.28 + t;
        if (vid) gnista.satt(i, topp.x + cos(v) * 0.32 * u, topp.y + 0.1 + u * (0.8 + slump(i, 3)), topp.z + sin(v) * 0.32 * u, 0.035 + 0.03 * slump(i, 4), '#ffb648', lyser * (1 - u) * (i < 7 || spr || glimt > 0 ? 1 : 0) * (spr ? 1 : 0.7));
        else { const n = tanda[0]?.n ?? 0, [x, z] = fat[n]; gnista.satt(i, x + cos(v) * 0.4 * u, 1.3 + u * (1 + slump(i, 3) * 1.3), z + sin(v) * 0.4 * u, 0.04 + 0.03 * slump(i, 4), '#ff9d3a', styrka[n] * (1 - u) * (i < 30 || glimt > 0 ? 0.9 : 0) * (1 - mork)); }
      }
      gnista.klart();
    },
  };
}
