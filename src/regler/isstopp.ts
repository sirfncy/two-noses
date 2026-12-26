import { INST } from '../installningar';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.isstopp;
/** Det enda som isstoppen behöver veta om blocket som glider. */
interface Blocket { x: number; z: number; vx: number; vz: number; klar: boolean; d: { b: number } }

/**
 * En istapp som hänger från en krok av is över rännan. Den lilla skäller ner den. Då hugger den fast i isen och är ett stopp en liten stund, innan den välter och en ny växer ut.
 * Skäller den för tidigt hinner tappen välta innan blocket kommer, och skäller den för sent har blocket redan glidit förbi.
 */
export interface Tapp {
  x: number;
  z: number;
  /** Isen den hugger fast i, och höjden på roten när den hänger. */
  y: number;
  rot: number;
  /** Hur lång den är. */
  l: number;
  /** Där den lilla står och skäller. */
  ring: [x: number, z: number];
}
/** En hög med lös snö i rännan. Blocket fastnar i den. Den lilla sprätter undan den när den springer igenom, men den stora trampar bara ihop den. */
export interface Snohog { x: number; z: number; r: number; /** Drevet lägger dit den igen efter en stund, eller efter så här många sekunder. Utan det är den borta för gott. */ drev?: boolean | number }

export class TappLage {
  lage: 'hanger' | 'faller' | 'star' | 'valter' | 'vaxer' | 'fast' = 'hanger';
  /** Sekunder i det läget. */
  tid = 0;
  /** Skakar till av ett skall eller när blocket slår i: från 1 ner till 0. */
  skak = 0;
  /** Så många gånger i rad den har vält till ingen nytta, eller kom för sent. Efter två står den längre, och sedan längre för varje gång, tills det räcker för vem som helst. */
  missar = 0;
  private kropp: Kroppen;
  constructor(private v: Varld, private bygg: Byggare, readonly d: Tapp, klar: boolean) {
    this.kropp = bygg.rund(d.x, d.y + d.l * 0.92, d.z, N.tapp.r, d.l, klar);
    if (klar) this.lage = 'fast';
  }
  /** Står den i isen som ett stopp? */
  get star() {
    return this.lage === 'star' || this.lage === 'fast';
  }
  /** Så länge till den står kvar, i sekunder. */
  get kvar() {
    return this.lage === 'fast' ? 99 : this.lage === 'star' ? this.lange - this.tid : 0;
  }
  private get lange() {
    return this.missar >= 2 ? N.tapp.snall + (this.missar - 2) * N.tapp.mer : N.tapp.star;
  }
  private till(lage: TappLage['lage']) {
    this.lage = lage;
    this.tid = 0;
  }
  /** Står någon där den ska hugga ner? Då skakar den bara. */
  under() {
    return this.v.hundar.some((h, i) => Math.hypot(h.x - this.d.x, h.z - this.d.z) < this.v.typer[i].kropp.radie + 0.35 && Math.abs(h.y - this.d.y) < 2.4);
  }
  skall(h: HundLage, i: 0 | 1) {
    const { x, y, z, rot } = this.d;
    if (this.lage !== 'hanger' || Math.hypot(h.x - x, h.z - z) > INST.forma.radie || Math.abs(h.y - y) > 1.6) return;
    this.skak = 1;
    if (this.under()) return this.bygg.hand('fjall:darrar', x, rot - 0.6, z, i);
    this.till('faller');
    this.bygg.hand('fjall:tappen', x, rot, z, i);
  }
  /** Blocket åkte förbi innan den hade fallit. Det är också en miss. */
  forSent() {
    if (this.lage !== 'fast' && !this.star) this.missar++;
  }
  /** Blocket slog i den. Sitter det där det ska står de kvar så för gott. */
  slog(framme: boolean) {
    this.skak = 1;
    this.bygg.hand('fjall:tappslag', this.d.x, this.d.y + 0.6, this.d.z);
    if (framme) this.till('fast'), (this.missar = 0);
  }
  steg(q: Blocket) {
    const { x, y, z } = this.d, T = N.tapp;
    this.tid += DT;
    this.skak = Math.max(0, this.skak - 2.4 * DT);
    if (this.lage === 'faller' && this.tid >= T.faller) {
      // Mitt på blocket går den i bitar.
      const halv = q.d.b / 2 + T.r * 0.5;
      if (Math.abs(q.x - x) < halv && Math.abs(q.z - z) < halv) return this.kross(y + 1.2);
      this.till('star');
      this.skak = 1;
      this.kropp.form.setEnabled(true);
      this.bygg.hand('fjall:tappstar', x, y, z);
    } else if (this.lage === 'star') {
      // Är blocket på väg dit står den kvar tills det är framme.
      const dit = Math.hypot(q.vx, q.vz) > 0.1 && (x - q.x) * q.vx + (z - q.z) * q.vz > 0;
      if (this.tid < this.lange || dit) return;
      this.till('valter');
      this.kropp.form.setEnabled(false);
      this.bygg.hand('fjall:tappvalter', x, y + 0.8, z);
    } else if (this.lage === 'valter' && this.tid >= T.valter) this.kross(y + 0.2);
    else if (this.lage === 'vaxer' && this.tid >= T.vaxer) {
      this.till('hanger');
      this.bygg.hand('fjall:tappklar', x, this.d.rot, z);
    }
  }
  /** I tusen bitar, och en ny börjar växa ut ur kroken. */
  private kross(y: number) {
    this.missar++;
    this.till('vaxer');
    this.bygg.hand('fjall:tappkross', this.d.x, y, this.d.z);
  }
}

export class HogLage {
  /** Hur stor den är, från 0 till 1. */
  f = 1;
  /** Sekunder sedan någon sprätte undan den. */
  borta = 0;
  /** Gungar till när den stora kliver i den eller blocket fastnar: från 1 ner till 0. */
  skak = 0;
  /** Så många gånger har snön hunnit lägga sig igen innan blocket kom förbi. För varje gång dröjer det längre. */
  private igen = 0;
  private inne = [false, false];
  constructor(private v: Varld, private bygg: Byggare, readonly d: Snohog, readonly y: number, private nr: number, klar: boolean) {
    if (klar) this.f = 0;
  }
  /** Är den så stor att blocket fastnar? */
  get stoppar() {
    return this.f > N.hog.kvar * 0.8;
  }
  steg(blocken: Blocket[], snall: boolean) {
    const { x, z, r, drev } = this.d, H = N.hog, liten = this.v.med('skall'), under = blocken.some((q) => { const nara = q.d.b / 2 + r * 0.6; return Math.abs(q.x - x) < nara && Math.abs(q.z - z) < nara; });
    this.skak = Math.max(0, this.skak - 2.6 * DT);
    if (this.f < 1) {
      this.borta += DT;
      // Under blocket får ingen ny hög plats, och när det är framme behövs det inga fler.
      if (under) this.f = this.stoppar ? this.f : 0;
      else if (drev && !blocken[0].klar && this.borta > (typeof drev === 'number' ? drev : H.drev) + (snall ? H.snall - H.drev : 0) + H.mer * Math.min(5, this.igen)) {
        const forr = this.stoppar;
        this.f = Math.min(1, this.f + DT / H.vaxer);
        if (!forr && this.stoppar) this.igen++;
      }
    }
    this.v.hundar.forEach((h, i) => {
      const inne = !h.ombord && !h.bubbla && Math.abs(h.y - this.y) < 0.7 && Math.hypot(h.x - x, h.z - z) < r * 0.75 + this.v.typer[i].kropp.radie, ny = inne && !this.inne[i];
      this.inne[i] = inne;
      // Där den lilla springer hinner ingen ny snö lägga sig.
      if (inne && i === liten) this.borta = 0;
      if (!inne || this.f < 0.12) return;
      if (i === liten) {
        this.f = 0;
        this.bygg.hand('fjall:hogen', x, this.y + 0.2, z, i, this.nr);
        return this.bygg.framsteg();
      }
      // Den stora är tung och trampar bara ihop snön.
      if (this.f > H.kvar) (this.f = Math.max(H.kvar, this.f - 6 * DT)), (this.borta = 0);
      if (ny) (this.skak = 1), this.bygg.hand('fjall:trampar', x, this.y + 0.1, z, i, this.nr);
    });
  }
  /** Blocket på väg hem skjuter undan den. */
  plogas() {
    this.f = this.borta = 0;
    this.bygg.hand('fjall:hogen', this.d.x, this.y + 0.2, this.d.z, undefined, this.nr);
  }
  /** Blocket körde fast i den. */
  fastnar() {
    this.skak = 1;
    this.bygg.hand('fjall:plums', this.d.x, this.y + 0.3, this.d.z, undefined, this.nr);
  }
}
