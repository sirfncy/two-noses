import * as THREE from 'three';
import { boll, cyl, farga, ihop, kantad, konturform, lada, pa, prick, ror, sak, slump, svarv } from './former';

const ROD = '#e4513f', VIT = '#fff6e2', TRA = '#d9a566', MORK = '#a8713f';
/** Så långt bak aktern är. Längre bak än så sticker den som puttar in huvudet i den. */
const AKTER = 1.2;

/**
 * Leksaksbåten som ska puttas i vattnet. Däcket ligger på y = 1 och kölen på y = -0.55, och fören pekar åt -z.
 * Runt skrovet går ett band i färgen för den hund som orkar putta.
 */
export function byggBat(farg: string) {
  // Skrovets kant sedd uppifrån, från aktern på babord sida runt fören och tillbaka.
  const kant = new THREE.CatmullRomCurve3(([[-1.16, AKTER], [-1.34, 0.45], [-1.26, -0.5], [-0.78, -1.5], [0, -2.15], [0.78, -1.5], [1.26, -0.5], [1.34, 0.45], [1.16, AKTER]] as const).map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal').getPoints(48);
  /** Kanten stiger mot fören, och skrovet smalnar av mot kölen. */
  const lyft = (z: number) => Math.max(0, -z - 0.2) ** 2 * 0.075;
  const smal = (y: number) => 0.52 + 0.48 * Math.sqrt(Math.max(0, Math.min(1, (y + 0.55) / 1.5)));
  const niva = [-0.55, -0.35, 0, 0.36, 0.42, 0.84, 0.9, 1.12], lager = [ROD, ROD, ROD, VIT, farg, VIT, ROD], MITT = 0.63;
  const v = (q: THREE.Vector3, y: number): [number, number, number] => [q.x * smal(y), y + lyft(q.z) * ((y + 0.55) / 1.67), q.z * (0.4 + 0.6 * smal(y))];
  const plat = (p: number[], f: string) => { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return farga(g, f); };
  const skrov = lager.map((f, n) => plat(kant.flatMap((a, i) => {
    const b = kant[(i + 1) % kant.length], [y0, y1] = [niva[n], niva[n + 1]];
    return [a, b, b, a, a, b].flatMap((q, k) => v(q, [y0, y1, y0, y0, y1, y1][k]));
  }), f));
  skrov.push(plat(kant.slice(1, -1).flatMap((q, i) => [...v(kant[0], -0.55), ...v(q, -0.55), ...v(kant[i + 2], -0.55)]), ROD));
  // Ljusa prickar längs bandet, tätast i aktern där hunden puttar.
  const prickar = [
    ...[-0.84, -0.42, 0, 0.42, 0.84].map((x) => prick(new THREE.Vector3(x, MITT, AKTER * (0.4 + 0.6 * smal(MITT)) + 0.01), new THREE.Vector3(0, -0.1, 1).normalize(), 0.085, VIT)),
    ...kant.flatMap((q, i) => {
      if (i % 5 !== 3 || i > 45) return [];
      const [fore, efter, har] = [kant[i - 1], kant[i + 1], q].map((k) => new THREE.Vector3(...v(k, MITT))), n = efter.sub(fore).cross(new THREE.Vector3(0, 1, 0)).normalize();
      return [prick(har.addScaledVector(n, n.dot(har) > 0 ? 0.01 : -0.01), n, 0.085, VIT)];
    }),
  ];
  const dack = new THREE.Shape(kant.map((q) => new THREE.Vector2(q.x * 0.95, -q.z * 0.95)));
  return sak(ihop([
    kantad(ihop(skrov)), ...prickar.map((g) => kantad(g, 0)),
    // Plankorna på däcket är samma form i flera ränder.
    farga(new THREE.ShapeGeometry(dack, 12).rotateX(-Math.PI / 2).translate(0, 0.97, 0), TRA), ...[-0.75, -0.25, 0.25, 0.75].map((x) => pa(lada(0.05, 0.03, x * x > 0.3 ? 1.7 : 2.5, MORK, 0.01), x, 0.985, -0.1)),
    ror(kant.map((q): [number, number, number] => [q.x, 1.12 + lyft(q.z), q.z]).filter((_, i) => i % 3 === 0), 0.1, VIT, 70), pa(lada(2.38, 0.2, 0.18, VIT, 0.06), 0, 1.12, AKTER),
    // En vimpel i aktern, åt sidan så att den inte skymmer blomman.
    pa(cyl(0.045, 0.055, 1.6, MORK, 8), -1.21, 1.85, AKTER - 0.07), pa(farga(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0, 0.54], [-0.95, 0.27]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.05, bevelEnabled: false }), '#ffd257'), -1.23, 2.08, AKTER - 0.09),
  ].map((g) => kantad(g))), 0.06);
}
/** Slipens ovansida, och hur djupt kölen ligger när båten flyter. */
const SLIP = 0.21, FLYTER = -1.3;
/**
 * Hur båten ligger medan den glider ner i vattnet. Den vilar plant på slipen tills mitten har kommit förbi kanten.
 * Då dyker bogen, aktern följer efter, och sedan gungar den tills den ligger still.
 */
export class Sjosattning {
  /** Kölens höjd mitt under båten, hur mycket bogen pekar neråt och hur långt den har drivit ut. */
  kol: number;
  lut = 0;
  ut = 0;
  private fart = [0, 0, 0];
  private flot: boolean;
  private bogen: boolean;
  private aktern: boolean;

  constructor(private klar: boolean) {
    this.kol = klar ? FLYTER : SLIP;
    this.flot = this.bogen = this.aktern = klar;
  }
  /** `forbi` är hur långt mitten har kommit förbi kanten. Ger vad som slår i vattnet just nu. */
  steg(forbi: number, klar: boolean, dt: number): '' | 'bogen' | 'aktern' {
    let ut: '' | 'bogen' | 'aktern' = '';
    if (klar && !this.klar) (this.klar = true), (this.fart[2] = 3.4);
    const f = this.fart, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, fjader = (i: number, fel: number, w: number, z: number) => (f[i] -= (w * w * fel + 2 * z * w * f[i]) * h) * h;
    for (let k = 0; k < n; k++) {
      if (!this.flot && forbi > 0) {
        // Bogen når vattnet medan kölen vilar på kanten. Mitten sjunker precis så mycket som lutningen kräver.
        this.lut += fjader(1, this.lut - Math.atan(1.36 / (forbi + 1.25)), 13, 0.85);
        const fore = this.kol;
        this.kol = SLIP - forbi * Math.tan(this.lut);
        f[0] = Math.max(-3, Math.min(0, (this.kol - fore) / h));
        if (forbi > 1.15) this.flot = true;
      } else if (this.flot) {
        this.kol += fjader(0, this.kol - FLYTER, 7.5, 0.3);
        this.lut += fjader(1, this.lut, 7, 0.24);
        this.ut += fjader(2, this.ut, 3.6, 0.6);
      }
      if (!this.bogen && this.kol - 1.53 * Math.sin(this.lut) < -0.95) (this.bogen = true), (ut = 'bogen');
      else if (this.flot && !this.aktern && this.kol < -1.05) (this.aktern = true), (ut = 'aktern');
    }
    return ut;
  }
  /** Var båtens mitt hamnar i höjd och framåt, när den lutar runt kölen. */
  get hojd() { return this.kol + 0.55 * Math.cos(this.lut); }
  get fram() { return -0.55 * Math.sin(this.lut) - this.ut; }
}

/** Slipen: två bräder ner till vattnet med rullar emellan, från z = 0 och `langd` meter mot -z. Vid kanten viker de av brant ner i vattnet. */
export function byggSlip(langd: number) {
  return sak(ihop([
    ...[-0.85, 0.85].map((x) => pa(lada(0.36, 0.14, 1.3, '#b07a48', 0.04), x, -0.5, -langd - 0.3, [-1.12, 0, 0])), pa(cyl(0.15, 0.15, 2.5, '#96623a', 12), 0, 0.04, -langd, [0, 0, Math.PI / 2]),
    ...[-0.85, 0.85].map((x) => pa(lada(0.36, 0.14, langd, '#c08a52', 0.04), x, 0.05, -langd / 2)), ...Array.from({ length: Math.ceil(langd / 1.35) }, (_, i) => pa(cyl(0.13, 0.13, 2.5, i % 2 ? '#a8713f' : '#96623a', 12), 0, 0.09, -0.4 - i * 1.35, [0, 0, Math.PI / 2]))]), 0.035);
}
/** Näckrosorna i vattnet där båten åker. De knuffas undan mjukt när den kommer och flyter sakta tillbaka. */
export class Nackrosor {
  readonly g: THREE.Group;
  private blad: { x: number; z: number; r: number; fran: number; till: number; dx: number; dz: number; sx: number; sz: number }[] = [];
  private bas: Float32Array;
  private lage: THREE.BufferAttribute;

  constructor(fran: number, till: number) {
    const alla: THREE.BufferGeometry[] = [];
    let antal = 0;
    for (let n = 0, z = fran - 1.5; z > till + 1.5; n++, z -= 1.7) {
      const s = n % 2 ? 1 : -1, x = s * (2.9 + slump(n, 3) * 3.4), r = 0.7 + slump(n, 4) * 0.5, a = slump(n, 5) * 6, g: THREE.BufferGeometry[] = [];
      // Bladet är en låg skål med ett jack.
      g.push(pa(farga(new THREE.CylinderGeometry(r, r * 0.94, 0.09, 22, 1, false, 0.25, Math.PI * 2 - 0.5), n % 3 ? '#5cb548' : '#79c95a'), x, -1.08, z, [0, a, 0]));
      if (n % 2) g.push(pa(farga(new THREE.CylinderGeometry(r * 0.6, r * 0.56, 0.08, 18, 1, false, 0.25, Math.PI * 2 - 0.5), '#4da63a'), x + s * r * 1.35, -1.09, z + 0.5, [0, a + 2, 0]));
      if (n % 3 === 1) for (const [antal, l, lut] of [[8, 0.42, 1.05], [6, 0.34, 0.6]] as const) for (let i = 0; i < antal; i++) g.push(pa(boll(l * 0.5, i % 2 ? '#ffc2d8' : '#ff9fc2', 9), x + Math.cos((i / antal) * 6.283) * l * 0.55 * Math.sin(lut), -0.9 + l * 0.35 * Math.cos(lut), z + Math.sin((i / antal) * 6.283) * l * 0.55 * Math.sin(lut), [0, -(i / antal) * 6.283, Math.PI / 2 - lut], [1.15, 0.28, 0.6]));
      if (n % 3 === 1) g.push(pa(boll(0.13, '#ffd257', 9), x, -0.78, z, [0, 0, 0], [1, 0.7, 1]));
      const form = konturform(ihop(g)), hela = form.attributes.position.count;
      this.blad.push({ x: n % 2 ? x + s * r * 0.5 : x, z, r: n % 2 ? r * 1.5 : r, fran: antal, till: (antal += hela), dx: 0, dz: 0, sx: 0, sz: 0 });
      alla.push(form);
    }
    const form = ihop(alla);
    alla.length = 0;
    this.lage = form.attributes.position as THREE.BufferAttribute;
    this.lage.setUsage(THREE.DynamicDrawUsage);
    this.bas = Float32Array.from(this.lage.array);
    this.g = sak(form, 0.03);
  }
  /** Båten är vid x, z och har radien r. */
  rita(x: number, z: number, r: number, dt: number) {
    let andrat = false;
    for (const b of this.blad) {
      const ux = b.x + b.dx - x, uz = b.z + b.dz - z, d = Math.hypot(ux, uz) || 1, in_ = r + b.r + 0.15 - d;
      // Knuffen ger fart åt sidan, vattnet bromsar och bladet dras hem igen.
      if (in_ > 0) (b.sx += (ux / d) * in_ * 22 * dt), (b.sz += (uz / d) * in_ * 9 * dt);
      b.sx += (-b.dx * 0.9 - b.sx * 2.2) * dt;
      b.sz += (-b.dz * 0.9 - b.sz * 2.2) * dt;
      if (Math.abs(b.sx) + Math.abs(b.sz) + Math.abs(b.dx) + Math.abs(b.dz) < 0.004) continue;
      b.dx += b.sx * dt;
      b.dz += b.sz * dt;
      andrat = true;
      for (let i = b.fran; i < b.till; i++) this.lage.setX(i, this.bas[i * 3] + b.dx), this.lage.setZ(i, this.bas[i * 3 + 2] + b.dz);
    }
    if (andrat) this.lage.needsUpdate = true;
  }
}
/** En liten fisk som hoppar. Nosen pekar åt +z. */
export const byggFisk = (farg: string) => sak(ihop([
  pa(svarv([[0, -0.62], [0.09, -0.5], [0.2, -0.15], [0.23, 0.15], [0.17, 0.42], [0, 0.58]], (_x, _y, z) => (z > 0.1 ? '#fff1d8' : farg), 16), 0, 0, 0, [Math.PI / 2, 0, 0], [0.75, 1, 1]),
  pa(farga(new THREE.ConeGeometry(0.26, 0.4, 4), farg), 0, 0, -0.72, [Math.PI / 2, 0, 0], [0.25, 1, 1]), pa(farga(new THREE.ConeGeometry(0.13, 0.3, 4), farg), 0, 0.25, -0.05, [-0.5, 0, 0], [0.3, 1, 1.4]),
  ...[-1, 1].map((s) => pa(boll(0.05, '#2b1c29', 8), s * 0.13, 0.06, 0.38)),
]), 0.035);
