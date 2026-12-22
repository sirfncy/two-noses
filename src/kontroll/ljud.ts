let ctx: AudioContext | null = null;

/** Safari kräver ett tryck innan ljud får låta. Anropas vid varje tryck, är gratis när ljudet redan är igång. */
export function vackLjud() {
  ctx ??= new AudioContext();
  if (ctx.state !== 'running') void ctx.resume().catch(() => {});
}
// På en telefon räknas trycket först när fingret lyfts, inte när det landar.
for (const h of ['pointerup', 'touchend', 'click']) addEventListener(h, vackLjud, { capture: true, passive: true });

/** Ett kort, mjukt blipp som svar på tryck. */
export function blipp(hz: number, uppat: boolean) {
  if (ctx?.state !== 'running') return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  const f = hz * (0.97 + Math.random() * 0.06);
  o.type = 'triangle';
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * (uppat ? 1.6 : 0.7), t + 0.09);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.25, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + 0.16);
}

let las: WakeLockSentinel | null = null;
/** Håller skärmen vaken där det stöds. Låset släpps av webbläsaren när sidan döljs. */
export async function hallVaken() {
  if (!('wakeLock' in navigator) || document.visibilityState !== 'visible' || (las && !las.released)) return;
  try {
    las = await navigator.wakeLock.request('screen');
  } catch {
    /* Lågt batteri eller saknat stöd. Spelet fungerar ändå. */
  }
}
document.addEventListener('visibilitychange', () => void hallVaken());
