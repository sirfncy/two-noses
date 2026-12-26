import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, blanda, DT, klam, PI, vrid, type Del, type I, type P2, type Rum, type Glid } from './grund';

const T = INST.kontor.mus;
/** Kortet ligger framme på golvet, och musen lurar under soffan. */
export const KORT = { x: -6.4, z: -28.4 } as const, GOMMAN: P2 = [-11.6, -27.9];
/** Den vänstra blomlådan vid spärrarna är ihålig, med ett hål i var ände av framsidan. */
export const LADAN = { x: -9.2, z: -43.05, fram: -42.45, h: 1.3 } as const, HAL = [-12, -7.2] as const;
/** Den stora mattan. Längs kanten har den fyra veck där musen kommer ut: till vänster, till höger, längst bort och närmast. */
export const MATTAN = { x: 0.4, z: -35.2, b: 10, d: 6.4 } as const;
export const VECK: readonly P2[] = [[MATTAN.x - MATTAN.b / 2, -35.4], [MATTAN.x + MATTAN.b / 2, -35], [1.4, MATTAN.z - MATTAN.d / 2], [-0.8, MATTAN.z + MATTAN.d / 2]];
const UTAT: readonly P2[] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
/** Osten under sin tunga kupa, där musen står och väntar på den, och där den lägger ifrån sig kortet. */
export const OSTEN = { x: -9.4, z: -34, r: 0.8 } as const, HUNGRIG: P2 = [OSTEN.x + 1.25, OSTEN.z + 0.5], KORTPLATS: P2 = [-7.3, -33];
const LYFTPLATS: P2 = [OSTEN.x - 0.1, OSTEN.z + 2.1];
/** Så långt ut från hålet sitter den stora, och så nära vecket måste hon stå för att det ska vara stängt. */
const SITTER = 0.62, STANGER = 1.5;
export const paMattan = (h: { x: number; z: number }, kant = 0) => mattkant(h.x, h.z) > kant;
/** Så runda är mattans hörn, och så långt in från kanten en plats ligger. Utanför är det minus. */
export const MATTHORN = 1.8;
export function mattkant(x: number, z: number) {
  const a = Math.abs(x - MATTAN.x) - MATTAN.b / 2 + MATTHORN, b = Math.abs(z - MATTAN.z) - MATTAN.d / 2 + MATTHORN;
  return MATTHORN - Math.hypot(Math.max(a, 0), Math.max(b, 0)) - Math.min(Math.max(a, b), 0);
}

export type Muslage = 'gomd' | 'springer' | 'retas' | 'inne' | 'flyger' | 'under' | 'skakar' | 'kilar' | 'yr' | 'fast' | 'hungrig' | 'byter' | 'hemma';
/**
 * Musen som snor mattes passerkort mitt framför nosen på dem.
 * Först kilar den in i blomlådan, som har två hål. Den lilla kryper in efter den, och den stora sätter sig framför det andra hålet. Då finns bara en väg kvar: rakt upp genom bladen.
 * Sedan dyker den in under den stora mattan. Den lilla får plats där under och jagar den, och den flyr rakt bort från honom, mot ett veck i kanten. Står den stora på vecket är det stopp, och musen blir yr. Hinner den lilla fram då är den fast.
 * Till sist byter den kortet mot en ostbit, som ligger under en kupa som bara den stora orkar lyfta.
 */
export class Musen implements Del {
  /** 0: kortet ligger framme. 1: musen är i lådan. 2: under mattan. 3: fångad och hungrig. 4: kortet ligger på golvet. 5: den lilla har tagit det. */
  del: 0 | 1 | 2 | 3 | 4 | 5 = 0;
  lage: Muslage = 'gomd';
  x = GOMMAN[0];
  y = 0;
  z = GOMMAN[1];
  vinkel = PI / 2;
  /** Farten just nu, för benen. */
  fart = 0;
  /** Sekunder i det här läget. */
  t = 0;
  /** Hur långt ut ur hålet den tittar, från 0 till 1, och vilket hål det är. */
  tittar = 0;
  hal: 0 | 1 = 1;
  /** Hålet som den stora sitter framför, eller −1. */
  plugg = -1;
  /** Den lilla är inne i lådan, eller under mattan. */
  inne = false;
  under = false;
  /** Vecket som musen är på väg mot, eller −1. */
  veck = -1;
  stotar = 0;
  missar = 0;
  /** Hur högt ostkupan är lyft, från 0 till 1. */
  lyft = 0;
  private rutt: P2[] = [];
  private sedan: () => void = () => {};
  private takt = 1;
  private bage: { fran: P2; till: P2 } | null = null;
  private vilar: P2 = [0.6, -35.2];
  private ut = -1;
  private sist: -1 | 0 | 1 = -1;

  constructor(private r: Rum) {
    if (!r.bygg.lost('sparrarna')) return;
    this.del = 5;
    this.hemma();
  }
  private hemma() {
    Object.assign(this, { lage: 'hemma', x: HAL[0], y: 0, z: LADAN.z, vinkel: 0, fart: 0, tittar: 1, hal: 0, t: 0 });
  }
  /** Bär musen på kortet? */
  get bar() { return this.lage !== 'gomd' && this.del < 4 && !(this.del === 0 && this.rutt.length > 3); }
  private byt(lage: Muslage) {
    this.lage = lage;
    this.t = 0;
  }
  private spring(rutt: P2[], takt: number, sedan: () => void) {
    this.byt('springer');
    this.rutt = rutt;
    this.takt = takt;
    this.sedan = sedan;
  }
  /** Ett steg mot en punkt. Sant när den är framme. */
  private mot(x: number, z: number, fart: number): boolean {
    const dx = x - this.x, dz = z - this.z, l = Math.hypot(dx, dz), s = fart * DT;
    if (l > 0.02) this.vinkel += vrid(this.vinkel, Math.atan2(dx, dz)) * Math.min(1, DT * 16);
    this.fart = l <= s ? 0 : fart;
    this.x = l <= s ? x : this.x + (dx / l) * s;
    this.z = l <= s ? z : this.z + (dz / l) * s;
    return l <= s;
  }

  // ---------- Hundarna ----------
  handling(h: HundLage, i: I) {
    if (this.del === 1 && i === this.r.stor && this.vidHal(h) >= 0) return { typ: 'egen' as const, id: 'sitter' };
    if (this.del === 1 && i === this.r.liten && this.inne) return { typ: 'egen' as const, id: 'kryper' };
    return null;
  }
  gor() {}
  glider(): Glid[] { return [[this, ['x', 'y', 'z', 'vinkel', 'lyft']]]; }
  grepp() { return this.del === 3 ? [{ id: 'ostkupan', x: OSTEN.x, z: OSTEN.z, r: -3.2 }] : []; }
  /** Hålet som en hund står framför, eller −1. */
  private vidHal(h: HundLage) { return h.y < 0.5 && h.z < LADAN.fram + 1.7 ? HAL.findIndex((x) => Math.abs(h.x - x) < 1) : -1; }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    const { bygg, stor } = this.r, borta = h.bubbla > 0 || !!h.ombord;
    if (i === stor) {
      const n = this.del === 1 && s.hallerFormaga && h.paMarken && !borta ? this.vidHal(h) : -1;
      if (n !== this.plugg && n >= 0) bygg.hand('kontor:satter', HAL[n], 0.6, LADAN.fram, stor, n);
      this.plugg = n;
      if (n < 0) return false;
      // Hon sätter sig med baken mot hålet, så att det är alldeles tätt.
      h.x += (HAL[n] - h.x) * Math.min(1, DT * 12);
      h.z += (LADAN.fram + SITTER - h.z) * Math.min(1, DT * 12);
      h.vinkel += vrid(h.vinkel, 0) * Math.min(1, DT * 12);
      Object.assign(h, { vx: 0, vy: 0, vz: 0, paMarken: true, knuffar: false, fast: '', hallerFormaga: true });
      return true;
    }
    // Hämtas han av en bubbla är han inte kvar där inne.
    if ((this.inne || this.under) && (borta || (this.inne && Math.abs(h.z - LADAN.z) > 1.8))) {
      this.inne = this.under = false;
      h.smyg = 0;
    }
    if (borta) return false;
    if (this.inne) return this.kryper(h, s);
    if (this.del === 1 && h.paMarken && s.z < -0.25 && h.z < LADAN.fram + 0.55) {
      const n = HAL.findIndex((x) => Math.abs(h.x - x) < 0.6);
      if (n >= 0 && n !== this.plugg) {
        this.inne = true;
        this.ut = -1;
        bygg.hand('kontor:inihal', HAL[n], 0.5, LADAN.fram, i);
        return this.kryper(h, s);
      }
    }
    // Den lilla slinker in under mattan så länge musen är där. Där under stannar han tills han springer ut över en kant.
    if (this.under || (this.del === 2 && this.lage !== 'flyger' && h.paMarken)) {
      const pa = paMattan(h);
      if (pa !== this.under) {
        this.under = pa;
        h.smyg = +pa;
        if (pa) bygg.hand('kontor:undermattan', h.x, 0.3, h.z, i);
      }
      if (pa) return this.underMattan(h, s);
    }
    return false;
  }
  /** Inne i lådan går det bara åt sidan, och ut genom hålen. */
  private kryper(h: HundLage, s: Styrning): boolean {
    Object.assign(h, { vy: 0, y: 0, paMarken: true, knuffar: false, fast: '', hallerFormaga: false, smyg: 1 });
    const vid = HAL.findIndex((x) => Math.abs(h.x - x) < 0.55), djup = h.z < LADAN.z + 0.15;
    if (this.ut < 0 && djup && vid >= 0 && vid !== this.plugg && s.z > 0.45 && Math.abs(s.x) < 0.75) this.ut = vid;
    if (this.ut >= 0 || !djup) {
      const n = this.ut >= 0 ? this.ut : vid, fart = this.ut >= 0 ? 4.2 : -4.2;
      if (n >= 0) h.x += (HAL[n] - h.x) * Math.min(1, DT * 14);
      h.vx = 0;
      h.vz = fart;
      h.z = Math.max(LADAN.z, h.z + fart * DT);
      h.vinkel += vrid(h.vinkel, this.ut >= 0 ? 0 : PI) * Math.min(1, DT * 16);
      if (this.ut >= 0 && h.z > LADAN.fram + 0.6) {
        this.inne = false;
        h.smyg = 0;
      }
      return true;
    }
    h.vz = 0;
    h.vx += (klam(s.x, -1, 1) * T.kryper - h.vx) * Math.min(1, DT * 12);
    h.x = klam(h.x + h.vx * DT, HAL[0], HAL[1]);
    if (Math.abs(s.x) > 0.2) h.vinkel += vrid(h.vinkel, (Math.sign(s.x) * PI) / 2) * Math.min(1, DT * 14);
    return true;
  }
  /** Under mattan kryper han fritt åt alla håll, men aldrig in under den stora. */
  private underMattan(h: HundLage, s: Styrning): boolean {
    const l = Math.max(1, Math.hypot(s.x, s.z)), S = this.r.v.hundar[this.r.stor], a = Math.min(1, DT * 12);
    h.vx += ((s.x / l) * T.under - h.vx) * a;
    h.vz += ((s.z / l) * T.under - h.vz) * a;
    h.x += h.vx * DT;
    h.z += h.vz * DT;
    const d = avst(h, S.x, S.z);
    if (paMattan(S) && S.y < 0.8 && d < 1.2 && d > 0.01) {
      h.x += ((h.x - S.x) / d) * (1.2 - d) * 0.3;
      h.z += ((h.z - S.z) / d) * (1.2 - d) * 0.3;
    }
    if (Math.hypot(h.vx, h.vz) > 0.4) h.vinkel += vrid(h.vinkel, Math.atan2(h.vx, h.vz)) * Math.min(1, DT * 14);
    Object.assign(h, { vy: 0, y: 0, paMarken: true, knuffar: false, fast: '', hallerFormaga: false });
    return true;
  }

  // ---------- Musen ----------
  steg() {
    const { v, bygg, liten, stor } = this.r, L = v.hundar[liten], S = v.hundar[stor];
    if (this.del === 5 && (this.lage === 'hemma' || L.z < -60)) return;
    this.t += DT;
    this.fart = 0;
    const lyfter = S.fast === 'ostkupan', forr = this.lyft;
    this.lyft = klam(this.lyft + (lyfter ? DT / T.lyfter : -DT / 0.25), 0, 1);
    if (lyfter && forr === 0) bygg.hand('kontor:kupan', OSTEN.x, 1.2, OSTEN.z, stor, 1);
    if (!lyfter && forr > 0 && this.lyft === 0) bygg.hand('kontor:kupan', OSTEN.x, 0.4, OSTEN.z, stor, 0);
    if (this.lage === 'springer') {
      if (this.mot(...this.rutt[0], T.fart * this.takt)) this.rutt.shift();
      if (this.del === 0 && this.rutt.length === 3 && this.sist < 0) {
        this.sist = 1;
        bygg.hand('kontor:snor', this.x, 0.4, this.z);
      }
      if (!this.rutt.length) this.sedan();
      return;
    }
    if (this.del === 0) this.lurar();
    else if (this.del === 1) this.iLadan(L);
    else if (this.del === 2) this.underDen(L, S);
    else if (this.lage === 'fast') { if (this.t > 0.7) this.spring([[blanda(this.x, HUNGRIG[0], 0.5), -33.2], HUNGRIG], 0.9, () => this.byt('hungrig')); }
    else if (this.lage === 'hungrig') { this.vinkel += vrid(this.vinkel, -PI / 2 - 0.4) * Math.min(1, DT * 8); if (this.lyft >= 1) this.byt('byter'); }
    else if (this.lage === 'byter' && this.t > 0.5) this.byter();
  }
  /** Den sitter under soffan tills en hund nästan är framme vid kortet. */
  private lurar() {
    if (!this.r.v.hundar.some((h) => avst(h, KORT.x, KORT.z) < T.ser || (h.z < KORT.z - 1 && h.z > -44))) return;
    this.spring([[KORT.x, KORT.z], [HAL[1] + 0.3, -34], [HAL[1], LADAN.fram + 0.7], [HAL[1], LADAN.z]], 1, () => {
      this.del = 1;
      this.byt('inne');
      this.r.bygg.hand('kontor:inihal', this.x, 0.4, LADAN.fram);
      this.r.bygg.framsteg();
    });
  }
  private iLadan(L: HundLage) {
    const { v, bygg } = this.r, lugn = this.lugn;
    if (this.lage === 'retas') {
      this.vinkel += vrid(this.vinkel, Math.atan2(L.x - this.x, L.z - this.z)) * Math.min(1, DT * 10);
      if (this.t < T.retas / lugn && v.hundar.every((h) => avst(h, this.x, this.z) > 1.7)) return;
      // In igen genom hålet som är längst från den lilla, om ingen sitter där.
      const n = [0, 1].filter((q) => q !== this.plugg).sort((a, b) => Math.abs(L.x - HAL[b]) - Math.abs(L.x - HAL[a]))[0];
      return this.spring([[HAL[n], LADAN.fram + 0.8], [HAL[n], LADAN.z]], 0.9, () => this.byt('inne'));
    }
    if (this.inne) {
      this.tittar = Math.max(0, this.tittar - DT * 6);
      const n = L.x < this.x ? 1 : 0;
      // Har den lurat dem några gånger hinner den inte ut igen när han redan sitter där inne och väntar.
      if (this.missar >= 3 && this.plugg >= 0 && Math.abs(L.x - this.x) < 1.35 && L.z < LADAN.z + 0.2) return this.flyger(L);
      if (this.plugg !== n) {
        if (this.mot(HAL[n], LADAN.z, T.lada * 1.35)) this.smiterUr(n);
        return;
      }
      this.mot(HAL[n] + (n ? -0.6 : 0.6), LADAN.z, T.lada * lugn);
      // Klämd mellan dem finns bara en väg: rakt upp genom bladen.
      if (Math.abs(L.x - this.x) < 1.35 && L.z < LADAN.z + 0.2) this.flyger(L);
      return;
    }
    // Den tittar ut ur det hål som är längst från hundarna, och drar in huvudet om någon kommer för nära.
    const fritt = (n: number) => (n === this.plugg ? 0 : Math.min(...v.hundar.map((h) => avst(h, HAL[n], LADAN.fram + 0.5)))), bast = fritt(0) > fritt(1) + (this.hal === 0 ? -1.2 : 1.2) ? 0 : 1, ledigt = fritt(bast) > 2.3;
    const mal = ledigt ? HAL[bast] : LADAN.x;
    if (this.hal !== bast || !ledigt) this.tittar = Math.max(0, this.tittar - DT * 5);
    if (this.tittar <= 0 || this.hal === bast) {
      this.hal = bast;
      if (this.mot(mal, LADAN.z, T.lada) && ledigt) {
        if (this.tittar === 0) bygg.hand('kontor:tittar', this.x, 0.5, LADAN.fram);
        this.tittar = Math.min(1, this.tittar + DT * 5);
        this.vinkel += vrid(this.vinkel, 0) * Math.min(1, DT * 12);
      }
    }
  }
  /** Ingen satt framför hålet. Den springer ut, retas en stund och kilar in igen. */
  private smiterUr(n: number) {
    this.missar++;
    this.r.bygg.hand('kontor:retas', HAL[n], 0.5, LADAN.fram);
    this.spring([[HAL[n], LADAN.fram + 1.4], [HAL[n] + (n ? 1.3 : 1.6), LADAN.fram + 2.3]], 0.8, () => this.byt('retas'));
  }
  /** Rakt upp ur lådan, i en båge bort till mattan, och den lilla efter. */
  private flyger(L: HundLage) {
    const { bygg, bagar, liten } = this.r;
    this.del = 2;
    this.missar = 0;
    this.plugg = -1;
    this.inne = false;
    L.smyg = 0;
    this.bage = { fran: [this.x, this.z], till: [VECK[2][0] - 1.6, VECK[2][1] + 0.1] };
    this.byt('flyger');
    bygg.hand('kontor:blad', this.x, 1.4, this.z);
    bagar.starta(liten, [L.x, 0, LADAN.fram + 1.7], 0.62, 2.1);
    bygg.framsteg();
  }

  /** Hur mycket långsammare allt går när det har gått fel två gånger i rad. */
  private get lugn() { return this.missar >= 2 ? Math.max(0.55, T.lugn - 0.04 * (this.missar - 2)) : 1; }
  /** Vecket som den flyr mot: rakt bort från den lilla. Kommer den från ett stängt veck väljer den det som är längst från den stora. */
  private valj(bort: number): number {
    const { v, liten, stor } = this.r, L = v.hundar[liten], S = v.hundar[stor], d = avst(L, this.x, this.z) || 1;
    let bast = -1, mest = -99;
    VECK.forEach(([x, z], n) => {
      if (n === bort) return;
      const dx = x - this.x, dz = z - this.z, l = Math.hypot(dx, dz) || 1, fran = (dx * (this.x - L.x) + dz * (this.z - L.z)) / (l * d), q = bort < 0 ? fran : avst(S, x, z) * 0.16 + fran * 0.5;
      if (q > mest) (mest = q), (bast = n);
    });
    return bast;
  }
  private stangt(n: number) { const S = this.r.v.hundar[this.r.stor]; return S.y < 0.7 && avst(S, ...VECK[n]) < STANGER; }
  private underDen(L: HundLage, S: HundLage) {
    const { bygg } = this.r, lugn = this.lugn;
    if (this.lage === 'flyger') {
      const { fran: a, till: b } = this.bage!, t = Math.min(1, this.t / 0.85);
      this.x = blanda(a[0], b[0], t);
      this.z = blanda(a[1], b[1], t);
      this.y = blanda(1.2, 0, t) + 4 * 2.2 * t * (1 - t);
      this.vinkel = Math.atan2(b[0] - a[0], b[1] - a[1]);
      if (t < 1) return;
      this.y = 0;
      bygg.hand('kontor:undertyget', this.x, 0.3, this.z);
      return this.byt('under');
    }
    const jagad = this.under ? avst(L, this.x, this.z) : 99;
    if (this.lage === 'under') {
      this.mot(...this.vilar, T.matta * lugn);
      this.undan(S, 1.3);
      if (jagad > T.nara && !(this.under && this.t > 2.5)) return;
      this.veck = this.valj(-1);
      this.stotar = 0;
      this.byt('skakar');
    } else if (this.lage === 'skakar') {
      if (this.t > T.skakar / lugn) this.byt('kilar');
    } else if (this.lage === 'kilar') {
      const [x, z] = VECK[this.veck];
      if (this.mot(x, z, T.matta * lugn) || avst(this, x, z) < 0.6) {
        if (!this.stangt(this.veck)) return this.smiterUt(this.veck);
        this.stotar++;
        bygg.hand('kontor:stopp', this.x, 0.4, this.z, undefined, this.stotar);
        return this.byt('yr');
      }
      this.undan(L, 1.45);
      if (!this.stangt(this.veck)) this.undan(S, 1.2);
      if (this.t > 3) this.byt('under');
    } else if (this.lage === 'yr') {
      // Första gången studsar den bara till och pilar iväg förbi honom. Går det trögt räcker det med ett stopp.
      if (jagad < 1.5 && this.t > 0.12 && (this.stotar > 1 || lugn < 1)) return this.fangad();
      if (this.t < (this.stotar > 1 || lugn < 1 ? T.yr[1] : T.yr[0])) return;
      this.veck = this.valj(this.veck);
      this.byt('skakar');
      this.t = T.skakar * 0.5;
    }
  }
  /** Den slinker undan om någon är för nära. */
  private undan(h: HundLage, r: number) {
    const d = avst(h, this.x, this.z);
    if (d >= r || d < 0.01 || !paMattan(h)) return;
    this.x = klam(this.x + ((this.x - h.x) / d) * (r - d) * 0.35, MATTAN.x - MATTAN.b / 2 + 0.5, MATTAN.x + MATTAN.b / 2 - 0.5);
    this.z = klam(this.z + ((this.z - h.z) / d) * (r - d) * 0.35, MATTAN.z - MATTAN.d / 2 + 0.5, MATTAN.z + MATTAN.d / 2 - 0.5);
  }
  /** Vecket stod öppet. Den springer ut, rundar hörnet och dyker in under kanten bredvid. */
  private smiterUt(n: number) {
    const { v, bygg } = this.r, granne = (n < 2 ? [2, 3] : [0, 1]).sort((a, b) => Math.min(...v.hundar.map((h) => avst(h, ...VECK[b]))) - Math.min(...v.hundar.map((h) => avst(h, ...VECK[a]))))[0];
    const ut = (q: number, m = 1.2): P2 => [VECK[q][0] + UTAT[q][0] * m, VECK[q][1] + UTAT[q][1] * m], sid = n < 2 ? n : granne, tvar = n < 2 ? granne : n;
    this.missar++;
    this.veck = -1;
    bygg.hand('kontor:retas', this.x, 0.5, this.z);
    this.spring([ut(n), [ut(sid)[0], ut(tvar)[1]], ut(granne), ut(granne, -1)], 0.82 * this.lugn, () => this.byt('under'));
  }
  private fangad() {
    this.del = 3;
    this.veck = -1;
    this.byt('fast');
    this.r.bygg.hand('kontor:fangad', this.x, 0.5, this.z);
    this.r.bygg.framsteg();
  }
  /** Kupan är uppe: ner med kortet och fram med tassarna. */
  private byter() {
    this.del = 4;
    this.r.bygg.hand('kontor:ostbyte', KORTPLATS[0], 0.4, KORTPLATS[1]);
    this.r.bygg.framsteg();
    this.spring([[HAL[0] + 0.6, -38.6], [HAL[0], LADAN.fram + 0.7], [HAL[0], LADAN.z]], 0.75, () => this.hemma());
  }
  /** Den lilla har tagit kortet. */
  taget() { this.del = 5; }

  // ---------- Datorns hund ----------
  /** Den stora tar det hål som den lilla inte är vid. */
  private halet(i: I): 0 | 1 {
    const { v, liten, stor } = this.r, L = v.hundar[liten], S = v.hundar[stor];
    const hennes = this.plugg >= 0 ? this.plugg : this.inne ? +(this.x > L.x) : v.ensam === stor ? +(S.x > LADAN.x) : v.ensam === liten && L.z < -37 ? +(L.x < LADAN.x) : 1;
    return (i === stor ? hennes : 1 - hennes) as 0 | 1;
  }
  mal(i: I): Mal | null {
    const { v, liten, stor } = this.r, L = v.hundar[liten], min = i === liten;
    // Efter den, när den har snott kortet.
    if (this.del === 0 && this.bar) return { x: this.x + (min ? -0.4 : 1.1), z: Math.max(this.z, -38.5) + 2, nara: 0.5 };
    if (this.del === 0) return min ? { x: KORT.x + 1.4, z: KORT.z + 0.6, nara: 0.6 } : { x: KORT.x + 3, z: KORT.z + 0.4, nara: 0.8 };
    if (this.del === 1) {
      const n = this.halet(i), redo = v.ensam !== liten || this.inne || avst(L, HAL[1 - n], LADAN.fram + 0.6) < 2.6;
      return { x: HAL[n], z: LADAN.fram + (min ? 0.75 : 0.85), nara: 0.35, gor: !min && redo ? 'hall' : undefined };
    }
    if (this.del === 2) {
      if (min) return { x: klam(L.x, MATTAN.x - 3.5, MATTAN.x + 3.5), z: klam(L.z, MATTAN.z - 2, MATTAN.z + 2), nara: 0.2 };
      const [x, z] = VECK[this.veck >= 0 ? this.veck : this.valj(-1)];
      return { x: blanda(x, MATTAN.x, 0.06), z: blanda(z, MATTAN.z, 0.06), nara: 0.35 };
    }
    if (this.del === 3) return i === stor ? { x: LYFTPLATS[0], z: LYFTPLATS[1], nara: 0.5, gor: this.lage === 'hungrig' || this.lage === 'byter' ? 'hall' : undefined } : { x: KORTPLATS[0] + 0.7, z: KORTPLATS[1] + 0.8, nara: 0.4 };
    return null;
  }
  /** Den lilla kryper dit musen är: in genom hålet, längs lådan och under mattan. */
  kompis(i: I, s: Styrning): Styrning | null {
    const { v, liten, stor } = this.r, h = v.hundar[i], S = v.hundar[stor];
    if (i !== liten || this.r.bagar.pa[liten]) return null;
    const till = (x: number, z: number) => { const l = Math.hypot(x - h.x, z - h.z) || 1; s.x = (x - h.x) / l; s.z = (z - h.z) / l; return s; };
    if (this.del === 1) {
      const n = this.halet(i);
      // Är den ute igen kryper han också ut, så att han kan komma in bakom den.
      if (this.inne && this.plugg >= 0 && this.lage !== 'inne') { s.x = klam((HAL[1 - this.plugg] - h.x) * 3, -0.7, 0.7); s.z = 1; return s; }
      if (this.inne) { s.x = Math.sign(this.x - h.x); return s; }
      if (this.lage !== 'inne') return null;
      if (this.plugg < 0 || this.plugg === n || Math.abs(h.x - HAL[n]) > 0.5 || h.z > LADAN.fram + 1.3) return null;
      s.x = klam((HAL[n] - h.x) * 3, -0.4, 0.4);
      s.z = -1;
      return s;
    }
    if (!this.under) return null;
    if (this.del > 2) return till(HUNGRIG[0] + 1.5, h.z);
    // Spelar någon den stora väntar han vid kanten tills hon är med.
    if (v.ensam === stor && this.lage === 'under' && avst(S, MATTAN.x, MATTAN.z) > 8) return s;
    return till(...(this.lage === 'springer' ? this.vilar : ([this.x, this.z] as P2)));
  }
}
