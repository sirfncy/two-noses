import * as THREE from 'three';
import { mjuk } from '../regler/skogsmorker';
import { hud, konturform, kontur, pa, boll } from './former';
import { fargaMed, rotform, tjocktlov, type G, type P3 } from './skogsform';
import { ihopLys, Klunga, lys, lysmalat, type Plats, type Sken } from './skogsljus';
import { svarande } from './skogsmorkret';
import type { Varldsvy } from './varldsvy';

/** Klockblomman som sover och väcks av ett skall, och rötterna som leder ljuset från den till det som den öppnar. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const BLA = '#58a9ff';

/** En blå klocka med sex flikar och en gul klapp. Origo är där den hänger. */
function klockform() {
  const V = 36, prof: [number, number][] = [[0.04, 0], [0.2, -0.05], [0.33, -0.2], [0.37, -0.42], [0.4, -0.62], [0.52, -0.8], [0.62, -0.86]], c = new THREE.Color(), topp = new THREE.Color('#2f6fd0'), kant = new THREE.Color('#bfe4ff'), mitt = new THREE.Color(BLA);
  const skal = (inut: number) => fargaMed(hud(Array.from({ length: V }, (_, i) => { const a = -(i / V) * 2 * P * (inut < 1 ? -1 : 1), flik = Math.cos(a * 6); return prof.map(([r, y], k): P3 => { const u = r * inut * (1 + 0.05 * flik + (k > 4 ? 0.1 * flik * (k - 4) : 0)); return [Math.sin(a) * u, y - (k > 4 ? 0.05 * flik * (k - 4) : 0) + (inut < 1 ? 0.01 : 0), Math.cos(a) * u]; }); })), (_x, y) => c.copy(mitt).lerp(topp, klam((y + 0.3) * 2.6)).lerp(kant, klam((-y - 0.6) * 3)));
  return ihopLys([lys(skal(1), 1), lys(skal(0.93), 1.05), lys(pa(boll(0.09, '#ffe08a', 10), 0, -0.6, 0, [0, 0, 0], [1, 1.5, 1]), 1.25), ...[0, 1, 2, 3].map((k) => pa(tjocktlov(0.26, '#4fa27a', 0.2, 0.4), Math.sin(k * 1.57) * 0.1, 0.02, Math.cos(k * 1.57) * 0.1, [0.7, k * 1.57, 0]))]);
}
export interface Klocka { x: number; z: number; /** Hur öppen den är, från 0 till 1. */ oppen: () => number; /** Väntar den på ett skall nu? */ vantar: () => boolean; /** Åt vilket håll den lutar sig, och hur nära den lilla ska vara. */ mot?: number; nara?: number; /** Den hänger i något ovanför och har ingen egen stjälk i marken. Då är mot hur långt åt sidan om märket den hänger, i meter. */ hanger?: boolean }
/** Alla klockblommor på en gång: klockorna i ett ritanrop, och stjälkarna i ett till. */
export function klockblommor(vy: Varldsvy, ljus: Sken, alla: Klocka[]) {
  const H = 1.62, UT = 0.5, delar: G[] = [];
  const at = (q: Klocka) => (q.hanger ? (q.mot ?? 0) : (q.mot ?? (q.x > 0 ? -1 : 1)) * UT);
  alla.forEach((q, i) => {
    if (q.hanger) return;
    const s = q.mot ?? (q.x > 0 ? -1 : 1);
    delar.push(lys(rotform([[q.x - s * 0.14, -0.1, q.z], [q.x - s * 0.24, 0.6, q.z - 0.04], [q.x - s * 0.2, 1.3, q.z - 0.03], [q.x + s * 0.06, 1.85, q.z], [q.x + s * UT * 0.8, 1.86, q.z + 0.02], [q.x + s * UT, H, q.z + 0.03]], (t) => 0.075 - 0.035 * t, { n: 20, sidor: 7, ton: '#5f9d80', mossa: 0, fro: i }), 0.35));
    for (let k = 0; k < 5; k++) delar.push(lys(pa(tjocktlov(0.72 - (k % 2) * 0.14, k % 2 ? '#3f8f72' : '#4fa27a', 0.24, 0.26), q.x - s * 0.14 + Math.sin(k * 1.3 + i) * 0.3, 0.14, q.z + Math.cos(k * 1.3 + i) * 0.3, [-0.5, k * 1.3 + i, 0]), 0.2));
  });
  const zs = alla.map((q) => q.z);
  if (delar.length) svarande(vy, delar, (Math.min(...zs) + Math.max(...zs)) / 2, Math.max(...zs) - Math.min(...zs) + 4, 0.035);
  const platser: Plats[] = alla.map((q) => ({ x: q.x + at(q), y: H, z: q.z + 0.03, s: 1, vaken: 0 })), klockor = new Klunga(vy, klockform(), platser, 0.035, { skugga: true });
  const kallor = alla.map((q, i) => ljus.ny({ x: platser[i].x, y: H - 0.5, z: q.z, golv: 0.02, r: 2.6, gloria: 1.2, bak: true, farg: BLA, lampa: 6, fri: true })), ringar = alla.map((q) => vy.ring(0.9, 'skall', 'klick', q.x, 0.05, q.z)), upp = alla.map((q) => q.oppen());
  vy.uppdatera.push((t, dt) => {
    const z = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2;
    alla.forEach((q, i) => {
      const p = platser[i], vantar = q.vantar(), nara = vantar && vy.lockar(q.x, q.z, q.nara ?? 6, (k) => k.formaga === 'skall');
      upp[i] += (q.oppen() - upp[i]) * Math.min(1, dt * 6);
      const o = mjuk(upp[i]), and = nara ? Math.sin(t * 5) * 0.5 + 0.5 : 0;
      // Stängd är den smal och lång, som ett hopfällt paraply. När den lilla är nära rycker den till.
      Object.assign(p, { s: 0.5 + 0.55 * o + 0.04 * and, hojd: 1.75 - 0.75 * o - 0.1 * and, rull: Math.sin(t * 1.1 + i) * 0.06 + (nara ? Math.sin(t * 9) * 0.05 : 0), luta: Math.sin(t * 0.8 + i) * 0.05, vaken: Math.max(0.3 * +vantar + 0.15 * and, o) });
      kallor[i].styrka = 0.12 * +vantar + 0.4 * o;
      ringar[i].rita(t, dt, { visa: vantar, nara });
    });
    klockor.rita(z);
  });
}

/** En rot längs marken som leder ljus från orsak till verkan. `hur` svarar hur mycket den lyser vid u, från 0 där den börjar till 1 där den slutar. */
export function ledningar(vy: Varldsvy, alla: { p: P3[]; r?: number; farg?: string; hur: (u: number, t: number) => number }[]) {
  const delar: G[] = [], u: number[] = [], nr: number[] = [];
  alla.forEach((q, k) => {
    const g = lys(rotform(q.p, (t) => (q.r ?? 0.085) * (1 - 0.3 * t), { n: Math.max(10, Math.round(q.p.length * 7)), sidor: 6, ton: q.farg ?? '#8fb7c4', mossa: 0, fro: k + 40 }), 1.05), kurva = new THREE.CatmullRomCurve3(q.p.map((v) => new THREE.Vector3(...v)), false, 'centripetal').getSpacedPoints(60), a = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i);
      let bast = 0, d = Infinity;
      kurva.forEach((w, j) => { const e = w.distanceToSquared(v); if (e < d) (d = e), (bast = j); });
      u.push(bast / 60);
      nr.push(k);
    }
    delar.push(g);
  });
  const form = konturform(ihopLys(delar)), vak = new THREE.BufferAttribute(new Float32Array(u.length), 1).setUsage(THREE.DynamicDrawUsage), g = new THREE.Group(), zs = alla.flatMap((q) => q.p.map((w) => w[2]));
  form.setAttribute('vaken', vak);
  const m = new THREE.Mesh(form, lysmalat);
  m.receiveShadow = true;
  g.add(m, new THREE.Mesh(form, kontur(0.022)));
  vy.rot.add(g);
  vy.bitar.push({ g, z: (Math.min(...zs) + Math.max(...zs)) / 2, d: Math.max(...zs) - Math.min(...zs) + 3 });
  const steg = 24, tabell = new Float32Array(alla.length * (steg + 1));
  let forra = '';
  vy.uppdatera.push((t) => {
    if (!g.visible) return;
    alla.forEach((q, k) => { for (let i = 0; i <= steg; i++) tabell[k * (steg + 1) + i] = Math.round(klam(q.hur(i / steg, t)) * 24) / 24; });
    const nu = tabell.join();
    if (nu === forra) return;
    forra = nu;
    for (let i = 0; i < u.length; i++) vak.setX(i, tabell[nr[i] * (steg + 1) + Math.round(u[i] * steg)]);
    vak.needsUpdate = true;
  });
}
/** Ljuset som springer längs en rot: framme vid u när f har kommit dit, med en ljus spets. */
export const loper = (u: number, f: number, vila = 0.12) => (f <= 0 ? vila : Math.max(vila, klam((f - u) * 9) * 0.8, 1 - Math.abs(f - u) * 9));
