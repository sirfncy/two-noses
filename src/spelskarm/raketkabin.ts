import * as THREE from 'three';
import { boll, cyl, farga, glsl, hud, ihop, kantad, malatMaterial, pa, piller, ring, ror, sak, svarv, utanSkugga } from './former';
import { mala, nat, smalt, type Falt } from './mjuk';
import type { Natthimmel } from './natthimmel';
import { klam, mellan, mjuk, skenet } from './rymdform';
import { FORMER } from './sakerna';

/**
 * Inne i raketen: ett runt, varmt rum med två säten i hundarnas färger, spakar, mätare och tre lampor över det stora fönstret.
 * Den stora röda knappen ser ut precis som en sittpuff.
 */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const { sin, cos, PI, hypot, max, min, abs } = Math;
const GULD = '#ffc933', MORKGULD = '#d98a1c', ROD = '#e63f52', BRUN = '#8a5530', STAL = '#8c90ad';

/** Rummets radie, och hur långt väggarna fortsätter förbi kameran. */
const R = 2.7, FRAM = 6;
export const FONSTRET = { y: 1.88, r: 0.96, z: -2.46 };
/** Knappen som ser ut som en puff, och sätena. Först den lilla hundens. */
export const KNAPPEN = { x: -0.62, z: 0.75, r: 0.44, topp: 0.5, ner: 0.17 };
export const SATEN: { x: number; z: number; vrid: number; topp: number; s: number; farg: string; mork: string }[] = [{ x: -1.66, z: -0.4, vrid: 0.3, topp: 0.38, s: 0.86, farg: '#3f98e6', mork: '#2272bd' }, { x: 1.12, z: -0.15, vrid: -0.2, topp: 0.42, s: 1.16, farg: '#f5b02a', mork: '#cf8914' }];
const LAMPOR = [-0.68, 0, 0.68];

/** Väggens plats och riktning inåt, från höger framtill, runt baksidan och till vänster framtill. */
const vaggen = (u: number): [x: number, z: number, inx: number, inz: number] => {
  const b = PI * R, L = b + FRAM * 2, s = u * L;
  if (s < FRAM) return [R, FRAM - s, -1, 0];
  if (s > FRAM + b) return [-R, s - FRAM - b, 1, 0];
  const v = (s - FRAM) / R;
  return [cos(v) * R, -sin(v) * R, -cos(v), sin(v)];
};
/** Väggen från golvet upp till mitten av taket: hur långt in den är och hur högt upp. */
const PROFIL = new THREE.SplineCurve([[0.02, 0], [0, 0.7], [0, 1.6], [0, 2.4], [0.02, 3], [0.22, 3.5], [0.8, 3.95], [1.7, 4.2], [R, 4.26]].map(([d, y]) => new THREE.Vector2(d, y))).getPoints(32);
const rundlada = (hx: number, hy: number, hz: number, r: number): Falt => (x, y, z) => { const a = abs(x) - hx + r, b = abs(y) - hy + r, c = abs(z) - hz + r; return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r; };

/** Dynan man sitter på, och skalet runt den. Avståndet är mindre än noll inne i sätet. */
const dynan: Falt = (px, py, pz) => { const r = hypot(px, pz - 0.03); return hypot(max(0, r - 0.36), (py - 0.01) * 1.05) - 0.155; };
const satet: Falt = (px, py, pz) => {
  const a = hypot(px, pz * 0.96) - 0.55 - py * 0.07, over = py - (0.74 - 1.5 * max(0, pz + 0.3) ** 1.7), fram = pz - 0.34;
  return min(hypot(max(0, abs(a) - 0.035), max(0, over, -py - 0.18), max(0, fram)) - 0.085, dynan(px, py, pz), hypot(max(0, hypot(px, pz) - 0.4), max(0, abs(py + 0.2) - 0.02)) - 0.09);
};
/** Hur långt det är från en punkt i rummet till ett säte. */
export const tillSatet = (nr: number, x: number, y: number, z: number) => {
  const q = SATEN[nr], [dx, dz] = [x - q.x, z - q.z], [c, w] = [cos(q.vrid), sin(q.vrid)];
  return satet((dx * c - dz * w) / q.s, (y - q.topp) / q.s + 0.16, (dx * w + dz * c) / q.s) * q.s;
};

/** Väggen är röd längst ner, med en guldlist och målade paneler ovanför. */
const vaggfarg = malatMaterial('kabinvagg', `float vy=vQ.y+(n3(vQ*2.4)-.5)*.03,vv=vQ.z>0.?sign(vQ.x)*(1.571+vQ.z/2.7):atan(vQ.x,-vQ.z);
vec3 vg=mix(${glsl('#ffe9c6')},${glsl('#f8d59d')},smoothstep(2.6,3.6,vy)+.35*(n3(vQ*vec3(1.6,3.,1.6))-.5));
float som=min(abs(vy-1.02),abs(vy-2.98));vg*=1.-.2*(1.-smoothstep(.008,.02,som));
float ruta=abs(fract(vv*1.9+.5)-.5)/1.9*2.7;vg*=1.-.2*(1.-smoothstep(.008,.02,ruta))*step(1.02,vy)*step(vy,2.98);
vg=mix(vg,${glsl('#ffc933')},smoothstep(.735,.722,vy));vg=mix(vg,${glsl('#dd5a66')},smoothstep(.645,.632,vy));vg*=1.-.25*smoothstep(.14,0.,vy);diffuseColor.rgb=vg;`);
/** Golvet är av plank, med en rund matta. */
const golvfarg = malatMaterial('kabingolv', `float gp=vQ.x/.36,gi=floor(gp),gs=min(fract(gp),1.-fract(gp))*.36,gz=fract(vQ.z/2.6+h3(vec3(gi,3.,1.)))*2.6;
vec3 gf=mix(${glsl('#c08448')},${glsl('#ad733a')},h3(vec3(gi,1.,floor(vQ.z/2.6+h3(vec3(gi,3.,1.))))))*(.93+.14*n3(vec3(vQ.x*9.,1.,vQ.z*1.6)));
gf*=1.-.42*(1.-smoothstep(.006,.016,min(gs,min(gz,2.6-gz))));
vec2 mp=vQ.xz-vec2(-.1,.5);float mr=length(mp)+(n3(vec3(mp*3.,1.))-.5)*.03;vec3 mf=mix(${glsl('#5f9fb0')},${glsl('#6db1bd')},step(.5,fract(mr*3.4)));mf=mix(mf,${glsl('#fff0cf')},smoothstep(1.5,1.52,mr)-smoothstep(1.62,1.64,mr));mf=mix(mf,${glsl('#e2646f')},smoothstep(1.72,1.74,mr));
diffuseColor.rgb=mix(mf,gf,smoothstep(1.82,1.84,mr));`);

function rummet(): THREE.Object3D {
  const U = 96, rader = PROFIL.map(({ x: d, y }) => Array.from({ length: U + 1 }, (_, k): P3 => { const [x, z, ix, iz] = vaggen(k / U); return [x + ix * d, y, z + iz * d]; }));
  // `delar` kastar skugga. `pynt` sitter på väggen och gör det inte.
  const delar: G[] = [], pynt: G[] = [];
  // Spant med nitar, som i en båt.
  for (const u of [0.24, 0.335, 0.405, 0.595, 0.665, 0.76]) {
    const [x, z, ix, iz] = vaggen(u);
    pynt.push(kantad(ror(PROFIL.filter((_, i) => i % 3 === 0 || i === 32).map((p): P3 => [x + ix * (p.x + 0.03), p.y, z + iz * (p.x + 0.03)]), 0.07, '#eec188', 26, 8), 0.8));
    for (let i = 3; i < 26; i += 4) pynt.push(kantad(boll(0.036, MORKGULD, 7).translate(x + ix * (PROFIL[i].x + 0.1), PROFIL[i].y, z + iz * (PROFIL[i].x + 0.1)), 0));
  }
  // Spanten möts mitt i taket, under en rund knopp.
  pynt.push(kantad(boll(0.34, GULD, 22).scale(1, 0.5, 1).translate(0, 4.2, 0), 0.8), kantad(boll(0.15, MORKGULD, 14).scale(1, 0.6, 1).translate(0, 4.03, 0), 0.5));
  // ---------- Fönstret ----------
  const f = FONSTRET;
  pynt.push(kantad(pa(ring(f.r + 0.09, 0.14, GULD, PI * 2, [14, 60]), 0, f.y, f.z + 0.06)), ...Array.from({ length: 12 }, (_, i) => { const v = (i / 12) * 2 * PI + 0.26; return kantad(boll(0.044, MORKGULD, 8).translate(sin(v) * (f.r + 0.11), f.y + cos(v) * (f.r + 0.11), f.z + 0.2), 0); }));
  // ---------- Pulpeten under fönstret, med mätare, spakar och knappar ----------
  const bas = rundlada(1.62, 0.3, 0.42, 0.2), pulpet = mala(nat((x, y, z) => smalt(bas(x, y - (z + 0.1) * -0.32, z + x * x * 0.14), rundlada(1.2, 0.42, 0.24, 0.16)(x, y + 0.5, z + x * x * 0.14 + 0.12), 0.12), [[-1.8, -1.05, -1.1], [1.8, 0.6, 0.7]], 0.055), (_x, y, z) => (y < -0.16 ? '#c9444f' : z > 0.27 ? '#fff3dc' : '#f3e2c4'));
  delar.push(kantad(pa(pulpet, 0, 0.62, -1.78)));
  for (const [x, r, v] of [[-0.98, 0.2, 0.7], [-0.46, 0.15, -0.9], [0.94, 0.19, -0.3]] as const) {
    const z = -1.6 - x * x * 0.14, y = 0.84;
    delar.push(...[pa(cyl(r, r, 0.05, GULD, 26), x, y, z, [0.32, 0, 0]), pa(cyl(r * 0.84, r * 0.84, 0.06, '#fffaf0', 26), x, y + 0.008, z, [0.32, 0, 0])].map((g) => kantad(g, 0.5)), kantad(pa(piller(0.013, r * 0.56, ROD), x + sin(v) * r * 0.24, y + 0.045, z - cos(v) * r * 0.24, [PI / 2 + 0.32, 0, -v]), 0));
    for (let i = 0; i < 7; i++) { const a = -1.9 + i * 0.633; delar.push(kantad(pa(boll(0.016, BRUN, 6), x + sin(a) * r * 0.66, y + 0.04 + cos(a) * r * 0.2, z - cos(a) * r * 0.62), 0)); }
  }
  for (const [x, farg] of [[0.2, '#5fbf5a'], [0.4, '#8f7ad6'], [0.6, '#ff8a3c']] as const) delar.push(kantad(pa(boll(0.07, farg, 12), x, 0.86, -1.5 - x * x * 0.14, [0, 0, 0], [1, 0.7, 1]), 0.5));
  // ---------- Sätena: en rund dyna i ett skal som ett halvt ägg ----------
  for (const { x, z, vrid, topp, s, farg, mork } of SATEN) {
    const form = mala(nat(satet, [[-0.85, -0.42, -0.82], [0.85, 0.95, 0.72]], 0.046), (px, py, pz) => (dynan(px, py, pz) < 0.03 && py > -0.1 ? farg : hypot(px, pz) > 0.56 + py * 0.07 || py < -0.1 ? mork : farg));
    delar.push(kantad(pa(form, x, topp - 0.16 * s, z, [0, vrid, 0], [s, s, s])), kantad(pa(cyl(0.16 * s, 0.32 * s, topp - 0.36 * s, STAL, 18), x, (topp - 0.36 * s) / 2, z), 0.7));
  }
  // Sockeln som knappen sitter i.
  const k = KNAPPEN;
  delar.push(kantad(pa(svarv([[k.r + 0.2, 0], [k.r + 0.19, 0.12], [k.r + 0.1, 0.2], [k.r + 0.03, 0.22], [k.r + 0.02, 0.1]], (_x, y) => (y > 0.17 ? GULD : MORKGULD), 40), k.x, 0, k.z)));
  // Hållaren för de tre lamporna, och en krok på väggen.
  pynt.push(kantad(ror([[-1.12, 3.16, -2.3], [-0.56, 3.26, -2.42], [0, 3.29, -2.46], [0.56, 3.26, -2.42], [1.12, 3.16, -2.3]], 0.12, '#c9444f', 30, 10)));
  for (const x of LAMPOR) pynt.push(kantad(pa(cyl(0.21, 0.24, 0.12, MORKGULD, 24), x, 3.28 - x * x * 0.1, -2.33 + x * x * 0.1, [PI / 2 - 0.18, 0, 0]), 0.8));
  pynt.push(kantad(ror([[2.62, 2.05, 0.1], [2.42, 2.03, 0.1], [2.36, 2.1, 0.1]], 0.04, GULD, 8, 7), 0.7));
  const g = sak(ihop(delar), 0.04), skal = new THREE.Mesh(hud(rader, false, false), vaggfarg), mark = new THREE.Mesh(farga(new THREE.PlaneGeometry(R * 2.1, R + FRAM + 0.2).rotateX(-PI / 2).translate(0, 0, (FRAM - R) / 2), '#ffffff'), golvfarg);
  farga(skal.geometry, '#ffffff');
  mark.receiveShadow = skal.receiveShadow = true;
  g.add(utanSkugga(sak(ihop(pynt), 0.04)), skal, mark);
  return g;
}

/** Vad som syns genom rutan: hur tätt molnen ligger, var de har en glipa och hur stor den är, imman på insidan, och två streck där tassarna har torkat (x och y från mitten av rutan, uppifrån och ner). */
export interface Rutan { moln: number; glipa: readonly [x: number, y: number, storlek: number]; imma: number; torkat: readonly [x: number, y0: number, y1: number][] }
const KLAR: Rutan = { moln: 0, glipa: [0, 0, 0], imma: 0, torkat: [] };
const MOLNEN = `if(moln>.01){vec2 mq=vP*vec2(1.25,.8)+vec2(0.,tid*2.3);float mt=n3(vec3(mq*1.5,2.))*.6+n3(vec3(mq*3.3+4.,5.))*.28+n3(vec3(mq*8.,1.))*.12;
vec2 gl=(vP-glipa.xy)*vec2(1.,.8);float tat=smoothstep(.36,.56,mt+(moln-.5)*.7-glipa.z*exp(-dot(gl,gl)*8.));
c=mix(c,mix(${glsl('#3d549b')},${glsl('#8fa6dc')},smoothstep(.36,.74,mt)),tat);}`;
const IMMAN = `if(imma>.01){float dt=9.;for(int i=0;i<2;i++){vec3 k=torkat[i];dt=min(dt,length(vec2(vP.x-k.x,vP.y-clamp(vP.y,k.z,k.y)))+step(k.y,k.z)*9.);}
dt+=(n3(vec3(vP.x*22.,vP.y*3.,1.))-.5)*.05;float kvar=smoothstep(.115,.15,dt),dis=n3(vec3(vP*2.6,4.))*.7+n3(vec3(vP*17.,2.))*.3;
c=mix(c,mix(${glsl('#9db4e2')},${glsl('#e4eeff')},dis),imma*kvar*(.8+.14*dis));
// Vattnet samlas i en ljus kant runt det torkade.
c=mix(c,vec3(.95,.98,1.),imma*(1.-smoothstep(.0,.022,abs(dt-.13)))*.6);}`;
export interface Kabinlage { /** Hur långt ner knappen är tryckt, 0 till 1. */ tryck: number; /** Hur starkt varje lampa lyser. */ lampor: readonly number[]; /** Hur viktlöst allt är. */ svav: number; skak: number }
export class Kabin {
  readonly g = new THREE.Group();
  /** Allt som skakar med raketen. */
  readonly rum = new THREE.Group();
  private knapp: THREE.Object3D;
  /** Hur knappen har flyttat sig från sin vanliga höjd. */
  get nere() {
    return this.knapp.position.y;
  }
  private glod = skenet('#ff5a4c', 2.2, 0);
  private lampor: { m: THREE.Mesh<G, THREE.MeshBasicMaterial>; sken: THREE.Mesh }[] = [];
  private spakar: THREE.Group[] = [];
  readonly kasse = new THREE.Group();
  private rutan = { moln: { value: 0 }, glipa: { value: new THREE.Vector3() }, imma: { value: 0 }, torkat: { value: [new THREE.Vector3(), new THREE.Vector3()] } };
  constructor(himmel: Natthimmel) {
    const k = KNAPPEN, f = FONSTRET;
    this.knapp = sak(svarv([[0, k.topp - 0.02], [0.14, k.topp], [0.28, k.topp - 0.025], [k.r - 0.06, k.topp - 0.09], [k.r, k.topp - 0.2], [k.r, 0.02]].reverse() as [number, number][], (x, y, z) => (y > k.topp - 0.12 && hypot(x + 0.13, z - 0.1) < 0.12 ? '#ff9a94' : y < k.topp - 0.19 ? '#c12f47' : ROD), 40), 0.035);
    this.knapp.position.set(k.x, 0, k.z);
    this.glod.position.set(k.x, 0.4, k.z + 0.1);
    const ruta = new THREE.Mesh(new THREE.CircleGeometry(f.r + 0.04, 56), himmel.material(
      'varying vec3 vD;varying vec2 vP;void main(){vP=position.xy;vec4 w=modelMatrix*vec4(position,1.);vD=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}',
      `uniform float moln,imma;uniform vec3 glipa,torkat[2];varying vec3 vD;varying vec2 vP;void main(){vec3 c=himmel_(normalize(vD*vec3(1.5,1.5,1.)));${MOLNEN}${IMMAN}float a=1.,r=length(vP)/${(f.r + 0.04).toFixed(2)},s=vP.x*.7+vP.y;
c=mix(c,vec3(1.),(smoothstep(.34,.36,s)*(1.-smoothstep(.62,.64,s))+smoothstep(.72,.74,s)*(1.-smoothstep(.8,.82,s))*.8)*.13);c=mix(c,${glsl('#5a3b52')},smoothstep(.9,1.02,r)*.7);`, {}, this.rutan,
    ));
    ruta.position.set(0, f.y, f.z);
    for (const x of LAMPOR) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 16), new THREE.MeshBasicMaterial()), glans = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: '#fffaf0', transparent: true, opacity: 0.75 })), sken = skenet('#ffd95e', 1.55, 0), plats: P3 = [x, 3.27 - x * x * 0.1, -2.26 + x * x * 0.1];
      glans.scale.set(0.055, 0.035, 0.02);
      glans.position.set(plats[0] - 0.06, plats[1] + 0.07, plats[2] + 0.17);
      m.position.set(...plats);
      sken.position.set(plats[0], plats[1], plats[2] + 0.34);
      this.rum.add(m, glans, sken);
      this.lampor.push({ m, sken });
    }
    [[-1.3, '#5fbf5a'], [-0.12, ROD], [1.36, GULD]].forEach(([x, farg]) => {
      const s = sak(ihop([kantad(pa(cyl(0.028, 0.034, 0.4, STAL, 8), 0, 0.2, 0), 0.6), kantad(pa(boll(0.09, farg as string, 14), 0, 0.42, 0), 0.8)]), 0.032);
      s.position.set(+x, 0.84, -1.72 - +x * +x * 0.14);
      this.spakar.push(s);
      this.rum.add(s);
    });
    // Tygkassen med allt som de har hittat på vägen hänger på väggen.
    const kasse = FORMER.kasse();
    kasse.position.y = -1.02;
    this.kasse.add(kasse);
    this.kasse.rotation.y = -PI / 2 + 0.55;
    this.rum.add(rummet(), this.knapp, this.glod, ruta, this.kasse);
    this.g.add(this.rum);
  }
  rita(t: number, { tryck, lampor, svav, skak }: Kabinlage, ruta = KLAR) {
    const { moln, glipa, imma, torkat } = this.rutan;
    (moln.value = ruta.moln), (imma.value = ruta.imma);
    glipa.value.set(...ruta.glipa);
    torkat.value.forEach((q, i) => q.set(...(ruta.torkat[i] ?? [0, 0, 1])));
    this.knapp.position.y = -tryck * KNAPPEN.ner;
    (this.glod.material as THREE.ShaderMaterial).uniforms.styrka.value = klam(tryck * 0.5 - svav * 0.4);
    this.lampor.forEach(({ m, sken }, i) => {
      m.material.color.set('#9a6a4c').lerp(TAND, lampor[i]);
      (sken.material as THREE.ShaderMaterial).uniforms.styrka.value = lampor[i] * 0.62;
    });
    this.spakar.forEach((s, i) => s.rotation.set(mellan(-0.4, 0.42, mjuk(tryck * 2 - i * 0.3)) + sin(t * 37 + i * 2) * 0.1 * skak, 0, sin(t * 31 + i) * 0.08 * skak));
    // Kassen gungar i sina handtag, och svävar uppåt när ingenting väger något.
    this.kasse.position.set(2.26 - 0.12 * svav, 2.06 + 0.2 * svav, 0.1);
    this.kasse.rotation.x = sin(t * 23) * 0.05 * skak + svav * (2.15 + sin(t * 0.9) * 0.16);
    this.kasse.rotation.z = sin(t * 19 + 1) * 0.05 * skak + sin(t * 0.7 + 1) * 0.12 * svav;
    this.rum.position.set(sin(t * 67) * 0.014 * skak, sin(t * 83) * 0.018 * skak, 0);
    this.rum.rotation.z = sin(t * 41) * 0.005 * skak;
  }
}
const TAND = new THREE.Color('#ffe97a');
