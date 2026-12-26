import * as THREE from 'three';
import { INST } from '../installningar';
import { degflik, FLYTER, SKUMBIT, type Bit } from '../regler/degrummet';
import type { Fabriken } from '../regler/fabriken';
import { LANDAR, RULLE, rullens } from '../regler/snodden';
import { boll, farga, glsl, hud, ihop, konturform, pa, ring, ror, sak, slump, svarv, utanSkugga } from './former';
import { hoppain } from './fabriksband';
import { polkastaket } from './fabrikshall';
import { knutform } from './lakritsvy';
import { grupp, kexform, klam, mjuk, P, polkapinne, Skara, skumform, synsVid, TON, virvel, vitt, type G, type P3 } from './fabriksform';
import { Ring, VEMFARG } from './ringar';
import { Slang } from './slang';
import { Handlingsknapp } from './symbol';
import type { Pensel, Varldsvy } from './varldsvy';

/** Degrummet i bild: kexen som blir en flotte, skumgodiset i vägen, slangbellan av lakrits, godismattan och degen som jäser. */
const F = INST.fabrik;

// ---------- Supertricket ----------
/** Två ringar i hundarnas färger som far ut från det som får dubbel kraft. */
export class Superring {
  private u = { f: { value: 1 } };
  private m;
  private t = 9;
  constructor(vy: Varldsvy) {
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(12, 12).rotateX(-P / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float f;varying vec2 vP;
void main(){float r=length(vP),a=atan(vP.y,vP.x),ut=1.-pow(1.-f,3.),R=.8+4.8*ut,b=(.62-.42*ut),slut=1.-smoothstep(.5,1.,f);
// Yttre ringen är blå och den inre gul, med taggar som en stjärna mellan dem.
float q=abs(r-R),q2=abs(r-R+b*1.7),tagg=smoothstep(.5,.62,abs(fract(a*2.5465)-.5)*2.)*step(r,R-b)*smoothstep(R*.35,R*.8,r);
vec4 c=vec4(0.);
c=mix(c,vec4(${glsl('#fffaf0')},.9),(1.-smoothstep(b*.5,b*.5+.05,q))+(1.-smoothstep(b*.5,b*.5+.05,q2)));
c=mix(c,vec4(${glsl(VEMFARG.skall)},1.),1.-smoothstep(b*.34,b*.34+.04,q));
c=mix(c,vec4(${glsl(VEMFARG.klibb)},1.),1.-smoothstep(b*.34,b*.34+.04,q2));
c=mix(c,vec4(${glsl('#fff6d8')},.8),tagg*(1.-c.a));
c.a=clamp(c.a,0.,1.)*slut;if(c.a<.01)discard;gl_FragColor=c;
#include <colorspace_fragment>
}`,
    }));
    this.m.renderOrder = 2;
    this.m.visible = false;
    vy.rot.add(this.m);
    vy.uppdatera.push((_t, dt) => {
      this.t += dt;
      this.m.visible = this.t < 0.6;
      this.u.f.value = klam(this.t / 0.6);
    });
  }
  borja(x: number, y: number, z: number) {
    this.t = 0;
    this.m.position.set(x, y, z);
  }
}

// ---------- Kexen ----------
/** Ett smörgåskex: två kex med grädde emellan. 1,3 stort och 0,6 högt, precis som i reglerna. */
const smorgaskex = (nr: number): G[] => [
  kexform(1.3, 0.21, nr + 4, 0), pa(svarv([[0, 0], [1.16, 0], [1.24, 0.07], [1.24, 0.15], [1.16, 0.22], [0, 0.22]], (a, b, c) => (b > 0.02 && b < 0.2 && Math.sin(Math.atan2(c, a) * 14) > 0.4 ? '#ffd9e2' : '#fff8ec'), 40), 0, 0.19, 0), pa(kexform(1.3, 0.23, nr, 15), 0, 0.37, 0),
];
/** Skummet i vägen: staplat som burkar på ett tivoli, och efteråt lösa bitar som viker undan för den som springer in i dem. */
function skumbitar(vy: Varldsvy, f: Fabriken) {
  const { z: z0, bort = 5 } = f.kex.d.hogar[0];
  const alla: { q: Bit; flyter: boolean }[] = [...f.kex.bitar.flat().map((q) => ({ q, flyter: false })), ...f.flotte.bitar.map((q) => ({ q, flyter: true }))], lage = alla.map(() => ({ x: 0, z: 0, vx: 0, vz: 0, kl: 0, v: 0 }));
  const form = new Skara(vy, skumform(SKUMBIT.r, SKUMBIT.h, TON.rosa, 16), alla.length, { kant: 0.045, farger: true });
  vy.uppdatera.push((t, dt) => {
    form.borja();
    alla.forEach(({ q, flyter }, nr) => {
      const p = lage[nr], [ax, ay, az] = q.fran, [bx, by, bz] = q.till, ton = nr % 3 === 1 ? '#fff1c9' : nr % 3 === 2 ? '#dcf6e8' : '#ffffff';
      if (!synsVid(vy, q.t < 0 ? az : bz, 46, 14)) return;
      if (q.t < 0) {
        // Högen gungar i chokladen, och vickar till när flotten studsar mot den.
        const vick = flyter ? Math.sin(t * 13 + ay * 1.6) * f.flotte.ryck * 0.16 * (ay + 1.2) : 0;
        return form.satt(ax + vick, ay + (flyter ? Math.sin(t * 1.3 + ax) * 0.03 : 0), az, [0, nr * 2.1, -vick * 0.35], 1, ton);
      }
      const u = q.t / q.tid;
      if (u < 1) {
        const y = ay + (by - ay) * u + 4 * q.hojd * u * (1 - u), s = 1 + 0.16 * Math.sin(u * P);
        return form.satt(ax + (bx - ax) * u, y, az + (bz - az) * u, [-u * P * 2, nr * 2.1, u * P * (nr % 2 ? 2 : -2)], [s, 2 - s, s], ton);
      }
      // Den landar mjukt: trycks ihop och sväller upp igen.
      const sedan = q.t - q.tid, ner = klam(sedan / 0.2), kl = sedan < 0.9 ? Math.cos(sedan * 17) * Math.exp(-sedan * 5) * 0.4 * klam(sedan / 0.06) : 0;
      // I chokladen sjunker den ner en bit och börjar sedan gunga.
      if (q.i) return form.satt(bx + Math.sin(t * 0.3 + nr) * 0.25 * ner, by - 0.32 * ner * (2 - ner) + Math.sin(t * 1.4 + nr * 2) * 0.05 * ner - kl * 0.3, bz, [0.16 * Math.sin(t * 0.9 + nr) * ner, nr * 2.1, (0.3 * (slump(nr, 3) - 0.5) + 0.12 * Math.sin(t * 0.8 + nr * 2)) * ner], [1 + kl * 0.5, 1 - kl, 1 + kl * 0.5], ton);
      vy.v.hundar.forEach((h, i) => {
        const dx = bx + p.x - h.x, dz = bz + p.z - h.z, d = Math.hypot(dx, dz) || 1, r = SKUMBIT.r + vy.v.typer[i].kropp.radie + 0.05;
        if (d >= r || h.y > 0.7) return;
        p.x += (dx / d) * (r - d);
        p.z += (dz / d) * (r - d);
        p.vx = (dx / d) * 2.6 + h.vx * 0.35;
        p.vz = (dz / d) * 2.6 + h.vz * 0.35;
        p.v += dt * 40 * (0.35 - p.kl);
      });
      p.vx *= Math.exp(-dt * 3.4);
      p.vz *= Math.exp(-dt * 3.4);
      p.x = klam(bx + p.x + p.vx * dt, -12.4, 12.4) - bx;
      p.z = klam(bz + p.z + p.vz * dt, z0 - bort + 1.9, z0 - 0.95) - bz;
      p.v += (-p.kl * 260 - p.v * 9) * dt;
      p.kl += p.v * dt;
      const vik = klam(kl + p.kl, -0.3, 0.42);
      form.satt(bx + p.x, 0, bz + p.z, [p.vz * 0.05, nr * 2.1, -p.vx * 0.05], [1 + vik * 0.5, 1 - vik, 1 + vik * 0.5], ton);
    });
    form.klar();
  });
}
function kexvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const { kex: K, flotte: L } = f, klibb = vy.v.med('klibb'), skall = vy.v.med('skall'), [z0] = [K.d.stopp[0][1]];
  // Staketet av polkagrisar på var sin sida om den första högen.
  pensel.stort(K.d.hogar[0].z, ...polkastaket(-13.4, -2.75, K.d.hogar[0].z, 1.35), ...polkastaket(2.75, 13.4, K.d.hogar[0].z, 1.35));
  const ena = sak(ihop(smorgaskex(1)), 0.05), andra = sak(ihop(smorgaskex(5)), 0.05), allt = vitt(vy, (z0 + L.d.till) / 2, z0 - L.d.till + 6), ringar = vitt(vy, z0, 24);
  allt.add(ena, andra);
  // Den som ska sticka iväg har ringar i båda färgerna: håll fast och skäll.
  const hall = new Ring(1.85, 'klibb', 'hall'), klick = new Ring(2.4, 'skall', 'klick'), knapp = new Handlingsknapp('skall', 0.8), visa = new THREE.Group();
  visa.add(knapp.g);
  ringar.add(hall.g, klick.g, visa);
  vy.grepp.set('kexet', () => { const h = vy.v.hundar[klibb], a = Math.atan2(h.x - K.kex.x, h.z - K.kex.z); return { p: [K.kex.x + Math.sin(a) * 1.26, K.kex.y + 0.34, K.kex.z + Math.cos(a) * 1.26], r: 0.3, ut: 0.5 }; });
  // Flotten: kola mellan kexen när den stora håller ihop dem, och var sin ring att stå i.
  const kola = utanSkugga(sak(ihop(Array.from({ length: 6 }, (_, i) => pa(boll(0.2 + slump(i, 4) * 0.08, i % 2 ? '#f2a91e' : '#ffc14a', 10), (slump(i, 7) - 0.5) * 0.14, 0.5, -0.95 + i * 0.38, [0, 0, 0], [1.25, 0.62, 1.1]))), 0.035));
  allt.add(kola);
  const pahall = new Ring(0.92, 'klibb', 'hall'), paklick = new Ring(0.78, 'skall', 'klick'), paknapp = new Handlingsknapp('skall', 0.72), paring = vitt(vy, (L.d.fran + L.d.till) / 2, 40), over = new THREE.Group();
  over.add(paknapp.g);
  paring.add(pahall.g, paklick.g, over);
  for (const [vem, sida] of [['klibb', -1.3], ['skall', 1.35]] as const) hoppain(vy, vem, 0, L.d.strand, 'flotten', () => (K.framme && !L.klar && !L.pa[vy.v.med(vem)] ? [sida, L.d.strand + 1.25] : null), 6);
  let drag = 0, lut = 0, lutV = 0, klister = 0, rull = 0;
  vy.uppdatera.push((t, dt) => {
    const { kex } = K, hallet = vy.v.hundar[klibb].fast === 'kexet', film = vy.film, nara = Math.hypot(vy.v.hundar[skall].x - kex.x, vy.v.hundar[skall].z - kex.z) < INST.forma.radie + 0.6;
    // Kexet som skjuts. Det skakar när den stora håller fast det, som om det ville iväg.
    drag += ((hallet ? 1 : 0) - drag) * Math.min(1, dt * 9);
    const gung = Math.sin(t * 1.25) * 0.035, igang = K.still ? 0 : klam(kex.fart / F.kex.skjut);
    if (!K.framme) {
      andra.visible = synsVid(vy, kex.z, 50, 14);
      andra.position.set(kex.x + Math.sin(t * 52) * 0.02 * drag, Math.max(0, kex.y) + Math.min(0, kex.y), kex.z + drag * 0.14);
      andra.rotation.set(-0.05 * drag - igang * 0.06 + Math.sin(K.skutt * 9) * K.skutt * 0.12, kex.snurr, Math.sin(K.skutt * 13) * K.skutt * 0.1);
      andra.scale.set(1 - igang * 0.07, 1, 1 + igang * 0.1);
    }
    hall.g.position.set(kex.x, 0.05, kex.z);
    klick.g.position.set(kex.x, 0.06, kex.z);
    const kan = K.still && !K.framme && !film;
    hall.rita(t, dt, { visa: kan, nara: vy.lockar(kex.x, kex.z, 3.4, (k) => k.formaga === 'klibb'), haller: hallet });
    klick.rita(t, dt, { visa: kan, nara: nara || hallet });
    visa.position.set(kex.x, 2.6, kex.z);
    knapp.rita(t, dt, kan && hallet, nara);
    // Flotten är de två kexen sida vid sida. Den nosar upp när den far iväg och dyker när den landar.
    if (!synsVid(vy, L.z, 50, 16)) return void (paring.visible = false);
    const q = L.sprang, u = q?.t ?? 0, mal = q && !q.ut ? (0.5 - u) * 0.62 : L.klar ? 0.16 : 0;
    lutV += ((mal - lut) * 90 - lutV * 9) * dt;
    lut += lutV * dt;
    rull += ((q ? 0 : Math.sin(t * 0.9) * 0.03) - rull) * Math.min(1, dt * 5);
    const y = FLYTER + L.y + (q ? 0 : gung), sla = q && !q.ut ? Math.max(0, Math.sin(u * P)) : 0;
    ena.position.set(L.d.x - 1.3, y, L.z);
    ena.rotation.set(-lut, 0.4 + sla * 0, rull + L.isar * 0.3);
    if (K.framme) {
      andra.visible = true;
      andra.position.set(L.d.x + 1.35 + L.isar, y + L.isar * 0.1, L.z);
      andra.rotation.set(-lut, kex.snurr, rull - L.isar * 0.3);
      andra.scale.setScalar(1);
    }
    // Kolan syns medan den håller, och strax innan den släpper skakar den.
    const ihopa = L.ihop && K.framme && !L.klar, trott = ihopa && !q ? klam(1 - L.kvar / 0.35) : 0;
    klister += ((ihopa ? 1 : 0) - klister) * Math.min(1, dt * 14);
    kola.visible = klister > 0.03 && K.framme;
    kola.position.set(L.d.x + 0.03, y, L.z);
    kola.rotation.x = -lut;
    kola.scale.set(0.5 + 0.5 * klister + trott * (0.25 + Math.sin(t * 40) * 0.08), klister * (1 + Math.sin(t * 9) * 0.04) * (1 - trott * 0.45), 0.6 + 0.4 * klister);
    const stor = L.plats(klibb), liten = L.plats(skall), redo = L.pa[0] && L.pa[1] && !L.klar && !film;
    pahall.g.position.set(stor[0], stor[1] + 0.06, stor[2]);
    paklick.g.position.set(liten[0], liten[1] + 0.06, liten[2]);
    pahall.rita(t, dt, { visa: redo && !q, nara: true, haller: ihopa });
    paklick.rita(t, dt, { visa: redo && !q, nara: ihopa });
    over.position.set(liten[0], liten[1] + 1.85, liten[2]);
    paknapp.rita(t, dt, redo && !q && ihopa, true);
  });
}

// ---------- Slangbellan ----------
function snoddvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const { snodden: S } = f, { x, z, matta: m, till } = S.d, B = F.snodd.bredd, H = 1.85, klibb = vy.v.med('klibb');
  for (const s of [-1, 1]) pensel.stort(z, polkapinne(H, 0.22, { sidor: 14 }).translate(x + s * B, 0, z), svarv([[0, 0], [0.6, 0], [0.62, 0.12], [0.34, 0.32], [0, 0.34]], TON.mint, 20).translate(x + s * B, 0, z), pa(virvel(0.42, 0.34, { rander: 4 }), x + s * B, H + 0.3, z), pa(ring(0.25, 0.08, TON.lakrits), x + s * B, H - 0.22, z, [P / 2, 0, 0]));
  // Snodden går från stolpe till stolpe, runt baksidan av våffelskålen.
  const N = 34, mork = new THREE.Color(TON.lakrits), rand = new THREE.Color('#e63f52'), snodd = new Slang(N, 8, (_i, j) => (j % 4 === 0 ? rand : mork), 0.03), allt = vitt(vy, z + 1, 8), skal = sak(ihop([
    farga(hud(([[0.05, -0.09], [0.36, -0.06], [0.6, 0.16], [0.72, 0.44], [0.66, 0.42], [0.55, 0.17], [0.34, 0.03], [0.05, 0]] as const).map(([r, y]) => Array.from({ length: 26 }, (_, i): P3 => { const a = (i / 26) * 2 * P, v = r * (1 + (r > 0.6 ? 0.05 * Math.cos(a * 9) : 0)); return [Math.cos(a) * v, y, Math.sin(a) * v]; })), true, false), (a, b, c) => (b > 0.38 ? '#f7d08a' : (Math.floor((Math.atan2(c, a) / P + 1) * 9) + Math.floor(Math.hypot(a, c) * 7)) % 2 ? '#e0a458' : '#eeb96c')),
    // Öglan där den stora tar tag.
    pa(ring(0.2, 0.065, VEMFARG.klibb), 0, 0.16, 0.9, [P / 2, 0, 0]),
  ]), 0.04), ogla = utanSkugga(sak(ror([[0, 0.2, 0.62], [0, 0.18, 0.72]], 0.06, TON.lakrits, 3, 6), 0.02));
  allt.add(snodd.g, skal);
  skal.add(ogla);
  vy.grepp.set('snodden', () => { const [a, b, c] = S.sked; return { p: [a, b + 0.12, c + 1.06], r: 0.13, ut: 0.5 }; });
  // Medan den lilla flyger över floden är knappen borta.
  hoppain(vy, 'skall', 0, z, 'skeden', () => (S.vem === null && !S.klar && S.sedan > 1.4 && vy.v.hundar[vy.v.med('skall')].z > z - 6 ? [x + 1.35, Math.max(z + 1.15, S.sked[2])] : null), 6);
  const krets = vy.ring(1.05, 'klibb', 'hall', x, 0.05, z + 1.95), punkter = Array.from({ length: N }, () => new THREE.Vector3()), parlor = new Skara(vy, boll(0.13, '#ffffff', 8), 16, { kant: 0.03, skugga: false, farger: true });
  let syns = 0;
  vy.uppdatera.push((t, dt) => {
    parlor.borja();
    if (synsVid(vy, z, 40, 24)) {
      const [sx, sy, sz] = S.sked, spand = klam(S.drag), darr = spand > 0.97 ? Math.sin(t * 60) * 0.018 : 0, tung = S.vem === null ? 0 : 0.05;
      skal.position.set(sx + darr, sy + 0.02 - tung, sz);
      skal.rotation.x = 0.3 * spand - Math.min(0, S.drag) * 0.8;
      const fast: P3[] = [[x - B, H - 0.2, z], [sx - 0.68 + darr, sy + 0.28 - tung, sz + 0.1], [sx - 0.42 + darr, sy + 0.2 - tung, sz + 0.52], [sx + darr, sy + 0.18 - tung, sz + 0.66], [sx + 0.42 + darr, sy + 0.2 - tung, sz + 0.52], [sx + 0.68 + darr, sy + 0.28 - tung, sz + 0.1], [x + B, H - 0.2, z]], delar = [0, 13, 16, 17, 18, 21, N - 1];
      for (let k = 0; k < 6; k++) for (let i = delar[k]; i <= delar[k + 1]; i++) { const u = (i - delar[k]) / (delar[k + 1] - delar[k]), [a, b] = [fast[k], fast[k + 1]]; punkter[i].set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - ((k === 0 || k === 5) ? Math.sin(u * P) * 0.16 * (1 - spand) : 0), a[2] + (b[2] - a[2]) * u); }
      // Ju mer den spänns, desto smalare blir den.
      snodd.satt(punkter, (i) => (i > 13 && i < 21 ? 0.1 : 0.1 - spand * 0.035));
      krets.rita(t, dt, { visa: S.vem !== null && !vy.film, nara: true, haller: vy.v.hundar[klibb].fast === 'snodden' });
      // Prickarna visar hur långt den som sitter i skålen kommer att fara.
      syns += ((S.vem !== null && spand > 0.08 ? 1 : 0) - syns) * Math.min(1, dt * 12);
      if (syns > 0.03) for (let i = 1; i <= 14; i++) {
        const nog = spand > F.snodd.racker, u = i / 14, mal = nog ? till[2] : z + LANDAR.skutt[1], sida = nog ? 0 : LANDAR.skutt[0], hojd = nog ? 3.6 : 0.9, synlig = nog ? klam((spand - F.snodd.racker) / (1 - F.snodd.racker) * 16 + 2 - i) : 1;
        if (nog || i % 2) parlor.satt(sx + sida * u, sy + 0.3 - sy * u + 4 * hojd * u * (1 - u), sz + (mal - sz) * u, [0, 0, 0], syns * synlig * (1 + 0.18 * Math.sin(t * 8 - i)) * (nog ? 1 : 0.8), i % 2 ? '#ffffff' : '#8cc5f7');
      }
    }
    parlor.klar();
  });

  // Mattan: ett surt godisband i regnbågens färger. Den ligger hoprullad och rullar ut sig över floden.
  const L = m.till - m.fran, FARGER = ['#ff6276', '#ffab3d', '#ffe267', '#8edb6a', '#6cc0f2', '#bb95f4'], bandfarg = (a: number) => FARGER[klam(Math.floor((a / m.b + 0.5) * 6), 0, 5)];
  const remsa = grupp(vy, x, 0, m.fran + L / 2, L + 3), tyg = konturform(farga(new THREE.BoxGeometry(m.b, 0.07, 1, 24, 1, 1).translate(0, 0.002, 0.5), bandfarg)), linje = tyg.attributes.kontur, band = sak(tyg, 0.045);
  // Bandet dras ut på längden, och då får linjen i ändarna inte följa med: den låg annars en halv meter framför mattan.
  for (let i = 0; i < linje.count; i++) linje.setZ(i, linje.getZ(i) / L);
  remsa.add(band);
  band.position.z = -L / 2;
  const skiva = (s: number) => farga(new THREE.RingGeometry(0.02, 1, 34, 9).rotateY((s * P) / 2).translate((s * m.b) / 2, 0, 0), (_a, b, c) => { const r = Math.hypot(b, c), v = Math.atan2(b, c * s) / (2 * P); return ((((r * 4.2 + v) % 1) + 1) % 1) < 0.24 ? '#7a3350' : s < 0 ? FARGER[0] : FARGER[5]; });
  const rulle = sak(ihop([farga(new THREE.CylinderGeometry(1, 1, m.b, 30, 24, true).rotateZ(P / 2), bandfarg), skiva(1), skiva(-1)]), 0.045), rullen = grupp(vy, x, 0, m.fran + L / 2, L + 3), socker = utanSkugga(sak(ihop([-1.75, 1.75].map((a) => pa(virvel(0.2, 0.14, { rander: 3 }).rotateX(-P / 2), a, 0.08, 0.22))), 0.03));
  rullen.add(rulle);
  remsa.add(socker);
  socker.position.z = -L / 2;
  // Bandet om rullen med knuten på högra sidan, där den syns. Den lilla biter av det.
  const [kx, ky, kz] = S.knuten, bandet = grupp(vy, kx, ky, kz, 4), om = rullens(L - RULLE.framme) + 0.035, knut = sak(knutform().rotateY(0.5), 0.03);
  bandet.add(sak(ihop([-0.42, -m.b + 0.62].map((a) => pa(ring(om, 0.055, VEMFARG.skall, 2 * P, [8, 34]), a, 0.03, 0, [0, P / 2, 0]))), 0.026), knut);
  const bit = vy.ring(0.85, 'skall', 'klick', kx + 0.75, 0.05, kz - 0.1), skall = vy.v.med('skall');
  let forr = -1, snurr = 0;
  vy.uppdatera.push((t, dt) => {
    const nara = !S.loss && vy.v.hundar[skall].z < z - 6;
    bandet.visible = !S.loss && synsVid(vy, kz, 46, 20);
    knut.rotation.z = nara ? Math.sin(t * 6) * 0.16 : 0;
    bit.rita(t, dt, { visa: nara && !vy.film && synsVid(vy, kz), nara });
    if (!synsVid(vy, m.fran + L / 2, 50, 26)) return;
    const u = S.ute, langd = RULLE.framme + (L - RULLE.framme) * u, R = rullens(L - langd), slut = klam((1 - u) * 14);
    if (forr >= 0) snurr += (langd - forr) / R;
    forr = langd;
    band.scale.z = langd;
    // Den vickar till och vill iväg när den lilla kommer.
    const vick = u === 0 ? Math.sin(t * 6) * 0.03 * klam(3 - Math.hypot(vy.v.hundar[vy.v.med('skall')].z - m.fran + 1.5) / 2) : 0;
    rulle.scale.set(1, R * slut + 0.001, R * slut + 0.001);
    rulle.position.set(0, R * slut + 0.03, -L / 2 + langd + vick);
    rulle.rotation.x = snurr + vick * 2;
    rulle.visible = u < 1;
  });
}

// ---------- Degen ----------
/** En jäst bulle, 1 hög och 1 från mitten till kanten. Den är lite fyrkantig, som bullar som har jäst ihop på en plåt, med pärlsocker på toppen. */
const bulle = (): G => {
  const N = 28, rad = (r: number, y: number): P3[] => Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * P, c = Math.cos(a), s = Math.sin(a), k = 1 / (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (1 / 3.4), v = 1 + (k - 1) * klam(r * 1.15 - 0.1); return [c * r * v, y, s * r * v]; });
  const c = new THREE.Color(), sida = new THREE.Color('#e9c48a'), topp = new THREE.Color('#fbe5bb'), mjol = new THREE.Color('#fffaf0');
  return ihop([farga(hud([rad(0.86, 0), rad(0.98, 0.2), rad(1.03, 0.45), rad(0.99, 0.68), rad(0.85, 0.87), rad(0.62, 0.97), rad(0.32, 1.02), rad(0.02, 1.03)], true, false), (a, y, b) => c.copy(sida).lerp(topp, mjuk(y, 0.3, 0.85)).lerp(mjol, y > 0.93 ? 0.35 + 0.4 * slump(Math.round(a * 6), Math.round(b * 6)) : 0)),
    ...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, r = 0.62 * Math.sqrt((i + 0.5) / 9); return pa(boll(0.055 + slump(i, 3) * 0.03, '#ffffff', 6), Math.cos(a) * r, 1.0 - r * r * 0.1, Math.sin(a) * r, [i, i * 2, 0], [1.1, 0.45, 0.85]); })]);
};
function degvy(vy: Varldsvy, f: Fabriken) {
  const { deg: D } = f, { x, b, fran, till, flik } = D.d, zm = (fran + till) / 2, d = fran - till, skall = vy.v.med('skall');
  const NX = 5, NZ = 3, bx = b / NX, bz = (d + 0.5) / NZ, bullar = new Skara(vy, bulle(), NX * NZ, { kant: 0.05 }), lage = Array.from({ length: NX * NZ }, () => ({ h: D.niva, v: 0, tyngd: 0 }));
  // Fliken hänger upp över kanten, och den stora drar i den med munnen.
  const tunga = grupp(vy, flik[0], 0, flik[1], 4), lapp = sak(farga(hud(([[0.74, 0.06, 0.06], [0.62, 0.09, 0.3], [0.35, 0.11, 0.44], [-0.05, 0.12, 0.52], [-0.45, 0.02, 0.6], [-0.9, -0.5, 0.66], [-1.5, -0.95, 0.72]] as const).map(([c, y, br]) => Array.from({ length: 16 }, (_, i): P3 => { const a = (i / 16) * 2 * P; return [Math.cos(a) * br, y + Math.sin(a) * 0.13 * Math.min(1, br * 2.4), c]; })), true, false), (_a, y) => (y > 0.14 ? '#fff3d6' : '#f3d5a2')), 0.045);
  tunga.add(lapp);
  tunga.rotation.order = 'YXZ';
  let drag = 0;
  const [snibbx, snibbz] = degflik(D.d), stor = vy.v.med('klibb'), snett = Math.atan2(snibbx - flik[0], snibbz - flik[1]), spets = { snett, upp: 0, langd: 1 };
  const krets = vy.ring(1.05, 'klibb', 'hall', snibbx, 0.05, snibbz), antal = Math.ceil(1 / F.deg.skall), skallring = vy.ring(1.15, 'skall', 'flera', 1.4, 0.05, fran + 1.7, antal), knapp = new Handlingsknapp('skall', 0.8), over = grupp(vy, 1.4, 2.5, fran + 1.7, 4);
  over.add(knapp.g);
  vy.uppdatera.push((t, dt) => {
    bullar.borja();
    if (synsVid(vy, zm, 46, 18)) {
      drag += ((D.hallet ? 1 : 0) - drag) * Math.min(1, dt * 8);
      if (D.hallet) {
        // Snibben följer med munnen, och degen töjs ut dit.
        const m = vy.munnar[stor], bort = Math.hypot(m.x - flik[0], m.z - flik[1]);
        Object.assign(spets, { snett: Math.atan2(m.x - flik[0], m.z - flik[1]), upp: Math.atan2(m.y - 0.06, bort), langd: Math.hypot(bort, m.y) / 0.74 });
      }
      tunga.rotation.set(-spets.upp * drag, snett + Math.atan2(Math.sin(spets.snett - snett), Math.cos(spets.snett - snett)) * drag, 0);
      lapp.scale.set(1 - drag * 0.2, 1 + drag * 0.1, 1 + drag * (spets.langd - 1));
      lage.forEach((q, n) => {
        // Varje bulle jäser för sig: de närmast den som skäller först, och alla dallrar.
        const i = n % NX, j = Math.floor(n / NX), px = x + (i - (NX - 1) / 2) * bx, pz = fran + 0.25 - (j + 0.5) * bz, sen = 0.42 * klam((Math.abs(px - 1.4) / 9 + (fran - pz) / d) * 0.62), mal = mjuk(D.niva, sen, 1 - 0.42 + sen + 0.02);
        const last = vy.v.hundar.reduce((s, h) => s + (h.paMarken && !h.ombord && Math.abs(h.y) < 0.3 && Math.abs(h.x - px) < bx * 0.55 && Math.abs(h.z - pz) < bz * 0.55 ? 1 : 0), 0);
        q.tyngd += (last - q.tyngd) * Math.min(1, dt * 14);
        q.v += ((mal - q.h) * 150 - q.v * 7.5) * dt;
        q.h = klam(q.h + q.v * dt, 0, 1.25);
        const puls = 1 + Math.sin(t * 2.4 + n * 1.7) * 0.02 * (1.4 - q.h), ner = 1 - q.tyngd * 0.07;
        bullar.satt(px, -1.34, pz, [0, 0, 0], [(bx / 2) * (0.7 + 0.315 * q.h) * (2 - puls), (0.3 + q.h * 1.07) * puls * ner, (bz / 2) * (0.7 + 0.315 * q.h) * (2 - puls)]);
      });
      const kan = !D.klar && !vy.film, nara = vy.lockar(1.4, fran + 1.7, 4.5, (k) => k.formaga === 'skall');
      krets.rita(t, dt, { visa: kan, nara: vy.lockar(snibbx, snibbz, 3, (k) => k.formaga === 'klibb'), haller: D.hallet });
      skallring.rita(t, dt, { visa: kan, nara: nara && D.hallet, fyllt: D.mal / F.deg.skall });
      knapp.rita(t, dt, kan && D.hallet && Math.hypot(vy.v.hundar[skall].x - 1.4, vy.v.hundar[skall].z - fran - 1.7) < 5, true);
    }
    bullar.klar();
  });
}

export function degrumsvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  kexvy(vy, f, pensel);
  skumbitar(vy, f);
  snoddvy(vy, f, pensel);
  degvy(vy, f);
}
