import type { Bana } from '../regler/bana';
import { bokskogen } from './bokskogen';
import { korallrevet } from './korallrevet';
import { godisfabriken } from './godisfabriken';
import { norrskensfjallet } from './norrskensfjallet';
import { manen } from './manen';
import { oken } from './oknen';
import { djungeln } from './djungeln';
import { kontoret } from './kontoret';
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
  oken,
  djungeln,
  kontoret,
];
/** Alla kapitel i ordning, även de som inte är byggda än. Skärmen där man väljer har plats för tio. */
export const TITLAR = ['Trädgården', 'Traktoråkern', 'Lysande bokskogen', 'Korallrevet', 'Godisfabriken', 'Norrskensfjället', 'Månen', 'Öknen', 'Dinosauriedjungeln', 'Kontoret'];
export const kapitel = (id: string) => KAPITEL.find((b) => b.id === id);
/** Kapitlet efter, om det är byggt. */
export const nastaKapitel = (id: string): Bana | undefined => KAPITEL.find((b) => b.nr === kapitel(id)?.nasta?.nr);
