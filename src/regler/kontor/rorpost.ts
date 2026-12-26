import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, blanda, DT, HUND, klam, lugnet, mjuk, PI, vrid, type Del, type I, type P3, type Rum, type Glid } from './grund';

const T = INST.kontor.rorpost;
/** Arkivlådorna är en hög mur tvärs över. Ovanpå den sitter fläkten som suger i rörposten. */
export const MUR = { z: -175.2, d: 2.4, h: 3.5 } as const;
/** Spaken som öppnar luckan, tratten där den lilla sugs upp, ratten ovanpå muren och tratten där den stora fastnar. */
export const SPAKEN = { x: 5.2, z: -171.4 } as const, LILLA = { x: 2.6, z: -171.5, y: 1.4 } as const, RATT = { x: 0.7, z: -175.2, y: MUR.h + 0.34, r: 0.98 } as const, STORA = { x: -2.4, z: -171.2, y: 2.15 } as const;
/** Det korta röret upp på muren, och de två långa som går runt över kaffet och tillbaka: den lillas och den storas. */
export const RORTILL: readonly P3[] = [[LILLA.x, LILLA.y, LILLA.z], [LILLA.x, 3.6, LILLA.z - 0.1], [LILLA.x, 5.3, -172.2], [2.6, 6.1, -173.5], [2.35, 5.7, -174.7]];
export const RORLILLA: readonly P3[] = [[RATT.x, 5.4, RATT.z], [RATT.x, 7.4, -174.6], [-1.6, 9.4, -172.6], [-6.5, 10.2, -171.6], [-9.8, 10.6, -167], [-9.9, 11.6, -160], [-6.8, 13.2, -154.8], [0, 14.6, -153], [6.8, 13.2, -154.8], [10.1, 11, -160], [10.4, 10, -166], [10.4, 9.3, -172], [10, 7.9, -176.6], [8.7, 5.5, -179.6], [6, 3.9, -180.6], [3.7, 3.3, -180.4], [2.7, 1.9, -179.8]];
export const RORSTORA: readonly P3[] = [[STORA.x, STORA.y, STORA.z], [STORA.x, 5, STORA.z], [-3.7, 7, -171.9], [-7.4, 7.8, -170.9], [-10, 8.2, -166], [-10.2, 9, -160], [-7.5, 10.8, -155.8], [0, 12.2, -154.4], [7.3, 10.8, -156], [9.9, 8.8, -160.5], [9.6, 7.9, -166], [7.8, 7.5, -171], [4.8, 7.2, -175], [3.6, 6.9, -178.2], [0.8, 6, -180.2], [-1.8, 4.6, -180.3], [-2.6, 3.2, -179.9], [-2.6, 2.1, -179.7]];
/** Punkter med lika långt emellan längs en mjuk linje genom rörets hörn. */
export function langs(p: readonly P3[], antal: number): P3[] {
  const fin: P3[] = [], n = p.length - 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < 24; j++) {
    const t = j / 24, [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(n, i + 2)]];
    fin.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)) as P3);
  }
  fin.push([...p[n]] as P3);
  const l = [0];
  for (let i = 1; i < fin.length; i++) l.push(l[i - 1] + Math.hypot(...([0, 1, 2].map((k) => fin[i][k] - fin[i - 1][k]) as P3)));
  let q = 0;
  return Array.from({ length: antal }, (_, i) => {
    const s = (l[l.length - 1] * i) / (antal - 1);
    while (q < l.length - 2 && l[q + 1] < s) q++;
    const f = klam((s - l[q]) / (l[q + 1] - l[q] || 1), 0, 1);
    return [0, 1, 2].map((k) => blanda(fin[q][k], fin[q + 1][k], f)) as P3;
  });
}
const N = 160, VAGEN = [langs(RORLILLA, N), langs(RORSTORA, N), langs(RORTILL, 40)] as const;
/**
 * Luckorna som sitter tvärs över rören: hur långt fram, i vems rör, och vem som öppnar den.
 * Linan till luckan hänger i vännens rör. Den som åker där tar tag i den i farten. De öppnar varannan gång, så ingen bara åker med.
 */
export const VAXLAR = [{ vid: 0.26, stors: true }, { vid: 0.42, stors: false }, { vid: 0.58, stors: true }, { vid: 0.74, stors: false }] as const;
/** Var i röret man är, från 0 till 1. */
const iroret = (v: readonly P3[], s: number): P3 => { const q = klam(s, 0, 1) * (v.length - 1), i = Math.min(v.length - 2, Math.floor(q)); return [0, 1, 2].map((k) => blanda(v[i][k], v[i + 1][k], q - i)) as P3; };

/**
 * Rörposten: den stora håller i spaken, och då öppnas luckan så att den lilla sugs upp till fläkten på muren. Den stora är för stor och fastnar med baken utanför.
 * Den lilla springer på ratten så att suget växer, och den stora sprattlar när mätaren är på grönt. Tre gånger, och sedan åker de i var sitt rör runt hela rummet.
 * På vägen sitter två luckor i vars ett rör, och de går bara att öppna från vännens. Är den stängd studsar båda tillbaka en bit med luften och kommer strax igen.
 */
export class Rorposten implements Del {
  /** Hur öppen luckan är, hur starkt suget är och hur långt in i röret den stora har kommit, från 0 till 3. */
  lucka = 0;
  sug = 0;
  loss = 0;
  missar = 0;
  /** Hur långt ratten har snurrat, i radianer, och hur fort den går. */
  varv = 0;
  fart = 0;
  /** Hur länge det pyser ur ventilen. */
  pyser = 0;
  /** Hur nära det är att ventilen öppnar. */
  over = 0;
  /** Sekunder kvar av ett sprattel. */
  readonly sprattel: [number, number] = [0, 0];
  readonly plats: ['' | 'upp' | 'ratten' | 'fast' | 'roret', '' | 'upp' | 'ratten' | 'fast' | 'roret'] = ['', ''];
  readonly farden: [number, number] = [-1, -1];
  /** Nästa lucka på färden, hur öppen var och en är, och sekunder kvar innan den slår igen. */
  vaxel = 0;
  readonly oppen: number[] = VAXLAR.map(() => 0);
  private glugg = 0;
  /** Luftens fart i rören: 1 är framåt. Sekunder kvar av en studs bakåt. */
  private vind = 1;
  private studsar = 0;
  klar: boolean;
  private springer = false;
  private sprattlar = false;
  private vantar = 0;
  constructor(private r: Rum) { this.klar = r.bygg.lost('bubblorna'); }
  private get lugn() { return lugnet(this.missar, T.lugnare); }
  get gron() { return this.sug >= T.topp && this.pyser <= 0; }
  grepp() { return this.klar || this.plats[this.r.liten] ? [] : [{ id: 'spaken', x: SPAKEN.x, z: SPAKEN.z, r: 0.2 }]; }

  styr(h: HundLage, i: I, s: Styrning): boolean {
    const p = this.plats[i], { liten } = this.r;
    if (!p) return false;
    if (s.formaga > 0) this.tryck(h, i);
    this.sprattel[i] = Math.max(0, this.sprattel[i] - DT);
    const lage = (x: number, y: number, z: number, vx = 0, vz = 0) => Object.assign(h, { x, y, z, vx, vz, vy: 0, paMarken: p === 'ratten', knuffar: false, fast: '', ombord: p === 'ratten' ? 'ratten' : 'roret' });
    if (p === 'ratten') {
      this.springer = Math.hypot(s.x, s.z) > 0.35;
      lage(RATT.x, RATT.y, RATT.z + 0.62, this.fart * 6);
      h.vinkel += vrid(h.vinkel, PI / 2) * Math.min(1, DT * 9);
    } else if (p === 'fast') lage(STORA.x, 0.72 + this.loss * 0.28 + Math.max(0, Math.sin(this.sprattel[i] * 22)) * 0.1 + this.sug * 0.08, STORA.z);
    else {
      // I röret. Den första biten går fort, sedan är farten jämn, och sist bromsar luften.
      const kort = p === 'upp', t = (this.farden[i] = klam(this.farden[i] + (kort ? DT / T.upp : (DT * this.vind) / T.fard), 0, 1)), v = kort ? VAGEN[2] : VAGEN[i === liten ? 0 : 1], [x, y, z] = iroret(v, kort ? mjuk(t) : t), gx = h.x, gz = h.z;
      lage(x, y - (i === liten ? 0.4 : 0.6), z, (x - gx) / DT, (z - gz) / DT);
      // Studsar de bakåt gör de det med nosen före, som de kom.
      if ((kort || this.vind > 0.2) && Math.hypot(h.vx, h.vz) > 1) h.vinkel += vrid(h.vinkel, Math.atan2(h.vx, h.vz)) * Math.min(1, DT * 7);
      h.snurr = kort ? 0 : 2 * PI * mjuk(1 - this.sprattel[i] / T.snurr);
      if (t >= 1) this.ut(h, i, kort);
    }
    return true;
  }
  /** Hunden som öppnar nästa lucka när linan är inom räckhåll, annars −1. */
  get oppnar(): -1 | I {
    const q = VAXLAR[this.vaxel], s = this.farden[0];
    return this.plats[0] === 'roret' && q && s > q.vid - T.lucka.nar / T.fard && this.studsar <= 0 ? (q.stors ? this.r.liten : this.r.stor) : -1;
  }
  /** Var luckan sitter. */
  static lucka(n: number): P3 { return iroret(VAGEN[VAXLAR[n].stors ? 1 : 0], VAXLAR[n].vid); }
  /** Luckorna på färden. Den som drar för tidigt får se den slå igen, men hinner en gång till. */
  private luckorna() {
    const { bygg } = this.r, n = this.vaxel, q = VAXLAR[n], s = this.farden[0];
    this.studsar -= DT;
    this.vind += ((this.studsar > 0 ? -T.lucka.bakat : 1) - this.vind) * Math.min(1, DT * 9);
    this.glugg -= DT;
    // Den man har åkt förbi står kvar öppen.
    for (const j of VAXLAR.keys()) this.oppen[j] = klam(this.oppen[j] + (j < n || (j === n && this.glugg > 0) ? DT / 0.12 : -DT / 0.16), 0, 1);
    if (!q || s < q.vid - 0.02 || this.studsar > 0) return;
    const [x, y, z] = Rorposten.lucka(n);
    if (this.glugg > 0 || this.missar >= T.lucka.sjalv) {
      this.vaxel++;
      this.glugg = 0;
      bygg.hand('kontor:luckforbi', x, y, z, q.stors ? this.r.stor : this.r.liten);
      return bygg.framsteg();
    }
    this.studsar = T.lucka.studs;
    this.vind = -T.lucka.bakat;
    this.missar++;
    bygg.hand('kontor:luckduns', x, y, z, q.stors ? this.r.stor : this.r.liten);
  }
  /** Knappen: den stora sprattlar, och i röret drar man i linan till vännens lucka eller snurrar ett varv. */
  private tryck(h: HundLage, i: I) {
    if (this.oppnar === i) {
      if (this.glugg > 0) return;
      this.glugg = T.lucka.haller * this.lugn;
      return this.r.bygg.hand('kontor:luckoppen', ...Rorposten.lucka(this.vaxel), i);
    }
    if (this.sprattel[i] > 0) return;
    if (this.plats[i] === 'fast') (this.sprattel[i] = 0.3), (this.sprattlar = true);
    else if (this.plats[i] === 'roret' && this.farden[i] < 0.86) (this.sprattel[i] = T.snurr), this.r.bygg.hand('kontor:kapselsnurr', h.x, h.y, h.z, i);
  }
  private ut(h: HundLage, i: I, kort: boolean) {
    const { bygg, bagar } = this.r;
    this.farden[i] = -1;
    this.plats[i] = '';
    Object.assign(h, { ombord: '', snurr: 0 });
    bygg.hand('kontor:plopp', h.x, h.y + 0.5, h.z, i);
    bagar.starta(i, kort ? [RATT.x, RATT.y, RATT.z + 0.62] : [h.x, 0, h.z - 0.35], kort ? 0.3 : 0.22, kort ? 0.05 : 0.02, { vinkel: kort ? PI / 2 : PI, klart: () => { if (kort) this.plats[i] = 'ratten'; } });
    bygg.framsteg();
  }

  steg() {
    const { v, bygg, bagar, liten, stor } = this.r, E = v.hundar[liten], S = v.hundar[stor];
    if (this.klar) return;
    const drar = S.fast === 'spaken', uppe = this.plats[liten] !== '', gammal = this.lucka;
    // Luckan är öppen så länge någon drar, och hakar fast när den lilla har åkt upp.
    this.lucka = klam(this.lucka + (drar || uppe ? DT / 0.35 : -DT / 0.6), 0, 1);
    if (gammal < 0.1 && this.lucka >= 0.1) bygg.hand('kontor:luckan', LILLA.x, LILLA.y, LILLA.z);
    const ledig = (h: HundLage, i: I) => !h.ombord && !h.bubbla && !bagar.pa[i] && h.y < 0.5;
    if (this.lucka >= 1 && !uppe && ledig(E, liten) && avst(E, LILLA.x, LILLA.z) < 0.75) {
      this.plats[liten] = 'upp';
      this.farden[liten] = 0;
      bygg.hand('kontor:sugs', LILLA.x, 1, LILLA.z, liten);
    }
    if (this.plats[liten] === 'ratten' && !this.plats[stor] && ledig(S, stor) && avst(S, STORA.x, STORA.z) < 0.8) {
      this.plats[stor] = 'fast';
      this.loss = 0;
      bygg.hand('kontor:korkar', STORA.x, STORA.y, STORA.z, stor);
      bygg.framsteg();
    }
    if (this.plats[stor] === 'fast') this.suga();
    else {
      this.fart += ((this.plats[liten] === 'ratten' && this.springer ? 1 : 0) - this.fart) * Math.min(1, DT * 4);
      // Utan någon i tratten rinner luften bara igenom.
      this.sug = Math.max(0, Math.min(this.fart * 0.3, this.sug + DT));
    }
    this.varv += this.fart * DT * 6;
    this.springer = this.sprattlar = false;
    if (this.akt && this.plats[0] === 'roret') this.luckorna();
    if (this.farden[0] < 0 && this.farden[1] < 0 && this.akt) (this.klar = true), bygg.framsteg();
  }
  private akt = false;
  /** Den stora sitter som en propp. Suget växer när den lilla springer, men springer han för länge pyser det ut. */
  private suga() {
    const { v, bygg, liten, stor } = this.r, forr = this.gron, S = v.hundar[stor];
    this.pyser = Math.max(0, this.pyser - DT);
    this.fart += ((this.springer && this.pyser <= 0 ? 1 : 0) - this.fart) * Math.min(1, DT * 6);
    this.sug = klam(this.sug + (this.springer && this.pyser <= 0 ? DT / T.laddar[this.loss] : -DT / (T.sjunker * this.lugn)), 0, 1);
    this.over = this.sug >= 1 ? this.over + DT / (T.haller[this.loss] * this.lugn) : Math.max(0, this.over - DT * 2);
    if (!forr && this.gron) bygg.hand('kontor:spand', RATT.x, 2, MUR.z + 2);
    if (this.sprattlar && !this.gron) bygg.hand('kontor:sprattlar', S.x, 1, S.z, stor);
    if (this.sprattlar && this.gron) {
      this.loss++;
      this.sug = this.over = 0;
      this.missar = 0;
      bygg.framsteg();
      if (this.loss < 3) return bygg.hand('kontor:enbit', S.x, STORA.y, S.z, stor, this.loss);
      for (const i of HUND) (this.plats[i] = 'roret'), (this.farden[i] = 0), (this.sprattel[i] = 0);
      this.akt = true;
      bygg.hand('kontor:ploppupp', S.x, STORA.y, S.z, stor);
      bygg.hand('kontor:sugs', v.hundar[liten].x, 4.6, v.hundar[liten].z, liten);
    } else if (this.over >= 1) {
      this.over = this.sug = 0;
      this.pyser = T.pyser;
      this.missar++;
      bygg.hand('kontor:ventilen', RATT.x - 1.6, MUR.h + 1.4, MUR.z);
    }
  }
  glider(): Glid[] { return [[this, ['lucka', 'varv', 'loss', 'over']], [this.farden, ['0', '1']], [this.oppen, VAXLAR.map((_, j) => `${j}`)]]; }
  losta() { return this.klar ? ['bubblorna'] : []; }
  trampar(i: I) { return this.plats[i] === 'ratten'; }

  kompis(i: I, s: Styrning): Styrning | null {
    const p = this.plats[i], { stor } = this.r;
    if (!p) return null;
    if (p === 'ratten' && this.plats[stor] === 'fast' && this.over < 0.6) s.x = 1;
    this.vantar = p === 'fast' ? (this.gron ? this.vantar + DT : 0) : this.vantar;
    if (p === 'fast' && this.vantar > 0.25) (s.formaga = 1), (this.vantar = 0);
    // Luckan i vännens rör: dra i linan strax innan vännen är framme.
    if (this.oppnar === i && this.glugg <= 0 && this.farden[0] > VAXLAR[this.vaxel].vid - 0.38 / T.fard) s.formaga = 1;
    return s;
  }
  mal(i: I): Mal | null {
    const { v, liten } = this.r, h = v.hundar[i];
    if (this.plats[i] || this.farden[i] >= 0) return null;
    if (this.klar || this.akt) return { x: h.x, z: h.z };
    if (i === liten) return { x: LILLA.x, z: LILLA.z, nara: 0.4 };
    return this.plats[liten] ? { x: STORA.x, z: STORA.z, nara: 0.4 } : { x: SPAKEN.x - 0.9, z: SPAKEN.z + 0.6, nara: 0.5, gor: 'hall' };
  }
}
