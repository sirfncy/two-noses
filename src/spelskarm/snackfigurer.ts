import * as THREE from 'three';
import type { Kittlig, Rymling, Snacka } from '../regler/snackorna';
import type { Bubblor } from './bubblor';
import { boll, malat, pa, sak } from './former';
import { ihav, samman } from './havsfarg';
import type { Sandmoln } from './sandmoln';
import { Handlingsknapp } from './symbol';
import { kudden, ogonform, ogonlock, skalhalva } from './skalform';
import { tassmarke } from './ringar';
import { Krokmarken } from './vagvisare';
import type { Varldsvy } from './varldsvy';

/**
 * Snäckorna som är någon: den kittliga, som skrattar så att den gapar, och rymlingen, som klappar i väg med skalen. Gapet är munnen, och ögonen sitter på locket.
 * Reglerna säger var de är och hur mycket de gapar. Här skrattar, flämtar och blinkar de.
 */
type G = THREE.BufferGeometry;
const P = Math.PI, { sin, cos, abs } = Math, VEM = ['skall', 'klibb'] as const;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
interface Utseende { r: number; upp: number; ner: number; rafflor: number; djup: number; skal: (f: number, rho: number) => string; hud: [ljus: string, mork: string]; iris: string; oga: { r: number; x: number; z: number; y: number }; mun: [string, string, string]; extra?: G[] }

class Snackfigur {
  readonly g = new THREE.Group();
  private lock = new THREE.Group();
  private ogonlock: THREE.Object3D;
  /** Hur högt gångjärnet sitter. */
  readonly hojd: number;
  private blund = 0.6;
  private blink = 2;
  constructor(vy: Varldsvy, private u: Utseende, z: number) {
    const { r, oga: o } = u;
    this.hojd = u.ner * 0.86;
    const ogon = [-1, 1].flatMap((s) => ogonform(o.r, u.iris).map((g) => pa(g, s * o.x, o.y, o.z, [-0.12, s * 0.1, 0])));
    // Ögonen sitter på två runda knölar, så att de växer ut ur skalet.
    const knolar = [-1, 1].map((s) => pa(boll(o.r * 1.16, u.hud[1], 14), s * o.x, o.y - o.r * 0.22, o.z - o.r * 0.34));
    const upp = ihav(sak(samman([skalhalva(r, 1, u.upp, u.rafflor, u.djup, u.skal, u.mun[0], [30, 8]), ...knolar, ...ogon, ...(u.extra ?? [])]), 0.036), 0.036);
    const ner = ihav(sak(samman([skalhalva(r, -1, u.ner, u.rafflor, u.djup * 0.8, u.skal, u.mun[0], [30, 8]), kudden(u.mun[1], u.mun[2]).scale(r, r, r)]), 0.036), 0.036);
    const lock = ihav(sak(samman([-1, 1].map((s) => pa(ogonlock(o.r, u.hud[0], u.hud[1]), s * o.x, 0, 0))), 0.03), 0.03);
    lock.position.set(0, o.y, o.z);
    this.ogonlock = lock;
    this.lock.add(upp, lock);
    this.lock.position.set(0, this.hojd, -r);
    ner.position.set(0, this.hojd, -r);
    this.g.add(ner, this.lock);
    this.g.rotation.order = 'YXZ';
    // Den flyttar sig själv. Vyn behöver bara veta var längs vägen den är.
    vy.lagg(this.g, 0, 0, 0);
    vy.bitar[vy.bitar.length - 1].z = z;
  }
  /** Mitt i munnen, där pärlan ligger, i världen. */
  munnen(ut: THREE.Vector3) {
    return this.g.localToWorld(ut.set(0, this.hojd + 0.3 * this.u.r, 0.12 * this.u.r));
  }
  /** Kanten på det övre skalet, på den sida där hunden står. Där tar svansen tag. */
  kanten(ut: THREE.Vector3, h: { x: number; z: number }) {
    const { x, z } = this.g.position, d = Math.hypot(h.x - x, h.z - z) || 1, r = this.u.r * 0.92;
    return ut.set(x + ((h.x - x) / d) * r, this.g.position.y + this.hojd + 0.12, z + ((h.z - z) / d) * r);
  }
  /** gap är hur öppen munnen är, och blund hur stängda ögonen är, 0 till 1. Den blinkar själv då och då. */
  stall(t: number, dt: number, gap: number, blund: number) {
    this.lock.rotation.x = -gap * 1.1;
    if ((this.blink -= dt) < -0.13) this.blink = 1.6 + abs(sin(t * 7.3)) * 2.6;
    this.blund += ((this.blink < 0 ? 1 : blund) - this.blund) * Math.min(1, dt * 16);
    // Locket fälls bakåt när munnen öppnas. Ögonen tittar ändå framåt, för ögonlocken följer med.
    this.ogonlock.rotation.x = 0.4 - 2.35 * (1 - this.blund);
  }
}

/** Rosa hjärtmussla, bukig och räfflad. */
const HJARTA: Utseende = {
  r: 0.78, upp: 0.78, ner: 0.52, rafflor: 14, djup: 0.075, skal: (f, rho) => (rho < 0.1 ? '#c25f86' : cos(f * 14) > 0.2 ? (Math.floor(rho * 6) % 3 === 1 ? '#ffe6e6' : '#ffb7cb') : '#e5799f'),
  hud: ['#ffc2d2', '#e5799f'], iris: '#5fb8e8', oga: { r: 0.2, x: 0.26, z: 1.02, y: 0.66 }, mun: ['#f2809a', '#ff9db0', '#ffb9c4'],
};
/** Lila kammussla, platt som en solfjäder, med två öron vid gångjärnet. */
const KAM: Utseende = {
  r: 0.7, upp: 0.4, ner: 0.24, rafflor: 10, djup: 0.07, skal: (f, rho) => (rho < 0.14 ? '#7a56b8' : cos(f * 10) > 0.3 ? (Math.floor(rho * 5) % 2 ? '#e9dcff' : '#c9a8f7') : '#9a72dc'),
  hud: ['#d3b8fa', '#8f68d2'], iris: '#ffb03b', oga: { r: 0.19, x: 0.25, z: 0.98, y: 0.4 }, mun: ['#f3b6d6', '#ffc3dd', '#ffd9ea'],
  extra: [-1, 1].map((s) => pa(boll(0.2, '#9a72dc', 10), s * 0.24, 0.07, 0.1, [0, s * 0.35, s * 0.25], [1.2, 0.42, 0.9])),
};
const sidan = (h: { x: number; z: number }, q: Snacka) => Math.atan2(h.x - q.x, h.z - q.z);

/** Den kittliga: slangen under hakan. Den fnissar för varje drag, lite högre varje gång, och till sist gapskrattar den. */
export function kittligen(vy: Varldsvy, q: Kittlig, bubblor: Bubblor) {
  const fig = new Snackfigur(vy, HJARTA, q.z), marken = new Krokmarken(vy, q.krok, 'sag', (i) => q.tur === i), mun = new THREE.Vector3();
  let gap = q.tagen ? 0.2 : 0, sett = q.drag, fniss = 0, blund = 1, lut = 0;
  vy.uppdatera.push((t, dt) => {
    marken.rita(t, dt, !q.tagen && q.skrattar < 0);
    const { g } = fig;
    if (!g.visible) return;
    const gapskratt = q.skrattar >= 0 && !q.tagen;
    if (q.drag !== sett) {
      sett = q.drag;
      fniss = 1;
      fig.munnen(mun);
      bubblor.moln(mun.x, mun.y + 0.2, mun.z + 0.3, 3 + q.drag, 0.09 + q.drag * 0.012, 0.9);
    }
    fniss = Math.max(gapskratt ? 1 : q.tagen ? 0.16 * Math.max(0, sin(t * 0.9)) : 0, fniss - dt * 1.5);
    if (gapskratt && Math.random() < dt * 26) fig.munnen(mun), bubblor.ny(mun.x, mun.y + 0.3, mun.z + 0.4, 0.06 + Math.random() * 0.12, 0.9, 1.4);
    // Den sover med munnen stängd och andas. Skrattet får locket att klappra.
    const skak = sin(t * 27) * fniss, mal = (q.tagen ? 0.14 : q.glipa) + 0.03 * (1 + sin(t * 1.4)) + abs(sin(t * 13.5)) * fniss * (gapskratt ? 0.3 : 0.2);
    gap += (mal - gap) * Math.min(1, dt * 18);
    // Slangen drar den lite åt sidan.
    const drar = q.tur >= 0 ? Math.sign(vy.v.hundar[q.tur as 0 | 1].x - q.x) : 0;
    lut += (drar * 0.09 - lut) * Math.min(1, dt * 7);
    g.position.set(q.x, q.p.y + abs(sin(t * 13.5)) * 0.07 * fniss, q.z);
    g.rotation.set(-0.1 * fniss, q.vrid + lut + skak * 0.03, -lut * 0.7 + skak * 0.045);
    g.scale.set(1 + 0.03 * skak, 1 - 0.03 * skak, 1);
    // Halvt sovande tills någon kittlar den. När den skrattar kniper den ihop ögonen.
    blund += ((fniss > 0.45 ? 0.92 : q.tagen ? 0.1 : q.drag ? 0.18 : 0.62) - blund) * Math.min(1, dt * 12);
    fig.stall(t, dt, gap, blund);
  });
  return (ut: THREE.Vector3) => (fig.munnen(ut), gap);
}

/** Rymlingen: vänder munnen mot den som är närmast, skuttar bakåt med en stråle av bubblor och flämtar mellan skutten. */
export function rymlingen(vy: Varldsvy, q: Rymling, bubblor: Bubblor, moln: Sandmoln) {
  const fig = new Snackfigur(vy, KAM, q.z), tassar = VEM.map((f) => new THREE.Mesh(tassmarke(f, 1.35), malat)), syns = [0, 0], { v } = vy;
  for (const m of tassar) (m.receiveShadow = true), (m.visible = false), vy.rot.add(m);
  // När den kniper: den gula ringen runt den som den stora ska hålla i, och den blå knappen ovanför glipan, nere medan den står på glänt.
  const haller = vy.ring(1.15, 'klibb', 'hall', q.x, 0.06, q.z), gul = new Handlingsknapp('klibb', 0.62), bla = new Handlingsknapp('skall', 0.7);
  vy.rot.add(gul.g, bla.g);
  vy.grepp.set(q.p.id, () => { const p = fig.kanten(new THREE.Vector3(), v.hundar[v.med('klibb')]); return { p: [p.x, p.y, p.z], r: 0.16, ut: 0.3 }; });
  let gap = 0, vrid = q.vrid, sett = q.skutt, blund = 0.3, small = 0, glant = -1;
  const vid = tassar.map(() => new THREE.Vector2(q.x, q.z));
  vy.uppdatera.push((t, dt) => {
    // Tassarna: en på var sin sida om den, i hundarnas färger. De följer med när den flyttar sig.
    const jagas = !q.tagen && q.gerUpp < 0 && q.kniper < 0 && !vy.film && v.hundar.every((h) => Math.hypot(h.x - q.x, h.z - q.z) < 9.5);
    v.hundar.forEach((_, i) => {
      const n = VEM.indexOf(v.typer[i].formaga as 'skall'), m = tassar[n], [x, z] = q.plats(i as 0 | 1);
      syns[n] += ((jagas && q.skutt >= 1 ? 1 : 0) - syns[n]) * Math.min(1, dt * (q.skutt < 1 ? 16 : 8));
      if (syns[n] < 0.05) vid[n].set(x, z);
      vid[n].lerp(new THREE.Vector2(x, z), Math.min(1, dt * 14));
      m.visible = syns[n] > 0.03;
      m.position.set(vid[n].x, 0.05, vid[n].y);
      m.scale.setScalar(syns[n] * (q.vaktar(i as 0 | 1) ? 1.16 : 1 + Math.max(0, sin(t * 3.6)) * 0.08));
    });
    const kniper = q.kniper >= 0 && q.gerUpp < 0 && !q.tagen, fast = v.hundar[v.med('klibb')].fast === q.p.id;
    haller.g.position.set(q.x, 0.07, q.z);
    haller.rita(t, dt, { visa: kniper, nara: true, haller: fast });
    gul.g.position.set(q.x, q.p.y + 2.1, q.z);
    gul.rita(t, dt, kniper && !fast, true);
    bla.g.position.set(q.x, q.p.y + 2.1, q.z);
    bla.rita(t, dt, kniper && fast, q.glant >= 0);
    const { g } = fig;
    if (!g.visible) return;
    const [a, b] = v.hundar, n = Math.hypot(a.x - q.x, a.z - q.z) < Math.hypot(b.x - q.x, b.z - q.z) ? a : b, luft = q.skutt < 1;
    // Den tittar på den som är närmast. När båda är där far den hit och dit med blicken, och till sist vänder den sig mot oss.
    const mal = luft ? q.vrid : q.tagen || q.gerUpp >= 0 || q.kniper >= 0 ? 0.25 : q.instangd > 0.05 ? sin(t * 8) * 0.6 : sidan(n, q);
    vrid += Math.atan2(sin(mal - vrid), cos(mal - vrid)) * Math.min(1, dt * (luft ? 14 : 5));
    if (luft && sett >= 1) moln.runt(q.x, 0.2, q.z, 5, 0.8, 0.4, 1), bubblor.moln(q.x, 0.5, q.z, 8, 0.1, 1.6);
    if (!luft && sett < 1) moln.runt(q.x, 0.15, q.z, 6, 0.9, 0.42, 1);
    if (luft && Math.random() < 0.6) bubblor.ny(q.x + sin(vrid) * 0.6, q.p.y + q.lyft + 0.3, q.z + cos(vrid) * 0.6, 0.05 + Math.random() * 0.06, 0.8, 0.6);
    sett = q.skutt;
    // Den spjärnar emot när den bänds upp, och studsar till när den smäller igen.
    if (glant >= 0 && q.glant < 0 && kniper) small = 1, bubblor.moln(q.x, q.p.y + 0.6, q.z + 0.6, 7, 0.1, 1.2);
    glant = q.glant;
    small = Math.max(0, small - dt * 5);
    const radd = kniper ? (q.glant >= 0 ? 1.7 : 0.4) : q.gerUpp < 0 && !q.tagen ? Math.max(q.instangd > 0.02 ? 1 : 0, klam((4.6 - Math.hypot(n.x - q.x, n.z - q.z)) / 2) * 0.35) : 0, darr = sin(t * 38) * radd;
    gap += ((q.tagen ? 0.12 + 0.04 * sin(t * 1.6) : q.glipa) - gap) * Math.min(1, dt * 20);
    g.position.set(q.x + darr * 0.02, q.p.y + q.lyft, q.z);
    // I skuttet lutar den bakåt, åt det håll den far.
    g.rotation.set(luft ? -0.35 * sin(q.skutt * P) : 0, vrid + darr * 0.02, darr * 0.03);
    const platt = luft ? 0 : kniper ? small * 0.16 : Math.exp(-q.vila * 9) * 0.22;
    g.scale.set(1 + platt * 0.5, 1 - platt, 1 + platt * 0.5);
    // Uppspärrade ögon när den är rädd, och trötta när den har gett upp.
    blund += ((q.gerUpp >= 0 && !q.tagen ? 0.6 : q.tagen ? 0.3 : radd > 0.3 ? 0 : Math.min(0.45, 0.1 + q.antal * 0.05)) - blund) * Math.min(1, dt * 10);
    fig.stall(t, dt, gap, blund);
  });
  return (ut: THREE.Vector3) => (fig.munnen(ut), gap);
}
