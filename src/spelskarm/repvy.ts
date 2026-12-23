import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Fjallet } from '../regler/fjallet';
import type { Repplats } from '../regler/repet';
import { HOJD, KROKAR } from '../varldar/norrskensfjallet';
import { IS, isfargen, KONTUR, SNO } from './fjallfarg';
import type { Kallpensel } from './fjall';
import { driva, gran, klump, svarva } from './fjallvaxt';
import { boll, cyl, farga, hud, ihop, kantad, kontur, konturform, pa, ring, sak } from './former';
import type { Hund } from './hund';
import { klotfalt, nat, type Falt, type P3 } from './mjuk';
import { Visare } from './pilar';
import { tassmarke } from './ringar';
import { Slang } from './slang';
import type { Varldsvy } from './varldsvy';
import { paSno } from './fjalltecken';
import type { Klot } from '../karaktarer/typ';

/**
 * Det röda repet i bild. Det sitter runt båda hundarna. Resten ligger i en ring på ryggen på den stora.
 * När den tar tag i en stolpe med svansen flyger repet upp över trissan och ner till den lilla. När den släpper far det tillbaka.
 */
const ROD = '#e63f52', MORK = '#a8263c', LJUS = '#ff8a8c';
const P = Math.PI, V3 = THREE.Vector3;
const mjukt = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
export const repfarg = (() => { const f = [ROD, ROD, MORK, LJUS].map((q) => new THREE.Color(q)); return (i: number, j: number) => f[(i * 2 + j) % 7 === 0 ? 3 : (i + j) % 4 === 0 ? 2 : 0]; })();
export const R_REP = 0.072;

/** I scenen dit sitter repet i en enda röra tills hundarna kommer loss. Då är `kvar` 0, och sedan far det upp på plats. */
export const repfilm = { kvar: 1 };
/** Ett bälte av rep runt magen, format efter hundens egen kropp. Svarar också på var ryggen är, i figurens mått. */
export function balte(hund: Hund) {
  const mitt = hund.f.kropp.children[0] as THREE.Mesh, p = mitt.geometry.attributes.position, z0 = -0.04, N = 30, M = 7;
  let lo = 9, hi = -9;
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) - z0) < 0.05) (lo = Math.min(lo, p.getY(i))), (hi = Math.max(hi, p.getY(i)));
  const cy = (lo + hi) / 2, ut = new Float32Array(N);
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) - z0) < 0.05) {
    const x = p.getX(i), y = p.getY(i) - cy, k = ((Math.round((Math.atan2(x, y) / (2 * P)) * N) % N) + N) % N;
    ut[k] = Math.max(ut[k], Math.hypot(x, y));
  }
  for (let k = 0; k < N; k++) if (!ut[k]) ut[k] = Math.max(ut[(k + 1) % N], ut[(k + N - 1) % N]);
  const varv = (dz: number, oka: number) => hud(Array.from({ length: N }, (_, k) => {
    const a = (k / N) * 2 * P, r = (ut[k] + ut[(k + 1) % N] + ut[(k + N - 1) % N]) / 3 + oka;
    return Array.from({ length: M }, (_, j): P3 => { const w = (j / M) * 2 * P, q = r + Math.cos(w) * 0.05; return [Math.sin(a) * q, cy + Math.cos(a) * q, z0 + dz + Math.sin(w) * 0.05 + Math.sin(a * 11) * 0.006]; });
  }), true);
  const knut: G[] = [pa(boll(0.085, ROD, 12), 0, hi + 0.06, z0, [0, 0, 0], [1.15, 0.85, 1.1]), pa(boll(0.05, LJUS, 10), 0.05, hi + 0.1, z0 + 0.03)];
  const g = ihop([varv(-0.055, 0.015), varv(0.05, 0.02), ...knut].map((q) => { const u = q.index ? q.toNonIndexed() : q; u.deleteAttribute('uv'); return u.attributes.color ? u : farga(u, (x, y, z) => (Math.sin(Math.atan2(x, y - cy) * 16 + z * 40) > 0.55 ? MORK : ROD)); }));
  const m = sak(g, 0.028);
  m.position.y = mitt.position.y;
  hund.f.kropp.add(m);
  return { m, rygg: new V3(0, hi + mitt.position.y + 0.08, z0) };
}
type G = THREE.BufferGeometry;

/** Trissan som repet löper över: ett trähjul med röd mitt i en ögla. */
function trissa() {
  const g = new THREE.Group(), hjul = new THREE.Group(), tra = '#a8714c';
  const skiva = svarva([[0.001, -0.075], [0.25, -0.085], [0.26, -0.06], [0.2, -0.03], [0.2, 0.03], [0.26, 0.06], [0.25, 0.085], [0.001, 0.075]], tra, 24).rotateX(P / 2);
  hjul.add(sak(ihop([kantad(skiva, 1), kantad(pa(cyl(0.085, 0.085, 0.2, ROD, 14), 0, 0, 0, [P / 2, 0, 0]), 0.7), ...[0, 1, 2, 3].map((k) => kantad(pa(cyl(0.028, 0.028, 0.18, '#6b4a3c', 8), Math.cos((k * P) / 2) * 0.15, Math.sin((k * P) / 2) * 0.15, 0, [P / 2, 0, 0]), 0.4))]), 0.032));
  g.add(hjul, sak(ihop([pa(ring(0.075, 0.026, '#4a4f6d'), 0, 0.43, 0), ...[-1, 1].map((s) => pa(cyl(0.024, 0.024, 0.4, '#4a4f6d', 8), 0, 0.2, s * 0.115)), pa(cyl(0.024, 0.024, 0.26, '#4a4f6d', 8), 0, 0.38, 0, [P / 2, 0, 0])]), 0.026));
  return { g, hjul };
}
/** Trär en rak gran på en böjd stam, med början `fran` meter upp. Snön ligger bara på det som vetter uppåt. */
function bojd(g: G, stam: THREE.Curve<THREE.Vector3>, fran: number, vidd: number): G {
  const p = g.attributes.position, n = g.attributes.normal, f = g.attributes.color, L = stam.getLength(), v = new V3(), m = new THREE.Matrix4(), upp = new V3(0, 1, 0), barr = new THREE.Color('#2b6f69'), mork = new THREE.Color('#1d5058');
  for (let i = 0; i < p.count; i++) {
    const s = (fran + p.getY(i)) / L, u = Math.max(0.02, Math.min(1, s)), t = stam.getTangentAt(u), sida = new V3().crossVectors(t, upp).normalize();
    m.makeBasis(sida, t, new V3().crossVectors(sida, t).normalize());
    // Granens egen stam göms i den böjda.
    const k = f.getX(i) > f.getZ(i) * 1.2 ? vidd * 0.4 : vidd;
    v.set(p.getX(i) * k, 0, p.getZ(i) * k).applyMatrix4(m).add(stam.getPointAt(u)).addScaledVector(t, (s - u) * L);
    p.setXYZ(i, v.x, v.y, v.z);
    v.fromBufferAttribute(n, i).applyMatrix4(m).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  for (let i = 0; i < p.count; i += 3) {
    const ner = (n.getY(i) + n.getY(i + 1) + n.getY(i + 2)) / 3;
    if (f.getX(i) > 0.5 && ner < 0.12) for (let k = 0; k < 3; k++) (ner < -0.35 ? mork : barr).toArray(f.array, (i + k) * 3);
  }
  return g;
}
/** En form av is med snö ovanpå. */
export const isform = (klot: Klot[], box: [P3, P3], s = 0.15): G => isnat(klotfalt(klot), box, s);
export function isnat(falt: Falt, box: [P3, P3], s = 0.15): G {
  const g = nat(falt, box, s), n = g.attributes.normal, p = g.attributes.position, ljus = new THREE.Color(IS.ljus), blek = new THREE.Color(IS.mellan), mork = new THREE.Color(IS.mork), sno = new THREE.Color('#ffffff'), snob = new THREE.Color(SNO.mellan);
  const farg = new Float32Array(n.count * 3), c = new THREE.Color();
  for (let i = 0; i < n.count; i++) {
    const upp = n.getY(i), oj = (brus(p.getX(i) * 1.3, p.getY(i) * 1.3, p.getZ(i) * 1.3) - 0.5) * 0.5, sida = Math.max(0, Math.min(1, 0.5 + upp * 0.55 - n.getX(i) * 0.25 + oj));
    if (upp + oj * 0.4 > 0.42) c.copy(snob).lerp(sno, Math.min(1, (upp + oj * 0.4 - 0.42) * 3));
    else c.copy(mork).lerp(blek, Math.min(1, sida * 1.6)).lerp(ljus, Math.max(0, sida - 0.62) * 1.6);
    c.toArray(farg, i * 3);
  }
  return g.setAttribute('color', new THREE.BufferAttribute(farg, 3)).setAttribute('kontur', g.attributes.normal);
}
export function isen(g: G, kant = 0.05) {
  const grupp = new THREE.Group(), m = new THREE.Mesh(g, isfargen);
  m.castShadow = m.receiveShadow = true;
  grupp.add(m, new THREE.Mesh(g.attributes.kontur ? g : konturform(g), kontur(kant, KONTUR)));
  return grupp;
}
export const kedja = (p: [number, number, number, number][], mjuk = 0.3): Klot[] => p.slice(1).map((b, i) => [p[i].slice(0, 3) as P3, b.slice(0, 3) as P3, p[i][3], b[3], mjuk]);

/** Stolpen som den stora håller i med svansen: tjock och stadig, med snö på toppen och en ögla av rep. */
function stolpe(): G[] {
  return [
    farga(cyl(0.13, 0.17, 1.25, '#8a5a3c', 14).translate(0, 0.42, 0), (x, y, z) => (Math.sin(Math.atan2(x, z) * 9 + y * 2) > 0.6 ? '#6e4531' : y > 0.85 ? '#b98258' : '#96633f')),
    pa(svarva([[0.001, 0.12], [0.1, 0.1], [0.17, 0.02], [0.16, -0.04], [0.001, -0.03]], '#ffffff', 16), 0, 1.06, 0), pa(driva(0.5, 0.2, 0.46, 3), 0, 0, 0),
    ...[0.14, 0.24].map((y) => pa(ring(0.185, 0.045, ROD), 0, y, 0, [P / 2, 0.06, 0])),
  ];
}

interface Lage { p: Repplats; slang: Slang; hjul: THREE.Group; ut: number; dit: number; ande: THREE.Vector3; fart: THREE.Vector3; langd: number; rullat: number; knut: THREE.Object3D; hall: ReturnType<Varldsvy['ring']>; tass: THREE.Object3D; tass2: THREE.Object3D | null; pil: Visare }

export class Repvy {
  private lagen: Lage[];
  private f: Fjallet;
  private balten: ReturnType<typeof balte>[] = [];
  private ring: THREE.Object3D | null = null;
  /** Repet på den runda isen, från ryggen på den stora rakt ut till den lilla. */
  private runt = new Slang(20, 7, repfarg, 0.024);
  private runtUt = 0;
  private runtTill = new V3();
  private runtpil = new Visare('skall');
  private runttass: THREE.Mesh;
  /** Dit svansen håller i repet när den stora lyfts. */
  private grepp = new V3();

  constructor(private vy: Varldsvy, kall: Kallpensel) {
    this.f = vy.v.egna as Fjallet;
    this.lagen = this.f.rep.platser.map((p) => {
      const slang = new Slang(40, 7, repfarg, 0.024), { g, hjul } = trissa(), knut = sak(ihop([pa(ring(0.13, 0.05, ROD), 0, -0.12, 0), pa(boll(0.08, MORK, 10), 0, 0.03, 0)]), 0.026), [x, y, z] = p.stolpe, [kx, ky, kz] = p.krok;
      vy.lagg(g, kx, ky - 0.22, kz);
      vy.lagg(slang.g, 0, 0, 0);
      vy.lagg(knut, 0, 0, 0);
      const varst = [vy.bitar.at(-1)!, vy.bitar.at(-2)!];
      varst.forEach((q) => (q.z = kz));
      // Ringen, tassen och pilen.
      const hall = paSno(vy.ring(0.95, 'klibb', 'hall', x, y + 0.05, z)), fran = p.sving!.fran, marke = (s: number) => { const m = new THREE.Mesh(tassmarke('skall', s), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.renderOrder = 1; return m; };
      const tass = marke(1.15), tass2 = p.hiss ? marke(1.15) : null, pil = new Visare('skall');
      vy.lagg(tass, fran[0] - 0.4, fran[1] + 0.04, fran[2]);
      if (tass2) vy.lagg(tass2, p.hiss!.x0 + 0.1, 5.12, -71), (tass2.rotation.z = -0.26);
      vy.lagg(pil.g, 0, 0, z);
      vy.bitar.pop(); // pilen flyttar sig med hunden
      if (p.id !== 'rep2') vy.grepp.set(p.id, () => ({ p: [x, y + 0.42, z], r: 0.16, ut: 0.5 }));
      else vy.grepp.set(p.id, () => (this.f.rep.gor === 'hiss' && this.f.rep.hissad > 0.02 ? { p: [this.grepp.x, this.grepp.y, this.grepp.z], r: 0.05, ut: 0.3 } : { p: [x, y + 0.42, z], r: 0.16, ut: 0.5 }));
      kall.lagg(z, ...stolpe().map((q) => pa(q, x, y, z)));
      return { p, slang, hjul, ut: 0, dit: 0, ande: new V3(kx, ky - 2, kz), fart: new V3(), langd: 0, rullat: 0, knut, hall, tass, tass2, pil };
    });
    this.fasten(kall);
    vy.rot.add(this.runt.g, this.runtpil.g);
    const [mx, my, mz] = this.f.slunga.d.mitt;
    this.runttass = new THREE.Mesh(tassmarke('skall', 1.2), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    this.runttass.renderOrder = 1;
    this.runttass.position.set(mx + 1.2, my + 0.05, mz + 3.4);
    vy.rot.add(this.runttass);
  }
  /** Det som trissorna hänger i: en båge av is över klyftan, en krok av is på väggen och en gran som lutar ut över kanten. */
  private fasten(kall: Kallpensel) {
    const A = HOJD.A, T = HOJD.T, vy = this.vy;
    const bage = isen(isform(kedja([[-3.3, A - 0.5, -27, 0.78], [-3.35, A + 1.6, -27, 0.56], [-2.7, 8.3, -26.7, 0.5], [-0.9, 10.2, -25.9, 0.44], [1.2, 10.86, -25.3, 0.42], [3.6, 10.2, -25.9, 0.44], [5.8, 8.4, -27, 0.5], [6.75, A + 1.6, -27.6, 0.58], [6.7, A - 0.5, -27.6, 0.82]], 0.5), [[-4.6, A - 1.2, -29], [8, 11.8, -24.2]]));
    vy.lagg(bage, 0, 0, 0);
    Object.assign(vy.bitar.at(-1)!, { z: -26, d: 6 });
    const [kx, kz] = KROKAR.rep2, krok = isen(isform(kedja([[kx, T - 0.6, kz, 0.86], [kx - 0.3, T + 1.4, kz + 0.1, 0.6], [kx + 0.2, 13.4, kz + 1, 0.5], [kx + 1.3, 14.4, -72.6, 0.42], [0.4, 14.3, -71.2, 0.34], [0.95, 13.72, -70.75, 0.26]], 0.4), [[-4.2, T - 0.8, -77], [2, 15.4, -70]], 0.14));
    vy.lagg(krok, 0, 0, 0);
    Object.assign(vy.bitar.at(-1)!, { z: -73, d: 8 });
    // Granen har blåst nästan omkull. Den växer vid sidan av, lutar ut över kanten och ser ut som alla andra granar.
    const [gx, gz] = KROKAR.rep3, stam = new THREE.CatmullRomCurve3([new V3(gx, T - 0.4, gz), new V3(gx + 0.1, T + 0.7, gz + 0.1), new V3(gx - 0.85, T + 1.8, gz + 0.45), new V3(10.2, 12.8, -72.4), new V3(8.2, 13.02, -71.6), new V3(7.3, 13.45, -71.25)]), L = stam.getLength();
    const bark = farga(new THREE.TubeGeometry(stam, 22, 0.15, 9), (x, y, z) => (Math.sin(Math.hypot(x - gx, y - T, z - gz) * 7) > 0.72 ? '#5a3b33' : '#7d5340'));
    kall.lagg(gz + 2, bojd(gran(4.9, 6, 4)[0], stam, L - 4.7, 0.74), bark.toNonIndexed().deleteAttribute('uv'), pa(driva(1.3, 0.5, 1.1, 5), gx, T, gz), pa(klump(0.6, 0.5, 0.5, 8), gx + 0.7, T + 0.1, gz - 1));
    // Mjuka drivor i botten av klyftorna, där den som missar landar.
    for (const [x, z, b, h, d, n] of [[1.4, -25.2, 2.6, 0.24, 2, 1], [-0.6, -29.8, 2, 0.3, 1.6, 2], [3.2, -20.4, 1.7, 0.26, 1.3, 3], [2.2, -70.6, 2.2, 0.22, 1.8, 4], [10.4, -66, 2, 0.4, 1.7, 5], [-11.5, -31.4, 1.8, 0.5, 1.3, 6]]) kall.lagg(z, pa(driva(b, h, d, n + 20), x, 0, z));
  }

  /** Körs när hundarna har fått sina ställningar, så att repet slutar precis i bältet. */
  rita(hundar: readonly Hund[], t: number, dt: number) {
    const { v } = this.vy, r = this.f.rep, L = v.med('skall'), S = v.med('klibb'), film = this.vy.film;
    if (!this.balten.length) {
      this.balten = hundar.map((h) => balte(h));
      // Resten av repet ligger i en ring på ryggen.
      this.ring = sak(ihop([0, 1, 2].map((k) => farga(new THREE.TorusGeometry(0.2 - k * 0.014, 0.047, 7, 22).rotateX(P / 2).rotateZ((k - 1) * 0.1).translate(0.02 * (k - 1), k * 0.066, 0.012 * k), (x, _y, z) => (Math.sin(Math.atan2(x, z) * 15 + k) > 0.5 ? MORK : k === 1 ? '#f0515f' : ROD)))), 0.026);
      this.ring.position.copy(this.balten[S].rygg).add(new V3(0, 0.03, -0.12));
      hundar[S].f.kropp.add(this.ring);
    }
    const rygg = (i: number) => hundar[i].f.kropp.localToWorld(this.balten[i].rygg.clone()), liten = v.hundar[L], stor = v.hundar[S];
    let ute = 0;
    for (const q of this.lagen) {
      const { p } = q, haller = stor.fast === p.id || (r.gor === 'hiss' && p.id === 'rep2'), har = r.nu === p && r.gor !== 'vila', K = new V3(p.krok[0], p.krok[1], p.krok[2]);
      q.ut = haller ? Math.min(1, q.ut + dt / 0.34) : Math.max(0, q.ut - dt / 0.26);
      ute = Math.max(ute, q.ut);
      const rycks = liten.ombord === 'repet' && r.gor === 'vila' && haller;
      q.dit += ((har || rycks ? 1 : 0) - q.dit) * Math.min(1, dt * (har ? 16 : 7));
      if (har && r.gor === 'sving') q.dit = 1;
      q.slang.g.visible = q.ut > 0.01;
      q.knut.visible = q.ut > 0.75 && q.dit < 0.6;
      // Från ryggen på den stora, eller från svansen när den hänger i den.
      const hissas = r.gor === 'hiss' && p.id === 'rep2' && r.hissad > 0.02, A = rygg(S);
      if (hissas) {
        const h = hundar[S].f.svans.getWorldPosition(new V3());
        this.grepp.set(h.x + (K.x - h.x) * 0.1, h.y + 0.62, h.z + (K.z - h.z) * 0.1);
        A.copy(this.grepp).add(new V3(0, 0.05, 0));
      }
      if (q.ut > 0.01) {
        // Är den lilla inte framme hänger änden och gungar under trissan.
        const los = new V3(K.x + 0.22 + Math.sin(t * 1.7) * 0.22, K.y - 2.5, K.z + Math.cos(t * 1.3) * 0.12), mal = los.lerp(rygg(L), mjukt(q.dit));
        const over = Math.sign(mal.x - K.x || 1), slak = (1 - r.spant * +har) * (hissas ? 0 : 1), v1 = new V3(K.x - over * 0.2, K.y - 0.2, K.z), v2 = new V3(K.x + over * 0.2, K.y - 0.2, K.z), topp = new V3(K.x, K.y + 0.01, K.z);
        const vag: THREE.Vector3[] = [], hang = (a: THREE.Vector3, b: THREE.Vector3, djup: number, n: number, darr: number) => { for (let i = 0; i < n; i++) { const f = i / n, u = new V3().lerpVectors(a, b, f); u.y -= 4 * djup * f * (1 - f); u.x += Math.sin(f * P) * darr; vag.push(u); } };
        const skalv = har && r.gor !== 'hiss' ? Math.sin(t * 47) * 0.012 * r.spant : 0;
        hang(A, v1, 0.9 * slak + 0.05, 18, skalv);
        vag.push(v1, new V3().lerpVectors(v1, topp, 0.6).add(new V3(0, 0.05, 0)), topp, new V3().lerpVectors(v2, topp, 0.6).add(new V3(0, 0.05, 0)));
        const kort = mal.distanceTo(v2), lang = r.gor === 'hiss' || r.gor === 'ryck' ? 0.12 : har ? 0.35 * slak : 0;
        hang(v2, mal, Math.min(lang, kort * 0.2), 17, r.gor === 'sving' ? 0 : skalv);
        vag.push(mal);
        q.knut.position.copy(mal);
        // Det skjuter iväg längs vägen, och rycks tillbaka samma väg.
        const l = [0];
        for (let i = 1; i < vag.length; i++) l.push(l[i - 1] + vag[i].distanceTo(vag[i - 1]));
        const tot = l.at(-1)! * (1 - (1 - q.ut) ** 2), ner = q.ut < 1 ? Math.sin(q.ut * P) * 0.5 : 0, n = q.slang.n, punkter: THREE.Vector3[] = [];
        for (let i = 0, k = 1; i < n; i++) {
          const s = (tot * i) / (n - 1);
          while (k < vag.length - 1 && l[k] < s) k++;
          const u = new V3().lerpVectors(vag[k - 1], vag[k], Math.max(0, Math.min(1, (s - l[k - 1]) / (l[k] - l[k - 1] || 1))));
          u.y += Math.sin((i / n) * 9 + t * 20) * ner * 0.12;
          punkter.push(u);
        }
        q.slang.satt(punkter, (i) => R_REP * (0.94 + 0.1 * Math.abs(Math.sin(i * 1.7))));
        // Trissan rullar med när repet löper.
        if (q.langd) q.rullat += (kort - q.langd) / 0.2;
        q.langd = kort;
        q.hjul.rotation.z = -over * q.rullat;
      } else q.langd = 0;

      // Vad man ska göra: håll här, ställ dig här och spring ditåt.
      const nara = Math.abs(stor.z - p.stolpe[2]) < 17 && this.behovs(p), pa = haller && r.nu === p;
      q.hall.rita(t, dt, { visa: !film && nara && Math.abs(stor.y - p.stolpe[1]) < 1.6, nara: Math.hypot(stor.x - p.stolpe[0], stor.z - p.stolpe[2]) < 1.9, haller });
      const sving = p.sving!, borta = r.gor === 'sving' || r.gor === 'hiss' || r.gor === 'ryck' || liten.ombord === 'repet', hojden = Math.abs(liten.y - sving.fran[1]) < 1.2, d = Math.sign(sving.till[0] - sving.fran[0]);
      const puls = 1 + Math.sin(t * 3.1) * 0.05, visa1 = !film && nara && !borta && hojden && (liten.x - sving.fran[0]) * d < 1.6;
      q.tass.visible = visa1;
      q.tass.scale.setScalar(puls);
      let pil: [number, number, number, number] | null = null;
      if (r.nu === p && r.gor === 'redo' && r.spant > 0.5) pil = [liten.x + 0.2, liten.y + 1.75, liten.z, -d * (P / 2)];
      if (r.nu === p && r.gor === 'sving') pil = [liten.x, liten.y + 1.7, liten.z + 0.3, -Math.sign(r.fart || 1) * d * (P / 2)];
      if (r.nu === p && r.gor === 'hiss') pil = [liten.x, liten.y + 1.75, liten.z, -P / 2];
      if (q.tass2) {
        const dar = nara && liten.x > 4.6 && liten.y > 2.4 && liten.y < 6.6 && r.gor !== 'hiss';
        q.tass2.visible = !film && dar;
        q.tass2.scale.setScalar(puls);
      }
      if (pil) q.pil.g.position.set(pil[0], pil[1], pil[2]);
      q.pil.rita(t, dt, !film && !!pil && pa, pil?.[3] ?? -P / 2);
    }
    ute = Math.max(ute, this.paIsen(rygg, L, S, t, dt));
    // Ringen på ryggen krymper när repet är ute.
    this.ring!.scale.setScalar(Math.max(0.001, (1 - ute * 0.86) * repfilm.kvar));
    this.balten.forEach((q) => (q.m.visible = repfilm.kvar > 0.05));
  }
  /** På den runda isen går repet rakt från den ena till den andra. Står den lilla utanför ligger änden löst på isen och väntar. */
  private paIsen(rygg: (i: number) => THREE.Vector3, L: number, S: number, t: number, dt: number) {
    const q = this.f.slunga, liten = this.vy.v.hundar[L], [mx, my, mz] = q.d.mitt, ute = Math.hypot(liten.x - mx, liten.z - mz), kan = liten.ombord === 'slungan' || (ute < q.d.rep + 0.5 && Math.abs(liten.y - my) < 0.5 && !liten.ombord), behovs = !q.uppe(liten);
    this.runtUt = q.haller && behovs ? Math.min(1, this.runtUt + dt / 0.3) : Math.max(0, this.runtUt - dt / 0.24);
    this.runt.g.visible = this.runtUt > 0.01;
    const visa = !this.vy.film && behovs && !q.snurrar && Math.abs(liten.z - mz) < 11 && Math.abs(liten.y - my) < 1;
    this.runttass.visible = visa;
    this.runttass.scale.setScalar(1 + Math.sin(t * 3.1) * 0.05);
    // När allt är klart att börja: spring åt sidan.
    this.runtpil.g.position.set(liten.x + 0.2, liten.y + 1.7, liten.z);
    this.runtpil.rita(t, dt, visa && q.haller && kan, -P / 2);
    if (!this.runt.g.visible) return 0;
    const a = rygg(S), b = kan ? rygg(L) : new V3(mx + 1.2, my + 0.1, mz + 3.2);
    this.runtTill.lerp(b, q.snurrar ? 1 : Math.min(1, dt * 12));
    const slut = new V3().lerpVectors(a, this.runtTill, 1 - (1 - this.runtUt) ** 2), spant = q.snurrar ? Math.min(1, q.fart / 2) : 0.15, n = this.runt.n;
    this.runt.satt(Array.from({ length: n }, (_, i) => {
      const f = i / (n - 1), p = new V3().lerpVectors(a, slut, f);
      p.y = Math.max(my + 0.1, p.y - 4 * f * (1 - f) * 0.75 * (1 - spant));
      p.x += Math.sin(f * 7 + t) * 0.12 * (1 - spant);
      return p;
    }), (i) => R_REP * (0.94 + 0.1 * Math.abs(Math.sin(i * 1.7))));
    return this.runtUt;
  }
  /** Används stolpen just nu? */
  private behovs(p: Repplats) {
    const { hundar } = this.vy.v, v = this.vy.v, uppe = (h: (typeof hundar)[number]) => h.y > HOJD.T - 0.6;
    if (p.id === 'rep1') return this.f.ras[0].f < 1 && !hundar.every((h) => h.z < -33);
    if (p.id === 'rep2') return !uppe(hundar[v.med('klibb')]);
    return hundar[v.med('klibb')].z < -72 && (!uppe(hundar[v.med('skall')]) || !v.ben.has(0)) && hundar.some((h) => h.z > -80);
  }
}
