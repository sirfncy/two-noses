import { INST } from '../installningar';
import type { H } from '../varldar/delar';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { Varld } from './varld';

/** Vattenfallet i klippan. Vattnet forsar rakt framför hålan och knuffar ut den som försöker gå in. Uppe på krönet hänger en tung stenlucka i en vägd stock, och från stockens ände går ett rep ända ner till marken.
 * Den som håller fast tar repet i munnen, drar ner luckan i bäcken och håller den där. Då tar vattnet slut, uppifrån och ner, och den andra springer in. */
export interface Fall { x: number; z: number; b: number; djup: number; /** Numret på guldbenet där inne. */ ben: number; /** Repets lösa ände, som den som håller fast tar i munnen. `mun` är rakt under stockens spets, dit repet går. */ rep: { id: string; x: number; z: number; r: number; mun: readonly [x: number, z: number] } }

const DT = 1 / 60, F = INST.skog.fall, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export class FallLage {
  /** Luckan, från 0 (uppe) till 1 (nere i bäcken). */
  lucka = 0;
  /** Så långt ner har vattnet tagit slut, från 0 (det forsar) till 1 (torrt hela vägen). */
  sinat = 0;
  /** Så långt ner har det nya vattnet kommit när luckan har gått upp igen. */
  nytt = 0;
  /** Sekunder kvar av knuffen, och av skakningen efteråt. */
  readonly knuff: [number, number] = [0, 0];
  readonly blot: [number, number] = [0, 0];
  private form: Kroppen;

  constructor(readonly d: Fall, private v: Varld, private bygg: Byggare) {
    this.form = bygg.block({ x: d.x, topp: 3.2, z: d.z, b: d.b, h: 3.4, d: 0.5, typ: 'osynlig' });
  }
  /** Faller det vatten där hundarna är? */
  get forsar() {
    return this.sinat < 0.8 || this.nytt > 0.7;
  }
  /** Så mycket vatten faller det just nu, från 0 till 1. */
  get flod() {
    return klam(1 - this.sinat + this.nytt);
  }
  /** Inne i hålan, bakom vattnet. */
  inne(h: { x: number; z: number }) {
    const { x, z, b, djup } = this.d;
    return Math.abs(h.x - x) < b / 2 + 0.3 && h.z < z - 0.1 && h.z > z - djup - 1;
  }
  /** Mitt i vattnet. */
  private under(h: { x: number; y: number; z: number }, r: number) {
    const { x, z, b } = this.d;
    return Math.abs(h.x - x) < b / 2 + 0.2 && h.y < 3 && h.z < z + 0.55 + r && h.z > z - 0.45;
  }
  spaken(i: H, s: Styrning): Styrning {
    if (this.knuff[i] <= 0) return s;
    return { ...s, x: klam((this.v.hundar[i].x - this.d.x) * 0.5, -0.5, 0.5), z: 1, hopp: 0 };
  }
  steg() {
    const { d, v, bygg } = this, { hundar, typer } = v, drar = hundar.some((h) => h.fast === d.rep.id), fore = this.lucka;
    this.lucka = klam(this.lucka + (drar ? DT / F.ner : -DT / F.upp));
    if (fore < 1 && this.lucka >= 1) bygg.hand('skog:luckan', d.x, 4.2, d.z);
    const { forsar } = this;
    // Nytt vatten hinner alltid ner innan luckan tar slut på det igen.
    if (this.nytt > 0 || (this.sinat > 0 && this.lucka < 0.6)) {
      if (!this.nytt) bygg.hand('skog:forsar', d.x, 3.6, d.z);
      this.nytt += DT / F.kommer;
      this.sinat = Math.min(1, this.sinat + DT / F.sinar);
      if (this.nytt >= 1) this.nytt = this.sinat = 0;
    } else if (this.lucka >= 1 && this.sinat < 1) {
      if (!this.sinat) bygg.framsteg();
      this.sinat = Math.min(1, this.sinat + DT / F.sinar);
    }
    if (forsar && !this.forsar) bygg.hand('skog:torrt', d.x, 1, d.z);
    hundar.forEach((h, i) => {
      if (this.blot[i] > 0) h.skakar = this.knuff[i] > 0 ? 0 : Math.sin(Math.PI * klam((this.blot[i] -= DT) / F.skakar));
      if (this.knuff[i] > 0) return void (this.knuff[i] -= DT);
      if (h.bubbla || h.ombord || !this.forsar || !this.under(h, typer[i].kropp.radie)) return;
      (this.knuff[i] = F.knuff), (this.blot[i] = F.skakar);
      bygg.hand('skog:blot', h.x, h.y + 0.6, h.z, i as H);
    });
    // Den som är inne kommer alltid ut igen.
    this.form.form.setEnabled(this.forsar && !hundar.some((h) => this.inne(h)));
  }
}
