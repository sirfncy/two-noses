import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';
import type { Varld } from '../regler/varld';
import { slump, tiden } from './former';
import { Fabriksankomst } from './fabriksankomst';
import { ettBand } from './fabriksband';
import { Doftband } from './fabriksdoft';
import { Remsor } from './fabriksintag';
import { byggUbat } from './fabriksubat';
import { fabriken, havet, himlen, KAJ, sandbanken, sanden, SKORSTEN, skorstensmoln } from './fabriksvik';
import { spelaLater } from './handelseljud';
import { figur, Rorelse, type Hallning } from './hund';
import { runt, spela } from './inspelat';
import { blanda, blanda3 as mix3, klam, mellan, mjuk, type P3 } from './kameravag';
import { brus, ljud, tonen } from './ljud';
import { Rok } from './rok';
import type { Resa, Vy } from './vy';

const P = Math.PI, v3 = (p: P3) => new THREE.Vector3(...p);
/** När varje bild börjar, i sekunder: vilan på sandbanken, ner i ubåten, över viken, kajen och in. Från ivag spelas den i kapitlets egen värld, se `fabriksankomst.ts`. */
const BILD = { vila: 0, bat: 8.5, over: 12.1, kaj: 15.5, ivag: 19.5 };
/** Doften når nosarna, lyfter dem, drar sig undan, och då faller de. */
const DOFT = { fram: 3.7, lyfter: 4.9, vander: 5.9, borta: 7.05, faller: 7.6 };
/** Var hundarna vilar, hur högt de svävar och när de springer, hoppar i, hoppar ur och landar. Först den lilla. */
const HUND = [
  { hem: [-1.55, 1.2], vinkel: 0.3, svav: 1.15, spring: [8.72, 9.92], hopp: [9.97, 10.55], ur: [16.9, 17.42] },
  { hem: [0.75, 1.55], vinkel: -0.28, svav: 0.85, spring: [8.5, 9.42], hopp: [9.47, 10.08], ur: [17.12, 17.7] },
] as const;
/** Vägen över sanden fram till där de tar sats. */
const VAGAR: P3[][] = [[[-1.55, 0, 1.2], [0.4, 0, 0.95], [2.6, 0, -0.7], [4.55, 0, -2.45]], [[0.75, 0, 1.55], [2.3, 0, 1], [3.7, 0, -0.1], [4.5, 0, -0.95]]];
/** Där ubåten väntar, när den lägger ut, när den är framme och var den stannar vid kajen. */
const VANTAR = { x: 6.9, z: -1.9 }, UT = 11.05, FRAMME = 16.6, VID = { x: 2.95, z: -47.1 };
/** Så bakåtlutade sitter de i kupolerna, med rumpan ner i båten. */
const SITTER = -0.8;
/** Var de sitter, i ubåtens mått: höjd och hur långt fram om kupolens mitt. */
const SATE = [[1.12, 0.34], [0.68, 0.465]] as const;
/** Hoppet ner i öppningen: hur brant de står på högkant och hur långt fram de siktar, så att inget tar i kanten. Uppmätt i testet. */
const NERI = { lut: -1.42, fram: 0.11 };
/** När bandet startar, hur fort det går och var de landar på det. */
const BANDET = { igang: 17.95, fart: 4.3, ryck: 0.4 }, NER = [-48.25, -45.75] as const;
const TYNGD = 24;

const kurva = (...p: P3[]) => new THREE.CatmullRomCurve3(p.map(v3), false, 'centripetal');
/** Hur högt en hund står på den välvda sanden, så att varken fram- eller baktassarna sjunker ner. */
const stodet = (x: number, z: number, vinkel: number, l: number) => Math.max(...[-l, 0, l].map((a) => sanden(x + Math.sin(vinkel) * a, z + Math.cos(vinkel) * a)));
const vrid = (till: number, fran: number) => Math.atan2(Math.sin(till - fran), Math.cos(till - fran));

/**
 * Resan till Godisfabriken, knappt en halvminut. Hundarna torkar i solen på sandbanken när en rosa doft från fabriken letar sig fram till nosarna.
 * De lyfter från marken av lukten, faller ner när den drar sig undan, hoppar i ubåten och åker över viken efter den.
 * Vid kajen tar ett löpande band dem in genom luckan, och på andra sidan börjar kapitlet.
 */
export class Fabriksresan implements Resa {
  readonly scen = new THREE.Scene();
  readonly kam = new THREE.PerspectiveCamera(36, 1, 0.1, 500);
  t = 0;
  readonly hundar;
  readonly ubat = byggUbat();
  /** x, z, fart och gungning, som havet ritar skummet efter. */
  private skum = { value: new THREE.Vector4(VANTAR.x, VANTAR.z, 0, 0) };
  private sol = new THREE.DirectionalLight('#fff0cf', 2.5);
  private rok = new Rok();
  private doft = [new Doftband(120), new Doftband(56), new Doftband(56)];
  private strand: THREE.Object3D;
  private molnen: (t: number) => void;
  private band = ettBand({ x: 0, b: 2.4, fran: [-44.7, KAJ.band], till: [-58, KAJ.band] });
  readonly remsor = new Remsor(KAJ.band - KAJ.y);
  /** Båten sjunker och lutar när någon landar i den. */
  private gupp = { y: 0, vy: 0, n: 0, vn: 0 };
  private propeller = 0;
  private gjort = new Set<string>();
  private droppOm = 0;
  private bubbelOm = 0;
  private fram: Fabriksankomst | null = null;

  constructor(karaktarer: readonly [Karaktar, Karaktar], varld?: Varld, vy?: Vy) {
    const s = this.scen;
    s.fog = new THREE.Fog('#d9f4ee', 60, 250);
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048);
    this.sol.shadow.bias = -0.0008;
    this.sol.shadow.normalBias = 0.05;
    Object.assign(this.sol.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 });
    this.strand = sandbanken();
    this.remsor.g.position.set(0, KAJ.y, KAJ.lucka);
    s.add(new THREE.HemisphereLight('#f2fbff', '#e2c796', 1.5), this.sol, this.sol.target, ...himlen(), havet(this.skum), this.strand, fabriken(), this.band.g, this.remsor.g, this.ubat.g, this.rok.m, ...this.doft.map((d) => d.m));
    this.molnen = skorstensmoln(s);
    this.hundar = karaktarer.map((k, i) => {
      const f = figur(k), n = k.figur.nos, a = k.figur.nacke;
      f.g.rotation.order = 'YXZ';
      s.add(f.g);
      const p = new THREE.Vector3(HUND[i].hem[0], 0, HUND[i].hem[1]);
      f.g.position.copy(p);
      const ror = new Rorelse(f, k.ansikte.oron === 'hangande', i);
      ror.tass = (styrka) => ljud.tass(this.t < BILD.over ? 'sand' : 'sten', k.storlek === 'liten', styrka);
      return { k, f, ror, p, vinkel: HUND[i].vinkel as number, luft: false, nos: new THREE.Vector3(n[0] - a[0], n[1] - a[1], n[2] - a[2] + 0.08), nosen: new THREE.Vector3() };
    });
    // De ligger redan till rätta när bilden tonar in.
    for (let n = 0; n < 40; n++) this.hundarna(0, 1 / 60);
    if (varld && vy) this.fram = new Fabriksankomst(varld, vy.varld!, (i) => vy.skallar(i));
  }

  // ---------- Tidens gång ----------
  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    // Det som hoppades över ska inte låta i efterhand.
    if (this.t - vid < 0.4) f();
  }
  /** Hundarna är inne i fabriken. Resten av scenen spelas där. */
  get ankomst() {
    return this.kor ? this.fram : null;
  }
  get slut() {
    return this.kor && (!this.fram || this.fram.slut);
  }
  get skylt() {
    return !!this.ankomst?.skylt;
  }
  get kor() {
    return this.t >= BILD.ivag;
  }
  /** Stranden och havet hörs ända tills de åker in genom luckan. */
  get plats() {
    return this.kor ? undefined : 'vik';
  }
  hoppa(helt = false) {
    this.t = Math.max(this.t, BILD.ivag);
    this.fram?.hoppa(helt);
  }

  steg(dt: number, bredd: number, hojd: number) {
    const t = (this.t += dt);
    // Klippet är mitt i luckan. Därefter är det samma bild hela vägen in i spelet.
    if (this.kor) return void this.fram?.steg(dt);
    tiden.value = t;
    this.baten(t, dt);
    this.hundarna(t, dt);
    this.smatt(t, dt);
    this.kameran(t, bredd / hojd);
    this.doften(t);
    this.ljuden(t);
  }

  /** Ubåtens väg: vid sandbanken, i en mjuk båge över viken och fram till kajen. */
  private vagen(t: number): { x: number; z: number; vinkel: number; fart: number } {
    if (t < BILD.over) { const u = Math.max(0, t - UT); return { x: VANTAR.x, z: VANTAR.z - 1.9 * u * u, vinkel: P, fart: klam(u) }; }
    if (t < BILD.kaj) { const u = t - BILD.over; return { x: 3.7 + Math.sin(u * 1.6) * 1.1, z: -12 - 7.2 * u, vinkel: Math.atan2(Math.cos(u * 1.6) * 1.76, -7.2), fart: 1 }; }
    const kvar = Math.max(0, FRAMME - t), b = FRAMME - BILD.kaj, efter = Math.max(0, t - FRAMME);
    return { x: VID.x, z: VID.z + (6.6 * kvar * kvar) / (2 * b) + 0.13 * Math.sin(efter * 7) * Math.exp(-efter * 3.2), vinkel: P, fart: kvar / b };
  }
  private baten(t: number, dt: number) {
    const { gupp: q, ubat } = this, { x, z, vinkel, fart } = this.vagen(t), h = Math.min(dt, 1 / 30);
    q.vy += (-70 * q.y - 5 * q.vy) * h;
    q.y += q.vy * h;
    q.vn += (-60 * q.n - 4.4 * q.vn) * h;
    q.n += q.vn * h;
    const sving = t > BILD.over && t < BILD.kaj ? Math.sin((t - BILD.over) * 1.6) : 0;
    ubat.g.rotation.order = 'YXZ';
    ubat.g.position.set(x, q.y + Math.sin(t * 1.9) * 0.045 + Math.sin(t * 6.3) * 0.03 * fart, z);
    ubat.g.rotation.set(q.n - 0.075 * fart + Math.sin(t * 1.5 + 1) * 0.02 + Math.sin(t * 5.1) * 0.014 * fart, vinkel, Math.sin(t * 1.3) * 0.03 - sving * 0.09);
    ubat.g.updateMatrixWorld(true);
    // Kupolerna står öppna när någon hoppar och stängs om huvudet när de åker.
    HUND.forEach(({ hopp, ur }, i) => {
      const upp = mjuk(t, hopp[1] + 0.12 + i * 0.05, hopp[1] + 0.42 + i * 0.05) * (1 - mjuk(t, ur[0] - 0.32, ur[0] - 0.08));
      ubat.oppna(i, 1 - upp);
    });
    this.propeller += dt * (2 + 26 * Math.max(fart, mellan(t, UT - 0.35, UT + 1, 0.3) * 0.5));
    // Periskopet spanar först runt och följer sedan doften.
    ubat.snurra(this.propeller * mjuk(t, UT - 0.4, UT - 0.1), t < UT ? Math.sin(t * 0.8) * 1.2 : Math.sin(t * 2.2) * 0.35);
    this.skum.value.set(x, z, fart, klam(Math.abs(q.vy) * 0.6 + Math.abs(q.vn) * 0.3));
  }

  /** Allt om en hund just nu: var den är, hur den är vänd och vad den gör. */
  private lage(i: number, t: number): { p: THREE.Vector3; vinkel: number; lut: number; vad: 'mark' | 'svav' | 'luft' | 'bat' | 'band'; h: Partial<Hallning>; springer?: boolean } {
    const q = HUND[i], [hx, hz] = q.hem, langd = i ? 0.55 : 0.35, mark = stodet(hx, hz, q.vinkel, langd), { ubat } = this, fot = v3([hx, mark, hz]);
    const sate = () => ubat.g.localToWorld(v3([0, SATE[i][0], ubat.luckor[i] + SATE[i][1]])), batv = ubat.g.rotation.y;
    if (t < DOFT.lyfter) return { p: fot, vinkel: q.vinkel, lut: 0, vad: 'mark', h: { ligger: 1 - mjuk(t, DOFT.fram + 0.35 + i * 0.16, DOFT.lyfter - 0.1 + i * 0.05) } };
    if (t < q.spring[0]) {
      // Lyftet, svävandet och fallet.
      const upp = mjuk(t, DOFT.lyfter + i * 0.12, DOFT.vander + 0.35 + i * 0.12), svaj = Math.sin(t * 2.3 + i * 2) * 0.06 * upp, topp = q.svav * upp + svaj, faller = DOFT.faller + i * 0.07, f = Math.max(0, t - faller), y = topp - (f * f * TYNGD) / 2, nere = y <= 0 || t > faller + 0.7;
      const vand = mjuk(t, DOFT.vander, DOFT.vander + 1.05 + i * 0.1), vinkel = q.vinkel + vrid(P, q.vinkel) * vand + Math.sin(t * 1.7 + i) * 0.07 * upp * (1 - klam(f * 6));
      fot.y += nere && f ? 0 : Math.max(0, y);
      const lut = f && nere ? 0 : -0.42 * upp * (1 - mjuk(t, DOFT.borta, DOFT.borta + 0.25)) + (f ? -0.12 : 0);
      if (f && nere) return { p: fot, vinkel: P, lut: 0, vad: 'mark', h: {} };
      return f ? { p: fot, vinkel, lut, vad: 'luft', h: { vy: -f * TYNGD } } : { p: fot, vinkel, lut, vad: upp > 0.04 ? 'svav' : 'mark', h: {} };
    }
    const [fran, till] = q.spring;
    if (t < q.hopp[0]) {
      const u = klam((t - fran) / (till - fran)), k = kurva(...VAGAR[i]), s = u * u * (3 - 2 * u) * 0.45 + u * 0.55, p = k.getPointAt(s), r = k.getTangentAt(s);
      p.y = stodet(p.x, p.z, Math.atan2(r.x, r.z), langd);
      return { p, vinkel: Math.atan2(r.x, r.z), lut: 0, vad: 'mark', h: { ligger: 0.3 * mellan(t, till, q.hopp[0] + 0.05, 0.03) }, springer: u < 1 };
    }
    if (t < q.hopp[1]) {
      // Upp över kanten och ner i hålet med rumpan först.
      const u = (t - q.hopp[0]) / (q.hopp[1] - q.hopp[0]), [ax, , az] = VAGAR[i].at(-1)!, slut = sate(), topp = i ? 2.05 : 2.2, hogkant = mjuk(u, 0.3, 0.68) * (1 - mjuk(u, 0.86, 1));
      const p = kurva([ax, stodet(ax, az, P * 0.75, langd), az], [blanda(ax, slut.x, 0.45), topp - 0.12, blanda(az, slut.z, 0.5)], [slut.x - 0.06, topp + 0.32, slut.z + 0.05], [slut.x, slut.y, slut.z]).getPoint(u);
      p.z -= NERI.fram * hogkant;
      return { p, vinkel: P / 2 + 0.25 + (batv - P / 2 - 0.25) * mjuk(u, 0.08, 0.6), lut: -0.25 * mellan(u, 0, 0.5, 0.2) + NERI.lut * hogkant + SITTER * mjuk(u, 0.86, 1), vad: 'luft', h: { vy: (0.45 - u) * 9 } };
    }
    if (t < q.ur[0]) return { p: sate(), vinkel: batv, lut: SITTER + ubat.g.rotation.x, vad: 'bat', h: { fart: this.vagen(t).fart * 0.5 } };
    const band = KAJ.band;
    if (t < q.ur[1]) {
      const u = (t - q.ur[0]) / (q.ur[1] - q.ur[0]), a = sate(), topp = i ? 2.35 : 2.3;
      const p = kurva([a.x, a.y, a.z], [a.x - 0.1, topp, a.z - 0.02], [blanda(a.x, 0, 0.55), topp + 0.1, blanda(a.z, NER[i], 0.6)], [0, band, NER[i]]).getPoint(u);
      return { p, vinkel: batv + 0.7 * mellan(u, 0.12, 1, 0.35), lut: SITTER - 0.3 * mellan(u, 0, 0.4, 0.12) + (0.62 - SITTER * 0.45) * mjuk(u, 0.3, 0.75), vad: 'luft', h: { vy: (0.5 - u) * 9 } };
    }
    return { p: v3([0, band, NER[i] - this.rullat(t)]), vinkel: P, lut: 0, vad: 'band', h: { ligger: 0.42 * mellan(t, BANDET.igang + 0.04, BANDET.igang + 0.62, 0.16) } };
  }
  /** Hur långt bandet har rullat. */
  private rullat(t: number) {
    const u = Math.max(0, t - BANDET.igang), { fart, ryck } = BANDET;
    return u < ryck ? (fart * u * u) / (2 * ryck) : fart * (u - ryck / 2);
  }

  private hundarna(t: number, dt: number) {
    const steg = Math.max(dt, 1e-3);
    this.hundar.forEach((d, i) => {
      const { f, ror } = d, q = HUND[i], L = this.lage(i, t), fore = d.p.clone(), foreVinkel = d.vinkel, kompis = this.hundar[i ? 0 : 1];
      d.p.copy(L.p);
      const langd = Math.hypot(d.p.x - fore.x, d.p.z - fore.z), svang = vrid(L.vinkel, d.vinkel);
      // Springer den svänger nosen mjukt in i riktningen.
      d.vinkel = L.springer ? d.vinkel + svang * Math.min(1, dt * 13) : L.vinkel;
      f.g.position.copy(L.p);
      f.g.rotation.set(L.lut, d.vinkel, 0);
      if (L.springer && langd / steg > 2) f.g.position.y += Math.abs(Math.sin(t * 11 + i)) * 0.07;
      const luft = L.vad === 'luft';
      // Den som landar i båten eller på bandet får det att gunga.
      if (d.luft && !luft && L.vad === 'bat') (this.gupp.vy -= i ? 1.5 : 0.75), (this.gupp.vn += i ? -0.85 : 0.6);
      if (!d.luft && luft && t > 16) (this.gupp.vy -= i ? 0.9 : 0.5), (this.gupp.vn += i ? -0.5 : 0.35);
      d.luft = luft;
      // Vad de tittar på: sover, doften, varandra när den försvann, båten, fabriken.
      const vaken = t > DOFT.fram + i * 0.12, hanger = t > DOFT.borta + 0.12 && t < DOFT.faller + 0.05, ser = t > 8.02 && t < q.spring[0];
      const mal = hanger || ser ? kompis.p.clone().setY(kompis.p.y + 0.9) : t < DOFT.lyfter + 0.6 ? v3([d.p.x + Math.sin(q.vinkel) * 5, 3.2, d.p.z + Math.cos(q.vinkel) * 5]) : t < DOFT.borta ? null : v3([0, 5, -54]);
      const dx = mal ? mal.x - d.p.x : 0, dz = mal ? mal.z - d.p.z : 0, sida = mal ? vrid(Math.atan2(dx, dz), d.vinkel) : 0;
      ror.steg({
        fart: L.springer ? Math.min(1, langd / steg / 5.2 + 0.25) : L.vad === 'svav' ? 0.55 : 0, luft, svang: L.springer ? (vrid(d.vinkel, foreVinkel) / steg) * 0.6 : 0,
        nosar: Math.max(mellan(t, DOFT.fram - 0.1 + i * 0.12, DOFT.lyfter + 0.5, 0.2), L.vad === 'svav' ? 0.5 : 0, t > BILD.over && t < BILD.ivag && !luft ? 0.45 : 0),
        titta: !vaken ? { sida: i ? 0.3 : -0.3, upp: -0.12 } : L.springer || luft ? null : L.vad === 'bat' ? { sida: Math.sin(t * 1.4 + i * 1.7) * 0.4, upp: 0 } : mal ? { sida, upp: L.vad === 'band' ? 0.3 : 0.16 } : { sida: 0, upp: 0.2 },
        ...L.h,
      }, dt);
      // I båten sitter de bakåtlutade, så huvudet rätas upp.
      if (L.vad === 'bat') f.huvud.rotation.x += 0.42;
      // Sover med stängda ögon, och blundar av välbehag när doften bär dem.
      const blundar = (!vaken && t < 5) || (L.vad === 'svav' && t < DOFT.borta) || (L.vad === 'bat' && t > UT + 0.6 && Math.sin(t * 1.1 + i * 2.2) > 0.2);
      if (blundar) f.ogon.scale.y = 0.12;
      f.g.updateMatrixWorld(true);
      f.huvud.localToWorld(d.nosen.copy(d.nos));
    });
    this.band.rulla(this.rullat(t));
    if (t > BILD.kaj) this.remsor.steg(dt, this.hundar.map((d) => ({ x: d.p.x, y: d.p.y - KAJ.y, z: d.p.z - KAJ.lucka, h: d.k.kropp.hojd })));
  }

  /**
   * Doftstråket. Från sandbanken ringlar det ner från skorstenen, delar sig i två och går runt till varsin nos. Under färden åker det framför båten
   * med en krok längst fram, och vid kajen kommer det ut genom luckan.
   */
  private doften(t: number) {
    const kam = this.kam.position, [stor, ...sma] = this.doft, bild = t < BILD.bat ? 0 : t < BILD.over ? 1 : t < BILD.kaj ? 2 : 3, [kx, ky, kz] = SKORSTEN;
    const undan = bild ? 0 : mjuk(t, DOFT.borta, DOFT.borta + 0.45), lyft = mjuk(t, DOFT.lyfter - 0.1, DOFT.vander + 0.2), vand = mjuk(t, DOFT.vander, DOFT.vander + 0.8), S = mix3([1.9, 2.95 + 1.2 * lyft, -2.6], [0.4, 2.85, -2.7], vand), start = mjuk(t, 2.4, 2.9) * (1 - vand);
    // Vågen är tänkt från kamerans plats: lika breda svängar hela vägen, fast den kommer från långt bort.
    const [cx, cy, cz] = [-0.6, 2.7, 12.2], langst = cz - kz, narmast = cz - S[2];
    const vagen = (u: number, ut: THREE.Vector3) => {
      const djup = blanda(langst, narmast, u ** 0.8), sx = blanda((kx - cx) / langst, (S[0] - cx) / narmast, u) + 0.085 * Math.sin(u * P * 3 - 0.35 * Math.sin(t * 0.9)) * Math.sin(u * P) ** 0.6, sy = blanda((ky - cy) / langst, (S[1] - cy) / narmast, u) + 0.012 * Math.sin(u * 14 - t * 1.6) * Math.sin(u * P);
      ut.set(cx + sx * djup, cy + sy * djup, cz - djup);
      // När hundarna har vänt sig lockar spetsen framför dem, som ett finger.
      const k = klam((u - 0.93) / 0.07) * vand, a = k * 4.4, r = 0.5 * (1 - k * 0.4);
      return k ? ut.set(ut.x - r * Math.sin(a), ut.y + r * (1 - Math.cos(a)), ut.z + 0.1 * k) : ut;
    };
    const fram = bild ? 1 : mjuk(t, 0.15, 2.75) * (1 - 0.35 * undan), { position: bat, rotation } = this.ubat.g;
    if (bild === 2) {
      // Spetsen lockar framför fören, som ett finger.
      const l = 5 + Math.sin(t * 1.7) * 0.35, sp: P3 = [bat.x + Math.sin(rotation.y) * l, 2.05 + Math.sin(t * 2.3) * 0.16, bat.z + Math.cos(rotation.y) * l];
      stor.satt((f, ut) => {
        const u = Math.min(1, f / 0.86), k = klam((f - 0.86) / 0.14), b = Math.sin(u * P), a = k * 4.6, r = 0.5 * (1 - k * 0.45);
        ut.set(blanda(kx, sp[0], u) + Math.sin(u * P * 3 - t * 0.7) * 3.4 * b, sp[1] + (ky - sp[1]) * (1 - u) ** 1.7 + Math.sin(u * 11 - t * 1.3) * 0.7 * b, blanda(kz, sp[2], u));
        return k ? ut.set(ut.x + 0.1 * k, ut.y + r * (1 - Math.cos(a)), ut.z + r * Math.sin(a)) : ut;
      }, (f) => blanda(1.2, 0.24, Math.min(1, f * 1.1)) * Math.min(1, (1 - f) * 12 + 0.2), kam, 1);
    } else stor.satt((f, ut) => vagen(f * fram, ut), (f) => blanda(1.3, 0.27, Math.min(1, f * fram)) * blanda(Math.min(1, (1 - f) * 9 + 0.2), 1, start), kam, bild ? 0 : 1);
    const p = new THREE.Vector3(), svans = vagen(0.955, p).toArray() as P3;
    sma.forEach((band, i) => {
      const { nosen: n, vinkel } = this.hundar[i], v = bild ? vinkel : HUND[i].vinkel, fx = Math.sin(v), fz = Math.cos(v), at = (langs: number, sida: number, upp: number): P3 => [n.x + fx * langs + sida, n.y + upp, n.z + fz * langs];
      let k: THREE.CatmullRomCurve3, langt = 1, syns = 0, krull = 0;
      if (!bild) {
        // Bakifrån, runt axeln och in under nosen. Den släpper när hunden vänder sig.
        k = kurva(svans, S, at(-1.1, 1.3, 1.35), at(0.6, 1.15, 0.45), at(0.8, 0.35, -0.2), at(0.17, 0, -0.03));
        const bort = mjuk(t, DOFT.vander - 0.2, DOFT.vander + 0.55);
        krull = mjuk(bort, 0, 0.4);
        langt = mjuk(t, 2.6 + i * 0.12, 3.8 + i * 0.12) * (1 - bort);
        syns = mjuk(t, 2.6, 2.75) * (1 - mjuk(bort, 0.16, 0.62));
      } else {
        const kvar = n.z - KAJ.lucka, nara = klam(kvar / 3.2);
        k = kurva([i ? 0.4 : -0.4, 2.6, KAJ.lucka - 1.2], [i ? 0.4 : -0.4, 2.62, KAJ.lucka + 0.4 * nara], at(1.7 * nara + 0.3, i ? 0.3 : -0.2, 0.55), at(0.7 * nara + 0.2, 0, -0.14), at(0.17, 0, -0.02));
        syns = bild === 3 ? mjuk(t, HUND[i].ur[1] - 0.05, HUND[i].ur[1] + 0.3) * mjuk(kvar, 0.5, 1.5) : 0;
      }
      band.satt((f, ut) => {
        // När den släpper nosen rullar spetsen ihop sig, som en snigel.
        const sist = klam((f - 0.8) / 0.2), u = langt * (f - sist * 0.2 * krull), a = 0.09 * Math.sin(u * P), v = sist * krull * 5, r = 0.3 - 0.13 * sist;
        k.getPoint(u, ut);
        return ut.set(ut.x + Math.sin(u * 11 - t * 3) * a + r * Math.sin(v), ut.y + Math.cos(u * 9 - t * 2.6) * a + r * (1 - Math.cos(v)), ut.z);
      }, (f) => blanda(bild ? 0.17 : 0.27, 0.1, Math.min(1, f * 1.3)) * Math.min(1, (1 - f) * 10 + 0.12), kam, syns, bild ? 0 : 36);
    });
  }

  private smatt(t: number, dt: number) {
    this.molnen(t);
    const puff = (n: number, p: THREE.Vector3, farg: string, kraft: number, s: number, upp = 1.4) => { for (let k = 0; k < n; k++) { const a = (k / n) * 2 * P + slump(k, n) * 0.6; this.rok.puff(new THREE.Vector3(p.x + Math.cos(a) * 0.3, p.y + 0.12, p.z + Math.sin(a) * 0.3), [Math.cos(a) * kraft, upp * (0.5 + slump(k, 4)), Math.sin(a) * kraft], s * (0.7 + slump(k, 7) * 0.6), 0.55 + slump(k, 9) * 0.3, farg); } };
    // Sand när de dunsar ner, stänk när de landar i båten, och vatten från propellern.
    this.hundar.forEach((d, i) => {
      const ner = DOFT.faller + i * 0.07 + Math.sqrt((2 * HUND[i].svav) / TYNGD);
      this.en(`duns${i}`, ner, () => { puff(16, d.p, '#fff3d6', 2.4, i ? 0.17 : 0.13); ljud.duns(i ? 0.6 : 0.38, 'tass-jord'); spela('grus', { styrka: i ? 0.24 : 0.16, fart: 1.3, langd: 0.45 }); });
      this.en(`plums${i}`, HUND[i].hopp[1], () => { const { x, z } = VANTAR; for (const s of [-1, 1]) puff(9, new THREE.Vector3(x + s * 1.35, 0, z + (i ? 0.9 : -0.9)), '#ffffff', 1.5, 0.11, 3.2); spelaLater({ in: [['plask', i ? 0.46 : 0.32, 0, { fart: i ? 0.95 : 1.2 }]], annars: () => brus(0.3, 1300, 0.4), ton: () => ljud.duns(i ? 0.5 : 0.32, 'tra-duns') }); });
      this.en(`paband${i}`, HUND[i].ur[1], () => (ljud.duns(i ? 0.4 : 0.26), puff(5, d.p, '#fff6ee', 1.6, 0.16)));
    });
    const { fart } = this.vagen(t), g = this.ubat.g;
    this.droppOm -= dt;
    this.bubbelOm -= dt;
    if (fart > 0.3 && this.bubbelOm <= 0) {
      this.bubbelOm = 0.5;
      spela('bubblor', { styrka: 0.16, slump: 0.2 });
    }
    if (fart > 0.3 && this.droppOm <= 0) {
      this.droppOm = 0.045;
      const s = Math.sin(t * 40) > 0 ? 1 : -1;
      this.rok.puff(g.localToWorld(v3([s * 0.3, -0.1, -2.9])), [s * 0.8, 1.6 + slump(t * 60, 2), 1.4], 0.1 + slump(t * 60, 1) * 0.1, 0.6, '#ffffff');
      this.rok.puff(g.localToWorld(v3([s * 0.75, 0.02, 1.7])), [s * 1.3, 1.1, 1.8], 0.08 + slump(t * 60, 3) * 0.07, 0.5, '#ffffff');
    }
    this.en('kajen', FRAMME, () => { puff(12, new THREE.Vector3(VID.x, 0, KAJ.z + 0.9), '#ffffff', 1.6, 0.12, 2.6); ljud.duns(0.45, 'tra-duns'); spela('plask', { styrka: 0.22, fart: 0.8 }); this.gupp.vn -= 0.7; });
    this.rok.steg(dt);
  }

  private kameran(t: number, form: number) {
    const k = this.kam, bort = Math.max(1, 1.5 / form), f = (a: number, b: number) => mjuk(t, a, b);
    const satt = (p: P3, m: P3, mitt: P3, vid = 36, sol: P3 = [-10, 19, 9]) => {
      k.fov = vid;
      // På en smal skärm backar kameran från det den tittar på.
      k.position.set(m[0] + (p[0] - m[0]) * bort, Math.max(0.35, m[1] + (p[1] - m[1]) * bort), m[2] + (p[2] - m[2]) * bort);
      k.lookAt(...m);
      this.sol.target.position.set(...mitt);
      this.sol.position.set(mitt[0] + sol[0], mitt[1] + sol[1], mitt[2] + sol[2]);
    };
    const { x, z } = this.ubat.g.position;
    if (t < BILD.bat) {
      // En enda lång åkning: från viken och fabriken in till hundarna, som sedan svävar mitt i bilden.
      const p = mix3(mix3([-0.6, 2.7, 12.2], [-1.9, 1.75, 8], f(0.2, 4.4)), [-2, 1.7, 7.5], f(4.6, 8.2)), m = mix3(mix3([1.6, 5.4, -14], [0.15, 1.45, 0.6], f(0.4, 4.2)), [0.1, 1.95, 0.6], f(4.8, 6.4));
      satt(p, mix3(m, [0.1, 1.35, 0.6], f(7.5, 8.2)), [0, 0, 0]);
    } else if (t < BILD.over) satt(mix3([10.7, 2.3, -8.9], [11, 2.5, -9], f(8.5, 12)), mix3([4.7, 1.75, -0.4], [6.7, 1.35, -2.4], f(9.9, 11.7)), [5, 0, -2], 37, [4, 19, -12]);
    else if (t < BILD.kaj) {
      const u = f(12.1, 15.5);
      satt([x + blanda(-6.6, -4.8, u), blanda(1.8, 3.2, u), z + blanda(-6, 7.6, mjuk(t, 12.2, 15.3))], [x + blanda(-0.3, 0.9, u), blanda(1.35, 2.8, u), z + blanda(-0.8, -8, mjuk(t, 13.6, 15.4))], [x, 0, z], 42);
    } else satt(mix3([-7.6, 3.5, -41.4], [-5.4, 2.9, -47.8], f(16.4, 19.5)), mix3([1.2, 1.35, -46.9], [0.1, 1.9, -53.6], f(17.5, 19.4)), [0, 0, -49], 42);
    k.aspect = form;
    k.updateProjectionMatrix();
    this.strand.visible = t < BILD.kaj;
  }

  private ljuden(t: number) {
    const [liten, stor] = this.hundar;
    // Vattnet skvalpar runt ubåten, och bandet vid kajen rullar igång.
    runt('porla', t > BILD.bat && t < BILD.kaj + 2 ? 0.1 : 0.03, 0.8, 0.5);
    runt('band', 0.24 * mjuk(t, BANDET.igang, BANDET.igang + 0.6), 0.8 + 0.2 * mjuk(t, BANDET.igang, BANDET.igang + 1.2), 0.2);
    // Doften: klara toner som letar sig närmare.
    this.en('doft', 1, () => (spela('glitter', { styrka: 0.12, fart: 0.75 }), [523, 587, 659, 784, 880, 1047].forEach((h, i) => tonen(h, h * 1.01, 0.7, { typ: 'sine', styrka: 0.05 + i * 0.006, om: i * 0.42 }))));
    this.en('nos', DOFT.fram, () => [0, 0.2, 0.4, 0.62, 0.8, 1].forEach((om) => ljud.snus(om)));
    this.en('lyfter', DOFT.lyfter, () => (spela('glitter', { styrka: 0.2, fart: 0.85, om: 0.1 }), [392, 494, 587, 740, 880, 988, 1175].forEach((h, i) => tonen(h, h * 1.015, 0.9, { typ: 'sine', styrka: 0.07, om: i * 0.17 }))));
    this.en('borta', DOFT.borta, () => spelaLater({ in: [['svep', 0.26, 0, { fart: 0.8 }]], annars: () => brus(0.3, 2600, 0.12), ton: () => tonen(880, 320, 0.35, { typ: 'sine', styrka: 0.1 }) }));
    this.en('faller', DOFT.faller, () => (spela('svep', { styrka: 0.2, fart: 1.2 }), tonen(1100, 260, 0.36, { typ: 'sine', styrka: 0.14 })));
    this.en('skall', 8.18, () => (ljud.skall(true), liten.ror.skall()));
    HUND.forEach((q, i) => {
      this.en(`hopp${i}`, q.hopp[0], () => spelaLater({ in: [['tass-sand', i ? 0.36 : 0.26], ['svep', i ? 0.16 : 0.12, 0.02, { fart: i ? 1.15 : 1.4 }]], ton: () => tonen(i ? 200 : 300, i ? 420 : 640, 0.18, { typ: 'sine', styrka: 0.12 }) }));
      this.en(`kupol${i}`, q.hopp[1] + 0.36 + i * 0.05, () => (spela('lucka', { styrka: 0.26, fart: i ? 1.05 : 1.2, langd: 0.35 }), tonen(i ? 300 : 420, i ? 620 : 860, 0.09, { typ: 'sine', styrka: 0.24 })));
      this.en(`fall${i}`, q.ur[0] - 0.28, () => (spela('lucka', { styrka: 0.2, fart: i ? 1.2 : 1.35, langd: 0.3 }), tonen(i ? 620 : 860, i ? 300 : 420, 0.1, { typ: 'sine', styrka: 0.16 })));
      this.en(`ur${i}`, q.ur[0], () => spelaLater({ in: [['svep', i ? 0.18 : 0.14, 0, { fart: i ? 1.05 : 1.3 }], ['plask', i ? 0.13 : 0.09, 0.06, { fart: 1.35 }]], ton: () => tonen(i ? 200 : 300, i ? 420 : 640, 0.18, { typ: 'sine', styrka: 0.12 }) }));
    });
    this.en('tut', UT - 0.05, () => spelaLater({ in: [['tuta', 0.32, 0, { fart: 1.5, langd: 0.15 }], ['tuta', 0.32, 0.2, { fart: 1.5, langd: 0.2 }]], annars: () => [0, 0.2].forEach((om) => tonen(392, 392, 0.14, { typ: 'square', styrka: 0.05, om })) }));
    this.en('skall2', 13.4, () => (ljud.skall(false), stor.ror.skall()));
    this.en('bandet', BANDET.igang, () => spelaLater({ in: [['spak', 0.4, 0, { langd: 0.5 }], ['hydraulik', 0.2, 0.1, { langd: 0.7 }]], annars: ljud.klick, ton: () => tonen(70, 190, 0.5, { typ: 'sawtooth', styrka: 0.08 }) }));
    this.en('remsor', BILD.ivag - 0.12, () => spelaLater({ in: [['svep', 0.34, 0, { fart: 0.9 }], ['svep', 0.26, 0.09, { fart: 1.15 }]], annars: () => [0, 0.08].forEach((om) => brus(0.06, 1200, 0.35, om)) }));
    const { fart } = this.vagen(t), gar = t < BILD.kaj ? Math.max(fart, mellan(t, UT - 0.35, UT + 1, 0.2) * 0.4) : fart;
    ljud.motor(gar > 0.02 ? 0.25 + gar * 0.45 : 0, gar > 0.02 ? 0.55 * Math.min(1, gar * 2) : 0);
  }
  stang() {
    ljud.motor(0, 0);
    this.fram?.stang();
    this.scen.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
    this.rok.m.dispose();
  }
}
