import * as THREE from 'three';
import { INST } from '../installningar';
import type { HundLage, Varld } from '../regler/varld';
import { RAKET } from '../varldar/manen';
import { slapp, slump } from './former';
import type { Bilden } from './kapitelvy';
import { akning, blanda, klam, mjuk, type Nyckel, type P3 } from './kameravag';
import { Sloja, tackt } from './kontor/slojan';
import { brus, ljud, tonen } from './ljud';
import { runt, spela } from './inspelat';
import { manen, raketen } from './manen';
import type { Varldsvy } from './varldsvy';
import type { Framkomst, Utsikt } from './vy';

const { sin, cos, PI, abs, max } = Math;
/** Fenorna tar mark, studsar två gånger i ultrarapid och står still. */
const MARK = 1.5, STUDS: [fran: number, tid: number, hojd: number][] = [[MARK, 0.98, 1.15], [MARK + 0.98, 0.58, 0.4]], STILL = MARK + 1.56;
/** Luckan öppnas, och hundarna svävar ut en i taget. */
const LUCKA = [STILL - 0.16, STILL + 0.3], UT = [STILL + 0.18, STILL + 1.02], SVAV = [1.42, 1.4];
/** Där de är innanför luckan: så långt från raketens mitt, och så högt upp. Den stora dyker ut, med benen utsträckta. */
const INNE = 0.25, TROSKEL = [1, 0.94];
const SLUT = 6;
/** Slöjan av stoft runt klippet: hur länge den stänger och öppnar, färgerna och hur fort den far förbi. */
export const STOFTET = { tid: [0.75, 0.7], upp: '#f1f1fa', ner: '#a9aac6', fart: 1.9 } as const;
const FOV = 36;

/** Frambenen rakt fram och bakbenen rakt bak, som när man dyker. */
export function dyker({ ben }: Pick<Bilden['hundar'][number]['f'], 'ben'>, k: number) {
  if (k > 0) for (const { m, fram, sida } of ben) m.rotation.x = blanda(m.rotation.x, fram > 0 ? -1.75 : 1.6, k), m.rotation.z = blanda(m.rotation.z, sida * 0.08, k);
}

/**
 * Slutet på raketresan, i kapitlets egen värld. Raketen kommer ner med fenorna före, studsar två gånger i ett moln av stoft och öppnar luckan.
 * Hundarna svävar ut och landar mjukt där kapitlet börjar, och kameran glider in bakom dem. Raketen står kvar.
 */
export class Landningen implements Framkomst {
  t = 0;
  fore: HundLage[];
  private start: HundLage[];
  private gjort = new Set<string>();
  private rok = 0;
  /** Stoftet som raketen blåser upp när den bromsar. Det täcker bilden medan den målade månen byts mot kapitlets mark. */
  private stoft = new Sloja();
  private rot: THREE.Object3D | undefined;
  /** Ringarna under hundarna syns först när de har landat, och de dyker ut genom luckan. */
  private ringar = (bild: Bilden) => bild.hundar.forEach((h, i) => {
    h.m.visible = this.t >= UT[i] + SVAV[i];
    h.hallning = { ...h.hallning, ligger: this.hukar(i) };
    dyker(h.f, this.hukar(i));
  });
  constructor(private v: Varld, private vy: Pick<Varldsvy, 'film' | 'uppdatera'>, private stot: (kraft: number) => void = () => {}) {
    this.start = v.hundar.map((h) => ({ ...h }));
    this.fore = this.start;
    vy.film = true;
    this.man?.efter.push(this.ringar);
    this.rot = (vy as Varldsvy).rot;
    this.rot?.add(this.stoft.m);
    this.steg(0);
  }
  private get man() {
    return manen(this.vy as Varldsvy) as ReturnType<typeof manen> | undefined;
  }
  get skylt() {
    return this.t >= SLUT - 0.9;
  }
  get slut() {
    return this.t >= SLUT;
  }
  /** Direkt till när de svävar ut, eller ända till slutet. */
  hoppa(helt = false) {
    this.t = helt ? SLUT : max(this.t, UT[0] - 0.1);
    this.steg(0);
  }
  private get raket() {
    return raketen(this.vy as Varldsvy) as ReturnType<typeof raketen> | undefined;
  }
  stang() {
    this.v.hundar.forEach((h, i) => Object.assign(h, this.start[i]));
    this.raket?.g.position.set(RAKET.x, 0, RAKET.z);
    this.raket?.rita(0, { oppen: 1 });
    const { man } = this;
    this.rot?.remove(this.stoft.m);
    slapp(this.stoft.m);
    if (man) man.efter = man.efter.filter((f) => f !== this.ringar);
    this.vy.film = false;
  }
  /** Hur högt fenorna är över marken. */
  hojd(t: number) {
    const s = STUDS.find(([a, tid]) => t >= a && t < a + tid);
    if (s) { const f = (t - s[0]) / s[1]; return s[2] * 4 * f * (1 - f); }
    return t < MARK ? 21 * (1 - t / MARK) ** 1.5 + 1.2 * (1 - t / MARK) : 0;
  }
  steg(dt: number) {
    const t = (this.t += dt), { raket } = this, y = this.hojd(t), stoft = this.man?.stoft;
    if (raket) {
      const tryck = [MARK, ...STUDS.map(([a, tid]) => a + tid)].reduce((s, vid, i) => (t > vid ? s + [0.75, 0.5, 0.26][i] * Math.exp(-(t - vid) * 7) * cos((t - vid) * 15) : s), 0);
      raket.g.position.set(RAKET.x, y, RAKET.z);
      raket.rita(t, { oppen: mjuk(t, LUCKA[0], LUCKA[1]) - (t > LUCKA[1] ? Math.exp(-(t - LUCKA[1]) * 9) * abs(sin((t - LUCKA[1]) * 14)) * 0.07 : 0), eld: 0.95 * (1 - mjuk(t, MARK - 0.12, MARK + 0.05)), tryck: tryck - 0.2 * mjuk(t, MARK + 0.05, MARK + 0.3) * (y > 0.1 ? 1 : 0), skak: 0.5 * (1 - mjuk(t, MARK - 0.1, MARK)) });
    }
    // Elden blåser upp stoftet innan fenorna når marken.
    this.rok -= dt;
    if (stoft && t > 0.7 && t < MARK && this.rok <= 0) {
      this.rok = 0.03;
      const n = Math.floor(t * 997), a = slump(n, 1) * 2 * PI;
      stoft.puff(new THREE.Vector3(RAKET.x + sin(a) * 0.8, 0.2, RAKET.z + cos(a) * 0.8), [sin(a) * 4.6, 0.7 + slump(n, 2), cos(a) * 4.6], 0.5 + slump(n, 3) * 0.4, 1.5, '#dfe2f2');
    }
    [MARK, ...STUDS.map(([a, tid]) => a + tid)].forEach((vid, i) => this.en(`mark${i}`, vid, () => {
      const kraft = [1, 0.6, 0.36][i];
      stoft?.krans(RAKET.x, 0, RAKET.z, 16 - i * 4, 1, 4.4 * kraft + 0.6, 0.42 + 0.5 * kraft, 2.3 - i * 0.3);
      this.stot(kraft * 0.8);
      ljud.duns(0.75 * kraft);
      spela('snoras', { styrka: 0.5 * kraft, nr: 1, fran: 0.88, fart: 0.7, dovt: 900 });
      brus(0.7, 480, 0.4 * kraft);
      tonen(96, 40, 0.4, { typ: 'sine', styrka: 0.34 * kraft });
    }));
    this.hundarna(t, dt);
    // Motorn går tills fenorna når marken.
    if (t < MARK) runt('raket', 0.3, 0.8) || this.en('broms', 0.05, () => (brus(1.4, 620, 0.42), ljud.mullra(1.3, 0.7)));
    this.en('gnissel', LUCKA[0], () => (spela('anga', { styrka: 0.2, fart: 0.9, dovt: 2200 }), spela('gnissel', { styrka: 0.34, fart: 0.85, dovt: 1500 })));
    this.en('lucka', LUCKA[1], () => (ljud.duns(0.32), brus(0.2, 500, 0.2)));
    UT.forEach((s, i) => (this.en(`ut${i}`, s, () => (spela('svep', { styrka: 0.2, fart: i ? 0.55 : 0.75, dovt: 2000 }), tonen(i ? 262 : 392, i ? 494 : 740, 0.7, { typ: 'sine', styrka: 0.1 }))), this.en(`ner${i}`, s + SVAV[i], () => (ljud.duns(i ? 0.24 : 0.16), brus(0.3, 460, 0.16)))));
  }
  /** Hur mycket en hund hukar och sträcker ut sig, 0–1. */
  hukar(i: number) {
    const f = (this.t - UT[i]) / SVAV[i];
    return mjuk(this.t, UT[i] - 0.2, UT[i] - 0.05) * (1 - mjuk(f, 0.2, 0.36));
  }
  private hundarna(t: number, dt: number) {
    const simmar = (this.v.egna as { simmar?: boolean[] } | null)?.simmar, [sx, sz] = [sin(RAKET.vinkel), cos(RAKET.vinkel)], y0 = this.hojd(t), kast = (this.hojd(t + 0.02) - y0) / 0.02;
    this.fore = this.v.hundar.map((h, i) => {
      const forr = { ...h }, hem = this.start[i], u = klam((t - UT[i]) / SVAV[i]), steg = max(dt, 1e-3), ute = t >= UT[i], ner = u >= 1;
      let x: number, y: number, z: number, vinkel: number;
      if (!ute) {
        // De tittar ut genom fönstret medan raketen studsar, och flyter upp och ner där inne. Sedan går de ner till luckan.
        const ner_ = mjuk(t, UT[i] - 0.5, UT[i] - 0.05), sida = (i ? 0.17 : -0.2) * (1 - ner_), in_ = blanda(i ? 0.02 : 0.3, INNE, ner_), fonster = 2.64 - (i ? 1.05 : 0.86) - klam(kast * 0.09, -0.16, 0.16);
        [x, y, z] = [RAKET.x + sx * in_ + sz * sida, blanda(fonster, TROSKEL[i], ner_) + y0, RAKET.z + sz * in_ - sx * sida];
        vinkel = RAKET.vinkel + (i ? -0.12 : 0.16) * (1 - ner_);
      } else {
        // Först rakt ut genom luckan. Där utanför tar de sats, svävar i en båge och svänger in mot sin plats.
        const f = u * (1.3 - 0.3 * u), [ax, az] = [RAKET.x + sx * INNE, RAKET.z + sz * INNE], [cx, cz] = [RAKET.x + sx * 2.9, RAKET.z + sz * 2.9], T = SVAV[i], sats = (q: number) => q * q / (q + 0.1), q = max(0, u - 0.2) * T, hel = 0.8 * T;
        x = (1 - f) ** 2 * ax + 2 * f * (1 - f) * cx + f * f * hem.x;
        z = (1 - f) ** 2 * az + 2 * f * (1 - f) * cz + f * f * hem.z;
        y = max(hem.y, TROSKEL[i] + ((4.4 * hel * hel + hem.y - TROSKEL[i]) / sats(hel)) * sats(q) - 4.4 * q * q);
        const langs = Math.atan2((1 - f) * (cx - ax) + f * (hem.x - cx), (1 - f) * (cz - az) + f * (hem.z - cz));
        vinkel = langs + Math.atan2(sin(hem.vinkel - langs), cos(hem.vinkel - langs)) * mjuk(f, 0.4, 1);
      }
      Object.assign(h, { ombord: ute ? '' : 'film', paMarken: ner, x, y, z, vx: ute && !ner ? (x - forr.x) / steg : 0, vy: ute && !ner ? (y - forr.y) / steg : 0, vz: ute && !ner ? (z - forr.z) / steg : 0, vinkel });
      if (simmar) simmar[i] = ute && u > 0.3 && u < 0.9;
      return { ...forr, vinkel: dt ? h.vinkel - (Math.atan2(sin(h.vinkel - forr.vinkel), cos(h.vinkel - forr.vinkel)) * INST.steg) / dt : h.vinkel };
    });
  }
  /** Kameran börjar rakt ovanför raketen, sveper ner till marken och glider in bakom hundarna. */
  flyg(kam: THREE.PerspectiveCamera): Utsikt {
    const t = this.t, form = kam.aspect, fram = new THREE.Vector3(0, 0, -1).applyQuaternion(kam.quaternion), hemma = kam.position.toArray() as unknown as P3, { x, z } = RAKET, y = this.hojd(t);
    const nycklar: Nyckel[] = [
      [-1, [x + 0.2, 60, z + 1.6], [x, 18, z]], [0, [x + 0.5, 42, z + 2.6], [x, y + 2, z]], [0.55, [x + 3.4, 24, z + 7.5], [x + 0.1, y + 1.6, z]], [1.05, [x + 6, 8.2, z + 10.6], [x + 0.4, 3.4, z]], [MARK, [x + 6.4, 2.6, z + 9.8], [x + 0.7, 2.1, z]],
      [STILL, [x + 6.9, 2, z + 9.7], [x + 1.6, 2, z]], [STILL + 1.2, [x + 6.6, 2.6, z + 11.4], [x + 3, 1.9, z]], [SLUT, hemma, [hemma[0] + fram.x * 17.4, hemma[1] + fram.y * 17.4, hemma[2] + fram.z * 17.4]],
    ];
    const [p, m] = akning(nycklar, t), bort = blanda(max(1, 1.5 / form), 1, mjuk(t, STILL + 1, SLUT));
    kam.position.set(m[0] + (p[0] - m[0]) * bort, m[1] + (p[1] - m[1]) * bort, m[2] + (p[2] - m[2]) * bort);
    kam.fov = blanda(42, FOV, mjuk(t, 0, 1.4));
    kam.lookAt(...m);
    this.stoft.rita(tackt(t, 0, ...STOFTET.tid), STOFTET.upp, STOFTET.ner, form, STOFTET.fart * (t + 10));
    const dx = m[0] - kam.position.x, dz = m[2] - kam.position.z, l = Math.hypot(dx, dz) || 1, ut = Math.min(13, l);
    return { x: kam.position.x + (dx / l) * ut, z: kam.position.z + (dz / l) * ut, riktning: dz / l, mer: 30 * (1 - mjuk(t, 0.5, 1.5)) + 6 * (1 - mjuk(t, STILL + 1, SLUT)), hem: mjuk(t, STILL + 1.2, SLUT) };
  }
  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    // Det som hoppades över ska inte hända i efterhand.
    if (this.t - vid < 0.4) f();
  }
}
