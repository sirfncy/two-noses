import * as THREE from 'three';
import { INST } from '../installningar';
import { sitter } from './doftvy';
import { malat, slump } from './former';
import { fallet, Meteorer, Skrap } from './meteorvy';
import { Ring, tassmarke } from './ringar';
import { Jamn, Marke, klam, mellan, mjuk, mot, skenet, tick, type Man, type P3 } from './rymdform';
import { Prickrad } from './svavvy';
import { Handlingsknapp } from './symbol';

/**
 * Stenregnet till fots i bild: stenarna som faller i takt, jättestenen som studsar på taket, och tecknen som visar vems tur det är.
 * Stenarna går i bitar när de slår ner, och den som träffar taket studsar bort från Echo.
 */
const { sin, cos, max, min, hypot, floor, exp, PI } = Math, { rymd: { regn: N }, steg: DT } = INST;
const GLOD = new THREE.Color('#ff9a3c');
/** Så fort faller stenarna genom himlen, i meter per sekund. */
const FALLER = 27;

export function regnet(m: Man) {
  const { vy, r, mark, stoft, gnistor } = m, w = r.regnet, b = w.d.berg, J = N.jatte;
  const regn = new Meteorer(24), skrap = new Skrap(vy, 36, (x, z) => mark.under(x, z)), jamn = new Jamn(r, () => w.jattens() ?? [1e5, 0, 0]);
  vy.rot.add(regn.g, skrap.g);
  let sedd = w.slog.at(-1)?.nr ?? -1, forra: P3 | null = null, sist: P3 | null = null, eld: P3 = [0, 0, 0], spranger = 9;
  /** Det som just gick i bitar mot marken: det krymper ner i dammet, och skuggan under bleknar. */
  const krossas: { x: number; z: number; r: number; nr: number; t: number; tak?: boolean }[] = [];
  const studsar: { p: P3; v: P3; r: number; t: number }[] = [];
  /** Marken ryker och småstenar kastas upp där något slår ner. */
  const small = (x: number, y: number, z: number, k: number) => {
    stoft.krans(x, y, z, 7 + floor(k * 3), 0.8 * k, 3.2 * k, 0.4 * k, 1.1, '#cfd0e2');
    stoft.krans(x, y + 0.4 * k, z, 4, 0.35 * k, 1.4 * k, 0.46 * k, 1.3, '#e6e4ee');
    gnistor.skur([x, y + 0.5, z], 18 + floor(k * 8), 5.4 * k, 0.55, GLOD, 1.4);
    skrap.kasta(x, y, z, 2 + floor(k * 2), 2.8 + k, 0.15 * k);
  };

  // ---------- Tecknen ----------
  const knapp = new Handlingsknapp('klibb', 0.95), ligger = new Ring(1.75, 'klibb', 'klick'), hall = new Ring(1.2, 'klibb', 'hall'), hallknapp = new Handlingsknapp('klibb', 0.72), hit = new THREE.Mesh(tassmarke('klibb', 1.7), malat), in_ = new THREE.Mesh(tassmarke('skall', 1.4), malat), skall = new Handlingsknapp('skall', 0.8), rad = new Prickrad(16), traff = skenet('#8fd0ff', 1, 0.6);
  for (const q of [hit, in_]) (q.receiveShadow = true), (q.visible = false);
  vy.rot.add(knapp.g, ligger.g, hall.g, hallknapp.g, hit, in_, skall.g, rad.g, traff);
  let tagit = 0, trott = 0, hits = 0, syns = 0, nyss = w.traff.sen;
  const echos = new Marke(0);
  const satt = [0, 0];

  m.efter.push(({ hundar }, t, dt) => {
    const h = r.v.hundar, mitt = (h[0].z + h[1].z) / 2, nara = mitt < w.d.falt[0] + 41.5 && mitt > w.d.berg.bak - 21;
    regn.g.visible = skrap.g.visible = nara;
    if (!nara) return void [knapp, hallknapp, skall].forEach((k) => k.rita(t, dt, false));
    const sen = (1 - vy.andel) * DT, kada = hundar[r.kada].f.g.position, e = h[r.echo], k = h[r.kada], final = w.lage === 'final';

    // Stenarna på väg ner, och märket där var och en slår i.
    for (const q of w.stenar) {
      const f = klam(1 - (q.kvar + sen) / q.syns), pa = q.mal === 'locket', x = pa ? kada.x : q.x, z = pa ? kada.z : q.z, golv = mark.under(x, z), y = pa ? N.hojd + q.r * 0.8 : golv + q.r * 0.3, { p, bak } = fallet(x, y, z, f, q.nr % 2 ? 1 : -1, q.syns * FALLER);
      regn.lagg(p, q.r * 0.72, 1, t * 2.6 + q.nr, bak, q.r * 6.4 * klam((1 - f) * 5), klam(f * 5));
      // Den på taket får sitt märke på taket, så att Kåda ser när det är dags att hålla emot.
      regn.marke(x, pa ? N.hojd + 0.03 : golv + 0.07, z, q.r * (pa ? 0.72 : 1), f);
      gnistor.lagg(p[0], p[1], p[2], q.r * 3.4, GLOD, 0.5);
      if (tick(t, dt) && floor(t * 60) % 2) gnistor.skicka([p[0] + (slump(floor(t * 60), q.nr) - 0.5) * q.r, p[1], p[2]], [bak[0] * 3, bak[1] * 3, bak[2] * 3], 0.42, GLOD, 0.9);
      if (q.mal === 'hund' || pa) m.lampa.vid([x, y + 2, z + 1], klam(f - 0.4) * 0.8);
    }
    // Det som slog ner i den här bilden.
    for (const q of w.slog) {
      if (q.nr <= sedd) continue;
      if (q.mal !== 'locket') small(q.x, mark.under(q.x, q.z), q.z, q.r * 0.85), krossas.push({ x: q.x, z: q.z, r: q.r, nr: q.nr, t: 0 });
      else if (w.traff.holl) studsar.push({ p: [q.x, N.hojd + q.r * 0.7, q.z], v: [(Math.sign(q.x - e.x) || 1) * 3.6, 5.6, 0.6], r: q.r * 0.72, t: 0 }), gnistor.skur([q.x, N.hojd + 0.1, q.z], 26, 4.5, 0.5, GLOD, 0.9);
      else krossas.push({ x: q.x, z: q.z, r: q.r, nr: q.nr, t: 0, tak: true }), skrap.kasta(q.x, N.hojd - 0.3, q.z, 8, 3, 0.14), stoft.krans(q.x, N.hojd - 0.2, q.z, 10, N.tak * 0.6, 2.4, 0.4, 1.3, '#cfd0e2'), stoft.krans(q.x, 0, q.z, 8, 0.8, 2.2, 0.36, 1.2);
    }
    sedd = max(sedd, ...w.slog.map((q) => q.nr));
    for (let n = studsar.length; n--; ) {
      const q = studsar[n], golv = mark.under(q.p[0], q.p[2]);
      q.t += dt;
      q.v[1] -= 7.5 * dt;
      for (let i = 0; i < 3; i++) q.p[i] += q.v[i] * dt;
      if (q.p[1] < golv + q.r * 0.5) small(q.p[0], golv, q.p[2], 0.6), krossas.push({ x: q.p[0], z: q.p[2], r: q.r / 0.72, nr: 0, t: 0 }), studsar.splice(n, 1);
      else regn.lagg(q.p, q.r, 0.9, t * 7, [-q.v[0], -q.v[1], -q.v[2]], q.r * 2.4, 0.5);
    }
    for (let n = krossas.length; n--; ) {
      const q = krossas[n], golv = q.tak ? N.hojd : mark.under(q.x, q.z), kvar = 1 - q.t / 0.16;
      if (kvar > 0) regn.lagg([q.x, golv + q.r * 0.3 * kvar, q.z], q.r * 0.72 * kvar, 1, t * 2.6 + q.nr);
      if (!q.tak) regn.marke(q.x, golv + 0.07, q.z, q.r, 1, 1 - q.t / 0.4);
      if ((q.t += dt) > 0.4) krossas.splice(n, 1);
    }

    // Jättestenen: först genom himlen, och sedan upp och ner mellan taket och berget.
    const j = w.jatte;
    if (j?.del === 'faller') {
      const f = klam((j.t - sen) / j.tid), [x, , z] = j.till, { p, bak } = fallet(x, N.hojd + J.r, z, f, -0.7, j.tid * 30);
      regn.marke(x, mark.under(x, z) + 0.06, z, J.r * 1.1, f);
      regn.lagg(p, J.r, 1, t * 1.1, bak, J.r * 6.5 * klam((1 - f) * 7), klam(f * 4));
      gnistor.lagg(p[0], p[1], p[2], J.r * 5, GLOD, 0.6);
      if (tick(t, dt)) gnistor.skicka([p[0] + (slump(floor(t * 60), 1) - 0.5) * J.r * 1.4, p[1], p[2]], [bak[0] * 4, bak[1] * 4, bak[2] * 4], 0.7, GLOD, 1.4);
      m.lampa.vid([x, 4, z + 2], klam(f * 1.6 - 0.5) * 1.5);
      forra = null;
      eld = [0, 0, 0];
    } else if (j) {
      const q = jamn.lage(vy.andel), p = (Math.abs(q[0]) > 900 ? w.jattens()! : q) as P3, fart: P3 = forra && dt ? [(p[0] - forra[0]) / dt, (p[1] - forra[1]) / dt, (p[2] - forra[2]) / dt] : [0, 0, 0], iVag = j.del === 'mot' || j.del === 'in';
      // Elden runt den växer och krymper mjukt när den studsar.
      eld = eld.map((q, i) => q + (fart[i] - q) * (1 - exp(-dt * 14))) as P3;
      const hur = hypot(...eld);
      regn.lagg(p, J.r, 0.95 + 0.05 * sin(t * 5), t * (j.del === 'hanger' ? 0.5 : iVag ? 3 : 1.1), hur > 5 ? [-eld[0], -eld[1], -eld[2]] : null, min(J.r * 4, hur * 0.32), klam((hur - 5) / 9) * 0.85);
      if (j.del === 'ner' || j.del === 'ater' || j.del === 'lagt') regn.marke(j.till[0], mark.under(j.till[0], j.till[2]) + 0.06, j.till[2], J.r * 1.1, klam((j.t - sen) / j.tid), klam(j.t * 4));
      gnistor.lagg(p[0], p[1], p[2] + J.r * 0.6, J.r * 4.2, GLOD, 0.4 + 0.1 * sin(t * 5));
      if (tick(t, dt) && floor(t * 60) % (iVag ? 1 : 5) === 0) gnistor.skicka([p[0] + (slump(floor(t * 60), 2) - 0.5) * J.r * 1.8, p[1] + (slump(floor(t * 60), 3) - 0.5) * J.r, p[2]], [0, -0.8, iVag ? 4 : 0.4], 0.5, GLOD, 1.1);
      m.lampa.vid([p[0], p[1] - 1.5, p[2] + 2], 1.1);
      forra = sist = [...p];
    } else forra = null;
    if (w.traff.sen < nyss && w.traff.stor) gnistor.skur([kada.x, N.hojd, kada.z], 54, 7, 0.62, GLOD, 1.1), stoft.krans(kada.x, 0, kada.z, 9, 2, 4.4, 0.24, 0.7, '#cfd0e2');
    const smallde = w.traff.sen < nyss;
    nyss = w.traff.sen;

    // När berget klyvs går jättestenen i glödande bitar som far åt alla håll och krymper.
    const klyvt = w.lage === 'klyvs' ? w.t : w.lage === 'klar' ? w.t + N.klyvs : -1;
    if (klyvt >= 0 && klyvt < 2.4) for (let n = 0; n < 9; n++) {
      const a = n * 2.4 + 0.6, ut = 3.4 + slump(n, 1) * 4.6, T = max(0, klyvt - sen), x = b.x + sin(a) * ut * T, z = b.fram + 1 + (0.4 + slump(n, 2)) * 3.2 * T * (n % 3 ? 1 : -1.6), golv = mark.under(x, z), y0 = b.y + (4 + slump(n, 3) * 5) * T - 4.2 * T * T, s = (0.42 + slump(n, 4) * 0.5) * klam((2.4 - klyvt) / 1.1);
      regn.lagg([x, max(golv + s * 0.4, y0), z], s, 1 - 0.5 * klam(klyvt / 2), t * 4 + n, y0 > golv + s ? [-sin(a) * ut, -(4 + slump(n, 3) * 5) + 8.4 * T, -1] : null, s * 3, 0.7 * klam(1 - klyvt));
    }
    // Själva stenen krymper in i ljuset i stället för att försvinna.
    const rest = 1 - max(0, klyvt - sen) / 0.22, het = hypot(...eld);
    if (sist && klyvt >= 0 && rest > 0) regn.lagg(sist, J.r * rest, 1, t * 3, het > 5 ? [-eld[0], -eld[1], -eld[2]] : null, min(J.r * 4, het * 0.32) * rest, klam((het - 5) / 9) * 0.85 * rest);
    if (klyvt >= 0 && spranger > 2) (spranger = 0), klyvt < 0.3 && small(b.x, 0, b.fram + 1, 2);
    regn.klart();
    skrap.rita(dt);

    // ---------- Hundarnas ställningar ----------
    const stor = hundar[r.kada], liten = hundar[r.echo], sedan = w.traff.sen;
    if (w.lage === 'lyfter') stor.hallning = { ...stor.hallning, haller: true, fart: 0, ligger: 0.3 * sin(klam(w.t / N.lyft) * PI), titta: { sida: 0, upp: 0.45 } };
    else if (w.uppe) {
      // Går han hålls svansen stilla uppåt. Tar han emot spjärnar han med benen, och trycks han ner ligger han nästan platt.
      const stot = w.traff.holl ? sin(klam(sedan / 0.3) * PI) * (w.traff.stor ? 0.5 : 0.3) : 0, platt = w.nere > 0 ? mjuk(sedan / 0.09) * mjuk(w.nere / 0.4) : 0;
      stor.hallning = { ...stor.hallning, haller: w.haller, ligger: max(platt * 0.86, (w.haller ? 0.2 : 0) + stot), ...(w.haller || w.nere > 0 ? { fart: 0 } : {}), ...(final && j && !platt ? { titta: { sida: 0, upp: 0.5 } } : {}) };
    }
    if (final && j && j.del !== 'mot') liten.hallning = { ...liten.hallning, titta: { sida: 0, upp: 0.55 } };
    w.kast.forEach((q, i) => {
      const nere = !!q && q.satt > 0;
      if (nere && satt[i] <= 0) stoft.krans(h[i].x, h[i].y, h[i].z, 12, 0.4, 2.6, 0.4, 1.4);
      satt[i] = mot(satt[i], nere ? 1 : 0, dt, nere ? 24 : 9);
      if (satt[i] < 0.02) return void (satt[i] = 0);
      sitter(hundar[i], satt[i]);
      // Några stjärnor snurrar runt huvudet på den som just satte sig.
      if (nere) for (let n = 0; n < 4; n++) { const a = t * 5 + (n * PI) / 2, g = hundar[i].f.g.position, y = r.v.typer[i].kropp.hojd * 1.35; gnistor.lagg(g.x + sin(a) * 0.42, g.y + y + sin(a * 2) * 0.05, g.z + cos(a) * 0.42, 0.7, GLOD, 0.8); }
    });

    // ---------- Vad de ska göra ----------
    const [lx, lz] = w.lock, vantar = w.lage === 'vantar' && !vy.film, bort = hypot(k.x - lx, k.z - lz);
    knapp.g.position.set(lx, 2.5, lz);
    knapp.rita(t, dt, vantar && bort < 15, bort < N.nar);
    ligger.g.position.set(lx, mark.under(lx, lz) + 0.05, lz);
    ligger.rita(t, dt, { visa: vantar && bort < 18, nara: bort < N.nar });
    // Snart slår något i taket: håll emot. Ringen syns tills han har känt på det, och sedan bara när det är dags.
    const slag = final ? w.landar : w.stenar.some((q) => q.mal === 'locket') ? w.takt.kvar : null, dags = w.uppe && slag !== null && slag < 1.35 && slag > -0.05, efter = sedan < 0.35 && w.haller;
    if (smallde) w.traff.holl ? tagit++ : (tagit = 0);
    hall.g.position.set(kada.x, mark.under(kada.x, kada.z) + 0.06, kada.z);
    hall.rita(t, dt, { visa: dags || efter, nara: true, haller: w.haller });
    hallknapp.g.position.set(kada.x, N.hojd + 1.15, kada.z);
    hallknapp.rita(t, dt, dags && tagit < 2, true);
    // Tassarna: dit Kåda ska med taket, och platsen där Echo är trygg.
    const n = w.nasta(), dit = final ? (j && j.del !== 'mot' && j.del !== 'in' ? w.slaget : null) : w.lage === 'bar' && n >= 0 && w.bars < 0 ? w.d.ungar[n].sta : null, langt = dit ? hypot(dit[0] - k.x, dit[1] - k.z) : 0;
    hits = mot(hits, dit && langt > (final ? 0.55 : 1.1) ? 1 : 0, dt, 8);
    hit.visible = hits > 0.03;
    if (dit) hit.position.set(dit[0], mark.under(...dit) + 0.05, dit[1]);
    hit.scale.setScalar(max(0.001, hits));
    // Jättestenen hänger: Echo ska ut bakom Kåda. Annars ska han in under taket när något är på väg ner.
    const han = hundar[r.echo].f.g.position, stenen = jamn.lage(vy.andel), sikt = w.siktmal(e)[0] && Math.abs(stenen[0]) < 900 ? stenen as P3 : w.siktmal(e)[0], ute = final && j && (j.del === 'upp' || j.del === 'hanger' || (j.del === 'faller' && w.spricka === 0 && j.tid - j.t < 0)), sx = w.slaget[0] - b.x, sz = w.slaget[1] - b.fram, l = hypot(sx, sz), sida = Math.sign(e.x - k.x) || 1;
    const in__ = w.uppe && !w.kast[r.echo] && !w.skyddad(e) && slag !== null && slag < 1.7 && slag > 0;
    // 0 är ute bakom Kåda, och 1 och -1 var sin sida under taket.
    const ins = echos.steg(ute ? 0 : in__ ? sida : null, dt);
    in_.visible = ins > 0.03;
    if (echos.pa) in_.position.set(kada.x + echos.pa * 1.02, 0.06, kada.z + 0.35);
    else in_.position.set(w.slaget[0] + (sx / l) * J.sta, 0.06, w.slaget[1] + (sz / l) * J.sta);
    in_.position.y = mark.under(in_.position.x, in_.position.z) + 0.06;
    in_.scale.setScalar(max(0.001, ins));
    // Prickarna visar vart stenen far om han skäller nu. Träffar den sprickan är de större.
    const flyger = r.ringar.some((q) => q.jakt && !q.slut), mal = sikt && !flyger ? w.traffen(sikt[0] - han.x, sikt[2] - han.z, sikt) : null;
    syns = mot(syns, mal ? 1 : 0, dt, 12);
    trott = mot(trott, mal?.ratt ? 1 : 0, dt, 9);
    skall.g.position.set(han.x, han.y + 1.9, han.z);
    skall.rita(t, dt, !!mal?.ratt, true);
    rad.rita(t, sikt && mal ? Array.from({ length: 14 }, (_, i): P3 => { const f = (i + 1) / 14, F = mellan(0.24, 1, f); return [mellan(sikt[0], mal.x, F), mellan(sikt[1], b.y, F) + 2 * F * (1 - F), mellan(sikt[2], b.fram + 0.3, F)]; }) : [], syns, 2.2 + trott);
    traff.visible = syns > 0.03 && !!mal;
    if (mal) traff.position.set(mal.x, b.y, b.fram + 0.9), traff.scale.setScalar(2.6 + 0.4 * sin(t * 6)), (traff.material.uniforms.styrka.value = syns * (0.5 + 0.3 * trott));
    spranger += dt;
  });
}
