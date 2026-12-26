import { INST } from '../installningar';
import { fullt, type Bana } from '../regler/bana';
import type { Handelse, Varld } from '../regler/varld';
import { hamtaSkatten } from './sparning';

/**
 * Medaljerna: en för varje kapitel, en för något särskilt i varje kapitel och tio för det som går att göra överallt.
 * Reglerna känner inte till dem. Här läses bara händelserna och hur hundarna står, och det som är vunnet sparas i webbläsaren.
 */
export interface Medalj { id: string; namn: string; hur: string; /** Hör till ett kapitel. */ bana?: string }

const M = INST.medalj;
/** Den som klarar kapitlet. Bilden är kapitlets eget kort. */
const KLARA: [bana: string, namn: string, kapitel: string][] = [
  ['tradgarden', 'Ut i det fria', 'Trädgården'], ['storbygget', 'Traktorkörkort', 'Traktoråkern'], ['bokskogen', 'Nattögon', 'Lysande bokskogen'], ['korallrevet', 'Sjöben', 'Korallrevet'], ['godisfabriken', 'Sockersugna', 'Godisfabriken'],
  ['norrskensfjallet', 'Toppnosar', 'Norrskensfjället'], ['manen', 'Måntassar', 'Månen'], ['oken', 'Ökenrävar', 'Öknen'], ['djungeln', 'Urtidshundar', 'Dinosauriedjungeln'], ['kontoret', 'Kungens vänner', 'Kontoret'],
];
/**
 * Något särskilt i varje kapitel. Den kommer när `slut` händer. Står det något i `utan` får det inte ha hänt sedan `fran`, och `fran` måste ha hänt först.
 * Den som missar kan börja om kapitlet eller ladda om sidan och försöka igen.
 */
export const SARSKILT: { id: string; bana: string; namn: string; hur: string; slut: Handelse['typ']; fran?: Handelse['typ']; utan?: Handelse['typ'][] }[] = [
  { id: 'myrstopp', bana: 'tradgarden', namn: 'Myrstopp', hur: 'Få myrorna att tappa benet de bär på', slut: 'tradgard:tappar' },
  { id: 'appelsaker', bana: 'storbygget', namn: 'Äppelsäker', hur: 'Fyll korgen utan att tappa ett enda äpple', fran: 'aker:fangat', slut: 'aker:full', utan: ['aker:miss'] },
  { id: 'tyst', bana: 'bokskogen', namn: 'Tyst som en tass', hur: 'Smyg förbi ugglan utan att hon ser er', fran: 'skog:tass', slut: 'skog:lyfter', utan: ['skog:sedd'] },
  { id: 'hajfritt', bana: 'korallrevet', namn: 'Haj då!', hur: 'Simma ifrån hajen utan att bli slukade', fran: 'hav:jakt', slut: 'hav:klams', utan: ['hav:sluk'] },
  { id: 'bubbelkung', bana: 'godisfabriken', namn: 'Bubbelkungar', hur: 'Flyg tuggummiballongen utan att den spricker', fran: 'fabrik:pabubblan', slut: 'fabrik:ballongklar', utan: ['fabrik:ballongpoff'] },
  { id: 'snobollskung', bana: 'norrskensfjallet', namn: 'Snöbollskungar', hur: 'Spela klart ett snöbollskrig mot varandra', slut: 'fjall:vinner' },
  { id: 'stjarnfangare', bana: 'manen', namn: 'Stjärnfångare', hur: 'Kör genom alla stjärnringar med månbilen', slut: 'rymd:allaringar' },
  { id: 'lysandevag', bana: 'oken', namn: 'Ljusbärare', hur: 'Gå genom hela grottan utan att det blir mörkt', fran: 'oken:fackla', slut: 'oken:blasut', utan: ['oken:slocknar'] },
  { id: 'snabbast', bana: 'djungeln', namn: 'Snabbast i djungeln', hur: 'Spring från dinosaurien utan att krocka', fran: 'dino:springer', slut: 'dino:dyker', utan: ['dino:krock'] },
  { id: 'stolsmastare', bana: 'kontoret', namn: 'Stolsmästare', hur: 'Kör hela stolsracet utan en enda krock', fran: 'kontor:racstart', slut: 'kontor:racmal', utan: ['kontor:rackrock', 'kontor:racrymde'] },
];
const OVERALLT: Medalj[] = [
  { id: 'skal', namn: 'Skål!', hur: 'Drick ur samma skål samtidigt' },
  { id: 'takt', namn: 'I takt', hur: `Hoppa samtidigt ${['', '', 'två', 'tre', 'fyra', 'fem'][M.takt]} gånger i rad` },
  { id: 'duett', namn: 'Duett', hur: `Skäll samtidigt ${['', '', 'två', 'tre', 'fyra', 'fem'][M.duett]} gånger i rad` },
  { id: 'lerbad', namn: 'Lerbad', hur: 'Rulla er i leran samtidigt' },
  { id: 'torra', namn: 'Torra tassar', hur: 'Klara ett kapitel utan att någon hämtas av en bubbla' },
  { id: 'tvanosar', namn: 'Två nosar', hur: 'Klara ett kapitel med var sin telefon' },
  { id: 'guldnosar', namn: 'Guldnosar', hur: 'Hitta alla stora guldben i ett kapitel' },
  { id: 'allahundra', namn: 'Alla hundra', hur: 'Samla alla 100 ben i ett kapitel' },
  { id: 'benrika', namn: 'Benrika', hur: 'Få tre ben på slutskärmen i alla kapitel' },
  { id: 'vartenda', namn: 'Vartenda ben', hur: 'Samla alla 1000 ben i hela spelet' },
];
/** Alla i den ordning de hänger: tio i varje rad, och de två första raderna står kapitel för kapitel. */
export const MEDALJER: Medalj[] = [
  ...KLARA.map(([bana, namn, kapitel]) => ({ id: `klar-${bana}`, namn, hur: `Klara ${kapitel}`, bana })),
  ...SARSKILT.map(({ id, namn, hur, bana }) => ({ id, namn, hur, bana })),
  ...OVERALLT,
];

// ---------- Sparas i webbläsaren, som godiset ----------
const NYCKEL = 'tva-nosar-medaljer';
type Lager = Pick<Storage, 'getItem' | 'setItem'>;
export function hamtaMedaljer(fran?: Lager): string[] {
  try {
    const s: unknown = JSON.parse((fran ?? localStorage).getItem(NYCKEL) ?? '[]');
    return Array.isArray(s) ? MEDALJER.map((m) => m.id).filter((id) => s.includes(id)) : [];
  } catch {
    return [];
  }
}

/** Vaktar spelet och säger till när en medalj är vunnen. Nya ligger i `nya` tills någon har visat dem. */
export class Medaljvakt {
  readonly vunna: Set<string>;
  readonly nya: Medalj[] = [];
  private bana: Bana | null = null;
  private hant = new Set<string>();
  /** Började de kapitlet från början? */
  private hel = false;
  private bubblor = 0;
  private sedan = { hopp: [9, 9], skall: [9, 9], lera: [9, 9] };
  private rad = { takt: 0, duett: 0 };
  private hopp = [0, 0];
  constructor(private readonly banor: readonly Bana[], private readonly lager?: Lager) {
    this.vunna = new Set(hamtaMedaljer(lager));
    this.samlat();
  }
  /** En värld börjar. Är det samma kapitel som nyss, som när hundarna flyttas till den senaste skålen, fortsätter det där det var. */
  borja(bana: Bana, franBorjan: boolean) {
    this.hopp = [0, 0];
    if (this.bana === bana && !franBorjan) return;
    this.bana = bana;
    this.hel = franBorjan;
    this.bubblor = 0;
    this.hant.clear();
    this.rad = { takt: 0, duett: 0 };
  }
  private vinn(id: string) {
    if (this.vunna.has(id)) return;
    this.vunna.add(id);
    const m = MEDALJER.find((q) => q.id === id);
    if (m) this.nya.push(m);
    try {
      (this.lager ?? localStorage).setItem(NYCKEL, JSON.stringify([...this.vunna]));
    } catch {
      /* Privat läge eller fullt: den syns ändå tills spelet stängs. */
    }
  }
  /** Bådas tryck: kom de tätt ihop räknas det som ett till i rad, och kommer det ena ensamt börjar det om. */
  private ihop(vad: 'takt' | 'duett', sedan: number[], i: number, id: string, antal: number) {
    const van = sedan[1 - i];
    // Väntar den här redan på vännen kom vännen aldrig.
    if (sedan[i] < M.glom && van > M.ihop) this.rad[vad] = 0;
    sedan[i] = 0;
    if (van > M.ihop) return;
    sedan[0] = sedan[1] = M.glom;
    if (++this.rad[vad] >= antal) this.vinn(id);
  }
  handelse(h: Pick<Handelse, 'typ' | 'hund' | 'nr'>) {
    if (!this.bana) return;
    for (const q of SARSKILT) {
      if (q.bana !== this.bana.id || q.slut !== h.typ) continue;
      if ((!q.fran || this.hant.has(q.fran)) && !q.utan?.some((u) => this.hant.has(u))) this.vinn(q.id);
    }
    this.hant.add(h.typ);
    if (h.typ === 'bubbla') this.bubblor++;
    if (h.hund === undefined) return;
    if (h.typ === 'skall' || (h.typ === 'klibb' && !h.nr)) this.ihop('duett', this.sedan.skall, h.hund, 'duett', M.duett);
    if (h.typ === 'rulla') {
      this.sedan.lera[h.hund] = 0;
      if (this.sedan.lera[1 - h.hund] < M.lera) this.vinn('lerbad');
    }
  }
  /** Varje bild, när reglerna har gått. */
  steg(v: Varld, dt: number) {
    for (const s of Object.values(this.sedan)) s[0] += dt, s[1] += dt;
    v.hundar.forEach((h, i) => {
      if (h.antalHopp > this.hopp[i] && this.hopp[i] >= 0) this.ihop('takt', this.sedan.hopp, i, 'takt', M.takt);
      this.hopp[i] = h.antalHopp;
    });
    if (v.hundar.every((h) => h.dricker > 0)) this.vinn('skal');
  }
  /** Kapitlet är klart. `telefoner` är hur många som har styrt med en telefon. */
  klart(v: Varld, telefoner: number) {
    this.vinn(`klar-${v.bana.id}`);
    if (telefoner > 1) this.vinn('tvanosar');
    if (this.hel && this.bana === v.bana && !this.bubblor) this.vinn('torra');
    this.samlat(v);
  }
  /** Det som räknas i godis. Rekorden räknas också, så den som har spelat förut får sina på en gång. */
  samlat(v?: Varld) {
    if (v && v.bana.ben.length && v.sparning().ben.length >= v.bana.ben.length) this.vinn('guldnosar');
    const skatt = hamtaSkatten(this.lager), antal = this.banor.map((b) => Math.min(fullt(b), Math.max(skatt[b.id] ?? 0, v?.bana === b ? v.samlat : 0)));
    if (this.banor.some((b, i) => antal[i] >= fullt(b))) this.vinn('allahundra');
    if (antal.every((n) => n >= Math.max(...INST.benEfter))) this.vinn('benrika');
    if (this.banor.every((b, i) => antal[i] >= fullt(b))) this.vinn('vartenda');
  }
}
