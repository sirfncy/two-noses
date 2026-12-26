import * as THREE from 'three';
import type { Karaktar } from '../../karaktarer';
import type { HundLage, Varld } from '../../regler/varld';
import { slapp, slump } from '../former';
import { runt, spela } from '../inspelat';
import { akning, blanda, klam, mellan, mjuk, type Nyckel, type P3 } from '../kameravag';
import type { Bilden } from '../kapitelvy';
import { film, type Filmen } from '../kontor/film';
import { Samling } from '../kontor/samling';
import { Sloja, tackt } from '../kontor/slojan';
import { akPa, Luftvag, SLAP, slapet, stjarnton, TJOCK, type Akare } from '../kontor/stjarnvag';
import { handtaget, packadKasse } from '../kontor/vaskan';
import { ljud, tonen } from '../ljud';
import { Rok } from '../rok';
import { Langsvans } from '../svans';
import type { Varldsvy } from '../varldsvy';
import type { Framkomst, Utsikt } from '../vy';
import { Fallstjarna, STEN, strackan } from './fallstjarna';
import { kamelen, posera, type Kamelbild } from './kameler';
import { Korn } from './korn';
import { yta } from './mark';
import { gryning } from './stamning';

/**
 * Andra halvan av stjärnfallet, i kapitlets egen värld. Stjärnan faller över en nattblå öken, slår i krönet på den största dynen och blir en pulka.
 * De svänger ner genom sanden, flyger över en kamel som vaknar till, och bromsar vid starten. Stjärnan plingar en sista gång och blir en liten sten.
 * Under färden går solen upp, och när Kåda har nosat på stenen springer de fram till platsen där kapitlet börjar.
 */
const V = THREE.Vector3, { sin, max, atan2, hypot } = Math;
/** Sekunder efter klippet: när de bromsar, står stilla, när stjärnan plingar, är en sten, när de springer, är framme, och slutet. */
export const LAND = { broms: 7.2, still: 8.5, reser: 8.5, pling: 9.05, sten: 9.6, nosar: 9.4, spring: 10.3, framme: 12.15, slut: 12.5 } as const;
const FARTER = [[0, 36], [2.6, 36], [3.4, 25], [LAND.broms, 23], [LAND.still, 0]] as const, HELA = strackan(FARTER, 99);

/** Dynens spår uppifrån, från krönet ner till starten. Höjden är alltid sandens egen. */
const SPARET = new THREE.CatmullRomCurve3(([[-4, 127], [4.5, 110], [9.4, 93], [4, 75], [-5.4, 57], [-7.6, 42], [-3, 28], [0, 18], [0, 10.4]] as const).map(([x, z]) => new V(x, 0, z)), false, 'centripetal');
const PA_MARKEN = SPARET.getSpacedPoints(30).map((p): P3 => [p.x, yta(p.x, p.z) + 0.08, p.z]);
export const NERVAGEN = new Luftvag([[-33, 118, 226], [-25, 95, 196], [-16, 74, 168], [-9, 57.5, 146], ...PA_MARKEN], 3, 0.42);
export const SLUTET = NERVAGEN.langd;
export const framkort = (t: number) => SLUTET - HELA + strackan(FARTER, t);
/** Var på vägen något är, räknat i z. Där börjar sanden, och där ligger kamelen. */
const vidZ = (z: number) => { let a = 0, b = SLUTET; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (NERVAGEN.vid(m).p.z > z) a = m; else b = m; } return a; };
const nar = (s: number) => { let a = 0, b: number = LAND.still; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (framkort(m) < s) a = m; else b = m; } return a; };
export const KRONET = vidZ(125), KAMELEN = vidZ(58), NEDSLAG = nar(KRONET);
/** Hoppet över kamelen: hur långt före och efter den, och hur högt. */
const HOPP = [KAMELEN - 11, KAMELEN + 9.5, 3.9] as const, STUDS = [KRONET + 1, KRONET + 9, 0.8] as const;
export const UPPE = nar(HOPP[0]), NERE = nar(HOPP[1]);
export const hojden = (s: number) => [HOPP, STUDS].reduce((h, [a, b, topp]) => { const f = klam((s - a) / (b - a)); return h + 4 * topp * f * (1 - f); }, 0);
export function akarna(t: number, stor: boolean): Akare {
  const m = framkort(t), s = m + (stor ? -0.9 : 1.05), star = mjuk(t, LAND.reser, LAND.reser + 0.35);
  // I hoppet lättar båda en aning från stjärnan, den lilla mest.
  return { s, sida: 0, hojd: hojden(m) * (stor ? 1.05 : 1.14), vrid: 0, tipp: 0, mage: stor ? 0 : 1 - star, rumpa: stor ? 1 - star : 0 };
}

/** Vinkeln runt dem (0 är bakom och π framför), avståndet och höjden, och hur långt fram på vägen kameran tittar, hur högt och bildvinkeln. */
const RUNT: Nyckel[] = [
  [-0.5, [2.5, 10.5, -1.4], [0, 1, 44]], [1.4, [2.35, 11, -1], [-1, 1.2, 44]], [NEDSLAG - 0.3, [2.05, 11.5, 0.6], [-1, 1, 44]], [NEDSLAG + 0.45, [1.75, 11.5, 2], [0, 0.8, 42]], [3.9, [0.9, 11.4, 4], [4, 0.6, 42]], [4.5, [0.35, 11, 4.4], [8, 0.6, 42]],
  [UPPE - 0.2, [0.8, 11.5, 3.4], [3, 1, 40]], [(UPPE + NERE) / 2, [1.45, 13, 2.7], [0.5, 1.4, 40]], [NERE + 0.4, [1, 11.5, 3.6], [3, 0.8, 40]], [LAND.broms, [1.5, 9.6, 3.2], [2, 0.8, 38]], [LAND.still, [2.15, 8.2, 2.7], [0.2, 0.7, 36]], [LAND.spring, [2.3, 7.8, 2.6], [0, 0.6, 36]], [LAND.slut, [2.3, 7.8, 2.6], [0, 0.6, 36]],
];
const NATTSAND = new THREE.Color('#6f6bb0'), DAGSAND = new THREE.Color('#eba765'), NATTMOLN = new THREE.Color('#dfc6cb'), DAGMOLN = new THREE.Color('#ffe0b8'), sand = new THREE.Color();

export class Dynlandning implements Framkomst, Filmen {
  t = 0;
  fore: HundLage[];
  readonly kassen = packadKasse();
  readonly stjarnan = new Fallstjarna();
  /** Sanden som sprutar åt sidorna: moln som rullar bort och små korn. Sedan kamelen som ligger mitt i vägen och sover. */
  private moln = new Rok();
  private molnTid = 0;
  private molnNr = 0;
  private spruta = new Korn(110, false);
  readonly kamel: Kamelbild;
  private svans: Langsvans;
  private sloja = new Sloja();
  private start: HundLage[];
  private liten: 0 | 1;
  private stor: 0 | 1;
  private gjort = new Set<string>();
  private kam = new THREE.PerspectiveCamera();
  private forr: { barn: number; bitar: number };

  /** `kada` är den som drar kassen, och `ton0` numret på den första tonen, så att melodin fortsätter där den var. */
  constructor(private v: Varld, private vy: Varldsvy, private skall: (hund: number) => void, kada: Karaktar, private ton0 = 0) {
    this.start = v.hundar.map((h) => ({ ...h }));
    this.fore = this.start;
    this.liten = v.med('skall') as 0 | 1;
    this.stor = v.med('klibb') as 0 | 1;
    this.forr = { barn: vy.rot.children.length, bitar: vy.bitar.length };
    this.svans = new Langsvans(kada);
    const djur = new Samling(0.045), { p, fram } = NERVAGEN.vid(KAMELEN);
    this.kamel = kamelen(djur, 1, 1.05);
    this.kamel.g.position.copy(p);
    this.kamel.g.rotation.y = atan2(fram.x, fram.z) - Math.PI / 2;
    vy.rot.add(this.kamel.g, this.kassen, this.stjarnan.g, this.moln.m, this.spruta.g, this.svans.g, this.sloja.m);
    djur.bygg(vy, p.z, 6);
    vy.film = true;
    film.nu = this;
    gryning.nu = 0;
    this.steg(0);
  }

  get skylt() { return this.t >= LAND.slut - 0.9; }
  get slut() { return this.t >= LAND.slut; }
  hoppa(helt = false) {
    this.t = helt ? LAND.slut : max(this.t, LAND.spring - 0.6);
    this.steg(0);
  }
  /** Allt läggs tillbaka precis som det var. */
  stang() {
    if (film.nu === this) film.nu = null;
    gryning.nu = 1;
    this.vy.film = false;
    this.v.hundar.forEach((h, i) => Object.assign(h, this.start[i]));
    this.vy.bitar.length = this.forr.bitar;
    for (const o of this.vy.rot.children.slice(this.forr.barn)) (o.removeFromParent(), slapp(o));
  }

  /** Platsen där den som springer är: från stenen och fram till sin startplats, i en mjuk båge. */
  private springer(i: 0 | 1, t: number) {
    const hem = this.start[i], { p } = NERVAGEN.vid(akarna(LAND.still, i === this.stor).s), T = LAND.framme - LAND.spring, F = [[0, 0], [0.3, 1], [T - 0.4, 1], [T, 0]] as const, f = klam(strackan(F, t - LAND.spring) / strackan(F, T));
    // Vattenskålen står mellan deras platser, så de springer runt den på var sin sida.
    return { x: blanda(p.x, hem.x, f) + (i === this.stor ? 1 : -1.7) * 4 * f * (1 - f), z: blanda(p.z, hem.z, f), y: blanda(yta(p.x, p.z), hem.y, f), f };
  }

  steg(dt: number) {
    const t = (this.t += dt);
    // Natten blir morgon medan de åker.
    gryning.nu = mjuk(t, 3.2, 10.6);
    this.fore = this.v.hundar.map((h, i) => {
      const forr = { ...h }, hem = this.start[i];
      if (t < LAND.spring) {
        const a = akarna(t, i === this.stor), { p, fram } = NERVAGEN.vid(a.s), lag = mjuk(t, LAND.pling + 0.1, LAND.sten);
        Object.assign(h, { ombord: 'film', paMarken: true, vx: 0, vy: 0, vz: 0, x: p.x, y: blanda(p.y + TJOCK / 2, yta(p.x, p.z), lag), z: p.z, vinkel: atan2(fram.x, fram.z) });
      } else if (t < LAND.framme) {
        const nu = this.springer(i as 0 | 1, t), sen = this.springer(i as 0 | 1, t + 1 / 60), vx = (sen.x - nu.x) * 60, vz = (sen.z - nu.z) * 60;
        Object.assign(h, { ombord: '', paMarken: true, x: nu.x, y: nu.y, z: nu.z, vx, vz, vy: 0, vinkel: hypot(vx, vz) > 0.6 ? this.mot(h.vinkel, atan2(vx, vz), dt) : h.vinkel });
      } else Object.assign(h, hem, { ombord: '', antalFormaga: h.antalFormaga, vinkel: this.mot(h.vinkel, hem.vinkel, dt) });
      return forr;
    });
    this.vy.film = t < LAND.framme;
    this.ljuden(t);
  }
  private mot(a: number, b: number, dt: number) { return a + Math.atan2(sin(b - a), Math.cos(b - a)) * klam(dt * 14); }

  flyg(kam: THREE.PerspectiveCamera): Utsikt {
    const t = this.t, form = kam.aspect, framat = new V(0, 0, -1).applyQuaternion(kam.quaternion), hemma = kam.position.clone(), hem = mjuk(t, LAND.spring - 0.35, LAND.slut), smal = max(1, 1.5 / form);
    const [[fi, r, h], [langt, upp, fov]] = akning(RUNT, t), mitt = framkort(t), over = hojden(mitt) * 0.62, ut = NERVAGEN.vid(mitt - Math.cos(fi) * r * smal), mal = NERVAGEN.vid(mitt + langt), lugn = max(0, mitt - Math.cos(fi) * r * smal - SLUTET);
    const p = ut.p.addScaledVector(ut.sida, sin(fi) * r * smal), m = mal.p.addScaledVector(mal.upp, upp);
    p.y = max(p.y + h + over, yta(p.x, p.z) + 1.3);
    if (lugn > 0) p.y = blanda(p.y, max(NERVAGEN.vid(SLUTET).p.y + h, yta(p.x, p.z) + 1.3), mjuk(lugn, 0, 4));
    m.y += over;
    // När stjärnan slår i krönet skakar bilden till, och sedan skumpar den lite nerför dynen.
    const slag = t > NEDSLAG ? Math.exp(-(t - NEDSLAG) * 4) : 0;
    p.y += sin(t * 41) * (0.16 * slag + 0.02 * mjuk(t, NEDSLAG, NEDSLAG + 0.4) * (1 - mjuk(t, LAND.broms, LAND.still)));
    p.lerp(hemma, hem);
    m.lerp(hemma.addScaledVector(framat, 17), hem);
    // Medan de springer till skålen tittar kameran mitt emellan dem och backar lite, så att ingen hamnar utanför bilden.
    const med = mjuk(t, LAND.spring - 0.3, LAND.spring + 0.25) * (1 - mjuk(t, LAND.framme - 0.8, LAND.slut));
    if (med > 0) {
      const [e, k] = [0, 1].map((i) => this.springer(i as 0 | 1, klam(t, LAND.spring, LAND.framme))), mellan = new V((e.x + k.x) / 2, (e.y + k.y) / 2 + 0.7, (e.z + k.z) / 2), bort = p.clone().sub(mellan);
      m.lerp(mellan, med * 0.85);
      p.addScaledVector(bort.normalize(), med * (2.2 + hypot(e.x - k.x, e.z - k.z) * 0.7));
    }
    kam.position.copy(p);
    kam.up.set(0, 1, 0).lerp(ut.upp, 0.35 * (1 - mjuk(t, LAND.broms, LAND.still))).normalize();
    kam.lookAt(m);
    kam.up.set(0, 1, 0);
    kam.fov = blanda(fov, 36, hem);
    kam.updateMatrixWorld();
    this.kam.copy(kam);
    const dx = m.x - p.x, dz = m.z - p.z, l = hypot(dx, dz) || 1, ga = Math.min(13, l);
    return { x: p.x + (dx / l) * ga, z: p.z + (dz / l) * ga, riktning: dz / l, mer: 105 * (1 - mjuk(t, 5.4, LAND.slut)), hem };
  }

  efter(vy: Varldsvy, bild: Bilden, tid: number, dt: number) {
    const { t, stor } = this, m = framkort(t), a = akarna(t, false), b = akarna(t, true), pulka = NERVAGEN.vid(m), slocknar = mjuk(t, LAND.pling, LAND.sten), pling = t > LAND.pling ? Math.exp(-(t - LAND.pling) * 5) : 0;
    // Himlen är målad runt kameran, var den än är.
    vy.fjarran.position.copy(this.kam.position);
    pulka.p.addScaledVector(pulka.upp, hojden(m) - 0.05 * mjuk(t, NEDSLAG, NEDSLAG + 0.2));
    if (slocknar > 0) pulka.p.y = blanda(pulka.p.y, yta(pulka.p.x, pulka.p.z) + 0.03, slocknar);
    this.stjarnan.rita(pulka, tid, { glod: (1 - slocknar) * (1 + 0.5 * pling), snurr: 0.35 * sin(t * 0.8), storlek: blanda(1 + 0.12 * pling, STEN, slocknar), svans: blanda(17, 5, mjuk(t, NEDSLAG, NEDSLAG + 1.2)) * (1 - mjuk(t, LAND.broms, LAND.still)) }, (d) => { const q = NERVAGEN.vid(m - d); return q.p.addScaledVector(q.upp, hojden(m - d)); });
    this.hundarna(bild, a, b, tid);
    // Kassen släpar i sanden bakom, och blir stående när Kåda släpper den.
    const gung = 1 - mjuk(t, LAND.broms, LAND.still), s = slapet(NERVAGEN, b, tid, gung), kh = hojden(b.s - SLAP) * 1.1;
    this.kassen.position.copy(s.p).addScaledVector(s.ram.upp, kh);
    this.kassen.position.y = max(this.kassen.position.y, yta(this.kassen.position.x, this.kassen.position.z) + 0.02);
    this.kassen.quaternion.copy(s.q);
    const h = bild.hundar[stor], { f } = h;
    f.g.updateWorldMatrix(true, true);
    f.svans.visible = !this.svans.rita(f.svans.getWorldPosition(new V()), new V(0, 0.3, -1).applyQuaternion(f.g.quaternion), t < LAND.spring - 0.12 ? handtaget(this.kassen) : null, tid, dt);
    this.sanden(t);
    this.molnen(t, dt);
    this.kamelens(t, tid);
    this.sloja.rita(tackt(t, 0, 1, 0.9), '#3d468f', '#1a1f52', this.kam.aspect, 30 + t * 2.2);
  }

  private hundarna(bild: Bilden, a: Akare, b: Akare, tid: number) {
    const { t, stor } = this;
    bild.hundar.forEach((h, i) => {
      const ar = i === stor, k = ar ? b : a, f = h.f, i_luften = k.hojd > 0.1;
      if (t >= LAND.spring) return;
      // De tittar framåt, på kamelen när de flyger över den, och på stjärnan när den plingar.
      const ner = mellan(t, UPPE + 0.1, NERE, 0.2), sten = mjuk(t, LAND.still + 0.15, LAND.pling) * (1 - mjuk(t, LAND.spring - 0.25, LAND.spring));
      const titta = { sida: ner * (ar ? -0.5 : 0.5) + sten * (ar ? 0 : 2), upp: 0.2 * (1 - sten) - 0.7 * ner - (ar ? 0.5 : 0.45) * sten };
      const star = mjuk(t, LAND.reser, LAND.reser + 0.35), nos = ar ? mellan(t, LAND.nosar, LAND.spring - 0.05, 0.25) : 0;
      h.hallning = { fart: star > 0.5 ? 0 : 1, luft: star < 0.5, ligger: k.mage, vy: i_luften ? 3 : star > 0.5 ? 0 : -4.5, titta: nos > 0.3 ? null : titta, nosar: nos };
      const { y } = f.g.position;
      akPa(f, NERVAGEN, k, star > 0.5 ? 0 : tid);
      // När stjärnan krymper sjunker de ner på sanden.
      if (t > LAND.pling) f.g.position.y = y;
      if (star < 0.5) (f.gap.visible = true), f.gap.scale.set(0.95, 0.75 + 0.2 * sin(tid * 5 + i), 0.9);
    });
  }

  /** Sanden sprutar åt båda hållen där stjärnan plogar, mest vid nedslaget och när de bromsar. */
  private sanden(t: number) {
    const { spruta: q } = this, LIV = 0.85, F = 34;
    sand.copy(NATTSAND).lerp(DAGSAND, klam(gryning.nu * 1.7));
    q.g.visible = t > NEDSLAG && t < LAND.still + LIV;
    if (!q.g.visible) return;
    for (let i = 0; i < q.antal; i++) {
      // Varje korn kastas upp vid en bestämd tid och faller sedan fritt.
      const nr = Math.floor((t * F) / (q.antal / 2) - i / q.antal) , te = ((nr + i / q.antal) * (q.antal / 2)) / F, u = (t - te) / LIV, s = framkort(te) + 1.2, ute = i % 2 ? 1 : -1;
      const pa = te > NEDSLAG && te < LAND.still && u > 0 && u < 1 && hojden(framkort(te)) < 0.1;
      if (!pa) { q.satt(i, 0, -50, 0, 0.001, sand, 0); continue; }
      const r = NERVAGEN.vid(s), slag = 1 + 1.3 * Math.exp(-(te - NEDSLAG) * 5) + 0.8 * Math.exp(-Math.abs(te - NERE) * 8) + 0.5 * mjuk(te, LAND.broms, LAND.broms + 0.5), fart = klam((LAND.still - te) / 1.2, 0.25, 1), d = u * LIV;
      const bredd = ute * (2.1 + 0.8 * slump(i, 5) + d * (2 + 5 * slump(i, 1)) * slag * fart), langs = (slump(i, 6) - 0.7) * 2.6 + d * (3 + 9 * slump(i, 7)) * fart;
      const x = r.p.x + r.sida.x * bredd + r.fram.x * langs, z = r.p.z + r.sida.z * bredd + r.fram.z * langs, y = yta(x, z) + 0.1 + (2.6 + 2.4 * slump(i, 2)) * slag * fart * d - 5.2 * d * d;
      q.satt(i, x, max(y, yta(x, z) + 0.03), z, (0.03 + 0.06 * slump(i, 3) ** 2) * (1 - 0.6 * u), sand, 0.95 * (1 - u * u));
    }
    q.klart();
  }

  /** Molnen av sand rullar ut åt sidorna bakom stjärnan. Vid nedslaget, landningen och bromsen blir de större. */
  private molnen(t: number, dt: number) {
    const m = framkort(t), pa = t > NEDSLAG && t < LAND.still - 0.1 && hojden(m) < 0.1, slag = 1.5 * Math.exp(-max(0, t - NEDSLAG) * 4.5) + (t > NERE ? 1.1 * Math.exp(-(t - NERE) * 6) : 0) + 0.55 * mellan(t, LAND.broms - 0.1, LAND.still, 0.3), fart = klam((LAND.still - t) / 1.3, 0.12, 1);
    // På natten är molnen lila som sanden, och de blir gula med den.
    const farg = pa ? `#${sand.copy(NATTMOLN).lerp(DAGMOLN, gryning.nu).getHexString()}` : '';
    this.molnTid = pa ? Math.min(this.molnTid + dt * (24 + 20 * slag), 6) : 0;
    while (this.molnTid >= 1) {
      this.molnTid--;
      const n = this.molnNr++, ute = n % 2 ? 1 : -1, r = NERVAGEN.vid(m - 0.9 - 1.6 * slump(n, 1)), b = 1.3 + 0.7 * slump(n, 2), ut = (1.6 + 2.2 * slump(n, 3)) * (1 + 0.6 * slag) * fart, fram = (5 + 5 * slump(n, 4)) * fart, x = r.p.x + r.sida.x * ute * b, z = r.p.z + r.sida.z * ute * b;
      this.moln.puff(new V(x, yta(x, z) + 0.08, z), [r.sida.x * ute * ut + r.fram.x * fram, 0.5 + (0.8 + 0.9 * slump(n, 5)) * (0.7 + 0.6 * slag) * fart, r.sida.z * ute * ut + r.fram.z * fram], (0.27 + 0.26 * slump(n, 6)) * (1 + 0.35 * slag) * (0.55 + 0.45 * fart), 0.6 + 0.35 * slump(n, 7), farg);
    }
    this.moln.steg(dt);
  }

  /** Kamelen sover mitt i vägen, hukar sig när de flyger över den, och tittar sedan länge efter dem medan den tuggar. */
  private kamelens(t: number, tid: number) {
    const mitt = (UPPE + NERE) / 2, vaken = mjuk(t, UPPE - 0.75, UPPE - 0.45), huk = mellan(t, UPPE - 0.1, mitt + 0.35, 0.22), efter = mjuk(t, mitt + 0.25, mitt + 0.8);
    posera(this.kamel, { ligg: 1, tugg: tid * (0.3 + 0.9 * efter), lock: 0.12 + 0.95 * vaken - 0.35 * efter, nick: 0.42 * (1 - vaken) + 0.75 * huk - 0.12 * efter, rap: 0.5 * mellan(t, mitt + 0.2, mitt + 0.7, 0.15) });
    this.kamel.hals.rotation.y = -0.9 * efter;
  }

  // ---------- Ljuden ----------
  private ton(nr: number, styrka = 0.1) {
    const hz = stjarnton(nr + this.ton0);
    tonen(hz, hz, 0.62, { typ: 'sine', styrka });
    tonen(hz * 2, hz * 2, 0.34, { typ: 'sine', styrka: styrka * 0.45 });
  }
  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    if (this.t - vid < 0.4) f();
  }
  private ljuden(t: number) {
    const { liten, stor, vy, v } = this, i_luften = t > UPPE && t < NERE;
    if (t > 0 && t < LAND.still) {
      runt('miljo-vind', 0.5 * (1 - mjuk(t, NEDSLAG, NEDSLAG + 0.6)) + 0.12, 1.3);
      runt('slade', t > NEDSLAG && !i_luften ? 0.3 * (1 - mjuk(t, LAND.broms, LAND.still)) : 0, 1.15, 0.12);
    }
    // Stjärnan spelar sin melodi hela vägen ner.
    for (let i = 0; i < 14; i++) this.en(`ton${i}`, 0.5 + i * 0.58, () => this.ton(i, 0.07));
    this.en('slar', NEDSLAG - 0.02, () => (ljud.duns(0.5), spela('jordras', { styrka: 0.5, fart: 1.1 }), ljud.skall(true, 0.35), undefined));
    this.en('slar2', NEDSLAG + 0.35, () => this.skall(liten));
    this.en('kamel', UPPE - 0.72, () => spela('snark', { styrka: 0.4, fart: 0.8 }));
    this.en('upp', UPPE - 0.02, () => (spela('svep', { styrka: 0.45, fart: 0.8 }), tonen(262, 784, 0.6, { typ: 'sine', styrka: 0.13 })));
    this.en('skall', UPPE + 0.3, () => (ljud.skall(false), this.skall(stor)));
    this.en('rap', (UPPE + NERE) / 2 + 0.45, () => spela('rap', { styrka: 0.4, fart: 0.75 }));
    this.en('ner', NERE - 0.02, () => (ljud.duns(0.42), spela('tass-sand', { styrka: 0.5, fart: 0.7 })));
    this.en('broms', LAND.broms + 0.1, () => spela('jordras', { styrka: 0.3, fart: 1.5 }));
    this.en('pling', LAND.pling, () => { this.ton(14 - this.ton0 + 7, 0.17); spela('glitter', { styrka: 0.3 }); });
    this.en('nosar', LAND.nosar + 0.25, () => [0, 0.24].forEach((om) => ljud.snus(om)));
    this.en('skall3', LAND.spring - 0.1, () => (ljud.skall(true), this.skall(liten)));
    this.en('framme', LAND.framme, () => v.hundar.forEach((h) => vy.puff(h.x, 0.1, h.z, '#f3d3a4', 4, 1.6)));
  }
}
