import * as THREE from 'three';
import { INST } from '../installningar';
import { brus } from '../karaktarer/pals';
import { JORD, SKAL, skalX, kant, kanter, type Bana, type Block } from '../regler/bana';
import type { JordLage, TungLage, Varld } from '../regler/varld';
import { byggBat, byggFisk, byggNackrosor, byggSlip } from './bat';
import { byggGroda, byggHumla, droppform, markring } from './djur';
import { byggHandske } from './handske';
import { heltStaket } from './staket';
import { angsblomma, benform, blomform, BRUS, boll, cyl, dimma, type Farg, farga, glsl, ihop, kontur, konturform, lada, malat, malatMaterial, markfarg, markkontur, pa, piller, ring, ror, sak, skumfarg, slump, storblad, stra, svarv, tiden, vajande, vattenfarg } from './former';

type G = THREE.BufferGeometry;
const P = Math.PI, BIT = 40;
const BLA = '#2f8fe0', BARN = '#f2a91e', GULD = '#ffd257', LJUSBLA = '#9fdcf5';
const STRAN = ['#4da63a', '#6fc045', '#3f9a3c'], BLAD = ['#ff8fb5', '#b48cf2', '#7cc0ff', '#ff9a6b'];
/** Blommorna har samma färg som den hund som väcker dem. */
const VACKT = { skall: ['#86b6ff', '#b7a0f7'], klibb: ['#ffb545', '#ff9360'] };
/** Så blek är en blomma som är på väg att stänga sig. */
const VISSEN = new THREE.Color('#8f7f70');
const ANG = ['#fffdf4', '#ffd94a', '#ffb3cf', '#c9b3ff'], BUSK = ['#4a9d4a', '#62b04a', '#3d8f55'];
const sken = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,235,150,1)');
  g.addColorStop(0.35, 'rgba(255,200,60,.45)');
  g.addColorStop(1, 'rgba(255,190,40,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const klam = (v: number, m: number) => Math.max(-m, Math.min(m, v));
const gras = (x: number, z: number, h: number, i: number, y = 0) => pa(stra(h, (slump(i, 1) - 0.5) * h * 0.6, STRAN[i % 3], 0.16 + h * 0.03), x, y - 0.1, z, [0, slump(i) * 6, 0]);
const solros = (x: number, z: number, topp: number, i: number, s = 1) => [pa(blomform(topp + 3, 2.1 * s, '#ffcb2e', '#6b4226', 16), x, -3, z, [0, (slump(i, 5) - 0.5) * 0.5, 0])];

/** Markens kontur uppifrån, medurs från vänster fram. Där hundarna kan gå följer den exakt samma kurva som reglerna. */
function strand(q: Block, fri: { fram: boolean; bak: boolean }, ut: number) {
  const halv = q.b / 2, z0 = q.z + q.d / 2, z1 = q.z - q.d / 2, p: [number, number][] = [];
  const sida = (z: number, s: number) => s * (halv + 4.6 + 1.3 * Math.sin(z * 0.34 + s) + 0.7 * Math.sin(z * 0.83 + s * 2) + ut);
  for (const [rikt, z, ja] of [[1, z0, fri.fram], [-1, z1, fri.bak]] as const) {
    const rad: [number, number][] = [], k = (x: number) => z + rikt * ((ja ? kant(z, x) : 0) + (ja ? ut : 0));
    const horn = (s: number) => {
      if (!ja) return [[sida(z, s), z]] as [number, number][];
      const zs = z - rikt * 5, a = [s * halv, k(s * halv)], c = [sida(zs, s), a[1]], b = [sida(zs, s), zs];
      return Array.from({ length: 9 }, (_, i) => { const t = 1 - i / 8, u = 1 - t; return [0, 1].map((n) => u * u * a[n] + 2 * u * t * c[n] + t * t * b[n]) as [number, number]; });
    };
    rad.push(...horn(-1));
    for (let x = -halv + 0.5; x < halv; x += 0.5) rad.push([x, k(x)]);
    rad.push(...horn(1).reverse());
    if (rikt > 0) {
      p.push(...rad);
      for (let y = z0 - 6; y > z1 + 5.5; y -= 1) p.push([sida(y, 1), y]);
    } else {
      p.push(...rad.reverse());
      for (let y = Math.ceil(z1 + 6); y < z0 - 5.5; y += 1) p.push([sida(y, -1), y]);
    }
  }
  return p;
}

/** Ritar en värld ur samma data som reglerna använder. Enkla former tills banan är provspelad. */
export class Varldsvy {
  private rot = new THREE.Group();
  private fjarran = new THREE.Group();
  /** Gräsmattan mellan husets dörr och banans början. Syns bara när öppningens kamera åker ut. */
  readonly gard = new THREE.Group();
  private bitar: { g: THREE.Object3D; z: number; d?: number }[] = [];
  private uppdatera: ((t: number, dt: number) => void)[] = [];
  private bollar;
  private partiklar: { x: number; y: number; z: number; vx: number; vy: number; vz: number; liv: number; s: number }[] = [];

  constructor(private scen: THREE.Scene, private v: Varld) {
    const b = v.bana;
    scen.add(this.rot);
    this.fast(b);
    this.blommor();
    this.smatt();
    this.tungt();
    this.kanna();
    this.humla();
    this.godis();
    this.jordhogar();
    this.garden(b);
    this.luften();
    // Damm, vattenstänk och gnistor delar på ett enda ritanrop.
    this.bollar = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' }), 90);
    this.bollar.frustumCulled = false;
    this.bollar.setColorAt(0, new THREE.Color('#fff'));
    this.rot.add(this.bollar);
  }

  /** En platta att stå på: guld med en tass i mitten. */
  private platta(r: number) {
    return sak(ihop([cyl(r, r + 0.1, 0.22, GULD, 28), pa(cyl(r * 0.8, r * 0.8, 0.1, '#fff2c4', 28), 0, 0.1, 0), this.tassform('#c98a2b').scale(r * 1.7, 1, r * 1.7).translate(0, 0.15, r * 0.05)]));
  }
  private tassform(farg = '#fff') {
    return ihop([[0, 0.13, 0.17], [-0.25, -0.05, 0.075], [-0.1, -0.2, 0.085], [0.1, -0.2, 0.085], [0.25, -0.05, 0.075]].map(([x, z, r]) => pa(cyl(r, r, 0.03, farg, 14), x, 0, z)));
  }

  private garden({ zMax: z, bredd }: Bana) {
    // Mattan går in under banans egen mark, så att skarven och stranden inte syns.
    const matta = farga(new THREE.PlaneGeometry(70, 34, 1, 34).rotateX(-P / 2).translate(0, 0, z + 14), '#8fcf55'), a = matta.attributes.position;
    for (let i = 0; i < a.count; i++) a.setY(i, Math.max(-0.05, Math.min(0.1, (a.getZ(i) - z + 2.5) * 0.08)));
    const mark = new THREE.Mesh(matta, markfarg), vaxer: G[] = [], sma: G[] = [], h = bredd / 2;
    mark.receiveShadow = true;
    for (let n = 0; n < 30; n++) for (const s of [-1, 1]) {
      const zn = z - 2 + n * 0.55;
      for (const r of [0, 1, 2]) vaxer.push(gras(s * (h - 2.4 + r * 1.5 + slump(n, r + s) * 0.9), zn, 2.2 + slump(n, 4 + r + s) * 3.6 + r, n * 3 + r, 0.1));
      if (n % 5 === 2) vaxer.push(pa(blomform(2.6 + slump(n, s) * 2.6, 1.7 + slump(n, 3) * 0.9, BLAD[(n + (s > 0 ? 2 : 0)) % 4]), s * (h - 3.2), 0.1, zn, [0, -s * 0.3, 0]));
      if (n % 2) sma.push(...[-1, 0, 1].map((k) => pa(stra(0.4 + slump(n, k + 20) * 0.4, k * 0.16, STRAN[(n + k + 3) % 3], 0.06), s * (3 + slump(n, s + 7) * 6) + k * 0.1, 0.08, zn)));
    }
    this.gard.add(mark, sak(ihop(vaxer), 0.05), new THREE.Mesh(ihop(sma), malat));
    this.gard.visible = false;
    this.rot.add(this.gard);
  }

  /** Fjärilar och pollen som följer med längs banan. Två ritanrop. */
  private luften() {
    const F = 9, N = 60, LANGT = 44;
    const vinge = ihop([pa(farga(new THREE.CircleGeometry(0.2, 12), '#fff'), 0.2, 0.1, 0, [0, 0, 0.5], [1.15, 0.85, 1]), pa(farga(new THREE.CircleGeometry(0.13, 10), '#ffe9b8'), 0.15, -0.12, 0.001)]).rotateX(-P / 2);
    const fjaril = new THREE.InstancedMesh(vinge, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), F * 2), kropp = new THREE.Object3D(), v = new THREE.Object3D();
    kropp.add(v);
    for (let i = 0; i < F * 2; i++) fjaril.setColorAt(i, new THREE.Color(['#ff9ec4', '#ffd257', '#a9d4ff', '#ffb27a'][(i >> 1) % 4]));
    const pos = new Float32Array(N * 3), punkt = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pollen = new THREE.Points(punkt, new THREE.PointsMaterial({ map: sken, size: 0.32, transparent: true, opacity: 0.75, depthWrite: false, fog: false }));
    fjaril.frustumCulled = pollen.frustumCulled = false;
    this.rot.add(fjaril, pollen);
    // Var och en har sin plats i världen och dyker upp längre fram när hundarna har passerat.
    const plats = (z0: number) => { const fram = this.fjarran.position.z + 7; return fram - ((((fram - z0) % LANGT) + LANGT) % LANGT); };
    this.uppdatera.push((t) => {
      for (let i = 0; i < F; i++) {
        const a = t * (0.35 + slump(i, 2) * 0.25) + i * 2, s = i % 2 ? 1 : -1;
        kropp.position.set(s * (5.5 + slump(i, 3) * 4) + Math.sin(a) * 2.2, 1.7 + slump(i, 4) * 1.6 + Math.sin(a * 2.3) * 0.5, plats(i * 5.1) + Math.cos(a * 0.8) * 1.6);
        kropp.rotation.y = Math.atan2(Math.cos(a) * 2.2, -Math.sin(a * 0.8) * 1.3) + P;
        for (const sida of [0, 1]) {
          v.rotation.set(0, 0, sida ? P - 0.5 - Math.sin(t * 13 + i) * 0.7 : 0.5 + Math.sin(t * 13 + i) * 0.7);
          kropp.updateMatrixWorld();
          fjaril.setMatrixAt(i * 2 + sida, v.matrixWorld);
        }
      }
      fjaril.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < N; i++) pos.set([(slump(i, 1) - 0.5) * 26 + Math.sin(t * 0.3 + i) * 1.5, 0.6 + slump(i, 2) * 5 + Math.sin(t * 0.5 + i * 3) * 0.5, plats(slump(i, 3) * LANGT + Math.sin(t * 0.2 + i))], i * 3);
      punkt.attributes.position.needsUpdate = true;
    });
  }

  private lagg(g: THREE.Object3D, x: number, y: number, z: number) {
    g.position.set(x, y, z);
    this.rot.add(g);
    this.bitar.push({ g, z });
    return g;
  }

  // ---------- Det som aldrig rör sig, hopslaget i bitar om 40 meter ----------
  private fast(b: Bana) {
    const F = new Map<number, G[]>(), tuvor = new Map<number, G[]>();
    const in_ = (z: number, ...g: G[]) => {
      const n = Math.floor(z / BIT);
      F.set(n, [...(F.get(n) ?? []), ...g]);
    };
    const hackar = new Map<number, G[]>();
    b.block.forEach((q: Block, i) => {
      if (q.typ === 'mark') {
        const z0 = q.z + q.d / 2, z1 = q.z - q.d / 2, fri = kanter(b, q);
        const lager = (ut: number, y: number, h: number, farg: Farg) =>
          pa(farga(new THREE.ExtrudeGeometry(new THREE.Shape(strand(q, fri, ut).map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false }), farg), 0, y, 0, [-P / 2, 0, 0]);
        // Gräset ligger som en matta ovanpå jorden, och längst ner skummar vattnet mot stranden.
        const jord = lager(-0.15, q.topp - q.h, q.h - 0.4, (_x, _y, z) => (z > 0.5 ? '#b98149' : '#7a4c33')), skum = new THREE.Mesh(ihop([lager(1.3, -1.2, 0.07, '#8fdaf0'), lager(0.55, -1.2, 0.1, '#e4f9fd')]), skumfarg);
        const g = new THREE.Group();
        const matta = lager(0, q.topp - 0.4, 0.4, '#8fcf55');
        g.add(sak(matta, 0, markfarg), markkontur(matta, 0.09), sak(jord, 0), skum);
        this.rot.add(g);
        this.bitar.push({ g, z: q.z, d: q.d });
        // Vid stranden är hörnen rundade, så där växer inget längs sidan.
        const torrt = (z: number) => !(fri.fram && z > z0 - 3) && !(fri.bak && z < z1 + 3);
        for (let z = z0 - 0.4, n = 0; z > z1; z -= 0.55, n++)
          if (torrt(z))
            for (const s of [-1, 1]) for (const r of [0, 1]) in_(z, gras(s * (q.b / 2 + 0.7 + r * 1.6 + slump(n, r) * 0.8), z, 3 + slump(n, 4 + r + s) * 4.5, n * 3 + r, q.topp));
        // Små tuvor av tunna strån, utan kontur så att marken förblir lugn.
        for (let n = 0; n < q.d * 1.1; n++) {
          const z = z1 + slump(n, i) * q.d, x = (slump(n, 9 + i) < 0.5 ? -1 : 1) * (3.4 + slump(n, 8) * 10), c = Math.floor(z / BIT);
          tuvor.set(c, [...(tuvor.get(c) ?? []), ...[-1, 0, 1, 2].map((k) => pa(stra(0.45 + slump(n, k + 20) * 0.45, k * 0.16, STRAN[(n + k + 3) % 3], 0.06), x + k * 0.1, q.topp - 0.02, z + slump(k, n) * 0.16, [0, slump(n, 3), 0]))]);
        }
        // Ängsblommor i klungor, småsten längs stigen och stora blad, svampar och vass i kanten.
        const smatt = (z: number, ...g: G[]) => tuvor.set(Math.floor(z / BIT), [...(tuvor.get(Math.floor(z / BIT)) ?? []), ...g]);
        for (let n = 0; n < q.d * 0.45; n++) {
          const z = z1 + 1.5 + slump(n, i + 30) * (q.d - 3), s = slump(n, i + 31) < 0.5 ? -1 : 1, x = s * (3.6 + slump(n, i + 32) * (q.b / 2 - 4)), f = ANG[Math.floor(slump(n, i + 33) * 4)];
          for (let k = 0; k < 4; k++) smatt(z, pa(angsblomma(0.22 + slump(n, k) * 0.25, f), x + (slump(k, n) - 0.5) * 1.5, q.topp, z + (slump(k, n + 9) - 0.5) * 1.3, [0, slump(n, k) * 6, 0]));
        }
        for (let n = 0; n < q.d * 0.7; n++) {
          const z = z1 + 2 + slump(n, i + 40) * (q.d - 4), s = n % 2 ? 1 : -1, st = 0.07 + slump(n, i + 41) * 0.13;
          smatt(z, pa(boll(st, n % 3 ? '#cfc6b4' : '#b3a894', 7), Math.sin(z * 0.2) * 0.7 + s * (1.45 + slump(n, 42) * 0.8), q.topp, z, [0, n, 0], [1.3, 0.6, 1]));
        }
        for (let n = 0; n < q.d / 5; n++) {
          const z = z1 + (n + 0.3 + slump(n, i + 50) * 0.4) * 5, s = n % 2 ? -1 : 1, x = s * (q.b / 2 - 0.1 + slump(n, 51) * 0.5);
          if (z > z0 || !torrt(z)) continue;
          if (n % 3 < 2) for (let k = 0; k < 5; k++) in_(z, pa(storblad(1.5 + slump(n, k + 52) * 1.1, 0.55, BUSK[(n + k) % 3]), x, q.topp - 0.1, z, [0, k * 1.26 + n, 0]));
          else for (let k = 0; k < 3; k++) {
            const h = 0.7 + slump(n, k + 60) * 0.9, xk = x - s * (k - 1) * 0.55, zk = z + (k - 1) * 0.6;
            in_(z, pa(cyl(h * 0.13, h * 0.2, h, '#fbeed6', 10), xk, q.topp + h / 2 - 0.05, zk), pa(boll(h * 0.55, (_x, y) => (y > 0 ? '#f0b46a' : '#fff1d8'), 14), xk, q.topp + h * 0.92, zk, [0, 0, 0], [1, 0.6, 1]));
          }
        }
        for (const [ja, z, rikt] of [[fri.fram, z0, 1], [fri.bak, z1, -1]] as const) if (ja) for (const s of [-1, 1]) for (let k = 0; k < 7; k++) {
          const x = s * (q.b / 2 + 0.6 + slump(k, z) * 3.4), zk = z - rikt * (slump(k, z + 3) * 1.6 - 1.4), h = 2.6 + slump(k, z + 6) * 1.8;
          in_(z - rikt, pa(stra(h * 0.9, 0.5 * s, STRAN[k % 3], 0.13), x + 0.2, -1.3, zk + 0.1), vajande(ihop([pa(cyl(0.035, 0.05, h, '#5f9a3f', 5), 0, h / 2, 0), pa(piller(0.12, 0.42, '#8a5a34'), 0, h, 0)]), h, 0.03).translate(x, -1.3, zk));
          if (k < 3) in_(z - rikt, pa(boll(0.4 + slump(k, z + 8) * 0.35, k % 2 ? '#aba596' : '#c0b9a8', 10), x + s, -1.15, z + rikt * (0.9 + slump(k, z + 9)), [0, k, 0], [1.3, 0.7, 1]));
        }
        for (let n = 0; n < q.d / 6; n++) {
          const z = z1 + (n + 0.5) * 6, s = n % 2 ? 1 : -1, h = 4 + slump(n, i + 5) * 5, x = s * (q.b / 2 + 0.4), f = BLAD[(n + i) % 4];
          if (z < z0 && torrt(z)) in_(z, pa(blomform(h, 2 + slump(n, 3) * 1.2, f), x, q.topp, z, [0, -s * 0.3, 0]));
        }
      } else if (q.typ === 'hylla') in_(q.z, pa(lada(q.b + 0.1, q.topp, q.d + 0.1, (x, y) => (y > q.topp / 2 - 0.3 - slump(Math.round(x * 2)) * 0.15 ? '#9fcf6a' : '#b9b3a6'), 0.35), q.x, q.topp / 2, q.z), ...[0, 1, 2].map((k) => pa(boll(0.35 + slump(k, q.x) * 0.25, '#a8a296', 12), q.x + (k - 1) * 1.1, 0.1, q.z + q.d / 2 + 0.1, [0, k, 0], [1.2, 0.7, 0.9])));
      else if (q.topp < 3) {
        // Ett bo av plankor. I framsidan finns ett hål, precis lagom för den lilla hunden.
        const planka = (x: number, b: number, h: number, y: number, n: number) => pa(lada(b - 0.05, h, q.d, n % 2 ? '#b98a52' : '#ab7c46'), x, y, q.z);
        if (q.typ === 'hal') in_(q.z, pa(ring(0.6, 0.09, BLA, P), q.x, 0.62, q.z + 0.24), ...[-0.6, 0.6].map((x) => pa(cyl(0.09, 0.09, 0.62, BLA, 10), q.x + x, 0.31, q.z + 0.24)));
        else if (q.d > 0.5) in_(q.z, pa(lada(q.b, 1.6, q.d, '#a5763f'), q.x, 0.8, q.z));
        else if (q.h > 2) for (const k of [-1, 0, 1]) in_(q.z, planka(q.x + (k * q.b) / 3, q.b / 3, 1.75 + slump(k, q.x) * 0.2, 0.86, k + 4));
        else in_(q.z, planka(q.x, q.b + 0.1, 0.55, 1.5, 0));
      } else if (q.typ === 'mur' || q.typ === 'hal') {
        const g = hackar.get(q.z) ?? [];
        hackar.set(q.z, g);
        const fran = q.x - q.b / 2, n = Math.max(1, Math.round(q.b / 0.42));
        if (q.typ === 'hal') g.push(pa(ring(0.62, 0.13, BLA, P), q.x, 0.5, 0.55), pa(boll(1, '#3f9a3c', 10), q.x, 2.4, 0, [0, 0, 0], [1, 1.1, 0.5]));
        else for (let k = 0; k < n; k++) for (const r of [-0.25, 0.25]) g.push(pa(stra(4.6 + slump(k, r + q.x) * 1.8, (slump(k, r + 3) - 0.5) * 1.6, STRAN[(k + (r > 0 ? 1 : 0)) % 3], 0.32), fran + ((k + 0.5) * q.b) / n, -0.1, r));
      }
    });
    F.forEach((g, n) => {
      const m = sak(ihop(g), 0.05), t = tuvor.get(n);
      if (t) {
        const smatt = new THREE.Mesh(ihop(t), malat);
        smatt.receiveShadow = true;
        m.add(smatt);
      }
      this.rot.add(m);
      this.bitar.push({ g: m, z: (n + 0.5) * BIT, d: BIT });
    });
    // Häcken lägger sig så fort någon har tagit sig igenom, så att det syns var man ska ställa sig på andra sidan.
    hackar.forEach((g, z) => {
      const m = this.lagg(sak(ihop(g), 0.05), 0, 0, z);
      this.uppdatera.push((_, dt) => {
        const mal = this.v.hundar.some((h) => h.z < z - 0.4 && h.z > z - 16) ? 0.13 : this.v.hundar.every((h) => h.z < z) ? 0.13 : 1;
        m.scale.y += (mal - m.scale.y) * Math.min(1, dt * 5);
      });
    });
    const vatten = new THREE.Mesh(new THREE.PlaneGeometry(400, b.zMax - b.zMin + 160).rotateX(-P / 2), vattenfarg);
    vatten.position.set(0, -1.15, (b.zMin + b.zMax) / 2);
    this.rot.add(vatten);
    // Långt bort: kullar och moln som målade papperslager. De följer med, så att de alltid är lika långt borta.
    const kullar: G[] = [], moln: G[] = [], platt = () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    const lager = (farg: string, z: number, hojd: (x: number) => number) => {
      const s = new THREE.Shape([new THREE.Vector2(-150, -4), ...Array.from({ length: 151 }, (_, i) => new THREE.Vector2(i * 2 - 150, hojd(i * 2 - 150))), new THREE.Vector2(150, -4)]);
      const topp = new THREE.Color(farg), c = new THREE.Color();
      kullar.push(pa(farga(new THREE.ShapeGeometry(s), (_, y) => c.copy(dimma.farg.value).lerp(topp, Math.max(0, Math.min(1, y / 9)))), 0, 0, z));
    };
    lager('#86cbe4', -124, (x) => 15 + Math.sin(x * 0.05) * 5 + Math.sin(x * 0.13 + 1) * 2);
    lager('#8fd8cd', -121, (x) => 9 + Math.sin(x * 0.07 + 2) * 4 + Math.sin(x * 0.19) * 1.2);
    lager('#a2deae', -118, (x) => 4 + Math.sin(x * 0.09 + 4) * 2.4 + Math.abs(Math.sin(x * 0.42)) * 1.4);
    for (let i = 0; i < 9; i++)
      for (let k = 0; k < 5; k++) {
        const r = 2.6 + slump(i, k) * 2.6 - Math.abs(k - 2) * 0.5;
        // Vita upptill och svagt blå i skuggan under.
        moln.push(pa(farga(new THREE.CircleGeometry(r, 24), (_, y) => (y > -r * 0.2 ? '#ffffff' : '#cfeaf6')), (i - 4) * 25 + k * 3.3 - 6, 24 + slump(i, 9) * 13 + slump(i, k + 4) * 1.6, -127 + k * 0.05 + i * 0.3, [0, 0, 0], [1, 0.62, 1]));
      }
    const himmel = new THREE.Mesh(new THREE.SphereGeometry(170, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { df: dimma.farg },
      vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `${BRUS}uniform vec3 df;varying vec3 vP;
void main(){vec3 d=normalize(vP);float pensel=n3(d*vec3(5.,16.,5.))-.5;
vec3 f=mix(df,${glsl('#58b4ea')},smoothstep(.04,.62,d.y+pensel*.09));
f=mix(f,${glsl('#fff0c4')},smoothstep(.55,1.,dot(d,normalize(vec3(-.5,.34,-.8)))+pensel*.06)*smoothstep(.02,.2,d.y)*.75);
gl_FragColor=vec4(f,1.);
#include <colorspace_fragment>
}`,
    }));
    himmel.renderOrder = -1;
    const skyar = new THREE.Mesh(ihop(moln), platt());
    this.uppdatera.push((t) => (skyar.position.x = Math.sin(t * 0.012) * 14));
    this.fjarran.add(himmel, new THREE.Mesh(ihop(kullar), platt()), skyar);
    this.rot.add(this.fjarran);
    if (b.staket !== undefined) {
      // Samma plank som i resan till nästa kapitel. Bakom skymtar åkern, om någon ser över kanten.
      const z = b.staket, aker = new THREE.Mesh(farga(new THREE.PlaneGeometry(110, 60, 110, 1).rotateX(-P / 2).translate(0, 0.03, -30.4), (x) => (Math.floor(x / 1) % 2 ? '#c99a5b' : '#b8874c')), malat);
      this.lagg(heltStaket(16), 0, 0, z);
      this.lagg(aker, 0, 0, z);
    }
    // Portarna av blad glider upp.
    this.v.portar.forEach((q) => {
      const { block: k, knapp } = q.p;
      const port = this.lagg(sak(ihop([...Array.from({ length: 5 }, (_, i) => pa(lada(k.b / 5 - 0.06, 4.4, 0.4, i % 2 ? '#d9774a' : '#e58d5f'), (i - 2) * (k.b / 5), 2.2, 0)), pa(boll(0.35, GULD, 10), 0, 2.4, 0.3)])), k.x, 0, k.z);
      const platta = this.lagg(this.platta(knapp.r), knapp.x, 0.1, knapp.z);
      this.uppdatera.push((_, dt) => {
        port.position.y += ((q.oppen ? -4.6 : 0) - port.position.y) * Math.min(1, dt * 7);
        platta.position.y += ((q.tryckt ? 0 : 0.1) - platta.position.y) * Math.min(1, dt * 15);
      });
    });
  }

  // ---------- Blommorna ----------
  /** Är någon hund så här nära, och kan den i så fall göra något här? Då rör sig saken lite och bjuder in. */
  private lockar(x: number, z: number, r: number, far: (k: Varld['typer'][number]) => boolean = () => true) {
    return this.v.hundar.some((h, i) => !h.bubbla && !h.ombord && far(this.v.typer[i]) && Math.hypot(h.x - x, h.z - z) < r);
  }

  private blommor() {
    // Alla stjälkar delar på ett ritanrop.
    const med = this.v.blommor.filter((q) => !q.b.tulpan), stam = konturform(cyl(0.18, 0.24, 1, '#3f9a3c', 8).translate(0, -0.5, 0));
    const stjalkar = new THREE.InstancedMesh(stam, malat, med.length), stamkant = new THREE.InstancedMesh(stam, kontur(0.04), med.length), sm = new THREE.Matrix4();
    stamkant.instanceMatrix = stjalkar.instanceMatrix;
    stjalkar.frustumCulled = stamkant.frustumCulled = false;
    if (med.length) this.rot.add(stjalkar, stamkant);
    this.uppdatera.push(() => {
      med.forEach(({ b, dx }, i) => stjalkar.setMatrixAt(i, sm.makeScale(1, b.y + 1.2, 1).setPosition(b.x + dx, b.y - 0.22, b.z)));
      stjalkar.instanceMatrix.needsUpdate = true;
    });
    for (const q of this.v.blommor) {
      const { b } = q, vem = b.vackare ?? 'skall', f = b.tulpan ? BLAD[0] : VACKT[vem][this.v.blommor.indexOf(q) % 2];
      const g = new THREE.Group(), krona = new THREE.Group();
      const n = 8, form = konturform(pa(boll(b.r * 0.5, f, 14), 0, 0, b.r * 0.52, [0, 0, 0], [0.8, 0.16, 1.05]));
      const blad = new THREE.InstancedMesh(form, malat, n), kant = new THREE.InstancedMesh(form, kontur(0.045), n), d = new THREE.Object3D();
      kant.instanceMatrix = blad.instanceMatrix;
      blad.castShadow = blad.receiveShadow = true;
      blad.frustumCulled = kant.frustumCulled = false;
      d.rotation.order = 'YXZ';
      krona.add(blad, kant);
      const mitten = new THREE.Mesh(ihop([pa(boll(b.r * 0.42, vem === 'skall' ? GULD : '#fff0b8', 14), 0, 0, 0, [0, 0, 0], [1, 0.32, 1]), ...Array.from({ length: 5 }, (_, i) => pa(boll(b.r * 0.2, '#4da63a', 8), Math.cos(i * 1.26) * b.r * 0.2, -b.r * 0.12, Math.sin(i * 1.26) * b.r * 0.2, [0, -i * 1.26, 0.5], [1.5, 0.35, 0.8]))]), malat);
      mitten.receiveShadow = true;
      krona.add(mitten);
      // Runt en stängd knopp ligger formen för den som kan väcka den, så stor som blomman blir.
      const vag = new THREE.Mesh(markring(b.r, b.tulpan ? 'bada' : vem), malat);
      g.add(krona, vag);
      this.lagg(g, b.x, b.y - 0.12, b.z);
      let oppen = 0, lust = 0, blek = 0, varBlek = true;
      const ton = new THREE.Color();
      this.uppdatera.push((t, dt) => {
        // Snart stänger den: bladen fälls ihop i tre ryck, färgen bleknar och den gungar mer och mer.
        const varsel = Math.min(2.8, b.tid * 0.5), snart = q.kvar > 0 && !q.haller ? Math.max(0, 1 - q.kvar / varsel) : 0;
        const ryck = snart * 3, trapp = Math.min(1, (Math.floor(ryck) + Math.min(1, (ryck % 1) * 3.5)) / 3);
        oppen += ((q.kvar > 0 ? 1 - (snart && trapp * 0.55) : 0) - oppen) * Math.min(1, dt * 9);
        blek += ((snart ? 0.25 + trapp * 0.6 : 0) - blek) * Math.min(1, dt * 7);
        const skakar = snart ? Math.sin(t * 9) * (0.04 + trapp * 0.13) : 0;
        if (blek > 0.004 || varBlek) {
          varBlek = blek > 0.004;
          for (let i = 0; i < n; i++) blad.setColorAt(i, ton.setRGB(1, 1, 1).lerp(VISSEN, blek));
          blad.instanceColor!.needsUpdate = true;
        }
        const mal = b.tulpan ? 0.55 : 0;
        for (let i = 0; i < n; i++) {
          d.rotation.set(-(1.35 - oppen * (1.35 - mal)), (i * 2 * P) / n, 0);
          d.updateMatrix();
          blad.setMatrixAt(i, d.matrix);
        }
        blad.instanceMatrix.needsUpdate = true;
        krona.rotation.z = skakar;
        // Når skallet hit guppar knoppen, och vågen runt den växer.
        const redo = q.kvar <= 0 && oppen < 0.5 && !(b.blockas && !this.v.tung(b.blockas).klar);
        lust += ((redo && this.lockar(b.x, b.z, INST.forma.radie + b.r, (k) => k.formaga === vem) ? 1 : 0) - lust) * Math.min(1, dt * 5);
        krona.scale.setScalar(0.62 + oppen * 0.38 + lust * Math.sin(t * 7) * 0.05);
        // Ringen växer fram igen medan den stänger, för nu går den att väcka på nytt.
        vag.scale.setScalar((redo ? 1 : 0.55 + trapp * 0.45) * (1 + lust * Math.sin(t * 7) * 0.07));
        vag.rotation.y = t * 0.25;
        krona.position.y = b.tulpan ? 0.25 : (1 - oppen) * -0.15;
        vag.visible = redo || snart > 0;
        vag.position.y = b.tulpan ? 0.2 : 0.1;
        g.position.x = b.x + q.dx;
      });
    }
    // Rankan som håller ihop några blommor. Ormbunken med droppen på land är änden som klibbet fäster i.
    for (const r of this.v.bana.rotter) {
      const med = this.v.blommor.filter((q) => q.b.rot === r.id), R = 0.45;
      const snurra: [number, number, number][] = [[0, 0, 0], [-0.06, 0.5, 0], [-0.03, 0.95, 0], ...Array.from({ length: 16 }, (_, i): [number, number, number] => { const a = (i / 15) * 7.4, q = R * (1 - i / 21); return [R - Math.cos(a) * q, 1.25 + Math.sin(a) * q, 0]; })];
      const g = this.lagg(sak(ihop([ror(snurra, 0.11, '#4f9f3c', 60), pa(droppform(0.27, BARN), R + 0.02, 1.2, 0.12), ...[0, 1, 2].map((i) => pa(storblad(0.9, 0.5, BUSK[i]), 0, -0.02, 0, [0, i * 2.1 + 0.6, 0]))]), 0.045), r.x, 0, r.z);
      const krets = this.lagg(new THREE.Mesh(markring(1.05, 'klibb'), malat), r.x, 0.06, r.z);
      const vag: [number, number, number][] = [[r.x, 0.06, r.z], [r.x + 0.7, 0.08, r.z - 0.9]];
      med.forEach(({ b: q }, i) => {
        const fore = i ? med[i - 1].b : { x: vag[1][0], z: vag[1][2] };
        vag.push([(q.x + fore.x) / 2, i ? -0.75 : 0.02, (q.z + fore.z) / 2], [q.x, -0.3, q.z]);
      });
      const ranka = this.lagg(sak(ihop([ror(vag, 0.1, '#4f9f3c', 90), ...vag.slice(1).flatMap(([x, y, z], i) => [-1, 1].map((k) => pa(boll(0.2, STRAN[(i + 1) % 3], 8), x + k * 0.2, y + 0.06, z, [0, k * 0.7, 0], [1.2, 0.25, 0.65])))]), 0.035), 0, 0, 0);
      ranka.position.set(0, 0, 0);
      this.bitar.at(-1)!.z = med[0]?.b.z ?? r.z;
      this.uppdatera.push((t, dt) => {
        const haller = this.v.hundar.find((h) => h.fast === r.id), lust = this.lockar(r.x, r.z, INST.forma.radie, (k) => k.formaga === 'klibb');
        // Den böjer sig mot den som drar, och gungar när rätt hund är nära.
        const mal = haller ? klam((r.x - haller.x) * 0.2, 0.32) : lust ? Math.sin(t * 4) * 0.09 : 0;
        g.rotation.z += (mal - g.rotation.z) * Math.min(1, dt * 9);
        ranka.position.y = haller ? Math.sin(t * 16) * 0.012 : 0;
        krets.visible = !haller;
        krets.scale.setScalar(1 + (lust ? Math.sin(t * 7) * 0.06 : 0));
        krets.rotation.y = t * 0.25;
      });
    }
  }

  // ---------- Det som går att knuffa ----------
  private tungt() {
    this.v.tunga.forEach((q) => {
      if (q.t.groda) return this.skidan(q);
      const { t } = q, band = t.behov === 'stor' ? BARN : t.behov === 'liten' ? BLA : GULD;
      let g: THREE.Object3D;
      if (t.utseende === 'droppe') {
        const m = new THREE.Mesh(new THREE.SphereGeometry(t.r, 24, 18), new THREE.MeshToonMaterial({ color: '#c6f0fd', transparent: true, opacity: 0.82 }));
        m.add(new THREE.Mesh(konturform(new THREE.SphereGeometry(t.r, 24, 18).toNonIndexed()), kontur(0.07)), new THREE.Mesh(pa(boll(0.24, '#fff', 8), -0.5, 0.6, 0.95), malat), new THREE.Mesh(ring(t.r * 1.01, 0.09, band).rotateX(P / 2), malat));
        g = m;
      } else if (t.utseende === 'bat') {
        g = byggBat(band);
        this.lagg(byggSlip(t.z - t.till[1] - 0.9), t.x, 0, t.z + 1.9);
        this.vattenliv(q);
      } else
        g = sak(ihop([pa(svarv([[0, 0], [t.r * 0.72, 0], [t.r * 0.78, 0.08], [t.r * 0.96, t.h - 0.55], [t.r * 1.06, t.h - 0.5], [t.r * 1.1, t.h - 0.4], [t.r * 1.1, t.h - 0.08], [t.r * 1.04, t.h], [t.r * 0.94, t.h], [t.r * 0.9, t.h - 0.06], [0, t.h - 0.02]], (x, y, z) => (y > t.h - 0.1 && Math.hypot(x, z) < t.r * 0.92 ? '#6b4226' : y > t.h - 0.52 ? '#e58d5f' : '#d9774a'), 30), 0, -t.h / 2, 0), pa(ring(t.r * 0.9, 0.1, band), 0, 0, 0, [P / 2, 0, 0])]), 0.06);
      const r = t.blir === 'bro' ? 1 : t.utseende === 'bat' ? 0.76 : t.h / 2;
      this.lagg(g, q.x, r, q.z);
      const bit = this.bitar.at(-1)!;
      const [tx, tz] = t.till, langd = Math.hypot(tx - t.x, tz - t.z) || 1, orkar = (k: { storlek: string }) => t.behov === 'bada' || k.storlek === t.behov;
      // Var hunden ska sitta i båten visas med dess egen form på däcket.
      const platser = t.farja ? (['skall', 'klibb'] as const).map((form) => { const m = new THREE.Mesh(markring(0.5, form), malat); m.position.set(form === this.v.typer[0].formaga ? -0.55 : 0.55, 1.04, 0.1); g.add(m); return m; }) : [];
      let lust = 0;
      this.uppdatera.push((time, dt) => {
        const f = Math.min(1, dt * 6), p = g.position;
        bit.z = p.z; // båten åker långt från sin startplats
        let y = r;
        if (q.klar && t.blir === 'sten') y = 0.25 - t.h / 2;
        if (q.klar && t.blir === 'bort') y = -4;
        if (q.klar && t.bro) {
          y = t.bro.topp - 0.45;
          p.x += (t.bro.x - p.x) * f;
          p.z += (t.bro.z - p.z) * f;
        } else {
          // Vaggar åt det håll den kan knuffas när rätt hund står bredvid.
          lust += ((!q.klar && !q.knuffas && this.lockar(q.x, q.z, t.r + 2.2, orkar) ? 1 : 0) - lust) * Math.min(1, dt * 5);
          const ut = lust * Math.max(0, Math.sin(time * 5)) * 0.13;
          p.set(q.x + ((tx - t.x) / langd) * ut, p.y, q.z + ((tz - t.z) / langd) * ut);
        }
        p.y += (y - p.y) * f;
        if (t.utseende === 'droppe') g.rotation.x = p.z * 0.7;
        if (t.farja && q.klar) this.gupp(q, g, platser, time, dt);
        g.scale.setScalar(1 + (q.knuffas ? Math.sin(time * 14) * 0.015 : 0));
      });
    });
  }

  /** Båten guppar i vattnet. Medan den väntar pulserar platserna på däcket, och när den åker skummar det bakom den. */
  private gupp(q: TungLage, g: THREE.Object3D, platser: THREE.Mesh[], t: number, dt: number) {
    const aker = q.over > 0 && q.over < 1, k = aker ? 2 : 1;
    g.rotation.set(Math.sin(t * 1.3) * 0.02 * k, 0, Math.sin(t * 1.7) * 0.03 * k);
    platser.forEach((m, i) => {
      const h = this.v.hundar[i];
      m.visible = !q.over && !(h.y > 0.1 && Math.hypot(h.x - q.x, h.z - q.z) < q.t.r + 0.1);
      m.scale.setScalar(1 + Math.sin(t * 5 + i) * 0.1);
    });
    this.skumTid -= dt;
    if (!aker || this.skumTid > 0) return;
    this.skumTid = 0.12;
    for (const s of [-1, 1]) this.puff(q.x + s * 0.8, -0.95, q.z + 1.7, '#e4f9fd', 1, 1.6);
  }
  private skumTid = 0;
  /** Näckrosor längs båtens väg, och tre fiskar som skuttar bredvid medan den åker. */
  private vattenliv(q: TungLage) {
    const [x, z] = q.t.till, till = q.t.farja![1];
    this.lagg(byggNackrosor(z, till), x, 0, 0);
    Object.assign(this.bitar.at(-1)!, { z: (z + till) / 2, d: z - till });
    const fiskar = ['#ff8f4d', '#ffc23d', '#ff7a6b'].map((f, i) => ({ g: this.lagg(byggFisk(f), x, -9, z), fran: 0.12 + i * 0.24, s: i % 2 ? 1 : -1, uppe: false }));
    fiskar.forEach((_, i) => Object.assign(this.bitar.at(-1 - i)!, { z: (z + till) / 2, d: z - till }));
    this.uppdatera.push(() => {
      for (const f of fiskar) {
        const k = q.over > 0 && q.over < 1 ? (q.over - f.fran) / 0.17 : -1, uppe = k > 0 && k < 1, fx = q.t.till[0] + f.s * (2.1 + k * 0.9), fz = z + (till - z) * (f.fran + 0.1) - 1.5 - k * 2.6;
        if (uppe !== f.uppe) this.puff(fx, -0.95, fz, '#e4f9fd', 7, 3);
        f.uppe = uppe;
        f.g.visible = uppe;
        f.g.scale.setScalar(1.25);
        f.g.position.set(fx, -1.1 + Math.sin(k * P) * 2.2, fz);
        f.g.rotation.set(-Math.cos(k * P) * 1.1, P - f.s * 0.33, 0, 'YXZ');
      }
    });
  }

  /** Ärtskidan står upp vid stranden. Grodan hoppar närmare för varje skall och till sist upp på den, så att den välter och blir en bro. */
  private skidan(q: TungLage) {
    const { t } = q, bro = t.bro!, L = bro.d, z0 = bro.z - L / 2, platser = t.groda!, LIGG = P / 2;
    const skida = this.lagg(sak(ihop([
      pa(piller(1, L - 2.4, '#62b046'), 0, L / 2, 0, [0, 0, 0], [1.25, 1, 0.5]), ...[0, 1, 2, 3, 4].map((i) => pa(boll(0.8, '#92d766', 16), 0, L * (0.15 + 0.175 * i), 0, [0, 0, 0], [1.12, 0.98, 0.78])),
      ...[-1, 1].map((k) => pa(cyl(0.05, 0.05, L - 1.8, '#4a8f38', 6), k * 1.2, L / 2, 0)), pa(farga(new THREE.ConeGeometry(0.55, 0.7, 10), '#4a8f38'), 0, L - 0.3, 0, [P, 0, 0], [1.4, 1, 0.8]), ror([[0, L - 0.2, 0], [0.1, L + 0.25, 0], [0.4, L + 0.4, 0], [0.5, L + 0.15, 0]], 0.09, '#4a8f38', 12),
    ]), 0.06), bro.x, 0, z0);
    this.bitar.at(-1)!.d = L * 2;
    // En sten och lite jord, så att den ser ut att växa där.
    this.lagg(sak(ihop([pa(boll(0.75, '#b8b1a2', 14), platser[1][0] - bro.x, 0.12, platser[1][2] - z0, [0, 0.4, 0], [1.1, 0.55, 0.95]), pa(boll(1.3, '#80522e', 14), 0, 0, -0.1, [0, 0, 0], [1.25, 0.2, 0.8])])), bro.x, 0, z0);
    const krets = this.lagg(new THREE.Mesh(markring(1, 'skall'), malat), 0, 0, 0);
    this.bitar.at(-1)!.z = z0;
    const gr = this.grodor.reduce((a, b) => (Math.hypot(a.x - platser[0][0], a.z - platser[0][2]) < Math.hypot(b.x - platser[0][0], b.z - platser[0][2]) ? a : b));
    gr.styrs = !q.klar;
    let v = q.klar ? LIGG : -0.1, fart = 0, darr = 0, nyss = 0, landat = q.klar, efter = 0;
    const hopp = { fran: new THREE.Vector3(...platser[0]), till: new THREE.Vector3(...platser[0]), f: 1, h: 1, tid: 0.5 }, rida = new THREE.Vector3();
    const hoppa = (till: THREE.Vector3, h: number, tid: number) => { hopp.fran.copy(gr.d.g.position); hopp.till.copy(till); hopp.f = 0; hopp.h = h; hopp.tid = tid; };
    const pa_ = () => rida.set(bro.x, Math.cos(v) * 6 + Math.sin(v) * 0.55, z0 + Math.sin(v) * 6 - Math.cos(v) * 0.55);
    this.uppdatera.push((tid, dt) => {
      const nr = q.klar ? platser.length : Math.floor(q.f * platser.length + 1e-3);
      if (gr.styrs && nr !== nyss) {
        nyss = nr;
        darr = 1;
        if (q.klar) hoppa(pa_(), 1.2, 0.5);
        else hoppa(new THREE.Vector3(...platser[nr]), 1.3, 0.42);
      }
      darr = Math.max(0, darr - dt * 1.4);
      if (q.klar && !landat && hopp.f >= 0.95) {
        // Välter långsamt först och snabbare mot slutet, och guppar till i vattnet.
        fart += (0.7 + Math.sin(Math.max(0.1, v)) * 6) * dt;
        v += fart * dt;
        if (v >= LIGG) {
          v = LIGG;
          if (fart > 2) for (let i = 0; i < 5; i++) this.puff(bro.x + (i % 2 ? 1.3 : -1.3), -0.6, z0 + 1.5 + i * 2, '#d6f7ff', 5, 5);
          fart *= -0.2;
          landat = Math.abs(fart) < 0.35;
        }
      }
      skida.rotation.set(v + (q.klar ? 0 : Math.sin(tid * 1.1) * 0.012), 0, Math.sin(tid * 22) * 0.035 * darr);
      skida.position.y = -0.3 * Math.max(0, Math.sin(v));
      krets.visible = !q.klar;
      if (!gr.styrs) return;
      const nu = platser[Math.min(platser.length - 1, nr)], redo = !q.klar && this.lockar(nu[0], nu[2], INST.forma.radie, (k) => k.formaga === 'skall');
      krets.position.set(nu[0], nu[1] + 0.06, nu[2]);
      krets.scale.setScalar(1 + (redo ? Math.sin(tid * 7) * 0.08 : 0));
      krets.rotation.y = tid * 0.25;
      if (hopp.f < 1) {
        hopp.f = Math.min(1, hopp.f + dt / hopp.tid);
        if (q.klar && !landat) hopp.till.copy(pa_());
        gr.d.g.position.lerpVectors(hopp.fran, hopp.till, hopp.f).y += Math.sin(hopp.f * P) * hopp.h;
        if (landat && hopp.f >= 1) gr.styrs = false;
      } else if (q.klar && !landat) gr.d.g.position.copy(pa_());
      else if (landat && (efter += dt) > 0.7) hoppa(new THREE.Vector3(...platser[0]), 2.4, 0.8);
      this.sitt(gr, tid, dt, hopp.f < 1 ? Math.sin(hopp.f * P) : 0, redo);
    });
  }

  // ---------- Vattenkannan och morötterna ----------
  private kanna() {
    const k = this.v.bana.kanna;
    if (!k) return;
    const BLATT = '#3d9fd6', MORK = '#2f7fb0', NAV = 2, form = (t: 'liten' | 'stor' | 'bada') => (t === 'bada' ? 'bada' : this.v.typer.find((q) => q.storlek === t)!.formaga);
    // Kannan står i en ställning och syns från sidan. Pipen pekar mot landet.
    const g = this.lagg(new THREE.Group(), k.x, 0, k.z) as THREE.Group, lut = new THREE.Group(), spets = new THREE.Object3D();
    this.bitar.at(-1)!.d = 14;
    lut.position.y = NAV;
    lut.add(sak(ihop([
      svarv([[0, 0], [1.72, 0], [1.88, 0.1], [1.9, 0.3], [1.78, 1.7], [1.7, 3.1], [1.84, 3.2], [1.84, 3.4], [1.66, 3.46], [1.56, 3.16], [0, 3.12]], (x, y, z) => (y > 3.05 && Math.hypot(x, z) < 1.6 ? '#bdeeff' : y > 3.12 || y < 0.35 ? MORK : BLATT), 32),
      ror([[1.4, 0.7, 0], [2.5, 1.2, 0], [3.4, 2.5, 0], [4.2, 3.5, 0]], 0.33, BLATT, 24), pa(cyl(0.8, 0.38, 0.6, MORK, 20), 4.4, 3.76, 0, [0, 0, -0.75]), ...[[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].map(([a, z]) => pa(boll(0.08, '#1d4e70', 6), 4.62 + a * 0.73, 3.99 - a * 0.68, z)),
      ror([[-1.65, 0.7, 0], [-2.8, 1, 0], [-3, 2.6, 0], [-1.6, 3.2, 0]], 0.17, MORK, 24), ror([[-1.2, 3.3, 0], [-0.7, 4.7, 0], [0.7, 4.7, 0], [1.3, 3.3, 0]], 0.16, MORK, 24),
      ...[-1, 1].map((s) => pa(droppform(0.62, '#e4f9fd'), 0, 1.6, s * 1.76, [0, 0, 0], [1, 1, 0.12])),
    ]).translate(0, -NAV, 0), 0.06), spets);
    spets.position.set(4.75, 4.05 - NAV, 0);
    g.add(lut, sak(ihop([...[-1, 1].flatMap((s) => [-1, 1].map((q) => pa(cyl(0.14, 0.17, 2.5, '#a5763f', 10), q * 0.55, 1.1, s * 2.2, [0, 0, q * 0.42]))), pa(cyl(0.16, 0.16, 4.9, '#8a5f30', 10), 0, NAV, 0, [P / 2, 0, 0])])));
    // Kannan blir genomskinlig när en hund är bakom den.
    const gjutet = malatMaterial(), kanter: THREE.Object3D[] = [];
    gjutet.transparent = true;
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      if (o.userData.kontur) kanter.push(o);
      else o.material = gjutet;
    });
    this.uppdatera.push((_, dt) => {
      const skymd = this.v.hundar.some((h) => h.z < k.z - 0.5 && h.z > k.z - 9 && Math.abs(h.x - k.x) < k.r + 1.5);
      gjutet.opacity += ((skymd ? 0.35 : 1) - gjutet.opacity) * Math.min(1, dt * 8);
      kanter.forEach((o) => (o.visible = gjutet.opacity > 0.9));
    });
    // Repet går från pipen ner till plattan: tyngd på plattan drar ner pipen.
    const platta = this.lagg(this.platta(k.platta.r), k.platta.x, 0.1, k.platta.z), ogla = new THREE.Vector3(k.platta.x + 0.7, 0.18, k.platta.z - k.platta.r - 0.05);
    this.lagg(sak(ihop([pa(ring(0.22, 0.07, '#8a5f30'), 0, 0.1, 0), pa(cyl(0.3, 0.36, 0.16, '#a5763f', 12), 0, -0.08, 0)]), 0.03), ogla.x, ogla.y, ogla.z);
    const rep = new THREE.Mesh(farga(new THREE.CylinderGeometry(0.075, 0.075, 1, 8).translate(0, 0.5, 0), '#ecd9a6'), malat);
    rep.add(new THREE.Mesh(konturform(rep.geometry), kontur(0.03)));
    rep.frustumCulled = false;
    this.lagg(rep, ogla.x, ogla.y, ogla.z);
    const N = 54, droppar = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: '#d6f7ff' }), N);
    droppar.frustumCulled = false;
    this.rot.add(droppar);
    const m = new THREE.Matrix4(), tipp = new THREE.Vector3(), upp = new THREE.Vector3(0, 1, 0), LUT = { liten: 0.17, stor: 0.32, bada: 0.5 };
    const mot = (q: { x: number; z: number }) => Math.atan2(-(q.z - k.z), q.x - k.x);
    let vinkel = mot(k.morotter[1]), strom = 0, sist = k.morotter[0];
    this.uppdatera.push((t, dt) => {
      const { tyngd } = this.v.kanna, mal = this.v.morotter.find((q) => q.m.tyngd === tyngd)?.m, f = Math.min(1, dt * 5);
      if (mal) sist = mal;
      vinkel += (mot(sist) - vinkel) * f;
      g.rotation.y = vinkel;
      lut.rotation.z += ((tyngd ? -LUT[tyngd] : Math.sin(t * 1.3) * 0.008) - lut.rotation.z) * f;
      strom += ((mal ? 1 : 0) - strom) * Math.min(1, dt * 7);
      platta.position.y += ((tyngd ? 0 : 0.1) - platta.position.y) * Math.min(1, dt * 15);
      spets.getWorldPosition(tipp);
      rep.scale.y = tipp.distanceTo(ogla);
      rep.quaternion.setFromUnitVectors(upp, tipp.clone().sub(ogla).normalize());
      const vaxer = this.v.morotter.find((q) => q.m === sist)!, topp = 0.25 + sist.topp * vaxer.vuxen, bage = 0.5 + Math.hypot(sist.x - tipp.x, sist.z - tipp.z) * 0.16;
      for (let i = 0; i < N; i++) {
        const q = (t * 1.25 + i / N) % 1, s = 0.7 + slump(i, 2) * 0.7;
        if (strom > 0.4) m.makeScale(s, s * 1.5, s).setPosition(tipp.x + (sist.x - tipp.x) * q + (slump(i) - 0.5) * (0.5 + q), tipp.y + (topp - tipp.y) * q + bage * 4 * q * (1 - q), tipp.z + (sist.z - tipp.z) * q + (slump(i, 1) - 0.5) * (0.5 + q));
        else {
          // Annars droppar det bara lite: här finns det vatten.
          const d = (t * 0.55 + i * 0.5) % 1;
          if (i < 2 && d < 0.75) m.makeScale(0.9, 1.3, 0.9).setPosition(tipp.x, tipp.y - d * d * 7, tipp.z);
          else m.makeScale(0, 0, 0);
        }
        droppar.setMatrixAt(i, m);
      }
      droppar.instanceMatrix.needsUpdate = true;
    });
    const flack = (r: number, f: string, n: number) => farga(new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * 2 * P, q = r * (1 + 0.08 * Math.sin(a * 3 + n) + 0.05 * Math.sin(a * 7 + n * 2)); return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); }))).rotateX(-P / 2), f);
    this.v.morotter.forEach((q, nr) => {
      const { m: d } = q, h = d.topp + 0.6;
      // Torr, sprucken jord som blir mörk och blöt när vattnet når fram.
      const torr = new THREE.Mesh(ihop([flack(d.r + 1, '#bda37f', nr), flack(d.r + 0.8, '#d3c1a0', nr).translate(0, 0.01, 0), ...Array.from({ length: 9 }, (_, i) => pa(lada(0.5 + slump(i, nr) * 0.5, 0.02, 0.05, '#a58c68'), Math.cos(i * 0.7) * (d.r + 0.35), 0.02, Math.sin(i * 0.7) * (d.r + 0.35), [0, i * 1.9, 0]))]), malat), blot = new THREE.Mesh(flack(d.r + 0.9, '#7a4c2c', nr), malat);
      torr.receiveShadow = blot.receiveShadow = true;
      this.lagg(torr, d.x, 0.02, d.z);
      this.lagg(blot, d.x, 0.045, d.z);
      const krets = this.lagg(sak(markring(d.r + 0.45, form(d.tyngd)), 0.022), d.x, 0.1, d.z);
      const rot = sak(svarv(([[0, -h], [d.r * 0.76, -h], [d.r * 0.96, -0.3], [d.r * 0.94, -0.12], [d.r * 0.82, -0.02], [0, 0]] as [number, number][]).flatMap((q, i, a) => (i === 1 ? Array.from({ length: 14 }, (_, k): [number, number] => [q[0] + ((a[2][0] - q[0]) * k) / 14, q[1] + ((a[2][1] - q[1]) * k) / 14]) : [q])), (_, y) => ((((y * 1.7) % 1) + 1) % 1 < 0.16 ? '#e0701c' : '#ff8f2e'), 28));
      // Blasten hänger torr och gul tills den får vatten. På en stor morot breder den ut sig längs kanten, ur vägen för tassarna.
      const gront = malatMaterial(), blast = sak(ihop(Array.from({ length: 9 }, (_, i) => { const a = i * 0.7; return pa(stra(1.1, 1.25, STRAN[i % 3], 0.17), Math.cos(a) * d.r * 0.8, -0.08, Math.sin(a) * d.r * 0.8, [0, -a, 0]); })), 0.035, gront), torrt = new THREE.Color('#d8b45c'), friskt = new THREE.Color('#ffffff');
      const mo = new THREE.Group();
      mo.add(rot, blast);
      this.lagg(mo, d.x, 0, d.z);
      let vat = q.vuxen;
      this.uppdatera.push((t, dt) => {
        const f = Math.min(1, dt * 8), far = q.vuxen > 0;
        mo.position.y += (0.12 + (d.topp - 0.12) * q.vuxen - mo.position.y) * f;
        mo.rotation.z = far && q.vuxen < 1 ? Math.sin(t * 16) * 0.03 : 0;
        vat += ((far ? 1 : 0) - vat) * Math.min(1, dt * 4);
        blot.scale.set(vat, 1, vat);
        blot.visible = vat > 0.02;
        gront.color.lerpColors(torrt, friskt, vat);
        const st = 0.42 + 0.58 * q.vuxen;
        blast.scale.set(st, st * (0.45 + 0.55 * vat), st);
        krets.visible = q.vuxen < 1;
        const nasta = this.v.morotter.find((o) => o.vuxen < 1) === q;
        krets.scale.setScalar(1 + (nasta ? Math.sin(t * 5) * 0.05 : 0));
      });
    });
  }

  // ---------- Humlan ----------
  private humla() {
    const h = this.v.bana.humla;
    if (!h) return;
    const { g, inre, vingar } = byggHumla();
    this.rot.add(g);
    let lx = h.x, ly = h.y, borta = 0;
    this.uppdatera.push((t, dt) => {
      const q = this.v.humla, s = Math.max(dt, 0.001), f = Math.min(1, dt * 6);
      g.position.set(q.x, q.y + (q.flyger ? Math.sin(t * 3) * 0.08 : 0), q.z);
      g.rotation.z += (klam(((lx - q.x) / s) * 0.07, 0.4) - g.rotation.z) * f;
      g.rotation.x += (klam(((q.y - ly) / s) * 0.06, 0.3) + (q.fastnat ? Math.sin(t * 9) * 0.1 : 0) - g.rotation.x) * f;
      // Strax efter landningen flyger den vidare, så att den inte står i vägen för hundarna.
      if (q.framme) borta += dt;
      const bort = Math.max(0, borta - 0.9);
      g.position.y += bort * bort * 2.6;
      g.position.z -= bort * bort * 2.2;
      g.position.x += bort * bort * 1.4;
      const nara = this.v.hundar[0].z - q.z;
      g.visible = bort < 5 && nara < 60;
      lx = q.x;
      ly = q.y;
      // Andas medan den väntar, och surrar så att hela kroppen darrar när den flyger.
      const andas = Math.sin(t * 2.4) * 0.018, flyger = q.flyger || bort > 0;
      inre.scale.set(1.22 * (1 + andas), 1.22 * (1 - andas), 1.22 * (1 + andas));
      inre.position.y = flyger ? Math.sin(t * 60) * 0.012 : 0;
      vingar.forEach(({ v, s: sida, fram }) => (v.rotation.z = sida * (flyger ? 0.3 + Math.sin(t * 38 + (fram ? 0 : 0.7)) * 0.6 : 0.34 + Math.sin(t * 1.7) * 0.06)));
    });
    /** Så fort humlan är igenom drar sig hindret undan åt båda håll, som en ridå. Annars skulle det skymma kameran. */
    const rida = (z: number, delar: { o: THREE.Object3D; x?: number; y?: number }[]) => {
      let f = 0;
      this.uppdatera.push((_, dt) => {
        const q = this.v.humla;
        f += ((q.framme || q.z < z - 0.9 ? 1 : 0) - f) * Math.min(1, dt * 7);
        for (const { o, x = 0, y = 0 } of delar) o.position.set(x * f, y * f, z);
      });
    };
    // Hindren i luften. Öppningen har en guldring eller fri luft.
    const forsta = this.bitar.length;
    const glas = new THREE.MeshBasicMaterial({ color: '#bdeeff', transparent: true, opacity: 0.55, depthWrite: false });
    h.hinder.forEach((o, n) => {
      const sidor = [-1, 1] as const;
      if (o.typ === 'solros') {
        rida(o.z, sidor.map((sida) => {
          const s: G[] = [];
          for (let x = -h.bredd - 5; x <= h.bredd + 5; x += 1.9) if ((x - o.x) * sida > o.rx + 0.9) s.push(...solros(x, 0, 7 + slump(x, n) * 6, Math.round(x + 20)));
          return { o: this.lagg(sak(ihop(s), 0.05), 0, 0, o.z), x: sida * 9 };
        }));
      } else if (o.typ === 'spridare') {
        const halva = (y0: number, y1: number, kant: number) => {
          const grupp = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(2 * h.bredd + 8, y1 - y0, 0.3), glas);
          m.position.y = (y0 + y1) / 2;
          grupp.add(m, sak(pa(cyl(0.16, 0.16, 2 * h.bredd + 8, '#f7d36a', 8), 0, kant, 0, [0, 0, P / 2])));
          return this.lagg(grupp, 0, 0, o.z);
        };
        rida(o.z, [{ o: halva(o.y + o.ry + 0.4, 17, o.y + o.ry + 0.4), y: 16 }, { o: halva(-1, o.y - o.ry - 0.4, o.y - o.ry - 0.4), y: -16 }]);
        this.lagg(sak(ihop(sidor.map((s) => pa(cyl(0.4, 0.5, 18, '#2f7fb0', 10), s * (h.bredd + 3.5), 8, 0)))), 0, 0, o.z);
      } else {
        // En tät häck med ett hål i. Den är delad mitt i hålet, så att halvorna kan dra sig isär.
        const hy = o.y + 0.2, rx = o.rx + 0.7, ry = o.ry + 0.9;
        const blad = Array.from({ length: 50 }, (_, i) => [(slump(i, n) - 0.5) * 26, slump(i, n + 9) * 16] as const).filter(([x, y]) => Math.hypot((x - o.x) / (o.rx + 2), (y - o.y) / (o.ry + 2)) > 1);
        const delar: { o: THREE.Object3D; x: number }[] = sidor.map((sida) => {
          const f = new THREE.Shape([[o.x, hy - ry], [o.x, -1], [sida * 14, -1], [sida * 14, 15], [sida * 10, 17], [o.x, 18], [o.x, hy + ry], ...Array.from({ length: 17 }, (_, i) => { const a = P / 2 - ((i + 1) / 18) * P; return [o.x + sida * Math.cos(a) * rx, hy + Math.sin(a) * ry]; })].map(([x, y]) => new THREE.Vector2(x, y)));
          const kant = Array.from({ length: 13 }, (_, i): [number, number, number] => { const a = P / 2 - (i / 12) * P; return [o.x + sida * Math.cos(a) * rx, hy + Math.sin(a) * ry, 1.3]; });
          return { o: this.lagg(sak(ihop([farga(new THREE.ExtrudeGeometry(f, { depth: 1.2, bevelEnabled: false }), '#4da63a'), ...blad.filter(([x]) => (x - o.x) * sida > 0).map(([x, y], i) => pa(boll(1, STRAN[i % 3], 8), x, y, 1.2, [0, 0, i], [1.3, 0.7, 0.3])), ror(kant, 0.13, GULD, 24)]), 0.06), 0, 0, o.z - 0.6), x: sida * 17 };
        });
        rida(o.z - 0.6, delar);
      }
    });
    for (let i = 0; i < 26; i++) {
      const z = -190 - i * 4.2, x = (i % 2 ? 1 : -1) * (h.bredd + 5 + slump(i, 7) * 9);
      this.lagg(sak(ihop(solros(0, 0, 5 + slump(i) * 9, i, 1.5)), 0.05), x, 0, z);
    }
    // Allt står i vattnet, där skuggorna ändå inte syns. Utan dem går flygturen fortare att rita.
    for (const b of this.bitar.slice(forsta)) b.g.traverse((o) => (o.castShadow = false));
  }

  // ---------- Godis och guldben ----------
  private godis() {
    const { godis, ben } = this.v.bana, n = godis.length;
    if (!n) return;
    const m = new THREE.InstancedMesh(konturform(benform('#ffc21f')), new THREE.MeshBasicMaterial({ vertexColors: true }), n), punkt = new THREE.BufferGeometry();
    const kant = new THREE.InstancedMesh(m.geometry, kontur(0.022), n);
    kant.instanceMatrix = m.instanceMatrix;
    kant.frustumCulled = m.frustumCulled = false;
    this.rot.add(kant);
    const pos = new Float32Array(n * 3);
    punkt.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const glans = new THREE.Points(punkt, new THREE.PointsMaterial({ map: sken, size: 1.9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    glans.frustumCulled = false;
    this.rot.add(m, glans);
    const jord = new Map(this.v.jord.map((j) => [j.godis, j]));
    // Benen på en blomma kommer fram först när den öppnar sig, så att knoppen syns.
    const pablomma = godis.map((g) => this.v.blommor.find((q) => !q.b.tulpan && Math.hypot(g.x - q.b.x, g.z - q.b.z) < 0.5)), fram = godis.map((_, i) => (pablomma[i] ? 0 : 1));
    const d = new THREE.Object3D(), tagen = godis.map((_, i) => (this.v.godis.has(i) ? 9 : 0));
    this.uppdatera.push((t, dt) => {
      const zMitt = (this.v.hundar[0].z + this.v.hundar[1].z) / 2;
      let antal = 0;
      godis.forEach((g, i) => {
        if (this.v.godis.has(i)) tagen[i] += dt * 3;
        const q = pablomma[i];
        if (q) fram[i] += ((q.kvar > 0 ? 1 : 0) - fram[i]) * Math.min(1, dt * 7);
        const syns = fram[i] > 0.03 && g.z - zMitt < 18 && zMitt - g.z < 60 && tagen[i] < 1 && (!g.dold || this.v.avslojat[i] > 0) && !(g.under && !this.v.tung(g.under).klar);
        d.position.set(g.x, g.y + Math.sin(t * 1.8 + i) * 0.1 + tagen[i] * 2, g.z);
        d.rotation.set(0, t * 1.1 + i, 0.5);
        const j = jord.get(i);
        if (j && !j.klar) {
          // Nergrävt på snedden: ena änden sticker upp, mer för varje tag.
          d.position.set(g.x, 0.3 + j.tag * 0.13, g.z);
          d.rotation.set(0, 0.6, 1.1 + this.ruska(j, t));
        } else if (j && j.tid > 0) {
          const f = 1 - j.tid / INST.handling.fyndTid;
          d.position.y = 0.6 + (g.y - 0.6) * f + Math.sin(f * P) * 2;
          d.rotation.set(0, 0.6, 1.1 + f * P * 4);
        }
        if (!syns) return;
        d.scale.setScalar(1.45 * (1 - tagen[i]) * fram[i]);
        d.updateMatrix();
        m.setMatrixAt(antal, d.matrix);
        pos.set(d.position.toArray(), antal++ * 3);
      });
      // Bara de ben som är i närheten ritas.
      m.count = kant.count = antal;
      punkt.setDrawRange(0, antal);
      m.visible = kant.visible = glans.visible = antal > 0;
      m.instanceMatrix.needsUpdate = true;
      punkt.attributes.position.needsUpdate = true;
    });
    ben.forEach((b, i) => {
      const g = sak(benform('#ffd257'), 0.03), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sken, transparent: true, opacity: 0.5, depthWrite: false }));
      s.scale.setScalar(0.72); // lagom, så att det aldrig når ner i marken och får en rak kant
      g.add(s);
      this.lagg(g, b.x, b.y, b.z);
      let borta = this.v.ben.has(i) ? 1 : 0;
      this.uppdatera.push((t, dt) => {
        if (this.v.ben.has(i)) borta = Math.min(1, borta + dt * 1.5);
        // Gömda ben skymtar men går inte att ta än.
        const last = !!(b.under && !this.v.tung(b.under).klar);
        g.scale.setScalar(last ? 0 : 2.6 * (1 - borta));
        g.position.y = b.y + 0.3 + Math.sin(t * 1.6) * 0.15 + borta * 3;
        g.rotation.y = t * 1.6;
      });
    });
  }

  // ---------- Jordhögar att gräva i ----------
  /** Högen skakar till i korta ryck precis när knappen gräver i den. */
  private ruska(j: JordLage, t: number) {
    return ([0, 1] as const).some((i) => { const h = this.v.handling(i); return h.typ === 'grav' && h.jord === j; }) ? Math.sin(t * 17) * 0.1 * Math.max(0, Math.sin(t * 3.2)) : 0;
  }
  private jordhogar() {
    const { jord } = this.v, n = jord.length;
    if (!n) return;
    const R = JORD.r, MORK = '#6b4226', LJUS = '#9a6a3e';
    // Kantiga klumpar på en ojämn hög. Runda klumpar i ring såg ut som fötter.
    const klump = (x: number, y: number, z: number, r: number, i: number) => pa(farga(new THREE.DodecahedronGeometry(r, 0), i % 2 ? LJUS : '#80522e'), x, y, z, [i, i * 2, i * 0.7], [1.25, 0.75, 1]);
    const runt = (antal: number, r: number, s: number) => Array.from({ length: antal }, (_, i) => { const a = (i / antal) * 2 * P + slump(i, 3) * 1.4; return klump(Math.cos(a) * r * (0.86 + slump(i) * 0.34), 0.04, Math.sin(a) * r * (0.86 + slump(i) * 0.34), s * (0.5 + slump(i, 8) * 0.8), i); });
    const kulle = new THREE.LatheGeometry([[0.001, 0.52], [0.18, 0.5], [0.4, 0.4], [0.62, 0.25], [0.82, 0.1], [1, -0.03]].map(([x, y]) => new THREE.Vector2(x * R, y)).reverse(), 26), kp = kulle.attributes.position;
    for (let i = 0; i < kp.count; i++) {
      const x = kp.getX(i), z = kp.getZ(i), a = Math.atan2(z, x), u = 1 + 0.12 * Math.sin(a * 2 + 1) + 0.07 * Math.sin(a * 5);
      kp.setXYZ(i, x * u, kp.getY(i) * (0.82 + 0.36 * brus(x * 3 + 5, 1, z * 3)), z * u);
    }
    kulle.computeVertexNormals();
    const hog = konturform(ihop([farga(kulle, (x, y, z) => (y > 0.36 ? LJUS : brus(x * 5, y * 5, z * 5) > 0.6 ? '#6f4527' : '#855630')), ...runt(5, R * 0.95, 0.13), klump(0.35, 0.36, 0.25, 0.11, 3), klump(-0.4, 0.3, 0.3, 0.09, 2), ...[0.4, 2.2, 4.4].flatMap((a, i) => [-1, 0, 1].map((k) => pa(stra(0.34 + slump(i, k) * 0.2, k * 0.12, STRAN[i], 0.045), Math.cos(a) * R * 1.02 + k * 0.07, 0, Math.sin(a) * R * 1.02)))]));
    const hal = konturform(ihop([pa(cyl(R * 0.72, R * 0.72, 0.03, '#3d2413', 20), 0, 0.03, 0), pa(ring(R * 0.8, 0.17, MORK).rotateX(P / 2), 0, 0.03, 0, [0, 0, 0], [1, 0.8, 1]), ...runt(13, R * 1.02, 0.17)]));
    const [hogar, halen] = [hog, hal].map((f) => {
      const m = new THREE.InstancedMesh(f, malat, n), k = new THREE.InstancedMesh(f, kontur(0.04), n);
      k.instanceMatrix = m.instanceMatrix;
      m.receiveShadow = true;
      m.frustumCulled = k.frustumCulled = false;
      const g = new THREE.Group();
      g.add(m, k);
      this.rot.add(g);
      return m;
    });
    const d = new THREE.Object3D(), storlek = jord.map((j) => (j.klar ? 0 : 1));
    this.uppdatera.push((t, dt) => {
      const langt = (j: { z: number }) => Math.abs(j.z - this.v.hundar[0].z) > 60;
      // Ingen hög i närheten: då behöver inget ritas.
      const syns = !jord.every(langt);
      for (const m of [hogar, halen]) m.parent!.visible = syns;
      jord.forEach((j, i) => {
        storlek[i] += ((j.klar ? 0 : 1 - j.tag * 0.2) - storlek[i]) * Math.min(1, dt * 12);
        d.position.set(j.x, 0, j.z);
        d.rotation.set(0, i * 1.7, this.ruska(j, t) * 0.7);
        d.scale.set(1 + (1 - storlek[i]) * 0.12, Math.max(0.001, storlek[i]), 1 + (1 - storlek[i]) * 0.12);
        if (storlek[i] < 0.03) d.scale.setScalar(0);
        d.updateMatrix();
        hogar.setMatrixAt(i, d.matrix);
        d.rotation.z = 0;
        d.scale.setScalar(1 - Math.min(1, storlek[i] * 1.6));
        d.updateMatrix();
        halen.setMatrixAt(i, d.matrix);
      });
      hogar.instanceMatrix.needsUpdate = halen.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------- Vattenskålar, hyss och den hittade saken ----------
  private smatt() {
    this.v.bana.skalar.forEach((s, i) => {
      const g = this.lagg(sak(ihop([pa(cyl(SKAL.uppe, SKAL.nere, SKAL.hojd, '#e8453c', 22), 0, SKAL.hojd / 2, 0), pa(cyl(0.65, 0.65, 0.05, LJUSBLA, 20), 0, SKAL.hojd, 0)])), skalX(s), s.y, s.z);
      const tass = sak(this.tassform(GULD), 0);
      tass.scale.setScalar(1.3);
      tass.rotation.x = P / 2;
      g.add(tass);
      this.uppdatera.push((t) => {
        tass.visible = i <= this.v.skal && i > 0;
        tass.position.y = 2.5 + Math.sin(t * 2) * 0.08; // ovanför en hund som står i skålen
      });
    });
    this.v.bana.hyss.forEach((h) => {
      if (h.typ === 'pol') {
        // Våt lera: ojämn kant, mörk mitt och blänk, så att den inte liknar en jordhög.
        const flack = (r: number, y: number, f: string, n: number, x = 0, z = 0) => {
          const form = new THREE.Shape(Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * 2 * P, q = r * (1 + 0.09 * Math.sin(a * 3 + n) + 0.05 * Math.sin(a * 7 + n * 2)); return new THREE.Vector2(Math.cos(a) * q + x, Math.sin(a) * q + z); }));
          return farga(new THREE.ShapeGeometry(form).rotateX(-P / 2).translate(0, y, 0), f);
        };
        this.lagg(new THREE.Mesh(ihop([flack(h.r * 1.08, 0, '#8d6238', 1), flack(h.r * 0.94, 0.012, '#5d3a20', 1), flack(h.r * 0.7, 0.024, '#6f4728', 4, 0.1, 0.1), ...[[-0.4, 0.45, 0.3], [0.1, 0.62, 0.13], [0.5, -0.35, 0.18]].map(([x, z, r], i) => flack(h.r * r, 0.036, i ? '#c79b6c' : '#b98a5b', i + 2, x * h.r, z * h.r)), ...[[0.45, 0.2], [-0.3, -0.4], [-0.6, 0]].map(([x, z], i) => pa(boll(0.12 + i * 0.03, '#7d5230', 9), x * h.r, 0.02, z * h.r, [0, 0, 0], [1, 0.6, 1]))]), malat), h.x, 0.03, h.z);
      }
      else if (h.typ === 'svamp') {
        const g = this.lagg(sak(ihop([pa(cyl(0.4, 0.5, 0.5, '#fff2df', 14), 0, 0.1, 0), pa(boll(h.r, '#e8453c', 20), 0, 0.2, 0, [0, 0, 0], [1, 0.42, 1]), ...[0, 1, 2, 3, 4].map((i) => pa(boll(0.2, '#fff6df', 8), Math.cos(i * 1.26) * 0.7, 0.55, Math.sin(i * 1.26) * 0.7, [0, 0, 0], [1, 0.4, 1]))])), h.x, 0, h.z);
        this.studs.push({ g, x: h.x, z: h.z, f: 0 });
      } else {
        const d = byggGroda();
        this.lagg(d.g, h.x, 0, h.z);
        const fint: THREE.Object3D[] = [];
        d.g.traverse((o) => o.userData.kontur && fint.push(o));
        this.grodor.push({ d, fint, x: h.x, z: h.z, f: 0, styrs: false });
      }
    });
    this.uppdatera.push((t, dt) => {
      for (const s of this.studs) {
        s.f = Math.max(0, s.f - dt * 1.6);
        // Svampen guppar mjukt när någon är nära och trycks ihop när den används.
        const q = !s.f && this.lockar(s.x, s.z, 5) ? Math.sin(t * 6) * 0.06 : Math.sin(s.f * P * 3) * 0.25 * s.f;
        s.g.scale.set(1 + q, 1 - q * 1.3, 1 + q);
      }
      for (const s of this.grodor) {
        // Från humlan syns grodan långt i förväg. Konturerna är då tunnare än en bildpunkt.
        const nara = this.v.hundar.some((h) => Math.abs(h.z - s.z) < 36);
        for (const o of s.fint) o.visible = nara;
        if (s.styrs) continue;
        // Ett skall och grodan gör en volt.
        s.f = Math.max(0, s.f - dt * 1.25);
        const f = 1 - s.f, v = s.f ? f * f * (3 - 2 * f) * 2 * P : 0, hojd = s.f ? Math.sin(f * P) * 2 : 0;
        s.d.g.position.set(s.x, hojd, s.z);
        s.d.inre.rotation.x = -v;
        s.d.inre.position.set(0, 0.6 * (1 - Math.cos(v)), 0.6 * Math.sin(v));
        this.sitt(s, t, dt, hojd / 2, this.lockar(s.x, s.z, 6, (k) => k.formaga === 'skall'));
      }
    });
    const k = this.v.bana.sak;
    if (k) {
      // Husses handske, blå och vit, tappad på väg ut. Den ligger kvar medan de nosar på den.
      const g = new THREE.Group(), h = byggHandske();
      h.position.z = -0.2;
      h.rotation.set(-0.12, 0, 0.06);
      g.add(h);
      g.scale.setScalar(1.35);
      this.lagg(g, k.x, 0, k.z);
      let gladje = 0;
      /** 0 = uppe och 1 = nertryckt. Ett lugnt tryck varannan sekund. */
      const tryck = (t: number) => { const f = (t * 0.55) % 1; return f < 0.16 ? f / 0.16 : f < 0.3 ? 1 : f < 0.5 ? 1 - (f - 0.3) / 0.2 : 0; };
      this.uppdatera.push((t, dt) => {
        // Den vinkar lite med fingrarna i vinden tills hundarna är där, och hoppar till när de hittar den.
        gladje = this.v.sakHittad ? gladje + dt : 0;
        const hopp = Math.max(0, Math.sin(Math.min(1, gladje / 0.55) * P));
        g.position.y = hopp * 0.9 + (this.v.sakHittad ? 0 : Math.max(0, Math.sin(t * 2.4)) * 0.16);
        g.rotation.set(this.v.sakHittad ? 0 : Math.max(0, Math.sin(t * 2.4)) * 0.07, P * 0.86 + Math.sin(t * 1.1) * 0.03 + hopp * 0.4, 0);
        // Den trycks ihop i takt med knapparna ovanför.
        const s = gladje > 0.9 && !this.v.klar ? tryck(t) * 0.09 : 0;
        g.scale.set(1.35 * (1 + s), 1.35 * (1 - s * 2.4), 1.35 * (1 + s));
      });
      this.knappar(k.x, k.z, () => gladje, tryck);
    }
  }
  /** Två handlingsknappar över saken, en för varje hund, som trycks ner samtidigt: gör det här, tillsammans. Den som nyss har tryckt lyser upp. */
  private knappar(x: number, z: number, hittad: () => number, tryck: (t: number) => number) {
    const alla = (['skall', 'klibb'] as const).map((f, i) => {
      const farg = f === 'skall' ? BLA : BARN, g = new THREE.Group(), kropp = new THREE.Group();
      // Tassen är densamma som på telefonens knapp. Ringen är hundens form.
      const tass = (y: number, s: number, c: string) => ihop([[0, 0.2, 0.3], [-0.38, -0.1, 0.125], [-0.14, -0.32, 0.14], [0.14, -0.32, 0.14], [0.38, -0.1, 0.125]].map(([tx, tz, r]) => pa(cyl(r + s, r + s, 0.05, c, 16), tx, y, tz, [0, 0, 0], tz > 0 ? [1.15, 1, 0.9] : [1, 1, 1.2])));
      kropp.add(sak(ihop([pa(cyl(0.86, 0.9, 0.24, '#f7b52a', 34), 0, 0, 0), pa(cyl(0.74, 0.78, 0.08, '#ffd766', 34), 0, 0.13, 0), tass(0.18, 0.055, '#3a220d'), tass(0.21, 0, '#fffaf0')]), 0.05));
      const ringen = new THREE.Mesh(markring(1.12, f), malat);
      g.add(kropp, ringen);
      // Lutad mot kameran.
      g.rotation.x = 0.72;
      return { g: this.lagg(g, x + (i ? 1.25 : -1.25), 0, z), kropp, ringen, farg, sett: -1, lyser: 0, fram: 0, hund: this.v.typer.findIndex((q) => q.formaga === f) };
    });
    this.uppdatera.push((t, dt) => {
      const visa = hittad() > 0.7 && !this.v.klar;
      for (const q of alla) {
        const antal = this.v.hundar[q.hund].antalFormaga;
        if (antal !== q.sett && q.sett >= 0 && visa) (q.lyser = 1), this.puff(q.g.position.x, 2.9, z, q.farg, 8, 3);
        q.sett = antal;
        q.lyser = Math.max(0, q.lyser - dt / INST.samtidigt);
        q.fram += ((visa ? 1 : 0) - q.fram) * Math.min(1, dt * 9);
        q.g.visible = q.fram > 0.02;
        const ner = Math.max(tryck(t), q.lyser);
        q.g.position.y = 2.75 + Math.sin(t * 1.6) * 0.05;
        q.g.scale.setScalar(q.fram * (1 + q.lyser * 0.22));
        q.kropp.position.y = 0.2 - ner * 0.32;
        q.ringen.scale.setScalar(1 + ner * 0.14);
        q.ringen.rotation.y = t * 0.25;
      }
    });
  }
  private studs: { g: THREE.Object3D; x: number; z: number; f: number }[] = [];
  private grodor: { d: ReturnType<typeof byggGroda>; fint: THREE.Object3D[]; x: number; z: number; f: number; styrs: boolean }[] = [];
  /** Grodan andas med halsen, blinkar och vänder sig mot närmaste hund. luft: 0 = sitter, 1 = mitt i hoppet. */
  private sitt({ d }: { d: ReturnType<typeof byggGroda> }, t: number, dt: number, luft: number, redo: boolean) {
    const p = d.g.position, h = this.v.hundar.reduce((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b));
    if (!luft && Math.hypot(h.x - p.x, h.z - p.z) < 14) {
      const mal = Math.atan2(h.x - p.x, h.z - p.z) - d.g.rotation.y;
      d.g.rotation.y += Math.atan2(Math.sin(mal), Math.cos(mal)) * Math.min(1, dt * 5);
    }
    const kvack = Math.max(0, Math.sin(t * (redo ? 5 : 1.8))) ** 2;
    d.hals.scale.setScalar(0.75 + kvack * (redo ? 0.75 : 0.4));
    d.ogon.scale.y = (t * 0.29 + p.x) % 1 < 0.04 ? 0.12 : 1;
    d.inre.scale.set(1.15 * (1 + (redo ? kvack * 0.05 : 0) - luft * 0.06), 1.15 * (1 - (redo ? kvack * 0.05 : 0) + luft * 0.16), 1.15);
    for (const b of d.bak) b.rotation.x = luft * 1.35;
  }

  /** Ett litet moln av bollar: varje handling ska synas. */
  puff(x: number, y: number, z: number, farg: string, n = 8, kraft = 3) {
    const c = new THREE.Color(farg);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 7, plats = this.partiklar.length < 90 ? this.partiklar.length : Math.floor(Math.random() * 90);
      this.partiklar[plats] = { x, y, z, vx: Math.cos(a) * kraft * Math.random(), vy: kraft * (0.4 + Math.random() * 0.8), vz: Math.sin(a) * kraft * Math.random(), liv: 0.6 + Math.random() * 0.3, s: 0.7 + Math.random() };
      this.bollar.setColorAt(plats, c);
    }
    this.bollar.instanceColor!.needsUpdate = true;
  }
  /** En ljusstråle skjuter upp ur vattenskålen: hit är platsen sparad. */
  strale(x: number, y: number, z: number) {
    this.sken ??= this.byggStrale();
    this.sken.g.position.set(x, y + 0.1, z);
    this.sken.t.value = 0;
  }
  private sken: { g: THREE.Group; t: { value: number } } | null = null;
  private byggStrale() {
    const t = { value: 9 }, g = new THREE.Group();
    // Tre smala, nästan vita slöjor i varandra. Lagret står i uv.x och höjden i uv.y.
    const lager = [0.1, 0.26, 0.55].map((r, i) => {
      const c = new THREE.CylinderGeometry(r * 1.5, r, 11, 28, 1, true).translate(0, 5.5, 0), uv = c.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setX(k, i / 2);
      return c;
    });
    const golv = new THREE.RingGeometry(0.8, 1, 48).rotateX(-P / 2), uv = golv.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, 2, 0);
    const m = new THREE.Mesh(ihop([...lager, golv]), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t },
      vertexShader: `uniform float t;varying vec2 vU;varying vec3 vP;varying float vM;
void main(){vU=uv;vec3 p=position;float upp=1.-pow(1.-min(t/.7,1.),3.);
if(uv.x>1.5)p.xz*=1.+(1.-exp(-t*2.2))*2.6;else{p.y*=upp;p.xz*=1.+.12*sin(p.y*.8-t*3.);}
vP=p;vec4 mv=modelViewMatrix*vec4(p,1.);vM=abs(dot(normalize(normalMatrix*normal),normalize(mv.xyz)));gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `${BRUS}uniform float t;varying vec2 vU;varying vec3 vP;varying float vM;
void main(){float a,in_=smoothstep(0.,.25,t),ut=1.-smoothstep(1.1,2.6,t);vec3 f=mix(vec3(1.),${glsl('#fff1c9')},min(vU.x,1.));
if(vU.x>1.5){a=.42*(1.-smoothstep(.2,1.5,t));}
else{float strimma=n3(vec3(vP.x*7.,vP.y*.18-t*.9,vP.z*7.));a=mix(.5,.13,vU.x)*smoothstep(.0,.9,vM)*pow(1.-vU.y,1.4)*(.55+.75*strimma)*in_*ut;}
gl_FragColor=vec4(f,a);
#include <colorspace_fragment>
}`,
    }));
    m.frustumCulled = false;
    g.add(m);
    this.rot.add(g);
    this.uppdatera.push((_, dt) => (g.visible = (t.value += dt) < 2.6));
    return { g, t };
  }
  /** Var klibbet fäster på det som hålls fast. */
  fastpunkt(id: string): [number, number, number] | null {
    const r = id && this.v.bana.rotter.find((q) => q.id === id);
    if (r) return [r.x + 0.45, 1.15, r.z];
    const q = id && this.v.blommor.find((b) => b.b.id === id);
    return q ? [q.b.x + q.dx, q.b.y + 0.9, q.b.z] : null;
  }
  gunga(x: number, z: number) {
    for (const s of [...this.studs, ...this.grodor]) if (Math.hypot(s.x - x, s.z - z) < 2.5) s.f = 1;
  }

  rita(t: number, dt: number, kz: number, kx: number, sikt: number, bak: number) {
    tiden.value = t;
    this.fjarran.position.set(kx * 0.8, 0, kz);
    for (const b of this.bitar) b.g.visible = b.z - (b.d ?? 0) / 2 < bak && b.z + (b.d ?? 0) / 2 > kz - sikt;
    this.uppdatera.forEach((f) => f(t, dt));
    const m = new THREE.Matrix4();
    for (let i = 0; i < 90; i++) {
      const p = this.partiklar[i];
      if (p && p.liv > 0) {
        p.liv -= dt;
        p.vy -= 9 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }
      const s = p ? Math.max(0, p.liv) * p.s * 1.6 : 0;
      this.bollar.setMatrixAt(i, p ? m.makeScale(s, s, s).setPosition(p.x, p.y, p.z) : m.makeScale(0, 0, 0));
    }
    this.bollar.instanceMatrix.needsUpdate = true;
  }

  /** Lämnar tillbaka minnet när världen byts. */
  stang() {
    this.scen.remove(this.rot);
    this.rot.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
  }
}
