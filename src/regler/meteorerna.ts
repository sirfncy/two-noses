import { INST } from '../installningar';
import type { Skallring, Rymd } from './rymd';
import { klam, latt, mjuk, runtom, skutt, vrid, type H, type P2, type P3 } from './rymdtal';
import type { Styrning } from './styrning';
import type { Kroppen } from './tillagg';
import type { HundLage } from './varld';

/**
 * Stenregnet till fots. Månbilens solcell blir ett tak: Kåda är stark och bär det över huvudet, och Echo springer under det.
 * Stenarna slår ner i takt. Mitt i slaget ska Kåda hålla emot, annars trycks han ner och får resa sig igen.
 * Mellan slagen springer Echo ut och hämtar tre rädda månungar som har gömt sig där taket inte kommer in, och de får åka på Kådas rygg.
 * Sist kommer en jättesten. Håller Kåda emot studsar den högt på fjädern, och då kan Echo skälla den rakt mot sprickan i berget. Tredje gången klyvs det.
 */
const { rymd: { regn: I }, rorelse: R, steg: DT } = INST;
export interface Ungdata {
  x: number;
  z: number;
  /** Så många tag behöver Echo för att få fram den. */
  tag: number;
  /** Så nära kan Kåda ställa sig med taket. */
  sta: P2;
  /** Hålet där den bor, på andra sidan berget. */
  hem: P2;
}
export interface Regndata {
  id: string;
  /** Där locket ligger från början, och där det hamnar när Kåda har skakat det av sig. */
  lock: P2;
  undan: P2;
  /** Fältet där stenarna faller, från den nära kanten till den bortre. */
  falt: [fram: number, bak: number];
  /** Vad som syns nerifrån bilen: så långt bort börjar det regna. */
  borjar: number;
  ungar: Ungdata[];
  /** De höga stenarna. Echo springer mellan dem, men taket är för brett. */
  hoga: [x: number, z: number, r: number, h: number][];
  /** Där jättestenen kommer ner, gång för gång. */
  slag: P2[];
  /** Berget tvärs över vägen: framsidan, baksidan, sprickan mitt i, hur högt upp stenen träffar och hur brett hålet blir åt varje håll. */
  berg: { fram: number; bak: number; x: number; y: number; topp: number; hal: number };
}
export type Regnlage = 'vantar' | 'lyfter' | 'bar' | 'final' | 'klyvs' | 'klar';
/** En sten på väg ner: var den slår i, hur stor den är och hur många sekunder som är kvar av dem den syns. Den på locket följer med Kåda. */
export interface Fallsten { nr: number; x: number; z: number; r: number; kvar: number; syns: number; mal: 'locket' | 'hund' | 'marken' }
export type Ungdel = 'gomd' | 'pa' | 'over' | 'ryggen' | 'flyr' | 'hem' | 'hemma';
/** En unge: vad den gör, hur länge, hur många tag Echo har tagit och varifrån den hoppade. */
export interface Unge { del: Ungdel; t: number; tag: number; fran: P3 }
export type Jattedel = 'faller' | 'upp' | 'hanger' | 'ner' | 'mot' | 'ater' | 'lagt' | 'in';
/** En hund som far iväg av en träff, landar på baken och sitter en stund. */
export interface Kast { t: number; vx: number; vz: number; satt: number }

/** Ett tal mellan 0 och 1 som alltid blir detsamma, så att samma tryck ger samma regn. */
const tal = (a: number, b: number) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };

export class Meteorerna {
  lage: Regnlage = 'vantar';
  /** Sekunder i läget. */
  t = 0;
  /** Där locket ligger så länge Kåda inte bär det. */
  lock: P2;
  /** Sekunder tills nästa slag, hela takten och vilket slag i ordningen det är. */
  readonly takt = { kvar: I.forst, hel: I.forst, nr: 0 };
  readonly stenar: Fallsten[] = [];
  /** Stenarna som just slog ner: var, hur stora, på vad och hur länge sedan. Bilden läser dem. */
  readonly slog: { nr: number; x: number; z: number; r: number; mal: Fallsten['mal']; sen: number }[] = [];
  /** Sekunder sedan locket träffades, om Kåda höll emot och om det var jättestenen. */
  readonly traff = { sen: 99, holl: true, stor: false };
  /** Sekunder kvar som Kåda är nedtryckt. */
  nere = 0;
  readonly ungar: Unge[];
  readonly kast: [Kast | null, Kast | null] = [null, null];
  /** Missar i rad. För varje går det lite långsammare, och när något lyckas är hälften kvar. */
  missar = 0;
  /** Jättestenen: vad den gör, hur länge, hela tiden för det och varifrån och vart. */
  jatte: { del: Jattedel; t: number; tid: number; fran: P3; till: P3 } | null = null;
  /** Så många gånger har den slagit i berget. */
  spricka = 0;
  /** Sekunder sedan den träffade berget. */
  krasch = 99;
  /** Slag i rad då taket har stått vid ungen utan att någon har grävt. Från det andra är varje slag en miss, för då hinner de inte. */
  private forgaves = 0;
  private stenNr = 0;
  private sagt = -1;
  private readonly mitten: Kroppen;
  private readonly liggande: Kroppen;
  constructor(private r: Rymd, readonly d: Regndata) {
    const b = d.berg, klar = r.bygg.lost(d.id);
    this.lock = klar ? d.undan : d.lock;
    this.ungar = d.ungar.map(() => ({ del: klar ? 'hemma' : 'gomd', t: 99, tag: 0, fran: [0, 0, 0] }));
    if (klar) (this.lage = 'klar'), (this.t = 99), (this.spricka = d.slag.length);
    // Berget är helt tills det klyvs. Sidorna är vanliga block i banan, och här är bara biten i mitten.
    this.mitten = r.bygg.block({ x: b.x, topp: b.topp, z: (b.fram + b.bak) / 2, b: b.hal * 2, h: b.topp + 1, d: b.fram - b.bak, typ: 'osynlig' });
    this.mitten.form.setEnabled(!klar);
    this.liggande = r.bygg.rund(this.lock[0], I.ligger[1], this.lock[1], I.ligger[0], I.ligger[1] + 0.2, true);
  }
  losta() {
    return this.lage === 'klar' ? [this.d.id] : [];
  }
  private get kada() {
    return this.r.v.hundar[this.r.kada];
  }
  private get echo() {
    return this.r.v.hundar[this.r.echo];
  }
  /** Är taket uppe och Kåda under det? */
  get uppe() {
    return this.lage === 'bar' || this.lage === 'final';
  }
  /** Håller han emot just nu? */
  get haller() {
    return this.uppe && this.nere <= 0 && this.kada.hallerFormaga;
  }
  /** Så många ungar är i säkerhet. */
  get raddade() {
    return this.ungar.filter((q) => q.del === 'over' || q.del === 'ryggen' || q.del === 'hem' || q.del === 'hemma').length;
  }
  /** Ungen som Echo har på ryggen, eller -1. */
  get bars() {
    return this.ungar.findIndex((q) => q.del === 'pa');
  }
  /** Så många tag behövs för den ungen. Har det gått snett två gånger räcker ett. */
  tagen(n: number) {
    return this.missar > 1 ? 1 : this.d.ungar[n].tag;
  }
  /** Står hunden under taket? */
  skyddad(h: HundLage) {
    return this.uppe && h.y < I.hojd && Math.hypot(h.x - this.kada.x, h.z - this.kada.z) < I.tak - 0.02;
  }
  /** Allt går långsammare och blir större för varje miss. */
  private get snall() {
    return 1 + (I.snall - 1) * latt(this.missar);
  }
  /** Vid den sjätte missen klarar vem som helst jättestenen: taket håller emot av sig självt, och skallet träffar rätt varifrån det än kommer. */
  private get hjalp() {
    return latt(this.missar) >= 1;
  }

  // ---------- Knappen ----------
  handling(h: HundLage, i: H) {
    if (i === this.r.kada) return this.lage === 'vantar' && h.y < 0.6 && Math.hypot(h.x - this.lock[0], h.z - this.lock[1]) < I.nar ? 'locket' : null;
    if (this.lage !== 'bar' || this.bars >= 0 || h.y > 1) return null;
    const n = this.d.ungar.findIndex((q, k) => this.ungar[k].del === 'gomd' && Math.hypot(h.x - q.x, h.z - q.z) < I.unge.nar);
    return n < 0 ? null : `unge${n}`;
  }
  gor(h: HundLage, i: H, id: string) {
    const { hand } = this.r.bygg;
    if (id === 'locket') {
      Object.assign(this, { lage: 'lyfter', t: 0 });
      this.liggande.form.setEnabled(false);
      Object.assign(h, { fast: 'locket', vx: 0, vz: 0, knuffar: false });
      hand('rymd:lyfterlock', this.lock[0], 0.6, this.lock[1], i);
      return true;
    }
    if (!id.startsWith('unge')) return false;
    const n = Number(id.slice(4)), q = this.ungar[n], { x, z } = this.d.ungar[n];
    if (q.t < I.unge.tag) return true;
    (q.t = 0), q.tag++, (this.forgaves = 0);
    h.antalGrav++;
    h.vinkel += vrid(h.vinkel, Math.atan2(x - h.x, z - h.z)) * 0.6;
    hand('rymd:gravfram', x, 0.4, z, i, q.tag);
    if (q.tag < this.tagen(n)) return true;
    Object.assign(q, { del: 'pa', t: 0, fran: [x, 0, z] });
    hand('rymd:unge', x, 0.8, z, i, n);
    return true;
  }

  // ---------- Hundarna ----------
  styr(h: HundLage, i: H, s: Styrning) {
    if (this.kast[i]) return this.far(h, i), true;
    if (i === this.r.echo) {
      this.studsaPa(h, i);
      // Han vänder sig mot jättestenen när han skäller på den.
      const p = this.r.ringar.some((q) => q.jakt && !q.slut) ? this.jattens() : null;
      if (p && Math.hypot(s.x, s.z) < 0.3) h.vinkel += vrid(h.vinkel, Math.atan2(p[0] - h.x, p[2] - h.z)) * Math.min(1, DT * 16);
      return false;
    }
    if (this.lage === 'lyfter') return this.lyfter(h), true;
    if (!this.uppe) return false;
    // Han bär taket med svansen runt fjädern. Håller han knappen inne står han stadigt och tar emot.
    h.hallerFormaga = s.hallerFormaga;
    h.fast = 'locket';
    const l = Math.hypot(s.x, s.z), still = this.nere > 0 || h.hallerFormaga, k = still ? 0 : I.fart / Math.max(1, l), e = this.echo;
    let mx = s.x * k, mz = s.z * k;
    const ax = h.x - e.x, az = h.z - e.z, isar = Math.hypot(ax, az), ut = (mx * ax + mz * az) / (isar || 1);
    if (isar > INST.isarMax && ut > 0) (mx -= (ax / isar) * ut), (mz -= (az / isar) * ut);
    // Med taket på ryggen går han aldrig så nära berget att jättestenen kan slå i det på vägen dit.
    if (h.z + mz * DT < this.d.berg.fram + I.tak + 2.5) mz = Math.max(0, mz);
    this.r.ga(h, i, mx, mz);
    for (const [x, z, r] of this.d.hoga) {
      const dx = h.x - x, dz = h.z - z, d = Math.hypot(dx, dz) || 1, trangt = r + I.tak + 0.06 - d;
      if (trangt <= 0) continue;
      const m = this.r.bygg.glid(i, (dx / d) * trangt, 0, (dz / d) * trangt);
      (h.x += m.x), (h.z += m.z);
      if (l > 0.3 && !still && this.sagt < 0) (this.sagt = 0.7), this.r.bygg.hand('rymd:tarimot', x + (dx / d) * r, I.hojd, z + (dz / d) * r);
    }
    if (l > 0.15 && !still) h.vinkel += vrid(h.vinkel, Math.atan2(s.x, s.z)) * Math.min(1, DT * 8);
    return true;
  }
  /** Locket slungas upp över ryggen med svansen, och Kåda ställer sig under det. */
  private lyfter(h: HundLage) {
    const [x, z] = this.lock;
    Object.assign(h, { vx: 0, vz: 0, vy: 0, paMarken: true, fast: 'locket' });
    if (this.t < I.lyft * 0.6) h.vinkel += vrid(h.vinkel, Math.atan2(h.x - x, h.z - z)) * Math.min(1, DT * 12);
  }
  /** Echo hoppar upp på taket. Det är spänt som en studsmatta. */
  private studsaPa(h: HundLage, i: H) {
    if (!this.uppe || h.paMarken || h.vy > 0) return;
    const dx = h.x - this.kada.x, dz = h.z - this.kada.z, d = Math.hypot(dx, dz) || 1;
    if (d > I.tak + 0.2 || h.y < I.hojd - 0.35 || h.y + h.vy * DT > I.hojd + 0.12) return;
    this.r.bygg.lyft(i);
    h.vy = I.studs;
    (h.vx += (dx / d) * 2.4), (h.vz += (dz / d) * 2.4);
    this.r.bygg.hand('rymd:studsmatta', h.x, h.y, h.z, i);
  }
  /** Hoppar han under taket tar det stopp mot det. */
  latt(h: HundLage, i: H) {
    if (i !== this.r.echo || h.vy <= 0 || !this.skyddad(h) || h.y + this.r.v.typer[i].kropp.hojd < I.hojd - 0.12) return null;
    const { typer, bana } = this.r.v, tid = (R.hopplangd / R.fart) * (bana.tyngd?.tid ?? 1), g = (8 * typer[i].hopphojd) / (tid * tid);
    this.r.bygg.hand('rymd:bonk', h.x, I.hojd, h.z, i);
    return 1 + h.vy / (g * DT);
  }
  /** En lång mjuk båge bakåt med en kullerbytta, och så ner på baken med nosen mot kameran. */
  private far(h: HundLage, i: H) {
    const q = this.kast[i]!, K = I.kast, { bygg } = this.r;
    q.t += DT;
    h.vinkel += vrid(h.vinkel, Math.atan2(q.vx, q.vz)) * Math.min(1, DT * 11);
    if (q.satt > 0) {
      Object.assign(h, { vx: 0, vy: 0, vz: 0, paMarken: true, snurr: 0 });
      if ((q.satt -= DT) <= 0) this.kast[i] = null;
      return;
    }
    h.vy -= ((8 * K.hojd) / (K.tid * K.tid)) * DT;
    const m = bygg.glid(i, q.vx * DT, h.vy * DT, q.vz * DT);
    (h.x += m.x), (h.y += m.y), (h.z += m.z);
    Object.assign(h, { vx: q.vx, vz: q.vz, paMarken: false, snurr: mjuk((q.t / K.tid - 0.08) / 0.8) * 2 * Math.PI });
    if ((m.mark && h.vy < 0 && q.t > 0.2) || q.t > K.tid * 1.8) {
      (q.satt = K.satt), (h.snurr = 0);
      bygg.hand('rymd:rumpan', h.x, h.y, h.z, i);
    }
  }
  /** Stenen slog ner så nära att hunden flyger. Ungen på ryggen studsar hem till sitt gömställe. */
  private kasta(h: HundLage, i: H, x: number) {
    if (this.kast[i] || h.ombord || h.bubbla > 0) return;
    const K = I.kast, sida = klam((h.x - x) * 1.4 + (Math.abs(h.x) > 9 ? -Math.sign(h.x) : 0), -1.6, 1.6);
    this.kast[i] = { t: 0, vx: sida, vz: K.langd / K.tid, satt: 0 };
    this.r.bygg.lyft(i);
    Object.assign(h, { fast: '', knuffar: false, paMarken: false, vy: (4 * K.hojd) / K.tid, hallerFormaga: false });
    this.missar++;
    this.r.bygg.hand('rymd:kastas', h.x, h.y + 0.4, h.z, i);
    const n = i === this.r.echo ? this.bars : -1;
    // Efter flera missar håller sig ungen kvar på ryggen.
    if (n < 0 || latt(this.missar) > 0.6) return;
    Object.assign(this.ungar[n], { del: 'flyr', t: 0, fran: [h.x, h.y + 0.8, h.z] });
    this.r.bygg.hand('rymd:ungeflyr', h.x, h.y + 0.8, h.z, undefined, n);
  }

  // ---------- Regnet ----------
  /** Var de fria stenarna faller. Aldrig på ungarna, på de höga stenarna, på taket eller i vägen mellan taket och ungen som står på tur. */
  private monster(syns: number) {
    const { falt, ungar, hoga } = this.d, k = this.kada, bar = this.uppe, nasta = this.nasta(), mitt = bar ? k.z : falt[0] - 11;
    const dit: P2 | null = this.lage === 'final' ? this.slaget : nasta < 0 ? null : [ungar[nasta].x, ungar[nasta].z], fritt = I.tak + 0.35;
    let antal = 0;
    for (let n = 0; n < 40 && antal < I.antal; n++) {
      const x = -12.4 + 24.8 * tal(this.takt.nr * 7 + n, 1), z = klam(mitt + 7 - 17 * tal(this.takt.nr * 5 + n, 2), falt[1], falt[0] - 1), r = I.r * (0.86 + 0.28 * tal(n, this.takt.nr)), langt = (a: number, b: number) => Math.hypot(x - a, z - b);
      if (bar && (langt(k.x, k.z) < r + fritt || (this.lage === 'final' && dit && langt(...dit) < r + fritt))) continue;
      if (ungar.some((q) => langt(q.x, q.z) < r + 1.1) || hoga.some(([a, b, c]) => langt(a, b) < r + c + 0.5) || this.stenar.some((q) => langt(q.x, q.z) < r + q.r + 0.6)) continue;
      if (bar && dit) { const dx = dit[0] - k.x, dz = dit[1] - k.z, f = klam(((x - k.x) * dx + (z - k.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (langt(k.x + dx * f, k.z + dz * f) < r + 0.7) continue; }
      this.faller(x, z, r, syns, 'marken');
      antal++;
    }
  }
  private faller(x: number, z: number, r: number, syns: number, mal: Fallsten['mal']) {
    this.stenar.push({ nr: this.stenNr++, x, z, r, kvar: syns, syns, mal });
  }
  /** Den som är ute på fältet utan tak siktar en sten på. Den som springer hinner undan. */
  private sikta(kvar: number) {
    this.r.v.hundar.forEach((h) => {
      if (this.skyddad(h) || h.ombord || h.bubbla > 0 || h.y < -0.3 || h.z > this.d.falt[0] || h.z < this.d.falt[1] - 0.5 || (this.uppe && h === this.kada)) return;
      const f = kvar * 0.22;
      this.faller(klam(h.x + h.vx * f, -13, 13), klam(h.z + h.vz * f, this.d.falt[1], this.d.falt[0]), I.sikte / this.snall, kvar, 'hund');
    });
  }
  /** Alla stenar i slaget når marken på en gång. */
  private sla(stor = false) {
    const { v, bygg } = this.r, slag = this.stenar.filter((q) => q.kvar <= DT * 0.5);
    let hordes = false;
    for (const q of slag) {
      this.slog.push({ nr: q.nr, x: q.x, z: q.z, r: q.r, mal: q.mal, sen: 0 });
      if (q.mal === 'locket') this.paTaket(false);
      else if (!hordes && !stor) (hordes = true), bygg.hand('rymd:nedslag', q.x, 0, q.z);
    }
    v.hundar.forEach((h, i) => {
      if (this.skyddad(h) || h.y > 1.7) return;
      const q = slag.find((n) => n.mal !== 'locket' && Math.hypot(h.x - n.x, h.z - n.z) < n.r + v.typer[i].kropp.radie * 0.6);
      if (q) this.kasta(h, i as H, q.x);
    });
    for (let n = this.stenar.length; n--; ) if (this.stenar[n].kvar <= DT * 0.5) this.stenar.splice(n, 1);
  }
  /** Något slår i taket. Den som håller emot fjädrar bara till, den andre trycks platt. */
  private paTaket(stor: boolean) {
    const { bygg, kada } = this.r, h = this.kada, holl = this.haller || (stor && this.hjalp);
    Object.assign(this.traff, { sen: 0, holl, stor });
    bygg.hand(holl ? 'rymd:gong' : 'rymd:platt', h.x, I.hojd, h.z, kada, stor ? 3 + this.spricka : this.raddade);
    if (!holl) this.nere = stor ? I.nere * 0.75 : I.nere;
    return holl;
  }
  private regna() {
    const T = this.takt, fore = T.kvar;
    T.kvar -= DT;
    if (fore > I.syns && T.kvar <= I.syns) {
      this.monster(T.kvar);
      if (this.uppe) this.faller(this.kada.x, this.kada.z, I.r * 0.8, T.kvar, 'locket');
    }
    if (fore > I.siktar && T.kvar <= I.siktar) this.sikta(T.kvar);
    if (T.kvar > 0) return;
    this.sla();
    T.nr++;
    const nasta = this.lage === 'bar' && this.bars < 0 ? this.d.ungar[this.nasta()] : undefined;
    this.forgaves = nasta && Math.hypot(this.kada.x - nasta.x, this.kada.z - nasta.z) < I.unge.vid ? this.forgaves + 1 : 0;
    if (this.forgaves > 1) this.missar++;
    T.hel = T.kvar = (this.uppe ? I.takt[Math.min(this.raddade, I.takt.length - 1)] : I.takt[0]) * this.snall;
  }

  // ---------- Ungarna ----------
  /** Ungen som står på tur: den första som ingen har hämtat, eller -1. */
  nasta() {
    return this.ungar.findIndex((q) => q.del === 'gomd' || q.del === 'flyr');
  }
  private ungarna() {
    const { bygg } = this.r;
    this.ungar.forEach((q, n) => {
      const { x, z } = this.d.ungar[n];
      q.t += DT;
      if (q.del === 'flyr' && q.t >= I.unge.flyr) Object.assign(q, { del: 'gomd', t: 0, tag: Math.max(0, this.d.ungar[n].tag - 1), fran: [x, 0, z] });
      else if (q.del === 'pa' && q.t > 0.25 && !this.kast[this.r.echo] && this.uppe && this.nere <= 0 && Math.hypot(this.echo.x - this.kada.x, this.echo.z - this.kada.z) < I.unge.lamnar) {
        Object.assign(q, { del: 'over', t: 0, fran: [this.echo.x, this.echo.y + 0.75, this.echo.z] });
        this.missar >>= 1;
        bygg.framsteg();
        bygg.hand('rymd:raddad', this.kada.x, 1.2, this.kada.z, undefined, this.raddade);
      } else if (q.del === 'over' && q.t >= I.unge.hopp) {
        Object.assign(q, { del: 'ryggen', t: 0 });
        if (this.lage === 'bar' && this.ungar.every((u) => u.del === 'ryggen')) this.borjaFinal();
      } else if (q.del === 'hem' && q.t >= I.unge.hem + n * 0.25) {
        Object.assign(q, { del: 'hemma', t: 0 });
        bygg.hand('rymd:dyker', this.d.ungar[n].hem[0], 0.3, this.d.ungar[n].hem[1], undefined, n);
      }
    });
  }

  // ---------- Jättestenen ----------
  /** Platsen där den kommer ner nästa gång. */
  get slaget(): P2 {
    return this.d.slag[Math.min(this.spricka, this.d.slag.length - 1)];
  }
  private borjaFinal() {
    const J = I.jatte, [x, z] = this.slaget, k = this.kada;
    Object.assign(this, { lage: 'final', t: 0 });
    // Är Kåda långt borta är stenen längre på väg, så att han hinner dit med taket.
    this.jatte = { del: 'faller', t: 0, tid: Math.max(J.faller, Math.hypot(k.x - x, k.z - z) / I.fart + J.marginal), fran: [x, 60, z], till: [x, 0, z] };
    this.r.bygg.framsteg();
    this.r.bygg.hand('rymd:jattekommer', x, 12, z);
  }
  /** Sekunder tills den slår i taket, eller null när den är på väg åt ett annat håll. */
  get landar() {
    const q = this.jatte;
    return q && ['faller', 'ner', 'ater', 'lagt'].includes(q.del) ? q.tid - q.t : null;
  }
  /** Var den är just nu, räknat från dess mitt. Vägen genom himlen den första gången ritar bilden själv. */
  jattens(): P3 | null {
    const q = this.jatte, J = I.jatte;
    if (!q || q.del === 'faller') return null;
    const f = klam(q.t / q.tid, 0, 1), [x0, y0, z0] = q.fran, [x1, y1, z1] = q.till;
    // Först följer den med taket ner, och sedan slungar fjädern upp den.
    if (q.del === 'upp') return [x0, f < J.trycker ? y0 - J.djup * Math.sin((f / J.trycker) * Math.PI) : y0 + (y1 - y0) * (1 - ((1 - f) / (1 - J.trycker)) ** 2), z0];
    if (q.del === 'hanger') return [x0, y0 + Math.sin(q.t * 3) * 0.12, z0];
    if (q.del === 'ner') return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f * f, z0 + (z1 - z0) * f];
    if (q.del === 'mot' || q.del === 'in') return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + 4 * f * (1 - f) * 0.5, z0 + (z1 - z0) * f];
    return skutt(q.fran, q.till, f, q.del === 'ater' ? J.bage : J.litet);
  }
  /** Det som Echo siktar på: stenen högt över taket, så länge den går att nå. Under taket ser han den inte. */
  siktmal(h: HundLage): P3[] {
    const q = this.jatte, p = this.jattens(), J = I.jatte;
    return p && q && (q.del === 'hanger' || (q.del === 'upp' && q.t > q.tid * J.trycker)) && !this.skyddad(h) && Math.hypot(p[0] - h.x, p[2] - h.z) < 12 ? [p] : [];
  }
  /** En ring som är på väg mot stenen följer den ända fram. Sant när den har träffat. */
  ringen(q: Skallring) {
    const p = this.jattens(), s = this.jatte;
    if (this.lage !== 'klar' && this.lage !== 'klyvs' && q.y < this.d.berg.topp && q.z < this.d.berg.fram && q.z > this.d.berg.bak) return true;
    if (!p || !s || !['upp', 'hanger', 'ner'].includes(s.del) || Math.hypot(p[0] - q.x, p[1] - q.y, p[2] - q.z) > I.jatte.r + 0.7) return false;
    this.puttad(q.d, p);
    return true;
  }
  /** Var på berget stenen slår i om den knuffas åt det hållet från p, och om det är sprickan. Null om den aldrig når dit. */
  traffen(dx: number, dz: number, [x, , z]: P3) {
    const b = this.d.berg, l = Math.hypot(dx, dz) || 1, fram = -dz / l, traff = x + (dx / l / Math.max(0.2, fram)) * (z - b.fram);
    if (this.hjalp) return { x: b.x, ratt: true };
    return fram < 0.25 ? null : { x: traff, ratt: Math.abs(traff - b.x) <= I.jatte.bred * this.snall ** 2 };
  }
  /** Skallet knuffar iväg den åt samma håll som ringen flög. Bara den som står bakom får den att träffa sprickan. */
  private puttad([dx, , dz]: P3, [x, y, z]: P3) {
    const b = this.d.berg, J = I.jatte;
    if (!this.traffen(dx, dz, [x, y, z])?.ratt) {
      this.missar++;
      this.jatte = { del: 'ner', t: 0, tid: J.ner, fran: [x, y, z], till: this.paLocket(this.slaget) };
      return this.r.bygg.hand('rymd:felhall', x, y, z);
    }
    this.missar >>= 1;
    this.jatte = { del: this.spricka >= this.d.slag.length - 1 ? 'in' : 'mot', t: 0, tid: J.mot, fran: [x, y, z], till: [b.x, b.y, b.fram + J.r * 0.55] };
    this.r.bygg.hand('rymd:ivag', x, y, z, this.r.echo, this.spricka);
  }
  private paLocket([x, z]: P2): P3 {
    return [x, I.hojd + I.jatte.r + 0.1, z];
  }
  private jattestenen() {
    const q = this.jatte, J = I.jatte, { bygg, v } = this.r;
    if (!q) return;
    q.t += DT;
    if (this.landar !== null) {
      // De små faller på samma slag, så att Echo måste in under taket igen.
      const kvar = q.tid - q.t;
      if (q.del !== 'ner' && q.del !== 'lagt') {
        if (kvar <= Math.min(I.syns, q.tid - DT) && kvar + DT > Math.min(I.syns, q.tid - DT)) this.takt.nr++, this.monster(kvar);
        if (kvar <= I.siktar && kvar + DT > I.siktar) this.sikta(kvar);
      }
    }
    if (q.t < q.tid) return;
    const [x, , z] = q.till, [sx, sz] = this.slaget, k = this.kada, upp: P3 = [sx, J.hojd, sz], pa = this.paLocket([sx, sz]);
    if (q.del === 'upp') this.jatte = { del: 'hanger', t: 0, tid: J.hanger * this.snall, fran: upp, till: upp };
    else if (q.del === 'hanger') {
      this.missar++;
      this.jatte = { del: 'ner', t: 0, tid: J.ner, fran: upp, till: pa };
    } else if (q.del === 'mot') {
      this.spricka++;
      this.krasch = 0;
      bygg.framsteg();
      bygg.hand('rymd:spricka', x, q.till[1], z, undefined, this.spricka);
      this.jatte = { del: 'ater', t: 0, tid: J.ater * this.snall, fran: q.till, till: this.paLocket(this.slaget) };
    } else if (q.del === 'in') {
      this.spricka++;
      this.krasch = 0;
      this.jatte = null;
      Object.assign(this, { lage: 'klyvs', t: 0, nere: 0 });
      this.stenar.length = 0;
      this.lock = this.d.undan;
      k.fast = '';
      // Den som har sprungit fram till berget blåser med bakåt en bit.
      v.hundar.forEach((h, i) => h !== k && h.z < this.d.berg.fram + 3.2 && this.kasta(h, i as H, x));
      this.missar = 0;
      bygg.framsteg();
      bygg.hand('rymd:klyvs', x, q.till[1], z);
    } else {
      // Den är nere. Står taket under studsar den, annars dunsar den i marken och alla i närheten far iväg.
      const under = this.uppe && Math.hypot(k.x - sx, k.z - sz) < J.fangar * this.snall, holl = under && this.paTaket(true);
      if (!under) {
        bygg.hand('rymd:jatteduns', sx, 0, sz);
        for (const [i, h] of v.hundar.entries()) {
          if (Math.hypot(h.x - sx, h.z - sz) > J.vid || h.y > 2.5) continue;
          if (!this.skyddad(h)) this.kasta(h, i as H, sx);
          else if (h === k) this.nere = I.nere;
        }
      }
      this.sla(true);
      if (!holl) this.missar++;
      this.jatte = holl ? { del: 'upp', t: 0, tid: J.upp, fran: pa, till: upp } : { del: 'lagt', t: 0, tid: J.lagt * this.snall, fran: pa, till: pa };
    }
  }

  steg() {
    this.t += DT;
    this.sagt -= DT;
    this.krasch += DT;
    this.traff.sen += DT;
    this.nere = Math.max(0, this.nere - DT);
    for (const q of this.slog) q.sen += DT;
    while (this.slog[0]?.sen > 3) this.slog.shift();
    if (this.lage === 'klar') return void (this.t < 12 && this.ungarna());
    const { hundar } = this.r.v, { bygg } = this.r;
    for (const q of this.stenar) {
      q.kvar -= DT;
      if (q.mal === 'locket') (q.x = this.kada.x), (q.z = this.kada.z);
    }
    if (this.lage === 'vantar' && !hundar.some((h) => h.z < this.d.borjar && h.z > this.d.berg.fram)) return;
    if (this.lage === 'lyfter' && this.t >= I.lyft) {
      Object.assign(this, { lage: 'bar', t: 0 });
      bygg.framsteg();
      bygg.hand('rymd:lockuppe', this.kada.x, I.hojd, this.kada.z, this.r.kada);
    }
    this.ungarna();
    if (this.lage === 'final') this.jattestenen(), this.stenar.some((q) => q.kvar <= 0) && this.sla();
    else if (this.lage === 'klyvs') {
      if (this.t > I.klyvs * 0.5 && this.t - DT <= I.klyvs * 0.5) {
        this.mitten.form.setEnabled(false);
        this.ungar.forEach((q, n) => q.del === 'ryggen' && Object.assign(q, { del: 'hem', t: -0.25 * n, fran: [this.kada.x, 1.2, this.kada.z] }));
      }
      if (this.t >= I.klyvs) {
        Object.assign(this, { lage: 'klar', t: 0 });
        this.liggande.form.setTranslation({ x: this.lock[0], y: (I.ligger[1] - 0.2) / 2, z: this.lock[1] });
        this.liggande.form.setEnabled(true);
        bygg.framsteg();
      }
    } else this.regna();
  }
  /** Det som datorns hund går runt: de höga stenarna. */
  runt(): [number, number, number][] {
    return this.d.hoga.map(([x, z, r]) => [x, z, r]);
  }

  // ---------- Datorns hund ----------
  kompis(i: H, s: Styrning): Styrning | null {
    const h = this.r.v.hundar[i];
    if (this.kast[i] || this.lage === 'lyfter') return i === this.r.kada ? s : this.tak(h, s);
    if (!this.uppe) return null;
    return i === this.r.kada ? this.barande(h, s) : this.springer(h, s);
  }
  private mot(h: HundLage, i: H, [x, z]: P2, s: Styrning, nara: number, lugnt = 0.9): Styrning {
    const kvar = Math.hypot(x - h.x, z - h.z);
    if (kvar < nara) return s;
    const k = this.kada, extra = this.r.v.typer[i].kropp.radie + 0.16, runda = [...this.d.hoga.map(([a, b, r]): [number, number, number] => [a, b, r + (i === this.r.kada ? I.tak + 0.08 : extra)]), ...(i === this.r.echo ? [[k.x, k.z, 0.45 + extra] as [number, number, number]] : [])];
    const [a, b] = runtom([h.x, h.z], [x, z], runda, [], ([, q]) => q > this.d.berg.fram + 0.6, () => true), dx = a - h.x, dz = b - h.z, d = Math.hypot(dx, dz) || 1, f = klam(kvar / lugnt, 0.16, 1);
    return { ...s, x: (dx / d) * f, z: (dz / d) * f };
  }
  /** Platsen under taket, på den sida där han ska ut. */
  private tak(h: HundLage, s: Styrning): Styrning {
    const k = this.lage === 'lyfter' ? { x: this.kada.x, z: this.kada.z } : this.kada, n = this.nasta(), sida = this.lage === 'final' ? (this.slaget[0] < 0 ? -1 : 1) : Math.sign((n < 0 ? 0 : this.d.ungar[n].x) - k.x) || 1;
    return this.mot(h, this.r.echo, [k.x + sida * 0.98, k.z + 0.5], s, 0.16);
  }
  /** Kåda: till ungen, stå still i slaget och vänta in vännen. Sist dit jättestenen faller. */
  private barande(h: HundLage, s: Styrning): Styrning {
    const e = this.echo, n = this.nasta(), slag = this.lage === 'final' ? this.landar : this.stenar.some((q) => q.mal === 'locket') ? this.takt.kvar : null, holl = { ...s, hallerFormaga: true };
    const sist = this.lage === 'final', framme = !sist || Math.hypot(h.x - this.slaget[0], h.z - this.slaget[1]) < 0.7;
    if ((slag !== null && slag < I.dator && framme) || this.stenar.some((q) => q.mal === 'locket' && q.kvar < I.dator)) return holl;
    if (sist) return this.mot(h, this.r.kada, this.slaget, s, 0.18, 0.7);
    const isar = Math.hypot(e.x - h.x, e.z - h.z);
    // Den som kommer med en unge går han till mötes.
    if (this.bars >= 0 && !this.kast[this.r.echo]) return isar < 2.6 ? s : this.mot(h, this.r.kada, [e.x, e.z], s, 0.2);
    // Han går inte ifrån vännen, och inte för långt i förväg.
    if (n < 0 || isar > 8 || (isar > I.tak && this.takt.kvar < 1.2)) return s;
    return this.mot(h, this.r.kada, this.d.ungar[n].sta, s, 0.3);
  }
  /** Echo: under taket tills ett slag har varit, ut och hämta ungen och tillbaka igen. Sist ut bakom Kåda för att skälla på jättestenen. */
  private springer(h: HundLage, s: Styrning): Styrning {
    const { r } = this, i = r.echo, q = this.jatte;
    if (this.lage === 'final') {
      const [x, z] = this.slaget, p = this.jattens(), b = this.d.berg;
      if (!q || !p || (q.del !== 'upp' && q.del !== 'hanger') || r.ringar.some((n) => n.jakt && !n.slut)) return this.tak(h, s);
      const dx = x - b.x, dz = z - b.fram, l = Math.hypot(dx, dz), plats: P2 = [x + (dx / l) * I.jatte.sta, z + (dz / l) * I.jatte.sta];
      return Math.hypot(plats[0] - h.x, plats[1] - h.z) > 0.45 ? this.mot(h, i, plats, s, 0.2, 0.5) : this.siktmal(h).length ? r.skallMot(h, s, p) : s;
    }
    if (this.bars >= 0) return this.mot(h, i, [this.kada.x + Math.sign(h.x - this.kada.x || 1) * 0.95, this.kada.z + 0.3], s, 0.2);
    const n = this.nasta();
    if (n < 0 || this.ungar[n].del === 'flyr') return this.tak(h, s);
    const u = this.d.ungar[n], bort = Math.hypot(u.x - h.x, u.z - h.z), hem = Math.hypot(u.x - this.kada.x, u.z - this.kada.z) - I.tak + 0.5, kvar = this.tagen(n) - this.ungar[n].tag;
    // Hinner han dit, gräva fram ungen och tillbaka innan nästa slag?
    const tid = Math.max(0, bort - 1) / 6 + kvar * (I.unge.tag + 0.06) + hem / 6 + 0.45;
    if (this.takt.kvar < tid || hem > 5.2) return this.tak(h, s);
    return r.handling(h, i)?.id === `unge${n}` && bort < I.unge.nar - 0.15 ? { ...s, formaga: this.ungar[n].t >= I.unge.tag ? 1 : 0 } : this.mot(h, i, [u.x, u.z], s, 0.2, 0.7);
  }
}
/** Lockets väg från marken till Kådas rygg: rakt upp först, så att det aldrig går igenom honom. */
export function lockvag(fran: P3, till: P3, f: number): P3 {
  const upp = mjuk(f / 0.5), fram = mjuk((f - 0.3) / 0.6), topp = till[1] + 0.55;
  return [fran[0] + (till[0] - fran[0]) * fram, fran[1] + (topp - fran[1]) * upp + (till[1] - topp) * mjuk((f - 0.72) / 0.28), fran[2] + (till[2] - fran[2]) * fram];
}
