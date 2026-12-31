import { INST } from '../../installningar';
import type { Mal } from '../bana';
import { klam, type P3, type Skuttare } from '../fjallvagar';
import { ga, Ihop, stjarnsmall } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import type { Oasritten } from './oasritten';
import { nyKamel, paRyggen, resning, Ryggarna, type Kamelkropp } from './rygg';

const DT = INST.steg, N = INST.oken.ryggar, { hypot, max, min, abs } = Math, HUND = [0, 1] as const;
type I = 0 | 1;

/**
 * Kamelryggarna: karavanen går mot oasen genom den hetaste sanden, och hundarna hoppar från rygg till rygg i var sin rad.
 * Nästa kamel är alltid för långt fram. Skäller den lilla stannar vännens nästa och väntar, och drar den stora i tygeln med munnen backar den lillas nästa intill. Ingen kan alltså komma vidare utan den andra.
 * Fram till den stora vita som leder karavanen måste de ropa och dra på en gång. När båda sitter på den galopperar den hela vägen in i oasen.
 */
export interface Ryggplan {
  /** Där de första ligger och väntar. */
  z: number;
  /** Hur långt från mitten kamelerna i raderna går, och hur stora de är: den lillas till vänster och den storas till höger. */
  ut: number[];
  liten: number[];
  stor: number[];
  /** Den vita som går först. */
  ledare: number;
  /** Där den lägger sig, inne i oasen. Därifrån är den kamelen i `oasritten.ts`. */
  slut: [x: number, z: number];
}

export class Kamelryggar {
  readonly ritt: Ryggarna;
  /** Den lillas rad, den storas rad och sist den vita. */
  readonly djur: Kamelkropp[];
  readonly antal: number;
  /** Hur långt var och en har kommit: -1 är på marken och `antal` är på den vita. */
  readonly stod: [number, number] = [-1, -1];
  /** Vännen har ropat eller dragit, så att nästa kamel kommer. */
  readonly kallad: [boolean, boolean] = [false, false];
  /** Sekunder kvar som den står intill, och tills den hör nästa gång. */
  readonly kvar: [number, number] = [0, 0];
  private vilar = [0, 0];
  /** Ett tryck som kom lite för tidigt räknas så snart kamelen hör igen. */
  private sparat = [0, 0];
  lage: 'vantar' | 'reser' | 'gar' | 'skenar' | 'framme' = 'vantar';
  tid = 0;
  /** Den vita väntar på båda. Den hör bara om de ropar och drar på en gång. */
  readonly ihop = new Ihop(N.ihop);
  /** Missar för var och en. Varje miss gör det lite lättare just för den. */
  readonly missar = [0, 0];
  /** Sekunder sedan var och en senast ropade eller drog, för bilden. */
  readonly drog: [number, number] = [9, 9];
  private liten: I;
  private stor: I;
  private visar = [0, 0];
  /** Hovarna, för ljudet. */
  private hov = 0;
  private hovar = 0;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Ryggplan, private skutt: Skuttare, readonly oasritt: Oasritten) {
    this.liten = v.med('skall') as I;
    this.stor = v.med('klibb') as I;
    this.antal = d.ut.length;
    const rad = (i: I, storlek: number[]) => storlek.map((k, n) => nyKamel((i === this.liten ? -1 : 1) * d.ut[n], d.z - n * N.langt, Math.PI, k, n ? 1 : 0));
    this.djur = [...rad(this.liten, d.liten), ...rad(this.stor, d.stor), nyKamel(0, d.z - this.antal * N.langt, Math.PI, d.ledare, 1)];
    this.ritt = new Ryggarna(v, bygg, 'oken:kamelrygg', (i, k) => this.far(i, k));
    this.ritt.djur.push(...this.djur);
    oasritt.borta = true;
    if (!bygg.lost('kamelryggar')) return;
    this.lage = 'framme';
    this.tid = 9;
    for (const i of HUND) for (let n = 0; n < this.antal; n++) Object.assign(this.kamel(i, n), { z: this.sist(n), fram: 1, bak: 1 });
    this.lamna();
  }
  /** Den vita har lagt sig i oasen, och hundarna har hoppat av. Då tar `oasritten.ts` över samma kamel. */
  private lamna() {
    this.oasritt.borta = false;
    Object.assign(this.vita, { x: 400, z: this.d.slut[1], vx: 0, vz: 0, fram: 0, bak: 0 });
  }
  /** Är den vita här, och inte hos `oasritten.ts`? */
  get har() { return this.vita.x < 300; }
  /** Kamelen i hundens rad, eller den vita. */
  kamel(i: I, n: number): Kamelkropp {
    return this.djur[n >= this.antal ? this.antal * 2 : (i === this.liten ? 0 : this.antal) + max(0, n)];
  }
  get vita() { return this.djur[this.antal * 2]; }
  /** Så långt går den som bär en hund innan den stannar och väntar på nästa hopp. */
  private stopp(n: number) { return this.d.z - N.forst - n * N.vidare; }
  /** Här stannar de andra när allt är klart. */
  private sist(n: number) { return this.d.slut[1] + 30 + (this.antal - 1 - n) * N.langt; }
  /** Vilken i sin rad hunden sitter på, eller null. */
  private pa(i: I): number | null {
    const r = this.ritt.pa[i];
    return !r ? null : r.kamel === this.antal * 2 ? this.antal : r.kamel % this.antal;
  }
  /** Hunden landar bara på sin egen rad, och aldrig längre fram än den kamel som står på tur. */
  private far(i: I, kamel: number) {
    if (kamel === this.antal * 2) return this.lage === 'framme' || (this.stod[i] >= this.antal - 1 && this.lage === 'gar');
    if (this.lage === 'framme' || (kamel < this.antal) !== (i === this.liten)) return false;
    const n = kamel % this.antal;
    return n === max(0, this.stod[i]) || (n === this.stod[i] + 1 && this.lage === 'gar');
  }
  /** Avståndet mellan kamelen hunden står på och nästa, i gångriktningen. */
  mellan(i: I) { return this.kamel(i, this.stod[i]).z - this.kamel(i, this.stod[i] + 1).z; }
  /** Står nästa kamel så nära att det går att hoppa? */
  nara(i: I) { return this.lage === 'gar' && this.stod[i] >= 0 && this.stod[i] < this.antal && this.mellan(i) < this.intill(i) + 0.55; }
  private intill(i: I) { return this.stod[i] === this.antal - 1 ? N.vitan : N.nara; }
  /** Ska båda ropa på den vita nu? */
  get tillsammans() { return this.lage === 'gar' && this.stod[0] >= this.antal - 1 && this.stod[1] >= this.antal - 1; }
  /** Går de två sista kamelerna bredvid varandra? Först då kan den vita ställa sig mellan dem. */
  private get jamna() { return abs(this.kamel(0, this.antal - 1).z - this.kamel(1, this.antal - 1).z) < 0.7; }
  /** Kan vännen hjälpa hunden i vidare just nu? Ingen kommer mer än ett steg före. */
  kan(i: I) {
    const van = i ? 0 : 1;
    if (this.lage !== 'gar' || this.kallad[i] || this.ritt.pa[i] === null) return false;
    return this.tillsammans ? !this.kallad[van] && this.jamna && this.stod[0] === this.stod[1] : this.stod[i] < this.antal - 1 && this.stod[i] <= this.stod[van];
  }
  /** Ska hunden i trycka nu, för vännens skull? */
  ska(i: I) { return this.pa(i) !== null && this.kan(i ? 0 : 1); }
  private hjalp(i: I) { return min(1, this.missar[i] / N.missar); }
  /** Så länge står den kvar: kortare för varje steg, och längre för den som har missat. */
  private star(i: I) { return N.star[min(N.star.length - 1, this.stod[i])] + N.mer * this.hjalp(i); }

  // ---------- Knappen ----------
  /** Skallet får vännens nästa kamel att stanna, och den som drar i tygeln får vännens nästa att backa. */
  kalla(i: I) {
    const van = i ? 0 : 1;
    if (this.pa(i) === null || this.lage !== 'gar') return;
    this.drog[i] = 0;
    if (this.tillsammans) {
      if (!this.kan(i)) return;
      this.ihop.tryck(i);
      this.bygg.hand('oken:vitan', this.vita.x, 2.4, this.vita.z, i);
      if (!this.ihop.bada) return;
      stjarnsmall(this.v, this.bygg, this.ihop.sedan, this.vita.x, 3.4, this.vita.z);
      this.ihop.glom();
      for (const j of HUND) this.kom(j);
      this.bygg.framsteg();
    } else if (this.kan(van)) {
      if (this.vilar[van] > 0) this.sparat[van] = 0.6;
      else this.kom(van);
    }
  }
  private kom(i: I) {
    const q = this.kamel(i, this.stod[i] + 1);
    this.kallad[i] = true;
    this.kvar[i] = this.star(i);
    this.sparat[i] = 0;
    this.bygg.hand('oken:kallad', q.x, 1.8 * q.k, q.z, i ? 0 : 1, i);
  }

  /** Tygeln till vännens nästa kamel är knuten i den storas sadel. Hit hugger den, med munnen. */
  tygel(i: I): { x: number; y: number; z: number } | null {
    if (i !== this.stor || this.lage !== 'gar') return null;
    const q = this.kamel(i, this.stod[i]), h = this.v.hundar[i], [x, y, z] = paRyggen(q, klam((q.z - h.z) / q.k + 0.75, -0.2, 1), h.x < q.x ? 0.3 : -0.3);
    return { x, y: y + 0.35, z };
  }
  // ---------- Hundarna ----------
  styr(h: HundLage, i: I, s: Styrning): boolean {
    const r = this.ritt.pa[i], last = this.lage === 'skenar' || this.lage === 'reser', still = this.lage === 'gar' || last;
    // Den som håller spaken mot nästa kamel medan den väntar går inte över kanten. Bara ett hopp tar den därifrån.
    if (r && still) r.ut = 0;
    if (this.ritt.styr(h, i, last ? { ...s, x: 0, z: 0, hopp: 0 } : s)) return this.bredvid(i), true;
    if (this.stod[i] < 0 || !still || h.bubbla || h.ombord || this.skutt.nu[i]) return false;
    if (h.y < 0.3 || (h.paMarken && h.y < 0.9)) return this.tillbaka(h, i);
    this.sikta(h, i);
    return false;
  }
  /** Två på den vita: de sätter sig på var sin sida. */
  private bredvid(i: I) {
    const r = this.ritt.pa[i]!;
    if (r.kamel !== this.antal * 2 || !this.ritt.pa[i ? 0 : 1] || this.lage === 'framme') return;
    r.b += klam((i === this.liten ? 0.34 : -0.34) - r.b, -1.4 * DT, 1.4 * DT);
    r.u += klam((i === this.liten ? 0.2 : 0) - r.u, -1.6 * DT, 1.6 * DT);
  }
  /** Sanden är glödhet: rakt upp på ryggen igen, där den stod senast. */
  private tillbaka(h: HundLage, i: I) {
    const kamel = this.djur.indexOf(this.kamel(i, this.stod[i])), q = this.djur[kamel], till: P3 = paRyggen(q, -0.05), langt = hypot(till[0] - h.x, till[2] - h.z);
    this.missar[i]++;
    this.bygg.hand('oken:brann', h.x, 0.1, h.z, i);
    this.skutt.ivag(h, i, till, 0.5 + langt * 0.045, 1.5, 0, () => this.ritt.satt(h, i, kamel));
    return true;
  }
  /** Tummen är svår att sikta med. Den som är på väg ner mot sin egen kamel dras lite mot sadeln, och mer för varje miss. */
  private sikta(h: HundLage, i: I) {
    if (!this.nara(i)) return;
    const q = this.kamel(i, this.stod[i] + 1), [x, y, z] = paRyggen(q, 0), dx = x - h.x, dz = z - h.z, l = hypot(dx, dz) || 1, hjalp = this.hjalp(i);
    if (h.y < y - 0.5 || (h.vx * dx + h.vz * dz) / l < 1.2 - 2 * hjalp) return;
    const f = min(l * 3, N.drar[0] + N.drar[1] * hjalp);
    this.bygg.skjuts(i, (dx / l) * f, (dz / l) * f);
  }
  /** Är hunden med i karavanen? Då sköts den heta sanden här, och den skickas aldrig hem till den svala marken. */
  iKaravanen(i: I) { return this.ritt.pa[i] !== null || (this.stod[i] >= 0 && this.lage !== 'vantar' && this.lage !== 'framme'); }
  spaken(h: HundLage, i: I, s: Styrning) { return this.ritt.spaken(h, i, s); }
  runt() { return this.lage === 'vantar' || this.lage === 'framme' ? this.ritt.runt() : []; }

  // ---------- Kamelerna ----------
  steg() {
    this.tid += DT;
    for (const i of HUND) this.drog[i] += DT;
    if (this.lage === 'framme' && this.tid > 60 && this.v.hundar.every((h) => h.z < this.d.slut[1] - 30)) return;
    this.landar();
    if (this.lage === 'vantar' && this.pa(0) === 0 && this.pa(1) === 0) this.byt('reser', 'oken:karavanreser');
    if (this.lage === 'reser') {
      const [fram, bak] = resning(klam(this.tid / N.reser, 0, 1));
      for (const i of HUND) Object.assign(this.kamel(i, 0), { fram, bak });
      if (this.tid >= N.reser) this.byt('gar', 'oken:karavangar');
    }
    if (this.lage === 'gar') this.klockan();
    for (const i of HUND) this.raden(i);
    this.ledaren();
    this.ritt.steg();
    const skenar = this.lage === 'skenar', q = skenar ? this.vita : this.kamel(this.hovar % 2 ? 1 : 0, max(0, this.stod[this.hovar % 2 ? 1 : 0]));
    if (this.lage !== 'gar' && !skenar) return;
    if ((this.hov += hypot(q.vx, q.vz) * DT) < (skenar ? 2.6 : 1.1)) return;
    this.hov = 0;
    this.bygg.hand(skenar ? 'oken:hov' : 'oken:karavansteg', q.x, 0.1, q.z, undefined, this.hovar++ % 5);
  }
  private byt(lage: Kamelryggar['lage'], typ: 'oken:karavanreser' | 'oken:karavangar' | 'oken:skenar' | 'oken:framme') {
    this.lage = lage;
    this.tid = 0;
    this.bygg.hand(typ, this.vita.x, 1.6, this.vita.z);
    this.bygg.framsteg();
  }
  private landar() {
    for (const i of HUND) {
      const n = this.pa(i);
      if (this.lage === 'vantar') { this.stod[i] = n ?? -1; continue; }
      if (n === null || n <= this.stod[i] || this.lage !== 'gar') continue;
      this.stod[i] = n;
      this.kallad[i] = false;
      this.kvar[i] = this.vilar[i] = this.sparat[i] = 0;
      this.missar[i] = max(0, this.missar[i] - 0.3);
      this.bygg.framsteg();
    }
    if (this.lage === 'gar' && this.stod[0] === this.antal && this.stod[1] === this.antal && this.pa(0) !== null && this.pa(1) !== null) this.byt('skenar', 'oken:skenar');
  }
  /** Hur länge nästa kamel står kvar, och när den hör igen. */
  private klockan() {
    this.ihop.steg();
    for (const i of HUND) {
      this.vilar[i] -= DT;
      this.sparat[i] -= DT;
      if (this.sparat[i] > 0 && this.vilar[i] <= 0 && this.kan(i) && !this.tillsammans) this.kom(i);
      if (!this.kallad[i] || !this.nara(i)) continue;
      // Den vita går inte ifrån den som är ensam kvar.
      if (this.stod[i] === this.antal - 1 && this.stod[i ? 0 : 1] === this.antal) continue;
      const luft = this.ritt.pa[i] === null && !this.skutt.nu[i];
      if ((this.kvar[i] -= DT) > 0 || luft) continue;
      this.kallad[i] = false;
      this.vilar[i] = N.vilar;
      this.missar[i] += 0.5;
      const q = this.kamel(i, this.stod[i] + 1);
      this.bygg.hand('oken:gick', q.x, 1.6 * q.k, q.z, undefined, i);
    }
    // Den vita kom intill båda på en gång, och går först när ingen av dem hann.
    if (this.tillsammans && this.kallad[0] !== this.kallad[1] && this.stod[0] === this.stod[1]) this.kallad[0] = this.kallad[1] = false;
  }
  /** Mjukt mot en fart. */
  private mot(q: Kamelkropp, fart: number, a = 13) {
    q.vz += klam(-fart - q.vz, -a * DT, a * DT);
    q.z += q.vz * DT;
  }
  private raden(i: I) {
    const nu = max(0, this.stod[i]), gar = this.lage === 'gar', van = i ? 0 : 1;
    for (let n = 0; n < this.antal; n++) {
      const q = this.kamel(i, n);
      if (!gar) { this.mot(q, 0); continue; }
      if (n < nu) {
        // De som har gjort sitt pustar ut och går sedan efter.
        const fram = this.kamel(i, nu);
        this.mot(q, klam((q.z - fram.z - (nu - n) * 5.4) * 1.2, 0, 1.5));
      } else if (n === nu) {
        // Den som bär en hund går, i takt med vännens. Ropar vännen skyndar den sig fram till nästa.
        const w = this.kamel(van, nu), rids = this.pa(i) === n, sista = n === this.antal - 1, takt = this.stod[van] === nu ? klam((q.z - w.z) * 1.4, sista ? -1.7 : -0.9, 0.9) : 0, brattom = this.kallad[i] && !this.nara(i);
        const kvar = q.z - this.stopp(n) + (brattom && (i === this.stor || sista) ? 1.6 : 0);
        this.mot(q, rids ? klam(kvar * 2.2, 0, brattom ? N.skyndar : N.gang + takt) : 0);
      } else {
        // Nästa håller sig långt före, och de andra lika långt framför den.
        const fore = this.kamel(i, n - 1), kom = n === nu + 1 && this.kallad[i], mal = (kom ? this.intill(i) : N.langt) - (fore.z - q.z), backar = n > nu + 1 ? 0 : i === this.stor ? N.stannar : N.backar;
        this.mot(q, -fore.vz + mal * 4 < 0 ? max(-(kom ? backar : 0), -fore.vz + mal * 4) : min(N.fort, -fore.vz + mal * 4));
      }
    }
  }
  private ledaren() {
    const q = this.vita, [A, B] = HUND.map((i) => this.kamel(i, this.antal - 1)), sista = this.stod.some((n) => n >= this.antal);
    if (this.lage === 'framme') {
      const [fram, bak] = resning(1 - klam((this.tid - 0.15) / N.lagger, 0, 1));
      if (!this.har) return;
      Object.assign(q, { fram, bak });
      q.vx = q.vz = 0;
      if (this.tid < N.lagger + 0.3) return;
      // De hoppar av på var sin sida, vid vattenskålen.
      for (const i of HUND) {
        if (this.pa(i) === null) continue;
        const [x, z] = this.oasritt.uppstig(i);
        this.ritt.pa[i] = null;
        this.skutt.ivag(this.v.hundar[i], i, [x, 0, z], 0.45, 0.8);
      }
      this.lamna();
      return;
    }
    if (this.lage === 'skenar') {
      // I full galopp in i oasen, i en mjuk båge ut åt sidan där den lägger sig.
      const [sx, sz] = this.d.slut, dx = sx - q.x, dz = sz - q.z, l = hypot(dx, dz), fart = hypot(q.vx, q.vz), vill = min(N.skenar, Math.sqrt(2 * N.bromsar * max(0, l - 0.02)) + 0.15), ny = fart + klam(vill - fart, -N.bromsar * 1.6 * DT, 7 * DT);
      // De sista metrarna vrider den sig åt det håll som den ska ligga.
      const mot = l < 5 ? this.oasritt.kropp.vinkel : Math.atan2(dx, dz), sv = Math.atan2(Math.sin(mot - q.vinkel), Math.cos(mot - q.vinkel));
      q.vinkel += klam(sv * 3, -1.4, 1.4) * DT;
      q.vx = (dx / (l || 1)) * ny;
      q.vz = (dz / (l || 1)) * ny;
      q.x += q.vx * DT;
      q.z += q.vz * DT;
      if (l < 0.12) this.byt('framme', 'oken:framme');
      return;
    }
    if (this.lage !== 'gar') return this.mot(q, 0);
    // Sitter en redan på den väntar den på vännen, hur lång tid det än tar.
    const van = HUND.find((i) => this.stod[i] < this.antal), kallad = sista || HUND.some((i) => this.kallad[i] && this.stod[i] === this.antal - 1), fore = sista ? this.kamel(van ?? 0, this.antal - 1).z : kallad ? max(A.z, B.z) : (A.z + B.z) / 2, f = kallad ? min(-A.vz, -B.vz) : (-A.vz - B.vz) / 2, mal = (kallad ? N.vitan : N.langt) - (fore - q.z);
    this.mot(q, f + mal * 4 < 0 ? max(kallad ? -N.stannar : 0, f + mal * 4) : min(N.fort, f + mal * 4));
  }
  /** Är de framme? */
  get klar() { return this.lage === 'framme' && this.tid > N.lagger * 0.8; }
  losta() { return this.lage === 'framme' ? ['kamelryggar'] : []; }

  // ---------- Datorns hund ----------
  private sida(i: I) { return i === this.liten ? -1 : 1; }
  mal(i: I): Mal {
    const q = this.kamel(i, 0), s = this.sida(i);
    return this.lage === 'framme' ? { x: this.d.slut[0] + (i === this.liten ? 2.6 : 4), z: this.d.slut[1] - 2, nara: 0.8 } : { x: q.x + s * 1.7, z: q.z + 0.4, nara: 0.5 };
  }
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    const h = this.v.hundar[i], r = this.ritt.pa[i], van = i ? 0 : 1, still: Styrning = { ...s, x: 0, z: 0, hopp: 0, formaga: 0, hallerFormaga: false };
    const mot = (x: number, z: number, hopp = 0, nara = 0.1): Styrning => { const dx = x - h.x, dz = z - h.z, l = hypot(dx, dz) || 1, f = l < nara && !hopp ? 0 : min(1, l * 2.4) / l; return { ...still, x: dx * f, z: dz * f, hopp }; };
    if (this.lage === 'framme') return r ? still : null;
    if (h.bubbla || h.ombord) return null;
    if (this.lage === 'vantar') {
      const q = this.kamel(i, 0), ute = q.x + this.sida(i) * (0.5 * q.k + this.v.typer[i].kropp.radie + 0.4), w = this.v.hundar[van];
      if (this.v.moment()?.id !== 'kamelryggar' || h.z > this.d.z + 12 || (!ledare && !r && w.z > this.d.z + 7 && this.pa(van) === null)) return null;
      if (r) return mot(q.x, q.z);
      if (!h.paMarken) return h.z < this.d.z + 3 ? mot(q.x, q.z) : null;
      // Runt svansen till utsidan, och upp därifrån.
      const ut = h.x * this.sida(i), nog = abs(ute) - 0.5;
      // Står den framför nosen på en av kamelerna går den in emellan dem först.
      if (ut < nog && h.z < q.z - 1.2 && abs(abs(h.x) - abs(q.x)) < 1.3) return ga(still, h, 0, min(h.z, q.z - 2.4), 0.1);
      if (ut < nog && h.z < q.z + 2.2) return h.z < q.z + 1.8 && (ut < 0 || ut > abs(q.x) - 1.6) && abs(h.x) > 1 ? ga(still, h, h.x, q.z + 2.6, 0.1) : ga(still, h, ute, q.z + 2.6, 0.2);
      if (ut < nog) return ga(still, h, ute, q.z + 2.4, 0.2);
      return hypot(h.x - ute, h.z - q.z) > 0.45 ? ga(still, h, ute, q.z, 0.15) : mot(q.x, q.z, 1);
    }
    if (this.lage !== 'gar' || this.skutt.nu[i]) return still;
    const n = this.stod[i], q = this.kamel(i, n), fram = this.kamel(i, n + 1);
    if (!r) { const [x, , z] = paRyggen(n < this.antal ? fram : q, 0); return mot(x, z); }
    if (n >= this.antal) return still;
    const [mx, , mz] = paRyggen(fram, -0.1), sid = Math.sign(fram.x - q.x) || 1, [ux, , uz] = paRyggen(q, 0.72, -0.38 * sid);
    const redo = hypot(h.x - ux, h.z - uz) < 0.3 && r.tid > N.andas;
    if (redo && this.nara(i) && (this.kvar[i] > 0.3 || this.stod[van] > n)) return mot(mx, mz, 1);
    return { ...mot(ux, uz, 0, 0.12), formaga: +this.ropar(i, ledare) };
  }
  /** Datorns hund ropar så fort det hjälper. Till den vita ropar den när vännen gör det, och händer inget visar den hur man gör. */
  private ropar(i: I, ledare: boolean) {
    const van = i ? 0 : 1, r = this.ritt.pa[i]!, w = this.ritt.pa[van];
    if (!this.ska(i) || !w || r.tid < N.andas || w.tid < N.andas || this.vilar[van] > 0) return (this.visar[i] = 0), false;
    this.visar[i] += DT;
    if (!this.tillsammans) return this.drog[i] > 0.5;
    return this.ihop.svara(i) || (this.visar[i] > (ledare ? 0.5 : 2.6) && this.drog[i] > 1.8);
  }
}
