import * as THREE from 'three';
import { cyl, farga, ihop, pa, ror } from './former';
import { droppform } from './djur';
import { Ring, VEMFARG, type Vem } from './ringar';

type P2 = [number, number];
/** Flyttar varje kant i en månghörning e meter utåt. */
function vidga(p: P2[], e: number): P2[] {
  const n = p.length, kant = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as P2 }; });
  return p.map((_, i) => {
    const f = kant[(i + n - 1) % n], g = kant[i], pf: P2 = [f.a[0] + f.d[1] * e, f.a[1] - f.d[0] * e], pg: P2 = [g.a[0] + g.d[1] * e, g.a[1] - g.d[0] * e], det = f.d[0] * g.d[1] - f.d[1] * g.d[0];
    const t = ((pg[0] - pf[0]) * g.d[1] - (pg[1] - pf[1]) * g.d[0]) / det;
    return [pf[0] + f.d[0] * t, pf[1] + f.d[1] * t];
  });
}
/** Runda hörn med radien r. */
function rundad(p: P2[], r: number) {
  const s = new THREE.Shape(), n = p.length;
  p.forEach((h, i) => {
    const mot = (q: P2): P2 => { const l = Math.hypot(q[0] - h[0], q[1] - h[1]), k = Math.min(r, l * 0.45) / l; return [h[0] + (q[0] - h[0]) * k, h[1] + (q[1] - h[1]) * k]; };
    const a = mot(p[(i + n - 1) % n]), b = mot(p[(i + 1) % n]);
    if (i) s.lineTo(...a);
    else s.moveTo(...a);
    s.quadraticCurveTo(h[0], h[1], b[0], b[1]);
  });
  return s;
}
const PIL: P2[] = [[-0.2, -0.62], [0.2, -0.62], [0.2, 0.02], [0.56, 0.02], [0, 0.66], [-0.56, 0.02], [-0.2, 0.02]];

/** En platt pil i hundens färg, med dess form i skaftet. Ligger ner och pekar bort från kameran. */
export function pilform(vem: Vem, s = 1) {
  const ljus = '#fffaf0', platt = (e: number, y: number, f: string) => farga(new THREE.ShapeGeometry(rundad(vidga(PIL, e), 0.13), 8).rotateX(-Math.PI / 2).translate(0, y, 0), f), del = [platt(0.085, 0, ljus), platt(0, 0.012, VEMFARG[vem])];
  if (vem === 'skall') for (const z of [0.12, 0.34]) del.push(ror(Array.from({ length: 13 }, (_, i): [number, number, number] => [-0.13 + i * 0.0217, 0.024, z + Math.sin((i / 12) * Math.PI * 4) * 0.035]), 0.02, ljus, 20));
  if (vem === 'klibb') del.push(pa(droppform(0.105, ljus), 0, 0.02, 0.26, [-Math.PI / 2, 0, 0], [1, 1, 0.2]));
  return ihop(del).scale(s, 1, s);
}

/** Pilen som visar hur redskapet ska flyttas, med en tunn ring runt: ett tryck. Den står upp mot kameran och gungar åt det håll den pekar. */
export class Redskapspil {
  readonly g = new THREE.Group();
  private ring;
  private pil;
  private syns = 0;
  constructor(vem: Vem) {
    const inre = new THREE.Group(), botten = new THREE.Mesh(cyl(0.86, 0.86, 0.02, '#4a2f22', 40), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false }));
    this.ring = new Ring(0.95, vem, 'klick');
    this.pil = new THREE.Mesh(pilform(vem, 1.05), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    this.pil.position.y = 0.04;
    this.ring.g.position.y = 0.03;
    inre.add(botten, this.ring.g, this.pil);
    inre.rotation.x = Math.PI / 2 - 0.62; // vänd mot kameran
    this.g.add(inre);
    this.g.visible = false;
    // Alltid framför maskinen, så att den aldrig göms.
    inre.traverse((o) => { if (o instanceof THREE.Mesh) (o.material as THREE.Material).depthTest = false, (o.renderOrder = o === this.pil ? 7 : o === botten ? 5 : 6); });
  }
  rita(t: number, dt: number, visa: boolean, ner: boolean) {
    this.syns += ((visa ? 1 : 0) - this.syns) * Math.min(1, dt * 10);
    this.g.visible = this.syns > 0.03;
    if (!this.g.visible) return;
    this.g.scale.setScalar(this.syns);
    this.pil.rotation.y = ner ? Math.PI : 0;
    this.pil.position.z = (ner ? 1 : -1) * (0.05 + 0.1 * Math.sin(t * 5));
    this.ring.rita(t, dt, { visa: true, nara: true });
  }
}
/** En studsande pil i hundens färg, alltid framför allt annat. Nedåt betyder hit ska du, och åt de andra hållen spring ditåt. */
export class Visare {
  readonly g = new THREE.Group();
  private pil;
  private syns = 0;
  constructor(vem: Vem) {
    this.pil = new THREE.Mesh(pilform(vem, 1.15), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthTest: false }));
    this.pil.renderOrder = 7;
    this.pil.rotation.x = Math.PI / 2 - 0.62;
    this.g.add(this.pil);
    this.g.visible = false;
  }
  /** hall är åt vilket håll den pekar i bilden: 0 är uppåt, pi nedåt och en halv pi åt vänster. */
  rita(t: number, dt: number, visa: boolean, hall = Math.PI) {
    this.syns += ((visa ? 1 : 0) - this.syns) * Math.min(1, dt * 8);
    this.g.visible = this.syns > 0.03;
    if (!this.g.visible) return;
    if (visa) this.pil.rotation.y = hall;
    const k = Math.abs(Math.sin(t * 3.2)) * (hall === Math.PI ? -0.45 : 0.45);
    this.pil.position.set(-Math.sin(hall) * k, Math.cos(hall) * k, 0);
    this.g.scale.setScalar(this.syns);
  }
}
