import * as THREE from 'three';
import { INST } from '../installningar';
import { boll, cyl, glsl, ihop, kantad, lada, malat, pa, sak, slump, utanSkugga } from './former';
import { tassmarke, VEMFARG } from './ringar';
import { Band, BLATT, CITRON, GULT, klam, MAN, manssten, mellan, mjuk, mot, skenet, stenband, tick, trestegs, VITT, type Man, type P3 } from './rymdform';
import { Prickrad, Stjarnbarn } from './svavvy';
import { Handlingsknapp } from './symbol';

/** Krafterna på månen i bild: vipporna, tyngdstenarna, högarna av stjärnstoft, strimman efter en komet, skalet av kristall och fyrens tre stjärnor. */
const { sin, cos, PI, abs, min, max, hypot, floor, sqrt } = Math, K = INST.rymd.kraft, VEM = ['skall', 'klibb'] as const;
const LILA = new THREE.Color('#a86bff'), TUNG = ['#6b4aa8', '#4a3180', '#2c1c58'] as const;
/** Så mycket av en kraft som syns: hel, och sedan borta i tre steg de sista sekunderna. */
const kvar = (s: number) => (s <= 0 ? 0 : trestegs(1 - s / 2.4 - 1e-3));

export function krafterna(m: Man) {
  const q = m.r.krafter;
  q.d.vippor.forEach((_, n) => vippan(m, n as 0 | 1));
  q.d.stoft.forEach((_, n) => stofthogen(m, n));
  for (const i of [0, 1] as const) strimman(m, i);
  svavstenen(m);
  skalet(m);
  fyren(m);
  knapparna(m);
}

// ---------- Vippan och tyngdstenen ----------
/** Hällen som väger över en rund sten, med en blå tass på Echos ände och en gul på Kådas. */
function vippan(m: Man, n: 0 | 1) {
  const { vy, r, gnistor } = m, q = r.krafter, v = q.d.vippor[n], L = K.lang + 0.35, g = vy.lagg(new THREE.Group(), v.x, v.topp, v.z), hall = new THREE.Group();
  const kant = (s: number, f: string) => kantad(pa(lada(0.3, 0.2, 1.36, f, 0.05), s * (L - 0.75), 0, 0));
  hall.add(sak(ihop([kantad(lada(L * 2, 0.16, 1.3, MAN.ljus, 0.07)), kant(-1, VEMFARG.skall), kant(1, VEMFARG.klibb), kantad(pa(lada(0.5, 0.22, 1.34, MAN.skugga, 0.05), 0, 0, 0))]), 0.045));
  const marken = VEM.map((f, i) => { const t = new THREE.Mesh(tassmarke(f, 1.25), malat); t.position.set((i ? 1 : -1) * (K.lang + 0.02), 0.09, 0); t.receiveShadow = true; return t; });
  hall.add(...marken);
  const sats = new THREE.Mesh(tassmarke('klibb', 1.5), malat), [sx] = q.sats(n);
  sats.position.set(sx - v.x, 0.03, 0);
  g.add(sak(ihop([kantad(pa(cyl(0.3, 0.3, 1.1, MAN.skugga, 18), 0, 0.02, 0, [PI / 2, 0, 0])), ...[-1, 1].map((s) => kantad(pa(boll(0.3, MAN.yta, 12), 0, 0.02, s * 0.62)))]), 0.045), hall, sats);
  // Tyngdstenen: mörk och lila, med Kådas band runt.
  const sten = new THREE.Group(), R = K.sten, form = manssten(R, 41 + n, { ton: TUNG });
  sten.add(sak(ihop([form, ...stenband((y) => sqrt(max(0.01, R * R - y * y)), -0.1, 0.1, VEMFARG.klibb, 10)]), 0.05));
  const glans = skenet('#a86bff', 3.4, 0.5), u = (glans.material as THREE.ShaderMaterial).uniforms.styrka;
  vy.rot.add(sten, glans);
  const hem = new THREE.Vector3(v.sten[0], v.topp + R * 0.92 + m.mark.under(...v.sten), v.sten[1]), p = new THREE.Vector3(), fran = hem.clone(), taget = hem.clone();
  let nere = 0, stot = 0, upp = 0, storlek = 1, burits = false;
  m.efter.push(({ hundar }, t, dt) => {
    const lage = q.stenar[n], bars = q.buren === n, nara = abs((r.v.hundar[0].z + r.v.hundar[1].z) / 2 - v.z) < 34;
    sten.visible = glans.visible = nara;
    if (!nara) return;
    const lut = q.lut[n];
    if (lut > 0.9 && nere <= 0.9) {
      stot = 1;
      for (let i = 0; i < 9; i++) m.stoft.puff(p.set(v.x + K.lang, v.topp + 0.1, v.z).clone(), [cos(i * 0.7) * 1.7, 0.5, sin(i * 0.7) * 1.7], 0.26, 0.9, '#e6e9f6');
    }
    nere = lut;
    stot = max(0, stot - dt * 2.2);
    const hog = q.hojd(n, 1), lag = q.hojd(n, -1);
    hall.position.y = (hog + lag) / 2 - 0.09;
    hall.rotation.z = Math.atan2(hog - lag, K.lang * 2) + sin(t * 40) * 0.012 * stot;
    // På ryggen sjunker den ner lite för varje steg han tar. Sedan flyger den hem i en båge.
    const rygg = hundar[r.kada].f.g.position, styrka = bars ? kvar(q.tung) : 0;
    upp = bars ? min(1, upp + dt / 0.3) : 0;
    if (bars) p.set(rygg.x, rygg.y + 1.56 + 0.04 * sin(t * 9) * klam(hypot(r.v.hundar[r.kada].vx, r.v.hundar[r.kada].vz) / 2), rygg.z + 0.05);
    else {
      const f = mjuk(lage.hem);
      if (burits) fran.copy(sten.position);
      p.lerpVectors(fran, hem, f);
      p.y += sin(f * PI) * 1.6 * (lage.hem < 1 ? 1 : 0);
    }
    // När han tar den far den i en liten båge upp på ryggen, och sedan sitter den fast där. Därifrån flyger den hem.
    if (bars && upp < 1) sten.position.lerpVectors(taget, p, mjuk(upp)).setY(mellan(taget.y, p.y, mjuk(upp)) + sin(upp * PI) * 0.5);
    else sten.position.copy(p);
    if (!bars) taget.copy(p);
    burits = bars;
    const vrid = (bars ? hundar[r.kada].f.g.rotation.y : n) - sten.rotation.y;
    sten.rotation.y += Math.atan2(sin(vrid), cos(vrid)) * (upp === 1 ? 1 : min(1, dt * 8));
    storlek = mot(storlek, bars ? 0.86 : 1, dt, 12);
    sten.scale.setScalar(storlek);
    glans.position.copy(sten.position);
    u.value = mot(u.value, bars ? 0.2 + 0.7 * styrka : q.klar(n) ? 0 : 0.3 + 0.08 * sin(t * 2), dt, 9);
    // Medan han är tung dras stoftet in mot stenen.
    if (bars && styrka > 0.2 && tick(t, dt)) {
      const k = floor(t * 60), a = slump(k, 3) * PI * 2, y = slump(k, 4) * 1.6 - 0.8;
      if (slump(k, 9) < 0.35 + 0.5 * styrka) gnistor.skicka([p.x + cos(a) * 1.4, p.y + y, p.z + sin(a) * 1.4], [-cos(a) * 1.9, -y * 1.4, -sin(a) * 1.9], 0.3, LILA, 0.6);
    }
  });
}

// ---------- Stjärnstoftet ----------
/** En hög av stjärnstoft med små stjärnor i, i färgen på den som kan rulla sig i den. */
function stofthogen(m: Man, k: number) {
  const { vy, r, gnistor } = m, q = r.krafter, [x, z] = q.d.stoft[k], i = k ? r.echo : r.kada, farg = VEMFARG[VEM[k ? 0 : 1]], ljus = new THREE.Color(farg);
  const knopp = (n: number) => { const a = n * 2.4, ut = 0.2 + 0.085 * n; return kantad(pa(boll(0.13 + slump(n, 7) * 0.09, n % 3 ? farg : MAN.vit, 10), cos(a) * ut, 0.4 - ut * 0.36, sin(a) * ut)); };
  const g = vy.lagg(new THREE.Group(), x, m.mark.under(x, z), z), hog = new THREE.Group();
  hog.add(sak(ihop([kantad(pa(boll(1, MAN.citron, 22), 0, 0, 0, [0, 0, 0], [1.05, 0.4, 0.95])), kantad(pa(boll(0.6, MAN.vit, 18), 0.1, 0.16, 0, [0, 0, 0], [1, 0.5, 0.95])), ...Array.from({ length: 10 }, (_, n) => knopp(n))]), 0.045));
  const glans = skenet(farg, 4.4, 0.5), u = (glans.material as THREE.ShaderMaterial).uniforms.styrka;
  glans.position.y = 0.4;
  g.add(hog, glans);
  let syns = 1, tagen = 0, forr = 0;
  vy.uppdatera.push((t, dt) => {
    if (!g.visible) return;
    const klar = k ? q.fyrklar : r.vakna.has(q.d.skal.lykta);
    tagen = q.laddad[i] > forr ? 1 : max(0, tagen - dt * 0.5);
    forr = q.laddad[i];
    syns = mot(syns, klar ? 0.45 : 1 - 0.45 * tagen, dt, 7);
    hog.scale.set(1, syns, 1);
    u.value = mot(u.value, klar ? 0.06 : 0.42 + 0.1 * sin(t * 2.2), dt, 5);
    if (klar) return;
    for (let n = 0; n < 7; n++) { const f = (t * 0.3 + n / 7) % 1, a = n * 2.4 + t * 0.4; gnistor.lagg(x + cos(a) * (0.3 + 0.7 * (1 - f)), 0.2 + f * 2, z + sin(a) * (0.3 + 0.7 * (1 - f)), 0.26, n % 2 ? ljus : CITRON, sin(f * PI) * 0.9); }
  });
}
/** Strimman efter den som är full av stjärnstoft: kort när den springer och lång när den far som en komet. */
function strimman(m: Man, i: 0 | 1) {
  const { vy, r, gnistor } = m, q = r.krafter, N = 26, band = new Band(N, 1.1, 1.6), farg = i === r.echo ? BLATT : GULT, spar = Array.from({ length: N }, () => new THREE.Vector3()), glans = skenet(i === r.echo ? VEMFARG.skall : VEMFARG.klibb, 3.6, 0), u = (glans.material as THREE.ShaderMaterial).uniforms.styrka;
  const f1 = new THREE.Color(), nu = new THREE.Vector3();
  let syns = 0, fart = 0;
  vy.rot.add(band.m, glans);
  m.efter.push(({ hundar, kam }, t, dt) => {
    const h = r.v.hundar[i], fl = q.flyg[i], far = fl?.typ === 'komet' || fl?.typ === 'fyr', p = hundar[i].f.g.position, hojd = i === r.echo ? 0.5 : 0.85;
    syns = mot(syns, far ? 1 : kvar(q.laddad[i]), dt, 10);
    fart = mot(fart, far ? 1 : 0, dt, 6);
    band.m.visible = glans.visible = syns > 0.02;
    nu.set(p.x, p.y + hojd, p.z);
    if (!band.m.visible || spar[0].distanceTo(nu) > 5) for (const s of spar) s.copy(nu);
    if (!band.m.visible) return;
    // Varje led följer den framför, och lyfter lite när hunden står still.
    spar[0].copy(nu);
    for (let n = 1; n < N; n++) { const s = spar[n]; s.lerp(spar[n - 1], min(1, dt * mellan(26, 17, fart))); s.y += dt * 0.25 * (1 - fart) * (n / N); }
    band.satt(spar, (f) => mellan(0.34, 0.62, fart) * (1 - f * 0.85) * syns, (f) => [f1.copy(CITRON).lerp(farg, klam(f * 1.6)), syns * (1 - f) * 0.95], kam.position);
    glans.position.copy(nu);
    u.value = syns * (0.45 + 0.35 * fart);
    m.lampa.vid([nu.x, nu.y + 0.4, nu.z + 0.6], syns * 0.4);
    const k = floor(t * 60);
    if (tick(t, dt) && slump(k, i + 1) < 0.3 + 0.65 * fart) gnistor.skicka([nu.x + (slump(k, 2) - 0.5) * 0.7, nu.y + (slump(k, 3) - 0.5) * 0.7, nu.z], [(slump(k, 4) - 0.5) * 1.2 + h.vx * 0.1, 0.3, fart * 2.4], 0.34, slump(k, 5) > 0.5 ? farg : CITRON, 0.9);
  });
}

// ---------- Det som väntar på krafterna ----------
/** Den lilla stenen högt uppe som det första stjärnbarnet sover på. */
function svavstenen(m: Man) {
  const [x, y, z] = m.r.krafter.d.barn.plats, g = m.vy.lagg(new THREE.Group(), x, y, z), sten = sak(manssten(0.72, 57, { platt: 0.55 }), 0.05);
  g.add(sten);
  m.vy.uppdatera.push((t) => { sten.position.y = -0.86 + sin(t * 1.1) * 0.05; sten.rotation.y = t * 0.1; });
}
/** Ett skal av kristall i tjugo bitar runt stjärnbarnet. Bitarna far isär när Kåda träffar det, och går ihop igen när det läker. */
function skalet(m: Man) {
  const { vy, r, gnistor } = m, q = r.krafter, { lykta } = q.d.skal, form = new THREE.IcosahedronGeometry(1.3, 0), pos = form.attributes.position, mitt = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 3) for (let k = 0; k < 3; k++) { const c = (pos.getComponent(i, k) + pos.getComponent(i + 1, k) + pos.getComponent(i + 2, k)) / 3; for (let j = 0; j < 3; j++) mitt[(i + j) * 3 + k] = c; }
  const hornen = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) hornen[i * 3 + (i % 3)] = 1;
  form.setAttribute('mitt', new THREE.BufferAttribute(mitt, 3)).setAttribute('horn', new THREE.BufferAttribute(hornen, 3));
  const u = { ut: { value: 0 }, syns: { value: 1 } }, g = new THREE.Mesh(form, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'uniform float ut;attribute vec3 mitt,horn;varying vec3 vH,vN,vV;void main(){vec3 n=normalize(mitt),p=mitt+(position-mitt)*(1.-.35*ut)+n*ut*1.25;vec4 mv=modelViewMatrix*vec4(p,1.);vH=horn;vN=normalize(normalMatrix*n);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    // Kanterna är vita och tjocka, så att det syns att det är något hårt i vägen.
    fragmentShader: `uniform float syns;varying vec3 vH,vN,vV;void main(){float k=min(vH.x,min(vH.y,vH.z)),e=1.-smoothstep(.022,.04,k),d=abs(dot(normalize(vN),normalize(vV))),g=smoothstep(.86,.98,d);
vec3 f=mix(${glsl('#a06bff')},${glsl('#c9f0ff')},smoothstep(.1,.9,d));f=mix(f,vec3(1.),max(e,g*.7));gl_FragColor=vec4(f,syns*max(e*.8,mix(.34,.1,d)+g*.2));
#include <colorspace_fragment>
}`,
  }));
  g.renderOrder = 4;
  g.frustumCulled = false;
  vy.rot.add(g);
  let ut = 0, forr = 0, vrid = 0;
  vy.uppdatera.push((t, dt) => {
    const vaken = r.vakna.has(lykta), [x, y, z] = q.skalet();
    if (q.oppen > 0 && forr <= 0) gnistor.skur([x, y, z], 34, 4.6, 0.42, VITT, 1.5);
    forr = q.oppen;
    // Strax innan det läker drar sig bitarna inåt i tre steg.
    ut = mot(ut, vaken ? 1.9 : q.oppen > 0 ? 0.45 + 0.55 * kvar(q.oppen * 2) : 0, dt, 9);
    u.ut.value = ut;
    u.syns.value = mot(u.syns.value, vaken ? 0 : 1, dt, 2.4);
    g.visible = u.syns.value > 0.02 && abs((r.v.hundar[0].z + r.v.hundar[1].z) / 2 - z) < 46;
    vrid += dt * 0.5;
    g.position.set(x, y + sin(t * 1.7) * 0.06, z);
    g.rotation.set(0.3 * sin(t * 0.6), vrid, 0);
  });
}
/** Fyrens tre stjärnor över den sista kratern. När alla lyser rinner ljuset ner till stenarna, och då vaknar de. */
function fyren(m: Man) {
  const { vy, r, gnistor } = m, q = r.krafter, { stjarnor } = q.d.fyr, rad = new Prickrad(40);
  const barn = stjarnor.map(([x, y, z], n) => { const b = new Stjarnbarn(0.62, n + 5, q.tand[n], true), g = vy.lagg(new THREE.Group(), x, y, z); g.add(b.g); return { b, g, f: q.tand[n] ? 9 : 0 }; });
  vy.rot.add(rad.g);
  let syns = 0, ner = q.fyrklar ? 9 : 0;
  vy.uppdatera.push((t, dt) => {
    barn.forEach(({ b, g }, n) => {
      if (!g.visible) return;
      const [x, y, z] = stjarnor[n], tand = q.tand[n], hopp = b.rita(t, dt, tand);
      b.g.position.set(sin(t * 0.9 + n * 2) * 0.12, hopp * 0.6 + sin(t * 1.4 + n) * 0.12, 0);
      if (tand && barn[n].f < 0.05) gnistor.skur([x, y, z], 30, 4, 0.44, CITRON, 1.7);
      barn[n].f = tand ? barn[n].f + dt : 0;
      if (tand) m.lampa.vid([x, y, z + 1], 0.3);
    });
    // Ljuset rinner från stjärnorna ner till den första stenen och vidare längs stigen.
    if (q.fyrklar && ner < 2.6) {
      ner += dt;
      const { stenar } = r.d.ljusstenar;
      for (let k = 0; k < 24; k++) {
        const f = ner / 1.9 - k * 0.025, [x, y, z] = stjarnor[k % 3], [a, b] = stenar[k % 3];
        if (f > 0 && f < 1) gnistor.lagg(mellan(x, a, mjuk(f)), mellan(y, 0.1, f * f), mellan(z, b, mjuk(f)), 0.55, k % 2 ? CITRON : VITT, 1);
      }
    }
    // När Echo är laddad och står rätt visar prickarna vägen genom stjärnorna.
    const [ex, ez] = q.echoande(1), redo = !q.fyrklar && q.pa(1) && q.full(r.echo);
    syns = mot(syns, redo ? 1 : 0, dt, 7);
    const noder: P3[] = [[ex, 0.8, ez], ...stjarnor];
    rad.rita(t, syns > 0.03 ? Array.from({ length: 36 }, (_, k): P3 => { const s = min(noder.length - 1.001, (k / 36) * (noder.length - 1)), n = floor(s), f = s - n, a = noder[n], b = noder[n + 1]; return [mellan(a[0], b[0], mjuk(f)), mellan(a[1], b[1], n ? mjuk(f) : sin((f * PI) / 2)), mellan(a[2], b[2], f)]; }) : [], syns);
  });
}

/** Knappen visas där den gör nytta just nu, för en hund i taget. */
function knapparna(m: Man) {
  const { vy, r } = m, q = r.krafter, knappar = VEM.map((v) => new Handlingsknapp(v, 0.78));
  knappar.forEach((k) => (utanSkugga(k.g), vy.rot.add(k.g)));
  m.efter.push(({ hundar }, t, dt) => {
    const h = r.v.hundar, e = h[r.echo], k = h[r.kada], nara = (a: { x: number; z: number }, x: number, z: number) => hypot(a.x - x, a.z - z);
    const over = (i: 0 | 1, upp: number): P3 => { const { x, y, z } = hundar[i].f.g.position; return [x, y + upp, z]; };
    let blatt: [P3, boolean] | null = null, gult: [P3, boolean] | null = null;
    q.d.vippor.forEach((v, n) => {
      if (q.klar(n) || abs(e.y - v.topp) > 7 || max(nara(e, v.x, v.z), nara(k, v.x, v.z)) > 13) return;
      const [sx, sz] = q.sats(n), pa = q.pa(n) && (!n || q.full(r.echo));
      if (q.tung > 0) { if (pa && !q.flyg[r.kada]) gult = [[sx, v.topp + 2.5, sz], nara(k, sx, sz) < 1]; }
      else if (q.stenar[n].hem >= 1 && !q.flyg[r.kada]) gult = [[v.sten[0], v.topp + 2.2, v.sten[1]], nara(k, ...v.sten) < K.sten + 1.3];
      if (n && !q.full(r.echo) && !q.flyg[r.echo]) blatt = [[q.d.stoft[1][0], 1.9, q.d.stoft[1][1]], nara(e, ...q.d.stoft[1]) < K.stoft.nar];
      // På toppen av flykten: skäll nu.
      const lykta = r.d.lyktor.find((l) => l.id === q.d.barn.lykta)!;
      if (!n && q.flyg[r.echo]?.typ === 'kast' && q.sikt(lykta, e)) blatt = [over(r.echo, 1.7), true];
    });
    const { skal, stoft, kant } = q.d, [x, , z] = q.skalet(0.75);
    if (!r.vakna.has(skal.lykta) && k.z < stoft[0][1] + 12 && k.z > z - 2) {
      if (q.oppen > 0) blatt = [over(r.echo, 1.7), true];
      else if (!q.flyg[r.kada]) gult = q.full(r.kada) ? [over(r.kada, 2.6), k.z < kant.kada + 2.5 && abs(k.x - x) < 3] : [[stoft[0][0], 2, stoft[0][1]], nara(k, ...stoft[0]) < K.stoft.nar];
    }
    [blatt, gult].forEach((s, i) => {
      if (s) knappar[i].g.position.set(...(s as [P3, boolean])[0]);
      knappar[i].rita(t, dt, !!s && !vy.film, !!s && (s as [P3, boolean])[1]);
    });
  });
}
