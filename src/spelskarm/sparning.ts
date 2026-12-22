import type { Sparat } from '../regler/varld';

const NYCKEL = 'tva-nosar-spar', FORRA = 'tva-nosar-spar-forra';
type Lager = Pick<Storage, 'getItem' | 'setItem'>;

export function lasSparat(text: string | null): Sparat | null {
  try {
    const s = JSON.parse(text ?? '');
    const tal = (a: unknown) => Array.isArray(a) && a.every((n) => Number.isInteger(n) && n >= 0);
    const ok = s?.v === 1 && typeof s.bana === 'string' && Number.isInteger(s.skal) && s.skal >= 0 && Array.isArray(s.losta) && s.losta.every((l: unknown) => typeof l === 'string') && tal(s.godis) && tal(s.ben) && typeof s.klar === 'boolean';
    return ok ? s : null;
  } catch {
    return null;
  }
}
/** Den förra sparningen ligger alltid kvar som reserv, om den nya skulle vara skadad. */
export function hamta(bana: string, l: Lager = localStorage): Sparat | null {
  try {
    const s = lasSparat(l.getItem(NYCKEL)) ?? lasSparat(l.getItem(FORRA));
    return s?.bana === bana ? s : null;
  } catch {
    return null;
  }
}
export function spara(s: Sparat, l: Lager = localStorage) {
  try {
    const nu = l.getItem(NYCKEL);
    if (lasSparat(nu)) l.setItem(FORRA, nu!);
    l.setItem(NYCKEL, JSON.stringify(s));
  } catch {
    /* Privat läge eller fullt: spelet går att spela ändå. */
  }
}
