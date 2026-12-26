const sagda = new WeakSet<object>();

/**
 * Går en del av bilden sönder ritas resten ändå. Annars står skärmen stilla medan spelet går vidare.
 * `del` är delen som felet hör till, så att konsolen får veta det en gång och inte i varje bild.
 * I proven och under utvecklingen stoppar felet som vanligt, så att det hittas.
 */
export function tryggt<T>(del: object, gor: () => T, slapp = import.meta.env.PROD): T | undefined {
  if (!slapp) return gor();
  try {
    return gor();
  } catch (fel) {
    if (!sagda.has(del)) sagda.add(del), console.error(fel);
    return undefined;
  }
}
