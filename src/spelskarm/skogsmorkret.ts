import * as THREE from 'three';
import { INST } from '../installningar';
import { HUNDAR } from '../karaktarer';
import { iSkogen } from '../regler/skogen';
import { mjuk, type LyktLage } from '../regler/skogsmorker';
import { BLACK, dimma, hud, kontur, konturform, ladan, lyktor, malatMaterial, pa } from './former';
import { halsband } from './hund';
import type { Bilden } from './kapitelvy';
import { LANDSKAP } from './landskap';
import { klotfalt } from './mjuk';
import { Ring } from './ringar';
import { Handlingsknapp } from './symbol';
import { fargaMed, rotform, tjocktlov, type G, type P3 } from './skogsform';
import { ihopLys, Klunga, LJUS, lys, natten, type Plats, type Sken } from './skogsljus';
import { Langsvans } from './svans';
import type { Varldsvy } from './varldsvy';

/**
 * Mörkret i bild. Reglerna säger var det är mörkt och vad som lyser (`Ljuset` i `skogsmorker.ts`), och här blir det målat: marken, stammarna och hundarna mörknar tillsammans, lyktan ger varmt ljus och skallet går som en våg över allt som kan glöda.
 */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), blanda = (a: number, b: number, f: number) => a + (b - a) * f;

// ---------- Vågen ----------
/** Skallets vågor: x, z, sekunder sedan skallet och styrka. */
export const vagor = { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 99, 0)) };
/** `skallsken` svarar som `skalljus` i reglerna: x är hur mycket allt som kan glöda lyser, och y är själva fronten. */
export const LJUSVAG = `uniform vec4 vagor[3];
vec2 skallsken(vec2 p){vec2 l=vec2(0.);for(int i=0;i<3;i++){vec4 q=vagor[i];float d=length(p-q.xy),t=q.z-d/16.;l.x=max(l.x,q.w*smoothstep(0.,.15,t)*(1.-smoothstep(2.6,3.6,t))*(1.-smoothstep(7.5,9.,d)));l.y=max(l.y,q.w*exp(-t*t*90.)*(1.-smoothstep(5.5,9.,d)));}return l;}
`;
/** Lägger till ljus sist i en målad yta, efter mörkret. */
export function medLjus(m: THREE.MeshToonMaterial, kod: string) {
  const bas = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    bas.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `${kod}\n#include <opaque_fragment>`);
  };
  return m;
}
/** En målad yta som svarar på skallet. `glod` i ett hörn säger hur mycket just den delen lyser när vågen går förbi. */
export function svarsmaterial(namn: string, extra = '', huvud = '', horn: [string, string] = ['', ''], uniformer: Record<string, { value: unknown }> = {}) {
  return medLjus(malatMaterial(namn, extra, { huvud: `varying float vGlod;\n${LJUSVAG}${huvud}`, uniformer: { vagor, ...uniformer }, horn: [`attribute float glod;varying float vGlod;\n${horn[0]}`, `vGlod=glod;${horn[1]}`] }),
    'vec2 sv=skallsken(vRum)*(1.-.7*smoothstep(.2,.6,dot(outgoingLight,vec3(.35,.55,.1))));outgoingLight=mix(outgoingLight,(diffuseColor.rgb*.25+vec3(.1,.62,.5))*(.75+.5*akv),min(.92,vGlod*sv.x))+vec3(.3,.85,.75)*sv.y*(.08+.6*vGlod);');
}
/** Rötterna i mörkret. */
export const rotljus = svarsmaterial('rotljus');

// ---------- Hur mörkt det är ----------
/** Det mörka partiet som bilden visar nu: var det börjar och slutar, och hur mörkt det är från 0 till 1. djup är hur nära svart allt utanför ljuset blir: med 1 syns där bara det som lyser själv. */
export const morkret = { fran: 0, till: -1, grad: 0, djup: 0 };
/** I den levande labyrinten hittar ingen utan lyktan. Det första mörkret och gläntan vid jätteträdet är lättare, och i rotlabyrinten, där ingen har någon lykta än, är det bara skumt och pälsen lyser upp vägen. */
const LATTARE = 0.35, DJUP: Record<string, number> = { morkret: LATTARE, labyrinten: 1 }, SKUMT = 0.6;
/** Samma sak till skuggspråket. */
export const morkgrad = { value: new THREE.Vector3(0, -1, 0) };
export const hurMorkt = (z: number) => (morkret.grad <= 0 ? 0 : morkret.grad * mjuk((morkret.fran + 1.8 - z) / 3.6) * mjuk((z - morkret.till + 1.2) / 2.4));

/** Lyktfrukten: ett stort skal i sju veck, tunt som papper, med en krokig stjälk som svansen kan hålla i. Origo är mitt i frukten. */
export const FRUKT = { bygel: 0.84, r: 0.45 } as const;
function fruktform() {
  const V = 42, prof: [number, number][] = [[0.05, 0.43], [0.15, 0.41], [0.31, 0.33], [0.42, 0.18], [0.455, 0], [0.42, -0.19], [0.31, -0.35], [0.15, -0.44], [0.01, -0.46]], c = new THREE.Color(), rand = new THREE.Color('#b8481a'), mitt = new THREE.Color('#f0832a'), ljus = new THREE.Color('#ffc864');
  const skal = fargaMed(hud(Array.from({ length: V }, (_, i) => { const a = -(i / V) * 2 * P, veck = Math.abs(Math.cos(a * 3.5)); return prof.map(([r, y]): P3 => { const u = r * (1 + 0.1 * veck ** 2.4); return [Math.sin(a) * u, y, Math.cos(a) * u]; }); })), (x, y, z) => { const veck = Math.abs(Math.cos(Math.atan2(x, z) * 3.5)); return c.copy(mitt).lerp(ljus, klam(1 - Math.abs(y + 0.04) * 2.4) * (1 - veck * 0.7)).lerp(rand, veck > 0.94 ? 0.75 : Math.abs(y) > 0.38 ? 0.5 : 0); });
  const foder = Array.from({ length: 6 }, (_, k) => lys(pa(tjocktlov(0.42, k % 2 ? '#7fb56a' : '#5f9d5c', 0.2, 0.36), Math.sin(k * 1.047 + 0.3) * 0.17, 0.41, Math.cos(k * 1.047 + 0.3) * 0.17, [0.62, k * 1.047 + 0.3, 0]), 0.8));
  const bygel = rotform([[-0.16, 0.36, 0], [-0.25, 0.58, 0.02], [-0.17, 0.79, 0], [0.01, FRUKT.bygel, 0], [0.18, 0.78, 0], [0.25, 0.58, -0.02], [0.16, 0.36, 0]], () => 0.045, { n: 18, sidor: 7, ton: '#86a878', mossa: 0, fro: 3 });
  return ihopLys([lys(skal, 0.95), ...foder, lys(bygel, 0.8)]);
}

/** Allt ljus som hundarna bär med sig, och mörkret runt det. Svarar med det som ska ritas när hundarna står på sin plats i bilden. */
export function skogsmorkret(vy: Varldsvy, ljus: Sken) {
  const s = iSkogen(vy.v), { ljuset, uggla: ugglan } = s, kl = vy.v.med('klibb'), { r } = s.d.irr;
  const partier = [...ljuset.partier.map((p) => ({ ...p, hur: 1, djup: DJUP[p.id] ?? 0 })), { id: 'irrgangen', fran: r[0] + 2, till: r[4] - 1.5, nu: () => !s.irr.port.sista.vaken, hur: SKUMT, djup: 0 }], grader = new Map(partier.map((p) => [p.id, p.nu() ? 1 : 0]));
  const glantan = s.d.trad.glanta;
  let nu = 0, glanta = 0, djup = 0;
  natten.vaken = (x, z) => { const m = hurMorkt(z); return m < 0.01 ? 1 : 1 - m + m * ljuset.skalljus(x, z); };
  // ---------- Lyktorna ----------
  const alla = ljuset.lyktor, platser: Plats[] = alla.map((q) => ({ x: q.x, y: q.y, z: q.z, s: 1, vaken: q.tand })), frukter = new Klunga(vy, fruktform(), platser, 0.045, { skugga: true });
  const kallor = alla.map((q) => ljus.ny({ x: q.x, y: q.y, z: q.z, golv: 0.02, r: 3.6, gloria: 1.7, bak: true, farg: LJUS.lykta, lampa: 17, fri: true })), sving = alla.map((q) => ({ x: q.x, z: q.z, vx: 0, vz: 0, a: 0, b: 0, va: 0, vb: 0 }));
  // De följer lyktan. Läggs de med `ring` och `lagg` hör de till platsen där de lades, och syns bara när hundarna är där.
  const ring = new Ring(0.95, 'klibb', 'hall'), knapp = new Handlingsknapp('klibb', 0.8);
  vy.rot.add(ring.g, knapp.g);
  let intill = 1;
  // Glittret från eldflugorna som flyger in när den tänds.
  vy.uppdatera.push((t, dt) => {
    const [a, b] = vy.v.hundar, z = (a.z + b.z) / 2;
    // Det mörka partiet närmast hundarna. När det är löst blir det ljust i mjuk takt.
    let narmast: { p: (typeof partier)[number]; d: number } | null = null;
    for (const p of partier) {
      const g = grader.get(p.id)!, vill = +p.nu(), d = z > p.fran ? z - p.fran : z < p.till ? p.till - z : 0;
      grader.set(p.id, vill > g ? Math.min(vill, g + dt / 1.2) : Math.max(vill, g - dt / 2.6));
      if (grader.get(p.id)! > 0 && (!narmast || d < narmast.d)) narmast = { p, d };
    }
    if (narmast && narmast.d < 60) Object.assign(morkret, { fran: narmast.p.fran, till: narmast.p.till, grad: narmast.p.hur * mjuk(grader.get(narmast.p.id)!), djup: narmast.p.djup });
    else {
      // När ugglan rör på sig håller hela gläntan andan: allt som lyser tonar ner, och blicken syns desto tydligare.
      const { lage } = ugglan;
      glanta += ((lage === 'varnar' ? 0.5 : lage === 'tittar' ? 0.62 : lage === 'hoar' ? 0.66 : 0) - glanta) * Math.min(1, dt * (lage === 'sover' ? 2.2 : 5));
      Object.assign(morkret, glanta > 0.01 ? { fran: ugglan.u.zon + 3, till: ugglan.u.z - 12, grad: glanta, djup: 0 } : { grad: 0, djup: 0 });
    }
    nu = blanda(nu, hurMorkt(z - 1), Math.min(1, dt * 2.4));
    const djupt = morkret.djup > LATTARE ? morkret.djup + (LATTARE - morkret.djup) * mjuk((glantan + 1 - z) / 5) : morkret.djup;
    djup = blanda(djup, djupt * hurMorkt(z - 1), Math.min(1, dt * 1.8));
    // Skallets vågor, den senaste först.
    vagor.value.forEach((q, i) => { const w = ljuset.vagor.at(-1 - i); w ? q.set(w.x, w.z, w.t, 0.16 + 0.84 * hurMorkt(w.z)) : q.set(0, 0, 99, 0); });
    alla.forEach((q, i) => {
      const p = platser[i], g = sving[i], d = Math.min(dt, 0.03);
      if (dt > 0) {
        // Den svänger som en pendel när den bärs, och hänger still på sin krok.
        const vx = (q.x - g.x) / dt, vz = (q.z - g.z) / dt, tr = q.lage === 'star' ? 90 : 34;
        g.va += (-(vx - g.vx) * 0.09 - g.a * tr * d - g.va * 3.2 * d);
        g.vb += ((vz - g.vz) * 0.09 - g.b * tr * d - g.vb * 3.2 * d);
        g.a = klam(g.a + g.va * d, -0.5, 0.5);
        g.b = klam(g.b + g.vb * d, -0.5, 0.5);
        Object.assign(g, { x: q.x, z: q.z, vx, vz });
      }
      const w = q.lage === 'star' ? 0.012 : 0.04, m = mjuk(q.tand);
      // Den vrider sig runt bygeln, så att den alltid hänger i kroken eller svansen.
      const rull = g.a + Math.sin(t * 1.3 + i) * w, luta = g.b + Math.sin(t * 0.9 + i * 2) * w, H = q.lage === 'star' ? 0 : FRUKT.bygel;
      Object.assign(p, { x: q.x + Math.sin(rull) * H, y: q.y + H * (1 - Math.cos(rull) * Math.cos(luta)), z: q.z - Math.sin(luta) * H, rull, luta, vaken: m * (0.96 + 0.04 * Math.sin(t * 2.1 + i)), s: 1 + (q.vack ? 0.1 * Math.max(0, 1 - q.tand) * Math.sin(t * 14) : 0) });
      const mork = Math.max(0.25, hurMorkt(q.z));
      Object.assign(kallor[i], { x: p.x, y: p.y, z: p.z, golv: Math.max(0, q.lage === 'bars' ? vy.hundpa[kl].y : 0) + 0.02, styrka: m * (0.2 + 0.1 * mork + 0.012 * Math.sin(t * 2.6 + i)) });
    });
    frukter.rita(z);
    // Ringen under lyktan när någon behöver ta den.
    const h = vy.v.hundar[kl], q = alla.find((l) => l.lage === 'bars') ?? alla.filter((l) => l.vack && s.behover(l)).sort((u, w) => Math.hypot(u.x - h.x, u.z - h.z) - Math.hypot(w.x - h.x, w.z - h.z))[0], ledig = !!q && q.lage !== 'bars' && q.tand > 0.3;
    // Den som står intill lyktan har knappen över sig. Annars hamnar den framför hunden och gömmer den.
    const den = vy.hundpa[kl];
    intill += (+(ledig && Math.hypot(h.x - q.x, h.z - q.z) < 1.8) - intill) * Math.min(1, dt * 6);
    if (ledig) ring.g.position.set(q.x, 0.05, q.z + (q.lage === 'hanger' ? 0.25 : 0)), knapp.g.position.set(blanda(q.x, den.x, intill), blanda(q.y + 1.55, den.y + 2.7, intill), blanda(q.z, den.z - 0.4, intill));
    const nara = ledig && Math.hypot(h.x - q.x, h.z - q.z) < 7;
    ring.rita(t, dt, { visa: ledig, nara, haller: false });
    knapp.rita(t, dt, ledig && nara, ledig && Math.hypot(h.x - q!.x, h.z - q!.z) < 2.2);
  });

  // ---------- Hundarna ----------
  const svans = new Langsvans(HUNDAR.find((k) => k.formaga === 'klibb')!);
  vy.rot.add(svans.g);
  const band = HUNDAR.map((k) => { const f = klotfalt(k.figur.kropp), g = halsband(k, (x, y, z) => f(Math.abs(x), y, z)), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, color: new THREE.Color(1.5, 1.5, 1.5) })); return m; });
  const egna = HUNDAR.map((k) => ljus.ny({ x: 0, y: 0, z: 0, golv: 0.02, r: 1.5, gloria: 0.8, bak: true, farg: k.farg, fri: true }));
  const natt = new THREE.Color('#0a1026'), svart = new THREE.Color('#04050d'), linje = new THREE.Color(BLACK), dis = new THREE.Color(), bas = LANDSKAP.skog;
  let klart = false, linjerna: THREE.Color[] = [];
  return (bild: Bilden, t: number, dt: number) => {
    if (!klart) (klart = true), bild.hundar.forEach((h, i) => h.f.kropp.children[0].add(band[i])), (linjerna = konturfargerna(bild.scen));
    const h = vy.v.hundar[kl], bars = alla.find((q) => q.lage === 'bars'), { f } = bild.hundar[kl], n = alla.indexOf(bars!);
    if (!h.fast && !h.ombord) {
      const p = n >= 0 ? platser[n] : null, nos = f.g.rotation.y;
      f.svans.visible = !svans.rita(f.svans.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(-Math.sin(nos), 0.3, -Math.cos(nos)), p ? { p: [p.x - Math.sin(p.rull ?? 0) * FRUKT.bygel, p.y + FRUKT.bygel * Math.cos(p.rull ?? 0) * Math.cos(p.luta ?? 0) + 0.1, p.z + Math.sin(p.luta ?? 0) * FRUKT.bygel], r: 0.06, ut: 0.26 } : null, t, dt);
    } else svans.g.visible = false;
    // Mörkret och hundarnas egna små ljus.
    ladan.value.set(0, morkret.fran, 99, morkret.grad * (0.93 + 0.11 * djup));
    morkgrad.value.set(morkret.fran, morkret.till, morkret.grad);
    lyktor.slut.value = morkret.till;
    lyktor.mjuk.value = 2.2;
    const lyser = [...alla].filter((q) => q.tand > 0).sort((u, w) => avstand(u, h) - avstand(w, h))[0];
    lyser ? lyktor.ljus.value[0].set(lyser.x, lyser.z, lyser.r * 1.22, mjuk(lyser.tand)) : lyktor.ljus.value[0].set(ugglan.u.x, ugglan.u.z + 3, 13, glanta > 0.01 ? 0.8 : 0);
    bild.hundar.forEach((q, i) => {
      const { x, y, z } = q.f.g.position, m = hurMorkt(z), radd = ljuset.radd[i as 0 | 1];
      // Så länge svamparna i pälsen lyser går de med ett eget ljus in i mörkret. Där det är som svartast syns hundarna desto bättre.
      const pals = i === kl ? s.palsen / INST.skog.pals.antal : 0;
      lyktor.ljus.value[i + 1].set(x, z, 1.75 + 2.6 * pals, 0.6 + 0.22 * djup * (1 - pals) + 0.4 * pals);
      Object.assign(egna[i], { x, y: y + vy.v.typer[i].kropp.hojd * 0.62, z, golv: y + 0.02, styrka: 0.4 * m });
      (band[i].material as THREE.MeshBasicMaterial).opacity = m;
      band[i].visible = m > 0.02;
      // Den som har gått ut i mörkret darrar.
      // Den som ugglan har sett stelnar till, och den som har landat i löven ruskar på sig.
      if (radd > 0.28 && radd < 0.95) q.hallning.skakar = 0.22;
      else if (ugglan.lage === 'hoar' && ugglan.med[i] && ugglan.t < INST.skog.uggla.stot) q.hallning.skakar = 0.2;
      else if (ugglan.yr > 0.35 && ugglan.yr < 1 && ugglan.med[i]) q.hallning.skakar = 1;
      else delete q.hallning.skakar;
    });
    // Diset och ljuset från himlen följer med ner i mörkret.
    const fog = bild.scen.fog as THREE.Fog;
    dis.copy(fog.color).lerp(natt, nu * 0.85).lerp(svart, djup * 0.94);
    fog.color.copy(dis);
    dimma.farg.value.copy(dis);
    if (bild.scen.background instanceof THREE.Color) bild.scen.background.copy(dis);
    // Där bara lyktan lyser är det den träffar ljust, så att hundarna syns tydligt.
    bild.luft.intensity = bas.luft[2] * (1 - 0.2 * nu + 0.3 * djup);
    bild.sol.intensity = bas.sol[1] * (1 - 0.35 * nu + 0.35 * djup);
    // I det svarta syns inga linjer. Färgen delas av alla kapitel, så den ändras bara medan den här bilden ritas.
    if (djup > 0.01) {
      bild.scen.onBeforeRender = () => linjerna.forEach((q) => q.copy(linje).lerp(svart, djup * 0.9));
      bild.scen.onAfterRender = () => { linjerna.forEach((q) => q.copy(linje)); bild.scen.onBeforeRender = bild.scen.onAfterRender = () => {}; };
    }
  };
}
/** Färgen på alla vanliga linjer i bilden. */
function konturfargerna(rot: THREE.Object3D) {
  const ut = new Set<THREE.Color>(), vanlig = new THREE.Color(BLACK);
  rot.traverse((o) => { const q = ((o as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms?.kfarg?.value; if (q instanceof THREE.Color && q.equals(vanlig)) ut.add(q); });
  return [...ut];
}
const avstand = (q: LyktLage, h: { x: number; z: number }) => Math.hypot(q.x - h.x, q.z - h.z);

/** Slår ihop det som växer i en mörk bit till en enda form, som svarar på skallet. */
export function svarande(vy: Varldsvy, delar: G[], z: number, d: number, kant = 0.045, material: THREE.Material = rotljus) {
  const form = konturform(ihopLys(delar)), m = new THREE.Mesh(form, material), g = new THREE.Group();
  m.castShadow = m.receiveShadow = true;
  g.add(m, new THREE.Mesh(form, kontur(kant)));
  vy.rot.add(g);
  vy.bitar.push({ g, z, d });
  delar.length = 0;
  return g;
}
