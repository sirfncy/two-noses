import * as THREE from 'three';
import { INST } from '../installningar';
import type { Karaktar } from '../karaktarer';
import type { Klot } from '../karaktarer/typ';
import type { HundLage } from '../regler/varld';
import { boll, BRUS, cyl, farga, hud, ihop, kantad, kontur, konturform, malat, pa, ring, slapp } from './former';
import { Klatter } from './klatter';
import { klotfalt, mala, nat, ruta, yttersta, type Falt, type P3 } from './mjuk';
import { Langsvans, type Grepp } from './svans';
import { Vagring } from './vagring';

interface Lem { g: THREE.BufferGeometry; plats: P3; sida: number; fram: number }
interface Delar { kropp: THREE.BufferGeometry; huvud: THREE.BufferGeometry; svans: THREE.BufferGeometry; gap: THREE.BufferGeometry; ogon: THREE.BufferGeometry; ben: Lem[]; oron: Lem[] }
const byggda = new Map<string, Delar>();
/** Halsbandet följer kroppens yta runt halsen, så att det syns hela vägen fram till brickan. */
export function halsband(k: Karaktar, yta: Falt) {
  const { y, z, lutning } = k.figur.halsband, N = 44, M = 8, P = Math.PI, axel = new THREE.Vector3(0, Math.cos(lutning), Math.sin(lutning)), fram = new THREE.Vector3(0, -axel.z, axel.y);
  const hall = Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * P; return new THREE.Vector3(Math.sin(a), 0, 0).addScaledVector(fram, Math.cos(a)); });
  const ut = hall.map((d) => { let r = 0.1; while (r < 0.8 && yta(d.x * r, y + d.y * r, z + d.z * r) < 0) r += 0.004; return r; });
  const mjukt = ut.map((r, i) => Math.max(r, [-2, -1, 0, 1, 2].reduce((s, q) => s + ut[(i + q + N) % N], 0) / 5));
  const band = hud(hall.map((d, i) => Array.from({ length: M }, (_, j): P3 => {
    const w = (j / M) * 2 * P, q = mjukt[i] + 0.012 + Math.cos(w) * 0.04, b = Math.sin(w) * 0.068;
    return [d.x * q, y + d.y * q + axel.y * b, z + d.z * q + axel.z * b];
  })), true);
  // Brickan hänger i en liten ögla och ligger mot bringan.
  const topp = y + fram.y * mjukt[0], { p, n } = yttersta(yta, 0, topp - 0.17), vrid = Math.atan2(n.z, n.y), R = 0.105;
  const marke = pa(ring(0.066, 0.009, '#c98a1f'), 0, 0.017, 0, [P / 2, 0, 0], [1, 1, 0.5]);
  const g = konturform(ihop([farga(band, k.farg), pa(ring(0.036, 0.014, '#e8a91f'), 0, topp - 0.068, z + fram.z * (mjukt[0] + 0.02), [0, P / 2, 0]), pa(ihop([cyl(R, R, 0.034, '#ffd75e', 26), marke]), 0, p.y, p.z + 0.03, [vrid, 0, 0])])), rand = g.attributes.kontur;
  // Den inre ringen ligger sist och är målad på, utan egen kontur.
  for (let i = rand.count - marke.attributes.position.count; i < rand.count; i++) rand.setXYZ(i, 0, 0, 0);
  return g;
}
/** En yta i full skärpa kring sitt fäste, och en grövre till konturen och skuggan. I spelet är hunden så liten i bild att skillnaden inte syns där. */
function yta(falt: Falt, box: [P3, P3], farg: (x: number, y: number, z: number) => string, [x, y, z]: P3 = [0, 0, 0]) {
  const g = mala(nat(falt, box), farg).translate(-x, -y, -z), grov = nat(falt, box, 0.058).translate(-x, -y, -z);
  g.userData.grov = grov.setAttribute('kontur', grov.attributes.normal);
  return g;
}
/** Halsbandet, nosen och tungan rör sig aldrig för sig själva. De ligger i samma form som kroppen och huvudet, med tunnare linje, och kostar då inget extra att rita. */
function med(g: THREE.BufferGeometry, ...smatt: [THREE.BufferGeometry, number][]) {
  const delar = smatt.map(([q, kant]) => ({ q: kantad(q, kant), kant })), hel = ihop([g, ...delar.map((d) => d.q)]);
  hel.userData.grov = ihop([g.userData.grov, ...delar.filter((d) => d.kant).map((d) => { const u = d.q.clone(); u.deleteAttribute('color'); return u; })]);
  return hel;
}
/** Formen räknas ut en gång per karaktär och används sedan i alla scener. */
function delar(k: Karaktar): Delar {
  const klara = byggda.get(k.id);
  if (klara) return klara;
  const f = k.figur, speglad = (lista: Klot[]): Falt => { const q = klotfalt(lista); return (x, y, z) => q(Math.abs(x), y, z); };
  const svansklot: Klot[] = [[[0, 0, 0], [0, 0.3, -0.26], 0.12, 0.19, 0.1], [[0, 0.3, -0.26], [0, 0.62, -0.2], 0.19, 0.07, 0.1]];
  const [ex, , ez] = f.ogon.plats, q = f.ogon.skala, [nx, ny, nz] = f.nos, [ax, ay, az] = f.nacke;
  const nos = [pa(boll(0.1, k.pals.nos, 18), nx, ny, nz, [0, 0, 0], [1.15, 0.8, 0.8])];
  if (k.ansikte.nosprick) nos.push(pa(boll(0.035, '#e59a94', 12), nx - 0.065, ny - 0.025, nz + 0.062, [0, 0, 0], [1, 0.7, 0.6]));
  const ogon = [-1, 1].flatMap((s) => [
    pa(boll(0.088 * q, '#17151a', 18), s * ex, 0, ez, [0, 0, 0], [1, 1.15, 0.7]),
    pa(boll(0.056 * q, k.pals.oga, 14), s * (ex - 0.005), -0.005, ez + 0.04 * q, [0, 0, 0], [1, 1.15, 0.7]),
    pa(boll(0.045 * q, '#17151a', 14), s * (ex - 0.006), -0.004, ez + 0.063 * q, [0, 0, 0], [1, 1.15, 0.5]),
    // Stor pupill och två glansprickar ger en snäll blick.
    pa(boll(0.028 * q, '#ffffff', 12), s * (ex - 0.007) + 0.022, 0.034, ez + 0.082 * q),
    pa(boll(0.013 * q, '#ffffff', 8), s * (ex - 0.007) - 0.022, -0.032, ez + 0.09 * q),
  ]);
  /** Ett öra eller ben med sitt fäste i origo. */
  const lem = (lista: Klot[], sida: number, fram: number): Lem => {
    const klot = lista.map(([a, b, ...rest]): Klot => [[a[0] * sida, a[1], a[2]], [b[0] * sida, b[1], b[2]], ...rest]), plats = klot[0][0];
    return { g: yta(klotfalt(klot), ruta(klot, false), f.farg, plats), plats, sida, fram };
  };
  const d: Delar = {
    kropp: med(yta(speglad(f.kropp), ruta(f.kropp, true), f.farg), [halsband(k, speglad(f.kropp)), 0.024 / 0.05]),
    huvud: med(yta(speglad(f.huvud), ruta(f.huvud, true), f.farg, f.nacke), [ihop(nos).translate(-ax, -ay, -az), 0], ...(f.tunga ? [[pa(boll(0.1, '#f2788a'), ...f.tunga, [0.5, 0, 0], [0.75, 0.28, 1.15]).translate(-ax, -ay, -az), 0.4] as [THREE.BufferGeometry, number]] : [])),
    svans: yta(klotfalt(svansklot), ruta(svansklot, false), (_, y) => (y > 0.5 ? f.svans.tipp : f.svans.farg)),
    // Munnen när hunden skäller: ett mörkt gap med tunga.
    gap: ihop([boll(0.15, '#5a2027', 16), pa(boll(0.1, '#f2788a', 14), 0, -0.05, 0.06, [0.3, 0, 0], [1, 0.5, 1])]),
    ogon: ihop(ogon),
    ben: [-1, 1].flatMap((s) => [lem(f.framben, s, 1), lem(f.bakben, s, -1)]),
    oron: [-1, 1].map((s) => lem(f.ora, s, 1)),
  };
  byggda.set(k.id, d);
  return d;
}

/** Hunden, byggd av karaktärens egen datafil. Kropp, huvud, öron, ben och svans är egna delar som rör sig. Med `langtbort` ritas konturen och skuggan med färre trianglar. */
export function figur(k: Karaktar, langtbort = false) {
  const d = delar(k), f = k.figur, g = new THREE.Group(), inre = new THREE.Group(), kropp = new THREE.Group(), huvud = new THREE.Group();
  /** Det lilla på huvudet och halsen ligger ändå i skuggan av resten. Utan egen skugga går bilden fortare att rita. */
  const del = (geo: THREE.BufferGeometry, tjock: number, skugga = true) => {
    const m = new THREE.Mesh(geo, malat), grov: THREE.BufferGeometry | undefined = langtbort ? geo.userData.grov : undefined;
    m.castShadow = skugga && !grov;
    m.userData.litet = !skugga; // hundluckan i öppningen puffas upp av allt annat
    if (tjock) {
      const rand = new THREE.Mesh(grov ?? konturform(geo), kontur(tjock));
      rand.castShadow = !!grov;
      m.add(rand);
    }
    return m;
  };
  const lemmar = (lista: Lem[], till: THREE.Group, av: P3, skugga = true) => lista.map(({ g: geo, plats, sida, fram }) => {
    const m = del(geo, 0.045);
    if (!skugga) m.traverse((o) => (o.castShadow = false));
    m.position.set(plats[0] - av[0], plats[1] - av[1], plats[2] - av[2]);
    till.add(m);
    return { m, sida, fram };
  });
  inre.scale.setScalar(f.skala);
  inre.position.z = -0.2 * f.skala;
  g.add(inre);
  // Kroppen gungar kring höften, medan tassarna står kvar på marken.
  const hoft = f.framben[0][0][1], mitt = del(d.kropp, 0.05), svans = del(d.svans, 0.05 / f.svans.skala);
  kropp.position.y = hoft;
  d.kropp.computeBoundingBox();
  kropp.userData.mage = d.kropp.boundingBox!.min.y; // så långt ner går det att lägga sig
  mitt.position.y = -hoft;
  huvud.position.set(f.nacke[0], f.nacke[1] - hoft, f.nacke[2]);
  svans.position.set(f.svans.plats[0], f.svans.plats[1] - hoft, f.svans.plats[2]);
  svans.scale.setScalar(f.svans.skala);
  const ogon = del(d.ogon, 0, false);
  ogon.position.set(-f.nacke[0], f.ogon.plats[1] - f.nacke[1], -f.nacke[2]);
  huvud.add(del(d.huvud, 0.05), ogon);
  const gap = del(d.gap, 0.025, false);
  gap.position.set(0, f.nos[1] - f.nacke[1] - 0.2, f.nos[2] - f.nacke[2] - 0.14);
  gap.visible = false;
  huvud.add(gap);
  kropp.add(mitt, huvud, svans);
  inre.add(kropp);
  return { g, kropp, huvud, svans, ogon, gap, oron: lemmar(d.oron, huvud, f.nacke, false), ben: lemmar(d.ben, inre, [0, 0, 0]) };
}

/** Något som svänger efter med tröghet, som ett öra eller en svans. */
class Fjader {
  x = 0;
  private v = 0;
  constructor(private styv: number, private broms: number) {}
  steg(mal: number, dt: number, knuff = 0) {
    this.v += knuff;
    // Små steg, så att det är lika mjukt vid låg bildfrekvens.
    for (let kvar = Math.min(dt, 0.1); kvar > 0; kvar -= 1 / 120) {
      const h = Math.min(kvar, 1 / 120);
      this.v += ((mal - this.x) * this.styv - this.v * this.broms) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}
export interface Hallning {
  /** 0 = står, 1 = full fart. */
  fart: number;
  vy?: number;
  /** Hur snabbt hunden vänder sig, radianer per sekund. */
  svang?: number;
  luft?: boolean;
  knuffar?: boolean;
  haller?: boolean;
  /** 0 = står, 1 = ligger ner med magen mot golvet. */
  ligger?: number;
  /** Rullar i leran: 0 = på fötterna, 1 = på rygg med benen i vädret. */
  rygg?: number;
  /** Skakar av sig, 0–1. */
  skakar?: number;
  /** Ylar med nosen mot himlen, 0–1. */
  ylar?: number;
  /** Nosar på något på marken, 0–1. */
  nosar?: number;
  /** Dricker: hur mycket framkroppen och huvudet böjs ner, i radianer, och hur långt ner i vattnet tungan är, 0–1. */
  dricker?: { kropp: number; huvud: number; tunga: number };
  /** Bär något i munnen. */
  bar?: boolean;
  /** Håller fast i något med munnen och drar bakåt, 0–1. */
  mun?: number;
  /** Viftar extra med svansen och hela bakdelen, 0–1. */
  glad?: number;
  /** Något att titta på: åt sidan och uppåt, i radianer från nosens riktning. */
  titta?: { sida: number; upp: number } | null;
}
/** Rullningen i leran, från 0 till 1: vinkeln runt, hur mycket den ligger på rygg och hur mycket den skakar. */
function rullning(f: number) {
  if (f >= 1) return { v: 0, rygg: 0, skakar: 0 };
  const mjuk = (a: number, b: number) => { const q = klam01((f - a) / (b - a)); return q * q * (3 - 2 * q); };
  return { v: Math.PI * (mjuk(0, 0.24) + mjuk(0.56, 0.78)), rygg: mjuk(0.1, 0.24) - mjuk(0.56, 0.7), skakar: mjuk(0.76, 0.82) - mjuk(0.88, 1) };
}
/** På rygg lyfter hunden huvudet mot magen och halsen rätas ut, annars hamnar huvudet under marken: det sitter ju högre än ryggen. */
const PA_RYGG = { upp: 0.15, kropp: 0.12, nick: 0.5, hals: [0.25, 0.08] };
const klam01 = (v: number) => Math.max(0, Math.min(1, v));
const TORR = { kropp: 0, huvud: 0, tunga: 0 };
/** Så står den lilla hunden när den dricker, för den når inte annars: ett skutt intill skålen, baktassarna på marken, framtassarna på kanten och hakan över den. Vinklarna är uträknade så att nosen når vattnet utan att magen går in i skålen. */
const MOT_KANTEN = { vrid: -0.63, fram: 0.45, upp: 0.224, skutt: 0.13, kropp: 0.31, huvud: 0.74, hals: [-0.1, 0.15], framben: -1.3, isar: 0.42, strack: 1.38, bakben: 0.65 };
/** Två korta skall: hunden tar i direkt vid trycket, sjunker tillbaka och tar i lite till. */
const skallkurva = (t: number) => {
  const topp = (q: number) => (q < 0 || q > 0.26 ? 0 : q < 0.05 ? q / 0.05 : 0.5 + 0.5 * Math.cos(((q - 0.05) / 0.21) * Math.PI));
  return Math.max(topp(t), topp(t - 0.22) * 0.75);
};
const klam = (v: number, m: number) => Math.max(-m, Math.min(m, v));
/** Ett bett: huvudet skjuter fram med öppen mun, käkarna slår ihop och så rycker den till. Alla tider i sekunder. */
const BETT = { fram: 0.1, biter: 0.17, rycker: 0.55, utfall: 0.42 };
const bettkurva = (t: number) => ({
  fram: t < BETT.fram ? t / BETT.fram : t < BETT.biter ? 1 : Math.max(0, 1 - (t - BETT.biter) / (BETT.rycker - BETT.biter)),
  gap: t < BETT.fram ? t / BETT.fram : t < BETT.biter ? 1 - ((t - BETT.fram) / (BETT.biter - BETT.fram)) * 0.75 : t < BETT.rycker ? 0.25 : 0,
  ryck: t < BETT.biter || t > BETT.rycker ? 0 : Math.sin(((t - BETT.biter) / (BETT.rycker - BETT.biter)) * Math.PI),
});

/** Allt som gör hunden levande: steg, gung, nick, blickar, fladdrande öron, viftande svans och blinkningar. */
export class Rorelse {
  private gang = 0;
  private t;
  private sida = new Fjader(70, 11);
  private nick = new Fjader(90, 12);
  private lut = new Fjader(50, 9);
  private roll = new Fjader(80, 11);
  private stup = new Fjader(110, 13);
  private svansSida = new Fjader(120, 9);
  private svansUpp = new Fjader(60, 9);
  private oron = [0, 1].map(() => ({ ut: new Fjader(130, 7.5), bak: new Fjader(110, 7) }));
  private press = 0;
  private strack = 1;
  private skallTid = 9;
  private gravTid = 9;
  private bettTid = 9;
  private luft = false;
  private lugn = 0;
  private blick = { sida: 0, upp: 0, lut: 0, till: 0 };

  /** Anropas när ett par tassar slår i marken. Styrkan är högre i full fart och när hunden landar. */
  tass: ((styrka: number) => void) | null = null;

  constructor(private f: ReturnType<typeof figur>, private hangande: boolean, private fro: number) {
    this.t = fro * 3.7;
  }
  skall() {
    this.skallTid = 0;
  }
  /** Hugger till med tänderna. */
  bit() {
    this.bettTid = 0;
  }
  /** Ett tag med framtassarna i jorden. */
  grav() {
    this.gravTid = 0;
  }
  /** Hur långt fram den har kastat sig i bettet, i meter. */
  get utfall() {
    return bettkurva(this.bettTid).fram * BETT.utfall;
  }
  /** Studsen i steget och hoptryckningen vid landning. */
  steg(h: Hallning, dt: number) {
    const { f } = this, { fart } = h, vy = h.vy ?? 0, svang = klam(h.svang ?? 0, 12);
    this.t += dt;
    const t = this.t, gar = Math.min(1, Math.max(fart * 1.5, h.knuffar ? 0.8 : 0));
    let stot = 0;
    if (this.luft && !h.luft) {
      this.press = 1;
      stot = 9;
      this.tass?.(1.6);
    }
    if (!this.luft && h.luft) stot = -5;
    this.luft = !!h.luft;
    this.press = Math.max(0, this.press - dt * 5);
    const steg = Math.floor(this.gang / Math.PI);
    this.gang += dt * INST.rorelse.stegtakt * Math.max(fart, h.knuffar ? 0.5 : 0);
    if (!h.luft && gar > 0.2 && Math.floor(this.gang / Math.PI) !== steg) this.tass?.(0.45 + 0.55 * gar);
    this.skallTid += dt;
    this.gravTid += dt;
    this.bettTid += dt;
    const graver = klam01(this.gravTid / 0.06) * klam01((INST.handling.gravTid + 0.12 - this.gravTid) / 0.14);
    this.lugn = fart > 0.1 || h.luft || h.knuffar || h.dricker ? 0 : this.lugn + dt;
    const ner = h.ligger ?? 0, rygg = h.rygg ?? 0, skakar = h.skakar ?? 0, ylar = h.ylar ?? 0, nosar = h.nosar ?? 0, g = this.gang, skall = skallkurva(this.skallTid), dricker = h.dricker ?? TORR, mun = h.mun ?? 0, bett = bettkurva(this.bettTid);

    // Benen: diagonal trav, utsträckta i hopp, lite isär vid landning.
    for (const { m, fram, sida } of f.ben) {
      const mal = h.luft ? -fram * (vy > 0 ? 1.05 : 0.6) : Math.sin(g + (sida * fram > 0 ? 0 : Math.PI)) * 0.85 * gar - fram * this.press * 0.45 - fram * (h.haller ? 0.4 : 0) - mun * (fram > 0 ? 0.62 : 0.34) - bett.fram * (fram > 0 ? 0.8 : -0.6) - (fram > 0 ? skall * 0.55 : -skall * 0.12) + graver * (fram > 0 ? -0.75 + Math.sin(this.gravTid * 34 + (sida > 0 ? 0 : Math.PI)) * 0.75 : 0.2);
      // Liggande sträcks frambenen rakt fram och bakbenen viks in längs magen.
      // På rygg viks benen in och sprattlar, vart och ett i sin egen takt.
      const sprattel = fram > 0 ? -0.75 + Math.sin(t * 11 + sida * 1.3) * 0.5 : 0.7 + Math.sin(t * 9 + sida * 1.7 + 1) * 0.55;
      m.rotation.x += ((mal * (1 - ner) - (fram > 0 ? 1.5 : 1.46) * ner) * (1 - rygg) + sprattel * rygg - m.rotation.x) * Math.min(1, dt * 25);
      m.rotation.z = sida * rygg * (0.3 + Math.sin(t * 7 + fram) * 0.12);
      const y0 = (m.userData.y ??= m.position.y) as number, x0 = (m.userData.x ??= m.position.x) as number;
      m.position.y = y0 + (0.19 - y0) * ner;
      m.position.x = x0 * (1 + 0.25 * ner);
    }

    // Kroppen gungar fram och tillbaka i steget, lutar i svängar och stupar i luften.
    const bojd = this.stup.steg(h.luft ? klam(-vy * 0.055, 0.42) : Math.sin(g * 2 + 0.6) * 0.085 * gar + (h.knuffar ? 0.12 : 0) + (h.haller ? 0.16 + Math.sin(t * 7) * 0.035 : 0) + mun * (0.24 + Math.sin(t * 8) * 0.04) + this.press * 0.12, dt) - skall * 0.24 * (1 - ner) + graver * 0.34 + nosar * 0.2 - ylar * 0.16;
    f.kropp.rotation.x = bojd + dricker.kropp + rygg * PA_RYGG.kropp;
    f.kropp.rotation.z = this.roll.steg(-svang * 0.028 * Math.min(1, fart * 1.5) + Math.sin(g) * 0.06 * gar, dt);
    // På rygg åmar sig hela kroppen från sida till sida.
    f.kropp.rotation.y = Math.sin(t * 21 + this.fro - 0.9) * 0.1 * (h.glad ?? 0) + Math.sin(g) * 0.07 * gar + Math.sin(t * 9) * 0.2 * rygg;
    f.kropp.position.y = this.hojd() + Math.sin(t * 2.6) * 0.012 * (1 - gar) - this.press * 0.07 - (f.kropp.userData.mage as number) * ner + skall * 0.1 * (1 - ner);

    // Med munnen drar den baklänges: rumpan i vädret, frambenen i backen och hela kroppen i små ryck.
    f.kropp.position.z = (f.kropp.userData.z ??= f.kropp.position.z) - mun * (0.14 + Math.sin(t * 8) * 0.045);

    // Blicken: tittar på det som är viktigt, annars nyfiket omkring sig.
    if (t > this.blick.till) {
      const s = (n: number) => { const q = Math.sin((Math.floor(t * 10) + this.fro * 17) * n) * 43758.5; return (q - Math.floor(q)) * 2 - 1; };
      this.blick = { sida: s(12.9) * 0.75, upp: s(78.2) * 0.28, lut: s(39.4) > 0.35 ? s(51.7) * 0.4 : 0, till: t + 0.9 + Math.abs(s(23.1)) * 1.8 };
    }
    const fri = Math.min(1, this.lugn * 2.5), ser = h.titta;
    const sida = klam(svang * 0.085, 0.65) + (ser ? klam(ser.sida, 0.95) * 0.9 : this.blick.sida * fri);
    const upp = ser ? klam(ser.upp, 0.5) : this.blick.upp * fri;
    f.huvud.rotation.y = this.sida.steg(sida, dt);
    f.huvud.rotation.z = this.lut.steg(-svang * 0.02 + this.blick.lut * fri - Math.sin(g) * 0.05 * gar, dt);
    f.huvud.rotation.x = this.nick.steg(-bojd * 0.6 + Math.sin(g * 2 - 0.7) * 0.15 * gar - upp + (h.knuffar ? 0.3 : 0) + (h.haller ? 0.28 : 0) + ner * 0.2 + (h.luft ? klam(-vy * 0.035, 0.3) : 0) + this.press * 0.25, dt) - skall * 0.42 + graver * (0.3 + Math.sin(this.gravTid * 17) * 0.12) + rygg * (PA_RYGG.nick + Math.sin(t * 9 + 1) * 0.12) + nosar * (0.62 + Math.max(0, Math.sin(t * 15)) * 0.09) - ylar * (0.85 + Math.sin(t * 5) * 0.05);
    f.huvud.rotation.x += dricker.huvud;
    f.huvud.rotation.z += Math.sin(t * 9 + 0.8) * 0.28 * rygg + Math.sin(t * 46 + 0.9) * 0.3 * skakar;
    f.huvud.position.z = f.huvud.userData.z ??= f.huvud.position.z;
    f.huvud.position.z += skall * 0.12 + bett.fram * 0.16 + mun * 0.1;
    // Hakan ut mot repet, och huvudet som ruskar från sida till sida.
    f.huvud.rotation.x -= mun * 0.32 - bett.fram * 0.1;
    f.huvud.rotation.y += mun * Math.sin(t * 8.5) * 0.12 + bett.ryck * Math.sin(t * 34) * 0.42;
    f.huvud.rotation.z += mun * Math.sin(t * 17) * 0.07 + bett.ryck * Math.sin(t * 34 + 0.8) * 0.4;
    const gapar = Math.max(skall, rygg * 0.55, ylar * (0.62 + Math.sin(t * 7) * 0.08), h.bar ? 0.3 : 0, mun * 0.34, bett.gap);
    f.gap.visible = gapar > 0.12;
    f.gap.scale.set(0.8 + gapar * 0.2, 0.25 + gapar * 0.95, 0.9);

    // Öronen släpar efter: bakåt i fart, uppåt när hunden faller, och de studsar till vid varje steg och landning.
    const styrka = this.hangande ? 1 : 0.62;
    f.oron.forEach(({ m, sida: s }, i) => {
      const o = this.oron[i], ryck = s * Math.max(0, Math.sin(t * 0.9 + i * 2 + this.fro) - 0.985) * 14;
      const ut = klam(-vy * 0.12, 1) + Math.abs(Math.sin(g + i * 0.5)) * 0.55 * gar + skall * 1.1 - ylar * 0.3 + rygg * 1.2 + Math.sin(t * 46 + i * 2) * 0.9 * skakar - s * f.huvud.rotation.z * 0.8 + s * svang * 0.05;
      m.rotation.z = s * o.ut.steg(ut * styrka + Math.abs(ryck), dt, -stot * 0.5 * styrka);
      m.rotation.x = o.bak.steg((-fart * 0.42 - Math.cos(g * 2) * 0.24 * gar - f.huvud.rotation.x * 0.5 + klam(vy * 0.05, 0.4)) * styrka, dt, stot * 0.25 * styrka);
      m.rotation.y = s * -fart * 0.25 * styrka;
    });

    // Svansen viftar med hela bakdelen och släpar i svängarna.
    f.svans.rotation.y = this.svansSida.steg(Math.sin(t * (8 + fart * 6) + this.fro * 2) * (0.62 - fart * 0.15) + Math.sin(t * 21 + this.fro) * 0.75 * (h.glad ?? 0) + svang * 0.06, dt);
    f.svans.rotation.x = this.svansUpp.steg((h.luft ? klam(vy * 0.09, 0.6) : -fart * 0.35 + Math.sin(g * 2) * 0.12 * gar) + (h.knuffar ? -0.3 : 0), dt);

    const blink = (t * 0.31 + this.fro * 0.37) % 1;
    // Den blundar av välbehag när den kliar sig på ryggen.
    f.ogon.scale.y = blink < 0.035 || skall > 0.6 || rygg > 0.6 || skakar > 0.3 || ylar > 0.5 || dricker.huvud > 0.15 ? 0.12 : 1;
    // Hoptryckningen när den landar tar några bilder. Hoppar formen dit på en enda ser det ut som ett hack.
    this.strack += (1 + (h.luft ? klam(Math.abs(vy) * 0.02, 0.14) : 0) - this.press * this.press * 0.32 - this.strack) * (1 - Math.exp(-dt * 34));
    return { studs: Math.abs(Math.cos(g)) * 0.09 * Math.min(1, fart), strack: this.strack };
  }
  private hojd() {
    return (this.f.kropp.userData.y ??= this.f.kropp.position.y) as number;
  }
}

/** Rund markskugga med spelarens färg och form, alltid rakt under hunden. */
export function marke(k: Karaktar) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = 'rgba(35,26,38,.38)';
  x.beginPath();
  x.arc(128, 128, 88, 0, 7);
  x.fill();
  x.strokeStyle = k.farg;
  // Ringen är lika tjock på marken för båda, fast den lilla hundens är mindre.
  x.lineWidth = 8.1 / k.kropp.radie;
  x.beginPath();
  x.arc(128, 128, 106, 0, 7);
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.scale.setScalar(k.kropp.radie * 3.6);
  return m;
}

/** Såpbubblan: nästan osynlig i mitten, med skimrande kant, två glansfläckar och en yta som darrar. */
export const bubbelyta = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
  vertexShader: `uniform float t;varying vec3 vN,vV,vP;
void main(){vP=position;vec3 p=position*(1.+.022*sin(position.y*4.+t*3.1)+.018*sin(position.x*5.-t*2.3+position.z*3.));
vec4 mv=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
  fragmentShader: `${BRUS}uniform float t;varying vec3 vN,vV,vP;
void main(){
  vec3 n=normalize(vN);float k=1.-abs(dot(n,normalize(vV))),virvel=n3(vP*1.7+vec3(0.,-t*.35,t*.2));
  // Regnbågens färger glider runt i den tunna hinnan, ljusa som i en målning.
  vec3 skimmer=.72+.28*cos(6.2832*(vec3(0.,.33,.67)+k*1.1+virvel*.9+t*.05));
  vec3 f=mix(vec3(.86,.96,1.),skimmer,smoothstep(.15,.8,k));
  float a=.15+.3*smoothstep(.2,.7,k)+.5*smoothstep(.6,.9,k);
  // Ett ljust fönster uppe till vänster och ett litet svar nere till höger.
  vec2 q=(n.xy-vec2(-.44,.52))*mat2(.8,.6,-.6,.8);
  float glans=1.-smoothstep(.75,1.,length(q/vec2(.13,.25))),svar=1.-smoothstep(.6,1.,length((n.xy-vec2(.5,-.55))/vec2(.1,.07)));
  f=mix(f,vec3(1.),max(glans,svar*.8));a=max(a,max(glans*.9,svar*.6));
  gl_FragColor=vec4(f,a);
  #include <colorspace_fragment>
}`,
});

/** Hunden på spelskärmen: figur, markskugga, skallring och bubbla. */
export class Hund {
  /** Figuren och dess delar. */
  readonly f;
  /** Skuggan med ringen under hunden. */
  readonly m;
  /** Vågen när den använder sin förmåga. */
  readonly ring;
  /** Kapitlet kan ge hunden en egen hållning, som att den ligger ner. Det som finns här går före det vanliga. */
  hallning: Partial<Hallning> = {};
  private svans: Langsvans | null = null;
  private bubbla;
  private bubbelTid = 0;
  private sett = 0;
  private settGrav = 0;
  private settBett = 0;
  private mun = 0;
  private settRull = 0;
  private rullTid = 9;
  private ror;
  private svang = 0;
  private hojd = 0;
  private ylTid = 9;
  /** Tungan när den dricker. Görs först när den behövs. */
  private tunga: THREE.Mesh | null = null;
  /** Nosar på något framför sig, när den står still. */
  nosar = false;
  private nos = 0;
  private smyger = 0;
  private readonly klatter = new Klatter();

  constructor(scen: THREE.Scene, private k: Karaktar, nr: number) {
    this.f = figur(k, true);
    this.f.g.rotation.order = 'YXZ';
    this.ror = new Rorelse(this.f, k.ansikte.oron === 'hangande', nr);
    this.m = marke(k);
    this.ring = new Vagring(k);
    if (k.formaga === 'klibb') scen.add((this.svans = new Langsvans(k)).g);
    this.bubbla = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), bubbelyta);
    this.bubbla.renderOrder = 3;
    this.bubbla.visible = false;
    scen.add(this.f.g, this.m, this.ring.g, this.bubbla);
    this.f.g.traverse((o) => this.eget.add(o));
  }

  /** Hundens egna delar. Allt annat som sitter på den har ett kapitel satt dit. */
  private eget = new Set<THREE.Object3D>();
  /** Tar av hunden allt som ett kapitel har satt på den, som repet runt magen på fjället. */
  klaAv() {
    const pa: THREE.Object3D[] = [], leta = (o: THREE.Object3D) => o.children.forEach((del) => (this.eget.has(del) ? leta(del) : pa.push(del)));
    leta(this.f.g);
    for (const o of pa) (o.removeFromParent(), slapp(o));
    this.hallning = {};
    this.f.g.visible = true;
    this.nosar = false;
  }

  /** Vad som ska låta när tassarna slår i marken. */
  set tass(f: (styrka: number) => void) {
    this.ror.tass = f;
  }

  /** En tass tar tag i barken när hunden klättrar. */
  set tag(f: NonNullable<Klatter['tag']>) {
    this.klatter.tag = f;
  }

  /** Var munnen är just nu, i världen. Det den håller i går dit. */
  munnen(ut = new THREE.Vector3()) {
    return this.f.gap.getWorldPosition(ut);
  }

  /** Munnen öppnas i ett skall, utan vågen på marken. */
  skaller() {
    this.ror.skall();
  }

  /** Nosen mot himlen, i två sekunder. */
  yla() {
    this.ylTid = 0;
  }

  /** Ritar om den långa svansen när någon har flyttat hunden efter `rita`. `ur` är riktningen ut från rumpan. */
  omSvansen(ur: THREE.Vector3, fast: Grepp | null, t: number) {
    if (this.svans?.g.visible) this.svans.rita(this.f.svans.getWorldPosition(new THREE.Vector3()), ur, fast, t, 0);
  }
  /** Hit vänder sig hela hunden medan den står still, fast bara i bild. null: som i reglerna. */
  vandMot: readonly [number, number, number] | null = null;
  private vandning = 0;
  /** Hur glad den är över att de har klarat något, 0–1, och hur högt den skuttar just då, i meter. Bara i bild. */
  glad = 0;
  skutt = 0;
  /** Så djupt har den gått ner i vattnet i kanalen, i meter. */
  sank = 0;
  /** Hur marken lutar under den, i radianer. Ringen på marken följer med. */
  backe = 0;
  /** Mellanläget mellan två fysiksteg ger mjuk rörelse på alla skärmar. */
  rita(a: HundLage, b: HundLage, andel: number, t: number, dt: number, golv: number | null, blick: P3 | null = null, fast: Grepp | null = null) {
    const { f, k } = this, L = (x: number, y: number) => x + (y - x) * andel, stor = L(a.skala ?? 1, b.skala ?? 1);
    const sant = L(a.y, b.y), fart = Math.min(1.1, Math.hypot(b.vx, b.vz) / INST.rorelse.fart), iLuften = !b.paMarken && !b.ombord && !b.bubbla;
    const vrid = Math.atan2(Math.sin(b.vinkel - a.vinkel), Math.cos(b.vinkel - a.vinkel)), rakt = a.vinkel + vrid * andel;
    // Datorns hund vänder sig mot det den vill visa, och rätar ut sig igen så fort den går.
    const mot = this.vandMot && fart < 0.1 ? Math.atan2(this.vandMot[0] - b.x, this.vandMot[2] - b.z) - rakt : 0;
    this.vandning += (Math.atan2(Math.sin(mot), Math.cos(mot)) - this.vandning) * Math.min(1, dt * (mot ? 7 : 10));
    if (Math.abs(this.vandning) < 0.002) this.vandning = 0;
    const nos = rakt + this.vandning;
    // Låga trappsteg blir en mjuk rörelse uppåt i stället för ett ryck.
    this.hojd = b.paMarken && a.paMarken && !b.ombord && Math.abs(sant - this.hojd) < 0.45 ? this.hojd + (sant - this.hojd) * Math.min(1, dt * 20) : sant;
    const y = this.hojd;
    this.svang += (vrid / INST.steg - this.svang) * Math.min(1, dt * 14);
    if (b.antalFormaga !== this.sett && k.formaga === 'skall') this.ror.skall();
    if (b.antalGrav !== this.settGrav) this.ror.grav();
    if (b.antalBett && b.antalBett !== this.settBett) this.ror.bit();
    this.settBett = b.antalBett ?? 0;
    this.settGrav = b.antalGrav;
    if (b.antalRull !== this.settRull) this.rullTid = 0;
    this.settRull = b.antalRull;
    this.rullTid += dt;
    // Tittar dit något händer: mot kompisen eller det den ska göra, när den inte springer.
    let titta: Hallning['titta'] = null;
    if (blick && fart < 0.6) {
      const dx = blick[0] - b.x, dz = blick[2] - b.z, sida = Math.atan2(Math.sin(Math.atan2(dx, dz) - nos), Math.cos(Math.atan2(dx, dz) - nos));
      if (Math.abs(sida) < 2) titta = { sida, upp: Math.atan2(blick[1] - y - k.kropp.hojd, Math.hypot(dx, dz)) };
    }
    // Med rumpan mot saken tittar den bakåt över axeln för att se vad som händer.
    // Med munnen ser den dit den drar.
    this.mun += ((b.mun ? 1 : 0) - this.mun) * Math.min(1, dt * 14);
    if (b.mun) titta = { sida: 0, upp: 0 };
    else if (fast) titta = { sida: Math.sin(t * 0.7) > -0.75 ? 0.95 : 0, upp: 0.05 };
    const rull = rullning(this.rullTid / INST.handling.rullTid);
    this.ylTid += dt;
    const ylar = Math.min(1, this.ylTid * 5) * klam01((2.3 - this.ylTid) * 3);
    // Nosen ner i skålen, några blixtsnabba klunkar och upp igen. Det går så fort att inget hinner fjädra. Den lilla når inte från marken, utan ställer sig med framtassarna på kanten.
    const { tid, klunkar } = INST.skal, d = b.dricker ? L(a.dricker || b.dricker, b.dricker) / tid : 0, ner = Math.sin(klam01(Math.min(d, 1 - d) * 5) * Math.PI * 0.5), klunk = ner * (0.5 + 0.5 * Math.cos(d * (klunkar + 1) * 2 * Math.PI)), K = MOT_KANTEN, uppe = k.storlek === 'liten' && b.paMarken;
    const dricker = d ? { kropp: (uppe ? K.kropp : 0.35) * ner, huvud: (uppe ? K.huvud : 0.22) * ner + klunk * 0.12, tunga: klunk } : undefined;
    this.nos += ((this.nosar && fart < 0.1 && !ylar && b.paMarken ? 1 : 0) - this.nos) * Math.min(1, dt * 6);
    // Den som smyger går hopkrupen, med magen nära marken.
    this.smyger += ((b.smyg ?? 0) * 0.42 - this.smyger) * Math.min(1, dt * 7);
    const { studs, strack } = this.ror.steg({ ligger: this.smyger, fart: b.ombord && b.ombord !== 'rullen' ? 0 : fart, vy: b.ombord ? 0 : b.vy, svang: this.svang, luft: iLuften || this.skutt > 0.02, glad: this.glad, knuffar: b.knuffar, haller: !!b.fast && !b.mun, mun: this.mun, titta: ylar || d || this.nos > 0.2 ? null : titta, dricker, rygg: rull.rygg, skakar: Math.max(rull.skakar, b.skakar ?? 0), ylar, nosar: this.nos * (0.75 + Math.sin(t * 1.3 + this.sett) * 0.25), ...this.hallning }, dt);
    const ut = this.ror.utfall;
    f.g.position.set(L(a.x, b.x) + Math.sin(nos) * ut, y - this.sank + (b.paMarken ? studs : 0) + this.skutt + ut * 0.3, L(a.z, b.z) + Math.cos(nos) * ut);
    f.g.rotation.set(0, nos, b.bubbla ? Math.sin(t * 2) * 0.3 : 0);
    if (this.rullTid < INST.handling.rullTid) {
      // Ner på sidan, över på rygg, åma sig en stund, runt igen och till sist en ordentlig ruskning.
      const c = k.kropp.hojd * stor * 0.42, ut = (Math.sin(rull.v) * 0.9 + Math.sin(t * 9) * 0.12 * rull.rygg) * c;
      f.g.position.x += Math.cos(nos) * ut;
      f.g.position.z -= Math.sin(nos) * ut;
      f.g.position.y += (1 - Math.cos(rull.v)) * c + Math.sin(rull.v / 2) ** 2 * c * PA_RYGG.upp;
      f.g.rotation.z = rull.v + Math.sin(t * 9 + 0.6) * 0.16 * rull.rygg + Math.sin(t * 46) * 0.13 * rull.skakar;
    }
    if (b.skakar) f.g.rotation.z += Math.sin(t * 46) * 0.13 * b.skakar;
    const klattrar = b.klattrar ? L(a.klattrar ?? b.klattrar, b.klattrar) : 0;
    if (b.snurr || klattrar) {
      // En volt runt kroppens mitt, eller nosen uppåt längs det den klättrar i.
      const c = k.kropp.hojd * stor * 0.5, v = klattrar ? L(a.snurr, b.snurr) - 1.5 * klattrar : a.snurr < b.snurr ? L(a.snurr, b.snurr) : b.snurr;
      f.g.rotation.x = v;
      f.g.position.x -= Math.sin(nos) * Math.sin(v) * c;
      f.g.position.z -= Math.cos(nos) * Math.sin(v) * c;
      f.g.position.y += (1 - Math.cos(v)) * c;
    }
    f.g.scale.set(stor / Math.sqrt(strack), stor * strack, stor / Math.sqrt(strack));
    this.klatter.rita(f, klattrar, b.famn, k.kropp.radie / 0.45, blick, t, dt);
    const under = golv ?? -1.1;
    this.m.visible = !b.ombord;
    this.m.position.set(f.g.position.x, under - this.sank + 0.04 + Math.abs(this.m.rotation.x) * 0.12, f.g.position.z);
    this.m.rotation.x += (-this.backe - this.m.rotation.x) * Math.min(1, dt * 14);
    this.m.scale.setScalar(k.kropp.radie * stor * 3.6 * (1 - Math.min(0.3, Math.max(0, y - under) * 0.15)));
    this.bubbla.visible = b.bubbla > 0;
    this.bubbla.position.copy(f.g.position).y += k.kropp.hojd * stor * 0.5;
    // Den blåses upp med en liten studs runt hunden.
    this.bubbelTid = b.bubbla > 0 ? this.bubbelTid + dt : 0;
    this.bubbla.scale.setScalar(k.kropp.hojd * stor * 1.02 * (1 - Math.exp(-this.bubbelTid * 7) * Math.cos(this.bubbelTid * 13)));
    bubbelyta.uniforms.t.value = t;
    if (b.antalFormaga !== this.sett) {
      this.sett = b.antalFormaga;
      this.ring.borja();
    }
    this.ring.rita(f.g.position.x, under, f.g.position.z, dt);
    f.huvud.position.y = f.huvud.userData.y ??= f.huvud.position.y;
    f.huvud.position.y -= rull.rygg * PA_RYGG.hals[0];
    f.huvud.position.z += rull.rygg * PA_RYGG.hals[1];
    if (uppe && ner) {
      f.g.rotation.x = K.vrid * ner;
      f.g.position.x += Math.sin(nos) * K.fram * ner;
      f.g.position.z += Math.cos(nos) * K.fram * ner;
      f.g.position.y += K.upp * ner + Math.sin(ner * Math.PI) * K.skutt;
      f.huvud.position.y += K.hals[0] * ner;
      f.huvud.position.z += K.hals[1] * ner;
    }
    if (uppe) {
      for (const { m, sida, fram } of f.ben) {
        m.rotation.x += ((fram > 0 ? K.framben : K.bakben) - m.rotation.x) * ner;
        if (fram > 0) (m.rotation.z += sida * K.isar * ner), (m.scale.y = 1 + (K.strack - 1) * ner);
      }
    }
    if (d && !this.tunga) {
      const [, ny, nz] = k.figur.nos, [, ay, az] = k.figur.nacke, form = pa(boll(0.1, '#f2788a', 14), 0, -0.1, 0, [0, 0, 0], [0.72, 1.35, 0.34]);
      this.tunga = new THREE.Mesh(form, malat);
      this.tunga.add(new THREE.Mesh(konturform(form), kontur(0.022)));
      this.tunga.position.set(0, ny - ay - 0.12, nz - az - 0.05);
      f.huvud.add(this.tunga);
      this.tunga.traverse((o) => this.eget.add(o));
    }
    if (this.tunga) {
      this.tunga.visible = klunk > 0.05;
      this.tunga.scale.set(1, 0.2 + klunk, 1);
      this.tunga.rotation.x = -0.5 - klunk * 0.5;
    }
    if (b.lutar !== undefined) {
      // Den går på något runt, eller hänger och gungar: allt vrids runt tassarna, även ringen under den.
      const v = (a.lutar ?? b.lutar) + Math.atan2(Math.sin(b.lutar - (a.lutar ?? b.lutar)), Math.cos(b.lutar - (a.lutar ?? b.lutar))) * andel, tass = new THREE.Vector3(L(a.x, b.x), y, L(a.z, b.z)), runt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), v);
      f.g.position.sub(tass).applyQuaternion(runt).add(tass);
      f.g.quaternion.premultiply(runt);
      this.m.position.set(0, 0.04 - (b.over ?? 0), 0).applyQuaternion(runt).add(tass);
      this.m.scale.setScalar(k.kropp.radie * stor * 3.6 * (1 - Math.min(0.3, (b.over ?? 0) * 0.15)));
      this.m.rotation.set(0, 0, v);
    } else this.m.rotation.z = 0;
    // Svansen är lång så länge knappen hålls inne, och den vanliga göms under tiden.
    if (this.svans) f.svans.visible = !this.svans.rita(f.svans.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(-Math.sin(nos), 0.3, -Math.cos(nos)).applyAxisAngle(new THREE.Vector3(0, 0, 1), b.lutar ?? 0), b.mun ? null : fast, t, dt), f.svans.scale.setScalar(k.figur.svans.skala * this.svans.kort);
  }
}
