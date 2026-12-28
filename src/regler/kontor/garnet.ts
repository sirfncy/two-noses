import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, blanda, DT, HUND, klam, mjuk, PI, vrid, type I, type P3 } from './grund';
import { CHEFEN, GOLVET, STOLEN, type Kattkropp, type Omgang } from './kattkropp';

const T = INST.kontor.katten.garn, M = INST.kontor.katten.mage;
const [KX, KZ] = GOLVET;
/** Här stannar nystanet med den lösa tråden, och här ligger trådens ände: bredvid honom, så att båda hundarna syns på nära håll hela varvet runt. */
export const TRADEN = { ande: [8.4, KZ + 4], nystan: [-1.6, KZ + 7.6] } as const;
/** Så långt från katten når tråden för den lilla och för den stora, och så här långt ut går det bäst att springa. */
export const RINGEN = { ut: 9.4, stor: 10.6, basta: 7.1 } as const;
/** Varven som ska till. */
export const VARV = 2;
/** Svansen: var den sitter, hur lång den är och hur tjock. */
export const SVANSEN = { x: KX, z: KZ - 4, l: 7.2, r: 0.42 } as const;
/** Magen när han ligger på rygg, och spännet på andra sidan av den. */
export const MAGEN = { x: KX, z: KZ + 0.6, y: 5.2, halv: 2.6, spanne: [1.6, 9, KZ - 5.6] as P3 } as const;
/** Ett nystan som rullar över golvet. */
export interface Boll { x: number; z: number; r: number; vx: number; vz: number; rullat: number; trad: boolean; /** Sekunder kvar för det som har studsat mot en bokhylla. */ kvar?: number }

/** I vilken ordning han kastar: när, om det är ett litet att hoppa över eller ett stort att springa undan för, och mot vem (0 den lilla, 1 den stora). */
const KAST: { t: number; stor: boolean; mot: 0 | 1 }[] = [{ t: 0.5, stor: false, mot: 0 }, { t: 1.7, stor: true, mot: 1 }, { t: 3.1, stor: false, mot: 1 }, { t: 3.9, stor: true, mot: 0 }, { t: 5.3, stor: false, mot: 0 }, { t: 5.3, stor: false, mot: 1 }];

/**
 * Andra omgången. Han rullar garnnystan mot dem. Ett har en lös tråd: den stora håller emot med tråden i munnen, och den lilla springer två varv runt honom med nystanet.
 * Sedan ligger han på rygg, och magen är en studsmatta som bara kastar högt när båda studsar ihop, i takt med hans andetag.
 */
export class Garnet implements Omgang {
  klar = false;
  lage: 'ner' | 'rullar' | 'trad' | 'valter' | 'mage' | 'biten' = 'ner';
  t = 0;
  readonly bollar: Boll[] = [];
  private kast = 0;
  private extra = 0;
  /** Tråden ligger framme, trådens ände, nystanet, och vem som bär vad. */
  framme = false;
  readonly ande = { x: TRADEN.ande[0] as number, z: TRADEN.ande[1] as number };
  readonly nystan = { x: TRADEN.nystan[0] as number, z: TRADEN.nystan[1] as number };
  haller = false;
  private tapper = 0;
  bar = false;
  /** Vinkeln han har sprungit runt katten, med tecken, i radianer. */
  summa = 0;
  private forr = 0;
  /** Svansens vinkel, noll är rakt bakåt, och dess takt. */
  svans = 0;
  private takt = 0;
  /** Hur högt han lyfter den, från 0 (längs golvet) till 1 (rakt upp), och sekunder kvar som den är uppe. */
  svansupp = 0;
  private uppe = 0;
  /** Tassen som trampar mot den stora: skuggan och hur nära den är. */
  readonly tramp = { x: 0, z: 0, styrka: 0, lage: 'vilar' as 'vilar' | 'lurar' | 'laser' | 'nere', t: 0, sida: 0 as 0 | 1 };
  /** Studsmattan: hur högt de har kommit, andetaget (0–1), var de studsar, och hur länge sedan var och en tryckte rätt. */
  niva = 0;
  /** Så många gånger har han missat spännet där uppe. */
  private sena = 0;
  andas = 0;
  readonly studs = { flyger: 0, tid: 1, sidor: [-1.4, 1.4] as [number, number], ratt: [99, 99] as [number, number], skutt: [0, 0] as [number, number], bitit: false, dallrar: 0, fran: 0.5 };
  constructor(private k: Kattkropp) {}
  private byt(lage: Garnet['lage']) { (this.lage = lage), (this.t = 0); }
  get varv() { return Math.min(VARV, Math.abs(this.summa) / (2 * PI)); }
  /** Så många varv som behövs just nu. Den som har missat många gånger slipper med färre. */
  get behovs() { return VARV - 0.5 * Math.min(2, Math.floor(this.k.missar / T.kortare)); }
  get puls() { return (M.puls[Math.min(2, this.niva)] ?? 1) * this.k.lugn; }

  steg() {
    this.t += DT;
    if (this.klar) return;
    this[({ ner: 'hopparNer', rullar: 'rullar', trad: 'springer', valter: 'valter', mage: 'studsar', biten: 'biten' } as const)[this.lage]]();
    this.rulla();
  }
  /** Han hoppar ner från stolen, som rullar iväg till hörnet. Den som står för nära får en knuff av luften. */
  private hopparNer() {
    const { k } = this, { v, bygg } = k.r, t = this.t, a = T.sats, b = a + T.hopp, s = k.stol;
    if (k.lage !== 'hoppar' && t < b) k.byt('hoppar');
    const f = klam((t - a) / T.hopp, 0, 1), ut = mjuk((t - a) / 1.5);
    k.x = blanda(STOLEN.mitt[0], KX, f);
    k.z = blanda(STOLEN.mitt[1], KZ, f);
    k.y = STOLEN.sits * (1 - f) + Math.sin(f * PI) * 3.4;
    s.x = blanda(STOLEN.mitt[0], STOLEN.horn[0][0], ut);
    s.z = blanda(STOLEN.mitt[1], STOLEN.horn[0][1], ut);
    s.vinkel = ut * 7;
    if (t >= b && k.lage === 'hoppar') {
      k.byt('star');
      bygg.hand('kontor:kattduns', KX, 0.2, KZ);
      for (const i of HUND) if (avst(v.hundar[i], KX, KZ) < 8.5) k.knuff(i, KX, KZ, 5);
    }
    if (t > b + 0.7) this.byt('rullar');
  }
  private ny(stor: boolean, mot: I) {
    const { k } = this, { v, bygg } = k.r, h = v.hundar[mot], x = klam(h.x * 0.35, -2.6, 2.6), z = KZ + 5, d = Math.hypot(h.x - x, h.z - z) || 1, fart = (stor ? T.fart[1] : T.fart[0]) / k.lugn;
    this.bollar.push({ x, z, r: stor ? T.radie[1] : T.radie[0], vx: ((h.x - x) / d) * fart, vz: (Math.max(1.5, h.z - z) / d) * fart, rullat: 0, trad: false });
    bygg.hand('kontor:garn', x, 1, z, undefined, stor ? 1 : 0);
  }
  private rullar() {
    const { k } = this, { v, bygg, liten, stor } = k.r, c = KAST[this.kast];
    k.blick = c ? [v.hundar[c.mot ? stor : liten].x, 0.5, v.hundar[c.mot ? stor : liten].z] : [0, 0, KZ + 9];
    if (c && this.t > c.t * Math.min(1.6, k.lugn)) this.ny(c.stor, c.mot ? stor : liten), this.kast++;
    if (c || this.t < 6.9) return;
    // Det sista nystanet är det med den lösa tråden. Det rullar sakta och stannar mitt framför dem.
    this.framme = true;
    Object.assign(this.nystan, { x: 0, z: KZ + 4.6 });
    bygg.hand('kontor:garntrad', 0, 1, KZ + 5);
    bygg.framsteg();
    this.byt('trad');
  }
  /** Alla nystan som rullar, och hundarna de tar i. */
  private rulla() {
    const { k } = this, { v } = k.r;
    for (const b of this.bollar) {
      (b.x += b.vx * DT), (b.z += b.vz * DT), (b.rullat += (Math.hypot(b.vx, b.vz) * DT) / b.r);
      this.motHyllan(b);
      if (Math.abs(b.x) > 13.6 - b.r) (b.vx = -Math.sign(b.x) * Math.abs(b.vx)), (b.x = Math.sign(b.x) * (13.6 - b.r));
      for (const i of HUND) {
        const h = v.hundar[i];
        // Den som håller i tråden eller bär nystanet har fullt upp, och går fri.
        if (this.lage === 'trad' && (i === k.r.stor ? this.haller : this.bar)) continue;
        if (!h.ombord && h.y < b.r * 0.95 && avst(h, b.x, b.z) < b.r * 0.7 + v.typer[i].kropp.radie * 0.5 && k.knuff(i, b.x, b.z, 3)) k.miss();
      }
    }
    for (let n = this.bollar.length; n--;) if (this.bollar[n].z > CHEFEN.z0 - 1.5 || (this.bollar[n].kvar ?? 1) <= 0) this.bollar.splice(n, 1);
  }
  /** Bokhyllan som har vält stoppar nystanen. Den som står bakom den går fri. */
  private motHyllan(b: Boll) {
    if (b.kvar !== undefined) return void (b.kvar -= DT);
    const p = this.k.ut(b.x, b.z, b.r);
    if (!p) return;
    const langs = Math.abs(p[0] - b.x) > Math.abs(p[1] - b.z), fart = Math.hypot(b.vx, b.vz);
    (b.x = p[0]), (b.z = p[1]);
    if (langs) (b.vx = -b.vx * 0.6);
    else (b.vz = -b.vz * 0.3), (b.vx *= 0.5), (b.kvar = 0.9);
    this.k.r.bygg.hand('kontor:garnduns', b.x, b.r, b.z, undefined, b.r > 1 ? 1 : 0);
    if (fart < 0.5) b.kvar = 0.4;
  }

  // ---------- Tråden ----------
  private springer() {
    const { k } = this, { v, bygg, liten, stor } = k.r, L = v.hundar[liten], S = v.hundar[stor];
    if (this.t < 0.8) {
      const f = mjuk(this.t / 0.8);
      (this.nystan.x = blanda(0, TRADEN.nystan[0], f)), (this.nystan.z = blanda(KZ + 4.6, TRADEN.nystan[1], f));
    }
    // Den som släpper knappen ett ögonblick har tråden kvar mellan tänderna.
    this.tapper = S.fast === 'traden' ? T.tapper * k.lugn : S.bubbla || !k.fri(stor) || avst(S, this.ande.x, this.ande.z) > 1.6 ? 0 : this.tapper - DT;
    this.haller = this.tapper > 0;
    if (this.haller) (this.ande.x = S.x), (this.ande.z = S.z);
    if (this.bar && (!k.fri(liten) || L.bubbla)) this.bar = false;
    if (this.bar) (this.nystan.x = L.x), (this.nystan.z = L.z);
    k.blick = this.bar ? [L.x, 1, L.z] : [S.x, 1, S.z];
    // Medan ingen har tagit tråden retas han med små nystan.
    if (!this.haller || !this.bar) { if ((this.extra += DT) > T.retas * k.lugn) (this.extra = 0), this.ny(false, this.haller ? liten : stor); }
    else this.extra = 0;
    this.runt(L, S);
    this.svansen(L);
    this.trampar(S);
    if (this.varv < this.behovs) return;
    k.bra();
    this.haller = this.bar = false;
    this.tramp.lage = 'vilar';
    this.tramp.styrka = 0;
    k.byt('valter');
    bygg.hand('kontor:kattvalter', KX, 4, KZ);
    this.byt('valter');
  }
  /** Varven räknas så länge den stora håller emot. Släpper hon glider tråden ner igen, men aldrig mer än till närmaste halva varv. */
  private runt(L: HundLage, S: HundLage) {
    const { bygg, liten, bagar } = this.k.r, a = Math.atan2(L.x - KX, L.z - KZ), d = vrid(this.forr, a), r = avst(L, KX, KZ), hel = Math.floor((this.varv + 1e-6) * 2), fore = this.forr;
    this.forr = a;
    if (this.bar && r > RINGEN.ut) { const f = Math.min(12, (r - RINGEN.ut) * 14); bygg.skjuts(liten, (-(L.x - KX) / r) * f, (-(L.z - KZ) / r) * f); }
    if (!this.haller) {
      const bas = (Math.floor((this.varv + 1e-6) * 2) / 2) * 2 * PI, nu = Math.abs(this.summa);
      if (nu > bas) this.summa = Math.sign(this.summa) * Math.max(bas, nu - DT * 0.9);
      return;
    }
    if (!this.bar || r > RINGEN.ut + 1.5) return;
    this.summa += d;
    if (Math.floor(this.varv * 2) > hel) bygg.framsteg(), bygg.hand('kontor:garnvarv', L.x, 1, L.z, liten, hel + 1);
    // Tråden är spänd mellan den stora och katten. Springer han in i den slår han en kullerbytta.
    const b = Math.atan2(S.x - KX, S.z - KZ), over = vrid(b, fore) * vrid(b, a) < 0 && Math.abs(vrid(b, a)) < 1 && this.varv > 0.3;
    if (!over || L.y > 0.35 || !this.spand || !this.k.fri(liten)) return;
    bygg.hand('kontor:garnsnubbel', L.x, 0.4, L.z, liten);
    const fram = Math.sign(d);
    const mx = L.x + Math.cos(a) * fram * 1.9, mz = L.z - Math.sin(a) * fram * 1.9, [tx, tz] = this.k.ut(mx, mz, 0.5) ?? [mx, mz];
    bagar.starta(liten, [tx, 0, tz], 0.5, 0.5, { snurr: 1 });
  }
  /** Är tråden så spänd att den lilla måste hoppa över den? Går den stora närmare katten ligger den på golvet. */
  get spand() { return this.haller && avst(this.ande, KX, KZ) > T.spand; }
  private get sving() { return T.sving / Math.max(1, this.k.lugn * 0.8); }
  /** Svansen sveper längs golvet bakom honom. */
  private svansen(L: HundLage) {
    const { k } = this, { bygg, liten } = k.r;
    this.takt += (DT / (T.svans * k.lugn)) * (this.bar ? 1 : 0.6);
    this.svans = Math.sin(this.takt * 2 * PI) * this.sving;
    this.uppe = Math.max(0, this.uppe - DT);
    this.svansupp = klam(this.svansupp + (this.uppe > 0 ? DT / 0.35 : -DT / 0.6), 0, 1);
    if (this.svansupp > 0.3) return;
    const ux = Math.sin(this.svans), uz = -Math.cos(this.svans), t = klam((L.x - SVANSEN.x) * ux + (L.z - SVANSEN.z) * uz, 0, SVANSEN.l), d = Math.hypot(L.x - SVANSEN.x - ux * t, L.z - SVANSEN.z - uz * t);
    if (t < 0.5 || L.y > SVANSEN.r * 1.05 || d > SVANSEN.r + 0.2 || !k.fri(liten)) return;
    // Den lilla snurrar runt ett varv och tappar farten, men behåller nystanet.
    if (!k.knuff(liten, SVANSEN.x, SVANSEN.z + 3, 1.6)) return;
    k.miss();
    // Har den tagit honom flera gånger blir katten nöjd och viftar med den i luften en stund. Då är det fritt fram.
    if (k.missar >= T.nojd) this.uppe = T.viftar;
    bygg.hand('kontor:kattsvans', L.x, 0.5, L.z, liten);
  }
  /** Han trampar mot den som håller i tråden, en tass i taget. Skuggan säger var. */
  private trampar(S: HundLage) {
    const { k } = this, { bygg, stor, v } = k.r, q = this.tramp;
    q.t += DT;
    if (q.lage === 'vilar') {
      q.styrka = 0;
      if (this.haller && this.bar && q.t > T.trampvila) Object.assign(q, { lage: 'lurar', t: 0, x: S.x * 0.6, z: blanda(KZ, S.z, 0.6), sida: S.x < 0 ? 0 : 1 });
    } else if (q.lage === 'lurar') {
      const dx = S.x - q.x, dz = S.z - q.z, d = Math.hypot(dx, dz) || 1, f = Math.min(d, 6 * DT);
      (q.x += (dx / d) * f), (q.z += (dz / d) * f);
      q.styrka = 0.75 * mjuk(q.t / T.tramplur);
      if (q.t > T.tramplur * Math.min(1.4, k.lugn)) (q.lage = 'laser'), (q.t = 0), bygg.hand('kontor:kattsikte', q.x, 0.2, q.z);
    } else if (q.lage === 'laser') {
      q.styrka = 1;
      if (q.t < T.tramplas * k.lugn) return;
      Object.assign(q, { lage: 'nere', t: 0 });
      Object.assign(k.tassar[q.sida], { x: q.x, z: q.z });
      bygg.hand('kontor:kattsmack', q.x, 0.2, q.z, undefined, q.sida);
      if (avst(S, q.x, q.z) < T.trampradie + v.typer[stor].kropp.radie * 0.6 && k.knuff(stor, q.x, q.z, 2.4)) k.miss(), (this.haller = false), (this.tapper = 0);
    } else if (q.t > 0.45) Object.assign(q, { lage: 'vilar', t: 0, styrka: 0 });
  }

  // ---------- Magen ----------
  private valter() {
    const { k } = this, { bygg, bagar, liten, stor } = k.r;
    if (this.t < T.valter) return;
    k.byt('rygg');
    k.y = 0;
    bygg.hand('kontor:kattrygg', KX, 0.3, KZ);
    // Golvet hoppar till, och båda far upp på den mjuka magen.
    for (const i of [liten, stor]) {
      bagar.pa[i] = null;
      k.ligger[i] = 0;
      this.studs.sidor[i] = i === stor ? 1.4 : -1.4;
      bagar.starta(i, [MAGEN.x + this.studs.sidor[i], this.magtopp(i), MAGEN.z], 1.15, 3.4, { snurr: 1, vinkel: PI });
    }
    this.andas = 0;
    this.byt('mage');
  }
  /** Ovansidan av magen där hunden står, med andetaget. */
  magtopp(i: I) { return MAGEN.y - (this.studs.sidor[i] / 4.4) ** 2 * 1.6 + (0.5 - 0.5 * Math.cos(this.andas * 2 * PI)) * M.hojd; }
  private studsar() {
    const { k } = this, { bygg, liten, v } = k.r, q = this.studs;
    if (this.t < 1.15) return;
    for (const i of HUND) (q.ratt[i] += DT), (q.skutt[i] = Math.max(0, q.skutt[i] - DT));
    q.dallrar += DT;
    k.blick = [v.hundar[liten].x, v.hundar[liten].y, v.hundar[liten].z];
    if (q.flyger > 0) {
      q.flyger = Math.max(0, q.flyger - DT / q.tid);
      // Han andas ut medan de är i luften, så att magen är nere när de landar och aldrig faller undan i ett enda steg.
      this.andas = blanda(q.fran, 1.05, 1 - q.flyger);
      if (q.flyger > 0) return;
      q.dallrar = 0;
      this.andas = 0.05;
      bygg.hand('kontor:kattmage', MAGEN.x, MAGEN.y, MAGEN.z, undefined, this.niva);
      if (this.niva < 3) return;
      if (q.bitit) return this.byt('biten');
      // Han missade spännet uppe i luften. De är kvar på den höga studsen, och nästa gång hänger de kvar där uppe längre.
      this.niva = 1;
      this.sena++;
      k.miss();
      return;
    }
    const forr = this.andas;
    this.andas = (this.andas + DT / this.puls) % 1;
    if (forr < 0.5 && this.andas >= 0.5) bygg.hand('kontor:kattandas', MAGEN.x, MAGEN.y, MAGEN.z);
    const F = INST.kontor.ihop.fonster * Math.max(1, k.lugn * 0.8), [a, b] = q.ratt;
    if (a < F && b < F) {
      this.niva++;
      Object.assign(q, { flyger: 1, tid: M.luft[this.niva - 1] * (this.niva === 3 ? 1 + M.langre * this.sena : 1), bitit: false, fran: this.andas });
      q.ratt.fill(99);
      q.skutt.fill(0);
      k.bra();
      return bygg.hand('kontor:kattstuds', MAGEN.x, MAGEN.y, MAGEN.z, undefined, this.niva);
    }
    // Vännen hann inte: ett litet skutt på egen hand, och så ett nytt andetag.
    for (const i of HUND) if (q.ratt[i] >= F && q.ratt[i] < 50) (q.ratt[i] = 99), (q.skutt[i] = M.skutt), k.miss(), bygg.hand('kontor:kattplopp', v.hundar[i].x, v.hundar[i].y, v.hundar[i].z, i);
  }
  private tryck(i: I) {
    const { k } = this, q = this.studs, W = (M.fonster * k.lugn * k.lugn) / this.puls;
    if (q.flyger > 0 || q.skutt[i] > 0 || q.ratt[i] < 50 || this.t < 1.2) return;
    const van = q.ratt[i ? 0 : 1] < 50;
    if (van || Math.abs(this.andas - 0.5) < W) return void (q.ratt[i] = 0);
    q.skutt[i] = M.skutt;
    k.miss();
    k.r.bygg.hand('kontor:kattplopp', k.r.v.hundar[i].x, k.r.v.hundar[i].y, k.r.v.hundar[i].z, i);
  }
  /** Han har fått loss det andra spännet. Katten vänder sig om, och båda rutschar ner från magen. */
  private biten() {
    const { k } = this, { bagar, bygg } = k.r;
    if (this.t < 0.45) return;
    for (const i of HUND) {
      k.r.v.hundar[i].ombord = '';
      bagar.starta(i, [i === k.r.stor ? 3.6 : -3.6, 0, KZ + 8.6], 0.9, 0.7, { snurr: i === k.r.liten ? 1 : 0 });
    }
    bygg.framsteg();
    this.klar = true;
  }

  // ---------- Hundarna ----------
  grepp() { return this.lage === 'trad' && this.t > 0.6 ? [{ id: 'traden', x: this.ande.x, z: this.ande.z, r: -4, mun: GOLVET }] : []; }
  handling(h: HundLage, i: I) { return this.lage === 'trad' && this.t > 0.6 && i === this.k.r.liten && !this.bar && avst(h, this.nystan.x, this.nystan.z) < 1.7 ? { typ: 'egen' as const, id: 'nystan', bett: { x: this.nystan.x, z: this.nystan.z } } : null; }
  gor(h: HundLage, i: I, id: string) {
    if (id !== 'nystan' || i !== this.k.r.liten) return;
    this.bar = true;
    this.forr = Math.atan2(h.x - KX, h.z - KZ);
    this.k.r.bygg.hand('kontor:garntar', h.x, 0.6, h.z, i);
    this.k.r.bygg.framsteg();
  }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    const { k } = this, { stor } = k.r;
    if (this.lage === 'trad') return i === stor && this.gar(h, s);
    if (this.lage !== 'mage' && this.lage !== 'biten') return false;
    const q = this.studs, sid = q.sidor;
    h.ombord = 'magen';
    if (q.flyger <= 0) sid[i] = klam(sid[i] + klam(s.x, -1, 1) * 2.4 * DT, -MAGEN.halv, MAGEN.halv);
    // De får plats bredvid varandra.
    const van = i ? 0 : 1, isar = sid[i] - sid[van];
    if (Math.abs(isar) < 1.3) sid[i] = klam(sid[i] + (isar < 0 || (isar === 0 && !i) ? -1 : 1) * 2.4 * DT, -MAGEN.halv, MAGEN.halv);
    if (s.hopp > 0) this.tryck(i);
    const f = 1 - q.flyger, luft = q.flyger > 0 ? 4 * f * (1 - f) : 0, hojd = q.flyger > 0 ? M.kast[this.niva - 1] * luft : q.skutt[i] > 0 ? 0.7 * Math.sin((1 - q.skutt[i] / M.skutt) * PI) : q.ratt[i] < 50 ? -0.28 : 0;
    const ut = q.flyger > 0 && this.niva === 3 && i === k.r.liten ? luft : 0, forr = [h.x, h.y, h.z];
    Object.assign(h, { x: blanda(MAGEN.x + sid[i], MAGEN.spanne[0], ut * 0.8), y: this.magtopp(i) + hojd, z: blanda(MAGEN.z, MAGEN.spanne[2] + 1, ut * 0.8), paMarken: q.flyger <= 0 && q.skutt[i] <= 0, fast: '', knuffar: false, hallerFormaga: false, snurr: q.flyger > 0 && this.niva < 3 ? mjuk(f) * 2 * PI * (i ? -1 : 1) : 0 });
    (h.vx = (h.x - forr[0]) / DT), (h.vy = (h.y - forr[1]) / DT), (h.vz = (h.z - forr[2]) / DT);
    h.vinkel += vrid(h.vinkel, PI) * Math.min(1, DT * 10);
    if (s.formaga > 0 && i === k.r.liten && this.nar) this.biter(h, i);
    else if (this.niva !== 3) k.r.bygg.knapp(i, s);
    return true;
  }
  /** Den stora går sakta med tråden i munnen så länge hon håller knappen nere. */
  private gar(h: HundLage, s: Styrning): boolean {
    const { k } = this, { bygg, stor } = k.r;
    if (!s.hallerFormaga || h.fast !== 'traden' || !k.fri(stor) || !h.paMarken) return false;
    const l = Math.hypot(s.x, s.z), q = l > 1 ? 1 / l : 1;
    let vx = s.x * q * T.gar, vz = s.z * q * T.gar;
    const dx = h.x - KX, dz = h.z - KZ, r = Math.hypot(dx, dz) || 1, ut = (vx * dx + vz * dz) / r;
    if ((r > RINGEN.stor && ut > 0) || (r < 6.6 && ut < 0)) (vx -= (dx / r) * ut), (vz -= (dz / r) * ut);
    h.vx += (vx - h.vx) * Math.min(1, DT * 16);
    h.vz += (vz - h.vz) * Math.min(1, DT * 16);
    const p = bygg.glid(stor, h.vx * DT, 0, h.vz * DT);
    // Nosen mot honom, med tråden i munnen.
    Object.assign(h, { x: h.x + p.x, y: h.y + p.y, z: h.z + p.z, vy: 0, paMarken: true, knuffar: false, hallerFormaga: true, fast: 'traden', mun: true, vinkel: h.vinkel + vrid(h.vinkel, Math.atan2(-dx, -dz)) * Math.min(1, DT * 9) });
    return true;
  }
  private biter(h: HundLage, i: I) {
    this.studs.bitit = true;
    this.k.bit(i, ...MAGEN.spanne);
    this.k.r.bygg.hand('kontor:kattbett', h.x, h.y + 0.4, h.z, i, 3);
  }
  /** Kan den lilla nå spännet just nu, mitt i luften? */
  get nar() { const f = 1 - this.studs.flyger; return this.lage === 'mage' && this.studs.flyger > 0 && this.niva === 3 && !this.studs.bitit && f > M.bett[0] && f < M.bett[1]; }

  // ---------- Datorns hund ----------
  mal(i: I): Mal | null {
    const { k } = this, { stor, v } = k.r, h = v.hundar[i];
    if (this.lage === 'rullar' || this.lage === 'ner') {
      const b = this.farlig(i);
      if (b && b.r > 1) { const n = this.sidan(h, b); return { x: klam(h.x + n[0] * 3, -11.5, 11.5), z: h.z + n[1] * 1.2, nara: 0.1 }; }
      return { x: i === stor ? 4.4 : -4.4, z: KZ + 11, nara: 1.4 };
    }
    if (this.lage !== 'trad') return { x: h.x, z: h.z };
    if (i === stor) return { x: this.ande.x, z: this.ande.z, nara: 1.4, gor: 'hall' };
    return this.bar ? { x: h.x, z: h.z } : { x: this.nystan.x, z: this.nystan.z, nara: 1.1, gor: this.t > 0.6 ? 'skall' : undefined };
  }
  /** Nystanet som snart träffar hunden, om det finns något. */
  private farlig(i: I) {
    const h = this.k.r.v.hundar[i], r = this.k.r.v.typer[i].kropp.radie;
    return this.bollar.find((b) => { const l = Math.hypot(b.vx, b.vz), ux = b.vx / l, uz = b.vz / l, fram = (h.x - b.x) * ux + (h.z - b.z) * uz, sida = Math.abs((h.x - b.x) * uz - (h.z - b.z) * ux); return fram > -0.4 && fram < l * 0.85 && sida < b.r + r + 0.3; });
  }
  private sidan(h: HundLage, b: Boll): [number, number] {
    const l = Math.hypot(b.vx, b.vz), ux = b.vx / l, uz = b.vz / l, s = (h.x - b.x) * uz - (h.z - b.z) * ux, t = Math.abs(h.x) > 9 ? -Math.sign(h.x * uz) : s < 0 ? -1 : 1;
    return [uz * t, -ux * t];
  }
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    const { k } = this, { liten, v } = k.r, h = v.hundar[i];
    if (this.lage === 'rullar' || (this.lage === 'trad' && !(i === liten ? this.bar : this.haller))) {
      const b = this.farlig(i), l = b ? Math.hypot(b.vx, b.vz) : 1;
      if (!b || b.r > 1) return null;
      const kvar = (((h.x - b.x) * b.vx + (h.z - b.z) * b.vz) / l) / l;
      if (kvar > 0.29) return null;
      s.hopp = h.paMarken ? 1 : 0;
      return s;
    }
    if (this.lage === 'trad') return i === liten ? this.runtHonom(h, s) : this.haller2(h, s);
    if (this.lage !== 'mage') return null;
    const q = this.studs, van = q.ratt[i ? 0 : 1];
    if (this.nar && i === liten) return (s.formaga = 1 - q.flyger > 0.42 ? 1 : 0), s;
    if (q.flyger > 0 || q.ratt[i] < 50) return s;
    // Datorns hund svarar strax efter spelaren. Två datorer tar det på toppen av andetaget.
    if (ledare ? Math.abs(this.andas - 0.45) < 0.05 : van > INST.kontor.ihop.svarar && van < 50) s.hopp = 1;
    return s;
  }
  /** Den lilla springer runt, åt det håll han började, och hoppar över svansen och tråden. */
  private runtHonom(h: HundLage, s: Styrning): Styrning {
    const { stor, v } = this.k.r, S = v.hundar[stor];
    if (!this.haller) return s;
    const a = Math.atan2(h.x - KX, h.z - KZ), r = avst(h, KX, KZ), hall = Math.abs(this.summa) > 0.2 ? Math.sign(this.summa) : -1, b = a + hall * 0.42, x = KX + Math.sin(b) * RINGEN.basta, z = KZ + Math.cos(b) * RINGEN.basta, d = Math.hypot(x - h.x, z - h.z) || 1;
    (s.x = (x - h.x) / d), (s.z = (z - h.z) / d);
    if (!h.paMarken) return s;
    // Svansen: springer han in i den snart hoppar han, om hoppet räcker över. Sveper den åt samma håll som han springer väntar han in den.
    const snart = this.svansenTar(h, s.x * 7, s.z * 7, false, 0.42);
    if (snart < 0.3 && this.svansenTar(h, s.x * 7, s.z * 7, true, 0.52) > 9) return (s.hopp = 1), s;
    if (snart < 9) {
      const star = this.svansenTar(h, 0, 0, false, 0.3);
      if (star < 0.12 && this.svansenTar(h, 0, 0, true, 0.5) > 9) s.hopp = 1;
      const bak = star < 9 ? -1 : 0;
      return (s.x *= bak), (s.z *= bak), s;
    }
    const kvar = vrid(a, Math.atan2(S.x - KX, S.z - KZ)) * hall * r;
    if (this.spand && kvar > 0 && kvar < 2.1 && this.varv > 0.25) s.hopp = 1;
    return s;
  }
  /** Så många sekunder tills svansen tar den som springer åt det hållet, eller 99 om den går fri så länge. */
  private svansenTar(h: HundLage, vx: number, vz: number, hoppar: boolean, tid: number): number {
    if (this.svansupp > 0.3 || this.uppe > 0) return 99;
    const luft = INST.rorelse.hopplangd / INST.rorelse.fart, hojd = this.k.r.v.typer[this.k.r.liten].hopphojd, takt = 1 / (T.svans * this.k.lugn);
    for (let t = 0.02; t <= tid; t += 0.03) {
      const u = hoppar && t < luft ? t / luft : 0, v = Math.sin((this.takt + t * takt) * 2 * PI) * this.sving, ux = Math.sin(v), uz = -Math.cos(v), px = h.x + vx * t - SVANSEN.x, pz = h.z + vz * t - SVANSEN.z, l = klam(px * ux + pz * uz, 0, SVANSEN.l);
      if (l >= 0.5 && 4 * hojd * u * (1 - u) <= SVANSEN.r * 1.05 + 0.06 && Math.hypot(px - ux * l, pz - uz * l) < SVANSEN.r + 0.34) return t;
    }
    return 99;
  }
  /** Den stora håller i och flyttar sig undan när tassen trampar, framåt eller bakåt i rummet. */
  private haller2(h: HundLage, s: Styrning): Styrning {
    const q = this.tramp, r = T.trampradie + this.k.r.v.typer[this.k.r.stor].kropp.radie + 0.3, d = avst(h, q.x, q.z);
    s.hallerFormaga = true;
    let x = (Math.sign(h.x) || 1) * 9.2, z = klam(h.z, KZ + 0.5, KZ + 5);
    if (q.lage === 'laser' && d < r + 0.3) {
      // Åt det håll hon redan är på väg, annars dit det finns mest plats.
      const at = Math.abs(h.z - q.z) > 0.25 ? Math.sign(h.z - q.z) : h.z > KZ + 2.8 ? -1 : 1;
      (x = h.x), (z = h.z + at * 4);
    } else if (q.lage === 'laser') return s;
    const dx = x - h.x, dz = z - h.z, l = Math.hypot(dx, dz);
    if (l > 0.3) (s.x = dx / Math.max(1, l)), (s.z = dz / Math.max(1, l));
    return s;
  }
}
