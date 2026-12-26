import { INST } from '../installningar';
import type { Rymd } from './rymd';
import { klam, vrid, type H, type P3 } from './rymdtal';
import type { Styrning } from './styrning';
import type { Kroppen } from './tillagg';
import type { HundLage } from './varld';

/**
 * Doften av hemma, den lugna stunden på månens mörka sida. Hundarna ylar, men ingen svarar. Den stora lägger sig ner, och den lilla sätter sig tätt intill.
 * Sedan svävar sakerna från vägen upp ur kassen, var och en till sin plats i ringen av ljus. De sjunker ner när rätt hund kommer dit, tre var, i vilken ordning de vill.
 * När ringen är hel öppnar sig muggen. Då doftar det hemma, och nu svarar visslingen.
 */
const { rymd: { doft: I }, steg: DT } = INST;
export interface Doftdata {
  /** Mitten av ringen, där muggen står, och hur stor ringen är. */
  x: number;
  z: number;
  r: number;
  /** Där den stora lägger sig, och där den lilla sätter sig intill. */
  ligger: [stora: [number, number], lilla: [number, number]];
  kasse: [number, number];
}
/** Sakerna från vägen, i den ordning de hittades. Kassen lägger de sist av allt som låg i den, och halsduken satt knuten om handtaget. */
export const SAKERNA = ['handske', 'stovel', 'mossa', 'paraply', 'kasse', 'halsduk'] as const;
export type Doftlage = 'fore' | 'tyst' | 'ledsen' | 'trost' | 'saker' | 'doft';

export class Doften {
  lage: Doftlage = 'fore';
  t = 0;
  /** Sekunder sedan varje sak lades, eller -1. */
  readonly lagd: number[] = SAKERNA.map(() => -1);
  /** Varifrån varje sak sjönk ner på sin plats. */
  readonly franPlats: P3[] = SAKERNA.map(() => [0, 0, 0]);
  /** Den som har lagt alla sina saker har fyllt sin halva av mitten, där muggen står. */
  readonly mugg: [boolean, boolean] = [false, false];
  /** Sekunder sedan ringen blev hel, eller -1. */
  hel = -1;
  /** Hur mycket den stora ligger ner, 0 till 1. */
  ligger = 0;
  /** Suckar när spelaren försöker. */
  suck = 9;
  /** Sekunder sedan den lilla lade tassen på den storas, eller -1. */
  tass = -1;
  /** Den som lägger något vänder sig dit, om den står stilla. */
  private readonly vander: [mot: number, kvar: number][] = [[0, 0], [0, 0]];
  /** Det som ligger i ringen går att stöta emot. */
  private readonly kroppar: Kroppen[];
  constructor(private r: Rymd, readonly d: Doftdata) {
    this.kroppar = SAKERNA.map((_, n) => { const [x, z] = this.plats(n); return r.bygg.rund(x, 0.75, z, I.kropp, 0.75, false); });
  }
  runt(): [number, number, number][] {
    return SAKERNA.flatMap((_, n): [number, number, number][] => (this.lagd[n] >= 0 ? [[...this.plats(n), I.kropp]] : []));
  }
  /** Vem som ska lägga saken. */
  vems(nr: number): H {
    return nr % 2 ? this.r.kada : this.r.echo;
  }
  /** Sekunder sedan en sak lämnade kassen. */
  ute(nr: number) {
    return this.lage === 'doft' ? 60 : this.lage === 'saker' ? this.t - I.ur[nr] : -1;
  }
  /** Så här många saker ligger på plats. */
  get antal() {
    return this.lagd.filter((q) => q >= 0).length;
  }
  /** Den av hundens saker som ligger närmast och inte är lagd, eller -1. */
  nasta(i: H) {
    const h = this.r.v.hundar[i], bort = (n: number) => { const [x, z] = this.plats(n); return Math.hypot(h.x - x, h.z - z); };
    return SAKERNA.map((_, n) => n).filter((n) => this.vems(n) === i && this.lagd[n] < 0).sort((a, b) => bort(a) - bort(b))[0] ?? -1;
  }
  /** Platsen i ringen, medurs från vänster fram till. */
  plats(nr: number): [number, number] {
    const v = -Math.PI / 6 - (nr * Math.PI) / 3;
    return [this.d.x + Math.sin(v) * this.d.r, this.d.z + Math.cos(v) * this.d.r];
  }
  private byt(lage: Doftlage) {
    this.lage = lage;
    this.t = 0;
    this.r.bygg.framsteg();
  }
  private get mitt() {
    return this.r.bygg.hand.bind(null);
  }

  /** Första gången svarar ingen. */
  yl() {
    if (this.lage === 'fore') {
      this.byt('tyst');
      this.mitt('rymd:ylar', this.d.x, 1, this.d.z);
      return false;
    }
    return this.lage === 'doft' && this.t > 2.2;
  }
  /** Står rätt hund vid sin plats sjunker saken ner och tänder den. */
  private lagger() {
    SAKERNA.forEach((_, n) => {
      const i = this.vems(n), h = this.r.v.hundar[i], [x, z] = this.plats(n);
      if (this.lagd[n] >= 0 || this.ute(n) < I.flyger || !h.paMarken || Math.hypot(h.x - x, h.z - z) > I.nara) return;
      this.lagd[n] = 0;
      this.franPlats[n] = [x, I.svavar, z];
      if (Math.hypot(x - h.x, z - h.z) > 0.1) this.vander[i] = [Math.atan2(x - h.x, z - h.z), 0.5];
      this.mitt('rymd:ton', x, 0.3, z, i, this.antal - 1);
      this.r.bygg.framsteg();
      if (!this.mugg[i] && this.nasta(i) < 0) (this.mugg[i] = true), this.mitt('rymd:halvan', this.d.x, 0.6, this.d.z, i);
    });
  }

  styr(h: HundLage, i: H, s: Styrning) {
    const stora = i === this.r.kada, { ligger } = this.d;
    // Den som ylade mitt i ett hopp landar först.
    if (this.lage === 'tyst' && this.t < 1.7) return h.paMarken && this.std(h);
    if ((this.lage === 'tyst' && stora) || (this.lage === 'ledsen' && stora) || this.lage === 'trost') {
      const [mx, mz] = ligger[stora ? 0 : 1], [x, z] = stora ? [mx, mz] : this.runtom(h, mx, mz), dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz), fart = stora && this.lage !== 'trost' ? 2.4 : 3.4;
      if (stora && (s.formaga || s.hopp || Math.hypot(s.x, s.z) > 0.5) && this.suck > 1.6 && this.ligger > 0.9 && this.lage === 'ledsen') (this.suck = 0), this.mitt('rymd:suck', h.x, h.y + 0.4, h.z, i);
      if (d > 0.05) {
        // Den stora går med tunga steg. Den lilla kommer tätt intill.
        const m = Math.min(d, fart * DT), g = this.r.bygg.glid(i, (dx / d) * m, -0.02, (dz / d) * m);
        (h.x += g.x), (h.z += g.z), (h.y = Math.max(0, h.y + g.y));
        Object.assign(h, { vx: (dx / d) * fart, vz: (dz / d) * fart });
        h.vinkel += vrid(h.vinkel, Math.atan2(dx, dz)) * Math.min(1, DT * 7);
        if (Math.hypot(g.x, g.z) < m * 0.2) (h.x += (dx / d) * m), (h.z += (dz / d) * m);
      } else {
        Object.assign(h, { vx: 0, vz: 0 });
        h.vinkel += vrid(h.vinkel, stora ? -0.5 : 0.5) * Math.min(1, DT * 6);
      }
      Object.assign(h, { vy: 0, paMarken: true, fast: '' });
      return true;
    }
    return false;
  }
  /** Den lilla går runt den stora, aldrig rakt över. */
  private runtom(h: HundLage, x: number, z: number): [number, number] {
    const q = this.r.v.hundar[this.r.kada], dx = x - h.x, dz = z - h.z, l = Math.hypot(dx, dz) || 1, f = klam(((q.x - h.x) * dx + (q.z - h.z) * dz) / (l * l), 0, 1), nara = Math.hypot(h.x + dx * f - q.x, h.z + dz * f - q.z);
    if (f < 0.02 || f > 0.98 || nara > 0.74) return [x, z];
    const a = Math.atan2(h.x - q.x, h.z - q.z), v = a + (vrid(a, Math.atan2(x - q.x, z - q.z)) < 0 ? -0.6 : 0.6);
    return [q.x + Math.sin(v) * 0.96, q.z + Math.cos(v) * 0.96];
  }
  private std(h: HundLage) {
    Object.assign(h, { vx: 0, vz: 0, vy: 0, paMarken: true, fast: '' });
    h.vinkel += vrid(h.vinkel, Math.PI) * Math.min(1, DT * 3);
    return true;
  }

  steg(styr: readonly [Styrning, Styrning]) {
    this.t += DT;
    this.suck += DT;
    const { v, kada, echo } = this.r;
    this.vander.forEach((q, i) => {
      q[1] = Math.hypot(styr[i].x, styr[i].z) > 0.2 ? 0 : q[1] - DT;
      if (q[1] > 0) v.hundar[i].vinkel += vrid(v.hundar[i].vinkel, q[0]) * Math.min(1, DT * 13);
    });
    const stor = v.hundar[kada], liten = v.hundar[echo], [[lx, lz], [ex, ez]] = this.d.ligger;
    const framme = Math.hypot(stor.x - lx, stor.z - lz) < 0.12;
    const ner = (this.lage === 'tyst' && this.t > 1.7 && framme) || this.lage === 'ledsen' || (this.lage === 'trost' && this.tass < I.trost - 0.7);
    this.ligger = klam(this.ligger + (ner ? DT / 0.9 : -DT / 0.6), 0, 1);
    this.lagd.forEach((q, n) => {
      if (q < 0) return;
      this.lagd[n] = q + DT;
      // Står någon just där när saken landar får den sin kropp först när platsen är fri.
      const [x, z] = this.plats(n);
      if (q > I.lagg) this.kroppar[n].form.setEnabled(this.kroppar[n].form.isEnabled() || v.hundar.every((h, i) => Math.hypot(h.x - x, h.z - z) > I.kropp + v.typer[i].kropp.radie + 0.05));
    });
    if (this.lage === 'tyst' && this.t > I.tyst && framme) this.byt('ledsen'), this.mitt('rymd:suck', stor.x, 0.4, stor.z, kada);
    else if (this.lage === 'ledsen' && this.t > 1.3 && this.ligger > 0.9 && Math.hypot(liten.x - ex, liten.z - ez) < 1.35 && liten.paMarken) {
      this.byt('trost');
    } else if (this.lage === 'trost') {
      if (this.tass >= 0) this.tass += DT;
      else if (this.t > 0.5 && Math.hypot(liten.x - ex, liten.z - ez) < 0.08) (this.tass = 0), this.mitt('rymd:tass', (lx + ex) / 2, 0.4, (lz + ez) / 2);
      if (this.tass > I.trost) this.byt('saker'), this.mitt('rymd:kassen', this.d.kasse[0], 0.8, this.d.kasse[1]);
    } else if (this.lage === 'saker') {
      SAKERNA.forEach((_, n) => { const [x, z] = this.plats(n), f = this.ute(n); if (f >= 0 && f < DT) this.mitt('rymd:upp', x, 1, z, this.vems(n), n); });
      this.lagger();
      if (this.hel < 0 && this.mugg.every(Boolean)) this.hel = 0;
      else if (this.hel >= 0) this.hel += DT;
      if (this.hel > I.hel) this.byt('doft'), this.mitt('rymd:doften', this.d.x, 1, this.d.z);
    }
  }
  /** Datorns hund går dit momentet säger. Bara när kapitlet flyttar den står den still. */
  kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    void ledare;
    const stora = i === this.r.kada;
    return this.lage === 'trost' || (this.lage === 'tyst' && (stora || this.t < 1.7)) || (this.lage === 'ledsen' && stora) ? s : null;
  }
}
