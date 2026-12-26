import * as THREE from 'three';
import { expect, test } from 'vitest';
import { lostaFore } from '../src/regler/bana';
import { iSkogen } from '../src/regler/skogen';
import type { Varld } from '../src/regler/varld';
import { bokskogen, SKOGEN } from '../src/varldar/bokskogen';
import { TRAD } from '../src/varldar/jattetradet';
import { Kompis } from '../src/regler/kompis';
import { spelare, stall } from './spela';

// Ljudet lyssnar på fönstret, och ringarna under hundarna målas på en duk. Inget av det finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
globalThis.document ??= { addEventListener: () => {}, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) } as unknown as Document;

const { skapa, vidSkal } = spelare(bokskogen);
/** Hela kapitlet i bild, utan grafikkort. */
async function bilden(v: Varld) {
  const { Varldsvy } = await import('../src/spelskarm/varldsvy'), scen = new THREE.Scene(), vy = new Varldsvy(scen, v);
  let t = 0;
  return { vy, scen, rita: (z: number, ggr = 1) => { for (let n = 0; n < ggr; n++) vy.rita((t += 1 / 60), 1 / 60, 1, z, 0, 62, z + 9, z + 13); scen.updateMatrixWorld(true); } };
}
const syns = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true; };

test('det som flyttar sig syns aldrig innan det har fått sin plats', async () => {
  const v = await skapa(vidSkal(0)), { scen, rita } = await bilden(v), fel = new Set<string>(), p = new THREE.Vector3(), m = new THREE.Matrix4();
  for (let z = 3; z > -470; z -= 6) {
    stall(v, 0, -1.6, z);
    stall(v, 1, 1.6, z);
    rita(z, 12);
    scen.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh || !syns(o)) return;
      // Handlingsknapparna ritas framför allt annat. En som har blivit kvar mitt på stigen ser ut som en uppmaning.
      if (o.renderOrder >= 7 && o.parent!.parent!.type === 'Group' && o.getWorldPosition(p).length() < 0.4) fel.add(`en knapp utan plats när hundarna är vid ${z}`);
      const q = o as THREE.InstancedMesh;
      if (q.isInstancedMesh && !q.geometry.getAttribute('ton')) for (let i = 0; i < q.count; i++) if ((q.getMatrixAt(i, m), m.getMaxScaleOnAxis() > 0.01 && p.setFromMatrixPosition(m).length() < 1e-6)) return void fel.add(`${q.count} saker utan plats när hundarna är vid ${z}: ${Object.keys(q.geometry.attributes)}`);
    });
  }
  expect([...fel]).toEqual([]);
});

test('ringen under lyktan och under den som klättrar syns där de är, inte bara i kapitlets början', async () => {
  const v = await skapa(vidSkal(1, ['lianen', 'stigen', 'leden'])), { scen, rita } = await bilden(v), s = iSkogen(v), ringar: THREE.Object3D[] = [], p = new THREE.Vector3();
  scen.traverse((o) => { if ((o as THREE.Mesh).isMesh && ((o as THREE.Mesh).material as THREE.ShaderMaterial).uniforms?.fylltv) ringar.push(o); });
  /** Syns det en ring runt den här platsen när hundarna är där? */
  const ring = (x: number, z: number) => {
    stall(v, 0, x + 1.4, z + 2);
    stall(v, 1, x, z + 1);
    rita(z, 30);
    return ringar.some((o) => syns(o) && Math.hypot(o.getWorldPosition(p).x - x, p.z - z) < 0.4);
  };
  // Den stora sitter vid det första greppet, och nästa grepp är släckt. Då ska den lilla skälla under henne.
  const q = s.stam('stam1');
  Object.assign(q, { fas: 'sitter', pa: 0, lyser: 0 });
  expect(ring(...q.s.under[0])).toBe(true);
  Object.assign(q, { fas: '' });
  // Lyktan är tänd och står på marken.
  const lykta = s.ljuset.lyktor[0];
  Object.assign(lykta, { vack: true, tand: 1, lage: 'star', y: 0 });
  expect(ring(lykta.x, lykta.z)).toBe(true);
});

test('under ugglans färd syns inga knappar, pilar eller ringar från det som väntar längre fram', async () => {
  const v = await skapa(vidSkal(3)), { vy, scen, rita } = await bilden(v), u = iSkogen(v).uggla, hjarnor = [new Kompis(true), new Kompis(false)], fel = new Set<string>(), p = new THREE.Vector3();
  const { skogsfilmen } = await import('../src/spelskarm/skogskamera'), bild = { scen, kam: new THREE.PerspectiveCamera(), sol: new THREE.DirectionalLight(), luft: new THREE.HemisphereLight(), hundar: [] };
  scen.fog = new THREE.Fog('#000000', 20, 60);
  let sett = 0;
  for (let n = 0; n < 60 * 120 && u.lage !== 'hemma'; n++) {
    v.auto[0] = v.auto[1] = true;
    v.steg([0, 1].map((i) => hjarnor[i].las(v, i as 0 | 1)) as never);
    if (u.lage !== 'flyger' || u.t < 2 || n % 30) continue;
    const mitt = v.hundar[0].z;
    rita(mitt, 12);
    skogsfilmen(vy, bild);
    sett++;
    scen.traverse((o) => {
      const m = o as THREE.Mesh, mat = m.material as THREE.ShaderMaterial;
      if (!m.isMesh || !syns(o) || mitt - o.getWorldPosition(p).z < 12) return;
      if (o.renderOrder >= 7 && mat.depthTest === false) fel.add(`en knapp eller pil vid ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
      if (mat.uniforms?.fylltv && mat.uniforms.syns.value < 0.03) fel.add(`en ring som inte ska synas ritas vid ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
    });
  }
  expect(sett).toBeGreaterThan(20);
  expect([...fel]).toEqual([]);
});

test('efter klyftan lyser öppningen in i rotlabyrinten, och knappen vid den ihåliga boken syns först när den stora är nära', async () => {
  const v = await skapa(vidSkal(1, ['lianen', 'stigen', 'loven', 'leden', 'stam1'])), { scen, rita } = await bilden(v), { ogat } = await import('../src/spelskarm/former'), { fot } = SKOGEN.boken.stam, { x, r } = SKOGEN.irr, p = new THREE.Vector3(), m = new THREE.Matrix4(), f = new THREE.Color();
  const sedda = (hx: number, hz: number) => {
    stall(v, 0, hx - 1.6, hz + 1);
    stall(v, 1, hx, hz);
    // Knappen syns bara nära kameran.
    ogat.set(hx, 9, hz + 13);
    rita(hz, 60);
    const ut = { knapp: false, ring: false, ljus: 0 };
    scen.traverse((o) => {
      const q = o as THREE.InstancedMesh, mat = q.material as THREE.ShaderMaterial;
      if (!q.isMesh || !syns(o)) return;
      const nara = Math.hypot(o.getWorldPosition(p).x - fot[0], p.z - fot[1]) < 1.2;
      if (nara && o.renderOrder >= 7 && mat.depthTest === false) ut.knapp = true;
      if (nara && mat.uniforms?.fylltv && mat.uniforms.syns.value > 0.1) ut.ring = true;
      // Skenet på marken: ett i öppningen, mitt emellan väggarna.
      const ton = q.geometry.getAttribute('ton');
      if (q.isInstancedMesh && ton) for (let i = 0; i < q.count; i++) if ((q.getMatrixAt(i, m), p.setFromMatrixPosition(m).x > x[3] && p.x < x[4] && Math.abs(p.z - r[0]) < 0.8)) ut.ljus = Math.max(ut.ljus, f.fromBufferAttribute(ton as THREE.BufferAttribute, i).g);
    });
    return ut;
  };
  // Där de landar, och på vägen till öppningen.
  for (const [hx, hz] of [[1, -131.4], [3, -131.6], [0, -132.6], [-2.6, -133]] as const) {
    const q = sedda(hx, hz);
    expect({ hx, knapp: q.knapp, ring: q.ring }).toEqual({ hx, knapp: false, ring: false });
    expect(q.ljus).toBeGreaterThan(0.25);
  }
  expect(sedda(fot[0] - 1.8, fot[1] + 1.8)).toMatchObject({ knapp: true, ring: true });
  ogat.set(0, 0, 0);
});

test('när jätteträdet har vaknat och stammen inte ritas sticker inga avsågade rötter upp framför hundarna', async () => {
  const v = await skapa(vidSkal(4, [...lostaFore(bokskogen, 4), 'labyrinten', 'tradet'])), { scen, rita } = await bilden(v), p = new THREE.Vector3(), hogt: string[] = [];
  expect(iSkogen(v).trad.fas).toBe('klar');
  stall(v, 0, -1.4, -502);
  stall(v, 1, -2.3, -504);
  rita(-503, 30);
  let delar = 0;
  scen.traverse((o) => {
    const q = o as THREE.Mesh, form = q.geometry?.getAttribute('position');
    if (!q.isMesh || (o as THREE.InstancedMesh).isInstancedMesh || !syns(o) || Math.hypot(o.getWorldPosition(p).x - TRAD.x, p.z - TRAD.z) > 0.01) return;
    delar++;
    let topp = 0;
    for (let i = 0; i < form.count; i++) topp = Math.max(topp, p.fromBufferAttribute(form, i).applyMatrix4(o.matrixWorld).y);
    if (topp > 1.1) hogt.push(topp.toFixed(1));
  });
  expect(delar).toBeGreaterThan(0);
  expect(hogt).toEqual([]);
});
