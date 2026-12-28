import * as THREE from 'three';
import { INST } from '../installningar';
import type { Havet } from '../regler/havet';
import type { Bubblor } from './bubblor';
import { boll, cyl, farga, ihop, pa, ring, ror, sak } from './former';
import { ihav, samman } from './havsfarg';
import type { Hund } from './hund';
import { rorsvamp } from './korall';
import { Handlingsknapp } from './symbol';
import { Startmarke } from './vagvisare';
import type { Varldsvy } from './varldsvy';
import { bjalke, MASSING } from './virke';

const P = Math.PI, { sin, cos, min, max } = Math, U = INST.hav.blas;
const REP = (x: number, y: number, z: number) => (Math.floor((x + y * 1.6 + z) * 5) % 2 ? '#e9c98a' : '#c99a55');

/** Nätet: en huva av rep över maneten, med tyngder av bly i kanten. Origo är knuten högst upp. */
function natform(r: number, h: number) {
  const N = 12, delar: THREE.BufferGeometry[] = [], punkt = (f: number, a: number): [number, number, number] => [cos(a) * r * Math.pow(sin((f * P) / 2), 0.8), -h * (1 - cos((f * P) / 2)) - (f > 0.9 ? 0.1 : 0), sin(a) * r * Math.pow(sin((f * P) / 2), 0.8)];
  // Repen korsar varandra snett, så att det blir rutor.
  for (let k = 0; k < N; k++) for (const s of [-1, 1]) delar.push(ror(Array.from({ length: 7 }, (_, i) => punkt(0.08 + (i / 6) * 0.92, (k / N) * 2 * P + s * (i / 6) * 0.9)), 0.045, REP, 12, 5));
  delar.push(pa(ring(r * 1.0, 0.07, '#c99a55'), 0, -h - 0.1, 0, [P / 2, 0, 0]), pa(ring(0.28, 0.07, MASSING), 0, 0.1, 0));
  for (let k = 0; k < N; k++) { const [x, y, z] = punkt(1, (k / N) * 2 * P + 0.13); delar.push(pa(boll(0.17, '#6d7590', 9), x * 1.02, y - 0.04, z * 1.02)); }
  return samman(delar.map((g) => (g.attributes.uv && g.deleteAttribute('uv'), g)));
}

/** Uppblåst i bild: svampen med bubblan, märket för den stora, knappen i takt, flötet på muren, repet och nätet. Svarar med formen på den runda hunden, som ska ritas efter hundarna. */
export function uppblast(vy: Varldsvy, hav: Havet, bubblor: Bubblor) {
  const q = hav.revet.blas;
  if (!q) return () => {};
  const { p } = q, m = hav.revet.maneter.at(-1)!, stora = [m.p.x, m.p.y, m.p.z] as const;
  vy.lagg(ihav(sak(ihop([rorsvamp(1.5, '#ff9a6b', 3), pa(cyl(0.62, 0.5, p.svamp.topp, '#ff9a6b', 16), 0, p.svamp.topp / 2, 0), pa(ring(0.6, 0.13, '#ffc7a0'), 0, p.svamp.topp, 0, [P / 2, 0, 0]), pa(cyl(0.45, 0.45, 0.04, '#7c3350', 16), 0, p.svamp.topp + 0.02, 0)]), 0.045), 0.045), p.svamp.x, 0, p.svamp.z);
  // Bubblan är samma glas som alla andra bubblor i havet.
  const bubblan = new THREE.InstancedMesh(bubblor.g.geometry, bubblor.g.material, 1), M4 = new THREE.Matrix4();
  bubblan.frustumCulled = false;
  bubblan.renderOrder = 4;
  // Flötet sitter fastkilat under en bjälke uppe på muren. Stolparna lutar ut från krönet: kanten går in i fickor där, och rakt under bjälken finns inget att stå på.
  const [fx, fy, fz] = p.flote, bas = p.kant.topp - 0.5, fot = fz - 1.15;
  vy.lagg(ihav(sak(ihop([bjalke([fx - 1.15, bas, fot], [fx - 0.95, fy + 1.1, fz], 0.17), bjalke([fx + 1.15, bas, fot], [fx + 0.95, fy + 1.1, fz], 0.17), bjalke([fx - 1.5, fy + 0.95, fz], [fx + 1.5, fy + 1.0, fz], 0.19), pa(ring(0.22, 0.05, MASSING), fx - 0.95, fy + 0.95, fz), pa(ring(0.22, 0.05, MASSING), fx + 0.95, fy + 0.95, fz)]), 0.045), 0.045), 0, 0, 0);
  vy.bitar.at(-1)!.z = fz;
  const flote = ihav(sak(ihop([farga(new THREE.SphereGeometry(0.78, 22, 16), (_x, y) => (Math.abs(y) < 0.2 ? '#fff6e2' : '#ff6a4d')), pa(cyl(0.16, 0.2, 0.3, MASSING, 10), 0, -0.85, 0), pa(ring(0.15, 0.05, MASSING), 0, -1.05, 0)]), 0.045), 0.045);
  const nat = ihav(sak(natform(m.p.r * 1.12, 1.9), 0.018), 0.018), rep = ihav(sak(farga(new THREE.CylinderGeometry(0.055, 0.055, 1, 7, 24), (_x, y) => (Math.floor((y + 0.5) * 40) % 2 ? '#e9c98a' : '#c99a55')), 0.018), 0.018);
  const marke = new Startmarke(vy, 'klibb'), knappar = (['skall', 'klibb'] as const).map((vem) => new Handlingsknapp(vem, 0.62)), ringen = vy.ring(1.15, 'skall', 'klick', p.svamp.x, 0.07, p.svamp.z);
  vy.rot.add(bubblan, flote, nat, rep, ...knappar.map((k) => k.g));
  const a = new THREE.Vector3(), b = new THREE.Vector3(), upp = new THREE.Vector3(0, 1, 0);
  let sett = q.los, boll_: ReturnType<typeof ballong> | null = null, r = 0, rf = 0, puff = 0, rida = 0;
  vy.uppdatera.push((t, dt) => {
    const liten = vy.v.med('skall') as 0 | 1, stor = (1 - liten) as 0 | 1, h = vy.v.hundar[liten], k = vy.v.hundar[stor], mitt = (h.z + k.z) / 2, nara = mitt < -150 && mitt > -222;
    // Flötet far mot ytan, repet följer med, och sedan lyfter nätet.
    const S = q.stiget, natupp = max(0, S - 0.5), syns = nara && S < 26;
    flote.visible = nat.visible = rep.visible = syns;
    if (syns) {
      const fram = q.los >= 0 ? 1.4 * min(1, q.los * 2.2) : 0;
      flote.position.set(fx - natupp * 0.18, fy + S + (q.los < 0 ? 0.05 * sin(t * 2) : 0), fz + fram);
      flote.rotation.set(0.12 * sin(t * 1.7), 0, (q.los < 0 ? 0.06 : 0.25) * sin(t * (q.los < 0 ? 2.1 : 5)));
      nat.position.set(stora[0] + min(3.6, natupp * 0.5), stora[1] + 0.85 + natupp * 0.92 + (q.los < 0 ? 0.05 * sin(t * 1.9) : 0), stora[2] - min(2.6, natupp * 0.35));
      nat.scale.set(1 - min(0.55, natupp * 0.1), 1 + min(0.5, natupp * 0.12), 1 - min(0.55, natupp * 0.1));
      nat.rotation.z = -min(0.5, natupp * 0.12);
      a.set(flote.position.x, flote.position.y - 1.05, flote.position.z);
      b.set(nat.position.x, nat.position.y + 0.1, nat.position.z);
      rep.position.lerpVectors(a, b, 0.5);
      rep.scale.set(1, a.distanceTo(b), 1);
      rep.quaternion.setFromUnitVectors(upp, a.sub(b).normalize());
    }
    if (q.los >= 0 && sett < 0) bubblor.moln(fx, fy, fz, 16, 0.18, 2.6);
    sett = q.los;
    if (q.los >= 0 && S < 26 && (puff -= dt) < 0) (puff = 0.06), bubblor.ny(flote.position.x, flote.position.y - 0.9, flote.position.z, 0.07 + Math.random() * 0.1, 0.5);
    // Där nätet satt fast i muren bubblar det sedan längs hela kanten, tätast där hundarna är.
    if (q.bubblar && nara && mitt > p.kant.z - 4) for (rida += dt * 70; rida > 1; rida--) {
      const vid = rida % 2 < 1 ? h.x : k.x, x = max(-12, min(12, Math.random() < 0.75 ? vid + (Math.random() - 0.5) * 5 : (Math.random() - 0.5) * 24));
      bubblor.ny(x, Math.random() * p.kant.topp * 0.8, p.kant.z + 0.1 + Math.random() * 0.9, 0.05 + Math.random() ** 2 * 0.17, 0.2, 2.4);
    }
    if (q.fas === 'pyser' && nara) for (let n = 0; n < 2; n++) bubblor.ny(h.x + (Math.random() - 0.5) * 0.5, h.y + 0.4, h.z + 0.2, 0.05 + Math.random() * 0.11, 1.2);
    // Bubblan växer ur svampen tills någon sväljer den.
    const v = q.bubbla;
    bubblan.visible = nara && v > 0.02 && q.fas === 'vantar';
    if (bubblan.visible) {
      const s = 0.85 * v * v * (3 - 2 * v), d = 0.06 * sin(t * 3);
      bubblan.setMatrixAt(0, M4.makeScale(s * (1 - d), s * (1 + d), s * (1 - d)).setPosition(p.svamp.x, p.svamp.topp + s * 0.9, p.svamp.z));
      bubblan.instanceMatrix.needsUpdate = true;
    }
    const vid = Math.hypot(h.x - p.svamp.x, h.z - p.svamp.z), klar = q.fas === 'klar';
    ringen.rita(t, dt, { visa: !klar && nara && q.fas === 'vantar' && v >= 1 && vid < 11, nara: q.kan(h, liten) });
    marke.rita(t, dt, !klar && nara && (q.fas === 'rund' || (q.fas === 'vantar' && vid < 8)), p.marke.x, p.marke.z, q.redo(k));
    // Knappen: över den lilla vid svampen och i takt över varje manet, och över den stora när han ska knuffa.
    const mal = q.fas === 'flyger' ? hav.revet.maneter[min(q.mal, hav.revet.maneter.length - 1)] : null;
    knappar[0].g.position.set(mal ? mal.p.x : p.svamp.x, mal ? mal.p.y + 2.5 : p.svamp.topp + 2.7, mal ? mal.p.z : p.svamp.z);
    knappar[0].rita(t, dt, nara && (q.dags || (q.fas === 'vantar' && v >= 1 && vid < U.nara + 2.5)), q.dags || q.kan(h, liten));
    knappar[1].g.position.set(p.marke.x, k.y + 2.5, p.marke.z);
    knappar[1].rita(t, dt, nara && q.fas === 'rund' && q.tid > U.sval, q.redo(k));
  });
  /** Kroppen blåses upp till en boll under huvudet, och benen spretar ut från den. En liten fjäder gör att den dallrar när han landar. */
  return (hundar: readonly Hund[], dt: number) => {
    if (q.rund < 0.01 && r < 0.01 && Math.abs(rf) < 0.05) {
      if (r) (r = 0), boll_?.(0);
      return;
    }
    const { f } = hundar[vy.v.med('skall')];
    boll_ ??= ballong(f.kropp.children[0] as THREE.Mesh, f.svans, f.ben);
    for (let kvar = min(dt, 0.1); kvar > 0; kvar -= 1 / 120) { const l = min(kvar, 1 / 120); rf += ((q.rund - r) * 260 - rf * 11) * l; r += rf * l; }
    boll_(max(0, r));
    // En ballong dras inte ut av farten.
    const s = vy.v.hundar[vy.v.med('skall')].skala ?? 1, u = min(1, max(0, r) * 2);
    f.g.scale.set(f.g.scale.x + (s - f.g.scale.x) * u, f.g.scale.y + (s - f.g.scale.y) * u, f.g.scale.z + (s - f.g.scale.z) * u);
  };
}

/** Gör kroppen till en ballong: 0 är som vanligt och 1 en hel boll. Halsen och halsbandet är kvar, så att huvudet sitter där det ska. */
function ballong(mitt: THREE.Mesh, svans: THREE.Object3D, ben: Hund['f']['ben']) {
  const svansz = svans.position.z, benx = ben.map(({ m }) => m.position.x), [cy, cz, R] = [0.6, -0.24, 0.98];
  // Kroppen och dess kontur kan vara olika fint byggda. Båda blåses upp på samma sätt.
  const former = [mitt, mitt.children[0] as THREE.Mesh].map((m) => {
    const g = (m.geometry = m.geometry.clone()), listor = (['position', 'normal', 'kontur'] as const).flatMap((n) => (g.attributes[n] ? [g.attributes[n] as THREE.BufferAttribute] : [])), fran = listor.map((l) => Float32Array.from(l.array)), till = fran.map((l) => l.slice());
    for (let i = 0; i < listor[0].count; i++) {
      const n = i * 3, [x, y, z] = [fran[0][n], fran[0][n + 1], fran[0][n + 2]], hals = max(0, min(1, ((y - 0.8) * 0.9 + (z - 0.34) * 0.44 + 0.25) / 0.33)), w = 1 - hals * hals * (3 - 2 * hals);
      const l = Math.hypot(x, y - cy, z - cz) || 1, ut = [x / l, (y - cy) / l, (z - cz) / l], mitten = [0, cy, cz];
      for (let k = 0; k < 3; k++) {
        till[0][n + k] += (mitten[k] + ut[k] * R - till[0][n + k]) * w;
        for (let j = 1; j < listor.length; j++) till[j][n + k] += (ut[k] * Math.hypot(fran[j][n], fran[j][n + 1], fran[j][n + 2]) - till[j][n + k]) * w;
      }
    }
    listor.forEach((l) => l.setUsage(THREE.DynamicDrawUsage));
    return { listor, fran, till };
  });
  return (u: number) => {
    for (const { listor, fran, till } of former) listor.forEach((l, j) => { const a = l.array as Float32Array; for (let n = 0; n < a.length; n++) a[n] = fran[j][n] + (till[j][n] - fran[j][n]) * u; l.needsUpdate = true; });
    svans.position.z = svansz - 0.38 * u;
    const k = min(1, u);
    ben.forEach(({ m, sida, fram }, n) => { m.position.x = benx[n] + sida * 0.55 * u; if (u) (m.rotation.z += sida * 0.95 * k), (m.rotation.x += fram * -0.3 * k); });
  };
}
