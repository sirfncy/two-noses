let las: WakeLockSentinel | null = null, vill = false, fragar = false, fatt = false;

/** Håller skärmen vaken där det stöds, eller låter den släckas igen. Går att anropa hur ofta som helst. */
export async function hallVaken(ja = true) {
  vill = ja;
  if (!ja) return void las?.release().catch(() => {});
  if (fragar || !('wakeLock' in navigator) || document.visibilityState !== 'visible' || (las && !las.released)) return;
  fragar = true;
  try {
    las = await navigator.wakeLock.request('screen');
    fatt = true;
    if (!vill) void las.release().catch(() => {});
  } catch {
    /* Lågt batteri eller saknat stöd. Spelet fungerar ändå. */
  }
  fragar = false;
}

const igen = () => void (vill && hallVaken());
// Låset kan släppas av sig självt, till exempel vid lågt batteri eller när datorn har varit i viloläge. Ingen rör datorn under spelet, så den försöker igen själv.
setInterval(igen, 5000);
// Webbläsaren släpper låset när sidan döljs.
document.addEventListener('visibilitychange', igen);
// Safari säger bara ja precis efter ett tryck, och sedan går det bra utan. Spelet kan börja av sig självt när båda telefonerna är på plats, och då är det för sent att fråga. Därför frågar den redan vid det första trycket på sidan, även i menyn.
const tryck = () => void ((vill || !fatt) && hallVaken());
for (const h of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(h, tryck, { capture: true, passive: true });
