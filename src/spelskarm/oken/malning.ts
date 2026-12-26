import * as THREE from 'three';
import { brada, cyl, farga, ihop, kantad, pa } from '../former';
import type { Samling } from '../kontor/samling';
import { snitt } from '../kontor/snitt';
import { F } from './farg';
import { P, type G } from './form';
import { flytta } from './stilla';

/**
 * Målningarna på pyramidens väggar: platta figurer, som huggna i relief. När de sover har de stenens färg. När solen når dem får de färg, lyser och börjar röra sig som pappersdockor.
 * Alla tittar åt höger. `vand` på en grupp vänder dem åt andra hållet.
 */
type P2 = readonly [number, number];
const TJOCK = 0.09;
/** En sluten rund form genom punkterna, lika tjock åt båda håll. */
export function plan(punkter: readonly P2[], f: string, t = TJOCK, tat = 3): G {
  const s = new THREE.Shape(), v = punkter.map(([x, y]) => new THREE.Vector2(x, y));
  s.moveTo(v[0].x, v[0].y);
  s.splineThru([...v.slice(1), v[0]]);
  return farga(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, curveSegments: tat }).translate(0, 0, -t / 2), f);
}
/** Färgerna som figurerna får när de vaknar. Sten är färgen de sover i. */
const SOV = { a: '#c2946a', b: '#a67850', c: '#d8ad80', d: '#b5875c' };
export const farger = { bla: { a: '#4f83e6', b: '#2c57bd', c: F.guld, d: '#8fb8f5' }, gul: { a: '#f2a52c', b: '#c96f1c', c: F.turkos, d: '#ffd477' }, turkos: { a: '#27b3a9', b: '#17837f', c: F.guld, d: '#7fe0d2' }, korall: { a: '#ee6547', b: '#b8402f', c: F.guld, d: '#ffb199' } } as const;
type Ton = { a: string; b: string; c: string; d: string };
/** En figur i två upplagor: den som sover och den som är vaken. `led` är det som rör sig, i samma ordning i båda. */
export interface Figur { g: THREE.Group; vaken: THREE.Group; sover: THREE.Group; led: THREE.Group[][]; ror(t: number, fart: number): void }
type Bit = { g: G[]; vid: readonly [number, number, number?]; under?: number };
function figuren(s: Samling, bitar: (f: Ton) => Bit[], ton: Ton, ror_: (l: (n: number) => { rotation: { z: number }; position: { y: number; x: number } }, t: number, fart: number) => void): Figur {
  const g = new THREE.Group(), led: THREE.Group[][] = [], hel = [SOV, ton].map((f) => {
    const q = new THREE.Group(), l = bitar(f).map(({ g: form, vid: [x, y, z = 0] }) => { const k = new THREE.Group(); k.add(s.sak(form.map((d) => kantad(d)))); k.position.set(x, y, z); q.add(k); return k; });
    led.push(l);
    g.add(q);
    return q;
  });
  hel[1].visible = false;
  const bas = led[1].map((k) => k.position.clone());
  return {
    g, sover: hel[0], vaken: hel[1], led,
    ror(t, fart) {
      led[1].forEach((k, i) => { k.position.copy(bas[i]); k.rotation.z = 0; });
      ror_((n) => led[1][n], t, fart);
    },
  };
}
const oga = (x: number, y: number, r = 0.05): G => pa(cyl(r, r, TJOCK + 0.08, '#2a1d33', 10), x, y, 0, [P / 2, 0, 0]);
const ben = (l: number, b: number, f: string): G => plan([[-b, 0.06], [b, 0.06], [b * 0.8, -l * 0.6], [b * 0.75, -l * 0.86], [b * 2.1, -l * 0.9], [b * 2.2, -l], [-b * 0.8, -l], [-b * 0.75, -l * 0.5]], f, TJOCK * 0.8);

/** En hund som går. Den lilla har hängande öron och korta ben, den stora vikta öron och långa. */
export function malhund(s: Samling, stor: boolean, ton: Ton = stor ? farger.gul : farger.bla): Figur {
  const u = stor ? 0.86 : 0.6;
  return figuren(s, (f) => [
    { vid: [0, 0], g: [
      plan(stor ? [[-0.86, 0.9], [-0.84, 1.16], [-0.6, 1.28], [-0.1, 1.22], [0.28, 1.28], [0.46, 1.52], [0.54, 1.84], [0.74, 1.98], [0.94, 1.9], [1.06, 1.76], [1.3, 1.68], [1.32, 1.54], [1.16, 1.5], [0.94, 1.48], [0.82, 1.3], [0.76, 1.02], [0.58, 0.82], [0.2, 0.76], [-0.24, 0.84], [-0.6, 0.78]]
        : [[-0.72, 0.62], [-0.74, 0.86], [-0.54, 1.0], [-0.1, 0.96], [0.22, 1.0], [0.38, 1.18], [0.44, 1.46], [0.64, 1.62], [0.86, 1.56], [0.98, 1.42], [1.18, 1.33], [1.2, 1.2], [1.06, 1.15], [0.86, 1.13], [0.74, 1.0], [0.7, 0.8], [0.54, 0.6], [0.2, 0.54], [-0.2, 0.56], [-0.5, 0.5]], f.a),
      oga(stor ? 0.86 : 0.78, stor ? 1.77 : 1.44), pa(cyl(0.075, 0.075, TJOCK + 0.07, '#2a1d33', 10), stor ? 1.3 : 1.18, stor ? 1.63 : 1.28, 0, [P / 2, 0, 0]),
      pa(farga(brada(0.13, stor ? 0.52 : 0.46, TJOCK + 0.09, '#fff'), f.c), stor ? 0.64 : 0.57, stor ? 1.42 : 1.12, 0, [0, 0, 0.62]),
    ] },
    { vid: stor ? [0.6, 1.9, 0.05] : [0.56, 1.55, 0.06], g: [stor ? plan([[-0.1, -0.02], [-0.04, 0.22], [0.1, 0.36], [0.22, 0.3], [0.3, 0.1], [0.24, 0.06], [0.12, 0.14], [0.12, -0.04]], f.b) : plan([[-0.08, 0.04], [0.08, 0.08], [0.17, -0.1], [0.13, -0.4], [0, -0.46], [-0.1, -0.24]], f.b)] },
    { vid: [stor ? 0.52 : 0.48, stor ? 0.92 : 0.66, 0.04], g: [ben(u, 0.1, f.a)] }, { vid: [stor ? 0.34 : 0.3, stor ? 0.92 : 0.66, -0.05], g: [ben(u, 0.1, f.b)] },
    { vid: [stor ? -0.6 : -0.5, stor ? 0.96 : 0.7, 0.04], g: [ben(u + 0.04, 0.12, f.a)] }, { vid: [stor ? -0.76 : -0.64, stor ? 0.96 : 0.7, -0.05], g: [ben(u + 0.04, 0.12, f.b)] },
    { vid: [stor ? -0.8 : -0.7, stor ? 1.14 : 0.86, 0], g: [plan([[0.06, -0.06], [-0.14, 0.02], [-0.34, 0.26], [-0.34, 0.56], [-0.2, 0.62], [-0.16, 0.36], [0, 0.14], [0.1, 0.08]], f.b)] },
  ], ton, (l, t, fart) => {
    const a = t * fart, w = Math.sin(a) * 0.5, gupp = Math.abs(Math.sin(a)) * 0.05;
    for (let i = 0; i < 7; i++) l(i).position.y += gupp;
    l(1).rotation.z = Math.sin(a * 2 - 0.8) * 0.16;
    l(2).rotation.z = w; l(3).rotation.z = -w; l(4).rotation.z = -w * 0.9; l(5).rotation.z = w * 0.9;
    l(6).rotation.z = Math.sin(a * 2.2) * 0.4;
  });
}
/** En båt med randigt segel. */
export const malbat = (s: Samling): Figur => figuren(s, (f) => [
  { vid: [0, 0], g: [
    plan([[-1.5, 0.74], [-1.36, 0.3], [-0.7, 0.02], [0.7, 0.02], [1.36, 0.3], [1.56, 0.86], [1.34, 0.6], [0.8, 0.36], [-0.8, 0.36], [-1.24, 0.5]], f.b), pa(farga(brada(0.09, 1.9, TJOCK, '#fff'), f.c), 0.05, 1.2, -0.02),
    ...[0, 1, 2, 3].map((i) => pa(farga(brada(1.3 - i * 0.16, 0.3, TJOCK * 0.8, '#fff'), i % 2 ? f.d : f.a), 0.12 + i * 0.03, 0.72 + i * 0.34, 0.03)),
  ] },
  { vid: [0.05, 2.12, 0.03], g: [plan([[0, 0.06], [0.24, 0.16], [0.5, 0.02], [0.26, -0.08], [0, -0.1]], f.c)] },
], farger.korall, (l, t) => {
  const a = Math.sin(t * 1.6);
  for (const n of [0, 1]) { l(n).position.y += a * 0.07; l(n).rotation.z = a * 0.05; }
  l(1).rotation.z += Math.sin(t * 6) * 0.2;
});
/** En fisk som viftar med stjärten. */
export const malfisk = (s: Samling, ton: Ton): Figur => figuren(s, (f) => [
  { vid: [0, 0], g: [plan([[-0.4, 0], [-0.12, 0.2], [0.2, 0.19], [0.44, 0], [0.2, -0.18], [-0.12, -0.18]], f.a), oga(0.24, 0.05, 0.04), pa(farga(brada(0.07, 0.3, TJOCK + 0.05, '#fff'), f.c), 0.02, 0, 0)] },
  { vid: [-0.36, 0], g: [plan([[0.06, 0], [-0.24, 0.24], [-0.16, 0], [-0.24, -0.24]], f.b)] },
], ton, (l, t, fart) => { const a = Math.sin(t * fart * 1.7); l(0).position.y += a * 0.05; l(1).position.y += a * 0.05; l(1).rotation.z = Math.sin(t * fart * 2.6) * 0.5; });
/** En fågel med två vingar. */
export const malfagel = (s: Samling, ton: Ton): Figur => figuren(s, (f) => [
  { vid: [0, 0], g: [plan([[-0.5, 0.1], [-0.2, 0.12], [0.1, 0.1], [0.3, 0.2], [0.44, 0.16], [0.7, 0.1], [0.44, 0.04], [0.3, -0.04], [0.04, -0.14], [-0.24, -0.04]], f.a), oga(0.38, 0.12, 0.032)] },
  { vid: [-0.02, 0.06, 0.06], g: [plan([[0.16, 0], [0.12, 0.34], [-0.1, 0.66], [-0.22, 0.6], [-0.2, 0.3], [-0.16, 0]], f.b)] },
], ton, (l, t, fart) => { const a = t * fart * 1.3; l(0).position.y += Math.sin(a) * 0.08; l(1).position.y += Math.sin(a) * 0.08; l(1).rotation.z = -0.3 + Math.sin(a + 1.2) * 0.75; });
/** En palm som vajar. */
export const malpalm = (s: Samling): Figur => figuren(s, (f) => [
  { vid: [0, 0], g: [plan([[-0.13, 0], [0.13, 0], [0.09, 0.9], [0.14, 1.9], [-0.04, 1.9], [-0.07, 0.9]], f.c)] },
  { vid: [0.05, 1.9], g: Array.from({ length: 7 }, (_, i) => { const a = -0.35 + (i / 6) * (P + 0.7); return pa(plan([[0, 0.05], [0.4, 0.17], [0.84, 0.02], [0.4, -0.08], [0, -0.05]], i % 2 ? f.a : f.b, TJOCK * 0.7), 0, 0, i % 2 ? 0.03 : -0.01, [0, 0, a]); }) },
], farger.turkos, (l, t) => { l(1).rotation.z = Math.sin(t * 1.9) * 0.12; });
/** En skalbagge som rullar en liten sol. */
export const malbagge = (s: Samling): Figur => figuren(s, (f) => [
  { vid: [0, 0], g: [plan([[-0.5, 0.2], [-0.4, 0.46], [-0.1, 0.56], [0.2, 0.46], [0.34, 0.24], [0.2, 0.08], [-0.3, 0.06]], f.a), pa(farga(brada(0.05, 0.42, TJOCK + 0.05, '#fff'), f.c), -0.06, 0.32, 0), ...[-0.3, -0.05, 0.18].map((x) => pa(farga(brada(0.06, 0.24, TJOCK, '#fff'), f.b), x, 0.05, 0, [0, 0, x]))] },
  { vid: [0.76, 0.42], g: [pa(cyl(0.42, 0.42, TJOCK, f.c, 26), 0, 0, 0, [P / 2, 0, 0]), pa(cyl(0.26, 0.26, TJOCK + 0.05, f.d, 22), 0, 0, 0, [P / 2, 0, 0]), pa(farga(brada(0.07, 0.8, TJOCK + 0.07, '#fff'), f.d), 0, 0, 0)] },
], { ...farger.bla, c: F.guld, d: F.guldljus }, (l, t, fart) => { l(1).rotation.z = -t * fart * 0.7; l(0).rotation.z = Math.sin(t * fart * 2) * 0.05; });
/** En kamel med gungande hals. */
export const malkamel = (s: Samling): Figur => figuren(s, (f) => [
  { vid: [0, 0], g: [plan([[-0.9, 1.0], [-0.8, 1.3], [-0.44, 1.34], [-0.16, 1.72], [0.12, 1.36], [0.5, 1.3], [0.7, 1.08], [0.56, 0.86], [0, 0.82], [-0.6, 0.84]], f.a), pa(farga(brada(0.5, 0.12, TJOCK + 0.06, '#fff'), f.c), -0.16, 1.3, 0)] },
  { vid: [0.56, 1.1], g: [plan([[-0.1, -0.12], [0.18, -0.06], [0.42, 0.3], [0.5, 0.66], [0.86, 0.7], [0.92, 0.84], [0.6, 0.98], [0.38, 0.92], [0.28, 0.5], [0.02, 0.18]], f.a), oga(0.56, 0.84, 0.04)] },
  ...[[0.46, 0.04], [0.3, -0.05], [-0.56, 0.04], [-0.72, -0.05]].map(([x, z], i): Bit => ({ vid: [x, 0.96, z], g: [ben(0.96, 0.085, i % 2 ? f.b : f.a)] })),
], farger.korall, (l, t, fart) => { const a = t * fart, w = Math.sin(a) * 0.36; l(1).rotation.z = Math.sin(a * 2) * 0.09; [w, -w, -w, w].forEach((q, i) => (l(2 + i).rotation.z = q)); });

/**
 * Samma figurer som står still och är huggna i en vägg ute i solen, i en enda form. `tid` är var i steget de har stannat.
 * Färgen har bleknat: den är till största delen stenens, så att de aldrig ser ut som något att trycka på.
 */
export function relief(figur: (s: Samling) => Figur, tid = 0.8, kvar = 0.42): G {
  const former = new Map<THREE.Object3D, G>(), hog = { sak(g: G | G[]) { const o = new THREE.Object3D(); former.set(o, Array.isArray(g) ? ihop(g) : g); return o; } } as unknown as Samling, f = figur(hog), ut: G[] = [], c = new THREE.Color(), sten = new THREE.Color('#e3b88a');
  f.ror(tid, 1);
  for (const led of f.led[1]) for (const o of led.children) { const g = former.get(o); if (g) ut.push(flytta(g, led.position.x, led.position.y, led.position.z, [0, 0, led.rotation.z])); }
  const g = ihop(ut), farg_ = g.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < farg_.count; i++) { c.fromBufferAttribute(farg_, i); c.lerp(sten, 1 - kvar), farg_.setXYZ(i, c.r, c.g, c.b); }
  return kantad(g, 0.55);
}

/** Materialet till målningarna. Det som har fått färg lyser av sig självt, även i mörkret. */
export function malfarg() {
  const q = snitt('float okma=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),okmi=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));vec3 glod=diffuseColor.rgb*smoothstep(.5,.62,okma-okmi)*.8;', 'okenmalning'), m = q.material, fore = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { fore.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glod;'); };
  return q;
}
