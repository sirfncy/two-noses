import * as THREE from 'three';
import { blanda, klam, mellan, mjuk } from '../kameravag';
import { ljud } from '../ljud';
import { Oppning } from '../oppning';
import { PA_BARNET, solhatt } from '../solhatt';
import { PA_MATTE, solglasogon } from '../solglasogon';
import { iEtt } from './dockor';
import { P } from './form';
import { Dis, MORGONLJUS } from './overgang';
import { ENSAMLJUD, MORGONLJUD, spelaMellan } from './slutljud';

/**
 * Spelets sista bild: nästa morgon i hallen från öppningen. Allt börjar precis som första gången. Familjen klappar varsin nos och går.
 * Men den här gången springer Echo ingenstans. Han tittar på dörren, tittar på Kåda och lägger sig lugnt intill henne, och luckan gungar lite i vinden.
 */
const { sin, cos, max, abs, atan2 } = Math;
/** Öppningens egen tid: var den börjar, hur fort den går och när dörren har stängts och hundarna är ensamma. */
const FRAN = 0.2, FART = 1.28, OVER = 12.5;
export const ENSAMMA = (OVER - FRAN) / FART;
/** Sekunder efter att dörren har stängts. */
export const VILA = { steg: [0.25, 0.9], kada: [0.7, 1.9], hon: [2.2, 2.9], ser: 1.35, dit: [2.3, 3.9], varv: [3.75, 5.15], han: [5.0, 5.7], huvud: [5.9, 6.8], suck: 6.5, vind: 4.6, ut: [8.3, 9.2] } as const;
export const MORGONEN = ENSAMMA + VILA.ut[1];

/** Där Kåda lägger sig, mitt på mattan, och där Echo hamnar: intill hennes sida, med nosen åt samma håll. */
const KADA = { x: 0.42, z: 0.95, v: 5.33 }, FRAMAT = [sin(KADA.v), cos(KADA.v)] as const, UT = [FRAMAT[1], -FRAMAT[0]] as const;
const intill = (ut: number, fram: number): [number, number] => [KADA.x + UT[0] * ut + FRAMAT[0] * fram, KADA.z + UT[1] * ut + FRAMAT[1] * fram];
const HAN = intill(0.91, 0.3), VARV = intill(1.34, 0.12);

interface Pa { x: number; z: number; v: number; fart: number; ligger: number }
/** Kåda går lugnt till mattan och lägger sig. */
export function kadas(v: number): Pa {
  const [a, b] = VILA.kada, f = mjuk(v, a, b), p = [blanda(1.95, KADA.x, f), 1.4 + (KADA.z - 1.4) * f + 0.18 * sin(f * P)], g = mellan(v, a, b, 0.25);
  return { x: p[0], z: p[1], v: blanda(P + 0.15, KADA.v, mjuk(v, a - 0.3, a + 0.55)), fart: 0.36 * g, ligger: mjuk(v, ...VILA.hon) };
}
const VAGEN = new THREE.CatmullRomCurve3([[-1.85, 0.86], [-1.5, 1.6], [-0.85, 2.42], [0.1, 2.72], VARV].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
/** Echo tar ett par steg mot dörren, ångrar sig och går till Kåda. Han snurrar ett varv, som hundar gör, och lägger sig tätt intill. */
export function echos(v: number): Pa {
  const [a, b] = VILA.dit, f = mjuk(v, a, b), start = P - 0.15, steg = mjuk(v, ...VILA.steg);
  if (f <= 0) return { x: -1.85, z: blanda(1.4, 0.86, steg), v: start, fart: 0.3 * mellan(v, ...VILA.steg, 0.2), ligger: 0 };
  const p = VAGEN.getPointAt(f), r = VAGEN.getTangentAt(klam(f, 0.02, 0.98)), mot = atan2(r.x, r.z);
  // Först vänder han sig bort från dörren, sedan följer han vägen. Till sist ett helt varv, och ner.
  const langs = start + (((mot - start + P) % (2 * P)) + 2 * P) % (2 * P) - P, vrid = blanda(start, langs, mjuk(v, a - 0.15, a + 0.4));
  const [c, d] = VILA.varv, q = mjuk(v, c, d), slut = KADA.v - 0.1 - 4 * P, x = blanda(p.x, HAN[0], mjuk(v, d - 0.45, d + 0.1)), z = blanda(p.z, HAN[1], mjuk(v, d - 0.45, d + 0.1));
  return { x, z, v: blanda(vrid, slut, q), fart: max(0.42 * mellan(v, a, b, 0.3), 0.34 * mellan(v, c, d, 0.2)), ligger: mjuk(v, ...VILA.han) };
}

export class Morgonen {
  readonly dis = new Dis();
  private strimma: THREE.Mesh;
  private familjen: THREE.Object3D;
  private gjort = new Set<string>();
  private readonly ensamljud = ENSAMLJUD(VILA);
  constructor(readonly o: Oppning) {
    this.o.t = FRAN;
    // Matte har sina solglasögon och barnet sin solhatt, nu när de har fått tillbaka dem.
    for (const [form, { plats, vrid }, vem] of [[solglasogon(), PA_MATTE, this.o.matte], [solhatt(), PA_BARNET, this.o.barn]] as const) { form.position.fromArray(plats); form.rotation.set(vrid[0], vrid[1], vrid[2]); vem.huvud.add(form); }
    // Familjen ritas ihop i ett enda anrop, precis som i kramkalaset.
    this.o.scen.updateMatrixWorld(true);
    this.familjen = iEtt([this.o.husse.g, this.o.matte.g, this.o.barn.g], 0.03, (m, n) => (n > 30000 ? 0.022 : n > 9000 ? 0.014 : 0) / m.getWorldScale(new THREE.Vector3()).x);
    this.o.scen.add(this.familjen);
    // Dagsljuset under luckan, som en strimma över golvet.
    const g = new THREE.PlaneGeometry(1, 1, 1, 8).rotateX(-P / 2), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const f = q.getZ(i) + 0.5; q.setXYZ(i, q.getX(i) * (1.6 + 1.1 * f), 0.075, -3.8 + f * 4.1); }
    this.strimma = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { styrka: { value: 0 }, langd: { value: 0 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float styrka,langd;varying vec2 vU;void main(){float f=1.-vU.y,s=abs(vU.x-.5)*2.;gl_FragColor=vec4(vec3(1.,.86,.56)*styrka*smoothstep(1.,.72,s)*(1.-smoothstep(langd*.55,langd+.02,f)),1.);
#include <colorspace_fragment>
}` }));
    this.strimma.renderOrder = 4;
    this.strimma.visible = false;
    this.o.scen.add(this.strimma, this.dis.m);
  }
  /** `u` är sekunder från det att hallen syns. */
  rita(u: number, dt: number, bredd: number, hojd: number) {
    const { o } = this, mal = Math.min(OVER, FRAN + u * FART), v = u - ENSAMMA;
    if (o.t < OVER - 1e-4) o.steg(max(0, mal - o.t), bredd, hojd);
    spelaMellan(MORGONLJUD, u - dt, u);
    spelaMellan(this.ensamljud, v - dt, v);
    if (v > 0) this.ensamma(v, dt, bredd, hojd);
    this.dis.rita(1 - mjuk(u, 0.05, 1.3), MORGONLJUS, bredd / hojd);
  }
  private ensamma(v: number, dt: number, bredd: number, hojd: number) {
    const { o } = this, bort = max(1, 1.5 / (bredd / hojd));
    // Vinden tar i luckan, och en strimma dagsljus vandrar över golvet.
    const vind = mjuk(v, VILA.vind, VILA.vind + 0.7), lucka = vind * (0.1 + 0.2 * sin((v - VILA.vind) * 2.3) + 0.06 * sin((v - VILA.vind) * 3.7 + 1));
    o.dorr.rotation.y = 0;
    o.lucka.rotation.x = lucka;
    o.ljus.morkt = blanda(mjuk(OVER + v, 7.2, 13.2), 0.72, mjuk(v, 0.6, 3));
    o.ljus.dorr = Math.min(0.7, 0.2 * vind + abs(lucka) * 1.6);
    const s = (this.strimma.material as THREE.ShaderMaterial).uniforms;
    this.strimma.visible = vind > 0;
    s.langd.value = klam(max(0, lucka) * 3.4);
    s.styrka.value = 0.42 * mjuk(lucka, 0.01, 0.14);
    this.familjen.visible = false;
    const lagen = [echos(v), kadas(v)];
    o.hundar.forEach(({ f, ror }, i) => {
      const p = lagen[i], vv = lagen[i ? 0 : 1], nara = i ? mjuk(v, 1.6, 2.2) : mjuk(v, VILA.ser, VILA.ser + 0.35), slumrar = mjuk(v, ...VILA.huvud);
      f.g.position.set(p.x, 0, p.z);
      f.g.rotation.y = p.v;
      const mot = (x: number, z: number) => { const q = atan2(x - p.x, z - p.z) - p.v; return atan2(sin(q), cos(q)); };
      // Först dörren, sedan varandra. När Echo har lagt sig tittar de rakt fram.
      const sida = blanda(blanda(mot(0, -4), mot(vv.x, vv.z), nara), i ? blanda(0.1, 0.46, slumrar) : 0.05, mjuk(v, i ? 5.2 : 3.6, i ? 6 : 4.1));
      ror.steg({ fart: p.fart, ligger: p.ligger, titta: { sida, upp: blanda(blanda(0.16, 0.02, nara), -0.05, slumrar) } }, dt);
      // Hakan ner: Echo på sina tassar och Kåda mot hans rygg. Sedan blundar de.
      f.huvud.rotation.x += slumrar * (i ? 0.2 : 0.34) + 0.02 * sin(v * 2.1 + i) * slumrar;
      f.huvud.rotation.z += slumrar * (i ? -0.2 : 0.12);
      f.ogon.scale.y = Math.min(f.ogon.scale.y, blanda(1, 0.1, mjuk(v, VILA.huvud[1] - 0.2 + (i ? 0.5 : 0), VILA.huvud[1] + 0.3 + (i ? 0.5 : 0))));
      f.svans.rotation.y *= 1 - 0.75 * slumrar;
    });
    const nara = mjuk(v, 0.5, 5.4), kryp = 0.25 * mjuk(v, 5, 9.2);
    o.kam.aspect = bredd / hojd;
    o.kam.position.set(0.2 * nara, 3.6 - 1.75 * nara, (10 - 3.2 * nara - kryp) * bort);
    o.kam.lookAt(0.2 * nara, 1.9 - 0.85 * nara, -2.5 + 2.1 * nara);
    o.kam.updateProjectionMatrix();
    this.en('bil', 0.35, v, ljud.bil);
    this.en('suck', VILA.suck, v, () => ljud.snus());
  }
  private en(namn: string, vid: number, v: number, f: () => void) {
    if (v < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    // Det som hoppas över ska inte låta efteråt.
    if (v < vid + 0.4) f();
  }
  stang() { this.o.stang(); }
}
