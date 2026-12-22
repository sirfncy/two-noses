import type { HundNr, Niva } from '../regler/platser';

/** hjalp: en stor bild på hundens förmåga när det tar stopp. */
export type Ikon = 'spel' | 'paus' | 'hjalp';

/** Säkra meddelanden från spelskärmen. Telefonen får bara enkla lägen: ikon, färg och mönster. */
export type FranSkarm =
  | { t: 'vard' }
  | { t: 'valj'; lediga: [boolean, boolean] }
  | { t: 'fullt' }
  | { t: 'slappt' }
  | { t: 'plats'; hund: HundNr; niva: Niva }
  | { t: 'lage'; ikon: Ikon; farg: string; monster: string };

/** Säkra meddelanden från telefonen. */
export type FranTelefon =
  | { t: 'hej'; nyckel: string; session: string }
  | { t: 'val'; hund: HundNr; niva: Niva; session: string }
  | { t: 'dold'; dold: boolean };

/** På den snabba kanalen, vid sidan av styrpaketen: ['puls'], ['ping', tid], ['pong', tid]. */
export type Snabbt = ['puls'] | ['ping', number] | ['pong', number];

export const arObjekt = (m: unknown): m is Record<string, unknown> => typeof m === 'object' && m !== null && !Array.isArray(m);
export const arHund = (v: unknown): v is HundNr => v === 0 || v === 1;
export const arNiva = (v: unknown): v is Niva => v === 'liten' || v === 'stor';
export const arText = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 40;
