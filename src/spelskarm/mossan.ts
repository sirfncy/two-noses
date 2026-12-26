import * as THREE from 'three';
import { boll, hud, ihop, malatMaterial, sak, slump } from './former';
import type { G, P3 } from './skogsform';

/** Husses mössa: stickad i blå och vita ränder, med uppvikt kant och en tofs av garn. Den ligger kvar på mossan där den ramlade av. */
const P = Math.PI, BLA = '#2a6cc4', VIT = '#fffaf0', MORK = '#1f4c86', MASKOR = 46;

/** Stickningen: rader av små v, med en skugga mellan maskorna. maska är varvet runt och höjden, räknat i maskor. */
const stickat = malatMaterial('stickat', `
vec2 f=fract(vM);float v=abs(f.x-.5),y=fract(vM.y+v*.95),mask=smoothstep(0.,.2,y)*smoothstep(1.,.74,y)*smoothstep(.5,.4,v)*smoothstep(0.,.09,v);
// Är maskorna mindre än bildpunkterna syns bara deras medelfärg. Annars flimrar mössan när kameran rör sig.
vec2 w=fwidth(vM);
diffuseColor.rgb*=mix(1.,mix(.62+.5*mask,.85,smoothstep(.22,.6,max(w.x,w.y))),ar);`, { huvud: 'varying vec2 vM;varying float ar;\n', horn: ['attribute vec3 maska;varying vec2 vM;varying float ar;\n', 'vM=maska.xy;ar=maska.z;'] });

/** Ett rör av maskor längs en väg. farg ger färgen på höjden t. */
function stickning(vag: P3[], r: (t: number, a: number) => number, farg: (t: number) => string, rader: number, n = 26): G {
  const k = new THREE.CatmullRomCurve3(vag.map((p) => new THREE.Vector3(...p))), V = 48, ram = k.computeFrenetFrames(n), sida = new THREE.Vector3(1, 0, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Color();
  const g = hud(Array.from({ length: V + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i): P3 => {
    const t = i / n, v = (j / V) * 2 * P, f = ram.tangents[i], p = k.getPointAt(t), rr = r(t, v);
    a.copy(sida).addScaledVector(f, -sida.dot(f)).normalize();
    b.crossVectors(f, a);
    return [p.x + (a.x * Math.cos(v) + b.x * Math.sin(v)) * rr, p.y + (a.y * Math.cos(v) + b.y * Math.sin(v)) * rr, p.z + (a.z * Math.cos(v) + b.z * Math.sin(v)) * rr];
  })), false, false);
  const N = (V + 1) * (n + 1), f = new Float32Array(N * 3), m = new Float32Array(N * 3);
  for (let j = 0; j <= V; j++) for (let i = 0; i <= n; i++) { const q = (j * (n + 1) + i) * 3; c.set(farg(i / n)).toArray(f, q); m.set([(j / V) * MASKOR, (i / n) * rader, 1], q); }
  g.setAttribute('color', new THREE.BufferAttribute(f, 3)).setAttribute('maska', new THREE.BufferAttribute(m, 3));
  return g.toNonIndexed() as G;
}
/** Garnet som inte är stickat får samma hörnvärden, men utan maskor. */
const utanMaskor = (g: G): G => { const q = (g.index ? g.toNonIndexed() : g) as G; q.deleteAttribute('uv'); return q.setAttribute('maska', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 3), 3)) as G; };

export function mossan(): THREE.Object3D {
  const rand = (t: number) => (Math.floor(t * 9.2 + 0.3) % 2 ? VIT : BLA);
  // Kullen lutar och toppen har fallit över åt sidan.
  const kulle = stickning([[0, 0.12, 0], [0, 0.55, 0], [0.05, 0.98, 0.02], [0.26, 1.3, 0.05], [0.56, 1.36, 0.1], [0.8, 1.2, 0.16]], (t) => 0.88 * Math.min(1, 0.93 + t * 0.4) * (1 - Math.max(0, t - 0.34) ** 1.35 * 1.62), rand, 26);
  // Den uppvikta kanten är ribbad, och bågnar lite ojämnt mot marken.
  const vikning = stickning([[0, 0.02, 0], [0, 0.16, 0], [0, 0.32, 0], [0, 0.47, 0]], (t, a) => (0.94 + 0.07 * Math.sin(t * P) ** 0.5) * (1 + 0.022 * Math.cos(a * 24)) + 0.02 * Math.sin(a * 3), () => MORK, 8, 9);
  // Tofsen: en boll av garnändar åt alla håll.
  const tofs = Array.from({ length: 150 }, (_, i) => { const y = 1 - ((i + 0.5) / 150) * 2, r = Math.sqrt(1 - y * y), a = i * 2.4, l = 0.26 + slump(i, 1) * 0.07; return boll(0.036, i % 5 ? VIT : '#6f9bd6', 5).scale(1, 3.4, 1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))).translate(0.98 + Math.cos(a) * r * l, 0.98 + y * l, 0.2 + Math.sin(a) * r * l); });
  return sak(ihop([kulle, vikning, ...[...tofs, boll(0.27, '#dfe8f4', 12).translate(0.98, 0.98, 0.2), boll(0.9, '#16304f', 18).scale(1, 0.1, 1).translate(0, 0.06, 0)].map(utanMaskor)]), 0.035, stickat);
}
