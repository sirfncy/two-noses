import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Fjallet } from '../regler/fjallet';
import type { Repplats } from '../regler/repet';
import { HOJD, KLYKOR, KROKAR, LYKTOR, STENAR } from '../varldar/norrskensfjallet';
import { IS, isfargen, KONTUR, SNO } from './fjallfarg';
import type { Kallpensel } from './fjall';
import { bagskymd } from './fjallsikt';
import { driva, gran, klump, svarva, MJUKA } from './fjallvaxt';
import { boll, cyl, farga, hud, ihop, kantad, kontur, konturform, pa, ring, sak, utanSkugga } from './former';
import type { Hund } from './hund';
import { klotfalt, nat, type Falt, type P3 } from './mjuk';
import { Visare } from './pilar';
import { tassmarke } from './ringar';
import { Slang } from './slang';
import type { Varldsvy } from './varldsvy';
import { paSno } from './fjalltecken';
import type { Klot } from '../karaktarer/typ';
import type { Vinschvy } from './vinschvy';

/**
 * Det röda repet i bild. Runt båda hundarna sitter ett bälte, och resten ligger i en ring på ryggen på den stora.
 * Vid varje stolpe hänger repet framme från början: från öglan på stolpen upp över trissan och ner till en ögla där den lilla ska stå.
 * När den stora tar tag i stolpen flyttar sig den ena änden till dess rygg, och den andra till den lillas bälte.
 */
const ROD = '#e63f52', MORK = '#a8263c', LJUS = '#ff8a8c';
const P = Math.PI, V3 = THREE.Vector3;
const klamrad = (x: number) => Math.max(0, Math.min(1, x));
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

/** En kluven pinne i snön, där öglan hänger och väntar på den lilla. */
const klyka = (): G[] => [
  farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0.02, -0.2, 0), new V3(-0.02, 0.3, 0), new V3(0.01, 0.66, 0), new V3(-0.1, 0.9, 0.01), new V3(-0.17, 1.12, 0)]), 12, 0.045, 7), (_x, y) => (y > 0.8 ? '#9a6b49' : '#6b4a34')),
  farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0.01, 0.6, 0), new V3(0.12, 0.8, 0.01), new V3(0.2, 1.02, 0.02)]), 7, 0.036, 7), (_x, y) => (y > 0.8 ? '#9a6b49' : '#6b4a34')),
  pa(boll(0.055, '#ffffff', 8), -0.17, 1.14, 0, [0, 0, 0.4], [1.2, 0.8, 1]), pa(boll(0.045, '#ffffff', 8), 0.2, 1.04, 0.02, [0, 0, -0.4], [1.2, 0.8, 1]), pa(driva(0.36, 0.15, 0.32, 8), 0, 0, 0),
];
/** Trissans radie där repet ligger, och hur långt under fästet den sitter. */
const HJUL = 0.25, NER = 0.22;
/** Hur många ringar av slangen som ligger på var sida om trissan och runt den. */
const [SIDA_A, RUNT, SIDA_B] = [19, 9, 20];

/** En av repets ändar. Den flyttar sig mjukt varje gång den byter fäste. */
class Ande {
  private hur = '';
  private t = 1;
  private fran = new V3();
  readonly p = new V3();
  /** `hur` är vad den sitter i, `mal` var det är just nu och `sek` hur lång tid bytet tar. */
  steg(hur: string, mal: THREE.Vector3, sek: number, dt: number) {
    if (!this.hur) this.hur = hur;
    else if (hur !== this.hur) (this.hur = hur), (this.t = 0), this.fran.copy(this.p);
    this.t = Math.min(1, this.t + dt / sek);
    return this.p.lerpVectors(this.fran, mal, this.t < 1 ? mjukt(this.t) : 1);
  }
  get framme() { return this.t >= 1; }
}
interface Lage { p: Repplats; slang: Slang; hjul: THREE.Group; a: Ande; b: Ande; /** Där öglan hänger och väntar på den lilla. */ lost: THREE.Vector3; langd: number; rullat: number; spand: number; knutA: THREE.Object3D; knutB: THREE.Object3D; hall: ReturnType<Varldsvy['ring']>; tass: THREE.Object3D; tass2: THREE.Object3D | null; pil: Visare }

export class Repvy {
  private lagen: Lage[];
  private f: Fjallet;
  private balten: ReturnType<typeof balte>[] = [];
  private ring: THREE.Object3D | null = null;
  /** Ringen på ryggen är så här stor. Där det redan hänger ett rep är den nästan borta. */
  private rulle = 1;
  /** Repet på den runda isen, från pålen eller ryggen på den stora ut till den lilla. */
  private runt = new Slang(30, 7, repfarg, 0.024);
  private runtA = new Ande();
  private runtB = new Ande();
  private runtSpand = 0;
  private runtknut: THREE.Object3D;
  private runtpil = new Visare('skall');
  private runttass: THREE.Mesh;
  /** Repet mellan hundarna vid isplätten. Det håller ihop dem tills båda är över. */
  private mellan = new Slang(26, 7, repfarg, 0.024);
  private ute = 0;
  private ivagen: [number, number, number][];
  /** Dit svansen håller i repet när den stora vevas upp. */
  private grepp = new V3();

  constructor(private vy: Varldsvy, kall: Kallpensel, private vinsch: Vinschvy) {
    this.f = vy.v.egna as Fjallet;
    const ogla = () => utanSkugga(sak(ihop([pa(ring(0.15, 0.05, ROD), 0, -0.15, 0), pa(boll(0.08, MORK, 10), 0, 0.02, 0)]), 0.026));
    const marke = (s: number) => { const m = new THREE.Mesh(tassmarke('skall', s), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.renderOrder = 1; return m; };
    this.lagen = this.f.rep.platser.map((p) => {
      const slang = new Slang(SIDA_A + RUNT + SIDA_B, 7, repfarg, 0.024), { g, hjul } = trissa(), [knutA, knutB] = [ogla(), ogla()], [x, y, z] = p.stolpe, [kx, ky, kz] = p.krok;
      utanSkugga(hjul), utanSkugga(knutA), utanSkugga(knutB);
      vy.lagg(g, kx, ky - NER, kz);
      vy.lagg(slang.g, 0, 0, 0);
      vy.bitar.at(-1)!.z = kz;
      for (const k of [knutA, knutB]) vy.lagg(k, 0, 0, 0), (vy.bitar.at(-1)!.z = kz);
      // Ringen, tassen och pilen.
      const hall = paSno(vy.ring(0.95, 'klibb', 'hall', x, y + 0.05, z)), fran = p.sving!.fran, pinne = KLYKOR[p.id], hylla = this.f.vinsch.d.hylla, gy = this.f.vinsch.d.vev[1];
      const tass = marke(1.15), tass2 = pinne ? null : marke(1.15), pil = new Visare('skall');
      vy.lagg(tass, fran[0] - 0.4, fran[1] + 0.04, fran[2]);
      // Från den sista trissan hänger öglan rakt ner över hyllan, och under den ställer sig den lilla.
      const lost = pinne ? new V3(pinne[0] + 0.02, pinne[1] + 0.97, pinne[2] + 0.07) : new V3(kx + 0.35, gy + 1.35, kz + 0.1);
      if (pinne) kall.lagg(pinne[2], ...klyka().map((q) => pa(q, ...pinne)));
      else vy.lagg(tass2!, lost.x + 0.25, gy + 0.05, Math.min(lost.z + 0.5, hylla[3] - 1));
      vy.lagg(pil.g, 0, 0, z);
      vy.bitar.pop(); // pilen flyttar sig med hunden
      if (p.id !== this.f.vinsch.d.rep) vy.grepp.set(p.id, () => ({ p: [x, y + 0.42, z], r: 0.16, ut: 0.5 }));
      else vy.grepp.set(p.id, () => (this.f.vinsch.lage !== 'mark' ? { p: [this.grepp.x, this.grepp.y, this.grepp.z], r: 0.05, ut: 0.3 } : { p: [x, y + 0.42, z], r: 0.16, ut: 0.5 }));
      kall.lagg(z, ...stolpe().map((q) => pa(q, x, y, z)));
      return { p, slang, hjul, a: new Ande(), b: new Ande(), lost, langd: 0, rullat: 0, spand: 0, knutA, knutB, hall, tass, tass2, pil };
    });
    this.fasten(kall);
    const [mx, my, mz] = this.f.slunga.d.mitt;
    vy.lagg(this.runt.g, 0, 0, 0);
    vy.bitar.at(-1)!.z = mz;
    this.ivagen = [...vy.v.bana.skalar.slice(0, 1).map((q): [number, number, number] => [q.x, q.z, 1.3]), ...LYKTOR.slice(0, 1).map(([x, , z]): [number, number, number] => [x, z, 0.4]), ...STENAR.slice(0, 1).map(([x, , z, r]): [number, number, number] => [x, z, r + 0.2])];
    vy.lagg(this.mellan.g, 0, 0, 0);
    Object.assign(vy.bitar.at(-1)!, { z: this.f.kulan.d.z, d: 26 });
    this.runtknut = vy.lagg(sak(ihop([pa(ring(0.15, 0.05, ROD), 0.13, 0, 0.05, [P / 2, 0, 0]), pa(boll(0.08, MORK, 10), 0, 0.01, 0)]), 0.026), mx + 1.2, my + 0.08, mz + 3.1);
    vy.rot.add(this.runtpil.g);
    this.runttass = vy.lagg(marke(1.2), mx + 1.2, my + 0.05, mz + 3.4) as THREE.Mesh;
  }
  /** Det som trissorna hänger i: en båge av is över klyftan, en krok av is på väggen och en gran som lutar ut över kanten. */
  private fasten(kall: Kallpensel) {
    const A = HOJD.A, T = HOJD.T, vy = this.vy;
    const bagen: [number, number, number, number][] = [[-3.3, A - 0.5, -27, 0.78], [-3.35, A + 1.6, -27, 0.56], [-2.7, 8.3, -26.7, 0.5], [-0.9, 10.2, -25.9, 0.44], [1.2, 10.86, -25.3, 0.42], [3.6, 10.2, -25.9, 0.44], [5.8, 8.4, -27, 0.5], [6.75, A + 1.6, -27.6, 0.58], [6.7, A - 0.5, -27.6, 0.82]], bage = isen(isform(kedja(bagen, 0.5), [[-4.6, A - 1.2, -29], [8, 11.8, -24.2]]));
    vy.lagg(bage, 0, 0, 0);
    vy.skymmare.push(...bagskymd(bagen));
    Object.assign(vy.bitar.at(-1)!, { z: -26, d: 6 });
    const [kx, kz] = KROKAR.rep2, krok = isen(isform(kedja([[kx, T - 0.6, kz, 0.86], [kx - 0.3, T + 1.4, kz + 0.1, 0.6], [kx + 0.3, 13.3, kz + 0.5, 0.5], [kx + 1.6, 14.3, -72.3, 0.42], [0.3, 14.3, -71.2, 0.34], [0.95, 13.72, -70.75, 0.26]], 0.4), [[-4.4, T - 0.8, -75.4], [2, 15.4, -70]], 0.14));
    vy.lagg(krok, 0, 0, 0);
    Object.assign(vy.bitar.at(-1)!, { z: -73, d: 8 });
    // Granen har blåst nästan omkull. Den växer vid sidan av, lutar ut över kanten och ser ut som alla andra granar.
    const [gx, gz] = KROKAR.rep3, stam = new THREE.CatmullRomCurve3([new V3(gx, T - 0.4, gz), new V3(gx + 0.1, T + 0.7, gz + 0.1), new V3(gx - 0.85, T + 1.8, gz + 0.45), new V3(10.2, 12.8, -72.4), new V3(8.2, 13.02, -71.6), new V3(7.3, 13.45, -71.25)]), L = stam.getLength();
    const bark = farga(new THREE.TubeGeometry(stam, 22, 0.15, 9), (x, y, z) => (Math.sin(Math.hypot(x - gx, y - T, z - gz) * 7) > 0.72 ? '#5a3b33' : '#7d5340'));
    kall.lagg(gz + 2, bojd(gran(4.9, 6, 4)[0], stam, L - 4.7, 0.74), bark.toNonIndexed().deleteAttribute('uv'), pa(driva(1.3, 0.5, 1.1, 5), gx, T, gz), pa(klump(0.6, 0.5, 0.5, 8), gx + 0.7, T + 0.1, gz - 1));
    // Mjuka drivor i botten av klyftorna, där den som missar landar.
    for (const [x, z, b, h, d, n] of MJUKA) kall.lagg(z, pa(driva(b, h, d, n + 20), x, 0, z));
  }

  /** Repet runt trissan: där det kommer upp till hjulet, punkterna över toppen och där det lämnar det. Det går alltid medsols, från den stora till den lilla. */
  private overHjulet([kx, ky, kz]: readonly [number, number, number], a: THREE.Vector3, b: THREE.Vector3) {
    const cy = ky - NER, vinkel = (q: THREE.Vector3, s: number) => { const dx = q.x - kx, dy = q.y - cy; return Math.atan2(dy, dx) + s * Math.acos(HJUL / Math.max(HJUL + 0.02, Math.hypot(dx, dy))); };
    const fa = vinkel(a, -1);
    let fb = vinkel(b, 1);
    while (fb > fa) fb -= 2 * P;
    while (fb < fa - 2 * P) fb += 2 * P;
    return Array.from({ length: RUNT }, (_, i) => { const v = fa + ((fb - fa) * i) / (RUNT - 1); return new V3(kx + Math.cos(v) * HJUL, cy + Math.sin(v) * HJUL, kz); });
  }
  /** Körs när hundarna har fått sina ställningar, så att repet slutar precis i bältet. */
  rita(hundar: readonly Hund[], t: number, dt: number) {
    const { v } = this.vy, r = this.f.rep, w = this.f.vinsch, L = v.med('skall'), S = v.med('klibb'), film = this.vy.film;
    if (!this.balten.length) {
      this.balten = hundar.map((h) => balte(h));
      // Resten av repet ligger i en ring på ryggen.
      this.ring = sak(ihop([0, 1, 2].map((k) => farga(new THREE.TorusGeometry(0.2 - k * 0.014, 0.047, 7, 22).rotateX(P / 2).rotateZ((k - 1) * 0.1).translate(0.02 * (k - 1), k * 0.066, 0.012 * k), (x, _y, z) => (Math.sin(Math.atan2(x, z) * 15 + k) > 0.5 ? MORK : k === 1 ? '#f0515f' : ROD)))), 0.026);
      this.ring.position.copy(this.balten[S].rygg).add(new V3(0, 0.03, -0.12));
      hundar[S].f.kropp.add(this.ring);
    }
    const rygg = (i: number) => hundar[i].f.kropp.localToWorld(this.balten[i].rygg.clone()), liten = v.hundar[L], stor = v.hundar[S];
    let framme = false;
    for (const q of this.lagen) {
      const { p, lost } = q, vinsch = p.id === w.d.rep, haller = stor.fast === p.id, har = r.nu === p && r.gor !== 'vila', K = new V3(...p.krok), behovs = this.behovs(p);
      framme ||= behovs && Math.abs(stor.z - p.stolpe[2]) < 13;
      // ---------- Den änden som den stora har ----------
      const iRepet = vinsch && w.lage !== 'mark', fri = vinsch && !iRepet && w.hakad && (w.klar() || w.grepp().length > 0);
      let A: THREE.Vector3;
      if (iRepet) {
        // Svansen håller i repet en bit ovanför rumpan, i linje med det.
        const fast = hundar[S].f.svans.getWorldPosition(new V3()), over = this.vinsch.runtom(K, fast).at(-1) ?? K;
        const upp = over.clone().sub(fast).normalize();
        this.grepp.copy(fast).addScaledVector(upp, 0.38);
        A = q.a.steg('svans', this.grepp, 0.18, dt);
        hundar[S].omSvansen(upp, { p: [this.grepp.x, this.grepp.y, this.grepp.z], r: 0.05, ut: 0.3 }, t);
      } else if (fri) A = q.a.steg('fri', new V3(K.x + Math.sin(t * 1.3) * 0.07, w.klar() ? K.y - 1.75 : Math.min(K.y - 1.75, 1.45 + w.inne), K.z + 0.04), 0.4, dt);
      else if (haller) A = q.a.steg('rygg', rygg(S), 0.3, dt);
      else { const dx = K.x - p.stolpe[0], dz = K.z - p.stolpe[2], l = Math.hypot(dx, dz); A = q.a.steg('stolpe', new V3(p.stolpe[0] + (dx / l) * 0.2, p.stolpe[1] + 0.26, p.stolpe[2] + (dz / l) * 0.2), 0.3, dt); }
      // ---------- Den änden som den lilla har ----------
      const rycks = liten.ombord === 'repet' && r.gor === 'vila' && haller, bar = vinsch && !w.hakad && !w.klar() && w.paHyllan(liten);
      const gungar = new V3(Math.sin(t * 1.7) * (vinsch || p.id === 'rep1' ? 0 : 0.1), 0, 0);
      const B = vinsch && w.hakad ? q.b.steg('trumma', this.vinsch.ur(), 0.32, dt) : har || rycks || bar ? q.b.steg('balte', rygg(L), r.gor === 'sving' && har ? 0.05 : 0.22, dt) : q.b.steg('lost', gungar.add(lost), 0.45, dt);
      const lossB = !(vinsch && w.hakad) && !(har || rycks || bar);
      // Vyn har redan sagt om knutarna är nära nog att ritas.
      q.knutB.visible &&= lossB || !q.b.framme;
      q.knutB.position.copy(B);
      q.knutA.visible &&= fri;
      q.knutA.position.copy(A);
      // Är det spänt är det rakt, annars hänger det i en båge.
      const spant = iRepet ? 1 : har ? r.spant : vinsch && w.hakad && haller ? 0.55 + Math.min(0.45, w.fart * 2) : rycks ? 1 : 0;
      q.spand += (spant - q.spand) * Math.min(1, dt * (spant > q.spand ? 14 : 5));
      const runt = this.overHjulet(p.krok, A, B), slak = 1 - q.spand, skalv = har ? Math.sin(t * 47) * 0.012 * r.spant : 0, punkter: THREE.Vector3[] = [];
      /** En bit rep mellan två punkter, eller genom flera. */
      const hang = (vag: THREE.Vector3[], n: number, djup: number, slut: boolean) => {
        const l = [0];
        for (let i = 1; i < vag.length; i++) l.push(l[i - 1] + vag[i].distanceTo(vag[i - 1]));
        for (let i = 0, k = 1; i < n; i++) {
          const f = i / (slut ? n - 1 : n), s_ = f * l.at(-1)!;
          while (k < vag.length - 1 && l[k] < s_) k++;
          const u = new V3().lerpVectors(vag[k - 1], vag[k], Math.max(0, Math.min(1, (s_ - l[k - 1]) / (l[k] - l[k - 1] || 1))));
          u.y -= 4 * djup * f * (1 - f);
          u.x += Math.sin(f * P) * skalv;
          punkter.push(u);
        }
      };
      const till = iRepet || fri ? this.vinsch.runtom(runt[0], A).reverse() : [];
      hang([A, ...till, runt[0]], SIDA_A, iRepet || fri ? 0 : Math.min(0.8, A.distanceTo(runt[0]) * 0.09) * slak + 0.03, false);
      punkter.push(...runt.slice(0, -1));
      const kort = B.distanceTo(runt[RUNT - 1]);
      // Den lösa öglan hänger rakt ner. Allt annat hänger i en båge.
      hang([runt[RUNT - 1], B], SIDA_B + 1, Math.min(0.6, kort * 0.08) * slak * (B.x > K.x - 1 && lossB ? 0.1 : 1) + (r.gor === 'sving' && har ? 0 : 0.03), true);
      q.slang.satt(punkter, (i) => R_REP * (0.94 + 0.1 * Math.abs(Math.sin(i * 1.7))));
      // Trissan rullar med när repet löper.
      const loper = vinsch && w.hakad ? w.inne : -kort;
      if (q.b.framme && q.langd) q.rullat += Math.max(-0.3, Math.min(0.3, loper - q.langd)) / HJUL;
      q.langd = loper;
      q.hjul.rotation.z = -q.rullat;

      // Vad man ska göra: håll här, ställ dig här och spring ditåt.
      const nara = Math.abs(stor.z - p.stolpe[2]) < 17 && behovs, pa_ = haller && r.nu === p;
      q.hall.rita(t, dt, { visa: !film && nara && !iRepet && Math.abs(stor.y - p.stolpe[1]) < 1.6, nara: Math.hypot(stor.x - p.stolpe[0], stor.z - p.stolpe[2]) < 1.9, haller });
      const sving = p.sving!, borta = r.gor === 'sving' || r.gor === 'ryck' || liten.ombord === 'repet', hojden = Math.abs(liten.y - sving.fran[1]) < 1.2, d = Math.sign(sving.till[0] - sving.fran[0]);
      const puls = 1 + Math.sin(t * 3.1) * 0.05, visa1 = !film && nara && !borta && hojden && (liten.x - sving.fran[0]) * d < 1.6;
      q.tass.visible = visa1;
      q.tass.scale.setScalar(puls);
      if (q.tass2) (q.tass2.visible = !film && nara && !borta && w.klar() && w.paHyllan(liten)), q.tass2.scale.setScalar(puls);
      let pil: [number, number, number, number] | null = null;
      if (r.nu === p && r.gor === 'redo' && r.spant > 0.5) pil = [liten.x + 0.2, liten.y + 1.75, liten.z, -d * (P / 2)];
      if (r.nu === p && r.gor === 'sving') pil = [liten.x, liten.y + 2.35, liten.z + 0.3, -Math.sign(r.fart || 1) * d * (P / 2)];
      if (pil) q.pil.g.position.set(pil[0], pil[1], pil[2]);
      q.pil.rita(t, dt, !film && !!pil && pa_, pil?.[3] ?? -P / 2);
    }
    framme = this.paIsen(rygg, L, S, t, dt) || framme;
    framme = this.mellanDem(rygg, L, S, dt) || framme;
    // Ringen på ryggen krymper där ett rep redan hänger framme.
    this.rulle += ((framme ? 0.14 : 1) - this.rulle) * Math.min(1, dt * 2.4);
    this.ring!.scale.setScalar(Math.max(0.001, this.rulle * repfilm.kvar));
    this.balten.forEach((q) => (q.m.visible = repfilm.kvar > 0.05));
  }
  /** Vid isplätten hänger repet mellan dem. Är huvudets väg emellan dem är det upprullat på ryggen, annars skulle det bli överkört. */
  private mellanDem(rygg: (i: number) => THREE.Vector3, L: number, S: number, dt: number) {
    const { kulan } = this.f, { hundar } = this.vy.v, [a, b] = [hundar[S], hundar[L]], sida = (h: { z: number }) => h.z > kulan.d.z, behovs = !kulan.lost && repfilm.kvar >= 1 && a.z > kulan.d.bort - 3 && b.z > kulan.d.bort - 3 && sida(a) === sida(b)
      // Står skålen eller något annat mellan dem är det också upprullat, i stället för att gå rakt igenom.
      && this.ivagen.every(([x, z, r]) => { const dx = b.x - a.x, dz = b.z - a.z, f = klamrad(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(a.x + dx * f - x, a.z + dz * f - z) > r; });
    this.ute += ((behovs ? 1 : 0) - this.ute) * Math.min(1, dt * (behovs ? 7 : 12));
    this.mellan.g.visible = this.ute > 0.03;
    if (!this.mellan.g.visible) return behovs;
    const A = rygg(S), B = rygg(L).lerp(A, 1 - this.ute), { n } = this.mellan, mark = kulan.d.y + 0.09;
    // Medan det rullas ut eller in släpar den lösa änden på snön, i stället för att stå rakt ut i luften.
    B.y += (mark - B.y) * Math.sin(Math.min(1, this.ute * 1.04) * P);
    const langd = A.distanceTo(B), drar = kulan.ryck.some(Boolean), slak = drar ? 0 : klamrad((6.4 - langd) / 3.4), tvar = new V3(B.z - A.z, 0, A.x - B.x).normalize();
    this.mellan.satt(Array.from({ length: n }, (_, i) => {
      const f = i / (n - 1), u = new V3().lerpVectors(A, B, f), hang = 4 * f * (1 - f);
      u.addScaledVector(tvar, Math.sin(f * P) * Math.sin(f * 6.1) * 0.55 * slak);
      // Det hänger ner till snön och ligger där.
      const y = u.y - hang * (0.16 + 1.5 * slak) * Math.min(1, langd / 1.6);
      u.y = y > mark + 0.2 ? y : mark + 0.2 * Math.exp((y - mark - 0.2) / 0.2);
      return u;
    }), (i) => R_REP * (0.94 + 0.1 * Math.abs(Math.sin(i * 1.7))));
    return behovs;
  }
  /** På den runda isen ligger repet från pålen ut till den lillas plats. Håller den stora i pålen går det rakt från den ena till den andra. */
  private paIsen(rygg: (i: number) => THREE.Vector3, L: number, S: number, t: number, dt: number) {
    const q = this.f.slunga, { hundar } = this.vy.v, liten = hundar[L], [mx, my, mz] = q.d.mitt, ute = Math.hypot(liten.x - mx, liten.z - mz), kan = liten.ombord === 'slungan' || (ute < q.d.rep + 0.5 && Math.abs(liten.y - my) < 0.5 && !liten.ombord), behovs = !q.uppe(liten);
    const A = this.runtA.steg(q.haller && behovs ? 'rygg' : 'pale', q.haller && behovs ? rygg(S) : new V3(mx + 0.14, my + 0.26, mz + 0.32), 0.3, dt);
    const med = q.haller && behovs && kan, B = this.runtB.steg(med ? 'balte' : 'lost', med ? rygg(L) : new V3(mx + 1.2, my + 0.1, mz + 3.1), q.snurrar ? 0.06 : 0.3, dt);
    this.runtknut.visible &&= !med || !this.runtB.framme;
    this.runtknut.position.copy(B);
    const spant = med ? (q.snurrar ? 1 : 0.6) : 0;
    this.runtSpand += (spant - this.runtSpand) * Math.min(1, dt * 8);
    const s = this.runtSpand, { n } = this.runt;
    this.runt.satt(Array.from({ length: n }, (_, i) => {
      const f = i / (n - 1), p = new V3().lerpVectors(A, B, f), tvar = new V3(B.z - A.z, 0, A.x - B.x).normalize();
      // Löst ligger det i en slinga på isen. Spänt hänger det i en liten båge.
      p.addScaledVector(tvar, Math.sin(f * P) * Math.sin(f * 8.4) * 0.75 * (1 - s));
      const luft = p.y - 4 * f * (1 - f) * 0.75 * (1 - Math.min(1, q.fart / 2)), mark = my + 0.09 + (A.y - my - 0.09) * Math.max(0, 1 - f * 5) ** 2 + (B.y - my - 0.09) * Math.max(0, 1 - (1 - f) * 7) ** 2;
      p.y = Math.max(my + 0.09, mark + (luft - mark) * s);
      return p;
    }), (i) => R_REP * (0.94 + 0.1 * Math.abs(Math.sin(i * 1.7))));
    const visa = !this.vy.film && behovs && !q.snurrar && Math.abs(liten.z - mz) < 11 && Math.abs(liten.y - my) < 1;
    this.runttass.visible &&= visa;
    this.runttass.scale.setScalar(1 + Math.sin(t * 3.1) * 0.05);
    // När allt är klart att börja: spring åt sidan.
    this.runtpil.g.position.set(liten.x + 0.2, liten.y + 1.7, liten.z);
    this.runtpil.rita(t, dt, visa && q.haller && kan, -P / 2);
    return behovs && Math.abs(hundar[S].z - mz) < 9;
  }
  /** Används stolpen just nu? */
  private behovs(p: Repplats) {
    const { hundar } = this.vy.v, v = this.vy.v, uppe = (h: (typeof hundar)[number]) => h.y > HOJD.T - 0.6;
    if (p.id === 'rep1') return !this.f.driva.repetKlart() && !hundar.every((h) => h.z < -33);
    if (p.id === 'rep2') return !uppe(hundar[v.med('klibb')]);
    return hundar[v.med('klibb')].z < -72 && (!uppe(hundar[v.med('skall')]) || !v.ben.has(0)) && hundar.some((h) => h.z > -80);
  }
}
