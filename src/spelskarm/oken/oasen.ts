import * as THREE from 'three';
import { PALMER, SJO, TALT, OKEN } from '../../varldar/oknen';
import { BRUS, boll, cyl, dimma, farga, glsl, ihop, kantad, pa, piller, ror, slump, svarv, tiden } from '../former';
import { Samling } from '../kontor/samling';
import { snitt } from '../kontor/snitt';
import { darr, klam, knappover, mjuk, mot, nara, type Del, type Scen } from './del';
import { F } from './farg';
import { kaktus, kruka, palm, P, stenar, tona, tuva, type G, type V3 } from './form';
import { fez, FEZAR, Hatten, krans } from './hattar';
import { kamelen, posera } from './kameler';
import { yta } from './mark';
import { okenvatten } from './soluret';
import { flytta, skarm } from './stilla';

/** Oasen mitt på dagen: sjön, palmerna, marknaden utan folk, kamelen som vill bli kliad och skålen som inte finns. */
const { sin, cos } = Math, STRIPOR: [string, string][] = [[F.turkos, '#fff6e2'], [F.korall, '#fff6e2'], [F.lapisljus, F.guldljus], [F.rosa, '#fff6e2']];
/** Något runt med ränder: `prof` är utsidan nerifrån och upp, och varje rand är ett eget stycke så att kanten blir skarp. */
const randig = (prof: [number, number][], n: number, [a, b]: [string, string], t = 0.7): G[] => Array.from({ length: n }, (_, i) => kantad(farga(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 2, (i / n) * P * 2, (P * 2) / n), i % 2 ? b : a), t));
/** Ett marknadsstånd: ett runt bord med tyg runt om, en stång i mitten och ett randigt tak med uddar. */
export function talt(nr: number, r = 1.3): G {
  const f = STRIPOR[nr % 4], k = r / 1.3, ut: G[] = [
    ...randig([[r * 0.93, 0.02], [r * 0.96, 0.45], [r * 0.97, 0.9]], 16, f), kantad(svarv([[0.01, 0.86], [r * 0.98, 0.86], [r * 1.04, 0.9], [r * 1.04, 0.97], [r * 0.98, 1], [0.01, 1]], '#c98a52', 34)),
    kantad(pa(cyl(0.06, 0.075, 2.5, '#b9814f', 10), 0, 2.1, 0)), ...randig([[r * 1.34, 2.5], [r * 1.02, 2.8], [r * 0.56, 3.1], [0.05, 3.36]], 14, f, 0.9), kantad(pa(boll(0.12, F.guld, 12), 0, 3.44, 0)),
  ];
  for (let i = 0; i < 14; i++) { const a = ((i + 0.5) / 14) * P * 2; ut.push(kantad(pa(boll(0.2, f[i % 2], 9), sin(a) * r * 1.325, 2.47, cos(a) * r * 1.325, [0, a, 0], [1.42 * k, 0.95, 0.16]), 0.7)); }
  return ihop(ut);
}
const frukt = (n: number, r: number, f: string[], R: number, y: number, fro: number): G[] => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + fro, q = R * Math.sqrt((i + 0.5) / n); return kantad(pa(boll(r * (0.9 + slump(i, fro) * 0.25), f[i % f.length], 9), sin(a) * q, y + (1 - q / R) * r * 1.5, cos(a) * q), 0.7); });
/** Varorna på bordet: kuddar och mattor, krukor, frukt eller lampor. */
function varor(nr: number): G[] {
  const y = 1.0, ut: G[] = [];
  const kudde = (x: number, h: number, z: number, f: string, v: number) => ut.push(kantad(pa(boll(0.32, f, 12), x, h, z, [0, v, 0], [1.15, 0.42, 1.0]), 0.8), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => kantad(flytta(pa(boll(0.05, F.guld, 6), a * 0.32, 0, b * 0.27), x, h, z, v), 0.5))));
  if (nr === 0) {
    kudde(-0.55, y + 0.13, 0.62, F.korall, 0.4); kudde(-0.5, y + 0.38, 0.6, F.guld, 0.9); kudde(0.35, y + 0.13, 0.82, F.lapisljus, -0.3);
    for (const [i, f] of [F.rod, F.turkos, F.lila].entries()) ut.push(kantad(pa(piller(0.15, 0.62, f), 0.92, y + 0.15 + (i === 2 ? 0.25 : 0), 0.34 - i * 0.32 + (i === 2 ? 0.46 : 0), [P / 2, 0, 0.2]), 0.8));
  } else if (nr === 1) {
    for (const [i, [x, z]] of ([[-0.72, 0.5], [-0.1, 0.86], [0.6, 0.62], [0.95, -0.1], [-0.95, -0.2]] as const).entries()) ut.push(flytta(kruka(0.2 + (i % 2) * 0.05, 0.42 + slump(i, 4) * 0.18, [F.lapisljus, F.guld, F.turkos, F.korall, F.lila][i], F.vit, (['vag', 'prick', 'tand'] as const)[i % 3], i % 2 === 0), x, y, z, i));
  } else if (nr === 2) {
    for (const [x, z, f] of [[-0.6, 0.6, ['#ff9a3c', '#ffb14e']], [0.24, 0.86, ['#7b3f2a', '#94512f']], [0.88, 0.3, ['#ffd84f', '#ffe27a']]] as const) ut.push(kantad(pa(svarv([[0.01, 0], [0.24, 0.02], [0.36, 0.12], [0.38, 0.16], [0.01, 0.13]], '#d9a566', 18), x, y, z)), ...frukt(12, f[0] === '#7b3f2a' ? 0.075 : 0.105, [...f], 0.28, y + 0.17, x).map((g) => g.translate(x, 0, z)));
    ut.push(kantad(pa(boll(0.24, '#4d9a4f', 14), -0.95, y + 0.2, -0.05, [0, 0, 0.3], [1.15, 1, 1])), kantad(pa(boll(0.2, '#66b35a', 14), -0.86, y + 0.18, -0.5)));
  } else for (const [i, [x, z]] of ([[-0.7, 0.58], [0, 0.9], [0.7, 0.55], [1, -0.1]] as const).entries()) ut.push(flytta(lykta([F.korall, F.turkosljus, F.guldljus, F.rosa][i], 1.15), x, y + 0.3, z));
  return ut;
}
/** En lykta av färgat glas mellan två guldlock. Mitten är mitt i glaset, och den hänger i en ögla 0,3 m upp. */
export function lykta(f: string, s = 1): G {
  const g = ihop([
    kantad(pa(boll(0.155, tona(f, '#fff2c8', -0.18, 0.2), 10), 0, 0, 0, [0, 0, 0], [1, 1.12, 1])), ...Array.from({ length: 4 }, (_, i) => kantad(pa(ror([[0, -0.17, 0.05], [0, 0, 0.165], [0, 0.17, 0.05]], 0.012, F.guld, 5, 3), 0, 0, 0, [0, (i / 4) * P * 2, 0]), 0.3)),
    kantad(svarv([[0.01, 0.14], [0.1, 0.14], [0.085, 0.19], [0.035, 0.27], [0.01, 0.28]], F.guld, 9), 0.7), kantad(svarv([[0.01, -0.25], [0.03, -0.24], [0.08, -0.17], [0.01, -0.15]], F.guldmork, 9), 0.7),
  ]);
  return flytta(g, 0, 0, 0, 0, s);
}
/** Ett snöre som hänger mellan två punkter, med lyktor på. */
function girlang(a: V3, b: V3, hang: number, n: number, fro: number): G[] {
  const vid = (f: number): V3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - hang * 4 * f * (1 - f), a[2] + (b[2] - a[2]) * f];
  return [kantad(ror(Array.from({ length: 13 }, (_, i) => vid(i / 12)), 0.024, '#a87a52', 26, 5), 0.25), ...Array.from({ length: n }, (_, i) => { const [x, y, z] = vid((i + 0.7) / (n + 0.4)); return flytta(lykta([F.korall, F.turkosljus, F.guldljus, F.rosa, F.lapisljus][(i + fro) % 5]), x, y - 0.31, z); })];
}
/** En stolpe med guldknopp, till lyktornas snören. */
const stolpe = (h: number): G => ihop([kantad(pa(cyl(0.07, 0.1, h, '#b9814f', 10), 0, h / 2, 0)), ...[0.3, 0.55, 0.8].map((f, i) => kantad(pa(cyl(0.1, 0.1, 0.1, [F.lapis, F.guld, F.korall][i], 10), 0, h * f, 0), 0.6)), kantad(pa(boll(0.13, F.guld, 10), 0, h + 0.06, 0))]);

/** Ringarna efter tassarna i vattnet. */
const vagor = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 9, 0));
function sjon({ vy, fast }: Scen) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-P / 2).scale(SJO.rx * 1.02, 1, SJO.rz * 1.02), okenvatten('oasvatten', 0, `
float sd=length((vQ.xz-vec2(${SJO.x.toFixed(1)},${SJO.z.toFixed(1)}))/vec2(${SJO.rx.toFixed(1)},${SJO.rz.toFixed(1)})),kv0=sd+(a-.5)*.05+sin(tid*.9+a*7.)*.006;
bv=mix(${glsl('#86e0d0')},bv,smoothstep(.98,.72,kv0));bv=mix(bv,vec3(.98,1.,.97),smoothstep(.925,.94,kv0)*.85);bv=mix(bv,vec3(.98,1.,.97),(smoothstep(.86,.868,kv0)-smoothstep(.885,.893,kv0))*.5*smoothstep(.4,.5,c));
for(int i=0;i<6;i++){float al=vr[i].z,av=abs(length(vQ.xz-vr[i].xy)-.25-al*1.25);bv=mix(bv,vec3(.98,1.,1.),(1.-smoothstep(.05,.1,av))*max(0.,1.-al)*.8);}
`, 'uniform vec4 vr[6];\n', { vr: { value: vagor } }));
  m.position.set(SJO.x, -0.09, SJO.z);
  m.receiveShadow = true;
  vy.rot.add(m);
  vy.bitar.push({ g: m, z: SJO.z, d: SJO.rz * 2 });
  const annars = vy.vattenyta;
  vy.vattenyta = (x, z) => (Math.hypot((x - SJO.x) / SJO.rx, (z - SJO.z) / SJO.rz) < 1 ? -0.09 : annars(x, z));
  // Näckrosorna, vassen och stenarna längs kanten.
  for (const [i, [a, f]] of ([[0.5, 0.74], [0.75, 0.8], [2.1, 0.78], [2.45, 0.72], [3.7, 0.8], [4.2, 0.76], [5.4, 0.78], [5.65, 0.7]] as const).entries()) {
    const x = SJO.x + sin(a) * SJO.rx * f, z = SJO.z + cos(a) * SJO.rz * f, r = 0.36 + slump(i, 3) * 0.2;
    fast.pynt.lagg(kantad(farga(new THREE.CylinderGeometry(r, r * 0.96, 0.035, 18, 1, false, 0.25, P * 2 - 0.5), i % 2 ? '#5bb865' : '#4aa463')), x, -0.06, z, a * 3);
    if (i % 2) fast.pynt.lagg(ihop(Array.from({ length: 13 }, (_, k) => { const inre = k > 7, b = (k / (inre ? 5 : 8)) * P * 2; return kantad(pa(boll(0.09, inre ? '#ffd3e2' : F.rosa, 7), sin(b) * (inre ? 0.05 : 0.12), inre ? 0.17 : 0.1, cos(b) * (inre ? 0.05 : 0.12), [cos(b) * (inre ? 0.3 : 0.75), 0, -sin(b) * (inre ? 0.3 : 0.75)], [0.6, 1.5, 0.6]), 0.5); }).concat(kantad(pa(boll(0.05, F.guld, 7), 0, 0.2, 0), 0.5))), x + 0.08, -0.03, z);
  }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * P * 2 + slump(i, 5) * 0.16, x = SJO.x + sin(a) * (SJO.rx + 0.42), z = SJO.z + cos(a) * (SJO.rz + 0.5);
    if (i % 3 === 0) fast.pynt.lagg(stenar(2, 0.26 + slump(i, 1) * 0.14, i), x, -0.05, z, i);
    else fast.pynt.lagg(tuva(0.24, 0.62 + slump(i, 8) * 0.5, 6, [F.bladmork, i % 2 ? F.bladljus : '#a9cf62'], i), x, -0.05, z, i);
  }
}

/** Skålen som inte finns: den darrar i värmen, och när någon kommer nära är den plötsligt någon annanstans. */
class Hagring {
  private m: THREE.Mesh;
  private u = { tid: tiden, syns: { value: 0 }, dn: dimma.nara, dl: dimma.langt };
  private plats = 0;
  private syns = 0;
  constructor({ vy }: Scen) {
    const skal = ihop([svarv([[0.01, 0], [0.8, 0], [1.0, 0.2], [1.06, 0.52], [0.98, 0.56], [0.88, 0.5], [0.01, 0.46]], F.lapisljus, 28), pa(cyl(0.86, 0.86, 0.04, '#9fe9f4', 26), 0, 0.5, 0)]), p = palm(3, 0.9, 2);
    this.m = new THREE.Mesh(ihop([skal, p.stam.translate(-1.1, 0, -0.5), p.blad.translate(-1.1, 0, -0.5)].map((g) => { const n = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(k)) n.deleteAttribute(k); return n; })), new THREE.ShaderMaterial({
      transparent: true, uniforms: this.u, vertexColors: true,
      vertexShader: 'uniform float tid,syns;varying vec3 vF;varying float vY,vD,vL;void main(){vec4 w=modelMatrix*vec4(position,1.);vY=position.y;w.x+=sin(position.y*7.-tid*5.)*(.035+.5*(1.-syns))*smoothstep(0.,.5,position.y+.2);vF=color;vL=.7+.35*normalize(normalMatrix*normal).y;vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}',
      fragmentShader: `${BRUS}uniform float tid,syns,dn,dl;varying vec3 vF;varying float vY,vD,vL;void main(){float s=.5+.5*sin(vY*26.-tid*7.),a=syns*(.5+.3*s)*(1.-smoothstep(dn,dl,vD));if(a<.02)discard;gl_FragColor=vec4(mix(vF*vL*1.15,vec3(1.,.95,.84),.24),a);\n#include <colorspace_fragment>\n}`,
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 2;
    vy.rot.add(this.m);
  }
  rita(o: Scen['o'], dt: number) {
    const q = o.oas, visar = !q.funnen && this.plats === q.plats;
    this.syns = mot(this.syns, +visar, visar ? 3 : 9, dt);
    if (this.syns < 0.03) this.plats = q.plats;
    const [x, z] = OKEN.oas.hagring[Math.min(this.plats, OKEN.oas.hagring.length - 1)];
    this.m.position.set(x, 0, z);
    this.m.visible = this.syns > 0.02;
    this.u.syns.value = this.syns;
  }
}

export function oasen(s: Scen): Del {
  const { vy, o, liten, stor, fast } = s, q = o.oas, H = vy.v.hundar, LUFT = snitt('', 'oaspalm');
  sjon(s);
  // ---------- Palmerna, marknaden och lyktorna ----------
  const fram: G[] = [], bak: G[] = [];
  PALMER.forEach(([x, z, h, lutar], i) => { const p = palm(h, lutar, i); (z > -205 ? fram : bak).push(flytta(p.stam, x, -0.05, z), flytta(p.blad, x, -0.05, z)); });
  TALT.forEach(([x, z], i) => { const v = Math.atan2(-x, 6); fram.push(flytta(talt(i), x, 0, z, v), ...varor(i).map((g) => flytta(kantad(g), x, 0, z, v))); });
  // Snörena med lyktor hänger längs gatans båda sidor, och tvärs över där man kommer in.
  const sto: V3[] = [-1, 1].flatMap((k) => [-179.4, -190.2, -201.4].map((z): V3 => [k * 14.65, 4.9, z]));
  sto.forEach(([x, , z]) => fram.push(flytta(stolpe(5), x, 0, z)));
  for (const k of [0, 3]) for (const n of [0, 1]) fram.push(...girlang(sto[k + n], sto[k + n + 1], 0.9, 5, k + n * 2));
  fram.push(...girlang([-14.65, 4.9, -179.4], [14.65, 4.9, -179.4], -0.9, 11, 1));
  skarm(vy, -193, 26, fram, 0.05, LUFT);
  skarm(vy, -219, 28, bak, 0.05, LUFT);
  // Utanför banan, på dynerna.
  for (let i = 0; i < 15; i++) {
    const sida = i % 2 ? 1 : -1, z = -180 - i * 4.4 - slump(i, 2) * 2, x = sida * (16.4 + slump(i, 5) * 6.5), y = yta(x, z) - 0.1;
    if (i % 5 === 3) fast.pynt.lagg(kaktus(1.5 + slump(i, 1), i), x, y, z, i);
    else { const p = palm(4.6 + slump(i, 8) * 2.4, -sida * (0.6 + slump(i, 9)), i); fast.pynt.lagg(p.stam, x, y, z).lagg(p.blad, x, y, z); }
    fast.pynt.lagg(tuva(0.45, 0.9, 7, [F.bladmork, F.bladljus], i), x + sida * 1.1, yta(x + sida * 1.1, z + 0.7) - 0.05, z + 0.7);
  }
  for (const [i, [x, z]] of ([[-14.2, -186.2], [14.3, -182.4], [14.4, -196], [-14.3, -193.6], [-14.3, -200.6], [14.2, -206.4]] as const).entries()) fast.pynt.lagg(kruka(0.4 + (i % 3) * 0.08, 0.9 + (i % 2) * 0.35, [F.korall, F.lapisljus, F.turkos][i % 3], F.vit, (['tand', 'vag', 'prick'] as const)[i % 3]), x, 0, z, i);

  // ---------- Ståndet med hattar ----------
  const [sx, sz] = OKEN.oas.stand, hattar: G[] = [flytta(talt(1, 1.05), 0, 0, 0)];
  FEZAR.forEach((f, i) => { const a = -0.75 + i * 0.75; hattar.push(...[pa(boll(0.17, '#e8b98c', 12), sin(a) * 0.66, 1.2, cos(a) * 0.66, [0, 0, 0], [1, 1.15, 1]), pa(cyl(0.05, 0.1, 0.14, '#b9814f', 9), sin(a) * 0.66, 1.05, cos(a) * 0.66)].map((g) => kantad(g)), flytta(fez(f), sin(a) * 0.66, 1.31, cos(a) * 0.66, a, 0.9)); });
  hattar.push(flytta(krans(), 0, 1.75, 0.12, [P / 2 - 0.15, 0, 0], 1.1));
  skarm(vy, sz, 4, hattar.map((g) => flytta(g, sx, 0, sz, 0.75)), 0.045, LUFT);
  const hatt = [liten, stor].map((_, n) => new Hatten(!!n)), knapp = (x: number, y: number, z: number) => [knappover(vy, 'skall', x, y, z, 0.66), knappover(vy, 'klibb', x, y, z, 0.66)], tahatt = knapp(sx, 4.15, sz + 0.2);

  // ---------- Kamelen som kliar ----------
  const [kx, kz] = OKEN.oas.kamel, djur = new Samling(0.045), kam = kamelen(djur, 2, 1.04), klia = knapp(kx, 2.75, kz);
  kam.g.position.set(kx, 0, kz);
  kam.g.rotation.y = -P / 2;
  vy.rot.add(kam.g);
  djur.bygg(vy, kz, 6);
  let blick = 0, nojd = 0;
  const hagring = new Hagring(s), steg = [0, 0];
  let nasta = 0;

  return {
    rita(bild, t, dt) {
      [liten, stor].forEach((i, n) => hatt[n].rita(bild.hundar[i], q.hatt[i], q.bytte[i]));
      if (!nara(vy, -178, -282, 34, 14)) return;
      for (const v of vagor) v.z = Math.min(9, v.z + dt * 1.3);
      // Tassarna gör ringar i vattnet.
      H.forEach((h, i) => {
        if (h.ombord || Math.hypot((h.x - SJO.x) / SJO.rx, (h.z - SJO.z) / SJO.rz) > 0.94 || h.y > 0.1) return;
        steg[i] += dt * (0.5 + Math.hypot(h.vx, h.vz) * 0.55);
        if (steg[i] < 1) return;
        steg[i] = 0;
        vagor[(nasta = (nasta + 1) % 6)].set(h.x, h.z, 0, 0);
        if (Math.hypot(h.vx, h.vz) > 3) vy.puff(h.x, 0.05, h.z, '#dff8fb', 5, 2.6);
      });
      // Hattarna och kamelen har en knapp i färgen på den som står där.
      const narmast = (x: number, z: number, r: number) => { const a = [liten, stor].map((i) => (H[i].y < 1.6 && !H[i].ombord ? Math.hypot(H[i].x - x, H[i].z - z) : 99)); const n = a[0] <= a[1] ? 0 : 1; return a[n] < r ? n : -1; };
      const a = narmast(sx, sz, 4.2), b = narmast(kx, kz, 4.2);
      tahatt.forEach((k, n) => k.rita(t, dt, a === n, Math.hypot(H[n ? stor : liten].x - sx, H[n ? stor : liten].z - sz) < 2.5));
      klia.forEach((k, n) => k.rita(t, dt, b === n && q.rap > 2, Math.hypot(H[n ? stor : liten].x - kx, H[n ? stor : liten].z - kz) < 2.3));
      // Den tuggar, tittar upp när någon kommer och sparkar med benet när det kliar skönt.
      blick = mot(blick, b >= 0 ? 1 : 0, 3, dt);
      nojd = mot(nojd, q.kliar < 1.6 ? 1 : 0, 6, dt);
      const rap = klam(q.rap / 0.18) * (1 - mjuk(q.rap, 0.75, 1.2));
      posera(kam, { ligg: 1, tugg: t * (1 + nojd * 0.3) + 5, lock: 0.8 - blick * 0.55 + nojd * 0.5 - rap, nick: 0.1 - blick * 0.12 - nojd * 0.25 - rap * 0.35, kliar: Math.exp(-q.kliar * 2.4), rap });
      kam.ben[1].under.rotation.x -= Math.abs(sin(t * 17)) * 0.9 * nojd * (q.kliar < 0.9 ? 1 : 0);
      kam.g.scale.setScalar(1.04 * (1 + darr(q.rap, 16, 4) * 0.05));
      hagring.rita(o, dt);
    },
    handelse(v, h) {
      if (h.typ === 'oken:hatt') vy.puff(h.x, h.y + 0.6, h.z, h.hund === liten ? '#8ec5ff' : '#ffd97a', 10, 3);
      if (h.typ === 'oken:kliar') vy.puff(h.x - 0.4, 1.1, h.z + 0.4, '#e8b98c', 6, 2.4);
      if (h.typ === 'oken:rapar') { const f = ([-1, 0, 1] as const).map((k) => k * 0.25); for (const k of f) vy.puff(h.x - 2, 1.75, h.z + k, '#b9d27c', 7, 3.4); void v; }
      if (h.typ === 'oken:hagring') vy.puff(h.x, 0.5, h.z, '#fff0d0', 16, 3);
    },
  };
}

