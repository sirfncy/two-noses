import * as THREE from 'three';
import { INST } from '../installningar';
import { HUNDAR } from '../karaktarer';
import type { Fabriken } from '../regler/fabriken';
import type { Klibbdata } from '../regler/klibbet';
import { kring, oron } from './chokladhund';
import { fjader, klam, mjuk, P, Skara, synsVid, TON, vitt, type G, type P3 } from './fabriksform';
import { boll, farga, glsl, hud, ihop, malat, malatMaterial, pa, ring, ror, svarv } from './former';
import type { Hund } from './hund';
import { Ring, tassmarke } from './ringar';
import type { Pensel, Varldsvy } from './varldsvy';

/** Sockerklibbet i bild: floden, pölarna, tunnorna som har vält, och trådarna mellan tassarna och golvet. */
const SEGT = { djup: '#b92467', bas: '#e6448a', ljus: '#ff86b6', blank: '#ffe9f2', hard: '#ffb7d3', hardljus: '#ffd9e8' } as const;
const mot = (a: number, b: number, f: number) => a + (b - a) * f;

interface Varden { stelt: { value: THREE.Vector4 }; skal: { value: THREE.Vector4 }; rinn: { value: number } }
/**
 * Allt segt är samma yta. `klb` är hur långt det är till kanten, hur långt det har runnit och vad det är: 0 ligger på golvet, 1 rinner ur en tunna och 2 åker på ett band.
 * `stelt` är var det började stelna och hur långt det har hunnit, och `skal` fläcken som ett skall har gjort till karamell.
 */
const klibbfarg = (uniformer: Varden) => malatMaterial('klibb', `
bool kr=vKl.z>.5&&vKl.z<1.5;
vec2 kq=kr?vec2(vKl.x*1.7,vKl.y*1.1-rinn*4.):vec2(vQ.x*.62-rinn*.8,vQ.z*.95+rinn*.2);
float ke=kr?1.:vKl.x,ka=n3(vec3(kq,2.)),kb=n3(vec3(kq.x*2.4+4.,kq.y*1.9,rinn*.3)),kg=n3(vec3(kq.x*1.2-2.,kq.y*3.8,1.+rinn*.12));
vec3 kc=mix(${glsl(SEGT.djup)},${glsl(SEGT.bas)},smoothstep(.2,.46,ka));
kc=mix(kc,${glsl(SEGT.ljus)},smoothstep(.55,.65,kb)*.85);
kc=mix(kc,${glsl(SEGT.blank)},smoothstep(.72,.77,kg)*.92);
kc=mix(kc,${glsl(SEGT.djup)},(1.-smoothstep(.03,.17,ke))*.8);
kc=mix(kc,${glsl(SEGT.blank)},(1.-smoothstep(.02,.055,abs(ke-.23)))*.7);
if(vKl.z<.5){
// Bubblor som sakta sväller, spricker och kommer igen någon annanstans.
vec2 kn=vQ.xz/1.3,kv=floor(kn);float kh=h3(vec3(kv,3.)),ko=fract(rinn*.9+kh*7.),kR=.05+.12*ko;
vec2 km=(fract(kn)-.5-(vec2(fract(kh*37.),fract(kh*91.))-.5)*.55)*1.3;float kd=length(km),kf=step(.5,kh)*(1.-smoothstep(.93,1.,ko))*smoothstep(0.,.12,ko)*step(.35,ke);
kc=mix(kc,${glsl(SEGT.ljus)},(1.-smoothstep(kR-.02,kR,kd))*kf*.75);
kc=mix(kc,${glsl(SEGT.blank)},(1.-smoothstep(.012,.03,abs(kd-kR)))*kf*.9);
kc=mix(kc,vec3(1.),(1.-smoothstep(.015,.03,length(km+vec2(kR*.4))))*kf);
}
float kw=n3(vec3(vQ.xz*1.9,7.)),kst=smoothstep(.22,-.22,length(vQ.xz-stelt.xy)-stelt.z+kw*1.3);
kst=vKl.z>1.5?0.:max(kst,skal.w*(1.-smoothstep(skal.z-.25,skal.z,length(vQ.xz-skal.xy)+kw*.55)));
if(kst>.01){
// Hårt som en klubba: ljusa bitar med sprickor emellan.
vec2 ks=sprickan(vQ.xz*1.25+kw*.35);
vec3 kk=mix(${glsl(SEGT.hard)},${glsl(SEGT.hardljus)},smoothstep(.25,.75,ks.y));
kk=mix(kk,${glsl(SEGT.ljus)},(1.-smoothstep(.05,.2,ks.x))*.55);
kk=mix(kk,vec3(1.,.985,.99),(1.-smoothstep(.018,.05,ks.x))*.95);
kk=mix(kk,vec3(1.),smoothstep(.74,.78,kg)*.8);
kc=mix(kc,kk,kst);
}
diffuseColor.rgb=kc;`, {
  huvud: `uniform vec4 stelt,skal;uniform float rinn;varying vec3 vKl;
// Avståndet till närmaste spricka, och ett tal för biten.
vec2 sprickan(vec2 p){
vec2 n=floor(p),f=fract(p),mg=vec2(0.),mr=vec2(0.);float md=9.,mk=9.;
for(int k=0;k<9;k++){vec2 g=vec2(mod(float(k),3.)-1.,floor(float(k)/3.)-1.),r=g+vec2(h3(vec3(n+g,1.)),h3(vec3(n+g,2.)))-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
for(int k=0;k<9;k++){vec2 g=mg+vec2(mod(float(k),3.)-1.,floor(float(k)/3.)-1.),r=g+vec2(h3(vec3(n+g,1.)),h3(vec3(n+g,2.)))-f,q=r-mr;if(dot(q,q)>.0001)mk=min(mk,dot(.5*(mr+r),normalize(q)));}
return vec2(mk,h3(vec3(n+mg,5.)));
}
`, uniformer: { ...uniformer },
  horn: ['attribute vec3 klb;varying vec3 vKl;\n', 'vKl=klb;\n'],
});

/** En yta av rader bort från kameran, var och en från höger till vänster. */
function yta(rader: P3[][], klb: (i: number, k: number) => P3, sluten = false): G {
  const g = hud(rader, sluten, false);
  g.setAttribute('klb', new THREE.Float32BufferAttribute(rader.flatMap((rad, i) => rad.flatMap((_, k) => klb(i, k))), 3));
  return farga(g, '#fff');
}
/** Höjden e meter in från kanten: en rund, tjock list. */
const list = (e: number, h = 0.05) => 0.012 + h * (1 - Math.exp(-e * 8));
const KANT = [0, 0.03, 0.08, 0.16, 0.28, 0.46];

/** Floden: tvärs över hela golvet, med en rund och vågig kant mot golven, och över kanterna på sidorna ner i skumgodiset. */
function flodform({ fran, till, b }: Klibbdata['flod']): G {
  const B = b / 2, over: [number, number][] = [[0.8, -1.4], [0.55, -1.04], [0.44, -0.6], [0.37, -0.24], [0.22, -0.03], [0.02, 0.05]], n = Math.round((b - 0.8) / 0.45), MITT = 13;
  const kol: { x: number; y: number | null }[] = [...over.map(([x, y]) => ({ x: B + x, y })), ...Array.from({ length: n + 1 }, (_, i) => ({ x: B - 0.4 - ((b - 0.8) * i) / n, y: null })), ...over.map(([x, y]) => ({ x: -B - x, y })).reverse()];
  const vag = (x: number, s: number) => Math.max(0.08, 0.27 + 0.11 * Math.sin(x * 1.13 + s) + 0.08 * Math.sin(x * 2.9 + s * 2) + 0.04 * Math.sin(x * 6.1 + s));
  const kant: number[][] = [], rader = Array.from({ length: KANT.length * 2 + MITT }, (_, j) => {
    const e: number[] = [];
    kant.push(e);
    return kol.map(({ x, y }): P3 => {
      const z0 = fran + vag(x, 0), z1 = till - vag(x, 2.4), sist = KANT.at(-1)!, k = j - KANT.length;
      const z = k < 0 ? z0 - KANT[j] : k >= MITT ? z1 + KANT[KANT.length - 1 - (k - MITT)] : mot(z0 - sist, z1 + sist, (k + 1) / (MITT + 1)), in_ = Math.min(z0 - z, z - z1);
      e.push(in_);
      return [x, y ?? list(in_) + 0.012 * Math.sin(x * 0.9 + z * 0.7) * Math.min(1, in_ * 2), z];
    });
  });
  return yta(rader, (i, k) => [kant[i][k], 0, 0]);
}
/** En pöl med mjukt buktande kant. */
export function polform(x: number, z: number, r: number, typ: 0 | 2, N = 46, h = 0.05): G {
  const ut = (a: number) => r * (1 + 0.055 * Math.sin(a * 3 + 0.6 + x) + 0.045 * Math.sin(a * 5 + 2) + 0.025 * Math.sin(a * 8 + 1)) + 0.05 * r, smal = Math.min(1, r / 1.2);
  const inre = [0, 0.3, 0.6, 0.85], e = (i: number, a: number) => (i < inre.length ? ut(a) - (ut(a) - 0.46 * smal) * inre[i] : KANT[KANT.length - 1 - (i - inre.length)] * smal);
  const vinkel = (k: number) => (-k / N) * 2 * P;
  return yta(Array.from({ length: inre.length + KANT.length }, (_, i) => Array.from({ length: N }, (_, k): P3 => { const a = vinkel(k), q = ut(a) - e(i, a); return [x + Math.cos(a) * q, list(e(i, a), h), z + Math.sin(a) * q]; })), (i, k) => [e(i, vinkel(k)), 0, typ], true);
}

/** En tunna som har vält, och det sega som rinner ur den. Den ligger på sidan med öppningen åt `vrid`. */
function tunnan({ x, z, r, h, vrid }: Klibbdata['tunnor'][number]) {
  const R = h / 2, L = r * 1.8, S = Math.sin(vrid), C = Math.cos(vrid), lut = 0.07;
  /** Från tunnans egna mått till världen: a framåt ur öppningen, s åt sidan och y uppåt. */
  const ut = (a: number, s: number, y: number): P3 => [x + S * (L / 2 + a) + C * s, y, z + C * (L / 2 + a) - S * s];
  const lagg = (g: G) => g.rotateX(P / 2 + lut).rotateY(vrid).translate(x, R, z);
  const inuti = (a: number, b: number, c: number) => b > -L * 0.1 && Math.hypot(a, c) < R * 0.775;
  const kropp = svarv([[0, -L / 2], [R * 0.82, -L / 2], [R * 0.97, -L * 0.24], [R, 0], [R * 0.97, L * 0.24], [R * 0.84, L / 2], [R * 0.77, L / 2], [R * 0.76, L * 0.2], [R * 0.7, -L * 0.05], [0, -L * 0.08]], (a, b, c) => (inuti(a, b, c) ? '#9c2459' : Math.abs(b) > L * 0.47 ? '#f3a9bb' : '#e58ba0'), 28);
  const lock = pa(svarv([[0, 0], [R * 0.76, 0], [R * 0.8, 0.05], [R * 0.76, 0.1], [0, 0.11]], (a, _b, c) => (Math.hypot(a, c) > R * 0.62 ? '#e58ba0' : Math.hypot(a, c) > R * 0.5 ? TON.gradde : '#f6b9c8'), 22), ...ut(R * 0.55, R * 1.75, 0.035), [0.05, 0, -0.04]), knopp = pa(boll(R * 0.13, TON.gradde, 12), ...ut(R * 0.55, R * 1.75, 0.15), [0, 0, 0], [1, 0.7, 1]);
  const rader: [a: number, y: number, bredd: number, bukt: number][] = [[-L * 0.34, R * 0.66, 0.6, 0], [-0.04, R * 0.6, 0.6, 0.06 * R], [0.1, R * 0.5, 0.62, 0.36 * R], [0.22, R * 0.3, 0.72, 0.3 * R], [0.42, 0.17, 0.92, 0.17], [0.75, 0.1, 1.25, 0.11], [1.15, 0.055, 1.6, 0.075], [1.5, 0.01, 1.85, 0.05]];
  const K = [-1, -0.85, -0.6, -0.3, 0, 0.3, 0.6, 0.85, 1], langd = rader.map((_, i) => rader.slice(1, i + 1).reduce((l, [a, y], j) => l + Math.hypot(a - rader[j][0], y - rader[j][1]), 0));
  const tunga = yta(rader.map(([a, y, b, bukt]) => K.map((k) => ut(a + (a > 0.3 ? (1 - k * k) * 0.22 : 0), k * b * R, y - bukt * k * k * k * k))), (i, k) => [K[k] * rader[i][2] * R, langd[i], 1]);
  const kant = (v: number): P3 => ut(0.02, Math.sin(v) * R * 0.78, R - lut * L * 0.5 + Math.cos(v) * R * 0.78);
  // Sega droppar hänger från öppningens överkant.
  const strangar = ([[-0.62, 0.5], [-0.1, 0.28], [0.5, 0.7]] as const).flatMap(([v, l]) => { const [a, b, c] = kant(v), ner = b - l * R; return [ror([[a, b, c], [a + S * 0.03, mot(b, ner, 0.5), c + C * 0.03], [a + S * 0.03, ner, c + C * 0.03]], 0.03, '#ff6aa6', 6, 6), pa(boll(0.1, '#ff6aa6', 10), a, b, c, [0, 0, 0], [1.5, 0.7, 1]), pa(boll(0.075, '#ff6aa6', 10), a + S * 0.03, ner, c + C * 0.03, [0, 0, 0], [1, 1.35, 1])]; });
  return { tunga, stort: [lagg(kropp), ...[-0.3, 0.3].map((f) => lagg(pa(ring(R * 0.965, 0.05, TON.gradde), 0, L * f, 0, [P / 2, 0, 0]))), lock, knopp, ...strangar] };
}

/** En tråd som är tjock i ändarna och smal på mitten, från −0,5 till 0,5. */
const tradform = () => svarv([-0.5, -0.44, -0.32, -0.15, 0, 0.15, 0.32, 0.44, 0.5].map((y): [number, number] => [0.24 + 0.4 * Math.abs(y * 2) ** 3, y]), '#ffffff', 7);
/** Benens fästen och tassarnas mitt, i figurens egna mått. */
const BEN = HUNDAR.map(({ figur: { framben, bakben, skala } }) => ({ skala, ben: (fram: number, sida: number) => { const [[hoft], [tass]] = fram > 0 ? framben : bakben, o = new THREE.Vector3((tass[0] - hoft[0]) * sida, tass[1] - hoft[1], tass[2] - hoft[2]); return { x: tass[0] * sida, y: tass[1], z: tass[2], o }; } }));

export function klibbvy(vy: Varldsvy, f: Fabriken, { stort }: Pensel) {
  const K = f.klibbet, { polar, tunnor, flod } = K.d, V3 = THREE.Vector3;
  const u: Varden = { stelt: { value: new THREE.Vector4(0, flod.till, -9, 0) }, skal: { value: new THREE.Vector4(0, 0, 1.25, 0) }, rinn: { value: 0 } }, segt = klibbfarg(u);
  const flodz = (flod.fran + flod.till) / 2, iFloden = (z: number) => z < flod.fran + 1 && z > flod.till - 1, valta = tunnor.map((q) => ({ q, ...tunnan(q) }));
  for (const { q, stort: g } of valta) stort(q.z, ...g);
  /** Ett ställe med klibb: allt segt där är en enda form. */
  const plats = (z: number, d: number, g: G[]) => { const m = new THREE.Mesh(ihop(g), segt); m.receiveShadow = true; vitt(vy, z, d).add(m); };
  plats(flodz, flod.fran - flod.till + 1, [flodform(flod), ...valta.filter(({ q }) => iFloden(q.z)).map((q) => q.tunga)]);
  for (const q of polar) plats(q.z, q.r * 2 + 3, [polform(q.x, q.z, q.r, 0), ...valta.filter(({ q: k }) => Math.hypot(k.x - q.x, k.z - q.z) < q.r + 4).map((k) => k.tunga)]);

  // Klickarna som åker med bandet, och plattas till när valsen skrapar av dem.
  const klickar = new Skara(vy, polform(0, 0, INST.fabrik.socker.dropp.r, 2, 34, 0.09), 5, { kant: 0.03, skugga: false, material: segt }), { fran: [valsen] } = f.sockret.bandet.b;
  const trad = new Skara(vy, tradform(), 40, { kant: 0.014, skugga: false, farger: true }), klump = new Skara(vy, boll(1, '#ffffff', 12), 18, { kant: 0.025, skugga: false, farger: true });
  // Karamellskorna är kantiga, så att det syns att de är hårda.
  const sko = new Skara(vy, farga(new THREE.IcosahedronGeometry(1, 0), (x, y, z) => (Math.sin(x * 5 + z * 3) + y > 0.2 ? '#ffe3ee' : '#ffbcd6')), 4, { kant: 0.03 });
  const ringar = [vy.v.med('skall'), vy.v.med('klibb')].map((i) => { const stor = vy.v.typer[i].formaga === 'klibb', q = new Ring(stor ? 1.4 : 1.1, stor ? 'skall' : 'klibb', stor ? 'klick' : 'hall'); vy.rot.add(q.g); return { i, q }; });
  /** Munnen på den lilla: där biter han i vännens svans när hon drar. */
  const munnen = new V3();
  vy.grepp.set('klibb', () => ({ p: [munnen.x, munnen.y + 0.03, munnen.z], r: 0.02, ut: 0.26 }));

  // Når den stora inte ända fram visar en tass var hon ska stå.
  const hit = new THREE.Mesh(tassmarke('klibb', 1.5), malat);
  hit.visible = false;
  vy.rot.add(hit);

  const lage = [0, 1].map(() => ({ fast: false, w: 0, los: 9, hart: false, skor: 0, tassar: Array.from({ length: 4 }, () => ({ mark: new V3(), nu: new V3(), langd: 1 })) }));
  const N = new V3(), V = new V3(), A = new V3(), B = new V3(), C = new V3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new V3(), UPP = new V3(0, 1, 0);
  const strang = (a: THREE.Vector3, b: THREE.Vector3, tjock: number, farg: string) => {
    const l = C.subVectors(b, a).length() || 1e-3;
    trad.matris(M.compose(C.addVectors(a, b).multiplyScalar(0.5), Q.setFromUnitVectors(UPP, N.subVectors(b, a).divideScalar(l)), S.set(tjock, l, tjock)), farg);
  };
  const boj = new V3(), alder = new WeakMap<object, number>();

  vy.uppdatera.push((t, dt) => {
    if (!K.klar) u.rinn.value += dt * 0.11;
    klickar.borja();
    for (const q of K.flackar) {
      // Droppen flyter ut när den landar.
      const a = Math.min(1, (alder.get(q) ?? 0) + dt / 0.22), ut = 0.3 + 0.7 * mjuk(a), s = klam((valsen - q.z) / q.r, 0.05);
      alder.set(q, a);
      klickar.satt(q.x, 0.02, q.z - (1 - s) * 0.3, [0, q.x > 0 ? 0 : P, 0], [(1 + (1 - s) * 0.2) * ut * mjuk((valsen - q.z) / q.r, 0, 0.6), ut, s * ut]);
    }
    klickar.klar();
    u.stelt.value.z = K.klar ? K.stelnad * 11 - 0.4 : -9;
    for (const { i, q } of ringar) {
      const { fast, x, y, z } = K.hund[i], van = i ? 0 : 1, h = vy.v.hundar[van], stor = vy.v.typer[i].formaga === 'klibb', kan = stor || !K.hund[van].fast;
      if (fast) q.g.position.set(x, y + 0.1, z);
      q.rita(t, dt, { visa: fast && kan && !vy.film, nara: Math.hypot(h.x - x, h.z - z) < 6, haller: !stor && h.fast === 'klibb' });
    }
    const p = vy.film ? null : K.standplats();
    if (p && !hit.visible) hit.scale.setScalar(0.01);
    if (p) hit.position.set(p.x, 0.05, p.z);
    hit.scale.setScalar(mot(hit.scale.x, p ? 1 + Math.sin(t * 5) * 0.08 : 0, Math.min(1, dt * 10)));
    hit.visible = hit.scale.x > 0.02;
  });

  /** Tassarna, trådarna och hundarnas ställning. Körs när hundarna har ställt sig som vanligt. */
  return (hundar: readonly Hund[], t: number, dt: number) => {
    trad.borja();
    klump.borja();
    sko.borja();
    const skal = u.skal.value;
    hundar.forEach((hund, n) => {
      const i = n as 0 | 1, q = K.hund[i], l = lage[i], h = vy.v.hundar[i], d = hund.f, stor = vy.v.typer[i].formaga === 'klibb', nyss = q.fast && !l.fast;
      // Markskuggan med hundens färg ligger ovanpå det sega.
      if (h.paMarken && !h.ombord && synsVid(vy, h.z) && ((h.z < flod.fran + 0.4 && h.z > flod.till - 0.4) || K.vid(h.x, h.z, h.y))) hund.m.position.y += 0.05;
      if (!stor) d.gap.getWorldPosition(munnen);
      if (!q.fast && l.fast) (l.los = 0), (l.hart = q.skor > 0);
      l.fast = q.fast;
      l.los += dt;
      l.w += ((q.fast ? 1 : 0) - l.w) * Math.min(1, dt * (q.fast ? 14 : 22));
      const skor = q.skor > 0, slapp = l.los < 0.3, seg = q.fast ? 1 : q.seg, golv = q.fast ? q.y : h.y;
      if (skor && !l.skor) skal.set(slapp ? q.x : h.x, slapp ? q.z : h.z, 1.3, skal.w);
      if (stor) skal.w = skor ? Math.min(1, skal.w + dt * 12) : Math.max(0, skal.w - dt * 1.1);
      if (l.w < 0.01 && seg < 0.02 && !slapp && !skor && !l.skor) return;
      const strav = klam(Math.hypot(q.dx, q.dz) / 0.4), w = l.w;
      if (q.fast) {
        // Kroppen lutar sig dit den drar, och tassarna sitter kvar.
        A.set(q.x + q.dx, q.y, q.z + q.dz);
        if (strav > 0.02) kring(hund, A, B.set(q.dz, 0, -q.dx).normalize(), Math.min(0.32, strav * 0.26) * w);
        d.kropp.position.y -= (stor ? 0.1 : 0.05) * (1 - strav) * w;
        d.kropp.rotation.x += Math.sin(t * 11 + i) * 0.03 * strav * w;
        oron(hund, w * 0.7, 0.2 + strav * 0.25, -0.5 * strav, t, 0.05);
        if (!stor && q.drag > 0) hund.hallning = { bar: true };
      }
      d.g.updateMatrixWorld(true);
      const { skala, ben } = BEN[i], nos = h.vinkel, c = Math.cos(nos), s = Math.sin(nos), farg = (slapp && l.hart) || skor ? '#ffd9e8' : '#ff6aa6';
      d.ben.forEach(({ m, fram, sida }, j) => {
        const { x, y, z, o } = ben(fram, sida), lx = x * skala, lz = (z - 0.2) * skala, ty = y * skala, p = l.tassar[j];
        if (q.fast) {
          A.set(q.x + lx * c + lz * s, golv, q.z - lx * s + lz * c);
          if (nyss) p.mark.copy(A);
          else p.mark.lerp(A, Math.min(1, dt * 6));
          // Halva vägen töjs benet, och resten trådarna under tassen. En tass i taget försöker komma loss.
          const lyft = (0.03 + 0.15 * strav) * Math.max(0, Math.sin(t * 3.6 + j * 1.9)) ** 2, med = fram > 0 ? 0.74 : 0.5;
          p.nu.set(p.mark.x + q.dx * med, golv + ty + strav * 0.09 + lyft + q.dy * 0.8, p.mark.z + q.dz * med);
          boj.copy(p.nu);
          m.parent!.worldToLocal(boj).sub(m.position);
          const len = boj.length() || 1;
          p.langd = len / o.length();
          m.rotation.x = mot(m.rotation.x, Math.atan2(-boj.z, -boj.y) - Math.atan2(-o.z, -o.y), w);
          m.rotation.z = mot(m.rotation.z, Math.asin(klam(boj.x / len, -1, 1)), w);
        } else {
          p.nu.copy(o).applyMatrix4(m.matrixWorld);
          if (!slapp && p.nu.y - golv < ty + 0.045) p.mark.set(p.nu.x, golv, p.nu.z);
        }
        m.scale.y = mot(1, p.langd, w < 0.01 ? 0 : w);
        // Trådarna från golvet till tassen, tunnare ju längre de töjs.
        A.copy(p.mark).setY(p.mark.y + 0.035);
        const avst = A.distanceTo(p.nu), styrka = q.fast ? 1 : slapp ? 1 - l.los / 0.3 : skor ? 0 : seg;
        if (styrka > 0.05 && avst > 0.09 && avst < (q.fast || slapp ? 1.7 : 0.55)) for (let k = 0; k < 3; k++) {
          const v = j * 2.1 + k * 2.09, r = stor ? 0.1 : 0.075;
          strang(V.set(A.x + Math.cos(v) * r, A.y, A.z + Math.sin(v) * r), B.set(p.nu.x + Math.cos(v) * r * 0.4, p.nu.y - 0.02, p.nu.z + Math.sin(v) * r * 0.4), ((stor ? 0.27 : 0.21) * styrka * (k ? 0.72 : 1)) / (1 + 1.5 * avst), farg);
        }
        const kl = (stor ? 0.145 : 0.112) * (skor ? 0 : slapp ? 1 - l.los / 0.3 : Math.min(1, seg * 1.4));
        if (kl > 0.02) klump.satt(p.nu.x, p.nu.y - 0.015, p.nu.z, [0, nos, 0], [kl, kl * 0.78, kl * 1.15], '#ff5c9e');
        if (q.fast) { const r = (stor ? 0.23 : 0.18) * Math.min(1, w * 1.2); klump.satt(p.mark.x, golv + 0.03, p.mark.z, [0, j, 0], [r, r * 0.36, r], '#ff5c9e'); }
        if (skor) { const r = (stor ? 0.175 : 0.13) * fjader(klam((INST.fabrik.klibb.skor.tid - q.skor) * 7)); sko.satt(p.nu.x, p.nu.y - 0.01, p.nu.z, [0.4 * j, nos + j, 0.3], [r, r * 0.9, r * 1.15]); }
        else if (l.skor) vy.puff(p.nu.x, p.nu.y, p.nu.z, '#ffd9e8', 4, 2);
      });
      l.skor = q.skor;
    });
    trad.klar();
    klump.klar();
    sko.klar();
  };
}
