import { INST } from '../installningar';
import { SKAL, skalX } from './bana';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

const H = INST.hav, DT = INST.steg, PI2 = 2 * Math.PI;
const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Så stor del av vägen till målet tas i ett steg. */
const mot = (k: number) => 1 - Math.exp(-k * DT);
export const kortast = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
/** Så fort vill hunden sjunka just nu: sakta så länge den är på väg upp, och ordentligt på väg ner. */
export const sjunkfart = (vy: number) => H.sjunk[1] + (H.sjunk[0] - H.sjunk[1]) * klam((vy + 0.6) / 1.2, 0, 1);
export type H2 = 0 | 1;
export type P3 = [number, number, number];

/** Något som slangen kan lägga sig runt, när hundarna simmar förbi på var sin sida. */
export interface Krok {
  id: string;
  x: number;
  z: number;
  /** Här nere och här uppe tar slangen i. Över den översta höjden glider den av, om det inte finns en kant som håller kvar den. */
  y: [number, number];
  kant?: boolean;
  /** Vill båda därifrån glider slangen av efter en stund. Så här många sekunder håller den emot när de vill framåt, för det är dit man drar först. */
  fram?: number;
  /** Slangen kan lindas runt den varv på varv, och det kostar ingen längd: den tänjs ut. */
  lindas?: boolean;
  /** Så långt är den lindad utöver det första halva varvet, i radianer, och det som sticker ut ovanför varvet. Bara för bilden. */
  readonly lindat?: number;
  hatt?: { y: number; r: number };
  /** Så mycket längre får slangen bli här, i meter. */
  langre?: number;
  r: number;
  /** Så högt ligger slangen i bild. Annars mitt emellan den lägsta och den högsta höjden. */
  ligger?: number;
  /** Går den att haka i just nu? */
  kan(): boolean;
}
/** Något som svansen kan hålla i. y är höjden på det den står på, och fart är hur det rör sig: då följer den som håller med. */
export interface Handtag { id: string; x: number; z: number; r?: number; y?: number; fart?: P3 }
/** En hund i vattnet. Bilden läser samma sak. */
export interface Simmare {
  /** Tassarna är i botten. */
  botten: boolean;
  /** Sekunder sedan senaste simtaget, och hur många det har blivit. */
  tag: number;
  antal: number;
  buffert: number;
  fastnat: number;
  /** Det spelaren vill just nu: spaken, -1 till 1. */
  vill: [number, number];
  /** Så här rör sig vattnet där hunden är. */
  vatten: P3;
  /** Så hårt trycks hunden mot en vägg, i meter per sekund åt x och z. Bilden reser den utmed väggen. */
  mot: [number, number];
}
const ny = (): Simmare => ({ botten: true, tag: 9, antal: 0, buffert: 0, fastnat: 0, vill: [0, 0], vatten: [0, 0, 0], mot: [0, 0] });

/**
 * Hundarna under vattnet. Spaken simmar och går, hoppknappen är ett simtag uppåt, och sedan sjunker man sakta.
 * De sitter ihop i en slang som delar sig strax ovanför dem. Den sträcks mjukt när de simmar isär och drar ihop dem igen.
 * Simmar de förbi en krok på var sin sida lägger sig slangen runt den, och då kan de dra i den tillsammans.
 */
export class Simning {
  readonly sim: [Simmare, Simmare] = [ny(), ny()];
  /** 0 = slangen är slak, 1 = så lång den är. */
  spand = 0;
  /** Det slangen ligger runt just nu, och hur mycket av varvet den ligger an mot, i radianer. */
  krok: Krok | null = null;
  runt = 0;
  /** Vinkeln runt kroken från den första hunden till den andra, längs slangen. */
  varv = 0;
  /** Hur länge båda har velat därifrån, i sekunder, och var de var då. */
  private villBort = 0;
  private fran = [0, 0];
  readonly krokar: Krok[] = [];
  /** Murarna tvärs över botten, som z. Ingen lyfts över en mur som vännen också är framför. */
  murar: readonly number[] = [];
  private vinkel = new Map<string, number>();
  /** Strömmar och bubblor: så här rör sig vattnet hos en hund. Alla läggs ihop. */
  readonly vatten: ((h: HundLage, i: H2) => P3 | null)[] = [];
  /** Högsta höjden som går att simma till. Över den bärs hunden bara av något annat. */
  tak = H.tak;
  /** Här får svansen tag. */
  grepp: () => Handtag[] = () => [];
  /** Jagas de av något? Då ger simtaget fart framåt i stället för uppåt. */
  framat = false;
  /** Flyger den ena i väg som en ballong släpper slangen efter, och drar inte i någon. */
  utanDrag = false;
  /** Hur lätt det går för en hund att simma: 1 är som vanligt, och mindre när slangen drar i något tungt. */
  trogt: (i: H2) => number = () => 1;

  /** Så länge till kommer hunden i väg fortare än vanligt, i sekunder. */
  private nyssDruckit = [0, 0];

  constructor(private v: Varld, private bygg: Byggare) {}

  private greppet(h: HundLage) {
    const nara = this.grepp().map((q) => ({ ...q, d: Math.hypot(q.x - h.x, q.z - h.z) - (q.r ?? 0) })).filter((q) => q.d < H.rackvidd && Math.abs((q.y ?? h.y) - h.y) < 2).sort((a, b) => a.d - b.d);
    return nara.find((q) => q.id === h.fast) ?? nara[0];
  }

  /** Ett steg i vattnet. */
  styr(h: HundLage, i: H2, s: Styrning) {
    const { v, bygg } = this, q = this.sim[i], van = v.hundar[i ? 0 : 1], typ = v.typer[i];
    bygg.knapp(i, s);
    if (h.dricker) return this.drick(h, i);
    this.nyssDruckit[i] -= DT;
    const grepp = typ.formaga === 'klibb' && h.hallerFormaga ? this.greppet(h) : undefined;
    h.fast = grepp?.id ?? '';
    let [sx, sz] = grepp ? [0, 0] : [s.x, s.z];
    const l = Math.hypot(sx, sz), k = l > 1 ? 1 / l : 1;
    (sx *= k), (sz *= k);
    q.vill = [sx, sz];

    // Vattnet själv rör sig i strömmar och bubblor. Den stora står stadigt när tassarna är i botten.
    const w: P3 = [0, 0, 0];
    for (const f of this.vatten) f(h, i)?.forEach((n, j) => (w[j] += n));
    if (q.botten && typ.storlek === 'stor') (w[0] *= 0.12), (w[2] *= 0.12);
    q.vatten = w;
    const fart = H.fart * this.trogt(i), simmar = l > 0.05, dra = mot(simmar && this.nyssDruckit[i] > 0 ? H.luft.pigg : q.botten ? (simmar ? H.tarBotten : H.glidBotten) : simmar ? H.tar : H.glid);
    h.vx += (w[0] + sx * fart - h.vx) * dra;
    h.vz += (w[2] + sz * fart - h.vz) * dra;

    // Simtaget. Datorns hund tar det själv när något är i vägen.
    q.tag += DT;
    q.buffert = s.hopp > 0 || (v.auto[i] && simmar && !this.framat && this.maste(h, i, sx, sz)) ? H.simtagBuffert : q.buffert - DT;
    if (q.buffert > 0 && q.tag > (this.framat ? H.haj.simtagVila : H.simtagVila) && !grepp) {
      const kraft = klam((this.tak[1] - h.y) / (this.tak[1] - this.tak[0]), 0, 1);
      if (this.framat) {
        const [fx, fz] = simmar ? [sx / (l * k), sz / (l * k)] : [Math.sin(h.vinkel), Math.cos(h.vinkel)];
        (h.vx += fx * H.haj.simtag), (h.vz += fz * H.haj.simtag), (h.vy = Math.max(h.vy, 1.6 * kraft));
      } else h.vy = Math.max(h.vy, Math.max(0, h.vy) * 0.3 + H.simtag * kraft, Math.min(0, h.vy) * 0.2);
      h.antalHopp++;
      q.antal++;
      q.tag = q.buffert = 0;
      q.botten = false;
      bygg.hand('hav:simtag', h.x, h.y, h.z, i);
    }
    // Den som är högre upp än den kan simma sjunker fortare, och i luften runt en vattenskål faller man.
    h.vy += (w[1] - (this.iLuft(h, typ.kropp.hojd) ? H.luft.fall : sjunkfart(h.vy)) - Math.max(0, h.y - this.tak[1]) * H.tungre - h.vy) * mot(H.trog);
    // På botten trycks hunden aldrig nedåt: då tappar Rapier hela steg. Se `varld.ts`.
    if (q.botten && h.vy < 0) h.vy = 0;

    // Hundarna puttar mjukt undan varandra.
    const ax = h.x - van.x, ay = h.y - van.y, az = h.z - van.z, isar = Math.hypot(ax, ay, az) || 1, minst = typ.kropp.radie + v.typer[i ? 0 : 1].kropp.radie + H.mellan;
    if (isar < minst && !van.ombord && !this.utanDrag) {
      const ut = (minst - isar) * 5, p = Math.hypot(ax, az);
      h.vx += (p > 0.05 ? ax / p : i ? 1 : -1) * ut * 0.5;
      h.vz += (p > 0.05 ? az / p : 0) * ut * 0.5;
    }
    if (!van.ombord && !this.utanDrag) this.dra(h, van, grepp !== undefined);
    if (grepp) {
      const { fart, y = h.y } = grepp, dx = grepp.x - h.x, dz = grepp.z - h.z, l = Math.hypot(dx, dz), dra_ = fart && l > 1.3 ? ((l - 1.3) * 4) / l : 0;
      h.vx = (fart?.[0] ?? 0) + dx * dra_;
      h.vz = (fart?.[2] ?? 0) + dz * dra_;
      // Det som lyfter tar med sig den som håller, hela vägen upp.
      if (fart && (fart[1] > 0.05 || !q.botten)) h.vy = fart[1] + klam((y - h.y) * 3, -2, 2.4);
    }

    const vx = h.vx, vz = h.vz, r = bygg.glid(i, vx * DT, h.vy * DT, vz * DT);
    h.x += r.x;
    h.y += r.y;
    h.z += r.z;
    // Det som tar emot stannar hunden också på riktigt.
    const vill = Math.hypot(vx, vz), gick = Math.hypot(r.x, r.z) / DT;
    q.mot = [q.mot[0] + (vx - r.x / DT - q.mot[0]) * 0.2, q.mot[1] + (vz - r.z / DT - q.mot[1]) * 0.2];
    if (gick < vill * 0.8) (h.vx = r.x / DT), (h.vz = r.z / DT);
    if (h.vy > 0.3 && r.y < h.vy * DT * 0.3) h.vy = 0;
    // En pytteliten rörelse uppåt, som när slangen drar, räknas också som botten. Annars trycks hunden ner igen i nästa steg och tvärstannar.
    q.botten = r.mark && h.vy <= 0.05;
    // Sitter den fast bakom något när slangen är spänd lyfts den över kanten, och bara dit. Framför en mur slutar det så snart den är i höjd med vännen.
    // Det som räknas är hur mycket närmare den kommer det som slangen drar mot. Glider den utmed väggen sitter den fast ändå.
    // Över det som slangen ligger runt lyfts ingen, då gled den av.
    const till = this.krok ?? van, tx = till.x - h.x, tz = till.z - h.z, tl = Math.hypot(tx, tz) || 1, over = !(this.krok && tl < this.krok.r + typ.kropp.radie + 0.4) && this.drasOver(h, van), dras = (vx * tx + vz * tz) / tl, kom = (r.x * tx + r.z * tz) / (tl * DT);
    q.fastnat = over && this.spand > 0.8 && dras > 0.04 && kom < dras * 0.35 && !grepp && this.harKant(h, i, vx - r.x / DT, vz - r.z / DT) ? Math.min(H.lyftEfter + H.lyftUt, q.fastnat + DT) : Math.max(0, Math.min(q.fastnat, over ? 9 : H.lyftEfter) - DT);
    if (q.fastnat > H.lyftEfter) h.vy = Math.max(h.vy, H.lyft);
    h.paMarken = true;

    if (grepp) h.vinkel += kortast(Math.atan2(h.x - grepp.x, h.z - grepp.z) - h.vinkel) * mot(INST.rorelse.vridfart);
    else if (simmar) h.vinkel += kortast(Math.atan2(s.x, s.z) - h.vinkel) * mot(H.vrid);
    return true;
  }

  /** Är hunden inne i luftbubblan runt en vattenskål? */
  private iLuft(h: HundLage, hojd: number) {
    return this.v.bana.skalar.some((s) => Math.hypot(h.x - skalX(s), h.y + hojd / 2 - s.y - H.luft.y, h.z - s.z) < H.luft.r);
  }
  /** Vid vattenskålen: ner till marken och fram till kanten. Klunkarna väntar tills hunden har landat. */
  private drick(h: HundLage, i: H2) {
    const { v, bygg } = this, q = this.sim[i], s = v.bana.skalar[h.skal], dx = skalX(s) - h.x, dz = s.z - h.z, d = Math.hypot(dx, dz) || 1, fram = klam((d - SKAL.nere - v.typer[i].kropp.radie - 0.03) * 14, -5, 5);
    if (h.y - s.y > 0.2) h.dricker = DT * 0.01;
    this.nyssDruckit[i] = 0.5;
    q.vill = [0, 0];
    q.tag += DT;
    q.buffert = 0;
    h.vx += ((dx / d) * fram - h.vx) * 0.4;
    h.vz += ((dz / d) * fram - h.vz) * 0.4;
    h.vy = q.botten ? 0 : Math.max(-H.luft.fall, h.vy - 40 * DT);
    const r = bygg.glid(i, h.vx * DT, h.vy * DT, h.vz * DT);
    h.x += r.x;
    h.y += r.y;
    h.z += r.z;
    q.botten = r.mark && h.vy <= 0.05;
    h.paMarken = true;
    h.vinkel += kortast(Math.atan2(dx, dz) - h.vinkel) * mot(INST.rorelse.vridfart);
    return true;
  }

  /** Är det något framför som hunden inte kommer förbi utan att simma upp? En vattenskål räknas inte, den går man fram till. */
  private maste(h: HundLage, i: H2, sx: number, sz: number) {
    const r = this.v.typer[i].kropp.radie, l = Math.hypot(sx, sz) || 1;
    return [r + 0.35, r + 1.1].some((d) => {
      const x = h.x + (sx / l) * d, z = h.z + (sz / l) * d, g = this.bygg.golv(x, this.tak[1] + 0.8, z);
      return g !== null && !this.v.bana.skalar.some((s) => Math.hypot(x - skalX(s), z - s.z) < SKAL.nere + 0.1) && g > h.y + 0.24 && g < this.tak[1] - 0.2;
    });
  }

  /** Har det som hunden trycks mot en kant att komma över? Banans kanter och den osynliga väggen vid vraket har ingen, och längs dem skulle slangen lyfta hur högt som helst. */
  private harKant(h: HundLage, i: H2, x: number, z: number) {
    const r = this.v.typer[i].kropp.radie, v = Math.atan2(z, x);
    return [0, -0.7, 0.7].some((a) => [r + 0.35, r + 1.1].some((d) => { const y = this.bygg.golv(h.x + Math.cos(v + a) * d, H.kant, h.z + Math.sin(v + a) * d); return y !== null && y > h.y + 0.1 && y < H.kant; }));
  }

  /** Drar slangen uppåt eller över till andra sidan? Vid en mur som båda är framför gör den inte det, för då kom de över utan att lösa pusslet. */
  private drasOver(h: HundLage, van: HundLage) {
    return van.y > h.y + 0.5 || !this.murar.some((z) => Math.abs(h.z - z) < H.vidMur && (h.z - z) * (van.z - z) > 0);
  }

  /** Slangen drar. Ju längre den sträcks desto mindre kan hundarna simma isär, och till sist drar den ihop dem. Den ena halvan av ändringen är hundens egen. */
  private dra(h: HundLage, van: HundLage, haller: boolean) {
    const K = this.krok, [px, py, pz] = K ? [K.x, klam(h.y, ...K.y), K.z] : [van.x, van.y, van.z];
    const nx = h.x - px, ny = h.y - py, nz = h.z - pz, n = Math.hypot(nx, ny, nz) || 1;
    let langd = n, ut = (h.vx * nx + h.vy * ny + h.vz * nz) / n;
    if (K) {
      const wx = van.x - px, wy = van.y - klam(van.y, ...K.y), wz = van.z - pz, w = Math.hypot(wx, wy, wz) || 1;
      // Det som är lindat mer än ett halvt varv kostar ingen längd. Annars kunde den som simmar runt, runt linda in sig så hårt att ingen kommer därifrån.
      langd += w + (K.lindas ? 0 : Math.min(this.runt, H.lindat) * K.r) - (K.langre ?? 0);
      ut += (van.vx * wx + van.vy * wy + van.vz * wz) / w;
    } else ut -= (van.vx * nx + van.vy * ny + van.vz * nz) / n;
    const spand = (langd - H.slapp) / (H.langd - H.slapp);
    this.spand = klam(spand, 0, 1.4);
    if (spand <= 0 || haller) return;
    const far = spand < 1 ? 2 * H.fart * (1 - spand) : (1 - spand) * 7, mycket = ut - far;
    if (mycket <= 0) return;
    // Håller vännen fast i något är det bara den här som ger efter.
    const del = (mycket * (van.fast ? 1 : 0.5)) / n;
    h.vx -= nx * del;
    h.vy -= ny * del * (this.sim[this.v.hundar.indexOf(h)].botten && ny > 0 ? 0 : 1);
    h.vz -= nz * del;
  }

  /** När båda har rört sig: har slangen lagt sig runt något, eller släppt? */
  steg() {
    const [a, b] = this.v.hundar;
    if (a.ombord || b.ombord) return void ((this.krok = null), (this.spand = 0));
    for (const k of this.krokar) {
      const da = Math.hypot(a.x - k.x, a.z - k.z), db = Math.hypot(b.x - k.x, b.z - k.z), fore = this.vinkel.get(k.id), nu = Math.atan2(b.z - k.z, b.x - k.x) - Math.atan2(a.z - k.z, a.x - k.x);
      if (da + db > H.langd + 2 || !k.kan()) {
        this.vinkel.delete(k.id);
        if (this.krok === k) this.slapp();
        continue;
      }
      let v = fore === undefined ? kortast(nu) : fore + kortast(nu - fore);
      const hojd = (a.y * db + b.y * da) / (da + db || 1) + 0.7, haller = this.krok === k;
      // Slangen kan bara lägga sig runt den när den är på rätt höjd. Annars går den över eller under.
      if (Math.abs(v) > Math.PI && ((!haller && (this.krok || hojd < k.y[0] || hojd > k.y[1])) || (haller && !k.kant && hojd > k.y[1] + 0.9))) v = kortast(nu);
      // Det som är lindat längre än så räknar saken själv.
      if (k.lindas && Math.abs(v) > 3 * Math.PI) v -= Math.sign(v) * PI2;
      this.vinkel.set(k.id, v);
      // Den släpper lite senare än den tar, annars fladdrar den av och på när slangen är precis rak.
      const om = Math.abs(v) > Math.PI - (haller ? 0.25 : 0);
      if (om && !haller) {
        this.krok = k;
        this.bygg.hand('hav:hakar', k.x, k.y[0], k.z);
      } else if (!om && haller) this.slapp();
      if (om) (this.runt = klam(Math.abs(v) - Math.PI, 0, PI2)), (this.varv = v);
    }
    this.glidAv();
  }
  /** Vill båda åt samma håll men kommer ingenstans, glider slangen av kroken efter en stund. Annars satt de fast där tills någon simmade tillbaka runt. */
  private glidAv() {
    const k = this.krok, [p, q] = this.sim, [a, b] = this.v.hundar, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, vp = Math.hypot(...p.vill), vq = Math.hypot(...q.vill);
    const bort = k && this.spand > 0.9 && Math.min(vp, vq) > 0.4 && p.vill[0] * q.vill[0] + p.vill[1] * q.vill[1] > 0.5 * vp * vq;
    this.villBort = Math.max(0, this.villBort + (bort ? DT : -DT));
    if (!k || !this.villBort || Math.hypot(x - this.fran[0], z - this.fran[1]) > 1) return void ((this.villBort = 0), (this.fran = [x, z]));
    if (this.villBort < this.haller(0)) return;
    this.vinkel.set(k.id, kortast(this.varv));
    this.slapp();
  }
  /** Är slangen sträckt till en vän som har stannat? Då har hunden inte kört fast, den väntar bara på den som inte följer med. */
  vantar(i: H2) { return this.spand > 0.8 && Math.hypot(...this.sim[i ? 0 : 1].vill) < 0.2; }
  /** Så länge håller kroken emot åt det håll som hunden vill, i sekunder. */
  haller(i: H2) {
    const [x, z] = this.sim[i].vill;
    return (z < -0.5 * Math.hypot(x, z) && this.krok?.fram) || H.glidAv;
  }
  private slapp() {
    if (this.krok) this.bygg.hand('hav:slapper', this.krok.x, this.krok.y[0], this.krok.z);
    this.krok = null;
    this.runt = 0;
  }
  /** Drar hunden åt det hållet? Uppåt räknas simtagen. */
  drar(i: H2, hall: 'upp' | [number, number]) {
    const q = this.sim[i];
    return hall === 'upp' ? q.tag < 0.7 : q.vill[0] * hall[0] + q.vill[1] * hall[1] > 0.4;
  }
}
