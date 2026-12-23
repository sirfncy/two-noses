import * as THREE from 'three';
import { INST } from '../installningar';
import { brus } from '../karaktarer/pals';
import { MOROTHOG, type MorotLage } from '../regler/varld';
import { halvhog } from './benhogar';
import { boll, cyl, farga, ihop, kantad, lada, malat, malatMaterial, pa, ring, ror, sak, slump, stra, svarv, utanSkugga, vajande } from './former';
import { manga } from './gardsdjur';
import { tassmarke, VEMFARG } from './ringar';
import { Rep } from './slang';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, BLATT = '#3d9fd6', MORK = '#2f7fb0', BLAST = ['#4da63a', '#6fc045', '#93d65e', '#3f9a3c'];

/** Plattan som bara en av hundarna drar ner: kanten och tassen i mitten har hundens färg. */
export function platta(r: number, vem: keyof typeof VEMFARG) {
  const prickar = Math.round(r * 8);
  const skiva = ihop([
    cyl(r, r + 0.1, 0.22, VEMFARG[vem], 32), pa(cyl(r * 0.84, r * 0.84, 0.1, '#fff2c4', 32), 0, 0.1, 0),
    ...Array.from({ length: prickar }, (_, i) => { const a = (i / prickar) * P * 2; return pa(boll(0.075, '#fff6df', 8), Math.cos(a) * r * 0.93, 0.11, Math.sin(a) * r * 0.93, [0, 0, 0], [1, 0.4, 1]); }),
  ]);
  // Tassen är målad på, utan kontur.
  return utanSkugga(sak(ihop([kantad(skiva), kantad(tassmarke(vem, r * 1.6).translate(0, 0.16, r * 0.07), 0)])));
}

/** En kvist morotsblast: böjd stjälk med runda, flikiga blad som persilja. Den lutar utåt i riktningen +x. */
function kvist(h: number, ut: number, nr: number): G {
  const vid = (q: number): [number, number, number] => [ut * q * q, h * q, Math.sin(q * 3 + nr) * 0.05], del: G[] = [ror([vid(0), vid(0.35), vid(0.7), vid(1)], 0.045, '#5cb548', 6)];
  const flik = (x: number, y: number, z: number, r: number, i: number) => { for (const [dx, dy, dz, s] of [[0, 0.35, 0, 1], [0.7, -0.05, 0.25, 0.8], [-0.7, -0.05, -0.15, 0.8]]) del.push(pa(boll(r * s, BLAST[(i + (dx ? 1 : 0)) % 4], 7), x + dx * r, y + dy * r, z + dz * r, [0, i, 0], [1, 0.72, 0.85])); };
  const n = Math.max(2, Math.round(h * 2.6));
  for (let i = 0; i < n; i++) {
    const q = 0.42 + (i / n) * 0.5, [x, y, z] = vid(q), s = i % 2 ? 1 : -1, r = (0.13 + h * 0.05) * (1.15 - q * 0.45);
    flik(x + s * r * 0.5, y, z + s * r * 1.15, r, nr + i);
  }
  flik(...vid(1), 0.12 + h * 0.055, nr + 2);
  return vajande(ihop(del), h, 0.05);
}

/** Moroten: rund och knubbig med mjuka axlar och fåror. Toppen är plan nog att stå på och ligger på y = 0. */
function rot(r: number, h: number): G {
  const kurva = new THREE.SplineCurve([[0, -h], [r * 0.6, -h], [r * 0.72, -h * 0.78], [r * 0.86, -h * 0.5], [r * 0.97, -0.75], [r * 1.02, -0.46], [r * 0.98, -0.22], [r * 0.87, -0.07], [r * 0.7, 0], [r * 0.45, 0.01], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(46);
  const djup = (y: number) => (y > -0.4 ? 0 : Math.max(0, Math.sin(y * 5.1 + 1) - 0.82) / 0.18);
  return svarv(kurva.map((p): [number, number] => [Math.max(0, p.x * (1 - 0.045 * djup(p.y))), p.y]), (x, y, z) => {
    const d = Math.hypot(x, z) / r;
    if (y > -0.06 && d < 0.42) return '#8cc653';
    if (y > -0.06 && d < 0.55) return '#5fa03c';
    return djup(y) > 0.35 ? '#e0701c' : brus(x * 2, y * 3, z * 2) > 0.6 ? '#ffa347' : '#ff932f';
  }, 34);
}

/** Vattenkannan, hundarnas var sin platta och de tre morötterna som blir en trappa. */
export function vattning(b: Varldsvy) {
  const k = b.v.bana.kanna;
  if (!k) return;
  const NAV = 2, form = (vem: 'liten' | 'stor') => b.v.typer.find((q) => q.storlek === vem)!.formaga;
  // Kannan står i en ställning och syns från sidan. Pipen pekar mot landet.
  const g = b.lagg(new THREE.Group(), k.x, 0, k.z), lut = new THREE.Group(), spets = new THREE.Object3D();
  b.bitar.at(-1)!.d = 14;
  lut.position.y = NAV;
  lut.add(sak(ihop([
    svarv([[0, 0], [1.72, 0], [1.88, 0.1], [1.9, 0.3], [1.78, 1.7], [1.7, 3.1], [1.84, 3.2], [1.84, 3.4], [1.66, 3.46], [1.56, 3.16], [0, 3.12]], (x, y, z) => (y > 3.05 && Math.hypot(x, z) < 1.6 ? '#bdeeff' : y > 3.12 || y < 0.35 ? MORK : BLATT), 32),
    ror([[1.4, 0.7, 0], [2.5, 1.2, 0], [3.4, 2.5, 0], [4.2, 3.5, 0]], 0.33, BLATT, 24), pa(cyl(0.8, 0.38, 0.6, MORK, 20), 4.4, 3.76, 0, [0, 0, -0.75]), ...[[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].map(([a, z]) => pa(boll(0.08, '#1d4e70', 6), 4.62 + a * 0.73, 3.99 - a * 0.68, z)),
    ror([[-1.65, 0.7, 0], [-2.8, 1, 0], [-3, 2.6, 0], [-1.6, 3.2, 0]], 0.17, MORK, 24), ror([[-1.2, 3.3, 0], [-0.7, 4.7, 0], [0.7, 4.7, 0], [1.3, 3.3, 0]], 0.16, MORK, 24),
    // En ögla för repen, under strilen.
    pa(ring(0.2, 0.06, '#ffd257'), 4.2, 3.2, 0, [0, P / 2, 0]),
  ]).translate(0, -NAV, 0), 0.06), spets);
  spets.position.set(4.75, 4.05 - NAV, 0);
  const ogla = new THREE.Object3D();
  ogla.position.set(4.2, 3.05 - NAV, 0);
  lut.add(ogla);
  g.add(lut, sak(ihop([...[-1, 1].flatMap((s) => [-1, 1].map((q) => pa(cyl(0.14, 0.17, 2.5, '#a5763f', 10), q * 0.55, 1.1, s * 2.2, [0, 0, q * 0.42]))), pa(cyl(0.16, 0.16, 4.9, '#8a5f30', 10), 0, NAV, 0, [P / 2, 0, 0])])));
  // Kannan blir genomskinlig när en hund är bakom den.
  const gjutet = malatMaterial(), kanter: THREE.Object3D[] = [];
  gjutet.transparent = true;
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o.userData.kontur) kanter.push(o);
    else o.material = gjutet;
  });

  // Från varje platta går ett rep upp till pipen. Den som står på sin platta drar ner den.
  const plattor = k.plattor.map((p) => {
    const m = b.lagg(platta(p.r, form(p.vem)), p.x, 0.1, p.z), mot = Math.atan2(-3.5 - p.z + k.z, 1.5 - p.x + k.x), fast = new THREE.Vector3(p.x + Math.cos(mot) * (p.r + 0.32), 0.22, p.z + Math.sin(mot) * (p.r + 0.32)), rep = new Rep();
    b.lagg(utanSkugga(sak(ihop([pa(ring(0.2, 0.065, '#8a5f30'), 0, 0.08, 0, [0, -mot, 0]), pa(cyl(0.26, 0.34, 0.18, '#a5763f', 12), 0, -0.1, 0)]), 0.03)), fast.x, fast.y, fast.z);
    b.lagg(utanSkugga(rep.g), 0, 0, 0);
    Object.assign(b.bitar.at(-1)!, { z: k.z, d: 16 });
    return { m, fast, rep, ner: 0 };
  });

  // Vattnet: smala droppar i fem strålar, som pekar dit de är på väg.
  const N = 100, droppar = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 7, 6), new THREE.MeshBasicMaterial({ color: '#fff' }), N), d3 = new THREE.Object3D(), har = new THREE.Vector3(), sedan = new THREE.Vector3();
  for (let i = 0; i < N; i++) droppar.setColorAt(i, new THREE.Color(['#bfeaff', '#e8fbff', '#8fd6f7'][i % 3]));
  droppar.frustumCulled = false;
  b.rot.add(droppar);
  const m = new THREE.Matrix4(), tipp = new THREE.Vector3(), oglan = new THREE.Vector3(), mot = (q: { x: number; z: number }) => Math.atan2(-(q.z - k.z), q.x - k.x);
  const landet = { x: (k.morotter[0].x + k.morotter[1].x) / 2, z: (k.morotter[0].z + k.morotter[1].z) / 2 };
  let vinkel = mot(landet), strom = 0, sist: MorotLage = b.v.morotter[0], stank = 0;
  b.uppdatera.push((t, dt) => {
    const { tryckt, mal } = b.v.kanna, nu = b.v.morotter[mal], f = Math.min(1, dt * 5);
    const skymd = b.v.hundar.some((h) => h.z < k.z - 0.5 && h.z > k.z - 9 && Math.abs(h.x - k.x) < k.r + 1.5);
    gjutet.opacity += ((skymd ? 0.35 : 1) - gjutet.opacity) * Math.min(1, dt * 8);
    kanter.forEach((o) => (o.visible = gjutet.opacity > 0.9));
    if (nu) sist = nu;
    vinkel += (mot(nu ? nu.m : landet) - vinkel) * f;
    g.rotation.y = vinkel;
    const drar = tryckt.some(Boolean);
    lut.rotation.z += ((nu ? (mal ? -0.42 : -0.3) : drar ? -0.14 : Math.sin(t * 1.3) * 0.01) - lut.rotation.z) * f;
    strom += ((nu ? 1 : 0) - strom) * Math.min(1, dt * 7);
    spets.getWorldPosition(tipp);
    ogla.getWorldPosition(oglan);
    plattor.forEach((p, i) => {
      p.ner += ((tryckt[i] ? 1 : 0) - p.ner) * Math.min(1, dt * 13);
      p.m.position.y = 0.1 - p.ner * 0.1;
      p.rep.satt(p.fast, oglan, (1 - p.ner) * (0.55 + Math.sin(t * 1.7 + i * 2) * 0.05));
    });
    const topp = 0.25 + sist.m.topp * sist.vuxen, bage = 0.35 + Math.hypot(sist.m.x - tipp.x, sist.m.z - tipp.z) * 0.13;
    const strale = (i: number, q: number, ut: THREE.Vector3) => { const a = (i % 5) * 1.257 + 0.4, br = (i % 5 ? 0.2 : 0) + q * (i % 5 ? 0.62 : 0.1); return ut.set(tipp.x + (sist.m.x - tipp.x) * q + Math.cos(a) * br, tipp.y + (topp - tipp.y) * q + bage * 4 * q * (1 - q), tipp.z + (sist.m.z - tipp.z) * q + Math.sin(a) * br); };
    for (let i = 0; i < N; i++) {
      const q = (t * 1.15 + i / N + (i % 5) * 0.037) % 1, s = (0.75 + slump(i, 2) * 0.6) * (0.75 + q * 0.5);
      if (strom > 0.4) {
        strale(i, q, har);
        d3.position.copy(har);
        d3.lookAt(strale(i, q + 0.03, sedan));
        d3.scale.set(s, s, s * 2.6);
        d3.updateMatrix();
        m.copy(d3.matrix);
      } else {
        // Annars droppar det bara lite: här finns det vatten.
        const d = (t * 0.55 + i * 0.5) % 1;
        if (i < 2 && d < 0.75) m.makeScale(1.3, 1.9, 1.3).setPosition(tipp.x, tipp.y - d * d * 7, tipp.z);
        else m.makeScale(0, 0, 0);
      }
      droppar.setMatrixAt(i, m);
    }
    droppar.instanceMatrix.needsUpdate = true;
    if (strom > 0.5 && (stank -= dt) < 0) {
      stank = 0.09;
      b.puff(sist.m.x + (slump(Math.floor(t * 40)) - 0.5) * 1.4, topp + 0.1, sist.m.z + (slump(Math.floor(t * 40), 1) - 0.5) * 1.4, '#e4f9fd', 1, 2.4);
    }
  });
  b.v.morotter.forEach((q, nr) => morot(b, q, nr));
}

const flack = (r: number, f: string, n: number) => farga(new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * 2 * P, q = r * (1 + 0.08 * Math.sin(a * 3 + n) + 0.05 * Math.sin(a * 7 + n * 2)); return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); }))).rotateX(-P / 2), f);

function morot(b: Varldsvy, q: MorotLage, nr: number) {
  const { m: d } = q, alla = b.v.bana.kanna!.morotter, grav = d.hur === 'grav', h = d.topp + 0.6;
  // Torr, sprucken jord som blir mörk och blöt när vattnet når fram.
  const torr = new THREE.Mesh(ihop([flack(d.r + 1, '#bda37f', nr), flack(d.r + 0.8, '#d3c1a0', nr).translate(0, 0.01, 0), ...Array.from({ length: 9 }, (_, i) => pa(lada(0.5 + slump(i, nr) * 0.5, 0.02, 0.05, '#a58c68'), Math.cos(i * 0.7) * (d.r + 0.35), 0.02, Math.sin(i * 0.7) * (d.r + 0.35), [0, i * 1.9, 0]))]), malat), blot = new THREE.Mesh(flack(d.r + 0.9, '#7a4c2c', nr), malat);
  torr.receiveShadow = blot.receiveShadow = true;
  b.lagg(torr, d.x, 0.02, d.z);
  b.lagg(blot, d.x, 0.065, d.z);

  // Blasten är högst på den sida där ingen ska gå. Vägen upp över topparna hålls fri.
  const fore = alla[nr - 1], efter = alla[nr + 1], vagar = [fore ? Math.atan2(fore.z - d.z, fore.x - d.x) : P / 2, efter ? Math.atan2(efter.z - d.z, efter.x - d.x) : -P / 2];
  const isar = (a: number, c: number) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c)));
  const kvistar: G[] = [];
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * P * 2 + slump(i, nr) * 0.2, fri = Math.min(...vagar.map((c) => isar(a, c)));
    if (fri < 0.72) continue;
    // Bakom och åt vänster får den växa högt, mot kameran är den låg.
    const hog = Math.max(0, Math.cos(a - (-P * 0.86))) * Math.min(1, (fri - 0.6) * 1.6), l = 0.55 + hog * (1.35 + slump(i, nr + 4) * 0.5);
    kvistar.push(pa(kvist(l, 0.35 + l * 0.32, i + nr * 5), Math.cos(a) * d.r * 0.74, -0.04, Math.sin(a) * d.r * 0.74, [0, -a, 0]));
  }
  // Där man går hänger bara några korta skott ut över kanten.
  for (const c of vagar) for (const s of [-1, 1]) kvistar.push(pa(kvist(0.42, 0.5, s + nr + 4), Math.cos(c + s * 0.62) * d.r * 0.8, -0.05, Math.sin(c + s * 0.62) * d.r * 0.8, [0, -(c + s * 0.62), 0], [1, 0.8, 1]));
  const gront = malatMaterial(), blast = sak(ihop(kvistar), 0.035, gront), torrt = new THREE.Color('#dcbf6a'), friskt = new THREE.Color('#ffffff'), mo = new THREE.Group();
  mo.add(sak(rot(d.r, h)), blast);
  b.lagg(mo, d.x, 0, d.z);
  const jord = grav ? hogen(b, q) : null;
  let vat = grav ? 1 : q.vuxen, fart = 0;
  b.uppdatera.push((t, dt) => {
    const far = q.vuxen > 0, bas = grav ? MOROTHOG - 0.06 : 0.12, mal = q.vuxen >= 1 ? d.topp : Math.max(bas, 0.12 + (d.topp - 0.12) * q.vuxen);
    // Den som skjuter upp ur jorden fjädrar till, de andra växer i takt med vattnet.
    if (grav) for (let n = 0; n < 4; n++) (fart += ((mal - mo.position.y) * 260 - fart * 17) * Math.min(dt, 0.05) * 0.25), (mo.position.y += fart * Math.min(dt, 0.05) * 0.25);
    else mo.position.y += (mal - mo.position.y) * Math.min(1, dt * 8);
    const skak = jord?.(t, dt) ?? 0;
    mo.rotation.z = skak + (!grav && far && q.vuxen < 1 ? Math.sin(t * 16) * 0.025 : 0);
    vat += ((far || grav ? 1 : 0) - vat) * Math.min(1, dt * 4);
    blot.scale.set(vat, 1, vat);
    blot.visible = vat > 0.02;
    gront.color.lerpColors(torrt, friskt, vat);
    const st = grav ? 0.72 + 0.28 * Math.min(1, q.vuxen * 1.4) : 0.42 + 0.58 * q.vuxen;
    blast.scale.set(0.75 + 0.25 * st, st * (0.5 + 0.5 * vat), 0.75 + 0.25 * st);
  });
}

/** Jordhögen runt den stora moroten, i två halvor. Var och en gräver bort sin egen, och moroten lutar sig ut dit det är tomt. Till sist ligger jorden kvar i en krans. Ger hur mycket moroten ska ruska och luta. */
function hogen(b: Varldsvy, q: MorotLage) {
  const { m: d } = q, R = d.r * 1.32, { morotTag } = INST.handling, sidor = [0, 1] as const;
  const klump = (a: number, r: number, y: number, s: number, i: number) => pa(farga(new THREE.DodecahedronGeometry(s, 0), ['#9a6a3e', '#80522e', '#6f4527'][i % 3]), Math.cos(a) * r, y, Math.sin(a) * r, [i, i * 2, i * 0.7], [1.25, 0.8, 1]);
  const halva = ihop([...halvhog([[0, 0.5], [0.5, 0.5], [0.74, 0.44], [0.88, 0.28], [1, -0.03]], R, 2, 0.32), ...Array.from({ length: 8 }, (_, i) => klump(P / 2 + ((i + 0.3 + slump(i, 3) * 0.5) / 8) * P, R * (0.93 + slump(i) * 0.12), 0.06, 0.13 + slump(i, 5) * 0.11, i)), ...[2.5, 3.9].flatMap((a, i) => [-1, 0, 1].map((k) => pa(stra(0.4 + slump(i, k) * 0.2, k * 0.12, '#6fc045', 0.05), Math.cos(a) * R * 1.03 + k * 0.08, 0, Math.sin(a) * R * 1.03)))]);
  const g = b.lagg(new THREE.Group(), 0, 0, 0), hog = manga(b, halva, 2, 0.045), o = new THREE.Object3D();
  g.add(hog.m, hog.k);
  hog.m.frustumCulled = hog.k.frustumCulled = false;
  b.bitar.at(-1)!.z = d.z;
  const krans = b.lagg(utanSkugga(sak(ihop([pa(farga(new THREE.TorusGeometry(d.r * 1.14, 0.24, 9, 34), '#80522e').rotateX(P / 2), 0, 0.03, 0, [0, 0, 0], [1, 0.95, 1]), ...Array.from({ length: 26 }, (_, i) => klump((i / 26) * 6.283 + slump(i, 9) * 0.4, d.r * (1.18 + slump(i, 11) * 0.5), 0.1 * slump(i, 12), 0.1 + slump(i, 13) * 0.15, i))]), 0.045)), d.x, 0, d.z);
  // En ring delad i en bit för varje tag, med var sin halva.
  const ringen = b.ring(R + 0.5, 'alla', 'flera', d.x, 0.07, d.z, 2 * morotTag);
  const sett = [...q.tag], skak = [0, 0], kvar = sidor.map(() => (q.vuxen >= 1 ? 0 : 1));
  let lut = 0;
  return (t: number, dt: number) => {
    const klar = q.vuxen >= 1, nara = b.lockar(d.x, d.z, d.r + 1.4), f = Math.min(1, dt * 12);
    g.visible &&= kvar.some((k) => k > 0.03);
    const rusk = sidor.map((i) => {
      if (q.tag[i] !== sett[i]) (sett[i] = q.tag[i]), (skak[i] = 1);
      skak[i] = Math.max(0, skak[i] - dt * 2.4);
      const gor = b.v.handling(i), ska = gor.typ === 'grav' && gor.morot === q, r = Math.sin(t * 34) * 0.05 * skak[i] + (ska ? Math.sin(t * 17) * 0.02 * Math.max(0, Math.sin(t * 3.2)) : 0);
      const k = (kvar[i] += ((klar || q.tag[i] >= morotTag ? 0 : 1 - 0.24 * q.tag[i]) - kvar[i]) * f);
      o.position.set(d.x, k > 0.03 ? 0 : -5, d.z);
      o.rotation.set(0, i * P, r * 0.6);
      o.scale.set(1 + (1 - k) * 0.1, Math.max(0.01, k), 1 + (1 - k) * 0.1);
      o.updateMatrix();
      hog.m.setMatrixAt(i, o.matrix);
      return r;
    });
    hog.m.instanceMatrix.needsUpdate = true;
    lut += ((klar ? 0 : (0.13 * (q.tag[0] - q.tag[1])) / morotTag) - lut) * Math.min(1, dt * 7);
    krans.scale.setScalar(klar ? 1 : 0.001);
    krans.visible &&= klar;
    ringen.rita(t, dt, { visa: !klar, nara, fyllt: q.tag });
    return rusk[0] + rusk[1] + lut;
  };
}
