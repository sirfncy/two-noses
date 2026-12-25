import { INST } from '../../installningar';
import { klam, vand } from '../fjallvagar';
import { ga } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { nyKamel, paRyggen, type Kamelkropp, type Ryggarna } from './rygg';

const DT = INST.steg, N = INST.oken.karavan, { sin, cos, hypot } = Math;

/**
 * Karavanen: fyra kameler på rad, från en stor till en liten. De går i sin egen slinga och alla kliver precis där den första har gått.
 * Den stora leder den första med dadlar, så att raden kommer tätt intill muren, och den lilla hoppar från rygg till rygg och upp. Där uppe byter de: då leder han raden från muren, och hon hoppar.
 */
export interface Karavanplan {
  /** Slingan som de går i när ingen leder dem: mitten och hur stor den är. */
  mitt: [x: number, z: number];
  r: number;
  /** Den första först: hur stor den är, och hur långt det är till den framför. */
  djur: [k: number, till: number][];
  /** Stolpen där dadlarna hänger. */
  stolpe: [x: number, z: number];
  /** Muren: sidan mot fältet, början och slutet, höjden, och klasen som den lilla tar i munnen. */
  mur: { x: number; z0: number; z1: number; topp: number; klase: [x: number, z: number] };
  /** Så långt åt alla håll får den första gå. */
  ram: [x0: number, x1: number, z0: number, z1: number];
}
/** Avståndet mellan punkterna i spåret, i meter. */
const TATT = 0.1;

export class Karavanen {
  readonly djur: Kamelkropp[];
  /** Platsen i listan över alla kameler där den första i raden står. */
  readonly forsta: number;
  /** Den som leder raden med dadlar från marken, och sekunder sedan hon släppte spaken. */
  led: 0 | 1 | null = null;
  /** Den lilla har klasen från muren i munnen. */
  mun = false;
  /** Klasen som ligger på marken, eller hänger i svansen: var den är. */
  klase: [x: number, y: number, z: number];
  /** Sekunder kvar som den första tuggar, och innan det hänger nya dadlar på stolpen. */
  mumsar = 0;
  nya = 0;
  /** Farten, och hur långt raden har gått. Hela tal av steglängden är när klockorna klingar. */
  fart = 0;
  gatt = 0;
  private stig: [x: number, z: number][] = [];
  private rest = 0;
  private slappt = 0;
  private hallit = 0;
  private mat: [number, number] | null = null;
  private liten: 0 | 1;
  private stor: 0 | 1;
  /** Datorns hund: vilken rygg den är på väg till. */
  private mal: [number | null, number | null] = [null, null];

  constructor(private v: Varld, private bygg: Byggare, readonly d: Karavanplan, private ritt: Ryggarna) {
    this.liten = v.med('skall') as 0 | 1;
    this.stor = v.med('klibb') as 0 | 1;
    this.klase = [d.stolpe[0], 1.5, d.stolpe[1]];
    this.forsta = ritt.djur.length;
    // De har redan gått ett tag när hundarna kommer.
    const [x, z] = d.mitt, langst = d.djur.reduce((l, [, till]) => l + till, 0) + 2;
    for (let m = langst; m >= 0; m -= TATT) { const a = 0.9 - m / d.r; this.stig.push([x + sin(a) * d.r, z + cos(a) * d.r]); }
    this.djur = d.djur.map(([k]) => nyKamel(0, 0, 0, k, 1));
    ritt.djur.push(...this.djur);
    Object.assign(this.djur[0], { x: this.stig.at(-1)![0], z: this.stig.at(-1)![1], vinkel: 0.9 + Math.PI / 2 });
    this.stall();
  }
  /** Platsen i spåret så här långt bakom den första. */
  private bakom(m: number): [number, number, number] {
    const n = (m - this.rest) / TATT, i = klam(this.stig.length - 1 - Math.floor(n), 1, this.stig.length - 1), f = klam(n - Math.floor(n), 0, 1), [ax, az] = this.stig[i], [bx, bz] = this.stig[i - 1];
    const fram = this.stig[Math.min(this.stig.length - 1, i + 4)], bak = this.stig[Math.max(0, i - 5)];
    return [ax + (bx - ax) * f, az + (bz - az) * f, Math.atan2(fram[0] - bak[0], fram[1] - bak[1])];
  }
  private stall() {
    let m = 0;
    this.djur.forEach((q, n) => {
      if (n) {
        m += this.d.djur[n][1];
        const [x, z, vinkel] = this.bakom(m);
        Object.assign(q, { x, z, vinkel });
      }
      q.vx = sin(q.vinkel) * this.fart;
      q.vz = cos(q.vinkel) * this.fart;
    });
  }
  /** Är hunden uppe på muren? */
  uppe(h: HundLage) {
    const { mur } = this.d;
    return h.y > mur.topp - 0.3 && h.x > mur.x - 0.5 && h.z < mur.z0 + 0.6 && h.z > mur.z1 - 0.6;
  }

  // ---------- Den stora går med dadlarna ----------
  grepp() {
    return this.led === null && this.nya <= 0 && !this.mat ? [{ id: 'dadlarna', x: this.d.stolpe[0], z: this.d.stolpe[1], r: N.tar - INST.forma.radie }] : [];
  }
  /** Med dadlarna i svansen går hon lite saktare, med klasen högt bakom sig. Släpper hon knappen släpper hon klasen. */
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (this.led !== i) return false;
    this.slappt = s.hallerFormaga ? 0 : this.slappt + DT;
    if (h.bubbla > 0 || h.ombord || this.slappt > 0.12) return this.slapp(h), false;
    const l = hypot(s.x, s.z), f = l > 1 ? 1 / l : 1, a = Math.min(1, 9 * DT);
    h.vx += (s.x * f * N.bar - h.vx) * a;
    h.vz += (s.z * f * N.bar - h.vz) * a;
    const m = this.bygg.glid(i, h.vx * DT, -0.05, h.vz * DT);
    Object.assign(h, { x: h.x + m.x, y: h.y + m.y, z: h.z + m.z, vy: 0, paMarken: true, fast: 'dadlarna', hallerFormaga: true, knuffar: false });
    if (l > 0.1) vand(h, Math.atan2(s.x, s.z), 9);
    return true;
  }
  private slapp(h: HundLage) {
    this.led = null;
    h.fast = '';
    this.mat = [this.klase[0], this.klase[2]];
    this.klase = [this.klase[0], 0.2, this.klase[2]];
    this.bygg.hand('oken:dadelslapp', this.klase[0], 0.4, this.klase[2], this.stor);
  }

  // ---------- Den lilla på muren ----------
  handling(h: HundLage, i: 0 | 1): string | null {
    const [x, z] = this.d.mur.klase;
    if (i !== this.liten || !this.uppe(h)) return null;
    return this.mun ? 'mumlar' : hypot(h.x - x, h.z - z) < 1.7 ? 'klasen' : null;
  }
  gor(h: HundLage, i: 0 | 1, id: string) {
    if (id === 'mumlar') return this.bygg.hand('oken:mumlar', h.x, h.y + 0.6, h.z, i);
    h.vinkel = Math.atan2(this.d.mur.klase[0] - h.x, this.d.mur.klase[1] - h.z);
    this.mun = true;
    this.bygg.hand('oken:klasen', h.x, h.y + 0.6, h.z, i);
    this.bygg.framsteg();
  }

  // ---------- Raden ----------
  steg() {
    const { v, d } = this, S = v.hundar[this.stor], L = v.hundar[this.liten], forst = this.djur[0];
    this.nya = Math.max(0, this.nya - DT);
    this.hallit = this.led === null && S.fast === 'dadlarna' ? this.hallit + DT : 0;
    if (this.hallit > 0.18) {
      this.led = this.stor;
      this.slappt = 0;
      this.bygg.hand('oken:dadlar', S.x, 1.6, S.z, this.stor);
      this.bygg.framsteg();
    }
    if (this.led !== null) { const a = Math.min(1, 7 * DT); this.klase = [S.x - sin(S.vinkel) * 0.95, S.y + 1.95, S.z - cos(S.vinkel) * 0.95].map((q, k) => this.klase[k] + (q - this.klase[k]) * a) as [number, number, number]; }
    else if (!this.mat && this.nya <= 0) this.klase = [d.stolpe[0], 1.5, d.stolpe[1]];
    if (this.mun && !this.uppe(L)) { this.mun = false; this.bygg.hand('oken:dadelslapp', L.x, L.y + 0.4, L.z, this.liten); }

    // Vart den första vill: efter dadlarna, till klasen på marken, längs muren efter den lilla, eller runt i sin egen slinga.
    let mx: number, mz: number, fart: number = N.gang;
    if (this.led !== null || this.mun) {
      [mx, mz] = this.led !== null ? [this.klase[0], this.klase[2]] : [d.mur.x - 1.12, L.z];
      fart = klam((hypot(mx - forst.x, mz - forst.z) - N.stannar) * 1.6, 0, N.foljer);
    } else if (this.mat) {
      [mx, mz] = this.mat;
      const nara = hypot(mx - forst.x, mz - forst.z) < N.stannar * 0.8;
      fart = nara || this.mumsar > 0 ? 0 : N.gang * 1.3;
      if (nara && this.mumsar <= 0) (this.mumsar = N.mumsar), this.bygg.hand('oken:mumsar', mx, 0.6, mz);
      else if (this.mumsar > 0 && (this.mumsar -= DT) <= 0) (this.mat = null), (this.nya = N.nya);
      // Ligger klasen så till att den inte hinner fram glömmer den bort den.
      else if (!nara && (mx < d.ram[0] || mx > d.ram[1] + 1 || mz > d.ram[2] + 1 || mz < d.ram[3] - 1 || hypot(mx - forst.x, mz - forst.z) > 14)) (this.mat = null), (this.nya = N.nya);
    } else {
      const a = Math.atan2(forst.x - d.mitt[0], forst.z - d.mitt[1]) + 0.55;
      [mx, mz] = [d.mitt[0] + sin(a) * d.r, d.mitt[1] + cos(a) * d.r];
    }
    mx = klam(mx, d.ram[0], d.ram[1]);
    mz = klam(mz, d.ram[3], d.ram[2]);
    // Sitter någon i kläm mot något står hela raden still tills det är fritt.
    if (this.djur.some((q) => q.klamd > 0.3)) fart = 0;
    this.fart += (fart - this.fart) * Math.min(1, 2.6 * DT);
    if (this.fart < 0.02) this.fart = 0;
    // Runt brunnen i mitten och stolpen, aldrig rakt igenom.
    let [dx, dz] = [mx - forst.x, mz - forst.z];
    const l = hypot(dx, dz) || 1;
    [dx, dz] = [dx / l, dz / l];
    for (const [x, z, r] of [[...d.mitt, 1.2], [...d.stolpe, 0.3]] as [number, number, number][]) {
      const ax = forst.x - x, az = forst.z - z, a = hypot(ax, az) || 1, nara = klam(1 - (a - r - 1.2) / 2.2, 0, 1);
      if (dx * ax + dz * az < 0) (dx += (ax / a) * nara * 1.6), (dz += (az / a) * nara * 1.6);
    }
    const vill = Math.atan2(dx, dz) - forst.vinkel, sv = Math.atan2(sin(vill), cos(vill)), hogst = Math.max(this.fart, 0.35) / N.svang;
    if (this.fart > 0) forst.vinkel += klam(sv * 3, -hogst, hogst) * DT;
    const m = this.fart * DT;
    forst.x += sin(forst.vinkel) * m;
    forst.z += cos(forst.vinkel) * m;
    // Aldrig in i muren, inte ens med nosen: där svänger den av längs med den i stället.
    const nos = 1.95 * forst.k, over = Math.max(forst.x - d.ram[1], forst.x + Math.max(0, sin(forst.vinkel)) * nos - d.mur.x + 0.1), nz = forst.z + cos(forst.vinkel) * nos;
    if (over > 0 && Math.min(forst.z, nz) < d.mur.z0 + 0.6 && Math.max(forst.z, nz) > d.mur.z1 - 0.6) {
      const langs = (mz > forst.z ? 0 : Math.PI) - forst.vinkel;
      forst.x -= Math.min(over, 1.8 * DT);
      forst.vinkel += klam(Math.atan2(sin(langs), cos(langs)) * 6, -2.4, 2.4) * DT;
    }
    this.rest += m;
    while (this.rest >= TATT) {
      this.rest -= TATT;
      this.stig.push([forst.x - sin(forst.vinkel) * this.rest, forst.z - cos(forst.vinkel) * this.rest]);
      if (this.stig.length > 400) this.stig.splice(0, 200);
    }
    const steg = Math.floor(this.gatt / 0.85);
    this.gatt += m;
    if (Math.floor(this.gatt / 0.85) !== steg) { const n = Math.floor(this.gatt / 0.85) % this.djur.length, q = this.djur[n]; this.bygg.hand('oken:karavansteg', q.x, 1, q.z, undefined, n); }
    this.stall();
    // De duckar med huvudet för den som är på väg över.
    this.djur.forEach((q, n) => {
      const pa = this.ritt.pa.find((r) => r?.kamel === this.forsta + n), duckar = (pa && pa.u > 0.25) || v.hundar.some((h, i) => !this.ritt.pa[i] && !h.paMarken && h.y > q.k * 1.5 && hypot(h.x - q.x - sin(q.vinkel) * q.k * 1.4, h.z - q.z - cos(q.vinkel) * q.k * 1.4) < 1.6);
      q.hals += ((duckar ? INST.oken.rygg.duck : 0.12) - q.hals) * Math.min(1, (duckar ? 9 : 4) * DT);
    });
  }

  // ---------- Datorns hund ----------
  /** Från marken till den sista, och vidare rygg för rygg upp på muren. */
  private upp(i: 0 | 1, s: Styrning): Styrning {
    const h = this.v.hundar[i], r = this.ritt.pa[i], n = r ? r.kamel - this.forsta : -1, mot = (x: number, z: number, hopp = 0): Styrning => { const dx = x - h.x, dz = z - h.z, l = hypot(dx, dz) || 1, f = Math.min(1, l / 0.6) / l; return { ...s, x: dx * f, z: dz * f, hopp }; };
    if (!r) {
      const till = this.mal[i];
      if (!h.paMarken && till !== null) {
        if (till < 0) return { ...s, x: 1, z: 0 };
        const [x, , z] = paRyggen(this.djur[till], -0.5);
        return mot(x, z);
      }
      // Bredvid den minsta, och upp från sidan.
      const sist = this.djur.length - 1, q = this.djur[sist], sida = Math.sign((h.x - q.x) * cos(q.vinkel) - (h.z - q.z) * sin(q.vinkel)) || 1, ut = 0.5 * q.k + this.v.typer[i].kropp.radie + 0.35, fx = q.x + q.vx * 0.3, fz = q.z + q.vz * 0.3;
      const x = fx + cos(q.vinkel) * ut * sida, z = fz - sin(q.vinkel) * ut * sida;
      if (hypot(x - h.x, z - h.z) > 0.7) return ga(s, h, x, z, 0.2);
      this.mal[i] = sist;
      return mot(fx, fz, 1);
    }
    const q = this.djur[n];
    if (n > 0) {
      const fram = this.djur[n - 1], [x, , z] = paRyggen(fram, -0.72), d = hypot(x - h.x, z - h.z);
      if (r.u > 0.5 && d < 2.7 && r.tid > 0.25) return (this.mal[i] = n - 1), mot(x, z, 1);
      return { ...s, x: sin(q.vinkel), z: cos(q.vinkel) };
    }
    // På den första: ut mot muren, och över när den är nära nog.
    const { mur } = this.d;
    if (mur.x - h.x < 1.9 && h.z < mur.z0 - 0.5 && h.z > mur.z1 + 0.5 && r.tid > 0.3) return (this.mal[i] = -1), { ...s, x: 1, z: 0, hopp: 1 };
    return mot(...((p) => [p[0], p[2]] as [number, number])(paRyggen(q, 0.05, 0.2 * Math.sign(cos(q.vinkel) || 1))));
  }
  /** Vägen som datorn leder raden: till muren, tätt längs den och runt i en vid båge tillbaka. */
  private vag(i: 0 | 1, s: Styrning): Styrning {
    const h = this.v.hundar[i], q = this.djur[0], { mur } = this.d, x = mur.x - 1.12;
    if (this.led !== i) { const [a, b] = this.d.stolpe, d = hypot(a - h.x, b - h.z); return { ...(d > 1.2 ? ga(s, h, a - 0.7, b + 0.5, 0.3) : s), hallerFormaga: d < 1.7 && this.nya <= 0 }; }
    // Den lilla är uppe på den första, och muren är bredvid: då stannar hon och väntar.
    const redo = this.ritt.pa[i ? 0 : 1]?.kamel === this.forsta && Math.abs(q.x - x) < 0.8 && q.z < mur.z0 - 1.5 && q.z > mur.z1 + 1;
    if (redo || hypot(q.x - this.klase[0], q.z - this.klase[2]) > N.stannar + 1.5) return { ...s, hallerFormaga: true };
    const langs = h.x > x - 0.7 && h.z < mur.z0 + 3.2, nere = h.z < mur.z1 + 0.6;
    const [tx, tz] = langs && !nere ? [x, h.z - 2] : h.z < mur.z1 + 3 && h.x > -1 ? [h.x - 2, Math.max(mur.z1 - 0.6, h.z - 0.4)] : h.x < 2 && h.z < mur.z0 - 0.5 ? [Math.min(h.x + 0.5, 1.5), h.z + 2] : [x, mur.z0 + 1.4];
    return { ...ga(s, h, tx, tz, 0.1), hallerFormaga: true };
  }
  /** `vill` säger om datorns hund ska vara med. Den som leder i testerna börjar själv, annars väntar den lilla på att raden får dadlar. */
  kompis(i: 0 | 1, s: Styrning, vill: boolean, klar: boolean, ledare: boolean): Styrning | null {
    const h = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1], pa = this.ritt.pa[i], iRaden = pa !== null && pa.kamel >= this.forsta, { mur } = this.d;
    if (h.paMarken && !pa) this.mal[i] = null;
    if (klar || !vill) {
      if (this.uppe(h)) return h.z < mur.z1 + 6 || h.x < mur.x + 0.8 ? { ...s, x: -1, z: 0, hopp: +(h.x < mur.x + 0.4) } : { ...s, x: -1, z: 0 };
      return iRaden ? { ...s, x: -1, z: 0, hopp: 1 } : null;
    }
    if (i === this.stor) {
      // Hon leder tills den lilla har klasen, och hoppar sedan upp själv.
      if (this.uppe(h)) return { ...ga(s, h, mur.x + 1.5, mur.z1 + 2.2, 0.35), hopp: +(h.z < mur.z1 + 2.8) };
      if (this.mun || iRaden || (!h.paMarken && this.mal[i] !== null)) return this.upp(i, s);
      return this.uppe(van) ? { ...s, hallerFormaga: this.led === i } : this.vag(i, s);
    }
    if (!this.uppe(h)) return ledare || this.led !== null || iRaden || !h.paMarken ? this.upp(i, s) : null;
    if (!this.mun) { const [x, z] = mur.klase; return hypot(x - h.x, z - h.z) > 1 ? ga(s, h, x, z, 0.8) : { ...s, formaga: 1 }; }
    // Längs kanten, lagom långt före den första, till mitten av muren. Där väntar han på henne.
    if (this.uppe(van)) return ga(s, h, mur.x + 1.6, mur.z1 + 3.4, 0.4);
    const mitt = (mur.z0 + mur.z1) / 2 - 3.2, q = this.djur[0];
    return hypot(q.x - (mur.x - 1.12), q.z - h.z) > N.stannar + 2 && h.z < mur.z0 - 2 ? s : ga(s, h, mur.x + 0.7, Math.max(mitt, h.z - 2), 0.15);
  }
}
