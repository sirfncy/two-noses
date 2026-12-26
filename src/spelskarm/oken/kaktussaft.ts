import * as THREE from 'three';
import { INST } from '../../installningar';
import { OKEN } from '../../varldar/oknen';
import { boll, cyl, farga, ihop, kantad, pa, prick, ror, slump, svarv } from '../former';
import { Samling } from '../kontor/samling';
import { VEMFARG } from '../ringar';
import { darr, klam, nara, Tassplats, type Del, type Scen } from './del';
import { P, tona, type G, type V3 } from './form';
import { Korn } from './korn';
import { Kraftglans } from './krafter';

/** Kaktussaften i bild: den blå flaskan som nyser, den gula kudden som den stora trampar på, saften i luften och glansen på den som har fått den på sig. */
const { sin, cos } = Math, D = OKEN.saft, SAFT = '#9dff6a', LJUS = '#e9ffc4', GRON = ['#3f9d63', '#7fd384'] as const, BLA = VEMFARG.skall, GUL = VEMFARG.klibb;
const taggar = (n: number, plats: (a: number, k: number) => V3, r = 0.03): G[] => Array.from({ length: n }, (_, i) => { const p = plats((i * 2.4) % (P * 2), i / n); return kantad(pa(boll(r, '#fffbe8', 6), ...p), 0.25); });

/** Flaskan: en rund mage, en lång hals och ett blått band. Blomman sitter för sig, så att den kan nysa. */
const flaska = (): G => {
  const prof: [number, number][] = [[0.01, 0], [0.5, 0], [0.64, 0.18], [0.72, 0.62], [0.62, 1.1], [0.4, 1.46], [0.3, 1.74], [0.29, 2.1], [0.34, 2.24], [0.01, 2.3]];
  return ihop([
    kantad(svarv(prof, tona(GRON[0], GRON[1], 0, 2), 28)),
    ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * P * 2; return kantad(ror(prof.slice(1, -1).map(([r, y]): V3 => [sin(a) * (r + 0.015), y, cos(a) * (r + 0.015)]), 0.04, '#b7eb9a', 16, 5), 0.25); }),
    kantad(svarv([[0.425, 1.34], [0.47, 1.36], [0.4, 1.56], [0.35, 1.56]], BLA, 26), 0.7), ...taggar(16, (a, k) => { const y = 0.3 + k * 0.85, r = 0.74 - 0.22 * k * k; return [sin(a) * r, y, cos(a) * r]; }),
    // En liten arm som den stöder i sidan.
    kantad(ror([[-0.55, 0.75, 0], [-0.95, 0.72, 0.05], [-1.02, 1.05, 0.05], [-0.98, 1.24, 0.05]], 0.15, GRON[1], 14, 9)), kantad(pa(boll(0.17, '#8fc3ff', 10), -0.98, 1.3, 0.05), 0.6),
  ]);
};
/** Den blå blomman, som en tratt. Den tittar åt +x och har fästet i origo. */
const blomma = (): G => ihop([
  kantad(pa(svarv([[0.16, 0], [0.2, 0.16], [0.3, 0.42], [0.5, 0.62], [0.47, 0.64], [0.24, 0.5], [0.01, 0.4]], (_x, y) => (y > 0.5 ? '#bfe0ff' : BLA), 22), 0, 0, 0, [0, 0, -P / 2])),
  ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * P * 2; return kantad(pa(farga(new THREE.SphereGeometry(0.24, 10, 8), tona('#4f9cf2', '#cfe6ff', -0.2, 0.22)), 0.56, sin(a) * 0.46, cos(a) * 0.46, [-a, 0, 0], [0.4, 0.72, 1.05]), 0.6); }),
  kantad(pa(boll(0.16, SAFT, 12), 0.4, 0, 0), 0.4),
]);
/** Kudden: platt och rund med djupa veck, en gul kant och en pip mot vännen. Den är 1 hög, och bilden trycker ihop den. */
const kudde = (): G => ihop([
  ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * P * 2; return kantad(pa(farga(new THREE.SphereGeometry(0.5, 14, 10), tona(GRON[0], '#93dc86', -0.4, 0.45)), sin(a) * 0.62, 0.42, cos(a) * 0.62, [0, a, 0], [0.52, 0.86, 1.02])); }),
  kantad(pa(boll(0.5, '#a8e59a', 16), 0, 0.5, 0, [0, 0, 0], [1, 0.62, 1])), kantad(pa(svarv([[1.12, 0], [1.3, 0.03], [1.34, 0.13], [1.24, 0.22], [1.08, 0.2]], GUL, 40), 0, 0, 0)),
  ...Array.from({ length: 12 }, (_, i) => { const a = ((i + 0.5) / 12) * P * 2; return kantad(prick(new THREE.Vector3(sin(a) * 1.31, 0.13, cos(a) * 1.31), new THREE.Vector3(sin(a), 0.35, cos(a)).normalize(), 0.06, '#fff6da'), 0.2); }),
  ...taggar(22, (a, k) => { const r = 0.25 + 0.75 * k; return [sin(a) * r, 0.88 - 0.42 * k * k, cos(a) * r]; }),
  kantad(pa(cyl(0.11, 0.2, 0.42, GUL, 14), -1.28, 0.42, 0, [0, 0, 0.9])), kantad(pa(cyl(0.16, 0.13, 0.12, '#ffe08a', 14), -1.45, 0.56, 0, [0, 0, 0.9]), 0.6),
]);

export function kaktussaft({ vy, o, liten, stor }: Scen): Del {
  const q = o.saft, H = vy.v.hundar, form = new Samling(0.045), v3 = new THREE.Vector3();
  const par = D.par.map((d, n) => {
    const f = form.lagg(vy, flaska(), d.flaska[0], 0, d.flaska[1]), b = form.lagg(vy, blomma(), 0, 0, 0), k = form.lagg(vy, kudde(), d.kudde[0], 0, d.kudde[1]);
    f.rotation.y = n * 0.4;
    return { d, f, b, k, nos: 9, slog: 9 };
  });
  const klickar = Array.from({ length: 5 }, () => form.lagg(vy, [kantad(farga(new THREE.SphereGeometry(0.34, 14, 10), tona('#5fd84a', '#d6ff9e', -0.3, 0.3))), kantad(pa(boll(0.07, '#ffffff', 7), 0.12, 0.17, 0.2), 0)], 0, -5, 0));
  form.bygg(vy, (D.port + D.par[1].kudde[1]) / 2, 26);
  const korn = new Korn(5 * 6 + 4 + 26), glans = [new Kraftglans(vy, SAFT, LJUS, 0.78), new Kraftglans(vy, SAFT, LJUS, 1.02)];
  vy.rot.add(korn.g);
  const tass = { bla: new Tassplats(vy, 'skall', -D.par[0].kudde[0], 0.02, D.par[0].kudde[1], 'klick', 1.05), start: [new Tassplats(vy, 'skall', -D.spar, 0.02, D.borjan + 0.9), new Tassplats(vy, 'klibb', D.spar, 0.02, D.borjan + 0.9)] };
  const stank = Array.from({ length: 26 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 9 }));
  let nasta = 0;
  const plask = (x: number, y: number, z: number, n: number, kraft: number) => { for (let i = 0; i < n; i++) { const s = stank[nasta++ % 26], a = i * 2.4; s.p.set(x, y, z); s.v.set(cos(a) * kraft * (0.4 + slump(nasta, 1)), kraft * (0.6 + slump(nasta, 2)), sin(a) * kraft * (0.4 + slump(nasta, 3))); s.t = 0; } };

  return {
    rita(bild, t, dt) {
      const syns = !!nara(vy, D.port, D.slut, 24, 10), M = o.sol.mork;
      ([[liten, 0], [stor, 1]] as const).forEach(([i, n]) => {
        const kvar = q.kvar[i], h = H[i], gar = klam(Math.hypot(h.vx, h.vz) / 5);
        if (kvar > 0) bild.hundar[i].hallning = { ...bild.hundar[i].hallning, ...(h.paMarken && gar > 0.2 ? { fart: 2 * gar } : {}), bar: true };
        glans[n].rita(bild.hundar[i], h, q.styrka(i), kvar / q.hel[i], t, dt);
      });
      korn.g.visible = syns;
      if (!syns) return;
      par.forEach(({ d, f, b, k }, n) => {
        const p = par[n], redo = q.flaska[n] <= 0, [fx, fz] = d.flaska, van = H[liten], ser = Math.hypot(van.x - fx, van.z - fz) < INST.forma.radie, full = redo ? 1 : klam(1 - q.flaska[n] / INST.oken.saft.fyller);
        p.nos += dt;
        p.slog += dt;
        // Den andas in, och nyser så att hela kaktusen svänger.
        const slag = darr(p.nos, 15, 4.5), and = redo ? sin(t * 2.2 + n) * 0.03 + (ser ? Math.max(0, sin(t * 5)) * 0.05 : 0) : -0.08 * (1 - full);
        f.scale.set(1 + and, 1 + and * 0.5 - slag * 0.05, 1 + and);
        f.rotation.z = -0.05 - slag * 0.12;
        v3.set(0.12, 2.24 * f.scale.y, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), f.rotation.z);
        b.position.set(fx + v3.x, v3.y, fz + v3.z);
        b.rotation.set(0, -0.22, 0.32 - slag * 0.5 + (ser && redo ? sin(t * 5) * 0.06 : 0));
        b.scale.setScalar((0.72 + 0.28 * full) * (1 + slag * 0.14));
        // Kudden: platt under den stora, och sväller upp igen.
        const tr = q.tryckt[n], h = 0.46 * (1 - 0.62 * tr) * (0.7 + 0.3 * klam(1 - q.kudde[n] / INST.oken.saft.fyller)) + darr(p.slog, 17, 6) * 0.05;
        k.scale.set(1 + tr * 0.09, h, 1 + tr * 0.09);
        // I mörkret lyser saften i dem.
        korn.satt(30 + n * 2, b.position.x + 0.42, b.position.y + 0.12, b.position.z, 0.75 + 0.1 * sin(t * 3), SAFT, (0.22 + 0.6 * M) * full);
        korn.satt(31 + n * 2, d.kudde[0], 0.4, d.kudde[1], 1.5, GUL, 0.5 * M);
      });
      klickar.forEach((m, n) => {
        const s = q.klickar[n];
        m.visible = !!s;
        for (let j = 0; j < 6; j++) {
          if (!s) { korn.satt(n * 6 + j, 0, -9, 0, 0.1, SAFT, 0); continue; }
          const f = klam(s.t - j * 0.05), x = s.fran[0] + (s.till[0] - s.fran[0]) * f, y = s.fran[1] + (s.till[1] - s.fran[1]) * f + sin(f * P) * (s.tid > 0.4 ? 2.3 : 1.1), z = s.fran[2] + (s.till[2] - s.fran[2]) * f;
          if (!j) {
            // Den sväller ut ur pipen, och krymper när den träffar pälsen och stänker.
            const stor = Math.max(0.05, klam(s.t * s.tid / 0.07, 0.25, 1) * klam((1 - s.t) * s.tid / 0.05));
            m.position.set(x, y, z);
            m.scale.set(1 + sin(t * 26) * 0.12, 1 - sin(t * 26) * 0.12, 1).multiplyScalar(stor);
          }
          korn.satt(n * 6 + j, x, y, z, 0.95 - j * 0.12, SAFT, 0.95 - j * 0.15);
        }
      });
      stank.forEach((s, i) => { s.t += dt; if (s.t < 0.6) (s.v.y -= 14 * dt), s.p.addScaledVector(s.v, dt); korn.satt(34 + i, s.p.x, Math.max(0.05, s.p.y), s.p.z, 0.16, LJUS, s.t < 0.6 ? 1 - s.t / 0.6 : 0); });
      korn.klart();
      // Var man står, och var man springer ifrån när båda har fått.
      const inne = H.every((h) => q.vidPorten(h)), bada = q.kvar[0] > 0 && q.kvar[1] > 0, vid = Math.hypot(H[liten].x - par[0].d.flaska[0], H[liten].z - par[0].d.flaska[1]) < INST.forma.radie;
      tass.bla.rita(t, dt, inne && q.kvar[stor] <= 0, vid);
      tass.start.forEach((p) => p.rita(t, dt, inne && bada));
    },
    handelse(_v, h) {
      const p = par[h.nr ?? 0];
      if (h.typ === 'oken:nyser') (p.nos = 0), vy.puff(h.x + 1, h.y, h.z, '#e8ffd0', 7, 3);
      if (h.typ === 'oken:kudde') (p.slog = 0), vy.puff(h.x, 0.3, h.z, '#ffe6ae', 5, 2.4);
      if (h.typ === 'oken:saft') plask(h.x, h.y + 0.3, h.z, 14, 4);
      if (h.typ === 'oken:saftplask') plask(h.x, 0.1, h.z, 9, 3);
      if (h.typ === 'oken:saftslut') vy.puff(h.x, h.y, h.z, '#dfeecb', 5, 1.6);
    },
  };
}
