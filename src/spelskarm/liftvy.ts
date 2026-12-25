import * as THREE from 'three';
import { type Ankarliften, LIFTMATT, linan, stolparna } from '../regler/ankarliften';
import type { Fjallet } from '../regler/fjallet';
import type { Handelse } from '../regler/varld';
import type { Kallpensel } from './fjall';
import { SNO } from './fjallfarg';
import { Narflock } from './fjallflock';
import type { Snorok } from './fjallhund';
import { paSno } from './fjalltecken';
import { driva } from './fjallvaxt';
import { farga, ihop, lada, pa, piller, ring, ror } from './former';
import type { P3 } from './mjuk';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';
import { stock } from './vinschvy';

type G = THREE.BufferGeometry;
const V3 = THREE.Vector3, P = Math.PI, M = LIFTMATT;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mot = (a: number, b: number, f: number) => a + (b - a) * f;
const bland = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), klam(t));
const ROD = '#cf5642', GRADDE = '#f3e5cd', JARN = '#4f587a', LJUSJARN = '#8f9ac0', TRA = '#b97f52', MORK = '#6e4531';
const kall = (g: G): G => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv');
/** Så långt är det mellan byglarna på linan, och så långt framför hundarna deras egen sitter fast. */
const EMELLAN = 17, FORE = 2.5;

/** Bygeln: en stock att luta sig mot, och ett rör upp till trumman där snöret rullas in. Mitten av stocken är noll. */
function bygelform(): G {
  const l = M.bygel, band = (x: number) => (Math.abs(Math.abs(x) - l / 2) < 0.34 ? ROD : bland(MORK, TRA, 0.75 + Math.sin(x * 11) * 0.12));
  return ihop([
    pa(farga(new THREE.CylinderGeometry(0.095, 0.095, l, 12, 26).rotateZ(P / 2), (x) => band(x)), 0, 0, 0),
    ...[-1, 1].map((s) => pa(farga(new THREE.SphereGeometry(0.13, 12, 9), ROD), (s * l) / 2, 0, 0)),
    pa(piller(0.055, 1.1, LJUSJARN), 0, 0.55, 0), pa(ring(0.12, 0.05, JARN), 0, 0, 0, [0, P / 2, 0]), pa(farga(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 16), JARN), 0, 1.16, 0, [P / 2, 0, 0]), pa(farga(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 12), ROD), 0, 1.16, 0, [P / 2, 0, 0]),
  ].map(kall));
}
/** Ett liggande hjul som linan går runt. */
const vandhjul = (): G => ihop([
  pa(ring(M.hjul - 0.08, 0.1, ROD), 0, 0, 0, [P / 2, 0, 0]), pa(ring(M.hjul * 0.72, 0.045, GRADDE), 0, 0, 0, [P / 2, 0, 0]), pa(farga(new THREE.CylinderGeometry(0.17, 0.2, 0.34, 14), JARN), 0, 0, 0),
  ...Array.from({ length: 6 }, (_, k) => pa(lada(M.hjul * 2 - 0.3, 0.07, 0.1, k % 2 ? GRADDE : ROD), 0, 0, 0, [0, (k / 6) * P, 0])).slice(0, 3),
].map(kall));
/** En mast med snö på: foten, armen in över spåret och de små hjulen som linan ligger på. `sida` är vilken sida den står på. */
function mast(sida: number, h: number): G[] {
  const x = sida * M.stolpe, in_ = sida > 0 ? -0.35 : M.retur + 0.35, rand = (_x: number, y: number) => (y > 0.9 && y < 1.5 ? GRADDE : y > 0.35 && y < 2.05 ? ROD : bland(JARN, LJUSJARN, 0.35));
  return [
    pa(farga(new THREE.CylinderGeometry(0.15, 0.2, h + 0.35, 14, 14).translate(0, h / 2 + 0.02, 0), rand), x, 0, 0), stock([x, h + 0.1, 0], [in_, h + 0.1, 0], 0.1, LJUSJARN), stock([x, h - 0.95, 0], [mot(x, in_, 0.45), h + 0.06, 0], 0.06, JARN),
    ...[0, M.retur].flatMap((lx) => [-0.24, 0.24].map((z) => pa(farga(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 14), (px, _y, pz) => (Math.hypot(px, pz) > 0.1 ? JARN : GRADDE)), lx, h - 0.14, z, [0, 0, P / 2]))),
    ...[0, M.retur].map((lx) => pa(lada(0.06, 0.2, 0.62, JARN), lx + 0.09, h, 0)),
    pa(driva(0.72, 0.38, 0.66, 4), x, 0, 0), pa(driva(0.24, 0.16, 0.24, 7), x, h + 0.2, 0), ...[0.3, 0.7].map((f, i) => pa(driva(0.36, 0.13, 0.13, i + 9), mot(x, in_, f), h + 0.17, 0)),
  ].map(kall);
}
/** Maskinhuset i dalen: röda brädor, ett fönster som lyser, tak med snö och en skorsten. */
function hus(): G[] {
  const s: G[] = [];
  for (let k = 0; k < 9; k++) for (const [x, z, v] of [[-1.05 + k * 0.262, 1, 0], [-1.05 + k * 0.262, -1, 0], [-1.13, -0.96 + k * 0.24, 1], [1.13, -0.96 + k * 0.24, 1]] as const) s.push(pa(lada(v ? 0.08 : 0.25, 1.9, v ? 0.23 : 0.08, (_x, y) => bland('#a83f34', ROD, 0.4 + y * 0.35 + (k % 3) * 0.14)), x, 0.95, z));
  for (const x of [-1.13, 1.13]) for (const z of [-1, 1]) s.push(pa(lada(0.16, 1.98, 0.16, GRADDE), x, 0.97, z));
  // Taket är två fall med tjock snö på.
  for (const q of [-1, 1]) s.push(pa(lada(1.62, 0.1, 2.5, MORK), q * 0.66, 2.24, 0, [0, 0, -q * 0.55]), pa(farga(new THREE.SphereGeometry(1, 18, 10).scale(0.86, 0.2, 1.3), (_x, y) => bland(SNO.mellan, '#ffffff', 0.7 + y * 3)), q * 0.64, 2.36, 0, [0, 0, -q * 0.55]));
  for (const z of [-1, 1]) s.push(pa(farga(new THREE.CylinderGeometry(0, 1.2, 0.74, 3).rotateY(P / 2).scale(1, 1, 0.06), '#b5483c'), 0, 2.2, z));
  s.push(pa(farga(new THREE.SphereGeometry(0.5, 16, 8).scale(0.7, 0.5, 2.4), '#ffffff'), 0, 2.68, 0));
  // Fönstret och dörren vetter mot spåret.
  s.push(pa(lada(0.06, 0.72, 0.72, GRADDE), -1.18, 1.2, 0.3), pa(lada(0.06, 0.54, 0.54, '#ffe09a'), -1.2, 1.2, 0.3), pa(lada(0.07, 0.56, 0.06, GRADDE), -1.21, 1.2, 0.3), pa(lada(0.07, 0.06, 0.56, GRADDE), -1.21, 1.2, 0.3));
  s.push(pa(piller(0.13, 1.1, JARN), 0.55, 2.7, -0.5), pa(farga(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 14), JARN), 0.55, 3.26, -0.5), pa(driva(1.5, 0.4, 0.6, 21), 0, 0, 1.1), pa(driva(0.6, 0.35, 1.3, 22), 1.2, 0, 0));
  return s.map(kall);
}

/** Ankarliften upp för fjället. */
export class Liftvy {
  private byglar: Narflock;
  private snoren: Narflock;
  private hjulen: Narflock;
  private ringar;
  private knappar = { skall: new Handlingsknapp('skall', 0.8, 30), klibb: new Handlingsknapp('klibb', 0.8, 30) };
  private gick = 0;
  constructor(private vy: Varldsvy, private yta: (x: number, z: number) => number, pensel: Kallpensel, private rok: Snorok) {
    const { d } = this.q;
    this.byglar = new Narflock(vy, [{ g: bygelform(), kant: 0.04 }], 16);
    this.snoren = new Narflock(vy, [{ g: farga(new THREE.CylinderGeometry(0.026, 0.026, 1, 6).translate(0, 0.5, 0), JARN), kant: 0 }], 16);
    this.hjulen = new Narflock(vy, [{ g: vandhjul(), kant: 0.045 }], 2);
    for (const k of [this.knappar.skall, this.knappar.klibb]) vy.rot.add(k.g);
    this.ringar = (['skall', 'klibb'] as const).map((vem) => { const [x, z] = this.q.plats(vy.v.med(vem) as 0 | 1); return paSno(vy.ring(0.72, vem, 'klick', x, this.q.hojd(z) + 0.05, z)); });
    // ---------- Masterna, linan och husen ----------
    const punkter = stolparna(d);
    punkter.forEach(({ z, sida, fast }) => pensel.lagg(z, ...mast(sida, fast ? M.station : M.lina).map((g) => pa(g, d.x, this.q.hojd(z), z))));
    for (const lx of [0, M.retur]) for (let i = 1; i < punkter.length; i++) {
      const [a, b] = [punkter[i - 1].z, punkter[i].z], n = 7, p = Array.from({ length: n + 1 }, (_, k): P3 => { const z = mot(a, b, k / n); return [d.x + lx, linan(d, z), z]; });
      pensel.lagg((a + b) / 2, kall(ror(p, 0.045, '#39415f', 14, 6)));
    }
    const [hx, hz] = M.hus, hy = this.q.hojd(d.bas + hz);
    pensel.lagg(d.bas + hz, ...hus().map((g) => pa(g, d.x + hx, hy, d.bas + hz)));
    // Röret från maskinen till hjulet: det är den som drar.
    pensel.lagg(d.bas + hz, kall(ror([[d.x + hx - 0.6, hy + 2.1, d.bas + hz + 0.4], [d.x + hx - 1.7, hy + M.station + 0.1, d.bas + M.nere - 0.3], [d.x + M.stolpe, hy + M.station + 0.1, d.bas + M.nere]], 0.09, (_x, y) => (Math.sin(y * 9) > 0 ? JARN : LJUSJARN), 20, 9)));
    // ---------- Två spår i snön, där tassarna går ----------
    for (const s of [-1, 1]) for (let z = d.bas + 1.4; z > d.topp + 0.5; z -= 6) {
      const rader: P3[][] = [], till = Math.max(d.topp + 0.5, z - 6.05);
      for (let k = 0; k <= 9; k++) { const zz = mot(z, till, k / 9); rader.push([-0.27, -0.1, 0.1, 0.27].map((u, j): P3 => { const x = d.x + s + u + Math.sin(zz * 0.31) * 0.05; return [x, this.yta(x, zz) + (j === 1 || j === 2 ? 0.02 : 0.05), zz]; })); }
      pensel.lagg((z + till) / 2, this.spar(rader));
    }
  }
  private get q(): Ankarliften { return (this.vy.v.egna as Fjallet).lift; }
  /** Ett blankt skidspår, blåare i mitten. */
  private spar(rader: P3[][]): G {
    const Q: number[] = [], C: number[] = [], f = ['#dfeafb', '#a9c2ea', '#a9c2ea', '#dfeafb'].map((q) => new THREE.Color(q));
    for (let i = 1; i < rader.length; i++) for (let j = 1; j < 4; j++) for (const [r, k] of [[i - 1, j - 1], [i - 1, j], [i, j - 1], [i - 1, j], [i, j], [i, j - 1]]) Q.push(...rader[r][k]), C.push(...f[k].toArray());
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)).setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.computeVertexNormals();
    return g;
  }

  handelse(h: Handelse) {
    if (h.typ === 'fjall:bygeln') for (let i = 0; i < 6; i++) this.rok.puff([h.x, h.y - 0.4, h.z], [Math.sin(i) * 1.1, 0.7, Math.cos(i) * 1.1], 0.18, 0.5, 0.5, 2, 1.2);
  }

  /** Ritar en bygel som hänger i linan vid `zg`. `mitt` är stockens mitt och `lut` hur mycket den lutar. */
  private bygel(lx: number, zg: number, mitt: THREE.Vector3, lut: number) {
    const fast = new V3(this.q.d.x + lx, linan(this.q.d, zg), zg), upp = fast.clone().sub(mitt), l = upp.length(), o = new THREE.Matrix4(), y = upp.clone().divideScalar(l);
    const x = new V3(Math.cos(lut), -Math.sin(lut), 0), z = new V3().crossVectors(x, y).normalize();
    // Röret pekar mot linan, och stocken lutar för sig.
    this.byglar.lagg(mitt.z, o.makeBasis(x, y.clone(), z).setPosition(mitt));
    const fran = mitt.clone().addScaledVector(y, 1.2), kvar = Math.max(0.05, l - 1.2);
    this.snoren.lagg(mitt.z, new THREE.Matrix4().compose(fran, new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), y), new V3(1, kvar, 1)));
  }

  rita(t: number, dt: number) {
    const { q, vy } = this, { d } = q, { andel, film, v } = vy, z = mot(q.forrZ, q.z, andel), nara = !film && v.hundar.some((h) => h.z < d.bas + 34 && h.z > d.topp - 30);
    [this.byglar, this.snoren, this.hjulen].forEach((f) => f.borja());
    if (nara) {
      const lut = mot(q.forrLut, q.lut, andel), x = d.x + mot(q.forrX, q.x, andel), pa_ = q.lage !== 'framme';
      if (pa_) this.bygel(0, z - FORE, new V3(x, q.hojd(z) + 0.52 + (q.lage === 'vantar' ? Math.sin(t * 1.7) * 0.02 : 0), z + 0.55), lut);
      // De tomma byglarna hänger högt, på väg upp till vänster och ner till höger.
      const gung = (k: number) => Math.sin(t * 1.4 + k * 1.9) * 0.09;
      for (let k = -8; k <= 8; k++) {
        const upp = z - FORE + k * EMELLAN, ner = d.topp + d.bas - z + k * EMELLAN + 5;
        if (k !== 0 || !pa_) if (upp < d.bas + M.nere - 1 && upp > d.topp + M.uppe + 1) this.bygel(0, upp, new V3(d.x + gung(k), linan(d, upp) - 1.75, upp + 0.25 + gung(k + 3)), gung(k) * 0.4);
        if (ner < d.bas + M.nere - 1 && ner > d.topp + M.uppe + 1) this.bygel(M.retur, ner, new V3(d.x + M.retur + gung(k), linan(d, ner) - 1.75, ner - 0.2 + gung(k + 5)), gung(k) * 0.4);
      }
      // Hjulen snurrar precis så fort som linan går.
      for (const zz of [d.bas + M.nere, d.topp + M.uppe]) this.hjulen.lagg(zz, new THREE.Matrix4().makeRotationY((z - d.bas) / M.hjul).setPosition(d.x + M.retur / 2, this.q.hojd(zz) + M.station - 0.2, zz));
      // Skorstenen puffar när maskinen går.
      this.gick += dt * (q.lage === 'aker' ? 3.4 : 0.5);
      if (this.gick > 1) { this.gick = 0; const [hx, hz] = M.hus; this.rok.puff([d.x + hx + 0.55, q.hojd(d.bas) + 3.4, d.bas + hz - 0.5], [0.25, 1.1, 0.1], 0.2, 1.8, 0.5, 2.8); }
    }
    for (const [n, vem] of (['skall', 'klibb'] as const).entries()) {
      const i = v.med(vem) as 0 | 1, h = v.hundar[i], [x, pz] = q.plats(i), visa = !film && q.lage === 'vantar' && h.ombord !== d.id, l = Math.hypot(h.x - x, h.z - pz);
      this.ringar[n].rita(t, dt, { visa: visa && nara, nara: l < 1.3 });
      this.knappar[vem].g.position.set(x, q.hojd(pz) + 1.75, pz + 0.55);
      this.knappar[vem].rita(t, dt, visa && l < 5, l < 1.3);
    }
    [this.byglar, this.snoren, this.hjulen].forEach((f) => f.klar());
  }
}
