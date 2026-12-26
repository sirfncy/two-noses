import { INST } from '../installningar';
import { klam, mjuk } from './fjallvagar';
import type { Sladen } from './slade';
import type { Styrning } from './styrning';
import type { Byggare, Kraft, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.choklad;
type P3 = [number, number, number];
/**
 * Släden har frusit fast. I en ställning hänger en termos med varm choklad. Den stora tippar den så att muggen fylls, och den lilla dricker och blir glödande varm en stund.
 * Då smälter isen den står vid. När alla tre klumparna runt medarna är mjuka på en gång drar den stora loss släden. Väntar de för länge fryser det till igen.
 */
export interface Chokladplats {
  id: string;
  /** Ställningen, muggen och där den stora drar i termosens rem. */
  termos: P3;
  mugg: P3;
  rem: P3;
  /** Klumparna av is runt släden: x, z och hur stora de är. */
  is: [x: number, z: number, r: number][];
  /** Repets ände, där den stora drar i släden, och hur långt bak släden står från början. */
  rep: P3;
  /** Pålen framför släden som repet går runt, så att den som drar åt sidan får släden att glida framåt. */
  pale: P3;
  bak: number;
}

export class Chokladen {
  /** Hur långt termosen är tippad, och hur full muggen är, från 0 till 1. */
  tippad = 0;
  mugg = 0;
  /** Sekunder kvar av värmen, och hur länge den räckte från början. */
  varm = 0;
  full: number = N.varm;
  /** Hur hård varje klump är: 1 är is och 0 är vatten. */
  readonly is: number[];
  private rors: number[];
  /** Hur långt släden har kommit loss. */
  loss = 0;
  missar = 0;
  private dricker = 0;
  private kroppar: Kroppen[];
  constructor(private v: Varld, private bygg: Byggare, readonly d: Chokladplats, private slade: Sladen) {
    const klar = bygg.lost(d.id) || bygg.lost('sladen');
    this.is = d.is.map(() => (klar ? 0 : 1));
    this.rors = d.is.map(() => 9);
    this.loss = klar ? 1 : 0;
    this.kroppar = d.is.map(([x, z, r]) => bygg.rund(x, d.rep[1] + 0.75, z, r, 0.75, !klar));
    const [tx, ty, tz] = d.termos, [mx, my, mz] = d.mugg;
    bygg.rund(tx, ty + 1.6, tz, 0.42, 1.6, true);
    bygg.rund(mx, my + 0.42, mz, 0.3, 0.42, true);
    bygg.rund(d.pale[0], d.pale[1] + 0.9, d.pale[2], 0.16, 0.9, true);
    if (!klar) slade.flytta(d.bak);
  }
  private get liten() { return this.v.med('skall'); }
  private get stor() { return this.v.med('klibb'); }
  /** Är alla klumparna mjuka på en gång? */
  get mjuk() { return this.is.every((q) => q < N.mjuk); }
  get klar() { return this.loss >= 1; }
  drar(id: 'termos' | 'sladrep') { return this.v.hundar[this.stor].fast === id; }

  grepp() {
    if (this.klar) return [];
    // Remmen och repet tas i munnen. Då når den stora bara när hon står vid änden.
    const { rem, termos, rep, pale } = this.d;
    return [...(this.mugg < 1 && !this.varm && !this.loss ? [{ id: 'termos', x: rem[0], z: rem[2], r: -4.2, mun: [termos[0], termos[2]] as const }] : []), { id: 'sladrep', x: rep[0], z: rep[2], r: -4.2, mun: [pale[0], pale[2]] as const }];
  }
  vid(h: HundLage, i: 0 | 1) {
    return i === this.liten && !this.klar && this.mugg >= 1 && !this.dricker && !h.ombord && h.paMarken && Math.hypot(h.x - this.d.mugg[0], h.z - this.d.mugg[2]) < N.nara && Math.abs(h.y - this.d.mugg[1]) < 0.6;
  }
  gor(h: HundLage, i: 0 | 1) {
    this.dricker = DT;
    h.vinkel = Math.atan2(this.d.mugg[0] - h.x, this.d.mugg[2] - h.z);
    this.bygg.hand('fjall:dricker', this.d.mugg[0], this.d.mugg[1] + 0.4, this.d.mugg[2], i);
  }
  /** Den varma hunden är kvick på tassarna. */
  kraft(i: 0 | 1): Kraft | null { return i === this.liten && this.varm > 0 ? { fart: N.fart } : null; }
  /** Så varm är den i bild: full, och sedan svalnar den i tre steg. */
  get glod() { return this.varm > N.svalnar ? 1 : Math.ceil((this.varm / N.svalnar) * 3) / 3 * 0.85; }

  styr(h: HundLage, i: 0 | 1): boolean {
    // Den som dricker står still med nosen i muggen.
    if (!this.dricker || i !== this.liten) return false;
    Object.assign(h, { vx: 0, vy: 0, vz: 0 });
    return true;
  }
  steg() {
    if (this.klar) { this.varm = Math.max(0, this.varm - DT); return; }
    const { d } = this, h = this.v.hundar[this.liten], y = d.rep[1];
    // Termosen tippar medan den stora håller i remmen, och när den är långt nog över rinner chokladen.
    const fore = this.tippad;
    this.tippad = klam(this.tippad + (this.drar('termos') ? DT / N.tippar : -DT / 0.5), 0, 1);
    if (!fore && this.tippad) this.bygg.hand('fjall:tippar2', ...d.termos, this.stor);
    if (this.tippad >= 1 && this.mugg < 1) {
      if (!this.mugg) this.bygg.hand('fjall:haller', d.mugg[0], d.mugg[1] + 0.5, d.mugg[2]);
      this.mugg = Math.min(1, this.mugg + DT / N.haller);
      if (this.mugg >= 1) this.bygg.hand('fjall:fylld', d.mugg[0], d.mugg[1] + 0.5, d.mugg[2]), this.bygg.framsteg();
    }
    if (this.dricker && (this.dricker += DT) > N.dricker) {
      (this.dricker = 0), (this.mugg = 0);
      this.varm = this.full = N.varm + Math.min(2, this.missar) * N.snall;
      this.bygg.hand('fjall:varm', h.x, h.y + 0.5, h.z, this.liten);
      this.bygg.framsteg();
    }
    if (this.varm) {
      this.varm = Math.max(0, this.varm - DT);
      if (!this.varm && !this.loss) this.missar++, this.bygg.hand('fjall:svalnat', h.x, h.y + 0.5, h.z, this.liten);
    }
    d.is.forEach(([x, z, r], k) => {
      if (this.loss) return void (this.is[k] = Math.max(0, this.is[k] - DT * 2));
      const nara = this.varm > 0 && !h.ombord && Math.abs(h.y - y) < 1 && Math.hypot(h.x - x, h.z - z) < r + N.smalter, var_ = this.is[k];
      this.rors[k] = nara ? 0 : this.rors[k] + DT;
      // Isen kommer tillbaka lite i taget. Den som har missat två gånger får gott om tid.
      this.is[k] = nara ? Math.max(0, var_ - DT / N.smalttid) : this.rors[k] > N.haller2 ? Math.min(1, var_ + DT / (this.missar > 1 ? N.fryser * 2.5 : N.fryser)) : var_;
      if (var_ >= N.mjuk && this.is[k] < N.mjuk) this.bygg.hand('fjall:tinar', x, y + 0.3, z, this.liten, k), this.kroppar[k].form.setEnabled(false);
      // Ingen klump fryser fast runt en hund.
      if (var_ < N.mjuk && this.is[k] >= N.mjuk) {
        if (this.v.hundar.some((q, i) => Math.hypot(q.x - x, q.z - z) < r + this.v.typer[i].kropp.radie + 0.1)) this.is[k] = var_;
        else this.bygg.hand('fjall:fryser', x, y + 0.3, z, undefined, k), this.kroppar[k].form.setEnabled(true);
      }
    });
    if (!this.loss && !(this.mjuk && this.drar('sladrep'))) return;
    // Nu är den loss, och den glider hela vägen fram till kanten.
    if (!this.loss) this.bygg.hand('fjall:slappt', this.slade.x, y + 0.4, this.slade.z, this.stor), this.bygg.framsteg(), this.kroppar.forEach((k) => k.form.setEnabled(false));
    this.loss = Math.min(1, this.loss + DT / N.glider);
    this.slade.flytta(d.bak * (1 - mjuk(this.loss)));
    if (this.klar) this.bygg.hand('fjall:klarslade', this.slade.x, y + 0.6, this.slade.z), this.bygg.framsteg();
  }
  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    return i === this.stor && this.loss > 0 && !this.klar ? { ...s, x: 0, z: 0, hallerFormaga: true } : null;
  }
  runt(): [number, number, number][] {
    const { termos, mugg, is, pale } = this.d;
    return [[termos[0], termos[2], 0.42], [pale[0], pale[2], 0.16], [mugg[0], mugg[2], 0.3], ...(this.klar ? [] : is.flatMap(([x, z, r], k): [number, number, number][] => (this.is[k] >= N.mjuk ? [[x, z, r]] : [])))];
  }
  losta() { return this.klar ? [this.d.id] : []; }
}
