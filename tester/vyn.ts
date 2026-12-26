import { vi } from 'vitest';
import type * as T from 'three';
import { HUNDAR } from '../src/karaktarer';
import { INST } from '../src/installningar';
import type { Styrning } from '../src/regler/styrning';
import type { HundLage, Varld } from '../src/regler/varld';

/**
 * Hela bilden utan grafikkort: samma `Vy` som i spelet, med en ritare som inte målar något.
 * Då går det att mäta i ett prov var kameran, sakerna och knapparna är i varje bildruta. Ungefär 3 ms per ruta.
 */
vi.mock('three', async (hamta) => {
  const three = await hamta<typeof T>();
  class WebGLRenderer {
    shadowMap = {};
    autoClear = true;
    getContext() { return { getExtension: () => null, shaderSource() {}, getParameter: () => 0 }; }
    getSize(v: T.Vector2) { return v.set(1280, 720); }
    render(scen: T.Scene, kam: T.Camera) { scen.updateMatrixWorld(); if (!kam.parent) kam.updateMatrixWorld(); }
    compile() {} setPixelRatio() {} setSize() {} setScissorTest() {} setScissor() {} setViewport() {} clearDepth() {}
  }
  return { ...three, WebGLRenderer };
});
/** En duk att måla på som tar emot allt och inte gör något. */
const duk: unknown = new Proxy(() => {}, { get: (_, n) => (n === Symbol.toPrimitive ? () => 0 : duk), apply: () => duk, set: () => true });
const sidan = globalThis as Record<string, unknown>;
sidan.document ??= { createElement: () => ({ style: {}, getContext: () => duk }), getElementById: () => ({ style: {} }), addEventListener() {}, hidden: false };
sidan.addEventListener ??= () => {};
sidan.Path2D ??= class { constructor() { return duk as object; } };
sidan.matchMedia ??= () => ({ matches: false });
Object.assign(sidan, { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1 });

/** Visar världen och går framåt ett steg och en bildruta i taget. */
export async function visad(v: Varld) {
  const { Vy } = await import('../src/spelskarm/vy'), vy = new Vy({ addEventListener() {}, style: {} } as unknown as HTMLCanvasElement, HUNDAR);
  let t = 0;
  vy.visa(v);
  const rita = (fore: HundLage[] = v.hundar) => vy.rita(v, fore, 1, (t += INST.steg), INST.steg);
  return { vy, hundar: (vy as unknown as { hundar: { f: { g: T.Object3D }; m: T.Object3D; ring: { g: T.Object3D } }[] }).hundar, kam: (vy as unknown as { kam: T.PerspectiveCamera }).kam, scen: (vy as unknown as { scen: T.Scene }).scen, rita, steg: (s: [Styrning, Styrning]) => { const fore = v.hundar.map((h) => ({ ...h })); v.steg(s); rita(fore); } };
}
