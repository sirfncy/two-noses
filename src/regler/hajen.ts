import { INST } from '../installningar';
import { dubbelt, glimtar, iTakt, medDatorn } from './samspel';
import type { Block } from './bana';
import { kortast, type H2, type Handtag, type P3, type Simning } from './simning';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, J = INST.hav.haj, PI = Math.PI, BADA: H2[] = [0, 1];
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mot = (k: number) => 1 - Math.exp(-k * DT);
const mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
const narma = (v: number, mal: number, upp: number, ner = upp) => v + klam(mal - v, -ner * DT, upp * DT);
type P2 = [x: number, z: number];

/** Så långt framför hajens mitt sitter nosen, och så lång är hela hajen. */
export const NOS = 2.3;

/** En dunge av tång att gömma sig i. Vid hall tar svansen tag i den, och då dras den för som en gardin. Vid kura får den lilla plats. */
export interface Dunge { x: number; z: number; hall: P2; kura: P2 }
/** En lur av snäckskal: ett långt rör på botten. Den lilla skäller i munnen inne hos dungen, och ljudet kommer ut som en tuta ur tratten långt därifrån. */
export interface Lur { dunge: number; mun: P2; tratt: { x: number; y: number; z: number; /** Åt vilket håll den öppnar sig. */ vrid: number }; ror: P2[] }
/** Rörets väg punkt för punkt: från munstycket ner i sanden, längs botten och upp i trattens smala ände. Bilden och kropparna läser samma väg. */
export function rorvag({ tratt: T, mun, ror }: Lur): P3[] {
  const bak = (l: number, y: number): P3 => [T.x - Math.sin(T.vrid) * l, y, T.z - Math.cos(T.vrid) * l];
  const p: P3[] = [[mun[0], 0.05, mun[1] - 0.3], ...ror.slice(1, -1).map(([x, z]): P3 => [x, 0.05, z]), bak(1.62, 0.12), bak(1.62, 0.75), bak(1.3, T.y - 0.17)], l = p.map((q, i) => (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1], q[2] - p[i - 1][2]) : 0)), n = p.length;
  // Riktningen i varje punkt, och sedan en mjuk båge mellan dem.
  const hall = p.map((_, i) => [0, 1, 2].map((k) => (p[Math.min(n - 1, i + 1)][k] - p[Math.max(0, i - 1)][k]) / ((l[i] || 0) + (l[i + 1] || 0))));
  return [...p.slice(1).flatMap((b, j) => Array.from({ length: 12 }, (_, m) => { const t = m / 12, a = p[j], L = l[j + 1], t2 = t * t, t3 = t2 * t; return [0, 1, 2].map((k) => (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * L * hall[j][k] + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * L * hall[j + 1][k]) as P3; })), p[n - 1]];
}
/** Lurens kroppar: tratten och munstycket som stolpar, och röret som en låg list som går att gå över. */
function lurkroppar(q: Lur): Block[] {
  const { tratt: T, mun } = q, vag = rorvag(q).filter((p) => p[1] < 0.3), ut: Block[] = [{ x: T.x - Math.sin(T.vrid) * 0.35, z: T.z - Math.cos(T.vrid) * 0.35, topp: T.y + 0.95, h: T.y + 1.5, b: 1.8, d: 1.8, typ: 'hylla', rund: true }, { x: mun[0], z: mun[1], topp: 0.78, h: 1.3, b: 0.8, d: 0.8, typ: 'hylla', rund: true }];
  for (let i = 0; i < vag.length - 1; i += 4) { const a = vag[i], b = vag[Math.min(vag.length - 1, i + 4)], dx = b[0] - a[0], dz = b[2] - a[2]; ut.push({ x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, topp: 0.18, h: 0.6, b: Math.hypot(dx, dz) + 0.1, d: 0.3, typ: 'hylla', vrid: -Math.atan2(dz, dx) }); }
  return ut;
}
/** Ett hinder i jakten: en rad stenar med en öppning i mitten. gren är sidan där en gren sitter fastkilad över öppningen, och fisk sidan där en liten blåsfisk vilar. */
export interface Hinder { z: number; halv: number; gren?: -1 | 1; fisk?: -1 | 1 }
export interface Hajplan {
  /** Där ravinen börjar, och där jakten börjar. Dit får de börja om. */
  mynning: number;
  start: number;
  dungar: Dunge[];
  lurar: Lur[];
  hinder: Hinder[];
  /** Den smala springan mellan två stenar i klippan, och hur bred den är åt varje håll. */
  springa: { z: number; halv: number };
}

/** Grenen: sekunder som någon har dragit, om den har lossnat, och sekunder sedan den lossnade och sedan den slog hajen på nosen. */
export interface Grenlage { h: Hinder; drag: number; los: boolean; tid: number; smack: number; kropp: Kroppen }
/** Blåsfisken: sekunder sedan den blåste upp sig, och sedan hajen krockade med den. Under noll har det inte hänt. */
export interface Fisklage { h: Hinder; laddad: number; blast: number; bonk: number; kropp: Kroppen }

/**
 * smyger: hajen simmar fram och tillbaka och nosar efter pärlornas sken. hugger: den har fått syn på dem och sveper dem tillbaka ett steg. jagar: jakten.
 * slukar: den har tagit någon. klams: hundarna sitter fast i springan. fast: hajen sitter fast med nosen, och hundarna är förbi.
 */
export type Hajfas = 'smyger' | 'hugger' | 'jagar' | 'slukar' | 'klams' | 'fast';

/** Ett ställe på hajens rond. Där den vilar tittar den mot något, och nosar den luktar den på det. */
interface Stopp { x: number; z: number; fart: number; vila?: number; mot?: P2; nosar?: boolean; /** Den har nosen i den här tratten, och ser ingenting. */ lur?: number; /** Den tittar på tratten men tror inte på den. */ misstror?: boolean; /** Den väntar tills någon är inne i ravinen. */ vantar?: boolean }

/** Hajen i ravinen. Allt den gör beror bara på var hundarna är och hur lång tid som har gått, så samma spel ger alltid samma haj. */
export class Hajen {
  fas: Hajfas = 'smyger';
  /** Sekunder i den här fasen. */
  tid = 0;
  /** Mitten av huvudet, åt vilket håll nosen pekar (som en hunds vinkel), hur mycket den pekar uppåt, farten och hur öppen munnen är. */
  x: number;
  y = 2.2;
  z: number;
  kurs = 0;
  lutning = 0;
  fart = 0;
  gap = 0;
  /** Dungen som hundarna är vid eller på väg till, och hur tät varje dunge är. */
  dunge = 0;
  readonly tat: number[];
  /** Sekunder sedan någon skällde i varje lur, och luren som hajen är på väg till. */
  readonly ljud: number[];
  lockad = -1;
  /** Den har redan genomskådat den sista luren en gång. */
  private genomskadat = false;
  /** Utfallet i jaktens början: -1 när det är över, 0 medan den siktar och 1 när den rusar. `spar` är linjen den tar. */
  utfall = -1;
  spar = 0;
  /** Hajen står och luktar, och hur säker den är på att den ser någon. */
  nosar = false;
  syn = 0;
  /** Hur många gånger den har sett dem och tagit dem. Då blir den lite långsammare, utan att det märks. */
  sedda = 0;
  /** Hur många gånger varje lur har tutat. Hann de inte förbi förra gången har den nosen där längre nästa gång. */
  private tutat = [0, 0, 0];
  tagna = 0;
  /** Hunden som den är ute efter, eller har i magen. */
  bytet: H2 = 0;
  readonly grenar: Grenlage[];
  readonly fiskar: Fisklage[];
  /** Hajen har slagit i något och är yr, i sekunder till. */
  yr = 0;
  /** Simtag i takt: hur många i rad, och sekunder sedan det senaste. */
  takt = 0;
  taktTid = 9;
  /** Sparkar i takt i springan, och sekunder sedan varje hund sparkade. */
  sparkar = 0;
  readonly sparkTid: [number, number] = [9, 9];

  private rond: Stopp[] = [];
  private led = 0;
  private vilat = 0;
  private benet = 0;
  /** Så länge till kan hajen inte se något, och så länge har den varit alldeles vid dungen, i sekunder. */
  private nad = 0;
  private nara = 0;
  private fran: P3[] = [[0, 0, 0], [0, 0, 0]];
  private hem: P2[] = [[0, 0], [0, 0]];
  private start: [number, number, number] = [0, 0, 0];
  private rum = 0;
  private back = 1.2;
  private antal: [number, number] = [0, 0];

  constructor(readonly p: Hajplan, private v: Varld, private bygg: Byggare, private simning: Simning) {
    this.x = 1.2;
    this.z = p.dungar[0].z - 33;
    this.tat = p.dungar.map(() => 0);
    this.ljud = p.lurar.map(() => 99);
    const port = (h: Hinder) => bygg.block({ x: 0, z: h.z, topp: 3.2, h: 3.6, b: 2 * h.halv + 0.6, d: 0.8, typ: 'port' });
    this.grenar = p.hinder.filter((h) => h.gren).map((h) => ({ h, drag: 0, los: false, tid: 0, smack: -1, kropp: port(h) }));
    this.fiskar = p.hinder.filter((h) => h.fisk).map((h) => { const kropp = port({ ...h, z: h.z - 0.4 }); kropp.form.setEnabled(false); return { h, laddad: 0, blast: -1, bonk: -1, kropp }; });
    for (const b of p.lurar.flatMap(lurkroppar)) bygg.block(b);
    // Springan är för trång för en ensam hund, och sedan sitter hajens nos i den.
    bygg.block({ x: 0, z: p.springa.z - 0.5, topp: 6.4, h: 7, b: 2 * p.springa.halv + 0.8, d: 1, typ: 'port' });
    // Hajen fnyser ut vatten genom springan när den sitter fast. Ingen simmar tillbaka förbi den, för där kommer man inte ut igen.
    simning.vatten.push((h, i) => {
      const in_ = h.z - (p.springa.z - J.fnyser.fran);
      return !this.klar || this.tid <= J.ut.tittar || in_ <= 0 || in_ > 14 ? null : [0, 0, -Math.min(J.fnyser.mest, in_ * J.fnyser.kraft) / (v.typer[i].storlek === 'stor' && simning.sim[i].botten ? 0.12 : 1)];
    });
    if (bygg.lost('hajen')) this.byt('fast', 99), this.iSpringan(1);
    else this.borjaRond(this.ronder(0));
  }

  private byt(fas: Hajfas, tid = 0) {
    this.fas = fas;
    this.tid = tid;
  }
  private hand(typ: `hav:${string}` | 'bubbla', x: number, y: number, z: number, hund?: number, nr?: number) {
    this.bygg.hand(typ, x, y, z, hund, nr);
  }
  get klar() {
    return this.fas === 'fast';
  }
  /** Nosens plats i världen. */
  get nos(): P3 {
    return [this.x + Math.sin(this.kurs) * NOS, this.y + Math.sin(this.lutning) * NOS * 0.8, this.z + Math.cos(this.kurs) * NOS];
  }
  /** Har båda kommit vidare från en dunge? */
  forbi(n: number) {
    return (this.fas !== 'smyger' && this.fas !== 'hugger') || this.v.hundar.every((h) => h.z < this.p.dungar[n].z - 2.6);
  }

  // ---------- Varje steg ----------
  steg() {
    this.tid += DT;
    this.taktTid += DT;
    this.nad -= DT;
    this.sparkTid[0] += DT;
    this.sparkTid[1] += DT;
    for (let i = 0; i < this.ljud.length; i++) this.ljud[i] += DT;
    const { hundar } = this.v, z = (hundar[0].z + hundar[1].z) / 2, nere = !this.klar && z < this.p.mynning + 2;
    // Nere i ravinen är vattnet tungt: där kommer ingen högre upp än en bit över botten.
    this.simning.tak = nere ? J.tak : INST.hav.tak;
    this.simning.framat = this.fas === 'jagar';
    this.dungarna(z);
    if (this.fas === 'smyger') this.smyg();
    else if (this.fas === 'hugger') this.hugg();
    else if (this.fas === 'jagar') this.jaga();
    else if (this.fas === 'slukar') this.sluka();
    else if (this.fas === 'klams') this.klam();
    else this.sitterFast();
  }
  private dungarna(z: number) {
    const { dungar } = this.p, stor = this.v.hundar[this.v.med('klibb')];
    this.dunge = 0;
    for (let n = 1; n < dungar.length; n++) if (z < (dungar[n - 1].z + dungar[n].z) / 2) this.dunge = n;
    this.nara = Math.hypot(this.x - dungar[this.dunge].x, this.z - dungar[this.dunge].z) < 8 ? this.nara + DT : 0;
    dungar.forEach((_, n) => {
      const drar = stor.fast === `tang${n}`, fore = this.tat[n];
      this.tat[n] = narma(fore, drar ? 1 : 0, 1 / J.tat, 1 / (J.oppnas + J.vanare.tang * this.vana));
      if (drar && fore < 0.01) this.hand('hav:gardin', dungar[n].x, 1.5, dungar[n].z, undefined, n);
    });
  }
  /** Från den tredje gången den har sett dem hjälper tången till mer för varje gång: den står tät lite längre, och man är gömd lite längre ut. */
  private get vana() {
    return klam((this.sedda - 2) / 5);
  }
  /** Syns hunden inte? Den som håller i gardinen är alltid gömd. */
  gomd(i: H2) {
    const h = this.v.hundar[i];
    return this.p.dungar.some((d, n) => this.tat[n] > 0.7 && (h.fast === `tang${n}` || Math.hypot(h.x - d.x, h.z - d.z) < J.inne + J.vanare.inne * this.vana));
  }
  /** Ser hajen hunden just nu? */
  private ser(i: H2) {
    if (this.nad > 0 || this.gomd(i) || this.iTratten) return false;
    const h = this.v.hundar[i], dx = h.x - this.x, dz = h.z - this.z, l = Math.hypot(dx, dz) || 1;
    return h.z < this.p.mynning + 1 && l < J.ser && (dx * Math.sin(this.kurs) + dz * Math.cos(this.kurs)) / l > J.vinkel;
  }
  /** Har den nosen i en tratt? Då hör och ser den ingenting annat. */
  get iTratten() {
    const s = this.rond[this.led];
    return this.fas === 'smyger' && s?.lur !== undefined && this.vilat > 0;
  }

  /** Tittar den på tratten utan att tro på den? */
  get misstror() {
    return this.fas === 'smyger' && this.lockad >= 0 && this.rond.some((s) => s.misstror);
  }

  // ---------- Smyga ----------
  /** Ronden vid varje dunge. Vid den första nosar den en gång och ger sig, för där lär man sig bara att stå still. Vid den andra stannar den kvar tills något annat låter, och vid den tredje simmar den fram och tillbaka utanför. */
  private ronder(n: number, soder = false): Stopp[] {
    const { dungar } = this.p, d = dungar[n], M: P2 = [d.x, d.z];
    if (n === 0) return [{ x: 1.2, z: d.z - 32, fart: 6, vila: 0.2, mot: [0, d.z], vantar: true }, { x: 1.6, z: d.z - 11.5, fart: 7 }, { x: -0.6, z: d.z - 5.6, fart: 3.4, vila: J.fint.forst, mot: M, nosar: true }, { x: 2.8, z: d.z - 11, fart: 4.6 }, { x: 1.2, z: d.z - 24, fart: 6.4 }];
    if (n === 1) return [...(soder ? [{ x: -2.4, z: d.z + 2, fart: 6.5 }, { x: -2.6, z: d.z - 6, fart: 5 }] : [{ x: -0.6, z: d.z - 11, fart: 6.5 }]), { x: 0, z: d.z - 5.4, fart: 3.4, vila: J.nosar, mot: M, nosar: true }, { x: -2.8, z: d.z - 10, fart: 4.6 }, { x: 0.4, z: d.z - 21, fart: 6, vila: 0.5 }];
    return [...(soder ? [{ x: 1.8, z: d.z + 8, fart: 6 }] : []), { x: 3.4, z: d.z - 0.5, fart: 5.4 }, { x: 1.4, z: d.z - 11.5, fart: 5.4, vila: 0.5 }, { x: 3.4, z: d.z - 3, fart: 5.4 }, { x: 2, z: d.z + 8.5, fart: 5.4, vila: 0.3 }];
  }
  private borjaRond(r: Stopp[]) {
    this.rond = r;
    this.led = this.vilat = this.benet = 0;
  }
  /** Tutan låter: hajen glömmer allt annat och far dit. */
  private till(n: number) {
    const { tratt } = this.p.lurar[n], ut: P2 = [tratt.x + Math.sin(tratt.vrid) * (NOS + 0.35), tratt.z + Math.cos(tratt.vrid) * (NOS + 0.35)];
    this.lockad = n;
    this.syn = 0;
    const langre = J.vanare.nosar * Math.min(5, this.tutat[n]++);
    // Den tar mitten av ravinen, så att den inte simmar in i dungen.
    const via: Stopp[] = this.z < ut[1] - 5 ? [{ x: this.p.dungar[this.p.lurar[n].dunge].x > 0 ? -2.2 : 2.6, z: (this.z + ut[1]) / 2, fart: J.lockfart }] : [];
    // Den sista luren tror den inte på den första gången. Den stannar en bit ifrån, tittar, och kommer tillbaka och luktar.
    if (n === this.p.lurar.length - 1 && n > 0 && !this.genomskadat && this.sedda < 2) {
      const d = this.p.dungar[this.p.lurar[n].dunge], fran: P2 = [ut[0] + Math.sin(tratt.vrid) * 3.4, ut[1] + Math.cos(tratt.vrid) * 3.4];
      this.genomskadat = true;
      return this.borjaRond([...via, { x: fran[0], z: fran[1], fart: J.lockfart, vila: J.misstro, mot: [tratt.x, tratt.z], misstror: true }, { x: -0.9, z: d.z + 6, fart: 6, vila: J.fint.forst, mot: [d.x, d.z], nosar: true }, ...this.ronder(this.p.lurar[n].dunge)]);
    }
    this.borjaRond([...via, { x: ut[0] + Math.sin(tratt.vrid) * 2.4, z: ut[1] + Math.cos(tratt.vrid) * 2.4, fart: J.lockfart }, { x: ut[0], z: ut[1], fart: 4.5, vila: J.lockad + langre, mot: [tratt.x, tratt.z], lur: n }]);
  }
  private smyg() {
    const s = this.rond[this.led], dx = s.x - this.x, dz = s.z - this.z, l = Math.hypot(dx, dz), { hundar } = this.v;
    this.benet += DT;
    const framme = this.vilat > 0 || l < (s.vila ? 0.7 : 1.4) || this.benet > 9;
    // Den styr som en fisk: nosen vrids åt rätt håll, och kroppen följer efter i en båge.
    const hall = framme && s.mot ? Math.atan2(s.mot[0] - this.x, s.mot[1] - this.z) : Math.atan2(dx, dz), fel = kortast(hall - this.kurs), vrid = J.vridfart * (framme ? 0.8 : 1 + klam(this.fart / 10));
    if (!framme || s.mot) this.kurs = kortast(this.kurs + klam(fel, -vrid * DT, vrid * DT) * (framme ? 1 : klam(Math.abs(fel) * 4, 0.1, 1)));
    this.fart = narma(this.fart, framme && s.vila ? 0 : s.fart * (s.vila ? klam(l / 3, 0.25, 1) : 1) * (Math.abs(fel) > 1 ? 0.45 : 1), 9, 14);
    this.x += Math.sin(this.kurs) * this.fart * DT;
    this.z += Math.cos(this.kurs) * this.fart * DT;
    this.y += (J.hojd + 0.18 * Math.sin(this.tid * 1.3) - this.y) * mot(1.6);
    this.lutning += ((s.lur !== undefined && framme ? -0.08 : 0) - this.lutning) * mot(3);
    const nosade = this.nosar;
    this.nosar = !!s.nosar && this.vilat > 0;
    if (this.nosar && !nosade) this.hand('hav:nosar', ...this.nos, undefined, this.dunge);
    this.gap = narma(this.gap, this.nosar ? 0.12 : 0.05, 1);
    if (framme && s.misstror && this.vilat === 0) this.hand('hav:hmm', this.x, this.y + 1.4, this.z);
    if (framme && (s.vila || this.vilat > 0)) {
      if (s.vantar && !hundar.some((h) => h.z < this.p.mynning - 0.5)) this.vilat = DT;
      else this.vilat += DT;
    }
    if (framme && this.vilat >= (s.vila ?? 0)) this.vidare(s);
    // Den som syns för länge blir upptäckt.
    const sedd = BADA.find((i) => this.ser(i));
    this.syn = klam(this.syn + (sedd !== undefined ? DT / (J.synTid * (1 + J.lugn * this.sedda + J.vanare.blind * Math.max(0, this.sedda - 5))) : -DT * 1.4));
    // Bakom sista dungen finns det inget att gömma sig i. Där lyser pärlorna i mörkret, och får den syn på dem bakifrån börjar jakten.
    const forst = Math.min(hundar[0].z, hundar[1].z), ute = this.forbi(this.p.dungar.length - 1) && this.z > Math.max(hundar[0].z, hundar[1].z) + 6;
    if ((forst < this.p.start && this.z > forst + 4) || (this.syn >= 1 && ute)) this.borjaJaga();
    else if (this.syn >= 1) this.borjaHugga(sedd ?? 0);
  }
  private vidare(s: Stopp) {
    this.vilat = this.benet = 0;
    const ny = ++this.led >= this.rond.length || s.lur !== undefined;
    if (s.lur !== undefined || s.misstror) this.lockad = -1;
    // Är de redan vid nästa dunge vänder den dit så snart den har simmat i väg.
    if (ny || (this.led > 3 && this.dunge > 0 && this.rond[this.led]?.z > this.p.dungar[this.dunge].z - 8)) this.borjaRond(this.ronder(this.dunge, this.z > this.p.dungar[this.dunge].z));
  }
  private borjaHugga(i: H2) {
    this.byt('hugger');
    this.sedda++;
    this.syn = 0;
    this.lockad = -1;
    this.bytet = i;
    // Till dungen som båda har kommit förbi. Den som är kvar längre bak sveps aldrig framåt.
    const sist = Math.max(...this.v.hundar.map((h) => h.z)), kommit = this.p.dungar.filter((q) => sist < q.z + 3).length, d = this.p.dungar[Math.min(this.dunge, kommit) - 1], S = this.v.med('klibb');
    this.hem = d ? BADA.map((k): P2 => (k === S ? [d.hall[0] + 0.1, d.hall[1] + 1.1] : d.kura)) : [[-1, this.p.mynning + 2.4], [1, this.p.mynning + 2.4]];
    this.hand('hav:sag', this.x, this.y + 1.6, this.z);
  }
  /** Den far fram, hugger i tomma vattnet och sveper dem tillbaka dit de var nyss. Det kostar ett steg, aldrig mer. */
  private hugg() {
    const { hundar } = this.v, h = hundar[this.bytet], H = J.hugg, dx = h.x - this.x, dz = h.z - this.z, l = Math.hypot(dx, dz) || 1;
    if (this.tid < H.svep) this.kurs = kortast(this.kurs + klam(kortast(Math.atan2(dx, dz) - this.kurs), -5 * DT, 5 * DT));
    this.fart = narma(this.fart, this.tid > H.sats && this.tid < H.svep ? klam((l - NOS - 1.1) * 9, 0, 13) : 0, 80, 40);
    this.x += Math.sin(this.kurs) * this.fart * DT;
    this.z += Math.cos(this.kurs) * this.fart * DT;
    this.gap = this.tid < H.svep ? narma(this.gap, 1, 5) : narma(this.gap, 0, 14);
    if (this.tid - DT < H.svep && this.tid >= H.svep) {
      this.fran = hundar.map((q): P3 => [q.x, q.y, q.z]);
      this.hand('hav:hugger', ...this.nos);
    }
    if (this.tid < H.slut) return;
    this.nad = J.nad;
    this.byt('smyger');
    // Bort igen, och sedan en ny rond.
    this.borjaRond([{ x: 1.2, z: this.p.dungar[this.dunge].z - 21, fart: 6.5, vila: 0.4 }]);
  }

  // ---------- Jakten ----------
  private borjaJaga() {
    this.byt('jagar');
    this.lockad = -1;
    this.nosar = false;
    this.syn = 0;
    this.yr = 0;
    this.takt = 0;
    this.utfall = this.tagna < J.utfall.sats.length ? 0 : -1;
    this.spar = this.siktar();
    this.hand('hav:jakt', this.x, this.y + 1, this.z);
    this.bygg.framsteg();
  }
  /** Den som är sist jagas. Den som spelar ensam jagas alltid själv, aldrig datorns hund. */
  private sist(): H2 {
    const { hundar: [a, b], ensam } = this.v;
    return ensam ?? (a.z > b.z ? 0 : 1);
  }
  private jaga() {
    const { hundar, ensam } = this.v, G = J.jakt, i = (this.bytet = this.sist()), h = hundar[i], miss = Math.max(0, this.tagna - 1), lugn = Math.max(G.lugnast, 1 - G.lugnare * miss), lage = G.lage + G.langre * Math.min(5, miss);
    this.takten();
    this.hindren();
    if (this.fas !== 'jagar') return;
    if (this.utfall >= 0 && this.tagna < J.utfall.sats.length) return this.gorUtfall();
    this.kurs = kortast(this.kurs + kortast(PI - klam((this.x - h.x) * 0.12, -0.3, 0.3) - this.kurs) * mot(this.tid < G.andas ? 7 : 5));
    this.lutning += (0 - this.lutning) * mot(4);
    const nos = this.z - NOS, avst = nos - h.z;
    // Långt efter simmar den fortare, och tätt bakom lite långsammare. Då är den alltid nära, men den hinner bara i kapp den som stannar.
    let fart = this.tid < G.andas ? 0 : klam(G.fart + (avst - lage) * (avst > lage ? G.ikapp : G.drag), G.minst * (miss > 2 ? 0.5 : 1), G.mest) * lugn;
    if ((this.yr -= DT) > 0) fart = -this.back * klam(this.yr - 0.5);
    // Datorns hund simmar den aldrig in i, om den är sist.
    const van = ensam === null ? null : hundar[ensam ? 0 : 1];
    if (van && van.z > h.z + 0.3 && nos - van.z < 1.2) fart = Math.min(fart, 0);
    this.fart = narma(this.fart, fart, 22, 60);
    this.z -= this.fart * DT;
    const vid = this.p.hinder.some((q) => Math.abs(this.z - q.z) < 4.4), over = this.fiskar.some((q) => q.bonk >= 0 && this.z - NOS > q.h.z - 2.8);
    // Medan den skakar på huvudet efter utfallet stannar den på sin linje, så att den inte skymmer någon.
    this.x += ((vid ? klam(h.x, -0.35, 0.35) : this.yr > 0 ? this.x : klam(h.x * 0.9, -4.6, 4.6)) - this.x) * mot(vid ? 4 : 2.2);
    this.y += ((over && this.yr < 0.35 ? 4.9 : J.hojd - 0.35) - this.y) * mot(over ? 4.5 : 2.6);
    this.gap = narma(this.gap, this.tid < G.andas ? 0.85 : this.yr > 0 ? 0.25 : klam(0.95 - (avst - 0.5) * 0.12, 0.25, 0.95), 3);
    const { springa: S } = this.p, vidS = hundar.every((q) => q.z < S.z + 3.4 && Math.abs(q.x) < 3.2);
    if (vidS) return this.fastna();
    if (avst < G.tar && this.yr <= 0 && this.tid > G.andas && Math.abs(h.x - this.x) < 1.7) this.borjaSluka(i);
  }
  /** Mitt emellan hundarna, eller rakt på den som spelar ensam. */
  private siktar() {
    const { hundar: [a, b], ensam } = this.v;
    return klam(ensam === null ? (a.x + b.x) / 2 : this.v.hundar[ensam].x, -1.6, 1.6);
  }
  /** Åt vilket håll en hund ska för att komma undan utfallet: bort från linjen, och helst åt var sitt håll. */
  undan(i: H2) {
    const { hundar } = this.v, d = hundar[i].x - this.spar, van = hundar[i ? 0 : 1].x - this.spar;
    return Math.abs(d) > 0.25 ? Math.sign(d) : Math.abs(van) > 0.25 ? -Math.sign(van) : this.spar ? -Math.sign(this.spar) : i ? 1 : -1;
  }
  /** Den siktar, rusar rakt fram och hugger. Den som är vid sidan om hör bara tänderna slå ihop. */
  private gorUtfall() {
    const { hundar, ensam } = this.v, U = J.utfall, sats = U.sats[this.tagna], nos = () => this.z - NOS, sist = Math.max(hundar[0].z, hundar[1].z), avst = nos() - sist;
    this.kurs = kortast(this.kurs + kortast(PI - this.kurs) * mot(7));
    this.lutning += (0 - this.lutning) * mot(4);
    this.y += (J.hojd - 0.35 - this.y) * mot(2.6);
    this.x += (this.spar - this.x) * mot(5);
    // Den som redan är framme vid den första ryggen har klarat sig.
    if (this.utfall === 0) {
      if (hundar.some((h) => h.z < this.p.hinder[0].z + U.slut)) return void (this.utfall = -1);
      this.gap = narma(this.gap, 0.9, 3);
      this.fart = narma(this.fart, klam(J.jakt.fart + (avst - U.langst) * 5, 0, J.jakt.mest), 60);
      this.z -= this.fart * DT;
      if (this.tid < sats || avst > U.langst + 0.5) return;
      this.utfall = 1;
      this.hand('hav:rusar', ...this.nos);
      return;
    }
    this.gap = narma(this.gap, 1, 6);
    this.fart = narma(this.fart, U.fart, 110);
    this.z -= this.fart * DT;
    if (nos() - sist > U.nara) return;
    const tar = BADA.find((i) => (ensam === null || ensam === i) && Math.abs(hundar[i].x - this.x) < U.bredd && hundar[i].z > nos() - U.fram);
    if (tar !== undefined) return this.borjaSluka(tar);
    this.utfall = -1;
    this.gap = 0;
    this.fart = 3;
    this.yr = U.yr;
    this.back = U.back;
    this.hand('hav:utfall', ...this.nos);
    this.bygg.framsteg();
  }
  /** Simtagen i takt: tar de dem på samma gång skjuter båda extra fart. */
  private takten() {
    const { sim } = this.simning, nu = BADA.map((i) => { const nytt = sim[i].antal !== this.antal[i]; this.antal[i] = sim[i].antal; return nytt; });
    if (!nu[0] && !nu[1]) return;
    if (Math.max(sim[0].tag, sim[1].tag) > J.samtidigt || this.taktTid < J.samtidigt) {
      if (this.taktTid > J.samtidigt * 4) this.takt = 0;
      return;
    }
    this.takt = this.taktTid < 1.6 ? this.takt + 1 : 1;
    this.taktTid = 0;
    const { hundar } = this.v;
    for (const h of hundar) { const l = Math.hypot(h.vx, h.vz); if (h.fast) continue; h.vx += (l > 0.5 ? h.vx / l : 0) * J.takt; h.vz += (l > 0.5 ? h.vz / l : -1) * J.takt; }
    this.hand('hav:takt', (hundar[0].x + hundar[1].x) / 2, 1.2, (hundar[0].z + hundar[1].z) / 2, undefined, Math.min(7, this.takt));
  }
  private get pigg() {
    return J.piggare[this.tagna] ?? 1;
  }
  private hindren() {
    const { hundar } = this.v, stor = hundar[this.v.med('klibb')], nos = this.z - NOS;
    this.grenar.forEach((q, n) => {
      if (!q.los) {
        const drar = stor.fast === `gren${n}`;
        if (drar && q.drag === 0) this.hand('hav:knakar', 0, 1.4, q.h.z, undefined, n);
        q.drag = drar ? q.drag + DT : Math.max(0, q.drag - 2 * DT);
        if (q.drag < J.ryck[n % J.ryck.length] * Math.max(0.4, 1 - 0.15 * Math.max(0, this.tagna - 1))) return;
        q.los = true;
        q.tid = 0;
        q.kropp.form.setEnabled(false);
        this.hand('hav:gren', q.h.gren! * q.h.halv, 1.5, q.h.z, undefined, n);
        this.bygg.framsteg();
        return;
      }
      q.tid += DT;
      if (q.smack >= 0) q.smack += DT;
      // Grenen svänger tillbaka av sig själv, och då är det hajen som är där.
      else if (nos < q.h.z + 1.1 && hundar.every((h) => h.z < q.h.z)) (q.smack = 0), (this.yr = J.smack * this.pigg), (this.back = 1.2), this.hand('hav:smack', 0, 2, q.h.z + 1);
    });
    this.fiskar.forEach((q, n) => {
      q.laddad -= DT;
      const forbi = hundar.every((h) => h.z < q.h.z - 1.5);
      if (q.blast < 0) {
        if (q.laddad <= 0 || !forbi) return;
        q.blast = 0;
        q.kropp.form.setEnabled(true);
        this.hand('hav:blaser', 0, 1.6, q.h.z, undefined, n);
        this.bygg.framsteg();
        return;
      }
      q.blast += DT;
      if (q.bonk >= 0) q.bonk += DT;
      else if (nos < q.h.z + 1.35) (q.bonk = 0), (this.yr = J.bonk * this.pigg), (this.back = 1.2), this.hand('hav:bonk', 0, 2, q.h.z + 1);
    });
  }

  // ---------- Den tar någon ----------
  private borjaSluka(i: H2) {
    this.byt('slukar');
    this.bytet = i;
    this.tagna++;
    this.takt = 0;
    this.fran = this.v.hundar.map((h): P3 => [h.x, h.y, h.z]);
    this.start = [this.x, this.y, this.z];
    this.rum = this.rummet();
    this.gap = 1;
    this.hand('hav:sluk', ...this.nos, i);
  }
  /** Där hajen kan vända sig utan att slå i en rygg: mitt emellan den bakom och den framför. Den fångar alltid någon söderifrån, så sitter den i en öppning backar den ut. */
  private rummet() {
    const M = 4.3, ryggar = [...this.p.hinder.map((q) => q.z), this.p.springa.z], fram = ryggar.findIndex((z) => z < this.z + 1.6), soder = fram > 0 ? ryggar[fram - 1] - M : 1e9, norr = (ryggar[fram] ?? -1e9) + M;
    return soder < norr ? (soder + norr) / 2 : klam(this.z, norr, soder);
  }
  /** Ner i magen, en grimas, en jättelik rap, och så är alla tillbaka där jakten började. */
  private sluka() {
    const S = J.slukar, t = this.tid, fore = t - DT, vid = (s: number) => fore < s && t >= s;
    this.fart = 0;
    if (t < S.om) {
      // Den vänder sig mot oss medan den smakar, och rapar rakt ut.
      this.gap = t < S.svalj ? 1 : t < S.rapar ? narma(this.gap, 0, 9) : narma(this.gap, 1, 12);
      const v = mjuk((t - S.svalj) / (S.rapar - S.svalj - 0.1));
      this.kurs = kortast(PI + v * (PI - 0.3) * (this.x > 0 ? -1 : 1));
      this.lutning = 0.42 * v;
      this.y = this.start[1] + 0.5 * v;
      const u = mjuk((t - 0.12) / (S.svalj + 0.35));
      this.x = this.start[0] * (1 - u);
      this.z = this.start[2] + (this.rum - this.start[2]) * u;
    }
    for (const i of BADA) if (vid(this.svald(i))) this.hand('hav:gulp', ...this.nos, i);
    if (vid(S.grimas)) this.hand('hav:kurrar', this.x, this.y, this.z);
    if (vid(S.rapar)) this.hand('hav:rapar', ...this.nos, this.bytet);
    if (vid(S.om)) this.omstart();
    if (t < S.klar) return;
    this.v.hundar.forEach((h, i) => { h.bubbla = 0; this.hand('bubbla', h.x, h.y + 0.5, h.z, i); });
    this.borjaJaga();
  }
  /** Allt på jaktens väg blir som det var från början. */
  private omstart() {
    for (const q of this.grenar) Object.assign(q, { drag: 0, los: false, tid: 0, smack: -1 }), q.kropp.form.setEnabled(true);
    for (const q of this.fiskar) Object.assign(q, { laddad: 0, blast: -1, bonk: -1 }), q.kropp.form.setEnabled(false);
    this.sparkar = 0;
    this.x = 0;
    this.y = J.hojd;
    this.z = this.p.start - 1.5 + NOS + J.jakt.start;
    this.kurs = PI;
    this.lutning = 0;
    this.gap = 0.1;
  }

  // ---------- Springan ----------
  /** Båda försöker komma igenom på samma gång, och då sitter de fast. */
  private fastna() {
    this.byt('klams');
    this.sparkar = 0;
    this.sparkTid[0] = this.sparkTid[1] = 9;
    this.fran = this.v.hundar.map((h): P3 => [h.x, h.y, h.z]);
    this.start = [this.x, this.y, this.z];
    this.hand('hav:klams', 0, 1.4, this.p.springa.z);
  }
  /** Så länge har de på sig i springan. Längre för varje gång den har tagit dem. */
  get klamTid() {
    return J.klams.tid + J.klams.mer * this.tagna;
  }
  /** Så många sparkar tillsammans behövs, och så nära varandra ska de komma. Efter andra missen blir båda snällare för varje gång, tills det går. */
  get kravs() {
    return Math.max(1, J.klams.sparkar - Math.floor(this.tagna / 3));
  }
  get samtidigt() {
    return Math.min(2, J.klams.samtidigt + J.klams.langre * Math.max(0, this.tagna - 1));
  }
  /** Den trycker på i stötar, en i varje takt, och då blänker det i tänderna. */
  get slag() {
    return iTakt(this.tid, J.klams.takt);
  }
  /** Sekunder kvar som den far bakåt, när de sparkade på en gång. */
  private bakat = 0;
  private klam() {
    const S = this.p.springa, f = klam(this.tid / this.klamTid), fram = S.z + NOS + 0.9;
    // Hajen kommer närmare och närmare, med gapet öppet.
    const mal = Math.max(fram, Math.min(this.start[2], S.z + NOS + 7.5) + (fram - Math.min(this.start[2], S.z + NOS + 7.5)) * (1 - (1 - f) ** 1.6));
    const fore = this.z;
    if (glimtar(this.tid, J.klams.takt) && this.tid > J.klams.in) this.bygg.hand('glimt', this.x * 0.5, this.y + 0.1, this.z - NOS);
    this.bakat -= DT;
    this.z += this.bakat > 0 ? J.klams.stot[1] * (this.bakat / J.klams.stot[0]) * DT : klam(mal - this.z, -7 * DT, 0);
    this.fart = (fore - this.z) / DT;
    this.x += (0 - this.x) * mot(3);
    // Den kommer lite uppifrån, så att gapet syns över hundarna.
    this.y += (J.hojd + 0.75 - this.y) * mot(2.6);
    this.lutning += (-0.12 - this.lutning) * mot(3);
    this.kurs = kortast(this.kurs + kortast(PI - this.kurs) * mot(5));
    this.gap = narma(this.gap, 0.35 + 0.65 * f, 1.5);
    if (this.sparkar >= this.kravs) {
      this.byt('fast');
      this.fran = this.v.hundar.map((h): P3 => [h.x, h.y, h.z]);
      this.start = [this.x, this.y, this.z];
      this.hand('hav:plopp', 0, 1.3, S.z - 0.6);
      this.bygg.framsteg();
    } else if (f >= 1) this.borjaSluka(this.sist());
  }
  private spark(i: H2) {
    if (this.tid < J.klams.in) return;
    const van = this.sparkTid[i ? 0 : 1];
    if (this.sparkTid[i] < 0.12) return;
    this.sparkTid[i] = 0;
    const h = this.v.hundar[i];
    const dubbel = dubbelt(this.v, i, van, this.slag);
    if (van > this.samtidigt && !(dubbel && medDatorn(this.v))) return this.hand('hav:sprattel', h.x, h.y + 0.5, h.z, i);
    this.sparkar += dubbel ? 2 : 1;
    if (dubbel) (this.bakat = J.klams.stot[0]), this.bygg.hand('dubbel', 0, 1.6, this.p.springa.z + 0.8);
    this.sparkTid[i ? 0 : 1] = 9;
    this.sparkTid[i] = 9;
    this.hand('hav:spark', 0, 1.2, this.p.springa.z, undefined, this.sparkar);
    this.bygg.framsteg();
  }
  /** Hajen i springan: 0 är där den tar sats, och 1 är när nosen sitter fast. */
  private iSpringan(f: number) {
    this.x = this.x * (1 - f);
    this.z = this.start[2] + (this.p.springa.z + 1.05 - this.start[2]) * f;
    this.y = this.start[1] + (1.75 - this.start[1]) * f;
    if (f >= 1) (this.kurs = PI), (this.lutning = 0);
  }
  private sitterFast() {
    const U = J.ut, t = this.tid, fore = t - DT, vid = (s: number) => fore < s && t >= s;
    if (t > 98) return;
    if (t < U.hugg + 0.02) this.iSpringan(klam(t / U.hugg) ** 2);
    this.fart = 0;
    // Tänderna slår ihop i tomma vattnet, om och om igen, men allt långsammare.
    const klapp = U.klapp.findIndex((s) => t < s + 0.13), nasta = U.klapp[klapp] ?? 99;
    this.gap = t < U.hugg ? 1 : klapp < 0 ? narma(this.gap, 0.14 + 0.1 * Math.sin(t * 1.6), 1.2) : narma(this.gap, t < nasta ? 0.75 : 0, t < nasta ? 6 : 14);
    // Sjöstjärnan kittlar: den drar in luft, och nyser.
    if (t > U.nyser - 0.6 && t < U.nyser + 0.3) this.gap = t < U.nyser ? narma(this.gap, 0.7, 1.6) : narma(this.gap, 0.05, 9);
    if (vid(U.hugg)) this.hand('hav:hugg', 0, 1.8, this.p.springa.z);
    U.klapp.forEach((s, n) => vid(s + 0.06) && this.hand('hav:klapp', 0, 1.8, this.p.springa.z - 0.6, undefined, n));
    if (vid(U.stjarna)) this.hand('hav:stjarna', 0, 2.4, this.p.springa.z - 0.8);
    if (vid(U.nyser)) this.hand('hav:nyser', 0, 1.8, this.p.springa.z - 1.2);
  }

  // ---------- Hundarna ----------
  /** Sant när hajen eller springan bestämmer var hunden är. */
  styr(h: HundLage, i: H2, s: Styrning): boolean {
    const t = this.tid, vill = (p: P3, snurr = 0) => { h.vx = (p[0] - h.x) / DT; h.vy = (p[1] - h.y) / DT; h.vz = (p[2] - h.z) / DT; [h.x, h.y, h.z] = p; h.snurr = snurr; h.fast = ''; h.hallerFormaga = false; this.simning.sim[i].botten = false; this.simning.sim[i].vill = [0, 0]; return true; };
    const lugn = () => void ((h.vx = klam(h.vx, -3, 3)), (h.vy = 0), (h.vz = klam(h.vz, -3, 3)), (h.snurr = 0));
    if (this.fas === 'hugger') {
      const H = J.hugg, f = (t - H.svep) / (H.landar - H.svep);
      if (f < 0) return false;
      if (f >= 1) return h.snurr && lugn(), false;
      const a = this.fran[i], b = this.hem[i], q = mjuk(f);
      h.vinkel += 3 * DT;
      return vill([a[0] + (b[0] - a[0]) * q, a[1] + (0.7 - a[1]) * q + Math.sin(f * PI) * 1.1, a[2] + (b[1] - a[2]) * q], f * 2 * PI * (i ? 1 : 2));
    }
    if (this.fas === 'slukar') return this.iMagen(h, i, vill, lugn);
    if (this.fas === 'klams') {
      if (s.hopp > 0 || s.formaga > 0) this.spark(i);
      const K = J.klams, q = mjuk(t / K.in), a = this.fran[i], S = this.p.springa, x = (i ? 1 : -1) * 0.5, z = S.z + 0.5 - 0.34 * this.sparkar, vagg = Math.exp(-this.sparkTid[i] * 7) * Math.sin(this.sparkTid[i] * 40) * 0.07;
      h.vinkel += kortast(PI - h.vinkel) * mot(9);
      const p: P3 = [a[0] + (x - a[0]) * q + vagg, a[1] + (0.75 + (i ? 0 : 0.25) - a[1]) * q, a[2] + (z - a[2]) * q];
      return vill([p[0], h.y + (p[1] - h.y) * (q < 1 ? 1 : mot(12)), q < 1 ? p[2] : h.z + (p[2] - h.z) * mot(12)]);
    }
    if (this.fas !== 'fast' || t > J.ut.tittar) return false;
    // Ut som en kork, en kullerbytta, och sedan vänder de sig om och tittar. Båda hamnar på samma sida, så att ingen skymmer hajen.
    const U = J.ut, f = klam(t / U.flyger), a = this.fran[i], q = 1 - (1 - f) ** 2.2, stor = this.v.typer[i].storlek === 'stor', [x, z] = [stor ? 2.05 : 0.75, this.p.springa.z - U.langt - (stor ? 0.6 : 0)];
    if (t > U.flyger) h.vinkel += kortast(Math.atan2(-x, U.langt - 1) - h.vinkel) * mot(7);
    else h.vinkel += kortast(PI - h.vinkel) * mot(9);
    if (t + DT > U.tittar) return lugn(), false;
    return vill([a[0] + (x - a[0]) * q, Math.max(0.35, a[1] * (1 - q) + Math.sin(f * PI) * 1.2) + (f >= 1 ? 0.1 * Math.sin(t * 2.2 + i) : 0), a[2] + (z - a[2]) * q], f < 1 ? f * 2 * PI : 0);
  }
  private iMagen(h: HundLage, i: H2, vill: (p: P3, snurr?: number) => boolean, lugn: () => void): boolean {
    const S = J.slukar, t = this.tid, a = this.fran[i], [nx, ny, nz] = this.nos;
    if (t < S.rapar) {
      // Den som är tagen far in i gapet, och vännen sugs in efter den i slangen, som i en spagetti. Slangen hänger ut över läppen.
      const f = mjuk(t / this.svald(i)), ut = 0.25 * f, till: P3 = [nx + Math.sin(this.kurs) * ut, ny - 0.95 * f, nz + Math.cos(this.kurs) * ut];
      return vill([a[0] + (till[0] - a[0]) * f, Math.max(0.2, a[1] + (till[1] - a[1]) * f), a[2] + (till[2] - a[2]) * f], f * 3);
    }
    h.bubbla = 1;
    if (t < S.om) {
      // Ut igen i en bubbla, rakt mot oss.
      const f = (t - S.rapar) / (S.om - S.rapar), sida = i ? 1 : -1;
      if (t - DT < S.rapar) this.fran[i] = [nx + 0.3 * sida, ny - 0.9, nz];
      const b = this.fran[i];
      return vill([b[0] + sida * 1.6 * f, b[1] + 3.2 * f, b[2] + 6 * f], f * 5);
    }
    // Tillbaka där jakten började, på samma ställe båda två.
    const f = klam((t - S.om) / (S.klar - S.om));
    h.vinkel = PI;
    if (t + DT >= S.klar) lugn();
    return vill([(i ? 1 : -1) * 1.15, 1.5 - 0.5 * f + 0.08 * Math.sin(t * 6 + i), this.p.start - 1.5], 0);
  }
  /** När hunden är svald: först den som blev tagen, och strax efter den vännen. */
  private svald = (i: H2) => J.slukar.svalj + (i === this.bytet ? 0 : 0.32);
  /** Den som är svald syns inte. */
  borta(i: H2) {
    // Klockan går ett steg före hundarna. Utan det steget syns de en enda bild upp och ner, där de låg i magen.
    return this.fas === 'slukar' && this.tid > this.svald(i) && this.tid < J.slukar.rapar + 1.5 * DT;
  }

  skall(h: HundLage) {
    this.p.lurar.forEach((q, n) => {
      if (Math.hypot(h.x - q.mun[0], h.z - q.mun[1]) > J.lur + J.vanare.lur * this.vana || this.ljud[n] < 1.5) return;
      this.ljud[n] = 0;
      this.hand('hav:lur', q.mun[0], 0.9, q.mun[1], undefined, n);
      this.bygg.framsteg();
      if (this.fas === 'smyger') this.till(n);
    });
    if (this.fas !== 'jagar') return;
    for (const q of this.fiskar) if (q.blast < 0 && Math.hypot(h.x, h.z - q.h.z) < J.fisk) q.laddad = J.laddad;
  }
  grepp(): Handtag[] {
    // Den som håller i tången glider in till den, så att slangen räcker till för vännen som ska ut till luren.
    if (this.fas === 'smyger') return this.p.dungar.map((d, n) => ({ id: `tang${n}`, x: d.hall[0], z: d.hall[1], y: 0, fart: [0, 0, 0] }));
    return this.fas === 'jagar' ? this.grenar.flatMap((q, n) => (q.los ? [] : [{ id: `gren${n}`, x: q.h.gren! * (q.h.halv - 0.5), z: q.h.z + 0.55, y: 1 }])) : [];
  }

  /** Där den stora tar tag i en gren. */
  private vidGrenen = ({ h }: Grenlage): P2 => [h.gren! * (h.halv - 0.75), h.z + 1.6];
  /** Vart en hund ska just nu, för tassarna som visar vägen. */
  mal(i: H2): { x: number; z: number; nara?: number } {
    const { p } = this, stor = this.v.typer[i].formaga === 'klibb', sida = i ? 1 : -1;
    if (this.fas === 'smyger' || this.fas === 'hugger') {
      const d = p.dungar[this.dunge], [x, z] = stor ? d.hall : d.kura;
      return { x, z, nara: 0.5 };
    }
    const g = this.grenar.find((q) => !q.los && this.v.hundar[i].z > q.h.z - 0.5);
    if (g && stor) { const [x, z] = this.vidGrenen(g); return { x, z }; }
    return { x: sida * 0.6, z: p.springa.z + (this.klar ? -6 : 0.4) };
  }

  // ---------- Datorns hund ----------
  /** Är det fritt att simma vidare från en dunge? Då har hajen simmat sin väg, eller så har den nosen i dungens egen tratt. */
  fritt(n: number) {
    if (this.fas !== 'smyger' || this.nosar || this.syn > 0 || this.misstror) return false;
    const { dungar, lurar } = this.p, d = dungar[n];
    return n ? lurar[this.lockad]?.dunge === n && this.z > d.z + 5 : Math.cos(this.kurs) < -0.35 && this.z < d.z - 9;
  }
  /** Kan den lilla smita ut till luren? Hajen har simmat förbi och tittar åt andra hållet. */
  private kanSmita(mun: P2) {
    return this.lockad < 0 && Math.cos(this.kurs) < -0.4 && this.z < mun[1] - 1.5 && this.z > mun[1] - 9.5;
  }
  /** Tar över datorns hund nere i ravinen. null: som vanligt i havet. */
  kompis(i: H2, s: Styrning, ledare: boolean): Styrning | null {
    const { v } = this, h = v.hundar[i], van = v.hundar[i ? 0 : 1], stor = v.typer[i].formaga === 'klibb';
    if (this.fas === 'fast') return this.tid < J.ut.tittar ? s : null;
    if (this.fas === 'hugger' || this.fas === 'slukar') return s;
    const mot_ = (x: number, z: number, full = false) => { const dx = x - h.x, dz = z - h.z, l = Math.hypot(dx, dz); if (l < 0.18) return s; const f = full ? 1 : Math.min(1, 0.25 + l / 1.2); (s.x = (dx / l) * f), (s.z = (dz / l) * f); return s; };
    if (this.fas === 'klams') {
      // I takt med vännen. Två datorer sparkar på samma slag.
      const nu = this.sparkTid[i ? 0 : 1];
      if (ledare ? Math.floor(this.tid / J.klams.takt) > Math.floor((this.tid - DT) / J.klams.takt) : nu > 0.05 && nu < 0.09) s.formaga = 1;
      return s;
    }
    if (this.fas === 'jagar') return this.fly(h, van, i, s, stor, ledare, mot_);
    if (!ledare && van.z > this.p.mynning + 1) return null;
    if (ledare && h.z > this.p.mynning + 5) return null;
    return this.gommer(h, van, i, s, stor, ledare, mot_);
  }
  private gommer(h: HundLage, van: HundLage, i: H2, s: Styrning, stor: boolean, ledare: boolean, till: (x: number, z: number, full?: boolean) => Styrning): Styrning {
    const { dungar, lurar } = this.p, avst = (q: HundLage, d: Dunge) => Math.hypot(q.x - d.x, q.z - d.z);
    // Dungen som vännen är i eller på väg till. Den som leder tar nästa så snart det är fritt.
    let n = this.dunge;
    const inne = avst(van, dungar[n]) < J.inne + 0.6 || (!stor && van.fast === `tang${n}`), ute = !ledare && van.z < dungar[n].z - 3;
    if (ledare ? this.fritt(n) || (n === dungar.length - 1 && h.z < dungar[n].z - 2 && this.z > h.z + 5) : ute) n++;
    if (n >= dungar.length) return till((i ? 1 : -1) * 1.1, this.p.start - 3, true);
    const d = dungar[n], lur = lurar.find((q) => q.dunge === n);
    if (stor) {
      const framme = Math.hypot(h.x - d.hall[0], h.z - d.hall[1]) < 1.5;
      if (!framme) return till(d.hall[0] + 0.15, d.hall[1] + 1, true);
      // Den håller för så länge vännen är där inne, eller är ute vid luren. Är det fritt släpper den.
      const langt = Math.hypot(this.x - d.x, this.z - d.z);
      s.hallerFormaga = (inne || (lur !== undefined && avst(van, d) < 5.6)) && !(this.fritt(n) && (n > 0 || langt > 10));
      return s;
    }
    if (lur && this.lockad < 0 && van.fast === `tang${n}` && this.ljud[lurar.indexOf(lur)] > 2) {
      const inom = Math.hypot(h.x - lur.mun[0], h.z - lur.mun[1]) < J.lur - 0.35, inifran = avst({ x: lur.mun[0], z: lur.mun[1] } as HundLage, d) < J.inne + 0.5;
      if (inifran ? this.nara > 1.6 && (this.nosar ? this.vilat > 0.8 : this.nara > 3) : this.kanSmita(lur.mun)) {
        if (!inom) return till(...lur.mun, true);
        s.formaga = 1;
        return s;
      }
    }
    return till(...d.kura, avst(h, d) > J.inne);
  }
  private fly(h: HundLage, van: HundLage, i: H2, s: Styrning, stor: boolean, ledare: boolean, till: (x: number, z: number, full?: boolean) => Styrning): Styrning {
    const { hinder, springa } = this.p, sida = i ? 1 : -1, egen = this.v.hundar.indexOf(h) as H2;
    // Simtag i takt: strax efter vännens, eller på samma slag när två datorer spelar.
    const { sim } = this.simning, nu = sim[egen ? 0 : 1].tag;
    if (this.utfall >= 0) return till(this.spar + this.undan(egen) * J.utfall.ut, h.z - 2.4, true);
    if (ledare ? this.v.stegNr % 33 === 0 : nu > 0.04 && nu < 0.1 && sim[egen].tag > 0.3) s.hopp = 1;
    const g = this.grenar.find((q) => !q.los && h.z > q.h.z - 0.5), f = this.fiskar.find((q) => q.blast < 0 && h.z < q.h.z + 1);
    // Den lilla skäller på fisken så snart båda är på väg igenom.
    if (!stor && f && Math.max(h.z, van.z) < f.h.z + 0.4 && f.laddad <= 0.2) s.formaga = this.v.stegNr % 12 === 0 ? 1 : 0;
    if (stor && g && h.z < g.h.z + 9) {
      const [x, z] = this.vidGrenen(g);
      if (Math.hypot(h.x - x, h.z - z) > 1.1) return till(x, z, true);
      s.hallerFormaga = true;
      return s;
    }
    // Framför en gren som sitter kvar trycker den lilla på, precis bredvid.
    if (!stor && g && h.z < g.h.z + 2.6) return till(-g.h.gren! * 0.6, g.h.z - 0.4, true);
    const nasta = hinder.find((q) => h.z > q.z - 1.6), z = nasta ? nasta.z - 2.2 : springa.z + 0.6;
    // Rakt mot öppningen, var och en på sin sida.
    return till(sida * (nasta ? Math.min(0.8, nasta.halv - 0.75) : 0.6), h.z - z > 6 ? h.z - 6 : z - 0.6, true);
  }
}
