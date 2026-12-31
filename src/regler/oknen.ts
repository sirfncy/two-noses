import { INST } from '../installningar';
import { Skuttare } from './fjallvagar';
import { okenglid } from './oken/glid';
import { Bollen, type Bollplan } from './oken/bollen';
import { Dynen, type Dynplan } from './oken/dynen';
import { Formorkelsen, type Solport } from './oken/formorkelsen';
import { Grottan, type Grottplan } from './oken/grottan';
import { Kamelerna, type Kamelplan } from './oken/kameler';
import { Kaktussaft, type Saftplan } from './oken/kaktussaft';
import { Kamelryggar, type Ryggplan } from './oken/kamelryggar';
import { Karavanen, type Karavanplan } from './oken/karavan';
import { Lossanden, type Losplan } from './oken/lossanden';
import { Mattan, type Mattplan } from './oken/mattan';
import { Mumien, type Mumieplan } from './oken/mumien';
import { KRANS, Oasen, type Oasplan } from './oken/oasen';
import { Oasritten, type Rittplan } from './oken/oasritten';
import { Ormen, type Ormplan } from './oken/ormen';
import { Ryggarna } from './oken/rygg';
import { Solbollen, type Solsal } from './oken/solbollen';
import { paSanden } from './oken/sandkant';
import { Solen, type Hetta } from './oken/solen';
import { Soluren, type Solurplan } from './oken/soluren';
import { Tidsmaskin, type Tidsplan } from './oken/tidsmaskin';
import { Timglaset, type Glasplan } from './oken/timglaset';
import { Vakterna, type Vaktplan } from './oken/vakterna';
import { Vilkamelerna, type Vilplan } from './oken/vilkameler';
import { ga, PaRyggen } from './samspel';
import type { Styrning } from './styrning';
import type { Byggare, Egna, Tillagg } from './tillagg';
import type { Handling, HundLage, Varld } from './varld';

const DT = INST.steg;

/** Allt som bara finns i öknen. Reglerna, bilden och testerna läser samma beskrivning. */
export interface Okenplan {
  hetta: Hetta;
  solur: Solurplan;
  port: Solport;
  saft: Saftplan;
  dyn: Dynplan;
  grotta: Grottplan;
  ryggar: Ryggplan;
  kameler: Kamelplan;
  oasritt: Rittplan;
  oas: Oasplan;
  vila: Vilplan;
  karavan: Karavanplan;
  boll: Bollplan;
  los: Losplan;
  orm: Ormplan;
  vakt: Vaktplan;
  sal: Solsal;
  mumie: Mumieplan;
  glas: Glasplan;
  matta: Mattplan;
  maskin: Tidsplan;
  /** Runt som står i vägen: hundarna kan inte gå igenom, och datorns hund går runt. */
  hinder: { x: number; y: number; z: number; r: number; h: number }[];
}

/** Kapitel 8, Öknen: allt som bara finns där. Varje del har sin egen fil i `oken/`. */
export class Oknen implements Tillagg {
  readonly skutt = new Skuttare();
  readonly sol: Solen;
  readonly solur: Soluren;
  readonly port: Formorkelsen;
  readonly saft: Kaktussaft;
  readonly dyn: Dynen;
  readonly grotta: Grottan;
  readonly ryggar: Kamelryggar;
  readonly kameler: Kamelerna;
  readonly oasritt: Oasritten;
  readonly oas: Oasen;
  /** Kamelerna man kan stå på: de två som vilar och sedan de fyra i karavanen. */
  readonly ritt: Ryggarna;
  readonly vilar: Vilkamelerna;
  readonly karavan: Karavanen;
  readonly boll: Bollen;
  readonly los: Lossanden;
  readonly orm: Ormen;
  readonly vakt: Vakterna;
  readonly ping: Solbollen;
  readonly mumie: Mumien;
  readonly glas: Timglaset;
  readonly matta: Mattan;
  readonly maskin: Tidsmaskin;
  private vila = [0, 0];
  /** Steget då datorns hund skällde senast. Svaret är detsamma hur många gånger man än frågar i samma steg. */
  private skallde = [-99, -99];

  constructor(readonly v: Varld, private bygg: Byggare, readonly plan: Okenplan) {
    this.sol = new Solen(v, bygg, plan.hetta, this.skutt);
    this.solur = new Soluren(v, bygg, plan.solur, this.sol);
    this.port = new Formorkelsen(v, bygg, plan.port, this.sol);
    this.saft = new Kaktussaft(v, bygg, plan.saft);
    this.dyn = new Dynen(v, bygg, plan.dyn, this.sol);
    this.grotta = new Grottan(v, bygg, plan.grotta);
    this.ryggar = new Kamelryggar(v, bygg, plan.ryggar, this.skutt, new Oasritten(v, bygg, plan.oasritt, this.skutt));
    this.kameler = new Kamelerna(v, bygg, plan.kameler, this.skutt);
    this.oasritt = this.ryggar.oasritt;
    this.oas = new Oasen(v, bygg, plan.oas);
    this.ritt = new Ryggarna(v, bygg);
    this.vilar = new Vilkamelerna(v, bygg, plan.vila, this.ritt);
    this.karavan = new Karavanen(v, bygg, plan.karavan, this.ritt);
    this.boll = new Bollen(v, bygg, plan.boll);
    this.los = new Lossanden(v, bygg, plan.los, this.skutt);
    this.orm = new Ormen(v, bygg, plan.orm, this.skutt);
    this.vakt = new Vakterna(v, bygg, plan.vakt);
    this.ping = new Solbollen(v, bygg, plan.sal);
    this.mumie = new Mumien(v, bygg, plan.mumie);
    this.glas = new Timglaset(v, bygg, plan.glas, this.skutt);
    this.matta = new Mattan(v, bygg, plan.matta, this.skutt);
    this.maskin = new Tidsmaskin(v, bygg, plan.maskin, this.skutt);
    for (const q of plan.hinder) bygg.rund(q.x, q.y + q.h, q.z, q.r, q.h, true);
  }

  // ---------- Så flyttar kapitlet hundarna ----------
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    this.vila[i] -= DT;
    this.ping.styr(h, i, s);
    return this.skutt.steg(h, i) || this.ryggar.styr(h, i, s) || this.karavan.styr(h, i, s) || this.ritt.styr(h, i, s) || this.solur.styr(h, i, s) || this.grotta.styr(h, i, s) || this.kameler.styr(h, i, s) || this.oasritt.styr(h, i, s) || this.los.styr(h, i, s) || this.orm.styr(h, i, s) || this.glas.styr(h, i, s) || this.matta.styr(h, i, s);
  }
  /** Den som just skuttade tillbaka från den heta sanden pustar ut ett ögonblick, så att den inte springer rakt ut igen. */
  spaken(h: HundLage, i: 0 | 1, s: Styrning): Styrning | null {
    return this.sol.vilar(i) ? { ...s, x: 0, z: 0, hopp: 0 } : this.grotta.spaken(h, i, s) ?? this.ryggar.spaken(h, i, s) ?? this.ritt.spaken(h, i, s);
  }

  /** Saften gör en hund snabb, och skarabén gör den lilla stark. */
  kraft(i: 0 | 1) {
    return this.saft.kraft(i) ?? this.boll.kraft(i);
  }

  // ---------- Knappen ----------
  formaga(h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb') {
    if (this.glas.vidHandtag(h, i)) return this.glas.dra(h, i);
    if (vad === 'skall') this.solur.skall(h, i), this.saft.skall(h, i), this.boll.skall(h, i), this.grotta.skall(h), this.ryggar.kalla(i), this.vilar.skall(h, i), this.orm.skall(i), this.glas.skall(i), this.matta.skall();
    else this.matta.hugg();
    this.port.formaga(h, i, vad);
    this.ping.formaga(i, vad);
    this.los.formaga(h, i, vad);
  }
  handling(h: HundLage, i: 0 | 1): Extract<Handling, { typ: 'egen' }> | null {
    // På kamelryggarna drar den stora i tygeln med munnen. Skallet är den lillas vanliga knapp.
    if (this.ryggar.ritt.pa[i]) { const p = this.ryggar.tygel(i); return p && { typ: 'egen', id: 'tygeln', bett: p }; }
    const klase = this.karavan.handling(h, i);
    if (klase) return { typ: 'egen', id: klase, ...(klase === 'klasen' && { bett: { x: this.karavan.d.mur.klase[0], z: this.karavan.d.mur.klase[1], y: this.karavan.d.mur.topp + 0.8 } }) };
    if (this.ritt.pa[i]) return null;
    if (this.kameler.vid(h, i)) return { typ: 'egen', id: 'kamel' };
    if (this.oasritt.vid(h)) return { typ: 'egen', id: 'oasritt' };
    return this.dyn.handling(h, i) ?? this.grotta.handling(h, i) ?? this.oas.handling(h, this.vilar.kliar) ?? this.glas.handling(h, i) ?? this.matta.handling(h, i);
  }
  gor(h: HundLage, i: 0 | 1, id: string) {
    if (this.vila[i] > 0) return;
    if (id === 'dynen') return this.dyn.gor(h, i);
    if (id === 'tygeln') return this.ryggar.kalla(i);
    this.vila[i] = 0.35;
    if (['fackla', 'nosa', 'hog', 'gnag'].includes(id)) this.grotta.gor(h, i, id);
    else if (id === 'lyft') return;
    else if (id === 'klasen' || id === 'mumlar') this.karavan.gor(h, i, id);
    else if (id === 'kamel') this.kameler.stigPa(h, i);
    else if (id === 'oasritt') this.oasritt.stigPa(h, i);
    else if (id === 'glas') this.glas.hoppaIn(h, i);
    else if (id === 'tofs') this.matta.dra(h, i);
    else this.oas.gor(h, i, id);
  }
  grepp() {
    return [...this.solur.grepp(), ...this.port.grepp(), ...this.vilar.grepp(), ...this.karavan.grepp(), ...this.los.grepp(), ...this.orm.grepp(), ...this.ping.grepp()];
  }

  // ---------- Efter att hundarna har rört sig ----------
  glider() {
    return okenglid(this);
  }
  steg(styr: readonly [Styrning, Styrning]) {
    this.solur.steg();
    this.port.steg();
    this.saft.steg();
    for (const i of [0, 1] as const) this.sol.skydd[i] = this.saft.skyddad(i) || this.ryggar.iKaravanen(i);
    this.sol.steg();
    this.dyn.steg();
    this.grotta.steg();
    this.ryggar.steg();
    const lopp = this.kameler.antal;
    this.kameler.steg();
    this.oasritt.steg();
    // Vinnaren får en röd fez och tvåan en blomkrans.
    if (this.kameler.antal > lopp) for (const i of [0, 1] as const) (this.oas.hatt[i] = this.kameler.vinnare === i ? 1 : KRANS), (this.oas.bytte[i] = 0);
    this.oas.steg();
    this.vilar.steg();
    this.karavan.steg();
    this.ritt.steg();
    this.parygg();
    this.boll.steg(styr);
    this.los.steg();
    this.orm.steg();
    this.vakt.steg();
    this.ping.steg();
    this.mumie.steg();
    this.glas.steg(styr);
    this.matta.steg();
    this.maskin.steg();
  }
  /** Varje kamel i karavanen har ett ben på sadeln. Det går med, och den som kommer upp får det. Några av dem som går genom den heta sanden har också ett. */
  ryggben(): [godis: number, kamel: number, ritt: Ryggarna][] {
    return this.v.bana.godis.flatMap((g, n): [number, number, Ryggarna][] => (!g.egen ? [] : g.z > this.plan.ryggar.slut[1] ? [[n, g.y, this.ryggar.ritt]] : [[n, this.karavan.forsta + g.y, this.ritt]]));
  }
  private parygg() {
    for (const [n, kamel, ritt] of this.ryggben()) {
      const i = ritt.pa.findIndex((r) => r?.kamel === kamel && Math.abs(r.u) < 0.75);
      if (i < 0 || this.v.godis.has(n)) continue;
      this.v.godis.add(n);
      this.bygg.hand('godis', this.v.hundar[i].x, this.v.hundar[i].y + 0.7, this.v.hundar[i].z);
    }
  }
  /** Bubblan lämnar aldrig någon på sand som blir het. Är vännen där ute landar hunden på närmaste ställe som alltid är svalt. */
  utanfor(i: 0 | 1, p: { x: number; y: number; z: number }) {
    return this.solur.behovs(i, p) ?? this.grotta.utanfor(i, p) ?? (p === this.v.hundar[i] ? null : this.sol.narmast(p.x, p.z));
  }
  /** Alla ben syns hela tiden. De stora i dynen och i kistan sticker upp ur dem, men går inte att ta förrän det är öppet. */
  finns(vad: 'godis' | 'ben', nr: number) {
    return vad === 'godis' || (nr === 0 ? this.dyn.klar > INST.handling.fyndTid : nr === 1 || this.mumie.oppen);
  }
  /** Glasögonen sitter på statyn uppe på taket. Mattan flyger förbi rakt under dem först. */
  sakFramme() {
    return this.matta.framme;
  }
  losta() {
    return [...this.port.losta(), ...this.grotta.losta(), ...this.ryggar.losta(), ...this.orm.losta(), ...this.vakt.losta(), ...this.ping.losta(), ...this.glas.losta(), ...this.matta.losta()];
  }

  // ---------- Datorns hund ----------
  kompis(i: 0 | 1, s: Styrning, ledare: boolean, tarExtra: boolean): Styrning | null {
    if (this.skutt.nu[i]) return s;
    const [mx, mz] = this.plan.mumie.marke, van = this.v.hundar[i ? 0 : 1], h = this.v.hundar[i], vill = !this.v.ben.has(2) && h.y > 5 && h.z < this.plan.sal.dorr.z - 1.4 && (ledare ? tarExtra && this.ping.klar && Math.abs(h.z - mz) < 12 : Math.hypot(van.x - mx, van.z - mz) < 3);
    return this.solur.kompis(i, s) ?? this.vakt.kompis(i, s, ledare) ?? this.saft.kompis(i, s, ledare) ?? this.grotta.kompis(i, s) ?? this.ryggar.kompis(i, s, ledare) ?? this.kameler.kompis(i, s, ledare) ?? this.oasritt.kompis(i, s, ledare, !!this.ritt.pa[i]) ?? this.kamelerna(i, s, ledare, tarExtra) ?? (ledare && tarExtra ? this.oasritt.tillFots(i, s) : null) ?? (this.los.paHuvudet ? null : this.rygg.kompis(this.v, i, s)) ?? this.los.kompis(i, s, ledare) ?? this.orm.kompis(i, s) ?? this.boll.kompis(i, s, ledare) ?? this.ping.kompis(i, s, ledare) ?? this.mumie.kompis(i, s, vill) ?? this.glas.kompis(i, s, ledare) ?? this.matta.kompis(i, s, ledare);
  }
  private rygg = new PaRyggen();
  /** Datorns hund vid de vilande kamelerna och i karavanen. Den är med när spelaren är det, och släpper dadlarna när spelaren har gått vidare. */
  private kamelerna(i: 0 | 1, s: Styrning, ledare: boolean, tarExtra: boolean): Styrning | null {
    const { v, karavan } = this, h = v.hundar[i], van = v.hundar[i ? 0 : 1], { dadel, hylla } = this.plan.vila, tagna = (nara: (g: { x: number; y: number; z: number }) => boolean) => v.bana.godis.every((g, n) => g.egen || !nara(g) || v.godis.has(n));
    const klar: [boolean, boolean] = [tagna((g) => g.y > 3.5 && Math.abs(g.z - dadel.z) < 4), tagna((g) => g.y > 3.5 && Math.abs(g.z - hylla.z) < 3)], [sx, sz] = this.plan.karavan.stolpe, sist = karavan.djur.at(-1)!;
    const med = ledare ? tarExtra && h.z < hylla.z + 2 && h.z > this.plan.karavan.mur.z1 - 4 && (klar[1] || karavan.led !== null || karavan.uppe(h) || karavan.uppe(van)) : van.z > this.plan.karavan.mur.z1 - 2 && (karavan.led !== null || karavan.mun || karavan.uppe(van) || (this.ritt.pa[i ? 0 : 1]?.kamel ?? -1) >= karavan.forsta || Math.hypot(van.x - sx, van.z - sz) < 3.2 || Math.hypot(van.x - sist.x, van.z - sist.z) < 2.6);
    // Uppe på hyllan: till benen som är kvar där.
    if (h.y > hylla.topp - 0.1 && h.x > hylla.kant - 0.2 && Math.abs(h.z - hylla.z) < 3) {
      const g = v.bana.godis.find((q, n) => !q.egen && q.y > hylla.topp && Math.abs(q.z - hylla.z) < 3 && !v.godis.has(n));
      if (g) return ga(s, h, g.x, g.z, 0.3);
    }
    return this.vilar.kompis(i, s, ledare, tarExtra, klar) ?? karavan.kompis(i, s, med, v.ben.has(1), ledare);
  }
  /** Sant högst en gång i sekunden: då får datorns hund skälla igen. */
  far(i: 0 | 1, steg = 54) {
    const n = this.v.stegNr, nu = n === this.skallde[i] || n - this.skallde[i] > steg;
    if (nu) this.skallde[i] = n;
    return nu;
  }
  /** Den följer aldrig med ut på het sand. */
  folj(i: 0 | 1): [number, number] | null {
    const van = this.v.hundar[i ? 0 : 1];
    return this.plan.hetta.falt.some((y) => paSanden(y, van)) ? [0, 0] : null;
  }
  runt(): [number, number, number][] {
    const k = this.plan.orm.korg;
    return [...this.plan.hetta.socklar.map(([x, z, r]): [number, number, number] => [x, z, r]), ...this.plan.hinder.map((q): [number, number, number] => [q.x, q.z, q.r]), ...this.saft.runt(), ...this.grotta.runt(), ...this.ryggar.runt(), ...this.kameler.runt(), ...this.oasritt.runt(), ...this.oas.runt(), ...this.ritt.runt(), ...this.boll.runt(), [k[0], k[1], k[2]], ...this.mumie.runt()];
  }
}

export const iOknen = (v: Varld) => v.egna as Oknen;
export const oknen = (plan: Okenplan, pussel: Egna['pussel']): Egna => ({ skapa: (v, bygg) => new Oknen(v, bygg, plan), pussel });
