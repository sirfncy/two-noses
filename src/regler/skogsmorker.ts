import { INST } from '../installningar';
import type { Block, Mal } from './bana';
import { till, type P2, type Sten, type Vagnat } from './skogsvag';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Mörkret i bokskogen, och ljuset som hundarna bär med sig. Den starka bär en lykta i svansen, och skallet är en våg av ljus över marken.
 * `upplyst()` säger om en plats är upplyst, och bilden läser samma svar. Den som går ut i mörkret stannar, darrar på öronen och går själv tillbaka, så det man inte ser kan aldrig fälla en.
 */
type P3 = readonly [x: number, y: number, z: number];
export type H = 0 | 1;
const { steg: DT, skog: S } = INST, M = S.mork, L = S.lykta;
export const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Hjälpen växer för varje miss. De två första gångerna märks ingenting, sedan ett steg till för varje gång, upp till fyra. */
export const hjalpen = (missar: number) => (missar < 2 ? 0 : Math.min(4, 1 + (missar - 2) * 0.6));
export const mjuk = (t: number) => { const k = klam(t); return k * k * (3 - 2 * k); };
export const bort = (h: { x: number; z: number }, x: number, z: number) => Math.hypot(h.x - x, h.z - z);
export const farten = (h: HundLage) => Math.hypot(h.vx, h.vz);

// ---------- Ljusen ----------
/** Ett ljus som det går att gå i: var det är, hur långt det räcker och hur starkt det lyser, från 0 till 1. */
export interface Ljuskalla { x: number; y: number; z: number; r: number; styrka: number }
/** Ett skall är en våg av ljus. Allt som kan glöda svarar när den kommer dit, och lyser en stund. */
export interface Vag { x: number; y: number; z: number; t: number }
/** En krok att hänga lyktan på. */
export interface Krok { id: string; x: number; y: number; z: number }
/** En stor lyktfrukt. krokar[0] är grenen den växer på. */
export interface Lyktdata { krokar: Krok[] }

export class LyktLage {
  lage: 'hanger' | 'bars' | 'star' = 'hanger';
  /** Kroken den hänger på. */
  krok = 0;
  /** Hur mycket den lyser, från 0 till 1, och om eldflugorna har flugit in. */
  tand = 0;
  vack = false;
  /** Sekunder sedan den bytte läge, och var den var då. */
  tid = 9;
  fran: P3;
  x: number;
  y: number;
  z: number;
  /** Där den ska stå när ingen bär den. */
  star: P3;
  constructor(readonly d: Lyktdata) {
    const k = d.krokar[0];
    [this.x, this.y, this.z] = this.fran = this.star = [k.x, k.y, k.z];
  }
  get r() {
    return (this.lage === 'star' ? L.star : L.bars) * mjuk(this.tand);
  }
  get ljus(): Ljuskalla {
    return { x: this.x, y: this.y, z: this.z, r: this.r, styrka: mjuk(this.tand) };
  }
}

/** En bit av banan som är mörk på riktigt, från z till z, så länge `nu` svarar ja. */
export interface Parti { id: string; fran: number; till: number; nu: () => boolean }

export class Ljuset {
  readonly vagor: Vag[] = [];
  readonly lyktor: LyktLage[];
  /** Fler ljus än lyktorna och skallet: vakna blommor och allt annat som lyser en stund. */
  mer: () => Ljuskalla[] = () => [];
  /** Så länge var och en har varit ute i mörkret, i sekunder. */
  readonly radd: [number, number] = [0, 0];
  /** Så många gånger var och en har blivit rädd. */
  readonly skramd: [number, number] = [0, 0];
  /** Så mycket var och en har irrat: växer i mörkret och minskar långsamt i ljuset. Den som går ut och vänder om och om igen hittar inte vägen själv. */
  private readonly irrat: [number, number] = [0, 0];
  /** Var var och en har gått sedan den senast var i ljuset. */
  private spar: [P2[], P2[]] = [[], []];
  /** Vägen dit i närheten av hunden, och om en plats är fri att ställa lyktan på. */
  vagen: (x: number, z: number, mal: P2) => P2 | null = (_x, _z, mal) => mal;
  /** Hur lång den vägen är. */
  langd: (x: number, z: number, mal: P2) => number | null = (x, z, [mx, mz]) => Math.hypot(mx - x, mz - z);
  hinder: (z: number) => Sten[] = () => [];
  /** Är hunden någonstans där den aldrig blir rädd, även om det är mörkt? */
  modig: (h: HundLage) => boolean = () => false;
  /** Får lyktan hänga på den här kroken nu? */
  krokFri: (q: LyktLage, k: Krok) => boolean = () => true;

  constructor(private v: Varld, private bygg: Byggare, lyktor: Lyktdata[], readonly partier: Parti[], private kl: H) {
    this.lyktor = lyktor.map((d) => new LyktLage(d));
  }

  parti(z: number) {
    return this.partier.find((p) => z < p.fran && z > p.till && p.nu()) ?? null;
  }
  /** Alla ljus som går att gå i just nu. Skallets våg är inte med, den räknas för sig. */
  ljusen(): Ljuskalla[] {
    return [...this.lyktor.filter((q) => q.tand > 0).map((q) => q.ljus), ...this.mer()];
  }
  /** Hur starkt skallet lyser på en plats, från 0 till 1: vågen kommer dit, stannar en stund och bleknar. */
  skalljus(x: number, z: number, r: number = M.skall.r, kvar: number = M.skall.kvar) {
    let l = 0;
    for (const q of this.vagor) {
      const d = Math.hypot(x - q.x, z - q.z), t = q.t - d / M.skall.fart;
      if (d < r && t > 0 && t < kvar) l = Math.max(l, Math.min(1, t / 0.15, (kvar - t) / 1) * klam((r - d) / 1.5));
    }
    return l;
  }
  /** Är platsen upplyst? Från 0 till 1. Reglerna och bilden läser samma svar. */
  upplyst(x: number, z: number) {
    let l = this.skalljus(x, z);
    for (const q of this.ljusen()) l = Math.max(l, q.styrka * klam((q.r - Math.hypot(x - q.x, z - q.z)) / 1));
    return l;
  }

  skall(h: HundLage) {
    this.vagor.push({ x: h.x, y: h.y, z: h.z, t: 0 });
    if (this.vagor.length > 4) this.vagor.shift();
  }

  // ---------- Den som bär ----------
  /** Lyktan som hunden bär eller kan ta. */
  vid(h: HundLage, i: H) {
    if (i !== this.kl || h.ombord || h.bubbla) return null;
    return this.lyktor.find((q) => q.lage === 'bars') ?? this.lyktor.find((q) => q.vack && q.tand > 0.3 && q.tid > 0.25 && Math.abs(h.y - (q.lage === 'hanger' ? q.y - 1.5 : q.y - 0.5)) < 1.3 && bort(h, q.x, q.z) < L.tag) ?? null;
  }
  ta(q: LyktLage, i: H) {
    Object.assign(q, { lage: 'bars', tid: 0, fran: [q.x, q.y, q.z] });
    this.bygg.framsteg();
    this.bygg.hand('skog:lyktan', q.x, q.y, q.z, i);
  }
  /** Numret på den lediga kroken där hunden står, annars -1. */
  private krokVid(q: LyktLage, h: HundLage) {
    return q.d.krokar.findIndex((k) => bort(h, k.x, k.z) < L.krok && Math.abs(h.y - k.y + 1.4) < 1.6 && this.krokFri(q, k));
  }
  /** Bär hunden en lykta precis vid en ledig krok, en annan än den som lyktan nyss togs från? Då räcker det att släppa en kort stund för att den ska hänga sig. */
  vidKrok(h: HundLage, i: H) {
    const q = i === this.kl ? this.lyktor.find((k) => k.lage === 'bars') : undefined;
    const n = q ? this.krokVid(q, h) : -1;
    return n >= 0 && n !== q!.krok;
  }
  /** Den hänger sig på en krok i närheten, och annars ställs den på marken. */
  slapp(q: LyktLage, h: HundLage, i: H) {
    const n = this.krokVid(q, h), k = q.d.krokar[n];
    Object.assign(q, { lage: k ? 'hanger' : 'star', krok: k ? n : -1, tid: 0, fran: [q.x, q.y, q.z], star: k ? [k.x, k.y, k.z] : this.bredvid(h) });
    if (k) this.bygg.framsteg();
    this.bygg.hand(k ? 'skog:hanger' : 'skog:staller', q.star[0], q.star[1], q.star[2], i, Math.max(0, n));
  }
  /** Strax bakom hunden, eller bredvid den om det står något där. Den står alltid på det som finns där under, även när hunden själv är uppe på en rot. */
  private bredvid(h: HundLage): P3 {
    const hinder = this.hinder(h.z), fritt = (x: number, z: number) => hinder.every((q) => till(q, x, z) > 0.42);
    const golv = (x: number, z: number) => Math.min(h.y, this.bygg.golv(x, h.y + 0.4, z) ?? h.y) + L.hojd;
    // Uppe på en tjock rot är det längre till marken, och där når ingen lyktan nerifrån.
    for (const d of h.y > 0.6 ? [0.85, 0.6, 1.4, 2] : [0.85, 0.6]) for (const a of [Math.PI, 2.2, -2.2, 1.4, -1.4, 0]) {
      const x = h.x + Math.sin(h.vinkel + a) * d, z = h.z + Math.cos(h.vinkel + a) * d;
      if (fritt(x, z)) return [x, golv(x, z), z];
    }
    return [h.x, golv(h.x, h.z), h.z];
  }
  /** Vad spaken gör: den som bär går långsamt och hoppar inte, och den som har gått ut i mörkret vänder själv. Ändrar aldrig styrningen den får. */
  spaken(h: HundLage, i: H, s: Styrning): Styrning {
    const q = i === this.kl ? this.lyktor.find((k) => k.lage === 'bars') : undefined;
    if (q && !s.hallerFormaga) this.slapp(q, h, i);
    else if (q) s = { ...s, x: s.x * L.tungt, z: s.z * L.tungt, hopp: 0 };
    return this.modet(h, i, s);
  }
  /** Den som har gått ut i mörkret stannar, darrar och går tillbaka i sina egna spår. Ett skall lyser upp, och då vågar den igen. */
  private modet(h: HundLage, i: H, s: Styrning): Styrning {
    const spar = this.spar[i];
    if (!this.parti(h.z) || this.modig(h)) return (spar.length = 0), (this.radd[i] = this.irrat[i] = 0), s;
    if (!h.paMarken) return s;
    if (this.upplyst(h.x, h.z) > 0.08) {
      const sist = spar.at(-1);
      if (!sist || bort(h, ...sist) > 0.5) spar.push([h.x, h.z]);
      if (spar.length > 90) spar.shift();
      this.radd[i] = 0;
      this.irrat[i] = Math.max(0, this.irrat[i] - DT * M.glomt);
      return s;
    }
    const fore = this.radd[i], tal = M.radd, still = { ...s, x: 0, z: 0, hopp: 0 };
    this.radd[i] += DT;
    this.irrat[i] += DT;
    if (this.radd[i] < tal) return s;
    if (fore < tal) this.skramd[i]++, this.bygg.hand('skog:radd', h.x, h.y + 0.8, h.z, i);
    if (this.radd[i] < tal + M.darrar) return still;
    while (spar.length > 1 && (bort(h, ...spar.at(-1)!) < 0.5 || this.upplyst(...spar.at(-1)!) < 0.05)) spar.pop();
    const nara = [...this.ljusen()].sort((a, b) => bort(h, a.x, a.z) - bort(h, b.x, b.z))[0], sist = spar.at(-1), hem: P2 | null = sist && this.upplyst(...sist) > 0.05 ? sist : nara ? [nara.x, nara.z] : null;
    // Har den hoppat över något på vägen ut, eller har en häck stängts, går den runt.
    const dit = hem && (this.vagen(h.x, h.z, hem) ?? hem);
    if (!dit) return still;
    const d = bort(h, ...dit) || 1;
    return { ...still, x: ((dit[0] - h.x) / d) * M.hem, z: ((dit[1] - h.z) / d) * M.hem };
  }
  /** Har hunden varit ute i mörkret så länge att den inte kommer hem själv, eller vänt om gång på gång fast lyktan är långt bort? Då hämtar en bubbla den till ljuset. */
  vilse(i: H) {
    if (this.radd[i] > M.hamtas) return true;
    const { x, z } = this.v.hundar[i], p = this.irrat[i] > M.irrat && this.parti(z), q = p && this.lyktor[this.partier.indexOf(p)];
    return !!q && (this.langd(x, z, [q.x, q.z]) ?? 99) > L.bars * 2;
  }
  /** Den har kommit till ljuset och börjar om. */
  hittad(i: H) {
    this.radd[i] = this.irrat[i] = 0;
    this.spar[i].length = 0;
  }
  /** Platsen i ljuset dit den som har gått vilse bärs: bredvid lyktan, på samma sida som den. */
  hos(z: number, fritt: (x: number, z: number, q: LyktLage) => boolean): [number, number, number] | null {
    const p = this.parti(z), q = p && this.lyktor[this.partier.indexOf(p)];
    if (!q) return null;
    // Sover lyktan ännu är det ljust utanför.
    if (q.tand < 0.5) return [klam(q.x, -3, 3), 0, p.fran + 1.2];
    for (const d of [1.2, 0.8, 1.7]) for (let k = 0; k < 8; k++) {
      const x = q.x + Math.sin((k * Math.PI) / 4) * d, z1 = q.z + Math.cos((k * Math.PI) / 4) * d;
      if (fritt(x, z1, q)) return [x, 0, z1];
    }
    return null;
  }

  /** Efter steget. */
  steg() {
    // Den som har blivit rädd gång på gång får längre ljus av skallet: tiden går långsammare medan det lyser som starkast. Bilden läser samma tid.
    const seg = 1 + M.langre * hjalpen(Math.max(...this.skramd));
    for (const q of this.vagor) q.t += q.t > 0.8 && q.t < 2.4 ? DT / seg : DT;
    while (this.vagor.length && this.vagor[0].t > M.skall.r / M.skall.fart + M.skall.kvar + 3) this.vagor.shift();
    const h = this.v.hundar[this.kl];
    for (const q of this.lyktor) {
      if (q.lage === 'bars' && (h.bubbla > 0 || h.ombord)) this.slapp(q, h, this.kl);
      q.tid += DT;
      q.tand = klam(q.tand + (q.vack ? DT / 0.9 : 0));
      if (q.lage === 'bars') {
        // Den hänger i svansen, svänger ut lite i svängarna och går aldrig in i något.
        // Klättrar den hänger lyktan bredvid, så att den aldrig skymmer hunden.
        const vid = h.klattrar ? 0.95 : 0;
        let x = h.x - Math.sin(h.vinkel) * L.bak * (vid ? 0.4 : 1) + vid, z = h.z - Math.cos(h.vinkel) * L.bak * (vid ? 0.4 : 1);
        for (const k of this.hinder(h.z)) {
          const d = till(k, x, z);
          if (d >= L.luft) continue;
          const dx = h.x - x, dz = h.z - z, l = Math.hypot(dx, dz) || 1, f = Math.min(l, L.luft - d);
          x += (dx / l) * f;
          z += (dz / l) * f;
        }
        const f = Math.min(1, DT * 9);
        q.x += (x - q.x) * f;
        q.z += (z - q.z) * f;
        q.y += (h.y + L.svans - q.y) * f;
      } else {
        const f = mjuk(q.tid / 0.45);
        q.x = q.fran[0] + (q.star[0] - q.fran[0]) * f;
        q.z = q.fran[2] + (q.star[2] - q.fran[2]) * f;
        q.y = q.fran[1] + (q.star[1] - q.fran[1]) * f + (q.lage === 'hanger' && q.tid < 0.45 ? Math.sin(f * Math.PI) * 0.25 : 0);
      }
    }
  }
}

// ---------- Datorns hund i mörkret ----------
/** Styr mot en plats längs vägen som går. haller: med knappen nere hela tiden, som den som bär. */
export function ga(v: Varld, i: H, nat: Vagnat, mal: Mal, s: Styrning, haller = false): Styrning {
  const h = v.hundar[i], d = bort(h, mal.x, mal.z), ut = { ...s, hallerFormaga: haller };
  if (d < (mal.nara ?? 0.5)) return ut;
  const nasta = nat.nasta(h.x, h.z, [mal.x, mal.z]) ?? [mal.x, mal.z], l = bort(h, ...nasta) || 1, f = Math.min(1, 0.3 + d / 1.4);
  return { ...ut, x: ((nasta[0] - h.x) / l) * f, z: ((nasta[1] - h.z) / l) * f };
}

/** Står lyktan och lyser utanför mörkret, före grans? */
export const uteMedLyktan = (q: LyktLage, grans: number) => q.vack && q.lage === 'star' && q.z > grans;
/** Någon har burit ut lyktan ur mörkret, till före grans. Den stora hämtar den, bär in den om den leder och följer annars spelaren. */
export function utanforMorkret(v: Varld, i: H, q: LyktLage, grans: number, s: Styrning, ledare: boolean): Styrning | null {
  const h = v.hundar[i], van = v.hundar[i ? 0 : 1], bars = q.lage === 'bars';
  // Den väntar tills spelaren vill in, eller står vid lyktan.
  if (!bars && (!uteMedLyktan(q, grans) || (!ledare && van.z > grans && bort(van, q.x, q.z) > 3))) return null;
  const [x, z, nara] = !bars ? [q.x, q.z, 1.5] : ledare ? [0, grans - 2, 0.5] : [van.x, van.z, 2.2], d = bort(h, x, z);
  if (d < nara) return { ...s, hallerFormaga: true, formaga: bars || v.stegNr % 30 ? 0 : 1 };
  return { ...s, x: (x - h.x) / d, z: (z - h.z) / d, hallerFormaga: bars };
}

// ---------- Första mörkret ----------
/** Mellan porten och bäcken: en slingrande väg mellan rötterna, en rotport som sover och ormbunken som tror att det är morgon när lyktan hänger bredvid den. */
export interface Nattgang {
  fran: number;
  till: number;
  /** Rotvallarna, porten i den första av dem och blomman som väcker den. */
  vallar: Block[];
  port: Block;
  klocka: P2;
  /** Ormbunken: bron den blir, och kroken bredvid den. */
  bro: Block[];
  krok: number;
  /** Små svampar som svarar på skallet där vägen går, och blindgången där den inte går. */
  svampar: P2[];
  blind: [x: number, z: number, r: number];
}
export class NattgangLage {
  /** Hur öppen rotporten är, och hur långt ormbunken har rullat ut sig, från 0 till 1. */
  oppen = 0;
  utrullad = 0;
  vaken = false;
  klar = false;
  /** Sekunder sedan ormbunken gäspade av ett skall utan ljus. */
  gasp = 9;
  private form: Kroppen;
  private bitar: Kroppen[];
  private rulle: Kroppen;
  private narLange: [number, number] = [0, 0];
  constructor(readonly d: Nattgang, private v: Varld, private bygg: Byggare, readonly ljus: Ljuset, readonly nat: Vagnat, private sk: H, private kl: H, private port: () => boolean) {
    this.klar = this.vaken = bygg.lost('morkret');
    this.form = bygg.block(d.port);
    this.bitar = d.bro.map((b) => bygg.block(b));
    this.rulle = bygg.rund(d.bro[0].x, 1.5, d.bro[0].z + 0.7, 0.65, 1.7, !this.klar);
    if (this.klar) (this.oppen = this.utrullad = 1), Object.assign(this.lykta, { vack: true, tand: 1, lage: 'hanger', krok: d.krok }), ([this.lykta.x, this.lykta.y, this.lykta.z] = this.lykta.star = [this.krok.x, this.krok.y, this.krok.z]);
    this.kroppar();
  }
  get lykta() {
    return this.ljus.lyktor[0];
  }
  get krok() {
    return this.lykta.d.krokar[this.d.krok];
  }
  /** Lyktan hänger vid ormbunken. */
  get hanger() {
    return this.lykta.lage === 'hanger' && this.lykta.krok === this.d.krok;
  }
  private kroppar() {
    this.form.form.setEnabled(this.oppen < 0.55);
    this.bitar.forEach((q, n) => q.form.setEnabled(this.utrullad >= (n + 1) / this.bitar.length));
    this.rulle.form.setEnabled(!this.klar);
  }

  skall(h: HundLage, i: H) {
    const { klocka, bro } = this.d;
    if (!this.vaken && this.port() && bort(h, ...klocka) < INST.forma.radie) (this.vaken = true), this.bygg.framsteg(), this.bygg.hand('skog:rotport', this.d.port.x, 1.2, this.d.port.z, i);
    if (this.klar || !this.vaken || bort(h, bro[0].x, bro[0].z + 0.5) > INST.forma.radie - 1) return;
    if (this.hanger && this.lykta.tid > 0.3) (this.klar = true), this.bygg.framsteg(), this.bygg.hand('skog:ormbunke', bro[0].x, 1.5, bro[0].z, i, 3);
    else (this.gasp = 0), this.bygg.hand('skog:gaspar', bro[0].x, 1.4, bro[0].z, i);
  }
  /** Förbi rotporten medan den sover: dit räcker inget skall, så den som har kommit dit bärs tillbaka. */
  utanfor(p: { z: number }): [number, number, number] | null {
    const { port: q, till } = this.d;
    return this.vaken || p.z > q.z - 0.8 || p.z < till ? null : [q.x - 0.4, 0, q.z + 2];
  }
  steg() {
    if (!this.lykta.vack && this.port()) (this.lykta.vack = true), this.bygg.hand('skog:tands', this.lykta.x, this.lykta.y, this.lykta.z);
    this.gasp += DT;
    if (this.vaken && this.oppen < 1) this.oppen = klam(this.oppen + DT / 1.1);
    if (this.klar && this.utrullad < 1) this.utrullad = klam(this.utrullad + DT / S.port);
    this.kroppar();
  }

  /** Dit var och en ska. Datorns hund och tassarna på marken läser samma svar. */
  mal(i: H): Mal {
    const { v, lykta: q, d, krok } = this, h = v.hundar[i], b = d.bro[0], p = d.port;
    if (this.klar) return { x: b.x + (i === this.sk ? -0.5 : 0.5), z: d.till + 1.2, nara: 0.4 };
    if (i === this.kl) {
      if (q.lage !== 'bars') return this.hanger ? { x: b.x + 1.1, z: d.till + 1.6, nara: 0.5 } : { x: q.x + (q.lage === 'hanger' ? 0.3 : 0), z: q.z + (q.lage === 'hanger' ? 0.9 : 0), nara: q.lage === 'hanger' ? 0.9 : 1.5, gor: 'hall' };
      return this.vaken ? { x: krok.x - 0.5, z: krok.z + 0.9, nara: 0.6 } : { x: p.x - 0.6, z: p.z + 1.7, nara: 0.5 };
    }
    // Den lilla håller sig i skenet, lite före på vägen.
    if (this.hanger) return { x: b.x - 0.7, z: d.till + 1.7, nara: 0.6, gor: q.tid > 0.6 ? 'skall' : undefined };
    if (!this.vaken && bort(q, ...d.klocka) < 7.5) return { x: d.klocka[0] - 1.9, z: d.klocka[1] - 0.4, nara: 0.8, gor: 'skall' };
    if (q.lage !== 'bars') return { x: q.x + 1.4, z: q.z + 0.3, nara: 0.7 };
    if (bort(h, q.x, q.z) > 4.6) return { x: q.x, z: q.z, nara: 1.6 };
    const slut: P2 = this.vaken ? [krok.x - 1.2, krok.z + 0.6] : [p.x - 0.4, p.z + 1.9], k = v.hundar[this.kl], fram = this.nat.vagen(k.x, k.z, slut)[7] ?? slut;
    return { x: fram[0], z: fram[1], nara: 0.5 };
  }
  /** Datorns hund härinne. Den väntar in spelaren vid lyktan, och bär den sedan dit spelaren går. */
  kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const { v, lykta: q, d } = this, h = v.hundar[i], van = v.hundar[i ? 0 : 1], bars = q.lage === 'bars';
    if (i === this.kl && this.port() && !this.klar && (h.z > d.fran + 6 || uteMedLyktan(q, d.fran + 6)) && !h.ombord && !h.bubbla) { const ut = utanforMorkret(v, i, q, d.fran + 6, s, ledare); if (ut) return ut; }
    // När bron är utrullad behövs inte lyktan mer. Tog spelaren den med sig innan datorn fick hunden ställer den ner den, annars blev den stående på bron.
    if (this.klar && bars && i === this.kl) return { ...s, hallerFormaga: false };
    // Kanten vid bäcken hör också dit så länge ingen bro finns, annars blir den som bär stående där.
    if (!this.port() || h.ombord || h.bubbla || h.z > d.fran + 6 || h.z < d.till - (this.klar ? 0 : 1.5) || (this.klar && this.utrullad < 1 && !ledare && van.z > d.till + 6)) return bars && i === this.kl ? { ...s, hallerFormaga: true } : null;
    if (this.klar) return null;
    // Spelaren ska hinna se lyktan först.
    this.narLange[i] = van.z < d.fran + 4 ? this.narLange[i] + 1 : 0;
    if (!ledare && this.narLange[i] < 90) return s;
    const mal = this.mal(i), framme = bort(h, mal.x, mal.z) < (mal.nara ?? 0.5);
    if (i === this.kl) {
      if (!bars) return mal.gor ? (framme ? { ...s, hallerFormaga: true, formaga: v.stegNr % 30 ? 0 : 1 } : ga(v, i, this.nat, mal, s)) : ga(v, i, this.nat, mal, s);
      if (framme && this.vaken) return s;
      // Med en spelare går den som bär dit spelaren går, men de sista metrarna hittar den själv.
      if (!ledare && bort(van, mal.x, mal.z) > 5.2 && bort(h, van.x, van.z) < 2) return { ...s, hallerFormaga: true };
      return ga(v, i, this.nat, ledare || bort(van, mal.x, mal.z) <= 5.2 ? mal : { x: van.x, z: van.z, nara: 1.8 }, s, true);
    }
    const ut = ga(v, i, this.nat, mal, s), igen = v.stegNr % 72 === 0;
    if (mal.gor === 'skall' && framme) return { ...ut, formaga: igen ? 1 : 0 };
    // Där vägen delar sig skäller den en gång, så att svamparna svarar.
    if (this.vaken && bars && h.z < d.port.z - 1 && h.z > d.port.z - 6 && !this.ljus.vagor.length && igen) ut.formaga = 1;
    return ut;
  }
}
