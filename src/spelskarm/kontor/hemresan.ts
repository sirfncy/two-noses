import * as THREE from 'three';
import type { Karaktar } from '../../karaktarer/typ';
import { dimma, farga, malat, utanSkugga } from '../former';
import { figur, Rorelse } from '../hund';
import { akning, blanda, klam, mjuk, type Nyckel, type P3 } from '../kameravag';
import { bilen, type Bilen } from './bil';
import type { Familjen } from './familjen';
import type { Hemlamning } from './hemlamning';
import { P } from './form';
import { HEMDORR, landet, markhojd, PLATS, PUFFAR, RUTAN, VAGBREDD, type Landet } from './platserna';
import { Dis, MORGONLJUS } from './overgang';
import { himlen } from './utsikt';

/**
 * Hemresan: bilen från öppningen kör hem i kvällsljuset med två hundhuvuden i vinden, förbi platserna ur spelet i omvänd ordning.
 * Den stannar vid huset där allt började. Kvällen blir natt och natten blir morgon, och kameran åker in genom det runda fönstret i dörren.
 */
const V = THREE.Vector3, { sin, cos, abs, max, min } = Math;
/** Allt i sekunder från det att bilden klarnar: bromsen, stoppet, natten, morgonen och när kameran är framme vid rutan. */
export const HEMFARD = { fart: 15, fran: 3, bromsar: 9.5, stannar: 11.7, natt: [11.6, 12.9], morgon: [13, 14.1], in: 14.9 } as const;
/** Bilen är större här än i spelet, så att familjen får plats. */
export const BILSKALA = 1.42;
const BROMS = HEMFARD.stannar - HEMFARD.bromsar;
/** Var bilen är. Den bromsar mjukt och stannar vid grinden. */
export function bilensX(t: number): number {
  const { fart, fran, bromsar } = HEMFARD, b = klam((t - bromsar) / BROMS);
  return fran - fart * (min(t, bromsar) + BROMS * (b - (b * b) / 2));
}
const farten = (t: number) => (bilensX(t) - bilensX(t + 0.02)) / 0.02;
const FRAMME = bilensX(99);

/** Kameran, räknat från bilen: från himlen ner till huvudena, och sedan ut så att landskapet syns. */
const BREDVID: Nyckel[] = [[0, [-1.4, 5.4, 11.5], [0, 13.5, -20]], [1.5, [-1.5, 3.4, 8.4], [1.35, 3.0, 1.9]], [3.1, [-2.4, 3.2, 8.2], [1.15, 3.05, 1.6]], [4.9, [-3.6, 5.4, 20.5], [-3, 3.9, -3]], [8, [-1.6, 4.4, 20], [-3.4, 4.1, -3]], [11.3, [-4.6, 4.9, 19.4], [-6.4, 4.3, -3]]];
/** Sedan åker den ensam vidare till dörren. */
const FRAM: Nyckel[] = [[11.3, [FRAMME - 4.6, 4.9, 19.4], [FRAMME - 6.4, 4.3, -3]], [13, [PLATS.hemma + 0.5, 4.7, 10], [PLATS.hemma + 0.1, 5.3, -11]], [14.1, [PLATS.hemma + 0.1, 4.2, -2.5], [RUTAN[0], 4.3, RUTAN[2]]], [HEMFARD.in, [RUTAN[0], RUTAN[1], RUTAN[2] + 0.5], [RUTAN[0], RUTAN[1], RUTAN[2]]]];
const FOV = 36;
/** Kvällsljuset i fönstret på kontoret, som resan börjar i. */
export const KVALLSLJUS = '#ffc592';

/** Ljuset under resan: solen, himlens ljus uppifrån och nerifrån, diset, nattens slöja över marken, hur långt kvällen och morgonen har kommit och hur starkt det lyser i fönstren. */
interface Ljus { sol: string; styrka: number; upp: string; ner: string; luft: number; dis: string; natt: string; kvall: number; gry: number; lampor: number }
const LJUSET: [number, Ljus][] = [
  [0, { sol: '#ffc497', styrka: 2.75, upp: '#d3b2e0', ner: '#a0647a', luft: 1.2, dis: '#f3a48f', natt: '#ffffff', kvall: 0.12, gry: 0, lampor: 1 }],
  [8, { sol: '#ffb98c', styrka: 2.85, upp: '#bfa0e0', ner: '#8b5878', luft: 1.1, dis: '#e8909a', natt: '#fbeaf2', kvall: 0.55, gry: 0, lampor: 1 }],
  [11.6, { sol: '#ffb09a', styrka: 2.9, upp: '#ab97e2', ner: '#6d4e7c', luft: 1.1, dis: '#c57fa6', natt: '#cfb3dc', kvall: 0.85, gry: 0, lampor: 1 }],
  [12.9, { sol: '#b9c8ff', styrka: 2.6, upp: '#98a0ea', ner: '#4c4684', luft: 1.1, dis: '#7a74c0', natt: '#6f6cb8', kvall: 1, gry: 0, lampor: 1 }],
  [14.1, { sol: '#ffeccb', styrka: 2.5, upp: '#e6f4ff', ner: '#b99a7c', luft: 1.5, dis: '#cfeaf2', natt: '#ffffff', kvall: 0.6, gry: 1, lampor: 0 }],
];

export class Hemresan {
  readonly scen = new THREE.Scene();
  readonly kam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 420);
  readonly land: Landet;
  readonly bil: Bilen;
  /** Allt som åker med, i bilens mått utan att vara förstorat. */
  readonly vagn = new THREE.Group();
  readonly hundar;
  private sol = new THREE.DirectionalLight('#ffffff', 2);
  private luft = new THREE.HemisphereLight('#ffffff', '#ffffff', 1.5);
  private himmel;
  private u = { sol: { value: new V(-0.88, 0.42, -0.16).normalize() }, kvall: { value: 0 }, tid: { value: 0 }, stor: { value: 1.5 }, gry: { value: 0 } };
  private vaken = { value: [1, 1, 1, 1, 1, 0, 1] };
  private familj: { fam: Familjen; hem: Hemlamning } | null = null;
  readonly dis = new Dis();
  private ljusen: THREE.Mesh;
  /** Nattens slöja: den mörknar marken men inte himlen och lamporna, som ritas ovanpå. */
  private natt = { value: new THREE.Color('#ffffff') };

  constructor(karaktarer: readonly [Karaktar, Karaktar]) {
    const s = this.scen;
    s.fog = new THREE.Fog('#f3a48f', 26, 165);
    this.himmel = himlen(this.vaken, this.u);
    this.himmel.m.scale.setScalar(0.17);
    const slojan = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, uniforms: { natt: this.natt }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform vec3 natt;void main(){gl_FragColor=vec4(natt,1.);\n#include <colorspace_fragment>\n}' }));
    slojan.frustumCulled = false;
    slojan.renderOrder = 10;
    s.add(slojan);
    // Himlen och allt som lyser ritas efter slöjan, men fortfarande bakom det som är närmare.
    const himmel = this.himmel.m as THREE.Mesh;
    (himmel.material as THREE.Material).transparent = true;
    himmel.renderOrder = 11;
    this.land = landet();
    this.bil = bilen();
    // Bilen är spegelvänd, så att den som kör sitter närmast kameran.
    this.bil.g.scale.set(-BILSKALA, BILSKALA, BILSKALA);
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048);
    this.sol.shadow.bias = -0.001;
    this.sol.shadow.normalBias = 0.09;
    Object.assign(this.sol.shadow.camera, { left: -24, right: 24, top: 18, bottom: -14, near: 1, far: 90 });
    // Lyktorna lyser upp vägen framför bilen.
    const kon = farga(new THREE.PlaneGeometry(13, 1, 12, 6), '#ffe3a0');
    const p = kon.attributes.position;
    for (let i = 0; i < p.count; i++) { const f = (6.5 - p.getX(i)) / 13; p.setXYZ(i, -4.8 - f * 12, 0.075, p.getY(i) * (2.6 + f * 4.4)); }
    this.ljusen = new THREE.Mesh(kon, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { styrka: { value: 1 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float styrka;varying vec2 vU;void main(){float f=1.-vU.x,s=abs(vU.y-.5)*2.;gl_FragColor=vec4(vec3(1.,.82,.48)*styrka*.5*pow(1.-f,1.4)*smoothstep(1.,.55,s),1.);}' }));
    this.ljusen.renderOrder = 13;
    s.add(this.himmel.m, this.land.g, this.bil.g, this.vagn, this.ljusen, this.sol, this.sol.target, this.luft, this.dis.m);
    this.hundar = karaktarer.map((k, i) => {
      const f = figur(k), ror = new Rorelse(f, k.ansikte.oron === 'hangande', i);
      f.g.scale.setScalar(1.2);
      this.vagn.add(f.g);
      return { f, ror, stor: k.formaga === 'klibb' };
    });
  }

  /** Familjen flyttar från rummet in i bilen, med alla sina saker på sig. */
  borja(fam: Familjen, hem: Hemlamning) {
    this.familj = { fam, hem };
    this.vagn.add(fam.rigg, hem.rigg);
    this.scen.add(fam.skinn);
  }

  rita(t: number, dt: number, bredd: number, hojd: number) {
    const x = bilensX(t), v = farten(t), f = v / HEMFARD.fart, { bil, vagn } = this;
    this.u.tid.value += dt;
    // ---------- Bilen ----------
    const gupp = (0.045 * abs(sin(t * 7.3)) + 0.03 * sin(t * 11.9)) * f, nig = -0.035 * mjuk(t, HEMFARD.bromsar, HEMFARD.bromsar + 0.6) * (1 - mjuk(t, HEMFARD.stannar - 0.1, HEMFARD.stannar + 0.25)) + (t > HEMFARD.stannar ? 0.03 * Math.exp(-(t - HEMFARD.stannar) * 5) * sin((t - HEMFARD.stannar) * 13) : 0);
    bil.g.position.set(x, 0, 0);
    bil.kaross.position.y = gupp / BILSKALA;
    bil.kaross.rotation.z = -nig + 0.008 * sin(t * 5.1) * f;
    bil.hjul.forEach((h) => (h.rotation.z = x / (0.68 * BILSKALA)));
    this.ljusen.position.x = x;
    vagn.position.set(x, gupp, 0);
    vagn.rotation.z = nig + 0.008 * sin(t * 5.1) * f;
    // ---------- Hundarna ----------
    this.hundar.forEach(({ f: d, ror, stor }, i) => this.hunden(d, ror, stor, i, t, dt, f));
    // ---------- Familjen ----------
    if (this.familj) { this.familj.fam.iBilen(t); this.familj.hem.iBilen(this.familj.fam); }
    this.landet(t, x, v);
    this.kameran(t, x, bredd, hojd);
    this.ljuset(t);
    // Bilden öppnar sig ur solnedgången och slutar i morgonljuset i fönstret.
    if (t < 7) this.dis.rita(1 - mjuk(t, 0, 1.1), KVALLSLJUS, bredd / hojd);
    else this.dis.rita(mjuk(t, HEMFARD.in - 0.4, HEMFARD.in - 0.02), MORGONLJUS, bredd / hojd);
  }

  /** Ett huvud ute i vinden: öronen fladdrar bakåt, tungan är ute och ögonen kisar. */
  private hunden(d: ReturnType<typeof figur>, ror: Rorelse, stor: boolean, i: number, t: number, dt: number, f: number) {
    const lut = 0.05 * sin(t * 1.9 + i * 2), tittar = mjuk(sin(t * 0.8 + i * 1.7), 0.35, 0.9) * f;
    d.g.position.set(stor ? 2.52 : 1.56, stor ? 1.78 : 2.2 + 0.02 * abs(sin(t * 5.3)), stor ? 2.04 : 2.18);
    d.g.rotation.set(0, (stor ? -0.58 : -0.72) + lut, 0);
    ror.steg({ fart: 0, titta: { sida: -0.5 + 0.6 * tittar, upp: 0.1 + 0.06 * sin(t * 2.3 + i) } }, dt);
    d.oron.forEach(({ m, sida: s }, n) => {
      const flax = sin(t * 21 + n * 1.7 + i * 2.3) * 0.2 + sin(t * 33 + n + i) * 0.1;
      // Vinden kommer snett framifrån: det ena örat står rakt ut och det andra viks bakåt över huvudet.
      m.rotation.x = blanda(m.rotation.x, (s > 0 ? -0.75 : -1.45) + flax, f);
      m.rotation.z = blanda(m.rotation.z, (s > 0 ? (stor ? 0.45 : 0.95) : -0.1) + flax * 0.6, f);
    });
    d.gap.visible = true;
    // Kådas ben är nere i dörren och skulle sticka ut vid hjulet.
    if (stor) d.ben.forEach(({ m }) => (m.visible = false));
    d.gap.scale.set(1, 0.85 + 0.12 * sin(t * 9 + i), 0.95 + 0.1 * sin(t * 17 + i * 2) * f);
    d.ogon.scale.y = min(d.ogon.scale.y, blanda(1, 0.62 + 0.2 * tittar, f));
  }

  private landet(t: number, x: number, v: number) {
    const { land } = this, f = v / HEMFARD.fart;
    land.rita(t, x - 3);
    // Damm bakom hjulen, och rök ur skorstenarna: rosa ur fabriken och vit ur stugan och huset.
    for (let i = 0; i < 16; i++) { const eget = (i * 0.618) % 1, u = (t * (1.3 + eget * 0.9) + eget * 7) % 1, s = i % 2 ? 1 : -1; land.puff(i, x + 3.7 + u * (3.5 + eget * 4) * f, 0.15 + u * (0.5 + eget * 1.1), s * 1.6 + 1.1 * sin(i * 2.4) * u, (0.2 + 0.42 * eget) * f * sin(min(1, u * 3) * P * 0.5) * (1 - u * u)); }
    const PIPOR: P3[] = [[PLATS.fabrik - 6.5, 21.6, -21.6], [PLATS.fabrik - 3.2, 25, -22], [PLATS.fabrik + 0.1, 19.4, -21.4]];
    const hemma = abs(PLATS.hemma - x) < 60, stuga = abs(PLATS.fjall - x) < 45;
    for (let i = 16; i < PUFFAR; i++) {
      const n = i - 16, u = (t * 0.28 + n * 0.137) % 1, fab = abs(PLATS.fabrik - x) < 46, [px, py, pz] = fab ? PIPOR[n % 3] : stuga ? [PLATS.fjall, 13.4, -17.6] : [HEMDORR[0] + 5.2, 13.6, HEMDORR[2] - 5.6];
      land.puff(i, px + u * 4.4 + sin(u * 6 + n) * 0.4, py + markhojd(px, pz) * (fab ? 1 : 0) + u * 7, pz, fab || ((hemma || stuga) && n % 3 === 0) ? (0.45 + u * 1.5) * mjuk(u, 0, 0.1) * (1 - mjuk(u, 0.7, 1)) : 0);
    }
    if (land.puffar.instanceColor === null) for (let i = 0; i < PUFFAR; i++) land.puffar.setColorAt(i, new THREE.Color(i < 16 ? '#f3dfbb' : '#ffd9e6'));
  }

  private kameran(t: number, x: number, bredd: number, hojd: number) {
    const { kam } = this, smal = max(1, 1.6 / (bredd / hojd));
    let p: P3, m: P3;
    if (t < 11.3) { [p, m] = akning(BREDVID, t); p = [p[0] + x, p[1], p[2]]; m = [m[0] + x, m[1], m[2]]; }
    else {
      // Från bilen till dörren: först följer den med när bilen stannar, sedan glider den vidare själv.
      const [p0, m0] = akning(FRAM, t), kvar = (x - FRAMME) * (1 - mjuk(t, 11.3, 12.6));
      p = [p0[0] + kvar, p0[1], p0[2]];
      m = [m0[0] + kvar, m0[1], m0[2]];
    }
    const sm = blanda(smal, 1, mjuk(t, 13, HEMFARD.in)), kp = new V(...p), km = new V(...m);
    kam.position.copy(km).lerp(kp, sm);
    kam.position.y = max(kam.position.y, 0.6);
    kam.aspect = bredd / hojd;
    kam.lookAt(km);
    kam.updateProjectionMatrix();
    kam.updateMatrixWorld();
    this.himmel.m.position.copy(kam.position).setY(kam.position.y * 0.6 + 1.5);
  }

  private ljuset(t: number) {
    const i = max(0, min(LJUSET.length - 2, LJUSET.findLastIndex(([q]) => q <= t))), [t0, a] = LJUSET[i], [t1, b] = LJUSET[i + 1], f = mjuk(t, t0, t1), farg = (k: 'sol' | 'upp' | 'ner' | 'dis' | 'natt') => new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), f), tal = (k: 'styrka' | 'luft' | 'kvall' | 'gry' | 'lampor') => blanda(a[k], b[k], f);
    const { sol, luft, scen, land, u, kam } = this, fog = scen.fog as THREE.Fog, mx = kam.position.x;
    sol.color.copy(farg('sol'));
    sol.intensity = tal('styrka');
    luft.color.copy(farg('upp'));
    luft.groundColor.copy(farg('ner'));
    luft.intensity = tal('luft');
    fog.color.copy(farg('dis'));
    dimma.farg.value.copy(fog.color);
    this.natt.value.copy(farg('natt'));
    u.kvall.value = tal('kvall');
    u.gry.value = tal('gry');
    const l = tal('lampor');
    // Släckta fönster speglar morgonhimlen. Värdena räknar bort det gula i glaset.
    land.lampor.color.setRGB(1, 1, 1).lerp(new THREE.Color(0.62, 1.12, 3.4), 1 - l);
    land.glans.value = l * (0.75 + 0.5 * u.kvall.value);
    (this.ljusen.material as THREE.ShaderMaterial).uniforms.styrka.value = l * mjuk(t, 2, 6) * (1 - mjuk(t, HEMFARD.stannar + 0.1, HEMFARD.stannar + 0.6));
    // Solen följer med, så att skuggorna alltid är skarpa där man tittar. På morgonen har den bytt sida.
    const gry = u.gry.value, dag = t < HEMFARD.natt[1] ? 0 : 1;
    sol.target.position.set(mx - 2, 0, -8);
    sol.position.set(mx - 2 + (dag ? 16 + 6 * gry : -20), 22 + 6 * gry, 14 + 8 * gry);
    // Månen lyser stort över fjället när resan börjar. Den glider bort, och går sedan över huset när det är natt.
    const natt = klam((t - HEMFARD.natt[0]) / (HEMFARD.morgon[1] - HEMFARD.natt[0]));
    if (t < 10) this.himmel.mane.value.set(-0.15 + t * 0.07, 0.36 - t * 0.008);
    else this.himmel.mane.value.set(-0.95 + natt * 1.9, 0.16 + 0.34 * sin(natt * P));
    this.vaken.value[5] = mjuk(t, 0.6, 1.8) * (1 - mjuk(t, 4.4, 6.4));
    this.vaken.value[6] = 1 - gry;
  }
  stang() { this.scen.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose()); }
}
void malat; void utanSkugga; void VAGBREDD; void cos;
