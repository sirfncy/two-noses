import { INST } from '../installningar';
import type { Yta } from './bana';
import { inom, klam, vand, type P3, type Skuttare } from './fjallvagar';
import { STILLA, type Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, V = INST.fjall.vinsch, G = INST.fjall.rep.tyngd;
/** En tunga av is som sticker ut från väggen, mitt i vägen upp. */
export interface Istunga {
  /** Åt vilket håll den pekar: -1 åt vänster och 1 åt höger. Den som hänger måste ut dit för att komma runt spetsen. */
  at: -1 | 1;
  spets: number;
  /** Där den slutar åt andra hållet. */
  rot: number;
  under: number;
  over: number;
  /** Så långt ut från väggen den når. */
  fram: number;
}
/** Ett vinschspel. Den lilla hakar fast repet i trumman och vevar, och utväxlingen gör att den orkar lyfta den stora i andra änden. */
export interface Vinschplats {
  id: string;
  /** Repplatsen som repet hör till: stolpen och trissan. */
  rep: string;
  /** Mitt på trumman. */
  trumma: P3;
  /** Där den lilla står och vevar. */
  vev: P3;
  /** Hyllan som vinschen står på. */
  hylla: Yta;
  /** Kanten som den stora släpas ut över: x, höjden på marken där och z. */
  kant: P3;
  /** Så långt åt höger pendlar den innan hyllan tar emot, och hur hög hyllan är. */
  vagg: [x: number, hojd: number];
  /** Repet löper först framför tungorna. Så här långt ut åt höger glider det in bakom den övre, och på väg tillbaka, här, bakom den nedre. */
  runt: [ut: number, till: number];
  tungor: Istunga[];
  /** Så högt ska tassarna innan den hoppar in över kanten, och vart. */
  topp: number;
  till: P3;
}
/** En tunga i spelet: hur mycket av spetsen som har gått av, hur många gånger någon har slagit i den, och om den som hänger är bredvid den eller förbi. */
export interface TungLage { t: Istunga; av: number; missar: number; vid: boolean; forbi: boolean; kropp: ReturnType<Byggare['block']> }

/**
 * Vinschen vid isväggen, i tre steg: ut över kanten, förbi två tungor av is och den sista tunga biten.
 * Den stora hänger i svansen och pendlar i sidled, och den lilla vevar när vännen är ute på rätt sida.
 */
export class Vinschen {
  /** Sitter repet på trumman? */
  hakad = false;
  /** Så fort repet går in, i meter per sekund. */
  fart = 0;
  /** Så mycket rep som är uppvindat, i meter. Trumman, kugghjulen och veven vrider sig efter det. */
  inne = 0;
  /** Den stora står på marken, släpas ut mot kanten eller hänger fritt. */
  lage: 'mark' | 'slapas' | 'hanger' = 'mark';
  /** Repets längd från trissan ner till tassarna, vinkeln från lodlinjen (plus åt höger) och hur fort den ändras. */
  langd = 0;
  vinkel = 0;
  vfart = 0;
  /** Hur många av tungorna repet löper innanför, in mot väggen, räknat uppifrån. */
  innanfor: 0 | 1 | 2 = 0;
  readonly tungor: TungLage[];
  /** Sekunder kvar som veven slår bakåt efter en smäll. */
  slar = 0;
  private slint = 0;
  /** Så länge den som hänger har varit under samma tunga utan att komma runt. Spetsen skakar och knakar redan innan den går av. */
  vantat = 0;
  /** Så länge den stora har haft knappen uppe, och så länge den lilla har haft den nere. */
  private lost = 0;
  private nere = 0;
  private kort = 0;
  private tog = 0;
  private lamnar = 0;
  private hangt = 0;
  private fran: P3 = [0, 0, 0];
  private spak: readonly [Styrning, Styrning] = [STILLA, STILLA];
  readonly krok: P3;
  /** Åt vilket håll vinschen står från den som vevar. */
  private at: number;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Vinschplats, private skutt: Skuttare, platser: { id: string; krok: P3 }[]) {
    this.krok = platser.find((q) => q.id === d.rep)!.krok;
    const bak = d.hylla[2], [x, , z] = d.trumma, [vx, y, vz] = d.vev;
    this.tungor = d.tungor.map((t) => ({ t, av: 0, missar: 0, vid: false, forbi: false, kropp: bygg.block({ x: (t.spets + t.rot) / 2, topp: t.over, z: (bak + t.fram) / 2, b: Math.abs(t.rot - t.spets), h: t.over - t.under, d: t.fram - bak, typ: 'osynlig' }) }));
    // Det stora hjulet i sin ställning, och veven som sticker fram mot den som vevar.
    this.at = Math.sign(x - vx);
    bygg.block({ x, topp: y + 2.2, z: z - 0.27, b: 2.1, h: 2.2, d: 0.95, typ: 'osynlig' });
    bygg.block({ x: vx + this.at * 0.56, topp: y + 0.85, z: (z + vz) / 2 - 0.1, b: 0.44, h: 0.85, d: 0.62, typ: 'osynlig' });
  }
  private get liten() { return this.v.med('skall'); }
  private get stor() { return this.v.med('klibb'); }
  /** Den stora är uppe. */
  klar() {
    const h = this.v.hundar[this.stor], { till } = this.d;
    return h.y > till[1] - 0.6 && h.z < till[2] + 2.5;
  }
  /** Tungan som är närmast ovanför den som hänger, eller bredvid den. */
  nasta() { return this.tungor.find((q) => !q.forbi) ?? null; }
  spets(q: TungLage) { return q.t.spets - q.t.at * q.av; }
  paHyllan(h: HundLage) { return h.ombord === 'vinschen' || (inom(this.d.hylla, h, 0.3) && h.y > this.d.vev[1] - 0.6 && h.y < this.d.vev[1] + 1.7); }
  /** Har den lilla ramlat ner från hyllan? Då behöver den repet för att komma tillbaka, och den som hänger glider ner till marken. */
  private borta() {
    const l = this.v.hundar[this.liten], { vev, hylla } = this.d;
    return l.y < vev[1] - 0.6 || l.x < hylla[0] - 1.2;
  }
  /** Håller den stora i repet, så att det finns något att veva upp? */
  haller() { return this.v.hundar[this.stor].fast === this.d.rep; }

  /** Var repets ände hänger: där den stora är, eller rakt ner från trissan när den har tappat taget. */
  grepp() {
    const h = this.v.hundar[this.stor], { kant, vagg, hylla } = this.d;
    // Den som har ramlat ner i klyftan, eller står på en av tungorna, når repet därifrån.
    const har = this.lage !== 'mark' || (this.hakad && h.x > kant[0] && h.x < vagg[0] + 0.6 && h.z < hylla[3] + 5.4 && h.z > hylla[2] && (h.y < kant[1] - 0.9 || h.y > vagg[1] + 1));
    return har ? [{ id: this.d.rep, x: this.krok[0], z: this.krok[2], r: -1.4 }] : [];
  }

  // ---------- Den lilla vid veven ----------
  vid(h: HundLage, i: 0 | 1) {
    const [x, y, z] = this.d.vev;
    return i === this.liten && !this.klar() && Math.abs(h.y - y) < 0.5 && Math.hypot(h.x - x, h.z - z) < 1.05;
  }
  ta(h: HundLage, i: 0 | 1) {
    h.ombord = 'vinschen';
    this.tog = this.lamnar = 0;
    if (this.hakad) return;
    this.hakad = true;
    this.inne = 0;
    this.bygg.hand('fjall:hakar', ...this.d.trumma, i);
    this.bygg.framsteg();
  }
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    return i === this.stor ? this.hang(h, i, s) : this.veva(h, i, s);
  }
  private veva(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (h.ombord !== 'vinschen') return false;
    const { vev } = this.d;
    this.bygg.knapp(i, STILLA);
    // Ett hopp, eller spaken åt sidan en stund utan att veva: då släpper den.
    this.lamnar = Math.hypot(s.x, s.z) > 0.5 && !s.hallerFormaga ? this.lamnar + DT : 0;
    if (this.klar() || s.hopp > 0 || this.lamnar > 0.35) {
      h.ombord = '';
      return false;
    }
    const k = Math.min(1, 12 * DT), [x, y, z] = [h.x, h.y, h.z].map((q, n) => q + (vev[n] - q) * k);
    Object.assign(h, { vx: (x - h.x) / DT, vy: 0, vz: (z - h.z) / DT, x, y, z, paMarken: true });
    vand(h, (this.at * Math.PI) / 2, 12);
    return true;
  }

  // ---------- Den stora i repet ----------
  private hang(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    const { d } = this, [kx, ky, kz] = this.krok;
    if (this.lage === 'mark') {
      if (!this.hakad || h.fast !== d.rep || this.fart <= 0) return false;
      // Repet är spänt. Nu drar vinschen.
      this.langd = Math.hypot(h.x - kx, ky - h.y);
      this.fran = [h.x, h.y, h.z];
      this.lage = h.x < d.kant[0] ? 'slapas' : 'hanger';
      this.innanfor = this.lage === 'hanger' ? 2 : 0;
      this.vinkel = Math.atan2(h.x - kx, ky - h.y);
      this.vfart = this.hangt = this.vantat = this.lost = 0;
      this.tungor.forEach((q) => ((q.forbi = h.y > q.t.over - 0.1), (q.vid = false)));
      h.ombord = 'repet';
      this.bygg.hand('fjall:hissar', h.x, h.y, h.z, i);
    }
    this.bygg.knapp(i, s);
    // Svansen sitter kvar en stund, så den som trycker om och om igen, eller råkar släppa, tappar inte taget.
    this.lost = h.hallerFormaga ? 0 : this.lost + DT;
    const haller = this.lost < V.sitter && !this.borta();
    this.langd -= this.fart * DT;
    this.inne += this.fart * DT;
    if (this.lage === 'slapas') {
      if (!haller) return this.slapp(h), false;
      // Baklänges över snön, fram till kanten.
      const upp = ky - this.fran[1], x = kx - Math.sqrt(Math.max(0, this.langd ** 2 - upp ** 2)), f = klam((x - this.fran[0]) / (d.kant[0] - this.fran[0]), 0, 1), z = this.fran[2] + (d.kant[2] - this.fran[2]) * Math.min(1, f * 1.4);
      const vx = (x - h.x) / DT;
      Object.assign(h, { vx, vy: 0, vz: (z - h.z) / DT, x, y: this.fran[1], z, paMarken: false, fast: d.rep });
      vand(h, Math.atan2(h.x - kx, h.z - kz), 8);
      if (x < d.kant[0] + 0.12) return true;
      this.lage = 'hanger';
      this.vinkel = Math.atan2(x - kx, upp);
      this.vfart = vx / upp;
      return true;
    }
    return this.pendla(h, i, s, haller), true;
  }
  /** Ett steg för den som hänger: spaken ger fart åt det håll den redan svänger, och nästan inget åt det andra. */
  private svang(q: { langd: number; vinkel: number; vfart: number }, fart: number, spak: number) {
    const L = q.langd, med = spak * q.vfart < 0 ? V.mothall : 1;
    q.vfart += ((-G * Math.sin(q.vinkel) + spak * V.driv * med) / L - (V.trog - (2 * fart) / L) * q.vfart) * DT;
    q.vinkel = klam(q.vinkel + q.vfart * DT, -1, 1);
    return [this.krok[0] + Math.sin(q.vinkel) * L, this.krok[1] - Math.cos(q.vinkel) * L];
  }
  private pendla(h: HundLage, i: 0 | 1, s: Styrning, haller: boolean) {
    const { d } = this, [kx, ky, kz] = this.krok, fore = h.y;
    this.hangt += DT;
    if (this.slint > 0) {
      const ut = Math.min(this.slint, 2.6 * DT);
      (this.slint -= ut), (this.langd += ut), (this.inne -= ut);
    }
    // Den som släpper knappen faller inte. Den glider sakta ner, och kan ta tag igen när som helst.
    if (!haller) this.langd += V.glid * DT;
    let [x, y] = this.svang(this, this.fart, haller ? s.x : 0);
    /** Mot något hårt: den stannar där och studsar lite. */
    const stot = (till: number, studs: number) => {
      this.vinkel = Math.asin(klam((till - kx) / this.langd, -1, 1));
      this.vfart *= -studs;
      (x = till), (y = ky - Math.cos(this.vinkel) * this.langd);
    };
    if (x < d.kant[0] + 0.5 && y < d.kant[1] - 0.05 && this.vfart < 0) stot(d.kant[0] + 0.5, 0.25);
    if (x > d.vagg[0] && y < d.vagg[1] && this.vfart > 0) stot(d.vagg[0], 0.25);
    if (!this.innanfor && (x > d.runt[0] || this.hangt > 2.6)) this.innanfor = 1;
    if (this.innanfor === 1 && (x < d.runt[1] || this.hangt > 3.6)) this.innanfor = 2;
    for (const [n, q] of this.tungor.entries()) {
      const { t } = q, spets = this.spets(q), ute = (x - spets) * t.at, topp = y + V.kropp;
      if (q.forbi) {
        if (y >= t.over || fore < t.over - 0.05) continue;
        // Det den har klarat är klart: längre ner än så glider ingen, så länge vännen är kvar vid veven.
        if (!this.borta() && ute >= V.halv * 0.7) {
          (this.langd -= t.over - y), (y = t.over), (this.slint = 0);
          continue;
        }
        // På väg ner igen: den landar på tungan, eller kommer ner bredvid den. Den som håller i sig hänger kvar strax ovanför.
        if (ute < V.halv * 0.7) {
          if (!haller) return this.sta(h, i, x, t.over);
          (this.langd -= t.over - y), (y = t.over), (this.slint = 0);
          continue;
        }
        (q.forbi = false), (q.vid = true);
      }
      if (q.vid) {
        if (topp < t.under) q.vid = false;
        else if (y >= t.over) {
          (q.forbi = true), (q.vid = false), (this.vantat = 0);
          this.bygg.hand('fjall:forbi', x, y, h.z, i, n);
          this.bygg.framsteg();
          continue;
        } else if (ute < V.halv) stot(spets + t.at * V.halv, 0.15);
      } else if (topp >= t.under) {
        if (ute >= V.halv) q.vid = true;
        else {
          this.langd += topp - t.under;
          y = t.under - V.kropp;
          // Bara den som vevas upp i isen slår i. Den som bara svänger under den stryker längs den.
          if (this.fart > 0.1 && this.slar <= 0) this.small(q, n, x, i);
        }
      }
      // Hänger någon under samma tunga länge utan att komma runt ger spetsen med sig, lite i taget.
      if (!q.vid && t.under - topp < 1) {
        const fore = Math.floor(this.vantat / V.knakar);
        this.vantat += DT;
        if (Math.floor(this.vantat / V.knakar) > fore && q.av < V.hogst) this.bygg.hand('fjall:sprakar', spets, t.under, (t.fram + kz) / 2, undefined, n);
      }
      if (this.vantat > V.vantar) (this.vantat = V.vantar - V.sedan), this.lossna(q, n);
      break;
    }
    if (y <= 0) {
      if (!haller) return this.sta(h, i, x, 0);
      // Längs golvet i klyftan, tills repet lyfter.
      (y = 0), (x = kx + Math.sign(x - kx) * Math.sqrt(Math.max(0, this.langd ** 2 - ky ** 2))), (this.vfart *= 0.5);
      this.vinkel = Math.atan2(x - kx, ky);
    }
    const z = h.z + klam((this.innanfor === 2 ? kz : d.kant[2]) - h.z, -2.2 * DT, 2.2 * DT);
    Object.assign(h, { vx: (x - h.x) / DT, vy: (y - h.y) / DT, vz: (z - h.z) / DT, x, y, z, paMarken: false, fast: d.rep });
    // Nosen åt det håll den svänger, lite vänd mot kameran.
    const at = Math.abs(s.x) > 0.3 ? Math.sign(s.x) : Math.abs(this.vfart) > 0.12 ? Math.sign(this.vfart) : Math.sign(Math.sin(h.vinkel)) || 1;
    vand(h, at * 1.15, 3.2);
    if (!haller || this.nasta() || this.langd > ky - d.topp) return;
    this.lage = 'mark';
    this.fart = 0;
    h.ombord = '';
    this.skutt.ivag(h, i, d.till, 0.52, 0.9, 0, () => this.bygg.hand('fjall:uppe', h.x, h.y, h.z, i));
    this.bygg.framsteg();
  }
  /** Rakt upp i isen: snö över ryggen, spärren hoppar över en kugg och den sjunker en bit. */
  private small(q: TungLage, n: number, x: number, i: number) {
    q.missar++;
    this.slar = V.vila;
    this.slint = V.slinter;
    this.fart = 0;
    this.vfart *= 0.6;
    this.bygg.hand('fjall:slag', x, q.t.under, this.krok[2], i, n);
    if (q.missar > 1) this.lossna(q, n);
  }
  /** Ytterst på spetsen går en bit av, så att det blir lättare att komma runt. */
  private lossna(q: TungLage, n: number) {
    if (q.av >= V.hogst) return;
    const fore = this.spets(q), { t, kropp } = q;
    q.av = Math.min(V.hogst, q.av + V.lossnar * Math.max(1, q.missar - 1));
    const nu = this.spets(q), bak = this.d.hylla[2];
    kropp.form.setHalfExtents({ x: Math.abs(t.rot - nu) / 2, y: (t.over - t.under) / 2, z: (t.fram - bak) / 2 });
    kropp.form.setTranslation({ x: (t.rot + nu) / 2, y: (t.over + t.under) / 2, z: (t.fram + bak) / 2 });
    this.bygg.hand('fjall:spets', (fore + nu) / 2, t.under, (t.fram + this.krok[2]) / 2, undefined, n);
  }
  private slapp(h: HundLage) {
    Object.assign(h, { ombord: '', fast: '', vx: 0, vz: 0 });
    this.lage = 'mark';
    this.fart = this.slint = 0;
  }
  /** Tassarna i mark igen, på golvet eller uppe på en av tungorna. */
  private sta(h: HundLage, i: 0 | 1, x: number, y: number) {
    this.slapp(h);
    Object.assign(h, { x, y, z: this.krok[2], vy: 0, paMarken: true });
    this.bygg.hand('fjall:landar', x, y, h.z, i);
  }

  /** Efter att båda har rört sig: hur fort veven går i nästa steg. */
  steg(styr: readonly [Styrning, Styrning]) {
    this.spak = styr;
    const l = this.v.hundar[this.liten], vid = l.ombord === 'vinschen', s = styr[this.stor];
    this.slar = Math.max(0, this.slar - DT);
    this.tog = vid ? this.tog + DT : 0;
    const sist = this.lage === 'hanger' && !this.nasta() ? V.sist[0] + V.sist[1] * klam(-s.z, 0, 1) : V.fart;
    // Ett kort tryck vevar ett helt varv, men aldrig rakt upp i isen. Den som håller inne släpper i samma stund som knappen kommer upp.
    const ner = styr[this.liten].hallerFormaga;
    if (ner) this.kort = 0;
    else if (this.nere) this.kort = Math.max(0, V.varv - this.nere);
    this.nere = ner ? this.nere + DT : 0;
    this.kort = vid ? Math.max(0, this.kort - DT) : 0;
    const vill = vid && this.tog > V.hakar && (ner || (this.kort > 0 && this.fritt())) && this.haller() && !this.slar ? sist : 0;
    this.fart = this.slar ? 0 : this.fart + klam(vill - this.fart, -7 * DT, 4.5 * DT);
    // Går den lilla därifrån, eller är ingen kvar i repet, släpper det från trumman.
    if (this.hakad && this.lage === 'mark' && !this.paHyllan(l) && !this.klar()) this.hakad = false;
    // Den som har ramlat ner får repet efter sig, så långt att den når det igen.
    const s_ = this.v.hundar[this.stor];
    if (!this.hakad) this.inne = Math.max(0, this.inne - 9 * DT);
    else if (this.lage === 'mark' && !this.klar()) this.inne = Math.max(Math.min(this.inne, Math.max(0, s_.y - (s_.x < this.d.kant[0] ? this.d.kant[1] : 0))), this.inne - 5 * DT);
  }

  /** Kommer den som hänger runt spetsen om veven går från och med nu? Räknar framåt med samma pendel. */
  fritt(marginal = 0.08, sekunder = 0.42) {
    const q = this.nasta();
    if (!q || q.vid || this.lage !== 'hanger') return true;
    const p = { langd: this.langd, vinkel: this.vinkel, vfart: this.vfart }, spets = this.spets(q), spak = this.spak[this.stor].x;
    let fart = this.fart;
    for (let t = 0; t < sekunder; t += DT) {
      fart = Math.min(V.fart, fart + 4.5 * DT);
      p.langd -= fart * DT;
      const [x, y] = this.svang(p, fart, spak);
      if (y + V.kropp >= q.t.under) return (x - spets) * q.t.at >= V.halv + marginal;
    }
    return true;
  }
  /** Är det dags att veva förbi en tunga just nu? Då lyser knappen vid veven. */
  dags() {
    const q = this.nasta(), h = this.v.hundar[this.stor];
    return !!q && this.lage === 'hanger' && !this.slar && (q.vid || (q.t.under - h.y - V.kropp < 0.55 && this.fritt()));
  }

  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    const h = this.v.hundar[i];
    if (i === this.liten) return h.ombord === 'vinschen' ? { ...s, hallerFormaga: this.haller() && !this.slar && this.fritt(this.vantat > V.talamod ? 0.02 : 0.12) } : null;
    if (this.lage === 'mark' || h.ombord !== 'repet') return null;
    // Har vännen gått från veven glider den ner och börjar om.
    if (this.borta()) return { ...s, hallerFormaga: false };
    const q = this.nasta(), W = Math.sqrt(G / this.langd), utslag = Math.hypot(h.x - this.krok[0], (this.vfart * this.langd) / W);
    const behov = q ? Math.abs(this.spets(q) + q.t.at * V.halv - this.krok[0]) + 0.75 : 0;
    const x = utslag > behov ? 0 : Math.abs(this.vfart * this.langd) > 0.3 ? Math.sign(this.vfart) : (q?.t.at ?? 0);
    return { ...s, x, z: q ? 0 : -1, hallerFormaga: true };
  }
  runt(): [number, number, number][] {
    const { trumma: [x, , z], vev: [vx, , vz] } = this.d;
    return [[x - 0.55, z - 0.3, 0.55], [x + 0.55, z - 0.3, 0.55], [vx + this.at * 0.56, vz - 0.2, 0.25]];
  }
}
