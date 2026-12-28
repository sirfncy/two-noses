import * as THREE from 'three';
import { farga, ihop, ogat, type Farg } from './former';
import { pulsen, VEMFARG } from './ringar';
import { synsNu } from './undan';

type P2 = [number, number];
type Vem = keyof typeof VEMFARG;
/** Samma linje och ljusa ton som i bilderna på telefonen, se `handlingBild` i `bilder.ts`. */
const LINJE = '#3a220d', LJUS = '#fffaf0', TJOCK = 4.4;
/** Knappen är ljusare upptill, precis som på telefonen. */
const TOPP: Record<Vem, string> = { skall: '#83c4fb', klibb: '#ffe07a' };
/** Så långt ner knappen trycks, som andel av radien. */
const NER = 0.17;

/** En kurva av tredje graden i lika långa steg, som i en SVG-bana. */
const kurva = (a: P2, b: P2, c: P2, d: P2, n = 9): P2[] => Array.from({ length: n }, (_, i) => { const t = i / n, u = 1 - t, f = (k: 0 | 1) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]; return [f(0), f(1)]; });
/** Trampdynan i `handlingBild`. */
const DYNA: P2[] = [...kurva([27, 72], [27, 59], [38, 50], [50, 50]), ...kurva([50, 50], [62, 50], [73, 59], [73, 72]), ...kurva([73, 72], [73, 83], [64, 86], [50, 86]), ...kurva([50, 86], [36, 86], [27, 83], [27, 72])];
const oval = (x: number, y: number, rx: number, ry: number, grader: number): P2[] => Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * 2 * Math.PI, v = (grader * Math.PI) / 180, p = Math.cos(a) * rx, q = Math.sin(a) * ry; return [x + p * Math.cos(v) - q * Math.sin(v), y + p * Math.sin(v) + q * Math.cos(v)]; });
/** Flyttar kanten e steg utåt. */
const vidga = (p: P2[], e: number): P2[] => p.map((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [q[0] + (dy / l) * e, q[1] - (dx / l) * e]; });
/** Ett streck med runda ändar. */
const streck = ([x0, y0]: P2, [x1, y1]: P2, r: number): P2[] => { const v = Math.atan2(y1 - y0, x1 - x0); return [[x1, y1, -1], [x0, y0, 1]].flatMap(([x, y, s]) => Array.from({ length: 7 }, (_, i): P2 => { const a = v + (s * Math.PI) / 2 + (i / 6) * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; })); };
/** Från bildens hundra gånger hundra rutor till en platt yta som står upp, med radien 1. */
const yta = (p: P2[], f: Farg, s = 0.0142) => farga(new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2((x - 50) * s, (50 - y) * s)))), f);
const skiva = (r: number, y: number, f: Farg) => farga(new THREE.CircleGeometry(r, 44).translate(0, y, 0), f);

/** Tassen med tre streck: samma bild som på telefonens actionknapp. Delarna ligger i den ordning de målas. */
function tecknet(): THREE.BufferGeometry[] {
  const tar = ([[23, 47, -20], [40, 32, -6], [60, 32, 6], [77, 47, 20]] as const).map(([x, y, v]) => oval(x, y, 8, 10.5, v)), ner = (p: P2[]): P2[] => p.map(([x, y]) => [x, y + 2]);
  const former = [DYNA, ...tar].map(ner);
  return [...former.map((p) => yta(vidga(p, TJOCK), LINJE)), ...former.map((p) => yta(p, LJUS)), ...([[[50, 15], [50, 7]], [[27, 21], [22.5, 14]], [[73, 21], [77.5, 14]]] as [P2, P2][]).map(([a, b]) => yta(streck(a, b, TJOCK * 0.62), LINJE))];
}

/** Telefonens actionknapp i hundens färg: tryck. Den trycks ner i samma takt som ringarna, och är alltid framför allt annat. */
export class Handlingsknapp {
  readonly g = new THREE.Group();
  private knapp;
  private syns = 0;
  private nara = 0;
  private har = new THREE.Vector3();
  readonly undan = new THREE.Vector2();
  readonly rakt = false;

  /** `langst` är hur långt från kameran knappen syns, i meter. */
  constructor(vem: Vem, readonly r = 0.86, private langst = 40) {
    const c = new THREE.Color(VEMFARG[vem]), ljus = new THREE.Color(TOPP[vem]), mork = c.clone().multiplyScalar(0.56), ut = new THREE.Color(), inre = new THREE.Group();
    const material = () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthTest: false, transparent: true });
    // Kanten under syns när knappen är uppe.
    const kant = new THREE.Mesh(ihop([skiva(1, -NER, LINJE), skiva(1, 0, LINJE), skiva(0.9, -NER, () => mork)]), material());
    this.knapp = new THREE.Mesh(ihop([skiva(1, 0, LINJE), skiva(0.9, 0, (_x, y) => ut.lerpColors(c, ljus, THREE.MathUtils.smoothstep(y, -0.2, 0.9))), ...tecknet()]), material());
    kant.renderOrder = 7;
    this.knapp.renderOrder = 8;
    inre.add(kant, this.knapp);
    inre.rotation.x = -0.62; // vänd mot kameran
    inre.scale.setScalar(r);
    this.g.add(inre);
    this.g.visible = false;
  }
  /** nara: hunden är på plats och ska trycka nu. Annars gungar knappen, så att man ser vart man ska. */
  rita(t: number, dt: number, visa: boolean, nara = true) {
    // Den målas framför allt, även dimman. Därför växer den fram först när hundarna är på väg dit.
    const e = this.g.matrixWorld.elements;
    visa &&= Math.hypot(e[12] - ogat.x, e[13] - ogat.y, e[14] - ogat.z) < this.langst;
    // Ska den till ett annat ställe bleknar den där den är och kommer fram där i stället. Den hoppar aldrig dit.
    const [inre] = this.g.children, bort = this.syns > 0.03 && this.g.position.distanceTo(this.har) > 1;
    if (!bort) this.har.copy(this.g.position);
    this.syns += ((visa && !bort ? 1 : 0) - this.syns) * Math.min(1, dt * (bort ? 18 : 10));
    this.g.visible = this.syns > 0.03;
    if (!this.g.visible) return;
    this.nara += ((nara ? 1 : 0) - this.nara) * Math.min(1, dt * 8);
    this.knapp.position.y = -NER * 0.92 * pulsen(t) * (0.35 + 0.65 * this.nara);
    this.g.scale.setScalar(this.syns);
    inre.position.copy(this.har).sub(this.g.position).divideScalar(this.syns);
    inre.position.y += Math.abs(Math.sin(t * 3.2)) * 0.34 * (1 - this.nara);
    synsNu(this);
  }
}
