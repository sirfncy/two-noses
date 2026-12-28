import { stjarnsmall } from '../samspel';
import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, DT, HUND, Ihop, klam, lugnet, type Del, type I, type P2, type Rum, type Glid } from './grund';
import type { Krafterna } from './krafterna';

const B = INST.kontor.blacket;
/** Glasplattorna i golvet, två och två. Trycker båda samtidigt sveper ljuset, och då byter de storlek. Den lilla står till vänster. */
export const PLATTOR = { x: 1.9, r: 1.05, z: [-474.8, -497] } as const;
/** Bläckdammen från en flaska som har vält. Den är för djup för alla utom den som är jättestor. */
export const BLACK = { z0: -478.5, z1: -493.5, golv: -0.28 } as const;
/** De tre stora stämplarna som dunkar ner i bläcket, tätare och tätare. `d` är hur tjocka de är. */
export const STAMPLAR = { z: [-482.4, -486.8, -491.2], d: 1.5, y: 3.6 } as const;

/**
 * Kopiatorplattorna och bläcket. Den lilla blir jättestor och vadar, och den stora blir så liten att hon får rida på hans rygg.
 * Stämplarna spärrar vägen. När en är högst upp skäller han loss haken medan hon drar i den med svansen, i samma ögonblick, och då blir stämpeln kvar där uppe.
 * Haken håller bara en liten stund innan den slinter, så han måste vada in under med en gång. Är han väl under far stämpeln upp för gott.
 * När en stämpel slår ner i bläcket kommer det en våg. Den första är låg, men sedan måste han hoppa över den medan hon håller i sig.
 */
export class Blacket implements Del {
  klar: boolean;
  readonly ihop = new Ihop();
  /** Sekunder sedan ljuset svepte över plattorna, för varje par, eller 99. */
  readonly svep: [number, number] = [99, 99];
  /** Den stora rider på den lillas rygg, eller är på väg upp. */
  rider = false;
  private upp = false;
  /** Vilka stämplar som sitter fast där uppe, och takten som de går i. */
  readonly fast: [boolean, boolean, boolean] = [false, false, false];
  takt = 0;
  /** Så stor del av tiden haken orkar som har gått, från 0 till 1, och vilka de redan har kommit under. */
  readonly slinter: [number, number, number] = [0, 0, 0];
  readonly forbi: [boolean, boolean, boolean] = [false, false, false];
  /** Varje stämpels egen takt börjar om när haken slinter. */
  private fas: [number, number, number] = [0, 0.37, 0.74];
  /** Så många gånger en hake har slintit. För varje gång håller de längre. */
  readonly haken = { missar: 0 };
  /** Vågen från stämpeln som är i tur: var den är, om den är på väg, och hur hög den är (0 är inte alls). Sedan så många gånger någon har tappat fotfästet. */
  readonly vagen = { z: 0, pa: false, hog: 0, missar: 0 };
  /** Den stora håller i sig, och så länge sedan hon släppte. */
  haller = false;
  private slappt = 9;
  /** Hur blå de är av bläcket, från 1 till 0. */
  readonly bla: [number, number] = [0, 0];
  /** Sekunder sedan ett försök vid stämpeln gick snett. */
  miss = 99;
  private spar;
  private redo = 0;
  private andra = 99;
  /** Så många slag stämpeln har gjort medan de har stått framför den. */
  private slagit = 0;
  constructor(private r: Rum, private krafter: Krafterna) {
    this.klar = r.bygg.lost('blacket');
    if (this.klar) this.fast.fill(true), this.forbi.fill(true);
    r.bygg.block({ x: 0, topp: BLACK.golv, z: (BLACK.z0 + BLACK.z1) / 2, b: 28, h: 0.4, d: BLACK.z0 - BLACK.z1 + 0.6, typ: 'osynlig' });
    this.spar = STAMPLAR.z.map((z) => r.bygg.block({ x: 0, topp: 6, z, b: 28, h: 7, d: STAMPLAR.d, typ: 'osynlig' }));
    this.lagg();
  }
  private lagg() { this.spar.forEach((q, n) => q.form.setEnabled(!this.fast[n])); }
  private get lugn() { return this.ihop.lugn; }
  iBlacket = (h: { z: number }) => h.z < BLACK.z0 && h.z > BLACK.z1;
  get jatte() { const { v, liten } = this.r; return v.typer[liten].kropp.hojd > 1.4; }
  /** Stämpeln som är närmast i tur, eller 3 när alla sitter fast. */
  get nasta() { const n = this.fast.indexOf(false); return n < 0 ? 3 : n; }
  /** Hur högt stämpel n är: 1 högst upp och 0 nere i bläcket. Den faller fort, vilar och reser sig sakta. */
  hojd(n: number): number {
    if (this.fast[n]) return 1;
    const uppe = B.uppe[n] / B.varv[n], f = (this.takt / B.varv[n] + this.fas[n]) % 1;
    if (f < uppe) return 1;
    const q = (f - uppe) / (1 - uppe);
    return q < 0.16 ? 1 - (q / 0.16) ** 2 : q < 0.42 ? 0 : (q - 0.42) / 0.58;
  }
  /** Hur länge till den är högst upp, i sekunder. */
  private kvar(n: number) { const f = (this.takt / B.varv[n] + this.fas[n]) % 1; return this.fast[n] ? 9 : (B.uppe[n] / B.varv[n] - f) * B.varv[n]; }
  /** Står de framför stämpeln som är i tur? */
  get vid() { const n = this.nasta, L = this.r.v.hundar[this.r.liten]; return n < 3 && this.rider && L.z < STAMPLAR.z[n] + STAMPLAR.d / 2 + 2.6 && L.z > STAMPLAR.z[n]; }
  /** Plattan hunden står på: 0 eller 1, annars −1. */
  platta(h: HundLage, i: I) { return h.paMarken && h.y < 0.3 && !h.ombord ? PLATTOR.z.findIndex((z) => avst(h, (i === this.r.liten ? -1 : 1) * PLATTOR.x, z) < PLATTOR.r) : -1; }
  private oppen(p: number) { return p >= 0 && this.svep[p] > 1.6 && (p === 0 ? !this.klar : true); }
  handling(h: HundLage, i: I) {
    const { liten, stor, v } = this.r;
    if (this.vid) return { typ: 'egen' as const, id: 'stampel' };
    if (this.oppen(this.platta(h, i))) return { typ: 'egen' as const, id: 'plattan' };
    return i === stor && !this.rider && !this.klar && this.jatte && v.typer[stor].storlek === 'liten' && avst(h, v.hundar[liten].x, v.hundar[liten].z) < 2.4 ? { typ: 'egen' as const, id: 'ryggen' } : null;
  }
  /** Den som rider har sin vanliga knapp, och vid stämpeln drar hon i haken med den. */
  formaga(h: HundLage, i: I) { if (this.rider && this.vid) this.gor(h, i, 'stampel'); }
  gor(h: HundLage, i: I, id: string) {
    const { bygg, bagar, liten, v } = this.r;
    if (id === 'ryggen') { const L = v.hundar[liten]; this.upp = true; bygg.hand('kontor:uppryggen', h.x, h.y, h.z, i); bagar.starta(i, [L.x, L.y + v.typer[liten].kropp.hojd * B.sits, L.z], 0.4, 0.5, { klart: () => { this.upp = false; if (this.jatte && !this.klar) (this.rider = true), (h.ombord = 'ryggen'); } }); }
    if (id === 'plattan') {
      const p = this.platta(h, i), van = this.platta(v.hundar[i ? 0 : 1], i ? 0 : 1);
      bygg.hand('kontor:platta', h.x, 0.2, h.z, i);
      if (van !== p || !this.ihop.tryck(i)) return;
      this.svep[p] = 0;
      bygg.hand('kontor:svep', 0, 0.4, PLATTOR.z[p]);
      stjarnsmall(v, bygg, this.ihop.isar, 0, 1.6, PLATTOR.z[p]);
    }
    if (id === 'stampel') {
      const n = this.nasta, z = STAMPLAR.z[n];
      // Medan stämpeln faller och vågen kommer håller hon i sig med samma knapp. Då är det inget försök med haken.
      if (i !== liten && this.kvar(n) <= 0 && (this.vagen.pa || this.hojd(n) === 0)) return;
      bygg.hand(i === liten ? 'kontor:hakskall' : 'kontor:hakdrag', h.x, 2.6, z, i);
      if (this.kvar(n) <= 0) return void this.missa();
      if (!this.ihop.tryck(i)) return;
      this.fast[n] = true;
      this.slinter[n] = 0;
      this.redo = this.slagit = 0;
      this.lagg();
      bygg.hand('kontor:stampelfast', 0, STAMPLAR.y, z, undefined, n);
      stjarnsmall(v, bygg, this.ihop.isar, 0, STAMPLAR.y - 1, z);
      bygg.framsteg();
    }
  }
  /** Haken håller en stund. Den som har kommit in under stämpeln är förbi, annars faller den igen. */
  private haka(n: number) {
    const L = this.r.v.hundar[this.r.liten], z = STAMPLAR.z[n];
    if (L.z < z + STAMPLAR.d / 2 + 0.9) return void (this.forbi[n] = true);
    this.slinter[n] = Math.min(1, this.slinter[n] + DT / (B.haller[n] * lugnet(this.haken.missar, B.lugnare)));
    if (this.slinter[n] < 1) return;
    this.fast[n] = false;
    this.slinter[n] = 0;
    this.fas[n] = (B.uppe[n] / B.varv[n] - ((this.takt / B.varv[n]) % 1) + 1) % 1;
    this.haken.missar++;
    this.miss = 0;
    this.lagg();
    this.r.bygg.hand('kontor:hakslinter', 0, STAMPLAR.y, z, undefined, n);
  }
  /** Vågen rullar mot dem. Han ska vara i luften när den kommer, och hon ska hålla i sig. */
  private vaga() {
    const { v, bygg, bagar, liten, stor } = this.r, w = this.vagen, L = v.hundar[liten], forr = w.z;
    if (!w.pa) return;
    w.z += (B.vag.fart / lugnet(w.missar, B.vag.lugnare)) * DT;
    if (w.z > BLACK.z0 - 0.3) return void (w.pa = false);
    if (!this.rider || w.hog < 1 || w.missar >= B.vag.sista || L.z <= forr || L.z > w.z) return;
    const blot = L.y < BLACK.golv + B.vag.hojd, tappar = !this.haller && this.slappt > B.vag.nad;
    if (!blot && !tappar) return void bygg.hand('kontor:overvagen', L.x, 0.5, L.z, liten);
    w.missar++;
    // Den har brutit mot dem och orkar inte mer. Samma våg tar ingen två gånger.
    w.hog = 0.45;
    bygg.hand('kontor:vagtraff', L.x, 0.6, L.z, blot ? liten : stor);
    if (blot) return bagar.starta(liten, [L.x, BLACK.golv, Math.min(L.z + B.vag.bort, BLACK.z0 - 0.6)], 0.45, 0.5, { vinkel: L.vinkel });
    // Hon far upp i luften, slår en volt och landar på hans rygg igen.
    this.rider = false;
    this.upp = true;
    bagar.starta(stor, [L.x, L.y + v.typer[liten].kropp.hojd * B.sits, L.z], 0.75, 1.7, { snurr: 1, vinkel: L.vinkel, klart: () => { this.upp = false; if (this.jatte && !this.klar) (this.rider = true), (v.hundar[stor].ombord = 'ryggen'); } });
  }
  private missa() {
    if (this.miss < 0.6) return;
    this.miss = 0;
    this.ihop.missar++;
    this.r.bygg.hand('kontor:nix', 0, 2, STAMPLAR.z[Math.min(2, this.nasta)]);
  }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    const { bygg, bagar, liten, stor, v } = this.r, L = v.hundar[liten];
    // Den som har blivit uppkastad följer med ryggen dit den går.
    if (i === stor && this.upp && bagar.pa[stor]) Object.assign(bagar.pa[stor]!, { till: [L.x, L.y + v.typer[liten].kropp.hojd * B.sits, L.z] });
    if (i === stor) (this.haller = s.hallerFormaga || s.formaga > 0), (this.slappt = this.haller ? 0 : this.slappt + DT);
    if (i === stor && this.rider) {
      const y = L.y + v.typer[liten].kropp.hojd * B.sits;
      // Framme på andra sidan hoppar hon ner. Blir han vanlig igen ramlar hon av.
      if (L.z < BLACK.z1 - 1 || !this.jatte || (s.hopp > 0 && !this.iBlacket(L))) {
        this.rider = false;
        bagar.starta(i, L.z < BLACK.z1 ? [L.x + (L.x > 0 ? -1.7 : 1.7), 0, Math.min(L.z, BLACK.z1 - 0.7) - 0.4] : [L.x + 1.6, 0, Math.max(L.z, BLACK.z0 + 1.4)], 0.45, 0.5);
        return true;
      }
      Object.assign(h, { x: L.x - Math.sin(L.vinkel) * 0.12, y, z: L.z - Math.cos(L.vinkel) * 0.12, vx: L.vx, vy: 0, vz: L.vz, vinkel: L.vinkel, paMarken: true, ombord: 'ryggen', fast: '', knuffar: false });
      bygg.knapp(i, s);
      return true;
    }
    // Alla andra går till botten, och bläcket skvätter upp dem på land igen.
    if (!this.iBlacket(h) || h.y > -0.2 || h.bubbla || this.klar || (i === liten && this.jatte)) return false;
    this.bla[i] = 1;
    bygg.hand('kontor:blackplums', h.x, 0, h.z, i);
    // Är alla stämplar uppe och vännen redan över hamnar den på samma sida som vännen, så att ingen behöver börja om.
    const over = this.nasta === 3 && v.hundar[i ? 0 : 1].z < BLACK.z1;
    bagar.starta(i, [klam(h.x, -5, 5), 0, over ? BLACK.z1 - 1.7 : BLACK.z0 + 1.7], 0.8, 1.9, { snurr: 1 });
    return true;
  }
  steg() {
    const { v, bygg, liten, stor } = this.r;
    for (const i of HUND) if (this.bla[i] > 0 && v.hundar[i].paMarken) this.bla[i] = Math.max(0, this.bla[i] - DT / B.bla);
    this.miss += DT;
    for (const p of [0, 1]) {
      const forr = this.svep[p];
      this.svep[p] += DT;
      if (forr >= B.efter || this.svep[p] < B.efter) continue;
      // Först blir den lilla jättestor och den stora pytteliten, och vid de andra plattorna blir det tvärtom.
      if (p === 0) this.krafter.kopiera(liten, B.jatte, B.tid * this.lugn), this.krafter.kopiera(stor, B.pytte, B.tid * this.lugn);
      else this.krafter.vanlig(liten), this.krafter.kopiera(stor, B.storjatte, B.tid * this.lugn);
      bygg.hand('kontor:vaxer', v.hundar[p ? stor : liten].x, 1, PLATTOR.z[p], p ? stor : liten);
    }
    const sent = this.ihop.steg() !== null;
    if (this.klar || !v.hundar.some((h) => h.z < -468)) return;
    const forr = STAMPLAR.z.map((_, n) => this.hojd(n));
    this.takt += DT / this.lugn;
    for (const n of [0, 1, 2]) if (this.fast[n] && !this.forbi[n]) this.haka(n);
    STAMPLAR.z.forEach((z, n) => {
      if (forr[n] <= 0 || this.hojd(n) > 0) return;
      bygg.hand('kontor:dunk', 0, 0.2, z, undefined, n);
      if (n === this.nasta) Object.assign(this.vagen, { z: z + STAMPLAR.d / 2, pa: true, hog: n ? 1 : 0.45 });
      // Den som alltid är sen trycker när vågen redan kommer, och det syns inte som ett försök. Därför är också varje slag efter det andra en miss.
      if (n === this.nasta && this.vid && ++this.slagit > 2) this.ihop.missar++;
    });
    this.vaga();
    if (sent) this.miss = 0, bygg.hand('kontor:nix', 0, 2, STAMPLAR.z[Math.min(2, this.nasta)]);
    // Tar kraften slut ute i bläcket räcker den ändå så länge de är där: båda ska upp först.
    if (this.iBlacket(v.hundar[liten]) && this.jatte && this.rider) for (const i of HUND) this.krafter.kopia[i] = Math.max(this.krafter.kopia[i], 1);
    if (this.nasta < 3 || !v.hundar.every((h) => h.z < BLACK.z1 - 0.4 && h.paMarken) || this.rider) return;
    this.klar = true;
    bygg.framsteg();
  }
  glider(): Glid[] { return [[this, ['takt']], [this.slinter, ['0', '1', '2']], [this.bla, ['0', '1']], ...(this.vagen.pa && this.vagen.z > STAMPLAR.z[Math.min(2, this.nasta)] + STAMPLAR.d / 2 + 0.2 ? [[this.vagen, ['z']] as Glid] : [])]; }
  losta() { return this.klar ? ['blacket'] : []; }

  // ---------- Datorns hund ----------
  /** Trycker ihop med vännen när båda står rätt. `fritt` är om det är rätt ögonblick. */
  private tryck(i: I, s: Styrning, ledare: boolean, redo: boolean, fritt: boolean): Styrning {
    this.redo = redo ? this.redo + DT / 2 : 0;
    const van = this.ihop.sedan[i ? 0 : 1] < 90;
    return this.ihop.dator(i, ledare, fritt || van ? this.redo : 0) && (fritt || van) ? { ...s, formaga: 1 } : { ...s, x: 0, z: 0 };
  }
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    const { v, liten, stor } = this.r, h = v.hundar[i], van = v.hundar[i ? 0 : 1], id = v.moment()?.id;
    this.andra += DT;
    if (h.bubbla || (id !== 'blacket' && id !== 'jalusin')) return null;
    const p = this.platta(h, i), vp = this.platta(van, i ? 0 : 1), behov = this.behov;
    if (behov === p && p >= 0 && avst(h, (i === liten ? -1 : 1) * PLATTOR.x, PLATTOR.z[p]) < 0.6) return this.tryck(i, s, ledare, vp === p, this.svep[p] > 1.8);
    if (this.klar || id !== 'blacket' || behov >= 0) return null;
    // Han hoppar när vågen är nästan framme, och hon håller i sig medan den går förbi.
    const w = this.vagen, bort = v.hundar[liten].z - w.z, vag = this.rider && w.pa && w.hog === 1 && bort > -0.5;
    if (vag && i === liten && h.paMarken && bort < B.vag.fart * 0.3) return { ...s, x: 0, z: 0, hopp: 1 };
    if (vag && i === stor) return { ...s, x: 0, z: 0, hallerFormaga: bort < B.vag.fart * 0.45 };
    if (this.vid) return this.tryck(i, s, ledare, true, this.kvar(this.nasta) > (ledare ? 0.38 : 0.1) && this.hojd(this.nasta) === 1);
    if (i === stor) return !this.rider && !this.upp && avst(h, van.x, van.z) < 2.2 && van.z < PLATTOR.z[0] ? { ...s, formaga: 1 } : null;
    // Den jättestora väntar in henne vid kanten och vadar sedan rakt fram till nästa stämpel.
    if (!this.rider) return h.z < BLACK.z0 + 1.6 ? { ...s, x: 0, z: 0 } : null;
    const mal: P2 = [0, this.nasta < 3 ? STAMPLAR.z[this.nasta] + STAMPLAR.d / 2 + 1.6 : BLACK.z1 - 2], d = avst(h, ...mal) || 1;
    return { ...s, x: ((mal[0] - h.x) / d) * Math.min(1, d), z: ((mal[1] - h.z) / d) * Math.min(1, d) };
  }
  /** Vilka plattor de behöver ställa sig på nu, eller −1. */
  get behov(): number {
    const { v, liten, stor } = this.r, { kopia, gang } = this.krafter;
    // Är båda redan över ska ingen vända om, fast kraften nästan är slut.
    if (!this.klar && this.nasta === 3 && v.hundar.every((h) => h.z < BLACK.z1)) return -1;
    if (!this.klar) return !this.rider && !this.upp && !(this.jatte && kopia[liten] > 3 && v.typer[stor].storlek === 'liten' && kopia[stor] > 3) && this.svep[0] > B.efter ? 0 : -1;
    return !(gang[stor] > 1 && kopia[stor] > 4) && this.svep[1] > B.efter && v.hundar[liten].z > -501 ? 1 : -1;
  }
  mal(i: I): Mal {
    const { v, liten, stor } = this.r, { behov } = this;
    if (behov >= 0) return { x: (i === liten ? -1 : 1) * PLATTOR.x, z: PLATTOR.z[behov], nara: 0.35 };
    if (this.svep[0] < B.efter) return { x: v.hundar[i].x, z: v.hundar[i].z };
    if (i === stor) return { x: v.hundar[liten].x + 1.3, z: Math.max(BLACK.z0 + 1, v.hundar[liten].z + 0.4), nara: 0.5 };
    return { x: -0.4, z: this.rider || (this.nasta === 3 && v.hundar[i].z < BLACK.z1) ? BLACK.z1 - 2 : BLACK.z0 + 1.2, nara: 0.4 };
  }
}
