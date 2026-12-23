import * as THREE from 'three';
import type { Karaktar } from '../../karaktarer';
import type { HundLage, Varld } from '../../regler/varld';
import type { Bilden } from '../kapitelvy';
import { akning, blanda, blanda3, klam, mjuk, type Nyckel } from '../kameravag';
import { runt, spela } from '../inspelat';
import { dimma, slapp } from '../former';
import { ljud, tonen } from '../ljud';
import { Langsvans } from '../svans';
import type { Varldsvy } from '../varldsvy';
import type { Framkomst, Utsikt } from '../vy';
import { DORR } from '../../regler/kontor/dorren';
import { Duva } from './duvan';
import { film, type Filmen } from './film';
import { Sloja, tackt } from './slojan';
import { akPa, Luftvag, SLAP, slapet, Stjarnor, stjarnton, tassarnaUpp, type Akare } from './stjarnvag';
import { Staden } from './taken';
import { handtaget, packadKasse } from './vaskan';

/**
 * Andra halvan av stjärnbron, i kapitlets egen värld. Molnen öppnar sig och där nere ligger staden i vanligt dagsljus, med ett enda varmt fönster.
 * De kör ikapp en duva, som ger upp och åker med på kassen. Echo hoppar bock över Kåda, de dyker mellan husen och den sista stjärnan studsar av dem framför svängdörren.
 */
const V = THREE.Vector3, P = Math.PI, { sin, max, min } = Math;
/** Sekunder efter klippet: när duvan är ikapp, skallet, när Echo hoppar upp på kassen, studsar på den och landar framför, när duvan sätter sig, den sista stjärnan, när kameran släpper och slutet. */
export const LAND = { ikapp: 2.5, skall: 3, hopp: 4.15, bock: 4.55, framme: 5.15, sitter: 5.55, studs: 8.9, luft: 0.56, hem: 9.2, slut: 11.1 } as const;
/** Farten i luften och när de når den sista stjärnan, och hur länge de bromsar. */
const FART = 18.5, SIST = 3, BROMS = 1.5;

export const NERVAGEN = new Luftvag([
  [19, 84, 128], [22, 72, 114], [19, 61, 100], [10, 51.5, 87], [-3, 44, 76], [-10.5, 37, 65.5], [-8.5, 29.5, 55.5], [-1.6, 21.5, 46.5], [1.9, 13.4, 37.5], [2.1, 7, 28.5], [1.1, 2.9, 20], [0.3, 1.1, 13.4], [0, 0.6, 8.2],
], 3.4, 0.62);
const SLUTET = NERVAGEN.langd;
/** Hur långt sällskapets mitt har kommit, räknat bakifrån så att de alltid stannar på den sista stjärnan. */
export function framkort(t: number) {
  const kvar = max(0, LAND.studs - t), b = min(kvar, BROMS);
  return SLUTET - 2.2 - FART * (kvar - b) - (SIST * b + ((FART - SIST) * b * b) / (2 * BROMS));
}
/** En båge genom luften mellan a och b, från höjden h0 till h1 och `topp` meter däröver. */
const bage = (t: number, a: number, b: number, h0: number, h1: number, topp: number) => { const f = klam((t - a) / (b - a)); return h0 + (h1 - h0) * f + 4 * topp * f * (1 - f); };
/** Kassens höjd, där Echo studsar och duvan sätter sig. */
const PA_KASSEN = 1.95;
export function akarna(t: number, stor: boolean): Akare {
  const m = framkort(t);
  if (stor) return { s: m + 1.45, sida: 0, hojd: 0, vrid: 0, tipp: 0, mage: 0, rumpa: 1 };
  const { hopp, bock, framme } = LAND, f = klam((t - hopp) / (bock - hopp)), g = klam((t - bock) / (framme - bock));
  const o = t < bock ? blanda(-3.7, 1.45 - SLAP, f) : blanda(1.45 - SLAP, 3.9, g) - 0.95 * mjuk(t, 7.6, LAND.studs);
  return { s: m + o, sida: 0, hojd: t < bock ? bage(t, hopp, bock, 0, PA_KASSEN, 1) : bage(t, bock, framme, PA_KASSEN, 0, 1.7), vrid: 0, tipp: 2 * P * mjuk(g, 0.05, 0.95), mage: t < hopp ? 1 : t < framme - 0.1 ? 0.35 : mjuk(t, framme - 0.1, framme + 0.1) * 0.65 + 0.35, rumpa: 0 };
}
/** Duvan, räknad från sällskapets mitt: meter framåt, åt vänster och uppåt. Sedan sitter den på kassen. */
const DUVAN: Nyckel[] = [[0.4, [19, -2.4, 2.6], [0, 0, 0]], [1.4, [11.5, -2.3, 2.3], [0, 0, 0]], [LAND.ikapp, [3.4, -2.2, 1.9], [0, 0, 0]], [3.1, [1.7, -2.15, 1.75], [0, 0, 0]], [4.1, [1.2, -2.2, 1.9], [0, 0, 0]], [4.9, [-1.6, -2, 2.6], [0, 0, 0]]];
export function duvans(t: number, kassen: { p: THREE.Vector3; upp: THREE.Vector3 }): THREE.Vector3 {
  const [[o, sida, h]] = akning(DUVAN, t), r = NERVAGEN.vid(framkort(t) + o), p = r.p.clone().addScaledVector(r.sida, sida).addScaledVector(r.upp, h + sin(t * 5) * 0.12);
  return p.lerp(kassen.p.clone().addScaledVector(kassen.upp, PA_KASSEN - 0.1 + 0.5 * (1 - mjuk(t, 5.2, LAND.sitter))), mjuk(t, 4.8, LAND.sitter - 0.05));
}

const RUNT: Nyckel[] = [
  [-0.5, [-5.9, 9.4, 5], [5.5, 0.2, 42]], [1.3, [-5.95, 10, 5.4], [7, -0.4, 42]], [2.7, [-4.8, 9, 2.3], [1, 1, 42]], [4.2, [-4.7, 9.2, 2.3], [0.4, 1.3, 42]],
  [5.3, [-5, 9, 3], [1.4, 1, 42]], [6.4, [-5.55, 8.6, 4.2], [4, 0.2, 44]], [7.9, [-5.7, 8.6, 4.2], [4, 0.4, 44]], [9, [-6, 9.8, 6.6], [2.2, 0.4, 40]],
];
const FOV = 36;

export class Landning implements Framkomst, Filmen {
  t = 0;
  fore: HundLage[];
  readonly kassen = packadKasse();
  readonly duva = new Duva();
  readonly stjarnor = new Stjarnor(NERVAGEN, framkort(0) - 13, SLUTET, 1.12, 1.75);
  readonly staden: Staden;
  private svans: Langsvans;
  private sloja = new Sloja();
  private start: HundLage[];
  private liten: 0 | 1;
  private stor: 0 | 1;
  private gjort = new Set<string>();
  private kam = new THREE.PerspectiveCamera();
  private skugga: { left: number; right: number; top: number; bottom: number; near: number; far: number; normalBias: number } | null = null;
  private sol: THREE.DirectionalLight | null = null;

  /** `kada` är den som drar kassen, och `ton0` numret på den första stjärnan, så att melodin fortsätter där den var. */
  constructor(private v: Varld, private vy: Varldsvy, private skall: (hund: number) => void, kada: Karaktar, private ton0 = 0) {
    this.start = v.hundar.map((h) => ({ ...h }));
    this.fore = this.start;
    this.liten = v.med('skall') as 0 | 1;
    this.stor = v.med('klibb') as 0 | 1;
    this.staden = new Staden(vy);
    this.svans = new Langsvans(kada);
    this.stjarnor.sken.styrka.value = 0.24;
    vy.rot.add(this.kassen, this.duva.g, this.stjarnor.g, this.svans.g, this.sloja.m);
    vy.film = true;
    film.nu = this;
    this.steg(0);
  }

  get skylt() { return this.t >= LAND.slut - 0.9; }
  get slut() { return this.t >= LAND.slut; }
  hoppa(helt = false) {
    this.t = helt ? LAND.slut : max(this.t, LAND.studs - 0.7);
    this.steg(0);
  }
  /** Allt läggs tillbaka precis som det var. */
  stang() {
    if (film.nu === this) film.nu = null;
    this.vy.film = false;
    this.v.hundar.forEach((h, i) => Object.assign(h, this.start[i]));
    this.staden.stang();
    this.stjarnor.stang();
    for (const o of [this.kassen, this.duva.g, this.svans.g, this.sloja.m]) (o.removeFromParent(), slapp(o));
    if (this.sol && this.skugga) {
      const { normalBias, ...ruta } = this.skugga;
      this.sol.shadow.normalBias = normalBias;
      Object.assign(this.sol.shadow.camera, ruta).updateProjectionMatrix();
    }
  }

  steg(dt: number) {
    const t = (this.t += dt);
    this.fore = this.v.hundar.map((h, i) => {
      const forr = { ...h }, hem = this.start[i], stor = i === this.stor, f = (t - LAND.studs - (stor ? 0.05 : 0)) / LAND.luft;
      if (f < 0) {
        const { p, fram } = NERVAGEN.vid(akarna(t, stor).s);
        Object.assign(h, { ombord: 'film', paMarken: true, vx: 0, vy: 0, vz: 0, x: p.x, y: p.y, z: p.z, vinkel: Math.atan2(fram.x, fram.z) });
      } else if (f < 1) {
        // Den sista stjärnan studsar iväg dem i en båge till deras platser.
        const { p } = NERVAGEN.vid(akarna(LAND.studs, stor).s), q = blanda3([p.x, p.y + 0.15, p.z], [hem.x, hem.y, hem.z], f), topp = stor ? 1.5 : 1.75;
        Object.assign(h, { ombord: '', paMarken: false, x: q[0], y: q[1] + 4 * topp * f * (1 - f), z: q[2], vx: (hem.x - p.x) / LAND.luft, vz: (hem.z - p.z) / LAND.luft, vy: (4 * topp * (1 - 2 * f)) / LAND.luft, vinkel: hem.vinkel });
      } else Object.assign(h, hem, { ombord: '', antalFormaga: h.antalFormaga });
      return forr;
    });
    this.vy.film = t < LAND.hem + 0.9;
    this.ljuden(t);
  }

  flyg(kam: THREE.PerspectiveCamera): Utsikt {
    const t = this.t, form = kam.aspect, framat = new V(0, 0, -1).applyQuaternion(kam.quaternion), hemma = kam.position.clone(), hem = mjuk(t, LAND.hem, LAND.slut), smal = max(1, 1.5 / form);
    const [[fi, r, h], [langt, upp, fov]] = akning(RUNT, t), mitt = framkort(t) - 0.4 + blanda(0, 1.2, mjuk(t, 4.4, 5.6)), ut = NERVAGEN.vid(mitt - Math.cos(fi) * r * smal), mal = NERVAGEN.vid(mitt + langt);
    const p = ut.p.addScaledVector(ut.sida, sin(fi) * r * smal).add(new V(0, h, 0)), m = mal.p.addScaledVector(mal.upp, upp);
    p.lerp(hemma, hem);
    m.lerp(hemma.addScaledVector(framat, 17.4), hem);
    kam.position.copy(p);
    // Bilden lutar med i svängarna, precis som i rymden.
    kam.up.set(0, 1, 0).lerp(ut.upp, 0.45 * (1 - mjuk(t, 6.6, 8.4))).normalize();
    kam.lookAt(m);
    kam.up.set(0, 1, 0);
    kam.fov = blanda(fov, FOV, hem);
    kam.updateMatrixWorld();
    this.kam.copy(kam);
    const dx = m.x - p.x, dz = m.z - p.z, l = Math.hypot(dx, dz) || 1, ga = min(13, l);
    return { x: p.x + (dx / l) * ga, z: p.z + (dz / l) * ga, riktning: dz / l, mer: 130 * (1 - mjuk(t, 6.5, LAND.slut)), hem };
  }

  efter(vy: Varldsvy, bild: Bilden, tid: number, dt: number) {
    const { t, stor } = this, a = akarna(t, false), b = akarna(t, true), s = slapet(NERVAGEN, b, tid, 1 - mjuk(t, 8.2, LAND.studs)), kam = this.kam.position;
    this.hundarna(bild, a, b, tid);
    // Kassen trycks ihop när Echo studsar på den och när duvan sätter sig. När stjärnan under den slocknar står den på trottoaren.
    const { kassen } = this, stot = (nar: number, kraft: number) => (t < nar ? 0 : kraft * Math.exp(-(t - nar) * 8) * Math.cos((t - nar) * 24)), tryck = stot(LAND.bock, 0.4) + stot(LAND.sitter, 0.16) + stot(LAND.studs + 0.5, 0.14);
    kassen.position.copy(s.p);
    kassen.position.y = max(0.02, kassen.position.y - 0.75 * mjuk(t, LAND.studs + 0.2, LAND.studs + 0.5) ** 2);
    kassen.quaternion.copy(s.q);
    kassen.scale.set(1 + tryck * 0.4, 1 - tryck, 1 + tryck * 0.4);
    this.duvan(t, tid, s);
    this.svansen(bild, tid, dt);
    // När de har studsat slocknar de sista en efter en, och sist den stora.
    this.stjarnor.rita(tid, dt, max(a.s, b.s), t < LAND.studs + 0.1 ? min(a.s, b.s, b.s - SLAP) : SLUTET - 4.7 + (t - LAND.studs) * 8, (nr) => this.ton(nr));
    this.staden.rita(this.kam, t, tid, bild.hundar[stor].f.g.position);
    this.sloja.rita(tackt(t, 0), '#ffffff', '#dfe9f6', this.kam.aspect, 21 + t * 1.7);
    // Det som finns inne i huset syns först när man är nära, och aldrig längre in än när spelet börjar.
    const grans = kam.z > 40 ? DORR.z - 1 : -34;
    for (const q of vy.bitar) if (q.z + (q.d ?? 0) / 2 < grans || q.z < -36) q.g.visible = false;
    this.ljuset(vy, bild, t, kam);
  }

  private hundarna(bild: Bilden, a: Akare, b: Akare, tid: number) {
    const { t, stor } = this, borta = t - LAND.studs;
    bild.hundar.forEach((h, i) => {
      const ar = i === stor, k = ar ? b : a, f = h.f;
      // Blicken: på duvan när de kör bredvid den, på varandra i hoppet och annars rakt fram.
      const duva = mjuk(t, 1.9, 2.4) * (1 - mjuk(t, 3.9, 4.2)), over = ar ? mjuk(t, 4.3, 4.6) * (1 - mjuk(t, 5.05, 5.3)) : 0;
      const titta = { sida: -0.75 * duva, upp: 0.2 + 0.3 * duva + 0.75 * over };
      if (borta < -0.03) {
        h.hallning = { fart: 1, luft: true, ligger: k.mage, vy: k.hojd > 0.1 ? 3 : -4.5, titta };
        akPa(f, NERVAGEN, k, tid);
        f.gap.visible = true;
        f.gap.scale.set(0.95, 0.75 + 0.2 * sin(tid * 5 + i), 0.9);
      } else if (ar) tassarnaUpp(f, 1 - mjuk(borta, 0, 0.26), tid);
    });
  }

  private svansen(bild: Bilden, tid: number, dt: number) {
    const h = bild.hundar[this.stor], { f } = h, fast = this.t < LAND.studs - 0.06;
    f.g.updateWorldMatrix(true, true);
    f.svans.visible = !this.svans.rita(f.svans.getWorldPosition(new V()), new V(0, 0.3, -1).applyQuaternion(f.g.quaternion), fast ? handtaget(this.kassen) : null, tid, dt);
  }

  private duvan(t: number, tid: number, s: ReturnType<typeof slapet>) {
    const { duva } = this, q = { p: this.kassen.position, upp: s.ram.upp }, p = duvans(t, q), nu = NERVAGEN.vid(framkort(t)), sitter = mjuk(t, LAND.sitter - 0.12, LAND.sitter + 0.1), borta = mjuk(t, LAND.studs + 0.1, LAND.studs + 2.2);
    // När stjärnan studsar flyger den vidare, ut ur bilden.
    p.add(new V(-9 * borta, 7.5 * borta, 5 * borta));
    duva.g.position.copy(p);
    duva.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(nu.sida, nu.upp, nu.fram));
    // På kassen vänder den sig bakåt, mot kameran, och pustar ut.
    duva.g.rotateY(-2.5 * mjuk(t, LAND.sitter + 0.15, LAND.sitter + 0.7));
    if (borta > 0) duva.g.rotation.set(0, P - 2.5 - 1.2 * mjuk(borta, 0, 0.4), 0);
    duva.g.scale.setScalar(1.15);
    duva.g.visible = t < LAND.studs + 2.2;
    const brattom = mjuk(t, LAND.ikapp - 0.2, LAND.ikapp + 0.4) * (1 - mjuk(t, 4.1, 4.9)), luft = 1 - sitter * (1 - mjuk(t, LAND.studs, LAND.studs + 0.15));
    // Vingslagen räknas ihop, så att takten kan ändras utan hopp.
    const fas = 13 * t + 8 * (max(0, t - LAND.ikapp) - max(0, t - 4.3));
    duva.rita({ flax: luft, fas, radd: mjuk(t, 2.2, 2.45) * (1 - mjuk(t, 4.2, 4.8)) + mjuk(t, LAND.studs, LAND.studs + 0.1), trott: mjuk(t, 4.2, 4.9) * (1 - mjuk(t, LAND.studs - 0.2, LAND.studs)), blick: { sida: 1.05 * brattom + 0.25 * sin(tid * 1.4) * sitter, upp: -0.3 * brattom } }, tid);
  }

  private ljuset(vy: Varldsvy, bild: Bilden, t: number, kam: THREE.Vector3) {
    const { sol } = bild, sk = sol.shadow.camera, ner = mjuk(t, 6.6, 9.4), fog = bild.scen.fog as THREE.Fog;
    if (!this.skugga) (this.sol = sol), (this.skugga = { left: sk.left, right: sk.right, top: sk.top, bottom: sk.bottom, near: sk.near, far: sk.far, normalBias: sol.shadow.normalBias });
    const S = this.skugga, q = this.t >= LAND.slut ? 1 : ner;
    if (q < 1) {
      // Uppifrån når skuggorna över hela staden, men solen står under hundarna så länge de är högt uppe, för deras skuggor syns ändå inte. Rutan krymper medan de åker ner.
      const mitt = new V(blanda(4, sol.target.position.x, q), 0, blanda(38, sol.target.position.z, q)), k = blanda(1.5, 1, q), halv = blanda(84, 0, q);
      sol.target.position.copy(mitt);
      sol.position.set(mitt.x - 14 * k, 34 * k, mitt.z + 20 * k);
      Object.assign(sk, { left: S.left * q - halv, right: S.right * q + halv, top: S.top * q + halv * 0.8, bottom: S.bottom * q - halv * 0.8, near: S.near, far: blanda(250, S.far, q) });
      sol.shadow.normalBias = blanda(0.16, S.normalBias, q);
    } else (Object.assign(sk, { left: S.left, right: S.right, top: S.top, bottom: S.bottom, near: S.near, far: S.far }), (sol.shadow.normalBias = S.normalBias));
    sk.updateProjectionMatrix();
    // Diset är djupt uppifrån, så att de bortre kvarteren bleknar mjukt.
    const u = 1 - mjuk(t, 7, 9.6), nara = blanda(fog.near, 70, u), langt = blanda(fog.far, 265, u);
    fog.near = dimma.nara.value = nara;
    fog.far = dimma.langt.value = langt;
    vy.fjarran.position.set(kam.x * 0.8, max(0, kam.y - 8.5) * 0.72, blanda(vy.fjarran.position.z, min(kam.z - 20, 60), u));
  }

  // ---------- Ljuden ----------
  private ton(nr: number) {
    const hz = stjarnton(nr + this.ton0), styrka = 0.095;
    tonen(hz, hz, 0.6, { typ: 'sine', styrka });
    tonen(hz * 2, hz * 2, 0.32, { typ: 'sine', styrka: styrka * 0.45 });
    tonen(hz * 4.01, hz * 4, 0.09, { typ: 'sine', styrka: styrka * 0.3 });
  }
  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    if (this.t - vid < 0.4) f();
  }
  private ljuden(t: number) {
    const { v, vy, liten, stor } = this;
    if (t > 0 && t < LAND.studs) runt('miljo-vind', 0.5 * (1 - mjuk(t, 7.4, LAND.studs)), 1.25);
    this.en('kutter', 2.35, () => (tonen(430, 330, 0.16, { typ: 'triangle', styrka: 0.13 }), tonen(360, 520, 0.2, { typ: 'triangle', styrka: 0.13, om: 0.17 })));
    this.en('vingar', 2.6, () => spela('vingar', { styrka: 0.5, fart: 1.25 }));
    this.en('skall', LAND.skall, () => (ljud.skall(true), this.skall(liten)));
    this.en('vingar2', 3.5, () => spela('vingar', { styrka: 0.4, fart: 1.4 }));
    this.en('hopp', LAND.hopp, () => (spela('svep', { styrka: 0.26, fart: 1.5 }), tonen(300, 760, 0.2, { typ: 'sine', styrka: 0.16 })));
    this.en('bock', LAND.bock, () => (spela('studs', { styrka: 0.5, fart: 1.1 }), tonen(240, 900, 0.32, { typ: 'sine', styrka: 0.16 })));
    this.en('framme', LAND.framme, () => (ljud.duns(0.22), ljud.skall(true, 0.1), this.skall(liten)));
    this.en('sitter', LAND.sitter, () => (spela('studs', { styrka: 0.2, fart: 1.5 }), tonen(420, 300, 0.22, { typ: 'triangle', styrka: 0.11 }), tonen(340, 270, 0.3, { typ: 'triangle', styrka: 0.1, om: 0.24 })));
    this.en('dyker', 6.4, () => (spela('svep', { styrka: 0.5, fart: 0.62 }), ljud.skall(false, 0.35), undefined));
    this.en('skall3', 6.75, () => this.skall(stor));
    this.en('studs', LAND.studs - 0.02, () => (spela('studs', { styrka: 0.55, fart: 0.9 }), tonen(262, 1047, 0.4, { typ: 'sine', styrka: 0.18 }), spela('vingar', { styrka: 0.4, fart: 1.2 })));
    ([[liten, 0], [stor, 0.05]] as const).forEach(([i, om]) => this.en(`ner${i}`, LAND.studs + om + LAND.luft, () => { const h = v.hundar[i]; ljud.duns(i === stor ? 0.36 : 0.22); vy.puff(h.x, 0.15, h.z, '#e6dfd6', 6, 2.2); }));
    this.en('slocknar', LAND.studs + 0.5, () => spela('glitter', { styrka: 0.35 }));
  }
}
