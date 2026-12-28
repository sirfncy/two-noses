import * as THREE from 'three';
import { INST } from '../../installningar';
import { BORDET, DRAGSNORE, GLIPOR, LAMPOR } from '../../regler/kontor/lampor';
import { boll, cyl, farga, ihop, lada, lyktor, pa, piller, prick, ring, ror, sak, slump, svarv } from '../former';
import { manga } from '../gardsdjur';
import { VEMFARG } from '../ringar';
import { Rep } from '../slang';
import { hangd } from './dammen';
import { blanda, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { bok, K, P, stall, type G } from './form';
import { Samling } from './samling';
import { medTitthal, skarm, snitt, VAGG } from './snitt';

/** Skogens minne: mörkret under ett skrivbord som är stort som ett hus. Där sover lampor som väcks av skall, och dammråttor som springer undan i ljuset. */
const { sin, cos } = Math, TAK = 8.1, L1 = 2.2, L2 = 2.1;

/** Hur en lampa står: från hopsjunken över glipan (0) till sträckt och vaken (1). Vinklarna är från rakt upp, och åt lampans egen sida. */
const STALLNING = [[0.86, 2.22, 2.5], [0.3, 1.5, 1.9], [-0.4, 0.62, 1.75]] as const;
const ledat = (w: number): [number, number, number] => { const [a, b, t] = w < 0.4 ? [STALLNING[0], STALLNING[1], mjuk(w / 0.4)] : [STALLNING[1], STALLNING[2], mjuk((w - 0.4) / 0.6)]; return [0, 1, 2].map((i) => blanda(a[i], b[i], t)) as [number, number, number]; };

/** En skrivbordslampa med två armar, skärm och två sömniga ögon. */
class Lampan {
  readonly g = new THREE.Group();
  private huvud = new THREE.Group();
  private lock = new THREE.Group();
  private glod;
  private stral;
  private ljus = 0;
  private blink = 0;
  private armar: THREE.Object3D[];
  constructor(S: Samling, private nr: number, farg: string, mork: string, private sida: number, arm: () => G) {
    this.armar = [0, 1].map(() => S.sak(arm(), 0.035));
    this.g.add(...this.armar, S.sak(ihop([pa(svarv([[1.02, 0], [1.02, 0.16], [0.86, 0.3], [0.3, 0.36], [0.24, 0.55], [0, 0.55]], farg, 34), 0, 0, 0), pa(cyl(0.12, 0.12, 0.1, '#fff6e2', 14), -sida * 0.55, 0.33, 0.3)]), 0.045));
    // Skärmen är öppen neråt i sitt eget rum (−y), med glödlampan inuti.
    this.huvud.add(S.sak(ihop([svarv([[0.98, -0.92], [1.04, -0.9], [0.86, -0.4], [0.52, 0.02], [0.4, 0.3], [0.24, 0.42], [0, 0.44]], farg, 34), svarv([[0, 0.2], [0.44, -0.05], [0.78, -0.42], [0.96, -0.92]], '#fff2cf', 34), pa(ring(1.01, 0.05, mork, P * 2, [7, 34]), 0, -0.92, 0, [P / 2, 0, 0]),
      // Ögonen sitter på framsidan av skärmen.
      ...[-1, 1].flatMap((s) => [pa(boll(0.23, '#fffdf6', 16), s * 0.29, -0.3, 0.72), pa(boll(0.13, '#231a26', 12), s * 0.31, -0.27, 0.86), pa(boll(0.045, '#ffffff', 8), s * 0.29 + 0.07, -0.16, 0.95)])]), 0.04));
    this.glod = new THREE.Mesh(farga(new THREE.SphereGeometry(0.4, 18, 12), '#ffffff'), medTitthal(new THREE.MeshBasicMaterial({ color: '#6d6578' })));
    this.glod.position.y = -0.5;
    this.huvud.add(this.glod);
    // Locken ligger på samma axel, så att båda ögonen blinkar med en enda form.
    this.lock.add(S.sak(ihop([-1, 1].map((s) => pa(ihop([farga(new THREE.SphereGeometry(0.262, 18, 9, 0, P * 2, 0, P / 2), farg), pa(ring(0.258, 0.026, mork, P * 2, [5, 20]), 0, 0, 0, [P / 2, 0, 0])]), s * 0.29, 0, 0))), 0.02));
    this.lock.position.set(0, -0.3, 0.72);
    this.huvud.add(this.lock);
    // Ljuskäglan.
    const kagla = new THREE.CylinderGeometry(0.9, 2.5, 4.4, 28, 1, true).translate(0, -3.1, 0);
    this.stral = new THREE.Mesh(kagla, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { l: { value: 0 } },
      vertexShader: 'varying float vY;varying vec3 vN,vV;void main(){vY=position.y;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform float l;varying float vY;varying vec3 vN,vV;void main(){float k=abs(dot(normalize(vN),normalize(vV))),h=smoothstep(-5.3,-.9,vY);gl_FragColor=vec4(vec3(1.,.82,.45)*l*(.05+.32*h*h)*smoothstep(0.,.75,k),1.);}',
    }));
    this.stral.renderOrder = 3;
    this.huvud.add(this.stral);
    this.g.add(this.huvud);
  }
  /** Var huvudet är, i rummet. */
  readonly plats = new THREE.Vector3();
  rita(w: number, lyser: boolean, t: number, dt: number, titta: THREE.Vector3 | null, kar: number) {
    const [a, b, h0] = ledat(w), s = this.sida, sover = 1 - klam(w / 0.3), andas = sin(t * 1.5 + this.nr) * 0.03 * sover, vagg = sin(t * 2.2 + this.nr * 2) * 0.05 * kar;
    const A = (a + andas + vagg) * s, B = (b + andas * 1.5 + vagg - 0.32 * kar) * s;
    const [undre, ovre] = this.armar;
    undre.position.set(0, 0.5, 0);
    undre.rotation.z = -A;
    ovre.position.set(sin(A) * L1, 0.5 + cos(A) * L1, 0);
    ovre.rotation.z = -B;
    ovre.scale.y = L2 / L1;
    this.huvud.position.set(sin(A) * L1 + sin(B) * L2, 0.5 + cos(A) * L1 + cos(B) * L2, 0);
    this.plats.copy(this.huvud.position).applyMatrix4(this.g.matrixWorld);
    // Huvudet nickar neråt när den sover, och ser efter hundarna när den är vaken.
    let vrid = 0, upp = 0;
    if (titta && w > 0.3) { const dx = titta.x - this.plats.x, dz = titta.z - this.plats.z, dy = this.plats.y - titta.y; vrid = klam(Math.atan2(dx, Math.max(0.5, dz + 3)), -0.9, 0.9); upp = klam(Math.atan2(Math.hypot(dx, dz), Math.max(0.5, dy)) * 0.55, 0, 0.75); }
    const k = Math.min(1, dt * 5), mz = blanda((h0 - P) * s * 0.55, vrid * 0.5 * -1, klam((w - 0.3) / 0.5)) * -1;
    this.huvud.rotation.z += (mz - 0.32 * kar * s - this.huvud.rotation.z) * k;
    this.huvud.rotation.x += (-upp * klam((w - 0.3) / 0.4) + sover * 0.25 - this.huvud.rotation.x) * k;
    this.huvud.rotation.y += (vrid * 0.6 * klam((w - 0.3) / 0.4) - this.huvud.rotation.y) * k;
    this.ljus = mot(this.ljus, +lyser, lyser ? 9 : 4, dt);
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = 1.8 + slump(Math.floor(t * 10), this.nr) * 3;
    const oppet = lyser ? (kar > 0.5 ? 0.5 : this.blink < 0 ? 0.05 : w < 0.2 ? 0.4 : w < 0.34 ? 0.7 : 1) : 0.02;
    this.lock.rotation.x += (blanda(1.1, -0.9, oppet) - this.lock.rotation.x) * Math.min(1, dt * 16);
    (this.glod.material as THREE.MeshBasicMaterial).color.set('#6d6578').lerp(new THREE.Color('#fff3c0'), this.ljus);
    (this.stral.material as THREE.ShaderMaterial).uniforms.l.value = this.ljus * klam((w - 0.04) / 0.5) * (0.95 + 0.05 * sin(t * 7 + this.nr));
    this.stral.visible = this.ljus > 0.01;
    return this.ljus;
  }
}

/** En rad hurtsar, böcker och kartonger tvärs över, med en glipa. Allt är tätt, så att det syns var man kommer igenom. */
function hurtsrad(vy: Scen['vy'], q: (typeof GLIPOR)[number], fro: number) {
  const delar: G[] = [], F = ['#e8e4f0', '#ffc933', '#4f97dd', '#ff9f8a', '#8fd0b0'];
  for (const s of [-1, 1]) {
    let x = q.x + (s * q.b) / 2, i = 0;
    while (s * x < 14) {
      const b = Math.min(3.1 + slump(i, fro + s) * 1.1, 14 - s * x), h = 2.5 + slump(i, fro + s + 4) * 0.7, m = x + (s * b) / 2, f = F[(i * 2 + fro + (s > 0 ? 1 : 0)) % 5];
      if (b < 0.5) break;
      delar.push(pa(lada(b - 0.06, h, 1.7, f, 0.16), m, h / 2 + 0.16, q.z));
      for (let j = 0; j < 3; j++) delar.push(pa(lada(b - 0.4, h / 3 - 0.14, 0.12, '#fffaf0', 0.08), m, 0.24 + (j + 0.5) * (h / 3), q.z + 0.86), pa(piller(0.075, b * 0.26, K.mork), m, 0.24 + (j + 0.56) * (h / 3), q.z + 0.98, [0, 0, P / 2]));
      for (const c of [-1, 1]) delar.push(pa(cyl(0.16, 0.16, 0.14, K.mork, 12), m + c * (b / 2 - 0.35), 0.15, q.z + 0.6, [0, 0, P / 2]));
      if (i % 2) delar.push(stall(bok(1.5, 0.34, 1.1, K.rod), m, h + 0.16, q.z, 0.15), stall(bok(1.35, 0.3, 1, K.gron), m + 0.05, h + 0.5, q.z, -0.1));
      x += s * b;
      i++;
    }
  }
  skarm(vy, q.z, 3, delar, 0.05);
}

export function lamporna({ vy, pensel, k, liten, stor }: Scen): Del {
  const { z0, z1 } = BORDET, mz = (z0 + z1) / 2, dj = z0 - z1 + 1.6, bord = snitt('', 'bordsskiva');
  // Skrivbordet: skivan högt uppe, benen i hörnen, och allt som ligger ovanpå syns som skuggor mot ljuset.
  const skivan = new THREE.Group();
  skivan.add(snittsaken(ihop([pa(lada(30, 0.62, dj, '#d9a066', 0.2), 0, TAK + 0.3, mz), pa(lada(30.2, 0.3, dj + 0.2, '#b9783f', 0.12), 0, TAK + 0.02, mz), ...[-1, 1].map((s) => pa(lada(28, 1.1, 0.5, '#fffaf0', 0.14), 0, TAK - 0.5, mz + s * (dj / 2 - 0.9)))]), bord));
  vy.rot.add(skivan);
  vy.bitar.push({ g: skivan, z: mz, d: dj + 24 });
  const ben: G[] = [];
  for (const x of [-12.9, 12.9]) for (const z of [z0 - 0.4, z1 + 0.4]) ben.push(pa(cyl(0.5, 0.36, TAK, '#fffaf0', 20), x, TAK / 2, z), pa(cyl(0.44, 0.52, 0.3, K.mork, 20), x, 0.15, z));
  skarm(vy, mz, dj, ben);
  GLIPOR.forEach((q, i) => hurtsrad(vy, q, i + 2));
  // Barnets teckning av skogen, på hurtsen bredvid den första lampan, så att den lyses upp när lampan vaknar.
  const bild = hangd('skog', 2.1, 0.04);
  bild.position.set(-7.7, 2.6, GLIPOR[0].z + 1.04);
  bild.rotation.z = -0.04;
  // Den har sitt eget material, så att den syns först när lampan bredvid har vaknat.
  const ark = bild.children[0] as THREE.Mesh, arkfarg = (ark.material as THREE.MeshToonMaterial).clone();
  ark.material = arkfarg;
  vy.rot.add(bild);
  vy.bitar.push({ g: bild, z: GLIPOR[0].z });

  const farger = [['#5fc8c0', '#2f8f8a'], ['#4f97dd', '#2a5f9c'], ['#ffc42e', '#c98a1a']] as const;
  const S = new Samling(0.04), arm = () => ihop([pa(piller(0.085, L1, '#dfe5ec'), 0, L1 / 2, 0.12), pa(piller(0.085, L1, '#dfe5ec'), 0, L1 / 2, -0.12), pa(boll(0.21, '#5d6480', 14), 0, 0, 0), pa(boll(0.19, '#5d6480', 14), 0, L1, 0), ...[0.35, 0.42, 0.49].map((f) => pa(ring(0.13, 0.03, '#8b95a8', P * 2, [5, 12]), 0, L1 * f, 0.12, [P / 2, 0, 0]))]);
  const lampor = LAMPOR.map((q, n) => { const l = new Lampan(S, n, farger[n][0], farger[n][1], q.sida, arm); l.g.position.set(q.x, 0, q.z + 0.1); vy.rot.add(l.g); vy.bitar.push({ g: l.g, z: q.z, d: 6 }); return l; });
  // Snöret till den gula lampan: från skivan, med en stor prickig kula i änden.
  const kula = new THREE.Group();
  kula.add(S.sak(ihop([boll(0.34, VEMFARG.klibb, 20), ...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, y = 1 - (i + 0.5) * (2 / 9), r = Math.sqrt(1 - y * y), n = new THREE.Vector3(sin(a) * r, y, cos(a) * r); return prick(n.clone().multiplyScalar(0.345), n, 0.075, '#fff6e2'); }), pa(cyl(0.11, 0.16, 0.24, '#c98a1a', 12), 0, 0.38, 0)]), 0.04));
  vy.rot.add(kula);
  const snore = new Rep(0.05, 14);
  vy.rot.add(snore.g);
  vy.bitar.push({ g: snore.g, z: DRAGSNORE.z, d: 4 }, { g: kula, z: DRAGSNORE.z });
  const kulan = new THREE.Vector3(DRAGSNORE.x, 1.15, DRAGSNORE.z), sv = new THREE.Vector2();
  let hangy = 1.15, imun = 0;
  vy.grepp.set('lampsnoret', () => ({ p: kulan.toArray(), r: 0.3, ut: 0.55 }));
  const tassK = new Tassplats(vy, 'klibb', DRAGSNORE.x - 0.35, 0, DRAGSNORE.z + 1.5, 'hall', 1), overK = knappover(vy, 'klibb', DRAGSNORE.x, 2.6, DRAGSNORE.z), over = [knappover(vy, 'skall', 0, 0, 0), knappover(vy, 'skall', 0, 0, 0)], overK0 = knappover(vy, 'klibb', 0, 0, 0);
  // Den morgontrötta väcks varannan gång: var sin halva av ringen, med en bit för varje rop.
  const ropen = new Tassplats(vy, 'alla', GLIPOR[0].x, 0, GLIPOR[0].z + 2.7, 'flera', 1.05, 1.3, INST.kontor.lampa.rop);
  // En hjärtform mellan de två förälskade lamporna, av små ljuspunkter.
  const hjarta = new THREE.Group(), HJ = 26, punkter = manga(vy, boll(0.075, '#ffb3c8', 8), HJ, 0);
  punkter.m.frustumCulled = false;
  const prickarna = new THREE.InstancedMesh(punkter.m.geometry, new THREE.MeshBasicMaterial({ vertexColors: true }), HJ);
  prickarna.instanceMatrix = punkter.m.instanceMatrix;
  prickarna.frustumCulled = false;
  hjarta.add(prickarna);
  hjarta.position.set((LAMPOR[1].x + LAMPOR[2].x) / 2, 4.6, LAMPOR[1].z + 0.3);
  vy.rot.add(hjarta);
  vy.bitar.push({ g: hjarta, z: LAMPOR[1].z });
  // Dammråttorna: luddiga små bollar med ögon. De tittar fram och kilar undan.
  const R = 9, ludd = ihop([boll(0.26, '#6d6a80', 11), ...Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, y = 1 - (i + 0.5) / 8, r = Math.sqrt(1 - y * y); return pa(farga(new THREE.ConeGeometry(0.075, 0.24, 5), '#85829a'), sin(a) * r * 0.27, y * 0.27, cos(a) * r * 0.27, [Math.acos(y) * cos(a), 0, -Math.acos(y) * sin(a)]); }), ...[-1, 1].flatMap((s) => [pa(boll(0.09, '#fffdf6', 10), s * 0.1, 0.09, 0.22), pa(boll(0.05, '#1b161c', 8), s * 0.1, 0.09, 0.285)])]);
  const rattor = Array.from({ length: R }, () => S.sak(ludd.clone(), 0.02)), o = new THREE.Object3D();
  vy.rot.add(...rattor);
  // Den första lampan hänger mellan kameran och skålen, så den får titthål.
  S.bygg(vy, mz, dj + 3, VAGG);
  const ratt = Array.from({ length: R }, (_, i) => ({ x: (slump(i, 1) - 0.5) * 22, z: z0 - 2 - slump(i, 2) * 13.5, vx: 0, vz: 0, v: slump(i, 3) * 6, mx: 0, mz: 0, tid: 0 }));
  ratt.forEach((q) => ((q.mx = q.x), (q.mz = q.z)));
  // Kabeln från taket och grenuttaget med sin lilla röda lampa.
  pensel.stort(-124, pa(lada(3.2, 0.34, 0.8, '#fffaf0', 0.14), -9.4, 0.17, -124.2, [0, 0.3, 0]), ...[-1, 0, 1].map((i) => pa(cyl(0.27, 0.27, 0.05, '#d9dbe2', 18), -9.4 + i * 0.92, 0.36, -124.2 - i * 0.28)), pa(ror([[-7.9, 0.16, -124.7], [-6.8, 0.1, -125.2], [-6.6, 0.12, -124], [-9.4, 0.1, -122.8], [-13.8, 0.12, -123.4]], 0.09, '#fffaf0', 34, 7), 0, 0, 0));

  const mitt = new THREE.Vector3(), dp = new THREE.Vector3();
  let karlek = +k.lampor.oppna[1];
  return { rita(bild, t, dt) {
    const v = vy.v, q = k.lampor, har = nara(vy, z0 + 12, z1);
    if (!har) return;
    // Går kameran upp genom skivan öppnar den sig runt den.
    const kam = bild.kam.position;
    bord.iris.value.set(kam.x, 0.5, mz, kam.y > TAK - 1.2 && kam.z < z0 + 9 && kam.z > z1 - 1 ? klam((kam.y - TAK + 1.2) / 0.8) * 26 : 0);
    karlek = mot(karlek, +(q.oppna[1] && q.sedan[1] > 0.7), 2.4, dt);
    lampor.forEach((l, n) => {
      const e = q.lampor[n], h0 = v.hundar[liten], h1 = v.hundar[stor], d0 = Math.hypot(h0.x - l.g.position.x, h0.z - l.g.position.z), d1 = Math.hypot(h1.x - l.g.position.x, h1.z - l.g.position.z), h = d0 < d1 ? h0 : h1;
      mitt.set(h.x, h.y + 0.5, h.z);
      // De två som har hittat varandra ser bara varandra, så länge ingen kommer riktigt nära.
      // Så fort båda är vakna får de syn på varandra, och lutar sig närmare.
      const syn = q.oppna[1] ? 0 : mjuk(q.tillsammans, 0.2, INST.kontor.lampa.moter), par = n && (karlek > 0.5 || syn > 0) ? lampor[3 - n].plats : null, s = l.rita(e.vaken, e.lyser, t, dt, par && (syn > 0 || Math.min(d0, d1) > 2.2) ? par : mitt, n ? Math.max(karlek, syn * 0.5) : 0);
      const fot = dp.copy(l.plats);
      lyktor.ljus.value[n].set(fot.x + (l.g.position.x - fot.x) * -0.1, fot.z + 0.5, 3.1 + e.vaken * 2.6, s * (0.35 + 0.65 * klam(e.vaken / 0.4)));
    });
    arkfarg.color.setScalar(blanda(0.3, 1.05, mjuk(k.lampor.lampor[0].vaken, 0.1, 0.5)));
    // Snöret hänger och gungar. Den som drar i det drar ner kulan.
    const drar = v.hundar[stor].fast === 'lampsnoret';
    sv.x = sin(t * 1.1) * 0.12;
    const my = 1.15 + sin(t * 1.7) * 0.03, lust = vy.lockar(DRAGSNORE.x, DRAGSNORE.z, 5, (e) => e.formaga === 'klibb') && !q.oppna[1] ? sin(t * 7) * 0.07 : 0;
    // Hon tar knoppen i munnen och backar, och annars hänger den och dinglar.
    hangy = mot(hangy, q.oppna[1] ? 3.4 : my, 9, dt);
    imun = mot(imun, +drar, drar ? 12 : 7, dt);
    kulan.set(DRAGSNORE.x + sv.x + lust, hangy, DRAGSNORE.z).lerp(vy.munnar[stor], imun);
    kula.position.copy(kulan);
    snore.satt(new THREE.Vector3(DRAGSNORE.x, TAK - 0.1, DRAGSNORE.z), new THREE.Vector3(kulan.x, kulan.y + 0.45, kulan.z), 0);
    const vidSnoret = vy.lockar(DRAGSNORE.x - 0.4, DRAGSNORE.z + 1.4, 1.2, (e) => e.formaga === 'klibb');
    tassK.rita(t, dt, !q.oppna[1] && q.oppna[0], vidSnoret, drar);
    overK.g.position.y = kulan.y + 1.35;
    overK.rita(t, dt, !q.oppna[1] && q.oppna[0] && !drar, vidSnoret);
    over.forEach((e, n) => { const l = lampor[n], redo = !q.oppna[LAMPOR[n].glipa] && (n ? !q.lampor[n].lyser && q.oppna[0] : q.tur === liten), nar = Math.hypot(v.hundar[liten].x - GLIPOR[LAMPOR[n].glipa].x, v.hundar[liten].z - LAMPOR[n].z) < 6; e.g.position.set(l.plats.x, l.plats.y + 1.7, l.plats.z + 0.6); e.rita(t, dt, redo && Math.abs(v.hundar[liten].z - LAMPOR[n].z) < 13, nar && (n === 0 || q.lampor[2].lyser)); });
    const vid = (i: 0 | 1) => Math.hypot(v.hundar[i].x - GLIPOR[0].x, v.hundar[i].z - GLIPOR[0].z) < INST.forma.radie;
    overK0.g.position.copy(over[0].g.position);
    overK0.rita(t, dt, !q.oppna[0] && q.tur === stor, vid(stor));
    ropen.rita(t, dt, !q.oppna[0], vid(q.tur), false, [Math.ceil(q.vackt / 2), Math.floor(q.vackt / 2)]);
    // Hjärtat ritas fram punkt för punkt och svävar sedan bort. Springer hundarna vidare krymper det i tid, annars far det förbi som stora rosa prickar alldeles framför kameran.
    const hs = q.oppna[1] ? q.sedan[1] - 0.9 : -1, syns = klam(hs * 1.4) * klam((5.5 - hs) / 1.2) * klam((kam.z - hjarta.position.z - 5.5) / 3.5);
    hjarta.visible = syns > 0.02;
    if (hjarta.visible) {
      for (let i = 0; i < HJ; i++) { const a = (i / HJ) * P * 2, x = 16 * sin(a) ** 3, y = 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a), f = klam(hs * 20 - i * 0.7); o.position.set(x * 0.075, y * 0.075 + Math.max(0, hs - 3.5) * 0.8, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(Math.max(0.001, f * syns * (1.15 + 0.35 * sin(t * 6 + i)))); o.updateMatrix(); punkter.m.setMatrixAt(i, o.matrix); }
      punkter.m.instanceMatrix.needsUpdate = true;
    }
    ratt.forEach((r, i) => {
      const nar = v.hundar.reduce((a, b) => (Math.hypot(a.x - r.x, a.z - r.z) < Math.hypot(b.x - r.x, b.z - r.z) ? a : b)), dx = r.x - nar.x, dz = r.z - nar.z, a = Math.hypot(dx, dz) || 1;
      r.tid -= dt;
      if (a < 3.2) (r.mx = klam(r.x + (dx / a) * 4 + (slump(i, t) - 0.5) * 2, -13, 13)), (r.mz = klam(r.z + (dz / a) * 3, z1 + 1, z0 - 1)), (r.tid = 1.5);
      else if (r.tid < 0) (r.tid = 2 + slump(i, Math.floor(t)) * 4), (r.mx = klam(r.x + (slump(i, Math.floor(t) + 3) - 0.5) * 3, -13, 13)), (r.mz = klam(r.z + (slump(i, Math.floor(t) + 5) - 0.5) * 2.4, z1 + 1, z0 - 1));
      const gx = r.mx - r.x, gz = r.mz - r.z, l = Math.hypot(gx, gz), fart = l > 0.1 ? Math.min(a < 4.5 ? 6 : 1.8, l * 4) : 0;
      if (l > 0.1) (r.x += (gx / l) * fart * dt), (r.z += (gz / l) * fart * dt);
      for (const g of GLIPOR) if (Math.abs(r.z - g.z) < 1.2) r.z = g.z + Math.sign(r.z - g.z || 1) * 1.2;
      const vill = fart > 2.4 ? Math.atan2(gx, gz) : Math.atan2(nar.x - r.x, nar.z - r.z);
      r.v += Math.atan2(sin(vill - r.v), cos(vill - r.v)) * Math.min(1, dt * 9);
      rattor[i].position.set(r.x, 0.26 + Math.abs(sin(t * (fart > 0.4 ? 15 : 2) + i)) * (fart > 0.4 ? 0.2 : 0.03), r.z);
      rattor[i].rotation.y = r.v;
      rattor[i].scale.y = 1 + sin(t * 9 + i) * 0.06;
    });
  }, handelse(sc, h) {
    if (h.typ === 'kontor:lampvaken' || h.typ === 'kontor:lampkar') sc.varld?.puff(h.x, 3, h.z, '#ffe9a0', 14, 3.4);
    if (h.typ === 'kontor:somnar') sc.varld?.puff(h.x, 1.4, h.z, '#b9b4cc', 4, 1.4);
  } };
}
const snittsaken = (g: G, q: ReturnType<typeof snitt>) => { const m = sak(g, 0, q.material); return m; };
