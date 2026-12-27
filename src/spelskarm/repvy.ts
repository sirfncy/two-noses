import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { INST } from '../installningar';
import type { Fjallet } from '../regler/fjallet';
import { vallhojd } from '../regler/kulan';
import type { Repplats } from '../regler/repet';
import { HOJD, KLYKOR, KROKAR } from '../varldar/norrskensfjallet';
import { IS, isfargen, KONTUR, SNO } from './fjallfarg';
import type { Kallpensel } from './fjall';
import { bagskymd } from './fjallsikt';
import { driva, gran, klump, svarva, MJUKA } from './fjallvaxt';
import { boll, cyl, farga, ihop, kantad, kontur, konturform, pa, ring, sak, utanSkugga } from './former';
import type { Hund } from './hund';
import { klotfalt, nat, type Falt, type P3 } from './mjuk';
import { Visare } from './pilar';
import { tassmarke } from './ringar';
import { Slang } from './slang';
import type { Varldsvy } from './varldsvy';
import { Golvtass, paSno } from './fjalltecken';
import type { Klot } from '../karaktarer/typ';
import type { Vinschvy } from './vinschvy';

/**
 * Det röda repet i bild. Hundarna bär aldrig något rep med sig: det hänger framme där det ska användas.
 * Vid varje stolpe går det från en ögla på stolpen upp över trissan och ner till en ögla där den lilla ska stå. Den stora håller fast med svansen runt stolpen, och den lilla tar öglan i munnen.
 * Vid isplätten hänger repets två öglor på var sin pinne, och där tar hundarna var sin ände i munnen. Det repet bär de med sig till den första stolpen, för linan där är för kort.
 */
const ROD = '#e63f52', MORK = '#a8263c', LJUS = '#ff8a8c';
const P = Math.PI, V3 = THREE.Vector3;
const klamrad = (x: number) => Math.max(0, Math.min(1, x));
const mjukt = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
export const repfarg = (() => { const f = [ROD, ROD, MORK, LJUS].map((q) => new THREE.Color(q)); return (i: number, j: number) => f[(i * 2 + j) % 7 === 0 ? 3 : (i + j) % 4 === 0 ? 2 : 0]; })();
export const R_REP = 0.072;
/** Linan i isbågen är av hampa, så att man ser vad som är den och vad som är repet. */
const linfarg = (() => { const f = ['#ecd9a6', '#cfae6e'].map((q) => new THREE.Color(q)); return (i: number, j: number) => f[(i + j) % 3 ? 0 : 1]; })();
/** Kroken i linans ände: en ögla upptill och en böj som det röda repet hakas i. */
const krokform = () => ihop([
  pa(ring(0.075, 0.026, '#4a4f6d'), 0, 0.02, 0),
  farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0, -0.05, 0), new V3(0, -0.17, 0), new V3(0.09, -0.27, 0), new V3(0.17, -0.19, 0), new V3(0.16, -0.1, 0)]), 14, 0.032, 8), () => '#59607f'),
  pa(boll(0.036, '#59607f', 8), 0.16, -0.095, 0),
]);
/** Punkter med jämna mellanrum längs en väg, från en andel av den till en annan. */
function utspritt(vag: THREE.Vector3[], fran: number, till: number, n: number) {
  const l = [0];
  for (let i = 1; i < vag.length; i++) l.push(l[i - 1] + vag[i].distanceTo(vag[i - 1]));
  return Array.from({ length: n }, (_, i) => {
    const s = l.at(-1)! * (fran + ((till - fran) * i) / (n - 1));
    let k = 1;
    while (k < vag.length - 1 && l[k] < s) k++;
    return new V3().lerpVectors(vag[k - 1], vag[k], Math.max(0, Math.min(1, (s - l[k - 1]) / (l[k] - l[k - 1] || 1))));
  });
}
/** Ett rep som får en helt ny väg glider dit från den gamla. */
class Overgang {
  private lage = '';
  private t = 1;
  private sist: THREE.Vector3[] = [];
  private fran: THREE.Vector3[] = [];
  steg(lage: string, p: THREE.Vector3[], dt: number, sek: number) {
    if (this.lage && lage !== this.lage) (this.fran = this.sist), (this.t = 0);
    this.lage = lage;
    this.t = Math.min(1, this.t + dt / sek);
    if (this.t < 1) p.forEach((q, i) => q.lerp(this.fran[i], 1 - mjukt(this.t)));
    return (this.sist = p.map((q) => q.clone())), p;
  }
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
/** Rör sig lite när hunden som ska dit är nära. */
const lockar = (h: { x: number; z: number }, [x, , z]: readonly [number, number, number]) => Math.hypot(h.x - x, h.z - z) < 4.5;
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
interface Lage { p: Repplats; slang: Slang; hjul: THREE.Group; a: Ande; b: Ande; /** Där öglan hänger och väntar på den lilla. */ lost: THREE.Vector3; langd: number; rullat: number; spand: number; knutA: THREE.Object3D; knutB: THREE.Object3D; hall: ReturnType<Varldsvy['ring']>; tass: THREE.Object3D; tass2: THREE.Object3D | null; /** Hur mycket tassarna syns, 0–1. De växer fram och krymper. */ syns: [number, number]; pil: Visare }

export class Repvy {
  private lagen: Lage[];
  private f: Fjallet;
  /** Repet på den runda isen, från pålen eller ryggen på den stora ut till den lilla. */
  private runt = new Slang(30, 7, repfarg, 0.024);
  private runtA = new Ande();
  private runtB = new Ande();
  private runtSpand = 0;
  private runtknut: THREE.Object3D;
  private runtpil = new Visare('skall');
  private runttass: THREE.Mesh;
  private runtsyns = 0;
  /** Repet som hundarna bär från isplätten till stolpen. */
  private mellan = new Slang(32, 7, repfarg, 0.024);
  private rott = new Overgang();
  private andarna = [new Overgang(), new Overgang()] as const;
  private hampa = new Overgang();
  private kroken: THREE.Object3D;
  /** Tassarna vid kroken och stolpen, och där någon har tappat sin ände. */
  private stall: [Golvtass, Golvtass];
  private tappad: [Golvtass, Golvtass];
  /** Dit svansen håller i repet när den stora vevas upp. */
  private grepp = new V3();

  constructor(private vy: Varldsvy, kall: Kallpensel, private vinsch: Vinschvy) {
    this.f = vy.v.egna as Fjallet;
    const ogla = (ljus = ROD, mork = MORK) => utanSkugga(sak(ihop([pa(ring(0.15, 0.05, ljus), 0, -0.15, 0), pa(boll(0.08, mork, 10), 0, 0.02, 0)]), 0.026));
    const marke = (s: number) => { const m = new THREE.Mesh(tassmarke('skall', s), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.renderOrder = 1; return m; };
    this.lagen = this.f.rep.platser.map((p) => {
      const slang = new Slang(SIDA_A + RUNT + SIDA_B, 7, p.id === this.f.slap.d.rep ? linfarg : repfarg, 0.024), { g, hjul } = trissa(), [knutA, knutB] = [ogla(), p.id === this.f.slap.d.rep ? ogla('#ecd9a6', '#cfae6e') : ogla()], [x, y, z] = p.stolpe, [kx, ky, kz] = p.krok;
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
      return { p, slang, hjul, a: new Ande(), b: new Ande(), lost, langd: 0, rullat: 0, spand: 0, knutA, knutB, hall, tass, tass2, syns: [0, 0], pil };
    });
    this.fasten(kall);
    const [mx, my, mz] = this.f.slunga.d.mitt;
    vy.lagg(this.runt.g, 0, 0, 0);
    vy.bitar.at(-1)!.z = mz;
    for (const [x, y, z] of this.f.kulan.d.pinnar) kall.lagg(z, ...klyka().map((q) => pa(q, x, y, z)));
    vy.lagg(this.mellan.g, 0, 0, 0);
    Object.assign(vy.bitar.at(-1)!, { z: -14, d: 36 });
    // Kroken på linan, på sin pinne vid kanten.
    const { krok: [ox, oy, oz], stolpe: [sx, , sz] } = this.f.slap.d;
    kall.lagg(oz, ...klyka().map((q) => pa(q, ox, oy, oz)));
    this.kroken = vy.lagg(sak(krokform(), 0.022), 0, 0, 0);
    vy.bitar.at(-1)!.z = oz;
    this.stall = [new Golvtass(vy, 'skall', ox - 0.7, oy, oz + 0.55), new Golvtass(vy, 'klibb', sx + 0.75, oy, sz + 1, 1.35)];
    this.tappad = [new Golvtass(vy, 'skall', ox, oy, oz), new Golvtass(vy, 'klibb', ox, oy, oz, 1.35)];
    this.runtknut = vy.lagg(sak(ihop([pa(ring(0.15, 0.05, ROD), 0.13, 0, 0.05, [P / 2, 0, 0]), pa(boll(0.08, MORK, 10), 0, 0.01, 0)]), 0.026), mx + 1.2, my + 0.08, mz + 3.1);
    vy.rot.add(this.runtpil.g);
    this.runttass = vy.lagg(marke(1.2), mx + 1.2, my + 0.05, mz + 3.4) as THREE.Mesh;
  }
  /** Det som trissorna hänger i: en båge av is över klyftan, en krok av is på väggen och en gran som lutar ut över kanten. */
  private fasten(kall: Kallpensel) {
    const A = HOJD.A, T = HOJD.T, vy = this.vy;
    const bagen: [number, number, number, number][] = [[-3.3, A - 0.5, -27, 0.78], [-3.35, A + 1.6, -27, 0.56], [-2.7, 8.3, -26.7, 0.5], [-0.9, 10.2, -25.9, 0.44], [1.2, 10.86, -25.3, 0.42], [3.6, 10.2, -25.9, 0.44], [5.8, 8.4, -27, 0.5], [6.75, A + 1.6, -27.6, 0.58], [6.7, A - 0.5, -27.6, 0.82]], bage = isen(isform(kedja(bagen, 0.5), [[-4.6, A - 1.2, -29], [8, 11.8, -24.2]]));
    vy.lagg(bage, 0, 0, 0);
    Object.assign(vy.bitar.at(-1)!, { z: -26, d: 6 });
    vy.skymmare.push(...bagskymd(bagen));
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
  /** Körs när hundarna har fått sina ställningar, så att repet slutar precis i munnen. */
  rita(hundar: readonly Hund[], t: number, dt: number) {
    const { v } = this.vy, r = this.f.rep, w = this.f.vinsch, L = v.med('skall'), S = v.med('klibb'), film = this.vy.film, liten = v.hundar[L], stor = v.hundar[S];
    /** Dit repet går när hunden har det i munnen. */
    const mun = (i: number) => ((this.biter[i] = true), hundar[i].munnen());
    this.biter.fill(false);
    const slap = this.f.slap;
    let rod: THREE.Vector3[] | null = null;
    for (const q of this.lagen) {
      const { p, lost } = q, kort = p.id === slap.d.rep, fattas = kort && !slap.klart, vinsch = p.id === w.d.rep, haller = stor.fast === p.id, har = r.nu === p && r.gor !== 'vila', K = new V3(...p.krok), behovs = this.behovs(p);
      // ---------- Den änden som den stora har ----------
      const iRepet = vinsch && w.lage !== 'mark', fri = vinsch && !iRepet && w.hakad && (w.klar() || w.grepp().length > 0);
      let A: THREE.Vector3;
      // Så länge linan är för kort hänger dess ände på pinnen vid kanten.
      if (fattas) A = new V3(slap.d.krok[0] + 0.02, slap.d.krok[1] + 1.02, slap.d.krok[2] + 0.07);
      else if (iRepet) {
        // Svansen håller i repet en bit ovanför rumpan, i linje med det.
        const fast = hundar[S].f.svans.getWorldPosition(new V3()), over = this.vinsch.runtom(K, fast).at(-1) ?? K;
        const upp = over.clone().sub(fast).normalize();
        this.grepp.copy(fast).addScaledVector(upp, 0.38);
        A = q.a.steg('svans', this.grepp, 0.18, dt);
        hundar[S].omSvansen(upp, { p: [this.grepp.x, this.grepp.y, this.grepp.z], r: 0.05, ut: 0.3 }, t);
      } else if (fri) A = q.a.steg('fri', new V3(K.x + Math.sin(t * 1.3) * 0.07, w.klar() ? K.y - 1.75 : Math.min(K.y - 1.75, 1.45 + w.inne), K.z + 0.04), 0.4, dt);
      // Håller den stora i stolpen sitter repet under svansen, annars hänger det löst i sin ögla.
      else { const dx = K.x - p.stolpe[0], dz = K.z - p.stolpe[2], l = Math.hypot(dx, dz); A = q.a.steg(haller ? 'svansen' : 'stolpe', new V3(p.stolpe[0] + (dx / l) * 0.2, p.stolpe[1] + (haller ? 0.42 : 0.26), p.stolpe[2] + (dz / l) * 0.2), 0.3, dt); }
      // ---------- Den änden som den lilla har ----------
      const rycks = liten.ombord === 'repet' && r.gor === 'vila' && haller, bar = vinsch && !w.hakad && !w.klar() && w.paHyllan(liten);
      const gungar = new V3(Math.sin(t * 1.7) * (vinsch || p.id === 'rep1' ? 0 : 0.1), 0, 0);
      const B = vinsch && w.hakad ? q.b.steg('trumma', this.vinsch.ur(), 0.32, dt) : har || rycks || bar ? q.b.steg('mun', mun(L), r.gor === 'sving' && har ? 0.05 : 0.22, dt) : q.b.steg('lost', gungar.add(lost), 0.45, dt);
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
      const nerat = B.distanceTo(runt[RUNT - 1]);
      // Den lösa öglan hänger rakt ner. Allt annat hänger i en båge.
      hang([runt[RUNT - 1], B], SIDA_B + 1, Math.min(0.6, nerat * 0.08) * slak * (B.x > K.x - 1 && lossB ? 0.1 : 1) + (r.gor === 'sving' && har ? 0 : 0.03), true);
      if (kort) {
        // Den nedre biten, från stolpen, är det röda repet. Där det tar slut sitter kroken, och därifrån är det linan.
        const vag = [...punkter.slice(0, SIDA_A), runt[0]], del = fattas ? 0 : Math.min(0.78, (INST.fjall.slap.langd - 0.3) / A.distanceTo(runt[0]));
        if (!fattas) rod = utspritt(vag, 0, del, this.mellan.n);
        punkter.splice(0, SIDA_A, ...utspritt(vag, del, 1, SIDA_A + 1).slice(0, -1));
        this.hampa.steg(fattas ? 'pinnen' : 'linan', punkter, dt, 0.55);
        this.kroken.position.copy(punkter[0]);
        const lyft = punkter[1].clone().sub(punkter[0]);
        this.kroken.rotation.z = fattas ? (lockar(liten, slap.d.krok) ? Math.sin(t * 7) * 0.16 : 0) : Math.atan2(-lyft.x, lyft.y);
      }
      q.slang.satt(punkter, (i) => R_REP * (0.94 + 0.1 * Math.abs(Math.sin(i * 1.7))));
      // Trissan rullar med när repet löper.
      const loper = vinsch && w.hakad ? w.inne : -nerat;
      if (q.b.framme && q.langd) q.rullat += Math.max(-0.3, Math.min(0.3, loper - q.langd)) / HJUL;
      q.langd = loper;
      q.hjul.rotation.z = -q.rullat;

      // Vad man ska göra: håll här, ställ dig här och spring ditåt.
      const nara = Math.abs(stor.z - p.stolpe[2]) < 17 && behovs, pa_ = haller && r.nu === p;
      q.hall.rita(t, dt, { visa: !film && nara && !iRepet && Math.abs(stor.y - p.stolpe[1]) < 1.6, nara: Math.hypot(stor.x - p.stolpe[0], stor.z - p.stolpe[2]) < 1.9, haller });
      const sving = p.sving!, borta = r.gor === 'sving' || r.gor === 'ryck' || liten.ombord === 'repet', hojden = Math.abs(liten.y - sving.fran[1]) < 1.2, d = Math.sign(sving.till[0] - sving.fran[0]);
      const puls = 1 + Math.sin(t * 3.1) * 0.05, visa1 = !film && nara && !borta && hojden && (liten.x - sving.fran[0]) * d < 1.6;
      [q.tass, q.tass2].forEach((m, k) => {
        if (!m) return;
        q.syns[k] = Math.max(0, Math.min(1, q.syns[k] + ((k ? !film && nara && !borta && w.klar() && w.paHyllan(liten) : visa1) ? dt : -dt) / 0.16));
        m.visible = q.syns[k] > 0;
        m.scale.setScalar(Math.max(0.01, puls * q.syns[k]));
      });
      let pil: [number, number, number, number] | null = null;
      if (r.nu === p && r.gor === 'redo' && r.spant > 0.5) pil = [liten.x + 0.2, liten.y + 1.75, liten.z, -d * (P / 2)];
      if (r.nu === p && r.gor === 'sving') pil = [liten.x, liten.y + 2.35, liten.z + 0.3, -Math.sign(r.fart || 1) * d * (P / 2)];
      if (pil) q.pil.g.position.set(pil[0], pil[1], pil[2]);
      q.pil.rita(t, dt, !film && !!pil && pa_, pil?.[3] ?? -P / 2);
    }
    this.paIsen(mun, L, t, dt);
    this.slaprep(mun, t, dt, rod);
    // Munnen är stängd om repet.
    this.biter.forEach((b, i) => { if (b) hundar[i].hallning.mun = 1; else if (this.bet[i]) delete hundar[i].hallning.mun; this.bet[i] = b; });
  }
  /** Vilka som har repet i munnen i den här bilden, och i den förra. */
  private biter = [false, false];
  private bet = [false, false];
  /**
   * Repet som hundarna bär över isen. Det hänger på två pinnar tills de tar det i munnen, och sedan släpar det efter dem på marken, precis där reglerna säger.
   * Fastnar det under snögubbens huvud lindas det runt det. På andra sidan hakas det fast mellan stolpen och kroken på linan, och då ger `lina` vägen dit det sitter.
   */
  private slaprep(mun: (i: number) => THREE.Vector3, t: number, dt: number, lina: THREE.Vector3[] | null) {
    const { kulan, slap } = this.f, { d } = slap, film = this.vy.film, { n } = this.mellan, y0 = kulan.d.y, L = slap.hund(0), S = slap.hund(1);
    // Var man ska ställa sig, och var en tappad ände ligger.
    const visa = !film && kulan.lost && !slap.klart;
    for (const k of [0, 1] as const) {
      this.stall[k].rita(t, dt, visa && slap.ande[k] === 'mun');
      if (!this.tappad[k].m.visible) this.tappad[k].m.position.set(slap.plats[k][0], y0 + 0.04, slap.plats[k][1]);
      // Drar vännen änden vidare bleknar tassen, och kommer fram igen där änden har stannat.
      const kvar = Math.hypot(this.tappad[k].m.position.x - slap.plats[k][0], this.tappad[k].m.position.z - slap.plats[k][1]) < 0.3;
      this.tappad[k].rita(t, dt, visa && kvar && slap.ande[k] === 'snon');
    }
    if (!this.mellan.g.visible) return;
    let lage = 'marken', p: THREE.Vector3[];
    if (lina) (lage = 'linan'), (p = lina);
    else if (kulan.fast) (lage = 'huvudet'), (p = this.lindat(mun(L), mun(S), n));
    else {
      const [px, py, pz] = d.krok, [sx, sy, sz] = d.stolpe;
      const fast = ([0, 1] as const).map((k) => {
        const [x, z] = slap.plats[k], hur = slap.ande[k];
        if (hur === 'mun') return mun(k ? S : L);
        if (hur === 'pinnen') return new V3(x + 0.02, y0 + 0.86, z + 0.05);
        return hur === 'snon' ? new V3(x, y0 + 0.09, z) : k ? new V3(sx + 0.1, sy + 0.26, sz + 0.16) : new V3(px + 0.02, py + 0.9, pz + 0.09);
      }).map((q, k) => this.andarna[k].steg(slap.ande[k], [q], dt, INST.fjall.slap.byter)[0]);
      // Punkterna rundas av, så att ett slakt rep ligger i mjuka böjar.
      let runda = slap.x.map((x, k) => new V3(x, 0, slap.z[k]));
      for (let varv = 0; varv < 3; varv++) runda = runda.map((q, k, alla) => (k && k < alla.length - 1 ? q.clone().multiplyScalar(2).add(alla[k - 1]).add(alla[k + 1]).multiplyScalar(0.25) : q));
      const m = slap.x.length, bana = new THREE.CatmullRomCurve3(runda);
      const bit = slap.x.map((x, k) => (k ? Math.hypot(x - slap.x[k - 1], slap.z[k] - slap.z[k - 1]) : 0)), langs = bit.map((_, k) => bit.slice(0, k + 1).reduce((q, w) => q + w, 0)), hela = langs.at(-1)!;
      const ut = [0, m - 1].map((k, j) => [fast[j].x - slap.x[k], fast[j].z - slap.z[k]]), spand = klamrad((slap.spann / INST.fjall.slap.langd - 0.86) / 0.14);
      p = Array.from({ length: n }, (_, i) => {
        const f = i / (n - 1), u = bana.getPoint(f), at = f * (m - 1), k = Math.min(m - 2, Math.floor(at)), s = langs[k] + bit[k + 1] * (at - k);
        // Från munnen ner till marken, och där ligger det. Är det sträckt går det rakt från den ena till den andra.
        const [a, b] = [Math.max(0, 1 - s / 1.4), Math.max(0, 1 - (hela - s) / 1.4)], mark = y0 + 0.09 + vallhojd(kulan.d, u.x, u.z);
        u.x += ut[0][0] * a + ut[1][0] * b, u.z += ut[0][1] * a + ut[1][1] * b;
        const ligger = mark + Math.max(0, fast[0].y - mark) * a * a + Math.max(0, fast[1].y - mark) * b * b, rakt = fast[0].y + (fast[1].y - fast[0].y) * f - 0.5 * f * (1 - f);
        u.y = Math.max(mark, ligger + (rakt - ligger) * mjukt(spand));
        return u;
      });
    }
    this.mellan.satt(this.rott.steg(lage, p, dt, lage === 'linan' ? 0.55 : 0.28), (i) => R_REP * (0.94 + 0.1 * Math.abs(Math.sin(i * 1.7))));
  }
  /** Repet lindat ett varv runt snögubbens huvud, på sidan som vetter mot kameran, från den enas mun till den andras. */
  private lindat(a: THREE.Vector3, b: THREE.Vector3, n: number) {
    const q = this.f.kulan.nu(), r = INST.fjall.kula.r + 0.05, vid = (p: THREE.Vector3) => Math.atan2(p.y - q.y, p.x - q.x), va = vid(a), varv = 2 * P + ((vid(b) - va + 4 * P) % (2 * P));
    return Array.from({ length: n }, (_, i) => {
      const f = i / (n - 1), v = va + varv * f, ut = 0.98 + 0.5 * Math.min(1, Math.sin(f * P) * 1.6), u = new V3(q.x + Math.cos(v) * Math.sin(ut) * r, q.y + Math.sin(v) * Math.sin(ut) * r, q.z + Math.cos(ut) * r);
      return u.lerp(a, Math.max(0, 1 - f * 9)).lerp(b, Math.max(0, 1 - (1 - f) * 9));
    });
  }
  /** På den runda isen ligger repet från pålen ut till den lillas plats. Håller den stora i pålen går det rakt från den ena till den andra. */
  private paIsen(mun: (i: number) => THREE.Vector3, L: number, t: number, dt: number) {
    const q = this.f.slunga, { hundar } = this.vy.v, liten = hundar[L], [mx, my, mz] = q.d.mitt, ute = Math.hypot(liten.x - mx, liten.z - mz), kan = liten.ombord === 'slungan' || (ute < q.d.rep + 0.5 && Math.abs(liten.y - my) < 0.5 && !liten.ombord), behovs = !q.uppe(liten);
    const A = this.runtA.steg(q.haller && behovs ? 'svansen' : 'pale', q.haller && behovs ? new V3(mx + ((liten.x - mx) / (ute || 1)) * 0.3, my + 0.42, mz + ((liten.z - mz) / (ute || 1)) * 0.3) : new V3(mx + 0.14, my + 0.26, mz + 0.32), 0.3, dt);
    const med = q.haller && behovs && kan, B = this.runtB.steg(med ? 'mun' : 'lost', med ? mun(L) : new V3(mx + 1.2, my + 0.1, mz + 3.1), q.snurrar ? 0.06 : 0.3, dt);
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
    this.runtsyns = Math.max(0, Math.min(1, this.runtsyns + (visa ? dt : -dt) / 0.16));
    this.runttass.visible &&= this.runtsyns > 0;
    this.runttass.scale.setScalar(Math.max(0.01, this.runtsyns * (1 + Math.sin(t * 3.1) * 0.05)));
    // När allt är klart att börja: spring åt sidan.
    this.runtpil.g.position.set(liten.x + 0.2, liten.y + 1.7, liten.z);
    this.runtpil.rita(t, dt, visa && q.haller && kan, -P / 2);
  }
  /** Används stolpen just nu? */
  private behovs(p: Repplats) {
    const { hundar } = this.vy.v, v = this.vy.v, uppe = (h: (typeof hundar)[number]) => h.y > HOJD.T - 0.6;
    if (p.id === 'rep1') return this.f.slap.klart && !this.f.driva.repetKlart() && !hundar.every((h) => h.z < -33);
    if (p.id === 'rep2') return !uppe(hundar[v.med('klibb')]);
    return hundar[v.med('klibb')].z < -72 && (!uppe(hundar[v.med('skall')]) || !v.ben.has(0)) && hundar.some((h) => h.z > -80);
  }
}
