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

/** Hunden reser sig mot någon: baktassarna står kvar, kroppen vinklas upp `a` och frambenen sträcks fram ytterligare `fram`. Läggs på sist. */
export function resSig(h: Pick<Hund, 'f'>, a: number, fram: number, isar = 0.2) {
  if (a <= 0.001) return;
  const { g, ben, kropp } = h.f, bak = ben.find((b) => b.fram < 0)!, inre = kropp.parent!, k = inre.scale.x, hy = (bak.m.userData.y as number) * k, hz = bak.m.position.z * k + inre.position.z, c = Math.cos(a), s = Math.sin(a);
  g.rotation.x = -a;
  g.position.y += hy - (hy * c + hz * s);
  const dz = hz - (hz * c - hy * s);
  g.position.x += Math.sin(g.rotation.y) * dz;
  g.position.z += Math.cos(g.rotation.y) * dz;
  // Frambenen är uppe först och nere sist, så att tassarna aldrig går igenom den som hunden reser sig mot.
  const mot = Math.min(1, a / 0.14);
  for (const { m, fram: f, sida } of ben) {
    if (f < 0) { m.rotation.x = a * 0.92; continue; }
    m.rotation.x += (-fram - m.rotation.x) * mot;
    m.rotation.z = sida * isar * mot;
  }
}
