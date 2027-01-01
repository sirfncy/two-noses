import * as THREE from 'three';
import { INST } from '../installningar';
import type { Karaktar } from '../karaktarer';
import type { HundLage, Varld } from '../regler/varld';
import { BLACK, dimma, kvall, ladan, ogat, tathet, ton } from './former';
import { Hund } from './hund';
import { KAPITELVYER } from './kapitelvy';
import { Mjukhopp } from './mjukhopp';
import { LANDSKAP } from './landskap';
import { ljud } from './ljud';
import type { Oppning } from './oppning';
import { Mjukstart } from './mjukstart';
import { packa } from './packa';
import { stadigSkugga } from './skuggan';
import { Skarpa } from './skarpa';
import { Blank, Dubbelsmall } from './dubbelsmall';
import { Siluett } from './siluett';
import { Skallstreck } from './skallstreck';
import { Doftspar } from './spar';
import { helaBilden, Narbild } from './narbild';
import { gaUndan } from './undan';
import type { Gladjen } from './gladjen';
import type { Vink } from './vinken';
import { underlag } from './underlag';
import { utanSlingor } from './utskrivet';
import { Varldsvy } from './varldsvy';
import { varmUpp } from './varmt';
import { tryggt } from './tryggt';

const mix = (a: number, b: number, f: number) => a + (b - a) * f;

/** En berättad scen med egen kamera och eget ljus: öppningen, eller resan mellan två kapitel. */
export interface Scenbild {
  scen: THREE.Scene;
  kam: THREE.PerspectiveCamera;
  ljus?: { morkt: number; dorr: number };
  /** Det mörka inne i ladan, se `ladan` i former.ts. */
  lada?: THREE.Vector4;
}

/** Vad en kameraåkning vill visa: platsen på marken, hur mycket framåt den tittar (z), hur mycket längre det syns och hur nära spelets vanliga plats den är, 0–1. */
export interface Utsikt { x: number; z: number; riktning: number; mer: number; hem: number }
/** En kameraåkning i världen som spelas: ut ur öppningens hall, eller in i ett nytt kapitel. */
export interface Flygtur {
  /** Flyttar spelets kamera från dess vanliga plats. */
  flyg(kam: THREE.PerspectiveCamera): Utsikt | void;
}
/** Slutet på en scen, i kapitlets egen värld. Den flyttar kapitlets riktiga hundar och saker tills allt står precis där spelet börjar. */
export interface Framkomst extends Flygtur {
  /** Hundarna i förra bilden. */
  readonly fore: HundLage[];
}

/** En berättad scen på vägen till ett kapitel. Den börjar i en egen värld och slutar i kapitlets. */
export interface Resa extends Scenbild {
  /** Den sista biten, i kapitlets egen värld. Tomt så länge scenen är i sin egen. */
  readonly ankomst: Framkomst | null;
  t: number;
  /** Kapitlets skylt ska landa nu. */
  readonly skylt: boolean;
  readonly slut: boolean;
  /** Då tar musiken fart igen. */
  readonly kor: boolean;
  /** Hur starkt musiken spelar innan dess, om scenen själv bestämmer det. Annars 0,3. */
  readonly musik?: number;
  /** Platsen som hörs i bakgrunden, om det är en annan än kapitlets: en rad i `BAKGRUND` i `ljud.ts`. */
  readonly plats?: string;
  /** Kameran står nästan stilla. Då visas scenen också för den som har bett datorn om mindre rörelse. */
  readonly lugn?: boolean;
  /** Någon tryckte på en knapp. Ingen scen går att hoppa över, men den får använda trycket till något, som godisregnet på segerskärmen. */
  knapp?(): void;
  steg(dt: number, bredd: number, hojd: number): void;
  /** Går direkt till slutet, strax före skylten, eller ända till när spelet börjar. */
  hoppa(helt?: boolean): void;
  stang(): void;
}

/** Längre än så här, i meter, hinner ingen hund på ett steg av egen fart. */
const LANGT = 1.5;

/** Så nära bildens kant får en hund komma, från mitten räknat, innan bilden följer med. */
const KANT = 0.88;
/** Spelskärmens bild: en kamera, en sol och den värld som spelas just nu. */
export class Vy {
  private r: THREE.WebGLRenderer;
  private scen = new THREE.Scene();
  get allt() { return this.scen; } // för felsökning
  private kam = new THREE.PerspectiveCamera(36, 1, 0.5, 400);
  private sol = new THREE.DirectionalLight();
  private luft = new THREE.HemisphereLight();
  private hundar: Hund[];
  /** Flyttar en regel en hund i ett enda steg glider den dit i bild. */
  private mjukhopp = new Mjukhopp();
  /** Reglerna som ritas just nu. */
  private regler: Varld | null = null;
  private storlek = '';
  /** Hur skarp bilden är. Bildslingan berättar hur jämnt det går. */
  readonly skarpa = new Skarpa();
  private mitt = new THREE.Vector3();
  private avst = 13;
  /** Hur långt kameran har sjunkit ner bakom humlan, från 0 till 1. */
  private lagt = 0;
  private start = new Mjukstart();
  private startAvst = new Mjukstart();
  private startLut = new Mjukstart();
  private startMed = new Mjukstart();
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private sikt = 0;
  private nyss = true;
  /** 0 = nära bakom hundarna, 1 = på sin vanliga plats. */
  private glid = 1;
  private readonly blick = new THREE.Vector3();
  private sett = [0, 0];
  private titta = [0, 0];
  varld: Varldsvy | null = null;
  /** Tassarna som visar vägen när någon har kört fast. */
  readonly spar: Doftspar;
  /** Vad datorns hund vill visa just nu, och strecken ur nosen när han skäller. */
  vink: Vink | null = null;
  private strecken: Skallstreck[];
  private readonly small: Dubbelsmall;
  /** Hunden i sin egen färg genom det som skymmer den. */
  private readonly siluetter: Siluett[];
  private readonly blank = new Blank();

  constructor(canvas: HTMLCanvasElement, private karaktarer: readonly [Karaktar, Karaktar]) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true });
    utanSlingor(this.r.getContext());
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.scen.add(this.luft);
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048);
    this.sol.shadow.bias = -0.0008;
    this.sol.shadow.normalBias = 0.06;
    this.scen.add(this.sol, this.sol.target);
    this.hundar = karaktarer.map((k, i) => new Hund(this.scen, k, i));
    this.hundar.forEach((h, i) => (h.tass = (styrka) => {
      const v = this.regler, egen = v && KAPITELVYER[v.bana.miljo]?.tass?.(v, i);
      if (v && egen?.styrka !== 0) ljud.tass(egen?.mot ?? underlag(v, i, h.sank), karaktarer[i].storlek === 'liten', styrka * (egen?.styrka ?? 1));
    }));
    // Varje tag i barken hörs, och några flisor faller.
    this.hundar.forEach((h, i) => (h.tag = (p, fram) => {
      const v = this.regler, mot = (v && KAPITELVYER[v.bana.miljo]?.underlag?.(v, i)) ?? 'tra', farg = { sno: '#ffffff', sten: '#b9b4c4', sand: '#e8d3a2' }[mot as string] ?? '#a5907a';
      if (fram) ljud.tass(mot, karaktarer[i].storlek === 'liten', 0.75);
      this.varld?.puff(p.x, p.y, p.z, farg, fram ? 2 : 1, 1.3);
    }));
    this.spar = new Doftspar(karaktarer);
    this.scen.add(this.spar.g);
    this.strecken = karaktarer.map((k) => new Skallstreck(k));
    this.small = new Dubbelsmall(karaktarer);
    this.siluetter = karaktarer.map((k, i) => new Siluett(k, this.hundar[i], i));
    this.scen.add(...this.strecken.map((q) => q.g), ...this.siluetter.map((q) => q.g), this.small.g, this.blank.g);
  }

  /** Kameran börjar lågt bakom hundarna, som om den kom ut genom luckan, och stiger till sin plats. */
  glidIn() {
    this.glid = 0;
  }

  /** En hund öppnar munnen och skäller, utan vågen på marken. */
  skallar(hund: number) {
    this.hundar[hund].skaller();
  }

  /** Det blänker till: snart är det rätta ögonblicket. */
  glimt(x: number, y: number, z: number) {
    this.blank.borja(x, y, z);
  }

  /** Båda träffade precis samtidigt. */
  dubbelt(x: number, y: number, z: number) {
    this.small.borja(x, y, z);
  }

  /** Datorns hund skäller till för att visa något. */
  vinkar(hund: number) {
    this.hundar[hund].skaller();
    this.strecken[hund].borja();
  }

  /** Munnen går, utan streck vid nosen. */
  skaller(hund: number) {
    this.hundar[hund].skaller();
  }
  /** Har kapitlet ingen egen hållning på hunden just nu? */
  ledig(hund: number) {
    return !Object.keys(this.hundar[hund].hallning).length && !this.varld?.film;
  }
  /** Hundarna är glada för att de har klarat något ihop. null: som vanligt igen. */
  glada(g: Gladjen | null) {
    this.hundar.forEach((h, i) => ((h.glad = g?.hur[i] ?? 0), (h.skutt = g?.skutt[i] ?? 0)));
  }

  /** Hundarna ylar ihop, eller bara en av dem. */
  yla(hund?: number) {
    this.hundar.forEach((h, i) => (hund ?? i) === i && h.yla());
  }

  /** Något tungt slår i: bilden gungar till en kort stund. */
  stot(kraft: number) {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.gungar = kraft;
  }
  private gungar = 0;
  private titt = 0;
  /** Hur högt kameran står, räknat i avståndet till hundarna. */
  private hojd = 0.68;
  /** Hur många meter längre bort det syns än vanligt. */
  private langre = 0;
  private fart = 0;

  /** Var i fönstret en plats i världen syns, i bildpunkter uppifrån och från vänster. */
  iBild(x: number, y: number, z: number): [number, number] {
    const p = new THREE.Vector3(x, y, z).project(this.kam);
    return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight];
  }

  /** Så långt ner i bilden når skylten när ett kapitel är klart, från 0 till 1. Då lutar kameran uppåt, så att hundarna syns under den. */
  skylt = 0;
  private lutar = 0;
  /** På en telefon visas bara mitten av bilden, förstorad. */
  readonly narbild = new Narbild();
  private vidd = 1;
  /** Där hundarna ritades senast. Ett kapitel kan ha flyttat dem sist av allt, som när de sitter i helikoptern. */
  private ritade: THREE.Vector3[] = [];
  /** Så stor del av höjden behöver bilden flyttas ner för att båda hundarna ska synas hela under skylten. Står de för långt ifrån varandra för att rymmas där vidgas bilden också. */
  private lutning(): [ner: number, vidd: number] {
    if (!this.skylt) return [0, 1];
    this.kam.updateMatrixWorld();
    const halva = Math.tan((this.kam.fov * Math.PI) / 360), ner = (i: number, upp: number) => {
      const p = (this.ritade[i] ?? this.hundar[i].f.g.position).clone();
      p.y += upp;
      p.applyMatrix4(this.kam.matrixWorldInverse);
      return (0.5 * p.y) / p.z / halva;
    };
    const hogst = Math.min(...this.karaktarer.map((k, i) => ner(i, k.kropp.hojd * 1.15))), lagst = Math.max(...this.karaktarer.map((_, i) => ner(i, 0)));
    const overst = this.skylt + 0.035, nederst = 0.965, vidd = Math.max(1, Math.min(1.5, (lagst - hogst) / (nederst - overst)));
    return [Math.max(0, Math.min(0.36, overst - 0.5 - hogst / vidd, nederst - 0.5 - lagst / vidd)), vidd];
  }

  /** Byter till en annan värld. */
  visa(v: Varld) {
    this.skarpa.nyVarld();
    this.varld?.stang();
    this.varld = null;
    for (const h of this.hundar) h.klaAv();
    this.nyss = this.nyligen = true;
    this.skylt = 0;
    this.lutar = 0;
    this.narbild.borjaOm();
    this.vidd = 1;
    this.ritade = [];
    const { dis, luft: [upp, ner, ljus], sol, horn } = LANDSKAP[v.bana.miljo];
    document.getElementById('stamning')!.style.background = horn ?? '';
    this.luft.color.set(upp);
    this.luft.groundColor.set(ner);
    this.luft.intensity = ljus;
    this.sol.color.set(sol[0]);
    this.sol.intensity = sol[1];
    if (v.bana.id === 'yta') {
      this.scen.background = new THREE.Color('#ffe08f');
      this.byggYta();
      Object.assign(this.sol.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 1, far: 45 });
    } else {
      this.scen.background = new THREE.Color(dis);
      this.scen.fog = new THREE.Fog(dis, INST.dimma.nara, INST.dimma.langt);
      dimma.farg.value.set(dis);
      this.varld = new Varldsvy(this.scen, v);
      this.varld.hundpa = this.hundar.map((h) => h.f.g.position);
      this.varld.kamera = this.kam;
      Object.assign(this.sol.shadow.camera, { left: -26, right: 26, top: 24, bottom: -24, near: 1, far: 80 });
    }
    this.sol.shadow.camera.updateProjectionMatrix();
    this.varma.delete(this.scen);
    KAPITELVYER[v.bana.miljo]?.forbered?.().forEach((o) => this.provrita(o));
  }

  /** Ritar en scen en gång i förväg, i en enda bildpunkt, så att både materialen och formerna finns på grafikkortet när den börjar. */
  private provrita(o: Scenbild) {
    const { x, y } = this.r.getSize(new THREE.Vector2()), alla: THREE.Object3D[] = [];
    o.scen.traverse((q) => { if (q.frustumCulled) (q.frustumCulled = false), alla.push(q); });
    this.r.setScissorTest(true);
    this.r.setScissor(0, 0, 1, 1);
    this.r.setViewport(0, 0, 1, 1);
    this.hallen(o);
    this.r.setScissorTest(false);
    this.r.setViewport(0, 0, x, y);
    alla.forEach((q) => (q.frustumCulled = true));
  }

  private byggYta() {
    const { bredd: b, djup: d } = INST.yta;
    const platta = (w: number, l: number, h: number, y: number, farg: string) => {
      const hr = 1.2;
      const f = new THREE.Shape();
      f.moveTo(-w / 2 + hr, -l / 2);
      for (const [x, z, a] of [[w / 2 - hr, -l / 2 + hr, -Math.PI / 2], [w / 2 - hr, l / 2 - hr, 0], [-w / 2 + hr, l / 2 - hr, Math.PI / 2], [-w / 2 + hr, -l / 2 + hr, Math.PI]]) f.absarc(x, z, hr, a, a + Math.PI / 2, false);
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: h, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2), ton(farg));
      m.position.y = y;
      m.receiveShadow = true;
      this.scen.add(m);
    };
    platta(b + 1, d + 1, 0.7, -0.9, BLACK);
    platta(b + 0.8, d + 0.8, 0.8, -0.85, '#c9653f');
    platta(b + 0.6, d + 0.6, 0.06, -0.06, '#a9d977');
  }

  /** Med `ut` är kameran på väg ut ur öppningens hall. Då ritas trädgården först och hallen ovanpå, så att den syns genom luckan. */
  rita(v: Varld, forut: HundLage[], andel: number, t: number, dt: number, ut: Oppning | Framkomst | null = null) {
    // Den som har flyttats långt i ett enda steg, som hem till en eld eller en skål, är framme på en gång. Annars syns den en bild mitt emellan.
    const nu = v.hundar, fore = forut.map((a, i) => (Math.hypot(nu[i].x - a.x, nu[i].y - a.y, nu[i].z - a.z) > LANGT ? nu[i] : a)), hall = ut && 'stangd' in ut ? ut : null;
    this.regler = v;
    nu.forEach((b, i) => {
      const van = nu[i ? 0 : 1];
      if (van.antalFormaga !== this.sett[i]) {
        this.sett[i] = van.antalFormaga;
        this.titta[i] = t + 1.6;
      }
      // Hundarna tittar på varandra ibland, och alltid när den andra gör något.
      const vink = this.vink?.hund === i ? this.vink : null;
      // Är de glada och står nära varandra vänder de sig mot varandra, men inte så nära att nosarna går ihop.
      const isar = Math.hypot(van.x - b.x, van.z - b.z), mot = vink?.vander ? vink.dit : !vink && this.hundar[i].glad > 0.3 && isar > 1.7 && isar < 4 ? ([van.x, van.y, van.z] as const) : null;
      this.hundar[i].vandMot = mot && !Object.keys(this.hundar[i].hallning).length ? mot : null;
      const blick = vink ? vink.dit : this.hundar[i].glad > 0.3 || t < this.titta[i] || Math.sin(t * 0.55 + i * 2.4) > 0.25 ? ([van.x, van.y + this.karaktarer[i ? 0 : 1].kropp.hojd, van.z] as [number, number, number]) : null;
      // Den hittade saken luktar så gott att de måste nosa på den.
      const sak = v.sakHittad && !v.klar ? v.bana.sak : null;
      this.hundar[i].nosar = !!sak && Math.hypot(b.x - sak.x, b.z - sak.z) < 3.4;
      this.hundar[i].sank = this.varld?.sank(i) ?? 0;
      this.hundar[i].backe = b.paMarken ? (this.varld?.backe(b.x, b.y, b.z) ?? 0) : 0;
      this.hundar[i].rita(fore[i], b, andel, t, dt, v.bana.id === 'yta' ? 0 : v.under(i as 0 | 1), blick, this.varld?.fastpunkt(b.fast) ?? null);
    });
    if (this.varld) {
      this.hundar.forEach((h, i) => h.munnen(this.varld!.munnar[i]));
      this.folj(v, fore, andel, t, dt, ut);
      const varld = this.varld, kapitel = KAPITELVYER[v.bana.miljo];
      varld.utanSiluett = false;
      if (kapitel?.rita) tryggt(kapitel, () => kapitel.rita!(varld, { scen: this.scen, kam: this.kam, sol: this.sol, luft: this.luft, hundar: this.hundar }, t, dt));
      if (v.bana.miljo !== 'kontor' && !varld.film) this.mjukhopp.rita(this.hundar, dt);
      const dem = this.hundar.map((h, i) => ({ g: h.f.g, hojd: this.karaktarer[i].kropp.hojd }));
      gaUndan(this.kam, dem, dt);
      if (!ut) this.narbild.steg(this.kam, dem, varld.film || v.klar || this.skylt > 0 || helaBilden(v), dt);
      this.strecken.forEach((q, i) => q.rita(this.hundar[i].munnen(this.a), this.vink?.dit ?? null, this.kam, dt));
      this.siluetter.forEach((q, i) => q.rita(varld.film || varld.utanSiluett, !!nu[i].ombord));
      this.small.rita(this.kam, dt);
      this.blank.rita(this.kam, dt);
      if (this.skylt) this.ritade = this.hundar.map((h) => h.f.g.position.clone());
      stadigSkugga(this.sol);
    } else this.passaYta();
    if (hall?.stangd) return this.hallen(hall);
    this.mala(this.scen, this.kam);
    if (!hall?.inne) return;
    this.r.autoClear = false;
    this.r.clearDepth();
    this.hallen(hall);
    this.r.autoClear = true;
  }

  /** Världar och scener som har ritats förut. */
  private varma = new WeakSet<THREE.Scene>();
  private mala(scen: THREE.Scene, kam: THREE.Camera) {
    if (!this.varma.has(scen)) {
      this.varma.add(scen);
      packa(scen);
      const svalna = varmUpp(scen, kam);
      // Alla program beställs på en gång, så att grafikkortet gör dem samtidigt. Annars väntar bilden in dem ett i taget, och det tar dubbelt så lång tid.
      this.r.compile(scen, kam);
      // Två gånger, för skuggorna: ritaren vet inte hur många ljus som finns förrän efter en bild.
      for (let i = 0; i < 2; i++) this.r.render(scen, kam);
      svalna();
    }
    this.r.render(scen, kam);
    ogat.setFromMatrixPosition(kam.matrixWorld);
  }

  /** En berättad scen. Materialen delas med trädgården, så dess ljus och dimma gäller bara medan den ritas. */
  private hallen(o: Scenbild) {
    kvall.morkt.value = o.ljus?.morkt ?? 0;
    kvall.dorr.value = o.ljus?.dorr ?? 0;
    if (o.lada) ladan.value.copy(o.lada);
    const { fog } = o.scen, forr = { farg: dimma.farg.value.clone(), nara: dimma.nara.value, langt: dimma.langt.value };
    if (fog instanceof THREE.Fog) {
      dimma.farg.value.copy(fog.color);
      dimma.nara.value = fog.near;
      dimma.langt.value = fog.far;
    }
    this.mala(o.scen, o.kam);
    kvall.morkt.value = kvall.dorr.value = ladan.value.w = 0;
    dimma.farg.value.copy(forr.farg);
    dimma.nara.value = forr.nara;
    dimma.langt.value = forr.langt;
  }

  /** Visar en berättad scen med samma ritare som spelet. */
  ritaScen(o: Scenbild) {
    this.storleken();
    this.storlek = '';
    this.hallen(o);
  }

  /** Så många bildpunkter på höjden ska alltid finnas kvar, hur trögt det än går. På en telefon räcker färre. */
  minst = INST.skarpa.minst;

  private storleken() {
    const w = innerWidth, h = innerHeight, full = Math.min(2, devicePixelRatio), skarp = full * Math.max(this.skarpa.andel, Math.min(1, this.minst / (h * full))), s = `${w} ${h} ${skarp}`;
    if (s === this.storlek) return false;
    this.storlek = s;
    tathet.value = skarp;
    this.r.setPixelRatio(skarp);
    this.r.setSize(w, h, false);
    return true;
  }

  /** Så långt har bilden flyttats för att båda hundarna ska vara kvar i den. */
  private readonly med = new THREE.Vector3();
  /** Ett kapitels egen kamera tittar dit det händer något. Går en hund åt ett annat håll följer bilden med, precis så långt att den hunden syns. `dt` är null när ingen ska följas, som i en scen. */
  private medDem(v: Varld, p: { x: number; y: number; z: number }[], dt: number | null) {
    const { kam } = this, dit = this.a.set(0, 0, 0), direkt = dt === null || this.nyligen;
    this.nyligen = false;
    if (dt !== null && !this.varld!.film && !v.klar) {
      kam.updateMatrixWorld();
      const hog = Math.tan((kam.fov * Math.PI) / 360) * KANT, bred = hog * kam.aspect, m = kam.matrixWorld.elements, upp = Math.max(0.25, Math.abs(m[9])), plan = Math.hypot(m[8], m[10]) || 1;
      const fri = v.hundar.map((h, i) => (h.bubbla || !this.hundar[i].f.g.visible ? null : i)).filter((i) => i !== null);
      for (let varv = 0; varv < 4 && fri.length; varv++) {
        let [hoger, vanster, ner, topp] = [-99, -99, -99, -99];
        for (const i of fri) for (const h of [0, this.karaktarer[i].kropp.hojd]) {
          const q = this.b.set(p[i].x, p[i].y + h, p[i].z).sub(dit).applyMatrix4(kam.matrixWorldInverse), d = Math.max(1, -q.z);
          (hoger = Math.max(hoger, q.x - d * bred)), (vanster = Math.max(vanster, -q.x - d * bred)), (ner = Math.max(ner, -q.y - d * hog)), (topp = Math.max(topp, q.y - d * hog));
        }
        // Åt sidan längs bildens bredd, och framåt eller bakåt längs golvet. Ryms de inte åt båda hållen hamnar de lika långt ut.
        const sida = Math.max(0, hoger) - Math.max(0, vanster), bak = (Math.max(0, ner) - Math.max(0, topp)) / upp;
        if (Math.abs(sida) + Math.abs(bak) < 0.01) break;
        (dit.x += m[0] * sida + (m[8] / plan) * bak), (dit.z += m[2] * sida + (m[10] / plan) * bak);
      }
      dit.clampLength(0, 16);
    }
    return this.startMed.steg(this.med, dit, direkt ? 1 : Math.min(1, dt * 8), dt ?? 1);
  }
  private nyligen = true;

  private folj(v: Varld, fore: HundLage[], andel: number, t: number, dt: number, ut: Flygtur | null) {
    this.storleken();
    const p = v.hundar.map((b, i) => ({ x: mix(fore[i].x, b.x, andel), y: mix(fore[i].y, b.y, andel), z: mix(fore[i].z, b.z, andel) }));
    const isar = Math.hypot(p[0].x - p[1].x, (p[0].z - p[1].z) * 1.5), smal = Math.max(1, (1.35 * innerHeight) / innerWidth);
    const luft = v.humla.flyger ? 1 : 0;
    const mal = new THREE.Vector3(((p[0].x + p[1].x) / 2) * 0.8, Math.max(0, Math.min(p[0].y, p[1].y)), (p[0].z + p[1].z) / 2);
    // På en maskin ligger kameran längre bort och lite åt det håll de ska.
    const maskin = v.maskiner.find((q) => !q.klar && v.hundar.every((h) => h.ombord === q.m.id)), rullar = v.hundar.every((h) => h.ombord === 'rullen');
    let bort = luft * 4;
    if (maskin) {
      const [mx, mz] = maskin.mal().dit, mot = (d: number, max: number) => Math.max(-max, Math.min(max, d * 0.4));
      mal.set((mix(maskin.forr.x, maskin.x, andel) + mot(mx - maskin.x, 3)) * 0.85, 0.6, mix(maskin.forr.z, maskin.z, andel) + mot(mz - maskin.z, 2.5));
      bort = maskin.m.typ === 'traktor' ? 4.5 : 5.5;
      // Ankorna i vägen ska synas bredvid lastaren, aldrig bakom den.
      const ankor = maskin.blickar;
      if (ankor) (mal.x = ankor[0] - 0.7), (mal.z = Math.max(mal.z, ankor[1] + 6) - 1);
    }
    if (rullar) {
      mal.y = 3.4;
      bort = 9.5;
      // Medan grävmaskinen tar sats syns hela svepet.
      if (!v.rull.rullar && !v.rull.framme) (mal.x -= 2.4), (mal.z += 2.6), (bort = 11.5);
    }
    // Står bara den ena uppe på pumpan syns båda: den där uppe och den som är kvar på marken.
    if (!rullar && v.hundar.some((h) => h.ombord === 'rullen')) (mal.y = 2.6), (mal.z += 1.5), (bort = 9.5);
    // Rullar pumpan vidare själv följer bilden med en bit och lyfter blicken, så att krocken med trädet syns.
    const krocken = v.rull.framme && v.rull.krasch < 1.8;
    if (krocken) (mal.z -= 1.6), (bort = 7.4);
    const egen = KAPITELVYER[v.bana.miljo]?.kamera?.(v);
    if (egen) (mal.x = egen.x ?? mal.x), (mal.y = egen.y ?? mal.y), (mal.z = egen.z ?? mal.z), (bort = egen.bort ?? bort);
    // Blicken och höjden tar också fart mjukt. Höjden räknas ungefär i meter, som den syns.
    const lutning = this.startLut.steg(this.a.set(this.titt, this.hojd * 15, 0), this.b.set(krocken ? 2.2 : egen?.titt ?? 0, (egen?.hojd ?? 0.68) * 15, 0), this.nyss ? 1 : Math.min(1, dt * 2.4), Math.max(dt, 1e-4));
    this.titt = lutning.x;
    this.hojd = lutning.y / 15;
    this.langre += ((egen?.mer ?? 0) + (KAPITELVYER[v.bana.miljo]?.sikt?.(v) ?? 0) - this.langre) * (this.nyss ? 1 : Math.min(1, dt * 1.6));
    const avst = (12.5 + bort + Math.max(0, isar - 6) * 0.75) * smal, f = this.nyss || KAPITELVYER[v.bana.miljo]?.genast?.(v) ? 1 : Math.min(1, dt * (maskin ? 2.6 : 4));
    this.nyss = false;
    this.start.steg(this.mitt, mal, f, dt);
    this.avst = this.startAvst.steg(this.a.set(this.avst, 0, 0), this.b.set(avst, 0, 0), f === 1 ? 1 : f * 0.7, dt).x;
    // Under flygturen sjunker kameran ner bakom humlan. Det tar en stund, annars hoppar den flera meter när hon lyfter och landar.
    this.lagt += (luft - this.lagt) * (f === 1 ? 1 : 1 - Math.exp(-dt * 1.7));
    const { y } = this.mitt, a = this.avst;
    let { x, z } = this.mitt;
    this.kam.aspect = innerWidth / innerHeight;
    this.kam.position.set(x * 0.85, y + a * (this.hojd - this.lagt * 0.42), z + a);
    if (this.glid < 1) {
      this.glid = Math.min(1, this.glid + dt / 2.4);
      const g = 1 - this.glid, nara = g * g * (3 - 2 * g);
      this.kam.position.lerp(new THREE.Vector3(x * 0.85, y + 1.5, z + 5), nara);
    }
    this.kam.lookAt(x, y + 0.9 + this.titt, z - 3.2);
    const med = this.medDem(v, p, ut || this.glid < 1 ? null : dt);
    this.kam.position.add(med);
    (x += med.x), (z += med.z);
    if (this.gungar > 0.01) (this.kam.position.y += Math.sin(t * 26) * this.gungar * 0.11), (this.gungar *= Math.exp(-dt * 7));
    // Bilden vidgas när pumpan får fart.
    this.fart += ((rullar ? v.rull.small : 0) - this.fart) * Math.min(1, dt * 7);
    this.kam.fov = 36 + this.fart * 5;
    const hemma = this.kam.position.z, utsikt = ut?.flyg(this.kam) ?? null, hem = utsikt ? utsikt.hem : 1;
    this.varld!.gard.visible = !!ut && !utsikt;
    const [ner, vidd] = this.lutning(), mjukt = Math.min(1, dt * 2.6);
    this.lutar += (ner - this.lutar) * mjukt;
    this.vidd += (vidd - this.vidd) * mjukt;
    if (this.vidd > 1) this.kam.fov = (Math.atan(Math.tan((this.kam.fov * Math.PI) / 360) * this.vidd) * 360) / Math.PI;
    if (ut) this.narbild.borjaOm();
    this.narbild.visa(this.kam, innerWidth, innerHeight, this.lutar);
    // Solens skuggor och det som ritas hör till det bilden visar. I spelet är det hundarna.
    const sx = mix(utsikt?.x ?? x, x, hem), sz = mix(utsikt?.z ?? z, z, hem);
    const vand = KAPITELVYER[v.bana.miljo]?.vand?.(v) ?? 0;
    this.sol.position.set(sx - 14, y + 34, sz + 12 + 20 * vand);
    this.sol.target.position.set(sx, y, sz - 8 + 20 * vand);
    // Bakom sin vanliga plats ser kameran lika långt in i banan som annars, varken mer eller mindre.
    const bakom = utsikt ? 0 : Math.max(0, this.kam.position.z - hemma);
    // Dimman ligger nära på marken. Under flygturen syns det lite längre, så att man hinner väja.
    this.sikt += ((krocken || rullar ? 0.35 : luft) - this.sikt) * f * 0.4;
    const d = INST.dimma, mer = (a - 12.5) * 0.9 * hem + this.sikt * d.flygMer + this.langre + bakom + (utsikt?.mer ?? 0), dis = this.scen.fog as THREE.Fog;
    dimma.nara.value = dis.near = d.nara + mer;
    dimma.langt.value = dis.far = d.langt + mer;
    const kz = this.kam.position.z;
    if (!utsikt) {
      // Så långt framför kameran börjar bilden för något som är sju meter högt. Det som ligger närmare behöver bara kasta skugga.
      const ner = Math.asin(-this.kam.getWorldDirection(this.blick).y) + ((this.kam.fov / 2 + 6) * Math.PI) / 180, nara = ner < 1.5 ? (this.kam.position.y - y - 7) / Math.tan(Math.max(0.2, ner)) : -9;
      if (vand > 0) return this.varld!.rita(t, dt, andel, z, x, vand > 0.95 ? 27 : dis.far - bakom - a, kz + 10 + vand * 34, kz);
      return this.varld!.rita(t, dt, andel, z, x, dis.far - bakom - a, kz + 10, kz, kz - nara + 3);
    }
    // Tittar kameran åt sidan eller bakåt syns också det som ligger bakom den.
    this.varld!.rita(t, dt, andel, sz, sx, sz - kz + dis.far, kz + 10 + dis.far * Math.max(0, Math.min(1, (utsikt.riktning + 0.75) / 0.6)), kz);
  }

  private passaYta() {
    this.sol.position.set(-8, 18, 8);
    if (!this.storleken()) return;
    const w = innerWidth, h = innerHeight;
    // Hela ytan ska synas.
    const avst = 22.5 * Math.max(1, (1.62 * h) / w);
    this.kam.aspect = w / h;
    this.kam.position.set(0, avst * 0.78, avst * 0.72);
    this.kam.lookAt(0, 0, 0);
    this.kam.setViewOffset(w, h, 0, -h * 0.035, w, h);
  }

  farg(i: number) {
    return this.karaktarer[i].farg;
  }
  info() {
    return this.r.info.render;
  }
}
