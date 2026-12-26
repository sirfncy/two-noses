import * as THREE from 'three';
import { INST } from '../../installningar';
import type { Rithinder } from '../../regler/djungel/ritten';
import { brus } from '../../karaktarer/pals';
import { cyl, farga, ihop, kantad, pa } from '../former';
import { Samling } from '../kontor/samling';
import { Taktring } from '../oken/taktring';
import { blanda, darr, klam, knappover, mjuk, mot, nara, type Del, type Scen } from './del';
import { bage, blink, blunda, gang, SKINN, smadino, trehorn, unglang, type Dino } from './dinos';
import { F } from './farg';
import { motkameran } from './langhalsvy';
import { mossten, P, type G } from './vaxter';

const N = INST.dino.ritt;
/** När den missade stocken når vattnet, räknat i tiden från ringen till händelsen. */
const VID_YTAN = 1.143;
/** En stock på längden: bark runt om och årsringar i ändarna. */
export function stocken(r: number, l: number, fro = 0): G {
  const g = farga(new THREE.CylinderGeometry(r, r * 0.94, l, 14, 3), (x, y, z) => (Math.abs(y) > l / 2 - 0.01 ? (Math.sin(Math.hypot(x, z) * 26) > 0.2 ? '#f0cd93' : '#d8a868') : brus(Math.atan2(z, x) * 3 + fro, y * 0.7, fro) > 0.56 ? F.barkmork : brus(x * 2 + fro, y * 0.9, z * 2) > 0.66 ? '#8fb551' : F.bark));
  return ihop([kantad(g.rotateX(P / 2)), ...[0.3, -0.24].map((q, i) => kantad(pa(cyl(r * 0.22, r * 0.3, r * 0.8, F.bark, 7), Math.sin(i * 2.4 + 0.6) * r, Math.cos(i * 2.4 + 0.6) * r, q * l, [0, 0, -(i * 2.4 + 0.6)]), 0.7))]);
}
/** En liten dinosaurie som springer: stegen följer hur långt den faktiskt har flyttat sig. */
export class Springare {
  fas: number;
  fart = 0;
  private x = NaN;
  private z = 0;
  private y = 0;
  constructor(readonly q: Dino, private n = 0, private langd = 0.95) {
    this.fas = n * 0.37;
  }
  /** `skutt` är hur högt den hoppar just nu, och `titta` vart huvudet vrids. */
  rita(x: number, y: number, z: number, vinkel: number, t: number, dt: number, skutt = 0, titta = 0) {
    const { q } = this, d = Number.isNaN(this.x) ? 0 : Math.hypot(x - this.x, z - this.z);
    this.x = x; this.z = z;
    this.fart = mot(this.fart, dt ? Math.min(12, d / dt) : 0, 10, dt);
    const k = klam(this.fart / 5);
    this.fas += (d / this.langd) * 0.62;
    this.y = mot(this.y, skutt, 18, dt);
    q.g.position.set(x, y + this.y, z);
    q.g.rotation.y = vinkel;
    const s = Math.sin(this.fas * P * 4), gung = Math.sin(t * 2.4 + this.n) * (1 - k);
    q.kropp.position.y = 0.46 + Math.abs(s) * 0.05 * k + gung * 0.012;
    q.kropp.rotation.set(0.22 * k, Math.sin(this.fas * P * 2) * 0.16 * k, 0);
    q.huvud.rotation.set(-0.2 * k + gung * 0.05, titta + Math.sin(t * 0.9 + this.n * 2) * 0.35 * (1 - k), Math.sin(this.fas * P * 2) * 0.08 * k);
    q.kake.rotation.x = k > 0.3 ? 0.3 + s * 0.12 : 0.05;
    gang(q, this.fas, 0.5 * k, 0.2 * k + this.y * 0.12);
  }
}
/** Högarna med stockar bredvid spåret, stenen, gropen och raderna med stockar över ravinerna. */
export function ritten(s: Scen): Del {
  const { vy, d, liten, stor, fast } = s, { ritt } = d, R = ritt.d, H = vy.v.hundar, [XL, XS] = R.spar;
  const djur = new Samling(0.05), langa = unglang(djur), horn = trehorn(djur);
  vy.rot.add(langa.g, horn.g);
  // Dinosaurierna rör sig genom hela ritten, och ritas därför så länge någon är i närheten.
  djur.bygg(vy, (R.start + R.galopp.till) / 2, Math.abs(R.galopp.till - R.start) + 40);
  // Halsen och svansarna är egna slangar.
  for (const { g } of [langa, horn]) vy.bitar.push({ g, z: (R.start + R.galopp.till) / 2, d: Math.abs(R.galopp.till - R.start) + 40 });
  const knapp = [knappover(vy, 'skall', 0, 0, 0, 0.8), knappover(vy, 'klibb', 0, 0, 0, 0.8)], fangring = new Taktring(1.05, 'skall');
  vy.rot.add(fangring.g);
  // Hindren: stenen med sprickan i, stocken som ligger redo och de som ska upp i luften.
  const saker = new Samling(0.05), sten = R.hinder.map((h) => (h.typ === 'sten' ? saker.lagg(vy, [mossten(1.55, 2.9, 3).translate(0, -1.45, 0)], XS, 1.4, h.z) : null));
  const broar = R.hinder.map((h, k) => (h.typ === 'sten' ? [] : Array.from({ length: h.typ === 'lagg' ? 1 : h.antal }, (_, n) => saker.lagg(vy, stocken(h.typ === 'lagg' ? 0.95 : h.antal > 1 ? 0.62 : 0.9, 6.4, k + n), XS, 0.6, h.z))));
  const stenar = R.galopp.hinder.map((h, k) => (h.typ === 'sten' ? [0, 1, 2, 3].map((n) => saker.lagg(vy, [mossten(n ? 0.72 : 1.25, n ? 1.2 : 2.1, k * 4 + n).translate(0, n ? -0.6 : -1.05, 0)], XS, 0, h.z)) : []));
  /** Hur länge varje stock har väntat i sin hållare, i sekunder. */
  const vantat = broar.map((b) => b.map(() => 9));
  /** Hur stocken låg i luften när långhalsen fick tag i den. */
  const tagna = broar.map((b) => b.map(() => ({ p: new THREE.Vector3(XL + 1.2, 6.1, R.start), r: new THREE.Vector3(0.2, 0.97, P) })));
  const kast = R.galopp.hinder.map((h, k) => (h.typ === 'ravin' ? [0, 1, 2, 3].map((n) => saker.lagg(vy, stocken(0.5, 4.3, k * 5 + n), 0, 0, h.z)) : []));
  saker.bygg(vy, (R.start + R.galopp.till) / 2, Math.abs(R.galopp.till - R.start) + 10);
  R.hinder.forEach((h, k) => {
    if (h.typ !== 'flyg') return;
    // Två klackar håller stockarna på plats.
    fast.stort.lagg(ihop([-1, 1].map((q) => kantad(pa(cyl(0.16, 0.24, 1.1, F.bark, 8), q * 1.9, 0.4, -0.75)))), XS, 0, h.z, k);
  });
  // Flocken som springer med i galoppen: små i alla färger.
  const flock = new Samling(0.032), sma = [0, 1, 2, 3, 4, 5].map((n) => new Springare(smadino(flock, [SKINN.sma, SKINN.sma2, SKINN.sma3][n % 3]), n));
  sma.forEach((q) => vy.rot.add(q.q.g));
  flock.bygg(vy, (R.galopp.fran + R.galopp.till) / 2, Math.abs(R.galopp.till - R.galopp.fran) + 40);
  /** Var de små var i galoppens sista bild, räknat från platsen de ska till. */
  const skarv = sma.map(() => [0, 0]), hog = R.hinder.map(() => [9, 9, 9, 9]);
  const kastat = R.galopp.hinder.map(() => [0, 0, 0, 0]);
  let sprungit = false;
  const fas = [0, 0.3], gammal = [R.start, R.start], rygg = [0, 0], snapp = [9, 9], roj = R.galopp.hinder.map(() => 9);
  const kast0 = (k: number, n: number, ut: THREE.Object3D, f: number) => {
    // Stockarna ligger i en hög bredvid vägen, och flyger ut över ravinen när långhalsen kastar dem.
    const h = R.galopp.hinder[k], x0 = -9.6 + (n % 2) * 1.02, y0 = 0.5 + (n > 1 ? 0.86 : 0), x1 = (n % 2 ? 1 : -1) * 5 + (n > 1 ? 0.52 : -0.52), q = mjuk(f);
    ut.position.set(blanda(x0, x1, q), blanda(y0, -0.36, q) + Math.sin(q * P) * (2.6 + n * 0.4), blanda(h.z + 5.4, h.z - 0.4, q));
    ut.rotation.set(Math.sin(q * P) * 1.2, 0, q * P * 2 * (n % 2 ? 1 : -1));
  };
  return {
    rita(bild, t, dt) {
      if (!nara(vy, R.start, R.galopp.till, 34, 30)) return;
      const kropp = [langa, horn], par = [liten, stor] as const, galopp = ritt.lage === 'galopp', klar = ritt.lage === 'klar';
      kropp.forEach((q, n) => {
        const f = bild.hundar[par[n]].f.g.position, pa = ritt.pa[n], dj = ritt.djur[n];
        let x = pa ? f.x : R.spar[n] + dj.sida, z = pa ? f.z : dj.z, v = P;
        // När färden är slut går de åt sidan och äter löv, och tittar efter hundarna.
        if (klar) { const e = mjuk(ritt.tid, 0.8, 3.4), s2 = n ? 1 : -1; x = blanda(x, s2 * 9.4, e); v = P + s2 * (1.2 * mjuk(ritt.tid, 0.6, 1.4) - 0.8 * mjuk(ritt.tid, 3.1, 4.4)) * -1; }
        const steg = Math.hypot(x - (q.g.position.x || x), z - gammal[n]), fart = dt ? Math.min(12, steg / dt) : 0;
        gammal[n] = z;
        snapp[n] += dt;
        const k = klam(fart / 5), g = galopp || fart > 7 ? 1 : 0;
        fas[n] += (Math.sign(-dj.fart + 0.001) > 0 && !g ? -1 : 1) * steg / (g ? 4.6 : 2.7);
        const stang = n ? Math.max(0, ritt.stangar / N.stang[0]) : 0, ned = dj.snubblar > 0 ? Math.sin((dj.snubblar / N.snubbel) * P) : 0;
        const upp = (g ? Math.max(0, Math.sin(fas[n] * P * 2)) * 0.34 : Math.abs(Math.sin(fas[n] * P * 2)) * 0.07) * k + (g ? 0 : Math.sin(t * 1.7 + n) * 0.012) - ned * 0.18;
        rygg[n] = upp;
        q.g.position.set(x, 0, z);
        q.g.rotation.y = v;
        q.kropp.position.y = (n ? 1.16 : 1.46) + upp;
        q.kropp.rotation.set((g ? Math.cos(fas[n] * P * 2) * 0.09 * k : 0) + stang * 0.12 + ned * 0.24, 0, Math.sin(fas[n] * P * 2) * 0.03 * k * (g ? 0 : 1));
        gang(q, fas[n], (g ? 1.7 : 1.05) * k, (g ? 0.5 : 0.26) * k, g);
        q.kake.rotation.x = klar || (!pa && ritt.lage === 'gar') ? Math.max(0, Math.sin(t * 5 + n)) * 0.24 : 0.04 + (n ? stang * 0.4 : Math.max(0, 0.5 - ritt.gjorde[0]) * 1.1);
        blunda(q, Math.max(blink(t, n * 0.4), ned * 0.9));
        const sv = Math.sin(fas[n] * P * 2 + 1) * 0.5 * k + Math.sin(t * 1.3 + n) * 0.25 * (1 - k);
        if (n) {
          bage(q.svans!, [0, 1.1 + upp, -1.6], [0, -0.1, -0.5], [sv, 0.65 + upp, -3], [0, 0.2, 0.5], (u) => 0.32 * (1 - u) + 0.05);
          // Trehorningen sänker huvudet när den stångar, och skrapar med det annars.
          q.huvud.rotation.set(0.42 * stang + Math.sin(t * 1.2) * 0.04 - darr(snapp[1], 14, 5) * 0.2 + ned * 0.3, Math.sin(t * 0.7) * 0.16 * (1 - k), 0);
        } else {
          const lagg = stockbar(), st = ritt.stockar.find((a) => a.lage === 'flyger');
          // Halsen sträcker sig efter stocken i luften, eller ner efter den som ligger.
          let hx = Math.sin(t * 0.8) * 0.25 * (1 - k), hy = 4.5 + upp * 1.4 + Math.sin(t * 1.5) * 0.05, hz = 2.5, nick = 0.05;
          if (st) { const f2 = klam(st.t / st.rattTid); (hy = blanda(4.5, 5.2, mjuk(f2))), (nick = -0.55 * mjuk(f2, 0.2, 1)), (hx = 0.9 * mjuk(f2, 0.2, 1)); }
          const miss = ritt.stockar.find((a) => a.lage === 'plums'), e2 = miss ? miss.t - miss.tid : 0;
          // Missade den tittar den ner i vattnet och skakar på huvudet.
          if (miss && !st) (hx = -0.5), (hy = 3.3), (hz = 3), (nick = 0.62);
          if (lagg) { const w = v0.copy(lagg).sub(q.g.position).applyAxisAngle(OPP, -v); hx = klam(w.x, -4.6, 4.6) * 0.86; hz = Math.max(1.6, w.z * 0.9 - 0.4); hy = Math.max(1.4, w.y + 1.1); nick = 0.55; }
          if (galopp && ritt.gjorde[0] < 0.5) { const f3 = Math.sin((ritt.gjorde[0] / 0.5) * P); hx -= 1.6 * f3; hy -= 1.5 * f3; hz += 0.8 * f3; nick = 0.5 * f3; }
          if (klar) { const e = mjuk(ritt.tid, 3, 4.6); hy = blanda(hy, 4.9, e); nick = -0.1 * e; }
          const p = q.huvud.position;
          p.set(mot(p.x, hx, 9, dt), mot(p.y || hy, hy, 9, dt), mot(p.z || hz, hz, 9, dt));
          q.huvud.rotation.set(mot(q.huvud.rotation.x, nick, 9, dt), Math.atan2(p.x, 3.4) * 0.8 + (miss ? Math.sin(e2 * 15) * 0.32 * mjuk(e2, 0.25, 0.45) * (1 - mjuk(e2, 0.8, 1)) : 0), 0);
          bage(q.hals!, [0, 1.9 + upp, 1.1], [0, 1.2, 0.5], [p.x * 0.96, p.y - 0.12, p.z - 0.12], [-p.x * 0.18, -0.5, -0.9], (u) => 0.42 - 0.18 * u);
          bage(q.svans!, [0, 1.5 + upp, -1.4], [0, -0.1, -0.8], [sv * 1.4, 1.05 + upp, -3.8], [0, 0.2, 0.8], (u) => 0.38 * (1 - u) + 0.05);
        }
        // Hunden följer med i ryggens gung.
        if (pa) f.y += upp;
        knapp[n].g.position.set(x, R.rygg[n] + 1.7, z);
        const i = par[n];
        knapp[n].rita(t, dt, !klar && !pa && H[i].z < R.start + 14, Math.hypot(H[i].x - x, H[i].z - z) < 3.2);
      });
      function stockbar(): THREE.Vector3 | null {
        const k = ritt.nu, h = R.hinder[k], st = ritt.stockar.find((a) => a.lage === 'laggs');
        if (st && st.l < 0.9) return broar[st.n][Math.min(st.nr, broar[st.n].length - 1)].position;
        return h?.typ === 'lagg' && ritt.klart[k] > 0 && ritt.klart[k] < 0.9 ? broar[k][0].position : null;
      }
      hindren(t, dt);
      // Ringen runt stocken i luften: när den stora ringen har krympt in är det dags att snappa.
      const st = ritt.stockar.find((a) => a.lage === 'flyger');
      if (st) (fangring.g.position.set(XL + 1.2, 6.1, (R.hinder[st.n] as { fanga: number }).fanga - 1.4)), motkameran(fangring.g);
      fangring.rita(dt, !!st, st ? st.t / st.rattTid : 0, ritt.stockar.some((a) => a.lage === 'laggs') ? ritt.gjorde[0] : 9);
      // Flocken kommer bakifrån och skuttar bredvid.
      const nyss = klar && sprungit;
      sprungit = galopp;
      sma.forEach((q, n) => {
        const syns = galopp || (klar && ritt.tid < 9);
        q.q.g.visible = syns;
        if (!syns) return;
        const s2 = n % 2 ? 1 : -1, ut = 8.3 + (n % 3) * 1.25, fram = klar ? 0 : (n - 2.5) * 1.7 + Math.sin(t * 0.8 + n * 2) * 1.6, in2 = mjuk(ritt.s, 2 + n * 1.5, 16 + n * 1.5);
        const z = klar ? R.galopp.till - 1.5 - n * 0.9 - Math.max(0, ritt.tid - 1.4 - n * 0.2) * 6 : ritt.djur[0].z + 14 - (14 - fram) * in2, rav = R.galopp.hinder.some((h) => h.typ === 'ravin' && Math.abs(h.z - 0.4 - z) < 2.4);
        const x = s2 * (n < 2 && galopp ? 1.2 + n * 0.3 : ut) + (klar ? s2 * Math.max(0, ritt.tid - 1.4 - n * 0.2) * 2.5 : 0);
        // De springer isär från där de var när färden tog slut.
        if (nyss) (skarv[n][0] = q.q.g.position.x - x), (skarv[n][1] = q.q.g.position.z - z);
        const kvar = klar ? 1 - mjuk(ritt.tid, 0, 1.2) : 0;
        q.rita(x + skarv[n][0] * kvar, 0, z + skarv[n][1] * kvar, P, t, dt, rav ? 1.2 : Math.max(0, Math.sin(t * 5 + n * 1.7)) * 0.22, s2 * -0.4);
      });
    },
    handelse(_v, h) {
      const { z } = h;
      if (h.typ === 'dino:duns' || h.typ === 'dino:krossar' || h.typ === 'dino:snubblar') vy.puff(XS, 1.1, z, '#d8c3a4', 14, 5);
      if (h.typ === 'dino:igropen') vy.puff(XL, 0.1, z, '#c7a782', 14, 4);
      if (h.typ === 'dino:plaskar') for (const x of [XL, XS]) vy.puff(x, -0.4, z, '#d8f4ee', 14, 5);
      if (h.typ === 'dino:kastar' || h.typ === 'dino:snapp' || h.typ === 'dino:fangad') snapp[0] = 0;
      if (h.typ === 'dino:stangar' || h.typ === 'dino:krossar') snapp[1] = 0;
      // Hoppar man på ryggen sprutar långhalsen vatten, och trehorningen skakar ner frukt ur träden.
      if (h.typ === 'dino:skutt' && h.y > 1.8 && z < R.start + 4 && z > R.galopp.till - 4) h.hund === liten ? vy.puff(h.x, 5.6, z - 2.6, '#c9f2f4', 16, 7) : [0, 1, 2].forEach((k) => vy.puff(h.x + (k - 1) * 1.6, 5.6, z - 1, [F.korall, F.gul, F.rosa][k], 4, 2));
    },
  };
  function hindren(t: number, dt: number) {
    R.hinder.forEach((h, k) => {
      const f = ritt.klart[k];
      if (h.typ === 'sten') { rulla(sten[k]!, h, f); return; }
      broar[k].forEach((q, n) => {
        const antal = broar[k].length, mal = (h.typ === 'lagg' ? XS : XL) + (antal > 1 ? (n ? 0.66 : -0.66) : 0);
        const st = ritt.stockar.find((a) => a.n === k && a.nr === n && a.lage !== 'plums'), plums = ritt.stockar.find((a) => a.n === k && a.nr === n && a.lage === 'plums');
        if (h.typ === 'lagg') {
          const e = mjuk(f, 0.12, 1);
          q.position.set(blanda(-0.4, mal, e), blanda(0.95, -0.72, mjuk(f, 0.55, 1)) + Math.sin(e * P) * 2.6, blanda(h.z - 1.5, h.ravin, e));
          q.rotation.set(0, blanda(1.35, 0, e), Math.sin(e * P) * 0.3);
          return;
        }
        const y1 = antal > 1 ? -0.44 : -0.68;
        if (ritt.lagda[k] > n) { q.position.set(mal, y1, h.ravin); q.rotation.set(0, 0, n); return; }
        // I luften möter stocken ringen precis när det är dags att snappa. Missas den far den förbi framför nosen, ner i vattnet.
        const luft = st?.lage === 'flyger' ? st : plums, tagen = tagna[k][n];
        if (luft) {
          const u = Math.min(1, luft.t / luft.rattTid), over = Math.max(0, luft.t - luft.rattTid), p = over / (luft.tid - luft.rattTid), blott = over - (luft.tid - luft.rattTid) * VID_YTAN;
          q.position.set(blanda(XS, XL + 1.2, u) - Math.min(1, p) ** 2, u < 1 ? 0.7 + 5.4 * u + 8.8 * u * (1 - u) : blott > 0 ? blanda(-0.3, -2.8, mjuk(blott, 0.12, 0.7)) + darr(blott, 11, 4) * 0.35 : 6.1 - 4.9 * p * p, blanda(blanda(h.z, h.fanga - 1.4, u), h.ravin - 0.4, Math.min(1, p)));
          q.rotation.set(0.2, 1.57 - u * 0.6 + Math.min(1, p) * 0.5, u * P * 3 + Math.min(p, VID_YTAN) * 1.6 + mjuk(blott, 0, 0.7) * 0.5);
          if (plums) { vantat[k][n] = 0; if (blott >= 0 && blott - dt < 0) for (const x of [-1.6, 0, 1.6]) vy.puff(q.position.x + x, -0.3, h.ravin - 0.4, '#d8f4ee', 9, 6); }
          else tagen.p.copy(q.position), tagen.r.set(q.rotation.x, q.rotation.y, q.rotation.z % (P * 2));
        } else if (st) {
          // Den tar stocken där den är just då, och lägger ner den.
          const e = mjuk(st.l), { p, r } = tagen;
          q.position.set(blanda(p.x, mal, e), blanda(p.y, y1, e) + Math.sin(e * P) * 0.6, blanda(p.z, h.ravin, e));
          q.rotation.set(blanda(r.x, 0, e), blanda(r.y, 0, e), blanda(r.z, n, e));
        } else {
          // Nästa stock väntar i hållaren.
          const fore = ritt.lagda[k] + ritt.stockar.filter((a) => a.n === k && a.lage !== 'plums').length, plats = n - fore;
          // Har den förra plumsat i glider en ny in från buskarna vid sidan och slår emot klackarna.
          const inne = (vantat[k][n] += dt), e = mjuk(inne, 0, 0.6);
          // När den understa slås i väg faller den ovanpå ner i hållaren.
          hog[k][n] = Math.max(Math.max(0, plats), hog[k][n] - dt * 5);
          q.position.set(XS + (1 - e) * 11, 0.66 + Math.min(hog[k][n], 3) * 1.16 + Math.sin(e * P) * 0.25, h.z - 0.1);
          q.rotation.set(0, P / 2, Math.sin(t * 1.1 + n) * 0.03 + Math.max(0, darr(inne - 0.55, 20, 6)) * 0.12);
        }
      });
    });
    R.galopp.hinder.forEach((h, k) => {
      const rojd = ritt.rojt[k];
      // Räknas från den bild då den går sönder, annars är bitarna borta en bild.
      roj[k] = rojd ? roj[k] + dt : 0;
      stenar[k].forEach((q, n) => {
        const e = rojd ? roj[k] : 0, [x0, y0, z0] = [[0, 1, 0], [-1.05, 0.5, 0.5], [1.05, 0.5, 0.3], [0.2, 0.5, 1.2]][n];
        if (!rojd) { q.visible = true; q.position.set(XS + x0, y0, h.z + z0); q.rotation.set(0, n * 2, 0); return; }
        // Den far åt sidan i bitar.
        const s2 = n % 2 ? -1 : 1;
        q.visible = e < 1.3 && ritt.lage !== 'klar';
        q.position.set(XS + x0 + s2 * e * (5 + n), y0 + e * (7 - n) - e * e * 9, h.z + z0 - e * (3 + n * 2));
        q.rotation.set(-e * 7, n * 2, e * 5 * s2);
      });
      // En stock som är på väg ligger aldrig i högen igen, även om någon trycker en gång till.
      kast[k].forEach((q, n) => { const f = rojd === 1 ? klam((ritt.lage === 'klar' ? 1 : (ritt.djur[0].z - h.z < 0 ? 1 : ritt.gjorde[0] / 0.42 - n * 0.12))) : 0; kastat[k][n] = rojd === 1 ? Math.max(f, Math.min(1, kastat[k][n] > 0 ? kastat[k][n] + dt / 0.42 : 0)) : 0; kast0(k, n, q, kastat[k][n]); });
    });
  }
  function rulla(q: THREE.Object3D, h: Extract<Rithinder, { typ: 'sten' }>, f: number) {
    const e = f < 1 ? f * f * 0.4 + f * 0.6 : 1;
    q.position.set(blanda(XS, XL, e), blanda(1.4, -1.3, mjuk(f, 0.8, 1)), blanda(h.z, h.grop, e));
    q.rotation.set(-e * 1.4, 0, e * P * 2);
  }
}
const v0 = new THREE.Vector3(), OPP = new THREE.Vector3(0, 1, 0);
