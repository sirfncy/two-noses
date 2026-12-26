import * as THREE from 'three';
import type { Karaktar } from '../../karaktarer';
import type { Varld } from '../../regler/varld';
import { notform } from '../ankomst';
import { slapp, tiden, utanSkugga } from '../former';
import { figur, Rorelse } from '../hund';
import { runt, spela } from '../inspelat';
import { skenet } from '../rymdform';
import { akning, blanda, blanda3, klam, mellan, mjuk, type Nyckel, type P3 } from '../kameravag';
import { ljud, tonen } from '../ljud';
import { manstass } from '../rymdljud';
import { Langsvans } from '../svans';
import { Stjarnbarn } from '../svavvy';
import type { Resa, Vy } from '../vy';
import { bergen } from '../manberg';
import { Himmel, Kedja, ljusring, manen, manmark } from '../kontor/rymden';
import { skuggflack } from '../kontor/sakerna';
import { Sloja, tackt } from '../kontor/slojan';
import { akPa, Luftvag, riktad, SLAP, Stjarnor, stjarnton, TJOCK, type Akare } from '../kontor/stjarnvag';
import { godisIKassen, handtaget, Packandet, type Packning, type Stalle } from '../kontor/vaskan';
import { Dynlandning } from './dynlandning';
import { Fallstjarna, strackan as langs } from './fallstjarna';

/**
 * Scenen från månen till öknen, 26 sekunder. Husses vissling har just svarat, och en bro av stjärnor lyser hela vägen ner till jorden.
 * Echo skäller så att sakerna hoppar ner i tygkassen, Kåda tar den med svansen, och så rutschar de ut på bron: Echo på magen och Kåda på rumpan.
 * Men solen går upp bakom jorden, och då slocknar stjärnorna bakifrån, en efter en. De hoppar från stjärna till stjärna och landar båda på den allra sista.
 * Den sjunker, och så faller den. Resten spelas i öknen, se `dynlandning.ts`.
 */
const V = THREE.Vector3, P = Math.PI, { sin, max, min } = Math;
/** Visslingen, skallet, när de springer, hoppar ner på bron, reser sig, hoppar från stjärna till stjärna, landar på den sista och faller, och klippet. Alla tider i sekunder. */
export const TID = { vissling: 0.45, skall: 1.4, spring: 2.65, grepp: 3.62, ner: 6.75, upp: 8.5, hopp: 8.9, sist: 11.28, still: 11.78, faller: 12.55, klipp: 13.7 } as const;
/** Farten på marken, i m/s, och hela vägen: [sekund, fart]. */
const SPRING = 7.5, HOPPFART = 11, FARTER = [[TID.spring, 0], [TID.spring + 0.5, SPRING], [TID.ner, SPRING], [8.1, 15], [TID.hopp, HOPPFART], [TID.sist, HOPPFART], [TID.still, 0], [TID.faller, 0], [TID.klipp, 40]] as const;
/** Hur långt mitten av sällskapet har kommit. */
export const strackan = (t: number) => langs(FARTER, t);
/** Var den sista stjärnan ligger, hur långt det är mellan de sista, och hur långt före och efter mitten hundarna är när de hoppar. */
export const SIST = strackan(TID.still);
const GLESA = 5, LANGT = (SIST - 0.9 - strackan(TID.hopp) - 2.5) / GLESA, ISAR = 2.5, OAR = Array.from({ length: GLESA + 1 }, (_, i) => SIST - 0.9 - (GLESA - i) * LANGT);
/** Hur högt den som hoppar är, på varje plats längs vägen. Alla följer samma bågar, även kassen. */
export const hoppet = (s: number) => { const f = (s - OAR[0]) / LANGT; return f <= 0 || f >= GLESA ? 0 : 4.6 * (f % 1) * (1 - (f % 1)); };

/** Från ljusringen, över kraterns kant till höger, upp på krönet och ner mot jorden. Kameran och hundarna följer samma väg. */
export const VAGEN = new Luftvag([
  [0, 0, 4.2], [0, 0, 1], [0.5, 0.02, -3.2], [2.4, 0.06, -6.6], [4.6, 0.56, -9.4], [6.6, 1.8, -12.6], [7.7, 3.4, -16.6], [7.4, 4.9, -21.4], [5.2, 5.4, -26.8], [1.4, 5, -33], [-2.8, 4, -39.6], [-5.6, 3, -47.4],
  [-5.8, 2.5, -55.6], [-3.6, 2.2, -63.6], [-0.4, 2, -71.2], [1.6, 1.9, -78.6], [2.2, 1.8, -84.4], [2.6, 0.2, -88.4], [2.9, -5, -91.4], [3, -14, -93.6], [2.6, -28, -95.6], [1.8, -48, -97.6], [1, -70, -99.6],
]);
/** Den första stjärnan ligger precis utanför kanten. */
const FORSTA = (() => { let s = 0; for (let r = 0; r < 14.4; r = Math.hypot(VAGEN.vid(s).p.x, VAGEN.vid(s).p.z)) if ((s += 0.1) < 6) r = 0; return s; })();
/** Så långt ligger bron still från början. Resten är bågen till jorden, som svänger ner och blir en rutschbana när de kommer upp på krönet. */
const KRON = FORSTA + 15;
/** Alla stjärnor utom den sista, som är för sig. */
const GLES = OAR.slice(1, -1);

/** Var och en räknat från mitten: [meter framåt, åt vänster, uppåt] och [varv, mage eller rumpa, tippning]. */
const { upp: UPP, hopp: HOPP, sist: LANDAR, still: STILL, faller: FALL } = TID, ECHO: Nyckel[] = [
  [TID.spring, [0, 1.15, 0], [0, 0, 0]], [3.7, [1.3, 0.8, 0], [0, 0, 0]], [5, [1.4, 0.08, 0], [0, 0, 0]], [6.5, [1.4, 0, 0], [0, 0, 0]], [6.78, [1.8, 0, 0.95], [0, 0.5, -0.16]], [7.1, [2.1, 0, 0], [0, 1, 0]],
  [UPP, [ISAR, 0, 0], [0, 1, 0]], [HOPP - 0.1, [ISAR, 0, 0], [0, 0, 0]], [LANDAR, [ISAR, 0, 0], [0, 0, 0]], [STILL, [1.05, 0, 0], [0, 0, 0]], [FALL - 0.25, [1.05, 0, 0], [0, 0, 0]], [FALL + 0.1, [1.05, 0, 0], [0, 1, 0]], [TID.klipp + 1, [1.05, 0, 0], [0, 1, 0]],
], KADA: Nyckel[] = [
  [TID.spring + 0.2, [0, -1.25, 0], [0, 0, 0]], [3.8, [-1.5, -0.8, 0], [0, 0, 0]], [5.2, [-1.4, -0.08, 0], [0, 0, 0]], [6.85, [-1.4, 0, 0], [0, 0, 0]], [7.08, [-1.4, 0, 0.42], [0, 0.6, 0]], [7.36, [-1.3, 0, 0], [0, 1, 0]],
  [UPP, [-ISAR, 0, 0], [0, 1, 0]], [HOPP, [-ISAR, 0, 0], [0, 0, 0]], [LANDAR, [-ISAR, 0, 0], [0, 0, 0]], [STILL, [-0.9, 0, 0], [0, 0, 0]], [FALL - 0.1, [-0.9, 0, 0], [0, 0, 0]], [FALL + 0.2, [-0.9, 0, 0], [0, 1, 0]], [TID.klipp + 1, [-0.9, 0, 0], [0, 1, 0]],
];
/** Hur den lilla och den stora ligger på vägen just nu. */
export function akare(t: number, stor: boolean): Akare {
  const [[o, sida, hojd], [vrid, f, tipp]] = akning(stor ? KADA : ECHO, t);
  const s = max(0, strackan(t) + o);
  return { s, sida, hojd: hojd + hoppet(s), vrid, tipp, mage: stor ? 0 : f, rumpa: stor ? f : 0 };
}

/** Var sakerna ligger i ljusringen och hur stora de är, precis som när kapitlet innan slutar. Sedan hoppar de ner i kassen en efter en, runt ringen. */
const RINGEN = 2.7, plats = (n: number, r = RINGEN): P3 => [sin(-P / 6 - (n * P) / 3) * r, 0, Math.cos(-P / 6 - (n * P) / 3) * r];
const KASSEN = plats(4), PARAPLY = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), new V(-0.26, 0.669, 0.698)));
const LIGGER: Record<Packning, Stalle> = {
  handske: { p: [plats(0)[0] + 0.31, 0.19, plats(0)[2] - 0.65], r: [-P / 2 + 0.03, 0, 2.7], s: 2.07 }, stovel: { p: [plats(1)[0] - 0.2, 0.02, plats(1)[2] - 0.16], r: [0, 0.9, 0], s: 1.4 }, mossa: { p: plats(2), r: [0, 0.2, 0], s: 1.12 },
  paraply: { p: [plats(3)[0] - 0.09, 1, plats(3)[2] + 0.24], r: [PARAPLY.x, PARAPLY.y, PARAPLY.z], s: 0.7 }, halsduk: { p: [plats(5)[0], 0.03, plats(5)[2]], r: [0, 0.35, 0], s: 1.2 }, mugg: { p: [0, 0.02, 0], r: [0, 0, 0], s: 1.97 },
};
const HOPPAR: Record<Packning, number> = { handske: 1.6, stovel: 1.78, mossa: 1.96, paraply: 2.12, mugg: 2.3, halsduk: 2.5 };
/** Stjärnbarnen som svävar bredvid ringen: var de är från början, och vid brons fot där de vinkar av. */
const BARN: [hem: P3, vid: P3][] = [[[-4.7, 2.1, 0.4], [1.3, 3.1, -11.8]], [[4.7, 2.1, 0.4], [11.4, 3.3, -9.2]]];

/** Kameran först, på månen: lågt bakom hundarna, med jorden till vänster och bron till höger. */
const PA_MANEN: Nyckel[] = [[0, [1.2, 2.1, 10.8], [-0.34, 2.5, -12]], [2.6, [1.05, 1.9, 10.1], [0.1, 2.4, -12]], [3.4, [-0.9, 2.5, 8.4], [1.2, 1.9, -11]], [4.3, [-4.2, 3.5, 3.6], [2.2, 1.3, -9]], [5.4, [-2.2, 5.4, -4], [5.2, 2.6, -17]]];
/** Sedan runt dem: vinkeln (0 är bakom och π framför), avståndet och höjden, och hur långt fram på vägen den tittar, hur högt och bildvinkeln. */
const RUNT: Nyckel[] = [
  [4, [0.42, 8.6, 4.2], [2.5, 0.8, 38]], [5.4, [0.4, 9, 5], [4.5, 0.4, 38]], [6.5, [0.32, 9.6, 6], [7, -0.6, 40]], [7.6, [0.3, 10, 5.4], [6, 0, 42]], [8.6, [0.3, 12, 2.6], [8, 3.4, 44]], [10.2, [0.42, 12.6, 2.2], [8, 4.2, 44]],
  [11.1, [0.75, 11, 2.2], [4, 3, 42]], [11.8, [1.35, 8.8, 1.9], [0.4, 1.2, 40]], [12.4, [1.45, 8.4, 2], [0, 0.8, 40]], [12.9, [1.1, 8.8, 5.2], [2, -0.4, 42]], [13.7, [0.35, 9.6, 6.4], [6, -0.4, 46]], [14.4, [0.3, 9.6, 6.4], [6, -0.4, 46]],
];
/** Solen i bildens hörn (`#stamning`) hör till dagen. I rymden är den borta, och den kommer med gryningen. */
export const solhornet = (styrka: number | null) => { if (typeof document !== 'undefined') document.getElementById('stamning')!.style.opacity = styrka === null ? '' : styrka.toFixed(3); };
/** Åt vilket håll bron leder på slutet. Dit vrids himlen när de dyker, så att jorden ligger rakt fram. */
const NERAT = VAGEN.vid(VAGEN.langd).p.sub(VAGEN.vid(SIST).p).normalize().add(new V(0, 0.12, -0.35)).normalize();
const LUT = new THREE.Quaternion().setFromUnitVectors(Himmel.jord, NERAT);

export class Stjarnfallet implements Resa {
  readonly scen = new THREE.Scene();
  readonly kam = new THREE.PerspectiveCamera(38, 1, 0.3, 900);
  t = 0;
  readonly hundar;
  readonly packandet = new Packandet(LIGGER, HOPPAR);
  readonly stjarnor = new Stjarnor(VAGEN, FORSTA, OAR[0], 1.12, 1, 2.3, GLES);
  /** Den sista, som bär båda två. */
  readonly sista = new Fallstjarna();
  /** Solen, som går upp bakom jorden. */
  private gryning = skenet('#ffdca0', 1, 0.95);
  private solen = skenet('#fff6dc', 1, 1);
  private himmel = new Himmel();
  private kedja = new Kedja();
  private sloja = new Sloja();
  private mane = manen();
  /** Samma berg vid horisonten som i slutet av Månen. De går ner i himlens mörker när kameran lyfter. */
  private berg = bergen();
  private ring = ljusring(RINGEN, [0, 1, 2, 3, 4, 5].map(plats));
  private luft = new THREE.HemisphereLight('#b7c0ff', '#7a6a98', 1.35);
  private sol = new THREE.DirectionalLight('#e6ebff', 1.75);
  private svans: Langsvans;
  private noter = [0, 1, 2].map(() => utanSkugga(notform()));
  private barn = BARN.map((_, i) => new Stjarnbarn(i ? 0.42 : 0.5, 40 + i, true, true));
  /** Polkagrisen, klubban och kulorna från fabriken, som sjunker ner i kassen när allt annat ska få plats. */
  private godis = godisIKassen();
  /** Skenet runt muggen som doftar hemma. */
  private doft = skenet('#ffb45a', 5.4, 0.6);
  private flackar;
  private gjort = new Set<string>();
  private sankt = 0;
  /** Slutet, i kapitlets egen värld. */
  private fram: Dynlandning | null = null;

  constructor(karaktarer: readonly [Karaktar, Karaktar], varld?: Varld, vy?: Vy) {
    const s = this.scen;
    s.background = new THREE.Color('#141329');
    s.fog = new THREE.Fog('#3a3678', 150, 420);
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048);
    this.sol.shadow.bias = -0.0008;
    this.sol.shadow.normalBias = 0.05;
    Object.assign(this.sol.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
    this.stjarnor.sken.styrka.value = 0.34;
    s.add(this.luft, this.sol, this.sol.target, this.himmel.g, this.berg.m, this.mane, this.ring, this.himmel.sken, this.packandet.g, this.stjarnor.g, this.kedja.g, this.sista.g, this.gryning, this.solen, this.sloja.m, this.doft, ...this.noter, ...this.barn.map((b) => b.g));
    this.ring.position.y = 0.05;
    (this.berg.m.material as THREE.ShaderMaterial).uniforms.df = { value: new THREE.Color('#272549') };
    this.berg.varme.value = 1;
    this.doft.position.set(0, 1.1, 0);
    this.packandet.kasse.add(this.godis);
    this.hundar = karaktarer.map((k, i) => {
      const f = figur(k), ror = new Rorelse(f, k.ansikte.oron === 'hangande', i);
      s.add(f.g);
      ror.tass = (styrka) => (akare(this.t, k.storlek === 'stor').s < FORSTA - 0.8 ? manstass(k.storlek === 'liten', styrka) : ljud.tass('sten', k.storlek === 'liten', styrka * 0.45));
      return { f, ror, k, stor: k.storlek === 'stor' };
    });
    this.flackar = karaktarer.map((k) => { const m = skuggflack(k.kropp.radie * 1.7, 0.3); s.add(m); return m; });
    this.svans = new Langsvans(karaktarer.find((k) => k.formaga === 'klibb')!);
    s.add(this.svans.g);
    if (varld && vy) this.fram = new Dynlandning(varld, vy.varld!, (i) => vy.skallar(i), karaktarer.find((k) => k.formaga === 'klibb')!, this.stjarnor.s.length + 1);
  }

  get kor() { return this.t >= TID.klipp; }
  get ankomst() { return this.kor ? this.fram : null; }
  get slut() { return this.kor && (!this.fram || this.fram.slut); }
  get skylt() { return !!this.ankomst?.skylt; }
  hoppa(helt = false) {
    this.t = max(this.t, TID.klipp);
    solhornet(null);
    this.fram?.hoppa(helt);
  }
  stang() {
    solhornet(null);
    this.fram?.stang();
    this.stjarnor.stang();
    this.scen.traverse((o) => o instanceof THREE.Points && o.geometry.dispose());
    slapp(this.scen);
  }

  steg(dt: number, bredd: number, hojd: number) {
    const t = (this.t += dt);
    if (this.kor) return solhornet(null), void this.fram?.steg(dt);
    solhornet(0);
    tiden.value = t;
    this.akarna(t, dt);
    this.kassen(t, dt);
    this.barnen(t, dt);
    const A = akare(t, false), B = akare(t, true);
    // Bron svänger ner framför dem när de springer upp på krönet.
    this.stjarnor.till = blanda(KRON, SIST, mjuk(t, 5, 7.2)) + 0.6;
    this.stjarnor.rita(t, dt, max(A.s, B.s), min(A.s, B.s, B.s - SLAP), (nr) => this.ton(nr));
    // Den sista ger efter under dem, darrar och släpper taget.
    const s = strackan(t), kvar = t - LANDAR, ned = kvar < 0 ? 0 : 0.34 * mjuk(kvar, 0, 0.18) * (1 - 0.5 * mjuk(kvar, 0.18, 0.5)) + 0.05 * sin(t * 34) * mjuk(t, STILL + 0.2, FALL) * (1 - mjuk(t, FALL, FALL + 0.3));
    this.sista.g.visible = t > 6.9;
    this.sankt = ned;
    this.sista.rita(VAGEN.vid(max(SIST, s)), t, { sankt: ned, snurr: t * 0.12, storlek: mjuk(t, 6.9, 7.5), svans: 16 * mjuk(t, FALL + 0.1, TID.klipp) }, (d) => VAGEN.vid(max(SIST, s) - d).p);
    this.kameran(t, bredd / hojd);
    this.ljuset(t);
    this.noter.forEach((n, i) => {
      // Visslingen svävar upp från staden på jorden.
      const f = klam((t - TID.vissling - i * 0.2) / 1.9);
      n.visible = f > 0 && f < 1;
      n.position.set(blanda(-9.5, -2.6, f) + i * 0.7, 4.2 + sin(f * 2.6) * 0.9 + sin(t * 4 + i * 2) * 0.12, blanda(-22, -7, f));
      n.rotation.z = sin(t * 4 + i) * 0.2;
      n.scale.setScalar(1.15 * mjuk(f, 0, 0.15) * (1 - mjuk(f, 0.78, 1)) + 0.001);
    });
    this.ljuden(t);
  }

  private akarna(t: number, dt: number) {
    this.hundar.forEach(({ f, ror, stor }, i) => {
      const a = akare(t, stor), forr = akare(t - 1 / 60, stor), r = VAGEN.vid(a.s), flyger = a.hojd > 0.06, akt = max(a.mage, a.rumpa) > 0.4, stannat = t > STILL - 0.1 && t < FALL, fart = klam(((a.s - forr.s) * 60) / SPRING, 0, 1.1);
      // Först tittar de mot jorden, sedan på varandra, och när det bär av rakt fram.
      const mot = mellan(t, 1, 1.45, 0.15) + mellan(t, 2.2, 2.7, 0.15), oj = mellan(t, STILL, FALL + 0.1, 0.16), sida = blanda(0.42, i ? 0.9 : -0.9, mot) * (1 - mjuk(t, 2.6, 2.9)) + (akt ? 0.35 * sin(t * 1.9 + i * 2) : 0) + oj * (stor ? 0.5 : 1.25), upp = blanda(0.24, stor ? -0.12 : 0.2, mot) * (1 - mjuk(t, 2.7, 3.2)) + (akt ? 0.22 : 0) - oj * 0.42;
      ror.steg({ fart: akt ? 1 : fart, luft: akt || flyger, vy: akt ? (flyger ? 2 : -4.5) : flyger ? (a.hojd - forr.hojd) * 60 : 0, ligger: a.mage, titta: { sida, upp }, haller: stor && t > TID.grepp && t < TID.grepp + 0.4 }, dt);
      akPa(f, VAGEN, a, stannat ? 0 : t);
      if (a.s > SIST - 1.2) f.g.position.addScaledVector(r.upp, -this.sankt);
      // På marken följer de ytan i kratern.
      if (a.s < FORSTA - 1) f.g.position.y = max(manmark(f.g.position.x, f.g.position.z), 0) + 0.02;
      else if (a.s < FORSTA) f.g.position.y = blanda(manmark(f.g.position.x, f.g.position.z) + 0.02, r.p.y + TJOCK / 2, a.s - FORSTA + 1);
      f.gap.visible ||= akt || flyger;
      if (akt || flyger) f.gap.scale.set(0.95, 0.75 + 0.2 * sin(t * 5 + i), 0.9);
      const flack = this.flackar[i];
      flack.visible = a.s < FORSTA - 0.8;
      flack.position.set(f.g.position.x, f.g.position.y + 0.04, f.g.position.z);
    });
  }

  /** De små följer med till kanten, sträcker på sig av glädje och tittar efter dem. */
  private barnen(t: number, dt: number) {
    this.barn.forEach((b, i) => {
      const [hem, vid] = BARN[i], f = mjuk(t, 2.8 + i * 0.3, 5.1 + i * 0.3), p = blanda3(hem, vid, f), nyss = [1.5 + i * 0.2, 5.5 + i * 0.25].some((v) => t >= v && t - dt < v), y = b.rita(t, dt, !nyss);
      b.g.visible = t < 11;
      b.g.position.set(p[0], p[1] + 1.1 * sin(f * P) + 0.26 * sin(t * 1.6 + i * 2) + y, p[2]);
      b.g.rotation.set(0, klam(-p[0] * 0.12, -0.6, 0.6) * (1 - f) + (P - 0.3 + i * 0.6) * mjuk(t, 5.4, 6.4), sin(t * 2 + i) * 0.13);
    });
    this.godis.position.y = -0.75 * mjuk(t, HOPPAR.stovel, HOPPAR.mugg + 0.4);
    const styrka = (this.doft.material as THREE.ShaderMaterial).uniforms.styrka;
    styrka.value = (0.55 + 0.05 * sin(t * 2)) * (1 - mjuk(t, HOPPAR.mugg - 0.3, HOPPAR.mugg + 0.2));
    this.doft.visible = styrka.value > 0.01;
  }

  /** Kassen står i ringen tills svansen tar tag, och släpar sedan efter. När Kåda snurrar svingar den runt henne i en vid båge. */
  private kassen(t: number, dt: number) {
    const { kasse } = this.packandet, b = akare(t, true), tagen = mjuk(t, TID.grepp + 0.18, TID.grepp + 0.85), fran = new V(...KASSEN), q0 = new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), -0.35);
    fran.y = manmark(fran.x, fran.z);
    if (!tagen) (kasse.position.copy(fran), kasse.quaternion.copy(q0));
    else {
      const { p, q } = kassens(t, b);
      kasse.position.lerpVectors(fran, p, tagen).y += sin(tagen * P) * 0.35;
      kasse.quaternion.copy(q0).slerp(q, tagen);
    }
    this.packandet.rita(t);
    const kada = this.hundar.find((h) => h.stor)!, g = kada.f.g;
    g.updateWorldMatrix(true, true);
    const ur = new V(0, 0.3, -1).applyQuaternion(g.quaternion), fast = t > TID.grepp;
    kada.f.svans.visible = !this.svans.rita(kada.f.svans.getWorldPosition(new V()), ur, fast ? handtaget(kasse) : null, t, dt);
  }

  private kameran(t: number, form: number) {
    const m0 = strackan(t), [p0, m0_] = akning(PA_MANEN, t), [[fi, r, h], [langt, upp, fov]] = akning(RUNT, t), f = mjuk(t, 4.3, 6), smal = max(1, 1.5 / form);
    const mitt = m0 - 0.4, ut = VAGEN.vid(mitt - Math.cos(fi) * r * smal), p = ut.p.addScaledVector(ut.sida, sin(fi) * r * smal).add(new V(0, h, 0)), dit = VAGEN.vid(mitt + langt);
    const m = blanda3(m0_, dit.p.addScaledVector(dit.upp, upp).toArray() as unknown as P3, f), fran: P3 = [m0_[0] + (p0[0] - m0_[0]) * smal, m0_[1] + (p0[1] - m0_[1]) * smal, m0_[2] + (p0[2] - m0_[2]) * smal];
    this.kam.position.set(...blanda3(fran, p.toArray() as unknown as P3, f));
    this.kam.position.y += sin(t * 37) * 0.02 * mjuk(t, 7, 9);
    // Bilden lutar med i svängarna.
    this.kam.up.set(0, 1, 0).lerp(ut.upp, 0.45 * f).normalize();
    // Medan solen går upp dras blicken mot jorden.
    const mal = new V(...m), ditat = 0.27 * mellan(t, 7.6, 11.4, 0.9);
    mal.lerp(Himmel.jord.clone().multiplyScalar(mal.distanceTo(this.kam.position)).add(this.kam.position), ditat);
    this.kam.lookAt(mal);
    this.kam.fov = blanda(36, fov, f);
    this.kam.aspect = form;
    this.kam.updateProjectionMatrix();
    this.kam.updateMatrixWorld();
    const lut = new THREE.Quaternion().slerp(LUT, mjuk(t, FALL - 0.1, TID.klipp - 0.2)), stiger = mjuk(t, 7, 10.6), k = this.kam.position;
    this.himmel.rita(k, lut, blanda(blanda(0.07, 0.2, mjuk(t, 4.5, 9)), 0.72, mjuk(t, FALL - 0.2, TID.klipp) ** 1.4), 0, mjuk(t, 6.8, 8.6) * (1 - mjuk(t, FALL, TID.klipp)));
    // Solen kommer upp bakom jorden, i kanten uppe till höger.
    const mot = Himmel.jord.clone().add(new V(0.05 + 0.1 * stiger, 0.02 + 0.1 * stiger, 0)).applyQuaternion(lut).normalize(), syns = mjuk(t, 6.8, 8.6) * (1 - mjuk(t, FALL, FALL + 0.7));
    for (const [m, r, styrka] of [[this.gryning, 420, 0.95], [this.solen, 96, 1]] as const) {
      m.visible = syns > 0.01;
      m.position.copy(k).addScaledVector(mot, m === this.solen ? 205 : 230);
      m.scale.setScalar(r * (0.5 + 0.5 * stiger) * (1 + 0.02 * sin(t * 3)));
      (m.material as THREE.ShaderMaterial).uniforms.styrka.value = styrka * syns;
    }
    this.berg.m.position.set(k.x, 0, k.z);
    this.berg.skum.value = mjuk(t, 3.2, 4.3);
    this.berg.m.visible = t < 4.3;
    const a = VAGEN.vid(blanda(KRON, SIST, mjuk(t, 5, 7.2)));
    this.kedja.rita(a.p, a.fram, this.himmel.staden(), k, t, mjuk(t, 8.2, 10));
    this.kedja.g.visible = t < 10;
    this.sloja.rita(tackt(t, TID.klipp, 0.9), '#3d468f', '#1a1f52', form, t * 2.2);
  }

  private ljuset(t: number) {
    const mitt = VAGEN.vid(strackan(t)).p, dag = mjuk(t, 7.8, 11);
    this.sol.position.copy(mitt).add(new V(11, 24, 13));
    this.sol.target.position.copy(mitt);
    // Stjärnorna och ringen lyser upp hundarna underifrån. Längre ner blir ljuset varmare.
    this.luft.groundColor.set('#a98a86').lerp(new THREE.Color('#e0a86a'), 0.55 * (1 - mjuk(t, 3, 4)) + 0.75 * mjuk(t, 5.5, 7));
    // Vid ringen är ljuset varmt av doften, precis som på Månen.
    const varm = 1 - mjuk(t, 3.4, 6.6);
    this.luft.color.set('#b7c0ff').lerp(new THREE.Color('#ffd3a4'), 0.8 * varm).lerp(new THREE.Color('#e9d6ff'), dag * 0.6);
    this.luft.intensity = 1.35 + 0.2 * dag - 0.15 * varm;
    this.sol.color.set('#e6ebff').lerp(new THREE.Color('#ffc588'), 0.9 * varm).lerp(new THREE.Color('#ffe2bd'), dag);
    this.sol.intensity = 1.75 + 0.65 * varm;
    // Det som är långt bakom ritas inte.
    this.ring.visible = this.mane.visible = t < 11.6;
    (this.scen.fog as THREE.Fog).color.set('#3a3678');
  }

  // ---------- Ljuden ----------
  private ton(nr: number) {
    const hz = stjarnton(nr), styrka = 0.105;
    tonen(hz, hz, 0.62, { typ: 'sine', styrka });
    tonen(hz * 2, hz * 2, 0.34, { typ: 'sine', styrka: styrka * 0.45 });
    tonen(hz * 4.01, hz * 4, 0.09, { typ: 'sine', styrka: styrka * 0.3 });
  }
  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    if (this.t - vid < 0.4) f();
  }
  private ljuden(t: number) {
    const liten = this.hundar.find((h) => !h.stor)!, stor = this.hundar.find((h) => h.stor)!;
    this.en('vissling', TID.vissling, () => ljud.vissling(0, 0.85));
    this.en('skall', TID.skall, () => (ljud.skall(true), liten.ror.skall()));
    this.en('lock', HOPPAR.mugg - 0.22, () => spela('klick', { styrka: 0.42, fart: 0.8 }));
    this.en('paraply', HOPPAR.paraply - 0.04, () => spela('svep', { styrka: 0.34, fart: 1.7 }));
    this.en('barn', 1.5, () => [0, 0.09].forEach((om, i) => tonen(1047 * (1 + i * 0.26), 1319 * (1 + i * 0.26), 0.13, { typ: 'sine', styrka: 0.05, om })));
    this.en('vinkar', 5.55, () => (spela('glitter', { styrka: 0.22, fart: 1.1 }), [0, 0.1, 0.22, 0.32].forEach((om, i) => tonen(784 * [1, 1.335, 1.12, 1.5][i], 880 * [1, 1.335, 1.12, 1.5][i], 0.12, { typ: 'sine', styrka: 0.05, om }))));
    this.en('svanger', 5.05, () => spela('svep', { styrka: 0.4, fart: 0.42 }));
    // Varje sak som landar i kassen är ett plopp i sin egen ton.
    this.packandet.landar.forEach(({ namn, t: nar }, i) => {
      this.en(namn, nar - 0.03, () => { const hz = 262 * 2 ** ([0, 2, 5, 7, 9, 12][i] / 12); tonen(hz * 0.75, hz * 1.5, 0.13, { typ: 'sine', styrka: 0.2 }); spela('studs', { styrka: 0.2, fart: 1.3 + i * 0.06 }); });
    });
    this.en('tar', TID.grepp + 0.2, () => (spela('svep', { styrka: 0.3, fart: 1.4 }), tonen(180, 420, 0.2, { styrka: 0.12 })));
    this.en('skall2', TID.ner - 0.1, () => (ljud.skall(true), liten.ror.skall()));
    this.en('ner', 7.08, () => ljud.duns(0.2));
    this.en('ner2', 7.34, () => (ljud.duns(0.34), ljud.skall(false, 0.12), stor.ror.skall()));
    this.en('sol', 7.6, () => spela('ding', { styrka: 0.16, fart: 0.5 }));
    // Tassarna på varje stjärna, och den stora en halv sekund efter.
    for (let k = 1; k <= GLESA; k++) {
      this.en(`liten${k}`, HOPP + (k * LANGT) / HOPPFART, () => (spela('studs', { styrka: 0.26, fart: 1.3 + k * 0.05 }), k < GLESA && spela('svep', { styrka: 0.12, fart: 1.7 })));
      if (k < GLESA) this.en(`stor${k}`, HOPP + (k * LANGT + 2 * ISAR) / HOPPFART, () => spela('studs', { styrka: 0.34, fart: 0.95 + k * 0.04 }));
    }
    this.en('sist', STILL - 0.04, () => (ljud.duns(0.3), this.ton(this.stjarnor.s.length)));
    this.en('darrar', STILL + 0.3, () => tonen(330, 262, 0.4, { typ: 'triangle', styrka: 0.1 }));
    this.en('oj', FALL - 0.02, () => (tonen(784, 131, 1.1, { typ: 'sine', styrka: 0.2 }), spela('svep', { styrka: 0.6, fart: 0.5 }), ljud.skall(true, 0.24), liten.ror.skall()));
    this.en('oj2', FALL + 0.5, () => (ljud.skall(false), stor.ror.skall()));
    runt('miljo-vind', 0.35 * mjuk(t, 6.6, 8.6) + 0.35 * mjuk(t, FALL, FALL + 0.6), 1.25);
  }
}
/** Var kassen är: bakom Kåda, i samma bågar som hon hoppar i. */
export function kassens(t: number, b: Akare): { p: THREE.Vector3; q: THREE.Quaternion } {
  const s = b.s - SLAP, ram = VAGEN.vid(s), skump = Math.abs(sin(t * 9.5)) * mjuk(t, 4.4, 5) * (1 - mjuk(t, TID.sist, TID.still)), svav = mjuk(t, TID.sist, TID.still) * (1 - mjuk(t, TID.faller, TID.faller + 0.4));
  const p = ram.p.clone().addScaledVector(ram.sida, b.sida * 0.7 + sin(t * 2.3) * 0.16 * mjuk(t, 7, 8));
  p.addScaledVector(ram.upp, (s < FORSTA ? 0.04 : TJOCK / 2) + 0.1 * skump + hoppet(s) * (1 - 0.75 * svav) + 0.1 * svav * sin(t * 2.6));
  if (s < FORSTA - 1) p.y = max(p.y, manmark(p.x, p.z) + 0.04 + skump * 0.12);
  return { p, q: riktad(ram, sin(t * 3.1) * 0.12, 0.12 * svav) };
}
