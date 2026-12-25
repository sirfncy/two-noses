import { INST } from '../installningar';
import type { Styrning } from './styrning';
import type { HundLage, Varld } from './varld';

const DT = INST.steg;

/** Två missar i rad och det går lite lugnare, med lite större marginal. Det märks inte, men det räcker för att klara det. */
export class Lugnet {
  private missar = 0;
  private lugn = 0;
  miss() {
    if (++this.missar > 1) this.lugn = Math.min(1, this.lugn + 0.5);
  }
  /** En träff tar bara bort en del av missarna. Annars nollar datorns hund dem åt den som missar varannan gång, och då kommer hjälpen aldrig. */
  traff() {
    this.missar = Math.max(0, this.missar - 0.4);
  }
  /** Har det gått fel flera gånger i rad? Då väntar det man har tryckt på till det rätta ögonblicket, där det går. */
  get hjalper() {
    return this.missar > 2;
  }
  /** Så mycket längre tid tar allt. */
  get tid() {
    return 1 + 0.16 * this.lugn;
  }
  /** Så mycket större är marginalen. Den som missar gång på gång får ännu mer, så att ingen blir kvar. */
  get marginal() {
    return 1 + 0.5 * this.lugn + 0.16 * Math.max(0, Math.min(6, this.missar - 2));
  }
}

/** Båda på en gång. Den som är först väntar en kort stund på vännen, och hinner den med räknas det. */
export class Ihop {
  /** Sekunder sedan var och en tryckte. */
  readonly sedan: [number, number] = [9, 9];
  /** Så länge väntar den första på den andra. */
  constructor(public tid: number) {}
  tryck(i: 0 | 1) {
    this.sedan[i] = 0;
  }
  /** Har båda tryckt? Då börjar det om. */
  get bada() {
    return this.sedan[0] < this.tid && this.sedan[1] < this.tid;
  }
  /** Den som har tryckt och väntar på vännen, eller null. */
  get vantar(): 0 | 1 | null {
    return this.bada ? null : this.sedan[0] < this.tid ? 0 : this.sedan[1] < this.tid ? 1 : null;
  }
  glom() {
    this.sedan[0] = this.sedan[1] = 9;
  }
  steg() {
    this.sedan[0] += DT;
    this.sedan[1] += DT;
  }
  /** Datorns hund svarar strax efter spelaren, alltid lika fort. */
  svara(i: 0 | 1) {
    const van = this.sedan[i ? 0 : 1];
    return van >= 0.1 && van < 0.1 + DT * 1.5 && this.sedan[i] > this.tid;
  }
}

/** Har datorns hund hamnat på vännens rygg hoppar den ner efter en liten stund. Däruppe kommer den ofta ingen vart, och vännen inte heller. */
export class PaRyggen {
  private tid = [0, 0];
  kompis(v: Varld, i: 0 | 1, s: Styrning): Styrning | null {
    const h = v.hundar[i], van = v.hundar[i ? 0 : 1], dx = h.x - van.x, dz = h.z - van.z, d = Math.hypot(dx, dz);
    const pa = h.paMarken && van.paMarken && !h.ombord && !van.ombord && !h.fast && h.y > van.y + 0.4 && h.y < van.y + 1.6 && d < 0.9;
    this.tid[i] = pa ? this.tid[i] + DT : Math.max(0, this.tid[i] - DT);
    if (this.tid[i] < 0.8) return null;
    // Rakt ner på den sida den redan står närmast, och kvar åt det hållet tills den har landat.
    return d < 0.1 ? { ...s, x: v.stegNr % 240 < 120 ? 1 : -1, z: 0, hopp: +(v.stegNr % 30 === 0) } : { ...s, x: dx / d, z: dz / d, hopp: +(h.paMarken && v.stegNr % 30 === 0) };
  }
}

/** Gå mot en plats och stanna där, som datorns hund gör. */
export function ga(s: Styrning, h: HundLage, x: number, z: number, nara = 0.3): Styrning {
  const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz);
  if (d < nara) return s;
  const f = Math.min(1, 0.25 + d / 1.6) / d;
  return { ...s, x: dx * f, z: dz * f };
}
