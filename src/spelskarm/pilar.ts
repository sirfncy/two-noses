import * as THREE from 'three';
import { farga, ihop, malat } from './former';
import { Ring, tassmarke, VEMFARG } from './ringar';
import { Handlingsknapp } from './symbol';

type P2 = [number, number];
type Vem = keyof typeof VEMFARG;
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

/** En platt pil i hundens färg. Ligger ner och pekar bort från kameran. */
export function pilform(vem: Vem, s = 1) {
  const platt = (e: number, y: number, f: string) => farga(new THREE.ShapeGeometry(rundad(vidga(PIL, e), 0.13), 8).rotateX(-Math.PI / 2).translate(0, y, 0), f);
  return ihop([platt(0.085, 0, '#fffaf0'), platt(0, 0.012, VEMFARG[vem])]).scale(s, 1, s);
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
/** Här hoppar man upp: en tunn ring med en tass i hundens färg att ställa sig på, och actionknappen ovanför. Likadan vid alla maskiner. */
export class Uppstig {
  private ring;
  private tass;
  private knapp;
  private syns = 0;
  private hojd = 2.1;
  constructor(rot: THREE.Object3D, vem: Vem) {
    this.ring = new Ring(0.92, vem, 'klick');
    this.tass = new THREE.Mesh(tassmarke(vem, 1.25), malat);
    this.tass.receiveShadow = true;
    this.knapp = new Handlingsknapp(vem);
    // Ingenting syns förrän någon ska hoppa upp.
    this.ring.g.visible = this.tass.visible = false;
    rot.add(this.ring.g, this.tass, this.knapp.g);
  }
  /** plats är null när hunden redan sitter där uppe eller inget ska göras. */
  rita(t: number, dt: number, plats: readonly [number, number] | null, framme: boolean) {
    this.hojd += ((framme ? 2.75 : 2.1) - this.hojd) * Math.min(1, dt * 9);
    if (plats) {
      const [x, z] = plats;
      this.ring.g.position.set(x, 0.06, z);
      this.tass.position.set(x, 0.05, z);
      this.knapp.g.position.set(x, this.hojd, z);
    }
    this.ring.rita(t, dt, { visa: !!plats, nara: framme });
    this.syns += ((plats ? 1 : 0) - this.syns) * Math.min(1, dt * 9);
    this.tass.visible = this.syns > 0.03;
    this.tass.scale.setScalar(this.syns * (framme ? 1 + Math.sin(t * 6) * 0.07 : 1));
    this.knapp.rita(t, dt, !!plats, framme);
  }
}
