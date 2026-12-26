import * as THREE from 'three';
import type { HundLage, Varld } from '../../regler/varld';
import { KABIN } from '../../regler/oken/tidsmaskin';
import { ihop, kantad, ror, sak, slapp } from '../former';
import { runt, spela } from '../inspelat';
import { akning, blanda, klam, mellan, mjuk, type Nyckel, type P3 } from '../kameravag';
import type { Bilden } from '../kapitelvy';
import { film, type Filmen } from '../kontor/film';
import { Sloja, tackt } from '../kontor/slojan';
import { akPa, Luftvag, type Akare } from '../kontor/stjarnvag';
import { packadKasse } from '../kontor/vaskan';
import { ljud, tonen } from '../ljud';
import { strackan } from '../oken/fallstjarna';
import { Kabin } from '../oken/tidsmaskin';
import { Rok } from '../rok';
import { solglasogon } from '../solglasogon';
import type { Varldsvy } from '../varldsvy';
import type { Framkomst, Utsikt } from '../vy';
import { yta } from './mark';
import { bladet, KANA, NERE, vraket } from './spillror';
import { gryning, himmel, virvel } from './stamning';

/**
 * Andra halvan av tidsresan, i kapitlets egen värld. Tidsmaskinen ramlar ur luften över en dal i gryningen. Hundarna far ut genom dörren, landar på ett jättestort blad och åker ner som på en rutschkana.
 * Maskinen slår ner bredvid, står still en stund och går sedan i bitar med ett suckande pling. Långt bort ryker vulkanen, och på en klippa står en gammal gul helikopter.
 */
const V = THREE.Vector3, P = Math.PI, { sin, max, atan2, hypot } = Math;
/** Sekunder efter klippet: när hundarna far ut, landar på bladet, är nere, när maskinen slår i, går i bitar, när de tittar på vulkanen, helikoptern syns nära, när de går till sina platser och slutet. */
export const LAND = { ut: 0.6, blad: 2.3, nere: 3.75, still: 4.35, slar: 3, pling: 5.15, bitar: 5.3, ser: 6.35, nara: 8.1, hem: 8.55, framme: 10.2, slut: 10.8 } as const;
const LUFT: P3[] = [[-2.5, 31, 43.5], [0.6, 26, 36], [5.2, 17.6, 25.6], [9.4, 10.2, 17]], NER: P3[] = [[0.7, 0.03, 5.9], [0.2, 0, 5.4], [-0.1, 0, 4.4]];
/** Vägen genom luften, nerför bladet och ut på marken. */
export const FALLET = new Luftvag([...LUFT, ...KANA, ...NER], 0.6, 0.2);
const S = (p: P3) => { let b = 0, n = 99; for (let s = 0; s < FALLET.langd; s += 0.1) { const d = FALLET.vid(s).p.distanceTo(new V(...p)); if (d < n) (n = d), (b = s); } return b; };
/** Var på vägen bladet börjar och slutar. */
export const S0 = S(KANA[0]), S1 = S(KANA[KANA.length - 1]);
const ISAR = 1.05, STOPP = S1 + 0.75, V0 = 12, V1 = (2 * S0) / (LAND.blad - LAND.ut) - V0;
/** Farten: fallet, dunsen när bladet tar emot, och sedan nerför och ut. */
const VB = (STOPP - S0 - 0.06 * V1) / (LAND.still - LAND.blad - 0.285), FARTER = [[LAND.ut, V0], [LAND.blad, V1], [LAND.blad + 0.12, VB], [LAND.still - 0.45, VB], [LAND.still, 0]] as const;
export const framkort = (t: number) => strackan(FARTER, max(LAND.ut, t));
/** Hur mycket bladet sviktar under dem just nu. */
const svikt = (t: number) => { const u = t - LAND.blad; return u < 0 ? 0 : (0.95 * Math.exp(-u * 2.4) * sin(Math.min(u * 9, P * 5)) + 0.3 * mjuk(u, 0, 0.3)) * (1 - mjuk(t, LAND.nere - 0.5, LAND.nere)); };
export function akare(t: number, stor: boolean): Akare {
  const isar = mjuk(t, LAND.ut, LAND.blad - 0.3), s = framkort(t) + 0.9 * (1 - isar) + (stor ? -ISAR : ISAR) * (0.85 + 0.15 * isar), u = klam((t - LAND.ut) / (LAND.blad - LAND.ut)), ner = mjuk(t, LAND.blad - 0.35, LAND.blad), upp = mjuk(t, LAND.still - 0.3, LAND.still + 0.05);
  return { s, sida: (stor ? -0.25 : 0.25) * (1 - ner * 0.7), hojd: 0.3 * sin(u * P), vrid: 0, tipp: (1 - ner) * (stor ? -1 : 1) * P * 2 * (1 - u), mage: stor ? 0 : ner * (1 - upp), rumpa: stor ? ner * (1 - upp) : 0 };
}
/** Maskinen: platsen och hur den har vridit sig. Den studsar en gång. */
const G = (x: number, z: number) => yta(x, z), MASKIN: Nyckel[] = [
  [0, [-1.5, 36.5, 52], [0.3, 0, 0.5]], [LAND.ut, [-2.4, 31, 43.6], [0.7, 0.5, -0.5]], [1.6, [-5, 19, 28.5], [-0.5, 1.6, 0.9]], [2.5, [-8.6, 7.4, 15.6], [0.4, 2.4, -0.6]], [LAND.slar, [NERE.x, G(NERE.x, NERE.z) + 0.02, NERE.z], [0.02, P * 2 + 0.35, 0.05]],
  [LAND.slar + 0.24, [NERE.x, G(NERE.x, NERE.z) + 0.75, NERE.z], [-0.06, P * 2 + 0.35, 0.1]], [LAND.slar + 0.5, [NERE.x, G(NERE.x, NERE.z), NERE.z], [0, P * 2 + 0.35, 0]], [20, [NERE.x, G(NERE.x, NERE.z), NERE.z], [0, P * 2 + 0.35, 0]],
];
/** Kassen kommer efter på bladet. När bladet reser sig far den i en båge över dem och landar bakom maskinen. */
const SLUNG = LAND.nere + 0.55, KASS: P3 = [-5.6, G(-5.6, 13.6), 13.6];
const KAM: Nyckel[] = [
  [0, [5, 38, 72], [-1, 27, 34]], [0.9, [5, 33, 60], [0, 22, 30]], [1.8, [2.4, 21, 38], [4, 9, 15]], [2.5, [-1, 14, 27], [4.6, 3.6, 9.6]], [3.1, [-2, 11, 23.6], [2.6, 2.6, 8.6]], [4.2, [-2.2, 7.4, 21.6], [-1.2, 1.5, 7.4]], [5.1, [-3.4, 4.6, 21], [-6.2, 1.6, 9]], [6.1, [-3.2, 4.5, 20.6], [-5.4, 1.7, 8]],
  [7, [-0.6, 5.2, 16.5], [2.2, 9.2, -30]], [20, [-0.6, 5.2, 16.5], [2.2, 9.2, -30]],
];

export class Nedslag implements Framkomst, Filmen {
  t = 0;
  fore: HundLage[];
  readonly kassen = packadKasse();
  readonly kabin = new Kabin();
  private rep = surrningen();
  private brillor = solglasogon();
  private sloja = new Sloja();
  private damm = new Rok();
  private start: HundLage[];
  private stor: 0 | 1;
  private liten: 0 | 1;
  private gjort = new Set<string>();
  private kam = new THREE.PerspectiveCamera();
  private forr: number;

  constructor(private v: Varld, private vy: Varldsvy, private skall: (hund: number) => void) {
    this.start = v.hundar.map((h) => ({ ...h }));
    this.fore = this.start;
    this.liten = v.med('skall') as 0 | 1;
    this.stor = v.med('klibb') as 0 | 1;
    this.forr = vy.rot.children.length;
    this.brillor.matrixAutoUpdate = false;
    this.kabin.g.add(this.rep);
    vy.rot.add(this.kabin.g, this.kassen, this.brillor, this.sloja.m, this.damm.m);
    vy.film = true;
    film.nu = this;
    gryning.nu = 0;
    this.steg(0);
  }
  get skylt() { return this.t >= LAND.slut - 0.9; }
  get slut() { return this.t >= LAND.slut; }
  hoppa(helt = false) {
    this.t = helt ? LAND.slut : max(this.t, LAND.hem - 0.5);
    this.steg(0);
  }
  /** Allt läggs tillbaka precis som det var. Bitarna av maskinen och bladet blir kvar. */
  stang() {
    if (film.nu === this) film.nu = null;
    gryning.nu = 1;
    virvel.prick = true;
    this.vy.film = false;
    vraket.g.visible = true;
    vraket.rita(1);
    bladet.rita(1);
    this.v.hundar.forEach((h, i) => Object.assign(h, this.start[i]));
    for (const o of this.vy.rot.children.slice(this.forr)) (o.removeFromParent(), slapp(o));
  }

  /** Från där de stannade till sin startplats, runt vattenskålen. */
  private gar(i: 0 | 1, t: number) {
    const hem = this.start[i], { p } = FALLET.vid(akare(LAND.still, i === this.stor).s), f = mjuk(t, LAND.hem, LAND.framme);
    // Skålen står mitt emellan deras platser, så den som ska längst bort springer i en båge framför den.
    const runt = Math.abs(hem.x) > 6 ? [hem.x * 0.95, 5.2] : [(p.x + hem.x) / 2, (p.z + hem.z) / 2 + 0.4], b = (a: number, c: number, e: number) => a * (1 - f) ** 2 + 2 * c * f * (1 - f) + e * f * f;
    return { x: b(p.x, runt[0], hem.x), z: b(p.z, runt[1], hem.z), y: blanda(0, hem.y, f) };
  }
  private mot(a: number, b: number, dt: number) { return a + atan2(sin(b - a), Math.cos(b - a)) * klam(dt * 9); }

  steg(dt: number) {
    const t = (this.t += dt);
    gryning.nu = mjuk(t, 1.5, 10);
    this.fore = this.v.hundar.map((h, i) => {
      const forr = { ...h }, hem = this.start[i];
      if (t < LAND.still) {
        const a = akare(t, i === this.stor), { p, fram } = FALLET.vid(a.s);
        Object.assign(h, { ombord: 'film', paMarken: true, vx: 0, vy: 0, vz: 0, x: p.x, y: p.y, z: p.z, vinkel: atan2(fram.x, fram.z) });
      } else if (t < LAND.framme) {
        const nu = this.gar(i as 0 | 1, t), sen = this.gar(i as 0 | 1, t + 1 / 60), vx = (sen.x - nu.x) * 60, vz = (sen.z - nu.z) * 60;
        // Först vänder de sig mot maskinen, och sedan mot vulkanen.
        const mal = t < LAND.ser - 0.2 ? atan2(NERE.x - nu.x, NERE.z - nu.z) + (i === this.stor ? 0.5 : -0.1) : t < LAND.hem ? P - 0.12 : hypot(vx, vz) > 0.6 ? atan2(vx, vz) : hem.vinkel;
        Object.assign(h, { ombord: '', paMarken: true, x: nu.x, y: nu.y, z: nu.z, vx, vz, vy: 0, vinkel: this.mot(h.vinkel, mal, dt) });
      } else Object.assign(h, hem, { ombord: '', antalFormaga: h.antalFormaga, vinkel: this.mot(h.vinkel, hem.vinkel, dt * 1.6) });
      return forr;
    });
    this.vy.film = t < LAND.framme;
    this.ljuden(t);
  }

  flyg(kam: THREE.PerspectiveCamera): Utsikt {
    const t = this.t, form = kam.aspect, framat = new V(0, 0, -1).applyQuaternion(kam.quaternion), hemma = kam.position.clone(), hem = mjuk(t, LAND.hem - 0.1, LAND.slut), smal = max(1, 1.5 / form);
    const [p_, m_] = akning(KAM, t), p = new V(...m_).add(new V(...p_).sub(new V(...m_)).multiplyScalar(t < LAND.ser ? smal : 1)), m = new V(...m_), skak = t > LAND.slar ? Math.exp(-(t - LAND.slar) * 4) : 0;
    // Blicken går till vulkanen och sedan nära till helikoptern på klippan, som i en kikare.
    const zoom = mjuk(t, LAND.ser + 0.75, LAND.nara - 0.35) * (1 - mjuk(t, LAND.hem - 0.25, LAND.hem + 0.75)), u = himmel?.u.vulkan.value;
    if (u && zoom > 0) { const az = u.x + u.z * 0.36, el = u.y * 0.36 + 0.02, l = 40; m.lerp(new V(p.x + sin(az) * l, p.y + Math.tan(el) * l, p.z - Math.cos(az) * l), zoom); }
    p.y += sin(t * 43) * 0.16 * skak;
    p.y = max(p.y, yta(p.x, p.z) + 1.3);
    p.lerp(hemma, hem);
    m.lerp(hemma.addScaledVector(framat, 17), hem);
    kam.position.copy(p);
    kam.lookAt(m);
    kam.fov = blanda(blanda(40, 36, hem), 5.4, zoom);
    kam.updateMatrixWorld();
    this.kam.copy(kam);
    const dx = m.x - p.x, dz = m.z - p.z, l = hypot(dx, dz) || 1, ga = Math.min(13, l);
    return { x: p.x + (dx / l) * ga, z: p.z + (dz / l) * ga, riktning: dz / l, mer: (-6 - 20 * mellan(t, 1.3, 6.3, 0.6)) * (1 - hem) - 12 * zoom, hem };
  }

  efter(vy: Varldsvy, bild: Bilden, tid: number, dt: number) {
    const { t, stor, kabin } = this, sv = svikt(t), under = (s: number) => sv * sin(klam((s - S0) / (S1 - S0)) * P);
    vy.fjarran.position.copy(this.kam.position);
    // Bladet böjer sig ner, sviktar och far upp igen när de är av.
    const upp = klam((t - LAND.nere - 0.42) / 0.75);
    bladet.rita(upp <= 0 ? 0 : 1 - Math.exp(-upp * 5) * Math.cos(upp * 9) * (1 - upp), sv);
    // Maskinen snurrar, slår i, står still och går i bitar. Dammet far upp runt hela väggen just innan, så att den hela aldrig byts mot bitarna mitt i bild.
    this.en('damm', LAND.bitar - 0.07, () => {
      for (let k = 0; k < 15; k++) { const a = -0.75 + (k % 5) * 0.48 + ((k / 5) | 0) * 0.13; this.damm.puff(new V(NERE.x + sin(a) * 2.8, 0.5 + ((k / 5) | 0) * 1.05, NERE.z + Math.cos(a) * 2.8), [sin(a) * 1.4, 0.5, Math.cos(a) * 1.4], 1.25 + 0.25 * (k % 3), 0.85 + 0.12 * (k % 4), k % 2 ? '#f0e4c8' : '#e2cfa6'); }
    });
    this.damm.steg(dt);
    const hel = t < LAND.bitar, [p, r] = akning(MASKIN, t), darr = mellan(t, LAND.pling - 0.35, LAND.bitar + 0.1, 0.12);
    kabin.g.visible = hel;
    vraket.g.visible = !hel;
    if (hel) {
      kabin.g.position.set(...p);
      kabin.g.rotation.set(r[0], r[1], r[2] + 0.02 * darr * sin(t * 40), 'YXZ');
      kabin.dorr = mjuk(t, LAND.ut - 0.2, LAND.ut) * (0.85 + 0.15 * sin(t * 9));
      kabin.tid = 3;
      kabin.sand = 0.06;
      kabin.fart = 6 * (1 - mjuk(t, LAND.slar, LAND.pling - 0.3));
      kabin.varm.value = 1 - 0.8 * mjuk(t, LAND.slar, LAND.pling);
      kabin.rita(dt);
    } else vraket.rita(klam((t - LAND.bitar) / 1.05));
    for (const [n, vid] of [[0, 0.3], [1, 0.75], [2, 1.2], [3, 1.65], [4, 2.1], [5, 2.55]] as const) this.en(`rok${n}`, vid, () => vy.puff(p[0], p[1] + 3, p[2], n % 2 ? '#8d8494' : '#cfc7c4', 5, 1.6));
    bild.hundar.forEach((h, i) => {
      const ar = i === stor, a = akare(t, ar), f = h.f;
      f.g.visible = t > LAND.ut - 0.05;
      if (t >= LAND.still) {
        const glo = mellan(t, LAND.still, LAND.ser - 0.1, 0.2), berg = mellan(t, LAND.ser + 0.1, LAND.hem, 0.25);
        // De rycker till när allt rasar, och tittar sedan på varandra.
        const varandra = mellan(t, LAND.bitar + 0.75, LAND.ser, 0.2);
        h.hallning = { titta: glo + berg > 0.1 ? { sida: varandra * (ar ? 0.9 : -0.9), upp: 0.12 + 0.12 * berg } : null };
        const ryck = 0.3 * max(0, sin(klam((t - LAND.bitar - (ar ? 0.06 : 0)) / 0.3) * P));
        f.g.position.y += ryck;
        if (t < LAND.ser && t > LAND.bitar) (f.gap.visible = true), f.gap.scale.set(0.95, 0.7, 0.9);
        return;
      }
      h.hallning = { fart: 1, luft: true, ligger: a.mage, vy: t < LAND.blad ? 2 : -4.5, titta: { sida: 0.25 * sin(t * 3 + i), upp: 0.2 } };
      akPa(f, FALLET, a, t);
      f.g.position.y -= under(a.s);
      (f.gap.visible = true), f.gap.scale.set(0.95, 0.75 + 0.2 * sin(tid * 5 + i), 0.9);
    });
    this.vaskan(t, under);
    // Glasögonen far av när de landar och trillar ner i kassen.
    const f = bild.hundar[stor].f, av = klam((t - LAND.blad - 0.1) / 0.9);
    f.g.updateWorldMatrix(true, true);
    this.brillor.visible = av < 1;
    this.brillor.matrix.copy(f.huvud.matrixWorld).multiply(PA_NOSEN(f.ogon.position.y, f.ogon.position.z));
    if (av > 0) {
      const o = new THREE.Object3D(), k = this.kassen.position;
      this.brillor.matrix.decompose(o.position, o.quaternion, o.scale);
      o.position.lerp(new V(k.x, k.y + 0.9, k.z), av).y += sin(av * P) * 1.7;
      o.rotateX(-av * P * 2);
      o.scale.multiplyScalar(1 - 0.5 * av);
      o.updateMatrix();
      this.brillor.matrix.copy(o.matrix);
    }
    this.brillor.updateMatrixWorld(true);
    this.sloja.rita(tackt(t, 0, 1, 0.8), '#f2e3a8', '#7f9a8a', this.kam.aspect, 40 + t * 2.4);
  }

  private vaskan(t: number, under: (s: number) => number) {
    const k = this.kassen, s = Math.min(S1 - 2.1, framkort(t) - 3.6 * mjuk(t, LAND.ut, LAND.ut + 0.7)), r = FALLET.vid(s), u = klam((t - SLUNG) / 0.95), luft = 1 - mjuk(s, S0 - 3, S0);
    if (u <= 0) {
      k.position.copy(r.p).addScaledVector(r.upp, 0.14);
      k.position.y -= under(s);
      k.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r.sida, r.upp, r.fram)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(luft * t * 5, 0.4, luft * 2)));
      // Repet går av när hundarna far ut, och kassen ramlar ner från taket och efter dem.
      const kvar = 1 - mjuk(t, LAND.ut + 0.05, LAND.ut + 0.75);
      this.rep.visible = t < LAND.ut + 0.1;
      if (kvar > 0) k.position.lerp(this.kabin.g.localToWorld(new V(0, KABIN.topp, 0)), kvar), k.quaternion.slerp(this.kabin.g.quaternion, kvar);
      return;
    }
    // Bladet slungar i väg den i en hög båge. Den landar på fötterna.
    const fran = FALLET.vid(S1 - 2.1).p;
    k.position.set(blanda(fran.x, KASS[0], u), blanda(fran.y, KASS[1], u) + 7.6 * u * (1 - u) * 2, blanda(fran.z, KASS[2], u));
    k.rotation.set(-0.6 * (1 - u) - P * 2 * mjuk(u, 0, 0.95), 0.4 + u * 0.6, 0);
    if (u >= 1) k.scale.set(1 + 0.12 * Math.exp(-(t - SLUNG - 0.95) * 7), 1 - 0.2 * Math.exp(-(t - SLUNG - 0.95) * 7) * Math.cos((t - SLUNG - 0.95) * 22), 1);
  }

  // ---------- Ljuden ----------
  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    if (this.t - vid < 0.4) f();
  }
  private ljuden(t: number) {
    const { liten, stor, vy } = this;
    if (t > 0 && t < LAND.slut) runt('miljo-vind', 0.55 * (1 - mjuk(t, LAND.blad - 0.4, LAND.blad + 0.2)), 1.3);
    if (t < LAND.slar) runt('surr', 0.22 * mjuk(t, 0, 0.4), 0.6 + 0.12 * sin(t * 8));
    this.en('dorr', LAND.ut - 0.1, () => (spela('lucka', { styrka: 0.45, fart: 1.2 }), ljud.skall(true, 0.2), this.skall(liten)));
    this.en('ut', LAND.ut + 0.5, () => (ljud.skall(false), this.skall(stor)));
    this.en('blad', LAND.blad, () => (spela('studs', { styrka: 0.6, fart: 0.62 }), spela('tass-lov', { styrka: 0.6, fart: 0.6 }), tonen(110, 330, 0.35, { typ: 'sine', styrka: 0.2 })));
    this.en('rutsch', LAND.blad + 0.3, () => (spela('svep', { styrka: 0.45, fart: 0.7 }), tonen(784, 262, 1.1, { typ: 'sine', styrka: 0.09 })));
    this.en('slar', LAND.slar, () => { ljud.duns(0.6); spela('tra-brak', { styrka: 0.45, fart: 0.9 }); vy.puff(NERE.x + 1.6, 0.4, NERE.z - 2, '#e0c49c', 9, 4); vy.puff(NERE.x - 1.6, 0.4, NERE.z - 1.6, '#e0c49c', 9, 4); });
    this.en('slar2', LAND.slar + 0.5, () => ljud.duns(0.3));
    this.en('nere', LAND.nere, () => (ljud.duns(0.25), spela('tass-gras', { styrka: 0.5, fart: 0.7 })));
    this.en('blad upp', SLUNG - 0.05, () => (tonen(131, 523, 0.22, { typ: 'triangle', styrka: 0.18 }), spela('svep', { styrka: 0.5, fart: 1.1 })));
    this.en('kassen', SLUNG + 0.95, () => { spela('plopp', { styrka: 0.4, fart: 0.7 }); vy.puff(KASS[0], KASS[1] + 0.2, KASS[2], '#cfe3a0', 5, 1.6); });
    // Ett suckande pling, och sedan rasar allt.
    this.en('pling', LAND.pling, () => (spela('ding', { styrka: 0.5, fart: 1.2 }), tonen(1175, 1175, 0.5, { typ: 'sine', styrka: 0.12 })));
    this.en('suck', LAND.bitar - 0.02, () => (spela('anga', { styrka: 0.35, fart: 0.8 }), tonen(392, 98, 0.9, { typ: 'triangle', styrka: 0.12 })));
    for (let i = 0; i < 6; i++) this.en(`bit${i}`, LAND.bitar + 0.35 + i * 0.11, () => spela(i % 2 ? 'tra-duns' : 'gnissel', { styrka: 0.3, fart: 0.9 + i * 0.07 }));
    this.en('dallrar', LAND.bitar + 0.95, () => { tonen(220, 440, 0.12, { typ: 'triangle', styrka: 0.12 }); tonen(440, 330, 0.5, { typ: 'triangle', styrka: 0.08, om: 0.12 }); vy.puff(NERE.x, 1.4, NERE.z, '#e9dcc0', 8, 3); });
    this.en('vulkan', LAND.ser + 0.2, () => (tonen(65, 49, 2, { typ: 'sine', styrka: 0.2 }), spela('jordras', { styrka: 0.18, fart: 0.5 })));
    this.en('ser den', LAND.nara - 0.9, () => [392, 523, 659, 784].forEach((hz, i) => tonen(hz, hz, 0.4, { typ: 'sine', styrka: 0.1, om: i * 0.14 })));
    this.en('skall', LAND.hem - 0.15, () => (ljud.skall(true), this.skall(liten)));
  }
}
const nosen = new THREE.Matrix4(), skala = new V(1.75, 1.75, 1.75), lut = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 0, 0));
/** Där mattes solglasögon sitter på den stora, i huvudets mått. Samma som i slutet av öknen. */
export const PA_NOSEN = (y: number, z: number) => nosen.compose(new V(0, y, z + 1.17), lut, skala);
/** Repet som håller fast kassen på kabinens tak. */
export const surrningen = () => sak(ihop([1, -1].map((s) => kantad(ror([[-2.2, 3.22, 0.5 * s], [-1.2, 4.15, 0.5 * s], [-0.7, 4.72, 0.5 * s], [0, 4.8, s > 0 ? 0.74 : -0.46], [0.7, 4.72, 0.5 * s], [1.2, 4.15, 0.5 * s], [2.2, 3.22, 0.5 * s]], 0.05, (x) => (Math.floor(x * 9) % 2 ? '#e8cf9a' : '#c9a868'), 40, 6)))), 0.035);
