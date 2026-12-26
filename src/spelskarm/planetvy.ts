import * as THREE from 'three';
import { INST } from '../installningar';
import { boll, cyl, glsl, ihop, kantad, kontur, malat, malatMaterial, pa, piller, ring, sak, slump, svarv, utanSkugga } from './former';
import { glasklot } from './fabriksform';
import { manga } from './gardsdjur';
import { varelsen } from './manliv';
import { klotfalt, mala, nat, type Falt } from './mjuk';
import { Uppstig, Visare } from './pilar';
import { Ring, tassmarke, VEMFARG } from './ringar';
import { CITRON, Jamn, klam, MAN, manssten, mellan, mjuk, mot, skenet, SKALLJUS, tick, trestegs, type Man } from './rymdform';
import { Ljusringar, Stjarnbarn } from './svavvy';
import { Handlingsknapp } from './symbol';

/**
 * Den lilla planeten, uppskuren som en frukt så att båda sidorna syns. Echo går på den rosa ovansidan och Kåda upp och ner på den gröna.
 * Mitt i sitter ett hjärta av guld. Tapparna går genom kanaler fulla av ljus: det som trycks in hos den ena skjuter ut hos den andra.
 */
type G = THREE.BufferGeometry;
const { sin, cos, PI, abs, max, min, hypot, asin } = Math, P = INST.rymd.planet, R = P.r;
/** Snittets avstånd från mitten, mot kameran, och hur långt en tapp räcker in. */
const SNITT = 0.4, STAV = 2.15;
/** Glaskupan med guldbenet, till vänster om hjärtat. */
const GLUGG = [-2.02, 0] as const;
const VEM = ['skall', 'klibb'] as const;

/** Själva kroppen: en kula med platt snitt och rund kant, och mjuka gropar på baksidan. */
function kroppen(): G {
  const gropar: [number, number, number, number][] = [[-0.55, 0.42, -0.72, 0.5], [0.62, -0.38, -0.68, 0.6], [0.2, 0.78, -0.6, 0.42], [-0.35, -0.7, -0.62, 0.46], [0.86, 0.22, -0.46, 0.4]];
  const falt: Falt = (x, y, z) => {
    const l = hypot(x, y, z) || 1;
    let a = l - R * (1 + 0.012 * sin(x * 1.7 + 1) * sin(y * 1.9) * klam(-z));
    if (z < -0.5) for (const [gx, gy, gz, w] of gropar) { const d = hypot(x / l - gx, y / l - gy, z / l - gz) / w; if (d < 1.6) a += R * (d < 1 ? 0.05 * (1 - d * d) : -0.016 * (1 - (abs(d - 1.2) / 0.4) ** 2)); }
    const b = z - SNITT, h = max(0.22 - abs(a - b), 0) / 0.22;
    return max(a, b) + h * h * 0.055;
  };
  const g = mala(nat(falt, [[-R - 0.3, -R - 0.3, -R - 0.3], [R + 0.3, R + 0.3, SNITT + 0.3]], 0.155), () => '#ffffff'), p = g.getAttribute('position'), n = g.getAttribute('normal'), v = new THREE.Vector3();
  // Snittet är platt men ljuset ser det som svagt välvt, så att skuggan sveper över det när planeten vänder sig.
  for (let i = 0; i < p.count; i++) {
    const w = klam((n.getZ(i) - 0.9) / 0.09) * klam((p.getZ(i) - SNITT + 0.2) / 0.1);
    if (w > 0) (v.set(n.getX(i) + (p.getX(i) / R) * 0.26 * w, n.getY(i) + (0.27 + (p.getY(i) / R) * 0.24) * w, n.getZ(i)).normalize(), n.setXYZ(i, v.x, v.y, v.z));
  }
  return g;
}
/** Färgen: rosa upptill och grön nertill, och snittet i lager ända in till värmen i mitten. */
function material(tappar: number[], u: Record<string, { value: unknown }>) {
  const kanal = tappar.map((v, i) => `k=abs(vQ.x*${cos(v).toFixed(4)}-vQ.y*${sin(v).toFixed(4)});if(k<kanal){kanal=k;langs=(vQ.x*${sin(v).toFixed(4)}+vQ.y*${cos(v).toFixed(4)});fl=flode${'[' + i + ']'};valt=valda${'[' + i + ']'};}`).join('\n');
  const m = malatMaterial('planet', `
float pr=length(vQ.xy),brusa=n3(vQ*1.1)*.6+n3(vQ*3.3)*.4,upp=smoothstep(-.07,.07,vQ.y+(n3(vQ*1.7)-.5)*.3);
vec3 yta=mix(mix(${glsl('#5fbfae')},${glsl('#b4ecdd')},smoothstep(.25,.75,brusa)),mix(${glsl('#ff86b0')},${glsl('#ffc6da')},smoothstep(.25,.75,brusa)),upp);
yta=mix(yta,mix(${glsl('#dffaf2')},${glsl('#fff1f7')},upp),smoothstep(.68,.73,n3(vQ*2.3+9.))*.75);
float q=pr+(n3(vec3(vQ.xy*1.5,2.))-.5)*mix(.3,.12,smoothstep(2.2,2.7,pr))+(n3(vec3(vQ.xy*5.,4.))-.5)*.05;
vec3 skal=mix(${glsl('#4aa897')},${glsl('#ee6f9c')},upp),kott=mix(${glsl('#9fe3d0')},${glsl('#ffb0cb')},upp);
vec3 inne=mix(skal,${glsl('#fff7e4')},1.-smoothstep(2.83,2.87,q));
inne=mix(inne,kott,1.-smoothstep(2.7,2.74,q));
inne=mix(inne,${glsl('#ffe0a8')},1.-smoothstep(2.12,2.17,q));
inne=mix(inne,${glsl('#ffb45e')},1.-smoothstep(1.56,1.62,q));
inne=mix(inne,${glsl('#f98a3c')},(1.-smoothstep(1.05,1.12,q))*(1.-glod*.5));
inne*=.93+.14*n3(vec3(vQ.xy*3.4,6.));
float kanal=9.,langs=0.,fl=0.,valt=0.,k;
${kanal}
float snitt=smoothstep(${(SNITT - 0.1).toFixed(2)},${(SNITT - 0.03).toFixed(2)},vQ.z),bred=.33+.03*sin(langs*4.+tid*2.);
float ir=1.-smoothstep(bred-.02,bred+.02,kanal),strom=.5+.5*sin(langs*7.*sign(langs)-tid*(3.+fl*9.));
vec3 ljuset=mix(${glsl('#ffe173')},${glsl('#fffbd6')},strom*.65);
// Bara den kanal som gäller just nu är full av ljus. De andra sover.
ljuset=mix(${glsl('#f3b676')},ljuset,max(valt,glod*.55));
inne=mix(inne,${glsl('#a8492f')},(1.-smoothstep(bred+.04,bred+.09,kanal))*(.35+.5*valt));
inne=mix(inne,ljuset,ir);
// En målad skugga runt hjärtat, i stället för de riktiga skuggorna som blev svarta taggar på snittet.
inne*=1.-.3*(1.-smoothstep(.62,1.16,length((vQ.xy-vec2(.07,-.16))*vec2(1.,.95))));
diffuseColor.rgb=mix(yta,inne,snitt);
totalEmissiveRadiance+=snitt*(ljuset*ir*(.02+.2*valt+.14*glod+.25*fl)+${glsl('#ff8a2c')}*(1.-smoothstep(.6,2.7,pr))*(.06+.3*glod));`, { huvud: 'uniform float glod;uniform float flode[3];uniform float valda[3];\n', uniformer: u }), malat_ = m.onBeforeCompile;
  // På snittet faller inga skuggor. Hundarna som flyger förbi gjorde svarta streck där, och hela skivan slocknade på en gång när planeten vände sig.
  m.onBeforeCompile = (s, r) => {
    malat_.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/(getShadow\( directionalShadowMap[^;]*?\)) : 1\.0;/, 'mix(1.,$1,1.-snitt) : 1.0;'));
  };
  return m;
}
/** En stadig tapp med rund hatt. Tassen sitter fram på hatten, vänd mot kameran. */
function tappen(vem: 'skall' | 'klibb' | null): THREE.Group {
  const g = sak(ihop([
    pa(cyl(0.25, 0.25, STAV, '#f0901c', 20), 0, -STAV / 2 - 0.1, 0.13, [0, 0, 0], [1, 1, 1.52]),
    pa(svarv([[0, -0.44], [0.46, -0.44], [0.58, -0.36], [0.6, -0.16], [0.52, -0.03], [0.3, 0], [0, 0]], (_, y) => (y > -0.12 ? '#ffe98a' : '#ffbd2a'), 30), 0, 0, 0.1, [0, 0, 0], [1, 1, 1.02]),
    pa(svarv([[0, -0.5], [0.4, -0.5], [0.44, -0.43], [0.4, -0.4], [0, -0.4]], '#c96f12', 26), 0, 0, 0.1),
  ]), 0.045);
  if (vem) {
    const t = new THREE.Mesh(tassmarke(vem, 0.62), malat);
    t.rotation.x = PI / 2;
    t.position.set(0, -0.23, 0.72);
    t.name = 'tass';
    g.add(t);
  }
  g.traverse((o) => (o.receiveShadow = false));
  return g;
}
/** Tuvor längs kanten som växer rakt ut från mitten. De visar vad som är upp för var och en: rosa för Echo och gröna för Kåda. */
function tuvorna(d: { tappar: number[]; knappar: number[]; lampa: number }): G {
  const ut: G[] = [], upptaget = [...d.tappar, ...d.tappar.map((v) => v + PI), ...d.knappar, d.lampa];
  for (let n = 0; n < 46; n++) {
    const v = (n / 46) * 2 * PI + (slump(n, 3) - 0.5) * 0.06, avst = (a: number) => abs(Math.atan2(sin(v - a), cos(v - a))) * R;
    if (upptaget.some((a) => avst(a) < 0.78) || abs(cos(v)) < 0.16) continue;
    const ovan = cos(v) > 0, h = 0.24 + slump(n, 1) * 0.2, f = ovan ? ['#ff8fb5', '#ffd0e2', '#e8709b'] : ['#5fbfae', '#b9f0e2', '#3f9c8c'], z = 0.2 + slump(n, 2) * 0.12, r = Math.sqrt(R * R - z * z) - 0.05;
    for (const [i, lut] of [-0.5, 0.04, 0.55].entries()) ut.push(pa(kantad(pa(piller(0.034, h * (i === 1 ? 1.1 : 0.72), f[(n + i) % 3]), 0, h * 0.42, 0), 0.55), sin(v) * r + cos(v) * (i - 1) * 0.07, cos(v) * r - sin(v) * (i - 1) * 0.07, z, [0, 0, -v - lut * 0.62]));
    if (n % 3 === 0) ut.push(kantad(pa(boll(0.075, ovan ? '#fff7e4' : '#fffbd6', 9), sin(v) * (r + h * 1.12), cos(v) * (r + h * 1.12), z), 0.7));
  }
  return ihop(ut);
}
/** En platt knapp i hundens färg. Trycker båda på var sin vänder sig planeten. */
function knappen(vem: 'skall' | 'klibb'): THREE.Group {
  const f = VEMFARG[vem], g = sak(ihop([
    pa(svarv([[0, -0.4], [0.66, -0.4], [0.68, -0.08], [0.6, 0], [0, 0]], MAN.vit, 30), 0, 0, 0.06),
    pa(svarv([[0, -0.1], [0.5, -0.1], [0.52, 0.1], [0.42, 0.17], [0, 0.17]], f, 28), 0, 0, 0.06),
  ]), 0.04), t = new THREE.Mesh(tassmarke(vem, 0.5), malat);
  t.rotation.x = PI / 2;
  t.position.set(0, -0.2, 0.75);
  g.add(t);
  return g;
}
/** Hjärtat i mitten. Det slår, och lyser starkare för varje pussel. */
const hjartat = () => mala(nat(((f) => (x, y, z) => f(x, y, z * 1.35) * 0.8)(klotfalt([[[-0.34, 0.25, 0], [0, -0.5, 0], 0.43, 0.1, 0.22], [[0.34, 0.25, 0], [0, -0.5, 0], 0.43, 0.1, 0.22]])), [[-0.95, -0.8, -0.55], [0.95, 0.85, 0.55]], 0.062), () => '#ffffff');

/** Små runda träd som växer längs horisonten, rosa upptill och gröna nertill. */
function traden(): G {
  const ut: G[] = [], V: [v: number, z: number, h: number][] = [[-0.82, -1.25, 0.5], [-0.24, -1.5, 0.68], [0.14, -1.15, 0.42], [0.66, -1.4, 0.6], [1.32, -1.2, 0.5], [2.02, -1.3, 0.55], [2.42, -1.1, 0.42], [3.0, -1.45, 0.66], [3.42, -1.2, 0.46], [4.35, -1.35, 0.52]];
  for (const [n, [v, z, h]] of V.entries()) {
    const r = Math.sqrt(R * R - z * z), ovan = cos(v) > 0, stam = ovan ? '#b25f86' : '#3d8c80', krona = ovan ? ['#ff9fc0', '#ffd0e2'] : ['#6fcab8', '#c4f3e6'];
    const del = [kantad(pa(piller(0.055, h * 0.7, stam), 0, h * 0.3, 0), 0.7), ...Array.from({ length: 4 }, (_, i) => { const a = i * 2.1 + n; return kantad(pa(boll(h * (0.32 - i * 0.03), krona[i % 2], 12), cos(a) * h * 0.2 * min(1, i), h * (0.82 + i * 0.13), sin(a) * h * 0.16)); })];
    for (const g of del) ut.push(pa(g, sin(v) * r, cos(v) * r, z, [0, 0, -v]));
  }
  return ihop(ut);
}
/** På baksidan bor någon: ett svamphus med lyset tänt, en bänk och en månvarelse som tittar ut. */
function baksidan(): THREE.Group {
  const g = new THREE.Group(), stall = (o: THREE.Object3D, x: number, y: number, z: number, vrid = 0, s = 1) => {
    const n = new THREE.Vector3(x, y, z).normalize(), h = new THREE.Group();
    h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    h.position.copy(n).multiplyScalar(R * 0.985);
    o.rotation.y = vrid;
    o.scale.setScalar(s);
    h.add(o);
    g.add(h);
  };
  const hus = sak(ihop([
    kantad(svarv([[0, -0.2], [0.5, -0.2], [0.46, 0.3], [0.4, 0.62], [0, 0.62]], '#fff4e2', 26)),
    kantad(pa(svarv([[0, -0.06], [0.5, -0.1], [0.74, 0], [0.72, 0.14], [0.5, 0.42], [0.2, 0.56], [0, 0.58]], '#e63f52', 30), 0, 0.62, 0)),
    ...[[0.3, 0.98, 0.36], [-0.36, 0.95, 0.28], [0, 1.14, 0.12], [0.44, 0.86, -0.2], [-0.1, 0.9, 0.55]].map(([x, y, z], i) => kantad(pa(boll(0.09 + (i % 2) * 0.03, '#fffaf0', 9), x, y, z), 0)),
    kantad(pa(cyl(0.17, 0.17, 0.06, '#9a5b33', 18), 0.06, 0.2, 0.47, [PI / 2, 0, 0], [1, 1, 1.35]), 0.8), kantad(pa(boll(0.03, '#ffd977', 6), 0.15, 0.2, 0.52), 0),
    kantad(pa(cyl(0.1, 0.1, 0.06, '#ffe27a', 16), -0.28, 0.4, 0.37, [PI / 2, 0, 0.64]), 0.8),
  ]), 0.04);
  stall(hus, -0.62, 0.36, -0.66, PI + 0.5, 1.05);
  stall(sak(varelsen(), 0.036), 0.62, 0.3, -0.7, PI - 0.3, 0.9);
  // En ring av små stenar där guldbenet ligger.
  const krans = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 2 * PI; return kantad(pa(boll(0.13 + (i % 3) * 0.02, i % 2 ? '#fff1a8' : MAN.vit, 9), cos(a) * 0.82, 0.05, sin(a) * 0.82, [0, a, 0], [1.2, 0.8, 1])); });
  stall(sak(ihop(krans), 0.035), 0, 0.02, -1);
  return g;
}

/** Stenar som driver förbi på resan, så att det märks hur fort det går. */
function stenbaltet(m: Man) {
  const { vy, r } = m, n = 34, { m: stenar, k } = manga(vy, manssten(1, 31, { grovt: 0.19 }), n, 0.05), o = new THREE.Object3D(), z0 = r.planet.d.z[0];
  // De svävar så högt att deras skuggor inte hör hemma någonstans.
  stenar.castShadow = false;
  stenar.frustumCulled = k.frustumCulled = false;
  vy.rot.add(stenar, k);
  const lage = Array.from({ length: n }, (_, i) => { const sida = i % 2 ? 1 : -1, s = 0.2 + slump(i, 4) ** 2 * 1.05; return { x: sida * (6.6 + s + slump(i, 1) * 9), y: -3.5 + slump(i, 2) * 13, z: z0 - 3 - i * 1.62, s }; });
  vy.uppdatera.push((t) => {
    const nu = r.v.hundar[0].z;
    stenar.visible = k.visible = nu < z0 + 34 && nu > z0 - 78;
    if (!stenar.visible) return;
    lage.forEach((q, i) => {
      o.position.set(q.x, q.y + sin(t * 0.5 + i) * 0.25, q.z);
      o.rotation.set(t * 0.13 + i, t * (0.1 + slump(i, 7) * 0.12) * (i % 2 ? 1 : -1), i);
      o.scale.setScalar(q.s);
      o.updateMatrix();
      stenar.setMatrixAt(i, o.matrix);
    });
    stenar.instanceMatrix.needsUpdate = true;
  });
}

export function planeten(m: Man) {
  const { vy, r, gnistor } = m, p = r.planet, { d } = p, { echo, kada } = r, glod = { value: 0 }, flode = { value: [0, 0, 0] }, valda = { value: [0, 0, 0] };
  const g = new THREE.Group(), inre = new THREE.Group(), jamn = new Jamn(r, () => [p.x, p.y, p.z, p.vinkel, ...p.tapp.flat()]);
  g.add(inre);
  vy.rot.add(g);
  inre.add(sak(kroppen(), 0.06, material(d.tappar, { glod, flode, valda })));
  // Bältet runt midjan skiljer sidorna åt. Dit går ingen förbi.
  const bage = PI + 2 * asin(SNITT / R);
  inre.add(sak(ihop([kantad(pa(ring(R + 0.02, 0.17, '#ffc933', bage, [10, 60]), 0, 0, 0, [PI / 2, 0, PI - asin(SNITT / R)])), ...[-1, 1].map((s) => kantad(pa(boll(0.21, '#ffd85e', 14), s * (R + 0.01) * cos(asin(SNITT / R)), 0, SNITT)))]), 0.045));
  inre.add(sak(traden(), 0.036), utanSkugga(sak(tuvorna(d), 0.03)), baksidan());
  const karna = new THREE.Group(), hj = hjartat(), hm = new THREE.Mesh(hj, malatMaterial('hjarta', `
vec3 vila=mix(${glsl('#d98a3a')},${glsl('#ffc25a')},smoothstep(-.6,.6,vQ.y)),tand=mix(${glsl('#ffc02e')},${glsl('#fff3a0')},smoothstep(-.6,.5,vQ.y));
vec3 hf=mix(vila,tand,glod);diffuseColor.rgb=hf*.55;totalEmissiveRadiance+=hf*(.38+glod*.34);`, { huvud: 'uniform float glod;\n', uniformer: { glod } })), hsken = skenet('#ffcf5a', 5, 0);
  karna.add(hm, new THREE.Mesh(hj, kontur(0.05)), hsken);
  karna.position.z = SNITT + 0.1;
  hsken.position.z = 0.3;
  inre.add(karna);
  // Tapparna: en ände på var sida.
  const andar = d.tappar.flatMap((_, n) => [0, 1].map((sida) => { const t = utanSkugga(tappen(n === 1 ? (sida ? 'klibb' : null) : VEM[sida])); inre.add(t); return t; }));
  const knappar = VEM.map((v, i) => { const k = utanSkugga(knappen(v)); k.rotation.z = -d.knappar[i]; inre.add(k); return k; }), tryckta = [0, 0];
  // Guldbenet syns från början i en glaskupa på snittet. En gång går rakt igenom till baksidan, och när planeten vänder sig ramlar benet ut där.
  inre.add(utanSkugga(sak(ihop([pa(ring(0.8, 0.13, '#ffc933', 2 * PI, [10, 36]), GLUGG[0], GLUGG[1], SNITT + 0.04), pa(cyl(0.78, 0.78, 0.04, '#8a3f3a', 32), GLUGG[0], GLUGG[1], SNITT + 0.01, [PI / 2, 0, 0])]), 0.04)));
  const kupan = glasklot(0.76, '#fff3cf');
  kupan.position.set(GLUGG[0], GLUGG[1], SNITT + 0.02);
  inre.add(kupan);
  const lockar = skenet('#ffd24a', 3, 0);
  lockar.position.set(GLUGG[0], GLUGG[1], SNITT + 0.12);
  inre.add(lockar);
  const lockstyrka = (lockar.material as THREE.ShaderMaterial).uniforms.styrka, hstyrka = (hsken.material as THREE.ShaderMaterial).uniforms.styrka;
  // Stjärnbarnen: ett som Kåda når med nosen och ett på en liten pall som skallet når.
  const barn = [new Stjarnbarn(0.42, 5, p.nr > 1), new Stjarnbarn(0.42, 8, p.nr > 2)], platser: [number, number][] = [[p.tappvinkel(0, kada), P.lyft + 1.55], [d.lampa, 0.95]];
  barn.forEach((b, i) => { const h = new THREE.Group(); h.add(b.g); h.position.set(sin(platser[i][0]) * (R + platser[i][1]), cos(platser[i][0]) * (R + platser[i][1]), 0); h.rotation.z = -platser[i][0]; g.add(h); });
  const pallen = sak(svarv([[0, -0.2], [0.4, -0.2], [0.34, 0.1], [0.24, 0.3], [0.32, 0.46], [0.24, 0.52], [0, 0.52]], (_, y) => (y > 0.4 ? '#fff1f7' : '#ff9fc0'), 20), 0.04);
  pallen.position.set(sin(d.lampa) * R, cos(d.lampa) * R, 0);
  pallen.rotation.z = -d.lampa;
  inre.add(pallen);
  // Skallet som springer längs ytan, och det som visar vad var och en ska göra.
  const ringar = new Ljusringar(3), hall = new Ring(0.95, 'klibb', 'hall'), hallen = new THREE.Group(), pilar = VEM.map((v) => new Visare(v)), skallknapp = new Handlingsknapp('skall', 0.7), upp = VEM.map((v) => new Uppstig(vy.rot, v));
  hallen.rotation.x = PI / 2;
  hallen.add(hall.g);
  let skallet: { v: number; at: number; tid: number } | null = null, kvar = 0;
  vy.rot.add(ringar.m, ...pilar.map((q) => q.g), skallknapp.g);
  g.add(hallen);
  vy.grepp.set('tappen', () => { const [x, y, z] = p.punkt(p.tappvinkel(1, kada), p.tapp[1][1] * 0.55); return { p: [x, y, z + 0.1], r: 0.3, ut: 0.95 }; });
  // Ett svagt sken bakom Kåda, så att han syns tydligt mot det mörka under planeten.
  const bakom = skenet('#8fe6d2', 5.4, 0), bakstyrka = (bakom.material as THREE.ShaderMaterial).uniforms.styrka, tassar = andar.map((q) => q.getObjectByName('tass')), vill = [0, 0, 0, 0, 0, 0];
  vy.rot.add(bakom);
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  let forr = p.nr, slag = 0, kramas = 0;
  stenbaltet(m);
  vy.uppdatera.push((t, dt) => {
    const nara = min(...r.v.hundar.map((h) => abs(h.z - p.z)));
    g.visible = nara < 62 && !p.borta;
    bakom.visible = g.visible && (p.pa[kada] || !!p.sprang[kada]);
    if (!g.visible) return void ringar.klart(), pilar.forEach((q) => q.rita(t, dt, false)), skallknapp.rita(t, dt, false);
    const [x, y, z, vinkel, ...tapp] = jamn.lage(vy.andel), n = p.pussel, h = r.v.hundar;
    g.position.set(x, y, z);
    // Högt där uppe blir den liten som en stjärna. Skuggan på marken krymper lika mjukt.
    g.scale.setScalar(max(0.001, 1 - mjuk((p.stigit - 0.5) / 0.48)));
    // Framsidan far runt åt höger, bort från hundarna som står till vänster.
    inre.rotation.y = vinkel;
    if (p.nr !== forr) (forr = p.nr), (slag = 1);
    slag = max(0, slag - dt * 0.6);
    const blank = mjuk(slag) * klam((1 - slag) / 0.08);
    const mal = klam((p.nr - 1) / 3), bada = n === 2 && p.star(echo, 2) && p.star(kada, 2);
    glod.value = mot(glod.value, mal, dt, 3);
    // Hjärtat slår som ett hjärta: dunk-dunk, och en paus.
    const takt = (t * (0.7 + glod.value * 0.55)) % 1, dunk = max(0, sin(klam(takt / 0.16) * PI)) + 0.7 * max(0, sin(klam((takt - 0.22) / 0.16) * PI));
    kramas = mot(kramas, bada ? 1 : 0, dt, 14);
    const s = 1.18 + dunk * (0.05 + glod.value * 0.06) + blank * sin(slag * 20) * 0.1 - 0.18 * kramas;
    karna.scale.set(s * (1 + 0.16 * kramas), s, s);
    hstyrka.value = glod.value * (0.34 + 0.12 * dunk) + blank * 0.3;
    andar.forEach((q, i) => {
      const v = d.tappar[i >> 1] + (i % 2 ? PI : 0), e = tapp[i];
      q.position.set(sin(v) * (R + e), cos(v) * (R + e), 0);
      q.rotation.z = -v;
    });
    p.tapp.forEach((q, i) => { const fart = abs(q[0] - tapp[i * 2]) + abs(q[1] - tapp[i * 2 + 1]); flode.value[i] = mot(flode.value[i], fart > 0.002 || (i === 2 && p.nr > 3) ? 1 : 0, dt, 6); valda.value[i] = mot(valda.value[i], n === i || (n < 0 && p.nr > 0 && p.nr - 1 === i) || p.nr > 3 ? 1 : 0, dt, 4); });
    if (bakom.visible) (bakstyrka.value = mot(bakstyrka.value, p.pa[kada] && !p.sprang[kada] ? 0.62 : 0, dt, p.sprang[kada] ? 12 : 3));
    // Tassen på den tapp som gäller växer och krymper i lugn takt, tills hunden står där.
    tassar.forEach((q, i) => { const m = i >> 1, sida = (i % 2 ? kada : echo) as 0 | 1, ska = n === m && !p.vander && !(m === 1 ? h[kada].fast === 'tappen' : p.star(sida, m)); vill[i] = mot(vill[i], ska ? 1 : 0, dt, 5); q?.scale.setScalar(1 + vill[i] * (0.24 + 0.16 * sin(t * 4.2))); });
    knappar.forEach((k, i) => {
      tryckta[i] = mot(tryckta[i], p.vander || p.paKnapp(i as 0 | 1) || !p.kanVanda && n >= 0 ? 1 : 0, dt, 12);
      const ut = R + 0.02 - tryckta[i] * 0.13 + (p.kanVanda && !tryckta[i] ? 0.02 * sin(t * 4 + i) : 0);
      k.position.set(sin(d.knappar[i]) * ut, cos(d.knappar[i]) * ut, 0);
    });
    lockstyrka.value = mot(lockstyrka.value, p.kanVanda && !p.vander ? 0.52 + 0.14 * sin(t * 2.3) : 0, dt, 3);
    barn.forEach((q, i) => { const hopp = q.rita(t, dt, p.nr > i + 1); q.g.position.y = hopp + sin(t * 1.4 + i * 2) * 0.05; q.g.rotation.y = p.nr > i + 1 ? sin(t * 0.8 + i) * 0.4 : 0; });
    // Resan till nästa plats lämnar ett spår av stoft efter sig.
    if (p.nr > 0 && p.resa < 1 && tick(t, dt)) for (let i = 0; i < 2; i++) { const v = slump(Math.floor(t * 60), i) * 2 * PI; gnistor.skicka([x + sin(v) * R, y + cos(v) * R, z - 0.4], [sin(v) * 0.5, cos(v) * 0.5, 1.6], 0.24, slump(i, Math.floor(t * 60)) > 0.5 ? CITRON : SKALLJUS, 1.3); }
    // Skallet längs ytan.
    if (p.ljus) (skallet = { v: p.ljus.v, at: p.ljus.hall, tid: p.ljus.t }), (kvar = 1);
    else kvar = max(0, kvar - dt / 0.16);
    if (skallet && kvar > 0) {
      // Det växer ut ur nosen, och löses upp när det når fram till tappen.
      const { v, at, tid } = skallet, tat = trestegs(klam((tid - 1.15) / 0.35)) * kvar * klam(tid / 0.1, 0.2);
      for (let k = 0; k < 3; k++) { const w = v - (at * k * 0.34) / R; ringar.lagg(a.set(...p.punkt(w, 0.62)), b.set(cos(w) * at, -sin(w) * at, 0), 0.52 * (1 - k * 0.2), tat * (1 - k * 0.32)); }
    }
    ringar.klart();
    // Tassarna i marken där de hoppar på.
    upp.forEach((q, i) => { const plats = !vy.film && p.nr === 0 && p.kom >= 1 && !p.pa[i] && !p.sprang[i]; q.rita(t, dt, plats && h[i].z < d.pa[i][1] + 9 ? d.pa[i] : null, hypot(h[i].x - d.pa[i][0], h[i].z - d.pa[i][1]) < 1.5); });
    // Pilen visar vilken tapp var och en ska till, tills den står där.
    const fri = n >= 0 && !p.vander, hv = p.tappvinkel(1, kada), hojd = tapp[3];
    hallen.position.set(sin(hv) * (R + hojd - 0.2), cos(hv) * (R + hojd - 0.2), 0.95);
    hall.rita(t, dt, { visa: fri && n === 1, nara: abs(p.hund[kada].v - hv) * R < 2.4, haller: h[kada].fast === 'tappen' });
    pilar.forEach((q, i) => {
      const e = i === echo, visa = fri && n !== 1 && !p.star(i as 0 | 1, n), v = p.tappvinkel(max(0, n), i as 0 | 1), e2 = tapp[max(0, n) * 2 + (e ? 0 : 1)];
      // Den ligger längs tappen och pekar rakt mot hatten, precis ovanför den.
      q.g.position.set(...p.punkt(v, e2 + 1.16));
      q.g.position.z += 0.4;
      q.rita(t, dt, visa, PI - v - 1e-4);
      q.g.scale.multiplyScalar(0.72);
    });
    const fram = n === 1 && p.tapp[1][0] < 0.5 && !p.ljus;
    skallknapp.rita(t, dt, fri && fram, p.hund[echo].hall === 1 && p.hund[echo].v < d.lampa);
  });
  m.efter.push(({ hundar }) => {
    const [e, k] = [hundar[echo], hundar[kada]].map((q) => q.f.g.position), z = g.position.z;
    bakom.position.set(k.x + sin(p.hund[kada].v) * 0.5, k.y + cos(p.hund[kada].v) * 0.5, z - 0.9);
    skallknapp.g.position.set(e.x + sin(p.hund[echo].v) * 1.9, e.y + cos(p.hund[echo].v) * 1.9, z + 0.4);
  });
  /** Var guldbenet svävar just nu: i glaskupan, och sedan ut på baksidan genom gången. */
  return { ben: (): [number, number, number] => {
    const v = inre.rotation.y, { x: px, y: py, z: pz } = g.position, f = p.baksidan ? 1 : mjuk((v / PI - 0.4) / 0.3), x = GLUGG[0] * (1 - f), z = (SNITT + 0.22) * (1 - f) - (R + 0.42) * f;
    return [px + x * cos(v) + z * sin(v), py + mellan(GLUGG[1] - 0.3, 0.12, f), pz - x * sin(v) + z * cos(v)];
  } };
}
