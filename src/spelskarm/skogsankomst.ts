import * as THREE from 'three';
import { INST } from '../installningar';
import { vrid } from '../regler/maskiner';
import type { HundLage, Varld } from '../regler/varld';
import { farga, ihop, kantad, malat, ror, sak, slump, svarv, utanSkugga } from './former';
import { akning, blanda, klam, mjuk, type Nyckel, type P3 } from './kameravag';
import { spela } from './inspelat';
import { ljud, tonen } from './ljud';
import { braken, nattstam, type G } from './skogsform';
import { Rok } from './rok';
import { ihopLys, Klunga, LJUS, ljusfront, skenet, type Kalla, type Plats } from './skogsljus';
import { glas, hoar } from './skogsljud';
import { skogsfarg } from './skogsmark';
import { svampform } from './svampar';
import type { Varldsvy } from './varldsvy';
import type { Framkomst, Utsikt } from './vy';

const P = Math.PI;
/** När det händer, i sekunder: en kvist knäcks, den stora gömmer sig bakom den lilla, som skäller till, och den stora vågar sig fram. Sedan springer de efter ljuset. */
const KNAK = 1.55, GOMMER = KNAK + 0.4, SKALL = 2.95, FRAM = 3.75, SPRINGER = 5.2, SLUT = 11.3;
/** De springer så här fort, i m/s, och är framme hit bort från starten när scenen hoppas över. */
const FART = 7.1, HOPPA_TILL = SLUT - 3.3;
const FOV = 36;
/** Stammen som kameran kommer fram bakom. Den är mörk som den stora boken är i förra bilden, så att bytet inte syns. */
export const SKUGGAN = new THREE.MeshBasicMaterial({ color: '#13263a', fog: false });
const STAMMEN = { x: 3.9, z: 28.6 };

/** De stora svamparna längs stigen: var de står, hur stora de är och när de tänds. Den första tänds av skallet, och sedan går det fortare och fortare. */
const STORA: [x: number, z: number, s: number, tid: number, ton: number][] = [
  [1.72, 29.75, 1.05, SKALL + 0.12, 5], [-1.75, 29.5, 0.9, 3.85, 7], [-1.95, 26.4, 1.1, 4.4, 8], [1.7, 24.2, 0.85, 4.78, 10], [-1.75, 21.9, 1, 5.08, 9], [1.85, 19.4, 1.1, 5.36, 10], [-1.7, 17.2, 0.85, 5.62, 12], [1.75, 14.9, 1, 5.86, 13],
];
/** Så här fort springer ljuset vidare genom kapitlets egen skog. */
const LJUSFART = 12.5;

const kurva = (...p: P3[]) => new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)), false, 'centripetal');
/** En bit av hundens väg: med `smyg` hukar den sig, med `hopp` studsar den till, och med `rakt` tittar den in i skogen hela tiden. */
interface Bit { fran: number; till: number; k: THREE.CatmullRomCurve3; smyg: number; hopp?: number; rakt?: boolean }

/** Skogen bakom starten, som bara finns så länge scenen spelas. */
export const TRAD: { x: number; z: number; r: number }[] = [{ x: -5.7, z: 29, r: 0.82 }];
for (let z = 13.6, n = 0; z < 56; z += 4.3) for (const s of [-1, 1]) for (const rad of [0, 1, 2]) {
  const i = n++, r = 0.44 + slump(i, 1) * 0.42 + rad * 0.1, x = s * ([4.6, 8.6, 14][rad] + slump(i, 2) * [2.2, 3.6, 5][rad]), pz = z + (s > 0 ? 2 : 0) + slump(i, 3) * 2.8;
  // Där kameran åker är det fritt, och strax bakom starten syns de inte i spelet.
  if (Math.hypot(x - TRAD[0].x, pz - TRAD[0].z) < 2.4 || (Math.hypot(x - STAMMEN.x, pz - STAMMEN.z) < 4.4 || Math.hypot(x - 4.6, pz - 26.4) < 3) || (pz < 16 && Math.abs(x) < 6)) continue;
  TRAD.push({ x, z: pz, r });
}

/**
 * Slutet på resan till Lysande bokskogen, i kapitlets egen värld. Hundarna smyger mellan stammarna i mörkret. En kvist knäcks, och den stora gömmer sig bakom den lilla.
 * Den lilla skäller till, och då tänds en svamp. Sedan en till, och en till, längre och längre in. Hundarna springer efter ljuset till platsen där kapitlet börjar.
 */
export class Skogsankomst implements Framkomst {
  t = 0;
  /** Hundarna i förra bilden, så att de lutar sig in i svängarna. */
  fore: HundLage[];
  private start: HundLage[];
  private vagar: Bit[][];
  private g = new THREE.Group();
  private stora: Klunga;
  private sma: Klunga;
  private tider: number[];
  private smatider: number[];
  private kallor: Kalla[] = [];
  private gjort = new Set<string>();
  private rok = new Rok();
  private kvist: THREE.Object3D[] = [];
  /** Hur långt kameran har kommit. Det som är bakom den ritas inte. */
  private kamera = 40;

  constructor(private v: Varld, private vy: Pick<Varldsvy, 'film' | 'puff' | 'rot' | 'uppdatera'>, private skall: (hund: number) => void = () => {}) {
    this.start = v.hundar.map((h) => ({ ...h }));
    this.fore = this.start;
    const liten = this.start[this.vem(0)], stor = this.start[this.vem(1)], bit = (fran: number, till: number, smyg: number, p: P3[], o: Partial<Bit> = {}): Bit => ({ fran, till, k: kurva(...p), smyg, ...o }), E: P3 = [-0.18, 0, 31.2], K: P3 = [0.78, 0, 32.2], BAKOM: P3 = [-0.12, 0, 32.32], BREDVID: P3 = [0.74, 0, 31.5];
    const hem = (fran: P3, h: HundLage, s: number): P3[] => [fran, [fran[0] * 0.5, 0, fran[2] - 4], [s * 0.45, 0, 20], [s * 0.5, 0, 9], [blanda(s * 0.5, h.x, 0.6), 0, h.z + 2.6], [h.x, 0, h.z]];
    const springer = (fran: number, p: P3[]) => { const k = kurva(...p); return { fran, till: fran + k.getLength() / FART + 0.45, k, smyg: 0 }; };
    this.vagar = [
      [bit(-1, KNAK + 0.02, 1.4, [[-0.1, 0, 34.6], [-0.25, 0, 32.8], E]), bit(KNAK + 0.04, KNAK + 0.28, 0.5, [E, [E[0], 0, E[2] - 0.05]], { hopp: 0.14, rakt: true }), springer(SPRINGER, hem([E[0], 0, E[2] - 0.05], liten, -1))],
      [
        bit(-1, KNAK, 1.4, [[0.95, 0, 35.8], [0.9, 0, 33.9], K]), bit(KNAK, KNAK + 0.32, 0.2, [K, [K[0] + 0.02, 0, K[2] + 0.12]], { hopp: 0.34, rakt: true }), bit(GOMMER, GOMMER + 0.45, 1, [[K[0] + 0.02, 0, K[2] + 0.12], [0.45, 0, 32.62], BAKOM], { rakt: true }),
        bit(FRAM, FRAM + 0.75, 0.3, [BAKOM, [0.32, 0, 32.35], BREDVID], { rakt: true }), springer(SPRINGER + 0.16, hem(BREDVID, stor, 1)),
      ],
    ];
    const n = this.svamparna();
    [this.stora, this.sma, this.tider, this.smatider] = n;
    this.skogen();
    vy.rot.add(this.g);
    vy.film = true;
    ljusfront.z = 60;
    ljusfront.skumt = 1;
    this.steg(0);
    // Låt allt hinna somna innan det syns.
    for (let k = 0; k < 40; k++) vy.uppdatera.forEach((f) => f(k / 60, 1 / 60));
  }

  /** Vilken hund som är den lilla (0) och den stora (1). */
  private vem = (n: number) => this.v.typer.findIndex((k) => (k.storlek === 'liten') === !n);

  private skogen() {
    // I tre bitar, så att det som kameran har passerat slipper ritas.
    const bitar: G[][] = [[], [], []], ris: G[] = [];
    TRAD.forEach(({ x, z, r }, i) => {
      const nara = Math.abs(x) < 7.4 && z > 16 && z < 44;
      bitar[z < 23 ? 0 : z < 34 ? 1 : 2].push(...nattstam(13, r, i * 3 + 1, { fin: nara ? 1 : 0.5, rotter: nara ? 5 : 0 }).map((q) => q.translate(x, 0, z)));
      if (Math.abs(x) < 9 && i % 2) for (let k = 0; k < 4; k++) ris.push(braken(0.75 + slump(i, k) * 0.5, i + k, { par: 5, boj: 1.4, start: 0.36, bred: 0.44, farg: ['#4fae8a', '#6cc79c', '#a9e6b4'] }).rotateY(k * 1.6 + i).translate(x - Math.sign(x) * (r + 0.35), 0, z + 0.4));
    });
    // Marken fortsätter bakåt, in under träden.
    const golv = new THREE.Mesh(farga(new THREE.PlaneGeometry(92, 50).rotateX(-P / 2).translate(0, -0.006, 65), '#fff'), skogsfarg), stam = new THREE.Mesh(svarv([[2.35, 0], [1.9, 0.16], [1.62, 0.5], [1.52, 1.1], [1.48, 2.4], [1.36, 7], [1.2, 14]], '#fff', 30), SKUGGAN);
    golv.receiveShadow = true;
    stam.position.set(STAMMEN.x, 0, STAMMEN.z);
    this.g.add(golv, stam, ...bitar.map((g) => utanSkugga(sak(ihop(g), 0.04))), utanSkugga(sak(ihop(ris), 0.014, malat)), this.rok.m);
    // Kvisten som den stora råkar trampa på.
    for (const s of [-1, 1]) {
      const k = sak(ihop([kantad(ror([[0, 0, 0], [0.2, 0.03, 0.02 * s], [0.46, 0.01, -0.03]].map(([x, y, z]): [number, number, number] => [x * s, y, z]), 0.035, '#a88468', 6, 6), 1), kantad(ror([[0.24 * s, 0.02, 0], [0.33 * s, 0.09, 0.1]], 0.02, '#a88468', 3, 5), 0.6)]), 0.018);
      k.position.set(0.8, 0.05, 31.72);
      this.kvist.push(k);
      this.g.add(k);
    }
  }

  /** De stora svamparna vid stigen, och de små runt om som vaknar strax efter. */
  private svamparna() {
    const liten = (r: number, x: number, z: number, langd: number, fro: number, enkel = false) => svampform(r, { kupol: 0.82, platt: 2.1, langd, stam: [0.2, 0.29], prickar: enkel ? 3 : 4, varv: enkel ? 11 : 14, enkel, fro, fot: '#a7ddd4' }).translate(x, langd * r, z), vy = this.vy as Varldsvy;
    const stor = ihopLys([svampform(0.4, { kupol: 0.78, platt: 2.1, langd: 2.15, stam: [0.19, 0.29], prickar: 8, varv: 22, fro: 3, fot: '#a7ddd4' }).translate(0, 0.86, 0), liten(0.17, 0.4, 0.16, 1.9, 5), liten(0.12, -0.36, 0.24, 1.7, 6)]);
    const klase = ihopLys([liten(0.19, 0, 0, 2.1, 1, true), liten(0.13, 0.27, 0.1, 1.7, 2, true), liten(0.14, -0.22, 0.13, 2.2, 4, true)]);
    const stora = STORA.map(([x, z, s], i): Plats => ({ x, y: 0, z, s, vrid: i * 1.7, vaken: 0 })), sma: Plats[] = [];
    for (let i = 0; i < 70; i++) {
      const sida = i % 2 ? 1 : -1, x = sida * (2 + slump(i, 5) * 6.5), z = 12.5 + slump(i, 6) * 25;
      if (Math.hypot(x - STAMMEN.x, z - STAMMEN.z) < 3 || TRAD.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 0.4) || stora.some((q) => Math.hypot(q.x - x, q.z - z) < 1)) continue;
      sma.push({ x, y: 0, z, s: 0.7 + slump(i, 7) * 0.6, vrid: i * 2.3, vaken: 0 });
    }
    const sken = skenet.get(vy);
    for (const [q, r, glo, lampa] of [...stora.map((q, i) => [q, 1.9, 1.05, i < 2 ? 9 : 6] as const), ...sma.map((q) => [q, 1, 0.55, 0] as const)]) {
      const k = { x: q.x, y: 0.62 * q.s, z: q.z + 0.1, golv: 0, r: r * q.s, gloria: glo * q.s, farg: LJUS.svamp, fri: true, ...(lampa ? { lampa } : {}) };
      this.kallor.push(sken?.ny(k) ?? { ...k, farg: new THREE.Color(k.farg), styrka: 0 });
    }
    return [new Klunga(vy, stor, stora, 0.035), new Klunga(vy, klase, sma, 0.03), STORA.map((q) => q[3]), sma.map((q) => Math.min(...STORA.map(([x, z, , t]) => t + 0.1 + Math.hypot(q.x - x, q.z - z) / 9)))] as [Klunga, Klunga, number[], number[]];
  }

  /** Nästa kapitels skylt landar medan kameran glider fram till sin plats. */
  get skylt() {
    return this.t >= SLUT - 0.9;
  }
  get slut() {
    return this.t >= SLUT;
  }
  /** Direkt till gläntan, eller ända till slutet. */
  hoppa(helt = false) {
    this.t = helt ? SLUT : Math.max(this.t, HOPPA_TILL);
    this.steg(0);
  }
  /** Allt läggs tillbaka precis som det var. */
  stang() {
    this.v.hundar.forEach((h, i) => Object.assign(h, { smyg: undefined }, this.start[i]));
    skenet.get(this.vy)?.bort(this.kallor);
    for (const g of [this.g, this.stora.g, this.sma.g]) (g.removeFromParent(), g.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose()));
    Object.assign(ljusfront, { z: -1e9, skumt: 0 });
    this.vy.film = false;
  }

  steg(dt: number) {
    const t = (this.t += dt);
    this.hundarna(t, dt);
    // Ljuset springer före hundarna genom gläntan.
    ljusfront.z = t < 6 ? 60 - mjuk(t, 5.99, 6) * 46 : 14 - LJUSFART * (t - 6);
    ljusfront.skumt = 1 - 0.3 * mjuk(t, SKALL, SKALL + 0.5) - 0.7 * mjuk(t, SPRINGER - 0.4, 8.4);
    // Den tänds med en liten överraskning: för starkt först, och hatten sträcker på sig och gungar till.
    const tand = (q: Plats, tid: number, k: Kalla, styrka: number) => {
      const u = t - tid, v = u < 0 ? 0 : mjuk(u, 0, 0.1) * (1 + 0.7 * Math.exp(-u * 3.6));
      q.vaken = Math.min(1.25, v);
      q.hojd = 0.84 + 0.16 * klam(v) + (u > 0 ? 0.16 * Math.exp(-u * 5) * Math.sin(u * 22) : 0);
      k.styrka = v * styrka;
    };
    this.stora.alla.forEach((q, i) => tand(q, this.tider[i], this.kallor[i], 0.27));
    this.sma.alla.forEach((q, i) => tand(q, this.smatider[i], this.kallor[i + STORA.length], 0.13));
    this.stora.rita(this.kamera, {}, 60, 1);
    this.sma.rita(this.kamera, {}, 60, 1);
    // Kvisten knäcks på mitten. Bitarna hoppar till och blir liggande.
    this.kvist.forEach((k, i) => {
      const u = t - KNAK, s = i ? 1 : -1, hopp = u < 0 ? 0 : Math.exp(-u * 5) * Math.abs(Math.sin(u * 13));
      k.rotation.set(0, 0.25 + (u > 0 ? s * 0.16 * mjuk(u, 0, 0.2) : 0), u < 0 ? 0 : -s * (0.12 + 0.7 * hopp) * mjuk(u, 0, 0.05));
      k.position.y = 0.05 + 0.22 * hopp;
    });
    this.rok.steg(dt);
    this.ljuden();
  }

  private hundarna(t: number, dt: number) {
    this.fore = this.v.hundar.map((h, i) => {
      const n = i === this.vem(0) ? 0 : 1, forr = { ...h }, hem = this.start[i], vagen = this.vagar[n], nu = vagen.findLast((b) => t >= b.fran)!, sist = nu === vagen.at(-1), l = nu.till - nu.fran, q = klam((t - nu.fran) / l);
      // Smygandet är jämnt. Den som springer sätter fart, håller farten och bromsar in.
      const a = 0.45 / l, u = sist ? (q < a ? (q * q) / (2 * a) : q > 1 - a ? 1 - a - (1 - q) ** 2 / (2 * a) : q - a / 2) / (1 - a) : nu.rakt && !nu.hopp ? mjuk(q, 0, 1) : q, p = nu.k.getPointAt(klam(u)), r = nu.k.getTangentAt(klam(u));
      if (nu.hopp) p.y += nu.hopp * 4 * q * (1 - q);
      const luft = !!nu.hopp && q > 0 && q < 1, gar = q < 1 && !nu.hopp, steg = Math.max(dt, 1e-3);
      const rikt = nu.rakt || (!sist && q >= 1) ? P : Math.atan2(r.x, r.z), slut = sist ? mjuk(t, nu.till, nu.till + 0.4) : 0;
      // Den stora darrar bakom den lilla.
      const darrar = n && t > GOMMER + 0.4 && t < FRAM ? Math.sin(t * 58) * 0.035 * (1 - 0.7 * mjuk(t, SKALL + 0.3, FRAM)) : 0, vinkel = rikt + vrid(hem.vinkel, rikt) * slut + darrar;
      Object.assign(h, {
        x: sist && q >= 1 ? hem.x : p.x, y: hem.y * (sist ? mjuk(q, 0.9, 1) : 0) + p.y, z: sist && q >= 1 ? hem.z : p.z, vinkel, ombord: '', paMarken: !luft, smyg: sist ? 0 : nu.smyg,
        vx: gar ? (p.x - forr.x) / steg : 0, vz: gar ? (p.z - forr.z) / steg : 0, vy: luft ? (p.y - forr.y) / steg : 0,
      });
      if (!dt) Object.assign(h, { vx: 0, vy: 0, vz: 0 });
      return { ...forr, vinkel: dt ? h.vinkel - (vrid(h.vinkel, forr.vinkel) * INST.steg) / dt : h.vinkel };
    });
  }

  /** Spelets kamera i en enda åkning: fram bakom stammen, stilla framför hundarna, runt när ljuset springer iväg och efter dem till platsen bakom starten. */
  flyg(kam: THREE.PerspectiveCamera): Utsikt {
    const t = this.t, form = kam.aspect, fram = new THREE.Vector3(0, 0, -1).applyQuaternion(kam.quaternion), hemma = kam.position.toArray() as unknown as P3, H = 1.16;
    const nycklar: Nyckel[] = [
      [-0.5, [6.7, H, 27.4], [5.5, H, 29.3]], [0, [STAMMEN.x + 0.95, H, STAMMEN.z - 1.87], [STAMMEN.x, H, STAMMEN.z]], [0.5, [3.05, 1.14, 26.1], [0.9, 1, 30.4]], [1.3, [1.55, 1.06, 26.5], [0.05, 0.82, 31.4]], [2.6, [1.22, 0.98, 27.1], [0.12, 0.78, 31.4]], [4.1, [1.18, 0.98, 27.3], [0.1, 0.78, 31.3]],
      [4.95, [1.55, 1.1, 27.6], [-2.3, 0.9, 26.2]], [5.6, [1.75, 1.35, 27.8], [-0.7, 0.9, 20.5]], [6.5, [1.5, 2.1, 27.4], [0, 0.7, 17.5]], [7.6, [0.9, 3.8, 23.6], [0, 0.4, 9.6]], [9.1, [0.3, 6.8, 17.8], [0, 0.3, 0.2]], [SLUT, hemma, [hemma[0] + fram.x * 17.4, hemma[1] + fram.y * 17.4, hemma[2] + fram.z * 17.4]],
    ];
    const [p, m] = akning(nycklar, t);
    // På en smal skärm ser kameran vidare i stället för att backa in i träden. Spelets egen plats räknar redan med det.
    const smal = klam(1.6 / form, 1, 1.5), hem = mjuk(t, 8.9, SLUT);
    kam.position.set(...p);
    kam.fov = blanda(blanda(40, FOV, mjuk(t, 6, 9)) * smal, FOV, hem);
    kam.lookAt(...m);
    kam.updateProjectionMatrix();
    this.kamera = kam.position.z + 3 * (1 - mjuk(t, 5, 7)) * 3;
    // Ljuset och det som ritas följer bilden, inte hundarna.
    const dx = m[0] - kam.position.x, dz = m[2] - kam.position.z, l = Math.hypot(dx, dz) || 1, ut = Math.min(13, l);
    return { x: kam.position.x + (dx / l) * ut, z: kam.position.z + (dz / l) * ut, riktning: dz / l, mer: 4 * mjuk(t, 5, 7) * (1 - mjuk(t, 8.6, SLUT)), hem };
  }

  /** Små gnistor eller flisor som flyger upp från en punkt. */
  private stank(x: number, y: number, z: number, farg: string, antal: number, s: number) {
    for (let i = 0; i < antal; i++) { const a = (i / antal) * 2 * P + slump(i, 3), v = 0.7 + slump(i, 4) * 0.9; this.rok.puff(new THREE.Vector3(x + Math.sin(a) * 0.3, y, z + Math.cos(a) * 0.3), [Math.sin(a) * v, 0.8 + slump(i, 5) * 1.3, Math.cos(a) * v], s * (0.6 + slump(i, 6) * 0.8), 0.7 + slump(i, 7) * 0.5, farg); }
  }
  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    // Det som hoppades över ska inte låta i efterhand.
    if (this.t - vid < 0.4) f();
  }
  private ljuden() {
    const liten = this.vem(0), stor = this.vem(1), gny = (hz: number, om = 0) => tonen(hz, hz * 0.72, 0.26, { typ: 'sine', styrka: 0.09, om });
    this.en('knak', KNAK, () => (spela('tra-knak', { styrka: 0.46, fart: 1.35 }) || ljud.knak(1), this.stank(0.8, 0.1, 31.72, '#b08a72', 5, 0.035)));
    // Någon stor svarar långt inne i skogen.
    this.en('hoar', GOMMER, () => hoar(0, 0, 0.6, 0.2, 1000));
    this.en('gny', GOMMER + 0.3, () => (gny(720), gny(660, 0.3)));
    this.en('skall', SKALL, () => (ljud.skall(true, 0, 0.55), this.skall(liten)));
    STORA.forEach(([x, z, s, tid, ton], i) => this.en(`tand${i}`, tid, () => (spela('plopp', { styrka: i < 3 ? 0.24 : 0.16, fart: 1.2 + i * 0.12 }), glas(ton, 0, i < 3 ? 0.17 : 0.12, 1), i < 3 && tonen(130 * (1 + i * 0.12), 196, 0.4, { typ: 'sine', styrka: 0.08 }), this.stank(x, 0.86 * s, z, '#b8fff4', i < 3 ? 12 : 7, 0.045))));
    this.en('glad', FRAM + 0.95, () => (ljud.skall(false, 0, 0.5), this.skall(stor)));
    this.en('glad2', SPRINGER - 0.05, () => (ljud.skall(true, 0, 0.6), this.skall(liten)));
    [8, 10, 12].forEach((ton, i) => this.en(`vag${i}`, 6.15 + i * 0.2, () => (i || spela('glitter', { styrka: 0.1 }), glas(ton, 0, 0.07, 1.2))));
  }
}
