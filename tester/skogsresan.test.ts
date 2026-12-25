import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HUNDAR } from '../src/karaktarer';
import { Varld } from '../src/regler/varld';
import type { Vy } from '../src/spelskarm/vy';
import { kapitel } from '../src/varldar';

// `former.ts` lyssnar på fönstret. I testet finns inget.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
const { Skogsresan, BOKEN, STAMMAR, STOVELN } = await import('../src/spelskarm/skogsresan');
const { Skogsankomst, TRAD } = await import('../src/spelskarm/skogsankomst');
const { ljusfront } = await import('../src/spelskarm/skogsljus');

/** Så mycket får en tass eller en svans gå in i något. Allt är mjuka former. */
const MAN = 0.09;
const v = new THREE.Vector3(), inv = new THREE.Matrix4();
/** Var fjärde punkt på hundens kropp, i världen. */
function* punkter(f: THREE.Object3D) {
  const former: THREE.Mesh[] = [];
  f.traverse((o) => { if (o instanceof THREE.Mesh && o.visible && !o.userData.kontur) former.push(o); });
  for (const m of former) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 4) yield v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); }
}
/** En hoprullad kloss runt en form, i formens egna mått. */
const inuti = (g: THREE.Object3D, hel: (x: number, y: number, z: number) => number) => (q: THREE.Vector3) => { inv.copy(g.matrixWorld).invert(); const a = q.clone().applyMatrix4(inv); return hel(a.x, a.y, a.z); };

describe('Scenen till Lysande bokskogen', () => {
  it('hundarna skär inte i pumpan, klyftan, stöveln eller stammarna', () => {
    const r = new Skogsresan(HUNDAR), fel: string[] = [], R = 4.2, B = R * 0.93, halvor = r.halvor.g.children.filter((o) => o instanceof THREE.Group);
    const klyftan = r.scen.getObjectByName('klyfta')!;
    expect(halvor.length).toBe(2);
    // Pumpans yttre form. Den är ihålig, så det är skalet som räknas.
    const skal = halvor.map((g, i) => inuti(g, (x, y, z) => { const f = (k: number) => (Math.hypot(y, z) / (R * k)) ** 3.03 + (x / (B * k)) ** 2; return (i ? x > 0.1 : x < -0.1) && f(1) < 1 && f(0.79) > 1 ? (1 - f(1) ** 0.4) * R : 0; }));
    const skiva = inuti(klyftan, (x, y, z) => { const rad = Math.hypot(x, y - 0.79); return y < 0.36 && rad < 0.8 && Math.abs(z) < 0.23 ? Math.min(0.8 - rad, 0.23 - Math.abs(z), 0.36 - y) : 0; });
    const runda = [...STAMMAR.map(([x, z, rr]) => ({ namn: 'stam', x, z, r: rr * 1.2 })), { namn: 'den stora boken', x: BOKEN.x, z: BOKEN.z, r: 1.95 }, { namn: 'stöveln', x: STOVELN[0], z: STOVELN[2] + 0.3, r: 0.95 }];
    for (let t = 0; t < 11; t += 1 / 30) {
      r.steg(1 / 30, 1600, 900);
      if (r.kor) break;
      r.scen.updateMatrixWorld(true);
      r.hundar.forEach(({ f }, i) => {
        let djup = 0, var_ = '';
        const matt = (d: number, namn: string) => { if (d > djup) (djup = d), (var_ = namn); };
        for (const q of punkter(f.g)) {
          for (const s of runda) matt(s.r - Math.hypot(q.x - s.x, q.z - s.z), s.namn);
          skal.forEach((s) => matt(s(q), 'pumpan'));
          matt(skiva(q), 'klyftan');
          matt(-q.y - 0.02, 'marken');
        }
        if (djup > MAN) fel.push(`${t.toFixed(2)} s: hund ${i} är ${djup.toFixed(2)} m in i ${var_}`);
      });
      // Hundarna går aldrig rakt igenom varandra.
      const [a, b] = r.hundar.map((h) => h.f.g.position);
      if (Math.hypot(a.x - b.x, a.z - b.z) < 0.62) fel.push(`${t.toFixed(2)} s: hundarna är ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(2)} m isär`);
    }
    expect(fel).toEqual([]);
  }, 60_000);

  it('hundarna smyger och springer fritt från träden, i lagom fart, och hamnar precis där kapitlet börjar', async () => {
    const varld = await Varld.skapa(HUNDAR, kapitel('bokskogen')!), vy = { film: false, puff: () => {}, rot: new THREE.Group(), uppdatera: [] }, fore = JSON.stringify(varld.hundar), a = new Skogsankomst(varld, vy as never), fel: string[] = [];
    expect(vy.film).toBe(true);
    let forra = varld.hundar.map((h) => ({ ...h }));
    const vander = [0, 0], svang = [0, 0];
    while (!a.slut) {
      a.steg(1 / 60);
      varld.hundar.forEach((h, i) => {
        const fart = Math.hypot(h.x - forra[i].x, h.z - forra[i].z) * 60, r = varld.typer[i].kropp.radie;
        // De går dit nosen pekar, aldrig i sidled, och kroppen skakar inte fram och tillbaka.
        const dv = Math.atan2(Math.sin(h.vinkel - forra[i].vinkel), Math.cos(h.vinkel - forra[i].vinkel));
        if (h.paMarken && fart > 0.4 && ((h.x - forra[i].x) * Math.sin(h.vinkel) + (h.z - forra[i].z) * Math.cos(h.vinkel)) * 60 < fart * 0.7) fel.push(`${a.t.toFixed(2)} s: hund ${i} glider i sidled`);
        if (Math.abs(dv) > 0.003) (dv * svang[i] < 0 && vander[i]++, (svang[i] = dv));
        if (fart > 9) fel.push(`${a.t.toFixed(2)} s: hund ${i} springer ${fart.toFixed(1)} m/s`);
        for (const q of TRAD) if (Math.hypot(h.x - q.x, h.z - q.z) < q.r * 1.3 + r) fel.push(`${a.t.toFixed(2)} s: hund ${i} går in i ett träd`);
        if (Math.hypot(h.x - forra[1 - i].x, h.z - forra[1 - i].z) < 0.62) fel.push(`${a.t.toFixed(2)} s: hundarna går in i varandra`);
      });
      forra = varld.hundar.map((h) => ({ ...h }));
    }
    expect(fel.slice(0, 6)).toEqual([]);
    expect(Math.max(...vander)).toBeLessThan(8);
    a.stang();
    expect(JSON.stringify(varld.hundar)).toBe(fore);
  }, 60_000);

  it('går att hoppa över när som helst, och lämnar inget efter sig', async () => {
    for (const hoppa of [0, 4, 9, 12, 17, 22]) for (const helt of [false, true]) {
      const varld = await Varld.skapa(HUNDAR, kapitel('bokskogen')!), vy = { film: false, puff: () => {}, rot: new THREE.Group(), uppdatera: [] }, fore = JSON.stringify(varld.hundar);
      const r = new Skogsresan(HUNDAR, varld, { varld: vy, skallar: () => {} } as unknown as Vy);
      let t = 0, efter = 0;
      for (; t < hoppa && !r.slut; t += 1 / 30) r.steg(1 / 30, 1600, 900);
      r.hoppa(helt);
      for (; !r.slut && efter < 40; efter += 1 / 30) r.steg(1 / 30, 1600, 900);
      expect(efter, `hoppa efter ${hoppa} s`).toBeLessThan(helt ? 0.1 : 5);
      r.stang();
      expect(JSON.stringify(varld.hundar)).toBe(fore);
      expect([vy.film, vy.rot.children.length, ljusfront.z, ljusfront.skumt]).toEqual([false, 0, -1e9, 0]);
    }
  }, 60_000);

  it('är lagom lång', async () => {
    const varld = await Varld.skapa(HUNDAR, kapitel('bokskogen')!), vy = { film: false, puff: () => {}, rot: new THREE.Group(), uppdatera: [] }, r = new Skogsresan(HUNDAR, varld, { varld: vy, skallar: () => {} } as unknown as Vy);
    let t = 0;
    for (; !r.slut && t < 40; t += 1 / 30) r.steg(1 / 30, 1600, 900);
    expect(t).toBeGreaterThan(18);
    expect(t).toBeLessThan(28);
  }, 60_000);
});
