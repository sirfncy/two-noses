import * as THREE from 'three';
import type { PortLage } from '../regler/varld';
import { boll, cyl, ihop, lada, pa, ring, sak, slump, stra, utanSkugga } from './former';
import { manga } from './gardsdjur';
import { Repen } from './slang';
import { platta } from './vattning';
import type { Varldsvy } from './varldsvy';

/**
 * Dörrarna som öppnas av en platta, och repen som gör det.
 * Från plattan går ett rep upp till en trissa vid dörren. Den som står på plattan drar i repet, och släpps det går dörren igen.
 */
const P = Math.PI, GULD = '#ffd257', STRAN = ['#4da63a', '#6fc045', '#3f9a3c'], STOLPE = '#8a5a34';
const PLANK = ['#e58d5f', '#d9774a'], BRADA = '#b75f38';
const mot = (fran: number, till: number, k: number) => fran + (till - fran) * Math.min(1, k);
type V = THREE.Vector3;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** En trissa som repet löper över. */
const trissa = (x: number, y: number, z: number, vrid = 0) => [pa(ring(0.17, 0.06, '#c99a5b'), x, y, z, [0, vrid, 0]), pa(cyl(0.09, 0.09, 0.2, GULD, 10), x, y, z, [P / 2, 0, vrid])];

/** Allt som ett rep behöver veta: öglan vid plattan, och resten av vägen fram till dörren. */
interface Lina { fast: V; vag: () => V[][]; q: PortLage; slak: number }

export function dorrarna(vy: Varldsvy) {
  const { portar } = vy.v;
  if (!portar.length) return;
  const linor = portar.map((q) => (q.p.block.topp < 3 ? luckan(vy, q) : dorren(vy, q))), rep = new Repen(60);
  const z = portar.flatMap((q) => [q.p.block.z, q.p.knapp.z]), mitt = (Math.min(...z) + Math.max(...z)) / 2;
  vy.rot.add(rep.g);
  vy.bitar.push({ g: rep.g, z: mitt, d: Math.max(...z) - Math.min(...z) + 8 });
  vy.uppdatera.push((_, dt) => {
    if (!rep.g.visible) return;
    rep.borja();
    for (const l of linor) {
      // Repet hänger löst tills någon står på plattan, och då spänns det.
      l.slak = mot(l.slak, l.q.oppen ? 0.02 : 0.42, dt * (l.q.oppen ? 22 : 5));
      const [forst, ...resten] = l.vag();
      rep.lagg(l.fast, forst[0], l.slak);
      for (const bit of [forst, ...resten]) for (let i = 1; i < bit.length; i++) rep.lagg(bit[i - 1], bit[i], 0);
    }
    rep.klar();
  });
}

/** Plattan sjunker när någon står på den, och bredvid sitter öglan som repet är knutet i. Svaret är knuten överst i ringen, som följer med ner. */
function plattan(vy: Varldsvy, q: PortLage, till: V): V {
  const { knapp } = q.p, dit = Math.atan2(till.z - knapp.z, till.x - knapp.x), fast = v3(knapp.x + Math.cos(dit) * (knapp.r + 0.32), 0.24, knapp.z + Math.sin(dit) * (knapp.r + 0.32));
  const skiva = vy.lagg(platta(knapp.r, knapp.vem), knapp.x, 0.1, knapp.z), ogla = vy.lagg(utanSkugga(sak(ihop([pa(ring(0.2, 0.065, STOLPE), 0, 0.08, 0, [0, -dit, 0]), pa(cyl(0.26, 0.34, 0.18, '#a5763f', 12), 0, -0.1, 0)]), 0.03)), fast.x, fast.y - 0.02, fast.z);
  const knut = v3(fast.x + Math.cos(dit) * 0.14, ogla.position.y + 0.22, fast.z + Math.sin(dit) * 0.14);
  vy.uppdatera.push((_, dt) => {
    skiva.position.y = mot(skiva.position.y, q.tryckt ? 0 : 0.1, dt * 15);
    ogla.position.y = mot(ogla.position.y, fast.y - 0.02 - (q.tryckt ? 0.07 : 0), dt * 15);
    knut.y = ogla.position.y + 0.22;
  });
  return knut;
}
/** Hur öppen den är, 0–1. Den slår upp med lite fjädring. */
function fjader(q: PortLage, styv: number) {
  let oppen = q.oppen ? 1 : 0, fart = 0;
  return (dt: number) => {
    fart += ((q.oppen ? 1 : 0) - oppen) * styv * dt;
    fart *= Math.exp(-dt * 11);
    return (oppen += fart * dt);
  };
}

/** En dörr med två halvor mellan stolpar. Från varje stolpe sticker en arm ut med en trissa, och repen drar upp halvorna mot dem. Öppen står dörren kvar längs sidorna. */
function dorren(vy: Varldsvy, q: PortLage): Lina {
  const { block: k, knapp } = q.p, H = 3.3, B = k.b / 2, X = B + 0.16, ARM = 1.95, g = vy.lagg(new THREE.Group(), k.x, 0, k.z), n = 3, br = B / n;
  vy.bitar.at(-1)!.d = 8;
  // Båda halvorna är samma form, den högra vänd ett halvt varv. Plankorna är högst mot mitten, med två tvärbrädor och ett runt guldhandtag. Överst sitter öglan för repet.
  const blad = manga(vy, ihop([
    ...Array.from({ length: n }, (_, i) => { const h = H * (0.84 + (0.16 * (i + 1)) / n); return pa(lada(br - 0.05, h, 0.16, PLANK[i % 2], 0.06), (i + 0.5) * br, h / 2 + 0.06, 0); }),
    ...[0.24, 0.66].flatMap((y) => [-1, 1].map((f) => pa(lada(B - 0.12, 0.2, 0.08, BRADA, 0.03), B / 2, H * y, f * 0.11))),
    ...[-1, 1].flatMap((f) => [pa(boll(0.14, GULD, 10), B - 0.24, H * 0.46, f * 0.2), pa(ring(0.1, 0.035, GULD), B - 0.2, H - 0.14, f * 0.14, [0, P / 2, 0])]),
  ]), 2, 0.045), o = new THREE.Object3D();
  blad.m.frustumCulled = blad.k.frustumCulled = false;
  g.add(blad.m, blad.k);
  // Stolparna står kvar, med gräs som växer tätt intill dem.
  g.add(sak(ihop([-1, 1].flatMap((s) => [
    pa(cyl(0.2, 0.24, H + 0.35, STOLPE, 12), s * X, (H + 0.35) / 2, 0), pa(boll(0.3, GULD, 14), s * X, H + 0.5, 0),
    pa(lada(0.17, 0.2, ARM + 0.1, '#a5763f', 0.05), s * X, H + 0.2, -ARM / 2), pa(lada(0.13, 0.13, 0.95, '#a5763f', 0.04), s * X, H - 0.16, -0.4, [P / 4, 0, 0]), ...trissa(s * X, H - 0.05, -ARM + 0.14, P / 4),
    ...Array.from({ length: 9 }, (_, i) => pa(stra(1.3 + slump(i, s + k.x) * 1.5, s * (0.15 + slump(i, 3) * 0.6), STRAN[i % 3], 0.2), s * (B + 0.42 + (i % 3) * 0.34), -0.1, 0.5 - i * 0.13)),
  ])), 0.05));
  const trissor = [-1, 1].map((s) => v3(k.x + s * X, H - 0.05, k.z - ARM + 0.14)), nara = knapp.x < k.x ? 0 : 1, fast = plattan(vy, q, trissor[nara]), oppna = fjader(q, 90);
  const horn = [v3(0, 0, 0), v3(0, 0, 0)];
  vy.uppdatera.push((_, dt) => {
    const oppen = oppna(dt);
    [-1, 1].forEach((s, i) => {
      const a = -s * oppen * 1.75, ut = -s * (B - 0.2);
      o.position.x = s * B;
      o.rotation.y = a + (s > 0 ? P : 0);
      o.updateMatrix();
      blad.m.setMatrixAt(i, o.matrix);
      horn[i].set(k.x + s * B + Math.cos(a) * ut - Math.sin(a) * 0.14, H - 0.14, k.z - Math.sin(a) * ut - Math.cos(a) * 0.14);
    });
    blad.m.instanceMatrix.needsUpdate = true;
  });
  return { fast, q, slak: q.oppen ? 0.02 : 0.42, vag: () => [[trissor[nara], horn[nara]], [trissor[nara], trissor[1 - nara], horn[1 - nara]]] };
}

/** Den lilla luckan framför hålet i en stubbe. Repet går över två trissor ovanpå stubben och drar upp den. */
function luckan(vy: Varldsvy, q: PortLage): Lina {
  const { block: k, knapp } = q.p, B = k.b / 2, H = 1.32, LYFT = 0.98, TOPP = 2.95, g = vy.lagg(new THREE.Group(), k.x, 0, k.z), n = 4, br = k.b / n, s = knapp.x < k.x ? -1 : 1;
  vy.bitar.at(-1)!.d = 8;
  const lucka = sak(ihop([
    ...Array.from({ length: n }, (_, i) => { const h = H * (0.92 + 0.08 * Math.sin(((i + 0.5) / n) * P)); return pa(lada(br - 0.04, h, 0.13, PLANK[i % 2], 0.05), (i + 0.5) * br - B, h / 2 + 0.05, 0); }),
    ...[0.26, 0.74].map((y) => pa(lada(k.b - 0.1, 0.17, 0.07, BRADA, 0.03), 0, H * y, 0.09)), pa(ring(0.1, 0.035, GULD), 0, H + 0.12, 0),
  ]), 0.04);
  lucka.position.z = 0.28;
  // Ställningen växer upp ur stubbens kant.
  g.add(lucka, sak(ihop([
    ...[-1, 1].map((e) => pa(cyl(0.1, 0.13, TOPP - 1.3, STOLPE, 10), e * 0.72, (TOPP + 1.3) / 2, -0.12)), ...[-1, 1].map((e) => pa(boll(0.15, GULD, 10), e * 0.72, TOPP + 0.1, -0.12)),
    pa(lada(1.9, 0.17, 0.17, '#a5763f', 0.05), s * 0.12, TOPP - 0.1, 0.02), ...trissa(0, TOPP - 0.3, 0.24), ...trissa(s * 1.02, TOPP - 0.3, 0.24),
  ]), 0.045));
  const mitten = v3(k.x, TOPP - 0.2, k.z + 0.28), sidan = v3(k.x + s * 1.02, TOPP - 0.2, k.z + 0.28), fast = plattan(vy, q, sidan), oppna = fjader(q, 70), krok = v3(k.x, 0, k.z + 0.28);
  vy.uppdatera.push((_, dt) => {
    lucka.position.y = Math.max(0, oppna(dt)) * LYFT;
    krok.y = lucka.position.y + H + 0.18;
  });
  return { fast, q, slak: q.oppen ? 0.02 : 0.42, vag: () => [[sidan, mitten, krok]] };
}
