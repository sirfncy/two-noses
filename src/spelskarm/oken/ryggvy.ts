import * as THREE from 'three';
import { ryggen } from '../../regler/oken/rygg';
import { GLODEN, OKEN } from '../../varldar/oknen';
import { Samling } from '../kontor/samling';
import { Visare } from '../pilar';
import { Repen } from '../slang';
import { darr, klam, knappover, mjuk, mot, nara, type Del, type Scen } from './del';
import { glomFormerna, kamelen, Ridkamel } from './kameler';

const { sin, cos, PI } = Math, VEM = ['skall', 'klibb'] as const, S = OKEN.ryggar;

/**
 * Kamelryggarna i bild: karavanen genom den heta sanden, med blå täcken i den lillas rad och gula i den storas. Från den storas sadel går en tygel till den lillas nästa kamel,
 * så att det syns varför den backar när han drar. Knappen sitter över den kamel som hör, och pilen visar när det går att hoppa.
 */
export function ryggvyn(s: Scen): Del {
  const { vy, o, liten, stor } = s, q = o.ryggar, H = vy.v.hundar, hund = [liten, stor] as const, A = q.antal, mitt = (S.z + GLODEN.z1) / 2;
  // De två första paren, resten och den vita för sig: det som har hamnat bakom kameran ritas inte.
  const flockar = [0, 1, 2].map(() => new Samling(0.045)), vilken = (n: number) => (n === A * 2 ? 2 : n % A < 2 ? 0 : 1);
  const K = q.djur.map((d, n) => new Ridkamel(n === A * 2 ? kamelen(flockar[2], 8, d.k) : kamelen(flockar[vilken(n)], 9 + (n < A ? 0 : 2) + (n % A) % 2, d.k, false, 1.5), d)), vita = K[A * 2];
  for (const k of K) vy.rot.add(k.b.g);
  const bitar = flockar.map((f) => f.bygg(vy, mitt, S.z - S.slut[1] + 30));
  glomFormerna();
  // Tyglarna till den lillas rad och till den vita: en för varje steg.
  const rep = new Repen(150, 0.034), mun = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), mal = new THREE.Vector3();
  vy.rot.add(rep.g);
  const tyglar = Array.from({ length: A }, () => ({ p: new THREE.Vector3(), rest: new THREE.Vector3(), vid: -1 }));
  vy.grepp.set('tygeln', () => { const p = q.tygel(stor), h = H[stor]; return { p: p ? [p.x, p.y, p.z] as const : [h.x, h.y, h.z] as const, r: 0.03, ut: 0.12 }; });
  // Benen på sadlarna går med kamelerna.
  const rygg = new Map(o.ryggben().flatMap(([n, k, ritt]) => (ritt === q.ritt ? [[n, K[k]] as const] : []))), forr = vy.egenplats, plats = new THREE.Vector3();
  vy.egenplats = (vad, n) => { const k = vad === 'godis' ? rygg.get(n) : undefined; if (!k) return forr(vad, n); k.b.kropp.localToWorld(plats.set(0, ryggen(0.05), 0.05)); return [plats.x, plats.y + 0.74, plats.z]; };

  const knapp = VEM.map((v) => knappover(vy, v, 0, 0, S.z, 0.78)), pil = VEM.map((v) => { const p = new Visare(v); vy.rot.add(p.g); return p; });
  const steg = K.map(() => 0), gang = K.map(() => 0), sist = K.map((k) => [k.q.x, k.q.z]), stot = K.map(() => 9), hor = K.map(() => 9), blick = K.map(() => 0);
  let galopp = 0, nekar = 9;
  /** En tygel från den storas sadel, tvärs över raden framför. Står nästa kamel i vägen ligger den över ryggen på den. */
  const mitten = new THREE.Vector3(), topp = new THREE.Vector3();
  function over(fran: THREE.Vector3, till: THREE.Vector3, k: Ridkamel) {
    const hang = klam(1.35 - fran.distanceTo(till) * 0.075, 0.3, 0.75), f = klam((fran.x - k.b.g.position.x) / (fran.x - till.x || 1), 0.05, 0.95);
    mitten.lerpVectors(fran, till, f).y -= 4 * hang * f * (1 - f);
    const u = (k.b.g.position.z - mitten.z) / k.q.k, bar = 1 - mjuk(Math.abs(u - 0.1), 1.05, 1.5);
    if (bar <= 0) return rep.lagg(fran, till, hang);
    k.b.kropp.localToWorld(topp.set(0, ryggen(klam(u, -1, 0.86)) + 0.09, klam(u, -1, 0.86)));
    mitten.y = Math.max(mitten.y, mitten.y + (topp.y - mitten.y) * bar);
    rep.lagg(fran, mitten, hang * f * f);
    rep.lagg(mitten, till, hang * (1 - f) * (1 - f));
  }

  return {
    rita(bild, t, dt) {
      if (!(rep.g.visible = nara(vy, S.z, S.slut[1], 40, 16))) return;
      const skenar = q.lage === 'skenar';
      vita.b.g.visible = q.har;
      bitar.forEach((bit, j) => { const z = q.djur.filter((_, n) => vilken(n) === j && (n < A * 2 || q.har)).map((d) => d.z), hog = Math.max(...z), lag = Math.min(...z); bit.z = z.length ? (hog + lag) / 2 : 999; bit.d = z.length ? hog - lag + 5 : 0; });
      nekar += dt;
      galopp = mot(galopp, skenar ? klam(Math.hypot(q.vita.vx, q.vita.vz) / 8) : 0, 6, dt);
      K.forEach((k, n) => {
        const d = k.q, i = n < A ? liten : stor, nr = n % A, leder = k === vita, nu = Math.max(0, q.stod[i]);
        stot[n] += dt;
        hor[n] += dt;
        // Stegen följer marken, så att hovarna aldrig glider, och bakåt går de baklänges.
        const { x, z } = k.b.g.position, fram = (x - sist[n][0]) * sin(d.vinkel) + (z - sist[n][1]) * cos(d.vinkel);
        sist[n] = [x, z];
        if (Math.abs(fram) < 1) steg[n] += fram / ((leder && galopp > 0.3 ? 3.2 : 1.75) * d.k);
        gang[n] = mot(gang[n], klam(Math.abs(fram) / Math.max(dt, 0.004) / 1.5, 0, 1.15) * (leder ? 1 - galopp : 1), 9, dt);
        // Den som blir ropad på vänder sig om och tittar, och den som är klar pustar ut.
        const kallad = leder ? q.kallad.some(Boolean) && q.tillsammans : nr === nu + 1 && q.kallad[i], trott = !leder && nr < nu, drar = klam(1 - hor[n] / 0.45);
        blick[n] = mot(blick[n], kallad && !skenar ? (leder ? 0.4 : i === stor ? 0.75 : -0.75) : 0, 5, dt);
        k.rita(vy, {
          galopp: steg[n] + n * 0.31, gang: gang[n], fart: leder ? galopp : 0, tugg: leder ? t * 0.9 : t * 0.8 + n * 1.9, lock: (trott ? 0.8 : leder && q.lage === 'framme' ? 0.2 + 0.52 * klam(q.tid) : kallad || leder ? 0.2 : 0.5) + klam(1 - stot[n] / 0.5) * 0.4,
          nick: -drar * 0.3 + (trott ? 0.16 : 0) + klam(1 - stot[n] / 0.4) * 0.16 + (leder && nekar < 0.7 ? sin(nekar * 18) * 0.1 : 0), rap: skenar && leder ? 0.5 * klam(1 - q.tid / 0.8) : 0,
        });
        k.b.huvud.rotation.y = blick[n] + (leder && nekar < 0.8 ? sin(nekar * 13) * 0.5 * (1 - nekar / 0.8) : 0);
        k.b.g.updateMatrixWorld(true);
      });

      // På den vita sitter de fast i sadeln, hur den än gungar.
      hund.forEach((i) => {
        const r = q.ritt.pa[i];
        if (!r || r.kamel !== A * 2 || !(skenar || galopp > 0.02)) return;
        const g = bild.hundar[i].f.g;
        g.position.copy(vita.b.kropp.localToWorld(a.set(r.b, ryggen(r.u), r.u)));
        g.updateMatrixWorld(true);
      });

      // ---------- Tyglarna ----------
      const f = bild.hundar[stor].f, drog = klam(1 - (q.drog[stor] - 0.12) / 0.3), iLuften = q.lage === 'gar' && q.ritt.pa[stor] === null && q.stod[stor] >= 0;
      f.huvud.localToWorld(mun.set(0, f.gap.position.y + 0.02, f.gap.position.z + 0.08));
      rep.borja();
      tyglar.forEach((r, n) => {
        // Den som bärs av en hund framför har tygeln med sig: hoppar den stora i förväg följer den med i munnen till nästa sadel.
        const till = K[n === A - 1 ? A * 2 : n + 1], aktiv = q.stod[liten] === n || (n === A - 1 && q.stod[liten] >= n), vid = aktiv && iLuften && q.stod[stor] === n && n < A - 1 ? 99 : n === A - 1 ? (skenar || q.lage === 'framme' ? A * 2 : A * 2 - 1) : q.stod[liten] > n ? n + 1 : A + Math.min(A - 1, q.stod[stor] > n ? n + 1 : n);
        if (till === vita && !q.har) return;
        if (vid === 99) mal.copy(mun); else K[vid].b.kropp.localToWorld(mal.set(0, ryggen(0.42) + 0.1, 0.42));
        // Byter den fäste glider änden dit.
        if (r.vid !== vid) { if (r.vid >= 0) r.rest.copy(r.p).sub(mal); r.vid = vid; }
        r.rest.multiplyScalar(Math.exp(-dt * 11));
        r.p.copy(mal).add(r.rest);
        till.b.huvud.localToWorld(b.set(0, -0.1, 0.34));
        if (aktiv && drog > 0.02 && vid !== 99) {
          // Han har den i munnen och drar: den är spänd till kamelen och slak bakom honom.
          bild.hundar[stor].hallning = { ...bild.hundar[stor].hallning, mun: Math.min(1, drog * 1.6) };
          a.copy(r.p).lerp(mun, Math.min(1, drog * 2));
          rep.lagg(r.p, a, 0.05);
          rep.lagg(a, b, 0.7 * (1 - drog) + 0.04 + Math.abs(darr(q.drog[stor], 16, 6)) * 0.05);
        } else if (vid >= A && vid < A * 2 - 1 && vid !== 99) over(r.p, b, K[vid + 1]);
        else rep.lagg(r.p, b, vid === n + 1 || vid === A * 2 ? 0.12 : klam(1.35 - r.p.distanceTo(b) * 0.075, 0.3, 0.75) + 0.04 * sin(t * 2 + n));
      });
      rep.klar();

      // ---------- Vem som ska vad ----------
      hund.forEach((i, n) => {
        const h = H[i], van = i ? 0 : 1, sida = n ? 1 : -1, bada = q.tillsammans, r = q.ritt.pa[i];
        // Knappen: över den kamel som ska komma. Till den vita sitter de bredvid varandra.
        const hor_ = bada ? vita : K[(van === liten ? 0 : A) + Math.min(A - 1, Math.max(0, q.stod[van] + 1))], ska = r !== null && q.ska(i) && q.ihop.vantar !== i;
        const { x, z } = hor_.b.g.position, topp = 2.75 * hor_.q.k;
        knapp[n].g.position.set(x + (bada ? sida * 0.95 : 0), topp + 0.35, z);
        knapp[n].rita(t, dt, ska, ska);
        // Pilen: över ryggen som det går att hoppa till. I början är det den första i raden.
        const start = q.lage === 'vantar', nasta = start ? K[n * A] : q.stod[i] >= A - 1 ? vita : K[n * A + q.stod[i] + 1], visa = !h.bubbla && (start ? r === null && Math.abs(h.z - S.z) < 12 : q.nara(i) && q.stod[i] < A);
        const m = nasta.b.g.position;
        pil[n].g.position.set(m.x + (nasta === vita ? sida * 0.45 : 0), nasta.q.k * (nasta.q.fram > 0.5 ? 2.15 : 1.3) + 1.25 + sin(t * 3) * 0.09, m.z);
        pil[n].rita(t, dt, visa && !ska, PI);
      });
    },
    handelse(_v, h) {
      const n = h.nr ?? 0, damm = (kraft: number, fart: number, y = 0.12) => vy.puff(h.x, y, h.z, '#ffe0b0', kraft, fart);
      if (h.typ === 'oken:kamelrygg') { if (stot[n] !== undefined) stot[n] = 0; vy.puff(h.x, h.y - 0.1, h.z, '#f3d9b0', h.hund === stor ? 8 : 5, h.hund === stor ? 3 : 2); }
      else if (h.typ === 'oken:kallad') { const i = n as 0 | 1, k = q.stod[i] + 1 >= A ? A * 2 : (i === liten ? 0 : A) + q.stod[i] + 1; hor[k] = 0; damm(8, 2.6); }
      else if (h.typ === 'oken:vitan') nekar = 0;
      else if (h.typ === 'oken:brann') { vy.puff(h.x, 0.15, h.z, '#ffffff', 10, 3); vy.puff(h.x, 0.2, h.z, '#ffb35a', 8, 3.4); }
      else if (h.typ === 'oken:karavangar') damm(12, 3);
      else if (h.typ === 'oken:skenar') { nekar = 9; damm(26, 6); }
      else if (h.typ === 'oken:framme') damm(18, 4);
    },
  };
}
