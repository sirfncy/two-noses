let las: WakeLockSentinel | null = null, vill = false, fragar = false;

/** Håller skärmen vaken där det stöds, eller låter den släckas igen. Går att anropa hur ofta som helst. */
export async function hallVaken(ja = true) {
  vill = ja;
  if (!ja) return void las?.release().catch(() => {});
  if (fragar || !('wakeLock' in navigator) || document.visibilityState !== 'visible' || (las && !las.released)) return;
  fragar = true;
  try {
    las = await navigator.wakeLock.request('screen');
    if (!vill) void las.release().catch(() => {});
  } catch {
    /* Lågt batteri eller saknat stöd. Spelet fungerar ändå. */
  }
  fragar = false;
}

const igen = () => void (vill && hallVaken());
// Låset kan släppas av sig självt, till exempel vid lågt batteri eller när datorn har varit i viloläge. Ingen rör datorn under spelet, så den försöker igen själv.
setInterval(igen, 5000);
// Webbläsaren släpper låset när sidan döljs. Och Safari kan vilja ha ett tryck först.
document.addEventListener('visibilitychange', igen);
for (const h of ['pointerup', 'keydown']) addEventListener(h, igen, { capture: true, passive: true });
