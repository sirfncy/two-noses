import * as THREE from 'three';
import { INST } from '../installningar';
import { BAKAXEL, LED, SKAR, vrid, type MaskinLage } from '../regler/maskiner';
import type { HundLage, Varld } from '../regler/varld';
import { boll, ihop, pa, piller, sak, utanSkugga } from './former';
import { akning, blanda, blanda3, klam, mjuk, type Nyckel, type P3 } from './kameravag';
import { ljud } from './ljud';
import type { Varldsvy } from './varldsvy';
import type { Flygtur, Utsikt } from './vy';

/** Traktorn kör så här fort och bromsar så här länge, i m/s och sekunder. */
const FART = 8.2, BROMS = 2.1;
/** När det händer, i sekunder: traktorn stannar vid vattentanken, somnar och tappar plogen, och de hoppar av, den lilla först. */
const STANNAR = 6.3, SOMNAR = 7, LOSS = 7.2, AV = [7.55, 7.85], HOPP = 0.62;
/** Kameran är framme vid det torra diket, åker tillbaka och landar bakom hundarna. */
const DIKET = 10.7, HEM = 12.1, SLUT = 15;
/** Där de sitter på traktorn och där de landar när de hoppar av, i traktorns egna mått: höger, upp och framåt. Först den lilla. */
const SATE: P3[] = [[-0.24, 3.03, 1.42], [0, 2.86, -1.42]], NER: P3[] = [[-3.6, 0, 2.7], [-3.9, 0, -0.7]];
const FOV = 36;

/** En not, som husses vissling när den syns. */
export const notform = () => sak(ihop([pa(boll(0.2, '#fff3d0', 12), 0, 0, 0, [0, 0, 0.35], [1.25, 0.85, 0.6]), pa(piller(0.045, 0.72, '#fff3d0'), 0.2, 0.42, 0), pa(piller(0.055, 0.24, '#fff3d0'), 0.32, 0.72, 0, [0, 0, -0.9])]), 0.045);

/**
 * Slutet på resan till Traktoråkern, i kapitlets egen värld. Traktorn kör in längs grusvägen med hundarna och plogen, hostar till vid vattentanken och somnar.
 * Hundarna springer till sin plats medan kameran visar vart vattnet ska: det torra diket, där flotten ligger på botten.
 * Sedan åker den tillbaka längs kritstrecken och landar bakom hundarna. Då är allt precis som när kapitlet börjar.
 */
export class Ankomst implements Flygtur {
  t = 0;
  /** Hundarna i förra bilden, så att de lutar sig in i svängarna. */
  fore: HundLage[];
  private q: MaskinLage;
  private hem;
  private start: HundLage[];
  private vag: THREE.CatmullRomCurve3;
  private kort = 0;
  private slap: [number, number] = [0, 0];
  private slang = 0;
  private springer: { k: THREE.CatmullRomCurve3; tid: number }[] = [];
  private noter = [0, 1, 2].map(() => utanSkugga(notform()));
  private gjort = new Set<string>();

  constructor(private v: Varld, private vy: Pick<Varldsvy, 'film' | 'puff' | 'rot' | 'uppdatera'>, private skall: (hund: number) => void = () => {}) {
    const q = (this.q = v.maskiner[0]);
    this.hem = { x: q.x, z: q.z, vinkel: q.vinkel };
    this.start = v.hundar.map((h) => ({ ...h }));
    this.fore = this.start;
    // Bakaxelns väg: längs grusvägen, ut på stubben och runt till vattentanken.
    const [bx, bz] = q.nos(-BAKAXEL), [fx, fz] = q.nos(-BAKAXEL - 2.4);
    this.vag = new THREE.CatmullRomCurve3([[0, 60], [0, 34], [0, 20], [0, 9], [-1, 2.4], [-3.4, -2.6], [-6.3, -6.6], [-8.1, -9.8], [-7.9, -12.4], [fx, fz - 0.1], [bx, bz]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    this.vag.arcLengthDivisions = 900;
    this.kort = this.strackan(0);
    // Från traktorn till sin plats, utan att gå i lerpölen eller jordhögen.
    this.springer = v.hundar.map((h, i) => { const [x, , z] = this.ut(NER[this.nr(i)], this.hem), k = new THREE.CatmullRomCurve3([[x, z], [(x + h.x) / 2 + 0.6, (z + h.z) / 2], [h.x, h.z]].map(([a, b]) => new THREE.Vector3(a, 0, b))); return { k, tid: k.getLength() / 6.6 }; });
    this.noter.forEach((n) => ((n.visible = false), vy.rot.add(n)));
    vy.film = true;
    // Låt traktorn vakna innan den syns.
    this.steg(0);
    for (let n = 0; n < 50; n++) vy.uppdatera.forEach((f) => f(n / 60, 1 / 60));
  }

  /** Ordningen på platserna: den lilla först. */
  private nr = (i: number) => (this.v.typer[i].storlek === 'liten' ? 0 : 1);
  /** En punkt i traktorns egna mått, ute i världen. */
  private ut([x, y, z]: P3, q: { x: number; z: number; vinkel: number }): P3 {
    const s = Math.sin(q.vinkel), c = Math.cos(q.vinkel);
    return [q.x + x * c + z * s, y, q.z - x * s + z * c];
  }
  private strackan(t: number) {
    const kvar = Math.max(0, STANNAR - t), b = Math.min(kvar, BROMS);
    return this.vag.getLength() - FART * (kvar - b) - (FART * b * b) / (2 * BROMS);
  }

  /** Nästa kapitels skylt landar medan kameran glider fram till sin plats. */
  get skylt() {
    return this.t >= SLUT - 0.9;
  }
  get slut() {
    return this.t >= SLUT;
  }
  /** Direkt till det torra diket, eller ända till slutet. */
  hoppa(helt = false) {
    this.t = helt ? SLUT : Math.max(this.t, HEM - 0.7);
    this.steg(0);
  }
  /** Allt läggs tillbaka precis som det var. */
  stang() {
    const { q } = this;
    Object.assign(q, this.hem, { plogvinkel: this.hem.vinkel, igang: false, kopplad: false, fart: 0 });
    q.minns();
    this.v.hundar.forEach((h, i) => Object.assign(h, this.start[i]));
    this.noter.forEach((n) => n.removeFromParent());
    this.vy.film = false;
  }

  steg(dt: number) {
    this.t += dt;
    this.traktorn(this.t);
    this.hundarna(this.t, dt);
    // Ringarna får komma fram först när kameran är vid diket.
    this.vy.film = this.t < DIKET;
    this.noter.forEach((n, i) => {
      const f = klam((this.t - DIKET - 0.1 - i * 0.24) / 1.8);
      n.visible = f > 0 && f < 1;
      n.position.set(1.2 + i * 1.1 - f * 1.6 + Math.sin(this.t * 2.4 + i) * 0.16, 0.5 + Math.sin(f * 2.4) * 1.1 + Math.sin(this.t * 5 + i * 2) * 0.12, blanda(-66, -56.5, f));
      n.rotation.z = Math.sin(this.t * 4 + i) * 0.22;
      n.scale.setScalar(1.5 * mjuk(f, 0, 0.14) * (1 - mjuk(f, 0.8, 1)) + 0.001);
    });
    this.ljuden();
  }

  private traktorn(t: number) {
    const { q, vag, hem } = this, s = this.strackan(t), u = klam(s / vag.getLength()), p = vag.getPointAt(u), r = vag.getTangentAt(u);
    q.vinkel = t < STANNAR ? Math.atan2(r.x, r.z) : hem.vinkel;
    q.x = p.x + Math.sin(q.vinkel) * BAKAXEL;
    q.z = p.z + Math.cos(q.vinkel) * BAKAXEL;
    q.fart = (FART * klam(STANNAR - t, 0, BROMS)) / BROMS;
    q.rullat += s - this.kort;
    this.kort = s;
    // Plogen hänger efter i leden, och när den har lossnat står den still.
    const [lx, lz] = q.nos(-LED);
    if (t < LOSS) {
      const [sx, sz] = this.slap;
      q.plogvinkel = q.vinkel + (sx || sz ? klam(vrid(Math.atan2(lx - sx, lz - sz), q.vinkel), -1, 1) : 0);
      this.slap = [lx - Math.sin(q.plogvinkel) * SKAR, lz - Math.cos(q.plogvinkel) * SKAR];
      this.slang = vrid(q.plogvinkel, q.vinkel);
    } else q.plogvinkel = q.vinkel + this.slang * (1 - mjuk(t, LOSS, LOSS + 0.35));
    q.igang = t < SOMNAR;
    q.kopplad = t < LOSS;
    q.minns();
  }

  private hundarna(t: number, dt: number) {
    const { q } = this;
    this.fore = this.v.hundar.map((h, i) => {
      const n = this.nr(i), forr = { ...h }, hem = this.start[i], av = AV[n], f = (t - av) / HOPP, { k, tid } = this.springer[i], kvar = av + HOPP + tid - t;
      const satt = (x: number, y: number, z: number, vinkel: number, o: Partial<HundLage> = {}) => {
        const steg = Math.max(dt, 1e-3), pa = !!o.ombord;
        Object.assign(h, { ombord: '', paMarken: !pa, vx: pa ? 0 : (x - forr.x) / steg, vz: pa ? 0 : (z - forr.z) / steg, vy: pa ? 0 : (y - forr.y) / steg, x, y, z, vinkel }, o);
      };
      if (f < 0) {
        // Uppe på traktorn: de följer med i guppet.
        const [x, y, z] = this.ut(SATE[n], q);
        satt(x, y + Math.abs(Math.sin(q.rullat * 1.7)) * 0.05 * Math.min(1, q.fart / INST.maskin.fart), z, q.vinkel, { ombord: 'film' });
      } else if (f < 1) {
        const [x, y, z] = blanda3(this.ut(SATE[n], q), this.ut(NER[n], q), f), ner = k.getTangentAt(0);
        satt(x, y + 4 * (n ? 1.75 : 1.2) * f * (1 - f), z, q.vinkel + vrid(Math.atan2(ner.x, ner.z), q.vinkel) * mjuk(f, 0, 0.8), { paMarken: false });
      } else if (kvar > 0) {
        const u = 1 - kvar / tid, p = k.getPointAt(u), r = k.getTangentAt(u);
        satt(p.x, hem.y, p.z, Math.atan2(r.x, r.z));
      } else {
        // Framme: vänd nosen åt det håll de ska.
        const r = k.getTangentAt(1), fran = Math.atan2(r.x, r.z);
        satt(hem.x, hem.y, hem.z, fran + vrid(hem.vinkel, fran) * mjuk(-kvar, 0, 0.4));
      }
      return { ...forr, vinkel: dt ? h.vinkel - (vrid(h.vinkel, forr.vinkel) * INST.steg) / dt : h.vinkel };
    });
  }

  /** Spelets kamera i en enda åkning: med traktorn in över åkern, bort till diket och tillbaka till platsen bakom hundarna. */
  flyg(kam: THREE.PerspectiveCamera): Utsikt {
    const t = this.t, { q } = this, form = kam.aspect, fram = new THREE.Vector3(0, 0, -1).applyQuaternion(kam.quaternion), hemma = kam.position.toArray() as unknown as P3;
    const nycklar: Nyckel[] = [
      [-1, [5.4, 1.4, 18], [0, 2, 30]], [0, [5.8, 1.5, 13.2], [0, 2, 24]], [1.5, [6.9, 1.9, 6.4], [0, 2, 12]], [2.6, [6.7, 2.7, 2.8], [-1, 2, 2]], [3.7, [5.2, 4.1, 0.6], [-4, 1.6, -7]], [5, [2, 5.3, -1.6], [-5.6, 1.4, -13]],
      [STANNAR, [-1.8, 5.1, -2.7], [-5.6, 1.5, -14.8]], [8.1, [-1.2, 5.2, -3], [-5, 1.4, -15]], [9.2, [1.8, 8, -18], [-1.6, 0.2, -36]], [DIKET, [1, 4, -46.4], [-0.8, -0.8, -59.6]],
      [HEM, [0.8, 3.9, -46.9], [-0.7, -0.8, -59.8]], [HEM + 1.35, [1.6, 8.6, -17], [-2.2, 0, -33]], [SLUT, hemma, [hemma[0] + fram.x * 17.4, hemma[1] + fram.y * 17.4, hemma[2] + fram.z * 17.4]],
    ];
    const [p, sikte] = akning(nycklar, t);
    // Så länge traktorn kör håller kameran blicken på den.
    const m = blanda3([q.x + Math.sin(q.vinkel) * 0.7, 2.2, q.z + Math.cos(q.vinkel) * 0.7], sikte, mjuk(t, 4.4, 6.2));
    // På en smal skärm backar kameran från det den tittar på. Spelets egen plats räknar redan med det.
    const bort = blanda(Math.max(1, 1.5 / form), 1, mjuk(t, HEM, SLUT)), skak = 0.012 * klam(q.fart / FART);
    kam.position.set(m[0] + (p[0] - m[0]) * bort, m[1] + (p[1] - m[1]) * bort + Math.sin(t * 43) * skak, m[2] + (p[2] - m[2]) * bort);
    kam.fov = blanda(40, FOV, mjuk(t, 2, 5));
    kam.lookAt(...m);
    // Ljuset och det som ritas följer bilden, inte hundarna.
    const dx = m[0] - kam.position.x, dz = m[2] - kam.position.z, l = Math.hypot(dx, dz) || 1, ut = Math.min(13, l);
    return { x: kam.position.x + (dx / l) * ut, z: kam.position.z + (dz / l) * ut, riktning: dz / l, mer: 9 * (1 - mjuk(t, 8.4, 10)) + 9 * mjuk(t, HEM, HEM + 1) * (1 - mjuk(t, HEM + 1.2, SLUT)), hem: mjuk(t, HEM + 0.6, SLUT) };
  }

  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    // Det som hoppades över ska inte låta i efterhand.
    if (this.t - vid < 0.4) f();
  }
  private ljuden() {
    const { q, vy } = this, liten = this.v.typer.findIndex((k) => k.storlek === 'liten'), stor = liten ? 0 : 1;
    this.en('tut', 0.2, () => ljud.tuta());
    this.en('skall', 1, () => (ljud.skall(true), this.skall(liten)));
    this.en('skall2', 1.75, () => (ljud.skall(false), this.skall(stor)));
    this.en('host', STANNAR - 0.1, () => ljud.host());
    this.en('host2', STANNAR + 0.3, () => ljud.host(0.8));
    this.en('snark', SOMNAR + 0.1, () => ljud.mullra(0.9, 0.5));
    // Kådan släpper och plogen slår i marken.
    this.en('loss', LOSS + 0.14, () => {
      const [x, z] = q.bakom(SKAR + 0.4);
      ljud.duns(0.85);
      vy.puff(x, 0.3, z, '#d9b27a', 16, 3.6);
    });
    AV.forEach((s, n) => this.en(`ner${n}`, s + HOPP, () => {
      const h = this.v.hundar[n ? stor : liten];
      ljud.duns(n ? 0.36 : 0.22);
      vy.puff(h.x, 0.2, h.z, '#e6cf9c', 5, 2);
    }));
    [8.5, 8.68, 8.86, 9.04, 9.22].forEach((s) => this.en(`tass${s}`, s, ljud.steg));
    this.en('anka', DIKET - 0.5, () => ljud.kvack(2));
    this.en('vissling', DIKET + 0.05, () => ljud.vissling(0, 1.3));
  }
}
