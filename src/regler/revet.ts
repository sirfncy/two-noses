import { INST } from '../installningar';
import type { Block } from './bana';
import { Havshyss, type Hyssplan } from './havshyss';
import { Roddbat, type Batplan } from './roddbat';
import type { H2, Handtag, Krok, P3, Simning } from './simning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, P = INST.hav.pussel;
const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Går mot målet med en viss fart i varje steg. */
const narma = (v: number, mal: number, upp: number, ner = upp) => v + klam(mal - v, -ner * DT, upp * DT);
const mjuk = (v: number) => { const q = klam(v, 0, 1); return q * q * (3 - 2 * q); };
const BADA = [0, 1] as const;

/** Allt som finns att göra i vattnet, som data. Det som saknas finns inte i banan. */
export interface Havsplan {
  /** Böjliga spön med en klocka i toppen. Slangen fastnar, böjer dem och släpper: pling. Godiset ligger i klockan. */
  spon: { x: number; z: number; h: number; godis?: number }[];
  /** Korken i botten. Under den väntar en pelare av bubblor, som bär hundarna över muren. fram är hur långt bakåt den för dem högst upp. */
  propp?: { x: number; z: number; r: number; pelare: { r: number; topp: number; fram: number } };
  /** Ankaret som sitter fast i sanden, och sköldpaddan som är bunden till det och täpper till öppningen. */
  ankare?: { x: number; z: number; till: number; padda: { x: number; z: number; r: number } };
  /** Jättemusslan med ett guldben: slangen lyfter locket. */
  jatte?: { x: number; z: number; r: number; ben: number };
  /** Roddbåten som håller fast nätet i öppningen. */
  bat?: Batplan;
  snackor: Snackplats[];
  /** Snäckor som ser likadana ut men bara rapar. */
  lockbeten: P3[];
  /** Porten, en jättemussla på högkant. Den vaknar när alla pärlor är där, och skalen är där den står när den har slagit upp sig. */
  port?: Block;
  skalen?: Block[];
  maneter: Manetplats[];
  /** hal är var hålet i revet är. lugnt är där strömmen har ebbat ut: vid det första x är den som starkast, och vid det andra är den borta. */
  strom?: { hal: number; z0: number; z1: number; fart: number; lugnt: [number, number]; ring: { x: number; z: number }; ben: number };
  /** Gångspelet. port är vindbryggan när den står upp i kanjonen, och bro när den ligger ner och går att springa på. */
  spel?: { x: number; z: number; r: number; port: Block; bro: Block };
  /** Blåsfisken som bär hundarna över kammen. topp är hur högt den stiger och till var den pyser ihop. */
  ballong?: { x: number; y: number; z: number; topp: number; till: number };
  hyss?: Hyssplan;
  /** Murarna tvärs över botten, som z. Över dem kommer man bara på det sätt som pusslet ger. */
  murar?: number[];
}
/** vrid är hållet gapet vetter åt, som en hunds vinkel. hall är där svansen tar tag i skalet. */
export interface Snackplats { id: string; x: number; y: number; z: number; vrid: number; hall: { x: number; z: number } }
/** kraft är farten uppåt för den lilla och den stora. */
export interface Manetplats { x: number; y: number; z: number; r: number; kraft: [liten: number, stor: number] }

/** Ett böjligt spö med en klocka. */
export class Spo {
  readonly krok: Krok;
  /** Så långt har toppen böjts åt sidan, i meter. */
  readonly boj: [number, number] = [0, 0];
  private fart: [number, number] = [0, 0];
  private vila = 0;
  private spant = 0;
  /** Så många gånger har den plingat. */
  ringt = 0;
  constructor(readonly p: Havsplan['spon'][number], readonly nr: number, private r: Revet) {
    this.krok = { id: `spo${nr}`, x: p.x, z: p.z, y: [0.2, p.h - 0.2], r: 0.12, kan: () => this.vila <= 0 };
  }
  steg() {
    const { simning: s, v, bygg } = this.r, { boj, fart, p } = this, drar = s.krok === this.krok, mal = [0, 0];
    this.vila -= DT;
    if (drar) {
      const mx = (v.hundar[0].x + v.hundar[1].x) / 2 - p.x, mz = (v.hundar[0].z + v.hundar[1].z) / 2 - p.z, l = Math.hypot(mx, mz) || 1, langt = s.spand * P.spoBoj;
      (mal[0] = (mx / l) * langt), (mal[1] = (mz / l) * langt);
      this.spant = s.spand > 0.85 ? this.spant + DT : 0;
      if (this.spant > P.spoSlapp) {
        this.vila = 1.2;
        this.spant = 0;
        this.ringt++;
        bygg.hand('hav:klocka', p.x, p.h, p.z, undefined, this.nr);
        this.r.ge(p.godis, p.x, p.h, p.z);
      }
    }
    for (const n of BADA) {
      fart[n] += ((mal[n] - boj[n]) * (drar ? 90 : 70) - fart[n] * (drar ? 14 : 2.6)) * DT;
      boj[n] += fart[n] * DT;
    }
  }
}

/** Korken: båda simmar uppåt med slangen under huvudet, och så säger det plopp. */
export class Propp {
  readonly krok: Krok;
  /** 0 = nere, 1 = den lossnar. */
  lyft = 0;
  borta: boolean;
  /** Sekunder sedan den for i väg. */
  tid = 0;
  /** Hur många som drar just nu. */
  drar = 0;
  private kropp: Kroppen;
  constructor(readonly p: NonNullable<Havsplan['propp']>, private r: Revet) {
    this.borta = r.bygg.lost('proppen');
    if (this.borta) this.tid = 99;
    this.krok = { id: 'proppen', x: p.x, z: p.z, y: [0.2, 1.7], kant: true, upp: true, fram: Infinity, r: p.r, kan: () => !this.borta };
    this.kropp = r.bygg.rund(p.x, 2.2, p.z, p.r, 2.4, !this.borta);
    r.simning.vatten.push((h) => this.bubblor(h));
  }
  steg() {
    if (this.borta) return void (this.tid += DT);
    this.drar = this.r.drar(this.krok, 'upp');
    this.lyft = narma(this.lyft, this.drar === 2 ? 1 : this.drar * 0.25, 1 / P.proppTid, 0.5);
    if (this.lyft < 0.999) return;
    this.borta = true;
    this.kropp.form.setEnabled(false);
    this.r.bygg.hand('hav:propp', this.p.x, 1.2, this.p.z);
    this.r.bygg.framsteg();
  }
  /** Bubblorna bär uppåt, och högst upp för de hundarna framåt över muren. Den som är för låg för kanten lyfts lite mer, så att ingen blir hängande under den. */
  private bubblor(h: HundLage): P3 | null {
    if (!this.borta) return null;
    const { x, z, pelare: q } = this.p, k = Math.min(1, this.tid / 0.8), over = mjuk((h.y - q.topp + 2.2) / 1.6);
    const inne = mjuk((q.r - Math.hypot(h.x - x, h.z - z)) / 0.8) * (1 - mjuk((h.y - q.topp) / 1.2));
    const bort = over * mjuk((z + q.r - h.z) / 1) * mjuk((h.z - (z - q.fram)) / 1.5) * mjuk((q.r + 1.5 - Math.abs(h.x - x)) / 1) * (1 - mjuk((h.y - q.topp - 1.5) / 1));
    const lyft = 1.6 + 2.4 * (1 - mjuk((h.y - q.topp + 0.2) / 1.2));
    return inne + bort <= 0 ? null : [0, (inne * P.pelare + bort * lyft) * k, -bort * P.pelareFram * k];
  }
}

/** Ankaret håller kvar sköldpaddan. Dras det loss ur sanden stiger hon och simmar sin väg, och öppningen är fri. */
export class Ankare {
  readonly krok: Krok;
  z: number;
  los: boolean;
  tid = 0;
  drar = 0;
  fart = 0;
  private kropp: Kroppen;
  private padda: Kroppen;
  constructor(readonly p: NonNullable<Havsplan['ankare']>, private r: Revet) {
    this.los = r.bygg.lost('ankaret');
    this.z = this.los ? p.till : p.z;
    if (this.los) this.tid = 99;
    const jag = this;
    this.krok = { id: 'ankaret', x: p.x, get z() { return jag.z; }, y: [0.2, 2.1], kant: true, fram: Infinity, r: 0.24, kan: () => !this.los };
    this.kropp = r.bygg.rund(p.x, 2.4, this.z, 0.4, 2.6, !this.los);
    this.padda = r.bygg.rund(p.padda.x, 6.4, p.padda.z, p.padda.r, 6.6, !this.los);
  }
  /** 0 = där det satt, 1 = lossnar. */
  get dragen() {
    return (this.p.z - this.z) / (this.p.z - this.p.till);
  }
  steg() {
    if (this.los) {
      this.tid += DT;
      if (this.tid > P.paddaBort) this.padda.form.setEnabled(false);
      return;
    }
    this.drar = this.r.drar(this.krok, [0, -1]);
    this.fart = narma(this.fart, this.drar === 2 ? P.ankarFart : 0, 3, 8);
    this.z -= this.fart * DT;
    if (this.fart > 0) this.kropp.form.setTranslation({ x: this.p.x, y: 1.1, z: this.z });
    if (this.z > this.p.till) return;
    this.los = true;
    this.kropp.form.setEnabled(false);
    this.r.bygg.hand('hav:ankare', this.p.x, 0.5, this.z);
    this.r.bygg.framsteg();
  }
}

/** Jättemusslan: slangen ligger under läppen, och när båda simmar uppåt gapar hon och släpper ett guldben. */
export class Jattemussla {
  readonly krok: Krok;
  oppen = 0;
  drar = 0;
  constructor(readonly p: NonNullable<Havsplan['jatte']>, private r: Revet) {
    this.krok = { id: 'jattemusslan', x: p.x, z: p.z + p.r * 0.72, y: [0.2, 1.9], kant: true, upp: true, fram: 2, r: 0.5, kan: () => !this.tom };
    r.bygg.rund(p.x, 1.35, p.z, p.r, 1.6, true);
  }
  get tom() {
    return this.r.v.ben.has(this.p.ben);
  }
  steg() {
    this.drar = this.r.drar(this.krok, 'upp');
    this.oppen = narma(this.oppen, this.drar === 2 ? 1 : this.drar * 0.2, 1 / P.musslaTid, 0.6);
    if (this.oppen < 0.999 || this.tom) return;
    this.r.v.ben.add(this.p.ben);
    this.r.bygg.hand('ben', this.p.x, 1.4, this.p.z + 0.6);
    this.r.bygg.framsteg();
  }
}

/** En snäcka med en pärla. Skallet väcker den, den stora håller upp skalet och den lilla simmar in. */
export class Snacka {
  /** Sekunder som den är vaken, och sover igen sedan. */
  vaken = 0;
  /** 0 = stängd, 1 = helt öppen. */
  glipa = 0;
  haller = false;
  tagen: boolean;
  /** Sekunder sedan pärlan togs. */
  tid = 0;
  private lock: Kroppen;
  constructor(readonly p: Snackplats, readonly nr: number, private r: Revet) {
    this.tagen = r.bygg.lost(p.id);
    if (this.tagen) (this.tid = 99), (this.glipa = 1);
    r.bygg.rund(p.x, p.y + 0.24, p.z, P.snackR, 0.8, true);
    this.lock = r.bygg.rund(p.x, p.y + 1.5, p.z, P.snackR * 0.92, 1.3, !this.tagen);
  }
  /** Mitt i gapet, en bit framför skalet. */
  fore(d: number): [number, number] {
    return [this.p.x + Math.sin(this.p.vrid) * d, this.p.z + Math.cos(this.p.vrid) * d];
  }
  skall(h: HundLage) {
    const { x, y, z } = this.p;
    if (this.tagen || Math.hypot(h.x - x, h.z - z) > INST.forma.radie + P.snackR || Math.abs(h.y - y) > 4) return;
    if (this.vaken <= 0) this.r.bygg.framsteg();
    this.vaken = P.vaken;
    this.r.bygg.hand('hav:svar', x, y + 1, z, undefined, this.nr);
  }
  steg() {
    const { v, bygg } = this.r, { x, y, z } = this.p;
    if (this.tagen) {
      this.tid += DT;
      this.glipa = narma(this.glipa, 0.75, 1);
      return;
    }
    const stor = v.hundar[v.med('klibb')], liten = v.hundar[v.med('skall')], inne = Math.hypot(liten.x - x, liten.z - z) < P.snackR + 0.25 && Math.abs(liten.y - y - 0.4) < 1.5, fore = this.haller;
    this.haller = stor.fast === this.p.id;
    // Så länge någon håller i den somnar den inte.
    this.vaken = this.haller ? Math.max(this.vaken, 1.5) : Math.max(0, this.vaken - DT);
    if (this.haller && !fore) bygg.hand('hav:knarr', x, y + 1, z, undefined, this.nr);
    this.glipa = narma(this.glipa, this.haller ? 1 : this.vaken > 0 ? 0.2 : 0, 1.7, 2.4);
    this.lock.form.setEnabled(this.glipa < 0.7 && !inne);
    if (this.glipa > 0.7) {
      if (Math.hypot(liten.x - x, liten.z - z) > 0.85 || Math.abs(liten.y - y - 0.4) > 1.3) return;
      this.tagen = true;
      this.lock.form.setEnabled(false);
      bygg.hand('hav:parla', x, y + 0.8, z, undefined, this.nr);
      bygg.framsteg();
    } else if (inne && !this.haller) {
      // Skalet smäller igen: den som var på väg in spottas ut med en massa bubblor.
      const ut = [Math.sin(this.p.vrid), Math.cos(this.p.vrid)];
      if (this.glipa < 0.6 && liten.vx * ut[0] + liten.vz * ut[1] < 3) {
        liten.vx = ut[0] * P.spott;
        liten.vz = ut[1] * P.spott;
        liten.vy = 2.5;
        if (fore || this.glipa > 0.3) bygg.hand('hav:spott', x, y + 0.8, z, v.med('skall'), this.nr);
      }
    }
  }
}

/** En klocka av gelé som kastar upp den som landar på den. */
export class Manet {
  /** Sekunder sedan någon studsade, och hur hårt. */
  tid = 9;
  hart = 0;
  private vila = [0, 0];
  constructor(readonly p: Manetplats, readonly nr: number, private r: Revet) {}
  /** Den gungar sakta upp och ner. */
  get y() {
    return this.p.y + Math.sin(this.r.v.stegNr * DT * 0.9 + this.nr * 1.7) * 0.16;
  }
  steg() {
    this.tid += DT;
    this.r.v.hundar.forEach((h, i) => {
      this.vila[i] -= DT;
      const topp = this.y;
      if (this.vila[i] > 0 || Math.hypot(h.x - this.p.x, h.z - this.p.z) > this.p.r + 0.15 || h.y > topp + 0.25 || h.y < topp - 0.85 || h.vy > 1.5) return;
      const liten = this.r.v.typer[i].storlek === 'liten';
      h.vy = this.p.kraft[liten ? 0 : 1];
      h.antalHopp++;
      this.vila[i] = 0.5;
      this.tid = 0;
      this.hart = liten ? 0.7 : 1;
      this.r.simning.sim[i].tag = 0;
      this.r.bygg.hand('hav:studs', h.x, topp, h.z, i, this.nr);
    });
  }
}

/**
 * Strömmen ur hålet i revet. Den stora står stadigt på botten, och håller den i ringen täpper den till hålet med kroppen.
 * Den är starkare än simtagen, så den ebbar ut innan den når kanten. Annars trycks man fast bakom en sten där och kommer aldrig loss.
 */
export class Strom {
  dampad = 0;
  constructor(readonly p: NonNullable<Havsplan['strom']>, private r: Revet) {
    r.simning.vatten.push((h) => {
      const [stark, lugn] = p.lugnt, f = mjuk((p.z0 - h.z) / 1.6) * mjuk((h.z - p.z1) / 1.6) * mjuk((h.x - lugn) / (stark - lugn)) * (1 - mjuk(this.dampad));
      return f > 0.01 ? [-p.fart * f, 0, 0] : null;
    });
  }
  get haller() {
    return this.r.v.hundar.some((h) => h.fast === 'ringen');
  }
  steg() {
    const fore = this.dampad;
    this.dampad = narma(this.dampad, this.haller ? 1 : 0, 2.2, 1.1);
    if (fore === 0 && this.dampad > 0) this.r.bygg.hand('hav:tyst', this.p.ring.x, 1, this.p.ring.z);
  }
}

/** Gångspelet: slangen ligger runt pelaren, och simmar båda runt åt samma håll vrider den sig och drar ner vindbryggan i öppningen. Den sista biten faller den av sig själv. */
export class Spel {
  readonly krok: Krok;
  vrid = 0;
  /** Hur långt ner bryggan är dragen, 0 till 1. Spärren gör att den aldrig går tillbaka. */
  dragen = 0;
  klar: boolean;
  tid = 0;
  fart = 0;
  private klick = 0;
  private port: Kroppen;
  private bro: Kroppen;
  constructor(readonly p: NonNullable<Havsplan['spel']>, private r: Revet) {
    this.klar = r.bygg.lost('spelet');
    if (this.klar) (this.dragen = 1), (this.tid = 99);
    this.krok = { id: 'spelet', x: p.x, z: p.z, y: [0.2, 2.6], kant: true, fram: 2, r: p.r, kan: () => !this.klar };
    r.bygg.rund(p.x, 3.1, p.z, p.r * 0.92, 3.3, true);
    this.port = r.bygg.block(p.port);
    this.port.form.setEnabled(!this.klar);
    this.bro = r.bygg.block(p.bro);
    this.bro.form.setEnabled(this.klar);
  }
  /** Åt vilket håll en hund simmar runt pelaren: plus är motsols sett uppifrån, och 0 är inte alls. */
  runt(i: H2) {
    const h = this.r.v.hundar[i], dx = h.x - this.p.x, dz = h.z - this.p.z, l = Math.hypot(dx, dz) || 1, [x, z] = this.r.simning.sim[i].vill;
    return (x * dz - z * dx) / l;
  }
  steg() {
    if (this.klar) {
      const fore = this.tid;
      this.tid += DT;
      if (fore < P.bryggFall && this.tid >= P.bryggFall) this.r.bygg.hand('hav:brygga', this.p.bro.x, 0.4, this.p.bro.z);
      return;
    }
    const om = this.r.simning.krok === this.krok, a = this.runt(0), b = this.runt(1), ihop = om && a * b > 0 && Math.min(Math.abs(a), Math.abs(b)) > 0.3;
    this.fart = narma(this.fart, ihop ? Math.sign(a) * P.spelFart : 0, 4, 6);
    this.vrid += this.fart * DT;
    this.dragen = Math.min(1, this.dragen + (Math.abs(this.fart) * DT) / (2 * Math.PI * P.spelVarv));
    if (Math.floor(this.dragen * 14) > this.klick) {
      this.klick = Math.floor(this.dragen * 14);
      this.r.bygg.hand('hav:spak', this.p.x, 2, this.p.z, undefined, this.klick);
      this.r.bygg.framsteg();
    }
    if (this.dragen < 1) return;
    this.klar = true;
    this.port.form.setEnabled(false);
    this.bro.form.setEnabled(true);
    this.r.bygg.hand('hav:spel', this.p.port.x, 3, this.p.port.z);
  }
}

/**
 * Blåsfisken som ballong: den stora håller i den med svansen, och den lilla skrämmer den stor med ett skall.
 * Då stiger den med dem båda, men den krymper hela tiden, så den lilla måste skälla igen på vägen upp. Över kammen pyser den ihop.
 */
export class Ballong {
  x: number;
  y: number;
  z: number;
  readonly fart: P3 = [0, 0, 0];
  /** 0 = liten, 1 = alldeles nyss uppblåst. */
  stor = 0;
  haller = false;
  /** Sekunder sedan den pös iväg. Då är den på väg hem. */
  pys = 99;
  constructor(readonly p: NonNullable<Havsplan['ballong']>, private r: Revet) {
    ({ x: this.x, y: this.y, z: this.z } = p);
    r.simning.vatten.push((h, i) => this.lyfter(h, i));
  }
  get hemma() {
    return this.pys > P.ballongHem;
  }
  skall(h: HundLage) {
    if (!this.hemma || Math.hypot(h.x - this.x, h.z - this.z) > INST.forma.radie || Math.abs(h.y - this.y) > 5) return;
    this.stor = 1;
    this.r.bygg.hand('hav:ballong', this.x, this.y, this.z);
    this.r.bygg.framsteg();
  }
  /** Fisken lyfter hela slangen, så den lilla dras upp bredvid den som håller. */
  lyfter(h: HundLage, i: H2): P3 | null {
    const { v } = this.r, van = v.hundar[i ? 0 : 1];
    if (!this.haller || v.typer[i].formaga !== 'skall' || van.y < this.p.y - P.ballongUnder + 0.5) return null;
    const d = (a: number, b: number, m: number) => Math.max(-m, Math.min(m, a - b));
    return [d(van.x - 1.5, h.x, 1) * 1.6, d(van.y - 0.2, h.y, 1.2) * 2.6 + INST.hav.sjunk, d(van.z + 0.2, h.z, 1) * 2.4];
  }
  steg() {
    const { v } = this.r, { p, fart } = this;
    this.pys += DT;
    if (this.pys <= P.ballongHem) return;
    const stor = v.hundar[v.med('klibb')];
    this.haller = stor.fast === 'ballongen';
    this.stor = Math.max(0, this.stor - DT / P.ballongKrymp);
    // Den för dem framåt först när båda är högre än kammen.
    const over = this.z < p.z - 2, uppe = this.y > p.topp - 0.7 && v.hundar.every((h) => h.y > p.topp - P.ballongUnder - 1.2), vill: P3 = this.haller
      ? [(p.x - this.x) * 0.6, over || this.y > p.topp ? (p.topp + 0.5 - this.y) * 0.8 : this.stor > 0.3 ? P.ballongUpp : this.stor > 0 ? 0.35 : -1.1, uppe || over ? -P.ballongFram : 0]
      // Släpper den stora far fisken hem igen, över kammen och inte igenom den.
      : this.z < p.z - 1.2
      ? [0, (p.topp + 0.4 - this.y) * 2, this.y > p.topp - 0.6 ? 3 : 0]
      : [(p.x - this.x) * 1.5, (p.y + this.stor * 1.1 - this.y) * 1.5, (p.z - this.z) * 1.5];
    if (this.haller && this.y <= p.y + 0.02 && vill[1] < 0) vill[1] = 0;
    for (const n of [0, 1, 2]) fart[n] += (vill[n] - fart[n]) * (1 - Math.exp(-3 * DT));
    this.x += fart[0] * DT;
    this.y += fart[1] * DT;
    this.z += fart[2] * DT;
    if (!this.haller || this.z > p.till) return;
    // Framme: luften går ur, och hundarna sjunker mjukt ner på andra sidan.
    this.pys = 0;
    this.stor = 0;
    this.r.bygg.hand('hav:pys', this.x, this.y, this.z);
    this.r.bygg.framsteg();
    ({ x: this.x, y: this.y, z: this.z } = p);
    fart.fill(0);
    this.haller = false;
  }
}

/** Pusslen i de tre första scenerna. */
export class Revet {
  readonly spon: Spo[];
  readonly propp?: Propp;
  readonly ankare?: Ankare;
  readonly jatte?: Jattemussla;
  readonly bat?: Roddbat;
  readonly snackor: Snacka[];
  /** Sekunder sedan varje lockbete rapade. */
  readonly rap: number[];
  /** Porten av korall: hur öppen den är. En tredjedel för varje pärla som är framme. */
  oppen = 0;
  readonly maneter: Manet[];
  readonly strom?: Strom;
  readonly spel?: Spel;
  readonly ballong?: Ballong;
  readonly hyss?: Havshyss;
  private portkropp?: Kroppen;
  /** Skalen när de står öppna, längs väggarna. */
  private skalen: Kroppen[] = [];

  constructor(readonly plan: Havsplan, readonly v: Varld, readonly bygg: Byggare, readonly simning: Simning) {
    this.spon = plan.spon.map((p, i) => new Spo(p, i, this));
    if (plan.propp) this.propp = new Propp(plan.propp, this);
    if (plan.ankare) this.ankare = new Ankare(plan.ankare, this);
    if (plan.jatte) this.jatte = new Jattemussla(plan.jatte, this);
    if (plan.bat) this.bat = new Roddbat(plan.bat, v, bygg);
    this.snackor = plan.snackor.map((p, i) => new Snacka(p, i, this));
    this.rap = plan.lockbeten.map(([x, y, z]) => (bygg.rund(x, y + 1.5, z, P.snackR * 0.92, 1.8, true), 99));
    this.maneter = plan.maneter.map((p, i) => new Manet(p, i, this));
    if (plan.strom) this.strom = new Strom(plan.strom, this);
    if (plan.spel) this.spel = new Spel(plan.spel, this);
    if (plan.port) {
      this.portkropp = bygg.block(plan.port);
      this.oppen = this.parlor() / Math.max(1, this.snackor.length);
      this.portkropp.form.setEnabled(this.oppen < 1);
      this.skalen = (plan.skalen ?? []).map((q) => bygg.block(q));
      for (const q of this.skalen) q.form.setEnabled(this.oppen >= 1);
    }
    simning.krokar.push(...[...this.spon, this.propp, this.ankare, this.jatte, this.spel].flatMap((q) => (q ? [q.krok] : [])));
    if (plan.ballong) this.ballong = new Ballong(plan.ballong, this);
    if (plan.hyss) this.hyss = new Havshyss(plan.hyss, v, bygg, simning);
    simning.grepp = () => this.grepp();
    simning.murar = plan.murar ?? [];
    // Runt gångspelet går det tungt.
    simning.trogt = () => (this.spel && simning.krok === this.spel.krok ? P.spelTrogt : this.ankare && simning.krok === this.ankare.krok ? 0.8 : 1);
  }

  /** Hur många hundar som drar åt det hållet i det slangen ligger runt. */
  drar(k: Krok, hall: 'upp' | [number, number]) {
    return this.simning.krok === k ? BADA.filter((i) => this.simning.drar(i, hall)).length : 0;
  }
  /** Ger hundarna ett godis som kapitlet har hand om. */
  ge(n: number | undefined, x: number, y: number, z: number) {
    if (n === undefined || this.v.godis.has(n)) return;
    this.v.godis.add(n);
    this.bygg.hand('godis', x, y, z);
  }
  /** Pärlorna som har hunnit fram till porten. */
  parlor() {
    return this.snackor.filter((q) => q.tagen && q.tid > P.parlaTid).length;
  }

  steg() {
    for (const q of [...this.spon, this.propp, this.ankare, this.jatte, this.bat, ...this.snackor, ...this.maneter, this.strom, this.spel, this.ballong, this.hyss]) q?.steg();
    for (let i = 0; i < this.rap.length; i++) this.rap[i] += DT;
    if (!this.portkropp || this.oppen >= 1) return;
    const n = this.parlor() / this.snackor.length, fore = this.oppen;
    this.oppen = narma(fore, n, 0.5);
    if (Math.floor(fore * 3 + 0.02) < Math.floor(this.oppen * 3 + 0.02)) this.bygg.hand('hav:port', this.plan.port!.x, 3, this.plan.port!.z, undefined, Math.round(this.oppen * 3));
    if (this.oppen < 1) return;
    this.portkropp.form.setEnabled(false);
    for (const q of this.skalen) q.form.setEnabled(true);
    this.bygg.framsteg();
  }
  skall(h: HundLage) {
    for (const q of this.snackor) q.skall(h);
    this.ballong?.skall(h);
    this.hyss?.skall(h);
    this.plan.lockbeten.forEach(([x, y, z], i) => {
      if (Math.hypot(h.x - x, h.z - z) > INST.forma.radie || this.rap[i] < 1.4) return;
      this.rap[i] = 0;
      this.bygg.hand('hav:rap', x, y + 1, z, undefined, i);
    });
  }
  grepp(): Handtag[] {
    const { strom, ballong: b } = this;
    return [
      ...this.snackor.filter((q) => !q.tagen && q.vaken > 0).map((q) => ({ id: q.p.id, x: q.p.hall.x, z: q.p.hall.z, r: P.nara, y: q.p.y })),
      ...(strom ? [{ id: 'ringen', x: strom.p.ring.x, z: strom.p.ring.z, r: P.nara, y: 0 }] : []),
      // Svansen når upp till fisken: hunden hänger en bit under den.
      ...(b?.hemma ? [{ id: 'ballongen', x: b.x, z: b.z, r: P.nara, y: b.y - P.ballongUnder, fart: b.fart }] : []),
    ];
  }
  /** Runda saker att simma runt, för datorns hund: x, z, radie och hur höga de är. */
  runt(): [number, number, number, number][] {
    const { propp, ankare, jatte, spel } = this;
    return [
      ...(propp && !propp.borta ? [[propp.p.x, propp.p.z, 1.1, 2.4] as [number, number, number, number]] : []),
      ...(ankare && !ankare.los ? [[ankare.p.x, ankare.z, 0.5, 2.6], [ankare.p.padda.x, ankare.p.padda.z, ankare.p.padda.r, 9]] as [number, number, number, number][] : []),
      ...(jatte ? [[jatte.p.x, jatte.p.z, jatte.p.r, 2.4] as [number, number, number, number]] : []),
      ...(spel ? [[spel.p.x, spel.p.z, spel.p.r, 3.1] as [number, number, number, number]] : []),
      ...this.snackor.map((q): [number, number, number, number] => [q.p.x, q.p.z, P.snackR, q.p.y + 1.5]),
      ...this.plan.lockbeten.map(([x, y, z]): [number, number, number, number] => [x, z, P.snackR * 0.92, y + 1.5]),
    ];
  }
  losta() {
    return [
      ...(this.propp?.borta ? ['proppen'] : []), ...(this.ankare?.los ? ['ankaret'] : []), ...(this.bat?.loss ? ['baten'] : []), ...this.snackor.filter((q) => q.tagen).map((q) => q.p.id), ...(this.spel?.klar ? ['spelet'] : []),
    ];
  }
}
