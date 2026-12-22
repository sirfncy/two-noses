import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Havet } from '../regler/havet';
import type { Bubblor } from './bubblor';
import { boll, farga, kantad, pa, ror, sak, slump, stra, svarv, vajande } from './former';
import { ihav, samman } from './havsfarg';
import type { Sandmoln } from './sandmoln';
import type { Slangvy } from './slangvy';
import type { Varldsvy } from './varldsvy';

/** Hyssen i havet: blåsfisken, krabban som liftar på slangen och tångperuken. */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, { sin, cos } = Math, mjuk = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
const oga = (x: number, y: number, z: number, r: number, ut: number) => [pa(boll(r, '#fffdf4', 11), x, y, z), pa(boll(r * 0.62, '#17151a', 9), x + ut * r * 0.3, y, z + r * 0.52), pa(boll(r * 0.2, '#fff', 5), x + ut * r * 0.3 + r * 0.22, y + r * 0.26, z + r * 1.02)].map((g) => kantad(g, 0));

/** Blåsfisken: vanligtvis liten och platt med taggarna nere. Skrämd blir den en boll med taggarna ut, och till slut far den iväg som en ballong. */
function blasfisken(vy: Varldsvy, hav: Havet, bubblor: Bubblor, nr: number) {
  const q = hav.revet.hyss!, [x, y, z] = q.plan.blasfiskar[nr], c = new THREE.Color(), g = vy.lagg(new THREE.Group(), x, y, z), inre = new THREE.Group();
  g.add(inre);
  const farg = (_x: number, h: number, d: number) => c.set(h < -0.18 ? '#fff6dc' : brus(_x * 4.2 + nr, h * 4.2, d * 4.2) > 0.6 ? '#c4722a' : '#ffbf3a');
  const boll_ = ihav(sak(farga(new THREE.SphereGeometry(1, 26, 18), farg), 0.04), 0.04);
  const taggar = ihav(sak(samman(Array.from({ length: 44 }, (_, i) => {
    const h = 1 - (2 * (i + 0.5)) / 44, a = i * 2.39996, r = Math.sqrt(1 - h * h), n = new THREE.Vector3(cos(a) * r, h, sin(a) * r);
    return n.z > 0.72 ? null : farga(new THREE.ConeGeometry(0.075, 0.36, 5).translate(0, 0.14, 0), '#fff3cf').applyMatrix4(new THREE.Matrix4().compose(n.clone().multiplyScalar(0.98), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), new THREE.Vector3(1, 1, 1)));
  }).filter((q_): q_ is G => !!q_)), 0.03), 0.03);
  const ansikte = ihav(sak(samman([...oga(-0.4, 0.28, 0.82, 0.21, -1), ...oga(0.4, 0.28, 0.82, 0.21, 1), kantad(pa(farga(new THREE.TorusGeometry(0.13, 0.065, 7, 14), '#ff8a6b'), 0, -0.1, 1.0), 0.02), ...[-1, 1].map((s) => kantad(pa(boll(0.13, '#ff9d8a', 8), s * 0.58, 0.0, 0.8, [0, s * 0.6, 0], [1, 0.65, 0.3]), 0))]), 0.03), 0.03);
  const fena = (l: number, b: number) => { const f = new THREE.SphereGeometry(0.5, 10, 7).scale(l, 0.09, b).translate(l * 0.45, 0, 0); return farga(f, (u) => (Math.floor(u * 9) % 2 ? '#ffd76a' : '#f0982f')); };
  const fenor = [-1, 1].map((s) => { const m = ihav(sak(fena(0.62, 0.5), 0.025), 0.025), h = new THREE.Group(); h.position.set(s * 0.86, -0.02, 0.05); if (s < 0) m.rotation.y = P; h.add(m); inre.add(h); return h; }), stjart = ihav(sak(fena(0.7, 0.62), 0.025), 0.025), stj = new THREE.Group();
  stjart.rotation.set(P / 2, P / 2, 0, 'YXZ');
  stj.position.z = -0.92;
  stj.add(stjart);
  inre.add(boll_, taggar, ansikte, stj);
  const plats = new THREE.Vector3(x, y, z), forr = plats.clone();
  let kurs = 0;
  vy.uppdatera.push((t, dt) => {
    if (!g.visible && q.blas[nr] > 7) return;
    const f = q.blas[nr], upp = f < 2.7 ? mjuk(f / 0.22) * (1 + 0.14 * Math.exp(-f * 4) * sin(f * 24)) : Math.max(0, 1 - (f - 2.7) / 1.7), rymmer = f > 2.7 && f < 4.6;
    // Lugn: simmar i en liten åtta. Uppblåst: stiger som en ballong. Sedan pyser luften ut och den far runt.
    if (f < 2.7) plats.set(forr.x + sin(f * 3) * 0.02, plats.y + dt * (0.35 + 0.65 * Math.min(1, f)), forr.z);
    else if (rymmer) {
      const s = (f - 2.7) / 1.9, a = s * 15 + nr;
      plats.set(x + cos(a) * 2.4 * (1 - s), y + 2.2 * (1 - s) + sin(a * 1.7) * 0.8 * (1 - s), z + sin(a) * 2 * (1 - s));
      if (Math.random() < 0.75) bubblor.ny(plats.x, plats.y, plats.z, 0.06 + Math.random() * 0.12, 0.8);
    } else plats.lerp(new THREE.Vector3(x + sin(t * 0.5 + nr) * 0.9, y + sin(t * 0.8) * 0.25, z + sin(t + nr) * 0.4), Math.min(1, dt * 2.5));
    const vx = plats.x - forr.x, vz = plats.z - forr.z;
    if (rymmer) kurs = Math.atan2(vx, vz);
    else kurs += (Math.atan2(sin(0.35 * sin(t * 0.5) - kurs), cos(0.35 * sin(t * 0.5) - kurs))) * Math.min(1, dt * 5);
    forr.copy(plats);
    g.position.copy(plats);
    g.rotation.set(rymmer ? sin(f * 14) * 0.5 : 0, kurs, rymmer ? sin(f * 11) * 0.9 : sin(t * 1.4) * 0.05);
    const s = 0.42 + 0.62 * upp;
    inre.scale.set(s * (0.88 + 0.14 * upp), s * (0.78 + 0.24 * upp), s);
    taggar.scale.setScalar(0.72 + 0.28 * upp);
    ansikte.scale.set(1, 1, 1);
    ansikte.position.z = 0.02;
    fenor.forEach((h, i) => (h.rotation.z = (i ? 1 : -1) * (0.2 + sin(t * (f < 2.7 ? 30 : 9)) * 0.5)));
    stj.rotation.y = sin(t * (f < 2.7 ? 26 : 7)) * 0.5;
  });
}

/** Eremitkrabban: en randig snäcka med skaft-ögon och två klor. Den klappar med klorna när den åker. */
function krabban(vy: Varldsvy, hav: Havet, bubblor: Bubblor, moln: Sandmoln, nr: number, slang: () => Slangvy | null) {
  const q = hav.revet.hyss!.krabbor[nr], { x, z } = q.p, g = vy.lagg(new THREE.Group(), x, 0.42, z), SKAL = '#ff8a5c', c = new THREE.Color();
  // Spiralen: ett rör som blir smalare för varje varv, med en ljus rand längs med.
  const varv = Array.from({ length: 34 }, (_, i): [P3, number] => { const f = i / 33, a = f * 4.6 * P, r = 0.3 * (1 - f) ** 0.9; return [[cos(a) * r - 0.02, 0.3 + f * 0.3 + sin(a) * r * 0.9, -0.1 - f * 0.36], 0.3 * (1 - f * 0.93)]; });
  const spiral = samman(varv.slice(0, -1).map(([p, r], i) => pa(boll(r, i % 4 < 2 ? '#fff0d6' : ['#7fb7f0', '#ffb03b'][nr % 2], 9), ...p)));
  const kropp = samman([spiral, ...[
    pa(boll(0.24, SKAL, 10), 0, 0.14, 0.24, [0, 0, 0], [1.1, 0.8, 1]), ...[-1, 1].flatMap((s) => [ror([[s * 0.1, 0.24, 0.36], [s * 0.13, 0.42, 0.42], [s * 0.14, 0.54, 0.44]], 0.028, SKAL, 5, 6), ...oga(s * 0.14, 0.6, 0.45, 0.095, s * 0.3)]),
    ...[-1, 1].flatMap((s) => [0.1, 0.24].map((d, i) => ror([[s * 0.18, 0.1, d], [s * 0.42, 0.18, d + 0.06 * i], [s * 0.54, -0.06, d + 0.1 * i]], 0.045, SKAL, 6, 6))), kantad(ror([[-0.06, 0.1, 0.46], [0, 0.07, 0.475], [0.06, 0.1, 0.46]], 0.014, '#7d2b1c', 4, 4), 0),
  ]]);
  const klo = () => samman([ror([[0, 0, 0], [0.1, 0.05, 0.12], [0.12, 0.16, 0.22]], 0.05, SKAL, 6, 6), pa(boll(0.13, SKAL, 9), 0.12, 0.24, 0.28, [0.4, 0, 0], [0.8, 1.25, 0.8]), pa(boll(0.07, (_x, y) => c.set(y > 0.03 ? '#fff0d6' : SKAL), 7), 0.17, 0.42, 0.31, [0, 0, -0.3], [0.7, 1.7, 0.7]), pa(boll(0.055, (_x, y) => c.set(y > 0.02 ? '#fff0d6' : SKAL), 6), 0.05, 0.4, 0.3, [0, 0, 0.35], [0.7, 1.7, 0.7])]);
  const inre = new THREE.Group(), klor = [-1, 1].map((s) => { const h = new THREE.Group(), form = klo(); if (s < 0) { const p = form.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i)); for (const a of [p, form.attributes.color]) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < 3; k++) { const v = a.getComponent(i, k); a.setComponent(i, k, a.getComponent(i + 1, k)); a.setComponent(i + 1, k, v); } form.computeVertexNormals(); } h.position.set(s * 0.2, 0.12, 0.34); h.add(ihav(sak(form, 0.022), 0.022)); inre.add(h); return h; });
  inre.add(ihav(sak(kropp, 0.024), 0.024));
  g.add(inre);
  inre.scale.setScalar(1.25);
  vy.lagg(ihav(sak(samman([svarv([[0.85, -0.1], [0.8, 0.12], [0.62, 0.32], [0.3, 0.4], [0, 0.42]], (a, y, d) => c.set(brus(a * 3, y * 3, d * 3) > 0.55 ? '#a79ccc' : '#8b7bb0'), 14)]), 0.045), 0.045), x, 0, z);
  const plats = new THREE.Vector3(x, 0.42, z), fran = new THREE.Vector3(), mal = new THREE.Vector3();
  let fore = q.lage, liv = 0;
  vy.uppdatera.push((t, dt) => {
    const s = slang();
    g.visible = q.lage === 'aker' || Math.abs(vy.v.hundar[0].z - z) < 45;
    if (!g.visible) return;
    if (q.lage !== fore) {
      fore = q.lage;
      fran.copy(plats);
      if (q.lage === 'aker') bubblor.moln(x, 0.8, z, 14, 0.12, 1.6);
      if (q.lage === 'sitter') moln.runt(x, 0.35, z, 7, 1.1, 0.4);
    }
    const nara = Math.min(...vy.v.hundar.map((h) => Math.hypot(h.x - x, h.z - z))), aker = q.lage === 'aker';
    liv += ((aker ? 1 : nara < 7 ? 0.45 : 0) - liv) * Math.min(1, dt * 6);
    let lut = 0, vrid = sin(t * 0.7) * 0.3, skala = 1;
    if (aker && s) {
      // Upp på delningen, där den sitter och dinglar med klorna i luften.
      const f = mjuk(q.tid / 0.55);
      mal.copy(s.delning).add(new THREE.Vector3(0, 0.34, 0.12));
      plats.lerpVectors(fran, mal, f);
      plats.y += sin(f * P) * 1.1;
      lut = sin(t * 3.1) * 0.16;
      vrid = sin(t * 1.3) * 0.5;
    } else if (q.lage === 'hem') {
      // Sjunker ner under en bubbla som fallskärm, och gräver sig hem genom sanden.
      const f = q.tid / 1.7;
      plats.set(fran.x + sin(q.tid * 3) * 0.5, Math.max(-0.7, fran.y - (fran.y + 0.7) * f * f), fran.z);
      lut = sin(q.tid * 4) * 0.35;
      skala = plats.y <= -0.69 ? 0 : 1;
    } else {
      const f = mjuk((q.tid - 0.1) / 0.6);
      plats.set(x, 0.42 - (1 - f) * 0.9 + Math.abs(sin(t * 5)) * 0.03 * liv, z);
    }
    g.position.copy(plats);
    inre.rotation.set(0, vrid, lut);
    inre.scale.setScalar(1.25 * skala);
    // Klorna vinkar och klapprar.
    klor.forEach((h, i) => h.rotation.set(-0.25 - liv * 0.5, 0, (i ? -1 : 1) * (liv * 0.5 * (0.5 + 0.5 * sin(t * (aker ? 13 : 7) + (aker ? 0 : i * 2))) - 0.1)));
  });
}

/** Tångruskan på botten, och peruken på den hjälm som simmar igenom den. */
function tangen(vy: Varldsvy, hav: Havet, bubblor: Bubblor, slang: () => Slangvy | null) {
  const q = hav.revet.hyss!, TANG = ['#3fae7a', '#66c98a', '#c9b23a'], ljus = new THREE.Color('#e4f59a');
  const ruska = (n: number, h: number, ut: number) => samman(Array.from({ length: n }, (_, i) => { const a = i * 2.4, l = h * (0.6 + slump(i, n) * 0.5); return pa(vajande(stra(l, ut * (0.5 + slump(i, 3)), TANG[i % 3], 0.1, ljus, [4, 5]), l, 0.14), cos(a) * 0.16 * Math.sqrt(i / 3), 0, sin(a) * 0.16 * Math.sqrt(i / 3), [0, -a, 0]); }));
  q.plan.tang.forEach(({ x, z }) => vy.lagg(ihav(sak(ruska(26, 1.5, 0.5), 0.028), 0.028), x, -0.03, z));
  // Peruken: lugg som hänger ner runt glaset.
  const har = Array.from({ length: 30 }, (_, i) => {
    const a = i * 2.39996, ut = 0.25 + 0.75 * Math.sqrt(i / 30), l = 0.75 + slump(i, 5) * 0.5, p: P3[] = [[0, 0.12, 0], [cos(a) * 0.34 * ut, 0.2, sin(a) * 0.34 * ut], [cos(a) * 0.72 * ut, 0.02, sin(a) * 0.72 * ut], [cos(a) * 0.86 * ut, -l * 0.55, sin(a) * 0.86 * ut], [cos(a + 0.2) * 0.84 * ut, -l, sin(a + 0.2) * 0.84 * ut]];
    return ror(p, 0.05, (_x, y) => new THREE.Color(TANG[i % 3]).lerp(ljus, Math.max(0, -y) * 0.6), 9, 5);
  });
  const peruker = [0, 1].map(() => { const g = new THREE.Group(), m = ihav(sak(samman(har.map((h) => h.clone())), 0.03), 0.03); g.add(m); g.visible = false; return g; });
  let klart = false;
  const pa_ = [0, 0], fore = [0, 0];
  vy.uppdatera.push((t, dt) => {
    const s = slang();
    if (!s) return;
    if (!klart) (klart = true), peruker.forEach((g, i) => s.hjalmar[i].mun.add(g));
    peruker.forEach((g, i) => {
      const mal = q.peruk[i] > 0.35 ? 1 : 0;
      pa_[i] += (mal - pa_[i]) * Math.min(1, dt * (mal ? 11 : 7));
      if (fore[i] > 0 && q.peruk[i] <= 0) bubblor.moln(vy.v.hundar[i].x, vy.v.hundar[i].y + 1.6, vy.v.hundar[i].z, 8, 0.1, 1);
      fore[i] = q.peruk[i];
      g.visible = pa_[i] > 0.03;
      const h = vy.v.hundar[i], fart = Math.min(1, Math.hypot(h.vx, h.vz) / 5);
      g.scale.setScalar(pa_[i] * (1 + 0.12 * Math.sin(pa_[i] * P)));
      // Håret släpar efter i vattnet.
      g.rotation.set(-0.5 * fart + sin(t * 2.6 + i) * 0.07, 0, sin(t * 2.1 + i * 2) * 0.09);
      g.position.set(0, 0.1 + (1 - pa_[i]) * 0.8, 0);
    });
  });
}

export function hyssen(vy: Varldsvy, hav: Havet, bubblor: Bubblor, moln: Sandmoln, slang: () => Slangvy | null) {
  const { hyss } = hav.revet;
  if (!hyss) return;
  hyss.blas.forEach((_, i) => blasfisken(vy, hav, bubblor, i));
  hyss.krabbor.forEach((_, i) => krabban(vy, hav, bubblor, moln, i, slang));
  tangen(vy, hav, bubblor, slang);
}
