import * as THREE from 'three';
import { INST } from '../installningar';
import { AXLAR, BAKAXEL, LED, LYFT, SLAG, vrid, type MaskinLage } from '../regler/maskiner';
import { hjulform, linsform, lockform, pupillform } from './fordon';
import { kontur, konturform, malat, ogat, sak } from './former';
import { Gripklo } from './gripklo';
import { ljud } from './ljud';
import { BOM, BOMMEN, bomform, BYGGE, DRAG, dragform, kolvform, krokform, larvform, lassform, LASTARM, lastarmform, plattform, plogform, skopform, SKOPLED, STICKAN, stickform } from './maskinform';
import { pilform, Uppstig, Visare } from './pilar';
import { Rok } from './rok';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
type V3 = THREE.Vector3;
const P = Math.PI, v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mellan = (a: number, b: number, f: number) => a + (b - a) * f;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mot = (fran: number, till: number, k: number) => fran + (till - fran) * Math.min(1, k);
const finns = (o: THREE.Object3D | null): boolean => !o || (o.visible && finns(o.parent));

/** Samma form på många ställen, som hjulen och ögonen på alla maskiner: ett ritanrop, och ett till för konturen. Varje exemplar följer en egen punkt. */
class Flock {
  private punkter: { o: THREE.Object3D; hos: THREE.Object3D; farg?: THREE.Color }[] = [];
  private m!: THREE.InstancedMesh;
  private k: THREE.InstancedMesh | null = null;
  constructor(private form: G, private kant = 0.04, private material: THREE.Material = malat, private skugga = true) {}
  /** Ett exemplar som sitter fast i `hos`. */
  i(hos: THREE.Object3D, x = 0, y = 0, z = 0, s: [number, number, number] = [1, 1, 1], farg?: THREE.Color) {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    o.scale.set(...s);
    hos.add(o);
    this.punkter.push({ o, hos: o, farg });
    return o;
  }
  /** Ett exemplar som placeras direkt i världen, men bara syns när `hos` gör det. */
  fri(hos: THREE.Object3D) {
    const o = new THREE.Object3D();
    this.punkter.push({ o, hos });
    return o;
  }
  bygg(rot: THREE.Object3D) {
    const n = Math.max(1, this.punkter.length), f = this.kant ? konturform(this.form) : this.form;
    this.m = new THREE.InstancedMesh(f, this.material, n);
    this.m.castShadow = this.skugga;
    this.m.receiveShadow = this.skugga;
    this.m.frustumCulled = false;
    rot.add(this.m);
    if (!this.kant) return;
    this.k = new THREE.InstancedMesh(f, kontur(this.kant), n);
    this.k.instanceMatrix = this.m.instanceMatrix;
    this.k.frustumCulled = false;
    rot.add(this.k);
  }
  steg() {
    let n = 0;
    for (const { o, hos, farg } of this.punkter) {
      if (!o.visible || !finns(hos)) continue;
      this.m.setMatrixAt(n, o.matrixWorld);
      if (farg) this.m.setColorAt(n, farg);
      n++;
    }
    this.m.count = n;
    this.m.visible = n > 0;
    this.m.instanceMatrix.needsUpdate = true;
    if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
    if (this.k) (this.k.count = n), (this.k.visible = n > 0);
  }
}

/** Var maskinen är i den här bilden, mellan två steg i reglerna. */
function lage(q: MaskinLage, f: number) {
  const a = q.forr;
  return { x: mellan(a.x, q.x, f), z: mellan(a.z, q.z, f), vinkel: a.vinkel + vrid(q.vinkel, a.vinkel) * f, plogvinkel: a.plogvinkel + vrid(q.plogvinkel, a.plogvinkel) * f, rullat: mellan(a.rullat, q.rullat, f), arm: mellan(a.arm, q.arm, f), rack: mellan(a.rack, q.rack, f) };
}
type Nu = ReturnType<typeof lage>;
/** tyngd är hur mycket maskinen lutar framåt av det som hänger i armen. */
interface Redskap { steg(nu: Nu, t: number, dt: number): void; tyngd?(): number }
/** Så högt över målet pilen studsar: över grushögen, diket, pumpan, jorden, röret och öppningen i vallen. */
const MALHOJD = { lasta: 3.3, tippa: 1.5, lyft: 2.4, grav: 2.6, ta: 2.2, lagg: 2.6 };
const LINS_SOVER = new THREE.Color('#8a7f78'), LINS_VAKEN = new THREE.Color('#fff3b8');

/** Alla maskiner i banan: snälla jättar som sover tills båda hundarna har hoppat upp. */
export function maskinerna(vy: Varldsvy) {
  const { v } = vy, alla = v.maskiner;
  if (!alla.length) return;
  const basfarg = () => new THREE.MeshBasicMaterial({ vertexColors: true }), hjul = new Flock(hjulform(1, 1, 12), 0.045), lins = new Flock(linsform(), 0, new THREE.MeshBasicMaterial(), false), pupill = new Flock(pupillform(), 0, basfarg(), false), lock = new Flock(lockform('#ffffff'), 0.03);
  const kolvar = new Flock(kolvform(), 0.03, malat, false), plattor = new Flock(plattform(), 0.04);
  const typer = v.typer.map((k) => k.formaga), pilar = typer.map((f) => new Flock(pilform(f, 1.5), 0, basfarg(), false));
  // Ska redskapet upp eller ner sitter actionknappen ovanför den som sköter det.
  const knappar = typer.map((f) => { const p = new Handlingsknapp(f); vy.rot.add(p.g); return p; }), rok = new Rok();
  vy.rot.add(rok.m);
  // Tre pilar på marken i varje färg räcker, för bara en maskin i taget körs.
  const markpilar = pilar.map((f) => ({ o: [0, 1, 2].map(() => ({ o: f.fri(vy.rot), s: 0 })), visa: false, syns: 0, dit: null as [number, number] | null })), visare = typer.map((f) => { const p = new Visare(f); vy.rot.add(p.g); return p; }), uppstig = typer.map((f) => new Uppstig(vy.rot, f));

  const vyer = alla.map((q, nr) => {
    const { m } = q, b = BYGGE[m.typ], g = new THREE.Group(), kropp = new THREE.Group();
    g.rotation.order = 'YXZ';
    g.add(kropp);
    kropp.add(sak(b.plat(), 0.045));
    vy.lagg(g, q.x, 0, q.z);
    const bit = vy.bitar.at(-1)!;
    bit.d = 14;
    const rullar = b.hjul.flatMap((h) => [-1, 1].map((s) => { const nav = new THREE.Group(); nav.position.set(s * h.x, h.r, h.z); g.add(nav); return { h, nav, o: hjul.i(nav, 0, 0, 0, [h.b, h.r, h.r]) }; }));
    const lockfarg = new THREE.Color(b.lock), linsfarg = LINS_SOVER.clone();
    const ogon = [-1, 1].map((s) => {
      const o = new THREE.Group();
      o.position.set(s * b.ogon.x, b.ogon.y, b.ogon.z);
      o.rotation.y = s * 0.12;
      o.scale.setScalar(b.ogon.s);
      kropp.add(o);
      return { lins: lins.i(o, 0, 0, 0.06, [1, 1, 1], linsfarg), pupill: pupill.i(o, 0, 0, 0.235), lock: lock.i(o, 0, 0, 0, [1, 1, 1], lockfarg) };
    });
    const redskap: Redskap = { traktor: q.plog ? plogen : kroken, lastare: skopan, gravare: gravarmen }[m.typ](q, g, kropp);
    let vaken = q.igang ? 1 : 0, blink = 2, varIgang = q.igang, skak = 0, svang = 0, gas = 0, fjader = 0, fjaderfart = 0, forraVinkel = q.vinkel, forraX = q.x, forraZ = q.z, rokt = 0, damm = 0, sida = 0, ombord = 0, vantat = 0;

    return (t: number, dt: number) => {
      const nu = lage(q, vy.andel);
      bit.z = nu.z;
      if (!g.visible) return;
      g.position.set(nu.x, 0, nu.z);
      g.rotation.y = nu.vinkel;
      const fart = dt ? Math.hypot(nu.x - forraX, nu.z - forraZ) / dt : 0, vridfart = dt ? vrid(nu.vinkel, forraVinkel) / dt : 0, rikt = (nu.x - forraX) * Math.sin(nu.vinkel) + (nu.z - forraZ) * Math.cos(nu.vinkel) < 0 ? -1 : 1;
      [forraX, forraZ, forraVinkel] = [nu.x, nu.z, nu.vinkel];
      if (q.igang && !varIgang) (skak = 1), (fjaderfart = 1.6), (blink = 1.5);
      varIgang = q.igang;
      skak = Math.max(0, skak - dt * 1.1);
      const pa = v.hundar.filter((h) => h.ombord === m.id).length;
      if (pa !== ombord) fjaderfart -= pa > ombord ? 0.9 : -0.6;
      ombord = pa;
      const kor = pa === 2 && !q.klar, tur = v.vaken(q), nara = v.hundar.some((h) => Math.hypot(h.x - nu.x, h.z - nu.z) < INST.forma.radie + 2.5);
      gas = mot(gas, klam(fart / INST.maskin.fart), dt * 5);
      // Traktorns framhjul står precis så snett som svängen kräver, och står kvar så när den stannar.
      if (m.typ !== 'traktor') svang = mot(svang, klam(vridfart * 0.45, -0.55, 0.55), dt * 7);
      else if (fart > 0.4) svang = mot(svang, klam(Math.atan2(AXLAR * vridfart * rikt, fart), -0.7, 0.7), dt * 8);

      // Kroppen gungar på hjulen, niger när någon hoppar upp och skakar när motorn går.
      fjaderfart += (-fjader * 95 - fjaderfart * 9) * dt;
      fjader += fjaderfart * dt;
      const andas = q.igang ? 0 : Math.sin(t * 1.5 + nr) * 0.5 + 0.5, dunk = q.igang && !q.klar ? Math.sin(t * 34) * (0.012 + skak * 0.05) : 0;
      kropp.position.y = fjader * 0.5 + dunk + Math.abs(Math.sin(nu.rullat * 1.7)) * 0.05 * gas;
      kropp.scale.set(1 + andas * 0.006, 1 + andas * 0.016, 1);
      kropp.rotation.set(fjader * 0.12 - gas * 0.012 + (redskap.tyngd?.() ?? 0), 0, -svang * 0.1 + Math.sin(nu.rullat * 1.1) * 0.012 * gas + (q.igang ? 0 : Math.sin(t * 0.75 + nr) * 0.004));
      for (const { h, nav, o } of rullar) {
        o.rotation.x = nu.rullat / h.r;
        if (h.styr) nav.rotation.y = svang;
      }

      // Ögonen: de sover, kikar på den som kommer nära och följer sedan det de är på väg till.
      vaken = mot(vaken, q.igang ? 1 : 0, dt * (q.igang ? 6 : 2));
      blink -= dt;
      if (blink < -0.14) blink = 2.4 + Math.random() * 3;
      const narmast = v.hundar.reduce((a, h) => (Math.hypot(a.x - nu.x, a.z - nu.z) < Math.hypot(h.x - nu.x, h.z - nu.z) ? a : h)), mal = q.mal(), titta: [number, number] = kor ? mal.dit : [narmast.x, narmast.z];
      sida = mot(sida, klam(vrid(Math.atan2(titta[0] - nu.x, titta[1] - nu.z), nu.vinkel) / 1.1, -1, 1), dt * 6);
      const kika = !q.igang && tur && nara ? klam(Math.sin(t * 0.9 + nr) * 3 - 1.4) * 0.3 : 0, upp = q.klar && q.efterat > 1.5 ? 0.62 : 1 + skak * 0.2, oppna = blink < 0 && q.igang ? 0.1 : vaken * upp;
      ogon.forEach((o, i) => {
        o.lock.rotation.x = P / 2 - Math.max(oppna, i ? kika : 0) * 2.6;
        o.pupill.position.set(sida * 0.17, 0, 0.235);
      });
      linsfarg.lerpColors(LINS_SOVER, LINS_VAKEN, Math.min(1, Math.max(oppna, vaken * 0.8) * 1.3));

      redskap.steg(nu, t, dt);

      // Röken: små snarkningar när den sover, en stor puff när den startar och sedan i takt med gasen.
      const ror = v3(...b.avgas);
      if (q.igang ? !q.klar || q.efterat < 4 : tur) {
        rokt -= dt * (q.igang ? 1 + gas * 1.4 + skak * 4 : 1);
        if (rokt < 0) {
          rokt = q.igang ? 0.26 : 2.6;
          kropp.localToWorld(ror);
          rok.puff(ror, [(Math.random() - 0.5) * 0.5, q.igang ? 1.6 + gas + skak * 2 : 0.7, (Math.random() - 0.5) * 0.5], q.igang ? 0.26 + gas * 0.1 + skak * 0.3 : 0.2, q.igang ? 1.1 : 1.8, skak > 0.3 ? '#8f8a94' : '#f2ece2');
        }
      }
      // Dammet efter hjulen.
      damm -= dt * gas;
      if (damm < 0) {
        damm = 0.14;
        const s = Math.random() < 0.5 ? -1 : 1, bak = v3(s * 1.35, 0.25, m.typ === 'traktor' ? -2.2 : -2.5);
        g.localToWorld(bak);
        rok.puff(bak, [(Math.random() - 0.5) * 0.8, 0.5, (Math.random() - 0.5) * 0.8], 0.24, 0.8, '#ecd6ac');
      }

      // Vad som ska göras: pilarna visar vägen och redskapet när de kör.
      if (!kor || m.sjalv) return void (vantat = 0);
      const redo = q.byter <= 0;
      const mp = markpilar[q.kor], nyttMal = !!mp.dit && mp.syns > 0.05 && Math.hypot(mp.dit[0] - mal.dit[0], mp.dit[1] - mal.dit[1]) > 1.5;
      mp.visa = redo && !nyttMal && !(q.framme() && m.typ !== 'traktor');
      if (mp.visa) mp.dit = mal.dit;
      if (mp.visa) mp.o.forEach((p, i) => {
        // Pilarna ligger längs vägen och rullar framåt en bit i taget. De som skulle hamna på målet bleknar, annars ligger de i en hög och sticker upp ur gruset eller jorden.
        const steg = 1.55, s = (((t * 0.9) % 1) + i) * steg + (m.typ === 'gravare' ? 0.4 : 0.2), [x, z] = framat(q, nu, mal.dit, s), [x2, z2] = framat(q, nu, mal.dit, s + 0.6), fram = Math.hypot(x2 - x, z2 - z), kvar = m.typ === 'gravare' ? Math.hypot(x - mal.dit[0], z - mal.dit[1]) - 2 : 9;
        p.s = Math.sin(klam((((t * 0.9) % 1) + i) / 3) * P) * klam(fram / 0.5) * klam(kvar / 0.9);
        p.o.position.set(x, 0.12, z);
        if (fram > 0.05) p.o.rotation.y = Math.atan2(x2 - x, z2 - z) + P;
      });
      // Målet har en pil över sig tills de är framme, för marken bakom maskinen syns inte.
      const d = q.nu;
      if (redo && d && 'x' in d && !q.framme()) visa(q.kor, d.x, MALHOJD[d.gor], d.z);
      vantat = redo && mal.nere !== q.nere ? vantat + dt : 0;
      // Ligger ankorna i vägen är det i stället den som kör som ska trycka, för att tuta.
      const trycks = [vantat > 0.12, redo && q.tutas];
      ([q.kor ? 0 : 1, q.kor] as const).forEach((i, n) => {
        const [x, y, z] = q.plats(i);
        knappar[i].g.position.set(x, y + 2.45, z);
        knappar[i].rita(t, dt, trycks[n]);
      });
    };
  });
  const flockar = [hjul, lins, pupill, lock, kolvar, plattor, ...pilar];
  flockar.forEach((f) => f.bygg(vy.rot));
  const visas = typer.map(() => false);
  function visa(i: number, x: number, y: number, z: number) {
    visas[i] = true;
    visare[i].g.position.set(x, y, z);
  }
  vy.uppdatera.push((t, dt) => {
    visas.fill(false);
    markpilar.forEach((p) => (p.visa = false));
    if (!alla.some((q) => !q.m.sjalv && v.hundar.every((h) => h.ombord === q.m.id) && !q.klar)) knappar.forEach((p) => p.rita(t, dt, false));
    vyer.forEach((f) => f(t, dt));
    visare.forEach((p, i) => p.rita(t, dt, visas[i]));
    // Pilarna på marken växer fram och krymper bort där de ligger.
    for (const p of markpilar) {
      p.syns = klam(p.syns + (p.visa ? dt : -dt) / 0.22);
      for (const { o, s } of p.o) {
        o.visible = p.syns * s > 0.02;
        o.scale.setScalar(Math.max(0.001, p.syns * s));
        o.updateMatrixWorld();
      }
    }
    // Var de ställer sig för att hoppa upp på nästa maskin, och till sist på pumpan.
    // Märket på marken växer fram ungefär när knappen ovanför gör det. Längre bort syns det ändå knappt i diset.
    const upp = vy.film ? null : v.uppstigning(), nog = ([x, z]: readonly number[]) => Math.hypot(x - ogat.x, ogat.y, z - ogat.z) < 44;
    uppstig.forEach((p, i) => p.rita(t, dt, upp && !v.hundar[i].ombord && nog(upp.platser[i]) ? upp.platser[i] : null, v.handling(i as 0 | 1).typ === 'stigpa'));
    vy.rot.updateMatrixWorld();
    for (const f of flockar) f.steg();
    rok.steg(dt);
    motorljud();
  });

  /** Motorn hörs när någon maskin går, starkast när den kör. */
  function motorljud() {
    const q = alla.find((m) => m.igang && (!m.klar || m.efterat < 5)), nara = q && Math.abs(q.z - v.hundar[0].z) < 40;
    ljud.motor(q ? klam(q.fart / INST.maskin.fart) : 0, nara ? (q.klar ? 0.5 * klam(1 - (q.efterat - 3.5) / 1.5) : 0.42 + 0.3 * klam(q.fart / INST.maskin.fart)) : 0);
  }

  // ---------- Redskapen ----------
  /** Plogen hänger i kulan och svänger efter i kurvorna. Så länge traktorn sover vilar den på marken. */
  function plogen(q: MaskinLage, g: THREE.Group, kropp: THREE.Group) {
    const led = new THREE.Group(), plog = new THREE.Group(), stang = new THREE.Group(), hjulet = new THREE.Group();
    plog.add(sak(plogform(), 0.04), hjulet);
    stang.add(sak(dragform(), 0.035));
    stang.position.y = DRAG;
    hjulet.position.set(0, 0.29, -0.36);
    led.add(plog, stang);
    g.add(led);
    const stod = hjul.i(hjulet, 0, 0, 0, [0.2, 0.29, 0.29]), kolv = kolvar.fri(g);
    let vaken = q.igang ? 1 : 0, jord = 0;
    led.position.z = -LED;
    return {
      steg(nu: Nu, t: number, dt: number) {
        vaken = mot(vaken, q.igang ? 1 : 0, dt * 5);
        const upp = mellan(0.33, nu.arm * LYFT, vaken), grav = nu.arm < 0.3 && q.fart > 0.4 && !q.klar;
        led.rotation.y = vrid(nu.plogvinkel, nu.vinkel);
        plog.position.y = upp + (grav ? Math.sin(t * 31) * 0.012 : 0);
        const ner = plog.position.y + 0.84 - DRAG;
        stang.rotation.x = Math.atan2(ner, 0.92);
        stang.scale.z = Math.hypot(ner, 0.92);
        stod.rotation.x = nu.rullat / 0.29;
        g.updateMatrixWorld(true);
        // Kolven som lyfter den går från traktorns rygg till bågen.
        strack(kolv, kropp.localToWorld(v3(0, 2.05, -2.5)), plog.localToWorld(v3(0, 1.36, -0.91)));
        // Jorden välter upp åt båda håll.
        jord -= dt;
        if (!grav || jord > 0) return;
        jord = 0.05;
        const s = Math.random() < 0.5 ? -1 : 1, p = plog.localToWorld(v3(s * (0.75 + Math.random() * 0.25), 0.3, -1.6 - Math.random() * 0.5));
        vy.puff(p.x, 0.25, p.z, Math.random() < 0.55 ? '#7a4a28' : '#a86f41', 1, 2.8);
      },
    };
  }
  /** Traktorn som bara ska dra har en krok, och i den sitter repet. */
  function kroken(_q: MaskinLage, g: THREE.Group) {
    const krok = sak(krokform(), 0.03);
    krok.position.set(0, DRAG, -LED);
    g.add(krok);
    return { steg() {} };
  }

  /** Skopan sitter i två böjda armar och hålls vågrät medan den lyfts. */
  function skopan(q: MaskinLage, g: THREE.Group, kropp: THREE.Group) {
    const armar = new THREE.Group(), skopa = new THREE.Group(), last = new THREE.Mesh(lassform(q.m.sjalv), malat);
    armar.position.set(...LASTARM);
    armar.add(sak(lastarmform(), 0.04));
    skopa.position.set(...SKOPLED);
    const kar = sak(skopform(3.1, 0.82, 8), 0.04);
    kar.position.set(0, 0.24, 0.62);
    last.position.set(0, 0.42, 0.72);
    last.castShadow = true;
    skopa.add(kar, last);
    armar.add(skopa);
    kropp.add(armar);
    const kolv = [-1, 1].map(() => kolvar.fri(g)), platta = plattor.i(kropp, 0, 2.5, 1.1);
    let tippar = 0, full = q.last ? 1 : 0, vaken = q.igang ? 1 : 0, uppe = 0;
    return {
      steg(nu: Nu, _t: number, dt: number) {
        // Skopan vilar mot marken tills den vaknar.
        vaken = mot(vaken, q.igang ? 1 : 0, dt * 4);
        const d = q.nu, haller = q.last || full > 0.5, vill = d?.gor === 'tippa' && q.redo && q.last ? klam((0.92 - nu.arm) / 0.4) * 1.5 : haller ? -0.5 : 0;
        tippar = mot(tippar, vill, dt * 8);
        // När skopan tippar stannar armarna kvar uppe, och efteråt sänks de mjukt.
        uppe = d?.gor === 'tippa' && q.redo ? 1 : mot(uppe, 0, dt * 5);
        const arm = mellan(nu.arm * vaken, Math.max(nu.arm, 0.82), uppe), v = 0.16 - arm * 1.08;
        armar.rotation.x = v;
        skopa.rotation.x = -v + tippar + 0.12 * (1 - vaken);
        full = mot(full, q.last ? 1 : 0, dt * (q.last ? 7 : 9));
        last.scale.setScalar(Math.max(0.001, full));
        last.visible = full > 0.02;
        platta.position.y = 2.5 + nu.arm * 0.35;
        g.updateMatrixWorld(true);
        kolv.forEach((o, i) => strack(o, kropp.localToWorld(v3((i ? 1 : -1) * 0.98, 1.35, 1.75)), armar.localToWorld(v3((i ? 1 : -1) * 1.3, -0.1, 1.95))));
      },
    };
  }

  /** Bommen och stickan böjer sig som en arm så att skopan hamnar rätt. Den som ska flytta rör har en gripklo i stället. */
  function gravarmen(q: MaskinLage, g: THREE.Group, kropp: THREE.Group): Redskap {
    const under = new THREE.Group(), bom = new THREE.Group(), stick = new THREE.Group(), skopa = new THREE.Group(), klo = q.klo ? new Gripklo(vy, q) : null;
    under.add(sak(larvform(), 0.04));
    vy.rot.add(under);
    vy.bitar.push({ g: under, z: q.z, d: 6 });
    const bit = vy.bitar.at(-1)!;
    bom.position.set(...BOM);
    bom.add(sak(bomform(), 0.04));
    stick.position.set(0, 0, BOMMEN);
    stick.add(sak(stickform(), 0.04));
    skopa.position.set(0, 0, STICKAN);
    if (!klo) {
      const kar = sak(skopform(1.25, 0.66, 4), 0.04);
      kar.position.set(0, -0.42, -0.1);
      kar.rotation.y = P;
      skopa.add(kar);
    }
    stick.add(skopa);
    bom.add(stick);
    kropp.add(bom);
    const kolv = [0, 1, 2].map(() => kolvar.fri(g));
    plattor.i(kropp, 0.95, 2.85, -0.6);
    let bandvinkel = q.vinkel, vaken = q.igang ? 1 : 0, krok = 0, sx = q.x, sz = q.z;
    return {
      tyngd: () => klo?.tyngd ?? 0,
      steg(nu: Nu, t: number, dt: number) {
        vaken = mot(vaken, q.igang ? 1 : 0, dt * 5);
        // Larvbanden vrids bara när den kör, inte när den svänger armen.
        const dx = nu.x - sx, dz = nu.z - sz;
        if (Math.hypot(dx, dz) > 0.004) bandvinkel += klam(vrid(Math.atan2(dx, dz), bandvinkel), -dt * 2, dt * 2);
        [sx, sz] = [nu.x, nu.z];
        under.position.set(nu.x, 0, nu.z);
        under.rotation.y = bandvinkel;
        bit.z = nu.z;
        // Den vilar med skopan mot marken tills den vaknar.
        // När den slår till pumpan sveper skopan högre upp, så att den träffar mitt på.
        const slar = q.slag < 0 ? 0 : THREE.MathUtils.smoothstep(q.slag, 0, SLAG.sats) * (1 - THREE.MathUtils.smoothstep(q.slag, SLAG.traff + 0.35, SLAG.klar));
        const upp = nu.arm * vaken, hojd = mellan(0.55, 3.6, upp * upp * (3 - 2 * upp)) + slar * 1.75, spets = v3(0, hojd, nu.rack - (1 - vaken) * 0.4);
        // Klon hålls stilla i världen fast maskinen kränger av tyngden.
        if (klo) (g.updateMatrixWorld(true), kropp.worldToLocal(spets.copy(klo.sikta(nu, vaken, t, dt))));
        const y = spets.y - BOM[1], z = Math.max(2, spets.z - BOM[2]), a = Math.min(BOMMEN + STICKAN - 0.05, Math.hypot(y, z));
        const lut = Math.atan2(y, z), hor = Math.acos(klam((BOMMEN ** 2 + a * a - STICKAN ** 2) / (2 * BOMMEN * a), -1, 1)), arm = lut + hor, ey = Math.sin(arm) * BOMMEN, ez = Math.cos(arm) * BOMMEN, st = Math.atan2(y - ey, z - ez);
        bom.rotation.x = -arm;
        stick.rotation.x = -(st - arm);
        krok = mot(krok, q.last ? 1.25 : upp > 0.6 ? 0.9 : 0.1, dt * 6);
        skopa.rotation.x = st + krok;
        g.updateMatrixWorld(true);
        for (const s of [0, 1]) strack(kolv[s], kropp.localToWorld(v3(s ? 0.52 : -0.52, 1.85, 1.35)), bom.localToWorld(v3(s ? 0.34 : -0.34, 0.62, 2.35)));
        strack(kolv[2], bom.localToWorld(v3(0, 1.28, 2.6)), stick.localToWorld(v3(0, 0.24, -0.78)));
        klo?.hang(stick.localToWorld(v3(0, 0, STICKAN)), t, dt);
      },
    };
  }
  function strack(o: THREE.Object3D, a: V3, b: V3) {
    const d = b.clone().sub(a), l = d.length();
    o.position.copy(a);
    o.quaternion.setFromUnitVectors(v3(0, 0, 1), d.divideScalar(l));
    o.scale.set(1, 1, l);
    o.updateMatrixWorld();
  }
}

/** En punkt s meter fram på vägen till målet. När de plöjer följer den kanalens väg. */
function framat(q: MaskinLage, nu: Nu, dit: [number, number], s: number): [x: number, z: number] {
  if (q.vag && q.nu?.gor === 'plog') {
    const p = q.vag.vid(q.f), [x, z] = q.nos(-BAKAXEL), fram = q.f + 5.2 + s;
    if (Math.hypot(p[0] - x, p[1] - z) < 2.6) return q.vag.vid(fram);
  }
  if (q.m.typ === 'gravare') {
    // Armen svänger, så pilarna ligger i en båge runt maskinen.
    const r = 5.4, till = Math.atan2(dit[0] - nu.x, dit[1] - nu.z), kvar = vrid(till, nu.vinkel), a = nu.vinkel + Math.sign(kvar) * Math.min(Math.abs(kvar), (s + 0.8) / r);
    return [nu.x + Math.sin(a) * r, nu.z + Math.cos(a) * r];
  }
  const a = Math.atan2(dit[0] - nu.x, dit[1] - nu.z), l = 4 + s;
  return [nu.x + Math.sin(a) * l, nu.z + Math.cos(a) * l];
}
