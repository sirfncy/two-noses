import type { Kropp } from '../regler/varld';

/** En karaktär är bara data. Banorna frågar efter förmåga och storlek, aldrig efter namn. */
export interface Karaktar {
  id: string;
  namn: string;
  formaga: 'skall' | 'klibb';
  storlek: 'liten' | 'stor';
  kropp: Kropp;
  /** Spelarens färg och form. Används överallt där något gäller just den här hunden. */
  farg: string;
  ljusFarg: string;
  form: 'vag' | 'droppe';
  pals: { bas: string; mork: string; brun: string; ljus: string; nos: string; oga: string };
  ansikte: { oron: 'hangande' | 'vikta'; blas: 'smal' | 'bred'; ogonflack: boolean; nosprick: boolean };
  /** Grundton i Hz för telefonens knappljud. */
  ton: number;
}
