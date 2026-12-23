import { INST } from '../installningar';

/** Det spelreglerna får veta om en spelare i ett steg. */
export interface Styrning {
  /** Spakens riktning, -1 till 1. Positivt z är mot kameran. */
  x: number;
  z: number;
  /** Nya tryck sedan förra steget. */
  hopp: number;
  formaga: number;
  hallerFormaga: boolean;
  /** Hoppknappen hålls nere. */
  hallerHopp?: boolean;
  /** Datorns hund har fastnat och vill hämtas till vännen av en bubbla. En spelare skickar aldrig det här. */
  hamtas?: boolean;
}
export const STILLA: Styrning = { x: 0, z: 0, hopp: 0, formaga: 0, hallerFormaga: false };

/**
 * Handlingsknappen när den ska hållas inne. På Liten tass räcker ett tryck: det fäster, och nästa släpper.
 * Tryck som kommer tätt räknas som ett, så att även den som trycker och trycker håller i. Allt som går att hålla i läser knappen härigenom.
 */
export class Vaxel {
  pa = false;
  /** Sekunder sedan det senaste trycket, sedan den fäste och sedan den släpptes med ett tryck. */
  private tryck = Infinity;
  private fast = 0;
  private slappt = Infinity;
  /** Varje steg som det finns något att hålla i. Sant så länge hunden gör det. */
  las(vaxla: boolean, s: Styrning) {
    const { paus, langst, dubbel } = INST.vaxel;
    this.tryck += INST.steg;
    this.fast += INST.steg;
    this.slappt += INST.steg;
    if (!vaxla) this.pa = false;
    else if (s.formaga > 0) {
      if (this.pa && (this.tryck > paus || this.fast > langst)) (this.pa = false), (this.slappt = 0);
      else if (!this.pa && this.slappt > dubbel) this.tag();
      this.tryck = 0;
    }
    return s.hallerFormaga || this.pa;
  }
  /** Som ett tryck som fäster, när något annat gjorde att hunden tog tag. */
  tag(pa = true) {
    this.pa = pa;
    this.tryck = this.fast = 0;
  }
}

/**
 * Hela läget skickas varje gång: session, löpnummer, spak, antal tryck, vilka knappar som hålls in (1 är handlingsknappen, 2 är hopp och 3 är båda) och svarstid.
 * Trycken räknas, så ett tappat paket kan aldrig tappa ett tryck.
 */
export type StyrPaket = [session: string, nr: number, x: number, z: number, hopp: number, formaga: number, haller: number, svarstid: number];

const klam = (v: number) => Math.max(-1, Math.min(1, v));

export const arStyrPaket = (p: unknown): p is StyrPaket =>
  Array.isArray(p) && p.length === 8 && typeof p[0] === 'string' && p.slice(1).every((v) => typeof v === 'number' && Number.isFinite(v));

/** Tar emot paket från en telefon och gör om dem till styrning. Tål tappade, dubbla och omkastade paket. */
export class StyrMottagare {
  svarstid = 0;
  tappade = 0;
  private session = '';
  private nr = 0;
  private x = 0;
  private z = 0;
  private haller = 0;
  private hopp = 0;
  private formaga = 0;
  private lastHopp = 0;
  private lastFormaga = 0;
  private senast = -Infinity;

  /** En ny session (telefonen laddade om eller valde hund) börjar räkna från noll. Samma session fortsätter. */
  borja(session: string) {
    if (session === this.session) return;
    this.session = session;
    this.nr = this.hopp = this.formaga = this.lastHopp = this.lastFormaga = this.x = this.z = this.tappade = 0;
    this.haller = 0;
    this.senast = -Infinity;
  }

  ta(p: StyrPaket, nu: number): boolean {
    const [session, nr, x, z, hopp, formaga, haller, svarstid] = p;
    if (session !== this.session || nr <= this.nr) return false;
    this.tappade += nr - this.nr - 1;
    this.nr = nr;
    this.x = klam(x);
    this.z = klam(z);
    this.hopp = Math.max(this.hopp, hopp);
    this.formaga = Math.max(this.formaga, formaga);
    this.haller = haller;
    this.svarstid = svarstid;
    this.senast = nu;
    return true;
  }

  tystnad(nu: number) {
    return nu - this.senast;
  }

  /** Läser av styrningen och förbrukar de nya trycken. */
  las(nu: number): Styrning {
    const tyst = this.tystnad(nu) > INST.nat.stannaEfter;
    const s = {
      x: tyst ? 0 : this.x,
      z: tyst ? 0 : this.z,
      hopp: this.hopp - this.lastHopp,
      formaga: this.formaga - this.lastFormaga,
      hallerFormaga: !tyst && (this.haller & 1) > 0,
      hallerHopp: !tyst && (this.haller & 2) > 0,
    };
    this.lastHopp = this.hopp;
    this.lastFormaga = this.formaga;
    return s;
  }
}

/** Slår ihop telefon och tangentbord. Den som gör störst utslag styr. */
export function slaIhop(a: Styrning, b: Styrning): Styrning {
  const s = Math.hypot(b.x, b.z) > Math.hypot(a.x, a.z) ? b : a;
  return { x: s.x, z: s.z, hopp: a.hopp + b.hopp, formaga: a.formaga + b.formaga, hallerFormaga: a.hallerFormaga || b.hallerFormaga, hallerHopp: a.hallerHopp || b.hallerHopp };
}
