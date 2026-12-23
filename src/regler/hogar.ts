import type { Bana } from './bana';
import type { MaskinLage } from './maskiner';

/** Högarna av jord och grus vid maskinerna. Hundarna springer upp på dem, och bilden och fysiken läser samma form härifrån. */
export interface Hog {
  x: number;
  z: number;
  /** Radien och höjden när den är hel. */
  r: number;
  h: number;
  /** Hur kanten buktar. */
  fro: number;
  /** Hur bred och hög den är i varje läge, där 1 är hel och 0 är borta. */
  lagen: (readonly [bredd: number, hojd: number])[];
  /** Vilket läge den har just nu. */
  nu: () => number;
}
type Plats = { x: number; z: number };
/** Gruset som skopan hämtar, och hur mycket smalare högen blir för varje lass. */
export const GRUS = { r: 3.1, h: 2.5, fro: 1, lass: 0.13 };
/** Jorden över jättepumpan som maskinerna tar bort, och högarna som de lägger den i. */
export const JORDEN = { r: 2.7, h: 2.5 }, TIPPAD = { r: 2.1, h: 1.5 };
/** De små högarna runt ett rör som ligger halvt nergrävt: x, z och radie. De sjunker ihop när röret är borta. */
export const RORHOG = { bitar: [[-1.1, 0.5, 1.15], [1.05, -0.2, 1.25], [-0.1, -1.7, 1], [0.35, 1.75, 0.95]] as const, hojd: 0.52, kvar: 0.55, vrid: 1.9 };

/** Kanten är aldrig helt rund. */
export const bukt = (a: number, fro: number) => 1 + 0.1 * Math.sin(a * 2 + fro) + 0.06 * Math.sin(a * 5 + fro * 2);
/** Så hög är en hög en bit ut från mitten, från 0 till 1. */
export const hogprofil = (ut: number) => 1 - ut ** 1.7;
/** Hörnen i en kropp som följer högen. Nertill är den aldrig brantare än att en hund orkar upp, så där sjunker tassarna ner lite i jorden. */
export function hoghorn({ r, h, fro }: Pick<Hog, 'r' | 'h' | 'fro'>, bredd: number, hojd: number) {
  const VARV = 18, RINGAR = 7, BRANT = 0.95, ut: number[] = [0, h * hojd, 0];
  for (let i = 0; i < VARV; i++) {
    const a = (i / VARV) * 2 * Math.PI, R = r * bukt(a, fro) * bredd;
    for (let k = 0; k < RINGAR; k++) {
      const u = 1 - k / RINGAR, y = Math.min(h * hojd * hogprofil(u), R * (1 - u) * BRANT);
      ut.push(Math.sin(a) * R * u, y, Math.cos(a) * R * u);
    }
  }
  return new Float32Array(ut);
}
/** Alla högar vid banans maskiner. */
export function maskinhogar(bana: Bana, maskiner: readonly MaskinLage[]): Hog[] {
  const ut: Hog[] = [], HEL = [1, 1] as const, BORTA = [0, 0] as const;
  for (const q of maskiner) {
    const { delar, sjalv } = q.m, gjorda = (gor: string) => (q.klar ? delar : delar.slice(0, q.del)).filter((d) => d.gor === gor).length;
    const lasta = delar.find((d) => d.gor === 'lasta') as Plats | undefined;
    if (lasta && !sjalv) {
      const lass = delar.filter((d) => d.gor === 'lasta').length;
      ut.push({ ...lasta, ...GRUS, lagen: Array.from({ length: lass + 1 }, (_, n) => { const k = 1 - n * GRUS.lass; return [k, k ** 1.8] as const; }), nu: () => gjorda('lasta') });
    }
    delar.forEach((d, i) => {
      const undan = () => +(q.klar || q.del > i);
      if (d.gor === 'ta') {
        const nr = delar.slice(0, i).filter((k) => k.gor === 'ta').length, [c, s] = [Math.cos(nr * RORHOG.vrid), Math.sin(nr * RORHOG.vrid)];
        RORHOG.bitar.forEach(([x, z, r], k) => ut.push({ x: d.x + x * c + z * s, z: d.z - x * s + z * c, r, h: r * RORHOG.hojd, fro: k + 1, lagen: [HEL, [1, RORHOG.kvar]], nu: undan }));
      }
      // Runt jättepumpan: jorden försvinner därifrån och hamnar i en ny hög bredvid.
      if (sjalv && (d.gor === 'grav' || d.gor === 'lasta')) ut.push({ x: d.x, z: d.z, ...JORDEN, fro: i + 3 + (d.gor === 'lasta' ? 6 : 0), lagen: [HEL, BORTA], nu: undan });
      if (sjalv && d.gor === 'tippa') ut.push({ x: d.x, z: d.z, ...TIPPAD, fro: 9, lagen: [BORTA, HEL], nu: undan });
    });
    if (sjalv && delar.every((d) => d.gor === 'grav')) ut.push({ ...gravhogen(q), ...TIPPAD, fro: 8, lagen: [BORTA, ...delar.map((_, n) => { const k = (n + 1) / delar.length; return [k, k] as const; })], nu: () => gjorda('grav') });
  }
  if (bana.rull) ut.push(...kransen(bana.rull));
  for (const q of bana.vallningar) for (const [x, z, r, h, fro] of HOTAPP) { const [hx, hz] = hoplats(q.hem); ut.push({ x: hx + x, z: hz + z, r, h, fro, lagen: [HEL], nu: () => 0 }); }
  return ut;
}
/** Höet som fåren står och äter av: en stor tapp och en liten bredvid. Var mitten är, radien, höjden och formen. */
export const HOTAPP = [[0, 0, 1.25, 0.62, 2], [-1.15, 0.5, 0.6, 0.3, 5]] as const;
export const hoplats = (hem: readonly (readonly [number, number, ...number[]])[]): [number, number] => [0, hem.reduce((s, h) => s + h[1], 0) / hem.length + 0.1];
/** Där grävmaskinen lägger jorden den har grävt upp. */
export const gravhogen = (q: MaskinLage): Plats => ({ x: q.m.x - 3.4, z: q.m.z + 3.8 });
/** Den låga jordvallen runt gropen där pumpan sitter. Mot kameran är den öppen. */
export function kransen({ grop: [x, z], r }: NonNullable<Bana['rull']>): Hog[] {
  return Array.from({ length: 13 }, (_, i) => ({ a: (i / 13) * 2 * Math.PI, i })).filter(({ a }) => Math.cos(a) < 0.35).map(({ a, i }) => {
    const s = 1.5 + tal(i, 1) * 0.8;
    return { x: x + Math.sin(a) * (r + 0.4), z: z + Math.cos(a) * (r + 0.2), r: s, h: s * 0.62, fro: i, lagen: [[1, 1] as const], nu: () => 0 };
  });
}
/** Ett tal mellan 0 och 1 som alltid är samma för samma två tal. */
export const tal = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
