import * as THREE from 'three';
import { INST } from '../installningar';
import type { Hoppbanan, Stenen } from '../regler/hoppbanan';
import { boll, cyl, farga, glsl, ihop, kantad, kontur, malatMaterial, malat, pa, piller, prick, ror, sak, slump, svarv } from './former';
import { Samling } from './kontor/samling';
import { GULD, KORALL, KRAM, MORK, STAL } from './landarvy';
import { nat, smalt, type Falt } from './mjuk';
import { Uppstig } from './pilar';
import { Ring, tassmarke, VEMFARG } from './ringar';
import { Handlingsknapp } from './symbol';
import { Jamn, Marke, klam, MAN, malad, manton, mellan, mjuk, mot, stenband, tick, VITT, type Man, type P3 } from './rymdform';

/**
 * Hoppbanan i bild: stenarna som vaknar nere i mörkret, rälsen med sina lyktor, vagnen som Kåda åker i och kabeln som sicksackar mellan dem.
 * Ljuset går hela vägen: från stenen som Echo landar på, genom kabeln till lyktan vid rälsen, och vidare ner till nästa sten.
 */
type G = THREE.BufferGeometry;
const { sin, cos, PI, max, min, hypot, sqrt, atan2, floor } = Math, I = INST.rymd.hopp;
const V = (p: readonly [number, number, number] = [0, 0, 0]) => new THREE.Vector3(...p);
const MINT = '#8af0d2', MINTEN = new THREE.Color(MINT);
/** Rälsens tjocklek, och lyktstolpen vid varje stopp, räknat från rälsen. */
const { tjock: RALS, lykta: UT } = I.rals, LYKTA: P3 = [UT + 0.16, 1.72, 0], FASTET: P3 = [-0.42, -0.5, 0];

// ---------- Stenarna ----------
/** Så djup är en sten, och så rund är kanten där uppe. */
const DJUP = (r: number) => r * 1.05, KANT = 0.17;
/** Hur bred den är på varje höjd. */
const bredd = (r: number, y: number) => (y > -KANT ? r - KANT + sqrt(max(0, KANT ** 2 - max(0, y + KANT) ** 2)) : r * sqrt(max(0, 1 - ((y + KANT) / (DJUP(r) - KANT)) ** 2)));
/** Platt och ljus ovanpå med rund kant, och knölig undertill där kabeln sitter i en ögla. Ovansidan ligger på noll. */
function hoppsten(r: number, nr: number): G {
  const D = DJUP(r), knolar = Array.from({ length: 6 }, (_, i) => { const a = i * 2.4 + nr, h = 0.55 + slump(i, nr) * 0.3; return [cos(a) * r * 0.62, -D * h, sin(a) * r * 0.62, r * (0.2 + slump(i, nr + 4) * 0.13)] as const; });
  const falt: Falt = (x, y, z) => {
    const a = hypot(x, z), v = atan2(z, x), R = r * (1 + 0.014 * sin(v * 3 + nr) + 0.01 * sin(v * 5 + nr * 2));
    if (y > -KANT) return hypot(max(a - R + KANT, 0), y + KANT) - KANT;
    let d = (hypot(a / R, (y + KANT) / (D - KANT)) - 1) * min(R, D - KANT);
    if (y < -0.5) for (const [kx, ky, kz, kr] of knolar) d = smalt(d, hypot(x - kx, y - ky, z - kz) - kr, 0.16);
    return d;
  };
  return malad(nat(falt, [[-r - 0.2, -D - 0.35, -r - 0.2], [r + 0.2, 0.15, r + 0.2]], 0.105), (x, y, z) => manton(y > -0.05 ? (hypot(x, z) > r * 0.86 ? -0.6 : -0.05) : 0.35 - (y / D) * 1.1, x + nr * 3, y, z, new THREE.Color()));
}
/** De ristade tecknen på ovansidan: hur stenen rör sig. 0 ligger still, 1 glider, 2 sjunker, 3 snurrar och 4 driver bort. */
const sort = ({ s }: Stenen) => (s.snurrar ? 3 : s.driver ? 4 : s.glid ? 1 : s.sjunker ? 2 : 0);
function stenmaterial(antal: number, u: Record<'ljus' | 'mork' | 'tecken' | 'rad', { value: number[] }>) {
  return malatMaterial('hoppsten', `int del=int(vDel+.5);
if(del<${antal}){
float R=rad[del],S=tecken[del],L=ljus[del],r=length(vQ.xz)/R,ovan=smoothstep(-.09,-.03,vQ.y),m=abs(r-.84)-.03;
vec2 p=vQ.xz/R;
if(S>.5&&S<1.5){vec2 q=vec2(abs(p.x),abs(p.y));m=min(m,max(abs(q.x+q.y*.9-.68)*.75-.035,q.y-.2));}
else if(S>1.5&&S<2.5)m=min(m,min(abs(r-.66)-.024,abs(r-.5)-.02));
else if(S>2.5&&S<3.5){float v=atan(p.y,p.x)/6.2832*3.+r*1.5;m=min(m,max((abs(fract(v)-.5)-.1)*r*1.6,max(.42-r,r-.76)));}
else if(S>3.5)for(int i=0;i<3;i++)m=min(m,length(p-vec2(-.48-.12*float(i),-.12+.16*float(i)))-.085+.02*float(i));
float linje=(1.-smoothstep(0.,.03,m))*ovan;
diffuseColor.rgb=mix(diffuseColor.rgb,mix(${glsl('#7f82a4')},${glsl(MINT)},L),linje*.9);
diffuseColor.rgb=mix(diffuseColor.rgb,${glsl(MINT)},ovan*L*.2*smoothstep(1.,.2,r));
totalEmissiveRadiance+=${glsl(MINT)}*(linje*L*.85+ovan*L*.1);
diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#2d2a56')},mork[del]);
}`, { huvud: `varying float vDel;uniform float ljus[${antal}],mork[${antal}],tecken[${antal}],rad[${antal}];\n`, uniformer: u, horn: ['varying float vDel;\n', '\n#ifdef USE_SKINNING\nvDel=skinIndex.x;\n#endif\n'] });
}

// ---------- Vagnen ----------
/** En liten rund tunna med korallröd kant och Kådas gula band. Den grenslar rälsen, och golvet ligger på `I.vagn.golv`. */
function vagnform(): G {
  const { r, golv, topp } = I.vagn, till = (g: G, k = 1) => kantad(g, k), y0 = 0.3;
  const delar: G[] = [
    till(svarv([[0, y0], [r * 0.5, y0], [r * 0.8, y0 + 0.04], [r * 0.95, y0 + 0.14], [r, golv + 0.02], [r + 0.015, topp - 0.12]], (_x, y) => (y < y0 + 0.13 ? GULD : KRAM), 40)),
    till(svarv([[r + 0.015, topp - 0.13], [r + 0.075, topp - 0.09], [r + 0.075, topp - 0.03], [r + 0.02, topp], [r - 0.05, topp], [r - 0.09, topp - 0.05], [r - 0.1, golv + 0.03], [r - 0.2, golv], [0, golv]], (x, y, z) => (y > topp - 0.135 && hypot(x, z) > r - 0.095 ? KORALL : y < golv + 0.02 ? '#d5cbbb' : '#e2d8c6'), 40)),
    till(svarv([[r + 0.012, golv + 0.02], [r + 0.03, golv + 0.05], [r + 0.03, golv + 0.13], [r + 0.012, golv + 0.16]], VEMFARG.klibb, 40), 0.6),
    ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, n = V([sin(a), 0, cos(a)]); return kantad(prick(n.clone().multiplyScalar(r + 0.03).setY(golv + 0.09), n, 0.035, MAN.vit), 0); }),
  ];
  // Sadeln går ner på båda sidor om rälsen, med små hjul som håller den på plats.
  for (const s of [-1, 1]) {
    delar.push(till(ror([[s * 0.5, y0 + 0.06, -0.3], [s * 0.36, 0.16, -0.34], [s * 0.3, -0.08, -0.34]], 0.055, STAL, 10, 8), 0.8), till(ror([[s * 0.5, y0 + 0.06, 0.3], [s * 0.36, 0.16, 0.34], [s * 0.3, -0.08, 0.34]], 0.055, STAL, 10, 8), 0.8));
    for (const z of [-0.34, 0.34]) delar.push(till(cyl(0.11, 0.11, 0.09, MORK, 16).translate(s * 0.24, -0.06, z), 0.7));
  }
  return ihop(delar);
}
const HJUL = 0.17;
/** Ett av de två hjulen som rullar ovanpå rälsen. */
const hjulform = () => ihop([kantad(svarv([[0, -0.08], [HJUL * 1.35, -0.08], [HJUL * 1.35, -0.045], [HJUL, -0.03], [HJUL, 0.03], [HJUL * 1.35, 0.045], [HJUL * 1.35, 0.08], [0, 0.08]], STAL, 22).rotateZ(PI / 2)), ...[0, 1, 2, 3].map((i) => kantad(pa(piller(0.022, HJUL * 1.5, KORALL), 0.085, 0, 0, [(i * PI) / 4, 0, 0]), 0.4))]);

// ---------- Rälsen ----------
/** Vad som lyser i rälsens form: 0 inget, 1 strimman ovanpå rälsen, 2 och uppåt lyktan vid varje stopp. */
const lyser = (g: G, v: number | ((x: number, y: number, z: number) => number)) => { const p = g.attributes.position; return g.setAttribute('lys', new THREE.BufferAttribute(Float32Array.from({ length: p.count }, (_, i) => (typeof v === 'number' ? v : v(p.getX(i), p.getY(i), p.getZ(i)))), 1)); };
const NATT = new THREE.Color('#2b2850');
/** Benen under rälsen försvinner ner i mörkret. */
const mornar = (farg: string) => { const c = new THREE.Color(farg); return (_x: number, y: number) => c.clone().lerp(NATT, mjuk((-0.8 - y) / 4.5)); };
function ralsen(q: Hoppbanan): G {
  const { d: { kant } } = q, delar: G[] = [], till = (g: G, k = 1, l: Parameters<typeof lyser>[1] = 0) => delar.push(lyser(kantad(g, k), l)), [z0, z1] = q.andar;
  const n = 56, punkter = Array.from({ length: n + 1 }, (_, i): P3 => { const z = mellan(z0, z1, i / n); return [q.ralsen(z), 0, z]; });
  till(ror(punkter, RALS, STAL, 120, 10));
  till(ror(punkter.map(([x, , z]): P3 => [x, RALS * 0.82, z]), 0.05, '#ffffff', 120, 6), 0, 1);
  // Bufferten i var ände: en rund dyna på en kort stolpe.
  for (const [z, s] of [[z0, 1], [z1, -1]]) { const x = q.ralsen(z); till(ror([[x, -0.1, z], [x, 0.3, z + s * 0.05], [x, 0.52, z - s * 0.06]], 0.11, STAL, 10, 10)); till(pa(svarv([[0, -0.1], [0.2, -0.09], [0.27, 0], [0.2, 0.1], [0, 0.12]], (_x, y) => (y > 0.02 ? KORALL : KRAM), 24), x, 0.5, z - s * 0.14, [(-s * PI) / 2, 0, 0])); }
  q.stopp.slice(1).forEach((z, k) => {
    const x = q.ralsen(z), ute = z < kant[0] - 0.5 && z > kant[1] + 0.5, [lx, ly] = LYKTA;
    if (ute) {
      // En bock: två långa ben som bär rälsen, med ett steg emellan.
      for (const s of [-1, 1]) till(ror([[x + s * 0.1, -0.1, z], [x + s * 0.5, -1.6, z + s * 0.2], [x + s * 0.95, -5, z + s * 0.4], [x + s * 1.35, -12.5, z + s * 0.5]], 0.085, mornar(STAL), 18, 8));
      till(ror([[x - 0.46, -1.45, z - 0.18], [x, -1.35, z], [x + 0.46, -1.45, z + 0.18]], 0.06, mornar(STAL), 10, 7), 0.8);
    }
    till(pa(svarv([[RALS + 0.02, -0.1], [RALS + 0.07, -0.07], [RALS + 0.07, 0.07], [RALS + 0.02, 0.1]], KORALL, 20), x, 0, z, [PI / 2, 0, 0]), 0.6);
    // Fästet för kabeln på insidan, och stolpen med lyktan på utsidan. Ljuset går i ett rör mellan dem.
    till(ror([[x, -0.12, z], [x + FASTET[0] * 0.5, -0.36, z], [x + FASTET[0], FASTET[1], z]], 0.055, STAL, 8, 8), 0.8);
    till(boll(0.1, KORALL, 12).translate(x + FASTET[0], FASTET[1], z), 0.7);
    till(ror([[x + 0.05, -0.12, z], [x + UT * 0.6, -0.2, z], [x + UT - 0.09, 0.2, z], [x + UT, 1.1, z], [x + lx - 0.04, ly + 0.5, z], [x + lx, ly + 0.24, z]], 0.05, STAL, 34, 8), 0.8);
    till(pa(svarv([[0.03, 0.24], [0.08, 0.23], [0.2, 0.13], [0.235, 0.05], [0.21, 0.045], [0.05, 0.1]], KORALL, 22), x + lx, ly, z), 0.8);
    till(boll(0.165, '#ffffff', 16).translate(x + lx, ly - 0.02, z), 0.6, 2 + k);
  });
  return ihop(delar);
}
function ralsmaterial(antal: number, u: { fram: { value: number }; lampor: { value: number[] } }) {
  return malatMaterial('hopprals', `if(vLys>.5){float L=vLys<1.5?1.-smoothstep(-.35,.05,fram-vQ.z):lampor[int(vLys+.5)-2];
diffuseColor.rgb=mix(${glsl('#6f7396')},${glsl(MINT)},L);totalEmissiveRadiance+=${glsl(MINT)}*L*(vLys<1.5?.75:1.);}`, { huvud: `varying float vLys;uniform float fram,lampor[${antal}];\n`, uniformer: u, horn: ['attribute float lys;varying float vLys;\n', 'vLys=lys;'] });
}

// ---------- Kablarna ----------
const LEDER = 15, RUNT = 6, TJOCK = 0.042;
/** Kablarna mellan stenarna och rälsen. De hänger i mjuka bågar och följer med när stenarna rör sig, och ljuset går genom dem. */
class Kablar {
  readonly g = new THREE.Group();
  /** Hur långt ljuset har kommit i var och en, 0 till 1, och lite till så att pulsen hinner ut. */
  readonly fram: { value: number[] };
  private geo = new THREE.BufferGeometry();
  private t = V();
  private s = V();
  private n = V();
  private p = V();
  constructor(readonly antal: number) {
    const N = antal * LEDER * RUNT, kab = new Float32Array(N * 2), index: number[] = [];
    this.fram = { value: Array.from({ length: antal }, () => 0) };
    for (let c = 0; c < antal; c++) for (let i = 0; i < LEDER; i++) for (let j = 0; j < RUNT; j++) {
      const a = (c * LEDER + i) * RUNT, b = (j + 1) % RUNT;
      kab.set([c, i / (LEDER - 1)], (a + j) * 2);
      if (i < LEDER - 1) index.push(a + j, a + RUNT + j, a + b, a + b, a + RUNT + j, a + RUNT + b);
    }
    const lista = (n: number) => new THREE.BufferAttribute(new Float32Array(N * n), n).setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', lista(3)).setAttribute('normal', lista(3)).setAttribute('kab', new THREE.BufferAttribute(kab, 2)).setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3).fill(1), 3)).setIndex(index);
    this.geo.setAttribute('kontur', this.geo.attributes.normal);
    const m = new THREE.Mesh(this.geo, malatMaterial('hoppkabel', `float L=fram[int(vKab.x+.5)],tand=1.-smoothstep(-.02,.02,vKab.y-L),gang=exp(-pow((vKab.y-L)*7.,2.))*step(.001,L)*(1.-smoothstep(1.,1.5,L));
diffuseColor.rgb=mix(mix(${glsl('#5d5f80')},${glsl('#7a7da0')},smoothstep(.4,.6,fract(vKab.y*9.))),${glsl(MINT)},max(tand*.72,gang));
totalEmissiveRadiance+=${glsl(MINT)}*(tand*.34+gang*1.1);`, { huvud: `varying vec2 vKab;uniform float fram[${antal}];\n`, uniformer: { fram: this.fram }, horn: ['attribute vec2 kab;varying vec2 vKab;\n', 'vKab=kab;'] })), k = new THREE.Mesh(this.geo, kontur(0.034));
    m.receiveShadow = true;
    m.frustumCulled = k.frustumCulled = false;
    this.g.add(m, k);
  }
  /** Från a till b, och så långt ner den hänger på mitten. */
  satt(c: number, a: THREE.Vector3, b: THREE.Vector3, hang: number) {
    const { t, s, n, p } = this, lage = this.geo.attributes.position, nor = this.geo.attributes.normal;
    for (let i = 0; i < LEDER; i++) {
      const f = i / (LEDER - 1);
      p.lerpVectors(a, b, f).setY(mellan(a.y, b.y, f) - hang * 4 * f * (1 - f));
      t.subVectors(b, a).setY(b.y - a.y - hang * 4 * (1 - 2 * f)).normalize();
      s.set(-t.z, 0, t.x);
      if (s.lengthSq() < 1e-4) s.set(1, 0, 0);
      s.normalize();
      n.crossVectors(s, t);
      for (let j = 0; j < RUNT; j++) {
        const v = (j / RUNT) * 2 * PI, x = s.x * cos(v) + n.x * sin(v), y = s.y * cos(v) + n.y * sin(v), z = s.z * cos(v) + n.z * sin(v), h = (c * LEDER + i) * RUNT + j;
        lage.setXYZ(h, p.x + x * TJOCK, p.y + y * TJOCK, p.z + z * TJOCK);
        nor.setXYZ(h, x, y, z);
      }
    }
  }
  klart() {
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}

/** Så djupt ner sover stenarna, räknat från kanten. Där är de nästan lika mörka som botten. */
const sover = (q: Stenen) => klam((q.s.y - q.y - 0.4) / (I.djupt * 0.8));

export function hoppbanan(m: Man) {
  const { vy, r, gnistor, stoft } = m, { hopp: q } = r, { d, stenar, antal, stopp, vagn } = q, ALLA = stenar.length, mitt = (d.kant[0] + d.kant[1]) / 2, langd = d.kant[0] - d.kant[1] + 12, [, bort] = d.kant;
  const u = { ljus: { value: [...stenar.map((_, k) => +(q.tand[k] >= 0)), 0] }, mork: { value: [...stenar.map(sover), 0] }, tecken: { value: [...stenar.map(sort), 0] }, rad: { value: [...stenar.map((s) => s.s.r), 1] } };
  // Den sista är en platt sten i marken på andra sidan. Den tänds när Echo är över.
  const samling = new Samling(0.05), MAL: P3 = [0, 0.035, bort - 1.7];
  const delar = stenar.map((s, k) => {
    const { r: R } = s.s, y0 = -0.46, y1 = -0.2;
    return samling.lagg(vy, [kantad(hoppsten(R, k * 5 + 2)), ...(q.gripbar(k) ? stenband((y) => bredd(R, y), y0, y1, VEMFARG.klibb, 14) : []), kantad(farga(new THREE.TorusGeometry(0.13, 0.045, 8, 16).translate(0, -DJUP(R) - 0.06, 0), STAL), 0.7)], s.x, s.y, s.z);
  });
  samling.lagg(vy, [kantad(svarv([[0, -0.09], [1.06, -0.09], [1.04, -0.03], [0.95, 0], [0, 0]], (x, y, z) => (y > -0.02 && hypot(x, z) < 0.9 ? MAN.ljus : '#eceef9'), 40), 0.6)], ...MAL);
  const korg = new THREE.Group(), kropp = samling.sak(vagnform(), 0.05), hjulen = [-0.5, 0.5].map((z) => { const h = samling.sak(hjulform(), 0.04); h.position.set(0, RALS + HJUL, z); return h; });
  korg.add(kropp, ...hjulen);
  vy.rot.add(korg);
  samling.bygg(vy, mitt, langd, { material: stenmaterial(ALLA + 1, u), kontur: (b) => kontur(b), iris: { value: new THREE.Vector4() } });
  // Rälsen, bockarna och lyktorna.
  const ljus = { fram: { value: 0 }, lampor: { value: q.tand.map((t) => +(t >= 0)) } }, bana = sak(ralsen(q), 0.045, ralsmaterial(antal + 1, ljus));
  vy.rot.add(bana);
  vy.bitar.push({ g: bana, z: mitt, d: langd });
  // Kabeln: från var sten till sin lykta, och från lyktan ner till nästa. De små vid sidan om sitter ihop med sin stora granne.
  type Ande = { sten: number } | { fast: P3 };
  const fastet = (k: number): Ande => ({ fast: [q.ralsen(stopp[k + 1]) + FASTET[0], FASTET[1], stopp[k + 1]] });
  const vagar: { fran: Ande; till: Ande; vaknar?: number; tand?: number }[] = [
    ...stenar.slice(0, antal).map((_, k) => ({ fran: { sten: k }, till: fastet(k), tand: k })),
    ...stenar.slice(1, antal).map((_, k) => ({ fran: fastet(k), till: { sten: k + 1 }, vaknar: k + 1 })),
    ...stenar.slice(antal).map((s, k) => ({ fran: { sten: s.vid }, till: { sten: antal + k }, vaknar: s.vid })),
    { fran: { fast: [MAL[0] + 1, 0.03, MAL[2] - 0.2] }, till: { fast: [q.ralsen(d.rals.till) + FASTET[0], 0.03, d.rals.till] }, tand: antal },
  ];
  const kablar = new Kablar(vagar.length), [a, b] = [V(), V()];
  vy.rot.add(kablar.g);
  vy.bitar.push({ g: kablar.g, z: mitt, d: langd });
  const plats = (n: Ande, ut: THREE.Vector3) => ('fast' in n ? ut.set(...n.fast) : ut.copy(delar[n.sten].position).setY(delar[n.sten].position.y - DJUP(stenar[n.sten].s.r) - 0.14));
  // Tassen där Echo ska landa, ringen och knappen på stenen som Kåda ska hålla, och märket vid vagnen.
  const tass = new THREE.Mesh(tassmarke('skall', 1.35), malat), ringar = stenar.map((s, k) => (q.gripbar(k) ? new Ring(s.s.r + 0.3, 'klibb', 'hall') : null)), knapp = new Handlingsknapp('klibb', 0.8), upp = new Uppstig(vy.rot, 'klibb');
  tass.receiveShadow = true;
  tass.visible = false;
  for (const ring of ringar) if (ring) (ring.g.visible = false), vy.rot.add(ring.g);
  vy.rot.add(tass, knapp.g);
  // Svansen går över vagnens kant och bort till stenens band.
  let vand = false;
  stenar.forEach((s, k) => q.gripbar(k) && vy.grepp.set(q.namn(k), () => {
    const p = delar[k].position, h = vy.v.hundar[r.kada], x = p.x - h.x, z = p.z - h.z, l = hypot(x, z) || 1;
    return { p: [p.x, p.y - 0.33, p.z], r: bredd(s.s.r, -0.33) + 0.02, ut: s.s.r + 0.5, over: [korg.position.x + (x / l) * (I.vagn.r + 0.14), korg.position.y + I.vagn.topp + 0.16, korg.position.z + (z / l) * (I.vagn.r + 0.14)], vand, mjukt: true };
  }));
  const lagen = stenar.map((s) => new Jamn(r, () => [s.x, s.y, s.z, s.vinkel, s.snurr])), rull = new Jamn(r, () => [vagn.x, vagn.z, vagn.dopp]);
  const marke = new Marke(0);
  let vagnZ = vagn.z, vrid = 0, fast = -1;
  const stod: [number, number] = [-1, -1];
  m.efter.push(({ hundar }, t, dt) => {
    const [ha, hb] = vy.v.hundar, nara = min(ha.z, hb.z) < d.kant[0] + 40 && max(ha.z, hb.z) > bort - 30;
    if (!nara) return;
    const echo = vy.v.hundar[r.echo], kada = vy.v.hundar[r.kada], sitter = q.kada.del === 'sitter';
    // ---------- Stenarna ----------
    stenar.forEach((s, k) => {
      const [x, y, z, vinkel, snurr] = lagen[k].lage(vy.andel), lamnad = s.nad > 0 && s.nad < I.nad && q.behover(k) && q.haller !== k && !q.klar ? 1 - s.nad / I.nad : 0, del = delar[k];
      del.position.set(x, y, z);
      // Den vinglar när Kåda har släppt, och lutar sig efter när den driver bort.
      const skak = lamnad * 0.075 + klam(snurr / 14) * 0.05;
      del.rotation.set(sin(t * 0.8 + k * 2) * 0.012 + sin(t * 23 + k) * skak, vinkel, sin(t * 0.7 + k) * 0.012 + cos(t * 19 + k) * skak + s.ut * 0.22, 'YXZ');
      const tand = k < antal ? q.tand[k] : -1, landad = tand >= 0 && tand < 3 ? tand : 9;
      u.ljus.value[k] = mot(u.ljus.value[k], tand >= 0 ? 0.82 + 0.18 * Math.exp(-landad * 1.6) : 0, dt, 14);
      u.mork.value[k] = sover({ s: s.s, y } as Stenen) * 0.86;
      if (tand >= 0 && landad < 0.05) gnistor.skur([x, y + 0.15, z], 12, 3.4, 0.32, MINTEN, 1.2);
      if (s.upp > 0 && s.upp < 0.95 && tick(t, dt) && slump(floor(t * 60), k) > 0.45) gnistor.skicka([x + (slump(floor(t * 60), k + 3) - 0.5) * s.s.r * 1.6, y - 0.3, z + s.s.r * 0.5], [0, -0.6, 0.2], 0.24, MINTEN, 0.8);
      // Stoftet rinner av den som sjunker.
      if (q.pa[r.echo] === k && s.ner > 0.15 && tick(t, dt) && slump(floor(t * 60), k + 9) > 0.72) { const v = slump(floor(t * 60), 5) * 2 * PI; stoft.puff(V([x + cos(v) * s.s.r, y - 0.2, z + sin(v) * s.s.r]), [cos(v) * 0.3, -1.1, sin(v) * 0.3], 0.16, 0.8, '#cfd2e3'); }
      if (snurr > 2 && tick(t, dt)) { const v = floor(t * 60) * 1.7; gnistor.skicka([x + cos(v) * s.s.r, y + 0.05, z + sin(v) * s.s.r], [-sin(v) * 2.4, 0.6, cos(v) * 2.4], 0.22, VITT, 0.5); }
    });
    u.ljus.value[ALLA] = mot(u.ljus.value[ALLA], q.tand[antal] >= 0 ? 1 : 0, dt, 9);
    // ---------- Vagnen ----------
    const [vx, vz, dopp] = rull.lage(vy.andel), sa = atan2(q.ralsen(vz - 0.3) - q.ralsen(vz + 0.3), -0.6), skumpa = vagn.rull >= 0 ? sin(vz * 5.1) * 0.012 : 0;
    korg.position.set(vx, dopp + skumpa, vz);
    korg.rotation.set(klam((vz - vagnZ) / max(dt, 0.004), -6, 6) * 0.008, sa + PI, 0);
    vrid += (vagnZ - vz) / HJUL;
    vagnZ = vz;
    for (const h of hjulen) h.rotation.x = -vrid;
    // ---------- Ljuset ----------
    ljus.fram.value = q.natt < 0 ? d.rals.fran + 9 : vz;
    q.tand.forEach((s, k) => (ljus.lampor.value[k] = mot(ljus.lampor.value[k], s > I.puls ? 1 : 0, dt, 12)));
    vagar.forEach((w, n) => {
      const nr = w.vaknar ?? 0, mal = w.tand !== undefined ? (q.tand[w.tand] < 0 ? 0 : q.tand[w.tand] / I.puls) : vagn.station >= nr || q.klar ? 2 : vagn.station === nr - 1 && vagn.rull >= 0 ? vagn.rull / I.borjar : 0;
      kablar.fram.value[n] = min(1.6, mal > 1 ? max(1, kablar.fram.value[n]) + dt * 2 : mal);
      plats(w.fran, a);
      plats(w.till, b);
      const l = a.distanceTo(b), slak = 'fast' in w.fran && 'fast' in w.till ? 0 : hypot(a.x - b.x, a.z - b.z, 6.6) * 1.03;
      kablar.satt(n, a, b, slak ? 0.5 * sqrt(max(0.02, (3 * l * max(0, slak - l)) / 8)) : 0);
    });
    kablar.klart();
    // Lyktan där vagnen står är den som lyser upp hundarna.
    const lykta = min(antal - 1, vagn.station - 1);
    if (lykta >= 0 && !q.klar) m.lampa.vid([q.ralsen(stopp[lykta + 1]) + LYKTA[0] - 0.5, LYKTA[1], stopp[lykta + 1]], 0.2);
    // ---------- Vad de ska göra ----------
    const nasta = q.natt + 1, s = nasta < antal ? stenar[nasta] : null, framme = !q.klar && !vy.film && echo.z < d.kant[0] + 12;
    const trygg = framme && !!s && s.upp > 0.92 && q.pa[r.echo] !== nasta && (!q.behover(nasta) || q.haller === nasta);
    const syns = marke.steg(trygg ? nasta : null, dt), har = delar[marke.pa].position;
    tass.visible = syns > 0.03;
    tass.position.set(har.x, har.y + 0.09, har.z);
    tass.scale.setScalar(max(0.01, syns));
    ringar.forEach((ring, k) => {
      if (!ring) return;
      const p = delar[k].position, halls = q.haller === k, behovs = !q.klar && sitter && (halls || (k === nasta && q.behover(k) && stenar[k].upp > 0.55) || (k === q.natt && q.pa[r.echo] === k && q.haller < 0));
      ring.g.position.set(p.x, p.y + 0.05, p.z);
      ring.rita(t, dt, { visa: behovs, nara: q.gar(k) && !halls, haller: halls });
    });
    const mal = [nasta, q.natt].find((k) => q.gar(k) && q.haller !== k && (k === nasta || (q.pa[r.echo] === k && q.haller < 0))) ?? -1;
    if (mal >= 0) knapp.g.position.set(delar[mal].position.x, delar[mal].position.y + 1.5, delar[mal].position.z);
    knapp.rita(t, dt, sitter && mal >= 0, true);
    upp.rita(t, dt, framme && q.kada.del === 'ute' && !vagn.station && kada.z < d.kant[0] + 12 ? [vagn.x - 1.5, vagn.z + 0.1] : null, hypot(kada.x - vagn.x, kada.z - vagn.z) < I.vagn.nar);
    // ---------- Hundarna ----------
    const h = hundar[r.echo];
    // Under Echo svävar ringen i höjd med stenen han ska till, så att det syns var han landar.
    if (!echo.ombord && !echo.paMarken && q.over(echo) && !r.virvel[r.echo] && r.v.under(r.echo) === null) {
      const { x, z } = h.f.g.position, narmast = stenar.reduce((bast, n) => (n.upp > 0.8 && hypot(n.x - x, n.z - z) < hypot(bast.x - x, bast.z - z) ? n : bast), stenar[0]);
      h.m.position.y = max(-1, narmast.y) + 0.06;
      h.m.visible = true;
    }
    [echo, kada].forEach((n, i) => { const nu = q.pa[i]; if (nu !== stod[i] && nu >= 0) for (let k = 0; k < 6; k++) stoft.puff(V([n.x + cos(k) * 0.3, n.y + 0.05, n.z + sin(k) * 0.3]), [cos(k * 1.05) * 1.3, 0.25, sin(k * 1.05) * 1.3], 0.16, 0.7, '#e6e9f6'); stod[i] = nu; });
    if (q.haller >= 0 && fast !== q.haller) { const p = delar[q.haller].position; vand = (kada.x - p.x) * (kada.z - p.z) > 0; }
    fast = q.haller;
    // Kåda tar i med hela kroppen när han håller, och tittar på Echo annars.
    if (sitter) hundar[r.kada].hallning = { ...hundar[r.kada].hallning, fart: 0, ...(q.kada.hojd ? { luft: true, vy: q.kada.fart } : {}), ...(q.haller >= 0 ? { haller: true, ligger: 0.16 + 0.05 * sin(t * 9) } : { ligger: klam(-dopp * 2.2) }) };
  });
}
