import { expect, test } from 'vitest';
import * as THREE from 'three';
import { HUNDAR } from '../src/karaktarer';
import { Varld } from '../src/regler/varld';
import type { Hallning } from '../src/spelskarm/hund';
import type { Vy } from '../src/spelskarm/vy';
import { manen, RAKET } from '../src/varldar/manen';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
const { BILD, Raketresan, T } = await import('../src/spelskarm/manresa');
const { dyker } = await import('../src/spelskarm/manlandning');
const { FONSTER, LUCKA, radie } = await import('../src/spelskarm/raket');
const { KNAPPEN, SATEN, tillSatet } = await import('../src/spelskarm/raketkabin');
const { hojd } = await import('../src/spelskarm/snotopp');

/** Hur långt in i något ett hörn får komma. Pälsen är mjuk, och dynorna också. */
const MAN = 0.1;
/** Hur djupt i den här delen av en hund punkten är, i meter. Delen räknas som en rund form, lite mindre än den ser ut. */
function djupet(del: THREE.Object3D, p: THREE.Vector3): number {
  const { geometry: g } = del.children[0] as THREE.Mesh;
  if (!g.boundingBox) g.computeBoundingBox();
  const { min: a, max: b } = g.boundingBox!, q = del.children[0].worldToLocal(p.clone()), mitt = a.clone().add(b).multiplyScalar(0.5), halv = b.clone().sub(a).multiplyScalar(0.5 * 0.82);
  return (1 - q.sub(mitt).divide(halv).length()) * Math.min(halv.x, halv.y, halv.z) * del.getWorldScale(new THREE.Vector3()).x;
}

/** Hur långt från luckan en punkt går genom raketens skal, i raketens egna mått. Den enda vägen in är luckan, och nosen får röra vid fönstret. */
function genomSkalet(q: THREE.Vector3, genomLuckan: () => void): number {
  if (q.y < 0.6 || q.y > 3.6 || Math.abs(Math.hypot(q.x, q.z) - radie(q.y)) > 0.05) return 0;
  if (q.z > 0 && Math.hypot(q.x, q.y - FONSTER.y) < FONSTER.r) return 0;
  const kant = (Math.abs(q.x / LUCKA.b) ** LUCKA.rund + Math.abs((q.y - LUCKA.y) / LUCKA.h) ** LUCKA.rund) ** (1 / LUCKA.rund);
  if (q.z > 0 && kant < 1) genomLuckan();
  return q.z > 0 ? (kant - 1) * LUCKA.b : 1;
}

test('hundarna skär inte i raketen, kabinen, snön eller varandra', () => {
  const r = new Raketresan(HUNDAR), fel = new Map<string, number>(), nar = new Map<string, number>(), p = new THREE.Vector3(), q = new THREE.Vector3(), inne = [false, false];
  let kassen: THREE.Object3D = r.kabin.kasse;
  while (kassen.children.length === 1) kassen = kassen.children[0];
  for (; r.t < BILD.ned - 0.05; ) {
    r.steg(1 / 30, 1920, 1080);
    r.scen.updateMatrixWorld(true);
    // Medan den stora sitter fast tittar den lilla ut genom fönstret. Där inne bakom väggen ser ingen hur de står.
    const { t } = r, toppen = t < BILD.kabin, tittar = t > BILD.lucka + 2.3 && t < BILD.kabin, fonstret = t >= BILD.start && t < BILD.rymd, kabinen = r.kabin.g.visible;
    r.hundar.forEach(({ f }, i) => {
      if (!f.g.visible) return;
      const andra = r.hundar[1 - i].f, notera = (vad: string, djup: number) => { const k = `${HUNDAR[i].namn} i ${vad}`; if (djup > MAN && djup > (fel.get(k) ?? 0)) fel.set(k, djup), nar.set(k, t); };
      f.g.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.userData.kontur || !o.visible || o.material instanceof THREE.ShaderMaterial) return;
        for (let f = o.parent; f; f = f.parent) if (!f.visible) return;
        const a = o.geometry.attributes.position;
        for (let n = 0; n < a.count; n += 6) {
          p.fromBufferAttribute(a, n).applyMatrix4(o.matrixWorld);
          // Den andra hunden.
          if (andra.g.visible && !tittar) for (const del of ['huvud', 'kropp'] as const) notera(`den andras ${del}`, djupet(andra[del], p));
          if (toppen || fonstret) {
            r.raket.kropp.worldToLocal(q.copy(p));
            if (fonstret) notera('raketens vägg', Math.hypot(q.x, q.z) - (q.y > 0.6 && q.y < 3.6 ? radie(q.y) : 9) * 0.97);
            else notera('luckans kant', genomSkalet(q, () => (inne[i] = true)));
          }
          // Snön är mjuk, så tassarna får sjunka ner en bit till.
          if (toppen) notera('snön', hojd(p.x, p.z) - p.y - 0.07);
          if (kabinen) {
            notera('golvet', -p.y);
            notera('väggen', p.z < 0 ? Math.hypot(p.x, p.z) - 2.64 : Math.abs(p.x) - 2.64);
            SATEN.forEach((_, nr) => notera(`säte ${nr + 1}`, -tillSatet(nr, p.x, p.y, p.z)));
            if (Math.hypot(p.x - KNAPPEN.x, p.z - KNAPPEN.z) < KNAPPEN.r - 0.06) notera('knappen', KNAPPEN.topp - 0.03 + r.kabin.nere - p.y);
            notera('kassen', djupet(kassen, p));
            notera('pulpeten', Math.min(1.5 - Math.abs(p.x), 0.86 - p.y, -1.42 - 0.14 * p.x * p.x - p.z));
          }
        }
      });
    });
  }
  expect(Object.fromEntries([...fel].map(([k, v]) => [k, `${v.toFixed(2)} vid ${nar.get(k)!.toFixed(2)}`]))).toEqual({});
  expect(inne).toEqual([true, true]);
  expect(FONSTER.y).toBeGreaterThan(LUCKA.y + LUCKA.h);
}, 60000);

test('halsduken faller av den stora, följer med in genom luckan, hänger ut när den stängs och sugs sedan in', () => {
  const r = new Raketresan(HUNDAR), { duk, kragar } = r, q = new THREE.Vector3(), ute = (i: number) => { const p = r.raket.kropp.worldToLocal(q.copy(duk.p[i])); return Math.hypot(p.x, p.z) - radie(Math.max(0.6, p.y)); }, N = duk.p.length;
  const langd = () => duk.p.reduce((s, p, i) => s + (i ? p.distanceTo(duk.p[i - 1]) : 0), 0);
  let fel = 0, genom = false, vanlig = 0, langst = 0;
  while (r.t < BILD.kabin - 0.02) {
    r.steg(1 / 60, 1920, 1080);
    r.scen.updateMatrixWorld(true);
    const s = r.t - BILD.lucka;
    if (r.t < 0.9) {
      vanlig = langd();
      // Båda har den om halsen från början.
      for (const [i, p] of [duk.p[0], duk.p[N - 1]].entries()) expect(p.distanceTo(kragar[i].mitten)).toBeLessThan(0.8);
    }
    if (r.t > T.topp.skakar[1] + 0.2 && s < 0) expect(kragar.map((k) => k.g.visible)).toEqual([true, false]);
    // Den är av ylle och inte gummi. Bara när den sugs in får den töja sig.
    if (s < T.lucka.stangs[1]) langst = Math.max(langst, langd());
    if (s < 0 || !duk.g.visible) continue;
    // Den enda vägen in är luckan.
    for (const p of duk.p) fel = Math.max(fel, genomSkalet(r.raket.kropp.worldToLocal(q.copy(p)), () => (genom = true)));
    if (s > T.lucka.fast && s < T.lucka.stangs[1]) expect(ute(N - 1)).toBeGreaterThan(0.1), expect(ute(0)).toBeLessThan(0);
  }
  expect(genom).toBe(true);
  expect(fel).toBeLessThan(MAN);
  expect(langst / vanlig).toBeLessThan(1.3);
  expect(duk.g.visible).toBe(false);
});

test('månen syns inte förrän de är uppe i molnen: först en skymt genom rutan, sedan borta, och till sist stor', () => {
  const r = new Raketresan(HUNDAR), storst = { fore: 0, glimt: 0, sken: 0, rymd: 0 };
  while (r.t < BILD.mane - 0.05) {
    r.steg(1 / 30, 1920, 1080);
    const { t } = r, del = t < BILD.glimt ? 'fore' : t < BILD.sken ? 'glimt' : t < BILD.rymd ? 'sken' : 'rymd';
    storst[del] = Math.max(storst[del], r.himmel.mane.value.w);
  }
  expect([storst.fore, storst.sken]).toEqual([0, 0]);
  expect(storst.glimt).toBeGreaterThan(0.02);
  expect(storst.glimt).toBeLessThan(0.08);
  expect(storst.rymd).toBeGreaterThan(storst.glimt * 5);
}, 60000);

const allt = (v: Varld) => JSON.stringify({ hundar: v.hundar, simmar: (v.egna as unknown as { simmar: boolean[] }).simmar });
/** Kapitlet som resan slutar i, och det lilla av bilden som landningen använder. */
async function landningen() {
  const v = await Varld.skapa(HUNDAR, manen), vy = { film: false, uppdatera: [] }, fore = allt(v);
  return { v, vy, fore, r: new Raketresan(HUNDAR, v, { varld: vy, stot: () => {} } as unknown as Vy) };
}

test('scenen slutar i kapitlet med allt på sin plats, även när någon hoppar över den', async () => {
  for (const hoppa of [0, 4, 15, 24]) {
    const { v, vy, fore, r } = await landningen();
    let sekunder = 0;
    expect(vy.film).toBe(true);
    for (; sekunder < 45 && !r.slut; sekunder += 1 / 60) {
      r.steg(1 / 60, 1920, 1080);
      if (hoppa && r.t > hoppa && r.t < hoppa + 0.02) r.hoppa();
    }
    expect(r.slut).toBe(true);
    r.ankomst!.stang();
    expect(allt(v)).toBe(fore);
    expect(vy.film).toBe(false);
    if (!hoppa) expect(sekunder).toBeGreaterThan(18), expect(sekunder).toBeLessThanOrEqual(31.7);
    // Den som har bråttom ska inte behöva vänta länge.
    else expect(sekunder - hoppa).toBeLessThan(9);
  }
});

test('hundarna svävar ut genom luckan utan att ta i kanten, och landar bredvid varandra', async () => {
  const { v, r } = await landningen(), { raket } = r, lagst = [9, 9], fram = [0, 0], inne = [false, false], q = new THREE.Vector3(), fel = [0, 0];
  let narmast = 9, fort = 0;
  while (!r.ankomst) r.steg(1 / 60, 1920, 1080);
  raket.g.position.set(RAKET.x, 0, RAKET.z);
  raket.g.rotation.set(0, RAKET.vinkel, 0);
  raket.rita(0, { oppen: 1 });
  raket.g.updateMatrixWorld(true);
  while (!r.slut) {
    r.steg(1 / 60, 1920, 1080);
    v.hundar.forEach((h, i) => {
      if (h.ombord) return;
      const ut = Math.hypot(h.x - RAKET.x, h.z - RAKET.z), { f, ror } = r.hundar[i];
      if (ut < 2.6) {
        // Scenens egen hund får stå modell.
        f.g.visible = true;
        f.g.position.set(h.x, h.y, h.z);
        f.g.rotation.set(0, h.vinkel, 0);
        f.g.scale.setScalar(1);
        ror.steg({ fart: 0, vy: h.vy, svang: 0, luft: true, ligger: r.ankomst!.hukar(i) } as Hallning, 1 / 60);
        dyker(f, r.ankomst!.hukar(i));
        f.g.updateMatrixWorld(true);
        f.g.traverse((o) => {
          if (!(o instanceof THREE.Mesh) || o.userData.kontur || !o.visible) return;
          for (let f = o.parent; f; f = f.parent) if (!f.visible) return;
          const a = o.geometry.attributes.position;
          for (let n = 0; n < a.count; n += 6) fel[i] = Math.max(fel[i], genomSkalet(raket.kropp.worldToLocal(q.fromBufferAttribute(a, n).applyMatrix4(o.matrixWorld)), () => (inne[i] = true)));
        });
      }
      lagst[i] = Math.min(lagst[i], h.y);
      fram[i] = ut;
      if (!h.paMarken) fort = Math.max(fort, Math.hypot(h.vx, h.vy, h.vz));
    });
    const [a, b] = v.hundar;
    if (!a.ombord && !b.ombord) narmast = Math.min(narmast, Math.hypot(a.x - b.x, (a.y - b.y) * 0.8, a.z - b.z));
  }
  expect(inne).toEqual([true, true]);
  for (const i of [0, 1]) expect(fel[i]).toBeLessThan(MAN), expect(lagst[i]).toBeGreaterThan(-0.05), expect(fram[i]).toBeGreaterThan(2);
  expect(narmast).toBeGreaterThan(0.9);
  // De svävar. Ingenting går fort på månen.
  expect(fort).toBeLessThan(9);
});
