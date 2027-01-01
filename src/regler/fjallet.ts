import { INST } from '../installningar';
import { skuldran } from '../varldar/fjallkust';
import { Ankarliften, type Liftplan } from './ankarliften';
import type { Yta } from './bana';
import { Bjornen, type Bjornplats } from './bjornen';
import { Bjornungen, type Ungplan } from './bjornungen';
import { Blasten, type Blastplats } from './blasten';
import { Chokladen, type Chokladplats } from './chokladen';
import { inom, Kanor, kurva, Skuttare, type Kana, type P3 } from './fjallvagar';
import { Glid, type Glidsak } from './glid';
import { Gondolen, type Gondolplats } from './gondolen';
import { Isen, type Isbit } from './isblock';
import { Isflackar, type Isflack } from './isflackar';
import { Isproppen, type Propp } from './isproppen';
import { Kulan, type Kulbana } from './kulan';
import { Lavinen, type Lavinplan } from './lavinen';
import { Sken, type Bage } from './norrsken';
import { Repet, type Repplats } from './repet';
import { Sladen, type Sladbana } from './slade';
import { type Slapplats, Slaprepet } from './slaprepet';
import { Slungan, type Slungplats } from './slungan';
import { Snodrivan, type Drivplats } from './snodrivan';
import { type Blankplan, Blankis } from './blankisen';
import { type Kanonplan, Snokanonen } from './snokanonen';
import { type Krigsplats, Snobollskriget } from './snobollskriget';
import { Snorullen, type Snorullplats } from './snorullen';
import { STILLA, type Styrning } from './styrning';
import { Halsduken } from './toppen';
import type { Byggare, Egna, Kroppen, Tillagg } from './tillagg';
import type { Handling, HundLage, Varld } from './varld';
import { Vinschen, type Vinschplats } from './vinschen';

const DT = INST.steg, N = INST.fjall;

/** Snögubben byggs av båda: den ena rullar upp snö från vänster och den andra från höger, så här många tag var. */
export interface Snogubbe { x: number; y: number; z: number; r: number; tag: number }
/** Fjällripan sitter still tills någon skäller, och flyger då till nästa plats. */
export type Ripa = P3[];
/** Allt som bara finns på fjället. Reglerna, bilden och testerna läser samma beskrivning. */
export interface Fjallplan {
  /** Isplätten med snögubbens huvud. */
  kula: Kulbana;
  /** Repet som hundarna bär över isen, och kroken och stolpen där det behövs sedan. */
  slap: Slapplats;
  repplatser: Repplats[];
  vinsch: Vinschplats;
  driva: Drivplats;
  snogubbe: Snogubbe;
  ripor: Ripa[];
  kanor: Kana[];
  /** Blank is: ytan och hur högt den ligger. */
  is: { yta: Yta; y: number; /** Rund is: radien, räknad från mitten av ytan. */ r?: number; /** Fläckar med snö där tassarna får fäste: x, z och radie. Där står man när man knuffar eller är stopp. */ sno: [number, number, number][] }[];
  /** Isfläckar i snön, där man bara glider rakt fram. */
  flackar: Isflack[];
  isbitar: Isbit[];
  bagar: Bage[];
  bjorn: Bjornplats;
  unge: Ungplan;
  gondol: Gondolplats;
  slade: Sladbana;
  lavin: Lavinplan;
  lift: Liftplan;
  propp: Propp;
  rulle: Snorullplats;
  choklad: Chokladplats;
  krig: Krigsplats;
  slunga: Slungplats;
  blast: Blastplats;
  kanon: Kanonplan;
  blank: Blankplan;
  /** Stammar och annat runt som står i vägen: hundarna kan inte gå igenom, och datorns hund går runt. */
  hinder: { x: number; y: number; z: number; r: number; h: number }[];
  /** Där marken tar slut alldeles bakom något. Datorns hund letar aldrig efter en väg den vägen. */
  stup: [x: number, z: number, r: number][];
  /** Istappar som klingar när någon springer under dem. Ett skall får dem att spela allihop. */
  klockor: P3[];
}

/** Kapitel 6, Norrskensfjället: allt som bara finns där. Varje del har sin egen fil. */
export class Fjallet implements Tillagg {
  readonly skutt = new Skuttare();
  /** Vid veven ska den lilla släppa i tid, annars slår vännen i isen. */
  egnaTummar(i: 0 | 1) {
    return this.v.hundar[i].ombord === 'vinschen';
  }
  readonly kulan: Kulan;
  readonly slap: Slaprepet;
  readonly rep: Repet;
  readonly vinsch: Vinschen;
  readonly kanor: Kanor;
  readonly isen: Isen;
  readonly flackar: Isflackar;
  readonly sken: Sken;
  readonly slade: Sladen;
  readonly propp: Isproppen;
  readonly slunga: Slungan;
  readonly halsduk: Halsduken;
  readonly blast: Blasten;
  readonly driva: Snodrivan;
  readonly kanon: Snokanonen;
  readonly blank: Blankis;
  readonly bjornen: Bjornen;
  readonly ungen: Bjornungen;
  readonly gondolen: Gondolen;
  readonly rulle: Snorullen;
  readonly choklad: Chokladen;
  readonly krig: Snobollskriget;
  readonly lavin: Lavinen;
  readonly lift: Ankarliften;
  /** Sekunder sedan varje istapp klingade. */
  readonly klang: number[];
  private spelar = 0;
  /** Tagen på snögubben, ett tal för varje hund, och hur länge den har stått klar. */
  readonly gubbe = { tag: [0, 0] as [number, number], klar: 0 };
  /** Vilken plats varje ripa sitter på, och hur långt den har flugit från den förra. */
  readonly ripor: { p: Ripa; plats: number; flyger: number }[];
  /** Molnet som bär den som ramlade, och platsen hunden senast stod säkert på. */
  readonly moln: ({ fran: P3; till: P3; f: number } | null)[] = [null, null];
  private trygg: P3[] = [];
  private gubbKropp: Kroppen;
  private vila = [0, 0];
  /** Steget då datorns hund skällde senast. Svaret är detsamma hur många gånger man än frågar i samma steg. */
  private skallde = [-99, -99];
  private spak: readonly [Styrning, Styrning] = [STILLA, STILLA];
  private glid: Glid;

  constructor(readonly v: Varld, private bygg: Byggare, readonly plan: Fjallplan) {
    // Snön som sluttar ner runt toppen, i låga steg som går att gå på.
    const topp = v.bana.block.find((q) => q.rund && q.b > 20);
    if (topp) for (let ut = 0.5; ut < 5; ut += ut < 2 ? 0.5 : 0.25) bygg.rund(topp.x, topp.topp - skuldran(ut), topp.z, topp.b / 2 + ut, 4, true);
    this.kulan = new Kulan(v, bygg, plan.kula, this.skutt);
    this.slap = this.kulan.slap = new Slaprepet(v, bygg, plan.slap, plan.kula, this.kulan.lost);
    this.rep = new Repet(v, bygg, plan.repplatser, this.skutt);
    this.vinsch = new Vinschen(v, bygg, plan.vinsch, this.skutt, plan.repplatser);
    this.kanor = new Kanor(this.skutt, (typ, h, i) => bygg.hand(typ, h.x, h.y, h.z, i));
    this.isen = new Isen(v, bygg, plan.isbitar, this.skutt);
    this.flackar = new Isflackar(v, bygg, plan.flackar);
    this.sken = new Sken(v, bygg, plan.bagar);
    this.slade = new Sladen(v, bygg, plan.slade, this.skutt);
    this.propp = new Isproppen(v, bygg, plan.propp, this.skutt);
    this.slunga = new Slungan(v, bygg, plan.slunga, this.skutt);
    this.blast = new Blasten(v, bygg, plan.blast, this.skutt);
    this.driva = new Snodrivan(v, bygg, plan.driva, this.skutt);
    this.kanon = new Snokanonen(v, bygg, plan.kanon, this.skutt);
    this.blank = new Blankis(v, bygg, plan.blank);
    this.gondolen = new Gondolen(v, bygg, plan.gondol, this.skutt);
    this.bjornen = new Bjornen(v, bygg, plan.bjorn, this.skutt, (i) => this.ungen.undan(i));
    this.ungen = new Bjornungen(v, bygg, plan.unge, this.skutt, this.bjornen);
    this.rulle = new Snorullen(v, bygg, plan.rulle, this.skutt);
    this.choklad = new Chokladen(v, bygg, plan.choklad, this.slade);
    this.krig = new Snobollskriget(v, bygg, plan.krig);
    this.lavin = new Lavinen(v, bygg, plan.lavin, v.bana.bredd);
    this.lift = new Ankarliften(v, bygg, plan.lift, this.skutt, v.bana.bredd);
    const { sak } = v.bana;
    this.halsduk = new Halsduken(v, bygg, [sak!.x, sak!.y ?? 0, sak!.z], this.skutt);
    this.klang = plan.klockor.map(() => 99);
    for (const q of plan.hinder) bygg.rund(q.x, q.y + q.h, q.z, q.r, q.h, true);
    const g = plan.snogubbe;
    bygg.rund(g.x, g.y + 0.62, g.z, g.r * 0.8, 1.2, true);
    this.gubbKropp = bygg.rund(g.x, g.y + 2.3, g.z, g.r * 0.72, 2.3, false);
    this.ripor = plan.ripor.map((p) => ({ p, plats: 0, flyger: 1 }));
    // Släden, gondolen, snöbollen, isblocken, lavinen och liften minns själva sitt förra läge (`forr`), så de är inte med här.
    const { slunga, lavin } = this;
    this.glid = new Glid([
      [this.kulan, ['tid'], 0.1], [this.bjornen, ['x', 'z'], 0.4], [this.bjornen, ['drag', 'sno'], 0.2], [this.driva, ['drag', 'sjunk', 'f'], 0.2],
      [slunga, ['vinkel'], 0.4], [slunga.boll, ['x', 'y', 'z'], 0.6], [this.vinsch, ['inne', 'langd'], 0.3], [this.vinsch, ['vinkel'], 0.2], [this.rep, ['vinkel', 'spant'], 0.2], [this.propp, ['spant', 'ut'], 0.2],
      ...(['x', 'z'] as const).map((k): Glidsak => [this.slap[k], this.slap[k].map((_, n) => `${n}`), 0.8]), ...this.ungen.glid(), ...this.kanon.glid(), ...this.blank.glid(), [lavin.sida, ['0', '1'], 0.3], [lavin.fram, ['0', '1'], 0.3], [lavin, ['bom'], 0.2], [lavin.upp, lavin.upp.map((_, k) => `${k}`), 0.2], [this.halsduk, ['dragen', 'loss'], 0.2], [this.choklad, ['tippad', 'loss'], 0.2],
    ]);
  }
  glider() {
    return this.glid.lista();
  }

  // ---------- Så flyttar kapitlet hundarna ----------
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    this.vila[i] -= DT;
    const egen = this.buren(h, i, s) || this.skutt.steg(h, i) || this.kulan.styr(h, i) || this.kanor.steg(h, i, s) || this.vinsch.styr(h, i, s) || this.driva.styr(h, i, s) || this.kanon.styr(h, i, s) || this.blank.styr(h, i, s) || this.rep.styr(h, i, s) || this.gondolen.styr(h, i, s) || this.propp.styr(h, i, s) || this.bjornen.styr(h, i, s) || this.ungen.styr(h, i, s) || this.rulle.styr(h, i, s) || this.lavin.styr(h, i, s) || this.lift.styr(h, i, s) || this.choklad.styr(h, i) || this.slade.styr(h, i, s) || this.slunga.styr(h, i, s) || this.halsduk.styr(h, i, s) || this.blast.styr(h, i, s);
    if (egen) return true;
    if (this.gondolen.borda(h, i, s, this.ungen.klar)) return true;
    if (h.paMarken) {
      this.isen.trycker(h, i, s);
      const kana = this.plan.kanor.find((k) => Math.hypot(h.x - k.vag[0][0], h.z - k.vag[0][2]) < k.r && Math.abs(h.y - k.vag[0][1]) < 0.6);
      if (kana) return this.kanor.ivag(h, i, kana), true;
      if (this.fastMark(h)) (this.trygg[i] = [h.x, h.y, h.z]), this.sken.paMark(i);
    } else if (h.vy < -4 && this.trygg[i] && !this.kanon.overKallan(h)) {
      // Den som ramlade från ett ljus som fortfarande lyser kommer tillbaka dit, annars till marken där den stod senast.
      const till = this.sken.plats(i) ?? this.trygg[i];
      if (h.y > till[1] - 1.4 || this.bygg.golv(h.x, h.y + 0.3, h.z) !== null) return false;
      this.moln[i] = { fran: [h.x, h.y, h.z], till, f: 0 };
      this.bygg.hand('fjall:moln', h.x, h.y, h.z, i);
    }
    return false;
  }
  spaken(h: HundLage, i: 0 | 1, s: Styrning) {
    return this.krig.spaken(i) ?? this.ungen.spaken(h, i, s) ?? this.flackar.spaken(h, i, s) ?? this.slap.spaken(h, i, s);
  }
  /** Mark som alltid finns kvar, en bit från kanten. */
  private fastMark(h: HundLage) {
    // På ön med den höga stjärnan sitter ingen fast: den som hoppar ner därifrån kommer tillbaka dit bågen börjar.
    if (this.plan.bagar.some((q) => q.vagar.slice(1).some((vag) => { const [x, y, z] = vag.at(-1)!; return Math.hypot(h.x - x, h.z - z) < 4 && Math.abs(h.y - y) < 1; }))) return false;
    return this.v.bana.block.some((b) => (b.typ === 'mark' || b.typ === 'osynlig') && Math.abs(b.topp - h.y) < 0.12 && (b.rund ? Math.hypot(h.x - b.x, h.z - b.z) < b.b / 2 - 0.7 : Math.abs(h.x - b.x) < b.b / 2 - 0.7 && Math.abs(h.z - b.z) < b.d / 2 - 0.7));
  }
  /** Ett litet moln fångar den som ramlar ner bland molnen, och bär upp den igen. */
  private buren(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    const q = this.moln[i];
    if (!q) return false;
    q.f = Math.min(1, q.f + DT / N.moln);
    h.ombord = 'moln';
    this.bygg.knapp(i, s);
    const upp: P3 = [q.till[0], q.till[1] + 0.9, q.till[2]], hog = Math.max(q.fran[1], q.till[1]) + 1.6;
    const [x, y, z] = kurva([q.fran, [q.fran[0], q.fran[1] - 1.1, q.fran[2]], [(q.fran[0] + upp[0]) / 2, hog, (q.fran[2] + upp[2]) / 2], upp], q.f * q.f * (3 - 2 * q.f));
    Object.assign(h, { vx: (x - h.x) / DT, vy: 0, vz: (z - h.z) / DT, x, y, z, paMarken: false, fast: '' });
    if (q.f < 1) return true;
    this.moln[i] = null;
    h.ombord = '';
    this.skutt.ivag(h, i, q.till, 0.3, 0.3, 0, () => this.bygg.hand('fjall:landar', h.x, h.y, h.z, i));
    return true;
  }

  // ---------- Knappen ----------
  formaga(h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb') {
    if (vad !== 'skall') return;
    if (h.ombord === this.plan.propp.id) return this.propp.grav(h, i);
    if (h.ombord === this.plan.rulle.id) return;
    if (h.ombord === this.plan.lavin.id || h.ombord === this.plan.lift.id || h.ombord === this.plan.kanon.id) return;
    if (h.ombord === N.blank.namn) return this.blank.skall(h);
    if (h.ombord) return h.ombord === 'gondol' ? this.gondolen.skall(i) : this.slade.skall(h, i);
    this.sken.skall(h, i);
    this.propp.skall(h, i);
    this.blast.skall(h, i);
    this.driva.skall(h, i);
    this.isen.skall(h, i);
    this.lavin.skall(h, i);
    this.blank.skall(h);
    this.bjornen.skall(h, i);
    this.ungen.skall(h, i);
    if (!this.spelar && this.plan.klockor.some(([x, , z]) => Math.hypot(x - h.x, z - h.z) < INST.forma.radie)) this.spelar = DT;
    const nara = (p: P3, r = N.sken.radie) => Math.hypot(p[0] - h.x, p[2] - h.z) < r && Math.abs(p[1] - h.y) < 5;
    this.ripor.forEach((q, n) => {
      if (q.flyger < 1 || q.plats >= q.p.length - 1 || !nara(q.p[q.plats])) return;
      q.plats++;
      q.flyger = 0;
      this.bygg.hand('fjall:ripa', ...q.p[q.plats - 1], i, n);
    });
  }
  handling(h: HundLage, i: 0 | 1): Extract<Handling, { typ: 'egen' }> | null {
    const g = this.plan.snogubbe;
    if (this.krig.kanKasta(i)) return { typ: 'egen', id: 'kasta' };
    if (this.slade.vid(h)) return { typ: 'egen', id: 'slade' };
    if (this.lift.vid(h, i)) return { typ: 'egen', id: 'liften' };
    if (this.rulle.vid(h, i)) return { typ: 'egen', id: 'rullen2' };
    if (this.choklad.vid(h, i)) return { typ: 'egen', id: 'chokladen' };
    if (this.halsduk.vid(h, i)) return { typ: 'egen', id: 'halsduken' };
    if (this.vinsch.vid(h, i)) return { typ: 'egen', id: 'vinschen' };
    if (this.bjornen.vid(h, i)) return { typ: 'egen', id: 'rullasno' };
    if (this.propp.vid(h, i)) return { typ: 'egen', id: 'proppen' };
    const unge = this.ungen.handling(h, i);
    if (unge) return unge;
    if (this.gubbe.tag[i] < g.tag && Math.abs(h.y - g.y) < 0.6 && Math.hypot(h.x - g.x, h.z - g.z) < g.r + 1.5) return { typ: 'egen', id: 'snogubbe' };
    return null;
  }
  gor(h: HundLage, i: 0 | 1, id: string) {
    if (id === 'proppen') return this.propp.grav(h, i);
    if (id === 'kasta') return this.krig.kasta(i);
    if (this.vila[i] > 0) return;
    if (id === 'halsduken') return (this.vila[i] = 0.4), this.halsduk.bit(h, i);
    if (id === 'rullen2') return (this.vila[i] = 0.5), this.rulle.gor(h, i);
    if (id === 'stocken' || id === 'stampa' || id === 'lyft') return (this.vila[i] = id === 'stampa' ? 0.45 : 0.3), this.ungen.gor(h, i, id);
    if (id === 'bar') return;
    if (id === 'liften') return (this.vila[i] = 0.5), this.lift.gor(h, i);
    if (id === 'chokladen') return (this.vila[i] = 0.5), this.choklad.gor(h, i);
    if (id === 'slade') return (this.vila[i] = 0.6), this.slade.stigPa(h, i);
    if (id === 'vinschen') return (this.vila[i] = 0.3), this.vinsch.ta(h, i);
    if (id === 'rullasno') return (this.vila[i] = 0.5), this.bjornen.rulla(h, i);
    const g = this.plan.snogubbe, dx = g.x - h.x, dz = g.z - h.z, l = Math.hypot(dx, dz) || 1;
    this.vila[i] = INST.handling.gravTid;
    h.antalGrav++;
    h.vinkel = Math.atan2(dx, dz);
    this.gubbe.tag[i]++;
    this.bygg.hand('fjall:snoboll', h.x + (dx / l) * 0.8, h.y + 0.3, h.z + (dz / l) * 0.8, i);
    if (this.gubbe.tag.some((n) => n < g.tag)) return;
    this.gubbe.klar = DT;
    this.gubbKropp.form.setEnabled(true);
    this.bygg.hand('fjall:snogubbe', g.x, g.y + 1, g.z, i);
  }
  grepp() {
    // Har den lilla kommit över första klyftan är det grenen som gäller, inte stolpen bredvid.
    return [...this.rep.grepp().filter((q) => q.id !== 'rep1' || (this.slap.klart && !this.driva.repetKlart())), ...this.driva.grepp(), ...this.vinsch.grepp(), ...this.sken.grepp(), ...this.bjornen.grepp(), ...this.propp.grepp(), ...this.slunga.grepp(), ...this.choklad.grepp()];
  }
  /** Varm choklad i magen gör den lilla kvick. */
  kraft(i: 0 | 1) {
    return this.choklad.kraft(i) ?? this.ungen.kraft(i);
  }
  /** Till den höga stjärnan går bara ljuset som den stora håller i. Hämtades den dit skulle ingen av dem komma ner. */
  utanfor(i: 0 | 1, p: { x: number; y: number; z: number }): [number, number, number] | null {
    const q = this.v.typer[i].formaga === 'klibb' && this.plan.bagar.find(({ vagar }) => { const slut = vagar[1]?.at(-1); return slut && p.y > slut[1] - 1 && Math.hypot(p.x - slut[0], p.z - slut[2]) < 4.4; });
    return q ? [q.knut[0], q.knut[1], q.knut[2] + 1.7] : null;
  }
  /** På blank is tar det tid att få fart, och den som släpper spaken glider långt. Den som bromsar eller svänger får bättre fäste, annars går det inte att styra. */
  fotfaste(h: HundLage, i: 0 | 1) {
    if (this.flackar.nu[i]) return N.flack.fotfaste;
    if (!this.hal(h)) return this.blast.fotfaste(h, i);
    const { x, z } = this.spak[i], l = Math.hypot(x, z), v = Math.hypot(h.vx, h.vz), [glid, start, broms] = N.is.fotfaste;
    return l < 0.1 ? glid : ((x * h.vx + z * h.vz) / (v || 1)) * INST.rorelse.fart < v - 0.4 ? broms : start;
  }
  /** Står hunden på blank is? Allt som ser ut som is är halt, också sjön där björnungen sitter. */
  hal(h: HundLage) {
    return h.paMarken && this.ungen.paSjon(h) || h.paMarken && this.plan.is.some((q) => Math.abs(h.y - q.y) < 0.2 && inom(q.yta, h) && (!q.r || Math.hypot(h.x - (q.yta[0] + q.yta[1]) / 2, h.z - (q.yta[2] + q.yta[3]) / 2) < q.r) && !q.sno.some(([x, z, r]) => Math.hypot(h.x - x, h.z - z) < r));
  }

  // ---------- Efter att hundarna har rört sig ----------
  steg(styr: readonly [Styrning, Styrning]) {
    this.spak = styr;
    this.kulan.steg();
    this.slap.steg(this.kulan.lost, !!this.kulan.fast);
    this.flackar.nu.forEach((q, i) => q && this.slap.stracker(this.v.hundar[i], i as 0 | 1, q));
    this.rep.steg(styr);
    this.vinsch.steg(styr);
    this.isen.steg(styr);
    this.sken.steg(styr);
    this.slade.steg();
    this.propp.steg(styr);
    this.slunga.steg(styr);
    this.halsduk.steg();
    this.blast.steg();
    this.driva.steg();
    this.kanon.steg();
    this.blank.steg();
    this.bjornen.steg();
    this.ungen.steg(styr);
    this.ungen.efterat();
    this.gondolen.steg();
    this.rulle.steg();
    this.choklad.steg();
    this.krig.steg();
    this.lavin.steg();
    this.lift.steg();
    this.istapparna();
    if (this.gubbe.klar) this.gubbe.klar += DT;
    for (const q of this.ripor) q.flyger = Math.min(1, q.flyger + DT / 1.6);
    this.glid.steg();
  }
  sakFramme() {
    return this.halsduk.loss > 0.9;
  }
  /** Istapparna klingar en i taget när någon springer under dem, och i rad efter ett skall. */
  private istapparna() {
    const fore = this.spelar;
    if (this.spelar) this.spelar += DT;
    if (this.spelar > this.klang.length * 0.13 + 1) this.spelar = 0;
    this.plan.klockor.forEach(([x, y, z], n) => {
      const mittemot = this.v.hundar.some((h) => Math.abs(h.y - y) < 2.6 && Math.hypot(h.x - x, h.z - z) < 0.55);
      this.klang[n] += DT;
      if ((fore && fore <= n * 0.13 + DT && this.spelar > n * 0.13 + DT) || (mittemot && this.klang[n] > 0.5)) {
        this.klang[n] = 0;
        this.bygg.hand('fjall:klocka', x, y, z, undefined, n);
      }
    });
  }
  /** Datorns hund som håller flaket mot en vall väntar, den har inte kört fast. */
  trampar(i: 0 | 1) { return this.ungen.trampar(i) || this.slap.trampar(i); }
  /** Guldbenet i isbiten går inte att ta förrän isen har smält. */
  vagg(i: 0 | 1, x: number, z: number) {
    return this.ungen.vagg(i, x, z) || this.gondolen.vagg(x, z);
  }
  finns(vad: 'godis' | 'ben', nr: number) {
    if (vad === 'ben' && nr === 1) return this.isen.hitta('benbiten').f >= 1;
    return true;
  }
  kompis(i: 0 | 1, s: Styrning, ledare: boolean): Styrning | null {
    if (this.moln[i] || this.skutt.nu[i] || this.kanor.nu[i]) return s;
    const vila = () => { const n = this.v.stegNr, nu = n === this.skallde[i] || n - this.skallde[i] > 54; if (nu) this.skallde[i] = n; return nu; };
    if (this.v.hundar[i].ombord === 'slade') return this.slade.kompis(i, s, vila, ledare);
    if (this.v.hundar[i].ombord === 'gondol') return this.gondolen.kompis(i, s, vila);
    return this.lavin.kompis(i, s) ?? this.lift.kompis(i, s) ?? this.krig.kompis(i, s) ?? this.ungen.kompis(i, s) ?? this.kanon.kompis(i, s) ?? this.blank.kompis(i, s) ?? this.kulan.kompis(i, s, ledare) ?? this.blast.kompis(i, s, vila) ?? this.vinsch.kompis(i, s) ?? this.driva.kompis(i, s) ?? this.rep.kompis(i, s) ?? this.sken.kompis(i, s) ?? this.bjornen.kompis(i, s) ?? this.propp.kompis(i, s, vila) ?? this.slunga.kompis(i, s) ?? this.rulle.kompis(i, s) ?? this.choklad.kompis(i, s);
  }
  losta() {
    return [...this.kulan.losta(), ...this.slap.losta(), ...this.driva.losta(), ...this.isen.losta(), ...this.sken.losta(), ...this.slade.losta(), ...this.propp.losta(), ...this.slunga.losta(), ...this.blast.losta(), ...this.kanon.losta(), ...this.blank.losta(), ...this.bjornen.losta(), ...this.ungen.losta(), ...this.gondolen.losta(), ...this.rulle.losta(), ...this.choklad.losta(), ...this.lavin.losta(), ...this.lift.losta()];
  }
  runt(): [number, number, number][] {
    const g = this.plan.snogubbe;
    return [[g.x, g.z, g.r], ...this.kulan.runt(), ...this.slap.runt(), ...this.vinsch.runt(), ...this.driva.runt(), ...this.kanon.runt(), ...this.blank.runt(), ...this.bjornen.runt(), ...this.ungen.runt(), ...this.gondolen.runt(), ...this.slade.runt(), ...this.choklad.runt(), ...this.krig.runt(), ...this.isen.runt(), ...this.plan.stup, ...this.plan.hinder.map((q): [number, number, number] => [q.x, q.z, q.r])];
  }
}

export const fjallet = (plan: Fjallplan, pussel: Egna['pussel']): Egna => ({
  skapa: (v, bygg) => {
    // En sparning från tiden innan ett pussel fanns är förbi det om skålen ligger på andra sidan.
    const forbi = new Set(pussel.filter((q) => q.z > v.bana.skalar[v.skal].z).map((q) => q.id));
    return new Fjallet(v, { ...bygg, lost: (id) => forbi.has(id) || bygg.lost(id) }, plan);
  },
  pussel,
});
