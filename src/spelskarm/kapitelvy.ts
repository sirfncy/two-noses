import type * as THREE from 'three';
import type { Bana, Block } from '../regler/bana';
import type { Handelse, Varld } from '../regler/varld';
import type { Pensel, Varldsvy } from './varldsvy';
import type { Vy } from './vy';

/** Bilden och ljudet som bara ett kapitel har. Varje kapitel har en egen fil och skrivs in i `KAPITELVYER`. Trädgården och åkern är äldre och ritas direkt i `varldsvy.ts`. */
export interface Kapitelvy {
  /** Marken, det som växer och allt som rör sig. Körs en gång, när världen byggs. */
  bygg(vy: Varldsvy, b: Bana, pensel: Pensel): void;
  /** Sant när kapitlet själv ritar blocket. Annars ritas det som vanligt. */
  block?(vy: Varldsvy, q: Block, nr: number, pensel: Pensel): boolean;
  /** Något hände i reglerna: ljud, moln och stötar. Gäller både kapitlets egna händelser och de vanliga. */
  handelse?(vy: Vy, h: Handelse, liten: boolean): void;
  /** Saken som hundarna hittar sist i kapitlet, och åt vilket håll den är vänd. Den står med mitten i origo, på marken. */
  sak?(): { form: THREE.Object3D; vrid: number };
  /** Vart bilden tittar och hur långt bort, när kapitlet vill något annat än att följa hundarna. Det som saknas blir som vanligt. */
  kamera?(v: Varld): { x?: number; y?: number; z?: number; bort?: number; titt?: number } | null;
}
export const KAPITELVYER: Partial<Record<Bana['miljo'], Kapitelvy>> = {};
