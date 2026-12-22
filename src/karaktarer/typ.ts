import type { Kropp } from '../regler/varld';

type P3 = [number, number, number];
/** Ett avlångt klot: från, till, radie vid varje ände och hur mjukt det smälter ihop med resten. Speglas till båda sidor. */
export type Klot = [fran: P3, till: P3, r1: number, r2: number, mjuk: number];
/** Hundens form i egna mått, med nosen åt +z. Spelskärmen smälter ihop kloten till en mjuk kropp. */
export interface Figur {
  /** Från formens mått till meter i spelet. */
  skala: number;
  kropp: Klot[];
  huvud: Klot[];
  /** Här vrider sig huvudet. */
  nacke: P3;
  /** Öronen svänger från första klotets början. */
  ora: Klot[];
  /** Benen är egna delar som svänger från första klotets början. */
  framben: Klot[];
  bakben: Klot[];
  /** Pälsens färg i en punkt. */
  farg(x: number, y: number, z: number): string;
  svans: { plats: P3; skala: number; farg: string; tipp: string };
  /** Mitt i halsen, och hur mycket bandet lutar ner mot bringan. Resten följer kroppens yta. */
  halsband: { y: number; z: number; lutning: number };
  nos: P3;
  ogon: { plats: P3; skala: number };
  tunga?: P3;
}

/** En karaktär är bara data. Banorna frågar efter förmåga och storlek, aldrig efter namn. */
export interface Karaktar {
  id: string;
  namn: string;
  formaga: 'skall' | 'klibb';
  storlek: 'liten' | 'stor';
  kropp: Kropp;
  /** Meter. Den lilla hunden hoppar lika långt men inte lika högt, och når högre från kompisens rygg. */
  hopphojd: number;
  /** Spelarens färg och form. Används överallt där något gäller just den här hunden. */
  farg: string;
  ljusFarg: string;
  form: 'vag' | 'droppe';
  pals: { bas: string; mork: string; brun: string; ljus: string; nos: string; oga: string };
  ansikte: { oron: 'hangande' | 'vikta'; blas: 'smal' | 'bred'; ogonflack: boolean; nosprick: boolean };
  figur: Figur;
  /** Grundton i Hz för telefonens knappljud. */
  ton: number;
}
