import * as THREE from 'three';
import { langs, TEJPEN } from '../../regler/kontor/tassarna';
import type { Boll } from '../../regler/kontor/garnet';
import { CHEFEN, PEKAREN, STOLEN, UTGANG } from '../../regler/kontor/kattkropp';
import { spaken, YR } from '../../regler/kontor/laserpekaren';
import { INST } from '../../installningar';
import { brada, dimma, ihop, ladan, pa, piller, ring, sak } from '../former';
import { Visare } from '../pilar';
import { Ring, VEMFARG } from '../ringar';
import { Slang } from '../slang';
import { chefsrummet, garnboll, pekarkulan, pekarroret, stolsfjadern, stolsfoten, stolssitsen, stolsspaken, utgangsdorren } from './chefsrum';
import { blanda, darr, fjader, klam, knappover, mjuk, mot, nara, raknar, Tassplats, vaxer, type Del, type Scen } from './del';
import { dorrbild, forstaVaggen, gavelsnitt, golvljuset } from './dorrvy';
import { P, type V3 } from './form';
import { film } from './film';
import { glans } from './guldbandet';
import { raseribilden } from './rasvy';
import { kattglans } from './kattglans';
import { gung, Kattfigur, kronan, RAND, spannet, STALLNING, stjarna, type Min, type Stallning } from './kattfigur';
import { Samling } from './samling';
import { genomsnitt, VAGG } from './snitt';

/** Kung Katt och hans rum i bild. Reglerna ligger i `src/regler/kontor/katten.ts`, figuren i `kattfigur.ts` och rummet i `chefsrum.ts`. */
const { sin, cos, abs, max, min, exp, hypot, sign } = Math, V = THREE.Vector3, KRONA = 1.72;
const LAGET: Record<string, Stallning> = {
  sover: STALLNING.sover, vaknar: STALLNING.sitter, sitter: STALLNING.sitter, istolen: STALLNING.sitter, hoppar: STALLNING.sprang, sprang: STALLNING.sprang, star: STALLNING.star, reser: STALLNING.star, ruskar: STALLNING.star, suckar: STALLNING.star, puttar: STALLNING.star,
  valter: STALLNING.valter, rygg: STALLNING.rygg, jagar: STALLNING.smyger, siktar: STALLNING.siktar, snurrar: STALLNING.snurrar, glider: STALLNING.yr, yr: STALLNING.yr,
};

/** Tassens skugga på golvet: den växer och mörknar tills tassen slår ner. Kanten har den hunds färg som han siktar på. */
function tasskugga(rot: THREE.Object3D) {
  const u = { styrka: { value: 0 }, kant: { value: new THREE.Color() }, tid: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4).rotateX(-P / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec2 vP;void main(){vP=vec2(position.x,-position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float styrka;uniform vec3 kant;varying vec2 vP;
float c(vec2 p,vec2 m,float r){return length(p-m)-r;}
void main(){float s=.55+.45*styrka;vec2 p=vP/s;p.y=-p.y;float d=min(c(p*vec2(1.,1.12),vec2(0.,-.25),1.22),min(min(c(p,vec2(-1.22,.95),.5),c(p,vec2(1.22,.95),.5)),min(c(p,vec2(-.44,1.45),.53),c(p,vec2(.44,1.45),.53))));
float inne=1.-smoothstep(-.12+.05*styrka,.02,d),linje=(1.-smoothstep(.05,.11,abs(d-.1)));
vec3 f=mix(vec3(.12,.05,.13),kant,linje);float a=max(inne*(.2+.42*styrka),linje*(.35+.6*styrka))*smoothstep(0.,.08,styrka);if(a<.01)discard;gl_FragColor=vec4(f,a);
#include <colorspace_fragment>
}`,
  }));
  m.renderOrder = 2;
  rot.add(m);
  return { rita(x: number, z: number, styrka: number, vem: 'skall' | 'klibb') { m.visible = styrka > 0.02; m.position.set(x, 0.06, z); u.styrka.value = styrka; u.kant.value.set(VEMFARG[vem]); } };
}
/** En lysande röd prick på golvet, och strålen dit från pekaren. */
function lasern(rot: THREE.Object3D) {
  const skiva = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-P / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t;varying vec2 vP;void main(){float d=length(vP),k=1.-smoothstep(.26,.3,d),g=pow(max(0.,1.-d/1.3),2.),r=1.-smoothstep(.03,.08,abs(d-.45-.12*sin(t*5.)));float a=max(max(k,g*.6),r*.8);if(a<.01)discard;gl_FragColor=vec4(mix(vec3(1.,.08,.1),vec3(1.,.85,.8),k*(1.-d*3.)),a);\n#include <colorspace_fragment>\n}',
  }));
  const strale = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(P / 2), new THREE.MeshBasicMaterial({ color: '#ff4a48', transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
  skiva.renderOrder = 3;
  strale.renderOrder = 4;
  skiva.frustumCulled = strale.frustumCulled = false;
  rot.add(skiva, strale);
  return { skiva, strale };
}
/** Ett Z av tre klossar, för snarkningen. */
const zat = (s: number) => [pa(brada(s, s * 0.22, s * 0.16, '#fff6e2'), 0, s * 0.42, 0), pa(brada(s, s * 0.22, s * 0.16, '#fff6e2'), 0, -s * 0.42, 0), pa(brada(s * 1.12, s * 0.22, s * 0.16, '#fff6e2'), 0, 0, 0, [0, 0, 0.72])];

const [a, b, c] = [new V(), new V(), new V()], q0 = new THREE.Quaternion(), e0 = new THREE.Euler();

export function kungkatten({ vy, k, liten, stor }: Scen): Del {
  const q = k.katt, B = q.kropp, T = q.tassar, G = q.garn, L = q.laser, HH = vy.v.hundar, S = new Samling(0.075), SAKER = new Samling(0.075), KATTSNITT = genomsnitt('kattsnitt'), rum = new THREE.Group();
  rum.visible = false;
  vy.rot.add(rum);
  const fritt = chefsrummet(rum);
  // ---------- Den sista dörren, som slutscenen tar över ----------
  const forsta = dorrbild.nu!.blad, forstaSpringa = dorrbild.nu!.springa, dorr = utgangsdorren(), springa = new THREE.Mesh(new THREE.PlaneGeometry(UTGANG.b, 0.42), new THREE.MeshBasicMaterial({ color: '#fff0b8', fog: false })), golv = golvljuset();
  springa.position.set(0, 0.24, UTGANG.z - 0.1);
  golv.m.position.z = UTGANG.z + 0.35 + 6.5;
  // Dörren ligger för sig, för den följer med in i slutet när rummet göms.
  vy.rot.add(dorr);
  rum.add(springa, golv.m);
  kattrummet.nu = rum;
  dorrbild.nu = { blad: dorr, handtag: new THREE.Group(), golvljus: golv.u, springa };
  // ---------- Katten, kronan och stolen ----------
  const figur = new Kattfigur(S, rum), krona = new THREE.Group();
  krona.add(S.sak(kronan().map((g) => g.scale(KRONA, KRONA, KRONA))));
  const spannen = [-1, 1].map((s) => { const g = S.sak(spannet(VEMFARG.skall)); g.position.set(s * 1.32, 0.34, 1.24); g.rotation.set(0, s * 0.8, 0); g.scale.setScalar(1.25); krona.add(g); return g; });
  rum.add(krona);
  const FARGER = [VEMFARG.skall, VEMFARG.klibb].map((f) => new THREE.Color(f)), VIT = new THREE.Color('#fff6e2'), banden = [0, 1].map((i) => new Slang(12, 7, (n) => (n > 9 || n % 4 === 3 ? VIT : FARGER[i]), 0.045)), bandp = [0, 1].map(() => Array.from({ length: 12 }, () => new V()));
  rum.add(...banden.map((s) => s.g));
  const stol = new THREE.Group(), sits = new THREE.Group(), fjadern = SAKER.sak(stolsfjadern(), 0.04), [sx, sz] = spaken(1, 0), spak = new THREE.Group();
  sits.add(SAKER.sak(stolssitsen()));
  sits.position.y = STOLEN.sits;
  fjadern.position.y = 0.75;
  // Spaken pekar alltid in mot mitten av rummet, så den finns åt båda hållen.
  const spakar = [1, -1].map((s) => { const g = SAKER.sak(stolsspaken((sx - 1) * s, sz)); spak.add(g); return g; });
  stol.add(SAKER.sak(stolsfoten()), sits, fjadern, spak);
  rum.add(stol);
  // ---------- Garnet ----------
  // Det som bara är framme ibland ligger för sig, så att det inte kostar något när det är borta.
  const L2 = new Samling(0.075), ibland: THREE.Object3D[] = [];
  const SMA = 5, bollar = [...Array.from({ length: SMA }, (_, i) => L2.sak(garnboll(0.46, ['#f28aa6', '#f0b93f', '#5fc4ae'][i % 3], '#fff0d8', true), 0.045)), ...Array.from({ length: 4 }, (_, i) => L2.sak(garnboll(1.25, ['#e2577c', '#7a68c8', '#e58a3a'][i % 3], '#ffd8e2')))], vilken = new WeakMap<Boll, THREE.Object3D>();
  const nystan = L2.sak(garnboll(0.62, '#ff8f4a', '#ffd0a0'), 0.05), GARN = new THREE.Color('#ff8f4a'), GARN2 = new THREE.Color('#ffc08a'), TR = 90, KOPPEL = 9, traden = new Slang(TR, 6, (n) => (n % 2 ? GARN : GARN2), 0.035), tradp = Array.from({ length: TR }, () => new V());
  bollar.forEach((m) => { m.visible = false; m.rotation.order = 'YXZ'; rum.add(m); });
  rum.add(nystan, traden.g);
  // ---------- Pekaren, stjärnorna, snarkningen och pälsen som ryser ----------
  const ror = SAKER.sak(pekarroret()), kula = SAKER.sak(pekarkulan()), ljus = lasern(rum);
  ror.position.set(PEKAREN.x, 0, PEKAREN.z);
  kula.position.set(PEKAREN.x, 0.62, PEKAREN.z - 2.15);
  rum.add(ror, kula);
  const RAS = raseribilden(rum, SAKER, vy, q, figur);
  const stjarnor = Array.from({ length: 5 }, (_, i) => { const m = L2.sak(stjarna(0.5, i % 2 ? '#fff3b8' : '#ffd23f'), 0.05); rum.add(m); return m; }), zz = [0.7, 0.95, 1.25].map((s) => { const m = L2.sak(zat(s), 0.05); rum.add(m); return m; });
  const rysning = L2.sak([pa(ring(1.28, 0.3, RAND, P * 2, [7, 26]), 0, 0, 0), ...Array.from({ length: 14 }, (_, i) => { const v = (i / 14) * P * 2; return pa(piller(0.09, 0.5, '#c5cdea'), cos(v) * 1.55, sin(v) * 1.55, 0.1, [0.5, 0, v - P / 2]); })]);
  rum.add(rysning);
  // Den som är bakom honom syns i ett runt hål rakt igenom honom. Stolen och pekaren har samma titthål som väggarna.
  S.bygg(vy, (CHEFEN.z0 + CHEFEN.z1) / 2, CHEFEN.z0 - CHEFEN.z1, KATTSNITT);
  figur.genom(KATTSNITT);
  // Allt i rummet hör till gruppen, och är gömt tills dörren dit har gått upp.
  const { g: allt } = vy.bitar.pop()!;
  SAKER.bygg(vy, (CHEFEN.z0 + CHEFEN.z1) / 2, CHEFEN.z0 - CHEFEN.z1, VAGG);
  const { g: saker } = vy.bitar.pop()!;
  L2.bygg(vy, (CHEFEN.z0 + CHEFEN.z1) / 2, CHEFEN.z0 - CHEFEN.z1);
  const { g: losa } = vy.bitar.pop()!;
  rum.add(allt, saker, losa);
  ibland.push(...bollar, nystan, ...stjarnor, ...zz, rysning);
  // I slutet åker kameran förbi honom och in genom dörren. När varken han eller stolen syns ritas de inte.
  const rutor = [new THREE.Box3(), new THREE.Box3(), ...RAS.rutor], synfalt = new THREE.Frustum(), vyn = new THREE.Matrix4(), c0 = new V(), c1 = new V();
  kattrummet.forbi = (kam) => {
    rutor[0].set(c0.set(B.x - 3.1, 0, B.z - 4), c1.set(B.x + 4, 11, B.z + 5));
    rutor[1].set(c0.set(stol.position.x - 3.1, 0, stol.position.z - 3.1), c1.set(stol.position.x + 3.1, 12.5, stol.position.z + 3.1));
    synfalt.setFromProjectionMatrix(vyn.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse));
    const syns = rutor.some((r) => synfalt.intersectsBox(r));
    for (const m of [allt, saker, ...figur.slangar]) m.visible = syns;
    fritt.castShadow = syns || kam.position.z > -1030;
  };
  // ---------- Det som visar vad man ska göra ----------
  const skuggor = [tasskugga(rum), tasskugga(rum)], platser = TEJPEN.x.map((x, i) => new Tassplats(vy, i ? 'klibb' : 'skall', x, 0.08, TEJPEN.z)), nr = (r: number, vem: 'skall' | 'klibb', hur: 'hall' | 'klick') => { const g = new Ring(r, vem, hur); rum.add(g.g); return g; };
  const tassring = nr(2.1, 'klibb', 'hall'), andring = nr(0.95, 'klibb', 'hall'), nystring = nr(0.95, 'skall', 'klick'), magring = [nr(1.05, 'skall', 'klick'), nr(1.2, 'klibb', 'klick')], pekring = nr(1, 'skall', 'klick'), spakring = nr(1.05, 'klibb', 'hall'), bandring = [nr(1, 'skall', 'klick'), nr(1.1, 'klibb', 'klick')];
  for (const vem of ['skall', 'klibb'] as const) vy.grepp.set(vem === 'klibb' ? 'kattass' : 'ingen', () => ({ p: [B.tassar[T.sida].x, 0.9, B.tassar[T.sida].z + 1.2], r: 0.4, ut: 0.4 }));
  vy.grepp.set('stolspaken', () => { const [x, z] = L.spaken; return { p: [x, 1.35, z], r: 0.3, ut: 0.4 }; });
  vy.grepp.set('traden', () => ({ p: [G.ande.x, 0.8, G.ande.z], r: 0.1, ut: 0.2 }));
  const upp = new Visare('skall'), runt = new Visare('skall'), bettknapp = knappover(vy, 'skall', 0, 0, 0, 0.9), magknapp = (['skall', 'klibb'] as const).map((v) => knappover(vy, v, 0, 0, 0, 0.8)), bandknapp = (['skall', 'klibb'] as const).map((v) => knappover(vy, v, 0, 0, 0, 0.8)), pekknapp = knappover(vy, 'skall', PEKAREN.x, 2.6, PEKAREN.z + 1.2, 0.8);
  rum.add(upp.g, runt.g);
  // Kronan som den ser ut på Kådas huvud, och glansen runt den.
  const liten_krona = hundkronan(), sken = glans('#ffca45', 0.9, 0);
  liten_krona.visible = false;
  rum.add(sken);
  const G_ = kattglans(rum);

  const tass = [new V(-3, 4, -1026), new V(3, 4, -1026)], tvinkel = [new V(), new V()], gang = { fas: 0, x: B.x, z: B.z }, min_: Min = { blund: 1, arg: 0, gap: 0, glad: 0, yr: 0, pupill: 0.5 };
  const drag_ = [0, 0], bollsyn = bollar.map(() => 0);
  const forr = tradp.map(() => new V());
  const bandbyte = bandp.map((p) => ({ form: -1, tid: 1, forr: p.map(() => new V()) }));
  let pekare = 1, ruskfas = 0, ruskar_ = 0, nystansyn = 0, nyststor = 1, omlagd = 1;
  const svansen: V3[] = Array.from({ length: 6 }, () => [0, 0, 0]);
  let inne = 0, dorrslag = 0, vaggoppen = 0, slag = 9, senast: 0 | 1 = 0, kronlut = 0, krontilt = 0, ryck = 9, spand = 0, ute = 0, forst = true, traff = 9, stral = 0, glad = 0;
  const ettan = (i: 0 | 1, x: number, y: number, z: number, fart: number, dt: number) => tass[i].lerp(a.set(x, y, z), fart > 50 ? 1 : min(1, fart * dt));
  const luta = (i: 0 | 1, x: number, y: number, z: number, dt: number) => tvinkel[i].lerp(b.set(x, y, z), min(1, dt * 12));
  const lokalt = (o: THREE.Object3D, x: number, y: number, z: number, ut: THREE.Vector3) => o.localToWorld(ut.set(x, y, z));

  return {
    handelse(sc, h) {
      const typ = h.typ.slice(7);
      if (typ === 'kattsmack' || typ === 'kattfast') { sc.stot(typ === 'kattfast' ? 0.5 : 0.75); slag = 0; sc.varld?.puff(h.x, 0.3, h.z + 1, '#f4e2c4', 9, 4); G_.damm(h.x, h.z, typ === 'kattfast' ? 3.2 : 4); }
      if (typ === 'kattduns') G_.damm(B.x, B.z, 9, 0.9), sc.stot(1.3), figur.dallra(3.4), sc.varld?.puff(h.x, 0.3, h.z + 3, '#f4e2c4', 14, 6);
      if (typ === 'kattvral') sc.stot(1.1), figur.dallra(3.2);
      if (typ === 'kattstamp') (slag = 0), sc.stot(1.35), figur.dallra(3), [-1, 1].forEach((s) => G_.damm(h.x + s * 2.4, B.y > 1 ? CHEFEN.z0 - 28 : h.z - 0.6, 5.5)), sc.varld?.puff(h.x, 0.3, h.z + 1.5, '#f4e2c4', 10, 5);
      if (typ === 'hyllan') sc.stot(1.1), G_.damm(h.x, h.z, 7.5, 0.95), [-2.4, 0, 2.4].forEach((x) => sc.varld?.puff(h.x + x, 0.4, h.z + 2.3, '#f4e2c4', 7, 4.5)), sc.varld?.puff(h.x, 1.2, h.z, '#fff8ea', 8, 5);
      if (typ === 'kattfnyser' || typ === 'kattmorrar') RAS.ryk(4 + (h.nr ?? 0) * 2);
      if (typ === 'garnduns') sc.varld?.puff(h.x, h.y, h.z, '#ffd0a0', h.nr ? 9 : 4, 3);
      if (typ === 'kattvalter') figur.dallra(2), G_.damm(B.x, B.z + 2, 7);
      if (typ === 'kattrygg') G_.damm(B.x, B.z, 10, 0.95), sc.stot(0.9), figur.dallra(3), sc.varld?.puff(B.x, 0.3, B.z + 5, '#f4e2c4', 12, 5);
      if (typ === 'kattstuds' || typ === 'kattmage') figur.dallra(2.4);
      if (typ === 'kattplopp') figur.dallra(1.1);
      if (typ === 'kattbett' || typ === 'kronryck') (ryck = 0), figur.dallra(1.4), sc.varld?.puff(h.x, h.y + 0.6, h.z + 0.6, '#ffe28a', 9, 3.4);
      if (typ === 'kattyr' || typ === 'katthaka') G_.damm(B.x, B.z + 1, 7), figur.dallra(2.6), sc.stot(0.7), sc.varld?.puff(h.x, 0.3, h.z + 2, '#f4e2c4', 10, 5);
      if (typ === 'kattistolen') G_.damm(B.stol.x, B.stol.z, 5.5), figur.dallra(2.6), sc.stot(0.4);
      if (typ === 'spannet') (ryck = 0), (stral = 1), sc.stot(0.4), G_.stjarnor(krona.position.x, krona.position.y + 0.6, krona.position.z + 1.6, 14, 6), sc.varld?.puff(h.x, h.y, h.z + 4, '#ffe28a', 12, 4);
      if (typ === 'kattknuff') sc.varld?.puff(h.x, h.y, h.z, '#fff3e0', 6, 3);
      if (typ === 'kronan') (stral = 1), G_.stjarnor(krona.position.x, krona.position.y + 0.6, krona.position.z + 1.6, 26, 8), sc.stot(0.6), sc.varld?.puff(h.x, h.y + 2, h.z, '#ffe28a', 18, 6);
      if (typ === 'kronanpa') (traff = 0), G_.stjarnor(h.x, h.y + 1.3, h.z - 0.6, 12, 4.8, 0.62), G_.damm(h.x, h.z, 2.4, 0.6), sc.varld?.puff(h.x, h.y + 0.4, h.z, '#ffe28a', 14, 3.4);
      if (typ === 'garnvarv') sc.varld?.puff(h.x, h.y, h.z, '#ffd0a0', 4, 2);
    },
    rita(bild, t, dt) {
      const oppen = k.final.oppen || HH.some((h) => h.z < CHEFEN.z0);
      rum.visible = oppen && nara(vy, CHEFEN.z0 + 6, CHEFEN.z1, 60, 80);
      dorr.visible = rum.visible;
      if (!rum.visible) return void ((forst = true), (forstaVaggen.borta = 0), (VAGG.iris.value.w = gavelsnitt.tapet.iris.value.w = gavelsnitt.karm.iris.value.w = 0));
      const FO = bild.hundar.map((h) => h.f), D = q.del, lage = B.lage, bada = HH.every((h) => h.z < CHEFEN.z0 - 1.5);
      if (forst) inne = +(D > 0 || bada);
      // ---------- Rummet: ljuset blir varmt, och den första dörren fälls helt åt sidan ----------
      inne = mot(inne, +(D > 0 || HH[0].z < CHEFEN.z0 - 1 || HH[1].z < CHEFEN.z0 - 1), 1.8, dt);
      dorrslag = forst ? +(D > 0 || bada) : mot(dorrslag, +(D > 0 || bada), 3, dt);
      if (dorrslag > 0.01) (forsta.rotation.y += dorrslag * (3 - forsta.rotation.y)), (forsta.visible = dorrslag < 0.9);
      // Kameran står i dörröppningen eller strax utanför, och där skulle karmen och väggen skymma. När båda är på väg in tunnas de ut från mitten, tills hela väggen är borta.
      vaggoppen = forst ? +(D > 0 || bada) : mot(vaggoppen, +(D > 0 || HH.every((h) => h.z < CHEFEN.z0 + 0.6)), 1.7, dt);
      for (const q of [gavelsnitt.tapet, gavelsnitt.karm]) q.iris.value.set((HH[0].x + HH[1].x) / 2, 2, CHEFEN.z0 - 3, vaggoppen * vaggoppen * 24);
      forstaVaggen.borta = vaggoppen;
      if (vaggoppen > 0.99) forstaVaggen.nu!.visible = forstaVaggen.bocker!.visible = forstaVaggen.lampor!.visible = false;
      // Springan lyser bara så länge dörren är stängd.
      if (dorrslag > 0.01) forstaSpringa.visible = false;
      if (inne > 0.01) {
        const fog = bild.scen.fog as THREE.Fog;
        ladan.value.w *= 1 - inne;
        fog.color.lerp(farg.set('#8a5a4a'), inne);
        (bild.scen.background as THREE.Color).copy(fog.color);
        dimma.farg.value.copy(fog.color);
        bild.luft.color.lerp(farg.set('#fff0da'), inne);
        bild.luft.groundColor.lerp(farg.set('#a07a72'), inne);
        bild.luft.intensity += (1.42 - bild.luft.intensity) * inne;
        bild.sol.color.lerp(farg.set('#ffe2b4'), inne);
        bild.sol.intensity += (1.75 - bild.sol.intensity) * inne;
        // För varje lampa som slocknar blir det mörkare och kallare. Till sist är det nästan bara månen som lyser.
        const mork = RAS.mork * inne;
        fog.color.lerp(farg.set('#2b2446'), 0.85 * mork);
        bild.luft.color.lerp(farg.set('#b3aef2'), 0.8 * mork);
        bild.luft.groundColor.lerp(farg.set('#52487a'), 0.75 * mork);
        bild.luft.intensity -= 0.42 * mork;
        bild.sol.color.lerp(farg.set('#cdd6ff'), 0.75 * mork);
        bild.sol.intensity -= 0.7 * mork;
        // När kronan är av blir hela rummet varmare och ljusare.
        glad = forst ? +(D >= 4) : mot(glad, +(D >= 4), 0.9, dt);
        fog.color.lerp(farg.set('#b87a55'), glad * 0.6);
        bild.luft.color.lerp(farg.set('#fff4d2'), glad * 0.7);
        bild.luft.intensity += 0.16 * glad;
      }
      RAS.rita(t, dt, forst);
      golv.u.styrka.value = 0.75 + 0.05 * sin(t * 1.3);
      golv.u.fot.value.set(sin(t * 0.7) * 2.2, 2 - cos(t * 0.5) * 1.3, 0);
      const lucka = D === 4 ? mjuk(q.sedan, INST.kontor.katten.slut.oppnar - 0.75, INST.kontor.katten.slut.oppnar) * GLANT : 0, slut_ = film.nu as { t?: number } | null, sl = D === 5 ? slut_?.t ?? 0 : 0;
      if (D < 5) (dorr.rotation.y = lucka), (golv.u.oppen.value = lucka * 4);

      // Den som han skymmer syns i ett runt hål genom honom. Det öppnas först när han verkligen är i vägen, och aldrig när de studsar på magen.
      const pamagen = D === 2 && (G.lage === 'mage' || G.lage === 'biten');
      for (const n of [0, 1] as const) {
        const w = KATTSNITT.hal[n], h = HH[n];
        w.set(h.x, h.y + 0.55, h.z, forst ? 0 : mot(w.w, D < 4 && !pamagen && figur.skymmer(a.set(h.x, h.y + 0.55, h.z), bild.kam.position) ? HALET[+(n === stor)] : 0, 7, dt));
      }
      const hal = VAGG.iris.value;
      // Böckerna och hyllorna framför dörren tunnas ut tillsammans med väggen.
      if (vaggoppen > 0) hal.copy(gavelsnitt.karm.iris.value), (hal.w *= +(vaggoppen < 0.99));

      // ---------- Hur han sitter och ser ut ----------
      slag += dt; ryck += dt; traff += dt;
      const vralar = lage === 'vralar', uppat = vralar && q.ras.t < INST.kontor.katten.raseri.stampar - 0.1, ilsk = q.vrede, s = vralar ? (B.y > 1 ? (uppat ? STALLNING.vralsitter : STALLNING.sitter) : uppat ? STALLNING.vralar : STALLNING.star) : D === 2 && G.lage === 'trad' ? STALLNING.hukar : LAGET[lage], tid = B.tid, mage = lage === 'rygg', pust = 0.5 - 0.5 * cos(G.andas * 2 * P), yr = lage === 'yr' || lage === 'snurrar' || lage === 'glider';
      figur.g.position.set(B.x, B.y, B.z);
      figur.g.rotation.y = B.vinkel;
      const vickar = lage === 'siktar' ? sin(t * 17) * 0.34 : 0, ruskar = lage === 'ruskar' ? 0.5 * exp(-tid * 1.2) : T.lage === 'biten' && D === 1 ? 0.4 : 0.13 * q.ras.vral;
      // Skakningen är en enda lång våg, så att huvudet aldrig hoppar när den börjar, slutar eller byter styrka.
      ruskfas += dt * 23;
      ruskar_ = mot(ruskar_, ruskar, 16, dt);
      const rusk = sin(ruskfas) * ruskar_;
      const gunga = yr && lage !== 'snurrar' ? sin(t * 2.2) * 0.05 : lage === 'valter' ? sin(min(1, tid / 1.05) * P) * 0.5 : T.lage === 'fast' && D === 1 ? sin(t * 19) * 0.02 : 0;
      figur.stall(s, dt, lage === 'hoppar' || lage === 'sprang' ? 11 : lage === 'valter' ? 5 : lage === 'suckar' ? 3 : vralar && !uppat ? 13 : 6.5, {
        titta: lage === 'sover' || yr || mage ? null : B.blick, nick: lage === 'sover' ? 0.42 + sin(t * 1.3) * 0.05 : yr ? 0.1 : mage ? 0.42 : lage === 'suckar' ? -0.35 * exp(-tid) : vralar ? -0.2 + 0.32 * q.ras.vral : 0,
        skak: rusk, vicka: vickar, gunga, luta: yr ? sin(t * 2.2) * 0.12 : lage === 'suckar' ? 0.12 : 0, hojd: mage ? 0.2 * pust : (lage === 'sover' ? 0.03 : 0.012) * sin(t * 1.3),
      });
      Object.assign(min_, { blund: 0, arg: 0.45, gap: 0, glad: 0, yr: 0, pupill: 0.45 });
      if (vralar) Object.assign(min_, { arg: 1.3, pupill: 0.1, gap: 0.25 + 2.1 * q.ras.vral });
      else       if (lage === 'sover') Object.assign(min_, { blund: 1, arg: 0.15, gap: 0.1 + 0.12 * max(0, sin(t * 1.3)) });
      else if (lage === 'vaknar') Object.assign(min_, { blund: tid < 0.5 ? 1 : tid < 1.5 ? 0.55 : 0, gap: tid > 0.35 && tid < 1.35 ? 1 : 0, arg: tid > 1.5 ? 0.8 : 0 });
      else if (D === 1) {
        const l = T.lage;
        if (l === 'lurar') Object.assign(min_, { pupill: 0.9, arg: 0.35 });
        if (l === 'laser') Object.assign(min_, { pupill: 1, arg: 0.75 });
        if (l === 'slar') Object.assign(min_, { pupill: 1, arg: 1, gap: 0.5 });
        if (l === 'fast') Object.assign(min_, { pupill: 0.15, arg: -0.45, gap: 0.35 + 0.25 * sin(t * 6) });
        if (l === 'biten') Object.assign(min_, { pupill: 0.1, arg: -0.8, gap: 1 });
      } else if (D === 2) {
        if (mage) Object.assign(min_, G.lage === 'biten' ? { arg: -0.8, gap: 1, pupill: 0.1 } : { glad: G.niva ? 1 : 0, arg: -0.4, gap: G.niva ? 0.45 + 0.3 * pust : 0.15 });
        else if (lage === 'valter') Object.assign(min_, { arg: -0.9, gap: 0.9, pupill: 0.1 });
        else if (G.lage === 'trad') Object.assign(min_, { arg: 0.35 - G.varv * 0.55, pupill: 0.8 });
        else Object.assign(min_, { arg: 0.5, gap: G.lage === 'rullar' ? 0.25 : 0, pupill: 0.7 });
      } else if (D === 3) {
        if (lage === 'jagar') Object.assign(min_, { arg: 0.05, pupill: L.prick.pa ? 1 : 0.6 });
        if (lage === 'siktar' || lage === 'sprang') Object.assign(min_, { arg: 0.3, pupill: 1, gap: lage === 'sprang' ? 0.5 : 0 });
        if (lage === 'istolen') Object.assign(min_, { arg: -0.3, pupill: 0.3 });
        if (yr) Object.assign(min_, { arg: -0.5, yr: 1, gap: lage === 'yr' ? 0.3 : 0.9 });
        if (lage === 'ruskar') Object.assign(min_, { arg: 0.7 });
      } else if (D >= 4) Object.assign(min_, { arg: -0.7, blund: q.sedan < 1.4 ? 0.8 : 0, glad: q.sedan > 1.6 ? 1 : 0, gap: q.sedan < 1.3 ? 0.55 * mjuk(q.sedan, 0, 0.3) : 0.12 });
      // För varje omgång är han argare, utom när han är yr, nöjd eller skrämd.
      if (!vralar && ilsk > 0 && min_.arg > 0 && !min_.yr && !min_.glad) min_.arg = min(1.3, min_.arg + 0.32 * ilsk);
      figur.g.worldToLocal(a.set(...B.blick));
      figur.visa(min_, t, dt, { x: klam(a.x / 9, -1, 1), y: klam((a.y - 7) / 12, -1, 0.4) });
      if (lage === 'sover' || lage === 'suckar') { if (sin(t * 1.3) > 0.995) figur.dallra(0.12); }

      // ---------- Tassarna ----------
      const steg = hypot(B.x - gang.x, B.z - gang.z);
      gang.fas += min(0.5, steg) * 0.62;
      (gang.x = B.x), (gang.z = B.z);
      for (const i of [0, 1] as const) {
        const sida = i ? 1 : -1;
        figur.vilar(i, c);
        // Går han lyfter tassarna i tur och ordning.
        const f = gang.fas * P + i * P, gar = lage === 'jagar' ? klam(steg / dt / 3) : 0;
        c.y += max(0, sin(f)) * 1.1 * gar;
        c.z += cos(f) * 0.9 * gar;
        if (lage === 'snurrar') c.y += sin(t * 11 + i) * 0.5;
        let fart = vralar && !uppat ? 26 : lage === 'sprang' || lage === 'hoppar' || lage === 'snurrar' ? 20 : 9;
        luta(i, lage === 'sitter' || lage === 'vaknar' || lage === 'sover' || lage === 'istolen' ? 0.55 : mage ? -1.1 : 0, B.vinkel + (mage ? 0 : -sida * 0.12), mage ? -sida * 0.9 : 0, dt);
        if (D === 1 && T.lage !== 'vilar' && T.lage !== 'lyfter') {
          if (T.lage === 'lurar' && abs(T.skugga.x) > 0.7) senast = T.skugga.x < 0 ? 0 : 1;
          const min__ = T.lage === 'lurar' ? senast : T.sida;
          if (i === min__) {
            const g = T.skugga, nere = T.nere;
            c.set(g.x, 0.92, g.z);
            if (T.lage === 'lurar') (c.y = 6.4 - T.nara * 1.4 + sin(t * 7) * 0.12), (fart = 9), luta(i, -0.35, 0, 0, dt);
            else if (T.lage === 'laser') (c.y = 5 + 1.6 * mjuk(T.t, 0, 0.35)), (fart = 16), luta(i, -0.6, 0, 0, dt);
            else if (T.lage === 'slar') (c.y = blanda(6.6, 0.92, klam((T.t / 0.13) ** 2))), (fart = 99), luta(i, 0, 0, 0, dt * 4);
            else {
              fart = 99;
              luta(i, 0, 0, 0, dt * 4);
              // Han sliter i den, men tejpen håller.
              if (T.lage === 'fast') { const v = T.hallen ? 0.35 : 1 - klam(T.kvar / 2.4) * 0.5; c.y += 0.1 + abs(sin(t * 12)) * 0.16 * v; c.x += sin(t * 23) * 0.06 * v; }
            }
            if (nere) c.y += darr(slag, 26, 7) * 0.12;
          }
        }
        if (D === 2 && !mage && G.tramp.lage !== 'vilar' && i === G.tramp.sida) {
          const m = G.tramp;
          c.set(m.x, m.lage === 'nere' ? 0.92 : m.lage === 'laser' ? 4.6 : 4.4, m.z);
          fart = m.lage === 'nere' ? 34 : 10;
        }
        if (D === 3 && L.slar > 0 && i === (L.prick.x < B.x ? 0 : 1)) c.set(B.tassar[i].x, 0.92 + 3 * mjuk(0.35 - L.slar, 0.1, 0.35), B.tassar[i].z), (fart = 30);
        if (D >= 4 && i === 0) {
          // Vänster tass sträcks bakåt och puttar upp dörren.
          const u = mjuk(q.sedan, INST.kontor.katten.slut.oppnar - 1.5, INST.kontor.katten.slut.oppnar - 0.6);
          if (u > 0 || D === 5) {
            a.set(2.7, 6.2, UTGANG.z + 1.9 - 3.2 * mjuk(sl, 0.1, 1.1));
            // Sedan svingar han tillbaka den i en båge runt magen, annars går armen rakt igenom honom när kameran åker förbi.
            const n = mjuk(sl, 1.0, 1.8);
            if (D < 5) c.lerp(a, u);
            else figur.g.localToWorld(b.set(-7, 8.4, 1)), c.multiplyScalar(n * n).addScaledVector(b, 2 * n * (1 - n)).addScaledVector(a, (1 - n) * (1 - n));
            fart = 14;
            luta(i, -1.2 * (1 - n), blanda(P, B.vinkel, n), 0, dt);
          }
        }
        ettan(i, c.x, c.y, c.z, forst ? 99 : fart, dt);
        figur.tassar[i].position.copy(tass[i]);
        figur.tassar[i].rotation.set(tvinkel[i].x, tvinkel[i].y, tvinkel[i].z);
        const plask = T.nere && D === 1 && i === T.sida ? 1 + darr(slag, 24, 8) * 0.16 : 1;
        figur.tassar[i].scale.set(plask, 2 - plask, plask);
      }

      // ---------- Svansen ----------
      {
        const ner = (x: number, y: number, z: number) => { a.set(x, y, z); figur.g.localToWorld(a); return a; }, vaj = sin(t * (lage === 'siktar' ? 6 : 1.4)), pk: V3[] = [];
        const lag = (...p: V3[]) => p.forEach((r) => { ner(...r); pk.push([a.x, max(0.42, a.y), a.z]); });
        if (D === 2 && !mage && lage !== 'hoppar' && lage !== 'valter') {
          // Är han nöjd viftar han med den i luften, och då går det att springa under.
          const v = G.svans, ux = sin(v), uz = -cos(v), z0 = B.z - 4, res = mjuk(G.svansupp) * 1.25;
          pk.push([0, 1.6, B.z - 2.4]);
          for (let n = 0; n < 5; n++) { const l = 7.2 * (n / 4) * cos(res), y = 7.2 * (n / 4) * sin(res), bo = sin((n / 4) * P) * -v * 0.7 + res * sin(t * 5) * 0.12 * n; pk.push([ux * l + cos(v) * bo, 0.44 + y, z0 + uz * l]); }
        } else if (lage === 'sover' || lage === 'vaknar' || lage === 'sitter' || lage === 'istolen' || lage === 'snurrar') lag([2.4, 0.9, -1], [5, 0.2, 0.6], [6, -0.8, 2.4], [5.4, -1.5, 4.2], [4.6 + vaj * 0.4, -1.5, 5.4], [4.2 + vaj * 0.9, -0.6, 6.4]);
        else if (mage) lag([0, 0.5, 3.2], [2.2, 0.44, 5], [4.4, 0.44, 5.6], [6, 0.5, 5], [7.2, 0.9 + vaj * 0.3, 4.2], [8, 1.8 + vaj * 0.7, 3.6]);
        else if (lage === 'yr' || lage === 'glider') lag([0, 1.6, -4.4], [0.8, 0.6, -6], [2.2, 0.44, -7], [3.8, 0.44, -7], [5.2, 0.44, -6.4], [6.4, 0.6 + vaj * 0.3, -5.6]);
        else lag([0, 2.2, -4], [vaj * 0.5, 3.6, -5.8], [vaj * 1.1, 5.6, -6.8], [vaj * 1.8, 7.6, -6.8], [vaj * 2.6, 9.2, -6], [vaj * 3.2, 9.8, -4.9]);
        const m = forst ? 1 : D === 2 && !mage ? min(1, dt * 26) : min(1, dt * 9);
        svansen.forEach((r, n) => r.forEach((_, j) => (r[j] += (pk[n][j] - r[j]) * m)));
        figur.lederna(svansen);
      }
      // Pälsen som ryser rullar ner längs armen mot den lilla.
      rysning.visible = D === 1 && T.arm.pa && T.arm.rysning > 0;
      if (rysning.visible) { const p = langs(T.vag, T.arm.rysning), p2 = langs(T.vag, T.arm.rysning + 0.3); rysning.position.set(p.x, p.y - 0.95, p.z); rysning.lookAt(p2.x, p2.y - 0.95, p2.z); rysning.scale.setScalar(1 + 0.08 * sin(t * 40)); }

      // ---------- Kronan och banden ----------
      kronlut = mot(kronlut, [0.03, 0.26, -0.36, 0][min(3, B.krona)], 4, dt);
      krontilt = mot(krontilt, [0, 0.05, 0.14, 0][min(3, B.krona)], 4, dt);
      if (B.krona < 3) {
        figur.hjassa.updateWorldMatrix(true, false);
        figur.hjassa.matrixWorld.decompose(krona.position, krona.quaternion, a);
        krona.quaternion.multiply(q0.setFromEuler(e0.set(krontilt + darr(ryck, 15, 4) * 0.12, 0, kronlut + gung(ryck, 13, 3.4) * 0.3)));
        krona.position.addScaledVector(c.set(0, 1, 0).applyQuaternion(krona.quaternion), 0.08 + abs(gung(ryck, 9, 3)) * 0.5);
        krona.scale.setScalar(1);
        ute = 0;
      } else {
        // Den flyger högt upp, snurrar och kommer ner på den storas huvud, i precis rätt storlek.
        const L_ = INST.kontor.katten.slut.landar, f = D > 4 ? 1 : klam(q.sedan / L_), H = FO[stor].huvud;
        if (!liten_krona.parent) H.add(liten_krona);
        H.updateWorldMatrix(true, false);
        H.localToWorld(b.set(0, KRONPLATS.y, KRONPLATS.z));
        if (!ute) (ute = 1), start.copy(krona.position);
        krona.position.set(blanda(start.x, b.x, mjuk(f)), blanda(start.y, b.y, f * f) + sin(f ** 0.7 * P) * 5.2, blanda(start.z, b.z, mjuk(f)) + sin(f * P) * 1.8);
        krona.rotation.set(f * P * 4, f * 3, 0.36 * (1 - f));
        krona.scale.setScalar(blanda(1, KRONPLATS.s / KRONA, mjuk(f, 0.25, 0.95)));
        krona.visible = f < 1;
        liten_krona.visible = f >= 1;
        liten_krona.position.set(0, KRONPLATS.y + abs(gung(traff, 14, 5)) * 0.16, KRONPLATS.z);
        liten_krona.rotation.set(KRONPLATS.fram, 0, KRONPLATS.sned + gung(traff, 17, 4.5) * 0.25);
        liten_krona.scale.setScalar(KRONPLATS.s * (1 + darr(traff, 22, 7) * 0.12));
      }
      if (B.krona < 3) (krona.visible = true), (liten_krona.visible = false);
      sken.position.copy(krona.position);
      (sken.material as THREE.ShaderMaterial).uniforms.styrka.value = D >= 4 ? 0.7 * exp(-max(0, q.sedan - 2)) : 0;
      sken.visible = D === 4;
      // Strålarna står bakom kronan: ett ögonblick för varje spänne, hela vägen genom luften, och en stund till på den storas huvud. Sedan lyser de i springan när dörren går upp.
      stral = mot(stral, 0, 1.5, dt);
      const fore = G_.u.styrka.value;
      const pahuvudet = D === 4 && B.krona >= 3 && q.sedan >= INST.kontor.katten.slut.landar, vid = lucka > 0 || D === 5, i_luften = D === 4 && B.krona >= 3 && !pahuvudet;
      if (vid) G_.stralar.position.set(UTGANG.b / 2 - 0.5, 4.6, UTGANG.z + 0.5), (G_.u.bak.value = -3.5), (G_.u.r.value = 11), (G_.u.styrka.value = 0.8 * mjuk(lucka, 0, GLANT) * +(D === 4) + 0.8 * +(D === 5) * (1 - mjuk(sl, 0.4, 1.6)));
      else {
        // I luften ligger de bakom hela katten, och först när kronan har lämnat honom följer de med fram. Däremellan är de svaga, för då går ytan genom honom.
        const fram = i_luften ? mjuk(q.sedan / INST.kontor.katten.slut.landar, 0.5, 0.95) : 0;
        if (pahuvudet) G_.stralar.position.copy(b); else G_.stralar.position.copy(krona.position);
        G_.u.bak.value = pahuvudet ? 0.8 : D === 4 ? blanda(10, 0.8, fram) : 4.5;
        G_.u.r.value = pahuvudet ? 4.5 : blanda(D === 4 ? 12 : 9, 4.5, fram);
        G_.u.styrka.value = i_luften ? 0.9 * (1 - 0.8 * sin(fram * P)) : pahuvudet ? 0.9 * (1 - mjuk(q.sedan, INST.kontor.katten.slut.landar + 0.3, INST.kontor.katten.slut.landar + 1.7)) : 0.9 * stral;
      }
      // De flammar upp på några bilder, aldrig på en enda.
      G_.u.styrka.value = min(G_.u.styrka.value, fore + dt * 7);
      G_.rita(t, dt);
      spannen.forEach((g, i) => (g.rotation.x = B.krona > i ? 1.1 : 0));
      banden.forEach((band, i) => {
        const s_ = i ? 1 : -1, p = bandp[i], los = B.krona > i, H = figur.huvud;
        band.g.visible = B.krona < 3;
        if (!band.g.visible) return void (bandbyte[i].form = -1);
        krona.localToWorld(a.set(s_ * 1.5, 0.15, 0.9));
        const vid = L.lage === 'yr' || L.lage === 'glider';
        let pts: V3[];
        const form = vid && D === 3 ? 2 : +los;
        if (form !== 2) drag_[i] = 0;
        if (vid && D === 3) {
          const hi = i ? stor : liten, h = HH[hi], drar = L.lage === 'yr' && L.vidBandet(h, hi), [bx, bz] = YR.band[i], m = vy.munnar[hi], g = mjuk(tid, 0, 0.4);
          c.set(blanda(a.x, bx, g), blanda(a.y, 0.12, g), blanda(a.z, bz, g));
          drag_[i] = raknar(drag_[i], drar, dt, 0.14);
          c.lerp(m, mjuk(drag_[i]));
          pts = [a.toArray() as V3, [blanda(a.x, c.x, 0.25) + s_ * 0.3, blanda(a.y, c.y, 0.3) + 0.2, blanda(a.z, c.z, 0.3)], [blanda(a.x, c.x, 0.6) + s_ * 0.35, blanda(a.y, c.y, drar ? 0.6 : 0.85), blanda(a.z, c.z, 0.62)], c.toArray() as V3];
        } else if (los) {
          const sv = sin(t * 2.1 + i) * 0.16 + gung(ryck, 11, 2.5) * 0.7 * s_;
          pts = [a.toArray() as V3, [a.x + s_ * 1.05, a.y - 0.5, a.z + 0.25], [a.x + s_ * 1.6 + sv * 0.4, a.y - 1.8, a.z + 0.5], [a.x + s_ * 1.5 + sv, a.y - 3.4, a.z + 0.7]];
        } else pts = [a.toArray() as V3, ...([[s_ * 2.72, 1.15, 1.0], [s_ * 3.18, -0.75, 1.05], [s_ * 2.15, -2.2, 1.55], [0, -2.62, 1.85]] as V3[]).map((r): V3 => lokalt(H, ...r, b).toArray() as V3)];
        const kurva = new THREE.CatmullRomCurve3(pts.map((r) => new V(...r)));
        // Byter bandet läge, som när det går upp eller när katten reser sig, glider det dit från där det hängde.
        const by = bandbyte[i];
        if (by.form !== form) (by.tid = by.form < 0 ? 1 : 0), p.forEach((r, n) => by.forr[n].copy(r)), (by.form = form);
        by.tid = min(1, by.tid + dt / 0.28);
        p.forEach((r, n) => { kurva.getPoint(n / 11, r); if (by.tid < 1) r.lerpVectors(by.forr[n], a.copy(r), mjuk(by.tid)); });
        band.satt(p, () => 0.17);
      });

      // ---------- Stolen ----------
      const st = B.stol, S_ = vy.v.hundar[stor], drag = S_.fast === 'stolspaken';
      stol.position.set(st.x, 0, st.z);
      sits.rotation.y = st.vinkel;
      spand = mot(spand, st.spand, 14, dt);
      fjadern.scale.set(1 + spand * 0.12, 0.95 - spand * 0.42, 1 + spand * 0.12);
      fjadern.rotation.y = -spand * 7 + (st.spand > 0.95 ? sin(t * 34) * 0.05 : 0);
      sits.position.y = STOLEN.sits - spand * 0.12 + (B.lage === 'istolen' ? darr(tid, 16, 5) * -0.25 : 0);
      spakar.forEach((g, i) => { g.visible = D === 3 && (st.x >= 0) === !i; const [x, z] = L.spaken; g.position.set(x - st.x, 1.4 - (drag ? 0.12 : 0), z - st.z); g.rotation.x = (drag ? 0.2 : 0) + (st.spand > 0.95 && lage === 'istolen' ? sin(t * 30) * 0.06 : 0); });

      // ---------- Garnet ----------
      const inuti = new Set<THREE.Object3D>();
      let ns = 0, nb = 0;
      const upptagna = new Set(G.bollar.map((o) => vilken.get(o)));
      for (const o of G.bollar) {
        let m = vilken.get(o);
        while (!m) { const kand = o.r > 1 ? bollar[SMA + (nb++ % 4)] : bollar[ns++ % SMA]; if (!upptagna.has(kand) || ns + nb > 12) (m = kand), vilken.set(o, kand), upptagna.add(kand); }
        inuti.add(m);
        m.position.set(o.x, o.r, o.z);
        m.rotation.set(o.rullat, Math.atan2(o.vx, o.vz), 0);
      }
      // De växer fram ur hans tass och krymper bort där de stannar.
      bollar.forEach((m, i) => { bollsyn[i] = raknar(bollsyn[i], inuti.has(m), dt, 0.25, 0.16); m.visible = bollsyn[i] > 0.02; m.scale.setScalar(max(0.01, vaxer(bollsyn[i]))); });
      const tradar = D === 2 && G.framme && (G.lage === 'trad' || G.lage === 'valter' || G.lage === 'mage' || G.lage === 'biten');
      const nyss = !nystan.visible;
      nystansyn = raknar(nystansyn, tradar && G.lage === 'trad', dt, 0.2, 0.18);
      nystan.visible = nystansyn > 0.02;
      traden.g.visible = tradar;
      if (!tradar) nystan.scale.setScalar(max(0.01, mjuk(nystansyn)));
      if (tradar) {
        const M = vy.munnar[liten], Ms = vy.munnar[stor], spring = G.lage === 'trad';
        // Han har den lösa tråden i munnen, och nystanet studsar efter honom. Då syns det att det är en hund som springer.
        const lh = HH[liten], bakom = G.bar && spring;
        if (bakom) nystan.position.lerp(a.set(lh.x - sin(lh.vinkel) * 1.5, 0.46 + abs(sin(t * 11)) * 0.22 * klam(hypot(lh.vx, lh.vz) / 4), lh.z - cos(lh.vinkel) * 1.5), min(1, dt * 13)); else nystan.position.lerp(a.set(G.nystan.x, 0.6, G.nystan.z), nyss ? 1 : min(1, dt * 13));
        nyststor = mot(nyststor, bakom ? 0.74 : 1, 8, dt);
        nystan.scale.setScalar(max(0.01, nyststor * mjuk(nystansyn)));
        // När han välter läggs tråden om på en tredjedels sekund, från där den var.
        if (spring) omlagd = 0;
        else if (omlagd === 0 && !nyss) tradp.forEach((r, n) => forr[n].copy(r)), (omlagd = min(1, dt / 0.35));
        else omlagd = omlagd === 0 ? 1 : min(1, omlagd + dt / 0.35);
        nystan.rotation.set(-G.summa * 6, 0, G.summa * 3);
        const A = spring ? a.set(G.haller ? Ms.x : G.ande.x, G.haller ? Ms.y : 0.12, G.haller ? Ms.z : G.ande.z) : a.set(3, 0.2, B.z + 6), E = spring ? b.copy(nystan.position) : b.set(-3, 0.2, B.z + 6);
        const va = Math.atan2(A.x - B.x, A.z - B.z), vb = Math.atan2(E.x - B.x, E.z - B.z), kort = Math.atan2(sin(vb - va), cos(vb - va)), hel = kort + 2 * P * Math.round((G.summa - kort) / (2 * P)), ra = hypot(A.x - B.x, A.z - B.z), re = hypot(E.x - B.x, E.z - B.z);
        // Tråden går rakt tills den lilla har kommit en bit runt, och ligger sedan om magen i varv.
        const liggande = mage || lage === 'valter' || !spring, losa_ = lage === 'valter' ? 0.9 * (1 - mjuk(tid, 0, 0.4)) : 0, hela = sign(G.summa || 1) * 2 * P * Math.round(max(1, G.varv));
        if (liggande) figur.ordna();
        const lind = spring ? mjuk(abs(hel), 0.9, 2.2) : 1, R = 4.35, tot = spring ? hel : sign(G.summa || 1) * 2 * P * max(1, G.varv);
        tradp.forEach((r, n) => {
          if (bakom && n >= TR - KOPPEL) { const g = (n - TR + KOPPEL) / (KOPPEL - 1); r.lerpVectors(nystan.position, M, g); r.y -= sin(g * P) * 0.12; return; }
          const f = n / (TR - 1 - (bakom ? KOPPEL : 0)), v = va + tot * mjuk(f, 0.06, 0.94), u = mjuk(f, 0, 0.13) * (1 - mjuk(f, 0.87, 1)), rad = blanda(blanda(ra, re, f), R, u * lind);
          // Ligger han på rygg sitter varven runt magen och följer med när den dallrar. Trådens ändar är under honom.
          if (liggande) { figur.paPalsen(1.75 - f * 2.5, P + f * hela, 0.13 + losa_, r); r.y = max(0.1, r.y); return; }
          r.set(B.x + sin(v) * rad, blanda(blanda(A.y, E.y, f), 2 + f * 2 + sin(v * 2) * 0.12, u * lind), B.z + cos(v) * rad);
          if (lind < 1 && u > 0) { const rak = c.lerpVectors(A, E, f); r.lerp(rak, 1 - lind); }
        });
        if (!spring && omlagd < 1) tradp.forEach((r, n) => r.lerpVectors(forr[n], a.copy(r), mjuk(omlagd)));
        traden.satt(tradp, () => 0.095);
      }

      // ---------- Laserpekaren ----------
      const pr = L.prick, pay = L.paStolen ? STOLEN.sits + 0.12 : 0.1, lyser = D === 3 && pr.pa;
      ljus.skiva.visible = ljus.strale.visible = lyser;
      pekare = raknar(pekare, D < 5, dt, 0.2, 0.35);
      ror.visible = kula.visible = pekare > 0.02;
      ror.scale.setScalar(max(0.01, mjuk(pekare)));
      kula.scale.setScalar(max(0.01, mjuk(pekare)));
      if (lyser) {
        (ljus.skiva.material as THREE.ShaderMaterial).uniforms.t.value = t;
        ljus.skiva.position.set(pr.x, pay, pr.z);
        kula.lookAt(2 * kula.position.x - pr.x, 2 * kula.position.y - pay, 2 * kula.position.z - pr.z);
        ljus.strale.position.copy(kula.position);
        ljus.strale.lookAt(pr.x, pay, pr.z);
        ljus.strale.scale.set(1, 1, hypot(pr.x - kula.position.x, pr.z - kula.position.z));
      }

      // ---------- Det som visar vad man ska göra ----------
      const l1 = D === 1 ? T.lage : '', lockar = l1 === 'lurar' || l1 === 'vilar';
      skuggor[0].rita(T.skugga.x, T.skugga.z, D === 1 && !T.nere ? T.nara : 0, T.mot === liten ? 'skall' : 'klibb');
      skuggor[1].rita(G.tramp.x, G.tramp.z, D === 2 ? G.tramp.styrka : 0, 'klibb');
      platser.forEach((p, i) => { const vem = i ? stor : liten; p.rita(t, dt, lockar && (T.bett === 2 || T.mot === vem || (l1 === 'vilar' && (T.bett === 1) === !!i)), abs(HH[vem].x - TEJPEN.x[i]) < 2.4 && abs(HH[vem].z - TEJPEN.z) < 1.4); });
      const stk = HH[stor], sm = HH[liten], tp = B.tassar[T.sida], nara_ = (h: typeof stk, x: number, z: number, r: number) => hypot(h.x - x, h.z - z) < r;
      tassring.g.position.set(tp.x, 0.1, tp.z);
      tassring.rita(t, dt, { visa: l1 === 'fast', nara: nara_(stk, tp.x, tp.z, 4), haller: T.hallen });
      upp.g.position.set(tp.x, 3.6, tp.z);
      upp.rita(t, dt, l1 === 'fast' && T.hallen && !T.arm.pa);
      if (D === 1) bettknapp.g.position.set(sm.x + (T.sida ? 1.5 : -1.5), sm.y + 1, sm.z + 0.4);
      else bettknapp.g.position.set(sm.x - 1.5, sm.y + 0.9, sm.z + 0.3);
      bettknapp.rita(t, dt, (l1 === 'fast' && T.arm.pa) || (D === 2 && G.lage === 'mage' && G.niva === 3 && G.studs.flyger > 0 && !G.studs.bitit), T.vidSpannet || G.nar);
      const tr = D === 2 && G.lage === 'trad';
      andring.g.position.set(G.ande.x, 0.1, G.ande.z);
      andring.rita(t, dt, { visa: tr && !G.haller, nara: nara_(stk, G.ande.x, G.ande.z, 4) });
      nystring.g.position.set(G.nystan.x, 0.1, G.nystan.z);
      nystring.rita(t, dt, { visa: tr && !G.bar, nara: nara_(sm, G.nystan.x, G.nystan.z, 4) });
      const hall = sign(G.summa || 1), va_ = Math.atan2(sm.x - B.x, sm.z - B.z) + hall * 0.55;
      runt.g.position.set(B.x + sin(va_) * 7.6, 1.6, B.z + cos(va_) * 7.6);
      runt.rita(t, dt, tr && G.bar && G.haller && G.varv < 1.2, P);
      const studsa = D === 2 && G.lage === 'mage' && !G.studs.flyger, topp = 0.45 + 0.55 * pust;
      [liten, stor].forEach((hi, i) => {
        const h = HH[hi], uppe = h.y > 3.4;
        magring[i].g.position.set(uppe ? h.x : G.studs.sidor[i], (uppe ? h.y : 5) + 0.12, uppe ? h.z : B.z + 0.9);
        magring[i].g.scale.setScalar(1.75 - 0.75 * topp);
        magring[i].rita(t, dt, { visa: studsa, nara: uppe });
        magknapp[i].g.position.set(h.x + (h.x < HH[i ? liten : stor].x ? -1.5 : 1.5), h.y + (i ? 1.3 : 0.9), h.z + 0.3);
        magknapp[i].rita(t, dt, studsa && uppe && pust > 0.72, true);
        const [bx, bz] = YR.band[i], vid = D === 3 && L.lage === 'yr';
        bandring[i].g.position.set(bx, 0.1, bz);
        bandring[i].rita(t, dt, { visa: vid, nara: L.vidBandet(h, hi) });
        bandknapp[i].g.position.set(bx + (i ? 1.7 : -1.6), 1.5, bz + 0.4);
        bandknapp[i].rita(t, dt, vid, L.vidBandet(h, hi));
      });
      const lek = D === 3 && !q.ras.pa && ['lek', 'siktar', 'hoppar', 'istolen', 'av'].includes(L.lage), [px, pz] = L.spaken;
      pekring.g.position.set(PEKAREN.x + 1.6, 0.1, PEKAREN.z + 1.2);
      pekring.rita(t, dt, { visa: lek && !L.uppe, nara: nara_(sm, PEKAREN.x, PEKAREN.z, 5) });
      pekknapp.rita(t, dt, lek && !L.uppe, nara_(sm, PEKAREN.x, PEKAREN.z, 5));
      spakring.g.position.set(px, 0.1, pz);
      spakring.rita(t, dt, { visa: lek && L.lage !== 'istolen' && L.lage !== 'av', nara: nara_(stk, px, pz, 4), haller: drag, fyllt: st.spand });

      // ---------- Stjärnorna runt huvudet, och snarkningen ----------
      figur.huvud.getWorldPosition(b);
      stjarnor.forEach((m, i) => { const v = t * 2.6 + (i / 5) * P * 2, k_ = mot(m.scale.x, +yr, 7, dt); m.visible = k_ > 0.03; m.scale.setScalar(k_); m.position.set(b.x + sin(v) * 4.1, b.y + 3.1 + sin(t * 3 + i) * 0.25, b.z + cos(v) * 3.4); m.rotation.set(0, t * 2 + i, 0); });
      zz.forEach((m, i) => { const f = (t * 0.32 + i / 3) % 1; m.visible = lage === 'sover'; m.position.set(b.x + 2.6 + f * 2.4 + sin(t + i) * 0.2, b.y + 0.6 + f * 4, b.z + 2.4); m.scale.setScalar(sin(f * P) * fjader(1) + 0.001); m.rotation.z = sin(t * 1.4 + i) * 0.2; });
      losa.visible = ibland.some((m) => m.visible);
      forst = false;
    },
  };
}
/** Hålets radie genom katten, för den lilla och den stora. */
const HALET = [2.1, 2.3] as const;
const farg = new THREE.Color(), start = new V();
/** Var kronan sitter på den storas huvud, och hur stor den är där. */
export const KRONPLATS = { y: 0.36, z: -0.02, s: 0.3, fram: -0.12, sned: 0.13 } as const;
function hundkronan() {
  const m = sak(ihop(kronan()), 0.05);
  m.position.set(0, KRONPLATS.y, KRONPLATS.z);
  m.rotation.set(KRONPLATS.fram, 0, KRONPLATS.sned);
  m.scale.setScalar(KRONPLATS.s);
  return m;
}
/** Sätter kronan på en hund, i scenerna efter matchen. */
export const pakronan = (f: { huvud: THREE.Object3D }) => f.huvud.add(hundkronan());
/** Dörren står på glänt så här mycket när han har puttat till den. Slutscenen tar vid där. */
export const GLANT = 0.1;
/** Allt i rummet utom dörren. Slutscenen gömmer det när hundarna är igenom. */
export const kattrummet: { nu: THREE.Group | null; forbi: (kam: THREE.Camera) => void } = { nu: null, forbi: () => {} };
