import * as THREE from 'three';
import { DORR } from '../../regler/kontor/dorren';
import type { HundLage, Varld } from '../../regler/varld';
import { dimma, slapp } from '../former';
import { runt, spela } from '../inspelat';
import { akning, blanda, klam, mellan, mjuk, type Nyckel, type P3 } from '../kameravag';
import type { Bilden } from '../kapitelvy';
import { ljud, tonen } from '../ljud';
import type { Varldsvy } from '../varldsvy';
import type { Framkomst, Utsikt } from '../vy';
import { Duva } from './duvan';
import { film, type Filmen } from './film';
import { Farkost, Halskiva } from './halet';
import { Sloja, tackt } from './slojan';
import { Staden } from './taken';

/**
 * Andra halvan av det svarta hålet, i kapitlets egen värld. Helikoptern ploppar ut högt över staden på morgonen. Rotorn hostar och stannar, hålet blir en prick, säger plopp och är borta.
 * Det är alldeles stilla, tills en duva sätter sig på rotorn. Då singlar de ner som ett lönnfrö och landar mjukt bredvid den röda bilen utanför entrén.
 */
const V = THREE.Vector3, P = Math.PI, { sin, cos, max, min, abs } = Math;
/** Sekunder efter klippet: när de ploppar ut, rotorn hostar och stannar, hålet krymper och är borta, duvan sätter sig, de faller, står på marken, Echo och Kåda hoppar ut, kameran släpper och slutet. */
export const LAND = { ut: 0.65, hostar: 1.45, stannar: 2.05, krymper: 2.25, plopp: 2.8, duva: 3.4, faller: 3.7, nere: 8.4, echo: 8.75, kada: 9.1, hopp: 0.5, hem: 9.5, slut: 11.6 } as const;
/** Hålets mitt, platsen där de hänger i luften, och där de landar: på övergångsstället framför entrén, där den röda bilen står. */
const HALET: P3 = [11, 88, 82], HANG: P3 = [4.5, 84.5, 98], MARKEN: P3 = [1.2, 0.02, 17.2];
const NER = new THREE.CatmullRomCurve3([HANG, [6, 72, 91], [1.5, 54, 73], [3.6, 35, 53], [1.6, 17, 34], [1.2, 5.5, 21.5], MARKEN].map((q) => new V(...q)), false, 'centripetal');
/** Drygt fyra varv, så att man ser dem från sidan när de är nere. */
const SNURR = P * 9 - 1.25;
/** Hur långt de har fallit, 0–1. De faller fort i mitten och landar mjukt. */
const fallet = (t: number) => { const f = klam((t - LAND.faller) / (LAND.nere - LAND.faller)); return f < 0.22 ? (f * f) / (2 * 0.22) / 0.77 : f < 0.76 ? (f - 0.11) / 0.77 : 1 - ((1 - f) ** 2 / (2 * 0.24)) / 0.77; };

/** Helikopterns plats och vridning vid tiden `t`. */
export function farden(t: number): { p: THREE.Vector3; gir: number; nick: number; rull: number } {
  const ut = mjuk(t, LAND.ut, LAND.hostar + 0.4), f = fallet(t), svang = klam(f * 5) * klam((1 - f) * 3), p = t < LAND.faller ? new V(...HALET).lerp(new V(...HANG), 1 - (1 - ut) ** 1.5) : NER.getPointAt(klam(f)), gir = SNURR * f, still = mjuk(t, 1.2, 2) * (1 - mjuk(t, LAND.faller, LAND.faller + 0.4));
  // Den cirklar runt sin väg, som ett frö i vinden.
  p.x += 1.7 * svang * sin(gir * 0.5);
  p.z += 1.2 * svang * cos(gir * 0.5);
  p.y += 1.2 * sin(ut * P) + 0.1 * still * sin(t * 2.2) - 0.16 * mellan(t, LAND.duva, LAND.faller + 0.1, 0.08);
  // Stöten när den står på marken.
  const s = t - LAND.nere;
  return { p, gir, nick: 0.1 * still * sin(t * 1.6) - 0.3 * (1 - ut) * (t > LAND.ut ? 1 : 0) + 0.2 * svang, rull: 0.3 * svang + 0.05 * still * sin(t * 2.7) + 0.09 * mellan(t, LAND.duva, LAND.faller + 0.4, 0.1) + (s > 0 ? 0.035 * Math.exp(-s * 6) * sin(s * 22) : 0) };
}
const nere = farden(99);
/** En plats i helikoptern, i världens mått, när den står på marken. */
const urHelin = (q: THREE.Vector3) => q.clone().applyEuler(new THREE.Euler(nere.nick, nere.gir, nere.rull, 'YXZ')).add(nere.p);
/** Där hundarna landar när de har hoppat ut över nosen. */
const FRAMFOR: Record<'liten' | 'stor', P3> = { liten: [4.7, 0, 15.6], stor: [4.1, 0, 14.8] };
/** Vägen från helikoptern till platsen där spelet börjar: en mjuk böj som kommer fram rakt på. */
function loppet(liten: boolean, hem: HundLage, s: number): { x: number; z: number; dx: number; dz: number; fart: number } {
  const [ax, , az] = FRAMFOR[liten ? 'liten' : 'stor'], cx = hem.x, cz = hem.z + 7.4, tid = liten ? 1.6 : 1.62, u = klam(s / tid), f = u < 0.75 ? (u * u * 0.3 + u * 0.7) / 0.86 : 0;
  // Bromsar in på slutet.
  const f1 = (0.75 * 0.75 * 0.3 + 0.75 * 0.7) / 0.86, k = (u - 0.75) / 0.25, g = u < 0.75 ? f : f1 + (1 - f1) * (1 - (1 - k) ** 1.6), e = 1 - g;
  const x = e * e * ax + 2 * e * g * cx + g * g * hem.x, z = e * e * az + 2 * e * g * cz + g * g * hem.z, dx = 2 * e * (cx - ax) + 2 * g * (hem.x - cx), dz = 2 * e * (cz - az) + 2 * g * (hem.z - cz);
  return { x, z, dx, dz, fart: s >= tid ? 0 : u < 0.75 ? 7.4 : 7.4 * (1 - k) };
}

/** Kameran, räknat från helikoptern: varifrån, mot vad och synvinkeln. Den ser mot dörren hela tiden. */
const RUNT: Nyckel[] = [
  [0, [-1.5, -1.6, 17], [2, 1, -4]], [LAND.hostar, [1.7, 1.2, 11], [0.7, 2.2, 0]], [2.2, [1.4, 1.5, 9.2], [0.6, 2.4, 0]], [LAND.faller, [1.1, 1.8, 8.6], [0.2, 2.5, 0]],
  [4.6, [2.6, 8.4, 11.4], [0, 0.6, -2]], [6.2, [2.4, 8.6, 12.2], [0, 0, -4]], [7.5, [-0.4, 5.6, 12.4], [0, 0.9, -2]], [8.5, [-0.4, 3.9, 10.2], [0.7, 1.5, -1]], [9.6, [-0.6, 4.8, 10.8], [0.4, 1.4, -3.5]], [12, [-1, 6, 11], [-1, 1.6, -6]],
];
const FOV = 36;

export class Lonnfroet implements Framkomst, Filmen {
  t = 0;
  fore: HundLage[];
  readonly farkost = new Farkost();
  readonly duva = new Duva();
  readonly staden: Staden;
  /** Kassen, som hoppar av när de landar. */
  readonly kassen: THREE.Object3D = this.farkost.last;
  private hal = new Halskiva();
  private sloja = new Sloja();
  private start: HundLage[];
  private liten: 0 | 1;
  private stor: 0 | 1;
  private gjort = new Set<string>();
  private kam = new THREE.PerspectiveCamera();
  private skugga: { left: number; right: number; top: number; bottom: number; near: number; far: number; normalBias: number } | null = null;
  private sol: THREE.DirectionalLight | null = null;

  constructor(private v: Varld, private vy: Varldsvy, private skall: (hund: number) => void) {
    this.start = v.hundar.map((h) => ({ ...h }));
    this.fore = this.start;
    this.liten = v.med('skall') as 0 | 1;
    this.stor = v.med('klibb') as 0 | 1;
    this.staden = new Staden(vy);
    this.farkost.g.rotation.order = 'YXZ';
    vy.rot.add(this.farkost.g, this.duva.g, this.hal.m, this.sloja.m);
    vy.film = true;
    film.nu = this;
    this.steg(0);
  }

  get skylt() { return this.t >= LAND.slut - 0.9; }
  get slut() { return this.t >= LAND.slut; }
  hoppa(helt = false) {
    this.t = helt ? LAND.slut : max(this.t, LAND.nere - 0.1);
    this.steg(0);
  }
  /** Allt läggs tillbaka precis som det var. */
  stang() {
    if (film.nu === this) film.nu = null;
    this.vy.film = false;
    this.v.hundar.forEach((h, i) => Object.assign(h, this.start[i]));
    this.staden.stang();
    for (const o of [this.farkost.g, this.kassen, this.duva.g, this.hal.m, this.sloja.m]) (o.removeFromParent(), slapp(o));
    if (this.sol && this.skugga) {
      const { normalBias, ...ruta } = this.skugga;
      this.sol.shadow.normalBias = normalBias;
      Object.assign(this.sol.shadow.camera, ruta).updateProjectionMatrix();
    }
  }

  steg(dt: number) {
    const t = (this.t += dt), F = farden(t), vrid = new THREE.Quaternion().setFromEuler(new THREE.Euler(F.nick, F.gir, F.rull, 'YXZ'));
    this.fore = this.v.hundar.map((h, i) => {
      const forr = { ...h }, hem = this.start[i], liten = i === this.liten, s = t - (liten ? LAND.echo : LAND.kada), sate = Farkost.sate(liten);
      if (s < 0) {
        const q = sate.applyQuaternion(vrid).add(F.p);
        Object.assign(h, { ombord: 'film', paMarken: true, vx: 0, vy: 0, vz: 0, x: q.x, y: q.y, z: q.z, vinkel: F.gir % (P * 2) });
      } else if (s < LAND.hopp) {
        const a = urHelin(sate), b = FRAMFOR[liten ? 'liten' : 'stor'], f = s / LAND.hopp, topp = liten ? 1.35 : 1.25;
        Object.assign(h, { ombord: '', paMarken: false, x: blanda(a.x, b[0], f), y: blanda(a.y, 0, f) + 4 * topp * f * (1 - f), z: blanda(a.z, b[2], f), vx: (b[0] - a.x) / LAND.hopp, vz: (b[2] - a.z) / LAND.hopp, vy: (4 * topp * (1 - 2 * f) - a.y) / LAND.hopp, vinkel: blanda(SNURR % (P * 2), P - Math.atan2(hem.x - b[0], b[2] - hem.z - 7.4), f) });
      } else {
        const L = loppet(liten, hem, s - LAND.hopp), l = Math.hypot(L.dx, L.dz) || 1;
        if (L.fart <= 0) Object.assign(h, hem, { ombord: '', antalFormaga: h.antalFormaga });
        else Object.assign(h, { ombord: '', paMarken: true, x: L.x, y: 0, z: L.z, vx: (L.dx / l) * L.fart, vy: 0, vz: (L.dz / l) * L.fart, vinkel: P - Math.atan2(L.dx, -L.dz) });
      }
      return forr;
    });
    this.vy.film = t < LAND.hem + 1.2;
    this.ljuden(t);
  }

  flyg(kam: THREE.PerspectiveCamera): Utsikt {
    const t = this.t, form = kam.aspect, framat = new V(0, 0, -1).applyQuaternion(kam.quaternion), hemma = kam.position.clone(), hem = mjuk(t, LAND.hem, LAND.slut), smal = max(1, 1.5 / form), [ut, mal] = akning(RUNT, t);
    // Kameran hänger inte med på en gång när de faller. Den följer vägen, inte snurrandet.
    const s = t < LAND.faller ? t : max(LAND.faller, t - 0.3 * (1 - mjuk(t, 6.8, LAND.nere))), f = fallet(s), mitt = t < LAND.hostar + 0.4 ? farden(s).p : s <= LAND.faller ? new V(...HANG) : NER.getPointAt(klam(f));
    if (t < LAND.hostar + 0.4) mitt.lerp(new V(...HANG), mjuk(t, 0, LAND.hostar));
    const p = mitt.clone().add(new V(ut[0], ut[1], ut[2] * smal)), m = mitt.clone().add(new V(...mal));
    p.y = max(p.y, 1.6);
    p.lerp(hemma, hem);
    m.lerp(hemma.addScaledVector(framat, 17.4), hem);
    kam.position.copy(p);
    kam.lookAt(m);
    kam.fov = blanda(42, FOV, hem);
    kam.updateMatrixWorld();
    this.kam.copy(kam);
    const dx = m.x - p.x, dz = m.z - p.z, l = Math.hypot(dx, dz) || 1, ga = min(13, l);
    return { x: p.x + (dx / l) * ga, z: p.z + (dz / l) * ga, riktning: dz / l, mer: 130 * (1 - mjuk(t, 6, 8.6)) + 24 * mjuk(t, 6, 8.6) * (1 - mjuk(t, 9.4, LAND.slut)), hem };
  }

  efter(vy: Varldsvy, bild: Bilden, tid: number, dt: number) {
    const { t } = this, F = farden(t), { g, heli } = this.farkost, kam = this.kam.position, u = t - LAND.ut, s = t - LAND.nere;
    // Ur hålet kommer den först lång och smal, sedan rund, och så darrar den till.
    const toj = u < 0 ? 0 : 0.9 * Math.exp(-u * 4.5) * cos(u * 15), duns = s > 0 ? 0.16 * Math.exp(-s * 9) * cos(s * 24) : 0, svart = klam(u / 0.22);
    g.visible = u > 0;
    g.position.copy(F.p);
    g.rotation.set(F.nick, F.gir, F.rull);
    g.scale.set((1 - toj * 0.35 + duns * 0.4) * svart, (1 - toj * 0.35 - duns) * svart, (1 + toj * 0.8 + duns * 0.4) * svart);
    // Hostar tre gånger och stannar. När de singlar vrids rotorn runt av luften.
    const host = t > LAND.hostar && t < LAND.stannar ? 0.5 + 0.5 * cos((t - LAND.hostar) * 14) : 1, luft = mjuk(t, LAND.faller + 0.3, 5) * (1 - mjuk(t, 7.6, LAND.nere + 0.3));
    heli.fart = max((1 - mjuk(t, LAND.hostar, LAND.stannar)) * host, 0.3 * luft);
    heli.rita(dt, t);
    g.updateMatrixWorld(true);
    this.hundarna(bild, tid, svart);
    this.lasten(t);
    this.duvan(t, tid);
    // Hålet krymper till en prick. Pricken darrar till och är borta.
    const r = 4.6 * mjuk(t, -0.4, 0.3) * (1 - 0.965 * mjuk(t, LAND.krymper, LAND.plopp - 0.1)) * (t > LAND.plopp - 0.12 ? 1 + 1.6 * mjuk(t, LAND.plopp - 0.12, LAND.plopp) : 1);
    this.hal.m.visible = t < LAND.plopp;
    this.hal.m.position.set(...HALET).y += 1.6;
    this.hal.m.scale.setScalar(max(0.001, r * (1 + 0.12 * mellan(t, LAND.ut - 0.05, LAND.ut + 0.25, 0.08))));
    this.hal.m.quaternion.copy(this.kam.quaternion);
    this.staden.rita(this.kam, t - 1.4, tid, F.p);
    this.sloja.rita(tackt(t, 0), '#fffdf4', '#ffeec4', this.kam.aspect, 28.6 + t * 1.6);
    // Det som finns inne i huset syns först när man är nära, och aldrig längre in än när spelet börjar.
    const grans = kam.z > 40 ? DORR.z - 1 : -34;
    for (const q of vy.bitar) if (q.z + (q.d ?? 0) / 2 < grans || q.z < -36) q.g.visible = false;
    this.ljuset(vy, bild, t, kam);
  }

  private hundarna(bild: Bilden, tid: number, svart: number) {
    const { t } = this, { g } = this.farkost;
    bild.hundar.forEach((h, i) => {
      const liten = i === this.liten, f = h.f, ute = t - (liten ? LAND.echo : LAND.kada);
      if (ute >= 0) { f.g.scale.setScalar(1); if (ute < LAND.hopp) h.hallning = { luft: true, vy: ute < LAND.hopp / 2 ? 3 : -3 }; return; }
      // Först glada, sedan ser de på rotorn, på varandra och på duvan. Sist blåser öronen åt alla håll.
      const rotor = mellan(t, LAND.hostar + 0.2, LAND.stannar + 0.5, 0.15), plopp = mellan(t, LAND.plopp + 0.02, LAND.duva - 0.05, 0.12), ovan = mellan(t, LAND.duva, LAND.faller + 0.15, 0.1), faller = mjuk(t, LAND.faller + 0.1, LAND.faller + 0.5) * (1 - mjuk(t, LAND.nere, LAND.nere + 0.2));
      h.hallning = { fart: 0, vy: 0, luft: false, titta: { sida: (liten ? 1 : -1) * 0.95 * plopp + 0.5 * faller * sin(tid * 5 + i * 2), upp: 0.15 + 0.6 * rotor + 0.65 * ovan } };
      f.g.position.copy(g.localToWorld(Farkost.sate(liten)));
      f.g.quaternion.copy(g.quaternion);
      f.g.scale.copy(g.scale);
      const vind = max(this.farkost.heli.fart * (1 - mjuk(t, LAND.hostar, LAND.stannar)), faller * 1.3);
      f.oron.forEach(({ m }, k) => { m.rotation.x -= (0.35 + 0.18 * sin(tid * 21 + k * 2 + i)) * vind; });
      const gap = max(mellan(t, LAND.ut, LAND.ut + 0.7, 0.12), faller, 0.5 * ovan);
      if (gap > 0.05) (f.gap.visible = true), f.gap.scale.set(0.95, 0.3 + 0.7 * gap, 0.9);
      f.g.visible = svart > 0;
    });
  }
  /** Kassen sitter fast tills de landar. Då hoppar den av och ställer sig på gatan. */
  private lasten(t: number) {
    const k = this.kassen, s = (t - LAND.nere - 0.06) / 0.5;
    if (s < 0) { if (k.parent !== this.farkost.g) this.farkost.g.add(k); k.position.copy(this.plats); k.rotation.set(0, P / 2, 0); return; }
    if (k.parent !== this.vy.rot) this.vy.rot.add(k);
    const a = urHelin(this.plats), f = klam(s), e = t - LAND.nere - 0.56, tryck = e > 0 ? 0.12 * Math.exp(-e * 8) * cos(e * 22) : 0;
    k.position.set(blanda(a.x, -2.4, f), blanda(a.y, 0.02, f) + 4.4 * f * (1 - f), blanda(a.z, 15.5, f));
    k.rotation.set(0, blanda((SNURR % (P * 2)) + P / 2, 0.35, f), 0.35 * sin(f * P) + 0.08 * (e > 0 ? Math.exp(-e * 5) * sin(e * 15) : 0));
    k.scale.set(1 + tryck * 0.4, 1 - tryck, 1 + tryck * 0.4);
  }
  private plats = this.kassen.position.clone();

  private duvan(t: number, tid: number) {
    const { duva } = this, { g } = this.farkost, topp = g.localToWorld(new V(0, 3.74, -0.45)), kom = mjuk(t, 2.3, LAND.duva), borta = max(0, t - LAND.faller - 0.12), q = duva.g.position;
    duva.g.visible = t > 2.2 && borta < 2.4;
    if (!duva.g.visible) return;
    if (borta <= 0) q.set(topp.x + 9 * (1 - kom), topp.y + 2.4 * (1 - kom) ** 2 + 0.5 * sin(kom * P), topp.z - 1.5 * (1 - kom));
    // När det faller under den flyger den vidare, åt sitt håll.
    else q.copy(this.lamnar).add(new V(-7 * borta, 1.6 * borta + 2 * borta * borta, -2 * borta));
    if (borta <= 0) this.lamnar.copy(q);
    duva.g.rotation.set(0, borta > 0 ? -P / 2 - 0.2 : blanda(-P / 2, 0.2, mjuk(t, LAND.duva - 0.25, LAND.duva + 0.05)), 0);
    duva.g.scale.setScalar(1.15);
    const flax = max(1 - mjuk(t, LAND.duva - 0.05, LAND.duva + 0.1), mjuk(borta, 0, 0.1));
    duva.rita({ flax, fas: 14 * t, radd: mjuk(borta, 0, 0.1), trott: 0, blick: { sida: 0.5 * sin(tid * 3) * (1 - flax), upp: -0.5 * (1 - flax) } }, tid);
  }
  private lamnar = new V();

  private ljuset(vy: Varldsvy, bild: Bilden, t: number, kam: THREE.Vector3) {
    const { sol } = bild, sk = sol.shadow.camera, ner = mjuk(t, 5.8, 8.6), fog = bild.scen.fog as THREE.Fog;
    if (!this.skugga) (this.sol = sol), (this.skugga = { left: sk.left, right: sk.right, top: sk.top, bottom: sk.bottom, near: sk.near, far: sk.far, normalBias: sol.shadow.normalBias });
    const S = this.skugga, q = t >= LAND.slut ? 1 : ner;
    if (q < 1) {
      // Uppifrån når skuggorna över hela staden. Rutan krymper medan de singlar ner.
      const mitt = new V(blanda(4, sol.target.position.x, q), 0, blanda(38, sol.target.position.z, q)), k = blanda(1.5, 1, q), halv = blanda(84, 0, q);
      sol.target.position.copy(mitt);
      sol.position.set(mitt.x - 14 * k, 34 * k, mitt.z + 20 * k);
      Object.assign(sk, { left: S.left * q - halv, right: S.right * q + halv, top: S.top * q + halv * 0.8, bottom: S.bottom * q - halv * 0.8, near: S.near, far: blanda(250, S.far, q) });
      sol.shadow.normalBias = blanda(0.16, S.normalBias, q);
    } else (Object.assign(sk, { left: S.left, right: S.right, top: S.top, bottom: S.bottom, near: S.near, far: S.far }), (sol.shadow.normalBias = S.normalBias));
    sk.updateProjectionMatrix();
    // Diset är djupt uppifrån, så att de bortre kvarteren bleknar mjukt.
    const u = 1 - mjuk(t, 8.6, LAND.slut);
    fog.near = dimma.nara.value = blanda(fog.near, 70, u);
    fog.far = dimma.langt.value = blanda(fog.far, 265, u);
    vy.fjarran.position.set(kam.x * 0.8, max(0, kam.y - 8.5) * 0.72, blanda(vy.fjarran.position.z, min(kam.z - 20, 60), u));
  }

  // ---------- Ljuden ----------
  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    if (this.t - vid < 0.4) f();
  }
  private ljuden(t: number) {
    const { liten, stor } = this, faller = mjuk(t, LAND.faller + 0.1, 4.6) * (1 - mjuk(t, 7.8, LAND.nere));
    if (t > 0 && t < LAND.nere) (runt('flakt', 0.4 * mjuk(t, LAND.ut, LAND.ut + 0.2) * (1 - mjuk(t, LAND.hostar, LAND.stannar)) + 0.22 * faller, 1.1 - 0.4 * faller), runt('miljo-vind', 0.16 + 0.42 * faller, 1.25));
    this.en('ut', LAND.ut - 0.03, () => (spela('plopp', { styrka: 0.7, fart: 0.7 }), tonen(180, 720, 0.2, { typ: 'sine', styrka: 0.2 }), ljud.skall(true, 0.25), ljud.skall(false, 0.42), this.skall(liten)));
    [0, 0.24, 0.45].forEach((om, i) => this.en(`host${i}`, LAND.hostar + om, () => { const { p } = farden(this.t); spela('spak', { styrka: 0.4, fart: 0.7 - i * 0.12 }); tonen(150 - i * 25, 70, 0.14, { typ: 'square', styrka: 0.07 }); this.vy.puff(p.x, p.y + 3, p.z - 1, '#6b6577', 7, 3); }));
    this.en('stannar', LAND.stannar, () => tonen(330, 98, 0.4, { typ: 'triangle', styrka: 0.1 }));
    this.en('krymper', LAND.krymper, () => tonen(392, 1175, LAND.plopp - LAND.krymper - 0.05, { typ: 'sine', styrka: 0.07 }));
    this.en('plopp', LAND.plopp, () => (spela('plopp', { styrka: 0.6, fart: 1.6 }), tonen(1175, 1568, 0.06, { typ: 'sine', styrka: 0.12 })));
    this.en('vingar', 2.95, () => spela('vingar', { styrka: 0.22, fart: 1.3 }));
    this.en('sitter', LAND.duva, () => (spela('klick', { styrka: 0.35, fart: 0.8 }), tonen(420, 300, 0.2, { typ: 'triangle', styrka: 0.1, om: 0.06 })));
    this.en('faller', LAND.faller, () => (tonen(784, 196, 1.3, { typ: 'sine', styrka: 0.17 }), spela('vingar', { styrka: 0.4, fart: 1.4 }), ljud.skall(true, 0.2), this.skall(liten)));
    // Ett litet svisch för varje varv, och en melodi som singlar neråt med dem.
    for (let i = 0; i < 9; i++) this.en(`varv${i}`, LAND.faller + 0.75 + i * 0.42, () => (spela('svep', { styrka: 0.24, fart: 0.95 + 0.1 * (i % 2), pan: i % 2 ? 0.4 : -0.4 }), tonen(1047 * 2 ** (-[0, 3, 5, 8, 10, 12, 15, 17, 20][i] / 12), 1047 * 2 ** (-[0, 3, 5, 8, 10, 12, 15, 17, 20][i] / 12), 0.4, { typ: 'sine', styrka: 0.1 })));
    this.en('nere', LAND.nere, () => { ljud.duns(0.3); spela('studs', { styrka: 0.3, fart: 0.7 }); for (const x of [-1.4, 0, 1.4]) this.vy.puff(MARKEN[0] + x, 0.2, MARKEN[2] - 0.8 + abs(x) * 0.4, '#e6dfd6', 7, 3); });
    this.en('kassen', LAND.nere + 0.56, () => (ljud.duns(0.22), this.vy.puff(-2.4, 0.15, 15.5, '#e6dfd6', 5, 2)));
    this.en('ding', LAND.nere + 0.3, () => spela('ding', { styrka: 0.25, fart: 1.1 }));
    ([[liten, LAND.echo], [stor, LAND.kada]] as const).forEach(([i, vid]) => {
      this.en(`hopp${i}`, vid, () => spela('svep', { styrka: 0.2, fart: i === liten ? 1.6 : 1.1 }));
      this.en(`ner${i}`, vid + LAND.hopp, () => { const h = this.v.hundar[i]; ljud.duns(i === stor ? 0.32 : 0.18); this.vy.puff(h.x, 0.15, h.z, '#e6dfd6', 5, 2); });
    });
    this.en('glad', LAND.echo + 1, () => (ljud.skall(true), this.skall(liten)));
  }
}
