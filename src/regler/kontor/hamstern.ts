import { INST } from '../../installningar';
import { DT, klam, mjuk, PI, type P2, type P3, type Rum } from './grund';

const T = INST.kontor.hamster;
/** Hjulet: mitten, radien på insidan och hur djupt det är. Hamstern springer åt höger, mot hålslagaren. */
export const HJUL = { x: -8.3, y: 2.2, z: -108.3, r: 1.75, djup: 1.5 } as const;
/** Handtaget i snöret som går över metspöet till fröet, var den stora står när hon drar i det, och var den lilla hoppar in i hjulet. */
export const SNORET = { x: -5.9, z: -107.4 } as const, DRAPLATS: P2 = [-5.4, -106.7], HJULPLATS: P2 = [-7.9, -106.6];

/**
 * Hamstern i sitt hjul. Hjulet driver hålslagaren med en gummisnodd.
 * Hänger ett solrosfrö framför nosen på den springer den allt den kan och sträcker sig efter det. Får den tag i det stoppar den det i kinden, sätter sig och tuggar.
 * Den som släpper ner fröet precis innan den når det kan locka den hur länge som helst.
 * Till sist springer den lilla med. För fort för länge, och då tappar de fotfästet och åker runt.
 */
export class Hamstern {
  /** Hur fort hjulet går, från 0 till 1, och hur långt det har gått, i radianer. */
  fart = 0;
  varv = 0;
  /** Hur högt fröet är: 1 är mitt framför nosen och 0 är nere i påsen. */
  fro = 0;
  /** Hur nära den är att få tag i det, från 0 till 1. */
  nara = 0;
  /** Sekunder kvar att tugga. */
  tuggar = 0;
  /** Hur många frön den har i kinderna. */
  fron = 0;
  /** Hur nära de är att tappa fotfästet, från 0 till 1. */
  slirar = 0;
  /** Hur långt de har åkt runt i hjulet, från 0 till 1, eller −1. */
  runt = -1;
  /** Snodden har gått av. */
  av = false;

  constructor(private r: Rum) {}
  /** Ett steg när den stora har hand om fröet. Sant när den fick tag i det. */
  lockas(n: number, drar: boolean, lugn: number): boolean {
    const { bygg, stor } = this.r, forr = this.fro;
    this.tuggar = Math.max(0, this.tuggar - DT);
    const upp = drar && this.tuggar <= 0;
    this.fro = klam(this.fro + (upp ? DT / 0.3 : -DT / 0.22), 0, 1);
    if (upp && forr === 0) bygg.hand('kontor:froet', SNORET.x, 1.4, SNORET.z, stor);
    const ser = this.fro > 0.75;
    if (ser && forr <= 0.75 && this.fart < 0.3) bygg.hand('kontor:hamster', HJUL.x, HJUL.y, HJUL.z);
    this.fart = klam(this.fart + (ser ? DT / 0.4 : -DT / T.rullar), 0, 1);
    this.varv += this.fart * T.snurr * DT;
    this.nara = klam(this.nara + (ser ? DT / (T.nar[n] * lugn) : -DT / 0.5), 0, 1);
    if (this.nara < 1) return false;
    this.nara = this.fro = 0;
    this.tuggar = T.tuggar;
    this.fron++;
    bygg.hand('kontor:nafsar', HJUL.x + 0.8, 1.4, HJUL.z, undefined, this.fron);
    return true;
  }
  /** Ett steg när den lilla springer med. Sant när de tappar fotfästet. */
  ihop(kor: boolean, lugn: number): boolean {
    this.tuggar = Math.max(0, this.tuggar - DT);
    this.fro = this.nara = 0;
    this.varv += this.fart * T.snurr * 1.25 * DT;
    if (this.runt >= 0) {
      this.fart = Math.max(0.3, this.fart - DT * 0.9);
      if ((this.runt += DT / T.runt) >= 1) (this.runt = -1), (this.slirar = 0);
      return false;
    }
    this.fart = klam(this.fart + (kor ? DT / T.upp : -DT / T.rullar), 0, 1);
    this.slirar = klam(this.slirar + (this.fart >= 1 ? DT / (T.orkar * lugn) : -DT / 0.45), 0, 1);
    if (this.slirar < 1) return false;
    this.runt = 0;
    this.r.bygg.hand('kontor:runt', HJUL.x, HJUL.y, HJUL.z);
    return true;
  }
  /** Snodden är av. Hjulet snurrar ut av sig självt, med hamstern i. */
  snurrarUt() {
    if (this.fart <= 0 && this.runt < 0) return;
    this.fart = Math.max(0, this.fart - DT / 3.2);
    this.varv += this.fart * T.snurr * 1.25 * DT;
    this.runt = this.runt >= 0 && (this.runt += DT / T.runt) < 1 ? this.runt : -1;
  }
  /** Var i hjulet en av dem är: 0 är längst ner, och vinkeln växer åt höger, dit de springer. */
  vinkeln(liten: boolean) { return (liten ? -0.52 + 0.16 * this.fart : 0.12 + 0.24 * this.nara + 0.1 * this.slirar) + (this.runt >= 0 ? -mjuk(this.runt) * 2 * PI : 0); }
  /** Den lillas plats i hjulet, strax bakom hamstern. */
  platsen(): P3 { const a = this.vinkeln(true); return [HJUL.x + Math.sin(a) * HJUL.r, HJUL.y - Math.cos(a) * HJUL.r, HJUL.z]; }
}
