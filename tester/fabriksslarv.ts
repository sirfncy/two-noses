/**
 * Slarviga spelare i Godisfabriken: de som trycker hela tiden, håller knappen nere hela vägen, rusar i förväg, gör vännens jobb eller alltid är sena.
 * `starter` spelar igenom kapitlet en gång och sparar vid skålarna, och `vid` spelar fram till ett moment därifrån.
 */
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Sparat, Varld } from '../src/regler/varld';
import { godisfabriken as bana } from '../src/varldar/godisfabriken';
import { spelare } from './spela';

export const { skapa, vidSkal } = spelare(bana);
export const S = INST.steg;
export function tarning(fro: number) { let q = fro; const s = () => (q = (q * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 6; i++) s(); return s; }
class Kunnig extends Kompis {
  constructor(extra = false) { super(true, extra); }
  override las(v: Varld, i: 0 | 1): Styrning { const s = super.las(v, i); return this.fastnat(v, i, s) ? { ...s, hamtas: true } : s; }
}
/** En människa: sen med allt, och ser sig om en stund vid varje nytt moment. */
export class Manniska {
  k = new Kunnig(); sen: number; tryck: Styrning[] = [];
  vila = 0; vaknar = 0; haller = 0; paus = 0; hoppar = 0; sikte: Styrning = STILLA; mom = ''; ser = 0;
  constructor(fro: number, readonly funderar = 1.2, readonly ensam = false) { this.sen = Math.round((0.25 + tarning(fro * 7577)() * 0.2) / S); }
  las(v: Varld, i: 0 | 1): Styrning {
    const m = v.moment(), h = v.hundar[i];
    if ((m?.id ?? '') !== this.mom) (this.mom = m?.id ?? ''), (this.ser = Math.round(this.funderar / S));
    let vill = --this.hoppar >= 0 ? this.sikte : this.k.las(v, i);
    if (this.ensam && m && !vill.x && !vill.z && !vill.formaga && !vill.hallerFormaga && !h.ombord && !h.fast && h.z > m.z + 6) vill = { ...vill, z: -1, x: Math.max(-1, Math.min(1, -h.x * 0.4)) };
    const gar = Math.hypot(vill.x, vill.z) > 0.1, { sen } = this;
    if (vill.hopp && !gar && this.hoppar < 0) (this.hoppar = sen), (this.sikte = { ...vill, hopp: 0, formaga: 0 });
    this.vila = gar ? this.vila : this.vila + 1;
    this.vaknar = !gar ? 0 : this.vila > 20 ? this.vaknar + 1 : sen;
    if (this.vaknar >= sen && gar) this.vila = 0;
    this.haller = vill.hallerFormaga ? this.haller + 1 : 0;
    this.tryck.push(vill);
    const da = this.tryck.length > sen ? this.tryck.shift()! : STILLA, ser = this.ser-- > 0 && !h.ombord && !h.fast && h.paMarken, gang = gar && this.vaknar >= sen && !ser;
    const nu: Styrning = { ...vill, x: gang ? vill.x : 0, z: gang ? vill.z : 0, hopp: gang ? vill.hopp : this.hoppar === 0 ? 1 : 0, formaga: da.formaga && this.paus <= 0 ? 1 : 0, hallerFormaga: this.haller >= sen };
    this.paus = nu.formaga ? 18 : this.paus - 1;
    return nu;
  }
}
export type Satt = 'vanlig' | 'still' | 'rusar' | 'mosar' | 'slapper' | 'bakat' | 'fel' | 'haller' | 'hoppar' | 'klocka' | 'segE' | 'segK' | 'segast';
export const SATT: Satt[] = ['vanlig', 'still', 'rusar', 'mosar', 'slapper', 'bakat', 'fel', 'haller', 'hoppar', 'klocka'];
/** En slarvig människa. Först stökig i `tid` sekunder, sedan som vanligt, men den som mosar, släpper eller håller fortsätter med det hela tiden. */
export class Slarvig {
  jag: Manniska; van = new Kunnig(); s; n = 0; slapp = 0; rx = 0; borta = 0;
  constructor(readonly satt: Satt, fro: number, ensam: boolean, readonly tid = 14) { this.jag = new Manniska(fro, 0.6, ensam); this.s = tarning(fro * 7919 + 17); }
  /** Den som alltid är lika sen: 0,8 sekunder, eller 1,2 för den segaste. */
  private seg(i: 0 | 1) { return this.satt === 'segast' ? 1.2 : (this.satt === 'segE') === (i === 0) && this.satt.startsWith('seg') ? 0.8 : 0; }
  las(v: Varld, i: 0 | 1): Styrning {
    const { satt, s } = this, stokig = this.n++ * S < this.tid, h = v.hundar[i];
    if (this.seg(i)) this.jag.sen = Math.round(this.seg(i) / S);
    const vill = this.jag.las(v, i);
    if (satt === 'vanlig' || satt.startsWith('seg')) return vill;
    if (satt === 'mosar') return { ...vill, formaga: this.n % 11 === 0 ? 1 : 0, hopp: vill.hopp || (s() < 0.01 ? 1 : 0) };
    if (satt === 'haller') return { ...vill, hallerFormaga: this.n % 210 > 25, formaga: vill.formaga || (this.n % 90 === 0 ? 1 : 0) };
    if (satt === 'hoppar') return { ...vill, hopp: h.paMarken && s() < 0.12 ? 1 : vill.hopp };
    if (satt === 'slapper') {
      if (vill.hallerFormaga && this.slapp <= 0 && s() < 0.012) this.slapp = 12 + s() * 40;
      if (this.borta <= 0 && s() < 0.002) (this.borta = 60 + s() * 90), (this.rx = s() * Math.PI * 2);
      this.slapp--; this.borta--;
      return { ...vill, hallerFormaga: vill.hallerFormaga && this.slapp <= 0, ...(this.borta > 0 && !h.ombord ? { x: Math.sin(this.rx), z: Math.cos(this.rx) } : {}) };
    }
    // Trycker i takt, helt utan att bry sig om vad som händer.
    if (satt === 'klocka') return { ...vill, formaga: this.n % 45 === 0 ? 1 : 0 };
    if (!stokig) return vill;
    if (satt === 'still') return STILLA;
    if (this.n % 40 === 1) this.rx = (s() - 0.5) * 1.6;
    if (satt === 'rusar') return { x: this.rx, z: -1, hopp: s() < 0.03 ? 1 : 0, formaga: s() < 0.02 ? 1 : 0, hallerFormaga: false };
    if (satt === 'bakat') return { x: this.rx, z: 1, hopp: s() < 0.02 ? 1 : 0, formaga: s() < 0.02 ? 1 : 0, hallerFormaga: false };
    // Fel hund på fel plats: går dit vännen ska och trycker där.
    const m = v.moment(), mal = m && (v.typer[i].formaga === 'skall' ? m.klibb : m.skall)(v, i ? 0 : 1);
    if (!mal) return vill;
    const dx = mal.x - h.x, dz = mal.z - h.z, d = Math.hypot(dx, dz);
    return { x: d < 0.6 ? 0 : dx / d, z: d < 0.6 ? 0 : dz / d, hopp: 0, formaga: d < 1 && this.n % 40 === 0 ? 1 : 0, hallerFormaga: d < 1 };
  }
}
export type Lag = 'mm' | 'mK' | 'mE';
/** mm är två människor, mK är människan som Kåda med datorns Echo och mE människan som Echo med datorns Kåda. */
export const LAG: Lag[] = ['mm', 'mK', 'mE'];
/** Sparningen vid varje skål i ett vanligt spel, och vilka moment som börjar efter den. */
export interface Start { id: string; sparat: Sparat | undefined }
/** Står båda på golvet? Vid pressen sitter den lilla redan i sin kula. */
const klara = (v: Varld) => v.hundar.every((h) => (h.paMarken && !h.ombord && !h.bubbla) || v.moment()?.id === 'pressen');
export async function starter(): Promise<Start[]> {
  const v = await skapa(), k = [new Kompis(true), new Kompis(true)], ut: Start[] = [];
  let nu = '', forr: Start = { id: '', sparat: undefined }, sparat: Sparat | undefined, skal = 0;
  for (let n = 0; n < 340 / S && !v.klar; n++) {
    const m = v.moment()?.id ?? '';
    if (v.skal !== skal) (skal = v.skal), (sparat = JSON.parse(JSON.stringify(v.sparning())));
    // Ett moment där någon åker med något hela tiden, som i pressen, räknas med när det är slut.
    if (forr.id && m !== forr.id && forr.id !== nu) ut.push(forr);
    if (m !== forr.id) forr = { id: m, sparat };
    if (m && m !== nu && klara(v)) (nu = m), ut.push({ id: m, sparat });
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  }
  return ut;
}
const nrPa = (id?: string) => (id ? bana.moment.findIndex((m) => m.id === id) : 999);
/** Spelar fram till momentet från skålen före, med två som kan. */
export async function vid(q: Start) {
  const v = await skapa(q.sparat && JSON.parse(JSON.stringify(q.sparat))), k = [new Kompis(true), new Kompis(true)];
  for (let n = 0; n < 200 / S && !(nrPa(v.moment()?.id) >= nrPa(q.id) && klara(v)); n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  return v;
}
/** Är momentet förbi? */
export const forbi = (v: Varld, q: Start) => v.klar || nrPa(v.moment()?.id) > nrPa(q.id);
