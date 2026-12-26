import { INST } from '../installningar';
import type { P3, Rum } from './fabriken';
import type { Styrning } from './styrning';
import type { Glid, Tillagg } from './tillagg';
import type { HundLage } from './varld';

/**
 * Lakritssnodden, en slangbella. Den lilla sätter sig i skeden, den stora tar snodden i svansen och backar, och när den släpper far vännen iväg över floden.
 * På andra sidan ligger en matta av lakrits hoprullad med ett band om. Den lilla biter av bandet, och då rullar mattan ut till den som blev kvar.
 */
const F = INST.fabrik.snodd, DT = INST.steg;
export interface Snoddata {
  /** Mitt emellan de två stolparna. */
  x: number;
  z: number;
  /** Där den som flyger landar, så långt bakom rullen att bågen går över den. */
  till: P3;
  /** Mattan, från den hoprullade änden till den som når tillbaka. */
  matta: { b: number; fran: number; till: number };
}
/** Mattan är en remsa som ligger hoprullad: så mycket av den ligger framme från början, så tjock är den och så smal är rullen innerst. Bilden läser samma mått. */
export const RULLE = { framme: 0.7, tjock: 0.07, karna: 0.17 };
/** Rullens radie när så här många meter av remsan är kvar i den. */
export const rullens = (kvar: number) => Math.sqrt(RULLE.karna ** 2 + (kvar * RULLE.tjock) / Math.PI);
/** Så långt från stolparna mitt landar den som kliver ur skeden, och den som bara får ett litet skutt. Båda går fritt från stolparna. */
export const LANDAR = { ur: [1.6, 1.8], skutt: [0.9, -1.7] } as const;
export class Snodden implements Tillagg {
  /** Hur långt snodden är spänd, 0–1. Den svänger fram förbi noll när den släpps. */
  drag = 0;
  vem: 0 | 1 | null = null;
  /** Hur långt mattan är utrullad, 0–1. */
  ute = 0;
  klar = false;
  /** Ett språng genom luften, för bilden: sekunder sedan någon for iväg. */
  sedan = 99;
  /** Är bandet om mattan avbitet? */
  loss = false;
  private fart = 0;
  private halls = false;
  /** Drar vännen redan när den lilla hoppar i har skeden hunnit flytta sig. Då glider han den sista biten. */
  private glipa: P3 | null = null;
  private form;
  /** Den hoprullade mattan står i vägen tills den rullar iväg. */
  private rulle;
  constructor(private rum: Rum, readonly d: Snoddata) {
    this.klar = this.loss = rum.bygg.lost('snodden');
    this.ute = +this.klar;
    const { matta: m } = d, stor = 2 * rullens(m.till - m.fran - RULLE.framme);
    for (const sida of [-1, 1]) rum.bygg.rund(d.x + sida * F.bredd, 2.2, d.z, 0.24, 2.2, true);
    this.form = rum.bygg.block({ x: d.x, topp: 0.03, z: 0, b: m.b, h: 0.4, d: m.till - m.fran, typ: 'hylla' });
    this.rulle = rum.bygg.block({ x: d.x, topp: stor, z: m.fran + RULLE.framme, b: m.b, h: stor, d: stor, typ: 'hylla' });
    this.rulle.form.setEnabled(!this.klar);
    this.flytta();
  }
  /** Mattan ligger under golvet på andra sidan och skjuts fram i samma takt som den rullas ut. */
  private flytta() {
    const { matta: m, x } = this.d, l = m.till - m.fran;
    this.form.form.setTranslation({ x, y: 0.03 - 0.2, z: m.fran + l * this.ute - l / 2 });
  }
  /** Där skeden är just nu, och så långt bak den som drar står. */
  get sked(): P3 {
    return [this.d.x, 0.42 + Math.max(0, -this.drag) * 0.5, this.d.z + 0.35 + this.drag * F.drag];
  }
  get dragarens(): [number, number] {
    return [this.d.x, this.d.z + 1.75 + Math.max(0, this.drag) * F.drag];
  }
  /** Knuten på bandet, vid rullens högra ände där den syns. */
  get knuten(): P3 {
    const { x, matta: m } = this.d;
    return [x + m.b / 2 + 0.1, rullens(m.till - m.fran - RULLE.framme), m.fran + RULLE.framme];
  }
  handling(h: HundLage, i: 0 | 1) {
    const [kx, ky, kz] = this.knuten;
    if (!this.loss && this.rum.v.typer[i].storlek === 'liten' && Math.abs(h.y) < 0.6 && h.x > kx - 0.6 && Math.hypot(h.x - kx, h.z - kz) < 1.6) return { typ: 'egen', id: 'mattknuten', bett: { x: kx, z: kz, y: ky } } as const;
    // Även när vännen redan drar i snodden går det att sätta sig.
    return this.vem === null && this.rum.v.typer[i].storlek === 'liten' && Math.abs(h.y) < 0.6 && Math.min(Math.hypot(h.x - this.d.x, h.z - this.d.z - 0.3), Math.hypot(h.x - this.sked[0], h.z - this.sked[2])) < 1.9 ? ({ typ: 'egen', id: 'skeden' } as const) : null;
  }
  gor(_h: HundLage, i: 0 | 1, id: string) {
    if (id === 'mattknuten') {
      this.loss = true;
      this.rum.bygg.hand('fabrik:snoretav', ...this.knuten, i);
      this.rum.bygg.framsteg();
    }
    if (id !== 'skeden') return;
    this.vem = i;
    this.glipa = null;
    this.rum.kasta(i, this.sked, { hojd: 0.8, tid: 0.38 });
    this.rum.bygg.hand('fabrik:sked', ...this.sked, i);
    this.rum.bygg.framsteg();
  }
  styr(h: HundLage, i: 0 | 1, s: Styrning) {
    const { rum } = this;
    if (this.vem === i) {
      const [x, y, z] = this.sked, { d } = this;
      if (s.hopp > 0 && this.drag < 0.2) {
        this.vem = null;
        rum.kasta(i, [d.x + LANDAR.ur[0], 0, d.z + LANDAR.ur[1]], { hojd: 0.7, tid: 0.4 });
        return true;
      }
      const g = (this.glipa = this.glipa ? (this.glipa.map((q) => q * Math.max(0, 1 - DT * 14)) as P3) : [h.x - x, h.y - y, h.z - z]);
      Object.assign(h, { x: x + g[0], y: y + g[1], z: z + g[2], vx: 0, vz: 0, vy: 0, ombord: 'skeden', paMarken: false });
      h.vinkel += Math.atan2(Math.sin(Math.PI - h.vinkel), Math.cos(Math.PI - h.vinkel)) * Math.min(1, DT * 9);
      return true;
    }
    if (!this.halls) {
      if (h.fast !== 'snodden') return false;
      this.halls = true;
    }
    if (i !== rum.v.med('klibb')) return false;
    if (!s.hallerFormaga) {
      this.slapp(i);
      h.fast = '';
      return false;
    }
    // Den som håller i backar av sig själv, fortare med spaken bakåt och trögare ju mer det spänner.
    const forr = this.drag;
    this.drag = Math.min(1, this.drag + ((0.75 + Math.max(0, s.z) * 0.6) * (1.25 - this.drag * 0.6) * DT) / F.tid);
    if (forr < 1 && this.drag >= 1) rum.bygg.hand('fabrik:spand', h.x, h.y + 0.5, h.z, i);
    const [x, z] = this.dragarens;
    h.x += (x - h.x) * Math.min(1, DT * 9);
    h.z += (z - h.z) * Math.min(1, DT * 9);
    h.vinkel += Math.atan2(Math.sin(-h.vinkel), Math.cos(-h.vinkel)) * Math.min(1, DT * 10);
    Object.assign(h, { vx: 0, vz: this.drag < 1 ? 2.6 : 0, vy: 0, paMarken: true, fast: 'snodden', hallerFormaga: true });
    return true;
  }
  /** Snodden släpps. Var den ordentligt spänd far vännen ända över, annars blir det bara ett litet skutt. */
  private slapp(i: 0 | 1) {
    const { rum, d } = this, n = this.vem;
    this.halls = false;
    this.fart = -9 - this.drag * 16;
    rum.bygg.hand('fabrik:snodd', d.x, 0.8, d.z, i, +(this.drag > F.racker));
    if (n === null) return;
    this.vem = null;
    if (this.drag <= F.racker) return rum.kasta(n, [d.x + LANDAR.skutt[0], 0, d.z + LANDAR.skutt[1]], { hojd: 0.9, tid: 0.5 });
    this.sedan = 0;
    rum.kasta(n, d.till, { hojd: 3.6, tid: 1.35, varv: 1 });
    rum.bygg.hand('fabrik:super', d.x, 0.5, d.z, n);
    rum.bygg.framsteg();
  }
  steg() {
    const { rum, d } = this, k = rum.v.hundar[rum.v.med('klibb')];
    this.sedan += DT;
    // Tas den som drar någon annanstans släpper den också.
    if (this.halls && k.fast !== 'snodden') this.halls = false;
    if (!this.halls) {
      this.fart += (-this.drag * 420 - this.fart * 7) * DT;
      this.drag = Math.max(-0.55, Math.min(1, this.drag + this.fart * DT));
      if (Math.abs(this.drag) < 0.002 && Math.abs(this.fart) < 0.05) this.drag = this.fart = 0;
    }
    if (this.klar || !this.loss) return;
    if (this.ute === 0) {
      this.rulle.form.setEnabled(false);
      rum.bygg.hand('fabrik:matta', d.x, 0.6, d.matta.fran);
    }
    this.ute = Math.min(1, this.ute + DT / F.matta);
    this.flytta();
    if (this.ute < 1) return;
    this.klar = true;
    rum.bygg.hand('fabrik:mattan', d.x, 0.1, d.matta.till);
    rum.bygg.framsteg();
  }
  /** Den går att ta i när den har slutat svänga. */
  grepp() {
    // Ligger mattan ute behövs den inte mer. Då ska den som håller knappen nere på väg förbi inte fastna i den.
    return this.rum.v.hundar.some((h) => h.fast === 'snodden') || (!this.klar && Math.hypot(this.drag, this.fart / 20) < 0.05) ? [{ id: 'snodden', x: this.d.x, z: this.d.z + 1.15 }] : [];
  }
  /** Datorns hund drar tills det är spänt och släpper sedan. Fick den tag i den fast ingen sitter i skeden släpper den direkt, så att vännen kan sätta sig. Sitter den själv i skeden när mattan redan är ute kliver den ur och går över den. */
  kompis(i: 0 | 1, s: Styrning) {
    if (this.vem === i && this.klar && !this.halls) return { ...s, hopp: +(this.rum.v.stegNr % 120 === 0) };
    if (!this.halls || i !== this.rum.v.med('klibb')) return null;
    s.hallerFormaga = this.vem !== null && this.drag < 1;
    s.z = 0.6;
    return s;
  }
  runt(): [number, number, number][] {
    return [-1, 1].map((sida) => [this.d.x + sida * F.bredd, this.d.z, 0.24]);
  }
  glider(): Glid[] {
    return [[this, ['drag', 'ute']]];
  }
  losta() {
    return this.klar ? ['snodden'] : [];
  }
}
