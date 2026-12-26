import { INST } from '../../installningar';
import { klam, mjuk, type Skuttare } from '../fjallvagar';
import { Lugnet } from '../samspel';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';
import { HALL, kopplat, losning, rulla, samma, sving, type Drag, type Lage, type Ruta, type Sparrum } from './stenspar';

const DT = INST.steg, N = INST.dino.sten;

export interface Stenrum extends Sparrum {
  /** Kanten mot vattnet, och mitten på kolumn 0. */
  kant: number;
  x0: number;
  /** Kolumnen där stenarna rullar ut. */
  ut: number;
  /** Plattan till varje pelare, veven till skivan och snöret som rullar hem stenarna. Bara den lilla når dem. */
  plattor: readonly (readonly [x: number, z: number])[];
  vev?: readonly [x: number, z: number];
  snore: readonly [x: number, z: number];
}
export interface Stenplan { rum: readonly Stenrum[] }
/** Mitten på en ruta. */
export const rutan = (r: Stenrum, [kol, rad]: Ruta): [number, number] => [r.x0 + kol * N.ruta, r.kant + N.fram + rad * N.ruta];
/** Skålen i vattnet där sten nummer k lägger sig, och stranden på andra sidan. */
export const skalen = (r: Stenrum, k: number): [number, number] => [r.x0 + r.ut * N.ruta, r.kant - N.kast - k * N.mellan];
export const bortom = (r: Stenrum) => r.kant - 2 * N.kast - (r.stenar.length - 1) * N.mellan;

export interface Sten {
  x: number;
  y: number;
  z: number;
  /** Rutan den ligger i, eller null på väg ut och i vattnet. */
  ruta: Ruta | null;
  till: Ruta | null;
  f: number;
  hall: number;
  fart: number;
  /** Sekunder i luften på väg ut i vattnet, och vilken skål den ska till. */
  flyger: number;
  skal: number;
  /** På väg hem när någon har dragit i snöret: varifrån, och sekunder (minus: väntar på sin tur). */
  hem: { x: number; y: number; z: number; t: number } | null;
}
/** Ett rum: stenarna, pelarna och skivan. */
export class Stenrummet {
  readonly stenar: Sten[];
  readonly pelare: { uppe: number; kvar: number; forbi: number; stod: number }[];
  vand: 0 | 1;
  klar = false;
  readonly kroppar: Kroppen[];
  readonly stenbro: Kroppen[][];
  readonly stolpar: Kroppen[];
  /** Vägen till lösningen från det här läget, och nyckeln den räknades ut för. */
  plan: Drag[] | null = null;
  nyckel = '';
  /** Sekunder sedan något hände i rummet, och sedan de kom närmare än någonsin. */
  lugn = 0;
  still = 0;
  bast = 99;
  /** Den lilla hade ett finger med i det senaste som hände. Då är det den storas tur. */
  lillas = false;
  readonly lugnet = new Lugnet();

  constructor(readonly r: Stenrum, readonly nr: number, bygg: Byggare, klar: boolean) {
    this.vand = r.skiva?.vand ?? 0;
    this.stenar = r.stenar.map((ruta, n) => { const [x, z] = klar ? skalen(r, n) : rutan(r, ruta); return { x, y: klar ? N.nere : N.r, z, ruta: klar ? null : ruta, till: null, f: 0, hall: 0, fart: 0, flyger: 0, skal: klar ? n : -1, hem: null }; });
    this.pelare = r.pelare.map(() => ({ uppe: 0, kvar: 0, forbi: 0, stod: 9 }));
    this.kroppar = this.stenar.map((s) => bygg.rund(s.x, 2 * N.r, s.z, N.r * 0.94, 2 * N.r, !klar));
    // Stenen i vattnet är tre låga trappsteg, så att det går att springa upp på den.
    this.stenbro = this.stenar.map((_, k) => ([[0.55, 0.12], [0.86, -0.1], [1, -0.36]] as const).map(([q, y]) => bygg.rund(...((p) => [p[0], y, p[1]] as const)(skalen(r, k)), N.r * q, 1.2, klar)));
    this.stolpar = r.pelare.map((p) => { const [x, z] = rutan(r, p); return bygg.rund(x, N.stolpe, z, 0.62, N.stolpe, false); });
    this.klar = klar;
  }
  get rullar() {
    return this.stenar.some((s) => s.till || s.flyger > 0 || s.hem);
  }
  get lage(): Lage {
    return { stenar: this.stenar.map((s) => s.ruta), vand: this.vand };
  }
  /** Ligger alla stenar och skivan som från början? */
  get orord() {
    return this.vand === (this.r.skiva?.vand ?? 0) && this.stenar.every((s, n) => samma(s.ruta, this.r.stenar[n]));
  }
  /** Står det något i rutan som stenen n inte kommer förbi? */
  upptagen(p: Ruta, n: number) {
    return this.stenar.some((s, k) => k !== n && (samma(s.ruta, p) || samma(s.till, p))) || this.pelare.some((q, k) => q.uppe > 0.35 && samma(this.r.pelare[k], p));
  }
}

/**
 * Ruinen med de runda stenarna i spår. Den stora puttar, och stenen rullar tills något tar emot: spårets slut, en annan sten eller pelaren som den lilla håller uppe.
 * Rätt lagda blir de en bro. Snöret rullar hem dem igen, så att ingen kan låsa sig.
 */
export class Stenarna extends Del {
  readonly rum: Stenrummet[];
  private tryck: { rum: Stenrummet; n: number; hall: number; tid: number } | null = null;
  /** Den lilla har skällt på en sten: putta den ditåt. */
  private pekat: { rum: Stenrummet; n: number; hall: number; tid: number } | null = null;
  private ledare: [boolean, boolean] = [true, true];
  private pa = -1;
  /** Sekunder sedan den lilla skällde vid stenarna, och varifrån. Skäller den strax innan den stora lutar sig mot stenen räknas det också. */
  private skallde = { x: 0, z: 0, sedan: 9 };

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Stenplan) {
    super(v, bygg, skutt);
    this.rum = d.rum.map((r, n) => new Stenrummet(r, n, bygg, bygg.lost(`sten${n}`)));
  }
  /** Rummet de är i just nu. */
  get nu(): Stenrummet | null {
    const q = this.rum.find((r) => !r.klar);
    return q && this.v.hundar.some((h) => h.z < q.r.kant + 14 && h.z > bortom(q.r)) ? q : null;
  }
  /** Det de behöver titta på när det har stått still länge: först vad, och sedan åt vilket håll. */
  get ledtrad(): { typ: 'sten'; n: number; hall: number } | { typ: 'skiva' | 'snore' | 'platta'; n: number } | null {
    const q = this.nu, [vad, hur] = N.ledtrad;
    if (!q || q.rullar || q.still < vad) return null;
    const d = q.plan?.[0];
    if (!q.plan) return { typ: 'snore', n: 0 };
    if (!d) return null;
    return d.typ === 'vrid' ? { typ: 'skiva', n: 0 } : { typ: 'sten', n: d.sten, hall: q.still > hur ? d.hall : -1 };
  }
  /** Plattan den lilla ska stå på när ledtråden också visar hur, eller -1. */
  get ledplatta() {
    const q = this.nu, d = q?.plan?.[0];
    return q && !q.rullar && q.still > N.ledtrad[1] && d?.typ === 'putta' ? d.pelare : -1;
  }
  /** Stenen som vaggar i sin grop medan den stora lutar sig mot den, och som väntar på ett skall. `tid` är hur länge den har vaggat. */
  get vaggar(): { n: number; hall: number; tid: number } | null {
    const q = this.nu, k = this.tryck;
    return q && k && !q.rullar && k.tid >= N.trycker && this.sitterFast(q, k.n, k.hall) && rulla(q.r, q.lage, k.n, k.hall).length ? { n: k.n, hall: k.hall, tid: k.tid - N.trycker } : null;
  }
  /** Stenen sitter fast i sin grop tills den lilla skäller loss den. Är det pelaren som ska ta emot den står den lilla redan på plattan, och då rullar den på en gång. */
  private sitterFast(q: Stenrummet, n: number, hall: number) {
    const fritt = rulla(q.r, q.lage, n, hall).length;
    return !q.pelare.some((p, k) => p.uppe > 0.35 && rulla(q.r, q.lage, n, hall, k).length < fritt);
  }
  override skall(h: HundLage, i: H) {
    const q = this.nu;
    if (!q || q.rullar) return;
    this.skallde = { x: h.x, z: h.z, sedan: 0 };
    // Vaggar en sten inom räckhåll är skallet till den, och då pekar det inte ut något nytt.
    const vagg = this.vaggar;
    if (vagg && this.nar(q.stenar[vagg.n])) return;
    const n = q.stenar.findIndex((s) => s.ruta && Math.hypot(s.x - h.x, s.z - h.z) < N.pekar);
    if (n < 0) return;
    const dx = q.stenar[n].x - h.x, dz = q.stenar[n].z - h.z, hall = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 0 : 1) : dz > 0 ? 2 : 3;
    if (rulla(q.r, q.lage, n, hall).length) (this.pekat = { rum: q, n, hall, tid: 6 }), this.bygg.hand('dino:stenpek', q.stenar[n].x, 1, q.stenar[n].z, i);
  }
  /** Hördes det senaste skallet ända till stenen? */
  private nar(s: Sten) {
    return Math.hypot(s.x - this.skallde.x, s.z - this.skallde.z) < INST.forma.radie;
  }
  private vid(h: HundLage, p: readonly [number, number] | undefined, r = N.nar) {
    return !!p && this.fri(h) && h.paMarken && Math.hypot(h.x - p[0], h.z - p[1]) < r;
  }
  override handling(h: HundLage, i: H): string | null {
    const q = this.nu;
    if (!q || !this.ar(i, 'liten') || q.rullar) return null;
    // Vaggar en sten inom räckhåll skäller den, även om den står vid veven eller snöret.
    const vagg = this.vaggar;
    if (vagg && Math.hypot(q.stenar[vagg.n].x - h.x, q.stenar[vagg.n].z - h.z) < INST.forma.radie) return null;
    return this.vid(h, q.r.vev) ? 'sten:vrid' : this.vid(h, q.r.snore) && !q.orord ? 'sten:snore' : null;
  }
  override bett(id: string): { x: number; z: number; y?: number } | null {
    const r = this.nu?.r;
    return id === 'sten:snore' && r ? { x: r.snore[0], z: r.snore[1] - 0.5 } : null;
  }
  override gor(_h: HundLage, i: H, id: string) {
    const q = this.nu;
    if (!q) return;
    q.lugn = 0;
    if (id === 'sten:vrid') {
      q.vand = q.vand ? 0 : 1;
      q.lillas = true;
      const [x, z] = rutan(q.r, q.r.skiva!.ruta);
      return this.bygg.hand('dino:skivan', x, 0.4, z, i, q.vand);
    }
    q.vand = q.r.skiva?.vand ?? 0;
    q.bast = 99;
    let om = 0;
    // De som redan ligger i vattnet får ligga kvar, om resten klarar sig utan dem.
    const kvar = !!losning(q.r, { stenar: q.stenar.map((s, n) => (s.skal >= 0 ? null : q.r.stenar[n])), vand: q.vand });
    q.stenar.forEach((s, n) => {
      if (s.skal >= 0 ? kvar : samma(s.ruta, q.r.stenar[n])) return;
      if (s.skal >= 0) q.stenbro[s.skal].forEach((b) => b.form.setEnabled(false)), q.kroppar[n].form.setEnabled(true);
      Object.assign(s, { hem: { x: s.x, y: s.y, z: s.z, t: -0.12 * om++ }, ruta: null, skal: -1 });
    });
    this.bygg.hand('dino:snoret', q.r.snore[0], 1, q.r.snore[1], i);
  }
  /** Den som lutar sig mot stenen hålls mitt bakom den, annars glider den av den runda formen medan den väntar på skallet. */
  override spaken(h: HundLage, i: H, s: Styrning): Styrning | null {
    const k = this.tryck;
    if (!k || k.rum !== this.nu || !this.ar(i, 'stor')) return null;
    const st = k.rum.stenar[k.n], [dx, dz] = HALL[k.hall], kraft = s.x * dx + s.z * dz, tvars = klam(((st.x - h.x) * dz - (st.z - h.z) * dx) * 2, -0.6, 0.6);
    return kraft > 0.55 && kraft > Math.abs(s.x * dz - s.z * dx) ? { ...s, x: dx * kraft + dz * tvars, z: dz * kraft - dx * tvars } : null;
  }
  steg(styr: readonly [Styrning, Styrning]) {
    const q = this.nu;
    if (this.pekat && (this.pekat.tid -= DT) <= 0) this.pekat = null;
    this.skallde.sedan += DT;
    if (!q) return void (this.tryck = null);
    q.lugn += DT;
    this.pelarna(q);
    q.stenar.forEach((s, n) => this.rullaSten(q, s, n));
    this.putta(q, styr[this.stor]);
    this.planera(q);
    if (q.stenar.every((s) => s.skal >= 0 && !s.flyger)) {
      q.klar = true;
      this.bygg.framsteg();
      this.bygg.hand('dino:stenbro', skalen(q.r, 0)[0], 0.5, q.r.kant - 2, undefined, q.nr);
    }
  }
  private pelarna(q: Stenrummet) {
    const h = this.v.hundar[this.liten];
    q.pelare.forEach((p, k) => {
      const star = this.vid(h, q.r.plattor[k], N.platta), [x, z] = rutan(q.r, q.r.pelare[k]);
      if (star && p.kvar <= 0) (q.lugn = 0), this.bygg.hand('dino:stenplatta', q.r.plattor[k][0], 0.1, q.r.plattor[k][1], this.liten);
      // Den som kommer strax efter att stenen har rullat förbi var för sen, och den som gick strax innan för tidig.
      if (star && p.forbi > 0) (p.forbi = 0), q.lugnet.miss();
      p.forbi -= DT;
      p.stod = star ? 0 : p.stod + DT;
      p.kvar = star ? N.kvar * (1 + 3 * (q.lugnet.marginal - 1)) : p.kvar - DT;
      const iVagen = q.stenar.some((s) => Math.hypot(s.x - x, s.z - z) < N.r + 0.7);
      const upp = p.kvar > 0 && (p.uppe > 0 || !iVagen), fore = p.uppe;
      p.uppe = klam(p.uppe + (upp ? DT / 0.22 : -DT / 0.3), 0, 1);
      if (fore < 0.4 && p.uppe >= 0.4) this.undan(x, z, 0.62), this.bygg.hand('dino:pelaren', x, 0.6, z);
      q.stolpar[k].form.setEnabled(p.uppe > 0.4);
    });
    this.pa = q.pelare.findIndex((p) => p.kvar > 0);
  }
  /** Den som står där något reser sig eller landar skuttar åt sidan. */
  private undan(x: number, z: number, r: number) {
    this.v.hundar.forEach((h, i) => { if (Math.hypot(h.x - x, h.z - z) < r + 0.4 && h.y < 1.6 && !this.skutt.nu[i as H] && this.fri(h)) this.sida(h, i as H, x, z, h.x >= x ? 1 : -1, 0); });
  }
  private sida(h: HundLage, i: H, x: number, z: number, dx: number, dz: number) {
    const q = this.nu!, ledig = (k: number) => { const px = x + dx * k * 2.1, pz = z + dz * k * 2.1; return Math.abs(px) < 12.4 && pz > q.r.kant + 0.7 && !q.stenar.some((s) => Math.hypot(s.x - px, s.z - pz) < N.r + 0.5 && Math.hypot(s.x - x, s.z - z) > 0.3); }, k = ledig(1) || !ledig(-1) ? 1 : -1;
    this.bygg.hand('dino:stenknuff', h.x, 0.5, h.z, i);
    this.skutt.ivag(h, i, [klam(x + dx * k * 2.1, -12.4, 12.4), 0, Math.max(q.r.kant + 0.8, z + dz * k * 2.1)], 0.42, 1);
  }
  private rullaSten(q: Stenrummet, s: Sten, n: number) {
    const form = q.kroppar[n].form, { r } = q;
    if (s.hem) {
      s.hem.t += DT;
      const f = klam(s.hem.t / N.hem, 0, 1), [x, z] = rutan(r, r.stenar[n]), g = mjuk(f);
      s.x = s.hem.x + (x - s.hem.x) * g;
      s.z = s.hem.z + (z - s.hem.z) * g;
      s.y = s.hem.y + (N.r - s.hem.y) * g + Math.sin(f * Math.PI) * 1.5;
      form.setTranslation({ x: s.x, y: s.y, z: s.z });
      if (f >= 1) (s.hem = null), (s.ruta = r.stenar[n]), (s.y = N.r), this.undan(s.x, s.z, N.r), this.bygg.hand('dino:stenhem', s.x, 0.3, s.z, undefined, n);
      return;
    }
    if (s.flyger > 0) return this.flyger(q, s);
    if (!s.till) return;
    s.fart = Math.min(N.fart[1] / (q.lugnet.hjalper ? 1.4 : 1), s.fart + N.okar * DT);
    s.f += (s.fart * DT) / N.ruta;
    if (s.till[1] < 0 && s.f > 0.92) {
      // Över kanten: den skuttar som en platt sten över vattnet till nästa tomma skål.
      s.skal = q.stenar.filter((o) => o.skal >= 0).length;
      s.ruta = s.till = null;
      s.flyger = DT;
      form.setEnabled(false);
      return this.bygg.hand('dino:stenut', s.x, 1, s.z, undefined, s.skal);
    }
    while (s.till && s.f >= 1) {
      const har: Ruta = s.till;
      s.ruta = har;
      s.f -= 1;
      q.pelare.forEach((p, k) => { if (samma(r.pelare[k], har) && p.uppe < 0.35) p.stod < 1.2 ? q.lugnet.miss() : (p.forbi = 1.2); });
      if (r.skiva && samma(r.skiva.ruta, har)) (s.hall = sving(q.vand, s.hall)), this.bygg.hand('dino:stensvang', s.x, 0.4, s.z);
      const till: Ruta = [har[0] + HALL[s.hall][0], har[1] + HALL[s.hall][1]];
      if (kopplat(r, har, till) && !q.upptagen(till, n)) { s.till = till; continue; }
      const mot = q.pelare.findIndex((p, k) => p.uppe > 0.35 && samma(r.pelare[k], till));
      s.till = null;
      s.f = 0;
      q.lugn = 0;
      q.lillas = mot >= 0;
      if (mot >= 0) q.lugnet.traff();
      this.bygg.hand(mot >= 0 ? 'dino:stenratt' : 'dino:stenstopp', rutan(r, har)[0], 0.6, rutan(r, har)[1], undefined, n);
    }
    const [x0, z0] = rutan(r, s.ruta!), [dx, dz] = HALL[s.hall];
    s.x = x0 + (s.till ? dx * s.f * N.ruta : 0);
    s.z = z0 + (s.till ? dz * s.f * N.ruta : 0);
    form.setTranslation({ x: s.x, y: s.y, z: s.z });
    if (s.till) this.v.hundar.forEach((h, i) => {
      const fram = (h.x - s.x) * dx + (h.z - s.z) * dz, tvars = (h.x - s.x) * -dz + (h.z - s.z) * dx, R = N.r + this.v.typer[i].kropp.radie;
      if (fram > 0 && fram < R + 1.4 && Math.abs(tvars) < R - 0.1 && h.y < 1.5 && !this.skutt.nu[i as H] && this.fri(h)) { const k = tvars >= 0 ? 1 : -1; this.sida(h, i as H, s.x + dx * 0.6, s.z + dz * 0.6, -dz * k, dx * k); }
    });
  }
  /** Skutten över vattnet: från kanten, över stenarna som redan ligger där och ner i sin egen skål. */
  private flyger(q: Stenrummet, s: Sten) {
    const punkter = [q.r.kant + N.fram - N.ruta * 0.92, ...Array.from({ length: s.skal + 1 }, (_, k) => skalen(q.r, k)[1])], hopp = s.skal + 1, t = s.flyger / N.skutt, k = Math.min(hopp - 1, Math.floor(t)), f = Math.min(1, t - k), y0 = k ? 0.1 + N.r : N.r, y1 = k === hopp - 1 ? N.nere : 0.1 + N.r;
    const fore = Math.floor((s.flyger - DT) / N.skutt);
    if (k > fore && k > 0 && t < hopp) this.bygg.hand('dino:stenstuds', s.x, 0.4, punkter[k], undefined, k);
    s.flyger += DT;
    s.z = punkter[k] + (punkter[k + 1] - punkter[k]) * f;
    s.y = y0 + (y1 - y0) * f * f + 4 * 0.45 * f * (1 - f);
    if (t < hopp) return;
    s.flyger = 0;
    s.y = N.nere;
    s.z = punkter[hopp];
    q.lugn = 0;
    q.stenbro[s.skal].forEach((b) => b.form.setEnabled(true));
    this.bygg.framsteg();
    this.bygg.hand('dino:stenplask', s.x, 0, s.z, undefined, s.skal);
  }
  private putta(q: Stenrummet, s: Styrning) {
    const i = this.stor, h = this.v.hundar[i], R = N.r + this.v.typer[i].kropp.radie, tar = () => {
      if (!this.fri(h) || !h.paMarken || h.y > 0.7 || q.rullar) return null;
      for (const [n, st] of q.stenar.entries()) for (const [hall, [dx, dz]] of HALL.entries()) {
        const fram = (st.x - h.x) * dx + (st.z - h.z) * dz, tvars = Math.abs((st.x - h.x) * dz - (st.z - h.z) * dx);
        if (st.ruta && fram > 0 && Math.hypot(fram, tvars) < R + 0.16 && tvars < 0.72 && s.x * dx + s.z * dz > 0.55 && s.x * dx + s.z * dz > Math.abs(s.x * dz - s.z * dx)) return { n, hall };
      }
      return null;
    }, t = tar();
    if (!t) return void (this.tryck = null);
    h.knuffar = true;
    if (this.tryck?.n !== t.n || this.tryck.hall !== t.hall) this.tryck = { rum: q, ...t, tid: 0 };
    this.tryck.tid += DT;
    const st = q.stenar[t.n];
    if (this.tryck.tid < N.trycker) return;
    const [a, b] = st.ruta!, till: Ruta = [a + HALL[t.hall][0], b + HALL[t.hall][1]];
    if (!kopplat(q.r, st.ruta!, till) || q.upptagen(till, t.n)) {
      // Dit finns inget spår, eller så tar det emot.
      if (this.tryck.tid - DT < N.trycker) this.bygg.hand('dino:stenfast', st.x, 0.8, st.z, i);
      return;
    }
    if (this.sitterFast(q, t.n, t.hall)) {
      if (this.tryck.tid - DT < N.trycker) this.bygg.hand('dino:stenvagg', st.x, 0.5, st.z, i, t.n);
      if (this.skallde.sedan > N.minns || !this.nar(st)) return;
      this.skallde.sedan = 9;
      this.bygg.hand('dino:stenloss', st.x, 0.8, st.z, this.liten, t.n);
    }
    Object.assign(st, { till, f: 0, hall: t.hall, fart: N.fart[0] });
    this.tryck = this.pekat = null;
    q.lugn = 0;
    this.bygg.hand('dino:stenrull', st.x, 0.5, st.z, i, t.n);
  }
  /** Räknar ut vägen till lösningen när något har flyttats. Den styr ledtråden och datorns hund. */
  private planera(q: Stenrummet) {
    if (!q.rullar) {
      const nyckel = q.stenar.map((s) => s.ruta?.join() ?? '-').join(' ') + q.vand;
      if (nyckel !== q.nyckel) (q.nyckel = nyckel), (q.plan = losning(q.r, q.lage));
      const kvar = q.plan?.length ?? 99;
      if (kvar < q.bast) (q.bast = kvar), (q.still = 0), this.bygg.framsteg();
    }
    q.still += DT;
  }
  override losta() {
    return this.rum.filter((q) => q.klar).map((q) => `sten${q.nr}`);
  }
  override runt(): [number, number, number][] {
    const q = this.nu;
    return q ? [...q.stenar.filter((s) => s.ruta).map((s): [number, number, number] => [s.x, s.z, N.r]), ...q.pelare.flatMap((p, k) => (p.uppe > 0.3 ? [[...rutan(q.r, q.r.pelare[k]), 0.62] as [number, number, number]] : []))] : [];
  }
  /** Har en hund kommit över innan bron är klar? */
  fel(nr: number, i: H) {
    const q = this.rum[nr], h = this.v.hundar[i];
    return !q.klar && h.paMarken && h.z < bortom(q.r) + 0.3;
  }
  over(nr: number) {
    const q = this.rum[nr];
    return q.klar && this.v.hundar.every((h) => h.z < bortom(q.r) + 0.2);
  }
  /** Det som den stora ska putta härnäst när datorn spelar den, eller null när det är någon annans tur. */
  private puttar(q: Stenrummet): { n: number; hall: number; redo: boolean } | null {
    const p = this.pekat, d = q.plan?.[0], leder = this.ledare[this.stor];
    if (!leder && p?.rum === q && q.stenar[p.n].ruta) return { ...p, redo: true };
    if (d?.typ !== 'putta') return null;
    const uppe = d.pelare < 0 || q.pelare[d.pelare].uppe > 0.9;
    // Den stora börjar när den lilla har gjort sin del. Annars väntar den en liten stund, så att spelaren hinner peka ut en sten själv, och lutar sig sedan mot den och väntar på skallet.
    return leder || (d.pelare < 0 ? q.lillas || q.lugn > N.lutar : this.pa === d.pelare) ? { n: d.sten, hall: d.hall, redo: uppe } : null;
  }
  /** Bakom stenen, åt det håll den ska. Står stenen emellan går vägen runt hörnet. */
  private bakom(q: Stenrummet, n: number, hall: number, i: H): Mal {
    const s = q.stenar[n], h = this.v.hundar[i], [dx, dz] = HALL[hall], R = N.r + this.v.typer[i].kropp.radie, x = s.x - dx * (R + 0.1), z = s.z - dz * (R + 0.1);
    const lx = x - h.x, lz = z - h.z, l2 = lx * lx + lz * lz || 1, t = klam(((s.x - h.x) * lx + (s.z - h.z) * lz) / l2, 0, 1);
    if (Math.hypot(h.x + lx * t - s.x, h.z + lz * t - s.z) > R + 0.04) return { x, z, nara: 0.08 };
    const sida = (h.x - s.x) * -dz + (h.z - s.z) * dx >= 0 ? 1 : -1, u = R * 0.98;
    return { x: s.x - dx * u - dz * sida * u, z: s.z - dz * u + dx * sida * u, nara: 0.15 };
  }
  dit(nr: number, i: H): Mal | null {
    const q = this.rum[nr], h = this.v.hundar[i], [ux] = skalen(q.r, 0);
    if (q.klar) return h.z > q.r.kant && Math.abs(h.x - ux) > 0.35 ? { x: ux, z: q.r.kant + 1.3, nara: 0.25 } : { x: ux, z: bortom(q.r) - 1.8, nara: 0.5 };
    if (h.z > q.r.kant + 13) return { x: ux + (this.ar(i, 'liten') ? -1 : 1), z: q.r.kant + 11.5 };
    if (this.nu !== q || q.rullar) return null;
    const d = q.plan?.[0], leder = this.ledare[i];
    if (this.ar(i, 'stor')) { const p = this.puttar(q); return p && this.bakom(q, p.n, p.hall, i); }
    const van = this.v.hundar[this.stor], nara = (n: number, r: number) => Math.hypot(q.stenar[n].x - van.x, q.stenar[n].z - van.z) < r;
    if (!d) return leder || q.lugn > N.vantar * 1.4 ? { x: q.r.snore[0], z: q.r.snore[1], nara: 0.4, gor: 'skall' } : null;
    if (d.typ === 'vrid') return leder || q.lugn > N.vantar ? { x: q.r.vev![0], z: q.r.vev![1], nara: 0.4, gor: 'skall' } : null;
    if (d.pelare < 0) return leder || nara(d.sten, 3.4) ? this.bredvid(q, d.sten, d.hall, h) : null;
    if (!(leder || nara(d.sten, this.pa === d.pelare ? 7 : 3.4))) return null;
    const [x, z] = q.r.plattor[d.pelare];
    return { x, z, nara: 0.25 };
  }
  /** Där skallet når stenen, vid sidan av vägen den ska rulla. Står den lilla redan bra står den kvar. */
  private bredvid(q: Stenrummet, n: number, hall: number, h: HundLage): Mal | null {
    const s = q.stenar[n], [dx, dz] = HALL[hall], fram = (h.x - s.x) * dx + (h.z - s.z) * dz, tvars = (h.z - s.z) * dx - (h.x - s.x) * dz, R = N.r + 0.7;
    if (Math.hypot(fram, tvars) < INST.forma.radie - 1.2 && (Math.abs(tvars) > R || fram < -2.6)) return null;
    const plats = (k: number): [number, number] => [s.x - dz * k * 2.7, s.z + dx * k * 2.7], sida = tvars >= 0 ? 1 : -1;
    const ledig = ([x, z]: [number, number]) => Math.abs(x) < 11.5 && z > q.r.kant + 0.9 && !q.stenar.some((o) => o.ruta && Math.hypot(o.x - x, o.z - z) < R);
    const p = [plats(sida), plats(-sida)].find(ledig);
    return p ? { x: p[0], z: p[1], nara: 0.5 } : null;
  }
  override kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    this.ledare[i] = ledare;
    const q = this.nu, h = this.v.hundar[i];
    if (!q || !this.fri(h) || h.z > q.r.kant + 13) return null;
    // Medan stenen rullar står de still. Den lilla håller kvar pelaren.
    if (q.rullar) return s;
    const vagg = this.vaggar;
    if (this.ar(i, 'liten')) return vagg && vagg.tid > 0.3 && Math.hypot(q.stenar[vagg.n].x - h.x, q.stenar[vagg.n].z - h.z) < INST.forma.radie - 0.5 ? { ...s, formaga: +(this.v.stegNr % 30 === 0) } : null;
    const p = this.ar(i, 'stor') && this.puttar(q);
    if (!p) return null;
    const st = q.stenar[p.n], [dx, dz] = HALL[p.hall], R = N.r + this.v.typer[i].kropp.radie, fram = (st.x - h.x) * dx + (st.z - h.z) * dz, tvars = (st.x - h.x) * dz - (st.z - h.z) * dx;
    return fram > 0 && fram < R + 0.32 && Math.abs(tvars) < 0.3 ? (p.redo ? { ...s, x: dx + dz * tvars, z: dz - dx * tvars } : s) : null;
  }
}
