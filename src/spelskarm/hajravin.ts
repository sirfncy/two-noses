import * as THREE from 'three';
import { INST } from '../installningar';
import { rorvag, type Fisklage, type Grenlage, type Hajen, type Lur } from '../regler/hajen';
import { blasform } from './blasfisk';
import type { Bubblor } from './bubblor';
import { boll, cyl, farga, ihop, pa, ring, ror, sak, svarv } from './former';
import { TRA } from './virke';
import { ihav, samman } from './havsfarg';
import { VEMFARG } from './ringar';
import type { Sandmoln } from './sandmoln';
import { Handlingsknapp } from './symbol';
import { Dungarna } from './tangdunge';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
type P2 = [number, number];
const { sin, cos, PI, max, min, exp } = Math, V3 = THREE.Vector3, UPP = new V3(0, 1, 0);
const klam = (v: number, a = 0, b = 1) => max(a, min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };

// ---------- Snäcktutan ----------
/** Snäckans utsida, från den smala änden till den vida mynningen, och insidan tillbaka. Mynningens radie är 1. */
const UT: P2[] = [[0.15, -1.5], [0.19, -1.2], [0.29, -0.86], [0.46, -0.52], [0.72, -0.2], [0.96, 0], [1.05, 0.1]], IN: P2[] = [[1, 0.17], [0.88, 0.07], [0.62, -0.16], [0.36, -0.5], [0.2, -0.85], [0, -0.95]];
const utsidan = (y: number) => { const i = klam(UT.findIndex((p) => p[1] >= y), 1, UT.length - 1), a = UT[i - 1], b = UT[i]; return a[0] + (b[0] - a[0]) * klam((y - a[1]) / (b[1] - a[1])); };
/** En vriden snäcka som öppnar sig uppåt: korallröda ränder utanpå och mörkt rosa inuti. */
function snackan(R: number): G {
  const c = new THREE.Color(), rod = new THREE.Color('#f0806f'), ljus = new THREE.Color('#ffe3cc'), rosa = new THREE.Color('#e0668c'), mork = new THREE.Color('#5a1f3c');
  const g = svarv([...UT, ...IN].map(([x, y]): P2 => [x * R, y * R]), (x, y, z) => {
    const r = Math.hypot(x, z) / R, h = y / R;
    if (r < utsidan(h) * 0.93 && h > -0.96) return c.copy(rosa).lerp(mork, mjuk((-0.05 - h) / 0.6));
    return c.copy(ljus).lerp(rod, sin(h * 13 + Math.atan2(z, x)) > 0.15 && h < 0.02 ? 1 : 0);
  }, 34), p = g.attributes.position;
  // Kanten är vågig som på en riktig snäcka.
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / R, k = 1 + 0.06 * cos(9 * Math.atan2(p.getZ(i), p.getX(i))) * mjuk((y + 0.5) / 0.55); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  return ihop([g, ...([-1.05, -0.74, -0.44] as const).map((y, i) => pa(ring(utsidan(y) * R * 1.02, 0.05 * R * (1 + i * 0.35), '#ffd0b0', 2 * PI, [6, 22]), 0, y * R, 0, [PI / 2 + 0.16, 0, 0]))]);
}
/** Hur stor tratten och munstycket är. */
const TRATT = 0.92, MUN = 0.42;
const framat = ({ tratt }: Lur): P2 => [sin(tratt.vrid), cos(tratt.vrid)];

/** Luren i bild: munstycket som den lilla skäller i, röret med en bula som far genom det, och tratten där ljudet kommer ut. */
class Lurvy {
  private tratt;
  private bula;
  private ring;
  private knapp = new Handlingsknapp('skall', 0.62);
  private vag;
  private fram: THREE.Vector3;
  private lat = false;
  /** Så länge är bulan på väg genom röret, i sekunder. */
  static readonly FARD = 0.34;
  constructor(private vy: Varldsvy, private haj: Hajen, private q: Lur, private n: number, stilla: G[]) {
    const { tratt: T, mun } = q, [fx, fz] = framat(q);
    this.vag = new THREE.CatmullRomCurve3(rorvag(q).map((p) => new V3(...p)));
    this.fram = new V3(fx, 0.12, fz).normalize();
    const c = new THREE.Color(), langd = Math.ceil(this.vag.getLength() * 3);
    stilla.push(ror(this.vag.getSpacedPoints(langd).map((p) => p.toArray()), 0.155, (x, y, z) => c.set(sin(x * 7 + z * 7) > 0.2 ? '#f0a083' : '#ffd9bd').multiplyScalar(y < 0.06 ? 0.8 : 1), langd, 9));
    // Munstycket öppnar sig uppåt och mot kameran, med ett band i den lillas färg.
    const dit = new V3(-0.15 * Math.sign(mun[0]), 0.8, 0.6).normalize();
    stilla.push(ihop([snackan(MUN), pa(ring(utsidan(-0.5) * MUN * 1.2, 0.05, VEMFARG.skall, 2 * PI, [6, 20]), 0, -0.5 * MUN, 0, [PI / 2, 0, 0])]).applyMatrix4(new THREE.Matrix4().compose(new V3(mun[0], 0.52, mun[1]), new THREE.Quaternion().setFromUnitVectors(UPP, dit), new V3(1, 1, 1))));
    this.tratt = vy.lagg(ihav(sak(snackan(TRATT).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UPP, this.fram)), 0.045), 0.045), T.x, T.y, T.z);
    this.bula = ihav(sak(boll(0.3, '#ffc9a6', 14), 0.035), 0.035);
    this.bula.visible = false;
    vy.rot.add(this.bula, this.knapp.g);
    this.ring = vy.ring(0.82, 'skall', 'klick', mun[0], 0.05, mun[1]);
  }
  rita(t: number, dt: number, vagor: Ljudvagor, bubblor: Bubblor) {
    const { haj, q, n, vy } = this, { v } = vy, lilla = v.hundar[v.med('skall')], ljud = haj.ljud[n], till = Math.hypot(lilla.x - q.mun[0], lilla.z - q.mun[1]), aktuell = haj.fas === 'smyger' && !vy.film && haj.dunge === q.dunge && haj.lockad < 0 && !haj.forbi(q.dunge);
    this.ring.rita(t, dt, { visa: aktuell && till < 9 && ljud > 1.5, nara: till < INST.hav.haj.lur });
    this.knapp.g.position.set(q.mun[0], 2, q.mun[1]);
    // Aldrig medan hajen är alldeles utanför: då är det att ligga stilla som gäller.
    this.knapp.rita(t, dt, aktuell && ljud > 1.5 && till < 5 && haj.tat[q.dunge] > 0.5 && Math.hypot(haj.x - q.mun[0], haj.z - q.mun[1]) > 4.5, till < INST.hav.haj.lur);
    // Bulan far genom röret, tratten blåses upp och ljudet far ut i vattnet.
    const f = ljud / Lurvy.FARD, efter = ljud - Lurvy.FARD;
    this.bula.visible = f < 1;
    if (f < 1) this.bula.position.copy(this.vag.getPointAt(klam(f))), this.bula.scale.setScalar(0.75 + 0.45 * sin(f * PI));
    if (efter >= 0 && !this.lat && efter < 0.5) {
      this.lat = true;
      vagor.ny(new V3(q.tratt.x, q.tratt.y, q.tratt.z), this.fram);
      for (let i = 0; i < 16; i++) bubblor.ny(q.tratt.x + this.fram.x * i * 0.12, q.tratt.y + (Math.random() - 0.5) * 0.9, q.tratt.z + this.fram.z * i * 0.12, 0.06 + Math.random() * 0.13, 1.6);
    }
    if (ljud < Lurvy.FARD) this.lat = false;
    const s = efter > 0 && efter < 1.4 ? 1 + 0.26 * exp(-efter * 4) * cos(efter * 21) : 1 + 0.012 * sin(t * 1.8 + n);
    this.tratt.scale.set(s, s, s);
  }
}

/** Ljudet som ringar i vattnet, i ett enda ritanrop. */
class Ljudvagor {
  readonly m: THREE.InstancedMesh;
  private alla: { p: THREE.Vector3; d: THREE.Vector3; t: number }[] = [];
  constructor() {
    this.m = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.05, 8, 40), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 8);
    for (let i = 0; i < 8; i++) this.m.setColorAt(i, new THREE.Color('#000'));
    this.m.frustumCulled = false;
    this.m.renderOrder = 4;
    this.m.visible = false;
  }
  ny(p: THREE.Vector3, d: THREE.Vector3, antal = 3) {
    this.alla = [...this.alla.filter((q) => q.t < 0.9), ...Array.from({ length: antal }, (_, i) => ({ p, d, t: -i * 0.16 }))].slice(-8);
  }
  rita(dt: number) {
    const o = new THREE.Object3D(), c = new THREE.Color(), Z = new V3(0, 0, 1);
    let n = 0;
    for (const q of this.alla) {
      q.t += dt;
      if (q.t < 0 || q.t > 0.9) continue;
      const f = q.t / 0.9, s = 0.6 + 0.75 * Math.sqrt(f);
      o.position.copy(q.p).addScaledVector(q.d, 0.15 + 2.7 * f);
      o.quaternion.setFromUnitVectors(Z, q.d);
      o.scale.set(s, s, s);
      o.updateMatrix();
      this.m.setMatrixAt(n, o.matrix);
      this.m.setColorAt(n++, c.set('#ff9d86').multiplyScalar(0.62 * mjuk(f * 5) * (1 - f) ** 1.3));
    }
    this.m.count = n;
    this.m.visible = n > 0;
    this.m.instanceMatrix.needsUpdate = this.m.instanceColor!.needsUpdate = true;
  }
}

// ---------- Hindren i jakten ----------
/** Så högt upp sitter grenen, så lång är den och så långt från roten sitter bandet där den stora tar tag. */
const HOJD = 1.3, LANGD = 3.15, BAND = 2.72;
/** En krokig gren av gammalt drivved, med kvistar och ett gult band där den går att gripa. Den växer åt +x från roten. */
function grenform(n: number): G {
  const v = (x: number) => 0.07 * sin(x * 2.3 + n * 2), z = (x: number) => 0.06 * cos(x * 1.9 + n), P = (x: number): [number, number, number] => [x, v(x), z(x)];
  const kvist = (x: number, a: number, l: number): G[] => { const [px, py, pz] = P(x), dy = cos(a) * l, dz = sin(a) * l; return [ror([[px, py, pz], [px + l * 0.22, py + dy * 0.55, pz + dz * 0.55], [px + l * 0.55, py + dy, pz + dz]], 0.05, TRA, 5, 6), pa(boll(0.075, '#7fd8a0', 8), px + l * 0.55, py + dy, pz + dz)]; };
  return samman([
    ror([-0.35, 0, 0.5, 1, 1.5, 2, 2.5, LANGD].map(P), 0.13, TRA, 26, 9), pa(boll(0.25, TRA, 12), -0.2, v(-0.2), 0, [0, 0, 0], [1.2, 1, 1]), pa(boll(0.16, TRA, 10), ...P(LANGD)),
    ...kvist(0.55, 0.5, 0.55), ...kvist(1.15, -0.6, 0.62), ...kvist(1.55, 2.7, 0.42), ...kvist(2.05, 0.3, 0.5),
    pa(cyl(0.175, 0.175, 0.34, VEMFARG.klibb, 14), BAND, v(BAND), z(BAND), [0, 0, PI / 2]), ...[-0.1, 0.1].flatMap((d) => [0.3, 1.9, 3.5, 5].map((a) => pa(boll(0.04, '#fff6e0', 6), BAND + d, v(BAND) + cos(a) * 0.17, z(BAND) + sin(a) * 0.17))),
  ]);
}

class Grenvy {
  private g;
  private ring;
  private knapp = new Handlingsknapp('klibb', 0.8);
  private v = 0;
  constructor(private vy: Varldsvy, private haj: Hajen, private q: Grenlage, private n: number, stilla: G[]) {
    const { h } = q, s = h.gren!;
    this.g = vy.lagg(ihav(sak(grenform(n), 0.04), 0.04), -s * (h.halv + 0.02), HOJD, h.z);
    // Knoppen på andra sidan, som grenens ände har kilat fast bakom.
    stilla.push(pa(boll(0.3, '#8a7ab8', 13), s * (h.halv + 0.02), HOJD - 0.02, h.z - 0.32, [0, 0, 0], [1.1, 0.95, 0.9]));
    this.ring = vy.ring(0.78, 'klibb', 'hall', s * (h.halv - 0.55), 0.05, h.z + 1.05);
    vy.rot.add(this.knapp.g);
    const bandet = new V3();
    vy.grepp.set(`gren${n}`, () => ({ p: bandet.set(BAND, 0, 0).applyMatrix4(this.g.matrixWorld).toArray(), r: 0.17, ut: 0.4 }));
  }
  rita(t: number, dt: number) {
    const { q, haj, vy, n } = this, { h } = q, s = h.gren!, stora = vy.v.hundar[vy.v.med('klibb')], till = stora.z - h.z, haller = stora.fast === `gren${n}`, nos = haj.z - 2.3, jagar = haj.fas === 'jagar' && !vy.film;
    this.ring.rita(t, dt, { visa: jagar && !q.los && till < 14, nara: till < 3.4, haller });
    this.knapp.g.position.set(s * (h.halv - 0.55), 3, h.z + 0.6);
    this.knapp.rita(t, dt, jagar && !q.los && !haller && till < 12 && till > -1, till < 3.4);
    // Först böjs den mot den som drar, sedan flyger den upp längs väggen, och när ingen är i vägen svänger den tillbaka.
    let a = -0.22 * klam(q.drag / 0.6) + (haller ? 0.025 * sin(t * 34) : 0);
    if (q.los) {
      a = 1.36 * (1 - exp(-9 * q.tid) * cos(13 * q.tid));
      if (q.smack >= 0) a = q.smack < 0.09 ? 1.36 - (1.86 * q.smack) / 0.09 : -0.5 * exp(-4 * (q.smack - 0.09)) * cos(9 * (q.smack - 0.09));
      // Hajen trycker undan den när den simmar igenom.
      const undan = q.smack > 0.4 ? mjuk((h.z + 0.6 - nos) / 1.1) * (1 - mjuk((h.z - 4.8 - haj.z) / 1.4)) : 0;
      a += (1.42 - a) * undan;
      this.v += (a - this.v) * min(1, dt * 40);
    } else this.v += (a - this.v) * min(1, dt * 14);
    this.g.rotation.y = s > 0 ? this.v : PI - this.v;
  }
}

/** Där den lilla blåsfisken svävar innan den blir skrämd, och där den sitter som en propp. */
const VILAR = (h: Fisklage['h']) => new V3(h.fisk! * 1.18, 2.5, h.z - 0.9), PROPP = (h: Fisklage['h']) => new V3(0, 1.62, h.z + 0.12);
class Fiskvy {
  private g = new THREE.Group();
  private form;
  private ring;
  private knapp = new Handlingsknapp('skall', 0.72);
  private undan = 0;
  constructor(private vy: Varldsvy, private haj: Hajen, private q: Fisklage, private n: number) {
    this.form = blasform(5 + n * 3);
    this.g.add(this.form.inre);
    vy.lagg(this.g, 0, 0, q.h.z);
    this.ring = vy.ring(0.95, 'skall', 'klick', q.h.fisk! * 0.5, 0.05, q.h.z - 2.3);
    vy.rot.add(this.knapp.g);
  }
  rita(t: number, dt: number) {
    const { q, haj, vy, g, n } = this, { h } = q, { hundar } = vy.v, lilla = hundar[vy.v.med('skall')], A = VILAR(h), B = PROPP(h), jagar = haj.fas === 'jagar' && !vy.film, till = Math.hypot(lilla.x, lilla.z - h.z), nara = till < INST.hav.haj.fisk,
      // Har den lilla simmat förbi utan att skälla, så långt att det inte längre når, slocknar ringen och knappen bakom dem.
      ropa = jagar && q.blast < 0 && lilla.z < h.z + 7 && (nara || lilla.z > h.z);
    this.ring.rita(t, dt, { visa: ropa, nara });
    this.knapp.g.position.set(A.x * 0.8, 3.9, h.z - 1.2);
    this.knapp.rita(t, dt, ropa, nara);
    const b = q.blast, upp = b < 0 ? 0 : max(0, 1 - exp(-10 * b) * cos(16 * b)) * (1 - mjuk((b - 5) / 1.6)), stor = min(1, upp);
    // Slår hajen nosen i den studsar den som en gummiboll.
    const bonk = q.bonk < 0 ? 0 : exp(-3.6 * q.bonk) * cos(15 * q.bonk);
    g.position.lerpVectors(A, B, stor);
    g.position.y += 0.1 * sin(t * 1.9 + n * 2) * (1 - 0.6 * stor);
    // Kommer någon simmande rakt emot den glider den undan uppåt.
    this.undan += (max(0, ...hundar.map((q) => 1.25 - Math.hypot(q.x - A.x, q.y + 0.4 - A.y, q.z - A.z))) - this.undan) * min(1, dt * 9);
    g.position.y += this.undan * (1 - stor);
    g.position.z -= 0.3 * bonk;
    g.scale.set(1 + 0.12 * bonk, 1 + 0.12 * bonk, 1 - 0.26 * bonk);
    g.rotation.y = 0.35 * sin(t * 0.8 + n) * (1 - stor);
    this.form.rita(t, 0.32 + 1.22 * upp, upp, b >= 0 && b < 1 ? 26 : 9);
  }
}

/** Allt i ravinen utom hajen själv: dungarna, lurarna och hindren i jakten. */
export class Ravinen {
  private dungar;
  private lurar: Lurvy[];
  private grenar: Grenvy[];
  private fiskar: Fiskvy[];
  private vagor = new Ljudvagor();
  constructor(vy: Varldsvy, haj: Hajen, private bubblor: Bubblor, _moln: Sandmoln) {
    const stilla: G[] = [];
    this.dungar = new Dungarna(vy, haj);
    this.lurar = haj.p.lurar.map((q, n) => new Lurvy(vy, haj, q, n, stilla));
    this.grenar = haj.grenar.map((q, n) => new Grenvy(vy, haj, q, n, stilla));
    this.fiskar = haj.fiskar.map((q, n) => new Fiskvy(vy, haj, q, n));
    vy.lagg(ihav(sak(samman(stilla.map((g) => (g.attributes.color ? g : farga(g, '#fff')))), 0.035), 0.035), 0, 0, 0);
    Object.assign(vy.bitar[vy.bitar.length - 1], { z: (haj.p.mynning + haj.p.springa.z) / 2, d: haj.p.mynning - haj.p.springa.z });
    vy.rot.add(this.vagor.m);
  }
  rita(t: number, dt: number) {
    this.dungar.rita(t, dt);
    for (const q of this.lurar) q.rita(t, dt, this.vagor, this.bubblor);
    for (const q of [...this.grenar, ...this.fiskar]) q.rita(t, dt);
    this.vagor.rita(dt);
  }
}
