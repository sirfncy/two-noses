import * as THREE from 'three';
import { SKAL, skalX } from '../../regler/bana';
import { farga, ihop, kantad, pa, ror, slump, utanSkugga } from '../former';
import { Samling } from '../kontor/samling';
import { darr, klam, mjuk, mot, type Del, type Scen } from './del';
import { knaket, rexsteg, vingarna } from './djungelljud';
import { F, JORD } from './farg';
import { Flygare } from './flygarna';
import { skalv } from './jaktvy';
import { yta } from './mark';
import { lov, P, type G } from './vaxter';

/**
 * Aningarna: långt innan tyrannosaurien syns hörs den gå. Träden knakar och böjer sig där den går, fåglar lyfter, marken skakar lite och vattnet i skålen får ringar.
 * Varje gång är den närmare. Det finns bara i bild och ljud, och inget här går att röra.
 */
interface Aning { /** När hundarna är här börjar stegen. */ z: number; /** Sidan den går på, och hur nära den är, 0–1. */ sida: 1 | -1; nara: number; steg: number; /** Så långt framför platsen träden med fåglarna står. */ bort?: number }
// Vid krokodilerna står kameran högt. Där lyfter fåglarna på andra sidan floden, så att de aldrig flyger mellan den och hundarna.
const ANINGAR: Aning[] = [
  { z: -46, sida: 1, nara: 0.16, steg: 2 }, { z: -177, sida: -1, nara: 0.3, steg: 3 }, { z: -369, sida: 1, nara: 0.45, steg: 3 }, { z: -429, sida: -1, nara: 0.55, steg: 3 },
  { z: -460, sida: 1, nara: 0.68, steg: 4 }, { z: -714, sida: -1, nara: 0.8, steg: 3 }, { z: -758, sida: 1, nara: 0.95, steg: 5, bort: 50 },
];
/** Fotspåren: tre tår och en häl, så stora att en hund får plats i en tå. Vattnet i dem får också ringar. */
const SPAR: [x: number, z: number, vrid: number][] = [[4.6, -174.6, 0.25], [-4.4, -373.4, -0.2], [4.8, -464.8, 0.2], [-4.6, -806.6, -0.15]];
const SPARSKALA = 1.65, BOTTEN = JORD.mork, KANT = JORD.ljus, VATTEN = '#6fb9cf';

/** Ringar i vatten från mitten och ut, två för varje steg. Styrkan är hur tydliga de är. */
class Stegringar {
  private steg = [new THREE.Vector2(9, 0), new THREE.Vector2(9, 0), new THREE.Vector2(9, 0)];
  private nr = 0;
  readonly g: THREE.Mesh;
  constructor(r: number) {
    this.g = new THREE.Mesh(new THREE.CircleGeometry(r, 36).rotateX(-P / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { d: { value: this.steg } },
      vertexShader: 'varying vec2 vP;void main(){vP=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec2 d[3];varying vec2 vP;
void main(){
  float a=0.,m=0.,r=length(vP);
  for(int i=0;i<3;i++){
    float t=d[i].x,k=d[i].y*(1.-smoothstep(.55,1.1,t));
    if(k<=0.)continue;
    // Tre täta ringar som går ut från mitten, tunnast ytterst. Varje våg är ljus överst och har en mörk dal innanför.
    for(int j=0;j<3;j++){float R=t*1.25-float(j)*.27,q=step(0.,R)*k*(1.-float(j)*.2);a=max(a,q*(1.-smoothstep(.045,.085,abs(r-R))));m=max(m,q*(1.-smoothstep(.04,.09,abs(r-R+.12))));}
  }
  float b=max(a,m*.62);
  if(b<.03)discard;
  gl_FragColor=vec4(mix(vec3(.05,.22,.36),vec3(.96,1.,1.),a/max(b,.001)),b);
  #include <colorspace_fragment>
}`,
    }));
    this.g.renderOrder = 2;
  }
  nytt(styrka: number) {
    this.steg[this.nr++ % 3].set(0, styrka);
  }
  tick(dt: number) {
    for (const q of this.steg) q.x += dt;
    this.g.visible = this.steg.some((q) => q.x < 1.1);
  }
}
function fotspar(): G {
  const taar: [number, number, number, number, number][] = [[0, -0.95, 0.42, 1.05, 0], [-0.72, -0.72, 0.36, 0.92, 0.5], [0.72, -0.72, 0.36, 0.92, -0.5], [0, 0.35, 0.78, 0.82, 0]];
  const del = (ut: number, y: number, farg: string) => taar.map(([x, z, a, b, v]) => kantad(pa(farga(new THREE.CircleGeometry(1, 20).rotateX(-P / 2), farg), x, y, z, [0, v, 0], [a + ut, 1, b + ut]), 0));
  return ihop([...del(0.2, 0.035, KANT), ...del(0.04, 0.05, BOTTEN), kantad(pa(farga(new THREE.CircleGeometry(1, 28).rotateX(-P / 2), VATTEN), 0, 0.065, 0.3, [0, 0, 0], [0.7, 1, 0.74]), 0), ...[-1, 0, 1].map((k) => kantad(pa(farga(new THREE.ConeGeometry(0.09, 0.3, 6), KANT), k * 1.18, 0.06, -1.42 - (k ? 0 : 0.52), [-P / 2, 0, k * 0.5], [1, 1, 0.5]), 0.5))]);
}
export function aningar(s: Scen): Del {
  const { vy, d, fast } = s, H = vy.v.hundar, form = fotspar();
  for (const [x, z, v] of SPAR) fast.pynt.lagg(form.clone(), x, yta(x, z), z, v, SPARSKALA);
  // Vid varje ställe står två träd en bit fram längs vägen, där de syns hela. Stammen är smal, så att den svajar när något stort går förbi.
  const sam = new Samling(0.05), trad = ANINGAR.map((a, k) => [0, 1].map((n) => {
    const h = 5.4 + n * 1.2, z = a.z - (a.bort ?? 27) - n * 6.5;
    let x = a.sida * (15.5 + n * 2.4);
    while (yta(x, z) < -0.3 && Math.abs(x) < 30) x += a.sida;
    const g = sam.lagg(vy, [kantad(ror([[0, -0.4, 0], [a.sida * 0.3, h * 0.5, 0], [0, h, 0]], 0.42, F.bark, 4, 7)), pa(lov(2.3, k * 3 + n, 0.6, undefined, 1), 0, h, 0), pa(lov(1.5, k * 5 + n, 0.6, undefined, 1), -a.sida * 1.4, h - 1.7, 0.4)], x, yta(x, z), z);
    return { g, h };
  }));
  sam.bygg(vy, -435, 850);
  const tradens = utanSkugga(vy.bitar.at(-1)!.g), flock = new Flygare(vy, 7, -395, 850), iSkal = new Stegringar(0.78), iSpar = new Stegringar(0.7 * SPARSKALA);
  vy.rot.add(iSkal.g, iSpar.g);
  const vantar = { nr: 0, steg: 0, om: 0, tid: 9, lyft: -1, trad: 0, oro: 0, rort: false };
  // Den som börjar en bit in i banan ska inte få alla på en gång.
  const mitt = () => (H[0].z + H[1].z) / 2;
  while (vantar.nr < ANINGAR.length && mitt() < ANINGAR[vantar.nr].z - 6) vantar.nr++;
  vantar.trad = Math.min(vantar.nr, ANINGAR.length - 1);
  /** Ett steg: ju närmare den är, desto tydligare. */
  function steget(nara: number, sida: number) {
    const z = mitt();
    skalv.nu = Math.max(skalv.nu, 0.12 + 0.5 * nara);
    vantar.oro = 1;
    vantar.tid = 0;
    rexsteg(0.15 + 0.7 * nara, sida * 0.5);
    for (const q of vy.v.bana.skalar) if (Math.abs(q.z - z) < 20) iSkal.g.position.set(skalX(q), q.y + SKAL.hojd - 0.045, q.z), iSkal.nytt(0.45 + 0.55 * nara);
    const spar = SPAR.reduce((a, b) => (Math.abs(b[1] - z) < Math.abs(a[1] - z) ? b : a));
    if (Math.abs(spar[1] - z) < 20) iSpar.g.position.set(spar[0] + Math.sin(spar[2]) * 0.3 * SPARSKALA, yta(spar[0], spar[1]) + 0.08 * SPARSKALA, spar[1] + 0.3 * SPARSKALA), iSpar.nytt(0.45 + 0.55 * nara);
  }
  return {
    rita(bild, t, dt) {
      const z = mitt(), v = vantar, aktiv = z < 20 && z > -815 && d.rex.lage === 'vaktar';
      iSkal.tick(dt);
      iSpar.tick(dt);
      v.tid += dt;
      v.oro = mot(v.oro, 0, 0.7, dt);
      if (v.lyft >= 0) v.lyft += dt;
      // Fåglarna flyger klart även om hundarna springer vidare fort. Sedan sitter de i nästa träd.
      if (v.lyft >= 5 && v.trad < Math.min(v.nr, ANINGAR.length - 1)) (v.trad = Math.min(v.nr, ANINGAR.length - 1)), (v.lyft = -1);
      tradens.visible &&= aktiv;
      flock.syns(aktiv && v.lyft < 5);
      if (!aktiv) return;
      const nu = Math.min(v.nr, ANINGAR.length - 1), a = ANINGAR[nu];
      // Stegen kommer ett i taget. De börjar när hundarna kommer dit, men aldrig mitt i ett hopp eller en ritt.
      // Den som börjar vid skålen ser dem också: inget händer bakom kapitelskylten, innan hundarna har rört sig.
      v.rort ||= H.some((h) => Math.hypot(h.vx, h.vz) > 0.8);
      if (v.rort && v.nr < ANINGAR.length && z < a.z + 3 && (v.om -= dt) <= 0) {
        if (v.steg < a.steg) {
          steget(a.nara * (0.8 + 0.2 * (v.steg / a.steg)), a.sida);
          v.steg++;
          v.om = 1.15 - 0.3 * a.nara;
          if (v.steg === 1) knaket(0.3 + 0.6 * a.nara, a.sida * 0.6);
          if (v.steg === 2) (v.lyft = 0), (v.trad = nu), vingarna(0.3 + 0.6 * a.nara, a.sida * 0.5);
        } else if (z < a.z - 22 || (z < a.z - 8 && v.tid > 6)) (v.nr++), (v.steg = 0), (v.om = 0);
      }
      // Varje steg får träden där den går att luta och svänga tillbaka.
      trad[nu].forEach(({ g }, n) => {
        const sv = Math.max(-1, darr(Math.max(0, v.tid - n * 0.14), 5.5, 1.3)) * (0.08 + 0.1 * a.nara);
        g.rotation.set(sv * 0.3, 0, -a.sida * sv);
      });
      // Fåglarna lyfter ur träden och flyger lågt tvärs över vägen, mitt i bild, bort från det som kommer.
      flock.djur.forEach((_q, n) => {
        const { g, h } = trad[v.trad][n % 2], sida = ANINGAR[v.trad].sida, e = Math.max(0, v.lyft - n * 0.09), x = g.position.x + (slump(n, 2) - 0.5) * 2.6, y = g.position.y + h + 1.3 + slump(n, 4) * 0.3, gz = g.position.z + 0.6 + slump(n, 6) * 1.2;
        // Först breder den ut vingarna och vänder sig, sedan bär det iväg.
        const upp = v.lyft < 0 ? 0 : mjuk(e, 0, 0.28), sitter = slump(n, 7) * 6, dv = sida * -P * 0.5 - sitter;
        flock.stall(n, x - sida * e * upp * (7.5 + n * 0.5), y + Math.sin(e * 2.4 + n) * 0.5 * upp - mjuk(e, 0, 0.6) * (h - 3.4) + Math.max(0, e - 1.9) ** 2 * 1.5, gz + e * upp * (1.2 - n * 0.5), sitter + Math.atan2(Math.sin(dv), Math.cos(dv)) * upp, upp, t + n, 1.5 * Math.max(0.01, 1 - mjuk(v.lyft, 4.2, 5)));
      });
      // Hundarna stannar upp, spetsar öronen och tittar dit.
      const oro = mjuk(klam(v.oro));
      if (oro > 0.2 && v.nr < ANINGAR.length) H.forEach((h, i) => {
        if (h.ombord || !h.paMarken || Math.hypot(h.vx, h.vz) > 0.8 || h.dricker) return;
        const m = trad[nu][0].g.position, sida = Math.atan2(m.x - h.x, m.z - h.z) - h.vinkel, s2 = Math.atan2(Math.sin(sida), Math.cos(sida));
        bild.hundar[i].hallning = { ...bild.hundar[i].hallning, titta: { sida: klam(s2, -1.2, 1.2) * oro, upp: 0.35 * oro } };
      });
    },
    handelse(_v, h) {
      // När den syns på riktigt är det dess egna stamp som når ända bort till skålen.
      if (h.typ !== 'dino:stamp') return;
      skalv.nu = Math.max(skalv.nu, 0.5);
      const q = vy.v.bana.skalar.reduce((a, b) => (Math.abs(b.z - h.z) < Math.abs(a.z - h.z) ? b : a));
      iSkal.g.position.set(skalX(q), q.y + SKAL.hojd - 0.045, q.z);
      iSkal.nytt(1);
      const spar = SPAR.at(-1)!;
      iSpar.g.position.set(spar[0] + Math.sin(spar[2]) * 0.3 * SPARSKALA, yta(spar[0], spar[1]) + 0.08 * SPARSKALA, spar[1] + 0.3 * SPARSKALA);
      iSpar.nytt(1);
    },
  };
}
