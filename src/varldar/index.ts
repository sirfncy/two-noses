import type { Bana } from '../regler/bana';
import { bokskogen } from './bokskogen';
import { korallrevet } from './korallrevet';
import { godisfabriken } from './godisfabriken';
import { norrskensfjallet } from './norrskensfjallet';
import { kontoret } from './kontoret';
import { manen } from './manen';
import { storbygget } from './storbygget';
import { tradgarden } from './tradgarden';

/** De färdiga kapitlen i ordning. */
export const KAPITEL: Bana[] = [
  tradgarden,
  storbygget,
  bokskogen,
  korallrevet,
  godisfabriken,
  norrskensfjallet,
  manen,
  kontoret,
];
/** Alla kapitel i ordning, även de som inte är byggda än. Skärmen där man väljer har plats för åtta. */
export const TITLAR = ['Trädgården', 'Traktoråkern', 'Lysande bokskogen', 'Korallrevet', 'Godisfabriken', 'Norrskensfjället', 'Månen', 'Kontoret'];
export const kapitel = (id: string) => KAPITEL.find((b) => b.id === id);
/** Kapitlet efter, om det är byggt. */
export const nastaKapitel = (id: string): Bana | undefined => KAPITEL.find((b) => b.nr === kapitel(id)?.nasta?.nr);
