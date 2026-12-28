import { INST } from '../installningar';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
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
  traff(bort = 0.4) {
    this.missar = Math.max(0, this.missar - bort);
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

/** Styr datorn en av hundarna? */
export const medDatorn = (v: Varld) => v.auto[0] !== v.auto[1];
/**
 * Dubbelträff: båda trycker nästan exakt samtidigt, och då blir det en extra smäll. Den behövs aldrig för att komma vidare.
 * `isar` är sekunderna mellan trycken, när `i` just har tryckt. Datorns hund svarar alltid lika fort, så med den räknas i stället hur nära det rätta ögonblicket spelaren var (`slag`, i sekunder), och då trycker den på en gång.
 * Det ögonblicket syns alltid som ett blänk (händelsen `glimt`), som börjar `INST.dubbel.syns` sekunder före och är som störst just då.
 */
export const dubbelt = (v: Varld, i: 0 | 1, isar: number, slag: number) =>
  medDatorn(v) ? !v.auto[i] && Math.abs(slag) <= INST.dubbel.slag : !(v.auto[0] && v.auto[1]) && Math.abs(isar) <= INST.dubbel.nara;
/** Två spelare som trycker exakt samtidigt får en stjärnsmäll, var det än är. Den betyder bara att det var snyggt gjort. */
export const stjarnsmall = (v: Varld, bygg: Byggare, [a, b]: readonly number[], x: number, y: number, z: number) => void (!v.auto[0] && !v.auto[1] && Math.abs(a - b) <= INST.dubbel.nara && bygg.hand('dubbel', x, y, z));
/** Så långt är det till det närmaste slaget när något går i takt, i sekunder. */
export const iTakt = (t: number, takt: number) => ((((t + takt / 2) % takt) + takt) % takt) - takt / 2;
/** Börjar blänket före ett sådant slag i det här steget? */
export const glimtar = (t: number, takt: number) => Math.floor((t + INST.dubbel.syns) / takt) > Math.floor((t + INST.dubbel.syns - DT) / takt);

/** Båda på en gång. Den som är först väntar en kort stund på vännen, och hinner den med räknas det. För varje gång vännen inte hann med väntar den lite längre. */
export class Ihop {
  /** Sekunder sedan var och en tryckte. */
  readonly sedan: [number, number] = [9, 9];
  /** Så många gånger har den ena tryckt utan att den andra hann med. */
  missar = 0;
  /** Kommer trycket strax efter att vännen slutade vänta hör det till samma miss, och räknas inte en gång till. Nästa tryck efter det är ett nytt försök. */
  private sent = [false, false];
  constructor(public bas: number) {}
  /** Så länge väntar den första på den andra. */
  get tid() {
    return Math.max(this.bas, Math.min(1.2, this.bas + 0.13 * (this.missar - 1)));
  }
  tryck(i: 0 | 1) {
    const van = this.sedan[i ? 0 : 1];
    this.sent[i] = !this.sent[i ? 0 : 1] && van >= this.tid && van < this.tid + 0.9;
    this.sedan[i] = 0;
    // Var båda i tid är det en träff, och då är inget av trycken en miss när de sedan går ut.
    if (this.bada) this.sent[0] = this.sent[1] = true;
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
    const vantat = this.tid, slut = this.sedan.map((q, i) => {
      this.sedan[i] += DT;
      if (q < vantat && this.sedan[i] >= vantat && !this.sent[i]) this.missar++;
      return this.sedan[i] >= vantat;
    });
    // Ett tryck som har gått ut är slut, även om nästa får vänta längre.
    for (const i of [0, 1]) if (slut[i]) this.sedan[i] = Math.max(this.sedan[i], this.tid);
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
