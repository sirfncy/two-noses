import * as THREE from 'three';
import { HUNDAR } from '../../karaktarer';
import { allaBen } from '../../regler/bana';
import { KAPITEL } from '../../varldar';
import { farga, ihop, kantad, malat, pa, sak, slump, svarv } from '../former';
import { manga } from '../gardsdjur';
import type { Hund } from '../hund';
import { spela } from '../inspelat';
import { blanda, klam, mjuk, type P3 } from '../kameravag';
import { ljud, tonen } from '../ljud';
import { hamtaSkatten } from '../sparning';
import { Handlingsknapp } from '../symbol';
import type { Varldsvy } from '../varldsvy';
import type { G } from './form';
import { guldband } from './guldbandet';
import { KASSEN } from './hemlamning';
import { Dis } from './overgang';
import { resSig, sitt } from './pose';

/**
 * Segerskärmen, ovanpå kramkalaset. En jättelik hundskål dunsar ner framför familjen, och allt godis från alla kapitel regnar ner i den medan siffran räknas upp.
 * Varje tryck häller en skvätt till på en gång. Är allt godis hittat stiger två lysande halsband upp ur högen och lägger sig om halsen på hundarna.
 * Regnet räknas fram bild för bild, för det beror på hur mycket spelarna trycker. Allt mäts i rummets mått.
 */
const V = THREE.Vector3, Q = THREE.Quaternion, P = Math.PI, { sin, cos, abs, max, min, exp, sqrt } = Math;
/** Var skålen står och hur stor den är: radien nere, hålets radie och kantens höjd. */
export const SKALEN = { x: 0, z: -4.95, r: 1.6, hal: 1.24, kant: 0.8 } as const;
/** Sekunder från det att skylten faller: skålen, regnet, hur länge ett ben faller och hur länge allt regnar när ingen trycker. Sedan från det att allt har räknats: hur länge man får titta, halsbanden, och vägen ut. */
export const SEGER = { faller: 0.42, duns: 0.86, regn: 1.75, fall: 0.62, tid: 9, vila: 2.8, band: { upp: 0.35, ut: 1.35, pa: 2.2, vila: 5 }, ut: 1.65 } as const;
/** Så många ben ritas på en gång, och så många extra kommer med varje tryck. */
const BEN = 200, SKVATT = 16;

/** Det mesta ni har hittat i varje kapitel, hopräknat. Kapitel som ingen har spelat ger inget, men räknas med i det hela. */
export function skatten(s: Record<string, number> = hamtaSkatten()) {
  return { antal: KAPITEL.reduce((n, b) => n + min(allaBen(b), s[b.id] ?? 0), 0), av: KAPITEL.reduce((n, b) => n + allaBen(b), 0) };
}

// ---------- Skålen ----------
const ROD = '#ff6f60', MORK = '#c93a30', INUTI = '#a82c25', LJUS = '#fff6e2', KANTEN = '#7d1f18';
const SIDA = { nere: SKALEN.r - 0.02, uppe: 1.46, lag: 0.09, hog: SKALEN.kant - 0.06 };
/** Något platt i xz-planet, med framsidan uppåt, böjt runt skålens sida så att det ser målat ut. */
function pasidan(g: G): G {
  const p = g.attributes.position, { nere, uppe, lag, hog } = SIDA, langd = Math.hypot(nere - uppe, hog - lag);
  for (let i = 0; i < p.count; i++) {
    const upp = 0.5 - p.getZ(i) / langd, r = nere + (uppe - nere) * upp + p.getY(i), a = p.getX(i) / ((nere + uppe) / 2);
    p.setXYZ(i, sin(a) * r, lag + (hog - lag) * upp + p.getY(i) * 0.4, cos(a) * r);
  }
  g.computeVertexNormals();
  return g;
}
/** Ett ben i gräddvitt på skålens framsida, för det är godiset som ska dit. */
function mark(farg: string, ut: number, y: number): G {
  const stav = new THREE.PlaneGeometry(0.72, 0.17 + ut * 2, 14, 1).rotateX(-P / 2).translate(0, y + 0.01, 0);
  return ihop([farga(stav, farg), ...[[-0.4, 0.105], [-0.4, -0.105], [0.4, 0.105], [0.4, -0.105]].map(([x, z]) => pa(farga(new THREE.CircleGeometry(0.15 + ut, 24).rotateX(-P / 2), farg), x, y + 0.01, z))]);
}
function skalform(): G {
  const { r, hal, kant } = SKALEN, { nere, uppe, lag, hog } = SIDA;
  const form = svarv([[0, 0], [r - 0.09, 0], [r - 0.02, 0.03], [nere, lag], [uppe, hog], [uppe - 0.01, kant - 0.01], [uppe - 0.06, kant + 0.02], [hal + 0.07, kant + 0.02], [hal + 0.01, kant - 0.02], [hal - 0.04, 0.2], [hal - 0.16, 0.12], [0, 0.12]], (x, y, z) => (y > hog - 0.001 ? (Math.hypot(x, z) < hal + 0.03 ? INUTI : '#ff8a78') : Math.hypot(x, z) < hal ? INUTI : y < lag - 0.001 ? MORK : ROD), 64);
  return ihop([kantad(form.index ? form.toNonIndexed() : form), ...[mark(KANTEN, 0.035, 0.004), mark(LJUS, 0, 0.012)].map((g) => { const q = pasidan(g); return kantad(q.index ? q.toNonIndexed() : q, 0); })].map((g) => { g.deleteAttribute('uv'); return g; }));
}
/** Ett ben som i spelet, men med få trianglar, för här är de hundratals. Det ligger platt, med ovansidan uppåt. */
const litetBen = (): G => ihop([pa(farga(new THREE.CylinderGeometry(0.075, 0.075, 0.4, 5, 1, true), '#ffc21f'), 0, 0, 0, [0, 0, P / 2]), ...[[-0.2, 0.085], [-0.2, -0.085], [0.2, 0.085], [0.2, -0.085]].map(([x, y]) => pa(farga(new THREE.SphereGeometry(0.105, 6, 4), (_x, b) => (b > 0.02 ? '#ffd65a' : '#ffc21f')), x, y, 0))]).rotateX(P / 2).scale(0.56, 0.56, 0.56);
/** Högen under benen: rund upptill, och 1 hög. */
const hogen = (): G => { const n = 9; return svarv([...Array.from({ length: n }, (_, i): [number, number] => { const q = 1 - i / n; return [q * SKALEN.hal * 0.99, (1 - q * q) ** 0.75]; }), [0, 1]], (x, _y, z) => (slump(Math.round(x * 5), Math.round(z * 5)) > 0.5 ? '#eea421' : '#e2951a'), 30); };
/** Ytan i skålen `r` meter från mitten, när den är fylld till `f`. */
const botten = (f: number) => 0.17 + 0.5 * min(1, f / 0.42), kupol = (f: number) => 0.09 + 0.74 * klam((f - 0.3) / 0.7);
const ytan = (r: number, f: number) => botten(f) + kupol(f) * max(0, 1 - (r / SKALEN.hal) ** 2) ** 0.75;

// ---------- Hundarna ----------
const kurva = (...p: [number, number][]) => new THREE.CatmullRomCurve3(p.map(([x, z]) => new V(x, 0, z)), false, 'centripetal');
/** Echo skuttar ur kassen och springer till vänster sida. Kåda hoppar över husses ben och springer till höger. `v` är hur de står när de är framme. */
const VAGEN = [
  { k: kurva([-1.85, -6.55], [-2.55, -6.25], [-2.62, -5.75], [-2.2, -5.42]), fran: 1.5, till: 2.2, v: 1.36, hem: [KASSEN[0] + 0.04, KASSEN[2] + 0.35] as [number, number] },
  { k: kurva([0.86, -9.95], [0.98, -8.6], [1.45, -7.25], [2.75, -6.45], [2.72, -5.75], [2.28, -5.52]), fran: 1.18, till: 2.5, v: -1.34, hem: [0.86, -9.95] as [number, number] },
];
const UR = { hopp: 1.02, ner: 1.46 };

interface Ett { t0: number; x: number; z: number; r: number; q: THREE.Quaternion; axel: THREE.Vector3; snurr: number; nr: number; mun: -1 | 0 | 1 }
const UPP = new V(0, 1, 0), KONFETTI = ['#ffe45c', '#2f8fe0', '#fff6e2', '#ff8a78', '#7cc96a', '#f2a91e'], PAPPER = 170;

export class Segern {
  readonly g = new THREE.Group();
  readonly dis = new Dis();
  u = 0;
  antal = 0;
  av = 0;
  /** Så många ben som har räknats, alltså landat. */
  landade = 0;
  /** Sekunder sedan allt var räknat, och sedan kameran började åka vidare. Under noll har det inte hänt än. */
  klar = -1;
  lamnar = -1;
  private slappta = 0;
  private kvar = 0;
  private niva = 0;
  private skal: THREE.Object3D;
  private hog: THREE.Mesh;
  private regn: ReturnType<typeof manga>;
  private papper: THREE.InstancedMesh;
  private lista: (Ett | null)[] = Array.from({ length: BEN }, () => null);
  private banden = HUNDAR.map((k) => guldband(k));
  private pa = [false, false];
  private knappar = [new Handlingsknapp('skall', 0.34), new Handlingsknapp('klibb', 0.34)];
  private hugg = [-9, -9];
  private mun = [new V(), new V()];
  private gjort = new Set<string>();
  private senast = 0;
  private ton = 0;
  private skvatt = 0;
  private tal: HTMLElement | null = null;

  constructor(vy: Varldsvy) {
    this.skal = sak(skalform(), 0.035);
    this.skal.traverse((o) => (o.receiveShadow = true));
    this.hog = new THREE.Mesh(hogen(), malat);
    this.hog.receiveShadow = this.hog.castShadow = true;
    this.regn = manga(vy, litetBen(), BEN, 0.017, ['#ffffff', '#ffe7a8', '#ffffff', '#ffd88a', '#fff3cf']);
    this.regn.m.castShadow = false;
    this.regn.m.frustumCulled = this.regn.k.frustumCulled = false;
    this.papper = new THREE.InstancedMesh(new THREE.CircleGeometry(0.07, 10), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), PAPPER);
    for (let i = 0; i < PAPPER; i++) this.papper.setColorAt(i, new THREE.Color(KONFETTI[i % KONFETTI.length]));
    this.papper.frustumCulled = false;
    this.papper.visible = false;
    for (const b of this.banden) b.o.visible = false;
    this.skal.add(this.hog, this.regn.m, this.regn.k);
    this.skal.position.set(SKALEN.x, 9, SKALEN.z);
    this.g.add(this.skal, this.papper, ...this.banden.map((b) => b.o), ...this.knappar.map((k) => k.g), this.dis.m);
    this.g.visible = false;
  }

  /** Skylten faller och räkningen börjar om. */
  borja(s = skatten()) {
    Object.assign(this, s, { u: 0, landade: 0, slappta: 0, kvar: 0, niva: 0, klar: -1, lamnar: -1 });
    this.g.visible = true;
    if (typeof document === 'undefined') return;
    const el = document.getElementById('slut');
    if (!el) return;
    el.innerHTML = `<div class="tra segern"><h2>Ni klarade det!</h2><div class="tal"><span style="min-width:${String(this.antal).length}ch">0</span> <small>av ${this.av}</small></div></div>`;
    el.hidden = false;
    this.tal = el.querySelector('.tal span');
  }
  /** Skylten åker upp igen. `genast` är när hela scenen stängs. */
  private bort(genast: boolean) {
    const el = this.tal?.closest<HTMLElement>('#slut'), ruta = el?.firstElementChild;
    this.tal = null;
    if (!el || !ruta) return;
    if (genast) return void (el.hidden = true);
    ruta.animate([{ transform: 'none' }, { transform: 'translateY(2%)', offset: 0.25 }, { transform: 'translateY(-160%)' }], { duration: 520, easing: 'ease-in', fill: 'forwards' }).finished.then(() => { if (el.firstElementChild === ruta) el.hidden = true; }, () => {});
  }
  stang() {
    this.bort(true);
    for (const b of this.banden) b.o.removeFromParent();
  }
  /** Allt godis i hela spelet är hittat. */
  get alla() { return this.antal > 0 && this.antal >= this.av; }
  get framme() { return this.lamnar >= SEGER.ut; }
  /** Ett tryck häller en skvätt till. När allt är räknat går det vidare i stället. */
  tryck() {
    if (this.lamnar >= 0 || this.u < SEGER.regn) return;
    if (this.klar < 0) (this.kvar += SKVATT), (this.skvatt = 1), spela('svep', { styrka: 0.3, fart: 1.2, slump: 0.1 });
    else if (this.klar > (this.alla ? SEGER.band.pa + 1 : 0.8)) this.ga();
  }
  ga() {
    if (this.lamnar >= 0) return;
    this.lamnar = 0;
    this.bort(false);
    spela('svep', { styrka: 0.4, fart: 0.8 });
  }

  // ---------- Räkningen ----------
  steg(dt: number) {
    this.u += dt;
    const { u } = this, regnar = u - SEGER.regn;
    if (regnar > 0 && this.slappta < this.antal) {
      const takt = this.antal / min(SEGER.tid, max(2.2, this.antal / 45));
      this.kvar += dt * takt * mjuk(regnar, -0.3, 0.9);
      while (this.kvar >= 1 && this.slappta < this.antal && this.slappta - this.landade < BEN - 40) (this.kvar -= 1), this.slapp();
      this.kvar = min(this.kvar, 60);
    }
    for (let b; this.landade < this.slappta && (b = this.lista[this.landade % BEN]) && u >= b.t0 + SEGER.fall;) (this.landade += 1), this.landar(b);
    if (this.klar >= 0) this.klar += dt;
    else if (regnar > (this.antal ? 0 : 1.2) && this.landade >= this.antal) (this.klar = 0), this.jubel();
    if (this.lamnar >= 0) this.lamnar += dt;
    else if (this.klar > (this.alla ? SEGER.band.vila : SEGER.vila)) this.ga();
    if (this.tal && this.tal.textContent !== String(this.landade)) this.tal.textContent = String(this.landade);
    this.ljuden();
  }
  private slapp() {
    const n = this.slappta++, k = (n * 0.7548777 + 0.3) % 1, r = SKALEN.hal * 0.92 * sqrt(k), a = n * 0.5698403 * 2 * P, forra = this.lista[(n - 1 + BEN) % BEN], t0 = max(this.u + slump(n, 1) * 0.03, n && forra ? forra.t0 : 0);
    // Då och då fångar någon av hundarna ett i luften.
    let mun: Ett['mun'] = -1;
    for (const i of [0, 1] as const) if (mun < 0 && this.u > 2.9 + i * 0.7 && t0 - this.hugg[i] > 1.5 && this.antal - n > 12) (mun = i), (this.hugg[i] = t0 + SEGER.fall);
    this.lista[n % BEN] = { t0, r, x: sin(a) * r, z: cos(a) * r, q: new Q().setFromEuler(new THREE.Euler((slump(n, 2) - 0.5) * 0.9, slump(n, 3) * 2 * P, (slump(n, 4) - 0.5) * 0.9, 'YXZ')), axel: new V(slump(n, 5) - 0.5, slump(n, 6) - 0.5, slump(n, 7) - 0.5).normalize(), snurr: 7 + slump(n, 8) * 9, nr: n, mun };
  }
  private landar(b: Ett) {
    if (b.mun >= 0) return ljud.mums();
    if (this.u - this.senast < 0.085) return;
    // Högre och högre toner ju mer som ligger i skålen, så att man hör hur den fylls.
    this.senast = this.u;
    const hojd = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2][(this.ton = (this.ton + 1 + Math.floor(slump(b.nr, 9) * 2)) % 6)] * blanda(0.9, 1.35, this.landade / max(1, this.antal));
    if (!spela('godis', { styrka: 0.17, fart: hojd, slump: 0, nr: 0 })) tonen(698 * hojd, 698 * hojd, 0.09, { styrka: 0.06 });
    spela('klick', { styrka: 0.1, fart: 1.5, slump: 0.4 });
  }
  private jubel() {
    ljud.fanfar();
    spela('skratt', { styrka: 0.48, om: 0.25, nr: 1 });
    spela('glitter', { styrka: 0.3 });
    if (this.antal) ljud.skall(true, 0.5), ljud.skall(false, 0.75);
    const span = this.tal?.closest('.tal');
    span?.animate([{ scale: '1' }, { scale: '1.28', offset: 0.35 }, { scale: '1' }], { duration: 620, easing: 'cubic-bezier(.3,0,.4,1.6)' });
  }
  private en(namn: string, vid: number, nu: number, f: () => void) {
    if (nu < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    if (nu - vid < 0.4) f();
  }
  private ljuden() {
    const { u } = this;
    this.en('faller', SEGER.faller - 0.1, u, () => tonen(1250, 330, SEGER.duns - SEGER.faller + 0.08, { typ: 'sine', styrka: 0.12 }));
    this.en('duns', SEGER.duns, u, () => {
      ljud.duns(0.62, 'tra-duns');
      spela('skal-duns', { styrka: 0.52, fart: 0.7 });
      // Plåten ringer till, och alla flämtar.
      [392, 587, 988].forEach((h, i) => tonen(h, h * 0.995, 0.9 - i * 0.2, { typ: 'sine', styrka: 0.1 - i * 0.02 }));
      [520, 700, 880].forEach((h, i) => tonen(h, h * 1.5, 0.16, { typ: 'triangle', styrka: 0.07, om: 0.1 + i * 0.05 }));
    });
    this.en('ur', UR.hopp, u, () => (spela('studs', { styrka: 0.35, fart: 1.2 }), spela('papper', { styrka: 0.3 })));
    this.en('ner', UR.ner, u, () => ljud.steg('tra', 0.4));
    for (let i = 0; i < 9; i++) this.en(`tass${i}`, 1.3 + i * 0.13, u, () => ljud.steg('tra', 0.16));
    if (!this.alla || this.klar < 0) return;
    const { upp, ut, pa } = SEGER.band;
    this.en('band', upp, this.klar, () => (spela('glitter', { styrka: 0.4, nr: 1 }), [349, 440, 523, 698, 880, 1047, 1397].forEach((h, i) => tonen(h, h, 0.55, { typ: 'sine', styrka: 0.12, om: i * 0.12 }))));
    this.en('flyger', ut, this.klar, () => spela('svep', { styrka: 0.4, fart: 1.3 }));
    this.en('pa', pa, this.klar, () => (ljud.las(), spela('ding', { styrka: 0.5 }), spela('glitter', { styrka: 0.4, nr: 2 }), [698, 880, 1047, 1397].forEach((h) => tonen(h, h, 1.1, { styrka: 0.09, om: 0.05 }))));
    this.en('glada', pa + 0.45, this.klar, () => (ljud.skall(true), ljud.skall(false, 0.22)));
  }

  // ---------- Hundarna ----------
  /** Var hunden är, i rummets mått: Echo är 0 och Kåda 1. */
  hunden(nr: 0 | 1) {
    const { u } = this, { k, fran, till, v, hem } = VAGEN[nr], f = klam((u - fran) / (till - fran)), s = f * f * (3 - 2 * f) * 0.4 + f * 0.6, p = k.getPointAt(klam(s)), d = k.getTangentAt(klam(s)), langd = k.getLength(), hopp0 = 0.12 * max(0, sin(klam((u - SEGER.duns) / 0.3) * P));
    let x = p.x, z = p.z, y = 0, vinkel = Math.atan2(d.x, d.z), gang = f > 0 && f < 1 ? klam(langd / (till - fran) / 5.5) : 0;
    const stilla = nr ? 5.9 - 2 * P : 0.12;
    if (nr === 0 && u < UR.ner) {
      // Ur kassen i ett skutt.
      const g = klam((u - UR.hopp) / (UR.ner - UR.hopp)), a = k.getPointAt(0);
      x = blanda(hem[0], a.x, g);
      z = blanda(hem[1], a.z, g);
      y = 4 * 0.85 * g * (1 - g) + hopp0;
      vinkel = blanda(stilla, vinkel, mjuk(g, 0, 0.8));
    } else if (nr === 1) {
      vinkel = blanda(stilla, vinkel, mjuk(u, 1, 1.3));
      const g = klam((s - 0.1) / 0.24);
      y = (g > 0 && g < 1 ? 4 * 0.62 * g * (1 - g) : 0) + (u < 1.1 ? hopp0 : 0);
    }
    // Framme vänder de sig mot skålen, och till halsbanden mot kameran.
    const fram = mjuk(u, till - 0.22, till + 0.22), mot = this.alla ? mjuk(this.klar, 0.15, 0.7) : 0;
    vinkel += (narmast(v, vinkel) - vinkel) * fram;
    vinkel += (narmast(nr ? -0.5 : 0.5, vinkel) - vinkel) * mot;
    return { x: x + (nr ? 0.25 : -0.3) * mot, y, z: z + 0.35 * mot, vinkel, gang, fram, mot };
  }
  /** Rörelserna, ovanpå hundens vanliga. */
  hundarna(hundar: { h: Hund; nr: 0 | 1 }[], tid: number) {
    const { u, klar } = this;
    for (const { h, nr } of hundar) {
      const { f } = h, q = this.hunden(nr), regnar = q.fram * (this.klar < 0 ? 1 : 1 - mjuk(klar, 0, 0.4)), d = u - this.hugg[nr], nafs = regnar * mjuk(d, -0.32, -0.06) * (1 - mjuk(d, 0, 0.12)), tugg = regnar * (d > 0 && d < 0.75 ? abs(sin(d * 19)) * (1 - d / 0.75) : 0), glad = klar >= 0 ? mjuk(klar, 0, 0.3) : 0;
      h.hallning = { fart: q.gang, luft: q.y > 0.05 && u > UR.hopp, titta: { sida: 0, upp: 0.1 + 0.42 * regnar + 0.3 * nafs + 0.25 * (1 - q.fram) * mjuk(u, 0.1, 0.4) * (1 - mjuk(u, 0.9, 1.1)) } };
      if (nr === 0) {
        const ur = 1 - klam((u - UR.hopp) / (UR.ner - UR.hopp));
        if (ur > 0) {
          // Som i slutet av uppackningen: tassarna på kassens kant och huvudet över den.
          f.g.position.y += 0.27 * ur * f.g.scale.x;
          resSig(h, 1.2 * ur, 0.62, 0.35);
          f.huvud.rotation.x += 0.98 * ur;
        }
        // Han når inte annars: framtassarna på skålens kant.
        const uppe = q.fram * (1 - q.mot);
        resSig(h, 0.62 * uppe + 0.05 * nafs, 0.95, 0.3);
        f.huvud.rotation.x += 0.4 * uppe - 0.35 * nafs;
      } else sitt(h, 1 - mjuk(u, 0.98, 1.2));
      sitt(h, q.mot * 0.9);
      // Munnen är öppen i regnet, och smäller igen om det som faller i den.
      const gap = max(regnar * 0.75, nafs * 1.15, glad * (0.7 + 0.3 * sin(tid * 7 + nr))) * (1 - 0.8 * tugg);
      f.gap.visible = gap > 0.12;
      if (f.gap.visible) f.gap.scale.set(0.95, gap, 0.9);
      f.huvud.rotation.x += tugg * 0.12;
      f.svans.rotation.y += sin(tid * 16 + nr) * 0.55 * max(regnar, glad);
      f.kropp.rotation.y += sin(tid * 16 + nr + 0.7) * 0.05 * max(regnar, glad);
      if (glad > 0 && !this.alla) f.g.position.y += 0.2 * abs(sin(klar * 6.4 + nr)) * (1 - mjuk(klar, 1.4, 1.9)) * f.g.scale.x;
    }
  }

  // ---------- Bilden ----------
  kamera(): { p: P3; m: P3; fov: number } {
    const f = mjuk(this.u, 0.05, 1.55), g = mjuk(this.lamnar, 0, SEGER.ut), skak = this.u > SEGER.duns ? exp(-(this.u - SEGER.duns) * 6) * sin((this.u - SEGER.duns) * 34) * 0.07 : 0, b3 = (a: P3, b: P3, k: number): P3 => [blanda(a[0], b[0], k), blanda(a[1], b[1], k), blanda(a[2], b[2], k)], nara = mjuk(this.klar, 0, 1.6) * (this.alla ? 1 : 0.4);
    const p = b3(b3([0.72, 2.08, -3.15], [0, 2.8, 0.9], f), [0, 2.55, 0.35], nara), m = b3([0.04, 1.2, -9], [0, 1.22, -9.1], f), q = b3(p, [0, 3.5, -5.2], g);
    return { p: [q[0], q[1] + skak, q[2]], m: b3([m[0], m[1] + skak * 0.6, m[2]], [0, 3.35, -15.4], g), fov: blanda(blanda(37, 49.5, f), 42, g) };
  }
  rita(vy: Varldsvy, hundar: { h: Hund; nr: 0 | 1 }[], tid: number, dt: number, farg: string, form: number) {
    const { u, skal } = this, { faller, duns, fall } = SEGER;
    // ---------- Skålen faller, trycks ihop och gungar ett slag ----------
    const f = klam((u - faller) / (duns - faller)), e = u - duns, stuk = e > 0 ? exp(-e * 7) * cos(e * 21) * 0.17 : -0.07 * f, vagg = e > 0 ? exp(-e * 3.6) * sin(e * 15) * 0.055 : 0.1 * (1 - f);
    skal.visible = u > faller - 0.02;
    skal.position.y = 8 * (1 - f * f) + (e > 0 ? 0.13 * exp(-e * 5) * abs(sin(e * 9)) : 0);
    skal.scale.set(1 + stuk * 0.5, 1 - stuk, 1 + stuk * 0.5);
    skal.rotation.set(vagg * 0.6, 0, vagg);
    this.en('damm', duns, u, () => { const p = this.g.localToWorld(new V(SKALEN.x, 0.1, SKALEN.z + 0.6)); for (const s of [-1.4, 0, 1.4]) vy.puff(p.x + s, p.y, p.z, '#fff3dc', 9, 3); });
    // ---------- Högen ----------
    const mal = this.antal ? (this.landade / this.antal) * blanda(0.4, 1, this.antal / max(1, this.av)) : 0;
    this.niva += (mal - this.niva) * min(1, dt * 5);
    const N = this.niva;
    this.hog.visible = this.landade > 6;
    this.hog.position.y = botten(N) - 0.075;
    this.hog.scale.set(1, kupol(N), 1);
    // ---------- Benen ----------
    this.g.updateWorldMatrix(true, false);
    skal.updateMatrixWorld(true);
    for (const { h, nr } of hundar) { h.f.gap.updateWorldMatrix(true, false); skal.worldToLocal(h.f.gap.getWorldPosition(this.mun[nr])); }
    const { m, k } = this.regn, M = new THREE.Matrix4(), p = new V(), q = new Q(), lut = new Q(), normal = new V(), ett = new V(1, 1, 1), noll = new M4().makeScale(0, 0, 0);
    for (let i = 0; i < BEN; i++) {
      const b = this.lista[i];
      if (!b || u < b.t0) { m.setMatrixAt(i, noll); continue; }
      const g = (u - b.t0) / fall, langs = 0.3 * g + 0.7 * g * g;
      if (g < 1) {
        const mun = b.mun >= 0 ? this.mun[b.mun] : null, x1 = mun ? mun.x : b.x, y1 = mun ? mun.y : ytan(b.r, N) + 0.05, z1 = mun ? mun.z : b.z;
        p.set(blanda(mun ? x1 * 0.75 : b.x * 0.5, x1, g), blanda(5.4, y1, langs), blanda(z1 * 0.5, z1, g));
        q.setFromAxisAngle(b.axel, b.snurr * (1 - g)).multiply(b.q);
      } else {
        if (b.mun >= 0) { m.setMatrixAt(i, noll); continue; }
        // De ligger kvar överst medan högen växer, och sjunker undan precis innan de används igen.
        const gammal = mjuk((this.slappta - b.nr) / BEN, 0.72, 1), e = (g - 1) * fall, s = 0.06, h0 = ytan(b.r, N), d0 = b.r > s ? (ytan(b.r + s, N) - ytan(b.r - s, N)) / (2 * s) : 0;
        p.set(b.x, h0 + 0.045 + 0.1 * exp(-e * 9) * abs(sin(e * 17)) - 0.22 * gammal, b.z);
        normal.set(b.r ? (-d0 * b.x) / b.r : 0, 1, b.r ? (-d0 * b.z) / b.r : 0).normalize();
        q.copy(lut.setFromUnitVectors(UPP, normal)).multiply(b.q);
      }
      m.setMatrixAt(i, M.compose(p, q, ett));
    }
    m.instanceMatrix.needsUpdate = true;
    m.visible = k.visible = this.slappta > 0;
    this.banda(vy, hundar, tid);
    this.konfetti();
    // ---------- Knapparna: tryck, så går det fortare ----------
    this.skvatt = max(0, this.skvatt - dt * 5);
    for (const { h, nr } of hundar) {
      const knapp = this.knappar[nr];
      h.f.g.updateWorldMatrix(true, false);
      this.g.worldToLocal(h.f.g.getWorldPosition(p));
      knapp.g.position.set(p.x + (nr ? 0.62 : -0.62), nr ? 2.25 : 1.95, p.z);
      knapp.rita(tid, dt, u > SEGER.regn + 0.9 && this.klar < 0 && this.antal - this.slappta > 20);
      knapp.g.scale.multiplyScalar(1 - 0.16 * this.skvatt);
    }
    this.dis.rita(mjuk(this.lamnar, 0.35, SEGER.ut - 0.08), farg, form);
  }
  /** Halsbanden stiger ur högen, snurrar ut åt var sitt håll och lägger sig över huvudet på hundarna. */
  private banda(vy: Varldsvy, hundar: { h: Hund; nr: 0 | 1 }[], tid: number) {
    if (!this.alla || this.klar < 0) return;
    const { upp, ut, pa: pahalsen } = SEGER.band, t = this.klar;
    for (const { h, nr } of hundar) {
      const b = this.banden[nr], { o } = b, f = h.f, sida = nr ? 1 : -1;
      b.sken.value = 0.42 + 0.12 * sin(tid * 2.4 + nr) + 0.9 * exp(-max(0, t - pahalsen) * 3) * +(t > pahalsen);
      o.visible = t > upp;
      if (t >= pahalsen) {
        if (this.pa[nr]) continue;
        this.pa[nr] = true;
        o.position.copy(b.plats);
        o.quaternion.identity();
        o.scale.setScalar(1);
        f.kropp.add(o);
        const p = f.kropp.localToWorld(b.plats.clone());
        vy.puff(p.x, p.y, p.z, '#ffe27a', 16, 4);
        continue;
      }
      if (t <= upp) continue;
      // Dit det ska: halsen, i de här måtten.
      f.kropp.updateWorldMatrix(true, false);
      const mal = new M4().copy(this.g.matrixWorld).invert().multiply(f.kropp.matrixWorld).multiply(new M4().makeTranslation(b.plats)), p1 = new V(), q1 = new Q(), s1 = new V();
      mal.decompose(p1, q1, s1);
      const a = mjuk(t, upp, ut), c = mjuk(t, ut, pahalsen), hog = new V(sida * 0.95 * mjuk(t, upp + 0.35, ut), blanda(1.1, 2.55, a), SKALEN.z + 0.55 * a), over = p1.clone().add(new V(0, 1.5, 0.1));
      o.position.copy(hog).lerp(over, mjuk(c, 0, 0.62)).lerp(p1, mjuk(c, 0.42, 1));
      o.quaternion.setFromEuler(new THREE.Euler(0.35 * (1 - c), (t - upp) * 5.5 * sida, 0)).slerp(q1, mjuk(c, 0.1, 0.75));
      o.scale.copy(s1).multiplyScalar(blanda(0.5, 1.75, a) * blanda(1, 1 / 1.75, mjuk(c, 0.72, 1)));
    }
  }
  /** Rundlar från hålslaget, i alla kontorets färger, som singlar ner när allt är räknat. */
  private konfetti() {
    const t = this.klar - 0.05, { papper } = this;
    papper.visible = t > 0;
    if (t <= 0) return;
    const M = new M4(), p = new V(), q = new Q(), s = new V(1, 1, 1);
    for (let i = 0; i < PAPPER; i++) {
      const t0 = slump(i, 31) * 1.7, e = t - t0, fart = 1.15 + slump(i, 32) * 0.6, y = 5.3 - fart * max(0, e), ner = y < 0.06;
      p.set((slump(i, 33) - 0.5) * 9 + (ner ? 0 : sin(e * 2.6 + i) * 0.22), max(0.06, y), -1.6 - slump(i, 34) * 6.4);
      q.setFromEuler(ner ? new THREE.Euler(-P / 2, 0, i) : new THREE.Euler(e * 3.1 + i, e * 2.3 + i * 2, 0));
      papper.setMatrixAt(i, M.compose(p, q, e < 0 ? s.setScalar(0) : s.setScalar(1)));
    }
    papper.instanceMatrix.needsUpdate = true;
  }
}
const M4 = THREE.Matrix4;
/** Samma vinkel, men närmaste vägen dit. */
const narmast = (v: number, fran: number) => v + 2 * P * Math.round((fran - v) / (2 * P));
