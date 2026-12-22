import type { Bana } from '../regler/bana';
import { tradgarden } from './tradgarden';

/** De färdiga kapitlen i ordning. */
export const KAPITEL: Bana[] = [tradgarden];
/** Så många kapitel blir det, med finalen. Skärmen där man väljer har plats för alla. */
export const ANTAL = 11;
export const kapitel = (id: string) => KAPITEL.find((b) => b.id === id);
/** Kapitlet efter, om det är byggt. */
export const nastaKapitel = (id: string): Bana | undefined => KAPITEL[KAPITEL.findIndex((b) => b.id === id) + 1];
