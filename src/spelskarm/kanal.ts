import * as THREE from 'three';
import { PLOGBREDD } from '../regler/maskiner';

/**
 * Kanalen över åkern som en liten karta, sedd uppifrån: hur långt det är till kanalens mitt och hur många meter in på vägen.
 * Marken läser kartan och öppnar sig där det är grävt, så att kanalen blir en riktig ränna att titta ner i.
 */
type P2 = [number, number];
const TAT = 8, RUNT = 2.4, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mjuk = (a: number, b: number, v: number) => { const t = klam((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Halva bredden, och hur mycket bredare den är vid början där röret mynnar. */
export const HALV = PLOGBREDD / 2, DAMM = 0.2;
/** Botten och vattenytan, räknat från marken. */
export const BOTTEN = -0.36, YTA = -0.13;
/** Var vattenytan i diket ligger när det är torrt och när det är fullt, och var botten är. */
export const DIKE = { torrt: -2.5, fullt: -0.45, botten: -2.35 };
/** Mynningen: så mycket bredare blir kanalen de sista metrarna, som en liten vik. */
const VIDGAS = 0.95, VIKEN = 2.4;

export const kanal = {
  karta: { value: null as THREE.Texture | null },
  /** Hörnet och storleken i världen. Utan kanal ligger den utom räckhåll. */
  ruta: { value: new THREE.Vector4(1e6, 1e6, 1, 1) },
  /** Så långt är det grävt, och så långt in på vägen ligger strandkanten. */
  fram: { value: 0 },
  slut: { value: 1e6 },
};
export const kanalbredd = (s: number) => HALV + DAMM * (1 - mjuk(0.4, 1.8, s)) + VIDGAS * klam((s - kanal.slut.value) / VIKEN + 1) ** 2;
/** Sista biten lutar kanalen ner mot diket, så att vattenytorna möts i samma höjd när det är fullt. */
const lut = (s: number) => mjuk(kanal.slut.value - 3.4, kanal.slut.value - 1, s);
export const kanalyta = (s: number) => YTA + (DIKE.fullt - 0.02 - YTA) * lut(s);
export const kanalbotten = (s: number) => BOTTEN - 0.5 * lut(s);
/** Kanalen slutar i en rundad spets: ju längre ut åt sidan, desto tidigare tar den slut. Rundast är den innan plogen har kommit i gång. */
const spets = (r: number, s: number) => (0.75 - 0.35 * mjuk(2.4, 4, kanal.fram.value)) * (r / kanalbredd(s)) ** 2;
/** Hur öppen kanalen är på ett ställe, från 0 till 1. Dammen vid röret finns från början. */
const oppen = (s: number) => Math.max(mjuk(0, 1.2, kanal.fram.value - s), 1 - mjuk(0.5, 1.2, s));
export const OPPEN = `uniform float fram,kslut;
float oppen(float s){return max(smoothstep(0.,1.2,fram-s),1.-smoothstep(.5,1.2,s));}
float kanalbredd(float s){float v=clamp((s-kslut)/${VIKEN.toFixed(2)}+1.,0.,1.);return ${HALV.toFixed(3)}+${DAMM.toFixed(3)}*(1.-smoothstep(.4,1.8,s))+${VIDGAS.toFixed(3)}*v*v;}
float spets(float r,float s){float t=r/kanalbredd(s);return (.75-.35*smoothstep(2.4,4.,fram))*t*t;}
`;
/** Kartan i skuggspråket: avståndet till kanalens mitt, hur långt in på vägen det är och hur långt ut i diket. */
export const KARTAN = `uniform sampler2D kanalkarta;uniform vec4 kanalruta;${OPPEN}
vec3 kanalen(vec2 p){vec2 n=(p-kanalruta.xy)/kanalruta.zw;return n.x>0.&&n.x<1.&&n.y>0.&&n.y<1.?texture2D(kanalkarta,n).rgb:vec3(9.,0.,-9.);}
`;
/** Det som `KARTAN` behöver. */
export const kanalkarta = { kanalkarta: kanal.karta, kanalruta: kanal.ruta, fram: kanal.fram, kslut: kanal.slut };
/** Strömmen där kanalen har runnit ut i diket: ljusa strimmor som breder ut sig. Samma i båda vattnen, så att det inte blir någon skarv. */
export const utlopp = { kalla: { value: new THREE.Vector2() }, jamn: { value: 0 } };
export const UTLOPP = `uniform vec2 kalla;uniform float jamn;
float utlopp(vec2 p){vec2 r=p-kalla;float l=length(r),v=atan(r.x,-r.y),f=l-tid*2.2;
return smoothstep(.56,.7,n3(vec3(f*1.1,3.,v*6.))*.7+n3(vec3(f*3.2,7.,v*12.5))*.3)*.75*jamn*(1.-smoothstep(.34,.85,abs(v)))*(1.-smoothstep(4.4,9.,l));}
`;

let avst = new Float32Array(0), langs = avst, bred = 0, hog = 0;
/** Ritar kartan längs vägen, från början till strandkanten `strand` meter in och en liten bit till. */
export function ritaKanal(vid: (s: number) => P2, strand: number, strandz: (x: number) => number) {
  const slut = strand + 0.8;
  kanal.slut.value = strand;
  let [x0, x1, z0, z1] = [1e9, -1e9, 1e9, -1e9];
  for (let s = 0; s <= slut; s += 0.5) { const [x, z] = vid(s); [x0, x1, z0, z1] = [Math.min(x0, x), Math.max(x1, x), Math.min(z0, z), Math.max(z1, z)]; }
  [x0, x1, z0, z1] = [x0 - RUNT, x1 + RUNT, z0 - RUNT, z1 + RUNT];
  bred = Math.ceil((x1 - x0) * TAT);
  hog = Math.ceil((z1 - z0) * TAT);
  avst = new Float32Array(bred * hog).fill(9);
  langs = new Float32Array(bred * hog);
  // De sista metrarna viker sig kanten efter stranden, precis som vallarna i `langs` i `bevattning.ts`. Kartan måste göra samma sak, annars hänger det kvar en flik av marken utanför vallen.
  const rikt = (s: number): P2 => { const [ax, az] = vid(s - 0.25), [bx, bz] = vid(s + 0.25), l = Math.hypot(bx - ax, bz - az) || 1; return [(bx - ax) / l, (bz - az) / l]; };
  const [ex, ez] = vid(strand), [ux, uz] = rikt(strand);
  const vikt = (s: number, X: number) => {
    const t = mjuk(strand - 1.7, strand, s), dz = rikt(s)[1];
    if (t <= 0 || Math.abs(dz) < 0.2) return 0;
    const u = klam((vid(s)[0] - X) / dz, -RUNT, RUNT);
    return (strandz(ex - uz * u) - ez - ux * u) * t;
  };
  for (let s = 0; s <= slut; s += 0.06) {
    const [x, z] = vid(s), i0 = Math.floor((x - x0) * TAT), k0 = Math.floor((z - z0) * TAT), n = Math.ceil(RUNT * TAT);
    for (let k = Math.max(0, k0 - n); k <= Math.min(hog - 1, k0 + n); k++) for (let i = Math.max(0, i0 - n); i <= Math.min(bred - 1, i0 + n); i++) {
      const X = x0 + (i + 0.5) / TAT, d = Math.hypot(X - x, z0 + (k + 0.5) / TAT - vikt(s, X) - z), p = k * bred + i;
      if (d < avst[p]) (avst[p] = d), (langs[p] = s);
    }
  }
  // Stegen längs vägen är sex centimeter. Lägg till biten emellan, annars blir spetsen hackig.
  for (let p = 0; p < avst.length; p++) {
    if (avst[p] > RUNT || !langs[p]) continue;
    const s = langs[p], [x, z] = vid(s), [ax, az] = vid(s - 0.05), [bx, bz] = vid(s + 0.05), l = Math.hypot(bx - ax, bz - az) || 1;
    langs[p] = s + klam(((x0 + ((p % bred) + 0.5) / TAT - x) * (bx - ax) + (z0 + (Math.floor(p / bred) + 0.5) / TAT - vikt(s, x0 + ((p % bred) + 0.5) / TAT) - z) * (bz - az)) / l, -0.05, 0.05);
  }
  const d = new Uint16Array(bred * hog * 4), h = THREE.DataUtils.toHalfFloat;
  for (let p = 0; p < avst.length; p++) d.set([h(avst[p]), h(langs[p]), h(klam(strandz(x0 + ((p % bred) + 0.5) / TAT) - (z0 + (Math.floor(p / bred) + 0.5) / TAT), -9, 9)), 0], p * 4);
  const t = new THREE.DataTexture(d, bred, hog, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  kanal.karta.value?.dispose();
  kanal.karta.value = t;
  kanal.ruta.value.set(x0, z0, bred / TAT, hog / TAT);
}
/** Hur djupt det är just här, i meter under marken, och hur många meter in på vägen det är. */
export function kanaldjup(x: number, z: number): { djup: number; s: number } {
  const { x: x0, y: z0 } = kanal.ruta.value, i = Math.floor((x - x0) * TAT), k = Math.floor((z - z0) * TAT);
  if (i < 0 || k < 0 || i >= bred || k >= hog) return { djup: 0, s: 0 };
  const p = k * bred + i, s = langs[p], b = kanalbredd(s);
  return { djup: -kanalbotten(s) * oppen(s + spets(avst[p], s)) * (1 - mjuk(b - 0.35, b + 0.12, avst[p])), s };
}
/** Marken släpps när banan byts, så att nästa värld inte får ett hål i sig. */
export const glomKanal = () => (kanal.ruta.value.set(1e6, 1e6, 1, 1), (bred = hog = 0));
