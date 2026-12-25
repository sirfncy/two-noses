import { INST } from '../../installningar';
import { klam, type Skuttare } from '../fjallvagar';
import { ga } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.lava;

export interface Lavaplan {
  /** Öarna i lavan: var de börjar och slutar. Mellan dem är det lava. */
  oar: [z0: number, z1: number][];
  /** Så breda är öarna och stenen som bildas, åt var sida. */
  halv: number;
  sten: number;
  /** Så långt åt sidan står det som sprutar vatten. */
  ut: number;
  /** Plattan som flyter: från, till och hur stor. */
  platta: { z0: number; z1: number; r: number; topp: number };
}
/** Det som sprutar: en källa som den lilla skäller igång, eller en växt som den stora klämmer på med svansen. */
export interface Kalla { gap: number; vem: 'liten' | 'stor'; x: number; z: number; vatten: number; rinner: number }

/** Lavan. Vattnet gör den till sten så länge det rinner, och den som sprutar måste stå kvar. Sedan gör den andra likadant tillbaka. */
export class Lavan extends Del {
  readonly kallor: Kalla[];
  /** Hur hård stenen är i varje gap, 0–1. Den bär när den är hel. */
  readonly hard: number[];
  private kroppar: Kroppen[];
  /** Plattan: var den är, hur den lutar och farten. */
  z: number;
  lut = 0;
  private lutfart = 0;
  fart = 0;
  private plattan: Kroppen;
  private stott = 0;
  /** Senaste ön eller plattan som hunden stod på. */
  readonly hem: [number, number, number][];
  readonly svedd = [9, 9];
  /** Är hunden på väg genom luften till plattan? */
  private tillPlattan = [false, false];

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Lavaplan) {
    super(v, bygg, skutt);
    this.kallor = d.oar.slice(1).flatMap(([z0], k): Kalla[] => {
      const nara = k % 2 ? 'liten' : 'stor', bort = k % 2 ? 'stor' : 'liten', ut = (vem: string) => (vem === 'liten' ? -d.ut : d.ut);
      return [{ gap: k, vem: nara, x: ut(nara), z: d.oar[k][1] + 1.1, vatten: 1, rinner: 0 }, { gap: k, vem: bort, x: ut(bort), z: z0 - 1.1, vatten: 1, rinner: 0 }];
    });
    this.hem = [0, 1].map(() => [0, 0, d.oar.at(-1)![0] - 3]);
    this.hard = d.oar.slice(1).map(() => 0);
    this.kroppar = d.oar.slice(1).map(([z0], k) => bygg.block({ x: 0, topp: 0, z: (z0 + d.oar[k][1]) / 2, b: d.sten * 2, h: 0.8, d: d.oar[k][1] - z0 + 0.3, typ: 'osynlig' }));
    this.kroppar.forEach(({ form }) => form.setEnabled(false));
    this.bytt = this.over = bygg.lost('plattan');
    this.z = this.over ? d.platta.z1 : d.platta.z0;
    this.plattan = bygg.rund(0, d.platta.topp, this.z, d.platta.r, 0.6, true);
  }
  private get slut() {
    return this.d.platta.z1 - this.d.platta.r;
  }
  /** Ön hunden står på, eller -1. */
  o(h: { z: number }) {
    return this.d.oar.findIndex(([a, b]) => h.z < a + 0.3 && h.z > b - 0.3);
  }
  /** Så länge håller stenen i det här gapet. */
  haller(k: number) {
    return N.haller[Math.min(k, N.haller.length - 1)];
  }
  paPlattan(h: HundLage) {
    return Math.hypot(h.x, h.z - this.z) < this.d.platta.r + 0.15 && h.y > -0.2 && !h.bubbla;
  }
  /** Två öar före vännen når ingen av dem en källa som hjälper den andra. Då hämtas den som är före. */
  fel(i: H) {
    const nr = (h: HundLage) => (this.paPlattan(h) ? this.d.oar.length - 1 : this.o(h)), h = this.v.hundar[i], den = nr(this.v.hundar[i ? 0 : 1]);
    return !this.over && !this.skutt.nu[i] && den >= 0 && nr(h) > den + 1;
  }
  /** Gapet som ska fyllas nu: det mellan dem, eller nästa om de står på samma ö. */
  private get tur() {
    const [a, b] = this.v.hundar.map((h) => this.o(h));
    return a < 0 || b < 0 ? -1 : Math.min(a, b);
  }
  override grepp() {
    // Står hon mellan två källor tar hon den som behövs, inte bara den som är närmast.
    const h = this.v.hundar[this.stor], ratt = this.kallor.find((q) => q.vem === 'stor' && q.gap === this.tur && Math.hypot(h.x - q.x, h.z - q.z) < 3.6);
    return this.kallor.flatMap((q, n) => (q.vem === 'stor' && (!ratt || q === ratt || h.fast === `vatten${n}`) ? [{ id: `vatten${n}`, x: q.x, z: q.z, r: -3.6 }] : []));
  }
  override skall(h: HundLage, i: H) {
    const nara = this.kallor.filter((k) => k.vem === 'liten' && Math.hypot(h.x - k.x, h.z - k.z) < 2.4 && k.vatten > 0.95), q = nara.find((k) => k.gap === this.tur) ?? nara[0];
    if (!q || q.rinner > 0) return;
    q.rinner = this.haller(q.gap);
    this.bygg.hand('dino:kallan', q.x, 0.5, q.z, i, q.gap);
  }
  steg() {
    const { d, v } = this, stor = v.hundar[this.stor], liten = v.hundar[this.liten];
    this.kallor.forEach((q, n) => {
      if (q.vem === 'stor') {
        const haller = stor.fast === `vatten${n}`;
        if (haller && q.rinner <= 0 && q.vatten > 0.95) (q.rinner = this.haller(q.gap)), this.bygg.hand('dino:klammer', q.x, 1, q.z, this.stor, q.gap);
        if (!haller) q.rinner = 0;
      } else if (Math.hypot(liten.x - q.x, liten.z - q.z) > 3) q.rinner = 0;
      if (q.rinner > 0) (q.rinner = Math.max(0, q.rinner - DT)), (q.vatten = q.rinner / this.haller(q.gap));
      else q.vatten = Math.min(1, q.vatten + DT / N.fyller);
    });
    this.hard.forEach((f, k) => {
      const vatt = this.kallor.some((q) => q.gap === k && q.rinner > 0), ny = klam(f + (vatt ? DT / N.stelnar : -DT / 0.45), 0, 1);
      if (ny >= 1 && f < 1) this.kroppar[k].form.setEnabled(true), this.bygg.hand('dino:stelnar', 0, 0, (d.oar[k][1] + d.oar[k + 1][0]) / 2, undefined, k);
      if (ny <= 0.35 && f > 0.35 && !vatt) this.kroppar[k].form.setEnabled(false), this.bygg.hand('dino:smalter', 0, 0, (d.oar[k][1] + d.oar[k + 1][0]) / 2, undefined, k);
      this.hard[k] = ny;
    });
    v.hundar.forEach((h, i) => {
      this.svedd[i] += DT;
      const o = this.o(h);
      if (h.paMarken && o >= 0) {
        if (this.hem[i][2] !== h.z && o > 0 && this.hem[i][2] > d.oar[o][0] + 1) this.bygg.framsteg();
        this.hem[i] = [klam(h.x, -d.halv + 1, d.halv - 1), 0, klam(h.z, d.oar[o][1] + 1, d.oar[o][0] - 1)];
      }
      // Den som får fotfäste i kanten på plattan står också i lavan.
      if ((h.y < -0.45 || (h.paMarken && h.y < -0.12)) && h.z < d.oar[0][1] + 0.2 && h.z > this.slut - 0.6 && this.fri(h) && !this.skutt.nu[i]) this.brinner(h, i as H, this.paVag ? [this.sida(i as H), d.platta.topp, this.z] : this.hem[i]), (this.tillPlattan[i] = this.paVag);
    });
    this.flotten();
    // Plattan flyter vidare under tiden, och hunden landar där den är då.
    v.hundar.forEach((_, i) => {
      const q = this.skutt.nu[i];
      if (!q) this.tillPlattan[i] = false;
      else if (this.tillPlattan[i]) q.till[2] = this.z;
    });
    this.bytt ||= v.hundar.every((h) => h.z < d.oar.at(-1)![0] + 0.2 && h.paMarken);
    this.over ||= v.hundar.every((h) => h.z < this.slut + 0.2 && h.y > -0.2);
  }
  /** Upp i luften med rök om svansen, och ner där den kom ifrån. */
  brinner(h: HundLage, i: H, till: [number, number, number]) {
    this.svedd[i] = 0;
    this.bygg.hand('dino:svedd', h.x, h.y, h.z, i);
    this.skutt.ivag(h, i, [...till], N.studs[0], N.studs[1], 1, () => this.bygg.hand('dino:landar', h.x, h.y, h.z, i));
  }
  /** Den lilla landar till vänster på plattan och den stora till höger, så att de aldrig hamnar på varandra. */
  private sida(i: H) {
    return this.ar(i, 'liten') ? -0.8 : 0.8;
  }
  /** Är plattan på väg med båda på? */
  get paVag() {
    return this.fart > 0.1;
  }
  private flotten() {
    const { platta: p } = this.d, h = this.v.hundar, pa = h.map((q) => this.paPlattan(q) || (!!this.skutt.nu[h.indexOf(q)] && this.paVag)), langd = p.z0 - p.z1;
    let vill = 0;
    if (pa[0] && pa[1]) vill = -1;
    // Är ingen på flyter den till den som väntar, och är bara en på far den till vännen.
    else if (!pa[0] && !pa[1]) vill = +h.some((q) => q.z > p.z0 && q.z < p.z0 + 20);
    else for (const i of [0, 1]) if (pa[i] && !pa[1 - i]) vill = h[1 - i].z > p.z0 + p.r ? 1 : h[1 - i].z < p.z1 - p.r ? -1 : 0;
    this.fart += (vill * -N.fart - this.fart) * Math.min(1, 2 * DT);
    const fore = this.z;
    this.z = klam(this.z - this.fart * DT, p.z1, p.z0);
    const dz = this.z - fore, fram = (p.z0 - this.z) / langd;
    if (!dz) this.fart *= 0.5;
    // Två bubblor i lavan trycker upp plattan, först på ena sidan och sedan på den andra.
    for (const [n, f] of [0.3, 0.68].entries()) if (vill < 0 && this.stott === n && fram > f) this.stott++, (this.lutfart += (n ? -1 : 1) * 0.55), this.bygg.hand('dino:bubblar', n ? p.r : -p.r, 0, this.z, undefined, n);
    if (fram < 0.1) this.stott = 0;
    const tyngd = [0, 1].reduce((b, i) => b + (this.paPlattan(h[i]) ? (h[i].x / p.r) * (this.ar(i as H, 'stor') ? 1.5 : 1) : 0), 0);
    this.lutfart += ((klam(tyngd * N.tippar * 1.6, -0.5, 0.5) - this.lut) * 6 - this.lutfart * N.seg) * DT;
    this.lut += this.lutfart * DT;
    this.plattan.form.setTranslation({ x: 0, y: p.topp - 0.3, z: this.z });
    h.forEach((q, i) => {
      // Den som är i luften ovanför åker inte med, annars läggs allt på hög och den rycker till när den landar.
      if (!this.paPlattan(q) || this.skutt.nu[i]) return;
      if (dz) this.bygg.skjuts(i as H, 0, dz / DT);
      if (Math.abs(this.lut) > N.glider && this.paVag) this.bygg.skjuts(i as H, Math.sign(this.lut) * (Math.abs(this.lut) - N.glider) * 26, 0);
    });
  }
  /** Har båda kommit till den sista ön, och över med plattan? Det går inte att ångra. */
  bytt = false;
  over = false;
  override losta() {
    return this.over ? ['plattan'] : [];
  }
  override runt(): [number, number, number][] {
    return this.kallor.map((q) => [q.x, q.z, 0.5]);
  }
  override kompis(i: H, s: Styrning): Styrning | null {
    const { oar, platta: p } = this.d, h = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1], liten = this.ar(i, 'liten');
    if (h.z > oar[0][1] + 8 || h.z < this.slut || h.bubbla) return null;
    const jag = this.o(h), den = this.o(van), sist = oar.length - 1;
    // Är vännen kvar på en ö går den tillbaka och hjälper till.
    if (this.paPlattan(h) && h.z < oar[sist][1] && den >= 0 && den < sist) return ga(s, h, 0, oar[sist][1] + 1, 0.3);
    if (this.paPlattan(h) && h.z < oar[sist][1]) {
      if (this.z <= p.z1 + 0.1) return { ...ga(s, h, h.x, this.slut - 2.2), z: -1 };
      // På var sin sida: den stora lite närmare mitten, och den lilla väger emot.
      return ga(s, h, liten ? klam(-van.x * 1.5 - this.lut * 6, -2.4, 2.4) : klam(1.1 - this.lut * 3, 0.4, 1.8), this.z, 0.12);
    }
    if (jag === sist && den === sist) return Math.abs(this.z - p.z0) < 0.1 ? ga(s, h, liten ? -1.4 : 1, p.z0 + 0.6, 0.3) : ga(s, h, liten ? -1.4 : 1, oar[sist][1] + 1, 0.3);
    if (jag === sist && van.z < this.slut + 0.5) return Math.abs(this.z - p.z0) < 0.1 ? ga(s, h, 0, p.z0, 0.3) : ga(s, h, 0, oar[sist][1] + 1, 0.3);
    if (jag === sist && this.paPlattan(van)) return Math.abs(this.z - p.z0) < 0.1 ? ga(s, h, liten ? -1.4 : 1, p.z0 + 0.6, 0.3) : s;
    if (jag < 0) return this.svedd[i] < 1.2 ? s : { ...ga(s, h, 0, h.z - 3), x: klam(-h.x, -1, 1) };
    if (den < 0) return den < 0 && van.z > oar[0][0] ? null : this.sprutar(i) ? { ...s, hallerFormaga: true } : s;
    const gap = Math.min(jag, den);
    if (jag > den + 1) return s;
    const q = this.kallor.find((k) => k.gap === gap && k.vem === (liten ? 'liten' : 'stor'))!, minTur = jag === den ? q.z > oar[gap][1] : true;
    // Den som ska över väntar vid kanten, och springer när stenen är hård.
    if (jag < den || !minTur) return this.hard[gap] >= 1 && this.kallor.some((k) => k.gap === gap && k.rinner > 1) ? { ...ga(s, h, 0, oar[gap + 1][0] - 2.2, 0.2), z: -1 } : ga(s, h, 0, oar[gap][1] + 0.9, 0.2);
    const vid = Math.hypot(h.x - q.x, h.z - q.z) < 2.1, redo = van.paMarken && Math.abs(van.x) < 0.7 && van.z < oar[gap][1] + 1.6 && van.z > oar[gap][1];
    if (!vid) return ga(s, h, q.x - Math.sign(q.x) * 1.4, q.z, 0.3);
    if (liten) return { ...s, formaga: +(redo && q.vatten > 0.95 && this.v.stegNr % 15 === 0) };
    return { ...s, hallerFormaga: q.rinner > 0 || (redo && q.vatten > 0.95) };
  }
  private sprutar(i: H) {
    return this.kallor.some((q) => q.rinner > 0 && this.ar(i, q.vem));
  }
}
