import { INST } from '../../installningar';
import type { Block, Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, DT, HUND, klam, PI, type Del, type I, type Lada, type P2, type Rum, type Glid } from './grund';
import type { Laset } from './laset';

const T = INST.kontor.trappa;
/** Där hundarna ylar, och mörkret som ingen vågar gå in i förrän någon svarar. */
export const YLPLATS = { z: -416, x: 1.7, kant: -420 } as const;
/** Dörren in till chefens rum. Handtaget sitter så högt att det behövs en trappa. `bok` är den översta boken, där den stora står när hon drar i låsets linor. */
export const SISTA = { x: 0, z: -947, b: 7.8, h: 14.8, handtag: { x: 1.1, y: 7.3, z: -945.2, b: 4.2, d: 1.3 }, bok: { x: 0.4, z: -941.4, topp: 6.3, b: 7, d: 3.4 } } as const;
/** Trappstegen, nerifrån och upp: två pärmar, flyttlådan på sin vagn, en tjock bok, och till sist två till från översta hyllan. */
export const TRAPPAN: Pick<Block, 'x' | 'z' | 'topp' | 'b' | 'd'>[] = [
  { x: -2.6, z: -924.6, topp: 1.1, b: 4, d: 3 }, { x: -1.7, z: -927.9, topp: 2.2, b: 3.8, d: 2.8 },
  { x: -0.6, z: -931.2, topp: 3.3, b: 3.4, d: 2.9 },
  { x: 0.4, z: -934.4, topp: 4.4, b: 3.8, d: 2.7 },
  { x: 1.2, z: -937.5, topp: 5.4, b: 3.8, d: 2.7 }, SISTA.bok,
];
/** Hyllorna på sidorna och var vagnen står från början. Den låga har ett band som den stora drar i. På den översta står de två sista böckerna, och de ramlar först när båda landar ihop på trappan. */
export const PARMHYLLA = { x: -10.6, z: -926.2, band: [-6.6, -923.4] as P2, y: 4.6 } as const, BOKHYLLA = { x: 9.6, z: -935.4, y: 7.4 } as const, OVERHYLLA = { x: -9.8, z: -939.6, y: 9 } as const, VAGN = { x: 5.4, z: -931.2, r: 1.75 } as const;
const PLATS = TRAPPAN[2], TJOCK = TRAPPAN[3];
/** Så högt är man när man har kommit upp på den översta boken. */
export const OVERST = SISTA.bok.topp - 0.15;

export class Finalen implements Del {
  /** När var och en ylade senast, i sekunder. */
  private ylTid: [number, number] = [-9, -9];
  ylat: boolean;
  /** Sekunder sedan de ylade ihop. */
  sedanYl = 0;
  /** Hur lutad hyllan med pärmarna är, från 0 till 1, och sekunder sedan pärmarna, boken och de översta böckerna gled ner, eller −1. */
  lutad = 0;
  parmar = -1;
  bocker = -1;
  overst = -1;
  readonly vagn: { x: number; z: number; vx: number; rullat: number; inne: boolean; halls: boolean } = { x: VAGN.x, z: VAGN.z, vx: 0, rullat: 0, inne: false, halls: false };
  /** Handtaget: hur nertryckt det är, hur många gånger de har hoppat ihop, och hur länge var och en har stått på det sedan den landade, eller −1. */
  ner = 0;
  tag = 0;
  readonly pa: [number, number] = [-1, -1];
  private landat: [number, number] = [-1, -1];
  /** Hur länge var och en har varit i luften. Handtaget rör sig, så ett kort släpp är inget hopp. */
  private luft: [number, number] = [1, 1];
  /** Hur länge var och en har stått där utan sin vän. */
  private allena: [number, number] = [0, 0];
  /** Datorns hundar är på väg ut på handtaget. Då vänder ingen om på vägen. */
  private pavag: [boolean, boolean] = [false, false];
  /** Sekunder sedan de senast hoppade ihop. */
  sedanTag = 99;
  /** De tjocka böckerna: hur länge sedan var och en landade där, eller −1, och hur länge den har varit därifrån. */
  readonly duns: [number, number] = [-1, -1];
  private borta: [number, number] = [1, 1];
  /** Låset i dörren. Handtaget sitter fast tills regeln är ute. */
  las: Laset | null = null;
  oppen = false;
  /** Är båda inne hos chefen? */
  inne = false;
  /** Sekunder sedan dörren gick upp. */
  sedan = 0;
  private morker;
  private steget;
  private vagnen;
  private spak;
  constructor(private r: Rum) {
    const { bygg } = r;
    this.ylat = bygg.lost('ylet');
    if (this.ylat) this.sedanYl = 99;
    if (bygg.lost('parmarna')) this.parmar = 9;
    if (bygg.lost('bockerna')) this.bocker = 9;
    if (bygg.lost('overst')) this.overst = 9;
    if (bygg.lost('handtaget')) (this.oppen = this.inne = true), (this.ner = 1), (this.sedan = 99);
    this.morker = bygg.block({ x: 0, topp: 6, z: YLPLATS.kant, b: 28, h: 7, d: 0.4, typ: 'osynlig' });
    this.morker.form.setEnabled(this.sedanYl < T.tands);
    this.steget = TRAPPAN.map((q) => bygg.block({ ...q, h: q.topp, typ: 'hylla' }));
    this.vagnen = bygg.block({ ...PLATS, x: this.vagn.x, z: this.vagn.z, h: PLATS.topp, typ: 'hylla' });
    // Ingen ramlar ner mellan handtaget och dörren.
    bygg.block({ x: SISTA.handtag.x, topp: 20, z: SISTA.handtag.z - SISTA.handtag.d / 2 - 0.35, b: 9, h: 20, d: 0.6, typ: 'osynlig' });
    this.spak = bygg.block({ x: SISTA.handtag.x, topp: SISTA.handtag.y, z: SISTA.handtag.z, b: SISTA.handtag.b, h: 0.4, d: SISTA.handtag.d, typ: 'hylla' });
    if (this.bocker > 1) Object.assign(this.vagn, { x: PLATS.x, z: PLATS.z, inne: true });
    this.kroppar();
  }
  private nere = (n: number) => (n < 2 ? this.parmar > T.faller.parmar[n] : n === 2 ? false : n === 3 ? this.bocker > T.faller.bocker[0] : this.overst > T.faller.overst[n - 4]);
  /** Så långt ljuset har kommit efter ylet, från 0 till 1. Lamporna tänds en i taget mot dörren. */
  get ljus() { return klam(this.sedanYl / T.tands, 0, 1); }
  private kroppar() {
    this.steget.forEach((q, n) => q.form.setEnabled(this.nere(n)));
    this.vagnen.form.setTranslation({ x: this.vagn.x, y: PLATS.topp / 2, z: this.vagn.z });
    this.spak.form.setTranslation({ x: SISTA.handtag.x, y: SISTA.handtag.y - 0.2 - this.sankt, z: SISTA.handtag.z });
  }
  glider(): Glid[] { return [[this, ['lutad', 'parmar', 'bocker', 'overst', 'ner']], [this.vagn, ['x', 'z', 'rullat']]]; }
  grepp() {
    return [
      ...(this.ylat && this.parmar < 0 ? [{ id: 'hyllbandet', x: PARMHYLLA.band[0], z: PARMHYLLA.band[1], r: -2 }] : []),
      ...(this.vagn.inne && this.bocker < 0 ? [{ id: 'vagnen', x: PLATS.x + 1.5, z: PLATS.z, r: -2 }] : []),
    ];
  }
  formaga(h: HundLage, i: I, vad: 'skall' | 'klibb') {
    const { v, bygg, liten } = this.r, nu = v.stegNr * DT;
    if (!this.ylat && h.z < YLPLATS.z + 3.4) {
      this.ylTid[i] = nu;
      if (this.ylTid.every((t) => nu - t <= INST.samtidigt)) {
        this.ylat = true;
        bygg.hand('kontor:yl', 0, 1, YLPLATS.z);
        bygg.framsteg();
      } else bygg.hand('kontor:ensamyl', h.x, 1, h.z, i);
    }
    if (vad !== 'skall' || i !== liten) return;
    if (this.parmar < 0 && this.ylat && avst(h, PARMHYLLA.x + 2.6, PARMHYLLA.z) < INST.forma.radie) {
      if (this.lutad < 0.6) bygg.hand('kontor:vickar', PARMHYLLA.x, PARMHYLLA.y, PARMHYLLA.z, i, 0);
      else (this.parmar = 0), bygg.hand('kontor:parmar', PARMHYLLA.x, PARMHYLLA.y, PARMHYLLA.z, i), bygg.framsteg();
    }
    // Böckerna står högt. Skallet når dem först uppe från lådan.
    if (this.bocker < 0 && this.vagn.inne && avst(h, PLATS.x, PLATS.z) < 2.6) {
      if (h.y < 2.8 || !this.vagn.halls) bygg.hand('kontor:vickar', BOKHYLLA.x, BOKHYLLA.y, BOKHYLLA.z, i, 1);
      else (this.bocker = 0), bygg.hand('kontor:bocker', BOKHYLLA.x, BOKHYLLA.y, BOKHYLLA.z, i, 0), bygg.framsteg();
    }
  }
  steg() {
    const { v, stor } = this.r, S = v.hundar[stor];
    if (this.ylat && (this.sedanYl += DT) > T.tands) this.morker.form.setEnabled(false);
    this.lutad = klam(this.lutad + (this.parmar >= 0 ? -DT / 0.9 : S.fast === 'hyllbandet' ? DT / 0.45 : -DT / 0.35), 0, 1);
    for (const [vad, nr0, antal] of [['parmar', 0, 2], ['bocker', 3, 1], ['overst', 4, 2]] as const) {
      if (this[vad] < 0 || this[vad] > 9) continue;
      const forr = this[vad];
      this[vad] += DT;
      for (let n = nr0; n < nr0 + antal; n++) if (forr <= T.faller[vad][n - nr0] && this[vad] > T.faller[vad][n - nr0]) this.landar(n);
    }
    this.dunsar();
    this.rulla();
    this.handtaget();
    this.kroppar();
  }
  /** Så många gånger den ena har landat för sent, på böckerna eller handtaget. För varje gång får de lite längre tid på sig. */
  private sent = 0;
  private get hinner() { return INST.samtidigt * (1 + 0.25 * Math.min(5, this.sent)); }
  /** När båda landar på de tjocka böckerna inom en sekund skakar hela väggen, och de två sista böckerna ramlar ner från den översta hyllan. */
  private dunsar() {
    if (this.bocker < 1 || this.overst >= 0) return;
    const { v, bygg, bagar } = this.r, q = TRAPPAN[3];
    for (const i of HUND) {
      const h = v.hundar[i];
      if (this.duns[i] >= 0) this.duns[i] += DT;
      if (bagar.pa[i] || !h.paMarken || Math.abs(h.y - q.topp) > 0.2 || Math.abs(h.x - q.x) > q.b / 2 + 0.3 || Math.abs(h.z - q.z) > q.d / 2 + 0.3) { if ((this.borta[i] += DT) > 0.12) this.duns[i] = -1; continue; }
      if (this.borta[i] > 0.12) (this.sent += +(this.duns[i ? 0 : 1] > this.hinner)), (this.duns[i] = 0), bygg.hand('kontor:vickar', OVERHYLLA.x, OVERHYLLA.y, OVERHYLLA.z, i, 2);
      this.borta[i] = 0;
    }
    if (!this.duns.every((t) => t >= 0 && t <= this.hinner)) return;
    this.overst = 0;
    bygg.hand('kontor:bocker', OVERHYLLA.x, OVERHYLLA.y, OVERHYLLA.z, undefined, 1);
    bygg.framsteg();
  }
  /** Ett trappsteg landar. Står någon där hamnar den ovanpå, med ett skutt. */
  private landar(n: number) {
    const q = TRAPPAN[n], { v, bygg, bagar } = this.r;
    bygg.hand('kontor:steget', q.x, q.topp, q.z, undefined, n);
    for (const i of HUND) {
      const h = v.hundar[i], r = v.typer[i].kropp.radie;
      if (Math.abs(h.x - q.x) < q.b / 2 + r && Math.abs(h.z - q.z) < q.d / 2 + r && h.y < q.topp - 0.1) bagar.starta(i, [klam(h.x, q.x - q.b / 2 + 0.6, q.x + q.b / 2 - 0.6), q.topp, q.z], 0.5, 1);
    }
  }
  /** Flyttlådan på sin vagn. Den stora knuffar den till sin plats i trappan. Golvet sluttar lite, så släpper hon rullar den ut igen. */
  private rulla() {
    const { v, bygg, bagar, stor } = this.r, q = this.vagn, S = v.hundar[stor], x0 = q.x;
    q.halls = S.fast === 'vagnen';
    if (this.bocker > T.faller.bocker[0]) (q.vx = 0), (q.x = PLATS.x), (q.inne = true);
    else if (this.ylat) {
      let trycker = false;
      const halv = PLATS.b / 2, r = v.typer[stor].kropp.radie;
      if (S.y < 0.5 && !S.fast && Math.abs(S.z - q.z) < PLATS.d / 2 + r * 0.5 && Math.abs(S.x - q.x) < halv + r + 0.16) {
        const hall = Math.sign(q.x - S.x);
        if (S.vx * hall > 2) {
          trycker = true;
          S.knuffar = true;
          q.vx += (hall * T.vagnFart - q.vx) * Math.min(1, DT * 10);
          bygg.skjuts(stor, 0, klam((q.z - S.z) * 4, -2, 2));
        }
      }
      const d = PLATS.x - q.x;
      if (Math.abs(d) < 0.9 && (q.inne || trycker) && !(trycker && Math.sign(q.vx) !== Math.sign(d) && Math.abs(d) > 0.3)) {
        if (!q.inne && Math.abs(d) < 0.12) (q.inne = true), bygg.hand('kontor:vagninne', q.x, 0.6, q.z, stor), bygg.framsteg();
        q.vx += (d * 5 - q.vx) * Math.min(1, DT * 10);
      } else if (!trycker) q.vx += ((q.x < VAGN.x ? 0.5 : 0) - q.vx) * Math.min(1, DT * 1.4);
      // När den är framme får hon en stund på sig att ta tag i den.
      this.fri = q.inne && !q.halls && !trycker ? this.fri + DT : 0;
      if (this.fri > T.vantar) q.inne = false, (q.vx = 1.1), (this.fri = 0), bygg.hand('kontor:vagnrullar', q.x, 0.6, q.z);
      q.x = klam(q.x + q.vx * DT, PLATS.x, VAGN.x + 1.6);
      if (q.x >= VAGN.x + 1.6) q.vx = Math.min(0, q.vx);
    }
    q.rullat += Math.abs(q.x - x0);
    // Den som står på lådan åker med, och den som är i vägen flyttas undan.
    if (q.x !== x0) for (const i of HUND) {
      const h = v.hundar[i], r = v.typer[i].kropp.radie;
      if (Math.abs(h.z - q.z) > PLATS.d / 2 + r * 0.7 || Math.abs(h.x - q.x) > PLATS.b / 2 + r + 0.05) continue;
      // Den som blir klämd mellan lådan och trappan skuttar upp på lådan i stället för att bli kvar där inne.
      if (h.y < PLATS.topp - 0.3 && !h.ombord && Math.abs(h.x - q.x) < PLATS.b / 2 + r * 0.4 && Math.abs(h.z - q.z) < PLATS.d / 2 + r * 0.3) { if (!bagar.pa[i]) bagar.starta(i, [klam(h.x, q.x - PLATS.b / 2 + 0.6, q.x + PLATS.b / 2 - 0.6), PLATS.topp, q.z], 0.5, 1); continue; }
      if (h.paMarken && Math.abs(h.y - PLATS.topp) < 0.15) bygg.skjuts(i, (q.x - x0) / DT, 0);
      else if (h.y < PLATS.topp - 0.3 && Math.sign(h.x - q.x) === Math.sign(q.x - x0)) bygg.skjuts(i, ((q.x - x0) / DT) * 1.2, 0);
    }
  }
  private fri = 0;
  /** Handtaget ger efter lite för en hund och fjädrar sedan tillbaka. Landar båda inom en sekund går det ner en bit, och efter tre gånger är dörren öppen. */
  private handtaget() {
    const { v, bygg, bagar } = this.r, { x, y, b, d, z } = SISTA.handtag;
    if (this.oppen) return this.glidIn();
    this.sedanTag += DT;
    const uppe = HUND.map((i) => { const h = v.hundar[i]; return !bagar.pa[i] && h.paMarken && Math.abs(h.x - x) < b / 2 + 0.4 && Math.abs(h.z - z) < d / 2 + 0.5 && Math.abs(h.y - (y - this.sankt)) < 0.35; });
    for (const i of HUND) {
      if (this.landat[i] >= 0) this.landat[i] += DT;
      if (!uppe[i]) {
        if ((this.luft[i] += DT) > 0.2) this.pa[i] = -1;
        continue;
      }
      this.luft[i] = 0;
      if (this.pa[i] < 0) (this.pa[i] = 0), (this.landat[i] = 0), bygg.hand('kontor:handtag', v.hundar[i].x, y, z, i, this.tag);
      this.pa[i] += DT;
    }
    const bada = HUND.every((i) => v.hundar[i].y > OVERST), redo = bada && HUND.every((i) => this.pa[i ? 0 : 1] >= 0 || avst(v.hundar[i], this.plats(i).x, this.plats(i).z) < 0.8);
    for (const i of HUND) this.pavag[i] = bada && (this.pavag[i] || redo || this.pa[i ? 0 : 1] >= 0);
    // Det gungar i takt med hundarna och stannar lite längre ner för varje gång.
    const mal = this.tag * 0.22 + (uppe[0] && uppe[1] ? 0.1 : uppe[0] || uppe[1] ? 0.06 : 0) + (this.sedanTag < 0.16 ? 0.3 : 0);
    this.ner = klam(this.ner + (mal - this.ner) * Math.min(1, DT * 11), 0, 1);
    if (uppe[0] && uppe[1] && this.landat.every((t) => t >= 0 && t <= this.hinner)) {
      this.landat[0] = this.landat[1] = -1;
      // Regeln sitter kvar i karmen. Då skramlar det bara i låset.
      if (!this.las?.klart) return bygg.hand('kontor:lastdorr', x, y + 1.4, z);
      this.sedanTag = 0;
      this.tag++;
      bygg.framsteg();
      bygg.hand('kontor:tag', x, y, z, undefined, this.tag);
      if (this.tag >= INST.kontor.handtag.ganger) {
        this.oppen = true;
        bygg.hand('kontor:chefsdorren', SISTA.x, 3, SISTA.z);
        return;
      }
    }
    // Den som är där ensam en stund får skjuts tillbaka till trappan, så att de kan hoppa ihop.
    for (const i of HUND) {
      this.allena[i] = this.las?.klart && uppe[i] && this.pa[i ? 0 : 1] < 0 && v.hundar[i ? 0 : 1].paMarken ? this.allena[i] + DT : 0;
      if (this.allena[i] < this.hinner) continue;
      this.sent++;
      this.pa[i] = this.landat[i] = -1;
      this.pavag[i] = false;
      bygg.hand('kontor:fjadrar', v.hundar[i].x, y, z, i);
      const q = TRAPPAN[5];
      bagar.starta(i, [klam(v.hundar[i].x, q.x - 1.8, q.x + 1.8), q.topp, q.z + 0.2], 0.5, 0.9, { vinkel: PI });
    }
  }
  /** Dörren går upp med båda på handtaget, och de skuttar ner på golvet där inne. */
  private glidIn() {
    const { v, bagar } = this.r, fore = this.sedan;
    this.ner = Math.min(1, this.ner + DT / 0.25);
    this.sedan += DT;
    if (fore > 90) return;
    this.inne ||= HUND.every((i) => v.hundar[i].z < SISTA.z - 1);
    for (const i of HUND) if (this.sedan > T.in && v.hundar[i].z > SISTA.z - 0.5 && v.hundar[i].z < SISTA.z + 12 && !bagar.pa[i]) bagar.starta(i, [i === this.r.stor ? 1.4 : -1.4, 0, SISTA.z - 3.4], 0.95, 0.7, { vinkel: PI });
  }
  /** Hur många meter handtaget har sjunkit just nu. */
  get sankt() { return this.ner * 0.7; }
  /** Datorns hund på handtaget och på de tjocka böckerna hoppar när vännen hoppar. Händer inget visar den hur man gör. */
  private stod: [number, number] = [0, 0];
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    const van = i ? 0 : 1, h = this.r.v.hundar[i], w = this.r.v.hundar[van], over = (q: HundLage) => q.y > TJOCK.topp - 0.2 && Math.abs(q.x - TJOCK.x) < TJOCK.b / 2 && Math.abs(q.z - TJOCK.z) < TJOCK.d / 2;
    if (this.bocker > 1 && this.overst < 0) { if (!over(h) || !over(w)) return (this.stod[i] = 0), null; }
    else if (this.oppen || !this.las?.klart || this.pa[i] < 0 || (this.pa[van] < 0 && w.paMarken)) return (this.stod[i] = 0), null;
    this.stod[i]++;
    if (h.paMarken && (w.paMarken ? this.stod[i] > (ledare ? 26 : 150) : w.vy > 0 && this.stod[i] > 6)) (s.hopp = 1), (this.stod[i] = 0);
    return s;
  }
  /** Trappstegen som har landat, och lådan på sin vagn. */
  hinder(): Lada[] { return [...TRAPPAN.filter((_, n) => this.nere(n)), { ...PLATS, x: this.vagn.x }]; }
  losta() { return [...(this.ylat ? ['ylet'] : []), ...(this.parmar > 1.1 ? ['parmarna'] : []), ...(this.bocker > 1 ? ['bockerna'] : []), ...(this.overst > 1.4 ? ['overst'] : []), ...(this.inne ? ['handtaget'] : [])]; }

  // ---------- Datorns hund ----------
  mal(vad: 'ylet' | 'parmarna' | 'bockerna' | 'overst' | 'handtaget', i: I): Mal | null {
    const { v, stor } = this.r, h = v.hundar[i], van = v.hundar[i ? 0 : 1], stark = i === stor;
    if (vad === 'ylet') return { x: (stark ? 1 : -1) * YLPLATS.x, z: YLPLATS.z, nara: 0.6, gor: avst(van, (stark ? -1 : 1) * YLPLATS.x, YLPLATS.z) < 2.6 ? 'skall' : undefined };
    if (vad === 'parmarna') {
      if (this.parmar >= 0) return { x: h.x, z: h.z };
      return stark ? { x: PARMHYLLA.band[0] + 1.3, z: PARMHYLLA.band[1] + 0.6, nara: 0.45, gor: 'hall' } : { x: PARMHYLLA.x + 3.4, z: PARMHYLLA.z + 3, nara: 0.5, gor: this.lutad > 0.8 ? 'skall' : undefined };
    }
    if (vad === 'bockerna') {
      if (this.bocker >= 0) return { x: h.x, z: h.z };
      if (stark) {
        const q = this.vagn;
        if (q.inne) return { x: PLATS.x + PLATS.b / 2 + 1.1, z: PLATS.z, nara: 0.5, gor: 'hall' };
        const ut = PLATS.b / 2 + v.typer[i].kropp.radie + 0.04;
        // Står hon uppe på lådan kliver hon ner på baksidan av den först.
        return h.y < 0.5 && h.x > q.x + ut - 0.25 ? { x: q.x + ut, z: q.z, gor: 'knuffa', mot: [-1, 0], nara: 0.8 } : { x: q.x + ut + 0.5, z: q.z, nara: 0.35 };
      }
      if (h.y > 2.9) return { x: PLATS.x - 0.4, z: PLATS.z, nara: 0.7, gor: this.vagn.halls ? 'skall' : undefined };
      return this.klattra(h, this.vagn.inne ? 2 : 1);
    }
    if (vad === 'overst') {
      if (this.overst >= 0) return { x: h.x, z: h.z };
      // De samlas på lådan och hoppar upp på böckerna samtidigt.
      const sida = (stark ? 1 : -1) * 0.95;
      if (h.y < PLATS.topp - 0.2) return this.klattra(h, 2);
      if (h.y > TJOCK.topp - 0.2 || van.y > PLATS.topp - 0.2) return { x: TJOCK.x + sida, z: TJOCK.z, nara: 0.2 };
      return { x: PLATS.x + sida * 0.8, z: PLATS.z - 0.3, nara: 0.35 };
    }
    // Handtaget: båda väntar in varandra på översta steget och hoppar samtidigt.
    if (h.y < OVERST) return this.klattra(h, 5);
    const plats = this.plats(i);
    if (this.pa[i] >= 0) return { x: plats.x, z: SISTA.handtag.z, nara: 0.4 };
    return this.pavag[i] ? { x: plats.x, z: SISTA.handtag.z, nara: 0.15 } : { ...plats, nara: 0.4 };
  }
  /** Var datorns hund väntar på översta steget innan de hoppar. */
  private plats = (i: I) => ({ x: SISTA.handtag.x + (i === this.r.stor ? 1 : -1) * 1.05, z: TRAPPAN[5].z + 0.4 });
  /** Nästa trappsteg upp, till och med steg `sista`. Den går mot mitten av varje steg och hoppar själv. */
  klattra(h: HundLage, sista: number): Mal {
    const n = TRAPPAN.findIndex((q) => h.y < q.topp - 0.2), k = Math.min(sista, n < 0 ? sista : n), q = TRAPPAN[k];
    return k === n || n < 0 ? { x: k === 2 ? this.vagn.x : q.x, z: q.z, nara: 0.25 } : { x: TRAPPAN[k].x, z: TRAPPAN[k].z, nara: 0.4 };
  }
}
