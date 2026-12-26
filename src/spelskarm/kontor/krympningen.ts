import { UTGANG } from '../../regler/kontor/kattkropp';
import { klam, mjuk, type P3 } from '../kameravag';

/**
 * Spelets sista stora ögonblick: medan hundarna springer in krymper världen omkring dem till vanlig storlek, ett ryck för varje språng.
 * Här finns bara tiden och måtten, så att bilden, kameran och testet läser samma svar. Allt räknas ut en gång, så att scenen kan hoppa till vilken tid som helst.
 */
/** Sekunder från det att dörren släpper: dörren går, var och en är inne och tvärstannar, de springer, sprången, och var och en är framme i famnen. */
export const IN = { gar: 0.15, inne: [3.34, 3.12], blick: 3.4, spring: 4.15, sprang: [4.3, 4.85, 5.4, 5.95, 6.5], iLuften: 0.36, famn: [7.05, 6.95], klar: 7.5 } as const;
/** Rummets skala när dörren är jättelik och när allt är som vanligt: då är hundarna 1,15 av människornas mått, precis som i öppningen. */
export const STOR = 3.2, VANLIG = 1 / 1.15;
/** Tröskelns mitt i världen, och var hundarna landar och var de möter familjen, i rummets mått. */
export const TROSKEL: P3 = [UTGANG.x, 0, UTGANG.z];
const FRAN = { x: 0, z: -2.5 }, TILL = { x: -0.05, z: -8.15 };
const { exp, cos, log } = Math;

/** Ett språng krymper världen med en liten sväng förbi målet, som något mjukt som trycks ihop. */
const ryck = (t: number) => (t <= 0 ? 0 : 1 - exp(-6.2 * t) * cos(9.5 * t));
/** 0 när allt är jättelikt, 1 när det är som vanligt. */
export const krympt = (t: number) => (t > IN.klar + 2 ? 1 : IN.sprang.reduce((s, q) => s + ryck(t - q), 0) / IN.sprang.length);
export const skalan = (t: number) => STOR * exp(log(VANLIG / STOR) * krympt(t));
/** Hur fort de springer i världen. De tar sats, håller farten och bromsar i famnen. */
const farten = (t: number) => mjuk(t, IN.spring, IN.spring + 0.45) * (1 - mjuk(t, IN.famn[1] - 0.35, IN.famn[0] + 0.12));

const STEG = 1 / 240, N = Math.ceil((IN.klar + 0.5 - IN.spring) / STEG), vag = new Float64Array(N + 1);
for (let i = 0; i < N; i++) { const t = IN.spring + (i + 0.5) * STEG; vag[i + 1] = vag[i] + (farten(t) / skalan(t)) * STEG; }
/** Hur stor del av vägen in till familjen de har sprungit. */
export function andelen(t: number) {
  const q = klam((t - IN.spring) / STEG, 0, N), i = Math.min(N - 1, Math.floor(q));
  return (vag[i] + (vag[i + 1] - vag[i]) * (q - i)) / vag[N];
}
const VAG = Math.hypot(TILL.x - FRAN.x, TILL.z - FRAN.z), MOT = { x: (TILL.x - FRAN.x) / VAG, z: (TILL.z - FRAN.z) / VAG };
/** Hur långt de har sprungit i världens mått. Marken under tassarna står stilla medan allt krymper kring dem. */
const langt = new Float64Array(N + 1);
for (let i = 0; i < N; i++) langt[i + 1] = langt[i] + (farten(IN.spring + (i + 0.5) * STEG) * STEG * VAG) / vag[N];
export function sprungit(t: number) {
  const q = klam((t - IN.spring) / STEG, 0, N), i = Math.min(N - 1, Math.floor(q));
  return langt[i] + (langt[i + 1] - langt[i]) * (q - i);
}
export interface Laget {
  /** Rummets skala och var tröskeln är i världen. */
  s: number; x: number; z: number;
  /** Hundarnas mitt i världen. Det är kring den allt krymper. */
  mitt: { x: number; z: number };
}
export function laget(t: number): Laget {
  const s = skalan(t), f = andelen(t), l = sprungit(t), mitt = { x: TROSKEL[0] + FRAN.x * STOR + MOT.x * l, z: TROSKEL[2] + FRAN.z * STOR + MOT.z * l };
  return { s, x: mitt.x - s * (FRAN.x + (TILL.x - FRAN.x) * f), z: mitt.z - s * (FRAN.z + (TILL.z - FRAN.z) * f), mitt };
}
/** Från rummets mått till världen när allt har krympt klart. */
export const HEMMA = laget(IN.klar + 9);
export const iVarlden = (l: Pick<Laget, 's' | 'x' | 'z'>, [x, y, z]: P3 | readonly [number, number, number]): P3 => [l.x + x * l.s, y * l.s, l.z + z * l.s];
