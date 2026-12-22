import { INST } from '../installningar';

const { steg: DT, snigel: S } = INST;

/** Den som bor i skalet. Ett skall och den kryper in, och så länge den är där inne går skalet att rulla. Får det ligga i fred tittar den ut igen. */
export class SnigelLage {
  /** 0 = ute, 1 = helt inne i skalet. */
  inne = 0;
  /** Den är på väg in, eller redan där. */
  radd = false;
  /** Sekunder som skalet har legat still utan att någon är nära. */
  lugn = 0;
  /** Hur långt skalet har sjunkit ner i den lösa jorden på sin plats, från 0 till 1. */
  sjunk = 0;
  /** Sekunder sedan någon försökte putta fast den håller sig fast. */
  haller = 9;

  constructor(framme: boolean) {
    if (framme) Object.assign(this, { inne: 1, radd: true, sjunk: 1 });
  }
  /** Skalet är tomt på utsidan och går att rulla. */
  get redo() {
    return this.inne >= 1;
  }
  /** Någon skäller nära. Säger till om den blev skrämd nu. */
  skall() {
    const ny = !this.radd;
    this.radd = true;
    this.lugn = 0;
    return ny;
  }
  /** Ett steg. stord: någon är nära eller skalet rullar. Säger till när skalet dunsar ner och när snigeln börjar titta ut igen. */
  steg(stord: boolean): 'skalduns' | 'snigelut' | null {
    this.haller = Math.min(9, this.haller + DT);
    if (this.radd) {
      if (this.inne < 1) return (this.inne = Math.min(1, this.inne + DT / S.in)) >= 1 ? 'skalduns' : null;
      this.lugn = stord ? 0 : this.lugn + DT;
      if (this.lugn < S.inne) return null;
      this.radd = false;
      return 'snigelut';
    }
    this.inne = Math.max(0, this.inne - DT / S.ut);
    return null;
  }
}
