import { INST } from '../installningar';
import { slumpen } from './degrummet';
import type { P3, Rum } from './fabriken';
import type { Styrning } from './styrning';
import { medKlocka, type Glid, type Tillagg } from './tillagg';
import type { HundLage } from './varld';

/**
 * Degmaskinen: den har fått hicka och kastar deg omkring sig. Fyra armar ska klistras fast vid var sin polkagrisstolpe.
 * Den som skäller lockar armen och den som klibbar håller fast den tills degen har stelnat. Varje arm är på sitt sätt.
 * När alla sitter fast skäller man på startknappen, och så rapar den ut allt som satt fast i magen.
 */
const F = INST.fabrik.maskin, DT = INST.steg;
/**
 * slar: dyker ner mot stolpen vid ett skall. snor: följer efter den som skällde, och lindar in sig om man springer ett varv.
 * lockas: ligger blyg intill maskinen och kommer ett skutt närmare för varje skall.
 * lyfter: hissar upp den som håller i den. Skallet skrämmer ner den mot stolpen, och släpper den som hänger precis då smäller den fast.
 */
export type Armsort = 'slar' | 'snor' | 'lockas' | 'lyfter';
export interface Armdata {
  sort: Armsort;
  /** Stolpen. */
  x: number;
  z: number;
  /** Där armen sitter på maskinen. */
  axel: P3;
}
export interface Maskindata {
  x: number;
  z: number;
  /** Magens radie: uppblåst av deg, och efter rapen. */
  mage: [stor: number, liten: number];
  /** Det som satt fast i den: jättegodis som blir kvar bakom maskinen när magen krymper. Där skymmer mössan golvet, så dit ska ingen kunna gå. */
  fastnat: [x: number, z: number, r: number][];
  /** Stöden under de två rören. De står inne i magen tills den krymper. */
  stod: [x: number, z: number, r: number][];
  armar: Armdata[];
  knapp: [x: number, z: number];
  /** Så nära vaknar den. */
  vaknar: number;
  /** Golvet där degen landar: halva bredden, närmaste kanten och den bortersta. */
  golv: [x: number, nara: number, bort: number];
  /** Numren på godiset som kommer med regnet. */
  regn: number[];
}
export interface ArmLage {
  a: Armdata;
  id: string;
  lage: 'vajar' | 'dyker' | 'foljer' | 'kladdar' | 'lyfter' | 'fast';
  t: number;
  tip: { x: number; y: number; z: number };
  /** Hur nära den är att stelna, 0–1. */
  stelnar: number;
  /** Den som lindar: hur långt runt stolpen den har kommit, i radianer. */
  varv: number;
  /** Den som lockas: hur många skutt den har tagit. De andra: hur många skall den har fått. */
  steg: number;
  /** Ett ryck, från 1 ner till 0. */
  ryck: number;
  /** Den som lyfter: sekunder kvar som den är nere vid stolpen, och hur många gånger hon inte släppte i tid. */
  kvar: number;
  missar: number;
}
export interface Degklump { fran: P3; till: [x: number, z: number]; t: number; tid: number; r: number }
export type Fas = 'sover' | 'hickar' | 'redo' | 'mullrar' | 'rapar' | 'regnar' | 'lugn';
/** Så högt upp på stolpen fastnar degen, och så många skutt behövs för att locka fram den blyga. */
export const STOLPE = 1.45, SKUTT = 4;
/** Så länge ligger en fläck kvar på golvet. */
export const FLACK = 5;
/** Så bred är den blyga armens hand, som ligger på golvet. */
const HAND = 0.6;
/** Ett och ett halvt varv, så att den syns linda sig. */
const VARVEN = Math.PI * 3;

export class Degmaskinen implements Tillagg {
  fas: Fas = 'sover';
  /** Sekunder i den här fasen. */
  t = 0;
  /** Hickan, från 1 ner till 0, och hur många gånger den har hickat. */
  hick = 0;
  antal = 0;
  /** Hur mycket magen har krympt, 0–1. */
  krympt = 0;
  /** Hur många gånger en arm har lossnat innan den stora hann ta tag. */
  missar = 0;
  /** Huven över startknappen: 0 är stängd och 1 uppfälld. Den stora håller upp den medan den lilla skäller. */
  huv = 0;
  readonly armar: ArmLage[];
  readonly klumpar: Degklump[] = [];
  private nasta = 2.2;
  private vinkel = 0;
  private stor;
  private liten;
  private hand;
  constructor(private rum: Rum, readonly d: Maskindata) {
    const klar = rum.bygg.lost('rapen');
    this.stor = rum.bygg.rund(d.x, 7, d.z, d.mage[0], 7, !klar);
    this.liten = rum.bygg.rund(d.x, 4, d.z, d.mage[1], 4, klar);
    for (const [x, z, r] of [...d.fastnat, ...d.stod]) rum.bygg.rund(x, 2.6, z, r, 2.6, true);
    this.armar = d.armar.map((a, n) => {
      rum.bygg.rund(a.x, 4.2, a.z, 0.36, 4.2, true);
      const fast = klar || rum.bygg.lost(`arm${n}`);
      return { a, id: `arm${n}`, lage: fast ? 'fast' : 'vajar', t: 0, tip: { x: a.x, y: fast ? STOLPE : 3.6, z: a.z }, stelnar: +fast, varv: fast && a.sort === 'snor' ? VARVEN : 0, steg: 0, ryck: 0, kvar: 0, missar: 0 };
    });
    this.hand = rum.bygg.rund(d.x, 1.1, d.z, HAND, 1.1, false);
    if (klar) (this.fas = 'lugn'), (this.krympt = 1), (this.t = 99);
  }
  get lugn() {
    return this.fas === 'regnar' || this.fas === 'lugn';
  }
  get redo() {
    return this.fas === 'redo';
  }
  /** Sekunder sedan rapen började. */
  get rapT() {
    return this.fas === 'rapar' ? this.t : this.fas === 'regnar' ? F.rapar + this.t : this.fas === 'lugn' ? 99 : -1;
  }
  /** När nummer j i regnet far iväg och när det landar, räknat från rapens början. */
  fall(j: number): [number, number] {
    const upp = 0.15 + (j / Math.max(1, this.d.regn.length)) * (F.rapar - 0.7);
    return [upp, upp + 1.7 + slumpen(j) * 0.7];
  }
  private byt(fas: Fas, typ: `fabrik:${string}`) {
    this.fas = fas;
    this.t = 0;
    this.rum.bygg.hand(typ, this.d.x, 3, this.d.z);
    this.rum.bygg.framsteg();
  }
  private lage(q: ArmLage, lage: ArmLage['lage'], typ?: `fabrik:${string}`) {
    q.lage = lage;
    q.t = 0;
    if (lage !== 'fast') q.stelnar = 0;
    if (typ) this.rum.bygg.hand(typ, q.tip.x, q.tip.y, q.tip.z, undefined, this.armar.indexOf(q));
  }
  /** Där en ledig arm håller till: den vajar över sin stolpe, eller ligger intill maskinen och tvekar. */
  private vila(q: ArmLage, n: number, t: number): P3 {
    const { a } = q, { x, z, mage } = this.d;
    if (a.sort === 'lockas') {
      // Från maskinens fot till stolpen, ett skutt i taget.
      const dx = a.x - x, dz = a.z - z, l = Math.hypot(dx, dz), r = mage[0] + 1.6, f = (r + ((l - r) * q.steg) / SKUTT) / l;
      return [x + dx * f, 0.62 + Math.sin(t * 2.1) * 0.08 + Math.sin(q.ryck * Math.PI) * 1.5, z + dz * f];
    }
    if (a.sort === 'lyfter') return [a.x + Math.sin(t * 1.1) * 0.25, 2.35 + Math.sin(t * 1.9) * 0.14 + Math.sin(q.ryck * Math.PI) * 1.6, a.z + 0.2];
    return [a.x + Math.sin(t * 1.15 + n * 2) * 1.2, 4.1 + Math.sin(t * 1.75 + n) * 0.5 + this.hick * 0.9, a.z + Math.cos(t * 0.95 + n) * 0.8];
  }
  private arm(q: ArmLage, n: number, t: number) {
    const { a, tip } = q, { v } = this.rum, bar = v.med('klibb'), k = v.hundar[bar], e = v.hundar[v.med('skall')], holls = k.fast === q.id;
    const mot = (x: number, y: number, z: number, f: number) => { const s = Math.min(1, DT * f); (tip.x += (x - tip.x) * s), (tip.y += (y - tip.y) * s), (tip.z += (z - tip.z) * s); };
    q.t += DT;
    q.ryck = Math.max(0, q.ryck - DT * 2.2);
    if (q.lage === 'vajar') {
      const [x, y, z] = this.vila(q, n, t);
      mot(x, y, z, a.sort === 'lockas' ? 9 : 3.4);
      q.varv *= 1 - DT * 2;
      if (a.sort === 'lockas' && q.steg > 0 && q.t > 3.4) (q.steg--, (q.t = 2.4));
      if (a.sort === 'lockas' && q.steg >= SKUTT && q.t > 0.4) this.lage(q, 'dyker');
      if (a.sort === 'lyfter' && holls) {
        q.kvar = 0;
        this.lage(q, 'lyfter', 'fabrik:lyfter');
      }
      if (a.sort === 'slar' && q.steg > 0 && q.t > 7) q.steg = 0;
    } else if (q.lage === 'dyker') {
      // Första gången missar den som slår: den drämmer i golvet bredvid stolpen och studsar upp igen.
      const miss = a.sort === 'slar' && q.steg < 2;
      mot(a.x + (miss ? 1.9 : 0), miss ? 0.55 : STOLPE, a.z + (miss ? 0.7 : 0), 13);
      if (q.t > 0.34) miss ? this.lage(q, 'vajar', 'fabrik:miss') : this.lage(q, 'kladdar', 'fabrik:splat');
    } else if (q.lage === 'foljer') {
      // Den hänger efter nosen på den som skällde, och lindar sig runt stolpen på vägen.
      const v1 = Math.atan2(e.x - a.x, e.z - a.z), nara = Math.hypot(e.x - a.x, e.z - a.z) < INST.forma.radie;
      if (nara) q.varv += Math.atan2(Math.sin(v1 - this.vinkel), Math.cos(v1 - this.vinkel));
      this.vinkel = v1;
      mot(e.x - Math.sin(e.vinkel) * 0.9, e.y + 1.15, e.z - Math.cos(e.vinkel) * 0.9, 7);
      if (Math.abs(q.varv) >= VARVEN) this.lage(q, 'kladdar', 'fabrik:snord');
      else if (q.t > 11 || (q.t > 2 && !nara)) this.lage(q, 'vajar', 'fabrik:lossnar');
    } else if (q.lage === 'kladdar') {
      mot(a.x, STOLPE, a.z, 16);
      q.stelnar = Math.max(0, q.stelnar + (holls ? DT / F.haller : -DT * 2));
      if (q.stelnar >= 1) {
        this.lage(q, 'fast', 'fabrik:fast');
        this.rum.bygg.framsteg();
      } else if (q.t > F.kladd + Math.min(INST.fabrik.mest, this.missar) * F.latt && !holls) {
        q.steg = 0;
        this.missar++;
        this.lage(q, 'vajar', 'fabrik:lossnar');
      }
    } else if (q.lage === 'lyfter') {
      if (q.kvar > 0) {
        mot(a.x + this.inat(a) * 0.95, 1.9, a.z + 0.2, 16);
        if ((q.kvar -= DT) > 0) return;
        // Hon höll kvar för länge, och den far upp med henne igen. Efter några gånger orkar den inte.
        q.kvar = 0;
        q.t = 0;
        if (++q.missar >= F.sjalv) return this.smaller(q);
        this.rum.bygg.hand('fabrik:rycker', tip.x, tip.y, tip.z);
      } else mot(a.x + Math.sin(t * 2.3) * 0.5, 3.7 + Math.sin(t * 3.1) * 0.25, a.z + 0.3, 4.5);
    }
    else mot(a.x, STOLPE, a.z, 20);
  }
  /** Åt vilket håll maskinen är från stolpen. */
  private inat(a: Armdata) {
    return a.x > this.d.x ? -1 : 1;
  }
  /** Hon släppte medan armen var nere, och den smäller fast runt stolpen som ett gummiband. */
  private smaller(q: ArmLage) {
    const { a } = q;
    q.kvar = 0;
    q.ryck = 1;
    this.rum.bygg.hand('fabrik:super', a.x, 1.5, a.z, this.rum.v.med('klibb'));
    this.lage(q, 'fast', 'fabrik:fast');
    this.rum.bygg.framsteg();
    this.rum.kasta(this.rum.v.med('klibb'), [a.x + this.inat(a) * 1.7, 0, a.z + 1.5], { hojd: 0.5, tid: 0.42 });
  }
  /** Den blyga handen ligger på golvet, så ingen springer igenom den. Hoppar den dit där någon står knuffas den undan. */
  private handen() {
    const { v, bygg } = this.rum, q = this.armar.find((k) => k.a.sort === 'lockas');
    if (!q) return;
    const ligger = q.lage === 'vajar' && q.ryck < 0.15 && this.krympt === 0;
    let fritt = ligger;
    v.hundar.forEach((h, i) => {
      const dx = h.x - q.tip.x, dz = h.z - q.tip.z, l = Math.hypot(dx, dz) || 1;
      if (!ligger || h.ombord || h.y > 1.1 || l > HAND + v.typer[i].kropp.radie - 0.03) return;
      fritt = false;
      bygg.skjuts(i as 0 | 1, (dx / l) * 4, (dz / l) * 4);
    });
    this.hand.form.setTranslation({ x: q.tip.x, y: 0.55, z: q.tip.z });
    this.hand.form.setEnabled(fritt);
  }
  /** Den som hänger i den fjärde armen. */
  styr(h: HundLage, i: 0 | 1, s: Styrning) {
    const q = this.armar.find((k) => k.lage === 'lyfter');
    if (!q || i !== this.rum.v.med('klibb')) return false;
    if (!s.hallerFormaga && q.kvar > 0) return this.smaller(q), true;
    if (!s.hallerFormaga) {
      this.lage(q, 'vajar', 'fabrik:lossnar');
      Object.assign(h, { vy: 0, paMarken: false, fast: '' });
      return false;
    }
    // Hon dras dit i en fart som går att se, även när hon tog tag långt ifrån.
    const [dx, dy, dz] = [q.tip.x - h.x, q.tip.y - 1.75 - h.y, q.tip.z + 0.25 - h.z], f = Math.min(DT * 12, 0.2 / (Math.hypot(dx, dy, dz) || 1));
    Object.assign(h, { x: h.x + dx * f, y: h.y + dy * f, z: h.z + dz * f, vx: 0, vz: 0, paMarken: false, fast: q.id, hallerFormaga: true });
    // Benen sprattlar.
    h.vy = Math.sin(this.rum.v.stegNr * 0.17) * 3;
    h.vinkel += Math.atan2(Math.sin(0.4 - h.vinkel), Math.cos(0.4 - h.vinkel)) * Math.min(1, DT * 5);
    return true;
  }
  formaga(h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb') {
    if (vad !== 'skall') return;
    const { bygg } = this.rum, [kx, kz] = this.d.knapp;
    if (this.redo && Math.hypot(h.x - kx, h.z - kz) < INST.forma.radie) return this.huv > 0.6 ? this.byt('mullrar', 'fabrik:mullrar') : bygg.hand('fabrik:skramlar', kx, 1.2, kz);
    if (this.fas !== 'hickar') return;
    // Bara den närmaste armen bryr sig om skallet.
    const nara = this.armar.filter((q) => q.lage !== 'fast' && q.lage !== 'kladdar' && q.lage !== 'dyker').map((q) => ({ q, l: Math.min(Math.hypot(h.x - q.a.x, h.z - q.a.z), q.a.sort === 'lockas' ? Math.hypot(h.x - q.tip.x, h.z - q.tip.z) : 99) })).sort((a, b) => a.l - b.l)[0];
    if (!nara || nara.l > INST.forma.radie) return;
    const { q } = nara, { a } = q;
    bygg.framsteg();
    if (a.sort === 'slar') {
      q.steg++;
      this.lage(q, 'dyker', 'fabrik:lockar');
    }
    else if (a.sort === 'snor') {
      if (q.lage === 'foljer') return void (q.t = Math.min(q.t, 5));
      q.varv = 0;
      this.vinkel = Math.atan2(h.x - a.x, h.z - a.z);
      this.lage(q, 'foljer', 'fabrik:lockar');
    } else if (a.sort === 'lockas') {
      q.steg = Math.min(SKUTT, q.steg + 1);
      q.ryck = 1;
      this.lage(q, 'vajar', 'fabrik:lockar');
    } else if (q.lage === 'lyfter') {
      // Skallet skrämmer ner den till stolpen, med henne i. Den måste ha hunnit lyfta henne först.
      if (q.kvar > 0 || q.t < 0.5) return;
      q.kvar = F.nere + Math.min(INST.fabrik.mest, q.missar) * F.nereLatt;
      q.ryck = 1;
      bygg.hand('fabrik:lockar', q.tip.x, q.tip.y, q.tip.z, i, this.armar.indexOf(q));
    } else {
      q.ryck = 1;
      bygg.hand('fabrik:rycker', q.tip.x, q.tip.y, q.tip.z);
    }
  }
  /** En hicka: magen hoppar, och två klumpar deg far iväg. En mot någon av hundarna, en någon annanstans. */
  private hicka() {
    const { d, rum } = this, [gx, z0, z1] = d.golv, { v } = rum;
    this.hick = 1;
    this.antal++;
    rum.bygg.hand('fabrik:hick', d.x, 3.4, d.z);
    for (let k = 0; k < (this.redo ? 1 : 2); k++) {
      const nr = this.antal * 2 + k, h = v.hundar[this.antal % 2], tid = F.flyger + slumpen(nr + 5) * 0.25, sikta = k === 0 && !h.ombord && h.y < 1 && h.z < z0 && !rum.flyger((this.antal % 2) as 0 | 1);
      const x = sikta ? h.x + h.vx * tid * 0.6 : (slumpen(nr) * 2 - 1) * gx, z = sikta ? h.z + h.vz * tid * 0.6 : z0 + (z1 - z0) * slumpen(nr + 70);
      this.klumpar.push({ fran: [d.x + (k ? 0.7 : -0.7), 3.6, d.z + d.mage[0] * 0.7], till: [Math.max(-gx, Math.min(gx, x)), Math.max(z1, Math.min(z0, z))], t: 0, tid, r: 0.62 + slumpen(nr + 3) * 0.22 });
    }
  }
  steg() {
    const { d, rum } = this, { v } = rum, t = v.stegNr * DT;
    this.t += DT;
    this.hick = Math.max(0, this.hick - DT * 2.4);
    if (this.fas === 'sover' && v.hundar.some((h) => h.z < d.vaknar)) (this.fas = 'hickar'), (this.t = 0);
    this.armar.forEach((q, n) => this.arm(q, n, t));
    this.handen();
    this.huv = Math.max(0, Math.min(1, this.huv + (v.hundar[v.med('klibb')].fast === 'huven' ? 3.5 : this.fas === 'mullrar' ? 0 : -2.5) * DT));
    if (this.fas === 'hickar' || this.fas === 'redo') {
      this.nasta -= DT;
      if (this.nasta <= 0) {
        this.hicka();
        this.nasta = F.hicka * (this.redo ? 1.3 : 1);
      }
    }
    for (const q of this.klumpar) {
      const forr = q.t;
      q.t += DT;
      if (forr >= q.tid || q.t < q.tid) continue;
      rum.bygg.hand('fabrik:degplask', q.till[0], 0, q.till[1]);
      v.hundar.forEach((h, i) => {
        if (h.ombord || h.y > 1 || rum.flyger(i as 0 | 1) || Math.hypot(h.x - q.till[0], h.z - q.till[1]) > F.traff) return;
        rum.smeta(i as 0 | 1, 'deg', F.vit);
        rum.bygg.hand('fabrik:traff', h.x, h.y + 0.6, h.z, i);
      });
    }
    while (this.klumpar.length && this.klumpar[0].t > this.klumpar[0].tid + FLACK) this.klumpar.shift();
    if (this.fas === 'hickar' && this.armar.every((q) => q.lage === 'fast')) this.byt('redo', 'fabrik:redo');
    else if (this.fas === 'mullrar' && this.t > F.mullrar) this.byt('rapar', 'fabrik:rap');
    else if (this.fas === 'rapar') {
      this.krympt = Math.min(1, this.t / F.rapar);
      if (this.krympt >= 1) {
        this.stor.form.setEnabled(false);
        this.liten.form.setEnabled(true);
        this.byt('regnar', 'fabrik:regn');
      }
    } else if (this.fas === 'regnar' && this.t > F.regn) this.byt('lugn', 'fabrik:lugn');
  }
  grepp() {
    if (this.redo) return [{ id: 'huven', x: this.d.knapp[0], z: this.d.knapp[1], r: 0.4 }];
    if (this.fas !== 'hickar') return [];
    return this.armar.filter((q) => q.lage === 'kladdar' || (q.a.sort === 'lyfter' && (q.lage === 'vajar' || q.lage === 'lyfter'))).map((q) => ({ id: q.id, x: q.a.x, z: q.a.z, r: 0.3 }));
  }
  finns(vad: 'godis' | 'ben', nr: number) {
    const j = vad === 'godis' ? this.d.regn.indexOf(nr) : -1;
    return j < 0 || this.rapT > this.fall(j)[1];
  }
  runt(): [number, number, number][] {
    return [[this.d.x, this.d.z, this.d.mage[+(this.krympt >= 1)]], ...this.d.fastnat, ...this.d.stod, ...this.armar.map((q): [number, number, number] => [q.a.x, q.a.z, 0.4]), ...this.armar.filter((q) => q.a.sort === 'lockas' && q.lage === 'vajar' && this.fas !== 'lugn').map((q): [number, number, number] => [q.tip.x, q.tip.z, HAND])];
  }
  glider(): Glid[] {
    return [...medKlocka(this, ['t'], ['krympt', 'huv']), ...this.armar.flatMap((q): Glid[] => [[q.tip, ['x', 'y', 'z']], [q, ['varv', 'stelnar']]]), ...this.klumpar.map((q): Glid => [q, ['t']])];
  }
  losta() {
    return [...this.armar.filter((q) => q.lage === 'fast').map((q) => q.id), ...(this.lugn ? ['rapen'] : [])];
  }
}
