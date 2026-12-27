import { INST } from '../installningar';

/** Hundarnas skall, samma inspelningar som på spelskärmen. Telefonen hämtar bara sin egen hunds. */
const FILER = import.meta.glob('../ljud/effekter/skall-*.m4a', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
type Storlek = 'liten' | 'stor';

let ctx: AudioContext | null = null;
let ut: AudioNode | null = null;
/** Vems skall som finns här, och hur mycket varje inspelning ska höjas för att de ska låta lika starkt. */
let vems: Storlek | null = null, klipp: { b: AudioBuffer; niva: number }[] = [], senaste = -1, nar = -9;

/** Safari kräver ett tryck innan ljud får låta. Anropas vid varje tryck, är gratis när ljudet redan är igång. */
export function vackLjud() {
  ctx ??= new AudioContext();
  if (ctx.state !== 'running') void ctx.resume().catch(() => {});
}
// På en telefon räknas trycket först när fingret lyfts, inte när det landar.
for (const h of ['pointerup', 'touchend', 'click']) addEventListener(h, vackLjud, { capture: true, passive: true });

/** Ett kort, mjukt blipp som svar på tryck. */
export function blipp(hz: number, uppat: boolean, styrka = 0.25) {
  if (ctx?.state !== 'running') return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  const f = hz * (0.97 + Math.random() * 0.06);
  o.type = 'triangle';
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * (uppat ? 1.6 : 0.7), t + 0.09);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(styrka, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + 0.16);
}

/** En telefons högtalare hörs knappt under 400 Hz. Därför jämnas skallen ut efter det som är ljusare, annars blir den stora hundens för svagt. */
export function niva(d: Float32Array, takt: number): number {
  const n = Math.floor(takt / 20), a = 1 - Math.exp((-2 * Math.PI * 400) / takt);
  let mest = 1e-4, topp = 1e-4, djup = 0;
  for (let i = 0; i < d.length; i += n) {
    const slut = Math.min(d.length, i + n);
    let s = 0;
    for (let j = i; j < slut; j++) {
      djup += a * (d[j] - djup);
      s += (d[j] - djup) ** 2;
      topp = Math.max(topp, Math.abs(d[j]));
    }
    mest = Math.max(mest, Math.sqrt(s / n));
  }
  return Math.min(INST.telefonskall.styrka / mest, INST.telefonskall.topp / topp);
}
/** Hämtar hundens skall i förväg, så att det första inte kommer för sent. */
export async function hamtaSkall(storlek: Storlek) {
  if (vems === storlek) return;
  vems = storlek;
  klipp = [];
  ctx ??= new AudioContext();
  const alla = await Promise.all(Object.entries(FILER).filter(([f]) => f.includes(`skall-${storlek}-`)).map(async ([, url]) => {
    try {
      const b = await ctx!.decodeAudioData(await (await fetch(url)).arrayBuffer());
      return { b, niva: niva(b.getChannelData(0), b.sampleRate) };
    } catch {
      return null; // Utan ljud går det lika bra att spela.
    }
  }));
  if (vems === storlek) klipp = alla.filter((k) => !!k);
}
/** Hunden skäller ur telefonen. Svarar om det hördes. */
export function skall(): boolean {
  if (ctx?.state !== 'running' || !klipp.length) return false;
  const t = ctx.currentTime;
  if (t - nar < INST.telefonskall.mellan) return false;
  nar = t;
  // Aldrig samma inspelning två gånger i rad.
  senaste = (senaste + 1 + Math.floor(Math.random() * Math.max(1, klipp.length - 1))) % klipp.length;
  if (!ut) {
    // Topparna trycks ihop lite, så att det hörs tydligt ur en liten högtalare utan att spraka.
    const k = ctx.createDynamicsCompressor();
    k.threshold.value = -14;
    k.ratio.value = 6;
    k.attack.value = 0.002;
    k.release.value = 0.12;
    (ut = k).connect(ctx.destination);
  }
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = klipp[senaste].b;
  s.playbackRate.value = 0.96 + Math.random() * 0.08;
  g.gain.value = klipp[senaste].niva;
  s.connect(g).connect(ut);
  s.start(t);
  return true;
}
