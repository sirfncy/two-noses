import { INST } from '../installningar';
import { drickplats, SKAL, skalX, type Mal, type Moment } from './bana';
import type { Havet } from './havet';
import type { H2, Krok } from './simning';
import type { Styrning } from './styrning';
import type { Varld } from './varld';

const K = INST.kompis, H = INST.hav, DT = INST.steg;
const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Vart en hund ska i vattnet: som på land, men också hur högt upp, och åt vilket håll den ska dra i slangen. */
export interface HavsMal extends Mal {
  y?: number;
  /** Simma åt det här hållet, även när slangen håller emot. */
  drag?: [number, number];
  /** Slangen ska lägga sig runt den här: simma förbi den på var sin sida, nära botten. */
  krok?: Krok;
  /** Simma förbi kroken på den här sidan: -1 är till vänster. Annars tar den som är längst till vänster den. */
  sida?: number;
  /** Simma runt mitten, åt samma håll som vännen. `hall` är åt vilket håll när det redan är bestämt, och 0 är åt det vanliga. */
  runt?: { x: number; z: number; r: number; hall?: number };
}

/** Vilken sida om kroken en hund ska simma förbi på: den som är längst till vänster tar vänster. */
const sidan = (v: Varld, i: H2) => (v.hundar[0].x <= v.hundar[1].x ? [-1, 1] : [1, -1])[i];
/** Platsen strax förbi en krok, på hundens egen sida. Dit ska den för att slangen ska lägga sig runt den. */
export const forbiKroken = (v: Varld, i: H2, k: Krok, ut = 1.6): HavsMal => ({ x: k.x + sidan(v, i) * (k.r + ut), z: k.z - 1.1, nara: 0.3, krok: k });

/**
 * Datorns hund i vattnet. Den ger samma sorts styrning som en telefon.
 * Den simmar bredvid spelaren, tar sig över det som är i vägen och gör sin del av pusslen. Simmar spelaren sin väg följer den med.
 */
export class Simhund {
  private pagar = '';
  private vantat = 0;
  private vila = 0;
  private springer = false;
  private lugn = 0;
  private settFormaga = -1;
  private harma = -1;
  private ovilja = 0;
  /** På väg tillbaka för att simma förbi en krok en gång till. */
  private om = false;
  private hall = 1;
  /** Hur länge vännen har varit nära en vattenskål som ingen har druckit ur, och hur länge till den här är sugen på att dricka med vännen. */
  private vidSkal = 0;
  private torst = 0;
  /** Hur länge vännen har dragit åt sitt håll utan att komma någonstans, och hur länge till den här följer med i stället för att göra sitt. */
  private kamp = 0;
  private med = 0;

  constructor(private hav: Havet, private i: H2) {}

  las(s: Styrning, ledare: boolean, tarExtra: boolean): Styrning {
    const { hav: { v }, i } = this;
    this.vila--;
    if (!ledare && this.gerSig()) return this.folj(s);
    const skal = this.torstig(ledare);
    if (skal) {
      this.lugn = 0;
      return this.gor(skal, s);
    }
    const m = this.valj(ledare, tarExtra), mal = m && ((v.typer[i].formaga === 'skall' ? m.skall : m.klibb)(v, i) as HavsMal | null);
    if (mal && (ledare || this.redo(m))) {
      this.lugn = 0;
      this.settFormaga = -1;
      return mal.runt ? this.varvet(mal.runt, s, ledare) : this.gor(mal, s);
    }
    return ledare ? s : this.folj(s);
  }

  /** Vill vännen åt sitt håll, men slangen är spänd för att den här vill åt ett annat? Då ger den sig, annars drar de åt var sitt håll i all evighet. */
  private gerSig() {
    // Hos den kittliga ska de dra åt var sitt håll.
    if (this.kittlar) return void (this.kamp = this.med = 0);
    const { hav: { v, simning: s }, i } = this, j = i ? 0 : 1, van = v.hundar[j], fran = s.krok ?? v.hundar[i], [x, z] = s.sim[j].vill, dx = van.x - fran.x, dz = van.z - fran.z, vill = Math.hypot(x, z);
    const drar = s.spand > 0.97 && vill > 0.4 && x * dx + z * dz > 0.3 * Math.hypot(dx, dz) && Math.hypot(van.vx, van.vz) < H.fart * vill * 0.35;
    this.kamp = drar ? this.kamp + DT : Math.max(0, this.kamp - DT);
    if (this.kamp > (H.kompis.gerSig * s.haller(j)) / H.glidAv) (this.kamp = 0), (this.med = H.kompis.foljer), (this.pagar = ''), (this.vantat = 0);
    return (this.med -= DT) > 0;
  }
  /** Ligger slangen under hakan på den kittliga snäckan? */
  private get kittlar() {
    const { simning: { krok }, revet } = this.hav;
    return !!krok && krok === revet.kittlig?.krok;
  }
  /** Simmar runt kroken åt det håll som lindar av slangen. */
  private lindaAv(k: Krok, s: Styrning): Styrning {
    const { hav: { v, simning }, i } = this, h = v.hundar[i], dx = h.x - k.x, dz = h.z - k.z, l = Math.hypot(dx, dz) || 1, hall = Math.sign(simning.varv) * (i ? -1 : 1), in_ = (k.r + 1.4 - l) * 0.6;
    s.x = (-hall * dz + dx * in_) / l;
    s.z = (hall * dx + dz * in_) / l;
    return s;
  }

  /** Till vattenskålen. Den som leder tar nästa på vägen när allt före den är gjort. Kompisen kommer när vännen dricker, eller har varit nära den en stund. */
  private torstig(ledare: boolean): HavsMal | null {
    const { hav: { v }, i } = this, h = v.hundar[i], van = v.hundar[i ? 0 : 1], nu = v.moment()?.z ?? -Infinity, r = v.typer[i].kropp.radie;
    this.torst = h.dricker ? 0 : van.dricker && h.skal !== van.skal ? K.torstig : this.torst - DT;
    const n = v.bana.skalar.findIndex((s, n) => (n > v.skal || (this.torst > 0 && van.skal === n)) && h.skal !== n && nu < s.z && Math.hypot(h.x - skalX(s), h.z - s.z) < K.skalLangst);
    if (n < 0) return (this.vidSkal = 0), null;
    const s = v.bana.skalar[n], x = skalX(s);
    this.vidSkal = Math.hypot(van.x - x, van.z - s.z) < K.skalNara ? this.vidSkal + DT : 0;
    if (n > v.skal && !ledare && this.vidSkal < K.borjaEfter) return null;
    // Den närmaste sidan, eller den andra om vännen redan står där.
    const upptagen = (p: number[]) => +(Math.hypot(p[0] - van.x, p[1] - van.z) < SKAL.uppe), langt = (p: number[]) => Math.hypot(p[0] - h.x, p[1] - h.z);
    const [bast] = [-1, 1].map((sida) => drickplats(s, sida, r)).sort((a, b) => upptagen(a) - upptagen(b) || langt(a) - langt(b));
    return { x: bast[0], z: bast[1], y: s.y, nara: 0.1 };
  }

  private arSnacka(m: Moment) {
    return this.hav.revet.snackor.some((q) => q.p.id === m.id);
  }
  private valj(ledare: boolean, tarExtra: boolean): Moment | null {
    const { hav: { v }, i } = this, van = v.hundar[i ? 0 : 1], nu = v.moment();
    for (const m of v.bana.moment) {
      if (!m.extra || m.klar(v)) continue;
      const nara = Math.hypot(van.x - (m.x ?? 0), van.z - m.z) < 5.5;
      if (ledare ? tarExtra && nu !== null && Math.abs(nu.z - m.z) < 24 && nu.z < m.z + 5 : nara) return m;
    }
    // Pärlorna går att ta i vilken ordning som helst. Då är det den som vännen är vid som gäller.
    if (!ledare && nu && this.arSnacka(nu)) {
      const langt = (m: Moment) => Math.hypot(van.x - m.x!, van.z - m.z), [m] = v.bana.moment.filter((m) => this.arSnacka(m) && !m.klar(v)).sort((a, b) => langt(a) - langt(b));
      if (m && langt(m) < 7.5) return m;
    }
    return nu;
  }

  /** Spelaren ska hinna se vad som finns att göra. Simmar den bort från det slutar datorns hund och följer med. */
  private redo(m: Moment) {
    const { hav: { v, simning }, i } = this, van = v.hundar[i ? 0 : 1], vill = simning.sim[i ? 0 : 1].vill, dx = (m.x ?? van.x) - van.x, dz = m.z - van.z, avst = Math.hypot(dx, dz);
    // Den som simmar framåt är inte på väg bort, även om platsen redan ligger bakom. Men det som är valfritt får man alltid simma ifrån.
    const bort = avst > (m.extra ? 2 : 3) && (m.extra || vill[1] > -0.2) && (vill[0] * dx + vill[1] * dz) / avst < -0.3;
    this.ovilja = bort ? this.ovilja + DT : Math.max(0, this.ovilja - DT);
    // Den som drar ut slangen hos den kittliga simmar inte sin väg, om den inte håller på länge.
    if (this.ovilja > (this.kittlar ? 3 : 0.6)) (this.pagar = ''), (this.vantat = 0);
    if (this.pagar !== m.id && !bort) {
      this.vantat = avst < K.borjaNara ? this.vantat + DT * (m.direkt ? 99 : 1) : 0;
      if (this.vantat > H.kompis.borjaEfter) (this.pagar = m.id), (this.vantat = 0);
    }
    return this.pagar === m.id;
  }

  /** Runt det som är för högt att simma över, på den sida som är närmast. */
  private runt(x: number, z: number): [number, number] {
    const { hav, i } = this, { v } = hav, h = v.hundar[i], dx = x - h.x, dz = z - h.z, l = Math.hypot(dx, dz) || 1;
    let nast: { t: number; x: number; z: number } | null = null;
    for (const [hx, hz, r0, topp] of hav.runt3()) {
      if (topp < h.y + 0.5 || (topp < 3.4 && l > 4)) continue;
      const r = r0 + v.typer[i].kropp.radie + 0.22, t = ((hx - h.x) * dx + (hz - h.z) * dz) / l, tvars = ((hx - h.x) * dz - (hz - h.z) * dx) / l;
      if (t < 0 || t > l + r * 0.4 || Math.abs(tvars) > r || Math.hypot(hx - x, hz - z) < r - 0.1 || (nast && t > nast.t)) continue;
      const s = tvars > 0 ? -1 : 1;
      nast = { t, x: hx + (s * dz * (r + 0.25)) / l, z: hz - (s * dx * (r + 0.25)) / l };
    }
    return nast ? [nast.x, nast.z] : [x, z];
  }

  /** Ett simtag när det behövs för att hålla höjden y. */
  private hojd(s: Styrning, y: number) {
    const h = this.hav.v.hundar[this.i], q = this.hav.simning.sim[this.i];
    if (h.y < y && h.vy < 0.7 && q.tag > 0.42) s.hopp = 1;
  }

  /** Vägen förbi en krok. Först samlas de framför den, sedan simmar de förbi på var sin sida. Gick slangen över eller bredvid börjar de om. */
  private kroken(mal: HavsMal, k: Krok): HavsMal {
    const { v } = this.hav, h = v.hundar[this.i], s = mal.sida ?? sidan(v, this.i), sida = k.x + s * (k.r + 1.6), fel = Math.sign(h.x - k.x) !== s;
    if (v.hundar.every((q) => q.z < k.z - 0.7) || (h.z < k.z + 0.6 && fel)) this.om = true;
    if (h.z > k.z + 1.2) this.om = false;
    if (this.om) return { x: fel ? k.x - s * (k.r + 1.6) : sida, z: k.z + 2, nara: 0.2 };
    const redo = v.hundar.every((q) => q.y < k.y[1] - 0.4) && Math.abs(h.x - sida) < 0.7;
    return h.z > k.z + 0.7 && !redo ? { x: sida, z: k.z + 1.9, nara: 0.25 } : mal;
  }

  /** Runt gångspelet: åt det håll som vännen simmar, annars motsols. */
  private varvet(q: NonNullable<HavsMal['runt']>, s: Styrning, ledare: boolean): Styrning {
    const { v, revet } = this.hav, h = v.hundar[this.i], van = q.hall === undefined ? revet.spel!.runt(this.i ? 0 : 1) : 0, dx = h.x - q.x, dz = h.z - q.z, l = Math.hypot(dx, dz) || 1, in_ = (q.r - l) * 0.5;
    if (q.hall !== undefined) this.hall = q.hall || 1;
    else if (!ledare) this.hall = Math.abs(van) > 0.3 ? Math.sign(van) : this.hall;
    s.x = (this.hall * dz + dx * in_) / l;
    s.z = (-this.hall * dx + dz * in_) / l;
    return s;
  }

  private gor(hit: HavsMal, s: Styrning): Styrning {
    const mal = hit.krok ? this.kroken(hit, hit.krok) : hit;
    const { hav: { v }, i } = this, h = v.hundar[i], [x, z] = this.runt(mal.x, mal.z), dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz), hela = Math.hypot(mal.x - h.x, mal.z - h.z);
    const framme = hela < (mal.nara ?? 0.8);
    if (mal.drag) (s.x = mal.drag[0]), (s.z = mal.drag[1]);
    else if (!framme) {
      const f = Math.min(1, 0.3 + hela / 1.4);
      s.x = (dx / d) * f;
      s.z = (dz / d) * f;
    }
    if (mal.y !== undefined) this.hojd(s, mal.y);
    if (framme && mal.gor === 'skall' && this.vila <= 0) {
      s.formaga = 1;
      this.vila = Math.round((INST.skallPaus + 0.3) / DT);
    }
    if (framme && mal.gor === 'hall') s.hallerFormaga = true;
    return s;
  }

  /** Bredvid vännen, på samma höjd. Drar vännen i något drar den här med. */
  private folj(s: Styrning): Styrning {
    const { hav: { v, simning }, i } = this, j = i ? 0 : 1, jag = v.hundar[i], van = v.hundar[j], q = simning.sim[j], d = Math.hypot(van.x - jag.x, van.z - jag.z) || 1;
    if (this.settFormaga >= 0 && van.antalFormaga > this.settFormaga) this.harma = Math.round(K.harmaFormaga / DT);
    this.settFormaga = van.antalFormaga;
    const simmar = Math.hypot(...q.vill) > 0.1;
    this.lugn = simmar || !q.botten || q.tag < 0.8 ? 0 : this.lugn + DT;
    if (simning.krok) {
      if (this.med > 0 && Math.abs(simning.varv) < 1.5 * Math.PI) return this.lindaAv(simning.krok, s);
      // Slangen ligger runt något: dra åt samma håll som vännen.
      if (simning.drar(j, 'upp') && simning.sim[i].tag > 0.42) s.hopp = 1;
      (s.x = q.vill[0]), (s.z = q.vill[1]);
      return s;
    }
    const varv = this.lugn - K.hyssEfter;
    if (varv >= 0 && varv % (K.hyssPaus + K.hyssTid) < K.hyssTid) {
      // Vännen står still: simma ett varv runt den, med en kullerbytta av bubblor.
      const dx = van.x - jag.x, dz = van.z - jag.z, inat = (d - K.hyssRadie) * 0.8;
      s.x = (-dz + dx * inat) / d;
      s.z = (dx + dz * inat) / d;
      this.hojd(s, van.y + 1.3);
      return s;
    }
    // En plats bredvid och lite bakom vännen, på den sida där den redan är.
    const sida = Math.sign(jag.x - van.x) || (i ? 1 : -1), [tx, tz] = this.runt(klam(van.x + sida * 1.7 + q.vill[0], -12.6, 12.6), van.z + (simmar ? q.vill[1] * 1.2 : 0)), dx = tx - jag.x, dz = tz - jag.z, l = Math.hypot(dx, dz) || 1;
    if (l > (simmar ? 0.5 : 1.3)) this.springer = true;
    if (l < 0.35) this.springer = false;
    if (this.springer) {
      const f = klam(l / 1.3, 0.25, 1);
      s.x = (dx / l) * f;
      s.z = (dz / l) * f;
    }
    if (van.y > jag.y + 0.5 && !q.botten) this.hojd(s, van.y);
    if (this.harma >= 0 && this.harma-- === 0) s.formaga = 1;
    s.hallerFormaga = false;
    return s;
  }
}
