import type { Bana } from '../regler/bana';
import { bokskogen } from './bokskogen';
import { norrskensfjallet } from './norrskensfjallet';
import { storbygget } from './storbygget';
import { tradgarden } from './tradgarden';

/** De färdiga kapitlen i ordning. */
export const KAPITEL: Bana[] = [
  tradgarden,
  storbygget,
  bokskogen,
  norrskensfjallet,
];
/** Alla kapitel i ordning, även de som inte är byggda än. Skärmen där man väljer har plats för åtta. */
export const TITLAR = ['Trädgården', 'Traktoråkern', 'Lysande bokskogen', 'Korallrevet', 'Godisfabriken', 'Norrskensfjället', 'Månen', 'Kontoret'];
export const kapitel = (id: string) => KAPITEL.find((b) => b.id === id);
/** Kapitlet efter, om det är byggt. */
export const nastaKapitel = (id: string): Bana | undefined => KAPITEL[KAPITEL.findIndex((b) => b.id === id) + 1];
