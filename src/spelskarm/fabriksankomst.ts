import * as THREE from 'three';
import { INST } from '../installningar';
import { fabrik } from '../regler/fabriken';
import type { HundLage, Varld } from '../regler/varld';
import { boll, cyl, farga, ihop, pa, ring, sak, slump, svarv } from './former';
import { kexmur, kittel, silo } from './fabrikshall';
import { INTAG, intaget, lampljus, luckport, Remsor } from './fabriksintag';
import { fonster, gele, kragror, P, polkaror, Skara, TON, type G } from './fabriksform';
import { spelaLater } from './handelseljud';
import { runt } from './inspelat';
import { akning, blanda, klam, mellan, mjuk, type Nyckel, type P3 } from './kameravag';
import { brus, ljud, tonen } from './ljud';
import type { Varldsvy } from './varldsvy';
import type { Framkomst, Utsikt } from './vy';

/** Bandets fart i m/s, och hur långt efter den lilla den stora åker. */
const FART = 4.3, EFTER = 2.5;
/** Var sockersikten hänger, och hur länge den skakar över var och en. */
const SIKT = { z: 20.4, y: 3.25 };
/** Det sista hoppet ner på golvet, i sekunder, och hur fort de springer sedan. */
const HOPP = 0.46, SPRING = 6.4;
/** Kameran börjar åka mot sin plats vid HEM och är framme vid SLUT. */
const HEM = 4, SLUT = 6.7;
const FOV = 36;

/**
 * Slutet på scenen, i kapitlets egen värld. Bandet kommer in genom luckan med hundarna, under en sikt som pudrar dem vita av florsocker.
 * De skakar av sig, hoppar ner på golvet och springer till sina platser medan kameran åker med och landar bakom dem.
 */
export class Fabriksankomst implements Framkomst {
  t = 0;
  fore: HundLage[];
  private start: HundLage[];
  private kladd: { vad: string; kvar: number; hela: number }[];
  private gjort = new Set<string>();
  private kulisser = new THREE.Group();
  private remsor = new Remsor(INTAG.hojd, lampljus);
  private sikten = new THREE.Group();
  private socker: Skara;
  private korn: { p: THREE.Vector3; v: THREE.Vector3; t: number; s: number }[] = [];
  private kornNr = 0;
  private kornOm = 0;
  private liten: number;

  constructor(private v: Varld, private vy: Pick<Varldsvy, 'film' | 'puff' | 'rot' | 'uppdatera'>, private skall: (hund: number) => void = () => {}) {
    this.start = v.hundar.map((h) => ({ ...h }));
    this.fore = this.start;
    this.kladd = fabrik(v).kladd.map((k) => ({ ...k }));
    this.liten = v.typer.findIndex((k) => k.storlek === 'liten');
    const { z } = INTAG, g: G[] = [...luckport().map((q) => q.translate(0, 0, z))];
    // Väggen runt luckan: höga kex med fönster där solen lyser in, och rör som går längs den.
    g.push(...kexmur(-21, -3.9, z + 0.2, 5.4, 3, ['#ffd3dc', '#fff6ee']).map((q) => q.translate(0, -1.2, 0)), ...kexmur(3.9, 21, z + 0.2, 5.4, 8, ['#ffd3dc', '#fff6ee']).map((q) => q.translate(0, -1.2, 0)));
    for (const [x, r] of [[-6.4, 0.78], [6.6, 0.84], [-12.6, 0.9], [12.9, 0.8]]) g.push(fonster(r).rotateY(P).translate(x, 2.2, z - 0.32));
    g.push(kragror([[-3.4, 5.6, z - 0.7], [-5, 5.1, z - 0.8], [-9, 4.9, z - 0.8], [-10.2, 4, z - 0.8], [-10.2, -1.6, z - 0.8]], 0.3, TON.gron, TON.gronmork, { sidor: 10, var_: 2 }), kragror([[3.4, 5.6, z - 0.7], [5, 4.6, z - 0.9], [9.6, 4.5, z - 0.9], [10.4, 3.6, z - 0.9], [10.4, -1.6, z - 0.9]], 0.26, '#ffcf4d', '#eda92a', { sidor: 10, var_: 2.4 }));
    // Muren går vidare runt hörnet, med tankar och kittlar framför.
    g.push(...kexmur(-26, -7, 0, 5.4, 5, ['#ffd3dc', '#fff6ee']).map((q) => q.rotateY(P / 2).translate(-21.6, -1.2, 0)));
    for (const [d, x, zz] of [[silo(2.1, 6.6, TON.mintljus, TON.gradde, 2), -14.4, 22.2], [kittel(2.4, '#ff8fab', 1), -16.8, 16.6], [silo(1.8, 5.4, '#ffd9e2', '#fff3ea', 4), -18.2, 11.2]] as const) g.push(...d.map((q) => q.translate(x, 0, zz)));
    for (const [x, zz, r, f] of [[-5.6, 22.6, 1.3, '#ff8fab'], [5.9, 23, 1.5, '#7fd257'], [-9.6, 19.4, 1.7, '#ffd257'], [-9.2, 14.6, 1.1, '#6fc7dd'], [9.4, 19.4, 1.6, '#b48cf2']] as const) g.push(gele(r, r * 1.3 + 0.9, f, 20).translate(x, -1.6, zz));
    // Armen som håller sikten över bandet.
    const { z: sz, y: sy } = SIKT;
    g.push(polkaror([[-2.5, -1.6, sz], [-2.5, 2.6, sz], [-2.5, sy + 0.9, sz], [-1.9, sy + 1.75, sz], [-0.9, sy + 1.85, sz], [0, sy + 1.75, sz], [0, sy + 1.3, sz]], 0.17, { sidor: 11, varv: 0.5 }), pa(svarv([[0, 0], [0.62, 0], [0.66, 0.14], [0.4, 0.34], [0, 0.36]], TON.gradde, 16), -2.5, -0.9, sz));
    this.sikten.position.set(0, sy + 1.3, sz);
    this.sikten.add(sak(ihop([
      pa(cyl(0.05, 0.05, 0.5, TON.lakrits, 8), 0, -0.22, 0), ...[0, 1, 2].map((i) => { const a = i * 2.094 + 0.5; return pa(cyl(0.035, 0.035, 1.15, TON.lakrits, 6), Math.sin(a) * 0.42, -0.72, Math.cos(a) * 0.42, [Math.cos(a) * -0.82, 0, Math.sin(a) * 0.82]); }),
      svarv([[0, -1.42], [0.86, -1.42], [0.96, -1.36], [1, -1.2], [1, -0.98], [0.93, -0.94], [0.88, -1.02], [0.86, -1.2], [0, -1.22]], (x, y, zz) => (y < -1.4 ? '#cfd6dd' : Math.hypot(x, zz) < 0.87 ? '#ffffff' : TON.rod), 28),
      // Högen med florsocker som ligger i den.
      pa(boll(0.8, '#ffffff', 20), 0, -1.12, 0, [0, 0, 0], [1, 0.36, 1]), pa(ring(0.99, 0.05, TON.gradde), 0, -1.1, 0, [P / 2, 0, 0]),
    ]), 0.045, lampljus));
    this.kulisser.add(sak(ihop(g), 0.06, lampljus), this.remsor.g, this.sikten);
    this.remsor.g.position.z = z;
    this.socker = new Skara({ rot: this.kulisser }, farga(new THREE.IcosahedronGeometry(1, 1), '#ffffff'), 120, { kant: 0, skugga: false, material: new THREE.MeshBasicMaterial({ color: '#ffffff' }) });
    for (let i = 0; i < 120; i++) this.korn.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 9, s: 0 });
    vy.rot.add(this.kulisser);
    vy.film = true;
    this.steg(0);
    // Låt det som rör sig i hallen komma igång innan den syns.
    for (let n = 0; n < 50; n++) vy.uppdatera.forEach((f) => f(n / 60, 1 / 60));
  }

  /** Den lilla åker först. */
  private nr = (i: number) => (i === this.liten ? 0 : 1);
  /** När hund n är vid z på bandet, och när den hoppar av. */
  private vid = (n: number, z: number) => (INTAG.z - z) / FART + 0.2 + n * (EFTER / FART);
  private av = (n: number) => this.vid(n, INTAG.slut + 0.55);
  /** Där de landar på golvet. */
  private ner = (i: number): P3 => { const h = this.start[i], n = this.nr(i); return [h.x * 0.55, h.y, n ? 10.1 : 10.5]; };

  get skylt() {
    return this.t >= SLUT - 0.9;
  }
  get slut() {
    return this.t >= SLUT;
  }
  hoppa(helt = false) {
    this.t = helt ? SLUT : Math.max(this.t, HEM + 0.6);
    this.steg(0);
  }
  /** Allt läggs tillbaka precis som det var. */
  stang() {
    this.v.hundar.forEach((h, i) => Object.assign(h, this.start[i]));
    fabrik(this.v).kladd.forEach((k, i) => Object.assign(k, this.kladd[i]));
    this.kulisser.removeFromParent();
    this.kulisser.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
    this.vy.film = false;
  }

  steg(dt: number) {
    const t = (this.t += dt);
    intaget.gatt = t * FART;
    this.hundarna(t, dt);
    this.remsor.steg(dt, this.v.hundar.map((h, i) => ({ x: h.x, y: h.y, z: h.z - INTAG.z, h: this.v.typer[i].kropp.hojd })));
    this.sockret(t, dt);
    this.ljuden(t);
  }

  private hundarna(t: number, dt: number) {
    const f = fabrik(this.v);
    this.fore = this.v.hundar.map((h, i) => {
      const n = this.nr(i), forr = { ...h }, hem = this.start[i], av = this.av(n), [lx, ly, lz] = this.ner(i), u = (t - av) / HOPP;
      const satt = (x: number, y: number, z: number, vinkel: number, o: Partial<HundLage> = {}) => {
        const steg = Math.max(dt, 1e-3), pa = !!o.ombord;
        Object.assign(h, { ombord: '', paMarken: !pa, vx: pa ? 0 : (x - forr.x) / steg, vz: pa ? 0 : (z - forr.z) / steg, vy: pa ? 0 : (y - forr.y) / steg, x, y, z, vinkel }, o);
      };
      // Vit av socker från sikten, tills den skakar av sig.
      const vit = this.vid(n, SIKT.z) + 0.05, skakar = vit + 0.95, k = f.kladd[i];
      Object.assign(k, t < vit || t > skakar + 0.6 ? this.kladd[i] : { vad: 'gradde', hela: 2, kvar: t < skakar ? 2 - Math.min(1.3, (t - vit) * 1.4) : 0.55 * (1 - (t - skakar) / 0.6) });
      const ruskar = Math.sin(t * 40 + i) * 0.16 * mellan(t, skakar - 0.05, skakar + 0.6, 0.12);
      if (u < 0) {
        const z = INTAG.z - (t - this.vid(n, INTAG.z)) * FART;
        // Bandet skumpar lite över rullarna.
        satt(0, INTAG.hojd + Math.abs(Math.sin(z * 2.3)) * 0.025, z, P + ruskar, { ombord: 'film' });
      } else if (u < 1) {
        const z0 = INTAG.slut + 0.55;
        satt(blanda(0, lx, u), blanda(INTAG.hojd, ly, u) + 4 * (n ? 0.75 : 0.6) * u * (1 - u), blanda(z0, lz, u), P + ruskar, { paMarken: false });
      } else {
        // Från landningen till sin plats: full fart och mjukt till stopp.
        const l = Math.hypot(hem.x - lx, hem.z - lz), broms = 0.75, tid = l / SPRING + broms / 2, q = klam((t - av - HOPP) / tid), kvar = (1 - q) * tid, s = klam(1 - (kvar > broms ? (kvar - broms / 2) * SPRING : (SPRING * kvar * kvar) / (2 * broms)) / l);
        const boj = Math.sin(s * P) * (hem.x < 0 ? -0.35 : 0.35), x = blanda(lx, hem.x, s) + boj, z = blanda(lz, hem.z, s), rikt = Math.atan2(hem.x - lx + Math.cos(s * P) * P * (hem.x < 0 ? -0.35 : 0.35), hem.z - lz);
        satt(x, hem.y, z, hem.vinkel + Math.atan2(Math.sin(rikt - hem.vinkel), Math.cos(rikt - hem.vinkel)) * mjuk(s, 0, 0.12) * (1 - mjuk(s, 0.82, 1)) + ruskar);
        if (q >= 1) Object.assign(h, { x: hem.x, z: hem.z, vinkel: hem.vinkel, vx: 0, vz: 0, vy: 0 });
      }
      return { ...forr, vinkel: dt ? h.vinkel - (Math.atan2(Math.sin(h.vinkel - forr.vinkel), Math.cos(h.vinkel - forr.vinkel)) * INST.steg) / dt : h.vinkel };
    });
  }

  /** Sikten skakar när någon åker under den, och florsockret faller. */
  private sockret(t: number, dt: number) {
    const { z, y } = SIKT, skak = Math.max(...[0, 1].map((n) => mellan(t, this.vid(n, z) - 0.34, this.vid(n, z) + 0.36, 0.14)));
    this.sikten.rotation.set(Math.sin(t * 31) * 0.05 * skak, 0, Math.sin(t * 27) * 0.13 * skak);
    this.sikten.position.x = Math.sin(t * 27 + 0.6) * 0.07 * skak;
    this.kornOm -= dt;
    while (dt && skak > 0.4 && this.kornOm <= 0) {
      this.kornOm += 0.009;
      const q = this.korn[this.kornNr++ % this.korn.length], a = slump(this.kornNr, 1) * 6.3, r = Math.sqrt(slump(this.kornNr, 2)) * 0.8;
      q.p.set(Math.cos(a) * r, y - 0.16, z + Math.sin(a) * r);
      q.v.set((slump(this.kornNr, 3) - 0.5) * 0.7, -1.4 - slump(this.kornNr, 4), (slump(this.kornNr, 5) - 0.5) * 0.7);
      Object.assign(q, { t: 0, s: 0.02 + slump(this.kornNr, 6) * 0.04 });
    }
    this.socker.borja();
    for (const q of this.korn) {
      if ((q.t += dt) > 1.1) continue;
      q.v.y -= 5 * dt;
      q.p.addScaledVector(q.v, dt);
      if (q.p.y > INTAG.hojd) this.socker.satt(q.p.x, q.p.y, q.p.z, undefined, q.s * (1 - mjuk(q.t, 0.7, 1.1)));
    }
    this.socker.klar();
  }

  /** En enda åkning: vid luckan när de kommer, med dem längs bandet och upp till spelets plats bakom dem. */
  flyg(kam: THREE.PerspectiveCamera): Utsikt {
    const t = this.t, form = kam.aspect, fram = new THREE.Vector3(0, 0, -1).applyQuaternion(kam.quaternion), hemma = kam.position.toArray() as unknown as P3;
    const nycklar: Nyckel[] = [
      [-1, [3.4, 2.1, 17.6], [-0.2, 2, 26]], [0, [3.4, 2.05, 17.4], [-0.2, 1.95, 26]], [0.9, [3.5, 2.1, 16.4], [-0.2, 1.75, 23]], [1.8, [3.7, 2.3, 14.8], [-0.2, 1.6, 18.6]], [2.7, [3.9, 2.8, 13.7], [-0.5, 1.3, 14]],
      [3.4, [3.5, 3.4, 13.9], [-0.7, 0.9, 10.9]], [HEM, [2.5, 4.6, 14.4], [-0.3, 0.7, 7.2]], [HEM + 1.2, [0.9, 7, 15], [0, 0.6, 2.4]], [SLUT, hemma, [hemma[0] + fram.x * 17.4, hemma[1] + fram.y * 17.4, hemma[2] + fram.z * 17.4]],
    ];
    const [p, m] = akning(nycklar, t);
    // På en smal skärm backar kameran från det den tittar på. Spelets egen plats räknar redan med det.
    const bort = blanda(Math.max(1, 1.5 / form), 1, mjuk(t, HEM - 1, SLUT));
    kam.position.set(m[0] + (p[0] - m[0]) * bort, m[1] + (p[1] - m[1]) * bort, m[2] + (p[2] - m[2]) * bort);
    kam.fov = blanda(42, FOV, mjuk(t, 2.4, 5));
    kam.lookAt(...m);
    const dx = m[0] - kam.position.x, dz = m[2] - kam.position.z, l = Math.hypot(dx, dz) || 1, ut = Math.min(11, l);
    return { x: kam.position.x + (dx / l) * ut, z: kam.position.z + (dz / l) * ut, riktning: dz / l, mer: 6 * (1 - mjuk(t, 3, HEM + 1)), hem: mjuk(t, HEM + 0.6, SLUT) };
  }

  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    // Det som hoppades över ska inte låta i efterhand.
    if (this.t - vid < 0.4) f();
  }
  private ljuden(t: number) {
    const { vy } = this, stor = this.liten ? 0 : 1;
    if (!runt('band', 0.24 * (1 - mjuk(t, 3.2, 4.8)), 1, 0.25)) ljud.motor(0.1 + 0.12 * (1 - mjuk(t, 3, 4.6)), 0.26 * (1 - mjuk(t, 3.2, 4.8)));
    [0, 1].forEach((n) => {
      const i = n ? stor : this.liten, h = this.v.hundar[i], in_ = this.vid(n, INTAG.z + 0.7), pudras = this.vid(n, SIKT.z) - 0.2, av = this.av(n);
      this.en(`remsor${n}`, in_, () => spelaLater({ in: [['svep', 0.34, 0, { fart: 1 - n * 0.15 }], ['svep', 0.28, 0.1, { fart: 1.2 - n * 0.15 }]], annars: () => [0, 0.07, 0.15].forEach((om) => brus(0.05, 1100 + n * 200, 0.4, om)), ton: () => [0, 0.07, 0.15].forEach((om) => tonen(240 - n * 60, 130, 0.07, { styrka: 0.09, om })) }));
      this.en(`pudrar${n}`, pudras, () => spelaLater({ in: [['grus', 0.14, 0, { fart: 1.9, langd: 0.45 }], ['spak', 0.2, 0, { fart: 1.3, langd: 0.3 }]], annars: () => [0, 0.09, 0.18, 0.27].forEach((om) => brus(0.07, 4200, 0.24, om)) }));
      this.en(`vit${n}`, pudras + 0.26, () => (spelaLater({ in: [['svep', 0.36, 0, { fart: 0.7 }], ['klafs', 0.14, 0, { fart: 0.8 }]], annars: () => brus(0.3, 2400, 0.4) }), vy.puff(h.x, h.y + this.v.typer[i].kropp.hojd, h.z, '#ffffff', 7, 1.6)));
      this.en(`skakar${n}`, pudras + 1.22, () => {
        spelaLater({ in: [['skaka', 0.5, 0, { fart: 1.15 - n * 0.2 }]], annars: () => { for (let k = 0; k < 7; k++) brus(0.05, k % 2 ? 1900 : 1100, 0.3, k * 0.06); } });
        vy.puff(h.x, h.y + 0.6, h.z, '#ffffff', 14, 3.4);
      });
      this.en(`ner${n}`, av + HOPP, () => (ljud.duns(n ? 0.36 : 0.22), vy.puff(h.x, 0.2, h.z, '#ffffff', 5, 2)));
    });
    this.en('skall', this.av(0) + HOPP + 0.75, () => (ljud.skall(true), this.skall(this.liten)));
  }
}
