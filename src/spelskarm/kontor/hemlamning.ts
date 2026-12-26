import * as THREE from 'three';
import type { Hund } from '../hund';
import { blanda, klam, mjuk, type P3 } from '../kameravag';
import type { Grepp } from '../svans';
import { stallning, type Andring } from './dockor';
import type { Familjen } from './familjen';
import { P } from './form';
import { resSig } from './pose';
import { PA_BARNET, solhatt } from '../solhatt';
import { PA_MATTE, solglasogon } from '../solglasogon';
import { halsduken, KASSE, kassen, Paraply } from './sakerna';
import { form, matris, PACKAD, type Packning, type Stalle } from './vaskan';

/** Mattes solglasögon och barnets solhatt ligger längst ner i kassen och syns först när Echo kastar ut dem. */
export type Sak = Packning | 'brillor' | 'hatt';
const UNDERST: Record<Exclude<Sak, Packning>, Stalle> = { brillor: { p: [0.2, 0.42, 0.02], r: [0.3, 0.4, 0], s: 0.9 }, hatt: { p: [-0.05, 0.28, 0], r: [0, 0, 0.1], s: 0.42 } };
const FORM: Record<Sak, () => THREE.Object3D> = { ...form, brillor: solglasogon, hatt: solhatt }, SAKERNA = [...Object.keys(PACKAD), ...Object.keys(UNDERST)] as Sak[];
/** Det som de har på sig i bilen. Resten ligger i bagaget. */
const PASIG: readonly Sak[] = ['mossa', 'brillor', 'hatt'];

/**
 * Sakerna som familjen har tappat kommer hem. Kåda hämtar kassen och lägger handsken i husses hand. Sedan dyker Echo ner i kassen och kastar ut resten,
 * och var sak landar precis där den hör hemma. Allt räknas i rummets mått och ut ur tiden, så att scenen kan hoppa vart som helst.
 */
const V = THREE.Vector3, { sin, cos, abs, max, min, exp } = Math;
/** När Kåda springer och hämtar kassen, när handsken byter ägare, när Echo dyker och tittar upp, och när varje sak kastas och landar. */
export const HEM = {
  ut: 11.05, in: 12.3, framme: 13.62, tar: 14.05, ger: 14.85, pahand: 15.25, dyk: 15.35, i: 15.75, tittar: 22.35,
  kast: { stovel: [16.05, 16.7], mossa: [16.95, 17.6], paraply: [17.95, 18.5], halsduk: [19.0, 19.55], mugg: [19.95, 20.5], brillor: [20.75, 21.3], hatt: [21.55, 22.15] },
  stamp: 17, knuff: 17.98, fall: 18.72, torr: 19.05, klapp: 22.6, slut: 24,
} as const;
// ---------- Hundarna ----------
export interface Hundlage { x: number; y: number; z: number; v: number; res: number; sitt: number; dyk: number; nick: number; titt: number }
const HAL: Hundlage = { x: 0, y: 0, z: 0, v: 0, res: 0, sitt: 0, dyk: 0, nick: 0, titt: 0 };
type A = readonly Andring<Hundlage>[];
/** Vägen Kåda drar kassen: in förbi kameran, i en båge och fram till familjen. */
const SLAPVAG = new THREE.CatmullRomCurve3([[3.4, -2.6], [2.3, -4.6], [0.9, -6.5], [-0.65, -7.55], [-1.1, -8.55]].map(([x, z]) => new V(x, 0, z)), false, 'centripetal'), SLAP = 1.62;
const L = SLAPVAG.getLength();
/** Kassen vänder bredsidan mot den som drar, som när man håller i handtagen. När hon har släppt svänger den rätt. */
const VRID = (s: number) => { const a = SLAPVAG.getPointAt(klam(s / L)), b = SLAPVAG.getPointAt(klam((s + SLAP) / L)); return Math.atan2(b.x - a.x, b.z - a.z) + P / 2; }, STAR = -0.1;
/** Åt vilket håll kassens långsida pekar när den står stilla. Där får en liten hund plats på längden. */
const LANGS = P / 2 - STAR;
/** Var kassen står när den är framme. */
export const KASSEN: P3 = (() => { const p = SLAPVAG.getPointAt((L - SLAP) / L); return [p.x, 0, p.z]; })();
const slapet = (t: number) => { const f = mjuk(t, HEM.in, HEM.framme) * 0.55 + klam((t - HEM.in) / (HEM.framme - HEM.in)) * 0.45; return SLAP + (L - SLAP) * f; };
/** När Kåda skuttar över husses ben. */
const SKUTT = [HEM.pahand + 0.05, HEM.pahand + 0.5] as const;
const KADA: Hundlage = { ...HAL, x: 1.42, z: -8.87, v: P / 2 - 0.1, res: 0.95 };
const KADA_GOR: A = [
  [10.95, 0.35, { res: 0, x: 1.05, z: -8.75 }], [HEM.ut + 0.1, 0.35, { v: 0.35 }], [HEM.ut + 0.2, 0.95, { x: 2.5, z: -3 }],
  // Från det att hon är framme med kassen: hon vänder om (se `hundens`), tar handsken och går till husse.
  [HEM.framme, 1e-3, { x: 0.35, z: -8.15, v: 5.71 }], [HEM.tar - 0.2, 0.2, { nick: 0.35 }], [HEM.tar + 0.02, 0.2, { nick: -0.1 }], [HEM.tar + 0.08, 0.55, { v: 8.05, x: 0.15, z: -8.65 }], [HEM.ger - 0.25, 0.25, { nick: 0.12 }], [HEM.ger + 0.12, 0.3, { nick: -0.2 }],
  // Sedan skuttar hon över husses ben, vänder sig om och sätter sig bredvid honom med nosen mot kassen.
  [SKUTT[0], SKUTT[1] - SKUTT[0], { x: 0.86, z: -9.95, v: 8.9 }], [SKUTT[1] - 0.06, 0.5, { v: 5.95 + 2 * P }], [SKUTT[1] + 0.36, 0.3, { sitt: 1 }],
];
const ECHO: Hundlage = { ...HAL, x: -1.46, y: 0.36, z: -9.08, v: P + 1.05, res: 0.98 };
const ECHO_GOR: A = [
  [11.2, 0.4, { res: 0, y: 0, x: -1.0, z: -8.35, v: 6.75 }], [11.7, 0.4, { sitt: 1 }], [12.8, 0.4, { sitt: 0, x: -1.95, z: -7.6, v: 7.1 }], [HEM.framme + 0.3, 0.3, { v: 7.65 }],
  [HEM.dyk, HEM.i - HEM.dyk, { x: KASSEN[0], z: KASSEN[2], v: 2 * P + LANGS, dyk: 1 }], [HEM.tittar + 0.44 * 0.42 - 0.02, 0.02, { v: 2 * P + 0.12 }],
];
/** Var hunden är och hur den står. `gang` är farten den springer i, för benen. */
export function hundens(t: number, stor: boolean): Hundlage & { gang: number } {
  const vid = (q: number): Hundlage => {
    if (stor && q > HEM.in - 0.02 && q < HEM.framme) { const s = slapet(q) / L, p = SLAPVAG.getPointAt(min(1, s)), d = SLAPVAG.getTangentAt(min(1, s)); return { ...HAL, x: p.x, z: p.z, v: Math.atan2(d.x, d.z) + 2 * P }; }
    const s = stallning(stor ? KADA : ECHO, stor ? KADA_GOR : ECHO_GOR, q);
    if (stor && q >= HEM.framme) {
      // Därifrån hon stannade med kassen.
      const p = SLAPVAG.getPointAt(1), d = SLAPVAG.getTangentAt(1), v0 = Math.atan2(d.x, d.z) + 2 * P, f = mjuk(q, HEM.framme + 0.02, HEM.framme + 0.42);
      if (f < 1) return { ...s, x: p.x + (s.x - p.x) * f, z: p.z + (s.z - p.z) * f - 0.3 * sin(f * P), v: v0 + (s.v - v0) * f };
    }
    return s;
  };
  const a = vid(t), b = vid(t + 0.03);
  let y = a.y;
  if (stor) { const f = klam((t - SKUTT[0]) / (SKUTT[1] - SKUTT[0])); y += 4 * 0.75 * f * (1 - f); }
  else {
    // Skutten ner ur famnen och ner i kassen.
    const ner = klam((t - 11.2) / 0.4), dyk = klam((t - HEM.dyk) / (HEM.i - HEM.dyk));
    y += 0.9 * ner * (1 - ner) + 4 * 1.15 * dyk * (1 - dyk);
  }
  return { ...a, y, gang: min(1, Math.hypot(b.x - a.x, b.z - a.z) / 0.03 / 6.5) };
}
/** Så länge tar det för Echo att vända sig i kassen, och när han är helt nere. */
const VANDER = 0.44, NERE = 0.42;
/** Hunden med huvudet nere i kassen: rumpan upp, bakbenen sparkar och svansen viftar. Till sist dyker han ner helt, vänder där inget syns och tittar upp på rätt håll. */
export function iKassen(h: Pick<Hund, 'f'>, t: number, dyk: number, skala: number) {
  const { f } = h, vand = klam((t - HEM.tittar) / VANDER), upp = vand >= NERE, ner = upp ? 0 : dyk, gung = sin(t * 13) * 0.05;
  const djupt = upp ? 1 - mjuk(vand, NERE, 1) : mjuk(vand, 0, NERE);
  // Öronen ligger ihopvikta så länge huvudet är där nere, annars går de genom tyget.
  for (const { m } of f.oron) m.scale.setScalar(1 - 0.8 * Math.max(ner, dyk * djupt));
  if (dyk <= 0.001) return;
  const v = f.g.rotation.y, langs = (upp ? 0.35 * (1 - djupt) ** 2 : -0.45 * ner) * skala;
  f.g.position.x += sin(v) * langs;
  f.g.position.z += cos(v) * langs;
  f.g.position.y -= 1.25 * djupt * skala;
  if (upp) {
    // Upp igen på rätt håll: tassarna på kanten och huvudet över den, med en liten studs.
    f.g.position.y += (0.27 + 0.2 * max(0, sin(klam((vand - 0.7) / 0.6) * P)) + 0.012 * sin(t * 3)) * skala;
    // Tassarna är inne vid magen tills han är över kanten.
    resSig(h, 1.2, 0.62 - 1.1 * Math.min(1, djupt * 2), 0.35 * (1 - djupt));
    f.huvud.rotation.x += 0.98;
    f.svans.rotation.y += sin(t * 18) * 0.6;
    return;
  }
  f.g.rotation.x = (1.45 + gung) * ner;
  f.g.position.y += 1.05 * ner * skala;
  // Bakbenen sparkar uppåt, så att tassarna går fria från kanten.
  for (const { m, fram, sida } of f.ben) m.rotation.x = fram > 0 ? 1.1 * ner : (1.05 + 0.5 * sin(t * 15 + sida * 1.6)) * ner;
  f.svans.rotation.y += sin(t * 20) * 0.7 * ner;
}

// ---------- Sakerna ----------
const Q = THREE.Quaternion, M4 = THREE.Matrix4;
const lokal = (p: P3, r: P3 = [0, 0, 0], s = 1) => matris({ p, r, s });
const stuka = (t: number, kraft: number, fart = 24) => (t < 0 ? 0 : kraft * exp(-t * 8) * cos(t * fart));
/** Här står paraplyet nästan rakt upp i kassens bakre hörn, så att kryckan aldrig skymmer någons ansikte eller mattes passerkort. */
const RAKT: Stalle = { p: [-0.4, 0.62, -0.2], r: [P - 0.1, 0, -0.2], s: 0.86 };
/** Paraplyets mitt, räknat från toppen. */
const MITTEN = new V(0, -0.95, 0);
export class Hemlamning {
  readonly rigg = new THREE.Group();
  readonly kasse = new THREE.Group();
  readonly saker: Record<Sak, THREE.Group>;
  readonly paraply = new Paraply();
  readonly paHalsen = new THREE.Group();
  constructor() {
    this.kasse.add(kassen());
    this.saker = Object.fromEntries(SAKERNA.map((n) => { const o = new THREE.Group(); o.add(n === 'paraply' ? this.paraply.g : FORM[n]()); return [n, o]; })) as Record<Sak, THREE.Group>;
    this.paHalsen.add(halsduken());
    this.paraply.oppna(0);
    // Duken har två sidor nära varandra och får inte göras enklare.
    this.paraply.g.traverse((q) => (q.userData.hel = true));
    // Hemma i bilen syns bara det som de har på sig.
    for (const o of [this.kasse, ...SAKERNA.filter((n) => !PASIG.includes(n)).map((n) => this.saker[n])]) o.userData.goms = true;
    this.rigg.add(this.kasse, this.paHalsen, ...Object.values(this.saker));
  }
  /** Var svansen håller i kassen, i rummets mått. */
  get handtag(): P3 { const p = new V(0, KASSE.grepp, 0).applyMatrix4(this.kasse.matrix); return [p.x, p.y, p.z]; }

  rita(t: number, fam: Familjen, nosen: (p: P3) => THREE.Vector3) {
    const { kasse, saker, rigg } = this, rum = rigg.parent!, visas = t > HEM.in - 0.05;
    rigg.visible = visas;
    if (!visas) return;
    // ---------- Kassen ----------
    const s = slapet(min(t, HEM.framme)) - SLAP, p = SLAPVAG.getPointAt(klam(s / L)), fart = (slapet(t + 0.02) - slapet(t)) / 0.02;
    const landar = Object.values(HEM.kast).reduce((q, [a]) => q + stuka(t - a, 0.14), 0) + stuka(t - HEM.i, 0.24) + stuka(t - HEM.tittar, -0.12) + stuka(t - HEM.framme, 0.08), krafs = t > HEM.i && t < HEM.tittar ? sin(t * 17) * 0.035 : 0;
    kasse.position.set(p.x, abs(sin(s * 5)) * 0.03 * min(1, fart), p.z);
    kasse.rotation.set(0, blanda(VRID(s), STAR, mjuk(t, HEM.framme + 0.12, HEM.framme + 0.6)), krafs + 0.06 * sin(s * 4) * min(1, fart * 0.5));
    // Tyget buktar ut runt Echo när han är i.
    const mage = mjuk(t, HEM.i - 0.16, HEM.i + 0.02);
    kasse.scale.set(1 + landar * 0.4 + 0.05 * mage, 1 - landar, 1 + landar * 0.4 + 0.26 * mage);
    kasse.updateMatrix();
    rum.updateWorldMatrix(true, false);
    const hem = new M4().copy(rum.matrixWorld).invert(), till = (o: THREE.Object3D, m: THREE.Matrix4) => { o.updateWorldMatrix(true, false); return new M4().multiplyMatrices(hem, o.matrixWorld).multiply(m); };
    const H = fam.husse.p;
    // ---------- Var varje sak hör hemma ----------
    const knuffad = mjuk(t, HEM.knuff, HEM.knuff + 0.25);
    const mal: Record<Sak, () => THREE.Matrix4> = {
      stovel: () => till(H.vader[1], lokal([0, -0.785, -0.09], [0, 0, 0], 0.8)),
      // Mössan landar långt ner över ögonen, och husse knuffar upp den.
      mossa: () => till(H.huvud, lokal([0, 0.3 + 0.14 * knuffad, 0.02 - 0.05 * knuffad], [0.16 - 0.32 * knuffad, 0, 0.07 * (1 - knuffad)], 1)),
      handske: () => till(H.underarmar[1], lokal([-0.02, -0.5, 0.05], [P, 0, 0], 1)),
      halsduk: () => till(H.over, lokal([0, 1.36, 0.05], [0, 0, 0], 1)),
      mugg: () => { const h = fam.husse.hand(1, rum); return new M4().compose(new V(h.x - 0.12, h.y - 0.3, h.z + 0.1), new Q().setFromEuler(new THREE.Euler(0, 2.6, 0)), new V(1, 1, 1)); },
      paraply: () => { const h = fam.matte.hand(1, rum), lut = -0.16; return new M4().compose(new V(h.x + sin(-lut) * 1.55, h.y + cos(lut) * 1.55, h.z), new Q().setFromEuler(new THREE.Euler(0.12, 0.4, lut)), new V(0.94, 0.94, 0.94)); },
      brillor: () => till(fam.matte.p.huvud, lokal(PA_MATTE.plats, PA_MATTE.vrid)),
      hatt: () => till(fam.barnet.p.huvud, lokal(PA_BARNET.plats, PA_BARNET.vrid)),
    };
    const a = new V(), b = new V(), qa = new Q(), qb = new Q(), sa = new V(), sb = new V();
    for (const namn of SAKERNA) {
      const o = saker[namn], i = new M4().multiplyMatrices(kasse.matrix, matris(this.packad(namn, t)));
      o.visible = !(namn === 'halsduk' && t > HEM.kast.halsduk[1]);
      if (namn === 'handske') {
        // Kåda tar den försiktigt i munnen och lägger den i handen.
        const mun = nosen([0.02, 0.98, 0.86]), v = hundens(t, true).v, munnen = new M4().compose(mun, new Q().setFromEuler(new THREE.Euler(P / 2 - 0.25, v, 0, 'YXZ')), new V(1, 1, 1));
        this.mellan(o, i, munnen, mjuk(t, HEM.tar - 0.06, HEM.tar + 0.1), a, b, qa, qb, sa, sb);
        if (t > HEM.ger) { o.updateMatrix(); this.mellan(o, o.matrix.clone(), mal.handske(), mjuk(t, HEM.ger, HEM.pahand), a, b, qa, qb, sa, sb); }
        continue;
      }
      const [t0, t1] = HEM.kast[namn], f = klam((t - t0) / (t1 - t0)), slut = f > 0 ? mal[namn]() : i;
      this.mellan(o, i, slut, f, a, b, qa, qb, sa, sb);
      if (f <= 0) continue;
      const nr = Object.keys(HEM.kast).indexOf(namn), hojd = 4 * [1.5, 1.35, 1.1, 1.3, 1.2, 0.9, 1.3][nr] * f * (1 - f);
      o.position.y += hojd;
      if (namn === 'paraply') {
        // Det är långt. Därför vänder det sig ett halvt varv runt sin mitt, med handtaget ner i handen, och sveper aldrig förbi någons ansikte.
        a.copy(MITTEN).applyMatrix4(i).lerp(b.copy(MITTEN).applyMatrix4(slut), f).y += hojd;
        o.position.copy(a).sub(b.copy(MITTEN).multiply(o.scale).applyQuaternion(o.quaternion));
      } else if (f < 1) o.quaternion.premultiply(new Q().setFromAxisAngle(new V(0.3, namn === 'halsduk' ? 1 : 0.2, 1).normalize(), (nr % 2 ? 1 : -1) * 2 * P * (1 - mjuk(f, 0, 1))));
      // En liten stuk när den landar.
      const ned = stuka(t - t1, 0.16);
      o.scale.x *= 1 + ned * 0.5; o.scale.z *= 1 + ned * 0.5; o.scale.y *= 1 - ned;
    }
    this.paraply.oppna(max(0, mjuk(t, HEM.fall - 0.06, HEM.fall + 0.1) + stuka(t - HEM.fall - 0.1, 0.14, 19)));
    // Halsduken snurrar runt halsen och sluter sig om den.
    const runt = t - HEM.kast.halsduk[1];
    this.paHalsen.visible = runt > 0;
    if (runt > 0) {
      mal.halsduk().decompose(this.paHalsen.position, this.paHalsen.quaternion, sa);
      this.paHalsen.quaternion.multiply(qa.setFromAxisAngle(new V(0, 1, 0), (1 - mjuk(runt, 0, 0.42)) * -2.6 * P));
      this.paHalsen.scale.setScalar(1 + 0.45 * (1 - mjuk(runt, 0, 0.42)) + stuka(runt - 0.42, 0.07));
    }
    // Den som ännu inte har fått sin sak på plats har den gamla ställningen kvar.
    fam.h.strumpa.visible = t < HEM.kast.stovel[1];
    fam.h.lugg.visible = t < HEM.kast.mossa[1] - 0.04;
  }
  /** På väg hem har husse mössan och halsduken på sig, matte solglasögonen och barnet solhatten. Resten ligger i bagaget. */
  iBilen(fam: Familjen) {
    const { rigg, saker, kasse, paHalsen } = this, rum = rigg.parent!, H = fam.husse.p;
    rigg.visible = true;
    kasse.visible = false;
    for (const namn of SAKERNA) saker[namn].visible = PASIG.includes(namn);
    paHalsen.visible = true;
    rum.updateWorldMatrix(true, false);
    const hem = new M4().copy(rum.matrixWorld).invert(), pa = (o: THREE.Object3D, p: THREE.Object3D, m: THREE.Matrix4) => { p.updateWorldMatrix(true, false); new M4().multiplyMatrices(hem, p.matrixWorld).multiply(m).decompose(o.position, o.quaternion, o.scale); };
    pa(saker.mossa, H.huvud, lokal([0, 0.44, -0.03], [-0.16, 0, 0]));
    pa(saker.brillor, fam.matte.p.huvud, lokal(PA_MATTE.plats, PA_MATTE.vrid));
    pa(saker.hatt, fam.barnet.p.huvud, lokal(PA_BARNET.plats, PA_BARNET.vrid));
    pa(paHalsen, H.over, lokal([0, 1.36, 0.05]));
  }
  /** Sakerna sjunker ner lite när Echo dyker, så att han får plats. */
  private packad(namn: Sak, t: number): Stalle {
    const under = namn === 'brillor' || namn === 'hatt', q = under ? UNDERST[namn] : namn === 'paraply' ? RAKT : PACKAD[namn], ner = mjuk(t, HEM.dyk + 0.1, HEM.i) * (under ? 0.1 : 0.32);
    return { p: [q.p[0], q.p[1] - ner, q.p[2]], r: q.r, s: q.s };
  }
  private mellan(o: THREE.Object3D, fran: THREE.Matrix4, till: THREE.Matrix4, f: number, a: THREE.Vector3, b: THREE.Vector3, qa: THREE.Quaternion, qb: THREE.Quaternion, sa: THREE.Vector3, sb: THREE.Vector3) {
    fran.decompose(a, qa, sa);
    till.decompose(b, qb, sb);
    o.position.lerpVectors(a, b, f);
    o.quaternion.slerpQuaternions(qa, qb, f);
    o.scale.lerpVectors(sa, sb, f);
  }
  /** Svansen som håller i kassen på vägen in. */
  grepp(): Grepp { return { p: this.handtag, r: 0.12, ut: 0.36 }; }
}
