import * as THREE from 'three';
import { boll, farga, ihop, kantad, pa, sak, slump } from '../former';
import { spela } from '../inspelat';
import { blanda, type Del, klam, nara, type Scen } from './del';
import { F, STEN } from './farg';
import { type G, kaktus, kruka, mjukdjur, obelisk, P, palm, pelare, stenar, tuva } from './form';
import { yta } from './mark';
import { hundstaty } from './statyer';

/**
 * Allt som ligger längs dynerna och bara är till för ögat, så att det finns något nytt att upptäcka hela vägen: en jättehund av sten som sanden har
 * begravt, fallna pelare, krukor och kaktusar. Allt ligger utanför banan. Och rävarna: de små öronen som sticker upp bakom en dyn och dyker ner när någon kommer.
 */
const sag = (z: number) => (z > -50 ? 0 : z > -96 ? 1 : 2);
function vaxter({ fast }: Scen) {
  const pynt = fast.pynt;
  for (let i = 0; i < 46; i++) {
    const z = 4 - i * 6.9 - slump(i, 21) * 2.6, s = i % 2 ? 1 : -1, x = s * (15.6 + slump(i, 23) * 5.4), y = yta(x, z) - 0.08, vad = Math.floor(slump(i, 25) * 6);
    // I grottan syns inga dyner, och runt oasen är det fullt redan.
    if ((z < -92 && z > -184) || (z < -184 && z > -252)) continue;
    if (vad === 0) pynt.lagg(kaktus(1.3 + slump(i, 1) * 0.9, i), x, y, z, i);
    else if (vad === 1) pynt.lagg(kruka(0.42, 1, [F.korall, F.lapisljus, F.turkos][i % 3], F.vit, (['tand', 'prick', 'vag'] as const)[i % 3]), x, y - 0.16, z, [0.5 * s, i, 0.9 * s]);
    else if (vad === 2) pynt.lagg(pelare(2.5 + slump(i, 2) * 1.6, 0.52, i), x, y - 0.5, z, [0.12, i, 0.16 * s]);
    else if (vad === 3 && sag(z) !== 1) { const p = palm(3.4 + slump(i, 8) * 2, -s * 0.8, i); pynt.lagg(p.stam, x, y, z).lagg(p.blad, x, y, z); }
    else pynt.lagg(tuva(0.36, 0.8, 7, ['#b98a4a', '#e3b968'], i), x, y, z, i);
    pynt.lagg(stenar(2 + (i % 2), 0.3 + slump(i, 3) * 0.22, i, [STEN.ljus, STEN.mork]), x + s * 1.3, yta(x + s * 1.3, z - 1.2) - 0.1, z - 1.2, i);
  }
  // Vid starten: en hund av sten, stor som ett hus. Bara huvudet och tassarna är kvar ovanför sanden.
  fast.sten.lagg(hundstaty('stor', { mark: F.turkos, steg: 0.12 }), -19.4, yta(-19.4, -9) - 3.5, -9, [0.1, 0.72, -0.1], 3.1);
  fast.sten.lagg(obelisk(6.4, 0.72, 3), 19.8, yta(19.8, -22) - 1.4, -22, [0.1, 0.4, -0.34]);
  fast.sten.lagg(hundstaty('liten', { mark: F.korall, steg: 0.15 }), 18.6, yta(18.6, -262) - 1.7, -262, [0.05, -0.75, 0.13], 2.2);
}

/** En ökenräv, från halsen och upp. Öronen är störst. Origo är där halsen kommer upp ur sanden. */
function rav(): { huvud: G; ora: G } {
  const pals = (_x: number, y: number, z: number) => (y < 0.4 || z > 0.3 ? '#fff1d8' : '#f0b878');
  const huvud = mjukdjur([[[0, -0.2, -0.05], [0, 0.3, 0], 0.25, 0.2, 0.1], [[0, 0.5, 0], [0.12, 0.47, 0.06], 0.27, 0.22, 0.1], [[0, 0.42, 0.2], [0, 0.38, 0.43], 0.14, 0.055, 0.1]], 0.075, pals);
  const ut = [kantad(huvud), kantad(pa(boll(0.055, '#2a1d22', 9), 0, 0.4, 0.5), 0.3)];
  for (const s of [-1, 1]) ut.push(kantad(pa(boll(0.062, '#2a1d22', 10), s * 0.13, 0.53, 0.235), 0.2), kantad(pa(boll(0.02, '#ffffff', 6), s * 0.12 + 0.015, 0.555, 0.29), 0));
  const ora = ihop([
    kantad(pa(farga(new THREE.ConeGeometry(0.2, 0.68, 12), '#f0b878'), 0, 0.3, 0, [0, 0, 0], [1, 1, 0.45]), 0.7),
    kantad(pa(farga(new THREE.ConeGeometry(0.13, 0.5, 10), '#ffd9c2'), 0, 0.26, 0.05, [0, 0, 0], [1, 1, 0.4]), 0),
  ]);
  return { huvud: ihop(ut), ora };
}
/** Var rävarna bor. Den sista sitter vid grottans utgång: det var dess ögon man såg där inne. */
const RAVAR: [x: number, z: number, nyfiken: number][] = [[15.2, -12, 6], [-15.4, -64, 7], [-9.2, -180.6, 4.2], [15.3, -238, 6], [-15.6, -296, 6.5]];
export function pynt(s: Scen): Del {
  const { vy } = s, H = vy.v.hundar, form = rav();
  vaxter(s);
  const djur = RAVAR.map(([x, z, r], i) => {
    const g = new THREE.Group(), huvud = new THREE.Group(), y = yta(x, z), oron = [-1, 1].map((k) => { const o = new THREE.Group(); o.position.set(k * 0.15, 0.64, -0.03); o.rotation.z = -k * 0.42; o.add(sak(form.ora, 0.035)); huvud.add(o); return o; });
    huvud.add(sak(form.huvud, 0.04));
    g.position.set(x, y, z);
    g.add(huvud);
    // Den lilla högen som den tittar upp ur.
    g.add(sak(kantad(pa(farga(new THREE.SphereGeometry(1, 20, 8, 0, P * 2, 0, P / 2), (_x, h) => (h > 0.5 ? '#f3c98d' : '#dba86c')), 0, -0.12, 0.05, [0, 0, 0], [0.78, 0.3, 0.6]), 0.3), 0.04));
    vy.rot.add(g);
    vy.bitar.push({ g, z, d: 2 });
    return { g, huvud, oron, x, y, z, r, upp: 0.8, nere: 0, blink: i * 1.7, vrid: 0, lyss: 0 };
  });
  return {
    handelse(_vy, h) {
      if (h.typ === 'skall') for (const d of djur) if (Math.hypot(h.x - d.x, h.z - d.z) < 11) d.nere = 1.5;
    },
    rita(_bild, t, dt) {
      for (const d of djur) {
        if (!nara(vy, d.z, d.z)) continue;
        const n = H.map((h) => Math.hypot(h.x - d.x, h.z - d.z)), a = H[n[0] < n[1] ? 0 : 1], av = Math.min(...n);
        // Kommer någon för nära dyker den ner, och kikar sedan upp igen med öronen först.
        if (av < d.r && d.nere <= 0) { d.nere = 1.2; if (d.upp > 0.6) spela('tass-sand', { styrka: 0.24, fart: 1.4 }); }
        d.nere = av < d.r ? Math.max(d.nere, 0.4) : d.nere - dt;
        const mal = d.nere > 0 ? 0 : 1;
        d.upp = blanda(d.upp, mal, 1 - Math.exp(-dt * (mal ? 2.2 : 16)));
        const vrid = Math.max(-1.3, Math.min(1.3, Math.atan2(a.x - d.x, a.z - d.z)));
        d.vrid = blanda(d.vrid, vrid, 1 - Math.exp(-dt * 6));
        d.huvud.position.y = -1.42 + 1.42 * d.upp;
        d.huvud.rotation.set(0.06 + Math.sin(t * 1.3 + d.x) * 0.03, d.vrid, Math.sin(t * 0.7 + d.z) * 0.12);
        // Ett öra i taget vrider sig mot det som låter.
        d.oron.forEach((o, i) => { const ryck = klam(Math.sin(t * 0.9 + d.blink + i * 2.4) * 8 - 7); o.rotation.set(-0.1 + ryck * 0.3, (i ? 1 : -1) * (0.25 + ryck * 0.5), (i ? -1 : 1) * (0.36 + 0.5 * (1 - d.upp))); });
        d.huvud.visible = d.upp > 0.03;
      }
    },
  };
}
