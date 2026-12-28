import { expect, test } from 'vitest';
import * as THREE from 'three';
import { INST } from '../src/installningar';
import { HUNDAR } from '../src/karaktarer';
import { Varld } from '../src/regler/varld';
import type { Bilden } from '../src/spelskarm/kapitelvy';
import type { Varldsvy } from '../src/spelskarm/varldsvy';
import type { Vy } from '../src/spelskarm/vy';
import { HYLLA, liggande } from '../src/regler/kontor/raseriet';
import { KAPITEL } from '../src/varldar';
import { kontoret } from '../src/varldar/kontoret';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
const { Slutet } = await import('../src/spelskarm/kontor/slutet');
const { film } = await import('../src/spelskarm/kontor/film');
const { dorrbild } = await import('../src/spelskarm/kontor/dorrvy');
const { pakronan } = await import('../src/spelskarm/kontor/kattvy');
const { figur, Rorelse } = await import('../src/spelskarm/hund');
const { HEM } = await import('../src/spelskarm/kontor/hemlamning');
const { HEMFARD } = await import('../src/spelskarm/kontor/hemresan');
const { ENSAMMA, MORGONEN, VILA } = await import('../src/spelskarm/kontor/morgonen');
const { SEGER, skatten } = await import('../src/spelskarm/kontor/segern');
const { ENSAMLJUD, HEMAT, MORGONLJUD, RUMMET } = await import('../src/spelskarm/kontor/slutljud');
const { KAPITLETS } = await import('../src/spelskarm/inspelat');
const { passerkort } = await import('../src/spelskarm/kontor/entre');
const { REM } = await import('../src/spelskarm/kontor/remmen');
const { TROSKEL: [, , DORREN] } = await import('../src/spelskarm/kontor/krympningen');

const V = THREE.Vector3, p = new V(), liten = HUNDAR.findIndex((k) => k.storlek === 'liten'), stor = 1 - liten;
type Figur = ReturnType<typeof figur>;

/** Kapitlet precis när den sista dörren släpper, och det av bilden som slutet använder. Hundarna har sina riktiga former. */
async function scenen(platser: [number, number][] = [[-3.5, 24], [4, 26]]) {
  const v = await Varld.skapa(HUNDAR, kontoret);
  [liten, stor].forEach((i, n) => Object.assign(v.hundar[i], { x: platser[n][0], y: 0, z: DORREN + platser[n][1], vx: 0, vy: 0, vz: 0, vinkel: 0.6, paMarken: true }));
  const vy = { film: false, v, rot: new THREE.Group(), uppdatera: [], bitar: [], puff: () => {} } as unknown as Varldsvy;
  dorrbild.nu = { blad: new THREE.Group(), handtag: new THREE.Group(), golvljus: { styrka: { value: 1 }, oppen: { value: 0 } }, springa: new THREE.Mesh() };
  const hundar = HUNDAR.map((k, i) => { const f = figur(k), ror = new Rorelse(f, k.ansikte.oron === 'hangande', i); return { f, m: new THREE.Object3D(), ror, hallning: {}, skaller: () => ror.skall() }; });
  // Kronan landade på den storas huvud när katten blev av med den.
  pakronan(hundar[stor].f);
  const scen = new THREE.Scene();
  scen.fog = new THREE.Fog('#fff', 21, 50);
  scen.background = new THREE.Color('#fff');
  scen.add(vy.rot, ...hundar.map((h) => h.f.g));
  const bild = { scen, kam: new THREE.PerspectiveCamera(36, 16 / 9, 0.5, 400), sol: new THREE.DirectionalLight(), luft: new THREE.HemisphereLight(), hundar } as unknown as Bilden;
  const r = new Slutet(vy).borja({} as Vy);
  let tid = 0;
  /** En bild: scenen, hundarnas vanliga rörelser, kameran och sist slutets eget. Precis som i spelet. */
  const steg = (dt = 1 / 60) => {
    tid += dt;
    r.steg(dt, 1920, 1080);
    if (!r.ankomst) return;
    hundar.forEach(({ f, ror, hallning }, i) => {
      const h = v.hundar[i];
      f.g.position.set(h.x, h.y, h.z);
      f.g.rotation.set(0, h.vinkel, 0, 'YXZ');
      ror.steg({ fart: h.ombord ? 0 : Math.min(1, Math.hypot(h.vx, h.vz) / 6), vy: h.vy, luft: !h.paMarken, ...hallning }, dt);
    });
    bild.kam.position.set(0.2, 11.4, DORREN + 45);
    bild.kam.lookAt(0.1, 6, DORREN + 27);
    bild.kam.updateMatrixWorld();
    r.flyg(bild.kam);
    for (const h of hundar) h.hallning = {};
    r.efter(vy, bild, tid, dt);
  };
  return { v, vy, r, bild, hundar, steg };
}

/** En kropp som ellipsoider: en i varje del, precis så stor som delen. */
interface Klump { m: THREE.Mesh; mitt: THREE.Vector3; halv: THREE.Vector3; namn: string }
function klumpar(o: THREE.Object3D, kanda: [string, THREE.Object3D | null | undefined][], minst = 0.1): Klump[] {
  const ut: Klump[] = [], namnen = new Map(kanda.filter(([, q]) => q).map(([n, q]) => [q!, n]));
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh) || m.userData.kontur || m.material instanceof THREE.ShaderMaterial || m instanceof THREE.InstancedMesh || m instanceof THREE.SkinnedMesh) return;
    m.geometry.computeBoundingBox();
    const b = m.geometry.boundingBox!, halv = b.getSize(new V()).multiplyScalar(0.5);
    if (Math.max(halv.x, halv.y, halv.z) < minst) return;
    let q: THREE.Object3D | null = m;
    while (q && !namnen.has(q)) q = q.parent;
    ut.push({ m, mitt: b.getCenter(new V()), halv, namn: q ? namnen.get(q)! : '?' });
  });
  return ut;
}
const hunden = (f: Figur) => klumpar(f.g, [['kropp', f.kropp], ['huvud', f.huvud], ['svans', f.svans], ...f.ben.map((b): [string, THREE.Object3D] => [b.fram > 0 ? 'fram' : 'bak', b.m])]);
type Personen = InstanceType<typeof Slutet>['familjen']['husse']['p'];
const personen = (q: Personen) => klumpar(q.g, [['over', q.over], ['huvud', q.huvud], ...q.armar.map((o): [string, THREE.Object3D] => ['arm', o]), ...q.underarmar.map((o): [string, THREE.Object3D] => ['arm', o]), ...q.ben.map((o): [string, THREE.Object3D] => ['ben', o]), ...q.vader.map((o): [string, THREE.Object3D] => ['ben', o]), ['kjol', q.kjol]]);

const syns = (o: THREE.Object3D | null): boolean => !o || (o.visible && syns(o.parent));
const k1 = new THREE.Sphere(), k2 = new THREE.Sphere(), M = new THREE.Matrix4();
const klotet = (k: Klump, ut: THREE.Sphere) => (ut.center.copy(k.mitt), (ut.radius = k.halv.length()), ut.applyMatrix4(k.m.matrixWorld));
/** Hur djupt som mest något hörn i `k` kommer in i ellipsoiden `l`, i rummets mått. */
function djup(k: Klump, l: Klump, skala: number, glest = 6) {
  if (!syns(k.m) || !syns(l.m) || !klotet(k, k1).intersectsSphere(klotet(l, k2))) return 0;
  const q = k.m.geometry.attributes.position, storre = l.m.matrixWorld.getMaxScaleOnAxis(), minst = Math.min(l.halv.x, l.halv.y, l.halv.z);
  let mest = 0;
  M.copy(l.m.matrixWorld).invert().multiply(k.m.matrixWorld);
  for (let i = 0; i < q.count; i += glest) {
    p.fromBufferAttribute(q, i).applyMatrix4(M).sub(l.mitt);
    mest = Math.max(mest, (1 - Math.hypot(p.x / l.halv.x, p.y / l.halv.y, p.z / l.halv.z)) * minst * storre / skala);
  }
  return mest;
}
/** Hur djupt något hörn kommer in i kassens tyg, som är en rundad låda. */
function iKassen(k: Klump, kasse: THREE.Object3D) {
  const q = k.m.geometry.attributes.position;
  let mest = 0;
  M.copy(kasse.matrixWorld).invert().multiply(k.m.matrixWorld);
  for (let i = 0; i < q.count; i += 5) { p.fromBufferAttribute(q, i).applyMatrix4(M); mest = Math.max(mest, Math.min(0.6 - Math.abs(p.x), 0.33 - Math.abs(p.z), 1.08 - p.y, p.y)); }
  return mest;
}
const lagsta = (k: Klump) => { const q = k.m.geometry.attributes.position; let y = 9; for (let i = 0; i < q.count; i += 9) y = Math.min(y, p.fromBufferAttribute(q, i).applyMatrix4(k.m.matrixWorld).y); return y; };
/** Samlar det värsta för varje par, så att man ser allt på en gång när något är fel. */
class Varst {
  private m = new Map<string, [number, number]>();
  mat(namn: string, d: number, t: number) { if (d > (this.m.get(namn)?.[0] ?? 0)) this.m.set(namn, [d, t]); }
  over(gransen: (namn: string) => number) { return [...this.m].filter(([n, [d]]) => d > gransen(n)).map(([n, [d, t]]) => `${n}: ${d.toFixed(2)} vid ${t.toFixed(2)} s`); }
}

/**
 * Så djupt får två kroppar trycka sig in i varandra, i rummets mått, där husse är 3,7 hög. Alla är mjuka, och i kramen håller de om varandra på riktigt.
 * Kådas framtassar går över husses bringa när hon reser sig och hoppar ner igen, och svansen sveper förbi honom när hon skuttar över hans ben.
 */
const LAGOM: [RegExp, number][] = [[/kassen/, 0.2], [/golvet/, 0.1], [/kada\.(fram|svans) i husse|husse\.\w+ i kada\.(fram|svans)/, 0.31], [/kada.* i husse|husse.* i kada/, 0.19], [/echo.* i matte|matte.* i echo/, 0.22], [/kada.* i barnet|barnet.* i kada/, 0.15], [/./, 0.12]];
const lagom = (n: string) => LAGOM.find(([q]) => q.test(n))![1];

test('i rummet går ingen in i någon annan, i kassen eller i golvet', async () => {
  const { r, hundar, vy, steg } = await scenen(), { husse, matte, barnet } = r.familjen;
  const delar: Record<string, Klump[]> = { echo: hunden(hundar[liten].f), kada: hunden(hundar[stor].f), husse: personen(husse.p), matte: personen(matte.p), barnet: personen(barnet.p) }, namnen = Object.keys(delar), v = new Varst();
  for (let n = 0; r.del === 'rummet'; n++) {
    steg();
    if (n % 6 || r.del !== 'rummet') continue;
    vy.rot.updateMatrixWorld(true);
    hundar.forEach((h) => h.f.g.updateMatrixWorld(true));
    const s = r.rum.g.scale.x, { t } = r;
    for (const a of namnen) for (const k of delar[a]) {
      for (const b of namnen) if (a !== b) for (const l of delar[b]) v.mat(`${a}.${k.namn} i ${b}.${l.namn}`, djup(k, l, s), t);
      // Echo sitter i kassen när sakerna packas upp.
      if (t > 12.4 && syns(k.m) && !(a === 'echo' && t > HEM.dyk)) v.mat(`${a}.${k.namn} i kassen`, iKassen(k, r.hem.kasse), t);
      // De vuxna står på knä med benen under sig.
      // När Echo vänder sig nere i kassen är han helt gömd. Då spelar det ingen roll hur djupt han dyker.
      const gomd = a === 'echo' && t > HEM.tittar && t < HEM.tittar + 0.44;
      if (!gomd && syns(k.m) && !(/ben|kjol/.test(k.namn) && a !== 'barnet')) v.mat(`${a}.${k.namn} i golvet`, -lagsta(k) / s, t);
    }
  }
  expect(v.over(lagom)).toEqual([]);
});

test('hundarna springer från sina platser, förbi katten och in genom dörren, utan hopp', async () => {
  // Var de än står när dörren går upp: långt bort, nära dörren eller bakom katten.
  for (const platser of [[[-3.5, 24], [4, 26]], [[-12, 40], [12, 38]], [[1, 3], [-2, 5]], [[11.5, 9], [10.5, 12]], [[-9, 30], [2, 2]], [[-8, 27], [9, 36]]] as [number, number][][]) {
    const { r, v, steg } = await scenen(platser), forra = v.hundar.map((h) => ({ ...h })), start = r.t;
    expect(start, 'börjar').toBeGreaterThan(-4.5);
    while (r.t < 4) {
      steg();
      for (const i of [liten, stor]) {
        const h = v.hundar[i], f = forra[i];
        expect(Math.hypot(h.x - f.x, h.z - f.z), `hund ${i} vid ${r.t.toFixed(2)}`).toBeLessThan(0.2);
        expect(Math.abs(Math.atan2(Math.sin(h.vinkel - f.vinkel), Math.cos(h.vinkel - f.vinkel))), `hund ${i} vänder vid ${r.t.toFixed(2)}`).toBeLessThan(0.3);
        // Genom öppningen, inte genom karmen.
        if (Math.abs(h.z - DORREN) < 0.6) expect(Math.abs(h.x)).toBeLessThan(2.6);
        // Ligger en bokhylla i vägen skuttar de över den, aldrig igenom.
        for (const n of [0, 1]) { const q = liggande(n); if (Math.abs(h.x - q.x) < q.b / 2 && Math.abs(h.z - q.z) < q.d / 2 && r.t > start + 0.3) expect(h.y, `hund ${i} vid hyllan`).toBeGreaterThan(HYLLA.d - 0.15); }
        // Den som inte redan stod bakom katten går inte igenom honom.
        if (platser[0][0] < 10) expect(Math.hypot(h.x - 6.4, h.z - DORREN - 10.9)).toBeGreaterThan(3.2);
        Object.assign(f, h);
      }
    }
    // Då är båda inne, och de har stått still en liten stund.
    for (const i of [liten, stor]) expect(v.hundar[i].z).toBeLessThan(DORREN - 7);
  }
});

/** Hur långt en punkt är från en yta, i världens mått. Minus när den är innanför. */
function fran(m: THREE.Mesh, punkt: THREE.Vector3) {
  const { position: a, normal: n } = m.geometry.attributes, q = m.worldToLocal(punkt.clone());
  let basta = Infinity, i = 0;
  for (let k = 0; k < a.count; k++) { const d = (a.getX(k) - q.x) ** 2 + (a.getY(k) - q.y) ** 2 + (a.getZ(k) - q.z) ** 2; if (d < basta) [basta, i] = [d, k]; }
  return Math.sqrt(basta) * m.matrixWorld.getMaxScaleOnAxis() * (q.sub(p.fromBufferAttribute(a, i)).dot(p.fromBufferAttribute(n, i)) < 0 ? -1 : 1);
}

test('mattes passerkort byter hals, och remmen går aldrig in i något huvud', async () => {
  const { r, hundar, vy, steg } = await scenen(), { matte } = r.familjen, { punkter } = r.remmen, v = new Varst(), kvart = (punkter.length - 1) / 4, i = new V();
  passerkort.nu = { kort: new THREE.Object3D(), rem: new THREE.Object3D() };
  // Håret når långt ner på ryggen. Det största av resten är själva huvudet, med nosen.
  const ytor = klumpar(matte.p.huvud, []), storst = (l: Klump[]) => l.reduce((x, y) => (y.halv.length() > x.halv.length() ? y : x)).m, lang = (k: Klump) => k.halv.y > 0.6, hy = storst(ytor.filter((k) => !lang(k))), har = storst(ytor.filter(lang)), echo = klumpar(hundar[liten].f.huvud, []).map(({ m }) => m);
  for (let n = 0; r.t < HEM.in + 1; n++) {
    steg();
    const { t } = r, s = r.rum.g.scale.x;
    if (t < 7.2 || n % (t < REM.tar - 0.1 ? 20 : 3)) continue;
    vy.rot.updateMatrixWorld(true);
    hundar.forEach((h) => h.f.g.updateMatrixWorld(true));
    punkter.forEach((x, k) => {
      if (k % 2) return;
      // Hela vägen ner går den gott och väl framför nosen. I nacken får den ligga an.
      v.mat('remmen i mattes ansikte', (t < REM.slapp ? 0.1 : 0) - fran(hy, x) / s, t);
      if (t < REM.slapp) v.mat('remmen i mattes hår', 0.02 - fran(har, x) / s, t);
      for (const m of echo) v.mat('remmen i Echos huvud', 0.02 - fran(m, x) / s, t);
    });
    // Remmen hänger i hennes händer, och inte i luften.
    if (t > REM.tar + 0.05 && t < REM.slapp) for (const h of [0, 1] as const) v.mat(`remmen från hand ${h}`, r.rum.g.localToWorld(matte.hand(h, r.rum.g, i)).distanceTo(punkter[h ? kvart : 3 * kvart]) / s - 0.06, t);
  }
  passerkort.nu = null;
  expect(v.over(() => 0)).toEqual([]);
});

test('paraplyet skymmer ingens ansikte, varken i kassen eller i luften', async () => {
  const { r, vy, bild, steg } = await scenen(), { husse, matte, barnet } = r.familjen, v = new Varst(), blick = new THREE.Raycaster();
  // Delarna ligger på ett eget lager, för allt ritas i ett enda anrop.
  blick.layers.enableAll();
  // Munnen, nosen, ögonen, kinderna och pannan, räknat från munnen.
  const ANSIKTET = [[0, 0, 0.03], [0, 0.1, 0.05], [-0.13, 0.18, 0.02], [0.13, 0.18, 0.02], [-0.2, 0.06, -0.06], [0.2, 0.06, -0.06], [0, 0.32, 0]] as const;
  for (let n = 0; r.t < HEM.fall; n++) {
    steg();
    if (r.t < HEM.framme || n % 3) continue;
    vy.rot.updateMatrixWorld(true);
    for (const [namn, { p: q }] of Object.entries({ husse, matte, barnet })) for (const punkt of ANSIKTET) {
      const riktning = q.huvud.localToWorld(new V(...punkt).add(q.mun.position)).sub(bild.kam.position);
      blick.far = riktning.length() - 0.05;
      blick.set(bild.kam.position, riktning.normalize());
      if (blick.intersectObject(r.hem.saker.paraply).length) v.mat(namn, 1, r.t);
    }
  }
  expect(v.over(() => 0)).toEqual([]);
});

test('i bilen och i hallen ligger och står hundarna intill varandra, men inte i varandra', async () => {
  const { r, steg } = await scenen(), v = new Varst();
  const mat = (f: Figur[], skala: number, golv: boolean, glest: number) => {
    const delar = f.map(hunden);
    for (let n = 0, del = r.del; r.del === del && !r.slut; n++) {
      steg();
      if (n % glest || r.del !== del) continue;
      f.forEach((q) => q.g.parent!.updateWorldMatrix(true, true));
      for (const [a, b] of [[0, 1], [1, 0]]) for (const k of delar[a]) for (const l of delar[b]) v.mat(`${del}: ${HUNDAR[a].id}.${k.namn} i ${HUNDAR[b].id}.${l.namn}`, djup(k, l, skala), r.u);
      if (golv) for (const [i, d] of delar.entries()) for (const k of d) v.mat(`${del}: ${HUNDAR[i].id}.${k.namn} i golvet`, -lagsta(k) / skala, r.u);
    }
  };
  r.till(HEM.slut + 0.01);
  expect(r.del).toBe('hemat');
  mat(r.hemresan.hundar.map((h) => h.f), 1, false, 6);
  expect(r.del).toBe('morgonen');
  mat(r.morgonen.o.hundar.map((h) => h.f), 1, true, 4);
  expect(r.slut).toBe(true);
  expect(v.over(() => 0.1)).toEqual([]);
});

test('delarna kommer i ordning, och kameran åker utan klipp i var och en', async () => {
  const { r, bild, steg } = await scenen(), varit: string[] = [], plats = new V(), blick = new V(), forra = new V(), forraBlick = new V();
  let ryck = 0, vrid = 0, hemma = 0, morgon = 0;
  while (!r.slut) {
    const del = r.del;
    steg();
    if (varit.at(-1) !== r.del) varit.push(r.del);
    if (r.del === 'segern') r.knapp();
    if (r.del === 'hemat') hemma = r.u;
    if (r.del === 'morgonen') morgon = r.u;
    const kam = r.ankomst ? bild.kam : r.kam;
    plats.copy(kam.position);
    kam.getWorldDirection(blick);
    // Rummet krymper kring dem, så där mäts kameran mot rummet.
    if (r.ankomst) r.rum.g.worldToLocal(plats);
    if (del === r.del && r.t > 0.05 && r.u > 0.1) (ryck = Math.max(ryck, plats.distanceTo(forra) * 60)), (vrid = Math.max(vrid, blick.angleTo(forraBlick) * 60));
    forra.copy(plats);
    forraBlick.copy(blick);
  }
  expect(varit).toEqual(['rummet', 'segern', 'hemat', 'morgonen']);
  // Meter och radianer i sekunden. Bilen kör i 15.
  expect(ryck).toBeLessThan(HEMFARD.fart * 1.6);
  expect(vrid).toBeLessThan(2.2);
  expect(hemma).toBeCloseTo(HEMFARD.in, 1);
  expect(morgon).toBeCloseTo(MORGONEN, 1);
  // 40–60 sekunder utan segerskärmen, som går så fort som spelarna vill.
  expect(HEM.slut + HEMFARD.in + MORGONEN).toBeGreaterThan(40);
  expect(HEM.slut + HEMFARD.in + MORGONEN).toBeLessThan(60);
  expect(film.nu).toBe(r);
  r.stang();
  expect(film.nu).toBeNull();
});

test('ingen knapp hoppar över något i slutet, och lugna rörelser slipper springet och bilfärden', async () => {
  const { r, steg } = await scenen();
  for (let t = 0; t < 3.2; t += 1 / 60) steg();
  r.knapp();
  steg();
  expect(r.del).toBe('rummet');
  r.hoppa();
  steg();
  expect(r.del).toBe('segern');
  // På segerskärmen häller ett tryck mer godis. Det hoppar aldrig förbi den.
  r.knapp();
  steg();
  expect(r.del).toBe('segern');
  r.hoppa();
  steg();
  expect(r.del).toBe('hemat');
  r.hoppa();
  expect(r.slut).toBe(true);

  const lugnt = await scenen();
  lugnt.steg();
  expect(lugnt.r.lugn).toBe(false);
  lugnt.r.hoppa(true);
  lugnt.steg();
  // Raka vägen in i kramen, och därifrån spelas allt som vanligt.
  expect([lugnt.r.del, lugnt.r.lugn]).toEqual(['rummet', true]);
  lugnt.r.till(HEM.slut);
  lugnt.steg();
  expect(lugnt.r.del).toBe('segern');
  for (let n = 0; lugnt.r.del === 'segern' && n < 60 * 20; n++) lugnt.steg();
  expect(lugnt.r.del).toBe('morgonen');
});

test('segerskärmen räknar allt godis, och trycken häller fortare', async () => {
  const alla = Object.fromEntries(KAPITEL.map((b) => [b.id, b.godis.length + b.ben.length * INST.guldben])), av = KAPITEL.length * INST.fullt;
  expect(skatten({})).toEqual({ antal: 0, av });
  expect(skatten(alla)).toEqual({ antal: av, av });
  // Kapitel som inte finns, och för höga tal, räknas inte.
  expect(skatten({ ...alla, tradgarden: 57, storbygget: 999, nagotannat: 40 })).toEqual({ antal: av - 43, av });

  const { r, steg } = await scenen(), s = r.segern;
  r.till(HEM.slut);
  steg();
  expect(r.del).toBe('segern');
  const rakna = (antal: number, tryck: number) => {
    s.borja({ antal, av });
    let t = 0, forra = 0, bakat = 0;
    for (let n = 0; s.klar < 0 && n < 60 * 60; n++) {
      if (tryck && n % tryck === 0) s.tryck();
      s.steg(1 / 60);
      t += 1 / 60;
      if (s.landade < forra) bakat++;
      forra = s.landade;
    }
    expect([s.landade, bakat]).toEqual([antal, 0]);
    return t;
  };
  const ensamt = rakna(av, 0), ivrigt = rakna(av, 10);
  expect(ensamt).toBeLessThan(SEGER.regn + SEGER.tid + 2);
  expect(ivrigt).toBeLessThan(ensamt - 2);
  // Även den som nästan inte har hittat något får sin stund, och ingen fastnar.
  for (const antal of [0, 1, 7, 300]) expect(rakna(antal, 0)).toBeLessThan(SEGER.regn + SEGER.tid + 2);

  // Halsbanden är bara till den som har hittat allt, och då sitter de kvar hela vägen hem och nästa morgon.
  const saker = () => [...r.hemresan.hundar, ...r.morgonen.o.hundar].map(({ f }) => f.kropp.children.length), utan = saker();
  rakna(av - 1, 0);
  expect(s.alla).toBe(false);
  r.hoppa();
  expect([r.del, saker()]).toEqual(['hemat', utan]);
  r.del = 'segern';
  rakna(av, 0);
  expect(s.alla).toBe(true);
  r.hoppa();
  expect([r.del, saker()]).toEqual(['hemat', utan.map((n) => n + 1)]);
});

test('familjen ritas med samma svarta linjer som allt annat, och deras skugga väger mycket mindre än det som syns', async () => {
  const { r } = await scenen(), [kropp, linje] = r.familjen.skinn.children as THREE.Mesh[], { attributes: a, drawRange } = kropp.geometry, k = a.kontur;
  let med = 0;
  for (let i = 0; i < k.count; i++) if (Math.hypot(k.getX(i), k.getY(i), k.getZ(i)) > 0.3) med++;
  // Ansiktena och mönstren på tyget har ingen linje, men allt annat.
  expect(med / k.count).toBeGreaterThan(0.6);
  expect(linje.geometry).toBe(kropp.geometry);
  const hela = drawRange.count, skugga = (f: THREE.Object3D['onBeforeShadow']) => (f as () => void).call(kropp);
  expect(hela).toBe(r.familjen.skinn.userData.hela);
  skugga(kropp.onBeforeShadow);
  const grov = kropp.geometry.drawRange;
  expect([grov.start, grov.start + grov.count]).toEqual([hela, kropp.geometry.index!.count]);
  expect(grov.count).toBeLessThan(hela * 0.25);
  expect(grov.count).toBeGreaterThan(hela * 0.02);
  skugga(kropp.onAfterShadow as THREE.Object3D['onBeforeShadow']);
  expect([kropp.geometry.drawRange.start, kropp.geometry.drawRange.count]).toEqual([0, hela]);
});

test('allt som händer i slutet låter, och varje inspelning finns', () => {
  const finns = new Set(Object.keys(import.meta.glob('../src/ljud/effekter/*.m4a', { query: '?url' })).map((q) => q.replace(/^.*\/|(-\d+)?\.m4a$/g, '')));
  const andras = new Set(Object.entries(KAPITLETS).flatMap(([k, l]) => (k === 'kontor' ? [] : l))), egna = new Set(KAPITLETS.kontor);
  const listor = [RUMMET, HEMAT, MORGONLJUD, ENSAMLJUD(VILA)], kod = import.meta.glob('../src/spelskarm/kontor/{slutljud,segern,morgonen,slutet}.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  const namn = [...new Set([...listor.flat().flatMap(([, , l]) => l.in ?? []).map(([n]) => n), ...Object.values(kod).flatMap((k) => [...k.matchAll(/(?:spela|runt)\('([a-z-]+)'/g)].map((m) => m[1]))])];
  expect(namn.length).toBeGreaterThan(20);
  expect(namn.filter((n) => !finns.has(n))).toEqual([]);
  // Det som hör till ett annat kapitel hämtas bara om kontoret också har det på sin lista.
  expect(namn.filter((n) => andras.has(n) && !egna.has(n))).toEqual([]);
  // Varje rad låter, även utan inspelningar, och listorna går i ordning så att det är lätt att se vad som kommer när.
  for (const l of listor) expect(l.filter(([t, , q]) => t < 0 || !(q.ton || q.annars))).toEqual([]);
  for (const [l, till] of [[RUMMET, HEM.slut], [HEMAT, HEMFARD.in], [MORGONLJUD, ENSAMMA], [ENSAMLJUD(VILA), MORGONEN - ENSAMMA]] as const) expect(Math.max(...l.map(([t]) => t))).toBeLessThan(till);
});
