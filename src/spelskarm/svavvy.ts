import * as THREE from 'three';
import { INST } from '../installningar';
import { kant } from '../regler/kusten';
import { vrid } from '../regler/rymdtal';
import type { Stjarnsvans } from '../regler/stjarnsvans';
import type { Svavsten } from '../regler/svavsten';
import { boll, farga, glsl, ihop, kantad, kontur, konturform, malat, pa, sak, slump, svarv } from './former';
import { nat, mala, type Falt } from './mjuk';
import { Visare } from './pilar';
import { Ring, tassmarke, VEMFARG } from './ringar';
import { Handlingsknapp } from './symbol';
import { Ansikte, Band, BLATT, CITRON, GULT, Jamn, klam, Kudde, kurvan, MAN, manssten, mellan, mjuk, mot, skenet, SKALLJUS, stenband, tick, trestegs, VITT, type Man, type P3 } from './rymdform';

/** Det som svävar på månen: stenarna, ringarna av ljus som är Echos skall, stjärnbarnen och svansarna av stjärnstoff. */
type G = THREE.BufferGeometry;
const { sin, cos, PI, abs, max, min, hypot, sqrt, floor } = Math, I = INST.rymd;

// ---------- Stenarna ----------
/** En platt sten att stå på, med runda kanter och en tass på ovansidan för den som ska upp. */
function skivsten(r: number, h: number, nr: number): G {
  const e = 0.3, falt: Falt = (x, y, z) => { const a = hypot(x, z), q = max(a - (r - e), 0), p = max(abs(y) - (h - e), 0), v = Math.atan2(z, x); return hypot(q, p) - e + 0.035 * sin(v * 3 + nr) * klam(a / r) * (abs(y) < h * 0.5 ? 0 : 0.4); };
  return mala(nat(falt, [[-r - 0.2, -h - 0.15, -r - 0.2], [r + 0.2, h + 0.15, r + 0.2]], 0.1), (x, y, z) => (y > h - 0.12 ? (hypot(x, z) > r * 0.82 ? '#eceef9' : MAN.ljus) : y > -h * 0.4 ? MAN.yta : MAN.skugga));
}
/** Märket i stoftet där en sten passar: ett avtryck med stenens band runt. */
function markt(r: number) {
  const platt = (a: number, b: number, y: number, f: string) => farga(new THREE.RingGeometry(a, b, 40).rotateX(-PI / 2).translate(0, y, 0), f);
  return new THREE.Mesh(ihop([platt(0, r * 1.02, 0, '#8487a6'), platt(r * 0.56, r * 0.98, 0.01, MAN.vit), platt(r * 0.62, r * 0.92, 0.02, VEMFARG.klibb), ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * PI; return pa(farga(new THREE.CircleGeometry(0.075 * r, 12).rotateX(-PI / 2), MAN.vit), sin(a) * r * 0.77, 0.03, cos(a) * r * 0.77); })]), malat);
}
export function stenarna(m: Man) {
  const { vy, r } = m, { kada, echo } = r;
  r.stenar.forEach((q: Svavsten, nr) => {
    const { s } = q, g = vy.lagg(new THREE.Group(), q.x, q.y, q.z), bit = vy.bitar.at(-1)!, inre = new THREE.Group(), jamn = new Jamn(r, () => [q.x, q.y, q.z]);
    const form = s.hiss ? skivsten(s.r, s.hiss, nr) : manssten(s.r, nr * 3 + 1), vid = s.hiss ? () => s.r + 0.01 : (y: number) => sqrt(max(0.01, s.r * s.r - y * y));
    inre.add(sak(ihop([form, ...stenband(vid, s.hiss ? -0.16 : -s.r * 0.17, s.hiss ? 0.16 : s.r * 0.17, VEMFARG.klibb)]), 0.055));
    if (s.hiss) {
      const tass = new THREE.Mesh(tassmarke('skall', 1.5), malat);
      tass.position.y = s.hiss + 0.012;
      tass.receiveShadow = true;
      inre.add(tass);
    }
    g.add(inre);
    // Över marken ligger ringen under stenen. Hänger den över en krater ligger ringen runt den, som runt Saturnus.
    const mark = !s.hiss && vy.v.bana.block.some((b) => b.typ === 'mark' && abs(s.z - b.z) < b.d / 2) ? 0 : null, ring = new Ring(s.r + 0.5, 'klibb', 'hall');
    ring.g.position.y = 0;
    const ringen = new THREE.Group();
    ringen.add(ring.g);
    vy.rot.add(ringen);
    if (s.plats && s.sta) {
      const p = vy.lagg(markt(s.r), s.plats[0], 0.035 + m.mark.under(...s.plats), s.plats[1]);
      let lust = 0;
      vy.uppdatera.push((t, dt) => {
        lust = mot(lust, q.halls && !q.sitter ? 1 : 0, dt, 6);
        p.visible = p.visible && r.gar(q);
        p.scale.setScalar(1 + lust * 0.09 * sin(t * 6));
      });
    }
    let nu: [number, number, number] = [q.x, q.y, q.z], lx = q.x, lz = q.z, lutX = 0, lutZ = 0, vrid = nr, snurr = 0.3, stot = 0;
    // Står hunden uppe på klippan ligger svansen över kanten och ner till stenen.
    const over = (): [number, number, number] | null => {
      const h = vy.v.hundar[kada], b = s.hiss ? vy.v.bana.block.find((k) => k.typ === 'mark' && k.topp > 1 && h.y > k.topp - 0.4 && abs(h.z - k.z) < k.d / 2 + 1) : null;
      if (!b) return null;
      const z0 = b.z + b.d / 2, x = mellan(h.x, nu[0], klam((z0 - h.z) / (nu[2] - h.z || 1)));
      return [x, b.topp + 0.13, z0 + kant(vy.v.bana, z0, x) + 0.02];
    };
    // Svansen går runt från den sida där han stod när han tog i, så att den inte ligger framför det som hänger under stenen.
    let vand = false, holl = false;
    vy.grepp.set(s.id, () => ({ p: [nu[0], nu[1] + (s.hiss ? -0.02 : 0), nu[2]], r: s.r + 0.02, ut: s.r + 0.55, over: over(), vand, mjukt: true }));
    vy.uppdatera.push((t, dt) => {
      const [x, y, z] = jamn.lage(vy.andel), d = max(dt, 0.004), guppar = q.halls || s.hiss ? 0 : sin(t * 1.15 + nr * 1.9) * 0.05;
      nu = [x, y + guppar, z];
      if (q.halls && !holl) vand = (vy.v.hundar[kada].x - x) * (vy.v.hundar[kada].z - z) > 0;
      holl = q.halls;
      bit.z = z;
      g.position.set(...nu);
      // Den lutar efter när den dras, och snurrar sakta när ingen rör den.
      lutX = mot(lutX, klam(((z - lz) / d) * 0.06, -0.35, 0.35), dt, 6);
      lutZ = mot(lutZ, klam((-(x - lx) / d) * 0.06, -0.35, 0.35), dt, 6);
      (lx = x), (lz = z);
      snurr = mot(snurr, q.halls || s.hiss ? 0 : 0.22, dt, 3);
      vrid += snurr * dt;
      stot = max(q.stot * 2, 0);
      // Den som snart sliter sig skakar och tänjer sig uppåt, mer och mer.
      const drar = q.spand;
      inre.rotation.set(lutX + (q.halls ? 0 : sin(t * 0.7 + nr) * 0.05), vrid, lutZ + sin(t * 38) * 0.07 * stot + sin(t * 26) * 0.09 * drar);
      inre.scale.setScalar(1 + sin(stot * PI) * 0.06);
      inre.scale.y += 0.12 * drar;
      // Den som orkar får se var den kan ta tag.
      const h = vy.v.hundar[kada], nara = hypot(h.x - x, h.z - z) < (s.ballong ? 6 : INST.forma.radie + 0.4), behovs = r.gar(q) && !behovdes(m, q);
      const under = mark !== null ? mark + 0.06 + m.mark.under(x, z) : null, hiss = !!s.hiss && h.y > 2;
      ringen.position.set(x, under === null ? y + (s.hiss ?? 0) * (s.hiss ? 1 : 0) + 0.04 : under, z);
      ring.rita(t, dt, { visa: g.visible && behovs && (!s.hiss || hiss) && hypot(h.x - x, h.z - z) < 13 && (abs(h.y - (under ?? h.y)) < 2 || !!s.hiss) && !(q.sitter && q.halls && under !== null && q.stilla), nara, haller: q.halls });
    });
  });
  spaprickar(m, echo);
}
/** Behövs den inte längre? */
function behovdes(m: Man, q: Svavsten) {
  const { r } = m, { s } = q;
  return s.id === r.d.hangben.sten && r.v.ben.has(r.d.hangben.nr);
}

// ---------- Skallet ----------
/** Ringar av ljus i ett enda ritanrop: en stor och två mindre som släpar efter. */
export class Ljusringar {
  readonly m: THREE.InstancedMesh;
  private styrka: THREE.InstancedBufferAttribute;
  private o = new THREE.Object3D();
  private n = 0;
  constructor(private antal: number, [kant, mitt, glans]: readonly [string, string, string] = ['#1c6fd0', '#5fb4ff', '#f7fcff']) {
    const form = new THREE.TorusGeometry(1, 0.17, 14, 40);
    this.styrka = new THREE.InstancedBufferAttribute(new Float32Array(antal), 1);
    form.setAttribute('styrka', this.styrka);
    this.m = new THREE.InstancedMesh(form, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'attribute float styrka;varying float vS;varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);vS=styrka*smoothstep(3.,8.,-mv.z);vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
      fragmentShader: `varying float vS;varying vec3 vN,vV;void main(){float k=abs(dot(normalize(vN),normalize(vV)));
vec3 f=mix(${glsl(kant)},${glsl(mitt)},smoothstep(.22,.5,k));f=mix(f,${glsl(glans)},smoothstep(.56,.8,k));
gl_FragColor=vec4(f,vS*smoothstep(.02,.2,k));
#include <colorspace_fragment>
}`,
    }), antal);
    this.m.frustumCulled = false;
    this.m.renderOrder = 5;
  }
  lagg(p: THREE.Vector3, d: THREE.Vector3, R: number, tat: number) {
    if (this.n >= this.antal) return;
    this.o.position.copy(p);
    this.o.quaternion.setFromUnitVectors(FRAMAT, d);
    this.o.scale.setScalar(R);
    this.o.updateMatrix();
    this.m.setMatrixAt(this.n, this.o.matrix);
    this.styrka.setX(this.n++, tat);
  }
  /** Sist i varje bild. */
  klart() {
    this.m.count = this.n;
    this.m.visible = this.n > 0;
    this.m.instanceMatrix.needsUpdate = this.styrka.needsUpdate = true;
    this.n = 0;
  }
}
const FRAMAT = new THREE.Vector3(0, 0, 1);
/** Echos skall: en ring av ljus som svävar iväg, med två mindre som släpar efter. Den tonar bort i tre lugna steg. */
export function skallringarna(m: Man) {
  const { r, vy, gnistor } = m, ringar = new Ljusringar(24);
  vy.rot.add(ringar.m);
  const fram = new THREE.Vector3(), p = new THREE.Vector3(), spar = new Map<number, { p: THREE.Vector3; d: THREE.Vector3; forr: THREE.Vector3; nu: THREE.Vector3; n: number; drag: number }>();
  let steg = r.antal;
  vy.uppdatera.push((_, dt) => {
    const nya = r.antal !== steg;
    steg = r.antal;
    const lever = new Set(r.ringar.map((q) => q.nr));
    for (const nr of spar.keys()) if (!lever.has(nr)) spar.delete(nr);
    for (const q of r.ringar) {
      const s = spar.get(q.nr) ?? { p: new THREE.Vector3(), d: new THREE.Vector3(...q.d), forr: new THREE.Vector3(q.x, q.y, q.z), nu: new THREE.Vector3(q.x, q.y, q.z), n: 0, drag: 0 };
      spar.set(q.nr, s);
      if (nya) s.forr.copy(s.nu), s.nu.set(q.x, q.y, q.z);
      s.p.lerpVectors(s.forr, s.nu, vy.andel);
      s.d.lerp(fram.set(...q.d), min(1, dt * 26)).normalize();
      const ut = mjuk(q.t / 0.16), bort = klam((q.t - I.ring.tid) / I.ring.bort), tat = trestegs(bort), R = I.ring.r * (0.55 + 0.75 * ut) * (1 + bort * 0.35);
      for (let k = 0; k < 3; k++) ringar.lagg(p.copy(s.p).addScaledVector(s.d, -k * 0.42 * ut), s.d, R * (1 - k * 0.2), tat * (1 - k * 0.32));
      // Ett spår av glitter som hänger kvar i luften.
      if ((s.drag -= dt) < 0 && !bort) {
        s.drag = 0.035;
        const a = s.n++ * 2.4;
        gnistor.skicka([s.p.x + cos(a) * R * 0.8 * abs(s.d.z), s.p.y + sin(a) * R * 0.8, s.p.z + cos(a) * R * 0.8 * abs(s.d.x)], [s.d.x * 0.8, 0.12, s.d.z * 0.8], 0.17, SKALLJUS, 0.75);
      }
    }
    ringar.klart();
  });
}

/** En rad prickar av ljus. Ljuset springer längs den, så att det syns åt vilket håll det går. */
export class Prickrad {
  readonly g = new THREE.Group();
  private prickar: THREE.InstancedMesh;
  private kant: THREE.InstancedMesh;
  private o = new THREE.Object3D();
  constructor(private N = 66) {
    const form = konturform(boll(0.085, '#ffffff', 8));
    this.prickar = new THREE.InstancedMesh(form, new THREE.MeshBasicMaterial({ color: '#eaf6ff' }), N);
    this.kant = new THREE.InstancedMesh(form, kontur(0.045, VEMFARG.skall), N);
    this.kant.instanceMatrix = this.prickar.instanceMatrix;
    this.prickar.frustumCulled = this.kant.frustumCulled = false;
    this.g.add(this.prickar, this.kant);
  }
  /** Prickarna i ordning från den som skäller, och hur mycket de syns. */
  rita(t: number, vag: P3[], syns: number, stora = 1) {
    this.g.visible = syns > 0.03 && vag.length > 0;
    if (!this.g.visible) return;
    let n = 0;
    for (const [i, [x, y, z]] of vag.entries()) {
      if (n >= this.N) break;
      const v = 0.62 + 0.5 * max(0, sin(i * 0.5 - t * 7)) ** 3;
      this.o.position.set(x, y, z);
      this.o.scale.setScalar(syns * stora * v * min(1, 0.35 + i * 0.2) * (1 - 0.5 * (i / vag.length)));
      this.o.updateMatrix();
      this.prickar.setMatrixAt(n++, this.o.matrix);
    }
    this.prickar.count = this.kant.count = n;
    this.prickar.instanceMatrix.needsUpdate = true;
  }
}
/** Prickarna visar vägen ett skall skulle ta, när Kåda håller något stilla och Echo kan skälla på det. */
function spaprickar(m: Man, echo: 0 | 1) {
  const { r, vy } = m, rad = new Prickrad(), knapp = new Handlingsknapp('skall', 0.7);
  vy.rot.add(rad.g, knapp.g);
  let syns = 0;
  m.efter.push(({ hundar }, t, dt) => {
    const h = vy.v.hundar[echo], kadas = vy.v.hundar[r.kada], { x, y, z } = hundar[echo].f.g.position;
    const redo = h.paMarken && !h.ombord && !vy.film && (r.stenar.some((q) => q.stilla && (q.s.mot || q.s.nar !== undefined) && hypot(q.x - h.x, q.z - h.z) < 15 && r.gar(q)) || (r.bro.vidKanten && hypot(kadas.x - h.x, kadas.z - h.z) < 13));
    syns = mot(syns, redo && !r.ringar.some((q) => !q.slut && q.t < I.ring.tid) ? 1 : 0, dt, 9);
    // Vid bron står Kåda rakt framför. Då sitter knappen bredvid honom, så att den inte skymmer.
    const bredvid = r.bro.vidKanten ? 1.15 : 0;
    knapp.g.position.set(x - bredvid, y + 1.95 - bredvid * 0.6, z);
    knapp.rita(t, dt, syns > 0.5);
    // Prickarna räknas från hunden i reglerna, men hunden i bilden är mitt emellan två steg.
    rad.g.position.set(x - h.x, y - h.y, z - h.z);
    rad.rita(t, syns > 0.03 ? r.spa(h) : [], syns);
  });
}

// ---------- Stjärnbarnen ----------
/** En liten rund pall av månsten som ett stjärnbarn sitter på. */
const pall = (h: number, nr: number) => sak(svarv([[0, -0.12], [0.52, -0.12], [0.5, 0.02], [0.36, 0.14], [0.27, h * 0.45], [0.3, h - 0.22], [0.4, h - 0.13], [0.4, h - 0.05], [0.3, h], [0, h]].map(([x, y]): [number, number] => [x * (1 + 0.06 * sin(y * 9 + nr)), y]), (_, y) => (y > h - 0.1 ? '#eceef9' : y > h * 0.4 ? MAN.ljus : MAN.yta), 22), 0.045);
/** Ett litet stjärnbarn. Det sover och slokar, rycker till när någon skäller nära, och vaknar med ett glädjeskutt. */
export class Stjarnbarn {
  readonly g = new THREE.Group();
  /** Hur starkt det lyser, 0 till 1. */
  ljus: number;
  private vaket: number;
  private ryck = 0;
  private k: Kudde;
  private a: Ansikte;
  private sken: { value: number };
  /** Med `klar` syns det lika tydligt hur långt bort det än är. */
  constructor(readonly r: number, private nr: number, vaken: boolean, klar = false) {
    this.k = new Kudde(r, 0.04, 0.46, klar);
    this.a = new Ansikte(this.k);
    const sken = skenet(MAN.citron, r * 6.5, 0);
    this.sken = (sken.material as THREE.ShaderMaterial).uniforms.styrka;
    this.g.add(sken, this.k.g, this.a.g);
    this.ljus = vaken ? 1 : 0;
    this.vaket = vaken ? 9 : 0;
  }
  rycker() {
    this.ryck = 1;
  }
  /** Ger hur högt det studsar just nu. */
  rita(t: number, dt: number, vaken: boolean): number {
    const { k, nr } = this;
    this.vaket = vaken ? this.vaket + dt : 0;
    this.ljus = mot(this.ljus, vaken ? 1 : 0, dt, 5);
    this.ryck = max(0, this.ryck - dt * 1.3);
    const { ljus, ryck, vaket } = this, glad = vaken ? max(0, 1 - vaket / 1.6) : 0;
    k.ljus.value = ljus * (0.9 + 0.1 * sin(t * 2.1)) + ryck * 0.14;
    k.forma({ slok: (1 - ljus) * 0.55, strack: glad * (0.6 + 0.4 * sin(vaket * 12)), andas: sin(t * (vaken ? 2.4 : 1.1) + nr), vinkar: vaken ? 0.35 * mjuk(vaket / 1.5) : 0 }, t);
    this.a.rita(t, dt, vaken ? [1, 1] : [ryck > 0.5 ? 0.35 : 0, 0], vaken ? (glad > 0.3 ? 'gapar' : 'glad') : 'lugn', { ljus });
    this.sken.value = ljus * (0.55 + 0.08 * sin(t * 2.1)) + ryck * 0.12;
    return abs(sin(vaket * 6)) * glad * 0.75;
  }
}
/** De små stjärnorna som sover: en högt uppe på en sten och en i sitt skal. Ett skall som når fram väcker dem, och då flyger de till sin pall. */
export function stjarnbarnen(m: Man) {
  const { vy, r, gnistor } = m;
  r.d.lyktor.forEach((l, nr) => {
    const golv = r.bygg.golv(l.x, l.y, l.z) ?? 0, h = l.y - l.r * 0.86 - golv, g = vy.lagg(new THREE.Group(), l.x, golv, l.z), barn = new Stjarnbarn(l.r, nr, r.vakna.has(l.id)), inre = barn.g;
    let kom = r.vakna.has(l.id) ? 1 : 0, fran: P3 = r.krafter.plats(l);
    let sett = r.v.hundar[r.echo].antalFormaga;
    g.add(pall(h, nr), inre);
    vy.uppdatera.push((t, dt) => {
      if (!g.visible) return;
      const vaken = r.vakna.has(l.id), e = r.v.hundar[r.echo], avst = hypot(e.x - l.x, e.z - l.z), fram = e.antalFormaga !== sett;
      // Den sover, men rycker till när någon skäller i närheten.
      if (fram) (sett = e.antalFormaga), avst < 12 && barn.rycker();
      const hopp = barn.rita(t, dt, vaken), mitt = Math.atan2((r.v.hundar[0].x + r.v.hundar[1].x) / 2 - l.x, (r.v.hundar[0].z + r.v.hundar[1].z) / 2 - l.z), mal = vaken ? klam(mitt, -0.9, 0.9) : 0;
      // Den vaknar där den sov, snurrar ner till sin pall i en båge och vänder sig sedan mot hundarna.
      if (vaken) kom = min(1, kom + dt / 1.5);
      else fran = r.krafter.plats(l);
      const f = mjuk((kom - 0.25) / 0.75), x = mellan(fran[0], l.x, f), z = mellan(fran[2], l.z, f);
      inre.rotation.y += Math.atan2(sin(mal - inre.rotation.y), cos(mal - inre.rotation.y)) * min(1, dt * (vaken ? 6 : 9));
      inre.rotation.z = sin(t * 1.3 + nr) * 0.05;
      inre.position.set(x - l.x, mellan(fran[1], l.y, f) - golv + sin(f * PI) * 1.3 + hopp + barn.ljus * (0.16 + 0.07 * sin(t * 1.8)), z - l.z);
      if (kom > 0 && kom < 1) gnistor.skicka([x, inre.position.y + golv, z], [0, 0.4, 0.3], 0.34, CITRON, 0.9);
      if (avst < 16) m.lampa.vid([l.x, l.y + 0.3, l.z + 0.9], barn.ljus * 0.34);
      if (vaken && tick(t, dt) && slump(floor(t * 60), nr) > 0.93) gnistor.skicka([l.x + (slump(floor(t * 60), 3) - 0.5) * 1.3, l.y + hopp, l.z + 0.3], [(slump(floor(t * 60), 4) - 0.5) * 0.6, 0.35, 0.2], 0.24, CITRON, 1.8);
    });
  });
}

// ---------- Svansarna av stjärnstoff ----------
/** Tofsen i var ände: en rund boll av stoft i hundens färg. */
const tofs = (vem: 'skall' | 'klibb') => sak(ihop([kantad(boll(0.17, VEMFARG[vem], 14)), ...Array.from({ length: 7 }, (_, i) => { const y = 0.7 - i * 0.23, a = i * 2.4, q = sqrt(1 - y * y); return kantad(boll(0.1, i % 2 ? VEMFARG[vem] : MAN.vit, 9).translate(cos(a) * q * 0.14, y * 0.14, sin(a) * q * 0.14)); })]), 0.032);
/** Svansen de håller i. Den svajar mellan sina två ändar, och under flykten släpar den efter i en lång båge. */
export function svansarna(m: Man) {
  for (const q of m.r.svansar) svansen(m, q);
}
function svansen(m: Man, q: Stjarnsvans) {
  const { vy, r, gnistor } = m, band = new Band(54, 0.95), VEM = ['skall', 'klibb'] as const, V = () => new THREE.Vector3();
  const tofsar = VEM.map(tofs), tassar = VEM.map((v) => { const t = new THREE.Mesh(tassmarke(v, 1.3), malat); t.receiveShadow = true; return t; }), knappar = VEM.map((v) => new Handlingsknapp(v, 0.78)), pilar = VEM.map((v) => new Visare(v)), ringar = VEM.map((v) => new Ring(0.86, v, 'klick'));
  const allt = new THREE.Group();
  allt.add(band.m, ...tofsar, ...tassar, ...ringar.map((p) => p.g), ...knappar.map((p) => p.g), ...pilar.map((p) => p.g));
  vy.rot.add(allt);
  const andar = [V(), V()], slap = [V(), V()], mitt = V(), fart = V(), mal = V(), p = V(), kvar = [0, 0], takt = [0, 0], syns = [0, 0], nyss = [true, true];
  let kom = 0, forst = true, ditat = 0;
  m.efter.push(({ hundar, kam }, t, dt) => {
    const framme = r.framme(q), plats = [q.plats(0), q.plats(1)], z = plats[0][2], v = r.v, h = v.hundar, langt = min(...h.map((a) => abs(a.z - z)));
    kom = mot(kom, framme && !vy.film ? 1 : 0, dt, 1.6);
    allt.visible = kom > 0.02 && langt < 46;
    if (!allt.visible) return void (forst = true);
    const flyger = q.f >= 0, star = q.s.stopp[q.nu], dit = q.mal;
    // Pilarna pekar dit hoppet bär.
    if (dit && !flyger) ditat += vrid(ditat, Math.atan2(star[0] - dit[0], star[2] - dit[2])) * min(1, dt * 9);
    VEM.forEach((_, i) => {
      const haller = q.tag[i] > 0, [x, y, zz] = plats[i], avst = hypot(h[i].x - x, h[i].z - zz), pafot = avst < 1.5 && abs(h[i].y - y) < 0.9 && !h[i].ombord;
      // Där de är framme bjuder den inte in till en tur till. Den som går därifrån och kommer tillbaka, eller vars vän håller i, får se hur man gör.
      nyss[i] = !q.over || (nyss[i] && avst < 4);
      const vill = framme && !flyger && !haller && !!dit && (q.over ? q.tag[i ? 0 : 1] > 0 || (!nyss[i] && avst < 2.6) : langt < 14);
      // Änden ligger i munnen på den som håller i. Annars guppar den strax ovanför tassen i marken.
      if (haller) hundar[i].f.gap.getWorldPosition(p);
      else p.set(x, y + 1.15 + sin(t * 1.4 + i * 2) * 0.12, zz);
      if (forst) andar[i].copy(p);
      andar[i].lerp(p, min(1, dt * (haller ? 22 : 5)));
      tofsar[i].position.copy(andar[i]);
      tofsar[i].rotation.set(t * 0.5, t * 0.8 + i, 0);
      tofsar[i].scale.setScalar(kom * (haller ? 0.72 : 1 + 0.08 * sin(t * 3 + i)));
      const mark = y + 0.05;
      syns[i] = mot(syns[i], vill ? 1 : 0, dt, 9);
      tassar[i].position.set(x, mark, zz);
      tassar[i].scale.setScalar(max(0.01, syns[i]));
      tassar[i].visible = syns[i] > 0.03;
      ringar[i].g.position.set(x, mark + 0.01, zz);
      ringar[i].rita(t, dt, { visa: vill, nara: pafot });
      knappar[i].g.position.set(x, y + 2.5, zz);
      knappar[i].rita(t, dt, vill && !pafot ? false : vill, pafot);
      // Håller båda i: hoppa, på samma gång. Den som nyss har hoppat lyser tills vännen också hinner.
      const bada = q.tag.every((n) => n > 0.35) && !flyger;
      kvar[i] = mot(kvar[i], q.hoppade[i] < INST.samtidigt ? 1 : 0, dt, 12);
      takt[i] += dt * (1 - kvar[i]);
      pilar[i].g.position.set(x, y + 2.7, zz);
      pilar[i].rita(takt[i], dt, bada, ditat);
      pilar[i].g.scale.multiplyScalar(1 + 0.35 * kvar[i]);
    });
    // Mitten släpar efter och hänger lite, och under flykten sträcks den ut bakåt.
    const [a, b] = andar;
    mal.addVectors(a, b).multiplyScalar(0.5);
    mal.y += flyger ? 0.1 : -0.35 + sin(t * 1.1) * 0.12;
    if (flyger && dit) {
      const l = hypot(dit[0] - star[0], dit[2] - star[2]) || 1;
      (mal.x -= ((dit[0] - star[0]) / l) * 1.5), (mal.z -= ((dit[2] - star[2]) / l) * 1.5);
    }
    if (forst) mitt.copy(mal), fart.set(0, 0, 0);
    fart.addScaledVector(p.subVectors(mal, mitt), dt * 60).multiplyScalar(Math.exp(-dt * 6));
    mitt.addScaledVector(fart, dt);
    // Två lösa ändar fladdrar bakom dem.
    slap.forEach((s, i) => { p.copy(andar[i]).add(mal.set((i ? 1 : -1) * (flyger ? 1.25 : 0.55) + sin(t * 1.7 + i) * 0.14, flyger ? 0.3 + sin(t * 5 + i) * 0.3 : -0.15 + sin(t * 1.3 + i) * 0.1, flyger ? 1.1 : 0.4)); if (forst) s.copy(p); s.lerp(p, min(1, dt * 5)); });
    forst = false;
    const spand = q.tag.filter((n) => n > 0).length / 2;
    const kurva = kurvan([slap[0], a, mitt, b, slap[1]].map((n) => n.clone()), 54);
    kurva.forEach((n, i) => (n.y += sin(i * 0.42 - t * 3.4) * 0.07 * (1 - spand * 0.4)));
    band.satt(kurva, (f) => (0.1 + 0.24 * sin(f * PI) + 0.05 * sin(f * 19 - t * 2)) * kom, (f) => { const c = mal2.copy(f < 0.5 ? BLATT : GULT).lerp(CITRON, klam(1 - abs(f - 0.5) * 2.1) * 0.9 + 0.1); return [c, kom * (0.55 + 0.45 * sin(f * PI)) * mjuk(min(f, 1 - f) * 6)]; }, kam.position);
    for (let i = 0; i < 16; i++) {
      const f = (i / 16 + t * 0.03) % 1, n = kurva[floor(f * 53)], s = slump(i, 2);
      gnistor.lagg(n.x + sin(t * 1.3 + i * 5) * 0.22, n.y + cos(t * 1.1 + i * 3) * 0.22, n.z, 0.16 + 0.16 * s, i % 3 ? CITRON : VITT, kom * (0.45 + 0.4 * sin(t * (1.4 + s) + i * 2)));
    }
    if (flyger && tick(t, dt)) for (const [i, n] of andar.entries()) if (slump(floor(t * 60), i) > 0.45) gnistor.skicka([n.x, n.y, n.z], [(slump(floor(t * 60), i + 3) - 0.5) * 0.9, (slump(floor(t * 60), i + 5) - 0.6) * 0.8, 0.6], 0.3, slump(floor(t * 60), 8) > 0.5 ? CITRON : i ? GULT : BLATT, 1.7);
  });
}
const mal2 = new THREE.Color();
