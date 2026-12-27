import type * as THREE from 'three';
import type { Bana, Block, Hyss } from '../regler/bana';
import type { Handelse, Varld } from '../regler/varld';
import { akervyn } from './appelvy';
import { fabrikvy } from './fabrikvy';
import { fjallvy } from './fjallvy';
import { havsvy } from './havsvy';
import type { Hund } from './hund';
import { manvyn } from './manen';
import { kontorvy } from './kontorvy';
import { djungelvy } from './djungelvy';
import { oknvy } from './oknvy';
import { skogsvyn } from './skogsvy';
import type { Underlag } from './underlag';
import type { Pensel, Varldsvy } from './varldsvy';
import type { Resa, Scenbild, Vy } from './vy';

/** Det som bilden ritas med: scenen, kameran, solen, ljuset från luften och hundarna. */
export interface Bilden { scen: THREE.Scene; kam: THREE.PerspectiveCamera; sol: THREE.DirectionalLight; luft: THREE.HemisphereLight; hundar: readonly Hund[] }
/** Bilden och ljudet som bara ett kapitel har. Varje kapitel har en egen fil och skrivs in i `KAPITELVYER`. Trädgården är äldre och ritas direkt i `varldsvy.ts`, och det mesta av åkern också. */
export interface Kapitelvy {
  /** Marken, det som växer och allt som rör sig. Körs en gång, när världen byggs. */
  bygg(vy: Varldsvy, b: Bana, pensel: Pensel): void;
  /** Sant när kapitlet själv ritar blocket. Annars ritas det som vanligt. */
  block?(vy: Varldsvy, q: Block, nr: number, pensel: Pensel): boolean;
  /** Sant när kapitlet själv ritar hysset. */
  hyss?(vy: Varldsvy, h: Hyss, nr: number): boolean;
  /** Fler scener som hör till kapitlet, som slutet. De görs i ordning redan när kapitlet byggs, så att bilden inte stannar till när de börjar. */
  forbered?(): Scenbild[];
  /** Vad hunden går på, när kapitlet vet bättre än blocken. null: som vanligt. */
  underlag?(v: Varld, i: number): Underlag | null;
  /** Något hände i reglerna: ljud, moln och stötar. Gäller både kapitlets egna händelser och de vanliga. Sant när kapitlet har ett eget ljud i stället för det vanliga. */
  handelse?(vy: Vy, h: Handelse, liten: boolean): boolean | void;
  /** Egna moln när något händer, där marken har en annan färg: färg, antal och fart. Det som saknas blir som vanligt. */
  moln?: Partial<Record<string, [string, number, number]>>;
  /** Saken som hundarna hittar sist i kapitlet, och åt vilket håll den är vänd. Den står med mitten i origo, på marken. */
  sak?(): { form: THREE.Object3D; vrid: number };
  /** Ringarna runt saken, som säger att hundarna ska yla. Falskt gömmer dem en stund. */
  ylring?(v: Varld): boolean;
  /** Sekunder från det sista ylet tills slutskylten kommer, när kapitlet har mer att visa först. */
  slutEfter?: number;
  /** Vart bilden tittar och hur långt bort, när kapitlet vill något annat än att följa hundarna. Det som saknas blir som vanligt. */
  kamera?(v: Varld): { x?: number; y?: number; z?: number; bort?: number; titt?: number; /** Hur högt över hundarna kameran står, räknat i avståndet till dem. 0,68 är som vanligt. */ hojd?: number; /** Hur många meter längre bort det syns, i en lång korridor till exempel. */ mer?: number } | null;
  /** Sant när hundarna är på en helt annan plats än nyss och bilden är täckt, så att kameran ska vara där på en gång. */
  genast?(v: Varld): boolean;
  /** Hur långt runt hundarna kameran har gått, 0–1. Vid 1 står den framför dem och tittar bakåt, och då ritas det som ligger bakom dem i stället. */
  vand?(v: Varld): number;
  /** Hur många meter längre bort det syns just nu, i en lång korridor till exempel. */
  sikt?(v: Varld): number;
  /** Hur stark musiken är just nu, från 0 till 1. */
  musik?(v: Varld): number;
  /** Varje bild, när hundarna och kameran står på sin plats. Här kan kapitlet ge hundarna något på sig och ändra ljuset och diset. */
  rita?(vy: Varldsvy, bild: Bilden, t: number, dt: number): void;
  /** Hur ljus musiken får vara just nu, i Hz. 0 är som vanligt. Under vatten låter den dovt. */
  musikton?(vy: Vy): number;
  /** Vad tassarna låter som när det inte är marken som avgör, och hur starkt. Styrkan 0 är tyst, till exempel när hunden simmar. */
  tass?(v: Varld, i: number): { mot?: Underlag; styrka: number };
  /** Kapitlet har sin egen luft: inga fjärilar och inget pollen. */
  egenLuft?: boolean;
  /** Hamnar en hund bakom något öppnas ett titthål i det, se `sikten.ts`. Det som reglerna inte har bland block och runda kroppar läggs i `vy.skymmare`. */
  titthal?: boolean;
  /** Scenen efter kapitlet, i stället för slutskärmen. Den tar vid precis där hundarna står när kapitlet är klart, och leder till startskärmen. */
  slut?(vy: Vy): Resa;
}
export const KAPITELVYER: Partial<Record<Bana['miljo'], Kapitelvy>> = {
  aker: akervyn,
  skog: skogsvyn,
  hav: havsvy,
  fabrik: fabrikvy,
  fjall: fjallvy,
  rymd: manvyn,
  oken: oknvy,
  djungel: djungelvy,
  kontor: kontorvy,
};
