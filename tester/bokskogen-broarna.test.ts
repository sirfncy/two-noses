import * as THREE from 'three';
import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { GangLage } from '../src/regler/klattring';
import { Kompis } from '../src/regler/kompis';
import { iSkogen } from '../src/regler/skogen';
import { bojgang, bojkurva } from '../src/regler/skogsbroar';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { Bojd, langrot, stockform, tradform } from '../src/spelskarm/broarna';
import { rotterna } from '../src/spelskarm/rotter';
import { bokskogen, SKOGEN } from '../src/varldar/bokskogen';
import { spelare, stall } from './spela';

/** Trädet som böjer sig, den långa roten med stocken i lianerna och kanten på den ihåliga boken. */
const { skapa, vidSkal } = spelare(bokskogen), [LITEN, STOR] = [0, 1] as const, S = INST.skog, { boj: BOJ, rot: ROT, boken: BOKEN } = SKOGEN;
const fore = (id: string) => { const p = bokskogen.egna!.pussel; return p.slice(0, p.findIndex((q) => q.id === id)).map((q) => q.id); };
const borja = async (id: string, med = false) => { const v = await skapa(vidSkal(1, [...new Set([...lostaFore(bokskogen, 1), ...fore(id), ...(med ? [id] : [])])])); return { v, s: iSkogen(v) }; };
type Styr = Partial<Styrning> | (() => Partial<Styrning>);
/** Stegar med var sin styrning och samlar det som händer. */
const kor = (v: Varld, sek: number, a: Styr, b: Styr, klar: () => boolean = () => false) => {
  const las = (s: Styr) => ({ ...STILLA, ...(typeof s === 'function' ? s() : s) }), hande: string[] = [];
  let n = 0;
  for (; n < sek * 60 && !klar(); n++) { v.steg([las(a), las(b)]); hande.push(...v.handelser.splice(0).map((h) => h.typ)); }
  return { t: n * INST.steg, hande, klar: klar() };
};
const HALL: Partial<Styrning> = { hallerFormaga: true };
/** Ett skall eller ett tag med knappen, och sedan en liten stund. */
const tryck = (v: Varld, i: 0 | 1, sek = 0.05) => { const s = [STILLA, STILLA]; s[i] = { ...STILLA, formaga: 1 }; v.steg([s[0], s[1]]); return kor(v, sek, {}, i ? HALL : {}); };
/** Skäller så fort det går. */
const skaller = (v: Varld) => () => ({ formaga: v.stegNr % 56 === 1 ? 1 : 0 });
/** Den stora hänger i toppen av det böjda trädet, och den lilla står kvar vid roten. */
async function iToppen() {
  const { v, s } = await borja('stam1');
  stall(v, LITEN, ...BOJ.under[0]);
  stall(v, STOR, ...BOJ.fot);
  tryck(v, STOR);
  const r = kor(v, 25, skaller(v), HALL, () => s.boj.landat);
  expect(r.klar).toBe(true);
  return { v, s, hande: r.hande };
}

test('trädet böjer sig under tyngden, och kronan landar på andra sidan', async () => {
  const { v, s, hande } = await iToppen();
  expect(hande.filter((h) => h === 'skog:knakar').length).toBeGreaterThanOrEqual(4);
  expect(hande.filter((h) => h === 'skog:kronan')).toHaveLength(1);
  // Den stora hänger kvar ovanför den andra stranden, och vägen dit är öppen för den lilla.
  const h = v.hundar[STOR];
  expect([h.z < BOJ.rotter[1] + 0.6, h.y < 2, s.boj.gang.oppen, s.boj.klar]).toEqual([true, true, true, false]);
  // Så länge den håller i sig ligger trädet still.
  kor(v, 6, {}, HALL);
  expect([s.boj.landat, s.boj.klar]).toEqual([true, false]);
});
test('ingen kommer över det första vattnet utan sin vän', async () => {
  // Den stora hänger i toppen och kan inte göra mer. Släpper den far den tillbaka.
  const { v, s } = await iToppen();
  stall(v, LITEN, -6, -100);
  const r = kor(v, 6, {}, {}, () => !s.boj.landat);
  expect(r.hande).toContain('skog:reser');
  kor(v, 1.2, {}, {});
  expect([s.boj.fas, s.boj.pa < s.boj.sist, s.boj.b < 0.95]).toEqual(['sitter', true, true]);
  // Utan skall lyser bara det första greppet, så ensam kommer den inte ens upp.
  const { v: w, s: q } = await borja('stam1');
  stall(w, LITEN, -6, -100);
  stall(w, STOR, ...BOJ.fot);
  tryck(w, STOR);
  kor(w, 8, {}, HALL);
  expect([q.boj.pa, q.boj.b < 0.5]).toEqual([0, true]);
  // Och den lilla har ingen väg alls.
  const { v: u } = await borja('stam1');
  stall(u, STOR, -6, -100);
  const e = u.hundar[LITEN];
  kor(u, 12, () => ({ z: e.z > BOJ.rot[1] + 1.2 ? -1 : 0, x: Math.sign(BOJ.rot[0] - e.x) * 0.4, hopp: u.stegNr % 40 ? 0 : 1, formaga: u.stegNr % 60 ? 0 : 1 }), {});
  expect(e.z).toBeGreaterThan(-119.5);
});
test('släpper den stora för tidigt får den lilla ett kast tillbaka, utan att bli blöt', async () => {
  for (const s0 of [3, 7, 10.8]) {
    const { v, s } = await iToppen(), h = v.hundar[LITEN];
    s.boj.gang.stall(LITEN, s0);
    kor(v, 0.3, {}, HALL);
    const r = kor(v, 4, {}, {}, () => !!s.boj.kast);
    expect({ s0, kastas: r.hande.includes('skog:kastas') }).toEqual({ s0, kastas: true });
    const e = kor(v, S.boj.kast + 0.5, {}, {});
    expect({ s0, plums: e.hande.includes('plums'), hem: Math.hypot(h.x - BOJ.skjuts[0], h.z - BOJ.skjuts[2]) < 0.6, mark: h.paMarken }).toEqual({ s0, plums: false, hem: true, mark: true });
  }
});
test('rötterna håller trädet för gott, och sedan går båda över med bara spaken', async () => {
  const { v, s } = await iToppen();
  s.boj.gang.stall(LITEN, 0.4);
  // Den lilla går över med spaken framåt, kliver ner och skäller på rötterna.
  const e = v.hundar[LITEN], [rx, rz] = BOJ.rotter, fram = () => (e.z > rz + 1.5 || s.boj.gang.pa[LITEN] ? { x: Math.sin(BOJ.hall), z: Math.cos(BOJ.hall) } : { formaga: v.stegNr % 56 ? 0 : 1 });
  const r = kor(v, 14, fram, HALL, () => s.boj.klar);
  expect({ klar: r.klar, plums: r.hande.includes('plums'), haller: r.hande.includes('skog:haller') }).toEqual({ klar: true, plums: false, haller: true });
  expect(Math.hypot(e.x - rx, e.z - rz)).toBeLessThan(INST.forma.radie);
  // Den stora släpper och står på andra sidan.
  kor(v, 2, {}, {});
  expect([s.boj.fas, v.hundar[STOR].z < rz, s.losta().includes('stam1')]).toEqual(['', true, true]);
  // Den som kommer tillbaka går över på stammen, åt båda hållen.
  for (const i of [LITEN, STOR]) {
    const { v: w, s: q } = await borja('stam1', true), h = w.hundar[i], start = q.boj.gang.punkt(0), sx = Math.sin(BOJ.hall), sz = Math.cos(BOJ.hall), gar = { x: sx, z: sz };
    stall(w, i ? LITEN : STOR, -2, -113);
    stall(w, i, start.x - sx * 1.6, start.z - sz * 1.6);
    const over = kor(w, 8, i ? {} : gar, i ? gar : {}, () => h.z < rz + 0.6 && h.y < 0.3 && h.paMarken);
    expect({ i, klar: over.klar, plums: over.hande.includes('plums') }).toEqual({ i, klar: true, plums: false });
  }
});

/** Den stora står på roten så här långt ut. */
async function paRoten(ut: number, oppna = true) {
  const { v, s } = await borja('stam2');
  if (oppna) s.rot.kvar.fill(Infinity), s.rot.vikt.fill(1);
  stall(v, LITEN, -7, -145);
  stall(v, STOR, ...ROT.stam.ned);
  s.rot.gang.stall(STOR, ut);
  kor(v, 0.05, {}, {});
  return { v, s };
}
test('den stora klättrar upp till roten med ett skall och står sedan på alla fyra', async () => {
  const { v, s } = await borja('stam2'), h = v.hundar[STOR];
  stall(v, LITEN, -4, -158.6);
  stall(v, STOR, ...ROT.stam.fot);
  tryck(v, STOR);
  const r = kor(v, 8, {}, HALL, () => !!s.rot.gang.pa[STOR]);
  expect(r.klar).toBe(true);
  kor(v, 0.2, {}, {});
  const p = s.rot.gang.punkt(s.rot.gang.pa[STOR]!.s);
  expect([h.klattrar ?? 0, h.paMarken, Math.abs(h.y - p.y) < 0.02]).toEqual([0, true, true]);
});
test('bladen över roten viker bara undan för ett skall rakt under', async () => {
  const { v, s } = await paRoten(1, false), h = v.hundar[STOR], framat = () => { const a = s.rot.gang.pa[STOR]; if (!a) return {}; const q = s.rot.gang.punkt(a.s); return { x: Math.sin(q.hall), z: Math.cos(q.hall) }; };
  for (const [n, q] of ROT.hinder.entries()) {
    kor(v, 4, {}, framat);
    // Där är det stopp, hur länge den än trycker på.
    expect({ n, stopp: s.rot.gang.pa[STOR]!.s < q.s - 0.6 }).toEqual({ n, stopp: true });
    // Ett skall en bit bort räcker inte.
    stall(v, LITEN, q.under[0] - 2.6, q.under[1] + 0.4);
    tryck(v, LITEN, 1);
    expect(s.rot.vikt[n]).toBeLessThan(0.05);
    stall(v, LITEN, ...q.under);
    tryck(v, LITEN, 0.4);
    expect(s.rot.vikt[n]).toBe(1);
    kor(v, 1.2, {}, framat);
    expect({ n, forbi: s.rot.gang.pa[STOR]!.s > q.s + 0.2 }).toEqual({ n, forbi: true });
  }
  expect(h.y).toBeGreaterThan(3.4);
});
test('den som trampar bredvid roten landar mjukt på marken, aldrig i vattnet', async () => {
  // Ute över vattnet håller den sig kvar, hur hårt spaken än trycks åt sidan.
  const L = new GangLage(ROT.gang).langd, fel: string[] = [];
  for (let ut = 0.4; ut < L - 0.3; ut += 0.9) for (const sida of [-1, 1]) {
    const { v, s } = await paRoten(ut), h = v.hundar[STOR], q = s.rot.gang.punkt(ut), r = kor(v, 3.5, {}, () => (s.rot.gang.pa[STOR] && !s.rot.gang.pa[STOR]!.sprang ? { x: Math.cos(q.hall) * sida, z: -Math.sin(q.hall) * sida } : {}));
    const kvar = !!s.rot.gang.pa[STOR];
    if (r.hande.includes('plums') || !h.paMarken || kvar !== q.x > 0.9 || (!kvar && Math.abs(h.y) > 0.35)) fel.push(`${ut.toFixed(1)} ${sida}: ${[h.x, h.y, h.z].map((k) => k.toFixed(1))} ${r.hande.includes('plums') ? 'plums' : ''}`);
  }
  expect(fel).toEqual([]);
});
test('en knut går bara upp när den stora just har hoppat rätt och den lilla skäller', async () => {
  const { v, s } = await paRoten(0), rot = s.rot, hoppa = () => { v.steg([STILLA, { ...STILLA, hopp: 1 }]); return kor(v, 1, {}, {}, () => rot.slak > 0 || rot.gang.pa[STOR]!.luft === 0); };
  stall(v, LITEN, ...ROT.lianer[0].under!);
  // Spänd lian: knuten sover.
  rot.gang.stall(STOR, rot.fasten[0]);
  kor(v, 0.5, {}, {});
  expect(tryck(v, LITEN).hande).not.toContain('skog:knutloss');
  expect(rot.loss).toEqual([false, false, false]);
  kor(v, 1, {}, {});
  // Fel plats: roten gungar, men lianen blir inte slak.
  rot.gang.stall(STOR, rot.fasten[0] - S.rot.ute - 0.4);
  hoppa();
  expect(rot.slak).toBe(0);
  // Rätt plats, men ingen skäller: den spänns igen.
  rot.gang.stall(STOR, rot.fasten[0]);
  hoppa();
  expect(rot.slak).toBeGreaterThan(0);
  kor(v, S.rot.slak + 0.2, {}, {});
  tryck(v, LITEN);
  expect(rot.loss[0]).toBe(false);
  kor(v, 1, {}, {});
  // Hopp och skall ihop.
  hoppa();
  tryck(v, LITEN);
  expect(rot.loss).toEqual([true, false, false]);
});
test('stocken bär den lilla när den närmaste änden ligger ner, och båda när den sista knuten har gått upp', async () => {
  const { v, s } = await paRoten(0), rot = s.rot, hoppa = () => { v.steg([STILLA, { ...STILLA, hopp: 1 }]); kor(v, 1, {}, {}, () => rot.slak > 0); };
  for (const n of [0, 1]) {
    expect(rot.stock.oppen).toBe(false);
    rot.gang.stall(STOR, rot.fasten[n]);
    stall(v, LITEN, ...ROT.lianer[n].under!);
    kor(v, 0.9, {}, {});
    hoppa();
    tryck(v, LITEN);
  }
  expect(kor(v, 2, {}, {}, () => rot.stock.oppen).klar).toBe(true);
  expect([rot.klar, rot.borta]).toEqual([false, ROT.hanger.borta]);
  // Den lilla springer ut på stocken, men kommer inte ner på andra sidan förrän den ligger still.
  rot.stock.stall(LITEN, 0.3);
  const ut = () => { const a = rot.stock.pa[LITEN]; if (!a) return {}; const q = rot.stock.punkt(a.s); return { x: Math.sin(q.hall), z: Math.cos(q.hall) }; };
  kor(v, 6, ut, {});
  expect(rot.stock.pa[LITEN]!.s).toBeLessThan(rot.stock.langd - 1);
  rot.stock.stall(LITEN, ROT.lianer[2].s);
  rot.gang.stall(STOR, rot.fasten[2]);
  kor(v, 0.9, {}, {});
  hoppa();
  tryck(v, LITEN);
  const r = kor(v, 3, {}, {}, () => rot.klar);
  expect([r.klar, s.losta().includes('stam2')]).toEqual([true, true]);
  // Och nu går båda över på den, med bara spaken.
  for (const i of [LITEN, STOR]) {
    const { v: w, s: q } = await borja('stam2', true), h = w.hundar[i], p = q.rot.stock.punkt(0), gar = () => { const a = q.rot.stock.pa[i], k = q.rot.stock.punkt(a?.s ?? 0); return h.z < -177 && h.y < 0.3 ? {} : { x: Math.sin(k.hall), z: Math.cos(k.hall) }; };
    stall(w, i ? LITEN : STOR, 3, -160);
    stall(w, i, p.x - Math.sin(p.hall) * 1.2, p.z - Math.cos(p.hall) * 1.2);
    const over = kor(w, 9, i ? {} : gar, i ? gar : {}, () => h.z < -177 && h.y < 0.3);
    expect({ i, klar: over.klar, plums: over.hande.includes('plums') }).toEqual({ i, klar: true, plums: false });
  }
});

test('på den ihåliga boken häver sig den stora över kanten och står på den', async () => {
  const { v, s } = await borja('stam2'), q = s.stam('boken'), h = v.hundar[STOR], [mx, mz] = SKOGEN.BOKEN.mitt;
  stall(v, LITEN, mx, mz + 0.4);
  stall(v, STOR, ...BOKEN.stam.fot);
  tryck(v, STOR);
  let svavar = 0;
  const r = kor(v, 14, skaller(v), HALL, () => {
    // Tassarna är alltid mot barken eller på kanten, aldrig i luften.
    const ut = Math.hypot(h.x - mx, h.z - mz);
    if (!q.fas && h.y > 3 && (ut > 2.1 || ut < 0.9)) svavar++;
    return !!s.bok.gang.pa[STOR];
  });
  expect([r.klar, svavar, h.klattrar ?? 0]).toEqual([true, 0, 0]);
  // Kanten går att gå på, fram till knoppen. Den slår ut först när det lyser nerifrån.
  const ben = BOKEN.bok.ben, runt = () => { const a = s.bok.gang.pa[STOR]; if (!a) return {}; const k = s.bok.gang.punkt(a.s); return { x: Math.sin(k.hall), z: Math.cos(k.hall) }; };
  stall(v, LITEN, 0, -134);
  kor(v, S.bok.ljus + 2, {}, runt);
  expect([v.ben.has(ben), v.egna!.finns!('ben', ben)]).toEqual([false, false]);
  stall(v, LITEN, mx, mz + 0.4);
  tryck(v, LITEN, 1);
  kor(v, 1, skaller(v), runt);
  expect(v.ben.has(ben)).toBe(true);
  // Den vingliga vägen ner är ett språng i lövhögen.
  const ner = kor(v, 5, {}, () => (s.bok.gang.pa[STOR] && !s.bok.gang.pa[STOR]!.sprang ? { hopp: 0, x: -1 } : {}), () => h.paMarken && h.y < 0.3);
  expect({ klar: ner.klar, plums: ner.hande.includes('plums') }).toEqual({ klar: true, plums: false });
});

// ---------- Det som syns är det som bär ----------
const matt = (g: THREE.BufferGeometry | THREE.BufferGeometry[]) => { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), grupp = new THREE.Group(); for (const q of [g].flat()) { q.computeBoundingSphere(); grupp.add(new THREE.Mesh(q, m)); } grupp.updateMatrixWorld(true); const s = new THREE.Raycaster(); return (x: number, y: number, z: number, lodratt = -1) => { s.set(new THREE.Vector3(x, y, z), new THREE.Vector3(0, lodratt, 0)); return s.intersectObject(grupp, true)[0]?.point.y ?? NaN; }; };
/** Det första man träffar uppifrån, en hunds höjd ovanför gången, ska vara ytan. Då sticker ingenting upp i vägen heller. */
const jamfor = (gang: GangLage, yta: ReturnType<typeof matt>, fran: number, till: number) => {
  const fel: string[] = [];
  for (let s = fran; s <= till; s += 0.23) { const q = gang.punkt(s), y = yta(q.x, q.y + 1.25, q.z); if (!(Math.abs(y - q.y) < 0.07)) fel.push(`${s.toFixed(2)}: ${(y - q.y).toFixed(2)}`); }
  return fel;
};
test('tassarna går precis ovanpå det böjda trädet, roten, stocken och kanten', () => {
  const trad = new Bojd(tradform(BOJ), BOJ), boj = new GangLage(bojgang(BOJ));
  trad.lagg(bojkurva(BOJ, 1));
  expect(jamfor(boj, matt(trad.g), 1.2, BOJ.slut - 0.1)).toEqual([]);
  expect(jamfor(new GangLage(ROT.gang), matt(langrot(ROT).g), 0.1, new GangLage(ROT.gang).langd - 0.5)).toEqual([]);
  expect(jamfor(new GangLage(ROT.stock), matt(stockform(ROT)), 0.3, new GangLage(ROT.stock).langd - 0.3)).toEqual([]);
  const allt: THREE.BufferGeometry[] = [], ta = (_z: number, ...g: THREE.BufferGeometry[]) => void allt.push(...g);
  rotterna({ stort: ta, smatt: () => {}, vaxt: () => {} });
  const nara = allt.filter((g) => { g.computeBoundingBox(); return g.boundingBox!.distanceToPoint(new THREE.Vector3(SKOGEN.BOKEN.mitt[0], 6, SKOGEN.BOKEN.mitt[1])) < 1.2; }), kant = new GangLage(BOKEN.bok.gang);
  expect(jamfor(kant, matt(nara), 0.1, kant.langd - 0.1)).toEqual([]);
});

test('datorns hund gör sin del när spelaren gör sin, båda vägarna', async () => {
  for (const id of ['stam1', 'stam2']) for (const dator of [LITEN, STOR]) {
    const { v } = await borja(id), m = bokskogen.moment.find((q) => q.id === id)!, k = dator ? [new Kompis(true), new Kompis()] : [new Kompis(), new Kompis(true)];
    let n = 0;
    for (; n < 60 * 60 && !m.klar(v); n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    expect({ id, dator, klar: m.klar(v) }).toEqual({ id, dator, klar: true });
  }
}, 30000);
