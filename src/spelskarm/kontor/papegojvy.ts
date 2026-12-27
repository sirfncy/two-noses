import * as THREE from 'three';
import { INST } from '../../installningar';
import { BUREN, DRAPLATS, DUKEN, GLASDORR, LURAR, LURPLATS, RABATTER, SLUSS, SLUSSPLATS, GLAS as VAGG } from '../../regler/kontor/papegojan';
import { boll, brada, cyl, glsl, ihop, lada, malatMaterial, pa, ring, ror, sak, slump, storblad, svarv, utanSkugga } from '../former';
import { Visare } from '../pilar';
import { VEMFARG } from '../ringar';
import { Repen } from '../slang';
import { blanda, darr, klam, lagg, mjuk, mot, nara, raknar, Tassplats, vaxer, type Del, type Scen } from './del';
import { GLAS, glasram, K, P, type G, type V3 } from './form';
import { Papegojfigur } from './papegojfigur';
import { HALV } from './rum';
import { Samling } from './samling';
import { VAGG as MEDHAL } from './snitt';
import { Stel } from './stel';

/**
 * Salen där allt lyssnar på röst. I varje rum står en lur av mässing. Därifrån går ett rör som syns hela vägen, över dörren och vidare till papegojans bur, och ett skall syns som en bula av ljus på väg genom det.
 * Duken över buren dras ner av ett rep från varje rum.
 */
const { sin, cos, max, min, abs, hypot, atan2 } = Math, V = THREE.Vector3, SK = VEMFARG.skall, KL = VEMFARG.klibb;
const MASSING = '#e9b44c', LJUS = '#ffd877', MORK = '#a8702a', KORALL = '#ff6f5c', T = INST.kontor.papegoja;
/** Rören ligger halvt nere i golvet och går över dörrarna på den här höjden. Kupolen på buren börjar vid `KUPOL` och är en meter hög. Fågeln är `STOR` gånger större än den är ritad och tittar åt `FRAM`, dit burens öppning är vänd. */
const Y = 0, HOG = 3.62, BX = BUREN.x, BZ = BUREN.z, R = BUREN.r, KUPOL = BUREN.h - 1, PINNE = 0.62, STOR = 1.24, FRAM = -0.3, HORN = R + 0.86;
/** Burens utsida, räknat från toppen och utåt: först längs kupolen och sedan rakt ner. */
const RUND = 1.86, HEL = RUND + KUPOL + 0.24, sidan = (s: number): [r: number, y: number] => (s < RUND ? [R * sin((s / RUND) * (P / 2)), KUPOL + cos((s / RUND) * (P / 2))] : [R, KUPOL - (s - RUND)]);

// ---------- Rören ----------
/** Ett rör genom punkterna, med mjuka hörn. Varje hörn i formen vet hur långt in i röret det sitter. `vid` svarar hur långt det är till en plats. */
function roret(p: V3[], nr: number, r = 0.1): { g: G; langd: number; vid(q: V3): number } {
  const q = p.map((v) => new V(...v)), mitt = [q[0].clone()];
  const rakt = (till: THREE.Vector3) => { const fran = mitt[mitt.length - 1].clone(), n = max(1, Math.round(fran.distanceTo(till) / 0.34)); for (let i = 1; i <= n; i++) mitt.push(fran.clone().lerp(till, i / n)); };
  for (let i = 1; i < q.length - 1; i++) {
    const bak = q[i - 1].clone().sub(q[i]), fram = q[i + 1].clone().sub(q[i]), h = min(0.36, bak.length() / 2.2, fram.length() / 2.2), a = q[i].clone().addScaledVector(bak.normalize(), h), b = q[i].clone().addScaledVector(fram.normalize(), h);
    rakt(a);
    for (let k = 1; k <= 5; k++) mitt.push(a.clone().multiplyScalar((1 - k / 5) ** 2).addScaledVector(q[i], 2 * (k / 5) * (1 - k / 5)).addScaledVector(b, (k / 5) ** 2));
  }
  rakt(q[q.length - 1]);
  const m = 8, lage: number[] = [], normal: number[] = [], farg: number[] = [], langd: number[] = [], nrs: number[] = [], index: number[] = [], till: number[] = [], fram = new V(), a = new V(0.02, 1, 0.01), b = new V(), n = new V(), c = new THREE.Color(MASSING);
  let L = 0;
  mitt.forEach((s, i) => {
    fram.subVectors(mitt[min(mitt.length - 1, i + 1)], mitt[max(0, i - 1)]).normalize();
    a.addScaledVector(fram, -a.dot(fram)).normalize();
    b.crossVectors(fram, a);
    if (i) L += s.distanceTo(mitt[i - 1]);
    till.push(L);
    for (let j = 0; j < m; j++) {
      const v = (j / m) * 2 * P;
      n.set(0, 0, 0).addScaledVector(a, cos(v)).addScaledVector(b, sin(v));
      normal.push(n.x, n.y, n.z);
      lage.push(s.x + n.x * r, s.y + n.y * r, s.z + n.z * r);
      farg.push(c.r, c.g, c.b);
      langd.push(L);
      nrs.push(nr);
      if (i < mitt.length - 1) index.push(i * m + j, i * m + ((j + 1) % m), (i + 1) * m + j, (i + 1) * m + j, i * m + ((j + 1) % m), (i + 1) * m + ((j + 1) % m));
    }
  });
  const g = new THREE.BufferGeometry().setIndex(index);
  for (const [namn, tal, s] of [['position', lage, 3], ['normal', normal, 3], ['color', farg, 3], ['langd', langd, 1], ['nr', nrs, 1]] as const) g.setAttribute(namn, new THREE.Float32BufferAttribute(tal, s));
  return { g, langd: L, vid: (s) => { const e = new V(...s); return till[mitt.reduce((bast, u, i) => (u.distanceTo(e) < mitt[bast].distanceTo(e) ? i : bast), 0)]; } };
}
const RORVAG: V3[][] = [
  [[LURAR[0].x, Y, LURAR[0].z], [LURAR[0].x, Y, -58.55], [5.72, Y, -58.55], [5.72, HOG, -58.55], [11.28, HOG, -58.55], [11.28, HOG, -59.45], [11.28, Y, -59.45], [12.3, Y, -59.45], [12.3, Y, -69.85], [12.3, 2.9, -69.85], [10.8, 3.3, -71], [BX + HORN - 0.04, BUREN.y + 1.75, BZ]],
  [[LURAR[1].x, Y, LURAR[1].z], [-12.2, Y, -61.7], [-12.2, Y, -76.18], [-3.42, Y, -76.18], [-3.42, HOG, -76.18], [-3.42, HOG, -75.3], [3.42, HOG, -75.3], [4.5, 3.6, -73.9], [BX - HORN + 0.04, BUREN.y + 1.75, BZ]],
  [[LURAR[2].x, Y, LURAR[2].z], [LURAR[2].x, Y, -82.5], [-3.42, Y, -82.5], [-3.42, HOG, -82.5], [-3.42, HOG, -76.3]],
];

/** En tratt som är öppen åt +z: mässing utanpå och hundens blå färg inuti. Origo är där den sitter fast. */
const tratten = (s: number, inne: string): G => ihop([
  svarv([[0.085, 0], [0.11, 0.2], [0.17, 0.42], [0.3, 0.64], [0.52, 0.82], [0.72, 0.92]], MASSING, 28).rotateX(P / 2), svarv([[0.7, 0.93], [0.48, 0.8], [0.27, 0.62], [0.14, 0.42], [0.07, 0.24], [0, 0.22]], inne, 28).rotateX(P / 2), pa(ring(0.72, 0.055, LJUS, P * 2, [7, 30]), 0, 0, 0.93),
]).scale(s, s, s);
/** Foten och halsen till en lur. */
const lurfoten = (): G => ihop([svarv([[0.52, 0], [0.52, 0.08], [0.36, 0.16], [0.14, 0.26], [0.1, 0.42], [0, 0.42]], MASSING, 26), pa(ring(0.5, 0.045, LJUS, P * 2, [6, 28]), 0, 0.08, 0, [P / 2, 0, 0]), ror([[0, 0.3, 0], [0, 0.75, -0.17], [0, 1.1, -0.42], [0, 1.32, -0.36], [0, 1.31, -0.1]], 0.088, MASSING, 18, 8)]);

/** Öppningen fram i buren: så bred är den åt var sida, i radianer, och så hög är bågen. Buren står alltid öppen. Papegojan bor där för att den vill. */
const GLUGG = 0.7, bagen = (v: number) => (abs(v) < GLUGG ? 2 + 0.9 * Math.sqrt(1 - (v / GLUGG) ** 2) : 0.1);
/** Buren: golvet, spjälorna som möts i kupolen, pinnen och matskålen. Origo är burens golv, och öppningen är åt +z. */
function burform(): G[] {
  const vid = (v: number, y: number): V3 => { const r = y > KUPOL ? R * Math.sqrt(max(0.01, 1 - (y - KUPOL) ** 2)) : R; return [sin(v) * r, y, cos(v) * r]; };
  const spjala = (v: number): V3[] => { const y0 = bagen(v); return [...[0.1, 1.05, KUPOL].filter((y) => y > y0 + 0.15), ...[0.34, 0.62, 0.84, 0.96].map((q) => KUPOL + q).filter((y) => y > y0 + 0.08)].reduce<V3[]>((p, y) => [...p, vid(v, y)], [vid(v, y0)]).concat([[0, BUREN.h, 0]]); };
  const rad = (y: number, h: number): V3[] => Array.from({ length: 37 }, (_, i) => vid(h + (i / 36) * (P * 2 - 2 * h), y));
  return [
    svarv([[0.3, -0.36], [0.62, -0.3], [1.3, -0.14], [1.48, -0.02], [1.48, 0.12], [1.39, 0.17], [1.36, 0.03], [0, 0.03]], MASSING, 40), svarv([[0.6, -1.04], [0.54, -0.95], [0.25, -0.82], [0.2, -0.5], [0.34, -0.34]], MASSING, 26),
    ...Array.from({ length: 15 }, (_, i) => ror(spjala(((i + 0.5) / 15) * P * 2 - P), 0.03, LJUS, 13, 5)), ror(rad(1.05, GLUGG), 0.038, MASSING, 44, 6), ror(rad(KUPOL, GLUGG), 0.038, MASSING, 44, 6),
    // Bågen runt öppningen.
    ror([vid(-GLUGG, 0.14), vid(-GLUGG, 0.85), ...Array.from({ length: 13 }, (_, i): V3 => { const v = -GLUGG * cos((i / 12) * P) * 0.999; return vid(v, bagen(v)); }), vid(GLUGG, 0.85), vid(GLUGG, 0.14)], 0.052, MASSING, 46, 7),
    svarv([[0.17, BUREN.h - 0.05], [0.22, BUREN.h + 0.04], [0.1, BUREN.h + 0.12], [0.1, BUREN.h + 0.22], [0, BUREN.h + 0.22]], MASSING, 18), pa(ring(0.17, 0.045, LJUS, P * 2, [6, 20]), 0, BUREN.h + 0.36, 0),
    pa(cyl(0.072, 0.072, R * 1.96, K.tramork, 10), 0, PINNE - 0.07, 0, [0, 0, P / 2]), pa(svarv([[0.16, 0], [0.26, 0.23], [0.22, 0.24], [0.16, 0.17], [0, 0.17]], K.rod, 16), -0.86, 0.03, 0.62), ...[0, 1, 2, 3, 4].map((i) => pa(boll(0.05, i % 2 ? '#f6e3b0' : '#6a5a4a', 6), -0.86 + sin(i * 1.3) * 0.1, 0.23, 0.62 + cos(i * 1.3) * 0.1)),
  ];
}

// ---------- Duken ----------
const RADER = 20, VARV = 44;
/** Duken över buren. När den är uppe är den hopknycklad till en liten mössa på toppen, och när repet dras glider den ner längs buren tills den når golvet. */
class Duken {
  readonly g;
  /** Så långt ner från toppen, längs burens utsida, är kanten just nu. */
  kant = 0;
  private geo = new THREE.BufferGeometry();
  private forr = '';
  constructor() {
    const n = (RADER + 1) * (VARV + 1), index: number[] = [], duk = new Float32Array(n * 2), lage = new THREE.BufferAttribute(new Float32Array(n * 3), 3), normal = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    for (let i = 0; i <= RADER; i++) for (let j = 0; j <= VARV; j++) {
      duk.set([j / VARV, i / RADER], (i * (VARV + 1) + j) * 2);
      const a = i * (VARV + 1) + j;
      if (i < RADER && j < VARV) index.push(a, a + VARV + 1, a + 1, a + 1, a + VARV + 1, a + VARV + 2);
    }
    for (const q of [lage, normal]) q.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', lage).setAttribute('normal', normal).setAttribute('kontur', normal).setAttribute('duk', new THREE.BufferAttribute(duk, 2)).setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)).setIndex(index);
    this.satt(0, 0, 0, 0);
    // Månar och prickar i vävens egna mått, så att de följer med i vecken.
    const m = malatMaterial('papegojduk', `vec2 dq=vec2(vDuk.x*9.,vDuk.y*4.6);dq.x+=mod(floor(dq.y),2.)*.5;vec2 dc=floor(dq);dq=fract(dq)-.5;
float dfig=mod(dc.x+dc.y*2.,3.)<.5?(1.-smoothstep(.22,.245,length(dq)))*smoothstep(.17,.195,length(dq-vec2(.1,.07))):1.-smoothstep(.065,.085,length(dq));
diffuseColor.rgb=mix(mix(${glsl('#8a4f9c')},${glsl('#fff1d8')},dfig),${glsl('#ffb9cf')},step(.955,vDuk.y));`, { huvud: 'varying vec2 vDuk;\n', horn: ['attribute vec2 duk;varying vec2 vDuk;\n', 'vDuk=duk;'] });
    m.side = THREE.DoubleSide;
    this.g = sak(this.geo, 0.045, m);
    this.g.traverse((q) => (q.frustumCulled = false));
  }
  /** `ner` är hur långt ner den är dragen, `andas` hur mycket den buktar ut, `puff` en knuff inifrån och `t` tiden för fladdret. */
  satt(ner: number, andas: number, puff: number, t: number) {
    const nyckel = `${ner.toFixed(3)} ${andas.toFixed(3)} ${puff.toFixed(3)}`;
    if (nyckel === this.forr) return;
    this.forr = nyckel;
    const lage = this.geo.attributes.position, kant = (this.kant = blanda(0.52, HEL, ner)), fladder = sin(ner * P), hop = (1 - ner) ** 2;
    for (let i = 0; i <= RADER; i++) {
      const u = i / RADER, w = mjuk(u, 0.3, 1), [r0, y0] = sidan(max(0.02, u * kant)), [r1, y1] = sidan(u * kant + 0.05), ut = atan2(r1 - r0, y0 - y1), tjock = 0.075 + hop * (0.05 + 0.13 * abs(sin(u * P * 2.6))) * mjuk(u, 0, 0.12) + 0.05 * andas * w;
      for (let j = 0; j <= VARV; j++) {
        // Skarven är baktill.
        const v = (j / VARV) * 2 * P + P, veck = sin(v * 9 + 0.7 * sin(v * 3)), framat = max(0, cos(v)) ** 6;
        const d = tjock + (0.012 + 0.07 * w) * veck * blanda(0.75, 1, ner) + 0.05 * w * fladder * sin(v * 4 + t * 11) + 0.22 * puff * framat * sin(u * P), r = r0 + d * cos(ut);
        lage.setXYZ(i * (VARV + 1) + j, sin(v) * r, y0 + d * sin(ut) + w * (0.05 * sin(v * 9 + 1) + 0.09 * fladder * sin(v * 3 + t * 9)), cos(v) * r);
      }
    }
    lage.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}

/** Rabatten: en vit låda med träkant, full av stora blad, buskar och blommor. Nära slussen och längst bak är allt lågt, så att hundarna syns. */
function rabatten({ x0, x1, z0, z1 }: (typeof RABATTER)[number], fro: number, pensel: Scen['pensel']) {
  const b = x1 - x0, d = z0 - z1, x = (x0 + x1) / 2, z = (z0 + z1) / 2, BLAD = ['#4da06a', '#74bf78', '#3f8f6a', '#9ad486', '#54ab92'], BLOM = ['#ff9fc0', '#fffaf0', '#ff9a6c', '#ffd35c'];
  pensel.stort(z, pa(lada(b, 0.72, d, '#fff6ea', 0.16), x, 0.36, z), pa(brada(b - 0.4, 0.04, d - 0.4, '#5f9a5c'), x, 0.73, z), ...[-1, 1].flatMap((s) => [pa(lada(b + 0.08, 0.15, 0.26, K.tra, 0.06), x, 0.74, z + s * (d / 2 - 0.1)), pa(lada(0.26, 0.15, d + 0.08, K.tra, 0.06), x + s * (b / 2 - 0.1), 0.74, z)]));
  let n = fro * 100;
  for (let i = 0; i * 1.5 < d - 1.2; i++) for (let j = 0; j * 1.55 < b - 1.2; j++) {
    const px = x0 + 0.85 + j * 1.55 + (slump(++n, 1) - 0.5) * 0.7, pz = z0 - 0.8 - i * 1.5 - (slump(n, 2) - 0.5) * 0.6, tilt = hypot(px - BX, pz - BZ);
    if (tilt < 0.8 || px > 13.6 || px < -13.6) continue;
    const lag = tilt < 2 || abs(px) < 5 || pz > z0 - 1.2 || pz < z1 + 1.6, sort = lag ? 2 : Math.floor(slump(n, 3) * 3), s = 0.85 + slump(n, 4) * 0.35;
    if (sort < 2) pensel.smatt(pz, ...Array.from({ length: sort ? 6 : 7 }, (_, k) => { const a = (k / (sort ? 6 : 7)) * P * 2 + slump(n, 5) * 3; return pa(storblad((sort ? 1.45 : 1.02) * s * (0.85 + slump(n * 7 + k, 6) * 0.3), sort ? 0.6 : 0.4, BLAD[(n + (k % 2)) % 5], [7, 5]), px + sin(a) * 0.12, 0.72, pz + cos(a) * 0.12, [k % 2 ? 0.3 : 0.56, a, 0] as V3, [sort ? 0.55 : 1, 1, 1]); }));
    else {
      // Buskar i olika storlekar som växer ihop, och på varannan sitter det blommor.
      pensel.smatt(pz, ...[0, 1, 2, 3].map((k) => pa(boll(0.45 * s - k * 0.05, BLAD[(n + (k > 1 ? 1 : 0)) % 5], 9), px + sin(k * 1.9 + n) * 0.42 * +(k > 0), 0.84 + (k === 0 ? 0.12 : 0), pz + cos(k * 1.9 + n) * 0.4 * +(k > 0), [0, 0, 0], [1, 0.8, 1])));
      if (n % 2) pensel.smatt(pz, ...[0, 1, 2, 3, 4].map((k) => pa(boll(k % 5 ? 0.095 : 0.12, BLOM[n % 4], 7), px + sin(k * 1.4 + n * 2) * 0.4, 1.12 + (k % 2) * 0.13, pz + 0.08 + cos(k * 1.4 + n * 2) * 0.36)));
    }
  }
}
/** En snarkning: ett litet Z. */
const zeta = (): G => ihop([pa(brada(0.46, 0.1, 0.08, '#fff6e2'), 0, 0.24, 0), pa(brada(0.6, 0.1, 0.08, '#fff6e2'), 0, 0, 0, [0, 0, 0.86]), pa(brada(0.46, 0.1, 0.08, '#fff6e2'), 0, -0.24, 0)]);

/** Repen till duken går upp längs buren åt de här hållen, så här långt från mitten. */
const SIDOR = [FRAM - 1, FRAM + 1], UTE = R + 0.22;
export function papegojan({ vy, pensel, k, liten, stor }: Scen): Del {
  const q = k.fagel, H = vy.v.hundar, S = new Samling(0.045), zM = -68, D = 46;
  // ---------- Rören ----------
  const ror3 = RORVAG.map((p, i) => roret(p, i)), puls = { value: new V(-99, -99, -99) }, svar = { value: new V(-99, -99, -99) };
  const DORR = [ror3[0].vid([VAGG.x, HOG, -58.55]), ror3[1].vid([SLUSS.x, HOG, -75.3]), ror3[2].langd], IN = ror3[1].vid([-3.42, HOG, -76.18]);
  const valj = (u: string, nr: string) => `(${nr}<.5?${u}.x:${nr}<1.5?${u}.y:${u}.z)`;
  const rormat = malatMaterial('talror', `diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#6fc0ff')}*1.35,1.-smoothstep(.5,1.4,abs(vLa-${valj('puls', 'vNr')})));
diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#ff8a72')}*1.35,1.-smoothstep(.5,1.4,abs(vLa-${valj('svar', 'vNr')})));`, { huvud: 'uniform vec3 puls,svar;varying float vLa,vNr;\n', uniformer: { puls, svar }, horn: ['attribute float langd,nr;uniform vec3 puls,svar;varying float vLa,vNr;\n', `vLa=langd;vNr=nr;{float la=langd-${valj('puls', 'nr')},lb=langd-${valj('svar', 'nr')};transformed+=normal*.1*(exp(-la*la*2.)+exp(-lb*lb*2.));}\n`] });
  const rg = sak(ihop(ror3.map((r) => r.g)), 0.04, rormat);
  vy.rot.add(rg);
  vy.bitar.push({ g: rg, z: zM, d: D });

  // ---------- Lurarna ----------
  const lurar = LURAR.map((l, n) => {
    const v = atan2(LURPLATS[n][0] - l.x, LURPLATS[n][1] - l.z), g = new THREE.Group(), led = S.sak(tratten(1, SK));
    pensel.stort(l.z, pa(lurfoten(), l.x, 0, l.z, [0, v, 0]));
    g.position.set(l.x, 1.31, l.z);
    g.rotation.y = v;
    led.position.z = -0.12;
    g.add(led);
    vy.rot.add(g);
    return led;
  });
  // Rören slutar i en tratt på var sin sida om buren.
  for (const s of [-1, 1]) pensel.stort(BZ, pa(tratten(0.52, MORK), BX + s * HORN, BUREN.y + 1.75, BZ, [0, -s * (P / 2), 0]));

  // ---------- Glaset ----------
  const ramar: G[] = [], rutor: { a: V3; b: V3 }[] = [];
  const vagg = (x: number, z: number, b: number, delar: number, sidan = false) => {
    ramar.push(pa(glasram(b, 3.4, delar, 0.2).ram, x, 0, z, [0, sidan ? P / 2 : 0, 0]));
    rutor.push(sidan ? { a: [x, 0.3, z - b / 2], b: [x, 3.3, z + b / 2] } : { a: [x - b / 2, 0.3, z], b: [x + b / 2, 3.3, z] });
  };
  const mellan = (a: number, b: number, z: number, delar: number) => vagg((a + b) / 2, z, b - a, delar), kantA = VAGG.x - VAGG.b / 2, kantB = VAGG.x + VAGG.b / 2;
  mellan(-HALV, kantA, VAGG.z, 4);
  mellan(kantB, HALV, VAGG.z, 1);
  for (const s of [-1, 1]) (mellan(...(s < 0 ? [-HALV, -3.05] : [3.05, HALV]) as [number, number], GLASDORR.z, 3), vagg(s * 3.15, (SLUSS.z0 + SLUSS.z1 + 0.3) / 2, SLUSS.z0 - SLUSS.z1 - 0.3, 2, true));
  mellan(-3.1, SLUSS.x - SLUSS.dorr / 2, SLUSS.z0, 1);
  // Bommarna över dörrarna, som rören ligger på, och hålet i väggen där repet går igenom.
  ramar.push(pa(lada(VAGG.b + 0.5, 0.3, 0.42, K.mint, 0.1), VAGG.x, 3.42, VAGG.z), pa(lada(6.5, 0.3, 0.42, K.mint, 0.1), 0, 3.42, SLUSS.z0), pa(lada(6.5, 0.3, 0.42, K.mint, 0.1), 0, 3.42, GLASDORR.z));
  for (const s of [-1, 1]) ramar.push(pa(lada(0.36, 3.55, 0.42, K.mint, 0.1), VAGG.x + s * (VAGG.b / 2 + 0.05), 1.77, VAGG.z), pa(lada(0.32, 3.55, 0.42, K.mint, 0.1), s * 3.15, 1.77, SLUSS.z0), pa(lada(0.32, 3.55, 0.42, K.mint, 0.1), s * 3.15, 1.77, GLASDORR.z));
  const E = new V(BX, 0.14, RABATTER[1].z0 + 0.2), hal = new V(blanda(DUKEN[0].x, E.x, (DUKEN[0].z - VAGG.z) / (DUKEN[0].z - E.z)), 0.16, VAGG.z), topp = new V(6.3, 3.78, GLASDORR.z - 0.26), trissa = new V(BX + R + 0.24, BUREN.y + 0.06, BZ + 0.1);
  ramar.push(...[-1, 1].map((s) => pa(ring(0.17, 0.06, MASSING, P * 2, [7, 20]), hal.x, 0.2, VAGG.z + s * 0.17)), pa(cyl(0.15, 0.15, 0.36, '#3a2b3a', 14), hal.x, 0.2, VAGG.z, [P / 2, 0, 0]));
  // Öglan i rabattens kant och trissorna som repen löper över.
  ramar.push(pa(ring(0.15, 0.055, MASSING, P * 2, [7, 20]), E.x, 0.17, E.z + 0.03, [P / 2, 0, 0]), pa(lada(0.5, 0.4, 0.12, MASSING, 0.05), E.x, 0.2, E.z - 0.16));
  for (const p of [topp, trissa]) ramar.push(pa(cyl(0.19, 0.19, 0.12, LJUS, 18), p.x, p.y - 0.1, p.z, p === topp ? [0, 0, P / 2] : [P / 2, 0, 0]), pa(cyl(0.07, 0.07, 0.3, MORK, 10), p.x, p.y - 0.1, p.z, p === topp ? [0, 0, P / 2] : [P / 2, 0, 0]));
  // Två öglor vid burens golv, på var sin sida om öppningen, så att repen aldrig hänger framför papegojan.
  ramar.push(...SIDOR.map((v) => pa(ring(0.1, 0.04, MASSING, P * 2, [6, 16]), BX + sin(v) * UTE, BUREN.y + 0.04, BZ + cos(v) * UTE, [P / 2, 0, 0])));
  for (const g of ramar) { g.computeBoundingBox(); pensel.stort((g.boundingBox!.min.z + g.boundingBox!.max.z) / 2, g); }
  // Dörrarna: två halvor i den första och den sista, och en hel i slussen, med prickar så att de syns.
  const blad = (b: number, f: string) => S.lagg(vy, [glasram(b, 3.25, 1, 0.2).ram, ...Array.from({ length: Math.round(b / 0.5) }, (_, j, { length } = { length: Math.round(b / 0.5) }) => pa(cyl(0.12, 0.12, 0.03, f, 14), (j - (length - 1) / 2) * 0.46, 1.5 + (j % 2) * 0.24, 0.02, [P / 2, 0, 0]))], 0, 0, 0);
  const bladen = [
    ...[-1, 1].map((s) => ({ d: blad(VAGG.b / 2, '#ff9fc0'), b: VAGG.b / 2, z: VAGG.z + 0.2, x: (g: number) => VAGG.x + s * (VAGG.b / 4 + g * (VAGG.b / 2 - 0.12)), nr: 0 })),
    { d: blad(SLUSS.dorr, '#ff9fc0'), b: SLUSS.dorr, z: SLUSS.z0 - 0.2, x: (g: number) => SLUSS.x - g * (SLUSS.dorr - 0.16), nr: 1 },
    ...[-1, 1].map((s) => ({ d: blad(GLASDORR.bredd / 2, '#ff9fc0'), b: GLASDORR.bredd / 2, z: GLASDORR.z + 0.2, x: (g: number) => s * (GLASDORR.bredd / 4 + g * (GLASDORR.bredd / 2 - 0.12)), nr: 2 })),
  ];
  const fasta = rutor.length, geo = new THREE.BufferGeometry(), horn = new THREE.BufferAttribute(new Float32Array((fasta + bladen.length) * 12), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', horn).setIndex(Array.from({ length: fasta + bladen.length }, (_, i) => [0, 1, 2, 0, 2, 3].map((e) => i * 4 + e)).flat());
  const rutan = (i: number, a: V3, b: V3) => horn.array.set([a[0], a[1], a[2], b[0], a[1], b[2], b[0], b[1], b[2], a[0], b[1], a[2]], i * 12);
  rutor.forEach((r, i) => rutan(i, r.a, r.b));
  const glaset = new THREE.Mesh(geo, GLAS);
  glaset.renderOrder = 2;
  glaset.frustumCulled = false;
  vy.rot.add(glaset);
  vy.bitar.push({ g: glaset, z: zM, d: D });
  // Lampan över varje dörr: grön när den är öppen.
  const lampor = new THREE.InstancedMesh(boll(0.17, '#ffffff', 14), malatMaterial('dorrlampa', 'diffuseColor.rgb*=1.25;'), 3), o = new THREE.Object3D(), c = new THREE.Color(), GRON = new THREE.Color('#6fdc7c');
  [[VAGG.x, VAGG.z], [SLUSS.x, SLUSS.z0], [0, GLASDORR.z]].forEach(([x, z], i) => { o.position.set(x, 3.4, z + 0.24); o.updateMatrix(); lampor.setMatrixAt(i, o.matrix); lampor.setColorAt(i, GRON); });
  lampor.frustumCulled = false;
  utanSkugga(lampor);
  vy.rot.add(lampor);
  vy.bitar.push({ g: lampor, z: zM, d: D });

  // ---------- Buren, papegojan, duken och repen ----------
  RABATTER.forEach((r, i) => rabatten(r, i + 1, pensel));
  lagg(vy, burform(), BX, BUREN.y, BZ, { kant: 0.024, d: 4, skugga: false }).rotation.y = FRAM;
  const fagel = new Papegojfigur(S);
  fagel.g.position.set(BX, BUREN.y + PINNE, BZ);
  fagel.g.rotation.y = FRAM;
  fagel.g.scale.setScalar(STOR);
  vy.rot.add(fagel.g);
  const duk = new Duken();
  duk.g.position.set(BX, BUREN.y, BZ);
  vy.rot.add(duk.g);
  vy.bitar.push({ g: duk.g, z: BZ, d: 4 });
  const knopp = () => ihop([boll(0.27, KL, 18), pa(svarv([[0.2, 0], [0.16, 0.12], [0.08, 0.2], [0, 0.2]], '#fff6e2', 14), 0, 0.19, 0), pa(ring(0.262, 0.03, '#fff6e2', P * 2, [5, 24]), 0, 0, 0, [P / 2, 0, 0])]);
  const knoppar = DUKEN.map((d) => S.lagg(vy, knopp(), d.x, 0.27, d.z, 0.04));
  DUKEN.forEach((_, n) => vy.grepp.set(`duken${n}`, () => ({ p: knoppar[n].position.toArray() as V3, r: 0.27, ut: 0.45 })));
  // Bladen i dörrarna får titthål som väggarna, annars skymmer de hundarna när de står öppna.
  S.bygg(vy, zM, D, MEDHAL);
  const rep = new Repen(130, 0.05);
  vy.rot.add(rep.g);
  vy.bitar.push({ g: rep.g, z: zM, d: D });

  // ---------- Det som syns när något hörs ----------
  const vagor = new Stel(vy, [0, 1, 2].map(() => ring(0.5, 0.055, KORALL, 1.7, [6, 14]).rotateZ(-0.85)), BZ, 6, 0.03), zz = new Stel(vy, [0, 1, 2].map(zeta), BZ, 8, 0.03);
  utanSkugga(vagor.g);
  utanSkugga(zz.g);
  // Drömmen: en tankebubbla med ett skall i den lillas färg.
  const drom = new THREE.Group();
  drom.add(sak(ihop([...([[0, 0, 0.62], [-0.58, -0.1, 0.42], [0.58, -0.08, 0.46], [0.18, 0.3, 0.46], [-0.26, 0.26, 0.42]] as V3[]).map(([x, y, r]) => pa(boll(r, '#fffdf6', 16), x, y, 0, [0, 0, 0], [1, 0.9, 0.45])), pa(boll(0.2, '#fffdf6', 12), 1.02, -0.7, 0), pa(boll(0.12, '#fffdf6', 10), 1.36, -1.02, 0), pa(boll(0.17, SK, 14), -0.4, 0, 0.32, [0, 0, 0], [1, 1, 0.5]), ...[0.36, 0.6, 0.84].map((r) => pa(ring(r, 0.055, SK, 1.3, [6, 14]), -0.4, 0, 0.33, [0, 0, -0.65]))]), 0.035));
  drom.position.set(BX - 2.3, BUREN.y + BUREN.h + 1.3, BZ + 0.3);
  utanSkugga(drom);
  vy.rot.add(drom);
  vy.bitar.push({ g: drom, z: BZ });

  // ---------- Det som visar vad var och en ska göra ----------
  const lurring = LURPLATS.map(([x, z]) => new Tassplats(vy, 'skall', x, 0, z, 'klick', 0.95, 1.2)), dragring = DRAPLATS.map(([x, z]) => new Tassplats(vy, 'klibb', x, 0, z, 'hall', 0.95, 1.2)), vantar = [[VAGG.x - 0.6, VAGG.z + 1.4], SLUSSPLATS].map(([x, z]) => new Tassplats(vy, 'klibb', x, 0, z));
  const pilar = { [liten]: new Visare('skall'), [stor]: new Visare('klibb') } as Record<number, Visare>;
  for (const i of [liten, stor]) vy.rot.add(pilar[i].g);
  const lage = { sida: 0, upp: 0, sned: 0, laddar: 0, skaller: 0, nojd: 0, somnig: 0, hapen: 0, blink: 0 };
  let dromt = 0, puff = 0, sov = 0, bubbla = 0;

  /** Repet från golvet i buren, upp längs utsidan och till dukens kant. */
  const punkt = new V(), langs = [new V(), new V(), new V(), new V()];
  const upp = (v: number, fran: THREE.Vector3) => {
    const steg = duk.kant < RUND ? [RUND, blanda(RUND, duk.kant, 0.5), duk.kant] : [min(duk.kant, HEL - 0.3)];
    let p = fran;
    steg.forEach((s, i) => { const [r, y] = sidan(max(0.1, s - 0.04)); langs[i].set(BX + sin(v) * (r + 0.16), BUREN.y + y, BZ + cos(v) * (r + 0.16)); rep.lagg(p, langs[i], 0); p = langs[i]; });
  };
  return { rita(_b, t, dt) {
    if (!nara(vy, -44, -90)) return;
    const L = H[liten], B = H[stor], rl = q.rum(L), rs = q.rum(B), [glas, yttre, inre] = q.dorrar;
    // Skallet på väg genom rören: från luren, förbi dörren och till papegojan, eller från papegojan tillbaka till dörren.
    const fart = (n: number) => DORR[n] / T.ror, fram = (n: number) => (q.horde[n] < 1.2 ? q.horde[n] * fart(n) : -99);
    puls.value.set(fram(0), q.horde[1] < q.horde[2] ? fram(1) : q.horde[2] < 1.2 ? IN + (q.horde[2] - T.ror) * fart(1) : -99, fram(2));
    if (q.horde[2] < T.ror) puls.value.y = -99;
    const at = q.del === 0 ? 0 : 1, hem = ror3[at].langd - DORR[at], bak = q.sagt < T.ror * 1.15 ? ror3[at].langd - (q.sagt / T.ror) * hem : -99;
    svar.value.set(at ? -99 : bak, at ? bak : -99, -99);
    lurar.forEach((led, n) => {
      const h = q.horde[n], u = LURAR[n], nyfiken = q.luren === n && hypot(L.x - u.x, L.z - u.z) < 7 ? 0.05 * sin(t * 5) : 0, s = 1 + 0.24 * darr(h, 26, 7);
      led.rotation.set(0.17 + nyfiken + 0.16 * darr(h, 20, 5), nyfiken * 0.8, 0);
      led.scale.set(s, s, 2 - s);
    });
    // Dörrarna och glaset i dem.
    bladen.forEach((e, i) => {
      const x = e.x(mjuk(q.dorrar[e.nr].glipa));
      e.d.position.set(x, 0, e.z);
      rutan(fasta + i, [x - e.b / 2 + 0.1, 0.3, e.z], [x + e.b / 2 - 0.1, 3.15, e.z]);
    });
    horn.needsUpdate = true;
    q.dorrar.forEach((d, i) => lampor.setColorAt(i, c.set(KORALL).lerp(GRON, mjuk(d.glipa, 0.3, 0.8))));
    lampor.instanceColor!.needsUpdate = true;

    // ---------- Papegojan ----------
    const hort = min(...q.horde), vaken = 1 - mjuk(q.duk, 0.2, 0.9), narmast = [L, B].sort((a, b) => hypot(a.x - BX, a.z - BZ) - hypot(b.x - BX, b.z - BZ))[0], snart = q.ko.length && !q.sover ? q.ko[0] : 9;
    const blick = klam(atan2(narmast.x - BX, narmast.z - BZ) + 0.22, -1, 1), lyssnar = vaken * +(hort < 0.95 || q.tittar < 1.3) * +(snart > 0.4), at2 = q.del === 0 ? 1 : -1;
    lage.sida = mot(lage.sida, snart < 0.45 || q.sagt < 0.35 ? at2 * 0.75 : hort < 0.95 ? at2 * 0.5 : blick, 9, dt);
    lage.upp = mot(lage.upp, (narmast.z > BZ + 5 ? -0.05 : -0.3) + 0.5 * (q.drar >= 0 && !q.sover ? 1 : 0), 7, dt);
    lage.sned = mot(lage.sned, 0.46 * lyssnar * at2 + 0.12 * sin(t * 0.9), 9, dt);
    lage.hapen = mot(lage.hapen, vaken * +(hort < 0.35 || (q.drar >= 0 && !q.sover)), 14, dt);
    lage.laddar = mot(lage.laddar, +(snart < 0.42), 10, dt);
    lage.skaller = vaken * klam(1.25 - abs(q.sagt - 0.13) / 0.2);
    lage.nojd = mot(lage.nojd, vaken * +(q.sagt > 0.55 && q.sagt < 3 && snart > 0.6 && q.drar < 0), 6, dt);
    lage.somnig = mot(lage.somnig, mjuk(q.duk, 0.3, 1), 8, dt);
    lage.blink = +(q.sagt > 1.5 && q.sagt < 1.95 && q.drar < 0);
    fagel.rita(lage, t);
    vagor.g.visible = q.sagt < 0.75;
    if (vagor.g.visible) for (const i of [0, 1, 2]) { const f = klam((q.sagt - 0.05 - i * 0.09) / 0.45), s = f <= 0 || f >= 1 ? 0.0001 : (0.55 + 0.75 * f) * min(1, (1 - f) * 4); vagor.stall(i, [BX + at2 * (0.5 + f * 1.7), BUREN.y + 2.3 + f * 0.1, BZ + 0.75], [0, 0, at2 > 0 ? 0 : P], [s, s, s]); }
    vagor.klart();

    // ---------- Duken och repen ----------
    dromt = q.sover && hort < 0.5 ? 1 : 0;
    puff = mot(puff, dromt, dromt ? 20 : 6, dt);
    // Mössan på toppen får inte lägga sin skugga över papegojan.
    duk.g.traverse((e) => (e.castShadow = q.duk > 0.4));
    sov = mot(sov, +q.sover, 5, dt);
    duk.satt(mjuk(q.duk), q.duk > 0.9 ? sin(t * 1.7) * 0.5 + 0.5 : 0, puff * abs(sin(t * 16)), t);
    zz.g.visible = sov > 0.03;
    if (zz.g.visible) for (const i of [0, 1, 2]) { const f = (t * 0.42 + i / 3) % 1, s = sov * (0.5 + 0.7 * f) * min(1, f * 6, (1 - f) * 4) + 0.0001; zz.stall(i, [BX + 0.5 + f * 1.2 + sin(f * 7 + i) * 0.2, BUREN.y + BUREN.h + 0.3 + f * 2.1, BZ + 0.6], [0, 0, sin(f * 6 + i) * 0.25], [s, s, s]); }
    zz.klart();
    bubbla = raknar(bubbla, !!(q.sover && q.minns), dt, 0.3, 0.2);
    drom.visible = bubbla > 0.02;
    drom.scale.setScalar(max(0.001, vaxer(bubbla)) * (1 + 0.03 * sin(t * 5)));
    rep.borja();
    DUKEN.forEach((d, n) => {
      const spand = q.drar === n ? q.duk : 0, a = atan2(B.x - d.x, B.z - d.z), nu = mot(knoppar[n].userData.ut ?? 0, spand * 1.15, 14, dt), led = knoppar[n];
      led.userData.ut = nu;
      if (spand) led.userData.v = a;
      led.position.set(d.x + sin(led.userData.v ?? 0) * nu, 0.27 + 0.32 * min(1, nu), d.z + cos(led.userData.v ?? 0) * nu);
      const p = led.position, slak = 0.08 * (1 - min(1, nu * 2));
      if (n === 0) rep.lagg(p, hal, slak), rep.lagg(hal, E, 0);
      else if (n === 1) rep.lagg(p, E, slak);
      else rep.lagg(p, topp, 0.25 * (1 - min(1, nu))), rep.lagg(topp, trissa, 0.2 * (1 - min(1, nu)));
    });
    for (const v of SIDOR) rep.lagg(E, punkt.set(BX + sin(v) * UTE, BUREN.y + 0.04, BZ + cos(v) * UTE), 0), upp(v, punkt);
    upp(1.5, trissa);
    rep.klar();

    // ---------- Vad var och en ska göra ----------
    const inne = L.z < -44.5 || B.z < -44.5, langtifran = (h: typeof L, [x, z]: readonly [number, number]) => hypot(h.x - x, h.z - z);
    lurring.forEach((r, n) => r.rita(t, dt, inne && q.luren === n && !(n < 2 && (q.del === 0 ? glas : yttre).oppen && q.sover), langtifran(L, LURPLATS[n]) < 1.5));
    dragring.forEach((r, n) => r.rita(t, dt, inne && q.repet === n, langtifran(B, DRAPLATS[n]) < 1.1, q.drar === n));
    vantar[0].rita(t, dt, q.del === 0 && rl === 1 && rs === 0 && !glas.oppen, langtifran(B, [VAGG.x - 0.6, VAGG.z + 1.4]) < 1);
    vantar[1].rita(t, dt, q.del === 1 && rl === 3 && rs === 1 && !yttre.oppen, langtifran(B, SLUSSPLATS) < 1);
    for (const [i, r, van] of [[liten, rl, rs], [stor, rs, rl]] as const) {
      const [x, z, visa] = r === 2 ? [0, GLASDORR.z + 1.6, inre.oppen] : r === 0 ? [VAGG.x, VAGG.z + 1.7, q.del === 0 && glas.oppen && (i === liten || van > 0)] : [SLUSS.x, SLUSS.z0 + 1.7, q.del === 1 && r === 1 && yttre.oppen && (i === liten || van === 3)];
      pilar[i].g.position.set(x + (i === liten ? -0.5 : 0.5) * +(rl === rs), 0.08, z);
      pilar[i].rita(t, dt, !!visa, 0);
    }
  }, handelse(vy_, h) {
    const v = vy_.varld;
    if (h.typ === 'kontor:papegoja') v?.puff(BX + (q.del === 0 ? 1 : -1) * 0.6, BUREN.y + 2.4, BZ + 0.9, '#ff9d7e', 6, 1.8);
    if (h.typ === 'kontor:dukav') { v?.puff(BX, BUREN.y + 2.4, BZ + 1.2, '#e6c6ef', 9, 2.4); for (let i = 0; i < 3; i++) v?.kasta(BX + (slump(i, 3) - 0.5) * 1.4, BUREN.y + 2, BZ + 1.2, (slump(i, 4) - 0.5) * 3, 1.5 + slump(i, 5), 1.5, i ? '#ee4f4a' : '#3fae6a', 1); }
    if (h.typ === 'kontor:stangs') v?.puff(h.x, 0.4, h.z + 0.4, '#ffffff', 6, 1.8);
  } };
}
