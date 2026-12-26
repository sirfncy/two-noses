import * as THREE from 'three';
import { iSkogen } from '../regler/skogen';
import { fjadrar } from '../regler/lovvallen';
import { SKOGEN } from '../varldar/bokskogen';
import { farga, hud, slump } from './former';
import { klam, mjuk } from '../regler/skogsmorker';
import { BARK, fargaMed, rotform, type P3 } from './skogsform';
import { lysmalat, type Plats } from './skogsljus';
import type { Pensel, Varldsvy } from './varldsvy';

/** Lövvallen i bild: en fallen bok som är av på mitten, löven som vinden har blåst ihop däremellan och hur de far. Röksvamparna framför ritas med de andra i `svampar.ts`, och löven med alla andra löv i `lovhogar.ts`. */
const P = Math.PI, ANTAL = 330, FOTEN = 54, G = 7.5;
interface Lov extends Plats { hem: P3; hq: THREE.Quaternion; v: THREE.Vector3; snurr: THREE.Vector3; sida: number; nr: number; vilar: boolean }

/** Vallens yta: u går från -1 till 1 mellan stammarna, och a från marken på framsidan, över krönet och ner på baksidan. */
const yta = (u: number, a: number, ut = 0): P3 => {
  const { x0, x1, z, topp, d } = SKOGEN.vall, h = topp * (0.9 + 0.07 * Math.sin(u * 5 + 1) + 0.05 * Math.sin(u * 11)) + ut, djup = d * 0.72 + 0.1 * Math.sin(u * 4) + ut;
  return [(x0 + x1) / 2 + (u * (x1 - x0 + 0.7)) / 2, h * Math.sin(a) ** 0.8, z + Math.cos(a) * djup];
};
/** Den fallna boken: två halvor med flisiga ändar mot glipan. */
function stammen({ stort, smatt }: Pensel) {
  const { x0, x1, z } = SKOGEN.vall;
  for (const s of [-1, 1]) {
    const x = s < 0 ? x0 : x1, r = s < 0 ? 0.98 : 0.86, p = [0, 2.6, 5.4, 8.6, 12.6].map((l, i): P3 => [x + s * l, r * 0.86 - 0.05 * i, z + [0, 0.05, -0.08, 0.06, 0][i]]);
    stort(z, rotform(p, () => r, { n: 30, sidor: 14, fro: 230 + s, ton: BARK, mossa: 0.5 }));
    // Den ljusa veden där den gick av.
    for (let i = 0; i < 11; i++) { const a = (i / 11) * 2 * P, q = r * (0.35 + 0.5 * slump(i, 60 + s)), l = 0.5 + 0.7 * slump(i, 62 + s); stort(z, farga(new THREE.ConeGeometry(0.2 + 0.08 * slump(i, 64), l, 5), (_x, y) => (y > 0 ? '#f0d8a4' : '#c9a878')).rotateZ((s * P) / 2).translate(x - s * (l / 2 - 0.16), r * 0.86 + Math.sin(a) * q, z + Math.cos(a) * q)); }
    for (const [l, vag, h] of [[3.4, 0.6, 1.5], [6.2, -0.5, 1.1]] as const) smatt(z, rotform([[x + s * l, r * 1.5, z + vag * 0.3], [x + s * (l + 0.3), r * 1.6 + h * 0.6, z + vag * 0.8], [x + s * (l + 0.8), r * 1.6 + h, z + vag]], (t) => 0.17 * (1 - 0.6 * t), { n: 8, sidor: 7, fro: 240 + l, ton: BARK }));
  }
}

/** Ritar vallen och ger tillbaka löven som syns just nu. */
export function lovvallen(vy: Varldsvy, pensel: Pensel): () => Plats[] {
  const { vall } = iSkogen(vy.v), { x0, x1, z, bollar } = SKOGEN.vall, mx = (x0 + x1) / 2, TON = ['#ff9a45', '#ffc050', '#ee6f3c', '#ffdf80', '#d4566a', '#f58433'].map((f) => new THREE.Color(f));
  stammen(pensel);
  const rader = Array.from({ length: 23 }, (_, i) => Array.from({ length: 13 }, (_, k): P3 => { const [x, y, pz] = yta(-1 + (i / 22) * 2, (k / 12) * P); return [x - mx, y, pz - z]; }));
  const karna = new THREE.Mesh(fargaMed(hud(rader), (x, y, q) => (Math.sin(x * 7 + y * 5) + Math.sin(q * 9 + x * 3) > 0.4 ? '#9c4636' : '#7d3530')), lysmalat);
  karna.position.set(mx, 0, z);
  vy.rot.add(karna);
  karna.receiveShadow = true;
  const e = new THREE.Euler(), k = new THREE.Quaternion(), rand = (n: number, i: number) => slump(n + 4000, i);
  const loven = Array.from({ length: ANTAL }, (_, n): Lov => {
    // De flesta ligger på framsidan och krönet, där kameran ser dem.
    const u = -0.98 + 1.96 * ((n * 0.61803) % 1), nere = n < FOTEN, a = P * (0.03 + 0.82 * rand(n, 1) ** 1.15), hem = yta(u, a, 0.03 + 0.12 * rand(n, 2)), hq = new THREE.Quaternion().setFromEuler(e.set((nere ? 0.35 : P / 2 - a) + (rand(n, 3) - 0.5) * 0.7, 0, (rand(n, 4) - 0.5) * 0.7)).multiply(k.setFromEuler(new THREE.Euler(0, rand(n, 5) * 6.3, 0)));
    // Några har singlat ner framför, så att vallen inte slutar tvärt mot marken.
    if (nere) (hem[1] = 0.05 + 0.08 * rand(n, 1)), (hem[2] = yta(u, 0)[2] + 0.12 + 0.5 * rand(n, 2) ** 1.5);
    return { x: hem[0], y: hem[1], z: hem[2], s: 0.5 + 0.26 * rand(n, 6), vaken: 0, farg: TON[n % 6], q: hq.clone(), hem, hq, v: new THREE.Vector3(), snurr: new THREE.Vector3(rand(n, 7) - 0.5, rand(n, 8) - 0.5, rand(n, 9) - 0.5).multiplyScalar(11), sida: hem[0] < mx ? 0 : 1, nr: n, vilar: true };
  });
  /** De har blåst bort: några ligger kvar här och där på marken, och resten hamnade i mossan. */
  const spridda = () => loven.forEach((l) => {
    const n = l.nr, x = mx + (rand(n, 10) - 0.5) * 17, pz = z + 3.2 - rand(n, 11) * 5.2;
    Object.assign(l, { x, y: 0.05 + 0.03 * rand(n, 12), z: pz, vilar: true, s: n % 3 ? 0 : l.s });
    l.q!.setFromEuler(e.set((rand(n, 13) - 0.5) * 0.5, rand(n, 14) * 6.3, (rand(n, 15) - 0.5) * 0.5));
  });
  if (vall.klar) spridda();
  let blast = vall.klar, fore = [...vall.tid], ute: Plats[] = [];
  const slapp = new THREE.Vector3();
  vy.uppdatera.push((t, dt) => {
    const zn = (vy.hundpa[0].z + vy.hundpa[1].z) / 2, nara = z > zn - 58 && z < zn + 13;
    ute = nara ? loven : [];
    karna.visible = nara && vall.oppen < 0.4;
    // Hela vallen häver sig när det puffar under den.
    karna.scale.set(1, Math.max(0.01, (1 + 0.1 * (fjadrar(vall.tid[0]) + fjadrar(vall.tid[1]))) * (1 - mjuk(vall.oppen * 2.6))), (1 - 0.4 * mjuk(vall.oppen)) * Math.sqrt(1 - mjuk(vall.oppen * 2.6)) + 0.001);
    if (!nara) return;
    bollar.forEach(([bx], n) => {
      const ny = vall.tid[n] < fore[n];
      fore[n] = vall.tid[n];
      if (!ny || blast || vall.klar) return;
      for (const l of loven) {
        const w = klam(1.15 - Math.abs(l.hem[0] - bx) / 2.5) * (0.35 + 0.65 * rand(l.nr, 20));
        if (w < 0.2 || l.hem[1] < 0.35 + 0.8 * rand(l.nr, 21)) continue;
        l.v.set((l.hem[0] - bx) * 0.7 + (rand(l.nr, 22) - 0.5) * 2, 3.4 + 4.2 * w, -0.5 + (rand(l.nr, 23) - 0.4) * 2.4);
        l.vilar = false;
      }
    });
    if (vall.klar && !blast) {
      // Båda på en gång: allt far upp och ut åt sidorna.
      blast = true;
      for (const l of loven) (l.v.set((l.hem[0] - mx) * (1.5 + 1.6 * rand(l.nr, 24)) + (rand(l.nr, 25) - 0.5) * 3, 4.5 + 6.5 * rand(l.nr, 26), (rand(l.nr, 27) - 0.42) * 7), (l.vilar = false));
    }
    for (const l of loven) {
      if (l.vilar) continue;
      const svavar = !blast && vall.kvar[l.sida] > 0.12, luft = Math.exp(-(l.v.y < 0 ? 2.4 : 1.1) * dt);
      l.v.multiplyScalar(luft);
      slapp.set(Math.sin(t * 5 + l.nr) * 2.2, svavar && l.v.y < 0.4 ? 1.2 * Math.sin(t * 7 + l.nr * 1.7) : -G, Math.cos(t * 4.4 + l.nr * 2) * 2.2);
      if (!blast) (slapp.x += (l.hem[0] - l.x) * 6), (slapp.z += (l.hem[2] - l.z) * 6);
      l.v.addScaledVector(slapp, dt);
      l.v.y = Math.max(blast ? -1.5 - 0.8 * rand(l.nr, 28) : -3.2, l.v.y);
      (l.x += l.v.x * dt), (l.y += l.v.y * dt), (l.z += l.v.z * dt);
      l.q!.premultiply(k.setFromEuler(e.set(l.snurr.x * dt, l.snurr.y * dt, l.snurr.z * dt)));
      const mark = blast ? 0.05 + 0.03 * rand(l.nr, 12) : l.hem[1];
      if (l.y > mark || l.v.y > 0) continue;
      // På vallen lägger det sig där det låg. På marken blir det kvar, men mossan sväljer det.
      l.vilar = true;
      if (!blast) (l.x = l.hem[0]), (l.y = l.hem[1]), (l.z = l.hem[2]), l.q!.copy(l.hq);
      else (l.y = mark), (l.s = l.z < -66.6 || l.z > -58.4 ? 0 : l.s), l.q!.setFromEuler(e.set((rand(l.nr, 13) - 0.5) * 0.5, rand(l.nr, 14) * 6.3, (rand(l.nr, 15) - 0.5) * 0.5));
    }
  });
  const ringar = (['skall', 'klibb'] as const).map((f, n) => vy.ring(bollar[n][2] + 0.32, f, 'klick', bollar[n][0], 0.05, bollar[n][1]));
  vy.uppdatera.push((t, dt) => ringar.forEach((r, n) => r.rita(t, dt, { visa: !vall.klar, nara: vall.vid(vy.v.med(n ? 'klibb' : 'skall')) === n })));
  return () => ute;
}
