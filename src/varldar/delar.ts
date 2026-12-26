import { INST } from '../installningar';
import { BO, type Block, type Blomma, type Godis, type Mal, type Moment, type Rund } from '../regler/bana';
import type { Vall } from '../regler/vallning';
import type { Varld } from '../regler/varld';

/** Byggklossar som banorna delar på: mark, hyllor, häckar, rader av godis och sätten att ta sig över vatten. */
export const BREDD = 28;
export const mark = (z0: number, z1: number, topp = 0, horn?: Block['horn']): Block => ({ x: 0, topp, z: (z0 + z1) / 2, b: BREDD, h: topp + 3, d: z0 - z1, typ: 'mark', ...(horn && { horn }) });
export const hylla = (x: number, z: number, topp: number, b = 3, d = 3): Block => ({ x, topp, z, b, h: topp + 0.5, d, typ: 'hylla' });
/** En rund stubbe, sten eller stapel att hoppa upp på. */
export const rundel = (x: number, z: number, topp: number, b: number, form: Block['form']): Block => ({ ...hylla(x, z, topp, b, b), rund: true, form });
/** En fyrkantig stapel att hoppa upp på. */
export const stapel = (x: number, z: number, topp: number, b: number, form: Block['form']): Block => ({ ...hylla(x, z, topp, b, b), form });
/** Hyllornas två steg. Kåda hoppar upp själv. Echo är mindre och når bara upp från Kådas rygg. */
export const HYLLA = [1.42, 2.8] as const;
/** Tätt gräs tvärs över hela banan, med öppningar. */
export function hack(z: number, ...oppningar: [fran: number, till: number][]): Block[] {
  const ut: Block[] = [];
  let x = -BREDD / 2;
  for (const [a, b] of [...oppningar, [BREDD / 2, BREDD / 2] as [number, number]]) {
    ut.push({ x: (x + a) / 2, topp: 5, z, b: a - x, h: 5.5, d: 1, typ: 'mur' });
    x = b;
  }
  return ut;
}
/** Staketet runt fårens hage: tvärs över hela banan med en grind över vägen, och runt den del av hagen som ligger på banan. */
export function farstaket({ grind, vag, hage: [x0, , z0] }: Vall): Block[] {
  const H = BREDD / 2, l = vag.x - vag.b / 2, r = vag.x + vag.b / 2, o = { topp: 5, h: 5.5, d: 0.3 } as const;
  return [
    { ...o, x: (l - H) / 2, z: grind.z, b: l + H, typ: 'mur', staket: true }, { ...o, x: (r + H) / 2, z: grind.z, b: H - r, typ: 'mur', staket: true },
    { ...o, x: x0, z: (grind.z + z0) / 2, b: 0.3, d: grind.z - z0, typ: 'osynlig' }, { ...o, x: (x0 + H) / 2, z: z0, b: H - x0, typ: 'osynlig' },
  ];
}
/** Ett litet bo vid sidan som bara den lilla hunden kommer in i: en ring av väggar med ett hål framtill. */
export function bo(x: number, z: number): Block[] {
  // Väggarnas inre hörn sticker in en bit mot hålet, så öppningen mellan dem är lite bredare än själva hålet.
  const { r, tjock } = BO, hal = z + 1.8, mitt = hal - r, dorr = Math.asin(0.72 / r), n = 9, bit = ((Math.PI - dorr) * 2) / n;
  return [
    ...Array.from({ length: n }, (_, i): Block => { const a = dorr + (i + 0.5) * bit; return { x: x + Math.sin(a) * r, topp: 2.6, z: mitt + Math.cos(a) * r, b: 2 * r * Math.tan(bit / 2), h: 3, d: tjock, typ: 'mur', vrid: a }; }),
    { x, topp: 2.6, z: hal, b: 1.2, h: 1.4, d: 0.4, typ: 'mur' },
    { x, topp: 1.2, z: hal, b: 1.2, h: 1.6, d: 0.4, typ: 'hal' },
  ];
}

// ---------- Godis: 25 per scen, 13 + 9 + 3 (synliga, omväg, gömda) eller nära det ----------
// Ordningen får inte ändras: sparningen pekar ut godiset med dess nummer.
export const rad = (scen: number, n: number, z0: number, z1: number, x: (i: number) => number = () => 0, y = 0.7): Godis[] =>
  Array.from({ length: n }, (_, i) => ({ scen, x: x(i), y, z: z0 + ((z1 - z0) * i) / Math.max(1, n - 1) }));
export const vid = (scen: number, x: number, y: number, z: number, o: Partial<Godis> = {}): Godis => ({ scen, x, y, z, ...o });
// ---------- Momenten ----------
export type H = 0 | 1;
export const over = (v: Varld, z: number) => v.hundar.every((h) => h.z < z);
/**
 * Över vatten på blommor. Varje blomma väcks av bara den ena hunden, så båda behövs hela vägen.
 * De går en bit i taget och väntar in varandra.
 */
export function blomvag(id: string, scen: number, fran: number, till: number, blommor: string[], tid: number): Pick<Moment, 'id' | 'scen' | 'z' | 'klar' | 'skall' | 'klibb' | 'fel'> {
  // En bit in på land, så att båda säkert räknas som framme.
  const land = till - 0.6;
  const gor = (min: 'skall' | 'klibb', sida: number) => (v: Varld, i: H): Mal | null => {
    const h = v.hundar[i], van = v.hundar[i ? 0 : 1], alla = blommor.map((b) => v.blomma(b));
    /** Numret på nästa blomma. Den hunden står på är den före. */
    const nasta = (z: number) => { const n = alla.findIndex((q) => z > q.b.z + 0.5); return n < 0 ? alla.length : n; };
    if (h.z < land && van.z < land) return null;
    // Längre bort på stranden är det vatten mellan hunden och den första blomman. Gå dit först, annars står den och trampar vid kanten. Stranden buktar ut, så den kan stå långt fram.
    const start = { x: alla[0].b.x + sida * 0.7, z: fran + 0.7, nara: 0.4 }, langtFran = (x: number) => Math.abs(x - alla[0].b.x) > alla[0].b.r + 1;
    // Är platsen där den brukar vänta för långt från blomman går den till starten med en gång. Annars byter den mål fram och tillbaka mitt på stranden.
    if (h.z > fran + 1.6) return langtFran(sida * 1.4) ? start : { x: sida * 1.4, z: fran + 0.8, nara: 0.45 };
    const n = nasta(h.z), m = nasta(van.z), jag = { x: h.x, z: h.z };
    if (!n && langtFran(h.x)) return start;
    // Långt ute på en udde, bredvid blommorna. Är det den bortre strandens udde är den redan över.
    if (h.paMarken && alla.every((q) => Math.abs(h.x - q.b.x) > q.b.r + 1)) return h.z > (fran + till) / 2 ? start : { x: sida, z: till - 1.8 };
    // Är vännen kvar långt bakom och behöver mig går jag tillbaka, så långt att skallet når.
    const pa = h.z < till ? n - 1 : n - 2, bak = m < n && alla[m] && (alla[m].b.vackare ?? 'skall') === min && alla[m].kvar < tid * 0.6;
    const sover = [n, m, n - 1, m - 1, ...(bak ? [pa] : [])].map((k) => alla[k]).filter((q) => q && (q.b.vackare ?? 'skall') === min && q.kvar < tid * 0.6 && !(q.b.blockas && !v.tung(q.b.blockas).klar));
    if (sover.some((q) => Math.hypot(q.b.x - h.x, q.b.z - h.z) < 6 + q.b.r)) return { ...jag, gor: 'skall' };
    // Den andra väntar på nästa blomma, och den är för långt bort: gå ända fram till kanten, så att skallet når.
    if (m === n + 1 && h.z > land && sover.includes(alla[m])) return n ? { x: alla[n - 1].b.x + alla[n - 1].dx, z: alla[n - 1].b.z - 0.45, nara: 0.15 } : { x: alla[m].b.x, z: fran + 0.4, nara: 0.15 };
    if (bak) {
      const kant = till - 0.4, q = alla[pa];
      if (h.z < kant - 0.12) return { x: alla[alla.length - 1].b.x, z: kant, nara: 0.1 };
      if (q && q.kvar > tid * 0.4) return { x: q.b.x + q.dx, z: q.b.z, nara: 0.4 };
      // På en blomma: längst fram på bladet, närmast vännen.
      const under = h.z < till ? null : alla[n - 1];
      return under ? { x: under.b.x + under.dx, z: under.b.z + 0.45, nara: 0.12 } : jag;
    }
    if (h.z < land || n - m > 1) return jag;
    const q = alla[n];
    if (!q) return { x: sida, z: till - 1.8 };
    return q.kvar > tid * 0.3 ? { x: q.b.x + (m === n + 1 ? sida * 0.35 : 0), z: q.b.z, nara: 0.4 } : jag;
  };
  // Den ena är över och den andra har ramlat i och är tillbaka vid starten. Når ingen av dem nästa blomma hämtas den som är kvar.
  const kvar = new Map<string, boolean>();
  const fel = (v: Varld, i: H) => {
    const h = v.hundar[i], van = v.hundar[i ? 0 : 1], min = v.typer[i].formaga;
    // Ytterst på kanten, och ute på en udde, står den fortfarande på stranden.
    if (h.z < fran - 1.5 || van.z > till + 0.5 || blommor.some((b) => { const { x, z, r } = v.blomma(b).b; return Math.hypot(h.x - x, h.z - z) < r + 0.3; })) return false;
    if (!kvar.has(min)) kvar.set(min, !kanMotas(blommor.map((b) => v.blomma(b).b), min, fran, till));
    return kvar.get(min)!;
  };
  return { id, scen, z: fran, klar: (v) => over(v, till - 0.4), skall: gor('skall', -1), klibb: gor('klibb', 1), fel };
}
/** Kan den som är kvar på första stranden komma över, när vännen redan är på andra sidan? De går mellan blommorna och väcker var sin färg så långt skallet når. */
function kanMotas(alla: Blomma[], min: string, fran: number, till: number): boolean {
  const slut = alla.length + 1, z = [fran + 0.5, ...alla.map((b) => b.z), till - 0.4], sedda = new Set<string>(), ko = [[0, slut]];
  const oppnas = (k: number, jag: number, van: number) => k === 0 || k === slut || Math.abs(z[(alla[k - 1].vackare ?? 'skall') === min ? jag : van] - z[k]) < INST.forma.radie + alla[k - 1].r - 0.1;
  for (const [jag, van] of ko) {
    if (jag === slut) return true;
    if (sedda.has(`${jag},${van}`)) continue;
    sedda.add(`${jag},${van}`);
    for (const d of [-1, 1]) {
      if (jag + d >= 0 && oppnas(jag + d, jag, van)) ko.push([jag + d, van]);
      if (van + d >= 0 && van + d <= slut && oppnas(van + d, jag, van)) ko.push([jag, van + d]);
    }
  }
  return false;
}
/** Ställ dig bakom en tung sak och knuffa. */
export function knuffa(v: Varld, i: H, id: string, sida = 0): Mal {
  // En sten som har rullat åt sidan puttas från där den ligger nu.
  const q = v.tung(id), h = v.hundar[i], till = q.t.plats ?? q.t.till, fran = q.t.fri && Math.hypot(till[0] - q.x, till[1] - q.z) > 0.3 ? q : q.t, l = Math.hypot(till[0] - fran.x, till[1] - fran.z);
  const rx = (till[0] - fran.x) / l, rz = (till[1] - fran.z) / l, avst = q.t.r + v.typer[i].kropp.radie;
  const bx = q.x - rx * (avst + 0.1) - rz * sida, bz = q.z - rz * (avst + 0.1) + rx * sida;
  // På fel sida: gå runt först.
  const bakom = (q.x - h.x) * rx + (q.z - h.z) * rz;
  const at = Math.abs((h.x - q.x) * -rz + (h.z - q.z) * rx);
  // Står den redan snett bakom glider den runt den runda formen. Skulle den gå utåt först kan en häck vara i vägen.
  if (bakom < avst * 0.35) {
    const s = (h.x - q.x) * -rz + (h.z - q.z) * rx >= 0 ? 1 : -1;
    if (at < avst + 0.2) return { x: q.x - rz * s * (avst + 0.8) + rx * -bakom, z: q.z + rx * s * (avst + 0.8) + rz * -bakom, nara: 0.2 };
    return { x: q.x - rz * s * (avst + 0.8) - rx * (avst + 0.8), z: q.z + rx * s * (avst + 0.8) - rz * (avst + 0.8), nara: 0.3 };
  }
  return { x: bx, z: bz, gor: 'knuffa', mot: [rx, rz], nara: 0.55 };
}
/** Fåren: den ena drar ner grinden med repet, och den andra går bakom fåret som är längst bort och skäller. Är grinden stängd springer de fram och tittar, och går sedan tillbaka. */
export function valla(id: string, scen: number, x: number, z: number): Moment {
  return {
    id, scen, x, z, klar: (v) => v.vallning(id).klar,
    skall: (v) => {
      const q = v.vallning(id), f = q.sist, { grind: g } = q.v;
      if (!f) return null;
      const dx = f.x - g.x, dz = f.z - g.z, l = Math.hypot(dx, dz) || 1;
      return { x: Math.max(-12, Math.min(12, f.x + (dx / l) * 2.4)), z: Math.max(g.z + 1, f.z + (dz / l) * 2.4), nara: 2, gor: q.oppen || q.lugna > 6 ? 'skall' : undefined };
    },
    klibb: (v) => { const { rep } = v.vallning(id).v; return { x: rep.x, z: rep.z + 1.6, nara: 0.5, gor: 'hall' }; },
  };
}
/** Ställ dig vid maskinen eller pumpan och tryck, så hoppar hunden upp. */
export const uppPa = (v: Varld, i: H): Mal | null => {
  const q = v.uppstigning();
  return v.hundar[i].ombord || !q ? null : { x: q.platser[i][0], z: q.platser[i][1], nara: 0.5, gor: 'skall' };
};
/** En maskin för två. Ombord läser datorn `MaskinLage.mal`. Den som gör jobbet själv är det bara att hoppa upp på. */
export function maskinen(id: string, scen: number, x: number, z: number, o: Partial<Moment> = {}): Moment {
  return { id, scen, x, z, klar: (v) => v.maskin(id).klar, skall: uppPa, klibb: uppPa, ...o };
}
/** Den lilla springer genom hålet och ställer sig på plattan, så att grinden öppnas för den stora. */
export function grind(id: string, scen: number, port: number, hal: number, z: number, djup: number): Moment {
  return {
    id, scen, z, klar: (v) => v.portar[port].last,
    skall: (v, i) => {
      const h = v.hundar[i], { knapp } = v.bana.portar[port], fore = z + djup / 2, efter = z - djup / 2;
      if (h.z > fore + 0.3 && Math.abs(h.x - hal) > 0.3) return { x: hal, z: fore + 1.4, nara: 0.25 };
      return h.z > efter - 0.6 ? { x: hal, z: efter - 1.4, nara: 0.4 } : { x: knapp.x, z: knapp.z, nara: 0.5 };
    },
    klibb: (v, i) => { const { block } = v.bana.portar[port]; return v.portar[port].oppen || v.hundar[i].z < z - 0.3 ? { x: block.x, z: z - djup / 2 - 3 } : { x: block.x, z: z + djup / 2 + 1.6 }; },
  };
}
/** Den hittade saken i slutet: gå dit, och yla ihop. */
/** Kroppen på det som ligger och väntar i slutet av banan, bit för bit: förskjutningen från platsen, radien och höjden. Hundarna får hoppa upp på handsken, men ingen springer rakt igenom den. */
const FYNDKROPP = {
  handske: [[0, 0, 0.56, 0.58], [0.36, -0.76, 0.62, 0.64], [0.84, -1.75, 0.62, 0.52], [1.2, -0.55, 0.28, 0.44]],
  stovel: [[-0.67, -0.32, 0.72, 2.9], [0.06, 0.03, 0.6, 1.02], [0.92, 0.44, 0.6, 0.92]],
} as const;
export const fyndkropp = (vad: keyof typeof FYNDKROPP, { x, z }: { x: number; z: number }): Rund[] => FYNDKROPP[vad].map(([dx, dz, r, h]) => ({ typ: 'kropp', x: x + dx, z: z + dz, r, h }));
export const fynd = (id: string, scen: number, z: number, x = 0): Moment[] => [
  { id, scen, z, klar: (v) => v.sakHittad, skall: () => ({ x: x - 1.6, z: z + 1.5 }), klibb: () => ({ x: x + 1.6, z: z + 1.5 }) },
  { id: 'ylet', scen, z, klar: (v) => v.klar, skall: () => ({ x: x - 1.6, z: z + 1.5, gor: 'skall', nara: 2.5 }), klibb: () => ({ x: x + 1.6, z: z + 1.5, gor: 'skall', nara: 2.5 }) },
];
