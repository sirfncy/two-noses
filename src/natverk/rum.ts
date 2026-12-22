// Utan tecken som är lätta att blanda ihop. 32 tecken = 5 bitar styck.
const TECKEN = '23456789abcdefghjkmnpqrstuvwxyzA';

/** Slumpad, svårgissad kod (60 bitar). */
export function slumpkod(langd = 12) {
  return Array.from(crypto.getRandomValues(new Uint8Array(langd)), (b) => TECKEN[b % 32]).join('');
}
export const arRumskod = (s: string) => /^[2-9a-zA]{12}$/.test(s);

/** Koden ligger efter # och skickas därför aldrig till webbservern. */
export const kontrollAdress = (kod: string) => new URL(`kontroll.html#${kod}`, location.href.split('#')[0]).href;
