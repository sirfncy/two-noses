import { INST } from '../installningar';
import type { Yta } from './bana';
import { klam, type Skuttare } from './fjallvagar';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.blast;
/** Skaret där det blåser rakt emot: ytan och höjden på marken. */
export interface Blastplats { id: string; yta: Yta; y: number }

/**
 * Blåsten i skaret. Den lilla kommer inte fram själv, men bakom den stora är det lä hela vägen tillbaka.
 * Den stora orkar gå emot, men snön klistrar sig fast och till slut står den som en snögubbe, tills den lilla skäller loss den.
 * Mellan skallen kommer kastbyar. De syns i god tid, och då håller den stora knappen inne och tar spjärn. Annars blåser båda en bit tillbaka.
 * När båda är igenom mojnar det.
 */
export class Blasten {
  /** Hur hårt det blåser, från 1 till 0. */
  kraft = 1;
  /** Snön på den stora, från 0 till 1, och sekunder sedan den blev stående insnöad, eller 0. */
  sno = 0;
  fast = 0;
  /** Hur mycket lä den lilla har, från 0 till 1, och hur mycket vinden tar tag i var och en. */
  la = 0;
  readonly tar: [number, number] = [0, 0];
  /** Sekunder sedan det började mojna, eller 0. */
  mojnar = 0;
  /** Så länge har den lilla kämpat emot utan lä. */
  private emot = 0;
  /** Kastbyn: sekunder sedan den syntes, eller 0. Om den stora tar spjärn, och om de blåser bakåt just nu. */
  by = 0;
  spjarn = false;
  kastad = false;
  /** Den som tog spjärn i rätt ögonblick står kvar tills byn har dragit förbi, även med ett enda tryck. */
  private star = false;
  /** Så många byar som har tagit dem. För varje syns nästa lite längre innan. */
  missar = 0;
  /** En by mellan varje gång snön lossnar. */
  private haft = false;
  private tryckt = 9;
  /** Dit blåser den stora tillbaka om den inte står emot. */
  private hem = 0;
  private ensam = 0;
  private forrZ = 0;
  constructor(private v: Varld, private bygg: Byggare, readonly d: Blastplats, private skutt: Skuttare) {
    if (bygg.lost(d.id)) (this.kraft = 0), (this.mojnar = 99);
  }
  private get liten() { return this.v.med('skall'); }
  private get stor() { return this.v.med('klibb'); }
  /** Hur hårt det blåser där hunden är. Alldeles i början tar det i lite i taget. */
  vid(h: HundLage) {
    const [x0, x1, z0, z1] = this.d.yta;
    return h.x < x0 || h.x > x1 || Math.abs(h.y - this.d.y) > 3 ? 0 : this.kraft * klam((z1 - h.z) / 0.9, 0, 1) * klam((h.z - z0) / 0.4, 0, 1);
  }
  /** Den lilla går i lä, strax bakom den stora. */
  private tatt(L: HundLage) {
    return this.la > 0.5 && this.vid(L) > 0.02 && !this.skutt.nu[this.liten] && !L.ombord && L.z - this.v.hundar[this.stor].z < 1.6;
  }
  /** Den stora tar i så att det tar tid att komma igång, och den som går tätt bakom springer inte på den. */
  fotfaste(h: HundLage, i: 0 | 1) {
    return i === this.stor ? (this.vid(h) > 0.02 ? 0.3 : 1) : this.tatt(h) ? 0.2 : 1;
  }
  /** Så länge syns byn innan den är framme, och så länge blåser den. */
  get varnar() { return N.by.varnar * (1 + 0.12 * Math.min(5, this.missar)); }
  /** Hur hårt byn tar i, från 0 till 1. Den ökar när den närmar sig. */
  get byn() { return this.by ? klam(this.by / this.varnar, 0, 1) ** 2 * 0.5 + (this.by > this.varnar ? 0.5 * klam((this.varnar + N.by.blaser - this.by) / 0.25, 0, 1) : 0) : 0; }
  /** Den som står insnöad kommer ingenstans, och inte den som tar spjärn i en kastby heller. */
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (i !== this.stor) return false;
    this.tryckt = s.formaga ? 0 : this.tryckt + DT;
    this.spjarn = this.by > 0 && !this.kastad && h.paMarken && (this.star || s.hallerFormaga || this.tryckt < N.by.tryck || (this.missar >= N.by.sjalv && this.by > this.varnar - 0.2));
    if (this.spjarn) {
      Object.assign(h, { vx: 0, vy: 0, vz: 0, vinkel: Math.PI, paMarken: true, fast: '' });
      return true;
    }
    if (!this.fast) return false;
    this.bygg.knapp(i, s);
    Object.assign(h, { vx: 0, vy: 0, vz: 0, paMarken: true, fast: '' });
    return true;
  }
  skall(h: HundLage, i: 0 | 1) {
    const S = this.v.hundar[this.stor];
    if (this.fast && Math.hypot(h.x - S.x, h.z - S.z) < INST.forma.radie) this.loss(i);
  }
  private loss(i: 0 | 1) {
    const S = this.v.hundar[this.stor];
    this.fast = this.sno = 0;
    this.haft = false;
    this.bygg.hand('fjall:loss', S.x, S.y, S.z, i, +(i === this.stor));
    this.bygg.framsteg();
  }
  steg() {
    if (this.mojnar) {
      this.mojnar += DT;
      this.kraft = Math.max(0, 1 - this.mojnar / N.mojnar);
    }
    const { hundar } = this.v, { liten, stor, bygg } = this, S = hundar[stor], L = hundar[liten], [, , z0, z1] = this.d.yta, gick = this.forrZ - S.z;
    this.forrZ = S.z;
    // Den som har blåst bort kan springa ikapp i spåret efter vännen.
    const inne = S.z < z1 + 0.5 && S.z > z0 - 3 && Math.abs(S.y - this.d.y) < 2, vill = inne && L.z > S.z - 0.4 ? klam((N.la + 0.35 - Math.abs(L.x - S.x)) / 0.35, 0, 1) : 0;
    this.la += (vill - this.la) * Math.min(1, 14 * DT);
    for (const i of [0, 1] as const) {
      const h = hundar[i], vind = h.ombord || this.skutt.nu[i] ? 0 : this.vid(h) * (i === liten ? 1 - this.la : 1);
      this.tar[i] += (vind - this.tar[i]) * Math.min(1, 9 * DT);
      // Den stora går tungt emot, och lika lätt som vanligt åt alla andra håll.
      if (i === stor) h.vz = vind > 0.02 ? Math.max(h.vz, -N.stor - (1 - vind) * INST.rorelse.fart) : h.vz;
      else if (vind > 0.02) this.blas(h, i, vind);
      else this.emot = Math.max(0, this.emot - 2 * DT);
    }
    // I lä räcker det att gå rakt fram: den lilla dras in mot mitten och stannar tätt bakom i stället för att glida av vännens rygg.
    if (this.tatt(L)) {
      if (Math.abs(L.vx) < 3) bygg.skjuts(liten, klam((S.x - L.x) * 2, -1.3, 1.3), 0);
      if (L.z - S.z < 1.3) L.vz = Math.max(L.vz, Math.min(0, S.vz));
    }
    if (this.mojnar) return void (this.by = 0);
    this.byar(S, L);
    if (this.fast) {
      this.fast += DT;
      // Kommer ingen nyser den till slut loss sig själv.
      if (this.fast > N.nyser) this.loss(stor);
    } else if (Math.abs(gick) < 0.3 && S.paMarken && !S.ombord) {
      this.sno = klam(this.sno + (gick > 0 ? (gick / N.snoar) * Math.min(1, this.vid(S) * 2) : gick / 1.2), 0, this.by ? 0.92 : 1);
      if (this.sno >= 1) {
        this.fast = DT;
        bygg.hand('fjall:insnoad', S.x, S.y, S.z, stor);
      }
    }
    this.ensam = S.z < z0 && L.z >= z0 ? this.ensam + DT : 0;
    if (S.z >= z0 || (L.z >= z0 && this.ensam < N.ensam)) return;
    this.mojnar = DT;
    this.fast = this.sno = this.emot = 0;
    bygg.hand('fjall:mojnar', (S.x + L.x) / 2, this.d.y + 1, z0);
    bygg.framsteg();
  }
  /** Kastbyn kommer mitt emellan två skall. Tar den stora spjärn står den kvar och ger lä, annars glider båda bakåt och får försöka igen. */
  private byar(S: HundLage, L: HundLage) {
    const { bygg, stor, liten } = this, [, , , z1] = this.d.yta;
    if (!this.by) {
      if (this.haft || this.fast || this.sno < N.by.vid || !S.paMarken || S.ombord || this.vid(S) < 0.5) return;
      this.haft = true;
      this.kastad = this.star = false;
      this.by = DT;
      this.hem = Math.min(z1 + 0.2, S.z + 1);
      return bygg.hand('fjall:kastby', S.x, S.y, S.z - 4, undefined);
    }
    // Har den gått igenom, eller hämtas den av en bubbla, är byn förbi.
    if (S.ombord || S.bubbla || S.z < this.d.yta[2] || S.z > z1 + 1) return void (this.by = 0);
    const fore = this.by;
    this.by += DT;
    if (fore <= this.varnar && this.by > this.varnar) bygg.hand('fjall:bytar', S.x, S.y, S.z, undefined, +this.spjarn);
    if (!this.star && !this.kastad && this.by > this.varnar + N.by.sent + 0.04 * this.missar) {
      if (this.spjarn) this.star = true;
      else {
        this.kastad = true;
        this.missar++;
        this.haft = false;
        bygg.hand('fjall:bytog', S.x, S.y + 0.5, S.z, stor);
      }
    }
    if (this.kastad && S.z < this.hem) {
      // Hela vägen dit byn kom, annars gick det fortare att strunta i den.
      S.vz = Math.max(S.vz, 0);
      bygg.skjuts(stor, 0, N.by.kastar);
      if (L.z > S.z - 0.4 && L.z - S.z < 3) (L.vz = Math.max(L.vz, 0)), bygg.skjuts(liten, 0, N.by.kastar);
      if (this.by < this.varnar + 3) return;
    }
    if (this.by < this.varnar + N.by.blaser) return;
    this.by = 0;
    if (this.kastad) return;
    bygg.hand('fjall:stodemot', S.x, S.y + 0.4, S.z, stor);
    bygg.framsteg();
  }
  /** Den lilla springer för fullt men glider ändå bakåt. Efter en stund tappar den fotfästet och rullar hela vägen ut, in mot spåret efter vännen om den redan har gått. */
  private blas(h: HundLage, i: 0 | 1, vind: number) {
    const mot = klam(-h.vz / INST.rorelse.fart, 0, 1), S = this.v.hundar[this.stor], [, , z0, z1] = this.d.yta, ut = z1 + 1.2, x = h.x + (S.z < h.z && S.z > z0 - 3 ? klam(S.x - h.x, -2.4, 2.4) : 0);
    this.bygg.skjuts(i, 0, vind * (N.liten[0] + (N.liten[1] - N.liten[0]) * mot));
    this.emot = mot > 0.4 && vind > 0.45 ? this.emot + DT : Math.max(0, this.emot - DT);
    if (this.emot < N.orkar || h.z > ut) return;
    this.emot = 0;
    this.bygg.hand('fjall:blasibort', h.x, h.y + 0.5, h.z, i);
    this.skutt.ivag(h, i, [x, this.d.y, ut], 0.5 + (ut - h.z) * 0.07, 0.75, 1, () => this.bygg.hand('fjall:landar', h.x, h.y, h.z, i));
  }
  /** Dit var och en ska: den stora först, och den lilla tätt bakom i lä. Den stora väntar tills vännen är med. */
  mal(i: 0 | 1): { x: number; z: number } | null {
    const S = this.v.hundar[this.stor], L = this.v.hundar[this.liten], [, , z0, z1] = this.d.yta;
    if (i === this.liten) return S.z < z0 - 0.5 ? { x: S.x, z: z0 - 0.7 } : { x: S.x, z: Math.min(S.z + 1.25, z1 + 1.5) };
    const med = L.z < z0 || (L.z > S.z - 0.5 && L.z - S.z < 3 && Math.abs(L.x - S.x) < 1.3);
    return med ? { x: S.x, z: z0 - 2 } : S.z > z1 + 0.5 ? { x: klam(S.x, -3, 2), z: z1 + 0.2 } : null;
  }
  /** Inne i blåsten går datorns hund dit den ska utan att tänka på något annat. */
  kompis(i: 0 | 1, s: Styrning, vila: () => boolean): Styrning | null {
    const h = this.v.hundar[i], [, , z0, z1] = this.d.yta;
    if (this.mojnar || h.ombord || h.z > z1 + 0.5 || h.z < z0 - 0.2 || Math.abs(h.y - this.d.y) > 2) return null;
    // Den stora ser byn komma, och tar spjärn tills den har dragit förbi.
    if (i === this.stor && this.by > 0.4) return { ...s, x: 0, z: 0, hopp: 0, formaga: this.tryckt > 1 && !this.spjarn ? 1 : 0, hallerFormaga: true };
    const mal = this.mal(i), dx = mal ? mal.x - h.x : 0, dz = mal ? mal.z - h.z : 0, l = Math.hypot(dx, dz), f = l < 0.12 ? 0 : Math.min(1, l * 2.4) / l;
    return { ...s, x: dx * f, z: dz * f, formaga: i === this.liten && this.fast > 0.8 && vila() ? 1 : 0 };
  }
  losta() {
    return this.mojnar ? [this.d.id] : [];
  }
}
