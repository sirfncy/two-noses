import * as THREE from 'three';
import { TJOCK, type Hack, type HackLage, type LabyrintLage } from '../regler/labyrinten';
import { mjuk } from '../regler/skogsmorker';
import { hud, konturform, kontur, malatMaterial, slump, tiden } from './former';
import { fargaMed, rotform, tjocktlov, type G, type P3 } from './skogsform';
import { ihopLys, lys } from './skogsljus';
import { LJUSVAG, medLjus, vagor } from './skogsmorkret';
import type { Varldsvy } from './varldsvy';

/**
 * Häckarna i den levande labyrinten. Var och en är en rad bitar av boklöv som står på trädets rötter. Alla ritas i fem anrop, också de som rör sig. På långt håll är de grövre, utan kanter och skuggor.
 * En häck som ska röra sig darrar och får färg först. Sedan springer den på sina rötter in i häcken bredvid, eller sjunker ner i jorden.
 */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Längden och höjden på en bit, och hur djupt den sjunker. */
export const HOJD = 1.5;
const BIT = 1.75, DJUPT = 1.95;
/** Så långt bort det ritas i mörkret. Från luften syns hela labyrinten. */
const BORT = 30;
/** Närmare kameran än så här ritas häckarna med alla löv, kanter och skuggor: först medan ugglan landar, då bilden är som tyngst, och sedan inne i labyrinten, där skallet lyser upp dem långt bort. */
const NARA = [23, 29] as const;

/** Punkten på häckens yta vid vinkeln a: 0 är framsidan, en halv pi är ovansidan. */
const ytan = (a: number, k = 1): [y: number, z: number] => { const c = Math.cos(a), s = Math.sin(a), b = TJOCK / 2 - 0.05; return [0.1 + (HOJD - 0.1) * (0.5 + 0.5 * Math.sign(s) * Math.abs(s) ** 0.5), Math.sign(c) * Math.abs(c) ** 0.62 * b * k]; };
/** Kärnan: en rundad vall av mörka löv, och rötterna som den står på. */
function karna(grov = false): G {
  const c = new THREE.Color(), nere = new THREE.Color('#1c4650'), uppe = new THREE.Color('#2f7a6c'), us = grov ? [-0.54, -0.53, -0.4, 0.4, 0.53, 0.54] : [-0.54, -0.53, -0.49, -0.3, 0, 0.3, 0.49, 0.53, 0.54], M = grov ? 7 : 12;
  const vall = hud(us.map((u, i) => Array.from({ length: M }, (_, j): P3 => { const a = (j / M) * 2 * P, k = [0, 0.62][Math.min(i, us.length - 1 - i)] ?? 1, v = 1 + 0.1 * Math.sin(i * 2.3 + j * 1.9), [y, z] = ytan(a, v); return [u * BIT, 0.75 + (y * (0.96 + 0.07 * Math.sin(i * 1.7 + j)) - 0.75) * k, z * k]; })), true, false);
  const rot = (p: P3[], r: number, n: number) => lys(rotform(p, (t) => r * (0.75 + 0.5 * Math.sin(t * P)), { n: n > 2 ? 4 : 7, sidor: 4, fro: n, mossa: 0.2, ton: n % 2 ? '#8b9a9c' : '#a2a0b0' }), 0.4);
  const mitt = lys(fargaMed(vall, (_x, y) => c.copy(nere).lerp(uppe, klam(y / HOJD) ** 1.4)), 0.16);
  if (grov) return ihopLys([mitt]);
  return ihopLys([
    mitt,
    rot([[-0.95, -0.14, 0.42], [-0.6, 0.17, 0.54], [-0.1, 0.09, 0.6], [0.35, 0.2, 0.53], [0.95, -0.12, 0.44]], 0.085, 1), rot([[-0.95, -0.1, -0.44], [-0.4, 0.18, -0.54], [0.2, 0.08, -0.58], [0.95, -0.12, -0.42]], 0.08, 2),
    rot([[-0.42, 0.5, 0.3], [-0.5, 0.42, 0.56], [-0.56, 0.12, 0.7], [-0.54, -0.16, 0.76]], 0.06, 3), rot([[0.5, 0.46, 0.32], [0.58, 0.36, 0.56], [0.62, 0.1, 0.68], [0.66, -0.16, 0.74]], 0.055, 4),
  ]);
}
/** Löven, som ligger om varandra och pekar ut och neråt. Svarar med ovansidorna, som målas, och undersidorna, som bara behövs till konturen. */
function lovverk(N = 40, storre = 1, delar = 3, gavlar = true): [G, G] {
  const del: G[] = [], TON = ['#2f8576', '#43a183', '#5fbd8e', '#2c7480', '#86d09c', '#3a937e'], n = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), m = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    // Tätast ovanpå och på framsidorna, där kameran ser dem.
    const u = ((i * 0.618034 + 0.13) % 1) - 0.5, v = (i * 0.754877 + 0.3) % 1, a = -0.12 + v * (P + 0.24), [y, z] = ytan(a), [y1, z1] = ytan(a + 0.12), [y0, z0] = ytan(a - 0.12), l = (0.5 + slump(i, 1) * 0.2) * storre, vrid = (slump(i, 2) - 0.5) * 1.5;
    n.set(0, -(z1 - z0), y1 - y0).normalize();
    if (n.y * Math.sin(a) < 0 || n.z * Math.cos(a) < 0) n.negate();
    // Neråt längs sidan, och ut åt kanterna ovanpå.
    d.set(Math.sin(vrid), -Math.abs(Math.cos(a)) - 0.2, Math.cos(a) * 0.8 + (slump(i, 3) - 0.5) * 0.9);
    d.addScaledVector(n, -d.dot(n)).normalize();
    d.multiplyScalar(0.9).addScaledVector(n, 0.42).normalize();
    n.addScaledVector(d, -n.dot(d)).normalize();
    s.crossVectors(n, d);
    m.makeBasis(s, n, d).setPosition(u * BIT + d.x * l * 0.34, y + d.y * l * 0.34 + n.y * 0.02, z + d.z * l * 0.34 + n.z * 0.02);
    del.push(lys(tjocktlov(l, TON[(i * 5 + (y > 1.1 ? 2 : 0)) % 6], 0.16, 0.36, delar).applyMatrix4(m), 0.35 + 0.6 * slump(i, 4)));
  }
  // Gavlarna. Där häcken tar slut, vid öppningarna och på skivan, syns de. Mellan två bitar är de gömda.
  if (gavlar) for (const sida of [-1, 1]) for (let i = 0; i < 7; i++) {
    const l = 0.62 + slump(i, sida + 5) * 0.16, rad = i < 3 ? 0 : i < 5 ? 1 : 2;
    n.set(sida, 0, 0);
    d.set(sida * 0.42, -0.9, (slump(i, sida + 7) - 0.5) * 0.7).normalize();
    n.addScaledVector(d, -n.dot(d)).normalize();
    s.crossVectors(n, d);
    m.makeBasis(s, n, d).setPosition(sida * (0.52 - rad * 0.004) * BIT + d.x * l * 0.34, [0.62, 0.98, 1.34][rad] + d.y * l * 0.34, [[-0.3, 0.02, 0.32], [-0.17, 0.18], [-0.2, 0.2]][rad][i - [0, 3, 5][rad]] + d.z * l * 0.34);
    del.push(lys(tjocktlov(l, TON[(i * 5 + rad) % 6], 0.16, 0.36, delar).applyMatrix4(m), 0.35 + 0.6 * slump(i, sida + 9)));
  }
  const hel = konturform(ihopLys(del));
  return [halva(hel, false), halva(hel, true)];
}
/** Bara ovansidorna eller bara undersidorna av löven i en form av `tjocktlov`. */
export function halva(hel: G, under: boolean): G {
  const g = new THREE.BufferGeometry();
  for (const namn in hel.attributes) {
    const a = hel.attributes[namn] as THREE.BufferAttribute, n = a.itemSize * 3, ut: number[] = [];
    for (let t = 0; t < a.count / 3; t++) if (((t >> 1) % 2 === 0) === under) for (let k = 0; k < n; k++) ut.push(a.array[t * n + k]);
    g.setAttribute(namn, new THREE.Float32BufferAttribute(ut, a.itemSize));
  }
  return g;
}
/** `vaken` i varje bit säger hur mycket den lever. Den som sover är blågrå, och skallet rinner över kanterna på löven. */
const hackljus = medLjus(malatMaterial('hackljus', 'diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.52,.66,.8)+vec3(.004,.014,.028),diffuseColor.rgb*1.12,clamp(.3+vVak,0.,1.));', {
  // Den gemensamma målningen vet inte var en av många likadana saker står, så platsen skickas med här.
  huvud: `varying float vGlod,vVak;varying vec2 vPlats;\n#define vRum vPlats\n${LJUSVAG}`, uniformer: { vagor }, horn: ['attribute float glod,vaken;varying float vGlod,vVak;varying vec2 vPlats;\n', 'vGlod=glod;vVak=vaken;vPlats=(modelMatrix*instanceMatrix*vec4(position,1.)).xz;'],
}), 'vec2 sv=skallsken(vRum);outgoingLight=mix(outgoingLight,diffuseColor.rgb*(1.02+.2*akv)+vec3(.0,.05,.04),clamp(vGlod*vVak,0.,.92))+(diffuseColor.rgb*.3+vec3(.01,.09,.08))*sv.x*vGlod+vec3(.24,.7,.62)*sv.y*(.06+.5*vGlod);');

interface Bit { x: number; z: number; v: number; /** Hur utdragen den är, och hur hög. */ l: number; h: number; hack?: HackLage; /** Var längs häcken den sitter, från 0 till 1. */ u: number; ring?: number; n: number; vak: number }

/** `sankt` svarar hur långt häckarna har sjunkit på en plats när trädet har vaknat, från 0 till 1. */
export function hackarna(vy: Varldsvy, lab: LabyrintLage, sankt: (x: number, z: number) => number, uppifran: () => boolean, guld: (x: number, z: number) => number) {
  const { d } = lab, bitar: Bit[] = [];
  const dela = ({ a, b }: Hack, hack?: HackLage) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ut = L + 0.5, N = Math.max(1, Math.round(ut / BIT)), v = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    for (let k = 0; k < N; k++) {
      const u = (k + 0.5) / N, f = (u * ut - 0.25) / L, n = bitar.length;
      bitar.push({ x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, v: v + (slump(n, 1) < 0.5 ? P : 0), l: (ut / N / BIT) * 1.05, h: 0.95 + slump(n, 2) * 0.13, hack, u, n, vak: 0 });
    }
  };
  d.fasta.forEach((q) => dela(q));
  Object.values(lab.hack).forEach((q) => dela(q.d, q));
  for (let k = 0; k < d.skiva.bitar; k++) bitar.push({ x: 0, z: 0, v: 0, l: 0.9, h: 0.92 + slump(k, 3) * 0.1, ring: k, u: 0, n: 500 + k, vak: 0 });

  /** Allt som delar på samma platser. */
  interface Lager { m: THREE.InstancedMesh[]; vak: THREE.InstancedBufferAttribute; n: number }
  const M = bitar.length, g = new THREE.Group(), lager = (): Lager => ({ m: [], vak: new THREE.InstancedBufferAttribute(new Float32Array(M), 1), n: 0 }), nara = lager(), fjarran = lager();
  const lagg = (l: Lager, form: G, material: THREE.Material, skugga = false) => {
    const m = new THREE.InstancedMesh(form, material, M);
    if (l.m.length) m.instanceMatrix = l.m[0].instanceMatrix;
    form.setAttribute('vaken', l.vak);
    m.frustumCulled = false;
    m.castShadow = skugga;
    m.receiveShadow = true;
    // Buskarna får sin plats först när hundarna är i närheten.
    m.count = 0;
    l.m.push(m);
    g.add(m);
  };
  const kropp = konturform(karna()), [over, under] = lovverk();
  lagg(nara, kropp, hackljus);
  // Skuggan kommer från en enkel vall, och kanten syns på löven. Själva kärnan är gömd under dem.
  const skuggvall = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  lagg(nara, karna(true), skuggvall, true);
  lagg(nara, over, hackljus);
  lagg(nara, under, kontur(0.026));
  const grova = lovverk(18, 1.45, 2, false)[0];
  grova.deleteAttribute('kontur');
  lagg(fjarran, ihopLys([karna(true), grova]), hackljus);
  vy.rot.add(g);
  const o = new THREE.Object3D(), syns = new THREE.Frustum(), runt = new THREE.Sphere(new THREE.Vector3(), 2.6);
  /** Ritas när kameran står på sin plats, så att bara det som syns kostar något. Marginalen är till för skuggorna. */
  return (kam: THREE.Camera, dt: number) => {
    const [a, b] = vy.v.hundar, z = (a.z + b.z) / 2, t = tiden.value, langt = uppifran(), bort = langt ? 100 : BORT;
    if (z - bort > d.fran || z < d.till - 60) return void (g.visible = false);
    kam.updateMatrixWorld();
    syns.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse.copy(kam.matrixWorld).invert()));
    nara.n = fjarran.n = 0;
    const grans = NARA[z < d.fran - 6 ? 1 : 0];
    for (const q of bitar) {
      let { x, z: pz, v } = q, y = 0, hojd = q.h, rull = 0, vill = 0;
      const { hack } = q;
      if (q.ring !== undefined) {
        const s = lab.skiva, w = s.vinkel + s.bit(q.ring);
        (x = d.skiva.x + Math.sin(w) * d.skiva.ring), (pz = d.skiva.z + Math.cos(w) * d.skiva.ring), (v = w);
        // Den sida som vetter mot kameran är lägre, så att tassen på skivan syns bakom den.
        hojd *= 1 - 0.42 * klam(Math.cos(w)) ** 2;
        vill = s.vrider >= 0 ? 0.85 : s.darrar > 0 ? 0.6 + 0.3 * Math.sin(t * 9 + q.n) : 0;
        if (s.darrar > 0) rull = Math.sin(t * 40 + q.n * 3) * 0.03;
        if (s.vrider >= 0) y = Math.abs(Math.sin(t * 11 + q.n * 1.9)) * 0.06;
      }
      if (hack) {
        const { undan } = hack.d, skakar = hack.darrar > 0;
        if (!skakar && !hack.mal && hack.uppe <= 0) continue;
        // En lång häck reser sig bit för bit, som en våg.
        const lang = hack.block.b > 8, e = lang ? klam(hack.uppe * 1.8 - 0.8 * (hack.mal ? q.u : 1 - q.u)) : hack.uppe, f = mjuk(e);
        vill = skakar ? 0.72 + 0.28 * Math.sin(t * 9 + q.n) : hack.uppe !== hack.mal ? 1 : Math.exp(-hack.tid * 0.9);
        if (skakar) (rull = Math.sin(t * 43 + q.n * 3) * 0.045), (x += Math.sin(t * 37 + q.n) * 0.03), (pz += Math.cos(t * 41 + q.n) * 0.03);
        if (undan) (x += undan[0] * (1 - f)), (pz += undan[1] * (1 - f)), (y = e > 0 && e < 1 ? Math.abs(Math.sin(e * P * 3 + q.n)) * 0.09 : 0), (rull += e > 0 && e < 1 ? Math.sin(e * P * 6 + q.n) * 0.05 : 0);
        // De nya löven sticker upp ur jorden redan när den darrar, och står kvar där tills resten av häcken hinner ikapp dem.
        else y = Math.max(-DJUPT * (1 - f - (e > 0.6 && e < 1 ? Math.sin((e - 0.6) * 2.5 * P) * 0.05 : 0)), hack.mal ? -DJUPT + 0.42 * mjuk(1 - Math.max(0, hack.darrar)) : -99);
      }
      runt.center.set(x, 0.75, pz);
      if (pz < z - bort || !syns.intersectsSphere(runt)) continue;
      q.vak += (vill - q.vak) * Math.min(1, dt * 7);
      // Kvar blir en låg rabatt av löv, som blommorna står i.
      const s = sankt(x, pz);
      o.position.set(x, y - s * 1.24, pz);
      o.rotation.set(0, v, rull);
      o.scale.set(q.l, hojd, 1);
      o.updateMatrix();
      const l = kam.position.distanceTo(o.position) > grans ? fjarran : nara;
      l.m[0].setMatrixAt(l.n, o.matrix);
      l.vak.setX(l.n++, Math.max(q.vak, 0.8 * guld(x, pz), Math.min(1, s * 3)));
    }
    for (const l of [nara, fjarran]) {
      for (const q of l.m) (q.count = l.n), (q.visible = l.n > 0);
      l.m[0].instanceMatrix.needsUpdate = l.vak.needsUpdate = true;
    }
    g.visible = nara.n + fjarran.n > 0;
  };
}
