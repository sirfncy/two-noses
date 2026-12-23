import * as THREE from 'three';
import { RANNA, skalen, type Chokladkanan, type Ranna } from '../regler/chokladkanan';
import { boll, cyl, farga, glsl, hud, ihop, malatMaterial, pa, piller, ring, svarv, type Farg } from './former';
import { kexform, klam, P, skumform, TON, virvel, type G, type P3 } from './fabriksform';
import { VEMFARG } from './ringar';

/** Allt som chokladkanan är byggd av: rännorna, chokladen, luckorna och trattarna. `chokladvy.ts` ställer ut dem och `chokladsjo.ts` ritar sjön. */
export const BLA = VEMFARG.skall, GUL = VEMFARG.klibb;
/** Kanterna är randiga i den hunds färg som åker där, och godiset i rännan har två ljusa toner av den. */
export const KANT = [[BLA, TON.gradde], [GUL, TON.gradde]] as const, BAND = [['#cfe7fb', '#e9f5ff'], ['#ffe7ad', '#fff6dc']] as const;
const V3 = THREE.Vector3, M4 = THREE.Matrix4;
type M = THREE.Matrix4;

// ---------- Var något är ----------
export type Rannor = Chokladkanan['rannor'];
/** Ställer något i en ränna: x är åt höger, y uppåt från chokladens mitt och -z framåt. */
export const stall = (R: Rannor, r: Ranna, u: number): M => new M4().makeRotationY(-Math.atan(R.lut(r, u)[0])).setPosition(new V3(...R.punkt(r, u)));
export const hit = (m: M, x: number, y: number, z: number) => new V3(x, y, z).applyMatrix4(m);
export const lista = (v: THREE.Vector3) => v.toArray() as P3;
const UPP = new V3(0, 1, 0), Q = new THREE.Quaternion(), S = new V3(), A = new V3(), O = new M4();
/** En pinne mellan två punkter. Formen är en meter hög med mitten i origo. */
export const mellan = (a: THREE.Vector3, b: THREE.Vector3) => { S.subVectors(b, a); const l = S.length() || 1e-3; Q.setFromUnitVectors(UPP, S.divideScalar(l)); return O.compose(A.addVectors(a, b).multiplyScalar(0.5), Q, S.set(1, l, 1)); };
/** En punkt på en bruten linje, s meter från början. */
export function langs(p: readonly THREE.Vector3[], s: number, ut: THREE.Vector3) {
  for (let i = 1; i < p.length; i++) {
    const l = p[i].distanceTo(p[i - 1]);
    if (s <= l || i === p.length - 1) return ut.lerpVectors(p[i - 1], p[i], klam(s / l));
    s -= l;
  }
  return ut.copy(p[0]);
}

// ---------- Rännorna ----------
/** Rännan i genomskärning, ett varv runt: ut över kanten, runt under och in igen. */
const PROFIL = [[-1.2, 0.2], [-1.42, 0.4], [-1.6, 0.34], [-1.56, 0.02], [-1.15, -0.3], [-0.5, -0.45], [0, -0.48], [0.5, -0.45], [1.15, -0.3], [1.56, 0.02], [1.6, 0.34], [1.42, 0.4], [1.2, 0.2], [0.6, 0], [0, -0.07], [-0.6, 0]] as const;
/** Undersidan på rännan, räknat från chokladens mitt. */
export const UNDER = 0.48;
export const rannbit = (R: Rannor, r: Ranna, u0: number, u1: number, farg: string): G => farga(hud([u0, (u0 + u1) / 2, u1].map((u) => { const m = stall(R, r, u); return PROFIL.map(([w, y]) => lista(hit(m, w, y, 0))); }), true, false), farg);
/** Väggen längst bak. */
export const gavel = (farg: string): G => farga(new THREE.ExtrudeGeometry(new THREE.Shape(PROFIL.slice(1, 12).map(([w, y]) => new THREE.Vector2(w, y))), { depth: 0.16, bevelEnabled: false }), farg);
/** En rund kant längs rännan med ränder som vrider sig, i ett stycke även om den är byggd i bitar. */
export function randkant(R: Rannor, r: Ranna, w: number, u0: number, u1: number): G {
  const N = 8, n = Math.max(2, Math.round((u1 - u0) / 0.4)), rad = 0.17;
  const rader = Array.from({ length: n + 1 }, (_, i) => { const u = u0 + ((u1 - u0) * i) / n, m = stall(R, r, u); return Array.from({ length: N }, (_, j): P3 => { const a = (j / N) * 2 * P - u * 0.98; return lista(hit(m, w + Math.cos(a) * rad, 0.42 + Math.sin(a) * rad, 0)); }); });
  // Varje remsa runt om har sin egen färg, så att randen blir skarp.
  return ihop(Array.from({ length: N }, (_, j) => farga(hud(rader.map((q) => [q[j], q[(j + 1) % N]]), false, false), KANT[r][Math.floor(j / 2) % 2])));
}

// ---------- Chokladen ----------
/** Var i sidled chokladen har hörn, från höger till vänster. */
export const TVARS = [1.27, 0.95, 0.5, 0, -0.5, -0.95, -1.27].map((w) => (w * RANNA) / 1.5);
/**
 * All choklad i kanan är en enda yta med ett material. `kan` är hur långt den har runnit, hur långt från mitten och vad det är: 0 och 1 är rännorna, 2 sjön och 3 fallet ut genom hålet.
 * `front` är hur långt den har kommit, `vrid` hur sjön har snurrat och `ut` hur mycket som har runnit ut genom hålet.
 */
export const chokladfarg = (uniformer: Record<'front' | 'vrid' | 'ut', { value: number }>, [X, Z]: readonly [number, number]) => malatMaterial('kanchoklad', `
float ku=vKan.x,kw=vKan.y,kt=vKan.z,lju=0.;
vec2 kq;
if(kt<1.5){
// Fronten är rund och vågig där den rinner fram.
float fr=front+.6*sin(kw*2.3+tid*1.7)+.3*sin(kw*5.1-tid*2.3)-.9*kw*kw;
if(ku>fr)discard;
lju=(1.-smoothstep(.2,1.5,fr-ku))*.8;
kq=vec2(kw*1.2+.6*n3(vec3(ku*.33-tid*1.2,kw*.8,2.)),ku*.34-tid*1.5+kt*7.);
}else if(kt<2.5){
// I sjön snurrar allt runt mitten, i tre armar. Där rännorna rinner i skummar det.
vec2 d=vQ.xz-vec2(${X.toFixed(2)},${Z.toFixed(2)});
float rr=length(d),vv=vrid-log(rr+.7)*4.,arm=(atan(-d.x,d.y)-vv)*.4774648+.24*n3(vec3(vQ.xz*.9,tid*.2)),f=fract(arm);
kq=vec2(d.x*cos(vv)+d.y*sin(vv),d.y*cos(vv)-d.x*sin(vv))*.75;
lju=smoothstep(.1,.22,f)*(1.-smoothstep(.34,.52,f))*smoothstep(1.,2.6,rr)*.8+smoothstep(6.6,7.2,rr+.3*sin(arm*12.56637))*.7;
lju=max(lju,(1.-smoothstep(.9,1.7,length(vec2(abs(d.x)-2.4,(d.y-5.3)*1.25))+.35*n3(vec3(vQ.xz*2.6,tid*1.6))))*.95);
kw=1.3*(1.-smoothstep(.5,2.1,rr));
}else{
if(ku>ut)discard;
kq=vec2(kw*1.4,ku*.4-tid*2.1);
}
float ka=n3(vec3(kq,3.)),kb=n3(vec3(kq.x*2.2,kq.y*.6+3.,tid*.08));
vec3 kc=mix(${glsl('#5f3520')},${glsl('#7d4a2c')},smoothstep(.32,.62,ka));
kc=mix(kc,${glsl('#a56a40')},smoothstep(.58,.68,kb)*.75);
if(kt<1.5)lju=max(lju,smoothstep(1.,1.2,abs(kw)+.07*sin(ku*3.-tid*5.))*.85);
kc=mix(kc,${glsl('#c98d5c')},clamp(lju,0.,1.));
kc=mix(kc,${glsl('#f1d3b0')},smoothstep(.77,.81,kb+ka*.12)*.8);
if(kt>1.5&&kt<2.5)kc=mix(kc,${glsl('#3a1f14')},smoothstep(.2,1.2,kw));
diffuseColor.rgb=kc;`, {
  huvud: 'uniform float front,vrid,ut;varying vec3 vKan;\n', uniformer,
  horn: ['attribute vec3 kan;varying vec3 vKan;\n', 'vKan=kan;\n'],
});
/** En yta med choklad av rader tvärs över strömmen, från höger till vänster. */
export function chokladyta(rader: P3[][], kan: (i: number, k: number) => P3): G {
  const g = hud(rader, false, false);
  g.setAttribute('kan', new THREE.Float32BufferAttribute(rader.flatMap((rad, i) => rad.flatMap((_, k) => kan(i, k))), 3));
  return farga(g, '#fff');
}
/** Chokladen i en ränna, från början och över kanten ner till `botten`. */
export function rannchoklad(R: Rannor, r: Ranna, L: number, botten: number): G {
  const rader: P3[][] = [], kan: P3[][] = [], n = Math.ceil(L / 0.8);
  for (let i = 0; i <= n; i++) { const u = 0.04 + ((L - 0.04) * i) / n, m = stall(R, r, u); rader.push(TVARS.map((w) => lista(hit(m, w, skalen(w), 0)))); kan.push(TVARS.map((w): P3 => [u, w, r])); }
  const m = stall(R, r, L);
  for (const f of [0.2, 0.45, 0.7, 1]) { rader.push(TVARS.map((w) => { const q = hit(m, w * (1 - 0.12 * f), skalen(w) * (1 - f), -0.95 * Math.sqrt(f)); q.y += (botten - q.y) * f * f; return lista(q); })); kan.push(TVARS.map((w): P3 => [L + 2 * f, w, r])); }
  return chokladyta(rader, (i, k) => kan[i][k]);
}
/** En rund stråle som faller från en punkt till en annan, och är bredast där den landar. */
export function strale(fran: THREE.Vector3, till: THREE.Vector3, r: Ranna): G {
  const N = 10;
  return chokladyta(Array.from({ length: 6 }, (_, i) => {
    const f = i / 5, c = new V3().lerpVectors(fran, till, f), rr = 0.36 + f * 0.14;
    c.y = fran.y + (till.y - fran.y) * f * f;
    return Array.from({ length: N + 1 }, (_, k): P3 => { const a = (-k / N) * 2 * P; return [c.x + Math.cos(a) * rr, c.y, c.z + Math.sin(a) * rr]; });
  }), (i, k) => [-1 + i / 5.2, Math.cos((k / N) * 2 * P) * 0.5, r]);
}

// ---------- Luckorna, trattarna och det andra ----------
/** Kexluckan: ett stort runt kex på högkant, med mjuka skumbitar nertill där nosen tar emot och en gul knopp där linan sitter. Mitten i origo. */
export const kexlucka = (): G => ihop([
  pa(kexform(1.44, 0.34, 3, 11, 30), 0, 0, -0.17, [P / 2, 0, 0]), pa(ring(1.42, 0.11, GUL), 0, 0, 0),
  ...[-0.93, -0.31, 0.31, 0.93].map((x, i) => pa(skumform(0.33, 0.42, i % 2 ? TON.rosa : '#fffaf0', 12), x, -0.62 + Math.abs(x) * 0.12, 0.12, [P / 2, 0, 0])),
  pa(boll(0.24, GUL, 12), 0, 1.3, 0.04), pa(ring(0.2, 0.06, TON.gradde), 0, 1.5, 0.04),
]);
/** En åttondel av proppen: en skärva av ett klot av hårt godis, i hörnet där x, y och z är större än noll. */
export function skarva(): G {
  const R = 1.18, n = 5, rutor: P3[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j): P3 => { const a = (i / n) * (P / 2), b = (j / n) * (P / 2); return [Math.sin(b) * Math.cos(a) * R, Math.cos(b) * R, Math.sin(b) * Math.sin(a) * R]; }));
  const ytter = farga(hud(rutor, false, false), (_x, y, z) => (y > R * 0.72 ? '#b9ddfb' : z > R * 0.6 ? '#7dbdf5' : BLA)), brott = (start: number) => farga(new THREE.CircleGeometry(R, 6, start, P / 2), '#dff0ff');
  // De tre plana sidorna där den har spruckit.
  return ihop([ytter, brott(P / 2).rotateY(P), brott(0).rotateX(P / 2), brott(0).rotateY(-P / 2)]);
}
/** Klockan i den lillas tratt och i luren på andra sidan. Öppningen tittar mot +z och origo är i halsen. */
export const klocka = (): G => ihop([pa(svarv([[0.14, -0.1], [0.17, 0.12], [0.27, 0.28], [0.47, 0.42], [0.72, 0.5], [0.77, 0.54], [0.74, 0.58], [0.45, 0.46], [0.22, 0.3], [0.04, 0.16]], (x, y, z) => (Math.hypot(x, z) > 0.68 ? TON.gradde : y > 0.56 || Math.hypot(x, z) > 0.62 ? '#57a8ee' : BLA), 24), 0, 0, 0, [P / 2, 0, 0]), pa(boll(0.13, '#fff3c0', 10), 0, 0, 0.36)]);
/** En vågig vall av choklad runt en hund som åker: högst framför och låg bakåt. */
export function bogvag(): G {
  const N = 20, T = 5;
  return farga(hud(Array.from({ length: N + 1 }, (_, i): P3[] => {
    const f = (i / N) * 2 - 1, a = f * 2.15, r = 0.62 + 0.34 * f * f, h = 0.24 * (1 - 0.85 * f * f), b = 0.2 + 0.05 * (1 - f * f), x = Math.sin(a), z = -Math.cos(a) * (1 + 0.35 * f * f);
    return Array.from({ length: T + 1 }, (_, k): P3 => { const v = (k / T) * P, ro = r - Math.cos(v) * b; return [x * ro, Math.sin(v) * h - 0.03, z * ro]; });
  }), false, false), (_x, y) => (y > 0.13 ? '#c08455' : y > 0.05 ? '#99613a' : '#7d4a2c'));
}
/** Proppen i sjön: en stor platt karamell, blå till vänster och gul till höger, för att båda behövs. Tittar åt +z, och på baksidan sitter öglan för repet. */
export const stopp = (r: number): G => ihop([
  virvel(r, 0.95, { farger: [GUL, '#ffd873', GUL, '#fff3cf', GUL, '#ffd873', BLA, '#83c4fb', BLA, '#e4f2ff', BLA, '#83c4fb'], rander: 1, vrid: 0.5, n: 10, sidor: 48 }).rotateZ(P / 2 + 0.5), pa(ring(r * 0.985, 0.13, TON.gradde), 0, 0, 0),
  pa(cyl(0.13, 0.16, 0.5, TON.gradde, 10), 0, 0, -0.6, [P / 2, 0, 0]), pa(ring(0.24, 0.075, GUL), 0, 0, -0.98, [0, P / 2, 0]),
]);
/** En munk att flyta i, med glasyr i hundens färg och strössel. Hålet är i mitten och origo på halva höjden. */
export function munk(R: number, r: number, farg: string, ljus: string): G {
  const N = 40, T = 9, glasyr = hud(Array.from({ length: N }, (_, i) => {
    const a = (i / N) * 2 * P, kant = 0.32 + 0.2 * Math.sin(a * 5 + 1) + 0.12 * Math.sin(a * 11);
    return Array.from({ length: T }, (_, k): P3 => { const v = kant - 0.35 + ((P - 2 * kant + 0.7) * k) / (T - 1), q = r * (k === 0 || k === T - 1 ? 0.98 : 1.07), x = R + Math.cos(v) * q; return [Math.cos(a) * x, Math.sin(v) * q, -Math.sin(a) * x]; });
  }), false, true);
  const strossel = Array.from({ length: Math.round(R * 26) }, (_, i) => { const a = i * 2.399, v = P / 2 + Math.sin(i * 1.7) * 0.75, x = R + Math.cos(v) * r * 1.08; return pa(piller(0.035, 0.11, ['#ffffff', '#ff8fab', TON.rod, '#fff3c4'][i % 4]), Math.cos(a) * x, Math.sin(v) * r * 1.08, Math.sin(a) * x, [P / 2, 0, i * 1.9]); });
  return ihop([farga(new THREE.TorusGeometry(R, r, 12, 34).rotateX(P / 2), (_x, y) => (y < -r * 0.5 ? TON.kex : TON.kexljus)), farga(glasyr, (_x, y) => (y > r * 0.85 ? ljus : farg)), ...strossel]);
}
/** En hög vispgrädde ur en spritspåse: tre varv som blir smalare uppåt, med räfflor som snurrar. */
export function graddform(r: number, h: number): G {
  const N = 72, R = 30, farg: Farg = (x, y, z) => { const dal = Math.cos(Math.atan2(z, x) * 9 - (y / h) * 7); return y < h * 0.05 ? '#f6d9cc' : dal < -0.55 ? '#f7e3d8' : '#fffaf0'; };
  return farga(hud(Array.from({ length: R + 1 }, (_, i) => {
    const f = i / R, varv = (f * 3) % 1, q = (1.02 - f ** 1.15) * (1 + 0.13 * Math.sin(Math.min(1, varv + (f === 1 ? 1 : 0)) * P)) + 0.004;
    return Array.from({ length: N }, (_, k): P3 => { const a = (k / N) * 2 * P, v = q * r * (1 + 0.075 * Math.cos(a * 9 - f * 7)); return [Math.cos(a) * v, f ** 1.05 * h, Math.sin(a) * v]; });
  }), true, false), farg);
}
