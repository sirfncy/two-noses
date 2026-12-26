import { Hajen } from './hajen';
import { havsglid } from './havsglid';
import { Revet, type Havsplan } from './revet';
import { Simhund } from './simhund';
import { Simning, type H2 } from './simning';
import type { Styrning } from './styrning';
import type { Byggare, Egna, Tillagg } from './tillagg';
import type { HundLage, Varld } from './varld';
import { Ubat, type Ubatsplan } from './vraket';

/** Reglerna i kapitel 4: hundarna simmar ihop i en luftslang (`simning.ts`), löser pusslen på revet (`revet.ts`), gömmer sig för hajen och jagas av den (`hajen.ts`). */
export class Havet implements Tillagg {
  readonly simning: Simning;
  readonly revet: Revet;
  readonly hajen?: Hajen;
  readonly ubat?: Ubat;
  private hundar: [Simhund, Simhund];
  constructor(readonly v: Varld, readonly bygg: Byggare, readonly plan: Havsplan, ubat?: Ubatsplan) {
    this.simning = new Simning(v, bygg);
    this.revet = new Revet(plan, v, bygg, this.simning);
    if (plan.haj) this.hajen = new Hajen(plan.haj, v, bygg, this.simning);
    this.simning.grepp = () => this.grepp();
    if (ubat) this.ubat = new Ubat(ubat, v, bygg, (n, x, y, z) => this.revet.ge(n, x, y, z));
    this.hundar = [new Simhund(this, 0), new Simhund(this, 1)];
  }
  /** Uppe på sandbanken går hundarna som vanligt. */
  get torrt() {
    return !!this.ubat?.framme;
  }
  styr(h: HundLage, i: H2, s: Styrning) {
    if (h.ombord && this.ubat) return this.ubat.styr(h, i, s);
    if (this.revet.draken?.styr(h, i, s) || this.revet.blas?.styr(h, i, s) || this.hajen?.styr(h, i, s) || this.revet.fors?.styr(h, i, s) || this.revet.rockan?.styr(h, i, s)) return true;
    return !this.torrt && this.ubat?.fas !== 'strand' ? this.simning.styr(h, i, s) : false;
  }
  steg(styr: readonly [Styrning, Styrning]) {
    if (!this.torrt) this.simning.steg();
    this.revet.steg();
    this.hajen?.steg();
    this.ubat?.steg(styr);
  }
  glider() {
    return havsglid(this);
  }
  formaga(h: HundLage, i: H2, vad: 'skall' | 'klibb') {
    if (h.ombord) {
      if (vad === 'skall') this.ubat?.skall();
      this.ubat?.tata(i);
    } else if (vad === 'skall') this.revet.skall(h), this.hajen?.skall(h);
  }
  /** Handlingsknappen: pusta in luft under roddbåten, slå till spaken i strömmen, upp på rockan, ta sats på den och hoppa in i ubåten. */
  handling(h: HundLage, i: H2) {
    if (this.revet.bat?.kan(h, i)) return { typ: 'egen' as const, id: 'baten' };
    if (this.revet.blas?.kan(h, i)) return { typ: 'egen' as const, id: 'uppblast' };
    if (this.revet.fors?.kan(i)) return { typ: 'egen' as const, id: 'strommen' };
    if (this.revet.rockan?.kan(h, i)) return { typ: 'egen' as const, id: 'rockan' };
    return this.ubat?.kanOmbord(h, i) ? { typ: 'egen' as const, id: 'ubaten' } : null;
  }
  gor(h: HundLage, i: H2) {
    if (this.revet.bat?.kan(h, i)) this.revet.bat.pusta(h, i);
    else if (this.revet.blas?.kan(h, i)) this.revet.blas.tryck(h, i);
    else if (this.revet.fors?.kan(i)) this.revet.fors.tryck(i);
    else if (this.revet.rockan?.kan(h, i)) this.revet.rockan.tryck(h, i);
    else this.ubat?.hoppaIn(h, i);
  }
  /** Uppblåst av en luftbubbla är den lilla mycket större en stund. */
  kraft(i: H2) {
    return this.revet.blas?.kraft(i) ?? null;
  }
  grepp() {
    return [...this.revet.grepp(), ...(this.hajen?.grepp() ?? [])];
  }
  losta() {
    return [...this.revet.losta(), ...(this.hajen?.klar ? ['hajen'] : []), ...(this.ubat?.framme ? ['ubaten'] : [])];
  }
  kompis(i: H2, s: Styrning, ledare: boolean, tarExtra: boolean): Styrning | null {
    if (this.torrt) return null;
    if (this.v.hundar[i].ombord && this.ubat) return this.ubat.kompis(i, s, ledare);
    return this.revet.draken?.kompis(i, s, ledare) ?? this.hajen?.kompis(i, s, ledare) ?? this.revet.blas?.kompis(i, s) ?? this.revet.krabban?.kompis(i, s, ledare) ?? this.revet.fors?.kompis(i, s, ledare) ?? this.revet.rockan?.kompis(i, s, ledare) ?? this.hundar[i].las(s, ledare, tarExtra);
  }
  /** I strömmen drar den i spaken utan att komma någonstans, men den har inte kört fast. Det har den inte heller när slangen är sträckt till en vän som har stannat och väntar, eller när den sitter på rockan och lutar sig. */
  trampar(i: H2) {
    return !!this.revet.draken?.trampar(i) || !!this.revet.rockan?.pa[i] || (!this.torrt && this.simning.vantar(i));
  }
  /** Runda saker att simma runt: x, z, radie och höjd. */
  runt3(): [number, number, number, number][] {
    return this.revet.runt();
  }
}
/** Havets regler i en värld, om den har några. */
export const havet = (v: Varld): Havet | null => (v.egna instanceof Havet ? v.egna : null);
/** Kopplar in reglerna i en bana. */
export const havsregler = (plan: Havsplan, ubat?: Ubatsplan & { z: number }): Egna => ({
  skapa: (v, bygg) => new Havet(v, bygg, plan, ubat),
  pussel: [
    ...(plan.drake ? [{ id: 'draken', z: plan.drake.strommar.at(-1)!.sten.z }] : []),
    ...(plan.propp ? [{ id: 'proppen', z: plan.propp.z }] : []), ...(plan.ankare ? [{ id: 'ankaret', z: plan.ankare.z }] : []), ...(plan.bat ? [{ id: 'baten', z: plan.bat.z }] : []),
    ...plan.snackor.map((q) => ({ id: q.id, z: q.z })), ...(plan.port ? [{ id: 'porten', z: plan.port.z }] : []), ...(plan.blas ? [{ id: 'uppblast', z: plan.blas.svamp.z }] : []), ...(plan.krabba ? [{ id: 'krabban', z: plan.krabba.z }] : []), ...(plan.fors ? [{ id: 'strommen', z: plan.fors.z1 }] : []), ...(plan.rocka ? [{ id: 'rockan', z: plan.rocka.z - plan.rocka.langd }] : []), ...(plan.haj ? [{ id: 'hajen', z: plan.haj.springa.z }] : []), ...(ubat ? [{ id: 'ubaten', z: ubat.z }] : []),
  ],
});
