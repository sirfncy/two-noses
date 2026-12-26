import { INST } from '../installningar';
import type { Mal } from './bana';
import type { Rymd } from './rymd';
import { klam, mjuk, skutt, vrid, type H, type P2, type P3 } from './rymdtal';
import { STILLA, type Styrning } from './styrning';
import type { Kroppen } from './tillagg';
import type { HundLage } from './varld';

/**
 * Den gamla månlandaren. Echo är liten nog att krypa in genom luckan och står vid det runda fönstret, där lamporna sitter.
 * Kåda tar repet i den tunga armen i munnen och går runt masten, så att parabolen vrider sig. Ju rättare den pekar, desto fler lampor lyser.
 * Lyser alla biter Echo i snöret som hänger vid fönstret och drar till. Efter tre sökningar vaknar landaren, fäller ner rampen och släpper ut månbilen.
 */
const { rymd: { landare: I }, steg: DT } = INST;
export interface Landardata {
  id: string;
  x: number;
  z: number;
  r: number;
  /** Där Echo tar sats, stegens nederkant och överkant, och sedan verandan, luckan och platsen vid fönstret, räknat från landarens mitt. Sist där han landar när han hoppar ut. */
  stege: P3;
  pinnar: [P3, P3];
  upp: P3[];
  ut: P2;
  /** Knoppen på snöret som Echo biter i, vid fönstret. */
  snore: P3;
  /** Masten med parabolen, och hur långt armen räcker. */
  mast: P2;
  arm: number;
  /** Åt vilket håll den pekar från början. 0 är rakt in i bilden, och åt höger är plus. */
  fran: number;
  /** De tre sökningarna: mitten, hur långt målet far åt sidorna och hur fort. */
  sok: [mitt: number, ut: number, fart: number][];
}
export type Landarlage = 'sover' | 'soker' | 'vaknar' | 'klar';
/** Så många lampor sitter det runt fönstret. */
export const LAMPOR = 5;

export class Landaren {
  lage: Landarlage = 'sover';
  /** Sekunder i läget. */
  t = 0;
  /** Så många gånger de har fått kontakt. */
  hittat = 0;
  /** Åt vilket håll parabolen pekar, och hur fort den vrids. */
  a: number;
  va = 0;
  /** Tills Echo kan bita igen. */
  private vila = 0;
  /** Så många lampor lyser, och hur länge alla har gjort det. */
  lampor = 0;
  tand = 0;
  /** Sekunder sedan ett tryck som blev rätt, och sedan ett som kom för tidigt. */
  ping = 9;
  blip = 9;
  /** Misstag i rad. Efter två lyser alla lamporna lite tidigare. */
  missar = 0;
  /** Echo på väg in eller ut: sekunder, och var han började. */
  kliver: { t: number; fran: P3; ut: boolean } | null = null;
  /** Sekunder i den här sökningen. Drar det ut på tiden far satelliten lugnare. */
  private sokt = 0;
  private fas = 0;
  private armen: Kroppen[];
  constructor(private r: Rymd, readonly d: Landardata) {
    this.a = d.fran;
    if (r.bygg.lost(d.id)) (this.lage = 'klar'), (this.hittat = d.sok.length), (this.t = 99), (this.a = this.mal);
    this.armen = [1, 0.7, 0.42].map((f) => { const [x, z] = this.pa(d.arm * f); return r.bygg.rund(x, 1.5, z, 0.16, 1.5, true); });
  }
  /** En plats på armen, så långt från masten. */
  pa(ut: number, a = this.a): P2 {
    return [this.d.mast[0] - Math.sin(a) * ut, this.d.mast[1] + Math.cos(a) * ut];
  }
  /** Dit den ska peka just nu. */
  get mal() {
    const [mitt, ut] = this.d.sok[Math.min(this.hittat, this.d.sok.length - 1)];
    return mitt + ut * Math.sin(this.fas);
  }
  /** Hur snäll sökningen har blivit, från 0 till 1: efter två misstag i rad eller när det har tagit lång tid. */
  private get snall() {
    return Math.min(1, Math.max(0, this.missar - 1) * 0.4 + Math.max(0, this.sokt - 11) * 0.09);
  }
  /** Går det ändå inte får den peka mer och mer fel. */
  private get mer() {
    return Math.max(0, this.missar - 4) * 0.5 + Math.max(0, this.sokt - 24) * 0.08;
  }
  get halls() {
    return this.r.v.hundar[this.r.kada].fast === 'parabolen';
  }
  /** Står Echo vid fönstret? */
  get inne() {
    return this.r.v.hundar[this.r.echo].ombord === this.d.id && !this.kliver;
  }
  /** Är det dags att trycka? */
  get redo() {
    return this.lage === 'soker' && this.inne && this.tand > I.fonster && this.ping > I.paus;
  }
  private steget(n: number): P3 {
    const [x, y, z] = this.d.upp[n];
    return [this.d.x + x, y, this.d.z + z];
  }
  handling(h: HundLage, i: H) {
    const [x, , z] = this.d.stege;
    return i === this.r.echo && (this.lage === 'sover' || this.lage === 'soker') && Math.hypot(h.x - this.d.x - x, h.z - this.d.z - z) < 1.6 ? this.d.id : null;
  }
  gor(h: HundLage, i: H, id: string) {
    if (id !== this.d.id) return false;
    this.kliver = { t: 0, fran: [h.x, h.y, h.z], ut: false };
    Object.assign(h, { ombord: id, vx: 0, vy: 0, vz: 0, fast: '', knuffar: false });
    this.r.bygg.hand('rymd:kliver', h.x, h.y + 0.5, h.z, i);
    return true;
  }
  grepp() {
    const [x, z] = this.pa(this.d.arm + I.rep[0]);
    return this.lage === 'sover' || this.lage === 'soker' ? [{ id: 'parabolen', x, z, r: -4.2, mun: this.pa(this.d.arm) }] : [];
  }
  /** Echo drog i snöret vid fönstret. */
  tryck() {
    if (!this.inne || this.lage !== 'soker' || this.ping < I.paus) return;
    const { bygg } = this.r, [x, y, z] = this.steget(this.d.upp.length - 1);
    if (!this.redo) return (this.blip = 0), this.missar++, bygg.hand('rymd:blip', x, y + 0.6, z);
    this.hittat++;
    (this.ping = this.missar = this.tand = this.sokt = this.fas = 0);
    bygg.framsteg();
    bygg.hand('rymd:kontakt', x, y + 0.8, z, undefined, this.hittat);
    if (this.hittat < this.d.sok.length) return;
    (this.lage = 'vaknar'), (this.t = 0);
    this.r.v.hundar[this.r.kada].fast = '';
  }
  styr(h: HundLage, i: H, s: Styrning) {
    if (h.ombord === this.d.id) return this.echo(h, i, s), true;
    if (h.fast !== 'parabolen') return false;
    this.r.bygg.knapp(i, s);
    if (!h.hallerFormaga || !this.grepp().length) return void (h.fast = ''), false;
    h.mun = true;
    // Han går runt masten med repet i munnen. Den är tung, så den kommer igång och stannar långsamt.
    const l = Math.max(1, Math.hypot(s.x, s.z)), vill = (-(s.x * Math.cos(this.a) + s.z * Math.sin(this.a)) / l) * I.vrid;
    this.va += (vill - this.va) * Math.min(1, DT * I.trog);
    this.a = klam(this.a + this.va * DT, -I.langst, I.langst);
    if (Math.abs(this.a) >= I.langst) this.va = 0;
    const [x, z] = this.vidArmen(), dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz), f = d > 5 * DT ? (5 * DT) / d : 1, forr = [h.x, h.z];
    Object.assign(h, { x: h.x + dx * f, z: h.z + dz * f, y: 0, vy: 0, paMarken: true, knuffar: false });
    (h.vx = (h.x - forr[0]) / DT), (h.vz = (h.z - forr[1]) / DT);
    // Nosen mot armen, och rumpan åt det håll han drar.
    const inat = Math.atan2(Math.sin(this.a), -Math.cos(this.a)), at = Math.hypot(s.x, s.z) > 0.2 ? klam(vrid(inat, Math.atan2(-h.vx, -h.vz)), -0.6, 0.6) : 0;
    h.vinkel += vrid(h.vinkel, inat + at) * Math.min(1, DT * 7);
    return true;
  }
  /** Upp för stegen, in genom luckan och fram till fönstret, eller samma väg ut igen. */
  private echo(h: HundLage, i: H, s: Styrning) {
    const q = this.kliver, { bygg } = this.r, sist = this.d.upp.length - 1;
    if (!q) {
      const [x, y, z] = this.steget(sist), [dx, dy, dz] = this.d.snore;
      this.vila -= DT;
      // Medan de söker biter han i snöret i stället för att skälla.
      if (this.lage !== 'soker') bygg.knapp(i, s);
      else if (s.formaga > 0 && this.vila <= 0) (this.vila = INST.skallPaus), this.r.hugg(h, i, [this.d.x + dx, dy, this.d.z + dz]), this.tryck();
      Object.assign(h, { x, y, z, vx: 0, vz: 0, vy: 0, paMarken: true, knuffar: false });
      h.vinkel += vrid(h.vinkel, 0) * Math.min(1, DT * 9);
      if ((s.hopp > 0 && this.lage !== 'vaknar') || (this.lage === 'vaknar' && this.t > I.ut)) this.kliver = { t: 0, fran: [x, y, z], ut: true };
      return;
    }
    const forr: P3 = [h.x, h.y, h.z], [dx, dz] = this.d.ut;
    q.t += DT;
    // Innanför luckan går han på golvet. Ut hoppar han direkt från verandan.
    let n = 0, t = q.t;
    if (!q.ut) {
      t -= this.klattra(h, i, q.fran, t);
      if (t < 0) return;
    }
    const vag: P3[] = q.ut ? [q.fran, this.steget(sist - 1), this.steget(sist - 2), [this.d.x + dx, 0, this.d.z + dz]] : this.d.upp.map((_, k) => this.steget(k));
    const ben = vag.length - 1, inne = (k: number) => !q.ut || k < 2, tid = (k: number) => (q.ut && k === ben - 1 ? I.hoppUt : I.steg);
    while (n < ben && t >= tid(n)) (t -= tid(n)), n++;
    if (n >= ben) {
      this.kliver = null;
      const [x, y, z] = vag[ben];
      Object.assign(h, { x, y, z, vx: 0, vy: 0, vz: 0, paMarken: true, ombord: q.ut ? '' : this.d.id });
      bygg.hand(q.ut ? 'rymd:landar' : 'rymd:inne', x, y, z, i);
      if (!q.ut && this.lage === 'sover') (this.lage = 'soker'), (this.t = 0), bygg.framsteg();
      return;
    }
    const f = t / tid(n), gar = inne(n), [x, y, z] = skutt(vag[n], vag[n + 1], gar ? f : mjuk(f) * 0.4 + f * 0.6, gar ? 0 : 1.7);
    Object.assign(h, { x, y, z, vx: (x - forr[0]) / DT, vz: (z - forr[2]) / DT, vy: gar ? 0 : (y - forr[1]) / DT, paMarken: gar, knuffar: false });
    h.vinkel += vrid(h.vinkel, Math.atan2(vag[n + 1][0] - vag[n][0], vag[n + 1][2] - vag[n][2])) * Math.min(1, DT * 12);
  }
  /** Uppför stegen med magen mot pinnarna, ett tag i taget, och över kanten till verandan. Svaret är hur länge det tar. */
  private klattra(h: HundLage, i: H, fran: P3, t: number) {
    const { v, bygg } = this.r, [a, b] = this.d.pinnar, halv = v.typer[i].kropp.hojd / 2, w = b.map((q, k) => q - a[k]) as P3, L = Math.hypot(...w), ut = Math.hypot(w[0], w[2]), brant = Math.asin(w[1] / L) / 1.5;
    // Pinnarna är en halv kroppshöjd framför magen. Stegen lutar lite, och det gör hunden också.
    const pa = (s: number): P3 => [this.d.x + a[0] + (w[0] * s) / L - (w[0] / ut) * (w[1] / L) * halv, a[1] + (w[1] * s) / L + (ut / L) * halv - halv, this.d.z + a[2] + (w[2] * s) / L - (w[2] / ut) * (w[1] / L) * halv];
    const s0 = I.stege.fran, s1 = L - I.stege.kvar, { hopp, fart, over } = I.stege, tar = (s1 - s0) / fart, allt = hopp + tar + over, f1 = t / hopp, f2 = (t - hopp) / tar, f3 = (t - hopp - tar) / over;
    if (t >= allt) return allt;
    const [x, y, z] = f1 < 1 ? skutt(fran, pa(s0), f1, 0.3) : f2 < 1 ? pa(s0 + (s1 - s0) * f2) : skutt(pa(s1), this.steget(0), mjuk(f3), 0.14);
    Object.assign(h, { x, y, z, vx: 0, vz: 0, vy: 0, paMarken: f1 >= 1, knuffar: false, klattrar: brant * (f1 < 1 ? mjuk((f1 - 0.3) / 0.7) : f2 < 1 ? 1 : 1 - mjuk(f3)) });
    h.vinkel += vrid(h.vinkel, Math.atan2(w[0], w[2])) * Math.min(1, DT * 14);
    [0, 0.33, 0.66, 1].forEach((q, n) => { if (f2 >= q && f2 - DT / tar < q) bygg.hand('rymd:trappa', x, y + 0.6, z, i, n + 1); });
    return allt;
  }
  steg() {
    const { v, bygg, echo } = this.r;
    this.t += DT;
    this.ping += DT;
    this.blip += DT;
    if (!this.halls && this.va) (this.va *= Math.exp(-DT * 3)), (this.a = klam(this.a + this.va * DT, -I.langst, I.langst));
    // Armen är i vägen när den står still. Rör den sig klämmer den aldrig någon.
    const fri = Math.abs(this.va) < 0.02 && !this.halls;
    this.armen.forEach((q, n) => {
      const [x, z] = this.pa(this.d.arm * [1, 0.7, 0.42][n]);
      q.form.setTranslation({ x, y: 0.75, z });
      q.form.setEnabled(fri && v.hundar.every((h, i) => Math.hypot(h.x - x, h.z - z) > v.typer[i].kropp.radie + 0.18));
    });
    if (this.halls) this.maka();
    if (this.lage === 'vaknar') {
      const fore = this.t - DT, nyss = (q: number) => fore < q && this.t >= q;
      if (nyss(I.vaken)) bygg.hand('rymd:landarvaken', this.d.x, 3, this.d.z);
      if (nyss(I.ramp)) bygg.hand('rymd:ramp', this.d.x - 2, 2, this.d.z);
      if (nyss(I.ramp + I.fall)) bygg.hand('rymd:rampduns', this.d.x - 4, 0, this.d.z);
      if (this.t > I.klar && v.hundar[echo].ombord !== this.d.id) (this.lage = 'klar'), bygg.framsteg();
      return;
    }
    if (this.lage !== 'soker') return void (this.lampor = 0);
    const { snall } = this;
    if (this.ping > I.paus && this.inne) (this.sokt += DT), (this.fas += DT * this.d.sok[this.hittat][2] * (1 - 0.45 * snall));
    const fel = Math.abs(this.a - this.mal), tal = I.tal * (1 + 0.7 * snall + this.mer), forr = this.lampor;
    this.lampor = !this.inne || this.ping < I.paus || this.blip < I.vila * (1 - 0.7 * snall) ? 0 : fel < tal ? LAMPOR : Math.max(0, LAMPOR - 1 - Math.floor((fel - tal) / I.lampa));
    if (this.lampor > forr) bygg.hand('rymd:lampa', this.d.x + 0.7, 2.8, this.d.z + 1.5, undefined, this.lampor);
    this.tand = this.lampor === LAMPOR ? this.tand + DT : 0;
  }
  /** Den som står i vägen för armen när den svänger får flytta på sig. */
  private maka() {
    const { v, bygg, kada } = this.r, ut: P2 = [-Math.sin(this.a), Math.cos(this.a)];
    v.hundar.forEach((h, i) => {
      if (i === kada || h.ombord || !h.paMarken) return;
      const dx = h.x - this.d.mast[0], dz = h.z - this.d.mast[1], langs = dx * ut[0] + dz * ut[1], tvars = dx * ut[1] - dz * ut[0], bred = v.typer[i].kropp.radie + (langs > this.d.arm ? 0.5 : 0.2);
      if (langs < 0.3 || langs > this.d.arm + I.rep[1] + 0.7 || Math.abs(tvars) > bred) return;
      const sida = tvars < 0 ? -1 : 1, fart = 2.4 + Math.abs(this.va) * langs;
      bygg.skjuts(i as H, ut[1] * sida * fart, -ut[0] * sida * fart);
    });
  }
  losta() {
    return this.lage === 'klar' ? [this.d.id] : [];
  }
  runt(): [number, number, number][] {
    return [[this.d.x, this.d.z, this.d.r], [...this.d.mast, 0.6], ...(this.halls ? [] : [1, 0.6].map((f): [number, number, number] => [...this.pa(this.d.arm * f), 0.2]))];
  }

  // ---------- Datorns hund ----------
  /** Den som står inne bland benen går rakt ut mellan två av dem först. Kortaste vägen går ofta rakt in i ett ben. */
  utUr({ x, y, z }: HundLage, mal: { x: number; z: number }): Mal | null {
    const { d } = this, dx = x - d.x, dz = z - d.z, ute = d.r + 0.6, kvart = Math.PI / 2;
    if (y > 0.5 || Math.hypot(dx, dz) > d.r || Math.hypot(mal.x - d.x, mal.z - d.z) < d.r) return null;
    const ben = Math.atan2(d.stege[0], d.stege[2]), lucka = ben + (Math.floor((Math.atan2(dx, dz) - ben) / kvart) + 0.5) * kvart;
    return { x: d.x + Math.sin(lucka) * ute, z: d.z + Math.cos(lucka) * ute, nara: 0.3 };
  }
  /** Dit Kåda ska för att ta tag i repet. */
  vidArmen(a = this.a): P2 {
    return this.pa(this.d.arm + I.rep[1], a);
  }
  echosMal(v: H): Mal | null {
    const h = this.r.v.hundar[this.r.echo], k = this.r.v.hundar[this.r.kada], [x, , z] = this.d.stege;
    if (h.ombord || v !== this.r.echo) return null;
    if (this.lage === 'vaknar') return { x: this.d.x + this.d.ut[0], z: this.d.z + this.d.ut[1] };
    // Han går in först när vännen också är på väg hit, för den kanske har hittat något annat.
    return { x: this.d.x + x, z: this.d.z + z, nara: 0.5, gor: k.z < this.d.z + 13 ? 'skall' : undefined };
  }
  kompis(i: H, s: Styrning): Styrning | null {
    const h = this.r.v.hundar[i];
    if (i === this.r.echo && h.ombord === this.d.id) return this.kliver ? s : { ...s, formaga: this.redo && this.tand > I.dator ? 1 : 0 };
    if (h.fast !== 'parabolen') return null;
    // Gick vännen någon annanstans släpper han och följer med.
    const van = this.r.v.hundar[this.r.echo];
    if (!van.ombord && Math.hypot(van.x - this.d.x, van.z - this.d.z) > 17) return { ...STILLA };
    // Han följer målet, men lite ojämnt, så att den som trycker får passa på.
    const darr = [0, 0.16, 0.2][Math.min(2, this.hittat)], fel = this.mal + darr * Math.sin(this.sokt * 2.1 + 1) - this.a, v = klam(fel * 3.2, -1, 1);
    return { ...s, hallerFormaga: true, x: -v * Math.cos(this.a), z: -v * Math.sin(this.a) };
  }
}
