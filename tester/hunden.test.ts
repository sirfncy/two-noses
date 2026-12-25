import { expect, test } from 'vitest';
import * as THREE from 'three';
import { HUNDAR } from '../src/karaktarer';
import { Varld } from '../src/regler/varld';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
// Ringen under hunden målas på en duk, som inte heller finns.
globalThis.document ??= { addEventListener: () => {}, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) } as unknown as Document;
const { Hund } = await import('../src/spelskarm/hund');
const { balte } = await import('../src/spelskarm/repvy');

test('det ett kapitel sätter på hundarna tas av när kapitlet är slut', () => {
  const scen = new THREE.Scene(), delar = (h: InstanceType<typeof Hund>) => { let n = 0; h.f.g.traverse(() => n++); return n; };
  for (const [i, k] of HUNDAR.entries()) {
    const h = new Hund(scen, k, i), fore = delar(h), { m } = balte(h), mossa = new THREE.Group();
    h.f.huvud.add(mossa);
    h.hallning = { ligger: 1 };
    expect(delar(h)).toBeGreaterThan(fore);
    h.klaAv();
    expect(delar(h)).toBe(fore);
    expect([m.parent, mossa.parent, h.hallning]).toEqual([null, null, {}]);
  }
});

test('den som klättrar håller om stammen med alla fyra tassarna, och kroppen är utanför barken', async () => {
  const v = await Varld.skapa(HUNDAR), scen = new THREE.Scene(), dt = 1 / 60;
  for (const [i, k] of HUNDAR.entries()) for (const famn of [0.6, 0.84, 2.1]) {
    const h = new Hund(scen, k, i), lage = { ...v.hundar[i], x: 0, z: 0, vx: 0, vz: 0, vy: 0, vinkel: 0, snurr: 0, klattrar: 1, famn };
    // Stammens mitt ligger rakt fram. Väggen är en halv kroppshöjd framför hunden.
    const mitt = k.kropp.hojd / 2 + famn, langst = [0, 0], tag = [0, 0, 0, 0];
    let narmast = Infinity;
    for (let n = 0; n < 240; n++) {
      const y = 1 + (n / 60) * 1.9;
      h.rita({ ...lage, y: y - 1.9 * dt }, { ...lage, y }, 1, n * dt, dt, 0, null, null);
      if (n < 60) continue;
      h.f.g.updateMatrixWorld(true);
      h.f.ben.forEach(({ m }, b) => {
        const tass = m.localToWorld(new THREE.Vector3(0, -(m.userData.y as number) - 0.02, 0)), ut = Math.hypot(tass.x, tass.z - mitt) - famn;
        langst[0] = Math.min(langst[0], ut);
        langst[1] = Math.max(langst[1], ut);
        if (Math.abs(ut) < 0.05) tag[b]++;
      });
      // Magen och bringan, alltså det som sitter fast i kroppen utom benen, huvudet och svansen.
      if (n % 6 === 0) h.f.kropp.children.filter((m): m is THREE.Mesh => m instanceof THREE.Mesh && m !== h.f.svans).forEach((m) => {
        const p = m.geometry.getAttribute('position');
        for (let j = 0; j < p.count; j += 7) { const q = m.localToWorld(new THREE.Vector3().fromBufferAttribute(p, j)); narmast = Math.min(narmast, Math.hypot(q.x, q.z - mitt) - famn); }
      });
    }
    const vem = `${k.id}, famn ${famn}: tassarna ${langst.map((q) => q.toFixed(2))}, tag ${tag}, kroppen ${narmast.toFixed(2)}`;
    expect(langst[0], vem).toBeGreaterThan(-0.12);
    expect(langst[1], vem).toBeLessThan(0.3);
    expect(Math.min(...tag), vem).toBeGreaterThan(60);
    expect(narmast, vem).toBeGreaterThan(-0.06);
  }
});

test('den som landar trycks ihop på några bilder, inte på en enda', async () => {
  const v = await Varld.skapa(HUNDAR), scen = new THREE.Scene(), dt = 1 / 60;
  for (const [i, k] of HUNDAR.entries()) {
    const h = new Hund(scen, k, i), lage = { ...v.hundar[i], x: 0, z: 0, vx: 0, vz: 0, vinkel: 0 }, hojd: number[] = [];
    for (let n = 0; n < 40; n++) {
      const luft = n < 20, y = luft ? (20 - n) * 0.2 : 0, nu = { ...lage, y, vy: luft ? -12 : 0, paMarken: !luft };
      h.rita({ ...nu, y: luft ? y + 0.2 : 0 }, nu, 1, n * dt, dt, 0, null, null);
      hojd.push(h.f.g.scale.y);
    }
    const steg = hojd.slice(1).map((q, n) => Math.abs(q - hojd[n]));
    expect(Math.min(...hojd), `${k.id} trycks ihop`).toBeLessThan(0.92);
    expect(Math.max(...steg), `${k.id}, största ändringen på en bild`).toBeLessThan(0.2);
  }
});
