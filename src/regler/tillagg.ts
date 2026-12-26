import type RAPIER from '@dimforge/rapier3d-compat';
import { INST } from '../installningar';
import type { Block, Mal } from './bana';
import type { Styrning } from './styrning';
import type { Handelse, Handling, HundLage, Varld } from './varld';

/**
 * Reglerna som bara ett kapitel har. De ligger i en egen fil, och banan kopplar in dem med `egna`, så att `varld.ts` inte behöver känna till dem.
 * Allt är frivilligt. Bilden och ljudet till dem kopplas in i `src/spelskarm/kapitelvy.ts`.
 */
/** En tillfällig kraft. Talen är gånger det vanliga. `storlek` gör att en stor hund kommer in där bara den lilla får plats, eller att en liten orkar det som bara den stora orkar. */
export interface Kraft { fart?: number; hopp?: number; skala?: number; storlek?: 'liten' | 'stor' }
export interface Tillagg {
  /** Varje steg, när hundarna har gått och innan godiset samlas in. */
  steg?(styr: readonly [Styrning, Styrning]): void;
  /** Varje steg för varje hund. Sant när kapitlet har flyttat hunden själv, som när den simmar eller åker på något. Ändra x, y, z och resten i `h`. */
  styr?(h: HundLage, i: 0 | 1, s: Styrning): boolean;
  /** Vad spaken gör i det här steget, när den inte gör som vanligt. null: som vanligt. Till exempel på en isfläck, där hunden bara glider rakt fram. */
  spaken?(h: HundLage, i: 0 | 1, s: Styrning): Styrning | null;
  /** Sant där hamrande på knappen inte får räknas som att hålla den inne (`Tummen`): där släppet är det viktiga, eller i ett kapitel som räknar själv. */
  egnaTummar?(i: 0 | 1): boolean;
  /** En hund har skällt eller klibbat. */
  formaga?(h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb'): void;
  /** Gör handlingsknappen något eget där hunden står? Då anropas `gor` när någon trycker. Med `bett` biter hunden i saken på den platsen i stället för att skälla. */
  handling?(h: HundLage, i: 0 | 1): Extract<Handling, { typ: 'egen' }> | null;
  gor?(h: HundLage, i: 0 | 1, id: string): void;
  /**
   * Mer som går att hålla fast i, utöver rötterna. Var svansen snor sig läggs i `vy.grepp`.
   * Med `mun` tar hunden det i munnen i stället och backar med nosen mot platsen `mun`, dit repet går. x och z är då repets lösa ände (`Tamp` i `src/spelskarm/tamp.ts`), och r ska vara runt -4,2, så att den bara når när den står vid den.
   */
  grepp?(): { id: string; x: number; z: number; r?: number; mun?: readonly [x: number, z: number] }[];
  /** Runda saker som datorns hund ska gå runt: x, z och radie. */
  runt?(): [number, number, number][];
  /** Står det en vägg här för hunden? Datorns hund letar sig annars rakt igenom den när den går runt något. */
  vagg?(i: 0 | 1, x: number, z: number): boolean;
  /** Springer hunden på stället med flit, som på ett löpande band? Då har den inte kört fast. */
  trampar?(i: 0 | 1): boolean;
  /** En plats som hunden inte kan ta sig ifrån på egen hand, även om vännen kan det. Säger var en bubbla ska lämna den i stället. */
  utanfor?(i: 0 | 1, p: { x: number; y: number; z: number }): [x: number, y: number, z: number] | null;
  /** Finns godiset eller guldbenet med det numret än? Falskt för det som ligger inlåst eller kommer senare. Då syns det inte och går inte att ta. */
  finns?(vad: 'godis' | 'ben', nr: number): boolean;
  /** Ligger saken i slutet framme? Falskt så länge den är gömd, som under snö. */
  sakFramme?(): boolean;
  /** Hur bra tassarna får fäste där hunden står: 1 är som vanligt, och nära 0 är blank is. */
  fotfaste?(h: HundLage, i: 0 | 1): number;
  /** Det som är löst just nu. Det sparas vid nästa skål. */
  losta?(): string[];
  /** Nästa ställe på vägen till ett mål dit det inte går att gå rakt, som över en bro eller uppför en trappa. null: gå rakt. Datorns hund och tassarna på marken läser samma svar. */
  vag?(i: 0 | 1, mal: { x: number; z: number }): Mal | null;
  /** Vad datorns hund trycker på medan kapitlet flyttar den. null: som vanligt, mot momentets mål. */
  kompis?(i: 0 | 1, s: Styrning, ledare: boolean, tarExtra: boolean): Styrning | null;
  /** Åt vilket håll datorns hund går medan den bara följer med spelaren, som spaken. null: som vanligt. Till exempel vid en kant, där den varken får backa eller springa varv. */
  folj?(i: 0 | 1): [x: number, z: number] | null;
  /** Hur tungt hunden faller i det här steget: 1 är som vanligt, och mindre än så är att sväva. */
  latt?(h: HundLage, i: 0 | 1, s: Styrning): number;
  /** Kraften hunden har just nu, som sockerrus eller jättestorlek. Frågas i varje steg. Utan svar är den som vanligt. */
  kraft?(i: 0 | 1): Kraft | null;
  /** Det som flyttar sig och som bilden ritar rakt av: saken och vilka av dess tal som ska glida mellan stegen, så att det inte hackar på en snabb skärm. */
  glider?(): Glid[];
  /** Hundarna ylade ihop vid den hittade saken. Falskt när kapitlet inte är slut än. */
  yl?(): boolean;
}
/** En sak som flyttar sig, och vilka av dess tal som glider. */
export type Glid = [sak: object, tal: string[]];
/** En rad i `glider` för en sak som har klockor: sekunder som räknar uppåt och börjar om från noll. Steget då en klocka börjar om glider inget, annars syns saken mitt emellan slutet och början. */
export const medKlocka = (sak: object, klockor: string[], tal: string[] = []): Glid[] => (klockor.some((n) => (sak as Record<string, number>)[n] < INST.steg * 1.5) ? [] : [[sak, [...tal, ...klockor]]]);
/** Banans egna regler, och vilka pussel de har. z säger vilka som är lösta när man börjar vid en skål. */
export interface Egna {
  skapa: (v: Varld, bygg: Byggare) => Tillagg;
  pussel: { id: string; z: number }[];
  /** Platser där inget som rullar får lägga sig, som en platta: x, z och radie. */
  fritt?: [x: number, z: number, r: number][];
}

/** En kropp i fysiken. Slås av och på med `form.setEnabled` och flyttas med `form.setTranslation`, som räknar från mitten. */
export interface Kroppen { form: RAPIER.Collider }
/** Det kapitlets regler får låna av världen. */
export interface Byggare {
  /** En kropp ur samma sorts data som banans block. */
  block(b: Block): Kroppen;
  /** En cylinder. topp är ovansidans höjd, och pa säger om den finns från början. */
  rund(x: number, topp: number, z: number, r: number, h: number, pa: boolean): Kroppen;
  /** Var pusslet löst när spelet sparades? */
  lost(id: string): boolean;
  /** Är sparningen från tiden innan kapitlet byggdes om? Då kan det som ligger efter skålen ha flyttat på sig, även om det räknas som löst. */
  readonly gammal: boolean;
  /** Berättar att något hände, så att det blir ljud och bild. */
  hand(typ: Handelse['typ'], x: number, y: number, z: number, hund?: number, nr?: number): void;
  /** Spelarna kom en bit på väg. Då väntar hjälpen. */
  framsteg(): void;
  /** Bär hunden med sig ett steg, som ett löpande band. Fart i m/s, utöver hundens egen. */
  skjuts(i: 0 | 1, vx: number, vz: number): void;
  /** Så långt kommer hunden utan att gå in i något, och om den då står på mark. För den som flyttar hunden själv i `styr`. */
  glid(i: 0 | 1, dx: number, dy: number, dz: number): { x: number; y: number; z: number; mark: boolean };
  /** Läser av handlingsknappen som vanligt: skall, klibb, `handling` och `gor`. Anropas i `styr`, för den som flyttar hunden själv. */
  knapp(i: 0 | 1, s: Styrning): void;
  /** Kapitlet har lyft hunden högre än den själv kan hoppa. Var den mitt i ett hopp gäller inte hoppets höjd längre. */
  lyft(i: 0 | 1): void;
  /** Höjden på det översta som finns under en punkt, om det finns något. Hundarna räknas inte. */
  golv(x: number, y: number, z: number): number | null;
}
