import * as THREE from 'three';
import { INST } from '../installningar';
import type { HundLage, Varld } from '../regler/varld';
import { HOJD } from '../varldar/norrskensfjallet';
import { molnhav, himmel } from './fjallhimmel';
import { Snorok } from './fjallhund';
import { tillagg } from './fjalljus';
import { klart, pomf } from './fjallljud';
import { molntussar } from './fjallmoln';
import { driva, klump } from './fjallvaxt';
import { snoa } from './fjallvy';
import { boll, ihop, kantad, pa, sak, slapp, slump } from './former';
import { runt, spela } from './inspelat';
import { akning, blanda, blanda3, klam, mjuk, type Nyckel, type P3 } from './kameravag';
import { GODIS, GONDOL, Linbana, polkaror } from './linbana';
import { ljud } from './ljud';
import { kulfilm } from './kulvy';
import { repfilm } from './repvy';
import { type Midja, Nystan } from './repnystan';
import { avsno } from './snovy';
import type { Varldsvy } from './varldsvy';
import type { Framkomst, Utsikt } from './vy';

const P = Math.PI, V3 = THREE.Vector3;
const vrid = (till: number, fran: number) => Math.atan2(Math.sin(till - fran), Math.cos(till - fran));
/** Gondolen är mitt för hyllan, de hoppar ut i takt, hoppar en gång till, tappar balansen och åker på magen in i drivan. */
const MITT = 2.55, UT = 2.62, IGEN = 3.16, OMKULL = 3.62, POFF = 4.98;
/** Kameran åker hem, och allt står där kapitlet börjar. */
const HEM = 5.55, SLUT = 8.1;
const FOV = 36, A: number = HOJD.A;
/** Paret sedd uppifrån: var mitten är på varje plats längs vägen. */
const Z = { landar: 16.05, igen: 14.75, driva: 6.75 } as const;
/** Så här sitter de ihop: den lilla åt vänster, och den stora lite längre bak. */
const PAR = [{ x: -0.365, z: -0.7 }, { x: 0.365, z: -0.38 }] as const;
/** Så här fort springer de till sin plats, i m/s. */
const FART = 6.6;

/** Så fort linbanan går, i meter per sekund: upp ur molnen, sakta förbi hyllan och iväg igen. */
const linfart = (t: number) => blanda(blanda(7.4, 0.8, mjuk(t, 0.2, 2.5)), 7, mjuk(t, 3.3, 5.4));
const FARD = (() => { const ut = [0]; for (let i = 0; i < 620; i++) ut.push(ut[i] + linfart(i / 60) / 60); const noll = ut[Math.round(MITT * 60)]; return ut.map((q) => q - noll); })();
const strackan = (t: number) => { const q = klam(t * 60, 0, FARD.length - 2), i = Math.floor(q); return blanda(FARD[i], FARD[i + 1], q - i); };

/**
 * Slutet på resan till Norrskensfjället, i kapitlets egen värld. Gondolen kommer upp ur molnen vid den första hyllan, och hundarna skuttar ut, hopsnurrade i repet.
 * De tappar balansen, åker på magen in i en driva och kommer loss med en poff. Då sitter repet där det ska, runt dem båda, och de springer till sin plats.
 * Under tiden glider kameran förbi dem och runt, och landar bakom dem. Då är allt precis som när kapitlet börjar.
 */
export class Linbaneankomst implements Framkomst {
  t = 0;
  fore: HundLage[];
  private start: HundLage[];
  private kulisser = new THREE.Group();
  private bana = new Linbana([0, A + 3.52, 21.6], -0.5, true, { langd: 90, stang: 13, avstand: 20, fram: 3, bak: 3 });
  private nystan: Nystan;
  private rok = new Snorok(120);
  private hogen: THREE.Group;
  private sparet: THREE.Object3D;
  private gjort = new Set<string>();
  private forrFart = linfart(0);
  private springer: { k: THREE.CatmullRomCurve3; tid: number }[];

  constructor(private v: Varld, private vy: Pick<Varldsvy, 'film' | 'puff' | 'rot' | 'uppdatera'>, midjor: Midja[], private skall: (hund: number) => void = () => {}) {
    this.start = v.hundar.map((h) => ({ ...h }));
    this.fore = this.start;
    this.nystan = new Nystan(midjor);
    // Drivan som de åker in i, och spåret efter magarna.
    const platt = (g: THREE.BufferGeometry) => { const u = g.index ? g.toNonIndexed() : g; u.deleteAttribute('uv'); return kantad(u, 1); };
    this.hogen = avsno(ihop([
      driva(1.5, 0.5, 0.8, 3), pa(driva(0.86, 0.6, 0.62, 5), -0.62, 0.02, 0.12, [0, 0.5, 0]), pa(driva(0.95, 0.54, 0.6, 8), 0.58, 0.02, 0.06, [0, -0.4, 0]), pa(driva(0.7, 0.4, 0.5, 12), -1.2, 0, 0.42), pa(driva(0.74, 0.36, 0.5, 14), 1.18, 0, 0.46), pa(driva(0.6, 0.74, 0.5, 17), 0.05, 0, 0.1),
      ...[[-1.05, -0.62, 0.3], [-0.38, -0.98, 0.17], [0.3, -0.84, 0.36], [0.78, -1.2, 0.15], [1.2, -0.58, 0.24], [-0.8, -1.3, 0.13]].map(([x, z, b], i) => pa(klump(b * 1.15, b, b * 1.05, i + 3), x, 0, z)),
    ].map(platt)), 0.036);
    this.sparet = avsno(ihop([-1, 1].flatMap((s) => Array.from({ length: 9 }, (_, i) => pa(driva(0.34, 0.12 + slump(i, s + 2) * 0.05, 1.05, i + 11), s * (0.86 + slump(i, s) * 0.08), 0, -i * 0.92 - 0.3))).map(platt)), 0.03);
    // En stolpe av polkagris med lykta vid kanten, och drivor runt om.
    const stolpar = [1].flatMap((s) => [polkaror([[s * 5.1, A, 16.2], [s * 5.1, A + 1.4, 16.2], [s * 5.1, A + 2.7, 16.2]], 0.2, { steg: 18, varv: 4, n: 12 }), pa(boll(0.3, '#fff3c0', 14), s * 5.1, A + 2.95, 16.2), pa(boll(0.32, GODIS.sno, 12), s * 5.1, A + 3.14, 16.2, [0, 0, 0], [1, 0.42, 1])]);
    this.kulisser.add(this.bana.g, this.nystan.g, this.rok.m, this.hogen, this.sparet, sak(ihop(stolpar.map(platt)), 0.045), avsno(ihop([[-5.1, 1.1, 0.4], [5.1, 1.2, 0.36], [-6.6, 1.5, 0.6], [6.8, 1.4, 0.5]].map(([x, b, h], i) => platt(pa(driva(b, h, b * 0.8, i + 30), x, A, 16.4 - (i > 1 ? 0.8 : 0))))), 0.04));
    // Molnhavet utanför hyllan, som gondolen kommer upp ur.
    const moln = { rot: this.kulisser, bitar: [] };
    molnhav(moln, 105, 17.6, -4.2);
    molntussar(moln, [...Array.from({ length: 22 }, (_, i): [number, number, number, number] => [(slump(i, 1) - 0.5) * 84, -1.8 + slump(i, 2) * 2.6, 36 + slump(i, 3) * 44, 4 + slump(i, 4) * 6]), [7.6, -1, 25.4, 2.6], [-6.4, -1.2, 25.6, 2.8], [-9.5, -0.6, 23, 2.6], [11, -0.8, 23.5, 3]]);
    vy.rot.add(this.kulisser);
    // Från drivan till sin plats, i en mjuk båge var.
    this.springer = v.hundar.map((h, i) => { const n = this.nr(i), x = PAR[n].x, z = Z.driva + PAR[n].z, k = new THREE.CatmullRomCurve3([[x, z], [blanda(x, h.x, 0.36) - 0.25, z - 0.85], [h.x + (n ? 0.1 : -0.2), h.z + 1.35], [h.x, h.z]].map(([a, b]) => new V3(a, 0, b)), false, 'centripetal'); return { k, tid: k.getLength() / FART + 0.45 }; });
    vy.film = true;
    repfilm.kvar = 0;
    this.steg(0);
    // Låt allt som rör sig hinna lägga sig till rätta innan det syns.
    for (let n = 0; n < 50; n++) vy.uppdatera.forEach((f) => f(n / 60, 1 / 60));
  }

  /** Ordningen i paret: den lilla först. */
  private nr = (i: number) => (this.v.typer[i].storlek === 'liten' ? 0 : 1);
  get skylt() {
    return this.t >= SLUT - 0.9;
  }
  get slut() {
    return this.t >= SLUT;
  }
  /** Direkt till drivan, eller ända till slutet. */
  hoppa(helt = false) {
    this.t = helt ? SLUT : Math.max(this.t, HEM + 0.5);
    this.steg(0);
  }
  /** Allt läggs tillbaka precis som det var. */
  stang() {
    this.v.hundar.forEach((h, i) => Object.assign(h, this.start[i]));
    this.kulisser.removeFromParent();
    slapp(this.kulisser);
    Object.assign(tillagg, { norrsken: 0, hav: 0 });
    himmel.utslag.value.set(0, 9);
    himmel.dolj.value = 0;
    repfilm.kvar = 1;
    kulfilm.tid = null;
    this.vy.film = false;
  }

  steg(dt: number) {
    const t = (this.t += dt), { bana } = this, { gondol } = bana, nu = linfart(t), okar = dt ? (nu - this.forrFart) / dt : 0;
    this.forrFart = nu;
    // Snögubbens huvud vickar när de kör in i drivan, och ramlar av precis så att det är där det ska vara när kapitlet börjar.
    kulfilm.tid = INST.fjall.kula.borjar - (SLUT - t);
    // När kameran har vänt sig om ligger linbanan och molnhavet bakom den, och ritas inte längre.
    this.kulisser.children.forEach((g) => { if (g !== this.nystan.g && g !== this.rok.m && g !== this.hogen && g !== this.sparet) g.visible = t < HEM + 1.15; });
    // Molnen syns vid horisonten så länge kameran tittar bakåt.
    const bak = 1 - mjuk(t, HEM + 0.3, HEM + 1.5);
    Object.assign(tillagg, { norrsken: 0.75 * bak, hav: bak });
    himmel.utslag.value.set(0, 9);
    himmel.dolj.value = 0;
    bana.s = strackan(t);
    gondol.oppen = mjuk(t, 1.35, 1.95) * (1 - mjuk(t, 3.6, 4.2));
    this.en('ut', UT + 0.05, () => gondol.knuff(0.05, 0.9, -0.9, 0.15));
    gondol.steg(dt, -okar * 0.06 + Math.sin(t * 1.4) * 0.03, Math.sin(t * 1.1) * 0.03);
    bana.satt(t);
    bana.g.updateMatrixWorld(true);
    this.hundarna(t, dt);
    this.repet(t);
    this.snon(t, dt);
    this.ljuden(t);
  }

  /** Var paret är: mitten, höjden, hur mycket de vrider sig och hur de rör sig. */
  private paret(t: number): { x: number; y: number; z: number; v: number; luft: boolean; kana: boolean } {
    const hopp = (f: number, z0: number, z1: number, h: number, y0 = A) => ({ z: blanda(z0, z1, f), y: blanda(y0, A, f) + h * 4 * f * (1 - f) });
    if (t < IGEN - 0.08) { const f = klam((t - UT) / (IGEN - 0.08 - UT)); return { x: 0, ...hopp(f, 18.5, Z.landar, 0.62, A + 0.06), v: 0, luft: f > 0 && f < 1, kana: false }; }
    if (t < OMKULL) { const f = klam((t - IGEN) / (OMKULL - IGEN)); return { x: Math.sin(f * P) * 0.12, ...hopp(f, Z.landar, Z.igen, 0.5), v: 0.16 * Math.sin(f * P), luft: f > 0.02 && f < 0.98, kana: false }; }
    // På magen: fort först, och sedan bromsar högen som de skjuter framför sig.
    const f = klam((t - OMKULL) / (POFF - OMKULL)), u = f * (1.42 - 0.42 * f * f);
    return { x: Math.sin(f * 5) * 0.16 * (1 - f), y: A, z: blanda(Z.igen, Z.driva, u), v: Math.sin(f * 6.5) * 0.2 * (1 - f), luft: false, kana: true };
  }
  private hundarna(t: number, dt: number) {
    const { korg } = this.bana.gondol;
    this.fore = this.v.hundar.map((h, i) => {
      const n = this.nr(i), forr = { ...h }, hem = this.start[i], q = PAR[n], { k, tid } = this.springer[i], borjar = POFF + 0.62 + n * 0.16, kvar = borjar + tid - t;
      const satt = (x: number, y: number, z: number, vinkel: number, o: Partial<HundLage> = {}) => {
        const steg = Math.max(dt, 1e-3), pa = !!o.ombord;
        Object.assign(h, { ombord: '', paMarken: !pa, vx: pa ? 0 : (x - forr.x) / steg, vz: pa ? 0 : (z - forr.z) / steg, vy: pa ? 0 : (y - forr.y) / steg, x, y, z, vinkel }, o);
      };
      if (t < UT) {
        // I gondolen, sida vid sida med nosarna mot luckan.
        const p = korg.localToWorld(new V3(-q.x, GONDOL.golv, -q.z)), r = korg.localToWorld(new V3(-q.x, GONDOL.golv, 1 - q.z)).sub(p);
        satt(p.x, p.y, p.z, Math.atan2(r.x, r.z), { ombord: 'film' });
      } else if (t < borjar) {
        const { x, y, z, v, luft, kana } = this.paret(t), c = Math.cos(v), s = Math.sin(v);
        const px = x + q.x * c + q.z * s, pz = z - q.x * s + q.z * c, upp = mjuk(t, POFF + 0.12, POFF + 0.42);
        satt(px, y, pz, P + v, kana && upp < 0.5 ? { ombord: 'kana', vx: (px - forr.x) / Math.max(dt, 1e-3), vz: (pz - forr.z) / Math.max(dt, 1e-3) } : { paMarken: !luft });
      } else if (kvar > 0) {
        // Full fart till sin plats, med en mjuk start och en mjuk inbromsning.
        const g = klam(1 - kvar / tid), bromsa = 0.62, u = g < bromsa ? g * (2 / (1 + bromsa)) : 1 - ((1 - g) ** 2 * (1 / (1 + bromsa))) / (1 - bromsa), p = k.getPointAt(klam(u)), r = k.getTangentAt(klam(u));
        satt(p.x, hem.y, p.z, Math.atan2(r.x, r.z));
        const sv = vrid(h.vinkel, forr.vinkel);
        if (dt) h.vinkel = forr.vinkel + sv * Math.min(1, dt * 12);
      } else {
        satt(hem.x, hem.y, hem.z, forr.vinkel + vrid(hem.vinkel, forr.vinkel) * (dt ? Math.min(1, dt * 10) : 1));
        if (-kvar > 0.5) h.vinkel = hem.vinkel;
      }
      return { ...forr, vinkel: dt ? h.vinkel - (vrid(h.vinkel, forr.vinkel) * INST.steg) / dt : h.vinkel };
    });
  }

  /** Repet: tre varv runt dem båda, tills snön ryker. Då far det upp och lägger sig i en ring på ryggen på den stora. */
  private repet(t: number) {
    const { nystan, v } = this, stor = v.hundar.findIndex((_, i) => this.nr(i) === 1), b = v.hundar[stor], loss = klam((t - POFF - 0.05) / 0.62);
    nystan.g.visible = loss < 1;
    repfilm.kvar = loss < 1 ? 0 : 1 + 0.35 * Math.exp(-(t - POFF - 0.67) * 7) * Math.cos((t - POFF - 0.67) * 17);
    if (loss >= 1) return;
    const kana = mjuk(t, OMKULL, OMKULL + 0.2), varv = nystan.runt(v.hundar.map((h) => ({ x: h.x, y: h.y, z: h.z, vinkel: h.vinkel, upp: 1 - 0.42 * kana })), { varv: 3.2, fas: P, vidd: 0.02 + 0.5 * mjuk(loss, 0, 0.5) });
    if (!loss) return nystan.satt(varv);
    const upp = Math.sin(Math.min(1, loss * 1.15) * P) * 1.25;
    varv.forEach((p, i) => { const s = Math.sin(loss * 9 + i * 0.21) * 0.18 * Math.sin(loss * P); p.set(p.x + s, p.y + upp * (0.8 + 0.25 * Math.sin(i * 0.4)), p.z + s); });
    nystan.satt(varv, nystan.ring([b.x, b.y + 1.02, b.z], { r: 0.2, plan: 'golv', varv: 3 }), mjuk(loss, 0.35, 0.96), 0.3);
  }

  private snon(t: number, dt: number) {
    const { x, z } = this.paret(Math.min(t, POFF)), f = klam((t - OMKULL) / (POFF - OMKULL)), v = klam(1 - f * 0.75), pa_ = t > OMKULL && t < POFF, ute = mjuk(t, POFF, POFF + 0.16);
    // Högen växer framför nosarna, och när de kör in i den sprids den ut.
    this.hogen.visible = t > OMKULL + 0.05;
    const s = 0.16 + 0.84 * f;
    this.hogen.scale.set(s * (1 + ute * 0.5), s * (1 - ute * 0.72), s * (1 + ute * 0.55));
    // Till sist sjunker allt ihop, så att marken är slät när kapitlet börjar.
    const sjunk = mjuk(t, HEM, SLUT - 1);
    this.hogen.position.set(x, A - 0.03 - 0.4 * sjunk, z - 1.75 - 0.45 * f);
    this.sparet.visible = t > OMKULL;
    this.sparet.position.set(0, A - 0.02 - 0.3 * sjunk, Z.igen + 0.4);
    this.sparet.scale.set(1, 1, Math.max(0.01, (Z.igen + 0.4 - z) / 8.4));
    if (dt && pa_) for (const q of [-1, 1]) this.rok.puff([x + q * (0.7 + Math.random() * 0.2), A + 0.1, z - 0.6 + Math.random() * 0.6], [q * (1.3 + Math.random()), 1.1 + Math.random() * 1.2, -2.2 * v], 0.16 + Math.random() * 0.12, 0.55, 0.62, 2.3, 3.6);
    const moln = (n: number, y: number, r: number, kraft: number, zz: number) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * P; this.rok.puff([Math.sin(a) * r, y + Math.random() * 0.3, zz + Math.cos(a) * r * 0.8], [Math.sin(a) * kraft, 0.7 + Math.random() * 1.7, Math.cos(a) * kraft * 0.8], 0.34 + Math.random() * 0.26, 0.8 + Math.random() * 0.4, 0.82, 2.1, 1.7); } };
    this.en('poff', POFF, () => (moln(18, A + 0.35, 0.8, 1.9, z - 0.8), moln(12, A + 0.9, 0.35, 1, z - 0.6), [0, 1].forEach((i) => snoa(i))));
    this.en('duns', IGEN - 0.08, () => moln(8, A + 0.1, 0.7, 1.4, Z.landar));
    this.en('omkull', OMKULL, () => moln(10, A + 0.1, 0.7, 1.7, Z.igen - 0.5));
    this.rok.steg(dt);
  }

  /** Spelets kamera i en enda åkning: framför hyllan när gondolen kommer, med dem när de åker förbi, och runt till platsen bakom dem. */
  flyg(kam: THREE.PerspectiveCamera): Utsikt {
    const t = this.t, form = kam.aspect, fram = new V3(0, 0, -1).applyQuaternion(kam.quaternion), hemma = kam.position.toArray() as unknown as P3;
    const nycklar: Nyckel[] = [
      [-1, [-4.6, 5, 10.8], [1.9, 4.2, 23]], [0, [-4.6, 5.05, 10.7], [1.7, 4.4, 21.6]], [2.2, [-4.4, 5.15, 10.2], [0, 4.75, 17.9]], [3.3, [-4.4, 5.25, 8.6], [0, 4.55, 14.8]], [4.3, [-4.7, 5.5, 5.4], [0, 4.35, 9]], [5.1, [-4.8, 5.9, 3.8], [0, 4.45, 6.2]],
      [HEM, [-4.8, 6.5, 4.4], [0, 4.6, 5.5]], [HEM + 0.95, [-3.7, 9.4, 9], [0, 4.6, 3]], [SLUT, hemma, [hemma[0] + fram.x * 17.4, hemma[1] + fram.y * 17.4, hemma[2] + fram.z * 17.4]],
    ];
    // Medan de springer håller kameran blicken på dem båda.
    const [p, sikte] = akning(nycklar, t), [h0, h1] = this.v.hundar, m = blanda3(sikte, [(h0.x + h1.x) / 2, A + 0.6, (h0.z + h1.z) / 2 - 0.4], mjuk(t, POFF - 0.2, HEM + 0.3) * (1 - mjuk(t, HEM + 1, SLUT - 0.35))), bort = blanda(Math.max(1, 1.5 / form), 1, mjuk(t, HEM - 1, SLUT));
    kam.position.set(m[0] + (p[0] - m[0]) * bort, m[1] + (p[1] - m[1]) * bort, m[2] + (p[2] - m[2]) * bort);
    kam.fov = blanda(44, FOV, mjuk(t, 1.5, 6));
    kam.lookAt(...m);
    kam.updateProjectionMatrix();
    if (this.bana.g.visible) this.bana.bara(kam);
    const dx = m[0] - kam.position.x, dz = m[2] - kam.position.z, l = Math.hypot(dx, dz) || 1, ut = Math.min(11, l);
    return { x: kam.position.x + (dx / l) * ut, z: kam.position.z + (dz / l) * ut, riktning: dz / l, mer: 26 * (1 - mjuk(t, 3, HEM + 0.6)), hem: mjuk(t, HEM + 0.4, SLUT) };
  }

  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    // Det som hoppades över ska inte hända i efterhand.
    if (this.t - vid < 0.4) f();
  }
  private ljuden(t: number) {
    const liten = this.v.typer.findIndex((k) => k.storlek === 'liten'), stor = liten ? 0 : 1, borta = mjuk(t, 4, 6.5);
    runt('miljo-vind', 0.2);
    if (borta < 1) runt('surr', 0.07 * (1 - borta), 0.7);
    this.en('upp', 0.1, () => spela('svep', { styrka: 0.3, fart: 0.5 }));
    this.en('lucka', 1.4, () => spela('lucka', { styrka: 0.4 }) || ljud.duns(0.2, 'tra-duns'));
    this.en('ett', UT, () => (spela('rep-knak', { styrka: 0.3 }), spela('svep', { styrka: 0.3 })));
    this.en('ner', IGEN - 0.08, () => (pomf(1), spela('tass-sno', { styrka: 0.7, fart: 0.8 })));
    this.en('ner2', OMKULL, () => (pomf(1.3), spela('snoras', { styrka: 0.5, fart: 1.2, langd: 1.3 })));
    this.en('poffar', POFF, () => (pomf(1.7), spela('snoras', { styrka: 0.6, fart: 0.95 }), spela('studs', { styrka: 0.3, fart: 1.3, om: 0.1 })));
    this.en('loss', POFF + 0.12, () => (spela('svep', { styrka: 0.4, fart: 1.1 }), klart(0.45, 0, 0.09)));
    this.en('skaka', POFF + 0.42, () => spela('skaka', { styrka: 0.34, fart: 1.15 }));
    this.en('skall', SLUT - 1.15, () => (ljud.skall(true), this.skall(liten)));
    this.en('skall2', SLUT - 0.8, () => (ljud.skall(false), this.skall(stor)));
  }
}
