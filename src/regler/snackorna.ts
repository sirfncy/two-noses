import { INST } from '../installningar';
import type { Revet } from './revet';
import type { H2, Handtag, Krok } from './simning';
import type { Kroppen } from './tillagg';
import type { HundLage } from './varld';

const DT = INST.steg, P = INST.hav.pussel;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const narma = (v: number, mal: number, upp: number, ner = upp) => v + klam(mal - v, -ner * DT, upp * DT);

/**
 * De tre snäckorna med pärlor, var och en med sitt eget sätt. Den tunga måste någon hålla upp, den kittliga måste skratta och rymlingen måste stängas in.
 * vrid är hållet gapet vetter åt, som en hunds vinkel, och r är hur stor den är. hall är där svansen tar tag i den tunga, och hage är platsen där rymlingen skuttar runt.
 */
export interface Snackplats {
  id: string;
  slag: 'kittlig' | 'tung' | 'rymling';
  x: number;
  y: number;
  z: number;
  vrid: number;
  r: number;
  hall?: { x: number; z: number };
  hage?: { x: number; z: number; r: number };
}

export abstract class Snacka {
  x: number;
  z: number;
  vrid: number;
  /** 0 = stängd, 1 = helt öppen. */
  glipa = 0;
  tagen: boolean;
  /** Sekunder sedan hundarna fick pärlan. */
  tid = 0;
  constructor(readonly p: Snackplats, readonly nr: number, protected r: Revet) {
    ({ x: this.x, z: this.z, vrid: this.vrid } = p);
    this.tagen = r.bygg.lost(p.id);
    if (this.tagen) (this.tid = 99), (this.glipa = 0.75);
  }
  /** Hur högt över sin plats den är just nu. */
  get lyft() {
    return 0;
  }
  /** Mitt i gapet, en bit framför skalet. */
  fore(d: number): [number, number] {
    return [this.x + Math.sin(this.vrid) * d, this.z + Math.cos(this.vrid) * d];
  }
  protected langt(h: HundLage) {
    return Math.hypot(h.x - this.x, h.z - this.z);
  }
  protected ta() {
    this.tagen = true;
    this.r.bygg.hand('hav:parla', this.x, this.p.y + 0.8, this.z, undefined, this.r.snackor.filter((q) => q.tagen).length - 1);
    this.r.bygg.framsteg();
  }
  steg() {
    if (!this.tagen) return this.gor();
    this.tid += DT;
    this.glipa = narma(this.glipa, 0.75, 1);
  }
  protected abstract gor(): void;
  skall(_h: HundLage) {}
}

/** Den tunga. Skallet väcker den, den stora håller upp skalet med svansen och den lilla simmar in. */
export class Tung extends Snacka {
  /** Sekunder som den är vaken, och sover igen sedan. */
  vaken = 0;
  haller = false;
  private lock: Kroppen;
  constructor(p: Snackplats, nr: number, r: Revet) {
    super(p, nr, r);
    r.bygg.rund(p.x, p.y + 0.24, p.z, p.r, 0.8, true);
    this.lock = r.bygg.rund(p.x, p.y + 1.5, p.z, p.r * 0.92, 1.3, !this.tagen);
  }
  override skall(h: HundLage) {
    const { x, y, z, r } = this.p;
    if (this.tagen || this.langt(h) > INST.forma.radie + r || Math.abs(h.y - y) > 4) return;
    if (this.vaken <= 0) this.r.bygg.framsteg();
    this.vaken = P.vaken;
    this.r.bygg.hand('hav:svar', x, y + 1, z, undefined, this.nr);
  }
  protected gor() {
    const { v, bygg } = this.r, { x, y, z, r } = this.p;
    const stor = v.hundar[v.med('klibb')], liten = v.hundar[v.med('skall')], inne = this.langt(liten) < r + 0.25 && Math.abs(liten.y - y - 0.4) < 1.5, fore = this.haller;
    this.haller = stor.fast === this.p.id;
    // Så länge någon håller i den somnar den inte.
    this.vaken = this.haller ? Math.max(this.vaken, 1.5) : Math.max(0, this.vaken - DT);
    if (this.haller && !fore) bygg.hand('hav:knarr', x, y + 1, z, undefined, this.nr);
    this.glipa = narma(this.glipa, this.haller ? 1 : this.vaken > 0 ? 0.2 : 0, 1.7, 2.4);
    this.lock.form.setEnabled(this.glipa < 0.7 && !inne);
    if (this.glipa > 0.7) {
      if (this.langt(liten) > 0.85 || Math.abs(liten.y - y - 0.4) > 1.3) return;
      this.lock.form.setEnabled(false);
      this.ta();
    } else if (inne && !this.haller) {
      // Skalet smäller igen: den som var på väg in spottas ut med en massa bubblor.
      const ut = [Math.sin(this.vrid), Math.cos(this.vrid)];
      if (this.glipa < 0.6 && liten.vx * ut[0] + liten.vz * ut[1] < 3) {
        liten.vx = ut[0] * P.spott;
        liten.vz = ut[1] * P.spott;
        liten.vy = 2.5;
        if (fore || this.glipa > 0.3) bygg.hand('hav:spott', x, y + 0.8, z, v.med('skall'), this.nr);
      }
    }
  }
}

/**
 * Den kittliga. Slangen läggs under hakan på den, och hundarna drar den fram och tillbaka mellan sig, en i taget. Då skrattar den så att den gapar, och pärlan flyger ut.
 * Drar den ena ut slangen dras den andra in, så turen byter sida av sig själv.
 */
export class Kittlig extends Snacka {
  readonly krok: Krok;
  /** Hur mycket den skrattar, 0 till 1, och hur många drag det har blivit. */
  kittel = 0;
  drag = 0;
  /** Vems tur det är att dra: den som har den korta änden. -1 innan slangen ligger på plats. */
  tur: H2 | -1 = -1;
  /** Sekunder sedan senaste draget, och sedan den började skratta på riktigt. */
  vila = 9;
  skrattar = -1;
  private narmast = 0;
  /** Så långt ut har den som drar kommit, och hur länge det har tagit stopp där. */
  private langst = 0;
  private stopp = 0;
  /** Den som drog senast. Samma hund två gånger i rad kittlar inte. */
  private senast: H2 | -1 = -1;
  constructor(p: Snackplats, nr: number, r: Revet) {
    super(p, nr, r);
    r.bygg.rund(p.x, p.y + 1.15, p.z, p.r * 0.94, 1.6, true);
    this.krok = { id: p.id, x: p.x, z: p.z, y: [p.y + 0.2, p.y + 1.7], kant: true, fram: 2, r: p.r, ligger: p.y + 0.4, kan: () => !this.tagen && this.skrattar < 0 };
  }
  private borjaOm() {
    this.narmast = 9;
    this.langst = this.stopp = 0;
  }
  /** Åt vilket håll en hund ska dra: rakt ut, och lite framåt så att slangen ligger kvar. */
  ut(i: H2): [number, number] {
    const h = this.r.v.hundar[i], van = this.r.v.hundar[i ? 0 : 1];
    return [(h.x - this.x || h.x - van.x) < 0 ? -1 : 1, h.z > this.z - 0.5 ? -0.5 : -0.12];
  }
  protected gor() {
    const { v, simning: s, bygg } = this.r;
    this.vila += DT;
    if (this.skrattar >= 0) {
      this.skrattar += DT;
      this.glipa = narma(this.glipa, 1, 2.6);
      if (this.skrattar > P.skrattTid) this.ta();
      return;
    }
    if (s.krok !== this.krok) this.tur = -1;
    else {
      if (this.tur < 0) (this.tur = this.langt(v.hundar[0]) <= this.langt(v.hundar[1]) ? 0 : 1), this.borjaOm();
      const i = this.tur as H2, d = this.langt(v.hundar[i]);
      this.narmast = Math.min(this.narmast, d);
      const drar = s.drar(i, [Math.sign(v.hundar[i].x - this.x), 0]);
      // Är slangen redan så långt ute som det går är det vännens tur, annars drog den i evighet utan att något hände.
      if (!drar || s.spand < 1 || d > this.langst + 0.05) (this.stopp = 0), (this.langst = d);
      else this.stopp += DT;
      if (this.stopp > 0.5) (this.tur = i ? 0 : 1), this.borjaOm();
      else if (d - this.narmast > P.kittlaDrag && drar) {
        this.tur = i ? 0 : 1;
        this.borjaOm();
        if (this.senast !== i) {
          this.senast = i;
          this.drag++;
          this.vila = 0;
          this.kittel = Math.min(1, this.kittel + 1 / P.kittlaAntal);
          bygg.hand('hav:kittlar', this.x, this.p.y + 1, this.z, i, this.drag);
          bygg.framsteg();
        }
      }
    }
    if (this.vila > P.kittlaMinns) this.kittel = Math.max(0, this.kittel - DT * 0.08);
    this.glipa = narma(this.glipa, this.kittel * 0.5, 2, 0.7);
    if (this.kittel < 0.999) return;
    this.skrattar = 0;
    bygg.hand('hav:skrattar', this.x, this.p.y + 1, this.z, undefined, this.nr);
  }
}

/**
 * Rymlingen: en kammussla som klappar med skalen och skuttar undan. Den hoppar alltid dit det är längst till hundarna, så en ensam hund hinner aldrig i kapp den.
 * Står de på var sin sida vågar den inte hoppa åt något håll. För varje skutt blir den tröttare.
 * Till sist kniper den ihop om pärlan. Den stora tar tag i kanten med svansen och bänder, men orkar bara hålla den på glänt en kort stund. Skäller den lilla in i glipan just då ger den upp.
 * Annars smäller den igen, och för varje gång orkar den hålla emot lite sämre.
 */
export class Rymling extends Snacka {
  /** Har den slutat hoppa och knipit ihop? Sekunder sedan dess, eller -1. */
  kniper = -1;
  /** Sekunder som den har stått på glänt, eller -1 när den är stängd. Och sekunder kvar tills det går att ta tag i den igen. */
  glant = -1;
  hal = 0;
  private skramd = 0;
  /** Så många gånger har den smällt igen. */
  missar = 0;
  /** Hur långt den har kommit i skuttet, 1 är framme. */
  skutt = 1;
  /** Sekunder på samma ställe, och hur många skutt det har blivit. */
  vila = 9;
  antal = 0;
  /** Hur instängd den är, 0 till 1. Vid 1 ger den upp. */
  instangd = 0;
  /** Sekunder sedan den gav upp. */
  gerUpp = -1;
  private fran: [number, number];
  private till: [number, number];
  private kropp: Kroppen;
  constructor(p: Snackplats, nr: number, r: Revet) {
    super(p, nr, r);
    this.fran = this.till = [p.x, p.z];
    this.kropp = r.bygg.rund(p.x, p.y + 1, p.z, p.r * 0.9, 1.4, true);
  }
  override get lyft() {
    return Math.sin(this.skutt * Math.PI) * 0.85;
  }
  /** Där hundarna ska stå: på var sin sida om den. Den som är närmast har sin sida, och vännen den andra. */
  plats(i: H2, ut = P.fangstPlats): [number, number] {
    const { hundar } = this.r.v, n = this.langt(hundar[0]) <= this.langt(hundar[1]) ? 0 : 1, h = hundar[n], d = this.langt(h) || 1, s = (n === i ? ut : -ut) / d;
    return [this.x + (h.x - this.x) * s, this.z + (h.z - this.z) * s];
  }
  /** Är hunden så nära att den stänger vägen? */
  vaktar(i: H2) {
    const h = this.r.v.hundar[i];
    return this.langt(h) < P.fangst && Math.abs(h.y - this.p.y) < 2.2;
  }
  /** Det bästa stället att skutta till: så långt från hundarna som det går, men aldrig rakt förbi någon av dem. */
  private bort(): [number, number] | null {
    const { hundar } = this.r.v, h = this.p.hage!, hem = Math.min(...hundar.map((q) => this.langt(q)));
    let bast = hem + 0.4, vart: [number, number] | null = null;
    for (let k = 0; k < 20; k++) {
      const a = this.vrid + (k / 20) * 2 * Math.PI, l = P.skuttLangd;
      let x = this.x + Math.sin(a) * l, z = this.z + Math.cos(a) * l;
      const ut = Math.hypot(x - h.x, z - h.z);
      if (ut > h.r) (x = h.x + ((x - h.x) * h.r) / ut), (z = h.z + ((z - h.z) * h.r) / ut);
      const dx = x - this.x, dz = z - this.z, L = dx * dx + dz * dz;
      if (L < 0.6) continue;
      const varde = Math.min(...hundar.map((q) => { const f = klam(((q.x - this.x) * dx + (q.z - this.z) * dz) / L), nara = Math.hypot(this.x + dx * f - q.x, this.z + dz * f - q.z); return Math.hypot(x - q.x, z - q.z) - Math.max(0, Math.min(1.4, this.langt(q)) - nara) * 4; }));
      if (varde > bast) (bast = varde), (vart = [x, z]);
    }
    return vart;
  }
  protected gor() {
    const { v, bygg } = this.r, [a, b] = v.hundar;
    if (this.gerUpp >= 0) {
      this.gerUpp += DT;
      this.glipa = narma(this.glipa, 1, 2);
      if (this.gerUpp > P.skrattTid) this.ta();
      return;
    }
    if (this.kniper >= 0) return this.knip();
    if (this.skutt < 1) {
      this.skutt = Math.min(1, this.skutt + DT / P.skuttTid);
      const f = this.skutt * (2 - this.skutt);
      this.x = this.fran[0] + (this.till[0] - this.fran[0]) * f;
      this.z = this.fran[1] + (this.till[1] - this.fran[1]) * f;
      this.glipa = 0.5 * Math.abs(Math.sin(this.skutt * Math.PI * 2));
      if (this.skutt < 1) return;
      this.vila = 0;
      this.kropp.form.setTranslation({ x: this.x, y: this.p.y + 0.3, z: this.z });
      this.kropp.form.setEnabled(true);
      return;
    }
    this.vila += DT;
    // På var sin sida: vinkeln mellan hundarna är större än ett rakt hörn. Den som har skuttat länge nöjer sig med mindre.
    const da = this.langt(a) || 1, db = this.langt(b) || 1, cosv = ((a.x - this.x) * (b.x - this.x) + (a.z - this.z) * (b.z - this.z)) / (da * db);
    const inne = this.vaktar(0) && this.vaktar(1) && cosv < (this.antal > P.skuttMycket ? 0.4 : -0.1);
    this.instangd = narma(this.instangd, inne ? 1 : 0, 1 / P.fangstTid, 1.4);
    // Den flämtar mellan skutten, och darrar när den inte vet vart den ska.
    this.glipa = narma(this.glipa, inne ? 0.1 : 0.16 + 0.1 * Math.sin(v.stegNr * DT * 7), 2);
    if (this.instangd >= 1) {
      this.kniper = 0;
      bygg.hand('hav:fangad', this.x, this.p.y + 1, this.z, undefined, this.nr);
      bygg.framsteg();
      return;
    }
    if (inne || Math.min(da, db) > P.radd || this.vila < P.skuttVila + Math.min(1.1, this.antal * P.skuttTrott)) return;
    const vart = this.bort();
    if (!vart) return;
    this.fran = [this.x, this.z];
    this.till = vart;
    // Den far bakåt, med gapet mot den som jagar.
    this.vrid = Math.atan2(this.x - vart[0], this.z - vart[1]);
    this.skutt = 0;
    this.antal++;
    this.kropp.form.setEnabled(false);
    bygg.hand('hav:skuttar', this.x, this.p.y + 0.6, this.z, undefined, this.antal);
  }
  /** Så länge orkar den stora hålla den på glänt. */
  get glantTid() {
    return P.knip.glant + P.knip.mer * this.missar;
  }
  private knip() {
    const { v, bygg } = this.r, haller = v.hundar[v.med('klibb')].fast === this.p.id;
    this.kniper += DT;
    this.hal = Math.max(0, this.hal - DT);
    this.skramd -= DT;
    if (this.glant >= 0 && this.skramd > 0) return this.uppskramd();
    if (this.glant >= 0) {
      this.glant += DT;
      if (this.glant > this.glantTid) {
        this.missar = Math.min(P.knip.mest, this.missar + 1);
        this.glant = -1;
        this.hal = P.knip.hal;
        bygg.hand('hav:knep', this.x, this.p.y + 0.8, this.z, undefined, this.nr);
      }
    } else if (haller && !this.hal) {
      this.glant = 0;
      bygg.hand('hav:knarr', this.x, this.p.y + 1, this.z, undefined, this.nr);
    }
    this.glipa = narma(this.glipa, this.glant >= 0 ? 0.42 : 0, 5, 9);
  }
  /** Greppet i kanten. Strax efter att den har smällt igen halkar svansen av. */
  grepp(): Handtag[] {
    return this.kniper < 0 || this.gerUpp >= 0 || this.tagen || this.hal > 0 ? [] : [{ id: this.p.id, x: this.x, z: this.z, r: this.p.r * 0.6, y: this.p.y }];
  }
  override skall(h: HundLage) {
    if (this.kniper < 0 || this.gerUpp >= 0 || this.tagen || this.langt(h) > INST.forma.radie || Math.abs(h.y - this.p.y) > 3) return;
    // Den som skäller strax innan den har öppnat sig helt är också i tid.
    if (this.glant < 0) return void (this.skramd = P.knip.fore);
    this.uppskramd();
  }
  private uppskramd() {
    this.gerUpp = 0;
    this.glant = -1;
    this.r.bygg.hand('hav:hoppsan', this.x, this.p.y + 1, this.z, this.r.v.med('skall'), this.nr);
    this.r.bygg.framsteg();
  }
}

export const nySnacka = (p: Snackplats, nr: number, r: Revet) => (p.slag === 'tung' ? new Tung(p, nr, r) : p.slag === 'kittlig' ? new Kittlig(p, nr, r) : new Rymling(p, nr, r));
