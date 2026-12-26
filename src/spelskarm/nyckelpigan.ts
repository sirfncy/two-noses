import * as THREE from 'three';
import { boll, cyl, farga, ihop, kontur, konturform, malat, pa, prick, ror, sak, slump, utanSkugga } from './former';
import { ogonen, rena } from './gardsdjur';
import { ljud } from './ljud';
import type { Varldsvy } from './varldsvy';

/** Nyckelpigan i Trädgården. Den sitter en bit framför hundarna. Kommer någon nära, eller skäller, lyfter den och landar längre fram, så att man anar vägen. Den är bara för ögat. */
type P3 = [number, number, number];
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), narmare = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
const mjuk = (v: number) => { const t = klam(v); return t * t * (3 - 2 * t); };
/** Dit den flyger, i ordning. Platserna ligger fritt, och före och efter en häck så att den hinner upp över den. */
export const PLATSER: readonly P3[] = [
  [4.6, 0, -5], [-4.6, 0, -12.2], [6.4, 0, -26.4], [-5, 0, -34], [-4.6, 0, -52.6], [5.2, 0, -57.8], [5.6, 0, -75.4], [-6.2, 0, -95.6], [-6, 0, -107],
  [5.4, 0, -142.6], [5.2, 0, -155.4], [5.4, 0, -171.8], [6.4, 4.2, -187.5], [-6.6, 4.2, -193.4],
];
const NARA = 3.1, SKALL = 8, LYFTER = 0.24, FART = 8.5, STORLEK = 1.12, FRITT = 1.9;
const ROD = '#ea4a30', SVART = '#2b2027', VIT = '#fff6e6';
/** Skalet är en halv kupol på varje sida, så stor. */
const S: P3 = [0.42, 0.43, 0.54];
const yta = (sida: number, bak: number, ner: number) => {
  // bak: 0 = längst fram, 1 = längst bak. ner: 0 = mitt på ryggen, 1 = längst ner vid kanten.
  const a = (0.12 + bak * 0.76) * P, b = ner * P * 0.5, v = new THREE.Vector3(Math.sin(a) * Math.sin(b) * sida, Math.sin(a) * Math.cos(b), Math.cos(a));
  return { p: new THREE.Vector3(v.x * S[0], v.y * S[1], v.z * S[2]), n: new THREE.Vector3(v.x / S[0], v.y / S[1], v.z / S[2]).normalize() };
};

/** Ena halvan av skalet, med origo i skuldran där den fälls ut. */
function skal(sida: number) {
  const kupol = (r: number, f: string) => farga(new THREE.SphereGeometry(1, 14, 12, sida > 0 ? P / 2 : -P / 2, P, 0, P * 0.54).scale(S[0] * r, S[1] * r, S[2] * r), f), inne = kupol(0.97, '#5a2b2c');
  // Insidan syns när skalen är uppfällda. Trianglarna vänds, så att den syns från det hållet.
  for (const a of Object.values(inne.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const q = a.getComponent(i + 1, k); a.setComponent(i + 1, k, a.getComponent(i + 2, k)); a.setComponent(i + 2, k, q); }
  inne.computeVertexNormals();
  const prickar: [number, number, number][] = [[0.13, 0.1, 0.1], [0.36, 0.6, 0.092], [0.6, 0.42, 0.1], [0.82, 0.72, 0.072]];
  const g = ihop([rena(kupol(1, ROD)), rena(inne, false), ...prickar.map(([b, n, r]) => { const q = yta(sida, b, n); return rena(prick(q.p, q.n, r, SVART, 12), false); }), rena(prick(yta(sida, 0.26, 0.42).p, yta(sida, 0.26, 0.42).n, 0.042, '#ffb39c', 8), false),
    // Skarven mitt på ryggen.
    rena(ror(Array.from({ length: 9 }, (_, i): P3 => { const q = yta(sida, i / 8, 0).p; return [sida * 0.004, q.y + 0.002, q.z]; }), 0.014, SVART, 20, 5), false)]);
  return g.translate(-sida * 0.06, -0.3, -0.36);
}
/** Allt som sitter ihop: magen, halsskölden, huvudet, spröten och benen. Tittar åt +z. */
function kroppen() {
  const flack = (s: number, x: number, y: number, z: number, n: P3, r: number) => prick(new THREE.Vector3(s * x, y, z), new THREE.Vector3(s * n[0], n[1], n[2]).normalize(), r, VIT, 14);
  return ihop([
    rena(pa(boll(0.4, '#3a2a30', 16), 0, 0.12, -0.03, [0, 0, 0], [0.98, 0.62, 1.26])),
    rena(pa(boll(0.27, SVART, 16), 0, 0.18, 0.44, [0.1, 0, 0], [1.12, 0.86, 0.66])), ...[-1, 1].map((s) => rena(flack(s, 0.205, 0.315, 0.455, [0.75, 0.75, 0.35], 0.082), false)),
    rena(pa(boll(0.2, SVART, 14), 0, 0.17, 0.58, [0, 0, 0], [1.1, 0.95, 0.85])), ...[-1, 1].map((s) => rena(flack(s, 0.185, 0.15, 0.645, [0.8, -0.05, 0.6], 0.06), false)), ...ogonen(0.105, 0.245, 0.712, 0.08).map((q) => rena(q, false)),
    rena(ror([[-0.055, 0.115, 0.735], [0, 0.09, 0.752], [0.055, 0.115, 0.735]], 0.011, VIT, 6, 4), false),
    ...[-1, 1].flatMap((s) => [rena(ror([[s * 0.06, 0.32, 0.62], [s * 0.13, 0.45, 0.7], [s * 0.2, 0.46, 0.8]], 0.017, SVART, 6, 5), false), rena(boll(0.034, SVART, 7).translate(s * 0.205, 0.46, 0.81), false)]),
    ...[-1, 1].flatMap((s) => [0.27, 0, -0.27].map((z, i) => rena(ror([[s * 0.26, 0.06, z], [s * 0.45, 0.07, z + (1 - i) * 0.07], [s * 0.52, -0.12, z + (1 - i) * 0.13]], 0.036, SVART, 5, 6), false))),
    rena(pa(cyl(0.02, 0.05, 0.02, SVART, 6), 0, 0.02, 0), false),
  ]);
}

export function nyckelpigan(vy: Varldsvy) {
  const g = new THREE.Group(), inre = new THREE.Group(), { v } = vy, skallare = v.hundar[v.med('skall')], mitt = () => (v.hundar[0].z + v.hundar[1].z) / 2;
  inre.add(sak(kroppen(), 0.03));
  // De två skalen har var sin form men samma material, och skuggan från magen räcker.
  const halvor = [-1, 1].map((s) => {
    const h = new THREE.Group(), form = konturform(skal(s));
    h.add(new THREE.Mesh(form, malat), new THREE.Mesh(form, kontur(0.03)));
    h.children[0].receiveShadow = true;
    h.position.set(s * 0.06, 0.41, 0.33);
    h.rotation.order = 'YXZ';
    inre.add(utanSkugga(h));
    return { h, s };
  });
  // Vingarna under skalet: två tunna blad som bara syns när den flyger.
  const blad = new THREE.ShapeGeometry(new THREE.Shape(new THREE.CatmullRomCurve3(([[0, 0], [0.3, 0.13], [0.78, 0.16], [1.02, 0.02], [0.9, -0.18], [0.45, -0.22], [0.1, -0.1]] as const).map(([x, y]) => new THREE.Vector3(x, y, 0)), true).getPoints(28).slice(0, -1).map((q) => new THREE.Vector2(q.x, q.y)))).rotateX(-P / 2);
  const vingar = new THREE.InstancedMesh(blad, new THREE.MeshBasicMaterial({ color: '#f3fbff', transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }), 2), o = new THREE.Object3D();
  vingar.frustumCulled = false;
  o.rotation.order = 'YXZ';
  inre.add(vingar);
  inre.position.y = 0.13;
  g.add(inre);
  g.scale.setScalar(STORLEK);
  g.rotation.order = 'YXZ';
  g.name = 'nyckelpigan';
  vy.rot.add(g);

  let n = PLATSER.findIndex((q) => q[2] < mitt() - 5), lage: 'sitter' | 'lyfter' | 'flyger' = 'flyger', tid = 0, tar = 1.7, topp = 1.2, slinga = 0, vinkel = 0, oppen = 1, sett = skallare.antalFormaga, promenad = 3, vek = 0, vager = 0;
  if (n < 0) n = PLATSER.length - 1;
  // Första gången kommer den flygande in i bilden från sidan.
  const fran = new THREE.Vector3(PLATSER[n][0] + Math.sign(PLATSER[n][0]) * 13, PLATSER[n][1] + 5, PLATSER[n][2] + 3), till = new THREE.Vector3(...PLATSER[n]), nu = fran.clone(), forra = nu.clone(), utanfor = fran.clone(), plats = n;
  const flyg = (z: number) => {
    fran.copy(nu);
    // Så långt fram att man inte ser den lönar det sig inte att flyga. Då tar den en sväng och landar där den satt.
    if (n < PLATSER.length - 1 && PLATSER[n + 1][2] > z - 31) (n += 1), (slinga = 0);
    else slinga = nu.x > 0 ? -1 : 1;
    till.set(...PLATSER[n]);
    const l = Math.hypot(till.x - fran.x, till.z - fran.z);
    tar = slinga ? 1.9 : 0.5 + l / FART;
    topp = slinga ? 2.4 : 1.4 + l * 0.12;
    // Över häckarna på vägen.
    for (const b of v.bana.block) if ((b.typ === 'mur' || b.typ === 'port') && b.z < fran.z && b.z > till.z) { const s = (fran.z - b.z) / (fran.z - till.z); topp = Math.max(topp, (b.topp + 1 - fran.y * (1 - s) - till.y * s) / (4 * s * (1 - s))); }
    topp = Math.min(topp, 8.4);
  };
  vy.uppdatera.push((t, dt) => {
    const z = mitt(), skall = skallare.antalFormaga !== sett;
    sett = skallare.antalFormaga;
    g.visible = !vy.gard.visible && !vy.film && Math.abs(nu.z - z) < 46;
    if (vy.gard.visible || vy.film) {
      // Så länge ingen ser den väntar den utanför bilden. Annars sitter den redan mitt i den när spelet börjar.
      if (n === plats) (lage = 'flyger'), (tid = 0), (slinga = 0), (tar = 1.7), (topp = 1.2), fran.copy(utanfor), till.set(...PLATSER[n]), nu.copy(fran), forra.copy(nu), (oppen = 1);
      return;
    }
    tid += dt;
    const nara = v.hundar.reduce((a, b) => (Math.hypot(a.x - nu.x, a.z - nu.z) < Math.hypot(b.x - nu.x, b.z - nu.z) ? a : b)), avst = Math.hypot(nara.x - nu.x, nara.z - nu.z);
    if (lage === 'sitter' && tid > 0.5) {
      const forbi = z < nu.z - 5 && n < PLATSER.length - 1;
      if (avst < NARA || forbi || (skall && Math.hypot(skallare.x - nu.x, skallare.z - nu.z) < SKALL)) (lage = 'lyfter'), (tid = 0);
    } else if (lage === 'lyfter' && tid > LYFTER) (lage = 'flyger'), (tid = 0), flyg(z);
    else if (lage === 'flyger' && tid > tar) (lage = 'sitter'), (tid = 0), nu.copy(till), forra.copy(nu);
    const s = lage === 'flyger' ? mjuk(tid / tar) * 0.6 + klam(tid / tar) * 0.4 : 1;
    let lut = 0, kryp = 0;
    if (lage === 'flyger') {
      forra.copy(nu);
      nu.lerpVectors(fran, till, s);
      nu.y += topp * 4 * s * (1 - s) + Math.sin(t * 7) * 0.07 * Math.sin(s * P);
      // Den surrar fram i en lätt båge och inte spikrakt.
      nu.x += Math.sin(s * P * 2) * (slinga ? 2.4 * slinga : 0.7);
      if (slinga) nu.z -= (1 - Math.cos(s * P * 2)) * 1.5;
      const dx = nu.x - forra.x, dz = nu.z - forra.z;
      if (Math.hypot(dx, dz) > dt * 0.6) vinkel += narmare(Math.atan2(dx, dz) - vinkel) * Math.min(1, dt * 9);
      lut = -0.32 * Math.sin(s * P);
      if (v.bana.humla && z > v.bana.humla.z + 24) ljud.nyckelpiga(Math.max(0, 1 - Math.abs(nu.z - z) / 34) * Math.min(1, tid * 6, (tar - tid) * 6));
    } else if (lage === 'sitter') {
      // Den tittar på den som är nära. Annars trippar den runt lite på stället.
      promenad -= dt;
      if (promenad < -1.1) promenad = 2 + slump(t) * 4;
      if (avst < 9) vinkel += narmare(Math.atan2(nara.x - nu.x, nara.z - nu.z) - vinkel) * Math.min(1, dt * 3.2);
      else if (promenad < 0) (vinkel += dt * 1.5 * (Math.floor(t * 0.13) % 2 ? 1 : -1)), (kryp = 1);
    }
    // Skalen fälls ut strax innan den lyfter och slår ihop när den har landat.
    const mal = lage === 'sitter' ? (tid < 0.12 ? 1 : 0) : 1;
    oppen += (mal - oppen) * Math.min(1, dt * (mal ? 16 : 10));
    const duns = lage === 'sitter' && tid < 0.3 ? Math.sin((tid / 0.3) * P) * 0.16 : lage === 'lyfter' ? Math.sin((tid / LYFTER) * P) * 0.2 : 0, andas = Math.sin(t * 2.6) * 0.014;
    // Kommer den emellan kameran och en hund viker den av åt sidan, så att den aldrig skymmer.
    let undan = 0;
    if (vy.kamera && lage !== 'sitter') {
      const k = vy.kamera.position;
      for (const h of v.hundar) {
        const dx = h.x - k.x, dy = h.y + 0.4 - k.y, dz = h.z - k.z, f = klam(((nu.x - k.x) * dx + (nu.y - k.y) * dy + (nu.z - k.z) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
        const bort = nu.x - (k.x + dx * f), ut = FRITT * f + 0.8, l = Math.hypot(bort, nu.y - (k.y + dy * f), nu.z - (k.z + dz * f));
        if (l < ut && f < 0.97) undan = Math.max(undan, Math.sqrt(Math.max(0, ut * ut - l * l + bort * bort)) - Math.abs(bort));
      }
      if (undan && !vager) vager = Math.sign(nu.x - (k.x + (v.hundar[0].x + v.hundar[1].x - 2 * k.x) * 0.25)) || 1;
    } else vager = 0;
    vek += (undan * vager - vek) * Math.min(1, dt * 7);
    g.position.copy(nu);
    g.position.x += vek;
    g.position.y += kryp * Math.abs(Math.sin(t * 17)) * 0.03;
    g.rotation.set(lut, vinkel, kryp * Math.sin(t * 17) * 0.05);
    inre.scale.set(1 + duns * 0.5, 1 - duns + andas, 1 + duns * 0.4);
    for (const { h, s: sida } of halvor) h.rotation.set(oppen * 0.55, sida * oppen * 1.05, sida * oppen * 0.35);
    vingar.visible = oppen > 0.3;
    for (const i of [0, 1]) {
      const sida = i ? 1 : -1;
      o.position.set(sida * 0.07, 0.4, 0.2);
      o.rotation.set(0, sida > 0 ? 0.35 : P - 0.35, (lage === 'flyger' ? Math.sin(t * 58 + 0.4) * 0.62 + 0.28 : 0.2) * 1);
      o.scale.setScalar(Math.max(0.001, klam((oppen - 0.3) / 0.7)));
      o.updateMatrix();
      vingar.setMatrixAt(i, o.matrix);
    }
    vingar.instanceMatrix.needsUpdate = true;
  });
}
