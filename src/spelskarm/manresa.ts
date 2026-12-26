import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';
import type { Varld } from '../regler/varld';
import { sitter } from './doftvy';
import { snofarg } from './fjallfarg';
import { benform, kontur, konturform, sak, slapp, slump, tiden } from './former';
import { Halsduksband, Runthalsen } from './halsduksband';
import { figur, Rorelse, type Hallning } from './hund';
import { runt, spela } from './inspelat';
import { akning, blanda, klam, mellan, mjuk, type Nyckel, type P3 } from './kameravag';
import { brus, ljud, tonen } from './ljud';
import { dyker, Landningen, STOFTET } from './manlandning';
import { Sloja, tackt } from './kontor/slojan';
import { klotfalt, mala, nat, ruta } from './mjuk';
import { Natthimmel } from './natthimmel';
import { FONSTER, Raket, radie } from './raket';
import { Fard } from './raketfard';
import { FONSTRET, Kabin, KNAPPEN, SATEN, tillSatet, type Rutan } from './raketkabin';
import { skenet, tick } from './rymdform';
import { hojd, PLATS, Snotopp } from './snotopp';
import { Stoft } from './stoft';
import type { Klot } from '../karaktarer/typ';
import type { Resa, Vy } from './vy';

const { sin, cos, PI, atan2, hypot, abs, max, min, exp } = Math;
type V = THREE.Vector3;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** När varje bild börjar, i sekunder: toppen, luckan, kabinen, starten, glimten av månen, norrskenet, viktlösheten, månen och landningen. Från `ned` spelas den i kapitlets egen värld, se `manlandning.ts`. */
export const BILD = { topp: 0, lucka: 4.3, kabin: 7.97, start: 11, glimt: 12.95, sken: 16.85, rymd: 19.6, mane: 23.3, ned: 25.6 };
/** Allt här under räknas från när bilden börjar. */
export const T = {
  /** Två små klumpar faller, och sedan allt på en gång. En våg av snö rullar över hundarna, lampan tänds i fönstret, och de skakar av sig. */
  topp: { klumpar: [0.95, 1.5], ras: [1.8, 2.8], vag: [2.4, 2.95], tackt: [2.86, 2.66], lampa: 3.2, skakar: [3.6, 4.15] },
  /** Luckan öppnas. Den lilla hoppar in, den stora fastnar, och den lilla tittar ut genom fönstret på honom. Så kommer han loss, och luckan stängs. Halsduken hänger ut, och sugs in. */
  lucka: { oppnas: [0.08, 0.72], springer: [0.5, 1.0], hoppar: [1.42, 2.02], inne: [1.8, 3.1], fast: 2.38, tittar: [2.42, 3.06], stangs: [3.18, 3.4], sugs: [3.42, 3.58] },
  /** Den lilla sätter sig på knappen, och lamporna slocknar en i taget. */
  kabin: { tryck: 0.82, lampor: [1.62, 2.1, 2.58] },
  /** Motorn tänds, raketen tar sats och lyfter. */
  start: { tand: 0.12, lyft: 0.92 },
  /** På väg genom molnen är rutan immig. Den lilla hoppar upp och glider ner längs glaset med tassarna, och i strecket lyser månen för första gången, liten och rund. De tittar på varandra, och så är den borta bakom ett moln. */
  glimt: { hopp: [0.3, 0.62], glider: [0.7, 1.42], ner: 1.66, mane: [1.25, 1.6], mote: [2.15, 2.85], borta: [3.05, 3.45] },
  /** Nosarna trycks mot rutan. Motorn stannar, och allt blir tyst. */
  sken: { nosar: 0.95, tyst: 2.3 },
  /** Nosen slår till benet, den stora nafsar efter det, och de stöter ihop. Månen är tillbaka i fönstret, mycket större, och växer. */
  rymd: { benet: [1.15, 2.15], krock: 2.85, mane: [0.35, 1.9] },
  /** Raketen vänder fenorna mot månen, och bromsar. */
  mane: { vander: [0.45, 1.4], broms: 1.35 },
};

const DIT: P3 = [sin(PLATS.vinkel), 0, cos(PLATS.vinkel)];
/** En plats framför luckan, så här långt från raketens mitt. */
const framfor = (r: number, y = 0, sida = 0): V => { const x = PLATS.x + DIT[0] * r + DIT[2] * sida, z = PLATS.z + DIT[2] * r - DIT[0] * sida; return V3(x, y + hojd(PLATS.x, PLATS.z), z); };
/** Halsdukens väg från den blå stolens dyna, uppför ryggen och ner bakom den. Den följer stolens form. */
const STOLSVAG = ((): P3[] => {
  const { x, z, topp, s, vrid } = SATEN[0], [c, w] = [cos(vrid), sin(vrid)], ut: P3[] = [];
  let sida = -0.24 * s, h = topp + 0.7, l = 0.2 * s;
  const p = (dh = 0, dl = 0): P3 => [x + c * sida + w * (l + dl), h + dh, z - w * sida + c * (l + dl)], d = (dh = 0, dl = 0) => tillSatet(0, ...p(dh, dl));
  while (d() > 0.066) h -= 0.005;
  // De första stegen går längs dynan. Änden hänger en bit upp på ryggen.
  for (let i = -8; i < 30; i++, sida += 0.007) {
    if (i >= 0) ut.push(p());
    for (let n = 0; n < 5; n++) {
      const e = 0.01, gh = d(e) - d(-e), gl = d(0, e) - d(0, -e), k = hypot(gh, gl) || 1, bort = d() - 0.066;
      h += (gl * 0.011 - gh * bort) / k;
      l += (-gh * 0.011 - gl * bort) / k;
    }
  }
  return ut;
})();
const kurva = (...p: P3[]) => new THREE.CatmullRomCurve3(p.map((q) => V3(...q)), false, 'centripetal');
const paSnon = (x: number, z: number): P3 => [x, hojd(x, z), z];

/** Den lillas plats framför rutan i glimten: på pulpeten, och mot glaset när den glider ner. Och var strecken efter tassarna och månen är, räknat från mitten av rutan. */
const PULPET: P3 = [-0.48, 0.93, -1.8], GLASET = { z: -2.42, topp: 1.86, botten: 1.18, tassar: 0.5 }, SPAR = [-0.6, -0.37], SKYMT: [number, number] = [-0.47, 0.3];

/** Vad en hund gör just nu: var den är, hur den är vänd och vad den har för sig. */
interface Pose extends Partial<Hallning> { p: V; v: number; /** Nosen uppåt. */ stig?: number; /** Runt sin egen längd. */ roll?: number; /** Vart den tittar. */ mal?: V | null; sitter?: number; /** Bakbenen sparkar i luften. */ spark?: number; /** Framtassarna rakt fram mot glaset. */ glas?: number; /** Frambenen rakt fram. */ dyk?: number; /** Hur viktlös den är. */ svav?: number; /** Den följer med raketen och rör sig inte själv. */ medfoljer?: boolean; /** Öronen far upp. */ hapen?: number; dold?: boolean; skala?: number }
interface Hunden { f: ReturnType<typeof figur>; ror: Rorelse; mossa: THREE.Group; p: V; v: number; mitt: number; luft: boolean; /** Hur ihoptryckt den är just nu. */ strack: number }

/** En snömössa på huvudet och längs ryggen, formad efter hunden själv. */
function snomossa({ f }: Pick<Hunden, 'f'>): THREE.Group {
  const mossa = new THREE.Group();
  const topp = (m: THREE.Mesh, x: number, z: number) => { const a = m.geometry.attributes.position; let y = -9; for (let i = 0; i < a.count; i++) if (hypot(a.getX(i) - x, a.getZ(i) - z) < 0.12) y = max(y, a.getY(i)); return y; };
  for (const [del, langs, tjock] of [[f.huvud, [0.3, 0.52, 0.7], 0.2], [f.kropp, [0.14, 0.32, 0.5, 0.66], 0.17]] as const) {
    const m = del.children[0] as THREE.Mesh;
    m.geometry.computeBoundingBox();
    const { min: a, max: b } = m.geometry.boundingBox!, klot: Klot[] = langs.map((f, i) => { const z = blanda(a.z, b.z, f), x = (i % 2 ? 1 : -1) * (b.x - a.x) * 0.06, y = topp(m, x, z); return [[x - 0.1, y - tjock * 0.35, z], [x + 0.12, y - tjock * 0.3, z + 0.04], tjock * (1 - i * 0.08), tjock * 0.86, 0.14]; });
    const g = mala(nat(klotfalt(klot), ruta(klot, false), 0.05), (_x, y) => (y > 0 ? '#f6fbff' : '#dbe8fa')), o = new THREE.Group(), yta = new THREE.Mesh(g, snofarg);
    o.add(yta, new THREE.Mesh(konturform(g), kontur(0.045, '#3f5f9c')));
    o.position.copy(m.position);
    del.add(o);
    mossa.userData[del === f.huvud ? 'huvud' : 'kropp'] = o;
  }
  return mossa;
}

/**
 * Raketresan från fjället till månen, en halv minut. Snön rasar av raketen, hundarna klättrar in, och den lilla sätter sig på den stora knappen.
 * Månen syns inte förrän de är uppe i molnen: då torkar den lilla av den immiga rutan, och där ute glimmar den till. Sedan far de genom norrskenet med nosarna mot fönstret.
 * Ute i rymden blir det tyst, och de svävar efter ett ben medan månen växer. Sedan landar de i kapitlet.
 */
export class Raketresan implements Resa {
  readonly scen = new THREE.Scene();
  readonly kam = new THREE.PerspectiveCamera(36, 1, 0.1, 420);
  t = 0;
  readonly hundar: Hunden[];
  readonly raket = new Raket();
  readonly himmel = new Natthimmel();
  readonly stoft = new Stoft(360);
  readonly topp = new Snotopp(this.stoft);
  readonly kabin = new Kabin(this.himmel);
  private fard = new Fard();
  readonly duk = new Halsduksband();
  readonly kragar: Runthalsen[];
  private ben: THREE.Object3D;
  private sol = new THREE.DirectionalLight('#fff3d6', 1.5);
  private luft = new THREE.HemisphereLight('#bdd0ff', '#4a5fb6', 1.2);
  private varm = new THREE.PointLight('#ffb765', 0, 8, 1.4);
  private sken = skenet('#ffcf7d', 3.6, 0);
  private gjort = new Set<string>();
  private bild = -1;
  private rok = 0;
  /** Slutet i kapitlets egen värld. */
  private fram: Landningen | null = null;
  private stoftet = new Sloja();

  constructor(karaktarer: readonly [Karaktar, Karaktar], varld?: Varld, vy?: Vy) {
    const s = this.scen, fog = new THREE.Fog('#33509e', 45, 210);
    s.fog = fog;
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048);
    this.sol.shadow.bias = -0.0008;
    this.sol.shadow.normalBias = 0.05;
    Object.assign(this.sol.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 });
    this.ben = sak(benform('#ffc933'), 0.035);
    this.ben.scale.setScalar(1);
    s.add(this.himmel.g, this.luft, this.sol, this.sol.target, this.varm, this.topp.g, this.raket.g, this.kabin.g, this.fard.g, this.duk.g, this.ben, this.stoft.m, this.sken, this.stoftet.m);
    this.hundar = karaktarer.map((k, i) => {
      const f = figur(k), ror = new Rorelse(f, k.ansikte.oron === 'hangande', i);
      s.add(f.g);
      ror.tass = (styrka) => { if (this.t < BILD.kabin) spela('tass-sno', { styrka: 0.15 * styrka, fart: k.storlek === 'liten' ? 1.2 : 0.95, slump: 0.15 }); else if (this.t < BILD.start) ljud.tass('tra', k.storlek === 'liten', styrka); };
      const h: Hunden = { f, ror, mossa: null!, p: V3(), v: 0, mitt: k.storlek === 'liten' ? 0.42 : 0.72, luft: false, strack: 1 };
      h.mossa = snomossa(h);
      return h;
    });
    this.kragar = this.hundar.map(({ f }, i) => new Runthalsen(f, i as 0 | 1));
    s.add(...this.kragar.map((k) => k.g));
    if (varld && vy) this.fram = new Landningen(varld, vy.varld!, (kraft) => vy.stot(kraft));
  }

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
    return this.t >= BILD.ned;
  }
  /** Nere på fjället spelar musiken lågt, och ute i rymden är det nästan tyst. */
  get musik() {
    return this.t < BILD.start ? 0.3 : 0.3 - 0.24 * mjuk(this.t - BILD.sken, T.sken.tyst - 0.4, T.sken.tyst + 0.2);
  }
  /** Inne i kabinen och ute i rymden blåser det inte. */
  get plats() {
    return (this.t >= BILD.kabin && this.t < BILD.start) || (this.t >= BILD.glimt && this.t < BILD.ned) ? 'tyst' : undefined;
  }
  hoppa(helt = false) {
    this.t = max(this.t, BILD.ned);
    this.fram?.hoppa(helt);
  }
  stang() {
    this.fram?.stang();
    slapp(this.scen);
    this.stoft.m.dispose();
  }

  steg(dt: number, bredd: number, hojden: number) {
    const t = (this.t += dt);
    if (this.kor) return void this.fram?.steg(dt);
    tiden.value = t;
    const nu = Object.values(BILD).findLastIndex((b) => t >= b), klipp = nu !== this.bild;
    if (klipp) this.stoft.tom();
    this.bild = nu;
    const inne = t >= BILD.kabin && t < BILD.start, glimt = t >= BILD.glimt && t < BILD.sken, svavar = t >= BILD.rymd && t < BILD.mane, { topp: q, kabin: k } = T;
    this.topp.g.visible = t < BILD.kabin || (t >= BILD.start && t < BILD.glimt);
    this.kabin.g.visible = inne || glimt || svavar;
    this.himmel.g.visible = !this.kabin.g.visible && !this.topp.g.visible;
    this.raket.g.visible = !this.kabin.g.visible;
    this.fard.g.visible = t >= BILD.sken && t < BILD.rymd;
    this.stoft.fall = t < BILD.kabin ? 1.6 : 0;
    this.ljuset(t);
    this.raketen(t, dt);
    if (this.topp.g.visible) this.topp.rita(t, dt, mjuk(t, q.ras[0], q.ras[1]) * 0.35 + 0.65 * klam((t - q.ras[0]) / (q.ras[1] - q.ras[0])), q.klumpar as [number, number], mjuk(t - BILD.start, T.start.tand, T.start.lyft + 0.5), mjuk(t, q.lampa, q.lampa + 0.25));
    if (this.kabin.g.visible) {
      const s = t - BILD.kabin;
      this.kabin.rita(t, { tryck: inne ? this.nedtryckt(s) : 1, lampor: k.lampor.map((l) => (inne ? mjuk(s, k.tryck, k.tryck + 0.12) * (1 - mjuk(s, l, l + 0.08)) : 0)), svav: svavar ? 1 : 0, skak: inne || glimt ? this.skak(t) : 0 }, glimt ? this.rutan(t - BILD.glimt) : undefined);
    }
    this.hundarna(t, dt, klipp);
    this.smatt(t, dt);
    this.kameran(t, bredd / hojden);
    this.manen(t);
    if (this.fard.g.visible) this.fard.rita(t, t - BILD.sken, 1 - 0.94 * mjuk(t - BILD.sken, T.sken.tyst - 0.1, T.sken.tyst + 0.35));
    this.stoft.steg(dt);
    this.ljuden(t);
  }

  // ---------- Raketen ----------
  /** Hur långt ner knappen är, med en liten studs. */
  private nedtryckt(s: number) {
    const q = s - T.kabin.tryck;
    return q < 0 ? 0 : 1 - exp(-q * 26) * cos(q * 34);
  }
  private skak(t: number) {
    const { kabin: k, start: a, sken: n } = T;
    if (t < BILD.start) return 0.25 * mellan(t - BILD.kabin, k.tryck, k.tryck + 0.3, 0.1) + mjuk(t - BILD.kabin, k.lampor[2], k.lampor[2] + 0.4);
    if (t >= BILD.glimt && t < BILD.sken) return 0.62;
    return t < BILD.sken ? 0.5 + mjuk(t - BILD.start, a.tand, a.lyft) : 0.55 * (1 - mjuk(t - BILD.sken, n.tyst - 0.1, n.tyst + 0.2));
  }
  /** Så långt upp har raketen kommit sedan den lyfte. */
  private upp(t: number) {
    const s = max(0, t - BILD.start - T.start.lyft);
    return 1.4 * s + 13 * s * s + 8 * s * s * s;
  }
  private raketen(t: number, dt: number) {
    const { raket: r } = this, glod = (this.sken.material as THREE.ShaderMaterial).uniforms.styrka;
    this.varm.intensity = glod.value = 0;
    r.g.rotation.set(0, 0, 0);
    r.norrsken.value = 0;
    if (t < BILD.kabin) {
      const s = t - BILD.lucka, { oppnas, inne, fast, stangs } = T.lucka, oppen = mjuk(s, oppnas[0], oppnas[1]), stangd = mjuk(s, stangs[0], stangs[1]), studs = s > oppnas[1] && s < 1.6 ? exp(-(s - oppnas[1]) * 9) * abs(sin((s - oppnas[1]) * 16)) * 0.09 : 0;
      // Den gungar till när någon hoppar in, och den stora gör det ordentligt.
      const gung = (vid: number, k: number) => (s > vid ? k * exp(-(s - vid) * 5) * sin((s - vid) * 17) : 0), sprattel = mellan(s, fast, inne[1], 0.1) * sin(t * 24) * 0.025;
      r.g.position.set(PLATS.x, hojd(PLATS.x, PLATS.z), PLATS.z);
      r.g.rotation.y = PLATS.vinkel;
      r.rita(t, { oppen: (oppen - studs) * (1 - stangd), lampa: mjuk(t, T.topp.lampa, T.topp.lampa + 0.25), tryck: gung(inne[0], 0.1) + gung(inne[1], 0.26) + gung(stangs[1], 0.1) + sprattel });
      // Det varma ljuset inifrån faller ut på snön.
      const ute = oppen * (1 - stangd);
      this.varm.color.set('#ffa64d');
      this.varm.position.copy(framfor(2.5, 1.15));
      this.varm.intensity = 2.3 * ute;
      this.sken.position.copy(framfor(1.15, 1.45));
      glod.value = 0.2 * ute;
    } else if (t >= BILD.start && t < BILD.glimt) {
      const s = t - BILD.start, { tand, lyft } = T.start, sats = mellan(s, lyft - 0.42, lyft + 0.02, 0.2) * 0.62, strack = s > lyft ? -0.7 * mjuk(s, lyft, lyft + 0.12) * (1 - 0.55 * mjuk(s, lyft + 0.2, lyft + 0.8)) : 0, eld = 0.2 + 0.3 * mjuk(s, tand, lyft - 0.1) + 0.75 * mjuk(s, lyft - 0.12, lyft + 0.1);
      r.g.position.set(PLATS.x, hojd(PLATS.x, PLATS.z) + this.upp(t), PLATS.z);
      r.g.rotation.y = PLATS.vinkel;
      r.rita(t, { eld: s < tand ? 0 : eld, tryck: sats + strack, skak: this.skak(t) });
      // Elden lyser upp snön runt om, men inte själva raketen.
      this.varm.color.set('#ff9a3c');
      this.varm.position.copy(framfor(1.9, 0.5));
      this.varm.intensity = s < tand ? 0 : 7 * eld * (1 - klam(this.upp(t) / 14));
      // Ånga och snörök runt foten.
      this.rok -= dt;
      if (s > tand && this.rok <= 0) {
        this.rok = s > lyft - 0.1 ? 0.011 : 0.032;
        const n = Math.floor(t * 997), v = slump(n, 1) * 2 * PI, stark = mjuk(s, tand, lyft), r0 = 0.5 + slump(n, 2) * 0.7;
        this.stoft.puff(framfor(0).add(V3(sin(v) * r0, 0.25, cos(v) * r0)), [sin(v) * (1.6 + stark * 5.4), 0.4 + slump(n, 3) * 1.3, cos(v) * (1.6 + stark * 5.4)], 0.5 + stark * 0.8, 0.9 + stark * 0.6, slump(n, 4) > 0.8 ? '#ffdcae' : '#eaf2ff');
      }
    } else if (t >= BILD.sken && t < BILD.rymd) {
      const s = t - BILD.sken, { tyst } = T.sken, dor = s > tyst - 0.28 ? klam(0.55 * abs(sin((s - tyst) * 11)) * (1 - mjuk(s, tyst - 0.05, tyst + 0.14))) : 1;
      r.g.position.set(sin(t * 2.2) * 0.1, -8 * (1 - mjuk(s, -0.5, 0.6)) + sin(t * 1.7) * 0.08, 0);
      r.g.rotation.set(sin(t * 1.9) * 0.018, sin(t * 0.8) * 0.05, sin(t * 2.4 + 1) * 0.022);
      r.norrsken.value = 0.8 * mjuk(s, 0.3, 0.8) * (1 - mjuk(s, 1.8, 2.5));
      r.rita(t, { eld: dor * 1.05, tryck: -0.34 * (1 - mjuk(s, tyst - 0.1, tyst + 0.3)), skak: this.skak(t) });
    } else if (t >= BILD.mane) {
      const s = t - BILD.mane, { vander, broms } = T.mane, v = mjuk(s, vander[0], vander[1]), bort = klam((s - 1.2) / (BILD.ned - BILD.mane - 1.2));
      // Den ligger med nosen mot månen och slår runt, så att fenorna kommer först.
      r.g.position.set(blanda(-0.7, 0, v) + sin(t * 1.3) * 0.06, blanda(-0.6, -0.1, v) + sin(t * 1.1) * 0.08, 2.2 - 1.5 * s - 6 * bort ** 1.8);
      r.g.quaternion.setFromEuler(new THREE.Euler(-PI / 2 + 0.16, 0, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), PI * v)).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), 0.5 + t * 0.14));
      // Mitten av raketen är vad den vrider sig runt.
      r.g.position.add(V3(0, -2.3, 0).applyQuaternion(r.g.quaternion));
      r.rita(t, { eld: 0.85 * mjuk(s, broms, broms + 0.16) });
    }
  }

  // ---------- Hundarna ----------
  private posen(i: 0 | 1, t: number): Pose {
    if (t < BILD.lucka) return this.paToppen(i, t);
    if (t < BILD.kabin) return this.vidLuckan(i, t - BILD.lucka);
    if (t < BILD.start) return this.iKabinen(i, t - BILD.kabin);
    if (t >= BILD.glimt && t < BILD.sken) return this.vidRutan(i, t - BILD.glimt);
    if (t < BILD.rymd) return this.vidFonstret(i, t);
    if (t < BILD.mane) return this.viktlos(i, t - BILD.rymd);
    return { p: V3(0, -50, 0), v: 0, dold: true };
  }
  private paToppen(i: 0 | 1, t: number): Pose {
    const s = i ? 1 : -1, andra = this.hundar[1 - i].p, { ras, tackt, skakar } = T.topp, hoppar = ras[0] + 0.36 + i * 0.06;
    const rygg = mjuk(t, hoppar, hoppar + 0.3), p = V3(...paSnon(s * 1.15 - 0.42 * rygg, 0.9 + 0.16 * rygg));
    // De ylar mot månen, hör snön och vänder sig, och hoppar till av raset. När vågen har rullat förbi tittar de på varandra.
    const mot = atan2(PLATS.x - p.x, PLATS.z - p.z), vand = mjuk(t, 1.1 + i * 0.12, 1.6 + i * 0.12), hopp = klam((t - hoppar) / 0.32), luft = hopp > 0 && hopp < 1, mote = mjuk(t, 3.02 + i * 0.08, 3.34 + i * 0.08);
    p.y += (i ? 0.26 : 0.34) * 4 * hopp * (1 - hopp);
    return {
      p, luft, v: blanda(blanda(PI - s * 0.16, mot, vand), i ? -1.2 : 1.25, mote), ylar: mellan(t, -0.6 - i * 0.1, 0.86 + i * 0.1, 0.3), ligger: 0.5 * mellan(t, tackt[i] - 0.18, tackt[i] + 0.34, 0.12), skakar: mellan(t, skakar[0] + i * 0.08, skakar[1] + i * 0.06, 0.08),
      mal: t < 1.02 ? null : mote > 0.3 ? (t < skakar[0] ? V3(andra.x, andra.y + (i ? 0.72 : 1.2), andra.z) : null) : framfor(0, 4.3 - 2.4 * mjuk(t, 1.05, 1.5) + 2.2 * mjuk(t, 1.62, 1.85) - 2.4 * mjuk(t, ras[0] + 0.3, ras[1])),
    };
  }
  private vidLuckan(i: 0 | 1, s: number): Pose {
    const golv = 0.985, { springer, hoppar, inne, fast, tittar, stangs } = T.lucka, inat = PLATS.vinkel + PI, avstamp = i ? 2.35 : 2.05, hopp = hoppar[i], fot = framfor(avstamp), mark = hojd(fot.x, fot.z) - hojd(PLATS.x, PLATS.z);
    const vag = i ? kurva(paSnon(-2.3, 2.9), paSnon(0.4, 3.3), framfor(3.1, 0, 0.16).toArray(), framfor(avstamp).toArray()) : kurva(paSnon(-2.2, 2.1), paSnon(0.6, 2.5), framfor(3, 0, -0.1).toArray(), framfor(avstamp).toArray());
    if (s < hopp) {
      const f = klam((s - springer[i]) / (hopp - springer[i])), p = vag.getPointAt(f), r = vag.getTangentAt(klam(f, 0.01, 0.99));
      p.y = hojd(p.x, p.z);
      return { p, v: atan2(r.x, r.z), fart: f > 0 ? 1 : 0 };
    }
    if (!i) {
      const h = klam((s - hopp) / 0.38), p = framfor(blanda(avstamp, -0.1, h), blanda(mark, golv, h) + 0.5 * 4 * h * (1 - h));
      if (s < tittar[0]) return { p, v: inat, luft: h < 1, dold: s > inne[0] + 0.12 };
      // Uppe i fönstret dyker den lilla upp, ser baken på sin vän och lägger huvudet på sned. Sedan dyker den ner och drar.
      const uppe = mjuk(s, tittar[0], tittar[0] + 0.16) * (1 - mjuk(s, tittar[1] - 0.12, tittar[1])), ner = mjuk(s, tittar[0] + 0.2, tittar[0] + 0.32), sned = mjuk(s, tittar[0] + 0.3, tittar[0] + 0.42);
      this.raket.g.updateMatrixWorld(true);
      return { p: this.raket.kropp.localToWorld(V3(-0.04, FONSTER.y - 0.72 - 0.75 * (1 - uppe) + 0.04 * ner, radie(FONSTER.y) - 0.74)), v: this.raket.g.rotation.y, roll: -0.2 * sned, medfoljer: true, hapen: 0.75 * ner, dold: s > tittar[1], mal: this.raket.kropp.localToWorld(V3(0, blanda(3, 1.2, ner), blanda(5, 1.7, ner))) };
    }
    // Den stora dyker in med nosen först, fastnar med magen på tröskeln och bakbenen i luften, tar sats och ploppar in.
    const h = klam((s - hopp) / 0.36), sprattlar = mellan(s, fast - 0.04, inne[1] - 0.12, 0.08), sats = mellan(s, inne[1] - 0.26, inne[1] - 0.02, 0.1), in_ = mjuk(s, inne[1] - 0.05, inne[1] + 0.12);
    const p = framfor(blanda(avstamp, 0.95, h) + sprattlar * (0.035 * sin(s * 21) - 0.05 * klam((s - fast) / 0.6)) + sats * 0.12 - in_ * 1.25, 0.3 * in_ + blanda(mark, 0.95, mjuk(h, 0, 0.46)) - 0.18 * mjuk(h, 0.85, 1) + sprattlar * 0.03 * abs(sin(s * 21)));
    return { p, v: inat + sprattlar * 0.09 * sin(s * 10.5), luft: h < 1, ligger: blanda(mjuk(h, 0.2, 0.5), 0.6, mjuk(h, 0.85, 1)), dyk: mjuk(h, 0.1, 0.4), spark: mjuk(h, 0.75, 1) * (1 - in_), stig: 0.22 * mellan(h, -0.2, 0.5, 0.25) - 0.05 * mjuk(h, 0.8, 1) + 0.4 * mjuk(in_, 0.6, 1), dold: s > stangs[1] };
  }
  private iKabinen(i: 0 | 1, s: number): Pose {
    const k = KNAPPEN, { tryck, lampor } = T.kabin, ner = this.nedtryckt(s) * k.ner, [a, b, c] = lampor, lampa = V3(s < a + 0.2 ? -0.68 : s < b + 0.2 ? 0 : 0.68, 3.2, -2.2), skak = mjuk(s, c, c + 0.4), mote = s > c + 0.22;
    if (i) {
      const q = SATEN[1], h = klam((s - 0.08) / 0.4), p = V3(blanda(2.15, q.x, min(1, h * 1.2)), blanda(0, q.topp + 0.03, h) + 0.6 * 4 * h * (1 - h), blanda(2.1, q.z + 0.06, h) + 0.1 * mellan(s, 0.3, 0.6, 0.12));
      // Den tittar på den lilla, länge, och sedan på lamporna. När allt skakar tittar de på varandra.
      return { p, v: blanda(PI + 0.4, -0.34, mjuk(h, 0.15, 0.95)), luft: h < 1, sitter: mjuk(s, 0.36, 0.62), ligger: 0.25 * skak, hapen: 0.6 * mjuk(s, c + 0.3, c + 0.42), mal: s < tryck + 0.12 ? V3(0.6, 1.4, 6) : s < a + 0.05 || mote ? V3(k.x, 1.0, k.z) : lampa };
    }
    const sats = V3(0.02, 0, 1.75), h = klam((s - 0.42) / (tryck - 0.42)), hopp = klam((s - tryck - 0.3) / 0.3);
    if (s < 0.42) { const p = V3(0.9, 0, 3.6).lerp(sats, s / 0.42); return { p, v: atan2(sats.x - 0.9, sats.z - 3.6), fart: 1 }; }
    const p = sats.lerp(V3(k.x, k.topp - ner, k.z - 0.02), h);
    p.y += 0.62 * 4 * h * (1 - h) + 0.13 * 4 * hopp * (1 - hopp);
    // Den snurrar runt i hoppet, sätter sig till rätta och blir alldeles stel.
    const forvanad = mjuk(s, tryck + 0.28, tryck + 0.4) * (1 - 0.55 * mjuk(s, a - 0.05, a + 0.25)) + 0.5 * mjuk(s, c + 0.2, c + 0.35);
    return { p, v: blanda(PI + 0.55, 0.22 + 2 * PI, mjuk(h, 0.05, 0.95)), luft: (h > 0 && h < 1) || (hopp > 0 && hopp < 1), sitter: mjuk(s, tryck, tryck + 0.2) * (1 - 0.35 * min(1, forvanad)), hapen: min(1, forvanad), ligger: 0.2 * skak, mal: s < tryck + 0.3 ? V3(0.4, 1, 6) : s < a - 0.4 ? V3(k.x + 0.1, 0.9, 6) : s < a + 0.05 || mote ? V3(1.1, 1.5, 0.2) : lampa };
  }
  /** Hur högt den lilla är när den glider ner längs glaset. */
  private glidet(s: number) {
    const [a, b] = T.glimt.glider, f = klam((s - a) / (b - a));
    // Tassarna fastnar och släpper lite i taget.
    return blanda(GLASET.topp, GLASET.botten, f + 0.03 * sin(f * PI * 5) * (1 - f));
  }
  /** Molnen, imman och strecken som tassarna drar i den. */
  private rutan(s: number): Rutan {
    const { glider: [a], mane, borta } = T.glimt, topp = GLASET.topp + GLASET.tassar - FONSTRET.y, ner = this.glidet(s) + GLASET.tassar - FONSTRET.y;
    return { moln: blanda(0.62, 0.95, mjuk(s, borta[0], borta[1])), glipa: [...SKYMT, 0.9 * mjuk(s, mane[0], mane[1]) * (1 - mjuk(s, borta[0], borta[1]))], imma: 0.96, torkat: s < a ? [] : SPAR.map((x, i) => [x, topp - i * 0.05, ner - i * 0.03] as const) };
  }
  /** I glimten: den lilla på pulpeten framför rutan, och den stora bakom med huvudet över kanten. */
  private vidRutan(i: 0 | 1, s: number): Pose {
    const { hopp, glider, ner, mane, mote, borta } = T.glimt, ser = mjuk(s, mane[0] + 0.12, mane[0] + 0.36), moter = mellan(s, mote[0], mote[1], 0.16), dit = V3(SKYMT[0], FONSTRET.y + SKYMT[1], FONSTRET.z), sorg = mjuk(s, borta[1] - 0.05, borta[1] + 0.2);
    // Den stora har trängt sig in mellan sitt säte och pulpeten och sträcker på halsen.
    if (i) return {
      p: V3(0.88 - 0.05 * ser, 0, -1.2), v: -PI / 2 + 0.08 - 0.12 * ser, hapen: 0.8 * ser * (1 - moter) * (1 - sorg),
      mal: moter > 0.3 ? V3(-0.4, 1.7, -1.9) : ser < 0.1 && s > hopp[0] ? V3(-0.45, 1.5 + (s > hopp[1] ? this.glidet(s) - 1.1 : 0.4), -2.1) : dit,
    };
    // Upp mot glaset, ner längs det och tillbaka på alla fyra.
    const upp = klam((s - hopp[0]) / (hopp[1] - hopp[0])), pa = mjuk(upp, 0.15, 1), ur = mjuk(s, glider[1], ner), sats = mellan(s, hopp[0] - 0.2, hopp[0] + 0.02, 0.1), [x, y, z] = PULPET, y1 = s < glider[0] ? GLASET.topp : this.glidet(s);
    return {
      p: V3(x, blanda(blanda(y, y1, 1 - (1 - upp) ** 2), y, ur) + 0.1 * 4 * ur * (1 - ur), blanda(blanda(z, GLASET.z, pa), z, ur)), v: PI - 0.7 * moter, stig: 0.95 * pa * (1 - ur), glas: pa * (1 - mjuk(ur, 0.2, 0.8)), luft: pa > 0 && ur < 1, ligger: 0.5 * sats + 0.25 * mellan(s, ner, ner + 0.12, 0.06), roll: 0.1 * mellan(s, glider[0] + 0.1, glider[1], 0.2) * sin(s * 9),
      hapen: ser * (1 - 0.6 * moter) * (1 - sorg), mal: s < glider[1] ? V3(x, FONSTRET.y + 0.4, -4) : moter > 0.3 ? V3(0.5, 1.35, -0.9) : dit,
    };
  }
  /** Där de sitter bakom fönstret, i raketens egna mått, med nosarna mot glaset. */
  private vidFonstret(i: 0 | 1, t: number): Pose {
    const { raket: r } = this, s = t - BILD.sken, nara = s < 0 ? 0.2 : mjuk(s, T.sken.nosar + i * 0.12, T.sken.nosar + 0.4 + i * 0.12), k = i ? 1 : -1, sk = i ? 0.84 : 0.94;
    // Den lilla är längst ner till vänster och den stora över den till höger, så att båda får plats.
    r.g.updateMatrixWorld(true);
    const p = r.kropp.localToWorld(V3(k * (i ? 0.22 : 0.235), FONSTER.y + (i ? 0.14 : -0.14) + sin(t * 2.3 + i * 2) * 0.012, radie(FONSTER.y) - (i ? 0.87 : 0.565) * sk - (i ? 0.05 : 0.01) - 0.1 * (1 - nara)));
    p.y -= (i ? 1.13 : 0.73) * sk;
    return { p, v: r.g.rotation.y - k * 0.1, roll: -k * 0.1 * nara, mal: r.kropp.localToWorld(V3(sin(t * 1.3 + i) * 0.7, FONSTER.y + 0.4 + sin(t * 0.9 + i * 2) * 0.8, 6)), skala: sk, medfoljer: true, hapen: s > T.sken.tyst + 0.1 ? 0.5 : 0 };
  }
  /** Benets väg genom kabinen, och hur det snurrar. */
  private benet(s: number): V {
    const { benet: [a, b] } = T.rymd, slut = BILD.mane - BILD.rymd;
    return (BENVAG ??= kurva([-0.62, 1.55, 1.25], [-0.2, 1.74, 1.3], [0.24, 2.2, 1.25], [0.45, 1.98, 1.5], [0.1, 1.95, 1.75], [-0.05, 2.28, 1.9], [0.12, 2.6, 2.1])).getPoint(klam(s < a ? (s / a) * 0.17 : s < b ? 0.17 + ((s - a) / (b - a)) * 0.33 : 0.5 + ((s - b) / (slut - b)) * 0.5));
  }
  private viktlos(i: 0 | 1, s: number): Pose {
    const { benet: [, nafs], krock } = T.rymd, stot = s > krock ? 1 - exp(-(s - krock) * 2.6) : 0, gupp = sin(s * 1.5 + i * 2.4) * 0.05, vag = (n: [number, P3][]) => V3(...akning(n.map(([a, p]): Nyckel => [a, p, p]), s)[0]).add(V3(0, gupp - this.hundar[i].mitt, 0));
    // Mitten av hunden svävar längs en väg. Allt annat vrider sig runt den.
    if (!i) return {
      p: vag([[0, [-1.5, 0.95, 0.6]], [1.1, [-1.02, 1.42, 1.0]], [1.9, [-0.98, 1.62, 1.05]], [krock, [-0.4, 1.5, 0.95]], [4, [-1.25, 1.72, 0.7]]]),
      v: blanda(PI / 2 - 0.35, PI / 2 - 0.1, mjuk(s, 0.4, 1.4)) - 0.5 * stot, stig: blanda(-0.1, 0.35, mjuk(s, 0.2, 1.1)) - 0.35 * mjuk(s, 1.9, 2.8) + 1.1 * stot, roll: -0.3 + 0.5 * mjuk(s, 0.6, 2.4) + 0.25 * sin(s * 1.1 + 5), svav: 1, mal: s < krock ? this.benet(s) : V3(0, 1.9, -5), hapen: 0.3 * mellan(s, krock, krock + 0.5, 0.1),
    };
    // Den stora välter långsamt upp och ner medan den simmar.
    return {
      p: vag([[0, [1.35, 1.15, 0.2]], [1.2, [1.32, 1.72, 0.55]], [2.2, [1.1, 1.76, 0.85]], [krock, [0.8, 1.62, 0.9]], [4, [1.16, 1.74, 0.5]]]),
      v: -PI / 2 + 0.3 + 0.3 * stot, stig: 0.1 + 0.16 * sin(s * 1.3 + 3), roll: 0.2 + 2.5 * mjuk(s, 0.1, 2.0) + 0.9 * stot, svav: 1, bar: mellan(s, nafs - 0.3, nafs + 0.02, 0.12) > 0.4, mal: s < krock ? this.benet(s) : V3(0, 1.9, -5),
    };
  }

  private hundarna(t: number, dt: number, klipp: boolean) {
    this.hundar.forEach((d, i) => {
      const { f, ror } = d, q = this.posen(i as 0 | 1, t), steg = max(dt, 1e-3), langd = klipp || q.medfoljer ? 0 : hypot(q.p.x - d.p.x, q.p.z - d.p.z), vy = klipp || q.svav || q.medfoljer ? 0 : (q.p.y - d.p.y) / steg, vrid = klipp ? 0 : atan2(sin(q.v - d.v), cos(q.v - d.v));
      const v = klipp || q.svav || q.luft ? q.v : d.v + vrid * min(1, dt * 13);
      d.p.copy(q.p);
      d.v = v;
      f.g.visible = !q.dold;
      f.g.scale.setScalar(q.skala ?? 1);
      f.g.rotation.set(-(q.stig ?? 0), v, q.roll ?? 0, 'YXZ');
      f.g.position.copy(q.p);
      if (q.svav) f.g.position.add(V3(0, d.mitt, 0)).sub(V3(0, d.mitt, 0).applyQuaternion(f.g.quaternion));
      let titta: Hallning['titta'] = null;
      if (q.mal) {
        f.g.updateMatrixWorld(true);
        const m = f.g.worldToLocal(q.mal.clone()).sub(V3(0, d.mitt * 1.35, 0));
        titta = { sida: atan2(m.x, m.z), upp: atan2(m.y, hypot(m.x, m.z)) };
      }
      const fart = q.fart ? klam(langd / steg / 5.4 + 0.2) : 0;
      if (fart > 0.4) f.g.position.y += abs(sin(t * 11 + i)) * 0.06;
      const { studs, strack } = ror.steg({ ...q, fart, vy: q.svav ? sin(t * 0.8 + i * 2) * 1.6 : vy, luft: q.luft, svang: q.svav ? 0 : (vrid / steg) * 0.4, titta }, klipp ? 0.2 : dt);
      if (!q.svav && !q.sitter) f.g.position.y += studs * 0.4;
      d.strack += (strack - d.strack) * (klipp ? 1 : min(1, dt * 26));
      f.g.scale.y *= q.ligger || q.svav ? 1 : d.strack;
      if (q.sitter) sitter({ f }, q.sitter);
      if (q.svav) this.svavar(d, i, t);
      if (q.dyk) dyker(f, q.dyk);
      if (q.glas) for (const { m, fram, sida } of f.ben) m.rotation.x = blanda(m.rotation.x, fram > 0 ? -2.15 : -0.55 + 0.25 * sin(t * 17 + sida), q.glas), m.rotation.z = blanda(m.rotation.z, fram > 0 ? sida * 0.32 : 0, q.glas);
      if (q.spark) for (const { m, fram, sida } of f.ben) if (fram < 0) m.rotation.x = blanda(m.rotation.x, 0.75 + sin(t * 25 + sida * 1.5) * 0.7, q.spark);
      if (q.spark) f.svans.rotation.y = sin(t * 22) * 0.9, f.svans.rotation.x = 0.35 * q.spark;
      if (q.hapen) this.hapen(d, q.hapen);
      const m = d.mossa.userData as Record<'huvud' | 'kropp', THREE.Group>;
      // Snön på dem sjunker undan när de skakar sig.
      const bort = mjuk(t, T.topp.skakar[0] + 0.02 + i * 0.08, T.topp.skakar[0] + 0.2 + i * 0.08);
      m.huvud.visible = m.kropp.visible = t >= T.topp.tackt[i] && bort < 1;
      for (const g of [m.huvud, m.kropp]) g.scale.setScalar(1 - 0.32 * bort);
      if (d.luft && !q.luft && !klipp) this.landade(i, t);
      d.luft = !!q.luft;
    });
  }
  /** Utan tyngd simmar benen i luften, öronen står åt alla håll och svansen snurrar. */
  private svavar({ f }: Hunden, i: number, t: number) {
    for (const { m, fram, sida } of f.ben) {
      const takt = i ? 4.2 : 7.4;
      m.rotation.x = sin(t * takt + (sida * fram > 0 ? 0 : PI) + i) * (i ? 0.62 : 0.8) - fram * 0.5;
      m.rotation.z = sida * (0.24 + 0.14 * sin(t * 2.1 + fram * 2 + i));
    }
    for (const { m, sida } of f.oron) {
      m.rotation.z = sida * (i ? 1.15 : 1.5) + sin(t * 1.9 + sida * 1.4 + i) * 0.42;
      m.rotation.x = sin(t * 1.5 + sida * 2.2 + i * 1.7) * 0.6 - 0.2;
      m.rotation.y = sin(t * 1.2 + sida + i) * 0.4;
    }
    f.svans.rotation.set(0.3 + sin(t * 1.8 + i) * 0.4, sin(t * 2.6 + i * 2) * 0.75, 0);
  }
  /** Öronen rakt ut, huvudet upp och stora ögon. */
  private hapen({ f }: Hunden, s: number) {
    for (const { m, sida } of f.oron) m.rotation.z = blanda(m.rotation.z, sida * 1.45, s), m.rotation.x = blanda(m.rotation.x, -0.1, s);
    f.ogon.scale.y = max(f.ogon.scale.y, 1 + 0.2 * s);
    f.huvud.rotation.x -= 0.16 * s;
    f.gap.visible = s > 0.5;
    if (f.gap.visible) f.gap.scale.set(0.7, 0.62, 0.8);
  }
  private landade(i: number, t: number) {
    if (t < BILD.kabin) this.stoft.krans(this.hundar[i].p.x, this.hundar[i].p.y, this.hundar[i].p.z, 5, 0.3, 1.2, i ? 0.24 : 0.17, 0.7, '#eef5ff');
  }

  // ---------- Allt smått ----------
  private smatt(t: number, dt: number) {
    const [liten] = this.hundar, { ras, vag, skakar } = T.topp, n = Math.floor(t * 1000), puff = (nr: number, p: V, v: P3, s: number, liv: number) => this.stoft.puff(p, v, s, liv, nr % 3 ? '#f4f8ff' : '#dfeaff');
    // Raset yr där snön släpper. När den når marken rullar en våg av snö ut över toppen och över hundarna.
    if (t > ras[0] && t < ras[1] && (this.rok -= dt) <= 0) {
      this.rok = 0.024;
      const v = slump(n, 1) * 2 * PI, y = 5 - klam((t - ras[0]) / (ras[1] - ras[0])) * 4.5;
      puff(n, framfor(0, y).add(V3(sin(v) * 1.1, 0, cos(v) * 1.1)), [sin(v) * 3.4, -0.6 + slump(n, 3), cos(v) * 3.4], 0.34 + slump(n, 6) * 0.3, 0.42 + slump(n, 7) * 0.2);
    }
    if (t > vag[0] && t < vag[1] && tick(t, dt)) for (let k = 0; k < 4; k++) {
      const m = n + k * 13, x = blanda(PLATS.x - 0.8, -3.6, klam((t - vag[0]) / (vag[1] - vag[0]))) + (slump(m, 1) - 0.5) * 1.2, z = blanda(-1.6, 2.7, (k + slump(m, 2)) / 4), y = 0.1 + slump(m, 3) * 1.15;
      puff(m, V3(x, y + hojd(x, z), z), [-5 - slump(m, 4) * 2, 0.5 + slump(m, 5) * 1.6, 0.4], 0.5 + slump(m, 6) * 0.36, 0.36 + slump(m, 7) ** 2 * 0.42);
    }
    // Snön yr av dem när de skakar sig.
    this.hundar.forEach((d, i) => {
      if (t > skakar[0] + 0.08 + i * 0.08 && t < skakar[1] - 0.05 && tick(t, dt)) {
        const m = n + i * 7, v = slump(m, 1) * 2 * PI, r = i ? 0.42 : 0.3;
        puff(m, V3(d.p.x + sin(v) * r, d.p.y + (i ? 1.2 : 0.78) + slump(m, 2) * 0.2, d.p.z + cos(v) * r), [sin(v) * 3, 1.2 + slump(m, 2) * 1.8, cos(v) * 3], (i ? 0.15 : 0.11) * (0.7 + slump(m, 3)), 0.32);
      }
    });
    // Halsduken sitter om båda två, som när kapitel 6 slutade. När de skakar sig far den av den stora. Den fria änden släpar efter den lilla in i raketen, och sista biten sugs in när luckan har stängts.
    const { duk, kragar } = this, s = t - BILD.lucka, los = s < 0 ? klam((t - skakar[0] - 0.1) / 0.36) : 1;
    duk.g.visible = t < BILD.start || (t >= BILD.glimt && t < BILD.sken) || (t >= BILD.rymd && t < BILD.mane);
    if (t < BILD.kabin) for (const { f } of this.hundar) f.g.updateMatrixWorld(true);
    kragar.forEach((k, i) => k.rita(t, dt, i ? los : 0, t < BILD.kabin && this.hundar[i].f.g.visible));
    if (s < 0) {
      const ander: [V, V | null] = [kragar[0].fast(kragar[1].mitten), los < 0.2 ? kragar[1].fast(kragar[0].mitten) : null];
      if (!this.gjort.has('duk0') && ander[1]) this.gjort.add('duk0'), duk.hang(ander[0], ander[1], hojd);
      if (!ander[1] && !this.gjort.has('los')) this.gjort.add('los'), duk.kasta(1, V3(-0.7, 0.5, 1.1));
      duk.steg(ander, dt, t, hojd);
    } else if (t < BILD.kabin) {
      // Den sitter på sidan mot kameran och släpar längs kroppen, inte genom den. I hoppet kommer den ovanför ryggen, så att den går ut genom luckan.
      const { hoppar: [hopp], inne: [inne] } = T.lucka, fram = V3(sin(liten.v), 0, cos(liten.v)), ut = V3(-fram.z, 0, fram.x).lerp(V3(0, 1, 0), mjuk(s, hopp - 0.05, hopp + 0.15)).normalize(), v = V3(), mitten = liten.p.clone().setY(liten.p.y + 0.3), golvet = hojd(PLATS.x, PLATS.z);
      const inat = s < inne + 0.1 ? kragar[0].fast(kragar[0].mitten.addScaledVector(ut, 1).addScaledVector(fram, -0.8)) : framfor(-0.25, blanda(1.3, 5.4, mjuk(s, T.lucka.sugs[0], T.lucka.sugs[1])));
      const forbi = (q: V) => {
        if (s < inne) {
          const l = v.subVectors(q, mitten).dot(fram) + 0.12, sida = v.dot(ut), bred = 0.42 * Math.sqrt(max(0, 1 - (l / 0.75) ** 2));
          if (v.y < 0.8 && sida < bred) q.addScaledVector(ut, bred - sida);
        }
        if (s < hopp) return;
        // Genom skalet går den bara där luckan är. `fr` är hur långt framför raketens mitt den är, och `sd` hur långt åt sidan.
        const [dx, dz] = [q.x - PLATS.x, q.z - PLATS.z], fr = dx * DIT[0] + dz * DIT[2], sd = dx * DIT[2] - dz * DIT[0], r = hypot(fr, sd), R = 1.12, mitt = klam(sd, -0.24, 0.24);
        if (r > R) return;
        if (fr > 0 && abs(sd - mitt) > R - r) q.x += (dx / r) * (R - r), q.z += (dz / r) * (R - r);
        else q.x += (mitt - sd) * DIT[2], q.z -= (mitt - sd) * DIT[0], fr > 0.5 && (q.y = klam(q.y, golvet + 0.98, golvet + 1.8));
      };
      if (!this.gjort.has('duk')) this.gjort.add('duk'), duk.lagg(inat, V3(-0.97, 0.1, -0.2));
      else duk.steg([inat, null], dt, t, (x, z) => { const [dx, dz] = [x - PLATS.x, z - PLATS.z], ut = dx * DIT[0] + dz * DIT[2]; return hojd(x, z) + (hypot(dx, dz) < 1.6 ? klam((1.6 - ut) / 0.62) * 0.95 : 0); }, forbi, mjuk(s, hopp - 0.1, hopp + 0.1));
      // När hela är inne syns den inte mer.
      const ande = duk.p[duk.p.length - 1];
      if (s > T.lucka.stangs[1] && hypot(ande.x - PLATS.x, ande.z - PLATS.z) < 0.95 && ande.y > golvet + 0.95) duk.g.visible = false;
    } else if (t < BILD.sken) {
      // Medan de letar efter knappen hänger den över ryggen på den blå stolen.
      duk.forma((k) => STOLSVAG[Math.round(k * (STOLSVAG.length - 1))], V3(cos(SATEN[0].vrid), 0, -sin(SATEN[0].vrid)));
    } else if (duk.g.visible) duk.forma((k) => [-0.2 + (k - 0.5) * 1.9 + 0.12 * sin(k * 7 + t), 0.72 + 0.16 * sin(k * 6.5 - t * 1.6) + 0.1 * sin(k * 11 + t * 1.1) + (t - BILD.rymd) * 0.05, 1.05 + 0.24 * cos(k * 5 - t * 1.2)]);
    this.ben.visible = t >= BILD.rymd && t < BILD.mane;
    if (this.ben.visible) {
      const q = t - BILD.rymd, [slag] = T.rymd.benet;
      this.ben.position.copy(this.benet(q));
      this.ben.rotation.set(q * 1.1 + max(0, q - slag) * 2.4, q * 0.7, q * 1.6);
    }
    // Nosarna gör imma på rutan.
    this.raket.imma.value.forEach((q, i) => q.set(i ? 0.2 : -0.2, FONSTER.y + (i ? 0 : -0.19), 0.17 + 0.03 * sin(t * 3 + i * 2), t >= BILD.sken ? mjuk(t - BILD.sken, T.sken.nosar + 0.35 + i * 0.12, T.sken.nosar + 0.65 + i * 0.12) * (0.42 + 0.24 * sin(t * 3 + i * 2)) : 0));
  }

  // ---------- Ljuset och kameran ----------
  private ljuset(t: number) {
    const { sol, luft, himmel: h } = this, fog = this.scen.fog as THREE.Fog;
    const satt = (solfarg: string, kraft: number, dit: P3, upp: string, ner: string, styrka: number, mitt: P3) => { sol.color.set(solfarg); sol.intensity = kraft; sol.position.set(mitt[0] + dit[0], mitt[1] + dit[1], mitt[2] + dit[2]); sol.target.position.set(...mitt); luft.color.set(upp); luft.groundColor.set(ner); luft.intensity = styrka; };
    // Ju högre de kommer, desto mörkare blir himlen.
    const ute = mjuk(t, BILD.sken + 1.6, BILD.rymd - 0.2);
    if (this.kabin.g.visible) {
      const slackt = t < BILD.start ? T.kabin.lampor.reduce((s, l) => s + mjuk(t - BILD.kabin, l, l + 0.08), 0) / 3 : 0.8;
      satt('#fff0d2', 1.95 - 0.25 * slackt, [2.4, 8, 6.4], '#fff4e2', '#d29a68', 1.85 - 0.4 * slackt, [0, 0.8, 0]);
    } else if (t < BILD.sken) satt('#fff1da', 2.1, [-7, 13, 9], '#c3d4ff', '#5a6fc4', 1.35, [2.2, 0, 0]);
    else if (t < BILD.rymd) {
      satt('#eafff4', 2.1, [-7, 7, 10], '#b9ffe0', '#5a4fb0', 1.15, [0, 2, 0]);
      sol.color.lerp(C.set('#fff4d8'), ute);
      luft.color.lerp(C.set('#c6cbff'), ute);
    } else satt('#fff4d8', 2.4, [-9, 8, 9], '#c6cbff', '#5d5a88', 1.1, [0, 0, 0]);
    h.topp.value.set('#0a1642').lerp(C.set('#0d0c20'), ute);
    h.dis.value.set('#33509e').lerp(C.set('#211f45'), max(ute, 0.5 * mjuk(t, BILD.sken - 0.01, BILD.sken)));
    h.luft.value = 1 - mjuk(t, BILD.sken - 0.01, BILD.sken + 0.8);
    h.sken.value = t < BILD.sken ? 0.85 + 0.25 * mjuk(t - BILD.start, 0, T.start.lyft) : 1.1 * (1 - ute);
    h.sol.value = t >= BILD.mane ? 0.3 : 0;
    if (this.topp.g.visible) h.mane.value.set(0.3, 0.2, -1, 0);
    if (this.topp.g.visible) this.topp.ljuset({ scen: this.scen, sol, luft }, 0.7 + 0.35 * mjuk(t - BILD.start, 0, T.start.lyft), h.mane.value);
    fog.color.copy(h.dis.value);
    fog.near = this.kabin.g.visible ? 300 : 45;
    fog.far = this.kabin.g.visible ? 400 : 210;
  }
  /** Månen syns inte alls förrän i glimten, och sedan inte förrän motorn har tystnat. I kabinen följer den rutan, så att den syns på rätt ställe var kameran än är. */
  private manen(t: number) {
    const { mane } = this.himmel, k = this.kam.position, s = t - BILD.rymd, { mane: [a, b] } = T.rymd;
    /** x, y och r är platsen och storleken på rutan. Himlen är förstorad en och en halv gång genom glaset. */
    const iRutan = (x: number, y: number, r: number) => mane.value.set((x - k.x) * 1.5, (FONSTRET.y + y - k.y) * 1.5, FONSTRET.z - k.z, Math.atan((r * 1.5) / (k.z - FONSTRET.z)));
    if (t >= BILD.glimt && t < BILD.sken) iRutan(...SKYMT, 0.085);
    else if (t < BILD.rymd) mane.value.set(-0.62, 0.34, -1, 0);
    else if (t < BILD.mane) {
      // Den glider in från sidan när raketen vrider sig, och växer sedan tills den fyller hela fönstret.
      const in_ = mjuk(s, a, b), vaxer = klam((s - a) / (BILD.mane - BILD.rymd - a)) ** 1.7;
      iRutan(blanda(-1.5, 0, in_), blanda(-0.62, 0, in_), blanda(0.5, 2.2, vaxer));
    } else mane.value.set(0, blanda(-0.05, 0, mjuk(t - BILD.mane, 0, 1.4)), -1, blanda(0.3, 1.4, klam((t - BILD.mane) / (BILD.ned - BILD.mane)) ** 1.5));
  }
  private kameran(t: number, form: number) {
    const k = this.kam, bort = max(1, 1.5 / form), nu = Object.values(BILD)[this.bild];
    /** Nycklarnas tider räknas från när bilden börjar. */
    const aka = (n: Nyckel[], vid = 36, rull = 0) => {
      const [p, m] = akning(n, t - nu);
      k.fov = vid;
      // På en smal skärm backar kameran från det den tittar på.
      k.position.set(m[0] + (p[0] - m[0]) * bort, m[1] + (p[1] - m[1]) * bort, m[2] + (p[2] - m[2]) * bort);
      k.up.set(sin(rull), cos(rull), 0);
      k.lookAt(...m);
    };
    if (t < BILD.lucka) aka([[0, [-0.6, 1.35, 7.4], [0.5, 2.05, -1]], [1.1, [-1, 1.5, 8], [1.3, 2.1, -1]], [2.2, [-1.7, 1.75, 9.3], [2.1, 2, -0.7]], [3.1, [-2.1, 1.7, 9], [1.7, 1.85, -0.6]], [4.3, [-2, 1.6, 7.8], [1.3, 1.65, -0.4]]]);
    else if (t < BILD.kabin) aka([[0, [2.6, 1.6, 6.6], [3.7, 1.75, -0.6]], [1, [1.9, 1.55, 7.2], [3.1, 1.4, -0.2]], [2, [1.7, 1.5, 6.4], [3.3, 1.35, -0.3]], [2.5, [2.1, 1.5, 5.2], [3.8, 1.35, -0.5]], [3.6, [2.3, 1.5, 4.9], [4.0, 1.5, -0.6]]]);
    else if (t < BILD.start) aka([[0, [0.35, 1.75, 5.9], [-0.05, 1.42, 0]], [0.9, [0.2, 1.7, 5.6], [-0.1, 1.42, 0]], [1.6, [0.1, 1.65, 5.35], [0, 1.6, 0]], [3.1, [0.05, 1.6, 5.1], [0.05, 1.7, 0]]]);
    else if (t < BILD.glimt) aka([[0, [1.3, 0.75, 6.2], [4.2, 2.1, -0.8]], [0.9, [1.2, 0.7, 6.4], [4.2, 2.2, -0.8]], [1.3, [1.1, 0.7, 6.6], [4.2, 3.6, -0.8]], [2, [0.9, 0.8, 7], [4.4, 10, -1]]]);
    else if (t < BILD.sken) aka([[0, [0.62, 1.98, 0.98], [0.06, 1.55, -2.2]], [1.5, [0.52, 2, 0.8], [0, 1.6, -2.2]], [2.7, [0.44, 2, 0.6], [-0.03, 1.62, -2.2]], [3.9, [0.4, 2, 0.5], [-0.05, 1.66, -2.2]]], 45);
    else if (t < BILD.rymd) aka([[0, [-3.4, -0.4, 9.4], [0, 0.6, 0]], [0.8, [-2.6, 1.2, 8.2], [0, 2.1, 0]], [1.7, [-0.7, 2.7, 4.5], [0, 2.62, 0]], [3, [0.12, 2.7, 3.2], [0, 2.67, 0]]]);
    else if (t < BILD.mane) aka([[0, [0.4, 1.5, 5.7], [0, 1.6, 0]], [1.8, [0, 1.65, 5.4], [0.02, 1.72, 0]], [3.8, [-0.35, 1.9, 5.1], [0, 1.86, 0]]], 36, 0.1 * sin((t - BILD.rymd) * 0.8));
    else aka([[0, [2.6, 1.5, 9.4], [0, 0.1, -2]], [1.2, [1.2, 0.8, 9.6], [0, 0, -3]], [2.3, [0, 0.1, 8.6], [0, 0, -6]]], blanda(36, 42, mjuk(t - BILD.mane, 1.4, 2.3)));
    const s = t - nu, skak = t < BILD.lucka ? 0.02 * mellan(t, T.topp.ras[0] + 0.3, T.topp.ras[1] + 0.3, 0.3) : t >= BILD.start && t < BILD.glimt ? 0.012 + 0.05 * mjuk(s, T.start.tand, T.start.lyft) * (1 - klam(this.upp(t) / 40)) : t >= BILD.glimt && t < BILD.sken ? 0.007 : t >= BILD.sken && t < BILD.rymd ? 0.012 * (1 - mjuk(s, T.sken.tyst - 0.1, T.sken.tyst + 0.1)) : 0;
    k.position.x += sin(t * 61) * skak;
    k.position.y += sin(t * 73 + 1) * skak;
    k.aspect = form;
    k.updateProjectionMatrix();
    // Himlen är alltid lika långt bort.
    this.stoftet.rita(tackt(t, BILD.ned, ...STOFTET.tid), STOFTET.upp, STOFTET.ner, form, STOFTET.fart * (t - BILD.ned + 10));
    this.himmel.g.position.copy(k.position);
    this.topp.fjarran.position.copy(k.position);
  }

  // ---------- Ljuden ----------
  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    // Det som hoppades över ska inte låta i efterhand.
    if (this.t - vid < 0.4) f();
  }
  private ljuden(t: number) {
    const sno = (styrka: number) => (spela('is-knak', { styrka: styrka * 0.5, dovt: 2600, fart: 0.9 }), spela('tass-sno', { styrka: styrka * 1.2, fart: 0.55 }), brus(0.25, 900, styrka * 0.5)), klocka = (h: number, s = 0.1) => (tonen(h, h, 1.1, { typ: 'sine', styrka: s, ren: true }), tonen(h * 2.76, h * 2.75, 0.5, { typ: 'sine', styrka: s * 0.2, ren: true }));
    const ackord = (toner: number[], styrka: number, takt: number, langd = 1.5) => toner.forEach((h, i) => tonen(h, h, langd, { typ: 'sine', styrka, om: i * takt, ren: true }));
    const { topp: q, lucka: l, kabin: c, start: a, glimt: g, sken: n, rymd: r, mane: m } = T;
    const rad = (bild: number, ...ljuden: [string, number, () => void][]) => { for (const [namn, vid, f] of ljuden) this.en(namn, bild + vid, f); };
    rad(BILD.topp,
      ['yl', 0.05, () => (ljud.yl(620), ljud.yl(410, 0.12))],
      ['klump1', q.klumpar[0] + 0.72, () => sno(0.34)],
      ['klump2', q.klumpar[1] + 0.7, () => sno(0.5)],
      // Snön rasar, och efter åtta tiondelar slår den i marken.
      ['ras', q.ras[0], () => (spela('snoras', { styrka: 0.85, nr: 0 }), ljud.mullra(1.2, 0.6), brus(1.3, 1500, 0.34), brus(1.1, 500, 0.34, 0.2))],
      ['vag', q.vag[0], () => (ljud.duns(0.5), spela('snoras', { styrka: 0.5, nr: 1, fran: 0.9, fart: 0.85 }), brus(0.9, 1900, 0.3))],
      ['lampa', q.lampa, () => (ljud.klick(), ackord([784, 1046.5, 1318.5], 0.09, 0.09, 0.6))],
      ['skak', q.skakar[0], () => (spela('skaka', { styrka: 0.44, fart: 1.2, langd: 0.7, pan: -0.25 }), spela('skaka', { styrka: 0.5, fart: 0.88, langd: 0.9, om: 0.06, pan: 0.25 }))]);
    rad(BILD.lucka,
      ['gnissel', l.oppnas[0], () => (spela('anga', { styrka: 0.26, fart: 0.9 }), spela('gnissel', { styrka: 0.55, fart: 0.9 })) || tonen(420, 980, 0.6, { typ: 'sawtooth', styrka: 0.05 })],
      ['lucka', l.oppnas[1], () => ljud.duns(0.55)],
      ['glad', 0.42, () => (ljud.skall(true, 0, 0.8), this.hundar[0].ror.skall())],
      ['in1', l.inne[0], () => ljud.duns(0.24, 'tra-duns')],
      ['fast', l.fast, () => (ljud.duns(0.5, 'tra-duns'), spela('studs', { styrka: 0.4, fart: 0.7 }))],
      ['gnall', l.fast + 0.2, () => (tonen(520, 660, 0.16, { typ: 'triangle', styrka: 0.12 }), tonen(640, 470, 0.22, { typ: 'triangle', styrka: 0.12, om: 0.17 }))],
      ['plopp', l.inne[1], () => (spela('plopp', { styrka: 0.8, fart: 0.8 }), tonen(180, 620, 0.12, { styrka: 0.22 }))],
      ['duns', l.inne[1] + 0.12, () => ljud.duns(0.36, 'tra-duns')],
      ['stang', l.stangs[1], () => (ljud.duns(0.5), ljud.klick(), spela('anga', { styrka: 0.2, fart: 1.15, om: 0.06 }))],
      ['duk', l.stangs[1] + 0.05, () => (spela('svep', { styrka: 0.3, fart: 1.9 }), tonen(500, 1500, 0.13, { typ: 'sine', styrka: 0.09 }))]);
    rad(BILD.kabin,
      ['satt', 0.48, () => ljud.duns(0.32, 'tra-duns')],
      ['klick', c.tryck, () => (ljud.klick(), ljud.duns(0.5), ackord([523, 659, 784], 0.14, 0.05, 0.5))],
      ['va', c.tryck + 0.34, () => (spela('snus', { styrka: 0.2, fart: 1.35, langd: 0.22 }), tonen(470, 760, 0.17, { typ: 'triangle', styrka: 0.13 }))],
      // Nedräkningen: varje lampa som slocknar är lägre än den förra.
      ...c.lampor.map((vid, i): [string, number, () => void] => [`lampa${i}`, vid, () => ljud.lampa([1.5, 1.2, 0.95][i])]),
      ['skaka', c.lampor[2] + 0.05, () => ljud.mullra(1, 0.8)]);
    rad(BILD.start,
      ['tand', a.tand, () => (spela('raket-start', { styrka: 0.95 }) || (spela('motor-start', { styrka: 0.4, fart: 0.7 }), brus(0.9, 1100, 0.5)), spela('anga', { styrka: 0.34, fart: 0.8 }), spela('anga', { styrka: 0.26, fart: 0.7, om: 0.6 }), ljud.mullra(1.2, 0.8))],
      ['lyft', a.lyft, () => (ljud.mullra(1.6, 0.9), brus(1.6, 1700, 0.34), tonen(70, 190, 1.2, { typ: 'sawtooth', styrka: 0.07 }))]);
    rad(BILD.glimt,
      ['hopp', g.hopp[0], () => (spela('svep', { styrka: 0.2, fart: 1.3 }), tonen(330, 620, 0.16, { typ: 'triangle', styrka: 0.08 }))],
      ['glas', g.hopp[1], () => (spela('klafs', { styrka: 0.26, fart: 1.4 }), spela('klafs', { styrka: 0.22, fart: 1.6, om: 0.05 }))],
      // Tassarna gnisslar mot glaset hela vägen ner.
      ['gnid', g.glider[0], () => (spela('gnissel', { styrka: 0.16, fart: 1.7, langd: 0.7 }), tonen(1480, 820, g.glider[1] - g.glider[0], { typ: 'sine', styrka: 0.05 }))],
      ['mane', g.mane[0] + 0.12, () => (spela('glitter', { styrka: 0.16, fart: 0.8 }), [659.3, 784, 1046.5].forEach((h, i) => tonen(h, h, 1.6 - i * 0.2, { typ: 'sine', styrka: 0.1, om: i * 0.16, ren: true })))],
      ['ser1', g.mote[0] + 0.08, () => tonen(620, 880, 0.14, { typ: 'triangle', styrka: 0.11 })],
      ['ser2', g.mote[0] + 0.34, () => tonen(390, 520, 0.18, { typ: 'triangle', styrka: 0.11 })],
      ['moln', g.borta[0], () => (spela('svep', { styrka: 0.2, fart: 0.5, dovt: 1500 }), tonen(523.3, 392, 0.7, { typ: 'sine', styrka: 0.05 }))]);
    rad(BILD.sken,
      ['sken', 0.2, () => (spela('svep', { styrka: 0.2, fart: 0.42, dovt: 1900 }), ackord([392, 523.3, 659.3, 784, 987.8, 1318.5], 0.055, 0.16))],
      ['nos1', n.nosar + 0.34, () => spela('klafs', { styrka: 0.18, fart: 1.5 })],
      ['nos2', n.nosar + 0.46, () => spela('klafs', { styrka: 0.22, fart: 1.1 })],
      ['sken2', n.nosar + 0.6, () => (spela('glitter', { styrka: 0.12, fart: 0.8 }), ackord([523.3, 659.3, 880, 1046.5], 0.05, 0.2))],
      ['host0', n.tyst - 0.24, () => ljud.host(1)],
      ['host1', n.tyst - 0.09, () => ljud.host(0.8)],
      ['tyst', n.tyst + 0.02, () => (spela('anga', { styrka: 0.16, fart: 0.6, dovt: 1400 }), tonen(210, 48, 0.7, { typ: 'triangle', styrka: 0.16 }))]);
    rad(BILD.rymd,
      ['svav', 0.3, () => (spela('svep', { styrka: 0.13, fart: 0.5, dovt: 1800 }), klocka(659.3, 0.06))],
      ['ben1', r.benet[0], () => (spela('glitter', { styrka: 0.14 }), klocka(1046.5, 0.13))],
      ['ben2', r.benet[1], () => (spela('klafs', { styrka: 0.3, fart: 1.1, dovt: 1800 }), klocka(784, 0.1))],
      ['krock', r.krock, () => (spela('studs', { styrka: 0.34, fart: 0.75, dovt: 1100 }), tonen(240, 130, 0.2, { styrka: 0.2 }))]);
    rad(BILD.mane,
      ['pys', m.vander[0], () => spela('anga', { styrka: 0.24, fart: 0.9, dovt: 3000 }) || brus(0.5, 2600, 0.16)],
      ['pys2', m.vander[1] - 0.25, () => spela('anga', { styrka: 0.2, fart: 1.1, dovt: 3000 }) || brus(0.4, 2600, 0.14)],
      ['broms', m.broms, () => (spela('raket-start', { styrka: 0.6, fran: 1.1, dovt: 1200 }) || brus(1, 700, 0.4), ljud.mullra(0.9, 0.5))]);
    // Motorns dån går hela vägen upp, och slutar när allt blir tyst.
    const dan = t < BILD.start + a.tand || t >= BILD.rymd ? 0 : t < BILD.sken ? (0.2 + 0.7 * mjuk(t - BILD.start, a.tand, a.lyft)) * (t < BILD.glimt ? 1 : 0.5) : 0.55 * (1 - mjuk(t - BILD.sken, n.tyst - 0.25, n.tyst));
    if (t >= BILD.mane + m.broms && t < BILD.ned) runt('raket', 0.24, 0.75);
    if (dan > 0.01) runt('raket', dan * 0.42, 0.85 + 0.25 * dan) || runt('fors', dan * 0.6, 0.62);
    // Kabinen surrar. När en lampa slocknar sjunker surret, och till sist tar det fart.
    if (t >= BILD.kabin && t < BILD.start) {
      const slackta = c.lampor.filter((vid) => t > BILD.kabin + vid).length;
      runt('surr', slackta > 2 ? 0.34 : 0.17, slackta > 2 ? 1.7 : [1, 0.9, 0.8][slackta]);
    }
  }
}
let BENVAG: THREE.CatmullRomCurve3 | undefined;
const C = new THREE.Color();
