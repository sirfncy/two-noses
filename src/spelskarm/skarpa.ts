import { INST } from '../installningar';

/**
 * Orkar enheten inte rita jämnt blir bilden lite mindre skarp, ett steg i taget, i stället för att spelet hackar. Konturerna är lika mjuka ändå, så det märks knappt.
 * Hjälper det inte är det något annat som bestämmer farten, till exempel energisparläget på en iPad. Då kommer skärpan tillbaka och stannar.
 */
export class Skarpa {
  private steg = 0;
  private summa = 0;
  private antal = 0;
  private trogt = 0;
  /** Hur lång tid en bild tog innan skärpan sänktes. */
  private forst = 0;
  private hjalpte = false;
  private klar = false;
  /** Hur stor del av den fulla skärpan som används, i sidled och på höjden. */
  get andel() {
    return INST.skarpa.steg[this.steg];
  }
  /** Varje bild, med tiden sedan den förra i millisekunder. */
  bild(ms: number) {
    const q = INST.skarpa;
    if (this.klar) return;
    // En lång paus är ingen trög bild. Då byggdes något, eller så var fliken dold.
    if (ms > q.paus) return this.nolla();
    this.summa += ms;
    if (this.antal++, this.summa < q.mat) return;
    const medel = this.summa / this.antal;
    this.nolla();
    if (medel <= q.trog) {
      this.trogt = 0;
      this.hjalpte = this.steg > 0;
      return;
    }
    // Den första sänkningen väntar in en mätning till. Därefter räcker det med en, tills det går jämnt.
    if ((this.steg === 0 || this.hjalpte) && ++this.trogt < 2) return;
    this.trogt = 0;
    if (this.steg === 0) (this.forst = medel), (this.hjalpte = false);
    if (this.steg < q.steg.length - 1) this.steg++;
    else {
      if (!this.hjalpte && medel > this.forst * q.hjalper) this.steg = 0;
      this.klar = true;
    }
  }
  /** En ny värld kan vara lättare att rita, så då prövas ett steg skarpare. */
  nyVarld() {
    if (!this.klar && this.steg) this.steg--;
    this.trogt = 0;
    this.nolla();
  }
  private nolla() {
    this.summa = this.antal = 0;
  }
}
