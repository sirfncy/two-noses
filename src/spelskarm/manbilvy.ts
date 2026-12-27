import * as THREE from 'three';
import { INST } from '../installningar';
import { HJUL } from '../regler/manbilen';
import { BIL, dynan, fjadern, glasen, hjulform, kablarna, Stanger, stommen, vimpeln } from './bilform';
import { sitter } from './doftvy';
import { farga, glsl, sak, slump, svarv, tiden } from './former';
import { manga } from './gardsdjur';
import { MORK, STAL } from './landarvy';
import { Uppstig, Vridpil } from './pilar';
import { Ring, VEMFARG } from './ringar';
import { Jamn, klam, mellan, mjuk, mot, SKALLJUS, tick, VITT, type Man } from './rymdform';
import { Slang } from './slang';
import { Handlingsknapp } from './symbol';
import { Virvel } from './virveln';

/**
 * Månbilen i bild. Hjulen följer marken var för sig på sina armar, allt ovanpå gungar på fjädrarna, och hundarna lyfter ur sätena när den faller.
 * Den rullar ut hopfälld: hjulen skjuter ut ett i taget, solcellen fälls ut som en solfjäder och till sist kommer Echos pall och antennen.
 */
const { sin, PI, abs, max, min, hypot, floor } = Math, { rymd: { bil: I } } = INST;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** En mjuk studs förbi målet och tillbaka. */
const plopp = (f: number) => { const q = klam(f); return 1 + 2.1 * (q - 1) ** 3 + 1.1 * (q - 1) ** 2; };
/** Så mycket längre ner ligger bilen när hjulen är infällda. */
const HOPFALLD = 0.3;
/** Så mycket får den luta i luften innan pilen kommer. */
const SNETT = 0.46;

/** Elden ur raketerna: en droppe av ljus som fladdrar. */
function lagan() {
  const form = farga(svarv([[0, 0], [0.13, 0.02], [0.17, 0.16], [0.13, 0.45], [0.06, 0.78], [0, 1]], '#ffffff', 16), '#ffffff'), kraft = new THREE.InstancedBufferAttribute(new Float32Array(2), 1);
  form.setAttribute('kraft', kraft);
  const m = new THREE.InstancedMesh(form, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tid: tiden },
    vertexShader: 'uniform float tid;attribute float kraft;varying float vF,vK;varying vec3 vN,vV;void main(){vK=kraft;vF=position.y;vec3 p=position;p.xz*=1.+.18*sin(tid*47.+p.y*9.)*p.y;vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader: `varying float vF,vK;varying vec3 vN,vV;void main(){float k=abs(dot(normalize(vN),normalize(vV)));vec3 f=mix(${glsl('#fffdf2')},${glsl('#8fd0ff')},smoothstep(0.,.35,vF));f=mix(f,${glsl('#3f8df0')},smoothstep(.3,.9,vF));gl_FragColor=vec4(f,vK*smoothstep(0.,.5,k)*(1.-smoothstep(.55,1.,vF)));
#include <colorspace_fragment>
}`,
  }), 2);
  m.frustumCulled = false;
  m.renderOrder = 4;
  return { m, kraft };
}

export function manbilen(m: Man) {
  const { vy, r, gnistor, stoft } = m, b = r.bilen, { d } = b;
  const g = new THREE.Group(), kropp = new THREE.Group(), jamn = new Jamn(r, () => [b.x, b.y, b.z, b.lut, b.nick, b.vinkel, b.vikt, b.tryck]);
  g.rotation.order = 'YXZ';
  vy.rot.add(g);
  g.add(kropp);
  const puls = { value: -9 }, kabel = kablarna(puls), dyna = sak(dynan(), 0.045), glas = new THREE.Mesh(glasen(), new THREE.MeshBasicMaterial({ vertexColors: true })), { lock } = m;
  kropp.add(sak(stommen(), 0.045), sak(kabel.form, 0.035, kabel.material), dyna, glas);
  // Fjädrarna: den stora under solcellen och en smal under Echos dyna.
  const fjadrar = manga(vy, fjadern(), 2, 0.11), hjulen = manga(vy, hjulform(), 4, 0.034), flamma = lagan();
  lock.fjader = { m: fjadrar.m, i: kropp };
  for (const q of [fjadrar, hjulen]) (q.m.frustumCulled = q.k.frustumCulled = false);
  kropp.add(fjadrar.m, fjadrar.k, flamma.m);
  g.add(hjulen.m, hjulen.k);
  // Armarna till hjulen, stötdämparna, och de gula stagen från Kådas platta ner till bakhjulen.
  const stanger = new Stanger([...Array<string>(8).fill(STAL), ...Array<string>(4).fill(MORK), VEMFARG.klibb, VEMFARG.klibb, STAL, STAL]);
  g.add(stanger.g);
  // Antennen svajar: toppen släpar efter i världen, inte i bilen.
  const antenn = new Slang(10, 6, () => new THREE.Color(STAL), 0.03), vimpel = sak(vimpeln(), 0.03), leder = Array.from({ length: 10 }, () => V()), spets = V(), spetsfart = V();
  (vimpel.children[0] as THREE.Mesh).castShadow = false;
  kropp.add(antenn.g, vimpel);
  let spetsNy = true;
  // Tecknen.
  const upp = (['skall', 'klibb'] as const).map((v) => new Uppstig(vy.rot, v)), hall = new Ring(0.66, 'klibb', 'hall'), knappar = (['skall', 'klibb'] as const).map((v) => new Handlingsknapp(v, 0.78, 60)), pil = new Vridpil('klibb', 2.75);
  kropp.add(hall.g);
  vy.rot.add(knappar[0].g, knappar[1].g, pil.g);
  vy.grepp.set(d.id, () => { const p = kropp.localToWorld(V(BIL.stolpe[0], 1.56, BIL.stolpe[1])); return { p: [p.x, p.y, p.z], r: 0.09, ut: 0.4 }; });

  const o = new THREE.Object3D(), hjul = [0, 1, 2, 3].map(() => ({ y: 0, varv: 0 })), nav = [0, 1, 2, 3].map(() => V()), p = V(), q = V(), slack = new THREE.Color('#9a93a6'), varm = new THREE.Color('#fff0c2');
  const forrSpar = new THREE.Vector2(b.x, b.z), virveln = new Virvel(m);
  vy.rot.add(virveln.g);
  let sjunk = 0, vsjunk = 0, svav = [0, 0], tand = b.lage === 'gomd' ? 0 : 1, lyser = 0, snurr = 0, vickar = false, forrSmall = 9, forrX = b.x, sistaSpar = b.z, styrs = 0, spolad = 9;

  m.efter.push(({ hundar, kam }, t, dt) => {
    const h = r.v.hundar, langt = min(...h.map((k) => abs(k.z - b.z))), vaknar = r.landaren.lage === 'vaknar', { lage } = b;
    const syns = (lage !== 'gomd' || vaknar) && langt < 95;
    g.visible = lock.g.visible = syns;
    if (!syns) { knappar.forEach((k) => k.rita(t, dt, false)); pil.rita(t, dt, false, 1); upp.forEach((u) => u.rita(t, dt, null, false)); return; }
    const [x, y, z, lut, nick, vinkel, vikt, tryck] = jamn.lage(vy.andel), kor = lage === 'kor', iLuften = b.luft || !!b.bage;
    // Hopfälld i garaget, och utfälld en del i taget på vägen ut.
    const tid = lage === 'gomd' ? -1 : lage === 'ut' ? b.t - I.falls : 99;
    const hjulUt = (n: number) => plopp((tid - [0, 0.12, 0.24, 0.36][n]) / 0.34), sprid = (hjulUt(0) + hjulUt(1) + hjulUt(2) + hjulUt(3)) / 4;
    lock.ut = klam((tid - 0.4) / 0.55);
    const pallUt = plopp((tid - 0.8) / 0.35), antennUt = plopp((tid - 1) / 0.4);

    g.position.set(x, y - HOPFALLD * (1 - sprid), z);
    g.rotation.set(nick, vinkel, -lut);
    // Kroppen gungar på fjädrarna: ner när hjulen slår i och när Kåda trycker.
    if (b.small < forrSmall && b.small < 0.1) vsjunk -= 1.9;
    forrSmall = b.small;
    const vill = kor || lage === 'stannar' ? (iLuften ? 0.05 : -0.04 * tryck) : 0;
    vsjunk += ((vill - sjunk) * 130 - vsjunk * 11) * min(dt, 0.03);
    sjunk = klam(sjunk + vsjunk * min(dt, 0.03), -0.2, 0.12);
    kropp.position.y = sjunk;
    g.updateMatrixWorld(true);

    // Hjulen: vart och ett följer marken där det är. I luften hänger de.
    const u = lage === 'klar' ? 0 : b.u, dx = (x - forrX) / max(dt, 0.004);
    forrX = x;
    if (lage === 'klar') snurr = snurr > 1.1 ? snurr * Math.exp(-dt * 0.35) : 1.1;
    else snurr = lage === 'stannar' ? 15 : u / HJUL.r;
    styrs = mot(styrs, kor ? klam(-dx * 0.07, -0.45, 0.45) : 0, dt, 9);
    for (let n = 0; n < 4; n++) {
      const s = n % 2 ? 1 : -1, bak = n > 1, w = hjul[n], f = hjulUt(n), hx = s * mellan(0.6, HJUL.x, f), hz = mellan(bak ? 0.95 : -1, HJUL.z[bak ? 1 : 0], f), R = HJUL.r * mellan(0.52, 1, f);
      p.set(hx, R, hz).applyMatrix4(g.matrixWorld);
      const mark = lage === 'klar' || lage === 'stannar' && b.t > 1.1 ? null : lage === 'ut' || lage === 'gomd' || lage === 'vantar' ? y : b.mark(p.x, p.z), kvar = mark === null ? -0.2 : mark + R - p.y;
      w.y = klam(max(kvar, mot(w.y, -0.3, dt, 7)), -0.34, 0.36);
      w.varv += snurr * dt * (iLuften && kor ? 1.25 : 1);
      nav[n].set(hx, R + w.y, hz);
      o.position.copy(nav[n]);
      o.rotation.set(0, 0, 0);
      o.rotateY(bak ? 0 : styrs);
      o.rotateX(-w.varv);
      o.scale.setScalar(mellan(0.52, 1, f));
      o.updateMatrix();
      hjulen.m.setMatrixAt(n, o.matrix);
      // Armen: två stänger från ramen, och en dämpare snett uppåt.
      const inre = bak ? 0.98 : -1.02, rot = mellan(0.24, 0.42, f), ut = p.set(hx - s * 0.1, nav[n].y, hz);
      stanger.satt(n * 2, q.set(s * rot, 0.8 + sjunk, inre - 0.24), ut, 0.044);
      stanger.satt(n * 2 + 1, q.set(s * rot, 0.8 + sjunk, inre + 0.24), ut, 0.044);
      stanger.satt(8 + n, q.set(s * rot * 0.9, 0.94 + sjunk, inre), ut.lerp(q, 0.12), 0.066);
    }
    hjulen.m.instanceMatrix.needsUpdate = true;

    // Kådas platta på sin fjäder, och de gula stagen som trycker ner bakhjulen.
    const [px, pz] = BIL.plattan, ply = I.platta - 0.2 * tryck, paBilen = lage !== 'klar' && !(lage === 'stannar' && b.t > I.lossnar);
    if (paBilen) {
      kropp.updateMatrixWorld(true);
      lock.falla();
      lock.g.position.set(px, ply, pz);
      lock.g.rotation.set(0, 0, 0);
      lock.g.updateMatrix();
      lock.g.matrix.premultiply(kropp.matrixWorld);
      lock.g.matrix.decompose(lock.g.position, lock.g.quaternion, lock.g.scale);
    }
    const topp = paBilen ? ply - 0.08 : I.platta;
    [[px, BIL.golv - 0.02, pz, 0.33, topp - BIL.golv + 0.02], [BIL.pallen[0], BIL.golv + 0.1, BIL.pallen[1], 0.15, max(0.05, mellan(0.12, I.pall - 0.28 - BIL.golv - 0.1, pallUt) + sjunk * 0.6)]].forEach(([fx, fy, fz, fr, fh], n) => {
      if (!n && !paBilen) return;
      o.position.set(fx, fy, fz);
      o.rotation.set(0, 0, 0);
      o.scale.set(fr, fh, fr);
      o.updateMatrix();
      fjadrar.m.setMatrixAt(n, o.matrix);
    });
    fjadrar.m.instanceMatrix.needsUpdate = true;
    for (const s of [0, 1]) {
      const S = s ? 1 : -1;
      if (lock.ut > 0.5 && paBilen) stanger.satt(12 + s, q.set(S * 0.72, topp + sjunk, pz + 0.5), p.copy(nav[2 + s]).add(V(-S * 0.24, 0.02, 0)), 0.05);
      else stanger.satt(12 + s, q.set(S * 0.3, 0.85, pz), p.set(S * 0.3, 0.86, pz + 0.05), 0.02);
      // Styrstagen till framhjulen.
      stanger.satt(14 + s, q.set(S * 0.12, 0.82 + sjunk, -1.5), p.copy(nav[s]).add(V(-S * 0.18, 0.02, -0.12)), 0.03);
    }
    dyna.position.set(BIL.pallen[0], mellan(BIL.golv + 0.4, I.pall, pallUt) + sjunk * 0.6, BIL.pallen[1]);

    // Antennen: spetsen dras mot sin plats som en fjäder, och resten böjer sig efter den.
    const [ax, ay, az] = BIL.antenn, lang = 2.15 * antennUt;
    p.set(ax, ay + lang * 0.98 + 0.05, az + (1 - antennUt) * 1.2 + 0.12).applyMatrix4(kropp.matrixWorld);
    if (spetsNy || spets.distanceTo(p) > 2.5) spets.copy(p), spetsfart.set(0, 0, 0), (spetsNy = false);
    const sd = min(dt, 0.03);
    spetsfart.addScaledVector(q.subVectors(p, spets), 95 * sd).multiplyScalar(Math.exp(-sd * 3.2));
    // Den följer med i farten, annars skulle den ligga långt efter.
    spets.z -= (kor ? b.u : 0) * dt * 0.93;
    spets.x += dx * dt * 0.93 * +kor;
    spets.addScaledVector(spetsfart, sd);
    q.subVectors(spets, p);
    if (q.length() > 0.8) spets.copy(p).add(q.setLength(0.8));
    const topplokal = kropp.worldToLocal(p.copy(spets));
    leder.forEach((e, i) => { const f = i / 9; e.set(ax + (topplokal.x - ax) * f ** 1.9, ay + (topplokal.y - ay) * f, az + (topplokal.z - az) * f ** 1.9); });
    antenn.satt(leder, (i) => 0.036 - i * 0.0022);
    vimpel.position.copy(topplokal);
    vimpel.position.y -= 0.16;
    vimpel.scale.setScalar(max(0.01, antennUt));
    vimpel.rotation.set(0.1 * sin(t * 5.1), -PI / 2 + 0.28 * sin(t * 6.3) + 0.12 * sin(t * 9.7), 0.1 * sin(t * 4.3));

    // Strålkastarna är ögonen. De slås upp när garaget öppnas.
    tand = mot(tand, lage === 'gomd' ? (r.landaren.t > 1.5 ? 1 : 0) : 1, dt, 9);
    (glas.material as THREE.MeshBasicMaterial).color.lerpColors(slack, varm, tand * (lage === 'klar' ? 0.75 + 0.25 * sin(t * 1.7) : 1));
    if (tand > 0.1 && lage !== 'klar') for (const s of [-1, 1]) { p.set(s * 0.42, 1.36, -1.9).applyMatrix4(kropp.matrixWorld); gnistor.lagg(p.x, p.y, p.z, 1.3, varm, tand * 0.55); }
    if (lage === 'gomd') return tecken(false);

    // Raketerna: en ljuspuls genom kablarna, eld bakåt och en svans av stjärnstoft.
    if (b.raket < spolad) puls.value = -1.8;
    spolad = b.raket;
    puls.value = min(9, puls.value + dt * 26);
    const lange = b.bage ? (b.bage.stor ? 2.2 : 1.05) : 0.34, eld = b.raket < lange ? klam(b.raket / 0.06) * mjuk((lange - b.raket) / 0.3) : 0;
    lyser = mot(lyser, eld, dt, 22);
    flamma.m.visible = lyser > 0.02;
    const [rx, ry, rz] = BIL.raket;
    for (const s of [0, 1]) {
      const S = s ? 1 : -1, l = (0.75 + 0.95 * lyser + 0.16 * sin(t * 61 + s * 2)) * (b.bage?.stor ? 1.5 : 1);
      o.position.set(S * rx, ry - 0.07, rz + 0.24);
      o.rotation.set(PI / 2 + 0.16, 0, 0);
      o.scale.set(1, l, 1);
      o.updateMatrix();
      flamma.m.setMatrixAt(s, o.matrix);
      flamma.kraft.setX(s, lyser);
      if (lyser > 0.3 && tick(t, dt)) { p.set(S * rx, ry - 0.1, rz + 0.7).applyMatrix4(kropp.matrixWorld); const k = floor(t * 60); gnistor.skicka([p.x, p.y, p.z], [(slump(k, s) - 0.5) * 1.6, -0.5 + slump(k, s + 2) * 0.7, 2.6 + slump(k, s + 4) * 2], 0.42, slump(k, s + 6) > 0.5 ? SKALLJUS : VITT, 0.9); }
    }
    flamma.m.instanceMatrix.needsUpdate = flamma.kraft.needsUpdate = true;
    if (lyser > 0.05) { p.set(0, 0.7, 2.4).applyMatrix4(kropp.matrixWorld); m.lampa.vid([p.x, p.y, p.z], lyser * 0.7); }
    else if (kor) { p.set(0, 1.4, -5.5).applyMatrix4(g.matrixWorld); m.lampa.vid([p.x, p.y, p.z], 0.26); }

    // Ur den djupa kratern bärs den av en virvel av stjärnstoft.
    virveln.rita(t, dt, !!b.virvel && b.virvel.t < I.virvel * 0.93, [x, y + 0.2, z], 2.5, 4.4, kam.position);

    // Dammet yr bakom hjulen, och de lämnar spår i stoftet.
    const paMark = !iLuften && lage !== 'klar' && b.y < 0.5;
    if ((kor || lage === 'ut') && paMark) {
      if (tick(t, dt) && floor(t * 60) % (b.u > 7.5 ? 3 : 5) === 0) for (const n of [2, 3]) { p.copy(nav[n]).setY(0.1).applyMatrix4(g.matrixWorld); const k = floor(t * 60); stoft.puff(p, [(n === 2 ? -1 : 1) * (0.4 + slump(k, n)), 0.5 + slump(k, n + 2) * 0.9, 1.2 + b.u * 0.12], 0.26 + 0.03 * b.u * slump(k, n + 5), 1.1, '#d5d8ea'); }
      if (sistaSpar - z > 0.52 || lage === 'ut' && hypot(x - forrSpar.x, z - forrSpar.y) > 0.52) {
        for (const n of [2, 3]) { p.copy(nav[n]).applyMatrix4(g.matrixWorld); m.spar.tass(p.x, p.z, PI + vinkel, 0.27 * mellan(0.6, 1, hjulUt(n)), 2); }
        sistaSpar = z;
        forrSpar.set(x, z);
      }
    } else sistaSpar = z;

    // Hundarna: Echo sitter på dynan, och Kåda hukar och trycker. När bilen faller blir de kvar en stund i luften.
    const stort = !!b.bage?.stor, lyftes = iLuften ? klam(0.05 - b.vy * (stort ? 0.085 : 0.05), 0, stort ? 0.75 : 0.34) : 0;
    ([r.echo, r.kada] as const).forEach((i, n) => {
      if (h[i].ombord !== d.id || b.sprang[i] || !b.pa[i]) return void (svav[n] = 0);
      const hund = hundar[i], F = hund.f;
      svav[n] = mot(svav[n], lyftes * (n && tryck > 0.5 ? 0.25 : n ? 0.8 : 1.15), dt, 7);
      F.g.position.y += svav[n] + sjunk * (n ? 1 : 0.6);
      hund.m.visible = hund.ring.g.visible = false;
      if (n) hund.hallning = { ...hund.hallning, ligger: 0.5 * tryck, fart: min(0.5, abs(b.vx) * 0.05) * +!iLuften };
      else sitter(hund, 1 - klam(svav[n] * 2.4));
      if (svav[n] > 0.08) for (const { m: ben, fram, sida } of F.ben) ben.rotation.x = mellan(ben.rotation.x, sin(t * 13 + (sida * fram > 0 ? 0 : PI) + n) * 0.8 - fram * 0.3, klam(svav[n] * 3));
      F.oron.forEach(({ m: ora, sida }) => (ora.rotation.z += sida * klam(svav[n] * 1.4, 0, 0.7)));
    });
    tecken(true);

    function tecken(framme: boolean) {
      const vantar = framme && !vy.film && lage === 'vantar', K = h[r.kada], e = hundar[r.echo].f.g.position, k = hundar[r.kada].f.g.position;
      upp.forEach((w, n) => { const i = n ? r.kada : r.echo, vill = vantar && !b.pa[i] && !b.sprang[i] && h[i].z < d.pa[i][1] + 11; w.rita(t, dt, vill ? d.pa[i] : null, hypot(h[i].x - d.pa[i][0], h[i].z - d.pa[i][1]) < 1.6); });
      const fri = !b.virvel, kr = b.kanten, brant = kor && !iLuften && b.lutning(b.x, b.z - 0.6) < -0.05, ramp = kor && b.rampen > 0 && b.z < d.ramp.z + 5 && b.z > d.ramp.z - d.ramp.langd, vill = brant || ramp || (kor && !iLuften && !!kr && b.tillKanten(kr) < 0.95 && b.tillKanten(kr) > 0);
      hall.g.position.set(vikt * I.vikt, ply + 0.02, BIL.plattan[1]);
      hall.rita(t, dt, { visa: vill && fri, nara: true, haller: K.hallerFormaga });
      // Knappen över den som ska göra något just nu. Echos kommer när lamporna närmar sig mitten.
      knappar[0].g.position.set(e.x, e.y + 1.75, e.z);
      knappar[0].rita(t, dt, kor && fri && b.ljus >= 3 && !b.bage, b.ljus === 4);
      knappar[1].g.position.set(k.x + 0.8, k.y + 2.5, k.z);
      knappar[1].rita(t, dt, fri && (ramp || (brant && b.z > d.dal.fram - 54)) && !K.hallerFormaga);
      // Vickar den så mycket att den snart välter visar en böjd pil runt den hur Kåda ska räta upp den. Annars syns ingenting, så att ringen av stjärnor är det enda målet.
      vickar = kor && fri && iLuften && abs(lut) > (vickar ? 0.3 : SNETT);
      pil.g.position.set(x, y + 1.35, z + 0.5);
      pil.rita(t, dt, vickar, lut < 0 ? -1 : 1);
    }
  });
}
