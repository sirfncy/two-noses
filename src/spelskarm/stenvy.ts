import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { TungLage } from '../regler/varld';
import { droppform } from './djur';
import { boll, farga, ihop, malat, pa, ror, sak, slump, svarv } from './former';
import { halmfarg, liggande } from './halm';
import { mala, nat, type Falt } from './mjuk';
import { VEMFARG } from './ringar';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const VIT = '#fff6e2';

/** Ett målat märke på ytan, med ljus kant: droppe för den stora hunden och våg för den lilla. Platt i z. */
function marke(form: 'stor' | 'liten', s: number): G {
  if (form === 'stor') return ihop([pa(droppform(0.3 * s, VIT), 0, 0, 0, [0, 0, 0], [1, 1, 0.3]), pa(droppform(0.22 * s, VEMFARG.klibb), 0, -0.01 * s, 0.05 * s, [0, 0, 0], [1, 1, 0.32])]);
  const vag = (r: number, z: number, f: string) => pa(ror(Array.from({ length: 13 }, (_, i): [number, number, number] => [(-0.36 + i * 0.06) * s, Math.sin((i / 12) * Math.PI * 4) * 0.1 * s, 0]), r * s, f, 20), 0, 0, z, [0, 0, 0], [1, 1, 0.5]);
  return ihop([vag(0.115, 0, VIT), vag(0.07, 0.045 * s, VEMFARG.skall)]);
}
/** Samma märke målat direkt på en ojämn yta: varje punkt flyttas ut till ytan i riktningen n. */
function malatMarke(form: 'stor' | 'liten', falt: Falt, r: number, n: THREE.Vector3, vrid: number): G {
  const bas = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), vrid)), S = r * 0.27;
  const ut = (x: number, y: number, over: number) => {
    const d = new THREE.Vector3(x, y, r).applyQuaternion(bas).normalize();
    let l = r * 1.2;
    while (l > 0 && falt(d.x * l, d.y * l, d.z * l) > 0) l -= 0.006;
    return d.multiplyScalar(l + over).toArray();
  };
  // Droppen mäts runt sin mitt, vågen längs sin längd.
  const rutnat = (a: number, b: number, punkt: (u: number, v: number) => [number, number], over: number, farg: string) => {
    const p: number[] = [], h = (i: number, j: number) => ut(...punkt(i / a, j / b), over);
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) p.push(...h(i, j), ...h(i + 1, j), ...h(i + 1, j + 1), ...h(i, j), ...h(i + 1, j + 1), ...h(i, j + 1));
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(p.flatMap((_, i) => (i % 3 ? [] : new THREE.Vector3(p[i], p[i + 1], p[i + 2]).normalize().toArray())), 3));
    return farga(g, farg);
  };
  const droppe = (s: number, over: number, farg: string) => rutnat(26, 3, (u, v) => { const a = -u * 2 * Math.PI, k = S * v, spets = Math.max(0, Math.sin(a)) ** 7; return [Math.cos(a) * k * s * (1 - Math.max(0, Math.sin(a)) * 0.22), (Math.sin(a) * s * (1 + spets * 0.95) - 0.22) * k]; }, over, farg);
  const vag = (w: number, l: number, over: number, farg: string) => rutnat(26, 2, (u, v) => { const x = (u * 2 - 1) * S * l, slut = Math.sqrt(Math.max(0, 1 - Math.max(0, Math.abs(u * 2 - 1) - 0.86) ** 2 / 0.0196)); return [x, Math.sin(((u * 2 - 1) * l) / 1.35 * Math.PI * 2) * S * 0.34 + (v * 2 - 1) * S * w * slut]; }, over, farg);
  return form === 'stor' ? ihop([droppe(1.14, 0.012, VIT), droppe(0.98, 0.026, VEMFARG.klibb)]) : ihop([vag(0.42, 1.5, 0.012, VIT), vag(0.24, 1.35, 0.026, VEMFARG.skall)]);
}

/** En mossig bumling med platta sidor, som någon har huggit till den med mjuka slag. */
function byggSten(r: number, nr: number, vem: 'stor' | 'liten' | 'bada') {
  const runt = (i: number, n: number) => { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + nr; return new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)); };
  const plan = Array.from({ length: 11 }, (_, i) => ({ n: runt(i, 11), w: r * (0.87 + slump(i, nr) * 0.08) }));
  const falt: Falt = (x, y, z) => {
    let d = Math.hypot(x, y, z) - r * (1.01 + (brus(x * 1.3 + nr, y * 1.3, z * 1.3) - 0.5) * 0.13 + (brus(x * 4, y * 4 + nr, z * 4) - 0.5) * 0.03);
    for (const { n, w } of plan) {
      const e = x * n.x + y * n.y + z * n.z - w, h = Math.max(0.34 - Math.abs(d - e), 0) / 0.34;
      d = Math.max(d, e) + h * h * 0.085;
    }
    return d;
  };
  const yta = mala(nat(falt, [[-r - 0.2, -r - 0.2, -r - 0.2], [r + 0.2, r + 0.2, r + 0.2]], 0.088), (x, y, z) => {
    const fint = brus(x * 6, y * 6, z * 6), mossa = brus(x * 1.4 + 9, y * 1.4 + nr, z * 1.4) + (fint - 0.5) * 0.2;
    if (mossa > 0.63) return fint > 0.52 ? '#93c957' : '#6fa941';
    if (Math.abs(brus(x * 1.5 + 3, y * 1.5, z * 1.5 + nr) - 0.5) < 0.014) return '#8a8172';
    return brus(x * 2.6, y * 2.6 + 5, z * 2.6) > 0.55 ? '#d2cbbb' : '#b9b1a1';
  });
  const antal = 7, marken = Array.from({ length: antal }, (_, i) => malatMarke(vem === 'bada' ? (i % 2 ? 'stor' : 'liten') : vem, falt, r, runt(i, antal), i * 1.7));
  const g = sak(yta, 0.055);
  g.add(new THREE.Mesh(ihop(marken), malat));
  return g;
}

/** En rund höbal som rullar längs banan, med märkena runt om. */
function byggBal(r: number, b: number, vem: 'stor' | 'liten' | 'bada') {
  const g = sak(liggande(r, b, 5), 0.055, halmfarg), n = 6, sida = vem === 'bada' ? ([['liten', -0.24], ['stor', 0.24]] as const) : ([[vem, 0]] as const);
  // Behövs båda sitter båda märkena bredvid varandra.
  g.add(new THREE.Mesh(ihop(Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + 0.5).flatMap((v) => sida.map(([f, x]) => pa(marke(f, 1.15), x * b, Math.sin(v) * (r + 0.05), Math.cos(v) * (r + 0.05), [-v, 0, 0])))), malat));
  return g;
}

/** En stor lerkruka med jord i, och märken runt om för den som orkar. Botten i origo. */
function byggKruka(r: number, h: number, vem: 'stor' | 'liten' | 'bada') {
  const n = 8, y = h * 0.45, R = r * 0.875;
  return sak(ihop([
    svarv([[0, 0], [r * 0.72, 0], [r * 0.78, 0.08], [r * 0.96, h - 0.55], [r * 1.06, h - 0.5], [r * 1.1, h - 0.4], [r * 1.1, h - 0.08], [r * 1.04, h], [r * 0.94, h], [r * 0.9, h - 0.06], [0, h - 0.02]], (x, y0, z) => (y0 > h - 0.1 && Math.hypot(x, z) < r * 0.92 ? '#6b4226' : y0 > h - 0.52 ? '#e58d5f' : '#d9774a'), 30),
    ...Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.4; return pa(marke(vem === 'bada' ? (i % 2 ? 'stor' : 'liten') : vem, r * 0.72), Math.sin(a) * R, y, Math.cos(a) * R, [-0.1, a, 0]); }),
    ...[0, 1, 2, 3].map((i) => pa(boll(0.13 + slump(i, 3) * 0.08, '#855630', 7), Math.cos(i * 2) * r * 0.5, h, Math.sin(i * 2) * r * 0.5, [0, i, 0], [1.2, 0.7, 1])),
  ]), 0.055);
}

/** Det som en hund kan putta åt alla håll. Stenen rullar, krukan glider och lutar sig framåt. */
export function puttsak(b: Varldsvy, q: TungLage) {
  const { t } = q, bal = t.utseende === 'bal', sten = t.utseende === 'sten' || bal, vem = t.behov === 'skall' ? 'bada' : t.behov, r = bal ? t.r : Math.min(t.r, t.h / 2) * 1.02;
  const g = b.lagg(new THREE.Group(), q.x, 0, q.z), bit = b.bitar.at(-1)!, inre = new THREE.Group();
  inre.add(bal ? byggBal(t.r, t.h, vem) : sten ? byggSten(r, Math.abs(Math.round(t.x * 3 + t.z)), vem) : byggKruka(t.r, t.h, vem));
  inre.position.y = sten ? r : 0;
  g.add(inre);
  const orkar = (k: { storlek: string }) => t.behov === 'bada' || k.storlek === t.behov, rulle = new THREE.Quaternion(), vrid = new THREE.Quaternion(), axel = new THREE.Vector3();
  let lx = q.x, lz = q.z, lust = 0, lutX = 0, lutZ = 0;
  if (t.plats) krukplats(b, q, t.plats);
  b.uppdatera.push((time, dt) => {
    bit.z = q.z;
    g.visible &&= !q.borta;
    const dx = q.x - lx, dz = q.z - lz, d = Math.hypot(dx, dz), f = Math.min(1, dt * 8);
    lx = q.x;
    lz = q.z;
    g.position.set(q.x, 0, q.z);
    // Den vaggar lite bort från hunden som orkar, när den står alldeles intill.
    lust += ((!q.knuffas && d < 0.001 && b.lockar(q.x, q.z, t.r + 2, orkar) ? 1 : 0) - lust) * Math.min(1, dt * 5);
    const nara = b.v.hundar.reduce((a, h) => (Math.hypot(a.x - q.x, a.z - q.z) < Math.hypot(h.x - q.x, h.z - q.z) ? a : h)), l = Math.hypot(q.x - nara.x, q.z - nara.z) || 1, vagg = lust * Math.max(0, Math.sin(time * 5)) * 0.05;
    if (sten) {
      if (d > 1e-5) rulle.premultiply(vrid.setFromAxisAngle(axel.set(dz / d, 0, -dx / d), d / r));
      inre.quaternion.copy(rulle);
      if (vagg) inre.quaternion.premultiply(vrid.setFromAxisAngle(axel.set((q.z - nara.z) / l, 0, -(q.x - nara.x) / l), vagg * 1.6));
      return;
    }
    const s = Math.max(dt, 0.004);
    lutX += (Math.max(-0.09, Math.min(0.09, (dz / s) * 0.035)) - lutX) * f;
    lutZ += (Math.max(-0.09, Math.min(0.09, (-dx / s) * 0.035)) - lutZ) * f;
    inre.rotation.set(lutX + ((q.z - nara.z) / l) * vagg, q.knuffas ? Math.sin(time * 13) * 0.02 : 0, lutZ - ((q.x - nara.x) / l) * vagg);
  });
}

/** Det runda märket i jorden där krukan passar: ett avtryck av dess botten med en krans av småsten. */
function krukplats(b: Varldsvy, q: TungLage, [x, z]: [number, number]) {
  const r = q.t.r, fordjupning = (R: number, y: number, f: string) => pa(farga(new THREE.CircleGeometry(R, 32).rotateX(-Math.PI / 2), f), 0, y, 0), g = b.lagg(new THREE.Group(), x, 0, z);
  g.add(new THREE.Mesh(ihop([fordjupning(r * 1.18, 0.02, '#9a6a3e'), fordjupning(r * 0.98, 0.032, '#6b4326'), fordjupning(r * 0.86, 0.044, '#7f5230')]), malat));
  const lugn = sak(ihop(Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * Math.PI * 2; return pa(boll(0.13 + slump(i, 3) * 0.06, i % 3 ? '#cfc6b4' : '#b3a894', 8), Math.cos(a) * r * 1.2, 0.04, Math.sin(a) * r * 1.2, [0, i, 0], [1.2, 0.75, 1]); })), 0.03);
  const markt = new THREE.Mesh(pa(marke(q.t.behov === 'liten' ? 'liten' : 'stor', 1.5), 0, 0.06, 0.08, [-Math.PI / 2, 0, 0]), malat);
  g.add(lugn, markt);
  let vill = 0;
  b.uppdatera.push((t, dt) => {
    // Märket lyfter sig och pulserar medan krukan är på väg dit.
    const nara = !q.last && (q.knuffas || Math.hypot(q.vx, q.vz) > 0.3) && Math.hypot(q.x - x, q.z - z) < 9;
    vill += ((nara ? 1 : 0) - vill) * Math.min(1, dt * 5);
    markt.visible = !q.last;
    markt.scale.setScalar(1 + vill * (0.08 + Math.sin(t * 6) * 0.12));
  });
}
