import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Klot } from '../karaktarer/typ';
import { boll, farga, ihop, kantad, malat, pa, piller, ror, sak } from './former';
import { klotfalt, mala, nat, ruta, type Falt, type P3 } from './mjuk';

/** Djuren i trädgården: humlan och grodan. Mjuka kroppar som hundarnas, och egna delar för det som rör sig. */
const speglad = (lista: Klot[]): Falt => { const q = klotfalt(lista); return (x, y, z) => q(Math.abs(x), y, z); };
const kropp = (lista: Klot[], farg: (x: number, y: number, z: number) => string, steg: number) => mala(nat(speglad(lista), ruta(lista, true), steg), farg);
const mesh = (g: THREE.BufferGeometry, kant: number) => sak(g, kant);

/** Ett öga med stor pupill och två glansprickar. Tittar åt +z. */
const oga = (x: number, y: number, z: number, r: number, iris: string, sida: number, vit = '#fffdf4') => [
  pa(boll(r, vit, 16), x, y, z, [0, 0, 0], [1, 1.1, 0.7]),
  pa(boll(r * 0.72, iris, 14), x + sida * r * 0.08, y, z + r * 0.34, [0, 0, 0], [1, 1.1, 0.6]),
  pa(boll(r * 0.5, '#17151a', 12), x + sida * r * 0.08, y, z + r * 0.52, [0, 0, 0], [1, 1.1, 0.55]),
  pa(boll(r * 0.19, '#ffffff', 8), x + r * 0.22, y + r * 0.3, z + r * 0.76),
];

/** Vingen: ett tunt, genomskinligt blad med ådror och mörk kant. Fästet är i origo och bladet pekar åt +x. */
function vinge(langd: number, bredd: number) {
  const p = Array.from({ length: 33 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2, x = (1 - Math.cos(a)) / 2;
    return new THREE.Vector2(x * langd, Math.sin(a) * bredd * 0.5 * (0.35 + 0.75 * x));
  });
  const yta = new THREE.ShapeGeometry(new THREE.Shape(p)).rotateX(-Math.PI / 2);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(yta, new THREE.MeshBasicMaterial({ color: '#e9f8ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })));
  const kant: P3[] = p.map((q) => [q.x, 0, -q.y]);
  g.add(new THREE.Mesh(ihop([ror(kant, 0.022, '#4a5a6b', 40), ...[-0.24, 0.02, 0.28].map((v) => ror([[0.05, 0, 0], [langd * 0.45, 0, v * bredd * 0.5], [langd * 0.86, 0, v * bredd]], 0.012, '#8fb2c4', 6))]), malat));
  return g;
}

/** Humlan: rund och luden, med sadel för två. Blå sida för den som styr i sidled, bärnsten för den i höjdled. Flyger åt -z. */
export function byggHumla() {
  const g = new THREE.Group(), inre = new THREE.Group();
  const lista: Klot[] = [
    [[0, 0, 0.42], [0, 0.06, -0.42], 0.98, 0.9, 0.3], [[0, -0.06, 0.95], [0, -0.1, 1.12], 0.62, 0.42, 0.4],
    [[0, 0.2, -1.46], [0, 0.2, -1.46], 0.68, 0.68, 0.12], [[0.2, 0.02, -1.8], [0.2, 0.02, -1.8], 0.3, 0.3, 0.16],
  ];
  const farg = (x: number, y: number, z: number) => {
    // Ludna, lite ojämna ränder.
    const w = z + (brus(x * 7, y * 7, z * 7) - 0.5) * 0.2 + (brus(x * 19, y * 19, z * 19) - 0.5) * 0.12;
    if (w > 1.02) return '#fff3dc';
    if (w > 0.72) return '#33262c';
    if (w > 0.34) return '#ffc62e';
    if (w > -0.02) return '#33262c';
    if (w > -0.52) return '#ffc62e';
    if (w > -1.02) return '#fff0cf';
    return y < 0.12 + (w + 1.4) * 0.3 ? '#ffe08a' : '#ffc62e';
  };
  const kind = [-1, 1].map((s) => pa(boll(0.13, '#ff9d8a', 12), s * 0.45, 0.0, 1.98, [0, s * 0.6, 0], [1, 0.7, 0.4]));
  const ansikte = ihop([
    ...[-1, 1].flatMap((s) => [...oga(s * 0.28, 0.36, 1.99, 0.23, '#6b3f26', -s), ror([[s * 0.2, 0.78, 1.5], [s * 0.3, 1.15, 1.66], [s * 0.5, 1.3, 1.95]], 0.04, '#33262c', 8), pa(boll(0.1, '#33262c', 10), s * 0.51, 1.31, 1.99)]),
    ...kind, ror([[-0.15, 0.0, 2.1], [0, -0.07, 2.13], [0.15, 0.0, 2.1]], 0.026, '#33262c', 8),
  ]).rotateY(Math.PI);
  // Ben, gadd och sadeln.
  const smatt = ihop([
    ...[-1, 1].flatMap((s) => [-0.1, 0.35].map((z, i) => ror([[s * 0.5, -0.72, z], [s * 0.78, -1, z + 0.05], [s * 0.7, -1.22, z + 0.2 + i * 0.04]], 0.075, '#33262c', 6))),
    pa(farga(new THREE.ConeGeometry(0.1, 0.34, 10), '#33262c'), 0, -0.12, 1.62, [Math.PI / 2, 0, 0]),
  ]);
  const filt = (r: number, f: (x: number) => string, langd: number) => pa(farga(new THREE.SphereGeometry(r, 36, 12, 0, Math.PI * 2, 0, langd), (x) => f(x)), 0, 0.04, 0.02, [0, 0, 0], [1.05, 0.97, 0.92]);
  // Allt som sitter fast är en enda form, med olika tjock linje.
  inre.add(mesh(ihop([kantad(kropp(lista, farg, 0.075)), kantad(ansikte, 0), kantad(smatt, 0.6), kantad(ihop([filt(1.03, () => '#fff3d6', 0.98), filt(1.055, (x) => (x < 0 ? '#2f8fe0' : '#f2a91e'), 0.86)]), 0)]), 0.05));
  const vingar = [-1, 1].flatMap((s) => [[2.35, 1.25, -0.3, 0.3], [1.6, 0.9, 0.3, -0.36]].map(([l, b, z, bak]) => {
    const v = vinge(l, b), fast = new THREE.Group();
    v.rotation.y = -bak;
    fast.add(v);
    fast.position.set(s * 0.5, 0.78, z);
    fast.scale.x = s;
    inre.add(fast);
    return { v: fast, s, fram: z < 0 };
  }));
  // Frambenen är egna delar, så att den kan vinka.
  const armar = [-1, 1].map((s) => {
    const a = mesh(ihop([ror([[0, 0, 0], [s * 0.3, -0.26, 0.02], [s * 0.24, -0.52, -0.08]], 0.08, '#33262c', 8), pa(boll(0.13, '#fff0cf', 10), s * 0.23, -0.56, -0.09)]), 0.03);
    a.position.set(s * 0.52, -0.62, -0.62);
    inre.add(a);
    return { a, s };
  });
  g.add(inre);
  inre.scale.setScalar(1.22);
  return { g, inre, vingar, armar };
}

/** Grodan sitter vänd åt +z. Halsen blåses upp, ögonen blinkar och bakbenen sträcks ut i hoppet. */
export function byggGroda() {
  const g = new THREE.Group(), inre = new THREE.Group();
  const GRON = '#62b84c', MORK = '#3f8f3a', LJUS = '#e9f2b0';
  const lista: Klot[] = [
    [[0, 0.42, -0.2], [0, 0.62, 0.2], 0.52, 0.44, 0.2], [[0, 0.72, 0.36], [0, 0.72, 0.36], 0.42, 0.42, 0.18], [[0.22, 0.66, 0.5], [0.22, 0.66, 0.5], 0.26, 0.26, 0.14],
    [[0.3, 1.03, 0.36], [0.3, 1.03, 0.36], 0.2, 0.2, 0.14],
  ];
  const farg = (x: number, y: number, z: number) => {
    const w = (brus(x * 5, y * 5, z * 5) - 0.5) * 0.12;
    if (z > 0.1 && y < 0.62 + w && !(y > 0.55 && Math.abs(x) > 0.42)) return LJUS;
    if (y > 0.5 && brus(x * 3.4 + 4, y * 3.4, z * 3.4) > 0.64) return MORK;
    return GRON;
  };
  const ogon = mesh(ihop([-1, 1].flatMap((s) => oga(s * 0.31, 0, 0.5, 0.16, '#e8a021', -s))), 0);
  ogon.position.y = 1.07;
  const mun = ihop([
    ror([[-0.4, 0.7, 0.66], [-0.2, 0.6, 0.79], [0, 0.575, 0.82], [0.2, 0.6, 0.79], [0.4, 0.7, 0.66]], 0.022, '#2f5a2a', 14),
    ...[-1, 1].flatMap((s) => [pa(boll(0.022, '#2f5a2a', 6), s * 0.07, 0.8, 0.79), pa(boll(0.09, '#f7a58c', 10), s * 0.43, 0.68, 0.6, [0, s * 0.7, 0], [1, 0.7, 0.35])]),
  ]);
  const hals = mesh(boll(0.3, '#f4f8cc', 16), 0.025);
  hals.position.set(0, 0.42, 0.44);
  hals.children.forEach((m) => (m.castShadow = false));
  ogon.children.forEach((m) => (m.castShadow = false));
  /** Fot med tre runda tår. */
  const fot = (x: number, z: number, s: number) => [-0.5, 0, 0.5].flatMap((v) => [pa(piller(0.045, 0.2, GRON), x + Math.sin(v + s * 0.35) * 0.14, 0.05, z + Math.cos(v) * 0.14, [Math.PI / 2, 0, -(v + s * 0.35)]), pa(boll(0.065, '#8fd06a', 8), x + Math.sin(v + s * 0.35) * 0.29, 0.05, z + Math.cos(v) * 0.29)]);
  const fram = ihop([-1, 1].flatMap((s) => [ror([[s * 0.32, 0.5, 0.26], [s * 0.5, 0.3, 0.42], [s * 0.42, 0.06, 0.46]], 0.085, GRON, 8), ...fot(s * 0.42, 0.46, s)]));
  inre.add(mesh(ihop([kantad(kropp(lista, farg, 0.055)), kantad(mun, 0), kantad(fram, 0.8)]), 0.035), ogon, hals);
  const bak = [-1, 1].map((s) => {
    const b = mesh(ihop([pa(boll(0.32, GRON, 14), s * 0.14, 0.02, 0.12, [0.4, 0, 0], [0.72, 0.8, 1.25]), pa(piller(0.1, 0.34, MORK), s * 0.2, -0.16, 0.16, [Math.PI / 2 - 0.15, 0, 0]), ...fot(s * 0.24, 0.4, s).map((q) => q.translate(0, -0.3, 0))]), 0.03);
    b.position.set(s * 0.4, 0.3, -0.24);
    inre.add(b);
    return b;
  });
  g.add(inre);
  inre.scale.setScalar(1.15);
  return { g, inre, hals, ogon, bak };
}

/** En droppe med spetsen uppåt. */
export const droppform = (r: number, f: string) => {
  const p: THREE.Vector2[] = Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return new THREE.Vector2(Math.sin(a) * r * (1 - 0.42 * (1 - Math.cos(a)) * 0.5 * (1 - Math.cos(a)) * 0.5), -Math.cos(a) * r + (a > Math.PI / 2 ? (-Math.cos(a)) ** 3 * r * 0.75 : 0)); });
  return farga(new THREE.LatheGeometry(p, 14), f);
};

/** Fjärilar: vingar med mörk kant och ljusa prickar, och en mörk kropp med spröt. Alla delar på två ritanrop. */
export function fjarilar(antal: number) {
  const vinge = (hall: [number, number][], prickar: [number, number, number][]) => {
    const kant = new THREE.CatmullRomCurve3(hall.map(([x, y]) => new THREE.Vector3(x, y, 0)), true).getPoints(30), mitt = kant.reduce((a, q) => a.add(q), new THREE.Vector3()).divideScalar(kant.length);
    const blad = (k: number, z: number, f: string) => farga(new THREE.ShapeGeometry(new THREE.Shape(kant.slice(0, -1).map((q) => new THREE.Vector2(mitt.x * 0.94 + (q.x - mitt.x) * k, mitt.y + (q.y - mitt.y) * k)))).translate(0, 0, z), f);
    // Båda sidorna är målade, för de syns både uppifrån och från sidan.
    return [blad(1, 0, '#4b3346'), ...[-1, 1].flatMap((s) => [blad(0.78, s * 0.006, '#ffffff'), blad(0.4, s * 0.009, '#fff3cf'), ...prickar.map(([x, y, r]) => pa(farga(new THREE.CircleGeometry(r, 8), '#fffaf0'), x, y, s * 0.008))])];
  };
  const vingar = new THREE.InstancedMesh(ihop([
    ...vinge([[0.02, 0.05], [0.2, 0.3], [0.46, 0.44], [0.6, 0.34], [0.5, 0.1], [0.24, 0]], [[0.52, 0.35, 0.028], [0.54, 0.25, 0.024], [0.49, 0.15, 0.022]]),
    ...vinge([[0.02, 0], [0.26, -0.01], [0.43, -0.12], [0.4, -0.31], [0.24, -0.36], [0.08, -0.2]], [[0.37, -0.25, 0.024], [0.28, -0.31, 0.022]]),
  ]).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), antal * 2);
  const kroppar = new THREE.InstancedMesh(ihop([
    pa(piller(0.04, 0.3, '#3b2a38'), 0, 0, 0.03, [Math.PI / 2, 0, 0]), pa(boll(0.055, '#3b2a38', 10), 0, 0.01, -0.19), ...[-1, 1].flatMap((s) => [ror([[s * 0.02, 0.03, -0.22], [s * 0.07, 0.1, -0.33], [s * 0.13, 0.13, -0.4]], 0.009, '#3b2a38', 5), pa(boll(0.02, '#3b2a38', 6), s * 0.13, 0.13, -0.4)]),
  ]), new THREE.MeshBasicMaterial({ vertexColors: true }), antal);
  for (let i = 0; i < antal; i++) for (const k of [0, 1]) vingar.setColorAt(i * 2 + k, new THREE.Color(['#ff8fbd', '#ffc93d', '#7fb8ff', '#ff9a5c', '#c59bff'][i % 5]));
  vingar.frustumCulled = kroppar.frustumCulled = false;
  const g = new THREE.Group(), hel = new THREE.Object3D(), fast = new THREE.Object3D();
  g.add(vingar, kroppar);
  hel.add(fast);
  return {
    g,
    satt(i: number, x: number, y: number, z: number, riktning: number, t: number) {
      const slag = Math.sin(t * 13 + i * 2), v = 0.22 + (0.5 + 0.5 * slag) ** 1.4 * 1.05;
      // Kroppen gungar mot vingslagen: upp när vingarna slår ner.
      hel.position.set(x, y - slag * 0.05, z);
      hel.rotation.set(0.18, riktning, 0, 'YXZ');
      hel.scale.setScalar(1.15);
      for (const k of [0, 1]) {
        fast.rotation.z = k ? Math.PI - v : v;
        hel.updateMatrixWorld();
        vingar.setMatrixAt(i * 2 + k, fast.matrixWorld);
      }
      kroppar.setMatrixAt(i, hel.matrixWorld);
    },
    klart: () => (vingar.instanceMatrix.needsUpdate = kroppar.instanceMatrix.needsUpdate = true),
  };
}
