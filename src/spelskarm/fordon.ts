import * as THREE from 'three';
import { boll, cyl, farga, ihop, lada, pa, ring, ror, sak } from './former';

const P = Math.PI, ROD = '#d8352a', MORK = '#3a3540', GUL = '#ffc21f', KRAM = '#fffaf0';
/** Bakhjulens radie. */
const BAK = 1.42;
type G = THREE.BufferGeometry;

/** En tjock båge runt x-axeln, från vinkeln a0 till a1 räknat från +z och uppåt. Bredden går åt +x. Utan vinklar är den en stänkskärm. */
export function bage(inre: number, yttre: number, b: number, a0 = P * 0.13, a1 = P * 0.98) {
  const s = new THREE.Shape();
  s.absarc(0, 0, yttre, a0, a1, false);
  s.absarc(0, 0, inre, a1, a0, true);
  return new THREE.ExtrudeGeometry(s, { depth: b, bevelEnabled: false, curveSegments: 18 }).rotateY(-P / 2).translate(b, 0, 0);
}

/** Ett hjul med mönster i däcket och gult nav. Rullar runt x-axeln. */
export function hjulform(r: number, b: number, n: number) {
  const g: G[] = [pa(cyl(r * 0.92, r * 0.92, b, '#2b2630', 28), 0, 0, 0, [0, 0, P / 2]), pa(ring(r * 0.78, r * 0.1, '#37313d', P * 2, [6, 28]), b * 0.42, 0, 0, [0, P / 2, 0]), pa(ring(r * 0.78, r * 0.1, '#37313d', P * 2, [6, 28]), -b * 0.42, 0, 0, [0, P / 2, 0])];
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const a = ((i + (s > 0 ? 0.5 : 0)) / n) * 2 * P;
    g.push(pa(farga(new THREE.BoxGeometry(b * 0.52, r * 0.16, r * 0.17), '#1f1b24'), s * b * 0.25, Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93, [a, 0, 0]));
  }
  for (const s of [-1, 1]) g.push(pa(cyl(r * 0.6, r * 0.6, 0.06, GUL, 26), s * b * 0.5, 0, 0, [0, 0, P / 2]), pa(cyl(r * 0.5, r * 0.5, 0.07, '#e5a40f', 26), s * b * 0.5, 0, 0, [0, 0, P / 2]), pa(boll(r * 0.17, KRAM, 9), s * (b * 0.5 + 0.03), 0, 0, [0, 0, 0], [0.6, 1, 1]), ...[0, 1, 2, 3, 4].map((i) => pa(cyl(r * 0.05, r * 0.05, 0.05, MORK, 6), s * (b * 0.5 + 0.05), Math.cos(i * 1.257) * r * 0.32, Math.sin(i * 1.257) * r * 0.32, [0, 0, P / 2])));
  return ihop(g);
}
/** Ett öga är en lykta: höljet, linsen, pupillen och locket, en halv kupa som fälls upp bakom lyktan. */
export const lyktform = (farg: string) => ihop([pa(cyl(0.5, 0.42, 0.5, farg, 24), 0, 0, -0.26, [P / 2, 0, 0]), pa(ring(0.49, 0.075, '#e9e2d2'), 0, 0, 0.08)]);
export const linsform = () => new THREE.SphereGeometry(0.46, 24, 16).scale(1, 1, 0.42);
export const pupillform = () => ihop([pa(boll(0.2, '#7a4a1c', 16), 0, 0, 0, [0, 0, 0], [1, 1.15, 0.3]), pa(boll(0.135, '#17151a', 14), 0, 0, 0.035, [0, 0, 0], [1, 1.15, 0.3]), pa(boll(0.055, '#ffffff', 8), 0.07, 0.08, 0.075)]);
export const lockform = (farg: string) => farga(new THREE.SphereGeometry(0.515, 26, 14, 0, P * 2, 0, P / 2), farg);
/** Ett snällt leende, b är halva bredden. */
export const munform = (b = 0.62) => ror([[-b, 0.16, 0], [-b * 0.55, -0.04, 0.04], [0, -0.11, 0.05], [b * 0.55, -0.04, 0.04], [b, 0.16, 0]], 0.055, KRAM, 16);

/** Traktorns plåt: nosen, bakkroppen, sätet och ratten. */
export const traktorplat = () => ihop([
  pa(lada(1.7, 1.15, 3.1, ROD, 0.42), 0, 2.3, 1.3), pa(lada(1.5, 0.34, 2.9, '#e8493c', 0.3), 0, 2.86, 1.25), pa(lada(1.76, 0.12, 3, KRAM, 0.05), 0, 2.12, 1.3),
  pa(lada(1.5, 0.95, 2.7, ROD, 0.25), 0, 1.95, -1.25), pa(lada(1.05, 0.55, 3.6, MORK, 0.1), 0, 1.35, 0.7),
  ...[-1, 1].flatMap((s) => [
    // Stänkskärmarna är bågar över bakhjulen, så att hjulen syns från sidan.
    pa(farga(bage(BAK + 0.1, BAK + 0.26, 0.95), ROD), s * 1.42 - 0.475, BAK, -1.25),
    pa(lada(0.7, 0.12, 0.9, MORK, 0.05), s * 1.05, 1.35, 0.75),
    pa(cyl(0.13, 0.13, 1.25, MORK, 10), s * 0.75, 1.05, 2.35, [0, 0, P / 2]),
  ]),
  // Galler, kofångare, säte och ratt.
  pa(lada(1.24, 0.74, 0.14, MORK, 0.12), 0, 2.02, 2.86), ...[-2, -1, 0, 1, 2].map((i) => pa(lada(0.09, 0.62, 0.12, '#e9e2d2', 0.03), i * 0.22, 2.04, 2.92)),
  pa(lada(1.9, 0.26, 0.3, GUL, 0.1), 0, 1.36, 2.95),
  pa(lada(1.3, 0.5, 1.6, '#5b3a22', 0.12), 0, 2.6, -1.6), pa(lada(1.3, 0.85, 0.22, '#5b3a22', 0.12), 0, 3.1, -2.46, [-0.15, 0, 0]),
  ror([[0, 2.7, 0], [0, 3.1, -0.12], [0, 3.36, -0.26]], 0.06, MORK, 6), pa(ring(0.38, 0.065, MORK), 0, 3.4, -0.28, [-0.95, 0, 0]),
  pa(cyl(0.1, 0.1, 1.15, MORK, 12), 0.52, 3.45, 0.95), pa(cyl(0.16, 0.16, 0.55, '#58505f', 12), 0.52, 3.35, 0.95),
]);

/**
 * Traktorn: en snäll jätte med strålkastare som ögon. Nosen pekar åt +z och marken är y = 0.
 * Ögonlocken, strålkastarna, hjulen, avgasröret och munnen är egna delar, så att den kan vakna, titta och köra.
 */
export function byggTraktor() {
  const g = new THREE.Group(), kropp = new THREE.Group();
  g.add(kropp);
  // Nosen och bakkroppen gungar på hjulen.
  kropp.add(sak(traktorplat(), 0.045));
  const lock = sak(pa(cyl(0.16, 0.16, 0.05, '#58505f', 12), 0, 0, 0.14), 0.025);
  lock.position.set(0.52, 4.05, 0.81);
  kropp.add(lock);
  const bak = [-1, 1].map((s) => { const h = sak(hjulform(BAK, 0.86, 13), 0.04); h.position.set(s * 1.42, BAK, -1.25); g.add(h); return h; });
  const fram = [-1, 1].map((s) => { const styr = new THREE.Group(), h = sak(hjulform(0.92, 0.58, 11), 0.04); styr.position.set(s * 1.3, 0.92, 2.2); styr.add(h); g.add(styr); return { styr, h }; });
  // Ögonen: stora lyktor som tänds när locken öppnas.
  const glas = new THREE.MeshBasicMaterial({ color: '#6b6470' }), pupill = new THREE.Group(), lockar: THREE.Group[] = [], ljusk: THREE.Mesh[] = [];
  const skenet = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { styrka: { value: 0 }, dag: { value: 0 } },
    vertexShader: 'varying vec2 vU;varying float vM;void main(){vU=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vM=abs(dot(normalize(normalMatrix*normal),normalize(mv.xyz)));gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform float styrka,dag;varying vec2 vU;varying float vM;void main(){gl_FragColor=vec4(1.,.9,.62,styrka*mix(.34,.05,dag)*pow(vU.y,1.6)*smoothstep(.02,.5,vM));}',
  });
  for (const s of [-1, 1]) {
    const oga = new THREE.Group();
    oga.position.set(s * 0.62, 2.95, 2.62);
    oga.rotation.y = s * 0.12;
    oga.add(sak(lyktform(ROD), 0.035));
    const lins = new THREE.Mesh(linsform(), glas);
    lins.position.z = 0.06;
    oga.add(lins);
    const p = new THREE.Mesh(pupillform(), new THREE.MeshBasicMaterial({ vertexColors: true }));
    p.position.z = 0.235;
    oga.add(p);
    ljusk.push(p);
    const l = new THREE.Group();
    l.add(sak(lockform('#e8493c'), 0.03));
    oga.add(l);
    lockar.push(l);
    const kon = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 2.6, 11, 28, 1, true).translate(0, -5.5, 0).rotateX(-P / 2), skenet);
    kon.position.z = 0.2;
    kon.rotation.x = 0.13;
    oga.add(kon);
    kropp.add(oga);
  }
  const mun = sak(munform(), 0.03);
  mun.position.set(0, 1.55, 3.0);
  kropp.add(mun, pupill);
  const morkt = new THREE.Color('#8a7f78'), ljust = new THREE.Color('#fff3b8');
  return {
    g, kropp, mun, avgas: new THREE.Vector3(0.52, 4.2, 0.95),
    /** 0 = sover, 1 = vidöppna ögon, var för sig. Lamporna tänds när locken går upp. */
    ogon(hoger: number, vanster = hoger, sida = 0, upp = 0) {
      const oppna = Math.max(hoger, vanster);
      lockar.forEach((l, i) => (l.rotation.x = P / 2 - (i ? vanster : hoger) * 2.6));
      glas.color.lerpColors(morkt, ljust, Math.min(1, oppna * 1.4));
      skenet.uniforms.styrka.value = Math.max(0, Math.min(hoger, vanster) - 0.25) / 0.75;
      ljusk.forEach((p) => p.position.set(sida * 0.16, upp * 0.14, 0.235));
    },
    /** I solljus syns strålarna nästan inte: 0 = i mörkret, 1 = mitt på dagen. */
    dagsljus(v: number) {
      skenet.uniforms.dag.value = v;
    },
    /** Rullar hjulen så långt den har kört och svänger framhjulen. */
    rulla(langd: number, svang: number) {
      bak.forEach((h) => (h.rotation.x = langd / BAK));
      fram.forEach(({ styr, h }) => ((h.rotation.x = langd / 0.92), (styr.rotation.y = svang)));
    },
    /** Locket på avgasröret klapprar i takt med motorn. */
    pys(v: number) {
      lock.rotation.x = -v;
    },
  };
}

/** Grävmaskinen och hjullastaren som skymtar längre bort: bara formen, i ett stycke. */
export const byggGravare = () => ihop([
  ...[-1, 1].map((s) => pa(lada(0.9, 0.95, 4.2, '#2f2b33', 0.4), s * 1.1, 0.5, 0)), pa(cyl(0.8, 0.8, 0.4, MORK), 0, 1.15, 0), pa(lada(2.4, 1.3, 3.3, GUL, 0.3), 0, 1.95, -0.5), pa(lada(1.2, 1.7, 1.5, '#bfe6f2', 0.2), -0.6, 3.3, 0.3), pa(lada(1.35, 0.2, 1.7, GUL, 0.08), -0.6, 4.2, 0.3),
  pa(lada(0.5, 0.55, 4.2, GUL, 0.15), 0.6, 3.7, 2.5, [-0.65, 0, 0]), pa(lada(0.42, 0.45, 3.2, GUL, 0.15), 0.6, 3.7, 4.9, [0.95, 0, 0]), pa(farga(new THREE.CylinderGeometry(0.7, 0.7, 1.2, 18, 1, false, 0.3, P * 1.05), '#e0a010'), 0.6, 2.1, 5.7, [0, 0, P / 2]),
]);
