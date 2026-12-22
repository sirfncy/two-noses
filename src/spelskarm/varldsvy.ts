import * as THREE from 'three';
import { INST } from '../installningar';
import { JORD, SKAL, skalX, kant, kanter, type Bana, type Block } from '../regler/bana';
import type { Varld } from '../regler/varld';
import { angsblomma, benform, blomform, BRUS, boll, cyl, dimma, type Farg, farga, glsl, ihop, kontur, konturform, lada, malat, malatMaterial, markfarg, markkontur, pa, piller, ring, sak, skumfarg, slump, storblad, stra, svarv, tiden, vajande, vattenfarg } from './former';

type G = THREE.BufferGeometry;
const P = Math.PI, BIT = 40;
const BLA = '#2f8fe0', BARN = '#f2a91e', GULD = '#ffd257', LJUSBLA = '#9fdcf5';
const STRAN = ['#4da63a', '#6fc045', '#3f9a3c'], BLAD = ['#ff8fb5', '#b48cf2', '#7cc0ff', '#ff9a6b'];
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
  private spar;

  constructor(private scen: THREE.Scene, private v: Varld) {
    const b = v.bana;
    scen.add(this.rot);
    this.fast(b);
    this.blommor();
    this.tungt();
    this.kanna();
    this.humla();
    this.godis();
    this.jordhogar();
    this.smatt();
    this.garden(b);
    this.luften();
    // Damm, vattenstänk och gnistor delar på ett enda ritanrop.
    this.bollar = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' }), 90);
    this.bollar.frustumCulled = false;
    this.bollar.setColorAt(0, new THREE.Color('#fff'));
    this.spar = new THREE.InstancedMesh(this.tassform(), new THREE.MeshBasicMaterial({ color: '#fff' }), 24);
    this.spar.frustumCulled = false;
    this.spar.setColorAt(0, new THREE.Color('#fff'));
    this.rot.add(this.bollar, this.spar);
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
        // Ett bo av plankor. Ingången är lagom för den lilla hunden.
        if (q.typ === 'hal') in_(q.z, pa(lada(q.b, 0.5, q.d, '#b98a52'), q.x, 1.35, q.z), pa(lada((q.b - 1) / 2, 1.2, q.d, '#b98a52'), q.x - q.b / 4 - 0.25, 0.6, q.z), pa(lada((q.b - 1) / 2, 1.2, q.d, '#b98a52'), q.x + q.b / 4 + 0.25, 0.6, q.z), pa(ring(0.55, 0.1, BLA, P), q.x, 0.55, q.z + 0.25));
        else in_(q.z, pa(lada(q.b, 1.6, q.d, '#a5763f'), q.x, 0.8, q.z));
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
    // Häckarna lägger sig ner när båda har gått förbi, så att de inte skymmer kameran.
    hackar.forEach((g, z) => {
      const m = this.lagg(sak(ihop(g), 0.05), 0, 0, z);
      this.uppdatera.push((_, dt) => {
        const mal = this.v.hundar.every((h) => h.z < z - 0.4) ? 0.12 : 1;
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
    // Portarna av blad glider upp.
    this.v.portar.forEach((q) => {
      const { block: k, knapp } = q.p;
      const port = this.lagg(sak(ihop([...Array.from({ length: 5 }, (_, i) => pa(lada(k.b / 5 - 0.06, 4.4, 0.4, i % 2 ? '#d9774a' : '#e58d5f'), (i - 2) * (k.b / 5), 2.2, 0)), pa(boll(0.35, GULD, 10), 0, 2.4, 0.3)])), k.x, 0, k.z);
      const platta = this.lagg(sak(ihop([cyl(knapp.r, knapp.r + 0.1, 0.22, GULD, 24), pa(cyl(knapp.r * 0.7, knapp.r * 0.7, 0.1, '#fff2c4', 24), 0, 0.12, 0)])), knapp.x, 0.1, knapp.z);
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
      const { b } = q, f = BLAD[this.v.blommor.indexOf(q) % 4];
      const g = new THREE.Group(), krona = new THREE.Group();
      const n = 8, form = konturform(pa(boll(b.r * 0.5, f, 14), 0, 0, b.r * 0.52, [0, 0, 0], [0.8, 0.16, 1.05]));
      const blad = new THREE.InstancedMesh(form, malat, n), kant = new THREE.InstancedMesh(form, kontur(0.045), n), d = new THREE.Object3D();
      kant.instanceMatrix = blad.instanceMatrix;
      blad.castShadow = blad.receiveShadow = true;
      blad.frustumCulled = kant.frustumCulled = false;
      d.rotation.order = 'YXZ';
      krona.add(blad, kant);
      krona.add(sak(pa(boll(b.r * 0.42, GULD, 12), 0, 0, 0, [0, 0, 0], [1, 0.32, 1]), 0.03));
      // En stängd knopp har Echos blåa våg runt sig: den väntar på ett skall.
      const vag = new THREE.Mesh(ring(b.r * 0.55, 0.07, BLA).rotateX(P / 2), malat);
      g.add(krona, vag);
      this.lagg(g, b.x, b.y - 0.12, b.z);
      let oppen = 0, lust = 0;
      this.uppdatera.push((t, dt) => {
        oppen += ((q.kvar > 0 ? 1 : 0) - oppen) * Math.min(1, dt * 9);
        // Skakar en stund innan den stänger.
        const skakar = q.kvar > 0 && q.kvar < 1.6 && !q.haller ? Math.sin(t * 22) * 0.05 : 0;
        const mal = b.tulpan ? 0.55 : 0;
        for (let i = 0; i < n; i++) {
          d.rotation.set(-(1.35 - oppen * (1.35 - mal)), (i * 2 * P) / n, 0);
          d.updateMatrix();
          blad.setMatrixAt(i, d.matrix);
        }
        blad.instanceMatrix.needsUpdate = true;
        krona.rotation.z = skakar;
        // Når skallet hit guppar knoppen, och vågen runt den växer.
        const redo = oppen < 0.5 && !(b.blockas && !this.v.tung(b.blockas).klar);
        lust += ((redo && this.lockar(b.x, b.z, INST.forma.radie + b.r, (k) => k.formaga === 'skall') ? 1 : 0) - lust) * Math.min(1, dt * 5);
        krona.scale.setScalar(0.62 + oppen * 0.38 + lust * Math.sin(t * 7) * 0.05);
        vag.scale.setScalar(1 + lust * (0.28 + Math.sin(t * 7) * 0.12));
        krona.position.y = b.tulpan ? 0.25 : (1 - oppen) * -0.15;
        vag.visible = redo;
        vag.position.y = 0.5 + Math.sin(t * 3) * 0.1;
        g.position.x = b.x + q.dx;
      });
    }
    for (const r of this.v.bana.rotter) {
      const g = this.lagg(sak(ihop([pa(boll(0.75, BARN, 14), 0, 0.15, 0, [0, 0, 0], [1, 0.6, 1]), ...[0, 1, 2, 3].map((i) => pa(cyl(0.12, 0.2, 1.6, '#c07f2a', 6), Math.cos(i * 1.6) * 0.8, 0.1, Math.sin(i * 1.6) * 0.8, [0, -i * 1.6, P / 2 - 0.15])), pa(boll(0.22, '#ffe7ad', 8), -0.25, 0.5, 0.3), pa(cyl(0.12, 0.12, 9.5, '#c07f2a', 6), 1.2, 0.02, -5, [P / 2, 0, -0.24])])), r.x, 0, r.z);
      this.uppdatera.push((t) => g.scale.setScalar(1 + (this.v.hundar.some((h) => h.fast === r.id) ? Math.sin(t * 8) * 0.04 : this.lockar(r.x, r.z, INST.forma.radie, (k) => k.formaga === 'klibb') ? Math.max(0, Math.sin(t * 5)) * 0.09 : 0)));
    }
  }

  // ---------- Det som går att knuffa ----------
  private tungt() {
    this.v.tunga.forEach((q) => {
      const { t } = q, band = t.behov === 'stor' ? BARN : t.behov === 'liten' ? BLA : GULD;
      let g: THREE.Object3D;
      if (t.utseende === 'droppe') {
        const m = new THREE.Mesh(new THREE.SphereGeometry(t.r, 24, 18), new THREE.MeshToonMaterial({ color: '#c6f0fd', transparent: true, opacity: 0.82 }));
        m.add(new THREE.Mesh(konturform(new THREE.SphereGeometry(t.r, 24, 18).toNonIndexed()), kontur(0.07)), new THREE.Mesh(pa(boll(0.24, '#fff', 8), -0.5, 0.6, 0.95), malat), new THREE.Mesh(ring(t.r * 1.01, 0.09, band).rotateX(P / 2), malat));
        g = m;
      } else if (t.utseende === 'arta')
        g = sak(ihop([pa(piller(1, 9, '#69c24a'), 0, 0, 0, [P / 2, 0, 0], [1.2, 0.5, 1]), ...[-4, -2, 0, 2, 4].map((z) => pa(boll(0.75, '#a8ea78', 12), 0, 0.12, z, [0, 0, 0], [1, 0.6, 1])), ...[-5, 5].map((z) => pa(ring(0.8, 0.12, band), 0, 0, z, [0, 0, 0], [1.2, 0.5, 1]))]));
      else
        g = sak(ihop([pa(svarv([[0, 0], [t.r * 0.72, 0], [t.r * 0.78, 0.08], [t.r * 0.96, t.h - 0.55], [t.r * 1.06, t.h - 0.5], [t.r * 1.1, t.h - 0.4], [t.r * 1.1, t.h - 0.08], [t.r * 1.04, t.h], [t.r * 0.94, t.h], [t.r * 0.9, t.h - 0.06], [0, t.h - 0.02]], (x, y, z) => (y > t.h - 0.1 && Math.hypot(x, z) < t.r * 0.92 ? '#6b4226' : y > t.h - 0.52 ? '#e58d5f' : '#d9774a'), 30), 0, -t.h / 2, 0), pa(ring(t.r * 0.9, 0.1, band), 0, 0, 0, [P / 2, 0, 0])]), 0.06);
      const r = t.blir === 'bro' ? 1 : t.h / 2;
      this.lagg(g, q.x, r, q.z);
      const [tx, tz] = t.till, langd = Math.hypot(tx - t.x, tz - t.z) || 1, orkar = (k: { storlek: string }) => t.behov === 'bada' || k.storlek === t.behov;
      let lust = 0;
      this.uppdatera.push((time, dt) => {
        const f = Math.min(1, dt * 6), p = g.position;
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
        if (t.utseende === 'arta') g.rotation.z = q.klar ? 0 : Math.sin(p.x * 2) * 0.25;
        g.scale.setScalar(1 + (q.knuffas ? Math.sin(time * 14) * 0.015 : 0));
      });
    });
  }

  // ---------- Vattenkannan och morötterna ----------
  private kanna() {
    const k = this.v.bana.kanna;
    if (!k) return;
    const g = this.lagg(new THREE.Group(), k.x, 0, k.z) as THREE.Group;
    g.add(sak(ihop([pa(cyl(k.r, k.r * 1.12, 4.4, '#3d9fd6', 28), 0, 2.2, 0), pa(ring(k.r, 0.22, '#2f7fb0'), 0, 4.4, 0, [P / 2, 0, 0]), pa(ring(1.7, 0.28, '#2f7fb0', P), 0, 4.4, 0)]), 0.07));
    const pip = sak(ihop([pa(cyl(0.45, 0.65, 4, '#3d9fd6', 14), 0, 3.4, -3.2, [-0.95, 0, 0]), pa(cyl(1, 0.5, 0.7, '#2f7fb0', 16), 0, 4.7, -5, [-0.95, 0, 0])]), 0.07);
    g.add(pip);
    // Kannan blir genomskinlig när en hund är bakom den.
    const gjutet = malatMaterial(), kanter: THREE.Object3D[] = [];
    gjutet.transparent = true;
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      if (o.userData.kontur) kanter.push(o);
      else o.material = gjutet;
    });
    this.uppdatera.push((_, dt) => {
      const skymd = this.v.hundar.some((h) => h.z < k.z + 0.5 && h.z > k.z - 9 && Math.abs(h.x - k.x) < k.r + 1.5);
      gjutet.opacity += ((skymd ? 0.35 : 1) - gjutet.opacity) * Math.min(1, dt * 8);
      kanter.forEach((o) => (o.visible = gjutet.opacity > 0.9));
    });
    const plattor = k.plattor.map(([x, z], i) => this.lagg(sak(ihop([cyl(1.7, 1.8, 0.22, i ? BARN : BLA, 26), pa(cyl(1.25, 1.25, 0.1, '#fff2c4', 26), 0, 0.12, 0)])), x, 0.1, z));
    const droppar = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#d6f7ff' }), 40);
    droppar.frustumCulled = false;
    this.rot.add(droppar);
    const m = new THREE.Matrix4();
    let vinkel = 0;
    this.uppdatera.push((t, dt) => {
      const { sida, pa: tryckt } = this.v.kanna;
      const mal = this.v.morotter.find((q) => q.m.sida === sida)?.m;
      const v = mal ? Math.atan2(-(mal.x - k.x), -(mal.z - k.z)) : 0;
      vinkel += (v - vinkel) * Math.min(1, dt * 5);
      pip.rotation.y = vinkel;
      g.rotation.z = ((sida ?? 0) * -0.06);
      plattor.forEach((p, i) => (p.position.y += ((tryckt[i] ? 0 : 0.1) - p.position.y) * Math.min(1, dt * 15)));
      const x0 = k.x - Math.sin(vinkel) * 5.4, z0 = k.z - Math.cos(vinkel) * 5.4;
      for (let i = 0; i < 40; i++) {
        const f = (t * 1.1 + i / 40) % 1;
        if (mal) m.makeTranslation(x0 + (mal.x - x0) * f + (slump(i) - 0.5), 4.6 + f * 2.5 - f * f * 7, z0 + (mal.z - z0) * f + (slump(i, 1) - 0.5));
        else m.makeScale(0, 0, 0);
        droppar.setMatrixAt(i, m);
      }
      droppar.instanceMatrix.needsUpdate = true;
    });
    for (const q of this.v.morotter) {
      const { m: d } = q, h = d.topp + 0.6;
      const mo = this.lagg(sak(ihop([svarv(([[0, -h], [d.r * 0.76, -h], [d.r * 0.96, -0.3], [d.r * 0.94, -0.12], [d.r * 0.82, -0.02], [0, 0]] as [number, number][]).flatMap((q, i, a) => (i === 1 ? Array.from({ length: 14 }, (_, k): [number, number] => [q[0] + ((a[2][0] - q[0]) * k) / 14, q[1] + ((a[2][1] - q[1]) * k) / 14]) : [q])), (_, y) => ((((y * 1.7) % 1) + 1) % 1 < 0.16 ? '#e0701c' : '#ff8f2e'), 28), ...[0, 1, 2, 3, 4, 5].map((i) => pa(stra(1.4, 0.5, '#4da63a', 0.13), Math.cos(i * 1.05) * d.r * 0.78, -0.05, Math.sin(i * 1.05) * d.r * 0.78, [0, -i * 1.05, 0]))])), d.x, 0, d.z);
      this.uppdatera.push((t, dt) => {
        const mal = -d.topp + 0.1 + (d.topp - 0.1) * q.vuxen;
        mo.position.y += (mal - mo.position.y) * Math.min(1, dt * 8);
        mo.rotation.z = q.vuxen > 0 && q.vuxen < 1 ? Math.sin(t * 16) * 0.03 : 0;
      });
    }
  }

  // ---------- Humlan ----------
  private humla() {
    const h = this.v.bana.humla;
    if (!h) return;
    const g = new THREE.Group();
    const kropp = [pa(boll(1, (_x, _y, z) => ((((z * 1.45 + 0.1) % 1) + 1) % 1 < 0.5 ? '#2b2229' : '#ffc933'), 40), 0, 0, 0, [0, 0, 0], [1.08, 1.05, 1.5])];
    g.add(sak(ihop([...kropp, pa(boll(0.7, '#2b2229', 14), 0, 0.1, -1.5), ...[-1, 1].flatMap((s) => [pa(boll(0.2, '#fffdf0', 10), s * 0.32, 0.3, -2.02), pa(boll(0.1, '#17151a', 8), s * 0.32, 0.3, -2.18), pa(cyl(0.04, 0.04, 0.7, '#2b2229', 5), s * 0.25, 0.95, -1.75, [-0.5, 0, s * -0.3])])]), 0.06));
    const vingar = [-1, 1].map((s) => {
      const v = new THREE.Group();
      v.add(sak(pa(boll(1, '#eefaff', 18), s * 1.1, 0, 0, [0, 0, 0], [1.1, 0.08, 0.6]), 0.04));
      v.position.set(s * 0.5, 0.75, 0.2);
      g.add(v);
      return { v, s };
    });
    this.rot.add(g);
    let lx = h.x, borta = 0;
    this.uppdatera.push((t, dt) => {
      const q = this.v.humla;
      g.position.set(q.x, q.y + (q.framme ? 0.6 : Math.sin(t * 3) * 0.08), q.z);
      g.rotation.z += ((lx - q.x) / Math.max(dt, 0.001) * 0.05 - g.rotation.z) * Math.min(1, dt * 6);
      // När hundarna har klivit av flyger den vidare, så att den inte står i vägen.
      if (q.framme) borta += dt;
      const f = Math.max(0, borta - 1.2);
      g.position.y += f * f * 1.6;
      g.position.x += f * f * 1.8;
      g.visible = f < 6;
      g.rotation.x = q.fastnat ? Math.sin(t * 9) * 0.1 : 0;
      lx = q.x;
      vingar.forEach(({ v, s }) => (v.rotation.z = s * (0.35 + Math.sin(t * (q.flyger ? 34 : 7)) * 0.45)));
    });
    // Hindren i luften. Öppningen har en guldring eller fri luft.
    const glas = new THREE.MeshBasicMaterial({ color: '#bdeeff', transparent: true, opacity: 0.55, depthWrite: false });
    h.hinder.forEach((o, n) => {
      if (o.typ === 'solros') {
        const s: G[] = [];
        for (let x = -h.bredd - 5; x <= h.bredd + 5; x += 1.9) if (Math.abs(x - o.x) > o.rx + 0.9) s.push(...solros(x, 0, 7 + slump(x, n) * 6, Math.round(x + 20)));
        this.lagg(sak(ihop(s), 0.05), 0, 0, o.z);
      } else if (o.typ === 'spridare') {
        const grupp = new THREE.Group();
        const dusch = (y0: number, y1: number) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(2 * h.bredd + 8, y1 - y0, 0.3), glas);
          m.position.y = (y0 + y1) / 2;
          grupp.add(m);
          for (const y of [y0, y1]) if (Math.abs(y - o.y) < o.ry + 0.7) { const l = sak(pa(cyl(0.16, 0.16, 2 * h.bredd + 8, BARN, 8), 0, y, 0, [0, 0, P / 2])); grupp.add(l); }
        };
        dusch(o.y + o.ry + 0.4, 17);
        dusch(-1, o.y - o.ry - 0.4);
        grupp.add(sak(ihop([-1, 1].map((s) => pa(cyl(0.4, 0.5, 18, '#2f7fb0', 10), s * (h.bredd + 3.5), 8, 0)))));
        this.lagg(grupp, 0, 0, o.z);
      } else {
        const f = new THREE.Shape([[-14, -1], [14, -1], [14, 15], [10, 17], [0, 18], [-10, 17], [-14, 15]].map(([x, y]) => new THREE.Vector2(x, y)));
        const hal = new THREE.Path();
        hal.absellipse(o.x, o.y + 0.2, o.rx + 0.7, o.ry + 0.9, 0, 2 * P, false, 0);
        f.holes.push(hal);
        const blad = Array.from({ length: 50 }, (_, i) => [(slump(i, n) - 0.5) * 26, slump(i, n + 9) * 16] as const).filter(([x, y]) => Math.hypot((x - o.x) / (o.rx + 2), (y - o.y) / (o.ry + 2)) > 1);
        this.lagg(sak(ihop([farga(new THREE.ExtrudeGeometry(f, { depth: 1.2, bevelEnabled: false, curveSegments: 20 }), '#4da63a'), ...blad.map(([x, y], i) => pa(boll(1, STRAN[i % 3], 8), x, y, 1.2, [0, 0, i], [1.3, 0.7, 0.3])), pa(ring(1, 0.12, GULD), o.x, o.y + 0.2, 1.3, [0, 0, 0], [o.rx + 0.7, o.ry + 0.9, 1])]), 0.06), 0, 0, o.z - 0.6);
      }
    });
    for (let i = 0; i < 26; i++) {
      const z = -190 - i * 4.2, x = (i % 2 ? 1 : -1) * (h.bredd + 5 + slump(i, 7) * 9);
      this.lagg(sak(ihop(solros(0, 0, 5 + slump(i) * 9, i, 1.5)), 0.05), x, 0, z);
    }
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
    const d = new THREE.Object3D(), tagen = godis.map((_, i) => (this.v.godis.has(i) ? 9 : 0));
    this.uppdatera.push((t, dt) => {
      const zMitt = (this.v.hundar[0].z + this.v.hundar[1].z) / 2;
      godis.forEach((g, i) => {
        if (this.v.godis.has(i)) tagen[i] += dt * 3;
        const syns = Math.abs(g.z - zMitt) < 60 && tagen[i] < 1 && (!g.dold || this.v.avslojat[i] > 0) && !(g.under && !this.v.tung(g.under).klar);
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
        d.scale.setScalar(syns ? 1.45 * (1 - tagen[i]) : 0);
        d.updateMatrix();
        m.setMatrixAt(i, d.matrix);
        pos.set(syns ? d.position.toArray() : [0, -50, 0], i * 3);
      });
      m.instanceMatrix.needsUpdate = true;
      punkt.attributes.position.needsUpdate = true;
    });
    ben.forEach((b, i) => {
      const g = sak(benform('#ffd257'), 0.03), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sken, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.scale.setScalar(1.6);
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
  /** Högen skakar till i korta ryck när en hund är nära nog att gräva. */
  private ruska(j: { x: number; z: number }, t: number) {
    return this.lockar(j.x, j.z, 3) ? Math.sin(t * 17) * 0.1 * Math.max(0, Math.sin(t * 3.2)) : 0;
  }
  private jordhogar() {
    const { jord } = this.v, n = jord.length;
    if (!n) return;
    const R = JORD.r, MORK = '#6b4226', LJUS = '#9a6a3e';
    const klump = (x: number, y: number, z: number, r: number, i: number) => pa(boll(r, i % 2 ? LJUS : '#80522e', 9), x, y, z, [i, i * 2, 0], [1.2, 0.8, 1]);
    const runt = (antal: number, r: number, s: number) => Array.from({ length: antal }, (_, i) => { const a = (i / antal) * 2 * P + slump(i, 3); return klump(Math.cos(a) * r * (0.92 + slump(i) * 0.16), 0.05, Math.sin(a) * r * (0.92 + slump(i) * 0.16), s * (0.7 + slump(i, 8) * 0.6), i); });
    const hog = konturform(ihop([pa(boll(R * 0.92, (_x, y) => (y > R * 0.45 ? LJUS : '#80522e'), 18), 0, 0, 0, [0, 0, 0], [1, 0.42, 1]), pa(boll(R * 0.5, LJUS, 12), 0.22, 0.24, 0.1, [0, 0, 0.2], [1, 0.5, 1]), ...runt(10, R, 0.2)]));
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
      tass.scale.setScalar(2.4);
      tass.rotation.x = P / 2;
      g.add(tass);
      this.uppdatera.push((t) => {
        tass.visible = i <= this.v.skal && i > 0;
        tass.position.y = 2.7 + Math.sin(t * 2) * 0.08; // ovanför en hund som står i skålen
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
        this.studs.push({ g, x: h.x, z: h.z, f: 0, groda: false });
      } else {
        const g = this.lagg(sak(ihop([pa(boll(0.7, '#5cb548', 16), 0, 0.5, 0, [0, 0, 0], [1.15, 0.8, 1]), ...[-1, 1].flatMap((s) => [pa(boll(0.24, '#5cb548', 10), s * 0.35, 1.05, 0.25), pa(boll(0.13, '#17151a', 8), s * 0.35, 1.1, 0.42), pa(boll(0.3, '#4da63a', 8), s * 0.75, 0.2, 0.1)])])), h.x, 0, h.z);
        this.studs.push({ g, x: h.x, z: h.z, f: 0, groda: true });
      }
    });
    this.uppdatera.push((t, dt) => this.studs.forEach((s) => {
      s.f = Math.max(0, s.f - dt * 1.6);
      if (!s.f && this.lockar(s.x, s.z, 5)) {
        // Svampen guppar mjukt. Grodan vänder sig mot hunden och blåser upp sig.
        const q = Math.sin(t * (s.groda ? 4 : 6)) * 0.06;
        s.g.scale.set(1 + q, 1 - q, 1 + q);
        if (s.groda) {
          const h = this.v.hundar.reduce((a, b) => (Math.hypot(a.x - s.x, a.z - s.z) < Math.hypot(b.x - s.x, b.z - s.z) ? a : b)), mal = Math.atan2(h.x - s.x, h.z - s.z) - s.g.rotation.y;
          s.g.rotation.y += Math.atan2(Math.sin(mal), Math.cos(mal)) * Math.min(1, dt * 5);
        }
        return;
      }
      // Ett skall och grodan gör en volt.
      if (s.groda) {
        s.g.position.y = Math.sin(Math.min(1, s.f * 1.3) * P) * 1.9;
        s.g.rotation.x = -Math.min(1, s.f * 1.3) * 2 * P;
      }
      s.g.scale.set(1 + Math.sin(s.f * P * 3) * 0.2 * s.f, 1 - Math.sin(s.f * P * 3) * 0.35 * s.f, 1 + Math.sin(s.f * P * 3) * 0.2 * s.f);
    }));
    const k = this.v.bana.sak;
    if (k) {
      // Mattes handske: orange med vita prickar.
      const g = this.lagg(sak(ihop([pa(boll(0.6, '#f08a24', 16), 0, 0.75, 0, [0, 0, 0], [0.9, 1.15, 0.45]), pa(boll(0.25, '#f08a24', 10), 0.6, 0.7, 0, [0, 0, -0.6], [0.8, 1.5, 0.8]), pa(lada(0.85, 0.35, 0.5, '#fffaf0'), 0, 0.05, 0), ...[[-0.2, 0.7], [0.15, 1], [0.1, 0.5], [-0.15, 1.2]].map(([x, y]) => pa(boll(0.09, '#fffaf0', 8), x, y, 0.27))])), k.x, 0.2, k.z);
      this.uppdatera.push((t) => {
        g.position.y = 0.3 + (this.v.sakHittad ? 1.6 : 0) + Math.sin(t * 2) * 0.12;
        g.rotation.y = Math.sin(t) * 0.5;
        g.scale.setScalar(1.7);
      });
    }
  }
  private studs: { g: THREE.Object3D; x: number; z: number; f: number; groda: boolean }[] = [];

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
    // Fyra tunna lager i varandra blir en mjuk stråle med ljus kärna. Lagret står i uv.x och höjden i uv.y.
    const lager = [0.3, 0.6, 0.9, 1.15].map((r, i) => {
      const c = new THREE.CylinderGeometry(r * 1.25, r, 16, 24, 1, true).translate(0, 8, 0), uv = c.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setX(k, i / 3);
      return c;
    });
    const golv = new THREE.RingGeometry(0.8, 1.15, 40).rotateX(-P / 2), uv = golv.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, 2, 0);
    const m = new THREE.Mesh(ihop([...lager, golv]), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t },
      vertexShader: `uniform float t;varying vec2 vU;varying vec3 vP;varying float vM;
void main(){vU=uv;vec3 p=position;float upp=1.-pow(1.-min(t/.45,1.),3.),smal=1.-smoothstep(1.7,2.6,t);
if(uv.x>1.5)p.xz*=1.+min(t,1.4)*3.2;else{p.y*=upp;p.xz*=smal*(1.+.35*exp(-t*5.));}
vP=p;vec4 mv=modelViewMatrix*vec4(p,1.);vM=abs(dot(normalize(normalMatrix*normal),normalize(mv.xyz)));gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `${BRUS}uniform float t;varying vec2 vU;varying vec3 vP;varying float vM;
void main(){float a;vec3 f=mix(vec3(1.,1.,.94),${glsl('#ffd84f')},min(vU.x,1.));
if(vU.x>1.5){float r=length(vP.xz)/(1.+min(t,1.4)*3.2);a=.8*smoothstep(.8,1.1,r)*(1.-smoothstep(.4,1.2,t));}
else{float drag=n3(vec3(vP.x*2.5,vP.y*.35-t*4.,vP.z*2.5));a=mix(.95,.5,vU.x)*smoothstep(.05,.85,vM)*(1.-smoothstep(.45,1.,vU.y))*(.7+.5*drag)*(1.-smoothstep(1.9,2.6,t));}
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
    if (r) return [r.x, 0.5, r.z];
    const q = id && this.v.blommor.find((b) => b.b.id === id);
    return q ? [q.b.x + q.dx, q.b.y + 0.9, q.b.z] : null;
  }
  gunga(x: number, z: number) {
    const s = this.studs.find((q) => Math.hypot(q.x - x, q.z - z) < 2.5);
    if (s) s.f = 1;
  }

  /** Tassavtryck från varje hund mot det den kan göra. */
  visaSpar(linjer: ({ fran: [number, number, number]; till: [number, number]; farg: string } | null)[], t: number) {
    const d = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      const l = linjer[i < 12 ? 0 : 1];
      d.scale.setScalar(0);
      if (l) {
        const dx = l.till[0] - l.fran[0], dz = l.till[1] - l.fran[2], langd = Math.hypot(dx, dz), f = ((i % 12) + (t * 0.8) % 1) * 1.1;
        if (f < langd) {
          d.position.set(l.fran[0] + (dx / langd) * f, l.fran[1] + 0.09, l.fran[2] + (dz / langd) * f);
          d.rotation.y = Math.atan2(dx, dz) + P;
          d.scale.setScalar(1.3);
        }
        this.spar.setColorAt(i, new THREE.Color(l.farg));
      }
      d.updateMatrix();
      this.spar.setMatrixAt(i, d.matrix);
    }
    this.spar.instanceMatrix.needsUpdate = true;
    this.spar.instanceColor!.needsUpdate = true;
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
