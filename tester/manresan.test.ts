import { expect, test } from 'vitest';
import * as THREE from 'three';
import { HUNDAR } from '../src/karaktarer';
import { Varld } from '../src/regler/varld';
import type { Vy } from '../src/spelskarm/vy';
import { manen, RAKET } from '../src/varldar/manen';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
const { BILD, Raketresan } = await import('../src/spelskarm/manresa');
const { FONSTER, LUCKA, radie } = await import('../src/spelskarm/raket');
const { KNAPPEN, SATEN, tillSatet } = await import('../src/spelskarm/raketkabin');
const { hojd } = await import('../src/spelskarm/snotopp');

/** Hur långt in i något ett hörn får komma. Pälsen är mjuk, och dynorna också. */
const MAN = 0.09;
/** Huvudets och kroppens mitt och halva mått, i den del de sitter i. Lite mindre än de ser ut, för de är runda. */
const RUNT = [
  { huvud: [[0, 0.16, 0.12], [0.24, 0.24, 0.27]], kropp: [[0, 0.16, 0.03], [0.24, 0.27, 0.36]] },
  { huvud: [[0, 0.22, 0.21], [0.25, 0.28, 0.33]], kropp: [[0, 0.24, 0.03], [0.31, 0.36, 0.55]] },
] as const;

test('hundarna skär inte i raketen, kabinen, snön eller varandra', () => {
  const r = new Raketresan(HUNDAR), fel = new Map<string, number>(), p = new THREE.Vector3(), q = new THREE.Vector3(), inne = [false, false];
  for (; r.t < BILD.ned - 0.05; ) {
    r.steg(1 / 30, 1920, 1080);
    r.scen.updateMatrixWorld(true);
    const { t } = r, toppen = t < BILD.kabin, fonstret = t >= BILD.start && t < BILD.rymd, kabinen = r.kabin.g.visible;
    r.hundar.forEach(({ f }, i) => {
      if (!f.g.visible) return;
      const andra = r.hundar[1 - i].f, notera = (vad: string, djup: number) => { const k = `${HUNDAR[i].namn} i ${vad}`; if (djup > MAN && djup > (fel.get(k)?.valueOf() ?? 0)) fel.set(k, djup), nar.set(k, t); };
      f.g.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.userData.kontur || !o.visible || o.material instanceof THREE.ShaderMaterial) return;
        for (let f = o.parent; f; f = f.parent) if (!f.visible) return;
        const a = o.geometry.attributes.position;
        for (let n = 0; n < a.count; n += 6) {
          p.fromBufferAttribute(a, n).applyMatrix4(o.matrixWorld);
          // Den andra hunden.
          if (andra.g.visible) for (const del of ['huvud', 'kropp'] as const) {
            const [m, h] = RUNT[1 - i][del];
            andra[del].worldToLocal(q.copy(p)).sub(new THREE.Vector3(...m));
            notera(`den andras ${del}`, (1 - Math.hypot(q.x / h[0], q.y / h[1], q.z / h[2])) * Math.min(...h));
          }
          if (toppen || fonstret) {
            r.raket.kropp.worldToLocal(q.copy(p));
            const ut = Math.hypot(q.x, q.z), skal = q.y > 0.6 && q.y < 3.6 ? radie(q.y) : 0;
            if (fonstret) notera('raketens vägg', ut - skal * 0.97);
            else if (skal && Math.abs(ut - skal) < 0.05) {
              // Den enda vägen genom skalet är luckan.
              const kant = (Math.abs(q.x / LUCKA.b) ** LUCKA.rund + Math.abs((q.y - LUCKA.y) / LUCKA.h) ** LUCKA.rund) ** (1 / LUCKA.rund);
              if (q.z > 0 && kant < 1) inne[i] = true;
              notera('luckans kant', q.z > 0 ? (kant - 1) * LUCKA.b : 1);
            }
          }
          if (toppen) notera('snön', hojd(p.x, p.z) - p.y);
          if (kabinen) {
            notera('golvet', -p.y);
            notera('väggen', p.z < 0 ? Math.hypot(p.x, p.z) - 2.64 : Math.abs(p.x) - 2.64);
            SATEN.forEach((_, nr) => notera(`säte ${nr + 1}`, -tillSatet(nr, p.x, p.y, p.z)));
            if (Math.hypot(p.x - KNAPPEN.x, p.z - KNAPPEN.z) < KNAPPEN.r - 0.06) notera('knappen', KNAPPEN.topp - 0.03 + r.kabin.nere - p.y);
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
const nar = new Map<string, number>();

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
    if (!hoppa) expect(sekunder).toBeGreaterThan(18), expect(sekunder).toBeLessThanOrEqual(28.05);
    // Den som har bråttom ska inte behöva vänta länge.
    else expect(sekunder - hoppa).toBeLessThan(9);
  }
});

test('hundarna svävar ut genom luckan, landar bredvid varandra och hamnar aldrig i marken', async () => {
  const { v, r } = await landningen(), { raket } = r, ut = [9, 9], lagst = [9, 9], fram = [0, 0];
  let narmast = 9, fort = 0;
  raket.g.position.set(RAKET.x, 0, RAKET.z);
  raket.g.rotation.set(0, RAKET.vinkel, 0);
  raket.rita(0, { oppen: 1 });
  raket.g.updateMatrixWorld(true);
  while (!r.ankomst) r.steg(1 / 60, 1920, 1080);
  while (!r.slut) {
    r.steg(1 / 60, 1920, 1080);
    v.hundar.forEach((h, i) => {
      if (h.ombord) return;
      const p = raket.kropp.worldToLocal(new THREE.Vector3(h.x, h.y, h.z)), fram_ = Math.hypot(p.x, p.z);
      // Mitten av hunden ska passera mitt i luckan.
      if (fram_ < radie(1.5)) ut[i] = Math.min(ut[i], LUCKA.b - Math.abs(p.x) - v.typer[i].kropp.radie * 0.8);
      lagst[i] = Math.min(lagst[i], h.y);
      fram[i] = fram_;
      if (!h.paMarken) fort = Math.max(fort, Math.hypot(h.vx, h.vy, h.vz));
    });
    const [a, b] = v.hundar;
    if (!a.ombord && !b.ombord) narmast = Math.min(narmast, Math.hypot(a.x - b.x, (a.y - b.y) * 0.8, a.z - b.z));
  }
  for (const i of [0, 1]) expect(ut[i]).toBeGreaterThan(-0.02), expect(lagst[i]).toBeGreaterThan(-0.05), expect(fram[i]).toBeGreaterThan(2.2);
  expect(narmast).toBeGreaterThan(0.9);
  // De svävar. Ingenting går fort på månen.
  expect(fort).toBeLessThan(7.5);
});
