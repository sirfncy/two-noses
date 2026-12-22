import * as THREE from 'three';
import type { Hinder, Humla } from '../regler/bana';
import { blomform, boll, farga, ihop, pa, ror, sak, slump } from './former';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, GRON = ['#4da63a', '#6fc045', '#3f9a3c', '#83cc52'], GULD = '#ffd257', KLASAR = ['#b48cf2', '#cbaaff', '#ff9ec4', '#a57be8'];
export const solros = (x: number, z: number, topp: number, i: number, s = 1) => [pa(blomform(topp + 3, 2.1 * s, '#ffcb2e', '#6b4226', 16), x, -3, z, [0, (slump(i, 5) - 0.5) * 0.5, 0])];

/** En öppen blomma som vänder sig mot kameran. */
function blomma(r: number, f: string, mitt = '#ffb52e'): G {
  return ihop([...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * P * 2 + 0.3; return pa(boll(r * 0.5, f, 7), Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, 0, [0, 0, a], [1.05, 0.72, 0.35]); }), pa(boll(r * 0.32, mitt, 7), 0, 0, r * 0.12, [0, 0, 0], [1, 1, 0.6])]);
}
/** Tre löv i en solfjäder, platta mot kameran. a är riktningen de pekar åt. */
const knippe = (x: number, y: number, l: number, a: number, nr: number) => [-0.8, 0.8, 0].map((v, i): G => pa(boll((l * (i < 2 ? 0.84 : 1)) / 2, GRON[(nr + i) % 4], 7), x + Math.cos(a + v) * l * 0.44, y + Math.sin(a + v) * l * 0.44, FRAM + (i < 2 ? 0 : 0.09), [0, 0, a + v], [1, 0.52, 0.24]));
/** DJUPT är hur långt under vattenytan buskarna fortsätter, TAK hur högt de som hänger når och FRAM var framsidan ligger. */
const STEG = 0.36, VATTEN = -1.15, DJUPT = 0.5, TAK = 20, FRAM = 1.18;
const steg = (a: number, b: number, langd = STEG) => { const n = Math.max(2, Math.round(Math.abs(b - a) / langd)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
type P2 = [number, number];
/** Gör en slät bana bulig som kanten på en rund buske. Bulorna går aldrig utanför banan, som ska gå medsols. */
function bulig(bana: THREE.Path, n: number): P2[] {
  const L = bana.getLength(), p = bana.getSpacedPoints(Math.round(L / STEG)), b = Array.from({ length: Math.ceil(L / 2) + 2 }, (_, i) => ({ s: i * 2 + (slump(i, n) - 0.5) * 0.7 * Math.min(1, i), r: 1.35 + slump(i, n + 3) * 0.45, topp: -slump(i, n + 6) * 0.4 }));
  return p.map((q, i) => {
    const s = (i / (p.length - 1)) * L, fram = p[Math.min(p.length - 1, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize(), ut = Math.max(-1.5, ...b.map((k) => (Math.abs(s - k.s) < k.r ? k.topp - k.r + Math.sqrt(k.r ** 2 - (s - k.s) ** 2) : -9)));
    return [q.x - fram.y * ut, q.y + fram.x * ut];
  });
}
const kropp = (rand: P2[]) => farga(new THREE.ExtrudeGeometry(new THREE.Shape(rand.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.9, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.26, bevelSegments: 2, curveSegments: 1 }), '#4da63a');
/** Där busken möter vattnet bildar rundade grenar en ojämn kant. y är vattenytan. */
const strandkant = (x0: number, x1: number, y: number, n: number) => steg(x0, x1, 1.45).map((x, i) => pa(boll(0.8 + slump(i, n) * 0.5, GRON[(i + n) % 3], 9), x, y + 0.05, 1, [0, i, 0], [1.25, 0.62, 0.55]));
const STORA = ['#ff8fb5', '#fff6e2', '#b48cf2'];

/** Tät grönska på ena sidan av öppningen. upp = 1 växer ur vattnet, -1 hänger ner uppifrån. Kanten mot öppningen ligger på y = 0 och den andra änden `djup` därifrån. */
function gronska(bredd: number, upp: 1 | -1, djup: number, n: number) {
  const B = bredd + 4.5, R = 1.8, bana = new THREE.Path(), nere = upp > 0 ? -djup : 1.15, topp = upp > 0 ? 0 : djup;
  if (upp > 0) bana.moveTo(-B, nere).lineTo(-B, topp - R).quadraticCurveTo(-B, topp, -B + R, topp).lineTo(B - R, topp).quadraticCurveTo(B, topp, B, topp - R).lineTo(B, nere);
  else bana.moveTo(-B, nere + R).lineTo(-B, topp - R).quadraticCurveTo(-B, topp, -B + R, topp).lineTo(B - R, topp).quadraticCurveTo(B, topp, B, topp - R).lineTo(B, nere + R).quadraticCurveTo(B, nere, B - R, nere).lineTo(-B + R, nere).quadraticCurveTo(-B, nere, -B, nere + R);
  const rand = bulig(bana, n), kant = rand.filter(([x, y]) => Math.abs(x) < B - 0.9 && (upp > 0 ? y > -1.8 : y < nere + 1.8)).sort((a, b) => a[0] - b[0]);
  /** Kantens höjd vid x. */
  const y = (x: number) => kant.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a))[1];
  const del: G[] = [kropp(rand)];
  // Löven ligger som fjäll och pekar ut mot öppningen.
  for (let i = 0; i < 44; i++) {
    const x = (slump(i, n + 1) - 0.5) * 2 * (B - 1.5), d = 0.9 + slump(i, n + 2) ** 1.3 * Math.min(10, djup - 3);
    del.push(...knippe(x, y(x) - upp * d, 0.75 + slump(i, n + 4) * 0.4, upp * (P / 2 + (slump(i, n + 5) - 0.5) * 1.5), i));
  }
  // En gul rad blommor längs kanten ringar in öppningen.
  for (let i = 0, x = -B + 1.4; x < B - 1.2; i++, x += 1.25 + slump(i, n + 7) * 0.5) del.push(pa(blomma(0.42 + slump(i, n + 8) * 0.14, i % 4 === 3 ? '#fff6e2' : GULD, i % 4 === 3 ? '#ffb52e' : '#e58a2e'), x, y(x) - upp * 0.22, 1.36, [0, 0, slump(i, 9) * 2]));
  if (upp < 0) {
    // Klasarna hänger ner till öppningens kant, i en grov gren som slingrar sig tvärs över och ut på sidorna.
    for (let i = 0, x = -B + 1.9; x < B - 1.5; i++, x += 2.35 + slump(i, n + 10) * 0.6) {
      const y0 = y(x) + 0.35, rader = 6, l = Math.min(1.45 + slump(i, n + 11) * 0.25, y0 - 0.12);
      for (let r = 0; r < rader; r++) { const q = r / (rader - 1), br = 0.34 * (1 - q * 0.8); for (const s of r < 4 ? [-1, 1] : [0]) del.push(pa(boll(0.25 - q * 0.1, KLASAR[(i + r) % 4], 7), x + s * br * 0.75 + (slump(r, i) - 0.5) * 0.08, y0 - q * l, 1.27 + (s ? 0 : 0.05), [0, 0, 0], [1, 0.95, 0.75])); }
    }
    const gren = (h: number, v: number, r: number, f: string, z: number) => ror(Array.from({ length: 15 }, (_, i): [number, number, number] => [(i / 14) * 2 * (B + 1.6) - B - 1.6, h + Math.sin(i * 1.7 + n + v) * (0.7 + v * 0.3), z + Math.sin(i * 2.3 + v) * 0.17]), r, f, 44);
    del.push(gren(3.7, 0, 0.26, '#8a5f3a', 1.4), gren(3.5, 1.4, 0.16, '#a5774a', 1.35));
  } else {
    del.push(...strandkant(-B + 0.4, B - 0.4, DJUPT - djup, n));
    for (let i = 0; i < 9; i++) { const x = ((i + slump(i, n + 12)) / 9 - 0.5) * 2 * (B - 1.6), d = 1.4 + slump(i, n + 13) * Math.min(4, djup - 3.5); del.push(pa(blomma(0.6 + slump(i, 14) * 0.25, STORA[i % 3]), x, y(x) - d, 1.4, [0, 0, i])); }
  }
  return sak(ihop(del), 0.055);
}

/** En tät häck med ett runt hål i. Den är delad mitt i hålet, så att halvorna kan dra sig isär. Allt mäts från hålets mitt, `sida` pekar utåt. */
function tunnel(o: Hinder, n: number, sida: 1 | -1) {
  const hy = o.y + 0.2, rx = o.rx + 0.7, ry = o.ry + 0.9, B = 14 - sida * o.x, R = 3, TOPP = 17.5, BOTTEN = VATTEN - DJUPT, x = (u: number) => o.x + sida * u;
  const runt = (a: number, q = 1): P2 => [x(Math.cos(a) * rx * q), hy + Math.sin(a) * ry * q], fri = (u: number, y: number, luft: number) => Math.hypot(u / (rx + luft), (y - hy) / (ry + luft)) > 1;
  const yttre = bulig(new THREE.Path().moveTo(0, TOPP).lineTo(B - R, TOPP - 0.6).quadraticCurveTo(B, TOPP - 0.6, B, TOPP - R).lineTo(B, BOTTEN), n + 20).map(([u, y]): P2 => [x(u), y]);
  const del: G[] = [kropp([...yttre, [o.x, BOTTEN], [o.x, hy - ry], ...Array.from({ length: 17 }, (_, i) => runt(-P / 2 + ((i + 1) / 18) * P)), [o.x, hy + ry]])];
  for (let i = 0; i < 46; i++) {
    // Några knippen ligger alltid över skarven i mitten, så att den inte syns.
    const mitten = i < 14, u = mitten ? (slump(i, n + sida) - 0.25) * 0.8 : 1 + slump(i, n + sida) * (B - 2.4), y = mitten ? VATTEN + 0.6 + ((i + slump(i, n + 9)) / 14) * (TOPP - 1.4) : VATTEN + 1.2 + slump(i, n + 9 + sida) * (TOPP - 3.4);
    if (fri(u, y, 1.1)) del.push(...knippe(x(u), y, 0.8 + slump(i, n + 4) * 0.45, slump(i, n + 5 + sida) * 6.3, i));
  }
  for (let i = 0; i < 7; i++) { const u = 1.6 + ((i + slump(i, n + 12)) / 7) * (B - 3.2), y = 1 + slump(i, n + 13 + sida) * (TOPP - 5); if (fri(u, y, 1.4)) del.push(pa(blomma(0.6 + slump(i, 14) * 0.25, STORA[i % 3]), x(u), y, 1.4, [0, 0, i])); }
  del.push(...strandkant(x(0.6), x(B - 0.4), VATTEN, n), ror(Array.from({ length: 13 }, (_, i): [number, number, number] => [...runt(P / 2 - (i / 12) * P), 1.3]), 0.13, GULD, 24));
  for (let i = 0; i < 6; i++) { const [bx, by] = runt(P / 2 - ((i + 0.5) / 6) * P, 1.1); del.push(pa(blomma(0.44, i % 3 === 2 ? '#fff6e2' : GULD, i % 3 === 2 ? '#ffb52e' : '#e58a2e'), bx, by, 1.45, [0, 0, i])); }
  return sak(ihop(del), 0.06);
}

/** Allt humlan ska igenom. Så fort den är förbi drar sig hindret undan åt båda håll, som en ridå, annars skulle det skymma kameran. */
export function hindren(b: Varldsvy, h: Humla) {
  const forsta = b.bitar.length;
  const rida = (z: number, delar: { o: THREE.Object3D; x?: number; y?: number }[]) => {
    let f = 0;
    b.uppdatera.push((_, dt) => {
      const q = b.v.humla;
      f += ((q.framme || q.z < z - 0.9 ? 1 : 0) - f) * Math.min(1, dt * 7);
      for (const { o, x = 0, y = 0 } of delar) o.position.set(x * f, y * f + (o.userData.y ?? 0), z);
    });
  };
  const pa_ = (o: THREE.Object3D, y: number, z: number) => ((o.userData.y = y), b.lagg(o, 0, y, z));
  h.hinder.forEach((o, n) => {
    const sidor = [-1, 1] as const;
    if (o.typ === 'solros') {
      rida(o.z, sidor.map((sida) => {
        const s: G[] = [];
        for (let x = -h.bredd - 5; x <= h.bredd + 5; x += 1.9) if ((x - o.x) * sida > o.rx + 0.9) s.push(...solros(x, 0, 7 + slump(x, n) * 6, Math.round(x + 20)));
        return { o: b.lagg(sak(ihop(s), 0.05), 0, 0, o.z), x: sida * 9 };
      }));
    } else if (o.typ === 'ranka') {
      const nere = o.y - o.ry - 0.4, uppe = o.y + o.ry + 0.4;
      rida(o.z, [{ o: pa_(gronska(h.bredd, -1, TAK - uppe, n + 3), uppe, o.z), y: 17 }, { o: pa_(gronska(h.bredd, 1, nere - VATTEN + DJUPT, n), nere, o.z), y: -17 }]);
    } else rida(o.z - 0.6, sidor.map((sida) => ({ o: b.lagg(tunnel(o, n, sida), 0, 0, o.z - 0.6), x: sida * 17 })));
  });
  for (let i = 0; i < 26; i++) {
    const z = h.z - 8 - i * 4.2, x = (i % 2 ? 1 : -1) * (h.bredd + 5 + slump(i, 7) * 9);
    b.lagg(sak(ihop(solros(0, 0, 5 + slump(i) * 9, i, 1.5)), 0.05), x, 0, z);
  }
  // Allt står i vattnet, där skuggorna ändå inte syns. Utan dem går flygturen fortare att rita.
  for (const q of b.bitar.slice(forsta)) q.g.traverse((o) => (o.castShadow = false));
}
