import * as THREE from 'three';
import { iSkogen } from '../regler/skogen';
import { SKOGEN } from '../varldar/bokskogen';
import { FRUKTFARG } from './fruktvy';
import { boll, cyl, ihop, pa, sak, utanSkugga } from './former';
import { tassmarke } from './ringar';
import { lysmalat, type Sken } from './skogsljus';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

/** Lysbäret i bild: skenet runt bäret, frökronan som bär den som svävar och tassen där vännen ska stå. */
const P = Math.PI, VEM = ['skall', 'klibb'] as const;
/** Ett skaft med en krona av fjun, som på ett maskrosfrö. Den fäster i ryggen. */
const fro = () => ihop([pa(cyl(0.018, 0.03, 1, '#e9ffe6', 6), 0, 0.5, 0), ...Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * 2 * P, inre = i % 2, r = inre ? 0.36 : 0.62, h = inre ? 0.4 : 0.24, l = Math.hypot(r, h);
  return [pa(cyl(0.01, 0.014, l, '#fff6ff', 4).translate(0, l / 2, 0).rotateX(Math.atan2(r, h)).rotateY(a), 0, 1, 0), pa(boll(0.075, inre ? '#ffe3ff' : '#ffffff', 7), Math.sin(a) * r, 1 + h, Math.cos(a) * r)];
}).flat()]);

export function lysbaret(vy: Varldsvy, ljus: Sken) {
  const { bar } = iSkogen(vy.v), f = vy.v.frukt.lista[SKOGEN.bar.frukt], farg = FRUKTFARG.lysbar, barljus = ljus.ny({ x: f.x, y: 0.95, z: f.z, golv: 0, r: 2.2, gloria: 1.25, bak: true, farg, lampa: 2 });
  const kronor = VEM.map((_, i) => {
    const g = utanSkugga(sak(fro(), 0.02)), q = ljus.ny({ x: 0, y: 0, z: 0, golv: 0, r: 2, gloria: 1.5, bak: true, farg, lampa: 2 });
    vy.lagg(g, 0, 0, 0).visible = false;
    return { g, q, ut: 0, i };
  });
  // Tassen och knappen under svampen som ska väckas, i vännens färg.
  const tassar = VEM.map((vem) => { const t = vy.lagg(new THREE.Mesh(tassmarke(vem, 1.5), lysmalat), 0, 0.04, 0); t.visible = false; return t; }), knapp = new Handlingsknapp('skall', 0.7), sk = vy.v.med('skall');
  vy.lagg(knapp.g, 0, 1.9, 0);
  vy.uppdatera.push((t, dt) => {
    const { hundar, typer, frukt } = vy.v, van = bar.svavar;
    barljus.styrka = 0.55 * frukt.mogen[SKOGEN.bar.frukt] ** 3 * (0.94 + 0.06 * Math.sin(t * 2.2));
    for (const k of kronor) {
      const h = hundar[k.i], kvar = bar.latt(k.i as 0 | 1), kropp = typer[k.i].kropp;
      // De sista sekunderna krymper kronan i tre steg.
      const mal = kvar <= 0 ? 0 : kvar < 0.8 ? 0.4 : kvar < 1.6 ? 0.62 : kvar < 2.4 ? 0.8 : 1;
      k.ut += (mal - k.ut) * Math.min(1, dt * 9);
      k.g.visible = k.ut > 0.03;
      k.q.styrka = 0.5 * k.ut;
      if (!k.g.visible) continue;
      const s = k.ut * kropp.hojd * 1.15, svaj = Math.sin(t * 2.6 + k.i) * 0.09;
      k.g.position.set(h.x, h.y + kropp.hojd * 0.72, h.z);
      k.g.rotation.set(-h.vz * 0.035 + svaj, t * 0.5, h.vx * 0.035 + svaj * 0.6);
      // I luften fäller kronan ut sig, och på marken är den halvt ihopfälld.
      const bredd = h.paMarken ? 0.62 : 1.12;
      k.g.scale.set(s * bredd, s, s * bredd);
      Object.assign(k.q, { x: h.x, y: h.y + kropp.hojd * 1.5, z: h.z, golv: h.y > 1 ? undefined : 0 });
    }
    const k = van === null ? null : bar.tur(van);
    tassar.forEach((g, i) => {
      if (!(g.visible = !!k && i !== van)) return;
      g.position.set(k!.h.x, 0.04, k!.h.z + 1.1);
      g.scale.setScalar(1 + 0.05 * Math.sin(t * 5));
    });
    if (k) knapp.g.position.set(k.h.x, 1.5, k.h.z + 1.1);
    knapp.rita(t, dt, !!k && van !== sk && k.kvar < 1.2, !!k && Math.hypot(hundar[sk].x - k.h.x, hundar[sk].z - k.h.z) < 4);
  });
}
