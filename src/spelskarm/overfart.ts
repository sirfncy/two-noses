import * as THREE from 'three';
import { INST } from '../installningar';
import { boll, cyl, dimma, farga, glsl, ihop, kantad, malat, pa, sak, slump, svarv, tiden } from './former';
import { manga } from './gardsdjur';
import { Uppstig } from './pilar';
import { Ring, tassmarke, VEMFARG } from './ringar';
import { BLATT, CITRON, GULT, Jamn, klam, malad, MAN, manssten, manton, mjuk, mot, skenet, SKALLJUS, tick, VITT, type Man } from './rymdform';
import { Rep } from './slang';
import { Ljusringar } from './svavvy';
import { Handlingsknapp } from './symbol';

/** Tre sätt att ta sig över månens kratrar: bandet av ljus som skallet drar ut, tefatet som drivs av skall och stenarna som lyser upp för varje steg. */
const { sin, cos, PI, abs, max, min, hypot, exp, floor } = Math, I = INST.rymd;
const VEM = ['skall', 'klibb'] as const;
const V = () => new THREE.Vector3();

// ---------- Bandet av ljus ----------
/** Bandet mellan två punkter. Formen räknas ut i skuggan: det hänger när ingen håller i det och är platt och stadigt när det är spänt. */
function bandet(bredd: number) {
  const u = { tid: tiden, a: { value: V() }, b: { value: V() }, hang: { value: 0 }, vag: { value: 0 }, tat: { value: 1 }, spand: { value: 0 }, dn: dimma.nara, dl: dimma.langt, df: dimma.farg };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 8, 56), new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, uniforms: u,
    vertexShader: `uniform vec3 a,b;uniform float hang,vag,tid;varying vec2 vU;varying float vD;
void main(){float f=1.-uv.y,k=uv.x*2.-1.;vec3 p=mix(a,b,f);p.x+=k*${(bredd / 2).toFixed(2)};
p.y-=hang*4.*f*(1.-f)+k*k*.02;p.y+=(sin(f*11.-tid*5.)*.07+sin(f*23.+tid*3.)*.03)*vag*sin(f*3.1416);
vU=vec2(k,f*distance(a,b));vec4 mv=modelViewMatrix*vec4(p,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float tid,tat,spand,dn,dl;uniform vec3 df;varying vec2 vU;varying float vD;
void main(){float k=abs(vU.x),kant=smoothstep(.74,.8,k),yttre=1.-smoothstep(.94,.99,k);
float v=fract((vU.y+k*.42)*.62-tid*.55),pil=smoothstep(.0,.06,v)*(1.-smoothstep(.2,.42,v));
vec3 f=mix(${glsl('#4d9df0')},${glsl('#8cc9ff')},pil);f=mix(f,${glsl('#f7fcff')},kant);f=mix(f,${glsl('#dff1ff')},pil*.35);
float al=mix(.62+.3*pil,1.,kant)*yttre*mix(.72,1.,spand)*tat;
gl_FragColor=vec4(mix(f,df,smoothstep(dn,dl,vD)),al);if(al<.01)discard;
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 2;
  return { m, u };
}
export function bron(m: Man) {
  const { vy, r, gnistor } = m, b = r.bro, { x, z: [nara, bort] } = b.d, { m: band, u } = bandet(b.d.b), ogla = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.075, 12, 34), new THREE.MeshBasicMaterial({ color: '#dff1ff' })), sken = skenet('#8cc9ff', 2.6, 0.5), ringar = new Ljusringar(3);
  vy.rot.add(band, ogla, sken, ringar.m);
  // Två runda stenar vid varje kant håller i bandet.
  for (const [z, s] of [[nara + 0.55, 1], [bort - 0.55, -1]]) vy.lagg(sak(ihop([-1, 1].map((sida) => kantad(pa(manssten(0.36, 40 + sida * 2 + s, { platt: 0.82, grovt: 0.1 }), sida * 1.28, 0.16, 0)))), 0.045), x, 0, z);
  const [tx, tz] = b.plats(false), tass = vy.lagg(new THREE.Mesh(tassmarke('klibb', 1.7), malat), tx, 0.05 + m.mark.under(tx, tz), tz), har = vy.ring(1.1, 'klibb', 'klick', tx, 0.07, tz), nu = new Handlingsknapp('klibb', 0.8), dar = vy.ring(0.8, 'klibb', 'hall', x, 0.07, bort - 1.35);
  tass.receiveShadow = true;
  // Öglan som håller i bandet, det korta repet till den och där själva bandet slutar.
  const rep = new Rep(0.05, 10);
  vy.rot.add(rep.g, nu.g);
  const vilar = new THREE.Vector3(x, 0.14, bort - 0.95), kanten = new THREE.Vector3(x, 0.02, bort - 0.45), slut = vilar.clone(), ande = kanten.clone(), a = V(), bak = new THREE.Vector3(0, 0, -1);
  let tat = b.lage === 'klar' ? 1 : 0, spand = b.spand, tid = 0, hang = 0, vag = 0.25, glod = 0;
  m.efter.push(({ hundar }, t, dt) => {
    const k = r.v.hundar[r.kada], langt = min(abs(k.z - nara), abs(k.z - bort));
    const { lage } = b, flyger = lage === 'flyger';
    // Får de göra om det bleknar det gamla bandet bort.
    if (lage === 'tom') u.tat.value = tat = mot(tat, 0, dt, 6);
    band.visible = (lage !== 'tom' || tat > 0.03) && langt < 52;
    tass.visible = tass.visible && lage === 'tom';
    har.rita(t, dt, { visa: lage === 'tom' && !vy.film && k.z < nara + 13 && k.z > nara - 1, nara: hypot(k.x - tx, k.z - tz) < 1.5, haller: b.beredd });
    // Knappen kommer när skallet är på väg: tryck nu.
    const { x: kx, y: ky, z: kz } = hundar[r.kada].f.g.position;
    nu.g.position.set(kx, ky + 2.35, kz);
    nu.rita(t, dt, b.kommer && !b.beredd && !vy.film);
    dar.rita(t, dt, { visa: lage === 'slak', nara: hypot(k.x - x, k.z - bort + 1.3) < 1.8, haller: b.haller });
    ogla.visible = sken.visible = band.visible;
    rep.g.visible = band.visible && lage !== 'tom' && !flyger;
    ogla.scale.setScalar(lage === 'tom' ? tat : 1);
    if (!band.visible || lage === 'tom') return void ringar.klart();
    tid = flyger ? tid + dt : 0;
    // Under flykten sitter bandet fast i svansen. Sedan ligger öglan på andra sidan, och där tar han den i munnen.
    const biter = lage === 'slak' && b.haller, mjukt = 1 - exp(-dt * (biter ? 26 : 13));
    if (flyger) hundar[r.kada].f.svans.getWorldPosition(slut), (slut.z -= 0.35), ande.copy(slut);
    else slut.lerp(biter ? vy.munnar[r.kada] : vilar, mjukt), ande.lerp(kanten, mjukt), rep.satt(ande, slut, biter ? 0 : 0.08);
    spand = mot(spand, b.spand, dt, 16);
    // Landade han nyss studsar det till, och släpper han bleknar det i lugna steg.
    tat = mot(tat, lage === 'klar' || flyger || b.haller ? 1 : 0.72, dt, 8);
    u.tat.value = tat;
    u.spand.value = spand;
    u.a.value.set(x, 0.02, nara + 0.5);
    u.b.value.copy(ande);
    u.hang.value = hang = mot(hang, flyger ? 0.5 : 1.7 * (1 - spand), dt, 13);
    u.vag.value = vag = mot(vag, flyger ? 1.4 : 1.2 - spand * 0.95, dt, 13);
    ogla.position.copy(slut);
    ogla.rotation.set(flyger ? 0.2 : biter ? 0.35 + 0.05 * sin(t * 17) : lage === 'slak' ? -1.35 : 0, 0, t * 0.7);
    sken.position.copy(slut);
    // Ringarna växer fram när skallet når bandet, och bleknar när det är framme.
    glod = mot(glod, flyger ? 1 : 0, dt, flyger ? 16 : 10);
    if (glod > 0.03) for (let i = 0; i < 3; i++) ringar.lagg(a.copy(slut).addScaledVector(bak, 0.25 - i * 0.4), bak, 0.62 * (1 - i * 0.18) * (0.5 + 0.5 * glod), (1 - i * 0.3) * glod);
    ringar.klart();
    if (flyger && tick(t, dt) && slump(floor(t * 60), 2) > 0.35) gnistor.skicka([slut.x, slut.y, slut.z], [(slump(floor(t * 60), 3) - 0.5) * 2, slump(floor(t * 60), 4) * 1.2, 1.5], 0.26, SKALLJUS, 1.3);
    for (let i = 0; i < 9; i++) { const f = (i / 9 + t * 0.11) % 1, s = i % 2 ? 1 : -1; gnistor.lagg(x + s * b.d.b * 0.47, 0.12 - 4 * f * (1 - f) * u.hang.value + 0.05 * sin(t * 3 + i), nara + (u.b.value.z - nara) * f, 0.24, VITT, tat * (0.4 + 0.4 * sin(t * 4 + i * 2)) * sin(f * PI)); }
  });
}

// ---------- Tefatet ----------
/** En rund månsten som ett flygande tefat, med en kant av små lampor och en påle för Kådas svans. */
export function tefatet(m: Man) {
  const { vy, r, gnistor, stoft } = m, f = r.tefat, { d } = f, T = I.tefat, g = new THREE.Group(), inre = new THREE.Group(), jamn = new Jamn(r, () => [f.x, f.y, f.z, f.vx, f.v]);
  g.add(inre);
  vy.rot.add(g);
  const topp = T.topp, skal = malad(svarv([[0, -0.5], [0.42, -0.5], [0.62, -0.4], [1.05, -0.32], [1.5, -0.1], [T.r, 0.1], [T.r + 0.03, 0.2], [T.r - 0.05, 0.3], [T.r - 0.22, topp - 0.006], [T.r - 0.5, topp], [0, topp]], '#ffffff', 48), (x, y, z) => manton(y > 0.3 ? -0.15 : 0.35 - y * 1.3, x, y, z, new THREE.Color()));
  inre.add(sak(ihop([kantad(skal), ...[0, 1, 2].map((i) => { const a = i * 2.094 + 0.5; return kantad(pa(boll(0.17, '#8cc9ff', 12), cos(a) * 0.95, -0.36, sin(a) * 0.95, [0, 0, 0], [1, 0.6, 1])); })]), 0.055));
  // Pålen med gult band: den håller Kåda i.
  const pal: [number, number, number] = [0.98, topp, 0.78];
  inre.add(sak(pa(ihop([kantad(cyl(0.12, 0.16, 0.5, MAN.yta, 16).translate(0, 0.25, 0)), kantad(cyl(0.165, 0.165, 0.14, VEMFARG.klibb, 18).translate(0, 0.36, 0), 0.6), kantad(boll(0.21, MAN.vit, 16).translate(0, 0.6, 0))]), ...pal), 0.045));
  const tassar = VEM.map((v, i) => { const t = new THREE.Mesh(tassmarke(v, 1.2), malat); t.position.set(i ? 0.6 : -0.55, topp + 0.012, i ? -0.35 : 0.5); if (!i) t.rotation.y = PI; t.receiveShadow = true; inre.add(t); return t; });
  // Lamporna: den vänstra halvan tänds när Echo sitter där, och den högra när Kåda gör det.
  const lampor = VEM.map((v, i) => { const mat = new THREE.MeshBasicMaterial(), l = new THREE.Mesh(ihop(Array.from({ length: 7 }, (_, k) => { const a = (i ? 0 : PI) + (k - 3) * 0.4; return pa(boll(0.1, '#ffffff', 10), cos(a) * (T.r + 0.02), 0.2, sin(a) * (T.r + 0.02), [0, 0, 0], [1, 0.85, 1]); })), mat); mat.vertexColors = true; inre.add(l); return { mat, tand: 0, farg: i ? GULT : BLATT, v }; });
  const slackt = new THREE.Color('#7c7f9f'), sken = skenet('#8cc9ff', 5.4, 0), skenu = (sken.material as THREE.ShaderMaterial).uniforms.styrka, hall = new Ring(0.5, 'klibb', 'hall'), knappar = VEM.map((v) => new Handlingsknapp(v, 0.66)), upp = VEM.map((v) => new Uppstig(vy.rot, v));
  sken.position.y = -0.6;
  hall.g.position.set(pal[0], topp + 0.03, pal[2]);
  inre.add(sken, hall.g);
  vy.rot.add(...knappar.map((k) => k.g));
  vy.grepp.set(d.id, () => ({ p: [g.position.x + pal[0], g.position.y + topp + 0.34, g.position.z + pal[2]], r: 0.15, ut: 0.52 }));
  // Stenarna i vägen.
  const hinder = d.stenar.map(([x, z, q], i) => { const s = new THREE.Group(); s.add(sak(manssten(q, 50 + i, { grovt: 0.1 }), 0.055)); vy.lagg(s, x, 0.75, z); return s; });
  let nos = 0, fart = 0, forr = 0;
  const p = V();
  vy.uppdatera.push((t, dt) => {
    const h = r.v.hundar, langt = min(...h.map((q) => abs(q.z - f.z)));
    const [x, y, z, vx, v] = jamn.lage(vy.andel);
    hinder.forEach((s, i) => { s.position.y = 0.75 + sin(t * 0.8 + i) * 0.12 - 3.4 * mjuk((d.stenar[i][1] - z - 0.6) / 4.4); s.rotation.set(sin(t * 0.3) * 0.2, t * 0.14 + i, 0); });
    g.visible = langt < 55;
    if (!g.visible) return void knappar.forEach((k) => k.rita(t, dt, false));
    const seglar = f.lage === 'seglar', fri = f.lage === 'vantar' && !f.pa.some(Boolean);
    // Det ligger på marken tills båda sitter. Varje skall lyfter nosen lite.
    const drag = (v - forr) / max(dt, 0.004);
    forr = v;
    fart += (klam(drag * 0.012, -0.05, 0.09) - nos) * dt * 60 - fart * dt * 7;
    nos += fart * dt;
    g.position.set(x, y + (fri ? sin(t * 1.3) * 0.03 : 0), z);
    inre.rotation.set(nos * 0.8, 0, -vx * 0.05);
    lampor.forEach((l, i) => {
      l.tand = mot(l.tand, h[i === 0 ? r.echo : r.kada].ombord === d.id ? 1 : 0, dt, 5);
      l.mat.color.lerpColors(slackt, l.farg, l.tand).multiplyScalar(1 + l.tand * (0.35 + 0.25 * sin(t * 5 + i)));
    });
    skenu.value = mot(skenu.value, seglar ? 0.5 + min(0.3, max(0, v) * 0.05) : 0, dt, 4);
    hall.rita(t, dt, { visa: seglar, nara: true, haller: f.halls });
    tassar.forEach((q, i) => (q.visible = !f.pa[i ? r.kada : r.echo]));
    upp.forEach((q, i) => { const n = i ? r.kada : r.echo, vill = !vy.film && f.lage === 'vantar' && !f.pa[n] && !f.sprang[n] && h[n].z < d.pa[n][1] + 9; q.rita(t, dt, vill ? d.pa[n] : null, hypot(h[n].x - d.pa[n][0], h[n].z - d.pa[n][1]) < 1.6); });
    // Knappen sitter över den som ska göra något just nu: först Kåda som håller i, sedan Echo som skäller.
    const kor = seglar && !f.sprang.some(Boolean);
    knappar[0].rita(t, dt, kor && f.halls && f.rekyl > 0.7);
    knappar[1].rita(t, dt, kor && !f.halls);
    if (seglar && f.rekyl < 0.1 && tick(t, dt)) for (let i = 0; i < 2; i++) { const a = slump(floor(t * 60), i) * PI; stoft.puff(p.set(x + cos(a) * T.r, y, z + 0.4 + sin(a) * T.r * 0.8), [cos(a) * 1.2, -0.3, 2.6], 0.24, 0.9, '#dfe3f6'); }
    if (seglar && v > 1.5 && tick(t, dt)) gnistor.skicka([x + (slump(floor(t * 60), 5) - 0.5) * 3, y + 0.1, z + T.r], [0, 0.1, 1.4], 0.2, slump(floor(t * 60), 6) > 0.5 ? SKALLJUS : CITRON, 1.1);
  });
  // Knapparna sitter över hundarna som de syns i bilden.
  m.efter.push(({ hundar }) => [r.echo, r.kada].forEach((n, i) => { const { x, y, z } = hundar[n].f.g.position; knappar[i].g.position.set(x, y + (i ? 2.3 : 1.95), z); }));
}

// ---------- Stenarna som lyser ----------
/** En platt rund sten med en ring av ljus infälld i kanten. */
const ljussten = (R: number) => malad(svarv([[0, -0.62], [0.35, -0.6], [0.78, -0.4], [R - 0.05, -0.18], [R, -0.05], [R - 0.06, 0], [R - 0.16, 0.015], [0, 0]], '#ffffff', 36), (x, y, z) => manton(y > -0.03 ? -0.1 : 0.5 - y * 1.1, x, y, z, new THREE.Color()));
/** Stenarna reser sig ur mörkret en i taget, tänds när rätt hund landar och lyser sedan hela vägen hem. */
export function ljusstenarna(m: Man) {
  const { vy, r, gnistor } = m, q = r.ljusstenar, { stenar, r: R } = q.d, n = stenar.length, { m: form, k } = manga(vy, ljussten(R), n, 0.05), o = new THREE.Object3D(), FARG = VEM.map((v) => new THREE.Color(VEMFARG[v]));
  const krans = new THREE.InstancedMesh(farga(new THREE.TorusGeometry(R * 0.8, 0.075, 8, 40).rotateX(PI / 2).scale(1, 0.55, 1), '#ffffff'), new THREE.MeshBasicMaterial({ vertexColors: true }), n), tassar = VEM.map((v) => { const t = new THREE.InstancedMesh(tassmarke(v, 1.5), malat, Math.ceil(n / 2)); t.receiveShadow = true; return t; });
  const alla = [form, k, krans, ...tassar], c = new THREE.Color(), c2 = new THREE.Color(), mork = new THREE.Color('#9598b4');
  for (const a of alla) (a.frustumCulled = false), vy.rot.add(a);
  // Färgerna finns från början, så att materialet är färdigt innan stenarna syns.
  stenar.forEach((_, i) => krans.setColorAt(i, mork));
  const mitt = (q.d.z[0] + q.d.z[1]) / 2, sken = stenar.map((_, i) => +(q.tand[i] >= 0));
  vy.uppdatera.push((t, dt) => {
    const nara = min(...r.v.hundar.map((h) => abs(h.z - mitt))) < 62;
    for (const a of alla) a.visible = nara;
    if (!nara) return;
    stenar.forEach(([x, z], i) => {
      const u = q.upp[i], tand = q.tand[i], landad = tand >= 0 && tand < 3 ? tand : 9, vem = i % 2, y = u >= 1 ? 0 : (1 - (1 - (1 - u) ** 2 * (1 + 1.9 * u))) * -2.7;
      // Den sjunker ner lite när någon landar, och ringar av ljus går ut.
      const dopp = -0.16 * exp(-landad * 4) * cos(landad * 11);
      o.position.set(x, y + dopp - 0.01, z);
      o.rotation.set(sin(t * 0.8 + i) * 0.012, i * 1.1, cos(t * 0.7 + i) * 0.012);
      // Längst ner i mörkret växer den fram.
      o.scale.setScalar(max(0.001, (0.72 + 0.28 * mjuk(u)) * (tand >= 0 ? 1 : mjuk(u / 0.2))));
      o.updateMatrix();
      const syns = u > 0.02 || tand >= 0;
      if (!syns) o.matrix.makeScale(0, 0, 0);
      form.setMatrixAt(i, o.matrix);
      const ljus = (sken[i] = mot(sken[i], tand >= 0 ? 1 : 0, dt, 13));
      krans.setMatrixAt(i, o.matrix);
      krans.setColorAt(i, c.lerpColors(mork, FARG[vem], 0.55 + 0.3 * sin(t * 4)).lerp(c2.copy(CITRON).multiplyScalar(1 + 0.12 * sin(t * 2 + i) + exp(-landad * 2) * 0.8), ljus));
      if (syns) (o.position.y += 0.008), (o.rotation.y = 0), o.updateMatrix();
      tassar[vem].setMatrixAt(i >> 1, o.matrix);
      if (ljus > 0.02) gnistor.lagg(x, 0.1, z, 3.6, CITRON, (0.16 + 0.3 * exp(-landad * 2.4)) * ljus);
      if (landad < 0.05) gnistor.skur([x, 0.15, z], 9, 3, 0.3, CITRON, 1.1);
      // Där nästa sten väntar glimmar det nerifrån.
      if (!syns && i === q.natt + 1) for (let j = 0; j < 5; j++) { const f = (t * 0.45 + j / 5) % 1, a = j * 2.5 + i; gnistor.lagg(x + cos(a) * 0.5, -3 + f * 2.6, z + sin(a) * 0.5, 0.3, FARG[vem], sin(f * PI) * 0.8); }
    });
    for (const a of [form, krans, ...tassar]) a.instanceMatrix.needsUpdate = true;
    krans.instanceColor!.needsUpdate = true;
  });
}

