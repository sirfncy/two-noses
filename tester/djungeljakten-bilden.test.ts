import * as THREE from 'three';
import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { jakten } from '../src/spelskarm/djungel/jaktvy';
import { djungeln } from '../src/varldar/djungeln';
import { spelare } from './spela';
import { visad } from './vyn';

/** Jakten i bild. Hundarna får aldrig skära i tyrannosaurien, i träden som faller eller i stocken som den slänger, och de ska synas hela vägen. */
const { skapa, vidSkal, skalFore } = spelare(djungeln), S = INST.dino.jakt.sluk;
const FORE = djungeln.egna!.pussel!.map((q) => q.id).filter((q) => !['jakten', 'plattan', 'bonorna'].includes(q));

/** Hundens låda i dess egna mått, lite krympt. */
function ladan(g: THREE.Object3D) {
  const b = new THREE.Box3(), inv = g.matrixWorld.clone().invert(), m = new THREE.Matrix4();
  g.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh || !q.visible) return; q.geometry.computeBoundingBox(); b.union(q.geometry.boundingBox!.clone().applyMatrix4(m.multiplyMatrices(inv, q.matrixWorld))); });
  return b.expandByScalar(-0.12);
}
/** Alla hörn som följer ett led i en `Samling`. */
function hornen(led: THREE.Object3D, scen: THREE.Object3D) {
  const ut: THREE.Vector3[] = [];
  scen.traverse((o) => {
    const q = o as THREE.SkinnedMesh, nr = q.isSkinnedMesh && !ut.length ? q.skeleton.bones.indexOf(led as THREE.Bone) : -1;
    if (nr < 0) return;
    const { position, skinIndex } = q.geometry.attributes;
    for (let i = 0; i < position.count; i++) if (skinIndex.getX(i) === nr) ut.push(new THREE.Vector3().fromBufferAttribute(position, i));
  });
  return ut;
}
/** Hur djupt in något når i lådan. */
const djupt = (L: THREE.Box3, p: THREE.Vector3) => Math.min(p.x - L.min.x, L.max.x - p.x, p.y - L.min.y, L.max.y - p.y, p.z - L.min.z, L.max.z - p.z);

/** Ligger punkten innanför det som hörnen täcker i bild? Alla tal är skärmens, från -1 till 1. */
function tackt(x: number, y: number, horn: [number, number][]) {
  const v = horn.map(([a, b]) => Math.atan2(b - y, a - x)).sort((a, b) => a - b);
  return v.every((a, i) => (i + 1 < v.length ? v[i + 1] : v[0] + Math.PI * 2) - a < Math.PI);
}

/** Spelar jakten. `miss` är det som de inte gör något åt, en gång var. Är `dator` satt spelar datorn den hunden, och spelaren lockar aldrig på tyrannosaurien. */
async function spela(miss: number[], dator = -1) {
  const v = await skapa(vidSkal(skalFore('jakten'), FORE)), J = iDjungeln(v).jakt, k = [new Kompis(true), new Kompis(true)], b = await visad(v);
  const lador: THREE.Box3[] = [], p = new THREE.Vector3(), w = new THREE.Matrix4(), fel: string[] = [], utanfor: string[] = [], atna = [0, 0], kvar = [...miss];
  if (dator >= 0) v.auto[dator] = true, v.auto[1 - dator] = false;
  const trycker = { skymd: 0, alla: 0 };
  let delar: [string, THREE.Object3D, THREE.Vector3[]][] = [], hoga = 0;
  for (let n = 0; n < 60 * 90 && J.lage !== 'framme' && !(miss.length && !kvar.length && J.lage === 'springer' && J.nu > 0); n++) {
    const ur = J.lage === 'springer' && kvar[0] === J.nu, fore = J.tagna;
    const s = [ur ? STILLA : k[0].las(v, 0), ur ? STILLA : k[1].las(v, 1)] as [Styrning, Styrning];
    if (dator >= 0 && J.bytet >= 0) s[1 - dator] = { ...s[1 - dator], formaga: 0 };
    v.steg(s);
    if (J.tagna > fore) kvar.shift();
    b.rita();
    if (!J.pagar) continue;
    const { q, stammar } = jakten!.delar;
    if (!delar.length && q) delar = ([['kroppen', q.kropp], ['huvudet', q.huvud], ['käken', q.kake]] as [string, THREE.Object3D][]).map(([namn, led]) => [namn, led, hornen(led, b.scen)]);
    // Nosen och käken får inte heller gå in i stocken som ligger framför dem när den äter.
    if (J.lage === 'slukar' && J.tid < S.svart) for (const s of stammar) {
      if (!s.led.visible || s.k !== J.nu) continue;
      for (const [namn, led, horn] of delar) {
        w.copy(s.led.matrixWorld).invert().multiply(led.matrixWorld);
        let d = 0;
        for (const h of horn) { p.copy(h).applyMatrix4(w); if (p.x > s.fran && p.x < s.till) d = Math.max(d, s.r - Math.hypot(p.y, p.z)); }
        if (d > 0.08) fel.push(`${namn} i stam ${s.k} vid ${J.tid.toFixed(1)}: ${d.toFixed(1)}`);
      }
    }
    // I ett hugg är det den andra hunden som ska trycka. Den får inte stå gömd bakom ryggen.
    if (q && J.lage === 'springer' && J.bytet >= 0) {
      const i = v.typer.findIndex((k) => (k.formaga === 'skall' ? 0 : 1) !== J.bytet), led = delar[0][1], h = b.hundar[i].f.g.position, hjassa = new THREE.Vector3(h.x, h.y + v.typer[i].kropp.hojd * 0.75, h.z).project(b.kam);
      trycker.alla++;
      trycker.skymd += +tackt(hjassa.x, hjassa.y, delar[0][2].filter((_, n) => n % 7 === 0).map((o) => { p.copy(o).applyMatrix4(led.matrixWorld).project(b.kam); return [p.x, p.y]; }));
    }
    b.hundar.forEach(({ f }, i) => {
      const nr = v.typer[i].formaga === 'skall' ? 0 : 1, iMun = J.lage === 'slukar' && J.tid > J.tas(nr) - 0.08;
      f.g.updateMatrixWorld(true);
      lador[i] ??= ladan(f.g);
      const mitt = p.copy(f.g.position).setY(f.g.position.y + 0.5).project(b.kam);
      if (f.g.visible && J.lage === 'springer' && J.tid > 1.5 && (Math.abs(mitt.x) > 0.97 || Math.abs(mitt.y) > 0.97)) utanfor.push(`${J.nu}: ${i}`);
      if (J.lage === 'slukar' && J.tid > J.tas(nr) + S.kast[0] && J.tid < J.tas(nr) + S.kast[1]) (atna[nr]++, (hoga = Math.max(hoga, f.g.position.y)), f.g.visible || utanfor.push('syns inte i luften'));
      if (!f.g.visible || iMun) return;
      const L = lador[i], inv = f.g.matrixWorld.clone().invert();
      for (const [namn, led, horn] of delar) {
        w.multiplyMatrices(inv, led.matrixWorld);
        const d = Math.max(0, ...horn.map((h) => djupt(L, p.copy(h).applyMatrix4(w))));
        if (d > 0.03) fel.push(`${J.lage} ${J.nu} hund ${nr} i ${namn}: ${d.toFixed(2)}`);
      }
      for (const s of stammar) {
        if (!s.led.visible) continue;
        w.copy(s.led.matrixWorld).invert().multiply(f.g.matrixWorld);
        for (const x of [L.min.x, 0, L.max.x]) for (const y of [L.min.y, L.max.y / 2, L.max.y]) for (const z of [L.min.z, 0, L.max.z]) {
          p.set(x, y, z).applyMatrix4(w);
          const d = s.r - Math.hypot(p.y, p.z);
          if (p.x > s.fran && p.x < s.till && d > 0.05) fel.push(`${J.lage} ${J.nu} hund ${nr} i stam ${s.k}: ${d.toFixed(2)}`);
        }
      }
    });
  }
  return { J, fel: [...new Set(fel)], utanfor: [...new Set(utanfor)], atna, hoga, trycker };
}

test('ingen hund skär i tyrannosaurien eller i träden, och båda är i bild hela vägen', async () => {
  const { J, fel, utanfor, trycker } = await spela([]);
  expect([J.lage, J.tagna]).toEqual(['framme', 0]);
  expect(fel).toEqual([]);
  expect(utanfor).toEqual([]);
  expect(trycker.alla).toBeGreaterThan(60);
  expect(trycker.skymd / trycker.alla).toBeLessThan(0.2);
});

test.each([0, 1])('datorns hund duckar för huggen utan att käkarna skär i den: hund %i', async (dator) => {
  const { J, fel, utanfor } = await spela([], dator);
  expect([J.lage, J.tagna]).toEqual(['framme', 0]);
  expect(fel).toEqual([]);
  expect(utanfor).toEqual([]);
});

test.each([[[0, 1]], [[2, 4]], [[3, 5]]])('den som missar syns bli uppäten, och inget skär i något annat: %j', async (miss) => {
  const { J, fel, utanfor, atna, hoga } = await spela(miss);
  expect(J.tagna).toBe(2);
  // Båda slängs upp i luften och fångas i gapet, en i taget.
  atna.forEach((n) => expect(n).toBeGreaterThan(50));
  expect(hoga).toBeGreaterThan(4);
  expect(fel).toEqual([]);
  expect(utanfor).toEqual([]);
});
