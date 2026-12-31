import { INST } from '../installningar';
import type { Sparat } from '../regler/varld';

const NYCKEL = 'tva-nosar-spar', FORRA = 'tva-nosar-spar-forra', SKATT = 'tva-nosar-rekord';
type Lager = Pick<Storage, 'getItem' | 'setItem'>;
/** Har någon spärrat lagringen i webbläsaren går det inte ens att fråga efter den. Hämta den därför alltid inne i ett `try`. */
const lagret = (l?: Lager): Lager => l ?? localStorage;

/** I den första versionen hade trädgården tio vattenskålar. Här är den skål som ligger på samma ö nu. */
const GAMLA_SKALAR = [0, 1, 2, 2, 3, 3, 4, 4, 4, 5];

/** Skålar som har kommit till mitt i ett kapitel: numret som skålen efter dem hade, och pusslet som alla nyare sparningar därifrån känner till. Ligger det pusslet efter den nya skålen behövs också ett som redan fanns där, och som en ny sparning vid den nya skålen inte har löst än. */
const NYA_SKALAR: Record<string, [fran: number, pussel: string, forr?: string][]> = { oken: [[2, 'kamelryggar', 'ormen']], djungeln: [[2, 'sten0'], [5, 'flygodlorna'], [7, 'svamparna', 'plattan']], kontoret: [[6, 'tangenterna', 'stolsracet']] };

export function lasSparat(text: string | null): Sparat | null {
  try {
    const s = JSON.parse(text ?? '');
    if (s?.v === 1) Object.assign(s, { v: 2, skal: GAMLA_SKALAR[s.skal] ?? 0 });
    const tal = (a: unknown) => Array.isArray(a) && a.every((n) => Number.isInteger(n) && n >= 0);
    const ok = s?.v === 2 && typeof s.bana === 'string' && Number.isInteger(s.skal) && s.skal >= 0 && Array.isArray(s.losta) && s.losta.every((l: unknown) => typeof l === 'string') && tal(s.godis) && tal(s.ben) && typeof s.klar === 'boolean';
    if (ok) for (const [fran, pussel, forr] of NYA_SKALAR[s.bana] ?? []) if (s.skal >= fran && !s.losta.includes(pussel) && (!forr || s.losta.includes(forr))) s.skal++;
    return ok ? s : null;
  } catch {
    return null;
  }
}
/** Den förra sparningen ligger alltid kvar som reserv, om den nya skulle vara skadad. */
export function hamta(fran?: Lager): Sparat | null {
  try {
    const l = lagret(fran);
    return lasSparat(l.getItem(NYCKEL)) ?? lasSparat(l.getItem(FORRA));
  } catch {
    return null;
  }
}
export function spara(s: Sparat, till?: Lager) {
  try {
    const l = lagret(till);
    const nu = l.getItem(NYCKEL);
    if (lasSparat(nu)) l.setItem(FORRA, nu!);
    l.setItem(NYCKEL, JSON.stringify(s));
    const skatt = hamtaSkatten(l), antal = s.godis.length + s.ben.length * INST.guldben;
    if (antal > (skatt[s.bana] ?? 0)) l.setItem(SKATT, JSON.stringify({ ...skatt, [s.bana]: antal }));
  } catch {
    /* Privat läge eller fullt: spelet går att spela ändå. */
  }
}
/** De flesta benen ni har samlat i varje kapitel, till finalen, med de stora guldbenen inräknade. Finalen räknar aldrig fler än det finns i kapitlet. De ligger kvar även när man börjar om. */
export function hamtaSkatten(fran?: Lager): Record<string, number> {
  try {
    const s = JSON.parse(lagret(fran).getItem(SKATT) ?? '{}');
    return Object.fromEntries(Object.entries(s ?? {}).filter((q): q is [string, number] => Number.isInteger(q[1]) && (q[1] as number) >= 0));
  } catch {
    return {};
  }
}
