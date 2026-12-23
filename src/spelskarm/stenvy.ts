import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { stenradie } from '../regler/bumling';
import type { TungLage } from '../regler/varld';
import { boll, farga, hud, ihop, kantad, malat, pa, prick, sak, slump, svarv } from './former';
import { halmfarg, intehalm, liggande } from './halm';
import { mala, nat, type Falt } from './mjuk';
import { skumkrans, YTA } from './plask';
import { VEMFARG } from './ringar';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
type P3 = [number, number, number];
type Vem = 'stor' | 'liten' | 'bada';
const VIT = '#fff6e2', UPP = new THREE.Vector3(0, 1, 0);

/**
 * Det som går att putta har ett band med ljusa prickar, i färgen för den hund som orkar. Behövs båda är det två band, ett i varje färg.
 * På det som rullar går bandet åt samma håll som det ska rulla.
 */
const banden = (vem: Vem) => [...(vem === 'stor' ? [] : [VEMFARG.skall]), ...(vem === 'liten' ? [] : [VEMFARG.klibb])];
/** Bandet runt en svarvad form, med axeln längs y och tunnare linje. `radie` är formens radie på höjden y, och `flytta` lägger det på plats. */
function band(radie: (y: number) => number, y0: number, y1: number, farg: string, prickar: number, flytta = (g: G) => g): G[] {
  const k = 0.055, mitt = (y0 + y1) / 2, R = radie(mitt), ut = (y: number, d: number): [number, number] => [radie(y) + d, y];
  return [
    kantad(flytta(ihop([svarv([ut(y0 - k, -0.04), ut(y0 - k, 0.03), ut(y0, 0.03)], VIT, 40), svarv([ut(y0, 0.03), ut(mitt, 0.036), ut(y1, 0.03)], farg, 40), svarv([ut(y1, 0.03), ut(y1 + k, 0.03), ut(y1 + k, -0.04)], VIT, 40)])), 0.5),
    ...Array.from({ length: prickar }, (_, i) => { const a = (i / prickar) * Math.PI * 2, n = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); return kantad(flytta(prick(n.clone().multiplyScalar(R + 0.035).setY(mitt), n, Math.min(0.1, (y1 - y0) * 0.17), VIT)), 0); }),
  ];
}
/** Samma band målat för hand på en ojämn yta, runt axeln n. `vid` är hur långt från mitten det ligger och `b` halva bredden. */
function malatBand(falt: Falt, r: number, n: THREE.Vector3, vid: number, b: number, farg: string, nr: number): G {
  const bas = new THREE.Quaternion().setFromUnitVectors(UPP, n);
  const ut = (a: number, y: number, over: number) => {
    const d = new THREE.Vector3(Math.sin(a) * Math.sqrt(r * r - y * y), y, Math.cos(a) * Math.sqrt(r * r - y * y)).applyQuaternion(bas).normalize();
    let l = r * 1.2;
    while (l > 0 && falt(d.x * l, d.y * l, d.z * l) > 0) l -= 0.006;
    return d.multiplyScalar(l + over);
  };
  // Kanterna är ojämna som efter en bred pensel.
  const lager = (extra: number, over: number, f: string) => farga(hud(Array.from({ length: 60 }, (_, i): P3[] => {
    const a = (i / 60) * Math.PI * 2, kant = (s: number) => vid + s * (b + extra + 0.022 * Math.sin(a * 5 + nr + s) + 0.014 * Math.sin(a * 11 + nr * 2 - s));
    return [0, 1, 2, 3, 4].map((j) => ut(a, kant(-1) + ((kant(1) - kant(-1)) * j) / 4, over).toArray());
  })), f);
  return ihop([lager(0.06, 0.014, VIT), lager(0, 0.028, farg), ...Array.from({ length: 13 }, (_, i) => { const p = ut((i / 13) * Math.PI * 2 + nr, vid, 0.026); return prick(p, p.clone().normalize(), 0.082, VIT); })].map((g) => { g.deleteAttribute('uv'); return g; }));
}

/** En mossig bumling med platta sidor, som någon har huggit till den med mjuka slag. */
function byggSten(r: number, nr: number, vem: Vem) {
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
  // Bandet lutar en aning, som om någon har målat det på fri hand.
  const g = sak(yta, 0.055), farger = banden(vem), axel = new THREE.Vector3(1, 0.16, 0.1).normalize();
  g.add(new THREE.Mesh(ihop(farger.map((f, i) => malatBand(falt, r, axel, farger.length > 1 ? (i - 0.5) * r * 0.72 : 0, r * 0.17, f, nr + i * 3))), malat));
  return g;
}

/** En rund höbal som rullar längs banan, med banden runt om. */
function byggBal(r: number, b: number, vem: Vem) {
  const farger = banden(vem), halv = b * (farger.length > 1 ? 0.13 : 0.17);
  return sak(ihop([kantad(liggande(r, b, 5, false)), ...farger.flatMap((f, i) => band(() => r * 1.03, -halv, halv, f, 14, (g) => intehalm(g.rotateZ(-Math.PI / 2).translate(farger.length > 1 ? (i - 0.5) * b * 0.5 : 0, 0, 0))))]), 0.055, halmfarg);
}

/** En stor lerkruka med jord i, och band runt om för den som orkar. Botten i origo. */
function byggKruka(r: number, h: number, vem: Vem) {
  const farger = banden(vem), hojd = (h - 0.75) * (farger.length > 1 ? 0.27 : 0.36), midja = (y: number) => r * (0.78 + (0.18 * (y - 0.08)) / (h - 0.63));
  return sak(ihop([
    svarv([[0, 0], [r * 0.72, 0], [r * 0.78, 0.08], [r * 0.96, h - 0.55], [r * 1.06, h - 0.5], [r * 1.1, h - 0.4], [r * 1.1, h - 0.08], [r * 1.04, h], [r * 0.94, h], [r * 0.9, h - 0.06], [0, h - 0.02]], (x, y0, z) => (y0 > h - 0.1 && Math.hypot(x, z) < r * 0.92 ? '#6b4226' : y0 > h - 0.52 ? '#e58d5f' : '#d9774a'), 30),
    ...farger.flatMap((f, i) => { const y = 0.1 + (h - 0.75) * (farger.length > 1 ? 0.3 + i * 0.44 : 0.5); return band(midja, y - hojd / 2, y + hojd / 2, f, 14); }),
    ...[0, 1, 2, 3].map((i) => pa(boll(0.13 + slump(i, 3) * 0.08, '#855630', 7), Math.cos(i * 2) * r * 0.5, h, Math.sin(i * 2) * r * 0.5, [0, i, 0], [1.2, 0.7, 1])),
  ].map((g) => kantad(g))), 0.055);
}

/** Det som en hund kan putta åt alla håll. Stenen rullar, krukan glider och lutar sig framåt. */
export function puttsak(b: Varldsvy, q: TungLage) {
  const { t } = q, bal = t.utseende === 'bal', sten = t.utseende === 'sten' || bal, vem = t.behov === 'skall' ? 'bada' : t.behov;
  // Balen är mindre än sin kropp i reglerna och ligger lite längre fram, så att den som puttar får plats med huvudet.
  const r = bal ? t.r - 0.2 : stenradie(t), hur = (bal ? 0.25 : 0) / (Math.hypot(t.till[0] - t.x, t.till[1] - t.z) || 1), fram = [(t.till[0] - t.x) * hur, (t.till[1] - t.z) * hur];
  const g = b.lagg(new THREE.Group(), q.x, 0, q.z), bit = b.bitar.at(-1)!, inre = new THREE.Group();
  inre.add(bal ? byggBal(r, t.h, vem) : sten ? byggSten(r, Math.abs(Math.round(t.x * 3 + t.z)), vem) : byggKruka(t.r, t.h, vem));
  inre.position.y = sten ? r : 0;
  g.add(inre);
  const orkar = (k: { storlek: string }) => t.behov === 'bada' || k.storlek === t.behov, rulle = new THREE.Quaternion(), vrid = new THREE.Quaternion(), axel = new THREE.Vector3();
  let lx = q.x, lz = q.z, ly = 0, skummar = 0, lust = 0, lutX = 0, lutZ = 0;
  // I vattnet ligger den kvar med toppen över ytan och skum runt om.
  const skum = t.fri ? skumkrans(1.1, t.z) : null;
  if (skum) (skum.visible = false), g.add(skum);
  if (t.plats) krukplats(b, q, t.plats);
  b.uppdatera.push((time, dt) => {
    bit.z = q.z;
    const y = q.fallet?.y ?? 0, dx = q.x - lx, dz = q.z - lz, plan = Math.hypot(dx, dz), d = Math.hypot(plan, y - ly), f = Math.min(1, dt * 8);
    lx = q.x;
    lz = q.z;
    ly = y;
    g.position.set(q.x + fram[0], y, q.z + fram[1]);
    if (skum && y < YTA) {
      skummar = Math.min(1, skummar + dt * 1.4);
      skum.visible = true;
      skum.position.y = YTA - y;
      skum.scale.set(0.4 + skummar * 0.6 + Math.sin(time * 1.7) * 0.025, 1, 0.4 + skummar * 0.6 + Math.sin(time * 1.7) * 0.025);
    }
    // Den vaggar lite bort från hunden som orkar, när den står alldeles intill.
    lust += ((!q.knuffas && d < 0.001 && b.lockar(q.x, q.z, t.r + 2, orkar) ? 1 : 0) - lust) * Math.min(1, dt * 5);
    const nara = b.v.hundar.reduce((a, h) => (Math.hypot(a.x - q.x, a.z - q.z) < Math.hypot(h.x - q.x, h.z - q.z) ? a : h)), l = Math.hypot(q.x - nara.x, q.z - nara.z) || 1, vagg = lust * Math.max(0, Math.sin(time * 5)) * 0.05;
    if (sten) {
      if (plan > 1e-5) rulle.premultiply(vrid.setFromAxisAngle(axel.set(dz / plan, 0, -dx / plan), d / r));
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

/** Det runda märket i jorden där krukan passar: ett avtryck av dess botten med krukans band och en krans av småsten. */
function krukplats(b: Varldsvy, q: TungLage, [x, z]: [number, number]) {
  const r = q.t.r, fordjupning = (R: number, y: number, f: string) => pa(farga(new THREE.CircleGeometry(R, 32).rotateX(-Math.PI / 2), f), 0, y, 0), g = b.lagg(new THREE.Group(), x, 0, z);
  g.add(new THREE.Mesh(ihop([fordjupning(r * 1.18, 0.02, '#9a6a3e'), fordjupning(r * 0.98, 0.032, '#6b4326'), fordjupning(r * 0.86, 0.044, '#7f5230')]), malat));
  const lugn = sak(ihop(Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * Math.PI * 2; return pa(boll(0.13 + slump(i, 3) * 0.06, i % 3 ? '#cfc6b4' : '#b3a894', 8), Math.cos(a) * r * 1.2, 0.04, Math.sin(a) * r * 1.2, [0, i, 0], [1.2, 0.75, 1]); })), 0.03);
  const platt = (a: number, b: number, y: number, f: string) => farga(new THREE.RingGeometry(a, b, 36).rotateX(-Math.PI / 2).translate(0, y, 0), f), [farg] = banden(q.t.behov === 'liten' ? 'liten' : 'stor');
  const markt = new THREE.Mesh(ihop([platt(r * 0.38, r * 0.74, 0.056, VIT), platt(r * 0.42, r * 0.7, 0.064, farg), ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return prick(new THREE.Vector3(Math.sin(a) * r * 0.56, 0.064, Math.cos(a) * r * 0.56), UPP, 0.07, VIT); })]), malat);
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
