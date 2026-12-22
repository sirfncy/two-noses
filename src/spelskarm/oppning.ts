import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';
import { boll, cyl, ihop, lada, pa, piller, ring, sak } from './former';
import { figur, Rorelse } from './hund';
import { ljud } from './ljud';
import { barn, husse, matte, type Person } from './manniskor';

const P = Math.PI;
/** 0 före a, 1 efter b, mjukt däremellan. */
const mjuk = (t: number, a: number, b: number) => {
  const f = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return f * f * (3 - 2 * f);
};

const HIMMEL = new THREE.Color('#a6e3f2');
/** Hundluckan: hålets bredd och höjd. Kåda ska få plats med öronen. */
const LUCKA = { b: 1.7, h: 2 };
/** Vägen ut: en i taget mitt genom dörröppningen, och sedan sida vid sida på gången. */
interface Vag { kurva: THREE.CatmullRomCurve3; langd: number; fran: number; till: number; sida: 1 | -1 }
const vag = (fran: number, till: number, sida: 1 | -1, ...p: [number, number][]): Vag => {
  const kurva = new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  return { kurva, langd: kurva.getLength(), fran, till, sida };
};
const UT = {
  husse: vag(6.2, 8.9, 1, [-0.85, -0.75], [-0.28, -1.65], [0, -2.7], [-0.02, -4.7], [-0.5, -6.6]),
  barn: vag(7.1, 9.5, 1, [-0.62, 1.2], [-0.42, -0.3], [-0.2, -1.8], [-0.1, -3], [-0.25, -4.4], [-0.62, -5.35]),
  matte: vag(8.3, 10.6, -1, [0.8, -0.3], [0.4, -1.8], [0.25, -3.2], [0.36, -4.4], [0.72, -5.3]),
};
/** Vem som klappar en hund, pratar, lyssnar och när. Barnet är litet: tar tätare steg och springer med armarna ut. */
interface Roll { pat: number; vrid: number; talar: [number, number]; lyssnar: [number, number]; vinkarm: 0 | 1; barn?: boolean }
const ROLL: Record<keyof typeof UT, Roll> = {
  husse: { pat: 1, vrid: 0.55, talar: [1.6, 3.1], lyssnar: [4, 6], vinkarm: 0 },
  barn: { pat: 3.4, vrid: 1.25, talar: [5.6, 6.9], lyssnar: [0, 0], vinkarm: 0, barn: true },
  matte: { pat: 3.6, vrid: 0.55, talar: [4.2, 6.3], lyssnar: [1.5, 3.3], vinkarm: 1 },
};
/** Så långt före den första rörelsen bilden börjar tona fram, i sekunder. */
const FORE = 1.4;
/** Allt efter att den sista har gått ut räknas från den här tiden, i sekunder. */
const EFTER = 0.8;

/** När hunden springer iväg mot luckan, i sekunder: Kåda först. */
const IVAG = [17.1, 16.4];
/** När kameran lämnar hallen och när den är på sin plats i spelet, i sekunder. */
const AKER = [20.4, 25];
/** Var hallens golv ligger i trädgården. Dörren hamnar 20 meter bakom hundarna, mitt på gången. */
const PLATS = new THREE.Vector3(-0.69, 0.1, 27.95);
/**
 * Öppningen, 27 sekunder: husse, matte och barnet går ut och stänger dörren. Hundarna lägger sig en stund, reser sig och springer ut genom luckan.
 * Hallen ligger tom en stund medan luckan gungar klart. Sedan åker kameran ut samma väg och vidare till sin plats i spelet, utan klipp:
 * genom luckan syns den riktiga trädgården, se `flyg` och `Vy.rita`.
 */
export class Oppning {
  static readonly langd = AKER[1] + EFTER;
  static readonly efter = EFTER;
  readonly scen = new THREE.Scene();
  readonly kam = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  t = -FORE;
  readonly dorr = new THREE.Group();
  readonly lucka: THREE.Group;
  private sving = { v: 0, fart: 0 };
  private bil;
  readonly hundar;
  readonly husse: Person;
  readonly matte: Person;
  readonly barn: Person;
  private gjort = new Set<string>();
  /** Hallens ljus, se `kvall` i former.ts. */
  readonly ljus = { morkt: 0, dorr: 1 };
  /** Där kameran stod när den började åka. */
  private stod = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  /** Hallens egen trädgård, som byts mot den riktiga när luckan har stängts. */
  private readonly ute = new THREE.Group();

  constructor(karaktarer: readonly [Karaktar, Karaktar]) {
    const s = this.scen;
    s.background = HIMMEL;
    s.add(new THREE.HemisphereLight('#ffffff', '#d9b58c', 1.8));
    const sol = new THREE.DirectionalLight('#fff0d6', 2);
    sol.position.set(4, 9, 7);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    sol.shadow.bias = -0.001;
    Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
    s.add(sol);
    // Hallen: smörgula väggar, tegelröd matta, turkos list. Dörröppningen är 2,4 bred och 4,6 hög.
    const vagg = '#ffe08f', list = '#1f7f8c';
    const hall = sak(ihop([
      pa(lada(18, 0.3, 12, '#c98f56'), 0, -0.15, 1.6), ...Array.from({ length: 11 }, (_, i) => pa(lada(18, 0.02, 0.05, '#a5703c'), 0, 0.005, -3.4 + i)),
      pa(lada(7.8, 8, 0.3, vagg), -5.1, 4, -4), pa(lada(7.8, 8, 0.3, vagg), 5.1, 4, -4), pa(lada(2.4, 3.4, 0.3, vagg), 0, 6.3, -4),
      pa(lada(0.3, 8, 11, '#fbd273'), -8.6, 4, 1.4), pa(lada(0.3, 8, 11, '#fbd273'), 8.6, 4, 1.4),
      pa(lada(7.8, 0.4, 0.1, list), -5.1, 0.2, -3.8), pa(lada(7.8, 0.4, 0.1, list), 5.1, 0.2, -3.8),
      ...[-1.32, 1.32].map((x) => pa(lada(0.24, 4.8, 0.5, list), x, 2.4, -3.95)), pa(lada(2.9, 0.26, 0.5, list), 0, 4.7, -3.95),
      pa(cyl(2.5, 2.5, 0.04, '#d8452f', 40), 0, 0.03, 1, [0, 0, 0], [1.3, 1, 0.8]), pa(cyl(2, 2, 0.05, '#f0745b', 40), 0, 0.03, 1, [0, 0, 0], [1.3, 1, 0.8]),
    ]), 0);
    // Väggarna kastar ingen skugga: hallen ska vara ljus och solen ska nå trädgården utanför.
    hall.children[0].castShadow = false;
    s.add(hall, sak(ihop([
      // Bänken, krokarna, en tavla med ett hundben och ett fönster
      pa(lada(3, 0.2, 1.1, '#a5763f'), 4.8, 1.15, -2.9), ...[3.6, 6].map((x) => pa(lada(0.2, 1.1, 0.9, '#8a5f30'), x, 0.55, -2.9)),
      pa(lada(2.6, 0.18, 0.1, '#8a5f30'), -4.4, 3.7, -3.78), ...[-5.3, -4.4, -3.5].map((x) => pa(boll(0.13, '#ffc933', 8), x, 3.6, -3.65)),
      pa(piller(0.35, 1.1, '#1f7f8c'), -5.3, 2.8, -3.6, [0, 0, 0], [1, 1, 0.4]),
      pa(lada(1.9, 1.5, 0.1, '#8a5f30'), 5, 3.9, -3.8), pa(lada(1.6, 1.2, 0.1, '#fffaf0'), 5, 3.9, -3.76), pa(piller(0.12, 0.6, '#f2a91e'), 5, 3.9, -3.68, [0, 0, P / 2]), ...[[-0.38, 0.13], [-0.38, -0.13], [0.38, 0.13], [0.38, -0.13]].map(([x, y]) => pa(boll(0.17, '#f2a91e', 8), 5 + x, 3.9 + y, -3.68)),
    ]), 0.03));
    // Trädgården och bilen utanför
    s.add(this.ute);
    this.ute.add(sak(ihop([pa(lada(70, 0.2, 40, '#98d65c'), 0, -0.25, -24.2), pa(lada(3, 0.05, 20, '#ecd9ad'), 0, -0.12, -14), ...Array.from({ length: 12 }, (_, i) => pa(boll(2.6, i % 2 ? '#6fc045' : '#4da63a', 10), -22 + i * 4, 1, -34 - (i % 3) * 2))]), 0));
    this.bil = sak(ihop([pa(lada(4.4, 1.1, 2, '#e8453c'), 0, 0.95, 0), pa(lada(2.4, 0.95, 1.8, '#e8453c'), -0.2, 1.9, 0), pa(lada(2.1, 0.65, 1.86, '#d6f7ff'), -0.2, 1.95, 0), ...[-1.3, 1.3].flatMap((x) => [-1, 1].map((z) => pa(cyl(0.48, 0.48, 0.3, '#2b2229', 16), x, 0.45, z, [P / 2, 0, 0]))), pa(boll(0.2, '#fff2c4', 8), 2.2, 1, 0.65)]));
    this.ute.add(this.bil);
    // Dörren svänger på gångjärnen till vänster. Nere sitter hundluckan.
    this.dorr.position.set(-1.2, 0, -3.95);
    this.dorr.add(sak(ihop([
      pa(lada(2.4, 4.6 - LUCKA.h, 0.16, '#d8452f'), 1.2, (4.6 + LUCKA.h) / 2, 0), ...[0, 1].map((k) => pa(lada(1.2 - LUCKA.b / 2, LUCKA.h + 0.1, 0.16, '#d8452f'), k ? 1.8 + LUCKA.b / 4 : 0.6 - LUCKA.b / 4, LUCKA.h / 2, 0)),
      pa(lada(1.3, 0.62, 0.2, '#f0745b'), 1.2, 2.6, 0), pa(cyl(0.45, 0.45, 0.22, '#d6f7ff', 24), 1.2, 3.65, 0, [P / 2, 0, 0]), pa(ring(0.47, 0.07, '#ffc933'), 1.2, 3.65, 0.1), pa(boll(0.14, '#ffc933', 10), 2.15, 2.3, 0.16),
    ]), 0.03));
    this.lucka = new THREE.Group();
    // En tass på luckan visar vems dörr det är.
    this.lucka.add(sak(ihop([pa(lada(LUCKA.b - 0.08, LUCKA.h - 0.08, 0.08, '#ffc933'), 0, -LUCKA.h / 2 + 0.02, 0), ...[-1, 1].flatMap((s) => [pa(boll(0.2, '#d8892b', 14), 0, -1.08, s * 0.045, [0, 0, 0], [1.25, 1, 0.12]), ...[[-0.3, 0.2], [-0.11, 0.36], [0.11, 0.36], [0.3, 0.2]].map(([x, y]) => pa(boll(0.1, '#d8892b', 10), x, y - 1.06, s * 0.045, [0, 0, 0], [0.85, 1.1, 0.2]))])]), 0.025));
    this.lucka.position.set(1.2, LUCKA.h, 0);
    this.dorr.add(this.lucka);
    s.add(this.dorr);
    this.husse = husse();
    this.matte = matte();
    this.barn = barn();
    s.add(this.husse.g, this.matte.g, this.barn.g);
    this.hundar = karaktarer.map((k, i) => {
      const f = figur(k);
      f.g.scale.setScalar(1.15);
      s.add(f.g);
      const ror = new Rorelse(f, k.ansikte.oron === 'hangande', i);
      ror.tass = (styrka) => ljud.tass('tra', k.storlek === 'liten', styrka);
      return { f, ror };
    });
  }

  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    f();
  }
  /** Luckan hänger i överkanten. En hund trycker upp den framför sig, den vilar mot ryggen och gungar igen efteråt. */
  private gunga(dt: number) {
    const s = this.sving, p = new THREE.Vector3(), zd = this.dorr.position.z;
    let minst = -9;
    for (const { f } of this.hundar) {
      if (!f.g.visible || Math.abs(f.g.position.z - zd) > LUCKA.h + 1.6) continue;
      f.g.updateWorldMatrix(true, true);
      f.g.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.userData.kontur || o.userData.litet) return;
        const a = o.geometry.attributes.position;
        for (let i = 0; i < a.count; i += 5) {
          p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
          const ut = zd - p.z, ner = LUCKA.h - p.y, avst = Math.hypot(ut, ner);
          if (avst < LUCKA.h + 0.1) minst = Math.max(minst, Math.atan2(ut, ner) + 0.12 / Math.max(0.35, avst));
        }
      });
    }
    for (let kvar = Math.min(dt, 0.1); kvar > 0; kvar -= 1 / 120) {
      const h = Math.min(kvar, 1 / 120);
      s.fart += (-34 * Math.sin(s.v) - 2.6 * s.fart) * h;
      s.v += s.fart * h;
    }
    // Luckan svänger upp för kameran i god tid och hålls öppen medan den åker igenom.
    if (this.flyger) minst = Math.max(minst, 1.47 * mjuk(zd - this.kam.position.z, -7.2, -3));
    if (s.v < minst) {
      s.fart = Math.max(s.fart, 0);
      s.v = minst;
    }
    this.lucka.rotation.x = s.v;
  }
  /** Sekunder tills spelet tar över. */
  get kvar() {
    return Oppning.langd - this.t;
  }
  get slut() {
    return this.t >= Oppning.langd;
  }
  get flyger() {
    return this.t >= AKER[0] + EFTER;
  }
  /** Med stängd lucka syns inget av trädgården, och då behöver den inte ritas. */
  get stangd() {
    return this.lucka.rotation.x < 0.01;
  }
  /** Så länge kameran inte är förbi luckan ritas hallen ovanpå trädgården. */
  get inne() {
    return this.kam.position.z > this.dorr.position.z - LUCKA.h - 0.3;
  }

  /**
   * Flyttar spelets kamera från dess vanliga plats till rätt punkt på vägen ut ur hallen. Hallens kamera följer med, så att bilderna passar ihop.
   * Vägen går från där kameran stod, lågt genom luckan och sedan upp till platsen bakom hundarna, i en enda mjuk rörelse.
   */
  flyg(kam: THREE.PerspectiveCamera) {
    const f = Math.min(1, (this.t - EFTER - AKER[0]) / (AKER[1] - AKER[0])), s = f * f * (3 - 2 * f), zd = this.dorr.position.z;
    const hem = kam.quaternion.clone(), fram = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.02);
    const iDorren = new THREE.Vector3(0, 1.02, zd).add(PLATS);
    const vagen = new THREE.CatmullRomCurve3([this.stod.p.clone().add(PLATS), iDorren, new THREE.Vector3(0, 1.15, zd - 2.6).add(PLATS), kam.position.clone()], false, 'centripetal');
    const vid = this.stod.p.clone().add(PLATS).distanceTo(iDorren) / vagen.getLength();
    kam.position.copy(vagen.getPointAt(s));
    kam.quaternion.copy(this.stod.q).slerp(fram, mjuk(s, 0, vid)).slerp(hem, mjuk(s, vid, 1));
    kam.updateMatrixWorld();
    this.ute.visible = this.stangd;
    this.scen.background = this.stangd ? HIMMEL : null;
    this.kam.position.copy(kam.position).sub(PLATS);
    this.kam.quaternion.copy(kam.quaternion);
  }

  steg(dt: number, bredd: number, hojd: number) {
    const t = (this.t += dt), d = t - EFTER, { husse, matte, barn } = this;
    const ut = mjuk(d, 10.3, 11.3);
    // De klappar hundarna, pratar, går ut en i taget, vänder sig om och vinkar. Sedan stängs dörren.
    const satt = (p: Person, v: Vag, { pat, vrid, talar, lyssnar, vinkarm, barn: liten }: Roll) => {
      const gick = mjuk(t, v.fran, v.till), i = gick > 0 && gick < 1 ? Math.min(1, (t - v.fran) * 3, (v.till - t) * 3) : 0, steg = gick * v.langd * (liten ? 6.5 : 3.6);
      const { x, z } = v.kurva.getPointAt(gick), r = v.kurva.getTangentAt(gick), si = v.sida;
      // Vänder sig åt samma håll hela vägen: först mot dörren, sedan ett halvt varv till.
      const mot = (((Math.atan2(r.x, r.z) * si) % (2 * P)) + 2 * P) % (2 * P);
      const klapp = mjuk(t, pat, pat + 0.5) * (1 - mjuk(t, pat + 1.9, pat + 2.3)), vand = mjuk(t, v.fran - 0.45, v.fran + 0.25), om = mjuk(t, v.till - 0.2, v.till + 0.45);
      const vink = mjuk(t, v.till + 0.1, v.till + 0.5), svang = Math.sin(steg) * i, sving = Math.cos(steg) * i;
      const prat = mjuk(t, talar[0], talar[0] + 0.25) * (1 - mjuk(t, talar[1] - 0.25, talar[1])), hor = mjuk(t, lyssnar[0], lyssnar[0] + 0.5) * (1 - mjuk(t, lyssnar[1] - 0.4, lyssnar[1]));
      // Tyngden flyttas från fot till fot när de står still, och de andas.
      const vikt = Math.sin(t * 1.15 + si) * (1 - i) * (1 - klapp * 0.7), andas = Math.sin(t * 2.1 + si), kna = p.vader.length ? klapp : 0;
      // Barnet studsar av iver när det inte klappar eller går.
      const iver = liten ? (1 - klapp) * (1 - i) * mjuk(Math.sin(t * 1.7 + 0.4), -0.2, 0.5) : 0, studs = Math.abs(Math.sin(t * 6.5)) * iver;
      p.g.position.set(x, Math.abs(sving) * 0.07 - kna * 0.09 + studs * 0.13, z);
      p.g.rotation.set(0, si * (vand * (mot + (2 * P - mot) * om) - klapp * vrid), vikt * 0.022 + sving * 0.028);
      p.ben.forEach((b, n) => (b.rotation.x = (n ? -1 : 1) * svang * 0.55 - kna * 0.5));
      p.vader.forEach((b, n) => (b.rotation.x = Math.max(0, (n ? 1 : -1) * sving) * 0.85 + kna * 0.85));
      p.kjol?.rotation.set(svang * 0.03, 0, sving * 0.05 + vikt * 0.035);
      // Överkroppen vrids mot benen i steget och studsar lite när de pratar eller vinkar.
      p.over.rotation.set((liten ? 0.3 : 0.62) * klapp + (liten ? 0.14 : 0.05) * i + andas * 0.012 - prat * Math.abs(Math.sin(t * 5)) * 0.04, -svang * 0.14 + vikt * 0.07, -vikt * 0.05 - sving * 0.03 + vink * (0.05 + Math.sin(t * 4.5) * 0.035) * -si);
      p.over.scale.y = 1 + andas * 0.007;
      // Huvudet: ner mot hunden, mot den som pratar med små nickar, och på sned i vinkningen.
      p.huvud.rotation.set(
        -0.2 * klapp - 0.03 * i + Math.sin(steg * 2) * 0.03 * i + (hor * Math.max(0, Math.sin(t * 5.2)) + prat * Math.sin(t * 6.3) * 0.7) * 0.11,
        si * hor * (si < 0 ? 0.26 : 0.42) + svang * 0.12 + Math.sin(t * 0.9 + si) * 0.12 * (1 - i) * (1 - hor) * (1 - klapp),
        Math.sin(t * 1.3 + si) * 0.05 + prat * Math.sin(t * 3.1) * 0.07 + vink * (0.1 + Math.sin(t * 4.5) * 0.05) * si,
      );
      p.armar.forEach((a, n) => {
        const s = n ? 1 : -1, v2 = n === vinkarm ? vink : 0, isar = liten ? i * 0.85 + studs * 0.9 : 0, klappar = n === (si > 0 ? 0 : 1), k2 = klappar ? klapp : 0, ror = (klappar ? 0 : prat) * (1 - i), fram = s * svang;
        a.rotation.set(fram * 0.55 - k2 * (0.7 + Math.sin(t * 7) * 0.08) - ror * (0.3 + Math.sin(t * 4.1) * 0.12) + vikt * 0.05, 0, s * (0.1 + Math.max(0, andas) * 0.015 + v2 * 1.7 + isar * (1 - v2) - ror * 0.03));
        // Armbågen: lätt böjd när de går, gester när de pratar, och hela underarmen i vinkningen.
        p.underarmar[n].rotation.set(-(0.14 + i * 0.28 + Math.max(0, -fram) * 0.45 + k2 * (0.3 + Math.sin(t * 7 + 0.8) * 0.24) + ror * (1.05 + Math.sin(t * 5.3) * 0.4)) * (1 - v2), 0, s * v2 * (1.1 + Math.sin(t * 9) * 0.42));
      });
      p.ogon.scale.y = ((t + 9) * 0.36 + (si > 0 ? 0.1 : 0.55)) % 1 < 0.045 ? 0.12 : 1;
      p.mun.visible = !!liten || prat > 0.5;
      p.mun.scale.y = prat > 0.5 ? 0.25 + Math.abs(Math.sin(t * 9.5)) * 0.85 : 0.75 + iver * 0.3;
    };
    satt(husse, UT.husse, ROLL.husse);
    satt(matte, UT.matte, ROLL.matte);
    satt(barn, UT.barn, ROLL.barn);
    this.dorr.rotation.y = -1.9 * (1 - ut) + Math.sin(Math.max(0, d - 11.3) * 30) * 0.012 * Math.max(0, 1 - (d - 11.3) * 3) * (d > 11.3 ? 1 : 0);
    // Lamporna dimmas sakta medan de går ut. Dagsljuset faller in genom dörren tills den stängs, och sedan genom luckan när den gungar.
    this.ljus.morkt = mjuk(t, 7.2, 13.2);
    this.ljus.dorr = Math.max(1 - ut, Math.min(1, Math.abs(this.sving.v) * 1.1));
    const ivag = Math.max(0, d - 12);
    this.bil.position.set(6.5 + ivag * ivag * 3, 0, -13);
    husse.g.visible = matte.g.visible = barn.g.visible = d < 11.7;

    // Hundarna: klappas, tittar efter dem, lägger sig ner en stund, reser sig och springer ut genom luckan.
    this.hundar.forEach(({ f, ror }, i) => {
      const x = i ? 1.95 : -1.85, iv = IVAG[i], sen = i ? 0 : 0.25;
      // De vänder sig mot varandra, lägger sig och reser sig, och vänder sig sedan mot luckan.
      const dit = mjuk(d, 11.9 + sen, 12.7 + sen), hem = mjuk(d, iv - 0.75, iv - 0.05), vrid = dit * (1 - hem);
      const ligger = mjuk(d, 12.7 + sen, 13.4 + sen) * (1 - mjuk(d, iv - 1.35, iv - 0.75));
      // En i taget, Kåda först: snett in mot mitten av luckan och sedan rakt ut.
      const l = Math.max(0, Math.min(1, (d - iv) / 1.5)), z = (q: number) => 1.4 - 10.4 * q * q * (1.5 - 0.5 * q), vagX = (q: number) => x * (1 - mjuk(-z(q), -1.2, 1.9));
      const mot = Math.atan2(vagX(l + 0.01) - vagX(l), z(l + 0.01) - z(l));
      f.g.position.set(vagX(l), 0, z(l));
      const still = P + (i ? 1 : -1) * (0.15 + vrid * 1.65);
      f.g.rotation.y = still + Math.atan2(Math.sin(mot - still), Math.cos(mot - still)) * mjuk(l, 0, 0.12);
      // De följer den som pratar med blicken och sedan dörren. Liggande tittar de sig omkring.
      const mal = !i && t > 3.2 && t < 8.6 ? barn.g.position : t < 4.1 ? husse.g.position : d < 10 ? matte.g.position : this.dorr.position;
      const upp = mal === barn.g.position ? 1.5 : d < 9.8 ? 2.6 : 1.4, dx = mal.x - f.g.position.x, dz = mal.z - f.g.position.z, v = Math.atan2(dx, dz) - f.g.rotation.y;
      const springer = l > 0 && l < 1, vander = (dit > 0 && dit < 1) || (hem > 0 && hem < 1);
      ror.steg({ fart: springer ? 1 : vander ? 0.35 : 0, ligger, titta: springer || ligger > 0.2 ? null : { sida: Math.atan2(Math.sin(v), Math.cos(v)), upp: Math.atan2(upp - 1.4, Math.hypot(dx, dz)) } }, dt);
      f.g.visible = l < 1;
    });
    // Kameran börjar nära hundarna och glider lugnt bakåt tills alla syns.
    const start = 1 - mjuk(t, -FORE, 4.4);
    // Sedan: hallen, lite närmare när hundarna vilar, och efter dem mot luckan. Den stannar en stund innan den åker ut, se flyg.
    const vila = mjuk(d, 12.2, 14.2) * (1 - mjuk(d, 15.6, 16.6)), nara = mjuk(d, 16.45, 18.25), bort = Math.max(1, 1.5 / (bredd / hojd));
    this.kam.aspect = bredd / hojd;
    if (!this.flyger) {
      this.kam.position.set(0, 3.6 - nara * 1.6 - vila * 0.5 - start * 1.1, (10 - vila * 1.6 - nara * 4.2 - start * 2.6) * bort);
      this.kam.lookAt(0, 1.9 - nara * 0.9 - vila * 0.7 - start * 0.35, -2.5 + vila * 1.5);
      this.stod.p.copy(this.kam.position);
      this.stod.q.copy(this.kam.quaternion);
    }
    this.gunga(dt);
    this.kam.clearViewOffset();
    this.kam.updateProjectionMatrix();

    this.en('husse', 1.6, () => ljud.prat(130, 7));
    this.en('matte', 4.2, () => ljud.prat(240, 11));
    this.en('barn', 5.6, () => ljud.prat(390, 6));
    [6.4, 6.9, 7.4, 7.9, 8.4, 8.8, 9.2, 9.7].forEach((s) => this.en(`steg${s}`, s, ljud.steg));
    this.en('dorr', 11.2 + EFTER, ljud.dorr);
    this.en('las', 11.45 + EFTER, ljud.las);
    this.en('bil', 12 + EFTER, ljud.bil);
    this.en('skall', 16 + EFTER, () => (ljud.skall(false), this.hundar[1].ror.skall()));
    if (this.sving.v > 0.15) this.en('lucka', 16.4 + EFTER, ljud.lucka);
    if (this.sving.v > 0.3) this.en('ut', AKER[0] + 0.3 + EFTER, ljud.lucka);
  }
  stang() {
    this.scen.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
  }
}
