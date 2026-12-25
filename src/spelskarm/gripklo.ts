import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { gropkant, RORET, rorvinkel, RORVALL, vallkron } from '../regler/hogar';
import { vrid, type MaskinLage } from '../regler/maskiner';
import { boll, cyl, farga, hud, ihop, lada, pa, ring, slump } from './former';
import { manga } from './gardsdjur';
import type { Varldsvy } from './varldsvy';

/**
 * Gripklon på grävmaskinen, och rören som den flyttar.
 * Den hänger fritt under armen, så den gungar när armen svänger, och den vrider sig själv så att den ligger längs röret.
 * Första gången den tar tag sitter röret fast: den rycker loss det en bit och tappar greppet. Andra gången följer röret med ur jorden.
 */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
type Nu = { x: number; z: number; vinkel: number; arm: number; rack: number };
interface Ror { nr: number; ta: { x: number; z: number }; lagg: { x: number; z: number }; vinkel: number; p: THREE.Vector3; ligger: number; nick: number; nickfart: number; fart: number; jord: number; loss: number; hallen: number }

const P = Math.PI, GUL = '#ffc21f', MORKGUL = '#e0a010', MORK = '#3a3540', STAL = '#aab3c2';
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mjuk = (v: number) => v * v * (3 - 2 * v);
const mot = (fran: number, till: number, k: number) => fran + (till - fran) * Math.min(1, k);
/** Från armens ände ner till mitten av röret, och var klons två halvor är fästa. */
const LANGD = 1.86, LED: [number, number] = [0.2, -0.86];
/** Så högt är armens ände när den är uppe, och så högt rörets mitt ligger när det är på plats. */
const TOPPEN = 5.4, PLATS = RORET.r + 0.02;
/** Hur mycket klon är öppen: helt, precis så att röret släpper, och stängd när den är tom. */
const OPPEN = 0.75, SLAPP = 0.19, STANGD = -0.28;
/** Så högt kommer armen innan röret slinker ur, och innan det lossnar på riktigt. */
const SLIRAR = 0.36, LOSSNAR = 0.3;
const JORD = ['#80522e', '#6b4226', '#a8713f'];

/** Ett ljust betongrör längs z med mitten i origo. */
const rorform = (): G => ihop([
  pa(farga(new THREE.CylinderGeometry(RORET.r, RORET.r, RORET.l, 36, 1, true), '#b4bac4'), 0, 0, 0, [P / 2, 0, 0]), pa(farga(new THREE.CylinderGeometry(RORET.inre, RORET.inre, RORET.l, 36, 1, true).scale(-1, 1, 1), '#5a5466'), 0, 0, 0, [P / 2, 0, 0]),
  ...[-1, 1].map((s) => pa(ring((RORET.r + RORET.inre) / 2, 0.095, '#d3d8df'), 0, 0, (s * RORET.l) / 2)), ...[-0.32, 0.32].map((s) => pa(ring(RORET.r + 0.01, 0.05, '#8f97a4'), 0, 0, s * RORET.l)),
]);
/** Jorden som är uppgrävd runt röret: en vall med en mörk grop i mitten. Reglerna har samma form. */
function vallform(): G {
  const c = new THREE.Color(), V = 60, snitt: [ut: number, hojd: number][] = [[1.22, -0.06], [1.05, 0.12], [0.86, 0.4], [0.68, 0.7], [0.5, 0.92], [0.34, 1], [0.2, 0.93], [0.1, 0.7], [0.02, 0.32]];
  const rader = Array.from({ length: V }, (_, i): P3[] => {
    const a = (i / V) * 2 * P, s = Math.sin(a), k = Math.cos(a), kant = gropkant(a), h = vallkron(a);
    const punkt = (r: number, y: number): P3 => [s * r, y, k * r];
    return [...snitt.map(([u, y]): P3 => { const q = brus(s * 3.1 + u * 4, u * 3, k * 3.1) - 0.5; return punkt(kant + u + q * 0.16 * Math.min(1, u * 2), h * y + (y > 0 ? q * 0.13 : 0)); }), punkt(kant - 0.06, 0.06), punkt(kant * 0.55, 0.05), punkt(0.01, 0.05)];
  });
  const vallen = farga(hud(rader), (x, y, z) => {
    const ut = Math.hypot(x, z) - gropkant(Math.atan2(x, z)), f = brus(x * 2.6, y * 3, z * 2.6);
    // Gropen är mörk och fuktig, och jorden ljusnar där den har torkat.
    if (ut < 0.04) return c.set('#4a2c1b').multiplyScalar(0.9 + f * 0.25);
    return c.set(y > 0.34 + (f - 0.5) * 0.3 ? '#a8713f' : ut < 0.2 ? '#6b4226' : '#8a5a34').multiplyScalar(f > 0.62 ? 1.12 : f < 0.38 ? 0.88 : 1);
  });
  // Jordklumpar som har rullat ner på utsidan.
  const klumpar = Array.from({ length: 13 }, (_, i) => { const a = slump(i, 5) * 2 * P, u = 0.3 + slump(i, 6) * 1.05, r = 0.07 + slump(i, 7) * 0.12, q = gropkant(a) + u; return pa(boll(r, i % 3 ? '#8a5a34' : '#b98050', 7), Math.sin(a) * q, vallkron(a) * klam(1.2 - u, 0, 1) + r * 0.2, Math.cos(a) * q, [i, i * 2, 0], [1.25, 0.8, 1]); });
  return ihop([vallen, ...klumpar]);
}
/** En bit av en cirkel runt röret, från vinkel till vinkel räknat från toppen, sett längs röret. */
function bage(ytter: [vinkel: number, r: number][], inner: [vinkel: number, r: number][], djup: number, z: number, farg: string | ((x: number, y: number) => string)): G {
  const vid = ([v, r]: [number, number]) => new THREE.Vector2(Math.sin(v) * r - LED[0], Math.cos(v) * r - LANGD - LED[1]);
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([...ytter, ...[...inner].reverse()].map(vid)), { depth: djup, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 1 }).translate(0, 0, z - djup / 2);
  return farga(g, farg);
}
const lang = (n: number, a: number, b: number, r: (f: number) => number) => Array.from({ length: n + 1 }, (_, i): [number, number] => [a + ((b - a) * i) / n, r(i / n)]);
/** Klons ena halva: en böjd plåt och tre fingrar som smalnar av. Den vrids runt sin axel, och den andra är likadan men vänd. */
const kloform = (): G => {
  const spets = (_: number, y: number) => (y < -(LANGD + LED[1]) - 0.42 ? '#f4f0e6' : y < -(LANGD + LED[1]) - 0.3 ? STAL : MORKGUL);
  return ihop([
    bage(lang(8, 0.2, 1.45, () => 0.985), lang(8, 0.24, 1.45, () => 0.9), 1.14, 0, GUL),
    ...[-0.52, 0, 0.52].map((z) => bage(lang(12, 0.17, 2.3, (f) => 1.05 - 0.17 * Math.max(0, f - 0.45) / 0.55), lang(12, 0.26, 2.22, () => 0.84), 0.2, z, spets)),
    pa(cyl(0.12, 0.12, 1.46, STAL, 12), 0, 0, 0, [P / 2, 0, 0]),
  ]);
};
/** Fästet mellan armen och klon: en kula att gunga i, en ring att vrida sig i och ett ok som håller de två halvorna. */
const okform = (): G => ihop([
  boll(0.28, MORK, 14), pa(cyl(0.13, 0.17, 0.4, STAL, 14), 0, -0.3, 0), pa(cyl(0.33, 0.33, 0.2, GUL, 22), 0, -0.52, 0), pa(cyl(0.36, 0.36, 0.06, MORK, 22), 0, -0.43, 0), pa(cyl(0.36, 0.36, 0.06, MORK, 22), 0, -0.62, 0),
  pa(lada(0.5, 0.24, 1.36, GUL, 0.08), 0, -0.74, 0), ...[-1, 1].map((s) => pa(lada(0.72, 0.36, 0.1, MORK, 0.05), 0, -0.84, s * 0.68)),
]);

export class Gripklo {
  private ror: Ror[];
  private rorm; private vallar; private halvor; private ok; private alla = new THREE.Group(); private klon = new THREE.Group();
  private bit;
  private upp = 0; private uppfart = 0; private lag = 0.56; private gir: number; private oppen = STANGD; private slirat = false; private smula = 0;
  private gung = new THREE.Vector2(); private gungfart = new THREE.Vector2(); private forra: THREE.Vector3 | null = null; private forrafart = new THREE.Vector2();
  /** Så mycket maskinen lutar framåt av tyngden. */
  tyngd = 0; private tyngdfart = 0;
  private o = new THREE.Object3D(); private m = new THREE.Matrix4(); private lut = new THREE.Quaternion(); private kv = new THREE.Quaternion(); private ner = new THREE.Vector3(0, -1, 0); private a = new THREE.Vector3();

  constructor(private vy: Varldsvy, private q: MaskinLage) {
    const { delar } = q.m;
    this.ror = delar.flatMap((d, i) => {
      const l = delar[i + 1];
      if (d.gor !== 'ta' || l?.gor !== 'lagg') return [];
      const lagd = q.klar || q.del > i + 1;
      return [{ nr: i, ta: d, lagg: l, vinkel: rorvinkel(i), p: lagd ? new THREE.Vector3(l.x, PLATS, l.z) : new THREE.Vector3(d.x, RORET.y, d.z), ligger: RORET.y, nick: lagd ? 0 : -RORET.lut, nickfart: 0, fart: 0, jord: lagd ? RORVALL.kvar : 1, loss: 0, hallen: 0 }];
    });
    const n = this.ror.length, z = this.ror.flatMap((r) => [r.ta.z, r.lagg.z]);
    this.gir = this.ror[0].vinkel;
    this.rorm = manga(vy, rorform(), n, 0.045);
    this.vallar = manga(vy, vallform(), n, 0.04);
    this.halvor = manga(vy, kloform(), 2, 0.035);
    this.ok = manga(vy, okform(), 1, 0.035);
    this.alla.add(this.rorm.m, this.rorm.k, this.vallar.m, this.vallar.k);
    this.klon.add(this.halvor.m, this.halvor.k, this.ok.m, this.ok.k);
    for (const g of [this.alla, this.klon]) (vy.rot.add(g), g.children.forEach((k) => (k.frustumCulled = false)));
    vy.bitar.push({ g: this.alla, z: (Math.min(...z) + Math.max(...z)) / 2, d: Math.max(...z) - Math.min(...z) + 8 }, { g: this.klon, z: q.z, d: 16 });
    this.bit = vy.bitar.at(-1)!;
    this.ror.forEach((r, i) => this.rita(r, i, r.p, this.kv.setFromEuler(new THREE.Euler(r.nick, lagdvinkel(q, r), 0, 'YXZ'))));
  }

  /** Röret som den arbetar med just nu, och vad som händer med det. */
  private nu() {
    const { q } = this, r = q.klar ? undefined : this.ror.find((k) => q.del === k.nr || q.del === k.nr + 1);
    if (!r) return { r, bar: false, rycker: false, lyfter: false, haller: false };
    const tar = q.del === r.nr, bar = !tar, lyfter = tar && q.f >= 1, rycker = tar && q.redo && q.f < 1 && q.f > 0;
    if (!rycker) this.slirat = false;
    return { r, bar, rycker, lyfter, haller: bar || lyfter || (rycker && !this.slirat) };
  }

  /** Var armens ände ska vara i världen. */
  sikta(nu: Nu, vaken: number, t: number, dt: number) {
    const { q } = this, { r, bar, rycker, lyfter, haller } = this.nu(), R = nu.rack - (1 - vaken) * 0.4, x = nu.x + Math.sin(nu.vinkel) * R, z = nu.z + Math.cos(nu.vinkel) * R;
    // Röret slinker ur klon, eller lossnar ur jorden.
    if (r && rycker && !this.slirat && nu.arm > SLIRAR) {
      this.slirat = true;
      r.ligger = RORET.y + 0.14;
      this.tyngdfart -= 1.1;
      this.jorda(r, 12, 4);
    }
    if (r && lyfter && !r.loss && nu.arm > LOSSNAR) {
      r.loss = 0.001;
      r.nickfart += 1.1;
      this.tyngdfart -= 1.5;
      this.jorda(r, 26, 5.5);
    }
    const drar = r && ((rycker && !this.slirat) || (lyfter && !r.loss)) ? klam(nu.arm / 0.3) : 0;
    // Så länge det sitter fast kommer armen bara en liten bit, och sedan fjädrar den upp.
    const mal = nu.arm * vaken * (drar ? 0.45 : 1);
    this.uppfart = (this.uppfart + (mal - this.upp) * 150 * dt) * Math.exp(-dt * 15);
    this.upp = klam(this.upp + this.uppfart * dt, 0, 1.06);
    // Med ett rör i klon går den aldrig ner i vallen, bara i luckan där det ska ligga.
    const s = q.m.stang, over = bar && s && Math.abs(z - s.z) < s.d / 2 + 1.9 && Math.abs(x - s.x) > 0.6 ? 3.5 : bar ? PLATS : 0;
    const vill = vaken < 0.5 ? 0.56 : over || (r?.ligger ?? 0.56);
    this.lag = mot(this.lag, vill, dt * (vill > this.lag ? 9 : 5));
    this.tyngdfart = (this.tyngdfart + ((drar ? 0.055 * drar : haller ? 0.02 : 0) - this.tyngd) * 120 * dt) * Math.exp(-dt * 7);
    this.tyngd += this.tyngdfart * dt;
    // Klon öppnar sig på väg ner, sluter om röret och öppnar bara lite när den har lagt det på plats.
    const fri = this.upp > 0.42, gap = haller ? 0 : !r && fri ? STANGD : r && (fri || this.oppen > SLAPP + 0.03) && !(q.redo && !rycker) ? OPPEN : vaken < 0.5 ? STANGD : SLAPP;
    this.oppen = mot(this.oppen, gap, dt * (haller ? 26 : 8));
    const h = this.lag + LANGD + mjuk(klam(this.upp)) * (TOPPEN - this.lag - LANGD) + (this.upp > 1 ? (this.upp - 1) * 2 : 0) + (drar ? Math.sin(t * 47) * 0.018 * drar : 0);
    return new THREE.Vector3(x, h, z);
  }

  /** Klon hänger i armens ände, och röret hänger i klon. */
  hang(spets: THREE.Vector3, t: number, dt: number) {
    const { q, o } = this, { r, bar, rycker, haller } = this.nu();
    this.bit.z = spets.z;
    // Den gungar när armen börjar svänga och när den stannar. Med ett rör i är den tyngre och gungar långsammare.
    if (this.forra && dt > 0) {
      const vx = (spets.x - this.forra.x) / dt, vz = (spets.z - this.forra.z) / dt, max = 3;
      this.gungfart.x -= klam(vx - this.forrafart.x, -max, max) * 0.2;
      this.gungfart.y -= klam(vz - this.forrafart.y, -max, max) * 0.2;
      this.forrafart.set(vx, vz);
    }
    (this.forra ??= new THREE.Vector3()).copy(spets);
    const k = bar ? 10 : 17, c = bar ? 1.7 : 2.4;
    this.gungfart.x = (this.gungfart.x - this.gung.x * k * dt) * Math.exp(-dt * c);
    this.gungfart.y = (this.gungfart.y - this.gung.y * k * dt) * Math.exp(-dt * c);
    this.gung.addScaledVector(this.gungfart, dt).clampLength(0, 0.62);
    // Nere vid marken hänger den stilla, precis över sin plats.
    const vid = r && (bar ? r.lagg : r.ta), nere = vid && Math.hypot(vid.x - spets.x, vid.z - spets.z) < 1.1 ? mjuk(klam((0.62 - this.upp) / 0.45)) : 0;
    if (vid && nere) {
      this.gung.x = mot(this.gung.x, (vid.x - spets.x) * nere, dt * 12 * nere);
      this.gung.y = mot(this.gung.y, (vid.z - spets.z) * nere, dt * 12 * nere);
      this.gungfart.multiplyScalar(Math.exp(-dt * 14 * nere));
    }
    const { x: gx, y: gz } = this.gung;
    this.a.set(gx, -Math.sqrt(LANGD * LANGD - gx * gx - gz * gz), gz).divideScalar(LANGD);
    this.lut.setFromUnitVectors(this.ner, this.a);
    // Den vrider sig så att den ligger längs röret, och vrider sedan röret rätt på väg till vallen.
    const kvar = r && bar ? klam((Math.hypot(spets.x - r.lagg.x, spets.z - r.lagg.z) - 2) / 7) : 1;
    if (r) this.gir += vrid(r.vinkel * kvar, this.gir) * Math.min(1, dt * 6);
    this.kv.setFromAxisAngle(this.a.set(0, 1, 0), this.gir);
    o.position.copy(spets);
    o.quaternion.copy(this.lut).multiply(this.kv);
    o.scale.setScalar(1);
    o.updateMatrix();
    this.ok.m.setMatrixAt(0, o.matrix);
    const hel = o.matrix.clone();
    for (const s of [0, 1]) {
      o.position.set(s ? -LED[0] : LED[0], LED[1], 0);
      o.rotation.set(0, s * P, 0);
      o.rotateZ(this.oppen);
      o.updateMatrix();
      this.halvor.m.setMatrixAt(s, this.m.multiplyMatrices(hel, o.matrix));
    }
    this.ok.m.instanceMatrix.needsUpdate = this.halvor.m.instanceMatrix.needsUpdate = true;

    const mitt = new THREE.Vector3(0, -LANGD, 0).applyMatrix4(hel);
    this.ror.forEach((e, i) => {
      const hallen = e === r && haller, lagd = q.klar || q.del > e.nr + 1;
      e.hallen = mot(e.hallen, hallen ? 1 : 0, dt * (hallen ? 16 : 30));
      let vinkel = lagd ? 0 : e.vinkel;
      if (hallen) {
        e.fart = 0;
        vinkel = this.gir;
        e.p.lerp(mitt, Math.min(1, dt * 24));
        // Det sticker upp mer och mer i den lösa änden medan det sitter fast, och väger sedan över.
        const mal = rycker || !e.loss ? -RORET.lut - this.upp * 0.7 : Math.sin(t * 1.9) * 0.03 * klam(this.upp * 2);
        e.nickfart = (e.nickfart + (mal - e.nick) * (e.loss ? 24 : 120) * dt) * Math.exp(-dt * (e.loss ? 2.6 : 14));
        e.nick += e.nickfart * dt;
        if (bar) e.nick = mot(e.nick, 0, dt * 14 * klam(0.6 - this.upp));
        if (e.loss) this.smulor(e, dt);
      } else {
        // Det faller sista biten och studsar till.
        const mal = lagd ? PLATS : e.ligger;
        e.fart -= 26 * dt;
        e.p.y += e.fart * dt;
        if (e.p.y < mal) (e.p.y = mal), (e.fart = e.fart < -1.4 ? -e.fart * 0.26 : 0);
        const till = lagd ? e.lagg : e.ta;
        e.p.x = mot(e.p.x, till.x, dt * 9);
        e.p.z = mot(e.p.z, till.z, dt * 9);
        e.nickfart = 0;
        e.nick = mot(e.nick, lagd ? 0 : e.ligger > RORET.y ? -RORET.lut * 0.6 : -RORET.lut, dt * 14);
      }
      // Jorden sjunker ihop lite när röret rycks loss, och mer när det är borta.
      e.jord = mot(e.jord, lagd || e.loss ? RORVALL.kvar : e.ligger > RORET.y ? 0.86 : 1, dt * 7);
      this.kv.setFromEuler(new THREE.Euler(e.nick, vinkel, 0, 'YXZ'));
      // Det gungar med klon, men hänger rakt när det ska ner i luckan.
      if (hallen && bar) this.kv.premultiply(new THREE.Quaternion().slerp(this.lut, 1 - nere));
      this.rita(e, i, e.p, this.kv);
    });
  }

  private rita(r: Ror, i: number, p: THREE.Vector3, kv: THREE.Quaternion) {
    const { o } = this;
    o.position.copy(p);
    o.quaternion.copy(kv);
    o.scale.setScalar(1);
    o.updateMatrix();
    this.rorm.m.setMatrixAt(i, o.matrix);
    o.position.set(r.ta.x, 0, r.ta.z);
    o.rotation.set(0, r.vinkel, 0);
    o.scale.set(1, r.jord, 1);
    o.updateMatrix();
    this.vallar.m.setMatrixAt(i, o.matrix);
    this.rorm.m.instanceMatrix.needsUpdate = this.vallar.m.instanceMatrix.needsUpdate = true;
  }
  /** Jord som sprutar upp på båda sidor om röret. */
  private jorda(r: Ror, n: number, kraft: number) {
    for (const s of [-1, 0, 1]) this.vy.puff(r.ta.x + Math.sin(r.vinkel) * s * 1.1, 0.5, r.ta.z + Math.cos(r.vinkel) * s * 1.1, JORD[s + 1], Math.round(n / 3), kraft);
  }
  /** Lös jord som rinner av röret den första stunden i luften. */
  private smulor(r: Ror, dt: number) {
    r.loss += dt;
    this.smula -= dt;
    if (r.loss > 1.5 || this.smula > 0) return;
    this.smula = 0.05 + r.loss * 0.06;
    const s = (Math.random() - 0.5) * RORET.l, b = (Math.random() - 0.5) * 1.3;
    this.vy.kasta(r.p.x + Math.sin(this.gir) * s + Math.cos(this.gir) * b, r.p.y - 0.5, r.p.z + Math.cos(this.gir) * s - Math.sin(this.gir) * b, 0, -0.4, 0, JORD[Math.floor(Math.random() * 3)], 0.5 + Math.random() * 0.6);
  }
}
const lagdvinkel = (q: MaskinLage, r: Ror) => (q.klar || q.del > r.nr + 1 ? 0 : r.vinkel);
