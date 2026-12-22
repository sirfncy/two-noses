import type { Handelse } from '../regler/varld';

/** Alla ljud utom musiken skapas här. */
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

/** En ton som glider från en höjd till en annan. */
export function tonen(fran: number, till: number, langd: number, o: { typ?: OscillatorType; styrka?: number; om?: number } = {}) {
  if (ctx?.state !== 'running') return;
  const t = ctx.currentTime + (o.om ?? 0), q = ctx.createOscillator(), g = ctx.createGain(), v = 0.97 + Math.random() * 0.06;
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
const MUSIK = 1.75, SKALL = 0.55;
/** Musiken börjar på startskärmen och spelar hela vägen. dov: den hörs inifrån huset, som genom en stängd dörr. */
let musiken: { ljud: HTMLAudioElement; niva: GainNode; ton: BiquadFilterNode } | null = null;
const lat = { styrka: 0, dov: false }, OPPEN = 19000, DOV = 520;
function spelaMusiken() {
  if (!ctx || (!musiken && !lat.styrka)) return;
  if (!musiken) {
    const a = new Audio(new URL('../ljud/hive-and-seek.m4a', import.meta.url).href), niva = ctx.createGain(), ton = ctx.createBiquadFilter();
    a.loop = true;
    niva.gain.value = 0;
    ton.type = 'lowpass';
    ton.frequency.value = lat.dov ? DOV : OPPEN;
    ctx.createMediaElementSource(a).connect(ton).connect(niva).connect(ctx.destination);
    musiken = { ljud: a, niva, ton };
    stallMusiken();
  }
  if (lat.styrka && musiken.ljud.paused) void musiken.ljud.play().catch(() => {});
}
function stallMusiken() {
  if (!ctx || !musiken) return;
  musiken.niva.gain.setTargetAtTime(lat.styrka * MUSIK, ctx.currentTime, 0.8);
  musiken.ton.frequency.setTargetAtTime(lat.dov ? DOV : OPPEN, ctx.currentTime, lat.dov ? 0.25 : 0.7);
}
function musik(styrka: number, dov = false) {
  if (lat.styrka !== styrka || lat.dov !== dov) {
    Object.assign(lat, { styrka, dov });
    stallMusiken();
  }
  if (ctx?.state !== 'running') return;
  if (styrka) spelaMusiken();
  else if (musiken && musiken.niva.gain.value < 0.005) musiken.ljud.pause();
}
/** Traktorns motor: ett mjukt dunkande som stiger i ton med varvet. Styrkan 0 stänger av den. */
let motorn: { q: OscillatorNode[]; niva: GainNode; takt: OscillatorNode } | null = null;
function motor(varv: number, styrka: number) {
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
export const ljud = {
  musik,
  /** Försöker utan tryck. Det går i webbläsare som redan litar på sidan, till exempel när man kommer tillbaka till startskärmen. */
  prova: vackLjudet,
  motor,
  /** Nosen drar in luft. */
  snus: (om = 0) => brus(0.13, 2600, 0.16, om),
  /** Något stort snarkar så att marken skakar. */
  mullra: (langd: number, styrka = 1) => (tonen(46, 34, langd, { typ: 'sawtooth', styrka: 0.16 * styrka }), tonen(69, 52, langd, { typ: 'triangle', styrka: 0.3 * styrka }), brus(langd, 170, 0.9 * styrka)),
  /** En strålkastare tänds. */
  lampa: (hojd = 1) => (brus(0.03, 3400, 0.35), tonen(330 * hojd, 495 * hojd, 0.32, { typ: 'sine', styrka: 0.16 })),
  pigg: () => [392, 494, 659].forEach((h, i) => tonen(h, h * 1.02, 0.2, { styrka: 0.14, om: i * 0.11 })),
  /** Motorn hostar till innan den startar. */
  host: (hojd = 1) => (tonen(58 * hojd, 96 * hojd, 0.24, { typ: 'sawtooth', styrka: 0.22 }), brus(0.22, 520, 0.7)),
  tuta: () => [0, 0.26].forEach((om) => [233, 294].forEach((h) => tonen(h, h, om ? 0.5 : 0.18, { typ: 'square', styrka: 0.055, om }))),
  skall: voff,
  yl: (hz: number, om = 0) => (tonen(hz * 0.7, hz, 0.5, { styrka: 0.2, om }), tonen(hz, hz * 0.96, 1.1, { styrka: 0.22, om: om + 0.4 })),
  /** Ett får bräker: en ljus röst som darrar. Högre ton ger ett mindre får. */
  ba: (hojd = 1) => {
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
  /** En gris grymtar: korta stötar genom näsan. */
  noff: (hojd = 1) => [0, 0.13].forEach((om) => (tonen(150 * hojd, 105 * hojd, 0.1, { typ: 'sawtooth', styrka: 0.13, om }), brus(0.1, 620 * hojd, 0.4, om))),
  /** En ko råmar: en lång låg ton som öppnar sig. */
  mu: (hojd = 1) => {
    if (ctx?.state !== 'running') return;
    const t = ctx.currentTime, l = 1 + Math.random() * 0.4, hz = 118 * hojd * (0.94 + Math.random() * 0.12), rost = ctx.createOscillator(), gap = ctx.createBiquadFilter(), slut = ctx.createGain();
    rost.type = 'sawtooth';
    rost.frequency.setValueAtTime(hz * 0.86, t);
    rost.frequency.linearRampToValueAtTime(hz * 1.12, t + l * 0.35);
    rost.frequency.linearRampToValueAtTime(hz * 0.8, t + l);
    gap.type = 'lowpass';
    gap.Q.value = 2.5;
    gap.frequency.setValueAtTime(240 * hojd, t);
    gap.frequency.linearRampToValueAtTime(760 * hojd, t + l * 0.4);
    gap.frequency.linearRampToValueAtTime(320 * hojd, t + l);
    slut.gain.setValueAtTime(0.0001, t);
    slut.gain.exponentialRampToValueAtTime(0.16, t + 0.12);
    slut.gain.setValueAtTime(0.16, t + l * 0.75);
    slut.gain.exponentialRampToValueAtTime(0.0001, t + l);
    rost.connect(gap).connect(slut).connect(ut);
    rost.start(t);
    rost.stop(t + l + 0.05);
  },
  /** En höna som blir störd: kack-kack-kaa. */
  kackel: () => [0, 0.11, 0.2].forEach((om, i) => (tonen(i === 2 ? 560 : 640, i === 2 ? 980 : 520, i === 2 ? 0.2 : 0.06, { typ: 'square', styrka: 0.045, om }), brus(0.05, 2600, 0.08, om))),
  /** Handpumpen gnisslar två gånger och vattnet plaskar. */
  pump: () => [0, 0.5, 1].forEach((om) => (tonen(420, 640, 0.16, { styrka: 0.05, om }), tonen(560, 380, 0.14, { styrka: 0.04, om: om + 0.22 }), brus(0.4, 1500, 0.22, om + 0.25))),
  /** Husse visslar långt borta, och starkare ju närmare. */
  vissling: (om = 0, nara = 1) => (tonen(1150, 1500, 0.3, { typ: 'sine', styrka: 0.07 * nara, om }), tonen(1500, 1150, 0.5, { typ: 'sine', styrka: 0.07 * nara, om: om + 0.35 })),
  duns: (styrka = 0.7) => (tonen(120, 45, 0.25, { typ: 'sine', styrka }), brus(0.2, 500, styrka)),
  /** Trä som spricker. n är hur många smällar. */
  knak: (n: number) => { for (let i = 0; i < n; i++) (brus(0.045, 1500 + Math.random() * 2600, 0.55, i * 0.035 + Math.random() * 0.05), tonen(520 + Math.random() * 500, 160, 0.06, { typ: 'square', styrka: 0.07, om: i * 0.04 })); },
  /** Ankan i diket kvackar. */
  kvack: (n = 1) => { for (let i = 0; i < n; i++) (tonen(430 - i * 25, 250, 0.13, { typ: 'sawtooth', styrka: 0.07, om: i * 0.19 }), tonen(860, 520, 0.1, { typ: 'square', styrka: 0.02, om: i * 0.19 })); },
  /** En krispig tugga sallad. */
  mums: () => [0, 0.05, 0.11].forEach((om, i) => brus(0.045, 3400 - i * 700, 0.16, om)),
  /** Tassar i vatten. */
  vada: () => brus(0.12, 1000, 0.2),
  klick: () => (brus(0.04, 3000, 0.4), brus(0.05, 1800, 0.4, 0.09)),
  steg: () => brus(0.06, 700, 0.12),
  bil: () => (tonen(55, 95, 1.1, { typ: 'sawtooth', styrka: 0.1 }), tonen(95, 60, 1.8, { typ: 'sawtooth', styrka: 0.07, om: 1.1 })),
  prat: (hz: number, n: number) => { for (let i = 0; i < n; i++) tonen(hz * (0.9 + Math.random() * 0.3), hz, 0.1, { typ: 'square', styrka: 0.035, om: i * 0.13 }); },
  /** Ett ben tänds på slutskärmen, i en stigande treklang. */
  ben: (n: number) => (tonen([523, 659, 784][n], [523, 659, 784][n], 0.5, { styrka: 0.22 }), tonen([1047, 1319, 1568][n], [1047, 1319, 1568][n], 0.35, { styrka: 0.1, om: 0.05 })),
  fanfar: () => [523, 659, 784, 1047].forEach((h, i) => tonen(h, h, 0.45, { styrka: 0.22, om: i * 0.14 })),
};
export function spelaHandelse(h: Handelse, liten: boolean) {
  const f: Partial<Record<Handelse['typ'], () => void>> = {
    skall: () => ljud.skall(liten),
    // Ett mörkt voff och ett klibbigt sug.
    klibb: () => (voff(liten, 0, 0.7), tonen(190, 520, 0.2, { typ: 'sine', styrka: 0.3, om: 0.14 }), tonen(420, 160, 0.14, { typ: 'sine', styrka: 0.2, om: 0.32 })),
    blomma: () => tonen(330, 880, 0.3, { styrka: 0.12 }),
    plums: () => (tonen(500, 120, 0.3, { typ: 'sine' }), brus(0.35, 1200, 0.4)),
    torrt: () => ljud.duns(0.5),
    bubbla: () => tonen(700, 1500, 0.09, { typ: 'sine' }),
    knuffklar: () => ljud.duns(0.5),
    port: () => brus(0.4, 900, 0.3),
    morot: () => (tonen(180, 720, 0.4), tonen(720, 900, 0.2, { om: 0.35 })),
    godis: () => (tonen(880, 990, 0.09, { styrka: 0.14 }), tonen(1320, 1400, 0.16, { styrka: 0.14, om: 0.07 })),
    ben: ljud.fanfar,
    // En liten bubbla som går uppåt, ljusare för den lilla hunden.
    klunk: () => (tonen(liten ? 640 : 420, liten ? 1080 : 760, 0.055, { styrka: 0.13 }), brus(0.05, 1900, 0.06, 0.015)),
    skal: () => [392, 523, 659].forEach((q, i) => tonen(q, q, 0.3, { styrka: 0.18, om: i * 0.1 })),
    studs: () => tonen(160, 640, 0.3, { typ: 'sine', styrka: 0.4 }),
    groda: () => (tonen(170, 120, 0.12, { typ: 'square', styrka: 0.12 }), tonen(190, 120, 0.16, { typ: 'square', styrka: 0.12, om: 0.17 })),
    // Tassar som krafsar i jorden.
    grav: () => [0, 0.09, 0.18, 0.27].forEach((om, i) => brus(0.07, i % 2 ? 1500 : 900, 0.4, om)),
    fynd: () => (tonen(240, 900, 0.16, { typ: 'sine', styrka: 0.35 }), [784, 988, 1319].forEach((q, i) => tonen(q, q, 0.18, { styrka: 0.14, om: 0.12 + i * 0.08 }))),
    rulla: () => (tonen(260, 90, 0.3, { typ: 'sine', styrka: 0.3 }), brus(0.35, 600, 0.45), tonen(140, 320, 0.2, { typ: 'sine', styrka: 0.22, om: 0.3 }), brus(0.2, 2400, 0.25, 0.62)),
    // Stenen mullrar fram och är till sist ur vägen.
    rullar: () => (brus(0.3, 240, 0.7), tonen(62, 48, 0.26, { typ: 'sine', styrka: 0.3 })),
    // Stenen vickar på kanten så att jorden rasar, slår i vattnet med ett djupt plums och lägger sig på botten medan det bubblar.
    kantar: () => ([0, 0.09, 0.2, 0.34, 0.5].forEach((om, i) => brus(0.07, 2300 - i * 260, 0.2, om)), tonen(96, 70, 0.5, { typ: 'triangle', styrka: 0.22 })),
    stenplask: () => (tonen(150, 38, 0.55, { typ: 'sine', styrka: 0.95 }), brus(0.5, 520, 1), brus(0.95, 1900, 0.5, 0.05), [0.5, 0.62, 0.71, 0.86, 1.05].forEach((om, i) => tonen(900 - i * 90, 520, 0.05, { typ: 'sine', styrka: 0.1, om }))),
    stenbotten: () => (tonen(74, 44, 0.3, { typ: 'sine', styrka: 0.5 }), [0.12, 0.3, 0.42, 0.66, 0.95].forEach((om, i) => tonen(190 + i * 24, 430 + i * 30, 0.09, { typ: 'sine', styrka: 0.13, om }))),
    // Snigeln: ett litet pip av förvåning och ett sug när den far in i skalet, som sedan slår i marken. Den kommer ut igen med ett plopp.
    snigelin: () => (tonen(620, 1180, 0.1, { typ: 'sine', styrka: 0.2 }), tonen(760, 130, 0.5, { typ: 'sine', styrka: 0.3, om: 0.13 }), brus(0.4, 700, 0.22, 0.18)),
    skalduns: () => (ljud.duns(0.55), tonen(330, 190, 0.12, { typ: 'triangle', styrka: 0.3 }), tonen(250, 170, 0.1, { typ: 'triangle', styrka: 0.16, om: 0.16 })),
    snigelut: () => (tonen(170, 540, 0.34, { typ: 'sine', styrka: 0.24 }), tonen(560, 900, 0.09, { typ: 'sine', styrka: 0.16, om: 0.36 })),
    // Så länge den är ute sitter den fast, och det gnisslar mjukt när Kåda trycker på.
    snigelhaller: () => (tonen(210, 330, 0.16, { typ: 'triangle', styrka: 0.14 }), tonen(330, 190, 0.22, { typ: 'triangle', styrka: 0.12, om: 0.16 })),
    skalnere: () => (ljud.duns(0.8), brus(0.5, 480, 0.8, 0.02), brus(0.3, 1300, 0.3, 0.12), [392, 523, 659].forEach((q, i) => tonen(q, q, 0.26, { styrka: 0.15, om: 0.2 + i * 0.09 }))),
    undan: () => (ljud.duns(0.45), [330, 494].forEach((q, i) => tonen(q, q, 0.22, { styrka: 0.15, om: 0.1 + i * 0.1 }))),
    // Moroten lossnar med ett plopp.
    skott: () => (tonen(150, 980, 0.17, { typ: 'sine', styrka: 0.45 }), brus(0.3, 1300, 0.5), [659, 880, 1175].forEach((q, i) => tonen(q, q, 0.2, { styrka: 0.13, om: 0.16 + i * 0.08 }))),
    // Svampen vaknar med ett glittrande ackord och studsar sedan mycket högre.
    vaknar: () => [523, 659, 784, 1047, 1319].forEach((q, i) => tonen(q, q * 1.01, 0.5, { typ: 'sine', styrka: 0.15, om: i * 0.06 })),
    storstuds: () => (tonen(95, 900, 0.46, { typ: 'sine', styrka: 0.5 }), brus(0.22, 1500, 0.35)),
    pol: () => brus(0.12, 1000, 0.2),
    ombord: () => tonen(200, 300, 0.25, { typ: 'sawtooth', styrka: 0.1 }),
    duns: () => ljud.duns(0.25),
    landat: () => ljud.duns(0.4),
    // Humlan drar igång vingarna, lyfter, skakar loss hundarna och slänger av dem.
    sats: () => (tonen(70, 205, 0.95, { typ: 'sawtooth', styrka: 0.16 }), tonen(141, 412, 0.95, { typ: 'triangle', styrka: 0.12 })),
    lyfter: () => (brus(0.6, 1500, 0.5), tonen(205, 330, 0.5, { typ: 'sawtooth', styrka: 0.12 })),
    skakar: () => [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].forEach((om, i) => tonen(i % 2 ? 260 : 190, i % 2 ? 190 : 260, 0.1, { typ: 'sawtooth', styrka: 0.11, om })),
    kastas: () => (tonen(240, 860, 0.34, { typ: 'sine', styrka: 0.3 }), tonen(860, 300, 0.4, { typ: 'sine', styrka: 0.16, om: 0.36 }), brus(0.3, 1800, 0.3)),
    kullerbytta: () => (ljud.duns(0.35), brus(0.3, 900, 0.3, 0.05)),
    // Båten glider ut: ett mjukt plask och kluckande vågor.
    avfard: () => (brus(0.6, 700, 0.35), [0.5, 1.3, 2.1, 2.9].forEach((om) => tonen(300, 190, 0.16, { typ: 'sine', styrka: 0.13, om }))),
    sak: ljud.fanfar,
    yl: () => (ljud.yl(620), ljud.yl(410, 0.12)),
    // Den stora ärtskidan knakar till och börjar luta. En stund senare landar den i vattnet och över stranden.
    valter: () => (brus(0.05, 2400, 0.4), brus(0.06, 1500, 0.4, 0.1), [0.45, 0.75, 1.02].forEach((om) => brus(0.05, 1900, 0.3, om)), tonen(420, 110, 1.3, { typ: 'sine', styrka: 0.17, om: 0.5 })),
    bro: () => (ljud.duns(0.55), brus(0.5, 800, 0.55, 0.04), tonen(110, 42, 0.3, { typ: 'sine', styrka: 0.6 }), [392, 587].forEach((q, i) => tonen(q, q, 0.24, { styrka: 0.14, om: 0.25 + i * 0.1 }))),
    // Båten slår i med bogen, och sedan kluckar vattnet mot sidorna.
    plask: () => (brus(0.55, 900, 0.7), brus(0.4, 2600, 0.3, 0.05), tonen(150, 60, 0.3, { typ: 'sine', styrka: 0.5 }), [0.55, 0.95, 1.4].forEach((om) => tonen(320, 200, 0.14, { typ: 'sine', styrka: 0.14, om }))),
    // Krukan hamnar rätt i sin krans av stenar.
    paplats: () => (ljud.duns(0.5), brus(0.18, 1400, 0.35), [523, 659, 784].forEach((q, i) => tonen(q, q, 0.24, { styrka: 0.15, om: 0.12 + i * 0.09 }))),
    // Gungbrädan slår i marken, och den som kastas i väg visslar genom luften.
    vipp: () => (tonen(210, 95, 0.12, { typ: 'triangle', styrka: 0.4 }), brus(0.09, 700, 0.5), brus(0.05, 2200, 0.25, 0.12)),
    vippkast: () => tonen(260, 1150, 0.5, { typ: 'sine', styrka: 0.34 }),
    // Maskinerna: motorn hostar igång, och varje jobb har sitt eget ljud.
    motor: () => (ljud.host(0.8), setTimeout(() => ljud.host(1), 230), setTimeout(() => ljud.host(1.25), 420), setTimeout(ljud.pigg, 700)),
    tuta: ljud.tuta,
    byt: () => [440, 587, 740].forEach((q, i) => tonen(q, q * 1.03, 0.14, { styrka: 0.16, om: i * 0.09 })),
    nekad: () => (tonen(196, 174, 0.16, { typ: 'triangle', styrka: 0.16 }), tonen(174, 156, 0.2, { typ: 'triangle', styrka: 0.16, om: 0.18 })),
    skop: () => (brus(0.32, 480, 0.8), tonen(90, 60, 0.3, { typ: 'sine', styrka: 0.35 }), brus(0.2, 1300, 0.3, 0.2)),
    lass: () => (brus(0.42, 1500, 0.6), brus(0.3, 700, 0.5, 0.1), tonen(85, 60, 0.3, { typ: 'sine', styrka: 0.3 })),
    tipp: () => (brus(0.8, 1100, 0.75), brus(0.5, 420, 0.8, 0.12), tonen(110, 48, 0.5, { typ: 'sine', styrka: 0.4, om: 0.1 }), ljud.duns(0.35)),
    rortag: () => (tonen(310, 620, 0.2, { typ: 'triangle', styrka: 0.3 }), brus(0.3, 600, 0.5), tonen(930, 900, 0.35, { typ: 'sine', styrka: 0.1, om: 0.16 })),
    rorlagt: () => (ljud.duns(0.6), tonen(280, 262, 0.5, { typ: 'triangle', styrka: 0.3 }), [392, 587].forEach((q, i) => tonen(q, q, 0.22, { styrka: 0.14, om: 0.22 + i * 0.1 }))),
    fara: () => [392, 494, 587].forEach((q, i) => tonen(q, q, 0.2, { styrka: 0.14, om: i * 0.08 })),
    ryck: () => (brus(0.3, 320, 0.9), tonen(75, 45, 0.4, { typ: 'sawtooth', styrka: 0.2 }), tonen(240, 420, 0.25, { typ: 'triangle', styrka: 0.18, om: 0.18 })),
    jordtipp: () => (brus(0.6, 620, 0.8), brus(0.4, 300, 0.7, 0.1), ljud.duns(0.4)),
    maskinklar: () => (ljud.tuta(), [523, 659, 784, 1047].forEach((q, i) => tonen(q, q, 0.34, { styrka: 0.18, om: 0.3 + i * 0.12 }))),
    // Den sista jordväggen ger vika: ett dovt ras, och sedan forsar vattnet igenom.
    brister: () => (ljud.duns(0.9), brus(0.35, 420, 1), brus(1.3, 1500, 0.55, 0.08), brus(0.9, 3000, 0.22, 0.2), [0.3, 0.42, 0.56, 0.74].forEach((om, i) => tonen(260 + i * 60, 520 + i * 80, 0.1, { typ: 'sine', styrka: 0.14, om })), [523, 784].forEach((q, i) => tonen(q, q, 0.26, { styrka: 0.14, om: 0.16 + i * 0.1 }))),
    // Vattnet är framme och flotten gungar loss.
    flotte: () => (brus(0.9, 900, 0.55), tonen(150, 70, 0.4, { typ: 'sine', styrka: 0.35 }), [0.4, 0.8, 1.3].forEach((om) => tonen(320, 210, 0.15, { typ: 'sine', styrka: 0.14, om })), [523, 659, 880].forEach((q, i) => tonen(q, q, 0.26, { styrka: 0.15, om: 0.35 + i * 0.1 }))),
    kross: () => (brus(0.28, 2200, 0.65), brus(0.2, 900, 0.6, 0.03), ljud.duns(0.35)),
    svep: () => (tonen(70, 130, 0.75, { typ: 'sawtooth', styrka: 0.07 }), brus(0.32, 700, 0.5, 0.72), brus(0.2, 1500, 0.35, 0.84)),
    small: () => (ljud.duns(1.4), brus(0.26, 420, 1), tonen(92, 44, 0.5, { typ: 'sine', styrka: 0.6 }), tonen(210, 96, 0.42, { typ: 'triangle', styrka: 0.24, om: 0.04 }), setTimeout(ljud.pigg, 380)),
    // Pumpan smäller in i trädet: en tung duns, skalet som knäcks och ett blött klafs.
    spricker: () => (ljud.duns(1.2), brus(0.09, 2600, 1, 0.02), brus(0.07, 1700, 0.9, 0.12), tonen(120, 42, 0.5, { typ: 'sine', styrka: 0.5 }), brus(0.45, 520, 0.9, 0.16), tonen(300, 90, 0.22, { typ: 'sine', styrka: 0.3, om: 0.2 }), brus(1.1, 3200, 0.16, 0.3)),
    // Fåren: de bräker i mun på varandra, luckan smäller i, och för varje får som är inne stiger tonen.
    farskutt: () => setTimeout(() => ljud.ba(1.1 + (h.nr ?? 0) * 0.07), (h.nr ?? 0) * 90 + Math.random() * 60),
    farvaken: () => (tonen(900, 1700, 0.08, { typ: 'sine', styrka: 0.25 }), setTimeout(() => ljud.ba(0.85), 160)),
    farstopp: () => setTimeout(() => ljud.ba(1.2 + (h.nr ?? 0) * 0.05), 200 + (h.nr ?? 0) * 170),
    farhopp: () => tonen(230, 620, 0.28, { typ: 'sine', styrka: 0.22 }),
    farinne: () => (ljud.duns(0.3), [1, 1.5].forEach((k, i) => tonen(392 * k * 2 ** ([0, 2, 4, 5, 7][h.nr ?? 0] / 12), 392 * k * 2 ** ([0, 2, 4, 5, 7][h.nr ?? 0] / 12), 0.3, { styrka: 0.16, om: i * 0.07 }))),
    fargrind: () => (h.nr ? (ljud.duns(0.35), brus(0.05, 1900, 0.5), tonen(300, 210, 0.12, { typ: 'triangle', styrka: 0.2 })) : (brus(0.05, 1500, 0.4), tonen(210, 300, 0.1, { typ: 'triangle', styrka: 0.16 }))),
    vagoppen: () => (ljud.fanfar(), tonen(170, 260, 0.5, { typ: 'sawtooth', styrka: 0.05 }), setTimeout(() => ljud.duns(0.5), 420)),
    avstigning: () => (ljud.duns(0.8), brus(0.6, 300, 0.8, 0.05), [392, 523, 659].forEach((q, i) => tonen(q, q, 0.3, { styrka: 0.16, om: 0.4 + i * 0.12 }))),
  };
  f[h.typ]?.();
}
