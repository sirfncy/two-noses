import type { Hund } from '../hund';

/** Hunden sätter sig: bakdelen ner i golvet, bringan upp och bakbenen framåt. `s` är 0 när den står och 1 när den sitter. Läggs på efter hundens vanliga rörelser. */
export function sitt(h: Pick<Hund, 'f'>, s: number) {
  if (s <= 0) return;
  const { kropp, huvud, ben, svans } = h.f, hoft = kropp.userData.y as number;
  kropp.rotation.x -= 0.5 * s;
  kropp.position.y -= 0.11 * hoft * s;
  huvud.rotation.x += 0.42 * s;
  svans.rotation.x -= 0.35 * s;
  for (const { m, fram } of ben) {
    if (fram > 0) { m.position.y += 0.09 * hoft * s; continue; }
    m.rotation.x += (-1.3 - m.rotation.x) * s;
    m.position.y -= ((m.userData.y as number) - 0.19) * s;
  }
}
