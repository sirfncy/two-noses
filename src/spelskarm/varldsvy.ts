import * as THREE from 'three';
import { INST } from '../installningar';
import { BO, type Bana, type Block } from '../regler/bana';
import { Spridaren } from '../regler/spridaren';
import { FALL, LANDAR, type TungLage, type Varld } from '../regler/varld';
import { aker } from './aker';
import { AVSATS } from './avsatser';
import { benet, benhogarna } from './benhogar';
import { bevattning } from './bevattning';
import { bondgarden } from './bondgard';
import { bygget } from './bygget';
import { byggBat, byggFisk, byggSlip, Nackrosor, Sjosattning } from './bat';
import { byggGroda, byggHumla, fjarilar } from './djur';
import { dorrarna } from './dorrar';
import { myrorna } from './myror';
import { nyckelpigan } from './nyckelpigan';
import { byggHandske } from './handske';
import { jattepumpan } from './pumpvy';
import { skogskanten } from './skog';
import { byggStovel } from './stovel';
import { hindren } from './hinder';
import { byggSvamp, hoppsvamp } from './hoppsvamp';
import { glomKanal } from './kanal';
import { avsagad, flytta, klippa, rundsten, stentorn, stubbe, type Delar } from './klippor';
import { KAPITELVYER } from './kapitelvy';
import { LANDSKAP } from './landskap';
import { ljud } from './ljud';
import { halmfarg } from './halm';
import { maskinerna } from './maskinvy';
import { pulsen, Ring, tassmarke, VEMFARG, type Tryck, type Vem } from './ringar';
import { heltStaket } from './staket';
import { Sikten, type Skymmare } from './sikten';
import { plasken, porlet, YTA } from './plask';
import { frukterna } from './fruktvy';
import { vattenskalar } from './vattenskal';
import { jattesnigeln } from './snigel';
import { mur } from './stenmur';
import { puttsak } from './stenvy';
import type { Grepp } from './svans';
import { Tamp } from './tamp';
import { grasmattan, tradgardsmark } from './tradgard';
import { vallningen } from './vallvy';
import { spridaren } from './spridarvy';
import { vattning } from './vattning';
import { gungbrada } from './vippvy';
import { benform, BRUS, boll, cyl, dela, dimma, farga, glsl, ihop, type Klipp, kontur, konturform, malat, pa, piller, remsa, ring, ror, sak, slapp, slump, storblad, stra, tiden, vattenfarg, vinddrag } from './former';
import { tryggt } from './tryggt';

type G = THREE.BufferGeometry;
const P = Math.PI, BIT = 40;
/** Benet under en kruka eller sten sticker ut framtill, så att man ser att det finns där. */
const sticker = ({ t }: TungLage, d: THREE.Object3D, ut = 1) => {
  d.position.set(t.x + t.r * 0.62 + 0.12 * ut, 0.3 * ut, t.z + t.r * 0.62 + 0.12 * ut);
  d.rotation.set(0, -P / 4, 0.42);
};
const BLA = '#2f8fe0', BARN = '#f2a91e', GULD = '#ffd257';
const STRAN = ['#4da63a', '#6fc045', '#3f9a3c'], BLAD = ['#ff8fb5', '#b48cf2', '#7cc0ff', '#ff9a6b'];
/** Blommorna har samma färg som den hund som väcker dem. */
const VACKT = { skall: ['#6c9dff', '#86b6ff'], klibb: ['#ffad2b', '#ffc241'] };
const VIT = new THREE.Color('#fffdf4');
/** Så blek är en blomma som är på väg att stänga sig. */
const VISSEN = new THREE.Color('#8f7f70');
const BUSK = ['#4a9d4a', '#62b04a', '#3d8f55'];
/** Ett ben mellan kameran och hundarna krymper mjukt: hur många meter bort, och hur stor del av vägen till närmaste hund, där det är borta och där det är helt. */
const NARA_BEN = { bort: [4, 8], del: [0.45, 0.8] } as const;
const sken = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,235,150,1)');
  g.addColorStop(0.35, 'rgba(255,200,60,.45)');
  g.addColorStop(1, 'rgba(255,190,40,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const klam = (v: number, m: number) => Math.max(-m, Math.min(m, v));

/** Hur en hylla ser ut, om den inte är en klippa. */
const ATT_KLIVA_PA: Partial<Record<NonNullable<Block['form']>, (b: number, topp: number, n: number) => Delar>> = { stubbe: avsagad, sten: rundsten, torn: stentorn, ...AVSATS };

/** Dit banorna lägger det som står still. Det slås ihop i bitar om 40 meter: `stort` med kontur, `smatt` utan. */
export interface Pensel { stort: (z: number, ...g: G[]) => void; smatt: (z: number, ...g: G[]) => void; vaxt: (z: number, d: Delar) => void }

/** Ritar en värld ur samma data som reglerna använder. */
export class Varldsvy {
  readonly rot = new THREE.Group();
  /** Himlen, kullarna och molnen längst bort. */
  readonly fjarran = new THREE.Group();
  /** Gräsmattan mellan husets dörr och banans början. Syns bara när öppningens kamera åker ut. */
  readonly gard = new THREE.Group();
  /** Rita inget bortom dimman, även när kapitlets egen kamera står längre bak än den vanliga. */
  tillDimman = false;
  /** Rita inget bakom bildens nederkant. När hundarna är långt ifrån varandra står kameran högt, och då börjar bilden långt framför den. Kräver att det som är långt har sitt `d`. */
  tillNederkanten = false;
  /** Rita inga skuggor från det som ligger långt fram i diset. */
  naraSkuggor = false;
  readonly bitar: { g: THREE.Object3D; z: number; d?: number; klipp?: Klipp; ring?: THREE.Object3D; skuggor?: THREE.Object3D[]; hem?: [plats: number, z: number] }[] = [];
  readonly uppdatera: ((t: number, dt: number) => void)[] = [];
  /** Hur långt bilden har kommit mellan två steg i reglerna, 0–1. */
  andel = 1;
  /** Kameran som bilden tas med, för det som bara ska ritas när det syns. */
  kamera: THREE.PerspectiveCamera | null = null;
  private bildkon = new THREE.Frustum();
  private konen = new THREE.Matrix4();
  private matning = new THREE.Sphere();
  /** Syns något av klotet i bilden, eller så många meter utanför den? */
  syns({ center, radius }: THREE.Sphere, utanfor = 0) {
    this.matning.center.copy(center);
    this.matning.radius = radius + utanfor;
    return !this.kamera || this.bildkon.intersectsSphere(this.matning);
  }
  /** En scen spelas i världen. Då visas inga ringar eller pilar. */
  film = false;
  /** Sätts i en bild där hundarna ska vara gömda på riktigt. Då syns de inte genom det som skymmer dem (`siluett.ts`). */
  utanSiluett = false;
  /** Hur djupt en hund har gått ner i kanalen, i meter. Reglerna ser marken som platt. */
  sank: (hund: number) => number = () => 0;
  /** Var godis och guldben syns som kapitlets egna regler delar ut (`egen`). null är inte alls. `ligger` är åt vilket håll ett litet ben ligger när någon bär det, i stället för att snurra. */
  egenplats: (vad: 'godis' | 'ben', n: number) => readonly [x: number, y: number, z: number, ligger?: number] | null = () => null;
  /** Hur mycket av ett ben vid `z` som syns, från 0 till 1. Där golvet har tonat ut i mörkret bakom hundarna ska inget sväva kvar. */
  imorkret: (z: number) => number = () => 1;
  /** Hur mycket marken lutar här, i radianer uppför mot kameran. */
  backe(x: number, y: number, z: number) {
    const q = this.v.bana.block.find((q) => q.slutt !== undefined && Math.abs(z - q.z) < q.d / 2 - 0.1 && Math.abs(x - q.x) < q.b / 2 && y > q.slutt - 0.3 && y < q.topp + 0.3);
    return q ? Math.atan2(q.topp - q.slutt!, q.d) : 0;
  }
  /** Det som kan gömma en hund utan att reglerna vet om det, som trädkronor. */
  readonly skymmare: Skymmare[] = [];
  private sikten: Sikten | null = null;
  private bollar;
  private partiklar: { x: number; y: number; z: number; vx: number; vy: number; vz: number; liv: number; s: number }[] = [];

  constructor(private scen: THREE.Scene, readonly v: Varld) {
    this.hundpa = v.hundar;
    const b = v.bana;
    scen.add(this.rot);
    this.fast(b);
    this.blommor();
    this.smatt();
    this.tungt();
    v.vippor.forEach((q) => gungbrada(this, q));
    vattning(this);
    if (v.egna instanceof Spridaren) spridaren(this);
    maskinerna(this);
    v.maskiner.forEach((q) => q.m.vatten && bevattning(this, q));
    this.humla();
    this.godis();
    benhogarna(this);
    if (b.miljo === 'tradgard') grasmattan(this, b), myrorna(this), nyckelpigan(this);
    if (!KAPITELVYER[b.miljo]?.egenLuft) this.luften();
    this.plask = plasken(this);
    porlet(this);
    // Damm, vattenstänk och gnistor delar på ett enda ritanrop.
    this.bollar = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' }), 90);
    this.bollar.frustumCulled = false;
    this.bollar.setColorAt(0, new THREE.Color('#fff'));
    this.rot.add(this.bollar);
    this.sken = this.byggStrale();
    if (this.tillNederkanten || KAPITELVYER[b.miljo]?.titthal) (this.sikten = new Sikten(v, this.rot, this.skymmare)).bygg();
  }

  /** Något faller i vattnet: en krona av vatten, droppar och ringar. */
  readonly plask: ReturnType<typeof plasken>;
  /** Hur högt vattnet står på en plats. */
  vattenyta: (x: number, z: number) => number = () => YTA;
  /** Är det gyttja i stället för vatten här? Då stänker det brunt. */
  gyttja: ((z: number) => boolean) | null = null;

  /** Fjärilar och pollen som följer med längs banan. Två ritanrop. */
  private luften() {
    const F = 7, N = 60, LANGT = 44, fjaril = fjarilar(F);
    const pos = new Float32Array(N * 3), punkt = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pollen = new THREE.Points(punkt, new THREE.PointsMaterial({ map: sken, size: 0.32, transparent: true, opacity: 0.75, depthWrite: false, fog: false }));
    pollen.frustumCulled = false;
    this.rot.add(fjaril.g, pollen);
    // Var och en har sin plats i världen och dyker upp längre fram när hundarna har passerat.
    const plats = (z0: number) => { const fram = this.fjarran.position.z + 7; return fram - ((((fram - z0) % LANGT) + LANGT) % LANGT); };
    this.uppdatera.push((t) => {
      // Uppe på pumpan siktar man på ben. Då flyger inga fjärilar som går att ta fel på.
      fjaril.g.visible = !this.v.rull.rullar;
      if (fjaril.g.visible) for (let i = 0; i < F; i++) {
        const a = t * (0.35 + slump(i, 2) * 0.25) + i * 2, s = i % 2 ? 1 : -1;
        fjaril.satt(i, s * (5.5 + slump(i, 3) * 4) + Math.sin(a) * 2.2, 2.3 + slump(i, 4) * 1.6 + Math.sin(a * 2.3) * 0.5, plats(i * 6.3) + Math.cos(a * 0.8) * 1.6, Math.atan2(Math.cos(a) * 2.2, -Math.sin(a * 0.8) * 1.3) + P, t, Math.min(1, (this.fjarran.position.z + 7 - plats(i * 6.3)) / 3));
      }
      fjaril.klart();
      for (let i = 0; i < N; i++) pos.set([(slump(i, 1) - 0.5) * 26 + Math.sin(t * 0.3 + i) * 1.5, 0.6 + slump(i, 2) * 5 + Math.sin(t * 0.5 + i * 3) * 0.5, plats(slump(i, 3) * LANGT + Math.sin(t * 0.2 + i))], i * 3);
      punkt.attributes.position.needsUpdate = true;
    });
  }

  lagg<T extends THREE.Object3D>(g: T, x: number, y: number, z: number): T {
    g.position.set(x, y, z);
    this.rot.add(g);
    this.bitar.push({ g, z });
    return g;
  }
  /** En ring runt något som går att använda. Se `ringar.ts` för hur de skiljer sig åt. */
  ring(r: number, vem: Vem, hur: Tryck, x: number, y: number, z: number, delar = 1) {
    const q = new Ring(r, vem, hur, delar), g = new THREE.Group();
    g.add(q.g);
    this.lagg(g, x, y, z);
    // En ring som flyttas medan man spelar syns där den är, inte där den byggdes.
    this.bitar.at(-1)!.ring = q.g;
    return q;
  }

  // ---------- Det som aldrig rör sig, hopslaget i bitar om 40 meter ----------
  private fast(b: Bana) {
    const F = new Map<number, { z: number; g: G }[]>(), tuvor: typeof F = new Map(), balar: typeof F = new Map();
    const till = (vart: typeof F) => (z: number, ...g: G[]) => {
      for (const q of g) for (const d of dela(q, z, vart !== tuvor)) {
        const n = Math.floor(d.z / BIT), rad = vart.get(n) ?? [];
        vart.set(n, rad);
        rad.push(d);
      }
    };
    const in_ = till(F), smatt = till(tuvor), halm = till(balar);
    const vaxt = (z: number, d: Delar) => (in_(z, ...d.stort), smatt(z, ...d.smatt), halm(z, ...(d.halm ?? [])));
    const hackar = new Map<number, G[]>(), pensel: Pensel = { stort: in_, smatt, vaxt }, luft = LANDSKAP[b.miljo];
    this.tillNederkanten = b.miljo === 'tradgard' || b.miljo === 'aker';
    if (b.miljo === 'aker') {
      aker(this, b, pensel);
      bygget(this, pensel);
      jattepumpan(this, pensel);
      bondgarden(this, pensel);
      vallningen(this, pensel);
      skogskanten(pensel, b);
    }
    const kapitel = KAPITELVYER[b.miljo];
    kapitel?.bygg(this, b, pensel);
    b.block.forEach((q: Block, i) => {
      if (kapitel?.block?.(this, q, i, pensel)) return;
      if (q.typ === 'mark') {
        if (b.miljo === 'tradgard') tradgardsmark(this, b, q, i, pensel);
      } else if (q.form === 'stenmur' || q.form === 'slant') mur(this, q, pensel);
      else if (q.typ === 'hylla') vaxt(q.z, flytta(q.form ? ATT_KLIVA_PA[q.form]!(q.b, q.topp, i) : klippa(q.b, q.d, q.topp, i), q.x, q.z, q.vrid));
      else if (q.topp < 3) {
        if (q.typ === 'hal' && q.d < 1) vaxt(q.z, flytta(stubbe(i), q.x, q.z - BO.r));
      } else if (b.miljo === 'tradgard' && (q.typ === 'mur' || q.typ === 'hal')) {
        const g = hackar.get(q.z) ?? [];
        hackar.set(q.z, g);
        const fran = q.x - q.b / 2, n = Math.max(1, Math.round(q.b / 0.42));
        if (q.typ === 'hal') g.push(pa(ring(0.62, 0.13, BLA, P), q.x, 0.5, 0.55), pa(boll(1, '#3f9a3c', 10), q.x, 2.4, 0, [0, 0, 0], [1, 1.1, 0.5]));
        else for (let k = 0; k < n; k++) for (const r of [-0.25, 0.25]) g.push(pa(stra(4.6 + slump(k, r + q.x) * 1.8, (slump(k, r + 3) - 0.5) * 1.6, STRAN[(k + (r > 0 ? 1 : 0)) % 3], 0.32), fran + ((k + 0.5) * q.b) / n, -0.1, r));
      }
    });
    for (const [vart, kant, material] of [[F, 0.05, malat], [tuvor, 0, malat], [balar, 0.05, halmfarg]] as const) vart.forEach((delar, n) => {
      if (!delar.length) return;
      const r = remsa(delar, (n + 1) * BIT, kant, material);
      this.rot.add(r.g);
      this.bitar.push({ ...r, z: (n + 0.5) * BIT, d: BIT });
      // Delarna behövs inte mer, och de väger lika mycket som allt som ritas.
      delar.length = 0;
    });
    // Häcken lägger sig så fort någon har tagit sig igenom, så att det syns var man ska ställa sig på andra sidan.
    // Vid en dörr blir det kvar lite högre gräs, så att den inte står ensam.
    hackar.forEach((g, z) => {
      const lag = this.v.portar.some((q) => q.p.block.z === z) ? 0.4 : 0.13;
      const m = this.lagg(sak(ihop(g), 0.05), 0, 0, z);
      this.uppdatera.push((_, dt) => {
        const mal = this.v.hundar.some((h) => h.z < z - 0.4 && h.z > z - 16) || this.v.hundar.every((h) => h.z < z) ? lag : 1;
        m.scale.y += (mal - m.scale.y) * Math.min(1, dt * 5);
      });
    });
    if (b.miljo === 'tradgard') {
      const vatten = new THREE.Mesh(new THREE.PlaneGeometry(400, b.zMax - b.zMin + 160).rotateX(-P / 2), vattenfarg);
      vatten.position.set(0, -1.15, (b.zMin + b.zMax) / 2);
      this.rot.add(vatten);
    }
    // Långt bort: kullar och moln som målade papperslager. De följer med, så att de alltid är lika långt borta.
    const kullar: G[] = [], moln: G[] = [], platt = () => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    for (const { farg, z, hojd } of luft.kullar) {
      const s = new THREE.Shape([new THREE.Vector2(-150, -4), ...Array.from({ length: 151 }, (_, i) => new THREE.Vector2(i * 2 - 150, hojd(i * 2 - 150))), new THREE.Vector2(150, -4)]);
      const topp = new THREE.Color(farg), c = new THREE.Color();
      kullar.push(pa(farga(new THREE.ShapeGeometry(s), (_, y) => c.set(luft.dis).lerp(topp, Math.max(0, Math.min(1, y / 9)))), 0, 0, z));
    }
    for (let i = 0; i < 9; i++)
      for (let k = 0; k < 5; k++) {
        const r = 2.6 + slump(i, k) * 2.6 - Math.abs(k - 2) * 0.5;
        // Ljusa upptill och svagt färgade i skuggan under.
        moln.push(pa(farga(new THREE.CircleGeometry(r, 24), (_, y) => luft.moln[y > -r * 0.2 ? 0 : 1]), (i - 4) * 25 + k * 3.3 - 6, 24 + slump(i, 9) * 13 + slump(i, k + 4) * 1.6, -127 + k * 0.05 + i * 0.3, [0, 0, 0], [1, 0.62, 1]));
      }
    const himmel = new THREE.Mesh(new THREE.SphereGeometry(170, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { df: dimma.farg },
      vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `${BRUS}uniform vec3 df;varying vec3 vP;
void main(){vec3 d=normalize(vP);float pensel=n3(d*vec3(5.,16.,5.))-.5;
vec3 f=mix(df,${glsl(luft.topp)},smoothstep(.04,.62,d.y+pensel*.09));
f=mix(f,${glsl(luft.glod)},smoothstep(.55,1.,dot(d,normalize(vec3(-.5,.34,-.8)))+pensel*.06)*smoothstep(.02,.2,d.y)*.75);
gl_FragColor=vec4(f,1.);
#include <colorspace_fragment>
}`,
    }));
    himmel.renderOrder = -1;
    const skyar = new THREE.Mesh(ihop(moln), platt());
    this.uppdatera.push((t) => (skyar.position.x = Math.sin(t * 0.012) * 14));
    this.fjarran.add(himmel, new THREE.Mesh(ihop(kullar), platt()), skyar);
    this.rot.add(this.fjarran);
    if (b.staket !== undefined) {
      // Samma plank som i resan till nästa kapitel, lika brett som åkern bakom, så att ingen ände syns från humlan. Bakom skymtar åkern, om någon ser över kanten.
      const z = b.staket, aker = new THREE.Mesh(farga(new THREE.PlaneGeometry(110, 60, 110, 1).rotateX(-P / 2).translate(0, 0.03, -30.4), (x) => (Math.floor(x / 1) % 2 ? '#c99a5b' : '#b8874c')), malat);
      this.lagg(heltStaket(31), 0, 0, z);
      this.lagg(aker, 0, 0, z);
    }
    dorrarna(this);
  }

  // ---------- Blommorna ----------
  /** Är någon hund så här nära, och kan den i så fall göra något här? Då rör sig saken lite och bjuder in. */
  lockar(x: number, z: number, r: number, far: (k: Varld['typer'][number]) => boolean = () => true) {
    return this.v.hundar.some((h, i) => !h.bubbla && !h.ombord && far(this.v.typer[i]) && Math.hypot(h.x - x, h.z - z) < r);
  }

  private rotvy = new Map<string, THREE.Object3D>();
  /** Andra saker som svansen kan hålla i, som spaken vid fårens grind. */
  readonly grepp = new Map<string, () => Grepp>();
  private blommor() {
    // Alla stjälkar delar på ett ritanrop.
    const med = this.v.blommor.filter((q) => !q.b.tulpan), stam = konturform(cyl(0.18, 0.24, 1, '#3f9a3c', 8).translate(0, -0.5, 0));
    const stjalkar = new THREE.InstancedMesh(stam, malat, med.length), stamkant = new THREE.InstancedMesh(stam, kontur(0.04), med.length), sm = new THREE.Matrix4();
    stamkant.instanceMatrix = stjalkar.instanceMatrix;
    stjalkar.frustumCulled = stamkant.frustumCulled = false;
    if (med.length) this.rot.add(stjalkar, stamkant);
    this.uppdatera.push(() => {
      med.forEach(({ b, dx }, i) => stjalkar.setMatrixAt(i, sm.makeScale(1, b.y + 1.2, 1).setPosition(b.x + dx, b.y - 0.22, b.z)));
      stjalkar.instanceMatrix.needsUpdate = true;
    });
    for (const q of this.v.blommor) {
      const { b } = q, vem = b.vackare ?? 'skall', f = b.tulpan ? BLAD[0] : VACKT[vem][this.v.blommor.indexOf(q) % 2];
      const g = new THREE.Group(), krona = new THREE.Group();
      // Bladen är mörkast vid mitten, med en ljus ådra och ljusa spetsar.
      const bas = new THREE.Color(f), c = new THREE.Color(), R = b.r * 0.5, bladton = (x: number, _y: number, z: number) => c.copy(bas).multiplyScalar(0.86 + 0.14 * Math.min(1, (z / R + 1) * 0.9)).lerp(VIT, Math.max(z > R * 0.62 ? 0.34 : 0, Math.abs(x) < R * 0.12 && z < R * 0.5 ? 0.24 : 0));
      const n = 8, form = konturform(pa(boll(R, bladton, 18), 0, 0, b.r * 0.52, [0, 0, 0], [0.8, 0.16, 1.05]));
      const blad = new THREE.InstancedMesh(form, malat, n), kant = new THREE.InstancedMesh(form, kontur(0.045), n), d = new THREE.Object3D();
      kant.instanceMatrix = blad.instanceMatrix;
      // Vattnet tar inte emot några skuggor, så bara tulpanen på land kastar en.
      blad.castShadow = !!b.tulpan;
      blad.receiveShadow = true;
      blad.frustumCulled = kant.frustumCulled = false;
      d.rotation.order = 'YXZ';
      krona.add(blad, kant);
      const mitten = new THREE.Mesh(ihop([pa(boll(b.r * 0.42, vem === 'skall' ? GULD : '#fff0b8', 14), 0, 0, 0, [0, 0, 0], [1, 0.32, 1]), ...Array.from({ length: 5 }, (_, i) => pa(boll(b.r * 0.2, '#4da63a', 8), Math.cos(i * 1.26) * b.r * 0.2, -b.r * 0.12, Math.sin(i * 1.26) * b.r * 0.2, [0, -i * 1.26, 0.5], [1.5, 0.35, 0.8]))]), malat);
      mitten.receiveShadow = true;
      krona.add(mitten);
      g.add(krona);
      this.lagg(g, b.x, b.y - 0.12, b.z);
      // Runt en stängd knopp ligger ringen för den som kan väcka den, så stor som blomman blir. Tulpanen behöver båda, och de på en ranka har sin ring vid ormbunken på land.
      const ranka = this.v.bana.rotter.find((r) => r.id === b.rot);
      const vag = new Ring(b.tulpan ? b.r + 0.95 : b.r, vem, 'klick'), hall = b.tulpan ? new Ring(b.r + 0.3, 'klibb', 'hall') : null;
      for (const r of [vag, hall]) if (r) (r.g.position.y = b.tulpan ? 0.18 : 0.1), g.add(r.g);
      let oppen = 0, lust = 0, blek = 0, varBlek = true;
      const ton = new THREE.Color();
      this.uppdatera.push((t, dt) => {
        // Snart stänger den: bladen fälls ihop i tre ryck, färgen bleknar och den gungar mer och mer.
        const varsel = Math.min(2.8, b.tid * 0.5), snart = q.kvar > 0 && !q.haller ? Math.max(0, 1 - q.kvar / varsel) : 0;
        const ryck = snart * 3, trapp = Math.min(1, (Math.floor(ryck) + Math.min(1, (ryck % 1) * 3.5)) / 3);
        oppen += ((q.kvar > 0 ? 1 - (snart && trapp * 0.55) : 0) - oppen) * Math.min(1, dt * 9);
        blek += ((snart ? 0.25 + trapp * 0.6 : 0) - blek) * Math.min(1, dt * 7);
        const skakar = snart ? Math.sin(t * 9) * (0.04 + trapp * 0.13) : 0;
        if (blek > 0.004 || varBlek) {
          varBlek = blek > 0.004;
          for (let i = 0; i < n; i++) blad.setColorAt(i, ton.setRGB(1, 1, 1).lerp(VISSEN, blek));
          blad.instanceColor!.needsUpdate = true;
        }
        const mal = b.tulpan ? 0.55 : 0;
        for (let i = 0; i < n; i++) {
          d.rotation.set(-(1.35 - oppen * (1.35 - mal)), (i * 2 * P) / n, 0);
          d.updateMatrix();
          blad.setMatrixAt(i, d.matrix);
        }
        blad.instanceMatrix.needsUpdate = true;
        krona.rotation.z = skakar;
        // När skallet når hit guppar knoppen.
        const redo = q.kvar <= 0 && oppen < 0.5 && !(b.blockas && !this.v.tung(b.blockas).klar), nara = ranka ? this.lockar(ranka.x, ranka.z, INST.forma.radie, (k) => k.formaga === vem) : this.lockar(b.x, b.z, INST.forma.radie + b.r, (k) => k.formaga === vem);
        lust += ((redo && nara ? 1 : 0) - lust) * Math.min(1, dt * 5);
        krona.scale.setScalar(0.62 + oppen * 0.38 + lust * Math.sin(t * 7) * 0.05);
        krona.position.y = b.tulpan ? 0.25 : (1 - oppen) * -0.15;
        // Ringen växer fram igen medan den stänger, för nu går den att väcka på nytt.
        vag.rita(t, dt, { visa: !ranka && (redo || snart > 0), nara });
        hall?.rita(t, dt, { visa: !this.v.ben.has(this.v.bana.ben.findIndex((g) => g.i === b.id)), nara: this.lockar(b.x, b.z, INST.forma.radie, (k) => k.formaga === 'klibb'), haller: this.v.hundar.some((h) => h.fast === b.id) });
        g.position.x = b.x + q.dx;
      });
    }
    // Rankan som håller ihop några blommor. Ormbunken med det gula bäret på land är där den växer.
    for (const r of this.v.bana.rotter) {
      const med = this.v.blommor.filter((q) => q.b.rot === r.id), R = 0.45;
      const snurra: [number, number, number][] = [[0, 0, 0], [-0.06, 0.5, 0], [-0.03, 0.95, 0], ...Array.from({ length: 16 }, (_, i): [number, number, number] => { const a = (i / 15) * 7.4, q = R * (1 - i / 21); return [R - Math.cos(a) * q, 1.25 + Math.sin(a) * q, 0]; })];
      // Tas den med munnen står ormbunken där rankan går ner i jorden, och den lösa änden ligger på marken bredvid.
      const [fx, fz] = r.mun ?? [r.x, r.z], tamp = r.mun ? new Tamp(this, 'klibb', [r.x, 0, r.z]) : null, fast = new THREE.Vector3();
      const g = this.lagg(sak(ihop([ror(snurra, 0.11, '#4f9f3c', 60), pa(boll(0.29, BARN, 16), R + 0.02, 1.24, 0.12), pa(boll(0.07, '#fff0b8', 8), R - 0.08, 1.36, 0.35), ...[0, 1, 2].map((i) => pa(storblad(0.9, 0.5, BUSK[i]), 0, -0.02, 0, [0, i * 2.1 + 0.6, 0]))]), 0.045), fx, 0, fz);
      // Ormbunken syns på lika långt håll som repet, annars hänger repet i luften.
      if (tamp) this.bitar.at(-1)!.d = 6;
      const krets = this.ring(1.05, 'klibb', 'hall', r.x, 0.06, r.z);
      this.rotvy.set(r.id, g);
      const vag: [number, number, number][] = [[fx, 0.06, fz], [fx + 0.7, 0.08, fz - 0.9]];
      med.forEach(({ b: q }, i) => {
        const fore = i ? med[i - 1].b : { x: vag[1][0], z: vag[1][2] };
        vag.push([(q.x + fore.x) / 2, i ? -0.75 : 0.02, (q.z + fore.z) / 2], [q.x, -0.3, q.z]);
      });
      const ranka = this.lagg(sak(ihop([ror(vag, 0.1, '#4f9f3c', 90), ...vag.slice(1).flatMap(([x, y, z], i) => [-1, 1].map((k) => pa(boll(0.2, STRAN[(i + 1) % 3], 8), x + k * 0.2, y + 0.06, z, [0, k * 0.7, 0], [1.2, 0.25, 0.65])))]), 0.035), 0, 0, 0);
      ranka.position.set(0, 0, 0);
      this.bitar.at(-1)!.z = med[0]?.b.z ?? r.z;
      this.uppdatera.push((t, dt) => {
        const haller = this.v.hundar.find((h) => h.fast === r.id), lust = this.lockar(r.x, r.z, INST.forma.radie, (k) => k.formaga === 'klibb');
        // Den böjer sig mot den som drar, och gungar när rätt hund är nära.
        const mal = haller ? klam((fx - haller.x) * 0.2, 0.32) : lust ? Math.sin(t * 4) * 0.09 : 0;
        g.rotation.z += (mal - g.rotation.z) * Math.min(1, dt * 9);
        ranka.position.y = haller ? Math.sin(t * 16) * 0.012 : 0;
        tamp?.rita(t, dt, fast.set(-0.03, 0.62, 0).applyEuler(g.rotation).add(g.position), haller ? this.v.hundar.indexOf(haller) : null);
        krets.rita(t, dt, { visa: true, nara: lust, haller: !!haller });
      });
    }
  }

  // ---------- Det som går att knuffa ----------
  private tungt() {
    this.v.tunga.forEach((q) => {
      if (q.t.groda) this.skidan(q);
      else if (q.t.farja) this.baten(q);
      else if (q.snigel) jattesnigeln(this, q);
      else puttsak(this, q);
    });
  }

  private baten(q: TungLage) {
    const { t } = q, g = byggBat(t.behov === 'stor' ? BARN : t.behov === 'liten' ? BLA : GULD), orkar = (k: { storlek: string }) => t.behov === 'bada' || k.storlek === t.behov;
    // Slipen går fram till strandkanten. Där tippar båten ner i vattnet.
    const KANT = t.till[1] + 2.1, glid = new Sjosattning(q.klar);
    this.lagg(byggSlip(t.z + 1.9 - KANT), t.x, 0, t.z + 1.9);
    this.vattenliv(q);
    this.lagg(g, q.x, 0, q.z);
    const bit = this.bitar.at(-1)!, [tx, tz] = t.till, langd = Math.hypot(tx - t.x, tz - t.z) || 1;
    // Var hunden ska sitta visas med dess egen tass på däcket.
    const platser = this.v.typer.map((k, i) => { const m = new THREE.Mesh(tassmarke(k.formaga, 1.5), malat); m.position.set(i ? 0.55 : -0.55, 1.02, 0.1); g.add(m); return m; });
    let lust = 0;
    this.uppdatera.push((time, dt) => {
      const p = g.position, slag = glid.steg(KANT - q.z, q.klar, dt);
      bit.z = p.z; // båten åker långt från sin startplats
      if (slag) for (const s of [-1, 0, 1]) this.puff(q.x + s * 0.9, -0.9, q.z + (slag === 'bogen' ? -2.1 : 1.3), s ? '#e4f9fd' : '#bfeaf6', slag === 'bogen' ? 9 : 5, slag === 'bogen' ? 5.5 : 3.5);
      // Vaggar åt det håll den kan knuffas när rätt hund står bredvid.
      lust += ((!q.klar && !q.knuffas && this.lockar(q.x, q.z, t.r + 2.2, orkar) ? 1 : 0) - lust) * Math.min(1, dt * 5);
      const ut = lust * Math.max(0, Math.sin(time * 5)) * 0.13;
      p.set(q.x + ((tx - t.x) / langd) * ut, glid.hojd, q.z + ((tz - t.z) / langd) * ut + glid.fram);
      if (q.klar) this.gupp(q, g, platser, time, dt);
      else platser.forEach((m) => (m.visible = false));
      g.rotation.x = -glid.lut + (q.klar ? g.rotation.x : 0);
      g.scale.setScalar(1 + (q.knuffas ? Math.sin(time * 14) * 0.015 : 0));
    });
  }

  /** Båten guppar i vattnet. Medan den väntar pulserar platserna på däcket, och när den åker skummar det bakom den. */
  private gupp(q: TungLage, g: THREE.Object3D, platser: THREE.Mesh[], t: number, dt: number) {
    const aker = q.over > 0 && q.over < 1, k = aker ? 2 : 1;
    // Den lutar och vrider sig åt det håll hundarna lutar sig.
    g.rotation.set(Math.sin(t * 1.3) * 0.02 * k, -q.bat.lut * 0.3, Math.sin(t * 1.7) * 0.03 * k - q.bat.lut * INST.bat.luta);
    platser.forEach((m, i) => {
      const h = this.v.hundar[i];
      m.visible = !q.over && !(h.y > 0.1 && Math.hypot(h.x - q.x, h.z - q.z) < q.t.r + 0.1);
      m.scale.setScalar(1 + Math.sin(t * 5 + i) * 0.1);
    });
    this.skumTid -= dt;
    if (!aker || this.skumTid > 0) return;
    this.skumTid = 0.12;
    for (const s of [-1, 1]) this.puff(q.x + s * 0.8 - q.bat.lut * 0.4, -0.95, q.z + 1.7, '#e4f9fd', s * q.bat.lut < -0.4 ? 3 : 1, 1.6);
  }
  private skumTid = 0;
  /** Näckrosor längs båtens väg, och tre fiskar som skuttar bredvid medan den åker. */
  private vattenliv(q: TungLage) {
    const [x, z] = q.t.till, till = q.t.farja![1];
    const rosor = new Nackrosor(z, till), blad = this.lagg(rosor.g, x, 0, 0);
    Object.assign(this.bitar.at(-1)!, { z: (z + till) / 2, d: z - till });
    const fiskar = ['#ff8f4d', '#ffc23d', '#ff7a6b'].map((f, i) => ({ g: this.lagg(byggFisk(f), x, -9, z), fran: 0.12 + i * 0.24, s: i % 2 ? 1 : -1, uppe: false, over: false, bredvid: 0 }));
    fiskar.forEach((_, i) => Object.assign(this.bitar.at(-1 - i)!, { z: (z + till) / 2, d: z - till }));
    this.uppdatera.push((_, dt) => {
      if (blad.visible) rosor.rita(q.x - x, q.klar ? q.z : 99, q.t.r, dt);
      for (const f of fiskar) {
        const k = q.over > 0 && q.over < 1 ? (q.over - f.fran) / 0.17 : -1, uppe = k > 0 && k < 1, fx = (uppe && !f.uppe ? (f.bredvid = q.x) : f.bredvid) + f.s * (2.1 + k * 0.9), fz = z + (till - z) * (f.fran + 0.1) - 1.5 - k * 2.6;
        // Den tänds och släcks djupt nere, så att den kommer upp genom vattnet och dyker ner i det igen.
        const fy = -2.1 + Math.sin(k * P) * 3.2, over = uppe && fy > -1.2;
        if (over !== f.over) this.puff(fx, -0.95, fz, '#e4f9fd', 7, 3);
        (f.uppe = uppe), (f.over = over);
        f.g.visible = uppe;
        f.g.scale.setScalar(1.25);
        f.g.position.set(fx, fy, fz);
        f.g.rotation.set(-Math.cos(k * P) * 1.1, P - f.s * 0.33, 0, 'YXZ');
      }
    });
  }

  /** Ärtskidan står upp vid stranden. Grodan hoppar närmare för varje skall och till sist upp på den, så att den välter och blir en bro. */
  private skidan(q: TungLage) {
    const { t } = q, bro = t.bro!, L = bro.d, z0 = bro.z - L / 2, platser = t.groda!, LIGG = P / 2;
    const skida = this.lagg(sak(ihop([
      pa(piller(1, L - 2.4, '#62b046'), 0, L / 2, 0, [0, 0, 0], [1.25, 1, 0.5]), ...[0, 1, 2, 3, 4].map((i) => pa(boll(0.8, '#92d766', 16), 0, L * (0.15 + 0.175 * i), 0, [0, 0, 0], [1.12, 0.98, 0.78])),
      ...[-1, 1].map((k) => pa(cyl(0.05, 0.05, L - 1.8, '#4a8f38', 6), k * 1.2, L / 2, 0)), pa(farga(new THREE.ConeGeometry(0.55, 0.7, 10), '#4a8f38'), 0, L - 0.3, 0, [P, 0, 0], [1.4, 1, 0.8]), ror([[0, L - 0.2, 0], [0.1, L + 0.25, 0], [0.4, L + 0.4, 0], [0.5, L + 0.15, 0]], 0.09, '#4a8f38', 12),
    ]), 0.06), bro.x, 0, z0);
    this.bitar.at(-1)!.d = L * 2;
    // En sten och lite jord, så att den ser ut att växa där.
    this.lagg(sak(ihop([pa(boll(0.75, '#b8b1a2', 14), platser[1][0] - bro.x, 0.12, platser[1][2] - z0, [0, 0.4, 0], [1.1, 0.55, 0.95]), pa(boll(1.3, '#80522e', 14), 0, 0, -0.1, [0, 0, 0], [1.25, 0.2, 0.8])])), bro.x, 0, z0);
    // Ett enda skall räcker, så ringen är tunn.
    const krets = this.ring(1, 'skall', 'klick', platser[0][0], 0.06, platser[0][2]);
    const gr = this.grodor.reduce((a, b) => (Math.hypot(a.x - platser[0][0], a.z - platser[0][2]) < Math.hypot(b.x - platser[0][0], b.z - platser[0][2]) ? a : b));
    gr.styrs = !q.klar;
    let v = q.klar ? LIGG : -0.1, fart = 0, darr = 0, nyss = 0, nere = q.klar, landat = q.klar, efter = 0;
    const hopp = { fran: new THREE.Vector3(...platser[0]), till: new THREE.Vector3(...platser[0]), f: 1, h: 1, tid: 0.5 }, rida = new THREE.Vector3();
    const hoppa = (till: THREE.Vector3, h: number, tid: number) => { hopp.fran.copy(gr.d.g.position); hopp.till.copy(till); hopp.f = 0; hopp.h = h; hopp.tid = tid; };
    const pa_ = () => rida.set(bro.x, Math.cos(v) * 6 + Math.sin(v) * 0.55, z0 + Math.sin(v) * 6 - Math.cos(v) * 0.55);
    this.uppdatera.push((tid, dt) => {
      const faller = q.fall > 0, nr = faller ? platser.length : Math.floor(q.f * platser.length + 1e-3);
      if (gr.styrs && nr !== nyss) {
        nyss = nr;
        darr = 1;
        if (faller) hoppa(pa_(), 1.2, 0.45);
        else hoppa(new THREE.Vector3(...platser[nr]), 1.3, 0.42);
      }
      darr = Math.max(0, darr - dt * 1.4);
      if (faller && !landat) {
        // Reglerna bestämmer hur den faller, för ingen kan gå på den innan den ligger ner. Sedan guppar den till i vattnet.
        if (!q.klar) v = FALL[Math.max(0, q.fall - 2)] + (FALL[q.fall - 1] - FALL[Math.max(0, q.fall - 2)]) * this.andel;
        else {
          if (!nere) {
            for (let i = 0; i < 5; i++) this.puff(bro.x + (i % 2 ? 1.3 : -1.3), -0.6, z0 + 1.5 + i * 2, '#d6f7ff', 5, 5);
            fart = -0.75;
            nere = true;
          }
          v = Math.min(LIGG, v + (fart += 6.7 * dt) * dt);
          landat = v >= LIGG && fart > 0;
        }
      }
      skida.rotation.set(v + (faller ? 0 : Math.sin(tid * 1.1) * 0.012), 0, Math.sin(tid * 22) * 0.035 * darr);
      skida.position.y = -0.3 * Math.max(0, Math.sin(v));
      krets.rita(tid, dt, { visa: !faller && q.grodTid === null, nara: this.lockar(platser[0][0], platser[0][2], INST.forma.radie, (k) => k.formaga === 'skall') });
      if (!gr.styrs) return;
      const nu = platser[Math.min(platser.length - 1, nr)], redo = !faller && this.lockar(nu[0], nu[2], INST.forma.radie, (k) => k.formaga === 'skall');
      if (hopp.f < 1) {
        hopp.f = Math.min(1, hopp.f + dt / hopp.tid);
        if (faller && !landat) hopp.till.copy(pa_());
        gr.d.g.position.lerpVectors(hopp.fran, hopp.till, hopp.f).y += Math.sin(hopp.f * P) * hopp.h;
        if (landat && hopp.f >= 1) gr.styrs = false;
      } else if (faller && !landat) gr.d.g.position.copy(pa_());
      else if (landat && (efter += dt) > 0.7) hoppa(new THREE.Vector3(...platser[0]), 2.4, 0.8);
      this.sitt(gr, tid, dt, hopp.f < 1 ? Math.sin(hopp.f * P) : 0, redo);
    });
  }

  // ---------- Humlan ----------
  private humla() {
    const h = this.v.bana.humla;
    if (!h) return;
    const { g, inre, vingar, armar } = byggHumla(), H = INST.humla;
    this.rot.add(g);
    let lx = h.x, ly = h.y, borta = this.v.humla.framme ? 99 : 0, vingtakt = 0, slag = 0, efter = 9, pollen = 0;
    // Avskedet, räknat från landningen: upp och fram, vinka, en sväng förbi kameran och iväg över trädtopparna.
    const vag = new THREE.CatmullRomCurve3([[0, LANDAR, 0], [1.2, 3.4, -3.6], [2.6, 3.7, -6.2], [5.4, 3.2, -4.6], [5.6, 4.4, -1], [1.4, 6.2, 0.4], [-4.4, 7.6, -4], [-7.5, 10.5, -14], [-8.5, 16, -32], [-8, 22, -56]].map(([x, y, z]) => new THREE.Vector3(x, y, h.slut + z)), false, 'centripetal');
    const VINKA = [0.9, 2.7], HIT = 0.155, plats = new THREE.Vector3(), rikt = new THREE.Vector3(), mjuk = (t: number, a: number, b: number) => { const f = Math.max(0, Math.min(1, (t - a) / (b - a))); return f * f * (3 - 2 * f); };
    this.uppdatera.push((t, dt) => {
      const q = this.v.humla, s = Math.max(dt, 0.001), f = Math.min(1, dt * 6), sats = q.flyger ? 0 : Math.min(1, q.sats / H.satsTid);
      if (q.framme) borta += dt;
      const nara = this.v.hundar[0].z - q.z;
      // Bortom dimman syns den inte, och den är en av de tyngsta sakerna i bilden.
      g.visible = borta < 6 && nara < 60 && (q.framme || !this.kamera || this.kamera.position.z - q.z - 3 < dimma.langt.value);
      if (!q.framme) {
        g.position.set(q.x, q.y + (q.flyger ? Math.sin(t * 3) * 0.08 : 0), q.z);
        g.rotation.z += (klam(((lx - q.x) / s) * 0.07, 0.4) + q.skak - g.rotation.z) * (q.kast ? 1 : f);
        g.rotation.x += (klam(((q.y - ly) / s) * 0.06, 0.3) + (q.fastnat ? Math.sin(t * 9) * 0.1 : 0) + (q.flyger && q.tid < 0.5 ? 0.25 : 0) - g.rotation.x) * f;
      } else {
        const ivag = Math.max(0, borta - VINKA[1]) / 3, u = borta < VINKA[0] ? mjuk(borta, 0, VINKA[0]) * HIT : Math.min(1, HIT + (1 - HIT) * (ivag * ivag * 0.55 + ivag * 0.45));
        vag.getPointAt(u, plats);
        vag.getTangentAt(u, rikt);
        const vinkar = mjuk(borta, 0.5, VINKA[0]) * (1 - mjuk(borta, VINKA[1] - 0.1, VINKA[1] + 0.35));
        g.position.copy(plats).y += Math.sin(t * 3.2) * 0.16 * vinkar;
        // Den vänder sig om mot hundarna medan den vinkar, och följer sedan svängen.
        const mal = vinkar > 0.02 && borta < VINKA[1] ? P * 0.93 : Math.atan2(-rikt.x, -rikt.z), d = mal - g.rotation.y, v = Math.atan2(Math.sin(d), Math.cos(d));
        g.rotation.y += v * Math.min(1, dt * 7);
        g.rotation.z += (klam(v * 1.2, 0.7) + Math.sin(t * 3.2) * 0.1 * vinkar - g.rotation.z) * f;
        g.rotation.x += (klam(rikt.y * 0.8, 0.5) * (1 - vinkar) - g.rotation.x) * f;
        armar.forEach(({ a, s: sida }) => (a.rotation.z = sida < 0 ? -vinkar * (2.3 + Math.sin(t * 11) * 0.42) : vinkar * 0.3));
        if (borta > VINKA[1] && borta < 5.4 && (pollen -= dt) < 0) {
          pollen = 0.05;
          this.puff(g.position.x, g.position.y - 0.3, g.position.z, slump(Math.floor(t * 20)) > 0.4 ? '#ffd257' : '#fff3c4', 1, 1.2);
        }
      }
      lx = q.x;
      ly = q.y;
      // Andas medan den väntar, hukar sig före starten och surrar så att hela kroppen darrar när den flyger.
      const andas = Math.sin(t * 2.4) * 0.018, luft = q.flyger || q.kast > 0 || q.framme, ihop_ = Math.sin(Math.min(1, sats * 1.15) * P * 0.5) * (sats < 0.87 ? 1 : (1 - sats) / 0.13) * 0.17 - (q.flyger ? Math.max(0, 1 - q.tid / 0.45) * 0.14 : 0);
      inre.scale.set(1.22 * (1 + andas + ihop_ * 0.6), 1.22 * (1 - andas - ihop_), 1.22 * (1 + andas + ihop_ * 0.5));
      inre.position.y = luft || sats ? Math.sin(t * 60) * (0.012 + sats * 0.02) : 0;
      inre.position.x = sats ? Math.sin(t * 47) * 0.025 * sats : 0;
      vingtakt += ((luft ? 1 : sats) - vingtakt) * Math.min(1, dt * 12);
      ljud.humla(vingtakt * (q.kast ? 1.25 : 1), g.visible ? vingtakt * (q.framme ? Math.max(0, 1 - Math.max(0, borta - VINKA[1]) / 2.4) : 1) : 0);
      slag += dt * (1.7 + 36.3 * vingtakt);
      vingar.forEach(({ v, s: sida, fram }) => (v.rotation.z = sida * (0.34 - vingtakt * 0.04 + Math.sin(slag + (fram ? 0 : 0.7)) * (0.06 + vingtakt * 0.54))));
      // Draget: gräset viker sig bort, dammet yr i en ring och strån virvlar upp när den lyfter.
      efter = q.flyger ? efter + dt : sats ? 0 : 9;
      const drag = q.flyger ? Math.max(0, 1 - efter / 0.9) : q.kast ? 0.8 : q.framme && borta < 1.4 ? 0.8 * (1 - borta / 1.4) : sats * sats * 0.75;
      vinddrag.value.set(g.position.x, g.position.z, drag);
      if (sats > 0.25 && (pollen -= dt) < 0) {
        pollen = 0.045;
        const a = t * 9, r = 1.5 + sats * 0.8;
        this.puff(q.x + Math.cos(a) * r, h.y - 0.3, q.z + Math.sin(a) * r, slump(Math.floor(t * 30)) > 0.5 ? '#efe0b4' : '#a6d85f', 1, 2.6 * sats);
      }
    });
    this.lyft = () => {
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * P * 2;
        this.kasta(h.x + Math.cos(a) * 1.5, h.y - 0.3, h.z + Math.sin(a) * 1.5, Math.cos(a) * (3.4 + slump(i, 4) * 2), 1.6 + slump(i, 5) * 2.8, Math.sin(a) * (3.4 + slump(i, 6) * 2), ['#efe0b4', '#8fcf55', '#fff6dc', '#ffd257'][i % 4], 1.1 + slump(i, 7) * 0.9);
      }
    };
    hindren(this, h);
  }

  // ---------- Godis och guldben ----------
  private godis() {
    const { godis, ben } = this.v.bana, n = godis.length;
    if (!n) return;
    const m = new THREE.InstancedMesh(konturform(benform('#ffc21f')), new THREE.MeshBasicMaterial({ vertexColors: true }), n), punkt = new THREE.BufferGeometry();
    const kant = new THREE.InstancedMesh(m.geometry, kontur(0.022), n);
    kant.instanceMatrix = m.instanceMatrix;
    kant.frustumCulled = m.frustumCulled = false;
    // Benen syns alltid, även mitt i ett titthål.
    kant.userData.hel = true;
    this.rot.add(kant);
    const pos = new Float32Array(n * 3);
    punkt.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const glansen = new THREE.PointsMaterial({ map: sken, size: 1.9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const krymp = new THREE.BufferAttribute(new Float32Array(n), 1);
    punkt.setAttribute('krymp', krymp);
    glansen.onBeforeCompile = (s) => void (s.vertexShader = 'attribute float krymp;\n' + s.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize*=krymp;\n#include <logdepthbuf_vertex>'));
    const glans = new THREE.Points(punkt, glansen);
    // Ett ben som kameran åker förbi får aldrig fylla bilden. Platsen är kamerans i förra bilden, för kapitlen flyttar den efter det här.
    const oga = new THREE.Vector3(0, 1e4, 0), glidande = (v: number, [a, b]: readonly [number, number]) => { const f = Math.max(0, Math.min(1, (v - a) / (b - a))); return f * f * (3 - 2 * f); };
    const nara = (p: THREE.Vector3, stort = 1) => {
      const d = p.distanceTo(oga);
      // I en scen kan hundarna vara någon annanstans, och då räknas bara avståndet till kameran.
      if (this.film) return glidande(d / stort, NARA_BEN.bort);
      return d > NARA_BEN.bort[1] * stort ? 1 : Math.max(glidande(d / stort, NARA_BEN.bort), glidande(d / Math.min(...this.v.hundar.map((h) => Math.hypot(h.x - oga.x, h.y - oga.y, h.z - oga.z))), NARA_BEN.del));
    };
    m.onBeforeRender = (_r, _scen, kam) => void oga.setFromMatrixPosition(kam.matrixWorld);
    // Byter kameran eller hundarna plats i ett steg växer och krymper benen ändå mjukt.
    const hel = new Map<number, number>(), mjukt = (nyckel: number, dt: number, mal: number) => { const f = hel.get(nyckel), n = f === undefined ? mal : f + (mal - f) * Math.min(1, dt * 9); hel.set(nyckel, Math.abs(mal - n) < 0.01 ? mal : n); return hel.get(nyckel)!; };
    glans.frustumCulled = false;
    this.rot.add(m, glans);
    const jord = new Map(this.v.jord.map((j) => [j.godis, { j, ...benet(this, j, 0) }]));
    // Benet på en blomma svävar ovanför knoppen och sjunker ner när den öppnar sig. Alla ben syns från början.
    const pablomma = godis.map((g) => this.v.blommor.find((q) => !q.b.tulpan && Math.hypot(g.x - q.b.x, g.z - q.b.z) < 0.5)), fram = godis.map((_, i) => (pablomma[i] ? 0 : 1));
    // Benen man styr mot uppe på pumpan är stora och syns på långt håll.
    const rull = this.v.bana.rull, stor = godis.map((g) => (rull && g.z < rull.hinder[0].z - 4 && g.z > rull.slut ? 2.5 : 1));
    const d = new THREE.Object3D(), tagen = godis.map((_, i) => (this.v.godis.has(i) ? 9 : 0));
    this.uppdatera.push((t, dt) => {
      const zMitt = (this.v.hundar[0].z + this.v.hundar[1].z) / 2;
      // I en scen åker kameran runt på egen hand, ibland långt från hundarna. Då är det den som avgör vilka ben som är nära nog att ritas.
      const egenKamera = this.film || Math.abs(oga.z - zMitt) > 30;
      let antal = 0;
      godis.forEach((g, i) => {
        if (this.v.godis.has(i)) tagen[i] += dt * 3;
        const q = pablomma[i];
        if (q) fram[i] += ((q.kvar > 0 ? 1 : 0) - fram[i]) * Math.min(1, dt * 7);
        const egen = g.egen ? this.egenplats('godis', i) : null, [x, y, z] = egen ?? [g.x, g.y, g.z];
        const syns = (egenKamera ? Math.abs(z - oga.z) < 60 : z - zMitt < 18 && zMitt - z < 60) && tagen[i] < 1 && (!g.egen || !!egen) && (tagen[i] > 0 || this.v.finns('godis', i));
        d.position.set(x, y + Math.sin(t * 1.8 + i) * 0.1 + tagen[i] * 2, z);
        d.rotation.set(0, t * 1.1 + i, 0.5);
        if (egen?.[3] !== undefined && !tagen[i]) (d.position.y = y), d.rotation.set(0, egen[3], 0);
        if (g.sticker) (d.position.y = y + tagen[i] * 2), d.rotation.set(0, i * 2.1 + tagen[i] * 5, 1.12);
        if (q) d.position.y += (1 - fram[i]) * 0.75;
        const k = jord.get(i), j = k?.j, tung = g.under && this.v.tung(g.under);
        if (tung && !tung.klar && !tagen[i]) sticker(tung, d);
        if (j && !j.klar) {
          const sitter = benet(this, j, t);
          for (const s of ['y', 'lutar', 'vrid'] as const) k[s] += (sitter[s] - k[s]) * Math.min(1, dt * 9);
          d.position.set(g.x, k.y, g.z);
          d.rotation.set(0, k.vrid, k.lutar + sitter.ruskar);
        } else if (j && j.tid > 0) {
          const f = 1 - j.tid / INST.handling.fyndTid;
          d.position.y = k.y + (g.y - k.y) * f + Math.sin(f * P) * 2;
          d.rotation.set(0, k.vrid, k.lutar + f * P * 4);
        }
        if (!syns) return;
        const narhet = mjukt(i, dt, nara(d.position) * this.imorkret(d.position.z));
        d.scale.setScalar(1.45 * stor[i] * (1 - tagen[i]) * narhet);
        krymp.setX(antal, narhet);
        d.updateMatrix();
        m.setMatrixAt(antal, d.matrix);
        pos.set(d.position.toArray(), antal++ * 3);
      });
      // Bara de ben som är i närheten ritas.
      m.count = kant.count = antal;
      punkt.setDrawRange(0, antal);
      m.visible = kant.visible = glans.visible = antal > 0;
      m.instanceMatrix.needsUpdate = true;
      punkt.attributes.position.needsUpdate = krymp.needsUpdate = true;
    });
    ben.forEach((b, i) => {
      const g = sak(benform('#ffd257'), 0.03), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sken, transparent: true, opacity: 0.5, depthWrite: false }));
      s.scale.setScalar(0.72); // lagom, så att det aldrig når ner i marken och får en rak kant
      g.add(s);
      this.lagg(g, b.x, b.y, b.z);
      // Ett ben som åker med något, som på Månens lilla planet, syns där det är och inte där det började.
      this.bitar.at(-1)!.ring = g.children[0];
      let borta = this.v.ben.has(i) ? 1 : 0;
      this.uppdatera.push((t, dt) => {
        if (this.v.ben.has(i)) borta = Math.min(1, borta + dt * 1.5);
        const last = !this.v.ben.has(i) && !this.v.finns('ben', i), tung = b.under && !borta ? this.v.tung(b.under) : null;
        const egen = b.egen ? this.egenplats('ben', i) : null;
        if (egen) (g.position.x = egen[0]), (g.position.z = egen[2]);
        g.position.y = (egen ? egen[1] : b.y) + 0.3 + Math.sin(t * 1.6) * 0.15 + borta * 3;
        g.rotation.set(0, t * 1.6, 0);
        if (b.under) (g.position.x = b.x), (g.position.z = b.z);
        if (tung && !tung.klar) sticker(tung, g, 1.3);
        g.scale.setScalar(last || (b.egen && !egen) ? 0 : 2.6 * (1 - borta) * mjukt(-1 - i, dt, nara(g.position, 1.3) * this.imorkret(g.position.z)));
        // Det som är krympt till inget ska inte heller kosta något att rita.
        for (const del of g.children) del.visible = g.scale.x > 0;
      });
    });
  }

  // ---------- Vattenskålar, hyss och den hittade saken ----------
  private smatt() {
    vattenskalar(this);
    frukterna(this);
    this.v.bana.hyss.forEach((h, nr) => {
      if (KAPITELVYER[this.v.bana.miljo]?.hyss?.(this, h, nr)) return;
      if (h.typ === 'pol') {
        // Våt lera: ojämn kant, mörk mitt och blänk, så att den inte liknar en jordhög.
        const flack = (r: number, y: number, f: string, n: number, x = 0, z = 0) => {
          const form = new THREE.Shape(Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * 2 * P, q = r * (1 + 0.09 * Math.sin(a * 3 + n) + 0.05 * Math.sin(a * 7 + n * 2)); return new THREE.Vector2(Math.cos(a) * q + x, Math.sin(a) * q + z); }));
          return farga(new THREE.ShapeGeometry(form).rotateX(-P / 2).translate(0, y, 0), f);
        };
        this.lagg(new THREE.Mesh(ihop([flack(h.r * 1.08, 0, '#8d6238', 1), flack(h.r * 0.94, 0.012, '#5d3a20', 1), flack(h.r * 0.7, 0.024, '#6f4728', 4, 0.1, 0.1), ...[[-0.4, 0.45, 0.3], [0.1, 0.62, 0.13], [0.5, -0.35, 0.18]].map(([x, z, r], i) => flack(h.r * r, 0.036, i ? '#c79b6c' : '#b98a5b', i + 2, x * h.r, z * h.r)), ...[[0.45, 0.2], [-0.3, -0.4], [-0.6, 0]].map(([x, z], i) => pa(boll(0.12 + i * 0.03, '#7d5230', 9), x * h.r, 0.02, z * h.r, [0, 0, 0], [1, 0.6, 1]))]), malat), h.x, 0.03, h.z);
      }
      else if (h.typ === 'svamp' && h.hopp) {
        const over = this.v.bana.block.filter((q) => q.typ === 'mur' && q.z < h.z && h.z - q.z < 6)[0];
        hoppsvamp(this, h, nr, over ? { z: over.z, topp: over.topp } : null);
      } else if (h.typ === 'svamp') this.studs.push({ g: this.lagg(byggSvamp(h.r), h.x, 0, h.z), x: h.x, z: h.z, f: 0 });
      else {
        const d = byggGroda();
        this.lagg(d.g, h.x, 0, h.z);
        const fint: THREE.Object3D[] = [];
        d.g.traverse((o) => o.userData.kontur && fint.push(o));
        this.grodor.push({ d, fint, x: h.x, z: h.z, f: 0, styrs: false });
      }
    });
    this.uppdatera.push((t, dt) => {
      for (const s of this.studs) {
        s.f = Math.max(0, s.f - dt * 1.6);
        // Svampen guppar mjukt när någon är nära och trycks ihop när den används.
        const q = !s.f && this.lockar(s.x, s.z, 5) ? Math.sin(t * 6) * 0.06 : Math.sin(s.f * P * 3) * 0.25 * s.f;
        s.g.scale.set(1 + q, 1 - q * 1.3, 1 + q);
      }
      for (const s of this.grodor) {
        // Från humlan syns grodan långt i förväg. Konturerna är då tunnare än en bildpunkt.
        const nara = this.v.hundar.some((h) => Math.abs(h.z - s.z) < 24);
        for (const o of s.fint) o.visible = nara;
        if (s.styrs) continue;
        // Ett skall och grodan gör en volt.
        s.f = Math.max(0, s.f - dt * 1.25);
        const f = 1 - s.f, v = s.f ? f * f * (3 - 2 * f) * 2 * P : 0, hojd = s.f ? Math.sin(f * P) * 2 : 0;
        s.d.g.position.set(s.x, hojd, s.z);
        s.d.inre.rotation.x = -v;
        s.d.inre.position.set(0, 0.6 * (1 - Math.cos(v)), 0.6 * Math.sin(v));
        this.sitt(s, t, dt, hojd / 2, this.lockar(s.x, s.z, 6, (k) => k.formaga === 'skall'));
      }
    });
    const k = this.v.bana.sak;
    if (k) {
      // Husses handske eller stövel, blå och vit, tappad på väg ut. Den ligger kvar medan de nosar på den.
      const g = new THREE.Group(), stovel = k.typ === 'stovel', egen = KAPITELVYER[this.v.bana.miljo]?.sak?.(), h = egen?.form ?? (stovel ? byggStovel() : byggHandske()), vrid = egen?.vrid ?? (stovel ? 1.12 : P * 0.86);
      if (!egen) h.position.z = stovel ? -0.45 : -0.2;
      if (!egen) h.rotation.set(stovel ? 0 : -0.12, 0, 0.06);
      g.add(h);
      g.scale.setScalar(1.35);
      const y = k.y ?? 0;
      this.lagg(g, k.x, y, k.z);
      let gladje = 0;
      // En tunn ring för var och en, i samma takt: tryck tillsammans. Den som nyss har tryckt lyser tills vännen också hinner.
      const ringar = (['skall', 'klibb'] as const).map((f, i) => ({ q: this.ring(1.75 + i * 0.75, f, 'klick', k.x, y + 0.07 + i * 0.01, k.z - 0.1), hund: this.v.typer.findIndex((q) => q.formaga === f), farg: VEMFARG[f], sett: -1, lyser: 0 }));
      this.uppdatera.push((t, dt) => {
        // Den vinkar lite med fingrarna i vinden tills hundarna är där, och hoppar till när de hittar den.
        gladje = this.v.sakHittad ? gladje + dt : 0;
        const hopp = Math.max(0, Math.sin(Math.min(1, gladje / 0.55) * P));
        g.position.y = y + hopp * 0.9 + (this.v.sakHittad ? 0 : Math.max(0, Math.sin(t * 2.4)) * 0.16);
        g.rotation.set(this.v.sakHittad ? 0 : Math.max(0, Math.sin(t * 2.4)) * 0.07, vrid + Math.sin(t * 1.1) * 0.03 + hopp * 0.4, 0);
        // Den trycks ihop i takt med ringarna.
        const visa = gladje > 0.7 && !this.v.klar && KAPITELVYER[this.v.bana.miljo]?.ylring?.(this.v) !== false, s = visa ? pulsen(t) * 0.09 : 0;
        g.scale.set(1.35 * (1 + s), 1.35 * (1 - s * 2.4), 1.35 * (1 + s));
        for (const r of ringar) {
          const antal = this.v.hundar[r.hund].antalFormaga;
          if (antal !== r.sett && r.sett >= 0 && visa) (r.lyser = 1), this.puff(k.x, y + 0.9, k.z, r.farg, 8, 3);
          r.sett = antal;
          r.lyser = Math.max(0, r.lyser - dt / INST.samtidigt);
          r.q.rita(t, dt, { visa, nara: true, haller: r.lyser > 0 });
        }
      });
    }
  }
  /** Svamparna som fjädrar när någon studsar på dem. */
  readonly studs: { g: THREE.Object3D; x: number; z: number; f: number }[] = [];
  private grodor: { d: ReturnType<typeof byggGroda>; fint: THREE.Object3D[]; x: number; z: number; f: number; styrs: boolean }[] = [];
  /** Grodan andas med halsen, blinkar och vänder sig mot närmaste hund. luft: 0 = sitter, 1 = mitt i hoppet. */
  private sitt({ d }: { d: ReturnType<typeof byggGroda> }, t: number, dt: number, luft: number, redo: boolean) {
    const p = d.g.position, h = this.v.hundar.reduce((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b));
    if (!luft && Math.hypot(h.x - p.x, h.z - p.z) < 14) {
      const mal = Math.atan2(h.x - p.x, h.z - p.z) - d.g.rotation.y;
      d.g.rotation.y += Math.atan2(Math.sin(mal), Math.cos(mal)) * Math.min(1, dt * 5);
    }
    // Halsen går fortare när någon är nära, men takten byts mjukt. Annars hoppar den mitt i ett andetag.
    const q = (d.hals.userData.kvack ??= { fas: t * 1.8, iver: 0 }) as { fas: number; iver: number };
    q.iver += ((redo ? 1 : 0) - q.iver) * Math.min(1, dt * 5);
    q.fas += dt * (1.8 + 3.2 * q.iver);
    const kvack = Math.max(0, Math.sin(q.fas)) ** 2;
    d.hals.scale.setScalar(0.75 + kvack * (0.4 + 0.35 * q.iver));
    d.ogon.scale.y = (t * 0.29 + p.x) % 1 < 0.04 ? 0.12 : 1;
    d.inre.scale.set(1.15 * (1 + kvack * 0.05 * q.iver - luft * 0.06), 1.15 * (1 - kvack * 0.05 * q.iver + luft * 0.16), 1.15);
    for (const b of d.bak) b.rotation.x = luft * 1.35;
  }

  /** Ett litet moln av bollar: varje handling ska synas. */
  puff(x: number, y: number, z: number, farg: string, n = 8, kraft = 3) {
    const c = new THREE.Color(farg);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 7, plats = this.partiklar.length < 90 ? this.partiklar.length : Math.floor(Math.random() * 90);
      this.partiklar[plats] = { x, y, z, vx: Math.cos(a) * kraft * Math.random(), vy: kraft * (0.4 + Math.random() * 0.8), vz: Math.sin(a) * kraft * Math.random(), liv: 0.6 + Math.random() * 0.3, s: 0.7 + Math.random() };
      this.bollar.setColorAt(plats, c);
    }
    this.bollar.instanceColor!.needsUpdate = true;
  }
  /** En enda boll med bestämd fart. */
  kasta(x: number, y: number, z: number, vx: number, vy: number, vz: number, farg: string, s: number) {
    const plats = this.partiklar.length < 90 ? this.partiklar.length : Math.floor(Math.random() * 90);
    this.partiklar[plats] = { x, y, z, vx, vy, vz, liv: 0.95, s };
    this.bollar.setColorAt(plats, new THREE.Color(farg));
    this.bollar.instanceColor!.needsUpdate = true;
  }
  /** Humlan lyfter: en ring av damm, gräs och pollen flyger ut åt alla håll. */
  lyft = () => {};
  /** En klunk ur vattenskålen: ringar på vattnet och några droppar. */
  klunk = (_x: number, _y: number, _z: number) => {};
  /** En ljusstråle skjuter upp ur vattenskålen: hit är platsen sparad. */
  strale(x: number, y: number, z: number) {
    this.sken.g.position.set(x, y + 0.1, z);
    this.sken.t.value = 0;
  }
  private sken: { g: THREE.Group; t: { value: number } };
  private byggStrale() {
    const t = { value: 9 }, g = new THREE.Group();
    // Tre smala, nästan vita slöjor i varandra. Lagret står i uv.x och höjden i uv.y.
    const lager = [0.1, 0.26, 0.55].map((r, i) => {
      const c = new THREE.CylinderGeometry(r * 1.5, r, 11, 28, 1, true).translate(0, 5.5, 0), uv = c.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setX(k, i / 2);
      return c;
    });
    const golv = new THREE.RingGeometry(0.8, 1, 48).rotateX(-P / 2), uv = golv.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, 2, 0);
    const m = new THREE.Mesh(ihop([...lager, golv]), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t },
      vertexShader: `uniform float t;varying vec2 vU;varying vec3 vP;varying float vM;
void main(){vU=uv;vec3 p=position;float upp=1.-pow(1.-min(t/.7,1.),3.);
if(uv.x>1.5)p.xz*=1.+(1.-exp(-t*2.2))*2.6;else{p.y*=upp;p.xz*=1.+.12*sin(p.y*.8-t*3.);}
vP=p;vec4 mv=modelViewMatrix*vec4(p,1.);vM=abs(dot(normalize(normalMatrix*normal),normalize(mv.xyz)));gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `${BRUS}uniform float t;varying vec2 vU;varying vec3 vP;varying float vM;
void main(){float a,in_=smoothstep(0.,.25,t),ut=1.-smoothstep(1.1,2.6,t);vec3 f=mix(vec3(1.),${glsl('#fff1c9')},min(vU.x,1.));
if(vU.x>1.5){a=.42*(1.-smoothstep(.2,1.5,t));}
else{float strimma=n3(vec3(vP.x*7.,vP.y*.18-t*.9,vP.z*7.));a=mix(.5,.13,vU.x)*smoothstep(.0,.9,vM)*pow(1.-vU.y,1.4)*(.55+.75*strimma)*in_*ut;}
gl_FragColor=vec4(f,a);
#include <colorspace_fragment>
}`,
    }));
    m.frustumCulled = false;
    g.add(m);
    this.rot.add(g);
    this.uppdatera.push((_, dt) => (g.visible = (t.value += dt) < 2.6));
    return { g, t };
  }
  /** Var hundarnas munnar är i den här bilden, för det de håller i. */
  readonly munnar = [new THREE.Vector3(), new THREE.Vector3()] as const;
  /** Var hundarna står i den här bilden, mellan två steg i reglerna, för det som ska följa med dem utan att hacka. */
  hundpa: readonly { x: number; y: number; z: number }[];
  /** Var svansen snor sig runt det som hålls fast. */
  fastpunkt(id: string): Grepp | null {
    const g = this.grepp.get(id);
    if (g) return g();
    const r = id && this.rotvy.get(id);
    if (r) return { p: new THREE.Vector3(-0.03, 0.62, 0).applyEuler(r.rotation).add(r.position).toArray(), r: 0.13, ut: 0.4 };
    const q = id && this.v.blommor.find((b) => b.b.id === id);
    return q ? { p: [q.b.x + q.dx, q.b.y + 0.14, q.b.z], r: q.b.r * 0.4, ut: q.b.r * 1.2 } : null;
  }
  gunga(x: number, z: number) {
    for (const s of [...this.studs, ...this.grodor]) if (Math.hypot(s.x - x, s.z - z) < 2.5) s.f = 1;
  }

  /** kz och kx är platsen bilden handlar om, sikt hur långt framåt och bak hur långt bakåt det ritas, kam var kameran är och nederkant var bilden börjar längst ner. */
  rita(t: number, dt: number, andel: number, kz: number, kx: number, sikt: number, bak: number, kam: number, nederkant = bak - 5) {
    tiden.value = t;
    this.andel = andel;
    if (this.kamera) {
      this.kamera.updateMatrixWorld();
      this.konen.copy(this.kamera.matrixWorld).invert().premultiply(this.kamera.projectionMatrix);
      this.bildkon.setFromProjectionMatrix(this.konen);
    }
    this.fjarran.position.set(kx * 0.8, 0, kz);
    const slut = this.tillDimman ? Math.max(kz - sikt, kam - dimma.langt.value) : kz - sikt, narmast = this.tillNederkanten ? Math.min(bak, nederkant + 5) : bak;
    for (const b of this.bitar) {
      const syns = (z: number) => z - (b.d ?? 0) / 2 < (b.klipp ? bak : narmast) && z + (b.d ?? 0) / 2 > slut;
      let z = b.ring ? b.g.position.z + b.ring.position.z : b.z;
      b.g.visible = syns(z);
      // Har saken flyttat sig sedan den byggdes syns den också där den är nu, annars försvinner den mitt framför hundarna.
      if (b.hem?.[1] !== b.z) b.hem = [b.g.position.z, b.z];
      const bort = b.ring ? 0 : b.g.position.z - b.hem[0];
      if (bort && !b.g.visible && syns(z + bort)) (b.g.visible = true), (z += bort);
      // Det som ligger nedanför bilden kastar ändå skugga några meter in i den.
      const n = Math.max(0, -bort), l = Math.max(0, bort);
      if (b.g.visible) b.klipp?.(bak - 5 + n, slut - 4 - l, kam - dimma.langt.value + 6 - l, kz - 27 - l, Math.min(bak - 5, nederkant) + n);
      // Långt fram i diset syns ingen skugga. Det som är hopslaget slutar kasta sin på samma avstånd, se raden ovanför.
      if (!(this.tillNederkanten || this.naraSkuggor) || !b.g.visible || b.klipp || z + Math.min(b.d ?? 0, 4) / 2 > kz - 27 === !b.skuggor) continue;
      if (b.skuggor) b.skuggor.forEach((o) => (o.castShadow = true)), (b.skuggor = undefined);
      else b.g.traverse((o) => o.castShadow && (b.skuggor ??= []).push(o)), (b.skuggor ??= []).forEach((o) => (o.castShadow = false));
    }
    this.uppdatera.forEach((f) => tryggt(f, () => f(t, dt)));
    if (this.sikten && this.kamera) this.sikten.rita(dt, this.kamera.position, this.film);
    const m = new THREE.Matrix4();
    let sist = 0;
    for (let i = 0; i < this.partiklar.length; i++) {
      const p = this.partiklar[i];
      if (p.liv > 0) {
        p.liv -= dt;
        p.vy -= 9 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }
      const s = Math.max(0, p.liv) * p.s * 1.6;
      this.bollar.setMatrixAt(i, m.makeScale(s, s, s).setPosition(p.x, p.y, p.z));
      if (s > 0) sist = i + 1;
    }
    // Bara de som lever ritas, och när alla har lagt sig börjar listan om.
    this.partiklar.length = this.bollar.count = sist;
    this.bollar.visible = sist > 0;
    this.bollar.instanceMatrix.needsUpdate = true;
  }

  /** Lämnar tillbaka minnet när världen byts. */
  stang() {
    vinddrag.value.set(0, 0, 0);
    glomKanal();
    this.scen.remove(this.rot);
    slapp(this.rot);
    this.bitar.length = this.uppdatera.length = 0;
  }
}
