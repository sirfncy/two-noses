/**
 * Riktiga ljud: korta inspelningar med fri licens (se LICENSER.md) i `src/ljud/effekter`. De heter `namn-1.m4a`, `namn-2.m4a` och så vidare, och varianterna turas om
 * så att det aldrig låter likadant två gånger i rad. Så länge ett ljud inte har hämtats svarar `spela` nej, och då låter `ljud.ts` med sina egna ljud i stället.
 */
const FILER = import.meta.glob('../ljud/effekter/*.m4a', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export interface Sa {
  /** 1 är lika starkt för alla ljud, för de jämnas ut när de hämtas. */
  styrka?: number;
  /** Sekunder tills det börjar. */
  om?: number;
  /** Högre är snabbare och ljusare. */
  fart?: number;
  /** −1 till vänster och 1 till höger. */
  pan?: number;
  /** Hur mycket farten får variera från gång till gång. */
  slump?: number;
  /** Vilken variant, räknat från noll. Annars turas de om. */
  nr?: number;
  /** Hoppar över så här många sekunder i början, och tonar ut efter så här många. */
  fran?: number;
  langd?: number;
  /** Dämpat, som genom vatten: bara det som är mörkare än så här många hertz hörs. */
  dovt?: number;
}
interface Klipp { b: AudioBuffer; niva: number }

let ctx: AudioContext | null = null, ut: AudioNode;
const bank = new Map<string, Klipp[]>(), senast = new Map<string, number>(), bestallda = new Set<string>();
/** Ljud som går runt och börjar om, som en bäck eller en motor, och hur många sekunder ett varv är. Filen börjar KANT före varvet och slutar strax efter det, så att skarven inte hörs. */
export const VARV: Record<string, number> = {
  porla: 12, fors: 8, 'motor-gang': 2.49971, humla: 2.0032, vagor: 12.3, band: 6.88236, kugg: 4, slade: 6, raket: 6, surr: 6, hjul: 4, flakt: 4, 'katt-spinn': 3.48685,
  'miljo-tradgard': 19.45, 'miljo-aker': 20, 'miljo-natt': 20, 'miljo-hav': 22, 'miljo-fabrik': 19.65, 'miljo-vind': 22, 'miljo-kontor': 20, 'miljo-stad': 20.5,
}, KANT = 0.12;
/** Ljud som bara hörs i ett kapitel, eller i scenen före det. De hämtas först när det kapitlet byggs, så att spelet startar lika fort hur många kapitel det än har. */
export const KAPITLETS: Record<string, string[]> = {
  tradgard: ['skaka'],
  aker: ['snark'],
  skog: ['uggla', 'vingar', 'snark', 'eko', 'vagor', 'mas', 'rep-knak', 'skaka'],
  hav: ['ekolod', 'plums-liten', 'tass-sand', 'mas', 'vagor', 'val', 'rep-knak', 'rap', 'anga', 'ding', 'snark', 'vingar', 'bjallror', 'is-klirr', 'surr', 'skratt', 'snoras'],
  fabrik: ['band', 'press', 'hicka', 'rap', 'kex', 'skaka', 'anga', 'ding', 'kugg', 'vagor', 'mas', 'tass-sand', 'tass-sno', 'is-klirr', 'is-knak', 'plums-liten', 'rep-knak'],
  fjall: ['tass-sno', 'slade', 'is-knak', 'is-klirr', 'snoras', 'rep-knak', 'bjallror', 'vingar', 'anga', 'skaka', 'snark', 'bjorn', 'plums-liten', 'skratt', 'surr'],
  rymd: ['tass-sand', 'raket-start', 'raket', 'surr', 'snoras', 'tass-sno', 'is-knak', 'skaka', 'anga', 'snark', 'rep-knak'],
  oken: ['tass-sand', 'anga', 'snark', 'snoras', 'rap', 'vingar', 'uggla', 'ding', 'bjallror', 'is-klirr', 'is-knak', 'rep-knak', 'papper', 'plums-liten', 'slade', 'raket'],
  djungel: ['kugg', 'skaka', 'surr', 'anga', 'snark', 'snoras', 'rap', 'vingar', 'is-knak', 'rep-knak', 'bjallror', 'plums-liten', 'flakt', 'papper', 'ding', 'is-klirr', 'uggla', 'slade'],
  kontor: ['hjul', 'flakt', 'skrivare', 'haft', 'tangenter', 'hissping', 'papper', 'persienn', 'bok', 'telefon', 'skratt', 'ding', 'surr', 'plums-liten', 'uggla', 'val', 'anga', 'bjallror', 'vingar', 'vagor', 'mas', 'ekolod', 'skaka', 'tass-sand', 'katt-jam', 'katt-fras', 'katt-spinn', 'katt-mrr', 'snark', 'rep-knak'],
};
/** Filerna till varje ljud, i ordning. */
const namnen = new Map<string, string[]>();
for (const [vag, url] of Object.entries(FILER).sort(([a], [b]) => (a < b ? -1 : 1))) {
  const namn = vag.replace(/^.*\/|(-\d+)?\.m4a$/g, '');
  namnen.set(namn, [...(namnen.get(namn) ?? []), url]);
}

/** Kopplas till ljudet vid första trycket, och hämtar då allt i bakgrunden. Det som hörs oftast kommer först. Bakgrundsljuden och kapitlens egna ljud hämtas först när de behövs. */
export function koppla(c: AudioContext, till: AudioNode) {
  if (ctx) return;
  (ctx = c), (ut = till);
  const forst = ['klick', 'skall', 'yl', 'tass', 'godis', 'sten', 'plums', 'grav'], tur = (n: string) => { const i = forst.findIndex((f) => n.startsWith(f)); return i < 0 ? 99 : i; };
  const egna = new Set(Object.values(KAPITLETS).flat()), ko = [...namnen.keys()].filter((n) => !n.startsWith('miljo-') && !egna.has(n)).sort((a, b) => tur(a) - tur(b));
  const nasta = async () => { for (let n; (n = ko.shift()); ) await hamta(n); };
  for (let i = 0; i < 5; i++) void nasta();
}
let miljon = '';
/** Hämtar ljuden som hör till kapitlet. Anropas i varje bild, även medan scenen före kapitlet pågår. */
export function forbered(miljo: string) {
  if (!ctx || miljo === miljon) return;
  miljon = miljo;
  for (const n of KAPITLETS[miljo] ?? []) void hamta(n);
}
async function hamta(namn: string) {
  if (!ctx || bestallda.has(namn)) return;
  bestallda.add(namn);
  const c = ctx, klipp = await Promise.all((namnen.get(namn) ?? []).map(async (url) => {
    try {
      const b = await c.decodeAudioData(await (await fetch(url)).arrayBuffer());
      return { b, niva: jamna(b) };
    } catch {
      return null; // Då får det konstgjorda ljudet vara kvar.
    }
  }));
  const hela = klipp.filter((k) => k !== null);
  if (hela.length) bank.set(namn, hela);
}
/** Hur mycket ett klipp ska höjas för att den starkaste tjugondels sekunden ska låta lika stark i alla. Det djupaste räknas inte, för det hör örat knappt. */
function jamna(b: AudioBuffer) {
  const d = b.getChannelData(0), n = Math.floor(b.sampleRate / 20), a = 1 - Math.exp((-2 * Math.PI * 110) / b.sampleRate);
  let mest = 1e-4, topp = 1e-4, djup = 0;
  for (let i = 0; i < d.length; i += n) {
    let s = 0;
    const slut = Math.min(d.length, i + n);
    for (let j = i; j < slut; j++) {
      djup += a * (d[j] - djup);
      s += (d[j] - djup) ** 2;
      topp = Math.max(topp, Math.abs(d[j]));
    }
    mest = Math.max(mest, Math.sqrt(s / n));
  }
  return Math.min(0.22 / mest, 1.6 / topp, 8);
}
/** Allt som startas av f kommer från det hållet: −1 till vänster och 1 till höger. */
let hall = 0;
export function fran(sida: number, f: () => unknown) {
  hall = sida;
  f();
  hall = 0;
}

/** Spelar en av varianterna. Svarar nej om ljudet inte finns. */
export function spela(namn: string, { styrka = 1, om = 0, fart = 1, pan = hall, slump = 0.05, nr, fran = 0, langd, dovt }: Sa = {}): boolean {
  const v = bank.get(namn);
  if (!v) void hamta(namn); // Ett ljud från ett annat kapitel: då finns det till nästa gång.
  if (!v || ctx?.state !== 'running') return false;
  let i = nr ?? Math.floor(Math.random() * v.length);
  if (nr === undefined && i === senast.get(namn)) i++;
  i %= v.length;
  senast.set(namn, i);
  const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + om, niva = v[i].niva * styrka * (0.92 + Math.random() * 0.16);
  s.buffer = v[i].b;
  s.playbackRate.value = fart * (1 + (Math.random() * 2 - 1) * slump);
  g.gain.value = niva;
  if (langd) {
    g.gain.setValueAtTime(niva, t + langd * 0.6);
    g.gain.linearRampToValueAtTime(0, t + langd);
  }
  let sist: AudioNode = s.connect(g);
  if (dovt) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = dovt;
    sist = sist.connect(f);
  }
  if (pan) {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-0.7, Math.min(0.7, pan));
    sist = sist.connect(p);
  }
  sist.connect(ut);
  s.start(t, fran);
  if (langd) s.stop(t + langd + 0.02);
  return true;
}
/** Finns ljudet, och är det hämtat? */
export const finns = (namn: string) => bank.has(namn);

/** Ljuden som går runt. Den som vill ha ett sådant säger till i varje bild, och styrkan ändras mjukt. */
const igang = new Map<string, { s: AudioBufferSourceNode; g: GainNode; niva: number; styrka: number; fart: number; sist: number }>();
let bakom: GainNode | null = null, alla = 1;
export function runt(namn: string, styrka: number, fart = 1, mjukt = 0.6): boolean {
  if (ctx?.state !== 'running') return bank.has(namn);
  const t = ctx.currentTime;
  let q = igang.get(namn);
  if (!q) {
    if (styrka <= 0) return bank.has(namn);
    const k = bank.get(namn)?.[0];
    if (!k) return void hamta(namn), false;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    if (!bakom) (bakom = ctx.createGain()).connect(ut), (bakom.gain.value = alla);
    s.buffer = k.b;
    s.loop = true;
    s.loopStart = KANT;
    s.loopEnd = KANT + VARV[namn];
    s.playbackRate.value = fart;
    g.gain.value = 0;
    s.connect(g).connect(bakom);
    s.start(t, KANT + Math.random() * VARV[namn]);
    igang.set(namn, (q = { s, g, niva: k.niva, styrka: 0, fart, sist: t }));
  }
  if (Math.abs(styrka - q.styrka) > 0.004 || (!styrka && q.styrka)) q.g.gain.setTargetAtTime((q.styrka = styrka) * q.niva, t, mjukt);
  if (Math.abs(fart - q.fart) > 0.004) q.s.playbackRate.setTargetAtTime((q.fart = fart), t, 0.18);
  if (styrka > 0) q.sist = t;
  return true;
}
/** Anropas i varje bild. Det som ingen längre håller igång tonas ut, och styrkan gäller alla på en gång: noll i menyerna och i paus. */
export function slingorna(styrka: number) {
  if (ctx?.state !== 'running') return;
  const t = ctx.currentTime;
  if (styrka !== alla) bakom?.gain.setTargetAtTime(styrka, t, 0.2);
  alla = styrka;
  for (const [namn, q] of igang) {
    if (t - q.sist < 0.6) continue;
    q.g.gain.setTargetAtTime(0, t, 0.12);
    q.s.stop(t + 0.8);
    igang.delete(namn);
  }
}
/** Vilka ljud som är hämtade. Används av testerna. */
export const hamtade = () => [...bank].map(([namn, v]) => [namn, v.length] as const);
