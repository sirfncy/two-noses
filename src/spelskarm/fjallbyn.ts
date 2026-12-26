import * as THREE from 'three';
import { FJALL, HOJD } from '../varldar/norrskensfjallet';
import { backtopp } from './backmark';
import type { Kallpensel } from './fjall';
import { SNO } from './fjallfarg';
import type { Snorok } from './fjallhund';
import { driva, gran, istapp, klump } from './fjallvaxt';
import { farga, lada, pa, slump } from './former';
import type { Varldsvy } from './varldsvy';

/**
 * Den lilla byn på åsarna längs ankarliften: timmerstugor med ljus i fönstren och rök ur skorstenen, och granar i dungar. Bara för ögat.
 * Allt står utanför det som går att nå, för längs liften kommer hundarna aldrig ner på marken, och så långt ut åt sidorna att det aldrig kommer mellan kameran och hundarna.
 */
type G = THREE.BufferGeometry;
const P = Math.PI, TIMMER = '#a56a45', MORK = '#6a4232', ROD = '#c4513f', GRADDE = '#f3e5cd', SKORSTEN = '#7f86ad';
const klam = (x: number) => Math.max(0, Math.min(1, x)), bland = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), klam(t));
const kall = (g: G): G => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv');

/** Var stugorna står, hur de är vridna och hur stora de är. Fönstren vetter mot spåret. */
const { bas, topp } = FJALL.lift;
export const STUGOR: { x: number; z: number; vrid: number; s: number }[] = [
  { x: -9.4, z: bas - 8, vrid: 0.5, s: 1 }, { x: 12.4, z: bas - 9.5, vrid: -0.5, s: 1.1 }, { x: -8.2, z: bas - 33, vrid: 0.5, s: 0.92 }, { x: 8.3, z: bas - 52, vrid: -0.5, s: 0.95 }, { x: -8.2, z: bas - 72, vrid: 0.45, s: 1 },
  { x: -8.6, z: bas - 80, vrid: 0.65, s: 0.76 }, { x: 8.2, z: bas - 97, vrid: -0.5, s: 0.92 }, { x: -8.1, z: bas - 115, vrid: 0.5, s: 0.95 }, { x: 8.4, z: bas - 134, vrid: -0.5, s: 1 }, { x: -8.4, z: bas - 146, vrid: 0.5, s: 0.9 },
];
/** Fönstren på en stuga, från dess mitt: två på gaveln och ett på varje långsida. */
const RUTOR: [x: number, y: number, z: number, vrid: number][] = [[-0.62, 1.12, 1.33, 0], [0.62, 1.12, 1.33, 0], [1.53, 1.1, -0.1, P / 2], [-1.53, 1.1, -0.1, -P / 2]];

/** En timmerstuga med gaveln framåt: liggande stockar med knutar, rött kring fönstren och ett tjockt täcke snö på taket. */
function stuga(nr: number, ner: number): G[] {
  const s: G[] = [], b = 1.42, d = 1.22, n = 6;
  const stock = (l: number, x: number, y: number, z: number, vrid: number, k: number) => s.push(pa(farga(new THREE.CylinderGeometry(0.165, 0.165, l, 8, 1).rotateZ(P / 2), (_x, py) => bland(MORK, TIMMER, 0.62 + py * 2.4 + (slump(nr * 9 + k, 3) - 0.5) * 0.3)), x, y, z, [0, vrid, 0]));
  for (let k = 0; k < n; k++) for (const q of [-1, 1]) stock(b * 2 + 0.55, 0, 0.12 + k * 0.3, q * d, 0, k * 4 + q), stock(d * 2 + 0.55, q * b, 0.27 + k * 0.3, 0, P / 2, k * 4 + q + 2);
  // Grunden går långt ner, för åsen lutar.
  s.push(pa(lada(b * 2 + 0.1, 1.6, d * 2 + 0.1, '#7f8ab4'), 0, -0.76, 0));
  for (const q of [-1, 1]) s.push(pa(farga(new THREE.CylinderGeometry(0, b + 0.1, 1.05, 3).rotateY(P / 2).scale(1, 1, 0.05), () => bland(MORK, TIMMER, 0.75)), 0, 2.2, q * d));
  for (const q of [-1, 1]) s.push(pa(lada(2.08, 0.12, d * 2 + 0.95, MORK), q * 0.84, 2.36, 0, [0, 0, -q * 0.63]), pa(farga(new THREE.SphereGeometry(1, 16, 9).scale(1.1, 0.27, d + 0.62), (_x, y) => bland(SNO.skugga, '#ffffff', 0.55 + y * 2.4)), q * 0.8, 2.54, 0, [0, 0, -q * 0.63]));
  s.push(pa(farga(new THREE.SphereGeometry(0.5, 14, 8).scale(0.8, 0.52, (d + 0.56) * 2), '#ffffff'), 0, 3, 0));
  for (const q of [-1, 1]) for (let k = 0; k < 3; k++) s.push(pa(istapp(0.2 + slump(nr + k, 5 + q) * 0.22, 0.045, k), q * (0.85 + k * 0.3), 2.13 - k * 0.2, d + 0.42));
  for (const [x, y, z, v] of RUTOR) {
    const c = Math.cos(v), t = Math.sin(v), ut = (dx: number, dz: number): [number, number] => [x + dx * c + dz * t, z - dx * t + dz * c];
    const [rx, rz] = ut(0, 0.03), [kx, kz] = ut(0, 0.075);
    s.push(pa(lada(0.72, 0.74, 0.07, ROD), rx, y, rz, [0, v, 0]), pa(lada(0.05, 0.54, 0.06, GRADDE), kx, y, kz, [0, v, 0]), pa(lada(0.52, 0.05, 0.06, GRADDE), kx, y, kz, [0, v, 0]));
    const [dx, dz] = ut(0, 0.12);
    s.push(pa(driva(0.44, 0.12, 0.13, nr), dx, y - 0.39, dz, [0, v, 0]));
  }
  s.push(pa(lada(0.5, 1.5, 0.5, SKORSTEN), -0.62, 2.95, -0.55), pa(lada(0.62, 0.13, 0.62, '#646c98'), -0.62, 3.68, -0.55), pa(driva(0.34, 0.16, 0.34, nr + 3), -0.62, 3.74, -0.55));
  s.push(pa(driva(1.9, 0.62, 0.95, nr + 21), 0.35, -0.08, d + 0.15), pa(driva(1.1, 0.7, 1.5, nr + 22), b + 0.2, -0.1, -0.1), pa(driva(1.1, 0.66, 1.5, nr + 23), -b - 0.2, -0.1, 0.1));
  // Snön har drivit upp mot grunden på den sida där åsen sluttar ner.
  s.push(pa(driva(1.7, 1.35, 2.1, nr + 31), ner * 1.25, -1.3, 0.35), pa(driva(1.8, 1.25, 1.1, nr + 32), ner * 0.7, -1.2, d + 0.35));
  return s.map(kall);
}

/** Så högt är marken där. Nere på planen är den platt så långt hundarna når. */
const mark = (x: number, z: number) => (z > bas + 2 && Math.abs(x) < 13 ? HOJD.D : backtopp(x, z));
/** Marken på den sida som vetter mot spåret, `r` meter in. Åsen är brant, så där måste foten ligga: annars svävar saken. */
const fot = (x: number, z: number, r: number) => Math.min(mark(x, z), mark(x - Math.sign(x) * r, z), mark(x - Math.sign(x) * r, z + r * 0.6));
/** Det varma ljuset från fönstren på snön framför varje stuga. */
export const BYLJUS = STUGOR.map(({ x, z, vrid, s }): [number, number, number, number] => { const lx = x + Math.sin(vrid) * 2.4 * s, lz = z + Math.cos(vrid) * 2.4 * s; return [lx, mark(lx, lz) + 0.6, lz, 5.2]; });

export class Fjallbyn {
  private rok: { x: number; y: number; z: number; om: number }[] = [];
  constructor(private vy: Varldsvy, kall_: Kallpensel, private puffar: Snorok, sken: (antal: number) => THREE.InstancedMesh) {
    const rutor = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.56, 0.58), new THREE.MeshBasicMaterial({ color: '#ffd382' }), STUGOR.length * RUTOR.length), glans = sken(STUGOR.length * 2), M = new THREE.Matrix4();
    STUGOR.forEach(({ x, z, vrid, s }, i) => {
      const ror = new THREE.Matrix4().makeRotationY(vrid), y = mark(x, z) * 0.72 + fot(x, z, 1.5 * s) * 0.28, hem = new THREE.Matrix4().makeTranslation(x, y, z).multiply(ror).multiply(M.clone().makeScale(s, s, s));
      kall_.lagg(z, ...stuga(i, -Math.sign(x)).map((g) => g.applyMatrix4(hem)));
      RUTOR.forEach(([rx, ry, rz, v], nr) => void rutor.setMatrixAt(i * RUTOR.length + nr, new THREE.Matrix4().makeRotationY(v).setPosition(rx + Math.sin(v) * 0.075, ry, rz + Math.cos(v) * 0.075).premultiply(hem)));
      const in_ = x < 0 ? 2 : 3;
      [0, in_].forEach((_, j) => { const [rx, ry, rz] = j ? RUTOR[in_] : [0, 1.1, 1.4, 0], q = new THREE.Vector3(rx, ry, rz).applyMatrix4(hem); glans.setMatrixAt(i * 2 + j, M.makeScale(j ? 3.2 : 4.4, j ? 3.2 : 4.4, 1).setPosition(q)); });
      const topp_ = new THREE.Vector3(-0.62, 3.95, -0.55).applyMatrix4(hem);
      this.rok.push({ x: topp_.x, y: topp_.y, z: topp_.z, om: i * 0.23 });
    });
    rutor.frustumCulled = false;
    vy.rot.add(rutor, glans);
    for (const g of [rutor, glans]) vy.bitar.push({ g, z: (bas + topp) / 2 + 8, d: bas - topp + 60 });
    // Granarna står i dungar kring stugorna och en och en däremellan. De som står längst ut är störst.
    const fri = (x: number, z: number) => STUGOR.every((q) => Math.hypot(q.x - x, q.z - z) > 3.4);
    for (let z = -612, n = 0; z > topp + 7; z -= 4.6, n++) for (const s of [-1, 1]) {
      const dal = z > bas + 10, dunge = Math.floor(1 + slump(n, 3 + s) * 3.2);
      if (slump(n, 9 + s) < 0.26) continue;
      for (let k = 0; k < dunge; k++) {
        const nr = n * 13 + k * 5 + s, x = s * ((dal ? 15.8 : 7.5) + slump(nr, 1) * 2.4 + k * 1.9), zz = z + (slump(nr, 2) - 0.5) * 4.4, h = 2.6 + slump(nr, 4) * 2.3 + k * 0.4;
        if (!fri(x, zz)) continue;
        kall_.lagg(zz, ...gran(h, Math.abs(nr) + 300, k ? 3 : 4, k > 0).map((g) => pa(g, x, fot(x, zz, 0.55) - 0.2, zz, [(slump(nr, 5) - 0.5) * 0.09, slump(nr, 6) * 6, (slump(nr, 7) - 0.5) * 0.1])));
      }
      if (slump(n, 14 + s) > 0.5) { const x = s * ((dal ? 15.2 : 6.6) + slump(n, 15) * 1.2), r = 0.45 + slump(n, 16) * 0.45; if (fri(x, z)) kall_.lagg(z, kall(pa(klump(r * 1.3, r * 1.25, r * 1.1, n), x, fot(x, z, r * 0.8) - r * 0.35, z, [0, n, -s * 0.3]))); }
    }
  }
  /** Röken ur skorstenarna. Bara där kameran är nära. */
  rita(dt: number) {
    const kz = this.vy.kamera?.position.z ?? 0;
    for (const q of this.rok) {
      if (q.z > kz - 4 || q.z < kz - 46 || (q.om -= dt) > 0) continue;
      q.om = 0.85;
      this.puffar.puff([q.x, q.y, q.z], [0.3, 0.85, 0.1], 0.2, 2.6, 0.42, 3.2);
    }
  }
}
