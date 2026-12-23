import type { HundNr } from '../regler/platser';

/** Den förra versionen av sidan väntar på det här ordet. Den kan ligga kvar i en telefon eller på en spelskärm en stund efter en uppladdning. */
export const FORRA = 'stor';

/** hjalp: en stor bild på hundens förmåga när det tar stopp. */
export type Ikon = 'spel' | 'paus' | 'hjalp';

/** Säkra meddelanden från spelskärmen. Telefonen får bara enkla lägen: ikon och färg. */
export type FranSkarm =
  | { t: 'vard' }
  | { t: 'valj'; lediga: [boolean, boolean] }
  | { t: 'fullt' }
  | { t: 'slappt' }
  /** Spelskärmen står still en stund medan ett kapitel byggs. Telefonen väntar lugnt så länge. */
  | { t: 'bygger'; pagar: boolean }
  | { t: 'plats'; hund: HundNr; niva: typeof FORRA }
  | { t: 'lage'; ikon: Ikon; farg: string };

/** Säkra meddelanden från telefonen. */
export type FranTelefon =
  | { t: 'hej'; nyckel: string; session: string }
  | { t: 'val'; hund: HundNr; niva: typeof FORRA; session: string }
  | { t: 'dold'; dold: boolean }
  /** Båda hundarna vill tillbaka till den senaste vattenskålen. */
  | { t: 'tillbaka' };

/** På den snabba kanalen, vid sidan av styrpaketen: ['puls'], ['ping', tid], ['pong', tid]. */
export type Snabbt = ['puls'] | ['ping', number] | ['pong', number];

export const arObjekt = (m: unknown): m is Record<string, unknown> => typeof m === 'object' && m !== null && !Array.isArray(m);
export const arHund = (v: unknown): v is HundNr => v === 0 || v === 1;
export const arText = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 40;
