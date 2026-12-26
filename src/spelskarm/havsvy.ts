import * as THREE from 'three';
import { HUNDAR } from '../karaktarer';
import { INST } from '../installningar';
import { skalX } from '../regler/bana';
import { havet } from '../regler/havet';
import { Bubbelrida } from './bubbelrida';
import { Bubblor } from './bubblor';
import { avgrund, havsbotten } from './havsbotten';
import { hajmusik, Hjartslag } from './hajljud';
import { Ravinen } from './hajravin';
import { Hajvy } from './hajvy';
import { Djupljus, Hajkamera, ravinkamera } from './havskamera';
import { BRYGGA } from './gryning';
import { fiskstim, ljusivattnet, skalbubblor, type Stim } from './havsliv';
import { glaslyft, Havsbrus, havsljud } from './havsljud';
import { hyssen } from './hyssvy';
import { krabban } from './krabbvy';
import { korken, spona } from './korken';
import { maneterna } from './maneter';
import { Sandmoln } from './sandmoln';
import { drakberg, draken } from './drakvy';
import { ankaret } from './skoldpadda';
import { musselporten } from './musselport';
import { Parlband } from './parlband';
import { Portljusvy } from './portljusvy';
import { jattemusslan, snackorna } from './snackor';
import { dalen, rockan } from './rockvy';
import { rannan, strommen } from './strom';
import { uppblast } from './uppblastvy';
import { batform, roddbaten } from './batvy';
import { djupet } from './djupet';
import { revbakgrund } from './revbakgrund';
import { Fard } from './fard';
import { sak } from './former';
import { Havspensel, ihav, vattnet } from './havsfarg';
import type { Hund } from './hund';
import type { Bilden, Kapitelvy } from './kapitelvy';
import { revblock, vaxtlighet } from './korall';
import { sidform, sidyta, skivor, stenform, vallform } from './revform';
import { Slangvy } from './slangvy';
import { klippan } from './klippan';
import { Simring } from './simring';
import { simstil } from './simstil';
import type { Varldsvy } from './varldsvy';
import { VRAK } from '../regler/vraket';
import { BANK, botten, fritt, SIDOR, VALLAR, YTAN, type Rev } from '../varldar/korallrevet';
import { mjuk, sidkant } from '../varldar/revvallar';
import { paraplyet, Ytan } from './ytan';

/** En scen som spelas i kapitlets egen värld. Den får sista ordet om bilden. */
export interface Havsscen { rita(bild: Bilden, hav: Hav, dt: number): void }
export interface Hav { strom: { fart: number }; drake: { drake: number }; rund: (hundar: readonly Hund[], dt: number) => void; ringar: Simring[]; brus: Havsbrus; bubblor: Bubblor; moln: Sandmoln; slang: Slangvy | null; parlor: Parlband; portljus: Portljusvy | null; fard: Fard | null; ytan: Ytan | null; djupet: ReturnType<typeof djupet> | null; oga: THREE.Vector3; havet: { visa(v: boolean): void }; scen: Havsscen | null; hajen: { vy: Hajvy; ravin: Ravinen; kam: Hajkamera; ljus: Djupljus; hjarta: Hjartslag } | null }
const alla = new WeakMap<Varldsvy, Hav>();
/** Allt som rör sig i kapitlets bild, för scenen som leder dit. */
export const havsbild = (vy: Varldsvy) => alla.get(vy);

/** Maneter som driver förbi uppe i vattnet: x, höjd, z och storlek. */
const DRIVER = [[-11, 7.4, -170.5, 0.8], [10.5, 6.2, -175.5, 0.6], [-9.4, 8.8, -183.5, 1.1], [11.5, 8.2, -191.5, 0.9], [-12, 6, -196, 0.55], [-10.5, 9.6, -211, 0.9], [10.8, 9.2, -392, 1], [-11, 6.4, -400, 0.6]] as const;
/** Fiskarna: stim som kretsar i öppet vatten och möter hundarna på vägen, aldrig genom en vägg. */
export const STIM: readonly Stim[] = [
  [0, 3.2, -10.5, 3.4, 14, 0.42, '#ffc638'], [8.4, 3.6, -28, 2.2, 10, 0.5, '#ff8a3c'], [-6.6, 5.4, -35.4, 3, 14, 0.4, '#6fd6ff'], [6.5, 6.4, -61, 3, 12, 0.46, '#ff7fa8'],
  [-5, 4.6, -97, 3.2, 14, 0.42, '#ffc638'], [3, 6.2, -104.4, 3.2, 14, 0.46, '#ff8a3c'], [-8, 5.4, -134, 2.4, 12, 0.4, '#6fd6ff'], [5, 6.6, -146.6, 3.4, 14, 0.42, '#ffc638'],
  [8.6, 5.4, -178, 2.4, 10, 0.44, '#b48cf2'], [-4, 10.6, -203, 4.6, 14, 0.42, '#ff8a3c'], [-8.8, 3.4, -384, 1.4, 9, 0.42, '#6fd6ff'], [7.5, 6.4, -400.4, 2.6, 12, 0.44, '#ff7fa8'], [2, 5.4, -427, 3.6, 14, 0.42, '#ffc638'],
  // Två ringar av fiskar som hundarna sjunker igenom på vägen ner.
  [0.4, 13.6, 4.4, 4.4, 16, 0.5, '#ffc638'], [-0.6, 7.6, 1.6, 5.4, 14, 0.44, '#ff8a3c'],
  [-20, 15, VRAK.z - 9, 3, 14, 0.5, '#ff8a3c'], [5, 16.5, VRAK.z - 15, 4, 14, 0.46, '#ffc638'], [-25, 11, VRAK.z - 26, 5, 18, 0.8, '#ff7fa8'], [-24, 18.5, VRAK.z - 34, 4, 16, 0.7, '#ffc638'],
];

/** Stenarna längs avgrundens kant, bredvid vraket: x, z framför vraket, radie och höjd. Där slutar botten, och utan dem blir kanten ett rakt streck. */
const AVGRUNDSKANT: readonly [number, number, number, number][] = [
  [4.6, 8.6, 1, 0.55], [6.2, 8.1, 0.6, 0.26], [8.4, 8.8, 1.45, 0.8], [10.1, 9.5, 0.6, 0.32], [12.4, 8.9, 0.8, 0.4], [14.4, 8.2, 1.6, 1.2], [16.4, 8.6, 0.8, 0.9], [18.7, 9.4, 1.5, 2.1],
];

/** Bilden av kapitel 4. */
export const havsvy: Kapitelvy = {
  egenLuft: true,
  bygg(vy, b) {
    // Den som slutade mitt i ravinen ska inte ha kvar mörkret.
    vattnet.djupt.value = 0;
    vy.naraSkuggor = true;
    const bubblor = new Bubblor();
    bubblor.tak = YTAN - 0.1;
    vy.rot.add(bubblor.g, havsbotten(b, b.zMax + 20, b.zMin - 50));
    revbakgrund(vy);
    const pensel = new Havspensel(), halv = b.bredd / 2, hav = havet(vy.v)!;
    // Murarna och klipporna är långa. De delas i skivor, så att bara det som syns ritas.
    for (const g of [...VALLAR.map(vallform), ...([-1, 1] as const).map((s) => sidform(SIDOR, s, halv))]) for (const d of skivor(g)) pensel.stort(d.z, d.g);
    b.block.forEach((q, n) => 'slag' in q && revblock(q as Rev, 'n' in q ? (q.n as number) : n, pensel));
    if (hav.plan.drake) drakberg(pensel, hav.plan.drake);
    if (hav.plan.fors) rannan(pensel, hav.plan.fors);
    if (hav.plan.rocka) dalen(pensel, hav.plan.rocka);
    vaxtlighet(pensel, b.zMax + 8, VRAK.z + 3, halv, (x, z) => {
      const sida = x < 0 ? -1 : 1, mur = botten(x, z);
      // Framför vraket slutar klipporna, och botten är platt ända fram till avgrunden.
      if (z < SIDOR.till) return Math.abs(x) > halv - 1 || avgrund(x, z) > 0.01 || b.skalar.some((s) => Math.hypot(skalX(s) - x, s.z - z) < 2.6) ? null : 0;
      if (Math.abs(x) > halv) return Math.max(sidyta(SIDOR, x, z, halv), mur);
      // Inte i en vägg eller en sten, och inte tätt intill dem.
      return Math.abs(x) > sidkant(SIDOR, sida, z) - 0.4 || [[0.5, 0], [-0.5, 0], [0, 0.6], [0, -0.6]].some(([dx, dz]) => Math.abs(botten(x + dx, z + dz) - mur) > 0.6) || b.block.some((q) => 'slag' in q && Math.hypot(q.x - x, q.z - z) < q.b / 2 + 0.35) ? null : mur;
    }, (x, z) => fritt(x, z));
    klippan(pensel);
    for (const [x, z, r, topp] of AVGRUNDSKANT) pensel.stort(VRAK.z + z, stenform(x, VRAK.z + z, r, topp));
    pensel.klar(vy);
    const moln = new Sandmoln(), ispona = spona(vy, hav, bubblor);
    vy.rot.add(moln.m);
    vy.uppdatera.push((_, dt) => moln.steg(dt));
    const drake = draken(vy, hav, bubblor, moln);
    korken(vy, hav, bubblor, moln);
    ankaret(vy, hav, bubblor, moln);
    const parlor = new Parlband(hav, snackorna(vy, hav, bubblor, moln), bubblor);
    vy.rot.add(parlor.g);
    const portljus = hav.revet.portljus ? new Portljusvy(vy, hav) : null;
    musselporten(vy, hav, bubblor, moln);
    const jatte = jattemusslan(vy, hav, bubblor, moln);
    maneterna(vy, hav, bubblor, DRIVER);
    const rund = uppblast(vy, hav, bubblor), strom = strommen(vy, hav, bubblor);
    krabban(vy, hav, bubblor, moln);
    rockan(vy, hav, bubblor, moln);
    hyssen(vy, hav, bubblor, moln, () => alla.get(vy)?.slang ?? null);
    // Hajen, ravinen där den bor och bubblorna som täcker bilden när den rapar.
    const rida = new Bubbelrida(), haj = hav.hajen && { vy: new Hajvy(vy, hav.hajen, bubblor, moln, rida), ravin: new Ravinen(vy, hav.hajen, bubblor, moln), kam: new Hajkamera(rida), ljus: new Djupljus(vy), hjarta: new Hjartslag() };
    if (haj) vy.rot.add(rida.m);
    const oga = fiskstim(vy, STIM, haj?.vy.skramd);
    const ljus = ljusivattnet(vy, YTAN - 1, BANK.z0 + 4);
    roddbaten(vy, hav, bubblor, moln);
    skalbubblor(vy, YTAN - 2);
    const fard = hav.ubat ? new Fard(vy, hav, bubblor, moln) : null, plan = hav.ubat?.plan;
    // Godiset och benen som kapitlet självt delar ut: i klockorna, i musslan, i vraket och på vägen upp.
    vy.egenplats = (vad, n) => {
      if (vad === 'ben') return n === hav.plan.jatte?.ben ? jatte.ben() : fard && n === plan?.ben && fard.blackfisken.synlig ? [fard.blackfisken.ben.x, fard.blackfisken.ben.y, fard.blackfisken.ben.z] : null;
      const i = plan?.godis.find((q) => q.n === n), l = plan?.luftgodis.find((q) => q.n === n);
      if (i) return hav.ubat!.fas === 'upp' || hav.ubat!.framme ? null : [...hav.ubat!.ut(i.u, i.v), VRAK.z];
      return l ? [l.x, l.y, l.z] : ispona(n);
    };
    // Roddbåten från öppningen har flutit upp och guppar vid sandbanken.
    const bat = new THREE.Group(), form = ihav(sak(batform(), 0.045), 0.045);
    form.position.y = -0.42;
    bat.add(form);
    bat.position.set(-6.8, YTAN, BANK.z0 + 3.4);
    bat.rotation.order = 'YXZ';
    bat.rotation.y = 0.38;
    alla.set(vy, { strom, drake, rund, ringar: [], brus: new Havsbrus(), bubblor, moln, slang: null, parlor, portljus, fard, ytan: hav.ubat ? new Ytan(vy, hav, bat) : null, djupet: hav.ubat ? djupet(vy) : null, oga, havet: ljus, scen: null, hajen: haj ?? null });
  },
  block: () => true,
  // Sand sprätter som sand, och paraplyet är orange.
  moln: { duns: ['#efd6a4', 8, 3], grav: ['#e3c48c', 10, 5], rulla: ['#e3c48c', 14, 5], sak: ['#f7973a', 20, 5] },
  // Så stort som hundarna behöver för att få plats under det i nästa scen.
  sak: () => { const form = paraplyet(); form.scale.setScalar(1.45); return { form, vrid: -0.62 }; },
  kamera(v) {
    const [a, b] = v.hundar, hav = havet(v), bat = hav?.revet.bat, z = (a.z + b.z) / 2;
    const ravinen = hav?.hajen && ravinkamera(v, hav.hajen);
    if (ravinen) return ravinen;
    // I strömmen ligger kameran lågt bakom dem och ser långt fram, så att man hinner styra.
    const fors = hav?.revet.fors;
    if (fors?.fas === 'aker') return { x: fors.mitt.x * 0.55, y: 0.4, z: fors.mitt.z - 1.6, titt: 0.7, hojd: 0.52, bort: -3 + 1.5 * (fors.fart / INST.hav.fors.mest), mer: 20 };
    // Vid strömmarna syns både luckan till vänster och ruskan till höger.
    const drake = hav?.revet.draken?.nu;
    if (drake) { const p = drake.p, f = mjuk((p.sten.z + 6.8 - z) / 5); if (f > 0) { const x = (a.x + b.x) / 2; return { x: x + (-2.6 - x) * f, y: -0.9 * (1 - f) + 0.6 * f, z: z + (p.sten.z + 0.6 - z) * f * 0.7, titt: 1.1, bort: 2.6 * f }; } }
    // Hos jättekrabban syns hela den, klorna och båda hundarna.
    const krabba = hav?.revet.krabban;
    if (krabba && krabba.fas !== 'borta') { const p = krabba.p, f = mjuk((p.z + 12.5 - z) / 5); if (f > 0) { const x = (a.x + b.x) / 2; return { x: x + (p.x + x * 0.25 - x) * f, y: Math.min(botten(a.x, a.z), botten(b.x, b.z)) * (1 - f * 0.6) - 0.6 + 0.9 * f, z: z + (p.z + 4 - z) * f * 0.75, titt: 1.1 + 0.2 * f, hojd: 0.68 + 0.24 * f, bort: -1.6 * f }; } }
    // Flyger den lilla som en ballong syns hela vägen från svampen till flötet. Högt upp backar kameran och tittar mitt emellan dem, så att både flötet och den stora nere på botten är kvar i bilden.
    const blas = hav?.revet.blas;
    if (blas && (blas.lyfter || (blas.fas === 'klar' && blas.tid < 1))) {
      const h = v.hundar[v.med('skall')], k = v.hundar[v.med('klibb')], f = mjuk((h.y - 2) / 3.5), F = blas.fas === 'pyser' || blas.fas === 'klar' ? 1 : f;
      return { x: h.x * 0.6 + k.x * 0.1, y: (0.6 + Math.max(0, h.y - 3) * 0.55) * (1 - f) + 1.5 * f, z: (h.z + 1) * (1 - F) + (z + 1.6) * F, titt: 1.3 - 0.2 * f, bort: 4 * f };
    }
    // Efter rockan: lågt bakom den under valven, underifrån på väg mot ljuset och högt över vågorna i hoppet.
    const rocka = hav?.revet.rockan;
    if (rocka?.fas === 'simmar') {
      const mot = mjuk((rocka.d - rocka.p.hopp[0] + 26) / 12) * (1 - mjuk((rocka.d - rocka.p.hopp[1]) / 12)), upp = rocka.hoppar;
      // På väg ner tittar den nedåt i tid, annars hamnar hundarna under bildens kant när de plaskar i.
      const ner = mjuk((rocka.d - rocka.p.hopp[0] - 16) / 8) * (1 - mjuk((rocka.d - rocka.p.hopp[1] - 4) / 10));
      return { x: rocka.x * 0.6, y: upp ? Math.max(rocka.p.yta + 1.6, rocka.y - 2.2) : rocka.y + 0.4 - 2.4 * mot + rocka.vy * 0.2, z: rocka.z - 1.5, titt: (1.1 + 1.5 * mot) * (1 - ner) - 0.3 * ner, hojd: 0.27 - 0.07 * mot, bort: 2, mer: 14 };
    }
    // På sandbanken är allt som på land.
    const fas = hav?.ubat?.fas;
    // Uppe i viken ligger kameran lågt, så att fabriken på andra sidan syns ovanför hundarna.
    if (fas === 'upp' || fas === 'ytan' || fas === 'strand' || fas === 'klar') return { titt: 5.2, y: (fas === 'upp' ? Math.min(a.y, b.y) : BANK.topp) - 4 };
    // Vid roddbåten sänks kameran, så att man ser in under den.
    const vid = bat && !bat.fri && z < bat.p.z + 8 ? 1 : 0;
    // Kameran följer marken under hundarna rakt av, och det de simmar ovanför den till en del. Över en mur är den alltid högre än krönet.
    const bas = Math.min(...v.hundar.map((h) => { const m = Math.max(botten(h.x, h.z), botten(h.x, h.z - 2.2) * mjuk((h.y - 4) / 2.6)); return m + (Math.max(h.y, m) - m) * 0.6; }));
    // Framme vid ubåten glider kameran mot den, så att båda platserna syns även på en skärm i 4:3.
    const sub = fas === 'vantar' ? hav!.ubat!.plan.ombord : null, dit = sub ? mjuk((sub[0][1] + 12 - z) / 6) * 0.6 : 0, mitt = (a.x + b.x) / 2;
    return { ...(dit > 0 && { x: mitt + ((sub![0][0] + sub![1][0]) / 2 - mitt) * dit }), titt: 1.1 + 1.3 * vid, y: bas - 0.9 - 1.5 * vid };
  },
  // Under vattnet är musiken lite mjukare, men lika stark. När ubåten bryter ytan slår den ut helt.
  musik: (v) => { const haj = havet(v)?.hajen; return haj ? hajmusik(v, haj) : 1; },
  musikton: () => (vattnet.under.value > 0.5 ? 3200 : 0),
  handelse(vy, h, liten) {
    const q = vy.varld && alla.get(vy.varld);
    if (!q) return;
    const [a, b] = vy.varld!.v.hundar;
    havsljud(h, liten, !q.ytan?.ovan, (h.x - (a.x + b.x) / 2) / 12);
    if (h.typ === 'hav:simtag' && h.hund !== undefined) q.slang?.puffa(h.hund, 3, 0.085);
    if (h.typ === 'skall' && h.hund !== undefined) q.slang?.puffa(h.hund, 6, 0.12);
    q.hajen?.vy.handelse(h);
    if (h.typ === 'hav:hugg' || h.typ === 'hav:klams' || h.typ === 'hav:hugger' || h.typ === 'hav:utfall') vy.stot(h.typ === 'hav:hugg' ? 1.6 : 0.8);
    q.fard?.handelse(h.typ, h.hund, h.x, h.y);
  },
  // Bara den som går på botten hörs, och lite svagare än på land. På bryggan i scenen är det trä, och före den skogens mark.
  tass(v, i) {
    const h = v.hundar[i];
    if (h.y > YTAN - 1) return { mot: h.z < 0 ? 'sand' : h.z > BRYGGA.gang[2] ? 'gras' : 'tra', styrka: 1 };
    return { styrka: h.ombord || !havet(v)?.simning.sim[i].botten ? 0 : 0.7 };
  },
  rita(vy, bild, t, dt) {
    const { hundar, kam, sol } = bild;
    const q = alla.get(vy), hav = havet(vy.v);
    if (!q || !hav) return;
    // Hundarna först: ubåten flyttar dem till sina platser.
    hundar.forEach((h, i) => (q.ringar[i] ??= new Simring(h, HUNDAR[i])).rita(simstil(h, HUNDAR[i], vy.v.hundar[i], hav.simning.sim[i], t, dt) * +(hav.hajen?.fas !== 'slukar'), vy.film));
    q.rund(hundar, dt);
    if (!q.slang) {
      vy.rot.add((q.slang = new Slangvy(hundar, HUNDAR, q.bubblor)).g);
      q.slang.vidLyft = (_, upp) => glaslyft(upp);
      q.slang.luft = vy.v.bana.skalar.filter((s) => s.y < YTAN).map((s) => new THREE.Vector3(skalX(s), s.y + INST.hav.luft.y, s.z));
      // De gröna kapitlens kullar och moln hör inte hemma under vattnet. Här är det `revbakgrund` som ligger längst bort.
      vy.fjarran.children.slice(-2).forEach((g) => (g.visible = false));
    }
    // Bilden vidgas när strömmen är som snabbast.
    if (q.strom.fart > 0.01 && !vy.film) (kam.fov += 9 * q.strom.fart), kam.updateProjectionMatrix();
    q.fard?.rita(kam, hundar, q.slang, t, dt);
    // Hajen före slangen: den som är i magen har slangen ut genom gapet.
    if (q.hajen) q.hajen.vy.rita(t, dt, hundar), q.hajen.vy.rider(), q.hajen.ravin.rita(t, dt), (q.slang.svald = [q.hajen.vy.slangen(0), q.hajen.vy.slangen(1)]);
    sol.shadow.intensity = 1 - 0.62 * (q.fard?.snitt ?? 0);
    const { fors } = hav.revet;
    q.slang.over = fors?.fas === 'aker' ? fors.delad() : 0;
    // Är den lilla en drake hänger den i slangen från den stora.
    q.slang.drake = q.drake.drake;
    // I hoppet släpar slangen efter dem ner i vattnet.
    const { rockan: ro } = hav.revet;
    q.slang.slap += ((ro?.hoppar ? 1 : 0) - q.slang.slap) * Math.min(1, dt * 9);
    q.portljus?.fore(q.slang);
    q.slang.rita(hav.simning, t, dt);
    q.parlor.rita(q.slang, q.fard, t, dt);
    q.portljus?.rita(q.parlor, botten, t, dt);
    q.bubblor.rita(dt);
    q.ytan?.rita(bild, t, dt);
    const uppe = !!q.ytan?.ovan;
    if (q.fard) q.fard.ovan = uppe;
    q.brus.rita(hav, uppe, dt);
    if (hav.hajen) q.hajen?.hjarta.rita(vy.v, hav.hajen, dt);
    q.havet.visa(!uppe);
    if (q.hajen && hav.hajen) q.hajen.kam.rita(vy, kam, hav.hajen, q.hajen.vy.plats, t, dt), q.hajen.ljus.rita(bild, hav.hajen, (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2, uppe, dt);
    q.oga.copy(kam.position);
    q.djupet?.rita(uppe ? 0 : kam.position.z);
    vy.fjarran.visible = q.bubblor.g.visible = !uppe;
    q.scen?.rita(bild, q, dt);
  },
};
