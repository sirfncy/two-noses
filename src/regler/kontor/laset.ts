import { stjarnsmall } from '../samspel';
import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, DT, Ihop, klam, lugnet, PI, vrid, type Del, type I, type Rum, type Glid } from './grund';
import { OVERST, SISTA, type Finalen } from './trappan';

const T = INST.kontor.las;
/** Låskistan av mässing sitter på dörren, ovanför handtaget. Insidan: gången längst ner, kugghjulen ovanför den, och regeln överst. */
export const LAS = { x0: -3.2, x1: 3.3, z: SISTA.z + 0.68, golv: 8.35, hjul: 10.4, tak: 12.45, hal: 2.72 } as const;
/** Kolvarna, i den ordning den lilla möter dem i gången. Samma kolvar går upp genom våningen med kugghjulen, och där möter han dem åt andra hållet. */
export const KOLVAR = [2.1, 0.5, -1.1] as const;
/** Kugghjulen han springer på, från vänster till höger, och avsatsen under spärren. */
export const KUGGAR = [-1.9, -0.3, 1.3] as const, AVSATS = 2.87;
/** Linorna: rakt framför sin kolv, och den tjocka till regeln längst till vänster. `stor` är var hon står när hon drar. */
export const LINOR = { x: [2.1, 0.5, -1.1, -2.7], z: -943.7, stor: -942.1 } as const;
/** Kolvarna går i otakt. */
export const FAS = [0.62, 0.3, 0] as const;
/** Så nära en kolv kommer han, räknat från mitt till mitt. */
const UT = 0.62, ALLA = 3;

/**
 * Den sista dörrens lås, inifrån. Den lilla kryper in genom nyckelhålet, och den stora drar i linorna utanför.
 * Först lyfter hon en kolv i taget så att han kan springa under den innan fjädern vinner. Sedan springer han på kugghjulen, som får kolvarna att pumpa, och hon måste ta varje lina precis när den är nere.
 * Till sist rycker hon i den tunga regeln i samma ögonblick som han skäller loss spärren. Tre gånger. Efter den första kastar rekylen honom tillbaka ett kugghjul, och efter den andra hela raden, och det går fortare varje gång.
 */
export class Laset implements Del {
  /** 0: ingen är där inne än. 1: gången. 2: kugghjulen. 3: regeln. 4: han far ut igen. 5: klart. */
  del: 0 | 1 | 2 | 3 | 4 | 5 = 0;
  /** Hur uppdragen varje kolv är, från 0 till 1. */
  readonly lyft: [number, number, number] = [0, 0, 0];
  /** Haken som håller kolven nere, tills den lilla har skällt loss den. Den sista snäpper tillbaka. `hakad` är sekunder sedan den släppte. */
  readonly last: [boolean, boolean, boolean] = [false, true, true];
  readonly hakad: [number, number, number] = [99, 99, 99];
  /** Linan den stora håller i, eller −1, hur länge hon har gjort det, och hur länge svansen vilar när fjädern har vunnit. */
  hallen = -1;
  hallit = 0;
  trott = 0;
  /** Sekunder sedan hon tryckte på knappen. */
  private tryckt = 99;
  /** Hur många kolvar han har kommit förbi i gången, och vilket kugghjul han är på. 3 är avsatsen. */
  rum = 0;
  hjul = 0;
  klattrar = false;
  /** Under vilken kolv han sitter fast, eller −1, och hur länge till. */
  under = -1;
  klamd = 0;
  /** Han skuttar under den här kolven just nu, och då stannar den uppe. `ALLA` är när rekylen kastar honom. */
  skuttar = -1;
  /** Sekunder kvar som han ser stjärnor efter att ha stött i en stängd kolv. */
  yr = 0;
  /** Hur många varv axeln som pumpar kolvarna har gått, och hur bra den går: 0 står still. */
  varv = 0;
  drift = 0;
  /** Regeln: hur många hack den har dragits, var den är i bild, och oron som slår takten. */
  hack = 0;
  regel = 0;
  takt = 0;
  /** Sekunder kvar tills rekylen kastar honom tillbaka till det sista kugghjulet. */
  private rekyl = 0;
  /** Sekunder sedan var och en slog till på spärren och regeln. */
  readonly slog: [number, number] = [99, 99];
  readonly ihop = new Ihop();
  private redo = 0;
  /** Sekunder sedan han for ut, och sedan låset började stängas. */
  ut = 0;
  stangt = 0;
  /** Missar i rad i gången och på kugghjulen. */
  private missar = 0;
  /** Sekunder kvar innan ett tryck på en lina som dansar räknas som en miss, och innan nästa miss får räknas. */
  private forsok = 0;
  private raknar = 0;
  /** Kvar av rycket i den tjocka linan. */
  ryck = 0;
  constructor(private r: Rum, private final: Finalen) {
    final.las = this;
    if (r.bygg.lost('laset')) (this.del = 5), (this.stangt = 99), (this.hack = 3), (this.regel = 1);
  }
  /** Regeln är ute, och låset har stängts om sig igen. Först då är handtaget löst. */
  get klart() { return this.del === 5 && this.stangt > T.ut.stangs; }
  get inne() { return this.del > 0 && this.del < 5; }
  get lugn() { return lugnet(this.missar, INST.kontor.ihop.lugnare); }
  /** Det gick. Den som först har missat tre gånger i rad behåller hjälpen i resten av låset. */
  private minns() { this.missar = this.ihop.missar = this.missar > 2 ? this.missar : 0; }
  /** Kolven som är näst på tur att lyftas, eller −1. */
  get nasta() { return this.del === 1 ? (this.rum < 3 ? this.rum : -1) : this.del === 2 ? 2 - this.hjul : -1; }
  /** Hänger knoppen så lågt att den stora når den? I gången gör den alltid det. När kugghjulen går dansar knopparna upp och ner, men den som har missat många gånger når den allt högre upp. */
  nar(k: number) { return this.del !== 2 || this.lyft[k] >= T.nar * (1 - 0.2 * klam(this.missar - 6, 0, 5)); }
  /** Har den stora kommit upp på den sista boken? */
  private uppe = (h: HundLage) => h.y > OVERST;
  /** De som har varit uppe på den sista boken. */
  private varit: [boolean, boolean] = [false, false];
  /** Den som ramlar ner medan vännen är där uppe eller inne i låset behöver inte klättra hela vägen igen. En bubbla hämtar den, så att vännen slipper vänta. */
  fallit(i: I) { const h = this.r.v.hundar[i], van = this.r.v.hundar[i ? 0 : 1]; return this.varit[i] && h.y < OVERST - 2 && !(i === this.r.liten && this.inne) && (this.uppe(van) || this.inne); }
  /** Bubblan till den som är inne i låset stannar utanför, på den sista boken. */
  utanfor(i: I, p: { y: number; z: number }): [number, number, number] | null { return i === this.r.stor && this.inne && p.y > OVERST && p.z < LAS.z + 0.3 ? [LINOR.x[2], SISTA.bok.topp, SISTA.bok.z + 0.3] : null; }

  grepp() {
    if (this.del === 5 || this.trott > 0 || !this.uppe(this.r.v.hundar[this.r.stor])) return [];
    return [0, 1, 2].filter((k) => this.hallen === k || this.del < 2 || (this.del === 2 && this.nar(k) && this.tryckt < T.buffert)).map((k) => ({ id: `lina${k}`, x: LINOR.x[k], z: LINOR.z, r: -3.2 }));
  }
  /** Står den stora vid den tjocka linan? */
  vidRegeln(h: HundLage) { return this.uppe(h) && h.paMarken && Math.abs(h.x - LINOR.x[3]) < 1.1 && Math.abs(h.z - LINOR.stor) < 1.3; }
  handling(h: HundLage, i: I) { return this.del === 3 && i === this.r.stor && this.vidRegeln(h) ? { typ: 'egen' as const, id: 'regeln' } : null; }
  gor(_h: HundLage, i: I, id: string) {
    if (id !== 'regeln' || this.ryck > 0) return;
    this.ryck = T.ryck;
    this.slar(i);
  }
  formaga(h: HundLage, i: I, vad: 'skall' | 'klibb') {
    if (vad !== 'skall' || i !== this.r.liten || !this.inne) return;
    if (this.del === 3) return this.slar(i);
    const k = this.rum;
    if (this.del !== 1 || this.klattrar || k > 2 || !this.last[k] || h.x - KOLVAR[k] > 1.3) return;
    this.last[k] = false;
    this.hakad[k] = 0;
    this.r.bygg.hand('kontor:haken', KOLVAR[k], LAS.golv + 0.7, LAS.z, i, k);
  }
  /** Den ena slår till. Gör vännen det i samma ögonblick far regeln ett hack. */
  private slar(i: I) {
    const { bygg, v, liten, stor } = this.r;
    this.slog[i] = 0;
    this.missar = this.ihop.missar;
    if (!this.ihop.tryck(i)) return bygg.hand('kontor:spanner', v.hundar[i].x, v.hundar[i].y + 0.6, v.hundar[i].z, i);
    this.slog[liten] = this.slog[stor] = 0;
    this.minns();
    this.hack++;
    this.redo = 0;
    bygg.hand('kontor:regeln', 3.6, 11.9, LAS.z, undefined, this.hack);
    stjarnsmall(v, bygg, this.ihop.isar, 3.6, 12.6, LAS.z);
    bygg.framsteg();
    if (this.hack < 3) return void (this.rekyl = T.rekyl);
    this.del = 4;
    this.ut = 0;
    bygg.hand('kontor:lasupp', 0, 10.4, LAS.z);
  }

  // ---------- Hundarna ----------
  /** Inne i låset springer den lilla på kugghjulen eller trycker mot en kolv och väntar på den stora. */
  trampar(i: I) { return i === this.r.liten && this.inne; }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    const { bygg, bagar, liten } = this.r;
    if (i !== liten) return this.rycker(h);
    if (!this.inne) return this.hoppaIn(h, s);
    this.yr = Math.max(0, this.yr - DT);
    Object.assign(h, { vz: 0, vy: 0, z: LAS.z, paMarken: true, knuffar: false, fast: '', snurr: 0, hallerFormaga: false });
    if (this.klamd > 0) this.sitterFast(h);
    else if (this.klattrar) this.uppfor(h);
    else if (this.del === 1) this.gangen(h, s);
    else if (this.del === 2) this.kuggarna(h, s);
    else if (this.del === 3) {
      h.x += (AVSATS + klam(s.x, -1, 1) * 0.12 - h.x) * Math.min(1, DT * 10);
      h.vx = 0;
      h.vinkel += vrid(h.vinkel, PI / 2 + 0.5) * Math.min(1, DT * 9);
      if (this.rekyl > 0 && (this.rekyl -= DT) <= 0) return this.kastas();
    } else return this.utat(h);
    if (!bagar.pa[liten] && this.klamd <= 0 && !this.klattrar) bygg.knapp(i, s);
    return true;
  }
  /** Från handtaget skuttar han in genom nyckelhålet. Hoppet siktar själv. */
  private hoppaIn(h: HundLage, s: Styrning): boolean {
    const { bygg, bagar, liten } = this.r, t = SISTA.handtag;
    if (this.del !== 0 || s.hopp <= 0 || !h.paMarken || h.y < t.y - 0.6 || Math.abs(h.x - LAS.hal) > 1.15 || Math.abs(h.z - t.z) > 1) return false;
    bygg.hand('kontor:nyckelhal', LAS.hal, LAS.golv + 0.6, LAS.z, liten);
    bagar.starta(liten, [LAS.hal, LAS.golv, LAS.z], 0.46, 0.35, { vinkel: PI, klart: () => ((this.del = 1), bygg.framsteg()) });
    return true;
  }
  private gangen(h: HundLage, s: Styrning) {
    const { bygg, liten } = this.r, forr = this.rum;
    h.y = LAS.golv;
    h.vx += (klam(s.x, -1, 1) * T.fart - h.vx) * Math.min(1, DT * 14);
    let x = h.x + h.vx * DT, a: number = LAS.x0 + 0.4, b: number = LAS.x1 - 0.42;
    for (const k of [0, 1, 2]) {
      const d = h.x - KOLVAR[k];
      if (this.lyft[k] >= T.oppen) continue;
      if (Math.abs(d) >= UT - 0.02) { if (d > 0) a = Math.max(a, KOLVAR[k] + UT); else b = Math.min(b, KOLVAR[k] - UT); continue; }
      // Kolven kommer ner. Den som nästan är förbi får bara en knuff i baken, och den som nyss gick in får en på nosen.
      if (d < -0.2 || d > 0.36) { h.vx = Math.sign(d) * T.fart; x = h.x + h.vx * DT; a = LAS.x0 + 0.4; b = LAS.x1 - 0.42; break; }
      return this.fastna(h, k);
    }
    h.x = klam(x, a, b);
    if (h.x !== x) h.vx = 0;
    if (Math.abs(s.x) > 0.2) h.vinkel += vrid(h.vinkel, (Math.sign(s.x) * PI) / 2) * Math.min(1, DT * 14);
    // Förbi är han först när kolven inte längre kan ta honom.
    this.rum = KOLVAR.filter((k) => h.x < k - 0.2).length;
    if (this.rum > forr) {
      this.minns();
      bygg.framsteg();
      bygg.hand('kontor:forbi', h.x, h.y, h.z, liten, this.rum);
    }
    if (this.rum === 3 && h.x < LAS.x0 + 0.44 && s.x < -0.25) this.klattrar = true;
  }
  /** Uppför kuggstången i vänsterväggen, och ut på det första kugghjulet. */
  private uppfor(h: HundLage) {
    const { bygg, bagar, liten } = this.r;
    h.x += (LAS.x0 + 0.4 - h.x) * Math.min(1, DT * 14);
    h.y += T.klattrar * DT;
    Object.assign(h, { vx: 0, vinkel: h.vinkel + vrid(h.vinkel, -PI / 2) * Math.min(1, DT * 16), klattrar: klam((h.y - LAS.golv) / 0.24, 0, 1) });
    if (h.y < LAS.hjul) return;
    this.klattrar = false;
    h.klattrar = 0;
    this.del = 2;
    this.hjul = 0;
    this.minns();
    bygg.framsteg();
    bygg.hand('kontor:kugg', h.x, h.y, h.z, liten, 0);
    bagar.starta(liten, [KUGGAR[0], LAS.hjul, LAS.z], 0.34, 0.1, { vinkel: PI / 2 });
  }
  /** Han springer på stället och kugghjulet snurrar under tassarna. Hoppknappen tar honom till nästa, om kolven emellan är uppe. */
  private kuggarna(h: HundLage, s: Styrning) {
    const { bygg, bagar, liten } = this.r, g = this.hjul, k = 2 - g, ror = Math.hypot(s.x, s.z), kor = ror > 0.3 && this.yr <= 0, hall = s.x < -0.3 ? -1 : 1;
    // Medan han ser stjärnor rullar hjulet vidare av farten. Den som trycker på hopp om och om igen kommer därför också förbi till slut.
    if (this.yr <= 0) this.drift = klam(this.drift + (kor ? DT / T.start : -DT / 0.35), 0, 1);
    h.x += (KUGGAR[g] - h.x) * Math.min(1, DT * 10);
    h.y = LAS.hjul;
    h.vx = kor ? hall * 5.5 * this.drift : 0;
    h.vinkel += vrid(h.vinkel, (hall * PI) / 2) * Math.min(1, DT * 12);
    if (s.hopp <= 0 || this.yr > 0) return;
    if (this.lyft[k] >= T.oppen) return this.skutta();
    // Är kolven på väg ner hamnar han under den. Är den nere stöter han bara i den.
    if (this.lyft[k] > 0.25) return this.fastna(h, k);
    this.yr = 0.3;
    this.drift *= 0.8;
    bygg.hand('kontor:klonk', KOLVAR[k], h.y + 0.5, h.z, liten);
    bagar.starta(liten, [KUGGAR[g], LAS.hjul, LAS.z], 0.3, 0.16, { vinkel: PI / 2 });
  }
  private skutta() {
    const { bygg, bagar, liten } = this.r, g = this.hjul, till = g < 2 ? KUGGAR[g + 1] : AVSATS;
    this.skuttar = 2 - g;
    bagar.starta(liten, [till, LAS.hjul, LAS.z], T.skutt, 0.12, { vinkel: PI / 2, klart: () => {
      this.skuttar = -1;
      this.hjul++;
      this.minns();
      bygg.framsteg();
      bygg.hand('kontor:kugg', till, LAS.hjul, LAS.z, liten, this.hjul);
      if (this.hjul === 3) this.del = 3;
    } });
  }
  /** Regeln flyttade sig med ett ryck. Alla kolvar hoppar till, och han slår en kullerbytta under dem: första gången till det sista kugghjulet, andra gången hela vägen till det första. */
  private kastas(): boolean {
    const { bygg, bagar, liten } = this.r, hjul = this.hack < 2 ? 2 : 0;
    this.del = 2;
    this.hjul = hjul;
    this.skuttar = ALLA;
    this.drift = 0;
    bygg.hand('kontor:rekyl', AVSATS, LAS.hjul + 0.4, LAS.z, liten);
    bagar.starta(liten, [KUGGAR[hjul], LAS.hjul, LAS.z], hjul ? 0.5 : 0.95, 0.2, { snurr: hjul ? -1 : -3, vinkel: PI / 2, klart: () => (this.skuttar = -1) });
    return true;
  }
  private fastna(h: HundLage, k: number) {
    this.under = k;
    this.klamd = T.klamd;
    this.missar++;
    h.vx = 0;
    this.r.bygg.hand('kontor:klamd', KOLVAR[k], h.y + 0.4, h.z, this.r.liten, k);
  }
  /** Kläms han sitter han fast ett ögonblick med viftande svans, och far sedan tillbaka dit han kom ifrån. Lyfter vännen kolven är han fri direkt. */
  private sitterFast(h: HundLage) {
    const { bygg, bagar, liten } = this.r, k = this.under, upp = this.del === 2, fran = upp ? 1 : -1;
    h.x += (KOLVAR[k] - fran * 0.12 - h.x) * Math.min(1, DT * 16);
    h.y = upp ? LAS.hjul : LAS.golv;
    h.vx = 0;
    if (this.lyft[k] >= T.oppen) {
      this.klamd = 0;
      this.under = -1;
      if (upp) this.skutta();
      return;
    }
    if ((this.klamd -= DT) > 0) return;
    this.klamd = 0;
    this.under = -1;
    bygg.hand('kontor:klamut', h.x, h.y + 0.4, h.z, liten);
    bagar.starta(liten, [upp ? KUGGAR[this.hjul] : KOLVAR[k] + 0.8, h.y, LAS.z], 0.36, 0.14, { vinkel: (fran * PI) / 2 });
  }
  /** Regeln är ute. Allt skallrar, luckan i avsatsen faller, och han far ner genom schaktet och ut genom nyckelhålet. */
  private utat(h: HundLage): boolean {
    const { bygg, bagar, liten } = this.r, { skallrar, faller, flyger } = T.ut, t = (this.ut += DT), f = klam((t - skallrar) / faller, 0, 1);
    h.x += (LAS.hal - h.x) * Math.min(1, DT * 10);
    h.y = LAS.hjul + (t < skallrar ? Math.abs(Math.sin(t * 9)) * 0.22 : 0) - (LAS.hjul - LAS.golv) * f * f;
    Object.assign(h, { vx: 0, paMarken: t < skallrar, vinkel: h.vinkel + vrid(h.vinkel, 0) * Math.min(1, DT * 8) });
    if (f < 1) return true;
    bygg.hand('kontor:plopput', LAS.hal, LAS.golv + 0.5, LAS.z, liten);
    bagar.starta(liten, [1.7, SISTA.bok.topp, SISTA.bok.z], flyger, 0.45, { snurr: -1, vinkel: 0, klart: () => ((this.del = 5), (this.stangt = 0), bygg.framsteg()) });
    return true;
  }
  /** Hon står kvar med svansen om den tjocka linan medan hon rycker. */
  private rycker(h: HundLage): boolean {
    if (this.ryck <= 0) return false;
    this.ryck = Math.max(0, this.ryck - DT);
    const drag = Math.sin((1 - this.ryck / T.ryck) * PI);
    h.x += (LINOR.x[3] - h.x) * Math.min(1, DT * 14);
    h.z += (LINOR.stor + drag * 0.55 - h.z) * Math.min(1, DT * 18);
    h.vinkel += vrid(h.vinkel, 0) * Math.min(1, DT * 18);
    Object.assign(h, { vx: 0, vz: 0, vy: 0, paMarken: true, knuffar: false, hallerFormaga: false, fast: this.ryck > 0 ? 'regeln' : '' });
    return true;
  }

  // ---------- Maskineriet ----------
  steg(styr: readonly [Styrning, Styrning]) {
    const { bygg, stor, v } = this.r, S = v.hundar[stor], forr = this.hallen;
    this.slog[0] += DT;
    this.slog[1] += DT;
    v.hundar.forEach((h, i) => (this.varit[i] ||= this.uppe(h) && h.paMarken));
    if (this.del === 5) return void ((this.stangt += DT), (this.regel = 1), this.sank());
    this.tryckt = styr[stor].formaga > 0 ? 0 : this.tryckt + DT;
    this.trott = Math.max(0, this.trott - DT);
    this.missade(S, styr[stor].formaga > 0);
    this.hallen = S.fast.startsWith('lina') ? +S.fast[4] : -1;
    const k = this.hallen;
    this.hallit = k >= 0 && k === forr ? this.hallit + DT : 0;
    // Kom hon så sent att svansen tog grannens lina, eller släppte hon innan han hann under, är det också en miss.
    const n = this.nasta, bommade = k >= 0 ? this.del === 2 && k !== n : forr === n && !this.last[n] && this.trott <= 0;
    if (k !== forr && n >= 0 && this.skuttar < 0 && bommade) this.missar++;
    if (k >= 0 && k !== forr) bygg.hand(this.last[k] && this.del === 1 ? 'kontor:kolvlast' : this.del === 2 ? 'kontor:linan' : 'kontor:kolvupp', KOLVAR[k], LAS.golv + 1, LAS.z, stor, k);
    // Fjädern är stark. Efter en stund orkar hon inte hålla emot längre.
    if (k >= 0 && this.hallit > T.haller[this.del === 2 ? 1 : 0] * this.lugn && this.skuttar < 0) {
      this.trott = T.trott;
      if (k === this.nasta && !this.last[k]) this.missar++;
      bygg.hand('kontor:fjadern', LINOR.x[k], 7.4, LINOR.z, stor, k);
    }
    // Haken vid den sista kolven snäpper tillbaka om ingen drar.
    for (const n of [0, 1, 2]) {
      this.hakad[n] += DT;
      if (n === 2 && this.del === 1 && !this.last[n] && this.rum === 2 && this.lyft[n] < 0.2 && this.hakad[n] > T.hake * this.lugn) (this.last[n] = true), bygg.hand('kontor:hakar', KOLVAR[n], LAS.golv + 0.7, LAS.z, undefined, n);
    }
    if (this.del === 2) this.varv += (DT * this.drift) / (T.varv[Math.min(2, this.hjul) + this.hack] * this.lugn);
    this.sank();
    if (this.del === 3) this.regeln();
    this.regel += (this.hack / 3 - this.regel) * Math.min(1, DT * 14);
  }
  /** Trycker hon när knoppen är för högt upp räknas det också som en miss, så att axeln går lugnare och lugnare för den som är sen. */
  private missade(S: HundLage, tryck: boolean) {
    const n = this.nasta;
    this.raknar -= DT;
    if (this.del !== 2 || n < 0 || S.fast || this.skuttar >= 0) return void (this.forsok = 0);
    if (this.forsok > 0 && (this.forsok -= DT) <= 0) this.missar++, (this.raknar = 0.8);
    if (tryck && this.forsok <= 0 && this.raknar <= 0 && this.uppe(S) && Math.abs(S.x - LINOR.x[n]) < 0.9) this.forsok = T.buffert + 0.05;
  }
  /** Kolvarna: upp när hon drar, annars ner med fjädern, eller i axelns otakt när kugghjulen går. */
  private sank() {
    for (const n of [0, 1, 2]) {
      const forr = this.lyft[n], drar = this.hallen === n && this.trott <= 0, tak = this.last[n] && this.del === 1 ? 0.08 : 1;
      const pump = this.del === 2 ? T.lyfter * this.drift * Math.max(0, Math.sin(2 * PI * (this.varv + FAS[n]))) : 0;
      const golv = this.klamd > 0 && this.under === n ? 0.42 : this.skuttar === n || this.skuttar === ALLA ? 1 : 0;
      this.lyft[n] = drar ? Math.min(tak, forr + DT / T.upp) : Math.max(pump, golv, forr - DT / T.ner);
      if (forr > 0.35 && this.lyft[n] < 0.02 && this.del !== 2) this.r.bygg.hand('kontor:kolvner', KOLVAR[n], LAS.golv, LAS.z, undefined, n);
    }
  }
  /** Den tunga regeln: tre hack, i takt med oron som slår fortare och fortare. */
  private regeln() {
    const { bygg, v, liten, stor } = this.r, takt = T.takt[Math.min(2, this.hack)] * this.ihop.lugn, slag = Math.floor(this.takt);
    this.takt += DT / takt;
    if (Math.floor(this.takt) !== slag) bygg.hand('kontor:tick', 0, 11.5, LAS.z, undefined, slag % 2);
    this.redo = this.vidRegeln(v.hundar[stor]) && this.ryck <= 0 && !this.r.bagar.pa[liten] ? this.redo + DT : 0;
    const ensam = this.ihop.steg();
    if (ensam !== null) bygg.hand('kontor:regelsitter', v.hundar[ensam].x, v.hundar[ensam].y + 0.6, v.hundar[ensam].z, ensam);
  }
  glider(): Glid[] { return [[this, ['varv', 'regel', 'takt', 'ut']], [this.lyft, ['0', '1', '2']]]; }
  losta() { return this.del === 5 ? ['laset'] : []; }

  // ---------- Datorns hund ----------
  mal(i: I): Mal | null {
    const { v, stor, liten } = this.r, h = v.hundar[i], L = v.hundar[liten], S = v.hundar[stor];
    if (this.del === 5) return { x: h.x, z: h.z };
    if (!this.uppe(h) && !(i === liten && this.inne)) return this.final.klattra(h, 5);
    if (i === stor) {
      if (this.del === 3) return { x: LINOR.x[3], z: LINOR.stor, nara: 0.3 };
      if (this.del > 3) return { x: h.x, z: h.z };
      const k = Math.max(0, this.nasta), mal: Mal = { x: LINOR.x[k], z: LINOR.stor, nara: 0.3 };
      // Hon drar när han står redo vid kolven, och håller i tills han är förbi.
      return this.del === 1 && this.rum < 3 && !this.klattrar && !this.last[k] && L.x - KOLVAR[k] < 1.05 ? { ...mal, gor: 'hall' } : mal;
    }
    if (this.inne) return { x: h.x, z: h.z };
    // Han väntar tills hon är uppe. Sedan går han ut på handtaget, till nyckelhålet.
    return this.uppe(S) || h.y > SISTA.handtag.y - 0.6 ? { x: LAS.hal - 0.15, z: SISTA.handtag.z, nara: 0.15 } : { x: LAS.hal - 0.4, z: SISTA.bok.z - 0.6, nara: 0.4 };
  }
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    const { v, stor, liten, bagar } = this.r, h = v.hundar[i];
    if (this.del > 3) return i === liten && this.inne ? s : null;
    if (i === stor) return this.linorna(h, s, ledare);
    if (!this.inne) {
      if (this.del !== 0 || bagar.pa[i] || !h.paMarken || h.y < SISTA.handtag.y - 0.6 || Math.abs(h.x - LAS.hal) > 0.6 || Math.abs(h.z - SISTA.handtag.z) > 0.6) return null;
      s.hopp = 1;
      return s;
    }
    if (bagar.pa[i] || this.klamd > 0) return s;
    if (this.del === 3) return this.ihop.dator(i, ledare, this.redo) && (!ledare || this.takt % 1 < 0.1) && (s.formaga = 1), s;
    const S = v.hundar[stor];
    if (this.del === 1) {
      const k = this.rum;
      if (k > 2) (s.x = -1);
      else if (this.lyft[k] > 0.9) s.x = -1;
      // Han skäller loss haken när vännen står redo vid linan.
      else if (h.x - KOLVAR[k] > UT + 0.12) s.x = -klam((h.x - KOLVAR[k] - UT) * 3, 0.3, 1);
      else if (this.last[k] && this.uppe(S) && Math.abs(S.x - LINOR.x[k]) < 0.8 && this.hakad[k] > 0.5) s.formaga = 1;
      return s;
    }
    s.x = 1;
    if (this.lyft[2 - this.hjul] > 0.92 && this.yr <= 0) s.hopp = 1;
    return s;
  }
  private linorna(h: HundLage, s: Styrning, ledare: boolean): Styrning | null {
    const { liten, stor, bagar } = this.r;
    if (this.del === 3) {
      if (!this.vidRegeln(h) || avst(h, LINOR.x[3], LINOR.stor) > 0.6) return null;
      if (this.ihop.dator(stor, ledare, this.redo) && (!ledare || this.takt % 1 < 0.1)) s.formaga = 1;
      return s;
    }
    const k = this.nasta;
    if (this.del !== 2 || k < 0 || (bagar.pa[liten] && this.skuttar < 0) || !this.uppe(h) || avst(h, LINOR.x[k], LINOR.stor) > 0.4) return null;
    if (this.hallen === k) s.hallerFormaga = true;
    else if (this.trott <= 0 && this.nar(k)) (s.formaga = this.tryckt > 0.4 ? 1 : 0), (s.hallerFormaga = true);
    return s;
  }
}
