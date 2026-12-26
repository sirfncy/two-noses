import * as THREE from 'three';
import { INST } from '../installningar';
import { langs } from '../regler/manbilen';
import { lockvag, type Meteorerna } from '../regler/meteorerna';
import { LOCKET } from '../varldar/manen';
import { SOLCELL } from './bilform';
import { glsl } from './former';
import { klam, mellan, mjuk, mot, skenet, type Man, type P3 } from './rymdform';

/**
 * Solcellen från månbilen. När bilen tippar lossnar den, studsar och rullar iväg som ett mynt på högkant. Sedan ligger den lutad på sin fjäder tills Kåda lyfter upp den.
 * Då skjuts en yttre ring ut och cellerna blir genomskinliga: ett tak som går att se igenom. Han håller i fjädern med svansen, och den ger efter när något slår i.
 */
const { sin, cos, PI, atan, exp, hypot, max } = Math, { rymd: { bil: I, regn: N } } = INST;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UPP = V(0, 1, 0), R = SOLCELL.r;
/** Fjädern när ingen trycker på den. */
const FRI = 0.62;
/** Så ligger den: kanten och fjäderns ände mot marken, med ovansidan mot kameran. */
const LUTAR = PI / 2 - atan(R / FRI), VILAR = { p: V(LOCKET.x, sin(PI / 2 - LUTAR) * FRI + 0.05, LOCKET.z), q: new THREE.Quaternion().setFromUnitVectors(UPP, V(0.22, cos(LUTAR), sin(LUTAR)).normalize()) };
/** Sekunder från att den lossnar: ett högt skutt, en rullning på kanten och så faller den omkull. */
const SKUTT = 0.6, RULLAR = 1.15, FALLER = 0.7;

/** Hur långt ner taket är tryckt just nu, i meter. Den som håller emot fjädrar till, och den andre trycks ner och får resa sig igen. */
export function tryckt({ traff: { sen, holl, stor }, nere }: Meteorerna) {
  if (!holl) return 0.46 * mjuk(sen / 0.1) * mjuk(max(nere / 0.42, sen < 0.3 ? 1 : 0)) + 0.05 * sin(sen * 26) * exp(-sen * 5);
  const J = N.jatte, lang = stor ? J.upp * J.trycker : 0.24, djup = stor ? J.djup : 0.2;
  return sen < lang ? djup * sin((sen / lang) * PI) : -djup * 0.3 * sin((sen - lang) * 17) * exp(-(sen - lang) * 5.5);
}
/** Där det är tryggt: en ljus skiva på marken, lika stor som taket. */
function lugnet() {
  const u = { syns: { value: 0 } }, yta = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8, uniforms: u,
    vertexShader: 'varying vec2 vP;void main(){vP=position.xz*1.06;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float syns;varying vec2 vP;void main(){float r=length(vP),a=(1.-smoothstep(.95,1.,r))*.17+(1.-smoothstep(.02,.034,abs(r-.975)))*.62;if(a<.004)discard;gl_FragColor=vec4(mix(${glsl('#ffd77a')},${glsl('#fff7dc')},step(r,.94)),a*syns);
#include <colorspace_fragment>
}`,
  }));
  yta.scale.setScalar(N.tak * 1.06);
  yta.renderOrder = 1;
  return { yta, u };
}

export function locket(m: Man) {
  const { r, lock, stoft } = m, b = r.bilen, fran = { p: V(), q: new THREE.Quaternion(), finns: false }, q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = V(), n = V();
  // Vägen på kanten, från platsen där den slår i marken.
  const vag: P3[] = [[LOCKET.x - 2, R, LOCKET.z + 5.8], [LOCKET.x - 2.4, R, LOCKET.z + 3.2], [LOCKET.x - 1.2, R, LOCKET.z + 0.8], [LOCKET.x, R, LOCKET.z]], strackan = vag.slice(1).reduce((s, q, i) => s + hypot(q[0] - vag[i][0], q[2] - vag[i][2]), 0);
  const kant = (f: number, ut: THREE.Vector3, vrid: THREE.Quaternion) => {
    const [x, y, z] = langs(vag, f), [x2, , z2] = langs(vag, f + 0.02), [x0, , z0] = langs(vag, f - 0.02), l = hypot(x2 - x0, z2 - z0) || 1;
    ut.set(x, y, z);
    n.set((z2 - z0) / l, 0.12, -(x2 - x0) / l).normalize();
    return vrid.setFromUnitVectors(UPP, n).multiply(q2.setFromAxisAngle(UPP, (f * strackan) / R));
  };
  const w = r.regnet, { yta, u } = lugnet(), hem = V(w.d.undan[0], VILAR.p.y, w.d.undan[1]), svans = V(), fjadern = V(), uppat = new THREE.Quaternion(), lutat = new THREE.Quaternion(), slappt = V();
  // Taket lyser svagt nedåt, så att den mörka hunden syns under det.
  const sken = skenet('#ffe3a6', 3.6, 0), styrka = (sken.material as THREE.ShaderMaterial).uniforms.styrka;
  m.vy.rot.add(yta, sken);
  m.vy.grepp.set('locket', () => ({ p: [svans.x, svans.y, svans.z], r: 0.33, ut: 0.66 }));
  let puff = 0, langd = FRI, gung = 0, syns = 0;
  m.efter.push(({ hundar }, t, dt) => {
    // Kåda bär det, eller har precis skakat det av sig.
    const kada = hundar[r.kada].f.g.position, sedan = w.lage === 'klyvs' ? max(0, w.t - (1 - m.vy.andel) * INST.steg) : w.lage === 'klar' ? w.t - (1 - m.vy.andel) * INST.steg + N.klyvs : 99, bars = w.lage === 'lyfter' || w.uppe;
    syns = mot(syns, w.uppe ? 1 : 0, dt, 7);
    yta.visible = syns > 0.02;
    u.syns.value = syns;
    if (yta.visible) yta.position.set(kada.x, m.mark.under(kada.x, kada.z) + 0.05, kada.z);
    sken.visible = yta.visible;
    styrka.value = 0.42 * syns;
    sken.position.set(kada.x, 1.05, kada.z - 0.75);
    if (syns > 0.02) m.lampa.vid([kada.x, 1.55, kada.z + 1], 0.3 * syns);
    if (bars || w.lage === 'klyvs' || w.lage === 'klar') {
      const { g } = lock, h = r.v.hundar[r.kada], ner = tryckt(w), f = w.lage === 'lyfter' ? klam((w.t - (1 - m.vy.andel) * INST.steg) / N.lyft) : 1;
      lock.ut = 1;
      if (bars) {
        // Upp över ryggen, och sedan med lite gung i varje steg.
        const [x, y, z] = lockvag([VILAR.p.x, VILAR.p.y, VILAR.p.z], [kada.x, N.hojd - 0.05, kada.z], f), fart = hypot(h.vx, h.vz);
        gung = mot(gung, w.uppe && !w.haller ? fart / N.fart : 0, dt, 6);
        lock.stor = mjuk((f - 0.62) / 0.38);
        lock.glas.value = lock.stor;
        g.position.set(x, y - ner + gung * 0.035 * sin(t * 11), z);
        uppat.setFromAxisAngle(n.set(cos(h.vinkel), 0, -sin(h.vinkel)), gung * 0.05 * sin(t * 5.5)).premultiply(lutat.setFromAxisAngle(n.set(0, 0, 1), gung * 0.03 * sin(t * 5.5 + 1)));
        g.quaternion.copy(VILAR.q).slerp(uppat, mjuk((f - 0.1) / 0.6));
        // Svansen håller i fjäderns nedre ände, strax över ryggen.
        langd = f < 1 ? mellan(FRI, 0.5, f) : max(0.16, g.position.y - 0.08 - (1.4 - ner * 0.28));
        slappt.copy(g.position);
      } else {
        // Berget sprack. Taket far av åt sidan, studsar till och lägger sig, och ringen dras in igen.
        const k = klam(sedan / 1.25), efter = sedan - 1.25;
        lock.stor = 1 - mjuk((k - 0.2) / 0.5);
        lock.glas.value = lock.stor;
        if (sedan < 1.3) (g.position.lerpVectors(slappt, hem, k).y += 4 * k * (1 - k) * 1.5), g.quaternion.setFromAxisAngle(n.set(0.5, 0, -0.86), k * PI * 2).slerp(VILAR.q, mjuk((k - 0.5) / 0.5));
        else g.position.copy(hem), g.quaternion.copy(VILAR.q);
        if (efter > 0 && efter < 1) g.position.y += Math.abs(sin(efter * 9)) * 0.12 * exp(-efter * 5);
        if (efter > 0 && efter - dt <= 0 && dt) stoft.krans(hem.x, 0, hem.z, 8, 1, 1.6, 0.36, 1.3, '#d5d8ea');
        langd = FRI * (1 + 0.14 * sin(max(0, efter) * 17) * exp(-max(0, efter) * 1.8));
      }
      lock.falla();
      lock.skugga(lock.stor < 0.5);
      lock.fjadra(langd);
      g.updateMatrixWorld(true);
      svans.copy(g.localToWorld(fjadern.set(0, -0.08 - langd * 0.92, 0)));
      return;
    }
    if (b.lage !== 'stannar' && b.lage !== 'klar') return void (fran.finns = false);
    const tid = (b.lage === 'klar' ? b.t + I.stannar : b.t) - I.lossnar;
    if (tid <= 0) return void (fran.p.copy(lock.g.position), fran.q.copy(lock.g.quaternion), (fran.finns = true));
    lock.ut = 1;
    lock.falla();
    const { g } = lock, f0 = tid / SKUTT, f1 = (tid - SKUTT) / RULLAR, f2 = (tid - SKUTT - RULLAR) / FALLER;
    if (f2 >= 1 || !fran.finns) g.position.copy(VILAR.p), g.quaternion.copy(VILAR.q);
    else if (f0 < 1) {
      kant(0, p, q1);
      g.position.lerpVectors(fran.p, p, f0);
      g.position.y += 4 * f0 * (1 - f0) * 1.5;
      g.quaternion.slerpQuaternions(fran.q, q1, mjuk(f0));
    } else if (f1 < 1) {
      kant(1 - (1 - f1) ** 1.7, g.position, g.quaternion);
      g.position.y += Math.abs(sin(f1 * PI * 3)) * 0.4 * (1 - f1) ** 2;
      if (t - puff > 0.07) (puff = t), stoft.puff(p.copy(g.position).setY(0.12), [0, 0.5, 0.4], 0.24, 0.9, '#d5d8ea');
    } else {
      // Den tippar omkull och skallrar till.
      kant(1, p, q1);
      const f = klam(f2 * 1.7) ** 2;
      g.position.lerpVectors(p, VILAR.p, f);
      g.quaternion.slerpQuaternions(q1, VILAR.q, f);
      if (f >= 1) g.quaternion.multiply(q2.setFromAxisAngle(n.set(1, 0, 0), sin(f2 * 34) * 0.1 * exp(-(f2 - 0.59) * 9)));
    }
    lock.fjadra(FRI * (1 + 0.16 * sin(tid * 17) * exp(-tid * 1.6)));
  });
}
