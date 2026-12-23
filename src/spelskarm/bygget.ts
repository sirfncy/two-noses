import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Bana } from '../regler/bana';
import { bukt, GRUS as GRUSET, hogprofil, RORHOG } from '../regler/hogar';
import type { MaskinLage } from '../regler/maskiner';
import { majs } from './aker';
import { angsblomma, benform, boll, cyl, farga, glsl, hud, ihop, lada, malat, malatMaterial, pa, piller, ring, ror, sak, slump, stra, type Farg } from './former';
import { manga } from './gardsdjur';
import { sten } from './klippor';
import type { Pensel, Varldsvy } from './varldsvy';

/** Det som maskinerna bygger i Traktoråkern: grushögen, bron av grus, silon, vallen med rören och majsen som spärrar vägen. */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mjuk = (v: number) => v * v * (3 - 2 * v);
const mot = (fran: number, till: number, k: number) => fran + (till - fran) * Math.min(1, k);

/** Grus: korn i grått och beige, med mörka springor. */
const GRUS = `
float ga=n3(vQ*2.1),gb=n3(vQ*vec3(6.5,7.5,6.5)+5.),gc=n3(vQ*vec3(12.,13.,12.)+9.),gd=n3(vQ*.7);
vec3 gm=mix(${glsl('#ab9f8e')},${glsl('#cdbfa6')},smoothstep(.3,.7,ga));
gm=mix(gm,${glsl('#ebdfc6')},smoothstep(.6,.68,gb)*.7);
gm=mix(gm,${glsl('#857a6d')},(1.-smoothstep(.28,.36,gb))*.6);
gm=mix(gm,${glsl('#8d8a92')},smoothstep(.62,.68,gc)*.45);
gm*=.88+.24*gd;
`;
const grusfarg = malatMaterial('grus', `${GRUS}diffuseColor.rgb=gm;`);
/** Så långt från mitten slutar bron ungefär. Resten är löst grus. */
const BROSLUT = 4.68;
/** Bron: uppe är gruset hopkört till väg med två hjulspår, ändarna är ojämna, och vid vattnet är det blött med en rand av skum. */
const platt = { value: 0 }, brofarg = malatMaterial('grusbro', `
if(abs(vQ.z)>${BROSLUT}+(n3(vec3(vQ.x*1.5,vQ.z>0.?2.:6.,3.))-.5)*1.1)discard;${GRUS}
float drag=n3(vec3(vQ.x*.35+vQ.z*.12,3.,vQ.z*1.5))*.6+n3(vec3(vQ.x*1.1,7.,vQ.z*3.6))*.4,ut=abs(vQ.x);
vec3 kord=mix(${glsl('#e2cfa8')},${glsl('#f6e9ca')},drag);
kord=mix(kord,${glsl('#b98f5a')},(1.-smoothstep(.16,.44,abs(ut-.98)+(drag-.5)*.3))*.6);
kord=mix(kord,${glsl('#b8a78d')},smoothstep(.66,.74,gb)*.5);
gm=mix(gm,kord,(1.-smoothstep(1.5,2.5,ut+(n3(vec3(vQ.xz*.9,1.).xzy)-.5)*1.7))*smoothstep(-.3,.0,vQ.y)*platt*.92);
float vat=vQ.y+1.15+(n3(vec3(vQ.xz*1.6,tid*.3).xzy)-.5)*.16;
gm*=mix(1.,.62,1.-smoothstep(.12,.42,vat));
gm=mix(gm,vec3(.93,.98,.99),1.-smoothstep(.06,.12,vat));
diffuseColor.rgb=gm;`, { huvud: 'uniform float platt;\n', uniformer: { platt } });

export function bygget(vy: Varldsvy, pensel: Pensel) {
  const { v } = vy, b = v.bana;
  for (const q of v.maskiner) {
    if (!q.m.sjalv && q.m.delar.some((d) => d.gor === 'lasta')) grushogen(vy, q);
    if (!q.m.sjalv && q.m.delar.some((d) => d.gor === 'tippa')) grusbron(vy, q);
    if (q.m.delar.some((d) => d.gor === 'ta')) roren(vy, q);
  }
  for (const s of b.runda) if (s.typ === 'silo') silon(vy, s.x, s.z, s.r, s.h);
  vallen(vy, pensel);
  hackarna(vy);
  smasaker(pensel, b);
}

// ---------- Gruset ----------
/** En rundad hög med ojämna kanter. */
export function hogform(R: number, h: number, n: number, farg: Farg = '#fff'): G {
  // Stora högar är finare formade än små.
  const V = R > 2.5 ? 40 : 30, N = R > 2.5 ? 11 : 8, rader = Array.from({ length: V }, (_, i) => {
    const a = (i / V) * 2 * P, ut = bukt(a, n);
    return [...Array.from({ length: N }, (_, k): P3 => { const u = k / N, r = R * ut * (1 - u) * (1 + 0.05 * (slump(i, k + n) - 0.5)); return [Math.sin(a) * r, h * hogprofil(1 - u) * (0.96 + 0.08 * brus(Math.sin(a) * 3 + n, u * 5, Math.cos(a) * 3)) - 0.04, Math.cos(a) * r]; }), [0, h, 0] as P3];
  });
  return farga(hud(rader), farg);
}
/** Högen som skopan hämtar ifrån. Den krymper lite för varje lass. */
function grushogen(vy: Varldsvy, q: MaskinLage) {
  const d = q.m.delar.find((k) => k.gor === 'lasta')!;
  if (d.gor !== 'lasta') return;
  const g = vy.lagg(new THREE.Group(), d.x, 0, d.z);
  g.add(sak(hogform(GRUSET.r, GRUSET.h, GRUSET.fro), 0.05, grusfarg), sak(ihop(Array.from({ length: 13 }, (_, i) => { const a = slump(i, 4) * 2 * P, r = 2.9 + slump(i, 6) * 0.7; return pa(sten(0.12 + slump(i, 2) * 0.14, i, i % 2 ? '#b8ac98' : '#9b948b'), Math.cos(a) * r, 0.06, Math.sin(a) * r); })), 0.03));
  let kvar = 1;
  vy.uppdatera.push((_, dt) => {
    const tagna = q.klar ? 3 : q.m.delar.slice(0, q.del).filter((k) => k.gor === 'lasta').length, mal = 1 - tagna * GRUSET.lass;
    kvar = mot(kvar, mal, dt * 5);
    g.scale.set(kvar, kvar ** 1.8, kvar);
  });
}
/** Bron av grus växer med varje lass: tre högar i vattnet som till sist plattas ut till en väg. */
function grusbron(vy: Varldsvy, q: MaskinLage) {
  const bro = q.m.bro!, tippar = q.m.delar.flatMap((d, i) => (d.gor === 'tippa' ? [{ x: d.x - bro.x, i }] : [])), NX = 34, NZ = 26, B = bro.b + 3.4, D = bro.d + 1.8;
  const form = new THREE.PlaneGeometry(B, D, NX, NZ).rotateX(-P / 2), p = form.attributes.position, m = new THREE.Mesh(farga(form.clone(), '#fff'), brofarg), ut = m.geometry.attributes.position, index = form.index!;
  m.receiveShadow = true;
  const stenar = Array.from({ length: 60 }, (_, i) => { const kant = i > 39, s = i % 2 ? 1 : -1; return { x: kant ? (slump(i, 1) - 0.5) * (bro.b + 0.6) : s * (2.2 + slump(i, 1) * (bro.b / 2 - 1.4)), z: kant ? s * (BROSLUT - 0.3 + slump(i, 2) * 0.9) : (slump(i, 2) - 0.5) * bro.d, s: (0.1 + slump(i, 3) ** 2 * 0.2) * (kant ? 0.7 : 1) }; }), inst = new THREE.InstancedMesh(farga(new THREE.IcosahedronGeometry(1, 1), (_x, y) => (y > 0.2 ? '#cbc0ab' : y > -0.5 ? '#bdb29d' : '#9d927f')), malat, stenar.length), o = new THREE.Object3D();
  inst.castShadow = inst.receiveShadow = true;
  inst.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(B, D) / 2);
  const g = vy.lagg(new THREE.Group(), bro.x, 0, bro.z), mangd = tippar.map(() => 0), y = new Float32Array(p.count);
  vy.bitar.at(-1)!.d = D;
  g.add(m, inst);
  const hojd = (x: number, z: number, jamnt: number) => {
    const n = brus(x * 0.9 + 3, 1, z * 0.9) - 0.5;
    let h = -2.3;
    tippar.forEach((t, k) => (h += 2.75 * mangd[k] * Math.exp(-(((x - t.x) ** 2) / 4.2 + z * z / 15))));
    // Kanterna är ojämna och sluttar ner i vattnet.
    const sida = klam((bro.b / 2 + 0.5 + n * 0.9 + 0.35 * Math.sin(z * 1.1) - Math.abs(x)) / 1.35);
    return Math.min(h + (0.1 - 0.02 * n - h) * jamnt * mjuk(sida), 0.1 - 0.075 * mjuk(klam((Math.abs(z) - 4.15) / 0.55))) + n * 0.12 * (1 - jamnt);
  };
  let sist = -1;
  vy.uppdatera.push((_, dt) => {
    tippar.forEach((t, k) => (mangd[k] = mot(mangd[k], q.klar || q.del > t.i ? 1 : 0, sist < 0 ? 1 : dt * 3.4)));
    const summa = mangd.reduce((a, n) => a + n, 0), jamnt = (platt.value = klam(summa - tippar.length + 1) ** 2);
    if (Math.abs(summa - sist) < 1e-3) return;
    sist = summa;
    g.visible &&= summa > 0.01;
    for (let i = 0; i < p.count; i++) y[i] = hojd(p.getX(i), p.getZ(i), jamnt);
    for (let i = 0; i < index.count; i++) ut.setY(i, y[index.getX(i)]);
    ut.needsUpdate = true;
    m.geometry.computeVertexNormals();
    // Mjuka normaler: samma hörn får samma riktning.
    const nr = m.geometry.attributes.normal, s = Array.from({ length: p.count }, () => new THREE.Vector3()), t = new THREE.Vector3();
    for (let i = 0; i < index.count; i++) s[index.getX(i)].add(t.fromBufferAttribute(nr, i));
    for (let i = 0; i < index.count; i++) nr.setXYZ(i, ...t.copy(s[index.getX(i)]).normalize().toArray());
    stenar.forEach((k, i) => {
      o.position.set(k.x, hojd(k.x, k.z, jamnt) + k.s * 0.2, k.z);
      o.rotation.set(i, i * 2, 0);
      o.scale.set(k.s, k.s * 0.7, k.s);
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
  });
}

// ---------- Silon ----------
/** Åkerns landmärke: en hög silo med röd kupol. Den blir genomskinlig när en hund är bakom den. Skruven på sidan räcker fram ett ben. */
function silon(vy: Varldsvy, x: number, z: number, r: number, h: number) {
  const g = new THREE.Group(), ben = vy.v.bana.ben.find((k) => k.med === 'skopa'), c = new THREE.Color(), del: G[] = [];
  del.push(pa(farga(new THREE.CylinderGeometry(r, r, h - 2, 44, 16, true), (px, y, pz) => { const a = Math.atan2(pz, px), f = brus(px * 1.2, y * 0.35, pz * 1.2); return c.set(Math.sin(a * 22) > 0.72 ? '#b3bcc7' : f > 0.6 ? '#e3e8ed' : '#cfd6de'); }), 0, (h - 2) / 2, 0));
  for (let k = 0; k < 6; k++) del.push(pa(ring(r + 0.02, 0.07, '#97a2b0'), 0, 0.35 + (k * (h - 2.5)) / 5, 0, [P / 2, 0, 0]));
  del.push(pa(farga(new THREE.SphereGeometry(r + 0.14, 40, 14, 0, P * 2, 0, P / 2).scale(1, 0.92, 1), (px, y, pz) => (Math.sin(Math.atan2(pz, px) * 8) > 0.86 ? '#b32a20' : y > r * 0.7 ? '#e8493c' : '#d8352a')), 0, h - 2, 0), pa(ring(r + 0.14, 0.1, '#fffaf0'), 0, h - 1.98, 0, [P / 2, 0, 0]), pa(cyl(0.32, 0.42, 0.5, '#fffaf0', 18), 0, h + 0.2, 0), pa(boll(0.34, '#d8352a', 16), 0, h + 0.5, 0, [0, 0, 0], [1, 0.8, 1]));
  // En stege och en rund lucka som vetter mot kameran.
  for (const s of [-1, 1]) del.push(pa(cyl(0.055, 0.055, h - 2.6, '#6c717d', 8), -0.9 + s * 0.3, (h - 2) / 2, Math.sqrt(r * r - 0.8) + 0.16));
  for (let k = 0; k < 13; k++) del.push(pa(cyl(0.045, 0.045, 0.6, '#6c717d', 7), -0.9, 0.7 + k * 0.82, Math.sqrt(r * r - 0.8) + 0.16, [0, 0, P / 2]));
  del.push(pa(ring(0.6, 0.09, '#6c717d'), 0.75, 1.5, Math.sqrt(r * r - 0.56), [0, 0.33, 0]), pa(cyl(0.58, 0.58, 0.1, '#d8352a', 26), 0.75, 1.5, Math.sqrt(r * r - 0.56), [P / 2, 0, -0.33]), ...[0, 1, 2, 3, 4, 5].map((k) => { const a = (k / 6) * 2 * P; return pa(sten(0.24 + slump(k, 1) * 0.16, k), Math.cos(a) * (r + 0.25), 0.05, Math.sin(a) * (r + 0.25)); }));
  g.add(sak(ihop(del), 0.06));
  // Vindflöjeln högst upp är ett ben.
  const flojel = sak(ihop([benform('#ffd257').scale(2.1, 2.1, 2.1), pa(cyl(0.05, 0.05, 0.6, '#6c717d', 8), 0, -0.4, 0)]), 0.04);
  flojel.position.y = h + 1.4;
  g.add(flojel);
  if (ben) {
    // Skruven som matar ut korn. Benet hänger i dess mynning, för högt för hundarna men lagom för skopan.
    const dx = ben.x - x, dz = ben.z - z, l = Math.hypot(dx, dz), v = Math.atan2(-dz, dx);
    g.add(sak(ihop([ror([[r * 0.7, 8.6, 0], [r + 0.5, 8.1, 0], [l - 0.7, 6.5, 0], [l - 0.12, 6.05, 0]], 0.27, '#ffc21f', 22), pa(ring(0.3, 0.07, '#e0a010'), l - 0.12, 6.02, 0, [0.5, P / 2 - 0.6, 0]), pa(cyl(0.34, 0.24, 0.42, '#e0a010', 18), l - 0.02, 5.85, 0), ror([[l - 0.02, 5.6, 0], [l, 5.35, 0]], 0.04, '#8a5a34', 3)]).rotateY(v), 0.045));
  }
  const tunn = malatMaterial(), kanter: THREE.Object3D[] = [];
  tunn.transparent = true;
  g.traverse((q) => { if (q instanceof THREE.Mesh) q.userData.kontur ? kanter.push(q) : (q.material = tunn); });
  vy.lagg(g, x, 0, z);
  vy.bitar.at(-1)!.d = 10;
  vy.uppdatera.push((t, dt) => {
    const skymd = vy.v.hundar.some((q) => q.z < z - 0.5 && q.z > z - 13 && Math.abs(q.x - x) < r + 1.8);
    tunn.opacity = mot(tunn.opacity, skymd ? 0.35 : 1, dt * 8);
    kanter.forEach((k) => (k.visible = tunn.opacity > 0.9));
    flojel.rotation.y = Math.sin(t * 0.5) * 0.9 + Math.sin(t * 1.7) * 0.15;
  });
}

// ---------- Vallen och rören ----------
const RORET = { r: 0.8, inre: 0.66, l: 3.1 };
/** Ett ljust betongrör längs z med mitten i origo. */
const rorform = (): G => ihop([
  pa(farga(new THREE.CylinderGeometry(RORET.r, RORET.r, RORET.l, 36, 1, true), '#b4bac4'), 0, 0, 0, [P / 2, 0, 0]), pa(farga(new THREE.CylinderGeometry(RORET.inre, RORET.inre, RORET.l, 36, 1, true).scale(-1, 1, 1), '#5a5466'), 0, 0, 0, [P / 2, 0, 0]),
  ...[-1, 1].map((s) => pa(ring((RORET.r + RORET.inre) / 2, 0.095, '#d3d8df'), 0, 0, (s * RORET.l) / 2)), ...[-0.32, 0.32].map((s) => pa(ring(RORET.r + 0.01, 0.05, '#8f97a4'), 0, 0, s * RORET.l)),
]);
/** Rören ligger halvt nergrävda tills grävaren tar upp dem, hänger i skopan och läggs på plats i vallen. */
function roren(vy: Varldsvy, q: MaskinLage) {
  const par = q.m.delar.flatMap((d, i) => (d.gor === 'ta' ? [{ ta: d, i, lagg: q.m.delar[i + 1] }] : []));
  if (!par.length) return;
  // Alla rör är samma form och ritas ihop, likaså högarna och groparna.
  const n = par.length, hog = ihop(RORHOG.bitar.map(([x, z, r], k) => hogform(r, r * RORHOG.hojd, k + 1, (_x, y) => (y > r * 0.32 ? '#a8713f' : '#7a4c2b')).translate(x, 0, z)));
  const ror = manga(vy, rorform(), n, 0.045), hogar = manga(vy, hog, n, 0.045), gropar = new THREE.InstancedMesh(farga(new THREE.CircleGeometry(1.35, 30).rotateX(-P / 2), '#4a2c1b'), malat, n), alla = new THREE.Group(), o = new THREE.Object3D();
  alla.add(ror.m, ror.k, hogar.m, hogar.k, gropar);
  for (const m of alla.children) m.frustumCulled = false;
  vy.rot.add(alla);
  const zz = par.flatMap(({ ta, lagg }) => [ta.z, lagg.gor === 'lagg' ? lagg.z : ta.z]);
  vy.bitar.push({ g: alla, z: (Math.min(...zz) + Math.max(...zz)) / 2, d: Math.max(...zz) - Math.min(...zz) + 8 });
  par.forEach(({ ta, i, lagg }, nr) => {
    if (lagg.gor !== 'lagg') return;
    const skevt = 0.5 + slump(i, 3) * 0.5, satt = (m: THREE.InstancedMesh, x: number, y: number, z: number, r: [number, number, number], sk: [number, number, number] = [1, 1, 1]) => {
      o.position.set(x, y, z);
      o.rotation.set(...r);
      o.scale.set(...sk);
      o.updateMatrix();
      m.setMatrixAt(nr, o.matrix);
      m.instanceMatrix.needsUpdate = true;
    };
    satt(gropar, ta.x, 0.03, ta.z, [0, skevt, 0], [0.95, 1, 1.55]);
    const plats = new THREE.Vector3(ta.x, 0.12, ta.z), mal = new THREE.Vector3();
    let vinkel = skevt, f = q.del > i + 1 || q.klar ? 1 : 0, y = 0.12, fart = 0;
    vy.uppdatera.push((t, dt) => {
      const uppe = q.del === i + 1 && !q.klar, lagd = q.klar || q.del > i + 1;
      f = mot(f, lagd ? 1 : 0, dt * 7);
      let till = skevt;
      if (lagd) {
        mal.set(lagg.x, RORET.r + 0.02, lagg.z);
        till = 0;
      } else if (uppe) {
        const [x, z] = q.nos(q.rack), a = mjuk(klam(q.arm));
        mal.set(x, 0.55 + 3.05 * a - 1.25, z);
        // Det hänger i skopan och vrids rätt på väg till vallen.
        till = Math.sin(t * 1.6) * 0.1 + skevt * klam((Math.hypot(x - lagg.x, z - lagg.z) - 2) / 8);
      } else mal.set(ta.x, 0.12, ta.z);
      if (lagd) {
        // Det faller sista biten och studsar till.
        fart -= 26 * dt;
        y += fart * dt;
        if (y < mal.y) (y = mal.y), (fart = fart < -2 ? -fart * 0.24 : 0);
        plats.x = mot(plats.x, mal.x, dt * 9);
        plats.z = mot(plats.z, mal.z, dt * 9);
      } else {
        fart = 0;
        y = mot(y, mal.y, dt * 16);
        plats.x = mot(plats.x, mal.x, dt * 18);
        plats.z = mot(plats.z, mal.z, dt * 18);
      }
      vinkel = mot(vinkel, till, dt * 6);
      satt(ror.m, plats.x, y, plats.z, [uppe ? Math.sin(t * 2.1) * 0.05 : lagd ? 0 : -0.16, vinkel, 0]);
      satt(hogar.m, ta.x, 0, ta.z, [0, nr * RORHOG.vrid, 0], [1, uppe || lagd ? RORHOG.kvar : 1, 1]);
    });
  });
}
/** Jordvallen tvärs över trädan, med en smal lucka där rören ska ligga och grinden bredvid. */
function vallen(vy: Varldsvy, { stort, smatt }: Pensel) {
  const b = vy.v.bana, hal = b.block.find((q) => q.typ === 'hal' && q.d > 3), port = b.portar.find((q) => q.block.topp > 3 && hal && Math.abs(q.block.z - hal.z) < 1);
  if (!hal || !port) return;
  const z = hal.z, D = hal.d, c = new THREE.Color(), lucka = 1.12, dorr = port.block.b / 2 + 0.12;
  const bitar: [number, number][] = [[-36, hal.x - lucka], [hal.x + lucka, port.block.x - dorr], [port.block.x + dorr, 36]];
  // Tvärsnittet: brant fram mot hundarna, rundad och gräsbevuxen upptill.
  const snitt: [number, number][] = [[D / 2 + 0.3, -0.1], [D / 2 + 0.12, 0.3], [D / 2 - 0.25, 1.2], [D / 2 - 0.6, 1.95], [D / 2 - 1.15, 2.4], [D / 2 - 2, 2.55], [0, 2.62], [-D / 2 + 2, 2.55], [-D / 2 + 1.1, 2.35], [-D / 2 + 0.5, 1.9], [-D / 2 + 0.1, 0.9], [-D / 2 - 0.3, -0.1]];
  const yta = (x0: number, x1: number, n: number, y0 = -9) => {
    const N = Math.max(4, Math.round((x1 - x0) / 0.5));
    return farga(hud(Array.from({ length: N + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / N, anda = Math.min(1, Math.min(i, N - i) * 0.5 + 0.2); return snitt.map(([sz, y]): P3 => [x, Math.max(y0, y + (y > 0 ? (brus(x * 0.5, y, sz * 0.4 + n) - 0.5) * 0.5 * anda : 0)), z + sz + (brus(x * 0.8, y * 0.9 + 4, n) - 0.5) * 0.5 * anda]); }), false, false), (x, y, pz) => {
      const f = brus(x * 1.6, y * 2.4, pz * 1.6), flik = brus(x * 1.3 + 5, 2, pz * 0.6);
      return c.set(y > 2 - flik * 0.9 ? (f > 0.56 ? '#b4cf62' : f < 0.42 ? '#7da33f' : '#97ba50') : f > 0.6 ? '#b98050' : f < 0.38 ? '#7d4f2e' : '#9a653c');
    });
  };
  bitar.forEach(([x0, x1], n) => {
    stort(z, yta(x0, x1, n));
    // Gavlarna vid öppningarna är klädda med stockar.
    for (const [x, s] of [[x0, -1], [x1, 1]]) {
      if (Math.abs(x) > 20) continue;
      for (let k = 0; k < 10; k++) { const h = 2.35 + slump(k, x) * 0.5; stort(z, pa(cyl(0.29, 0.31, h, (_x, y) => (y > h / 2 - 0.03 ? '#e8c79a' : slump(k, x + 2) > 0.5 ? '#94602f' : '#a8713f'), 12), x - s * 0.1, h / 2 - 0.05, z + (D / 2 - 0.35) * (1 - (2 * k) / 9), [0, k, 0])); }
      stort(z, pa(lada(0.14, 0.26, D - 0.5, '#7d4f2e', 0.05), x + s * 0.16, 1.7, z));
    }
    // Gräs i kanten, rötter och stenar i sluttningen.
    for (let k = 0; k < (x1 - x0) * 1.6; k++) {
      const x = x0 + slump(k, n) * (x1 - x0), fram = k % 3, y = fram ? 2.3 : 2.5, pz = z + (fram ? D / 2 - 1.1 : (slump(k, 6) - 0.5) * 3), h = 0.4 + slump(k, n + 3) * 0.6;
      smatt(z, ...[-1, 0, 1].map((i) => pa(stra(h, i * 0.18, ['#7fa83c', '#98b94a', '#6b9636'][(k + i + 3) % 3], 0.06), x + i * 0.1, y - 0.12, pz, [0.25, slump(k, 2), 0])));
      if (k % 4 === 0) smatt(z, pa(angsblomma(0.45 + slump(k, 8) * 0.3, ['#fffdf4', '#e8432f', '#ffd94a'][k % 3]), x, y, pz - 0.3));
      if (k % 5 === 1) stort(z, pa(sten(0.16 + slump(k, 4) * 0.2, k), x, 0.5 + slump(k, 5) * 0.9, z + D / 2 - 0.15));
    }
  });
  // Luckan: lera i botten, och jord som rasar över rören när båda ligger på plats.
  stort(z, pa(lada(lucka * 2 + 0.2, 0.2, D + 0.2, '#5a3620', 0.04), hal.x, -0.07, z));
  const tak = vy.lagg(sak(yta(hal.x - lucka - 0.1, hal.x + lucka + 0.1, 8, 1.35).translate(-hal.x, 0, -z), 0.05), hal.x, 0, z), q = vy.v.maskiner.find((k) => k.m.stang && Math.abs(k.m.stang.z - z) < 1);
  // En ring av gula stenar runt mynningen visar vem som får plats: hålet är lågt.
  const krans = vy.lagg(sak(ihop(Array.from({ length: 9 }, (_, k) => { const a = (k / 8) * P; return pa(sten(0.27, k, k % 2 ? '#d9cdb5' : '#b9ad98'), Math.cos(a) * 1.02, 0.12 + Math.sin(a) * 1.5, 0); })), 0.035), hal.x, 0, z + D / 2 + 0.1);
  let f = q?.klar ? 1 : 0;
  vy.uppdatera.push((_, dt) => {
    f = mot(f, q?.klar && q.efterat > 0.5 ? 1 : 0, f > 0 && q?.klar ? dt * 5 : dt * 9);
    tak.visible &&= f > 0.02;
    tak.position.y = -(1 - mjuk(klam(f))) * 1.6;
    krans.visible &&= f > 0.4;
    krans.scale.setScalar(klam((f - 0.4) / 0.6));
  });
}

// ---------- Majsen ----------
/** Majsen står tätt tvärs över banan med en öppning. Den lägger sig när alla har gått igenom, så att det syns var man är. */
function hackarna(vy: Varldsvy) {
  const rader = new Map<number, G[]>();
  for (const q of vy.v.bana.block) {
    if (q.typ !== 'mur' || q.topp < 3 || q.d > 1.5 || q.staket) continue;
    const g = rader.get(q.z) ?? [], n = Math.max(1, Math.round(q.b / 0.82));
    rader.set(q.z, g);
    for (let k = 0; k < n; k++) for (const r of [-0.32, 0.32]) g.push(pa(majs(3 + slump(k, r + q.x) * 1, k + (r > 0 ? 3 : 0)), q.x - q.b / 2 + ((k + 0.5 + r * 0.5) * q.b) / n, -0.05, r));
  }
  rader.forEach((g, z) => {
    const m = vy.lagg(sak(ihop(g), 0.04), 0, 0, z);
    vy.uppdatera.push((_, dt) => {
      const mal = vy.v.hundar.some((h) => h.z < z - 0.4 && h.z > z - 16) || vy.v.hundar.every((h) => h.z < z) ? 0.14 : 1;
      m.scale.y = mot(m.scale.y, mal, dt * 5);
    });
  });
}

// ---------- Småsaker ----------
/** En orange kon med vitt band. */
const kon = (s: number): G => ihop([pa(cyl(0.05, 0.24, 0.72, (_x, y) => (Math.abs(y - 0.02) < 0.13 ? '#fffaf0' : '#ff7a1f'), 18), 0, 0.42, 0), lada(0.62, 0.09, 0.62, '#ff7a1f', 0.03).translate(0, 0.05, 0)]).scale(s, s, s);
/** Tre rör i en trave. */
const rortrave = (): G => ihop([[-0.62, 0.6], [0.62, 0.6], [0, 1.66]].map(([x, y]) => pa(ihop([pa(farga(new THREE.CylinderGeometry(0.6, 0.6, 3.4, 28, 1, true), '#a9b0bb'), 0, 0, 0, [P / 2, 0, 0]), pa(farga(new THREE.CylinderGeometry(0.48, 0.48, 3.4, 28, 1, true).scale(-1, 1, 1), '#4f4a5a'), 0, 0, 0, [P / 2, 0, 0]), ...[-1, 1].map((s) => pa(ring(0.54, 0.08, '#c8ccd5'), 0, 0, s * 1.7))]), x, y, 0)));
/** En skottkärra med grus. */
const karra = (): G => ihop([
  pa(farga(new THREE.CylinderGeometry(0.85, 0.5, 0.55, 4, 1).rotateY(P / 4), '#4a9bd8'), 0, 0.82, 0, [0, 0, 0], [0.9, 1, 1.25]), hogform(0.62, 0.4, 2, '#b8ac98').scale(1, 1, 1.3).translate(0, 1.06, 0), pa(cyl(0.34, 0.34, 0.16, '#2b2630', 22), 0, 0.34, 1.05, [0, 0, P / 2]), pa(cyl(0.16, 0.16, 0.2, '#ffc21f', 14), 0, 0.34, 1.05, [0, 0, P / 2]),
  ...[-1, 1].flatMap((s) => [ror([[s * 0.2, 0.34, 1.05], [s * 0.4, 0.6, 0.4], [s * 0.45, 0.72, -0.6], [s * 0.45, 0.95, -1.55]], 0.055, '#8a5a34', 12), pa(cyl(0.05, 0.05, 0.5, '#6c717d', 8), s * 0.42, 0.25, -0.55)]),
]);
/** Fågelskrämman på åkern: halmhatt, rutig skjorta och armarna rakt ut. */
const skramma = (): G => ihop([
  pa(cyl(0.09, 0.11, 3.1, '#8a5a34', 10), 0, 1.5, 0), pa(cyl(0.07, 0.07, 2.7, '#8a5a34', 8), 0, 2.25, 0, [0, 0, P / 2]), pa(piller(0.42, 0.7, (x, y) => ((Math.floor(x * 6) + Math.floor(y * 6)) % 2 ? '#d8352a' : '#b32a20')), 0, 1.95, 0, [0, 0, 0], [1.1, 1, 0.8]), ...[-1, 1].flatMap((s) => [pa(cyl(0.2, 0.16, 0.95, (_x, y) => (Math.floor(y * 6) % 2 ? '#d8352a' : '#b32a20'), 12), s * 0.72, 2.25, 0, [0, 0, P / 2]), ...[0, 1, 2, 3].map((k) => pa(stra(0.4, 0.1, '#e3b149', 0.04), s * 1.2, 2.25, 0, [k * 1.5, 0, -s * (P / 2 + (k - 1.5) * 0.25)]))]),
  pa(boll(0.4, '#e9c98c', 18), 0, 2.98, 0, [0, 0, 0], [1, 1.05, 0.95]), ...[-1, 1].map((s) => pa(cyl(0.065, 0.065, 0.04, '#3a2230', 12), s * 0.15, 3.05, 0.37, [P / 2, 0, 0])), ror([[-0.16, 2.86, 0.36], [0, 2.79, 0.39], [0.16, 2.86, 0.36]], 0.022, '#8a3a2a', 8), pa(farga(new THREE.ConeGeometry(0.07, 0.3, 8), '#ff8a2a'), 0, 2.95, 0.48, [P / 2, 0, 0]),
  pa(cyl(0.78, 0.82, 0.07, '#e3b149', 24), 0, 3.24, 0, [0.06, 0, 0.05]), pa(cyl(0.34, 0.44, 0.42, '#eec15a', 20), 0, 3.45, 0, [0.06, 0, 0.05]), pa(ring(0.44, 0.05, '#2a62a8'), 0, 3.3, 0, [P / 2 + 0.06, 0.05, 0]),
]);
function smasaker({ stort, smatt }: Pensel, { runda, block }: Bana) {
  const lagg = (g: G, x: number, z: number, v = 0) => stort(z, pa((g.deleteAttribute('vaj'), g), x, 0, z, [0, v, 0]));
  lagg(skramma(), -15.6, -45.5, 0.6);
  // Var de står läses ur banan, för där har de sin kropp.
  for (const { typ, x, z } of runda) if (typ === 'kon') lagg(kon(1.35), x, z, x);
  for (const { form, x, z, vrid } of block) if (form === 'karra' || form === 'rortrave') lagg(form === 'karra' ? karra() : rortrave(), x, z, vrid);
  for (let k = 0; k < 26; k++) smatt(-81, pa(boll(0.07 + slump(k, 2) * 0.1, k % 2 ? '#b8ac98' : '#8f8a96', 7), 8 + (slump(k, 3) - 0.5) * 11, 0.02, -81 + (slump(k, 4) - 0.5) * 9, [0, k, 0], [1.2, 0.7, 1]));
}
