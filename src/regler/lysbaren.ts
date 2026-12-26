import { INST } from '../installningar';
import type { HattLage } from './skogen';
import { hjalpen } from './skogsmorker';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Lysbäret i Dimgläntan. Den som äter det blir lätt som ett frö en stund och svävar i långa hopp, så högt att den når de höga svamparna med ben på.
 * De sover, och en sovande hatt är mjuk och håller ingen. Den som svävar kan inte väcka dem: det gör vännen nedanför, den lilla med sitt skall och den stora med ljuset i pälsen.
 * Har den tappat två svävningar räcker bäret längre, och svamparna är vakna längre.
 */
const DT = INST.steg, S = INST.skog, L = S.lysbar;
type H = 0 | 1;
export interface Lysbar { /** Numret i `frukter` i banan. */ frukt: number; stig: string; /** Benen på hattarna, i samma ordning. */ godis: number[]; /** Bäret räcker bara hit: en vägg så länge någon svävar, så att ingen flyger över porten. */ vagg: { z: number; x: number; b: number } }

export class LysbarLage {
  readonly hattar: HattLage[];
  missar = 0;
  /** Sekunder i luften, för var och en. */
  readonly luft: [number, number] = [0, 0];
  private svavade: [boolean, boolean] = [false, false];
  private tagna = 0;
  private vagg: Kroppen;
  constructor(readonly d: Lysbar, stig: { hattar: HattLage[] }, private v: Varld, private bygg: Byggare, private sk: H, private kl: H, private lyser: () => boolean) {
    this.hattar = stig.hattar;
    this.vagg = bygg.block({ x: d.vagg.x, z: d.vagg.z, b: d.vagg.b, d: 0.4, topp: 16, h: 18, typ: 'osynlig' });
    this.vagg.form.setEnabled(false);
  }
  /** Sekunder kvar som hunden är lätt. */
  latt(i: H) {
    const q = this.v.frukt?.har[i];
    return q?.sort === 'lysbar' ? q.kvar : 0;
  }
  /** Den som svävar, eller null. */
  get svavar(): H | null {
    return this.latt(0) > 0 ? 0 : this.latt(1) > 0 ? 1 : null;
  }
  /** Den svamp som står på tur: den närmaste där benet är kvar. */
  tur(i: H) {
    const h = this.v.hundar[i], kvar = this.hattar.filter((_, n) => !this.v.godis.has(this.d.godis[n]));
    return kvar.sort((a, b) => Math.hypot(a.h.x - h.x, a.h.z - h.z) - Math.hypot(b.h.x - h.x, b.h.z - h.z))[0] ?? null;
  }
  get klar() {
    return this.d.godis.every((n) => this.v.godis.has(n));
  }
  /** Skallet väcker en svamp i närheten. Är ingen lätt blinkar den bara till, så att man ser vad skallet gör. */
  skall(h: HundLage, i: H) {
    if (this.latt(i)) return;
    this.hattar.forEach((k, n) => {
      if (Math.hypot(k.h.x - h.x, k.h.z - h.z) > INST.forma.radie || h.y > 1.5) return;
      if (k.kvar <= 0) this.bygg.hand('skog:lysstig', k.h.x, k.y, k.h.z, i, n);
      k.kvar = this.svavar === null ? L.glimt : L.vaken + L.lugnare * hjalpen(this.missar);
    });
  }
  /** Lyser den stora upp svampen underifrån? */
  belyst(k: HattLage) {
    const h = this.v.hundar[this.kl];
    return this.lyser() && !this.latt(this.kl) && h.y < 1.5 && Math.hypot(k.h.x - h.x, k.h.z - h.z) < L.under;
  }
  /** Så stor del av tyngden hunden känner: uppåt lite, och på väg ner singlar den som ett frö. */
  tyngd(h: HundLage, i: H) {
    if (!this.latt(i) || h.paMarken) return 1;
    // Hoppet tar inte slut där ett vanligt hopp gör det.
    this.bygg.lyft(i);
    return h.vy > 0 ? L.upp : h.vy < -L.singlar ? 0.001 : L.ner;
  }
  steg() {
    const { v, bygg } = this, tagna = this.d.godis.filter((n) => v.godis.has(n)).length;
    if (tagna > this.tagna) this.missar = 0;
    this.tagna = tagna;
    this.vagg.form.setEnabled(this.svavar !== null);
    v.hundar.forEach((h, i_) => {
      const i = i_ as H, latt = this.latt(i) > 0;
      if (latt && !this.svavade[i]) {
        this.svavade[i] = true;
        v.frukt.har[i]!.kvar += L.lugnare * hjalpen(this.missar);
        // Den som just har ätit lyser inte upp svamparna åt sig själv.
        for (const k of this.hattar) k.kvar = Math.min(k.kvar, 0.6);
      } else if (!latt && this.svavade[i]) (this.svavade[i] = false), this.klar || this.missar++;
      if (latt && !h.paMarken) {
        if (!this.luft[i] && h.vy > 0) bygg.hand('skog:svavar', h.x, h.y + 0.5, h.z, i);
        this.luft[i] += DT;
      } else this.luft[i] = 0;
    });
  }

  // ---------- Datorns hund ----------
  /** Vem som äter: spelaren om den spelar med datorn, och annars den stora. Står spelaren bara kvar gör datorns hund det. */
  private get ater(): H {
    const { ensam, utanFramsteg } = this.v;
    return this.svavar ?? (ensam === null ? this.kl : utanFramsteg > 8 ? ((1 - ensam) as H) : ensam);
  }
  /** Vart hunden ska: till bäret, eller till platsen under svampen som vännen är på väg mot. */
  mal(i: H) {
    const { v } = this, van = (1 - i) as H, f = v.frukt.lista[this.d.frukt], [m] = this.hattar;
    if (this.ater === i) return this.latt(i) ? null : { x: f.x, z: f.z, nara: 0.3 };
    const k = this.svavar === van ? this.tur(van) ?? m : m, ut = Math.sign(-k.h.x - 8.4) || 1;
    return { x: k.h.x + ut * 1.5, z: k.h.z + 0.5, nara: 0.5, gor: i === this.sk && this.svavar === van && k.kvar < 1.4 ? ('skall' as const) : undefined };
  }
  /** Den som är lätt springer till rätt avstånd, väntar på ljuset, hoppar och styr mot hatten i luften. */
  kompis(i: H, s: Styrning): Styrning | null {
    if (!this.latt(i)) return this.hjalper(i, s);
    const h = this.v.hundar[i], k = this.tur(i);
    // Har vännen gått sin väg är det inte lönt att vänta på ljuset.
    const van = this.v.hundar[1 - i];
    if (!k || Math.hypot(van.x - k.h.x, van.z - k.h.z) > 9) return null;
    const dx = k.h.x - h.x, dz = k.h.z - h.z, d = Math.hypot(dx, dz) || 1, mot = (f: number): Styrning => ({ ...s, x: (dx / d) * f, z: (dz / d) * f, hopp: 0, formaga: 0 });
    if (!h.paMarken) return mot(Math.min(1, d / 1.2));
    const uppe = h.y > 1.5;
    if (!uppe && d < 2.6) return mot(-1);
    if (!uppe && d > 4.4) return mot(1);
    return k.kvar > 1.2 && k.niva > 0.6 ? { ...mot(1), hopp: 1 } : mot(0);
  }
  /** Vännen följer med på marken och lyser upp nästa svamp, så länge någon svävar i närheten. */
  private hjalper(i: H, s: Styrning): Styrning | null {
    const van = (1 - i) as H, h = this.v.hundar[i], k = this.svavar === van ? this.tur(van) : null, m = k && Math.hypot(k.h.x - h.x, k.h.z - h.z) < 12 && this.mal(i);
    if (!m || !h.paMarken) return null;
    const dx = m.x - h.x, dz = m.z - h.z, d = Math.hypot(dx, dz), f = d > 0.5 ? Math.min(1, d) / d : 0;
    return { ...s, x: dx * f, z: dz * f, hopp: 0, formaga: 'gor' in m && m.gor && this.v.stegNr % 30 === 0 ? 1 : 0 };
  }
}
