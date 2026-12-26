/** Bilden ur varje kapitel, tagen i spelet av `npm run kapitelbilder`. Den sitter på kortet och i medaljen. Fotona är bredare än korten, och `x` säger vilken del som ska synas (0 = längst till vänster, 1 = längst till höger), så att båda hundarna kommer med. */
const KORT = import.meta.glob<string>('./kapitel/*.jpg', { eager: true, query: '?url', import: 'default' });
const X: Record<string, number> = { tradgarden: 0.33, korallrevet: 0.4, godisfabriken: 0.46, norrskensfjallet: 0.44, oken: 0.9, djungeln: 0.57 };
export const kapitelbild = (id: string) => ({ url: KORT[`./kapitel/${id}.jpg`], x: X[id] ?? 0.5 });
