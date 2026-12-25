import { forbered, koppla, runt, type Sa, slingorna, spela } from './inspelat';
import type { Underlag } from './underlag';

/** Alla ljud utom musiken. De som finns inspelade ligger i `inspelat.ts`, resten skapas här. Vad som låter när något händer i reglerna står i `handelseljud.ts`. */
let ctx: AudioContext | null = null;
let ut: GainNode;
/** Webbläsaren släpper bara fram ljud när någon har tryckt. Då måste både ljudet och musiken sättas igång i samma tryck. */
function vackLjudet() {
  if (!ctx) {
    ctx = new AudioContext();
    ut = ctx.createGain();
    ut.gain.value = 0.6;
    // Håller ihop ljudet när mycket låter samtidigt.
    ut.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    koppla(ctx, ut);
  }
  if (document.hidden) return;
  if (ctx.state !== 'running') void ctx.resume().catch(() => {});
  spelaMusiken();
}
// Testerna av scenerna läser filen utan webbläsare.
if (typeof document !== 'undefined') {
  // På en pekskärm räknas trycket först när fingret lyfts, inte när det landar.
  for (const h of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(h, vackLjudet, { capture: true, passive: true });
  // Syns inte spelet ska det inte höras heller.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return ctx ? vackLjudet() : undefined;
    musiken?.ljud.pause();
    void ctx?.suspend().catch(() => {});
  });
}

/** En ton som glider från en höjd till en annan. Den är lite olika varje gång, utom när den är `ren` och ska stämma med andra. */
export function tonen(fran: number, till: number, langd: number, o: { typ?: OscillatorType; styrka?: number; om?: number; ren?: boolean } = {}) {
  if (ctx?.state !== 'running') return;
  const t = ctx.currentTime + (o.om ?? 0), q = ctx.createOscillator(), g = ctx.createGain(), v = o.ren ? 1 : 0.97 + Math.random() * 0.06;
  q.type = o.typ ?? 'triangle';
  q.frequency.setValueAtTime(fran * v, t);
  q.frequency.exponentialRampToValueAtTime(till * v, t + langd);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.styrka ?? 0.25, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + langd);
  q.connect(g).connect(ut);
  q.start(t);
  q.stop(t + langd + 0.02);
}
/** Ett sus som dör ut. hz är hur ljust det är. */
export function brus(langd: number, hz: number, styrka = 0.3, om = 0) {
  if (ctx?.state !== 'running') return;
  const t = ctx.currentTime + om, b = ctx.createBuffer(1, ctx.sampleRate * langd, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b;
  f.type = 'lowpass';
  f.frequency.value = hz;
  g.gain.value = styrka;
  s.connect(f).connect(g).connect(ut);
  s.start(t);
}
/** En ren klang som tonar in på `in` sekunder och dör ut på `langd`. Den stämmer alltid med de andra. `over` är övertonen: 2 är mjuk som en flöjt, 2,76 spröd som is. */
export function klang(hz: number, langd: number, o: { styrka?: number; om?: number; in?: number; over?: number } = {}) {
  if (ctx?.state !== 'running') return;
  const t = ctx.currentTime + (o.om ?? 0), fram = t + (o.in ?? 0.008), g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(o.styrka ?? 0.1, fram);
  g.gain.exponentialRampToValueAtTime(0.0001, fram + langd);
  g.connect(ut);
  for (const [gang, del] of [[1, 1], [o.over ?? 2, 0.2]]) {
    const q = ctx.createOscillator(), d = ctx.createGain();
    q.frequency.value = hz * gang;
    d.gain.setValueAtTime(del, t);
    // Övertonen dör fortare än tonen.
    if (gang !== 1) d.gain.setTargetAtTime(0, fram, langd * 0.12);
    q.connect(d).connect(g);
    q.start(t);
    q.stop(fram + langd + 0.02);
  }
}
/** Ett riktigt litet "voff": en röst som far upp och ner genom ett hundgap, med ett andetag först. */
function voff(liten: boolean, om = 0, styrka = 1) {
  if (ctx?.state !== 'running') return;
  const t = ctx.currentTime + om, v = 0.93 + Math.random() * 0.14, l = liten ? 0.17 : 0.25, hz = (liten ? 430 : 165) * v;
  const ror = ctx.createGain(), kurva = ctx.createWaveShaper(), slut = ctx.createGain();
  kurva.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.6));
  for (const [typ, gang, s] of [['sawtooth', 1, 0.6], ['square', 1.01, 0.25], ['sine', 0.5, 0.5]] as const) {
    const q = ctx.createOscillator(), g = ctx.createGain();
    q.type = typ;
    g.gain.value = s;
    q.frequency.setValueAtTime(hz * gang, t);
    q.frequency.exponentialRampToValueAtTime(hz * gang * 1.75, t + l * 0.28);
    q.frequency.exponentialRampToValueAtTime(hz * gang * 0.72, t + l);
    q.connect(g).connect(ror);
    q.start(t);
    q.stop(t + l + 0.05);
  }
  // Gapet öppnas och stängs: "v-O-ff".
  for (const [f0, f1, q, s] of liten ? ([[700, 1700, 2.2, 1.3], [2100, 3100, 4, 0.6]] as const) : ([[320, 820, 2, 1.5], [1000, 1700, 4, 0.6]] as const)) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + l * 0.35);
    f.frequency.exponentialRampToValueAtTime(f0 * 0.9, t + l);
    g.gain.value = s;
    ror.connect(f).connect(g).connect(kurva);
  }
  slut.gain.setValueAtTime(0.0001, t);
  slut.gain.exponentialRampToValueAtTime(SKALL * styrka, t + 0.018);
  slut.gain.setValueAtTime(SKALL * styrka, t + l * 0.45);
  slut.gain.exponentialRampToValueAtTime(0.0001, t + l + 0.04);
  kurva.connect(slut).connect(ut);
  brus(0.07, liten ? 3200 : 1500, 0.35 * styrka, om);
  brus(0.12, liten ? 2200 : 900, 0.16 * styrka, om + l * 0.75);
}
/** Musikens styrka mot allt annat, och skallens. */
const MUSIK = 1.75, SKALL = 0.55, INSPELAT_SKALL = 0.95;
/** Musiken börjar på startskärmen och spelar hela vägen. dov: den hörs inifrån huset, som genom en stängd dörr. Ett tal är hur ljus den får vara, i Hz. */
let musiken: { ljud: HTMLAudioElement; kalla: MediaElementAudioSourceNode; niva: GainNode; ton: BiquadFilterNode; matare: AnalyserNode } | null = null;
const OPPEN = 19000, DOV = 520, lat: { styrka: number; dov: boolean | number } = { styrka: 0, dov: false };
const ljusast = () => (lat.dov === true ? DOV : lat.dov || OPPEN);
function spelaMusiken() {
  if (!ctx || (!musiken && !lat.styrka)) return;
  if (!musiken) {
    const a = new Audio(new URL('../ljud/hive-and-seek.m4a', import.meta.url).href);
    a.loop = true;
    kopplaMusiken(a, ctx.createMediaElementSource(a));
  }
  if (lat.styrka && musiken?.ljud.paused) void musiken.ljud.play().catch(() => {});
}
/** Filtret och styrkan. Spelaren och dess källa är alltid samma, för på en surfplatta får bara den som har startats av ett tryck låta. */
function kopplaMusiken(ljud: HTMLAudioElement, kalla: MediaElementAudioSourceNode) {
  const niva = ctx!.createGain(), ton = ctx!.createBiquadFilter(), matare = ctx!.createAnalyser();
  niva.gain.value = 0;
  ton.type = 'lowpass';
  ton.frequency.value = ljusast();
  matare.fftSize = 2048;
  kalla.disconnect();
  musiken?.niva.disconnect();
  kalla.connect(ton).connect(niva).connect(ctx!.destination);
  ton.connect(matare);
  musiken = { ljud, kalla, niva, ton, matare };
  stallMusiken();
}
/** Musiken ska aldrig bara ta slut. Har spelaren stannat laddas den om och fortsätter på samma ställe, och har filtret tystnat byts det ut. */
const vakt = { nasta: 0, forr: -1, still: 0, tyst: 0, prov: new Float32Array(2048) };
function vaktaMusiken() {
  const nu = performance.now();
  if (!musiken || nu < vakt.nasta) return;
  vakt.nasta = nu + 1000;
  const { ljud, kalla, matare } = musiken, { currentTime } = ljud;
  vakt.still = currentTime === vakt.forr ? vakt.still + 1 : 0;
  vakt.forr = currentTime;
  matare.getFloatTimeDomainData(vakt.prov);
  vakt.tyst = vakt.still || vakt.prov.some((v) => Math.abs(v) > 1e-5) ? 0 : vakt.tyst + 1;
  const still = vakt.still >= 3;
  if (!still && vakt.tyst < 5) return;
  vakt.still = vakt.tyst = -4; // den får några sekunder på sig att komma igång
  kopplaMusiken(ljud, kalla);
  if (!still) return;
  ljud.load();
  ljud.currentTime = currentTime;
  void ljud.play().catch(() => {});
}
function stallMusiken() {
  if (!ctx || !musiken) return;
  musiken.niva.gain.setTargetAtTime(lat.styrka * MUSIK, ctx.currentTime, 0.8);
  musiken.ton.frequency.setTargetAtTime(ljusast(), ctx.currentTime, lat.dov ? 0.25 : 0.7);
}
function musik(styrka: number, dov: boolean | number = false) {
  if (lat.styrka !== styrka || lat.dov !== dov) {
    Object.assign(lat, { styrka, dov });
    stallMusiken();
  }
  // Ett samtal eller ett larm kan tysta en surfplatta mitt i spelet. Då tar ljudet fart igen utan att någon behöver röra den.
  if (ctx && ctx.state !== 'running' && !document.hidden && performance.now() > vakt.nasta) (vakt.nasta = performance.now() + 2000), void ctx.resume().catch(() => {});
  if (ctx?.state !== 'running') return;
  if (styrka) spelaMusiken(), vaktaMusiken();
  else if (musiken && musiken.niva.gain.value < 0.005) musiken.ljud.pause();
}
/** Traktorns motor: ett mjukt dunkande som stiger i ton med varvet. Styrkan 0 stänger av den. */
let motorn: { q: OscillatorNode[]; niva: GainNode; takt: OscillatorNode } | null = null;
function motor(varv: number, styrka: number) {
  if (!motorn && runt('motor-gang', styrka * 0.38, 0.82 + varv * 0.42, 0.12)) return;
  if (ctx?.state !== 'running' || (!motorn && !styrka)) return;
  if (!motorn) {
    const f = ctx.createBiquadFilter(), dunk = ctx.createGain(), niva = ctx.createGain(), takt = ctx.createOscillator(), djup = ctx.createGain();
    f.type = 'lowpass';
    f.frequency.value = 340;
    dunk.gain.value = 0.55;
    djup.gain.value = 0.45;
    niva.gain.value = 0;
    takt.connect(djup).connect(dunk.gain);
    const q = (['sawtooth', 'triangle'] as const).map((typ) => { const o = ctx!.createOscillator(); o.type = typ; o.connect(f); o.start(); return o; });
    f.connect(dunk).connect(niva).connect(ut);
    takt.start();
    motorn = { q, niva, takt };
  }
  const t = ctx.currentTime;
  motorn.q.forEach((o, i) => o.frequency.setTargetAtTime((44 + varv * 34) * (i ? 2 : 1), t, 0.18));
  motorn.takt.frequency.setTargetAtTime(9 + varv * 8, t, 0.18);
  motorn.niva.gain.setTargetAtTime(styrka * 0.3, t, 0.12);
  if (styrka) return;
  for (const o of [...motorn.q, motorn.takt]) o.stop(t + 0.8);
  motorn = null;
}
/** Det som låter om en inspelning saknas: samma ljud, skapade i webbläsaren. */
const konst = {
  tuta: () => [0, 0.26].forEach((om) => [233, 294].forEach((h) => tonen(h, h, om ? 0.5 : 0.18, { typ: 'square', styrka: 0.055, om }))),
  yl: (hz: number, om: number) => (tonen(hz * 0.7, hz, 0.5, { styrka: 0.2, om }), tonen(hz, hz * 0.96, 1.1, { styrka: 0.22, om: om + 0.4 })),
  /** Ett får: en ljus röst som darrar. */
  ba: (hojd: number) => {
    if (ctx?.state !== 'running') return;
    const t = ctx.currentTime, l = 0.45 + Math.random() * 0.3, hz = 300 * hojd * (0.92 + Math.random() * 0.16), rost = ctx.createOscillator(), dar = ctx.createOscillator(), djup = ctx.createGain(), skalv = ctx.createGain(), gap = ctx.createBiquadFilter(), niva = ctx.createGain(), slut = ctx.createGain();
    rost.type = 'sawtooth';
    rost.frequency.setValueAtTime(hz * 0.92, t);
    rost.frequency.linearRampToValueAtTime(hz, t + 0.07);
    rost.frequency.linearRampToValueAtTime(hz * 0.88, t + l);
    dar.frequency.value = 8.5;
    djup.gain.value = hz * 0.05;
    skalv.gain.value = 0.35;
    niva.gain.value = 0.65;
    gap.type = 'bandpass';
    gap.Q.value = 1.3;
    gap.frequency.setValueAtTime(600 * hojd, t);
    gap.frequency.linearRampToValueAtTime(1250 * hojd, t + 0.1);
    gap.frequency.linearRampToValueAtTime(900 * hojd, t + l);
    slut.gain.setValueAtTime(0.0001, t);
    slut.gain.exponentialRampToValueAtTime(0.2, t + 0.05);
    slut.gain.setValueAtTime(0.2, t + l * 0.7);
    slut.gain.exponentialRampToValueAtTime(0.0001, t + l);
    dar.connect(djup).connect(rost.frequency);
    dar.connect(skalv).connect(niva.gain);
    rost.connect(gap).connect(niva).connect(slut).connect(ut);
    for (const q of [rost, dar]) (q.start(t), q.stop(t + l + 0.05));
  },
  /** En gris: korta stötar genom näsan. */
  noff: (hojd: number) => [0, 0.13].forEach((om) => (tonen(150 * hojd, 105 * hojd, 0.1, { typ: 'sawtooth', styrka: 0.13, om }), brus(0.1, 620 * hojd, 0.4, om))),
  /** En ko: en lång låg ton som öppnar sig. */
  mu: (hojd: number) => (tonen(102 * hojd, 132 * hojd, 0.5, { typ: 'sawtooth', styrka: 0.09 }), tonen(132 * hojd, 94 * hojd, 0.9, { typ: 'sawtooth', styrka: 0.09, om: 0.42 })),
  /** En höna som blir störd: kack-kack-kaa. */
  kackel: () => [0, 0.11, 0.2].forEach((om, i) => (tonen(i === 2 ? 560 : 640, i === 2 ? 980 : 520, i === 2 ? 0.2 : 0.06, { typ: 'square', styrka: 0.045, om }), brus(0.05, 2600, 0.08, om))),
  knak: (n: number) => { for (let i = 0; i < n; i++) (brus(0.045, 1500 + Math.random() * 2600, 0.55, i * 0.035 + Math.random() * 0.05), tonen(520 + Math.random() * 500, 160, 0.06, { typ: 'square', styrka: 0.07, om: i * 0.04 })); },
  kvack: (om: number, i: number) => (tonen(430 - i * 25, 250, 0.13, { typ: 'sawtooth', styrka: 0.07, om }), tonen(860, 520, 0.1, { typ: 'square', styrka: 0.02, om })),
};
/** När nästa puff i det konstgjorda spinnandet får komma. */
let spinnTid = 0;
/** Inspelningen om den finns, annars det som skapas här. */
const riktigt = (namn: string, o: Sa, annars: () => unknown) => void (spela(namn, o) || annars());

/** Det som hörs i bakgrunden i varje miljö och hur starkt, djuren som hörs av sig då och då, och hur starkt vattnet porlar vid stranden. */
const BAKGRUND: Record<string, { namn: string; styrka: number; djur?: string; ofta?: number; vatten?: number }> = {
  tradgard: { namn: 'miljo-tradgard', styrka: 0.13, djur: 'fagel', ofta: 9, vatten: 0.16 },
  aker: { namn: 'miljo-aker', styrka: 0.15, djur: 'fagel', ofta: 13, vatten: 0.16 },
  skog: { namn: 'miljo-natt', styrka: 0.16, vatten: 0.1 },
  fabrik: { namn: 'miljo-fabrik', styrka: 0.13 },
  vik: { namn: 'vagor', styrka: 0.17, djur: 'mas', ofta: 5 },
  fjall: { namn: 'miljo-vind', styrka: 0.13 },
  rymd: { namn: 'miljo-vind', styrka: 0.1 },
  djungel: { namn: 'miljo-tradgard', styrka: 0.1, djur: 'fagel', ofta: 7 },
};
let platsen: (typeof BAKGRUND)[string] | undefined, djurTid = 0;

export const ljud = {
  musik,
  /** Försöker utan tryck. Det går i webbläsare som redan litar på sidan, till exempel när man kommer tillbaka till startskärmen. */
  prova: vackLjudet,
  motor,
  /** Fåglar, vind och annat som hör till platsen, svagt bakom musiken. Anropas i varje bild. hors är falskt i menyer och paus, och då tystnar allt som går runt. plats är en annan plats än kapitlets, i scenen före det. */
  miljo: (miljo: string, hors: boolean, plats = miljo) => {
    forbered(miljo);
    slingorna(hors ? 1 : 0);
    if (!hors) return;
    const q = (platsen = BAKGRUND[plats]), t = ctx?.currentTime ?? 0;
    if (!q) return;
    runt(q.namn, q.styrka, 1, 1.4);
    if (!q.djur || t < djurTid) return;
    if (djurTid) spela(q.djur, { styrka: q.styrka * (0.7 + Math.random() * 0.6), pan: Math.random() * 1.4 - 0.7, slump: 0.12 });
    djurTid = t + q.ofta! * (0.5 + Math.random());
  },
  /** Vattnet vid stranden. nara är 1 ute på vattnet och 0 långt ifrån. */
  porla: (nara: number) => void runt('porla', nara * (platsen?.vatten ?? 0), 1, 0.4),
  /** Humlans vingar. varv 1 är full fart. */
  humla: (varv: number, styrka: number) => void runt('humla', styrka * 0.3, 0.72 + varv * 0.4, 0.1),
  /** Nyckelpigans vingar: samma surr, fast ljusare och mycket svagare. */
  nyckelpiga: (styrka: number) => void runt('humla', styrka * 0.07, 1.75, 0.07),
  /** Vatten som forsar fram. */
  fors: (styrka: number) => void runt('fors', styrka * 0.34, 1, 0.25),
  /** Nosen drar in luft. */
  snus: (om = 0) => riktigt('snus', { styrka: 0.17, om, langd: 0.24 }, () => brus(0.13, 2600, 0.16, om)),
  /** Något stort snarkar så att marken skakar. */
  mullra: (langd: number, styrka = 1) => (tonen(46, 34, langd, { typ: 'sawtooth', styrka: 0.16 * styrka }), tonen(69, 52, langd, { typ: 'triangle', styrka: 0.3 * styrka }), brus(langd, 170, 0.9 * styrka)),
  /** En strålkastare tänds. */
  lampa: (hojd = 1) => (riktigt('klick', { styrka: 0.4 }, () => brus(0.03, 3400, 0.35)), tonen(330 * hojd, 495 * hojd, 0.32, { typ: 'sine', styrka: 0.16 })),
  pigg: () => [392, 494, 659].forEach((h, i) => tonen(h, h * 1.02, 0.2, { styrka: 0.14, om: i * 0.11 })),
  /** Motorn hostar till innan den startar. */
  host: (hojd = 1) => riktigt('motor-start', { styrka: 0.55, fran: 1.1, langd: 0.4, fart: 0.95 * hojd }, () => (tonen(58 * hojd, 96 * hojd, 0.24, { typ: 'sawtooth', styrka: 0.22 }), brus(0.22, 520, 0.7))),
  tuta: () => riktigt('tuta', { styrka: 0.5 }, konst.tuta),
  skall: (liten: boolean, om = 0, styrka = 1) => riktigt(liten ? 'skall-liten' : 'skall-stor', { styrka: INSPELAT_SKALL * styrka, om }, () => voff(liten, om, styrka)),
  yl: (hz: number, om = 0) => riktigt(hz > 500 ? 'yl-liten' : 'yl-stor', { styrka: 0.6, om }, () => konst.yl(hz, om)),
  /** Ett får bräker. Högre ton ger ett mindre får. */
  ba: (hojd = 1) => riktigt(hojd > 1.22 ? 'lamm' : 'far', { styrka: 0.5, fart: 0.95 + (hojd - 1) * 0.4 }, () => konst.ba(hojd)),
  noff: (hojd = 1) => riktigt('gris', { styrka: 0.5, fart: hojd }, () => konst.noff(hojd)),
  mu: (hojd = 1) => riktigt('ko', { styrka: 0.5, fart: hojd }, () => konst.mu(hojd)),
  kackel: () => riktigt('hona', { styrka: 0.4 }, konst.kackel),
  /** Handpumpen gnisslar i takt och vattnet plaskar. */
  pump: () => [0, 0.5, 1].forEach((om) => {
    riktigt('gnissel', { styrka: 0.22, om, nr: 0, fart: 1.5, langd: 0.34 }, () => (tonen(420, 640, 0.16, { styrka: 0.05, om }), tonen(560, 380, 0.14, { styrka: 0.04, om: om + 0.22 })));
    riktigt('plask', { styrka: 0.26, om: om + 0.22, fart: 1.5, langd: 0.5 }, () => brus(0.4, 1500, 0.22, om + 0.25));
  }),
  /** Husse visslar långt borta, och starkare ju närmare. */
  vissling: (om = 0, nara = 1) => (tonen(1150, 1500, 0.3, { typ: 'sine', styrka: 0.07 * nara, om }), tonen(1500, 1150, 0.5, { typ: 'sine', styrka: 0.07 * nara, om: om + 0.35 })),
  /** Något tungt slår i marken. Den låga tonen ger tyngd, inspelningen säger vad det är. */
  duns: (styrka = 0.7, mot = 'sten-duns') => (tonen(120, 45, 0.25, { typ: 'sine', styrka }), riktigt(mot, { styrka: Math.min(1.1, styrka * 0.9) }, () => brus(0.2, 500, styrka))),
  /** Trä som spricker. n är hur många smällar. */
  knak: (n: number) => {
    if (n > 5) riktigt('tra-brak', { styrka: 0.95 }, () => konst.knak(n));
    else riktigt('tra-knak', { styrka: 0.8 }, () => konst.knak(n));
    if (n > 5) spela('tra-knak', { styrka: 0.7, om: 0.05 });
  },
  /** En anka kvackar. */
  kvack: (n = 1) => { for (let i = 0; i < n; i++) riktigt('anka', { styrka: 0.4, om: i * 0.3, fart: 1.05 - i * 0.04 }, () => konst.kvack(i * 0.19, i)); },
  /** Den stora kattens butter jamande. */
  kattjam: () => riktigt('katt-jam', { styrka: 0.5 }, () => (tonen(170, 250, 0.25, { typ: 'sawtooth', styrka: 0.09 }), tonen(250, 140, 0.55, { typ: 'sawtooth', styrka: 0.09, om: 0.22 }))),
  /** Ett kort, förnärmat fräsande. */
  kattfras: () => riktigt('katt-fras', { styrka: 0.35 }, () => brus(0.55, 5200, 0.22)),
  /** Kattens spinnande. Anropas i varje bild så länge han spinner, och styrkan 0 tystar det. */
  kattspinn: (styrka: number) => {
    if (runt('katt-spinn', styrka * 0.3, 1, 0.25) || !styrka || !ctx || ctx.currentTime < spinnTid) return;
    spinnTid = ctx.currentTime + 0.045;
    brus(0.04, 260, 0.5 * styrka);
  },
  /** Ett vänligt kurrande. */
  kattmrr: () => riktigt('katt-mrr', { styrka: 0.45 }, () => [0, 0.07, 0.14, 0.21, 0.28].forEach((om, i) => tonen(150 + i * 14, 165 + i * 14, 0.08, { typ: 'triangle', styrka: 0.13, om }))),
  /** En björn som brummar, dovt men snällt. */
  bjorn: () => riktigt('bjorn', { styrka: 0.45 }, () => (tonen(75, 58, 0.9, { typ: 'sawtooth', styrka: 0.11 }), brus(0.9, 220, 0.5))),
  /** En krispig tugga sallad. */
  mums: () => riktigt('mums', { styrka: 0.34 }, () => [0, 0.05, 0.11].forEach((om, i) => brus(0.045, 3400 - i * 700, 0.16, om))),
  /** Ett ben landar i räknaren. Tonerna går uppåt och passar i alla kapitel. */
  rakna: (n: number) => { const hz = [523.25, 587.33, 698.46, 783.99, 880, 1046.5, 1174.66, 1396.91, 1567.98, 1760][n % 10]; tonen(hz, hz * 1.01, 0.16, { typ: 'triangle', styrka: 0.1 }); },
  /** Ett par tassar slår i marken. */
  tass: (u: Underlag, liten: boolean, styrka: number) => void spela(`tass-${u}`, { styrka: (liten ? 0.11 : 0.16) * styrka, fart: liten ? 1.14 : 0.94, slump: 0.1 }),
  /** Tassar i vatten. */
  vada: () => riktigt('tass-vatten', { styrka: 0.32 }, () => brus(0.12, 1000, 0.2)),
  klick: () => riktigt('klick', { styrka: 0.4 }, () => (brus(0.04, 3000, 0.4), brus(0.05, 1800, 0.4, 0.09))),
  /** Låset i dörren och den lilla luckan som klapprar. */
  las: () => riktigt('las', { styrka: 0.45 }, () => (brus(0.04, 3000, 0.4), brus(0.05, 1800, 0.4, 0.09))),
  lucka: () => riktigt('lucka', { styrka: 0.5 }, () => (brus(0.04, 3000, 0.4), brus(0.05, 1800, 0.4, 0.09))),
  dorr: () => (tonen(120, 45, 0.25, { typ: 'sine', styrka: 0.6 }), riktigt('dorr', { styrka: 0.9 }, () => brus(0.2, 500, 0.9))),
  steg: (mot: Underlag = 'tra', styrka = 0.3) => riktigt(`tass-${mot}`, { styrka, slump: 0.1 }, () => brus(0.06, 700, 0.12)),
  bil: () => riktigt('bil', { styrka: 0.42 }, () => (tonen(55, 95, 1.1, { typ: 'sawtooth', styrka: 0.1 }), tonen(95, 60, 1.8, { typ: 'sawtooth', styrka: 0.07, om: 1.1 }))),
  prat: (hz: number, n: number) => { for (let i = 0; i < n; i++) tonen(hz * (0.9 + Math.random() * 0.3), hz, 0.1, { typ: 'square', styrka: 0.035, om: i * 0.13 }); },
  /** En medalj faller ner och hänger och svänger: skyltens duns, metallen som klingar och en liten treklang. */
  medalj: () => (spela('bjallror', { styrka: 0.2 }), spela('glitter', { styrka: 0.22, om: 0.12 }), [523.25, 659.25, 783.99, 1046.5].forEach((hz, n) => klang(hz, 0.9, { styrka: 0.11, om: 0.1 + n * 0.09 }))),
  /** Ett ben tänds på slutskärmen, i en stigande treklang. */
  ben: (n: number) => (spela('glitter', { styrka: 0.2, nr: n }), tonen([523, 659, 784][n], [523, 659, 784][n], 0.5, { styrka: 0.22 }), tonen([1047, 1319, 1568][n], [1047, 1319, 1568][n], 0.35, { styrka: 0.1, om: 0.05 })),
  fanfar: () => [523, 659, 784, 1047].forEach((h, i) => tonen(h, h, 0.45, { styrka: 0.22, om: i * 0.14 })),
};
